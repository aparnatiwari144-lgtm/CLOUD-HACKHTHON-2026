// Pure cost and elasticity calculation functions.
// No React, Next.js, or database imports allowed here.

import { CLOUD_CONFIG } from "@/config/cloud";
import type {
  CostBreakdown,
  CostEstimate,
  MixedPlanOption,
  OnPremiseOption,
  PaasOption,
  ReservedVmOption,
  SaasOption,
  ScalingSimulation,
  VmCostOption,
  WorkloadInput,
} from "./types";

/** Rounds a number to 2 decimal places for currency and percentages. */
export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Returns the number of instances required for a given RPS at target utilization. */
export function calculateRequiredInstances(
  rps: number,
  capacityRps: number
): number {
  const effectiveCapacity = capacityRps * CLOUD_CONFIG.targetUtilization;
  const rawCount = rps / effectiveCapacity;
  const needed = Math.ceil(rawCount - CLOUD_CONFIG.roundingEpsilon);
  return Math.max(CLOUD_CONFIG.minInstances, needed);
}

/** Returns required instances for all 24 hours of the day. */
export function getHourlyRequired(rps: number[], capacityRps: number): number[] {
  return rps.map((value) => calculateRequiredInstances(value, capacityRps));
}

/** Helper to wrap hour index around the 24-hour repeating day (hour 0 -> 23). */
function previousHour(hour: number): number {
  return (hour - CLOUD_CONFIG.scaleUpDelayHours + CLOUD_CONFIG.hoursPerDay) %
    CLOUD_CONFIG.hoursPerDay;
}

/** IaaS served instances: min(required(h), required(h-1)). Scale-down is immediate. */
export function simulateIaasServed(required: number[]): number[] {
  return required.map((req, hour) => {
    const prevReq = required[previousHour(hour)];
    return Math.min(req, prevReq);
  });
}

/**
 * PaaS served instances: min(required(h), required(h-1), served(h-1) + 1).
 * Repeats the 24-hour cycle until served instances stop changing.
 */
export function simulatePaasServed(required: number[]): number[] {
  const served = [...required];
  const step = CLOUD_CONFIG.paas.maxScaleUpPerHour;

  for (let pass = 0; pass < CLOUD_CONFIG.paas.maxSimulationPasses; pass++) {
    let changed = false;

    for (let hour = 0; hour < required.length; hour++) {
      const prevIdx = previousHour(hour);
      const next = Math.min(
        required[hour],
        required[prevIdx],
        served[prevIdx] + step
      );
      if (next !== served[hour]) {
        served[hour] = next;
        changed = true;
      }
    }

    if (!changed) break;
  }

  return served;
}

/** Builds elasticity stats, breach hours, waste %, and scaling savings. */
function buildSimulation(
  required: number[],
  served: number[],
  pricePerHour: number
): ScalingSimulation {
  const peakRequired = Math.max(...required);
  const sumRequired = required.reduce((sum, n) => sum + n, 0);
  const sumServed = served.reduce((sum, n) => sum + n, 0);

  const breachHours: number[] = [];
  for (let hour = 0; hour < required.length; hour++) {
    if (served[hour] < required[hour]) {
      breachHours.push(hour);
    }
  }

  const fixedPeakInstanceHours = peakRequired * CLOUD_CONFIG.hoursPerDay;
  const wastePercent = round2(
    ((fixedPeakInstanceHours - sumRequired) / fixedPeakInstanceHours) * 100
  );

  const fixedPeakCompute = round2(
    fixedPeakInstanceHours * pricePerHour * CLOUD_CONFIG.daysPerMonth
  );
  const elasticCompute = round2(
    sumServed * pricePerHour * CLOUD_CONFIG.daysPerMonth
  );
  const moneySavedByScaling = round2(fixedPeakCompute - elasticCompute);

  return {
    required,
    served,
    peakRequired,
    sumRequired,
    sumServed,
    breachHours,
    wastePercent,
    fixedPeakCompute,
    moneySavedByScaling,
  };
}

/** Attaches storage and transfer costs based on the config flag. */
function withSharedCosts(
  rawCompute: number,
  storageCost: number,
  transferCost: number
): CostBreakdown {
  const include = CLOUD_CONFIG.includeSharedCosts;
  const rawTotal = include
    ? rawCompute + storageCost + transferCost
    : rawCompute;

  return {
    compute: round2(rawCompute),
    storage: round2(storageCost),
    transfer: round2(transferCost),
    total: round2(rawTotal),
  };
}

/** Calculates on-demand IaaS cost and elasticity for every VM size. */
export function calculateOnDemandIaas(
  rps: number[],
  storageCost: number,
  transferCost: number
): VmCostOption[] {
  return CLOUD_CONFIG.iaasVms.map((vm) => {
    const required = getHourlyRequired(rps, vm.capacityRps);
    const served = simulateIaasServed(required);
    const simulation = buildSimulation(required, served, vm.pricePerHour);
    const rawCompute =
      simulation.sumServed * vm.pricePerHour * CLOUD_CONFIG.daysPerMonth;

    return {
      vmId: vm.id,
      vmName: vm.name,
      vcpu: vm.vcpu,
      memoryGb: vm.memoryGb,
      pricePerHour: vm.pricePerHour,
      capacityRps: vm.capacityRps,
      simulation,
      ...withSharedCosts(rawCompute, storageCost, transferCost),
    };
  });
}

/** Calculates reserved IaaS cost (peak required, 40% discount, all 720 hours). */
export function calculateReservedIaas(
  rps: number[],
  storageCost: number,
  transferCost: number
): ReservedVmOption[] {
  const reservedRateFactor = 1 - CLOUD_CONFIG.reservedDiscount;

  return CLOUD_CONFIG.iaasVms.map((vm) => {
    const required = getHourlyRequired(rps, vm.capacityRps);
    const peakInstances = Math.max(...required);
    const rawCompute =
      peakInstances *
      vm.pricePerHour *
      reservedRateFactor *
      CLOUD_CONFIG.hoursPerMonth;

    return {
      vmId: vm.id,
      vmName: vm.name,
      peakInstances,
      pricePerHour: vm.pricePerHour,
      ...withSharedCosts(rawCompute, storageCost, transferCost),
    };
  });
}

/** Calculates PaaS cost and elasticity (scales up max 1 instance/hour). */
export function calculatePaas(
  rps: number[],
  storageCost: number,
  transferCost: number
): PaasOption {
  const { capacityRps, pricePerHour } = CLOUD_CONFIG.paas;
  const required = getHourlyRequired(rps, capacityRps);
  const served = simulatePaasServed(required);
  const simulation = buildSimulation(required, served, pricePerHour);
  const rawCompute =
    simulation.sumServed * pricePerHour * CLOUD_CONFIG.daysPerMonth;

  return {
    pricePerHour,
    capacityRps,
    simulation,
    ...withSharedCosts(rawCompute, storageCost, transferCost),
  };
}

/** Calculates SaaS monthly cost (flat price per user). */
export function calculateSaas(
  users: number,
  storageCost: number,
  transferCost: number
): SaasOption {
  const { pricePerUserPerMonth } = CLOUD_CONFIG.saas;
  const rawCompute = users * pricePerUserPerMonth;

  return {
    users,
    pricePerUserPerMonth,
    ...withSharedCosts(rawCompute, storageCost, transferCost),
  };
}

/** Calculates on-premise monthly cost (amortized Large-equivalent servers + upkeep). */
export function calculateOnPremise(
  rps: number[],
  storageCost: number,
  transferCost: number
): OnPremiseOption {
  const {
    capacityRps,
    purchaseCostPerServer,
    amortizationMonths,
    monthlyUpkeepPerServer,
  } = CLOUD_CONFIG.onPremise;

  const required = getHourlyRequired(rps, capacityRps);
  const servers = Math.max(...required);
  const amortizedMonthly =
    servers * (purchaseCostPerServer / amortizationMonths);
  const upkeepMonthly = servers * monthlyUpkeepPerServer;
  const rawCompute = amortizedMonthly + upkeepMonthly;

  return {
    servers,
    amortizedHardwareMonthly: round2(amortizedMonthly),
    upkeepMonthly: round2(upkeepMonthly),
    ...withSharedCosts(rawCompute, storageCost, transferCost),
  };
}

/**
 * Evaluates every VM size and every reserved count r from 0 to peak.
 * Formula: r * price * 0.6 * 720 + sum(max(0, served(h) - r)) * price * 30.
 */
export function calculateMixedPlans(
  onDemandOptions: VmCostOption[],
  storageCost: number,
  transferCost: number
): MixedPlanOption[] {
  const reservedRateFactor = 1 - CLOUD_CONFIG.reservedDiscount;
  const plans: MixedPlanOption[] = [];

  for (const vmOption of onDemandOptions) {
    const peak = vmOption.simulation.peakRequired;
    const served = vmOption.simulation.served;

    for (let r = 0; r <= peak; r++) {
      const reservedCompute =
        r * vmOption.pricePerHour * reservedRateFactor * CLOUD_CONFIG.hoursPerMonth;

      const burstInstanceHours = served.reduce(
        (sum, count) => sum + Math.max(0, count - r),
        0
      );
      const onDemandCompute =
        burstInstanceHours * vmOption.pricePerHour * CLOUD_CONFIG.daysPerMonth;

      plans.push({
        vmId: vmOption.vmId,
        vmName: vmOption.vmName,
        reservedCount: r,
        peakInstances: peak,
        reservedCompute: round2(reservedCompute),
        onDemandCompute: round2(onDemandCompute),
        ...withSharedCosts(
          reservedCompute + onDemandCompute,
          storageCost,
          transferCost
        ),
      });
    }
  }

  return plans;
}

/** Picks the cheapest item from a non-empty list by total cost. */
function pickCheapest<T extends { total: number }>(items: T[]): T {
  return items.reduce((best, current) =>
    current.total < best.total ? current : best
  );
}

/** Runs the full CloudWise cost and elasticity estimate for a workload. */
export function estimateWorkload(workload: WorkloadInput): CostEstimate {
  const storageCost = round2(
    workload.storageGb * CLOUD_CONFIG.storagePerGbMonth
  );
  const transferCost = round2(
    workload.dataTransferGb * CLOUD_CONFIG.dataTransferPerGb
  );

  const onDemandIaasOptions = calculateOnDemandIaas(
    workload.rps,
    storageCost,
    transferCost
  );
  const reservedIaasOptions = calculateReservedIaas(
    workload.rps,
    storageCost,
    transferCost
  );
  const paas = calculatePaas(workload.rps, storageCost, transferCost);
  const saas = calculateSaas(workload.users, storageCost, transferCost);
  const onPremise = calculateOnPremise(workload.rps, storageCost, transferCost);
  const mixedPlanOptions = calculateMixedPlans(
    onDemandIaasOptions,
    storageCost,
    transferCost
  );

  return {
    storageCost,
    transferCost,
    includeSharedCosts: CLOUD_CONFIG.includeSharedCosts,
    onDemandIaasOptions,
    cheapestOnDemandIaas: pickCheapest(onDemandIaasOptions),
    reservedIaasOptions,
    cheapestReservedIaas: pickCheapest(reservedIaasOptions),
    paas,
    saas,
    onPremise,
    mixedPlanOptions,
    cheapestMixedPlan: pickCheapest(mixedPlanOptions),
  };
}

export interface BreakevenPoint {
  month: number;
  onPremCumulative: number;
  cloudCumulative: number;
}

export interface BreakevenResult {
  upfrontCost: number;
  onPremRecurringMonthly: number;
  cloudMonthly: number;
  breakEvenMonth: number | null;
  neverBreaksEven: boolean;
  points: BreakevenPoint[];
}

/**
 * Computes cumulative on-premise cost (full hardware purchase upfront + monthly upkeep)
 * vs cumulative monthly cloud cost across the configured horizon.
 */
export function calculateBreakeven(
  onPremServers: number,
  cloudMonthly: number,
  sharedMonthlyCost: number
): BreakevenResult {
  const { purchaseCostPerServer, monthlyUpkeepPerServer } =
    CLOUD_CONFIG.onPremise;
  const { includeSharedCosts, breakEvenHorizonMonths } = CLOUD_CONFIG;

  const upfrontCost = round2(onPremServers * purchaseCostPerServer);
  const shared = includeSharedCosts ? sharedMonthlyCost : 0;
  const onPremRecurringMonthly = round2(
    onPremServers * monthlyUpkeepPerServer + shared
  );

  const points: BreakevenPoint[] = [];
  for (let month = 1; month <= breakEvenHorizonMonths; month++) {
    points.push({
      month,
      onPremCumulative: round2(upfrontCost + month * onPremRecurringMonthly),
      cloudCumulative: round2(month * cloudMonthly),
    });
  }

  const monthlyAdvantage = cloudMonthly - onPremRecurringMonthly;
  if (monthlyAdvantage <= 0) {
    return {
      upfrontCost,
      onPremRecurringMonthly,
      cloudMonthly: round2(cloudMonthly),
      breakEvenMonth: null,
      neverBreaksEven: true,
      points,
    };
  }

  const breakEvenMonth = Math.floor(upfrontCost / monthlyAdvantage) + 1;
  return {
    upfrontCost,
    onPremRecurringMonthly,
    cloudMonthly: round2(cloudMonthly),
    breakEvenMonth,
    neverBreaksEven: false,
    points,
  };
}
