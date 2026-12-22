"use client";

import { useState, type FormEvent } from "react";
import { Copy, ArrowUpRight, Link2 } from "lucide-react";
import type { Line } from "../lib/catalogue";
import type { defaults } from "../lib/cost";
import { spendBands, type Lead } from "../lib/sharing";

type Intent = Lead["intent"];
type Report = { id: string; url: string; offer: Intent; mailReady: boolean };
const labels = {
  call: "Request a Meterline call",
  alert: "Tell me when prices drop for my stack",
  save: "Save my receipt",
};
const messages = {
  pending:
    "Request saved privately. Email is unavailable. Keep the link above.",
  accepted:
    "Request saved. The email provider accepted your receipt. Check your inbox.",
  retry: "Request saved. Email is unconfirmed. Try again in a minute.",
  sending:
    "Request saved. Email is in progress. Check your inbox before retrying.",
  failed: "Request saved. Email could not be confirmed. Copy the link above.",
};

async function post(path: string, data: unknown) {
  const res = await fetch("/api/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(16000),
  });
  if (!res.ok)
    throw new Error(
      res.status === 429
        ? "Too many attempts. Try again in ten minutes."
        : res.status === 400
          ? "Check your entries and try again."
          : "Couldn’t confirm the request. Try again shortly.",
    );
  return res.json();
}
const problem = (err: unknown) =>
  err instanceof Error && err.name === "Error"
    ? err.message
    : "Couldn’t confirm the request. Check your connection and retry.";

function Contact({ report }: { report: Report }) {
  const [intent, setIntent] = useState(report.offer);
  const [status, setStatus] = useState<keyof typeof messages>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [more, setMore] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    setStatus(undefined);
    try {
      const result = await post("leads", {
        ...Object.fromEntries(form),
        intent,
        reportId: report.id,
        consent: form.has("consent"),
      });
      setStatus(result.status);
    } catch (err) {
      setError(problem(err));
    } finally {
      setBusy(false);
    }
  }
  const finished = status && !["retry", "sending"].includes(status);
  const action = report.mailReady ? "Email my receipt" : "Save email request";
  return (
    <div className="contact">
      {!finished && (
        <form onSubmit={submit}>
          <h3>Private follow-up</h3>
          {report.offer !== "save" && (
            <label>
              Choose a request
              <select
                value={intent}
                onChange={(e) => setIntent(e.target.value as Intent)}
              >
                <option value={report.offer}>
                  {report.offer === "call"
                    ? "Meterline call"
                    : "Price drop alert"}
                </option>
                <option value="save">Receipt only</option>
              </select>
            </label>
          )}
          {intent === "call" && (
            <p>Leave a request for follow-up. No meeting is booked.</p>
          )}
          {intent === "alert" && (
            <p>
              This records your interest. Automated alerts aren’t running yet.
            </p>
          )}
          <label>
            Email
            <input
              type="email"
              name="email"
              autoComplete="email"
              required
              maxLength={254}
              placeholder="you@company.com"
            />
          </label>
          <button
            type="button"
            className="more"
            aria-expanded={more}
            onClick={() => setMore(!more)}
          >
            {more ? "− Hide" : "+ Add"} optional company details
          </button>
          {more && (
            <>
              <label>
                Company (optional)
                <input
                  name="company"
                  autoComplete="organization"
                  maxLength={100}
                />
              </label>
              <label>
                Role (optional)
                <input
                  name="role"
                  autoComplete="organization-title"
                  maxLength={100}
                />
              </label>
              <label>
                Monthly LLM spend (optional)
                <select name="spend">
                  <option value="">Prefer not to say</option>
                  {spendBands.map((b) => (
                    <option key={b}>{b}</option>
                  ))}
                </select>
              </label>
            </>
          )}
          <p>
            {report.mailReady
              ? "Includes one receipt email."
              : "Email delivery is unavailable. Only your request will be saved."}
          </p>
          <label className="permission" key={intent}>
            <input type="checkbox" name="consent" required />I agree to store my
            details privately for{" "}
            {intent === "call"
              ? "a Meterline call and my receipt"
              : intent === "alert"
                ? "price alerts and my receipt"
                : "my receipt only"}
            .
          </label>
          <button className="solid" disabled={busy}>
            {busy ? "Saving…" : intent === "save" ? action : labels[intent]}
          </button>
        </form>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <p role="status">{status && messages[status]}</p>
    </div>
  );
}

function focusLink(node: HTMLInputElement | null) {
  if (node && document.activeElement === document.body) node.focus();
}

export default function Share({
  lines,
  options,
  intent,
}: {
  lines: Line[];
  options: typeof defaults;
  intent: Intent;
}) {
  const [report, setReport] = useState<Report>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copy, setCopy] = useState("");
  async function publish() {
    setBusy(true);
    setError("");
    try {
      setReport(await post("reports", { lines, options, publish: true }));
    } catch (err) {
      setError(problem(err));
    } finally {
      setBusy(false);
    }
  }
  async function copyLink(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopy("Link copied");
    } catch {
      setCopy("Select the address above to copy it manually.");
    }
  }
  return (
    <div className="sharing">
      {report ? (
        <>
          <h3>Share this receipt</h3>
          <input
            ref={focusLink}
            aria-label="Public receipt URL"
            readOnly
            value={report.url}
            onFocus={(e) => e.target.select()}
          />
          <div className="links">
            <button className="solid" onClick={() => copyLink(report.url)}>
              <Copy size={16} />
              Copy link
            </button>
            <a href={report.url} target="_blank" rel="noreferrer">
              Open receipt <ArrowUpRight size={16} />
            </a>
          </div>
          <p role="status">{copy}</p>
          <p>
            Anyone with this link can view the receipt. Future edits won’t
            change it.
          </p>
          <Contact report={report} />
        </>
      ) : (
        <>
          {intent === "alert" && (
            <p>Estimated savings are under $50 a month.</p>
          )}
          <strong>
            {intent === "save" ? "Save or share your receipt" : labels[intent]}
          </strong>
          <p>
            Create a public link{intent !== "save" ? " to continue" : ""}.
            Anyone with it can see models, tasks, traffic, token counts,
            settings and costs. Your description and contact details stay
            private.
          </p>
          <button className="solid" disabled={busy} onClick={publish}>
            <Link2 size={17} />
            {busy ? "Creating…" : "Create share link"}
          </button>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
        </>
      )}
    </div>
  );
}
