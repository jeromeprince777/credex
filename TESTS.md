# Automated checks

Run `pnpm test` for all nine tests in `src/lib/cost.test.ts`. Each name below is inside the monthly receipt suite.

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

Run `pnpm exec playwright install chromium --only-shell`, `pnpm build`, then `pnpm e2e` for `tests/manual.spec.ts`. The default target is the local Cloudflare emulator. Set TEST_URL to the public preview to retest remotely.

| Test | Coverage |
|---|---|
| reviews the sample at 375px | Mobile totals, keyboard disclosure, individual controls and horizontal overflow |
| reviews the sample at 1440px | Desktop totals, keyboard disclosure, individual controls and horizontal overflow |
| corrects invalid volume and restores the example | Invalid state, edit, reset, duplicate and remove |

LLM output validation and integration tests remain outstanding. The manual tests make no inference or email calls.
