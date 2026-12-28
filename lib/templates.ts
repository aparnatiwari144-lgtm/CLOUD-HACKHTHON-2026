// One-click 24-hour workload templates for the form.

import type { WorkloadInput } from "./types";

export interface WorkloadTemplate {
  id: string;
  label: string;
  description: string;
  workload: WorkloadInput;
}

export const WORKLOAD_TEMPLATES: WorkloadTemplate[] = [
  {
    id: "college-erp",
    label: "College ERP",
    description: "Quiet overnight, heavy morning class peak, afternoon lab load (matches the reference test case).",
    workload: {
      users: 40,
      rps: [
        20, 20, 20, 20, 20, 20, 60, 120, 250, 400, 450, 400, 300, 350, 420,
        380, 300, 220, 160, 120, 80, 50, 30, 20,
      ],
      storageGb: 50,
      dataTransferGb: 100,
      needsOsControl: false,
      dataMustStayOnCampus: false,
      sharedCompliance: false,
    },
  },
  {
    id: "food-delivery",
    label: "Food delivery",
    description: "Sharp lunch and dinner spikes with quiet mornings and late nights.",
    workload: {
      users: 120,
      rps: [
        30, 15, 10, 10, 10, 15, 30, 60, 90, 80, 120, 280, 480, 420, 180, 90,
        110, 210, 390, 560, 520, 340, 160, 70,
      ],
      storageGb: 120,
      dataTransferGb: 400,
      needsOsControl: false,
      dataMustStayOnCampus: false,
      sharedCompliance: false,
    },
  },
];

export const DEFAULT_WORKLOAD: WorkloadInput = WORKLOAD_TEMPLATES[0].workload;
