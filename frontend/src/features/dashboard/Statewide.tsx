import { ColumnBars, type BarItem } from "../../components/Bars";
import { ChartFrame } from "../../components/Panels";
import { dateLabel, int, pct } from "../../lib/data";
import type { Snapshot } from "../../lib/schema";

const SRC = "HCD Annual Progress Reports, Table A2";

export function Statewide({ s }: { s: Snapshot }) {
  const years = s.cohort.by_entitlement_year;
  const first = years[0];
  const last = years[years.length - 1];

  const items: BarItem[] = years.map((y) => ({
    id: String(y.ent_year),
    label: `${y.ent_year}${y === last ? "*" : ""}`,
    value: y.stalled,
    valueLabel: pct(y.stalled, 0),
    n: y.n,
    readout: `Approved in ${y.ent_year}: ${pct(y.stalled)} of ${int(y.n)} projects have no linked permit within 730 days.${y === last ? " Their windows have only just closed, so late-reported permits may be missing." : ""}`,
  }));

  return (
    <section className="section" id="statewide" aria-labelledby="state-h">
      <div className="section-head">
        <h2 id="state-h">The statewide picture</h2>
        <p className="muted">Where one city&rsquo;s record is too thin to read, the statewide record shows what usually happens after approval.</p>
      </div>
      <ChartFrame
        title="No linked permit within 730 days, by year of approval"
        summary={`Of ${int(s.cohort.events_labelled)} entitled projects, ${pct(s.cohort.stalled_share_primary)} have no linked permit in the reporting data. By year it runs from ${pct(first?.stalled ?? 0, 0)} (${first?.ent_year}) to ${pct(last?.stalled ?? 0, 0)} (${last?.ent_year}). Select a year for detail.`}
        chart={<ColumnBars items={items} caption="Share of projects with no linked permit, by year of approval" prompt="Select a year to see its detail." />}
        table={
          <table>
            <thead>
              <tr><th scope="col">Approved in</th><th scope="col" className="num">Projects</th><th scope="col" className="num">No linked permit in 730 days</th></tr>
            </thead>
            <tbody>
              {years.map((y) => (
                <tr key={y.ent_year}><th scope="row">{y.ent_year}</th><td className="num">{int(y.n)}</td><td className="num">{pct(y.stalled)}</td></tr>
              ))}
            </tbody>
          </table>
        }
        csv={{ filename: "no-linked-permit-by-year.csv", header: ["approved_year", "projects", "share_no_linked_permit"], rows: years.map((y) => [y.ent_year, y.n, y.stalled]) }}
        footnote={`* ${last?.ent_year}: the 730-day window has only just closed for these projects, so permits reported late may not be in the data yet. Treat the rise as a caution, not a trend.`}
        provenance="observed"
        source={`${SRC}, snapshot ${dateLabel(s.source.retrieved_utc)}`}
      />
    </section>
  );
}
