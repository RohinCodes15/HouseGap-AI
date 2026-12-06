import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { CityMap, type MapItem } from "../components/CityMap";
import { ModelTrace } from "../components/ModelTrace";
import { Result } from "../components/Result";
import { int, pct } from "../lib/format";
import { scoreProject, useModel, type Model } from "../lib/model";
import { classify, KIND, usePlaces, type Kind, type Place } from "../lib/places";
import { usePeers } from "../lib/peers";

const ORDER: Kind[] = ["risk-high", "risk-medium", "risk-low", "waiting", "permitted", "built"];
const TYPE: Record<string, string> = { "5+": "apartment or condo building", "2 to 4": "small building", SFA: "townhouse", SFD: "house", ADU: "backyard home (ADU)", MH: "mobile home" };
const date = (iso: string | null) =>
  iso ? new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "short", timeZone: "UTC" }) : null;

interface Stats { n: number; built: number; permitted: number; waiting: number }

function Actions({ p, est }: { p: Place; est: NonNullable<ReturnType<typeof classify>["est"]> }) {
  const years = p.approved ? Math.floor((Date.parse("2026-01-01") - Date.parse(p.approved)) / 3.156e10) : 0;
  const high = est.p_no_linked_permit >= 0.75;
  return (
    <div className="actions-box">
      <h3 className="sub-h">What the City can do</h3>
      <ul>
        <li>{high ? "Check in with the builder now" : "Check in with the builder at 12 months"}{years >= 1 ? `: approved ${years} year${years > 1 ? "s" : ""} ago with no permit on record.` : "."}</li>
        <li>Ask what is holding it back: funding gap, plan review or financing, and whether City help can close it.</li>
        {high && <li>Line up a backup site for its {int(p.affordable)} affordable homes before the 2031 deadline.</li>}
      </ul>
      <Link className="btn-small" to={`/email?project=${p.id}`}>Email the Council about this project</Link>
    </div>
  );
}

function Detail({ item, est, stats }: { item: MapItem; est?: ReturnType<typeof classify>["est"]; stats?: Stats }) {
  const p = item.place;
  const k = KIND[item.kind];
  const [copied, setCopied] = useState(false);
  const share = () => {
    void navigator.clipboard?.writeText(`${location.origin}/?place=${p.id}`).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };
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
      {est && p.status === "approved" && p.affordable > 0 && <Actions p={p} est={est} />}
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
      <button type="button" className="link small" onClick={share}>{copied ? "Link copied" : "Copy a link to this project"}</button>
    </div>
  );
}

function Progress() {
  const cup = usePeers().data?.rhna.cycle6.rows.find((r) => r.jurisdiction === "CUPERTINO");
  if (!cup) return null;
  const share = cup.permitted / cup.target;
  return (
    <div className="progress" aria-label={`Cupertino has reported ${cup.permitted} of ${cup.target} lower-income homes`}>
      <div className="progress-text">
        <b>Cupertino: {int(cup.permitted)} of {int(cup.target)}</b> lower-income homes reported &middot; deadline 2031
      </div>
      <div className="progress-bar" aria-hidden="true"><span style={{ width: `${Math.max(share * 100, 1)}%` }} /></div>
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
  const [params, setParams] = useSearchParams();
  const [selected, setSelectedState] = useState<string | null>(params.get("place"));
  const setSelected = (id: string | null) => {
    setSelectedState(id);
    setParams(id ? { place: id } : {}, { replace: true });
  };
  const [empty, setEmpty] = useState(false);
  const [query, setQuery] = useState("");
  const [focus, setFocus] = useState<{ lng: number; lat: number; n: number } | null>(null);
  const [spot, setSpot] = useState<string | null>(null);
  const [looking, setLooking] = useState(false);
  const [lookupMsg, setLookupMsg] = useState("");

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
  const norm = (v: string) => v.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
  const q = norm(query);
  const matches = q.length >= 2 ? scored.filter((s) => norm(s.place.label).includes(q)).slice(0, 6) : [];

  const pick = (p: Place) => { setSelected(p.id); setEmpty(false); setSpot(null); setQuery(""); setLookupMsg(""); };

  /** Look up any Cupertino address in OpenStreetMap, then open the nearest housing record (within 60 m) or a what-if at that spot. */
  async function lookup() {
    if (q.length < 3) return;
    const num = q.match(/^\d+/)?.[0];
    const exact = num ? scored.find((s) => norm(s.place.label).startsWith(num + " ") && norm(s.place.label).includes(q.split(" ").filter((w) => w.length > 2 && !/^\d/.test(w))[0] ?? "")) : undefined;
    if (exact) { pick(exact.place); setFocus((f) => ({ lat: exact.place.lat, lng: exact.place.lon, n: (f?.n ?? 0) + 1 })); return; }
    setLooking(true);
    setLookupMsg("");
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=us&viewbox=-122.10,37.345,-121.99,37.29&bounded=1&q=${encodeURIComponent(query + ", Cupertino, CA")}`;
      const res = await fetch(url, { headers: { Accept: "application/json" } });
      if (!res.ok) { setLookupMsg("The address search is busy. Wait a few seconds and press Go again."); return; }
      const hits = (await res.json()) as { lat: string; lon: string; display_name: string }[];
      const hit = hits[0];
      if (!hit) { setLookupMsg("Could not find that address in Cupertino. Check the spelling, or add the street type (Ave, Rd, Blvd)."); return; }
      const lat = Number(hit.lat), lng = Number(hit.lon);
      setFocus((f) => ({ lat, lng, n: (f?.n ?? 0) + 1 }));
      if (!num) {
        // A street or place name, not a house: just show the area.
        setSelected(null); setEmpty(false); setSpot(null); setQuery("");
        setLookupMsg(`Showing ${hit.display_name.split(",")[0]}. Click a coloured block for details.`);
        return;
      }
      const dist = (p: Place) => Math.hypot((p.lat - lat) * 111_320, (p.lon - lng) * 111_320 * Math.cos((lat * Math.PI) / 180));
      const street = norm(query).split(" ").filter((w) => !/^\d/.test(w) && w.length > 2)[0] ?? "";
      // Small records are rounded to about 100 m for privacy, so match them by street name within 120 m.
      const near = scored
        .map((s) => ({ s, d: dist(s.place) }))
        .filter((x) => x.d < (x.s.place.homes >= 100 ? 250 : 60) || (x.s.place.homes < 5 && x.d < 120 && street !== "" && norm(x.s.place.label).includes(street)))
        .sort((a, b) => a.d - b.d)[0];
      const name = hit.display_name.split(",").slice(0, 2).join(",").trim();
      if (near) { setSelected(near.s.place.id); setEmpty(false); setSpot(null); }
      else { setSelected(null); setEmpty(true); setSpot(name); }
      setQuery("");
    } catch {
      setLookupMsg("Address lookup needs an internet connection.");
    } finally {
      setLooking(false);
    }
  }

  return (
    <>
      <div className="map-head">
        <h1>Cupertino housing map</h1>
        <p className="lead">
          Approved homes can wait years for a building permit. Search an address or click a block to see its status and our AI model&rsquo;s risk estimate.
        </p>
        <Progress />
      </div>
      <div className="map-grid">
        <div className="map-col">
          {places.isError ? (
            <div className="map map-failed">The map data could not be loaded.</div>
          ) : (
            <CityMap items={items} selected={selected} focus={focus} onSelect={(id) => { setSelected(id); setEmpty(false); setSpot(null); setFocus(null); }} onEmpty={() => { setSelected(null); setEmpty(true); setSpot(null); setFocus(null); }} />
          )}
          <p className="source">Drag to move. Right-drag (or Ctrl-drag) to tilt and turn. Scroll to zoom. Small projects are shown at street level only, for privacy.</p>
        </div>
        <aside className="panel">
          <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); void lookup(); }}>
            <label htmlFor="addr">Find any Cupertino address</label>
            <div className="search-row">
              <input id="addr" type="search" placeholder="e.g. 10123 N Wolfe Rd" value={query} onChange={(e) => setQuery(e.target.value)} />
              <button type="submit" disabled={looking || q.length < 3}>{looking ? "…" : "Go"}</button>
            </div>
          </form>
          {lookupMsg && <p className="muted small">{lookupMsg}</p>}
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
          {q.length >= 3 && <p className="muted small">Press Go to find any address in Cupertino.</p>}

          {current ? (
            <Detail item={current} est={current.est} stats={stats} />
          ) : empty && model.data ? (
            <>
              {spot && <p className="small"><b>{spot}</b>: no housing project on record here (2018 to 2025).</p>}
              <Imagine model={model.data} />
            </>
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
      {traced && model.data && <ModelTrace key={traced.place.id} model={model.data} place={traced.place} />}
    </>
  );
}
