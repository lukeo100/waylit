/**
 * Number formatting for the HUD, shared by every platform. Values are split into a number and
 * a unit so a screen can set the unit smaller than the number. Missing values come out as
 * "--". Metric is the default. A rider who picks mph gets miles per hour, miles and feet for speed
 * and distance. Temperature is always Celsius, so there is no unit choice for it.
 */

export interface FormattedValue {
  readonly value: string;
  readonly unit: string;
}

export const MISSING_VALUE = "--";

/** The rider's speed unit. `kmh` (the default) also means kilometres and metres for distance. */
export type SpeedUnit = "kmh" | "mph";

export const DEFAULT_SPEED_UNIT: SpeedUnit = "kmh";

const METRES_PER_MILE = 1609.344;
const FEET_PER_METRE = 3.280_84;
const MPH_PER_MPS = 3600 / METRES_PER_MILE;

/** True for a value that names a speed unit, for reading stored settings. */
export function isSpeedUnit(value: unknown): value is SpeedUnit {
  return value === "kmh" || value === "mph";
}

/** The speed unit as the HUD writes it. */
export function speedUnitLabel(unit: SpeedUnit): string {
  return unit === "mph" ? "mph" : "km/h";
}

/** The speed unit in full words, for screen readers. */
export function speedUnitWords(unit: SpeedUnit): string {
  return unit === "mph" ? "miles per hour" : "kilometres per hour";
}

/** A speed in metres per second, in the rider's unit, unrounded. */
export function speedIn(mps: number, unit: SpeedUnit): number {
  return unit === "mph" ? mps * MPH_PER_MPS : mps * 3.6;
}

/** Speed as a whole number in the rider's unit. Input is metres per second. */
export function formatSpeed(mps: number | undefined, unit: SpeedUnit = "kmh"): FormattedValue {
  const label = speedUnitLabel(unit);
  if (mps === undefined || !Number.isFinite(mps)) return { value: MISSING_VALUE, unit: label };
  return { value: String(Math.round(speedIn(Math.max(mps, 0), unit))), unit: label };
}

/** Speed in whole kilometres per hour. Input is metres per second. */
export function formatSpeedKmh(mps: number | undefined): FormattedValue {
  return formatSpeed(mps, "kmh");
}

/**
 * Distance for a countdown or a remaining figure. Short distances are rounded so the digits do
 * not flicker: to 5 m under 20 m, to 10 m under 1 km. Longer ones use one decimal place in
 * kilometres up to 10 km, then whole kilometres.
 */
export function formatDistance(
  metres: number | undefined,
  unit: SpeedUnit = "kmh",
): FormattedValue {
  if (unit === "mph") return formatDistanceImperial(metres);
  if (metres === undefined || !Number.isFinite(metres)) return { value: MISSING_VALUE, unit: "m" };
  const m = Math.max(metres, 0);
  if (m < 20) return { value: String(Math.round(m / 5) * 5), unit: "m" };
  if (m < 995) return { value: String(Math.round(m / 10) * 10), unit: "m" };
  const km = m / 1000;
  return { value: km < 9.95 ? km.toFixed(1) : String(Math.round(km)), unit: "km" };
}

/**
 * The imperial version of `formatDistance`: feet under a tenth of a mile (to 10 ft under 100 ft,
 * then to 50 ft), then miles with one decimal place up to 10 mi, then whole miles.
 */
function formatDistanceImperial(metres: number | undefined): FormattedValue {
  if (metres === undefined || !Number.isFinite(metres)) return { value: MISSING_VALUE, unit: "ft" };
  const m = Math.max(metres, 0);
  const feet = m * FEET_PER_METRE;
  if (feet < 95) return { value: String(Math.round(feet / 10) * 10), unit: "ft" };
  if (feet < 525) return { value: String(Math.round(feet / 50) * 50), unit: "ft" };
  const miles = m / METRES_PER_MILE;
  return { value: miles < 9.95 ? miles.toFixed(1) : String(Math.round(miles)), unit: "mi" };
}

/** Distance for a trip counter: two decimals up to 10, then one, in kilometres or miles. */
export function formatTripDistance(
  metres: number | undefined,
  unit: SpeedUnit = "kmh",
): FormattedValue {
  const label = unit === "mph" ? "mi" : "km";
  if (metres === undefined || !Number.isFinite(metres))
    return { value: MISSING_VALUE, unit: label };
  const n = Math.max(metres, 0) / (unit === "mph" ? METRES_PER_MILE : 1000);
  return { value: n < 10 ? n.toFixed(2) : n.toFixed(1), unit: label };
}

/** A length of time such as "45 s", "12 min" or "1 h 05 min". Under a minute shows seconds. */
export function formatDuration(seconds: number | undefined): string {
  if (seconds === undefined || !Number.isFinite(seconds)) return MISSING_VALUE;
  const total = Math.max(Math.round(seconds), 0);
  if (total < 60) return `${total} s`;
  const minutes = Math.round(total / 60);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return `${hours} h ${String(minutes % 60).padStart(2, "0")} min`;
}

/** A running trip time such as "04:09" or "1:02:09". */
export function formatStopwatch(seconds: number | undefined): string {
  if (seconds === undefined || !Number.isFinite(seconds)) return MISSING_VALUE;
  const total = Math.max(Math.floor(seconds), 0);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** A battery or similar percentage, as a whole number. */
export function formatPercent(percent: number | undefined): FormattedValue {
  if (percent === undefined || !Number.isFinite(percent)) {
    return { value: MISSING_VALUE, unit: "%" };
  }
  return { value: String(Math.round(Math.min(Math.max(percent, 0), 100))), unit: "%" };
}

/** Range in whole kilometres or miles. Input is metres. */
export function formatRange(metres: number | undefined, unit: SpeedUnit = "kmh"): FormattedValue {
  const label = unit === "mph" ? "mi" : "km";
  if (metres === undefined || !Number.isFinite(metres))
    return { value: MISSING_VALUE, unit: label };
  const n = Math.max(metres, 0) / (unit === "mph" ? METRES_PER_MILE : 1000);
  return { value: String(Math.round(n)), unit: label };
}

/** Average speed over a distance and a time, in kilometres per hour. Zero if no time passed. */
export function averageSpeedKmh(distanceMetres: number, durationSeconds: number): number {
  if (!(durationSeconds > 0) || !Number.isFinite(distanceMetres)) return 0;
  return (Math.max(distanceMetres, 0) / durationSeconds) * 3.6;
}
