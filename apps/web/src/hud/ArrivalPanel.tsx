"use client";

import { useState } from "react";
import {
  DEFAULT_SPEED_UNIT,
  formatDistance,
  formatDuration,
  type NavigationProgress,
  type SpeedUnit,
} from "@waylit/core";
import { HOLD_TO_END_MS } from "@/ride/guard";
import { LOW_ARRIVAL_PERCENT, routeDone } from "./arrival";
import { HoldButton } from "./HoldButton";
import { formatClockTime } from "./time";

interface ArrivalPanelProps {
  readonly progress: NavigationProgress;
  readonly riding: boolean;
  readonly guarded: boolean;
  readonly onEndTrip: () => void;
  /** Where the route ends, as the rider would name it. */
  readonly destination?: string | undefined;
  /** About how much battery is left at the end of the route, in percent, when it can be told. */
  readonly batteryAtArrival?: number | undefined;
  /**
   * The overridden time, only while the dev time override is on. The arrival time is then the
   * overridden time plus the time left, so it agrees with the clock the rider is shown.
   */
  readonly simulatedNowMs?: number | undefined;
  /** A free ride has no route, so there is no arrival: it says so and keeps End trip. */
  readonly freeRide?: boolean | undefined;
  readonly unit?: SpeedUnit;
}

/**
 * The right end of the dock: when the rider gets there and how to stop.
 *
 *   first row    the arrival time, then the time and distance left
 *   second row   where the route ends, a thin cyan bar of how much of the route is done, and about
 *                how much battery is left at the end (amber under 10 percent)
 *   End trip     under a hairline across the block, as in the reference layout. On a short
 *                screen (a phone in landscape) it moves beside the two rows, behind a vertical
 *                hairline, so the dock stays about as tall as before and the scene keeps its room.
 *
 * End trip is the only red on the screen: a dark red fill, a muted red outline and soft red
 * text. Above the guard speed it needs a hold, and its caption says so.
 */
export function ArrivalPanel({
  progress,
  riding,
  guarded,
  onEndTrip,
  destination,
  batteryAtArrival,
  simulatedNowMs,
  freeRide = false,
  unit = DEFAULT_SPEED_UNIT,
}: ArrivalPanelProps) {
  const [holding, setHolding] = useState(false);
  const endHolding = guarded && holding;
  const endLabel = endHolding ? "Keep holding" : guarded ? "Hold to end" : "End trip";
  const remaining = formatDistance(progress.remainingDistanceMetres, unit);
  const arrivalMs =
    simulatedNowMs !== undefined && progress.remainingDurationSeconds !== undefined
      ? simulatedNowMs + progress.remainingDurationSeconds * 1000
      : progress.etaTimestamp;
  const arrival = riding && arrivalMs !== undefined ? formatClockTime(arrivalMs) : "--:--";
  const done = routeDone(progress.distanceAlongMetres, progress.remainingDistanceMetres);
  const lowAtArrival = batteryAtArrival !== undefined && batteryAtArrival < LOW_ARRIVAL_PERCENT;

  return (
    <section
      aria-label="Arrival"
      data-testid="arrival-panel"
      className="flex min-w-[clamp(9.5rem,22vw,14rem)] flex-col justify-between gap-[clamp(0.25rem,1.1dvh,0.5rem)] px-[clamp(0.6rem,1.4vw,1.25rem)] py-[clamp(0.3rem,1.4dvh,0.7rem)] short:flex-row short:items-center short:gap-[clamp(0.5rem,1.2vw,1rem)]"
    >
      <div className="flex min-w-0 flex-col gap-[clamp(0.25rem,1.1dvh,0.5rem)]">
        {freeRide ? (
          <div className="flex flex-col gap-[clamp(0.2rem,0.9dvh,0.4rem)]">
            <p
              data-testid="arrival-free-ride"
              className="text-hud-dock leading-none font-semibold text-text"
            >
              Free ride
            </p>
            <p className="text-hud-sm leading-none text-text-secondary">No route, so no arrival</p>
          </div>
        ) : (
          <>
            <div className="flex items-baseline justify-between gap-[0.8em] whitespace-nowrap tabular-nums">
              <p
                data-testid="stat-eta"
                className="text-hud-dock leading-none font-semibold text-text"
              >
                <span className="sr-only">Arrive </span>
                {arrival}
              </p>
              <p data-testid="stat-remaining" className="text-hud-md leading-none text-text">
                {formatDuration(progress.remainingDurationSeconds)}
                <span aria-hidden="true" className="px-[0.35em] text-text-muted">
                  &middot;
                </span>
                <span className="sr-only">, </span>
                {remaining.value}{" "}
                <span className="text-hud-sm text-text-secondary">{remaining.unit}</span>
              </p>
            </div>
            <div className="flex items-center gap-[0.6em] text-hud-sm leading-none whitespace-nowrap">
              <p
                data-testid="arrival-destination"
                className="max-w-[12ch] min-w-0 truncate text-text-secondary"
              >
                {destination ?? "Destination"}
              </p>
              <span
                role="progressbar"
                aria-label="Route done"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(done * 100)}
                data-testid="route-progress"
                className="relative h-[0.25em] min-w-[2.5em] flex-1 overflow-hidden rounded-full bg-white/15"
              >
                <span
                  className="absolute inset-y-0 left-0 rounded-full bg-cyan"
                  style={{ width: `${(done * 100).toFixed(1)}%` }}
                />
              </span>
              <p
                data-testid="battery-at-arrival"
                title="About this much battery at the end of the route"
                className={`tabular-nums ${lowAtArrival ? "text-caution" : "text-text-secondary"}`}
              >
                <span className="sr-only">About </span>
                {batteryAtArrival !== undefined ? `${batteryAtArrival}%` : "--%"}
                <span className="sr-only"> battery at arrival</span>
              </p>
            </div>
          </>
        )}
      </div>
      <div className="border-t border-glass-border pt-[clamp(0.2rem,0.9dvh,0.4rem)] short:border-t-0 short:border-l short:pt-0 short:pl-[clamp(0.5rem,1.2vw,1rem)]">
        <HoldButton
          label="End trip"
          guarded={guarded}
          holdMs={HOLD_TO_END_MS}
          feedback="fill"
          onHoldChange={setHolding}
          onActivate={onEndTrip}
          className={`min-h-11 w-full min-w-[clamp(5.25rem,12.5vw,8rem)] rounded-md border border-danger-border bg-danger-fill px-[clamp(0.4rem,1vw,1rem)] text-hud-md leading-tight font-semibold whitespace-nowrap text-danger transition-colors duration-200 ease-out data-[holding=true]:border-danger data-[holding=true]:bg-danger/25 ${riding ? "" : "pointer-events-none opacity-40"}`}
          data-testid="end-trip"
        >
          {endLabel}
        </HoldButton>
      </div>
    </section>
  );
}
