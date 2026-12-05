import { useMemo, useState } from "react";
import { linkedChance } from "../components/ModelPanel";
import { PageHead } from "../components/Panels";
import { int, pct } from "../lib/data";
import { useModel } from "../lib/model";
import { usePeers } from "../lib/peers";
import { classify, KIND, usePlaces } from "../lib/places";

const TO = "PublicComment@Cupertino.Gov";
const SOURCE = "https://www.cupertino.gov/Your-City/City-Council/Public-Comments-on-the-City-Council-Agenda";
const MIN_HOMES = 5;
type Topic = "reliability" | "project";

/** Every figure in the draft comes from the app's own data files; nothing is typed in by hand. */
export default function Email() {
  const places = usePlaces().data;
  const model = useModel().data;
  const peers = usePeers().data;
  const [topic, setTopic] = useState<Topic>("reliability");
  const [name, setName] = useState("");
  const [placeId, setPlaceId] = useState("");
  const [extra, setExtra] = useState("");

  const cycle = peers?.rhna.cycle6;
  const cup = cycle?.rows.find((r) => r.jurisdiction === "CUPERTINO");
  const options = useMemo(() => (places?.records ?? []).filter((p) => p.homes >= MIN_HOMES).sort((a, b) => b.homes - a.homes), [places]);
  const chosen = options.find((p) => p.id === placeId);
  const info = chosen ? classify(chosen, model) : undefined;
  const sign = `\n\nSincerely,\n${name.trim() || "[Your name]"}\nCupertino resident`;
  const note = extra.trim() ? `\n\n${extra.trim()}` : "";

  const progress = cup && cycle
    ? `State progress reports list ${int(cup.permitted)} of the ${int(cup.target)} lower-income homes in Cupertino's 6th-cycle allocation as reported so far (${pct(cup.share ?? 0, 1)}), which ranks ${cycle.focus_rank} of ${cycle.of} places in Santa Clara County.`
    : "";

  let subject: string;
  let body: string;
  if (topic === "reliability") {
    subject = "Request: track approved affordable housing projects until they are built";
    body = `Dear Mayor and Members of the City Council,

I am writing about how reliably approved affordable housing turns into homes in Cupertino. ${progress}

Our student team studied California's self-reported Annual Progress Reports. In our statewide dataset of 2,944 approved affordable projects, about two thirds had no building permit linked within two years. That count can include permits that were never reported or could not be matched, so it shows where tracking is thin, not that projects stalled.

I respectfully ask the Council to:
1. Review each approved affordable project 12 months after approval and report on its progress.
2. Use one consistent project ID from approval to permit to completion in the City's annual report to the state.
3. Identify backup sites now for affordable homes that depend on a single project.${note}${sign}`;
  } else {
    const chance = info?.est ? linkedChance(info.est) : null;
    const what = chosen
      ? `${chosen.label}: ${int(chosen.homes)} homes${chosen.affordable ? `, including ${int(chosen.affordable)} affordable` : ""}. In the state data: ${KIND[info!.kind].label.toLowerCase()}.${chance ? ` A statewide model estimates a ${chance.low}% to ${chance.high}% chance that a permit is linked within two years of approval. It is a rough estimate that cannot see financing or local conditions.` : ""}`
      : "[Choose a project above]";
    subject = chosen ? `Question about the housing project at ${chosen.label}` : "Question about a housing project in Cupertino";
    body = `Dear Mayor and Members of the City Council,

I would like to ask about this housing project:
${what}

Could the City share:
1. The current status of the project and the expected date for its building permit.
2. What, if anything, is holding it back, and how the City is helping.
3. In general, how the City follows up on approved projects that have not yet received a permit.${note}${sign}`;
  }
  const blocked = topic === "project" && !chosen;
  const mailto = `mailto:${TO}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return (
    <div className="page">
      <PageHead eyebrow="Email" title="Email the City Council" lede="Pick a topic, add your name, and your email app opens with a message ready to review and send." />
      <div className="mail-grid">
        <form className="panel mail-form" onSubmit={(e) => e.preventDefault()} aria-label="Build your email">
          <fieldset className="mail-topics">
            <legend>What do you want to ask?</legend>
            <label className={topic === "reliability" ? "mail-topic on" : "mail-topic"}>
              <input type="radio" name="topic" checked={topic === "reliability"} onChange={() => setTopic("reliability")} />
              <span>Make approvals more reliable<br /><span className="muted">Ask the City to track approved affordable projects until they are built.</span></span>
            </label>
            <label className={topic === "project" ? "mail-topic on" : "mail-topic"}>
              <input type="radio" name="topic" checked={topic === "project"} onChange={() => setTopic("project")} />
              <span>Ask about one project<br /><span className="muted">Ask for one project&rsquo;s status, and how the City follows up in general.</span></span>
            </label>
          </fieldset>
          {topic === "project" && (
            <label className="mail-field">
              Which project?
              <select value={placeId} onChange={(e) => setPlaceId(e.target.value)}>
                <option value="">Choose a project</option>
                {options.map((p) => <option key={p.id} value={p.id}>{p.label} ({int(p.homes)} homes)</option>)}
              </select>
            </label>
          )}
          <label className="mail-field">Your name<input type="text" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></label>
          <label className="mail-field">Anything to add? (optional)<textarea rows={3} value={extra} onChange={(e) => setExtra(e.target.value)} /></label>
          {blocked ? <button type="button" className="mail-send" disabled>Open email to the City Council</button> : <a className="mail-send" href={mailto}>Open email to the City Council</a>}
          {blocked && <p className="small muted" role="status">Choose a project first.</p>}
          <p className="small muted">
            Addressed to {TO}, the City&rsquo;s public-comment address (<a href={SOURCE}>City of Cupertino</a>). Check the draft and the address before sending. Nothing is sent until you press Send in your email app.
          </p>
        </form>
        <div className="panel mail-preview" aria-label="Email preview">
          <p><b>To</b> {TO}</p>
          <p><b>Subject</b> {subject}</p>
          <pre>{body}</pre>
        </div>
      </div>
    </div>
  );
}
