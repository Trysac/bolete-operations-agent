import { useSyncExternalStore } from "react";
import { ledger as seedLedger } from "@/data/ledger";
import type { UiLedger } from "@/lib/detection";
import { applyDismissed, type Snapshot } from "@/lib/history";
import type { AskSpend } from "@/lib/pricing";
import { addReview, reviewEntry, type ReviewEntry } from "@/lib/review-history";
import seedChat from "@/data/seed/andina-chat.txt?raw";
import seedStock from "@/data/seed/andina-stock.csv?raw";
import { sampleFiles } from "@/data/onboarding";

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
  /** R28: chatName and extraChats when one review read several chat exports. */
  sources: {
    chat: string;
    stock: string;
    chatName?: string;
    extraChats?: { name: string; text: string }[];
  } | null;
  /** R22: item keys Rosa marked as not a contradiction; kept across reviews. */
  dismissed: string[];
  /** R24: Ask Bolete calls since the last review. */
  askSpend: AskSpend | null;
  /** R26: client nicknames, e.g. { Sur: "Bodega Sur" }; kept across reviews. */
  aliases: Record<string, string>;
  /** R25: the Google Sheets link the sheet was read from, to read it again. */
  sheetLink: string | null;
  /** R34: the last 30 live reviews, oldest first. */
  reviews: ReviewEntry[];
  /** Transient: a detection run is in flight. Not persisted. */
  detecting: boolean;
  /** Transient: play the brain-forming transition once on the next X-ray visit. Not persisted. */
  justOnboarded: boolean;
  /** Transient: R42 guided demo step (0-based), or null when no tour runs. Not persisted. */
  tourStep: number | null;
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
  dismissed: [],
  askSpend: null,
  aliases: {},
  sheetLink: null,
  reviews: [],
  detecting: false,
  justOnboarded: false,
  tourStep: null,
};

function read(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return initial;
    const saved = JSON.parse(raw) as Partial<AppState>;
    return { ...initial, ...saved, detecting: false, justOnboarded: false, tourStep: null };
  } catch {
    return initial;
  }
}

let state: AppState = typeof window === "undefined" ? initial : read();
const listeners = new Set<() => void>();

function update(patch: Partial<AppState>) {
  state = { ...state, ...patch };
  if (typeof window !== "undefined") {
    const {
      justOnboarded: _transient,
      detecting: _running,
      tourStep: _tour,
      sources,
      ...rest
    } = state;
    // Large exports stay in memory only; localStorage holds about 5 MB.
    const extraLength = (sources?.extraChats ?? []).reduce((n, c) => n + c.text.length, 0);
    const small = sources && sources.chat.length + sources.stock.length + extraLength < 400_000;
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
/** Short name of where the review was read from. */
function sourceName(s: AppState) {
  if (s.sheetLink) return "Google Sheets";
  const extra = s.sources?.extraChats?.length ?? 0;
  const base = s.sources?.chatName || "chat";
  return extra > 0 ? `${base} y ${extra} más` : base;
}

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
    reviews:
      isLive && result
        ? addReview(
            state.reviews,
            reviewEntry([...result.items, ...(result.more ?? [])], now, sourceName(state)),
          )
        : state.reviews,
    decisions,
    drafts: {},
    askSpend: isLive ? null : state.askSpend,
    detecting: false,
    usingSampleData: result === null || result.source === "sample",
  });
}
export function setSources(sources: AppState["sources"]) {
  update({ sources });
}
export function dismissItem(key: string) {
  if (!state.dismissed.includes(key)) update({ dismissed: [...state.dismissed, key] });
}
export function restoreItem(key: string) {
  update({ dismissed: state.dismissed.filter((k) => k !== key) });
}
export function addAskSpend(u: { tokensIn: number; tokensOut: number; latencyMs: number }) {
  const a = state.askSpend ?? { tokensIn: 0, tokensOut: 0, latencyMs: 0, calls: 0 };
  update({
    askSpend: {
      tokensIn: a.tokensIn + u.tokensIn,
      tokensOut: a.tokensOut + u.tokensOut,
      latencyMs: a.latencyMs + u.latencyMs,
      calls: a.calls + 1,
    },
  });
}
export function addAlias(alias: string, client: string) {
  const a = alias.trim();
  const c = client.trim();
  if (!a || !c) return;
  update({ aliases: { ...state.aliases, [a]: c } });
}
export function removeAlias(alias: string) {
  const { [alias]: _gone, ...rest } = state.aliases;
  update({ aliases: rest });
}
export function setSheetLink(link: string | null) {
  update({ sheetLink: link });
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
/** R42: play the sample data and open the first tour step. No LLM call. */
export function startTour() {
  setSources(null);
  setSheetLink(null);
  setLedger(null);
  update({
    files: { chat: sampleFiles.chat, stock: sampleFiles.stock },
    onboardingCompleted: true,
    tourStep: 0,
  });
}
export function setTourStep(step: number | null) {
  update({ tourStep: step });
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
/** Keys and caches Bolete owns all start with this prefix. */
const OWN_PREFIX = "bolete";

function removeOwnKeys(store: Storage) {
  const keys = Array.from({ length: store.length }, (_, i) => store.key(i));
  for (const k of keys) if (k?.startsWith(OWN_PREFIX)) store.removeItem(k);
}

/**
 * R37: "Borrar mis datos". Removes every Bolete localStorage and sessionStorage key and cache, and
 * the in-memory state (files, ledger, decisions, aliases). Nothing of the user stays on the device.
 */
export async function deleteMyData() {
  try {
    removeOwnKeys(window.localStorage);
    removeOwnKeys(window.sessionStorage);
  } catch {
    /* storage unavailable: nothing to clear */
  }
  try {
    if (typeof caches !== "undefined") {
      for (const name of await caches.keys())
        if (name.startsWith(OWN_PREFIX)) await caches.delete(name);
    }
  } catch {
    /* no Cache API: nothing to clear */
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
  const shown = applyDismissed(live ? live.items : seedLedger, live?.more ?? [], s.dismissed);
  return {
    items: shown.items,
    more: shown.more,
    hidden: shown.hidden,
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
