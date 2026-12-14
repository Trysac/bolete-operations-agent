import type { DecisionStatus } from "./app-state";

/** Items still awaiting a decision (no status, or explicitly pending). */
export function countPending(
  ids: string[],
  decisions: Record<string, DecisionStatus>,
  prefix: string,
) {
  return ids.filter((id) => (decisions[`${prefix}${id}`] ?? "pendiente") === "pendiente").length;
}
