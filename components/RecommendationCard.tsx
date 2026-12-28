"use client";

import Link from "next/link";
import type {
  DeploymentModel,
  RecommendationResult,
  ServiceModel,
} from "@/lib/types";
import { InfoTooltip } from "./InfoTooltip";

interface RecommendationCardProps {
  recommendation: RecommendationResult;
}

const SERVICE_HELP: Record<ServiceModel, string> = {
  IaaS: "Infrastructure as a Service: you rent virtual machines and manage the operating system and app yourself.",
  PaaS: "Platform as a Service: you deploy your code and the provider handles servers, OS patches, and scaling.",
  SaaS: "Software as a Service: ready-to-use software billed per user per month with no servers to manage.",
};

const DEPLOYMENT_HELP: Record<DeploymentModel, string> = {
  Public: "Shared cloud infrastructure operated by a third-party provider over the internet.",
  Private: "Dedicated infrastructure used only by your organization, often hosted on campus.",
  Hybrid: "Combines on-campus private infrastructure for sensitive data with cloud capacity for traffic spikes.",
  Community: "Cloud infrastructure shared by several colleges with common compliance and audit requirements.",
};

export function RecommendationCard({ recommendation }: RecommendationCardProps) {
  const { service, deployment } = recommendation;

  return (
    <section
      aria-labelledby="recommendation-heading"
      className="rounded-xl border border-[var(--accent)] bg-[var(--surface)] p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
            Recommended architecture
          </p>
          <h2
            id="recommendation-heading"
            className="mt-0.5 text-lg font-bold text-[var(--text)]"
          >
            Best-fit service & deployment models
          </h2>
        </div>
        <Link
          href="/how-we-decide"
          className="text-xs font-medium text-[var(--accent)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          How we decide &rarr;
        </Link>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
              Service model
            </span>
            <span className="rounded border border-[var(--border)] px-2 py-0.5 font-mono text-[11px] text-[var(--muted)]">
              Rule #{service.ruleOrder}
            </span>
          </div>
          <p className="mt-1.5 text-3xl font-extrabold tracking-tight text-[var(--text)]">
            {service.model}
            <InfoTooltip label={service.model} text={SERVICE_HELP[service.model]} />
          </p>
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
            {service.reason}
          </p>
        </div>

        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
              Deployment model
            </span>
            <span className="rounded border border-[var(--border)] px-2 py-0.5 font-mono text-[11px] text-[var(--muted)]">
              Rule #{deployment.ruleOrder}
            </span>
          </div>
          <p className="mt-1.5 text-3xl font-extrabold tracking-tight text-[var(--text)]">
            {deployment.model}
            <InfoTooltip
              label={deployment.model}
              text={DEPLOYMENT_HELP[deployment.model]}
            />
          </p>
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
            {deployment.reason}
          </p>
        </div>
      </div>
    </section>
  );
}
