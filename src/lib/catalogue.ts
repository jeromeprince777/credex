import { z } from "zod";

export const version = "2026-12-22.3";
export const hostedFlash = "deepseek-ai/DeepSeek-V4.1-Flash-1017";
export const checked = "2026-12-22";
export const providers = [
  "OpenAI",
  "Anthropic",
  "Google",
  "Mistral",
  "DeepSeek",
  "Together",
] as const;
export type Provider = (typeof providers)[number];
export const sources: Record<
  Provider,
  { pricing: string; batch?: string; cache?: string }
> = {
  OpenAI: {
    pricing: "https://developers.openai.com/api/docs/pricing",
    batch: "https://developers.openai.com/api/docs/guides/batch",
    cache: "https://developers.openai.com/api/docs/guides/prompt-caching",
  },
  Anthropic: {
    pricing: "https://platform.claude.com/docs/en/about-claude/pricing",
    batch:
      "https://platform.claude.com/docs/en/build-with-claude/batch-processing",
    cache:
      "https://platform.claude.com/docs/en/build-with-claude/prompt-caching",
  },
  Google: {
    pricing: "https://ai.google.dev/gemini-api/docs/pricing",
    batch: "https://ai.google.dev/gemini-api/docs/batch-api",
    cache: "https://ai.google.dev/gemini-api/docs/caching",
  },
  Mistral: {
    pricing: "https://docs.mistral.ai/inference/pricing",
    batch: "https://docs.mistral.ai/inference/batch-processing",
    cache:
      "https://docs.mistral.ai/inference/conversations/advanced/prompt-caching",
  },
  DeepSeek: {
    pricing: "https://api-docs.deepseek.com/quick_start/pricing",
    cache: "https://api-docs.deepseek.com/guides/kv_cache",
  },
  Together: {
    pricing: "https://docs.together.ai/docs/serverless/models",
    batch: "https://docs.together.ai/docs/inference/batch/overview",
  },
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
export const splits = [
  {
    percent: 25,
    why: "Start with routine replies. Keep escalations on the original model.",
  },
  {
    percent: 60,
    why: "Try fixed labels first. Keep ambiguous tickets on the original model.",
  },
  { percent: 30, why: "Try short, structured summaries first." },
  { percent: 10, why: "Limit the trial to boilerplate with passing tests." },
  { percent: 15, why: "Try single-source answers with clear citations." },
  {
    percent: 5,
    why: "Limit the trial to read-only steps without side effects.",
  },
] as const;

type Cache = {
  minimum: number;
  read: number;
  write: number;
  retention: string;
  block?: number;
  warmup?: number;
};
type Rates = { input: number; output: number; cache?: Cache };
export type Model = Rates & {
  id: string;
  name: string;
  provider: Provider;
  context: number;
  maxOutput?: number;
  batchFactor?: number;
  long?: Rates & { above: number };
  peakFactor?: number;
  tiers: readonly number[];
  tradeoff: string;
};

function claude(write: number, read: number): Cache {
  return {
    minimum: 512,
    read,
    write,
    retention: "5 min with a cache breakpoint",
  };
}
function gpt(write: number, read: number): Cache {
  return {
    minimum: 1024,
    read,
    write,
    retention: "30 min with an identical initial message",
  };
}
function gemini(input: number, read: number): Cache {
  return {
    minimum: 4096,
    write: input,
    read,
    retention: "implicit reuse, up to 24h in memory without a guarantee",
  };
}
function disk(input: number, read: number): Cache {
  return {
    minimum: 1024,
    write: input,
    read,
    warmup: 2,
    retention: "matching persisted units only, usually hours to days",
  };
}
const large = { context: 1000000, batchFactor: 0.5 };
// All rates are USD per million text tokens. Tier columns follow tasks in order.
export const models: Model[] = [
  {
    ...large,
    provider: "OpenAI",
    id: "gpt-6.3-astra",
    name: "GPT-6.3 Astra",
    input: 8,
    output: 40,
    cache: gpt(10, 0.4),
    tiers: [2, 2, 2, 2, 2, 2],
    tradeoff: "Complex reasoning can add output tokens.",
  },
  {
    ...large,
    provider: "OpenAI",
    id: "gpt-6.1-terra",
    name: "GPT-6.1 Terra",
    input: 1,
    output: 5,
    cache: gpt(1.25, 0.05),
    tiers: [1, 1, 1, 1, 1, 1],
    tradeoff: "Check tool calls on multi-step tasks.",
  },
  {
    ...large,
    provider: "OpenAI",
    id: "gpt-6-luna",
    name: "GPT-6 Luna",
    input: 0.1,
    output: 0.5,
    cache: gpt(0.125, 0.01),
    tiers: [0, 1, 0, -1, -1, -1],
    tradeoff: "Focused tasks only. Check edge cases.",
  },
  {
    ...large,
    provider: "Anthropic",
    id: "claude-fable-5-2",
    name: "Claude Fable 5.2",
    input: 8,
    output: 40,
    cache: claude(10, 0.2),
    tiers: [2, 2, 2, 2, 2, 2],
    tradeoff: "Check access and retention requirements.",
  },
  {
    ...large,
    provider: "Anthropic",
    id: "claude-opus-5-6",
    name: "Claude Opus 5.6",
    input: 4,
    output: 20,
    cache: claude(5, 0.2),
    tiers: [2, 2, 2, 2, 2, 2],
    tradeoff: "Strong agent candidate with costly long responses.",
  },
  {
    ...large,
    provider: "Anthropic",
    id: "claude-sonnet-5-6",
    name: "Claude Sonnet 5.6",
    input: 2,
    output: 10,
    cache: claude(2.5, 0.1),
    tiers: [1, 1, 1, 1, 1, 1],
    tradeoff: "Test reasoning on multi-step exceptions.",
  },
  {
    ...large,
    provider: "Anthropic",
    id: "claude-haiku-5-5",
    name: "Claude Haiku 5.5",
    input: 0.1,
    output: 0.5,
    cache: claude(0.125, 0.01),
    long: {
      above: 100000,
      input: 0.5,
      output: 2.5,
      cache: claude(0.625, 0.05),
    },
    tiers: [0, 1, 0, -1, -1, -1],
    tradeoff: "For simple labels. Rates jump above 100k input.",
  },
  {
    ...large,
    provider: "Google",
    id: "gemini-4-carbon",
    name: "Gemini Carbon",
    input: 4,
    output: 20,
    maxOutput: 64000,
    cache: gemini(4, 0.2),
    tiers: [2, 2, 2, 2, 2, 2],
    tradeoff: "Check billed thinking tokens for long answers.",
  },
  {
    ...large,
    provider: "Google",
    id: "gemini-helium",
    name: "Gemini Helium",
    input: 1.5,
    output: 7.5,
    maxOutput: 64000,
    cache: gemini(1.5, 0.075),
    tiers: [1, 1, 1, 1, 1, 1],
    tradeoff: "Implicit cache hits can vary across requests.",
  },
  {
    ...large,
    provider: "Google",
    id: "gemini-3.5-flash-lite",
    name: "Gemini 3.5 Flash-Lite",
    input: 0.3,
    output: 2.5,
    maxOutput: 65536,
    tiers: [0, 1, 0, 0, 0, -1],
    tradeoff: "Test precision on less common labels.",
  },
  {
    ...large,
    provider: "Mistral",
    id: "mistral-large",
    name: "Mistral Large 4",
    input: 0.7,
    output: 2.1,
    cache: {
      minimum: 64,
      block: 64,
      read: 0.07,
      write: 0.7,
      retention: "best effort with prompt_cache_key, no assumed TTL",
    },
    tiers: [1, 1, 1, 1, 1, 1],
    tradeoff: "Validate reasoning and multilingual output.",
  },
  {
    provider: "Mistral",
    id: "mistral-small-2603",
    name: "Mistral Small 4",
    context: 256000,
    input: 0.15,
    output: 0.6,
    batchFactor: 0.5,
    tiers: [1, 1, 1, 1, 0, 0],
    tradeoff: "Check complex replies and tool use on real cases.",
  },
  {
    provider: "Mistral",
    id: "ministral-3b-2512",
    name: "Ministral 3 3B",
    context: 256000,
    input: 0.1,
    output: 0.1,
    batchFactor: 0.5,
    tiers: [0, 0, 0, -1, -1, -1],
    tradeoff: "Small model. Check omissions and rare labels.",
  },
  {
    provider: "DeepSeek",
    id: "deepseek-v4-pro",
    name: "DeepSeek V4 Pro",
    context: 1000000,
    input: 0.66,
    output: 1.98,
    peakFactor: 2,
    cache: disk(0.66, 0.022),
    tiers: [1, 1, 1, 1, 1, 1],
    tradeoff: "Timing can double the token rate.",
  },
  {
    provider: "DeepSeek",
    id: "deepseek-flash",
    name: "DeepSeek V4.1 Flash",
    context: 1000000,
    input: 0.15,
    output: 0.6,
    peakFactor: 2,
    cache: disk(0.15, 0.003),
    tiers: [1, 1, 1, 0, 0, 0],
    tradeoff: "Check peak-hour traffic and reasoning usage.",
  },
  {
    provider: "Together",
    id: "meta-models/Muse-Spark-Open-816B-A42B",
    name: "Muse Spark Open 816B",
    context: 1048576,
    input: 1.25,
    output: 4.25,
    tiers: [1, 1, 1, 1, 1, 1],
    tradeoff: "Validate tool reliability on hosted FP8 inference.",
  },
  {
    provider: "Together",
    id: "meta-models/Muse-Glimmer-30B",
    name: "Muse Glimmer 30B",
    context: 131072,
    input: 0.35,
    output: 1.5,
    tiers: [1, 1, 1, 0, 0, 0],
    tradeoff: "Shorter context. Test long-document coverage.",
  },
  {
    provider: "Together",
    id: "Qwen/Qwen3.5-9B",
    name: "Qwen3.5 9B",
    context: 262144,
    input: 0.17,
    output: 0.25,
    tiers: [0, 0, 0, 0, -1, -1],
    tradeoff: "Validate extraction on rare fields.",
  },
  {
    provider: "Together",
    id: hostedFlash,
    name: "DeepSeek V4.1 Flash 1017",
    context: 1000000,
    input: 0.3,
    output: 1.2,
    tiers: [1, 1, 1, 0, 0, 0],
    tradeoff:
      "Earlier FP8 checkpoint on Together. Recheck tool calls and data residency.",
  },
];
export function fits(model: Model, input: number, output: number) {
  return (
    input + output <= model.context && output <= (model.maxOutput ?? 128000)
  );
}
export const lineSchema = z
  .strictObject({
    provider: z.enum(providers),
    model: z.string().max(80),
    task: z.enum(tasks),
    quality: z.enum(qualities),
    requests: z.int().min(0).max(1e9),
    input: z.int().min(1).max(272000),
    output: z.int().min(0).max(128000),
    prefix: z.int().min(0).max(100),
    batch: z.int().min(0).max(100),
    easy: z.int().min(0).max(99),
  })
  .superRefine((line, ctx) => {
    const model = models.find(
      (m) => m.id === line.model && m.provider === line.provider,
    );
    if (!model)
      ctx.addIssue({
        code: "custom",
        message: "Select a model from this provider.",
        path: ["model"],
      });
    else if (!fits(model, line.input, line.output))
      ctx.addIssue({
        code: "custom",
        message: "Exceeds the model context or output limit.",
        path: ["input"],
      });
  });
export const workloadSchema = lineSchema.array().min(1).max(12);
export type Line = z.infer<typeof lineSchema>;
export const example: Line[] = [
  {
    provider: "OpenAI",
    model: "gpt-6.1-terra",
    task: tasks[0],
    quality: qualities[1],
    requests: 40000,
    input: 2400,
    output: 300,
    prefix: 50,
    batch: 0,
    easy: splits[0].percent,
  },
  {
    provider: "OpenAI",
    model: "gpt-6.1-terra",
    task: tasks[1],
    quality: qualities[1],
    requests: 200000,
    input: 600,
    output: 40,
    prefix: 0,
    batch: 100,
    easy: splits[1].percent,
  },
];
