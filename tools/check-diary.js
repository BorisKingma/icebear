// Checks one month of diary text against the rules the tests hold it to (§14: one small funny story a day):
// one entry per day, 40 to 90 words of story (aim 55 to 75, §15), short paragraphs, no markdown, and no field-log
// numbers in the story (no times, coordinates, km, °C, kg, totals: those live in the facts strip and on the map).
// An optional first paragraph "Previously: ..." is one short sentence. Margin notes (one-line paragraphs
// starting with "> ") are not story text; the "Koen vs. wind" tally lives there.
// Usage: node tools/check-diary.js 2027-04
import fs from 'node:fs';
import path from 'node:path';
import { STORYBOOK_MONTHS, storyShape } from './storybook.js';

const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const month = process.argv[2];
const days = JSON.parse(fs.readFileSync(path.join(root, 'entries', `${month}.json`), 'utf8')).map((e) => e.date);
const parts = fs.readFileSync(path.join(root, 'diary', `${month}.md`), 'utf8').split(/^## (\d{4}-\d{2}-\d{2})([^\n]*)\n/m);
const text = {};
const titles = {};
for (let i = 1; i < parts.length; i += 3) { text[parts[i]] = parts[i + 2].trim(); titles[parts[i]] = parts[i + 1].trim(); }

// A story carries no field-log numbers: any digit outside the collar's name, or a unit, is a finding.
const LOG = /\d|°|\bkm\b|\bkg\b|m\/s|\bper ?cent\b/;
const storyText = (t) => t.replace(/\bBB-117\b|\b117\b/g, '');

// §15 (the owner, 2026-12-04): told by Tilly Sneeuwgras (§21: in Dutch) for kids, 40 to 90 words a post; §24 (2026-12-08):
// an album page may run to about 150 words, so the adventure has room.
const most = 150;
const problems = [];
let total = 0;
for (const d of days) {
  if (!text[d]) { problems.push(`${d}: no entry`); continue; }
  if (!titles[d] || titles[d].length > 60) problems.push(`${d}: a title of at most 60 characters`);
  const paras = text[d].split(/\n\s*\n/).map((p) => p.trim());
  const prev = /^(Previously|Eerder): /.test(paras[0]) ? paras.shift() : null;
  if (prev && (prev.includes('\n') || prev.split(/\s+/).length > 18)) problems.push(`${d}: the Previously line is not one short sentence`);
  if (/\blessons?\b|\bmoral\b|\bmoraal\b|\bles geleerd\b/i.test(text[d])) problems.push(`${d}: states a lesson (let the story show it)`);
  for (const n of paras.filter((p) => p.startsWith('> '))) {
    if (n.includes('\n') || n.length - 2 > 70) problems.push(`${d}: margin note too long or not one line: ${n.slice(0, 40)}`);
  }
  const body = paras.filter((p) => !p.startsWith('> '));
  const t = body.join('\n\n');
  const n = t.split(/\s+/).filter(Boolean).length;
  total += n;
  if (n < 40 || n > most) problems.push(`${d}: ${n} words (40 to ${most})`);
  if (body.length > 5) problems.push(`${d}: ${body.length} paragraphs (at most 5)`);
  if (LOG.test(storyText(t))) problems.push(`${d}: a number or unit in the story: ${storyText(t).match(new RegExp(`.{0,20}(${LOG.source}).{0,20}`))?.[0]}`);
  if (/^#|\*\*|^- /m.test(t)) problems.push(`${d}: carries markdown`);
  // §19: a month retold as children's-book adventures keeps their shape.
  if (STORYBOOK_MONTHS.includes(month)) for (const p of storyShape(t)) problems.push(`${d}: ${p}`);
}
for (const d of Object.keys(text)) if (!days.includes(d)) problems.push(`${d}: not a day of ${month}`);
console.log(`${month}: ${Object.keys(text).length} entries, ${total} words, ${Math.round(total / Math.max(days.length, 1))} a day`);
for (const p of problems) console.log(`  ${p}`);
process.exitCode = problems.length ? 1 : 0;
