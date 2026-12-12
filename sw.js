// オフラインでも動くようにするためのService Worker
// 通信できるときは最新を取りに行き、できないときは保存しておいた版を使う
const CACHE = "meteor-v1";
const FILES = [
  "./",
  "./index.html",
  "./style.css",
  "./app.js",
  "./core/magnitude.js",
  "./core/store.js",
  "./simulator/simulator.js",
  "./simulator/calibration.js",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
