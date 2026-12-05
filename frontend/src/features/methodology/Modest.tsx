import { Provenance } from "../../components/Provenance";

/**
 * Plain-language account of why accuracy is modest. The accuracy figures were computed once on 2026-12-04 from the
 * cohort with ml/train.py's split (threshold chosen on 2022 only); they are not in model_evaluation.json.
 */
export function Modest() {
  return (
    <section className="panel" aria-labelledby="modest-h">
      <div className="panel-title">
        <h2 id="modest-h" style={{ fontSize: "var(--step-1)", fontFamily: "var(--font-body)" }}>Why performance is modest, and what is still solid</h2>
        <Provenance kind="modeled" source="ml/train.py split, computed 2026-12-04" />
      </div>
      <p>
        Plain accuracy is not the right headline here. In 2023, 78% of projects had no permit linked, so a model that always says &ldquo;no permit&rdquo;
        scores 78% and learns nothing. Our model scores 77% on 2023, so on that year it does not beat that baseline in accuracy.
      </p>
      <p>
        On a county it never saw (Santa Clara, 183 projects) it scores 77.6% against a 61.7% baseline, with a ranking score (AUC) of 0.83.
        The threshold was fixed from 2022 before looking at either test.
      </p>
      <h3>Why it is not higher</h3>
      <ul>
        <li>The data is self-reported. A permit that was never reported or matched looks the same as no permit.</li>
        <li>The no-permit share rose every year, from 58% in 2018 to 78% in 2023, so the newest year differs from the training years. The model expected 31% linked and 22% were.</li>
        <li>The approval record has few fields. It cannot see financing, market conditions or the developer.</li>
        <li>The data is small: 2,944 projects, 582 in the 2023 test, and 3 labelled in Cupertino.</li>
        <li>We tried recency weighting, a year trend, a jurisdiction prior, random forests and boosting. Each moved validation accuracy by about 1 to 2 points, not enough to matter, so we kept the simple, explainable model.</li>
      </ul>
    </section>
  );
}
