"use client";

import { useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CLOUD_CONFIG } from "@/config/cloud";
import { calculateBreakeven } from "@/lib/calculator";
import type { CostEstimate } from "@/lib/types";

interface BreakevenChartProps {
  estimate: CostEstimate;
}

function formatInr(amount: number): string {
  return `${CLOUD_CONFIG.currencySymbol}${amount.toLocaleString("en-IN", {
    maximumFractionDigits: 0,
  })}`;
}

/** Bonus 1: Cumulative on-premise (upfront + upkeep) vs cloud cost break-even chart. */
export function BreakevenChart({ estimate }: BreakevenChartProps) {
  const cloudOptions = [
    { id: "on-demand", label: "On-demand IaaS", monthly: estimate.cheapestOnDemandIaas.total, color: "var(--opt-ondemand)" },
    { id: "reserved", label: "Reserved IaaS", monthly: estimate.cheapestReservedIaas.total, color: "var(--opt-reserved)" },
    { id: "paas", label: "PaaS", monthly: estimate.paas.total, color: "var(--opt-paas)" },
    { id: "saas", label: "SaaS", monthly: estimate.saas.total, color: "var(--opt-saas)" },
    { id: "mixed", label: "Mixed IaaS", monthly: estimate.cheapestMixedPlan.total, color: "var(--accent)" },
  ];

  const cheapestCloud = cloudOptions.reduce((best, opt) =>
    opt.monthly < best.monthly ? opt : best
  );
  const [selectedId, setSelectedId] = useState<string>(cheapestCloud.id);
  const selected = cloudOptions.find((o) => o.id === selectedId) ?? cheapestCloud;

  const sharedMonthly = estimate.storageCost + estimate.transferCost;
  const result = calculateBreakeven(
    estimate.onPremise.servers,
    selected.monthly,
    sharedMonthly
  );
  const visibleBreakEven =
    result.breakEvenMonth !== null &&
    result.breakEvenMonth <= CLOUD_CONFIG.breakEvenHorizonMonths;

  return (
    <section
      aria-labelledby="breakeven-heading"
      className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
            Bonus · Break-even analysis
          </p>
          <h2
            id="breakeven-heading"
            className="mt-0.5 text-lg font-bold text-[var(--text)]"
          >
            When does buying on-premise pay off?
          </h2>
        </div>

        <label className="text-xs">
          <span className="mr-2 font-medium text-[var(--muted)]">Compare vs</span>
          <select
            value={selected.id}
            onChange={(e) => setSelectedId(e.target.value)}
            className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 py-1.5 text-xs font-medium text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
          >
            {cloudOptions.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label} ({formatInr(opt.monthly)}/mo)
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Verdict banner */}
      <div className="mt-3 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-3 text-sm">
        {result.neverBreaksEven ? (
          <p className="font-semibold text-[var(--success)]">
            ✓ On-premise never breaks even against {selected.label}.
            <span className="mt-0.5 block text-xs font-normal text-[var(--muted)]">
              Upfront purchase is {formatInr(result.upfrontCost)} and monthly
              upkeep + shared costs ({formatInr(result.onPremRecurringMonthly)}/mo)
              are already ≥ {selected.label} ({formatInr(result.cloudMonthly)}/mo).
            </span>
          </p>
        ) : visibleBreakEven ? (
          <p className="font-semibold text-[var(--text)]">
            Break-even at <span className="font-mono text-[var(--accent)]">Month {result.breakEvenMonth}</span>{" "}
            ({(result.breakEvenMonth! / 12).toFixed(1)} years).
            <span className="mt-0.5 block text-xs font-normal text-[var(--muted)]">
              Starting from month {result.breakEvenMonth}, cumulative on-premise cost
              (upfront {formatInr(result.upfrontCost)} + {formatInr(result.onPremRecurringMonthly)}/mo)
              becomes cheaper than {selected.label} ({formatInr(result.cloudMonthly)}/mo).
            </span>
          </p>
        ) : (
          <p className="font-semibold text-[var(--text)]">
            Break-even at <span className="font-mono text-[var(--accent)]">Month {result.breakEvenMonth}</span>{" "}
            (beyond the {CLOUD_CONFIG.breakEvenHorizonMonths}-month chart).
            <span className="mt-0.5 block text-xs font-normal text-[var(--muted)]">
              On-premise takes {(result.breakEvenMonth! / 12).toFixed(1)} years to recover its{" "}
              {formatInr(result.upfrontCost)} upfront purchase against {selected.label}.
            </span>
          </p>
        )}
      </div>

      <div className="mt-4 h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={result.points}
            margin={{ top: 10, right: 16, left: 8, bottom: 8 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis
              dataKey="month"
              tick={{ fill: "var(--muted)", fontSize: 11 }}
              axisLine={{ stroke: "var(--border)" }}
              tickFormatter={(m: number) => `M${m}`}
              interval={5}
            />
            <YAxis
              tick={{ fill: "var(--muted)", fontSize: 11 }}
              axisLine={{ stroke: "var(--border)" }}
              tickFormatter={(v: number) =>
                v >= 100000 ? `₹${(v / 100000).toFixed(1)}L` : `₹${Math.round(v / 1000)}k`
              }
            />
            <Tooltip
              labelFormatter={(m) => `Month ${m}`}
              formatter={(value) => formatInr(Number(value ?? 0))}
              contentStyle={{
                backgroundColor: "var(--surface-raised)",
                border: "1px solid var(--border)",
                borderRadius: "8px",
                color: "var(--text)",
                fontSize: "12px",
              }}
            />
            <Legend wrapperStyle={{ fontSize: "12px" }} />
            {visibleBreakEven && (
              <ReferenceLine
                x={result.breakEvenMonth!}
                stroke="var(--accent)"
                strokeWidth={2}
                strokeDasharray="4 2"
                label={{
                  value: `M${result.breakEvenMonth}`,
                  position: "top",
                  fill: "var(--accent)",
                  fontSize: 11,
                }}
              />
            )}
            <Line
              type="monotone"
              dataKey="onPremCumulative"
              name="On-premise cumulative"
              stroke="var(--opt-onprem)"
              strokeWidth={2.5}
              dot={false}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="cloudCumulative"
              name={`${selected.label} cumulative`}
              stroke={selected.color}
              strokeWidth={2.5}
              dot={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
