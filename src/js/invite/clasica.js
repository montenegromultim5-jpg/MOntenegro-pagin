// Disenos clasicos (champana, noche, jardin, rosa, lavanda y cielo). Se quedan como estaban para que
// las invitaciones que ya se compartieron no cambien.
import { E } from './estado.js';
import { cap, safeUrl, lineas, fechaDeInv, iniciales } from './partes.js';
import { gcalLink, mapLink } from './comun.js';
import { rsvpHtml } from './rsvp.js';
import { ornamento } from './adorno.js';
const MN = window.MN;
const { $, $$, esc, fmtDate, fmtTime, debounce } = MN.util;
const { imgUrl } = MN.media;
const { setBg } = MN.ui;
const ic = MN.ic;

export const CLASICOS = { champana: '#f7f1e8', noche: '#0e1320', jardin: '#f3f4ee', rosa: '#fbf1ef', lavanda: '#f6f3f9', cielo: '#f2f6f9' };
const ADORNOS = ['hojas', 'flores', 'estrellas', 'perlas'];
function adorno() { return ADORNOS.indexOf(E.I.adorno) !== -1 ? E.I.adorno : 'hojas'; }
function sec(inner, cls) { return '<section class="isec s-' + cls + '"' + (cls === 'rsvp' ? ' data-rs' : '') + '>' + inner + '</section>'; }

export function sobreClasico() {
  const { I, G } = E;
  return '<div class="env" role="dialog" aria-label="Abrir invitación"><div class="env-in">' +
    (G ? '<p class="env-to">Para: <b>' + esc(G.nombre) + '</b></p>' : '<p class="env-to">' + esc(I.titulo || 'Estás invitado') + '</p>') +
    '<button type="button" class="env-box" aria-label="Abrir la invitación"><span class="env-back"></span><span class="env-card"><span class="script">' + esc(I.nombres || '') + '</span></span><span class="env-front"></span><span class="env-flap"></span><span class="env-seal"><span>' + esc(I.sello || iniciales(I.nombres)) + '</span></span></button>' +
    '<p class="env-hint">Toca el sobre para abrir</p></div></div>';
}

export function cuerpoClasico(carrusel) {
  const { I, G } = E, d = fechaDeInv(I);
  // Una pareja habla en plural (nuestros padrinos); una sola persona en singular (mis padrinos)
  const plural = /&|\+|\sy\s/i.test(I.nombres || '');
  let h = '<header class="inv-hero"><div class="inv-hero-img"></div><div class="inv-hero-shade"></div>' + (!I.sinPortada && (I.portada || (I.fotos || []).filter(Boolean).length) ? '' : '<svg class="inv-orn rv" data-adorno="' + adorno() + '" aria-hidden="true" focusable="false"></svg>') + '<div class="inv-hero-in">' +
    (I.titulo ? '<p class="inv-kicker rv">' + esc(I.titulo) + '</p>' : '') +
    '<h1 class="script rv">' + namesHtml(I.nombres) + '</h1>' +
    (d ? '<p class="inv-date rv">' + esc(cap(fmtDate(d, true))) + (I.hora ? '<br><span>' + esc(fmtTime(I.hora)) + '</span>' : '') + '</p>' : '') +
    '<span class="inv-scroll" aria-hidden="true">' + ic('arrowDown') + '</span></div></header><main class="inv-main">';
  if (I.frase) h += sec('<p class="inv-quote rv">' + esc(I.frase).replace(/\n/g, '<br>') + '</p>', 'quote');
  if (G) h += sec('<p class="inv-k rv">Esta invitación es para</p><h2 class="script rv">' + esc(G.nombre) + '</h2>' +
    (G.pases ? '<p class="inv-pases rv">Hemos reservado <b>' + (+G.pases) + (+G.pases === 1 ? ' lugar' : ' lugares') + '</b> en su honor' + (G.mesa ? ' &middot; Mesa ' + esc(G.mesa) : '') + '</p>' : ''), 'guest');
  if (d) h += sec('<p class="inv-k rv">Faltan</p><div class="cd rv" aria-live="off"><div><b data-cd="d">0</b><span>días</span></div><div><b data-cd="h">0</b><span>horas</span></div><div><b data-cd="m">0</b><span>min</span></div><div><b data-cd="s">0</b><span>seg</span></div></div><p class="cd-msg rv" hidden></p>' +
    '<div class="inv-btns rv"><a class="ibtn" target="_blank" rel="noopener" href="' + esc(gcalLink(d)) + '">' + ic('calendar') + 'Agregar a Google Calendar</a><button type="button" class="ibtn ghost" data-ics>' + ic('download') + 'Calendario del teléfono</button></div>', 'countdown');
  const padres = lineas(I.padres), padrinos = lineas(I.padrinos);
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
  // Si se eligio un carrusel se usa; si no, la cuadricula de siempre
  if (nf) h += sec('<h2 class="script rv">' + esc(I.fotosTitulo || (plural ? 'Nuestra historia' : 'Galería')) + '</h2>' + (carrusel || '<div class="inv-gal' + (nf % 2 ? ' m-span' : '') + (nf % 3 === 2 ? ' d-span2' : nf % 3 === 1 ? ' d-span3' : '') + '">' + fotos.slice(0, 12).map((f, i) => '<button type="button" class="rv" data-ph="' + i + '" aria-label="Ver foto ' + (i + 1) + '"><img loading="lazy" alt="" src="' + esc(imgUrl(f, 700)) + '"></button>').join('') + '</div>') + '<p class="inv-credit rv">Fotografía: Foto y Video Montenegro</p>', 'gallery');
  const rg = I.regalos || {};
  const enl = (rg.enlaces || []).filter((x) => x && safeUrl(x.url));
  const banco = rg.banco || {};
  if (rg.texto || enl.length || banco.clabe || banco.cuenta) h += sec('<span class="place-ic rv">' + ic('gift') + '</span><h2 class="script rv">Mesa de regalos</h2>' + (rg.texto ? '<p class="rv">' + esc(rg.texto) + '</p>' : '') +
    (enl.length ? '<div class="inv-btns rv">' + enl.map((x) => '<a class="ibtn" target="_blank" rel="noopener" href="' + esc(safeUrl(x.url)) + '">' + esc(x.nombre || 'Ver mesa de regalos') + '</a>').join('') + '</div>' : '') +
    bancoHtml(banco), 'gifts');
  if (I.eventoFotos) h += sec('<span class="place-ic rv">' + ic('camera') + '</span><h2 class="script rv">Comparte tus fotos</h2><p class="rv">El día del evento sube aquí las fotos y videos que tomes. Todos los veremos en un mismo álbum.</p><div class="inv-btns rv"><a class="ibtn" data-upload href="#">' + ic('upload') + 'Subir mis fotos</a></div>' + (I.hashtag ? '<p class="inv-tag rv">' + esc(I.hashtag) + '</p>' : ''), 'photos');
  else if (I.hashtag) h += sec('<p class="inv-k rv">Comparte en redes con</p><p class="inv-tag rv">' + esc(I.hashtag) + '</p>', 'tag');
  if (I.rsvp && I.rsvp.activo) h += sec(rsvpHtml(), 'rsvp');
  return h + '</main>';
}
export function bancoHtml(banco) {
  if (!banco.clabe && !banco.cuenta) return '';
  return '<div class="bank rv">' + (banco.titular ? '<p><span>Titular</span><b>' + esc(banco.titular) + '</b></p>' : '') + (banco.banco ? '<p><span>Banco</span><b>' + esc(banco.banco) + '</b></p>' : '') +
    (banco.clabe ? '<p><span>CLABE</span><b>' + esc(banco.clabe) + '</b><button type="button" class="ibtn ghost sm" data-copy="' + esc(banco.clabe) + '">' + ic('copy') + 'Copiar</button></p>' : '') +
    (banco.cuenta ? '<p><span>Cuenta o tarjeta</span><b>' + esc(banco.cuenta) + '</b><button type="button" class="ibtn ghost sm" data-copy="' + esc(banco.cuenta) + '">' + ic('copy') + 'Copiar</button></p>' : '') + '</div>';
}
export function portadaClasica(view, fotos) {
  const portada = E.I.sinPortada ? '' : E.I.portada || fotos[0] || '';
  setBg($('.inv-hero-img', view), portada ? imgUrl(portada, 2000) : '');
  if (portada) return;
  $('.inv-hero', view).classList.add('no-img');
  setTimeout(() => ornWatch(view), 0);
}
function placeIcon(l) {
  if (/recep|fiesta|sal.n|banquete|comida|cena|celebra|brindis|convivio/i.test(l.tipo || '')) return 'glass';
  if (/gradua|auditorio|escuela|universidad|colegio/i.test((l.tipo || '') + ' ' + (l.nombre || ''))) return 'grad';
  return 'church';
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
