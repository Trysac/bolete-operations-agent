import { createServerFn } from "@tanstack/react-start";
import { currentMode } from "@/lib/model/handlers";
import type { AiMode } from "@/lib/model/types";

/** Which adapter the server would use now, so the UI can label demo answers before any call. */
export const getAiMode = createServerFn({ method: "GET" }).handler(
  async (): Promise<{ mode: AiMode }> => ({ mode: currentMode() }),
);
