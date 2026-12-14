import type { Usage } from "../../engine/types";

/** "live" calls Gemini; "demo" replays bundled recordings and never touches the network. */
export type AiMode = "live" | "demo";

/**
 * What an adapter needs to answer. `system` and `user` are what Gemini receives; `payload` is the
 * canonical request (the user data without prompt framing) that keys a recording.
 */
export type ModelRequest = {
  promptId: string;
  system: string;
  user: string;
  payload: unknown;
};

export type ModelResponse = { text: string; usage: Usage };

/** The one port both server functions talk to. */
export interface ModelClient {
  readonly mode: AiMode;
  generate(req: ModelRequest): Promise<ModelResponse>;
}

/** Demo mode has no recording for this exact request. The UI falls back to the rules. */
export class NoRecordingError extends Error {
  readonly code = "no_recording";
  constructor() {
    super("no_recording");
    this.name = "NoRecordingError";
  }
}

/** A recorded model answer. `key` comes from `requestKey(promptId, payload)`. */
export type Recording = {
  recordedBy: string;
  promptId: string;
  key: string;
  /** What the recording answers, in plain words. Not used for lookup. */
  note?: string;
  text: string;
  usage: Usage;
};
