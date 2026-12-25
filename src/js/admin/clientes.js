// Panel: galerias de clientes (mismo formato que la pagina anterior).
import * as C from './contactos.js';
import * as Q from './solicitudes.js';
import { fotoId } from '../core/fotoid.js';
import { packPhotos, unpackPhotos, iframeHtmlFor, embedSrc, imgUrl, folderId } from '../core/media.js';
const MN = window.MN;
const { $, $$, esc, toast, slugify, randomId, pageUrl, waShare, copyText, fmtShort, toInputDate, parseDate, plural } = MN.util;
const { safeDocKey, cleanCode } = MN.data;
const { openModal } = MN.ui;
const ic = MN.ic;

export const TIPOS = [['boda', 'Boda'], ['xv', 'XV años'], ['sesion', 'Sesión'], ['bautizo', 'Bautizo'], ['comunion', 'Primera comunión'], ['presentacion', 'Presentación'], ['graduacion', 'Graduación'], ['cumple', 'Cumpleaños'], ['evento', 'Otro evento']];
// Campos que se leen para la lista (de las galerias y de su actividad en fvm_live_)
const MASK = ['_code', 'name', 'event', 'eventType', 'eventDate', 'createdAt', 'expireAt', 'expireNotice', 'isHidden', 'isProvisional', 'galleryCover', 'hasPhotos', 'hasVideo', 'hasPhotobook', 'eventoId', 'printSelection', 'printSel', 'printSelAt', 'printSentAt', 'visitStats.quitar', '_updatedAt'];
const DEF_DUR = [{ label: '1 mes', days: 30 }, { label: '3 meses', days: 90 }, { label: '6 meses', days: 180 }, { label: '1 año', days: 365 }];
const DAY = 86400000;
let filter = 'todas', term = '';

function codeOf(d) { return d._code || d._id.replace(/^fvm_client_/, ''); }
function stateOf(d) {
  if (d.isHidden) return ['off', 'Oculta'];
  if (d.isProvisional) return ['info', 'Provisional'];
  const forced = d.expireNotice === 'on';
  if (!d.expireAt) return forced ? ['warn', 'Aviso activo'] : ['ok', 'Sin vencimiento'];
  const days = Math.ceil((d.expireAt - Date.now()) / DAY);
  if (days < 0) return ['bad', 'Vencida'];
  if (days <= 15) return ['warn', 'Vence en ' + plural(days, 'día', 'días')];
  return forced ? ['warn', 'Aviso activo'] : ['ok', 'Activa'];
}
function galleryLink(code) { return pageUrl('c=' + encodeURIComponent(code)); }
const selActive = (c) => !!(c.printSelection && c.printSelection.enabled && !c.printSelection.closed);
export function shareText(c, code) {
  return 'Hola' + (c.name ? ' ' + c.name : '') + ', tu galería ya está lista ✨\n' + galleryLink(code) +
    (selActive(c) ? '\n\nAhí mismo puedes elegir las fotos que quieres imprimir y enviarnos tu selección.' : '') +
    '\n\nTambién puedes entrar desde nuestra página con tu código: ' + code + '\nTip: ábrela y elige "Instalar app" para tenerla siempre a la mano.';
}
// Recordatorio de vencimiento que se le manda al cliente desde tu WhatsApp
export function reminderText(c, code) {
  const hi = 'Hola' + (c.name ? ' ' + c.name : '') + ', te escribimos de Foto y Video Montenegro. ';
  const ask = 'Si quieres más tiempo o conocer los costos para mantenerla activa, respóndenos por aquí.';
  const link = '\n' + galleryLink(code);
  if (!c.expireAt) return hi + 'Tu galería está por vencer. ' + ask + link;
  if (c.expireAt < Date.now()) return hi + 'Tu galería venció el ' + fmtShort(c.expireAt) + ', pero tus fotos siguen guardadas. Si quieres reactivarla o conocer los costos para mantenerla activa, respóndenos por aquí.' + link;
  return hi + 'Tu galería estará disponible hasta el ' + fmtShort(c.expireAt) + '. ' + ask + ' Te recomendamos descargar tus fotos antes de esa fecha.' + link;
}
// Estado de la seleccion para imprimir (en la tarjeta de la lista)
function selLine(d, live) {
  const ps = d.printSelection || {};
  const n = live && Array.isArray(live.printSel) ? live.printSel.length : 0;
  const sent = n && live.printSentAt ? live.printSentAt : 0, at = (live && live.printSelAt) || 0;
  const t = !n ? (ps.closed ? 'Selección cerrada' : 'Selección para imprimir') :
    (ps.closed ? 'Selección cerrada' : sent ? (at > sent ? 'Selección con cambios' : 'Selección recibida ' + fmtShort(sent)) : 'Eligiendo fotos') + ' · ' + plural(n, 'foto', 'fotos').replace(' ', '\u00a0');
  return '<span class="cl-sel' + (sent && !ps.closed ? ' new' : '') + '">' + ic('print') + esc(t) + '</span>';
}

export async function clientes(A) {
  A.loading();
  let all;
  try { [all] = await Promise.all([A.api.list('web_data', MASK), C.load(A, true)]); } catch (e) { A.fail(e); return; }
  const docs = all.filter((d) => /^fvm_client_/.test(d._id));
  A.cache.live = {};
  all.forEach((d) => { if (/^fvm_live_/.test(d._id)) A.cache.live[d._id.replace(/^fvm_live_/, '')] = d; });
  docs.sort((a, b) => (b.createdAt || b._updatedAt || 0) - (a.createdAt || a._updatedAt || 0));
  A.cache.clients = docs;
  list(A);
}

function list(A) {
  const docs = A.cache.clients || [], liveOf = (d) => A.cache.live[d._id.replace(/^fvm_client_/, '')];
  A.main.innerHTML = '<div class="adm-head"><div><h2>Clientes</h2><p class="muted">' + plural(docs.length, 'galería', 'galerías') + '</p></div>' +
    '<button type="button" class="btn btn-jewel" data-new>' + ic('plus') + 'Nueva galería</button></div>' +
    Q.aviso(docs.map((d) => [codeOf(d), d.name || codeOf(d), Q.cuantas(liveOf(d))]).filter((x) => x[2])) +
    '<div class="adm-tools"><input class="field" type="search" placeholder="Buscar por nombre o código" aria-label="Buscar" value="' + esc(term) + '">' +
    '<div class="adm-seg" role="tablist">' + [['todas', 'Todas'], ['activas', 'Activas'], ['vencer', 'Por vencer'], ['vencidas', 'Vencidas'], ['ocultas', 'Ocultas']]
      .map((f) => '<button type="button" role="tab" aria-selected="' + (filter === f[0]) + '" data-f="' + f[0] + '">' + f[1] + '</button>').join('') + '</div></div>' +
    '<div class="cl-grid"></div>';
  const grid = $('.cl-grid', A.main);
  const paint = () => {
    const t = slugify(term);
    const shown = docs.filter((d) => {
      const st = stateOf(d)[0], code = codeOf(d);
      if (t && slugify((d.name || '') + ' ' + code + ' ' + (d.event || '')).indexOf(t) === -1) return false;
      if (filter === 'activas') return st === 'ok' || st === 'warn';
      if (filter === 'vencer') return st === 'warn';
      if (filter === 'vencidas') return st === 'bad';
      if (filter === 'ocultas') return st === 'off';
      return true;
    });
    grid.innerHTML = shown.length ? shown.map((d) => {
      const code = codeOf(d), st = stateOf(d), tel = C.telOf('clientes', code);
      const live = liveOf(d), pide = Q.cuantas(live);
      return '<article class="cl-card glass"><button type="button" class="cl-open" data-edit="' + esc(code) + '">' +
        '<span class="cl-cover"' + (d.galleryCover ? ' style="background-image:url(&quot;' + esc(imgUrl(d.galleryCover, 300)) + '&quot;)"' : '') + '>' + (d.galleryCover ? '' : ic('image')) + '</span>' +
        '<span class="cl-info"><b>' + esc(d.name || code) + '</b><span>' + esc([d.event, d.eventDate ? fmtShort(d.eventDate) : ''].filter(Boolean).join(' · ')) + '</span><code>' + esc(code) + '</code>' +
        (d.printSelection && d.printSelection.enabled ? selLine(d, live) : '') +
        (pide ? '<span class="cl-sel pide">' + ic('trash') + 'Pide eliminar ' + plural(pide, 'foto', 'fotos') + '</span>' : '') + '</span>' +
        '<span class="pill ' + st[0] + '">' + esc(st[1]) + '</span></button>' +
        '<div class="cl-acts"><a class="icon-btn" href="' + esc(galleryLink(code)) + '" target="_blank" rel="noopener" aria-label="Ver galería">' + ic('eye') + '</a>' +
        (st[0] === 'warn' || st[0] === 'bad' ? '<a class="icon-btn" href="' + esc(C.waTo(tel, reminderText(d, code))) + '" target="_blank" rel="noopener" aria-label="Avisarle que vence" title="Avisarle que vence">' + ic('bell') + '</a>' : '') +
        '<a class="icon-btn" href="' + esc(C.waTo(tel, shareText(d, code))) + '" target="_blank" rel="noopener" aria-label="' + (tel ? 'Enviar a su WhatsApp' : 'Enviar por WhatsApp') + '">' + ic('whatsapp') + '</a></div></article>';
    }).join('') : '<p class="adm-empty muted">' + (docs.length ? 'Nada coincide con la búsqueda.' : 'Aún no hay galerías. Crea la primera.') + '</p>';
  };
  paint();
  const search = $('input[type="search"]', A.main);
  search.oninput = MN.util.debounce(() => { term = search.value; paint(); }, 150);
  $$('[data-f]', A.main).forEach((b) => { b.onclick = () => { filter = b.dataset.f; $$('[data-f]', A.main).forEach((x) => x.setAttribute('aria-selected', x === b)); paint(); }; });
  $('[data-new]', A.main).onclick = () => edit(A, null);
  grid.onclick = (e) => { const b = e.target.closest('[data-edit]'); if (b) edit(A, b.dataset.edit); };
  $$('.qt-aviso [data-edit]', A.main).forEach((b) => { b.onclick = () => edit(A, b.dataset.edit); });
}

// ---------- Editor ----------
function suggestCode(f) {
  const words = slugify(f.name || '').split('-').filter((w) => w && ['y', 'de', 'del', 'la', 'el', 'los', 'las'].indexOf(w) === -1).slice(0, 2).join('-') || 'cliente';
  if (f.isProvisional) return 'sel-' + words + '-' + randomId(4);
  const d = parseDate(f.eventDate);
  const dd = d ? ('0' + d.getDate()).slice(-2) + ('0' + (d.getMonth() + 1)).slice(-2) + String(d.getFullYear()).slice(-2) : '';
  return [f.eventType || 'evento', words, dd, randomId(4)].filter(Boolean).join('-');
}
function pbToText(pb) {
  if (!pb) return '';
  const lines = [];
  if (pb.cover) lines.push(pb.cover);
  (pb.spreads || []).filter(Boolean).forEach((s) => lines.push(s));
  if (pb.hasBackCover && pb.back) lines.push(pb.back);
  return lines.filter((x) => typeof x === 'string' && x.indexOf('data:') !== 0).join('\n');
}
function pbHasData(pb) { return !!(pb && (pb.cover || (pb.spreads || []).some(Boolean))); }
function linkOf(raw) { return embedSrc(raw || '') || ''; }

async function edit(A, code) {
  A.loading();
  let raw = null, live = null, eventos = [];
  try {
    if (code) {
      raw = await A.api.get('web_data/fvm_client_' + safeDocKey(code));
      if (!raw) { toast('No se encontró esa galería.'); clientes(A); return; }
      if (raw.hasExternalPB) { const pb = await A.api.get('web_data/' + raw.hasExternalPB); if (pb && pb.photobook) raw.photobook = pb.photobook; }
      live = await A.api.get('web_data/fvm_live_' + safeDocKey(code)).catch(() => null);
      // Lo mas reciente tambien para la lista (por si eligio o envio algo mientras tanto)
      if (A.cache.live) { if (live) A.cache.live[safeDocKey(code)] = live; else delete A.cache.live[safeDocKey(code)]; }
    }
    eventos = await A.api.list('eventos', ['titulo', 'fecha']).catch(() => []);
  } catch (e) { A.fail(e); return; }
  const isNew = !raw;
  let c = raw || { name: '', event: '', eventType: 'boda', eventDate: '', portalStyle: 'clasica', defaultLayout: 'auto', durationDays: 90, expireAt: Date.now() + 90 * DAY, hiddenSets: {} };
  const E = { photos: unpackPhotos(c.photosPacked || ''), hidden: Object.assign({}, c.hiddenSets || {}), cover: c.galleryCover || '', codeTouched: false };
  if (!E.photos.length && Array.isArray(c.photos)) E.photos = c.photos;
  E.ids = E.photos.map(fotoId);   // como estan guardadas en la nube
  E.quitadas = new Set(E.ids.filter((id, i) => E.photos[i].fuera));
  const v = c.video || {};
  const S = A.settings();
  const presets = (Array.isArray(S.durationPresets) && S.durationPresets.length ? S.durationPresets : DEF_DUR).filter((p) => p && p.days);
  const pb = c.photobook || {};
  const U = A.U;

  A.main.innerHTML = '<div class="adm-head"><div><button type="button" class="adm-back" data-back>' + ic('left') + 'Clientes</button><h2>' + (isNew ? 'Nueva galería' : esc(c.name || code)) + '</h2>' +
    (isNew ? '' : '<p class="muted"><code>' + esc(code) + '</code></p>') + '</div>' +
    (isNew ? '' : '<div class="adm-head-acts"><a class="btn btn-clear btn-sm" target="_blank" rel="noopener" href="' + esc(galleryLink(code)) + '">' + ic('eye') + 'Ver</a><button type="button" class="btn btn-clear btn-sm" data-share>' + ic('share') + 'Compartir</button></div>') + '</div>' +
    '<form class="adm-form" novalidate><div class="cl-pide" hidden></div>' +
    U.card('Datos', U.row(U.text('name', 'Nombre del cliente', c.name, { req: true, ph: 'Ej. Ana y Luis' }) + U.text('event', 'Evento (texto que ve el cliente)', c.event, { ph: 'Ej. Boda' })) +
      C.telField(U, isNew ? '' : C.telOf('clientes', code), 'su galería y los avisos') +
      U.row(U.select('eventType', 'Tipo', c.eventType || 'evento', TIPOS, { half: true }) + U.text('eventDate', 'Fecha del evento', c.eventDate, { type: 'date', half: true })) +
      U.text('code', 'Código de acceso', isNew ? suggestCode(c) : code, { ro: !isNew, hint: isNew ? 'Se usa en el enlace. Solo minúsculas, números y guiones.' : 'El código no se puede cambiar.' }) +
      U.check('isProvisional', 'Galería provisional', c.isProvisional, 'Fotos sin editar para que el cliente marque con corazón las que quiere que editemos.'), { icon: 'users' }) +
    U.card('Fotos', U.text('driveFolderUrl', 'Carpeta de Google Drive', c.driveFolderUrl, { ph: 'https://drive.google.com/drive/folders/...', hint: 'La carpeta debe estar compartida como "Cualquier persona con el enlace". Cada subcarpeta se vuelve un grupo.' }) +
      '<div class="af-acts"><button type="button" class="btn btn-clear btn-sm" data-import>' + ic('download') + 'Importar fotos de la carpeta</button></div>' +
      '<div class="cl-sets"></div>' +
      '<div class="cl-cover-pick"><p class="lbl">Portada</p><div class="cl-cover-row"><span class="cl-cover big"></span><div><button type="button" class="btn btn-ghost btn-sm" data-pick-cover>' + ic('image') + 'Elegir de las fotos</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-clear-cover>Automática</button></div></div></div>' +
      U.select('defaultLayout', 'Vista inicial de la galería', c.defaultLayout === 'grid' ? 'grid' : 'auto', [['auto', 'Fotos completas, por renglones'], ['grid', 'Cuadrícula (todas cuadradas)']]), { icon: 'image' }) +
    U.card('Selección para imprimir', selCardHtml(U, c, live, E, isNew), { icon: 'print', cls: 'cl-selcard' }) +
    U.card('Fotolibro', U.area('pbText', 'Páginas del fotolibro', pbToText(pb), { rows: 4, ph: 'Una dirección por línea: portada, páginas abiertas y al final la contraportada', hint: 'O impórtalas de una carpeta de Drive (en orden por nombre).' }) +
      (JSON.stringify(pb).indexOf('data:image') !== -1 ? '<p class="af-hint">' + ic('lock') + ' Este fotolibro tiene im\u00e1genes guardadas en la nube; se conservan mientras no cambies la lista.</p>' : '') +
      U.check('pbBack', 'La última imagen es la contraportada', pb.hasBackCover) +
      '<div class="af-row">' + U.text('pbFolder', 'Carpeta del fotolibro', '', { ph: 'https://drive.google.com/drive/folders/...' }) + '<div class="af af-btn"><button type="button" class="btn btn-clear btn-sm" data-import-pb>' + ic('download') + 'Importar</button></div></div>' +
      '<div class="pb-strip"></div>', { icon: 'book' }) +
    U.card('Video', U.row(U.text('trTitle', 'Título del tráiler', v.trailerTitle || 'Mini tráiler') + U.text('trUrl', 'Enlace del tráiler', linkOf(v.trailerId), { ph: 'YouTube, Google Drive o Vimeo' })) +
      U.row(U.text('fullTitle', 'Título de la película', v.title || 'Película completa') + U.text('fullUrl', 'Enlace de la película', linkOf(v.youtubeId), { ph: 'YouTube, Google Drive o Vimeo' })) +
      U.repeater('extras', (v.extraVideos || []).map((x) => ({ title: x.title, url: linkOf(x.url) })), [['title', 'Título'], ['url', 'Enlace']], { label: 'Videos adicionales', add: 'Agregar video' }) +
      U.text('videoDownloadUrl', 'Enlace para descargar el video (opcional)', c.videoDownloadUrl, { ph: 'Enlace de Google Drive del archivo' }), { icon: 'film' }) +
    U.card('Estilo y acceso', U.select('portalStyle', 'Estilo de la galería', c.portalStyle === 'cine' ? 'cine' : 'clasica', [['clasica', 'Clásico (menú con tarjetas)'], ['cine', 'Portada de cine con intro']]) +
      '<div class="cine-only">' + U.area('cineDesc', 'Descripción en la portada de cine', c.cineDesc, { rows: 2 }) + '</div>' +
      '<p class="lbl">Disponible hasta</p><div class="dur-chips">' + presets.map((p) => '<button type="button" class="chip" data-days="' + p.days + '">' + esc(p.label) + '</button>').join('') + '<button type="button" class="chip" data-days="0">Sin vencimiento</button></div>' +
      U.text('expire', 'Fecha de vencimiento', c.expireAt ? toInputDate(c.expireAt) : '', { type: 'date', hint: 'Al vencer, el cliente ve un aviso para pedir más tiempo por WhatsApp.' }) +
      U.select('expireNotice', 'Aviso "Tu galería está por vencer"', c.expireNotice || 'auto', [['auto', 'Automático: 15 días antes de vencer'], ['on', 'Mostrarlo ya'], ['off', 'No mostrarlo']], { hint: 'Le pide a tu cliente que te escriba para pedir más tiempo o conocer los costos para mantener su galería.' }) +
      (isNew ? '' : '<div class="af-acts"><button type="button" class="btn btn-clear btn-sm" data-remind>' + ic('bell') + 'Recordárselo por WhatsApp</button></div>') +
      U.check('isHidden', 'Ocultar galería', c.isHidden, 'El cliente verá un aviso en lugar de sus fotos.') +
      U.select('eventoId', 'Fotos de invitados (QR)', c.eventoId || '', [['', 'Ninguno']].concat(eventos.map((e) => [e._id, (e.titulo || e._id) + (e.fecha ? ' (' + fmtShort(e.fecha) + ')' : '')])), { hint: 'Las fotos que suban sus invitados aparecerán en su galería.' }), { icon: 'settings' }) +
    (isNew ? '' : U.card('Actividad', '<div class="act-in">' + activityHtml(c, live, E) + '</div>', { icon: 'star', cls: 'cl-activity' })) +
    '<div class="adm-save"><button type="submit" class="btn btn-jewel" data-save>' + ic('check') + '<span>Guardar<span class="sv-que"> galería</span></span></button>' +
    (isNew ? '' : '<button type="button" class="btn btn-danger btn-sm" data-del>' + ic('trash') + 'Eliminar galería</button>') + '</div></form>';

  const form = $('.adm-form', A.main);
  U.wireRepeaters(form);
  $('[data-back]', A.main).onclick = () => list(A);
  const f = (n) => form.elements[n];
  // Codigo sugerido mientras es nuevo
  if (isNew) {
    f('code').addEventListener('input', () => { E.codeTouched = true; });
    const sug = () => { if (!E.codeTouched) f('code').value = suggestCode(U.read(form)); };
    ['name', 'eventType', 'eventDate', 'isProvisional'].forEach((n) => f(n).addEventListener('change', sug));
    f('name').addEventListener('input', MN.util.debounce(sug, 300));
  }
  // Estilo de cine
  const cineToggle = () => { $('.cine-only', form).hidden = f('portalStyle').value !== 'cine'; };
  f('portalStyle').onchange = cineToggle; cineToggle();
  // Seleccion para imprimir
  const selToggle = () => { $('.sel-opts', form).hidden = !f('selOn').checked; };
  f('selOn').addEventListener('change', selToggle); selToggle();
  const wireSel = () => {
    const ver = $('[data-sel-ver]', form);
    if (ver) ver.onclick = () => { const ph = selPhotos(E, live); photosModal('Para imprimir (' + ph.length + ')', ph); };
    const rs = $('[data-sel-reset]', form);
    if (rs) rs.onclick = async () => {
      if (!(await U.confirmBox('Borrar selección', 'Se quitarán las fotos que eligió ' + (c.name || 'tu cliente') + ' y podrá empezar de nuevo.', 'Borrar selección', true))) return;
      try {
        const now = Date.now();
        await A.api.merge('web_data/fvm_live_' + safeDocKey(code), { printSel: [], printSelAt: now }, ['printSel', 'printSelAt', 'printSentAt']);
        live = Object.assign(live || {}, { printSel: [], printSelAt: now }); delete live.printSentAt;
        if (A.cache.live) A.cache.live[safeDocKey(code)] = live;
        $('.sel-sum', form).innerHTML = selSummaryHtml(live, E); wireSel();
        toast('Selección borrada.');
      } catch (er) { toast(U.errMsg(er), 5000); }
    };
  };
  wireSel();
  // Recordatorio de vencimiento directo a su WhatsApp
  const rb = $('[data-remind]', form);
  if (rb) rb.onclick = () => {
    const d = U.read(form);
    const ex = d.expire ? parseDate(d.expire + 'T12:00').getTime() : null;
    window.open(C.waTo(MN.util.digits(d.tel), reminderText({ name: d.name, expireAt: ex }, code)), '_blank', 'noopener');
  };
  // Vencimiento
  $$('[data-days]', form).forEach((b) => { b.onclick = () => { const d = +b.dataset.days; f('expire').value = d ? toInputDate(Date.now() + d * DAY) : ''; E.days = d || null; }; });
  // Fotos
  const paintSets = () => {
    const sets = {}, vis = E.photos.filter(Q.enGaleria), nf = E.photos.length - vis.length;
    vis.forEach((p) => { const s = p.set || 'General'; sets[s] = (sets[s] || 0) + 1; });
    const names = Object.keys(sets);
    $('.cl-sets', form).innerHTML = E.photos.length ? '<p class="lbl">' + plural(vis.length, 'foto', 'fotos') + (names.length > 1 ? ' en ' + names.length + ' grupos' : '') + '</p>' +
      (names.length > 1 ? '<ul class="set-list">' + names.map((s) => '<li><span>' + esc(s) + ' <small class="muted">(' + sets[s] + ')</small></span><label class="check"><input type="checkbox" data-set="' + esc(s) + '"' + (E.hidden[s] ? '' : ' checked') + '>Visible</label></li>').join('') + '</ul>' : '') +
      (nf ? '<p class="af-hint">' + plural(nf, 'foto eliminada', 'fotos eliminadas') + ' de la galería. <button type="button" class="link-btn" data-fuera>Ver o regresar</button></p>' : '')
      : '<p class="af-hint">Todavía no hay fotos. Pega la carpeta de Drive y toca Importar.</p>';
    $$('[data-set]', form).forEach((x) => { x.onchange = () => { if (x.checked) delete E.hidden[x.dataset.set]; else E.hidden[x.dataset.set] = true; }; });
    const fu = $('[data-fuera]', form); if (fu) fu.onclick = () => Q.eliminadas(A, E, code, repinta);
    const cv = $('.cl-cover.big', form);
    const src = E.cover || (vis[0] && vis[0].src) || '';
    cv.style.backgroundImage = src ? 'url("' + imgUrl(src, 400).replace(/"/g, '%22') + '")' : '';
    cv.innerHTML = src ? '' : ic('image');
    $('[data-clear-cover]', form).hidden = !E.cover;
  };
  paintSets();
  // Al eliminar o regresar fotos cambian los numeros de las demas tarjetas
  const repinta = () => {
    paintSets();
    $('.sel-sum', form).innerHTML = selSummaryHtml(live, E); wireSel();
    $('.act-in', form).innerHTML = activityHtml(c, live, E); wireAct();
  };
  if (!isNew) Q.tarjeta(A, $('.cl-pide', form), E, code, c.name, live, repinta);
  $('[data-import]', form).onclick = async (e) => {
    const btn = e.currentTarget;
    const fid = folderId(f('driveFolderUrl').value);
    const key = (S.driveApiKey || '').trim();
    if (!fid) { toast('Pega primero el enlace de la carpeta de Drive.'); f('driveFolderUrl').focus(); return; }
    if (!key) { toast('Falta la clave de Google Drive en Ajustes.', 4500); return; }
    const hay = E.photos.filter(Q.enGaleria).length;
    if (hay && !(await U.confirmBox('Reemplazar fotos', 'Se cambiarán las ' + hay + ' fotos actuales por las de la carpeta. Las favoritas de tu cliente se conservan.', 'Reemplazar'))) return;
    U.busy(btn, true, 'Leyendo carpeta…');
    try {
      const ph = await A.api.drivePhotos(fid, key);
      ph.forEach((p) => { if (E.quitadas.has(fotoId(p))) p.fuera = true; });
      E.photos = ph;
      const nf = ph.filter((p) => p.fuera).length;
      toast(ph.length ? 'Se importaron ' + plural(ph.length - nf, 'foto', 'fotos') + '.' + (nf ? (nf === 1 ? ' La que eliminaste sigue' : ' Las ' + nf + ' que eliminaste siguen') + ' fuera.' : '') : 'La carpeta no tiene fotos (o no está compartida).', 4000);
    } catch (er) { toast(er.code === 404 || er.code === 403 ? 'No se pudo abrir la carpeta. Revisa que esté compartida con cualquier persona con el enlace.' : U.errMsg(er), 5000); }
    U.busy(btn, false);
    paintSets();
  };
  $('[data-pick-cover]', form).onclick = () => {
    const vis = E.photos.filter(Q.enGaleria);
    if (!vis.length) { toast('Primero importa las fotos.'); return; }
    const m = openModal({ title: 'Elige la portada', wide: true, html: '<div class="samples-grid cover-grid">' + vis.slice(0, 120).map((p, i) => '<button type="button" data-i="' + i + '" aria-label="Foto ' + (i + 1) + '"><img loading="lazy" alt="" src="' + esc(imgUrl(p.src, 300)) + '"></button>').join('') + '</div>' });
    $$('[data-i]', m.body).forEach((b) => { b.onclick = () => { E.cover = vis[+b.dataset.i].src; paintSets(); m.close(); }; });
  };
  $('[data-clear-cover]', form).onclick = () => { E.cover = ''; paintSets(); };
  // Fotolibro
  const pbLines = () => f('pbText').value.split('\n').map((x) => x.trim()).filter(Boolean);
  const paintPb = () => {
    const l = pbLines(), back = f('pbBack').checked && l.length > 1;
    $('.pb-strip', form).innerHTML = l.map((src, i) => '<figure><img loading="lazy" alt="" src="' + esc(imgUrl(src, 300)) + '"><figcaption>' + (i === 0 ? 'Portada' : back && i === l.length - 1 ? 'Contraportada' : 'Pág. ' + i) + '</figcaption></figure>').join('');
  };
  f('pbText').addEventListener('input', MN.util.debounce(paintPb, 400)); f('pbBack').addEventListener('change', paintPb); paintPb();
  ['input', 'change'].forEach((ev) => { f('pbText').addEventListener(ev, () => { E.pbDirty = true; }); f('pbBack').addEventListener(ev, () => { E.pbDirty = true; }); });
  $('[data-import-pb]', form).onclick = async (e) => {
    const btn = e.currentTarget;
    const fid = folderId(f('pbFolder').value), key = (S.driveApiKey || '').trim();
    if (!fid) { toast('Pega el enlace de la carpeta del fotolibro.'); return; }
    if (!key) { toast('Falta la clave de Google Drive en Ajustes.'); return; }
    U.busy(btn, true, 'Leyendo…');
    try { const imgs = await A.api.driveImages(fid, key); f('pbText').value = imgs.join('\n'); E.pbDirty = true; paintPb(); toast(imgs.length ? plural(imgs.length, 'imagen importada', 'imágenes importadas') + '.' : 'La carpeta no tiene imágenes.'); }
    catch (er) { toast('No se pudo abrir la carpeta. Revisa que esté compartida.', 4500); }
    U.busy(btn, false);
  };
  // Compartir / eliminar
  const sb = $('[data-share]', A.main); if (sb) sb.onclick = () => shareModal(c, code);
  const db = $('[data-del]', form);
  if (db) db.onclick = async () => {
    if (!(await U.confirmBox('Eliminar galería', 'Se borrará la galería de ' + (c.name || code) + ' de la nube. Las fotos en Google Drive no se tocan.', 'Eliminar', true))) return;
    try {
      const key = safeDocKey(code);
      await A.api.del('web_data/fvm_client_' + key);
      if (raw.hasExternalPB) await A.api.del('web_data/' + raw.hasExternalPB).catch(() => {});
      await A.api.del('web_data/fvm_live_' + key).catch(() => {});
      await C.saveTel(A, 'clientes', code, '').catch(() => {});
      await A.api.merge('web_data/fvm_admin_index', { updatedAt: Date.now() }, ['clientDocs.' + code, 'updatedAt']);
      A.cache.clients = (A.cache.clients || []).filter((d) => codeOf(d) !== code);
      toast('Galería eliminada.');
      list(A);
    } catch (er) { toast(U.errMsg(er), 5000); }
  };
  const wireAct = () => { const b = $('[data-favs]', form); if (b) b.onclick = () => favsModal(E, live); };
  wireAct();
  // Guardar
  form.onsubmit = async (e) => {
    e.preventDefault();
    const btn = $('[data-save]', form);
    const d = U.read(form);
    if (!d.name) { toast('Escribe el nombre del cliente.'); f('name').focus(); return; }
    const newCode = isNew ? cleanCode(d.code).replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '') : code;
    // Solo se revisa al crear: las galerias que ya existen conservan su codigo tal cual (aunque traiga n, acentos o _)
    if (isNew && !/^[a-z0-9][a-z0-9-]{2,60}$/.test(newCode)) { toast('El código debe tener al menos 3 letras o números.'); f('code').focus(); return; }
    if (!(await C.checkTel(U, f('tel'), isNew))) return;
    U.busy(btn, true);
    try {
      await Q.enCurso();
      const key = safeDocKey(newCode);
      if (isNew && (await A.api.exists('web_data/fvm_client_' + key))) { U.busy(btn, false); toast('Ese código ya existe. Usa otro.'); f('code').focus(); return; }
      const extras = U.readRepeater(form, 'extras').filter((x) => x.url).map((x, i) => ({ title: x.title || 'Video ' + (i + 1), url: iframeHtmlFor(x.url) || x.url }));
      const tr = iframeHtmlFor(d.trUrl), full = iframeHtmlFor(d.fullUrl);
      const hasVideo = !!(tr || full || extras.length);
      const l = pbLines(), back = d.pbBack && l.length > 1;
      const empty = { cover: null, spreads: [null], hasBackCover: false, back: null };
      // Si no se toco la lista, se conserva el fotolibro tal cual (incluye imagenes guardadas en la nube)
      const photobook = !E.pbDirty ? (pbHasData(pb) ? pb : empty) :
        (l.length ? { cover: l[0], spreads: back ? l.slice(1, -1) : l.slice(1), hasBackCover: back, back: back ? l[l.length - 1] : null } : empty);
      if (!Array.isArray(photobook.spreads) || !photobook.spreads.length) photobook.spreads = [null];
      const expireAt = d.expire ? parseDate(d.expire + 'T12:00').getTime() : null;
      const ahora = E.photos.map(fotoId), otroOrden = !isNew && E.ids.some((id, i) => id !== ahora[i]);
      const nube = otroOrden ? await A.api.get('web_data/fvm_live_' + key, ['favorites']) : null;
      const out = Object.assign({}, c, {
        name: d.name, event: d.event, eventType: d.eventType, eventDate: d.eventDate, isProvisional: d.isProvisional,
        hasPhotos: E.photos.some(Q.enGaleria), hasPhotobook: pbHasData(photobook), hasVideo, isHidden: d.isHidden, hiddenSets: E.hidden,
        video: hasVideo ? { trailerTitle: d.trTitle || 'Mini tráiler', trailerId: tr, title: d.fullTitle || 'Película completa', youtubeId: full, extraVideos: extras } : { trailerTitle: '', trailerId: '', title: '', youtubeId: '', extraVideos: [] },
        driveFolderUrl: d.driveFolderUrl, galleryCover: E.cover, defaultLayout: d.defaultLayout, photobook,
        durationDays: E.days || (expireAt ? Math.max(1, Math.round((expireAt - (c.createdAt || Date.now())) / DAY)) : c.durationDays || 90),
        videoDownloadUrl: d.videoDownloadUrl, portalStyle: d.portalStyle, cineDesc: d.cineDesc, eventoId: d.eventoId, expireNotice: d.expireNotice || 'auto',
        createdAt: c.createdAt || Date.now(), favorites: otroOrden ? Q.mueveFavoritas(c.favorites, E.ids, ahora) : Array.isArray(c.favorites) ? c.favorites : [], visitStats: c.visitStats || { devices: {} },
        photosPacked: packPhotos(E.photos), _code: newCode, _updatedAt: Date.now()
      });
      delete out.photos; delete out.hasExternalPB;
      // La configuracion se guarda solo si alguna vez se activo (y se conserva al apagarla)
      if (d.selOn || c.printSelection) out.printSelection = { enabled: !!d.selOn, max: Math.max(0, Math.min(5000, Math.round(d.selMax || 0))), note: d.selNote || '', only: !!d.selOnly, closed: !!d.selClosed };
      if (expireAt) out.expireAt = expireAt; else delete out.expireAt;
      let extDoc = null;
      if (JSON.stringify(photobook).length > 220000) {
        extDoc = 'fvm_pb_' + key;
        await A.api.set('web_data/' + extDoc, { pbClient: newCode, photobook });
        out.hasExternalPB = extDoc;
        out.photobook = { cover: null, spreads: [null], hasBackCover: false, back: null };
      }
      await A.api.set('web_data/fvm_client_' + key, out);
      if (nube && Array.isArray(nube.favorites)) {
        const favorites = Q.mueveFavoritas(nube.favorites, E.ids, ahora);
        await A.api.merge('web_data/fvm_live_' + key, { favorites });
        if (live) live.favorites = favorites;
      }
      E.ids = ahora;
      if (raw && raw.hasExternalPB && !extDoc) await A.api.del('web_data/' + raw.hasExternalPB).catch(() => {});
      const idx = { clientDocs: {}, updatedAt: Date.now() }; idx.clientDocs[newCode] = 'fvm_client_' + key;
      await A.api.merge('web_data/fvm_admin_index', idx, ['clientDocs.' + newCode, 'updatedAt']);
      let telErr = null;
      try { await C.saveTel(A, 'clientes', newCode, d.tel); } catch (er) { telErr = er; }
      try { localStorage.removeItem('mn_client_' + key); } catch (er) {}
      const summary = { _id: 'fvm_client_' + key, _code: newCode, name: out.name, event: out.event, eventType: out.eventType, eventDate: out.eventDate, createdAt: out.createdAt, expireAt: out.expireAt, isHidden: out.isHidden, isProvisional: out.isProvisional, galleryCover: out.galleryCover, expireNotice: out.expireNotice, printSelection: out.printSelection };
      A.cache.clients = [summary].concat((A.cache.clients || []).filter((x) => codeOf(x) !== newCode));
      U.busy(btn, false); A.setDirty(false);
      if (!isNew) c = out;
      toast(telErr ? 'La galería se guardó, pero no su WhatsApp: ' + U.errMsg(telErr) : 'Galería guardada.', telErr ? 6000 : 3200);
      if (isNew) { await edit(A, newCode); shareModal(out, newCode); }
    } catch (er) { U.busy(btn, false); toast(U.errMsg(er), 5000); }
  };
}

function activityHtml(c, live, E) {
  const favs = (live && Array.isArray(live.favorites) ? live.favorites : (c.favorites || [])).filter((i) => E.photos[i] && !E.photos[i].fuera);
  const devs = live && live.visitStats && live.visitStats.devices ? Object.values(live.visitStats.devices) : [];
  const visits = devs.filter((d) => !d.isOwner);
  return '<div class="act-row"><div class="act-n"><b>' + favs.length + '</b><span>favoritas</span></div><div class="act-n"><b>' + visits.reduce((a, d) => a + (d.count || 0), 0) + '</b><span>visitas</span></div><div class="act-n"><b>' + visits.length + '</b><span>dispositivos</span></div></div>' +
    (favs.length ? '<button type="button" class="btn btn-clear btn-sm" data-favs>' + ic('heart') + 'Ver favoritas</button>' : '') +
    (visits.length ? '<ul class="act-dev">' + visits.sort((a, b) => (b.lastSeen || 0) - (a.lastSeen || 0)).slice(0, 8).map((d) => '<li><span>' + esc(d.label || 'Dispositivo') + '</span><small class="muted">' + plural(d.count || 0, 'visita', 'visitas') + ' · ' + esc(fmtShort(d.lastSeen)) + '</small></li>').join('') + '</ul>' : '<p class="af-hint">El cliente todavía no ha abierto su galería.</p>');
}
// Fotos con su nombre de archivo, para encontrarlas en la computadora
function photosModal(title, photos) {
  const names = photos.map((p) => p.name || p.driveId).join('\n');
  const m = openModal({ title, wide: true, html: '<p class="muted">Los nombres te sirven para encontrarlas en tu computadora.</p>' +
    '<div class="modal-actions" style="justify-content:flex-start;margin:0 0 12px"><button type="button" class="btn btn-clear btn-sm" data-copy>' + ic('copy') + 'Copiar nombres</button></div>' +
    '<div class="samples-grid">' + photos.map((p) => '<figure class="fav-fig"><img loading="lazy" alt="" src="' + esc(imgUrl(p.src, 300)) + '"><figcaption>' + esc(p.name || '') + '</figcaption></figure>').join('') + '</div>' });
  $('[data-copy]', m.body).onclick = async () => { toast((await copyText(names)) ? 'Nombres copiados.' : 'No se pudo copiar.'); };
}
function favsModal(E, live) {
  const favs = ((live && live.favorites) || []).map((i) => E.photos[i]).filter((p) => p && !p.fuera);
  photosModal('Favoritas (' + favs.length + ')', favs);
}

// ---------- Seleccion para imprimir ----------
// Cada foto se identifica por su archivo de Drive (igual que en la galeria del cliente)
function selPhotos(E, live) {
  const ids = live && Array.isArray(live.printSel) ? live.printSel : [];
  const by = {};
  E.photos.filter(Q.enGaleria).forEach((p) => { by[p.driveId || p.src] = p; });
  return ids.map((id) => by[id]).filter(Boolean);
}
function selSummaryHtml(live, E) {
  const ph = selPhotos(E, live);
  if (!ph.length) return '<p class="af-hint">Todavía no hay fotos elegidas.</p>';
  const sent = (live && live.printSentAt) || 0, at = (live && live.printSelAt) || 0;
  return '<p class="sel-n"><b>' + ph.length + '</b> ' + (ph.length === 1 ? 'foto elegida' : 'fotos elegidas') + ' &middot; ' +
    (sent ? 'te la envió el ' + esc(fmtShort(sent)) + (at > sent ? ' <span class="pill warn">cambió después</span>' : '') : 'todavía no te la envía') + '</p>' +
    '<div class="af-acts"><button type="button" class="btn btn-clear btn-sm" data-sel-ver>' + ic('print') + 'Ver selección</button>' +
    '<button type="button" class="btn btn-ghost btn-sm" data-sel-reset>' + ic('refresh') + 'Borrar selección</button></div>';
}
function selCardHtml(U, c, live, E, isNew) {
  const ps = c.printSelection || {};
  return U.check('selOn', 'Activar selección para imprimir', ps.enabled, 'Tu cliente verá una sección para elegir las fotos que quiere impresas y enviarte la lista por WhatsApp.') +
    '<div class="sel-opts">' +
    U.row(U.text('selMax', 'Fotos que puede elegir', ps.max || '', { type: 'number', min: 0, half: true, ph: 'Sin límite', hint: 'Déjalo vacío si puede elegir las que quiera.' })) +
    U.area('selNote', 'Instrucciones para tu cliente (opcional)', ps.note, { rows: 2, ph: 'Ej. Tu paquete incluye 30 fotos de 15 x 20 cm. Elige tus favoritas.' }) +
    U.check('selOnly', 'Solo para elegir', ps.only, 'Oculta la galería normal y las descargas mientras elige.') +
    U.check('selClosed', 'Cerrar la selección', ps.closed, 'Ya no podrá cambiarla; solo verá las fotos que eligió.') +
    (isNew ? '' : '<div class="sel-sum">' + selSummaryHtml(live, E) + '</div>') + '</div>';
}

export function shareModal(c, code) {
  const link = galleryLink(code), text = shareText(c, code), tel = C.telOf('clientes', code), who = esc(c.name || 'tu cliente');
  const m = openModal({ title: 'Compartir galería', html: '<p class="muted">' + (tel ? 'Envíale a ' + who + ' su enlace directo a su WhatsApp (' + esc(C.fmtTel(tel)) + ').' : 'Envíale a ' + who + ' su enlace. Si agregas su WhatsApp en Datos, se lo mandas directo a su chat.') + ' Puede instalar la galería como app.</p>' +
    '<div class="share-link"><code>' + esc(link) + '</code></div>' +
    '<div class="modal-actions"><button type="button" class="btn btn-clear" data-copy>' + ic('copy') + 'Copiar enlace</button>' +
    (tel ? '<a class="btn btn-ghost" target="_blank" rel="noopener" href="' + esc(waShare(text)) + '">Elegir otro chat</a>' : '') +
    '<a class="btn btn-jewel" target="_blank" rel="noopener" href="' + esc(C.waTo(tel, text)) + '">' + ic('whatsapp') + (tel ? 'Enviar a su WhatsApp' : 'Enviar por WhatsApp') + '</a></div>' });
  $('[data-copy]', m.body).onclick = async () => { toast((await copyText(link)) ? 'Enlace copiado.' : 'No se pudo copiar.'); };
}
