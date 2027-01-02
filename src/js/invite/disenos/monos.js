// XV "Monos": paquete amarrado con listones de saten. Se jala el mono, los listones se sueltan y el papel se abre.
import { h1, kicker, fechaTres, fotoPortada, arte, paraQuien, nombresHtml, ilustra, ilustraLugar } from '../partes.js';
import { lugaresDe, llegar } from '../secciones.js';
import { tit } from '../estado.js';
const { esc, fmtTime } = window.MN.util;

const encaje = (cls) => '<span class="mo-enc ' + (cls || '') + '" aria-hidden="true"></span>';
const mono = (c, cls) => arte('monos-mono-' + c, 'mo-mono ' + (cls || ''), cls === 'chico' ? ' loading="lazy"' : '');

export default {
  id: 'monos', t: [1700, 2700], fuentes: ['MN Liston'],
  pre: (c) => ['monos-lazo-' + c, 'monos-nudo-' + c, 'monos-cola-' + c, 'monos-mono-' + c, 'monos-marco', 'monos-encaje'],
  apertura({ I, G, color }) {
    const p = (q, cls) => '<span class="mo-p ' + cls + '">' + arte('monos-' + q + '-' + color, '') + '</span>';
    return '<span class="mo-hoja izq"></span><span class="mo-hoja der"></span><span class="mo-li v a"></span><span class="mo-li v b"></span><span class="mo-li h a"></span><span class="mo-li h b"></span>' +
      '<button type="button" class="env-box mo-nudo" aria-label="Abrir la invitación"><span class="mo-arma">' + p('cola', 'cola der') + p('cola', 'cola izq') + p('lazo', 'lazo izq') + p('lazo', 'lazo der') + p('nudo', 'nudo') + '</span></button>' +
      '<div class="mo-eti"><i></i><small>' + (G ? 'Para' : esc(I.titulo || 'Estás invitado')) + '</small>' + (G ? paraQuien(I, G, 4) : '<b data-fit>' + nombresHtml(I.nombres, 12) + '</b>') + '</div><p class="env-hint">Jala el listón</p>';
  },
  portada({ I, portada, color }) {
    return encaje('arriba') + '<div class="ph-in"><div class="mo-ovalo">' + arte('monos-marco', 'mo-marco') + (portada ? '<span class="mo-foto">' + fotoPortada(portada) + '</span>' : '<div class="ph-tx">' + kicker(I) + h1(I, 11) + fechaTres(I) + '</div>') + mono(color, 'grande') + '</div>' + (portada ? '<div class="ph-tx">' + kicker(I) + h1(I, 12) + fechaTres(I) + '</div>' : '') + '</div>' + encaje('abajo');
  },
  piezas: {
    lugares: ({ I, color }) => {
      const l = lugaresDe(I);
      return l.length ? tit('¿Dónde?') + '<div class="lugares n' + Math.min(3, l.length) + '">' + l.map((x) => '<article class="lugar rv"><div class="mo-carta">' + mono(color, 'chico') + '<span class="lugar-il">' + ilustra(ilustraLugar(x)) + '</span><p class="lugar-t">' + esc(x.tipo || 'Lugar') + '</p>' + (x.nombre ? '<h3>' + esc(x.nombre) + '</h3>' : '') + (x.hora ? '<p class="lugar-h">' + esc(fmtTime(x.hora)) + '</p>' : '') +
        (x.direccion ? '<p class="lugar-d">' + esc(x.direccion) + '</p>' : '') + llegar(x) + encaje() + '</div></article>').join('') + '</div>' : '';
    }
  },
  // Las secciones se alternan: lisa y con cuadros vichy rematada en encaje; entre las lisas va un hilo de perlas
  sep(k) { return k % 2 ? encaje('alto') + encaje('bajo') : (k % 4 === 0 ? '<span class="mo-hilo" aria-hidden="true"></span>' : ''); },
  pie({ color }) { return encaje('alto') + mono(color, 'pie'); }
};
