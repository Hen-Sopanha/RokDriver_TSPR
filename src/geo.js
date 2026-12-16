/*
 * Places, routing and fare maths.
 * Route lines come from the public OSRM demo server (real Phnom Penh streets).
 * If it can't be reached we fall back to an L-shaped line so the demo still works.
 */

// Demo time runs this many times faster than real time.
export const DEMO_SPEED = 20;

export const PLACES = [
  { id: 'bkk1', lat: 11.5528, lng: 104.925, en: 'Street 308, BKK1', km: 'ផ្លូវ 308 បឹងកេងកង 1', sen: 'Street 308, BKK1', skm: 'ផ្លូវ 308 បឹងកេងកង 1' },
  { id: 'tk', lat: 11.5775, lng: 104.899, en: 'Home, Toul Kork', km: 'ផ្ទះ ទួលគោក', sen: 'Toul Kork', skm: 'ទួលគោក' },
  { id: 'riverside', lat: 11.5655, lng: 104.93, en: 'Riverside, Sisowath Quay', km: 'មាត់ទន្លេ ផ្លូវសីសុវត្ថិ', sen: 'Riverside', skm: 'មាត់ទន្លេ' },
  { id: 'aeon', lat: 11.5482, lng: 104.933, en: 'Aeon Mall 1', km: 'អ៊ីអ៊ន មល ១', sen: 'Aeon Mall 1', skm: 'អ៊ីអ៊ន មល ១' },
  { id: 'russian', lat: 11.542, lng: 104.9137, en: 'Russian Market', km: 'ផ្សារទួលទំពូង', sen: 'Russian Market', skm: 'ផ្សារទួលទំពូង' },
  { id: 'olympic', lat: 11.5583, lng: 104.9139, en: 'Olympic Stadium', km: 'កីឡដ្ឋានអូឡាំពិក', sen: 'Olympic Stadium', skm: 'កីឡដ្ឋានអូឡាំពិក' },
  { id: 'chroy', lat: 11.589, lng: 104.9365, en: 'Chroy Changvar', km: 'ជ្រោយចង្វា', sen: 'Chroy Changvar', skm: 'ជ្រោយចង្វា' },
  { id: 'sensok', lat: 11.596, lng: 104.88, en: 'Sen Sok', km: 'សែនសុខ', sen: 'Sen Sok', skm: 'សែនសុខ' },
  { id: 'chbar', lat: 11.532, lng: 104.95, en: 'Chbar Ampov', km: 'ច្បារអំពៅ', sen: 'Chbar Ampov', skm: 'ច្បារអំពៅ' },
  { id: 'airport', lat: 11.5466, lng: 104.8441, en: 'Phnom Penh Airport', km: 'អាកាសយានដ្ឋានភ្នំពេញ', sen: 'Phnom Penh Airport', skm: 'អាកាសយានដ្ឋានភ្នំពេញ' },
];

// Where the (demo) driver starts from before heading to the pickup.
export const DRIVER_START = { id: 'watphnom', lat: 11.5764, lng: 104.9231, en: 'Wat Phnom', km: 'វត្តភ្នំ', sen: 'Wat Phnom', skm: 'វត្តភ្នំ' };

export const placeById = (id) => PLACES.find((p) => p.id === id) || PLACES[0];
export const placeName = (p, lang) => (lang === 'km' ? p.km : p.en);
export const placeShort = (p, lang) => (lang === 'km' ? p.skm : p.sen);
export const ll = (p) => [p.lat, p.lng];

const rad = (d) => (d * Math.PI) / 180;

/** Distance in metres between two [lat, lng] points. */
export function hav(a, b) {
  const R = 6371000;
  const dLat = rad(b[0] - a[0]);
  const dLng = rad(b[1] - a[1]);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

/** Compass bearing in degrees (0 = north, clockwise). */
export function bearing(a, b) {
  const y = Math.sin(rad(b[1] - a[1])) * Math.cos(rad(b[0]));
  const x = Math.cos(rad(a[0])) * Math.sin(rad(b[0])) - Math.sin(rad(a[0])) * Math.cos(rad(b[0])) * Math.cos(rad(b[1] - a[1]));
  return (Math.atan2(y, x) * 180) / Math.PI;
}

function thin(path, max) {
  if (path.length <= max) return path;
  const step = Math.ceil(path.length / max);
  const out = path.filter((_, i) => i % step === 0);
  if (out[out.length - 1] !== path[path.length - 1]) out.push(path[path.length - 1]);
  return out;
}

function lPath(a, b, steps = 24) {
  const mid = [a[0], b[1]];
  const seg = (p, q) => Array.from({ length: steps }, (_, i) => [p[0] + ((q[0] - p[0]) * i) / steps, p[1] + ((q[1] - p[1]) * i) / steps]);
  return [...seg(a, mid), ...seg(mid, b), b];
}

/** Fetch a driving route between two places. Never throws. */
export async function getRoute(from, to) {
  const a = ll(from);
  const b = ll(to);
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6000);
    const url = `https://router.project-osrm.org/route/v1/driving/${a[1]},${a[0]};${b[1]},${b[0]}?overview=full&geometries=geojson`;
    const res = await fetch(url, { signal: ctrl.signal });
    clearTimeout(timer);
    const json = await res.json();
    const rt = json.routes && json.routes[0];
    if (!rt) throw new Error('no route');
    const path = thin(rt.geometry.coordinates.map(([lng, lat]) => [lat, lng]), 500);
    // Demo server has no traffic data, so pad the time a little.
    return { path, km: rt.distance / 1000, secs: Math.max(180, rt.duration * 1.35), source: 'osrm' };
  } catch {
    const path = lPath(a, b);
    const km = (hav(a, b) * 1.35) / 1000;
    return { path, km, secs: Math.max(180, (km / 22) * 3600), source: 'fallback' };
  }
}

export function cumulative(path) {
  const c = [0];
  for (let i = 1; i < path.length; i++) c.push(c[i - 1] + hav(path[i - 1], path[i]));
  return c;
}

/** Position, heading and distance for a 0..1 progress along a path. */
export function locate(path, cum, frac) {
  const total = cum[cum.length - 1];
  const d = Math.min(Math.max(frac, 0), 1) * total;
  let i = 1;
  while (i < cum.length - 1 && cum[i] < d) i++;
  const seg = cum[i] - cum[i - 1] || 1;
  const t = Math.min(1, Math.max(0, (d - cum[i - 1]) / seg));
  const a = path[i - 1];
  const b = path[i];
  return {
    pos: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
    seg: i,
    dist: d,
    total,
    heading: bearing(a, b),
  };
}

/** Next turn ahead of the current position. */
export function nextTurn(path, cum, loc) {
  for (let i = loc.seg; i < path.length - 1; i++) {
    const h1 = bearing(path[i - 1], path[i]);
    const h2 = bearing(path[i], path[i + 1]);
    let delta = h2 - h1;
    while (delta > 180) delta -= 360;
    while (delta < -180) delta += 360;
    if (Math.abs(delta) >= 35) {
      return { dir: delta > 0 ? 'right' : 'left', meters: Math.max(0, cum[i] - loc.dist) };
    }
  }
  const remaining = loc.total - loc.dist;
  if (remaining < 40) return { dir: 'arrive', meters: remaining };
  return { dir: 'straight', meters: remaining };
}

export function fmtMeters(m) {
  if (m >= 1000) return `${(m / 1000).toFixed(1)} km`;
  return `${Math.max(10, Math.round(m / 10) * 10)} m`;
}

/** Fixed fare: $4 base + $0.50/km + $1.50 night fee (22:00 to 06:00). */
export function calcFare(km, date = new Date()) {
  const k = Math.round(km * 10) / 10;
  const base = 4;
  const dist = Math.round(k * 0.5 * 100) / 100;
  const h = date.getHours();
  const night = h >= 22 || h < 6 ? 1.5 : 0;
  const total = Math.round((base + dist + night) * 100) / 100;
  const driverEarn = Math.round(total * 0.8 * 10) / 10;
  return { km: k, base, dist, night, total, driverEarn };
}

export const money = (n) => `$${Number(n).toFixed(2)}`;

export function clock(ts = Date.now()) {
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** Khmer names put the family name first, so the given name is the last word. */
export function givenName(name = '') {
  const parts = name.trim().split(/\s+/);
  return parts[parts.length - 1] || name;
}

export const durMs = (secs) => Math.max(9000, Math.round((secs * 1000) / DEMO_SPEED));
