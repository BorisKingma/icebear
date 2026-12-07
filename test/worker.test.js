import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import worker, { handleApi, diaryToday, dayNumber } from '../src/worker.js';

const at = (iso) => Date.parse(iso);
const get = async (p, now) => {
  const r = handleApi(new URL(`https://icebear.glyx.one${p}`), now);
  return { status: r.status, body: await r.json() };
};

test('a new day starts at 06:00 UTC', () => {
  assert.equal(diaryToday(at('2026-12-02T05:59:59Z')), '2026-12-01');
  assert.equal(diaryToday(at('2026-12-02T06:00:00Z')), '2026-12-02');
  assert.equal(dayNumber('2026-09-02'), 1);
  assert.equal(dayNumber('2026-12-01'), 91);
  assert.equal(dayNumber('2027-01-01'), 122);
});

test('the Worker refuses future days and serves today from 06:00 UTC', async () => {
  const before = await get('/api/day/2027-01-10', at('2027-01-10T05:59:00Z'));
  assert.equal(before.status, 404);
  const after = await get('/api/day/2027-01-10', at('2027-01-10T06:00:00Z'));
  assert.equal(after.status, 200);
  assert.equal(after.body.date, '2027-01-10');
  assert.equal(after.body.day, 131);
  assert.ok(after.body.text.length > 20);
  assert.equal(after.body.kind, undefined);
  assert.equal((await get('/api/day/2027-03-31', at('2027-01-10T12:00:00Z'))).status, 404);
  assert.equal((await get('/api/day/2026-09-01', at('2027-01-10T12:00:00Z'))).status, 404);
  assert.equal((await get('/api/day/../../x', at('2027-01-10T12:00:00Z'))).status, 404);
});

test('the track ends today, and today is the last day listed', async () => {
  const { body } = await get('/api/days', at('2027-01-10T07:00:00Z'));
  assert.equal(body.today, '2027-01-10');
  assert.equal(body.days.length, 131);
  assert.equal(body.days.at(-1).date, '2027-01-10');
  assert.ok(body.days.every((d) => d.date <= '2027-01-10' && !('text' in d) && !('notes' in d) && !('photos' in d)));
  const early = await get('/api/days', at('2026-09-02T05:00:00Z'));
  assert.equal(early.body.days.length, 0);
});

test('only GET reaches the API; everything else goes to the assets', async () => {
  const env = { ASSETS: { fetch: async () => new Response('asset') } };
  const post = await worker.fetch(new Request('https://icebear.glyx.one/api/days', { method: 'POST' }), env);
  assert.equal(post.status, 405);
  const page = await worker.fetch(new Request('https://icebear.glyx.one/about'), env);
  assert.equal(await page.text(), 'asset');
});

test('a day names its photos only once the day has come', async () => {
  assert.equal((await get('/api/day/2027-04-12', at('2027-04-11T07:00:00Z'))).status, 404);
  const after = await get('/api/day/2027-04-12', at('2027-04-12T07:00:00Z'));
  assert.equal(after.body.photos.length, 3);
  assert.match(after.body.photos[0].src, /^\/photos\/2027-04-12-1-[0-9a-f]{16}\.webp$/);
  // The list of days names only each published day's first photo, for its card in the feed.
  const days = await get('/api/days', at('2027-07-31T07:00:00Z'));
  for (const m of JSON.stringify(days.body).matchAll(/photos\/(\d{4}-\d{2}-\d{2})-(\d)-/g)) {
    assert.ok(m[1] <= '2027-07-31', `a later photo named: ${m[0]}`);
    assert.equal(m[2], '1', 'only the first photo of a day');
  }
});

test('the feed gets a title, album, first photo and first lines per day, only for days that have come', async () => {
  const { body } = await get('/api/days', at('2026-12-02T07:00:00Z'));
  assert.equal(body.days.length, 92);
  const dec2 = body.days.at(-1);
  assert.equal(dec2.date, '2026-12-02');
  assert.equal(dec2.title, "Wie beet Mama 's nachts in haar oor?");
  assert.deepEqual(dec2.album, { n: 9, title: 'Het geheim van de zeehondengaten', day: 3, of: 13 });
  assert.match(dec2.photo, /^\/photos\/2026-12-02-1-[0-9a-f]{16}\.webp$/);
  assert.ok(dec2.excerpt.length > 20 && dec2.excerpt.length <= 161, dec2.excerpt);
  assert.ok(body.days.every((d) => typeof d.title === 'string' && d.title.length > 0 && typeof d.excerpt === 'string'));
  assert.ok(body.days.every((d) => d.excerpt.length <= 161));
  // A title or photo of a day still to come is never sent: not the 3rd's, and nothing of later days at all.
  const { ENTRIES } = await import('../entries/index.js');
  const text = JSON.stringify(body);
  for (const e of ENTRIES.filter((x) => x.date > '2026-12-02')) {
    if (e.title && e.title.length > 12) assert.ok(!text.includes(JSON.stringify(e.title)), `a later title sent: ${e.title}`);
    for (const ph of e.photos || []) assert.ok(!text.includes(ph.src), `a later photo sent: ${ph.src}`);
  }
  assert.ok(!text.includes('2026-12-03'));
  const before = (await get('/api/days', at('2026-12-03T05:59:00Z'))).body.days;
  assert.ok(!before.some((d) => d.date === '2026-12-03'));
  const dec3 = (await get('/api/days', at('2026-12-03T06:00:00Z'))).body.days.at(-1);
  assert.equal(dec3.date, '2026-12-03');
  assert.match(dec3.photo, /^\/photos\/2026-12-03-1-/);
});

test('a life event is listed with its day and never before', async () => {
  // 3 December's tracks of three: not on the 2nd, there from 06:00 UTC on the 3rd, and on the day itself.
  const titles = async (iso) => (await get('/api/days', at(iso))).body.days.filter((d) => d.event).map((d) => d.event.title);
  assert.ok(!(await titles('2026-12-03T05:59:00Z')).includes('Sporen van vier: alle drie welpen zijn er'));
  assert.ok((await titles('2026-12-03T06:00:00Z')).includes('Sporen van vier: alle drie welpen zijn er'));
  assert.equal((await get('/api/day/2026-12-03', at('2026-12-03T06:00:00Z'))).body.event.kind, 'event');
  const jan = (await get('/api/days', at('2027-01-10T07:00:00Z'))).body.days;
  assert.ok(jan.filter((d) => d.event).length >= 10);
  assert.ok(jan.every((d) => !d.event || d.date <= '2027-01-10'));
  assert.doesNotMatch(JSON.stringify(jan), /Probable kill: the second seal of January/);
});

test('every file in public/ is served as it is, photos too (the deploy checks each new one for a 200)', () => {
  const conf = JSON.parse(fs.readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8'));
  assert.equal(conf.assets.run_worker_first, undefined);
});

test('in Dutch (§21): the API speaks no English, also where the page does not show it', async () => {
  const { englishWords } = await import('../tools/nl.js');
  // Every string the API sends (its keys are the code's, not the reader's).
  const words = (v) => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(words) : []);
  const days = (await get('/api/days', at('2027-11-30T07:00:00Z'))).body;
  assert.equal(days.days.length, 455);
  assert.deepEqual(englishWords(words(days).join('\n')), []);
  for (const date of ['2026-09-02', '2026-12-07', '2027-03-24', '2027-07-27', '2027-11-30']) {
    const { body } = await get(`/api/day/${date}`, at('2027-11-30T07:00:00Z'));
    assert.deepEqual(englishWords(words(body).join('\n')), [], date);
  }
  assert.match((await get('/api/day/2027-12-01', at('2027-11-30T07:00:00Z'))).body.error, /nog geen verhaal/);
});
