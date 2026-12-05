import { HorizontalBars } from "../components/Bars";
import { ChartFrame, Notice, PageHead, Stat, UnitsCaveat } from "../components/Panels";
import { StateBlock } from "../components/StateBlock";
import { categoryLabel, dateLabel, int, pct } from "../lib/data";
import { placeName, usePeers, type Peers } from "../lib/peers";

const RHNA_SRC = "HCD RHNA progress files, cycles 5 and 6";
const APR_SRC = "HCD Annual Progress Reports, Table A2 (2018-2023 approvals)";

function CycleBars({ cycle, focus, title }: { cycle: Peers["rhna"]["cycle6"]; focus: string; title: string }) {
  const items = cycle.rows.map((r) => ({
    id: r.jurisdiction,
    label: r.jurisdiction === focus ? `${placeName(r.jurisdiction)} (focus)` : placeName(r.jurisdiction),
    value: Math.min(1, r.share ?? 0),
    valueLabel: pct(r.share ?? 0, 0),
    n: r.target,
    lead: r.jurisdiction === focus,
    readout: `${placeName(r.jurisdiction)}: ${int(r.permitted)} of ${int(r.target)} lower-income homes reported (${pct(r.share ?? 0)}). Bars stop at 100%.`,
  }));
  return (
    <ChartFrame
      title={title}
      provenance="observed"
      source={RHNA_SRC}
      summary={
        <>
          {placeName(focus)} ranks <b className="num">{cycle.focus_rank}</b> of {cycle.of}. The middle of its neighbours reached{" "}
          <b className="num">{pct(cycle.peer_median_share ?? 0)}</b> ({cycle.planning_period}).
        </>
      }
      chart={<HorizontalBars items={items} caption={title} prompt="Select a place to see its numbers. n is the lower-income target." />}
      table={
        <table>
          <thead><tr><th scope="col">Place</th><th scope="col" className="num">Reported</th><th scope="col" className="num">Target</th><th scope="col" className="num">Share</th></tr></thead>
          <tbody>
            {cycle.rows.map((r) => (
              <tr key={r.jurisdiction}><th scope="row">{placeName(r.jurisdiction)}</th><td className="num">{int(r.permitted)}</td><td className="num">{int(r.target)}</td><td className="num">{pct(r.share ?? 0)}</td></tr>
            ))}
          </tbody>
        </table>
      }
      csv={{
        filename: `santa-clara-county-lower-income-${title.includes("5th") ? "cycle5" : "cycle6"}.csv`,
        header: ["place", "reported", "target", "share"],
        rows: cycle.rows.map((r) => [r.jurisdiction, r.permitted, r.target, r.share ?? ""]),
      }}
    />
  );
}

function Concentration({ p }: { p: Peers }) {
  const rows = p.projects_2018_2023.filter((r) => r.approved_lower_income_homes > 0);
  const items = [...rows]
    .sort((a, b) => (b.largest_project_share ?? 0) - (a.largest_project_share ?? 0))
    .map((r) => ({
      id: r.jurisdiction,
      label: r.jurisdiction === p.focus ? `${placeName(r.jurisdiction)} (focus)` : placeName(r.jurisdiction),
      value: r.largest_project_share ?? 0,
      valueLabel: pct(r.largest_project_share ?? 0, 0),
      n: r.approved_projects,
      lead: r.jurisdiction === p.focus,
      readout: `${placeName(r.jurisdiction)}: ${int(r.approved_projects)} approved projects with ${int(r.approved_lower_income_homes)} lower-income homes. The largest has ${int(r.largest_project_homes)}.`,
    }));
  return (
    <ChartFrame
      title="How much rides on the single largest project"
      provenance="observed"
      source={APR_SRC}
      summary="Share of each place's approved lower-income homes (2018 to 2023) that sit in its one largest project. n is the number of approved projects."
      chart={<HorizontalBars items={items} caption="Largest project share" prompt="Select a place to see its approvals." />}
      table={
        <table>
          <thead>
            <tr><th scope="col">Place</th><th scope="col" className="num">Projects</th><th scope="col" className="num">Lower-income homes</th><th scope="col" className="num">Largest</th><th scope="col" className="num">Median size</th><th scope="col" className="num">Rental</th><th scope="col" className="num">Density bonus</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.jurisdiction}>
                <th scope="row">{placeName(r.jurisdiction)}</th>
                <td className="num">{int(r.approved_projects)}</td>
                <td className="num">{int(r.approved_lower_income_homes)}</td>
                <td className="num">{int(r.largest_project_homes)}</td>
                <td className="num">{r.median_project_homes ?? "-"}</td>
                <td className="num">{pct(r.rental_share ?? 0, 0)}</td>
                <td className="num">{pct(r.density_bonus_share ?? 0, 0)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      }
      footnote="Projects with 1 to 4 lower-income homes (often accessory units) count as projects, so places like Saratoga show many small approvals."
    />
  );
}

function SizeCheck({ p }: { p: Peers }) {
  const items = p.statewide.by_size.map((b) => ({
    id: b.lower_income_homes,
    label: `${b.lower_income_homes} homes`,
    value: b.no_permit_730d_share ?? 0,
    valueLabel: pct(b.no_permit_730d_share ?? 0, 0),
    n: b.projects,
    readout:
      b.projects < 30
        ? `${b.projects} projects only: too few to read as a pattern.`
        : `${int(b.projects)} buildings of this size: ${pct(b.no_permit_730d_share ?? 0)} had no permit linked within 730 days.`,
  }));
  return (
    <ChartFrame
      title="Do bigger projects stall more? Not in this data"
      provenance="observed"
      source={`${APR_SRC}; ${p.statewide.scope}`}
      summary="Statewide, buildings with 20 to 499 lower-income homes all sit near the same rate. Only two projects in the state are as large as Vallco, so its size has almost no precedent to learn from."
      chart={<HorizontalBars items={items} caption="No linked permit by project size" prompt="Select a size band. n is the number of buildings." />}
      table={
        <table>
          <thead><tr><th scope="col">Lower-income homes</th><th scope="col" className="num">Buildings</th><th scope="col" className="num">No linked permit</th></tr></thead>
          <tbody>
            {p.statewide.by_size.map((b) => (
              <tr key={b.lower_income_homes}><th scope="row">{b.lower_income_homes}</th><td className="num">{int(b.projects)}</td><td className="num">{pct(b.no_permit_730d_share ?? 0)}</td></tr>
            ))}
          </tbody>
        </table>
      }
      footnote={p.label_note}
    />
  );
}

function Body({ p }: { p: Peers }) {
  const c6 = p.rhna.cycle6;
  const focusRow = p.projects_2018_2023.find((r) => r.jurisdiction === p.focus);
  const big = p.focus_projects.reduce((a, b) => (b.lower_income_homes > a.lower_income_homes ? b : a), p.focus_projects[0]!);
  const c6Focus = c6.rows.find((r) => r.jurisdiction === p.focus)!;
  return (
    <>
      <div className="grid three section">
        <Stat value={`${c6.focus_rank} of ${c6.of}`} label="Cupertino's rank in Santa Clara County, lower-income homes this cycle" provenance="observed" source={RHNA_SRC} />
        <Stat value={pct(c6Focus.share ?? 0, 1)} label={`of its ${int(c6Focus.target)} lower-income target reported so far`} note={`Neighbour median ${pct(c6.peer_median_share ?? 0, 1)}`} provenance="observed" source={RHNA_SRC} />
        {focusRow && (
          <Stat value={pct(focusRow.largest_project_share ?? 0, 1)} label="of its approved lower-income homes (2018 to 2023) are in one project" note={`${int(focusRow.largest_project_homes)} of ${int(focusRow.approved_lower_income_homes)} homes`} provenance="observed" source={APR_SRC} />
        )}
      </div>
      <UnitsCaveat />

      <section className="section" aria-labelledby="behind-h">
        <h2 id="behind-h">1. Cupertino is behind its neighbours</h2>
        <div className="grid">
          <CycleBars cycle={c6} focus={p.focus} title="6th cycle so far: lower-income homes reported vs target" />
          <CycleBars cycle={p.rhna.cycle5} focus={p.focus} title="5th cycle (finished): lower-income homes reported vs target" />
        </div>
      </section>

      <section className="section" aria-labelledby="diff-h">
        <h2 id="diff-h">2. What is different: one project carries almost everything</h2>
        <Concentration p={p} />
        <div className="panel">
          <h3>Cupertino&rsquo;s approved lower-income projects, 2018 to 2023</h3>
          <div className="table-wrap">
            <table>
              <thead><tr><th scope="col">Approved</th><th scope="col">Address</th><th scope="col">Type</th><th scope="col">Tenure</th><th scope="col" className="num">Lower-income homes</th><th scope="col">Permit within 730 days</th></tr></thead>
              <tbody>
                {p.focus_projects.map((r) => (
                  <tr key={`${r.entitled}-${r.address}`}>
                    <th scope="row">{dateLabel(r.entitled)}</th>
                    <td>{r.address}</td>
                    <td>{categoryLabel(r.unit_category)}</td>
                    <td>{r.tenure}</td>
                    <td className="num">{int(r.lower_income_homes)}</td>
                    <td>{r.no_permit_730d ? "None linked" : "Linked"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="small muted">
            {int(big.lower_income_homes)} of these homes sit in one project at {big.address}. Three projects are a case study, not a sample: nothing here is a Cupertino forecast.
          </p>
        </div>
      </section>

      <section className="section" aria-labelledby="size-h">
        <h2 id="size-h">3. Checking an easy explanation</h2>
        <SizeCheck p={p} />
      </section>

      <Notice neutral>{p.label_note}</Notice>
    </>
  );
}

export default function Neighbors() {
  const peers = usePeers();
  return (
    <div className="page">
      <PageHead
        eyebrow="Neighbours"
        title="Why is Cupertino behind its neighbours?"
        lede="Cupertino next to the other 15 places in Santa Clara County: how much lower-income housing each has reported, and how each spreads its approvals across projects. Plain counts from public records, no model."
      />
      {peers.isPending ? (
        <StateBlock variant="loading" title="Loading the neighbour comparison" />
      ) : peers.isError ? (
        <StateBlock variant="unavailable" level={2} title="The neighbour comparison is not available" waitingOn="ml/baseline/cupertino_peers.json">
          No figures are shown, and none are invented. Run <code>ml/baseline/cupertino_peers.py</code>, then rebuild.
        </StateBlock>
      ) : (
        <Body p={peers.data} />
      )}
    </div>
  );
}
