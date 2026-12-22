import { intakeRequest, validateExtraction } from "../lib/intake";
import {
  MODEL,
  clientId,
  prune,
  reserve,
  settle,
  type Database,
} from "./ledger";
import { loadReport, storeReport, takeSlot } from "./reports";
import { saveLead } from "./leads";
import { missing, publicHtml } from "./public";
import { reportInput, leadInput } from "../lib/sharing";
import { payload } from "./prompt";

export type Bindings = {
  LEDGER?: Database;
  PUBLIC_ORIGIN?: string;
  RESEND_API_KEY?: string;
  REPORT_FROM?: string;
  IP_SECRET?: string;
  AI?: {
    run(
      model: string,
      inputs: ReturnType<typeof payload>,
    ): Promise<{ response?: unknown; usage?: unknown }>;
  };
};
const bytes = new TextEncoder();
const MAX_BODY = 6144;
const response = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
const failure = (error: string, status: number) => response({ error }, status);

async function readBody(request: Request, max = MAX_BODY) {
  if (!request.body || Number(request.headers.get("content-length")) > max)
    return null;
  const reader = request.body.getReader();
  const buffer = new Uint8Array(max);
  let count = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    if (count + value.byteLength > max) {
      await reader.cancel();
      return null;
    }
    buffer.set(value, count);
    count += value.byteLength;
  }
  return JSON.parse(
    new TextDecoder("utf-8", { fatal: true }).decode(buffer.subarray(0, count)),
  );
}

export async function handle(request: Request, env: Bindings, timeout = 12000) {
  const url = new URL(request.url);
  if (!["/api/intake", "/api/reports", "/api/leads"].includes(url.pathname))
    return failure("missing", 404);
  if (request.method !== "POST") return failure("method", 405);
  if (request.headers.get("origin") !== url.origin)
    return failure("origin", 403);
  if (
    request.headers.get("content-type")?.split(";")[0].trim() !==
      "application/json" ||
    request.headers.has("content-encoding")
  )
    return failure("type", 415);
  const body = await readBody(
    request,
    url.pathname === "/api/leads" ? 2048 : MAX_BODY,
  ).catch(() => undefined);
  if (body === null) return failure("size", 413);
  if (url.pathname !== "/api/intake") {
    try {
      return await share(request, body, env);
    } catch {
      return failure("unavailable", 503);
    }
  }
  const parsed = intakeRequest.safeParse(body);
  if (!parsed.success) return failure("invalid", 400);
  const ip = request.headers.get("CF-Connecting-IP");
  const { AI, LEDGER, IP_SECRET } = env;
  if (!ip || !AI || !LEDGER || !IP_SECRET || IP_SECRET.length < 32)
    return failure("disabled", 503);
  const { description } = parsed.data;
  const input = payload(description);
  if (bytes.encode(JSON.stringify(input)).length > 16000)
    return failure("size", 413);
  let id: string | null;
  try {
    const client = await clientId(ip, IP_SECRET);
    const start = Date.now();
    await prune(LEDGER, start);
    id = await reserve(LEDGER, client, start);
    if (!id) return failure("limit", 429);
    if (Date.now() - start > 5000) return failure("unavailable", 503);
  } catch {
    return failure("unavailable", 503);
  }
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const result = await Promise.race([
      AI.run(MODEL, input),
      new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), timeout);
      }),
    ]);
    if (!result) return failure("timeout", 504);
    await settle(LEDGER, id, result.usage, Date.now()).catch(() => undefined);
    try {
      return response(validateExtraction(result.response, description));
    } catch {
      return failure("format", 502);
    }
  } catch {
    return failure("provider", 502);
  } finally {
    clearTimeout(timer);
  }
}

async function share(request: Request, body: unknown, env: Bindings) {
  const url = new URL(request.url);
  const db = env.LEDGER;
  const ip = request.headers.get("CF-Connecting-IP");
  const local =
    env.PUBLIC_ORIGIN === "http://127.0.0.1:8787" &&
    ["http://localhost:8787", env.PUBLIC_ORIGIN].includes(url.origin);
  const secret = local
    ? "local-emulator-only-not-a-production-secret"
    : env.IP_SECRET;
  // Wrangler can load the operator's .dev.vars during browser tests.
  const mail: Bindings = local ? {} : env;
  if (
    !db ||
    !ip ||
    !secret ||
    secret.length < 32 ||
    (!local && env.PUBLIC_ORIGIN !== url.origin)
  )
    return failure("disabled", 503);
  const key = await clientId(ip, secret);
  const now = Date.now();
  const publishing = url.pathname === "/api/reports";
  if (
    !(await takeSlot(
      db,
      publishing ? "report" : "lead",
      key,
      publishing ? 20 : 8,
      now,
    ))
  )
    return failure("limit", 429);
  if (publishing) {
    const safe = reportInput.safeParse(body);
    if (!safe.success) return failure("invalid", 400);
    const { id, report } = await storeReport(db, safe.data, now);
    return response(
      {
        id,
        url: url.origin + "/r/" + id,
        offer: report.offer,
        mailReady: !!(mail.RESEND_API_KEY && mail.REPORT_FROM),
      },
      201,
    );
  }
  const parsed = leadInput.safeParse(body);
  if (!parsed.success) return failure("invalid", 400);
  const data = parsed.data;
  const report = await loadReport(db, data.reportId);
  if (!report) return failure("missing", 404);
  if (data.intent !== "save" && data.intent !== report.offer)
    return failure("intent", 400);
  const status = await saveLead(db, data, url.origin, mail, secret, now);
  return response({ status });
}

export async function serve(
  request: Request,
  env: Bindings,
  render: (amount: string) => Promise<Uint8Array<ArrayBuffer>>,
) {
  const url = new URL(request.url);
  if (!url.pathname.startsWith("/r/")) return handle(request, env);
  if (!["GET", "HEAD"].includes(request.method)) return failure("method", 405);
  const match = url.pathname.match(
    /^\/r\/([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})(\/card\.png)?$/,
  );
  if (!match) return missing();
  if (!env.LEDGER || !env.PUBLIC_ORIGIN) return failure("disabled", 503);
  try {
    const report = await loadReport(env.LEDGER, match[1]);
    if (!report) return missing();
    const card = !!match[2];
    const body =
      request.method === "HEAD"
        ? null
        : card
          ? await render(report.monthly)
          : publicHtml(report, env.PUBLIC_ORIGIN + "/r/" + match[1]);
    return new Response(body, {
      headers: {
        "Content-Type": card ? "image/png" : "text/html; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
        "Content-Security-Policy":
          "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
      },
    });
  } catch {
    return failure("unavailable", 503);
  }
}
