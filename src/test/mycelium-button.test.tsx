import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { resetDemo, setUsingSampleData } from "@/lib/app-state";
import { routeTree } from "@/routeTree.gen";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
  act(() => resetDemo());
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

describe("Exportar a Mycelium button (R43)", () => {
  it("downloads the vault zip from the radiography", async () => {
    act(() => setUsingSampleData(true));
    const history = createMemoryHistory({ initialEntries: ["/radiografia"] });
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
    const blobs: Blob[] = [];
    URL.createObjectURL = vi.fn((b: Blob) => (blobs.push(b), "blob:x"));
    URL.revokeObjectURL = vi.fn();
    const names: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      names.push(this.download);
    });
    const b = [...el.querySelectorAll("button")].find(
      (x) => x.textContent?.trim() === "Exportar a Mycelium",
    );
    expect(b).toBeDefined();
    await act(async () => b!.click());
    expect(names).toEqual([expect.stringMatching(/^bolete-mycelium-\d{4}-\d{2}-\d{2}\.zip$/)]);
    expect(blobs[0]!.type).toBe("application/zip");
    act(() => root.unmount());
  });
});
