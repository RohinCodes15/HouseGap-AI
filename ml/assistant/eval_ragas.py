"""Faithfulness and context-precision with Ragas, scored by a judge LLM. NOT RUN: needs a judge model and key,
and the Ragas API was not verified against its current release (only the metric inputs were: user_input, response,
retrieved_contexts, reference). Check https://docs.ragas.io for the current LLM-wrapper and metric names first.

Set LLM_BASE_URL / LLM_MODEL (answerer) and JUDGE_API_KEY / JUDGE_MODEL (judge; use a stronger model than the answerer).
Run: .venv/Scripts/python ml/assistant/eval_ragas.py   (after: pip install ragas langchain-openai)
"""
import os

from ragas import EvaluationDataset, evaluate
from ragas.llms import LangchainLLMWrapper
from ragas.metrics import Faithfulness, LLMContextPrecisionWithReference
from langchain_openai import ChatOpenAI

from eval_retrieval import CASES
from retrieve import ask

# Reference answers must be written by a person from the sources; the required phrase is a minimal stand-in.
rows = []
for question, phrase in CASES:
    out = ask(question)
    if out["answer"] is None:
        raise SystemExit("Set LLM_BASE_URL and LLM_MODEL so the answerer can respond.")
    rows.append({
        "user_input": question,
        "response": out["answer"],
        "retrieved_contexts": [c["text"] for c in out["chunks"]],
        "reference": phrase,
    })

judge = LangchainLLMWrapper(ChatOpenAI(model=os.environ["JUDGE_MODEL"], api_key=os.environ["JUDGE_API_KEY"], temperature=0))
print(evaluate(EvaluationDataset.from_list(rows), metrics=[Faithfulness(), LLMContextPrecisionWithReference()], llm=judge))
