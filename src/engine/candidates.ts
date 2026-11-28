import type { CandidatePair, ChatMessage, SheetRow } from "./types";

export function normalize(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9ñ]+/g, " ")
    .trim();
}

function singular(tok: string): string {
  if (tok.length > 3 && tok.endsWith("s")) return tok.slice(0, -1);
  return tok;
}

const tokens = (s: string) => normalize(s).split(" ").filter(Boolean).map(singular);

function hasPhrase(hayTokens: string[], needle: string[]): boolean {
  if (needle.length === 0) return false;
  for (let i = 0; i + needle.length <= hayTokens.length; i++) {
    if (needle.every((t, j) => hayTokens[i + j] === t)) return true;
  }
  return false;
}

export function findCandidates(
  msgs: ChatMessage[],
  rows: SheetRow[],
  opts: { max?: number } = {},
): CandidatePair[] {
  const max = opts.max ?? 40;
  const prepared = rows.map((r) => {
    const sig = tokens(r.product).filter((t) => t.length >= 4 && !/\d/.test(t));
    return {
      r,
      sku: tokens(r.sku),
      sig,
      need: Math.ceil(sig.length / 2),
      client: r.client ? tokens(r.client) : [],
    };
  });
  const ordered = msgs
    .filter((m) => m.kind === "text")
    .slice()
    .sort((a, b) => (a.ts === b.ts ? b.lineNo - a.lineNo : a.ts < b.ts ? 1 : -1));
  const out: CandidatePair[] = [];
  for (const m of ordered) {
    const toks = tokens(m.text);
    const alt = new Set(toks.concat(toks.filter((t) => t.endsWith("e")).map((t) => t.slice(0, -1))));
    for (const p of prepared) {
      let matchedOn: CandidatePair["matchedOn"] | null = null;
      if (p.sku.join("").length >= 2 && hasPhrase(toks, p.sku)) matchedOn = "sku";
      else if (p.sig.length > 0 && p.sig.filter((t) => alt.has(t)).length >= p.need) matchedOn = "product";
      else if (hasPhrase(toks, p.client)) matchedOn = "client";
      if (matchedOn) {
        out.push({ messageId: m.id, rowNo: p.r.rowNo, matchedOn });
        if (out.length >= max) return out;
      }
    }
  }
  return out;
}
