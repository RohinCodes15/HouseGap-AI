import { int, pct } from "../lib/format";
import { useEvaluation, useModel } from "../lib/model";

export default function How() {
  const ev = useEvaluation().data;
  const model = useModel().data;
  const sc = ev?.santa_clara_holdout;
  const t = ev?.test_2023;

  return (
    <>
      <h1>How it works</h1>

      <section>
        <h2>1. The data</h2>
        <p>
          California requires every city to report, each year, which housing projects it approved and which received building permits
          (HCD Annual Progress Reports, 928,175 records, 2018 to 2025). We kept approved projects with deed-restricted affordable homes,
          then matched each approval to its later building permit using the parcel number and the city&rsquo;s tracking number.
        </p>
        <ul>
          <li>Result: 3,301 approved affordable projects; 2,944 with a full two-year window to check.</li>
          <li>An independent review checked 60 sampled matches by hand: 55 were clearly correct (92%).</li>
          <li>The model only sees details known on approval day, so it cannot peek at the answer.</li>
        </ul>
      </section>

      <section>
        <h2>2. The model</h2>
        <p>
          We trained our own logistic regression (scikit-learn), not a pre-trained model. It learns how a project&rsquo;s type, size,
          affordable share, rental or sale, density bonus and county history relate to whether a permit follows within two years.
        </p>
        <ul>
          <li>Settings were tuned by training on 2018 to 2021 and checking on 2022. It was then tested on 2023 projects and, separately, on Santa Clara County with that county left out of training.</li>
          <li>Refit 100 times on resampled data to give each estimate a likely range, not just one number.</li>
          <li>Small enough to run in the browser{model ? ` (${int(model.training_n)} training projects, ${model.features.length} inputs)` : ""}. No server, no data leaves your computer.</li>
        </ul>
      </section>

      <section>
        <h2>3. How accurate is it?</h2>
        {sc && t ? (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Test</th>
                    <th scope="col" className="n">Projects</th>
                    <th scope="col" className="n">Model accuracy</th>
                    <th scope="col" className="n">Always guessing &ldquo;no permit&rdquo;</th>
                    <th scope="col" className="n">Ranking score (AUC)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="focus">
                    <th scope="row">Santa Clara County (never seen in training)</th>
                    <td className="n">{int(sc.model.n)}</td>
                    <td className="n">{pct(sc.model.accuracy ?? 0, 1)}</td>
                    <td className="n">{pct(sc.model.majority_accuracy ?? 0, 1)}</td>
                    <td className="n">{sc.model.auc?.toFixed(2)}</td>
                  </tr>
                  <tr>
                    <th scope="row">Projects approved in 2023 (future year)</th>
                    <td className="n">{int(t.model.n)}</td>
                    <td className="n">{pct(t.model.accuracy ?? 0, 1)}</td>
                    <td className="n">{pct(t.model.majority_accuracy ?? 0, 1)}</td>
                    <td className="n">{t.model.auc?.toFixed(2)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              <b>Why accuracy is below 80%, and why that is not the whole story.</b> Most approved projects had no permit on record, so a
              model that always says &ldquo;no permit&rdquo; already scores high accuracy without being useful. That is why we also report
              the ranking score (AUC: 0.5 is a coin flip, 1.0 is perfect). In Santa Clara County, our home county and kept out of
              training, the model reaches {pct(sc.model.accuracy ?? 0, 1)} accuracy against {pct(sc.model.majority_accuracy ?? 0, 1)} for
              guessing, with an AUC of {sc.model.auc?.toFixed(2)}. On 2023 projects it ranks risk better than chance (AUC{" "}
              {t.model.auc?.toFixed(2)}) but its accuracy only matches guessing, because {pct(t.model.stalled_share)} of those projects had
              no permit.
            </p>
            <p>
              What limits it: &ldquo;no permit&rdquo; in state data also includes permits a city never reported, so some answers the model
              learns from are wrong; and recent years have had less time for late reports to arrive.
            </p>
          </>
        ) : (
          <p className="muted">Loading results&hellip;</p>
        )}
      </section>

      <section>
        <h2>4. What it does not do</h2>
        <ul>
          <li>It does not decide permits or judge any project&rsquo;s merits. It flags projects that may need attention.</li>
          <li>Its reasons are patterns in past data, not proven causes.</li>
          <li>Cupertino has only three projects in the data, so we do not claim an accuracy figure for Cupertino alone.</li>
        </ul>
      </section>
    </>
  );
}
