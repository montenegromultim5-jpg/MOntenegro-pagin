// Fotos de invitados con codigo QR: subir (?subir), ver el album (?album) y proyectar en vivo (?proyector).
// Las fotos se guardan en Google Drive por medio de un Apps Script (ver guia).
const MN = window.MN;
const { $, $$, esc, toast, store, fmtDate, pageUrl, onVisible, blobToBase64, sleep, plural } = MN.util;
const { setBg, lightbox, openModal } = MN.ui;
const { getDoc } = MN.fs;
const { loadSettings } = MN.data;
const ic = MN.ic;

const CHUNK = 4 * 1024 * 1024;           // multiplo de 256 KB (requisito de Google Drive)
const MAX_SIDE = 2560, QUALITY = 0.86;

// ---------- Comun ----------
function api(url) {
  const sep = url.indexOf('?') === -1 ? '?' : '&';
  const parse = async (r) => {
    const t = await r.text();
    try { return JSON.parse(t); } catch (e) { throw new Error('respuesta'); }
  };
  return {
    get: (q) => fetch(url + sep + new URLSearchParams(q).toString(), { cache: 'no-store' }).then(parse),
    post: (b) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(b) }).then(parse)
  };
}
async function retry(fn, tries) {
  let last;
  for (let i = 0; i < (tries || 5); i++) {
    try {
      const r = await fn();
      if (r && r.ok) return r;
      const e = new Error((r && r.error) || 'error'); e.fatal = !(r && r.retry); throw e;
    } catch (e) {
      last = e;
      if (e.fatal) throw e;
      await sleep(Math.min(15000, 1500 * Math.pow(2, i)) + Math.random() * 600);
    }
  }
  throw last;
}
function photoUrl(id, size) { return 'https://lh3.googleusercontent.com/d/' + id + '=s' + (size || 1200); }
function thumbUrl(f, size) { return isVideo(f) ? 'https://drive.google.com/thumbnail?id=' + f.id + '&sz=w' + (size || 600) : photoUrl(f.id, size || 600); }
function isVideo(f) { return /^video/.test(f.mime || ''); }
const FINAL = ['evento', 'cerrado', 'grande', 'leer', 'tipo', 'datos'];
function errText(e) {
  const m = (e && e.message) || '';
  if (m === 'evento') return 'Este c\u00f3digo ya no es v\u00e1lido.';
  if (m === 'cerrado') return 'El \u00e1lbum ya no recibe fotos.';
  if (m === 'grande') return 'El archivo es demasiado grande.';
  if (m === 'leer' || m === 'datos') return 'No se pudo leer el archivo.';
  if (m === 'tipo') return 'Ese tipo de archivo no se puede subir.';
  if (m === 'sesion') return 'Se interrumpi\u00f3. Toca para reintentar.';
  if (m === 'respuesta') return 'El servicio de subida no respondi\u00f3. Toca para reintentar.';
  return 'No se pudo subir. Toca para reintentar.';
}
function setPaleta(s) { if (s && s.paleta) document.documentElement.setAttribute('data-paleta', s.paleta); }
function shell(view, cls, inner) { view.innerHTML = '<div class="ev ' + cls + '">' + inner + '</div>'; return view.firstElementChild; }
function msgBox(view, title, text, extra) {
  shell(view, 'ev-msg', '<div class="view-msg glass"><span class="lg-icon ev-mono"></span><h1>' + esc(title) + '</h1><p class="muted">' + esc(text) + '</p>' + (extra || '') + '</div>');
}
function links(id, k) {
  const q = 'evento=' + encodeURIComponent(id) + '&k=' + encodeURIComponent(k);
  return { subir: pageUrl(q.replace('evento=', 'subir=')), album: pageUrl(q.replace('evento=', 'album=')), proyector: pageUrl(q.replace('evento=', 'proyector=')) };
}
async function loadEvent(view, id, k) {
  view.innerHTML = '<div class="ev-loading"><span class="lb-spin"></span></div>';
  let ev, s;
  try { [ev, s] = await Promise.all([getDoc('eventos/' + id), loadSettings()]); } catch (e) {
    msgBox(view, 'Sin conexión', 'No pudimos abrir el álbum. Revisa tu internet e inténtalo de nuevo.', '<button type="button" class="btn btn-jewel" onclick="location.reload()">' + ic('refresh') + 'Reintentar</button>');
    return null;
  }
  setPaleta(s);
  if (!ev || !ev.clave || ev.clave !== k) { msgBox(view, 'Enlace no válido', 'Vuelve a escanear el código QR del evento o pide el enlace a los anfitriones.'); return null; }
  const url = String((s && s.subidasUrl) || '').trim();
  if (!url) { msgBox(view, 'Casi listo', 'El álbum de este evento todavía no está configurado. Inténtalo más tarde.'); return null; }
  document.title = (ev.titulo || 'Álbum') + ' | Fotos de invitados';
  return { ev, s, url, api: api(url) };
}
function heroHtml(ev, kicker) {
  return '<header class="ev-hero"><div class="ev-bg"></div><div class="ev-shade"></div><div class="ev-hin">' +
    '<span class="lg-icon ev-mono" aria-hidden="true"></span><p class="ev-k">' + esc(kicker) + '</p><h1>' + esc(ev.titulo || 'Álbum del evento') + '</h1>' +
    (ev.fecha ? '<p class="ev-date">' + esc(fmtDate(ev.fecha)) + '</p>' : '') + '</div></header>';
}
function paintHero(root, ev) { setBg($('.ev-bg', root), ev.portada ? MN.media.imgUrl(ev.portada, 1600) : ''); if (!ev.portada) root.classList.add('no-cover'); }
const foot = '<footer class="ev-foot"><a href="./?sitio=1"><span class="lg-text" aria-hidden="true"></span><span class="sr-only">Foto y Video Montenegro</span></a><p>Fotografía y video profesional</p></footer>';

// ---------- Subir fotos ----------
const Q = { items: [], active: 0, ok: 0, wake: null };
let U = null;

export async function upload(view, id, k) {
  const r = await loadEvent(view, id, k);
  if (!r) return;
  const { ev } = r;
  const L = links(id, k);
  U = Object.assign(r, { id, k, maxVideo: (ev.maxVideoMB || 300) * 1048576 });
  if (ev.activo === false) {
    msgBox(view, 'El álbum ya cerró', 'Gracias por compartir. Este evento ya no recibe fotos nuevas.', ev.mostrarGaleria ? '<a class="btn btn-jewel" href="' + esc(L.album) + '">' + ic('image') + 'Ver el álbum</a>' : '');
    return;
  }
  const mine = store.get('mn_up_n_' + id, 0);
  const root = shell(view, 'ev-up', heroHtml(ev, 'Álbum compartido') +
    '<main class="wrap ev-main"><section class="ev-card glass">' +
    '<h2>Comparte tus fotos</h2><p class="muted">' + esc(ev.mensaje || 'Sube las fotos y videos que tomaste. Todos quedan juntos en el álbum del evento.') + '</p>' +
    '<label class="lbl" for="upName">Tu nombre (opcional)</label><input class="field" id="upName" maxlength="40" autocomplete="name" placeholder="Así sabremos quién tomó cada foto" value="' + esc(store.get('mn_guest_name', '')) + '">' +
    '<div class="up-pick"><button type="button" class="btn btn-jewel btn-block up-big" data-pick>' + ic('upload') + 'Elegir fotos y videos</button>' +
    '<button type="button" class="btn btn-clear btn-block" data-cam>' + ic('camera') + 'Tomar una foto</button></div>' +
    '<input type="file" id="upFiles" accept="image/*,video/*" multiple hidden><input type="file" id="upCam" accept="image/*" capture="environment" hidden>' +
    '<p class="up-note small muted">' + ic('lock') + '<span>Las fotos se ajustan a alta calidad para subir rápido. Videos de hasta ' + (ev.maxVideoMB || 300) + ' MB.</span></p>' +
    '<p class="up-mine small"' + (mine ? '' : ' hidden') + '>' + ic('check') + '<span>Desde este teléfono has compartido <b>' + mine + '</b>.</span></p></section>' +
    '<section class="up-queue glass" hidden aria-live="polite"><div class="up-sum"><div><b class="up-count"></b><span class="up-sub muted small"></span></div><i class="up-total"><i></i></i></div>' +
    '<p class="up-keep small muted">' + ic('sun') + '<span>Mantén esta pantalla abierta hasta que termine.</span></p><ul class="up-list"></ul></section>' +
    (ev.mostrarGaleria ? '<p class="center"><a class="btn btn-ghost" href="' + esc(L.album) + '">' + ic('grid') + 'Ver el álbum del evento</a></p>' : '') +
    '</main>' + foot);
  paintHero(root, ev);
  const files = $('#upFiles', root), cam = $('#upCam', root), name = $('#upName', root);
  $('[data-pick]', root).onclick = () => files.click();
  $('[data-cam]', root).onclick = () => cam.click();
  name.onchange = () => store.set('mn_guest_name', name.value.trim().slice(0, 40));
  [files, cam].forEach((inp) => { inp.onchange = () => { addFiles(root, Array.prototype.slice.call(inp.files || [])); inp.value = ''; }; });
  window.addEventListener('beforeunload', (e) => { if (Q.active || Q.items.some((x) => x.st === 'wait')) { e.preventDefault(); e.returnValue = ''; } });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Q.active) keepAwake(true); });
}

function sigKey() { return 'mn_up_sig_' + U.id; }
function addFiles(root, list) {
  const sigs = new Set(store.get(sigKey(), []));
  let dup = 0, big = 0, other = 0;
  list.forEach((f) => {
    const vid = /^video\//.test(f.type) || /\.(mp4|mov|m4v|3gp|webm|avi)$/i.test(f.name);
    const img = !vid && (/^image\//.test(f.type) || /\.(jpe?g|png|heic|heif|webp|gif)$/i.test(f.name));
    if (!vid && !img) { other++; return; }
    const sig = f.name + '|' + f.size + '|' + f.lastModified;
    if (sigs.has(sig) || Q.items.some((x) => x.sig === sig && x.st !== 'err')) { dup++; return; }
    if (vid && f.size > U.maxVideo) { big++; return; }
    const it = { f, sig, kind: vid ? 'v' : 'i', st: 'wait', p: 0, id: 'q' + Q.items.length };
    Q.items.push(it);
    $('.up-list', root).insertAdjacentHTML('beforeend', '<li class="up-it" id="' + it.id + '" data-st="wait"><span class="up-th">' + ic(vid ? 'film' : 'image') + '</span>' +
      '<div class="up-info"><b>' + esc(f.name || (vid ? 'Video' : 'Foto')) + '</b><span class="up-st">En espera</span><i class="up-bar"><i></i></i></div>' +
      '<button type="button" class="icon-btn up-retry" hidden aria-label="Reintentar">' + ic('refresh') + '</button></li>');
    $('#' + it.id + ' .up-retry', root).onclick = () => { it.st = 'wait'; it.p = 0; paint(root, it); pump(root); };
  });
  if (dup) toast('Omitimos ' + plural(dup, 'archivo que ya habías subido', 'archivos que ya habías subido') + '.');
  if (big) toast(plural(big, 'video supera', 'videos superan') + ' el límite de ' + Math.round(U.maxVideo / 1048576) + ' MB.', 4500);
  if (other && !dup && !big) toast('Solo se pueden subir fotos y videos.');
  const qs = $('.up-queue', root);
  if (Q.items.length && qs.hidden) { qs.hidden = false; setTimeout(() => qs.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); }
  pump(root);
}

function paint(root, it) {
  const li = $('#' + it.id, root); if (!li) return;
  li.dataset.st = it.st;
  const st = $('.up-st', li);
  st.textContent = it.st === 'wait' ? 'En espera' : it.st === 'prep' ? 'Preparando…' : it.st === 'work' ? (it.kind === 'v' ? 'Subiendo ' + Math.round(it.p * 100) + '%' : 'Subiendo…') : it.st === 'ok' ? 'Listo' : errText(it.err);
  $('.up-bar i', li).style.width = (it.st === 'ok' ? 100 : Math.round(it.p * 100)) + '%';
  $('.up-retry', li).hidden = it.st !== 'err' || FINAL.indexOf((it.err && it.err.message) || '') !== -1;
  if (it.thumb && !li.querySelector('.up-th img')) $('.up-th', li).innerHTML = '<img alt="" src="' + it.thumb + '">';
}
function summary(root) {
  const total = Q.items.length, done = Q.items.filter((x) => x.st === 'ok').length, err = Q.items.filter((x) => x.st === 'err').length;
  const pending = total - done - err;
  $('.up-count', root).textContent = pending ? 'Subiendo ' + (done + 1 > total ? total : done + 1) + ' de ' + total : (err ? done + ' de ' + total + ' subidas' : '¡Listo! Gracias por compartir');
  $('.up-sub', root).textContent = err ? plural(err, 'no se pudo subir', 'no se pudieron subir') + '. Toca reintentar.' : (pending ? '' : plural(done, 'archivo compartido', 'archivos compartidos'));
  const part = Q.items.reduce((a, x) => a + (x.st === 'ok' ? 1 : x.p || 0), 0);
  $('.up-total i', root).style.width = (total ? Math.round(part / total * 100) : 0) + '%';
  $('.up-keep', root).hidden = !pending;
  const mine = store.get('mn_up_n_' + U.id, 0), m = $('.up-mine', root);
  if (mine) { m.hidden = false; m.querySelector('b').textContent = plural(mine, 'archivo', 'archivos'); }
}

function pump(root) {
  while (Q.active < 2) {
    const it = Q.items.find((x) => x.st === 'wait');
    if (!it) break;
    Q.active++;
    keepAwake(true);
    run(root, it).then(() => {
      it.st = 'ok'; it.p = 1;
      const sigs = store.get(sigKey(), []); sigs.push(it.sig); store.set(sigKey(), sigs.slice(-3000));
      store.set('mn_up_n_' + U.id, store.get('mn_up_n_' + U.id, 0) + 1);
      it.f = null;
    }).catch((e) => { it.st = 'err'; it.err = e; }).then(() => {
      Q.active--; paint(root, it); summary(root); pump(root);
    });
  }
  summary(root);
  if (!Q.active) keepAwake(false);
}

async function run(root, it) {
  const author = ($('#upName', root).value || '').trim().slice(0, 40);
  if (author) store.set('mn_guest_name', author);
  const base = { event: U.id, k: U.k, author };
  if (it.kind === 'i') {
    it.st = 'prep'; paint(root, it);
    let blob = null, w = 0, h = 0;
    const prep = await prepImage(it.f);
    if (prep) { blob = prep.blob; w = prep.w; h = prep.h; it.thumb = prep.thumb; }
    if (!blob || (blob.size > it.f.size && /jpe?g$/i.test(it.f.type))) blob = it.f.size <= 20 * 1048576 ? it.f : null;
    if (!blob) { const e = new Error(prep ? 'grande' : 'leer'); e.fatal = true; throw e; }
    it.st = 'work'; it.p = 0.15; paint(root, it);
    const data = await blobToBase64(blob);
    it.p = 0.35; paint(root, it);
    const type = blob.type || 'image/jpeg';
    const name = (it.f.name || 'foto').replace(/\.[^.]+$/, '') + (/png/.test(type) ? '.png' : /heic|heif/.test(type) ? '.heic' : '.jpg');
    await retry(() => U.api.post(Object.assign({ action: 'upload', name, type, data, w, h }, base)));
    return;
  }
  // Video: por partes, para archivos grandes y conexiones lentas
  it.st = 'work'; paint(root, it);
  const f = it.f, size = f.size;
  const st = await retry(() => U.api.post(Object.assign({ action: 'start', name: f.name || 'video.mp4', type: f.type || 'video/mp4', size }, base)));
  let off = 0;
  while (off < size) {
    const end = Math.min(size, off + CHUNK);
    const data = await blobToBase64(f.slice(off, end));
    const r = await retry(() => U.api.post(Object.assign({ action: 'chunk', upload: st.upload, offset: off, length: end - off, total: size, data }, base)), 7);
    if (r.done) break;
    off = typeof r.next === 'number' && r.next > off ? r.next : end;
    it.p = off / size; paint(root, it); summary(root);
  }
}

// Ajusta la foto a 2560 px (conserva la orientacion) y crea una miniatura
function prepImage(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      try {
        let w = img.naturalWidth, h = img.naturalHeight;
        const r = Math.min(1, MAX_SIDE / Math.max(w, h));
        w = Math.round(w * r); h = Math.round(h * r);
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        cv.getContext('2d').drawImage(img, 0, 0, w, h);
        const t = document.createElement('canvas'), tr = 120 / Math.max(w, h);
        t.width = Math.max(1, Math.round(w * tr)); t.height = Math.max(1, Math.round(h * tr));
        t.getContext('2d').drawImage(cv, 0, 0, t.width, t.height);
        const thumb = t.toDataURL('image/jpeg', 0.7);
        URL.revokeObjectURL(url);
        cv.toBlob((b) => { cv.width = cv.height = 0; resolve(b ? { blob: b, w, h, thumb } : null); }, 'image/jpeg', QUALITY);
      } catch (e) { URL.revokeObjectURL(url); resolve(null); }
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
    img.src = url;
  });
}

// Evita que la pantalla se apague mientras se sube
async function keepAwake(on) {
  try {
    if (on && !Q.wake && navigator.wakeLock && document.visibilityState === 'visible') { Q.wake = await navigator.wakeLock.request('screen'); Q.wake.addEventListener('release', () => { Q.wake = null; }); }
    else if (!on && Q.wake) { const w = Q.wake; Q.wake = null; await w.release(); }
  } catch (e) { Q.wake = null; }
}

// ---------- Album ----------
export async function album(view, id, k) {
  const r = await loadEvent(view, id, k);
  if (!r) return;
  const { ev } = r;
  const L = links(id, k);
  if (ev.mostrarGaleria === false) {
    msgBox(view, 'El álbum se comparte pronto', 'Los anfitriones compartirán las fotos al terminar el evento.', ev.activo !== false ? '<a class="btn btn-jewel" href="' + esc(L.subir) + '">' + ic('upload') + 'Subir mis fotos</a>' : '');
    return;
  }
  const root = shell(view, 'ev-album', heroHtml(ev, 'Fotos de los invitados') +
    '<main class="wrap ev-main"><div class="al-bar"><p class="al-count muted"></p>' +
    (ev.activo !== false ? '<a class="btn btn-jewel btn-sm" href="' + esc(L.subir) + '">' + ic('upload') + 'Subir mis fotos</a>' : '') + '</div>' +
    '<div class="al-grid"></div><div class="al-more" aria-hidden="true"></div></main>' + foot);
  paintHero(root, ev);
  const grid = $('.al-grid', root);
  let files = [], shown = 0;
  const seen = new Set();
  const cell = (f) => '<button type="button" class="al-it' + (isVideo(f) ? ' vid' : '') + '" data-id="' + esc(f.id) + '" aria-label="' + (isVideo(f) ? 'Ver video' : 'Ver foto') + (f.author ? ' de ' + esc(f.author) : '') + '">' +
    '<img loading="lazy" decoding="async" alt="" src="' + esc(thumbUrl(f, 500)) + '">' + (isVideo(f) ? '<span class="al-play">' + ic('play') + '</span>' : '') +
    (f.author ? '<span class="al-by">' + esc(f.author) + '</span>' : '') + '</button>';
  function more() {
    const next = files.slice(shown, shown + 60);
    grid.insertAdjacentHTML('beforeend', next.map(cell).join(''));
    shown += next.length;
    if (shown < files.length) onVisible($('.al-more', root), more, '600px');
  }
  function count() { const v = files.filter(isVideo).length; $('.al-count', root).textContent = files.length ? plural(files.length - v, 'foto', 'fotos') + (v ? ' y ' + plural(v, 'video', 'videos') : '') : ''; }
  async function load(first) {
    let d;
    try { d = await r.api.get({ action: 'list', event: id, k }); } catch (e) { if (first) grid.innerHTML = '<p class="muted">No pudimos cargar el álbum. Revisa tu conexión.</p>'; return; }
    const list = (d && d.ok && d.files) || [];
    if (first) {
      files = list; list.forEach((f) => seen.add(f.id));
      grid.innerHTML = files.length ? '' : '<p class="al-empty muted">Todavía no hay fotos. ¡Sé el primero en compartir!</p>';
      more();
    } else {
      const nu = list.filter((f) => !seen.has(f.id));
      if (!nu.length) return;
      nu.forEach((f) => seen.add(f.id));
      const empty = $('.al-empty', grid); if (empty) empty.remove();
      files = nu.concat(files); shown += nu.length;
      grid.insertAdjacentHTML('afterbegin', nu.map(cell).join(''));
    }
    count();
  }
  grid.onclick = (e) => {
    const b = e.target.closest('.al-it'); if (!b) return;
    const f = files.find((x) => x.id === b.dataset.id); if (!f) return;
    if (isVideo(f)) {
      openModal({ label: 'Video', wide: true, className: 'al-vid', html: '<div class="al-frame"><iframe src="https://drive.google.com/file/d/' + esc(f.id) + '/preview" allow="autoplay; fullscreen" allowfullscreen title="Video"></iframe></div>' +
        '<p class="modal-actions"><a class="btn btn-clear btn-sm" target="_blank" rel="noopener" href="https://drive.google.com/uc?export=download&amp;id=' + esc(f.id) + '">' + ic('download') + 'Descargar</a></p>' });
      return;
    }
    const pics = files.filter((x) => !isVideo(x));
    lightbox(pics.map((p) => ({ src: photoUrl(p.id, 2000), caption: p.author ? 'Foto de ' + p.author : '' })), pics.indexOf(f), {
      label: 'Fotos de invitados',
      actions: [{ icon: 'download', label: 'Descargar', onClick: (i) => saveOriginal(pics[i].id) }]
    });
  };
  await load(true);
  setInterval(() => { if (document.visibilityState === 'visible') load(false); }, 30000);
}
async function saveOriginal(id) {
  toast('Descargando…');
  try {
    const r = await fetch(photoUrl(id, 0)); if (!r.ok) throw new Error();
    const b = await r.blob();
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'foto-' + id.slice(0, 8) + '.jpg';
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  } catch (e) { window.open(photoUrl(id, 0), '_blank', 'noopener'); }
}

// ---------- Proyector (pantalla en vivo) ----------
export async function projector(view, id, k) {
  const r = await loadEvent(view, id, k);
  if (!r) return;
  const { ev } = r;
  const L = links(id, k);
  document.documentElement.classList.add('pj-mode');
  const root = shell(view, 'pj', '<div class="pj-stage"><div class="pj-slide"></div><div class="pj-slide"></div></div>' +
    '<p class="pj-new" aria-live="polite"></p>' +
    '<aside class="pj-side glass"><div class="pj-qr"></div><p class="pj-t">Escanea y comparte tus fotos</p><h1>' + esc(ev.titulo || '') + '</h1><p class="pj-count"></p></aside>' +
    '<div class="pj-empty"><div class="pj-qr big"></div><h1>' + esc(ev.titulo || 'Comparte tus fotos') + '</h1><p>Escanea el código con la cámara de tu teléfono y sube las fotos que tomes.</p></div>' +
    '<div class="pj-ctl"><button type="button" class="icon-btn" data-fs aria-label="Pantalla completa">' + ic('expand') + '</button><button type="button" class="icon-btn" data-pause aria-label="Pausar">' + ic('pause') + '</button></div>');
  try {
    const qr = await MN.loadQr();
    $$('.pj-qr', root).forEach((n) => { n.innerHTML = qr(L.subir, { margin: 2, label: 'Código QR para subir fotos' }); });
  } catch (e) { $$('.pj-qr', root).forEach((n) => { n.innerHTML = '<p class="small">' + esc(L.subir) + '</p>'; }); }
  const slides = $$('.pj-slide', root);
  let files = [], order = [], pos = -1, front = 0, paused = false, timer = null;
  const seen = new Set(), fresh = [];
  async function refresh() {
    let d; try { d = await r.api.get({ action: 'list', event: id, k }); } catch (e) { return; }
    const list = ((d && d.ok && d.files) || []).filter((f) => !isVideo(f));
    const first = !files.length && !seen.size;
    list.forEach((f) => { if (!seen.has(f.id)) { seen.add(f.id); if (!first) fresh.push(f); } });
    files = list;
    order = files.map((f) => f.id);
    $('.pj-count', root).textContent = files.length ? plural(files.length, 'foto compartida', 'fotos compartidas') : '';
    root.classList.toggle('has', files.length > 0);
    if (files.length && pos < 0) next();
  }
  function show(f, isNew) {
    const url = photoUrl(f.id, 1920);
    const pre = new Image();
    pre.onload = pre.onerror = () => {
      const s = slides[front = 1 - front];
      s.innerHTML = '<div class="pj-blur"></div><img alt="" src="' + esc(url) + '">';
      setBg(s.firstElementChild, photoUrl(f.id, 200));
      s.classList.add('on'); slides[1 - front].classList.remove('on');
      const n = $('.pj-new', root);
      n.textContent = isNew ? 'Nueva foto' + (f.author ? ' de ' + f.author : '') : (f.author ? 'Foto de ' + f.author : '');
      n.classList.toggle('show', !!n.textContent);
      n.classList.toggle('is-new', !!isNew);
    };
    pre.src = url;
  }
  function next(step) {
    clearTimeout(timer);
    if (!files.length) return;
    let f, isNew = false;
    if (fresh.length && !step) { f = fresh.shift(); isNew = true; }
    else { pos = (pos + (step || 1) + order.length) % order.length; f = files.find((x) => x.id === order[pos]); }
    if (f) show(f, isNew);
    if (!paused) timer = setTimeout(next, isNew ? 9000 : 7000);
  }
  $('[data-fs]', root).onclick = () => { const d = document.documentElement; if (document.fullscreenElement) document.exitFullscreen(); else if (d.requestFullscreen) d.requestFullscreen().catch(() => {}); };
  const pb = $('[data-pause]', root);
  pb.onclick = () => { paused = !paused; pb.innerHTML = ic(paused ? 'play' : 'pause'); pb.setAttribute('aria-label', paused ? 'Continuar' : 'Pausar'); if (!paused) next(); else clearTimeout(timer); };
  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') next(1); else if (e.key === 'ArrowLeft') next(-1);
    else if (e.key === ' ') { e.preventDefault(); pb.click(); } else if (e.key === 'f' || e.key === 'F') $('[data-fs]', root).click();
  });
  let idle = null;
  const wake = () => { root.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => root.classList.add('idle'), 3000); };
  document.addEventListener('pointermove', wake); wake();
  keepAwake(true);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') keepAwake(true); });
  await refresh();
  setInterval(refresh, 12000);
}

MN.mods.eventos = { upload, album, projector, links };
