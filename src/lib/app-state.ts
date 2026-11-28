import { useSyncExternalStore } from "react";
import { ledger as seedLedger } from "@/data/ledger";
import type { UiLedger } from "@/lib/detection";

export type DecisionStatus = "pendiente" | "aprobado" | "descartado" | "asignado" | "pospuesto";

export type AppState = {
  usingSampleData: boolean;
  onboardingCompleted: boolean;
  files: { chat: string; stock: string };
  /** Approval state per item key, e.g. "pedido:c-m11-2", "regla:r-bs-2", "inicio:p-1". */
  decisions: Record<string, DecisionStatus>;
  /** Result of the last detection run on the user's files; null means the seeded sample ledger. */
  ledger: UiLedger | null;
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
  ledger: null,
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
    const { justOnboarded: _transient, detecting: _running, ...persisted } = state;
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
  update({
    ledger: result,
    detecting: false,
    usingSampleData: result === null || result.source === "sample",
  });
}
export function markJustOnboarded(value: boolean) {
  update({ justOnboarded: value });
}
export function setDecision(key: string, status: DecisionStatus) {
  update({ decisions: { ...state.decisions, [key]: status } });
}
export function resetDemo() {
  if (typeof window !== "undefined") window.localStorage.removeItem(STORAGE_KEY);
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
    live: Boolean(live),
    detecting: s.detecting,
    emptyMessage: live?.emptyMessage,
    fellBack: s.ledger?.source === "sample",
  };
}
