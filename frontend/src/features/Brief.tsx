import { Notice, PageHead, UnitsCaveat } from "../components/Panels";
import { Provenance } from "../components/Provenance";
import { SnapshotGate } from "../components/SnapshotGate";
import { BAND_LABEL, categoryLabel, csvDownloadHref, dateLabel, int, lowerIncome, pct } from "../lib/data";
import type { Cycle, Snapshot } from "../lib/schema";

function CycleTable({ title, cycle }: { title: string; cycle: Cycle }) {
  const li = lowerIncome(cycle);
  return (
    <section className="brief-block" aria-label={title}>
      <h2>{title}</h2>
      <table className="table">
        <caption className="visually-hidden">{title}: assigned and reported homes by income band</caption>
        <thead>
          <tr><th scope="col">Income band</th><th scope="col" className="num">Assigned</th><th scope="col" className="num">Reported</th></tr>
        </thead>
        <tbody>
          {cycle.bands.map((b) => (
            <tr key={b.band}><th scope="row">{BAND_LABEL[b.band]}</th><td className="num">{int(b.target)}</td><td className="num">{int(b.reported)}</td></tr>
          ))}
          <tr><th scope="row">Lower income (very low plus low)</th><td className="num">{int(li.target)}</td><td className="num">{int(li.reported)}</td></tr>
        </tbody>
      </table>
    </section>
  );
}

function csvFor(s: Snapshot): string {
  const rows: (string | number)[][] = [];
  for (const [label, c] of [["6th cycle", s.rhna.cupertino_cycle6], ["5th cycle", s.rhna.cupertino_cycle5]] as const) {
    for (const b of c.bands) rows.push([label, c.planning_period, BAND_LABEL[b.band], b.target, b.reported]);
  }
  return csvDownloadHref(["cycle", "planning_period", "income_band", "assigned", "reported"], rows);
}

function Brief({ s }: { s: Snapshot }) {
  return (
    <article className="brief">
      <div className="brief-actions no-print">
        <button type="button" className="btn" onClick={() => window.print()}>Print or save as PDF</button>
        <a className="btn ghost" href={csvFor(s)} download="cupertino-housing-progress.csv">Download the numbers (CSV)</a>
      </div>
      <p className="small muted">Prepared from the data snapshot of {dateLabel(s.source.retrieved_utc)}. Housing plan figures are self-reported by the city to the state.</p>
      <CycleTable title={`6th cycle (${s.rhna.cupertino_cycle6.planning_period})`} cycle={s.rhna.cupertino_cycle6} />
      <CycleTable title={`5th cycle (${s.rhna.cupertino_cycle5.planning_period})`} cycle={s.rhna.cupertino_cycle5} />
      <UnitsCaveat />
      <section className="brief-block" aria-label="Recorded approvals">
        <h2>Approvals recorded in this period</h2>
        <table className="table">
          <caption className="visually-hidden">The {s.cohort.cupertino.length} recorded approvals with lower-income homes</caption>
          <thead>
            <tr><th scope="col">Approved</th><th scope="col">Type</th><th scope="col" className="num">Lower-income homes</th><th scope="col">Building permit</th></tr>
          </thead>
          <tbody>
            {s.cohort.cupertino.map((r) => (
              <tr key={`${r.entitled}-${r.lower_income_units}`}>
                <td>{dateLabel(r.entitled)}</td>
                <td>{categoryLabel(r.unit_category)}</td>
                <td className="num">{int(r.lower_income_units)}</td>
                <td>{r.no_linked_permit ? "None linked within 730 days" : "Linked"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <Notice>Three records cannot support a pattern. Treat these as individual facts, not a Cupertino trend.</Notice>
      </section>
      <section className="brief-block" aria-label="Statewide context">
        <h2>Statewide context</h2>
        <p>{pct(s.cohort.stalled_share_primary)} of {int(s.cohort.events_labelled)} approved projects with lower-income homes have no linked building permit within 730 days. A permit that was never reported, or could not be matched, looks identical in this data.</p>
      </section>
      <Provenance kind="observed" source="HCD Annual Progress Reports and RHNA progress files" />
    </article>
  );
}

export default function BriefPage() {
  return (
    <div className="page">
      <PageHead
        eyebrow="City brief"
        title="Cupertino housing progress, on one page"
        lede="A printable summary for planners and council staff. Everything here is observed from public records."
      />
      <SnapshotGate>{(s) => <Brief s={s} />}</SnapshotGate>
    </div>
  );
}
