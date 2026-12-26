import { useState } from "react";
import Share from "./share";
import { explain, offer, usd } from "../lib/sharing";
import {
  ChevronDown,
  ArrowDownRight,
  Calculator,
  ArrowUpRight,
  FlaskConical,
  Printer,
  IndianRupee,
} from "lucide-react";
import type Decimal from "decimal.js";
import { checked, sources, tasks, type Line } from "../lib/catalogue";
import { calculate, defaults, levers, type Traffic } from "../lib/cost";

const checks: Record<Line["task"], string> = {
  Chat: "Compare the same conversations for invented facts, missed instructions and generic replies.",
  "Classification / extraction":
    "Validate JSON against your schema. Check for missing fields and facts absent from the source.",
  Summarisation:
    "Check names, dates and action items against the original document.",
  "Code generation":
    "Run the same unit tests and inspect edge cases in both outputs.",
  "RAG / Q&A":
    "Verify each citation and try a question the sources cannot answer.",
  "Agentic / multi-step":
    "Replay tool calls in a sandbox and check arguments, permissions and stop conditions.",
};

// Format only after conversion so fractional cents are not lost.
function rupees(amount: Decimal, rate: string) {
  const converted = amount.mul(rate);
  if (converted.gt(0) && converted.lt("0.01")) return "<₹0.01";
  const [whole, fraction] = converted.toFixed(2).split(".");
  return "₹" + BigInt(whole).toLocaleString("en-IN") + "." + fraction;
}

function ReceiptTools({ bill }: Pick<Props, "bill">) {
  const [open, setOpen] = useState(false);
  const [rate, setRate] = useState("");
  const valid = /^\d{1,5}(?:\.\d{1,6})?$/.test(rate) && Number(rate) > 0;
  return (
    <>
      <div className="receiptTools">
        <button
          type="button"
          aria-expanded={open}
          aria-controls="inr"
          onClick={() => setOpen(!open)}
        >
          <IndianRupee size={15} aria-hidden="true" />
          {open ? "Hide INR" : "View in INR"}
        </button>
        <button type="button" onClick={() => window.print()}>
          <Printer size={16} aria-hidden="true" />
          Print / Save PDF
        </button>
      </div>
      <div id="inr" hidden={!open}>
        <label>
          Rupees per US dollar
          <input
            type="text"
            inputMode="decimal"
            maxLength={12}
            value={rate}
            placeholder="Enter your rate"
            aria-invalid={!!rate && !valid}
            aria-describedby="rateHelp"
            onChange={(e) => setRate(e.target.value.trim())}
          />
        </label>
        <small id="rateHelp">
          {rate && !valid
            ? "Enter a positive rate with up to five digits and six decimal places."
            : "Use the rate on your bill. Shared links stay in USD."}
        </small>
        {valid && (
          <div className="converted" aria-live="polite">
            <small>Your rate · ₹{rate} per $1</small>
            <div className="row">
              Current / month<b>{rupees(bill.before, rate)}</b>
            </div>
            <div className="row">
              Optimised / month<b>{rupees(bill.after, rate)}</b>
            </div>
            <div className="row">
              Saved / month<b>{rupees(bill.savings, rate)}</b>
            </div>
            <div className="row">
              Saved / year<b>{rupees(bill.annual, rate)}</b>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

function Rates({ leg, line }: { leg: Traffic; line: Line }) {
  const { model, rates, batched, requests, hits, writes, prefix } = leg;
  const c = rates.cache;
  return (
    <div className="leg">
      <strong>
        {model.provider} · {model.name}
      </strong>
      <p>
        {requests.toLocaleString("en-US")} × ({line.input} × $
        {rates.input.toString()} + {line.output} × ${rates.output.toString()}) /
        1M = {usd(leg.standard)}.
      </p>
      {batched > 0 ? (
        <p>
          {batched.toLocaleString("en-US")} requests ×{" "}
          {Math.round((1 - model.batchFactor!) * 100)}% off both rates saves{" "}
          {usd(leg.batch)}. Allow 24 hours.
        </p>
      ) : (
        <p>
          {model.batchFactor
            ? "No whole requests selected for batch."
            : "No verified batch saving for this model."}
        </p>
      )}
      {hits > 0 && c ? (
        <p>
          {prefix} identical starting tokens × ({writes} cold at $
          {c.write.toString()} + {hits} reads at ${c.read.toString()}) / 1M
          replaces ordinary prefix charges. Saves {usd(leg.cache)}. Assumes{" "}
          {c.retention}.
        </p>
      ) : (
        <p>
          {c
            ? "Cache needs " +
              c.minimum.toLocaleString("en-US") +
              " identical tokens and enough synchronous reuse. No saving applied."
            : "Cache conditions unverified for this model. No saving applied."}
        </p>
      )}
      <strong>Subtotal {usd(leg.total)}</strong>
    </div>
  );
}
function References({ provider }: { provider: Line["provider"] }) {
  return (
    <div className="references">
      {provider} ·{" "}
      {Object.entries(sources[provider]).map(([key, url]) => (
        <a key={key} href={url} target="_blank" rel="noreferrer">
          {key}
          <ArrowUpRight size={13} />
        </a>
      ))}
    </div>
  );
}

type Props = {
  bill: ReturnType<typeof calculate>;
  lines: Line[];
  titles: string[];
  options: typeof defaults;
  setOptions: (value: typeof defaults) => void;
};
export default function Receipt({
  bill,
  lines,
  titles,
  options,
  setOptions,
}: Props) {
  const [showMath, setShowMath] = useState(false);
  const percent = bill.before.isZero()
    ? 0
    : bill.savings.div(bill.before).mul(100).toFixed(1);
  return (
    <>
      <div className="row ticket">
        <h2>Monthly receipt</h2>
        <span>USD</span>
      </div>
      <div className="items">
        {bill.lines.map((row, i) => (
          <div className="entry" key={i}>
            <div className="row">
              <strong>{titles[i]}</strong>
              <span className="dots" />
              <span className="money">{usd(row.before)}</span>
            </div>
            <small>
              {row.current.name} · {lines[i].requests.toLocaleString("en-US")}{" "}
              requests
            </small>
          </div>
        ))}
      </div>
      <div className="totals">
        <div className="row">
          Current spend<strong>{usd(bill.before)}</strong>
        </div>
        <div className="row">
          Optimised spend<strong>{usd(bill.after)}</strong>
        </div>
      </div>
      <div className="highlight" aria-live="polite">
        <div className="caption">Estimated savings</div>
        <div className="saving">
          <strong>{usd(bill.savings)}</strong>
          <span>/ month</span>
          {bill.savings.gt(0) && (
            <b>
              <ArrowDownRight size={16} />
              {percent}%
            </b>
          )}
        </div>
        <div className="annual">{usd(bill.annual)} per year</div>
      </div>
      <ReceiptTools bill={bill} />
      <div className="changes">
        <h3>Where you save</h3>
        {bill.lines.map((r, i) => (
          <div className="choice" key={i}>
            <div className="row">
              <strong>{titles[i]}</strong>
              <b>{usd(r.savings)}</b>
            </div>
            {!r.feasible ? (
              <small>
                Baseline shown.{" "}
                {r.candidates[0]
                  ? "Best qualifying model costs " +
                    usd(r.candidates[0].total) +
                    " with switching enabled."
                  : "No eligible model fits."}
              </small>
            ) : (
              <small>
                {r.selected.kind === "route"
                  ? "Route " +
                    r.selected.legs[0].requests.toLocaleString("en-US") +
                    " to "
                  : r.selected.kind === "switch"
                    ? "Switch to "
                    : "Keep "}
                {r.selected.model.name}
                {r.batch.gt(0) ? " + batch" : ""}
                {r.cache.gt(0) ? " + cache" : ""} · {usd(r.selected.total)}/mo
                <br />
                {explain(r)}
              </small>
            )}
          </div>
        ))}
        {bill.savings.isZero() && (
          <p>No cheaper plan found under these assumptions.</p>
        )}
        <small className="assumption">
          Assumes the same token counts. Test quality before switching.
        </small>
        <div className="bars" role="group" aria-label="Savings by change">
          {bill.contributions.map(({ key, value }) => (
            <div key={key}>
              <span>{key}</span>
              <div className="track" aria-hidden="true">
                <div
                  style={{
                    width: bill.savings.gt(0)
                      ? value.div(bill.savings).mul(100).toNumber() + "%"
                      : "0%",
                  }}
                />
              </div>
              <b>{usd(value)}</b>
            </div>
          ))}
        </div>
      </div>
      <details onToggle={(e) => setShowMath(e.currentTarget.open)}>
        <summary>
          <Calculator size={17} />
          Show the math
          <ChevronDown size={16} />
        </summary>
        {showMath && (
          <div className="math">
            <p>
              USD per million text tokens. Assume equal usage across models,
              including reasoning in output, and no existing discounts. Actual
              token counts and quality can vary.
            </p>
            <div className="toggles">
              {levers.map((k) => (
                <label key={k}>
                  <input
                    type="checkbox"
                    checked={options[k]}
                    onChange={(e) =>
                      setOptions({ ...options, [k]: e.target.checked })
                    }
                  />
                  {k}
                </label>
              ))}
            </div>
            <p>
              Compare a full switch with a partial route. Price the winning
              traffic first, batch whole requests next, then allow up to one
              cache read per pair of synchronous requests.
            </p>
            <label>
              <span className="row">
                DeepSeek peak traffic <b>{options.peak}%</b>
              </span>
              <input
                type="range"
                min="0"
                max="100"
                value={options.peak}
                onChange={(e) =>
                  setOptions({ ...options, peak: Number(e.target.value) })
                }
              />
            </label>
            <small>
              Only direct DeepSeek rates double. Weekdays 01–04 and 06–10 UTC,
              excluding Chinese public holidays. Default assumes roughly uniform
              traffic.
            </small>
            {bill.lines.map((r, i) => {
              const l = lines[i],
                base = r.baseline;
              const providers = new Set([
                r.current.provider,
                ...r.selected.legs.map((g) => g.model.provider),
                ...r.candidates.slice(0, 3).map((p) => p.model.provider),
                ...(r.route ? [r.route.model.provider] : []),
              ]);
              return (
                <section key={i}>
                  <h3>
                    {titles[i]} · {usd(r.savings)} saved
                  </h3>
                  <p>
                    {r.current.name} at standard rates costs{" "}
                    {l.requests.toLocaleString("en-US")} × ({l.input} × $
                    {base.rates.input.toString()} + {l.output} × $
                    {base.rates.output.toString()}) / 1M = {usd(r.before)}.
                  </p>
                  <p>
                    {r.feasible
                      ? "Lowest cost under enabled changes. "
                      : "Quality or budget conflict. Keeping baseline. "}
                    {r.selected.model.tradeoff}
                  </p>
                  {r.selected.legs.map((leg) => (
                    <Rates leg={leg} line={l} key={leg.model.id} />
                  ))}
                  <p>
                    <strong>After changes · {usd(r.selected.total)}/mo</strong>
                    <br />A hypothetical 20% Meterline discount on this line
                    would save another {usd(r.meterline)}.
                  </p>
                  {r.route ? (
                    <p>
                      Routing trial at {l.easy}% to {r.route.model.name}, rest
                      on {r.current.name} · {usd(r.route.total)}/mo.{" "}
                      {r.selected.kind === "route"
                        ? "Selected."
                        : "Excluded from the total."}
                    </p>
                  ) : (
                    <p>
                      No eligible split. Routing requires non-frontier quality,
                      easy requests, a qualifying original and a cheaper
                      qualifying model.
                    </p>
                  )}
                  <h3>Best full-volume options</h3>
                  {r.candidates.length > 0 && (
                    <p className="qualityCheck">
                      <strong>Before switching · {l.task}</strong>
                      <br />
                      {checks[l.task]} Time both models on the same inputs.
                    </p>
                  )}
                  {r.candidates.slice(0, 3).map((c) => (
                    <div className="candidate" key={c.model.id}>
                      <div className="row">
                        {c.model.name}
                        <b>{usd(c.total)}</b>
                      </div>
                      <small>
                        {
                          ["Basic", "Standard", "Frontier"][
                            c.model.tiers[tasks.indexOf(l.task)]
                          ]
                        }{" "}
                        for {l.task.toLowerCase()} · {c.model.tradeoff}
                      </small>
                    </div>
                  ))}
                  {r.candidates.length < 3 && (
                    <p>
                      Fewer than three models meet task, quality and context
                      limits.
                    </p>
                  )}
                  <p>Sources checked {checked}</p>
                  {[...providers].map((provider) => (
                    <References provider={provider} key={provider} />
                  ))}
                </section>
              );
            })}
            <p>
              <strong>Meterline scenario</strong> · A hypothetical 20% off all
              remaining charges saves another {usd(bill.meterline)}, leaving{" "}
              {usd(bill.withMeterline)} / month. Excluded from savings above.
            </p>
            <p>
              <FlaskConical size={15} /> Test changes on 50 labelled cases and
              check errors and latency before rollout.
            </p>
          </div>
        )}
      </details>
      <Share
        key={JSON.stringify([lines, options])}
        lines={lines}
        options={options}
        intent={offer(bill.savings)}
      />
      <div className="paperEnd">
        <span className="barcode" />
        <span>ESTIMATE ONLY</span>
      </div>
      <p className="printNote">
        Standard USD rates checked {checked}. Assumes unchanged token counts.
        Estimated savings exclude the hypothetical Meterline discount.
      </p>
    </>
  );
}
