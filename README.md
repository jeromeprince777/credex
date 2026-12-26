# Token Receipt

[Live Cloudflare preview](https://token-receipt-jerome.jeromeprince777.workers.dev) · [Shared example](https://token-receipt-jerome.jeromeprince777.workers.dev/r/ec8bc8ad-7392-41fe-a4a9-0b9769a0ddd3) · [Social card](https://token-receipt-jerome.jeromeprince777.workers.dev/r/ec8bc8ad-7392-41fe-a4a9-0b9769a0ddd3/card.png)

Token Receipt helps founding engineers at seed-stage SaaS companies understand a jump in their LLM bill. Describe a workload in plain English or edit a support bot and its overnight tagging job to see which changes could reduce monthly spend and what each estimate assumes.

[Watch the demo video · 2 min 6 sec](https://token-receipt-jerome.jeromeprince777.workers.dev/demo) · [GitHub release with MP4 and captions](https://github.com/jeromeprince777/credex/releases/tag/demo-v1) · [Read the transcript](docs/demo-transcript.md)

The walkthrough uses the live app with sample inputs, edited screen captures and synthetic narration. The AI review leaves the monthly ticket total open for confirmation. Requiring frontier quality for chat brings the [shareable savings estimate](https://token-receipt-jerome.jeromeprince777.workers.dev/r/b3275746-7bec-46f0-b915-f1766a8967b3) down to $152.

## Try it

Select **Describe with AI** on the live site, load the example and choose **Review my workload**. Check the difference between the monthly chats and the nightly job with an uncertain total. Only submit non-sensitive descriptions. To avoid inference entirely, use the prefilled editor.

The sample costs $316.00 a month at standard rates. Open **Show the math** and turn off **Switching** to see partial routing. Then turn off **Routing**. The existing models save $96.80 through batch and cache alone. Clear saved data to restore the default $286.40 estimate.

Choose **View in INR** and enter the number of rupees per dollar on your bill. **Print / Save PDF** opens the browser’s print dialog without publishing a link. The printout includes the rupee comparison when shown. Shared links always use USD. Under **Show the math**, each shortlist includes a quality check for that task. [Read the conversations behind these changes](CUSTOMER_CONVERSATIONS.md).

![Editable workloads and their monthly receipt](docs/receipt-1440.png)

<details>
<summary>Phone view and calculation details</summary>

![Review showing inferred tasks and required monthly confirmation](docs/intake-review.png)
![Public receipt with monthly and annual savings, changes and assumptions](docs/shared.png)
![Phone layout showing chat token counts and receipt](docs/receipt-375.png)
![Expanded receipt showing cache writes, model rates and batch costs](docs/math.png)

</details>

Screenshots from the public build on 22 December 2026.

## Quick start

Use Node 24 and pnpm 11.25.0. With npm available, install pnpm using `npm install --global pnpm@11.25.0`.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open http://localhost:3000. No environment variables, keys or accounts are required to calculate. See [.env.example](.env.example). Valid structured edits persist in browser local storage. Use **Clear saved data** on shared devices.

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium --only-shell
pnpm e2e
```

For sharing, run `pnpm preview` after building and open http://127.0.0.1:8787. This applies D1 migrations locally and serves the exported site with the Worker. The Next.js server on port 3000 only runs the editor. Both local modes intentionally keep AI off. The automated browser suite intercepts the extraction endpoint. No network inference is needed for tests.

Run `pnpm check:submission` for the local evidence review. It reads tracked paths, checks document structure and local links, and compares the build log with author dates on main in IST. Expect a nonzero exit while evidence is missing. It checks external URL syntax only. Manually check the destinations, consent and the accuracy of each claim before submission.

### Cloudflare deployment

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

### Receipt email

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

## Scope

Compare 19 text models across OpenAI, Anthropic, Google, Mistral, DeepSeek and Together. DeepSeek lists two distinct direct text options. The earlier Flash 1017 checkpoint is separately billed by Together. See [sources](PRICING_SOURCES.md), [tiers](MODEL_TIERS.md), [architecture](ARCHITECTURE.md) and [checks](TESTS.md). Public reports include traffic, prices and assumptions. Contact fields are private. Live email verification is outstanding. Codex assisted with implementation, tests, source checks and documentation.
