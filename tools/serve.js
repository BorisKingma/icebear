// A local stand-in for the Worker: public/ as assets (clean URLs as Cloudflare serves them) and /api/ from
// the Worker's own code. Usage: node tools/serve.js [port] [now as ISO time, to preview a later day]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { handleApi, photoAllowed } from '../src/worker.js';

const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp' };

export function serve(port = 8788, now = null) {
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname.startsWith('/api/')) {
      const r = handleApi(url, now ? Date.parse(now) : Date.now());
      res.writeHead(r.status, Object.fromEntries(r.headers));
      res.end(await r.text());
      return;
    }
    if (url.pathname.startsWith('/photos/') && !photoAllowed(url.pathname, now ? Date.parse(now) : Date.now())) {
      res.writeHead(404); res.end('not found'); return;
    }
    let p = path.normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
    if (p.endsWith('/')) p += 'index.html';
    let file = path.join(root, p);
    if (!fs.existsSync(file) && fs.existsSync(file + '.html')) file += '.html';
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve(server)));
}

if (process.argv[1] && process.argv[1].endsWith('serve.js')) {
  const port = Number(process.argv[2] || 8788);
  serve(port, process.argv[3] || null).then(() => console.log(`http://127.0.0.1:${port}/`));
}
