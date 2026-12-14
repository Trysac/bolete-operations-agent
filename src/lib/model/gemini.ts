import type { ModelClient, ModelRequest, ModelResponse } from "./types";

export const DEFAULT_MODEL = "gemini-3.8-flash";
const TIMEOUT_MS = 28_000;

/** Live adapter: the key comes only from the server env and is never logged. */
export function createGeminiClient(opts: {
  apiKey: string;
  model?: string;
  fetchImpl?: typeof fetch;
}): ModelClient {
  const model = opts.model || DEFAULT_MODEL;
  const doFetch = opts.fetchImpl ?? fetch;
  return {
    mode: "live",
    async generate(req: ModelRequest): Promise<ModelResponse> {
      const t0 = Date.now();
      const upstream = await doFetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: { "content-type": "application/json", "x-goog-api-key": opts.apiKey },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: req.system }] },
            contents: [{ role: "user", parts: [{ text: req.user }] }],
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
      return {
        text,
        usage: {
          model,
          tokensIn: Number(body?.usageMetadata?.promptTokenCount ?? 0),
          // Thinking tokens are billed as output (R24).
          tokensOut:
            Number(body?.usageMetadata?.candidatesTokenCount ?? 0) +
            Number(body?.usageMetadata?.thoughtsTokenCount ?? 0),
          latencyMs: Date.now() - t0,
        },
      };
    },
  };
}
