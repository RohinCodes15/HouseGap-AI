import { useMemo, useState } from "react";
import { Result } from "../components/Result";
import { int } from "../lib/format";
import { scoreProject, useModel, type Model, type ProjectInput } from "../lib/model";

const TYPE_LABEL: Record<string, string> = {
  "5+": "Apartment or condo building (5+ homes)",
  "2 to 4": "Small building (2 to 4 homes)",
  SFA: "Townhouse",
  SFD: "Single-family house",
  ADU: "Accessory dwelling unit (backyard home)",
  MH: "Mobile home",
};
const titleCase = (s: string) => s.toLowerCase().replace(/(^|\s)\w/g, (c) => c.toUpperCase());
const num = (v: string) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(100000, Math.max(0, Math.round(n))) : 0;
};

const EXAMPLES: { name: string; p: ProjectInput }[] = [
  { name: "80-home rental building", p: { unit_category: "5+", owner: false, li_units: 80, above_mod_units: 0, mod_units: 0, density_bonus: false, li_ndr_units: 0, county: "SANTA CLARA" } },
  { name: "Mixed building: 20 affordable, 100 market-rate, density bonus", p: { unit_category: "5+", owner: false, li_units: 20, above_mod_units: 100, mod_units: 0, density_bonus: true, li_ndr_units: 0, county: "SANTA CLARA" } },
  { name: "Large ownership project like The Rise as first approved", p: { unit_category: "5+", owner: true, li_units: 1201, above_mod_units: 1201, mod_units: 0, density_bonus: false, li_ndr_units: 0, county: "SANTA CLARA" } },
];

function Form({ model }: { model: Model }) {
  const [p, setP] = useState<ProjectInput>(EXAMPLES[0]!.p);
  const est = useMemo(() => scoreProject(model, p), [model, p]);
  const set = <K extends keyof ProjectInput>(k: K, v: ProjectInput[K]) => setP((s) => ({ ...s, [k]: v }));

  return (
    <div className="two">
      <form onSubmit={(e) => e.preventDefault()} aria-label="Project details">
        <p className="examples">
          Try an example:{" "}
          {EXAMPLES.map((e) => (
            <button key={e.name} type="button" className="link" onClick={() => setP(e.p)}>{e.name}</button>
          ))}
        </p>
        <label>
          County
          <select value={p.county} onChange={(e) => set("county", e.target.value)}>
            {Object.keys(model.county_prior).sort().map((c) => <option key={c} value={c}>{titleCase(c)}</option>)}
          </select>
        </label>
        <label>
          Type of housing
          <select value={p.unit_category} onChange={(e) => set("unit_category", e.target.value)}>
            {model.unit_categories.map((c) => <option key={c} value={c}>{TYPE_LABEL[c] ?? c}</option>)}
          </select>
        </label>
        <label>
          Affordable homes (lower-income, deed-restricted)
          <input type="number" min={1} inputMode="numeric" value={p.li_units} onChange={(e) => set("li_units", Math.max(1, num(e.target.value)))} />
        </label>
        <label>
          Moderate-income homes
          <input type="number" min={0} inputMode="numeric" value={p.mod_units} onChange={(e) => set("mod_units", num(e.target.value))} />
        </label>
        <label>
          Market-rate homes
          <input type="number" min={0} inputMode="numeric" value={p.above_mod_units} onChange={(e) => set("above_mod_units", num(e.target.value))} />
        </label>
        <label className="check">
          <input type="checkbox" checked={!p.owner} onChange={(e) => set("owner", !e.target.checked)} />
          Rental (uncheck if the homes will be sold)
        </label>
        <label className="check">
          <input type="checkbox" checked={p.density_bonus} onChange={(e) => set("density_bonus", e.target.checked)} />
          Uses a state density bonus
        </label>
        <p className="source">Only details known on the day a project is approved. Everything runs in your browser.</p>
      </form>
      <div aria-live="polite">
        <Result est={est} />
        <p className="source">
          Model trained on {int(model.training_n)} approved projects. Change any detail on the left to see how the risk moves.
        </p>
      </div>
    </div>
  );
}

export default function Check() {
  const model = useModel();
  return (
    <>
      <h1>Check a project</h1>
      <p className="lead">Describe an approved affordable housing project. The model estimates how likely it is to have no building permit two years later, and why.</p>
      {model.isPending ? (
        <p className="muted">Loading the model&hellip;</p>
      ) : model.isError ? (
        <p className="error">The model file could not be loaded. Run <code>ml/train.py</code>, then restart the site.</p>
      ) : (
        <Form model={model.data} />
      )}
    </>
  );
}
