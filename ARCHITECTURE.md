# Token Receipt architecture

The browser calculates costs from a versioned catalogue. The Cloudflare Worker handles three operations that require a server, namely extracting a draft, publishing a receipt and storing a private request. Only extraction uses an LLM.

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

## Components and data boundaries

| Component | Responsibility | Data retained |
| --- | --- | --- |
| Next.js and React | Render the static sample and edit up to 12 workloads | Valid fields and calculation settings in local storage |
| [Catalogue](src/lib/catalogue.ts) and [cost engine](src/lib/cost.ts) | Check model limits, compare plans and calculate in USD | Versioned rates in code |
| [Worker](src/worker/index.ts) and Workers AI | Extract a draft from text and validate the response | D1 usage reservations and pseudonymous counters |
| [Report service](src/worker/reports.ts) | Recompute and freeze a public receipt | A snapshot of the workload, rates, assumptions and results |
| [Lead service](src/worker/leads.ts) | Collect consent and track delivery attempts | Contact details and delivery state in a private table |

Next.js App Router and strict TypeScript let the editor and Worker share the same validation and calculation code. Cloudflare serves the static export. Local fonts and plain CSS avoid third-party font requests. A failed storage write leaves the editor usable. Invalid edits cannot overwrite a valid draft.

A manual calculation stays on the device. The optional INR view multiplies unrounded USD amounts by the reader’s exchange rate. Printing uses browser styles that hide the editor and contact form. The exchange rate appears on a printout when the view is open and never enters the public snapshot.

## How the calculator chooses a plan

1. **Price the baseline.** Multiply the request count by the sum of input and output charges. Each charge equals tokens per request times the applicable rate per million, divided by one million. Resolve context bands and peak rates first.
2. **Filter candidates.** Check the [task tier](MODEL_TIERS.md), context window and output limit. Both sides of a route must qualify. Frontier workloads cannot split.
3. **Compare alternatives.** Price the current model, a full replacement and an eligible partial route independently. Routing moves a whole number of easy requests to a model with a lower standard price per request.
4. **Price each segment.** Apply the batch share first, rounding down to whole requests. Rounding the two legs separately can exclude one eligible request. Recalculate cache writes and reads on the remaining synchronous traffic under the [provider rules](PRICING_SOURCES.md).
5. **Select and explain.** Choose the lowest eligible total within the original budget. Ties favour keeping the current model, then switching, then routing, with model ID as the final tie-breaker. If nothing qualifies within budget, show the original amount and explain the shortfall.

The receipt attributes the standard-rate difference to either switching or routing, then subtracts batch and cache savings. Decimal.js uses 40 significant digits. Only displayed amounts are rounded. The annual estimate assumes 12 equal months. The hypothetical Meterline discount applies once to the remaining charges.

## Mobile startup and deployment

The HTML renders a disabled sample until the local draft is ready. If the scripts fail to start, CSS reveals a reload link after six seconds. React reuses the initial editor, memoises estimates by structured input and loads the AI review code only on demand. If its script fails, a visible error leaves the editor usable. The mobile shortcut shows the same unrounded calculation formatted in USD. Below the editor, the browser can defer layout of the long receipt until it approaches the viewport. Detailed arithmetic mounts when the disclosure opens. A text amount accompanies every bar.

During a release, Cloudflare briefly served HTML that named a previous stylesheet. The response to that CSS request was JSON and the browser rejected it. The [deployment script](scripts/deploy.mjs) keeps one previous generation of public assets in the same checkout. It stages only hashed scripts, styles, fonts and icons, then refreshes the cached set after a successful upload. It never restores previous HTML or Worker code. This protects a one-release transition, with no guarantee for older tabs or a different checkout.

## Independent example calculation

- Current chat costs 40,000 × (2,400 × $1 + 300 × $5) / 1M = $156. Tagging costs 200,000 × (600 × $1 + 40 × $5) / 1M = $160.
- Mistral Small 4 chat costs 40,000 × (2,400 × $0.15 + 300 × $0.60) / 1M = $21.60. The estimate excludes any unverified cache saving.
- Haiku 5.5 tagging costs 200,000 × (600 × $0.10 + 40 × $0.50) / 1M = $16. All tagging can wait, so batch costs $8. Luna ties on price.
- $316 − $278.40 in switching − $8 batch = $29.60. Technical savings are $286.40 monthly, or $3,436.80 per year at constant volume. The separate assumed commitment would save $5.92 more.

## Intake and spend controls

### Request validation

The production Worker handles `POST /api/intake` before the static assets. The development app has no live inference binding. The Worker checks method, origin and media type. It rejects compressed payloads, caps the body at 6,144 bytes while streaming before JSON parsing, then validates the description length (8–1,500 trimmed UTF-16 code units). The complete provider request including instructions, schema and escaped user data must fit in 16,000 UTF-8 bytes.

### Model and timeout limits

A server-side Cloudflare AI binding replaces a standalone bearer key. The caller cannot choose the model, tools, rates, token counts or retries. Only the non-reasoning [Llama 3.3 70B FP8 Fast](https://developers.cloudflare.com/workers-ai/models/llama-3.3-70b-instruct-fp8-fast/) endpoint is used. Budget the entire 24,000-token context as input, including any template overhead, plus a further 1,024 output tokens. This deliberately exceeds the maximum combined context. There are no tool or separate reasoning charges. The application never retries inference automatically. The Worker waits 12 seconds for inference, the browser 16 seconds for the request. A timeout can leave provider work in flight.

### Daily budget

[Cloudflare pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) checked 2026-12-22 gives 26,668 neurons per million input tokens and 204,805 per million output tokens. The reservation in [ledger.ts](src/worker/ledger.ts) is ceil((24,000 × 26,668 + 1,024 × 204,805) / 1,000,000) + 5 = 855 neurons. The global ceiling of 8,800 neurons × $0.011 / 1,000 gives a $0.0968 daily list-price bound for this app, below the $5 limit and 10,000-neuron daily free allocation. The allocation is shared at account level. Other projects are outside this ledger. Price data expires 2027-01-12 UTC. Review provider changes and refresh the rates and expiry before then.

The Worker derives an HMAC identifier from the platform-supplied `CF-Connecting-IP` header and a secret. One conditional INSERT on the [D1 primary](https://developers.cloudflare.com/d1/reference/faq/) checks the five-call limit per IP over ten minutes and the global budget before granting a reservation. Each accepted attempt counts. Without bindings, a trusted IP, fresh rates or a successful write, inference stays off. Stale reservations cannot dispatch after a five-second database delay. No check-then-increment gap exists.

The budget day starts at midnight UTC (05:30 IST). Initially charge the hold through the next UTC day. Confirmed provider usage with consistent totals reduces it exactly once and charges through the completion day. Ambiguous failures, timeouts, missing usage and failed settlement retain the full hold into tomorrow. The next valid submission prunes expired rows outside the ten-minute window. No prompt, response text or raw IP is stored in D1 or application logs. The provider processes the submitted description. Users should omit sensitive information.

[Extraction](PROMPTS.md) supplies a draft only. Changes remain separate from the saved manual editor until the user resolves required fields and confirms uncertain periods. The manual calculator remains available on any failure.

## Reports and private requests

Choosing **Create share link** sends structured lines and settings to `POST /api/reports`. The Worker checks the configured origin, rejects extra fields, validates the provider, model and context, then recomputes prices from the same catalogue as the editor. The 6,144-byte limit applies before parsing. The D1 reports table freezes the catalogue version, rates, checked date, assumptions, choices and displayed results under a random UUIDv4. The snapshot excludes descriptions, custom labels and personal contact fields. The server renders HTML from that snapshot at `/r/{id}` and passes only monthly savings into the WASM PNG renderer. No login or browser state is required. Anyone with a link can redistribute it. The app has no public list, edit, delete or private lead read route.

The unrounded monthly saving before any Meterline discount determines the offer. Above $1,000 the action requests a call. Below $50 including zero it records interest in price drops. At $50 through $1,000 it offers a receipt. No automatic scheduling or price monitoring runs. The Worker checks intent against the stored offer and permits receipt-only requests in any band.

`POST /api/leads` caps input at 2,048 bytes and requires affirmative consent, a valid report ID and an email of at most 254 characters. Optional company and role are limited to 100 characters each. Spend is an enumerated band. D1 stores these values in a separate private table, accessible to account operators. Clearing a browser draft does not remove server records. There is no automatic deletion schedule yet. Treat the demo as public and use sample data. The same Worker holds access to both tables, so the separation depends on its explicit queries and response projections.

Both endpoints fail closed without D1 or a trusted IP. Conditional upserts limit each HMAC client to 20 publication attempts and eight contact attempts per fixed ten-minute window. Recipient digests allow four delivery attempts per UTC day. Expired request counters are swept on subsequent writes. Local development uses a public test key only on loopback.

## Email delivery

Without a sender, requests remain pending and no background job runs. With secrets, a unique report and lowercased email pair shares one delivery record. A conditional update claims a 60-second lease. The provider receives a fixed subject and text containing the public link, with an eight-second timeout. An accepted response requires a provider ID and does not establish inbox delivery. Repeating a submission after a transient failure uses the same [Resend idempotency key](https://resend.com/docs/dashboard/emails/idempotency-keys). Stop after three attempts or 23 hours, inside the provider's 24-hour window. A third timeout marks the record failed immediately. A later submission closes an expired final lease without sending again. Terminal failures leave the link available. The local emulator ignores mail bindings.

## Scaling to 10,000 reports per day

First measure snapshot size, renders and hot counter writes against plan limits. Cache immutable HTML and PNG responses at the edge by ID. Queue delivery with the same unique keys and separate operator access for private contacts. Add a documented expiry policy, monitor aggregate errors and load-test the spend reservation at peak concurrency before increasing traffic.
