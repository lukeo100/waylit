import type { TripReading, VehicleTelemetry } from "@waylit/vehicle";

/**
 * The amber note under the speed, or undefined when there is nothing to say. While riding it says
 * when the scooter has stopped sending data (and whether trip distance now comes from GPS). When
 * data is arriving it passes on any error or warning code the scooter reports, error first. The
 * codes are shown as the scooter sends them, because their meaning is not documented.
 */
export function telemetryNote(
  telemetry: VehicleTelemetry | undefined,
  trip: TripReading,
  riding: boolean,
): string | undefined {
  if (!riding) return undefined;
  if (telemetry === undefined) {
    const gpsTrip = trip.distanceSource === "gps" && trip.distanceFallbackReason !== undefined;
    return `No scooter data. ${gpsTrip ? "Trip distance from GPS." : "Using GPS."}`;
  }
  const errors = telemetry.errorCodes ?? [];
  if (errors.length > 0) return `Scooter error ${errors.join(", ")}. Check the scooter.`;
  const warnings = telemetry.warningCodes ?? [];
  if (warnings.length > 0) return `Scooter warning ${warnings.join(", ")}.`;
  return undefined;
}

/** How the vehicle is linked, for the small label under the battery in the dock. */
export type VehicleLink = "mock" | "linked" | "not-linked";

/**
 * The quiet label under the battery: the riding mode when a real or simulated scooter is
 * linked, "Mock data" for the mock (so nobody mistakes its numbers for a real scooter's), and
 * "Not linked" when a scooter is chosen but not connected.
 */
export function batteryLabel(link: VehicleLink, telemetry: VehicleTelemetry | undefined): string {
  if (link === "mock") return "Mock data";
  if (link === "not-linked") return "Not linked";
  return telemetry?.ridingMode ?? "Scooter";
}
