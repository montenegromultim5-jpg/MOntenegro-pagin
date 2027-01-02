// Pagina con todas las muestras (?inv=muestras, o &t=<evento>) y la barra que acompana a cada muestra.
import { E } from './estado.js';
import { MUESTRAS, GALERIA_ID } from './muestra.js';
import { DISENOS, EVENTOS, disenoDe, disenosDe, esDe, eventoPropio } from './catalogo.js';
const MN = window.MN;
const { $, $$, esc, waLink, reducedMotion } = MN.util;
const { getDoc } = MN.fs;
const ic = MN.ic;

function demoUrl(gid, c) { const d = disenoDe(E.DEMO.diseno); return '?inv=' + E.ID + (gid ? '&i=' + gid : '') + (c && c !== d.colores[0][0] ? '&p=' + c : ''); }
const masMuestras = () => '?inv=' + GALERIA_ID + '&t=' + eventoPropio(disenoDe(E.DEMO.diseno));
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
export function demoPie() {
  return '<p class="demo-links"><a href="' + esc(demoUrl(E.G ? '' : 'familia', E.color)) + '">' + (E.G ? 'Ver la invitación general (sin nombre de invitado)' : 'Ver cómo llega con el nombre de un invitado') + '</a><a href="' + masMuestras() + '">Ver más muestras</a></p>';
}
export function demoBar() {
  const d = disenoDe(E.DEMO.diseno), t = 'Hola, vi la invitación de muestra "' + d.nombre + '" (' + E.DEMO.wa + ') en su página y me gustaría una invitación digital para mi evento.';
  return '<div class="demo-bar" role="region" aria-label="Invitación de muestra"><a class="demo-back" href="' + masMuestras() + '" title="Ver más muestras" aria-label="Ver más muestras">' + ic('grid') + '<span>Muestras</span></a>' +
    '<span class="demo-dis" role="radiogroup" aria-label="Colores">' + d.colores.map((x) => '<button type="button" role="radio" aria-checked="' + (x[0] === E.color) + '" class="demo-d" style="background:linear-gradient(135deg,' + x[2] + ' 50%,' + x[3] + ' 50%)" data-dis="' + x[0] + '" aria-label="Color ' + esc(x[1]) + '" title="' + esc(x[1]) + '"></button>').join('') + '</span>' +
    waBtn('demo-go', t, 'Quiero la mía') + '</div>';
}
export function wireDemo(view, cambia) {
  $$('[data-dis]', view).forEach((b) => {
    b.onclick = () => {
      if (b.dataset.dis === E.color) return;
      history.replaceState(null, '', demoUrl(E.GID, b.dataset.dis));
      cambia(b.dataset.dis);
      const nb = $('[data-dis="' + E.color + '"]', view); if (nb) nb.focus({ preventScroll: true });
    };
  });
  waFix(view);
}

// ---------- Pagina de muestras ----------
const puntos = (d) => '<span class="gcard-c" aria-hidden="true">' + d.colores.map((c) => '<i style="background:linear-gradient(135deg,' + c[2] + ' 50%,' + c[3] + ' 50%)"></i>').join('') + '</span>';
function tarjeta(d, ajena) {
  const m = MUESTRAS.find((x) => x.id === d.m);
  return '<a class="gcard" href="?inv=' + d.m + '" aria-label="Ver el diseño ' + esc(d.nombre) + ' (muestra de ' + esc(m.tipo) + ')"><span class="gcard-art"><img alt="" loading="lazy" decoding="async" width="480" height="960" src="arte/mini-' + d.id + '.webp"></span>' +
    '<span class="gcard-t">' + esc(d.nombre) + '</span><span class="gcard-n">' + esc(d.nota) + (ajena ? '. Aquí lo ves con datos de ' + esc(m.wa) : '') + '</span>' + puntos(d) + '</a>';
}
const grupo = (titulo, l, ajena) => (l.length ? '<section class="gal-g">' + (titulo ? '<h2>' + esc(titulo) + '</h2>' : '') + '<div class="gal-grid">' + l.map((d) => tarjeta(d, ajena)).join('') + '</div></section>' : '');
const propios = (ev) => DISENOS.filter((d) => esDe(d, ev) === 0);

export function galeria(view, theme, ev) {
  E.I = null; E.G = null; E.D = null; clearInterval(E.timer);
  if (!EVENTOS.some((e) => e[0] === ev)) ev = '';
  document.title = 'Invitaciones digitales de muestra | Foto y Video Montenegro';
  theme('vitrina', '', '#efe9df');
  const t = 'Hola, vi las invitaciones digitales de muestra en su página y me gustaría una para mi evento.';
  view.innerHTML = '<div class="inv gal"><header class="gal-head"><h1>Elige tu invitación</h1>' +
    '<p class="gal-sub">' + DISENOS.length + ' diseños, cada uno con su forma de abrirse, su música y un carrusel para tus fotos. Toca uno para verlo completo. Los nombres y datos son de ejemplo.</p></header>' +
    '<nav class="gal-ev" aria-label="Tipo de evento"><div class="gal-chips">' + [['', 'Todas']].concat(EVENTOS).map((e) => '<button type="button" data-ev="' + e[0] + '">' + esc(e[1]) + '</button>').join('') + '</div></nav>' +
    '<main class="gal-main"></main>' +
    '<footer class="inv-foot gal-foot"><p class="gal-cta">¿Te gustó alguna? Hacemos la tuya con tus nombres, fotos, música y colores.</p>' + waBtn('ibtn solid', t, 'Quiero la mía') +
    '<p>Invitación digital por <a href="./?sitio=1">Foto y Video Montenegro</a></p></footer></div>';
  const fila = $('.gal-chips', view);
  const alCentro = (b, suave) => fila.scrollTo({ left: b.offsetLeft - (fila.clientWidth - b.offsetWidth) / 2, behavior: suave && !reducedMotion() ? 'smooth' : 'auto' });
  const pinta = () => {
    $$('[data-ev]', view).forEach((b) => b.setAttribute('aria-pressed', b.dataset.ev === ev));
    $('.gal-main', view).innerHTML = ev ? grupo('', propios(ev)) + grupo('También quedan muy bien', disenosDe(ev).filter((d) => esDe(d, ev) > 0), true) : EVENTOS.map((e) => grupo(e[1], propios(e[0]))).join('');
  };
  pinta();
  if (ev) alCentro($('[data-ev="' + ev + '"]', view));
  $$('[data-ev]', view).forEach((b) => {
    b.onclick = () => {
      if (b.dataset.ev === ev) return;
      ev = b.dataset.ev; history.replaceState(null, '', '?inv=' + GALERIA_ID + (ev ? '&t=' + ev : '')); pinta(); alCentro(b, true);
      const y = $('.gal-main', view).offsetTop - $('.gal-ev', view).offsetHeight; if (window.scrollY > y) window.scrollTo(0, y);
    };
  });
  waFix(view);
}
