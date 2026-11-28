/* Bolete service worker: installable, "Usar datos de ejemplo" offline, share target. Production only. */
const VERSION = "bolete-v1";
const SHELL = ["/", "/onboarding"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((c) => c.addAll(SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== VERSION && k !== "bolete-share").map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

async function stashShared(request) {
  const form = await request.formData();
  const file = form.getAll("chat").find((f) => f instanceof File);
  if (file) {
    const cache = await caches.open("bolete-share");
    await cache.put(
      "/compartido",
      new Response(file, {
        headers: { "X-Name": encodeURIComponent(file.name), "Content-Type": file.type },
      }),
    );
  }
  return Response.redirect("/onboarding?compartido=1", 303);
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method === "POST" && url.pathname === "/compartir") {
    event.respondWith(stashShared(req));
    return;
  }
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(async () => {
        const hit = await caches.match(req);
        if (hit) return hit;
        if (req.mode === "navigate") return (await caches.match("/onboarding")) || Response.error();
        return Response.error();
      }),
  );
});
