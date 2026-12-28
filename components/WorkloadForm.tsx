"use client";

import { useState } from "react";
import { CLOUD_CONFIG } from "@/config/cloud";
import { WORKLOAD_TEMPLATES } from "@/lib/templates";
import type { WorkloadInput } from "@/lib/types";
import {
  extractFieldErrors,
  workloadSchema,
  type WorkloadFieldErrors,
} from "@/lib/validation";
import { InfoTooltip } from "./InfoTooltip";
import { TrafficCurveEditor } from "./TrafficCurveEditor";

interface WorkloadFormProps {
  value: WorkloadInput;
  onChange: (next: WorkloadInput) => void;
  onSubmit: (validated: WorkloadInput) => void;
}

const STEPS = [
  { id: 0, label: "Workload" },
  { id: 1, label: "Data & compliance" },
  { id: 2, label: "Review" },
] as const;

export function WorkloadForm({ value, onChange, onSubmit }: WorkloadFormProps) {
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<WorkloadFieldErrors>({});
  const [activeTemplate, setActiveTemplate] = useState<string>("college-erp");

  const peakRps = Math.max(...value.rps);
  const avgRps = Math.round(
    value.rps.reduce((sum, n) => sum + n, 0) / value.rps.length
  );

  function updateField<K extends keyof WorkloadInput>(
    key: K,
    fieldValue: WorkloadInput[K]
  ) {
    const next = { ...value, [key]: fieldValue };
    onChange(next);
    if (key === "rps") setActiveTemplate("custom");
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  }

  function applyTemplate(templateId: string) {
    const template = WORKLOAD_TEMPLATES.find((t) => t.id === templateId);
    if (!template) return;
    setActiveTemplate(templateId);
    setErrors({});
    onChange({
      ...template.workload,
      rps: [...template.workload.rps],
    });
  }

  function validateStep(targetStep: number): boolean {
    const parsed = workloadSchema.safeParse(value);
    if (parsed.success) {
      setErrors({});
      return true;
    }

    const allErrors = extractFieldErrors(parsed.error);
    if (targetStep === 0) {
      const stepErrors: WorkloadFieldErrors = {};
      if (allErrors.users) stepErrors.users = allErrors.users;
      if (allErrors.rps) stepErrors.rps = allErrors.rps;
      setErrors(stepErrors);
      return Object.keys(stepErrors).length === 0;
    }
    if (targetStep === 1) {
      const stepErrors: WorkloadFieldErrors = {};
      if (allErrors.storageGb) stepErrors.storageGb = allErrors.storageGb;
      if (allErrors.dataTransferGb) {
        stepErrors.dataTransferGb = allErrors.dataTransferGb;
      }
      setErrors(stepErrors);
      return Object.keys(stepErrors).length === 0;
    }

    setErrors(allErrors);
    return false;
  }

  function handleNext() {
    if (!validateStep(step)) return;
    setStep((prev) => Math.min(STEPS.length - 1, prev + 1));
  }

  function handleBack() {
    setStep((prev) => Math.max(0, prev - 1));
  }

  function handleFinalSubmit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = workloadSchema.safeParse(value);
    if (!parsed.success) {
      setErrors(extractFieldErrors(parsed.error));
      return;
    }
    setErrors({});
    onSubmit(parsed.data);
  }

  const progressPercent = ((step + 1) / STEPS.length) * 100;

  return (
    <form
      onSubmit={handleFinalSubmit}
      noValidate
      className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6"
    >
      {/* One-click templates */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
        <div>
          <h2 className="text-sm font-semibold text-[var(--text)]">
            Start from a template
          </h2>
          <p className="text-xs text-[var(--muted)]">
            Load a realistic 24-hour curve in one click, then tweak anything.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {WORKLOAD_TEMPLATES.map((template) => {
            const isSelected = activeTemplate === template.id;
            return (
              <button
                key={template.id}
                type="button"
                onClick={() => applyTemplate(template.id)}
                className={`rounded-md border px-3 py-1.5 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                  isSelected
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "border-[var(--border)] bg-[var(--surface-raised)] text-[var(--text)] hover:border-[var(--accent)]"
                }`}
              >
                {isSelected ? "● " : ""}
                {template.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Three-step progress bar */}
      <nav aria-label="Form progress" className="mb-6">
        <ol className="grid grid-cols-3 gap-2">
          {STEPS.map((item) => {
            const isCurrent = step === item.id;
            const isDone = step > item.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => setStep(item.id)}
                  aria-current={isCurrent ? "step" : undefined}
                  className={`flex w-full flex-col items-start rounded-md border px-2.5 py-2 text-left text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] sm:flex-row sm:items-center sm:gap-2 ${
                    isCurrent
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text)]"
                      : isDone
                        ? "border-[var(--border)] bg-[var(--surface-raised)] text-[var(--success)]"
                        : "border-[var(--border)] bg-[var(--surface-raised)] text-[var(--muted)]"
                  }`}
                >
                  <span className="font-mono font-bold">
                    {isDone ? "✓" : item.id + 1}
                  </span>
                  <span className="truncate font-medium">{item.label}</span>
                </button>
              </li>
            );
          })}
        </ol>
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-raised)]">
          <div
            className="h-full bg-[var(--accent)] transition-all duration-200"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </nav>

      {/* Step 1: Workload */}
      {step === 0 && (
        <section aria-labelledby="step-workload-heading" className="space-y-5">
          <div>
            <h3
              id="step-workload-heading"
              className="text-lg font-semibold text-[var(--text)]"
            >
              1. Workload & 24-hour traffic
            </h3>
            <p className="mt-0.5 text-sm text-[var(--muted)]">
              Enter your active user count and expected requests per second (RPS)
              <InfoTooltip
                label="RPS"
                text="Requests per second: how many API or page requests arrive at your app every second during that hour."
              />
              for each hour of the day.
            </p>
          </div>

          <div className="max-w-xs">
            <label
              htmlFor="workload-users"
              className="block text-sm font-medium text-[var(--text)]"
            >
              Active users
            </label>
            <input
              id="workload-users"
              type="number"
              min={CLOUD_CONFIG.limits.minUsers}
              max={CLOUD_CONFIG.limits.maxUsers}
              step={1}
              value={Number.isNaN(value.users) ? "" : value.users}
              onChange={(e) =>
                updateField(
                  "users",
                  e.target.value === "" ? NaN : Number(e.target.value)
                )
              }
              aria-invalid={Boolean(errors.users)}
              className="mt-1.5 w-full rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-base font-semibold text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            />
            {errors.users && (
              <p role="alert" className="mt-1 text-xs font-medium text-[var(--danger)]">
                ⚠ {errors.users}
              </p>
            )}
          </div>

          <TrafficCurveEditor
            rps={value.rps}
            onChange={(nextRps) => updateField("rps", nextRps)}
            error={errors.rps}
          />
        </section>
      )}

      {/* Step 2: Data and compliance */}
      {step === 1 && (
        <section aria-labelledby="step-data-heading" className="space-y-5">
          <div>
            <h3
              id="step-data-heading"
              className="text-lg font-semibold text-[var(--text)]"
            >
              2. Data & compliance
            </h3>
            <p className="mt-0.5 text-sm text-[var(--muted)]">
              Storage and outbound transfer apply to every pricing option. The
              switches below guide the service and deployment recommendation.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="workload-storage"
                className="block text-sm font-medium text-[var(--text)]"
              >
                Storage (GB / month)
                <InfoTooltip
                  label="Storage"
                  text={`Persistent disk or database storage used each month. Billed at ₹${CLOUD_CONFIG.storagePerGbMonth} per GB-month.`}
                />
              </label>
              <input
                id="workload-storage"
                type="number"
                min={CLOUD_CONFIG.limits.minStorageGb}
                max={CLOUD_CONFIG.limits.maxStorageGb}
                step={1}
                value={Number.isNaN(value.storageGb) ? "" : value.storageGb}
                onChange={(e) =>
                  updateField(
                    "storageGb",
                    e.target.value === "" ? NaN : Number(e.target.value)
                  )
                }
                aria-invalid={Boolean(errors.storageGb)}
                className="mt-1.5 w-full rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-base font-semibold text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
              />
              {errors.storageGb && (
                <p role="alert" className="mt-1 text-xs font-medium text-[var(--danger)]">
                  ⚠ {errors.storageGb}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="workload-transfer"
                className="block text-sm font-medium text-[var(--text)]"
              >
                Data transfer out (GB / month)
                <InfoTooltip
                  label="Data transfer out"
                  text={`Data sent from your servers to users on the internet each month. Billed at ₹${CLOUD_CONFIG.dataTransferPerGb} per GB.`}
                />
              </label>
              <input
                id="workload-transfer"
                type="number"
                min={CLOUD_CONFIG.limits.minTransferGb}
                max={CLOUD_CONFIG.limits.maxTransferGb}
                step={1}
                value={
                  Number.isNaN(value.dataTransferGb) ? "" : value.dataTransferGb
                }
                onChange={(e) =>
                  updateField(
                    "dataTransferGb",
                    e.target.value === "" ? NaN : Number(e.target.value)
                  )
                }
                aria-invalid={Boolean(errors.dataTransferGb)}
                className="mt-1.5 w-full rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 font-mono text-base font-semibold text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
              />
              {errors.dataTransferGb && (
                <p role="alert" className="mt-1 text-xs font-medium text-[var(--danger)]">
                  ⚠ {errors.dataTransferGb}
                </p>
              )}
            </div>
          </div>

          <fieldset className="space-y-3">
            <legend className="text-sm font-medium text-[var(--text)]">
              Control & residency requirements
            </legend>

            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-3.5 hover:border-[var(--accent)]">
              <input
                type="checkbox"
                checked={value.needsOsControl}
                onChange={(e) => updateField("needsOsControl", e.target.checked)}
                className="mt-1 h-4 w-4 accent-[var(--accent)]"
              />
              <span>
                <span className="text-sm font-semibold text-[var(--text)]">
                  Needs OS-level control
                  <InfoTooltip
                    label="OS-level control"
                    text="Turn on if you must install custom system packages, tweak kernel settings, or manage the operating system directly (points toward IaaS)."
                  />
                </span>
                <span className="mt-0.5 block text-xs text-[var(--muted)]">
                  You need SSH/root access or custom system software on the server.
                </span>
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-3.5 hover:border-[var(--accent)]">
              <input
                type="checkbox"
                checked={value.dataMustStayOnCampus}
                onChange={(e) =>
                  updateField("dataMustStayOnCampus", e.target.checked)
                }
                className="mt-1 h-4 w-4 accent-[var(--accent)]"
              />
              <span>
                <span className="text-sm font-semibold text-[var(--text)]">
                  Data must stay on campus
                  <InfoTooltip
                    label="On-campus data residency"
                    text="Required when college policy or law forbids storing sensitive student or research data on a public cloud provider (points to Private or Hybrid)."
                  />
                </span>
                <span className="mt-0.5 block text-xs text-[var(--muted)]">
                  Sensitive records cannot leave college-controlled servers.
                </span>
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-3.5 hover:border-[var(--accent)]">
              <input
                type="checkbox"
                checked={value.sharedCompliance}
                onChange={(e) =>
                  updateField("sharedCompliance", e.target.checked)
                }
                className="mt-1 h-4 w-4 accent-[var(--accent)]"
              />
              <span>
                <span className="text-sm font-semibold text-[var(--text)]">
                  Shared with other colleges with common compliance needs
                  <InfoTooltip
                    label="Community cloud compliance"
                    text="Turn on when multiple colleges share infrastructure under the same regulations or audit rules (points to Community deployment)."
                  />
                </span>
                <span className="mt-0.5 block text-xs text-[var(--muted)]">
                  Several partner institutions will co-use this app under shared rules.
                </span>
              </span>
            </label>
          </fieldset>
        </section>
      )}

      {/* Step 3: Review */}
      {step === 2 && (
        <section aria-labelledby="step-review-heading" className="space-y-5">
          <div>
            <h3
              id="step-review-heading"
              className="text-lg font-semibold text-[var(--text)]"
            >
              3. Review your workload
            </h3>
            <p className="mt-0.5 text-sm text-[var(--muted)]">
              Double-check your inputs before calculating simulated costs.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                  Workload
                </h4>
                <button
                  type="button"
                  onClick={() => setStep(0)}
                  className="text-xs font-medium text-[var(--accent)] hover:underline"
                >
                  Edit
                </button>
              </div>
              <dl className="mt-3 space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-[var(--muted)]">Active users</dt>
                  <dd className="font-mono font-semibold text-[var(--text)]">
                    {Number.isNaN(value.users) ? "—" : value.users}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[var(--muted)]">Peak traffic</dt>
                  <dd className="font-mono font-semibold text-[var(--text)]">
                    {peakRps} req/s
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[var(--muted)]">Average traffic</dt>
                  <dd className="font-mono font-semibold text-[var(--text)]">
                    {avgRps} req/s
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                  Data & compliance
                </h4>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs font-medium text-[var(--accent)] hover:underline"
                >
                  Edit
                </button>
              </div>
              <dl className="mt-3 space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-[var(--muted)]">Storage</dt>
                  <dd className="font-mono font-semibold text-[var(--text)]">
                    {Number.isNaN(value.storageGb) ? "—" : `${value.storageGb} GB`}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[var(--muted)]">Data out</dt>
                  <dd className="font-mono font-semibold text-[var(--text)]">
                    {Number.isNaN(value.dataTransferGb)
                      ? "—"
                      : `${value.dataTransferGb} GB`}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--muted)]">Flags</dt>
                  <dd className="text-right font-medium text-[var(--text)]">
                    {[
                      value.needsOsControl && "OS control",
                      value.dataMustStayOnCampus && "On-campus",
                      value.sharedCompliance && "Shared compliance",
                    ]
                      .filter(Boolean)
                      .join(", ") || "None"}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {Object.values(errors).some(Boolean) && (
            <div
              role="alert"
              className="rounded-lg border border-[var(--danger)] bg-[var(--danger-soft)] p-3 text-sm text-[var(--danger)]"
            >
              <p className="font-semibold">⚠ Please fix these inputs first:</p>
              <ul className="mt-1 list-inside list-disc space-y-0.5 text-xs">
                {Object.values(errors)
                  .filter(Boolean)
                  .map((message) => (
                    <li key={message}>{message}</li>
                  ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* Navigation buttons */}
      <div className="mt-6 flex items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
        <button
          type="button"
          onClick={handleBack}
          disabled={step === 0}
          className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-4 py-2 text-sm font-medium text-[var(--text)] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          Back
        </button>

        {step < STEPS.length - 1 ? (
          <button
            type="button"
            onClick={handleNext}
            className="rounded-md bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-slate-950 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            Next: {STEPS[step + 1].label}
          </button>
        ) : (
          <button
            type="submit"
            className="rounded-md bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-slate-950 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            Validate & preview workload
          </button>
        )}
      </div>
    </form>
  );
}
