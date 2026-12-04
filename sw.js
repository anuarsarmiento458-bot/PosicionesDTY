/* Service worker de KRI Dashboard Posiciones DTY.
   Este archivo se sube a GitHub UNA sola vez: no depende de los datos.
   - index.html y demás archivos propios: primero la red (siempre la versión más nueva); si no hay internet, la última copia guardada.
   - Librerías de cdnjs (Chart.js): se guardan la primera vez y después abren al instante / sin internet.
   - Las consultas de "¿hay actualización?" (cabecera X-Chk) pasan directo a la red. */
var CACHE = "dty-posiciones-v1";
var SHELL = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(SHELL.map(function (u) { return c.add(u).catch(function () {}); }));
  }));
  self.skipWaiting();
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (ks) {
      return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method !== "GET") return;
  if (r.headers.has("x-chk")) return;               // revisión de actualizaciones: directo a la red
  var u = new URL(r.url);

  if (u.origin === self.location.origin) {           // archivos propios: red primero
    e.respondWith(
      fetch(r, { cache: "no-cache" }).then(function (res) {
        if (res && res.ok) { var cp = res.clone(); caches.open(CACHE).then(function (c) { c.put(r, cp); }); }
        return res;
      }).catch(function () {
        return caches.match(r).then(function (m) { return m || caches.match("index.html") || caches.match("./"); });
      })
    );
    return;
  }

  if (u.hostname === "cdnjs.cloudflare.com") {       // librerías: caché primero
    e.respondWith(
      caches.match(r).then(function (m) {
        return m || fetch(r).then(function (res) {
          var cp = res.clone(); caches.open(CACHE).then(function (c) { c.put(r, cp); });
          return res;
        });
      })
    );
  }
});
