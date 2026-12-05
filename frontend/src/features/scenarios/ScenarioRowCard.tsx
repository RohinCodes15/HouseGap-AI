import { linkedChance } from "../../components/ModelPanel";
import { Provenance } from "../../components/Provenance";
import { scoreProject, type Model } from "../../lib/model";
import { categoryLabel, int, SMALL_SAMPLE_N } from "../../lib/data";
import { effectiveChance, MAX_HOMES, MIN_HOMES, type ScenarioRow, type TypeRate } from "../../lib/scenario";

interface RowProps {
  index: number;
  row: ScenarioRow;
  rates: TypeRate[];
  model?: Model;
  onChange: (next: ScenarioRow) => void;
  onRemove: () => void;
}

export function ScenarioRowCard({ index, row, rates, model, onChange, onRemove }: RowProps) {
  // Cupertino is in Santa Clara County, so the model's county history for it is used; other inputs stay at zero.
  const modeled = model
    ? linkedChance(scoreProject(model, { unit_category: row.type, owner: false, li_units: row.homes, above_mod_units: 0, mod_units: 0, density_bonus: false, li_ndr_units: 0, county: "SANTA CLARA" }))
    : null;
  const rate = rates.find((r) => r.type === row.type);
  const starting = rate?.startingPercent ?? 0;
  const yours = effectiveChance(row, rates);
  const moved = yours !== starting;
  const name = `Project ${index + 1}, ${categoryLabel(row.type)}, ${int(row.homes)} homes`;
  const sliderId = `chance-${index}`;
  const setChance = (value: number) => onChange({ ...row, chance: Math.min(100, Math.max(0, Math.round(value))) });

  return (
    <li className="srow" style={{ ["--i" as string]: Math.min(index, 6) }}>
      <div className="srow-head">
        <b>{categoryLabel(row.type)}</b>
        <label className="srow-homes small">
          <span>Lower-income homes</span>
          <input
            type="number"
            min={MIN_HOMES}
            max={MAX_HOMES}
            inputMode="numeric"
            value={row.homes}
            aria-label={`${name}: number of lower-income homes`}
            onChange={(e) => {
              const n = Math.round(Number(e.target.value));
              if (Number.isFinite(n) && n >= MIN_HOMES && n <= MAX_HOMES) onChange({ ...row, homes: n });
            }}
          />
        </label>
        <button type="button" className="btn ghost small" onClick={onRemove} aria-label={`Remove ${name}`}>
          Remove
        </button>
      </div>

      <div className="srow-cols">
        <div className="srow-obs">
          <Provenance kind="observed" source="statewide history" />
          <p className="small">
            <b className="num">{starting}%</b> of <span className="num">{int(rate?.n ?? 0)}</span> statewide {categoryLabel(row.type).toLowerCase()} projects had a linked building permit within 730 days.
            {(rate?.n ?? 0) < SMALL_SAMPLE_N && <span className="badge-small"> Small sample, read with caution.</span>}
          </p>
          <p className="small muted">A floor: unreported permits count as none.</p>
          {modeled && (
            <>
              <Provenance kind="modeled" source="in-browser model, Santa Clara County" />
              <p className="small">
                Model estimate for this size and type: <b className="num">{modeled.low === modeled.high ? `about ${modeled.point}` : `${modeled.low} to ${modeled.high}`}%</b> chance of a linked permit.{" "}
                <button type="button" className="btn ghost small" onClick={() => onChange({ ...row, chance: modeled.point })}>Use the model estimate</button>
              </p>
            </>
          )}
        </div>

        <div className="srow-yours">
          <Provenance kind="hypothetical" source="your assumption" />
          <label htmlFor={sliderId} className="small">Your chance of a building permit within 730 days <span className="muted">(not a prediction)</span></label>
          <div className="slider-line">
            <div className="slider-wrap">
              <input
                id={sliderId}
                type="range"
                min={0}
                max={100}
                step={1}
                value={yours}
                aria-valuetext={`${yours} percent, your assumption. Starting chance ${starting} percent.`}
                onChange={(e) => setChance(Number(e.target.value))}
              />
              <span className="start-tick" style={{ left: `${starting}%` }} aria-hidden="true" />
            </div>
            <label className="pct-field">
              <input
                type="number"
                min={0}
                max={100}
                inputMode="numeric"
                value={yours}
                aria-label={`${name}: your chance in percent`}
                onChange={(e) => {
                  if (e.target.value !== "") setChance(Number(e.target.value));
                }}
              />
              <span aria-hidden="true">%</span>
            </label>
          </div>
          <p className="small">
            Starting {starting}% · yours {yours}%{moved ? ` (${yours > starting ? "+" : "−"}${Math.abs(yours - starting)} points)` : ""}
          </p>
          <button
            type="button"
            className="btn ghost small"
            disabled={row.chance === null}
            onClick={() => onChange({ ...row, chance: null })}
            aria-label={`Reset ${name} to its starting chance`}
          >
            Reset to starting
          </button>
        </div>

      </div>
    </li>
  );
}
