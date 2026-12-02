// Prints a month's skeleton (date, place, km, kind of day, temperature, weather, yearling sightings),
// the facts a writer of diary/<yyyy-mm>.md has to agree with. Run tools/build-track.js first.
// Usage: node tools/skeleton.js 2027-04
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const month = process.argv[2];
const list = JSON.parse(fs.readFileSync(path.join(root, 'entries', `${month}.json`), 'utf8'));
const first = Date.parse('2026-09-02');
for (const e of list) {
  const day = Math.round((Date.parse(e.date) - first) / 864e5) + 1;
  console.log([`${e.date} (day ${day})`, e.place, `${e.km} km`, e.kind, `${e.tempC} °C`, e.weather,
    e.cubs ? `yearlings seen: ${e.cubs.how}` : ''].filter(Boolean).join(' | '));
}
