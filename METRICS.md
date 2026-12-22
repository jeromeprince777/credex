# Is the receipt finding teams Meterline can help?

## North Star

Count qualified calls booked within 30 days per 100 first completed reports. Use a rolling 30-day cohort ending 30 days ago in UTC, so every report has the same time to convert. A browser qualifies for the denominator once, after an edit or confirmed AI review produces a valid estimate. Exclude unchanged samples, staff, automated tests and repeat calculations. A person using two devices may count twice.

Count a booking only once per prospective company, attributed to its first qualifying report. Require a confirmed calendar time, a participant responsible for API spend, more than $1,000 in estimated monthly technical savings and at least $1,250 in stable eligible usage remaining. Deduplicate reschedules and exclude cancellations. A request in the current form is only a request. This metric rewards occasional, useful decisions even when an engineer visits once a quarter.

## Three inputs

Use the same mature cohort and one conversion per first report at each stage. These targets are hypotheses.

1. **Eligible offer rate.** First reports with over $1,000 technical savings divided by all first reports. Target 20%. Check channel mix before changing recommendations.
2. **Call request rate.** Private call requests within 30 days divided by those high-saving reports. Target 50%. Include people who decline to publish in the denominator.
3. **Qualified booking rate.** Confirmed qualified bookings within the original 30-day window divided by those requests. Target 50%.

Together these yield five bookings per 100 reports. Track signed accounts separately to test the [25% closing assumption](UNIT_ECONOMICS.md).

## First instrumentation and a decision

Start with opt-in counts of first completions, high-saving offers, requests and operator-confirmed bookings. Track cohort day, an allowlisted first-touch channel and a random, expiring attribution token. Keep any company matching inside the private sales workflow. Send no descriptions, contacts, exact amounts, report links or IP addresses to analytics. Aggregate after the window closes and delete the token. Report consent coverage alongside results. The current demo lacks these events and booking confirmation.

If fewer than nine bookings come from 300 mature reports, pause expansion. That is below the model's 2.94% break-even rate. If offers are rare, target larger workloads. If offers are common but requests are scarce, test a private follow-up path that does not require publishing workload details first.
