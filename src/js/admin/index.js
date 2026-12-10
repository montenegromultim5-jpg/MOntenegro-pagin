// Panel de administracion: entrada, sesion, pestanas y contexto compartido.
import * as api from './api.js';
import * as U from './ui.js';
import { clientes } from './clientes.js';
import { invitaciones } from './invitaciones.js';
import { eventos } from './eventos.js';
import { paquetes, portafolio, ajustes } from './sitio.js';

const MN = window.MN;
const { $, $$, esc, toast, store, lockScroll } = MN.util;
const { DEFAULT_SETTINGS } = MN.data;
const ic = MN.ic;

const TABS = [
  ['clientes', 'Clientes', 'image', clientes],
  ['invitaciones', 'Invitaciones', 'mail', invitaciones],
  ['eventos', 'Fotos QR', 'qr', eventos],
  ['paquetes', 'Paquetes', 'star', paquetes],
  ['portafolio', 'Portafolio', 'grid', portafolio],
  ['ajustes', 'Ajustes', 'settings', ajustes]
];
const K_TAB = 'mn_admin_tab';
const IGNORE = '.inv-guests, .ev-mod, .ev-links, [data-nodirty]';

let root = null, A = null, dirty = false, current = 'clientes', siteChanged = false;

function setDirty(on) { dirty = !!on; }
function onInput(e) {
  const t = e.target;
  if (!t || !t.closest || !t.closest('.adm-form') || t.closest(IGNORE) || t.type === 'file') return;
  dirty = true;
}
function onUnload(e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } }
// Antes de salir de un formulario con cambios, pregunta
async function guard(e) {
  if (!dirty) return;
  const t = e.target.closest && e.target.closest('[data-back], [data-tab], [data-close]');
  if (!t || !root || !root.contains(t)) return;
  e.preventDefault(); e.stopPropagation();
  if (await U.confirmBox('Cambios sin guardar', 'Si sales ahora se perderán los cambios que no guardaste.', 'Salir sin guardar', true)) { dirty = false; t.click(); }
}

export function open() {
  if (root) return;
  root = document.createElement('div');
  root.className = 'adm';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', 'Panel de administración');
  root.addEventListener('input', onInput, true);
  root.addEventListener('change', onInput, true);
  root.addEventListener('click', guard, true);
  document.body.appendChild(root);
  document.documentElement.classList.add('adm-open');
  lockScroll(true);
  window.addEventListener('beforeunload', onUnload);
  if (api.session()) start(); else login();
}

function close() {
  if (!root) return;
  const pal = A && A.site && A.site.settings ? A.site.settings.paleta : null;
  root.remove(); root = null; A = null; dirty = false;
  document.documentElement.classList.remove('adm-open');
  lockScroll(false);
  window.removeEventListener('beforeunload', onUnload);
  if (location.hash === '#admin') history.replaceState(history.state, '', location.pathname + location.search);
  if (siteChanged) { siteChanged = false; location.reload(); return; }
  if (pal) document.documentElement.dataset.paleta = pal;
}

// ---------- Entrada ----------
function loginMsg(e) {
  const m = String((e && e.message) || '');
  if (/INVALID_LOGIN_CREDENTIALS|EMAIL_NOT_FOUND|INVALID_PASSWORD|INVALID_EMAIL/.test(m)) return 'Correo o contraseña incorrectos.';
  if (/TOO_MANY_ATTEMPTS/.test(m)) return 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.';
  if (/USER_DISABLED/.test(m)) return 'Esta cuenta está desactivada.';
  if (/Failed to fetch|NetworkError|network/i.test(m)) return 'Sin conexión. Revisa tu internet.';
  return 'No se pudo entrar (' + m + ').';
}

function login(msg) {
  root.innerHTML = '<div class="adm-login"><form class="adm-login-box glass" novalidate>' +
    '<button type="button" class="icon-btn adm-x" data-close aria-label="Cerrar">' + ic('x') + '</button>' +
    '<span class="lg-full adm-logo" role="img" aria-label="Foto y Video Montenegro"></span>' +
    '<h2>Panel</h2><p class="muted">Entra con tu correo y contraseña de administrador.</p>' +
    '<label class="lbl" for="admEmail">Correo</label><input class="field" id="admEmail" name="email" type="email" autocomplete="username" inputmode="email" required>' +
    '<label class="lbl" for="admPass">Contraseña</label><div class="pass-row"><input class="field" id="admPass" name="pass" type="password" autocomplete="current-password" required>' +
    '<button type="button" class="icon-btn" data-eye aria-label="Mostrar contraseña" aria-pressed="false">' + ic('eye') + '</button></div>' +
    '<p class="adm-err" role="alert"' + (msg ? '' : ' hidden') + '>' + esc(msg || '') + '</p>' +
    '<button type="submit" class="btn btn-jewel btn-block" data-go>' + ic('lock') + 'Entrar</button>' +
    '<button type="button" class="link-btn" data-reset>Olvidé mi contraseña</button></form></div>';
  const form = $('form', root), err = $('.adm-err', root);
  const show = (t) => { err.textContent = t; err.hidden = !t; };
  $('[data-close]', root).onclick = close;
  $('[data-eye]', root).onclick = (e) => {
    const p = form.elements.pass, on = p.type === 'password';
    p.type = on ? 'text' : 'password';
    e.currentTarget.setAttribute('aria-pressed', String(on));
    e.currentTarget.innerHTML = ic(on ? 'eyeOff' : 'eye');
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const email = form.elements.email.value.trim(), pass = form.elements.pass.value;
    if (!email || !pass) { show('Escribe tu correo y tu contraseña.'); return; }
    const btn = $('[data-go]', form); U.busy(btn, true, 'Entrando…'); show('');
    try {
      await api.signIn(email, pass);
      try { localStorage.setItem('fvm_is_owner_device', '1'); } catch (er) {}
      start();
    } catch (er) { U.busy(btn, false); show(loginMsg(er)); }
  };
  $('[data-reset]', root).onclick = async () => {
    const email = form.elements.email.value.trim();
    if (!email) { show('Escribe tu correo arriba y vuelve a tocar “Olvidé mi contraseña”.'); form.elements.email.focus(); return; }
    try { await api.resetPassword(email); show(''); toast('Te enviamos un correo para cambiar tu contraseña.', 5000); }
    catch (er) { show('No se pudo enviar el correo. Revisa que esté bien escrito.'); }
  };
  setTimeout(() => { try { form.elements.email.focus({ preventScroll: true }); } catch (e) {} }, 60);
}

// ---------- Panel ----------
function start() {
  root.innerHTML = '<header class="adm-top"><div class="adm-bar glass-bar">' +
    '<span class="adm-brand"><span class="lg-icon" aria-hidden="true"></span><b>Panel</b></span>' +
    '<nav class="adm-tabs" aria-label="Secciones del panel">' + TABS.map((t) => '<button type="button" class="adm-tab" data-tab="' + t[0] + '">' + ic(t[2]) + '<span>' + t[1] + '</span></button>').join('') + '</nav>' +
    '<button type="button" class="icon-btn adm-x" data-close aria-label="Cerrar panel">' + ic('x') + '</button></div></header>' +
    '<main class="adm-main" tabindex="-1"></main>';
  A = {
    api, U, main: $('.adm-main', root), cache: {}, site: null,
    setDirty,
    settings() { return Object.assign({}, DEFAULT_SETTINGS, (A.site && A.site.settings) || {}); },
    loading() {
      dirty = false;
      A.main.innerHTML = '<div class="adm-loading" role="status"><span class="adm-spin"></span>Cargando…</div>';
      root.scrollTop = 0;
    },
    fail(e) {
      if (e && e.auth) { api.signOut(); login('Tu sesión terminó. Vuelve a entrar.'); return; }
      const s = api.session();
      A.main.innerHTML = '<div class="adm-fail glass">' + ic('wifiOff') + '<h3>No se pudo cargar</h3><p class="muted">' + esc(U.errMsg(e)) + '</p>' +
        (e && e.code === 403 && s ? '<p class="muted small">Tu identificador (UID) es <code>' + esc(s.uid) + '</code>. Debe estar en las reglas de Firebase.</p>' : '') +
        '<button type="button" class="btn btn-jewel btn-sm" data-retry>' + ic('refresh') + 'Reintentar</button></div>';
      $('[data-retry]', A.main).onclick = () => go(current);
    },
    async loadSite(force) {
      if (A.site && !force) return A.site;
      const d = (await api.get('web_data/fvm_data', ['settings', 'services', 'portfolio', 'testimonials'])) || {};
      A.site = {
        settings: d.settings || {}, services: Array.isArray(d.services) ? d.services : [],
        portfolio: Array.isArray(d.portfolio) ? d.portfolio : [], testimonials: Array.isArray(d.testimonials) ? d.testimonials : []
      };
      return A.site;
    },
    async saveSite(obj) {
      await api.merge('web_data/fvm_data', obj, Object.keys(obj));
      if (A.site) Object.assign(A.site, obj);
      store.del('mn_site_light_v1'); store.del('mn_site_port_v1');
      siteChanged = true;
    },
    go,
    logout() { api.signOut(); A.site = null; toast('Sesión cerrada.'); login(); }
  };
  $('.adm-tabs', root).onclick = (e) => { const b = e.target.closest('[data-tab]'); if (b) go(b.dataset.tab); };
  $('[data-close]', root).onclick = close;
  const first = () => go(store.get(K_TAB, 'clientes'));
  A.loadSite().then(first, (e) => { if (e && e.auth) A.fail(e); else first(); });
}

function go(name) {
  const t = TABS.find((x) => x[0] === name) || TABS[0];
  current = t[0];
  store.set(K_TAB, t[0]);
  $$('.adm-tab', root).forEach((b) => {
    const on = b.dataset.tab === t[0];
    b.classList.toggle('on', on);
    if (on) { b.setAttribute('aria-current', 'page'); try { b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) {} } else b.removeAttribute('aria-current');
  });
  t[3](A);
}

window.MN.mods.admin = { open };
