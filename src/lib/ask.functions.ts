import { createServerFn } from "@tanstack/react-start";
import { hashPrompt, type Usage } from "@/engine";
import promptText from "@/engine/ask-v1.md?raw";
import type { Citation } from "@/lib/ask";

const DEFAULT_MODEL = "gemini-3.8-flash";
const TIMEOUT_MS = 28_000;
const MAX_CONTEXT = 20_000;
const MAX_QUESTION = 500;

export type AskRequest = {
  promptId: string;
  promptHash: string;
  question: string;
  context: string;
};
export type AskResponse = { answerEs: string; citations: Citation[]; usage: Usage };

function isRequest(x: unknown): x is AskRequest {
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

/** R19: answers a question from the lines and rows sent. The key comes only from the server env. */
export const askBolete = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => {
    if (!isRequest(data)) throw new Error("Cuerpo inválido");
    return data;
  })
  .handler(async ({ data }): Promise<AskResponse> => {
    const apiKey = process.env["GEMINI_API_KEY"];
    if (!apiKey) throw new Error("missing_key");
    if (data.promptHash !== (await hashPrompt(promptText))) throw new Error("prompt_mismatch");

    const model = process.env["GEMINI_MODEL"] || DEFAULT_MODEL;
    const t0 = Date.now();
    const upstream = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: promptText }] },
          contents: [
            {
              role: "user",
              parts: [{ text: `${data.context}\n\nPregunta de Rosa: ${data.question.trim()}` }],
            },
          ],
          generationConfig: {
            temperature: 0,
            responseMimeType: "application/json",
            thinkingConfig: { thinkingLevel: "low" },
          },
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      },
    );
    if (!upstream.ok) throw new Error(`http_${upstream.status}`);

    const body = (await upstream.json().catch(() => null)) as {
      candidates?: { content?: { parts?: { text?: unknown }[] } }[];
      usageMetadata?: {
        promptTokenCount?: number;
        candidatesTokenCount?: number;
        thoughtsTokenCount?: number;
      };
    } | null;
    const text = body?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (typeof text !== "string") throw new Error("malformed_upstream");
    let parsed: { answerEs?: unknown; citations?: unknown };
    try {
      parsed = JSON.parse(text) as typeof parsed;
    } catch {
      throw new Error("malformed_upstream");
    }

    const usage = {
      model,
      tokensIn: Number(body?.usageMetadata?.promptTokenCount ?? 0),
      // Thinking tokens are billed as output (R24).
      tokensOut:
        Number(body?.usageMetadata?.candidatesTokenCount ?? 0) +
        Number(body?.usageMetadata?.thoughtsTokenCount ?? 0),
      latencyMs: Date.now() - t0,
    };
    // One run-ledger line per call. Never the question, the files or keys.
    console.log(
      JSON.stringify({
        promptId: data.promptId,
        promptHash: data.promptHash,
        temperature: 0,
        ...usage,
      }),
    );
    return {
      answerEs: typeof parsed.answerEs === "string" ? parsed.answerEs.slice(0, 400) : "",
      citations: citationsOf(parsed.citations),
      usage,
    };
  });
