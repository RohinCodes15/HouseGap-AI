import { Provenance, type ProvenanceKind } from "../../components/Provenance";

const ITEMS: { title: string; text: string; waiting: string; kind: ProvenanceKind }[] = [
  { title: "Pipeline funnel", text: "Approved, permitted within 730 days, no linked permit, window still open, for any city or county.", waiting: "project and city data exports", kind: "observed" },
  { title: "Peer comparison", text: "Santa Clara County cities ranked by share of the lower-income target reported.", waiting: "project and city data exports", kind: "observed" },
  { title: "Possible reporting gaps", text: "A checklist of approved projects with no linked permit, for staff to check against their own permit records.", waiting: "project and city data exports", kind: "observed" },
  { title: "Probability-weighted pipeline", text: "Expected lower-income homes reaching a permit, set against the remaining target, with a range.", waiting: "the trained model", kind: "modeled" },
];

export function Upcoming() {
  return (
    <section className="section" id="next" aria-labelledby="next-h">
      <div className="section-head">
        <h2 id="next-h">Not available yet</h2>
        <p className="muted">These views need data that has not been delivered. They show nothing until it is, and no placeholder figures stand in.</p>
      </div>
      <ul className="upcoming panel">
        {ITEMS.map((i) => (
          <li key={i.title}>
            <div>
              <h3>{i.title}</h3>
              <p className="muted">{i.text}</p>
            </div>
            <div className="upcoming-meta">
              <Provenance kind={i.kind} source="when available" />
              <span className="tag-wait">Waiting on {i.waiting}</span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
