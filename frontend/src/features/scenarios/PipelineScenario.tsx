import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { Notice } from "../../components/Panels";
import { Provenance } from "../../components/Provenance";
import { categoryLabel, int, lowerIncome } from "../../lib/data";
import { useModel } from "../../lib/model";
import {
  effectiveChance,
  MAX_HOMES,
  MAX_ROWS,
  MIN_HOMES,
  outcome,
  parseScenario,
  remainingTarget,
  startingChance,
  typeRates,
  writeScenario,
  type ScenarioRow,
} from "../../lib/scenario";
import type { Snapshot } from "../../lib/schema";
import { ScenarioResults } from "./ScenarioResults";
import { ScenarioRowCard } from "./ScenarioRowCard";

const ANNOUNCE_DELAY_MS = 700;

export function PipelineScenario({ s }: { s: Snapshot }) {
  const [params, setParams] = useSearchParams();
  const model = useModel().data;
  const rates = useMemo(() => typeRates(s), [s]);
  const types = rates.map((r) => r.type);
  // Rows live in local state so controls respond instantly (a held arrow key repeats faster than a URL update).
  // The address mirrors them, so a scenario can be shared and restored.
  const [rows, setRows] = useState<ScenarioRow[]>(() => parseScenario(params, types));
  useEffect(() => {
    setParams((prev) => writeScenario(prev, rows), { replace: true });
  }, [rows, setParams]);
  const { target, reported } = lowerIncome(s.rhna.cupertino_cycle6);
  const remaining = remainingTarget(target, reported);

  const [newType, setNewType] = useState(types[0] ?? "");
  const [newHomes, setNewHomes] = useState("");
  const [error, setError] = useState("");

  const startOf = (r: ScenarioRow) => startingChance(r, rates);
  const yoursOf = (r: ScenarioRow) => effectiveChance(r, rates);
  const starting = outcome(rows, startOf);
  const yours = outcome(rows, yoursOf);
  const changed = rows.some((r) => yoursOf(r) !== startOf(r));

  const write = (next: ScenarioRow[]) => setRows(next);
  const update = (i: number, row: ScenarioRow) => write(rows.map((r, j) => (j === i ? row : r)));
  const remove = (i: number) => write(rows.filter((_, j) => j !== i));

  const add = () => {
    const homes = Number(newHomes);
    if (!Number.isInteger(homes) || homes < MIN_HOMES || homes > MAX_HOMES) {
      setError(`Enter a whole number of lower-income homes from ${MIN_HOMES} to ${int(MAX_HOMES)}.`);
      return;
    }
    setError("");
    setNewHomes("");
    write([...rows, { type: newType, homes, chance: null }]);
  };

  // One polite announcement after the user stops changing things, not on every slider tick.
  const summary = `Expected homes with a building permit: ${int(Math.round(starting.expected))} at starting chances${changed ? `, ${int(Math.round(yours.expected))} at your chances` : ""}.`;
  const [announce, setAnnounce] = useState("");
  useEffect(() => {
    const id = setTimeout(() => setAnnounce(rows.length ? summary : ""), ANNOUNCE_DELAY_MS);
    return () => clearTimeout(id);
  }, [summary, rows.length]);

  return (
    <div className="sim">
      <div className="sim-left">
        <Notice>
          Hypothetical. You are listing projects that do not exist and choosing chances yourself. The result is arithmetic on your
          assumptions, not a forecast, and not evidence that any policy or action works.
        </Notice>

        <form
          className="panel add-row"
          onSubmit={(e) => {
            e.preventDefault();
            add();
          }}
        >
          <h2 className="card-title">Add a hypothetical project</h2>
          <div className="add-fields">
            <label className="field">
              <span>Project type</span>
              <select value={newType} onChange={(e) => setNewType(e.target.value)}>
                {types.map((t) => <option key={t} value={t}>{categoryLabel(t)}</option>)}
              </select>
            </label>
            <label className="field">
              <span>Lower-income homes</span>
              <input
                type="number"
                min={MIN_HOMES}
                max={MAX_HOMES}
                inputMode="numeric"
                value={newHomes}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "add-error" : undefined}
                onChange={(e) => setNewHomes(e.target.value)}
              />
            </label>
            <button type="submit" className="btn" disabled={rows.length >= MAX_ROWS}>Add project</button>
          </div>
          {error && <p id="add-error" className="field-error" role="alert">{error}</p>}
          {rows.length >= MAX_ROWS && <p className="small muted">Limit of {MAX_ROWS} projects reached.</p>}
        </form>

        {rows.length > 0 && (
          <>
            <div className="panel-title">
              <h2 className="card-title">Your projects <span className="muted num">({rows.length})</span></h2>
              <div className="tools">
              <button type="button" className="btn ghost small" disabled={rows.every((r) => r.chance === null)} onClick={() => write(rows.map((r) => ({ ...r, chance: null })))}>
                Reset all chances
              </button>
              <button type="button" className="btn ghost small" onClick={() => write([])}>Clear projects</button>
              </div>
            </div>
            <p className="small muted model-line">
              <Provenance kind="modeled" source="in-browser model" /> Each project shows the model's estimate beside the statewide history; you can copy it into your own chance. Use Predict for a full profile.
            </p>
            <ul className="srows" aria-label="Hypothetical projects">
              {rows.map((r, i) => (
                <ScenarioRowCard key={`${i}-${r.type}`} index={i} row={r} rates={rates} model={model} onChange={(next) => update(i, next)} onRemove={() => remove(i)} />
              ))}
            </ul>
          </>
        )}
      </div>

      {rows.length > 0 && (
        <a className="sum-bar" href="#hyp-h">
          <span>Hypothetical: {changed ? `yours ${int(Math.round(yours.expected))} · ` : ""}starting {int(Math.round(starting.expected))} homes with a permit</span>
          <b>See results</b>
        </a>
      )}
      <div className="sim-right">
        <ScenarioResults target={target} reported={reported} remaining={remaining} rowCount={rows.length} starting={starting} yours={yours} changed={changed} announce={announce} />
      </div>
    </div>
  );
}
