import { NextResponse } from "next/server";
import { estimateWorkload } from "@/lib/calculator";
import {
  DatabaseConfigError,
  generateScenarioId,
  insertScenario,
  listRecentScenarios,
} from "@/lib/db";
import { recommendModels } from "@/lib/recommender";
import { extractFieldErrors, saveScenarioSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const scenarios = await listRecentScenarios();
    return NextResponse.json({ scenarios });
  } catch (error) {
    if (error instanceof DatabaseConfigError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("GET /api/scenarios failed:", error);
    return NextResponse.json(
      { error: "Could not load saved scenarios from database." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON." },
      { status: 400 }
    );
  }

  const parsed = saveScenarioSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid scenario input.",
        details: extractFieldErrors(parsed.error),
        issues: parsed.error.issues.map((issue) => issue.message),
      },
      { status: 400 }
    );
  }

  const { workload } = parsed.data;
  const defaultTitle = `Scenario · ${workload.users} users · ${Math.max(...workload.rps)} req/s peak`;
  const title =
    parsed.data.title && parsed.data.title.length > 0
      ? parsed.data.title
      : defaultTitle;

  // Always recompute on the server so stored results cannot be tampered with.
  const estimate = estimateWorkload(workload);
  const recommendation = recommendModels(workload, estimate);
  const id = generateScenarioId();

  try {
    const scenario = await insertScenario(
      id,
      title,
      workload,
      estimate,
      recommendation
    );
    return NextResponse.json(
      {
        id: scenario.id,
        url: `/scenario/${scenario.id}`,
        scenario,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof DatabaseConfigError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("POST /api/scenarios failed:", error);
    return NextResponse.json(
      { error: "Could not save scenario to database." },
      { status: 500 }
    );
  }
}
