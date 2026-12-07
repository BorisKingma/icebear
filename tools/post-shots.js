// Photographs posts as a phone shows them, each served by the Worker's own code on its own day (so only days that
// have come are there). Usage: node tools/post-shots.js <folder> <width> <yyyy-mm-dd>... (home:<yyyy-mm-dd> for the front page that day)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { serve } from './serve.js';

const [folder, width, ...dates] = process.argv.slice(2);
const CHROME = ['chromium', 'chromium-browser', 'google-chrome'].find((c) => {
  try { execFileSync('which', [c], { stdio: 'ignore' }); return true; } catch { return false; }
});
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'icebear-shots-'));
let chrome;
try {
  chrome = spawn(CHROME, ['--headless=new', '--no-sandbox', '--disable-gpu', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'],
    { stdio: ['ignore', 'ignore', 'pipe'] });
  let err = '';
  chrome.stderr.on('data', (d) => { err += d; });
  for (let i = 0; i < 100 && !/ws:\/\/\S+/.test(err); i++) await sleep(200);
  const base = err.match(/ws:\/\/\S+/)[0].replace(/^ws:\/\/([^/]+).*/, 'http://$1');
  const page = (await (await fetch(`${base}/json/list`)).json()).find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((ok) => { ws.onopen = ok; });
  let id = 0;
  const waiting = new Map();
  ws.onmessage = (m) => { const msg = JSON.parse(m.data); if (waiting.has(msg.id)) { waiting.get(msg.id)(msg.result); waiting.delete(msg.id); } };
  const send = (method, params = {}) => new Promise((ok) => { waiting.set(++id, ok); ws.send(JSON.stringify({ id, method, params })); });
  await send('Emulation.setDeviceMetricsOverride', { width: Number(width), height: 1100, deviceScaleFactor: 2, mobile: true });
  for (const arg of dates) {
    const [date, home] = [arg.replace(/^home:/, ''), arg.startsWith('home:')];
    const server = await serve(0, `${date}T07:00:00Z`);
    await send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/${home ? '' : `#${date}`}` });
    await sleep(2500);
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(folder, `${home ? 'home' : 'post'}-${date}-${width}.png`), Buffer.from(shot.data, 'base64'));
    server.close();
  }
  ws.close();
} finally {
  chrome?.kill();
  fs.rmSync(profile, { recursive: true, force: true });
}
process.exit(0);
