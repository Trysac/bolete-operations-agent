import { requestKey } from "./key";
import {
  NoRecordingError,
  type ModelClient,
  type ModelRequest,
  type ModelResponse,
  type Recording,
} from "./types";

/**
 * Demo adapter: answers only from recordings, keyed by prompt id and the hash of the canonical
 * request payload. Any other request is a typed `no_recording` error, never an invented answer.
 */
export function createReplayClient(recordings: readonly Recording[]): ModelClient {
  const byKey = new Map(recordings.map((r) => [`${r.promptId}@${r.key}`, r]));
  return {
    mode: "demo",
    async generate(req: ModelRequest): Promise<ModelResponse> {
      const hit = byKey.get(await requestKey(req.promptId, req.payload));
      if (!hit) throw new NoRecordingError();
      return { text: hit.text, usage: { ...hit.usage } };
    },
  };
}
