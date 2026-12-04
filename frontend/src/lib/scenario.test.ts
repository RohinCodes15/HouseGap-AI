import {
  effectiveChance,
  expectedPermitted,
  MAX_HOMES,
  MAX_ROWS,
  outcome,
  parseScenario,
  percentile,
  permittedDistribution,
  remainingTarget,
  shortfall,
  writeScenario,
  type ScenarioRow,
  type TypeRate,
} from "./scenario";

const rates: TypeRate[] = [
  { type: "5+", startingPercent: 28, n: 2499 },
  { type: "ADU", startingPercent: 63, n: 120 },
];
const start = (r: ScenarioRow) => effectiveChance({ ...r, chance: null }, rates);
const yours = (r: ScenarioRow) => effectiveChance(r, rates);

describe("expected value and distribution", () => {
  it("sums homes times chance", () => {
    const rows: ScenarioRow[] = [{ type: "5+", homes: 100, chance: 50 }, { type: "ADU", homes: 10, chance: null }];
    expect(expectedPermitted(rows, yours)).toBeCloseTo(50 + 6.3);
    expect(expectedPermitted(rows, start)).toBeCloseTo(28 + 6.3);
  });

  it("one project at 50% is an even split between 0 and its homes", () => {
    const dist = permittedDistribution([{ type: "5+", homes: 40, chance: 50 }], yours);
    expect(dist[0]).toBeCloseTo(0.5);
    expect(dist[40]).toBeCloseTo(0.5);
    expect(dist.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
  });

  it("two independent projects combine exactly", () => {
    const dist = permittedDistribution([{ type: "5+", homes: 3, chance: 50 }, { type: "5+", homes: 5, chance: 20 }], yours);
    expect(dist[0]).toBeCloseTo(0.5 * 0.8);
    expect(dist[3]).toBeCloseTo(0.5 * 0.8);
    expect(dist[5]).toBeCloseTo(0.5 * 0.2);
    expect(dist[8]).toBeCloseTo(0.5 * 0.2);
  });

  it("certain and impossible chances collapse the range to a point", () => {
    expect(outcome([{ type: "5+", homes: 12, chance: 100 }], yours)).toEqual({ expected: 12, low: 12, high: 12 });
    expect(outcome([{ type: "5+", homes: 12, chance: 0 }], yours)).toEqual({ expected: 0, low: 0, high: 0 });
  });

  it("percentile picks the smallest value reaching the quantile", () => {
    const dist = Float64Array.from([0.5, 0, 0, 0.5]);
    expect(percentile(dist, 0.1)).toBe(0);
    expect(percentile(dist, 0.9)).toBe(3);
  });

  it("handles the maximum input size without trouble", () => {
    const rows = Array.from({ length: MAX_ROWS }, () => ({ type: "5+", homes: MAX_HOMES, chance: 40 }));
    const o = outcome(rows, yours);
    expect(o.low).toBeLessThanOrEqual(o.expected);
    expect(o.high).toBeGreaterThanOrEqual(o.expected);
  });
});

describe("target arithmetic", () => {
  it("remaining target and shortfall never go negative", () => {
    expect(remainingTarget(1880, 82)).toBe(1798);
    expect(remainingTarget(100, 250)).toBe(0);
    expect(shortfall(1798, 400)).toBe(1398);
    expect(shortfall(1798, 5000)).toBe(0);
  });
});

describe("URL state", () => {
  const known = ["5+", "ADU"];
  const parse = (qs: string) => parseScenario(new URLSearchParams(qs), known);

  it("round-trips rows including an unset chance", () => {
    const rows: ScenarioRow[] = [{ type: "5+", homes: 120, chance: 35 }, { type: "ADU", homes: 4, chance: null }];
    expect(parse(writeScenario(new URLSearchParams(), rows).toString())).toEqual(rows);
  });

  it("drops invalid rows instead of repairing them", () => {
    const rows = parse("p=BOGUS|10|5&p=5%2B|0|5&p=5%2B|99999|5&p=5%2B|2.5|5&p=5%2B|10|150&p=5%2B|10|abc");
    expect(rows).toEqual([{ type: "5+", homes: 10, chance: null }, { type: "5+", homes: 10, chance: null }]);
  });

  it("caps the number of rows", () => {
    const qs = Array.from({ length: MAX_ROWS + 5 }, () => "p=5%2B|10|").join("&");
    expect(parse(qs)).toHaveLength(MAX_ROWS);
  });

  it("writeScenario keeps other params and replaces old rows", () => {
    const base = new URLSearchParams("keep=1&p=ADU|3|");
    const next = writeScenario(base, [{ type: "5+", homes: 8, chance: 10 }]);
    expect(next.get("keep")).toBe("1");
    expect(next.getAll("p")).toEqual(["5+|8|10"]);
  });
});
