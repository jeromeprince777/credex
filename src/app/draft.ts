import { z } from "zod";
import { lineSchema, example, tasks } from "../lib/catalogue";
import { defaults, optionsSchema } from "../lib/cost";

const key = "token-receipt.workload";
const titles = ["Support chat", "Ticket tagging"] as const;
const draft = z.strictObject({
  version: z.literal(1),
  items: z
    .array(
      z.strictObject({
        line: lineSchema,
        title: z.enum([...tasks, ...titles]),
      }),
    )
    .min(1)
    .max(12),
  options: optionsSchema,
});
export type Draft = z.infer<typeof draft>;
export const initial: Draft["items"] = example.map((line, i) => ({
  line,
  title: titles[i],
}));
const sample: Draft = { version: 1, items: initial, options: defaults };

export function restore(): { data: Draft; status: string } {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return { data: sample, status: "" };
    const parsed = draft.safeParse(JSON.parse(raw));
    if (parsed.success)
      return { data: parsed.data, status: "Saved on this device" };
  } catch {
    return { data: sample, status: "Could not load saved edits" };
  }
  return { data: sample, status: "Saved version unavailable" };
}

export function save(data: Draft) {
  try {
    if (data.items === initial && data.options === defaults) {
      localStorage.removeItem(key);
      return "";
    }
    const result = draft.safeParse(data);
    if (!result.success) return "Invalid edits not saved";
    localStorage.setItem(key, JSON.stringify(result.data));
    return "Saved on this device";
  } catch {
    return "Storage unavailable";
  }
}
