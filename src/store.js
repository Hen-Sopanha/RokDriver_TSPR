import { useSyncExternalStore } from 'react';

/*
 * Tiny persistent store. Everything lives in the browser (localStorage), and the
 * `storage` event keeps two tabs in sync, so one tab can be the customer and
 * another tab can be the driver. Session (who is logged in) lives in
 * sessionStorage so each tab can be logged in as a different person.
 */

const mem = () => {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
};

const safe = (name) => {
  try {
    const s = window[name];
    s.setItem('__rok', '1');
    s.removeItem('__rok');
    return s;
  } catch {
    return mem();
  }
};

const hasWindow = typeof window !== 'undefined';
const local = hasWindow ? safe('localStorage') : mem();
const sess = hasWindow ? safe('sessionStorage') : mem();

function makeStore(storage, key, fallback) {
  const listeners = new Set();
  let cache = { raw: undefined, val: fallback };

  const read = () => {
    let raw = null;
    try {
      raw = storage.getItem(key);
    } catch {
      /* ignore */
    }
    if (raw !== cache.raw) {
      let val = fallback;
      try {
        val = raw == null ? fallback : JSON.parse(raw);
      } catch {
        /* ignore */
      }
      cache = { raw, val };
    }
    return cache.val;
  };

  const emit = () => listeners.forEach((l) => l());

  const write = (val) => {
    try {
      if (val == null) storage.removeItem(key);
      else storage.setItem(key, JSON.stringify(val));
    } catch (e) {
      console.warn('RokDriver: storage write failed', e);
    }
    emit();
  };

  const subscribe = (l) => {
    listeners.add(l);
    return () => listeners.delete(l);
  };

  if (hasWindow && storage === local) {
    window.addEventListener('storage', (e) => {
      if (e.key === key || e.key === null) emit();
    });
  }

  const use = () => useSyncExternalStore(subscribe, read, () => fallback);
  return { read, write, use, subscribe };
}

export const usersStore = makeStore(local, 'rok_users', {});
export const tripStore = makeStore(local, 'rok_trip', null);
export const sessionStore = makeStore(sess, 'rok_session', null);
export const langStore = makeStore(local, 'rok_lang', 'en');
export const onlineStore = makeStore(local, 'rok_online', {});
export const earningsStore = makeStore(local, 'rok_earnings', {});
export const lastPhoneStore = makeStore(local, 'rok_lastphone', '');

export function saveUser(u) {
  usersStore.write({ ...usersStore.read(), [u.id]: u });
}
export function login(id) {
  sessionStore.write(id);
}
export function logout() {
  sessionStore.write(null);
}
export function setOnline(id, v) {
  onlineStore.write({ ...onlineStore.read(), [id]: !!v });
}
export function addEarning(id, amount) {
  const all = earningsStore.read();
  const day = new Date().toDateString();
  const cur = all[id] && all[id].day === day ? all[id] : { day, total: 0, trips: 0 };
  earningsStore.write({
    ...all,
    [id]: { day, total: Math.round((cur.total + amount) * 100) / 100, trips: cur.trips + 1 },
  });
}
