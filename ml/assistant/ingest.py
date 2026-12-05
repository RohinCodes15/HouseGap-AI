"""Index the project's own documents into a local Qdrant collection (dense + BM25 sparse).

Corpus: README.md, HANDOFF.md, and reports/model_evaluation.json rendered as text.
Parsing is heading-aware Markdown (the corpus is Markdown/JSON, not scanned PDFs). For PDFs, parse to Markdown first
(e.g. pymupdf4llm or docling) and add the file to SOURCES; chunking and indexing are unchanged.
Run from the repo root: .venv/Scripts/python ml/assistant/ingest.py
"""
import json
import re
from pathlib import Path

from fastembed import SparseTextEmbedding, TextEmbedding
from qdrant_client import QdrantClient, models

ROOT = Path(__file__).resolve().parents[2]
DB_PATH = ROOT / "data" / "processed" / "qdrant"
COLLECTION = "housinggap_docs"
DENSE_MODEL = "BAAI/bge-small-en-v1.5"  # 384 dims, CPU-friendly
SPARSE_MODEL = "Qdrant/bm25"
SOURCES = ["README.md", "HANDOFF.md"]
MAX_CHARS, OVERLAP = 900, 120


def eval_as_text() -> str:
    """Flatten the evaluation JSON into 'path = value' lines so numbers are retrievable and quotable."""
    path = ROOT / "reports" / "model_evaluation.json"
    if not path.exists():
        return ""
    lines = []

    def walk(node, prefix):
        if isinstance(node, dict):
            for k, v in node.items():
                walk(v, f"{prefix}.{k}" if prefix else k)
        elif isinstance(node, list) and node and isinstance(node[0], dict):
            for i, v in enumerate(node):
                walk(v, f"{prefix}[{i}]")
        else:
            lines.append(f"{prefix} = {node}")

    walk(json.loads(path.read_text()), "")
    return "# Model evaluation (reports/model_evaluation.json)\n\n" + "\n".join(lines)


def sections(markdown: str):
    """Yield (heading path, body) for each Markdown section."""
    stack, buf = [], []
    for line in markdown.splitlines():
        m = re.match(r"^(#{1,4})\s+(.*)", line)
        if m:
            if buf:
                yield " > ".join(stack), "\n".join(buf).strip()
            level = len(m.group(1))
            stack = stack[: level - 1] + [m.group(2).strip()]
            buf = []
        else:
            buf.append(line)
    if buf:
        yield " > ".join(stack), "\n".join(buf).strip()


def split(text: str):
    """Recursive split: paragraphs first, then sentences, then a hard cut, with a small overlap."""
    if len(text) <= MAX_CHARS:
        return [text]
    parts = [p for p in re.split(r"\n\s*\n", text) if p.strip()]
    if len(parts) == 1:
        parts = re.split(r"(?<=[.!?])\s+", text)
    out, cur = [], ""
    for p in parts:
        while len(p) > MAX_CHARS:  # a single unbroken run
            out.append(p[:MAX_CHARS])
            p = p[MAX_CHARS - OVERLAP:]
        if cur and len(cur) + len(p) + 1 > MAX_CHARS:
            out.append(cur)
            cur = cur[-OVERLAP:] + " " + p
        else:
            cur = f"{cur}\n{p}".strip()
    if cur:
        out.append(cur)
    return out


def build_chunks():
    docs = [(s, (ROOT / s).read_text(encoding="utf-8")) for s in SOURCES if (ROOT / s).exists()]
    docs.append(("reports/model_evaluation.json", eval_as_text()))
    chunks = []
    for source, md in docs:
        for heading, body in sections(md):
            for piece in split(body):
                if len(piece.strip()) > 40:
                    chunks.append({"source": source, "heading": heading, "text": piece.strip()})
    return chunks


def main():
    chunks = build_chunks()
    texts = [f"{c['heading']}\n{c['text']}" for c in chunks]  # heading is embedded so context survives chunking
    dense = list(TextEmbedding(DENSE_MODEL).embed(texts))
    sparse = list(SparseTextEmbedding(SPARSE_MODEL).embed(texts))

    DB_PATH.mkdir(parents=True, exist_ok=True)
    client = QdrantClient(path=str(DB_PATH))
    if client.collection_exists(COLLECTION):
        client.delete_collection(COLLECTION)
    client.create_collection(
        COLLECTION,
        vectors_config={"dense": models.VectorParams(size=len(dense[0]), distance=models.Distance.COSINE)},
        sparse_vectors_config={"bm25": models.SparseVectorParams(modifier=models.Modifier.IDF)},
    )
    client.upsert(COLLECTION, points=[
        models.PointStruct(
            id=i,
            vector={"dense": dense[i].tolist(),
                    "bm25": models.SparseVector(indices=sparse[i].indices.tolist(), values=sparse[i].values.tolist())},
            payload=chunks[i],
        )
        for i in range(len(chunks))
    ])
    print(f"indexed {len(chunks)} chunks from {len({c['source'] for c in chunks})} sources into {DB_PATH}")


if __name__ == "__main__":
    main()
