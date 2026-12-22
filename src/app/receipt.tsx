import type Decimal from "decimal.js";
import {
  ChevronDown,
  ArrowDownRight,
  Calculator,
  ArrowUpRight,
  FlaskConical,
} from "lucide-react";
import { checked, sources, tasks, type Line } from "../lib/catalogue";
import { calculate, defaults } from "../lib/cost";

function usd(value: Decimal) {
  if (value.gt(0) && value.lt(0.01)) return "<$0.01";
  return "$" + value.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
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
      <div className="changes">
        <h3>Where you save</h3>
        {bill.lines.map((row, i) => (
          <div key={i}>
            {!row.feasible && (
              <p>
                {titles[i]} at this quality costs more or requires enabling
                switching. Showing baseline.{" "}
                {row.candidates[0] && (
                  <>
                    The lowest qualifying cost is {usd(row.candidates[0].total)}
                    .
                  </>
                )}
              </p>
            )}
            {!row.switching.isZero() && (
              <div className="row">
                <span>
                  {titles[i]} → {row.selected.model.name}
                </span>
                <b>{usd(row.switching)}</b>
              </div>
            )}
            {row.batch.gt(0) && (
              <div className="row">
                <span>Batch {titles[i].toLowerCase()}</span>
                <b>{usd(row.batch)}</b>
              </div>
            )}
            {row.cache.gt(0) && (
              <div className="row">
                <span>Cache {titles[i].toLowerCase()} prefix</span>
                <b>{usd(row.cache)}</b>
              </div>
            )}
          </div>
        ))}
        {bill.savings.isZero() && (
          <p>No cheaper plan found under these assumptions.</p>
        )}
      </div>
      <details>
        <summary>
          <Calculator size={17} />
          Show the math
          <ChevronDown size={16} />
        </summary>
        <div className="math">
          <p>
            Standard text rates in USD per million tokens. Count reasoning in
            output. Assume equal usage across models and no existing discounts.
          </p>
          <div className="toggles">
            {(["switching", "batch", "cache"] as const).map((k) => (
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
          {bill.lines.map(
            (
              { current, before, selected: s, savings, candidates, feasible },
              i,
            ) => {
              const l = lines[i],
                m = s.model;
              return (
                <section key={i}>
                  <strong>
                    {titles[i]} · {usd(savings)} saved
                  </strong>
                  <p>
                    {current.name} costs {l.requests} × ({l.input} × $
                    {current.input} + {l.output} × ${current.output}) / 1M ={" "}
                    {usd(before)}.
                  </p>
                  {feasible && (
                    <p>
                      {m.name} has the lowest eligible estimate. Same volume ×
                      (${m.input} input and ${m.output} output per 1M) costs{" "}
                      {usd(s.standard)} before discounts.
                    </p>
                  )}
                  <p>
                    {s.batched} requests × 50% off the selected rate saves{" "}
                    {usd(s.batch)}. Only traffic that can wait 24h qualifies.
                  </p>
                  {s.hits > 0 && m.cache ? (
                    <p>
                      {s.prefix} identical starting tokens × ({s.writes} writes
                      at ${m.cache.write} + {s.hits} reads at ${m.cache.read}) /
                      1M replaces ordinary prefix costs. Assume a warm read for
                      every pair within {m.cache.minutes} minutes on synchronous
                      traffic only. Actual reuse may vary.
                    </p>
                  ) : (
                    <p>
                      No cache saving. Caching needs 1,024 identical initial
                      tokens, enabled caching and enough synchronous reuse to
                      cover writes.
                    </p>
                  )}
                  <p>Result {usd(s.total)} / month. Routing is excluded.</p>
                  {candidates.map((c) => (
                    <div className="row" key={c.model.id}>
                      {c.model.name} ·{" "}
                      {
                        ["Basic", "Standard", "Frontier"][
                          c.model.tiers[tasks.indexOf(l.task)]
                        ]
                      }
                      <b>{usd(c.total)}</b>
                    </div>
                  ))}
                  {candidates.length < 3 && (
                    <p>
                      Other models are excluded by quality, task or the
                      switching setting.
                    </p>
                  )}
                </section>
              );
            },
          )}
          <p>
            <strong>Meterline scenario</strong> · A hypothetical 20% off all
            remaining charges saves another {usd(bill.meterline)}, leaving{" "}
            {usd(bill.withMeterline)} / month. Excluded from savings above.
          </p>
          <p>
            <FlaskConical size={15} /> Test changes on 50 labelled cases and
            check errors and latency before rollout.
          </p>
          <p>OpenAI sources checked {checked}</p>
          {Object.entries(sources).map(([key, url]) => (
            <a key={key} href={url} target="_blank" rel="noreferrer">
              {key}
              <ArrowUpRight size={13} />
            </a>
          ))}
        </div>
      </details>
      <div className="paperEnd">
        <span className="barcode" />
        <span>ESTIMATE ONLY</span>
      </div>
    </>
  );
}
