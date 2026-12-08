import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { km, onLand, iceAt } from '../public/js/geo.js';
import { ENTRIES } from '../entries/index.js';
import { FIRST_DAY, diaryToday } from '../src/worker.js';
import { photoKey, refresh } from '../tools/key-photos.js';
import { STORYBOOK_MONTHS, storyShape, LADDER, LISA_RANKS, RANKS, rung, lowerRanks, higherRanks, ladderSteps, FOR_EVERYBODY, SOUNDS, WINKS, HEROES, LISA_TALENT, KOEN_TALENT, EFFORT, LUCK, GLOOM, ALBUM_CAST, COMIC_NAMES, comicNames } from '../tools/storybook.js';
import { DUTCH_MONTHS, englishWords } from '../tools/nl.js';

const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const land = JSON.parse(fs.readFileSync(path.join(root, 'public/data/land.json'), 'utf8')).polygons;
const ice = JSON.parse(fs.readFileSync(path.join(root, 'public/data/ice.json'), 'utf8'));
const next = (d) => new Date(Date.parse(d) + 864e5).toISOString().slice(0, 10);
const words = (t) => t.split(/\s+/).filter(Boolean).length;

test('every date from day 1 to the end of the data has exactly one entry and one position', () => {
  // The blog began three months before the owner's ask of 2 December 2026 (§13).
  assert.equal(FIRST_DAY, '2026-09-02');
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

test('every post is one small story: 40 to 90 words, short paragraphs, no markdown, no field-log numbers', () => {
  // §14 (the owner, 2026-12-04): light, funny stories, easily told; the day's numbers sit in the facts strip.
  for (const e of ENTRIES) {
    const n = words(e.text);
    // §15: told by Tilly Snowgrass for kids, 40 to 90 words; §24: an album page may run to about 150.
    assert.ok(n >= 40 && n <= 150, `${e.date}: ${n} words (40 to 150)`);
    assert.ok(e.text.split(/\n\s*\n/).length <= 5, `${e.date}: at most five paragraphs`);
    assert.ok(!/^#|\*\*|^- /m.test(e.text), `${e.date} carries markdown`);
    // No times, coordinates, km, °C, kg or totals: no digit at all, except in the collar's name.
    assert.doesNotMatch(e.text.replace(/\bBB-117\b|\b117\b/g, ''), /\d|°|\bkm\b|\bkg\b|m\/s/, `${e.date}: a number in the story`);
    assert.ok(e.title && e.title.length <= 60, `${e.date}: a title, the hook`);
    for (const p of e.photos || []) assert.ok(p.caption.length <= 140 && !/\d/.test(p.caption), `${e.date}: a light caption`);
  }
  // Tilly introduces herself on day 1, and Maren stays in the story as the scientist.
  assert.match(ENTRIES[0].text, /Tilly (Snowgrass|Sneeuwgras)/);
  const avg = ENTRIES.reduce((s, e) => s + words(e.text), 0) / ENTRIES.length;
  // §24 lets an album page run to about 150 words, so the year's average may rise a little above §15's 90.
  assert.ok(avg >= 50 && avg <= 100, `${Math.round(avg)} words a day on average`);
  // Maren's old first-person diary lines do not come back: "I have decided", "my coffee", "my notebook".
  const maren = ENTRIES.filter((e) => /\bI am Maren\b|\bmy (notebook|coffee)\b|\bI have decided\b/.test(e.text)).map((e) => e.date);
  assert.deepEqual(maren, [], 'Tilly tells it, not Maren');
  // The numbers are still there, beside the story: every day has its place, distance and weather.
  for (const e of ENTRIES) assert.ok(e.place && Number.isFinite(e.km) && Number.isFinite(e.tempC) && e.weather, `${e.date}: its facts`);
});

test('every post has its own title (the feed must not show a later day\'s title early)', () => {
  const seen = new Map();
  for (const e of ENTRIES) {
    assert.ok(!seen.has(e.title), `${e.date}: "${e.title}" is already the title of ${seen.get(e.title)}`);
    seen.set(e.title, e.date);
  }
});

test('only the invented cast is named', () => {
  // Lisa and Koen, the yearlings, Sam the lone young male and Pim the adopted cub are the owner's own choice
  // (2026-12-02): the one exception to invented names.
  const cast = ['Tilly', 'Snowgrass', 'Sneeuwgras', 'Maren', 'Holt', 'Aqqaluk', 'Naja', 'Ida', 'Pipaluk', 'Jens', 'Bjarne', 'Aputsiaq', 'Tagak', 'Kunuk', 'Lisa', 'Koen', 'Sam', 'Pim'];
  const ranks = ['Private', 'Corporal', 'Lieutenant', 'Captain', 'Major', 'Colonel', 'Brigadier', 'General', 'Field', 'Marshal'];
  // Capitalised words that are not at a sentence start and not places, months or common words.
  const known = new Set([...cast, ...ranks, 'BB-117', 'Upernavik', 'Clyde', 'River', 'Baffin', 'Bay', 'Island', 'Greenland', 'Copenhagen',
    'Nuuk', 'Nunavut', 'Canada', 'Pond', 'Inlet', 'Melville', 'Davis', 'Strait', 'Kangiqtugaapik', 'Kullorsuaq', 'Qaanaaq',
    'Argos', 'GPS', 'Twin', 'Otter', 'North', 'Water', 'Northwater', 'Institute', 'Christmas', 'Eve', 'New', 'Year', 'Inuit',
    'Inuk', 'IUCN', 'Scott', 'Danish', 'Greenlandic', 'Canadian', 'Arctic', 'Atlantic', 'December', 'January', 'February',
    'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'Monday', 'Tuesday', 'Wednesday',
    'Thursday', 'Friday', 'Saturday', 'Sunday', 'I', 'UTC', 'Day', 'Disko', 'Svalbard', 'Hudson', 'Ellesmere', 'Lancaster', 'Sound']);
  const found = new Map();
  for (const e of ENTRIES) {
    for (const m of [e.text, ...(e.notes || []).map((n) => n.text)].join('\n\n').matchAll(/(?<![.!?:"“]\s|^)\b([A-Z][a-zæøå]+)\b/gm)) {
      if (!known.has(m[1])) found.set(m[1], (found.get(m[1]) || 0) + 1);
    }
  }
  const forbidden = ['Boris', 'Kingma'];
  for (const name of forbidden) assert.ok(!ENTRIES.some((e) => JSON.stringify(e).includes(name)), `forbidden name ${name}`);
  const names = cast.filter((n) => ENTRIES.some((e) => e.text.includes(n)));
  console.log(`names used: ${names.join(', ')}`);
  console.log(`other capitalised words (for a human eye): ${[...found.keys()].sort().join(', ')}`);
  assert.ok(names.includes('Maren') || names.includes('Holt'));
  assert.ok(names.includes('Lisa') && names.includes('Koen'), 'the yearlings are named');
  assert.ok(!ENTRIES.some((e) => e.date < '2026-09-06' && /\b(Lisa|Koen)\b/.test(e.text)), 'no names before Naja names them');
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

test('a photo given fresh bytes keeps its pixels and its note, and gets a new key', () => {
  const name = fs.readdirSync(path.join(root, 'public/photos')).sort()[0];
  const bytes = fs.readFileSync(path.join(root, 'public/photos', name));
  const fresh = refresh(bytes);
  assert.notEqual(photoKey(fresh), photoKey(bytes));
  assert.equal(fresh.toString('ascii', 8, 16), 'WEBPVP8X');
  assert.equal(fresh.readUInt32LE(4), fresh.length - 8, 'RIFF size');
  const vp8 = (b) => b.subarray(b.indexOf('VP8 '), b.indexOf('XMP '));
  assert.ok(vp8(fresh).equals(vp8(bytes)), 'same image data');
  const xmp = fresh.subarray(fresh.indexOf('XMP ') + 8, fresh.indexOf('XMP ') + 8 + fresh.readUInt32LE(fresh.indexOf('XMP ') + 4));
  assert.match(xmp.toString(), /generated by an image model[\s\S]*<\?xpacket end="r"\?>$/);
});

test('September to March: news of the bears every few days, and photos', () => {
  const part1 = ENTRIES.filter((e) => e.date < '2027-04-01');
  // Every few days the reader hears how the bears are: an update or a milestone at most a week apart.
  const news = part1.filter((e) => e.event).map((e) => e.date);
  for (let i = 1; i < news.length; i++) {
    assert.ok(Date.parse(news[i]) - Date.parse(news[i - 1]) <= 7 * 864e5, `no news of the bears between ${news[i - 1]} and ${news[i]}`);
  }
  const photoDays = part1.filter((e) => e.photos?.length).length;
  assert.ok(photoDays >= part1.length / 6, `photos on ${photoDays} of ${part1.length} days`);
});

test('life events: one plain line on a day, at most one a day, all year, never far apart', () => {
  const events = ENTRIES.filter((e) => e.event);
  for (const { date, event } of events) {
    assert.ok(['event', 'update'].includes(event.kind), `${date}: kind ${event.kind}`);
    assert.ok(event.title.length >= 10 && event.title.length <= 60, `${date}: "${event.title}"`);
    assert.ok(Object.keys(event).every((k) => ['kind', 'title', 'rank'].includes(k)), `${date}: only kind, title and rank`);
  }
  const months = new Set(ENTRIES.map((e) => e.date.slice(0, 7)));
  for (const m of months) assert.ok(events.filter((e) => e.date.startsWith(m)).length >= 6, `${m}: at least six life events`);
  for (let i = 1; i < events.length; i++) {
    assert.ok(Date.parse(events[i].date) - Date.parse(events[i - 1].date) <= 14 * 864e5, `a gap after ${events[i - 1].date}`);
  }
  assert.match(ENTRIES.find((e) => e.date === '2027-03-24').event.title, /^Halsbandcontrole/);
});

test('the year after part 2: April to July have their story beats on land and ice', () => {
  const byDate = Object.fromEntries(ENTRIES.map((e) => [e.date, e]));
  assert.match(byDate['2027-07-31'].place, /^land/, 'she is ashore at the end of July');
  assert.ok(!byDate['2027-07-24'].place.startsWith('land'), 'still on the ice before the swim');
  assert.ok(ENTRIES.filter((e) => e.date >= '2027-04-01' && e.cubs).length >= 6, 'the yearlings are seen through the spring');
});

test('part 3: August to November ashore, a hard autumn that both yearlings survive, and the circle closes', () => {
  const byDate = Object.fromEntries(ENTRIES.map((e) => [e.date, e]));
  for (const e of ENTRIES.filter((e) => e.date >= '2027-08-01' && e.date <= '2027-11-16')) {
    assert.match(e.place, /^land/, `${e.date}: ashore through the fast`);
  }
  assert.ok(!byDate['2027-11-17'].place.startsWith('land'), 'out on the new ice on 17 November');
  assert.ok(!byDate['2027-11-30'].place.startsWith('land'), 'on the ice on the anniversary');
  // Every sighting is of all the young: Koen is never lost, and from 15 October 2026 Pim is one of them.
  for (const e of ENTRIES.filter((e) => e.cubs)) assert.equal(e.cubs.count, e.date >= '2026-10-15' ? 3 : 2, `${e.date}: all the young`);
  assert.match(byDate['2027-09-14'].cubs.how, /Koen thin/, 'Koen thin and lagging in September');
  // A worrying gap in early October, then all of them on the 15th and tracks of four at the anniversary.
  assert.ok(!ENTRIES.some((e) => e.date >= '2027-10-03' && e.date <= '2027-10-14' && e.cubs), 'no sighting from 3 to 14 October');
  assert.ok(byDate['2027-10-02'].cubs && byDate['2027-10-15'].cubs && byDate['2027-11-19'].cubs && byDate['2027-11-30'].cubs);
  assert.match(byDate['2027-10-15'].text, /Koen/);
  assert.match(byDate['2027-11-30'].text, /tracks of four|sporen van vier/i);
  for (const e of ENTRIES) assert.doesNotMatch(e.text, /yearling (is|was) (lost|dead|gone)|lost the (smaller|small) one|one yearling now/i, `${e.date}: no lost yearling`);
  assert.ok(km(ENTRIES.at(-1), ENTRIES.find((e) => e.date === '2026-12-01')) < 30, 'the year on the ice ends near where it began');
});

test('Lisa and Koen in the margin: notes, the tally against the wind, and the ranks in order', () => {
  const notes = ENTRIES.flatMap((e) => (e.notes || []).map((n) => ({ ...n, date: e.date, paras: e.text.split(/\n\s*\n/).length })));
  assert.ok(notes.length >= 60, `${notes.length} margin notes`);
  assert.ok(ENTRIES.filter((e) => e.notes).length <= ENTRIES.length * 0.6, 'not on every entry');
  for (const n of notes) {
    assert.ok(n.text.length > 0 && n.text.length <= 70 && !n.text.includes('\n'), `${n.date}: "${n.text}"`);
    assert.ok(Number.isInteger(n.after) && n.after >= 0 && n.after < n.paras, `${n.date}: note on paragraph ${n.after}`);
  }
  // Koen vs. wind: the score only goes up within a season; season one on the coast ends 1–19 on 30 November 2026,
  // season two on the ice ends 2–33.
  const scores = (list) => list.flatMap((e) => [e.text, ...(e.notes || []).map((n) => n.text)])
    .flatMap((t) => [...t.matchAll(/Koen (?:vs\.|tegen de) wind:? (\d+)[–-](\d+)/g)].map((m) => [Number(m[1]), Number(m[2])]));
  for (const [tally, end] of [[scores(ENTRIES.filter((e) => e.date < '2026-12-01')), [1, 19]], [scores(ENTRIES.filter((e) => e.date >= '2026-12-01')), [2, 33]]]) {
    assert.ok(tally.length >= 8, `${tally.length} scores`);
    for (let i = 1; i < tally.length; i++) {
      assert.ok(tally[i][0] >= tally[i - 1][0] && tally[i][1] >= tally[i - 1][1], `the score went back: ${tally[i - 1]} to ${tally[i]}`);
    }
    assert.deepEqual(tally.at(-1), end);
  }
  // Lisa's ranks, in order, each on its day's life event.
  const ranks = ENTRIES.filter((e) => e.event?.rank).map((e) => [e.date, e.event.rank]);
  assert.deepEqual(ranks.map(([, r]) => r), LISA_RANKS);
  for (const [date, rank] of ranks) {
    const e = ENTRIES.find((x) => x.date === date);
    // In Dutch (§21), or in English in a month still to be told in Dutch.
    const all = [e.text, ...(e.notes || []).map((n) => n.text)].join(' ');
    assert.ok(all.includes(rank) || all.includes(RANKS[rung(rank)]), `${date}: the diary names the rank ${rank}`);
  }
  // Notes drawn over photos sit inside the picture.
  const photoNotes = ENTRIES.flatMap((e) => (e.photos || []).flatMap((p) => p.notes || []));
  assert.ok(photoNotes.length >= 5, `${photoNotes.length} notes over photos`);
  for (const n of photoNotes) assert.ok(n.x >= 0 && n.x < 0.9 && n.y >= 0 && n.y < 0.95 && n.text.length <= 40, JSON.stringify(n));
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

test('a family adventure in albums (§24): each a run of seven to fourteen days, a short "Previously" line or none, and no lesson spelled out', () => {
  // Every day carries its album: numbered in order, one unbroken run of days each, its day in it and its length.
  const runs = [];
  for (const e of ENTRIES) {
    if (runs.at(-1)?.n !== e.album.n) runs.push({ n: e.album.n, title: e.album.title, from: e.date, days: [] });
    runs.at(-1).days.push(e);
  }
  assert.deepEqual(runs.map((r) => r.n), runs.map((r, i) => i + 1), 'the albums, in order, each a run of days');
  assert.equal(new Set(runs.map((r) => r.title)).size, runs.length, 'every album has its own title');
  for (const r of runs) {
    assert.ok(r.days.length >= 7 && r.days.length <= 14, `album ${r.n} "${r.title}": ${r.days.length} days (7 to 14)`);
    r.days.forEach((e, k) => assert.deepEqual([e.album.day, e.album.of, !!e.album.opens], [k + 1, r.days.length, k === 0], `${e.date}: day ${k + 1} of ${r.n}`));
  }
  for (const e of ENTRIES) {
    // "Previously" is one short sentence, or dropped when the story stands on its own (§14).
    if (e.previously) assert.ok(!e.previously.includes('\n') && words(e.previously) <= 18, `${e.date}: one short "Previously" line`);
    assert.ok(!/^(Previously|Eerder)/.test(e.text), `${e.date}: the Previously line is kept apart from the text`);
    // The stories show it; the reader draws the lesson (the owner, 2026-12-02).
    const all = [e.previously, e.text, ...(e.notes || []).map((n) => n.text), ...(e.photos || []).map((p) => p.caption)].join(' ');
    assert.doesNotMatch(all, /\blessons?\b|\bmoral\b|lesson learned|\bmoraal\b|les geleerd/i, `${e.date}: a lesson spelled out`);
  }
});

test('Sam, Pim and the Thursday eagle: named on their days, on the life-events timeline, and the eagle keeps Thursdays', () => {
  const first = (re) => ENTRIES.find((e) => re.test(e.text))?.date;
  assert.equal(first(/\bAputsiaq\b/), '2026-09-06', 'Naja names the mother with her cubs');
  assert.equal(first(/\bSam\b/), '2026-09-17', 'Naja names Sam the day after his debut');
  assert.equal(first(/\bPim\b/), '2026-10-16', 'Pim is named the day after he is adopted');
  const titles = (re) => ENTRIES.filter((e) => re.test(e.event?.title || '')).map((e) => e.date);
  assert.ok(titles(/^Sam\b/).length >= 15, 'Sam on the timeline through the year');
  assert.ok(titles(/\bPim\b/).length >= 12, 'Pim on the timeline from October');
  assert.ok(titles(/eagle|arend/i).some((d) => d < '2026-09-10'), 'the eagle on the timeline from its first Thursday');
  assert.ok(titles(/eagle|arend/i).includes('2027-09-16'), 'the day the eagle comes close');
  assert.match(ENTRIES.find((e) => e.date === '2027-09-16').text, /eagle|arend/);
  assert.match(ENTRIES.find((e) => e.date === '2027-11-21').text, /Sam/);
  // A white-tailed eagle in the distance, once a week, on Thursdays.
  const thursdays = ENTRIES.filter((e) => new Date(e.date).getUTCDay() === 4);
  const seen = thursdays.filter((e) => /eagle|arend/i.test(e.text));
  assert.ok(seen.length >= thursdays.length * 0.75, `the eagle on ${seen.length} of ${thursdays.length} Thursdays`);
  // After Pim joins, a sighting of the family counts him in.
  for (const e of ENTRIES.filter((x) => x.cubs && x.date > '2026-10-15')) assert.match(e.cubs.how, /Pim|three|four|young|tracks/i, `${e.date}: ${e.cubs.how}`);
});

test('the first chapter: on the Baffin Island coast until the freeze-up, then out on the new ice', () => {
  const coast = ENTRIES.filter((e) => e.date < '2026-12-01');
  for (const e of coast.filter((e) => e.date < '2026-11-26')) assert.match(e.place, /^land/, `${e.date}: ashore before the freeze-up`);
  for (const e of coast.filter((e) => e.date >= '2026-11-26')) assert.ok(!e.place.startsWith('land'), `${e.date}: on the new ice`);
  assert.equal(coast.length, 90, 'on 1 December the blog is in its 91st day');
  // Sam from September, the adoption on 15 October, and a picture on about one day in five or more.
  assert.ok(coast.filter((e) => /\bSam\b/.test(e.text)).length >= 6, 'Sam visits every week or two');
  assert.match(coast.find((e) => e.date === '2026-10-15').text, /recruit|rekruut/);
  assert.ok(coast.filter((e) => e.photos?.length).length >= 15, 'the chapter has its photos');
});

test('Koen the professor (§17): his card says so, and his science runs through every season', () => {
  const html = fs.readFileSync(path.join(root, 'public/index.html'), 'utf8');
  assert.match(html, /<b>Koen<\/b><span>De professor\./, "Koen's family card");
  // A post shows him smart when he works something out: an experiment, a theory, a result, a report.
  const smart = /\bKoen\b[^]*\b(experiment|theory|result|data|research|worked out|works out|knew why|knows|explained|Professor|scientist|measur\w+|control|evidence|proef|theorie|hypothese|uitkomst|gegevens|onderzoek|rekende|uitgerekend|nagerekend|wetenschap\w*|meet|meten|controle|bewijs|voorspel\w*)\b/i;
  const posts = ENTRIES.filter((e) => smart.test(e.text));
  assert.ok(posts.length >= 30, `${posts.length} posts show Koen smart`);
  const seasons = { autumn: ['09', '10', '11'], winter: ['12', '01', '02'], spring: ['03', '04', '05'], summer: ['06', '07', '08'] };
  for (const [season, months] of Object.entries(seasons)) {
    const n = posts.filter((e) => months.includes(e.date.slice(5, 7))).length;
    assert.ok(n >= 5, `${season}: ${n} posts show Koen smart`);
  }
  // The family asks him: Lisa's "Report, Professor?" turns up more than once.
  assert.ok(ENTRIES.filter((e) => /(Report|Verslag), Professor\?/.test(e.text)).length >= 3, 'Lisa asks the professor');
});

test('Lisa and Koen are twins with two methods, Pim the youngest (§18)', () => {
  const html = fs.readFileSync(path.join(root, 'public/index.html'), 'utf8');
  const about = fs.readFileSync(path.join(root, 'public/about.html'), 'utf8');
  const card = (name) => html.match(new RegExp(`<b(?: id="[^"]*")?>(?:\\w+ )?${name}</b><span>([^<]*)</span>`))[1];
  assert.match(card('Koen'), /tweeling/i, "Koen's card");
  assert.match(card('Lisa'), /tweeling/i, "Lisa's card");
  assert.match(card('Pim'), /jongste/i, "Pim's card");
  // Nothing calls Koen smaller or clumsy: no sentence names him and then makes him small, a clown or a tumbler, or
  // calls a cub small and then names him (what a sentence says about Pim, up to the next comma, does not count).
  const words = String.raw`smaller|smallest|small (?:bear|cub|one|yearling)|little (?:bear|cub|one|professor)|tiny (?:bear|cub)|runt|clums\w*|clown\w*|fell over|falls over|fell off|tumbl\w*|upside down|rolled all the way|silly|kleiner|kleinste|klein(?:e)? (?:beer|beertje|welp|welpje|professor)|onhandig\w*|klunz\w*|clown\w*|viel om|valt om|struikel\w*|ondersteboven|buitel\w*|dommig`;
  const unkind = new RegExp(String.raw`\bKoen\b[^.!?]*\b(${words})\b|\b(small|smaller|smallest|little|tiny|kleine|kleinste) (cub|one|bear|yearling|welpje|beertje|beer)\b[^.!?]*\bKoen\b`, 'i');
  const texts = [card('Koen'), ...about.replace(/<[^>]+>/g, ' ').split(/(?<=[.!?])\s+/)];
  for (const e of ENTRIES) {
    texts.push(e.title || '', e.event?.title || '', ...(e.notes || []).map((n) => n.text));
    for (const p of e.photos || []) texts.push(p.caption, ...(p.notes || []).map((n) => n.text));
    texts.push(...e.text.split(/(?<=[.!?])\s+|\n+/));
  }
  const found = texts.filter((s) => unkind.test(s.replace(/\bPim\b[^,.;]*/g, '')));
  assert.deepEqual(found, [], 'sentences that make Koen small or clumsy');
  // The same problem solved two ways: Lisa tries and counts, Koen reasons it out, in every season.
  const both = ENTRIES.filter((e) => /Lisa's (way|manier)/.test(e.text) && /Koen's way|Koens manier/.test(e.text));
  assert.ok(both.length >= 12, `${both.length} posts show both methods`);
  const seasons = { autumn: ['09', '10', '11'], winter: ['12', '01', '02'], spring: ['03', '04', '05'], summer: ['06', '07', '08'] };
  for (const [season, months] of Object.entries(seasons)) {
    assert.ok(both.filter((e) => months.includes(e.date.slice(5, 7))).length >= 2, `${season}: both methods`);
  }
});

test('adventures like a funny children\'s book (§19): the animals talk, one thread, humans only as cameos', () => {
  const retold = ENTRIES.filter((e) => STORYBOOK_MONTHS.includes(e.date.slice(0, 7)));
  assert.ok(retold.length >= 28 * STORYBOOK_MONTHS.length, `${retold.length} posts in ${STORYBOOK_MONTHS.join(', ')}`);
  for (const e of retold) {
    assert.deepEqual(storyShape(e.text), [], `${e.date} "${e.title}"`);
    assert.ok(words(e.text) >= 40 && words(e.text) <= 150, `${e.date}: ${words(e.text)} words`);
  }
  // Every written month is retold in this shape.
  const months = [...new Set(ENTRIES.map((e) => e.date.slice(0, 7)))];
  assert.deepEqual(months.filter((m) => !STORYBOOK_MONTHS.includes(m)), [], 'months not yet retold');
  assert.equal(retold.length, ENTRIES.length, 'every post is retold');
  // The check itself: a field report with a human explaining and no animal speaking fails it.
  assert.deepEqual(storyShape('Kunuk read the tracks. Kunuk said the cub had jumped.\n\nThe sea, the eagle and Sam were there too.'),
    ['no animal speaks', 'humans named 2 times (Kunuk): a cameo at most', 'three threads or more: Sam, eagle, human']);
});

test('Lisa climbs every rank (§22): Cadet to Majoor on 7 December, one rung at a time, never down, never skipped', () => {
  const ranks = ENTRIES.filter((e) => e.event?.rank).map((e) => [e.date, e.event.rank]);
  assert.deepEqual(ranks, LADDER);
  assert.deepEqual(ladderSteps(ranks), [], 'each promotion one rung up Lisa\'s ladder');
  assert.deepEqual(LADDER.filter(([d]) => d <= '2026-12-07').map(([, r]) => r), ['Cadet', 'Soldaat', 'Korporaal', 'Sergeant', 'Luitenant', 'Kapitein', 'Majoor']);
  for (const [rank, month] of [['Cadet', '09'], ['Sergeant', '10'], ['Kapitein', '11']]) {
    assert.equal(LADDER.find(([, r]) => r === rank)[0].slice(5, 7), month, `${rank} in month ${month}`);
  }
  // Each promotion from Soldaat to Majoor is its own post: the rank in the title, Lisa's evidence, a paperwork pile
  // that grows, and a different family ceremony.
  const ceremony = { Soldaat: /\bSam\b/, Korporaal: /\bKoen\b[^]*\bgroet/i, Sergeant: /\bPim\b[^]*\bkelp|kelp[^]*\bPim\b/i, Luitenant: /\barend\b/, Kapitein: /\bMama\b[^]*\bsliep|slaap/i };
  for (const [date, rank] of LADDER.slice(1, 7)) {
    const e = ENTRIES.find((x) => x.date === date);
    const all = [e.text, ...(e.notes || []).map((n) => n.text)].join('\n');
    assert.match(e.title, new RegExp(`\\b${rank} Lisa\\b`), `${date}: the title names ${rank} Lisa`);
    assert.match(e.text, /\b[Bb]ewijs/, `${date}: Lisa's evidence`);
    assert.match(all, /papierwerk|formulier|dossier|drievoud/i, `${date}: the paperwork`);
    assert.match(e.text, SOUNDS, `${date}: a sound word for the little ones`);
    if (ceremony[rank]) assert.match(e.text, ceremony[rank], `${date}: the ${rank} ceremony`);
  }
  const today = ENTRIES.find((e) => e.date === '2026-12-07');
  assert.match(today.title, /\bMajoor Lisa\b/);
  assert.match(today.text, /\bKapitein\b[^]*\bMajoor\b/, 'from Kapitein to Majoor');
  for (const who of ['Koen', 'Pim', 'Sam', 'Mama']) assert.match(today.text, new RegExp(`\\b${who}\\b`), `${who} at the ceremony`);
  assert.match(ENTRIES.find((e) => e.date === '2026-12-10').text, /\barend\b[^]*\bLisa\b/, 'the eagle inspects the new Majoor on Thursday');
  // Every word of a post, its notes, its photos' captions and the notes drawn on them.
  const jump = /(sloeg|slaat|slaan|overslaan)[^.!?]*\brangen\b[^.!?]*\bover|rangen over(slaan|geslagen)|rechtstreeks van|in één sprong|straight from|skipp/i;
  for (const e of ENTRIES) {
    const all = [e.title, e.text, ...(e.notes || []).map((n) => n.text), ...(e.photos || []).flatMap((p) => [p.caption, ...(p.notes || []).map((n) => n.text)]), e.event?.title || ''].join('\n');
    assert.deepEqual(lowerRanks(e.date, all), [], `${e.date} "${e.title}" gives Lisa a lower rank`);
    assert.deepEqual(higherRanks(e.date, all), [], `${e.date} "${e.title}" gives Lisa a rank before she earned it`);
    assert.doesNotMatch(all, jump, `${e.date}: no joke about skipping ranks`);
  }
  const lisaCard = fs.readFileSync(path.join(root, 'public/index.html'), 'utf8').match(/<b id="lisa-name">([^<]*)<\/b><span>([^<]*)<\/span>/);
  assert.equal(lisaCard[1], 'Majoor Lisa', 'the page ships with her rank of today');
  assert.doesNotMatch(lisaCard[2], jump, 'the family card: no jump');
  assert.match(lisaCard[2], /Cadet[^]*Majoor/, 'the family card: the climb');
  // The checker itself.
  assert.deepEqual(lowerRanks('2027-01-26', 'Corporal Lisa first at the table. Captain Pim on the floe.'), ['Corporal']);
  assert.deepEqual(lowerRanks('2026-12-07', 'Kapitein Lisa is now Majoor Lisa'), []);
  assert.deepEqual(lowerRanks('2026-10-11', 'Cadet Lisa keurt de nieuwe'), ['Cadet']);
  assert.deepEqual(higherRanks('2026-11-20', 'Majoor Lisa voorop'), ['Majoor']);
  assert.deepEqual(higherRanks('2027-10-15', 'Kolonel Lisa voorop. De staf van de Generaal: besteld.'), []);
  assert.deepEqual(ladderSteps([['2026-09-06', 'Cadet'], ['2026-12-07', 'Majoor']]), ['2026-12-07: Majoor (expected Soldaat)']);
  assert.deepEqual(ladderSteps([['2026-09-06', 'Cadet'], ['2026-09-27', 'Soldaat'], ['2026-10-02', 'Cadet']]), ['2026-10-02: Cadet (expected Korporaal)']);
  // Fun for everybody: a sound for the little ones, the twins for older kids, a wink for the grown-ups, all seasons.
  for (const date of FOR_EVERYBODY) {
    const e = ENTRIES.find((x) => x.date === date);
    const all = [e.text, ...(e.notes || []).map((n) => n.text)].join('\n');
    assert.match(e.text, SOUNDS, `${date}: a sound word`);
    assert.ok(/\bLisa\b/.test(e.text) && /\bKoen\b/.test(e.text), `${date}: both twins`);
    assert.match(all, WINKS, `${date}: a grown-up wink`);
  }
  assert.ok(FOR_EVERYBODY.length >= 12);
  for (const months of [['09', '10', '11'], ['12', '01', '02'], ['03', '04', '05'], ['06', '07', '08']]) {
    assert.ok(FOR_EVERYBODY.some((d) => months.includes(d.slice(5, 7))), `a post for everybody in months ${months}`);
  }
});

test('in Dutch (§21): the months told in Dutch carry no English, and the facts strip, chapters and timeline are Dutch', () => {
  // The owner, 2026-12-07: "Maak het Nederlands". The months told in Dutch so far (tools/nl.js); the rest follow.
  const dutch = ENTRIES.filter((e) => DUTCH_MONTHS.includes(e.date.slice(0, 7)));
  // Every written day, from day 1 to the end of the year (a later part adds its months to DUTCH_MONTHS).
  assert.equal(dutch.length, ENTRIES.length, 'every post in Dutch');
  for (const e of dutch) {
    const words = [e.title, e.previously, e.text, ...(e.notes || []).map((n) => n.text), e.event?.title, e.album.title,
      ...(e.photos || []).flatMap((p) => [p.caption, ...(p.notes || []).map((n) => n.text)])].filter(Boolean).join('\n');
    assert.deepEqual(englishWords(words), [], `${e.date} "${e.title}"`);
    assert.doesNotMatch(words, /\bMum\b|Snowgrass|\bvs\.|Previously/, `${e.date}: Mama, Tilly Sneeuwgras, tegen, Eerder`);
  }
  // The facts strip of every day: a Dutch place (with a decimal comma) and Dutch weather.
  for (const e of ENTRIES) {
    assert.match(e.place, /^(land|zee-ijs|vast ijs)\b.*\d+,\d° N \d+,\d° W$/, `${e.date}: ${e.place}`);
    assert.deepEqual(englishWords(`${e.place} ${e.weather}`), [], `${e.date}: ${e.weather}`);
  }
  // The checker knows English when it sees it, and leaves Dutch alone.
  assert.deepEqual(englishWords('"Who bit my ear?" said Mum.'), ['who', 'my', 'said']);
  assert.deepEqual(englishWords('"Wie beet er in mijn oor?" zei Mama. Het was donderdag, de wind is op de zee.'), []);
});

test('Lisa and Koen are the heroes (§23): their talent and effort solve the problem, it ends well, never by luck', () => {
  const byDate = Object.fromEntries(ENTRIES.map((e) => [e.date, e]));
  // A dozen posts or more, in every season, where the twins solve it: Lisa's records, Koen's reasoning, and effort.
  assert.ok(HEROES.length >= 12, `${HEROES.length} hero posts`);
  const seasons = { autumn: ['09', '10', '11'], winter: ['12', '01', '02'], spring: ['03', '04', '05'], summer: ['06', '07', '08'] };
  for (const [season, months] of Object.entries(seasons)) {
    assert.ok(HEROES.some((d) => months.includes(d.slice(5, 7))), `${season}: a post where the twins save the day`);
  }
  for (const date of HEROES) {
    const { text, title } = byDate[date];
    assert.ok(/\bLisa\b/.test(text) && /\bKoen\b/.test(text), `${date} "${title}": both twins`);
    assert.match(text, LISA_TALENT, `${date} "${title}": Lisa remembers, counts or leads`);
    assert.match(text, KOEN_TALENT, `${date} "${title}": Koen reasons it out`);
    assert.match(text, EFFORT, `${date} "${title}": they keep at it or work together`);
    assert.doesNotMatch(text.split(/\n\s*\n/).at(-1), GLOOM, `${date} "${title}": ends well`);
  }
  // Nowhere in the year does luck solve it, and the old endings where a grown-up or luck saved the day are gone.
  for (const e of ENTRIES) assert.doesNotMatch(e.text, LUCK, `${e.date} "${e.title}": solved by luck`);
  for (const old of [/Nu nog het geluk/, /Mama heeft altijd een plan/, /Verder at er niemand vandaag/, /"Mama wint," zei Koen/, /"We halen hem op," zei Mama/,
    /Mama had hem gewoon uitgelopen/, /Niemand loopt Mama eruit/, /"Die komen," zei Mama/, /Wij leren de kaart van haar/,
    /Onder het ijs zwom de zeehond naar een ander gat/, /Toen stond Mama op\. Ze stond alleen maar op/]) {
    assert.ok(!ENTRIES.some((e) => old.test(e.text)), `an old ending: ${old}`);
  }
  // The check itself: a post where Mama solves it alone and luck ends it fails.
  const mamaAlone = 'Mama vond het gat. Mama ving de zeehond. "Geluk gehad," zei Pim.';
  assert.ok(!LISA_TALENT.test(mamaAlone) && !KOEN_TALENT.test(mamaAlone) && LUCK.test(mamaAlone));
});

test('real adventures as albums (§24): a told album is a quest with our own rivals, the twins win it, and it ends in a feast; no names from existing comics', () => {
  const albums = JSON.parse(fs.readFileSync(path.join(root, 'tools/albums.json'), 'utf8')).albums;
  const told = albums.map((a, i) => ({ ...a, n: i + 1 })).filter((a) => a.told);
  assert.ok(told.length >= 1, 'at least one album told from start to feast');
  for (const a of told) {
    const posts = ENTRIES.filter((e) => e.album.n === a.n);
    const all = posts.map((e) => e.text).join('\n\n');
    // A journey with rivals: at least three of our own recurring cast meet the family on the way.
    const cast = Object.entries(ALBUM_CAST).filter(([, re]) => re.test(all)).map(([k]) => k);
    assert.ok(cast.length >= 3, `album ${a.n} "${a.title}": its rivals and side characters (${cast.join(', ')})`);
    // Every page moves it on and the bears talk; the twins carry it; the last page is the feast on the ice.
    for (const e of posts) assert.match(e.text, /"[^"]+"/, `${e.date}: the bears talk`);
    // Before Naja names them (6 September 2026) the twins are the climbing cub and the sniffing cub.
    const twins = (e) => (/\bLisa\b/.test(e.text) && /\bKoen\b/.test(e.text)) || (e.date < '2026-09-06' && /klimwelpje/.test(e.text) && /snuffelwelpje/.test(e.text));
    assert.ok(posts.filter(twins).length >= posts.length * 0.75, `album ${a.n}: Lisa and Koen lead it`);
    assert.match(posts.at(-1).text, /\bfeest/i, `album ${a.n}: it closes with a feast`);
    // On the ice; on land in summer the feast stays a feast: while the family waits ashore for the ice (from the
    // swim in late July to the freeze-up in late November) an album may close with its feast on the beach.
    const last = posts.at(-1);
    const ashoreSeason = last.date.slice(5) >= '07-25' && last.date.slice(5) <= '11-25';
    assert.ok(!last.place.startsWith('land') || ashoreSeason, `album ${a.n}: the feast is on the ice`);
    // From the second page on, a one-sentence "Eerder" says where the album stands.
    assert.ok(posts.slice(1).filter((e) => e.previously).length >= posts.length / 2, `album ${a.n}: Eerder lines`);
  }
  // Inspiration only: no name, place or catchphrase of an existing comic anywhere the reader sees.
  const files = ['public/index.html', 'public/about.html', 'public/privacy.html', 'public/disclaimer.html', 'public/js/app.js', 'tools/albums.json'];
  const seen = [...ENTRIES.map((e) => [e.date, JSON.stringify(e)]), ...files.map((f) => [f, fs.readFileSync(path.join(root, f), 'utf8')])]
    .flatMap(([where, text]) => comicNames(text).map((n) => `${where}: ${n}`));
  assert.deepEqual(seen, [], 'names from existing comics');
  // The checker knows them when it sees them, and leaves our own cast and plain Dutch alone.
  assert.deepEqual(comicNames('Asterix en Obelix drinken toverdrank. Rare jongens!'), ['Asterix', 'Obelix', 'toverdrank', 'Rare jongens']);
  assert.deepEqual(comicNames('De Pochpoten, Snorrebaas en een flinke storm. Koen dommelde.'), []);
  assert.ok(COMIC_NAMES.length >= 40);
});
