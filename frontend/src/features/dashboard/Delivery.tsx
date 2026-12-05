import { HorizontalBars, type BarItem } from "../../components/Bars";
import { ChartFrame, Stat } from "../../components/Panels";
import { SMALL_SAMPLE_N, categoryLabel, dateLabel, int, pct } from "../../lib/data";
import type { Snapshot } from "../../lib/schema";

const SRC = "HCD Annual Progress Reports, Table A2";

export function Delivery({ s }: { s: Snapshot }) {
  const cats = [...s.cohort.by_unit_cat].sort((a, b) => b.n - a.n);
  const homes = cats.reduce((n, c) => n + c.units, 0);
  const years = s.cohort.by_entitlement_year.map((y) => y.ent_year);
  const span = `${Math.min(...years)} to ${Math.max(...years)}`;
  const top = [...cats].sort((a, b) => b.units - a.units)[0];

  const items: BarItem[] = cats.map((c) => ({
    id: c.UNIT_CAT,
    label: categoryLabel(c.UNIT_CAT),
    value: c.stalled,
    valueLabel: pct(c.stalled, 0),
    n: c.n,
    lead: c.UNIT_CAT === top?.UNIT_CAT,
    readout: `${categoryLabel(c.UNIT_CAT)}: ${pct(c.stalled)} of ${int(c.n)} projects have no linked permit within 730 days. Together they hold ${int(c.units)} deed-restricted lower-income homes.${c.n < SMALL_SAMPLE_N ? ` Small sample (fewer than ${SMALL_SAMPLE_N} projects): read with caution.` : ""}`,
  }));

  return (
    <section className="section" id="delivery" aria-labelledby="del-h">
      <div className="section-head">
        <h2 id="del-h">Affordable housing delivery</h2>
        <p className="muted">
          What happened to deed-restricted lower-income homes after California cities approved them, {span}, statewide.
        </p>
      </div>
      <div className="panel">
        <div className="stat-row">
          <Stat value={int(homes)} label="lower-income homes entitled" provenance="observed" source={`${SRC}, ${int(s.cohort.events_labelled)} projects`} />
          <Stat value={pct(s.cohort.units_weighted_stalled_share)} label="of those homes are in projects with no linked permit within 730 days" provenance="observed" source={SRC} />
          <Stat
            value={`${int(s.cohort.median_days_to_permit_resolved)} days`}
            label="median from approval to permit, where one is linked"
            provenance="observed"
            source={SRC}
          />
        </div>
      </div>
      <ChartFrame
        title="No linked permit within 730 days, by project type"
        summary={`${categoryLabel(top?.UNIT_CAT ?? "")} projects hold ${pct((top?.units ?? 0) / homes, 0)} of these homes, so the overall picture is mostly their story. Select a row for detail.`}
        chart={<HorizontalBars items={items} caption="Share of projects with no linked permit, by project type" prompt="Select a project type to see its detail." />}
        table={
          <table>
            <thead>
              <tr><th scope="col">Project type</th><th scope="col" className="num">Projects</th><th scope="col" className="num">Homes</th><th scope="col" className="num">No linked permit</th></tr>
            </thead>
            <tbody>
              {cats.map((c) => (
                <tr key={c.UNIT_CAT}><th scope="row">{categoryLabel(c.UNIT_CAT)}</th><td className="num">{int(c.n)}</td><td className="num">{int(c.units)}</td><td className="num">{pct(c.stalled)}</td></tr>
              ))}
            </tbody>
          </table>
        }
        csv={{ filename: "no-linked-permit-by-project-type.csv", header: ["project_type", "projects", "homes", "share_no_linked_permit"], rows: cats.map((c) => [categoryLabel(c.UNIT_CAT), c.n, c.units, c.stalled]) }}
        footnote={`Types with fewer than ${SMALL_SAMPLE_N} projects are small samples. Snapshot ${dateLabel(s.source.retrieved_utc)}.`}
        provenance="observed"
        source={SRC}
      />
    </section>
  );
}
