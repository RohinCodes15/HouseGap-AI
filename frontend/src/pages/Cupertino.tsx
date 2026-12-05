import { Result } from "../components/Result";
import { int, pct } from "../lib/format";
import { scoreProject, useModel, type Model } from "../lib/model";
import { placeName, usePeers, type Peers } from "../lib/peers";

const RISE_URL = "https://www.cupertino.gov/Your-City/Departments/Community-Development/Planning/Major-Projects/The-Rise-Vallco-SB35-Application";
const HCD21_URL = "https://www.hcd.ca.gov/community-development/housing-element/docs/sclcupertino-ta-090121.pdf";

const dateLabel = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });

function Projects({ p, model }: { p: Peers; model: Model }) {
  return (
    <div className="cards">
      {p.focus_projects.map((r) => {
        const est = scoreProject(model, {
          unit_category: r.unit_category,
          owner: r.tenure === "Owner",
          li_units: r.lower_income_homes,
          above_mod_units: r.market_rate_homes,
          mod_units: r.moderate_homes,
          density_bonus: r.density_bonus,
          li_ndr_units: r.other_lower_income_homes,
          county: "SANTA CLARA",
        });
        return (
          <article key={`${r.entitled}-${r.address}`} className="card">
            <h3>{r.address.replace(/\.$/, "")}</h3>
            <p className="muted">
              Approved {dateLabel(r.entitled)} &middot; {int(r.lower_income_homes)} affordable, {int(r.market_rate_homes)} market-rate &middot;{" "}
              {r.tenure === "Owner" ? "for sale" : "rental"}
              {r.density_bonus ? " · density bonus" : ""}
            </p>
            <Result est={est} compact level={4} />
            <p className="source">
              What happened: {r.no_permit_730d ? "no building permit linked within two years" : "permit linked within two years"} (state reports).
            </p>
          </article>
        );
      })}
    </div>
  );
}

function Neighbours({ p }: { p: Peers }) {
  const byPlace = new Map(p.projects_2018_2023.map((r) => [r.jurisdiction, r]));
  return (
    <div className="table-wrap">
      <table>
        <caption>Santa Clara County, lower-income homes this cycle (2023 to 2031), best to worst</caption>
        <thead>
          <tr>
            <th scope="col">Place</th>
            <th scope="col" className="n">Reported</th>
            <th scope="col" className="n">Target</th>
            <th scope="col" className="n">Progress</th>
            <th scope="col" className="n">Share of approved affordable homes in its largest project</th>
          </tr>
        </thead>
        <tbody>
          {p.rhna.cycle6.rows.map((r) => {
            const pr = byPlace.get(r.jurisdiction);
            return (
              <tr key={r.jurisdiction} className={r.jurisdiction === p.focus ? "focus" : undefined}>
                <th scope="row">{placeName(r.jurisdiction)}</th>
                <td className="n">{int(r.permitted)}</td>
                <td className="n">{int(r.target)}</td>
                <td className="n">{pct(r.share ?? 0, 1)}</td>
                <td className="n">{pr && pr.approved_lower_income_homes > 0 ? pct(pr.largest_project_share ?? 0, (pr.largest_project_share ?? 0) > 0.99 ? 1 : 0) : "–"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function Cupertino() {
  const model = useModel();
  const peers = usePeers();
  const p = peers.data;
  return (
    <>
      <h1>Cupertino</h1>
      <p className="lead">
        The model applied to every affordable project Cupertino approved from 2018 to 2023, and how the city compares with its neighbours.
      </p>

      <section>
        <h2>Cupertino&rsquo;s approved affordable projects, scored by the model</h2>
        {model.data && p ? <Projects p={p} model={model.data} /> : <p className="muted">Loading&hellip;</p>}
        <p className="source">
          Only three Cupertino projects are in the data, so these are examples, not a measure of how accurate the model is for Cupertino.
          The model learned from projects across California.
        </p>
      </section>

      <section>
        <h2>One project carries the plan</h2>
        <p>
          The Rise (formerly Vallco, 10123 N. Wolfe Road) holds 1,201 of the 1,205 affordable homes Cupertino approved from 2018 to 2023.
          Its affordable count has since been cut twice:
        </p>
        <table className="timeline">
          <tbody>
            <tr><th scope="row">Sep 2018</th><td>Approved with <b>1,201</b> lower-income homes (<a href={HCD21_URL}>HCD letter, 2021</a>)</td></tr>
            <tr><th scope="row">Feb 2024</th><td>Modified: <b>890</b> affordable homes (<a href={RISE_URL}>City of Cupertino</a>)</td></tr>
            <tr><th scope="row">Feb 2026</th><td>Modified again: <b>356</b> affordable homes, 534 fewer (<a href={RISE_URL}>City of Cupertino</a>)</td></tr>
          </tbody>
        </table>
        <p>
          In the state reports, no building permit has been linked to it. When most of a city&rsquo;s affordable plan depends on one
          project, any delay or cut lands on the whole plan.
        </p>
      </section>

      <section>
        <h2>Compared with its neighbours</h2>
        {p ? <Neighbours p={p} /> : <p className="muted">Loading&hellip;</p>}
        <p className="source">Source: HCD RHNA progress file (cycle 6); Annual Progress Reports, Table A2 (approvals 2018 to 2023).</p>
      </section>
    </>
  );
}
