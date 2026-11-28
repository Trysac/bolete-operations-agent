import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it } from "vitest";
import { Citations } from "@/components/ledger/Citations";
import { ledger } from "@/data/ledger";
import { routeTree } from "@/routeTree.gen";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const read = (...p: string[]) => readFileSync(join(process.cwd(), ...p), "utf8");

describe("responsive and keyboard (T35, R38)", () => {
  it("does not force a desktop minimum width on the page", () => {
    expect(read("src", "styles.css")).not.toMatch(/min-width:\s*1\d{3}px/);
  });

  it("gives every page gutter a small-screen value, not a bare px-10", () => {
    const dir = join(process.cwd(), "src", "routes");
    const files = [
      ...readdirSync(dir).map((f) => join(dir, f)),
      ...readdirSync(join(dir, "_shell")).map((f) => join(dir, "_shell", f)),
    ].filter((f) => f.endsWith(".tsx"));
    for (const f of files) {
      expect(readFileSync(f, "utf8"), f).not.toMatch(/(?<![:\w-])px-10\b/);
    }
  });

  it("stacks the chat and sheet citations on a narrow screen", () => {
    const el = document.createElement("div");
    const root = createRoot(el);
    act(() => root.render(createElement(Citations, { item: ledger[0]! })));
    const grid = el.firstElementChild!;
    expect(grid.className).toContain("grid-cols-1");
    expect(grid.className).toContain("md:grid-cols-2");
    act(() => root.unmount());
  });

  it("has a skip link, a labelled menu button and a focusable main in the shell", async () => {
    const history = createMemoryHistory({ initialEntries: ["/inicio"] });
    const router = createRouter({
      routeTree,
      history,
      context: { queryClient: new QueryClient() },
    });
    await router.load();
    const el = document.createElement("div");
    document.body.append(el);
    const root = createRoot(el);
    await act(async () => root.render(createElement(RouterProvider, { router })));
    const skip = el.querySelector('a[href="#contenido"]');
    expect(skip?.textContent).toBe("Saltar al contenido");
    const menu = el.querySelector("button[aria-controls='menu-principal']");
    expect(menu?.getAttribute("aria-label")).toBe("Abrir menú");
    expect(menu?.getAttribute("aria-expanded")).toBe("false");
    const main = el.querySelector("main#contenido");
    expect(main?.getAttribute("tabindex")).toBe("-1");
    await act(async () => root.unmount());
    el.remove();
  });

  const mount = async (path: string) => {
    const history = createMemoryHistory({ initialEntries: [path] });
    const router = createRouter({
      routeTree,
      history,
      context: { queryClient: new QueryClient() },
    });
    await router.load();
    const el = document.createElement("div");
    document.body.append(el);
    const root = createRoot(el);
    await act(async () => root.render(createElement(RouterProvider, { router })));
    return {
      el,
      done: async () => {
        await act(async () => root.unmount());
        el.remove();
      },
    };
  };

  it("lets the onboarding header wrap and hides step names on a phone", async () => {
    const { el, done } = await mount("/onboarding");
    const header = el.querySelector("header")!;
    expect(header.className).toContain("flex-wrap");
    expect(header.children[1]!.className).toContain("flex-wrap");
    const names = [...el.querySelectorAll('ol[aria-label="Progreso"] li > span:last-child')];
    expect(names.length).toBeGreaterThan(0);
    for (const n of names) expect(n.className).toContain("sr-only sm:not-sr-only");
    // A flex input keeps its intrinsic width unless min-w-0; that pushed "Enviar" off a phone.
    expect(el.querySelector('input[aria-label="Tu respuesta"]')!.className).toContain("min-w-0");
    await done();
  });

  it("writes Inicio dates in Spanish, never ISO (ADR-003 D7)", async () => {
    const { el, done } = await mount("/inicio");
    expect(el.textContent).not.toMatch(/[0-9]{4}-[0-9]{2}-[0-9]{2}/);
    await done();
  });
});
