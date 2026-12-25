// Seleccion de fotos para imprimir: el cliente marca las que quiere impresas y nos manda la lista por WhatsApp.
// Se guarda en su telefono al instante y en la nube (fvm_live_<codigo>) para que el panel la vea.
import { visiblePhotos, enRenglones, forma, fotoHtml, ponFotos } from './gallery.js';
import { ventanaEnvio, galeria } from './envio.js';
import { imgUrl } from '../core/media.js';
const MN = window.MN;
const { $, $$, esc, toast, store, plural, onVisible, debounce, waLink, fmtShort } = MN.util;
const { lightbox } = MN.ui;
const { saveSelection, refreshSelection } = MN.data;
const ic = MN.ic;

let S = null; // estado de la pantalla abierta

export function selConfig(c) {
  const s = c && c.printSelection;
  return s && typeof s === 'object' && s.enabled ? s : null;
}
export const photoId = (p) => (p && (p.driveId || p.src)) || '';
const maxOf = (cfg) => Math.max(0, parseInt(cfg && cfg.max, 10) || 0);
const localKey = (code) => 'mn_sel_' + code;

// Lo mas reciente entre la copia de este telefono y la de la nube (otro telefono pudo elegir)
function merged(code, c, all) {
  const valid = new Set(all.map(photoId));
  const local = store.get(localKey(code), null);
  const cloud = c.printSel || null;
  const loc = local && Array.isArray(local.ids) ? local : null;
  const useLocal = loc && (!cloud || (loc.at || 0) > (cloud.at || 0));
  const src = useLocal ? loc : (cloud || { ids: [], at: 0 });
  // La version mas nueva manda completa (si en el panel se borro la seleccion, tambien se borra el "enviada")
  return { ids: src.ids.filter((id) => valid.has(id)), at: src.at || 0, sent: src.sent || 0, pending: !!(useLocal && loc.at && !loc.synced) };
}

// Resumen para la tarjeta de bienvenida
export function selSummary(code, c) {
  const all = visiblePhotos(c);
  const m = merged(code, c, all);
  return { n: m.ids.length, sent: m.sent, changed: m.sent && m.at > m.sent, max: maxOf(selConfig(c)), cover: all[1] || all[0] || null };
}

function intro() {
  if (S.closed) return S.ids.size ? 'Estas son las ' + plural(S.ids.size, 'foto', 'fotos') + ' que elegiste para imprimir.' : 'Todavía no hay fotos elegidas.';
  if (S.cfg.note) return S.cfg.note;
  return (S.max ? 'Elige ' + S.max + ' fotos para imprimir. ' : '') + 'Toca el círculo de cada foto para elegirla, o tócala para verla en grande. Cuando termines, envíanos tu selección.';
}

export function renderSelection(root, ctx) {
  const c = ctx.c, cfg = selConfig(c);
  const all = visiblePhotos(c);
  const m = merged(ctx.code, c, all);
  S = { code: ctx.code, c, cfg, ctx, all, ids: new Set(m.ids), at: m.at, sent: m.sent, max: maxOf(cfg), closed: !!cfg.closed, set: 'Todas', onlyChosen: !!cfg.closed, shown: 0, dirty: false };
  const sets = Array.from(new Set(all.map((p) => p.set || 'General')));
  root.innerHTML = '<section class="wrap ps' + (S.closed ? ' closed' : '') + '">' +
    '<header class="ps-head"><p class="chip">' + ic('print') + 'Fotos para imprimir</p>' +
      '<h1>' + (S.closed ? 'Tu selección para imprimir' : 'Elige tus fotos para imprimir') + '</h1>' +
      '<p class="sec-desc">' + esc(intro()) + '</p><div class="ps-state" aria-live="polite"></div></header>' +
    (S.closed ? '' : '<div class="gx-bar ps-bar"><div class="gx-bar-in">' +
      '<div class="seg gx-tabs" role="tablist" aria-label="Fotos"><button type="button" role="tab" class="seg-btn on" aria-selected="true" data-tab="all">Todas</button>' +
      '<button type="button" role="tab" class="seg-btn" aria-selected="false" data-tab="sel">' + ic('check') + 'Elegidas <span class="ps-tc"></span></button></div>' +
      (sets.length > 1 ? '<div class="gx-sets" role="group" aria-label="Sets">' + ['Todas'].concat(sets).map((s) => '<button type="button" class="chip-btn' + (s === 'Todas' ? ' on' : '') + '" data-set="' + esc(s) + '">' + esc(s === 'Todas' ? 'Todos los sets' : s) + '</button>').join('') + '</div>' : '') +
    '</div></div>') +
    '<p class="gx-empty muted" hidden></p><div class="gx-grid is-auto ps-grid"></div><div class="gx-more" aria-hidden="true"></div></section>' +
    (S.closed ? '' : '<div class="ps-dock"><div class="ps-dock-in glass-bar"><div class="ps-count" aria-live="polite"><b class="ps-n">0</b><span class="ps-of"></span><i class="ps-meter" aria-hidden="true"><i></i></i></div>' +
      '<button type="button" class="btn btn-jewel ps-send" data-send>' + ic('whatsapp') + '<span>Enviar selección</span></button></div></div>');
  document.documentElement.classList.toggle('has-dock', !S.closed);
  S.acomoda = enRenglones($('.ps-grid', root));
  paintCount(); paintState();
  draw(root, true);
  $$('[data-tab]', root).forEach((b) => {
    b.onclick = () => { S.onlyChosen = b.dataset.tab === 'sel'; $$('[data-tab]', root).forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); }); draw(root, true); };
  });
  $$('[data-set]', root).forEach((b) => { b.onclick = () => { S.set = b.dataset.set; $$('[data-set]', root).forEach((x) => x.classList.toggle('on', x === b)); draw(root, true); }; });
  const send = $('[data-send]', root); if (send) send.onclick = openSend;
  if (m.pending) { S.dirty = true; push(); }
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('pagehide', flush);
}

export function closeSelection() {
  flush();
  document.removeEventListener('visibilitychange', onVis);
  window.removeEventListener('pagehide', flush);
  document.documentElement.classList.remove('has-dock');
  S = null;
}

// ---------- Guardado ----------
function saveLocal(synced) { store.set(localKey(S.code), { ids: Array.from(S.ids), at: S.at, sent: S.sent, synced: !!synced }); }
function upload(sentAt) {
  if (!S) return Promise.resolve();
  const code = S.code, ids = Array.from(S.ids), at = S.at;
  S.dirty = false;
  return saveSelection(code, ids, at, sentAt).then(() => {
    const cur = store.get(localKey(code), null);
    if (cur && cur.at === at) { cur.synced = true; store.set(localKey(code), cur); }
  }).catch(() => { /* sin permiso o sin internet: queda en el telefono y se reintenta al volver */ });
}
const push = debounce(() => { if (S && S.dirty) upload(); }, 800);
function flush() { if (S && S.dirty) upload(); }
async function onVis() {
  if (!S) return;
  if (document.visibilityState === 'hidden') { flush(); return; }
  if (S.dirty) return;
  try {
    const cl = await refreshSelection(S.code);
    if (!S || S.dirty || !cl || (cl.at || 0) <= S.at) return;
    const valid = new Set(S.all.map(photoId));
    S.ids = new Set(cl.ids.filter((id) => valid.has(id))); S.at = cl.at; S.sent = cl.sent || 0;
    saveLocal(true);
    const root = document.getElementById('cpScreen');
    if (root) { paintCount(); paintState(); draw(root, true); }
  } catch (e) {}
}

// ---------- Pintar ----------
function current() {
  return S.all.filter((p) => (S.set === 'Todas' || (p.set || 'General') === S.set) && (!S.onlyChosen || S.ids.has(photoId(p))));
}

function itemHtml(p, k) {
  const on = S.ids.has(photoId(p));
  return '<div class="gx-item ps-item' + (on ? ' on' : '') + '" data-i="' + p.i + '" data-r="' + forma(p) + '">' + fotoHtml(k) +
    (S.closed ? '' : '<button type="button" class="ps-pick" aria-label="Elegir para imprimir" aria-pressed="' + on + '">' + ic('check') + '</button>') + '</div>';
}

function draw(root, reset) {
  const list = current();
  const grid = $('.ps-grid', root), empty = $('.gx-empty', root);
  if (!grid) return;
  if (reset) { grid.innerHTML = ''; S.shown = 0; }
  empty.hidden = !!list.length;
  if (!list.length) empty.textContent = S.onlyChosen ? (S.closed ? 'No elegiste fotos.' : 'Toca el círculo de las fotos que quieras imprimir y aquí las verás.') : 'Este set no tiene fotos.';
  const next = list.slice(S.shown, S.shown + 60);
  grid.insertAdjacentHTML('beforeend', next.map((p, k) => itemHtml(p, S.shown + k)).join(''));
  S.shown += next.length;
  S.acomoda(); ponFotos(grid, S.all);
  $$('.ps-item:not([data-w])', grid).forEach((it) => {
    it.dataset.w = '1';
    $('.gx-open', it).onclick = () => openViewer(+it.dataset.i);
    const pk = $('.ps-pick', it);
    if (pk) pk.onclick = (e) => { e.stopPropagation(); const p = S.all.find((x) => x.i === +it.dataset.i); if (p) toggle(p); };
  });
  const more = $('.gx-more', root);
  if (S.shown < list.length) onVisible(more, () => { if (S) draw(root, false); }, '900px');
}

function paintCount() {
  const n = S.ids.size;
  const ne = $('.ps-n'); if (ne) ne.textContent = n;
  const of = $('.ps-of'); if (of) of.textContent = ' ' + (S.max ? 'de ' + S.max + ' elegidas' : (n === 1 ? 'foto elegida' : 'fotos elegidas'));
  const me = $('.ps-meter'); if (me) { me.hidden = !S.max; me.firstChild.style.width = S.max ? Math.min(100, Math.round((n / S.max) * 100)) + '%' : '0'; }
  const tc = $('.ps-tc'); if (tc) tc.textContent = n ? '(' + n + ')' : '';
  const dk = $('.ps-dock'); if (dk) dk.classList.toggle('full', !!S.max && n >= S.max);
}

function paintState() {
  const box = $('.ps-state'); if (!box) return;
  const changed = S.sent && S.at > S.sent;
  let h = '';
  if (S.closed) h = '<div class="ps-note glass">' + ic('lock') + '<p>La selección ya está cerrada. Si necesitas cambiar algo, <a target="_blank" rel="noopener" href="' + esc(waLink(S.ctx.waNum, 'Hola, quisiera cambiar mi selección de fotos para imprimir.\n*Galería:* ' + (S.c.name || '') + '\n*Código:* ' + S.code)) + '">escríbenos por WhatsApp</a>.</p></div>';
  else if (changed) h = '<div class="ps-note glass warn">' + ic('bell') + '<p>Hiciste cambios después de enviarnos tu selección. Envíala de nuevo para que nos lleguen.</p></div>';
  else if (S.sent) h = '<div class="ps-note glass ok">' + ic('check') + '<p>Nos enviaste tu selección el ' + esc(fmtShort(S.sent)) + '. Si cambias algo, vuelve a enviarla.</p></div>';
  box.innerHTML = h;
  const lbl = $('.ps-send span'); if (lbl) lbl.textContent = changed ? 'Enviar cambios' : (S.sent ? 'Enviar de nuevo' : 'Enviar selección');
}

function toggle(p) {
  if (!S || S.closed) return false;
  const id = photoId(p);
  if (S.ids.has(id)) S.ids.delete(id);
  else {
    if (S.max && S.ids.size >= S.max) { toast('Ya elegiste tus ' + S.max + ' fotos. Quita una para elegir otra.', 3800); return false; }
    S.ids.add(id);
    if (S.max && S.ids.size === S.max) toast('¡Listo! Ya elegiste tus ' + S.max + ' fotos. Cuando quieras, envíanos tu selección.', 4500);
  }
  S.at = Date.now(); S.dirty = true;
  saveLocal(false); push();
  const on = S.ids.has(id);
  const it = document.querySelector('.ps-item[data-i="' + p.i + '"]');
  if (it) {
    if (S.onlyChosen && !on) { it.remove(); S.shown--; S.acomoda(); }
    else { it.classList.toggle('on', on); const b = $('.ps-pick', it); if (b) { b.setAttribute('aria-pressed', on); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } }
  }
  if (S.onlyChosen) { const root = document.getElementById('cpScreen'); const e = root && $('.gx-empty', root); if (e && !S.ids.size) { e.hidden = false; e.textContent = 'Toca el círculo de las fotos que quieras imprimir y aquí las verás.'; } }
  paintCount(); paintState();
  return true;
}

// Se abre por foto (no por posicion): en "Elegidas" la lista cambia al quitar fotos
function openViewer(i) {
  const list = current();
  lightbox(list.map((p) => ({ src: imgUrl(p, 2200), alt: p.name || '', caption: p.name || '' })), Math.max(0, list.findIndex((p) => p.i === i)), {
    label: 'Fotos para imprimir',
    actions: S.closed ? [] : [{ icon: 'check', cls: 'pick', label: 'Elegir para imprimir', active: (n) => !!S && S.ids.has(photoId(list[n])), onClick: (n) => toggle(list[n]) }]
  });
}

// ---------- Enviar por WhatsApp ----------
function chosen() { return S.all.filter((p) => S.ids.has(photoId(p))); }
function openSend() {
  const list = chosen();
  if (!list.length) { toast('Primero elige al menos una foto.'); return; }
  const short = S.max && list.length < S.max;
  ventanaEnvio({
    titulo: 'Enviar tu selección', lista: list, waNum: S.ctx.waNum, volver: 'Seguir eligiendo', ejemplo: 'Ej. La foto del brindis en tamaño grande',
    texto: short ? 'Elegiste <b>' + list.length + ' de ' + S.max + '</b> fotos. Puedes enviarla así o seguir eligiendo.' : 'Elegiste <b>' + plural(list.length, 'foto', 'fotos') + '</b>.',
    mensaje: 'Hola, ya elegí mis fotos para imprimir.' + galeria(S.c, S.code) + '\n*Fotos elegidas:* ' + list.length + (S.max ? ' de ' + S.max : ''),
    gracias: '¡Gracias! Revisaremos tu selección y te confirmamos por WhatsApp.',
    alEnviar: () => {
      if (!S) return;
      const now = Date.now();
      S.at = now; S.sent = now;
      saveLocal(false); upload(now);
      paintState();
    }
  });
}
