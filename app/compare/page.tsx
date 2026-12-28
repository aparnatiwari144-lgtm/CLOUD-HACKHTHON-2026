import Link from "next/link";
import { ComparePicker } from "@/components/ComparePicker";
import { CompareView } from "@/components/CompareView";
import {
  DatabaseConfigError,
  getScenarioById,
  listRecentScenarios,
} from "@/lib/db";
import type { SavedScenario, ScenarioSummary } from "@/lib/types";
import { scenarioIdSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ a?: string; b?: string }>;
}) {
  const { a, b } = await searchParams;
  let scenarios: ScenarioSummary[] = [];
  let scenarioA: SavedScenario | null = null;
  let scenarioB: SavedScenario | null = null;
  let errorMessage: string | null = null;

  try {
    scenarios = await listRecentScenarios();
    if (a && scenarioIdSchema.safeParse(a).success) {
      scenarioA = await getScenarioById(a);
    }
    if (b && scenarioIdSchema.safeParse(b).success) {
      scenarioB = await getScenarioById(b);
    }
  } catch (error) {
    if (error instanceof DatabaseConfigError) {
      errorMessage = error.message;
    } else {
      console.error("Compare page load failed:", error);
      errorMessage = "Could not load saved scenarios from the database.";
    }
  }

  const missingRequested = Boolean((a && !scenarioA) || (b && !scenarioB));

  return (
    <div className="space-y-6">
      <section>
        <Link
          href="/"
          className="text-xs font-medium text-[var(--accent)] hover:underline"
        >
          &larr; Back to calculator
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-[var(--text)] sm:text-3xl">
          Compare two scenarios
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Pick any two saved scenarios from Neon Postgres to view costs,
          recommendations, and scaling metrics side by side.
        </p>
      </section>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] p-5 text-sm text-[var(--danger)]"
        >
          <p className="font-semibold">⚠ Database unavailable</p>
          <p className="mt-1">{errorMessage}</p>
        </div>
      ) : (
        <>
          <ComparePicker
            scenarios={scenarios}
            initialA={scenarioA?.id ?? ""}
            initialB={scenarioB?.id ?? ""}
          />

          {missingRequested && (
            <p
              role="alert"
              className="rounded-lg border border-[var(--danger)] bg-[var(--danger-soft)] px-4 py-3 text-xs font-medium text-[var(--danger)]"
            >
              ⚠ One or both scenario IDs in the URL were invalid or not found.
              Please select scenarios from the dropdowns above.
            </p>
          )}

          {scenarioA && scenarioB ? (
            <CompareView scenarioA={scenarioA} scenarioB={scenarioB} />
          ) : (
            scenarios.length > 0 && (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 text-sm text-[var(--muted)]">
                Select both Scenario A and Scenario B above and click{" "}
                <strong className="text-[var(--text)]">Compare</strong> to view
                the side-by-side breakdown.
              </div>
            )
          )}
        </>
      )}
    </div>
  );
}
