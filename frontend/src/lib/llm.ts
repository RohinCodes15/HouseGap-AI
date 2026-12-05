import type { MLCEngine } from "@mlc-ai/web-llm";
import { z } from "zod";

/**
 * Optional in-browser language model (WebLLM, runs on the visitor's GPU). It only words answers: model numbers come
 * from the rule path, other facts from retrieved project documents, and any answer with a number that is not in its
 * sources is thrown away. Nothing leaves the browser and there is no server or key.
 */
const chunksSchema = z.array(z.object({ id: z.string(), title: z.string(), text: z.string() }));
export type Chunk = z.infer<typeof chunksSchema>[number];

export async function loadCorpus(): Promise<Chunk[]> {
  const res = await fetch(`${import.meta.env.BASE_URL}data/corpus.json`);
  if (!res.ok) throw new Error(`corpus.json: HTTP ${res.status}`);
  return chunksSchema.parse(await res.json());
}

const STOP = new Set("the and for are was were what how does did that this with from have has about into your you can will not any all who why when where which".split(" "));
const words = (s: string) => s.toLowerCase().match(/[a-z0-9][a-z0-9%.-]*/g)?.filter((w) => w.length > 2 && !STOP.has(w)) ?? [];

/** Keyword search with inverse-document-frequency weights; enough for a corpus of a few dozen chunks. */
export function retrieve(question: string, chunks: Chunk[], k = 3): Chunk[] {
  const docs = chunks.map((c) => new Set(words(`${c.title} ${c.text}`)));
  const terms = [...new Set(words(question))];
  const idf = (t: string) => Math.log(1 + chunks.length / (1 + docs.filter((d) => d.has(t)).length));
  return chunks
    .map((chunk, i) => ({ chunk, score: terms.reduce((s, t) => s + (docs[i]!.has(t) ? idf(t) : 0), 0) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k)
    .map((r) => r.chunk);
}

/** Every number in the answer must appear in the question, model output or sources. Source ids like S3 are ignored. */
export function grounded(answer: string, context: string): boolean {
  const nums = answer.replace(/\[S\d+\]/g, "").match(/\d[\d,]*(?:\.\d+)?/g) ?? [];
  return nums.every((n) => context.includes(n) || context.includes(n.replace(/,/g, "")));
}

/**
 * Heuristic meaning guard (numbers alone cannot catch a flipped meaning): the language model never writes links, and
 * without model output it may not claim a "chance a permit is linked" because the only shares in the documents are no-permit shares.
 */
export function sane(answer: string, hasFacts: boolean): boolean {
  if (/https?:|www\./i.test(answer)) return false;
  return hasFacts || !/chance[^.]*\blinked|linked[^.]*\bchance/i.test(answer);
}

const SYSTEM = `You are the assistant inside HousingGap AI, a California affordable-housing prototype. Answer in plain, friendly English in 2 to 4 short sentences.
Use ONLY the sources and the Model output below. Quote numbers exactly and never invent a number or probability. Cite sources like [S3] after facts taken from them.
Never write links or URLs. Never do arithmetic and never flip a number's meaning: a share described as "no permit" stays "no permit"; do not restate it as the chance a permit is linked.
If the answer is not there, say "I can't find that in the project documents." The label means "no permit linked within 730 days in self-reported data"; never call a project confirmed stalled.`;

const REPLY_LIMIT_MS = 45_000;
// 0.5B answers in about 10 to 20 s but invented reasons in a test; 1.5B is slower (about 50 s on one GPU) and stays the default.
export const MODEL_SIZE: "0.5B" | "1.5B" = "1.5B";
export const hasWebGPU = () => typeof navigator !== "undefined" && "gpu" in navigator;

type Gpu = { requestAdapter(): Promise<{ features: Set<string> } | null> };
let engine: MLCEngine | null = null;
let loading: Promise<void> | null = null;

export const modelReady = () => engine !== null;

/** First call downloads about 1 GB of model files from a public CDN; the browser caches them afterwards. */
export function loadModel(onProgress: (fraction: number, text: string) => void): Promise<void> {
  loading ??= (async () => {
    const adapter = await (navigator as unknown as { gpu: Gpu }).gpu.requestAdapter();
    if (!adapter) throw new Error("No WebGPU adapter available.");
    const id = `Qwen2.5-${MODEL_SIZE}-Instruct-${adapter.features.has("shader-f16") ? "q4f16_1" : "q4f32_1"}-MLC`;
    const { CreateMLCEngine } = await import("@mlc-ai/web-llm");
    engine = await CreateMLCEngine(id, { initProgressCallback: (p) => onProgress(p.progress, p.text) });
  })().catch((e) => {
    loading = null;
    throw e;
  });
  return loading;
}

export interface Turn {
  role: "user" | "assistant";
  content: string;
}

/** Returns the model's wording, or null if it is not loaded or its answer cites numbers it was not given. */
export async function phrase(question: string, history: Turn[], facts: string | undefined, sources: Chunk[]): Promise<string | null> {
  if (!engine) return null;
  const context = [
    facts ? `Model output (computed in the browser):\n${facts}` : "",
    ...sources.map((s) => `[${s.id}] (${s.title})\n${s.text}`),
  ].filter(Boolean).join("\n\n");
  const e = engine;
  // Slow GPUs can take a minute; past the limit the caller keeps the rule answer.
  const timer = setTimeout(() => e.interruptGenerate(), REPLY_LIMIT_MS);
  const reply = await e.chat.completions.create({
    messages: [{ role: "system", content: `${SYSTEM}\n\n${context}` }, ...history.slice(-4), { role: "user", content: question }],
    temperature: 0,
    max_tokens: 300,
  }).finally(() => clearTimeout(timer));
  if (reply.choices[0]?.finish_reason === "abort") return null;
  const answer = reply.choices[0]?.message.content?.trim();
  return answer && sane(answer, Boolean(facts)) && grounded(answer, `${question}\n${context}`) ? answer : null;
}
