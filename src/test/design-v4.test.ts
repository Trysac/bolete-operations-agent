import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ledger, tierLabels } from "@/data/ledger";
import { sourceNodes } from "@/data/onboarding";
import {
  confidenceReason,
  connectedNodes,
  kindLabel,
  kpis,
  outcomeChips,
  promiseLine,
  reglasTitle,
  spanishDates,
  rowActions,
} from "@/lib/design";

const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );

describe("design pass (T38, R41, ADR-003)", () => {
  it("labels each contradiction kind for the item chip", () => {
    expect(kindLabel("stock_short")).toBe("Stock corto");
    expect(kindLabel("date_conflict")).toBe("Fecha");
    expect(kindLabel("qty_mismatch")).toBe("Cantidad");
    expect(kindLabel("price_mismatch")).toBe("Precio");
    expect(kindLabel("address_mismatch")).toBe("Dirección");
  });

  it("replaces the tier jargon with Rosa's words", () => {
    expect(tierLabels.azul).toBe("Se puede deshacer");
    expect(tierLabels.rojo).toBe("Necesita tu aprobación");
  });

  it("gives suppliers their own row actions", () => {
    expect(rowActions("supplier")).toEqual(["Escribir al proveedor", "Asignar", "Posponer"]);
    expect(rowActions("rule")).toEqual(["Reconfirmar", "Asignar", "Posponer"]);
    expect(rowActions("owner")).toEqual(["Aprobar", "Asignar", "Posponer"]);
  });

  it("explains the confidence label in one line", () => {
    for (const c of ["verificado", "supuesto", "no_revisado"] as const) {
      const r = confidenceReason(c);
      expect(r.length).toBeGreaterThan(10);
      expect(r).not.toContain("\n");
    }
  });

  it("builds the KPI strip from the items and the also-seen counts", () => {
    const k = kpis(ledger, { promises: [1, 2], overdue: [1], oversold: [] });
    expect(k.contradictions).toBe(ledger.length);
    expect(k.promises).toBe(2);
    expect(k.overdue).toBe(1);
    expect(k.oversold).toBe(0);
    expect(k.atRisk === null || k.atRisk > 0).toBe(true);
  });

  it("shows ISO dates inside sentences as vie 27/11", () => {
    expect(spanishDates("la planilla promete la entrega el 2026-11-30.")).toBe(
      "la planilla promete la entrega el lun 30/11.",
    );
    expect(spanishDates("sin fecha")).toBe("sin fecha");
  });

  it("titles the rules page with the selected client", () => {
    expect(reglasTitle("Bodega Sur")).toBe("¿Cómo atiendo a Bodega Sur?");
  });

  it("opens onboarding with the promise and three outcome chips", () => {
    expect(promiseLine).toBe(
      "Cruzo tu chat de WhatsApp con tu planilla y te digo qué pedido va a fallar, con la línea y la fila.",
    );
    expect(outcomeChips).toEqual(["contradicciones citadas", "S/ en riesgo", "borradores listos"]);
  });

  it("marks sources that were not uploaded as to connect", () => {
    const some = connectedNodes({ chat: "a.txt", stock: "b.csv" });
    expect(some["Pedidos"]).toBe(true);
    expect(some["Stock"]).toBe(true);
    expect(some["Proveedores"]).toBe(false);
    expect(Object.keys(some).sort()).toEqual(sourceNodes.map((n) => n.name).sort());
    const none = connectedNodes({ chat: "", stock: "" });
    expect(Object.values(none).every((v) => !v)).toBe(true);
  });

  it("keeps banned words, exclamation marks and em dashes out of the UI", () => {
    const files = walk(join(process.cwd(), "src")).filter(
      (f) =>
        /[\\/](routes|components|data)[\\/]/.test(f) &&
        /\.tsx?$/.test(f) &&
        !/routeTree|[\\/]ui[\\/]/.test(f),
    );
    for (const f of files) {
      const text = readFileSync(f, "utf8");
      expect(text, f).not.toMatch(/Home de Celia|Human OS|cliente X/);
      expect(text, f).not.toMatch(/—/);
      // Exclamation inside a string or JSX text, not a JS operator.
      expect(text, f).not.toMatch(/[A-Za-zÁ-ú]!(?=["'`<\s])(?!=)/);
    }
  });
});
