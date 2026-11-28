import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
import { getAppState, resetDemo, setUsingSampleData } from "@/lib/app-state";
import { sampleReviews, trend } from "@/lib/review-history";
import { routeTree } from "@/routeTree.gen";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
  act(() => resetDemo());
  document.body.innerHTML = "";
});

describe("sample history (R46)", () => {
  it("builds 4 past reviews before today with a falling S/ trend", () => {
    const list = sampleReviews("2026-11-28");
    expect(list).toHaveLength(4);
    expect(list.every((e) => e.at < "2026-11-28" && e.source === "Datos de ejemplo")).toBe(true);
    const t = trend(list);
    expect(t).toHaveLength(4);
    for (let i = 1; i < t.length; i++) expect(t[i]!).toBeLessThan(t[i - 1]!);
  });

  async function mount() {
    const router = createRouter({
      routeTree,
      history: createMemoryHistory({ initialEntries: ["/historial"] }),
      context: { queryClient: new QueryClient() },
    });
    await router.load();
    const el = document.createElement("div");
    document.body.append(el);
    const root = createRoot(el);
    await act(async () => root.render(createElement(RouterProvider, { router })));
    return { el, root };
  }

  it("shows the sample reviews on /historial with sample data, without saving them", async () => {
    act(() => setUsingSampleData(true));
    const { el, root } = await mount();
    expect(el.textContent).toContain("Datos de ejemplo");
    expect(el.querySelectorAll("main li, section li").length).toBe(4);
    expect(el.querySelector('svg[role="img"]')).not.toBeNull();
    expect(getAppState().reviews).toEqual([]);
    act(() => root.unmount());
  });

  it("keeps the empty message without sample data", async () => {
    const { el, root } = await mount();
    expect(el.textContent).toContain("Aún no hay revisiones guardadas");
    act(() => root.unmount());
  });
});
