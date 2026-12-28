"use client";

import { CLOUD_CONFIG } from "@/config/cloud";

interface WhatIfSlidersProps {
  users: number;
  storageGb: number;
  dataTransferGb: number;
  trafficMultiplier: number;
  onUsersChange: (users: number) => void;
  onStorageChange: (storageGb: number) => void;
  onTransferChange: (dataTransferGb: number) => void;
  onTrafficMultiplierChange: (multiplier: number) => void;
  onReset: () => void;
}

/** Live "what if" sliders that update recommendations, costs, and charts instantly. */
export function WhatIfSliders({
  users,
  storageGb,
  dataTransferGb,
  trafficMultiplier,
  onUsersChange,
  onStorageChange,
  onTransferChange,
  onTrafficMultiplierChange,
  onReset,
}: WhatIfSlidersProps) {
  const safeUsers = Number.isNaN(users) ? CLOUD_CONFIG.limits.minUsers : users;
  const safeStorage = Number.isNaN(storageGb) ? 0 : storageGb;
  const safeTransfer = Number.isNaN(dataTransferGb) ? 0 : dataTransferGb;

  return (
    <section
      aria-labelledby="whatif-heading"
      className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            id="whatif-heading"
            className="text-sm font-semibold text-[var(--text)]"
          >
            What-if sliders
          </h2>
          <p className="text-xs text-[var(--muted)]">
            Drag to test traffic spikes or growth. Every number updates live.
          </p>
        </div>
        {trafficMultiplier !== 1 && (
          <button
            type="button"
            onClick={onReset}
            className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 py-1 text-xs font-medium text-[var(--accent)] hover:border-[var(--accent)]"
          >
            Reset multiplier ({trafficMultiplier.toFixed(2)}&times;)
          </button>
        )}
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block space-y-1.5">
          <span className="flex justify-between text-xs">
            <span className="font-medium text-[var(--muted)]">Users</span>
            <span className="font-mono font-semibold text-[var(--text)]">
              {safeUsers}
            </span>
          </span>
          <input
            type="range"
            min={CLOUD_CONFIG.limits.minUsers}
            max={1000}
            step={5}
            value={Math.min(1000, safeUsers)}
            onChange={(e) => onUsersChange(Number(e.target.value))}
            className="w-full accent-[var(--accent)]"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="flex justify-between text-xs">
            <span className="font-medium text-[var(--muted)]">Traffic scale</span>
            <span className="font-mono font-semibold text-[var(--text)]">
              {trafficMultiplier.toFixed(2)}&times;
            </span>
          </span>
          <input
            type="range"
            min={0.25}
            max={3}
            step={0.25}
            value={trafficMultiplier}
            onChange={(e) => onTrafficMultiplierChange(Number(e.target.value))}
            className="w-full accent-[var(--accent)]"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="flex justify-between text-xs">
            <span className="font-medium text-[var(--muted)]">Storage (GB)</span>
            <span className="font-mono font-semibold text-[var(--text)]">
              {safeStorage} GB
            </span>
          </span>
          <input
            type="range"
            min={0}
            max={2000}
            step={10}
            value={Math.min(2000, safeStorage)}
            onChange={(e) => onStorageChange(Number(e.target.value))}
            className="w-full accent-[var(--accent)]"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="flex justify-between text-xs">
            <span className="font-medium text-[var(--muted)]">Data out (GB)</span>
            <span className="font-mono font-semibold text-[var(--text)]">
              {safeTransfer} GB
            </span>
          </span>
          <input
            type="range"
            min={0}
            max={2000}
            step={10}
            value={Math.min(2000, safeTransfer)}
            onChange={(e) => onTransferChange(Number(e.target.value))}
            className="w-full accent-[var(--accent)]"
          />
        </label>
      </div>
    </section>
  );
}
