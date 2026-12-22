import { z } from "zod";
import { models, providers, qualities, tasks } from "./catalogue";

export const MAX_DESCRIPTION = 1500;
export const intakeRequest = z.strictObject({
  description: z.string().trim().min(8).max(MAX_DESCRIPTION),
});
export const fields = [
  "provider",
  "model",
  "requests",
  "period",
  "input",
  "output",
  "task",
  "quality",
  "prefix",
  "batch",
] as const;
export type Field = (typeof fields)[number];
export const extractedLine = z
  .strictObject({
    provider: z.enum(providers).nullable(),
    model: z.enum(models.map((m) => m.id) as [string, ...string[]]).nullable(),
    requests: z.int().min(0).max(1e9).nullable(),
    period: z.enum(["monthly", "other"]).nullable(),
    input: z.int().min(1).max(272000).nullable(),
    output: z.int().min(0).max(128000).nullable(),
    task: z.enum(tasks).nullable(),
    quality: z.enum(qualities).nullable(),
    prefix: z.int().min(0).max(100).nullable(),
    batch: z.int().min(0).max(100).nullable(),
    inferred: z.array(z.enum(fields)).max(fields.length),
  })
  .superRefine((line, ctx) => {
    if (
      line.model &&
      line.provider &&
      !models.some((m) => m.id === line.model && m.provider === line.provider)
    ) {
      ctx.addIssue({
        code: "custom",
        message: "Model and provider do not match",
      });
    }
  });
export const extraction = z.strictObject({
  lines: extractedLine.array().min(1).max(4),
});
export type Extracted = z.infer<typeof extractedLine>;
export type Extraction = z.infer<typeof extraction>;
export const exampleText =
  "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.";

// Preserve quantities as entered. A plausible frequency is never a multiplier.
function numbers(text: string) {
  return Array.from(
    text
      .replace(/(\d),(?=\d{3}\b)/g, "$1")
      .matchAll(/\b(\d+(?:\.\d+)?)\s*([km])?\b/gi),
    (m) => Number(m[1]) * ({ k: 1000, m: 1000000 }[m[2]?.toLowerCase()] ?? 1),
  );
}
function normalise(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function validateExtraction(
  raw: unknown,
  description: string,
): Extraction {
  const result = extraction.parse(
    typeof raw === "string" ? JSON.parse(raw) : raw,
  );
  const values = numbers(description);
  const percentages = numbers(
    (description.match(/\d+(?:\.\d+)?\s*(?:%|percent\b)/gi) ?? []).join(" "),
  );
  const zeroBatch = /\b(?:none|no requests|0%) can wait\b/i.test(description);
  for (const line of result.lines) {
    const model = models.find((m) => m.id === line.model);
    if (model) {
      // A version suffix or named host changes the bill even if the family matches.
      const ambiguousFlash =
        model.id === "deepseek-flash" &&
        (/flash[\s-]*1017\b/i.test(description) ||
          /\btogether\b/i.test(description));
      if (
        ambiguousFlash ||
        ![model.name, model.id].some((name) =>
          normalise(description).includes(normalise(name)),
        )
      ) {
        line.model = null;
      } else if (!line.provider) {
        line.provider = model.provider;
        line.inferred.push("provider");
      }
    }
    if (
      line.provider &&
      !description.toLowerCase().includes(line.provider.toLowerCase())
    )
      line.inferred.push("provider");
    for (const k of [
      "input",
      "output",
      "requests",
      "prefix",
      "batch",
    ] as const) {
      const value = line[k];
      const allowed = k === "prefix" || k === "batch" ? percentages : values;
      if (
        value !== null &&
        !allowed.includes(value) &&
        !(k === "batch" && value === 0 && zeroBatch)
      )
        line[k] = null;
    }
    if (
      line.requests === null ||
      !/\bmonth(?:ly)?\b/i.test(description) ||
      (result.lines.length > 1 && !monthlyEvidence(description, line.requests))
    )
      line.period = null;
    line.inferred = [...new Set(line.inferred)].filter((k) => line[k] !== null);
  }
  return extraction.parse(result);
}

function monthlyEvidence(description: string, count: number) {
  return description
    .replace(/(\d),(?=\d{3}\b)/g, "$1")
    .split(/[,;\n]|\.\s+|\band\b/i)
    .some(
      (part) => /\bmonth(?:ly)?\b/i.test(part) && numbers(part).includes(count),
    );
}
