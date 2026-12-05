import { useMemo, useState } from "react";
import { Provenance } from "../../components/Provenance";
import { StateBlock } from "../../components/StateBlock";
import { CATEGORY_LABEL, pct } from "../../lib/data";
import { scoreProject, useModel, type Model, type ProjectInput } from "../../lib/model";

const titleCase = (s: string) => s.toLowerCase().replace(/(^|\s)\w/g, (c) => c.toUpperCase());
const clean = (v: string) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(100000, Math.max(0, Math.round(n))) : 0;
};

const START: ProjectInput = {
  unit_category: "5+", owner: false, li_units: 60, above_mod_units: 0, mod_units: 0,
  density_bonus: false, li_ndr_units: 0, county: "SANTA CLARA",
};

function Column({ id, title, model, p, onChange }: { id: string; title: string; model: Model; p: ProjectInput; onChange: (p: ProjectInput) => void }) {
  const est = useMemo(() => scoreProject(model, p), [model, p]);
  const set = <K extends keyof ProjectInput>(k: K, v: ProjectInput[K]) => onChange({ ...p, [k]: v });
  return (
    <section className="panel" aria-labelledby={`${id}-h`}>
      <div className="panel-title">
        <h2 id={`${id}-h`} style={{ fontSize: "var(--step-1)", fontFamily: "var(--font-body)" }}>{title}</h2>
      </div>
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
        <label className="field">
          <span>Lower-income homes</span>
          <input type="number" min={1} inputMode="numeric" value={p.li_units} onChange={(e) => set("li_units", Math.max(1, clean(e.target.value)))} />
        </label>
        <label className="field">
          <span>Market-rate homes</span>
          <input type="number" min={0} inputMode="numeric" value={p.above_mod_units} onChange={(e) => set("above_mod_units", clean(e.target.value))} />
        </label>
        <label className="check">
          <input type="checkbox" checked={p.density_bonus} onChange={(e) => set("density_bonus", e.target.checked)} />
          Uses a density bonus
        </label>
      </div>
      <p className="big-estimate" style={{ marginTop: "var(--space-4)" }}>
        <b className="num" style={{ fontFamily: "var(--font-display)", fontSize: "var(--step-4)" }}>{pct(est.p_no_linked_permit, 0)}</b>
        <span className="small muted"> chance of no linked permit within 730 days. Range {pct(est.interval_low, 0)} to {pct(est.interval_high, 0)}.</span>
      </p>
    </section>
  );
}

export function OneProjectScenario() {
  const { data: model, isLoading, isError } = useModel();
  const [a, setA] = useState<ProjectInput>(START);
  const [b, setB] = useState<ProjectInput>({ ...START, density_bonus: true });
  const delta = useMemo(
    () => (model ? scoreProject(model, b).p_no_linked_permit - scoreProject(model, a).p_no_linked_permit : 0),
    [model, a, b],
  );
  if (isLoading) return <p role="status">Loading the model…</p>;
  if (isError || !model) {
    return (
      <StateBlock variant="unavailable" level={2} title="The model could not be loaded" waitingOn="model export">
        Nothing is calculated without it. This page never shows a made-up result.
      </StateBlock>
    );
  }
  const pts = Math.round(Math.abs(delta) * 100);
  return (
    <div className="grid">
      <div className="tools">
        <Provenance kind="modeled" source={`logistic regression, ${model.training_n.toLocaleString()} projects`} />
        <Provenance kind="hypothetical" source="your changes" />
      </div>
      <div className="predict-grid">
        <Column id="sc-a" title="Project as it is" model={model} p={a} onChange={setA} />
        <Column id="sc-b" title="Project with your change" model={model} p={b} onChange={setB} />
      </div>
      <p role="status" className="small">
        {pts === 0
          ? "The model estimates the same chance for both."
          : `Changing these inputs moves the model's estimate by ${pts} percentage point${pts === 1 ? "" : "s"} ${delta > 0 ? "up" : "down"}.`}
      </p>
    </div>
  );
}
