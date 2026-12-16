import { useEffect, useRef, useState } from 'react';
import { Map as MLMap, Marker, LngLatBounds, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { loadStyle } from './mapStyle';
import { useT } from './i18n';

setWorkerUrl(workerUrl);

const EMPTY = { type: 'Feature', geometry: { type: 'LineString', coordinates: [] } };
const lngLat = ([lat, lng]) => [lng, lat];

function el(html, cls) {
  const d = document.createElement('div');
  if (cls) d.className = cls;
  d.innerHTML = html;
  return d;
}
const ringEl = () => el('', 'ringmk');
const homeEl = () =>
  el(
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#101640" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/></svg>',
    'homemk',
  );
const arrowEl = () => {
  const outer = document.createElement('div');
  outer.innerHTML =
    '<div class="arrowmk"><svg viewBox="0 0 40 40" width="40" height="40"><circle cx="20" cy="20" r="19" fill="rgba(255,255,255,.2)"/><circle cx="20" cy="20" r="11" fill="#fff"/><path d="M20 11.5 L26.5 26 L20 22.5 L13.5 26 Z" fill="#101640"/></svg></div>';
  return outer;
};
const pulseEl = () => el('<i></i><i></i>', 'pulsemk');

const mk = (element, pos, map) => new Marker({ element, anchor: 'center' }).setLngLat(pos).addTo(map);

/**
 * path       [[lat,lng],...] route line (yellow)
 * markerAt   [lat,lng] moving arrow marker, rotated by `heading`
 * bottomPad  pixels at the bottom covered by a sheet, so the route fits above it
 */
export default function MapView({ path, markerAt, heading = 0, startMarker = 'none', endMarker = 'none', bottomPad = 0, topPad = 0, center, zoom = 14, pulse = false }) {
  const { t } = useT();
  const box = useRef(null);
  const R = useRef({});
  const [map, setMap] = useState(null);
  const [note, setNote] = useState(false);
  const key = path && path.length ? `${path.length}:${path[0]}:${path[path.length - 1]}` : 'none';

  // create the map once
  useEffect(() => {
    let cancelled = false;
    let m = null;
    let ro = null;
    const r = (R.current = { loaded: false, errors: 0 });

    loadStyle().then(({ style, ok }) => {
      if (cancelled || !box.current) return;
      if (!ok) setNote(true);
      try {
        m = new MLMap({
          container: box.current,
          style,
          center: [104.916, 11.5625],
          zoom: 12,
          interactive: false,
          attributionControl: false,
          fadeDuration: 0,
        });
      } catch (e) {
        console.warn('RokDriver: map could not start', e);
        setNote(true);
        return;
      }
      m.on('error', () => {
        r.errors += 1;
      });
      m.on('idle', () => {
        if (r.errors > 0 && !cancelled) setNote(true);
      });
      m.once('load', () => {
        if (cancelled) return;
        r.loaded = true;
        m.addSource('route', { type: 'geojson', data: EMPTY });
        m.addLayer({ id: 'route-casing', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#0b1230', 'line-width': 10, 'line-opacity': 0.55 } });
        m.addLayer({ id: 'route-line', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ffd43b', 'line-width': 5 } });
        r.markers = {};
        setMap(m);
      });
      ro = new ResizeObserver(() => {
        try {
          m.resize();
        } catch {
          /* map already removed */
        }
        if (r.refit) r.refit();
      });
      ro.observe(box.current);
    });

    return () => {
      cancelled = true;
      if (ro) ro.disconnect();
      if (m) {
        try {
          m.remove();
        } catch {
          /* ignore */
        }
      }
      R.current = {};
    };
  }, []);

  // route line, end markers and framing
  useEffect(() => {
    if (!map) return;
    const r = R.current;
    const src = map.getSource('route');
    if (src) src.setData(path && path.length > 1 ? { type: 'Feature', geometry: { type: 'LineString', coordinates: path.map(lngLat) } } : EMPTY);
    ['start', 'end'].forEach((k) => {
      if (r.markers[k]) r.markers[k].remove();
      r.markers[k] = null;
    });
    r.refit = null;

    const size = () => (box.current ? [box.current.clientWidth, box.current.clientHeight] : [0, 0]);
    if (path && path.length > 1) {
      if (startMarker !== 'none') r.markers.start = mk(ringEl(), lngLat(path[0]), map);
      if (endMarker !== 'none') r.markers.end = mk(endMarker === 'home' ? homeEl() : ringEl(), lngLat(path[path.length - 1]), map);
      const fit = () => {
        const [w, h] = size();
        if (!w || !h) return;
        const first = lngLat(path[0]);
        const b = path.reduce((acc, p) => acc.extend(lngLat(p)), new LngLatBounds(first, first));
        try {
          map.fitBounds(b, { padding: { top: 34 + topPad, bottom: 34 + bottomPad, left: 34, right: 34 }, duration: 0, maxZoom: 17 });
        } catch {
          map.fitBounds(b, { padding: 20, duration: 0, maxZoom: 17 });
        }
      };
      r.refit = fit;
      fit();
    } else if (center) {
      const fit = () => {
        const [w, h] = size();
        if (!w || !h) return;
        map.jumpTo({ center: lngLat(center), zoom });
      };
      r.refit = fit;
      fit();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, key, startMarker, endMarker, bottomPad, topPad, center && center[0], center && center[1], zoom]);

  // moving arrow
  useEffect(() => {
    if (!map) return;
    const r = R.current;
    if (markerAt) {
      if (!r.markers.car) r.markers.car = mk(arrowEl(), lngLat(markerAt), map);
      else r.markers.car.setLngLat(lngLat(markerAt));
      const inner = r.markers.car.getElement().firstChild;
      if (inner) inner.style.transform = `rotate(${heading}deg)`;
    } else if (r.markers.car) {
      r.markers.car.remove();
      r.markers.car = null;
    }
  }, [map, markerAt && markerAt[0], markerAt && markerAt[1], heading]);

  // pulse ring around the driver while waiting
  useEffect(() => {
    if (!map || !pulse || !center) return undefined;
    const m = mk(pulseEl(), lngLat(center), map);
    return () => m.remove();
  }, [map, pulse, center && center[0], center && center[1]]);

  return (
    <div className="mapwrap">
      <div ref={box} className="mapinner" />
      {note ? (
        <div className="mapnote" style={{ bottom: bottomPad + 30 }}>
          {t('map.err')}
        </div>
      ) : null}
      <div className="attrib" style={{ bottom: bottomPad + 6 }}>
        <a href="https://openfreemap.org" target="_blank" rel="noreferrer">
          OpenFreeMap
        </a>{' '}
        <a href="https://openmaptiles.org" target="_blank" rel="noreferrer">
          © OpenMapTiles
        </a>{' '}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
          © OpenStreetMap
        </a>
      </div>
    </div>
  );
}
