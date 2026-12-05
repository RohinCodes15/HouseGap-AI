import { grounded, retrieve, sane, type Chunk } from "./llm";

const chunks: Chunk[] = [
  { id: "S1", title: "Phase 1 > Target", text: "Label stalled = no linked building permit within 730 days. Stalled share, primary 68.2%." },
  { id: "S2", title: "Model evaluation > test_2023", text: "test_2023.model.auc = 0.6744\ntest_2023.model.n = 582" },
  { id: "S3", title: "Cupertino", text: "Cupertino has 3 labelled events, all stalled." },
];

describe("retrieve", () => {
  it("ranks the chunk that answers the question first", () => {
    expect(retrieve("what share of projects had no permit within 730 days", chunks)[0]?.id).toBe("S1");
    expect(retrieve("how many labelled events in Cupertino", chunks)[0]?.id).toBe("S3");
    expect(retrieve("auc for 2023", chunks)[0]?.id).toBe("S2");
  });
  it("returns nothing when no term matches", () => {
    expect(retrieve("weather forecast tomorrow", chunks)).toEqual([]);
  });
});

describe("sane", () => {
  it("rejects links and a flipped no-permit share when there is no model output", () => {
    expect(sane("See https://zillow.com", true)).toBe(false);
    expect(sane("There is a 68.2% chance a permit will be linked.", false)).toBe(false);
    expect(sane("68.2% had no permit linked within 730 days.", false)).toBe(true);
    expect(sane("The model estimates a 40% chance a permit is linked.", true)).toBe(true);
  });
});

describe("grounded", () => {
  const ctx = "stalled share 68.2%. 3 labelled events. n = 1,201 homes";
  it("accepts numbers found in the context and ignores source ids", () => {
    expect(grounded("About 68.2% had no permit [S1], across 3 events [S3].", ctx)).toBe(true);
    expect(grounded("There were 1,201 homes.", ctx)).toBe(true);
  });
  it("rejects a number the context does not contain", () => {
    expect(grounded("About 71% had no permit.", ctx)).toBe(false);
  });
});
