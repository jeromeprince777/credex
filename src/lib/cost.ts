import Decimal from "decimal.js";
import { z } from "zod";
import {
  models,
  qualities,
  tasks,
  workloadSchema,
  fits,
  type Line,
  type Model,
} from "./catalogue";

const Amount = Decimal.clone({ precision: 40 });
const zero = new Amount(0);
const commitment = (remaining: Decimal) => remaining.mul("0.2");
export const optionsSchema = z.strictObject({
  switching: z.boolean(),
  routing: z.boolean(),
  batch: z.boolean(),
  cache: z.boolean(),
  peak: z.int().min(0).max(100),
});
type Options = z.infer<typeof optionsSchema>;
export const defaults: Options = {
  switching: true,
  routing: true,
  batch: true,
  cache: true,
  peak: 20,
};
export const levers = ["switching", "routing", "batch", "cache"] as const;
const share = (count: number, percentage: number) =>
  Math.floor((count * percentage) / 100);

// Resolve request-level bands before applying the peak/off-peak mix.
export function ratesFor(model: Model, input: number, peak: number) {
  const rates = model.long && input > model.long.above ? model.long : model;
  const factor =
    model.peakFactor && peak
      ? new Amount(model.peakFactor).minus(1).mul(peak).div(100).plus(1)
      : null;
  const rate = (value: number) =>
    factor ? factor.mul(value) : new Amount(value);
  return {
    input: rate(rates.input),
    output: rate(rates.output),
    cache: rates.cache && {
      ...rates.cache,
      read: rate(rates.cache.read),
      write: rate(rates.cache.write),
    },
  };
}

// The request shape stays fixed across all splits of one workload.
function quote(line: Line, model: Model, peak: number) {
  const rates = ratesFor(model, line.input, peak);
  const perRequest = rates.input
    .mul(line.input)
    .plus(rates.output.mul(line.output))
    .div(1e6);
  return { model, rates, perRequest };
}
function price(
  line: Line,
  unit: ReturnType<typeof quote>,
  requests: number,
  options: Options,
) {
  const { model, rates, perRequest } = unit;
  const standard = perRequest.mul(requests);
  const batched =
    options.batch && model.batchFactor !== undefined
      ? share(requests, line.batch)
      : 0;
  const batch =
    batched > 0
      ? perRequest.mul(batched).mul(new Amount(1).minus(model.batchFactor ?? 1))
      : zero;
  const sync = requests - batched;
  const c = rates.cache;
  const block = c?.block ?? 1;
  const prefix = Math.floor(share(line.input, line.prefix) / block) * block;
  // At most one warm read per pair, after any provider-specific cold start.
  const possible =
    options.cache && c && prefix >= c.minimum
      ? Math.max(0, Math.min(Math.floor(sync / 2), sync - (c.warmup ?? 1)))
      : 0;
  const cold = sync - possible;
  const benefit =
    c && possible > 0
      ? rates.input
          .mul(sync)
          .minus(c.read.mul(possible))
          .minus(c.write.mul(cold))
          .mul(prefix)
          .div(1e6)
      : zero;
  const cache = benefit.gt(0) ? benefit : zero;
  return {
    model,
    rates,
    requests,
    standard,
    batched,
    batch,
    prefix,
    hits: cache.gt(0) ? possible : 0,
    writes: cache.gt(0) ? cold : 0,
    cache,
    total:
      batched || cache.gt(0) ? standard.minus(batch).minus(cache) : standard,
  };
}
export type Traffic = ReturnType<typeof price>;
function plan(
  kind: "stay" | "switch" | "route",
  primary: Traffic,
  retained?: Traffic,
) {
  const legs = retained ? [primary, retained] : [primary];
  const add = (key: "standard" | "batch" | "cache" | "total") =>
    primary[key].plus(retained?.[key] ?? 0);
  return {
    kind,
    model: primary.model,
    legs,
    standard: add("standard"),
    batch: add("batch"),
    cache: add("cache"),
    total: add("total"),
  };
}
type Plan = ReturnType<typeof plan>;
function order(a: Plan, b: Plan) {
  const preference = { stay: 0, switch: 1, route: 2 };
  return (
    a.total.cmp(b.total) ||
    preference[a.kind] - preference[b.kind] ||
    (a.model.id === b.model.id ? 0 : a.model.id < b.model.id ? -1 : 1)
  );
}

export function compare(line: Line, catalogue: Model[], options = defaults) {
  const current = catalogue.find(
    (m) => m.id === line.model && m.provider === line.provider,
  );
  if (!current || !fits(current, line.input, line.output))
    throw new Error("Invalid baseline");
  const original = quote(line, current, options.peak);
  const baseline = price(line, original, line.requests, {
    ...options,
    batch: false,
    cache: false,
  });
  const task = tasks.indexOf(line.task),
    required = qualities.indexOf(line.quality);
  const eligible = catalogue.filter(
    (m) => m.tiers[task] >= required && fits(m, line.input, line.output),
  );
  const quotes = eligible.map((m) =>
    m === current ? original : quote(line, m, options.peak),
  );
  const candidates = quotes
    .map((unit) =>
      plan(
        unit === original ? "stay" : "switch",
        price(line, unit, line.requests, options),
      ),
    )
    .sort(order);

  // Each alternative owns all requests. Reprice both legs independently so
  // neither cache warmup nor a provider's batch discount crosses a route.
  const easy = share(line.requests, line.easy);
  const routes: Plan[] = [];
  if (easy > 0 && required < 2 && eligible.includes(current)) {
    const retained = price(line, original, line.requests - easy, options);
    for (const unit of quotes) {
      if (unit.perRequest.gte(original.perRequest)) continue;
      routes.push(plan("route", price(line, unit, easy, options), retained));
    }
  }
  routes.sort(order);
  const choices = candidates.filter(
    (p) => p.kind === "stay" || options.switching,
  );
  if (options.routing && routes.length) choices.push(routes[0]);
  const best = choices.sort(order)[0];
  const feasible = !!best && best.total.lte(baseline.standard);
  const selected = feasible ? best : plan("stay", baseline);
  const change = baseline.standard.minus(selected.standard);
  return {
    current,
    before: baseline.standard,
    baseline,
    selected,
    feasible,
    candidates,
    route: routes[0],
    switching: selected.kind === "switch" ? change : zero,
    routing: selected.kind === "route" ? change : zero,
    batch: selected.batch,
    cache: selected.cache,
    savings: baseline.standard.minus(selected.total),
    meterline: commitment(selected.total),
  };
}

export function summarise(lines: ReturnType<typeof compare>[]) {
  const before = lines.reduce((s, l) => s.plus(l.before), zero);
  const after = lines.reduce((s, l) => s.plus(l.selected.total), zero);
  const savings = before.minus(after);
  const contributions = levers.map((key) => ({
    key,
    value: lines.reduce((s, l) => s.plus(l[key]), zero),
  }));
  const meterline = commitment(after);
  return {
    lines,
    before,
    after,
    savings,
    contributions,
    annual: savings.mul(12),
    meterline,
    withMeterline: after.minus(meterline),
  };
}

export function calculate(input: unknown, settings: unknown = defaults) {
  const options = optionsSchema.parse(settings);
  return summarise(
    workloadSchema.parse(input).map((line) => compare(line, models, options)),
  );
}
