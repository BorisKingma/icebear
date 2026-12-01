// Checks one month of diary text against the rules the tests hold it to: one entry per day, 80 to 300 words
// (a few short days allowed), no markdown. Usage: node tools/check-diary.js 2027-04
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const month = process.argv[2];
const days = JSON.parse(fs.readFileSync(path.join(root, 'entries', `${month}.json`), 'utf8')).map((e) => e.date);
const parts = fs.readFileSync(path.join(root, 'diary', `${month}.md`), 'utf8').split(/^## (\d{4}-\d{2}-\d{2})[^\n]*\n/m);
const text = {};
for (let i = 1; i < parts.length; i += 2) text[parts[i]] = parts[i + 1].trim();
const problems = [];
let short = 0;
let total = 0;
for (const d of days) {
  const t = text[d];
  if (!t) { problems.push(`${d}: no entry`); continue; }
  const n = t.split(/\s+/).filter(Boolean).length;
  total += n;
  if (n < 80) short++;
  if (n > 300) problems.push(`${d}: ${n} words (at most 300)`);
  if (/^#|\*\*|^- /m.test(t)) problems.push(`${d}: carries markdown`);
}
for (const d of Object.keys(text)) if (!days.includes(d)) problems.push(`${d}: not a day of ${month}`);
if (short > 4) problems.push(`${short} short entries (at most 4 under 80 words)`);
console.log(`${month}: ${Object.keys(text).length} entries, ${total} words, ${short} short`);
for (const p of problems) console.log(`  ${p}`);
process.exitCode = problems.length ? 1 : 0;
