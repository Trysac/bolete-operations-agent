import { useSyncExternalStore } from "react";

export type AppState = {
  usingSampleData: boolean;
  onboardingCompleted: boolean;
  files: { chat: string; stock: string };
};

const initial: AppState = { usingSampleData: false, onboardingCompleted: false, files: { chat: "", stock: "" } };
let state: AppState = initial;
const listeners = new Set<() => void>();

function update(patch: Partial<AppState>) {
  state = { ...state, ...patch };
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
export function getAppState() {
  return state;
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useAppState() {
  return useSyncExternalStore(subscribe, () => state, () => initial);
}
