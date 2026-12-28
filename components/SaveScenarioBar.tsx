"use client";

import Link from "next/link";
import { useState } from "react";
import type { WorkloadInput } from "@/lib/types";
import { CopyShareLink } from "./CopyShareLink";

interface SaveScenarioBarProps {
  workload: WorkloadInput;
}

/** Lets users save the current workload to Neon Postgres and get a shareable URL. */
export function SaveScenarioBar({ workload }: SaveScenarioBarProps) {
  const [title, setTitle] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedPath, setSavedPath] = useState<string | null>(null);

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSavedPath(null);

    try {
      const response = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim() || undefined,
          workload,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Could not save scenario.");
        return;
      }
      setSavedPath(data.url);
    } catch {
      setError("Network error while saving scenario. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section
      aria-labelledby="save-scenario-heading"
      className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            id="save-scenario-heading"
            className="text-sm font-semibold text-[var(--text)]"
          >
            Save & share this scenario
          </h2>
          <p className="text-xs text-[var(--muted)]">
            Stores your current inputs and simulated results in Neon Postgres
            with a random shareable URL.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center"
      >
        <input
          type="text"
          maxLength={80}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Optional name (e.g. ABES ERP peak exam week)"
          aria-label="Scenario name"
          className="flex-1 rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 text-sm text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
        />
        <button
          type="submit"
          disabled={saving}
          className="shrink-0 rounded-md bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-slate-950 hover:opacity-90 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          {saving ? "Saving..." : "Save & get share link"}
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-3 text-xs font-medium text-[var(--danger)]">
          ⚠ {error}
        </p>
      )}

      {savedPath && (
        <div
          role="status"
          className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--success)] bg-[var(--success-soft)] p-3"
        >
          <p className="text-xs font-semibold text-[var(--success)]">
            ✓ Saved! Shareable link:{" "}
            <Link
              href={savedPath}
              className="font-mono underline hover:opacity-80"
            >
              {savedPath}
            </Link>
          </p>
          <div className="flex items-center gap-2">
            <CopyShareLink path={savedPath} />
            <Link
              href={savedPath}
              className="rounded-md bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-slate-950 hover:opacity-90"
            >
              Open scenario
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
