import { Notice } from "../../components/Panels";
import { Provenance } from "../../components/Provenance";
import { categoryLabel, dateLabel, int } from "../../lib/data";
import type { Snapshot } from "../../lib/schema";

export function Cupertino({ s }: { s: Snapshot }) {
  return (
    <section className="section" id="cupertino" aria-labelledby="cup-h">
      <div className="section-head">
        <h2 id="cup-h">Cupertino&rsquo;s three recorded entitlements</h2>
        <Notice>
          Three records are too few to measure anything about the city, so they are listed rather than charted, and nothing here is a
          Cupertino forecast.
        </Notice>
      </div>
      <div className="panel">
        <div className="table-wrap">
          <table>
            <caption className="small muted" style={{ textAlign: "left", paddingBottom: "var(--space-3)" }}>
              Lower-income homes are deed-restricted. &ldquo;None linked&rdquo; means no building permit was found in the reporting data.
            </caption>
            <thead>
              <tr><th scope="col">Approved</th><th scope="col">Type</th><th scope="col" className="num">Homes</th><th scope="col">Permit</th></tr>
            </thead>
            <tbody>
              {s.cohort.cupertino.map((r) => (
                <tr key={`${r.entitled}-${r.lower_income_units}`}>
                  <th scope="row">{dateLabel(r.entitled)}</th>
                  <td>{categoryLabel(r.unit_category)}</td>
                  <td className="num">{int(r.lower_income_units)}</td>
                  <td>{r.no_linked_permit ? "None linked" : "Linked"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Provenance kind="observed" source="HCD Annual Progress Reports, Table A2" />
      </div>
    </section>
  );
}
