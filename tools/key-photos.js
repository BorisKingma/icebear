// Gives each diary photo its key: public/photos/<date>-<n>.webp becomes <date>-<n>-<key>.webp, the key being the
// first 16 hex digits of the file's SHA-256. Only the day's entry names the file, so a later day's photo cannot be
// found on the site before its day, while every file in public/ still answers 200 (the deploy checks each one).
// Usage: node tools/key-photos.js (after tools/convert-photos.py; files that already carry their key are left alone)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const dir = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'public', 'photos');

const photoKey = (bytes) => crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 16);

for (const name of fs.readdirSync(dir).sort()) {
  const m = /^(\d{4}-\d{2}-\d{2}-\d+)\.webp$/.exec(name);
  if (!m) continue;
  const key = photoKey(fs.readFileSync(path.join(dir, name)));
  fs.renameSync(path.join(dir, name), path.join(dir, `${m[1]}-${key}.webp`));
  console.log(`${name} -> ${m[1]}-${key}.webp`);
}
