// Service Worker: App offline verfügbar machen, Übungsbilder zwischenspeichern.
// Bei jeder Änderung an App-Dateien VERSION hochzählen.
const VERSION = "ts-v6";
const SHELL = [
  "./", "index.html", "manifest.webmanifest", "css/app.css",
  "js/app.js", "js/store.js", "js/data.js", "js/logic.js", "js/library.js", "js/ui.js", "js/player.js",
  "data/exercises.json", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png",
];

self.addEventListener("install", (e) => {
  // cache: "reload" umgeht den Browser-Cache (GitHub Pages erlaubt 10 Min.), sonst landen alte Dateien im neuen Cache
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION && k !== "ts-img" && k !== "ts-media").map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Übungsbilder von wger.de / GitHub: aus dem Cache, sonst laden und merken
  if (req.destination === "image" && url.origin !== location.origin) {
    e.respondWith(
      caches.open("ts-img").then(async (c) => {
        const hit = await c.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok || res.type === "opaque") c.put(req, res.clone());
        return res;
      })
    );
    return;
  }

  // Eigene Übungsbilder (media/): beim ersten Abruf merken, danach offline verfügbar
  if (url.origin === location.origin && url.pathname.includes("/media/")) {
    e.respondWith(
      caches.open("ts-media").then(async (c) => {
        const hit = await c.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) c.put(req, res.clone());
        return res;
      })
    );
    return;
  }

  // App-Dateien: Cache zuerst, im Hintergrund nichts nachladen (Update über VERSION)
  if (url.origin === location.origin) {
    e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req)));
  }
});
