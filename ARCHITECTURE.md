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

Next.js App Router and strict TypeScript keep rendering and domain types in one project. Cloudflare serves the export. Plain CSS and locally packaged fonts avoid dashboard templates and third-party font requests. React owns only transient editor state. The browser validates up to 12 lines and compares three models per line in memory. No workload is sent to a server. The host can still receive ordinary request metadata.

`src/lib/catalogue.ts` owns model IDs, short-context rates, validation and the sample. `src/lib/cost.ts` calculates baseline requests × (input tokens × input price + output tokens × output price) / 1,000,000. It filters models per task and quality, prices each independently and prefers the current model on ties. If no qualifying plan fits the current bill it shows baseline and flags the shortfall.

The winning model is priced at full volume, then whole deferrable requests receive batch rates. The remaining synchronous traffic can use cache reads and writes under the [documented assumptions](PRICING_SOURCES.md). Inputs, batch counts and prefix lengths are whole units. Decimal.js keeps money at 40 significant digits. The receipt rounds only for display. Annual savings assume 12 equal months. An optional Meterline scenario applies once to the remaining cost. Routing is still excluded.

## Planned boundaries

The static preview has zero LLM calls, zero inference cost and no network wait during edits. A future Worker will bound request bytes before JSON parsing, use a trusted client IP, require a durable daily reservation before extraction, impose a timeout and disallow retries. The gate must fail closed below $5 per day including overhead and output. Until pricing and concurrent reservations are tested, manual input is the only path.

Review extracted values before pricing. Revalidate on the server before saving an allowlisted snapshot with its catalogue version. Keep leads and email delivery records in private tables and exclude descriptions from snapshots. At 10,000 reports/day cache immutable public pages and images at the edge, queue idempotent emails and load-test the shared reservation transaction at peak traffic. No database or mail service is connected yet.
