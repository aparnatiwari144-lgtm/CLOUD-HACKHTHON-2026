import type { VmSizeId } from "@/config/cloud";

export interface WorkloadInput {
  users: number;
  /** 24 hourly requests-per-second values for hours 0..23 */
  rps: number[];
  storageGb: number;
  dataTransferGb: number;
  needsOsControl: boolean;
  dataMustStayOnCampus: boolean;
  sharedCompliance: boolean;
}

export interface CostBreakdown {
  compute: number;
  storage: number;
  transfer: number;
  total: number;
}

export interface ScalingSimulation {
  /** Required instances for each hour 0..23 */
  required: number[];
  /** Served instances for each hour 0..23 after scale-up limits */
  served: number[];
  /** Peak required instances across the day */
  peakRequired: number;
  /** Total instance-hours required per day */
  sumRequired: number;
  /** Total instance-hours served per day */
  sumServed: number;
  /** Hours (0..23) where served(h) < required(h) */
  breachHours: number[];
  /** Percentage of fixed-peak capacity left unused */
  wastePercent: number;
  /** Monthly on-demand cost if locked at peak instances all 24 hours */
  fixedPeakCompute: number;
  /** Monthly compute money saved by elastic scaling vs fixed peak */
  moneySavedByScaling: number;
}

export interface VmCostOption extends CostBreakdown {
  vmId: VmSizeId;
  vmName: string;
  vcpu: number;
  memoryGb: number;
  pricePerHour: number;
  capacityRps: number;
  simulation: ScalingSimulation;
}

export interface ReservedVmOption extends CostBreakdown {
  vmId: VmSizeId;
  vmName: string;
  peakInstances: number;
  pricePerHour: number;
}

export interface PaasOption extends CostBreakdown {
  pricePerHour: number;
  capacityRps: number;
  simulation: ScalingSimulation;
}

export interface SaasOption extends CostBreakdown {
  users: number;
  pricePerUserPerMonth: number;
}

export interface OnPremiseOption extends CostBreakdown {
  servers: number;
  amortizedHardwareMonthly: number;
  upkeepMonthly: number;
}

export interface MixedPlanOption extends CostBreakdown {
  vmId: VmSizeId;
  vmName: string;
  reservedCount: number;
  peakInstances: number;
  reservedCompute: number;
  onDemandCompute: number;
}

export interface CostEstimate {
  storageCost: number;
  transferCost: number;
  includeSharedCosts: boolean;
  onDemandIaasOptions: VmCostOption[];
  cheapestOnDemandIaas: VmCostOption;
  reservedIaasOptions: ReservedVmOption[];
  cheapestReservedIaas: ReservedVmOption;
  paas: PaasOption;
  saas: SaasOption;
  onPremise: OnPremiseOption;
  mixedPlanOptions: MixedPlanOption[];
  cheapestMixedPlan: MixedPlanOption;
}

export type ServiceModel = "IaaS" | "PaaS" | "SaaS";
export type DeploymentModel = "Hybrid" | "Private" | "Community" | "Public";

export interface ModelDecision<T extends string> {
  model: T;
  ruleId: string;
  ruleOrder: number;
  reason: string;
}

export interface RecommendationResult {
  service: ModelDecision<ServiceModel>;
  deployment: ModelDecision<DeploymentModel>;
}

export interface SavedScenario {
  id: string;
  title: string;
  workload: WorkloadInput;
  estimate: CostEstimate;
  recommendation: RecommendationResult;
  createdAt: string;
}

export interface ScenarioSummary {
  id: string;
  title: string;
  users: number;
  serviceModel: ServiceModel;
  deploymentModel: DeploymentModel;
  cheapestTotal: number;
  createdAt: string;
}
