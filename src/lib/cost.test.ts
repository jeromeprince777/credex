import { describe, expect, it } from "vitest";
import { calculate, compare, summarise, defaults, ratesFor } from "./cost";
import {
  models,
  providers,
  example,
  qualities,
  type Line,
  type Model,
} from "./catalogue";

const a: Model = {
  provider: "OpenAI",
  context: 1000000,
  tradeoff: "",
  id: "a",
  name: "A",
  input: 10,
  output: 20,
  tiers: [2],
};
const b: Model = {
  ...a,
  id: "b",
  name: "B",
  input: 4,
  output: 8,
  tiers: [1],
  batchFactor: 0.5,
  cache: { minimum: 1, read: 2, write: 4, retention: "30m" },
};
const line: Line = {
  ...example[0],
  model: "a",
  input: 1000,
  output: 500,
  requests: 1000,
  batch: 50,
  prefix: 100,
};
describe("monthly receipt", () => {
  it("reconciles the hand calculation", () => {
    const result = compare(line, [a, b]);
    const sum = summarise([result]);
    expect(result.meterline.eq(sum.meterline)).toBe(true);
    expect(
      [
        result.before,
        result.selected.standard,
        result.switching,
        result.batch,
        result.cache,
        result.routing,
        sum.after,
        sum.savings,
        sum.annual,
        sum.meterline,
        sum.withMeterline,
      ].map((d) => d.toString()),
    ).toEqual([
      "20",
      "8",
      "12",
      "2",
      "0.5",
      "0",
      "5.5",
      "14.5",
      "174",
      "1.1",
      "4.4",
    ]);
  });
  it("never caches batch requests", () => {
    const result = compare({ ...line, batch: 100 }, [a, b]);
    expect(result.cache.toNumber()).toBe(0);
    expect(result.selected.total.toNumber()).toBe(4);
  });
  it("keeps frontier quality and skips unsupported discounts", () => {
    const result = compare({ ...line, quality: qualities[2] }, [a, b]);
    expect(result.selected.model.id).toBe("a");
    expect(result.savings.toNumber()).toBe(0);
  });
  it("prefers staying on a tie", () => {
    expect(compare(line, [{ ...a, id: "0" }, a]).selected.model.id).toBe("a");
  });
  it("handles zero volume", () => {
    expect(calculate([{ ...example[0], requests: 0 }]).after.toNumber()).toBe(
      0,
    );
  });
  it("rejects invalid fields and unknown pairs", () => {
    for (const change of [
      { requests: Infinity },
      { input: 272001 },
      { output: -2 },
      { batch: 101 },
      { prefix: NaN },
      { provider: "Unknown" },
      { model: "test" },
    ]) {
      expect(() => calculate([{ ...example[0], ...change }])).toThrow();
    }
    expect(() => calculate(Array(13).fill(example[0]))).toThrow();
  });
  it("declines short or unprofitable cache writes", () => {
    for (const change of [{ prefix: 40 }, { requests: 1 }]) {
      expect(
        calculate([{ ...example[0], ...change }]).lines[0].cache.toNumber(),
      ).toBe(0);
    }
  });
  it("includes paid writes in the support example", () => {
    const sum = calculate(example, {
      ...defaults,
      switching: false,
      routing: false,
    });
    expect(sum.lines[0].cache.toNumber()).toBe(16.8);
    expect(sum.before.toNumber()).toBe(316);
    expect(sum.after.toNumber()).toBe(219.2);
    expect(sum.annual.toNumber()).toBe(1161.6);
  });
  it("preserves fractional cents", () => {
    expect(
      calculate([
        { ...example[1], requests: 1, input: 1, output: 0 },
      ]).after.toString(),
    ).toBe("5e-8");
  });
});

describe("multi-provider strategies", () => {
  it("covers the published catalogue without alias duplicates", () => {
    expect(new Set(models.map((m) => m.id)).size).toBe(models.length);
    expect(
      providers.map((p) => models.filter((m) => m.provider === p).length),
    ).toEqual([3, 4, 3, 3, 2, 4]);
    for (const model of models) expect(model.tiers).toHaveLength(6);
  });
  it("applies Haiku bands to the entire request", () => {
    const haiku = models.find((m) => m.id === "claude-haiku-5-5")!;
    expect(ratesFor(haiku, 100000, 0).input.toNumber()).toBe(0.1);
    const long = ratesFor(haiku, 100001, 0);
    expect(
      [long.input, long.output, long.cache!.write, long.cache!.read].map((x) =>
        x.toNumber(),
      ),
    ).toEqual([0.5, 2.5, 0.625, 0.05]);
  });
  it("weights DeepSeek peak rates for reads and ordinary input", () => {
    const flash = models.find((m) => m.id === "deepseek-flash")!;
    expect(ratesFor(flash, 1000, 20).input.toNumber()).toBe(0.18);
    expect(ratesFor(flash, 1000, 100).cache!.read.toNumber()).toBe(0.006);
    expect(() => calculate(example, { ...defaults, peak: 101 })).toThrow();
  });
  it("prices the hosted Flash checkpoint separately from native peak traffic", () => {
    const line = {
      ...example[0],
      provider: "Together",
      model: "deepseek-ai/DeepSeek-V4.1-Flash-1017",
      requests: 1000,
      input: 2000,
      output: 500,
      batch: 100,
      prefix: 100,
    };
    for (const peak of [0, 100]) {
      const r = calculate([line], { ...defaults, peak }).lines[0];
      expect(r.before.toNumber()).toBe(1.2);
      expect(
        r.candidates.find((p) => p.kind === "stay")?.total.toNumber(),
      ).toBe(1.2);
    }
    expect(() => calculate([{ ...line, provider: "DeepSeek" }])).toThrow();
  });
  it("filters context and validates real model pairs", () => {
    const big = { ...example[0], input: 131000 };
    expect(
      calculate([big]).lines[0].candidates.some(
        (p) => p.model.name === "Muse Glimmer 30B",
      ),
    ).toBe(false);
    expect(() =>
      calculate([
        { ...big, provider: "Together", model: "meta-models/Muse-Glimmer-30B" },
      ]),
    ).toThrow();
    expect(() => calculate([{ ...big, provider: "Mistral" }])).toThrow();
  });
  it("rounds Mistral cache reads down to whole blocks", () => {
    const trial = {
      ...example[0],
      provider: "Mistral",
      model: "mistral-large",
      input: 255,
    };
    const leg = calculate([trial], {
      ...defaults,
      switching: false,
      routing: false,
    }).lines[0].selected.legs[0];
    expect(leg.prefix).toBe(64);
    expect(leg.hits).toBe(20000);
  });
  it("separates full replacement and routing", () => {
    const route = compare({ ...line, easy: 50 }, [a, b], {
      ...defaults,
      switching: false,
    });
    expect(route.selected.kind).toBe("route");
    expect(route.selected.legs.map((x) => x.requests)).toEqual([500, 500]);
    expect(route.selected.legs.map((x) => x.batched)).toEqual([250, 0]);
    expect(
      [
        route.routing,
        route.switching,
        route.cache,
        route.batch,
        route.selected.total,
      ].map((d) => d.toNumber()),
    ).toEqual([6, 0, 0.25, 1, 12.75]);
    expect(compare({ ...line, easy: 50 }, [a, b]).routing.toNumber()).toBe(0);
  });
  it("blocks routing at frontier and below the task threshold", () => {
    expect(
      compare({ ...line, quality: qualities[2] }, [a, { ...b, tiers: [2] }])
        .route,
    ).toBeUndefined();
    expect(compare(line, [a, { ...b, tiers: [0] }]).route).toBeUndefined();
  });
  it("reconciles every model and odd split at extreme volumes", () => {
    for (const model of models)
      for (const requests of [0, 1, 7, 999999999, 1e9]) {
        const input = {
          ...example[0],
          requests,
          model: model.id,
          provider: model.provider,
          batch: 53,
          prefix: 90,
          easy: 33,
        };
        for (const switching of [true, false]) {
          const report = calculate([input, example[1]], {
            ...defaults,
            switching,
          });
          const first = report.lines[0];
          expect(first.selected.legs.reduce((s, l) => s + l.requests, 0)).toBe(
            requests,
          );
          for (const leg of first.selected.legs)
            expect(leg.batched + leg.hits + leg.writes).toBeLessThanOrEqual(
              leg.requests,
            );
          expect(
            report.contributions
              .reduce((s, l) => s.minus(l.value), report.before)
              .eq(report.after),
          ).toBe(true);
        }
      }
  });
  it("matches the cross-provider hand check", () => {
    const sum = calculate(example);
    expect(sum.lines.map((x) => x.selected.total.toNumber())).toEqual([
      21.6, 8,
    ]);
    expect(sum.savings.toNumber()).toBe(286.4);
    expect(sum.annual.toNumber()).toBe(3436.8);
  });
});
