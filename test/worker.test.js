import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import worker, { handleApi, diaryToday, dayNumber, photoAllowed } from '../src/worker.js';

const at = (iso) => Date.parse(iso);
const get = async (p, now) => {
  const r = handleApi(new URL(`https://icebear.glyx.one${p}`), now);
  return { status: r.status, body: await r.json() };
};

test('a new day starts at 06:00 UTC', () => {
  assert.equal(diaryToday(at('2026-12-02T05:59:59Z')), '2026-12-01');
  assert.equal(diaryToday(at('2026-12-02T06:00:00Z')), '2026-12-02');
  assert.equal(dayNumber('2026-12-01'), 1);
  assert.equal(dayNumber('2027-01-01'), 32);
});

test('the Worker refuses future days and serves today from 06:00 UTC', async () => {
  const before = await get('/api/day/2027-01-10', at('2027-01-10T05:59:00Z'));
  assert.equal(before.status, 404);
  const after = await get('/api/day/2027-01-10', at('2027-01-10T06:00:00Z'));
  assert.equal(after.status, 200);
  assert.equal(after.body.date, '2027-01-10');
  assert.equal(after.body.day, 41);
  assert.ok(after.body.text.length > 20);
  assert.equal(after.body.kind, undefined);
  assert.equal((await get('/api/day/2027-03-31', at('2027-01-10T12:00:00Z'))).status, 404);
  assert.equal((await get('/api/day/2026-11-30', at('2027-01-10T12:00:00Z'))).status, 404);
  assert.equal((await get('/api/day/../../x', at('2027-01-10T12:00:00Z'))).status, 404);
});

test('the track ends today, and today is the last day listed', async () => {
  const { body } = await get('/api/days', at('2027-01-10T07:00:00Z'));
  assert.equal(body.today, '2027-01-10');
  assert.equal(body.days.length, 41);
  assert.equal(body.days.at(-1).date, '2027-01-10');
  assert.ok(body.days.every((d) => d.date <= '2027-01-10' && !('text' in d)));
  const early = await get('/api/days', at('2026-12-01T05:00:00Z'));
  assert.equal(early.body.days.length, 0);
});

test('only GET reaches the API; everything else goes to the assets', async () => {
  const env = { ASSETS: { fetch: async () => new Response('asset') } };
  const post = await worker.fetch(new Request('https://icebear.glyx.one/api/days', { method: 'POST' }), env);
  assert.equal(post.status, 405);
  const page = await worker.fetch(new Request('https://icebear.glyx.one/about'), env);
  assert.equal(await page.text(), 'asset');
});

test('a photo is served only once its day has come', async () => {
  assert.equal(photoAllowed('/photos/2027-04-12-1.webp', at('2027-04-12T06:00:00Z')), true);
  assert.equal(photoAllowed('/photos/2027-04-12-1.webp', at('2027-04-12T05:59:00Z')), false);
  assert.equal(photoAllowed('/photos/2026-11-30-1.webp', at('2027-04-12T07:00:00Z')), false);
  assert.equal(photoAllowed('/photos/../index.html', at('2027-04-12T07:00:00Z')), false);
  const env = { ASSETS: { fetch: async () => new Response('photo') } };
  const later = await worker.fetch(new Request('https://icebear.glyx.one/photos/2099-01-01-1.webp'), env);
  assert.equal(later.status, 404);
});

test('the Wrangler configuration sends photo requests to the Worker first', () => {
  const conf = fs.readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8');
  assert.deepEqual(JSON.parse(conf).assets.run_worker_first, ['/photos/*']);
});

test('a day carries its photos only once the day has come', async () => {
  assert.equal((await get('/api/day/2027-04-12', at('2027-04-11T07:00:00Z'))).status, 404);
  const after = await get('/api/day/2027-04-12', at('2027-04-12T07:00:00Z'));
  assert.equal(after.body.photos.length, 2);
  assert.equal(after.body.photos[0].src, '/photos/2027-04-12-1.webp');
});
