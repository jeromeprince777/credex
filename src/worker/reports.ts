import { checked, sources, splits, tasks, version } from "../lib/catalogue";
import { calculate } from "../lib/cost";
import { explain, reportInput, offer, usd } from "../lib/sharing";
import type { Database } from "./ledger";

// Persist the public projection only. Never spread a request into a snapshot.
export function snapshot(raw: unknown) {
  const { lines, options } = reportInput.parse(raw);
  const bill = calculate(lines, options);
  return {
    schema: 1,
    catalogue: version,
    checked,
    options,
    offer: offer(bill.savings),
    assumptions:
      "Standard USD text rates per million tokens, unchanged usage and no existing discounts. Batch first, then up to one cache read per synchronous pair. Routing is an alternative to switching. Quality tiers are estimates. Test 50 labelled examples before switching.",
    before: usd(bill.before),
    after: usd(bill.after),
    monthly: usd(bill.savings),
    annual: usd(bill.annual),
    meterline: usd(bill.meterline),
    withMeterline: usd(bill.withMeterline),
    changes: bill.contributions.map((c) => ({
      key: c.key,
      value: usd(c.value),
      percent: bill.savings.gt(0)
        ? c.value.div(bill.savings).times(100).toNumber()
        : 0,
    })),
    rows: bill.lines.map((r, i) => {
      const l = lines[i];
      return {
        line: l,
        model: r.current.name,
        pricing: sources[r.current.provider].pricing,
        inputRate: r.baseline.rates.input.toString(),
        outputRate: r.baseline.rates.output.toString(),
        before: usd(r.before),
        after: usd(r.selected.total),
        savings: usd(r.savings),
        strategy: r.selected.kind,
        reason: explain(r),
        routingNote: splits[tasks.indexOf(l.task)].why,
        meterline: usd(r.meterline),
        feasible: r.feasible,
        tradeoff: r.selected.model.tradeoff,
        legs: r.selected.legs.map((t) => ({
          model: t.model.name,
          provider: t.model.provider,
          pricing: sources[t.model.provider].pricing,
          requests: t.requests,
          standard: usd(t.standard),
          input: t.rates.input.toString(),
          output: t.rates.output.toString(),
          batched: t.batched,
          batch: usd(t.batch),
          hits: t.hits,
          writes: t.writes,
          prefix: t.prefix,
          cache: usd(t.cache),
          total: usd(t.total),
          read: t.rates.cache?.read.toString(),
          write: t.rates.cache?.write.toString(),
        })),
        alternatives: r.candidates.slice(0, 3).map((p) => ({
          model: p.model.name,
          tier: ["Basic", "Standard", "Frontier"][
            p.model.tiers[tasks.indexOf(l.task)]
          ],
          price: usd(p.total),
          tradeoff: p.model.tradeoff,
        })),
      };
    }),
  };
}
export type Snapshot = ReturnType<typeof snapshot>;
export async function storeReport(db: Database, raw: unknown, now: number) {
  const report = snapshot(raw);
  const id = crypto.randomUUID();
  await db
    .prepare("INSERT INTO reports(id,created,snapshot) VALUES(?,?,?)")
    .bind(id, now, JSON.stringify(report))
    .run();
  return { id, report };
}
export async function loadReport(db: Database, id: string) {
  const row = (await db
    .prepare("SELECT snapshot FROM reports WHERE id=?")
    .bind(id)
    .first()) as { snapshot: string } | null;
  return row ? (JSON.parse(row.snapshot) as Snapshot) : null;
}

export async function takeSlot(
  db: Database,
  bucket: string,
  client: string,
  limit: number,
  now: number,
  windowMs = 600000,
) {
  const start = Math.floor(now / windowMs) * windowMs;
  await db
    .prepare("DELETE FROM request_limits WHERE window<?")
    .bind(now - 86400000)
    .run();
  return !!(await db
    .prepare(
      `INSERT INTO request_limits(bucket,client,window,uses) VALUES(?,?,?,1)
 ON CONFLICT(bucket,client,window) DO UPDATE SET uses=uses+1 WHERE uses<? RETURNING uses`,
    )
    .bind(bucket, client, start, limit)
    .first());
}
