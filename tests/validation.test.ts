import { describe, expect, it } from "vitest";
import { DEFAULT_WORKLOAD } from "@/lib/templates";
import { extractFieldErrors, workloadSchema } from "@/lib/validation";

describe("workloadSchema validation", () => {
  it("accepts the default College ERP template", () => {
    const result = workloadSchema.safeParse(DEFAULT_WORKLOAD);
    expect(result.success).toBe(true);
  });

  it("rejects non-positive or decimal user counts", () => {
    const result = workloadSchema.safeParse({ ...DEFAULT_WORKLOAD, users: 0 });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(extractFieldErrors(result.error).users).toContain("at least 1");
    }
  });

  it("rejects an RPS array that does not have 24 hours", () => {
    const result = workloadSchema.safeParse({
      ...DEFAULT_WORKLOAD,
      rps: [10, 20, 30],
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(extractFieldErrors(result.error).rps).toContain("24");
    }
  });

  it("reports the specific hour when an RPS value is negative", () => {
    const badRps = [...DEFAULT_WORKLOAD.rps];
    badRps[7] = -5;
    const result = workloadSchema.safeParse({ ...DEFAULT_WORKLOAD, rps: badRps });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(extractFieldErrors(result.error).rps).toContain("Hour 7");
    }
  });

  it("rejects negative storage and data transfer values", () => {
    const result = workloadSchema.safeParse({
      ...DEFAULT_WORKLOAD,
      storageGb: -1,
      dataTransferGb: -10,
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = extractFieldErrors(result.error);
      expect(errors.storageGb).toBeDefined();
      expect(errors.dataTransferGb).toBeDefined();
    }
  });
});
