import { useState } from "react";
import seedChat from "@/data/seed/andina-chat.txt?raw";
import seedStock from "@/data/seed/andina-stock.csv?raw";
import { sampleFiles } from "@/data/onboarding";
import { DemoBadge } from "@/components/DemoBadge";
import { useAiMode } from "@/lib/ai-mode";
import { runReview } from "@/lib/review";

/**
 * Demo mode only: runs the real pipeline (parse, candidates, classify server function, cited
 * contradictions) on the sample files. The answer is replayed from a recording, not from a model.
 */
export function TryAgentDemo() {
  const mode = useAiMode();
  const [busy, setBusy] = useState(false);
  if (mode !== "demo") return null;
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          setBusy(true);
          void runReview(seedChat, seedStock, [], undefined, {
            chatName: sampleFiles.chat,
          }).finally(() => setBusy(false));
        }}
        className="rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-50"
      >
        {busy ? "Probando…" : "Probar el agente (modo demo)"}
      </button>
      <DemoBadge />
    </div>
  );
}
