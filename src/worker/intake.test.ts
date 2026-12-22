import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { expect, it, vi } from "vitest";
import { exampleText, validateExtraction } from "../lib/intake";
import { BUDGET, DAY, HOLD, reserve, settle, type Database } from "./ledger";
import { handle, type Bindings } from "./index";
import { payload, schema } from "./prompt";

function database() {
  const sql = new DatabaseSync(":memory:");
  sql.exec(readFileSync("migrations/0001_intake.sql", "utf8"));
  const db: Database = {
    prepare: (statement) => ({
      bind: (...params) => {
        // SQLite's node adapter accepts named numbered slots as a parameter map.
        const values = Object.fromEntries(
          params.map((v, i) => ["?" + (i + 1), v]),
        );
        return {
          first: async () => sql.prepare(statement).get(values),
          run: async () => sql.prepare(statement).run(values),
        };
      },
    }),
  };
  return { db, sql };
}

const line = {
  provider: "OpenAI",
  model: null,
  requests: 40000,
  period: "monthly",
  input: null,
  output: null,
  task: "Chat",
  quality: null,
  prefix: null,
  batch: null,
  inferred: ["task"],
};
const pair = {
  lines: [
    line,
    {
      ...line,
      provider: null,
      requests: 200000,
      task: "Classification / extraction",
      period: null,
    },
  ],
};
const now = Date.UTC(2026, 11, 22, 12);
function request(body = JSON.stringify({ description: exampleText })) {
  return new Request("https://test.example/api/intake", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "https://test.example",
      "CF-Connecting-IP": "192.0.2.1",
    },
    body,
  });
}
function service(run = vi.fn(async () => ({ response: pair }))) {
  const { db, sql } = database();
  const env: Bindings = { AI: { run }, LEDGER: db, IP_SECRET: "x".repeat(40) };
  return { env, sql, run };
}

it("keeps volumes distinct and requires an ambiguous period", () => {
  const result = validateExtraction(
    {
      lines: [
        line,
        {
          ...pair.lines[1],
          period: "monthly",
          batch: 100,
          prefix: 75,
          model: "gpt-6-luna",
        },
      ],
    },
    exampleText,
  );
  expect(result.lines[0].requests).toBe(40000);
  expect(result.lines[1]).toMatchObject({
    requests: 200000,
    period: null,
    batch: null,
    prefix: null,
    model: null,
  });
  expect(result.lines[0].inferred).toContain("provider");
});
it("rejects malformed, excessive and mismatched model output", () => {
  for (const item of [
    "not json",
    { lines: [] },
    { lines: Array(5).fill(line) },
    { lines: [{ ...line, model: "gpt-4-class" }] },
    { lines: [{ ...line, model: "gpt-6-luna", provider: "Google" }] },
    { lines: [{ ...line, input: -1 }] },
    { lines: [{ ...line, email: "private" }] },
  ]) {
    expect(() => validateExtraction(item, exampleText)).toThrow();
  }
});
it("does not accept an invented monthly conversion", () => {
  expect(
    validateExtraction({ lines: [{ ...line, requests: 6000000 }] }, exampleText)
      .lines[0].requests,
  ).toBeNull();
});
it("keeps the documented extraction schema in sync with the runtime", () => {
  const json = readFileSync("PROMPTS.md", "utf8")
    .split("```json")[1]
    .split("```")[0];
  expect(JSON.parse(json)).toEqual(schema);
});
it("requires confirmation when direct Flash is inferred for a hosted checkpoint", () => {
  const description =
    "Together DeepSeek V4.1 Flash 1017 handles 40k chats monthly.";
  const parse = (model: string, provider: string) =>
    validateExtraction({ lines: [{ ...line, model, provider }] }, description)
      .lines[0].model;
  expect(parse("deepseek-flash", "DeepSeek")).toBeNull();
  const hosted = "deepseek-ai/DeepSeek-V4.1-Flash-1017";
  expect(parse(hosted, "Together")).toBe(hosted);
});
it("bounds the complete request including schema and instructions", () => {
  expect(
    new TextEncoder().encode(JSON.stringify(payload("a".repeat(1500)))).length,
  ).toBeLessThan(16000);
});
it("admits exactly one concurrent request for the last hold", async () => {
  const { db, sql } = database();
  sql
    .prepare("insert into intake_holds values ('used','old',?,?,?,1)")
    .run(now, Math.floor(now / DAY), BUDGET - HOLD);
  const ids = await Promise.all(
    Array.from({ length: 20 }, (_, i) => reserve(db, "client" + i, now)),
  );
  expect(ids.filter(Boolean)).toHaveLength(1);
});
it("carries uncertainty across midnight and settles only confirmed usage once", async () => {
  const { db, sql } = database();
  const midnight = Date.UTC(2026, 11, 23);
  const id = await reserve(db, "a", midnight - 1);
  await settle(db, id!, { prompt_tokens: 1, completion_tokens: 20 }, midnight);
  const load = () =>
    sql.prepare("select neurons,through_day from intake_holds").get();
  expect(load()).toMatchObject({ neurons: HOLD, through_day: midnight / DAY });
  await settle(
    db,
    id!,
    { prompt_tokens: 1000, completion_tokens: 200, total_tokens: 1200 },
    midnight,
  );
  const final = load();
  expect(Number(final?.neurons)).toBeLessThan(HOLD);
  await settle(
    db,
    id!,
    { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
    midnight,
  );
  expect(load()).toEqual(final);
});
it("denies stale pricing, missing bindings and ledger failures", async () => {
  const { env, run, sql } = service();
  expect(await reserve(env.LEDGER!, "client", Date.UTC(2027, 1, 1))).toBeNull();
  expect((await handle(request(), {})).status).toBe(503);
  sql.close();
  expect((await handle(request(), env)).status).toBe(503);
  expect(run).not.toHaveBeenCalled();
});
it("blocks oversized, cross-origin and invalid requests before inference", async () => {
  const { env, run } = service();
  expect((await handle(request("x".repeat(6145)), env)).status).toBe(413);
  expect(
    (
      await handle(
        request(JSON.stringify({ description: "a".repeat(1501) })),
        env,
      )
    ).status,
  ).toBe(400);
  const foreign = request();
  foreign.headers.set("Origin", "https://other.example");
  expect((await handle(foreign, env)).status).toBe(403);
  expect(run).not.toHaveBeenCalled();
});
it("shares five attempts per IP without storing raw fields", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(now);
  try {
    const { env, run, sql } = service();
    for (let i = 0; i < 5; i++)
      expect((await handle(request(), env)).status).toBe(200);
    expect((await handle(request(), env)).status).toBe(429);
    expect(run).toHaveBeenCalledTimes(5);
    const stored = JSON.stringify(
      sql.prepare("select * from intake_holds").all(),
    );
    expect(stored).not.toContain(exampleText);
    expect(stored).not.toContain("192.0.2.1");
  } finally {
    vi.useRealTimers();
  }
});
it("times out without retrying or releasing the hold", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(now);
  try {
    const { env, run, sql } = service();
    run.mockImplementation(() => new Promise(() => {}));
    expect((await handle(request(), env, 5)).status).toBe(504);
    expect(run).toHaveBeenCalledTimes(1);
    expect(sql.prepare("select neurons from intake_holds").get()?.neurons).toBe(
      HOLD,
    );
  } finally {
    vi.useRealTimers();
  }
});

it("keeps thousands separators and an explicit zero wait share", () => {
  const result = validateExtraction(
    {
      lines: [
        { ...line, requests: 12000, batch: 0 },
        { ...line, requests: 500, period: "monthly" },
      ],
    },
    "12,000 requests per month. None can wait. Separately we tag 500 tickets nightly.",
  );
  expect(result.lines[0]).toMatchObject({
    requests: 12000,
    period: "monthly",
    batch: 0,
  });
  expect(result.lines[1].period).toBeNull();
});
