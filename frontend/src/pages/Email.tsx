import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { int, pct } from "../lib/format";
import { useModel } from "../lib/model";
import { classify, KIND, usePlaces } from "../lib/places";
import { usePeers } from "../lib/peers";

const TO = "PublicComment@Cupertino.Gov";
const SOURCE = "https://www.cupertino.gov/Your-City/City-Council/Public-Comments-on-the-City-Council-Agenda";

type Topic = "reliability" | "project";

export default function Email() {
  const places = usePlaces().data;
  const model = useModel().data;
  const peers = usePeers().data;
  const [params] = useSearchParams();
  const [topic, setTopic] = useState<Topic>(params.get("project") ? "project" : "reliability");
  const [name, setName] = useState("");
  const [placeId, setPlaceId] = useState(params.get("project") ?? "");
  const [extra, setExtra] = useState("");
  const [copied, setCopied] = useState(false);

  const cup = peers?.rhna.cycle6.rows.find((r) => r.jurisdiction === "CUPERTINO");
  const options = useMemo(
    () => (places?.records ?? []).filter((p) => p.homes >= 5).sort((a, b) => b.homes - a.homes),
    [places],
  );
  const chosen = options.find((p) => p.id === placeId);
  const chosenInfo = chosen ? classify(chosen, model) : undefined;

  const sign = `\n\nSincerely,\n${name.trim() || "[Your name]"}\nCupertino resident`;
  const progress = cup ? `Cupertino has reported ${int(cup.permitted)} of the ${int(cup.target)} lower-income homes it must plan for by 2031 (${pct(cup.share ?? 0, 1)}).` : "";

  let subject = "";
  let body = "";
  if (topic === "reliability") {
    subject = "Request: track approved affordable housing projects until they are built";
    body = `Dear Mayor and Members of the City Council,

I am writing about how reliably approved affordable housing turns into real homes in Cupertino. ${progress} Almost all of the affordable homes the City approved from 2018 to 2023 are in a single project, The Rise, whose affordable count was reduced to 356 in February 2026.

HousingGap, an AI model trained on about 3,000 approved affordable projects from California's housing reports, shows the scale of the problem. Most of them had no building permit on record two years after approval. In the state data, only 16.5% could be matched to their permit by the city's own tracking number.

I respectfully ask the Council to:
1. Review each approved affordable project 12 months after approval and report on its progress.
2. Use one consistent project ID from approval to permit to completion in the City's annual report to the state.
3. Identify backup sites now for affordable homes that depend on a single project.${extra.trim() ? `\n\n${extra.trim()}` : ""}${sign}`;
  } else {
    const p = chosen;
    const info = chosenInfo;
    const what = p
      ? `${p.label}: ${int(p.homes)} homes${p.affordable ? `, including ${int(p.affordable)} affordable` : ""}. Status in state reports: ${KIND[info!.kind].label.toLowerCase()}.` +
        (info?.est ? ` Our model, trained on about 3,000 approved affordable projects statewide, estimates a ${pct(info.est.p_no_linked_permit)} chance of no building permit within two years of approval.` : "")
      : "[Choose a project above]";
    subject = p ? `Question about the housing project at ${p.label}` : "Question about a housing project in Cupertino";
    body = `Dear Mayor and Members of the City Council,

I would like to ask about this housing project:
${what}

Could the City share:
1. The current status of the project and the expected date for its building permit.
2. What, if anything, is holding it back, and how the City is helping.
3. In general, how the City follows up on approved projects that have not yet received a permit.${extra.trim() ? `\n\n${extra.trim()}` : ""}${sign}`;
  }
  const enc = encodeURIComponent;
  const mailto = `mailto:${TO}?subject=${enc(subject)}&body=${enc(body)}`;
  const gmail = `https://mail.google.com/mail/?view=cm&fs=1&to=${enc(TO)}&su=${enc(subject)}&body=${enc(body)}`;
  const outlook = `https://outlook.live.com/mail/0/deeplink/compose?to=${enc(TO)}&subject=${enc(subject)}&body=${enc(body)}`;
  const blocked = topic === "project" && !chosen;
  const copy = () => {
    void navigator.clipboard?.writeText(`To: ${TO}\nSubject: ${subject}\n\n${body}`).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <>
      <h1>Email the City Council</h1>
      <p className="lead">Pick a topic and add your name. Then send the ready-made message with Gmail, Outlook or your mail app.</p>

      <div className="two">
        <form onSubmit={(e) => e.preventDefault()} aria-label="Build your email">
          <fieldset className="topics">
            <legend>What do you want to ask?</legend>
            <label className={topic === "reliability" ? "topic on" : "topic"}>
              <input type="radio" name="topic" checked={topic === "reliability"} onChange={() => setTopic("reliability")} />
              <span><b>Make approvals more reliable</b><br />Ask the City to track approved affordable projects until they are built.</span>
            </label>
            <label className={topic === "project" ? "topic on" : "topic"}>
              <input type="radio" name="topic" checked={topic === "project"} onChange={() => setTopic("project")} />
              <span><b>Ask about one project</b><br />Ask for the status of a specific project, plus how the City follows up in general.</span>
            </label>
          </fieldset>
          {topic === "project" && (
            <label>
              Which project?
              <select value={placeId} onChange={(e) => setPlaceId(e.target.value)}>
                <option value="">Choose a project</option>
                {options.map((p) => <option key={p.id} value={p.id}>{p.label} ({int(p.homes)} homes)</option>)}
              </select>
            </label>
          )}
          <label>
            Your name
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </label>
          <label>
            Anything to add? (optional)
            <textarea rows={3} value={extra} onChange={(e) => setExtra(e.target.value)} />
          </label>
          {blocked && <p className="muted small">Choose a project first.</p>}
          {blocked ? (
            <div className="send-row">
              <button type="button" className="send alt" disabled>Send with Gmail</button>
            </div>
          ) : (
            <div className="send-row">
              <a className="send" href={gmail} target="_blank" rel="noreferrer">Send with Gmail</a>
              <a className="send alt" href={outlook} target="_blank" rel="noreferrer">Outlook</a>
              <a className="send alt" href={mailto}>Mail app</a>
              <button type="button" className="send alt" onClick={copy}>{copied ? "Copied" : "Copy message"}</button>
            </div>
          )}
          <p className="source">
            Sent to {TO}, which the City says reaches every councilmember, the City Manager and the City Clerk (<a href={SOURCE}>City of Cupertino</a>).
            Each button opens a ready message; nothing is sent until you press Send.
          </p>
        </form>

        <div className="preview" aria-label="Email preview">
          <p className="pv-row"><span>To</span>{TO}</p>
          <p className="pv-row"><span>Subject</span>{subject}</p>
          <pre>{body}</pre>
        </div>
      </div>
    </>
  );
}
