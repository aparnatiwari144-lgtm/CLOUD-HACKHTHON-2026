import { NextResponse } from "next/server";
import { CLOUD_CONFIG } from "@/config/cloud";
import { estimateWorkload } from "@/lib/calculator";
import { recommendModels } from "@/lib/recommender";
import { extractFieldErrors, workloadSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: "Invalid JSON body. Send a JSON object matching the workload schema.",
      },
      { status: 400 }
    );
  }

  const parsed = workloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed. Please fix the workload fields listed in details.",
        details: extractFieldErrors(parsed.error),
        issues: parsed.error.issues.map((issue) =>
          issue.path.length > 0
            ? `${issue.path.join(".")}: ${issue.message}`
            : issue.message
        ),
      },
      { status: 400 }
    );
  }

  const workload = parsed.data;
  const estimate = estimateWorkload(workload);
  const recommendation = recommendModels(workload, estimate);

  return NextResponse.json({
    simulated: true,
    currency: CLOUD_CONFIG.currency,
    workload,
    recommendation,
    estimate,
    simulation: {
      iaasCheapestVm: estimate.cheapestOnDemandIaas.vmId,
      iaas: estimate.cheapestOnDemandIaas.simulation,
      paas: estimate.paas.simulation,
    },
  });
}
