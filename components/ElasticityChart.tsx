"use client";

import { useEffect, useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CLOUD_CONFIG } from "@/config/cloud";
import type { CostEstimate, ScalingSimulation } from "@/lib/types";
import { InfoTooltip } from "./InfoTooltip";

interface ElasticityChartProps {
  estimate: CostEstimate;
}

interface SimOption {
  id: string;
  label: string;
  color: string;
  pricePerHour: number;
  capacityRps: number;
  simulation: ScalingSimulation;
}

function formatInr(amount: number): string {
  return `${CLOUD_CONFIG.currencySymbol}${amount.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

/** Interactive 24-hour elasticity simulator with hour scrubber, server icons, breaches, and savings. */
export function ElasticityChart({ estimate }: ElasticityChartProps) {
  const options: SimOption[] = [
    ...estimate.onDemandIaasOptions.map((vm) => ({
      id: `iaas-${vm.vmId}`,
      label: `IaaS ${vm.vmName}`,
      color: "var(--opt-ondemand)",
      pricePerHour: vm.pricePerHour,
      capacityRps: vm.capacityRps,
      simulation: vm.simulation,
    })),
    {
      id: "paas",
      label: "PaaS",
      color: "var(--opt-paas)",
      pricePerHour: estimate.paas.pricePerHour,
      capacityRps: estimate.paas.capacityRps,
      simulation: estimate.paas.simulation,
    },
  ];

  const defaultId = `iaas-${estimate.cheapestOnDemandIaas.vmId}`;
  const [selectedId, setSelectedId] = useState<string>(defaultId);
  const [activeHour, setActiveHour] = useState<number>(7);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const selected = options.find((opt) => opt.id === selectedId) ?? options[0];
  const sim = selected.simulation;

  // Keep activeHour advancing while playing (paused cleanly on unmount or button click).
  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setActiveHour((prev) => (prev + 1) % CLOUD_CONFIG.hoursPerDay);
    }, 750);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const chartData = sim.required.map((req, hour) => ({
    hour,
    label: `${hour}h`,
    required: req,
    served: sim.served[hour],
    fixedPeak: sim.peakRequired,
    isBreach: sim.served[hour] < req,
  }));

  const currentReq = sim.required[activeHour];
  const currentServed = sim.served[activeHour];
  const isCurrentBreach = currentServed < currentReq;
  const currentShortfall = Math.max(0, currentReq - currentServed);
  const currentIdleSlots = Math.max(0, sim.peakRequired - Math.max(currentReq, currentServed));

  // Cap visual rack icons gently so huge stress tests stay clean at 360px.
  const maxVisualIcons = 16;
  const showCompactIcons = sim.peakRequired > maxVisualIcons;

  return (
    <section aria-labelledby="elasticity-heading" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
            Elasticity simulator ({CLOUD_CONFIG.scaleUpDelayHours}-hour scale-up delay)
          </p>
          <h2
            id="elasticity-heading"
            className="mt-0.5 text-lg font-bold text-[var(--text)]"
          >
            Required vs served instances across 24 hours
            <InfoTooltip
              label="SLA breach"
              text="An SLA breach hour happens when served instances are fewer than required instances because new servers take 1 hour to start."
            />
          </h2>
        </div>

        {/* Model selector */}
        <div
          role="tablist"
          aria-label="Choose compute option to simulate"
          className="flex flex-wrap gap-1.5"
        >
          {options.map((opt) => {
            const active = opt.id === selected.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedId(opt.id)}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                  active
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "border-[var(--border)] bg-[var(--surface-raised)] text-[var(--muted)] hover:text-[var(--text)]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main simulator card */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{ top: 12, right: 16, left: 0, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis
                dataKey="label"
                tick={{ fill: "var(--muted)", fontSize: 11 }}
                axisLine={{ stroke: "var(--border)" }}
                interval={2}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: "var(--muted)", fontSize: 11 }}
                axisLine={{ stroke: "var(--border)" }}
                domain={[0, Math.max(2, sim.peakRequired + 1)]}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--surface-raised)",
                  border: "1px solid var(--border)",
                  borderRadius: "8px",
                  color: "var(--text)",
                  fontSize: "12px",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <ReferenceLine
                x={`${activeHour}h`}
                stroke="var(--accent)"
                strokeWidth={2}
                strokeDasharray="4 2"
              />
              <Line
                type="stepAfter"
                dataKey="fixedPeak"
                name={`Fixed peak (${sim.peakRequired})`}
                stroke="var(--muted)"
                strokeWidth={2}
                strokeDasharray="6 4"
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="stepAfter"
                dataKey="required"
                name="Required instances"
                stroke="var(--accent)"
                strokeWidth={2.5}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="stepAfter"
                dataKey="served"
                name={`Served (${selected.label})`}
                stroke={selected.color}
                strokeWidth={2.5}
                dot={false}
                isAnimationActive={false}
              />
              {sim.breachHours.map((hour) => (
                <ReferenceDot
                  key={hour}
                  x={`${hour}h`}
                  y={sim.served[hour]}
                  r={5}
                  fill="var(--danger)"
                  stroke="var(--bg)"
                  strokeWidth={1.5}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Hour scrubber & play controls */}
        <div className="mt-4 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsPlaying((prev) => !prev)}
                aria-label={isPlaying ? "Pause 24-hour simulation" : "Play 24-hour simulation"}
                className="rounded-md bg-[var(--accent)] px-3 py-1.5 text-xs font-bold text-slate-950 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                {isPlaying ? "❚❚ Pause" : "▶ Play"}
              </button>
              <button
                type="button"
                onClick={() =>
                  setActiveHour((prev) =>
                    (prev - 1 + CLOUD_CONFIG.hoursPerDay) % CLOUD_CONFIG.hoursPerDay
                  )
                }
                aria-label="Previous hour"
                className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)]"
              >
                &larr;
              </button>
              <button
                type="button"
                onClick={() =>
                  setActiveHour((prev) => (prev + 1) % CLOUD_CONFIG.hoursPerDay)
                }
                aria-label="Next hour"
                className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)]"
              >
                &rarr;
              </button>
            </div>

            <label className="flex min-w-[200px] flex-1 items-center gap-3 text-xs">
              <span className="shrink-0 font-mono font-bold text-[var(--text)]">
                Hour {String(activeHour).padStart(2, "0")}:00
              </span>
              <input
                type="range"
                min={0}
                max={CLOUD_CONFIG.hoursPerDay - 1}
                step={1}
                value={activeHour}
                aria-label="Scrub simulation hour"
                onChange={(e) => {
                  setIsPlaying(false);
                  setActiveHour(Number(e.target.value));
                }}
                className="w-full accent-[var(--accent)]"
              />
            </label>
          </div>

          {/* Server icon rack for the selected hour */}
          <div className="mt-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-[var(--text)]">
                {isCurrentBreach ? (
                  <span className="font-semibold text-[var(--danger)]">
                    ⚠ SLA breach: {currentServed} served / {currentReq} required (short by{" "}
                    {currentShortfall} due to 1-hour scale-up delay)
                  </span>
                ) : (
                  <span className="text-[var(--success)]">
                    ✓ SLA met: {currentServed} served / {currentReq} required
                  </span>
                )}
              </span>
              <span className="font-mono text-[11px] text-[var(--muted)]">
                Fixed peak would run {sim.peakRequired} server
                {sim.peakRequired === 1 ? "" : "s"}
              </span>
            </div>

            {showCompactIcons ? (
              <p className="rounded border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-mono text-xs text-[var(--text)]">
                Served: {currentServed} &middot; Missing (breach): {currentShortfall} &middot;
                Avoided idle (vs peak): {currentIdleSlots}
              </p>
            ) : (
              <div
                aria-label={`Server rack at hour ${activeHour}: ${currentServed} running, ${currentShortfall} short, ${currentIdleSlots} saved vs fixed peak`}
                className="flex flex-wrap gap-2"
              >
                {Array.from({ length: currentServed }).map((_, idx) => (
                  <span
                    key={`served-${idx}`}
                    title="Running instance"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-md border font-mono text-xs font-bold text-slate-950"
                    style={{
                      backgroundColor: selected.color,
                      borderColor: selected.color,
                    }}
                  >
                    S{idx + 1}
                  </span>
                ))}
                {Array.from({ length: currentShortfall }).map((_, idx) => (
                  <span
                    key={`miss-${idx}`}
                    title="Missing instance (SLA breach)"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-md border-2 border-dashed border-[var(--danger)] bg-[var(--danger-soft)] font-mono text-xs font-bold text-[var(--danger)]"
                  >
                    !
                  </span>
                ))}
                {Array.from({ length: currentIdleSlots }).map((_, idx) => (
                  <span
                    key={`idle-${idx}`}
                    title="Idle capacity avoided by elastic scaling"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-dashed border-[var(--border)] bg-[var(--surface)] font-mono text-[10px] text-[var(--muted)]"
                  >
                    off
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* SLA breach hours list */}
        <div className="mt-4">
          <p className="text-xs font-semibold text-[var(--text)]">
            SLA breach hours ({sim.breachHours.length} of {CLOUD_CONFIG.hoursPerDay})
          </p>
          {sim.breachHours.length === 0 ? (
            <p className="mt-1.5 text-xs text-[var(--success)]">
              ✓ No SLA breach hours — served capacity meets demand every hour.
            </p>
          ) : (
            <>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Traffic rose faster than new instances could start ({selected.label}
                {selected.id === "paas"
                  ? ` adds at most ${CLOUD_CONFIG.paas.maxScaleUpPerHour} instance/hour`
                  : " has a 1-hour scale-up delay"}
                ). Click an hour to inspect it:
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {sim.breachHours.map((hour) => {
                  const isSelected = hour === activeHour;
                  return (
                    <button
                      key={hour}
                      type="button"
                      onClick={() => {
                        setIsPlaying(false);
                        setActiveHour(hour);
                      }}
                      className={`rounded-md border px-2.5 py-1 font-mono text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--danger)] ${
                        isSelected
                          ? "border-[var(--danger)] bg-[var(--danger)] text-slate-950"
                          : "border-[var(--danger)] bg-[var(--danger-soft)] text-[var(--danger)] hover:opacity-90"
                      }`}
                    >
                      ⚠ Hour {hour} ({sim.served[hour]}/{sim.required[hour]})
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Headline numbers: Money saved and waste % (order #4 from DESIGN.md) */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-[var(--success)] bg-[var(--surface)] p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--success)]">
            Money saved by scaling
          </p>
          <p className="mt-1 font-mono text-3xl font-extrabold tracking-tight text-[var(--text)]">
            {formatInr(sim.moneySavedByScaling)}
          </p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            vs fixed peak {formatInr(sim.fixedPeakCompute)}/mo (simulated, {selected.label})
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
            Over-provisioning waste
            <InfoTooltip
              label="Waste %"
              text="Percentage of fixed-peak instance-hours sitting unused across the 24-hour day: (peak × 24 − sum required) ÷ (peak × 24) × 100."
            />
          </p>
          <p className="mt-1 font-mono text-3xl font-extrabold tracking-tight text-[var(--text)]">
            {sim.wastePercent}%
          </p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            {sim.sumRequired} required vs {sim.peakRequired * CLOUD_CONFIG.hoursPerDay} fixed-peak instance-hours/day
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--danger)]">
            SLA breach hours
          </p>
          <p className="mt-1 font-mono text-3xl font-extrabold tracking-tight text-[var(--text)]">
            {sim.breachHours.length}
            <span className="text-base font-normal text-[var(--muted)]">
              {" "}/ {CLOUD_CONFIG.hoursPerDay}
            </span>
          </p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            {sim.breachHours.length > 0
              ? `Hours: ${sim.breachHours.join(", ")}`
              : "All hours meet target utilization"}
          </p>
        </div>
      </div>
    </section>
  );
}
