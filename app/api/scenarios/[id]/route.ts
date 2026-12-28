import { NextResponse } from "next/server";
import { DatabaseConfigError, getScenarioById } from "@/lib/db";
import { scenarioIdSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const parsedId = scenarioIdSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json(
      { error: "Invalid scenario ID." },
      { status: 400 }
    );
  }

  try {
    const scenario = await getScenarioById(parsedId.data);
    if (!scenario) {
      return NextResponse.json(
        { error: "Scenario not found." },
        { status: 404 }
      );
    }
    return NextResponse.json({ scenario });
  } catch (error) {
    if (error instanceof DatabaseConfigError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("GET /api/scenarios/[id] failed:", error);
    return NextResponse.json(
      { error: "Could not load scenario from database." },
      { status: 500 }
    );
  }
}
