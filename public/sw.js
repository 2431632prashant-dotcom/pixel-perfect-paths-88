// Yatra offline support: network first, cached copy when there is no internet.
const CACHE = "yatra-v1";
// Pages that need sign-in can't run without internet; send them to the offline page instead.
const PROTECTED = /^\/(dashboard|trips)(\/|$)/;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["/offline"]).catch(() => {})));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/_serverFn") || url.pathname.startsWith("/api/")) return;

  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(async () => {
        if (req.mode === "navigate") {
          if (PROTECTED.test(url.pathname)) return Response.redirect("/offline", 302);
          return (await caches.match(req, { ignoreSearch: true })) ?? (await caches.match("/offline")) ?? Response.error();
        }
        return (await caches.match(req)) ?? Response.error();
      }),
  );
});
