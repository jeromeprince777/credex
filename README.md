# Token Receipt

[Live Cloudflare preview](https://token-receipt-jerome.jeromeprince777.workers.dev)

Token Receipt helps founding engineers at seed-stage SaaS companies understand a jump in their LLM bill. Edit a support bot and its overnight tagging job to see which changes could reduce monthly spend and what each estimate assumes.

## Try it

The sample costs $316.00 a month at standard rates. Open **Show the math** and turn off **Switching** to see partial routing. Then turn off **Routing**. The existing models save $96.80 through batch and cache alone. Clear saved data to restore the default $286.40 estimate.

![Editable workloads and their monthly receipt](docs/receipt-1440.png)

<details>
<summary>Phone view and calculation details</summary>

![Phone layout showing chat token counts and receipt](docs/receipt-375.png)
![Expanded receipt showing cache writes, model rates and batch costs](docs/math.png)

</details>

Screenshots from the public build on 22 December 2026. Demo video pending.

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

Run `pnpm preview` after building to serve the exported site locally on port 8787. To publish to your own Cloudflare account, choose an unused Worker name in wrangler.jsonc, run `pnpm exec wrangler login`, then `pnpm deploy`. This publishes the contents of out/. Authentication is held by the CLI.

## Decisions

1. Start on a populated receipt so visitors can test a claim before finding their invoices.
2. Keep rates in a versioned local catalogue. Each price can be audited, at the cost of manual refreshes.
3. Use decimal arithmetic to preserve small charges until formatting, accepting a larger bundle.
4. Separate batch from cache traffic. This avoids optimistic overlap but can miss some combinations.
5. Export a static Next.js app to Cloudflare for a credential-free first release. Server endpoints will need a Worker or a server-capable adapter.

## Scope

Compare 18 text models across OpenAI, Anthropic, Google, Mistral, DeepSeek and Together. DeepSeek lists two distinct text options. See [sources](PRICING_SOURCES.md), [tiers](MODEL_TIERS.md), [architecture](ARCHITECTURE.md) and [checks](TESTS.md). AI intake, public reports, social cards, leads and email are outstanding. Codex assisted with implementation, tests, source checks and documentation.
