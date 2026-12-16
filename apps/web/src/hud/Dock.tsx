import type { ReactNode } from "react";

interface DockProps {
  /** Left half: the media player. */
  readonly media: ReactNode;
  /** Middle: the trip and scooter figures. */
  readonly vehicle: ReactNode;
  /** Right end: the arrival and End trip. */
  readonly arrival?: ReactNode;
}

/**
 * The one joined glass dock along the bottom: media player on the left, the trip and scooter
 * figures in the middle and the arrival with End trip at the right end, split by hairline
 * dividers. It is sized to its content and centred by the page,
 * never wider than 80 percent of the screen (or 42rem on small phones, where the content needs
 * it), so it floats with a margin on both sides. It has rounded corners, and is flat and
 * translucent (no blur). Its fill covers only the dock itself, never a band across the screen.
 * Nothing else sits in the bottom corners.
 */
export function Dock({ media, vehicle, arrival }: DockProps) {
  return (
    <div
      data-testid="dock"
      className={`wl-glass wl-enter wl-enter-late relative grid min-h-[clamp(3.5rem,15dvh,5rem)] w-fit max-w-[min(100%,max(80vw,42rem))] min-w-0 overflow-hidden ${
        arrival
          ? "grid-cols-[minmax(0,auto)_1px_auto_1px_auto]"
          : "grid-cols-[minmax(0,auto)_1px_auto]"
      }`}
    >
      {media}
      <Divider />
      {vehicle}
      {arrival ? (
        <>
          <Divider />
          {arrival}
        </>
      ) : null}
    </div>
  );
}

function Divider() {
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      data-testid="dock-divider"
      className="my-[clamp(0.55rem,2.6dvh,1rem)] bg-glass-border"
    />
  );
}
