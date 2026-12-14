import { useEffect, useState } from "react";
import { getAiMode } from "@/lib/ai-mode.functions";
import type { AiMode } from "@/lib/model/types";

let cached: Promise<AiMode | null> | undefined;

/** Asks the server once which adapter it uses. Null while unknown or if the server is unreachable. */
export function useAiMode(): AiMode | null {
  const [mode, setMode] = useState<AiMode | null>(null);
  useEffect(() => {
    let live = true;
    cached ??= getAiMode()
      .then((r) => r.mode)
      .catch(() => {
        cached = undefined;
        return null;
      });
    void cached.then((m) => live && setMode(m));
    return () => {
      live = false;
    };
  }, []);
  return mode;
}
