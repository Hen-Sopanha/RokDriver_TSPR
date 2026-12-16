/*
 * Trip state machine. There is one active trip at a time (it's a prototype).
 *
 * searching -> accepted -> arrived -> photos_before -> review_before ->
 * approved_before -> driving -> photos_after -> review_after ->
 * approved_after -> completed        (or cancelled at the start)
 */
import { tripStore, earningsStore, addEarning } from './store';
import { getRoute, DRIVER_START, placeById, calcFare, durMs } from './geo';

export const SIDES = ['front', 'back', 'left', 'right'];
const uid = () => Math.random().toString(36).slice(2, 9);

export function patch(fn) {
  const t = tripStore.read();
  if (!t) return;
  const next = typeof fn === 'function' ? fn(t) : { ...t, ...fn };
  if (next) tripStore.write(next);
}

export function requestTrip({ customer, pickupId, dropoffId, route, payMethod }) {
  const fare = calcFare(route.km);
  tripStore.write({
    id: uid(),
    createdAt: Date.now(),
    status: 'searching',
    customer: { id: customer.id, name: customer.name, phone: customer.phone, car: customer.car },
    pickupId,
    dropoffId,
    route: route.path,
    routeSecs: route.secs,
    fare,
    payMethod,
    declined: [],
    photosBefore: [],
    photosAfter: [],
    demoDriver: false,
  });
}

export function enableDemoDriver() {
  patch({ demoDriver: true });
}

export async function acceptTrip(driver, { demo = false } = {}) {
  const t = tripStore.read();
  if (!t || t.status !== 'searching') return;
  const r = await getRoute(DRIVER_START, placeById(t.pickupId));
  const cur = tripStore.read();
  if (!cur || cur.id !== t.id || cur.status !== 'searching') return;
  tripStore.write({
    ...cur,
    status: 'accepted',
    acceptedAt: Date.now(),
    driver: { id: driver.id, name: driver.name, rating: 4.9, trips: 212, demo },
    approachRoute: r.path,
    approach: { start: Date.now(), dur: durMs(r.secs), mins: Math.max(2, Math.round(r.secs / 60)) },
  });
}

export const declineTrip = (driverId) => patch((t) => ({ ...t, declined: [...(t.declined || []), driverId] }));
export const driverArrived = () => patch({ status: 'arrived', arrivedAt: Date.now() });
export const customerMet = () => patch({ status: 'photos_before', metAt: Date.now() });

export function addPhoto(phase, side, src) {
  patch((t) => {
    const key = phase === 'before' ? 'photosBefore' : 'photosAfter';
    const arr = (t[key] || []).filter((p) => p.side !== side).concat({ side, src, ts: Date.now() });
    const done = SIDES.every((s) => arr.some((p) => p.side === s));
    const next = { ...t, [key]: arr };
    if (phase === 'before' && done && t.status === 'photos_before') {
      next.status = 'review_before';
      next.beforeSentAt = Date.now();
      next.retake = false;
    }
    return next;
  });
}

export const approveBefore = () => patch({ status: 'approved_before', approvedBeforeAt: Date.now() });
export const rejectBefore = () => patch({ status: 'photos_before', photosBefore: [], retake: true });
export const setScooterIn = (v) => patch({ scooterIn: !!v });

export function startDriving() {
  patch((t) => ({
    ...t,
    status: 'driving',
    drive: { start: Date.now(), dur: durMs(t.routeSecs), mins: Math.max(2, Math.round(t.routeSecs / 60)) },
  }));
}

export const arriveDropoff = () => patch({ status: 'photos_after', arrivedDropAt: Date.now() });
export const sendAfter = () => patch({ status: 'review_after', afterSentAt: Date.now() });
export const approveAfter = () => patch({ status: 'approved_after', approvedAfterAt: Date.now(), afterDecision: 'approved' });
export const reportDamage = (note) =>
  patch({ status: 'approved_after', approvedAfterAt: Date.now(), afterDecision: 'damage', damage: { note, ts: Date.now() } });
export const setScooterOut = (v) => patch({ scooterOut: !!v });

export function completeTrip() {
  const t = tripStore.read();
  if (!t || t.status === 'completed') return;
  patch({ status: 'completed', completedAt: Date.now() });
  if (t.driver) addEarning(t.driver.id, t.fare.driverEarn);
}

export const payTrip = (method) => patch({ paid: { method, ts: Date.now() } });
export const rateTrip = (n) => patch({ rating: n });
export const setPayMethod = (m) => patch({ payMethod: m });

export function cancelTrip() {
  const t = tripStore.read();
  if (!t) return;
  if (!t.driver) {
    tripStore.write(null);
    return;
  }
  tripStore.write({ ...t, status: 'cancelled', cancelledBy: 'customer', customerClosed: true });
}

export const skipApproach = () => patch((t) => ({ ...t, approach: { ...t.approach, start: Date.now() - t.approach.dur } }));
export const skipDrive = () => patch((t) => ({ ...t, drive: { ...t.drive, start: Date.now() - t.drive.dur } }));

/** Each side closes the trip on its own screen; when both have, it is cleared. */
export function closeSide(side) {
  const t = tripStore.read();
  if (!t) return;
  const next = { ...t, [`${side}Closed`]: true };
  if (next.customerClosed && next.driverClosed) tripStore.write(null);
  else tripStore.write(next);
}

export const todayEarnings = (id) => {
  const e = earningsStore.read()[id];
  return e && e.day === new Date().toDateString() ? e : { total: 0, trips: 0 };
};

/** Rough minutes from the driver's start point to a pickup, for the offer card. */
export function offerMinutes(pickup) {
  const dLat = (pickup.lat - DRIVER_START.lat) * 111;
  const dLng = (pickup.lng - DRIVER_START.lng) * 109;
  const km = Math.sqrt(dLat * dLat + dLng * dLng) * 1.35;
  return Math.max(2, Math.round((km / 22) * 60));
}
