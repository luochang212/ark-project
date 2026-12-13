/* global assets, version */
const scope = self.registration.scope;
const prefix = "ark:" + scope + ":";
const current = prefix + version;
self.addEventListener("install", (event) =>
  event.waitUntil(
    caches
      .open(current)
      .then((cache) =>
        cache.addAll(assets.map((path) => new Request(new URL(path, scope), { cache: "reload" }))),
      )
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      await Promise.all(
        (await caches.keys())
          .filter((key) => key.startsWith(prefix) && key !== current)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  const path = url.origin + url.pathname;
  const asset = path === scope ? "index.html" : assets.find((name) => scope + name === path);
  if (asset)
    event.respondWith(
      caches
        .open(current)
        .then(async (cache) => (await cache.match(new URL(asset, scope))) || fetch(event.request)),
    );
});
