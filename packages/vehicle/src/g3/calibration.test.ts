import { describe, expect, it } from "vitest";
import { CalibrationLog, describeRawRegister, formatCalibrationReport } from "./calibration";

const bytes = (...values: number[]): Uint8Array => Uint8Array.from(values);

describe("describeRawRegister", () => {
  it("shows speed bytes low byte first, the raw number and the guessed km/h", () => {
    const reading = describeRawRegister("speed", bytes(0x5f, 0x00), 1000);
    expect(reading.bytesHex).toBe("5f 00");
    expect(reading.rawValue).toBe(95);
    expect(reading.decoded).toBe("9.5 km/h");
    expect(reading.guess).toBe("0.1 km/h per unit");
    expect(reading.docName).toBe("rSpeed");
    expect(reading.index).toBe(0x57);
  });

  it("reads speed and temperature as signed numbers", () => {
    expect(describeRawRegister("speed", bytes(0xff, 0xff), 0).rawValue).toBe(-1);
    const cold = describeRawRegister("temperature", bytes(0x9c, 0xff), 0);
    expect(cold.rawValue).toBe(-100);
    expect(cold.decoded).toBe("-10 C");
  });

  it("says nothing was read when the value is not believable, and still keeps the bytes", () => {
    const silly = describeRawRegister("speed", bytes(0x10, 0x27), 0);
    expect(silly.rawValue).toBe(10_000);
    expect(silly.decoded).toBeUndefined();
    expect(silly.bytesHex).toBe("10 27");
  });

  it("reads four byte mileage and shows kilometres", () => {
    const total = describeRawRegister("totalMileage", bytes(0x40, 0xe2, 0x01, 0x00), 0);
    expect(total.rawValue).toBe(123_456);
    expect(total.decoded).toBe("123.46 km");
  });

  it("shows codes as hex and zero as none", () => {
    expect(describeRawRegister("errorCode", bytes(0, 0), 0).decoded).toBe("none");
    expect(describeRawRegister("warningCode", bytes(0x0e, 0x00), 0).decoded).toBe("0x000e");
  });

  it("copes with a payload that is too short", () => {
    const short = describeRawRegister("battery", bytes(0x50), 0);
    expect(short.rawValue).toBe(0x50);
    expect(short.decoded).toBeUndefined();
  });
});

describe("CalibrationLog", () => {
  it("keeps the latest read of each register in the register list order and counts reads", () => {
    const log = new CalibrationLog();
    log.record("battery", bytes(80, 0), 1);
    log.record("speed", bytes(0, 0), 2);
    log.record("battery", bytes(79, 0), 3);
    const readings = log.readings();
    expect(readings.map((reading) => reading.key)).toEqual(["speed", "battery"]);
    expect(readings[1]?.rawValue).toBe(79);
    expect(readings[1]?.count).toBe(2);
    expect(readings[1]?.at).toBe(3);
  });

  it("copies the payload, so a reused buffer does not change what was logged", () => {
    const log = new CalibrationLog();
    const buffer = bytes(50, 0);
    log.record("battery", buffer, 1);
    buffer[0] = 99;
    expect(log.readings()[0]?.rawValue).toBe(50);
  });

  it("moves its version on every change and clears everything", () => {
    const log = new CalibrationLog();
    const start = log.getVersion();
    log.record("range", bytes(1, 0), 1);
    expect(log.getVersion()).toBeGreaterThan(start);
    const before = log.getVersion();
    log.clear();
    expect(log.getVersion()).toBeGreaterThan(before);
    expect(log.readings()).toEqual([]);
  });
});

describe("formatCalibrationReport", () => {
  it("lists every reading with a blank for the display and nothing about the device", () => {
    const log = new CalibrationLog();
    log.record("speed", bytes(0, 0), 1);
    log.record("battery", bytes(0x52, 0), 1);
    const report = formatCalibrationReport(log.readings(), {
      simulated: false,
      date: "2026-12-16",
    });
    expect(report).toContain("Waylit MAX G3 calibration report");
    expect(report).toContain("Source: real scooter");
    expect(report).toContain("speed (rSpeed, 0x57): bytes 00 00, raw 0");
    expect(report).toContain("battery (rBattery, 0x55): bytes 52 00, raw 82");
    expect(report).toContain("Waylit reads 82 percent");
    expect(report).toContain("Display shows: ");
    expect(report).not.toMatch(/NB|[0-9a-f]{2}(:[0-9a-f]{2}){5}/i);
  });

  it("marks the desk simulator and says when nothing has been read", () => {
    const report = formatCalibrationReport([], { simulated: true, date: "2026-12-16" });
    expect(report).toContain("desk simulator");
    expect(report).toContain("No readings yet");
  });
});
