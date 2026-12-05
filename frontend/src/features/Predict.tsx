import { useMemo, useState } from "react";
import { ContributionBars, RiskInterval } from "../components/ModelPanel";
import { Notice, PageHead } from "../components/Panels";
import { TrustStrip } from "../components/TrustStrip";
import { Provenance } from "../components/Provenance";
import { StateBlock } from "../components/StateBlock";
import { CATEGORY_LABEL, int, pct, useSnapshot } from "../lib/data";
import { scoreProject, useEvaluation, useModel, type Model, type ProjectInput } from "../lib/model";
import { Chat } from "./predict/Chat";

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

  return (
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
  );
}

export function Accuracy() {
  const ev = useEvaluation().data;
  if (!ev) return null;
  const t = ev.test_2023;
  const sc = ev.santa_clara_holdout;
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
        <li>2023 carries a caveat: more 2023 projects have no linked permit than earlier years, partly reporting lag.</li>
      </ul>
    </section>
  );
}

export default function Predict() {
  const model = useModel();
  const evaluation = useEvaluation();
  const snapshot = useSnapshot();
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
            <Chat model={model.data} evaluation={evaluation.data ?? null} snapshot={snapshot.data ?? null} />
            <Accuracy />
          </>
        )}
      </div>
    </div>
  );
}
