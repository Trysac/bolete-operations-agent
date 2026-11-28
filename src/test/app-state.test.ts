import { describe, expect, it } from "vitest";
import { getAppState, resetDemo, setDecision, setDraft, setLedger } from "@/lib/app-state";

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
