import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { km, onLand, iceAt } from '../public/js/geo.js';
import { ENTRIES } from '../entries/index.js';
import { FIRST_DAY, diaryToday } from '../src/worker.js';

const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const land = JSON.parse(fs.readFileSync(path.join(root, 'public/data/land.json'), 'utf8')).polygons;
const ice = JSON.parse(fs.readFileSync(path.join(root, 'public/data/ice.json'), 'utf8'));
const next = (d) => new Date(Date.parse(d) + 864e5).toISOString().slice(0, 10);
const words = (t) => t.split(/\s+/).filter(Boolean).length;

test('every date from day 1 to the end of the data has exactly one entry and one position', () => {
  assert.equal(ENTRIES[0].date, FIRST_DAY);
  for (let i = 1; i < ENTRIES.length; i++) assert.equal(ENTRIES[i].date, next(ENTRIES[i - 1].date), `gap or repeat after ${ENTRIES[i - 1].date}`);
  for (const e of ENTRIES) {
    assert.ok(Number.isFinite(e.lat) && Number.isFinite(e.lon), e.date);
    assert.ok(e.text.length > 0, `${e.date} has no diary text`);
  }
});

test('daily distance is at most 75 km and matches the positions', () => {
  for (let i = 1; i < ENTRIES.length; i++) {
    const d = km(ENTRIES[i - 1], ENTRIES[i]);
    assert.ok(d <= 75, `${ENTRIES[i].date}: ${d.toFixed(1)} km`);
    assert.ok(Math.abs(d - ENTRIES[i].km) < 0.2, `${ENTRIES[i].date}: km field ${ENTRIES[i].km} vs ${d.toFixed(1)}`);
  }
});

test('positions on the sea are on ice that month; on land only where there is land', () => {
  for (const e of ENTRIES) {
    const month = e.date.slice(5, 7);
    if (onLand(e.lon, e.lat, land)) assert.ok(e.place.startsWith('land'), `${e.date} is on land but not marked so`);
    else assert.ok(iceAt(e.lon, e.lat, month, ice), `${e.date} at ${e.lat},${e.lon} is open water in month ${month}`);
  }
});

test('each month file ends where the next begins', () => {
  const files = fs.readdirSync(path.join(root, 'entries')).filter((f) => /^\d{4}-\d{2}\.json$/.test(f)).sort();
  const months = files.map((f) => JSON.parse(fs.readFileSync(path.join(root, 'entries', f), 'utf8')));
  assert.equal(months.flat().length, ENTRIES.length, 'entries/index.js lists every month file');
  for (let i = 1; i < months.length; i++) {
    const a = months[i - 1].at(-1);
    const b = months[i][0];
    assert.equal(b.date, next(a.date));
    assert.ok(km(a, b) <= 75, `${a.date} to ${b.date}`);
  }
});

test('entries are 80 to 300 words, with a few short days', () => {
  const short = ENTRIES.filter((e) => words(e.text) < 80);
  for (const e of ENTRIES) assert.ok(words(e.text) <= 300, `${e.date}: ${words(e.text)} words`);
  assert.ok(short.length <= ENTRIES.length * 0.2, `${short.length} short entries`);
  for (const e of ENTRIES) assert.ok(!/^#|\*\*|^- /m.test(e.text), `${e.date} carries markdown`);
});

test('only the invented cast is named', () => {
  const cast = ['Maren', 'Holt', 'Aqqaluk', 'Naja', 'Ida', 'Pipaluk', 'Jens', 'Bjarne', 'Aputsiaq', 'Tagak'];
  // Capitalised words that are not at a sentence start and not places, months or common words.
  const known = new Set([...cast, 'BB-117', 'Upernavik', 'Clyde', 'River', 'Baffin', 'Bay', 'Island', 'Greenland', 'Copenhagen',
    'Nuuk', 'Nunavut', 'Canada', 'Pond', 'Inlet', 'Melville', 'Davis', 'Strait', 'Kangiqtugaapik', 'Kullorsuaq', 'Qaanaaq',
    'Argos', 'GPS', 'Twin', 'Otter', 'North', 'Water', 'Northwater', 'Institute', 'Christmas', 'Eve', 'New', 'Year', 'Inuit',
    'Inuk', 'IUCN', 'Scott', 'Danish', 'Greenlandic', 'Canadian', 'Arctic', 'Atlantic', 'December', 'January', 'February',
    'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'Monday', 'Tuesday', 'Wednesday',
    'Thursday', 'Friday', 'Saturday', 'Sunday', 'I', 'UTC', 'Day', 'Disko', 'Svalbard', 'Hudson', 'Ellesmere', 'Lancaster', 'Sound']);
  const found = new Map();
  for (const e of ENTRIES) {
    for (const m of e.text.matchAll(/(?<![.!?:"“]\s|^)\b([A-Z][a-zæøå]+)\b/gm)) {
      if (!known.has(m[1])) found.set(m[1], (found.get(m[1]) || 0) + 1);
    }
  }
  const forbidden = ['Boris', 'Kingma'];
  for (const name of forbidden) assert.ok(!ENTRIES.some((e) => e.text.includes(name)), `forbidden name ${name}`);
  const names = cast.filter((n) => ENTRIES.some((e) => e.text.includes(n)));
  console.log(`names used: ${names.join(', ')}`);
  console.log(`other capitalised words (for a human eye): ${[...found.keys()].sort().join(', ')}`);
  assert.ok(names.includes('Maren') || names.includes('Holt'));
});

test('days of diary left after today', () => {
  const last = ENTRIES.at(-1).date;
  const left = Math.round((Date.parse(last) - Date.parse(diaryToday())) / 864e5);
  console.log(`written up to ${last}: ${left} days left${left < 45 ? ' (fewer than 45: time to write the next part)' : ''}`);
  assert.ok(left >= 0, 'the diary has run out of written days');
});

test('photos: each listed photo exists, is a small webp, sits on its own day and carries its key', () => {
  const dir = path.join(root, 'public/photos');
  const files = fs.readdirSync(dir);
  const listed = ENTRIES.flatMap((e) => (e.photos || []).map((p) => [e.date, p]));
  assert.ok(listed.length >= 25, `${listed.length} photos`);
  for (const [date, p] of listed) {
    // The key (a hash of the file) keeps a later day's photo from being guessed: only its entry names it.
    const m = new RegExp(`^/photos/${date}-\\d-([0-9a-f]{16})\\.webp$`).exec(p.src);
    assert.ok(m, `${p.src} is <date>-<n>-<key>.webp`);
    const bytes = fs.readFileSync(path.join(root, 'public', p.src));
    assert.equal(crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 16), m[1], `${p.src}: key`);
    const size = bytes.length;
    assert.ok(size <= 260_000, `${p.src}: ${size} bytes`);
    // The file itself says it is generated (tools/key-photos.js): an extended WebP with an XMP note.
    assert.equal(bytes.toString('ascii', 8, 16), 'WEBPVP8X', `${p.src}: extended WebP`);
    assert.ok(bytes.includes('generated by an image model'), `${p.src}: carries the generated note`);
    assert.ok(p.caption.length > 10, `${p.src} has a caption`);
  }
  for (const f of files) assert.ok(listed.some(([, p]) => p.src === `/photos/${f}`), `${f} is not on any day`);
});

test('December to March read as field notes: time-stamped lines and a life update every few days', () => {
  const part1 = ENTRIES.filter((e) => e.date < '2027-04-01');
  const stamped = part1.filter((e) => /^\d\d:\d\d /m.test(e.text)).length;
  assert.ok(stamped >= part1.length * 0.9, `${stamped} of ${part1.length} entries have time-stamped lines`);
  const updates = part1.filter((e) => /^Life update\./m.test(e.text)).map((e) => e.date);
  assert.ok(updates.length >= 20, `${updates.length} life updates`);
  for (const d of updates) assert.ok(ENTRIES.find((e) => e.date === d).event, `${d}: its life update is on the timeline`);
  // Every few days the reader hears how the bears are: an update or a milestone at most a week apart.
  const news = part1.filter((e) => e.event).map((e) => e.date);
  for (let i = 1; i < news.length; i++) {
    assert.ok(Date.parse(news[i]) - Date.parse(news[i - 1]) <= 7 * 864e5, `no news of the bears between ${news[i - 1]} and ${news[i]}`);
  }
  const photoDays = part1.filter((e) => e.photos?.length).length;
  assert.ok(photoDays >= part1.length / 5, `photos on ${photoDays} of ${part1.length} days`);
});

test('life events: one plain line on a day, at most one a day, all year, never far apart', () => {
  const events = ENTRIES.filter((e) => e.event);
  for (const { date, event } of events) {
    assert.ok(['event', 'update'].includes(event.kind), `${date}: kind ${event.kind}`);
    assert.ok(event.title.length >= 10 && event.title.length <= 60, `${date}: "${event.title}"`);
    assert.deepEqual(Object.keys(event).sort(), ['kind', 'title'], `${date}: only kind and title`);
  }
  const months = new Set(ENTRIES.map((e) => e.date.slice(0, 7)));
  for (const m of months) assert.ok(events.filter((e) => e.date.startsWith(m)).length >= 6, `${m}: at least six life events`);
  for (let i = 1; i < events.length; i++) {
    assert.ok(Date.parse(events[i].date) - Date.parse(events[i - 1].date) <= 14 * 864e5, `a gap after ${events[i - 1].date}`);
  }
  assert.match(ENTRIES.find((e) => e.date === '2027-03-24').event.title, /^Captured/);
});

test('the year after part 2: April to July have their story beats on land and ice', () => {
  const byDate = Object.fromEntries(ENTRIES.map((e) => [e.date, e]));
  assert.match(byDate['2027-07-31'].place, /^land/, 'she is ashore at the end of July');
  assert.ok(!byDate['2027-07-24'].place.startsWith('land'), 'still on the ice before the swim');
  assert.ok(ENTRIES.filter((e) => e.date >= '2027-04-01' && e.cubs).length >= 6, 'the yearlings are seen through the spring');
});

test('part 3: August to November ashore, one yearling lost, back on the ice, and the circle closes', () => {
  const byDate = Object.fromEntries(ENTRIES.map((e) => [e.date, e]));
  for (const e of ENTRIES.filter((e) => e.date >= '2027-08-01' && e.date <= '2027-11-16')) {
    assert.match(e.place, /^land/, `${e.date}: ashore through the fast`);
  }
  assert.ok(!byDate['2027-11-17'].place.startsWith('land'), 'out on the new ice on 17 November');
  assert.ok(!byDate['2027-11-30'].place.startsWith('land'), 'on the ice on the anniversary');
  assert.equal(byDate['2027-09-14'].cubs.count, 2, 'both yearlings still with her in September');
  assert.equal(byDate['2027-10-15'].cubs.count, 1, 'one yearling from mid-October');
  assert.ok(!ENTRIES.some((e) => e.date > '2027-10-15' && e.cubs?.count > 1), 'no second yearling after it is lost');
  assert.ok(km(ENTRIES.at(-1), ENTRIES[0]) < 30, 'day 365 ends near day 1');
});

test('no entry text or position ships in the public files', () => {
  const sample = ENTRIES.at(-1).text.slice(0, 60);
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(path.join(dir, f.name)) : [path.join(dir, f.name)]));
  // A position is a lat and lon together (a coastline can share one number with it by chance).
  const { lat, lon } = ENTRIES.at(-1);
  for (const f of walk(path.join(root, 'public')).filter((f) => !f.endsWith('.webp'))) {
    const s = fs.readFileSync(f, 'utf8');
    assert.ok(!s.includes(sample), `${f} carries entry text`);
    assert.ok(!s.includes(`"lat":${lat}`) && !s.includes(`${lon},${lat}`), `${f} carries a position`);
    assert.doesNotMatch(s, /\d{4}-\d{2}-\d{2}-\d+-[0-9a-f]{16}\.webp/, `${f} names a photo`);
  }
});
