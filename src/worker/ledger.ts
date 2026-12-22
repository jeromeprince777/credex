// Structural D1 subset. Tests run these exact statements against SQLite.
export interface Database {
  prepare(sql: string): {
    bind(...values: (string | number)[]): {
      first(): Promise<unknown>;
      run(): Promise<unknown>;
    };
  };
}

export const MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
export const INPUT = 24000;
export const OUTPUT = 1024;
export const BUDGET = 8800;
export const DAY = 86400000;
const rates = {
  model: MODEL,
  input: 26668,
  output: 204805,
  expires: Date.UTC(2027, 0, 12),
};

function cost(input: number, output: number) {
  // Whole neurons, upward rounding and a five-neuron per-request margin.
  return Math.ceil((input * rates.input + output * rates.output) / 1e6) + 5;
}
export const HOLD = cost(INPUT, OUTPUT);

export async function clientId(ip: string, secret: string) {
  const bytes = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    bytes.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const data = await crypto.subtle.sign("HMAC", key, bytes.encode(ip));
  return Array.from(new Uint8Array(data), (v) =>
    v.toString(16).padStart(2, "0"),
  ).join("");
}

// The check and insertion are ONE write statement on the D1 primary. A
// disconnected or timed-out invocation remains covered into the next UTC day.
export async function reserve(db: Database, client: string, now: number) {
  if (
    now >= rates.expires ||
    rates.model !== MODEL ||
    !Number.isSafeInteger(HOLD) ||
    HOLD <= 0
  )
    return null;
  const day = Math.floor(now / DAY);
  const id = crypto.randomUUID();
  const result = await db
    .prepare(
      `INSERT INTO intake_holds(id,client,created,through_day,neurons)
 SELECT ?1,?2,?3,?4+1,?5
 WHERE (SELECT count(*) FROM intake_holds WHERE client=?2 AND created>?3-600000)<5
 AND (SELECT coalesce(sum(neurons),0) FROM intake_holds WHERE through_day>=?4)+?5<=?6
 RETURNING id`,
    )
    .bind(id, client, now, day, HOLD, BUDGET)
    .first();
  if (!result) return null;
  return id;
}

export async function settle(
  db: Database,
  id: string,
  usage: unknown,
  now: number,
) {
  const u = usage as
    | { prompt_tokens: number; completion_tokens: number; total_tokens: number }
    | undefined;
  if (
    !u ||
    !Number.isSafeInteger(u.prompt_tokens) ||
    u.prompt_tokens <= 0 ||
    u.prompt_tokens > INPUT ||
    !Number.isSafeInteger(u.completion_tokens) ||
    u.completion_tokens <= 0 ||
    u.completion_tokens > OUTPUT ||
    u.total_tokens !== u.prompt_tokens + u.completion_tokens
  )
    return;
  await db
    .prepare(
      `UPDATE intake_holds SET neurons=?1, through_day=?2,settled=1
 WHERE id=?3 AND settled=0 AND neurons>=?1`,
    )
    .bind(cost(u.prompt_tokens, u.completion_tokens), Math.floor(now / DAY), id)
    .run();
}
export async function prune(db: Database, now: number) {
  await db
    .prepare("DELETE FROM intake_holds WHERE through_day<?1 AND created<=?2")
    .bind(Math.floor(now / DAY), now - 600000)
    .run();
}
