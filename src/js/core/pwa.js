// App instalable: service worker, instalacion y "Mis galerias" guardadas en el telefono.
import { store, isIOS, isStandalone, esc } from './util.js';
import { openModal } from './ui.js';
import { ic } from './icons.js';

let deferred = null;
const listeners = [];
export function canInstall() { return !!deferred || (isIOS() && !isStandalone()); }
export function onInstallChange(fn) { listeners.push(fn); }

export function initPwa(version) {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; listeners.forEach((f) => f()); });
  window.addEventListener('appinstalled', () => { deferred = null; listeners.forEach((f) => f()); });
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js?v=' + version).then((reg) => {
        // Si hay version nueva, se activa en la siguiente visita sin molestar
        if (reg && reg.update) setInterval(() => reg.update().catch(() => {}), 3600000);
      }).catch(() => {});
    });
  }
}

export async function promptInstall() {
  if (deferred) {
    deferred.prompt();
    try { await deferred.userChoice; } catch (e) {}
    deferred = null; listeners.forEach((f) => f());
    return;
  }
  if (isIOS()) {
    openModal({
      title: 'Instala tu galería',
      className: 'install-sheet',
      html: '<ol class="ios-steps">' +
        '<li><span class="step-ic">' + ic('share') + '</span><span>Toca el botón <b>Compartir</b> de Safari (abajo en iPhone, arriba en iPad).</span></li>' +
        '<li><span class="step-ic">' + ic('plus') + '</span><span>Elige <b>Agregar a inicio</b>.</span></li>' +
        '<li><span class="step-ic">' + ic('app') + '</span><span>Toca <b>Agregar</b>. Tu galería queda como app en tu pantalla, sin volver a buscar el enlace.</span></li></ol>' +
        '<p class="muted small">Si abriste este enlace desde WhatsApp o Facebook, primero ábrelo en Safari.</p>'
    });
    return;
  }
  openModal({ title: 'Instala tu galería', html: '<p>En el menú de tu navegador elige <b>Instalar app</b> o <b>Agregar a la pantalla principal</b>.</p>' });
}

// ---------- Mis galerias ----------
const K = 'mn_my_galleries';
export function myGalleries() { return store.get(K, []).filter((g) => g && g.code); }
export function rememberGallery(g) {
  const list = myGalleries().filter((x) => x.code !== g.code);
  list.unshift(Object.assign({ at: Date.now() }, g));
  store.set(K, list.slice(0, 12));
}
export function forgetGallery(code) { store.set(K, myGalleries().filter((x) => x.code !== code)); }

export function installButtonHtml(label) {
  return '<button type="button" class="btn btn-clear install-btn" data-install hidden>' + ic('app') + '<span>' + esc(label || 'Instalar app') + '</span></button>';
}
export function wireInstallButtons(root) {
  const update = () => (root || document).querySelectorAll('[data-install]').forEach((b) => { b.hidden = !canInstall() || isStandalone(); });
  (root || document).querySelectorAll('[data-install]').forEach((b) => { b.onclick = promptInstall; });
  update();
  onInstallChange(update);
}
