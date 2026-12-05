import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { modelSchema, scoreProject, scoreRaw, type Model } from "./model";

const root = resolve(__dirname, "../../..");
const modelPath = resolve(root, "api/exports/model.json");
const evalPath = resolve(root, "reports/model_evaluation.json");
const have = existsSync(modelPath) && existsSync(evalPath);

describe.skipIf(!have)("in-browser model (needs api/exports/model.json from ml/train.py)", () => {
  const model: Model = modelSchema.parse(JSON.parse(have ? readFileSync(modelPath, "utf8") : "{}"));

  it("matches the Python probabilities on real rows", () => {
    expect(model.parity_examples.length).toBeGreaterThan(5);
    for (const { p_no_linked_permit, ...input } of model.parity_examples) {
      expect(scoreRaw(model, input)).toBeCloseTo(p_no_linked_permit, 6);
    }
  });

  it("keeps the estimate inside its interval and returns every factor", () => {
    const e = scoreProject(model, { ...model.parity_examples[0]! });
    expect(e.interval_low).toBeLessThanOrEqual(e.p_no_linked_permit);
    expect(e.p_no_linked_permit).toBeLessThanOrEqual(e.interval_high);
    expect(e.contributions).toHaveLength(model.features.length);
  });
});
