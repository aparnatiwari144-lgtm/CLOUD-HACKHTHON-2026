import Link from "next/link";
import { CLOUD_CONFIG } from "@/config/cloud";
import { DEPLOYMENT_RULES, SERVICE_RULES } from "@/lib/recommender";

export default function HowWeDecidePage() {
  return (
    <div className="space-y-8">
      <section>
        <Link
          href="/"
          className="text-xs font-medium text-[var(--accent)] hover:underline"
        >
          &larr; Back to calculator
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-[var(--text)] sm:text-3xl">
          How we decide
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--muted)]">
          Both the recommendation engine and this page read from the exact same
          rule arrays in <code className="font-mono text-[var(--text)]">lib/recommender.ts</code>.
          Rules are checked from top to bottom and the first match wins.
        </p>
      </section>

      <section aria-labelledby="service-rules-heading" className="space-y-3">
        <h2
          id="service-rules-heading"
          className="text-lg font-semibold text-[var(--text)]"
        >
          Service model rules
        </h2>
        <ol className="space-y-3">
          {SERVICE_RULES.map((rule) => (
            <li
              key={rule.id}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-[var(--accent)]">
                  Rule #{rule.order} &middot; {rule.title}
                </span>
                <span className="rounded-md bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--accent)]">
                  &rarr; {rule.outcome}
                </span>
              </div>
              <p className="mt-2 text-sm text-[var(--text)]">
                {rule.conditionText}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="deployment-rules-heading" className="space-y-3">
        <h2
          id="deployment-rules-heading"
          className="text-lg font-semibold text-[var(--text)]"
        >
          Deployment model rules
        </h2>
        <ol className="space-y-3">
          {DEPLOYMENT_RULES.map((rule) => (
            <li
              key={rule.id}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-[var(--accent)]">
                  Rule #{rule.order} &middot; {rule.title}
                </span>
                <span className="rounded-md bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--accent)]">
                  &rarr; {rule.outcome}
                </span>
              </div>
              <p className="mt-2 text-sm text-[var(--text)]">
                {rule.conditionText}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section
        aria-labelledby="params-heading"
        className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
      >
        <h2
          id="params-heading"
          className="text-base font-semibold text-[var(--text)]"
        >
          Shared system parameters (<code className="font-mono text-sm">config/cloud.ts</code>)
        </h2>
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-3">
            <dt className="text-xs text-[var(--muted)]">Target utilization</dt>
            <dd className="mt-0.5 font-mono text-lg font-bold text-[var(--text)]">
              {Math.round(CLOUD_CONFIG.targetUtilization * 100)}%
            </dd>
          </div>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-3">
            <dt className="text-xs text-[var(--muted)]">Scale-up delay</dt>
            <dd className="mt-0.5 font-mono text-lg font-bold text-[var(--text)]">
              {CLOUD_CONFIG.scaleUpDelayHours} hour
            </dd>
          </div>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-3">
            <dt className="text-xs text-[var(--muted)]">Hybrid peak threshold</dt>
            <dd className="mt-0.5 font-mono text-lg font-bold text-[var(--text)]">
              {CLOUD_CONFIG.hybridPeakMultiplier}&times; avg RPS
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
