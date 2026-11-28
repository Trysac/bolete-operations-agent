import { useSyncExternalStore } from "react";
import { ledger as seedLedger } from "@/data/ledger";
import type { UiLedger } from "@/lib/detection";
import type { Snapshot } from "@/lib/history";
import seedChat from "@/data/seed/andina-chat.txt?raw";
import seedStock from "@/data/seed/andina-stock.csv?raw";

export type DecisionStatus = "pendiente" | "aprobado" | "descartado" | "asignado" | "pospuesto";

export type AppState = {
  usingSampleData: boolean;
  onboardingCompleted: boolean;
  files: { chat: string; stock: string; chatSummary?: string; stockSummary?: string };
  /** Approval state per item key, e.g. "pedido:c-m11-2", "regla:r-bs-2", "inicio:p-1". */
  decisions: Record<string, DecisionStatus>;
  /** Drafts Rosa edited before approving, by item id. */
  drafts: Record<string, string>;
  /** Result of the last detection run on the user's files; null means the seeded sample ledger. */
  ledger: UiLedger | null;
  /** When the live ledger above was found (ISO time). */
  ledgerAt: string | null;
  /** R18: the live review before the current one, to say what is new, open or resolved. */
  previous: Snapshot | null;
  /** Text of the files last read, for open promises, money and Ask Bolete. Null = the seed. */
  sources: { chat: string; stock: string } | null;
  /** Transient: a detection run is in flight. Not persisted. */
  detecting: boolean;
  /** Transient: play the brain-forming transition once on the next X-ray visit. Not persisted. */
  justOnboarded: boolean;
};

const STORAGE_KEY = "bolete-demo-v1";
const initial: AppState = {
  usingSampleData: false,
  onboardingCompleted: false,
  files: { chat: "", stock: "" },
  decisions: {},
  drafts: {},
  ledger: null,
  ledgerAt: null,
  previous: null,
  sources: null,
  detecting: false,
  justOnboarded: false,
};

function read(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return initial;
    const saved = JSON.parse(raw) as Partial<AppState>;
    return { ...initial, ...saved, detecting: false, justOnboarded: false };
  } catch {
    return initial;
  }
}

let state: AppState = typeof window === "undefined" ? initial : read();
const listeners = new Set<() => void>();

function update(patch: Partial<AppState>) {
  state = { ...state, ...patch };
  if (typeof window !== "undefined") {
    const { justOnboarded: _transient, detecting: _running, sources, ...rest } = state;
    // Large exports stay in memory only; localStorage holds about 5 MB.
    const small = sources && sources.chat.length + sources.stock.length < 400_000;
    const persisted = { ...rest, sources: small ? sources : null };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
    } catch {
      /* storage unavailable: keep in memory */
    }
  }
  listeners.forEach((l) => l());
}

export function setUsingSampleData(value: boolean) {
  update({ usingSampleData: value });
}
export function setLoadedFiles(files: AppState["files"]) {
  update({ files });
}
export function completeOnboarding() {
  if (!state.onboardingCompleted) update({ onboardingCompleted: true });
}
export function setDetecting(value: boolean) {
  update({ detecting: value });
}
/** Store a detection result; sample results also switch the data-source badge. */
export function setLedger(result: UiLedger | null) {
  // Item ids repeat across runs (c-m11-2), so decisions and edits on pedidos start fresh.
  const decisions = Object.fromEntries(
    Object.entries(state.decisions).filter(([k]) => !k.startsWith("pedido:")),
  );
  const now = new Date().toISOString();
  const old = state.ledger?.source === "live" ? state.ledger : null;
  const isLive = result?.source === "live";
  // Only a live review replacing a live one moves it to "previous"; a fallback leaves it as it was.
  const previous =
    isLive && old
      ? { at: state.ledgerAt ?? now, items: [...old.items, ...(old.more ?? [])] }
      : state.previous;
  update({
    ledger: result,
    ledgerAt: isLive ? now : null,
    previous,
    decisions,
    drafts: {},
    detecting: false,
    usingSampleData: result === null || result.source === "sample",
  });
}
export function setSources(sources: AppState["sources"]) {
  update({ sources });
}
export function markJustOnboarded(value: boolean) {
  update({ justOnboarded: value });
}
export function setDecision(key: string, status: DecisionStatus) {
  update({ decisions: { ...state.decisions, [key]: status } });
}
export function setDraft(id: string, text: string) {
  update({ drafts: { ...state.drafts, [id]: text } });
}
export function resetDemo() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* storage unavailable: nothing to clear */
  }
  state = initial;
  listeners.forEach((l) => l());
}
export function getAppState() {
  return state;
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useAppState() {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => initial,
  );
}

/** Items to show: live detection results, or the seeded sample ledger. */
export function useLedger() {
  const s = useAppState();
  const live = s.ledger?.source === "live" ? s.ledger : null;
  return {
    items: live ? live.items : seedLedger,
    more: live?.more ?? [],
    run: live?.run,
    live: Boolean(live),
    detecting: s.detecting,
    emptyMessage: live?.emptyMessage,
    fellBack: s.ledger?.source === "sample",
  };
}

/** The chat and sheet text behind what is shown: the user's files, or the fictional seed. */
export function useSources() {
  const s = useAppState();
  return s.sources ?? { chat: seedChat, stock: seedStock };
}
