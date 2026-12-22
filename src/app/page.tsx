"use client";
import { useState } from "react";
import {
  ArrowUpRight,
  ChevronDown,
  Copy,
  MessageSquareText,
  Plus,
  ReceiptText,
  RotateCcw,
  Tags,
  Trash2,
  Layers,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import {
  example,
  models,
  tasks,
  qualities,
  workloadSchema,
  type Line,
} from "../lib/catalogue";
import { calculate, defaults } from "../lib/cost";
import Receipt from "./receipt";

const numeric = [
  ["requests", "Requests / month", 0, 1000000000],
  ["input", "Input tokens / req", 1, 272000],
  ["output", "Output tokens / req", 0, 128000],
] as const;
const blank: Line = {
  ...example[0],
  requests: 0,
  prefix: 0,
  input: 1000,
  output: 200,
};
const titles = ["Support chat", "Ticket tagging"];
const initial = example.map((line, i) => ({ line, title: titles[i] }));
type Draft = (typeof initial)[number];

export default function Home() {
  const [items, setItems] = useState(initial);
  const [active, setActive] = useState(0);
  const [options, setOptions] = useState(defaults);
  const lines = items.map((x) => x.line);
  const check = workloadSchema.safeParse(lines);
  const bill = check.success ? calculate(check.data, options) : null;
  const sample = items === initial;
  function update(i: number, change: Partial<Line>) {
    setItems(
      items.map((x, index) =>
        index === i
          ? { title: change.task || x.title, line: { ...x.line, ...change } }
          : x,
      ),
    );
  }
  function add(item: Draft) {
    setItems([...items, item]);
    setActive(items.length);
  }
  function reset(manual = false) {
    setOptions(defaults);
    setItems(manual ? [{ line: blank, title: "Chat" }] : initial);
    setActive(0);
  }
  return (
    <>
      <header>
        <div className="wrap nav">
          <div className="brand">
            <span>
              <ReceiptText size={23} />
            </span>
            Token Receipt
          </div>
          <a
            href="https://github.com/jeromeprince777/credex/blob/main/PRICING_SOURCES.md"
            target="_blank"
            rel="noreferrer"
          >
            Pricing sources <ArrowUpRight size={16} />
          </a>
        </div>
      </header>
      <main className="wrap">
        <div className="intro">
          <h1>
            What could you{" "}
            <em>
              save
              <svg viewBox="0 0 130 14" aria-hidden="true">
                <path
                  d="M3 11Q54 -2 127 7"
                  stroke="currentColor"
                  strokeWidth="4"
                  fill="none"
                  strokeLinecap="round"
                />
              </svg>
            </em>{" "}
            on LLMs?
          </h1>
          <p>
            Compare models, check the math and see what could lower your next
            bill.
          </p>
        </div>
        <a className="jump" href="#estimate">
          View monthly receipt ↓
        </a>
        <div className="columns">
          <section className="editor" aria-label="Workload editor">
            <div className="row editorTitle">
              <h2>
                <SlidersHorizontal size={20} />
                Your workload
              </h2>
              <button className="quiet" onClick={() => reset()}>
                <RotateCcw size={14} />
                {sample ? "Reset example" : "Try a support bot example"}
              </button>
            </div>
            {items.map(({ line, title }, i) => {
              const open = active === i;
              const Icon =
                line.task === tasks[0]
                  ? MessageSquareText
                  : line.task === tasks[1]
                    ? Tags
                    : Layers;
              return (
                <div className={"line " + (open ? "open" : "")} key={i}>
                  <button
                    className="summary"
                    aria-expanded={open}
                    onClick={() => setActive(open ? -1 : i)}
                  >
                    <span className="tile">
                      <Icon size={20} />
                    </span>
                    <span className="lineName">
                      {title}
                      {!open && (
                        <small>
                          {models.find((m) => m.id === line.model)?.name} ·{" "}
                          {Number.isNaN(line.requests)
                            ? "Check volume"
                            : line.requests.toLocaleString("en-US") + " req/mo"}
                        </small>
                      )}
                    </span>
                    {sample && <span className="badge">Sample</span>}
                    <ChevronDown className="chev" size={18} />
                  </button>
                  {open && (
                    <div className="fields">
                      <div className="two">
                        <label>
                          Provider &amp; model
                          <select
                            value={line.model}
                            onChange={(e) =>
                              update(i, { model: e.target.value })
                            }
                          >
                            {models.map((m) => (
                              <option key={m.id} value={m.id}>
                                OpenAI · {m.name}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label>
                          Task type
                          <select
                            value={line.task}
                            onChange={(e) =>
                              update(i, {
                                task: e.target.value as Line["task"],
                              })
                            }
                          >
                            {tasks.map((t) => (
                              <option key={t}>{t}</option>
                            ))}
                          </select>
                        </label>
                      </div>
                      <div className="three">
                        {numeric.map(([key, label, min, max]) => {
                          const invalid =
                            !Number.isInteger(line[key]) ||
                            line[key] < min ||
                            line[key] > max;
                          return (
                            <label key={key}>
                              {label}
                              <input
                                type="number"
                                required
                                min={min}
                                max={max}
                                inputMode="numeric"
                                aria-invalid={invalid}
                                value={Number.isNaN(line[key]) ? "" : line[key]}
                                onChange={(e) =>
                                  update(i, { [key]: e.target.valueAsNumber })
                                }
                              />
                              {invalid && (
                                <small className="error">
                                  Whole number from {min} to {max}
                                </small>
                              )}
                            </label>
                          );
                        })}
                      </div>
                      <div className="two">
                        {(["prefix", "batch"] as const).map((k) => (
                          <label key={k}>
                            <span className="row">
                              {k === "prefix"
                                ? "Repeated prefix"
                                : "Can wait 24h"}
                              <b>{line[k]}%</b>
                            </span>
                            <input
                              type="range"
                              min="0"
                              max="100"
                              value={line[k]}
                              aria-valuetext={line[k] + " percent"}
                              onChange={(e) =>
                                update(i, { [k]: Number(e.target.value) })
                              }
                            />
                          </label>
                        ))}
                      </div>
                      <div className="row actions">
                        <label>
                          Required quality
                          <select
                            value={line.quality}
                            onChange={(e) =>
                              update(i, {
                                quality: e.target.value as Line["quality"],
                              })
                            }
                          >
                            {qualities.map((q) => (
                              <option key={q}>{q}</option>
                            ))}
                          </select>
                        </label>
                        <button
                          title="Duplicate workload"
                          aria-label={"Duplicate " + title}
                          disabled={items.length >= 12}
                          onClick={() => add({ line, title: line.task })}
                        >
                          <Copy size={17} />
                        </button>
                        <button
                          title="Remove workload"
                          aria-label={"Remove " + title}
                          disabled={items.length === 1}
                          onClick={() => {
                            setItems(items.filter((_, index) => index !== i));
                            setActive(Math.max(0, i - 1));
                          }}
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            <button
              className="add"
              disabled={items.length >= 12}
              onClick={() => add({ line: blank, title: "Chat" })}
            >
              <Plus size={18} />
              Add workload
            </button>
            <div className="row underneath">
              <span>
                <ShieldCheck size={16} />
                Stays in this tab
              </span>
              <button className="quiet" onClick={() => reset(true)}>
                Enter details manually
              </button>
            </div>
          </section>
          <aside id="estimate" tabIndex={-1} aria-label="Estimate">
            <div className="slot" />
            <div className="paper">
              {bill ? (
                <Receipt
                  bill={bill}
                  titles={items.map((x) => x.title)}
                  lines={lines}
                  options={options}
                  setOptions={setOptions}
                />
              ) : (
                <p role="alert">
                  Check workload {Number(check.error?.issues[0].path[0]) + 1} to
                  see your estimate.
                </p>
              )}
            </div>
          </aside>
        </div>
      </main>
    </>
  );
}
