var CACHE_NAME = "yapatv-pwa-v1";
var APP_PATH = "/app.html";

self.addEventListener("install", function(event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function(cache) {
      return cache.add(APP_PATH);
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

  if (request.method !== "GET" || url.origin !== self.location.origin || url.pathname !== APP_PATH) {
    return;
  }

  event.respondWith(
    fetch(request).then(function(response) {
      if (response.ok) {
        var copy = response.clone();
        caches.open(CACHE_NAME).then(function(cache) {
          return cache.put(APP_PATH, copy);
        });
      }
      return response;
    }).catch(function() {
      return caches.match(APP_PATH);
    })
  );
});
