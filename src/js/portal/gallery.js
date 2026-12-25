// Galeria de fotos del cliente: sets, favoritas sincronizadas, renglones o cuadricula, descargas y fotos que pide eliminar.
import { downloadZip, downloadOne, isZipRunning, cancelZip } from './zip.js';
import { renglones } from '../core/renglones.js';
import { solicitudes } from './quitar.js';
import { ventanaEnvio, galeria } from './envio.js';
import { imgUrl, imgOriginal } from '../core/media.js';
const { $, $$, esc, toast, store, plural, onVisible, debounce, loadCss } = window.MN.util;
const { lightbox, openModal, setBg } = window.MN.ui;
const { saveFavorites, loadClient, safeDocKey } = window.MN.data;
const { getDoc } = window.MN.fs;
const ic = window.MN.ic;

let G = null; // estado de la galeria abierta

export function visiblePhotos(c) {
  const hidden = c.hiddenSets && typeof c.hiddenSets === 'object' ? c.hiddenSets : {};
  return (c.photos || []).map((p, i) => Object.assign({ i }, p)).filter((p) => (p.src || p.driveId) && !p.fuera && !hidden[p.set || 'General']);
}

function favKey(code) { return 'fvm_favs_' + code; }
function loadLocalFavs(code) { const o = store.get(favKey(code), null); return o && typeof o === 'object' ? Object.keys(o).filter((k) => o[k]).map(Number) : null; }
// En el telefono y en los datos de la galeria (asi siguen ahi al ir al menu y volver)
function guardaFavs() {
  const o = {}; G.favs.forEach((i) => { o[i] = true; });
  store.set(favKey(G.code), o); G.c.favorites = Array.from(G.favs);
}

function subeFavs() {
  if (!G || !G.dirty) return;
  G.dirty = false;
  saveFavorites(G.code, Array.from(G.favs).sort((a, b) => a - b));
}
const pushFavs = debounce(subeFavs, 700);
// Al salir se manda lo que falte, sin esperar
function alSalir() { subeFavs(); if (G) G.pide.sube(); }

// Alto ideal de los renglones. En el telefono se alternan uno grande (una horizontal o dos verticales) y dos chicos (dos
// horizontales o tres verticales): se lucen las fotos sin que la galeria se vuelva interminable
const altoIdeal = (W, n) => (W < 600 ? W * (n % 3 ? .43 : .64) : 150 + W * .12);
export function enRenglones(grid) {
  const acomoda = renglones(grid, altoIdeal);
  // Pagina abierta desde antes de una actualizacion: todavia tiene los estilos anteriores, se traen los nuevos
  if (!getComputedStyle(grid).getPropertyValue('--renglones')) loadCss('app.css?n=' + Date.now()).then(acomoda, () => {});
  return acomoda;
}
// Proporcion para acomodar la foto antes de que cargue (si no es la real, el renglon se corrige solo)
export const forma = (p) => { const r = p.r || (p.orient === 'vertical' ? 2 / 3 : 3 / 2); return (p.rot % 180 ? 1 / r : r).toFixed(4); };
export function fotoHtml(k) {
  return '<button type="button" class="gx-open" aria-label="Ver foto ' + (k + 1) + '"><img loading="lazy" decoding="async" alt="" onerror="/-rw$/.test(this.src)?this.src=this.src.slice(0,-3):this.remove()"></button>';
}
// Pide cada miniatura del tamano con que se ve (ya acomodada), en WebP, que pesa menos; si el telefono no lo entiende se
// pide la normal
export function ponFotos(grid, lista) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5), por = new Map(lista.map((p) => [p.i, p]));
  $$('img:not([src])', grid).forEach((im) => {
    const it = im.closest('.gx-item'), n = Math.max(parseFloat(it.style.width), parseFloat(it.style.height)) * dpr;
    const u = imgUrl(por.get(+it.dataset.i), n > 850 ? 1200 : n > 550 ? 850 : 550);
    im.src = /googleusercontent\.com\/d\//.test(u) ? u + '-rw' : u;
  });
}

export function renderGallery(root, ctx, antes) {
  const c = ctx.c;
  const all = visiblePhotos(c);
  const cloud = Array.isArray(c.favorites) ? c.favorites.map(Number) : null;
  const local = loadLocalFavs(ctx.code);
  G = { code: ctx.code, c, all, favs: new Set(cloud || local || []), pide: solicitudes(ctx.code, c), set: 'Todas', ver: 'all', layout: store.get('mn_layout_' + ctx.code, c.defaultLayout === 'grid' ? 'grid' : 'auto'), shown: 0, ctx };
  const sets = Array.from(new Set(all.map((p) => p.set || 'General')));
  const cover = c.galleryCover || (all[0] ? imgUrl(all[0], 2000) : '');
  root.innerHTML =
    '<section class="gx-hero"><div class="gx-bg"></div><div class="gx-shade"></div><div class="gx-in wrap">' +
      '<h1>' + esc(c.name || '') + '</h1><p class="gx-meta">' + esc(ctx.meta) + ' &middot; <span class="gx-n">' + plural(all.length, 'fotografía', 'fotografías') + '</span></p>' + (ctx.noticeLine || '') +
      '<div class="gx-acts"><button type="button" class="btn btn-jewel" data-dl>' + ic('download') + 'Descargar</button>' +
      (ctx.selOn ? '<button type="button" class="btn btn-clear" data-sel>' + ic('print') + 'Elegir para imprimir</button>' : '') +
      '<button type="button" class="btn btn-clear" data-share>' + ic('share') + 'Compartir</button></div>' +
    '</div></section>' +
    '<div class="gx-bar"><div class="gx-bar-in wrap">' +
      '<div class="seg gx-tabs" role="tablist" aria-label="Fotos"><button type="button" role="tab" class="seg-btn" data-tab="all">Todas</button><button type="button" role="tab" class="seg-btn" data-tab="fav">' + ic('heart') + '<span class="gx-t">Favoritas</span> <span class="gx-fc"></span></button>' +
        '<button type="button" role="tab" class="seg-btn" data-tab="del" hidden>' + ic('trash') + '<span class="gx-t">Por eliminar</span> <span class="gx-dc"></span></button></div>' +
      (sets.length > 1 ? '<div class="gx-sets" role="group" aria-label="Sets">' + ['Todas'].concat(sets).map((s) => '<button type="button" class="chip-btn" data-set="' + esc(s) + '">' + esc(s === 'Todas' ? 'Todos los sets' : s) + '</button>').join('') + '</div>' : '') +
      '<div class="gx-tools"><button type="button" class="icon-btn" data-layout aria-label="Cambiar vista">' + ic(G.layout === 'grid' ? 'rows' : 'grid') + '</button></div>' +
    '</div></div>' +
    '<section class="wrap gx-wrap"><p class="gx-tip muted"></p>' +
      '<p class="gx-empty muted" hidden></p><div class="gx-grid ' + (G.layout === 'grid' ? 'is-grid' : 'is-auto') + '"></div><div class="gx-more" aria-hidden="true"></div></section>' +
    '<div class="ps-dock gx-dock" hidden><div class="ps-dock-in glass-bar"><div class="ps-count" aria-live="polite"><b class="ps-n"></b><span class="ps-of"></span></div>' +
      '<button type="button" class="btn btn-jewel ps-send" data-pide>' + ic('whatsapp') + '<span>Enviar solicitud</span></button><button type="button" class="icon-btn" data-luego aria-label="Cerrar este aviso">' + ic('x') + '</button></div></div>';
  setBg($('.gx-bg', root), cover);
  G.acomoda = enRenglones($('.gx-grid', root));
  updateFavCount(root);
  muestra(root, antes ? { ver: antes.ver, set: sets.indexOf(antes.set) < 0 ? 'Todas' : antes.set } : null, antes && antes.shown);
  $$('[data-tab]', root).forEach((b) => { b.onclick = () => muestra(root, { ver: b.dataset.tab }); });
  $$('[data-set]', root).forEach((b) => { b.onclick = () => muestra(root, { set: b.dataset.set }); });
  $('[data-layout]', root).onclick = (e) => {
    G.layout = G.layout === 'grid' ? 'auto' : 'grid';
    store.set('mn_layout_' + G.code, G.layout);
    const grid = $('.gx-grid', root); grid.classList.toggle('is-grid', G.layout === 'grid'); grid.classList.toggle('is-auto', G.layout !== 'grid');
    e.currentTarget.innerHTML = ic(G.layout === 'grid' ? 'rows' : 'grid');
    G.acomoda();
  };
  $('[data-dl]', root).onclick = () => openDownloads();
  $('[data-share]', root).onclick = () => ctx.share();
  const sel = $('[data-sel]', root); if (sel) sel.onclick = () => ctx.goSel();
  $('.gx-grid', root).onclick = (e) => {
    const it = e.target.closest('.gx-item'); if (!it) return;
    if (e.target.closest('.gx-heart')) toggleFav(root, +it.dataset.i); else openViewer(root, +it.dataset.i);
  };
  $('[data-pide]', root).onclick = () => enviaPide(root);
  $('[data-luego]', root).onclick = () => { G.pide.avisado(); pintaPide(root); };
  // Al volver a la pagina se lee lo nuevo: favoritas de otro telefono y lo que el fotografo haya cambiado
  document.addEventListener('visibilitychange', onVisibleAgain);
  window.addEventListener('pagehide', alSalir);
}

async function onVisibleAgain() {
  if (document.visibilityState !== 'visible') { alSalir(); return; }
  if (!G || G.dirty) return;
  const yo = G, key = safeDocKey(G.code);
  try {
    await G.pide.sube();   // primero lo de este telefono, para no leer una copia atrasada
    const [live, doc] = await Promise.all([getDoc('web_data/fvm_live_' + key, ['favorites', 'visitStats.quitar', 'visitStats.avisoQuitar']), getDoc('web_data/fvm_client_' + key, ['_updatedAt'])]);
    const root = document.getElementById('cpScreen');
    if (G !== yo || G.dirty || !root) return;
    // El fotografo cambio la galeria (por ejemplo, ya elimino una foto): se vuelve a leer. Con una foto abierta, al cerrarla
    if (doc && doc._updatedAt !== G.c._updatedAt) { if ($('.lb.open')) G.tarde = true; else await ponAlDia(root); return; }
    if (!live) return;
    const vs = live.visitStats || {};
    G.pide.pon({ fotos: vs.quitar || {}, aviso: vs.avisoQuitar });
    const son = new Set(G.all.filter(G.pide.tiene).map((p) => p.i));
    $$('.gx-item', root).forEach((it) => marcaCelda(it, son.has(+it.dataset.i)));
    let otra = G.ver === 'del';
    if (Array.isArray(live.favorites)) {
      const nw = new Set(live.favorites.map(Number));
      if (nw.size !== G.favs.size || !Array.from(nw).every((x) => G.favs.has(x))) {
        G.favs = nw; guardaFavs(); updateFavCount(root);
        $$('.gx-item', root).forEach((it) => { const on = G.favs.has(+it.dataset.i); it.classList.toggle('fav', on); $('.gx-heart', it).setAttribute('aria-pressed', on); });
        otra = otra || G.ver === 'fav';
      }
    }
    if (otra) muestra(root); else pintaPide(root);
  } catch (e) {}
}
// Vuelve a pintar la galeria con lo que hay en la nube, en el mismo lugar donde estaba
async function ponAlDia(root) {
  const yo = G, r = await loadClient(G.code);
  if (!r || r.offline || G !== yo || G.dirty) return;
  const c = G.c, y = window.scrollY;
  Object.keys(c).forEach((k) => { delete c[k]; }); Object.assign(c, r.c);
  closeGallery(); renderGallery(root, yo.ctx, yo);
  window.scrollTo(0, y);
}
export function closeGallery() {
  alSalir();
  document.removeEventListener('visibilitychange', onVisibleAgain); window.removeEventListener('pagehide', alSalir);
  if (G) document.documentElement.classList.remove('has-dock');
  G = null;
}

function current() {
  return G.all.filter((p) => (G.set === 'Todas' || (p.set || 'General') === G.set) && (G.ver !== 'fav' || G.favs.has(p.i)) && (G.ver !== 'del' || G.pide.tiene(p)));
}
// Pinta la pestana y el set elegidos
function muestra(root, cambio, hasta) {
  Object.assign(G, cambio);
  if (G.ver === 'del' && !G.all.some(G.pide.tiene)) G.ver = 'all';
  $$('[data-tab]', root).forEach((x) => { const on = x.dataset.tab === G.ver; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); });
  $$('[data-set]', root).forEach((x) => x.classList.toggle('on', x.dataset.set === G.set));
  const tip = $('.gx-tip', root); tip.hidden = G.ver === 'fav';
  tip.innerHTML = G.ver === 'del' ? 'Estas son las fotos que marcaste. Para conservar una, ábrela y toca otra vez ' + ic('trash') + '.' : '¿Alguna foto no salió bien? Ábrela y toca ' + ic('trash') + ' para pedirnos que la eliminemos.';
  pintaPide(root); draw(root, true, hasta);
}
function updateFavCount(root) { const k = G.all.filter((p) => G.favs.has(p.i)).length; $('.gx-fc', root).textContent = k ? '(' + k + ')' : ''; }

const PIDE = '<span class="gx-pide">' + ic('trash') + 'Por eliminar</span>';
function itemHtml(p, k) {
  const pide = G.pide.tiene(p);
  return '<div class="gx-item' + (G.favs.has(p.i) ? ' fav' : '') + (pide ? ' pide' : '') + '" data-i="' + p.i + '" data-r="' + forma(p) + '">' + fotoHtml(k) +
    '<button type="button" class="gx-heart" aria-label="Favorita" aria-pressed="' + G.favs.has(p.i) + '">' + ic('heart') + '</button>' + (pide ? PIDE : '') + '</div>';
}

function draw(root, reset, hasta) {
  const list = current();
  const grid = $('.gx-grid', root);
  const empty = $('.gx-empty', root);
  if (reset) { grid.innerHTML = ''; G.shown = 0; grid.classList.toggle('en-pide', G.ver === 'del'); }
  empty.hidden = !!list.length;
  if (!list.length) empty.textContent = G.ver === 'fav' ? 'Toca el corazón de las fotos que más te gusten y aquí las encontrarás.' : (G.ver === 'del' ? 'En este set no hay fotos por eliminar.' : 'Este set no tiene fotos.');
  const next = list.slice(G.shown, Math.max(G.shown + 60, hasta || 0));
  grid.insertAdjacentHTML('beforeend', next.map((p, k) => itemHtml(p, G.shown + k)).join(''));
  G.shown += next.length;
  G.acomoda(); ponFotos(grid, G.all);
  const more = $('.gx-more', root);
  if (G.shown < list.length) onVisible(more, () => { if (G) draw(root, false); }, '900px');
}

function toggleFav(root, i) {
  if (G.favs.has(i)) G.favs.delete(i); else G.favs.add(i);
  G.dirty = true;
  guardaFavs(); pushFavs();
  const it = root.querySelector('.gx-item[data-i="' + i + '"]');
  if (it) { it.classList.toggle('fav', G.favs.has(i)); const h = $('.gx-heart', it); h.setAttribute('aria-pressed', G.favs.has(i)); h.classList.remove('pop'); void h.offsetWidth; h.classList.add('pop'); }
  updateFavCount(root);
  if (G.ver === 'fav' && it && !G.favs.has(i)) { saca(it); if (!$('.gx-item', root)) draw(root, true); }
}
function saca(it) { it.remove(); G.shown--; G.acomoda(); }

// ---------- Fotos que pide eliminar ----------
function marcaCelda(it, on) {
  if (!it) return;
  const et = $('.gx-pide', it); it.classList.toggle('pide', on);
  if (on && !et) it.insertAdjacentHTML('beforeend', PIDE); else if (!on && et) et.remove();
}
// La pestana aparece cuando hay alguna; la barra de abajo, mientras no nos haya avisado (en la pestana, siempre)
function pintaPide(root) {
  const n = G.all.filter(G.pide.tiene).length, en = G.ver === 'del', hay = !!n && (en || G.all.some(G.pide.porAvisar));
  const tab = $('[data-tab="del"]', root), dock = $('.gx-dock', root);
  tab.hidden = !n; tab.parentNode.classList.toggle('tres', !!n); $('.gx-dc', tab).textContent = '(' + n + ')';
  dock.hidden = !hay; document.documentElement.classList.toggle('has-dock', hay);
  $('.ps-n', dock).textContent = n; $('.ps-of', dock).textContent = 'por eliminar'; $('[data-luego]', dock).hidden = en;
}
function enviaPide(root) {
  const c = G.c, code = G.code, l = G.all.filter(G.pide.tiene), una = l.length === 1;
  ventanaEnvio({
    titulo: una ? 'Pedir que la eliminemos' : 'Pedir que las eliminemos', lista: l, waNum: G.ctx.waNum, volver: 'Seguir viendo', ejemplo: 'Ej. Salimos con los ojos cerrados',
    texto: 'Marcaste <b>' + plural(l.length, 'foto', 'fotos') + '</b>. ' + (una ? 'La revisaremos y la quitaremos' : 'Las revisaremos y las quitaremos') + ' de tu galería.',
    mensaje: 'Hola, me gustaría que eliminaran ' + (una ? 'esta foto' : 'estas fotos') + ' de mi galería.' + galeria(c, code) + '\n*Fotos por eliminar:* ' + l.length,
    gracias: '¡Gracias! ' + (una ? 'La' : 'Las') + ' revisaremos y te confirmamos por WhatsApp.',
    alEnviar: () => { if (G && G.code === code) { G.pide.avisado(true); G.pide.sube(); pintaPide(root); } }
  });
}

function openViewer(root, i) {
  const list = current(), fotos = list.map((p) => ({ src: imgUrl(p, 2200), alt: p.name || '' }));
  const marca = (n) => { fotos[n].marca = G.pide.tiene(list[n]); fotos[n].caption = fotos[n].marca ? 'Pediste que la eliminemos. Toca otra vez para conservarla.' : ''; };
  list.forEach((p, n) => marca(n));
  lightbox(fotos, Math.max(0, list.findIndex((p) => p.i === i)), {
    label: 'Fotos de ' + (G.c.name || ''),
    actions: [
      { icon: 'trash', cls: 'pide', label: 'Pedir que la eliminemos', active: (n) => !!G && G.pide.tiene(list[n]), onClick: (n) => { if (!G) return; G.pide.alterna(list[n]); marca(n); marcaCelda($('.gx-item[data-i="' + list[n].i + '"]', root), fotos[n].marca); pintaPide(root); } },
      { icon: 'heart', cls: 'fill', label: 'Favorita', active: (n) => !!G && G.favs.has(list[n].i), onClick: (n) => { if (G) toggleFav(root, list[n].i); } },
      { icon: 'download', label: 'Descargar foto', onClick: (n) => { if (G) downloadOne(list[n], G.ctx.apiKey); } }
    ],
    // En "Por eliminar", al cerrar se quitan de la lista las que ya no pide
    onClose: () => { if (!G) return; if (G.tarde) { G.tarde = false; onVisibleAgain(); } else if (G.ver === 'del') muestra(root); }
  });
}

function openDownloads() {
  const c = G.c;
  const sets = Array.from(new Set(G.all.map((p) => p.set || 'General')));
  const favList = G.all.filter((p) => G.favs.has(p.i));
  let h = '<p class="muted">Las fotos se descargan en su calidad original, en un archivo ZIP' + (sets.length > 1 ? ' con una carpeta por set' : '') + '.</p>' +
    '<div class="dl-list">' +
    '<button type="button" class="dl-opt glass" data-z="all">' + ic('download') + '<span><b>Todas las fotos</b><small>' + plural(G.all.length, 'foto', 'fotos') + '</small></span></button>';
  if (favList.length) h += '<button type="button" class="dl-opt glass" data-z="fav">' + ic('heart') + '<span><b>Mis favoritas</b><small>' + plural(favList.length, 'foto', 'fotos') + '</small></span></button>';
  if (sets.length > 1) sets.forEach((s) => { const n = G.all.filter((p) => (p.set || 'General') === s).length; h += '<button type="button" class="dl-opt glass" data-z="set" data-s="' + esc(s) + '">' + ic('image') + '<span><b>' + esc(s) + '</b><small>' + plural(n, 'foto', 'fotos') + '</small></span></button>'; });
  h += '</div><div class="dl-prog" hidden><div class="dl-bar"><i></i></div><p class="dl-txt"></p><button type="button" class="btn btn-ghost btn-sm" data-stop>Detener</button></div>';
  if (c.driveFolderUrl) h += '<p class="small muted dl-drive">¿Problemas con la descarga? <a href="' + esc(c.driveFolderUrl) + '" target="_blank" rel="noopener">Abre tu carpeta en Google Drive</a>.</p>';
  if (/iPhone|iPad|iPod/.test(navigator.userAgent)) h += '<p class="small muted">En iPhone el archivo se guarda en la app Archivos. Ábrelo ahí y toca Compartir &rsaquo; Guardar imágenes.</p>';
  const m = openModal({ title: 'Descargar fotos', html: h, onClose: () => { if (isZipRunning()) toast('La descarga sigue en segundo plano.'); } });
  const prog = $('.dl-prog', m.body), bar = $('.dl-bar i', m.body), txt = $('.dl-txt', m.body);
  const onProgress = (t, pct) => { prog.hidden = false; txt.textContent = t; if (pct !== null && pct !== undefined) bar.style.width = Math.max(2, pct) + '%'; };
  $$('.dl-opt', m.body).forEach((b) => {
    b.onclick = () => {
      if (isZipRunning()) { toast('Ya hay una descarga en curso.'); return; }
      let list = G.all, name = c.name || 'Galeria';
      if (b.dataset.z === 'fav') { list = favList; name += '_favoritas'; }
      if (b.dataset.z === 'set') { list = G.all.filter((p) => (p.set || 'General') === b.dataset.s); name += '_' + b.dataset.s; }
      downloadZip(list, name, G.ctx.apiKey, onProgress);
    };
  });
  $('[data-stop]', m.body).onclick = () => cancelZip();
}

export function openFavoritesOf(root) { const t = root && root.querySelector('[data-tab="fav"]'); if (t) t.click(); }
export { imgOriginal };
