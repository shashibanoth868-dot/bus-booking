/* BUS360 PWA service worker — network-first so updates show immediately,
   app-shell + runtime cache fallback for offline use. */
var CACHE = "bus360-v20261227-places1";
var SHELL = ["./", "./index.html", "./style.css", "./data.js", "./travel-data.js",
  "./script.js", "./places.js", "./logo.svg", "./manifest.json",
  "./icons/icon-192.png", "./icons/icon-512.png",
  "./icons/maskable-512.png", "./icons/apple-touch-icon.png"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); })
    .then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  var url = new URL(e.request.url);
  e.respondWith(fetch(e.request).then(function (res) {
    if (res.ok && url.origin === self.location.origin) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
    }
    return res;
  }).catch(function () {
    return caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
      return hit || caches.match("./index.html");
    });
  }));
});
