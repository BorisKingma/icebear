import { project, BOX, CELL } from './geo.js';
import { READ_KEY, wireAdopt } from './config.js';

const NS = 'http://www.w3.org/2000/svg';
const $ = (id) => document.getElementById(id);
const svg = $('mapsvg');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
// §21: the site is Dutch (7 december 2026).
const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
const SHORT = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];

let days = [];
let index = -1;
let ice = null;
let view = null;
let home = null;
let lifeAll = false;
let page = null; // 'feed', 'post', 'map' or 'family'
let feedY = 0; // where the reader was in the feed
let lastSize = '';
const cache = new Map();
const TITLE = document.title;

function el(name, attrs = {}, parent) {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (parent) parent.appendChild(e);
  return e;
}
const P = (lon, lat) => project(lon, lat);
const fmtDate = (d) => { const [y, m, dd] = d.split('-'); return `${Number(dd)} ${MONTHS[m - 1]} ${y}`; };

function readSet() {
  try { return new Set(JSON.parse(localStorage.getItem(READ_KEY) || '[]')); } catch { return new Set(); }
}
function markRead(date) {
  const s = readSet();
  if (s.has(date)) return;
  s.add(date);
  try { localStorage.setItem(READ_KEY, JSON.stringify([...s])); } catch { /* private mode: nothing remembered */ }
}

/* ---------- map ---------- */
const layers = {};
function ringPath(ring) {
  let d = '';
  ring.forEach(([lon, lat], i) => { const [x, y] = P(lon, lat); d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; });
  return d + 'Z';
}
function drawBase(land) {
  const defs = el('defs', {}, svg);
  const blur = el('filter', { id: 'soft', x: '-10%', y: '-10%', width: '120%', height: '120%' }, defs);
  el('feGaussianBlur', { stdDeviation: '14' }, blur);
  const [x0, y0] = P(BOX.west, BOX.south);
  layers.sea = el('rect', { x: -3000, y: -3000, width: 6000, height: 6000, fill: 'var(--sea)' }, svg);
  layers.ice = el('g', { class: 'm-ice', filter: 'url(#soft)' }, svg);
  layers.grat = el('g', {}, svg);
  for (let lat = 60; lat <= 80; lat += 5) {
    let d = '';
    for (let lon = BOX.west; lon <= BOX.east; lon += 2) { const [x, y] = P(lon, lat); d += `${lon === BOX.west ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`; }
    el('path', { d, class: 'm-grat' }, layers.grat);
  }
  for (let lon = -90; lon <= -40; lon += 10) {
    let d = '';
    for (let lat = BOX.south; lat <= BOX.north; lat += 1) { const [x, y] = P(lon, lat); d += `${lat === BOX.south ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`; }
    el('path', { d, class: 'm-grat' }, layers.grat);
  }
  layers.land = el('path', { class: 'm-land', d: land.polygons.map((rings) => rings.map(ringPath).join('')).join(''), 'fill-rule': 'evenodd' }, svg);
  layers.labels = el('g', {}, svg);
  const label = (text, lon, lat, cls, size) => {
    const [x, y] = P(lon, lat);
    const t = el('text', { x, y, class: `m-label ${cls}`, 'text-anchor': 'middle', 'data-size': size }, layers.labels);
    t.textContent = text;
  };
  label('Baffineiland', -74.5, 71.2, '', 11);
  label('Groenland', -47, 73.5, '', 11);
  label('Baffinbaai', -63, 73.9, 'sea', 15);
  label('Straat Davis', -58, 67.2, 'sea', 12);
  for (const [name, lon, lat, dx] of [['Upernavik', -56.15, 72.79, 1], ['Clyde River', -68.59, 70.47, -1], ['Pond Inlet', -77.96, 72.7, -1], ['Qaanaaq', -69.23, 77.47, 1]]) {
    const [x, y] = P(lon, lat);
    el('circle', { cx: x, cy: y, r: 2, class: 'm-town', 'data-r': 2 }, layers.labels);
    const t = el('text', { x, y, class: 'm-label town', 'text-anchor': dx > 0 ? 'start' : 'end', 'data-size': 11, 'data-dx': dx * 6, 'data-dy': 4 }, layers.labels);
    t.textContent = name;
  }
  layers.iceword = el('text', { class: 'm-iceword', 'text-anchor': 'middle', 'data-size': 11 }, svg);
  layers.iceword.textContent = 'zee-ijs (ongeveer)';
  layers.track = el('path', { class: 'm-track' }, svg);
  layers.cubs = el('g', {}, svg);
  layers.dots = el('g', {}, svg);
  layers.sel = el('circle', { class: 'm-sel', 'data-r': 7 }, svg);
  layers.today = el('g', {}, svg);
  layers.hits = el('g', {}, svg);
  void x0; void y0;
}

function drawIce(month) {
  layers.ice.replaceChildren();
  const rows = ice.months[month];
  if (!rows) return;
  let sx = 0, sy = 0, n = 0;
  rows.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      if (row[c] !== '1') continue;
      const n0 = BOX.north - r * CELL.dLat, s0 = n0 - CELL.dLat, w0 = BOX.west + c * CELL.dLon, e0 = w0 + CELL.dLon;
      const pts = [P(w0, n0), P(e0, n0), P(e0, s0), P(w0, s0)];
      el('path', { d: `M${pts.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}Z` }, layers.ice);
      if (w0 > -70 && w0 < -57 && n0 > 69 && n0 < 76) { const [x, y] = P(w0 + .5, s0 + .25); sx += x; sy += y; n++; }
    }
  });
  if (n) { layers.iceword.setAttribute('x', sx / n); layers.iceword.setAttribute('y', sy / n + 60); layers.iceword.removeAttribute('display'); }
  else layers.iceword.setAttribute('display', 'none');
}

function drawTrack() {
  const pts = days.map((d) => P(d.lon, d.lat));
  layers.track.setAttribute('d', pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(''));
  layers.dots.replaceChildren(); layers.hits.replaceChildren(); layers.cubs.replaceChildren(); layers.today.replaceChildren();
  days.forEach((d, i) => {
    const [x, y] = pts[i];
    el('circle', { cx: x, cy: y, class: 'm-dot', 'data-r': 2.2 }, layers.dots);
    const hit = el('circle', { cx: x, cy: y, class: 'm-hit', 'data-r': 9, 'data-i': i }, layers.hits);
    el('title', {}, hit).textContent = `${fmtDate(d.date)}, dag ${d.day}`;
    if (d.cubs) {
      const g = el('g', { class: 'm-cub', 'data-cx': x, 'data-cy': y }, layers.cubs);
      el('path', {}, g);
      el('title', {}, g).textContent = `${fmtDate(d.date)}: de welpen gezien`;
    }
  });
  const last = pts[pts.length - 1];
  el('circle', { cx: last[0], cy: last[1], class: 'm-pulse', 'data-r': 5 }, layers.today);
  el('circle', { cx: last[0], cy: last[1], class: 'm-today', 'data-r': 5 }, layers.today);
}

function frame() {
  const pts = days.map((d) => P(d.lon, d.lat)).concat([P(-69, 70), P(-55.5, 74.5)]);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const padX = (x1 - x0) * 0.15 + 30, padY = (y1 - y0) * 0.2 + 40;
  x0 -= padX; x1 += padX; y0 -= padY; y1 += padY * 1.2;
  const r = svg.clientWidth / Math.max(1, svg.clientHeight);
  let w = x1 - x0, h = y1 - y0;
  if (w / h < r) { const nw = h * r; x0 -= (nw - w) / 2; w = nw; } else { const nh = w / r; y0 -= (nh - h) / 2; h = nh; }
  return { x: x0, y: y0, w, h };
}

function applyView() {
  svg.setAttribute('viewBox', `${view.x} ${view.y} ${view.w} ${view.h}`);
  const k = view.w / Math.max(1, svg.clientWidth); // km per screen pixel
  for (const c of svg.querySelectorAll('[data-r]')) c.setAttribute('r', c.dataset.r * k);
  for (const t of svg.querySelectorAll('[data-size]')) {
    t.setAttribute('font-size', t.dataset.size * k);
    if (t.dataset.dx) { t.setAttribute('dx', t.dataset.dx * k); t.setAttribute('dy', t.dataset.dy * k); }
  }
  for (const g of layers.cubs.children) {
    const x = +g.dataset.cx, y = +g.dataset.cy - 12 * k, s = 4 * k;
    g.firstChild.setAttribute('d', `M${x - s} ${y - s}L${x + s} ${y + s}M${x + s} ${y - s}L${x - s} ${y + s}`);
  }
  fitLabels(k);
}

// A name the map's edge would cut moves inside it: a town's to the other side of its dot, then any name slides in
// along the edge. A name whose place is off the map is hidden.
function fitLabels(k) {
  const pad = 4 * k, x0 = view.x + pad, x1 = view.x + view.w - pad, y0 = view.y + pad, y1 = view.y + view.h - pad;
  for (const t of layers.labels.querySelectorAll('text')) {
    const x = +t.getAttribute('x'), y = +t.getAttribute('y'), side = +t.dataset.dx || 0;
    t.removeAttribute('transform');
    if (side) { t.setAttribute('text-anchor', side > 0 ? 'start' : 'end'); t.setAttribute('dx', side * k); }
    const off = x < view.x || x > view.x + view.w || y < view.y || y > view.y + view.h;
    if (off) { t.setAttribute('display', 'none'); continue; }
    t.removeAttribute('display');
    let b = t.getBBox();
    if (side && (b.x < x0 || b.x + b.width > x1)) {
      t.setAttribute('text-anchor', side > 0 ? 'end' : 'start'); t.setAttribute('dx', -side * k);
      b = t.getBBox();
    }
    const sx = Math.max(0, x0 - b.x) - Math.max(0, b.x + b.width - x1);
    const sy = Math.max(0, y0 - b.y) - Math.max(0, b.y + b.height - y1);
    if (sx || sy) t.setAttribute('transform', `translate(${sx} ${sy})`);
  }
}

function animateTo(target) {
  if (reduced) { view = target; applyView(); return; }
  const from = { ...view }, t0 = performance.now();
  const tick = (t) => {
    const p = Math.min(1, (t - t0) / 220), e = 1 - (1 - p) ** 3;
    view = { x: from.x + (target.x - from.x) * e, y: from.y + (target.y - from.y) * e, w: from.w + (target.w - from.w) * e, h: from.h + (target.h - from.h) * e };
    applyView();
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function zoomAt(px, py, f) {
  const rect = svg.getBoundingClientRect();
  const mx = view.x + (px / rect.width) * view.w, my = view.y + (py / rect.height) * view.h;
  const w = Math.min(Math.max(view.w * f, 60), 4000), s = w / view.w;
  view = { x: mx - (mx - view.x) * s, y: my - (my - view.y) * s, w, h: view.h * s };
  applyView();
}

function wireMap() {
  const ptrs = new Map();
  let moved = 0, pinch = null;
  svg.addEventListener('pointerdown', (e) => {
    svg.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, target: e.target });
    moved = 0;
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); }
  });
  svg.addEventListener('pointermove', (e) => {
    const p = ptrs.get(e.pointerId);
    if (!p) return;
    const rect = svg.getBoundingClientRect();
    if (ptrs.size === 1) {
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      moved += Math.abs(dx) + Math.abs(dy);
      view.x -= (dx / rect.width) * view.w; view.y -= (dy / rect.height) * view.h;
      applyView();
    } else if (ptrs.size === 2) {
      p.x = e.clientX; p.y = e.clientY;
      const [a, b] = [...ptrs.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch) zoomAt((a.x + b.x) / 2 - rect.left, (a.y + b.y) / 2 - rect.top, pinch / d);
      pinch = d; moved = 99;
      return;
    }
    p.x = e.clientX; p.y = e.clientY;
  });
  const end = (e) => {
    const p = ptrs.get(e.pointerId);
    ptrs.delete(e.pointerId);
    if (ptrs.size < 2) pinch = null;
    if (p && moved < 6 && e.type === 'pointerup') {
      // The nearest day's dot within a finger's reach.
      const rect = svg.getBoundingClientRect();
      let best = -1, bestD = 18;
      days.forEach((d, i) => {
        const [x, y] = P(d.lon, d.lat);
        const sx = rect.left + ((x - view.x) / view.w) * rect.width, sy = rect.top + ((y - view.y) / view.h) * rect.height;
        const dist = Math.hypot(sx - e.clientX, sy - e.clientY);
        if (dist < bestD) { bestD = dist; best = i; }
      });
      if (best >= 0) { if (page === 'post') select(best); else go(`#${days[best].date}`); }
    }
  };
  svg.addEventListener('pointerup', end);
  svg.addEventListener('pointercancel', end);
  svg.addEventListener('wheel', (e) => {
    e.preventDefault();
    const rect = svg.getBoundingClientRect();
    zoomAt(e.clientX - rect.left, e.clientY - rect.top, Math.exp(e.deltaY * 0.0015));
  }, { passive: false });
  $('reset').addEventListener('click', () => animateTo(frame()));
  new ResizeObserver(fitMap).observe(svg);
}
// The map is drawn once; it is framed when it is on screen (it is hidden in the feed) and whenever its width changes.
function fitMap() {
  const size = `${svg.clientWidth}x${svg.clientHeight}`;
  if (!svg.clientWidth || (view && size === lastSize)) return;
  lastSize = size; home = frame(); view = { ...home }; applyView();
}

/* ---------- entries ---------- */
async function entry(date) {
  if (!cache.has(date)) {
    cache.set(date, fetch(`/api/day/${date}`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }));
  }
  return cache.get(date);
}

function renderStrip() {
  const read = readSet();
  const strip = $('strip');
  strip.replaceChildren();
  days.forEach((d, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'listitem');
    const [, m, dd] = d.date.split('-');
    b.innerHTML = `<b class="num">${Number(dd)}</b>${SHORT[m - 1]}${read.has(d.date) ? '' : '<span class="nw">nieuw</span>'}`;
    b.setAttribute('aria-label', `${fmtDate(d.date)}, dag ${d.day}${read.has(d.date) ? '' : ', nieuw'}`);
    if (i === index) b.setAttribute('aria-current', 'true');
    b.addEventListener('click', () => select(i));
    strip.appendChild(b);
  });
  const cur = strip.children[index];
  if (cur) strip.scrollLeft = cur.offsetLeft - strip.clientWidth / 2 + cur.clientWidth / 2;
}

// The life-events timeline: the bears' milestones and Maren's updates, newest first, only of days already listed
// (the Worker sends a day's event with its day, never before). Each opens its day; the rest wait behind "Show all".
const LIFE_SHOWN = 8;
// Lisa's rank on a date: her latest promotion on or before it (promotions come with their day, like every event).
function rankOn(date) {
  let rank = null;
  for (const d of days) if (d.date <= date && d.event?.rank) rank = d.event.rank;
  return rank;
}
function renderLife() {
  const list = days.map((d, i) => [d, i]).filter(([d]) => d.event).reverse();
  const shown = lifeAll ? list : list.slice(0, LIFE_SHOWN);
  $('life-list').replaceChildren(...shown.map(([d, i]) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    const what = d.event.kind === 'update' ? 'update' : 'event';
    const said = what === 'update' ? 'nieuws' : 'mijlpaal';
    b.type = 'button';
    b.className = `ev ev-${what}`;
    b.dataset.date = d.date;
    const [, m, dd] = d.date.split('-');
    const when = document.createElement('span');
    when.className = 'ev-when num';
    when.textContent = `${Number(dd)} ${SHORT[m - 1]} · Dag ${d.day}`;
    const title = document.createElement('span');
    title.className = 'ev-title';
    title.textContent = d.event.title;
    b.append(when, title);
    // Lisa's rank on that day, beside her name (filled on the day she is promoted).
    const rank = /\bLisa\b/.test(d.event.title) || d.event.rank ? rankOn(d.date) : null;
    if (rank) {
      const badge = document.createElement('span');
      badge.className = `rank${d.event.rank ? ' promoted' : ''}`;
      badge.textContent = rank;
      badge.title = d.event.rank ? `Lisa bevorderd: ${rank}` : `Rang van Lisa: ${rank}`;
      b.append(badge);
    }
    b.setAttribute('aria-label', `${fmtDate(d.date)}, dag ${d.day}, ${said}: ${d.event.title}${rank ? `. Rang van Lisa: ${rank}` : ''}`);
    if (i === index) b.setAttribute('aria-current', 'true');
    b.addEventListener('click', () => go(`#${d.date}`));
    li.append(b);
    return li;
  }));
  const more = $('life-more');
  more.hidden = lifeAll || list.length <= LIFE_SHOWN;
  more.textContent = `Toon alle ${list.length}`;
}

async function select(i, { push = true } = {}) {
  if (i < 0 || i >= days.length) return;
  const d = days[i];
  const wasNew = !readSet().has(d.date);
  index = i;
  const month = d.date.slice(5, 7);
  setSeason(d.date);
  drawIce(month);
  const [x, y] = P(d.lon, d.lat);
  layers.sel.setAttribute('cx', x); layers.sel.setAttribute('cy', y);
  if (push) history.replaceState(history.state, '', `#${d.date}`);
  $('prev').disabled = i === 0;
  $('next').disabled = i === days.length - 1;
  $('at').textContent = `Dag ${d.day} van ${days[days.length - 1].day}`;
  const prose = $('e-text');
  if (!reduced) prose.classList.add('fade');
  try {
    const e = await entry(d.date);
    if (index !== i) return;
    $('e-date').textContent = fmtDate(e.date);
    $('e-title').textContent = d.title || e.title || e.place;
    $('e-day').textContent = `Dag ${e.day}${i === days.length - 1 ? ' · vandaag' : ''}`;
    $('e-new').hidden = !wasNew;
    $('e-place').textContent = e.place;
    $('e-weather').textContent = `${e.tempC < 0 ? '−' : ''}${Math.abs(e.tempC)} °C, ${e.weather}`;
    // The album (§24) over the date and the post's page in it (its first day opens it), and one line on where they are.
    const al = e.album;
    $('e-chapter').textContent = al ? `Album ${al.n} · ${al.title} · ${al.opens ? 'begint' : `dag ${al.day} van ${al.of}`}` : 'Veldnotitie';
    $('e-chapter').classList.toggle('opens', !!al?.opens);
    $('e-prev').hidden = !e.previously;
    $('e-prev').replaceChildren(...(e.previously ? [Object.assign(document.createElement('b'), { textContent: 'Eerder' }), ` ${e.previously}`] : []));
    // The day's life event, if it has one, in a line above the text.
    const what = e.event?.kind === 'update' ? 'update' : 'event';
    $('e-life').hidden = !e.event;
    $('e-life').className = `life-tag ev-${what}`;
    $('e-life').textContent = e.event ? `${what === 'update' ? 'Nieuws' : 'Mijlpaal'}: ${e.event.title}${e.event.rank ? `. Lisa bevorderd: ${e.event.rank}` : ''}` : '';
    $('e-km').textContent = e.day === 1 ? 'de eerste dag' : `${e.km.toLocaleString('nl', { maximumFractionDigits: 1 })} km sinds gisteren`;
    prose.replaceChildren(...e.text.split(/\n\s*\n/).flatMap((t, n) => {
      const p = document.createElement('p');
      const m = /^(\d{2}:\d{2})\s+([\s\S]*)$/.exec(t.trim());
      if (!m) p.textContent = t.trim();
      else {
        const time = document.createElement('span');
        time.className = 't'; time.textContent = m[1];
        p.className = 'at-time';
        p.append(time, m[2]);
      }
      // Maren's margin notes on this paragraph, in the second pencil.
      const notes = (e.notes || []).filter((note) => note.after === n).map((note) => {
        const aside = document.createElement('p');
        aside.className = 'margin';
        aside.setAttribute('role', 'note');
        aside.textContent = note.text;
        return aside;
      });
      return [p, ...notes];
    }));
    renderPhotos(e.photos || []);
    document.title = `${d.title || fmtDate(e.date)}, dag ${e.day} · icebear`;
  } catch {
    prose.innerHTML = '<p class="loading">Deze bladzijde laadde niet. Probeer het zo nog eens.</p>';
  }
  prose.classList.remove('fade');
  markRead(d.date);
  renderStrip();
  renderLife();
}

// The day's photographs: each a button that opens it large; a tap on the large one zooms in and out.
// The first sits on top of the story, as in a picture book (§19); the others follow the story.
function renderPhotos(list) {
  const figs = list.map((ph, n) => {
    const fig = document.createElement('figure');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('aria-label', `Open de foto groter: ${ph.caption}`);
    const img = document.createElement('img');
    img.src = ph.src; img.alt = ph.caption; img.loading = n ? 'lazy' : 'eager'; img.width = 1200; img.height = 800;
    // Maren's pencil over the picture: drawn by the page, not in the image.
    const frame = document.createElement('span');
    frame.className = 'ph';
    frame.append(img, ...(ph.notes || []).map((note) => {
      const s = document.createElement('span');
      s.className = 'photo-note';
      s.style.left = `${note.x * 100}%`; s.style.top = `${note.y * 100}%`;
      s.textContent = note.text;
      return s;
    }));
    if (ph.notes?.length) btn.setAttribute('aria-label', `Open de foto groter: ${ph.caption} Erop geschreven: ${ph.notes.map((n) => n.text).join('; ')}`);
    btn.append(frame);
    btn.addEventListener('click', () => openPhoto(ph));
    const cap = document.createElement('figcaption');
    cap.textContent = ph.caption;
    const gen = document.createElement('span');
    gen.className = 'gen'; gen.textContent = 'beeld: gegenereerd';
    cap.append(' ', gen);
    fig.append(btn, cap);
    return fig;
  });
  $('e-lead').replaceChildren(...figs.slice(0, 1));
  $('e-photos').replaceChildren(...figs.slice(1));
}

function openPhoto(ph) {
  const dlg = $('viewer');
  $('v-img').src = ph.src; $('v-img').alt = ph.caption;
  $('v-cap').textContent = ph.caption;
  dlg.classList.remove('zoom');
  dlg.showModal();
}

function wireViewer() {
  const dlg = $('viewer');
  $('v-close').addEventListener('click', () => dlg.close());
  $('v-img').addEventListener('click', (e) => {
    const sc = $('v-scroll');
    const r = e.target.getBoundingClientRect();
    const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
    dlg.classList.toggle('zoom');
    if (dlg.classList.contains('zoom')) { sc.scrollLeft = fx * sc.scrollWidth - sc.clientWidth / 2; sc.scrollTop = fy * sc.scrollHeight - sc.clientHeight / 2; }
  });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
}

function wireDays() {
  $('life-more').addEventListener('click', () => {
    lifeAll = true;
    renderLife();
    $('life-list').children[LIFE_SHOWN]?.querySelector('button').focus();
  });
  $('prev').addEventListener('click', () => select(index - 1));
  $('next').addEventListener('click', () => select(index + 1));
  document.addEventListener('keydown', (e) => {
    if (page !== 'post' || $('viewer').open || (e.target.closest && e.target.closest('input, textarea'))) return;
    if (e.key === 'ArrowLeft') select(index - 1);
    if (e.key === 'ArrowRight') select(index + 1);
  });
  let sx = null, sy = 0;
  const art = $('entry');
  art.addEventListener('touchstart', (e) => { if (e.touches.length === 1 && !e.target.closest('#strip')) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; } }, { passive: true });
  art.addEventListener('touchend', (e) => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    sx = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > 1.5 * Math.abs(dy)) select(index + (dx < 0 ? 1 : -1));
  }, { passive: true });
  addEventListener('hashchange', route);
  addEventListener('popstate', route);
  for (const id of ['nav-map', 'nav-family']) {
    $(id).addEventListener('click', (e) => { e.preventDefault(); go($(id).getAttribute('href')); });
  }
  const toFeed = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    if (page === 'feed') { scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); return; }
    if (history.state?.fromFeed) history.back(); else go('');
  };
  $('back').addEventListener('click', toFeed);
  $('home').addEventListener('click', toFeed);
}

/* ---------- the pages: feed, post, map, family ---------- */
function setSeason(date) {
  document.documentElement.dataset.season = ['11', '12', '01'].includes(date.slice(5, 7)) ? 'night' : 'day';
}

// Every move between pages goes through here. From the feed it is one step forward in the history, so the browser's
// back (and "All posts") returns to the same place in the feed; between the other pages it replaces the step.
function go(hash) {
  const url = hash || location.pathname + location.search;
  if (page === 'feed' && hash) history.pushState({ fromFeed: true }, '', url);
  else history.replaceState(hash ? history.state : null, '', url);
  route();
}

function show(name) {
  if (page === 'feed' && name !== 'feed') feedY = scrollY;
  const was = page;
  page = name;
  document.body.dataset.view = name;
  $('nav-map').toggleAttribute('aria-current', name === 'map');
  $('nav-family').toggleAttribute('aria-current', name === 'family');
  if (name === 'map' || name === 'post') fitMap();
  return was;
}

async function route() {
  const h = location.hash;
  const today = days[days.length - 1].date;
  const i = days.findIndex((d) => `#${d.date}` === h);
  if (i >= 0) {
    const was = show('post');
    if (was === 'post' && i === index) return;
    scrollTo(0, 0);
    await select(i, { push: false });
    if (was !== 'post') $('e-title').focus({ preventScroll: true });
    return;
  }
  if (h === '#map' || h === '#family') {
    const name = h.slice(1);
    if (show(name) === name) return;
    setSeason(today);
    scrollTo(0, 0);
    if (name === 'map') {
      drawIce(today.slice(5, 7));
      document.title = 'De kaart · icebear';
    } else {
      renderLife();
      document.title = 'De familie · icebear';
      $('life-h').focus({ preventScroll: true });
    }
    return;
  }
  if (show('feed') === 'feed') return;
  setSeason(today);
  document.title = TITLE;
  const read = readSet();
  for (const li of $('cards').children) li.querySelector('.new-tag').hidden = read.has(li.dataset.date);
  scrollTo(0, feedY);
  moreIfNear();
}

/* ---------- the feed ---------- */
const BATCH = 8;
let shown = 0;
let thumbDefs = null;

// One copy of the coastline (and of each month's ice) that every map thumbnail uses.
function thumbBase() {
  const s = el('svg', { width: 0, height: 0, 'aria-hidden': 'true', class: 'defs' }, document.body);
  thumbDefs = el('defs', {}, s);
  el('feGaussianBlur', { stdDeviation: '10' }, el('filter', { id: 't-soft', x: '-10%', y: '-10%', width: '120%', height: '120%' }, thumbDefs));
  el('path', { id: 't-land', class: 'm-land', d: layers.land.getAttribute('d'), 'fill-rule': 'evenodd' }, thumbDefs);
}
function thumbIce(month) {
  const id = `t-ice-${month}`;
  if (document.getElementById(id)) return id;
  let d = '';
  (ice.months[month] || []).forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      if (row[c] !== '1') continue;
      const n0 = BOX.north - r * CELL.dLat, s0 = n0 - CELL.dLat, w0 = BOX.west + c * CELL.dLon, e0 = w0 + CELL.dLon;
      d += `M${[P(w0, n0), P(e0, n0), P(e0, s0), P(w0, s0)].map((p) => p.map((v) => v.toFixed(0)).join(' ')).join('L')}Z`;
    }
  });
  el('path', { id, d }, thumbDefs);
  return id;
}

// The site's own map at one day, small: the coast, that month's ice, the track so far and the day's dot, framed on
// the last weeks of the walk.
function thumb(i) {
  const d = days[i];
  const pts = days.slice(0, i + 1).map((x) => P(x.lon, x.lat));
  const near = pts.slice(-30);
  const xs = near.map((p) => p[0]), ys = near.map((p) => p[1]);
  const bx0 = Math.min(...xs), bx1 = Math.max(...xs), by0 = Math.min(...ys), by1 = Math.max(...ys);
  const w = Math.max((bx1 - bx0) * 1.4, (by1 - by0) * 1.5 * 1.4, 640), h = w / 1.5;
  const [cx, cy] = pts[pts.length - 1];
  const x0 = ((bx0 + bx1) / 2 + cx) / 2 - w / 2, y0 = ((by0 + by1) / 2 + cy) / 2 - h / 2;
  const s = el('svg', { class: 'thumb', viewBox: `${x0.toFixed(0)} ${y0.toFixed(0)} ${w.toFixed(0)} ${h.toFixed(0)}`, preserveAspectRatio: 'xMidYMid slice',
    role: 'img', 'aria-label': `Kaart van de tocht tot ${fmtDate(d.date)}` });
  el('rect', { x: x0 - w, y: y0 - h, width: 3 * w, height: 3 * h, class: 't-sea' }, s);
  el('use', { href: `#${thumbIce(d.date.slice(5, 7))}`, class: 'm-ice', filter: 'url(#t-soft)' }, s);
  el('use', { href: '#t-land' }, s);
  el('path', { class: 'm-track', d: pts.map(([x, y], n) => `${n ? 'L' : 'M'}${x.toFixed(0)} ${y.toFixed(0)}`).join('') }, s);
  el('circle', { cx, cy, r: w / 60, class: 't-halo' }, s);
  el('circle', { cx, cy, r: w / 140, class: 'm-today' }, s);
  return s;
}

function albumRun(al) {
  const p = document.createElement('p');
  p.className = 'album-run';
  const beads = document.createElement('span');
  beads.className = 'beads';
  beads.setAttribute('aria-hidden', 'true');
  for (let k = 1; k <= al.of; k++) {
    const b = document.createElement('i');
    if (k < al.day) b.className = 'done';
    if (k === al.day) b.className = 'now';
    beads.append(b);
  }
  const t = document.createElement('span');
  t.className = 'num';
  t.textContent = al.day === al.of ? `Laatste dag van het avontuur: feest!` : `Dag ${al.day} van ${al.of} van dit avontuur`;
  p.append(beads, t);
  return p;
}

function card(d, i, read, first) {
  const li = document.createElement('li');
  li.className = `card${first ? ' first' : ''}`;
  li.dataset.date = d.date;
  const a = document.createElement('a');
  a.href = `#${d.date}`;
  a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    go(`#${d.date}`);
  });
  const pic = document.createElement('div');
  const note = document.createElement('span');
  note.className = 'pic-note';
  if (d.photo) {
    pic.className = 'pic';
    const img = document.createElement('img');
    img.alt = ''; img.width = 1200; img.height = 800; img.decoding = 'async';
    img.loading = first ? 'eager' : 'lazy';
    if (first) img.fetchPriority = 'high';
    img.src = d.photo;
    note.textContent = 'beeld: gegenereerd';
    pic.append(img, note);
  } else {
    pic.className = 'pic pic-map';
    note.textContent = `de kaart, dag ${d.day}`;
    pic.append(thumb(i), note);
  }
  const body = document.createElement('div');
  body.className = 'card-body';
  const when = document.createElement('p');
  when.className = 'card-when num';
  when.textContent = `${fmtDate(d.date)} · Dag ${d.day}`;
  const nw = document.createElement('span');
  nw.className = 'new-tag'; nw.textContent = 'Nieuw'; nw.hidden = read.has(d.date);
  when.append(nw);
  const ch = document.createElement('p');
  ch.className = 'eyebrow card-ch';
  ch.textContent = d.album ? `Album ${d.album.n} · ${d.album.title}` : 'Veldnotitie';
  // The newest post shows where today is in its album (§24): one bead a day, today's filled in.
  if (first && d.album) ch.after(albumRun(d.album));
  const t = document.createElement('h2');
  t.textContent = d.title;
  const ex = document.createElement('p');
  ex.className = 'card-ex';
  ex.textContent = d.excerpt || '';
  ex.hidden = !d.excerpt;
  const more = document.createElement('span');
  more.className = 'card-go'; more.textContent = first ? 'Lees het verhaal →' : 'Lees ›';
  body.append(when, ch, t, ex, more);
  a.append(pic, body);
  li.append(a);
  return li;
}

function renderMore() {
  const read = readSet();
  const frag = document.createDocumentFragment();
  for (let k = 0; k < BATCH && shown < days.length; k++, shown++) {
    const i = days.length - 1 - shown;
    frag.append(card(days[i], i, read, shown === 0));
    if (shown === 0 && days.length > 1) {
      const h = document.createElement('li');
      h.className = 'cards-h'; h.setAttribute('role', 'presentation'); h.textContent = 'Meer verhalen van het ijs';
      frag.append(h);
    }
  }
  $('cards').append(frag);
  const done = shown >= days.length;
  $('feed-more').textContent = done ? `Dat was alles: dag 1 was ${fmtDate(days[0].date)}.` : 'Bladzijden omslaan…';
  $('feed-more').classList.toggle('end', done);
}
// Older posts come a batch at a time as the end of the feed nears the screen.
function moreIfNear() {
  if (page !== 'feed' || shown >= days.length) return;
  if ($('feed-more').getBoundingClientRect().top < innerHeight + 700) { renderMore(); requestAnimationFrame(moreIfNear); }
}
function wireFeed() {
  renderMore();
  new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) moreIfNear(); }, { rootMargin: '0px 0px 700px 0px' }).observe($('feed-more'));
}

async function main() {
  wireAdopt();
  const [land, iceData, list] = await Promise.all([
    fetch('/data/land.json').then((r) => r.json()),
    fetch('/data/ice.json').then((r) => r.json()),
    fetch('/api/days').then((r) => r.json()),
  ]);
  ice = iceData;
  days = list.days;
  drawBase(land);
  if (!days.length) { $('feed-more').textContent = 'Het dagboek begint binnenkort.'; return; }
  // Lisa's card carries her rank of today (the page ships with Majoor, her rank from 7 December 2026).
  const rank = rankOn(days.at(-1).date);
  if (rank) $('lisa-name').textContent = `${rank} Lisa`;
  drawTrack();
  thumbBase();
  wireMap(); wireDays(); wireViewer(); wireFeed();
  await route();
}
main().catch(() => {
  $('feed-more').textContent = 'Het schrift ging niet open. Probeer het zo nog eens.';
  $('e-text').innerHTML = '<p class="loading">Het schrift ging niet open. Probeer het zo nog eens.</p>';
});
