import Link from "next/link";
import { BreakevenChart } from "@/components/BreakevenChart";
import { CopyShareLink } from "@/components/CopyShareLink";
import { CostComparison } from "@/components/CostComparison";
import { ElasticityChart } from "@/components/ElasticityChart";
import { MixedPlanCard } from "@/components/MixedPlanCard";
import { PrintReportButton } from "@/components/PrintReportButton";
import { RecommendationCard } from "@/components/RecommendationCard";
import { DatabaseConfigError, getScenarioById } from "@/lib/db";
import { scenarioIdSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export default async function ScenarioPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const parsedId = scenarioIdSchema.safeParse(id);

  if (!parsedId.success) {
    return (
      <div className="rounded-xl border border-[var(--danger)] bg-[var(--surface)] p-6">
        <h1 className="text-xl font-bold text-[var(--text)]">
          Invalid scenario link
        </h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          This URL does not match a valid CloudWise scenario ID.
        </p>
        <Link
          href="/"
          className="mt-4 inline-block rounded-md bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-slate-950"
        >
          Back to calculator
        </Link>
      </div>
    );
  }

  let scenario = null;
  let dbError: string | null = null;

  try {
    scenario = await getScenarioById(parsedId.data);
  } catch (error) {
    if (error instanceof DatabaseConfigError) {
      dbError = error.message;
    } else {
      console.error("Scenario page load failed:", error);
      dbError = "Could not load this scenario from the database right now.";
    }
  }

  if (dbError) {
    return (
      <div className="rounded-xl border border-[var(--danger)] bg-[var(--surface)] p-6">
        <h1 className="text-xl font-bold text-[var(--text)]">
          Database unavailable
        </h1>
        <p className="mt-2 text-sm text-[var(--muted)]">{dbError}</p>
        <Link
          href="/"
          className="mt-4 inline-block rounded-md bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-slate-950"
        >
          Back to calculator
        </Link>
      </div>
    );
  }

  if (!scenario) {
    return (
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <h1 className="text-xl font-bold text-[var(--text)]">
          Scenario not found
        </h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          No saved scenario exists with ID{" "}
          <code className="font-mono text-[var(--text)]">{parsedId.data}</code>.
        </p>
        <Link
          href="/"
          className="mt-4 inline-block rounded-md bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-slate-950"
        >
          Create a new scenario
        </Link>
      </div>
    );
  }

  const peakRps = Math.max(...scenario.workload.rps);
  const avgRps = Math.round(
    scenario.workload.rps.reduce((sum, n) => sum + n, 0) /
      scenario.workload.rps.length
  );

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Link
              href="/"
              className="text-xs font-medium text-[var(--accent)] hover:underline"
            >
              &larr; Back to calculator
            </Link>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--text)]">
              {scenario.title}
            </h1>
            <p className="mt-1 font-mono text-xs text-[var(--muted)]">
              ID: {scenario.id} &middot; Saved{" "}
              {new Date(scenario.createdAt).toLocaleString("en-IN")}
            </p>
          </div>
          <div className="no-print flex flex-wrap items-center gap-2">
            <PrintReportButton />
            <CopyShareLink path={`/scenario/${scenario.id}`} />
            <Link
              href={`/compare?a=${scenario.id}`}
              className="rounded-md bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-slate-950 hover:opacity-90"
            >
              Compare scenario
            </Link>
          </div>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-2 text-xs sm:grid-cols-5">
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-2.5">
            <dt className="text-[var(--muted)]">Users</dt>
            <dd className="mt-0.5 font-mono text-sm font-bold text-[var(--text)]">
              {scenario.workload.users}
            </dd>
          </div>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-2.5">
            <dt className="text-[var(--muted)]">Peak / Avg RPS</dt>
            <dd className="mt-0.5 font-mono text-sm font-bold text-[var(--text)]">
              {peakRps} / {avgRps}
            </dd>
          </div>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-2.5">
            <dt className="text-[var(--muted)]">Storage</dt>
            <dd className="mt-0.5 font-mono text-sm font-bold text-[var(--text)]">
              {scenario.workload.storageGb} GB
            </dd>
          </div>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-2.5">
            <dt className="text-[var(--muted)]">Data out</dt>
            <dd className="mt-0.5 font-mono text-sm font-bold text-[var(--text)]">
              {scenario.workload.dataTransferGb} GB
            </dd>
          </div>
          <div className="col-span-2 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-2.5 sm:col-span-1">
            <dt className="text-[var(--muted)]">Flags</dt>
            <dd className="mt-0.5 font-medium text-[var(--text)]">
              {[
                scenario.workload.needsOsControl && "OS",
                scenario.workload.dataMustStayOnCampus && "On-campus",
                scenario.workload.sharedCompliance && "Community",
              ]
                .filter(Boolean)
                .join(", ") || "None"}
            </dd>
          </div>
        </dl>
      </section>

      <RecommendationCard recommendation={scenario.recommendation} />
      <CostComparison estimate={scenario.estimate} />
      <ElasticityChart estimate={scenario.estimate} />
      <MixedPlanCard estimate={scenario.estimate} />
      <BreakevenChart estimate={scenario.estimate} />
    </div>
  );
}
