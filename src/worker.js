// icebear's Worker: serves a diary day only once its date has come (a new day at 06:00 UTC);
// everything else comes from public/.
import { ENTRIES } from '../entries/index.js';

export const FIRST_DAY = '2026-12-01';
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

export function handleApi(url, now = Date.now(), entries = ENTRIES) {
  const days = published(now, entries);
  if (url.pathname === '/api/days') {
    return json({
      today: days.length ? days[days.length - 1].date : null,
      days: days.map((e) => ({
        date: e.date, day: dayNumber(e.date), lat: e.lat, lon: e.lon, km: e.km,
        ...(e.cubs ? { cubs: e.cubs } : {}),
      })),
    });
  }
  const m = /^\/api\/day\/(\d{4}-\d{2}-\d{2})$/.exec(url.pathname);
  if (m) {
    const e = days.find((d) => d.date === m[1]);
    if (!e) return json({ error: 'No entry for that day yet.' }, 404);
    const { kind, ...rest } = e;
    return json({ ...rest, day: dayNumber(e.date) });
  }
  return json({ error: 'Not found.' }, 404);
}

// A diary photo (/photos/<date>-<n>.webp) is served only once its day has come.
export function photoAllowed(pathname, now = Date.now()) {
  const m = /^\/photos\/(\d{4}-\d{2}-\d{2})-\d+\.webp$/.exec(pathname);
  return Boolean(m) && m[1] >= FIRST_DAY && m[1] <= diaryToday(now);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      if (request.method !== 'GET' && request.method !== 'HEAD') return json({ error: 'GET only.' }, 405);
      return handleApi(url);
    }
    if (url.pathname.startsWith('/photos/') && !photoAllowed(url.pathname)) {
      return new Response('Not found.', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
    }
    return env.ASSETS.fetch(request);
  },
};
