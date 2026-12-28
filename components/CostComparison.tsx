"use client";

import { useState } from "react";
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
import { InfoTooltip } from "./InfoTooltip";

interface CostComparisonProps {
  estimate: CostEstimate;
}

interface ComparisonOption {
  id: string;
  label: string;
  shortLabel: string;
  badgeSymbol: string;
  color: string;
  subtitle: string;
  tooltip: string;
  compute: number;
  storage: number;
  transfer: number;
  total: number;
}

function formatInr(amount: number): string {
  return `${CLOUD_CONFIG.currencySymbol}${amount.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

/** Displays all five pricing options sorted cheapest first, expandable breakdowns, a chart, and all 3 VM sizes. */
export function CostComparison({ estimate }: CostComparisonProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const options: ComparisonOption[] = [
    {
      id: "on-demand-iaas",
      label: "On-demand IaaS",
      shortLabel: "On-demand",
      badgeSymbol: "◆",
      color: "var(--opt-ondemand)",
      subtitle: `Cheapest: VM ${estimate.cheapestOnDemandIaas.vmName} (peak ${estimate.cheapestOnDemandIaas.simulation.peakRequired} instances)`,
      tooltip:
        "Virtual machines billed hourly for actual served instances. Scales up after a 1-hour delay and scales down immediately.",
      compute: estimate.cheapestOnDemandIaas.compute,
      storage: estimate.cheapestOnDemandIaas.storage,
      transfer: estimate.cheapestOnDemandIaas.transfer,
      total: estimate.cheapestOnDemandIaas.total,
    },
    {
      id: "reserved-iaas",
      label: "Reserved IaaS",
      shortLabel: "Reserved",
      badgeSymbol: "■",
      color: "var(--opt-reserved)",
      subtitle: `Cheapest: VM ${estimate.cheapestReservedIaas.vmName} (${estimate.cheapestReservedIaas.peakInstances} reserved, ${Math.round(CLOUD_CONFIG.reservedDiscount * 100)}% off)`,
      tooltip: `Commits to your peak VM count for all ${CLOUD_CONFIG.hoursPerMonth} hours per month at ${Math.round(CLOUD_CONFIG.reservedDiscount * 100)}% off the hourly rate.`,
      compute: estimate.cheapestReservedIaas.compute,
      storage: estimate.cheapestReservedIaas.storage,
      transfer: estimate.cheapestReservedIaas.transfer,
      total: estimate.cheapestReservedIaas.total,
    },
    {
      id: "paas",
      label: "PaaS",
      shortLabel: "PaaS",
      badgeSymbol: "▲",
      color: "var(--opt-paas)",
      subtitle: `Managed app instances (peak ${estimate.paas.simulation.peakRequired}, +1/hr max scale-up)`,
      tooltip:
        "Platform as a Service: managed runtime billed per hour. Scales up by at most one instance per hour.",
      compute: estimate.paas.compute,
      storage: estimate.paas.storage,
      transfer: estimate.paas.transfer,
      total: estimate.paas.total,
    },
    {
      id: "saas",
      label: "SaaS",
      shortLabel: "SaaS",
      badgeSymbol: "●",
      color: "var(--opt-saas)",
      subtitle: `${estimate.saas.users} users × ${formatInr(estimate.saas.pricePerUserPerMonth)}/user/mo`,
      tooltip:
        "Software as a Service: flat subscription per user per month with unlimited compute capacity.",
      compute: estimate.saas.compute,
      storage: estimate.saas.storage,
      transfer: estimate.saas.transfer,
      total: estimate.saas.total,
    },
    {
      id: "on-premise",
      label: "On-premise",
      shortLabel: "On-prem",
      badgeSymbol: "⬟",
      color: "var(--opt-onprem)",
      subtitle: `${estimate.onPremise.servers} Large-equivalent server${estimate.onPremise.servers === 1 ? "" : "s"} (36-mo amortized + upkeep)`,
      tooltip:
        "Buying and running physical servers on campus: hardware cost spread over 36 months plus monthly power and upkeep.",
      compute: estimate.onPremise.compute,
      storage: estimate.onPremise.storage,
      transfer: estimate.onPremise.transfer,
      total: estimate.onPremise.total,
    },
  ].sort((a, b) => a.total - b.total);

  const cheapestId = options[0]?.id;

  return (
    <section aria-labelledby="cost-heading" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
            Monthly cost comparison ({CLOUD_CONFIG.daysPerMonth}-day month)
          </p>
          <h2
            id="cost-heading"
            className="mt-0.5 text-lg font-bold text-[var(--text)]"
          >
            Five options, sorted cheapest first
          </h2>
        </div>
        <span className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-2 py-0.5 text-[11px] text-[var(--muted)]">
          {estimate.includeSharedCosts
            ? "Simulated · Includes storage & transfer"
            : "Simulated · Compute only (flag off)"}
        </span>
      </div>

      {/* Expandable cost cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {options.map((opt, index) => {
          const isCheapest = opt.id === cheapestId;
          const isExpanded = expandedId === opt.id;
          return (
            <div
              key={opt.id}
              className="flex flex-col rounded-xl border bg-[var(--surface)] transition-colors"
              style={{
                borderColor: isCheapest ? opt.color : "var(--border)",
                borderTopWidth: "4px",
                borderTopColor: opt.color,
              }}
            >
              <button
                type="button"
                aria-expanded={isExpanded}
                onClick={() => setExpandedId(isExpanded ? null : opt.id)}
                className="flex h-full flex-col p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--accent)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--text)]">
                    <span
                      aria-hidden="true"
                      className="mr-1.5"
                      style={{ color: opt.color }}
                    >
                      {opt.badgeSymbol}
                    </span>
                    {opt.label}
                  </span>
                  <span className="font-mono text-[11px] text-[var(--muted)]">
                    #{index + 1}
                  </span>
                </div>

                <p className="mt-2 font-mono text-2xl font-extrabold tracking-tight text-[var(--text)]">
                  {formatInr(opt.total)}
                </p>
                <p className="text-[11px] text-[var(--muted)]">per month (simulated)</p>

                {isCheapest && (
                  <span className="mt-2 inline-flex w-fit items-center gap-1 rounded bg-[var(--success-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--success)]">
                    ★ Cheapest
                  </span>
                )}

                <p className="mt-2 text-xs leading-snug text-[var(--muted)]">
                  {opt.subtitle}
                </p>

                <span className="mt-auto pt-3 text-xs font-medium text-[var(--accent)]">
                  {isExpanded ? "Hide breakdown ▲" : "Show breakdown ▼"}
                </span>
              </button>

              {isExpanded && (
                <dl className="space-y-1.5 border-t border-[var(--border)] bg-[var(--surface-raised)] px-4 py-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[var(--muted)]">
                      Compute
                      <InfoTooltip label={opt.label} text={opt.tooltip} />
                    </dt>
                    <dd className="font-mono font-semibold text-[var(--text)]">
                      {formatInr(opt.compute)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[var(--muted)]">Storage</dt>
                    <dd className="font-mono font-semibold text-[var(--text)]">
                      {formatInr(opt.storage)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[var(--muted)]">Data out</dt>
                    <dd className="font-mono font-semibold text-[var(--text)]">
                      {formatInr(opt.transfer)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-[var(--border)] pt-1.5">
                    <dt className="font-semibold text-[var(--text)]">Total</dt>
                    <dd className="font-mono font-bold text-[var(--text)]">
                      {formatInr(opt.total)}
                    </dd>
                  </div>
                </dl>
              )}
            </div>
          );
        })}
      </div>

      {/* Bar chart comparing monthly totals */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
        <h3 className="text-sm font-semibold text-[var(--text)]">
          Total monthly cost chart (simulated INR)
        </h3>
        <div className="mt-4 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={options}
              margin={{ top: 8, right: 12, left: 8, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis
                dataKey="shortLabel"
                tick={{ fill: "var(--muted)", fontSize: 12 }}
                axisLine={{ stroke: "var(--border)" }}
              />
              <YAxis
                tick={{ fill: "var(--muted)", fontSize: 12 }}
                axisLine={{ stroke: "var(--border)" }}
                tickFormatter={(value: number) => `₹${Math.round(value / 1000)}k`}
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
              <Bar dataKey="total" name="Monthly total" radius={[6, 6, 0, 0]}>
                {options.map((opt) => (
                  <Cell key={opt.id} fill={opt.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* All three IaaS VM sizes table */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
        <h3 className="text-sm font-semibold text-[var(--text)]">
          All IaaS VM sizes (on-demand vs reserved)
        </h3>
        <p className="mt-0.5 text-xs text-[var(--muted)]">
          CloudWise compares Small, Medium, and Large automatically and picks
          the cheapest for each pricing model.
        </p>

        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--muted)]">
                <th className="py-2 pr-3 font-medium">VM Size</th>
                <th className="py-2 pr-3 font-medium">Capacity</th>
                <th className="py-2 pr-3 font-medium">Peak</th>
                <th className="py-2 pr-3 font-medium">On-demand total</th>
                <th className="py-2 font-medium">Reserved total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)] font-mono">
              {estimate.onDemandIaasOptions.map((vm) => {
                const reserved = estimate.reservedIaasOptions.find(
                  (r) => r.vmId === vm.vmId
                )!;
                const bestOd = vm.vmId === estimate.cheapestOnDemandIaas.vmId;
                const bestRes =
                  reserved.vmId === estimate.cheapestReservedIaas.vmId;

                return (
                  <tr key={vm.vmId}>
                    <td className="py-2.5 pr-3 font-sans font-semibold text-[var(--text)]">
                      {vm.vmName}{" "}
                      <span className="font-normal text-[var(--muted)]">
                        ({vm.vcpu} vCPU, {vm.memoryGb} GB)
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 text-[var(--muted)]">
                      {vm.capacityRps} req/s
                    </td>
                    <td className="py-2.5 pr-3 text-[var(--text)]">
                      {vm.simulation.peakRequired}
                    </td>
                    <td className="py-2.5 pr-3 text-[var(--text)]">
                      {formatInr(vm.total)}{" "}
                      {bestOd && (
                        <span className="ml-1 rounded bg-[var(--accent-soft)] px-1.5 py-0.5 font-sans text-[10px] font-bold text-[var(--accent)]">
                          ★ Best
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 text-[var(--text)]">
                      {formatInr(reserved.total)}{" "}
                      {bestRes && (
                        <span className="ml-1 rounded bg-[var(--accent-soft)] px-1.5 py-0.5 font-sans text-[10px] font-bold text-[var(--accent)]">
                          ★ Best
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
