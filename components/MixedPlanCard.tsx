"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CLOUD_CONFIG } from "@/config/cloud";
import type { CostEstimate } from "@/lib/types";

interface MixedPlanCardProps {
  estimate: CostEstimate;
}

function formatInr(amount: number): string {
  return `${CLOUD_CONFIG.currencySymbol}${amount.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

/** Bonus 2: Shows the cheapest mixed reserved + on-demand IaaS plan and all reserved counts r = 0..peak. */
export function MixedPlanCard({ estimate }: MixedPlanCardProps) {
  const best = estimate.cheapestMixedPlan;
  const vmCandidates = estimate.mixedPlanOptions.filter(
    (plan) => plan.vmId === best.vmId
  );

  const savedVsOnDemand =
    Math.round((estimate.cheapestOnDemandIaas.total - best.total) * 100) / 100;
  const savedVsReserved =
    Math.round((estimate.cheapestReservedIaas.total - best.total) * 100) / 100;

  return (
    <section
      aria-labelledby="mixed-plan-heading"
      className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
            Bonus · Mixed IaaS optimizer
          </p>
          <h2
            id="mixed-plan-heading"
            className="mt-0.5 text-lg font-bold text-[var(--text)]"
          >
            Best mix: VM {best.vmName} with {best.reservedCount} reserved + on-demand peaks
          </h2>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Checks every VM size and every reserved count from 0 to peak (
            {best.peakInstances}) and picks the lowest monthly cost automatically.
          </p>
        </div>

        <div className="rounded-lg border border-[var(--success)] bg-[var(--success-soft)] px-3.5 py-2 text-right">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--success)]">
            Monthly total (simulated)
          </p>
          <p className="font-mono text-2xl font-extrabold text-[var(--text)]">
            {formatInr(best.total)}
          </p>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-4">
        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-3">
          <dt className="text-[var(--muted)]">Reserved base ({best.reservedCount})</dt>
          <dd className="mt-0.5 font-mono text-base font-bold text-[var(--text)]">
            {formatInr(best.reservedCompute)}
          </dd>
        </div>
        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-3">
          <dt className="text-[var(--muted)]">On-demand burst</dt>
          <dd className="mt-0.5 font-mono text-base font-bold text-[var(--text)]">
            {formatInr(best.onDemandCompute)}
          </dd>
        </div>
        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-3">
          <dt className="text-[var(--muted)]">Saved vs on-demand</dt>
          <dd className="mt-0.5 font-mono text-base font-bold text-[var(--success)]">
            {formatInr(Math.max(0, savedVsOnDemand))}
          </dd>
        </div>
        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-3">
          <dt className="text-[var(--muted)]">Saved vs reserved</dt>
          <dd className="mt-0.5 font-mono text-base font-bold text-[var(--success)]">
            {formatInr(Math.max(0, savedVsReserved))}
          </dd>
        </div>
      </dl>

      <div className="mt-4 h-52 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={vmCandidates.map((p) => ({
              label: `${p.reservedCount} res`,
              total: p.total,
              isBest: p.reservedCount === best.reservedCount,
            }))}
            margin={{ top: 8, right: 12, left: 8, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis
              dataKey="label"
              tick={{ fill: "var(--muted)", fontSize: 11 }}
              axisLine={{ stroke: "var(--border)" }}
            />
            <YAxis
              tick={{ fill: "var(--muted)", fontSize: 11 }}
              axisLine={{ stroke: "var(--border)" }}
              tickFormatter={(v: number) => `₹${Math.round(v / 1000)}k`}
            />
            <Tooltip
              formatter={(value) => formatInr(Number(value ?? 0))}
              contentStyle={{
                backgroundColor: "var(--surface-raised)",
                border: "1px solid var(--border)",
                borderRadius: "8px",
                color: "var(--text)",
                fontSize: "12px",
              }}
            />
            <Bar dataKey="total" name="Monthly total" radius={[4, 4, 0, 0]}>
              {vmCandidates.map((p) => (
                <Cell
                  key={p.reservedCount}
                  fill={
                    p.reservedCount === best.reservedCount
                      ? "var(--success)"
                      : "var(--opt-reserved)"
                  }
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
