import type { Recording } from "@/lib/model/types";

// Static, eager import: the recordings are bundled, so demo mode works on Workers (no fs).
const files = import.meta.glob<Recording>("./*.json", { eager: true, import: "default" });

/** Hand-authored demo recordings. Regenerate their keys with `npm run demo:record`. */
export const demoRecordings: Recording[] = Object.values(files);
