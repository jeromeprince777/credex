import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, TextSearch } from "lucide-react";
import {
  exampleText,
  extraction,
  intakeRequest,
  MAX_DESCRIPTION,
  type Extracted,
  type Field,
} from "../lib/intake";
import {
  models,
  providers,
  tasks,
  qualities,
  splits,
  workloadSchema,
  type Line,
} from "../lib/catalogue";

const errors: Record<string, string> = {
  disabled: "AI review is unavailable here.",
  limit: "The request or daily usage limit has been reached. Try later.",
  provider: "The model service could not complete this request.",
  format: "The model returned an incomplete or invalid workload.",
  timeout: "AI review took too long. Your description is still here.",
  invalid: "Use 8–1,500 characters to describe the workload.",
  size: "This description is too large.",
  unavailable: "AI review is temporarily unavailable.",
};

const numbers = [
  ["requests", "Requests / month", 0, 1e9],
  ["input", "Input tokens / request", 1, 272000],
  ["output", "Output tokens / request", 0, 128000],
  ["prefix", "Repeated prefix (%)", 0, 100],
  ["batch", "Can wait 24h (%)", 0, 100],
] as const;
type Row = {
  original: Extracted;
  values: Extracted;
  edited: Field[];
  confirmed: boolean;
};
function prepare(original: Extracted): Row {
  return {
    original,
    values: {
      ...original,
      quality: original.quality ?? qualities[1],
      prefix: original.prefix ?? 0,
      batch: original.batch ?? 0,
    },
    edited: [],
    confirmed:
      original.period === "monthly" && !original.inferred.includes("period"),
  };
}
function source(row: Row, key: Field) {
  if (row.values[key] === null) return "Required";
  if (row.edited.includes(key)) return "Edited";
  if (row.original[key] === null) return "Default";
  if (row.original.inferred.includes(key)) return "Inferred";
  return "From text";
}
function ReviewLine({
  row,
  index,
  update,
  remove,
}: {
  row: Row;
  index: number;
  update: (next: Row) => void;
  remove?: () => void;
}) {
  const v = row.values;
  function change(part: Partial<Extracted>) {
    update({
      ...row,
      values: { ...v, ...part },
      edited: [...row.edited, ...(Object.keys(part) as Field[])],
    });
  }
  const label = (k: Field, title: string) => {
    const status = source(row, k);
    return (
      <span className="row">
        {title}
        <span className={"origin " + status}>{status}</span>
      </span>
    );
  };
  return (
    <fieldset className="reviewLine">
      <legend>Workload {index + 1}</legend>
      <div className="two">
        <label>
          {label("provider", "Provider")}
          <select
            required
            value={v.provider ?? ""}
            onChange={(e) =>
              change({
                provider: e.target.value as Line["provider"],
                model: null,
              })
            }
          >
            <option value="" disabled>
              Choose provider
            </option>
            {providers.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
        <label>
          {label("model", "Exact model")}
          <select
            required
            value={v.model ?? ""}
            onChange={(e) =>
              change({
                model: e.target.value,
                provider: models.find((m) => m.id === e.target.value)!.provider,
              })
            }
          >
            <option value="" disabled>
              Choose model
            </option>
            {models
              .filter((m) => !v.provider || m.provider === v.provider)
              .map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
          </select>
        </label>
        <label>
          {label("task", "Task")}
          <select
            required
            value={v.task ?? ""}
            onChange={(e) => change({ task: e.target.value as Line["task"] })}
          >
            <option value="" disabled>
              Choose task
            </option>
            {tasks.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          {label("quality", "Required quality")}
          <select
            value={v.quality ?? ""}
            onChange={(e) =>
              change({ quality: e.target.value as Line["quality"] })
            }
          >
            {qualities.map((q) => (
              <option key={q}>{q}</option>
            ))}
          </select>
        </label>
        {numbers.map(([key, title, min, max]) => (
          <label key={key}>
            {label(key, title)}
            <input
              required
              type="number"
              inputMode="numeric"
              value={v[key] ?? ""}
              placeholder="Enter a value"
              min={min}
              max={max}
              onChange={(e) =>
                change({
                  [key]: e.target.value === "" ? null : e.target.valueAsNumber,
                })
              }
            />
          </label>
        ))}
      </div>
      {(row.original.period !== "monthly" ||
        row.original.inferred.includes("period")) && (
        <label className="confirm">
          <input
            required
            type="checkbox"
            checked={row.confirmed}
            onChange={(e) => update({ ...row, confirmed: e.target.checked })}
          />
          I checked the period and entered a monthly total. No automatic
          conversion was applied.
        </label>
      )}
      {remove && (
        <button type="button" className="quiet" onClick={remove}>
          Remove workload {index + 1}
        </button>
      )}
    </fieldset>
  );
}

export default function Intake({
  cancel,
  accept,
}: {
  cancel: () => void;
  accept: (lines: Line[]) => void;
}) {
  const [description, setDescription] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const controller = useRef<AbortController | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const reviewing = rows.length > 0;
  useEffect(() => {
    heading.current?.focus();
    return () => controller.current?.abort();
  }, [reviewing]);
  async function extract() {
    if (!intakeRequest.safeParse({ description }).success) {
      setError(errors.invalid);
      return;
    }
    const request = new AbortController();
    controller.current = request;
    const timeout = setTimeout(() => request.abort(), 16000);
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description }),
        signal: request.signal,
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setError(errors[json?.error] ?? errors.unavailable);
        return;
      }
      const result = extraction.safeParse(json);
      if (!result.success) {
        setError(errors.format);
        return;
      }
      setRows(result.data.lines.map(prepare));
    } catch {
      setError(request.signal.aborted ? errors.timeout : errors.unavailable);
    } finally {
      clearTimeout(timeout);
      setBusy(false);
    }
  }
  function calculate() {
    const parsed = workloadSchema.safeParse(
      rows.map(({ values: v }) => {
        const {
          provider,
          model,
          task,
          quality,
          requests,
          input,
          output,
          prefix,
          batch,
        } = v;
        return {
          provider,
          model,
          task,
          quality,
          requests,
          input,
          output,
          prefix,
          batch,
          easy: task ? splits[tasks.indexOf(task)].percent : 0,
        };
      }),
    );
    if (!parsed.success || rows.some((r) => !r.confirmed)) {
      setError(
        "Check the required fields, monthly totals and model context limits.",
      );
      return;
    }
    accept(parsed.data);
  }
  return (
    <section className="editor intake" aria-label="Describe workload">
      <div className="row">
        <h2 tabIndex={-1} ref={heading}>
          <TextSearch size={22} />
          {reviewing ? "Review your workloads" : "Describe your workload"}
        </h2>
        <button type="button" className="quiet" onClick={cancel}>
          <ArrowLeft size={15} />
          Back to editor
        </button>
      </div>
      {!reviewing ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void extract();
          }}
        >
          <label>
            What does your app do? Include models, monthly requests and token
            counts if known.
            <textarea
              required
              minLength={8}
              maxLength={MAX_DESCRIPTION}
              value={description}
              disabled={busy}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={exampleText}
            />
          </label>
          <div className="row">
            <button
              type="button"
              className="quiet"
              disabled={busy}
              onClick={() => setDescription(exampleText)}
            >
              Use example description
            </button>
            <small>
              {description.length} / {MAX_DESCRIPTION}
            </small>
          </div>
          <p>
            Only a description you submit goes to Cloudflare Workers AI. Leave
            out keys, personal data and customer prompts. We don’t save the
            text.
          </p>
          <button className="primary" disabled={busy}>
            {busy ? "Reading workload…" : "Review my workload"}
            <ArrowRight size={17} />
          </button>
        </form>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            calculate();
          }}
        >
          <p>
            Check each field before calculating. Defaults assume no cache or
            batch savings. Applying these lines replaces the current editor and
            saves the structured fields on this device.
          </p>
          <blockquote>{description}</blockquote>
          {rows.map((row, i) => (
            <ReviewLine
              key={i}
              row={row}
              index={i}
              update={(next) =>
                setRows(rows.map((item, j) => (i === j ? next : item)))
              }
              remove={
                rows.length === 1
                  ? undefined
                  : () => setRows(rows.filter((_, j) => j !== i))
              }
            />
          ))}
          <button className="primary">
            Calculate receipt <ArrowRight size={17} />
          </button>
        </form>
      )}
      {busy && <p role="status">You can return to your editor at any time.</p>}
      {error && (
        <p role="alert" className="error">
          {error} {reviewing ? "" : "Your existing edits are safe."}
        </p>
      )}
      <button className="quiet manual" onClick={cancel}>
        Continue manually
      </button>
    </section>
  );
}
