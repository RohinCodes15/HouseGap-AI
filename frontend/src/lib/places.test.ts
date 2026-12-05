import { classify, type Place } from "./places";

const base: Place = {
  id: "c1", label: "1 Test St", lat: 37.3, lon: -122, unit_category: "5+", tenure: "Rental", homes: 10, affordable: 0,
  other_lower_income: 0, moderate: 0, market_rate: 10, density_bonus: false, status: "approved", approved: null, permit: null, built: null,
};

describe("classify", () => {
  it("marks built and permitted records as observed, with no model score", () => {
    expect(classify({ ...base, status: "built" }, undefined)).toEqual({ kind: "built" });
    expect(classify({ ...base, status: "permitted" }, undefined)).toEqual({ kind: "permitted" });
  });
  it("leaves records with no affordable homes unscored", () => {
    expect(classify(base, undefined)).toEqual({ kind: "waiting" });
  });
  it("does not score an affordable record before the model has loaded", () => {
    expect(classify({ ...base, affordable: 5 }, undefined)).toEqual({ kind: "waiting" });
  });
});
