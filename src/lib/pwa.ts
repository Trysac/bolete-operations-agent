/** Web manifest content (R39, R40). `public/manifest.webmanifest` is the served copy; a test keeps them equal. */
export const manifest = {
  name: "Bolete en Mycelium AI",
  short_name: "Bolete",
  description: "Cruza tu chat de WhatsApp con tu planilla y te dice qué pedido va a fallar.",
  lang: "es",
  start_url: "/",
  scope: "/",
  display: "standalone",
  background_color: "#f6f4ee",
  theme_color: "#4a5d3a",
  icons: [
    { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    { src: "/icon-maskable.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
  ],
  share_target: {
    action: "/compartir",
    method: "POST",
    enctype: "multipart/form-data",
    params: {
      files: [{ name: "chat", accept: [".txt", ".zip", "text/plain", "application/zip"] }],
    },
  },
};

/** The service worker is for installed production builds only, never the Lovable preview iframe. */
export function shouldRegisterServiceWorker(env: {
  production: boolean;
  isTop: boolean;
  hasSw: boolean;
}): boolean {
  return env.production && env.isTop && env.hasSw;
}

export function registerServiceWorker() {
  if (typeof window === "undefined") return;
  const ok = shouldRegisterServiceWorker({
    production: import.meta.env.PROD,
    isTop: window.self === window.top,
    hasSw: "serviceWorker" in navigator,
  });
  if (!ok) return;
  const register = () => void navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  // The effect runs after hydration, usually after "load" already fired.
  if (document.readyState === "complete") register();
  else window.addEventListener("load", register, { once: true });
}

/** First .txt or .zip among the shared files (R40). */
export function pickSharedFile(files: File[]): File | null {
  return files.find((f) => /\.(txt|zip)$/i.test(f.name)) ?? null;
}

const SHARE_CACHE = "bolete-share";
const SHARE_KEY = "/compartido";

/** Takes the chat the service worker stored when the user shared it to the app, once. */
export async function takeSharedFile(): Promise<File | null> {
  if (typeof caches === "undefined") return null;
  const cache = await caches.open(SHARE_CACHE);
  const res = await cache.match(SHARE_KEY);
  if (!res) return null;
  await cache.delete(SHARE_KEY);
  const name = decodeURIComponent(res.headers.get("X-Name") ?? "chat.txt");
  return new File([await res.blob()], name, { type: res.headers.get("Content-Type") ?? "" });
}
