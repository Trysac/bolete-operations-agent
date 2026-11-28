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
});
