// Pagina con todas las muestras (?inv=muestras) y la barra que acompana a cada muestra.
import { E } from './estado.js';
import { MUESTRAS, GALERIA_ID } from './muestra.js';
import { disenoDe } from './catalogo.js';
const MN = window.MN;
const { $, $$, esc, waLink } = MN.util;
const { getDoc } = MN.fs;
const ic = MN.ic;

function demoUrl(gid, c) { const d = disenoDe(E.DEMO.diseno); return '?inv=' + E.ID + (gid ? '&i=' + gid : '') + (c && c !== d.colores[0][0] ? '&p=' + c : ''); }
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
  return '<p class="demo-links"><a href="' + esc(demoUrl(E.G ? '' : 'familia', E.color)) + '">' + (E.G ? 'Ver la invitación general (sin nombre de invitado)' : 'Ver cómo llega con el nombre de un invitado') + '</a><a href="?inv=' + GALERIA_ID + '">Ver más muestras</a></p>';
}
export function demoBar() {
  const t = 'Hola, vi la invitación de muestra de ' + E.DEMO.wa + ' en su página y me gustaría una invitación digital para mi evento.', d = disenoDe(E.DEMO.diseno);
  return '<div class="demo-bar" role="region" aria-label="Invitación de muestra"><a class="demo-back" href="?inv=' + GALERIA_ID + '" title="Ver todas las muestras" aria-label="Ver todas las muestras">' + ic('grid') + '<span>Muestras</span></a>' +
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
export function galeria(view, theme) {
  E.I = null; E.G = null; E.D = null; clearInterval(E.timer);
  document.title = 'Invitaciones digitales de muestra | Foto y Video Montenegro';
  theme('vitrina', '', '#efe9df');
  const t = 'Hola, vi las invitaciones digitales de muestra en su página y me gustaría una para mi evento.';
  view.innerHTML = '<div class="inv gal"><header class="gal-head"><h1>Elige tu evento</h1>' +
    '<p class="gal-sub">Cada invitación tiene su propio diseño, su música y un carrusel para tus fotos. Toca una para abrirla. Los nombres y datos son de ejemplo.</p></header>' +
    '<main class="gal-grid">' + MUESTRAS.map((m) => { const d = disenoDe(m.diseno); return '<a class="gcard" href="?inv=' + m.id + '" aria-label="Ver la muestra de ' + esc(m.tipo) + '"><span class="gcard-art"><img alt="" loading="lazy" decoding="async" width="480" height="960" src="arte/mini-' + m.diseno + '.webp"></span>' +
      '<span class="gcard-t">' + esc(m.tipo) + '</span><span class="gcard-n">' + esc(d.nota) + '</span><span class="gcard-c" aria-hidden="true">' + d.colores.map((c) => '<i style="background:linear-gradient(135deg,' + c[2] + ' 50%,' + c[3] + ' 50%)"></i>').join('') + '</span></a>'; }).join('') + '</main>' +
    '<footer class="inv-foot gal-foot"><p class="gal-cta">¿Te gustó alguna? Hacemos la tuya con tus nombres, fotos, música y colores.</p>' + waBtn('ibtn solid', t, 'Quiero la mía') +
    '<p>Invitación digital por <a href="./?sitio=1">Foto y Video Montenegro</a></p></footer></div>';
  waFix(view);
}
