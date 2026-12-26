# Test suite and release evidence

The [26 December release](https://github.com/jeromeprince777/credex/actions/runs/51920358542) passed **45 unit tests and 25 local browser tests**. Against the public app, 24 browser tests passed. The test that submits a synthetic contact runs only on the local emulator.

| Check | Command | Scope |
| --- | --- | --- |
| Code quality | `pnpm lint` and `pnpm typecheck` | ESLint and strict TypeScript |
| Unit tests | `pnpm test` | 19 pricing, 13 intake, 10 report and 3 evidence checks |
| Production build | `pnpm build` | Next.js static export |
| Browser tests | `pnpm e2e` | 12 editor, 8 intake and 5 sharing scenarios |
| Documentation | `pnpm check:submission` | Local files, links, word counts and Git dates |

Follow the [quick start](README.md#quick-start) before running the suite. The browser tests substitute AI responses. Real provider checks are described under [live evidence](#live-evidence).

## Cost engine

Run `pnpm test` for all 19 tests in `src/lib/cost.test.ts`. Each name below is in the monthly receipt or multi-provider strategies suite.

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
| prices the hosted Flash checkpoint separately from native peak traffic | Flat Together pricing, provider pairing and unsupported discounts |
| filters context and validates real model pairs | Combined context and mismatched provider |
| rounds Mistral cache reads down to whole blocks | 64-token blocks |
| separates full replacement and routing | Independent segment pricing and exclusive attribution |
| blocks routing at frontier and below the task threshold | Both legs must qualify |
| reconciles every model and odd split at extreme volumes | Quantities and deltas across all 19 models |
| matches the cross-provider hand check | $21.60 chat plus $8 batch |

## Manual editor and receipt

Run `pnpm exec playwright install chromium --only-shell`, `pnpm build`, then `pnpm e2e` for `tests/manual.spec.ts`. The default target is the local Cloudflare emulator. Set TEST_URL to the public preview to retest remotely.

| Test | Coverage |
|---|---|
| reviews the sample at 375px | Mobile totals, keyboard disclosure, individual controls and horizontal overflow |
| reviews the sample at 1440px | Desktop totals, keyboard disclosure, individual controls and horizontal overflow |
| corrects invalid volume and restores the example | Invalid state, edit, reset, duplicate and remove |
| persists valid structured edits and clears them | Differentiate direct and hosted Flash, reload models, routing share, toggles and clear |
| drops unknown versions and stays usable without storage | Recovery from stale versions and blocked writes |
| flags context overflow and preserves the last valid edit | Restore after exceeding a model limit |
| protects the initial sample until the draft is ready | Pause JavaScript, verify disabled controls, release scripts, edit and reload |
| can recover a blocked editor without losing the saved workload | Abort the initial scripts, follow the HTML reload link and restore the last valid draft |
| navigates a live mobile estimate with the keyboard | Update savings at 375px, jump both ways and retain focus on add and remove |
| keeps the manual editor usable if the AI script cannot load | Abort the on-demand JavaScript request and recalculate manually |
| converts estimates at a private INR rate without changing the public workload | Invalid rates, rupee formatting, recalculation, 375px overflow, storage and publish request |
| gives task-specific checks before a model change | Chat, JSON extraction and code test instructions update with the task |

## Submission checks

Run `pnpm test` for the three checks in `src/evidence.test.mjs`. Run `pnpm check:submission` for the working tree and local main history. The audit reports structural omissions. Only the original conversations and participant approval can establish that quotes are genuine.

| Test | Coverage |
|---|---|
| counts distinct quotations without accepting blank or repeated text | Deduplicates whitespace and case variations across straight and curly quotes |
| changes the assignment day at midnight in India | Checks both sides of the IST day boundary |
| counts a work date once and excludes future or out-of-window commits | Excludes duplicate, future and unrelated dates when computing days still available |

## Intake checks

Run `pnpm test` for the following 13 tests in `src/worker/intake.test.ts` alongside the calculator suite. Node 24 runs the production migration and reservation statements in an in-memory SQLite database. The AI binding is substituted in these tests.

| Test | Coverage |
|---|---|
| keeps volumes distinct and requires an ambiguous period | Two jobs, inferred provider, invented precision removed |
| rejects malformed, excessive and mismatched model output | Invalid JSON, excess lines, extra keys, unknown ID, bad pair and bounds |
| does not accept an invented monthly conversion | Unsupported multiplication of 200k |
| keeps the documented extraction schema in sync with the runtime | Parses the exact JSON in PROMPTS.md |
| requires confirmation when direct Flash is inferred for a hosted checkpoint | Prevents cross-host mispricing |
| bounds the complete request including schema and instructions | Serialized provider request size |
| admits exactly one concurrent request for the last hold | 20 racing reservations on one SQLite connection with one hold available |
| carries uncertainty across midnight and settles only confirmed usage once | UTC overlap, missing usage, duplicate settlement |
| denies stale pricing, missing bindings and ledger failures | No provider call without a valid reservation |
| blocks oversized, cross-origin and invalid requests before inference | Stream, character and origin guards |
| shares five attempts per IP without storing raw fields | Rolling IP allowance, pseudonymisation and description privacy |
| times out without retrying or releasing the hold | One call, 504 and unchanged reservation |
| keeps thousands separators and an explicit zero wait share | Per-line period evidence and zero percentages |

Run `pnpm build` and `pnpm e2e` for the following eight scenarios in `tests/intake.spec.ts` alongside the manual suite. They substitute the intake response even on production. The label test also blocks CSS.

| Test | Coverage |
|---|---|
| separates intake field names from status when styles are unavailable | With CSS blocked, the task label keeps a space before both Inferred and Edited |
| corrects two extracted lines before pricing | 375px, inferred fields, correction, required confirmation, receipt, local privacy |
| recovers manual edits after disabled | Missing binding |
| recovers manual edits after limit | Throttling or daily allowance |
| recovers manual edits after timeout | Worker deadline |
| recovers manual edits after provider | Upstream service failure |
| recovers manual edits after invalid-json | Unparseable body |
| recovers manual edits after schema | Valid JSON with invalid shape |

## Report and contact checks

Run `pnpm test` for ten additional cases in `src/worker/reports.test.ts`. These use the second SQLite migration, a test renderer and a substituted email transport.

| Test | Coverage |
|---|---|
| uses raw technical savings at both offer boundaries | $0, $49.999, $50, $1,000 and $1,000.001 |
| requires publication and rejects unexpected or impossible fields | Consent, extra text, injected savings and unknown models |
| recomputes prices and excludes contacts from storage, HTML and image input | $316 example, separate private row, no public read API for leads |
| validates lead size, consent, identity, intent and report existence | Invalid email, excessive length, control characters, invalid choices, missing report, body caps |
| limits report and lead traffic independently across concurrent requests | Separate fixed windows per client |
| deduplicates simultaneous emails and delivers only the public link to the provider | Single send, correct URL, minimum provider payload and final state |
| persists final failure after three ambiguous sends without a fourth attempt | Timeouts, terminal D1 status and deduplication |
| respects an active final send and closes its expired lease | Concurrent last attempt and worker interruption |
| keeps local browser submissions offline even with sender secrets | Local end-to-end request with zero send attempts |
| reuses the provider key on retry and stops before expiry | Rate-limited transport and 23-hour cutoff |

Run `pnpm build` and `pnpm e2e` for five cases in `tests/sharing.spec.ts`. Use the local emulator with email secrets unset. Setting TEST_URL writes a public example report and skips the contact case.

| Test | Coverage |
|---|---|
| reopens a frozen receipt without JavaScript and fetches its social card | Clipboard, new context, reload, mobile width, canonical, social tags, 1200 × 630 PNG and missing report |
| saves a private request locally and keeps contact fields off the report | Optional fields, call request, unavailable email, localStorage and public HTML |
| keeps the public receipt through a mail retry and confirms acceptance once | Substitute both HTTP responses, check consent, retained link and provider acceptance copy without a send |
| keeps estimates readable when sharing fails | Efficient stack, alert offer, HTTP 429 |
| prints a receipt locally without publishing or exposing the private form | Intercepts the print action, checks no report request, then verifies print styles with a populated contact form |

## Live evidence

### Release of 26 December 2026

The sample receipt with INR totals fit on a single A4 page in Chromium. The exchange rate remained local, the public payload omitted it and the print layout excluded the private contact form. The live service still requires a verified email sender. Inbox delivery remains unverified.

### Extraction and sharing on 22 December 2026

On 2026-12-22 the [public app](https://token-receipt-jerome.jeromeprince777.workers.dev) returned both jobs for the example via the real Worker. A separate browser check corrected chat to RAG / Q&A, set both models to GPT-6.1 Terra, supplied 2,400/300 and 600/40 tokens respectively and confirmed the second monthly total. Before applying, no receipt was rendered. Afterwards the baseline was $316.00 and storage did not include the description. The first page load during deployment did not show the new button. A fresh load reached the new build. D1 showed five settled calls including the four [prompt comparisons](PROMPTS.md), totalling 192 neurons with margins. No production budget exhaustion or load test was performed.

On 2026-12-22, 36 unit and 16 browser tests passed locally. With TEST_URL set to the live deployment, 15 browser tests passed and the local contact test was skipped. A separate live check created the [sample report](https://token-receipt-jerome.jeromeprince777.workers.dev/r/ec8bc8ad-7392-41fe-a4a9-0b9769a0ddd3), submitted a synthetic reserved-domain contact while sending was disabled and verified a single pending D1 row with zero delivery attempts. A clean, script-disabled browser reloaded the $286.40 estimate without that address in its HTML. The [PNG](https://token-receipt-jerome.jeromeprince777.workers.dev/r/ec8bc8ad-7392-41fe-a4a9-0b9769a0ddd3/card.png) returned HTTP 200 and displayed the matching amount. The Resend transport was exercised with a test double.

## Mobile release checks

Lighthouse 13.9.1 with Chrome 158 in headless mode, default mobile simulation and a fresh profile per run. Scores are Performance, Accessibility and Best Practices. Use Chrome DevTools Lighthouse in mobile navigation mode with those categories or run `lighthouse https://token-receipt-jerome.jeromeprince777.workers.dev/ --only-categories=performance,accessibility,best-practices --chrome-flags="--headless --disable-extensions"` with that CLI installed.

| Deployment | Performance across runs | Accessibility | Best Practices |
| --- | --- | --- | --- |
| [26 December · b942bf1](https://token-receipt-jerome.jeromeprince777.workers.dev/?build=b942bf1) | 99, 96, 99 | 100 | 100 |
| [22 December · initial editor](https://token-receipt-jerome.jeromeprince777.workers.dev/) | 80, 73 | 100 | 100 |
| First mobile change during rollout | 73 | 100 | 96 |
| Same change after rollout | 85, 89, 85 | 100 | 100 |
| After asset retention | 80, 82, 86 | 100 | 100 |
| Editor at 89ae5e5 | 99, 100, 99 | 100 | 100 |
| [Editor at 7fad39c](https://token-receipt-jerome.jeromeprince777.workers.dev/?build=7fad39c) | 99, 98, 99 | 100 | 100 |
| [Shared sample](https://token-receipt-jerome.jeromeprince777.workers.dev/r/ec8bc8ad-7392-41fe-a4a9-0b9769a0ddd3) at 89ae5e5 | 100 | 100 | 100 |

[Individual measurements](docs/mobile-audits.json) include UTC timestamps, file versions, blocking time and host benchmark index. The first rollout requested an older stylesheet and received JSON. After changing deployment, both stylesheet versions returned 200 with CSS. After deferring offscreen layout, the three editor runs at 89ae5e5 registered 110, 90 and 126 ms of blocking. The machine benchmark index also roughly doubled, so the performance difference cannot be attributed to code alone. These are lab scores. Repeat on the submission build.

Lint, TypeScript, 36 unit tests, the production build and 19 local browser tests passed. Against Cloudflare, 18 passed with the local contact test excluded. The browser suite intercepts AI responses. Keyboard checks cover both directions between editor and estimate, add/remove focus and controls that appear after opening the disclosure. The test now waits for all four toggles before clearing them.

## Submission audit

Run `pnpm check:submission` after staging new documents. The local script in `scripts/submission.mjs` checks the 13 exact root filenames and CI path, relative links, external URL syntax, screenshot links and alt text, README headings and demo link, section lengths, selected open evidence markers, FAQ count and daily log structure. It expects level-two headings for each conversation and retrospective answer as a local convention. It compares main author dates in IST for 22–27 December with the recorded log. A nonzero exit flags manual follow-up and is separate from CI. It cannot verify interview authenticity, consent or playback.

## Earlier release checks · 22 December 2026

### Published walkthrough

A clean worktree at 2a19577 passed the frozen install, lint, TypeScript, all 36 unit tests, production build and 19 local browser tests. The live [demo page](https://token-receipt-jerome.jeromeprince777.workers.dev/demo) loaded in a signed-out Chrome profile at 375 pixels without horizontal overflow. Its 1600 × 900 H.264 video with AAC narration played and sought to 63 seconds. The page opened the [saved $152 estimate](https://token-receipt-jerome.jeromeprince777.workers.dev/r/b3275746-7bec-46f0-b915-f1766a8967b3) successfully. The [GitHub release](https://github.com/jeromeprince777/credex/releases/tag/demo-v1) contains a 125.65-second MP4, English VTT captions and a transcript.

The deployed AI intake returned two lines from the sample. The first capture attempt used the wrong field label in the recording script. A second capture used the correct label. Both requests reached the provider. The D1 ledger then showed seven settled calls totalling 269 neurons including margins. No email was sent. The video shows the disabled state.

A separate link scan fetched all 45 distinct public HTTPS targets found in the root Markdown documents and received HTTP 200 after redirects. HTTP status alone cannot confirm a price. The sample uses the linked [OpenAI](https://developers.openai.com/api/docs/pricing), [Mistral](https://docs.mistral.ai/inference/pricing) and [Anthropic](https://platform.claude.com/docs/en/about-claude/pricing) rate tables. The reproduced totals were $316 before changes, $29.60 after the original recommendation and $164 after tightening chat quality.

### Receipt and delivery

At cb726c6, lint, type-check, 42 unit tests, the production build and 19 local Chromium tests passed. The sample explains $134.40 of chat savings and $144.00 plus $8.00 on tagging. The two hypothetical commitment amounts ($4.32 and $1.60) reconcile to 20% of $29.60. The hosted checkpoint test prices 1,000 requests at 2,000 input and 500 output tokens at $1.20 with either peak setting. All delivery tests use synthetic data. A third timeout now closes the record, and local browser requests stay offline even if sender credentials exist.

### Recovery and pricing

At 2cd4d65, lint, type-check, build, 42 unit tests and 21 local Chromium tests passed. In a separate comparison against 9dd1d43, 684 model, task, volume and switch configurations produced identical serialized prices, contributions, model rankings and route choices. For five local batches of 500 example calculations, median time fell from 404 ms to 189 ms. This measures engine execution only.

The earlier 9dd1d43 production run scored 84 for performance alongside browser tests. Isolated performance scores were 85, 83 and 98, with 100 for accessibility and best practices on all four. One share action stalled during rollout. Three later loads of the editor, including the original query URL, enabled it within 2.4 seconds. The cause of the stall was unconfirmed. The recovery test deliberately interrupts script loading and restores 54,321 requests through the plain reload link.

### Accessible field labels

The first live browser run after 7fad39c had 19 passes, one local-only skip and one failure. RAG was selected but the browser reported “TaskEdited”. Blocking styles reproduced “TaskInferred” instead of “Task Inferred”. Explicit whitespace in the markup makes the accessible name independent of layout. At 6a86c25, lint, type-check, build, 42 unit tests and 22 local browser cases passed, including both statuses without styles.

During rollout, three Lighthouse runs on the default URL loaded the previous stylesheet 21w9nhlq4kg6n.css. The results in the table for 7fad39c use the query URL, with 0c6lerawst8e4.css verified in all three network traces. Benchmark indices were over 3,100. Comparing with a slower host cannot isolate the effect of the calculator change.
