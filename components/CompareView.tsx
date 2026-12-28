"use client";

import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CLOUD_CONFIG } from "@/config/cloud";
import type { SavedScenario } from "@/lib/types";

interface CompareViewProps {
  scenarioA: SavedScenario;
  scenarioB: SavedScenario;
}

function formatInr(amount: number): string {
  return `${CLOUD_CONFIG.currencySymbol}${amount.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

function formatDelta(a: number, b: number): string {
  const diff = Math.round((b - a) * 100) / 100;
  if (diff === 0) return "Same";
  const sign = diff > 0 ? "+" : "−";
  return `${sign}${formatInr(Math.abs(diff))}`;
}

function getFlags(scenario: SavedScenario): string {
  return (
    [
      scenario.workload.needsOsControl && "OS control",
      scenario.workload.dataMustStayOnCampus && "On-campus",
      scenario.workload.sharedCompliance && "Community",
    ]
      .filter(Boolean)
      .join(", ") || "None"
  );
}

/** Side-by-side comparison of two saved scenarios: inputs, recommendation, costs, and elasticity. */
export function CompareView({ scenarioA, scenarioB }: CompareViewProps) {
  const peakA = Math.max(...scenarioA.workload.rps);
  const peakB = Math.max(...scenarioB.workload.rps);
  const avgA = Math.round(
    scenarioA.workload.rps.reduce((s, n) => s + n, 0) / scenarioA.workload.rps.length
  );
  const avgB = Math.round(
    scenarioB.workload.rps.reduce((s, n) => s + n, 0) / scenarioB.workload.rps.length
  );

  const costRows = [
    {
      label: "On-demand IaaS",
      symbol: "◆",
      color: "var(--opt-ondemand)",
      a: scenarioA.estimate.cheapestOnDemandIaas.total,
      b: scenarioB.estimate.cheapestOnDemandIaas.total,
    },
    {
      label: "Reserved IaaS",
      symbol: "■",
      color: "var(--opt-reserved)",
      a: scenarioA.estimate.cheapestReservedIaas.total,
      b: scenarioB.estimate.cheapestReservedIaas.total,
    },
    {
      label: "PaaS",
      symbol: "▲",
      color: "var(--opt-paas)",
      a: scenarioA.estimate.paas.total,
      b: scenarioB.estimate.paas.total,
    },
    {
      label: "SaaS",
      symbol: "●",
      color: "var(--opt-saas)",
      a: scenarioA.estimate.saas.total,
      b: scenarioB.estimate.saas.total,
    },
    {
      label: "On-premise",
      symbol: "⬟",
      color: "var(--opt-onprem)",
      a: scenarioA.estimate.onPremise.total,
      b: scenarioB.estimate.onPremise.total,
    },
  ];

  const simA = scenarioA.estimate.cheapestOnDemandIaas.simulation;
  const simB = scenarioB.estimate.cheapestOnDemandIaas.simulation;

  return (
    <div className="space-y-6">
      {/* Side-by-side summary cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {[
          { tag: "Scenario A", s: scenarioA, color: "var(--opt-ondemand)" },
          { tag: "Scenario B", s: scenarioB, color: "var(--opt-paas)" },
        ].map(({ tag, s, color }) => (
          <div
            key={tag}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
            style={{ borderTopWidth: "4px", borderTopColor: color }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-bold" style={{ color }}>
                {tag}
              </span>
              <Link
                href={`/scenario/${s.id}`}
                className="text-xs font-medium text-[var(--accent)] hover:underline"
              >
                Open full view &rarr;
              </Link>
            </div>
            <h2 className="mt-1 text-lg font-bold text-[var(--text)]">{s.title}</h2>
            <p className="mt-2 text-sm text-[var(--text)]">
              <span className="font-semibold">
                {s.recommendation.service.model}
              </span>{" "}
              &middot;{" "}
              <span className="font-semibold">
                {s.recommendation.deployment.model}
              </span>
            </p>
            <p className="mt-1 text-xs text-[var(--muted)]">
              {s.recommendation.service.reason}
            </p>
          </div>
        ))}
      </div>

      {/* Grouped cost comparison chart */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
        <h3 className="text-sm font-semibold text-[var(--text)]">
          Monthly cost side-by-side chart (simulated INR)
        </h3>
        <div className="mt-4 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={costRows} margin={{ top: 8, right: 12, left: 8, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis
                dataKey="label"
                tick={{ fill: "var(--muted)", fontSize: 11 }}
                axisLine={{ stroke: "var(--border)" }}
              />
              <YAxis
                tick={{ fill: "var(--muted)", fontSize: 11 }}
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
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Bar
                dataKey="a"
                name={`A: ${scenarioA.title}`}
                fill="var(--opt-ondemand)"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="b"
                name={`B: ${scenarioB.title}`}
                fill="var(--opt-paas)"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Detailed cost table */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
        <h3 className="text-sm font-semibold text-[var(--text)]">
          Monthly cost difference (simulated)
        </h3>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--muted)]">
                <th className="py-2 pr-3 font-medium">Option</th>
                <th className="py-2 pr-3 font-medium">Scenario A</th>
                <th className="py-2 pr-3 font-medium">Scenario B</th>
                <th className="py-2 font-medium">Change (B − A)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)] font-mono">
              {costRows.map((row) => (
                <tr key={row.label}>
                  <td className="py-2.5 pr-3 font-sans font-semibold text-[var(--text)]">
                    <span
                      aria-hidden="true"
                      className="mr-1.5"
                      style={{ color: row.color }}
                    >
                      {row.symbol}
                    </span>
                    {row.label}
                  </td>
                  <td className="py-2.5 pr-3 text-[var(--text)]">
                    {formatInr(row.a)}
                  </td>
                  <td className="py-2.5 pr-3 text-[var(--text)]">
                    {formatInr(row.b)}
                  </td>
                  <td className="py-2.5 font-semibold text-[var(--muted)]">
                    {formatDelta(row.a, row.b)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Inputs & elasticity comparison */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
        <h3 className="text-sm font-semibold text-[var(--text)]">
          Workload & elasticity metrics
        </h3>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[480px] text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--muted)]">
                <th className="py-2 pr-3 font-medium">Metric</th>
                <th className="py-2 pr-3 font-medium">Scenario A</th>
                <th className="py-2 font-medium">Scenario B</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {[
                ["Users", scenarioA.workload.users, scenarioB.workload.users],
                ["Peak / Avg RPS", `${peakA} / ${avgA}`, `${peakB} / ${avgB}`],
                [
                  "Storage / Data out",
                  `${scenarioA.workload.storageGb} GB / ${scenarioA.workload.dataTransferGb} GB`,
                  `${scenarioB.workload.storageGb} GB / ${scenarioB.workload.dataTransferGb} GB`,
                ],
                ["Flags", getFlags(scenarioA), getFlags(scenarioB)],
                [
                  "Cheapest IaaS peak",
                  `${scenarioA.estimate.cheapestOnDemandIaas.vmName} (${simA.peakRequired})`,
                  `${scenarioB.estimate.cheapestOnDemandIaas.vmName} (${simB.peakRequired})`,
                ],
                ["Over-provisioning waste", `${simA.wastePercent}%`, `${simB.wastePercent}%`],
                [
                  "Money saved by scaling",
                  formatInr(simA.moneySavedByScaling),
                  formatInr(simB.moneySavedByScaling),
                ],
                [
                  "SLA breach hours",
                  `${simA.breachHours.length} (${simA.breachHours.join(", ") || "none"})`,
                  `${simB.breachHours.length} (${simB.breachHours.join(", ") || "none"})`,
                ],
              ].map(([label, valA, valB]) => (
                <tr key={String(label)}>
                  <td className="py-2 pr-3 font-medium text-[var(--muted)]">
                    {label}
                  </td>
                  <td className="py-2 pr-3 font-mono text-[var(--text)]">{valA}</td>
                  <td className="py-2 font-mono text-[var(--text)]">{valB}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
