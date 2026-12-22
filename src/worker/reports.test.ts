import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import Decimal from "decimal.js";
import { it, expect, vi } from "vitest";
import { example } from "../lib/catalogue";
import { defaults } from "../lib/cost";
import { leadInput, offer } from "../lib/sharing";
import { handle, serve } from "./index";
import { saveLead } from "./leads";
import type { Database } from "./ledger";
import { storeReport } from "./reports";

const origin = "https://test.invalid",
  secret = "s".repeat(32);
const payload = { lines: example, options: defaults, publish: true };
const contact = {
  email: "Tester@example.invalid",
  consent: true,
  intent: "save",
  company: "PrivateCo",
  role: "PrivateRole",
  spend: "$10,000+",
};
const mail = { RESEND_API_KEY: "test", REPORT_FROM: "test@example.invalid" };
function setup() {
  const sql = new DatabaseSync(":memory:");
  sql.exec(readFileSync("migrations/0002_receipts.sql", "utf8"));
  const db: Database = {
    prepare: (query) => ({
      bind: (...args) => ({
        first: async () => sql.prepare(query).get(...args),
        run: async () => sql.prepare(query).run(...args),
      }),
    }),
  };
  const env = { LEDGER: db, PUBLIC_ORIGIN: origin, IP_SECRET: secret };
  function post(path: string, data: unknown) {
    return handle(
      new Request(origin + "/api/" + path, {
        method: "POST",
        headers: {
          Origin: origin,
          "Content-Type": "application/json",
          "CF-Connecting-IP": "192.0.2.2",
        },
        body: JSON.stringify(data),
      }),
      env,
    );
  }
  return { db, sql, env, post };
}
it("uses raw technical savings at both offer boundaries", () => {
  expect(
    [0, 49.999, 50, 1000, 1000.001].map((v) => offer(new Decimal(v))),
  ).toEqual(["alert", "alert", "save", "save", "call"]);
});
it("requires publication and rejects unexpected or impossible fields", async () => {
  const { post, sql } = setup();
  for (const data of [
    { ...payload, publish: false },
    { ...payload, savings: 123 },
    { ...payload, email: contact.email },
    { ...payload, lines: [{ ...example[0], description: "private" }] },
    { ...payload, lines: [{ ...example[0], model: "fake" }] },
  ]) {
    expect((await post("reports", data)).status).toBe(400);
  }
  expect(sql.prepare("SELECT * FROM reports").all()).toHaveLength(0);
});
it("recomputes prices and excludes contacts from storage, HTML and image input", async () => {
  const { post, sql, env } = setup();
  const res = await post("reports", payload);
  expect(res.status).toBe(201);
  const { id, url } = await res.json();
  const lead = await post("leads", { ...contact, reportId: id });
  expect(await lead.json()).toEqual({ status: "pending" });
  const render = vi.fn(async () => new Uint8Array(1));
  const html = await (await serve(new Request(url), env, render)).text();
  expect(html).toContain("save another $4.32.");
  expect(html).toContain("save another $1.60.");
  const saved = JSON.stringify(sql.prepare("SELECT * FROM reports").get());
  for (const text of [html, saved]) {
    expect(text).toContain("$316.00");
    expect(text).toContain("$286.40");
    expect(text).toContain("Lower token rates save $134.40.");
    expect(text).toContain(
      "Lower token rates save $144.00 and batching delayed work saves $8.00.",
    );
    expect(text).not.toMatch(/tester@|PrivateCo|PrivateRole|10,000\+/i);
  }
  await serve(new Request(url + "/card.png"), env, render);
  expect(render.mock.calls).toEqual([["$286.40"]]);
  expect(
    (await serve(new Request(origin + "/api/leads"), env, render)).status,
  ).toBe(405);
  expect(
    (
      await serve(
        new Request(origin + "/r/" + crypto.randomUUID()),
        env,
        render,
      )
    ).status,
  ).toBe(404);
  expect(
    sql.prepare("SELECT company,role,spend,email FROM private_leads").get(),
  ).toMatchObject({
    company: contact.company,
    role: contact.role,
    spend: contact.spend,
    email: contact.email.toLowerCase(),
  });
});
it("validates lead size, consent, identity, intent and report existence", async () => {
  const { post, db } = setup();
  const { id } = await storeReport(db, payload, 1);
  const valid = { ...contact, reportId: id };
  for (const extra of [
    { consent: false },
    { email: "bad" },
    { company: "a".repeat(101) },
    { role: "x\ny" },
    { intent: "call" },
  ]) {
    expect((await post("leads", { ...valid, ...extra })).status).toBe(400);
  }
  expect(
    (await post("leads", { ...valid, reportId: crypto.randomUUID() })).status,
  ).toBe(404);
  expect(
    (await post("leads", { ...valid, company: "a".repeat(2050) })).status,
  ).toBe(413);
  expect((await post("reports", "x".repeat(6144))).status).toBe(413);
});
it("limits report and lead traffic independently across concurrent requests", async () => {
  const { post } = setup();
  for (const [path, n] of [
    ["reports", 20],
    ["leads", 8],
  ] as const) {
    const responses = await Promise.all(
      Array.from({ length: n + 2 }, () => post(path, {})),
    );
    expect(responses.filter((r) => r.status === 429)).toHaveLength(2);
  }
});
it("deduplicates simultaneous emails and delivers only the public link to the provider", async () => {
  const { db, sql } = setup();
  const { id } = await storeReport(db, payload, 1);
  const data = leadInput.parse({ ...contact, reportId: id });
  const send = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
    expect(String(init?.body)).toContain(origin + "/r/" + id);
    expect(String(init?.body)).not.toMatch(/PrivateCo|PrivateRole/);
    return Response.json({ id: "provider-id" });
  });
  const submit = () => saveLead(db, data, origin, mail, secret, 100, send);
  await Promise.all([submit(), submit(), submit()]);
  expect(await submit()).toBe("accepted");
  expect(send).toHaveBeenCalledTimes(1);
  expect(
    sql.prepare("SELECT delivery,attempts FROM private_leads").all(),
  ).toEqual([{ delivery: "accepted", attempts: 1 }]);
});
it("reuses the provider key on retry and stops before expiry", async () => {
  const { db } = setup();
  const { id } = await storeReport(db, payload, 1);
  const data = leadInput.parse({ ...contact, reportId: id });
  const keys: string[] = [];
  const submit = (time: number) =>
    saveLead(db, data, origin, mail, secret, time, async (_, init) => {
      keys.push(new Headers(init?.headers).get("Idempotency-Key")!);
      return new Response(null, { status: 429 });
    });
  expect(await submit(100)).toBe("retry");
  expect(await submit(200)).toBe("retry");
  expect(await submit(100 + 23 * 3600000)).toBe("failed");
  expect(keys).toHaveLength(2);
  expect(keys[0]).toMatch(/^receipt\//);
  expect(keys[1]).toBe(keys[0]);
});
