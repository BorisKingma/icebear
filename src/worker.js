// icebear's Worker: serves a diary day only once its date has come (a new day at 06:00 UTC);
// everything else comes from public/.
import { ENTRIES } from '../entries/index.js';

export const FIRST_DAY = '2026-09-02';
const DAY_MS = 864e5;

// The diary's date at an instant: the day turns at 06:00 UTC.
export function diaryToday(now = Date.now()) {
  return new Date(now - 6 * 3600e3).toISOString().slice(0, 10);
}
export function dayNumber(date) {
  return Math.round((Date.parse(date) - Date.parse(FIRST_DAY)) / DAY_MS) + 1;
}

export function published(now = Date.now(), entries = ENTRIES) {
  const today = diaryToday(now);
  return entries.filter((e) => e.date <= today);
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'public, max-age=300',
      'x-content-type-options': 'nosniff',
    },
  });
}

// A post's title: its diary heading, or (while a month is still being written) the place without its coordinates.
export function postTitle(e) {
  if (e.title) return e.title;
  const p = String(e.place || '').replace(/,?\s*\d+([.,]\d+)?° [NS] \d+([.,]\d+)?° [EW]\s*$/, '').trim();
  return p ? p[0].toUpperCase() + p.slice(1) : 'Veldnotitie';
}

// The first lines of a post for the feed: its first paragraph of story (a time stamp, if any, dropped); else the
// Previously line.
export function excerpt(e, max = 160) {
  const story = String(e.text || '').split(/\n\s*\n/).map((t) => t.trim().replace(/^\d{2}:\d{2}\s+/, '')).find(Boolean);
  let s = story || (e.previously ? `Eerder: ${e.previously}` : '');
  s = s.replace(/\s+/g, ' ').trim();
  if (s.length > max) s = `${s.slice(0, max).replace(/[\s,;:.]+\S*$/, '')}…`;
  return s;
}

export function handleApi(url, now = Date.now(), entries = ENTRIES) {
  const days = published(now, entries);
  if (url.pathname === '/api/days') {
    return json({
      today: days.length ? days[days.length - 1].date : null,
      days: days.map((e) => ({
        date: e.date, day: dayNumber(e.date), lat: e.lat, lon: e.lon, km: e.km,
        // What the feed's card shows: only of a day that has come, like everything else here.
        title: postTitle(e),
        // The album the day belongs to and where the day is in it (§24); the album's later posts stay unsent.
        ...(e.album ? { album: { n: e.album.n, title: e.album.title, day: e.album.day, of: e.album.of } } : {}),
        ...(e.photos?.length ? { photo: e.photos[0].src } : {}),
        excerpt: excerpt(e),
        // A sighting of the young, for the map's mark (the field note on how they were seen stays in the repo).
        ...(e.cubs ? { cubs: { count: e.cubs.count } } : {}),
        // A life event is listed with its day, so one still to come is never sent.
        ...(e.event ? { event: e.event } : {}),
      })),
    });
  }
  const m = /^\/api\/day\/(\d{4}-\d{2}-\d{2})$/.exec(url.pathname);
  if (m) {
    const e = days.find((d) => d.date === m[1]);
    if (!e) return json({ error: 'Voor die dag is er nog geen verhaal.' }, 404);
    const { kind, cubs, ...rest } = e;
    return json({ ...rest, ...(cubs ? { cubs: { count: cubs.count } } : {}), day: dayNumber(e.date) });
  }
  return json({ error: 'Niet gevonden.' }, 404);
}

// A diary photo is public/photos/<date>-<n>-<key>.webp, the key a hash of the file: its name is given out only
// with its day (the day's entry, and the day's card in /api/days), so a later day's photo cannot be found before its day.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      if (request.method !== 'GET' && request.method !== 'HEAD') return json({ error: 'Alleen GET.' }, 405);
      return handleApi(url);
    }
    return env.ASSETS.fetch(request);
  },
};
