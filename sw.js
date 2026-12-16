/* FITPICK service worker — GitHub Pages 10분 캐시 우회용 네트워크 우선 전략 */
const VERSION = "fitpick-v2.1.0";
const CACHE = "fitpick-cache-" + VERSION;
const ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./anims.js",
  "./anims3d.js",
  "./app.js",
  "./data.js",
  "./stage3d.js",
  "./vendor/three.min.js",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png"
];
const NETWORK_TIMEOUT = 4000;

/* install: HTTP 캐시(max-age=600)를 건너뛰고 새 파일을 받아 캐시한다 */
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => Promise.all(ASSETS.map(url =>
        fetch(new Request(url, { cache: "reload" }))
          .then(res => (res && res.status === 200 ? cache.put(url, res) : null))
          .catch(() => null)
      )))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith("fitpick-cache-") && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* fetch: 네트워크 우선(4초 타임아웃) + 캐시 폴백 */
self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // 유튜브 등 외부 요청은 그대로

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), NETWORK_TIMEOUT);
      const res = await fetch(req, { cache: "no-store", signal: controller.signal });
      clearTimeout(timer);
      if (res && res.status === 200 && res.type === "basic") {
        cache.put(req, res.clone());
      }
      return res;
    } catch (e) {
      const hit = await cache.match(req);
      if (hit) return hit;
      if (req.mode === "navigate") {
        const shell = await cache.match("./index.html");
        if (shell) return shell;
      }
      return Response.error();
    }
  })());
});
