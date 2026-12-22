# Prices used in Token Receipt

Catalogue `2026-12-22.1` covers standard global text API rates in USD. These are published prices. No authenticated inference call was made to check account access.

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

## Meterline

The fictional scenario deducts 20% once from all remaining token charges, including batch, reads and writes. It assumes the full commitment is consumed. The main savings figure excludes it.
