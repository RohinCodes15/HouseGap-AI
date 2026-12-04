import { useState } from "react";
import { Provenance } from "../../components/Provenance";
import { categoryLabel } from "../../lib/data";
import { EMPTY_FILTERS, STATUS_LABEL, STATUSES, type Filters, type Status } from "../../lib/filters";

interface FilterPanelProps {
  filters: Filters;
  options: { years: number[]; categories: string[] };
  activeCount: number;
  onChange: (next: Filters) => void;
}

export function FilterPanel({ filters, options, activeCount, onChange }: FilterPanelProps) {
  const [open, setOpen] = useState(false);
  const set = (patch: Partial<Filters>) => onChange({ ...filters, ...patch });
  const toggleType = (t: string) =>
    set({ types: filters.types.includes(t) ? filters.types.filter((x) => x !== t) : [...filters.types, t] });

  return (
    <aside className="filters" aria-label="Filters">
      <button type="button" className="btn ghost filters-toggle" aria-expanded={open} aria-controls="filters-body" onClick={() => setOpen(!open)}>
        Filters{activeCount ? ` (${activeCount})` : ""}
      </button>
      <form id="filters-body" className={open ? "filters-body" : "filters-body closed"} onSubmit={(e) => e.preventDefault()}>
        <label className="field">
          <span>City or county</span>
          <input type="search" value={filters.q} maxLength={60} placeholder="For example, Cupertino" onChange={(e) => set({ q: e.target.value })} />
        </label>
        <div className="field-pair">
          <label className="field">
            <span>Approved from</span>
            <select value={filters.from ?? ""} onChange={(e) => set({ from: e.target.value ? Number(e.target.value) : null })}>
              <option value="">Any year</option>
              {options.years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </label>
          <label className="field">
            <span>to</span>
            <select value={filters.to ?? ""} onChange={(e) => set({ to: e.target.value ? Number(e.target.value) : null })}>
              <option value="">Any year</option>
              {options.years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </label>
        </div>
        <fieldset className="field">
          <legend>Project type</legend>
          {options.categories.map((c) => (
            <label key={c} className="check">
              <input type="checkbox" checked={filters.types.includes(c)} onChange={() => toggleType(c)} />
              <span>{categoryLabel(c)}</span>
            </label>
          ))}
        </fieldset>
        <fieldset className="field">
          <legend>Permit status</legend>
          <label className="check">
            <input type="radio" name="status" checked={filters.status === null} onChange={() => set({ status: null })} />
            <span>Any</span>
          </label>
          {STATUSES.map((st: Status) => (
            <label key={st} className="check">
              <input type="radio" name="status" checked={filters.status === st} onChange={() => set({ status: st })} />
              <span>{STATUS_LABEL[st]}</span>
            </label>
          ))}
        </fieldset>
        <label className="field">
          <span>Minimum lower-income homes</span>
          <input
            type="number"
            min={1}
            inputMode="numeric"
            value={filters.minHomes ?? ""}
            onChange={(e) => set({ minHomes: e.target.value ? Number(e.target.value) : null })}
          />
        </label>
        <label className="field is-modeled">
          <span>Model estimate band <Provenance kind="modeled" source="needs the model" /></span>
          <select disabled aria-describedby="band-note">
            <option>Not available</option>
          </select>
          <small id="band-note" className="muted">Appears once a trained model exists. It filters on estimates, never on observed outcomes.</small>
        </label>
        <button type="button" className="btn ghost small" disabled={!activeCount} onClick={() => onChange(EMPTY_FILTERS)}>
          Reset filters
        </button>
      </form>
    </aside>
  );
}
