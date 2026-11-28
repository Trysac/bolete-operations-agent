import {
  detectContradictions,
  findCandidates,
  hashPrompt,
  parseChatExport,
  parseSheetCsv,
  type LlmPort,
} from "@/engine";
import promptText from "@/engine/contradiction-v1.md?raw";
import type { Contradiction } from "@/data/ledger";
import { toUiItem } from "@/lib/to-ui";

export type UiLedger = {
  source: "live" | "sample";
  items: Contradiction[];
  emptyMessage?: string;
  fallbackReason?: string;
};

const sample = (reason: string): UiLedger => ({
  source: "sample",
  items: [],
  fallbackReason: reason,
});

/** Parse both files in the browser, send only candidate pairs to the LLM, fall back to sample data. */
export async function runDetection(
  chatText: string,
  csvText: string,
  llm: LlmPort,
): Promise<UiLedger> {
  let msgs, rows;
  try {
    msgs = parseChatExport(chatText);
    rows = parseSheetCsv(csvText);
  } catch {
    return sample("unreadable_files");
  }
  if (msgs.length === 0 || rows.length === 0) return sample("unreadable_files");

  const pairs = findCandidates(msgs, rows);
  const promptHash = await hashPrompt(promptText);
  const res = await detectContradictions(
    pairs,
    msgs,
    rows,
    llm,
    { items: [] },
    { promptId: "contradiction-v1", promptHash, timeoutMs: 30_000 },
  );
  if (res.source === "sample") return sample(res.fallbackReason ?? "error");
  return {
    source: "live",
    items: res.items.slice(0, res.shown).map(toUiItem),
    ...(res.emptyMessageEs ? { emptyMessage: res.emptyMessageEs } : {}),
  };
}
