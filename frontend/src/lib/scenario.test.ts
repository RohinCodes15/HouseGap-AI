import { expectedHomes, runScenario } from "./scenario";

describe("what-if arithmetic", () => {
  it("expected homes is homes times the chance", () => {
    expect(expectedHomes(60, 45)).toBeCloseTo(27);
    expect(expectedHomes(60, 0)).toBe(0);
    expect(expectedHomes(60, 100)).toBe(60);
  });
  it("clamps chances outside 0 to 100 and negative home counts", () => {
    expect(expectedHomes(60, 140)).toBe(60);
    expect(expectedHomes(-5, 50)).toBe(0);
  });
  it("reports the signed change from the baseline", () => {
    const r = runScenario({ homes: 60, baselinePct: 45, hypotheticalPct: 70 });
    expect(r.deltaHomes).toBeCloseTo(15);
    expect(r.deltaPoints).toBe(25);
    expect(runScenario({ homes: 60, baselinePct: 45, hypotheticalPct: 20 }).deltaHomes).toBeCloseTo(-15);
  });
  it("a hypothetical equal to the baseline changes nothing", () => {
    const r = runScenario({ homes: 100, baselinePct: 30, hypotheticalPct: 30 });
    expect(r.deltaHomes).toBe(0);
  });
});
