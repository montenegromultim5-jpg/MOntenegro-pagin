// Galeria de fotos del cliente: sets, favoritas sincronizadas, mosaico o cuadricula, descargas.
import { downloadZip, downloadOne, isZipRunning, cancelZip } from './zip.js';
const { $, $$, esc, toast, store, plural, onVisible, debounce } = window.MN.util;
const { imgUrl, imgOriginal } = window.MN.media;
const { lightbox, openModal, setBg } = window.MN.ui;
const { saveFavorites, refreshFavorites } = window.MN.data;
const ic = window.MN.ic;

let G = null; // estado de la galeria abierta

export function visiblePhotos(c) {
  const hidden = c.hiddenSets && typeof c.hiddenSets === 'object' ? c.hiddenSets : {};
  return (c.photos || []).map((p, i) => Object.assign({ i }, p)).filter((p) => (p.src || p.driveId) && !hidden[p.set || 'General']);
}

function favKey(code) { return 'fvm_favs_' + code; }
function loadLocalFavs(code) { const o = store.get(favKey(code), null); return o && typeof o === 'object' ? Object.keys(o).filter((k) => o[k]).map(Number) : null; }
function saveLocalFavs(code, set) { const o = {}; set.forEach((i) => { o[i] = true; }); store.set(favKey(code), o); }

const pushFavs = debounce(() => {
  if (!G) return;
  const arr = Array.from(G.favs).sort((a, b) => a - b);
  G.dirty = false;
  saveFavorites(G.code, arr);
}, 700);

export function renderGallery(root, ctx) {
  const c = ctx.c;
  const all = visiblePhotos(c);
  const cloud = Array.isArray(c.favorites) ? c.favorites.map(Number) : null;
  const local = loadLocalFavs(ctx.code);
  G = { code: ctx.code, c, all, favs: new Set(cloud || local || []), set: 'Todas', onlyFavs: false, layout: store.get('mn_layout_' + ctx.code, c.defaultLayout === 'grid' ? 'grid' : 'auto'), shown: 0, ctx };
  const sets = Array.from(new Set(all.map((p) => p.set || 'General')));
  const cover = c.galleryCover || (all[0] ? imgUrl(all[0], 2000) : '');
  root.innerHTML =
    '<section class="gx-hero"><div class="gx-bg"></div><div class="gx-shade"></div><div class="gx-in wrap">' +
      '<h1>' + esc(c.name || '') + '</h1><p class="gx-meta">' + esc(ctx.meta) + ' &middot; ' + plural(all.length, 'fotografía', 'fotografías') + '</p>' + (ctx.noticeLine || '') +
      '<div class="gx-acts"><button type="button" class="btn btn-jewel" data-dl>' + ic('download') + 'Descargar</button>' +
      (ctx.selOn ? '<button type="button" class="btn btn-clear" data-sel>' + ic('print') + 'Elegir para imprimir</button>' : '') +
      '<button type="button" class="btn btn-clear" data-share>' + ic('share') + 'Compartir</button></div>' +
    '</div></section>' +
    '<div class="gx-bar"><div class="gx-bar-in wrap">' +
      '<div class="seg gx-tabs" role="tablist" aria-label="Fotos"><button type="button" role="tab" class="seg-btn on" data-tab="all">Todas</button><button type="button" role="tab" class="seg-btn" data-tab="fav">' + ic('heart') + 'Favoritas <span class="gx-fc"></span></button></div>' +
      (sets.length > 1 ? '<div class="gx-sets" role="group" aria-label="Sets">' + ['Todas'].concat(sets).map((s) => '<button type="button" class="chip-btn' + (s === 'Todas' ? ' on' : '') + '" data-set="' + esc(s) + '">' + esc(s === 'Todas' ? 'Todos los sets' : s) + '</button>').join('') + '</div>' : '') +
      '<div class="gx-tools"><button type="button" class="icon-btn" data-layout aria-label="Cambiar vista">' + ic(G.layout === 'grid' ? 'rows' : 'grid') + '</button></div>' +
    '</div></div>' +
    '<section class="wrap gx-wrap"><p class="gx-empty muted" hidden></p><div class="gx-grid ' + (G.layout === 'grid' ? 'is-grid' : 'is-auto') + '"></div><div class="gx-more" aria-hidden="true"></div></section>';
  setBg($('.gx-bg', root), cover);
  updateFavCount(root);
  draw(root, true);
  $$('[data-tab]', root).forEach((b) => { b.onclick = () => { G.onlyFavs = b.dataset.tab === 'fav'; $$('[data-tab]', root).forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); }); draw(root, true); }; });
  $$('[data-set]', root).forEach((b) => { b.onclick = () => { G.set = b.dataset.set; $$('[data-set]', root).forEach((x) => x.classList.toggle('on', x === b)); draw(root, true); }; });
  $('[data-layout]', root).onclick = (e) => {
    G.layout = G.layout === 'grid' ? 'auto' : 'grid';
    store.set('mn_layout_' + G.code, G.layout);
    const grid = $('.gx-grid', root); grid.classList.toggle('is-grid', G.layout === 'grid'); grid.classList.toggle('is-auto', G.layout !== 'grid');
    e.currentTarget.innerHTML = ic(G.layout === 'grid' ? 'rows' : 'grid');
  };
  $('[data-dl]', root).onclick = () => openDownloads();
  $('[data-share]', root).onclick = () => ctx.share();
  const sel = $('[data-sel]', root); if (sel) sel.onclick = () => ctx.goSel();
  // Favoritas en vivo: al volver a la pagina se leen las de la nube (otro telefono pudo marcarlas)
  document.addEventListener('visibilitychange', onVisibleAgain);
}

async function onVisibleAgain() {
  if (document.visibilityState !== 'visible' || !G || G.dirty) return;
  try {
    const f = await refreshFavorites(G.code);
    if (!f || !G) return;
    const nw = new Set(f.map(Number));
    if (nw.size === G.favs.size && Array.from(nw).every((x) => G.favs.has(x))) return;
    G.favs = nw; saveLocalFavs(G.code, nw);
    const root = document.getElementById('cpScreen');
    if (root) { updateFavCount(root); $$('.gx-item', root).forEach((it) => it.classList.toggle('fav', G.favs.has(+it.dataset.i))); if (G.onlyFavs) draw(root, true); }
  } catch (e) {}
}
export function closeGallery() { document.removeEventListener('visibilitychange', onVisibleAgain); G = null; }

function current() {
  return G.all.filter((p) => (G.set === 'Todas' || (p.set || 'General') === G.set) && (!G.onlyFavs || G.favs.has(p.i)));
}
function updateFavCount(root) { const n = $('.gx-fc', root); if (n) n.textContent = G.favs.size ? '(' + G.favs.size + ')' : ''; }

function itemHtml(p, k) {
  const ratio = p.orient === 'vertical' ? '2 / 3' : (p.orient === 'horizontal' ? '3 / 2' : '4 / 3');
  const rot = p.rot ? ' style="transform:rotate(' + (+p.rot) + 'deg)"' : '';
  return '<div class="gx-item' + (G.favs.has(p.i) ? ' fav' : '') + '" data-i="' + p.i + '" data-k="' + k + '" style="--ar:' + ratio + '">' +
    '<button type="button" class="gx-open" aria-label="Ver foto ' + (k + 1) + '"><img loading="lazy" decoding="async" alt="" src="' + esc(imgUrl(p, 700)) + '"' + rot + '></button>' +
    '<button type="button" class="gx-heart" aria-label="Favorita" aria-pressed="' + G.favs.has(p.i) + '">' + ic('heart') + '</button></div>';
}

function draw(root, reset) {
  const list = current();
  const grid = $('.gx-grid', root);
  const empty = $('.gx-empty', root);
  if (reset) { grid.innerHTML = ''; G.shown = 0; }
  empty.hidden = !!list.length;
  if (!list.length) empty.textContent = G.onlyFavs ? 'Toca el corazón de las fotos que más te gusten y aquí las encontrarás.' : 'Este set no tiene fotos.';
  const next = list.slice(G.shown, G.shown + 60);
  grid.insertAdjacentHTML('beforeend', next.map((p, k) => itemHtml(p, G.shown + k)).join(''));
  G.shown += next.length;
  $$('.gx-item:not([data-w])', grid).forEach((it) => {
    it.dataset.w = '1';
    $('.gx-open', it).onclick = () => openViewer(root, +it.dataset.i);
    $('.gx-heart', it).onclick = (e) => { e.stopPropagation(); toggleFav(root, +it.dataset.i); };
  });
  const more = $('.gx-more', root);
  if (G.shown < list.length) onVisible(more, () => { if (G) draw(root, false); }, '900px');
}

function toggleFav(root, i) {
  if (G.favs.has(i)) G.favs.delete(i); else G.favs.add(i);
  G.dirty = true;
  saveLocalFavs(G.code, G.favs);
  pushFavs();
  const it = root.querySelector('.gx-item[data-i="' + i + '"]');
  if (it) { it.classList.toggle('fav', G.favs.has(i)); const h = $('.gx-heart', it); h.setAttribute('aria-pressed', G.favs.has(i)); h.classList.remove('pop'); void h.offsetWidth; h.classList.add('pop'); }
  updateFavCount(root);
  if (G.onlyFavs && !G.favs.has(i) && it) it.remove();
}

function openViewer(root, i) {
  const list = current();
  lightbox(list.map((p) => ({ src: imgUrl(p, 2200), alt: p.name || '' })), Math.max(0, list.findIndex((p) => p.i === i)), {
    label: 'Fotos de ' + (G.c.name || ''),
    actions: [
      { icon: 'heart', cls: 'fill', label: 'Favorita', active: (n) => G.favs.has(list[n].i), onClick: (n) => toggleFav(root, list[n].i) },
      { icon: 'download', label: 'Descargar foto', onClick: (n) => downloadOne(list[n], G.ctx.apiKey) }
    ]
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
