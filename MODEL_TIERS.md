# Model eligibility by task

The [calculator](src/lib/cost.ts) keeps a candidate when its score in the selected task column meets or exceeds the requested threshold. A dash excludes that model for the task. Context and output limits apply separately.

| Quality setting | Minimum | Eligible scores |
| --- | ---: | --- |
| Cheapest that works | 0 | 0, 1, 2 |
| Good enough is fine | 1 | 1, 2 |
| Must stay frontier | 2 | 2 |

For example, Haiku 5.5 qualifies for standard ticket classification but falls below the same threshold for open-ended chat. This distinction changes which models enter the price comparison.

## Evidence matrix

Scores reflect product judgement based on the linked provider descriptions checked on 22 December 2026. They are provisional estimates of task suitability. The project has no measured quality or latency ranking.

| Model and evidence | Chat | Classification / extraction | Summarisation | Code generation | RAG / Q&A | Agentic / multi-step |
|---|---:|---:|---:|---:|---:|---:|
| [GPT-6.3 Astra](https://developers.openai.com/api/docs/models/gpt-6.3-astra) | 2 | 2 | 2 | 2 | 2 | 2 |
| [GPT-6.1 Terra](https://developers.openai.com/api/docs/models/gpt-6.1-terra) | 1 | 1 | 1 | 1 | 1 | 1 |
| [GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna) | 0 | 1 | 0 | — | — | — |
| [Claude Fable 5.2](https://platform.claude.com/docs/en/models/overview) | 2 | 2 | 2 | 2 | 2 | 2 |
| [Claude Opus 5.6](https://platform.claude.com/docs/en/models/overview) | 2 | 2 | 2 | 2 | 2 | 2 |
| [Claude Sonnet 5.6](https://platform.claude.com/docs/en/models/overview) | 1 | 1 | 1 | 1 | 1 | 1 |
| [Claude Haiku 5.5](https://platform.claude.com/docs/en/models/overview) | 0 | 1 | 0 | — | — | — |
| [Gemini Carbon](https://ai.google.dev/gemini-api/docs/models) | 2 | 2 | 2 | 2 | 2 | 2 |
| [Gemini Helium](https://ai.google.dev/gemini-api/docs/models) | 1 | 1 | 1 | 1 | 1 | 1 |
| [Gemini 3.5 Flash-Lite](https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite) | 0 | 1 | 0 | 0 | 0 | — |
| [Mistral Large 4](https://docs.mistral.ai/models/mistral-large-4-0) | 1 | 1 | 1 | 1 | 1 | 1 |
| [Mistral Small 4](https://docs.mistral.ai/models/mistral-small-4-0-26-03) | 1 | 1 | 1 | 1 | 0 | 0 |
| [Ministral 3 3B](https://docs.mistral.ai/models/ministral-3-3b-25-12) | 0 | 0 | 0 | — | — | — |
| [DeepSeek V4 Pro](https://api-docs.deepseek.com/quick_start/pricing) | 1 | 1 | 1 | 1 | 1 | 1 |
| [DeepSeek V4.1 Flash](https://api-docs.deepseek.com/quick_start/pricing) | 1 | 1 | 1 | 0 | 0 | 0 |
| [DeepSeek V4.1 Flash 1017 via Together](https://docs.together.ai/docs/serverless/models) | 1 | 1 | 1 | 0 | 0 | 0 |
| [Muse Spark Open 816B](https://docs.together.ai/docs/serverless/models) | 1 | 1 | 1 | 1 | 1 | 1 |
| [Muse Glimmer 30B](https://docs.together.ai/docs/serverless/models) | 1 | 1 | 1 | 0 | 0 | 0 |
| [Qwen3.5 9B](https://docs.together.ai/docs/serverless/models) | 0 | 0 | 0 | 0 | — | — |

## How to read the evidence

Astra is the flagship for complex work including research and code. Extending that placement to routine text tasks is a conservative assumption for users who insist on frontier models. Terra's writing, interpretation and computer use capabilities justify a general-purpose starting point. Code and retrieval placements are especially uncertain. Luna targets focused, high-volume work. Fixed labels and constrained extraction fit that description. Free-form replies and summaries may omit details. Leave code, grounded answers and multi-step execution out until evaluated.

Anthropic describes Fable and Opus as demanding reasoning and agentic coding choices. Sonnet targets speed and quality together. Haiku's classification and extraction focus warrants a higher score for constrained labels than open-ended replies. Google positions Carbon for advanced reasoning, Helium for everyday tasks and subagents, and Flash-Lite for throughput. Those are starting points. The higher classification score assumes a fixed set of labels.

Mistral Large supports reasoning and agents. Small combines instruction following and code, with greater uncertainty on grounding and long tool sequences. For Ministral, limit trials to supervised short text. A provider's largest offering does not automatically clear the cross-provider frontier threshold.

DeepSeek lists JSON, thinking and tools. Together lists structured output, tools and quantisation. These establish capabilities only. The Pro and Spark placements assume more headroom for multi-step errors. Both Flash checkpoints and Glimmer receive a lower threshold on code, grounded answers and actions. Qwen is a basic candidate for short tasks with verifiable outputs. These are judgment calls with weak evidence for relative quality. Validate model access, structured output behaviour, context and representative examples before changing production.

## Routing assumptions

Each model in a split must qualify for the task. Frontier workloads stay on a single model. The percentages below are editable starting assumptions, from 0% to 99%. Replace them with the observed frequency of routine requests when available.

| Task | Initial share | First cases to try |
|---|---:|---|
| Chat | 25% | Routine replies without escalations |
| Classification / extraction | 60% | Well-defined labels with deterministic checks |
| Summarisation | 30% | Short structured records |
| Code generation | 10% | Boilerplate covered by tests |
| RAG / Q&A | 15% | Single-source answers with citations |
| Agentic / multi-step | 5% | Read-only steps |

A cheaper candidate could require longer answers or more retries. Check a labelled set of 50 tickets including edge cases for missed escalations, misclassification and latency before switching. No production equivalence is guaranteed.
