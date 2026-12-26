# Pricing sources and billing assumptions

**Catalogue `2026-12-22.3` · Checked 22 December 2026 · USD per million text tokens**

The [catalogue](src/lib/catalogue.ts) uses standard published rates. Model access can vary by account. Each cache entry applies to the model directly above it. The write price includes the ordinary input charge for the cached prefix.

[OpenAI](#openai) · [Anthropic](#anthropic) · [Google](#google) · [Mistral](#mistral) · [DeepSeek](#deepseek) · [Together](#together) · [Meterline](#meterline) · [Workers AI](#cloudflare-workers-ai-intake)

## OpenAI

- GPT-6.3 Astra: input $8 / output $40 per 1M tokens — https://developers.openai.com/api/docs/models/gpt-6.3-astra — checked 2026-12-22
- Prompt caching: write $10 / read $0.40 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- GPT-6.1 Terra: input $1 / output $5 per 1M tokens — https://developers.openai.com/api/docs/models/gpt-6.1-terra — checked 2026-12-22
- Prompt caching: write $1.25 / read $0.05 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- GPT-6 Luna: input $0.10 / output $0.50 per 1M tokens — https://developers.openai.com/api/docs/models/gpt-6-luna — checked 2026-12-22
- Prompt caching: write $0.125 / read $0.01 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-22
- Batch: 50% off input and output for requests that can wait 24 hours — https://developers.openai.com/api/docs/guides/batch — checked 2026-12-22. Per million input/output pairs are $4/$20, $0.50/$2.50 and $0.05/$0.25 respectively, confirmed on the [pricing table](https://developers.openai.com/api/docs/pricing) on 2026-12-22.

[Context pricing](https://developers.openai.com/api/docs/pricing), checked 2026-12-22. Only requests with 1–272,000 input tokens and 0–128,000 output tokens are accepted. This keeps every request within each listed context window and short rate band. Split workloads that straddle a boundary. Include reasoning tokens in output. Tool fees, regional processing, bespoke rates, storage products and non-text usage are excluded.

[Prompt caching rules](https://developers.openai.com/api/docs/guides/prompt-caching), checked 2026-12-22. Assume a cache boundary after an identical initial developer message in Responses input, at least 1,024 visible tokens and the default 30-minute lifetime. The write rate replaces ordinary input for written tokens. No separate storage charge is added. Only synchronous requests participate. The scenario assumes pairs with one write and one read within the lifetime. An odd request pays a write. If this would raise costs, the estimate leaves the prefix as ordinary input. A repeated percentage alone cannot establish an actual hit rate. Measure hits before acting.

## Anthropic

- Claude Fable 5.2: input $8 / output $40 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-22
- Prompt caching: write $10 / read $0.20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-22
- Claude Opus 5.6: input $4 / output $20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-22
- Prompt caching: write $5 / read $0.20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-22
- Claude Sonnet 5.6: input $2 / output $10 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-22
- Prompt caching: write $2.50 / read $0.10 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-22
- Claude Haiku 5.5 up to 100,000 input tokens: input $0.10 / output $0.50 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-22
- Prompt caching: write $0.125 / read $0.01 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-22
- Claude Haiku 5.5 above 100,000 input tokens: input $0.50 / output $2.50 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-22
- Prompt caching: write $0.625 / read $0.05 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-22

All four have a [1M context and 128K output](https://platform.claude.com/docs/en/models/overview). Use [five-minute breakpoint caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) starting at 512 tokens. [Batch](https://platform.claude.com/docs/en/build-with-claude/batch-processing) halves both ordinary rates in each band. Assume successful completion within 24 hours. All checked 2026-12-22.

## Google

- Gemini Carbon: input $4 / output $20 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-22
- Prompt caching: write $4 / read $0.20 per 1M tokens — https://ai.google.dev/gemini-api/docs/caching — checked 2026-12-22
- Gemini Helium: input $1.50 / output $7.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-22
- Prompt caching: write $1.50 / read $0.075 per 1M tokens — https://ai.google.dev/gemini-api/docs/caching — checked 2026-12-22
- Gemini 3.5 Flash-Lite: input $0.30 / output $2.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-22

[Batch](https://ai.google.dev/gemini-api/docs/batch-api) targets 24 hours and the cited pricing table halves both rates for these models. [Gemini 4](https://ai.google.dev/gemini-api/docs/models) uses a conservative 1M context and 64K output cap here. Carbon and Helium use implicit caching with 4,096 identical starting tokens, ordinary cold input, no extra storage charge and no guaranteed retention. Recheck ahead of the announced 2027-01-12 change. [Flash-Lite](https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite) caps output at 65,536. Its cache floor was unclear so the estimate skips caching. All checked 2026-12-22.

## Mistral

- Mistral Large 4: input $0.70 / output $2.10 per 1M tokens — https://docs.mistral.ai/models/mistral-large-4-0 — checked 2026-12-22
- Prompt caching: write $0.70 / read $0.07 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-22
- Mistral Small 4: input $0.15 / output $0.60 per 1M tokens — https://docs.mistral.ai/models/mistral-small-4-0-26-03 — checked 2026-12-22
- Ministral 3 3B: input $0.10 / output $0.10 per 1M tokens — https://docs.mistral.ai/models/ministral-3-3b-25-12 — checked 2026-12-22

Use 1M context for Large and 256K for the other two. Use only Large's listed cached rate in whole [64-token blocks](https://docs.mistral.ai/inference/conversations/advanced/prompt-caching) with a matching cache key. No guaranteed lifetime assumed. [Batch processing](https://docs.mistral.ai/inference/batch-processing) halves both rates, with a [24-hour default timeout](https://docs.mistral.ai/resources/faq). All checked 2026-12-22.

## DeepSeek

- DeepSeek V4 Pro off peak: input $0.66 / output $1.98 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-22
- Prompt caching: write $0.66 / read $0.022 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-22
- DeepSeek V4.1 Flash off peak: input $0.15 / output $0.60 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-22
- Prompt caching: write $0.15 / read $0.003 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-22

Peak pricing doubles every direct DeepSeek rate on weekdays 01:00–04:00 and 06:00–10:00 UTC except Chinese public holidays. The adjustable 20% default approximates 35 peak hours out of 168. Assume constant lengths across time bands. Both models have 1M context. [Disk reuse](https://api-docs.deepseek.com/guides/kv_cache) requires matching persisted units and can expire after hours or days. Conservatively require two cold requests and a 1,024-token prefix as a product assumption. The estimate excludes batch savings because a discount could not be verified. [API identifiers](https://api-docs.deepseek.com/) confirm two models only. Legacy Flash identifiers resolve to the same service. A distinct middle tier remains unavailable. All checked 2026-12-22.

## Together

- Meta Muse Spark Open 816B A42B: input $1.25 / output $4.25 per 1M tokens — https://docs.together.ai/docs/serverless/models — checked 2026-12-22
- Meta Muse Glimmer 30B: input $0.35 / output $1.50 per 1M tokens — https://docs.together.ai/docs/serverless/models — checked 2026-12-22
- Qwen3.5 9B: input $0.17 / output $0.25 per 1M tokens — https://docs.together.ai/docs/serverless/models — checked 2026-12-22
- DeepSeek V4.1 Flash 1017 (FP8): input $0.30 / output $1.20 per 1M tokens — https://docs.together.ai/docs/serverless/models — checked 2026-12-22

Context windows are 1,048,576, 131,072, 262,144 and 1,000,000 respectively. Flash 1017 is an earlier checkpoint with a published cached rate of $0.006 per million. Its standard Together rates fall between direct off-peak Flash 1214 and Pro. Billing, data handling and model versions differ. Direct peak multipliers do not apply. The estimate excludes cached pricing because the matching conditions could not be verified. [Batch](https://docs.together.ai/docs/inference/batch/overview) lists no discount for these four. Checked 2026-12-22.

## Scope across providers

All estimates assume a fixed request shape, no existing discounts and the same token counts after switching. Actual tokenisation and reasoning can differ. Split mixed lengths into separate lines, especially near a band boundary. The app limits every input to 272,000 and output to 128,000 tokens or a lower model cap, and enforces combined context. Where only context is listed, check account-specific generation limits before rollout. Cold implicit input is shown as the write price inclusive of ordinary input. No separate storage product is used. Each route segment is priced independently and gets its own warm-up.

## Meterline

Meterline is a fictional scenario. The calculator deducts 20% once from all remaining token charges, including batch, reads and writes. It assumes the full commitment is consumed. The main savings figure excludes it.

## Cloudflare Workers AI intake

- @cf/meta/llama-3.3-70b-instruct-fp8-fast: input $0.293 / output $2.253 per 1M tokens — https://developers.cloudflare.com/workers-ai/models/llama-3.3-70b-instruct-fp8-fast/ — checked 2026-12-22
- The reservation uses 26,668 neurons per 1M input tokens and 204,805 per 1M output tokens at $0.011 per 1,000 neurons. The daily free allocation of 10,000 neurons resets at midnight UTC — https://developers.cloudflare.com/workers-ai/platform/pricing/ — checked 2026-12-22

The Worker uses this binding only to extract workloads. Its cost falls outside the customer comparison. See the [daily reservation calculation](ARCHITECTURE.md#daily-budget).
