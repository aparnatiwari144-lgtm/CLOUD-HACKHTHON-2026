import { describe, expect, it } from "vitest";
import {
  calculateBreakeven,
  estimateWorkload,
  simulatePaasServed,
} from "@/lib/calculator";
import type { WorkloadInput } from "@/lib/types";

const REFERENCE_WORKLOAD: WorkloadInput = {
  rps: [
    20, 20, 20, 20, 20, 20, 60, 120, 250, 400, 450, 400, 300, 350, 420, 380,
    300, 220, 160, 120, 80, 50, 30, 20,
  ],
  users: 40,
  storageGb: 50,
  dataTransferGb: 100,
  needsOsControl: false,
  dataMustStayOnCampus: false,
  sharedCompliance: false,
};

describe("CloudWise reference test case", () => {
  const result = estimateWorkload(REFERENCE_WORKLOAD);
  const smallVm = result.onDemandIaasOptions.find((vm) => vm.vmId === "small")!;

  it("calculates storage and data transfer costs", () => {
    expect(result.storageCost).toBe(100);
    expect(result.transferCost).toBe(500);
  });

  it("calculates Small VM required instances and peak", () => {
    expect(smallVm.simulation.required).toEqual([
      1, 1, 1, 1, 1, 1, 1, 2, 4, 6, 7, 6, 5, 5, 6, 6, 5, 4, 3, 2, 2, 1, 1, 1,
    ]);
    expect(smallVm.simulation.peakRequired).toBe(7);
  });

  it("calculates Small VM on-demand cost and breach hours", () => {
    expect(smallVm.compute).toBe(7920);
    expect(smallVm.total).toBe(8520);
    expect(smallVm.simulation.breachHours).toEqual([7, 8, 9, 10, 14]);
  });

  it("calculates fixed-peak cost, money saved, and waste percentage", () => {
    expect(smallVm.simulation.fixedPeakCompute).toBe(20160);
    expect(smallVm.simulation.moneySavedByScaling).toBe(12240);
    expect(smallVm.simulation.wastePercent).toBe(56.55);
  });

  it("picks Small as cheapest reserved IaaS option", () => {
    expect(result.cheapestReservedIaas.vmId).toBe("small");
    expect(result.cheapestReservedIaas.compute).toBe(12096);
    expect(result.cheapestReservedIaas.total).toBe(12696);
  });

  it("calculates PaaS cost and breach hours", () => {
    expect(result.paas.compute).toBe(8820);
    expect(result.paas.total).toBe(9420);
    expect(result.paas.simulation.breachHours).toEqual([7, 8, 9, 10, 13]);
  });

  it("calculates SaaS cost", () => {
    expect(result.saas.compute).toBe(6000);
    expect(result.saas.total).toBe(6600);
  });

  it("calculates on-premise servers and monthly cost", () => {
    expect(result.onPremise.servers).toBe(2);
    expect(result.onPremise.compute).toBe(19333.33);
    expect(result.onPremise.total).toBe(19933.33);
  });

  it("picks Small with 1 reserved instance as cheapest mixed plan", () => {
    expect(result.cheapestMixedPlan.vmId).toBe("small");
    expect(result.cheapestMixedPlan.reservedCount).toBe(1);
    expect(result.cheapestMixedPlan.compute).toBe(6768);
    expect(result.cheapestMixedPlan.total).toBe(7368);
  });
});

describe("Edge cases", () => {
  it("keeps minimum 1 instance per hour when RPS is zero", () => {
    const zeroResult = estimateWorkload({
      ...REFERENCE_WORKLOAD,
      rps: Array(24).fill(0),
      users: 0,
      storageGb: 0,
      dataTransferGb: 0,
    });
    const small = zeroResult.onDemandIaasOptions.find(
      (vm) => vm.vmId === "small"
    )!;
    expect(small.simulation.required).toEqual(Array(24).fill(1));
    expect(small.simulation.breachHours).toEqual([]);
    expect(small.simulation.wastePercent).toBe(0);
    expect(zeroResult.saas.total).toBe(0);
  });

  it("wraps hour 0 lookback to hour 23 for PaaS scaling stability", () => {
    const required = [
      5, 5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
    ];
    const served = simulatePaasServed(required);
    // Hour 0 looks back at hour 23 (required = 1), so hour 0 is capped at 1
    expect(served[0]).toBe(1);
    // Hour 1 can only scale up by +1 from served(0) = 1
    expect(served[1]).toBe(2);
  });

  it("reports break-even never happens when cloud monthly cost is below upkeep", () => {
    // 2 servers: upfront 480000, recurring 6000 + 600 shared = 6600/mo
    const res = calculateBreakeven(2, 6600, 600);
    expect(res.neverBreaksEven).toBe(true);
    expect(res.breakEvenMonth).toBeNull();
  });

  it("finds the exact first month on-premise becomes cheaper than cloud", () => {
    // 2 servers: upfront 480000, recurring 6000/mo vs cloud 16000/mo -> advantage 10000/mo -> month 49
    const res = calculateBreakeven(2, 16000, 0);
    expect(res.neverBreaksEven).toBe(false);
    expect(res.breakEvenMonth).toBe(49);
  });
});
