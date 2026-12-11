// La version de prueba en /nuevo/ ya no existe. Si un celular aun la tenia guardada,
// este service worker se quita solo y vuelve a abrir la pagina, que reenvia a la principal.
// No borra las copias guardadas: la pagina principal usa las mismas.
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(self.registration.unregister().then(function () {
    return self.clients.matchAll({ type: 'window' });
  }).then(function (cs) {
    cs.forEach(function (c) { if (c.navigate) c.navigate(c.url).catch(function () {}); });
  }));
});
