import { describe, expect, it } from "vitest";
import { findCandidates, parseChatExport, parseSheetCsv } from "@/engine";
import { addAlias, getAppState, removeAlias, resetDemo, setLedger } from "@/lib/app-state";

// Fictional data only (Distribuidora Andina).
const csv = "sku,producto,stock,cliente,pedido\nLEC-400,Leche Evaporada 400g,30,Bodega Sur,24\n";
const chat = [
  "26/11/2026, 9:00 - Celia: Sur confirma lo de siempre para el lunes.",
  "26/11/2026, 9:05 - Don Lucho: Mándame 30 el lunes, porfa.",
  "26/11/2026, 9:10 - Celia: Mañana llueve.",
].join("\n");

describe("client aliases (R26)", () => {
  const msgs = parseChatExport(chat);
  const rows = parseSheetCsv(csv);

  it("finds nothing for a nickname without an alias", () => {
    expect(findCandidates(msgs, rows)).toEqual([]);
  });

  it("matches a nickname in the text and a client by author", () => {
    const pairs = findCandidates(msgs, rows, {
      aliases: { Sur: "Bodega Sur", "Don Lucho": "bodega sur" },
    });
    const byLine = Object.fromEntries(
      pairs.map((p) => [msgs.find((m) => m.id === p.messageId)!.lineNo, p]),
    );
    expect(Object.keys(byLine).map(Number).sort()).toEqual([1, 2]);
    expect(byLine[1]).toMatchObject({ rowNo: 2, matchedOn: "client", alias: "Sur = Bodega Sur" });
    expect(byLine[2]).toMatchObject({
      rowNo: 2,
      matchedOn: "client",
      alias: "Don Lucho = Bodega Sur",
    });
  });

  it("ignores an alias for a client the sheet does not have", () => {
    expect(findCandidates(msgs, rows, { aliases: { Sur: "Bodega Norte" } })).toEqual([]);
  });

  it("keeps aliases across reviews and removes one", () => {
    resetDemo();
    addAlias("Sur", "Bodega Sur");
    addAlias("  ", "Bodega Sur");
    setLedger({ source: "live", items: [] });
    expect(getAppState().aliases).toEqual({ Sur: "Bodega Sur" });
    removeAlias("Sur");
    expect(getAppState().aliases).toEqual({});
  });
});
