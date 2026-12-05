import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { answerQuestion, parseProject } from "./chat";
import { evaluationSchema, modelSchema, scoreProject, scoreRaw, type Model } from "./model";

const root = resolve(__dirname, "../../..");
const modelPath = resolve(root, "api/exports/model.json");
const evalPath = resolve(root, "reports/model_evaluation.json");
const have = existsSync(modelPath) && existsSync(evalPath);

describe.skipIf(!have)("in-browser model (needs api/exports/model.json from ml/train.py)", () => {
  const model: Model = modelSchema.parse(JSON.parse(have ? readFileSync(modelPath, "utf8") : "{}"));
  const evaluation = evaluationSchema.parse(JSON.parse(have ? readFileSync(evalPath, "utf8") : "{}"));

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

  it("parses a project from a question and fills stated assumptions", () => {
    const r = parseProject("40 affordable homes in Santa Clara", model)!;
    expect(r.project).toMatchObject({ li_units: 40, county: "SANTA CLARA", unit_category: "5+" });
    expect(parseProject("how accurate is it", model)).toBeNull();
  });

  it("answers with model figures, and only exported ones", () => {
    const ctx = { model, evaluation, snapshot: null };
    expect(answerQuestion("How likely is a 60-unit project in Santa Clara to get a permit?", ctx).join(" ")).toMatch(/\d+% to \d+% chance/);
    expect(answerQuestion("how accurate is the model", ctx).join(" ")).toContain(evaluation.test_2023.model.auc!.toFixed(2));
    expect(answerQuestion("what is the weather", ctx).join(" ")).toMatch(/will not guess/i);
    expect(answerQuestion("tell me about cupertino", ctx).join(" ")).toMatch(/not loaded/i);
  });
});
