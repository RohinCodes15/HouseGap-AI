// Builds public/data/corpus.json: heading-aware chunks the in-browser assistant searches. Small model, small context
// window, so the app retrieves a few chunks per question instead of sending everything.
// Read-only on ../HANDOFF.md and ../reports.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const frontend = resolve(here, "..");
const root = resolve(frontend, "..");
const MAX = 1100;
const read = (p) => readFileSync(p, "utf8");

function flatten(value, path = "") {
  if (value === null || typeof value !== "object") return [`${path} = ${value}`];
  return Object.entries(value).flatMap(([k, v]) => flatten(v, path ? `${path}.${k}` : k));
}

// Splits on line boundaries so a table row is never cut in half.
function pack(title, lines) {
  const out = [];
  let cur = "";
  for (const line of lines) {
    if (cur && cur.length + line.length > MAX) {
      out.push({ title, text: cur.trim() });
      cur = "";
    }
    cur += `${line}\n`;
  }
  if (cur.trim()) out.push({ title, text: cur.trim() });
  return out;
}

function markdownChunks(doc, md) {
  return md.split(/\n(?=#{1,3} )/).flatMap((section) => {
    const [head, ...rest] = section.split("\n");
    return pack(`${doc} > ${head.replace(/^#+\s*/, "")}`, rest.filter((l) => l.trim()));
  });
}

let evaluation = [];
try {
  const json = JSON.parse(read(resolve(root, "reports/model_evaluation.json")));
  evaluation = Object.entries(json).flatMap(([k, v]) => pack(`Model evaluation > ${k}`, flatten(v, k)));
} catch {
  console.warn("build-corpus: reports/model_evaluation.json missing, accuracy figures will be absent");
}

const chunks = [
  ...markdownChunks("App facts", read(resolve(frontend, "corpus/app-facts.md"))),
  // Cupertino facts in HANDOFF.md are still unverified (AGENTS.md), so those chunks stay out of what the assistant may quote.
  ...markdownChunks("Phase 1 evidence", read(resolve(root, "HANDOFF.md"))).filter((c) => !/vallco|wolfe|unverified/i.test(c.text)),
  ...evaluation,
].map((c, i) => ({ id: `S${i + 1}`, ...c }));

mkdirSync(resolve(frontend, "public/data"), { recursive: true });
writeFileSync(resolve(frontend, "public/data/corpus.json"), JSON.stringify(chunks));
console.log(`build-corpus: ${chunks.length} chunks, ${chunks.reduce((n, c) => n + c.text.length, 0)} chars`);
