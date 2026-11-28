import type { Contradiction } from "@/data/ledger";

/**
 * R18: compare this review with the previous upload. An item is the same contradiction when its
 * kind, SKU and client match; chat line and wording may change between exports.
 */

export type Snapshot = { at: string; items: Contradiction[] };
export type Comparison = {
  nuevas: Contradiction[];
  siguen: Contradiction[];
  resueltas: Contradiction[];
};

const norm = (s: string | undefined) => (s ?? "").toLowerCase().trim();

export const itemKey = (c: Contradiction) =>
  `${c.kind}|${norm(c.sheet.sku)}|${norm(c.sheet.cliente)}`;

/** Null when there is no previous review to compare with. */
export function compareRuns(
  prev: Contradiction[] | null,
  curr: Contradiction[],
): Comparison | null {
  if (!prev) return null;
  const before = new Set(prev.map(itemKey));
  const now = new Set(curr.map(itemKey));
  return {
    nuevas: curr.filter((c) => !before.has(itemKey(c))),
    siguen: curr.filter((c) => before.has(itemKey(c))),
    resueltas: prev.filter((c) => !now.has(itemKey(c))),
  };
}
