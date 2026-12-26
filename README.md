# Token Receipt

[Open Token Receipt](https://token-receipt-jerome.jeromeprince777.workers.dev) · [View the sample receipt](https://token-receipt-jerome.jeromeprince777.workers.dev/r/ec8bc8ad-7392-41fe-a4a9-0b9769a0ddd3) · [Social card](https://token-receipt-jerome.jeromeprince777.workers.dev/r/ec8bc8ad-7392-41fe-a4a9-0b9769a0ddd3/card.png)

Token Receipt helps founding engineers at seed-stage SaaS companies explain a rise in LLM spending and choose a change to test. Describe a workload or enter the numbers manually to compare 19 models across six providers. You can inspect every calculation without an account, API key or email address.

[Watch the demo video · 2 min 6 sec](https://token-receipt-jerome.jeromeprince777.workers.dev/demo) · [GitHub release with MP4 and captions](https://github.com/jeromeprince777/credex/releases/tag/demo-v1) · [Read the transcript](docs/demo-transcript.md)

## Try it

The sample covers 40,000 live support chats and 200,000 overnight tagging requests per month.

| Monthly cost | Current | Proposed | Estimated saving |
| --- | ---: | ---: | ---: |
| Chat · switch to Mistral Small 4 | $156.00 | $21.60 | $134.40 |
| Tagging · switch to Haiku 5.5 and batch | $160.00 | $8.00 | $152.00 |
| **Total** | **$316.00** | **$29.60** | **$286.40** |

That works out to **$3,436.80 a year** at constant volume. The [demo](docs/demo-transcript.md) uses edited screen captures and synthetic narration. It shows how requiring frontier quality for chat reduces the [estimated monthly saving to $152](https://token-receipt-jerome.jeromeprince777.workers.dev/r/b3275746-7bec-46f0-b915-f1766a8967b3).

- **Check the assumptions.** Open **Show the math** and disable switching to try partial routing. Disable routing too and the original models save $96.80 from batch processing and caching. Clear saved data to restore the sample.
- **Review an AI draft.** Choose **Describe with AI**, load the example and select **Review my workload**. Confirm the ticket count before calculating. A nightly schedule alone gives no monthly volume. Use only non-sensitive descriptions.
- **Take the receipt to a teammate.** Choose **View in INR** to enter your own exchange rate. **Print / Save PDF** includes the visible conversion without publishing a link. Public links always use USD.

![Editable workloads and their monthly receipt](docs/receipt-1440.png)

<details>
<summary>Phone view and calculation details</summary>

![Review showing inferred tasks and required monthly confirmation](docs/intake-review.png)
![Public receipt with monthly and annual savings, changes and assumptions](docs/shared.png)
![Phone layout showing chat token counts and receipt](docs/receipt-375.png)
![Expanded receipt showing cache writes, model rates and batch costs](docs/math.png)

</details>

Screenshots from the public build on 22 December 2026.

## Project guide

| Topic | Documents |
| --- | --- |
| How the app works | [Architecture](ARCHITECTURE.md) · [Extraction prompts](PROMPTS.md) · [Tests](TESTS.md) |
| How to verify an estimate | [Pricing sources](PRICING_SOURCES.md) · [Model tiers](MODEL_TIERS.md) |
| Customer and business research | [Conversations](CUSTOMER_CONVERSATIONS.md) · [Launch plan](GTM.md) · [Unit economics](UNIT_ECONOMICS.md) · [Metrics](METRICS.md) · [Landing copy](LANDING_COPY.md) |
| Development record | [Build log](BUILD_LOG.md) · [Retrospective and AI disclosure](RETRO.md) · [CI runs](https://github.com/jeromeprince777/credex/actions) |

## Quick start

Use Node 24 and pnpm 11.25.0. With npm available, install pnpm using `npm install --global pnpm@11.25.0`.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [the local editor](http://localhost:3000). No environment variables, keys or accounts are required to calculate. See [.env.example](.env.example). Valid structured edits persist in browser local storage. Use **Clear saved data** on shared devices.

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium --only-shell
pnpm e2e
```

For sharing, run `pnpm preview` after building and open [the Worker preview](http://127.0.0.1:8787). This applies D1 migrations locally and serves the exported site with the Worker. The Next.js server on port 3000 only runs the editor. Both local modes intentionally keep AI off. The automated browser suite intercepts the extraction endpoint. No network inference is needed for tests.

Run `pnpm check:submission` for the local evidence review. It reads tracked paths, checks document structure and local links, and compares the build log with author dates on main in IST. Expect a nonzero exit while evidence is missing. It checks external URL syntax only. Manually check the destinations, consent and the accuracy of each claim before submission.

## Cloudflare deployment

Use an account with Workers AI and D1 available. Check free usage and plan limits first. Create your own database and replace the production Worker name, D1 name, database ID and PUBLIC_ORIGIN (exact HTTPS origin without a trailing slash) in `wrangler.jsonc` with your own values. Never copy another account's binding or secret.

```sh
pnpm exec wrangler login
pnpm exec wrangler d1 create my-receipt-ledger
# Set the new database name and ID under env.production.d1_databases before continuing.
pnpm exec wrangler d1 migrations apply LEDGER --remote --env production
pnpm run deploy
pnpm exec wrangler secret put IP_SECRET --env production
```

Deploy from the same checkout each time. After a successful upload, the deploy script caches only the latest public scripts, styles, icons and fonts in the ignored `.wrangler` directory. The next deployment includes them for browsers still loading the previous HTML. A fresh checkout has no such cache.

Supply a random 32-byte secret encoded as hex through Wrangler's secure prompt. AI and LEDGER are Worker bindings. The first deployment stays manual until configuration is complete. Keep the same D1 database on redeploys so existing reservations survive. See [cost and privacy controls](ARCHITECTURE.md) and [prompt versions](PROMPTS.md).

### Receipt delivery

The live preview saves requests privately. Sending is disabled until a verified sender is available. Call requests and price-drop opt-ins are recorded for follow-up. There is no automatic booking or monitoring. To enable sending on your own deployment, verify a domain in Resend and supply a sending key and a verified From address using the secure prompts.

```sh
pnpm exec wrangler secret put RESEND_API_KEY --env production
pnpm exec wrangler secret put REPORT_FROM --env production
```

The local emulator always disables mail, including when `.dev.vars` contains credentials. Keep `TEST_INBOX` local. Never deploy it as a binding. With an authorised inbox on the production deployment, create a new example link, submit the private form once, confirm receipt in that inbox and open its URL in a separate browser. Provider acceptance alone is insufficient to confirm delivery. Existing pending requests are never sent automatically. Keep credentials out of the browser, test suite and repository.

## Decisions

1. Start on a populated receipt so visitors can test a claim before finding their invoices.
2. Keep rates in a versioned local catalogue. Each price can be audited, at the cost of manual refreshes.
3. Use decimal arithmetic to preserve small charges until formatting, accepting a larger bundle.
4. Separate batch from cache traffic. This avoids optimistic overlap but can miss some combinations.
5. Export a static Next.js app to Cloudflare for a credential-free first release. Route API calls and public reports through a Worker so manual calculations remain independent.

## Coverage and limits

The catalogue includes OpenAI, Anthropic, Google, Mistral, DeepSeek and Together. DeepSeek lists two direct text options. Together bills the earlier Flash 1017 checkpoint separately. Model tiers are estimates. Test the proposed model on representative inputs before switching.

The live service accepts private follow-up requests. Inbox delivery remains unverified. Anyone with a public link can read the workload, prices and assumptions. The public report excludes contact fields.
