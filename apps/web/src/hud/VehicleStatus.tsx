import type { VehicleTelemetry } from "@waylit/vehicle";
import { formatPercent } from "@waylit/core";
import { batteryLabel, type VehicleLink } from "./telemetry-note";

interface VehicleStatusProps {
  /** Live telemetry, or undefined when none has arrived or it has gone stale. */
  readonly telemetry: VehicleTelemetry | undefined;
  /** How the vehicle is linked. The mock is the default. */
  readonly link?: VehicleLink;
}

/** At or under this the battery shows in amber. */
export const LOW_BATTERY_PERCENT = 20;

/**
 * Top left, the small line over the speed: where the numbers come from (the riding mode for a
 * linked scooter, `Mock data` for the mock, `Not linked` for a scooter that is chosen but not
 * connected), then a thin battery bar and the battery percent. Bare on the scene with the glyph
 * shadow, like the speed under it. The bar is cyan, and amber at or under 20 percent. With no
 * telemetry the bar is empty and the percent is dashes.
 */
export function VehicleStatus({ telemetry, link = "mock" }: VehicleStatusProps) {
  const percent = telemetry?.batteryPercent;
  const battery = formatPercent(percent);
  const low = percent !== undefined && percent <= LOW_BATTERY_PERCENT;
  const fill = percent === undefined ? 0 : Math.min(Math.max(percent, 0), 100);
  return (
    <section
      aria-label="Scooter"
      data-testid="vehicle-status"
      className="wl-hud-shadow wl-enter flex items-center gap-[0.7em] pt-[clamp(0.2rem,1dvh,0.45rem)] pl-[clamp(0.65rem,1.4vw,1.1rem)] text-hud-sm leading-none font-semibold whitespace-nowrap"
    >
      <span
        data-testid="vehicle-link"
        data-link={link}
        className="max-w-[10ch] truncate text-text-secondary"
      >
        {batteryLabel(link, telemetry)}
      </span>
      <span
        aria-hidden="true"
        data-testid="battery-bar"
        className="wl-hud-icon relative h-[0.7em] w-[2.6em] overflow-hidden rounded-[0.2em] bg-white/20"
      >
        <span
          className={`absolute inset-y-0 left-0 ${low ? "bg-caution" : "bg-cyan"}`}
          style={{ width: `${fill}%` }}
        />
      </span>
      <span
        data-testid="battery-value"
        aria-label={`Battery ${battery.value} percent`}
        className={`tabular-nums ${low ? "text-caution" : "text-text"}`}
      >
        {battery.value}
        {battery.unit}
      </span>
    </section>
  );
}
