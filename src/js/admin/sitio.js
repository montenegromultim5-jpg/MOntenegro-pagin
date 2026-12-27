// Panel: paquetes, portafolio con testimonios, y ajustes de la pagina.
import CODE_GS from '../../apps-script/Code.gs';
import { gestor } from './fotos.js';
import { videoCover } from '../core/media.js';

const MN = window.MN;
const { $, $$, esc, toast, randomId, pageUrl, baseUrl, copyText, waShare, digits, store, plural, compressImage, blobToDataUrl, debounce } = MN.util;
const { imgUrl, folderId, embedSrc, videoThumb, driveId } = MN.media;
const { safeDocKey, deviceId, deviceLabel } = MN.data;
const { openModal } = MN.ui;
const ic = MN.ic;

const DEMO_OPTS = [['', 'Todas las muestras incluidas (boda, XV años, bautizo y más)'], ['muestra', 'Muestra de boda'], ['muestra-xv', 'Muestra de XV años'], ['muestra-bautizo', 'Muestra de bautizo'],
  ['muestra-comunion', 'Muestra de Primera Comunión'], ['muestra-babyshower', 'Muestra de baby shower'], ['muestra-cumple', 'Muestra de cumpleaños'], ['muestra-graduacion', 'Muestra de graduación'],
  ['muestra-aniversario', 'Muestra de aniversario'], ['ninguna', 'No mostrar el botón']];
const lines = (t) => String(t || '').split('\n').map((x) => x.trim()).filter(Boolean);
const head = (title, sub, acts) => '<div class="adm-head"><div><h2>' + title + '</h2>' + (sub ? '<p class="muted">' + sub + '</p>' : '') + '</div>' + (acts ? '<div class="adm-head-acts">' + acts + '</div>' : '') + '</div>';
function saveFile(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}

// =====================================================================
// Paquetes
// =====================================================================
const samplesDoc = (id) => 'web_data/fvm_pb_paquete_' + safeDocKey(id);
const SAMPLES_MAX = 10, SAMPLES_BYTES = 880000;
const sortedPkgs = (A) => (A.site.services || []).slice().sort((a, b) => (a.order || 0) - (b.order || 0));

export async function paquetes(A) {
  A.loading();
  try { await A.loadSite(); } catch (e) { A.fail(e); return; }
  pkgList(A);
}

function pkgList(A) {
  const list = sortedPkgs(A);
  A.main.innerHTML = head('Paquetes', plural(list.length, 'paquete', 'paquetes') + ' en tu página. Marca varios para mandarle a un cliente solo los que le interesan.',
    '<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="' + esc(baseUrl() + '#paquetes') + '">' + ic('eye') + 'Ver en la página</a>' +
    '<button type="button" class="btn btn-jewel" data-new>' + ic('plus') + 'Nuevo paquete</button>') +
    '<div class="pk-list">' + (list.length ? list.map((s, i) => '<article class="pk-row glass">' +
      '<label class="pk-sel"><input type="checkbox" data-sel="' + esc(s.id) + '" aria-label="Elegir ' + esc(s.title) + '"></label>' +
      '<button type="button" class="pk-open" data-edit="' + esc(s.id) + '"><span class="pk-ic" aria-hidden="true">' + (s.icon ? esc(s.icon) : ic('star')) + '</span>' +
      '<span class="cl-info"><b>' + esc(s.title) + '</b><span>' + esc([s.price, plural((s.features || []).filter(Boolean).length, 'cosa incluida', 'cosas incluidas')].filter(Boolean).join(' · ')) + '</span>' +
      (s.isFeatured ? '<em class="pill info">Destacado</em>' : '') + '</span></button>' +
      '<div class="cl-acts"><button type="button" class="icon-btn" data-mv="-1" data-i="' + i + '" aria-label="Subir"' + (i ? '' : ' disabled') + '>' + ic('up') + '</button>' +
      '<button type="button" class="icon-btn" data-mv="1" data-i="' + i + '" aria-label="Bajar"' + (i < list.length - 1 ? '' : ' disabled') + '>' + ic('down') + '</button></div></article>').join('')
      : '<p class="adm-empty muted">Aún no hay paquetes.</p>') + '</div>' +
    '<div class="adm-save pk-share" hidden><span class="pk-n"></span><button type="button" class="btn btn-clear btn-sm" data-copy>' + ic('copy') + 'Copiar enlace</button>' +
    '<a class="btn btn-jewel btn-sm" target="_blank" rel="noopener" data-wa>' + ic('whatsapp') + 'Enviar por WhatsApp</a></div>';
  const box = $('.pk-list', A.main), bar = $('.pk-share', A.main);
  const sel = () => $$('[data-sel]:checked', box).map((c) => c.dataset.sel);
  const link = () => pageUrl('paquetes=' + sel().map(encodeURIComponent).join(','));
  box.onchange = () => {
    const n = sel().length;
    bar.hidden = !n;
    $('.pk-n', bar).textContent = plural(n, 'paquete elegido', 'paquetes elegidos');
    $('[data-wa]', bar).href = waShare('Hola, te comparto ' + (n === 1 ? 'el paquete' : 'los paquetes') + ' que platicamos: ' + link());
  };
  $('[data-copy]', bar).onclick = async () => { toast((await copyText(link())) ? 'Enlace copiado.' : 'No se pudo copiar.'); };
  $('[data-new]', A.main).onclick = () => pkgEdit(A, null);
  let saving = false;
  box.onclick = async (e) => {
    const ed = e.target.closest('[data-edit]');
    if (ed) { pkgEdit(A, ed.dataset.edit); return; }
    const mv = e.target.closest('[data-mv]');
    if (!mv || saving) return;
    const arr = sortedPkgs(A), i = +mv.dataset.i, j = i + (+mv.dataset.mv);
    if (j < 0 || j >= arr.length) return;
    const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    saving = true;
    try { await A.saveSite({ services: arr.map((s, k) => Object.assign({}, s, { order: k + 1 })) }); pkgList(A); toast('Orden guardado.'); }
    catch (er) { toast(A.U.errMsg(er), 5000); }
    saving = false;
  };
}

function pkgEdit(A, id) {
  const U = A.U;
  const s = id ? (A.site.services || []).find((x) => x.id === id) : null;
  const isNew = !s;
  const v = s || { id: 'p' + randomId(7), title: '', desc: '', price: '', features: [], isFeatured: false, icon: '', samplesFolder: '' };
  let samples = [], dirty = false, loaded = isNew || !v.sampleCount, failed = false;
  A.main.innerHTML = '<div class="adm-head"><div><button type="button" class="adm-back" data-back>' + ic('left') + 'Paquetes</button><h2>' + (isNew ? 'Nuevo paquete' : esc(v.title)) + '</h2></div></div>' +
    '<form class="adm-form" novalidate>' +
    U.card('Datos del paquete', U.row(U.text('title', 'Nombre del paquete', v.title, { req: true, ph: 'Boda Premium' }) + U.text('price', 'Precio', v.price, { ph: 'Desde $6,000', half: true })) +
      U.area('desc', 'Descripción corta', v.desc, { rows: 2, ph: 'Cobertura completa de tu día especial.' }) +
      U.area('features', 'Qué incluye (uno por línea)', (v.features || []).join('\n'), { rows: 6, ph: '200 fotos editadas\nVideo resumen\nGalería en línea' }) +
      U.row(U.text('icon', 'Emoji (opcional)', v.icon, { half: true, max: 8 })) +
      U.check('isFeatured', 'Destacar como “El más elegido”', !!v.isFeatured, 'Los paquetes destacados se muestran primero.'), { icon: 'star' }) +
    U.card('Fotos de ejemplo', '<p class="af-hint">Para que tus clientes vean cómo es el material: álbum, impresiones, fotos.</p><div class="pk-thumbs"></div>' +
      '<div class="af-acts"><label class="btn btn-ghost btn-sm">' + ic('upload') + 'Subir fotos<input class="sr-only" type="file" accept="image/*" multiple></label><span class="af-hint pk-info"></span></div>' +
      U.text('samplesFolder', 'O una carpeta de Google Drive con más ejemplos (opcional)', v.samplesFolder, { ph: 'https://drive.google.com/drive/folders/...' }), { icon: 'image' }) +
    '<div class="adm-save"><button type="submit" class="btn btn-jewel" data-save>' + ic('check') + 'Guardar paquete</button>' +
    (isNew ? '' : '<button type="button" class="btn btn-danger btn-sm" data-del>' + ic('trash') + 'Eliminar</button>') + '</div></form>';
  const form = $('.adm-form', A.main), box = $('.pk-thumbs', form), info = $('.pk-info', form);
  $('[data-back]', A.main).onclick = () => pkgList(A);
  const bytes = () => samples.reduce((a, x) => a + String(x).length, 0);
  const paint = () => {
    box.innerHTML = !loaded ? '<p class="af-hint">Cargando…</p>' : samples.length ? samples.map((src, i) => '<figure><img alt="Ejemplo ' + (i + 1) + '" src="' + esc(imgUrl(src, 300)) + '">' +
      '<button type="button" class="icon-btn" data-rm="' + i + '" aria-label="Quitar foto">' + ic('x') + '</button></figure>').join('') : '<p class="af-hint">Aún no hay fotos de ejemplo.</p>';
    info.textContent = loaded ? samples.length + ' de ' + SAMPLES_MAX + ' fotos · ' + Math.round(bytes() / 1024) + ' KB de 860 KB' : '';
  };
  paint();
  if (!loaded) {
    A.api.get(samplesDoc(v.id)).then((d) => { samples = d && Array.isArray(d.samples) ? d.samples : []; }).catch(() => { failed = true; })
      .then(() => { loaded = true; paint(); });
  }
  box.onclick = (e) => { const b = e.target.closest('[data-rm]'); if (!b) return; samples.splice(+b.dataset.rm, 1); dirty = true; A.setDirty(true); paint(); };
  $('input[type="file"]', form).onchange = async (e) => {
    const files = Array.prototype.slice.call(e.target.files || []);
    e.target.value = '';
    if (!loaded) { toast('Espera a que carguen las fotos actuales.'); return; }
    for (const f of files) {
      if (samples.length >= SAMPLES_MAX) { toast('Máximo ' + SAMPLES_MAX + ' fotos. Para más, usa una carpeta de Google Drive.', 4500); break; }
      let r = await compressImage(f, 1100, 0.72);
      if (!r) continue;
      let data = await blobToDataUrl(r.blob);
      if (data.length > 160000) { r = await compressImage(f, 900, 0.66); if (r) data = await blobToDataUrl(r.blob); }
      if (bytes() + data.length > SAMPLES_BYTES) { toast('Ya no cabe otra foto. Quita alguna o usa una carpeta de Google Drive.', 5000); break; }
      samples.push(data); dirty = true; A.setDirty(true); paint();
    }
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const d = U.read(form);
    if (!d.title) { toast('Escribe el nombre del paquete.'); return; }
    if (d.samplesFolder && !folderId(d.samplesFolder)) { toast('El enlace de la carpeta de Drive no se reconoce.'); return; }
    const btn = $('[data-save]', form); U.busy(btn, true);
    try {
      if (dirty) {
        if (samples.length) await A.api.set(samplesDoc(v.id), { samples, pkg: v.id, updatedAt: Date.now() });
        else await A.api.del(samplesDoc(v.id)).catch(() => {});
        dirty = false;
      }
      await A.loadSite(true);
      const arr = (A.site.services || []).slice();
      const out = Object.assign({}, v, { title: d.title, desc: d.desc, price: d.price, features: lines(d.features), icon: d.icon, isFeatured: d.isFeatured,
        samplesFolder: d.samplesFolder, sampleCount: loaded && !failed ? samples.length : (v.sampleCount || 0) });
      const k = arr.findIndex((x) => x.id === v.id);
      if (k === -1) { out.order = arr.reduce((m, x) => Math.max(m, x.order || 0), 0) + 1; arr.push(out); } else arr[k] = out;
      await A.saveSite({ services: arr });
      A.setDirty(false);
      toast('Paquete guardado.');
      pkgList(A);
    } catch (er) { U.busy(btn, false); toast(U.errMsg(er), 5000); }
  };
  const del = $('[data-del]', form);
  if (del) del.onclick = async () => {
    if (!(await U.confirmBox('Eliminar paquete', 'El paquete “' + v.title + '” se quitará de tu página.', 'Eliminar', true))) return;
    try {
      await A.loadSite(true);
      await A.saveSite({ services: (A.site.services || []).filter((x) => x.id !== v.id) });
      A.api.del(samplesDoc(v.id)).catch(() => {});
      A.setDirty(false); toast('Paquete eliminado.'); pkgList(A);
    } catch (er) { toast(U.errMsg(er), 5000); }
  };
}

// =====================================================================
// Portafolio y testimonios
// =====================================================================
export async function portafolio(A) {
  A.loading();
  try { await A.loadSite(true); } catch (e) { A.fail(e); return; }
  const U = A.U;
  const items = (A.site.portfolio || []).filter(Boolean).map((p) => Object.assign({}, p));
  const labels = () => Array.from(new Set(items.map((p) => String(p.label || '').trim()).filter(Boolean)));
  const dl = '<datalist id="pfLabels"></datalist>';
  A.main.innerHTML = head('Portafolio', 'Las primeras 12 fotos son las que se ven al abrir tu página.',
    '<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="' + esc(baseUrl() + '#portafolio') + '">' + ic('eye') + 'Ver en la página</a>') +
    '<form class="adm-form" novalidate>' + dl +
    U.card('Agregar', '<div class="pf-add" data-nodirty>' +
      '<div class="pf-add-box"><p class="lbl">Desde una carpeta de Google Drive</p><input class="field" data-x="folder" placeholder="Enlace de la carpeta" aria-label="Enlace de la carpeta de Drive">' +
        '<input class="field" data-x="flabel" list="pfLabels" placeholder="Etiqueta (Bodas, XV años…)" aria-label="Etiqueta"><button type="button" class="btn btn-clear btn-sm" data-drive>' + ic('download') + 'Traer fotos</button></div>' +
      '<div class="pf-add-box"><p class="lbl">Enlaces de fotos</p><textarea class="field" data-x="urls" rows="2" placeholder="Un enlace por línea" aria-label="Enlaces de fotos"></textarea>' +
        '<input class="field" data-x="ulabel" list="pfLabels" placeholder="Etiqueta" aria-label="Etiqueta"><button type="button" class="btn btn-clear btn-sm" data-urls>' + ic('plus') + 'Agregar fotos</button></div>' +
      '<div class="pf-add-box"><p class="lbl">Video</p><input class="field" data-x="video" placeholder="Enlace de YouTube, Vimeo o Drive" aria-label="Enlace del video">' +
        '<input class="field" data-x="vlabel" list="pfLabels" placeholder="Título o etiqueta" aria-label="Título del video"><button type="button" class="btn btn-clear btn-sm" data-video>' + ic('film') + 'Agregar video</button></div>' +
      '</div><p class="af-hint">Lo nuevo aparece al principio. Usa las flechas para acomodar.</p>', { icon: 'plus' }) +
    U.card('', '<div class="pf-top"><h3>' + ic('grid') + 'Tus fotos y videos</h3><span class="muted small pf-count"></span></div><div class="pf-adm"></div>', {}) +
    U.card('Testimonios', U.repeater('testi', A.site.testimonials || [], [['text', 'Lo que dijo tu cliente', 'area'], ['author', 'Nombre']], { add: 'Agregar testimonio', hint: 'Se muestran hasta 9 en tu página.' }), { icon: 'heart' }) +
    '<div class="adm-save"><button type="submit" class="btn btn-jewel" data-save>' + ic('check') + 'Guardar portafolio</button><span class="af-hint pf-dirty" hidden>Tienes cambios sin guardar</span></div></form>';
  const form = $('.adm-form', A.main), grid = $('.pf-adm', form), x = (k) => $('[data-x="' + k + '"]', form);
  U.wireRepeaters(form);
  const changed = () => { A.setDirty(true); $('.pf-dirty', form).hidden = false; };
  const paint = () => {
    const vids = items.filter((p) => p.type === 'video').length;
    $('.pf-count', form).textContent = plural(items.length - vids, 'foto', 'fotos') + (vids ? ' y ' + plural(vids, 'video', 'videos') : '');
    $('#pfLabels', form).innerHTML = labels().map((l) => '<option value="' + esc(l) + '">').join('');
    let nPhoto = 0;
    grid.innerHTML = items.length ? items.map((p, i) => {
      const vid = p.type === 'video', first = !vid && nPhoto++ < 12;
      const th = vid ? (imgUrl(videoCover(p), 300) || videoThumb(p.videoUrl || p.src)) : imgUrl(p.src, 300);
      return '<figure class="pf-tile' + (vid ? ' vid' : '') + (first ? ' first' : '') + '">' + (th ? '<img loading="lazy" alt="" src="' + esc(th) + '">' : '<span class="pf-ph">' + ic(vid ? 'film' : 'image') + '</span>') +
        (vid ? '<span class="pf-play" aria-hidden="true">' + ic('play') + '</span>' : '') + '<figcaption>' + esc(p.label || 'Sin etiqueta') + '</figcaption>' +
        '<div class="pf-ctl"><button type="button" class="icon-btn" data-a="-1" data-i="' + i + '" aria-label="Mover antes"' + (i ? '' : ' disabled') + '>' + ic('left') + '</button>' +
        '<button type="button" class="icon-btn" data-a="edit" data-i="' + i + '" aria-label="Editar">' + ic('edit') + '</button>' +
        '<button type="button" class="icon-btn" data-a="del" data-i="' + i + '" aria-label="Quitar">' + ic('trash') + '</button>' +
        '<button type="button" class="icon-btn" data-a="1" data-i="' + i + '" aria-label="Mover después"' + (i < items.length - 1 ? '' : ' disabled') + '>' + ic('right') + '</button></div></figure>';
    }).join('') : '<p class="adm-empty muted">Aún no hay fotos en tu portafolio.</p>';
  };
  paint();
  grid.onclick = (e) => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const i = +b.dataset.i, a = b.dataset.a;
    if (a === 'del') { items.splice(i, 1); changed(); paint(); toast('Quitada. Guarda para confirmar.'); return; }
    if (a === 'edit') { editItem(items[i], () => { changed(); paint(); }); return; }
    const j = i + (+a);
    if (j < 0 || j >= items.length) return;
    const t = items[i]; items[i] = items[j]; items[j] = t;
    changed(); paint();
    const nb = $('[data-a="' + a + '"][data-i="' + j + '"]', grid);
    if (nb && !nb.disabled) nb.focus({ preventScroll: true });
  };
  $('[data-drive]', form).onclick = async (e) => {
    const key = String(A.settings().driveApiKey || '').trim(), fid = folderId(x('folder').value);
    if (!key) { toast('Primero agrega tu clave de Google Drive en Ajustes.', 5000); return; }
    if (!fid) { toast('Pega el enlace de una carpeta de Google Drive.'); return; }
    const btn = e.currentTarget; U.busy(btn, true, 'Buscando…');
    try {
      const srcs = await A.api.driveImages(fid, key);
      const have = {}; items.forEach((p) => { const d = driveId(p.src); if (d) have[d] = 1; });
      const add = srcs.filter((s) => !have[driveId(s)]);
      items.unshift.apply(items, add.map((src) => ({ type: 'image', src, label: x('flabel').value.trim() })));
      if (add.length) { changed(); paint(); x('folder').value = ''; }
      toast(add.length ? 'Se agregaron ' + plural(add.length, 'foto', 'fotos') + '. No olvides guardar.' : 'No hay fotos nuevas en esa carpeta.', 4000);
    } catch (er) { toast(er.code === 403 || er.code === 404 ? 'No se pudo leer la carpeta. Revísala: debe estar compartida con “cualquier persona con el enlace”.' : U.errMsg(er), 6000); }
    U.busy(btn, false);
  };
  $('[data-urls]', form).onclick = () => {
    const urls = lines(x('urls').value).filter((u) => /^https:\/\//.test(u));
    if (!urls.length) { toast('Pega enlaces que empiecen con https://'); return; }
    items.unshift.apply(items, urls.map((src) => ({ type: 'image', src, label: x('ulabel').value.trim() })));
    x('urls').value = ''; changed(); paint(); toast('Agregadas. No olvides guardar.');
  };
  $('[data-video]', form).onclick = () => {
    const url = x('video').value.trim();
    if (!embedSrc(url)) { toast('Pega un enlace de YouTube, Vimeo o Google Drive.'); return; }
    items.unshift({ type: 'video', src: videoThumb(url) || '', videoUrl: url, label: x('vlabel').value.trim() });
    x('video').value = ''; x('vlabel').value = ''; changed(); paint(); toast('Video agregado. No olvides guardar.');
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const testimonials = U.readRepeater(form, 'testi').filter((t) => t.text).map((t) => ({ text: t.text, author: t.author || '' }));
    const btn = $('[data-save]', form); U.busy(btn, true);
    try {
      await A.saveSite({ portfolio: items, testimonials });
      A.setDirty(false); $('.pf-dirty', form).hidden = true;
      toast('Portafolio guardado.');
    } catch (er) { toast(U.errMsg(er), 6000); }
    U.busy(btn, false);
  };
}

function editItem(p, done) {
  const vid = p.type === 'video';
  const m = openModal({ title: vid ? 'Editar video' : 'Editar foto', html: '<form novalidate>' +
    '<label class="lbl" for="pfeL">' + (vid ? 'Título' : 'Etiqueta') + '</label><input class="field" id="pfeL" list="pfLabels" value="' + esc(p.label || '') + '">' +
    (vid ? '<label class="lbl" for="pfeV">Enlace del video</label><input class="field" id="pfeV" value="' + esc(p.videoUrl || '') + '">' +
      '<label class="lbl" for="pfeS">Imagen de portada (opcional)</label><input class="field" id="pfeS" placeholder="Enlace de una foto" value="' + esc(videoCover(p)) + '"><p class="af-hint">Si lo dejas vacío se usa una imagen del mismo video.</p>'
      : '<label class="lbl" for="pfeS">Enlace de la foto</label><input class="field" id="pfeS" value="' + esc(String(p.src || '').indexOf('data:') === 0 ? '' : p.src || '') + '"' + (String(p.src || '').indexOf('data:') === 0 ? ' placeholder="Foto subida (déjalo vacío para conservarla)"' : '') + '>') +
    '<div class="modal-actions"><button type="submit" class="btn btn-jewel">' + ic('check') + 'Listo</button></div></form>' });
  $('form', m.body).onsubmit = (e) => {
    e.preventDefault();
    p.label = $('#pfeL', m.body).value.trim();
    const src = $('#pfeS', m.body).value.trim();
    if (vid) {
      const v = $('#pfeV', m.body).value.trim();
      if (!embedSrc(v)) { toast('El enlace del video no se reconoce.'); return; }
      p.videoUrl = v; p.src = src || videoThumb(v) || '';
    } else if (src) p.src = src;
    m.close(); done();
  };
}

// =====================================================================
// Ajustes
// =====================================================================
const PALETAS = [['noche', 'Noche', '#0d1117', '#cdb88f'], ['cafe', 'Café', '#120e0b', '#c2996a'], ['esmeralda', 'Esmeralda', '#08120f', '#ccb37d'], ['vino', 'Vino', '#130a0e', '#d6ae93'], ['clasico', 'Clásico', '#0a0908', '#d8b77e']];

function coordsOf(s) {
  let m = s.match(/^\s*(-?\d{1,2}\.\d{3,})\s*,\s*(-?\d{1,3}\.\d{3,})\s*$/); if (m) return m[1] + ',' + m[2];
  m = s.match(/[?&](?:q|query|ll)=(-?\d{1,2}\.\d{3,})\s*(?:,|%2C)\s*(-?\d{1,3}\.\d{3,})/i); if (m) return m[1] + ',' + m[2];
  m = s.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/); if (m) return m[1] + ',' + m[2];
  m = s.match(/!2d(-?\d+\.\d+)!3d(-?\d+\.\d+)/); if (m) return m[2] + ',' + m[1];
  m = s.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/); if (m) return m[1] + ',' + m[2];
  return null;
}
// Mismo formato que guardaba la pagina anterior (campo mapEmbed)
export function mapEmbedFor(raw, address) {
  const q = (x, z) => 'https://maps.google.com/maps?q=' + encodeURIComponent(x) + '&t=&z=' + z + '&ie=UTF8&iwloc=&output=embed';
  const fb = q(address || 'Capulhuac de Mirafuentes, Estado de México', 18);
  let r = String(raw || '').trim();
  if (/<iframe/i.test(r)) { const m = r.match(/src\s*=\s*["']([^"']+)["']/i); r = m ? m[1].trim() : ''; }
  if (!r || /0x0(%3A|:)0x0/.test(r)) return fb;
  if (/^https?:/.test(r) && /\/maps\/embed|output=embed/.test(r)) return r;
  const c = coordsOf(r);
  if (c) return q(c, 19);
  if (!/^https?:/.test(r)) return q(r, 18);
  return fb;
}

export async function ajustes(A) {
  A.loading();
  try { await A.loadSite(true); } catch (e) { A.fail(e); return; }
  const U = A.U, s = A.settings(), sess = A.api.session() || {};
  const owner = store.raw('fvm_is_owner_device') === '1';
  A.main.innerHTML = head('Ajustes', 'Contacto, portada, mapa y conexiones de tu página.') +
    '<form class="adm-form" novalidate>' +
    U.card('Contacto', U.row(U.text('phone', 'Teléfono (como se muestra)', s.phone, { half: true, ph: '729 699 0786' }) +
        U.text('waNumber', 'WhatsApp', s.waNumber, { half: true, ph: '7296990786', hint: 'A este número llegan las cotizaciones.' })) +
      U.text('address', 'Dirección', s.address) + U.text('hours', 'Horario', s.hours) +
      U.row(U.text('facebook', 'Facebook (enlace)', s.facebook, { half: true, ph: 'https://facebook.com/…' }) + U.text('instagram', 'Instagram (enlace)', s.instagram, { half: true, ph: 'https://instagram.com/…' })), { icon: 'phone' }) +
    U.card('Portada de tu página', U.text('heroTitle', 'Título', s.heroTitle, { hint: 'Usa una barra | para pasar a la segunda línea (sale en dorado).' }) +
      U.area('heroDesc', 'Descripción', s.heroDesc, { rows: 2 }) +
      U.row(U.text('heroImage', 'Foto de portada', s.heroImage, { half: true, ph: 'Enlace de Google Drive o de imagen' }) + U.text('studioImage', 'Foto del estudio (opcional)', s.studioImage, { half: true })) +
      '<div class="cover-prev"></div>' +
      '<p class="lbl">Colores</p><div class="tpl-pick pal-pick" role="radiogroup" aria-label="Colores de la página">' + PALETAS.map((p) => '<label><input type="radio" name="paleta" value="' + p[0] + '"' + ((s.paleta || 'noche') === p[0] ? ' checked' : '') + '>' +
        '<span class="tpl" style="background:' + p[2] + ';color:' + p[3] + '"><i>Aa</i><b>' + p[1] + '</b></span></label>').join('') + '</div>', { icon: 'image' }) +
    U.card('Ubicación en el mapa', U.area('mapRawInput', 'Ubicación', s.mapRawInput || '', { rows: 2, ph: '19.1958, -99.4627', hint: 'Lo más exacto: en Google Maps mantén presionado tu negocio, copia las coordenadas y pégalas aquí. También sirve el código de “Insertar un mapa”. Si lo dejas vacío se usa la dirección.' }) +
      '<p class="af-hint map-warn" hidden>Los enlaces cortos (maps.app.goo.gl) no traen el punto exacto: el mapa usará la dirección. Para el punto exacto pega las coordenadas.</p>' +
      '<div class="af-acts"><button type="button" class="btn btn-ghost btn-sm" data-map>' + ic('pin') + 'Ver vista previa</button></div><div class="map-prev"></div>', { icon: 'pin' }) +
    U.card('Google Drive', U.text('driveApiKey', 'Clave de API de Google Drive', s.driveApiKey, { hint: 'Sirve para traer fotos desde carpetas de Drive: galerías, portafolio, fotolibros e invitaciones.' }), { icon: 'link' }) +
    U.card('Fotos de invitados (código QR)', subidasHtml(U, s), { icon: 'qr', id: 'subidas' }) +
    U.card('Invitación de ejemplo', '<div class="demo-inv">' + U.select('demoInvitacion', 'Mostrar en tu página como ejemplo', s.demoInvitacion, DEMO_OPTS.concat(s.demoInvitacion && !DEMO_OPTS.some((o) => o[0] === s.demoInvitacion) ? [[s.demoInvitacion, s.demoInvitacion]] : []), { hint: 'Es lo que abre el botón de ejemplos en tu página. Las muestras incluidas usan nombres inventados y en cada una se puede cambiar el color.' }) + '</div>' +
      U.check('muestraPortafolio', 'Usar fotos de mi portafolio en las muestras', s.muestraPortafolio !== false, 'Se toman las que tienen la etiqueta del evento (boda, XV, bautizo...). Donde falten sale un dibujo que dice “Aquí va tu foto”.') +
      '<div class="mf" data-nodirty>' + U.select('mfCual', 'Elegir a mano las fotos de una muestra', '', [['', 'Ninguna']].concat(DEMO_OPTS.filter((o) => /^muestra/.test(o[0])))) + '<div class="fg"></div></div>', { icon: 'mail' }) +
    '<div class="adm-save"><button type="submit" class="btn btn-jewel" data-save>' + ic('check') + 'Guardar ajustes</button></div></form>' +
    '<div class="adm-more">' +
    U.card('Este dispositivo', '<p class="muted">Las visitas desde este ' + esc(deviceLabel()) + ' no deben contarse en las estadísticas de tus clientes.</p>' +
      '<label class="check af-check"><input type="checkbox" data-owner' + (owner ? ' checked' : '') + '><span>No contar mis visitas desde aquí</span></label>', { icon: 'phone' }) +
    U.card('Respaldo', '<p class="muted">Descarga una copia de toda tu información: galerías, invitaciones, álbumes y ajustes.</p>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-backup>' + ic('download') + 'Descargar respaldo</button>', { icon: 'download' }) +
    U.card('Sesión', '<p class="muted">Entraste como <b>' + esc(sess.email || '') + '</b></p><button type="button" class="btn btn-ghost btn-sm" data-logout>' + ic('logout') + 'Cerrar sesión</button>', { icon: 'lock' }) +
    '</div>';
  const form = $('.adm-form', A.main), f = (n) => form.elements[n];
  // Vista previa de fotos y colores
  const prev = $('.cover-prev', form);
  const paintCover = () => {
    prev.innerHTML = ['heroImage', 'studioImage'].map((n) => f(n).value.trim() ? '<figure><img alt="" src="' + esc(imgUrl(f(n).value.trim(), 400)) + '"><figcaption>' + (n === 'heroImage' ? 'Portada' : 'Estudio') + '</figcaption></figure>' : '').join('');
  };
  paintCover();
  f('heroImage').oninput = f('studioImage').oninput = debounce(paintCover, 500);
  $$('input[name="paleta"]', form).forEach((r) => { r.onchange = () => { document.documentElement.dataset.paleta = r.value; }; });
  // Mapa
  const warn = () => { $('.map-warn', form).hidden = !/maps\.app\.goo\.gl|goo\.gl\/maps/.test(f('mapRawInput').value); };
  warn(); f('mapRawInput').addEventListener('input', warn);
  $('[data-map]', form).onclick = () => {
    $('.map-prev', form).innerHTML = '<iframe title="Vista previa del mapa" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="' + esc(mapEmbedFor(f('mapRawInput').value, f('address').value.trim())) + '"></iframe>';
  };
  wireSubidas(A, form);
  // Fotos elegidas a mano para cada muestra
  const mf = Object.assign({}, s.muestraFotos || {});
  f('mfCual').onchange = () => {
    const id = f('mfCual').value, vieja = $('.mf .fg', form), caja = vieja.cloneNode(false); vieja.replaceWith(caja);
    if (id) gestor(A, caja, { fotos: mf[id], max: 12, titulo: 'Fotos de esta muestra', alCambiar: (g) => { if (g.fotos.length) mf[id] = g.fotos; else delete mf[id]; } });
  };
  // Invitaciones para el ejemplo
  A.api.list('invitaciones', ['nombres', 'titulo']).then((invs) => {
    const sel = f('demoInvitacion'), cur = sel.value;
    sel.innerHTML = DEMO_OPTS.map((o) => '<option value="' + o[0] + '"' + (o[0] === cur ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + invs.map((v) => '<option value="' + esc(v._id) + '"' + (v._id === cur ? ' selected' : '') + '>' + esc((v.nombres || v._id) + (v.titulo ? ' · ' + v.titulo : '')) + '</option>').join('');
    if (cur && !DEMO_OPTS.some((o) => o[0] === cur) && !invs.some((v) => v._id === cur)) sel.insertAdjacentHTML('beforeend', '<option value="' + esc(cur) + '" selected>' + esc(cur) + ' (ya no existe)</option>');
  }).catch(() => {});
  form.onsubmit = async (e) => {
    e.preventDefault();
    const d = U.read(form);
    if (d.subidasUrl && !/^https:\/\/script\.google(usercontent)?\.com\//.test(d.subidasUrl)) { toast('La URL de fotos de invitados debe empezar con https://script.google.com/', 5000); return; }
    const btn = $('[data-save]', form); U.busy(btn, true);
    try {
      await A.loadSite(true);
      const next = Object.assign({}, A.site.settings || {}, d);
      next.phoneRaw = digits(d.phone);
      let wa = digits(d.waNumber); if (wa.length === 10) wa = '52' + wa;
      next.waNumber = wa;
      next.mapEmbed = mapEmbedFor(d.mapRawInput, d.address);
      next.muestraFotos = mf; delete next.mfCual;
      await A.saveSite({ settings: next });
      A.setDirty(false); f('waNumber').value = wa;
      toast('Ajustes guardados. Tu página ya muestra los cambios.', 4000);
    } catch (er) { toast(U.errMsg(er), 5000); }
    U.busy(btn, false);
  };
  // Este dispositivo
  $('[data-owner]', A.main).onchange = async (e) => {
    const on = e.target.checked, dev = deviceId();
    try { if (on) localStorage.setItem('fvm_is_owner_device', '1'); else localStorage.removeItem('fvm_is_owner_device'); } catch (er) {}
    try {
      const data = on ? { devices: {} } : {};
      if (on) data.devices[dev] = { label: deviceLabel(), addedAt: Date.now() };
      await A.api.merge('web_data/fvm_owner_devices', data, ['devices.' + dev]);
      toast(on ? 'Listo: tus visitas desde aquí ya no se cuentan.' : 'Este dispositivo volverá a contar visitas.');
    } catch (er) { toast(U.errMsg(er), 5000); }
  };
  $('[data-backup]', A.main).onclick = (e) => backup(A, e.currentTarget);
  $('[data-logout]', A.main).onclick = () => A.logout();
}

function subidasHtml(U, s) {
  return '<div class="gs-nueva" hidden><b>Deja las carpetas de Drive solo para ti</b><p>Hay una versión nueva del código. Con ella, nadie más que tú puede abrir las carpetas de tus eventos. Hazlo en una computadora y cuando no haya fiesta:</p>' +
    '<ol class="adm-steps"><li>Toca <b>Copiar código nuevo</b>.</li><li>Entra a <a href="https://script.google.com/home" target="_blank" rel="noopener">script.google.com</a>, abre tu proyecto, borra todo lo que hay, pega y guarda.</li>' +
    '<li><b>Implementar › Administrar implementaciones</b>, toca el <b>lápiz</b>, en Versión elige <b>Nueva versión</b> y toca <b>Implementar</b>. La URL no cambia.</li></ol>' +
    '<button type="button" class="btn btn-jewel btn-sm" data-gscopy>' + ic('copy') + 'Copiar código nuevo</button></div>' +
    '<p class="muted">Tus invitados suben fotos y videos a tu Google Drive (15 GB gratis). Se configura una sola vez:</p>' +
    '<ol class="adm-steps"><li>Entra a <a href="https://script.google.com/home" target="_blank" rel="noopener">script.google.com</a> con la cuenta de Google donde quieres guardar las fotos y crea un <b>Nuevo proyecto</b>.</li>' +
    '<li>Borra lo que aparece, pega el código (botón de abajo) y guarda.</li>' +
    '<li>A la izquierda, en <b>Servicios</b>, toca <b>+</b> y agrega <b>Drive API</b>.</li>' +
    '<li><b>Implementar › Nueva implementación › Aplicación web</b>. Ejecutar como: <b>Yo</b>. Quién tiene acceso: <b>Cualquier usuario</b>.</li>' +
    '<li>Autoriza los permisos (si dice “app no verificada”: Configuración avanzada › Ir al proyecto) y copia la URL que termina en <b>/exec</b>.</li></ol>' +
    '<div class="af-acts"><button type="button" class="btn btn-clear btn-sm" data-gscopy>' + ic('copy') + 'Copiar código</button>' +
    '<button type="button" class="btn btn-ghost btn-sm" data-gsdl>' + ic('download') + 'Descargar Code.gs</button></div>' +
    U.text('subidasUrl', 'URL de la aplicación web', s.subidasUrl, { ph: 'https://script.google.com/macros/s/…/exec' }) +
    '<div class="af-acts"><button type="button" class="btn btn-ghost btn-sm" data-ping>' + ic('refresh') + 'Probar conexión</button></div><p class="af-hint ping-out" role="status"></p>' +
    U.check('avisoInvitados', 'Invitar a los invitados a pedir informes', s.avisoInvitados !== false, 'Una tarjeta pequeña con tu WhatsApp. Sale una sola vez por teléfono, al terminar de subir sus fotos o después de ver el álbum.');
}
function wireSubidas(A, form) {
  const nueva = +(/VERSION = (\d+)/.exec(CODE_GS) || [])[1];
  $$('[data-gscopy]', form).forEach((b) => { b.onclick = async () => { toast((await copyText(CODE_GS)) ? 'Código copiado. Pégalo en tu proyecto de Apps Script.' : 'No se pudo copiar. Usa “Descargar Code.gs”.', 4500); }; });
  // Si el codigo instalado es de una version anterior, se explica como cambiarlo
  const puesta = String(A.settings().subidasUrl || '').trim();
  if (puesta) A.api.scriptGet(puesta, { action: 'ping' }).then((r) => { if (r && r.ok && r.version < nueva) $('.gs-nueva', form).hidden = false; }).catch(() => {});
  $('[data-gsdl]', form).onclick = () => saveFile(new Blob([CODE_GS], { type: 'text/plain' }), 'Code.gs');
  $('[data-ping]', form).onclick = async (e) => {
    const url = form.elements.subidasUrl.value.trim(), out = $('.ping-out', form);
    out.className = 'af-hint ping-out';
    if (!/^https:\/\/script\.google(usercontent)?\.com\//.test(url)) { out.textContent = 'Pega primero la URL que termina en /exec.'; return; }
    const btn = e.currentTarget; A.U.busy(btn, true, 'Probando…');
    try {
      const r = await A.api.scriptGet(url, { action: 'ping' });
      if (!r || !r.ok) throw new Error((r && r.error) || 'respuesta');
      let msg = 'Conectado.';
      if (r.drive === false) msg += ' Falta agregar el servicio “Drive API” (paso 3): sin él no se pueden subir videos.';
      msg += r.version < nueva ? ' Hay una versión nueva del código: arriba dice cómo ponerla.' : ' Solo tú puedes abrir las carpetas de tus eventos.';
      const st = await A.api.script(url, { action: 'estado', idToken: await A.api.token() }).catch(() => null);
      if (st && st.ok && st.limite) msg += ' Espacio usado en tu Drive: ' + gb(st.usado) + ' de ' + gb(st.limite) + '.';
      out.innerHTML = esc(msg) + (st && st.ok && st.carpeta ? ' <a target="_blank" rel="noopener" href="' + esc(st.carpeta) + '">Abrir carpeta</a>' : '');
      out.classList.add(r.drive === false ? 'warn' : 'ok');
      if (url !== String(A.settings().subidasUrl || '')) out.insertAdjacentHTML('beforeend', ' <b>Toca “Guardar ajustes”.</b>');
    } catch (er) {
      out.textContent = 'No respondió. Revisa que el acceso sea “Cualquier usuario” y que la URL termine en /exec.';
      out.classList.add('bad');
    }
    A.U.busy(btn, false);
  };
}
function gb(n) { const g = (Number(n) || 0) / 1073741824; return (g >= 10 ? Math.round(g) : g.toFixed(1)) + ' GB'; }

async function backup(A, btn) {
  A.U.busy(btn, true, 'Preparando…');
  try {
    const out = { creado: new Date().toISOString(), proyecto: MN.fs.FB.projectId };
    for (const c of ['web_data', 'invitaciones', 'invitados', 'eventos', 'rsvp']) {
      try { out[c] = await A.api.list(c); } catch (er) { if (er.auth) throw er; out[c] = { error: er.message }; }
    }
    saveFile(new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' }), 'respaldo-montenegro-' + new Date().toISOString().slice(0, 10) + '.json');
    toast('Respaldo descargado.');
  } catch (er) { toast(A.U.errMsg(er), 5000); }
  A.U.busy(btn, false);
}
