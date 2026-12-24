// Entrada principal: decide que mostrar segun el enlace.
//  ?c=codigo        galeria del cliente (tambien codigo-galeria / -video / -fotolibro)
//  ?app=1           app instalada: "Mis galerias"
//  ?inv=id[&i=..]   invitacion digital (personalizada con &i=)
//  ?subir=id&k=..   subida de fotos de invitados (codigo QR)
//  ?proyector=id&k= pantalla en vivo con las fotos de invitados
//  ?paquetes=a,b    paquetes elegidos para un cliente
//  #admin           panel de administracion
import * as util from './core/util.js';
import * as ui from './core/ui.js';
import * as media from './core/media.js';
import * as data from './core/data.js';
import * as fs from './core/fsrest.js';
import * as pwa from './core/pwa.js';
import { ic } from './core/icons.js';
import { renderSite, wireSite, closeMenu } from './site/site.js';

// La pagina anterior guardaba en cada celular una copia completa de los datos (puede pesar megas); ya no se usa
try { localStorage.removeItem('fvm_data'); } catch (e) { /* sin acceso */ }

const V = document.documentElement.getAttribute('data-v') || 'dev';
const MN = window.MN = { util, ui, media, data, fs, pwa, ic, V, mods: {} };

const FILES = { portal: ['portal.js'], invite: ['invite.js', 'invite.css'], eventos: ['eventos.js', 'eventos.css'], video: ['video.js'], admin: ['admin.js', 'admin.css'], qr: ['qr.js'] };
MN.load = function (name) {
  const files = FILES[name];
  return Promise.all(files.map((f) => (/\.css$/.test(f) ? util.loadCss(f + '?v=' + V) : util.loadScript(f + '?v=' + V)))).then(() => MN.mods[name]);
};
MN.loadQr = function () { return MN.load('qr').then(() => MN.qrSvg); };

let siteStarted = false;
function startSite() {
  if (siteStarted) return;
  siteStarted = true;
  wireSite(openGallery);
  data.loadSite((site, stage) => renderSite(site, stage));
}

function showView(on) {
  document.documentElement.classList.toggle('in-view', on);
  if (!on) { const v = document.getElementById('view'); if (v) v.innerHTML = ''; }
}

function openGallery(code) {
  closeMenu();
  history.pushState({}, '', '?c=' + encodeURIComponent(code));
  route();
}
MN.openGallery = openGallery;
MN.goHome = function () {
  history.pushState({}, '', util.baseUrl());
  route();
  window.scrollTo(0, 0);
};

async function route() {
  const p = util.params();
  const view = document.getElementById('view');
  try {
    if (p.get('inv')) {
      showView(true); document.title = 'Invitación';
      const m = await MN.load('invite'); m.open(view, p.get('inv'), p.get('i') || '');
      return;
    }
    if (p.get('subir') || p.get('proyector') || p.get('album')) {
      showView(true);
      const m = await MN.load('eventos');
      if (p.get('proyector')) m.projector(view, p.get('proyector'), p.get('k') || '');
      else if (p.get('album')) m.album(view, p.get('album'), p.get('k') || '');
      else m.upload(view, p.get('subir'), p.get('k') || '');
      return;
    }
    if (p.get('c')) {
      showView(true);
      startSiteDataOnly();
      const m = await MN.load('portal'); m.open(view, p.get('c'), p.get('v') || '');
      return;
    }
    if (p.get('app') || (util.isStandalone() && pwa.myGalleries().length && !p.get('sitio'))) {
      showView(true);
      startSiteDataOnly();
      const m = await MN.load('portal'); m.home(view);
      return;
    }
  } catch (e) {
    showView(true);
    view.innerHTML = '<div class="view-msg glass"><h1>Sin conexión</h1><p>No pudimos abrir esta página. Revisa tu internet e inténtalo de nuevo.</p><button type="button" class="btn btn-jewel" onclick="location.reload()">' + ic('refresh') + 'Reintentar</button></div>';
    return;
  }
  showView(false);
  document.title = 'Foto y Video Montenegro | Fotografía y video en Capulhuac';
  startSite();
}

let dataOnly = false;
function startSiteDataOnly() {
  if (dataOnly || siteStarted) return;
  dataOnly = true;
  data.loadSite(() => {});
}

// Panel: tres toques en el logo, o #admin al final de la direccion
let taps = 0, tapT = null;
function openAdmin() { MN.load('admin').then((m) => m.open()).catch(() => util.toast('No se pudo abrir el panel. Revisa tu conexión.')); }
MN.openAdmin = openAdmin;
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('#brand, .foot-brand');
  if (!b) return;
  e.preventDefault();
  if (!document.documentElement.classList.contains('in-view')) window.scrollTo({ top: 0, behavior: 'smooth' });
  taps++; clearTimeout(tapT); tapT = setTimeout(() => { taps = 0; }, 700);
  if (taps >= 3) { e.preventDefault(); taps = 0; openAdmin(); }
});
window.addEventListener('hashchange', () => { if (location.hash === '#admin') openAdmin(); });

window.addEventListener('popstate', route);
pwa.initPwa(V);
route();
if (location.hash === '#admin') openAdmin();
