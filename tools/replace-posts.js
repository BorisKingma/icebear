// Replaces whole posts ("## yyyy-mm-dd Title" up to the next heading) in diary/<yyyy-mm>.md with the posts of
// the same dates in another file, and prints the margin notes each old post had, so none is dropped by accident.
// Usage: node tools/replace-posts.js new-posts.md
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const split = (text) => text.split(/^(?=## \d{4}-\d{2}-\d{2})/m);
const posts = new Map(split(fs.readFileSync(process.argv[2], 'utf8')).filter((p) => p.startsWith('## '))
  .map((p) => [p.slice(3, 13), `${p.trim()}\n\n`]));
for (const month of new Set([...posts.keys()].map((d) => d.slice(0, 7)))) {
  const file = path.join(root, 'diary', `${month}.md`);
  const out = split(fs.readFileSync(file, 'utf8')).map((p) => {
    const date = p.startsWith('## ') && p.slice(3, 13);
    if (!date || !posts.has(date)) return p;
    console.log(`${date} old notes: ${p.split('\n').filter((l) => l.startsWith('> ')).join(' | ') || 'none'}`);
    const next = posts.get(date);
    posts.delete(date);
    return next;
  });
  fs.writeFileSync(file, `${out.join('').trimEnd()}\n`);
}
if (posts.size) console.log(`not found: ${[...posts.keys()].join(', ')}`);
