import { readIntLE, readUintLE } from "./bytes";
import { READ_REGISTER_LIST, READ_REGISTERS, type RegisterKey } from "./registers";
import { G3_SCALES, decodeRegister } from "./telemetry";

/**
 * A record of the raw register values a MAX G3 sends, next to what Waylit makes of them, so the
 * unit guesses in `telemetry.ts` can be checked against the scooter's own display on the phone
 * itself (docs/VEHICLE.md, step 6). It only ever sees register keys and payload bytes, never the
 * device name, its address or the pairing secret, so the report it builds cannot hold them.
 */

/** How the decoder reads each register's number, and the scale it guesses. */
const GUESSES: Readonly<Record<RegisterKey, { readonly signed: boolean; readonly guess: string }>> =
  {
    speed: { signed: true, guess: `${G3_SCALES.speedKmhPerUnit} km/h per unit` },
    battery: { signed: false, guess: `${G3_SCALES.batteryPercentPerUnit} percent per unit` },
    totalMileage: { signed: false, guess: `${G3_SCALES.totalMileageMetresPerUnit} m per unit` },
    tripMileage: { signed: false, guess: `${G3_SCALES.tripMileageMetresPerUnit} m per unit` },
    range: { signed: false, guess: `${G3_SCALES.rangeMetresPerUnit} m per unit` },
    gearMode: { signed: false, guess: "mode number, meaning unknown" },
    temperature: { signed: true, guess: `${G3_SCALES.temperatureCelsiusPerUnit} C per unit` },
    errorCode: { signed: false, guess: "error code, 0 means none" },
    warningCode: { signed: false, guess: "warning code, 0 means none" },
  };

export interface RawReading {
  readonly key: RegisterKey;
  /** Name in the reverse engineering documentation. */
  readonly docName: string;
  /** Register number. */
  readonly index: number;
  /** The payload as hex, low byte first, with a space between bytes. */
  readonly bytesHex: string;
  /** The number the decoder reads from the payload, signed where the decoder treats it so. */
  readonly rawValue: number;
  /** The scale Waylit guesses for this register. */
  readonly guess: string;
  /** What Waylit shows for it, or undefined when the value was dropped as not believable. */
  readonly decoded: string | undefined;
  /** When it was last read, in milliseconds. */
  readonly at: number;
  /** How many times this register has been read since the log was cleared. */
  readonly count: number;
}

function hexBytes(payload: Uint8Array): string {
  return Array.from(payload, (byte) => byte.toString(16).padStart(2, "0")).join(" ");
}

function round(value: number, digits: number): string {
  return value.toFixed(digits).replace(/\.0+$/, "");
}

/** What the decoder makes of a register, as short plain text. */
function decodedText(key: RegisterKey, payload: Uint8Array): string | undefined {
  const value = decodeRegister(key, payload);
  if (value === undefined) return undefined;
  switch (key) {
    case "speed":
      return value.speedMps === undefined ? undefined : `${round(value.speedMps * 3.6, 1)} km/h`;
    case "battery":
      return value.batteryPercent === undefined ? undefined : `${value.batteryPercent} percent`;
    case "totalMileage":
      return value.odometerMetres === undefined
        ? undefined
        : `${round(value.odometerMetres / 1000, 2)} km`;
    case "tripMileage":
      return value.tripDistanceMetres === undefined
        ? undefined
        : `${round(value.tripDistanceMetres / 1000, 2)} km`;
    case "range":
      return value.rangeMetres === undefined
        ? undefined
        : `${round(value.rangeMetres / 1000, 2)} km`;
    case "gearMode":
      return value.ridingMode;
    case "temperature":
      return value.temperatureCelsius === undefined
        ? undefined
        : `${round(value.temperatureCelsius, 1)} C`;
    case "errorCode":
      return value.errorCodes?.length ? value.errorCodes.join(", ") : "none";
    case "warningCode":
      return value.warningCodes?.length ? value.warningCodes.join(", ") : "none";
  }
}

/** Describes one register read. */
export function describeRawRegister(
  key: RegisterKey,
  payload: Uint8Array,
  at: number,
  count = 1,
): RawReading {
  const register = READ_REGISTERS[key];
  const { signed, guess } = GUESSES[key];
  const size = Math.min(register.size, payload.length);
  const rawValue =
    size === 0 ? 0 : signed ? readIntLE(payload, 0, size) : readUintLE(payload, 0, size);
  return {
    key,
    docName: register.docName,
    index: register.index,
    bytesHex: hexBytes(payload),
    rawValue,
    guess,
    decoded: decodedText(key, payload),
    at,
    count,
  };
}

/** Keeps the latest read of each register, for the calibration panel and its report. */
export class CalibrationLog {
  private readonly latest = new Map<RegisterKey, RawReading>();
  private version = 0;

  record(key: RegisterKey, payload: Uint8Array, at: number): void {
    const count = (this.latest.get(key)?.count ?? 0) + 1;
    this.latest.set(key, describeRawRegister(key, payload.slice(), at, count));
    this.version++;
  }

  /** Changes every time something is recorded or cleared, so a view can tell when to redraw. */
  getVersion(): number {
    return this.version;
  }

  /** The latest read of each register that has answered, in the register list's order. */
  readings(): readonly RawReading[] {
    const out: RawReading[] = [];
    for (const register of READ_REGISTER_LIST) {
      const reading = this.latest.get(register.key);
      if (reading) out.push(reading);
    }
    return out;
  }

  clear(): void {
    if (this.latest.size === 0) return;
    this.latest.clear();
    this.version++;
  }
}

/**
 * The plain text report the rider copies and posts in an issue. It holds register names, bytes,
 * raw numbers and Waylit's guesses, with a blank for what the scooter's own display shows. There
 * is no device name, address, pairing secret or location in it.
 */
export function formatCalibrationReport(
  readings: readonly RawReading[],
  options: { readonly simulated: boolean; readonly date: string },
): string {
  const lines = [
    "Waylit MAX G3 calibration report",
    `Date: ${options.date}`,
    `Source: ${options.simulated ? "desk simulator (not a real scooter)" : "real scooter"}`,
    "Bytes are hex, low byte first. Scales are unverified guesses.",
    "Fill in what the scooter's own display shows, with the scooter stationary.",
    "",
  ];
  if (readings.length === 0) {
    lines.push("No readings yet. Connect to the scooter first.");
    return lines.join("\n");
  }
  for (const reading of readings) {
    const register = `0x${reading.index.toString(16).padStart(2, "0")}`;
    lines.push(
      `${reading.key} (${reading.docName}, ${register}): bytes ${reading.bytesHex}, raw ${reading.rawValue}, ` +
        `guess ${reading.guess}, Waylit reads ${reading.decoded ?? "nothing (dropped as not believable)"}. ` +
        "Display shows: ",
    );
  }
  return lines.join("\n");
}
