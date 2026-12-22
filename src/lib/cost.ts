import Decimal from "decimal.js";
import {
  models,
  qualities,
  tasks,
  workloadSchema,
  type Line,
  type Model,
} from "./catalogue";

const Amount = Decimal.clone({ precision: 40 });
const zero = new Amount(0);
export const defaults = { switching: true, batch: true, cache: true };
type Options = typeof defaults;

// Each synchronous pair models one cold write followed by one warm read.
// Never allocate the odd request a hit. A cold write replaces ordinary input.
function price(line: Line, model: Model, options: Options) {
  const perRequest = new Amount(model.input)
    .mul(line.input)
    .plus(new Amount(model.output).mul(line.output))
    .div(1e6);
  const standard = perRequest.mul(line.requests);
  const batched =
    options.batch && model.batchFactor !== undefined
      ? Math.floor((line.requests * line.batch) / 100)
      : 0;
  const batch = perRequest
    .mul(batched)
    .mul(new Amount(1).minus(model.batchFactor ?? 1));
  const synchronous = line.requests - batched;
  const prefix = Math.floor((line.input * line.prefix) / 100);
  const rates = model.cache;
  const eligible = options.cache && rates && prefix >= rates.minimum;
  const hits = eligible ? Math.floor(synchronous / 2) : 0;
  const writes = eligible ? synchronous - hits : 0;
  const cache =
    rates && eligible
      ? new Amount(model.input)
          .mul(synchronous)
          .minus(new Amount(rates.read).mul(hits))
          .minus(new Amount(rates.write).mul(writes))
          .mul(prefix)
          .div(1e6)
      : zero;
  const useCache = cache.gt(0);
  const total = standard.minus(batch).minus(useCache ? cache : 0);
  return {
    model,
    standard,
    total,
    batched,
    batch,
    prefix,
    hits: useCache ? hits : 0,
    writes: useCache ? writes : 0,
    cache: useCache ? cache : zero,
  };
}

// The current setup remains a baseline even if it misses the requested quality.
export function compare(line: Line, catalogue: Model[], options = defaults) {
  const current = catalogue.find((m) => m.id === line.model);
  if (!current) throw new Error("Unknown model");
  const baseline = price(line, current, options);
  const task = tasks.indexOf(line.task);
  const required = qualities.indexOf(line.quality);
  const candidates = catalogue
    .filter(
      (m) =>
        m.tiers[task] >= required && (options.switching || m.id === current.id),
    )
    .map((m) => price(line, m, options))
    .sort(
      (a, b) =>
        a.total.cmp(b.total) ||
        Number(b.model === current) - Number(a.model === current) ||
        a.model.id.localeCompare(b.model.id),
    );
  const best = candidates[0];
  const plan = best && best.total.lte(baseline.standard) ? best : null;
  const selected =
    plan ?? price(line, current, { ...options, batch: false, cache: false });
  const switching = baseline.standard.minus(selected.standard);
  const savings = baseline.standard.minus(selected.total);
  return {
    current,
    before: baseline.standard,
    selected,
    candidates,
    feasible: !!plan,
    switching,
    batch: selected.batch,
    cache: selected.cache,
    routing: zero,
    savings,
  };
}

export function summarise(lines: ReturnType<typeof compare>[]) {
  const before = lines.reduce((s, l) => s.plus(l.before), zero);
  const after = lines.reduce((s, l) => s.plus(l.selected.total), zero);
  const savings = before.minus(after);
  const meterline = after.mul("0.2");
  return {
    lines,
    before,
    after,
    savings,
    annual: savings.mul(12),
    meterline,
    withMeterline: after.minus(meterline),
  };
}

export function calculate(input: unknown, options = defaults) {
  return summarise(
    workloadSchema.parse(input).map((line) => compare(line, models, options)),
  );
}
