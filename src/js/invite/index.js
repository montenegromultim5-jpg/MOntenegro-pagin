// Invitacion digital interactiva: sobre, musica, cuenta regresiva, lugares, itinerario,
// vestimenta, galeria, regalos, fotos de invitados (QR) y confirmacion de asistencia.
// ?inv=muestras abre la pagina con las invitaciones de muestra incluidas.
const MN = window.MN;
const { $, $$, esc, toast, fmtDate, fmtTime, parseDate, waLink, copyText, shareLink, pageUrl, store, reducedMotion, debounce } = MN.util;
const { imgUrl, driveId } = MN.media;
const { lightbox, setBg } = MN.ui;
const { getDoc, addDoc } = MN.fs;
const ic = MN.ic;
import { muestra, muestraDe, fechaDe, MUESTRAS, GALERIA_ID, DISENO_NOMBRE } from './muestra.js';
import { ornamento } from './adorno.js';

const PLANTILLAS = ['champana', 'noche', 'jardin', 'rosa', 'lavanda', 'cielo'];
const THEME = { champana: '#f7f1e8', noche: '#0e1320', jardin: '#f3f4ee', rosa: '#fbf1ef', lavanda: '#f6f3f9', cielo: '#f2f6f9' };
const ADORNOS = ['hojas', 'flores', 'estrellas', 'perlas'];
// DEMO: la muestra abierta (datos de muestra.js) o null si es una invitacion real
let I = null, G = null, ID = '', GID = '', audio = null, timer = null, DEMO = null, demoDone = null;

export async function open(view, id, gid) {
  ID = String(id || '').trim(); GID = String(gid || '').trim();
  document.documentElement.classList.add('inv-mode');
  view.innerHTML = '<div class="inv-loading"><span class="lb-spin"></span></div>';
  // Muestras incluidas: no se buscan en la nube
  DEMO = muestraDe(ID); demoDone = null;
  document.documentElement.classList.toggle('inv-demo', !!DEMO);
  if (ID === GALERIA_ID) { galeria(view); return; }
  if (DEMO) { const m = muestra(ID, GID, new URLSearchParams(location.search).get('p')); I = m.inv; G = m.guest; render(view); return; }
  try {
    const [inv, guest] = await Promise.all([getDoc('invitaciones/' + ID), GID ? getDoc('invitados/' + GID).catch(() => null) : Promise.resolve(null)]);
    if (!inv || inv.publicada === false && !new URLSearchParams(location.search).get('vista')) { view.innerHTML = msg('Invitación no disponible', 'Revisa el enlace que te enviaron o pregunta a los anfitriones.'); return; }
    I = inv; G = guest && guest.inv === ID ? guest : null;
  } catch (e) { view.innerHTML = msg('Sin conexión', 'No pudimos abrir la invitación. Revisa tu internet e inténtalo de nuevo.'); return; }
  render(view);
}

function msg(t, p) { return '<div class="inv-msg"><h1>' + esc(t) + '</h1><p>' + esc(p) + '</p></div>'; }
function plantilla() { return PLANTILLAS.indexOf(I.plantilla) !== -1 ? I.plantilla : 'champana'; }
function adorno() { return ADORNOS.indexOf(I.adorno) !== -1 ? I.adorno : 'hojas'; }
function theme(p) { document.documentElement.setAttribute('data-inv', p); const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.setAttribute('content', THEME[p]); }
function eventDate() { return parseDate((I.fecha || '') + (I.hora ? 'T' + I.hora : '')); }
function lines(t) { return String(t || '').split('\n').map((s) => s.trim()).filter(Boolean); }

function render(view, skipEnv) {
  const p = plantilla();
  const d = eventDate();
  document.title = (I.nombres || 'Invitación') + ' | Invitación';
  theme(p);
  const seal = I.sello || initials(I.nombres);
  // Una pareja habla en plural (nuestros padrinos); una sola persona en singular (mis padrinos)
  const plural = /&|\+|\sy\s/i.test(I.nombres || '');
  let h = '<div class="inv" data-plantilla="' + p + '">';
  if (I.sobre !== false && !skipEnv && !new URLSearchParams(location.search).get('vista')) {
    h += '<div class="env" role="dialog" aria-label="Abrir invitación"><div class="env-in">' +
      (G ? '<p class="env-to">Para: <b>' + esc(G.nombre) + '</b></p>' : '<p class="env-to">' + esc(I.titulo || 'Estás invitado') + '</p>') +
      '<button type="button" class="env-box" aria-label="Abrir la invitación"><span class="env-back"></span><span class="env-card"><span class="script">' + esc(I.nombres || '') + '</span></span><span class="env-front"></span><span class="env-flap"></span><span class="env-seal"><span>' + esc(seal) + '</span></span></button>' +
      '<p class="env-hint">Toca el sobre para abrir</p></div></div>';
  }
  // Portada
  h += '<header class="inv-hero"><div class="inv-hero-img"></div><div class="inv-hero-shade"></div>' + (I.portada || (I.fotos || []).filter(Boolean).length ? '' : '<svg class="inv-orn rv" data-adorno="' + adorno() + '" aria-hidden="true" focusable="false"></svg>') + '<div class="inv-hero-in">' +
    (I.titulo ? '<p class="inv-kicker rv">' + esc(I.titulo) + '</p>' : '') +
    '<h1 class="script rv">' + namesHtml(I.nombres) + '</h1>' +
    (d ? '<p class="inv-date rv">' + esc(cap(fmtDate(d, true))) + (I.hora ? '<br><span>' + esc(fmtTime(I.hora)) + '</span>' : '') + '</p>' : '') +
    '<span class="inv-scroll" aria-hidden="true">' + ic('arrowDown') + '</span></div></header><main class="inv-main">';
  if (I.frase) h += sec('<p class="inv-quote rv">' + esc(I.frase).replace(/\n/g, '<br>') + '</p>', 'quote');
  if (G) h += sec('<p class="inv-k rv">Esta invitación es para</p><h2 class="script rv">' + esc(G.nombre) + '</h2>' +
    (G.pases ? '<p class="inv-pases rv">Hemos reservado <b>' + (+G.pases) + (+G.pases === 1 ? ' lugar' : ' lugares') + '</b> en su honor' + (G.mesa ? ' &middot; Mesa ' + esc(G.mesa) : '') + '</p>' : ''), 'guest');
  if (d) h += sec('<p class="inv-k rv">Faltan</p><div class="cd rv" aria-live="off"><div><b data-cd="d">0</b><span>días</span></div><div><b data-cd="h">0</b><span>horas</span></div><div><b data-cd="m">0</b><span>min</span></div><div><b data-cd="s">0</b><span>seg</span></div></div><p class="cd-msg rv" hidden></p>' +
    '<div class="inv-btns rv"><a class="ibtn" target="_blank" rel="noopener" href="' + esc(gcalLink(d)) + '">' + ic('calendar') + 'Agregar a Google Calendar</a><button type="button" class="ibtn ghost" data-ics>' + ic('download') + 'Calendario del teléfono</button></div>', 'countdown');
  const padres = lines(I.padres), padrinos = lines(I.padrinos);
  if (padres.length || padrinos.length) h += sec((padres.length ? '<div class="rv"><h3>' + esc(I.padresTitulo || 'Con la bendición de') + '</h3>' + padres.map((x) => '<p>' + esc(x) + '</p>').join('') + '</div>' : '') +
    (padrinos.length ? '<div class="rv"><h3>' + esc(I.padrinosTitulo || (plural ? 'Nuestros padrinos' : 'Mis padrinos')) + '</h3>' + padrinos.map((x) => '<p>' + esc(x) + '</p>').join('') + '</div>' : ''), 'family');
  const lugares = (Array.isArray(I.lugares) ? I.lugares : []).filter((l) => l && (l.nombre || l.direccion));
  if (lugares.length) h += sec('<h2 class="script rv">¿Dónde?</h2><div class="places">' + lugares.map((l) => '<article class="place rv"><span class="place-ic">' + ic(placeIcon(l)) + '</span>' +
    '<h3>' + esc(l.tipo || 'Lugar') + '</h3>' + (l.hora ? '<p class="place-t">' + esc(fmtTime(l.hora)) + '</p>' : '') + '<p class="place-n">' + esc(l.nombre || '') + '</p>' + (l.direccion ? '<p class="place-a">' + esc(l.direccion) + '</p>' : '') +
    '<a class="ibtn" target="_blank" rel="noopener" href="' + esc(mapLink(l)) + '">' + ic('pin') + 'Cómo llegar</a></article>').join('') + '</div>', 'places');
  const it = (Array.isArray(I.itinerario) ? I.itinerario : []).filter((x) => x && x.texto);
  if (it.length) h += sec('<h2 class="script rv">Itinerario</h2><ol class="tl">' + it.map((x) => '<li class="rv"><b>' + esc(fmtTime(x.hora)) + '</b><span>' + esc(x.texto) + '</span></li>').join('') + '</ol>', 'timeline');
  if (I.vestimenta) h += sec('<span class="place-ic rv">' + ic('dress') + '</span><h2 class="script rv">Código de vestimenta</h2><p class="inv-big rv">' + esc(I.vestimenta) + '</p>' +
    (I.vestimentaNota ? '<p class="rv">' + esc(I.vestimentaNota) + '</p>' : '') +
    ((I.colores || []).length ? '<div class="swatches rv">' + I.colores.filter((c) => /^#[0-9a-f]{3,8}$/i.test(c)).map((c) => '<span style="background:' + c + '"></span>').join('') + '</div>' : ''), 'dress');
  const fotos = (Array.isArray(I.fotos) ? I.fotos : []).filter(Boolean);
  const nf = Math.min(12, fotos.length);
  if (nf) h += sec('<h2 class="script rv">' + (plural ? 'Nuestra historia' : 'Galería') + '</h2><div class="inv-gal' + (nf % 2 ? ' m-span' : '') + (nf % 3 === 2 ? ' d-span2' : nf % 3 === 1 ? ' d-span3' : '') + '">' + fotos.slice(0, 12).map((f, i) => '<button type="button" class="rv" data-ph="' + i + '" aria-label="Ver foto ' + (i + 1) + '"><img loading="lazy" alt="" src="' + esc(imgUrl(f, 700)) + '"></button>').join('') + '</div><p class="inv-credit rv">Fotografía: Foto y Video Montenegro</p>', 'gallery');
  const rg = I.regalos || {};
  const enl = (rg.enlaces || []).filter((x) => x && safeUrl(x.url));
  const banco = rg.banco || {};
  if (rg.texto || enl.length || banco.clabe || banco.cuenta) h += sec('<span class="place-ic rv">' + ic('gift') + '</span><h2 class="script rv">Mesa de regalos</h2>' + (rg.texto ? '<p class="rv">' + esc(rg.texto) + '</p>' : '') +
    (enl.length ? '<div class="inv-btns rv">' + enl.map((x) => '<a class="ibtn" target="_blank" rel="noopener" href="' + esc(safeUrl(x.url)) + '">' + esc(x.nombre || 'Ver mesa de regalos') + '</a>').join('') + '</div>' : '') +
    (banco.clabe || banco.cuenta ? '<div class="bank rv">' + (banco.titular ? '<p><span>Titular</span><b>' + esc(banco.titular) + '</b></p>' : '') + (banco.banco ? '<p><span>Banco</span><b>' + esc(banco.banco) + '</b></p>' : '') +
      (banco.clabe ? '<p><span>CLABE</span><b>' + esc(banco.clabe) + '</b><button type="button" class="ibtn ghost sm" data-copy="' + esc(banco.clabe) + '">' + ic('copy') + 'Copiar</button></p>' : '') +
      (banco.cuenta ? '<p><span>Cuenta o tarjeta</span><b>' + esc(banco.cuenta) + '</b><button type="button" class="ibtn ghost sm" data-copy="' + esc(banco.cuenta) + '">' + ic('copy') + 'Copiar</button></p>' : '') + '</div>' : ''), 'gifts');
  if (I.eventoFotos) h += sec('<span class="place-ic rv">' + ic('camera') + '</span><h2 class="script rv">Comparte tus fotos</h2><p class="rv">El día del evento sube aquí las fotos y videos que tomes. Todos los veremos en un mismo álbum.</p><div class="inv-btns rv"><a class="ibtn" data-upload href="#">' + ic('upload') + 'Subir mis fotos</a></div>' + (I.hashtag ? '<p class="inv-tag rv">' + esc(I.hashtag) + '</p>' : ''), 'photos');
  else if (I.hashtag) h += sec('<p class="inv-k rv">Comparte en redes con</p><p class="inv-tag rv">' + esc(I.hashtag) + '</p>', 'tag');
  if (I.rsvp && I.rsvp.activo) h += sec(rsvpHtml(), 'rsvp');
  h += '</main><footer class="inv-foot">' + (!G ? '<button type="button" class="ibtn ghost" data-share>' + ic('share') + 'Compartir invitación</button>' : '') +
    (DEMO ? '<p class="demo-links"><a href="' + esc(demoUrl(G ? '' : 'familia', I.plantilla)) + '">' + (G ? 'Ver la invitación general (sin nombre de invitado)' : 'Ver cómo llega con el nombre de un invitado') + '</a><a href="?inv=' + GALERIA_ID + '">Ver más muestras</a></p>' : '') +
    '<p>Invitación digital por <a href="./?sitio=1">Foto y Video Montenegro</a></p></footer>';
  if (DEMO) h += demoBar();
  h += musicDock();
  h += '</div>';
  view.innerHTML = h;
  const portada = I.portada || fotos[0] || '';
  setBg($('.inv-hero-img', view), portada ? imgUrl(portada, 2000) : '');
  if (!portada) $('.inv-hero', view).classList.add('no-img');
  wire(view, fotos);
  if (!portada) ornWatch(view);
  if (audio && !audio.paused) musicState(true);
}

// ---------- Muestras ----------
function demoUrl(gid, p) { return '?inv=' + ID + (gid ? '&i=' + gid : '') + (p && p !== DEMO.disenos[0] ? '&p=' + p : ''); }
function waStudio() { const S = MN.data.S.site; return (S && S.settings && S.settings.waNumber) || MN.data.DEFAULT_SETTINGS.waNumber; }
function waBtn(cls, t, label) { return '<a class="' + cls + '" target="_blank" rel="noopener" data-wa href="' + esc(waLink(waStudio(), t)) + '">' + ic('whatsapp') + label + '</a>'; }
// Numero del estudio: el guardado en la pagina (si no esta en memoria, se pide)
function waFix(view) {
  if (MN.data.S.site) return;
  getDoc('web_data/fvm_data', ['settings.waNumber']).then((d) => {
    const n = d && d.settings && d.settings.waNumber;
    if (n) $$('[data-wa]', view).forEach((a) => { a.href = waLink(n, new URL(a.href).searchParams.get('text') || ''); });
  }).catch(() => {});
}
function demoBar() {
  const t = 'Hola, vi la invitación de muestra de ' + DEMO.wa + ' en su página y me gustaría una invitación digital para mi evento.';
  return '<div class="demo-bar" role="region" aria-label="Invitación de muestra"><a class="demo-back" href="?inv=' + GALERIA_ID + '" title="Ver todas las muestras" aria-label="Ver todas las muestras">' + ic('grid') + '<span>Muestras</span></a>' +
    '<span class="demo-dis" role="radiogroup" aria-label="Diseños">' + DEMO.disenos.map((x) => '<button type="button" role="radio" aria-checked="' + (x === I.plantilla) + '" class="demo-d d-' + x + '" data-dis="' + x + '" aria-label="Diseño ' + esc(DISENO_NOMBRE[x]) + '" title="' + esc(DISENO_NOMBRE[x]) + '"></button>').join('') + '</span>' +
    waBtn('demo-go', t, 'Quiero la mía') + '</div>';
}
function wireDemo(view) {
  $$('[data-dis]', view).forEach((b) => {
    b.onclick = () => {
      if (b.dataset.dis === I.plantilla) return;
      I.plantilla = b.dataset.dis;
      history.replaceState(null, '', demoUrl(GID, I.plantilla));
      const y = window.scrollY; render(view, true); window.scrollTo(0, y);
      const nb = $('[data-dis="' + I.plantilla + '"]', view); if (nb) nb.focus({ preventScroll: true });
    };
  });
  waFix(view);
}
// Pagina con todas las muestras: una tarjeta por evento con su diseno, adorno y nombres
function galeria(view) {
  I = null; G = null; clearInterval(timer);
  document.title = 'Invitaciones digitales de muestra | Foto y Video Montenegro';
  theme('champana');
  const t = 'Hola, vi las invitaciones digitales de muestra en su página y me gustaría una para mi evento.';
  view.innerHTML = '<div class="inv gal"><header class="gal-head"><p class="inv-kicker">Invitaciones digitales</p><h1 class="script">Elige tu evento</h1>' +
    '<p class="gal-sub">Toca una muestra para verla completa: se abre como un sobre, con música, cuenta regresiva, ubicación y confirmación de asistencia. Los nombres y datos son de ejemplo.</p></header>' +
    '<main class="gal-grid">' + MUESTRAS.map(tarjeta).join('') + '</main>' +
    '<footer class="inv-foot gal-foot"><p class="gal-cta">¿Te gustó alguna? Hacemos la tuya con tus nombres, fotos, música y colores.</p>' + waBtn('ibtn solid', t, 'Quiero la mía') +
    '<p>Invitación digital por <a href="./?sitio=1">Foto y Video Montenegro</a></p></footer></div>';
  fitCards(view);
  const F = document.fonts; if (F && F.load) F.load('1em "Great Vibes"').then(() => fitCards(view), () => {});
  waFix(view);
}
function tarjeta(m) {
  const d = fechaDe(m), L = m.lineas, y = L.length > 1 ? [140, 200, 248, 288] : [158, 226, 268];
  let t = '<text class="gk" x="150" y="' + y[0] + '" font-size="13" data-fs="13" data-max="178">' + esc(m.datos.titulo.toUpperCase()) + '</text>';
  L.forEach((s, i) => { t += '<text class="gn" x="150" y="' + y[i + 1] + '" font-size="54" data-fs="54" data-max="192">' + esc(s) + '</text>'; });
  t += '<text class="gd" x="150" y="' + y[y.length - 1] + '" font-size="15">' + pad(d.getDate()) + ' · ' + pad(d.getMonth() + 1) + ' · ' + d.getFullYear() + '</text>';
  return '<a class="gcard" href="?inv=' + m.id + '" aria-label="Ver la muestra de ' + esc(m.tipo) + '"><span class="gcard-art" data-inv="' + m.disenos[0] + '"><svg viewBox="0 0 300 400" aria-hidden="true" focusable="false">' +
    ornamento(m.adorno, 150, 205, 114, 152, 0.8) + t + '</svg></span><span class="gcard-t">' + esc(m.tipo) + '</span></a>';
}
// Achica el texto que no cabe dentro del adorno (se repite cuando carga la letra manuscrita)
function fitCards(view) {
  $$('.gcard text[data-max]', view).forEach((t) => {
    if (!t.getComputedTextLength) return;
    const fs = +t.getAttribute('data-fs'), max = +t.getAttribute('data-max');
    t.setAttribute('font-size', fs);
    const w = t.getComputedTextLength();
    if (w > max) t.setAttribute('font-size', (fs * max / w).toFixed(1));
  });
}
// Adorno para la portada sin foto: corona (hojas, flores, estrellas o perlas) que rodea los nombres. Se mide el texto real
// (nombres, fecha, flecha) y se dibuja un ovalo a su medida, asi queda bien en cualquier pantalla.
let ornView = null, ornKey = '', ornBound = false;
const ornRedraw = debounce(() => { if (ornView) wreath(ornView); }, 150);
function ornWatch(view) {
  ornView = view; ornKey = ''; wreath(view);
  if (ornBound) return;
  ornBound = true;
  window.addEventListener('resize', ornRedraw);
  const F = document.fonts;
  if (F) { if (F.load) F.load('1em "Great Vibes"').then(ornRedraw, () => {}); if (F.addEventListener) F.addEventListener('loadingdone', ornRedraw); }
}
function wreath(view) {
  const hero = $('.inv-hero.no-img', view), svg = hero && $('.inv-orn', hero), box = hero && $('.inv-hero-in', hero);
  if (!svg || !box) return;
  const H = hero.getBoundingClientRect(), W = Math.round(H.width), HH = Math.round(H.height);
  if (!W || !HH) return;
  // Cajas del texto sin contar el desplazamiento de la animacion de entrada
  const rows = [], rg = document.createRange();
  const add = (r, el) => {
    if (!r.width || !r.height) return;
    const rv = el.closest('.rv'); let dy = 0;
    if (rv && window.DOMMatrixReadOnly) { try { dy = new DOMMatrixReadOnly(getComputedStyle(rv).transform).f || 0; } catch (e) { dy = 0; } }
    rows.push([r.left - H.left, r.right - H.left, r.top - H.top - dy, r.bottom - H.top - dy, !!el.closest('.inv-kicker')]);
  };
  const tw = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) { if (!n.nodeValue.trim()) continue; rg.selectNodeContents(n); Array.prototype.forEach.call(rg.getClientRects(), (r) => add(r, n.parentElement)); }
  $$('.inv-scroll', box).forEach((el) => add(el.getBoundingClientRect(), el));
  if (!rows.length) return;
  const key = W + 'x' + HH + ':' + rows.map((q) => q.slice(0, 4).map(Math.round).join(',')).join(';');
  if (key === ornKey) return;
  ornKey = key;
  const cx = W / 2;
  // Espacio libre: debajo de la barra de la muestra y arriba del boton de musica
  const topLim = (parseFloat(getComputedStyle(hero).paddingTop) || 0) + 4, botLim = HH - ($('.mdock', view) ? 72 : 8);
  const mid = (rs) => (Math.min(...rs.map((q) => q[2])) + Math.max(...rs.map((q) => q[3]))) / 2;
  // Ovalo mas chico que deja el texto adentro (con margen para el adorno)
  const fit = (s, rs, cy) => {
    const pad = 14 * s + 10;
    const pts = rs.map((q) => [Math.max(Math.abs(q[0] - cx), Math.abs(q[1] - cx)) + pad, Math.max(Math.abs(q[2] - cy), Math.abs(q[3] - cy)) + pad]);
    const maxY = Math.max(...pts.map((q) => q[1])), rxMax = W / 2 - 12 * s - 4, ryMax = Math.max(maxY + 4, Math.min(cy - topLim, botLim - cy) - 4);
    let best = null;
    for (let ry = maxY + 4; ry <= maxY + 700; ry += 3) {
      let rx = 0;
      pts.forEach((q) => { rx = Math.max(rx, q[0] / Math.sqrt(1 - (q[1] / ry) * (q[1] / ry))); });
      const sc = (Math.max(0, rx - rxMax) + Math.max(0, ry - ryMax)) * 1e6 + rx * ry;
      if (!best || sc < best[2]) best = [Math.min(rx, rxMax), ry, sc, cy];
    }
    return best;
  };
  // Primero con todo adentro. Si no cabe (encabezado largo en pantalla angosta), el encabezado queda
  // arriba y la corona se abre mas (puntas mas bajas) para no tocarlo. Ultimo dato: altura de las puntas.
  const kr = rows.filter((q) => q[4]), rest = rows.filter((q) => !q[4]);
  const solve = (s) => {
    const e = fit(s, rows, mid(rows));
    if (e[2] < 6e6 || !kr.length || !rest.length) return e.concat(52);
    const e2 = fit(s, rest, mid(rest)), kb = Math.max(...kr.map((q) => q[3]));
    const top = Math.asin(Math.max(-1, Math.min(1, (e2[3] - kb - 16 * s - 4) / e2[1]))) * 180 / Math.PI;
    return e2[2] < e[2] ? e2.concat(Math.max(14, Math.min(52, top))) : e.concat(52);
  };
  let s = 1, e = solve(s);
  s = Math.max(0.75, Math.min(1.7, Math.min(e[0], e[1]) / 170)); e = solve(s);
  const rx = e[0], ry = e[1], cy = e[3];
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + HH);
  svg.style.transformOrigin = cx.toFixed(1) + 'px ' + cy.toFixed(1) + 'px';
  svg.innerHTML = ornamento(adorno(), cx, cy, rx, ry, s, e[4]);
}

// "Ana & Luis": en pantallas angostas la segunda parte va abajo (como en las invitaciones impresas)
function namesHtml(n) {
  n = String(n || '').trim();
  const m = /^(.+?)(\s+(?:&|\+|y)\s+.+)$/i.exec(n);
  return m ? esc(m[1]) + '<span class="nl2">' + esc(m[2]) + '</span>' : esc(n);
}
function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
function initials(n) { const w = String(n || '').split(/\s*[&+]\s*|\s+y\s+/i).map((x) => x.trim()).filter(Boolean); return w.slice(0, 2).map((x) => x.charAt(0).toUpperCase()).join(w.length > 1 ? '&' : ''); }
function placeIcon(l) {
  if (/recep|fiesta|sal.n|banquete|comida|cena|celebra|brindis|convivio/i.test(l.tipo || '')) return 'glass';
  if (/gradua|auditorio|escuela|universidad|colegio/i.test((l.tipo || '') + ' ' + (l.nombre || ''))) return 'grad';
  return 'church';
}
function sec(inner, cls) { return '<section class="isec s-' + cls + '">' + inner + '</section>'; }
function safeUrl(u) { u = String(u || '').trim(); return /^https?:\/\//i.test(u) ? u : ''; }
function mapLink(l) {
  if (safeUrl(l.mapa)) return l.mapa.trim();
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent((l.nombre || '') + ' ' + (l.direccion || ''));
}
function pad(n) { return ('0' + n).slice(-2); }
function stamp(d) { return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + 'T' + pad(d.getHours()) + pad(d.getMinutes()) + '00'; }
function endOf(d) { return new Date(d.getTime() + 6 * 3600000); }
function placeText() { const l = (I.lugares || []).find((x) => x && (x.nombre || x.direccion)); return l ? [l.nombre, l.direccion].filter(Boolean).join(', ') : ''; }
function gcalLink(d) {
  return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent((I.titulo ? I.titulo + ': ' : '') + (I.nombres || '')) +
    '&dates=' + stamp(d) + '/' + stamp(endOf(d)) + '&ctz=America/Mexico_City&location=' + encodeURIComponent(placeText()) + '&details=' + encodeURIComponent(pageUrl('inv=' + ID));
}
function icsFile(d) {
  const t = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Montenegro//Invitacion//ES', 'BEGIN:VEVENT', 'UID:' + ID + '@montenegro', 'DTSTAMP:' + stamp(new Date()) + 'Z',
    'DTSTART;TZID=America/Mexico_City:' + stamp(d), 'DTEND;TZID=America/Mexico_City:' + stamp(endOf(d)),
    'SUMMARY:' + ((I.titulo ? I.titulo + ': ' : '') + (I.nombres || '')).replace(/[,;]/g, ' '), 'LOCATION:' + placeText().replace(/[,;]/g, ' '), 'URL:' + pageUrl('inv=' + ID), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([t], { type: 'text/calendar' })); a.download = 'invitacion.ics';
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}

// ---------- Confirmacion de asistencia ----------
function rsvpKey() { return 'mn_rsvp_' + ID + '_' + (GID || 'pub'); }
function rsvpHtml() {
  const r = I.rsvp || {};
  const lim = r.limite ? parseDate(r.limite) : null;
  const closed = lim && Date.now() > lim.getTime() + 86400000;
  const done = DEMO ? demoDone : store.get(rsvpKey(), null);
  let h = '<h2 class="script rv">Confirma tu asistencia</h2>';
  if (lim) h += '<p class="rv">' + (closed ? 'La confirmación cerró el ' : 'Por favor confírmanos antes del ') + esc(fmtDate(lim)) + '.</p>';
  if (closed) return h;
  if (done) return h + '<div class="rsvp-done rv">' + ic('check') + '<p>' + (done.asistira ? '¡Gracias por confirmar! Te esperamos.' : 'Gracias por avisarnos. Te vamos a extrañar.') + '</p><button type="button" class="ibtn ghost sm" data-redo>Cambiar mi respuesta</button></div>';
  const max = G && G.pases ? Math.max(1, +G.pases) : (r.maxPersonas || 6);
  h += '<form class="rsvp-form rv" novalidate>' +
    '<label class="ilbl" for="rsName">Nombre</label><input class="ifield" id="rsName" name="nombre" required autocomplete="name" value="' + esc(G ? G.nombre : '') + '"' + (G ? ' readonly' : '') + '>' +
    '<div class="rs-yn" role="radiogroup" aria-label="¿Asistirás?"><label><input type="radio" name="asistira" value="si" checked><span>' + ic('check') + 'Sí asistiré</span></label><label><input type="radio" name="asistira" value="no"><span>' + ic('x') + 'No podré ir</span></label></div>' +
    '<div class="rs-n"><label class="ilbl" for="rsN">¿Cuántas personas?</label><select class="ifield" id="rsN" name="personas">' + Array.from({ length: max }, (_, i) => '<option' + (i + 1 === (G ? max : 1) ? ' selected' : '') + '>' + (i + 1) + '</option>').join('') + '</select></div>' +
    '<label class="ilbl" for="rsMsg">Mensaje para los anfitriones (opcional)</label><textarea class="ifield" id="rsMsg" name="mensaje" rows="3" maxlength="500"></textarea>' +
    '<button type="submit" class="ibtn solid">' + ic('mail') + 'Enviar confirmación</button></form>';
  return h;
}
async function sendRsvp(form, view) {
  const f = new FormData(form);
  const nombre = String(f.get('nombre') || '').trim().slice(0, 80);
  if (!nombre) { toast('Escribe tu nombre.'); form.nombre.focus(); return; }
  const asistira = f.get('asistira') === 'si';
  const data = { inv: ID, invitado: GID || '', nombre, asistira, personas: asistira ? Math.min(20, +f.get('personas') || 1) : 0, mensaje: String(f.get('mensaje') || '').trim().slice(0, 500), creado: Date.now() };
  const btn = form.querySelector('button[type="submit"]'); btn.disabled = true; btn.textContent = 'Enviando…';
  try {
    if (DEMO) await new Promise((ok) => setTimeout(ok, 500)); else await addDoc('rsvp', data);
    // En la muestra la respuesta no se guarda: al volver a entrar se puede probar otra vez
    if (DEMO) demoDone = { asistira }; else store.set(rsvpKey(), { asistira, at: Date.now() });
    const box = form.closest('.isec');
    box.innerHTML = rsvpHtml();
    $$('.rv', box).forEach((n) => n.classList.add('in'));
    wireRsvp(view);
    if (asistira && !reducedMotion()) confetti();
    if (DEMO) box.insertAdjacentHTML('beforeend', '<p class="rv in demo-note">Así de fácil confirman tus invitados. En tu invitación, cada respuesta te llega al momento con nombre, personas y mensaje.</p>');
    const wa = I.rsvp && I.rsvp.whatsapp;
    if (wa) {
      const t = (asistira ? 'Confirmo mi asistencia' : 'Lamento no poder asistir') + ' a ' + (I.titulo ? I.titulo.replace(/[!\u00a1]/g, '') + ' de ' : '') + (I.nombres || '') + '. ' + nombre + (asistira ? ' (' + data.personas + (data.personas === 1 ? ' persona' : ' personas') + ')' : '') + (data.mensaje ? '\n' + data.mensaje : '');
      box.insertAdjacentHTML('beforeend', '<p class="rv in"><a class="ibtn ghost" target="_blank" rel="noopener" href="' + esc(waLink(wa, t)) + '">' + ic('whatsapp') + 'Avisar también por WhatsApp</a></p>');
    }
  } catch (e) {
    btn.disabled = false; btn.innerHTML = ic('mail') + 'Enviar confirmación';
    toast('No se pudo enviar. Revisa tu internet e inténtalo de nuevo.', 4500);
  }
}
function wireRsvp(view) {
  const form = $('.rsvp-form', view);
  if (form) {
    form.onsubmit = (e) => { e.preventDefault(); sendRsvp(form, view); };
    $$('input[name="asistira"]', form).forEach((r) => { r.onchange = () => { $('.rs-n', form).hidden = form.asistira.value === 'no'; }; });
  }
  const redo = $('[data-redo]', view);
  if (redo) redo.onclick = () => { if (DEMO) demoDone = null; else store.del(rsvpKey()); const box = redo.closest('.isec'); box.innerHTML = rsvpHtml(); $$('.rv', box).forEach((n) => n.classList.add('in')); wireRsvp(view); };
}

// ---------- Interaccion ----------
function wire(view, fotos) {
  const env = $('.env', view);
  if (env) {
    document.documentElement.classList.add('no-scroll');
    const openEnv = () => {
      if (env.classList.contains('opening')) return;
      env.classList.add('opening');
      startMusic(true);
      setTimeout(() => { env.classList.add('gone'); document.documentElement.classList.remove('no-scroll'); revealHero(view); }, reducedMotion() ? 50 : 1500);
      setTimeout(() => env.remove(), reducedMotion() ? 400 : 2300);
    };
    $('.env-box', env).onclick = openEnv;
    $('.env-box', env).focus({ preventScroll: true });
  } else revealHero(view);
  // Aparicion al bajar
  if ('IntersectionObserver' in window && !reducedMotion()) {
    view.querySelector('.inv').classList.add('rv-on');
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
    $$('.inv-main .rv, .inv-foot', view).forEach((n) => io.observe(n));
  }
  // Cuenta regresiva
  const d = eventDate();
  if (d) { tick(view, d); clearInterval(timer); timer = setInterval(() => tick(view, d), 1000); }
  const ics = $('[data-ics]', view); if (ics) ics.onclick = () => icsFile(d);
  $$('[data-copy]', view).forEach((b) => { b.onclick = async () => { toast((await copyText(b.dataset.copy)) ? 'Copiado' : 'No se pudo copiar'); }; });
  $$('[data-ph]', view).forEach((b) => { b.onclick = () => lightbox(fotos.map((f) => ({ src: imgUrl(f, 2000) })), +b.dataset.ph, { label: 'Fotos' }); });
  const share = $('[data-share]', view); if (share) share.onclick = () => shareLink({ title: I.nombres || 'Invitación', text: (I.titulo ? I.titulo + ' ' : '') + (I.nombres || ''), url: pageUrl('inv=' + encodeURIComponent(ID)) });
  const up = $('[data-upload]', view);
  if (up && DEMO) up.onclick = (e) => { e.preventDefault(); toast('En tu invitación, este botón abre el álbum para que tus invitados suban sus fotos y videos del evento.', 5200); };
  else if (up) getDoc('eventos/' + I.eventoFotos).then((ev) => { if (ev && ev.clave) up.href = '?subir=' + encodeURIComponent(I.eventoFotos) + '&k=' + encodeURIComponent(ev.clave); else up.closest('.isec').hidden = true; }).catch(() => {});
  wireMusic(view);
  wireRsvp(view);
  if (DEMO) wireDemo(view);
}
function revealHero(view) { $$('.inv-hero .rv', view).forEach((n, i) => setTimeout(() => n.classList.add('in'), 150 * i)); }

function tick(view, d) {
  let s = Math.floor((d.getTime() - Date.now()) / 1000);
  const box = $('.cd', view); if (!box) { clearInterval(timer); return; }
  if (s <= 0) {
    box.hidden = true;
    const m = $('.cd-msg', view); m.hidden = false;
    m.textContent = s > -86400 ? '¡Hoy es el gran día!' : 'Gracias por acompañarnos.';
    const k = box.previousElementSibling; if (k) k.hidden = true;
    clearInterval(timer); return;
  }
  const v = { d: Math.floor(s / 86400), h: Math.floor(s % 86400 / 3600), m: Math.floor(s % 3600 / 60), s: s % 60 };
  for (const k in v) { const n = box.querySelector('[data-cd="' + k + '"]'); if (n && n.textContent !== String(v[k])) n.textContent = v[k]; }
}

// ---------- Musica ----------
// Boton para pausar y, donde el navegador lo permite, volumen. En iPhone el volumen solo se cambia
// con los botones del telefono (Safari no deja cambiarlo desde la pagina), asi que ahi solo hay pausa.
const VOL_KEY = 'mn_vol', HINT_KEY = 'mn_mhint';
let volOk = null, fadeRaf = 0, resumeOnShow = false, musicBound = false;
function canVol() {
  if (volOk === null) { try { const a = new Audio(); a.volume = 0.5; volOk = Math.abs(a.volume - 0.5) < 0.01; } catch (e) { volOk = false; } }
  return volOk;
}
function savedVol() { const v = Number(store.get(VOL_KEY, 50)); return isFinite(v) ? Math.max(0, Math.min(100, v)) / 100 : 0.5; }
function musicSrc(u) {
  const id = /drive\.google\.com/.test(u) ? driveId(u) : null;
  return id ? 'https://drive.google.com/uc?export=download&id=' + id : u;
}
function musicDock() {
  if (!I.musica) return '';
  const v = savedVol();
  return '<div class="mdock" role="group" aria-label="Música">' +
    (canVol() ? '<span class="mvol" hidden><input type="range" min="0" max="100" step="5" value="' + Math.round(v * 100) + '" aria-label="Volumen de la música"></span>' +
      '<button type="button" class="mvol-b" aria-label="Volumen" aria-expanded="false">' + ic(v ? 'volume' : 'volumeOff') + '</button>' : '') +
    '<button type="button" class="music" aria-label="Reproducir música">' + ic('music') + '</button></div>';
}
function startMusic(fromOpen, fadeMs) {
  if (!I || !I.musica) return;
  if (!audio) { audio = new Audio(musicSrc(I.musica)); audio.loop = true; audio.preload = 'auto'; }
  if (!fromOpen && !audio.paused) { cancelAnimationFrame(fadeRaf); audio.pause(); resumeOnShow = false; musicState(false); return; }
  // Entra suave hasta el volumen elegido
  if (canVol()) { cancelAnimationFrame(fadeRaf); audio.volume = 0; }
  audio.play().then(() => { musicState(true); fadeTo(savedVol(), fadeMs || (fromOpen ? 2500 : 700)); hint(); }).catch(() => musicState(false));
}
function fadeTo(v, ms) {
  if (!canVol() || !audio) return;
  cancelAnimationFrame(fadeRaf);
  const a0 = audio.volume, t0 = performance.now();
  const step = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / ms)); audio.volume = a0 + (v - a0) * k; if (k < 1) fadeRaf = requestAnimationFrame(step); };
  fadeRaf = requestAnimationFrame(step);
}
function setVol(v) {
  store.set(VOL_KEY, Math.round(v * 100));
  cancelAnimationFrame(fadeRaf);
  if (audio) audio.volume = v;
  const b = document.querySelector('.mvol-b'); if (b) b.innerHTML = ic(v ? 'volume' : 'volumeOff');
}
function volPanel(on) {
  const box = document.querySelector('.mvol'), b = document.querySelector('.mvol-b');
  if (!box || !b || box.hidden === !on) return;
  box.hidden = !on; b.setAttribute('aria-expanded', on); box.parentNode.classList.toggle('open', on);
}
function wireMusic(view) {
  const mb = $('.music', view); if (mb) mb.onclick = () => startMusic(false);
  const vb = $('.mvol-b', view), r = $('.mvol input', view);
  if (vb && r) { vb.onclick = () => { volPanel(r.parentNode.hidden); if (!r.parentNode.hidden) r.focus(); }; r.oninput = () => setVol(+r.value / 100); }
  if (musicBound) return;
  musicBound = true;
  document.addEventListener('click', (e) => { if (!e.target.closest || !e.target.closest('.mdock')) volPanel(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') volPanel(false); });
  // Se pausa al salir de la pagina (por ejemplo al cambiar a WhatsApp) y sigue al regresar
  document.addEventListener('visibilitychange', () => {
    if (!audio) return;
    if (document.hidden) { if (!audio.paused) { cancelAnimationFrame(fadeRaf); audio.pause(); resumeOnShow = true; musicState(false); } }
    else if (resumeOnShow) { resumeOnShow = false; startMusic(true, 900); }
  });
}
function musicState(on) {
  const b = document.querySelector('.music'); if (!b) return;
  b.classList.toggle('on', on); b.setAttribute('aria-label', on ? 'Pausar música' : 'Reproducir música');
  b.innerHTML = ic(on ? 'pause' : 'music');
}
// Aviso de una sola vez junto al boton
function hint() {
  const d = document.querySelector('.mdock');
  if (!d || store.get(HINT_KEY, 0)) return;
  store.set(HINT_KEY, 1);
  const t = document.createElement('p'); t.className = 'mhint'; t.setAttribute('role', 'status');
  t.textContent = canVol() ? 'Aquí puedes pausar la música o bajarle el volumen.' : 'Toca aquí para pausar la música.';
  d.appendChild(t);
  setTimeout(() => t.classList.add('in'), 1800);
  setTimeout(() => { t.classList.remove('in'); setTimeout(() => t.remove(), 600); }, 8500);
}

// Confeti ligero al confirmar
function confetti() {
  const c = document.createElement('canvas'); c.className = 'confetti'; c.setAttribute('aria-hidden', 'true');
  document.body.appendChild(c);
  const x = c.getContext('2d'); const W = c.width = innerWidth, H = c.height = innerHeight;
  const cols = ['#d8b77e', '#f1d9a8', '#ffffff', '#e8a0a8', '#9fb89a'];
  const ps = Array.from({ length: 120 }, () => ({ x: W / 2 + (Math.random() - .5) * 120, y: H * .55, vx: (Math.random() - .5) * 11, vy: -Math.random() * 13 - 5, r: Math.random() * 6 + 3, c: cols[(Math.random() * cols.length) | 0], a: Math.random() * 6, va: (Math.random() - .5) * .3 }));
  let t = 0;
  (function f() {
    t++; x.clearRect(0, 0, W, H);
    ps.forEach((p) => { p.vy += .32; p.x += p.vx; p.y += p.vy; p.a += p.va; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); x.restore(); });
    if (t < 160) requestAnimationFrame(f); else c.remove();
  })();
}

MN.mods.invite = { open };
