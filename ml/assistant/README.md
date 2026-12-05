# HousingGap assistant: fine-tune + RAG

Status: retrieval is built and run on CPU. Fine-tuning and Ragas are written but NOT run.

## Split of responsibilities
- **Fine-tune (behaviour):** cite `[S#]`, quote numbers exactly, refuse when the sources lack the answer, never say "confirmed stalling". Small instruct model (3-4B), QLoRA on Colab T4. `train_qlora.py`, schema in `sft_seed.jsonl`.
- **RAG (knowledge):** project docs and evaluation numbers. They change, so they stay out of the weights. `ingest.py`, `retrieve.py`.
- **Tabular model (the prediction):** `ml/train.py`, scored in the browser. The assistant explains it; it does not replace it.

## Stack
| Part | Choice |
|---|---|
| Dense embeddings | `BAAI/bge-small-en-v1.5` (fastembed, CPU) |
| Sparse | `Qdrant/bm25` (fastembed) |
| Store, fusion | Qdrant local mode, RRF over dense + BM25 |
| Rerank | `Xenova/ms-marco-MiniLM-L-6-v2` cross-encoder |
| Generation | any OpenAI-compatible endpoint (`LLM_BASE_URL`, `LLM_MODEL`): Ollama or llama.cpp serving the GGUF |
| Hardware | no NVIDIA GPU on this machine. Retrieval runs on CPU; fine-tuning needs Colab |

## Run
```
.venv/Scripts/python -m pip install fastembed qdrant-client
cd ml/assistant
../../.venv/Scripts/python ingest.py            # 28 chunks from README, HANDOFF, model_evaluation.json
../../.venv/Scripts/python eval_retrieval.py    # hit@5, no LLM needed
../../.venv/Scripts/python retrieve.py "What is the audited linkage precision?"
```

## Measured so far
- Retrieval hit@5: 7 of 8 questions, with and without rerank. The one miss ("fraction ... no linked permit") is a vocabulary gap: the docs say "stalled share". The corpus is tiny, so rerank cannot show a benefit yet.
- Nothing about answer quality is measured: no LLM was run.

## Not done, and why
- No PDF parsing: the corpus is Markdown/JSON. Add `pymupdf4llm` or `docling` before indexing Cupertino's PDF housing element.
- `sft.jsonl` has 3 schema examples, not a training set. Generate a few hundred from retrieved chunks with a strong LLM, then review every row by hand.
- Model id in `train_qlora.py` and the Ragas API in `eval_ragas.py` are unverified against current releases.
- The in-app chatbot (`frontend/src/lib/chat.ts`) does not use any of this. It is rule-based, because a static site cannot hold an LLM key. Serving this RAG needs a small backend route.

## Watch-outs
- **Chunking:** tables split across chunks lose headers. The heading path is embedded with each chunk; keep tables short or index rows with their header.
- **Overfitting:** 2 epochs, held-out 10%, stop if eval loss rises. With few examples the model memorises the refusal string.
- **VRAM:** 4B at 4-bit with 2048 tokens should fit a 16 GB T4 at batch 2 (not tried). Lower `max_seq_length` first if it OOMs.
- **Grounding:** keep temperature 0, and check citations point at a source the answer used.
