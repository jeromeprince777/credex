import { intakeRequest, validateExtraction } from "../lib/intake";
import {
  MODEL,
  clientId,
  prune,
  reserve,
  settle,
  type Database,
} from "./ledger";
import { payload } from "./prompt";

export type Bindings = {
  LEDGER?: Database;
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

async function readBody(request: Request) {
  if (!request.body || Number(request.headers.get("content-length")) > MAX_BODY)
    return null;
  const reader = request.body.getReader();
  const buffer = new Uint8Array(MAX_BODY);
  let count = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    if (count + value.byteLength > MAX_BODY) {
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
  if (url.pathname !== "/api/intake") return failure("missing", 404);
  if (request.method !== "POST") return failure("method", 405);
  if (request.headers.get("origin") !== url.origin)
    return failure("origin", 403);
  if (
    request.headers.get("content-type")?.split(";")[0].trim() !==
      "application/json" ||
    request.headers.has("content-encoding")
  )
    return failure("type", 415);
  const body = await readBody(request).catch(() => undefined);
  if (body === null) return failure("size", 413);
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

const worker = {
  fetch: (request: Request, env: Bindings) => handle(request, env),
};
export default worker;
