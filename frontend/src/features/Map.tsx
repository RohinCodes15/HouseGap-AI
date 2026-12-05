import { useMemo, useState } from "react";
import { Link } from "react-router";
import { linkedChance } from "../components/ModelPanel";
import { PageHead } from "../components/Panels";
import { Provenance } from "../components/Provenance";
import { StateBlock } from "../components/StateBlock";
import { int } from "../lib/data";
import { useModel } from "../lib/model";
import { classify, KIND, usePlaces, type Kind, type Place } from "../lib/places";
import { CityMap, type MapItem } from "./map/CityMap";

const LARGE_PROJECT_HOMES = 500; // peers.json: only two projects statewide are as large as Vallco
const ORDER: Kind[] = ["high", "mid", "low", "waiting", "permitted", "built"];
const TYPE: Record<string, string> = { "5+": "apartment or condo building", "2 to 4": "small building", SFA: "townhouse", SFD: "house", ADU: "backyard home (ADU)", MH: "mobile home" };
const date = (iso: string | null) => (iso ? new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "short", timeZone: "UTC" }) : null);

function Detail({ item, est }: { item: MapItem; est?: ReturnType<typeof classify>["est"] }) {
  const p = item.place;
  const k = KIND[item.kind];
  const chance = est ? linkedChance(est) : null;
  const reasons = est ? [...est.contributions].filter((c) => Math.abs(c.effect) >= 0.01).sort((a, b) => Math.abs(b.effect) - Math.abs(a.effect)).slice(0, 3) : [];
  return (
    <div className="map-detail" aria-live="polite">
      <p className="map-tag"><span className="map-dot" style={{ background: k.color }} />{k.label}</p>
      <h2>{p.label}</h2>
      <p className="muted">
        {int(p.homes)} {p.homes === 1 ? "home" : "homes"}, {TYPE[p.unit_category] ?? p.unit_category}
        {p.affordable > 0 && <>, <b>{int(p.affordable)} affordable</b></>}
        {p.tenure ? `, ${p.tenure === "Owner" ? "for sale" : "rental"}` : ""}
      </p>
      <ul className="map-times">
        {p.approved && <li>Approved {date(p.approved)}</li>}
        {p.permit && <li>Permit issued {date(p.permit)}</li>}
        {p.built && <li>Finished {date(p.built)}</li>}
      </ul>
      {chance && est ? (
        <div className="map-est">
          <Provenance kind="modeled" source="statewide model, scored in your browser" />
          <p className="map-big num">
            {chance.low === chance.high ? `About ${chance.low}%` : `${chance.low}% to ${chance.high}%`} <span>chance a permit is linked within 730 days</span>
          </p>
          {reasons.length > 0 && (
            <ul className="map-reasons">
              {reasons.map((c) => <li key={c.feature}>{c.label}: {c.effect > 0 ? "lowers the chance" : "raises the chance"}</li>)}
            </ul>
          )}
          {p.affordable >= LARGE_PROJECT_HOMES && <p className="small map-warn">Very few projects this large exist statewide, so the model has almost no precedent here. Treat this estimate as the least reliable on the map.</p>}
          <p className="small muted">A statewide estimate from this project&rsquo;s details at approval, not a forecast for this site. It cannot see financing or local conditions, and no accuracy is claimed for Cupertino.</p>
        </div>
      ) : item.kind === "waiting" ? (
        <p className="small muted">No affordable homes in this record, so it is outside what the model was trained to score.</p>
      ) : (
        <p className="small muted">This record already has {item.kind === "built" ? "a finish date" : "a permit"} in the state data, so there is nothing left to estimate.</p>
      )}
    </div>
  );
}

export default function Map() {
  const places = usePlaces();
  const model = useModel();
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const scored = useMemo(() => (places.data?.records ?? []).map((place) => ({ place, ...classify(place, model.data) })), [places.data, model.data]);
  const items: MapItem[] = useMemo(() => scored.map(({ place, kind }) => ({ place, kind })), [scored]);
  const counts = useMemo(() => {
    const c = Object.fromEntries(ORDER.map((k) => [k, 0])) as Record<Kind, number>;
    for (const s of scored) c[s.kind] += 1;
    return c;
  }, [scored]);
  const current = scored.find((s) => s.place.id === selected);
  const q = query.trim().toLowerCase();
  const matches = q.length >= 2 ? scored.filter((s) => s.place.label.toLowerCase().includes(q)).slice(0, 6) : [];
  const pick = (p: Place) => { setSelected(p.id); setQuery(""); };

  return (
    <div className="page">
      <PageHead
        eyebrow="Map"
        title="Cupertino, home by home"
        lede="Every home Cupertino reported to the state from 2018 to 2025, drawn as blocks. Taller blocks hold more homes. Select one to see where it stands."
      />
      {places.isError ? (
        <StateBlock variant="unavailable" level={2} title="The map data is not available" waitingOn="ml/baseline/cupertino_map.json">
          No records are shown and none are invented.
        </StateBlock>
      ) : (
        <div className="map-grid">
          <div className="map-col">
            <CityMap items={items} selected={selected} onSelect={setSelected} onEmpty={() => setSelected(null)} />
            <p className="small muted">
              Drag to move, right-drag or Ctrl-drag to tilt and turn, scroll to zoom. Projects under 5 homes are shown at street level only. Base map: OpenStreetMap contributors via OpenFreeMap.
            </p>
          </div>
          <aside className="panel map-side">
            <Provenance kind="observed" source="HCD APR Table A2, Cupertino rows, 2018 to 2025" />
            <label className="map-search">
              Find an address
              <input type="search" placeholder="Wolfe Rd, Stevens Creek" value={query} onChange={(e) => setQuery(e.target.value)} />
            </label>
            {matches.length > 0 && (
              <ul className="map-matches">
                {matches.map((m) => (
                  <li key={m.place.id}>
                    <button type="button" onClick={() => pick(m.place)}>
                      <span className="map-dot" style={{ background: KIND[m.kind].color }} />{m.place.label} <small>({int(m.place.homes)})</small>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {q.length >= 2 && matches.length === 0 && <p className="small muted">No record with that address.</p>}
            {current ? <Detail item={current} est={current.est} /> : <p className="muted">Select a block to see its details.</p>}
            <Link className="btn ghost" to="/email">Write to the City Council</Link>
            <h3 className="map-key-h">Key</h3>
            <ul className="map-key">
              {ORDER.map((k) => (
                <li key={k}><span className="map-dot" style={{ background: KIND[k].color }} />{KIND[k].label}<span className="num">{counts[k]}</span></li>
              ))}
            </ul>
          </aside>
        </div>
      )}
    </div>
  );
}
