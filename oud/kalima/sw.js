const prefix = "kalima-oud-web-";
const cacheName = prefix + "2";
const resolve = path => new URL(path, self.registration.scope).href;
const page = resolve("index.html");
const assets = new Set([
  "manifest.webmanifest", "../icon-180.png", "../icon-192.png", "../icon-512.png",
  "../snd/oud.json", "../snd/ney.json", "../snd/perc.json"
].map(resolve));

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.add(new Request(page, { cache: "reload" }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(prefix) && name !== cacheName) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  if (request.mode === "navigate") {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(page, response.clone());
        return response;
      } catch {
        return (await cache.match(page)) || Response.error();
      }
    })());
  } else if (assets.has(request.url)) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    })());
  }
});
