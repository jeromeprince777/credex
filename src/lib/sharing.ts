import { z } from "zod";
import type Decimal from "decimal.js";
import { workloadSchema } from "./catalogue";
import { optionsSchema } from "./cost";
import type { compare } from "./cost";

export const reportInput = z.strictObject({
  lines: workloadSchema,
  options: optionsSchema,
  publish: z.literal(true),
});
export const spendBands = [
  "Under $100",
  "$100–$999",
  "$1,000–$9,999",
  "$10,000+",
] as const;
const optionalText = z
  .string()
  .trim()
  .max(100)
  .regex(/^[^\u0000-\u001f\u007f]*$/u);
export const leadInput = z.strictObject({
  reportId: z.uuidv4(),
  email: z.string().trim().max(254).toLowerCase().pipe(z.email()),
  company: optionalText.default(""),
  role: optionalText.default(""),
  spend: z.union([z.enum(spendBands), z.literal("")]).default(""),
  intent: z.enum(["save", "call", "alert"]),
  consent: z.literal(true),
});
export type Lead = z.infer<typeof leadInput>;
export function offer(savings: Decimal): Lead["intent"] {
  return savings.gt(1000) ? "call" : savings.lt(50) ? "alert" : "save";
}
export function usd(value: Decimal) {
  if (value.gt(0) && value.lt(0.01)) return "<$0.01";
  return "$" + value.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function explain(row: ReturnType<typeof compare>) {
  if (!row.feasible)
    return "No eligible plan fits the current budget with these settings.";
  if (row.before.isZero()) return "There is no baseline spend to reduce.";
  if (row.savings.isZero())
    return "No eligible change lowers this bill under the selected settings.";

  const parts: string[] = [];
  if (row.routing.gt(0)) {
    parts.push("routing routine requests saves " + usd(row.routing));
  } else if (row.switching.gt(0)) {
    parts.push("lower token rates save " + usd(row.switching));
  } else if (row.switching.lt(0)) {
    parts.push("standard rates add " + usd(row.switching.abs()));
  }
  if (row.batch.gt(0))
    parts.push("batching delayed work saves " + usd(row.batch));
  if (row.cache.gt(0)) parts.push("reusing the prefix saves " + usd(row.cache));
  const sentence = new Intl.ListFormat("en-US").format(parts);
  return sentence.charAt(0).toUpperCase() + sentence.slice(1) + ".";
}
