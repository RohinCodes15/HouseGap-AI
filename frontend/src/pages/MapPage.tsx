import { useMemo, useState } from "react";
import { CityMap, type MapItem } from "../components/CityMap";
import { ModelTrace } from "../components/ModelTrace";
import { Result } from "../components/Result";
import { int, pct } from "../lib/format";
import { scoreProject, useModel, type Model } from "../lib/model";
import { classify, KIND, usePlaces, type Kind, type Place } from "../lib/places";

const ORDER: Kind[] = ["risk-high", "risk-medium", "risk-low", "waiting", "permitted", "built"];
const TYPE: Record<string, string> = { "5+": "apartment or condo building", "2 to 4": "small building", SFA: "townhouse", SFD: "house", ADU: "backyard home (ADU)", MH: "mobile home" };
const date = (iso: string | null) =>
  iso ? new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "short", timeZone: "UTC" }) : null;

interface Stats { n: number; built: number; permitted: number; waiting: number }

function Detail({ item, est, stats }: { item: MapItem; est?: ReturnType<typeof classify>["est"]; stats?: Stats }) {
  const p = item.place;
  const k = KIND[item.kind];
  return (
    <div className="detail">
      <p className="tag" style={{ background: k.color }}>{k.label}</p>
      <h2>{p.label}</h2>
      <p className="muted">
        {int(p.homes)} {p.homes === 1 ? "home" : "homes"}, {TYPE[p.unit_category] ?? p.unit_category}
        {p.affordable > 0 && <>, <b>{int(p.affordable)} affordable</b></>}
        {p.tenure ? `, ${p.tenure === "Owner" ? "for sale" : "rental"}` : ""}
      </p>
      <ul className="timeline-list">
        {p.approved && <li>Approved {date(p.approved)}</li>}
        {p.permit && <li>Permit issued {date(p.permit)}</li>}
        {p.built && <li>Finished {date(p.built)}</li>}
      </ul>
      {est && (
        <>
          <h3 className="sub-h">{p.status === "approved" ? "Model risk" : "What the model would have predicted at approval"}</h3>
          <Result est={est} compact level={4} />
          {p.status !== "approved" && (
            <p className="note">
              What really happened: <b>{p.status === "built" ? "built" : "permit issued"}</b>.
              {p.affordable === 0 && " This project has no affordable homes, so the model's number is only a rough check."}
            </p>
          )}
        </>
      )}
      {stats && stats.n > 1 && (
        <>
          <h3 className="sub-h">Other {TYPE[p.unit_category] ?? p.unit_category}s in Cupertino ({int(stats.n)})</h3>
          <div className="stat-bar" aria-hidden="true">
            <span style={{ width: pct(stats.built / stats.n), background: KIND.built.color }} />
            <span style={{ width: pct(stats.permitted / stats.n), background: KIND.permitted.color }} />
            <span style={{ width: pct(stats.waiting / stats.n), background: KIND.waiting.color }} />
          </div>
          <p className="small">
            {pct(stats.built / stats.n)} built &middot; {pct(stats.permitted / stats.n)} permit issued &middot; {pct(stats.waiting / stats.n)} still waiting for a permit
          </p>
        </>
      )}
    </div>
  );
}

function Imagine({ model }: { model: Model }) {
  const [aff, setAff] = useState(50);
  const [market, setMarket] = useState(50);
  const [rental, setRental] = useState(true);
  const [bonus, setBonus] = useState(false);
  const est = scoreProject(model, {
    unit_category: "5+", owner: !rental, li_units: Math.max(1, aff), above_mod_units: market, mod_units: 0,
    density_bonus: bonus, li_ndr_units: 0, county: "SANTA CLARA",
  });
  const n = (v: string) => Math.max(0, Math.min(5000, Math.round(Number(v) || 0)));
  return (
    <div className="detail">
      <p className="tag" style={{ background: "#34495e" }}>Empty spot</p>
      <h2>What if a new project were approved here?</h2>
      <div className="mini-form">
        <label>Affordable homes<input type="number" min={1} value={aff} onChange={(e) => setAff(Math.max(1, n(e.target.value)))} /></label>
        <label>Market-rate homes<input type="number" min={0} value={market} onChange={(e) => setMarket(n(e.target.value))} /></label>
        <label className="check"><input type="checkbox" checked={rental} onChange={(e) => setRental(e.target.checked)} />Rental</label>
        <label className="check"><input type="checkbox" checked={bonus} onChange={(e) => setBonus(e.target.checked)} />Density bonus</label>
      </div>
      <Result est={est} compact level={4} />
      <p className="source">The model looks at the project and the county, not the exact street, so this answer is the same anywhere in Cupertino.</p>
    </div>
  );
}

export default function MapPage() {
  const places = usePlaces();
  const model = useModel();
  const [selected, setSelected] = useState<string | null>(null);
  const [empty, setEmpty] = useState(false);
  const [query, setQuery] = useState("");

  const scored = useMemo(
    () => (places.data?.records ?? []).map((place) => ({ place, ...classify(place, model.data) })),
    [places.data, model.data],
  );
  const items: MapItem[] = useMemo(() => scored.map(({ place, kind }) => ({ place, kind })), [scored]);
  const counts = useMemo(() => {
    const c = Object.fromEntries(ORDER.map((k) => [k, 0])) as Record<Kind, number>;
    for (const s of scored) c[s.kind] += 1;
    return c;
  }, [scored]);
  const current = scored.find((s) => s.place.id === selected);
  const traced = current ?? scored.find((s) => s.place.affordable > 0 && s.place.homes > 1000);
  const stats = useMemo(() => {
    if (!current) return undefined;
    const same = scored.filter((s) => s.place.unit_category === current.place.unit_category);
    return {
      n: same.length,
      built: same.filter((s) => s.place.status === "built").length,
      permitted: same.filter((s) => s.place.status === "permitted").length,
      waiting: same.filter((s) => s.place.status === "approved").length,
    };
  }, [scored, current]);
  const matches = query.trim().length >= 2
    ? scored.filter((s) => s.place.label.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 6)
    : [];

  const pick = (p: Place) => { setSelected(p.id); setEmpty(false); setQuery(""); };

  return (
    <>
      <div className="map-head">
        <h1>Cupertino housing map</h1>
        <p className="lead">
          The problem: a city can approve affordable homes that then wait years for a building permit. Our AI model, trained on about 3,000
          past projects, estimates which ones are at risk. Below, it scores every home Cupertino reported to the state (2018 to 2025). Click
          any block to watch the model work it out.
        </p>
      </div>
      {traced && model.data && <ModelTrace key={traced.place.id} model={model.data} place={traced.place} />}
      <div className="map-grid">
        <div className="map-col">
          {places.isError ? (
            <div className="map map-failed">The map data could not be loaded.</div>
          ) : (
            <CityMap items={items} selected={selected} onSelect={(id) => { setSelected(id); setEmpty(false); }} onEmpty={() => { setSelected(null); setEmpty(true); }} />
          )}
          <p className="source">Drag to move. Right-drag (or Ctrl-drag) to tilt and turn. Scroll to zoom. Small projects are shown at street level only, for privacy.</p>
        </div>
        <aside className="panel">
          <label className="search">
            Find an address
            <input type="search" placeholder="e.g. Wolfe Rd or Stevens Creek" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
          {matches.length > 0 && (
            <ul className="matches">
              {matches.map((m) => (
                <li key={m.place.id}>
                  <button type="button" onClick={() => pick(m.place)}>
                    <span className="dot" style={{ background: KIND[m.kind].color }} />
                    {m.place.label} <small>({int(m.place.homes)})</small>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {query.trim().length >= 2 && matches.length === 0 && <p className="muted small">No record with that address.</p>}

          {current ? (
            <Detail item={current} est={current.est} stats={stats} />
          ) : empty && model.data ? (
            <Imagine model={model.data} />
          ) : (
            <p className="hint">Click any coloured block to see its details. Click an empty spot to test a new project there.</p>
          )}

          <h3 className="key-h">Key</h3>
          <ul className="key">
            {ORDER.map((k) => (
              <li key={k}>
                <span className="dot" style={{ background: KIND[k].color }} />
                {KIND[k].label}
                <span className="count">{counts[k]}</span>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </>
  );
}
