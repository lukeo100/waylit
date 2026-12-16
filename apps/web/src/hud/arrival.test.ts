import { describe, expect, it } from "vitest";
import { LOW_ARRIVAL_PERCENT, batteryAtArrival, routeDone } from "./arrival";

describe("battery at arrival", () => {
  it("takes the share of the range the rest of the route uses off the battery", () => {
    // 80 percent and 32 km of range: 8 km to go uses a quarter, so about 60 percent is left.
    expect(batteryAtArrival(80, 32_000, 8_000)).toBe(60);
    expect(batteryAtArrival(80, 32_000, 0)).toBe(80);
  });

  it("never goes below zero, and clamps a battery outside 0 to 100", () => {
    expect(batteryAtArrival(20, 5_000, 9_000)).toBe(0);
    expect(batteryAtArrival(140, 10_000, 0)).toBe(100);
    expect(batteryAtArrival(50, 10_000, -500)).toBe(50);
  });

  it("gives nothing when the scooter gives no battery or range", () => {
    expect(batteryAtArrival(undefined, 10_000, 1_000)).toBeUndefined();
    expect(batteryAtArrival(50, undefined, 1_000)).toBeUndefined();
    expect(batteryAtArrival(50, 0, 1_000)).toBeUndefined();
    expect(batteryAtArrival(50, 10_000, undefined)).toBeUndefined();
    expect(batteryAtArrival(Number.NaN, 10_000, 1_000)).toBeUndefined();
  });

  it("warns under 10 percent", () => {
    expect(LOW_ARRIVAL_PERCENT).toBe(10);
  });
});

describe("route done", () => {
  it("is the share of the route behind the rider", () => {
    expect(routeDone(0, 4_000)).toBe(0);
    expect(routeDone(1_000, 3_000)).toBe(0.25);
    expect(routeDone(4_000, 0)).toBe(1);
  });

  it("is zero for an empty route and clamps odd input", () => {
    expect(routeDone(0, 0)).toBe(0);
    expect(routeDone(-10, 100)).toBe(0);
  });
});
