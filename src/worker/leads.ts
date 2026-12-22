import type { Lead } from "../lib/sharing";
import { clientId, type Database } from "./ledger";
import { takeSlot } from "./reports";

type Mail = { RESEND_API_KEY?: string; REPORT_FROM?: string };
type Status = "pending" | "accepted" | "retry" | "failed" | "sending";
type RecordRow = {
  id: string;
  delivery: Status;
  first_attempt: number | null;
  last_attempt: number | null;
  attempts: number;
};

export async function saveLead(
  db: Database,
  data: Lead,
  origin: string,
  mail: Mail,
  secret: string,
  now: number,
  send = fetch,
): Promise<Status> {
  // A recipient gets at most one receipt per snapshot, even if they later request a call.
  const row = (await db
    .prepare(
      `INSERT INTO private_leads
 (id,report_id,email,company,role,spend,intent,created,delivery) VALUES(?,?,?,?,?,?,?,?,'pending')
 ON CONFLICT(report_id,email) DO UPDATE SET intent=CASE WHEN excluded.intent='save'
 THEN private_leads.intent ELSE excluded.intent END
 RETURNING id,delivery,first_attempt,last_attempt,attempts`,
    )
    .bind(
      crypto.randomUUID(),
      data.reportId,
      data.email,
      data.company,
      data.role,
      data.spend,
      data.intent,
      now,
    )
    .first()) as RecordRow;
  if (row.delivery === "accepted" || row.delivery === "failed")
    return row.delivery;
  if (
    row.delivery === "sending" &&
    row.last_attempt !== null &&
    row.last_attempt >= now - 60000
  )
    return "sending";
  // Resend retains keys for 24 hours. Never repeat an ambiguous send outside that window.
  if (
    row.first_attempt !== null &&
    (now - row.first_attempt >= 23 * 3600000 || row.attempts >= 3)
  ) {
    // Never overwrite an accepted send or a newer lease.
    const closed = await db
      .prepare(
        `UPDATE private_leads SET delivery='failed' WHERE id=? AND
       (delivery='retry' OR (delivery='sending' AND last_attempt<?)) RETURNING id`,
      )
      .bind(row.id, now - 60000)
      .first();
    return closed ? "failed" : "sending";
  }
  if (!mail.RESEND_API_KEY || !mail.REPORT_FROM) return "pending";
  if (
    !(await takeSlot(
      db,
      "recipient",
      await clientId(data.email, secret),
      4,
      now,
      86400000,
    ))
  )
    return "retry";
  const claimed = (await db
    .prepare(
      `UPDATE private_leads SET delivery='sending',attempts=attempts+1,
 first_attempt=coalesce(first_attempt,?), last_attempt=? WHERE id=? AND attempts<3
 AND (delivery IN ('pending','retry') OR (delivery='sending' AND last_attempt<?))
 RETURNING attempts`,
    )
    .bind(now, now, row.id, now - 60000)
    .first()) as { attempts: number } | null;
  if (!claimed) return "sending";
  const url = origin + "/r/" + data.reportId;
  let status: Status = "retry";
  let providerId = "";
  try {
    const reply = await send("https://api.resend.com/emails", {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(8000),
      headers: {
        Authorization: "Bearer " + mail.RESEND_API_KEY,
        "Content-Type": "application/json",
        "Idempotency-Key": "receipt/" + row.id,
      },
      body: JSON.stringify({
        from: mail.REPORT_FROM,
        to: [data.email],
        subject: "Your Token Receipt",
        text:
          "Here is the monthly LLM cost estimate you requested. Anyone with this link can view the workload and savings.\n\n" +
          url +
          "\n\nToken Receipt",
      }),
    });
    if (reply.ok) {
      const body = (await reply.json()) as { id?: string };
      if (typeof body.id === "string" && body.id) {
        providerId = body.id;
        status = "accepted";
      }
    } else if (reply.status < 500 && ![408, 409, 429].includes(reply.status))
      status = "failed";
  } catch {
    /* Ambiguous delivery. A retry will use the same provider key. */
  }
  if (status === "retry" && claimed.attempts >= 3) status = "failed";
  await db
    .prepare(
      "UPDATE private_leads SET delivery=?,provider_id=? WHERE id=? AND delivery='sending' AND last_attempt=?",
    )
    .bind(status, providerId, row.id, now)
    .run();
  return status;
}
