"""QLoRA fine-tune of a small instruct model to follow the grounded-answer style (cite, quote numbers, refuse).
Run on Google Colab (free T4, 16 GB). This machine has no NVIDIA GPU. NOT RUN in this repo: verify before relying on it.

Fine-tuning teaches BEHAVIOUR only: cite [S#], quote numbers exactly, refuse when the sources lack the answer.
Facts stay in retrieval, so they can change without retraining. Do not train numbers into the weights.

Colab setup:  pip install unsloth   (it pins compatible trl / peft / bitsandbytes; check unsloth's docs for the current pins)
Data: upload sft.jsonl (same schema as sft_seed.jsonl, a few hundred reviewed examples; the 3 seed rows are only a schema demo).
"""
from datasets import load_dataset
from trl import SFTConfig, SFTTrainer
from unsloth import FastLanguageModel

# Verify this model id on https://unsloth.ai/docs before running; swap for the current 3B-4B instruct 4-bit build.
MODEL = "unsloth/Qwen3-4B-Instruct-2507-unsloth-bnb-4bit"
MAX_SEQ = 2048

model, tok = FastLanguageModel.from_pretrained(MODEL, max_seq_length=MAX_SEQ, load_in_4bit=True)
model = FastLanguageModel.get_peft_model(
    model, r=16, lora_alpha=16, lora_dropout=0,
    target_modules=["q_proj", "k_proj", "v_proj", "o_proj", "gate_proj", "up_proj", "down_proj"],
    use_gradient_checkpointing="unsloth", random_state=3407,
)

ds = load_dataset("json", data_files="sft.jsonl", split="train")
ds = ds.map(lambda r: {"text": tok.apply_chat_template(r["messages"], tokenize=False)})
split = ds.train_test_split(test_size=0.1, seed=3407)  # hold out examples to watch for overfitting

trainer = SFTTrainer(
    model=model, tokenizer=tok, train_dataset=split["train"], eval_dataset=split["test"],
    args=SFTConfig(
        dataset_text_field="text", max_seq_length=MAX_SEQ,
        per_device_train_batch_size=2, gradient_accumulation_steps=4,
        num_train_epochs=2, learning_rate=2e-4, warmup_steps=5, lr_scheduler_type="linear",
        optim="adamw_8bit", weight_decay=0.01, logging_steps=5, eval_strategy="epoch",
        seed=3407, output_dir="outputs", report_to="none",
    ),
)
trainer.train()

# GGUF for llama.cpp / Ollama: ollama create housinggap -f Modelfile ; then LLM_BASE_URL=http://localhost:11434/v1
model.save_pretrained_gguf("gguf", tok, quantization_method="q4_k_m")
