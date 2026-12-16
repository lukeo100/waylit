import type { ReactNode } from "react";
import {
  DEFAULT_SPEED_UNIT,
  averageSpeedKmh,
  formatRange,
  formatStopwatch,
  formatTripDistance,
  speedIn,
  speedUnitLabel,
  type SpeedUnit,
} from "@waylit/core";
import type { TripReading, VehicleTelemetry } from "@waylit/vehicle";

interface VehiclePanelProps {
  /** Live telemetry, or undefined when none has arrived or it has gone stale. */
  readonly telemetry: VehicleTelemetry | undefined;
  readonly trip: TripReading;
  /** The rider's speed unit: distances and the average speed follow it. */
  readonly unit?: SpeedUnit;
}

/**
 * The middle of the dock: two short columns of figures, each with a quiet heading.
 *
 *   This trip   distance, then the trip time and average speed
 *   Scooter     range left, then the odometer and the temperature the scooter reports, in Celsius
 *
 * Two lines under each heading keep the dock about as tall as before, so the scene keeps its room.
 *
 * Speed and battery are not repeated here: the speed is the big number top left and the
 * battery is the bar over it. When the scooter stops sending data its figures show dashes and
 * the trip counters carry on from GPS (the note for that is under the speed). A scooter figure
 * the vehicle never reports (the odometer or temperature on some scooters) is left out rather
 * than shown as dashes.
 */
export function VehiclePanel({ telemetry, trip, unit = DEFAULT_SPEED_UNIT }: VehiclePanelProps) {
  const distance = formatTripDistance(trip.distanceMetres, unit);
  const average = Math.round(
    speedIn(averageSpeedKmh(trip.distanceMetres, trip.durationSeconds) / 3.6, unit),
  );
  const range = formatRange(telemetry?.rangeMetres, unit);
  const odometer =
    telemetry?.odometerMetres !== undefined
      ? formatRange(telemetry.odometerMetres, unit)
      : undefined;
  const temperature = telemetry?.temperatureCelsius ?? Number.NaN;
  const hasTemperature = Number.isFinite(temperature);
  return (
    <section
      aria-label="Trip and scooter"
      data-testid="vehicle-panel"
      className="flex min-w-0 items-center gap-[clamp(0.8rem,2.2vw,2rem)] px-[clamp(0.6rem,1.4vw,1.25rem)] py-[clamp(0.3rem,1.4dvh,0.7rem)]"
    >
      <Column title="This trip" testId="trip-column">
        <Line>
          <span data-testid="trip-distance">
            {distance.value} <Unit>{distance.unit}</Unit>
          </span>
        </Line>
        <Line>
          <span data-testid="trip-duration">{formatStopwatch(trip.durationSeconds)}</span>
          <Dot />
          <span data-testid="trip-average">
            {trip.durationSeconds > 0 ? average : "--"} <Unit>{speedUnitLabel(unit)} avg</Unit>
          </span>
        </Line>
      </Column>
      <Column title="Scooter" testId="scooter-column">
        <Line>
          <span data-testid="range-value">
            {range.value} <Unit>{range.unit} range</Unit>
          </span>
        </Line>
        {odometer || hasTemperature ? (
          <Line>
            {odometer ? (
              <span data-testid="odometer-value">
                {odometer.value} <Unit>{odometer.unit} total</Unit>
              </span>
            ) : null}
            {odometer && hasTemperature ? <Dot /> : null}
            {hasTemperature ? (
              <span data-testid="temperature-value">
                {Math.round(temperature)}
                <Unit>&deg;C</Unit>
              </span>
            ) : null}
          </Line>
        ) : null}
      </Column>
    </section>
  );
}

function Column({
  title,
  testId,
  children,
}: {
  readonly title: string;
  readonly testId: string;
  readonly children: ReactNode;
}) {
  return (
    <div data-testid={testId} className="flex min-w-0 flex-col gap-[clamp(0.2rem,0.9dvh,0.4rem)]">
      <p className="text-hud-sm leading-none font-semibold text-text-secondary">{title}</p>
      {children}
    </div>
  );
}

function Line({ children }: { readonly children: ReactNode }) {
  return (
    <p className="text-hud-md leading-none whitespace-nowrap text-text tabular-nums">{children}</p>
  );
}

function Dot() {
  return (
    <span aria-hidden="true" className="px-[0.35em] text-text-muted">
      &middot;
    </span>
  );
}

function Unit({ children }: { readonly children: ReactNode }) {
  return <span className="text-hud-sm text-text-secondary">{children}</span>;
}
