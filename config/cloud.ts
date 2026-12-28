// Single source of truth for CloudWise assumptions and ABES Cloud rate card (INR).
// No magic numbers should appear in calculation functions or UI components.

export const CLOUD_CONFIG = {
  currency: "INR",
  currencySymbol: "₹",

  // Capacity planning and scaling rules
  targetUtilization: 0.7,
  minInstances: 1,
  scaleUpDelayHours: 1,
  hoursPerDay: 24,
  daysPerMonth: 30,
  hoursPerMonth: 720,

  // Reserved pricing discount (40% off on-demand, billed for all 720 hours)
  reservedDiscount: 0.4,

  // Deployment rule threshold: Hybrid when peak RPS >= 2x average RPS
  hybridPeakMultiplier: 2,

  // Controls whether storage and data transfer are added to all five options
  includeSharedCosts: true,

  // Shared monthly rates (rupees)
  storagePerGbMonth: 2,
  dataTransferPerGb: 5,

  // ABES Cloud fictional rate card (rupees)
  iaasVms: [
    {
      id: "small",
      name: "Small",
      vcpu: 2,
      memoryGb: 4,
      pricePerHour: 4,
      capacityRps: 100,
    },
    {
      id: "medium",
      name: "Medium",
      vcpu: 4,
      memoryGb: 8,
      pricePerHour: 8,
      capacityRps: 200,
    },
    {
      id: "large",
      name: "Large",
      vcpu: 8,
      memoryGb: 16,
      pricePerHour: 16,
      capacityRps: 400,
    },
  ],

  paas: {
    name: "PaaS",
    pricePerHour: 6,
    capacityRps: 150,
    maxScaleUpPerHour: 1,
    maxSimulationPasses: 48,
  },

  saas: {
    name: "SaaS",
    pricePerUserPerMonth: 150,
  },

  onPremise: {
    name: "On-Premise",
    // Same capacity as IaaS VM Large
    capacityRps: 400,
    purchaseCostPerServer: 240000,
    amortizationMonths: 36,
    monthlyUpkeepPerServer: 3000,
  },

  // Input validation limits shared by the form, zod schema, and API
  limits: {
    minUsers: 1,
    maxUsers: 100000,
    minRps: 0,
    maxRps: 5000,
    defaultChartMaxRps: 600,
    minStorageGb: 0,
    maxStorageGb: 100000,
    minTransferGb: 0,
    maxTransferGb: 100000,
  },

  // Break-even analysis horizon (months shown on the cumulative chart)
  breakEvenHorizonMonths: 60,

  // Small tolerance prevents IEEE 754 noise (e.g. 5.000000000000001) in Math.ceil
  roundingEpsilon: 1e-9,
} as const;

export type VmSizeId = (typeof CLOUD_CONFIG.iaasVms)[number]["id"];
