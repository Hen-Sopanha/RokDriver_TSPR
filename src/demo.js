import { useEffect } from 'react';
import {
  acceptTrip,
  driverArrived,
  addPhoto,
  setScooterIn,
  startDriving,
  arriveDropoff,
  sendAfter,
  setScooterOut,
  completeTrip,
  SIDES,
} from './trips';

export const BOT_DRIVER = { id: 'bot-driver', name: 'Sok Dara' };

/**
 * A scripted driver, so one person can play the whole trip alone.
 * It runs in the customer's tab and only acts on trips flagged demoDriver.
 */
export function useDemoBot(trip) {
  const status = trip && trip.status;
  const enabled = !!(trip && trip.demoDriver);
  const id = trip && trip.id;
  const approachStart = trip && trip.approach && trip.approach.start;
  const driveStart = trip && trip.drive && trip.drive.start;
  const nBefore = trip && trip.photosBefore ? trip.photosBefore.length : 0;
  const nAfter = trip && trip.photosAfter ? trip.photosAfter.length : 0;

  useEffect(() => {
    if (!enabled) return undefined;
    const timers = [];
    const at = (ms, fn) => timers.push(setTimeout(fn, ms));

    if (status === 'searching') {
      at(2500, () => acceptTrip(BOT_DRIVER, { demo: true }));
    } else if (status === 'accepted') {
      const left = Math.max(0, approachStart + trip.approach.dur - Date.now());
      at(left + 600, driverArrived);
    } else if (status === 'photos_before') {
      if (nBefore < 4) at(1100, () => addPhoto('before', SIDES[nBefore], null));
    } else if (status === 'approved_before') {
      at(1500, () => setScooterIn(true));
      at(2800, startDriving);
    } else if (status === 'driving') {
      const left = Math.max(0, driveStart + trip.drive.dur - Date.now());
      at(left + 600, arriveDropoff);
    } else if (status === 'photos_after') {
      if (nAfter < 4) at(1100, () => addPhoto('after', SIDES[nAfter], null));
      else at(1400, sendAfter);
    } else if (status === 'approved_after') {
      at(1500, () => setScooterOut(true));
      at(2800, completeTrip);
    }
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, status, enabled, approachStart, driveStart, nBefore, nAfter]);
}
