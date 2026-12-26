# Customer conversations

**Method.** Jerome spoke with three friends while they tried [Token Receipt](https://token-receipt-jerome.jeromeprince777.workers.dev/). Each call took about 30 minutes because it included a live walkthrough. The participants asked that the calls go unrecorded. Jerome respected that request and used AI on his phone to prepare summaries with their permission. He confirmed that the excerpts below reproduce the speakers’ words and that all three approved publication. Spend figures are self-reported.

**Scope.** J. and K. pay for their own API usage. P. uses an employer-funded account and described how a team evaluates a change. A third conversation with a payer is still needed. The findings below concern usability. They provide limited evidence about purchasing decisions at seed-stage companies.

| Participant | Decision | Product change |
| --- | --- | --- |
| J. | Does the estimate fit a monthly budget in rupees? | An INR comparison using the reader’s rate |
| K. | Will a cheaper model preserve output quality? | Checks tailored to each task |
| P. | How can a developer present the case for batching? | A printable receipt without a public URL |

## J. — WhatsApp call · Budgeting for a student project

J. handles the backend and Gemini integration for a final-year study assistant. The two students are considering a side-project launch. J. spends about ₹1,500–₹2,000 a month.

**Q. Have you ever received a higher API bill than expected? What happened?**

**J.** “Last month there was a small bug in my retry loop and I left a test script running overnight. It kept sending the full chat history again and again and simply burned ₹1,500 in a few hours before I even realized.”

**Q. How do you currently track your API expenses?**

**J.** “Honestly, I just open the Google Cloud billing page once in a week and hope it hasn't crossed my budget. After that overnight issue, I finally set up a budget alert mail.”

**Q. What's one thing you would improve about this website?**

**J.** “Add a toggle to switch currency to INR bro, and maybe let us paste our actual token logs instead of typing estimates manually.”

**Biggest surprise.** A single test run cost as much as the low end of J.’s monthly budget. The receipt was clear, but comparing it with a rupee budget took another calculation.

**What changed.** [View in INR](src/app/receipt.tsx) converts current spend, optimised spend and savings at a rate the reader enters. The conversion stays in the current view and appears on the printout only when visible. A monthly estimate cannot catch a runaway retry loop.

## K. — Instagram call · Quality checks before a model switch

K. is the solo developer of a resume and cold-email tool for internship applicants. Around 30–40 students are testing the beta. K. pays approximately ₹800–₹1,200 a month.

**Q. Have you ever compared different AI models based on their pricing and response quality?**

**K.** “Yeah, mostly trial and error only. I just run 5–6 resumes side by side and check manually if the cheaper model starts giving generic answers.”

**Q. What would stop you from switching to a cheaper model?**

**K.** “Quality dropping, obviously. If it starts hallucinating skills or breaking the JSON format my frontend expects, then saving a few hundred rupees is not worth the headache.”

**Q. Would you trust the cheaper model recommendations shown here? Why?**

**K.** “For the pricing math, 100% yes. Before actually changing it in my code though, I'd still test the recommended model on a few of my own prompts just to be sure the output doesn't drop.”

**Biggest surprise.** K. already had a small evaluation set. A correct price estimate answered only half the decision. An invented skill could misrepresent a real applicant.

**What changed.** Under **Show the math**, each shortlisted model now shows its tier for the selected task. The [comparison guide](src/app/receipt.tsx) prompts users to validate JSON, check extracted facts against source material and time both models on identical inputs. We have no measured speed rankings.

## P. — WhatsApp call · Sharing a batching proposal

P. is a full-stack intern at a student-run startup testing a PDF summariser with early users. The startup pays about ₹2,500–₹3,500 a month. P. works on the application and does not manage the bill.

**Q. Roughly how many API requests does your application make daily?**

**P.** “Around 800 to 1,500 requests a day, and it spikes whenever we run batch tests before a demo.”

**Q. Do you have repetitive prompts or background tasks that don't require immediate responses?**

**P.** “Oh yeah, plenty. Every PDF upload uses the exact same long system prompt, and half of our tagging and summary jobs run in the background only—nobody is waiting on the screen for them.”

**Q. Would you feel comfortable sharing this report with your teammates?**

**P.** “Yeah, easily. I'd literally take a screenshot and drop it in our WhatsApp group to convince my team lead to move our background jobs to batching.”

**Biggest surprise.** P. wanted a screenshot for the team lead even though the app already offered a share link. A document that could go straight into a discussion mattered.

**What changed.** [Print / Save PDF](src/app/globals.css) opens the browser’s print dialog directly from the estimate. The print layout omits the editor and private contact form. It works without creating a public URL. The team still needs to check which jobs can wait a full day.
