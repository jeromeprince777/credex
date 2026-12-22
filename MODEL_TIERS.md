# Task quality thresholds

The thresholds map cheapest that works to 0, good enough is fine to 1 and must stay frontier to 2. A dash excludes the model. Columns are product judgments drawn from the linked OpenAI descriptions checked 2026-12-22. These are provisional shortlists for an experiment.

| Model and evidence | Chat | Classification / extraction | Summarisation | Code generation | RAG / Q&A | Agentic / multi-step |
|---|---:|---:|---:|---:|---:|---:|
| [GPT-6.3 Astra](https://developers.openai.com/api/docs/models/gpt-6.3-astra) | 2 | 2 | 2 | 2 | 2 | 2 |
| [GPT-6.1 Terra](https://developers.openai.com/api/docs/models/gpt-6.1-terra) | 1 | 1 | 1 | 1 | 1 | 1 |
| [GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna) | 0 | 1 | 0 | — | — | — |

Astra is the flagship for complex work including research and code. Extending that placement to routine text tasks is a conservative assumption for users who insist on frontier models. Terra's writing, interpretation and computer use capabilities justify a general-purpose starting point. Code and retrieval placements are especially uncertain. Luna targets focused, high-volume work. Fixed labels and constrained extraction fit that description. Free-form replies and summaries may omit details. Leave code, grounded answers and multi-step execution out until evaluated.

A cheaper candidate could require longer answers or more retries. Check a labelled set of 50 tickets including edge cases for missed escalations, misclassification and latency before switching. No production equivalence is guaranteed.
