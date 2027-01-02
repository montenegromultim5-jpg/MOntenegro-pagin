// Boda "Boho": dunas al atardecer, pampas que se abren como cortina, arcos y macrame.
import { h1, kicker, fechaTres, fotoPortada, arte, paraQuien, nombresHtml, ilustra, ilustraLugar } from '../partes.js';
import { lugaresDe, llegar } from '../secciones.js';
import { tit } from '../estado.js';
const { esc, fmtTime } = window.MN.util;

const paisaje = (c, cls) => '<span class="bh-cielo ' + (cls || '') + '" aria-hidden="true"><i class="bh-sol"></i>' + arte('boho-dunas-' + c, 'bh-d') + '</span>';
const pampas = '<span class="bh-pampas" aria-hidden="true">' + arte('boho-pampas', 'bh-p izq') + arte('boho-pampas', 'bh-p der') + '</span>';

export default {
  id: 'boho', t: [1500, 2500], fuentes: ['Fraunces'],
  pre: (c) => ['boho-pampas', 'boho-dunas-' + c],
  apertura({ I, G, color }) {
    return paisaje(color) + '<button type="button" class="env-box bh-arco" aria-label="Abrir la invitación"><span><em>' + (G ? 'Para' : esc(I.titulo || 'Estás invitado')) + '</em>' + (G ? paraQuien(I, G, 4) : '<b data-fit>' + nombresHtml(I.nombres, 12) + '</b>') + '</span></button>' + pampas + '<p class="env-hint">Toca para abrir</p>';
  },
  portada({ I, portada, color }) {
    return paisaje(color, portada ? 'cf' : '') + '<div class="ph-in">' + (portada ? '<div class="bh-foto rv"><span>' + fotoPortada(portada) + '</span></div>' : '') + '<div class="ph-tx">' + kicker(I) + h1(I, 12) + '</div>' + fechaTres(I) + '</div>' + pampas;
  },
  piezas: {
    lugares: ({ I }) => {
      const l = lugaresDe(I);
      return l.length ? tit('¿Dónde?') + '<div class="lugares n' + Math.min(3, l.length) + '">' + l.map((x) => '<article class="lugar rv"><div class="bh-nicho"><span class="lugar-il">' + ilustra(ilustraLugar(x)) + '</span><p class="lugar-t">' + esc(x.tipo || 'Lugar') + '</p>' + (x.nombre ? '<h3>' + esc(x.nombre) + '</h3>' : '') + (x.hora ? '<p class="lugar-h">' + esc(fmtTime(x.hora)) + '</p>' : '') + (x.direccion ? '<p class="lugar-d">' + esc(x.direccion) + '</p>' : '') + llegar(x) + '</div></article>').join('') + '</div>' : '';
    }
  },
  sep(k) { return k % 3 === 1 ? '<span class="bh-mac" aria-hidden="true"></span>' : k % 3 === 2 ? arte('boho-palma', 'sep bh-palma rv', ' loading="lazy"') : '<svg class="sep bh-rayos rv" viewBox="0 0 200 84" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M8 80h184M64 80a36 36 0 0 1 72 0M76 80a24 24 0 0 1 48 0M88 80a12 12 0 0 1 24 0"/><path d="M100 34V8M76.500 40 65 16M123.500 40 135 16M60 57 38 41M140 57l22-16M54 72l-27-7M146 72l27-7"/></svg>'; },
  pie({ color }) { return paisaje(color, 'pie') + pampas; }
};
