"use client";

import { useEffect, useId, useState } from "react";
import type { RawReading } from "@waylit/vehicle";
import type { CalibrationView } from "@/vehicle/vehicle-controller";
import { CALIBRATION_TEXT as TEXT, reportDate } from "@/vehicle/vehicle-settings";

const TARGET = "min-h-11 min-w-11";
/** How often the open panel redraws. Registers arrive faster than anyone can read them. */
const REDRAW_MS = 500;

type CopyState = "idle" | "copied" | "failed";

interface CalibrationPanelProps {
  readonly calibration: CalibrationView;
  /** Opens the panel straight away, for tests and screenshots. */
  readonly initiallyOpen?: boolean;
}

/**
 * Raw register readings for checking the MAX G3 scales on the phone itself, without a computer.
 * Shown inside the Vehicle section only while dev controls are on. It is closed until tapped,
 * reads only from the controller's log, and the copied report never holds the device name, its
 * address or the pairing secret.
 */
export function CalibrationPanel({ calibration, initiallyOpen = false }: CalibrationPanelProps) {
  const panelId = useId();
  const [open, setOpen] = useState(initiallyOpen);
  const [readings, setReadings] = useState<readonly RawReading[]>(() => calibration.readings());
  const [copy, setCopy] = useState<CopyState>("idle");
  const [fallbackText, setFallbackText] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!open) return undefined;
    let seen = -1;
    const redraw = (): void => {
      const version = calibration.getVersion();
      if (version === seen) return;
      seen = version;
      setReadings(calibration.readings());
    };
    redraw();
    const timer = window.setInterval(redraw, REDRAW_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [calibration, open]);

  const copyReport = (): void => {
    const text = calibration.report(reportDate(new Date()));
    const done = (state: CopyState): void => {
      setCopy(state);
      setFallbackText(state === "failed" ? text : undefined);
    };
    try {
      const clipboard = navigator.clipboard as Clipboard | undefined;
      if (!clipboard) {
        done("failed");
        return;
      }
      clipboard.writeText(text).then(
        () => {
          done("copied");
        },
        () => {
          done("failed");
        },
      );
    } catch {
      done("failed");
    }
  };

  return (
    <div data-testid="vehicle-calibration" className="flex flex-col gap-2">
      <button
        type="button"
        data-testid="calibration-toggle"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          setOpen((was) => !was);
        }}
        className={`${TARGET} self-start touch-manipulation rounded-md border border-glass-border bg-white/5 px-3 text-hud-sm font-medium text-text-secondary transition-colors duration-200 ease-out hover:border-cyan/60`}
      >
        {open ? TEXT.hide : TEXT.show}
      </button>

      {open ? (
        <div id={panelId} className="flex flex-col gap-2">
          <p className="text-hud-sm leading-snug text-text-muted">{TEXT.intro}</p>
          {readings.length === 0 ? (
            <p data-testid="calibration-empty" className="text-hud-sm leading-snug text-text-muted">
              {TEXT.empty}
            </p>
          ) : (
            <table
              data-testid="calibration-table"
              className="w-full border-collapse text-left text-hud-sm leading-snug"
            >
              <thead className="text-text-muted">
                <tr>
                  <th scope="col" className="py-1 pr-2 font-medium">
                    {TEXT.columns.register}
                  </th>
                  <th scope="col" className="py-1 pr-2 font-medium">
                    {TEXT.columns.bytes}
                  </th>
                  <th scope="col" className="py-1 pr-2 text-right font-medium">
                    {TEXT.columns.raw}
                  </th>
                  <th scope="col" className="py-1 font-medium">
                    {TEXT.columns.reads}
                  </th>
                </tr>
              </thead>
              <tbody>
                {readings.map((reading) => (
                  <tr
                    key={reading.key}
                    data-testid={`calibration-row-${reading.key}`}
                    className="border-t border-glass-border align-top"
                  >
                    <th scope="row" className="py-1 pr-2 font-medium text-text-secondary">
                      {reading.key}
                      <span className="block text-text-muted">{reading.guess}</span>
                    </th>
                    <td className="py-1 pr-2 whitespace-nowrap text-text tabular-nums">
                      {reading.bytesHex}
                    </td>
                    <td className="py-1 pr-2 text-right text-text tabular-nums">
                      {reading.rawValue}
                    </td>
                    <td
                      className={`py-1 tabular-nums ${reading.decoded === undefined ? "text-caution" : "text-text"}`}
                    >
                      {reading.decoded ?? TEXT.dropped}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <button
            type="button"
            data-testid="calibration-copy"
            onClick={copyReport}
            className={`${TARGET} self-start touch-manipulation rounded-md border border-cyan bg-cyan/15 px-3 text-hud-sm font-medium text-cyan transition-colors duration-200 ease-out hover:bg-cyan/25`}
          >
            {TEXT.copy}
          </button>
          <p
            role="status"
            data-testid="calibration-copy-status"
            className={`text-hud-sm leading-snug ${copy === "failed" ? "text-caution" : "text-text-muted"}`}
          >
            {copy === "copied" ? TEXT.copied : copy === "failed" ? TEXT.copyFailed : ""}
          </p>
          {fallbackText !== undefined ? (
            <textarea
              data-testid="calibration-report-text"
              aria-label={TEXT.reportLabel}
              readOnly
              value={fallbackText}
              rows={8}
              onFocus={(event) => {
                event.currentTarget.select();
              }}
              className="w-full rounded-md border border-glass-border bg-white/5 p-2 text-hud-sm text-text"
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
