import { createServerFn } from "@tanstack/react-start";
import { hashPrompt, type ClassifyRequest, type ClassifyResponse } from "@/engine";
import { contradictionPrompt } from "@/lib/prompts";

const DEFAULT_MODEL = "gemini-3.8-flash";
const TIMEOUT_MS = 28_000;

function isRequest(x: unknown): x is ClassifyRequest {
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

/** Ports `app/functions/classify.ts` of the Bolete repo. The key comes only from the server env. */
export const classifyPairs = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => {
    if (!isRequest(data)) throw new Error("Cuerpo inválido");
    return data;
  })
  .handler(async ({ data }): Promise<ClassifyResponse> => {
    const apiKey = process.env["GEMINI_API_KEY"];
    if (!apiKey) throw new Error("missing_key");
    const promptText = contradictionPrompt(data.promptId);
    if (!promptText || data.promptHash !== (await hashPrompt(promptText))) {
      throw new Error("prompt_mismatch");
    }

    const model = process.env["GEMINI_MODEL"] || DEFAULT_MODEL;
    const t0 = Date.now();
    const upstream = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: promptText }] },
          contents: [{ role: "user", parts: [{ text: JSON.stringify({ pairs: data.pairs }) }] }],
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

    const usage = {
      model,
      tokensIn: Number(body?.usageMetadata?.promptTokenCount ?? 0),
      // Thinking tokens are billed as output (R24).
      tokensOut:
        Number(body?.usageMetadata?.candidatesTokenCount ?? 0) +
        Number(body?.usageMetadata?.thoughtsTokenCount ?? 0),
      latencyMs: Date.now() - t0,
    };
    // One run-ledger line per call. Never chat text or keys.
    console.log(
      JSON.stringify({
        promptId: data.promptId,
        promptHash: data.promptHash,
        temperature: 0,
        ...usage,
      }),
    );
    return { text, usage };
  });
