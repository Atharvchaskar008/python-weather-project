const CACHE_NAME = "aether-cache-v1";
const ASSETS = [
  "/",
  "/static/css/styles.css",
  "/static/js/app.js",
  "/static/manifest.json",
  "/static/images/weather_bg.png"
];

// Install Event
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log("Aether ServiceWorker: Caching shell assets");
      return cache.addAll(ASSETS);
    })
  );
});

// Activate Event (Cleanup old caches)
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            console.log("Aether ServiceWorker: Clearing old cache", key);
            return caches.delete(key);
          }
        })
      );
    })
  );
});

// Fetch Event (Cache-first with Network Fallback)
self.addEventListener("fetch", (e) => {
  // Ignore API calls to prevent caching active weather updates
  if (e.request.url.includes("/api/")) {
    return;
  }

  e.respondWith(
    caches.match(e.request).then((cachedResponse) => {
      return cachedResponse || fetch(e.request);
    })
  );
});
