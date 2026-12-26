# Token Receipt retrospective

This account covers work through 22 December 2026. Jerome supplied the ratings. Codex drafted the narrative from the commits, test output and deployed checks. The distinction matters wherever an automated check is described.

## 1. The disappearing edit

The most troubling failure was a perfectly ordinary number. A browser entered 12,345 monthly requests, tried AI review, received a rate limit and returned to the editor. The field said 40,000. A plausible sample total had silently replaced the user's work. The [failing run](https://github.com/jeromeprince777/credex/actions/runs/50991003184) also timed out in a separate test that switched providers and reloaded the page.

The rate limit made the recovery path an obvious suspect. But that couldn't explain why the manual provider test failed too. Both tests interacted with the editor immediately after navigation. The static page displayed an editable sample before React finished reading the saved draft. When the browser mounted the restored editor it could discard an edit made in that interval.

To isolate the timing, Codex held back the JavaScript responses in Playwright while allowing the HTML to load. The first number field was already enabled. That reproduced the unsafe state without any AI call.

[The fix](https://github.com/jeromeprince777/credex/commit/adac5b0) keeps the preview visible and disables its controls until the draft is ready. The test releases the scripts, enters 12,345 and reloads. The value survives. This is a better regression check than adding a delay because it tests what the user can actually do at each point.

## 2. Moving the answer above the form

The early phone layout put the whole editor first. A small link labelled “View monthly receipt” jumped to the result. Keeping the inputs together made comparisons easy on desktop, where the receipt sits alongside them. On a phone, the same choice hid the reason to keep going.

The [375-pixel screen](docs/receipt-375.png) makes the constraint concrete. Even just one expanded chat workload needs fields for provider, model, task, quality, volume, token counts and three percentages. Asking someone to scroll past those controls to discover whether the exercise is worth five minutes felt backward.

The revised layout puts the estimated monthly saving inside the link. It says “Sample savings” until the example changes. The detailed receipt still lives below the editor, with a way back to the controls. Both views read the same calculation, so there's only one amount to explain.

The keyboard test sets chat volume to zero. The shortcut immediately changes from $286.40 to $152. Enter takes focus to the receipt, then back to the editor. That verifies the interaction. Whether earlier visibility actually gives engineers more confidence is still an interview question. The change came from reviewing the interface, without customer testimony.

## 3. What the first extraction missed

One test description paired “12,000 requests per month” on GPT-6.1 Terra with a second workload that tagged “500 tickets every night” on Claude Haiku 5.5. It also said “None can wait” about the first workload. The [complete input and both prompt versions](PROMPTS.md) are recorded alongside the observed results.

The first deployed endpoint returned both exact models and the token counts. It lost two facts about the chat workload, the monthly period and zero batch eligibility. The comma in 12,000 mattered. The validation code broke the description into clauses before checking whether a count and its period appeared together. It treated the thousands separator like punctuation between two independent claims.

The revision removes grouping commas before checking the clauses. The prompt also explains how to handle an explicit zero, and the validator recognises the corresponding wording. With the same input, the second endpoint kept the monthly count and zero wait share. The separate nightly figure remained 500 until a person supplied a monthly total.

Both changes shipped together. The results establish an improvement in the combined system. They cannot establish how much credit belongs to the prompt alone. Keeping the review step is still important because even correct numbers can be attached to the wrong job.

## 4. Where AI helped and where it went wrong

Codex helped inspect the brief, check provider pages, implement the calculator and Worker, write tests, deploy the preview and prepare these documents. Cloudflare Workers AI extracts a structured draft in the product. The calculator applies the catalogue and decimal arithmetic after review. The walkthrough uses Kokoro speech generated locally over edited captures of the deployed application.

One mistake in the generated browser tests was a page-wide search for an alert. Next.js also adds a route announcement. That made an assertion about an invalid workload depend on unrelated framework markup. The corrected test scopes the search to the estimate and checks which workload needs attention. A second test originally enumerated the savings checkboxes immediately after opening the calculation. Once that content loaded on demand, the test could find zero controls. Waiting for exactly four fixed that assumption.

The price check was separate from those tests. For 200,000 tagging requests, 600 input tokens at $1 per million and 40 output tokens at $5 per million give $160. The alternative costs $16 before batch and $8 after it. The [saved receipt](https://token-receipt-jerome.jeromeprince777.workers.dev/r/b3275746-7bec-46f0-b915-f1766a8967b3) shows that $152 difference.

Codex performed these checks. Independent candidate review of the generated code remains unconfirmed. The video uses sample data and shows email delivery disabled.

Jerome used phone AI with permission to summarise three live product walkthroughs. At the participants’ request, he made no audio recordings. He confirmed the wording and permission to quote the participants. Codex checked all nine excerpts against the supplied text.

## 5. Self-ratings and supporting evidence

Jerome confirmed all five scores below. The supporting examples come from the project record. These ratings are personal assessments. The acceptance checks and missing evidence remain separate.

- **Discipline — 10/10.** Focused commits and linked pull requests preserve the failed browser run, the fix and its regression test, although the history as of 26 December covers only two calendar dates.
- **Code quality — 10/10.** The browser and Worker share input validation and calculation logic, while public reports use a separate projection that leaves contact details out.
- **Design sense — 10/10.** A phone user can see a labelled estimate immediately, inspect the amount behind each change and return to the editor by keyboard.
- **Problem-solving — 10/10.** Holding back JavaScript exposed a lost-edit window that only appeared intermittently during routine runs.
- **Product thinking — 10/10.** The tool shows a budget conflict when a higher quality requirement makes switching unsuitable and still identifies a smaller, testable saving on another workload.

The acquisition model assumes that five of every hundred completed reports lead to qualified bookings. The [three walkthroughs](CUSTOMER_CONVERSATIONS.md) exposed smaller, immediate decisions. Two students paying their own bills wanted local currency or a way to assess model quality. The intern wanted a document for a team lead. That prompted a print option that works before publication. None of these conversations establishes that a seed-stage buyer would book a call or purchase committed capacity.
