// Builds entries/<yyyy-mm>.json: one entry a day with BB-117's daily fix, the weather and the diary text
// from diary/<yyyy-mm>.md ("## yyyy-mm-dd" headings). The track is a seeded walk between waypoints,
// with short days for storms, kills and rest, checked against the land and the month's ice.
// Usage: node tools/build-track.js
import fs from 'node:fs';
import path from 'node:path';
import { km, onLand, iceAt } from '../public/js/geo.js';
import { weatherNl, placeNl } from './nl.js';

const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const land = JSON.parse(fs.readFileSync(path.join(root, 'public/data/land.json'), 'utf8')).polygons;
const ice = JSON.parse(fs.readFileSync(path.join(root, 'public/data/ice.json'), 'utf8'));
const plan = JSON.parse(fs.readFileSync(path.join(root, 'tools/plan.json'), 'utf8'));

function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let rand = rng(117);
const gauss = () => { let s = 0; for (let i = 0; i < 6; i++) s += rand(); return (s - 3) / Math.sqrt(0.5); };

const addDays = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const deg = Math.PI / 180;
function step(p, distKm, bearingDeg) {
  const d = distKm / 6371.0088;
  const b = bearingDeg * deg;
  const la = p.lat * deg;
  const lo = p.lon * deg;
  const la2 = Math.asin(Math.sin(la) * Math.cos(d) + Math.cos(la) * Math.sin(d) * Math.cos(b));
  const lo2 = lo + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(la), Math.cos(d) - Math.sin(la) * Math.sin(la2));
  return { lat: la2 / deg, lon: lo2 / deg };
}
function bearing(a, b) {
  const y = Math.sin((b.lon - a.lon) * deg) * Math.cos(b.lat * deg);
  const x = Math.cos(a.lat * deg) * Math.sin(b.lat * deg) - Math.sin(a.lat * deg) * Math.cos(b.lat * deg) * Math.cos((b.lon - a.lon) * deg);
  return Math.atan2(y, x) / deg;
}
const okOnIce = (p, month) => !onLand(p.lon, p.lat, land) && iceAt(p.lon, p.lat, month, ice);

// Daily distance by the kind of day (km).
function dayKm(kind) {
  switch (kind) {
    case 'storm': return 0.3 + rand() * 2.5;
    case 'kill': return 0.5 + rand() * 3;
    case 'rest': return 1 + rand() * 5;
    case 'long': return 48 + rand() * 18;
    default: return 8 + rand() * 24;
  }
}

// One stretch of track: its first day at its start (a day's walk from where the stretch before ended), then a
// seeded walk towards each waypoint in turn. The chapter before the main year (plan.before) has its own seed, so the
// year from 1 December keeps the track, weather and numbers its diary was written to.
const days = [];
function walk(seg, seed) {
  rand = rng(seed);
  let pos = days.length ? days[days.length - 1] : null;
  let date = seg.start.date;
  let temp = plan.months[date.slice(5, 7)].temp;
  for (const wp of seg.waypoints) while (date <= wp.until) {
    const month = date.slice(5, 7);
    const kind = plan.days[date] || 'normal';
    let next = { lat: seg.start.lat, lon: seg.start.lon };
    if (date !== seg.start.date) {
      const want = dayKm(kind) * (wp.land ? seg.pace || 1 : 1);
      const toward = km(pos, wp);
      const aim = bearing(pos, wp);
      let found = null;
      for (let tries = 0; tries < 200 && !found; tries++) {
        const spread = toward < 15 ? 180 : 55 + tries;
        const b = aim + gauss() * spread * 0.5;
        const d = Math.min(want * (1 - tries / 250), 72);
        const q = step(pos, d, b);
        if (wp.land ? onLand(q.lon, q.lat, land) : okOnIce(q, month)) found = q;
      }
      if (!found) throw new Error(`no step on ${date} from ${pos.lat},${pos.lon}`);
      next = found;
    }
    const m = plan.months[month];
    temp = temp + (m.temp - temp) * 0.3 + gauss() * 2.2 + (kind === 'storm' ? 4 : 0);
    days.push({
      date,
      lat: Math.round(next.lat * 1000) / 1000,
      lon: Math.round(next.lon * 1000) / 1000,
      km: pos ? Math.round(km(pos, next) * 10) / 10 : 0,
      kind,
      tempC: Math.round(temp),
      weather: plan.weather[date] || pick(m.weather),
    });
    pos = next;
    date = addDays(date, 1);
  }
}
if (plan.before) walk(plan.before, plan.before.seed);
walk(plan, 117);
function pick(list) { return list[Math.floor(rand() * list.length)]; }

function placeName(p) {
  let best = null;
  const ashore = onLand(p.lon, p.lat, land);
  for (const n of plan.places) {
    if (Boolean(n.land) !== ashore) continue;
    const d = km(p, n);
    if (d <= n.radius && (!best || d < best.d)) best = { d, n };
  }
  if (best) return placeNl(best.n.prefix, best.n.name, p.lat, p.lon);
  return placeNl(undefined, ashore, p.lat, p.lon);
}

function readDiary(month) {
  const file = path.join(root, 'diary', `${month}.md`);
  const out = {};
  if (!fs.existsSync(file)) return out;
  // "## yyyy-mm-dd Title": the words after the date are the post's title in the blog feed.
  const parts = fs.readFileSync(file, 'utf8').split(/^## (\d{4}-\d{2}-\d{2})([^\n]*)\n/m);
  for (let i = 1; i < parts.length; i += 3) out[parts[i]] = { title: parts[i + 1].trim(), ...splitNotes(parts[i + 2].trim()) };
  return out;
}

// A margin note is a one-line paragraph starting with "> ": it is kept apart from the text, with the number of the
// paragraph it comments on (counted from 0), so the page can write it in the margin beside that paragraph.
// The first paragraph, "Previously: ...", is one sentence on where the family is, for a reader who opens any day.
function splitNotes(raw) {
  const body = [];
  const notes = [];
  let previously = '';
  for (const para of raw.split(/\n\s*\n/)) {
    const t = para.trim();
    if (!body.length && !notes.length && !previously && /^(Previously|Eerder): /.test(t)) previously = t.replace(/^\w+: /, '').trim();
    else if (t.startsWith('> ')) notes.push({ after: Math.max(body.length - 1, 0), text: t.slice(2).trim() });
    else if (t) body.push(t);
  }
  return { previously, text: body.join('\n\n'), notes };
}

// The albums of the family's year (tools/albums.json, §24): each day carries its album's number and title, its day in
// the album and the album's length, so the page can say "dag 3 van 12"; the first day opens the album.
const albums = JSON.parse(fs.readFileSync(path.join(root, 'tools/albums.json'), 'utf8')).albums;
const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
function albumOf(date, lastDate) {
  const i = albums.findLastIndex((c) => c.from <= date);
  if (i < 0) return {};
  const end = albums[i + 1] ? addDays(albums[i + 1].from, -1) : lastDate;
  return { album: { n: i + 1, title: albums[i].title, day: daysBetween(albums[i].from, date) + 1, of: daysBetween(albums[i].from, end) + 1,
    ...(albums[i].from === date ? { opens: true } : {}) } };
}

// A day's photographs (tools/photos.json), those whose file is in public/photos as <date>-<n>-<key>.webp
// (tools/key-photos.js): only the entry names the file, and the Worker gives the entry out only on its day.
const photoList = JSON.parse(fs.readFileSync(path.join(root, 'tools/photos.json'), 'utf8')).photos;
const photoFiles = fs.existsSync(path.join(root, 'public/photos')) ? fs.readdirSync(path.join(root, 'public/photos')) : [];
function photosOf(date) {
  const list = (photoList[date] || [])
    .map((p, i) => {
      const file = photoFiles.find((f) => new RegExp(`^${date}-${i + 1}-[0-9a-f]{16}\\.webp$`).test(f));
      return { src: file && `/photos/${file}`, caption: p.caption, ...(p.notes ? { notes: p.notes } : {}) };
    })
    .filter((p) => p.src);
  return list.length ? { photos: list } : {};
}

// A day's life event for the timeline (tools/events.json): a milestone or an update on how the bears are doing;
// a promotion of Lisa's carries her new rank.
const eventList = JSON.parse(fs.readFileSync(path.join(root, 'tools/events.json'), 'utf8')).events;
function eventOf(date) {
  const ev = eventList[date];
  return ev ? { event: { kind: ev.kind, title: ev.title, ...(ev.rank ? { rank: ev.rank } : {}) } } : {};
}

const byMonth = {};
for (const d of days) (byMonth[d.date.slice(0, 7)] ||= []).push(d);
fs.mkdirSync(path.join(root, 'entries'), { recursive: true });
for (const [month, list] of Object.entries(byMonth)) {
  const text = readDiary(month);
  const extra = plan.sightings || {};
  const out = list.map((d) => ({
    date: d.date,
    place: placeName(d),
    lat: d.lat,
    lon: d.lon,
    km: d.km,
    tempC: d.tempC,
    weather: weatherNl(d.weather),
    kind: d.kind,
    ...(extra[d.date] ? { cubs: extra[d.date] } : {}),
    ...albumOf(d.date, days.at(-1).date),
    ...(text[d.date]?.title ? { title: text[d.date].title } : {}),
    ...(text[d.date]?.previously ? { previously: text[d.date].previously } : {}),
    text: text[d.date]?.text || '',
    ...(text[d.date]?.notes.length ? { notes: text[d.date].notes } : {}),
    ...photosOf(d.date),
    ...eventOf(d.date),
  }));
  fs.writeFileSync(path.join(root, 'entries', `${month}.json`), JSON.stringify(out, null, 1) + '\n');
  const missing = out.filter((e) => !e.text).length;
  console.log(`${month}: ${out.length} days, ${missing} without text, ${Math.round(out.reduce((s, e) => s + e.km, 0))} km`);
}
