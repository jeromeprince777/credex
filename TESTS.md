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

LLM output validation and integration tests remain outstanding. The manual tests make no inference or email calls.
