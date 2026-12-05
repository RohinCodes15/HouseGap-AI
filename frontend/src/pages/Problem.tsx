import { Link } from "react-router";
import { int, pct } from "../lib/format";
import { usePeers } from "../lib/peers";

export default function Problem() {
  const peers = usePeers().data;
  const c6 = peers?.rhna.cycle6;
  const cup6 = c6?.rows.find((r) => r.jurisdiction === "CUPERTINO");
  const cupProjects = peers?.projects_2018_2023.find((r) => r.jurisdiction === "CUPERTINO");

  return (
    <>
      <section className="intro">
        <h1>Approved is not the same as built.</h1>
        <p className="lead">
          Cupertino needs more affordable housing. But an approved housing project can wait years for a building permit, and some
          never get one. City officials have no simple way to see which approved projects are at risk until the delay is already
          serious.
        </p>
      </section>

      <section>
        <h2>Cupertino today</h2>
        {cup6 && c6 && cupProjects ? (
          <div className="facts">
            <div className="fact">
              <strong>{int(cup6.target)}</strong>
              <span>lower-income homes Cupertino must plan for by 2031</span>
            </div>
            <div className="fact">
              <strong>{int(cup6.permitted)}</strong>
              <span>reported so far ({pct(cup6.share ?? 0, 1)}), {c6.focus_rank}th of {c6.of} places in Santa Clara County</span>
            </div>
            <div className="fact">
              <strong>{pct(cupProjects.largest_project_share ?? 0, 1)}</strong>
              <span>
                of its approved lower-income homes (2018 to 2023) are in one project: {int(cupProjects.largest_project_homes)} of{" "}
                {int(cupProjects.approved_lower_income_homes)}
              </span>
            </div>
          </div>
        ) : (
          <p className="muted">Loading Cupertino figures&hellip;</p>
        )}
        <p className="source">Source: HCD RHNA progress file (cycle 6) and Annual Progress Reports, Table A2.</p>
      </section>

      <section>
        <h2>What we built</h2>
        <p>
          HousingGap is a model we trained ourselves on about 3,000 approved affordable housing projects from California&rsquo;s official
          housing reports (2018 to 2023). For any approved project, it estimates the chance that no building permit is on record within
          two years, and shows which details pushed the estimate up or down.
        </p>
        <ol className="steps">
          <li><Link to="/check">Check a project</Link>: enter a project&rsquo;s details and get its risk, with the reasons.</li>
          <li><Link to="/cupertino">See Cupertino</Link>: the model applied to Cupertino&rsquo;s own approved projects, next to its neighbours.</li>
          <li><Link to="/action">Read the action plan</Link>: what we are asking the City Council to do, based on the data.</li>
          <li><Link to="/how">How it works</Link>: the data, the model, and how accurate it is.</li>
        </ol>
      </section>
    </>
  );
}
