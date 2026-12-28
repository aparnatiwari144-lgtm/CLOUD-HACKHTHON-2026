// Recommendation engine backed by data arrays shared with the "How we decide" page.
// No React, Next.js, or database imports allowed here.

import { CLOUD_CONFIG } from "@/config/cloud";
import { round2 } from "./calculator";
import type {
  CostEstimate,
  DeploymentModel,
  RecommendationResult,
  ServiceModel,
  WorkloadInput,
} from "./types";

export interface DecisionContext {
  workload: WorkloadInput;
  estimate: CostEstimate;
  peakRps: number;
  avgRps: number;
}

export interface RecommendationRule<T extends string> {
  id: string;
  order: number;
  outcome: T;
  title: string;
  conditionText: string;
  matches: (ctx: DecisionContext) => boolean;
  buildReason: (ctx: DecisionContext) => string;
}

function formatInr(amount: number): string {
  return `${CLOUD_CONFIG.currencySymbol}${round2(amount).toLocaleString("en-IN")}`;
}

// Service model rules — evaluated top to bottom, first match wins.
export const SERVICE_RULES: RecommendationRule<ServiceModel>[] = [
  {
    id: "service-iaas-os",
    order: 1,
    outcome: "IaaS",
    title: "OS-level control needed",
    conditionText: "Needs OS-level control is turned ON.",
    matches: (ctx) => ctx.workload.needsOsControl,
    buildReason: (ctx) =>
      `You requested OS-level control (users: ${ctx.workload.users}, peak: ${ctx.peakRps} req/s), which requires direct virtual machine access under IaaS.`,
  },
  {
    id: "service-saas-cheaper",
    order: 2,
    outcome: "SaaS",
    title: "Off-campus and SaaS is cheapest",
    conditionText:
      "Data does not need to stay on campus AND SaaS total monthly cost ≤ PaaS total monthly cost.",
    matches: (ctx) =>
      !ctx.workload.dataMustStayOnCampus &&
      ctx.estimate.saas.total <= ctx.estimate.paas.total,
    buildReason: (ctx) =>
      `OS-level control is off, data can leave campus, and SaaS (${formatInr(ctx.estimate.saas.total)}/mo for ${ctx.workload.users} users) is less than or equal to PaaS (${formatInr(ctx.estimate.paas.total)}/mo).`,
  },
  {
    id: "service-paas-default",
    order: 3,
    outcome: "PaaS",
    title: "Managed platform default",
    conditionText:
      "Fallback when OS-level control is off and either data must stay on campus or PaaS is cheaper than SaaS.",
    matches: () => true,
    buildReason: (ctx) => {
      if (ctx.workload.dataMustStayOnCampus) {
        return `OS-level control is off, and data must stay on campus (SaaS requires external hosting), so PaaS (${formatInr(ctx.estimate.paas.total)}/mo) is recommended.`;
      }
      return `OS-level control is off, data can leave campus, and PaaS (${formatInr(ctx.estimate.paas.total)}/mo) costs less than SaaS (${formatInr(ctx.estimate.saas.total)}/mo for ${ctx.workload.users} users).`;
    },
  },
];

// Deployment model rules — evaluated top to bottom, first match wins.
export const DEPLOYMENT_RULES: RecommendationRule<DeploymentModel>[] = [
  {
    id: "deploy-hybrid",
    order: 1,
    outcome: "Hybrid",
    title: "On-campus data with bursty traffic",
    conditionText: `Data must stay on campus AND peak RPS ≥ ${CLOUD_CONFIG.hybridPeakMultiplier}× average RPS.`,
    matches: (ctx) =>
      ctx.workload.dataMustStayOnCampus &&
      ctx.peakRps >= CLOUD_CONFIG.hybridPeakMultiplier * ctx.avgRps,
    buildReason: (ctx) =>
      `Data must stay on campus and traffic spikes heavily: peak (${ctx.peakRps} req/s) is at least ${CLOUD_CONFIG.hybridPeakMultiplier}× the average (${ctx.avgRps} req/s). Keep data local and burst compute when needed.`,
  },
  {
    id: "deploy-private",
    order: 2,
    outcome: "Private",
    title: "On-campus data with steady traffic",
    conditionText: `Data must stay on campus AND peak RPS < ${CLOUD_CONFIG.hybridPeakMultiplier}× average RPS.`,
    matches: (ctx) => ctx.workload.dataMustStayOnCampus,
    buildReason: (ctx) =>
      `Data must stay on campus and traffic is steady enough for local capacity: peak (${ctx.peakRps} req/s) is below ${CLOUD_CONFIG.hybridPeakMultiplier}× the average (${ctx.avgRps} req/s).`,
  },
  {
    id: "deploy-community",
    order: 3,
    outcome: "Community",
    title: "Shared compliance across colleges",
    conditionText:
      "Data can leave campus AND shared compliance with other colleges is turned ON.",
    matches: (ctx) => ctx.workload.sharedCompliance,
    buildReason: (ctx) =>
      `Data does not have to stay on campus, and you marked shared compliance across colleges (users: ${ctx.workload.users}), which fits a Community cloud.`,
  },
  {
    id: "deploy-public",
    order: 4,
    outcome: "Public",
    title: "Standard public cloud",
    conditionText:
      "Fallback when data can leave campus and shared compliance is off.",
    matches: () => true,
    buildReason: (ctx) =>
      `Data can leave campus and shared compliance is off (peak: ${ctx.peakRps} req/s, average: ${ctx.avgRps} req/s), so a standard Public cloud is the simplest fit.`,
  },
];

function evaluateFirstMatch<T extends string>(
  rules: RecommendationRule<T>[],
  ctx: DecisionContext
) {
  const matched = rules.find((rule) => rule.matches(ctx)) ?? rules[rules.length - 1];
  return {
    model: matched.outcome,
    ruleId: matched.id,
    ruleOrder: matched.order,
    reason: matched.buildReason(ctx),
  };
}

/** Recommends one service model and one deployment model with input-grounded reasons. */
export function recommendModels(
  workload: WorkloadInput,
  estimate: CostEstimate
): RecommendationResult {
  const peakRps = Math.max(...workload.rps);
  const avgRps = round2(
    workload.rps.reduce((sum, n) => sum + n, 0) / workload.rps.length
  );
  const ctx: DecisionContext = { workload, estimate, peakRps, avgRps };

  return {
    service: evaluateFirstMatch(SERVICE_RULES, ctx),
    deployment: evaluateFirstMatch(DEPLOYMENT_RULES, ctx),
  };
}
