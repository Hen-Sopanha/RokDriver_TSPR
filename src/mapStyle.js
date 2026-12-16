/*
 * Map style. We download OpenFreeMap's free "positron" vector style (no API key,
 * data from OpenStreetMap) and recolour every layer into RokDriver's navy look:
 * dark land, brighter blue roads, a blue river, no text labels.
 * Working from the official style means this keeps working even if the
 * underlying tile schema changes, because we only look at layer id and type.
 */

export const STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';

const C = {
  bg: '#101b45',
  land: '#12204f',
  park: '#14275c',
  building: '#1a2b70',
  water: '#1f47a8',
  roadMinor: '#2f4499',
  roadMajor: '#4a66cf',
  roadMotor: '#6682e8',
  path: '#24337f',
};

const zoomWidth = (...stops) => ['interpolate', ['exponential', 1.4], ['zoom'], ...stops];

const WIDTH = {
  minor: zoomWidth(11, 0.4, 14, 1.4, 16, 4.5, 18, 13),
  major: zoomWidth(9, 0.6, 12, 1.4, 14, 3, 16, 8, 18, 20),
  motor: zoomWidth(8, 0.8, 12, 2, 14, 3.6, 16, 9, 18, 22),
  path: zoomWidth(14, 0.4, 16, 1.1, 18, 3),
  water: ['interpolate', ['linear'], ['zoom'], 8, 1, 12, 3, 14, 7, 18, 22],
};

const FALLBACK = {
  version: 8,
  sources: {},
  layers: [{ id: 'bg', type: 'background', paint: { 'background-color': C.bg } }],
};

/** Recolour an official style into the RokDriver look. Pure function. */
export function recolor(style) {
  const layers = (style.layers || []).map((l) => {
    const id = String(l.id || '').toLowerCase();
    const layer = { ...l, paint: {}, layout: { ...(l.layout || {}) } };

    switch (l.type) {
      case 'background':
        layer.paint = { 'background-color': C.bg };
        break;
      case 'fill': {
        let color = C.land;
        if (/water|ocean|sea|lake|river/.test(id)) color = C.water;
        else if (/building/.test(id)) color = C.building;
        else if (/park|wood|forest|grass|green|garden|pitch|golf|cemetery|scrub|wetland/.test(id)) color = C.park;
        layer.paint = { 'fill-color': color, 'fill-opacity': 1, 'fill-antialias': true };
        break;
      }
      case 'fill-extrusion':
        layer.paint = { 'fill-extrusion-color': C.building, 'fill-extrusion-opacity': 0.9 };
        break;
      case 'line': {
        const hide = /boundary|admin|border|aeroway|runway|taxiway|rail|ferry|cable|aerialway|piste|ski|contour|casing|outline/.test(id);
        if (hide) {
          layer.layout.visibility = 'none';
          break;
        }
        let color = C.roadMinor;
        let width = WIDTH.minor;
        if (/water|river|stream|canal|drain/.test(id)) {
          color = C.water;
          width = WIDTH.water;
        } else if (/motorway|trunk/.test(id)) {
          color = C.roadMotor;
          width = WIDTH.motor;
        } else if (/major|primary|secondary|tertiary/.test(id)) {
          color = C.roadMajor;
          width = WIDTH.major;
        } else if (/path|pedestrian|footway|cycle|track|steps|trail|bridleway/.test(id)) {
          color = C.path;
          width = WIDTH.path;
        }
        layer.layout['line-cap'] = 'round';
        layer.layout['line-join'] = 'round';
        layer.paint = { 'line-color': color, 'line-width': width, 'line-opacity': 1 };
        break;
      }
      default:
        // text labels, icons, heatmaps, rasters: not wanted on this map
        layer.layout.visibility = 'none';
    }
    return layer;
  });
  return { ...style, layers };
}

let cached = null;

/** Resolves to { style, ok }. If the download fails we return a plain navy style. */
export function loadStyle() {
  if (!cached) {
    cached = (async () => {
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 9000);
        const res = await fetch(STYLE_URL, { signal: ctrl.signal });
        clearTimeout(timer);
        if (!res.ok) throw new Error(`style ${res.status}`);
        return { style: recolor(await res.json()), ok: true };
      } catch (e) {
        console.warn('RokDriver: map style failed to load', e);
        return { style: FALLBACK, ok: false };
      }
    })();
    // allow a retry next time if it failed
    cached.then((r) => {
      if (!r.ok) cached = null;
    });
  }
  return cached;
}
