"use client";

import { useState } from "react";
import type { WorkloadInput } from "@/lib/types";

interface AiWorkloadFillProps {
  onFill: (workload: WorkloadInput) => void;
}

const EXAMPLE_TEXT =
  "College attendance portal for 250 users, peak 320 req/s during morning classes, 80 GB storage, 150 GB transfer out, data must stay on campus.";

/** Optional Bonus 4: fills the 3-step form from plain English using a server-side free HF token. */
export function AiWorkloadFill({ onFill }: AiWorkloadFillProps) {
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  async function handleParse(event: React.FormEvent) {
    event.preventDefault();
    if (!description.trim()) return;

    setLoading(true);
    setMessage(null);

    try {
      const response = await fetch("/api/parse-workload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description }),
      });
      const data = await response.json();

      if (!response.ok) {
        setMessage({
          type: "error",
          text: data.error ?? "Could not auto-fill from that description.",
        });
        return;
      }

      onFill(data.workload);
      setMessage({
        type: "ok",
        text: "✓ Form auto-filled from your description! Review or adjust any value below.",
      });
    } catch {
      setMessage({
        type: "error",
        text: "Network error while contacting the AI helper. Manual entry still works normally.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      aria-labelledby="ai-fill-heading"
      className="no-print rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="ai-fill-heading" className="text-sm font-semibold text-[var(--text)]">
            Describe in plain English{" "}
            <span className="ml-1 rounded border border-[var(--border)] px-1.5 py-0.5 text-[10px] font-medium uppercase text-[var(--muted)]">
              Optional AI
            </span>
          </h2>
          <p className="text-xs text-[var(--muted)]">
            Uses a free, server-side Hugging Face token (no card). Everything works without it.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDescription(EXAMPLE_TEXT)}
          className="text-xs font-medium text-[var(--accent)] hover:underline"
        >
          Try example
        </button>
      </div>

      <form onSubmit={handleParse} className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="e.g. Food delivery startup for 120 users, spikes at lunch and dinner..."
          aria-label="Describe your workload in plain English"
          className="flex-1 rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 text-sm text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || description.trim().length < 10}
          className="shrink-0 rounded-md border border-[var(--accent)] bg-[var(--accent-soft)] px-4 py-2 text-sm font-semibold text-[var(--accent)] hover:opacity-90 disabled:opacity-40"
        >
          {loading ? "Filling..." : "Auto-fill form"}
        </button>
      </form>

      {message && (
        <p
          role={message.type === "error" ? "alert" : "status"}
          className={`mt-2 text-xs font-medium ${
            message.type === "ok" ? "text-[var(--success)]" : "text-[var(--danger)]"
          }`}
        >
          {message.type === "error" ? "⚠ " : ""}
          {message.text}
        </p>
      )}
    </section>
  );
}
