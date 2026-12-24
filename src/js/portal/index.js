// Area de clientes: bienvenida (clasica o cine), galeria, fotolibro, videos y fotos de invitados.
import { renderGallery, closeGallery, visiblePhotos } from './gallery.js';
import { renderBook, closeBook } from './book.js';
import { renderVideos, playIntro } from './videos.js';
import { renderSelection, closeSelection, selConfig, selSummary } from './seleccion.js';
const MN = window.MN;
const { $, $$, esc, toast, fmtDate, fmtShort, waLink, shareLink, pageUrl, plural, isStandalone, params, store } = MN.util;
const { imgUrl, clientVideos, videoThumb } = MN.media;
const { setBg, openModal, lightbox } = MN.ui;
const { loadClient, recordVisit, cleanCode, S } = MN.data;
const { rememberGallery, myGalleries, forgetGallery, installButtonHtml, wireInstallButtons } = MN.pwa;
const { getDoc } = MN.fs;
const ic = MN.ic;

let P = null; // { code, c }
const SCREENS = { galeria: 1, fotolibro: 1, video: 1, invitados: 1, seleccion: 1 };
const AVISO_DIAS = 15; // el aviso de vencimiento aparece solo cuando faltan estos dias (o antes, si lo activas en el panel)

function settings() { return (S.site && S.site.settings) || {}; }
function waNum() { return settings().waNumber || '527296990786'; }

export async function open(view, rawCode, v) {
  let code = cleanCode(rawCode);
  let screen = SCREENS[v] ? v : '';
  const m = code.match(/^(.+)-(galeria|video|fotolibro)$/);
  if (!P || P.code !== code) {
    if (!P || (m && P.code !== m[1])) {
      shell(view, null);
      setScreenHtml('<div class="cp-loading"><span class="lb-spin"></span><p class="muted">Abriendo tu galería…</p></div>');
    }
    let res = null;
    try { res = await loadClient(code); if (!res && m) { res = await loadClient(m[1]); if (res && !screen) screen = m[2]; } }
    catch (e) { return fail(view, 'No pudimos conectarnos. Revisa tu internet e inténtalo de nuevo.', true); }
    if (!res) return fail(view, 'No encontramos la galería “' + esc(rawCode) + '”. Revisa que el código esté bien escrito.');
    P = res;
    rememberGallery({ code: P.code, name: P.c.name || '', event: P.c.event || '', cover: coverOf(P.c, 400) });
    recordVisit(P.code, P.c);
    if (res.offline) toast('Sin internet: viendo la copia guardada en este teléfono.', 4500);
  }
  shell(view, P);
  show(screen, false);
  maybeNotice();
}

function fail(view, msg, retry) {
  P = null;
  shell(view, null);
  setScreenHtml('<div class="view-msg glass"><h1>Mmm…</h1><p>' + msg + '</p><div class="cp-fail-acts">' +
    (retry ? '<button type="button" class="btn btn-jewel" onclick="location.reload()">' + ic('refresh') + 'Reintentar</button>' : '') +
    '<button type="button" class="btn btn-clear" data-home>Ir al inicio</button></div></div>');
  const h = $('[data-home]'); if (h) h.onclick = exitPortal;
}

function coverOf(c, size) {
  const ph = visiblePhotos(c);
  const pb = c.photobook || {};
  const vids = clientVideos(c);
  return c.galleryCover ? imgUrl(c.galleryCover, size) : (ph[0] ? imgUrl(ph[0], size) : (pb.cover ? imgUrl(pb.cover, size) : (vids[0] ? videoThumb(vids[0].raw, size > 800) : '')));
}

function metaOf(c) {
  const parts = [];
  if (c.event) parts.push(c.event);
  if (c.eventDate) parts.push(fmtDate(c.eventDate));
  return parts.join(' · ');
}

// ---------- Estructura ----------
function shell(view, p) {
  let cp = $('#cp', view);
  if (!cp) {
    view.innerHTML = '<div class="cp" id="cp"><header class="cp-hdr"><div class="cp-hdr-in glass-bar">' +
      '<button type="button" class="btn btn-clear btn-sm cp-back">' + ic('left') + '<span>Salir</span></button>' +
      '<span class="lg-icon cp-logo" aria-hidden="true"></span>' +
      '<div class="cp-who"><b></b><small></small></div></div></header>' +
      '<main class="cp-main" id="cpScreen"></main>' +
      '<footer class="cp-ft"><span class="lg-icon"></span><p>Foto y Video Montenegro</p><p class="small"><a class="cp-wa" target="_blank" rel="noopener">WhatsApp</a> &middot; <a class="cp-site" href="./?sitio=1">Visitar la página</a></p></footer></div>';
    cp = $('#cp', view);
    $('.cp-back', cp).onclick = () => { if (currentScreen) go(''); else exitPortal(); };
  }
  $('.cp-who b', cp).textContent = p ? p.c.name || '' : '';
  $('.cp-who small', cp).textContent = p ? p.c.event || '' : '';
  $('.cp-wa', cp).href = waLink(waNum(), 'Hola, tengo una pregunta sobre mi galería' + (p ? ' (' + p.code + ')' : '') + '.');
  document.title = p ? (p.c.name || 'Tu galería') + ' | Montenegro' : 'Tu galería | Montenegro';
}
function setScreenHtml(h) { const s = document.getElementById('cpScreen'); if (s) s.innerHTML = h; }

let currentScreen = '';
function go(screen) {
  const q = 'c=' + encodeURIComponent(P.code) + (screen ? '&v=' + screen : '');
  history.pushState({}, '', '?' + q);
  show(screen, true);
}
function exitPortal() {
  cleanup();
  P = null;
  if (isStandalone() && myGalleries().length) { history.pushState({}, '', '?app=1'); window.dispatchEvent(new PopStateEvent('popstate')); }
  else MN.goHome();
}
function cleanup() { closeGallery(); closeBook(); closeSelection(); }

function show(screen, scroll) {
  cleanup();
  currentScreen = screen;
  const root = document.getElementById('cpScreen');
  const c = P.c;
  const back = $('.cp-back span');
  if (back) back.textContent = screen ? 'Menú' : 'Salir';
  document.getElementById('cp').classList.toggle('in-sub', !!screen);
  window.scrollTo(0, 0);
  const state = status(c);
  if (state.hidden) { renderHidden(root, c); return; }
  if (screen && state.expired) screen = '';
  const sel = selConfig(c);
  if (screen === 'galeria' && sel && sel.only) screen = 'seleccion';
  if (screen === 'seleccion' && sel && c.hasPhotos) { renderSelection(root, ctx()); return; }
  if (screen === 'galeria' && c.hasPhotos) { renderGallery(root, ctx()); return; }
  if (screen === 'fotolibro' && c.hasPhotobook) { renderBook(root, c); return; }
  if (screen === 'video' && c.hasVideo) { renderVideos(root, c, +(params().get('n') || 0), false, scroll === true); return; }
  if (screen === 'invitados' && c.eventoId) { renderGuests(root, c); return; }
  if (c.portalStyle === 'cine') renderCine(root, c, state); else renderWelcome(root, c, state);
}

function ctx() {
  const sel = selConfig(P.c);
  return {
    code: P.code, c: P.c, meta: metaOf(P.c), apiKey: (settings().driveApiKey || '').trim(), share: sharePortal, waNum: waNum(),
    selOn: !!(sel && !sel.only), goSel: () => go('seleccion'), noticeLine: noticeLine(P.c, status(P.c))
  };
}
function sharePortal() {
  shareLink({ title: P.c.name || 'Galería', text: 'Mira las fotos de ' + (P.c.name || 'nuestro evento') + ' en Foto y Video Montenegro', url: pageUrl('c=' + encodeURIComponent(P.code)) });
}

// days: para la barra; left: dias de calendario que faltan; notice: mostrar el aviso de "por vencer"
function status(c) {
  const out = { hidden: !!c.isHidden, expired: false, days: null, left: null, notice: false };
  if (c.expireAt) {
    const d = c.expireAt - Date.now(); out.expired = d < 0; out.days = Math.ceil(d / 86400000);
    const a = new Date(); a.setHours(0, 0, 0, 0);
    const b = new Date(c.expireAt); b.setHours(0, 0, 0, 0);
    out.left = Math.round((b - a) / 86400000);
  }
  const mode = c.expireNotice || 'auto';
  out.notice = !out.expired && mode !== 'off' && (mode === 'on' || (out.left !== null && out.left <= AVISO_DIAS));
  return out;
}
function galleryLine() { return '\n*Galería:* ' + (P.c.name || '') + (P.c.event ? ' (' + P.c.event + ')' : '') + '\n*Código:* ' + P.code; }
function extendLink() { return waLink(waNum(), 'Hola, me gustaría extender el tiempo de mi galería.' + galleryLine()); }
function costsLink() { return waLink(waNum(), 'Hola, quisiera conocer los costos para mantener activa mi galería.' + galleryLine()); }

// ---------- Aviso de galeria por vencer ----------
function leftText(st) { return st.left <= 0 ? 'vence hoy' : (st.left === 1 ? 'vence mañana' : 'quedan ' + st.left + ' días'); }
function noticeInner(c, st) {
  const sel = selConfig(c);
  const tip = c.expireAt && !(sel && sel.only) ? ' Te recomendamos descargar tus fotos antes de esa fecha.' : '';
  return (c.expireAt ? '<p class="cp-notice-when">' + ic('clock') + '<span><b>' + esc(leftText(st).replace(/^./, (x) => x.toUpperCase())) + '</b> &middot; disponible hasta el ' + esc(fmtDate(c.expireAt)) + '</span></p>' : '') +
    '<p>Comunícate con nuestro equipo para pedir más tiempo o conocer los costos para mantener tu galería activa.' + tip + '</p>' +
    '<div class="cp-notice-acts"><a class="btn btn-jewel btn-sm" target="_blank" rel="noopener" href="' + esc(extendLink()) + '">' + ic('whatsapp') + 'Pedir más tiempo</a>' +
    '<a class="btn btn-clear btn-sm" target="_blank" rel="noopener" href="' + esc(costsLink()) + '">Consultar costos</a></div>';
}
function noticeBox(c, st) {
  return '<div class="cp-notice glass" role="status"><span class="dg-ic">' + ic('bell') + '</span><div class="cp-notice-txt"><h2>Tu galería está por vencer</h2>' + noticeInner(c, st) + '</div></div>';
}
function noticeLine(c, st) {
  if (!st.notice) return '';
  const t = st.left === null ? 'está por vencer' : (st.left <= 1 ? leftText(st) : 'vence en ' + st.left + ' días');
  return '<p class="gx-notice">' + ic('bell') + '<span>Tu galería ' + esc(t) + '.</span><a target="_blank" rel="noopener" href="' + esc(extendLink()) + '">Pedir más tiempo</a></p>';
}
// Ventana con el aviso: una vez al dia en cada telefono
function maybeNotice() {
  if (!P) return;
  const st = status(P.c);
  if (!st.notice || st.hidden) return;
  const k = 'mn_aviso_' + P.code, today = new Date().toDateString();
  if (store.get(k, '') === today) return;
  const code = P.code;
  setTimeout(() => {
    if (!P || P.code !== code || document.querySelector('.modal, .lb, .cin')) return;
    store.set(k, today);
    openModal({ title: 'Tu galería está por vencer', className: 'cp-notice-modal', html: noticeInner(P.c, status(P.c)) });
  }, 1200);
}

function statusStrip(c, st) {
  if (!c.expireAt) return '';
  if (st.expired) return '';
  const total = (c.durationDays || 90);
  const pct = Math.max(4, Math.min(100, Math.round((st.days / total) * 100)));
  const warn = st.days <= 7;
  return '<div class="cp-status glass' + (warn ? ' warn' : '') + '"><span class="dot" aria-hidden="true"></span><p>Disponible ' + (st.days <= 1 ? 'hasta mañana' : 'por <b>' + st.days + ' días</b>') + ' <span class="muted">&middot; vence el ' + fmtShort(c.expireAt) + '</span></p>' +
    '<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="' + esc(extendLink()) + '">Extender</a><i class="bar" style="--p:' + pct + '%"></i></div>';
}

function expiredBox() {
  return '<div class="cp-lock glass"><span class="dg-ic">' + ic('lock') + '</span><h2>Tu galería venció</h2><p class="muted">Tus fotos siguen guardadas. Escríbenos y la volvemos a abrir para ti.</p>' +
    '<a class="btn btn-jewel" target="_blank" rel="noopener" href="' + esc(extendLink()) + '">' + ic('whatsapp') + 'Pedir más tiempo</a></div>';
}

function renderHidden(root, c) {
  root.innerHTML = '<section class="cpw"><div class="cpw-bg"></div><div class="cpw-shade"></div><div class="cpw-in">' +
    '<span class="lg-icon cpw-mono"></span><h1>' + esc(c.name || '') + '</h1>' +
    '<p class="muted">Tu galería no está disponible por el momento. Si tienes dudas, escríbenos.</p>' +
    '<a class="btn btn-jewel" target="_blank" rel="noopener" href="' + esc(waLink(waNum(), 'Hola, quiero información de mi galería (' + P.code + ').')) + '">' + ic('whatsapp') + 'Escribir por WhatsApp</a></div></section>';
  setBg($('.cpw-bg', root), coverOf(c, 1600));
}

// ---------- Tarjetas de acceso ----------
function items(c) {
  const out = [];
  const photos = c.hasPhotos ? visiblePhotos(c) : [];
  const pb = c.photobook || {};
  const pbFilled = c.hasPhotobook && ((pb.cover ? 1 : 0) + (pb.spreads || []).filter(Boolean).length) > 0;
  const vids = clientVideos(c);
  const sel = selConfig(c);
  if (sel && photos.length) {
    const s = selSummary(P.code, c);
    out.push({ k: 'seleccion', icon: 'print', title: sel.closed ? 'Tu selección para imprimir' : 'Elige tus fotos para imprimir', sub: selSub(sel, s), img: s.cover ? imgUrl(s.cover, 900) : '', btn: sel.closed ? 'Ver selección' : (s.n ? 'Seguir eligiendo' : 'Elegir fotos') });
  }
  if (photos.length && !(sel && sel.only)) out.push({ k: 'galeria', icon: 'image', title: 'Galería de fotos', sub: plural(photos.length, 'fotografía', 'fotografías') + ' en alta resolución', img: imgUrl(photos[0], 900), btn: 'Abrir galería' });
  if (pbFilled) out.push({ k: 'fotolibro', icon: 'book', title: 'Fotolibro', sub: 'Hojéalo como si lo tuvieras en las manos', img: imgUrl(pb.cover || pb.spreads.filter(Boolean)[0], 900), btn: 'Ver fotolibro' });
  if (vids.length) out.push({ k: 'video', icon: 'film', title: vids.length > 1 ? 'Videos' : vids[0].title, sub: vids.length > 1 ? plural(vids.length, 'video', 'videos') : 'Tu película', img: videoThumb(vids[0].raw, true), btn: 'Reproducir' });
  if (c.eventoId) out.push({ k: 'invitados', icon: 'camera', title: 'Fotos de tus invitados', sub: 'Lo que tus invitados compartieron con el código QR', img: '', btn: 'Ver fotos' });
  return out;
}

function selSub(sel, s) {
  if (sel.closed) return s.n ? plural(s.n, 'foto elegida', 'fotos elegidas') + ' · selección cerrada' : 'Selección cerrada';
  if (s.sent && !s.changed) return 'Ya nos la enviaste · ' + plural(s.n, 'foto', 'fotos');
  if (s.n) return s.n + (s.max ? ' de ' + s.max : '') + (s.n === 1 && !s.max ? ' elegida' : ' elegidas') + ' · falta enviarla';
  return s.max ? 'Elige ' + s.max + ' fotos y envíanos tu selección' : 'Marca las que quieres impresas y envíanos tu selección';
}

function renderWelcome(root, c, st) {
  const list = items(c);
  root.innerHTML = '<section class="cpw"><div class="cpw-bg"></div><div class="cpw-shade"></div><div class="cpw-in">' +
      '<span class="lg-icon cpw-mono"></span><p class="chip">Bienvenidos a tu galería privada</p>' +
      '<h1>' + esc(c.name || '') + '</h1><p class="cpw-meta">' + esc(metaOf(c)) + '</p>' +
      (list.length && !st.expired ? '<button type="button" class="btn btn-clear cpw-go">Ver mi material ' + ic('arrowDown') + '</button>' : '') +
    '</div></section>' +
    '<section class="wrap cp-sec" id="cpCards">' + (st.notice ? noticeBox(c, st) : statusStrip(c, st)) +
      (st.expired ? expiredBox() : (list.length ? '<div class="cp-cards">' + list.map((it) =>
        '<button type="button" class="cp-card glass" data-go="' + it.k + '"><span class="cp-card-img"' + (it.img ? ' style="background-image:url(&quot;' + esc(it.img) + '&quot;)"' : '') + '>' + (it.img ? '' : '<span class="cp-card-ph">' + ic(it.icon) + '</span>') + '</span>' +
        '<span class="cp-card-txt"><b>' + esc(it.title) + '</b><small>' + esc(it.sub) + '</small><span class="btn btn-jewel btn-sm">' + ic(it.icon) + esc(it.btn) + '</span></span></button>').join('') + '</div>'
        : '<div class="view-msg glass"><p>Estamos preparando tu material. Muy pronto lo verás aquí.</p></div>')) +
      appCard() +
    '</section>';
  setBg($('.cpw-bg', root), coverOf(c, 2000));
  const goBtn = $('.cpw-go', root); if (goBtn) goBtn.onclick = () => $('#cpCards').scrollIntoView({ behavior: 'smooth' });
  wireCommon(root);
}

function appCard() {
  return '<div class="cp-app glass"><span class="dg-ic">' + MN.ic('app') + '</span><div><b>Guárdala como app</b><p class="muted small">Ábrela desde tu pantalla de inicio, sin buscar el enlace.</p></div>' +
    '<div class="cp-app-btns">' + installButtonHtml('Instalar') + '<button type="button" class="btn btn-clear btn-sm" data-share>' + MN.ic('share') + 'Compartir</button></div></div>';
}

function wireCommon(root) {
  $$('[data-go]', root).forEach((b) => { b.onclick = () => go(b.dataset.go); });
  $$('[data-share]', root).forEach((b) => { b.onclick = sharePortal; });
  wireInstallButtons(root);
}

// ---------- Portada Cine ----------
function renderCine(root, c, st) {
  const vids = clientVideos(c);
  const photos = c.hasPhotos ? visiblePhotos(c) : [];
  const pb = c.photobook || {};
  const pbFilled = c.hasPhotobook && ((pb.cover ? 1 : 0) + (pb.spreads || []).filter(Boolean).length) > 0;
  const sel = photos.length ? selConfig(c) : null;
  const photosGo = sel && sel.only ? 'seleccion' : 'galeria';
  const year = c.eventDate && /^\d{4}/.test(c.eventDate) ? c.eventDate.slice(0, 4) : '';
  const meta = [year, vids.length ? plural(vids.length, 'video', 'videos') : '', photos.length ? photos.length + ' fotos' : '', pbFilled ? 'Fotolibro' : ''].filter(Boolean);
  let h = '<section class="cine"><div class="cine-bg"></div><div class="cine-shade"></div><div class="cine-in wrap">' +
    '<p class="cine-kicker">Una película de Montenegro</p><h1>' + esc(c.name || '') + '</h1>' +
    '<p class="cine-meta">' + meta.map(esc).join(' <span aria-hidden="true">&middot;</span> ') + ' <span class="cine-hd">HD</span></p>' +
    '<p class="cine-desc">' + esc(c.cineDesc || ((c.event ? c.event + '. ' : '') + 'Gracias por dejarnos contar su historia.')) + '</p>' +
    (st.expired ? '' : '<div class="cine-btns">' +
      (vids.length ? '<button type="button" class="btn cine-play" data-play>' + ic('play') + 'Reproducir</button>' : '') +
      (photos.length ? '<button type="button" class="btn btn-clear" data-go="' + photosGo + '">' + (sel && sel.only ? ic('print') + 'Elegir fotos' : ic('image') + 'Ver las fotos') + '</button>' : '') +
      (pbFilled ? '<button type="button" class="btn btn-clear" data-go="fotolibro">' + ic('book') + 'Fotolibro</button>' : '') +
      '<button type="button" class="icon-btn" data-share aria-label="Compartir">' + ic('share') + '</button></div>') +
    '</div></section><section class="wrap cp-sec">' + (st.notice ? noticeBox(c, st) : statusStrip(c, st));
  if (st.expired) h += expiredBox();
  else {
    if (sel) {
      const s = selSummary(P.code, c);
      h += '<div class="cine-row"><h2>Fotos para imprimir <small>' + esc(selSub(sel, s)) + '</small></h2><div class="cine-track"><button type="button" class="cine-card wide" data-go="seleccion"><span class="cine-thumb"' + (s.cover ? ' style="background-image:url(&quot;' + esc(imgUrl(s.cover, 900)) + '&quot;)"' : '') + '><span class="vx-play">' + ic('print') + '</span></span><span class="cine-cap">' + (sel.closed ? 'Ver mi selección' : 'Elegir mis fotos') + '</span></button></div></div>';
    }
    if (vids.length) h += '<div class="cine-row"><h2>La película <small>' + plural(vids.length, 'video', 'videos') + '</small></h2><div class="cine-track">' + vids.map((v, i) =>
      '<button type="button" class="cine-card wide" data-vid="' + i + '"><span class="cine-thumb" style="background-image:url(&quot;' + esc(videoThumb(v.raw, false)) + '&quot;)"><span class="vx-play">' + ic('play') + '</span>' + (v.isTrailer ? '<span class="chip vx-badge">Tráiler</span>' : '') + '</span><span class="cine-cap">' + (i + 1) + '. ' + esc(v.title) + '</span></button>').join('') + '</div></div>';
    if (photos.length) h += '<div class="cine-row"><h2>Fotos <small>' + photos.length + ' fotografías</small></h2><div class="cine-track">' + photos.slice(0, 12).map((p) =>
      '<button type="button" class="cine-card" data-go="' + photosGo + '" aria-label="Ver fotos"><span class="cine-thumb" style="background-image:url(&quot;' + esc(imgUrl(p, 600)) + '&quot;)"></span></button>').join('') +
      '<button type="button" class="cine-card more" data-go="' + photosGo + '"><span class="cine-thumb"><span>Ver todas<br><b>' + photos.length + '</b></span></span></button></div></div>';
    if (pbFilled) h += '<div class="cine-row"><h2>Fotolibro <small>Interactivo 3D</small></h2><div class="cine-track"><button type="button" class="cine-card wide" data-go="fotolibro"><span class="cine-thumb" style="background-image:url(&quot;' + esc(imgUrl(pb.cover || pb.spreads.filter(Boolean)[0], 900)) + '&quot;)"><span class="vx-play">' + ic('book') + '</span></span><span class="cine-cap">Abrir fotolibro</span></button></div></div>';
    if (c.eventoId) h += '<div class="cine-row"><h2>Fotos de tus invitados</h2><div class="cine-track"><button type="button" class="cine-card wide" data-go="invitados"><span class="cine-thumb guest"><span class="vx-play">' + ic('camera') + '</span></span><span class="cine-cap">Ver lo que compartieron</span></button></div></div>';
  }
  h += appCard() + '</section>';
  root.innerHTML = h;
  const bg = $('.cine-bg', root);
  const back = c.galleryCover ? imgUrl(c.galleryCover, 2000) : (vids[0] ? videoThumb(vids[0].raw, true) : coverOf(c, 2000));
  const probe = new Image();
  probe.onload = () => { if (probe.naturalWidth <= 120 && vids[0]) setBg(bg, videoThumb(vids[0].raw, false)); bg.classList.add('in'); };
  probe.onerror = () => bg.classList.add('in');
  probe.src = back; setBg(bg, back);
  wireCommon(root);
  const play = $('[data-play]', root);
  if (play) play.onclick = () => playIntro(c, vids[0]).then(() => { history.pushState({}, '', '?c=' + encodeURIComponent(P.code) + '&v=video'); currentScreen = 'video'; cleanup(); document.getElementById('cp').classList.add('in-sub'); $('.cp-back span').textContent = 'Menú'; renderVideos(document.getElementById('cpScreen'), c, 0, false, true); window.scrollTo(0, 0); }).catch(() => {});
  $$('[data-vid]', root).forEach((b) => { b.onclick = () => { history.pushState({}, '', '?c=' + encodeURIComponent(P.code) + '&v=video&n=' + b.dataset.vid); show('video', true); }; });
}

// ---------- Fotos de los invitados (subidas con QR) ----------
async function renderGuests(root, c) {
  root.innerHTML = '<section class="wrap gq"><div class="sec-head"><h1>Fotos de tus invitados</h1><p class="sec-desc">Lo que tus invitados compartieron escaneando el código QR.</p></div><div class="gq-grid"><p class="muted">Cargando fotos…</p></div></section>';
  const grid = $('.gq-grid', root);
  try {
    const ev = await getDoc('eventos/' + c.eventoId);
    const url = settings().subidasUrl;
    if (!ev || !url) { grid.innerHTML = '<p class="muted">Todavía no hay fotos de invitados.</p>'; return; }
    const r = await fetch(url + (url.indexOf('?') === -1 ? '?' : '&') + 'action=list&event=' + encodeURIComponent(c.eventoId) + '&k=' + encodeURIComponent(ev.clave || ''));
    const d = await r.json();
    const files = (d && d.files) || [];
    if (!files.length) { grid.innerHTML = '<p class="muted">Todavía no hay fotos de invitados.</p>'; return; }
    const pics = files.filter((f) => !/^video/.test(f.mime || ''));
    grid.innerHTML = files.map((f, i) => /^video/.test(f.mime || '')
      ? '<button type="button" class="gq-item vid" data-v="' + i + '" style="background-image:url(&quot;https://lh3.googleusercontent.com/d/' + esc(f.id) + '=s600&quot;)" aria-label="Ver video' + (f.author ? ' de ' + esc(f.author) : '') + '"><span class="vx-play">' + ic('play') + '</span></button>'
      : '<button type="button" class="gq-item" data-p="' + pics.indexOf(f) + '" style="background-image:url(&quot;https://lh3.googleusercontent.com/d/' + esc(f.id) + '=s600&quot;)" aria-label="Ver foto' + (f.author ? ' de ' + esc(f.author) : '') + '"></button>').join('');
    $$('[data-p]', grid).forEach((b) => { b.onclick = () => lightbox(pics.map((f) => ({ src: 'https://lh3.googleusercontent.com/d/' + f.id + '=s2000', caption: f.author ? 'Foto de ' + f.author : '' })), +b.dataset.p, { label: 'Fotos de invitados' }); });
    // Los videos se ven aqui mismo, con el reproductor del album
    const vids = $$('[data-v]', grid); if (vids.length) MN.load('eventos').catch(() => {});
    vids.forEach((b) => { b.onclick = () => MN.load('eventos').then((m) => m.verVideo(settings().driveApiKey, files[+b.dataset.v]), () => MN.util.toast('No se pudo abrir el video. Revisa tu conexión.')); });
  } catch (e) { grid.innerHTML = '<p class="muted">No pudimos cargar las fotos de invitados. Inténtalo más tarde.</p>'; }
}

// ---------- App instalada: "Mis galerias" ----------
export function home(view) {
  P = null;
  const list = myGalleries();
  if (list.length === 1 && isStandalone() && !home._shown) { home._shown = true; history.replaceState({}, '', '?c=' + encodeURIComponent(list[0].code)); open(view, list[0].code, ''); return; }
  home._shown = true;
  document.title = 'Mis galerías | Montenegro';
  view.innerHTML = '<div class="cp app-home"><header class="ah-head wrap"><span class="lg-icon"></span><span class="lg-text"></span></header>' +
    '<main class="wrap ah-main"><h1>Mis galerías</h1>' +
    (list.length ? '<div class="ah-list">' + list.map((g) => '<div class="ah-item glass"><button type="button" class="ah-open" data-code="' + esc(g.code) + '"><span class="ah-cover" style="background-image:url(&quot;' + esc(g.cover || '') + '&quot;)"></span><span class="ah-txt"><b>' + esc(g.name || g.code) + '</b><small>' + esc(g.event || '') + '</small></span>' + ic('right') + '</button>' +
      '<button type="button" class="icon-btn ah-del" data-del="' + esc(g.code) + '" aria-label="Quitar de esta lista">' + ic('x') + '</button></div>').join('') + '</div>'
      : '<p class="muted">Aquí aparecerán las galerías que abras en este teléfono.</p>') +
    '<form class="ah-add glass" autocomplete="off"><label class="lbl" for="ahCode">Abrir otra galería</label><div class="access-form"><input class="field" id="ahCode" name="code" placeholder="Código de acceso" autocapitalize="none" spellcheck="false"><button class="btn btn-jewel" type="submit">Entrar</button></div></form>' +
    '<p class="ah-site"><a href="./?sitio=1">Conoce Foto y Video Montenegro</a></p></main></div>';
  $$('[data-code]', view).forEach((b) => { b.onclick = () => MN.openGallery(b.dataset.code); });
  $$('[data-del]', view).forEach((b) => { b.onclick = () => { forgetGallery(b.dataset.del); home(view); }; });
  $('.ah-add', view).onsubmit = (e) => { e.preventDefault(); const v = e.target.code.value.trim(); if (v) MN.openGallery(v); };
}

MN.mods.portal = { open, home };
