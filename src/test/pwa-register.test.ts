import { afterEach, describe, expect, it, vi } from "vitest";
import { registerServiceWorker } from "@/lib/pwa";

describe("service worker registration (R39)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("registers right away when the page already finished loading", () => {
    vi.stubEnv("PROD", true);
    const register = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, "serviceWorker", {
      configurable: true,
      value: { register },
    });
    vi.spyOn(document, "readyState", "get").mockReturnValue("complete");
    registerServiceWorker();
    expect(register).toHaveBeenCalledWith("/sw.js");
  });
});
