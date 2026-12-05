import { int, pct } from "../lib/format";
import { useEvaluation, useModel } from "../lib/model";
import { usePeers } from "../lib/peers";

export default function How() {
  const ev = useEvaluation().data;
  const model = useModel().data;
  const cup = usePeers().data?.rhna.cycle6.rows.find((r) => r.jurisdiction === "CUPERTINO");
  const sc = ev?.santa_clara_holdout;
  const t = ev?.test_2023;

  return (
    <>
      <h1>How it works</h1>
      <p className="lead">Everything you need to understand the map, in four short parts.</p>

      <section>
        <h2>1. The problem</h2>
        <p>
          California gives every city a target for new homes, including homes for lower-income families. Cupertino&rsquo;s target is{" "}
          <b>{cup ? int(cup.target) : "1,880"} lower-income homes by 2031</b>. So far it has reported <b>{cup ? int(cup.permitted) : "82"}</b>.
        </p>
        <p>
          A city first <b>approves</b> a housing project. The builder then needs a <b>building permit</b> before construction can start. Many approved
          projects wait years for that permit, and some never get one. By the time anyone notices, it is often too late to fix.
        </p>
      </section>

      <section>
        <h2>2. Key words</h2>
        <dl className="terms">
          <dt>Affordable homes</dt><dd>Homes legally reserved for lower-income families, at lower rent or price.</dd>
          <dt>Approved</dt><dd>The city has said yes to the project. Nothing is built yet.</dd>
          <dt>Building permit</dt><dd>Permission to start construction. The step our model predicts.</dd>
          <dt>Risk</dt><dd>The model&rsquo;s estimate of the chance a project has no building permit within two years of approval.</dd>
          <dt>Density bonus</dt><dd>A state rule that lets builders add extra homes if they include affordable ones.</dd>
        </dl>
      </section>

      <section>
        <h2>3. How our AI model works</h2>
        <ol className="simple-steps">
          <li>
            <b>Learn from the past.</b> We took California&rsquo;s official housing reports and found{" "}
            {model ? int(model.training_n) : "2,944"} approved affordable projects from 2018 to 2023, and whether each got a permit within two years.
          </li>
          <li>
            <b>Find the patterns.</b> We trained our own model (logistic regression) to learn which project details go with getting a permit:
            the type of building, how many homes, how many are affordable, rental or for sale, density bonus, and the county&rsquo;s track record.
          </li>
          <li>
            <b>Score a project.</b> For any approved project, the model starts from a typical risk and adjusts it up or down for each detail. You can
            watch this happen in the &ldquo;AI model at work&rdquo; panel on the map. It runs in your browser.
          </li>
        </ol>
      </section>

      <section>
        <h2>4. How accurate is it?</h2>
        {sc && t ? (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Tested on projects it never saw</th>
                    <th scope="col" className="n">Projects</th>
                    <th scope="col" className="n">Model correct</th>
                    <th scope="col" className="n">Always guessing &ldquo;no permit&rdquo;</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="focus">
                    <th scope="row">Santa Clara County</th>
                    <td className="n">{int(sc.model.n)}</td>
                    <td className="n">{pct(sc.model.accuracy ?? 0, 1)}</td>
                    <td className="n">{pct(sc.model.majority_accuracy ?? 0, 1)}</td>
                  </tr>
                  <tr>
                    <th scope="row">Projects approved in 2023</th>
                    <td className="n">{int(t.model.n)}</td>
                    <td className="n">{pct(t.model.accuracy ?? 0, 1)}</td>
                    <td className="n">{pct(t.model.majority_accuracy ?? 0, 1)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              In our home county the model is right {pct(sc.model.accuracy ?? 0, 0)} of the time, compared with{" "}
              {pct(sc.model.majority_accuracy ?? 0, 0)} for simply guessing. It ranks risky projects well (a score of {sc.model.auc?.toFixed(2)},
              where 0.5 is a coin flip and 1.0 is perfect).
            </p>
            <p>
              <b>Why not above 80%?</b> Most past projects had no permit on record, so guessing &ldquo;no permit&rdquo; is already right most of the
              time. Some &ldquo;no permit&rdquo; records are really permits a city never reported, so part of what the model learns from is wrong.
              We tried other methods and none passed 80% without cheating by tuning on the test projects, so we report the honest number.
            </p>
          </>
        ) : (
          <p className="muted">Loading results&hellip;</p>
        )}
      </section>
    </>
  );
}
