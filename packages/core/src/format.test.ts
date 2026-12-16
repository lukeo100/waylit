import { describe, expect, it } from "vitest";
import {
  DEFAULT_SPEED_UNIT,
  averageSpeedKmh,
  formatDistance,
  formatSpeed,
  isSpeedUnit,
  speedIn,
  speedUnitLabel,
  speedUnitWords,
  formatDuration,
  formatPercent,
  formatRange,
  formatSpeedKmh,
  formatStopwatch,
  formatTripDistance,
} from "./format";

describe("HUD formatting", () => {
  it("shows speed in whole km/h and dashes when unknown", () => {
    expect(formatSpeedKmh(6.4)).toEqual({ value: "23", unit: "km/h" });
    expect(formatSpeedKmh(0)).toEqual({ value: "0", unit: "km/h" });
    expect(formatSpeedKmh(undefined).value).toBe("--");
    expect(formatSpeedKmh(Number.NaN).value).toBe("--");
  });

  it("rounds short distances so digits stay calm", () => {
    expect(formatDistance(3)).toEqual({ value: "5", unit: "m" });
    expect(formatDistance(47)).toEqual({ value: "50", unit: "m" });
    expect(formatDistance(642)).toEqual({ value: "640", unit: "m" });
    expect(formatDistance(994)).toEqual({ value: "990", unit: "m" });
  });

  it("switches to kilometres from about one kilometre", () => {
    expect(formatDistance(995)).toEqual({ value: "1.0", unit: "km" });
    expect(formatDistance(1234)).toEqual({ value: "1.2", unit: "km" });
    expect(formatDistance(4180)).toEqual({ value: "4.2", unit: "km" });
    expect(formatDistance(12_400)).toEqual({ value: "12", unit: "km" });
    expect(formatDistance(undefined).value).toBe("--");
  });

  it("formats trip distance with two decimals", () => {
    expect(formatTripDistance(0)).toEqual({ value: "0.00", unit: "km" });
    expect(formatTripDistance(1236)).toEqual({ value: "1.24", unit: "km" });
    expect(formatTripDistance(15_240)).toEqual({ value: "15.2", unit: "km" });
  });

  it("formats durations", () => {
    expect(formatDuration(0)).toBe("0 s");
    expect(formatDuration(42)).toBe("42 s");
    expect(formatDuration(60)).toBe("1 min");
    expect(formatDuration(725)).toBe("12 min");
    expect(formatDuration(3900)).toBe("1 h 05 min");
    expect(formatDuration(undefined)).toBe("--");
  });

  it("formats a running trip time", () => {
    expect(formatStopwatch(0)).toBe("00:00");
    expect(formatStopwatch(249.9)).toBe("04:09");
    expect(formatStopwatch(3729)).toBe("1:02:09");
  });

  it("formats battery and range", () => {
    expect(formatPercent(77.6)).toEqual({ value: "78", unit: "%" });
    expect(formatPercent(120).value).toBe("100");
    expect(formatPercent(undefined).value).toBe("--");
    expect(formatRange(41_700)).toEqual({ value: "42", unit: "km" });
  });

  it("works out average speed and survives zero time", () => {
    expect(averageSpeedKmh(5000, 900)).toBeCloseTo(20, 6);
    expect(averageSpeedKmh(5000, 0)).toBe(0);
  });
});

describe("speed units", () => {
  it("defaults to km/h and metres, and mph swaps speed and distance only", () => {
    expect(formatSpeed(6.4)).toEqual({ value: "23", unit: "km/h" });
    expect(formatSpeed(6.4, "kmh")).toEqual({ value: "23", unit: "km/h" });
    // 6.4 m/s is 14.3 mph.
    expect(formatSpeed(6.4, "mph")).toEqual({ value: "14", unit: "mph" });
    expect(formatSpeed(undefined, "mph")).toEqual({ value: "--", unit: "mph" });
    expect(formatSpeed(-1, "mph").value).toBe("0");
    expect(speedIn(10, "kmh")).toBeCloseTo(36);
    expect(speedIn(10, "mph")).toBeCloseTo(22.369, 2);
  });

  it("names the units for the HUD and for screen readers", () => {
    expect(speedUnitLabel("kmh")).toBe("km/h");
    expect(speedUnitLabel("mph")).toBe("mph");
    expect(speedUnitWords("kmh")).toBe("kilometres per hour");
    expect(speedUnitWords("mph")).toBe("miles per hour");
    expect(DEFAULT_SPEED_UNIT).toBe("kmh");
    expect(isSpeedUnit("mph")).toBe(true);
    expect(isSpeedUnit("kmh")).toBe(true);
    expect(isSpeedUnit("km/h")).toBe(false);
    expect(isSpeedUnit(undefined)).toBe(false);
  });

  it("counts down in feet under a tenth of a mile, then in miles", () => {
    expect(formatDistance(0, "mph")).toEqual({ value: "0", unit: "ft" });
    // 20 m is 65.6 ft, to the nearest 10.
    expect(formatDistance(20, "mph")).toEqual({ value: "70", unit: "ft" });
    // 100 m is 328 ft, to the nearest 50.
    expect(formatDistance(100, "mph")).toEqual({ value: "350", unit: "ft" });
    // 161 m is just over a tenth of a mile.
    expect(formatDistance(161, "mph")).toEqual({ value: "0.1", unit: "mi" });
    expect(formatDistance(1609.344 * 4.9, "mph")).toEqual({ value: "4.9", unit: "mi" });
    expect(formatDistance(1609.344 * 22, "mph")).toEqual({ value: "22", unit: "mi" });
    expect(formatDistance(undefined, "mph")).toEqual({ value: "--", unit: "ft" });
    // The metric default is unchanged.
    expect(formatDistance(100)).toEqual({ value: "100", unit: "m" });
  });

  it("gives trip distance and range in miles when asked", () => {
    expect(formatTripDistance(1609.344, "mph")).toEqual({ value: "1.00", unit: "mi" });
    expect(formatTripDistance(1609.344 * 12.34, "mph")).toEqual({ value: "12.3", unit: "mi" });
    expect(formatTripDistance(undefined, "mph")).toEqual({ value: "--", unit: "mi" });
    expect(formatRange(40_000, "mph")).toEqual({ value: "25", unit: "mi" });
    expect(formatRange(40_000)).toEqual({ value: "40", unit: "km" });
    expect(formatRange(undefined, "mph")).toEqual({ value: "--", unit: "mi" });
  });
});
