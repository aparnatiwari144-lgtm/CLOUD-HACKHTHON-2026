"use client";

import { useRef, useState } from "react";
import { CLOUD_CONFIG } from "@/config/cloud";

interface TrafficCurveEditorProps {
  rps: number[];
  onChange: (nextRps: number[]) => void;
  error?: string;
}

const SVG_WIDTH = 640;
const SVG_HEIGHT = 210;
const PAD_LEFT = 42;
const PAD_RIGHT = 16;
const PAD_TOP = 18;
const PAD_BOTTOM = 30;
const PLOT_W = SVG_WIDTH - PAD_LEFT - PAD_RIGHT;
const PLOT_H = SVG_HEIGHT - PAD_TOP - PAD_BOTTOM;

/** Interactive 24-hour RPS curve editor: drag points on the chart or type exact numbers below. */
export function TrafficCurveEditor({
  rps,
  onChange,
  error,
}: TrafficCurveEditorProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [draggingHour, setDraggingHour] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(true);

  const peak = Math.max(...rps);
  const average = Math.round(rps.reduce((sum, n) => sum + n, 0) / rps.length);
  const min = Math.min(...rps);

  // Auto-scale Y axis smoothly so values above the default cap stay visible.
  const yMax = Math.max(
    CLOUD_CONFIG.limits.defaultChartMaxRps,
    Math.ceil((peak + 50) / 100) * 100
  );

  function hourToX(hour: number): number {
    return PAD_LEFT + (hour / (CLOUD_CONFIG.hoursPerDay - 1)) * PLOT_W;
  }

  function rpsToY(value: number): number {
    const clamped = Math.max(0, Math.min(yMax, value));
    return PAD_TOP + PLOT_H - (clamped / yMax) * PLOT_H;
  }

  function updateFromPointer(hour: number, clientY: number) {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const relY = ((clientY - rect.top) / rect.height) * SVG_HEIGHT;
    const ratio = 1 - (relY - PAD_TOP) / PLOT_H;
    const rawValue = Math.round((ratio * yMax) / 10) * 10;
    const nextValue = Math.max(
      CLOUD_CONFIG.limits.minRps,
      Math.min(CLOUD_CONFIG.limits.maxRps, rawValue)
    );
    const next = [...rps];
    next[hour] = nextValue;
    onChange(next);
  }

  function handlePointerMove(event: React.PointerEvent<SVGSVGElement>) {
    if (draggingHour === null) return;
    updateFromPointer(draggingHour, event.clientY);
  }

  function handleCellChange(hour: number, raw: string) {
    const parsed = raw === "" ? 0 : Number(raw);
    if (Number.isNaN(parsed)) return;
    const next = [...rps];
    next[hour] = parsed;
    onChange(next);
  }

  const linePoints = rps.map((val, hour) => `${hourToX(hour)},${rpsToY(val)}`).join(" ");
  const areaPath = [
    `M ${hourToX(0)},${rpsToY(0)}`,
    ...rps.map((val, hour) => `L ${hourToX(hour)},${rpsToY(val)}`),
    `L ${hourToX(rps.length - 1)},${rpsToY(0)}`,
    "Z",
  ].join(" ");

  const yTicks = [0, Math.round(yMax / 2), yMax];

  return (
    <div className="space-y-4">
      {/* Headline traffic stats */}
      <div className="grid grid-cols-3 gap-2 text-center sm:gap-3">
        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-2.5">
          <p className="text-[11px] uppercase tracking-wider text-[var(--muted)]">Peak</p>
          <p className="mt-0.5 font-mono text-lg font-bold text-[var(--text)] sm:text-xl">
            {peak} <span className="text-xs font-normal text-[var(--muted)]">req/s</span>
          </p>
        </div>
        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-2.5">
          <p className="text-[11px] uppercase tracking-wider text-[var(--muted)]">Average</p>
          <p className="mt-0.5 font-mono text-lg font-bold text-[var(--text)] sm:text-xl">
            {average} <span className="text-xs font-normal text-[var(--muted)]">req/s</span>
          </p>
        </div>
        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-2.5">
          <p className="text-[11px] uppercase tracking-wider text-[var(--muted)]">Low</p>
          <p className="mt-0.5 font-mono text-lg font-bold text-[var(--text)] sm:text-xl">
            {min} <span className="text-xs font-normal text-[var(--muted)]">req/s</span>
          </p>
        </div>
      </div>

      {/* Draggable SVG curve */}
      <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-[var(--muted)]">
            Drag any dot vertically to shape the 24-hour traffic curve.
          </p>
          {draggingHour !== null && (
            <span className="rounded bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--accent)]">
              Hour {draggingHour}: {rps[draggingHour]} req/s
            </span>
          )}
        </div>

        <svg
          ref={svgRef}
          viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
          role="img"
          aria-label="Interactive 24-hour requests per second traffic curve"
          className="h-auto w-full touch-none select-none"
          onPointerMove={handlePointerMove}
          onPointerUp={() => setDraggingHour(null)}
          onPointerLeave={() => setDraggingHour(null)}
        >
          {/* Horizontal gridlines */}
          {yTicks.map((tick) => {
            const y = rpsToY(tick);
            return (
              <g key={tick}>
                <line
                  x1={PAD_LEFT}
                  y1={y}
                  x2={SVG_WIDTH - PAD_RIGHT}
                  y2={y}
                  stroke="var(--border)"
                  strokeDasharray={tick === 0 ? undefined : "4 4"}
                />
                <text
                  x={PAD_LEFT - 6}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="var(--muted)"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* Area + line */}
          <path d={areaPath} fill="var(--accent-soft)" />
          <polyline
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2.5"
            points={linePoints}
          />

          {/* X-axis labels every 3 hours */}
          {[0, 3, 6, 9, 12, 15, 18, 21, 23].map((hour) => (
            <text
              key={hour}
              x={hourToX(hour)}
              y={SVG_HEIGHT - 8}
              textAnchor="middle"
              fontSize="11"
              fill="var(--muted)"
            >
              {hour}h
            </text>
          ))}

          {/* Draggable handles */}
          {rps.map((val, hour) => {
            const cx = hourToX(hour);
            const cy = rpsToY(val);
            const active = draggingHour === hour;
            return (
              <g key={hour}>
                <circle
                  cx={cx}
                  cy={cy}
                  r={12}
                  fill="transparent"
                  className="cursor-ns-resize"
                  onPointerDown={(event) => {
                    event.currentTarget.setPointerCapture(event.pointerId);
                    setDraggingHour(hour);
                    updateFromPointer(hour, event.clientY);
                  }}
                />
                <circle
                  cx={cx}
                  cy={cy}
                  r={active ? 6 : 4}
                  fill={active ? "var(--text)" : "var(--accent)"}
                  stroke="var(--bg)"
                  strokeWidth="1.5"
                  className="pointer-events-none"
                />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Exact hourly input table (keyboard accessible) */}
      <div>
        <button
          type="button"
          onClick={() => setShowTable((prev) => !prev)}
          aria-expanded={showTable}
          className="text-xs font-medium text-[var(--accent)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          {showTable ? "Hide exact 24-hour table" : "Edit exact 24-hour values"}
        </button>

        {showTable && (
          <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6 md:grid-cols-8">
            {rps.map((val, hour) => (
              <label
                key={hour}
                className="flex flex-col rounded-md border border-[var(--border)] bg-[var(--surface-raised)] p-1.5"
              >
                <span className="text-[10px] font-medium text-[var(--muted)]">
                  Hour {hour}
                </span>
                <input
                  type="number"
                  min={CLOUD_CONFIG.limits.minRps}
                  max={CLOUD_CONFIG.limits.maxRps}
                  step={1}
                  value={val}
                  aria-label={`Requests per second at hour ${hour}`}
                  onChange={(e) => handleCellChange(hour, e.target.value)}
                  className="mt-0.5 w-full bg-transparent font-mono text-sm font-semibold text-[var(--text)] focus:outline-none"
                />
              </label>
            ))}
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className="text-sm font-medium text-[var(--danger)]">
          ⚠ {error}
        </p>
      )}
    </div>
  );
}
