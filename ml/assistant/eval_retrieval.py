"""Retrieval check that needs no LLM: does the top-k contain the passage that answers each question?

A hit means some retrieved chunk contains the required phrase. Compares fusion-only against fusion + rerank.
Questions and phrases come from facts that exist in README.md, HANDOFF.md and reports/model_evaluation.json.
Run: .venv/Scripts/python ml/assistant/eval_retrieval.py
"""
from retrieve import retrieve

CASES = [
    ("What fraction of labelled events had no linked permit?", "68.2%"),
    ("How precise was the audited permit linkage?", "91.7%"),
    ("How is a stalled project defined?", "730 days"),
    ("What are the train, validation and test years?", "validate 2022"),
    ("How many labelled events does Cupertino have?", "3 labelled"),
    ("Where does the data come from?", "data.ca.gov"),
    ("What AUC did the model reach on the 2023 test year?", "test_2023.model.auc = "),
    ("Which county was held out for geographic testing?", "Santa Clara"),
]
K = 5


def hit_rate(rerank: bool):
    hits, misses = 0, []
    for question, phrase in CASES:
        if any(phrase in c["text"] for c in retrieve(question, top_k=K, rerank=rerank)):
            hits += 1
        else:
            misses.append(question)
    return hits, misses


if __name__ == "__main__":
    for label, rr in (("hybrid (RRF) only", False), ("hybrid + cross-encoder rerank", True)):
        hits, misses = hit_rate(rr)
        print(f"{label}: hit@{K} = {hits}/{len(CASES)}")
        for m in misses:
            print("   miss:", m)
