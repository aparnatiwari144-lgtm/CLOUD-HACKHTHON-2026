import { describe, expect, it } from "vitest";
import { estimateWorkload } from "@/lib/calculator";
import {
  DEPLOYMENT_RULES,
  recommendModels,
  SERVICE_RULES,
} from "@/lib/recommender";
import { DEFAULT_WORKLOAD } from "@/lib/templates";
import type { WorkloadInput } from "@/lib/types";

function run(overrides: Partial<WorkloadInput>) {
  const workload: WorkloadInput = { ...DEFAULT_WORKLOAD, ...overrides };
  const estimate = estimateWorkload(workload);
  return recommendModels(workload, estimate);
}

describe("recommendation engine — service model", () => {
  it("recommends IaaS when OS-level control is required", () => {
    const rec = run({ needsOsControl: true, dataMustStayOnCampus: true });
    expect(rec.service.model).toBe("IaaS");
    expect(rec.service.reason).toContain("OS-level control");
    expect(rec.service.reason).toContain(String(DEFAULT_WORKLOAD.users));
  });

  it("recommends SaaS when off-campus and SaaS total <= PaaS total", () => {
    // Reference workload: SaaS 6600 <= PaaS 9420
    const rec = run({});
    expect(rec.service.model).toBe("SaaS");
    expect(rec.service.reason).toContain("40 users");
    expect(rec.service.reason).toContain("6,600");
  });

  it("recommends PaaS when data must stay on campus even if SaaS is cheaper", () => {
    const rec = run({ dataMustStayOnCampus: true, needsOsControl: false });
    expect(rec.service.model).toBe("PaaS");
    expect(rec.service.reason).toContain("on campus");
  });

  it("recommends PaaS when SaaS total > PaaS total", () => {
    const rec = run({ users: 200, dataMustStayOnCampus: false });
    expect(rec.service.model).toBe("PaaS");
    expect(rec.service.reason).toContain("200 users");
  });
});

describe("recommendation engine — deployment model", () => {
  it("recommends Hybrid when on-campus and peak >= 2x average", () => {
    // Reference workload: peak 450 >= 2 * 197.5
    const rec = run({ dataMustStayOnCampus: true });
    expect(rec.deployment.model).toBe("Hybrid");
    expect(rec.deployment.reason).toContain("450");
  });

  it("recommends Private when on-campus and traffic is steady", () => {
    const rec = run({
      dataMustStayOnCampus: true,
      rps: Array(24).fill(100),
    });
    expect(rec.deployment.model).toBe("Private");
    expect(rec.deployment.reason).toContain("100");
  });

  it("recommends Community when off-campus with shared compliance", () => {
    const rec = run({ dataMustStayOnCampus: false, sharedCompliance: true });
    expect(rec.deployment.model).toBe("Community");
    expect(rec.deployment.reason).toContain("shared compliance");
  });

  it("recommends Public by default", () => {
    const rec = run({ dataMustStayOnCampus: false, sharedCompliance: false });
    expect(rec.deployment.model).toBe("Public");
    expect(rec.deployment.reason).toContain("450");
  });

  it("exposes ordered rule arrays shared with the How we decide page", () => {
    expect(SERVICE_RULES.map((r) => r.order)).toEqual([1, 2, 3]);
    expect(DEPLOYMENT_RULES.map((r) => r.order)).toEqual([1, 2, 3, 4]);
  });
});
