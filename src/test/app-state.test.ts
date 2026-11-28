import { describe, expect, it } from "vitest";
import {
  addAskSpend,
  dismissItem,
  getAppState,
  resetDemo,
  restoreItem,
  setDecision,
  setDraft,
  setLedger,
  setSheetLink,
} from "@/lib/app-state";

describe("app state", () => {
  it("clears pedido decisions and edited drafts when a new result arrives", () => {
    resetDemo();
    setDecision("pedido:c-m1-2", "aprobado");
    setDecision("regla:r-bs-2", "aprobado");
    setDraft("c-m1-2", "editado");
    setLedger({ source: "live", items: [] });
    expect(getAppState().decisions).toEqual({ "regla:r-bs-2": "aprobado" });
    expect(getAppState().drafts).toEqual({});
  });
});

describe("v3 state (R22, R24, R25)", () => {
  it("dismisses an item key across new results and undoes it", () => {
    resetDemo();
    dismissItem("stock_short|ace-900|bodega sur");
    setLedger({ source: "live", items: [] });
    expect(getAppState().dismissed).toEqual(["stock_short|ace-900|bodega sur"]);
    restoreItem("stock_short|ace-900|bodega sur");
    expect(getAppState().dismissed).toEqual([]);
  });
  it("adds question usage and resets it on a new review", () => {
    resetDemo();
    addAskSpend({ tokensIn: 10, tokensOut: 2, latencyMs: 100 });
    addAskSpend({ tokensIn: 5, tokensOut: 1, latencyMs: 50 });
    expect(getAppState().askSpend).toEqual({
      tokensIn: 15,
      tokensOut: 3,
      latencyMs: 150,
      calls: 2,
    });
    setLedger({ source: "live", items: [] });
    expect(getAppState().askSpend).toBeNull();
  });
  it("keeps the Sheets link the sheet was read from", () => {
    resetDemo();
    setSheetLink("https://docs.google.com/spreadsheets/d/abc/edit");
    expect(getAppState().sheetLink).toBe("https://docs.google.com/spreadsheets/d/abc/edit");
  });
});
