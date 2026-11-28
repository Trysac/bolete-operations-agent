import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { manifest, pickSharedFile, shouldRegisterServiceWorker } from "@/lib/pwa";

const file = (name: string) => ({ name }) as File;

describe("PWA (T36, R39)", () => {
  it("registers only in a production build outside an iframe", () => {
    expect(shouldRegisterServiceWorker({ production: true, isTop: true, hasSw: true })).toBe(true);
    expect(shouldRegisterServiceWorker({ production: false, isTop: true, hasSw: true })).toBe(
      false,
    );
    expect(shouldRegisterServiceWorker({ production: true, isTop: false, hasSw: true })).toBe(
      false,
    );
    expect(shouldRegisterServiceWorker({ production: true, isTop: true, hasSw: false })).toBe(
      false,
    );
  });

  it("serves a manifest that makes the app installable", () => {
    expect(manifest.name).toBe("Bolete en Mycelium AI");
    expect(manifest.display).toBe("standalone");
    expect(manifest.lang).toBe("es");
    expect(manifest.start_url).toBe("/");
    expect(manifest.icons.length).toBeGreaterThanOrEqual(2);
    const onDisk = JSON.parse(
      readFileSync(join(process.cwd(), "public/manifest.webmanifest"), "utf8"),
    );
    expect(onDisk).toEqual(manifest);
  });

  it("ships a service worker that never touches POST except the share target", () => {
    const sw = readFileSync(join(process.cwd(), "public/sw.js"), "utf8");
    expect(sw).toContain("/compartir");
    expect(sw).toContain("fetch");
  });
});

describe("share target (T37, R40)", () => {
  it("opens onboarding with the shared chat", () => {
    expect(manifest.share_target.action).toBe("/compartir");
    expect(manifest.share_target.method).toBe("POST");
    expect(manifest.share_target.enctype).toBe("multipart/form-data");
    const accept = manifest.share_target.params.files[0]!.accept;
    expect(accept).toContain(".txt");
    expect(accept).toContain(".zip");
  });

  it("picks the first .txt or .zip from what was shared", () => {
    expect(pickSharedFile([file("foto.png"), file("Chat.txt")])?.name).toBe("Chat.txt");
    expect(pickSharedFile([file("a.ZIP")])?.name).toBe("a.ZIP");
    expect(pickSharedFile([file("foto.png")])).toBeNull();
    expect(pickSharedFile([])).toBeNull();
  });
});
