// Clips Natural Earth 50m land (public domain) to the Baffin Bay window and writes public/data/land.json.
// Usage: node tools/build-land.js <ne_50m_land.geojson>
import fs from 'node:fs';
import path from 'node:path';
import { BOX } from '../public/js/geo.js';
const __dirname = path.dirname(new URL(import.meta.url).pathname);

const src = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));

function clipEdge(ring, inside, cut) {
  const out = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    const ia = inside(a);
    const ib = inside(b);
    if (ia) out.push(a);
    if (ia !== ib) out.push(cut(a, b));
  }
  return out;
}
function clip(ring) {
  const lerpLon = (a, b, lon) => [lon, a[1] + ((b[1] - a[1]) * (lon - a[0])) / (b[0] - a[0])];
  const lerpLat = (a, b, lat) => [a[0] + ((b[0] - a[0]) * (lat - a[1])) / (b[1] - a[1]), lat];
  let r = ring;
  r = clipEdge(r, (p) => p[0] >= BOX.west, (a, b) => lerpLon(a, b, BOX.west));
  if (r.length) r = clipEdge(r, (p) => p[0] <= BOX.east, (a, b) => lerpLon(a, b, BOX.east));
  if (r.length) r = clipEdge(r, (p) => p[1] >= BOX.south, (a, b) => lerpLat(a, b, BOX.south));
  if (r.length) r = clipEdge(r, (p) => p[1] <= BOX.north, (a, b) => lerpLat(a, b, BOX.north));
  return r;
}

const polys = [];
for (const f of src.features) {
  const g = f.geometry;
  const list = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  for (const poly of list) {
    const outer = clip(poly[0]);
    if (outer.length < 3) continue;
    const rings = [outer, ...poly.slice(1).map(clip).filter((r) => r.length >= 3)];
    polys.push(rings.map((r) => {
      const out = [];
      for (const p of r) {
        const q = [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100];
        const last = out[out.length - 1];
        if (!last || last[0] !== q[0] || last[1] !== q[1]) out.push(q);
      }
      return out;
    }));
  }
}
const out = path.join(__dirname, '..', 'public', 'data', 'land.json');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify({ source: 'Natural Earth 1:50m land, public domain', box: BOX, polygons: polys }));
console.log(`${polys.length} polygons, ${fs.statSync(out).size} bytes`);
