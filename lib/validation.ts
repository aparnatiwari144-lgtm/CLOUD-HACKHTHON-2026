// Zod validation schema shared by the workload form and POST /api/estimate.

import { z } from "zod";
import { CLOUD_CONFIG } from "@/config/cloud";
import type { WorkloadInput } from "./types";

const { limits, hoursPerDay } = CLOUD_CONFIG;

const rpsValueSchema = z
  .number({ message: "Each hourly RPS value must be a number." })
  .finite("RPS values must be finite numbers.")
  .min(limits.minRps, `RPS cannot be negative (min ${limits.minRps}).`)
  .max(limits.maxRps, `RPS cannot exceed ${limits.maxRps}.`);

export const workloadSchema = z.object({
  users: z
    .number({ message: "Users must be a number." })
    .int("Users must be a whole number.")
    .min(limits.minUsers, `Enter at least ${limits.minUsers} user.`)
    .max(limits.maxUsers, `Users cannot exceed ${limits.maxUsers}.`),

  rps: z
    .array(rpsValueSchema, { message: "Provide 24 hourly RPS values." })
    .length(hoursPerDay, `Provide exactly ${hoursPerDay} hourly RPS values (hours 0–23).`),

  storageGb: z
    .number({ message: "Storage must be a number." })
    .finite("Storage must be a finite number.")
    .min(limits.minStorageGb, `Storage cannot be negative (min ${limits.minStorageGb} GB).`)
    .max(limits.maxStorageGb, `Storage cannot exceed ${limits.maxStorageGb} GB.`),

  dataTransferGb: z
    .number({ message: "Data transfer out must be a number." })
    .finite("Data transfer out must be a finite number.")
    .min(limits.minTransferGb, `Data transfer cannot be negative (min ${limits.minTransferGb} GB).`)
    .max(limits.maxTransferGb, `Data transfer cannot exceed ${limits.maxTransferGb} GB.`),

  needsOsControl: z.boolean(),
  dataMustStayOnCampus: z.boolean(),
  sharedCompliance: z.boolean(),
});

export type WorkloadFieldErrors = Partial<Record<keyof WorkloadInput, string>>;

export const saveScenarioSchema = z.object({
  title: z
    .string()
    .trim()
    .max(80, "Scenario name must be 80 characters or fewer.")
    .optional(),
  workload: workloadSchema,
});

/** Validates scenario IDs generated with 12 random bytes in base64url (16 chars). */
export const scenarioIdSchema = z
  .string()
  .regex(/^[A-Za-z0-9_-]{8,32}$/, "Invalid scenario ID format.");

/** Extracts one readable error message per top-level field from a failed parse. */
export function extractFieldErrors(error: z.ZodError): WorkloadFieldErrors {
  const fieldErrors: WorkloadFieldErrors = {};

  for (const issue of error.issues) {
    const field = issue.path[0] as keyof WorkloadInput | undefined;
    if (field && !fieldErrors[field]) {
      if (field === "rps" && typeof issue.path[1] === "number") {
        fieldErrors.rps = `Hour ${issue.path[1]}: ${issue.message}`;
      } else {
        fieldErrors[field] = issue.message;
      }
    }
  }

  return fieldErrors;
}
