import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import type { ModelEstimate } from "./projects";

/**
 * In-browser scorer for ml/train.py's logistic regression (api/exports/model.json).
 * The browser evaluates the exported coefficients; nothing is sent to a server.
 * Output is P(no linked permit within 730 days); the UI flips it to "chance a permit is linked".
 */

const exampleSchema = z.object({
  unit_category: z.string(),
  owner: z.boolean(),
  li_units: z.number(),
  above_mod_units: z.number(),
  mod_units: z.number(),
  density_bonus: z.boolean(),
  li_ndr_units: z.number(),
  county: z.string(),
  p_no_linked_permit: z.number(),
});

export const modelSchema = z.object({
  features: z.array(z.string()),
  unit_categories: z.array(z.string()),
  standardize: z.object({ mean: z.array(z.number()), scale: z.array(z.number()) }),
  coef: z.array(z.number()),
  intercept: z.number(),
  bootstrap_raw: z.array(z.object({ coef: z.array(z.number()), b: z.number() })),
  county_prior: z.record(z.string(), z.number()),
  global_stalled_rate: z.number(),
  training_n: z.number().int(),
  unit_category_training_n: z.record(z.string(), z.number()),
  parity_examples: z.array(exampleSchema),
  caveats: z.array(z.string()),
});
export type Model = z.infer<typeof modelSchema>;
export type ProjectInput = Omit<z.infer<typeof exampleSchema>, "p_no_linked_permit">;

const stat = z.object({ n: z.number(), stalled_share: z.number(), auc: z.number().optional(), brier: z.number(), log_loss: z.number() });
const withCi = stat.extend({ auc_95ci_bootstrap: z.tuple([z.number(), z.number()]) });
export const evaluationSchema = z.object({
  split: z.string(),
  test_2023: z.object({ model: withCi, global_rate: stat, unit_category_rate: stat }),
  santa_clara_holdout: z.object({ model: withCi, global_rate: stat, unit_category_rate: stat, by_unit_category: z.record(z.string(), stat).optional() }),
  test_2023_reporting_lag_sensitivity: z.object({ jurisdictions_reporting_through_2025: stat }).optional(),
  calibration_test_2023: z.array(z.object({ mean_predicted: z.number(), observed: z.number(), n: z.number() })).optional(),
  test_2023_by_slice: z.object({ "5+_units": stat, los_angeles: stat.nullable(), excluding_los_angeles: stat }),
});
export type Evaluation = z.infer<typeof evaluationSchema>;

async function fetchJson<T>(name: string, schema: z.ZodType<T>): Promise<T> {
  const res = await fetch(`${import.meta.env.BASE_URL}data/${name}`);
  if (!res.ok) throw new Error(`${name} request failed (HTTP ${res.status})`);
  const parsed = schema.safeParse(await res.json());
  if (!parsed.success) throw new Error(`${name} did not match the expected shape; refusing to use it.`);
  return parsed.data;
}

export const useModel = () => useQuery({ queryKey: ["model"], queryFn: () => fetchJson("model.json", modelSchema), staleTime: Infinity, retry: false });
export const useEvaluation = () =>
  useQuery({ queryKey: ["model-eval"], queryFn: () => fetchJson("model_evaluation.json", evaluationSchema), staleTime: Infinity, retry: false });

const logit = (p: number) => Math.log(p / (1 - p));
const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

export const FACTOR_LABEL: Record<string, string> = {
  owner: "Owner-occupied (not rental)",
  cat_SFD: "Single-family detached",
  cat_ADU: "Accessory dwelling unit",
  "cat_2 to 4": "2 to 4 homes",
  cat_SFA: "Single-family attached",
  cat_MH: "Mobile home",
  log_li: "Number of lower-income homes",
  log_above_mod: "Number of above-moderate homes",
  log_mod: "Number of moderate-income homes",
  li_share: "Lower-income share of all homes",
  density_bonus: "Uses a density bonus",
  log_li_ndr: "Other lower-income homes (not deed-restricted)",
  county_prior_logit: "County history of permits",
};

export function featureVector(m: Model, p: ProjectInput): number[] {
  const li = p.li_units;
  const prior = m.county_prior[p.county] ?? m.global_stalled_rate;
  const byName: Record<string, number> = {
    owner: p.owner ? 1 : 0,
    log_li: Math.log1p(li),
    log_above_mod: Math.log1p(p.above_mod_units),
    log_mod: Math.log1p(p.mod_units),
    li_share: li / Math.max(li + p.above_mod_units + p.mod_units, 1),
    density_bonus: p.density_bonus ? 1 : 0,
    log_li_ndr: Math.log1p(p.li_ndr_units),
    county_prior_logit: logit(prior),
  };
  for (const c of m.unit_categories) if (c !== "5+") byName[`cat_${c}`] = p.unit_category === c ? 1 : 0;
  return m.features.map((f) => byName[f] ?? 0);
}

/** Probability of no linked permit within 730 days, from the final model. */
export function scoreRaw(m: Model, p: ProjectInput): number {
  const x = featureVector(m, p);
  const z = x.reduce((s, v, i) => s + ((v - m.standardize.mean[i]!) / m.standardize.scale[i]!) * m.coef[i]!, m.intercept);
  return sigmoid(z);
}

const quantile = (sorted: number[], q: number) => sorted[Math.min(sorted.length - 1, Math.max(0, Math.round(q * (sorted.length - 1))))]!;

export function scoreProject(m: Model, p: ProjectInput): ModelEstimate {
  const x = featureVector(m, p);
  const point = scoreRaw(m, p);
  const boots = m.bootstrap_raw
    .map((b) => sigmoid(x.reduce((s, v, i) => s + v * b.coef[i]!, b.b)))
    .sort((a, b) => a - b);
  return {
    model_version: `logreg-${m.training_n}`,
    p_no_linked_permit: point,
    interval_low: Math.min(quantile(boots, 0.1), point),
    interval_high: Math.max(quantile(boots, 0.9), point),
    interval_method: `10th to 90th percentile over ${boots.length} bootstrap refits; reflects data uncertainty only, not label error`,
    comparable_training_n: m.unit_category_training_n[p.unit_category] ?? 0,
    contributions: m.features.map((f, i) => ({
      feature: f,
      label: FACTOR_LABEL[f] ?? f,
      effect: ((x[i]! - m.standardize.mean[i]!) / m.standardize.scale[i]!) * m.coef[i]!,
    })),
  };
}

/** Whole-test-year calibration: mean predicted chance a permit is linked versus the share that actually had one. */
export function calibrationSummary(bins: { mean_predicted: number; n: number }[], observedStalledShare: number) {
  const total = bins.reduce((n, b) => n + b.n, 0);
  const predictedStalled = bins.reduce((n, b) => n + b.mean_predicted * b.n, 0) / total;
  return { predictedLinked: 1 - predictedStalled, observedLinked: 1 - observedStalledShare };
}
