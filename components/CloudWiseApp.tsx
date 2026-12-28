"use client";

import { useMemo, useState } from "react";
import { CLOUD_CONFIG } from "@/config/cloud";
import { estimateWorkload } from "@/lib/calculator";
import { recommendModels } from "@/lib/recommender";
import { DEFAULT_WORKLOAD } from "@/lib/templates";
import type { WorkloadInput } from "@/lib/types";
import { workloadSchema } from "@/lib/validation";
import { AiWorkloadFill } from "./AiWorkloadFill";
import { BreakevenChart } from "./BreakevenChart";
import { CostComparison } from "./CostComparison";
import { ElasticityChart } from "./ElasticityChart";
import { MixedPlanCard } from "./MixedPlanCard";
import { PrintReportButton } from "./PrintReportButton";
import { RecommendationCard } from "./RecommendationCard";
import { SaveScenarioBar } from "./SaveScenarioBar";
import { WhatIfSliders } from "./WhatIfSliders";
import { WorkloadForm } from "./WorkloadForm";

/** Holds the live workload draft and updates results instantly using pure lib/ functions. */
export function CloudWiseApp() {
  const [workload, setWorkload] = useState<WorkloadInput>({
    ...DEFAULT_WORKLOAD,
    rps: [...DEFAULT_WORKLOAD.rps],
  });
  const [trafficMultiplier, setTrafficMultiplier] = useState(1);

  const liveResult = useMemo(() => {
    const scaledRps = workload.rps.map((value) =>
      Math.min(
        CLOUD_CONFIG.limits.maxRps,
        Math.round(value * trafficMultiplier)
      )
    );
    const effectiveWorkload: WorkloadInput = { ...workload, rps: scaledRps };
    const parsed = workloadSchema.safeParse(effectiveWorkload);
    if (!parsed.success) return null;

    const estimate = estimateWorkload(parsed.data);
    const recommendation = recommendModels(parsed.data, estimate);
    return { workload: parsed.data, estimate, recommendation };
  }, [workload, trafficMultiplier]);

  function handleFormSubmit(validated: WorkloadInput) {
    setWorkload(validated);
    const target = document.getElementById("results-section");
    target?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <div className="space-y-6">
      <section>
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
          25VA302 &middot; Problem 2 &middot; ABES Cloud Advisor
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--text)] sm:text-3xl">
          Find the right cloud model in under a minute
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--muted)]">
          Describe your users, 24-hour traffic curve, and compliance needs.
          Every price is simulated from the fictional ABES Cloud rate card.
        </p>
      </section>

      <div className="no-print space-y-6">
        <AiWorkloadFill
          onFill={(filled) => {
            setTrafficMultiplier(1);
            setWorkload(filled);
          }}
        />
        <WorkloadForm
          value={workload}
          onChange={setWorkload}
          onSubmit={handleFormSubmit}
        />

        <WhatIfSliders
          users={workload.users}
          storageGb={workload.storageGb}
          dataTransferGb={workload.dataTransferGb}
          trafficMultiplier={trafficMultiplier}
          onUsersChange={(users) => setWorkload((prev) => ({ ...prev, users }))}
          onStorageChange={(storageGb) =>
            setWorkload((prev) => ({ ...prev, storageGb }))
          }
          onTransferChange={(dataTransferGb) =>
            setWorkload((prev) => ({ ...prev, dataTransferGb }))
          }
          onTrafficMultiplierChange={setTrafficMultiplier}
          onReset={() => setTrafficMultiplier(1)}
        />
      </div>

      <div id="results-section" className="space-y-6 scroll-mt-6">
        {liveResult ? (
          <>
            <div className="no-print flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--muted)]">
                Live simulated results
              </span>
              <PrintReportButton />
            </div>
            <div className="no-print">
              <SaveScenarioBar workload={liveResult.workload} />
            </div>
            <RecommendationCard recommendation={liveResult.recommendation} />
            <CostComparison estimate={liveResult.estimate} />
            <ElasticityChart estimate={liveResult.estimate} />
            <MixedPlanCard estimate={liveResult.estimate} />
            <BreakevenChart estimate={liveResult.estimate} />
          </>
        ) : (
          <div
            role="status"
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-sm text-[var(--muted)]"
          >
            Fix the highlighted input fields above to see your live
            recommendation and cost comparison.
          </div>
        )}
      </div>
    </div>
  );
}
