# Architecture

```mermaid
flowchart LR
  CF[Cloudflare static assets] --> UI[Next.js manual editor]
  UI --> Z[Zod validation]
  Z --> C[Decimal calculator]
  V[Versioned catalogue] --> C
  C --> R[Itemised receipt]
  D[Description] -. planned .-> A[Worker extraction and budget gate]
  A -.-> U[User review]
  U -.-> Z
  Z -.-> S[Server recomputation]
  S -.-> P[Public snapshot]
  P -.-> L[Private lead and email]
```

## Running today

Next.js App Router and strict TypeScript keep rendering and domain types in one project. Cloudflare serves the export. Plain CSS and locally packaged fonts avoid dashboard templates and third-party font requests. React holds the live draft. After hydration the editor reads a versioned, strictly validated localStorage record with up to 12 lines and the toggles. Unknown versions and malformed records fall back to the sample. Invalid edits never overwrite the last valid draft. Storage failure leaves the editor usable. No arbitrary text is allowed in this record. The app compares 18 models in memory. No workload is sent to a server. The host can still receive ordinary request metadata.

`src/lib/catalogue.ts` owns model IDs, provider rates and conditions, validation and the sample. `src/lib/cost.ts` calculates baseline requests × (input tokens × input price + output tokens × output price) / 1,000,000. It filters models per task and quality, prices each independently and prefers the current model on ties. If no qualifying plan fits the current bill it shows baseline and flags the shortfall.

The engine compares staying, switching all traffic and routing a whole number of easy requests while retaining the rest. Both routing legs must clear the same task threshold. Frontier requests never split. A trial target must have a cheaper standard cost than the original. Each segment gets the same batch percentage, rounded down. This can omit one eligible request. A full switch and partial routing are mutually exclusive. Ties prefer staying, then switching, then routing, then model ID. The remaining synchronous traffic can use cache reads and writes under the [documented assumptions](PRICING_SOURCES.md). Inputs, batch counts and prefix lengths are whole units. Decimal.js keeps money at 40 significant digits. The receipt rounds only for display. Annual savings assume 12 equal months. An optional Meterline scenario applies once to the remaining cost. The receipt attributes the full standard-rate change to switching or routing and then subtracts batch and cache savings. The routing control is useful when a team excludes full migration. With constant token counts and proportional eligibility the cheaper full replacement usually wins.

## Independent example calculation

- Current chat costs 40,000 × (2,400 × $1 + 300 × $5) / 1M = $156. Tagging costs 200,000 × (600 × $1 + 40 × $5) / 1M = $160.
- Mistral Small 4 chat costs 40,000 × (2,400 × $0.15 + 300 × $0.60) / 1M = $21.60. The estimate excludes any unverified cache saving.
- Haiku 5.5 tagging costs 200,000 × (600 × $0.10 + 40 × $0.50) / 1M = $16. All tagging can wait, so batch costs $8. Luna ties on price.
- $316 − $278.40 in switching − $8 batch = $29.60. Technical savings are $286.40 monthly, or $3,436.80 per year at constant volume. The separate assumed commitment would save $5.92 more.

## Planned boundaries

The static preview has zero LLM calls, zero inference cost and no network wait during edits. A future Worker will bound request bytes before JSON parsing, use a trusted client IP, require a durable daily reservation before extraction, impose a timeout and disallow retries. The gate must fail closed below $5 per day including overhead and output. Until pricing and concurrent reservations are tested, manual input is the only path.

Review extracted values before pricing. Revalidate on the server before saving an allowlisted snapshot with its catalogue version. Keep leads and email delivery records in private tables and exclude descriptions from snapshots. At 10,000 reports/day cache immutable public pages and images at the edge, queue idempotent emails and load-test the shared reservation transaction at peak traffic. No database or mail service is connected yet.
