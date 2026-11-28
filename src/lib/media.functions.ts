import { createServerFn } from "@tanstack/react-start";
import { hashPrompt, type Usage } from "@/engine";
import promptText from "@/engine/media-v1.md?raw";

const DEFAULT_MODEL = "gemini-3.8-flash";
const TIMEOUT_MS = 28_000;
const MIMES = new Set([
  "audio/ogg",
  "audio/mp4",
  "audio/mpeg",
  "audio/aac",
  "image/jpeg",
  "image/png",
  "image/webp",
]);
/** 4 MB of bytes as base64. */
const MAX_BASE64 = Math.ceil(4_000_000 / 3) * 4;

export type MediaRequest = {
  promptId: string;
  promptHash: string;
  mime: string;
  base64: string;
};
export type MediaResponse = { textEs: string; usage: Usage };

function isRequest(x: unknown): x is MediaRequest {
  const r = x as MediaRequest | null;
  return (
    !!r &&
    typeof r.promptId === "string" &&
    typeof r.promptHash === "string" &&
    typeof r.mime === "string" &&
    MIMES.has(r.mime) &&
    typeof r.base64 === "string" &&
    r.base64.length <= MAX_BASE64
  );
}

/** R17: one voice note or photo to text. The key comes only from the server env. */
export const transcribeMedia = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => {
    if (!isRequest(data)) throw new Error("Cuerpo inválido");
    return data;
  })
  .handler(async ({ data }): Promise<MediaResponse> => {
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
            { role: "user", parts: [{ inlineData: { mimeType: data.mime, data: data.base64 } }] },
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
    let textEs = "";
    try {
      const parsed = JSON.parse(text) as { textEs?: unknown };
      if (typeof parsed.textEs === "string") textEs = parsed.textEs.slice(0, 600);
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
    // One run-ledger line per call. Never the file, its text or keys.
    console.log(
      JSON.stringify({
        promptId: data.promptId,
        promptHash: data.promptHash,
        mime: data.mime,
        temperature: 0,
        ...usage,
      }),
    );
    return { textEs, usage };
  });
