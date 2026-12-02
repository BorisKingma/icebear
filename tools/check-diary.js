// Checks one month of diary text against the rules the tests hold it to: one entry per day, 80 to 300 words
// (a few short days allowed), no markdown;
// margin notes (one-line paragraphs starting with "> ") are not text. Usage: node tools/check-diary.js 2027-04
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
  if (!text[d]) { problems.push(`${d}: no entry`); continue; }
  // Margin notes ("> " one-liners) are not counted as text; each is one short line.
  const paras = text[d].split(/\n\s*\n/).map((p) => p.trim());
  // The first paragraph is one "Previously: ..." sentence on one line; it is not counted as text.
  const prev = paras[0].startsWith('Previously: ') ? paras.shift() : null;
  if (!prev) problems.push(`${d}: no "Previously: " line first`);
  else if (prev.includes('\n') || prev.split(/\s+/).length > 36) problems.push(`${d}: the Previously line is not one short line`);
  if (/\blessons?\b|\bmoral\b/i.test(text[d])) problems.push(`${d}: states a lesson (let the story show it)`);
  for (const n of paras.filter((p) => p.startsWith('> '))) {
    if (n.includes('\n') || n.length - 2 > 70) problems.push(`${d}: margin note too long or not one line: ${n.slice(0, 40)}`);
  }
  const t = paras.filter((p) => !p.startsWith('> ')).join('\n\n');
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
