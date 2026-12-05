import { useId, useRef, useState, type FormEvent } from "react";
import { Provenance } from "../../components/Provenance";
import { answerQuestion, FALLBACK, SUGGESTIONS, type ChatContext } from "../../lib/chat";
import { hasWebGPU, loadCorpus, loadModel, modelReady, phrase, retrieve, type Chunk, type Turn as LlmTurn } from "../../lib/llm";

interface Turn {
  from: "you" | "assistant";
  paragraphs: string[];
}

const GREETING: Turn = {
  from: "assistant",
  paragraphs: [
    "Ask about a project, such as \"40 affordable homes in Santa Clara\", or about the model's accuracy, factors and limits. I run the model in your browser and only quote exported figures.",
  ],
};

export function Chat({ model, evaluation, snapshot }: ChatContext) {
  const [turns, setTurns] = useState<Turn[]>([GREETING]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [ai, setAi] = useState<"off" | "loading" | "on" | "error">(modelReady() ? "on" : "off");
  const [progress, setProgress] = useState({ fraction: 0, note: "" });
  const corpus = useRef<Chunk[]>([]);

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

  const ask = async (q: string) => {
    const question = q.trim();
    if (!question || busy) return;
    const rule = answerQuestion(question, { model, evaluation, snapshot });
    // Model numbers always come from the in-browser rules; the language model only rewords them or answers from the documents.
    const facts = rule === FALLBACK ? undefined : rule.join("\n");
    const history: LlmTurn[] = turns.slice(1).slice(-4).map((t) => ({ role: t.from === "you" ? "user" : "assistant", content: t.paragraphs.join("\n") }));
    setTurns((t) => [...t, { from: "you", paragraphs: [question] }]);
    setText("");
    let paragraphs = rule;
    const sources = retrieve(question, corpus.current);
    if (ai === "on" && (facts || sources.length)) {
      setBusy(true);
      try {
        const out = await phrase(question, history, facts, sources);
        if (out) paragraphs = out.split(/\n+/);
      } catch {
        // Model crashed or ran out of GPU memory: keep the rule-based answer.
      }
      setBusy(false);
    }
    setTurns((t) => [...t, { from: "assistant", paragraphs }]);
    requestAnimationFrame(() => log.current?.scrollTo({ top: log.current.scrollHeight }));
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    ask(text);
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
      {ai === "on" && <p className="small muted" role="status">AI wording is on. Running on your device.</p>}
      <div className="suggest">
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
        <button type="submit" className="btn" disabled={busy}>{busy ? "Thinking" : "Ask"}</button>
      </form>
      <p className="small muted">
        Project estimates come from the model in your browser. If you turn on AI wording, a small language model (Qwen 2.5 1.5B) runs on your own device, rewords the reply and answers other questions from the project documents only. It is small and can still misread you; replies with numbers it was not given are dropped. Nothing you type leaves your browser. Check the Predict form above for the exact inputs.
      </p>
    </section>
  );
}
