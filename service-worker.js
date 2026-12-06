const CACHE_VERSION = "v10";
const CACHE_NAME = `totalizzatori-${CACHE_VERSION}`;
const APP_ROOT = new URL("./", self.registration.scope);

const FILES_TO_CACHE = [
  "./",
  "./index.html",
  "./totalizzatori.html",
  "./chiusura.html",
  "./report.html",
  "./calcolatrice.html",
  "./auth.js",
  "./script.js",
  "./chiusura.js",
  "./report.js",
  "./calcolatrice.js",
  "./styles.css",
  "./favicon.svg",
  "./manifest.json",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(
        FILES_TO_CACHE.map((file) => new URL(file, APP_ROOT).toString()),
      );
    }),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        }),
      );
    }),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") {
    return;
  }

  event.respondWith(
    caches
      .match(event.request)
      .then((response) => {
        if (response) {
          return response;
        }

        return fetch(event.request).then((response) => {
          if (
            !response ||
            response.status !== 200 ||
            response.type === "error"
          ) {
            return response;
          }

          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });

          return response;
        });
      })
      .catch(() => {
        return caches.match(event.request);
      }),
  );
});
