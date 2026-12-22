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
  Z -.-> S[Server recomputation]
  S -.-> P[Public snapshot]
  P -.-> L[Private lead and email]
```

## Running today

Next.js App Router and strict TypeScript keep rendering and domain types in one project. Cloudflare serves the export. Plain CSS and locally packaged fonts avoid dashboard templates and third-party font requests. React holds the live draft. After hydration the editor reads a versioned, strictly validated localStorage record with up to 12 lines and the toggles. Unknown versions and malformed records fall back to the sample. Invalid edits never overwrite the last valid draft. Storage failure leaves the editor usable. No arbitrary text is allowed in this record. The app compares 18 models in memory. Manual edits stay on the device. Only an explicitly submitted description goes to the intake Worker and inference provider. The host can still receive ordinary request metadata.

`src/lib/catalogue.ts` owns model IDs, provider rates and conditions, validation and the sample. `src/lib/cost.ts` calculates baseline requests × (input tokens × input price + output tokens × output price) / 1,000,000. It filters models per task and quality, prices each independently and prefers the current model on ties. If no qualifying plan fits the current bill it shows baseline and flags the shortfall.

The engine compares staying, switching all traffic and routing a whole number of easy requests while retaining the rest. Both routing legs must clear the same task threshold. Frontier requests never split. A trial target must have a cheaper standard cost than the original. Each segment gets the same batch percentage, rounded down. This can omit one eligible request. A full switch and partial routing are mutually exclusive. Ties prefer staying, then switching, then routing, then model ID. The remaining synchronous traffic can use cache reads and writes under the [documented assumptions](PRICING_SOURCES.md). Inputs, batch counts and prefix lengths are whole units. Decimal.js keeps money at 40 significant digits. The receipt rounds only for display. Annual savings assume 12 equal months. An optional Meterline scenario applies once to the remaining cost. The receipt attributes the full standard-rate change to switching or routing and then subtracts batch and cache savings. The routing control is useful when a team excludes full migration. With constant token counts and proportional eligibility the cheaper full replacement usually wins.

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

## Planned report boundaries

Revalidate on the server before saving an allowlisted snapshot with its catalogue version. Keep leads and email delivery records in private tables and exclude descriptions from snapshots. At 10,000 reports/day cache immutable public pages and images at the edge, queue idempotent emails and load-test the shared reservation transaction at peak traffic. D1 currently stores only intake counters. Public snapshots, lead storage and email delivery remain unimplemented.
