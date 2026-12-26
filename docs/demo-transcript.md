# Token Receipt · demo transcript

[Watch the demo](https://token-receipt-jerome.jeromeprince777.workers.dev/demo) · [Download the MP4](https://github.com/jeromeprince777/credex/releases/download/demo-v1/Token-Receipt.mp4) · [Caption file](https://github.com/jeromeprince777/credex/releases/download/demo-v1/Token-Receipt.en.vtt) · [Final shared receipt](https://token-receipt-jerome.jeromeprince777.workers.dev/r/b3275746-7bec-46f0-b915-f1766a8967b3)

**Recorded 22 December 2026 · 2 minutes 6 seconds.** This walkthrough uses a sample workload, edited screen captures and synthetic narration generated locally with Kokoro. It shows the release before INR totals and PDF printing were added. Email delivery was disabled.

## 00:00 · The invoice

Two support jobs. One invoice. Which change is worth testing first? Token Receipt estimates what a team could save on its monthly AI bill. Start with a support bot and a separate job that tags tickets overnight.

## 00:14 · Workload review

Describe both in plain English. There’s no need to paste customer messages or an API key. The AI drafts two workloads. A model family alone doesn’t tell us which rates to use. For chat, choose Terra and enter the average input and output tokens per request. The same instructions appear at the start of every chat, so we mark half the input as repeated. For tagging, the schedule says nightly. That still leaves a question about volume. Here, 200,000 is the monthly total. Multiplying it by 30 would inflate the bill. These tickets can wait a day. Set batch eligibility to 100% and confirm the period.

## 00:53 · Check the math

The calculator prices both jobs at $316 a month. The proposed plan costs $29.60. Where does that difference come from? Open the math and look at tagging. At current rates, 600 input tokens and 40 output tokens cost $160 across all the tickets. Switching to Haiku brings that down to $16. Batching cuts it in half again, to $8.

## 01:20 · Quality constraints

Now suppose live support requires a frontier model. Change only the chat quality setting. No qualifying chat option fits the budget. The receipt keeps the original chat cost as a fallback. That leaves $152 in potential monthly savings, entirely from tagging.

## 01:37 · Share the receipt

Create a public link only if the team is comfortable sharing its models, volumes and costs. Anyone with the link can open it. Contact details stay private, and email delivery is disabled in this build. Here’s the same receipt in a fresh browser. The saved numbers stay fixed as the editor changes. The next step is small. Test the cheaper model on 50 labelled tickets before moving the overnight job.
