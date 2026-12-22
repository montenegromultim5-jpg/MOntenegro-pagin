/* Service worker de Montenegro: abre al instante y permite ver la galeria sin internet. */
var V = '{{V}}';
var STATIC = 'mn-static-' + V;
var IMAGES = 'mn-img-v1';
var DATA = 'mn-data-v1';
var CORE = ['./', 'index.html', 'app.css?v=' + V, 'app.js?v=' + V, 'portal.js?v=' + V, 'manifest.webmanifest?v=' + V,
  'icons/logo-icon.svg', 'icons/logo-text.svg', 'icons/logo-full.svg', 'icons/icon-192.png', 'icons/favicon.svg',
  'fonts/cormorant.woff2', 'fonts/cormorant-italic.woff2', 'fonts/manrope.woff2'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(STATIC).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('mn-static-') === 0 && k !== STATIC; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function trim(name, max) {
  caches.open(name).then(function (c) {
    c.keys().then(function (keys) { if (keys.length > max) for (var i = 0; i < keys.length - max; i++) c.delete(keys[i]); });
  });
}
function timeout(ms, p) {
  return new Promise(function (ok, fail) { var t = setTimeout(function () { fail(new Error('timeout')); }, ms); p.then(function (r) { clearTimeout(t); ok(r); }, function (er) { clearTimeout(t); fail(er); }); });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);

  // Paginas: primero la red (lo mas nuevo); sin internet, la copia guardada
  if (req.mode === 'navigate') {
    e.respondWith(timeout(4000, fetch(req)).then(function (res) {
      if (res && res.ok && url.origin === location.origin) { var copy = res.clone(); caches.open(STATIC).then(function (c) { c.put('index.html', copy); }); }
      return res;
    }).catch(function () {
      return caches.match('index.html', { ignoreSearch: true }).then(function (r) { return r || caches.match('./'); });
    }));
    return;
  }

  // Archivos propios (versionados): de la memoria, y si no estan, de la red
  if (url.origin === location.origin) {
    if (/\/sw\.js$/.test(url.pathname)) return;
    // Audio y video piden partes del archivo: esas van directo a la red
    if (req.headers.has('range')) return;
    e.respondWith(caches.match(req).then(function (hit) {
      return hit || fetch(req).then(function (res) {
        if (res && res.ok) { var copy = res.clone(); caches.open(STATIC).then(function (c) { c.put(req, copy); }); }
        return res;
      });
    }));
    return;
  }

  // Datos de Firebase (lectura): red primero, copia para ver la galeria sin internet
  if (url.hostname === 'firestore.googleapis.com' && url.pathname.indexOf('/v1/projects/') === 0) {
    e.respondWith(fetch(req).then(function (res) {
      if (res && res.ok) { var copy = res.clone(); caches.open(DATA).then(function (c) { c.put(req, copy); }); trim(DATA, 120); }
      return res;
    }).catch(function () { return caches.match(req).then(function (r) { return r || Response.error(); }); }));
    return;
  }

  // Fotos de Drive y miniaturas: de la memoria primero (las galerias abren al instante)
  if (/(^|\.)googleusercontent\.com$/.test(url.hostname) || url.hostname === 'i.ytimg.com' || (url.hostname === 'drive.google.com' && url.pathname === '/thumbnail')) {
    if (/=s0$|=d$/.test(url.pathname)) return; // originales para descargar: directo
    e.respondWith(caches.open(IMAGES).then(function (c) {
      return c.match(req.url).then(function (hit) {
        if (hit) return hit;
        return fetch(req.url, { mode: 'cors', credentials: 'omit' }).then(function (res) {
          if (res && res.ok) { c.put(req.url, res.clone()); trim(IMAGES, 400); }
          return res;
        }).catch(function () { return fetch(req); });
      });
    }));
    return;
  }
});
