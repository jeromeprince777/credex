# Architecture

```mermaid
flowchart LR
  CF[Cloudflare static assets] --> UI[Next.js manual editor]
  UI --> Z[Zod validation]
  Z --> C[Decimal calculator]
  V[Versioned catalogue] --> C
  C --> R[Itemised receipt]
  D[Description] --> A[Worker body and origin checks]
  A --> B[D1 atomic rate and spend hold]
  B --> F[Cloudflare Workers AI]
  F --> T[Validate output and check evidence]
  T --> U[User review]
  U --> Z
  R -->|Create link| S[Worker recomputes]
  S --> P[D1 public snapshot]
  P --> H[HTML receipt and PNG card]
  P -->|Report ID and consent| L[D1 private lead]
  L -->|When configured| E[Resend]
```

## Running today

Next.js App Router and strict TypeScript keep rendering and domain types in one project. Cloudflare serves the export. Plain CSS and locally packaged fonts avoid dashboard templates and third-party font requests. React holds the live draft. After hydration the editor reads a versioned, strictly validated localStorage record with up to 12 lines and the toggles. Unknown versions and malformed records fall back to the sample. Invalid edits never overwrite the last valid draft. Storage failure leaves the editor usable. During startup the static sample remains locked until storage restoration completes. If the application scripts fail to arrive, CSS reveals a plain reload link after six seconds. Loading it preserves the last valid draft on that device. No arbitrary text is allowed in this record. The app compares 19 models in memory. Manual edits stay on the device until publication. Only an explicitly submitted description goes to the intake Worker and inference provider. The host can still receive ordinary request metadata.

`src/lib/catalogue.ts` owns model IDs, provider rates and conditions, validation and the sample. `src/lib/cost.ts` calculates baseline requests × (input tokens × input price + output tokens × output price) / 1,000,000. It filters models per task and quality, prices each independently and prefers the current model on ties. If no qualifying plan fits the current bill it shows baseline and flags the shortfall.

The engine compares staying, switching all traffic and routing a whole number of easy requests while retaining the rest. Both routing legs must clear the same task threshold. Frontier requests never split. A trial target must have a cheaper standard cost than the original. Each workload computes the standard per-request price once per eligible model. That unit price stays constant across route sizes because both parts of the split keep the same input and output lengths. Batch counts, cache warm-up and reads are recalculated on each segment. Each segment gets the same batch percentage, rounded down. This can omit one eligible request. A full switch and partial routing are mutually exclusive. Ties prefer staying, then switching, then routing, then model ID in deterministic string order. The remaining synchronous traffic can use cache reads and writes under the [documented assumptions](PRICING_SOURCES.md). Inputs, batch counts and prefix lengths are whole units. Decimal.js keeps money at 40 significant digits. The receipt rounds only for display. Annual savings assume 12 equal months. An optional Meterline scenario applies once to the remaining cost. The receipt attributes the full standard-rate change to switching or routing and then subtracts batch and cache savings. The routing control is useful when a team excludes full migration. With constant token counts and proportional eligibility the cheaper full replacement usually wins.

## Mobile startup and deployment

The HTML renders a disabled sample until the local draft is ready. React reuses the initial editor, memoises estimates by structured input and loads the AI review code only on demand. If its script fails, a visible error leaves the editor usable. The mobile shortcut shows the same unrounded calculation formatted in USD. Below the editor, the browser can defer layout of the long receipt until it approaches the viewport. Detailed arithmetic mounts when the disclosure opens. A text amount accompanies every bar.

During a release, Cloudflare briefly served HTML that named a previous stylesheet. The response to that CSS request was JSON and the browser rejected it. The [deployment script](scripts/deploy.mjs) keeps one previous generation of public assets in the same checkout. It stages only hashed scripts, styles, fonts and icons, then refreshes the cached set after a successful upload. It never restores previous HTML or Worker code. This protects a one-release transition, with no guarantee for older tabs or a different checkout.

## Independent example calculation

- Current chat costs 40,000 × (2,400 × $1 + 300 × $5) / 1M = $156. Tagging costs 200,000 × (600 × $1 + 40 × $5) / 1M = $160.
- Mistral Small 4 chat costs 40,000 × (2,400 × $0.15 + 300 × $0.60) / 1M = $21.60. The estimate excludes any unverified cache saving.
- Haiku 5.5 tagging costs 200,000 × (600 × $0.10 + 40 × $0.50) / 1M = $16. All tagging can wait, so batch costs $8. Luna ties on price.
- $316 − $278.40 in switching − $8 batch = $29.60. Technical savings are $286.40 monthly, or $3,436.80 per year at constant volume. The separate assumed commitment would save $5.92 more.

## Intake and spend controls

The production Worker handles `POST /api/intake` before the static assets. The development app has no live inference binding. The Worker checks method, origin and media type. It rejects compressed payloads, caps the body at 6,144 bytes while streaming before JSON parsing, then validates the description length (8–1,500 trimmed UTF-16 code units). The complete provider request including instructions, schema and escaped user data must fit in 16,000 UTF-8 bytes.

A server-side Cloudflare AI binding replaces a standalone bearer key. The caller cannot choose the model, tools, rates, token counts or retries. Only the non-reasoning [Llama 3.3 70B FP8 Fast](https://developers.cloudflare.com/workers-ai/models/llama-3.3-70b-instruct-fp8-fast/) endpoint is used. Budget the entire 24,000-token context as input, including any template overhead, plus a further 1,024 output tokens. This deliberately exceeds the maximum combined context. There are no tool or separate reasoning charges. No automatic application retries. The Worker waits 12 seconds for inference, the browser 16 seconds for the request. A timeout can leave provider work in flight.

[Cloudflare pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) checked 2026-12-22 gives 26,668 neurons per million input tokens and 204,805 per million output tokens. The reservation in [ledger.ts](src/worker/ledger.ts) is ceil((24,000 × 26,668 + 1,024 × 204,805) / 1,000,000) + 5 = 855 neurons. The global ceiling of 8,800 neurons × $0.011 / 1,000 gives a $0.0968 daily list-price bound for this app, below the $5 limit and 10,000-neuron daily free allocation. The allocation is shared at account level. Other projects are outside this ledger. Price data expires 2027-01-12 UTC. Review provider changes and refresh the rates and expiry before then.

The only client identifier is an HMAC of the platform-supplied CF-Connecting-IP header with a Worker secret. One conditional INSERT on the [D1 primary](https://developers.cloudflare.com/d1/reference/faq/) checks both the five calls per ten minutes per IP and global sum before returning a reservation. Each accepted attempt counts. Without bindings, a trusted IP, fresh rates or a successful write, inference stays off. Stale reservations cannot dispatch after a five-second database delay. No check-then-increment gap exists.

The budget day starts at midnight UTC (05:30 IST). Initially charge the hold through the next UTC day. Confirmed provider usage with consistent totals reduces it exactly once and charges through the completion day. Ambiguous failures, timeouts, missing usage and failed settlement retain the full hold into tomorrow. The next valid submission prunes expired rows outside the ten-minute window. No prompt, response text or raw IP is stored in D1 or application logs. The provider processes the submitted description. Users should omit sensitive information.

[Extraction](PROMPTS.md) supplies a draft only. Changes remain separate from the saved manual editor until the user resolves required fields and confirms uncertain periods. The manual calculator remains available on any failure.

## Reports and private requests

Choosing **Create share link** sends structured lines and settings to `POST /api/reports`. The Worker checks the configured origin, rejects extra fields, validates the provider, model and context, then recomputes prices from the same catalogue as the editor. The 6,144-byte limit applies before parsing. The D1 reports table freezes the catalogue version, rates, checked date, assumptions, choices and displayed results under a random UUIDv4. The snapshot excludes descriptions, custom labels and personal contact fields. The server renders HTML from that snapshot at `/r/{id}` and passes only monthly savings into the WASM PNG renderer. No login or browser state is required. Anyone with a link can redistribute it. The app has no public list, edit, delete or private lead read route.

The unrounded monthly saving before any Meterline discount determines the offer. Above $1,000 the action requests a call. Below $50 including zero it records interest in price drops. At $50 through $1,000 it offers a receipt. No automatic scheduling or price monitoring runs. The Worker checks intent against the stored offer and permits receipt-only requests in any band.

`POST /api/leads` caps input at 2,048 bytes and requires affirmative consent, a valid report ID and an email of at most 254 characters. Optional company and role are limited to 100 characters each. Spend is an enumerated band. D1 stores these values in a separate private table, accessible to account operators. Clearing a browser draft does not remove server records. There is no automatic deletion schedule yet. Treat the demo as public and use sample data. The same Worker holds access to both tables, so the separation depends on its explicit queries and response projections.

Both endpoints fail closed without D1 or a trusted IP. Conditional upserts limit each HMAC client to 20 publication attempts and eight contact attempts per fixed ten-minute window. Recipient digests allow four delivery attempts per UTC day. Expired request counters are swept on subsequent writes. Local development uses a public test key only on loopback.

## Delivery and scale

Without a sender, requests remain pending and no background job runs. With secrets, a unique report and lowercased email pair shares one delivery record. A conditional update claims a 60-second lease. The provider receives a fixed subject and text containing the public link, with an eight-second timeout. An accepted response requires a provider ID and does not establish inbox delivery. Repeating a submission after a transient failure uses the same [Resend idempotency key](https://resend.com/docs/dashboard/emails/idempotency-keys). Stop after three attempts or 23 hours, inside the provider's 24-hour window. A third timeout marks the record failed immediately. A later submission closes an expired final lease without sending again. Terminal failures leave the link available. The local emulator ignores mail bindings.

At 10,000 reports per day, first measure snapshot size, renders and hot counter writes against plan limits. Cache immutable HTML and PNG responses at the edge by ID. Queue delivery with the same unique keys and separate operator access for private contacts. Add a documented expiry policy, monitor aggregate errors and load-test the spend reservation at peak concurrency before increasing traffic.
