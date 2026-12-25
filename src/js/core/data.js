// Datos de la pagina y de las galerias, con memoria local para abrir al instante.
import { getDoc, patchDoc } from './fsrest.js';
import { store, sess } from './util.js';
import { unpackPhotos } from './media.js';

export const DEFAULT_SETTINGS = {
  phone: '729 699 0786', phoneRaw: '7296990786', waNumber: '527296990786',
  address: 'Porfirio Díaz 280, San Miguelito, 52700 Capulhuac de Mirafuentes, Méx.',
  hours: 'Lunes a domingo, 10 a.m. a 7 p.m.',
  facebook: '', instagram: '',
  heroTitle: 'Historias reales,|contadas con luz.',
  heroDesc: 'Fotografía y video para bodas, XV años y sesiones desde Capulhuac de Mirafuentes.',
  heroImage: '', studioImage: '', mapRawInput: '', mapEmbed: '', driveApiKey: '', paleta: 'noche',
  subidasUrl: '', demoInvitacion: ''
};

export const S = { site: null };

export function safeDocKey(code) { return String(code || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_'); }
export function cleanCode(raw) { return String(raw || '').trim().toLowerCase().replace(/\s+/g, ''); }

function normalizeSite(d) {
  d = d || {};
  const s = Object.assign({}, DEFAULT_SETTINGS, d.settings || {});
  const services = (Array.isArray(d.services) ? d.services : []).filter((x) => x && x.title).slice().sort((a, b) => (a.order || 0) - (b.order || 0));
  return { settings: s, services, testimonials: Array.isArray(d.testimonials) ? d.testimonials.filter((t) => t && t.text) : [], portfolio: Array.isArray(d.portfolio) ? d.portfolio.filter((p) => p && (p.src || p.videoUrl)) : null };
}

const K_LIGHT = 'mn_site_light_v1', K_PORT = 'mn_site_port_v1';

// Carga en dos partes: primero lo ligero (ajustes, paquetes, testimonios), luego el portafolio
export async function loadSite(onData) {
  const cl = store.get(K_LIGHT, null), cp = store.get(K_PORT, null);
  if (cl) {
    S.site = normalizeSite(Object.assign({}, cl, { portfolio: cp }));
    onData(S.site, 'cache');
  }
  const pLight = getDoc('web_data/fvm_data', ['settings', 'services', 'testimonials']);
  const pPort = getDoc('web_data/fvm_data', ['portfolio']);
  try {
    const light = await pLight;
    if (light) {
      const str = JSON.stringify(light);
      if (!cl || JSON.stringify(cl) !== str) {
        store.set(K_LIGHT, light);
        S.site = normalizeSite(Object.assign({}, light, { portfolio: S.site ? S.site.portfolio : null }));
        onData(S.site, 'light');
      }
    } else if (!S.site) { S.site = normalizeSite({}); onData(S.site, 'empty'); }
  } catch (e) {
    if (!S.site) { S.site = normalizeSite({}); onData(S.site, 'offline'); }
  }
  try {
    const port = await pPort;
    const list = port && Array.isArray(port.portfolio) ? port.portfolio : [];
    if (!cp || JSON.stringify(cp) !== JSON.stringify(list)) {
      store.set(K_PORT, list);
      S.site = Object.assign({}, S.site, { portfolio: normalizeSite({ portfolio: list }).portfolio });
      onData(S.site, 'portfolio');
    }
  } catch (e) {
    if (S.site && !S.site.portfolio) { S.site.portfolio = []; onData(S.site, 'portfolio'); }
  }
  return S.site;
}

// Solo los ajustes (para invitaciones y subidas de invitados)
export async function loadSettings() {
  const cl = store.get(K_LIGHT, null);
  if (cl && cl.settings) { S.site = S.site || normalizeSite(cl); }
  try {
    const d = await getDoc('web_data/fvm_data', ['settings']);
    if (d) { S.site = normalizeSite(Object.assign({}, cl || {}, d)); return S.site.settings; }
  } catch (e) {}
  return (S.site && S.site.settings) || Object.assign({}, DEFAULT_SETTINGS);
}

// ---------- Galerias de clientes ----------
export async function loadClient(rawCode, opts) {
  const code = cleanCode(rawCode);
  if (!code) return null;
  const cacheKey = 'mn_client_' + safeDocKey(code);
  let raw;
  try {
    raw = await getDoc('web_data/fvm_client_' + safeDocKey(code));
  } catch (e) {
    const off = store.get(cacheKey, null);
    if (off) { delete off.c.pide; return Object.assign(off, { offline: true }); }   // las marcas de este telefono son mas recientes
    throw e;
  }
  if (!raw) return null;
  const real = typeof raw._code === 'string' && raw._code ? raw._code : code;
  let pb = null;
  if (raw.hasExternalPB) { try { pb = await getDoc('web_data/' + raw.hasExternalPB); } catch (e) {} }
  const c = Object.assign({}, raw);
  c.photos = typeof c.photosPacked === 'string' ? unpackPhotos(c.photosPacked) : (Array.isArray(c.photos) ? c.photos : []);
  delete c.photosPacked;
  if (pb && pb.photobook) { c.photobook = pb.photobook; delete c.hasExternalPB; }
  if (!opts || !opts.skipLive) {
    try {
      const live = await getDoc('web_data/fvm_live_' + safeDocKey(real), ['favorites', 'visitStats.quitar', 'visitStats.avisoQuitar'].concat(c.printSelection && c.printSelection.enabled ? SEL_FIELDS : []));
      if (live && Array.isArray(live.favorites)) c.favorites = live.favorites;
      if (live && Array.isArray(live.printSel)) c.printSel = { ids: live.printSel, at: live.printSelAt || 0, sent: live.printSentAt || 0 };
      const vs = (live && live.visitStats) || {};
      c.pide = { fotos: vs.quitar || {}, aviso: vs.avisoQuitar || 0 };   // fotos que pidio eliminar
    } catch (e) {}
  }
  const out = { code: real, c };
  try { store.set(cacheKey, out); } catch (e) {}
  return out;
}

export function saveFavorites(code, favs) {
  return patchDoc('web_data/fvm_live_' + safeDocKey(code), { favorites: favs, favUpdatedAt: Date.now() }).catch(() => null);
}

// ---------- Seleccion de fotos para imprimir ----------
// Se guarda junto a las favoritas (fvm_live_<codigo>); cada foto se identifica por su archivo de Drive
const SEL_FIELDS = ['printSel', 'printSelAt', 'printSentAt'];
export async function refreshSelection(code) {
  const live = await getDoc('web_data/fvm_live_' + safeDocKey(code), SEL_FIELDS);
  return live && Array.isArray(live.printSel) ? { ids: live.printSel, at: live.printSelAt || 0, sent: live.printSentAt || 0 } : null;
}
// Falla (y la pagina conserva la copia del telefono) si las reglas de Firebase aun no permiten guardarla
export function saveSelection(code, ids, at, sentAt) {
  const data = { printSel: ids, printSelAt: at };
  if (sentAt) data.printSentAt = sentAt;
  return patchDoc('web_data/fvm_live_' + safeDocKey(code), data);
}

// ---------- Visitas (mismo registro que la pagina anterior) ----------
export function deviceId() {
  let id = store.raw('fvm_dev_id');
  if (!id) { id = 'dev_' + Math.random().toString(36).slice(2, 11) + '_' + Date.now().toString(36).slice(-4); try { localStorage.setItem('fvm_dev_id', id); } catch (e) {} }
  return id;
}
export function deviceLabel() {
  const ua = navigator.userAgent || '';
  let os = 'Dispositivo';
  if (/iPhone/i.test(ua)) os = 'iPhone';
  else if (/iPad/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) os = 'iPad';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/Windows/i.test(ua)) os = 'PC Windows';
  else if (/Macintosh|Mac OS/i.test(ua)) os = 'Mac';
  else if (/Linux/i.test(ua)) os = 'PC Linux';
  let br = '';
  if (/Edg\//i.test(ua)) br = 'Edge'; else if (/Chrome\//i.test(ua)) br = 'Chrome'; else if (/Safari\//i.test(ua)) br = 'Safari'; else if (/Firefox\//i.test(ua)) br = 'Firefox';
  return os + (br ? ' (' + br + ')' : '');
}
export async function recordVisit(code, c) {
  try {
    const dev = deviceId();
    const now = Date.now();
    const sk = 'fvm_visit_' + code;
    const last = sess.get(sk, 0);
    let owner = store.raw('fvm_is_owner_device') === '1';
    if (!owner) {
      try { const od = await getDoc('web_data/fvm_owner_devices'); owner = !!(od && od.devices && od.devices[dev]); } catch (e) {}
    }
    let prev = null;
    try {
      const live = await getDoc('web_data/fvm_live_' + safeDocKey(code), ['visitStats.devices.' + dev]);
      prev = live && live.visitStats && live.visitStats.devices ? live.visitStats.devices[dev] || null : null;
    } catch (e) {}
    if (!prev) prev = (c.visitStats && c.visitStats.devices && c.visitStats.devices[dev]) || null;
    const entry = Object.assign({ label: deviceLabel(), count: 0, firstSeen: now, lastSeen: now, isOwner: owner }, prev || {});
    entry.label = deviceLabel(); entry.isOwner = owner;
    if (!last || now - last > 1800000 || !entry.count) { entry.count = (entry.count || 0) + 1; sess.set(sk, now); }
    entry.lastSeen = now;
    const data = { visitStats: { devices: {} } };
    data.visitStats.devices[dev] = entry;
    await patchDoc('web_data/fvm_live_' + safeDocKey(code), data, ['visitStats.devices.' + dev]);
  } catch (e) {}
}
