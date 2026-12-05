import { useMemo, useState } from "react";
import { ContributionBars, linkedChance, RiskInterval } from "../components/ModelPanel";
import { Notice, PageHead } from "../components/Panels";
import { TrustStrip } from "../components/TrustStrip";
import { Provenance } from "../components/Provenance";
import { StateBlock } from "../components/StateBlock";
import { CATEGORY_LABEL, int, pct } from "../lib/data";
import { Scenario } from "./predict/Scenario";
import { scoreProject, useEvaluation, useModel, type Evaluation, type Model, type ProjectInput } from "../lib/model";

const titleCase = (s: string) => s.toLowerCase().replace(/(^|\s)\w/g, (c) => c.toUpperCase());
const h2 = { fontSize: "var(--step-1)", fontFamily: "var(--font-body)" } as const;

function num(v: string, max = 100000): number {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(0, Math.round(n))) : 0;
}

function Calculator({ model }: { model: Model }) {
  const [p, setP] = useState<ProjectInput>({
    unit_category: "5+", owner: false, li_units: 60, above_mod_units: 0, mod_units: 0,
    density_bonus: false, li_ndr_units: 0, county: "SANTA CLARA",
  });
  const est = useMemo(() => scoreProject(model, p), [model, p]);
  const set = <K extends keyof ProjectInput>(k: K, v: ProjectInput[K]) => setP((s) => ({ ...s, [k]: v }));

  const chance = linkedChance(est);
  return (
    <>
    <div className="predict-grid">
      <form className="panel" aria-labelledby="inputs-h" onSubmit={(e) => e.preventDefault()}>
        <div className="panel-title">
          <h2 id="inputs-h" style={h2}>Project at approval</h2>
          <Provenance kind="hypothetical" source="your inputs" />
        </div>
        <fieldset className="form-group">
          <legend>The project</legend>
          <div className="field-grid">
            <label className="field">
              <span>County</span>
              <select value={p.county} onChange={(e) => set("county", e.target.value)}>
                {Object.keys(model.county_prior).map((c) => <option key={c} value={c}>{titleCase(c)}</option>)}
              </select>
            </label>
            <label className="field">
              <span>Unit type</span>
              <select value={p.unit_category} onChange={(e) => set("unit_category", e.target.value)}>
                {model.unit_categories.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c] ?? c}</option>)}
              </select>
            </label>
            <label className="check">
              <input type="checkbox" checked={p.owner} onChange={(e) => set("owner", e.target.checked)} />
              Owner-occupied (not rental)
            </label>
            <label className="check">
              <input type="checkbox" checked={p.density_bonus} onChange={(e) => set("density_bonus", e.target.checked)} />
              Uses a density bonus
            </label>
          </div>
        </fieldset>
        <fieldset className="form-group">
          <legend>Homes by income level</legend>
          <div className="field-grid">
            <label className="field">
              <span>Lower-income deed-restricted homes</span>
              <input type="number" min={1} inputMode="numeric" value={p.li_units} onChange={(e) => set("li_units", Math.max(1, num(e.target.value)))} />
            </label>
            <label className="field">
              <span>Other lower-income homes (not deed-restricted)</span>
              <input type="number" min={0} inputMode="numeric" value={p.li_ndr_units} onChange={(e) => set("li_ndr_units", num(e.target.value))} />
            </label>
            <label className="field">
              <span>Moderate-income homes</span>
              <input type="number" min={0} inputMode="numeric" value={p.mod_units} onChange={(e) => set("mod_units", num(e.target.value))} />
            </label>
            <label className="field">
              <span>Above-moderate (market-rate) homes</span>
              <input type="number" min={0} inputMode="numeric" value={p.above_mod_units} onChange={(e) => set("above_mod_units", num(e.target.value))} />
            </label>
          </div>
        </fieldset>
        <p className="small muted">Inputs are limited to what is known when a project is approved. Nothing leaves your browser.</p>
      </form>

      <section className="panel result-panel" aria-labelledby="result-h">
        <div className="panel-title">
          <h2 id="result-h" style={h2}>Model estimate</h2>
          <Provenance kind="modeled" source={`logistic regression, ${int(model.training_n)} projects`} />
        </div>
        <RiskInterval estimate={est} />
        <ContributionBars contributions={est.contributions} />
      </section>
    </div>
    <Scenario homes={p.li_units} baselinePct={chance.point} lowPct={chance.low} highPct={chance.high} />
    </>
  );
}

/** Calibration on the 2023 test year, shown as "chance a permit is linked" to match the rest of the app. */
function Calibration({ bins, observedLinked, lag }: { bins: NonNullable<Evaluation["calibration_test_2023"]>; observedLinked: number; lag?: { n: number; stalled_share: number } }) {
  // The file sorts groups by chance of no permit, ascending. The app speaks in chance linked, so list lowest chance linked first.
  const rows = [...bins].reverse();
  const total = bins.reduce((n, b) => n + b.n, 0);
  const predictedLinked = 1 - bins.reduce((n, b) => n + b.mean_predicted * b.n, 0) / total;
  const optimistic = bins.every((b) => 1 - b.mean_predicted > 1 - b.observed);
  return (
    <div className="grid">
      <h3 style={{ fontFamily: "var(--font-body)" }}>Calibration on 2023 projects</h3>
      <p className="small muted">
        Projects sorted by the model's estimate and split into five equal groups. Across all of them the model expected a{" "}
        <b className="num">{pct(predictedLinked, 0)}</b> chance of a linked permit; <b className="num">{pct(observedLinked, 0)}</b> actually had one.
        {optimistic ? " It was too optimistic in every group, so read the ranges as optimistic, not as forecasts." : ""}
        {lag && (
          <> Late reporting is a possible cause, but keeping only the {int(lag.n)} projects in jurisdictions that report through 2025 leaves the no-permit share at {pct(lag.stalled_share, 0)}, so it is not shown to explain the gap.</>
        )}
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th scope="col">Group</th><th scope="col" className="num">Predicted chance linked</th><th scope="col" className="num">Actually linked</th><th scope="col" className="num">Projects</th></tr>
          </thead>
          <tbody>
            {rows.map((b, i) => (
              <tr key={b.mean_predicted}><th scope="row">{i === 0 ? "Lowest estimates" : i === rows.length - 1 ? "Highest estimates" : `Group ${i + 1}`}</th><td className="num">{pct(1 - b.mean_predicted, 0)}</td><td className="num">{pct(1 - b.observed, 0)}</td><td className="num">{int(b.n)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function Accuracy() {
  const ev = useEvaluation().data;
  if (!ev) return null;
  const t = ev.test_2023;
  const sc = ev.santa_clara_holdout;
  const fiveUnits = sc.by_unit_category?.["5+"];
  const adu = sc.by_unit_category?.ADU;
  return (
    <section className="panel" aria-labelledby="acc-h">
      <div className="panel-title">
        <h2 id="acc-h" style={h2}>How good is it?</h2>
        <Provenance kind="modeled" source="ml/train.py, reports/model_evaluation.json" />
      </div>
      <ul className="fine">
        <li>
          2023 projects, not used for fitting ({int(t.model.n)}): ranking score (AUC) <b className="num">{t.model.auc?.toFixed(2)}</b>{" "}
          (95% range {t.model.auc_95ci_bootstrap[0].toFixed(2)} to {t.model.auc_95ci_bootstrap[1].toFixed(2)}); a coin flip is 0.50. Error (Brier){" "}
          <b className="num">{t.model.brier.toFixed(3)}</b> versus {t.global_rate.brier.toFixed(3)} for always guessing the average.
        </li>
        <li>
          Santa Clara County, held out of fitting ({int(sc.model.n)}): AUC <b className="num">{sc.model.auc?.toFixed(2)}</b>, versus{" "}
          {sc.unit_category_rate.auc?.toFixed(2)} for a unit-type-only baseline. {pct(sc.model.stalled_share, 0)} of those projects had no linked permit.
        </li>
        <li>
          This is a county-level check. Cupertino has 3 labelled projects, so no accuracy is claimed for Cupertino alone.
          {fiveUnits && adu && (
            <> Inside Santa Clara, projects of 5 or more homes ranked moderately (AUC {fiveUnits.auc?.toFixed(2)}, {int(fiveUnits.n)} projects); accessory units did not (AUC {adu.auc?.toFixed(2)}, {int(adu.n)} projects).</>
          )}
        </li>
        <li>2023 carries a caveat: more 2023 projects have no linked permit than earlier years. Late reporting may be part of the reason, but the cause is not established.</li>
      </ul>
      {ev.calibration_test_2023 && <Calibration bins={ev.calibration_test_2023} observedLinked={1 - t.model.stalled_share} lag={ev.test_2023_reporting_lag_sensitivity?.jurisdictions_reporting_through_2025} />}
    </section>
  );
}

export default function Predict() {
  const model = useModel();
  return (
    <div className="page">
      <PageHead
        eyebrow="Predict"
        title="How likely is one project to reach a building permit?"
        lede="Describe one approved project and get an estimate of its chances, with the reasons behind it and an honest range. It all runs in your browser."
      />
      <div className="grid">
        <Notice neutral>
          An estimate from statewide, self-reported records. It is not a permit decision and not a judgement of any project&rsquo;s
          merits. &ldquo;No permit&rdquo; means none was linked within 730 days, which includes permits never reported or matched.
        </Notice>
        <TrustStrip />
        {model.isPending ? (
          <StateBlock variant="loading" title="Loading the model" />
        ) : model.isError ? (
          <StateBlock variant="unavailable" level={2} title="The model file is not available" waitingOn="the model export">
            No estimate can be shown, and none is invented. Run <code>ml/train.py</code> and rebuild to produce <code>api/exports/model.json</code>.
          </StateBlock>
        ) : (
          <>
            <Calculator model={model.data} />
            <Accuracy />
          </>
        )}
      </div>
    </div>
  );
}
