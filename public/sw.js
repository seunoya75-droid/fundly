/* Fundly service worker.
   Exists primarily so Chrome/Edge will fire `beforeinstallprompt` (which still
   requires a fetch handler), and as a bonus gives offline support + fast repeat
   loads. Strategy:
     - navigations  -> network-first, fall back to cached shell when offline
     - /assets/* (Vite content-hashed, immutable) -> cache-first
     - other same-origin files (manifest, icons, og image) -> stale-while-revalidate
     - cross-origin (analytics, etc.) -> untouched
*/
const CACHE = "fundly-v3";
const CORE = ["/", "/index.html", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png", "/icon.svg"];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      // Best-effort: don't fail the install if one optional asset 404s.
      .then((c) => Promise.allSettled(CORE.map((u) => c.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  let url;
  try { url = new URL(req.url); } catch { return; }
  if (url.origin !== self.location.origin) return; // leave analytics/CDN requests alone

  // Navigations: prefer the network so the latest HTML (and its hashed asset refs)
  // always wins; fall back to the cached shell when offline.
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok && (url.pathname === "/" || url.pathname === "/index.html")) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put("/index.html", copy)).catch(() => {}); } // never cache an error or sub-route as the offline root shell
          return res;
        })
        .catch(() => caches.match("/index.html").then((r) => r || caches.match("/")))
    );
    return;
  }

  const save = (res) => {
    if (res && res.ok && res.type === "basic") {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
    }
    return res;
  };

  // Hashed build assets never change under the same name: cache-first is safe.
  if (url.pathname.startsWith("/assets/")) {
    e.respondWith(caches.match(req).then((cached) => cached || fetch(req).then(save)));
    return;
  }

  // Unhashed files (manifest, icons, og.png…): answer from cache if present, refresh in the background.
  const net = fetch(req).then(save);
  e.waitUntil(net.then(() => {}, () => {})); // keep the worker alive for the background refresh
  e.respondWith(caches.match(req).then((cached) => cached || net));
});
