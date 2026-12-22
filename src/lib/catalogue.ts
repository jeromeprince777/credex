import { z } from "zod";

export const version = "2026-12-22.1";
export const checked = "2026-12-22";
export const sources = {
  pricing: "https://developers.openai.com/api/docs/pricing",
  batch: "https://developers.openai.com/api/docs/guides/batch",
  cache: "https://developers.openai.com/api/docs/guides/prompt-caching",
};

export const tasks = [
  "Chat",
  "Classification / extraction",
  "Summarisation",
  "Code generation",
  "RAG / Q&A",
  "Agentic / multi-step",
] as const;
export const qualities = [
  "Cheapest that works",
  "Good enough is fine",
  "Must stay frontier",
] as const;
export type Model = {
  id: string;
  name: string;
  input: number;
  output: number;
  batchFactor?: number;
  cache?: { minimum: number; read: number; write: number; minutes: number };
  tiers: readonly number[];
};

// USD per million text tokens. Tier columns follow tasks in the order above.
export const models: Model[] = [
  {
    id: "gpt-6.3-astra",
    name: "GPT-6.3 Astra",
    input: 8,
    output: 40,
    batchFactor: 0.5,
    cache: { minimum: 1024, read: 0.4, write: 10, minutes: 30 },
    tiers: [2, 2, 2, 2, 2, 2],
  },
  {
    id: "gpt-6.1-terra",
    name: "GPT-6.1 Terra",
    input: 1,
    output: 5,
    batchFactor: 0.5,
    cache: { minimum: 1024, read: 0.05, write: 1.25, minutes: 30 },
    tiers: [1, 1, 1, 1, 1, 1],
  },
  {
    id: "gpt-6-luna",
    name: "GPT-6 Luna",
    input: 0.1,
    output: 0.5,
    batchFactor: 0.5,
    cache: { minimum: 1024, read: 0.01, write: 0.125, minutes: 30 },
    tiers: [0, 1, 0, -1, -1, -1],
  },
];

export const lineSchema = z.strictObject({
  provider: z.literal("OpenAI"),
  model: z.string().refine((id) => models.some((m) => m.id === id)),
  task: z.enum(tasks),
  quality: z.enum(qualities),
  requests: z.int().min(0).max(1_000_000_000),
  input: z.int().min(1).max(272_000),
  output: z.int().min(0).max(128_000),
  prefix: z.int().min(0).max(100),
  batch: z.int().min(0).max(100),
});
export const workloadSchema = z.array(lineSchema).min(1).max(12);
export type Line = z.infer<typeof lineSchema>;

export const example: Line[] = [
  {
    provider: "OpenAI",
    model: "gpt-6.1-terra",
    task: "Chat",
    quality: qualities[1],
    requests: 40000,
    input: 2400,
    output: 300,
    prefix: 50,
    batch: 0,
  },
  {
    provider: "OpenAI",
    model: "gpt-6.1-terra",
    task: "Classification / extraction",
    quality: qualities[1],
    requests: 200000,
    input: 600,
    output: 40,
    prefix: 0,
    batch: 100,
  },
];
