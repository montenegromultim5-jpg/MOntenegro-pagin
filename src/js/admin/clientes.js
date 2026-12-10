// Panel: galerias de clientes (mismo formato que la pagina anterior).
const MN = window.MN;
const { $, $$, esc, toast, slugify, randomId, pageUrl, waShare, copyText, fmtShort, toInputDate, parseDate, plural } = MN.util;
const { packPhotos, unpackPhotos, iframeHtmlFor, embedSrc, imgUrl, folderId } = MN.media;
const { safeDocKey, cleanCode } = MN.data;
const { openModal } = MN.ui;
const ic = MN.ic;

export const TIPOS = [['boda', 'Boda'], ['xv', 'XV años'], ['sesion', 'Sesión'], ['bautizo', 'Bautizo'], ['comunion', 'Primera comunión'], ['presentacion', 'Presentación'], ['graduacion', 'Graduación'], ['cumple', 'Cumpleaños'], ['evento', 'Otro evento']];
const MASK = ['_code', 'name', 'event', 'eventType', 'eventDate', 'createdAt', 'expireAt', 'isHidden', 'isProvisional', 'galleryCover', 'hasPhotos', 'hasVideo', 'hasPhotobook', 'eventoId', '_updatedAt'];
const DEF_DUR = [{ label: '1 mes', days: 30 }, { label: '3 meses', days: 90 }, { label: '6 meses', days: 180 }, { label: '1 año', days: 365 }];
const DAY = 86400000;
let filter = 'todas', term = '';

function codeOf(d) { return d._code || d._id.replace(/^fvm_client_/, ''); }
function stateOf(d) {
  if (d.isHidden) return ['off', 'Oculta'];
  if (d.isProvisional) return ['info', 'Selección'];
  if (!d.expireAt) return ['ok', 'Sin vencimiento'];
  const days = Math.ceil((d.expireAt - Date.now()) / DAY);
  if (days < 0) return ['bad', 'Vencida'];
  if (days <= 15) return ['warn', 'Vence en ' + plural(days, 'día', 'días')];
  return ['ok', 'Activa'];
}
function galleryLink(code) { return pageUrl('c=' + encodeURIComponent(code)); }
export function shareText(c, code) {
  return 'Hola' + (c.name ? ' ' + c.name : '') + ', tu galería ya está lista ✨\n' + galleryLink(code) +
    '\n\nTambién puedes entrar desde nuestra página con tu código: ' + code + '\nTip: ábrela y elige "Instalar app" para tenerla siempre a la mano.';
}

export async function clientes(A) {
  A.loading();
  let docs;
  try { docs = (await A.api.list('web_data', MASK)).filter((d) => /^fvm_client_/.test(d._id)); } catch (e) { A.fail(e); return; }
  docs.sort((a, b) => (b.createdAt || b._updatedAt || 0) - (a.createdAt || a._updatedAt || 0));
  A.cache.clients = docs;
  list(A);
}

function list(A) {
  const docs = A.cache.clients || [];
  A.main.innerHTML = '<div class="adm-head"><div><h2>Clientes</h2><p class="muted">' + plural(docs.length, 'galería', 'galerías') + '</p></div>' +
    '<button type="button" class="btn btn-jewel" data-new>' + ic('plus') + 'Nueva galería</button></div>' +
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
      const code = codeOf(d), st = stateOf(d);
      return '<article class="cl-card glass"><button type="button" class="cl-open" data-edit="' + esc(code) + '">' +
        '<span class="cl-cover"' + (d.galleryCover ? ' style="background-image:url(&quot;' + esc(imgUrl(d.galleryCover, 300)) + '&quot;)"' : '') + '>' + (d.galleryCover ? '' : ic('image')) + '</span>' +
        '<span class="cl-info"><b>' + esc(d.name || code) + '</b><span>' + esc([d.event, d.eventDate ? fmtShort(d.eventDate) : ''].filter(Boolean).join(' · ')) + '</span><code>' + esc(code) + '</code></span>' +
        '<span class="pill ' + st[0] + '">' + esc(st[1]) + '</span></button>' +
        '<div class="cl-acts"><a class="icon-btn" href="' + esc(galleryLink(code)) + '" target="_blank" rel="noopener" aria-label="Ver galería">' + ic('eye') + '</a>' +
        '<a class="icon-btn" href="' + esc(waShare(shareText(d, code))) + '" target="_blank" rel="noopener" aria-label="Enviar por WhatsApp">' + ic('whatsapp') + '</a></div></article>';
    }).join('') : '<p class="adm-empty muted">' + (docs.length ? 'Nada coincide con la búsqueda.' : 'Aún no hay galerías. Crea la primera.') + '</p>';
  };
  paint();
  const search = $('input[type="search"]', A.main);
  search.oninput = MN.util.debounce(() => { term = search.value; paint(); }, 150);
  $$('[data-f]', A.main).forEach((b) => { b.onclick = () => { filter = b.dataset.f; $$('[data-f]', A.main).forEach((x) => x.setAttribute('aria-selected', x === b)); paint(); }; });
  $('[data-new]', A.main).onclick = () => edit(A, null);
  grid.onclick = (e) => { const b = e.target.closest('[data-edit]'); if (b) edit(A, b.dataset.edit); };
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
    }
    eventos = await A.api.list('eventos', ['titulo', 'fecha']).catch(() => []);
  } catch (e) { A.fail(e); return; }
  const isNew = !raw;
  const c = raw || { name: '', event: '', eventType: 'boda', eventDate: '', portalStyle: 'clasica', defaultLayout: 'auto', durationDays: 90, expireAt: Date.now() + 90 * DAY, hiddenSets: {} };
  const E = { photos: unpackPhotos(c.photosPacked || ''), hidden: Object.assign({}, c.hiddenSets || {}), cover: c.galleryCover || '', codeTouched: false };
  if (!E.photos.length && Array.isArray(c.photos)) E.photos = c.photos;
  const v = c.video || {};
  const S = A.settings();
  const presets = (Array.isArray(S.durationPresets) && S.durationPresets.length ? S.durationPresets : DEF_DUR).filter((p) => p && p.days);
  const pb = c.photobook || {};
  const U = A.U;

  A.main.innerHTML = '<div class="adm-head"><div><button type="button" class="adm-back" data-back>' + ic('left') + 'Clientes</button><h2>' + (isNew ? 'Nueva galería' : esc(c.name || code)) + '</h2>' +
    (isNew ? '' : '<p class="muted"><code>' + esc(code) + '</code></p>') + '</div>' +
    (isNew ? '' : '<div class="adm-head-acts"><a class="btn btn-clear btn-sm" target="_blank" rel="noopener" href="' + esc(galleryLink(code)) + '">' + ic('eye') + 'Ver</a><button type="button" class="btn btn-clear btn-sm" data-share>' + ic('share') + 'Compartir</button></div>') + '</div>' +
    '<form class="adm-form" novalidate>' +
    U.card('Datos', U.row(U.text('name', 'Nombre del cliente', c.name, { req: true, ph: 'Ej. Ana y Luis' }) + U.text('event', 'Evento (texto que ve el cliente)', c.event, { ph: 'Ej. Boda' })) +
      U.row(U.select('eventType', 'Tipo', c.eventType || 'evento', TIPOS, { half: true }) + U.text('eventDate', 'Fecha del evento', c.eventDate, { type: 'date', half: true })) +
      U.text('code', 'Código de acceso', isNew ? suggestCode(c) : code, { ro: !isNew, hint: isNew ? 'Se usa en el enlace. Solo minúsculas, números y guiones.' : 'El código no se puede cambiar.' }) +
      U.check('isProvisional', 'Galería de selección', c.isProvisional, 'Para que el cliente elija sus fotos favoritas antes de editar.'), { icon: 'users' }) +
    U.card('Fotos', U.text('driveFolderUrl', 'Carpeta de Google Drive', c.driveFolderUrl, { ph: 'https://drive.google.com/drive/folders/...', hint: 'La carpeta debe estar compartida como "Cualquier persona con el enlace". Cada subcarpeta se vuelve un grupo.' }) +
      '<div class="af-acts"><button type="button" class="btn btn-clear btn-sm" data-import>' + ic('download') + 'Importar fotos de la carpeta</button></div>' +
      '<div class="cl-sets"></div>' +
      '<div class="cl-cover-pick"><p class="lbl">Portada</p><div class="cl-cover-row"><span class="cl-cover big"></span><div><button type="button" class="btn btn-ghost btn-sm" data-pick-cover>' + ic('image') + 'Elegir de las fotos</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-clear-cover>Automática</button></div></div></div>' +
      U.select('defaultLayout', 'Vista inicial de la galería', c.defaultLayout === 'grid' ? 'grid' : 'auto', [['auto', 'Mosaico (respeta fotos verticales)'], ['grid', 'Cuadrícula pareja']]), { icon: 'image' }) +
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
      U.check('isHidden', 'Ocultar galería', c.isHidden, 'El cliente verá un aviso en lugar de sus fotos.') +
      U.select('eventoId', 'Fotos de invitados (QR)', c.eventoId || '', [['', 'Ninguno']].concat(eventos.map((e) => [e._id, (e.titulo || e._id) + (e.fecha ? ' (' + fmtShort(e.fecha) + ')' : '')])), { hint: 'Las fotos que suban sus invitados aparecerán en su galería.' }), { icon: 'settings' }) +
    (isNew ? '' : U.card('Actividad', activityHtml(c, live, E), { icon: 'star', cls: 'cl-activity' })) +
    '<div class="adm-save"><button type="submit" class="btn btn-jewel" data-save>' + ic('check') + 'Guardar galería</button>' +
    (isNew ? '' : '<button type="button" class="btn btn-danger btn-sm" data-del>' + ic('trash') + 'Eliminar</button>') + '</div></form>';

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
  // Vencimiento
  $$('[data-days]', form).forEach((b) => { b.onclick = () => { const d = +b.dataset.days; f('expire').value = d ? toInputDate(Date.now() + d * DAY) : ''; E.days = d || null; }; });
  // Fotos
  const paintSets = () => {
    const sets = {};
    E.photos.forEach((p) => { const s = p.set || 'General'; sets[s] = (sets[s] || 0) + 1; });
    const names = Object.keys(sets);
    $('.cl-sets', form).innerHTML = E.photos.length ? '<p class="lbl">' + plural(E.photos.length, 'foto', 'fotos') + (names.length > 1 ? ' en ' + names.length + ' grupos' : '') + '</p>' +
      (names.length > 1 ? '<ul class="set-list">' + names.map((s) => '<li><span>' + esc(s) + ' <small class="muted">(' + sets[s] + ')</small></span><label class="check"><input type="checkbox" data-set="' + esc(s) + '"' + (E.hidden[s] ? '' : ' checked') + '>Visible</label></li>').join('') + '</ul>' : '')
      : '<p class="af-hint">Todavía no hay fotos. Pega la carpeta de Drive y toca Importar.</p>';
    $$('[data-set]', form).forEach((x) => { x.onchange = () => { if (x.checked) delete E.hidden[x.dataset.set]; else E.hidden[x.dataset.set] = true; }; });
    const cv = $('.cl-cover.big', form);
    const src = E.cover || (E.photos[0] && E.photos[0].src) || '';
    cv.style.backgroundImage = src ? 'url("' + imgUrl(src, 400).replace(/"/g, '%22') + '")' : '';
    cv.innerHTML = src ? '' : ic('image');
    $('[data-clear-cover]', form).hidden = !E.cover;
  };
  paintSets();
  $('[data-import]', form).onclick = async (e) => {
    const btn = e.currentTarget;
    const fid = folderId(f('driveFolderUrl').value);
    const key = (S.driveApiKey || '').trim();
    if (!fid) { toast('Pega primero el enlace de la carpeta de Drive.'); f('driveFolderUrl').focus(); return; }
    if (!key) { toast('Falta la clave de Google Drive en Ajustes.', 4500); return; }
    if (E.photos.length && !(await U.confirmBox('Reemplazar fotos', 'Se cambiarán las ' + E.photos.length + ' fotos actuales por las de la carpeta.', 'Reemplazar'))) return;
    U.busy(btn, true, 'Leyendo carpeta…');
    try {
      const ph = await A.api.drivePhotos(fid, key);
      E.photos = ph;
      toast(ph.length ? 'Se importaron ' + plural(ph.length, 'foto', 'fotos') + '.' : 'La carpeta no tiene fotos (o no está compartida).', 4000);
    } catch (er) { toast(er.code === 404 || er.code === 403 ? 'No se pudo abrir la carpeta. Revisa que esté compartida con cualquier persona con el enlace.' : U.errMsg(er), 5000); }
    U.busy(btn, false);
    paintSets();
  };
  $('[data-pick-cover]', form).onclick = () => {
    if (!E.photos.length) { toast('Primero importa las fotos.'); return; }
    const m = openModal({ title: 'Elige la portada', wide: true, html: '<div class="samples-grid cover-grid">' + E.photos.slice(0, 120).map((p, i) => '<button type="button" data-i="' + i + '" aria-label="Foto ' + (i + 1) + '"><img loading="lazy" alt="" src="' + esc(imgUrl(p.src, 300)) + '"></button>').join('') + '</div>' });
    $$('[data-i]', m.body).forEach((b) => { b.onclick = () => { E.cover = E.photos[+b.dataset.i].src; paintSets(); m.close(); }; });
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
      await A.api.merge('web_data/fvm_admin_index', { updatedAt: Date.now() }, ['clientDocs.' + code, 'updatedAt']);
      A.cache.clients = (A.cache.clients || []).filter((d) => codeOf(d) !== code);
      toast('Galería eliminada.');
      list(A);
    } catch (er) { toast(U.errMsg(er), 5000); }
  };
  const actFav = $('[data-favs]', A.main);
  if (actFav) actFav.onclick = () => favsModal(E, live);
  // Guardar
  form.onsubmit = async (e) => {
    e.preventDefault();
    const btn = $('[data-save]', form);
    const d = U.read(form);
    if (!d.name) { toast('Escribe el nombre del cliente.'); f('name').focus(); return; }
    const newCode = isNew ? cleanCode(d.code).replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '') : code;
    if (!/^[a-z0-9][a-z0-9-]{2,60}$/.test(newCode)) { toast('El código debe tener al menos 3 letras o números.'); f('code').focus(); return; }
    U.busy(btn, true);
    try {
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
      const out = Object.assign({}, c, {
        name: d.name, event: d.event, eventType: d.eventType, eventDate: d.eventDate, isProvisional: d.isProvisional,
        hasPhotos: E.photos.length > 0, hasPhotobook: pbHasData(photobook), hasVideo, isHidden: d.isHidden, hiddenSets: E.hidden,
        video: hasVideo ? { trailerTitle: d.trTitle || 'Mini tráiler', trailerId: tr, title: d.fullTitle || 'Película completa', youtubeId: full, extraVideos: extras } : { trailerTitle: '', trailerId: '', title: '', youtubeId: '', extraVideos: [] },
        driveFolderUrl: d.driveFolderUrl, galleryCover: E.cover, defaultLayout: d.defaultLayout, photobook,
        durationDays: E.days || (expireAt ? Math.max(1, Math.round((expireAt - (c.createdAt || Date.now())) / DAY)) : c.durationDays || 90),
        videoDownloadUrl: d.videoDownloadUrl, portalStyle: d.portalStyle, cineDesc: d.cineDesc, eventoId: d.eventoId,
        createdAt: c.createdAt || Date.now(), favorites: Array.isArray(c.favorites) ? c.favorites : [], visitStats: c.visitStats || { devices: {} },
        photosPacked: packPhotos(E.photos), _code: newCode, _updatedAt: Date.now()
      });
      delete out.photos; delete out.hasExternalPB;
      if (expireAt) out.expireAt = expireAt; else delete out.expireAt;
      let extDoc = null;
      if (JSON.stringify(photobook).length > 220000) {
        extDoc = 'fvm_pb_' + key;
        await A.api.set('web_data/' + extDoc, { pbClient: newCode, photobook });
        out.hasExternalPB = extDoc;
        out.photobook = { cover: null, spreads: [null], hasBackCover: false, back: null };
      }
      await A.api.set('web_data/fvm_client_' + key, out);
      if (raw && raw.hasExternalPB && !extDoc) await A.api.del('web_data/' + raw.hasExternalPB).catch(() => {});
      const idx = { clientDocs: {}, updatedAt: Date.now() }; idx.clientDocs[newCode] = 'fvm_client_' + key;
      await A.api.merge('web_data/fvm_admin_index', idx, ['clientDocs.' + newCode, 'updatedAt']);
      try { localStorage.removeItem('mn_client_' + key); } catch (er) {}
      const summary = { _id: 'fvm_client_' + key, _code: newCode, name: out.name, event: out.event, eventType: out.eventType, eventDate: out.eventDate, createdAt: out.createdAt, expireAt: out.expireAt, isHidden: out.isHidden, isProvisional: out.isProvisional, galleryCover: out.galleryCover };
      A.cache.clients = [summary].concat((A.cache.clients || []).filter((x) => codeOf(x) !== newCode));
      U.busy(btn, false); A.setDirty(false);
      toast('Galería guardada.');
      if (isNew) { await edit(A, newCode); shareModal(out, newCode); }
    } catch (er) { U.busy(btn, false); toast(U.errMsg(er), 5000); }
  };
}

function activityHtml(c, live, E) {
  const favs = (live && Array.isArray(live.favorites) ? live.favorites : (c.favorites || [])).filter((i) => E.photos[i]);
  const devs = live && live.visitStats && live.visitStats.devices ? Object.values(live.visitStats.devices) : [];
  const visits = devs.filter((d) => !d.isOwner);
  return '<div class="act-row"><div class="act-n"><b>' + favs.length + '</b><span>favoritas</span></div><div class="act-n"><b>' + visits.reduce((a, d) => a + (d.count || 0), 0) + '</b><span>visitas</span></div><div class="act-n"><b>' + visits.length + '</b><span>dispositivos</span></div></div>' +
    (favs.length ? '<button type="button" class="btn btn-clear btn-sm" data-favs>' + ic('heart') + 'Ver favoritas</button>' : '') +
    (visits.length ? '<ul class="act-dev">' + visits.sort((a, b) => (b.lastSeen || 0) - (a.lastSeen || 0)).slice(0, 8).map((d) => '<li><span>' + esc(d.label || 'Dispositivo') + '</span><small class="muted">' + plural(d.count || 0, 'visita', 'visitas') + ' · ' + esc(fmtShort(d.lastSeen)) + '</small></li>').join('') + '</ul>' : '<p class="af-hint">El cliente todavía no ha abierto su galería.</p>');
}
function favsModal(E, live) {
  const favs = ((live && live.favorites) || []).filter((i) => E.photos[i]).map((i) => E.photos[i]);
  const names = favs.map((p) => p.name || p.driveId).join('\n');
  const m = openModal({ title: 'Favoritas (' + favs.length + ')', wide: true, html: '<p class="muted">Los nombres te sirven para encontrarlas en tu computadora.</p>' +
    '<div class="modal-actions" style="justify-content:flex-start;margin:0 0 12px"><button type="button" class="btn btn-clear btn-sm" data-copy>' + ic('copy') + 'Copiar nombres</button></div>' +
    '<div class="samples-grid">' + favs.map((p) => '<figure class="fav-fig"><img loading="lazy" alt="" src="' + esc(imgUrl(p.src, 300)) + '"><figcaption>' + esc(p.name || '') + '</figcaption></figure>').join('') + '</div>' });
  $('[data-copy]', m.body).onclick = async () => { toast((await copyText(names)) ? 'Nombres copiados.' : 'No se pudo copiar.'); };
}
export function shareModal(c, code) {
  const link = galleryLink(code), text = shareText(c, code);
  const m = openModal({ title: 'Compartir galería', html: '<p class="muted">Envíale a ' + esc(c.name || 'tu cliente') + ' su enlace. Puede instalar la galería como app.</p>' +
    '<div class="share-link"><code>' + esc(link) + '</code></div>' +
    '<div class="modal-actions"><button type="button" class="btn btn-clear" data-copy>' + ic('copy') + 'Copiar enlace</button><a class="btn btn-jewel" target="_blank" rel="noopener" href="' + esc(waShare(text)) + '">' + ic('whatsapp') + 'Enviar por WhatsApp</a></div>' });
  $('[data-copy]', m.body).onclick = async () => { toast((await copyText(link)) ? 'Enlace copiado.' : 'No se pudo copiar.'); };
}
