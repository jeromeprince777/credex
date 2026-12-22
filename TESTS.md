# Automated checks

Run `pnpm test` for all 18 tests in `src/lib/cost.test.ts`. Each name below is in the monthly receipt or multi-provider strategies suite.

| Test | Coverage |
|---|---|
| reconciles the hand calculation | $20 → $8 → $6 → $5.50, annualisation and one 20% discount |
| never caches batch requests | All batch traffic yields zero cache benefit |
| keeps frontier quality and skips unsupported discounts | Strict tier and absent rates |
| prefers staying on a tie | Equal effective price |
| handles zero volume | No charges |
| rejects invalid fields and unknown pairs | Bounds, non-finite values, model, provider, 13 lines |
| declines short or unprofitable cache writes | Minimum prefix and cold write |
| includes paid writes in the support example | $16.80 net cache saving and aggregate totals |
| preserves fractional cents | Tiny unrounded charges |
| covers the published catalogue without alias duplicates | Unique IDs and provider counts |
| applies Haiku bands to the entire request | Boundary at 100,000 and 100,001 input |
| weights DeepSeek peak rates for reads and ordinary input | Weighted rates and invalid peak share |
| filters context and validates real model pairs | Combined context and mismatched provider |
| rounds Mistral cache reads down to whole blocks | 64-token blocks |
| separates full replacement and routing | Independent segment pricing and exclusive attribution |
| blocks routing at frontier and below the task threshold | Both legs must qualify |
| reconciles every model and odd split at extreme volumes | Quantities and deltas across all 18 models |
| matches the cross-provider hand check | $21.60 chat plus $8 batch |

Run `pnpm exec playwright install chromium --only-shell`, `pnpm build`, then `pnpm e2e` for `tests/manual.spec.ts`. The default target is the local Cloudflare emulator. Set TEST_URL to the public preview to retest remotely.

| Test | Coverage |
|---|---|
| reviews the sample at 375px | Mobile totals, keyboard disclosure, individual controls and horizontal overflow |
| reviews the sample at 1440px | Desktop totals, keyboard disclosure, individual controls and horizontal overflow |
| corrects invalid volume and restores the example | Invalid state, edit, reset, duplicate and remove |
| persists valid structured edits and clears them | Reload models, routing share, toggles and clear |
| drops unknown versions and stays usable without storage | Recovery from stale versions and blocked writes |
| flags context overflow and preserves the last valid edit | Restore after exceeding a model limit |

## Intake checks

Run `pnpm test` for the following 11 tests in `src/worker/intake.test.ts` alongside the calculator suite. Node 24 runs the production migration and reservation statements in an in-memory SQLite database. The AI binding is substituted in these tests.

| Test | Coverage |
|---|---|
| keeps volumes distinct and requires an ambiguous period | Two jobs, inferred provider, invented precision removed |
| rejects malformed, excessive and mismatched model output | Invalid JSON, excess lines, extra keys, unknown ID, bad pair and bounds |
| does not accept an invented monthly conversion | Unsupported multiplication of 200k |
| bounds the complete request including schema and instructions | Serialized provider request size |
| admits exactly one concurrent request for the last hold | 20 racing reservations on one SQLite connection with one hold available |
| carries uncertainty across midnight and settles only confirmed usage once | UTC overlap, missing usage, duplicate settlement |
| denies stale pricing, missing bindings and ledger failures | No provider call without a valid reservation |
| blocks oversized, cross-origin and invalid requests before inference | Stream, character and origin guards |
| shares five attempts per IP without storing raw fields | Rolling IP allowance, pseudonymisation and description privacy |
| times out without retrying or releasing the hold | One call, 504 and unchanged reservation |
| keeps thousands separators and an explicit zero wait share | Per-line period evidence and zero percentages |

Run `pnpm build` and `pnpm e2e` for the following seven scenarios in `tests/intake.spec.ts` alongside the manual suite. They intercept only the intake request, including when TEST_URL points to production.

| Test | Coverage |
|---|---|
| corrects two extracted lines before pricing | 375px, inferred fields, correction, required confirmation, receipt, local privacy |
| recovers manual edits after disabled | Missing binding |
| recovers manual edits after limit | Throttling or daily allowance |
| recovers manual edits after timeout | Worker deadline |
| recovers manual edits after provider | Upstream service failure |
| recovers manual edits after invalid-json | Unparseable body |
| recovers manual edits after schema | Valid JSON with invalid shape |

## Live evidence

On 2026-12-22 the [public app](https://token-receipt-jerome.jeromeprince777.workers.dev) returned both jobs for the example via the real Worker. A separate browser check corrected chat to RAG / Q&A, set both models to GPT-6.1 Terra, supplied 2,400/300 and 600/40 tokens respectively and confirmed the second monthly total. Before applying, no receipt was rendered. Afterwards the baseline was $316.00 and storage did not include the description. The first page load during deployment did not show the new button. A fresh load reached the new build. D1 showed five settled calls including the four [prompt comparisons](PROMPTS.md), totalling 192 neurons with margins. No production budget exhaustion or load test was performed.
