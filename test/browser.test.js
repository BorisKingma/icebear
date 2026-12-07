// Browser proof at 390 and 360 px: the front page is a feed of posts, newest first, every card with a picture (a
// generated photo or the site's own map of that day), older posts loading as you scroll; a tapped card opens the
// whole post with the map, a tapped dot opens that day, earlier/later, the WWF button, a deep link, "All posts"
// back to the feed, the map and the family one tap away in the header; a July day and a November day with their
// photos, and no map label cut at the edge. Chromium over the DevTools protocol; its profile is removed in a finally.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { serve } from '../tools/serve.js';
import { WWF_ADOPT_URL } from '../public/js/config.js';
import { englishWords } from '../tools/nl.js';

// §21: every word a reader sees, hears from a screen reader or gets in a tab's title, in Dutch.
const WORDS_ON_PAGE = `[document.title, document.documentElement.lang, document.body.innerText,
  ...[...document.querySelectorAll('[aria-label], [alt], [title]')].map((e) => [e.getAttribute('aria-label'), e.getAttribute('alt'), e.getAttribute('title')].join(' ')),
  document.querySelector('meta[name=description]').content].join(' ')`;

const CHROME = ['chromium', 'chromium-browser', 'google-chrome'].find((c) => {
  try { execFileSync('which', [c], { stdio: 'ignore' }); return true; } catch { return false; }
});
const NOW = '2026-12-02T07:00:00Z'; // day 92: three months of the blog to read
const LATER = '2027-07-27T07:00:00Z'; // day 329
const NOVEMBER = '2027-11-19T07:00:00Z'; // day 444: back on the ice, her first seal, Lisa and Koen

// The whole-track view keeps every map label it shows wholly inside the map, none cut at an edge.
const CLIPPED_LABELS = `(() => {
  const m = document.getElementById('map').getBoundingClientRect();
  return [...document.querySelectorAll('.m-label')].map((t) => [t.textContent, t.getBoundingClientRect()])
    .filter(([, r]) => r.right > m.left && r.left < m.right && r.bottom > m.top && r.top < m.bottom)
    .filter(([, r]) => r.left < m.left - .5 || r.right > m.right + .5 || r.top < m.top - .5 || r.bottom > m.bottom + .5)
    .map(([name]) => name);
})()`;
// The cards on screen, each with what it shows as its picture.
const CARDS_IN_VIEW = `[...document.querySelectorAll('#cards .card')].filter((c) => { const r = c.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; })
  .map((c) => ({ date: c.dataset.date, img: !!c.querySelector('.pic img[src^="/photos/"]'), map: !!c.querySelector('.pic svg.thumb .m-track'),
    h: c.querySelector('.pic').getBoundingClientRect().height }))`;
// A dot well apart from the others, so a finger on it can only mean that day.
const LONELY_DOT = `(() => {
  const r = [...document.querySelectorAll('.m-dot')].map((d) => d.getBoundingClientRect()).map((b) => [b.x + b.width / 2, b.y + b.height / 2]);
  const m = document.getElementById('map').getBoundingClientRect();
  let best = -1, gap = 0;
  r.forEach(([x, y], i) => {
    if (x < m.left + 30 || x > m.right - 30 || y < m.top + 60 || y > m.bottom - 60) return;
    const g = Math.min(...r.filter((_, j) => j !== i).map(([u, v]) => Math.hypot(u - x, v - y)));
    if (g > gap) { gap = g; best = i; }
  });
  return { i: best, x: r[best][0], y: r[best][1], gap };
})()`;

async function cdp(wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; setTimeout(() => no(new Error('DevTools did not answer')), 15000); });
  let id = 0;
  let gone = null;
  const waiting = new Map();
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && waiting.has(msg.id)) { waiting.get(msg.id)(msg); waiting.delete(msg.id); }
  };
  // A browser that crashes or stops answering fails the proof at once instead of leaving it waiting for ever.
  ws.onclose = () => {
    gone = new Error('DevTools closed: chromium is gone');
    for (const answer of waiting.values()) answer({ error: { message: gone.message } });
    waiting.clear();
  };
  const send = (method, params = {}) => new Promise((ok, no) => {
    if (gone) { no(gone); return; }
    const n = ++id;
    const timer = setTimeout(() => { waiting.delete(n); no(new Error(`DevTools did not answer ${method} in 30 s`)); }, 30000);
    waiting.set(n, (msg) => { clearTimeout(timer); msg.error ? no(new Error(msg.error.message)) : ok(msg.result); });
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
async function tap(c, x, y) {
  await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}
// Tap the middle of an element's picture (scrolled into view first).
async function tapEl(c, selector) {
  const at = await c.evaluate(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); e.scrollIntoView({ block: 'center' });
    const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + Math.min(r.height / 2, 120)]; })()`);
  await tap(c, at[0], at[1]);
}
// Bring the lazy images of the cards on screen in, and wait for them.
async function imagesIn(c, what) {
  await until(() => c.evaluate(`[...document.querySelectorAll('#cards .card')].filter((e) => { const r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; })
    .flatMap((e) => [...e.querySelectorAll('img')]).every((i) => i.complete && i.naturalWidth === 1200)`), what, 10000);
}

test('the page works in a real browser at 390 and 360 px', { skip: !CHROME && 'no chromium', timeout: 180000 }, async () => {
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
    // The proof ends itself before the test's own timeout, so the finally below always runs and nothing is left
    // running (a timed-out test whose browser and servers stay up keeps the whole file from ever finishing).
    let deadline;
    const overtime = new Promise((_, no) => { deadline = setTimeout(() => no(new Error('the browser proof ran over 150 s')), 150000); });
    try {
      await Promise.race([overtime, proof(c)]);
    } finally {
      clearTimeout(deadline);
      c.close();
    }
  } finally {
    if (chrome) {
      chrome.kill('SIGKILL');
      if (chrome.exitCode === null && chrome.signalCode === null) await new Promise((r) => chrome.once('exit', r));
    }
    fs.rmSync(profile, { recursive: true, force: true });
    for (const s of [server, server2, server3]) { s.closeAllConnections(); s.close(); }
  }

  async function proof(c) {
    await c.send('Runtime.enable');
    for (const width of [390, 360]) {
      await c.send('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 2, mobile: true });
      await c.send('Emulation.setTouchEmulationEnabled', { enabled: true });
      await c.send('Page.navigate', { url: `http://127.0.0.1:${port}/` });

      // The feed: the newest post on top, with its photo, date, day, album, where today is in it, title and first lines.
      await until(() => c.evaluate(`document.querySelectorAll('#cards .card').length >= 8`), 'the feed');
      const f = await c.evaluate(`(() => { const k = document.querySelector('#cards .card'); return {
        view: document.body.dataset.view,
        n: document.querySelectorAll('#cards .card').length,
        date: k.dataset.date,
        when: k.querySelector('.card-when').textContent,
        chapter: k.querySelector('.card-ch').textContent,
        run: k.querySelector('.album-run')?.textContent,
        beads: [...k.querySelectorAll('.album-run i')].map((b) => b.className || '-').join(' '),
        runs: document.querySelectorAll('#cards .album-run').length,
        title: k.querySelector('h2').textContent,
        excerpt: k.querySelector('.card-ex').textContent,
        isNew: !k.querySelector('.new-tag').hidden,
        mapShown: getComputedStyle(document.querySelector('.map-wrap')).display,
        nav: [...document.querySelectorAll('.top nav a')].map((a) => a.textContent),
        scrollW: document.documentElement.scrollWidth,
      }; })()`);
      assert.equal(f.view, 'feed');
      assert.equal(f.n, 8, 'a first batch of eight posts');
      assert.equal(f.date, '2026-12-02', 'the newest post first');
      assert.match(f.when, /^2 december 2026 · Dag 92/);
      assert.equal(f.chapter, 'Album 9 · Het geheim van de zeehondengaten');
      assert.equal(f.run, 'Dag 3 van 13 van dit avontuur', 'today\'s place in the album (§24)');
      assert.equal(f.beads, 'done done now - - - - - - - - - -', 'one bead a day, today ringed');
      assert.equal(f.runs, 1, 'only the newest card carries the album run');
      assert.equal(f.title, "Wie beet Mama 's nachts in haar oor?");
      assert.ok(f.excerpt.length > 20, 'its first lines');
      if (width === 390) assert.ok(f.isNew, 'an unread post is marked New'); // (read at 390, it is no longer New at 360)
      assert.equal(f.mapShown, 'none', 'the feed comes without the big map');
      assert.deepEqual(f.nav, ['Kaart', 'De familie', 'Over']);
      assert.ok(f.scrollW <= width, `no sideways scroll at ${width}: ${f.scrollW}`);
      // The family greets you first: a bright greeting, six portraits in a swipe row, then today's story.
      const g = await c.evaluate(`(() => { const faces = [...document.querySelectorAll('.faces li')];
        const top = (s) => document.querySelector(s).getBoundingClientRect().top;
        return { h: document.getElementById('feed-h').textContent, names: faces.map((li) => li.querySelector('b').textContent),
          facesTop: top('.faces'), cardTop: top('#cards .card'), bg: getComputedStyle(document.body).backgroundColor,
          pics: [...document.querySelectorAll('.faces img')].every((i) => i.complete && i.naturalWidth > 0) }; })()`);
      assert.match(g.h, /Goedemorgen/);
      assert.deepEqual(g.names, ['Mama', 'Kapitein Lisa', 'Koen', 'Pim', 'Sam', 'De zeearend']);
      assert.ok(g.facesTop < 800 && g.facesTop < g.cardTop, 'the family first, then the story');
      assert.ok(g.pics, 'the portraits load');
      assert.equal(g.bg, 'rgb(247, 252, 255)', 'a bright page, also in the polar night');
      assert.doesNotMatch(await c.evaluate(`document.querySelector('.feed-intro').textContent`), /Aputsiaq/, 'Mama, not her hard name, in the intro');
      await shot(c, `home-${width}`);
      await c.evaluate(`document.querySelector('#cards .card').scrollIntoView({ block: 'start' })`);
      await imagesIn(c, 'the first photos');
      let inView = await c.evaluate(CARDS_IN_VIEW);
      assert.ok(inView.length >= 1 && inView[0].img, 'the newest post shows its photo');
      for (const k of inView) assert.ok((k.img || k.map) && k.h > 150, `card ${k.date} has a picture`);
      await shot(c, `feed-${width}`);

      // Scrolling loads older posts, a batch at a time, down to day 1; every card on screen has a picture.
      const seen = new Set();
      for (let n = 0; n < 160; n++) {
        await c.evaluate(`scrollBy(0, innerHeight * 0.9)`);
        await sleep(60);
        for (const k of await c.evaluate(CARDS_IN_VIEW)) {
          assert.ok(k.img || k.map, `card ${k.date} has a picture (a photo or the map of the day)`);
          seen.add(k.date);
        }
        if (n === 12) assert.ok(await c.evaluate(`document.querySelectorAll('#cards .card').length`) > 8, 'older posts load on scrolling');
        if (await c.evaluate(`document.getElementById('feed-more').classList.contains('end') && document.getElementById('feed-more').getBoundingClientRect().top < innerHeight`)) break;
      }
      const all = await c.evaluate(`[...document.querySelectorAll('#cards .card')].map((k) => [k.dataset.date, !!k.querySelector('.pic img'), !!k.querySelector('.pic .thumb')])`);
      assert.equal(all.length, 92, 'all 92 posts, as you scroll');
      assert.equal(all.at(-1)[0], '2026-09-02', 'day 1 last');
      assert.deepEqual(all.map(([d]) => d), all.map(([d]) => d).sort().reverse(), 'newest first');
      assert.ok(all.every(([, img, map]) => img !== map), 'every card has a photo or a map thumbnail');
      assert.ok(all.some(([, , map]) => map), 'a day without a photo shows the map of that day');
      assert.ok(seen.size > 60, `the cards were on screen while scrolling (${seen.size})`);
      // All 92 cards on the page, from day 1 to today: no English word anywhere on it (§21).
      const feedWords = await c.evaluate(WORDS_ON_PAGE);
      assert.match(feedWords, / nl /, 'lang="nl"');
      assert.deepEqual(englishWords(feedWords), [], 'English on the feed');
      // A map thumbnail: the track up to that day and the day's dot.
      const t = await c.evaluate(`(() => { const s = document.querySelector('.card[data-date="2026-11-15"] .thumb'); return {
        track: s.querySelector('.m-track').getAttribute('d').split('L').length, dot: !!s.querySelector('.m-today'), land: !!s.querySelector('use[href="#t-land"]') }; })()`);
      assert.deepEqual(t, { track: 75, dot: true, land: true });
      if (process.env.ICEBEAR_SHOTS) {
        await c.evaluate(`document.querySelector('.card[data-date="2026-11-29"]').scrollIntoView()`);
        await sleep(200);
        await shot(c, `feed-maps-${width}`);
      }
      // The first chapter's friends in the feed, each with a photo that loads when scrolled into view: the
      // Thursday eagle (3 September), Sam's debut (16 September) and Pim walking behind Lisa (15 October).
      for (const [date, who] of [['2026-09-03', /zeearend/i], ['2026-09-16', /oormerk|Sam/i], ['2026-10-15', /Lisa|rekruut|welpje/i]]) {
        await c.evaluate(`document.querySelector('.card[data-date="${date}"]').scrollIntoView({ block: 'center' })`);
        await imagesIn(c, `the ${date} photo`);
        const k = await c.evaluate(`(() => { const k = document.querySelector('.card[data-date="${date}"]');
          return { img: !!k.querySelector('.pic img[src^="/photos/${date}-1-"]'), text: k.innerText }; })()`);
        assert.ok(k.img, `${date}: the card shows its photo`);
        assert.match(k.text, who, `${date}: the card says who`);
        await shot(c, `feed-${date}-${width}`);
      }
      // An older lazy photo: scrolled into view, it loads.
      await c.evaluate(`document.querySelector('.card[data-date="2026-12-01"]').scrollIntoView()`);
      await imagesIn(c, 'the 1 December photo');

      // Tap the newest card: the whole post, with the map.
      await c.evaluate(`scrollTo(0, 0)`);
      await tapEl(c, '#cards .card .pic');
      await until(() => c.evaluate(`document.body.dataset.view === 'post' && document.getElementById('e-date').textContent === '2 december 2026'`), 'the tapped post');
      await until(() => c.evaluate(`document.getElementById('e-text').innerText.split(/\\s+/).length > 5`), 'its text');
      const s = await c.evaluate(`({
        hash: location.hash,
        title: document.getElementById('e-title').textContent,
        day: document.getElementById('e-day').textContent,
        words: document.getElementById('e-text').innerText.split(/\\s+/).length,
        track: document.querySelector('#mapsvg .m-track').getAttribute('d').split('L').length,
        dots: document.querySelectorAll('.m-dot').length,
        land: document.querySelector('#mapsvg .m-land').getAttribute('d').length,
        mapH: document.getElementById('map').getBoundingClientRect().height,
        back: getComputedStyle(document.getElementById('back')).display !== 'none' && document.getElementById('back').textContent,
        scrollW: document.documentElement.scrollWidth,
        next: document.getElementById('next').disabled,
        adopt: [...document.querySelectorAll('a[data-adopt]')].map((a) => [a.href, a.target, a.rel]),
        note: document.querySelector('.entry .adopt p').textContent,
        chapter: document.getElementById('e-chapter').textContent,
        prevShown: getComputedStyle(document.getElementById('e-prev')).display,
        facts: document.getElementById('e-facts').innerText,
        factsAfter: !!(document.getElementById('e-text').compareDocumentPosition(document.getElementById('e-facts')) & Node.DOCUMENT_POSITION_FOLLOWING),
        stamps: /\\d\\d:\\d\\d|°|\\bkm\\b/.test(document.getElementById('e-text').innerText),
        photos: document.querySelectorAll('#entry .photos img').length,
        photoOnTop: document.querySelectorAll('#e-lead img').length === 1 && !!(document.getElementById('e-lead').compareDocumentPosition(document.getElementById('e-text')) & Node.DOCUMENT_POSITION_FOLLOWING),
      })`);
      assert.equal(s.hash, '#2026-12-02');
      assert.equal(s.title, "Wie beet Mama 's nachts in haar oor?");
      assert.match(s.day, /Dag 92 · vandaag/);
      assert.ok(s.words > 40 && s.words < 160, `a short story: ${s.words} words`);
      assert.equal(s.chapter, 'Album 9 · Het geheim van de zeehondengaten · dag 3 van 13');
      assert.equal(s.prevShown, 'none', 'a story that stands on its own has no Previously line');
      // The day's numbers sit in a small strip under the story, never in it (§14).
      assert.equal(s.stamps, false, 'no times, degrees or km in the story');
      assert.ok(s.factsAfter, 'the facts strip comes after the story');
      assert.match(s.facts, /zee-ijs, 70,9° N 66,8° W[\s\S]*30 km sinds gisteren[\s\S]*−29 °C, helder, noorderlicht/i);
      assert.equal(s.photos, 1, 'the day has its photo');
      assert.ok(s.photoOnTop, 'the photo sits above the story, as in a picture book (§19)');
      assert.equal(s.track, 92, 'track has one point a day');
      assert.equal(s.dots, 92);
      assert.ok(s.land > 1000, 'coastline drawn');
      assert.ok(s.mapH >= 290 && s.mapH <= 380, `map height ${s.mapH}`);
      assert.equal(s.back, '‹ Alle verhalen', 'a clear way back to the feed');
      assert.ok(s.scrollW <= width, `no sideways scroll at ${width}: ${s.scrollW}`);
      assert.equal(s.next, true, 'today has no later day');
      assert.ok(s.adopt.length >= 2);
      for (const [href, target, rel] of s.adopt) { assert.equal(href, WWF_ADOPT_URL); assert.equal(target, '_blank'); assert.equal(rel, 'noopener'); }
      assert.equal(s.note, 'Je gaat dan naar de eigen site van het WWF. icebear hoort niet bij het WWF.');
      assert.deepEqual(englishWords(await c.evaluate(WORDS_ON_PAGE)), [], 'English on the post');
      await shot(c, `post-${width}`);

      // Tap a dot: that day opens.
      const dot = await c.evaluate(LONELY_DOT);
      assert.ok(dot.i >= 0 && dot.gap > 4, `a dot to tap (${JSON.stringify(dot)})`);
      const dotDate = await c.evaluate(`fetch('/api/days').then((r) => r.json()).then((b) => b.days[${dot.i}].date)`);
      await tap(c, dot.x, dot.y);
      await until(() => c.evaluate(`location.hash === '#${dotDate}'`), 'the tapped day');
      assert.equal(await c.evaluate(`document.getElementById('e-day').textContent.match(/Dag (\\d+)/)[1]`), String(dot.i + 1));

      // Earlier and later, in the blog's first chapter: from 21 October, opened by a deep link.
      await c.evaluate(`location.hash = '#2026-10-21'`);
      await until(() => c.evaluate(`document.getElementById('e-date').textContent === '21 oktober 2026'`), 'a deep link');
      await c.evaluate(`document.getElementById('prev').click()`);
      await until(() => c.evaluate(`document.getElementById('e-date').textContent === '20 oktober 2026'`), 'earlier');
      await c.evaluate(`document.getElementById('next').click()`);
      await c.evaluate(`document.getElementById('next').click()`);
      await until(() => c.evaluate(`document.getElementById('e-date').textContent === '22 oktober 2026'`), 'later');
      assert.match(await c.evaluate(`document.getElementById('e-day').textContent`), /Dag 51/);
      assert.equal(await c.evaluate(`location.hash`), '#2026-10-22');
      assert.match(await c.evaluate(`document.getElementById('e-chapter').textContent`), /^Album 5 · Pim en de ijsberg van verre · dag 3 van 12$/);

      // Back to the feed: the newest card on top again, the 2nd no longer New.
      await c.evaluate(`document.getElementById('back').click()`);
      await until(() => c.evaluate(`document.body.dataset.view === 'feed'`), 'the feed again');
      assert.equal(await c.evaluate(`location.hash`), '');
      assert.equal(await c.evaluate(`document.querySelector('.card[data-date="2026-12-02"] .new-tag').hidden`), true, 'a read post is no longer New');

      // A deep link opens its post.
      await c.send('Page.navigate', { url: `http://127.0.0.1:${port}/#2026-12-01` });
      await until(() => c.evaluate(`document.getElementById('e-date')?.textContent === '1 december 2026' && document.body.dataset.view === 'post'`), 'the deep link');
      assert.match(await c.evaluate(`document.getElementById('e-chapter').textContent`), /^Album 9 · Het geheim van de zeehondengaten · dag 2 van 13$/);

      // The family, one tap away: its life events, newest first, none after today; a tap opens that day.
      await tapEl(c, '#nav-family');
      await until(() => c.evaluate(`document.body.dataset.view === 'family' && document.querySelectorAll('#life-list .ev').length > 0`), 'the family');
      const life = await c.evaluate(`[...document.querySelectorAll('#life-list .ev')].map((b) => b.dataset.date)`);
      assert.deepEqual(life, [...life].sort().reverse(), 'the newest life event first');
      assert.ok(life.every((d) => d <= '2026-12-02'), 'no life event after today');
      assert.deepEqual(englishWords(await c.evaluate(WORDS_ON_PAGE)), [], 'English on the family page');
      await shot(c, `family-${width}`);
      await c.evaluate(`document.querySelector('#life-list .ev').click()`);
      await until(() => c.evaluate(`document.body.dataset.view === 'post' && location.hash === '#${life[0]}'`), 'the life event day');
      assert.match(await c.evaluate(`document.getElementById('e-life').textContent`), /^Mijlpaal: /);

      // The map, one tap away: the whole track; a tap on a dot opens that day.
      await tapEl(c, '#nav-map');
      await until(() => c.evaluate(`document.body.dataset.view === 'map'`), 'the map');
      await sleep(100);
      assert.deepEqual(await c.evaluate(CLIPPED_LABELS), [], `labels cut at the map's edge at ${width}`);
      await shot(c, `map-${width}`);
      const dot2 = await c.evaluate(LONELY_DOT);
      await tap(c, dot2.x, dot2.y);
      await until(() => c.evaluate(`document.body.dataset.view === 'post' && document.getElementById('e-day').textContent.startsWith('Dag ${dot2.i + 1}')`), 'the day of the dot on the map');
      await c.evaluate(`history.replaceState(null, '', '/')`);
    }

    // Later in the year: 27 July, ashore, with two photos; a later day's photo is not reachable yet.
    for (const width of [390, 360]) {
      await c.send('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 2, mobile: true });
      await c.send('Page.navigate', { url: `http://127.0.0.1:${port2}/` });
      await until(() => c.evaluate(`document.querySelector('#cards .card')?.dataset.date === '2027-07-27'`), 'the July feed');
      await imagesIn(c, 'the July feed photos');
      if (width === 390) {
        await shot(c, `feed-july-light-${width}`);
        await c.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
        await sleep(150);
        await shot(c, `feed-july-dark-${width}`);
        await c.send('Emulation.setEmulatedMedia', { features: [] });
      }
      await tapEl(c, '#cards .card .pic');
      await until(() => c.evaluate(`document.getElementById('e-date')?.textContent.includes('27 juli 2027')`), 'the July day');
      // The photos load lazily: bring them near the screen first (a longer entry puts them further down).
      await c.evaluate(`document.getElementById('e-photos').scrollIntoView()`);
      await until(() => c.evaluate(`[...document.querySelectorAll('#entry .photos img')].length === 2
        && [...document.querySelectorAll('#entry .photos img')].every((i) => i.complete && i.naturalWidth === 1200)`), 'the photos to load', 10000);
      const p = await c.evaluate(`({
        dots: document.querySelectorAll('.m-dot').length,
        place: document.getElementById('e-place').textContent,
        caps: [...document.querySelectorAll('#entry .photos figcaption')].map((f) => f.textContent),
        scrollW: document.documentElement.scrollWidth,
      })`);
      assert.equal(p.dots, 329);
      assert.match(p.place, /^land, Baffineiland/);
      assert.equal(p.caps.length, 2);
      for (const cap of p.caps) assert.match(cap, /beeld: gegenereerd$/);
      assert.ok(p.scrollW <= width, `no sideways scroll at ${width}: ${p.scrollW}`);
      // A later photo cannot be found: its plain name answers 404 and only its day's entry (404 today) names the file.
      assert.equal(await c.evaluate(`fetch('/photos/2027-07-30-1.webp').then((r) => r.status)`), 404, 'a later photo is not served');
      assert.equal(await c.evaluate(`fetch('/api/day/2027-07-30').then((r) => r.status)`), 404, 'a later day is not served');
      assert.equal(await c.evaluate(`fetch('/api/day/2027-04-12').then((r) => r.json()).then((d) => fetch(d.photos[1].src)).then((r) => r.status)`), 200);
      await c.evaluate(`document.querySelector('#e-lead')?.scrollIntoView()`);
      await shot(c, `july-photos-${width}`);
      await c.evaluate(`document.querySelector('#entry .photos button').click()`);
      await until(() => c.evaluate(`document.getElementById('viewer').open`), 'the photo viewer');
      assert.match(await c.evaluate(`document.querySelector('.viewer .v-cap').textContent`), /Aan land.*beeld: gegenereerd/);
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
      await c.send('Page.navigate', { url: `http://127.0.0.1:${port3}/?w=${width}#2027-11-19` });
      await until(() => c.evaluate(`document.getElementById('e-date')?.textContent.includes('19 november 2027')`), 'the November day');
      await c.evaluate(`document.getElementById('e-lead').scrollIntoView()`);
      await until(() => c.evaluate(`[...document.querySelectorAll('#entry .photos img')].length === 1
        && document.querySelector('#entry .photos img').complete && document.querySelector('#entry .photos img').naturalWidth === 1200`), 'the November photo to load', 10000);
      const n = await c.evaluate(`({
        day: document.getElementById('e-day').textContent,
        place: document.getElementById('e-place').textContent,
        dots: document.querySelectorAll('.m-dot').length,
        cubs: [...document.querySelectorAll('.m-cub title')].map((t) => t.textContent),
        cap: document.querySelector('#entry .photos figcaption').textContent,
        margin: [...document.querySelectorAll('#e-text .margin')].map((m) => m.textContent),
        photoNote: document.querySelector('#entry .photos .photo-note')?.textContent,
        next: document.getElementById('next').disabled,
        scrollW: document.documentElement.scrollWidth,
      })`);
      await shot(c, `november-${width}`);
      assert.match(n.day, /Dag 444/);
      assert.match(n.place, /^(zee-ijs|vast ijs)/);
      assert.equal(n.dots, 444);
      assert.match(n.cubs.at(-1), /^19 november 2027: de welpen gezien$/, "the 19th's sighting on the map");
      assert.match(n.cap, /Eindelijk een zeehond.*beeld: gegenereerd$/);
      // Maren's pencil: margin notes under their lines, a note over the photo.
      assert.equal(n.margin.length, 2);
      assert.match(n.margin[0], /^Koen aan tafel/);
      assert.match(n.photoNote, /Koen/);
      assert.equal(n.next, true, 'the 19th has no later day');
      assert.ok(n.scrollW <= width, `no sideways scroll at ${width}: ${n.scrollW}`);
      assert.deepEqual(await c.evaluate(CLIPPED_LABELS), [], `labels cut at the map's edge at ${width}`);
      assert.equal(await c.evaluate(`fetch('/api/day/2027-11-20').then((r) => r.status)`), 404, 'the 20th is not served yet');
      assert.equal(await c.evaluate(`document.getElementById('lisa-name').textContent`), 'Kolonel Lisa', "Lisa's card carries her rank of today");
      // Earlier from the 19th is the 18th, still on the ice.
      await c.evaluate(`document.getElementById('prev').click()`);
      await until(() => c.evaluate(`document.getElementById('e-date').textContent === '18 november 2027'`), 'the 18th');
      assert.match(await c.evaluate(`document.getElementById('e-place').textContent`), /^(zee-ijs|vast ijs)/);
      // The 17th is a page of the last album but one.
      await c.evaluate(`document.getElementById('prev').click()`);
      await until(() => c.evaluate(`document.getElementById('e-date').textContent === '17 november 2027'`), 'the 17th');
      assert.match(await c.evaluate(`document.getElementById('e-chapter').textContent`), /^Album \d+ · Hallo ijs, daar zijn we weer! · dag 7 van 9$/);
      await shot(c, `chapter-${width}`);
      // Lisa's rank beside her name on the family's timeline, and the older events behind "Show all".
      await c.evaluate(`document.getElementById('nav-family').click()`);
      await until(() => c.evaluate(`document.body.dataset.view === 'family'`), 'the family');
      assert.equal(await c.evaluate(`document.querySelectorAll('#life-list .ev').length`), 8);
      await c.evaluate(`document.getElementById('life-more').click()`);
      assert.ok(await c.evaluate(`document.querySelectorAll('#life-list .ev').length`) > 8);
      assert.equal(await c.evaluate(`document.querySelector('#life-list .ev[data-date="2027-10-15"] .rank')?.textContent`), 'Kolonel',"Lisa's rank beside her name on the timeline");
      await shot(c, `family-november-${width}`);
      await c.evaluate(`history.replaceState(null, '', '/')`);
    }

    // Pictures only: the feed on a desktop screen, in the polar night and in summer light and dark.
    if (process.env.ICEBEAR_SHOTS) {
      await c.send('Emulation.setTouchEmulationEnabled', { enabled: false });
      await c.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
      for (const [p, name] of [[port, 'december'], [port2, 'july']]) {
        for (const scheme of ['light', 'dark']) {
          await c.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] });
          await c.send('Page.navigate', { url: `http://127.0.0.1:${p}/` });
          await until(() => c.evaluate(`document.querySelectorAll('#cards .card').length >= 8`), 'the desktop feed');
          await imagesIn(c, 'the desktop photos');
          await sleep(600); // the photo and the season's light fade in
          await shot(c, `desktop-feed-${name}-${scheme}`);
        }
      }
      await c.evaluate(`document.querySelector('.card[data-date="2027-07-25"]').scrollIntoView()`);
      await sleep(300);
      await shot(c, 'desktop-feed-july-scrolled');
      await c.send('Page.navigate', { url: `http://127.0.0.1:${port2}/#2027-07-27` });
      await until(() => c.evaluate(`document.getElementById('e-date')?.textContent.includes('27 juli 2027')`), 'the desktop post');
      await shot(c, 'desktop-post-july');
      await c.send('Emulation.setEmulatedMedia', { features: [] });
    }
  }
});
