import { useSyncExternalStore } from "react";

type AppState = { usingSampleData: boolean };

let state: AppState = { usingSampleData: false };
const listeners = new Set<() => void>();

export function setUsingSampleData(value: boolean) {
  state = { ...state, usingSampleData: value };
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

const serverState: AppState = { usingSampleData: false };

export function useAppState() {
  return useSyncExternalStore(subscribe, () => state, () => serverState);
}
