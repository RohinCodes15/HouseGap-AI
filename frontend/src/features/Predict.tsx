import { ModelStateGate } from "../components/StateBlock";
import { Notice, PageHead } from "../components/Panels";
import { Provenance } from "../components/Provenance";

const CATEGORIES = [
  ["5+", "5 or more homes"],
  ["2 to 4", "2 to 4 homes"],
  ["SFA", "Single-family attached"],
  ["SFD", "Single-family detached"],
  ["MH", "Mobile home"],
  ["ADU", "Accessory dwelling unit"],
] as const;

export default function Predict() {
  return (
    <div className="page">
      <PageHead
        eyebrow="Predict"
        title="How likely is one project to reach a building permit?"
        lede="A model estimate for a single entitled project, with the reasons behind it and an honest range."
      />
      <div className="grid">
        <Notice neutral>
          An estimate from statewide, self-reported records. It is not a permit decision and not a judgement of any project&rsquo;s
          merits.
        </Notice>
        <ModelStateGate
          title="The model is not trained yet"
          fallbackText="No estimate can be shown, and none is invented. When the model and its evaluation are delivered, this page will show a probability with an interval, a calibration note, the factors behind it and similar past projects."
        >
          {null}
        </ModelStateGate>
        <form className="panel" aria-labelledby="inputs-h" onSubmit={(e) => e.preventDefault()}>
          <div className="panel-title">
            <h2 id="inputs-h" style={{ fontSize: "var(--step-1)", fontFamily: "var(--font-body)" }}>Planned inputs</h2>
            <Provenance kind="modeled" source="available once a model exists" />
          </div>
          <fieldset disabled style={{ border: 0, padding: 0, margin: 0, display: "grid", gap: "var(--space-4)", opacity: 0.7 }}>
            <label>
              Unit type
              <select name="unit_category" defaultValue="5+" style={{ display: "block", minHeight: 44, minWidth: 240, marginTop: 4 }}>
                {CATEGORIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
            <label>
              Total homes
              <input name="total_units" type="number" min={1} style={{ display: "block", minHeight: 44, marginTop: 4 }} />
            </label>
            <label>
              Lower-income deed-restricted homes
              <input name="li_units" type="number" min={1} style={{ display: "block", minHeight: 44, marginTop: 4 }} />
            </label>
          </fieldset>
          <p className="small muted">Inputs are limited to what is known when a project is approved, so the estimate never uses information from after the fact.</p>
        </form>
      </div>
    </div>
  );
}
