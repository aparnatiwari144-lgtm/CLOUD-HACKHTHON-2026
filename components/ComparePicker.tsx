"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ScenarioSummary } from "@/lib/types";

interface ComparePickerProps {
  scenarios: ScenarioSummary[];
  initialA?: string;
  initialB?: string;
}

/** Dropdown picker for selecting two saved scenarios and navigating to /compare?a=&b=. */
export function ComparePicker({
  scenarios,
  initialA = "",
  initialB = "",
}: ComparePickerProps) {
  const router = useRouter();
  const [a, setA] = useState(initialA);
  const [b, setB] = useState(initialB);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!a || !b) return;
    router.push(`/compare?a=${encodeURIComponent(a)}&b=${encodeURIComponent(b)}`);
  }

  if (scenarios.length === 0) {
    return (
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 text-sm text-[var(--muted)]">
        <p className="font-semibold text-[var(--text)]">No saved scenarios yet</p>
        <p className="mt-1">
          Save at least two scenarios on the calculator page, then come back to
          compare them side by side.
        </p>
        <Link
          href="/"
          className="mt-3 inline-block rounded-md bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-slate-950"
        >
          Go to calculator
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
    >
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <label className="block text-xs">
          <span className="font-semibold text-[var(--text)]">Scenario A</span>
          <select
            value={a}
            onChange={(e) => setA(e.target.value)}
            required
            className="mt-1 w-full rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="">Choose Scenario A...</option>
            {scenarios.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title} ({s.serviceModel} / {s.deploymentModel})
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs">
          <span className="font-semibold text-[var(--text)]">Scenario B</span>
          <select
            value={b}
            onChange={(e) => setB(e.target.value)}
            required
            className="mt-1 w-full rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="">Choose Scenario B...</option>
            {scenarios.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title} ({s.serviceModel} / {s.deploymentModel})
              </option>
            ))}
          </select>
        </label>

        <button
          type="submit"
          disabled={!a || !b}
          className="rounded-md bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-slate-950 hover:opacity-90 disabled:opacity-40"
        >
          Compare
        </button>
      </div>
    </form>
  );
}
