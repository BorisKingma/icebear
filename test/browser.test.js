// Browser proof at 390 and 360 px: today's entry, the map with its track, a tapped dot opens that day,
// earlier/later, and the WWF button; a July day and a November day with their photos, and no map label cut at the
// edge. Chromium over the DevTools protocol; its profile is removed in a finally.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { serve } from '../tools/serve.js';
import { WWF_ADOPT_URL } from '../public/js/config.js';

const CHROME = ['chromium', 'chromium-browser', 'google-chrome'].find((c) => {
  try { execFileSync('which', [c], { stdio: 'ignore' }); return true; } catch { return false; }
});
const NOW = '2027-01-10T07:00:00Z'; // day 41
const LATER = '2027-07-27T07:00:00Z'; // day 239
const NOVEMBER = '2027-11-19T07:00:00Z'; // day 354: back on the ice, her first seal, Lisa and Koen

// The whole-track view keeps every map label it shows wholly inside the map, none cut at an edge.
const CLIPPED_LABELS = `(() => {
  const m = document.getElementById('map').getBoundingClientRect();
  return [...document.querySelectorAll('.m-label')].map((t) => [t.textContent, t.getBoundingClientRect()])
    .filter(([, r]) => r.right > m.left && r.left < m.right && r.bottom > m.top && r.top < m.bottom)
    .filter(([, r]) => r.left < m.left - .5 || r.right > m.right + .5 || r.top < m.top - .5 || r.bottom > m.bottom + .5)
    .map(([name]) => name);
})()`;

async function cdp(wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; setTimeout(() => no(new Error('DevTools did not answer')), 15000); });
  let id = 0;
  const waiting = new Map();
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && waiting.has(msg.id)) { waiting.get(msg.id)(msg); waiting.delete(msg.id); }
  };
  const send = (method, params = {}) => new Promise((ok, no) => {
    const n = ++id;
    waiting.set(n, (msg) => (msg.error ? no(new Error(msg.error.message)) : ok(msg.result)));
    ws.send(JSON.stringify({ id: n, method, params }));
  });
  const evaluate = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'evaluate failed');
    return r.result.value;
  };
  return { send, evaluate, close: () => ws.close() };
}
// ICEBEAR_SHOTS=<folder> also saves pictures of what the proof sees.
async function shot(c, name) {
  if (!process.env.ICEBEAR_SHOTS) return;
  const { data } = await c.send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(process.env.ICEBEAR_SHOTS, `${name}.png`), Buffer.from(data, 'base64'));
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, what, ms = 8000) {
  const t0 = Date.now();
  for (;;) {
    const v = await fn();
    if (v) return v;
    if (Date.now() - t0 > ms) throw new Error(`timed out waiting for ${what}`);
    await sleep(100);
  }
}

test('the page works in a real browser at 390 and 360 px', { skip: !CHROME && 'no chromium', timeout: 150000 }, async () => {
  const server = await serve(0, NOW);
  const port = server.address().port;
  const server2 = await serve(0, LATER);
  const port2 = server2.address().port;
  const server3 = await serve(0, NOVEMBER);
  const port3 = server3.address().port;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'icebear-proof-'));
  let chrome;
  try {
    chrome = spawn(CHROME, ['--headless=new', '--no-sandbox', '--disable-gpu', '--remote-debugging-port=0',
      `--user-data-dir=${profile}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    chrome.stderr.on('data', (d) => { err += d; });
    const wsBrowser = await until(() => (err.match(/ws:\/\/\S+/) || [])[0], 'chromium to start', 20000);
    const base = wsBrowser.replace(/^ws:\/\/([^/]+).*/, 'http://$1');
    const targets = await (await fetch(`${base}/json/list`)).json();
    const page = targets.find((t) => t.type === 'page');
    const c = await cdp(page.webSocketDebuggerUrl);
    try {
      await c.send('Runtime.enable');
      for (const width of [390, 360]) {
        await c.send('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 2, mobile: true });
        await c.send('Emulation.setTouchEmulationEnabled', { enabled: true });
        await c.send('Page.navigate', { url: `http://127.0.0.1:${port}/` });
        await until(() => c.evaluate(`document.getElementById('e-date')?.textContent.includes('10 January 2027')`), "today's entry");
        const s = await c.evaluate(`({
          day: document.getElementById('e-day').textContent,
          words: document.getElementById('e-text').innerText.split(/\\s+/).length,
          track: document.querySelector('.m-track').getAttribute('d').split('L').length,
          dots: document.querySelectorAll('.m-dot').length,
          land: document.querySelector('.m-land').getAttribute('d').length,
          mapH: document.getElementById('map').getBoundingClientRect().height,
          scrollW: document.documentElement.scrollWidth,
          next: document.getElementById('next').disabled,
          adopt: [...document.querySelectorAll('a[data-adopt]')].map((a) => [a.href, a.target, a.rel]),
          note: document.querySelector('.entry .adopt p').textContent,
          lifeTag: getComputedStyle(document.getElementById('e-life')).display,
          life: document.getElementById('e-life').textContent,
          chapter: document.getElementById('e-chapter').textContent,
          prev: document.getElementById('e-prev').textContent,
          prevShown: getComputedStyle(document.getElementById('e-prev')).display,
        })`);
        assert.equal(s.lifeTag, 'flex', "today's life event in a line above the text");
        assert.match(s.life, /^Life event: Sam at the leftovers/);
        assert.equal(s.chapter, 'Chapter 1 · The Long Night');
        assert.match(s.prev, /^Previously \S/);
        assert.notEqual(s.prevShown, 'none', 'the Previously line shows');
        await shot(c, `today-${width}`);
        assert.match(s.day, /Day 41/);
        assert.ok(s.words > 5);
        assert.equal(s.track, 41, 'track has one point a day');
        assert.equal(s.dots, 41);
        assert.ok(s.land > 1000, 'coastline drawn');
        assert.ok(s.mapH >= 290 && s.mapH <= 380, `map height ${s.mapH}`);
        assert.ok(s.scrollW <= width, `no sideways scroll at ${width}: ${s.scrollW}`);
        assert.equal(s.next, true, 'today has no later day');
        assert.ok(s.adopt.length >= 2);
        for (const [href, target, rel] of s.adopt) { assert.equal(href, WWF_ADOPT_URL); assert.equal(target, '_blank'); assert.equal(rel, 'noopener'); }
        assert.equal(s.note, "This takes you to WWF's own site. icebear is not part of WWF.");

        // Tap the dot of day 20 (2026-12-20).
        const at = await c.evaluate(`(() => { const r = document.querySelectorAll('.m-dot')[19].getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
        await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: at[0], y: at[1] }] });
        await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await until(() => c.evaluate(`document.getElementById('e-date').textContent === '20 December 2026'`), 'the tapped day');
        assert.equal(await c.evaluate(`location.hash`), '#2026-12-20');

        await c.evaluate(`document.getElementById('prev').click()`);
        await until(() => c.evaluate(`document.getElementById('e-date').textContent === '19 December 2026'`), 'earlier');
        await c.evaluate(`document.getElementById('next').click()`);
        await c.evaluate(`document.getElementById('next').click()`);
        await until(() => c.evaluate(`document.getElementById('e-date').textContent === '21 December 2026'`), 'later');
        assert.match(await c.evaluate(`document.getElementById('e-day').textContent`), /Day 21/);
        assert.equal(await c.evaluate(`getComputedStyle(document.getElementById('e-life')).display`), 'none', 'a day without a life event shows no event line');

        // The life-events timeline: newest first, nothing after today, a tap opens that day with its event line.
        const life = await c.evaluate(`({
          dates: [...document.querySelectorAll('#life-list .ev')].map((b) => b.dataset.date),
          more: document.getElementById('life-more').hidden,
        })`);
        assert.equal(life.dates[0], '2027-01-10', 'the newest life event first');
        assert.ok(life.dates.every((d) => d <= '2027-01-10'), 'no life event after today');
        assert.equal(life.dates.length, 8);
        assert.equal(life.more, false, 'the older ones behind "Show all"');
        await c.evaluate(`document.getElementById('life-more').click()`);
        assert.ok(await c.evaluate(`document.querySelectorAll('#life-list .ev').length`) > 8);
        if (process.env.ICEBEAR_SHOTS) {
          await c.evaluate(`document.getElementById('life').scrollIntoView()`);
          await shot(c, `life-${width}`);
        }
        await c.evaluate(`document.querySelector('#life-list .ev[data-date="2026-12-03"]').click()`);
        await until(() => c.evaluate(`document.getElementById('e-date').textContent === '3 December 2026'`), 'the life event day');
        assert.equal(await c.evaluate(`document.getElementById('e-life').textContent`), 'Life event: Tracks of three: both yearlings alive');
        assert.ok(await c.evaluate(`document.querySelectorAll('#e-photos img').length`) === 1, 'the day has its photo');
        if (process.env.ICEBEAR_SHOTS) {
          await c.evaluate(`scrollTo(0, document.getElementById('entry').offsetTop)`);
          await sleep(300);
          await shot(c, `dec3-${width}`);
        }
        if (process.env.ICEBEAR_SHOTS) {
          await c.evaluate(`document.getElementById('reset').click()`);
          await sleep(400);
          await shot(c, `day21-${width}`);
          await c.evaluate(`scrollTo(0, document.querySelector('.daynav').offsetTop - 200)`);
          await shot(c, `daynav-${width}`);
          await c.evaluate(`location.hash = '#2026-12-25'`);
          await until(() => c.evaluate(`document.getElementById('e-date').textContent.includes('25 December')`), 'christmas');
          await c.evaluate(`scrollTo(0, 0)`);
          await shot(c, `christmas-${width}`);
          await c.send('Page.navigate', { url: `http://127.0.0.1:${port}/about` });
          await sleep(800);
          await shot(c, `about-${width}`);
        }
        await c.evaluate(`history.replaceState(null, '', '/')`);
      }

      // Later in the year: 27 July, ashore, with two photos; a later day's photo is not reachable yet.
      for (const width of [390, 360]) {
        await c.send('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 2, mobile: true });
        await c.send('Page.navigate', { url: `http://127.0.0.1:${port2}/` });
        await until(() => c.evaluate(`document.getElementById('e-date')?.textContent.includes('27 July 2027')`), 'the July day');
        // The photos load lazily: bring them near the screen first (a longer entry puts them further down).
        await c.evaluate(`document.getElementById('e-photos').scrollIntoView()`);
        await until(() => c.evaluate(`[...document.querySelectorAll('#e-photos img')].length === 2
          && [...document.querySelectorAll('#e-photos img')].every((i) => i.complete && i.naturalWidth === 1200)`), 'the photos to load', 10000);
        const p = await c.evaluate(`({
          dots: document.querySelectorAll('.m-dot').length,
          place: document.getElementById('e-place').textContent,
          caps: [...document.querySelectorAll('#e-photos figcaption')].map((f) => f.textContent),
          scrollW: document.documentElement.scrollWidth,
        })`);
        assert.equal(p.dots, 239);
        assert.match(p.place, /^land, Baffin Island/);
        assert.equal(p.caps.length, 2);
        for (const cap of p.caps) assert.match(cap, /image: generated$/);
        assert.ok(p.scrollW <= width, `no sideways scroll at ${width}: ${p.scrollW}`);
        // A later photo cannot be found: its plain name answers 404 and only its day's entry (404 today) names the file.
        assert.equal(await c.evaluate(`fetch('/photos/2027-07-30-1.webp').then((r) => r.status)`), 404, 'a later photo is not served');
        assert.equal(await c.evaluate(`fetch('/api/day/2027-07-30').then((r) => r.status)`), 404, 'a later day is not served');
        assert.equal(await c.evaluate(`fetch('/api/day/2027-04-12').then((r) => r.json()).then((d) => fetch(d.photos[1].src)).then((r) => r.status)`), 200);
        await c.evaluate(`document.querySelector('#e-photos')?.scrollIntoView()`);
        await shot(c, `july-photos-${width}`);
        await c.evaluate(`document.querySelector('#e-photos button').click()`);
        await until(() => c.evaluate(`document.getElementById('viewer').open`), 'the photo viewer');
        assert.match(await c.evaluate(`document.querySelector('.viewer .v-cap').textContent`), /Ashore.*image: generated/);
        await shot(c, `viewer-${width}`);
        await c.evaluate(`document.getElementById('v-close').click()`);
        assert.equal(await c.evaluate(`document.getElementById('viewer').open`), false);
        if (process.env.ICEBEAR_SHOTS) {
          await c.evaluate(`scrollTo(0, 0)`);
          await shot(c, `july-top-${width}`);
        }
        assert.deepEqual(await c.evaluate(CLIPPED_LABELS), [], `labels cut at the map's edge at ${width}`);
      }

      // November: 19 November, back on the fast ice, all four seen at her first seal, one photo.
      for (const width of [390, 360]) {
        await c.send('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 2, mobile: true });
        await c.send('Page.navigate', { url: `http://127.0.0.1:${port3}/` });
        await until(() => c.evaluate(`document.getElementById('e-date')?.textContent.includes('19 November 2027')`), 'the November day');
        await c.evaluate(`document.getElementById('e-photos').scrollIntoView()`);
        await until(() => c.evaluate(`[...document.querySelectorAll('#e-photos img')].length === 1
          && document.querySelector('#e-photos img').complete && document.querySelector('#e-photos img').naturalWidth === 1200`), 'the November photo to load', 10000);
        const n = await c.evaluate(`({
          day: document.getElementById('e-day').textContent,
          place: document.getElementById('e-place').textContent,
          dots: document.querySelectorAll('.m-dot').length,
          cubs: [...document.querySelectorAll('.m-cub title')].map((t) => t.textContent),
          cap: document.querySelector('#e-photos figcaption').textContent,
          margin: [...document.querySelectorAll('#e-text .margin')].map((m) => m.textContent),
          photoNote: document.querySelector('#e-photos .photo-note')?.textContent,
          badge: (document.getElementById('life-more').click(), document.querySelector('#life-list .ev[data-date="2027-10-28"] .rank')?.textContent),
          next: document.getElementById('next').disabled,
          scrollW: document.documentElement.scrollWidth,
        })`);
        await shot(c, `november-${width}`);
        assert.match(n.day, /Day 354/);
        assert.match(n.place, /^(sea ice|fast ice)/);
        assert.equal(n.dots, 354);
        assert.match(n.cubs.at(-1), /all four/, "the 19th's sighting is of the whole family");
        assert.match(n.cap, /first seal.*image: generated$/);
        // Maren's pencil: margin notes under their lines, a note over the photo, Lisa's rank beside her name.
        assert.equal(n.margin.length, 2);
        assert.match(n.margin[0], /^Koen at dinner/);
        assert.match(n.photoNote, /Koen/);
        assert.equal(n.badge, 'Field Marshal', "Lisa's rank beside her name on the timeline");        assert.equal(n.next, true, 'the 19th has no later day');
        assert.ok(n.scrollW <= width, `no sideways scroll at ${width}: ${n.scrollW}`);
        assert.deepEqual(await c.evaluate(CLIPPED_LABELS), [], `labels cut at the map's edge at ${width}`);
        assert.equal(await c.evaluate(`fetch('/api/day/2027-11-20').then((r) => r.status)`), 404, 'the 20th is not served yet');
        if (process.env.ICEBEAR_SHOTS) {
          await c.evaluate(`document.querySelector('#e-photos').scrollIntoView()`);
          await shot(c, `november-photo-${width}`);
        }
        // Earlier from the 19th is the 18th, still on the ice.
        await c.evaluate(`document.getElementById('prev').click()`);
        await until(() => c.evaluate(`document.getElementById('e-date').textContent === '18 November 2027'`), 'the 18th');
        assert.match(await c.evaluate(`document.getElementById('e-place').textContent`), /^(sea ice|fast ice)/);
        // The 17th opens the last chapter.
        await c.evaluate(`document.getElementById('prev').click()`);
        await until(() => c.evaluate(`document.getElementById('e-date').textContent === '17 November 2027'`), 'the 17th');
        assert.equal(await c.evaluate(`document.getElementById('e-chapter').textContent`), 'Chapter 6 · Home on the Ice · begins');
        await c.evaluate(`scrollTo(0, document.getElementById('entry').offsetTop - 20)`);
        await shot(c, `chapter-${width}`);
        await c.evaluate(`history.replaceState(null, '', '/')`);
      }
    } finally {
      c.close();
    }
  } finally {
    if (chrome) { chrome.kill('SIGKILL'); await new Promise((r) => (chrome.exitCode !== null ? r() : chrome.once('exit', r))); }
    fs.rmSync(profile, { recursive: true, force: true });
    server.close();
    server2.close();
    server3.close();
  }
});
