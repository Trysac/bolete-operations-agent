import { createGeminiClient } from "./gemini";
import { createReplayClient } from "./replay";
import type { AiMode, ModelClient, Recording } from "./types";

export type ModelEnv = {
  BOLETE_AI_MODE?: string | undefined;
  GEMINI_API_KEY?: string | undefined;
  GEMINI_MODEL?: string | undefined;
};

/** The server env, read at call time so Workers and Node both work. */
export function readEnv(): ModelEnv {
  const e = typeof process !== "undefined" ? process.env : {};
  return {
    BOLETE_AI_MODE: e["BOLETE_AI_MODE"],
    GEMINI_API_KEY: e["GEMINI_API_KEY"],
    GEMINI_MODEL: e["GEMINI_MODEL"],
  };
}

/**
 * BOLETE_AI_MODE=live|demo wins. Unset (or anything else): live when GEMINI_API_KEY is set, else
 * demo. `live` without a key is not downgraded here; createModelClient fails with missing_key.
 */
export function resolveMode(env: ModelEnv): AiMode {
  const asked = env.BOLETE_AI_MODE?.trim().toLowerCase();
  if (asked === "live" || asked === "demo") return asked;
  return env.GEMINI_API_KEY ? "live" : "demo";
}

export function createModelClient(
  env: ModelEnv,
  recordings: readonly Recording[],
  fetchImpl?: typeof fetch,
): ModelClient {
  if (resolveMode(env) === "demo") return createReplayClient(recordings);
  if (!env.GEMINI_API_KEY) throw new Error("missing_key");
  return createGeminiClient({
    apiKey: env.GEMINI_API_KEY,
    ...(env.GEMINI_MODEL ? { model: env.GEMINI_MODEL } : {}),
    ...(fetchImpl ? { fetchImpl } : {}),
  });
}
