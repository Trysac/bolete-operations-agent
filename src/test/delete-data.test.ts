import { beforeAll, describe, expect, it } from "vitest";
import { deleteMyData, getAppState, setDecision, setLedger, setSources } from "@/lib/app-state";

/** The jsdom here has no Web Storage, so the test brings a Map-backed one. */
function memoryStorage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, String(v)),
    removeItem: (k: string) => void m.delete(k),
    clear: () => m.clear(),
  };
}

beforeAll(() => {
  for (const name of ["localStorage", "sessionStorage"] as const) {
    Object.defineProperty(window, name, { configurable: true, value: memoryStorage() });
  }
});

describe("Borrar mis datos (T34, R37)", () => {
  it("removes every Bolete key and the in-memory state, and keeps other sites' keys", async () => {
    window.localStorage.setItem("bolete-other-future", "x");
    window.sessionStorage.setItem("bolete-session", "x");
    window.localStorage.setItem("not-ours", "keep");
    setDecision("pedido:c-m1-2", "aprobado");
    setSources({ chat: "hola", stock: "sku,stock" });
    setLedger({ source: "live", items: [] });
    expect(window.localStorage.getItem("bolete-demo-v1")).not.toBeNull();

    await deleteMyData();

    expect(window.localStorage.getItem("bolete-demo-v1")).toBeNull();
    expect(window.localStorage.getItem("bolete-other-future")).toBeNull();
    expect(window.sessionStorage.getItem("bolete-session")).toBeNull();
    expect(window.localStorage.getItem("not-ours")).toBe("keep");
    const s = getAppState();
    expect(s.sources).toBeNull();
    expect(s.ledger).toBeNull();
    expect(s.decisions).toEqual({});
    expect(s.onboardingCompleted).toBe(false);
    // The reset itself must not write the state back.
    expect(window.localStorage.getItem("bolete-demo-v1")).toBeNull();
  });
});
