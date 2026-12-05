import { pct } from "../lib/data";
import { useModel } from "../lib/model";
import { Provenance } from "./Provenance";

const BAY_COUNTIES = ["SAN FRANCISCO", "ALAMEDA", "SAN MATEO", "CONTRA COSTA", "MARIN", "SOLANO", "NAPA", "SANTA CLARA", "SONOMA"] as const;
const title = (s: string) => s.toLowerCase().replace(/(^|\s)\w/g, (c) => c.toUpperCase());

/** The nine Bay Area counties next to the state. Values are the model's smoothed county rates, so they are Modeled, not raw counts. */
export function BayAreaPanel() {
  const model = useModel().data;
  if (!model) return null;
  const rows = BAY_COUNTIES.flatMap((c) => {
    const v = model.county_prior[c];
    return v === undefined ? [] : [{ county: c, value: v }];
  }).sort((a, b) => b.value - a.value);
  if (!rows.length) return null;
  const state = model.global_stalled_rate;
  return (
    <section className="panel bay" aria-labelledby="bay-h">
      <div className="panel-title">
        <h2 id="bay-h" style={{ fontSize: "var(--step-1)", fontFamily: "var(--font-body)" }}>Across the Bay Area</h2>
        <Provenance kind="modeled" source="county rates from the project model, smoothed toward the state" />
      </div>
      <p className="muted">
        Share of approved affordable projects with no building permit linked within 730 days, by county. The state is {pct(state, 0)}. Small counties are pulled toward the state figure, so read the gaps as hints, not rankings.
      </p>
      <table className="bay-table">
        <caption className="visually-hidden">No linked permit within 730 days, by Bay Area county, compared with the statewide rate</caption>
        <thead>
          <tr><th scope="col">County</th><th scope="col">Share</th><th scope="col" className="visually-hidden">Bar</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.county} className={r.county === "SANTA CLARA" ? "is-home" : undefined}>
              <th scope="row">{title(r.county)}</th>
              <td className="num">{pct(r.value, 0)}</td>
              <td className="bay-bar-cell" aria-hidden="true">
                <span className="bay-bar" style={{ width: `${r.value * 100}%` }} />
                <span className="bay-state" style={{ left: `${state * 100}%` }} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="small muted">The tick marks the statewide rate. Santa Clara County, which includes Cupertino, is highlighted.</p>
    </section>
  );
}
