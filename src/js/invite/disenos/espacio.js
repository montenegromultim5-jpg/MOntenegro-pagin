// Cumpleanos infantil "Mision espacial": un cohete parado sobre la Tierra. Al tocarlo cuenta 3, 2, 1 y despega hasta la portada, donde flota un astronauta con la foto del festejado en el casco.
import { h1, fechaPartes, fotoPortada, arte, paraQuien, nombresHtml, cap, selloDe } from '../partes.js';
import { lugaresDe, actos, llegar } from '../secciones.js';
import { tit } from '../estado.js';
const { esc, fmtTime } = window.MN.util;

const numero = (I) => (/\b(\d{1,3})\b/.exec(I.titulo || '') || [])[1] || '';
// "¡Cumplo 6 anos!": el numero va grande, dentro de su planeta
function titulo(I) {
  const n = numero(I), t = esc(I.titulo || '');
  return t ? '<p class="ph-k rv">' + (n ? t.replace(new RegExp('\\b' + n + '\\b'), '<b class="ep-n"><i></i>' + n + '</b>') : t) + '</p>' : '';
}
const cohete = (c, cls, extra) => '<span class="ep-coh ' + (cls || '') + '" aria-hidden="true">' + arte('espacio-flama', 'fl', extra) + arte('espacio-cohete-' + c, 'co', extra) + '</span>';
const nube = (cls, extra) => arte('espacio-nube', 'ep-nu ' + cls, extra);
const astro = (c, foto, cls) => '<div class="ep-astro ' + (cls || '') + '"><span class="ep-visor">' + (foto ? fotoPortada(foto) : '') + '</span>' + arte('espacio-astronauta-' + c, '') + arte('espacio-visor', 'vi' + (foto ? ' suave' : '')) + '</div>';
const PLANETA = ['mundo', 'crater', 'anillo', 'crater'];

export default {
  id: 'espacio', t: [1900, 2700], fuentes: ['Bagel Fat One', 'Fredoka'],
  titulos: { Itinerario: 'Plan de vuelo', Momentos: 'Fotos de la tripulación', 'Código de vestimenta': 'Traje para la misión' },
  pre: (c) => ['espacio-mundo', 'espacio-cohete-' + c, 'espacio-flama', 'espacio-nube', 'espacio-astronauta-' + c, 'espacio-visor'],
  apertura({ I, G, color }) {
    return '<span class="ep-cielo" aria-hidden="true"></span><span class="ep-est" aria-hidden="true"></span><span class="ep-est dos" aria-hidden="true"></span>' +
      '<p class="ep-para"><small>' + (G ? 'Te toca subir al cohete' : esc(I.titulo || 'Estás invitado')) + '</small>' + (G ? paraQuien(I, G, 3) : '<b data-fit>' + nombresHtml(I.nombres, 9) + '</b>') + '</p>' +
      '<span class="ep-tierra" aria-hidden="true">' + arte('espacio-mundo', '') + '</span><button type="button" class="env-box ep-lanza" aria-label="Abrir la invitación">' + cohete(color) + '</button>' +
      '<span class="ep-humo" aria-hidden="true">' + nube('h1') + nube('h2') + nube('h3') + nube('h4') + '</span><span class="ep-cta" aria-hidden="true"><b>3</b><b>2</b><b>1</b></span><p class="env-hint">Toca el cohete</p>';
  },
  portada({ I, color, portada }) {
    const f = fechaPartes(I);
    return '<span class="ep-est" aria-hidden="true"></span><span class="ep-est dos" aria-hidden="true"></span>' + (color === 'dia' ? nube('n1') + nube('n2') + nube('n3') : '') + arte('espacio-anillo', 'ep-p p1') + arte('espacio-crater', 'ep-p p2') + arte('espacio-luna', 'ep-luna') +
      '<div class="ph-in"><div class="ph-tx">' + titulo(I) + h1(I, 9) + '</div>' + astro(color, portada) +
      (f ? '<p class="ep-cuando rv"><span>' + cap(f.semana) + '</span><b>' + f.dia + '</b><span>' + cap(f.mes) + '</span>' + (f.hora ? '<em>' + esc(f.hora) + '</em>' : '') + '</p>' : '') + '</div>';
  },
  piezas: {
    lugares: ({ I }) => {
      const l = lugaresDe(I);
      return l.length ? tit('¿Dónde?') + '<div class="lugares n' + Math.min(3, l.length) + '">' + l.map((x, k) => '<article class="lugar rv"><div class="ep-base">' + arte('espacio-' + PLANETA[k % 4], 'pl', ' loading="lazy"') + '<p class="lugar-t">' + esc(x.tipo || 'Lugar') + '</p>' + (x.nombre ? '<h3>' + esc(x.nombre) + '</h3>' : '') + (x.hora ? '<p class="lugar-h">' + esc(fmtTime(x.hora)) + '</p>' : '') +
        (x.direccion ? '<p class="lugar-d">' + esc(x.direccion) + '</p>' : '') + llegar(x) + '</div></article>').join('') + '</div>' : '';
    },
    itinerario: ({ I, color }) => {
      const l = actos(I);
      return l.length ? tit('Itinerario') + '<ol class="ep-vuelo">' + l.map((x, k) => '<li class="rv">' + arte('espacio-' + PLANETA[k % 4], 'pl', ' loading="lazy"') + '<div><b>' + esc(fmtTime(x.hora)) + '</b><span>' + esc(x.texto) + '</span></div></li>').join('') + '</ol>' + cohete(color, 'llega', ' loading="lazy"') : '';
    }
  },
  sep(k, n, { color }) { return k % 3 === 1 ? arte('espacio-' + ['anillo', 'crater', 'mundo'][((k - 1) / 3) % 3], 'ep-sep ' + (k % 2 ? 'de' : 'iz'), ' loading="lazy"') : color === 'dia' && k % 3 === 2 ? nube('ep-sep ' + (k % 2 ? 'de' : 'iz'), ' loading="lazy"') : ''; },
  pie({ I, color }) { return arte('espacio-luna', 'ep-luna', ' loading="lazy"') + '<span class="ep-alu" aria-hidden="true"><span class="ep-ban">' + arte('espacio-bandera-' + color, '', ' loading="lazy"') + '<b>' + esc(selloDe(I)) + '</b></span>' + cohete(color, 'posa', ' loading="lazy"') + '</span>'; }
};
