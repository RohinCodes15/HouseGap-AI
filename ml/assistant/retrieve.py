"""Hybrid retrieval (dense + BM25, RRF fusion) -> cross-encoder rerank -> grounded prompt -> optional local LLM.

CLI: .venv/Scripts/python ml/assistant/retrieve.py "What is the audited linkage precision?"
Set LLM_BASE_URL (e.g. http://localhost:11434/v1 for Ollama, or a llama.cpp server) and LLM_MODEL to also get an answer;
without them it prints the retrieved sources and the exact prompt, so retrieval can be checked with no model at all.
"""
import json
import os
import sys
import urllib.request
from functools import lru_cache

from fastembed import SparseTextEmbedding, TextEmbedding
from fastembed.rerank.cross_encoder import TextCrossEncoder
from qdrant_client import QdrantClient, models

from ingest import COLLECTION, DB_PATH, DENSE_MODEL, SPARSE_MODEL

RERANK_MODEL = "Xenova/ms-marco-MiniLM-L-6-v2"
CANDIDATES, TOP_K = 20, 5

SYSTEM_PROMPT = """You answer questions about HousingGap AI, a project that estimates whether entitled affordable-housing projects in California get a building permit within 730 days.
Rules:
1. Use ONLY the numbered sources below. If they do not contain the answer, reply exactly: "I can't find that in the project documents."
2. Cite every factual sentence with its source tag, like [S2]. Never cite a source you did not use.
3. Quote numbers exactly as written in the sources. Do not round, convert or compute new figures.
4. "No permit" means no permit was linked within 730 days in self-reported data. Never call it confirmed stalling, and never claim causes.
5. Cupertino has only 3 labelled events: never state a Cupertino-specific accuracy.
6. Be brief."""


@lru_cache(maxsize=1)
def _models():
    return (TextEmbedding(DENSE_MODEL), SparseTextEmbedding(SPARSE_MODEL), TextCrossEncoder(RERANK_MODEL),
            QdrantClient(path=str(DB_PATH)))


def retrieve(query: str, top_k: int = TOP_K, rerank: bool = True):
    dense_m, sparse_m, cross, client = _models()
    d = next(iter(dense_m.embed([query])))
    s = next(iter(sparse_m.query_embed(query)))
    hits = client.query_points(
        COLLECTION,
        prefetch=[
            models.Prefetch(query=d.tolist(), using="dense", limit=CANDIDATES),
            models.Prefetch(query=models.SparseVector(indices=s.indices.tolist(), values=s.values.tolist()),
                            using="bm25", limit=CANDIDATES),
        ],
        query=models.FusionQuery(fusion=models.Fusion.RRF),
        limit=CANDIDATES,
        with_payload=True,
    ).points
    chunks = [h.payload for h in hits]
    if rerank and chunks:
        scores = list(cross.rerank(query, [f"{c['heading']}\n{c['text']}" for c in chunks]))
        chunks = [c for _, c in sorted(zip(scores, chunks), key=lambda t: -t[0])]
    return chunks[:top_k]


def build_messages(query: str, chunks):
    sources = "\n\n".join(f"[S{i}] ({c['source']} > {c['heading']})\n{c['text']}" for i, c in enumerate(chunks, 1))
    return [{"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": f"Sources:\n{sources}\n\nQuestion: {query}"}]


def generate(messages) -> str | None:
    base, model = os.environ.get("LLM_BASE_URL"), os.environ.get("LLM_MODEL")
    if not (base and model):
        return None
    req = urllib.request.Request(
        f"{base.rstrip('/')}/chat/completions",
        data=json.dumps({"model": model, "messages": messages, "temperature": 0}).encode(),
        headers={"Content-Type": "application/json", "Authorization": f"Bearer {os.environ.get('LLM_API_KEY', 'none')}"},
    )
    with urllib.request.urlopen(req, timeout=120) as r:
        return json.load(r)["choices"][0]["message"]["content"]


def ask(query: str):
    chunks = retrieve(query)
    messages = build_messages(query, chunks)
    return {"query": query, "chunks": chunks, "messages": messages, "answer": generate(messages)}


if __name__ == "__main__":
    out = ask(" ".join(sys.argv[1:]) or "What is the prediction target?")
    for i, c in enumerate(out["chunks"], 1):
        print(f"[S{i}] {c['source']} > {c['heading']}\n    {c['text'][:160]!r}")
    print("\nANSWER:", out["answer"] or "(no LLM configured; set LLM_BASE_URL and LLM_MODEL)")
