// XV "Charra": traje de gamuza con botonadura, grecas bordadas y cinto piteado. Se toca la hebilla, el cinto se suelta y el traje se abre.
import { h1, kicker, fechaTres, fotoPortada, arte, paraQuien, nombresHtml, ilustra, ilustraLugar } from '../partes.js';
import { lugaresDe, llegar } from '../secciones.js';
import { tit } from '../estado.js';
const { esc, fmtTime } = window.MN.util;

// Metal y rosas que lleva cada color
const T = { negro: ['plata', 'rojo'], vino: ['oro', 'blanco'], blanco: ['oro', 'rojo'], rosa: ['plata', 'blanco'] };
const de = (c) => T[c] || T.negro;
const veces = (n, h) => Array.from({ length: n }, () => h).join('');
const sombrero = (c, cls) => '<span class="ch-somb ' + (cls || '') + '" aria-hidden="true">' + arte('charra-sombrero-' + c, 'ch-s') + arte('charra-rosas-' + de(c)[1], 'ch-r') + '</span>';
const marcos = '<span class="ch-gv izq" aria-hidden="true"></span><span class="ch-gv der" aria-hidden="true"></span>';

export default {
  id: 'charra', t: [1500, 2500], fuentes: ['MN Charra', 'Sancreek'],
  pre: (c) => ['charra-hebilla', 'charra-gamuza', 'charra-grecav-' + de(c)[0], 'charra-boton-' + de(c)[0], 'charra-cadena-' + de(c)[0], 'charra-sombrero-' + c],
  apertura({ I, G, color, sello }) {
    const m = de(color)[0], bot = arte('charra-boton-' + m, 'bo');
    return '<div class="ch-medio izq"><span class="ch-gv"></span><span class="ch-bots">' + veces(5, '<span>' + bot + '</span>') + '</span></div><div class="ch-medio der"><span class="ch-gv"></span><span class="ch-bots">' + veces(5, '<span>' + bot + arte('charra-cadena-' + m, 'ca') + '</span>') + '</span></div>' +
      '<span class="ch-cin izq"></span><span class="ch-cin der"></span><button type="button" class="env-box ch-heb" aria-label="Abrir la invitación">' + arte('charra-hebilla', '') + '<b>' + esc(sello) + '</b></button>' +
      '<div class="ch-para"><small>' + (G ? 'Con gusto invito a' : esc(I.titulo || 'Estás invitado')) + '</small>' + (G ? paraQuien(I, G, 4) : '<b data-fit>' + nombresHtml(I.nombres, 14) + '</b>') + '</div><p class="env-hint">Toca la hebilla</p>';
  },
  portada({ I, portada, color }) {
    const m = de(color)[0];
    return marcos + '<div class="ph-in">' + (portada ? '<div class="ch-foto rv"><span>' + fotoPortada(portada) + '</span>' + veces(4, arte('charra-boton-' + m, 'esq')) + '</div>' : '') + '<div class="ph-tx">' + kicker(I) + h1(I, 8) + fechaTres(I) + '</div></div>' + sombrero(color);
  },
  piezas: {
    lugares: ({ I }) => {
      const l = lugaresDe(I);
      return l.length ? tit('¿Dónde?') + '<div class="lugares n' + Math.min(3, l.length) + '">' + l.map((x) => '<article class="lugar rv"><div class="ch-cuero"><span class="lugar-il">' + ilustra(ilustraLugar(x)) + '</span><p class="lugar-t">' + esc(x.tipo || 'Lugar') + '</p>' + (x.nombre ? '<h3>' + esc(x.nombre) + '</h3>' : '') + (x.hora ? '<p class="lugar-h">' + esc(fmtTime(x.hora)) + '</p>' : '') +
        (x.direccion ? '<p class="lugar-d">' + esc(x.direccion) + '</p>' : '') + llegar(x) + '</div></article>').join('') + '</div>' : '';
    }
  },
  sep(k, n, X) {
    const m = de(X.color)[0];
    return k % 3 === 2 ? '<span class="ch-greca" aria-hidden="true"></span>' : '<span class="ch-par" aria-hidden="true">' + arte('charra-boton-' + m, 'bo', ' loading="lazy"') + arte('charra-cadena-' + m, 'ca', ' loading="lazy"') + arte('charra-boton-' + m, 'bo', ' loading="lazy"') + '</span>';
  },
  pie({ color }) { return marcos + sombrero(color, 'pie'); }
};
