import { describe, expect, it } from "vitest";
import { calculate, compare, summarise } from "./cost";
import { example, qualities, type Line, type Model } from "./catalogue";

const a: Model = { id: "a", name: "A", input: 10, output: 20, tiers: [2] };
const b: Model = {
  id: "b",
  name: "B",
  input: 4,
  output: 8,
  tiers: [1],
  batchFactor: 0.5,
  cache: { minimum: 1, read: 2, write: 4, minutes: 30 },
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
    const sum = calculate(example);
    expect(sum.lines[0].cache.toNumber()).toBe(16.8);
    expect(sum.before.toNumber()).toBe(316);
    expect(sum.after.toNumber()).toBe(147.2);
    expect(sum.annual.toNumber()).toBe(2025.6);
  });
  it("preserves fractional cents", () => {
    expect(
      calculate([
        { ...example[1], requests: 1, input: 1, output: 0 },
      ]).after.toString(),
    ).toBe("5e-8");
  });
});
