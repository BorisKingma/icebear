// Writes public/data/ice.json: a coarse month-by-cell sea-ice mask for Baffin Bay and around it.
// It is a simplified climatology (roughly where the ice concentration is above about half in a
// typical recent year), drawn from the public sea-ice charts' general pattern, not any one year.
// Usage: node tools/build-ice.js
import fs from 'node:fs';
import path from 'node:path';
import { BOX, CELL } from '../public/js/geo.js';

const __dirname = path.dirname(new URL(import.meta.url).pathname);

// North Water polynya: open water or thin ice much of the winter.
const northWater = (lat, lon) => lat >= 76 && lat < 78.5 && lon >= -76 && lon < -70;

const RULES = {
  '01': (lat, lon) => (lat >= 64 && lon <= -60) || (lat >= 69 && lon <= -51),
  '02': (lat, lon) => (lat >= 62 && lon <= -58) || (lat >= 68 && lon <= -50),
  '03': (lat, lon) => (lat >= 62 && lon <= -58) || (lat >= 68 && lon <= -50),
  '04': (lat, lon) => (lat >= 62 && lon <= -59) || (lat >= 68.5 && lon <= -50),
  '05': (lat, lon) => (lat >= 64 && lon <= -60) || (lat >= 70 && lon <= -52),
  '06': (lat, lon) => (lat >= 67 && lon <= -60) || (lat >= 73 && lon <= -56 && lat < 76),
  '07': (lat, lon) => lat >= 66.5 && lat < 74 && lon <= -63,
  '08': () => false,
  '09': () => false,
  '10': (lat, lon) => lat >= 76 && lon <= -72,
  '11': (lat, lon) => (lat >= 72 && lon <= -63) || (lat >= 68 && lon <= -66),
  '12': (lat, lon) => (lat >= 66 && lon <= -62) || (lat >= 71 && lon <= -57),
};
const winter = new Set(['12', '01', '02', '03', '04']);

const rows = Math.round((BOX.north - BOX.south) / CELL.dLat);
const cols = Math.round((BOX.east - BOX.west) / CELL.dLon);
const months = {};
for (const [m, rule] of Object.entries(RULES)) {
  const out = [];
  for (let r = 0; r < rows; r++) {
    let s = '';
    const lat = BOX.north - (r + 0.5) * CELL.dLat;
    for (let c = 0; c < cols; c++) {
      const lon = BOX.west + (c + 0.5) * CELL.dLon;
      let ice = rule(lat, lon);
      if (ice && winter.has(m) && northWater(lat, lon)) ice = false;
      s += ice ? '1' : '0';
    }
    out.push(s);
  }
  months[m] = out;
}
const file = path.join(__dirname, '..', 'public', 'data', 'ice.json');
fs.writeFileSync(file, JSON.stringify({
  note: 'Approximate sea ice by month, simplified; not a chart of any one day.',
  box: BOX, cell: CELL, months,
}));
console.log(`ice mask ${rows}x${cols} x 12 months`);
