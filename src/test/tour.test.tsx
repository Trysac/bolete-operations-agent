import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
import { navItems } from "@/data/organization";
import { getAppState, resetDemo } from "@/lib/app-state";
import { tourSteps } from "@/lib/tour";
import { routeTree } from "@/routeTree.gen";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

async function mount(path: string) {
  const history = createMemoryHistory({ initialEntries: [path] });
  const router = createRouter({ routeTree, history, context: { queryClient: new QueryClient() } });
  await router.load();
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  await act(async () => root.render(createElement(RouterProvider, { router })));
  return { el, router, root };
}

const button = (el: HTMLElement, name: string) =>
  [...el.querySelectorAll("button")].find((b) => b.textContent?.trim() === name);

async function click(b: HTMLElement | undefined) {
  expect(b).toBeDefined();
  await act(async () => b!.click());
}

afterEach(() => {
  act(() => resetDemo());
  document.body.innerHTML = "";
});

describe("guided demo tour (T39, R42)", () => {
  it("has 6 short steps on real routes, in Rosa's words", () => {
    expect(tourSteps).toHaveLength(6);
    const routes = navItems.map((n) => n.to as string);
    for (const s of tourSteps) {
      expect(routes).toContain(s.route);
      expect(`${s.title} ${s.body}`).not.toMatch(/[!¡—]/);
    }
    const total = tourSteps.reduce((n, s) => n + words(s.title) + words(s.body), 0);
    expect(total).toBeLessThanOrEqual(170);
  });

  it("starts from onboarding with sample data and walks the steps", async () => {
    const { el, router, root } = await mount("/onboarding");
    await click(button(el, "Ver demo de 1 minuto"));
    expect(getAppState().usingSampleData).toBe(true);
    expect(router.state.location.pathname).toBe(tourSteps[0]!.route);
    const panel = () => el.querySelector('[role="dialog"][aria-label="Demo guiada"]');
    expect(panel()?.textContent).toContain("Paso 1 de 6");
    expect(panel()?.textContent).toContain(tourSteps[0]!.title);

    await click(button(el, "Siguiente"));
    await click(button(el, "Siguiente"));
    expect(panel()?.textContent).toContain("Paso 3 de 6");
    expect(router.state.location.pathname).toBe(tourSteps[2]!.route);

    await click(button(el, "Anterior"));
    expect(panel()?.textContent).toContain("Paso 2 de 6");

    await act(async () => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    });
    expect(panel()).toBeNull();
    act(() => root.unmount());
  });

  it("ends on onboarding so Rosa can upload her own files", async () => {
    const { el, router, root } = await mount("/inicio");
    await click(button(el, "Ver demo de 1 minuto"));
    for (let i = 1; i < tourSteps.length; i++) await click(button(el, "Siguiente"));
    expect(el.textContent).toContain("Paso 6 de 6");
    await click(button(el, "Subir mis archivos"));
    expect(router.state.location.pathname).toBe("/onboarding");
    expect(el.querySelector('[aria-label="Demo guiada"]')).toBeNull();
    act(() => root.unmount());
  });
});
