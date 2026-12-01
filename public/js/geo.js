// Geography shared by the page, the Worker, the tools and the tests.

// The window the map draws (degrees).
export const BOX = { west: -96, east: -36, south: 58, north: 83 };

// The coarse ice mask's cells: 0.5° of latitude by 1° of longitude.
export const CELL = { dLat: 0.5, dLon: 1 };

const R = 6371.0088;
const rad = (d) => (d * Math.PI) / 180;

export function km(a, b) {
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

// Lambert azimuthal equal-area, centred on Baffin Bay; x east, y down, in km.
const C = { lat: 72, lon: -64 };
export function project(lon, lat) {
  const l = rad(lon - C.lon);
  const p = rad(lat);
  const p0 = rad(C.lat);
  const k = Math.sqrt(2 / (1 + Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l)));
  const x = R * k * Math.cos(p) * Math.sin(l);
  const y = R * k * (Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l));
  return [x, -y];
}

function inRing(lon, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

// polygons: [[outer, hole, ...], ...] as in public/data/land.json
export function onLand(lon, lat, polygons) {
  for (const rings of polygons) {
    if (!inRing(lon, lat, rings[0])) continue;
    if (!rings.slice(1).some((h) => inRing(lon, lat, h))) return true;
  }
  return false;
}

export function cellOf(lon, lat) {
  return {
    row: Math.floor((BOX.north - lat) / CELL.dLat),
    col: Math.floor((lon - BOX.west) / CELL.dLon),
  };
}

// mask: { months: { "01": ["0101…", …rows] } }
export function iceAt(lon, lat, month, mask) {
  const { row, col } = cellOf(lon, lat);
  const rows = mask.months[month];
  return Boolean(rows && rows[row] && rows[row][col] === '1');
}
