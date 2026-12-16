/**
 * Small sums for the arrival block in the dock. Pure, so they run in tests with no browser.
 */

/**
 * The battery the rider should have left at the end of the route, in percent, or undefined when
 * the scooter gives no battery or range. It assumes the battery runs down in step with the range
 * the scooter reports, which is only an estimate, so the HUD calls it "about".
 */
export function batteryAtArrival(
  batteryPercent: number | undefined,
  rangeMetres: number | undefined,
  remainingMetres: number | undefined,
): number | undefined {
  if (batteryPercent === undefined || !Number.isFinite(batteryPercent)) return undefined;
  if (rangeMetres === undefined || !Number.isFinite(rangeMetres) || rangeMetres <= 0) {
    return undefined;
  }
  if (remainingMetres === undefined || !Number.isFinite(remainingMetres)) return undefined;
  const battery = Math.min(Math.max(batteryPercent, 0), 100);
  const used = Math.max(remainingMetres, 0) / rangeMetres;
  return Math.round(Math.max(battery * (1 - used), 0));
}

/** How much of the route is done, from 0 to 1. */
export function routeDone(alongMetres: number, remainingMetres: number): number {
  const total = Math.max(alongMetres, 0) + Math.max(remainingMetres, 0);
  if (!(total > 0)) return 0;
  return Math.min(Math.max(alongMetres / total, 0), 1);
}

/** Under this the battery at arrival shows in amber. */
export const LOW_ARRIVAL_PERCENT = 10;
