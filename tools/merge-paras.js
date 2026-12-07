// Folds each post of a month into at most four story paragraphs (§19), joining the shortest neighbouring pair first;
// the "Previously" line and the margin notes at the end stay as they are.
// Usage: node tools/merge-paras.js 2027-01
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const file = path.join(root, 'diary', `${process.argv[2]}.md`);
const parts = fs.readFileSync(file, 'utf8').split(/^(## \d{4}-\d{2}-\d{2}[^\n]*\n)/m);
for (let i = 2; i < parts.length; i += 2) {
  const paras = parts[i].trim().split(/\n\s*\n/);
  const prev = /^(Previously|Eerder): /.test(paras[0]) ? [paras.shift()] : [];
  const body = paras.filter((p) => !p.startsWith('> '));
  const notes = paras.filter((p) => p.startsWith('> '));
  if (paras.findIndex((p) => p.startsWith('> ')) !== -1 && paras.findIndex((p) => p.startsWith('> ')) < body.length) {
    console.log(`${parts[i - 1].trim()}: a note sits between paragraphs, left as it is`);
    continue;
  }
  while (body.length > 4) {
    let best = 0;
    for (let j = 1; j < body.length - 1; j++) if (body[j].length + body[j + 1].length < body[best].length + body[best + 1].length) best = j;
    body.splice(best, 2, `${body[best]} ${body[best + 1]}`);
  }
  parts[i] = `\n${[...prev, ...body, ...notes].join('\n\n')}\n\n`;
}
fs.writeFileSync(file, parts.join('').replace(/\n+$/, '\n'));
