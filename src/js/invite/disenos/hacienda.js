// Boda "Hacienda": porton de madera que se abre hacia un patio con arcos, fuente y bugambilias.
import { h1, kicker, fechaTres, fotoPortada, arte, paraQuien, nombresHtml } from '../partes.js';
import { lugaresDe, llegar } from '../secciones.js';
import { tit } from '../estado.js';
const { esc, fmtTime } = window.MN.util;

export default {
  id: 'hacienda', t: [1500, 2500], fuentes: ['MN Reja', 'MN Placa'],
  pre: (c) => { const v = innerWidth / innerHeight; return ['hacienda-hoja', 'hacienda-muro-' + c + (v <= 0.57 ? '-v' : '-h'), 'hacienda-patio-' + c + (v <= 0.6 ? '-v' : '-h')]; },
  apertura({ I, G }) {
    return '<span class="hc-muro"><span class="hc-vano"><i class="hc-hoja izq"></i><i class="hc-hoja der"></i></span><i class="hc-pared"></i>' +
      '<button type="button" class="env-box hc-letrero" aria-label="Abrir la invitación"><span><em>' + (G ? 'Para' : esc(I.titulo || 'Estás invitado')) + '</em>' + (G ? paraQuien(I, G, 3) : '<b data-fit>' + nombresHtml(I.nombres, 12) + '</b>') + '</span></button></span><p class="env-hint">Toca para abrir el portón</p>';
  },
  portada({ I, portada, color }) {
    return '<span class="hc-patio" aria-hidden="true"></span><div class="ph-in">' + (portada ? '<div class="hc-marco rv"><span>' + fotoPortada(portada) + '</span>' + arte('hacienda-marco', 'hc-m') + arte('hacienda-bugambilia-' + color, 'hc-b') + '</div>' : '') +
      '<div class="ph-tx">' + kicker(I) + h1(I, 11) + fechaTres(I) + '</div></div>';
  },
  piezas: {
    lugares: ({ I }) => {
      const l = lugaresDe(I);
      return l.length ? tit('¿Dónde?') + '<div class="lugares n' + Math.min(3, l.length) + '">' + l.map((x) => '<article class="lugar rv"><div class="hc-placa"><i></i><i></i><i></i><i></i><p class="lugar-t">' + esc(x.tipo || 'Lugar') + '</p>' + (x.nombre ? '<h3>' + esc(x.nombre) + '</h3>' : '') + (x.hora ? '<p class="lugar-h">' + esc(fmtTime(x.hora)) + '</p>' : '') + '</div>' +
        (x.direccion ? '<p class="lugar-d">' + esc(x.direccion) + '</p>' : '') + llegar(x) + '</article>').join('') + '</div>' : '';
    }
  },
  sep(k, n, { color }) { return k % 3 === 2 ? arte('hacienda-bugambilia-' + color, 'hc-gu ' + (k % 2 ? 'der' : ''), ' loading="lazy"') : arte('hacienda-reja', 'sep hc-reja rv', ' loading="lazy"'); },
  pie() { return '<span class="hc-patio pie" aria-hidden="true"></span>'; }
};
