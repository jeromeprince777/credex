# Meterline unit economics

All figures are USD planning assumptions for fictional Meterline. No traffic, conversion, contract or margin data has been observed. The [example receipt](ARCHITECTURE.md#independent-example-calculation) leaves only $29.60 of monthly usage. That workload is too small for the proposed annual contract.

| Base case | Estimate |
| --- | ---: |
| Annual contract revenue | $12,000 |
| Gross profit per month | $150 |
| Blended customer acquisition cost | $1,124 |
| Payback period | 7.5 months |
| Active customers needed for $1M in recurring annual revenue | 84 |

## Customer fit

Consider a different team spending $2,500 a month. Suppose engineering changes save $1,250 monthly and the remaining $1,250 is stable and eligible. At the [assumed 20% discount](PRICING_SOURCES.md), the customer commits to $1,000 monthly for a year. The extra buyer benefit is $250 monthly at full usage. If usage drops below $1,000 at list prices, the commitment could cost more than buying on demand.

Assume Meterline resells capacity as principal and earns the entire $12,000 recurring contract as revenue. At $850 monthly for upstream capacity, support and gateway operations, gross margin is 15%. One year contributes $1,800 gross profit. If Meterline earns only a commission, the revenue target must use that smaller fee. Nothing here assumes renewals to justify acquisition.

## Acquisition cost by channel

Use the [30-day launch plan](GTM.md). Assume $40 per team hour, $0.05 per first report for infrastructure and one extra hour per qualified booking for sales, including follow-up. The model assumes each channel converts identically until measured. Per 100 first reports, 20 exceed $1,000 savings, ten request contact, five book and 25% of bookings convert. That gives 1.25 expected paid accounts.

| Channel | Reports | Acquisition cost including sales | Expected wins | CAC |
| --- | ---: | --- | ---: | ---: |
| Show HN | 40 | 8 × $40 + $2 + 2 × $40 = $402 | 0.50 | $804 |
| Developer communities | 30 | 12 × $40 + $1.50 + 1.5 × $40 = $541.50 | 0.375 | $1,444 |
| Meterline gateway | 30 | 10 × $40 + $1.50 + 1.5 × $40 = $461.50 | 0.375 | $1,231 |
| Blended | 100 | $1,405 | 1.25 | $1,124 |

Payback takes $1,124 ÷ $150 = 7.5 months. First-year contribution after acquisition is $676 per customer before fixed engineering costs. At 10% gross margin, only $76 remains. Community acquisition then loses $244 per customer.

## Break-even conversion rates

Before sales time, each report costs ($1,200 + $5) ÷ 100 = $12.05. At a 25% close rate each booking yields $450 expected gross profit less $40 of sales time. Break-even requires $12.05 ÷ $410 = 2.94% of reports to book. Holding bookings at 5%, the close rate must exceed $14.05 ÷ (0.05 × $1,800) = 15.61%.

## What would $1M ARR take in 18 months?

Round $1,000,000 ÷ $12,000 up to 84 active customers. Assume a one-month sales lag, no expansion, no mid-contract cancellations and 12% annual churn at renewal. Month one produces 100 reports. Assume 440 reports each month from month two through seventeen at the same conversion. Month eighteen leads close too late.

At 5% booking and 25% close rates, the forecast is 1.25 paying accounts in month two and 5.5 new accounts a month thereafter. Only customers starting in months two through six face renewal by month eighteen. Expected active accounts equal 1.25 × 0.88 + 5.5 × (16 − 4 × 0.12) = 86.46, or $1,037,520 ARR.

**Sensitivity.** At a 15% close rate, projected ARR falls to $622,512. Sustaining 4.4 times launch volume would take 132 distribution hours plus 22 sales hours monthly at unchanged productivity. A single launch post cannot repeat that result. Prove recurring gateway referrals before staffing for it.
