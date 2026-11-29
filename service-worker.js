var CACHE_NAME = "yapatv-pwa-v4";
var APP_PATHS = ["/app", "/celular", "/computadora", "/pwa-device-info.js"];

self.addEventListener("install", function(event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function(cache) {
      return cache.addAll(APP_PATHS);
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", function(event) {
  event.waitUntil(
    caches.keys().then(function(names) {
      return Promise.all(names.map(function(name) {
        return name.indexOf("yapatv-pwa-") === 0 && name !== CACHE_NAME
          ? caches.delete(name)
          : Promise.resolve(false);
      }));
    }).then(function() {
      return self.clients.claim();
    })
  );
});

self.addEventListener("fetch", function(event) {
  var request = event.request;
  var url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin || APP_PATHS.indexOf(url.pathname) === -1) {
    return;
  }

  event.respondWith(
    fetch(request).then(function(response) {
      if (!response.ok) {
        return response;
      }
      return caches.open(CACHE_NAME).then(function(cache) {
        return cache.put(url.pathname, response.clone()).then(function() {
          return response;
        });
      });
    }).catch(function() {
      return caches.match(url.pathname);
    })
  );
});
