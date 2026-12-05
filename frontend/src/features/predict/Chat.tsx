import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Provenance } from "../../components/Provenance";
import { answerQuestion, FALLBACK, findAddress, homeLinks, parseProject, SUGGESTIONS, tourSteps, whatIf, type ChatContext, type HomeLink } from "../../lib/chat";
import { hasWebGPU, loadCorpus, loadModel, modelReady, phrase, retrieve, type Chunk, type Turn as LlmTurn } from "../../lib/llm";
import type { ProjectInput } from "../../lib/model";

interface Turn {
  from: "you" | "assistant";
  paragraphs: string[];
  links?: HomeLink[];
  sources?: Chunk[];
}

const GREETING: Turn = {
  from: "assistant",
  paragraphs: [
    "Ask about a project, such as \"40 affordable homes in Santa Clara\", or about the model's accuracy, factors and limits. I run the model in your browser and only quote exported figures.",
  ],
};
const HELLO = ["Hello. I can score a project, change it (\"what if 10 more homes\"), explain the model, walk you through Cupertino, or link to Zillow and Redfin for a place."];
const TOUR = "Take the 60-second Cupertino tour";

type Recognition = { start(): void; stop(): void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; lang: string };
const speech = (): (new () => Recognition) | null => {
  const w = window as unknown as Record<string, new () => Recognition>;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

export function Chat({ model, evaluation, snapshot }: ChatContext) {
  const [turns, setTurns] = useState<Turn[]>([GREETING]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [ai, setAi] = useState<"off" | "loading" | "on" | "error">(modelReady() ? "on" : "off");
  const [progress, setProgress] = useState({ fraction: 0, note: "" });
  const [tour, setTour] = useState<number | null>(null);
  const [listening, setListening] = useState(false);
  const corpus = useRef<Chunk[]>([]);
  const lastProject = useRef<ProjectInput | null>(null);
  const steps = useRef<string[][]>([]);
  const Speech = typeof window === "undefined" ? null : speech();

  useEffect(() => {
    if (!busy) return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [busy]);

  const enableAi = async () => {
    setAi("loading");
    try {
      corpus.current = await loadCorpus();
      await loadModel((fraction, note) => setProgress((p) => ({ fraction: Math.max(p.fraction, fraction), note })));
      setAi("on");
    } catch {
      setAi("error");
    }
  };
  const inputId = useId();
  const log = useRef<HTMLDivElement>(null);
  const scroll = () => requestAnimationFrame(() => log.current?.scrollTo({ top: log.current.scrollHeight }));

  const nextTourStep = () => {
    if (tour === null) {
      steps.current = tourSteps({ model, evaluation, snapshot });
      setTurns((t) => [...t, { from: "you", paragraphs: [TOUR] }, { from: "assistant", paragraphs: steps.current[0]! }]);
      setTour(0);
    } else {
      const i = tour + 1;
      setTurns((t) => [...t, { from: "assistant", paragraphs: steps.current[i]! }]);
      setTour(i >= steps.current.length - 1 ? null : i);
    }
    scroll();
  };

  const ask = async (q: string) => {
    const question = q.trim();
    if (!question || busy) return;
    if (question === TOUR) return nextTourStep();
    // An address contains numbers that would be read as a home count, so it is removed before the rules run.
    const addr = findAddress(question);
    const bare = addr ? question.replace(addr, " ") : question;
    const ctx = { model, evaluation, snapshot };
    const changed = lastProject.current ? whatIf(bare, lastProject.current, model) : null;
    const greet = /^\s*(hi|hello|hey|thanks|thank you)\b/i.test(question);
    const rule = changed?.paragraphs ?? (greet ? HELLO : answerQuestion(bare, ctx));
    if (changed) lastProject.current = changed.next;
    else if (rule[0]?.startsWith("For ")) lastProject.current = parseProject(bare, model)?.project ?? lastProject.current;
    const found = homeLinks(question, lastProject.current ?? undefined);
    // Model numbers always come from the in-browser rules; the language model only rewords them or answers from the documents.
    const facts = rule === FALLBACK || greet ? undefined : rule.join("\n");
    const history: LlmTurn[] = turns.slice(1).slice(-4).map((t) => ({ role: t.from === "you" ? "user" : "assistant", content: t.paragraphs.join("\n") }));
    setTurns((t) => [...t, { from: "you", paragraphs: [question] }]);
    setText("");
    let paragraphs = rule;
    let cited: Chunk[] | undefined;
    const sources = retrieve(bare, corpus.current);
    // A rule answer is already correct and in plain words, so it is never reworded: in a test the 1.5B model turned
    // "3 labelled events" into "82 labelled events". The AI only answers questions no rule covers.
    if (ai === "on" && !greet && !facts && sources.length) {
      setSeconds(0);
      setBusy(true);
      try {
        const out = await phrase(bare, history, facts, sources);
        if (out) {
          paragraphs = out.split(/\n+/);
          cited = sources.filter((s) => out.includes(`[${s.id}]`));
        }
      } catch {
        // Model crashed or ran out of GPU memory: keep the rule-based answer.
      }
      setBusy(false);
    }
    // Links are built from the question, never by the language model.
    if (found?.links.length) paragraphs = [...(paragraphs === FALLBACK ? [] : paragraphs), found.text];
    else if (found) paragraphs = [found.text];
    setTurns((t) => [...t, { from: "assistant", paragraphs, links: found?.links, sources: cited?.length ? cited : undefined }]);
    scroll();
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    ask(text);
  };
  const speak = () => {
    if (!Speech) return;
    const r = new Speech();
    r.lang = "en-US";
    r.onresult = (e) => setText(e.results[0]?.[0]?.transcript ?? "");
    r.onend = () => setListening(false);
    setListening(true);
    r.start();
  };

  return (
    <section className="panel" aria-labelledby="chat-h">
      <div className="panel-title">
        <h2 id="chat-h" style={{ fontSize: "var(--step-1)", fontFamily: "var(--font-body)" }}>Ask the model</h2>
        <Provenance kind="modeled" source="numbers from the in-browser model; optional small AI model in your browser for wording" />
      </div>
      <div ref={log} role="log" aria-live="polite" aria-label="Conversation" className="chat-log">
        {turns.map((t, i) => (
          <div key={i} className={`bubble ${t.from === "you" ? "you" : "bot"}`}>
            <span className="visually-hidden">{t.from === "you" ? "You: " : "Assistant: "}</span>
            {t.paragraphs.map((p, j) => <p key={j} style={{ margin: j ? "var(--space-2) 0 0" : 0 }}>{p}</p>)}
            {t.links && t.links.length > 0 && (
              <div className="suggest" style={{ marginTop: "var(--space-2)" }}>
                {t.links.map((l) => (
                  <a key={l.href} className="chip" href={l.href} target="_blank" rel="noopener noreferrer">
                    {l.label}<span className="visually-hidden"> (opens in a new tab)</span>
                  </a>
                ))}
              </div>
            )}
            {t.sources?.map((s) => (
              <details key={s.id} className="small muted" style={{ marginTop: "var(--space-2)" }}>
                <summary>Source [{s.id}]: {s.title}</summary>
                <p style={{ margin: "var(--space-1) 0 0", whiteSpace: "pre-wrap" }}>{s.text}</p>
              </details>
            ))}
          </div>
        ))}
      </div>
      {hasWebGPU() && ai !== "on" && (
        <div style={{ margin: "var(--space-3) 0" }}>
          <button type="button" className="btn ghost small" disabled={ai === "loading"} onClick={enableAi}>
            Turn on AI wording (one-time download of about 1 GB)
          </button>
          {ai === "loading" && (
            <p className="small muted" role="status">
              Loading the model: {Math.round(progress.fraction * 100)}%. {progress.note}
            </p>
          )}
          {ai === "error" && <p className="small muted" role="status">The AI model could not start on this device. Plain answers still work.</p>}
        </div>
      )}
      {ai === "on" && <p className="small muted" role="status">AI wording is on. Running on your device. A reply can take up to 45 seconds; after that you get the plain answer.</p>}
      <div className="suggest">
        <button type="button" className="chip" onClick={nextTourStep} disabled={busy}>
          {tour === null ? TOUR : "Next step of the tour"}
        </button>
        {SUGGESTIONS.map((s) => (
          <button key={s} type="button" className="chip" onClick={() => ask(s)}>{s}</button>
        ))}
      </div>
      <form onSubmit={submit} style={{ display: "flex", gap: "var(--space-2)" }}>
        <label htmlFor={inputId} className="visually-hidden">Your question</label>
        <input
          id={inputId}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="e.g. 120 affordable apartments in Alameda County"
          className="chat-input"
        />
        {Speech && (
          <button type="button" className="btn ghost" onClick={speak} disabled={listening || busy} aria-label="Speak your question. Your browser's speech service may send audio to its provider.">
            {listening ? "Listening" : "Speak"}
          </button>
        )}
        <button type="submit" className="btn" disabled={busy}>{busy ? `Thinking ${seconds}s` : "Ask"}</button>
      </form>
      <p className="small muted">
        Project estimates come from the model in your browser. If you turn on AI wording, a small language model (Qwen 2.5 1.5B) runs on your own device, rewords the reply and answers other questions from the project documents only. It is small and can still misread you; replies with numbers it was not given are dropped. Typed text stays in your browser. Voice input uses your browser's own speech service, which may send audio to its provider. Zillow and Redfin links open other sites; this project is not affiliated with them. Check the Predict form above for the exact inputs.
      </p>
    </section>
  );
}
