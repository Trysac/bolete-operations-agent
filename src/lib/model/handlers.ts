import { hashPrompt, type ClassifyRequest, type ClassifyResponse } from "@/engine";
import askPrompt from "@/engine/ask-v1.md?raw";
import { demoRecordings } from "@/data/demo-cassettes";
import { contradictionPrompt } from "@/lib/prompts";
import type { Citation } from "@/lib/ask";
import { createModelClient, readEnv, resolveMode, type ModelEnv } from "./mode";
import type { AiMode, ModelClient, Recording } from "./types";

export const MAX_CONTEXT = 20_000;
export const MAX_QUESTION = 500;

export type AskRequest = {
  promptId: string;
  promptHash: string;
  question: string;
  context: string;
};
export type AskResponse = {
  answerEs: string;
  citations: Citation[];
  usage: ClassifyResponse["usage"];
  mode: AiMode;
};
export type ClassifyResult = ClassifyResponse & { mode: AiMode };

/** Test seams: the env, the recordings and the client factory. Defaults are the real ones. */
export type HandlerDeps = {
  env?: ModelEnv;
  recordings?: readonly Recording[];
  makeClient?: (env: ModelEnv, recordings: readonly Recording[]) => ModelClient;
};

const clientFor = (d: HandlerDeps) =>
  (d.makeClient ?? createModelClient)(d.env ?? readEnv(), d.recordings ?? demoRecordings);

export function isClassifyRequest(x: unknown): x is ClassifyRequest {
  const r = x as ClassifyRequest | null;
  return (
    !!r &&
    typeof r.promptId === "string" &&
    typeof r.promptHash === "string" &&
    Array.isArray(r.pairs) &&
    r.pairs.length <= 40 &&
    r.pairs.every((p) => typeof p?.messageId === "string" && typeof p?.rowNo === "number")
  );
}

export function isAskRequest(x: unknown): x is AskRequest {
  const r = x as AskRequest | null;
  return (
    !!r &&
    typeof r.promptId === "string" &&
    typeof r.promptHash === "string" &&
    typeof r.question === "string" &&
    r.question.trim().length > 0 &&
    r.question.length <= MAX_QUESTION &&
    typeof r.context === "string" &&
    r.context.length <= MAX_CONTEXT
  );
}

function citationsOf(x: unknown): Citation[] {
  if (!Array.isArray(x)) return [];
  const out: Citation[] = [];
  for (const c of x as Record<string, unknown>[]) {
    if (Number.isInteger(c?.["lineNo"])) out.push({ lineNo: c["lineNo"] as number });
    else if (Number.isInteger(c?.["rowNo"])) out.push({ rowNo: c["rowNo"] as number });
  }
  return out;
}

/** One run-ledger line per live call. Never chat text, questions or keys. */
function ledgerLine(promptId: string, promptHash: string, usage: object) {
  console.log(JSON.stringify({ promptId, promptHash, temperature: 0, ...usage }));
}

export function currentMode(deps: HandlerDeps = {}): AiMode {
  return resolveMode(deps.env ?? readEnv());
}

export async function handleClassify(
  data: ClassifyRequest,
  deps: HandlerDeps = {},
): Promise<ClassifyResult> {
  const client = clientFor(deps); // live without a key: missing_key, no silent downgrade
  const promptText = contradictionPrompt(data.promptId);
  if (!promptText || data.promptHash !== (await hashPrompt(promptText))) {
    throw new Error("prompt_mismatch");
  }
  const user = JSON.stringify({ pairs: data.pairs });
  const res = await client.generate({
    promptId: data.promptId,
    system: promptText,
    user,
    payload: { pairs: data.pairs },
  });
  if (client.mode === "live") ledgerLine(data.promptId, data.promptHash, res.usage);
  return { text: res.text, usage: res.usage, mode: client.mode };
}

export async function handleAsk(data: AskRequest, deps: HandlerDeps = {}): Promise<AskResponse> {
  const client = clientFor(deps);
  if (data.promptHash !== (await hashPrompt(askPrompt))) throw new Error("prompt_mismatch");
  const question = data.question.trim();
  const res = await client.generate({
    promptId: data.promptId,
    system: askPrompt,
    user: `${data.context}\n\nPregunta de Rosa: ${question}`,
    payload: { question, context: data.context },
  });
  let parsed: { answerEs?: unknown; citations?: unknown };
  try {
    parsed = JSON.parse(res.text) as typeof parsed;
  } catch {
    throw new Error("malformed_upstream");
  }
  if (client.mode === "live") ledgerLine(data.promptId, data.promptHash, res.usage);
  return {
    answerEs: typeof parsed.answerEs === "string" ? parsed.answerEs.slice(0, 400) : "",
    citations: citationsOf(parsed.citations),
    usage: res.usage,
    mode: client.mode,
  };
}
