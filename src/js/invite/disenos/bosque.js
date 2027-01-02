// XV "Bosque": bosque encantado. Se toca el farol, todo se llena de luz y los arboles se hacen a un lado.
import { h1, kicker, fechaTres, fotoPortada, arte, paraQuien, nombresHtml, ilustra, ilustraLugar } from '../partes.js';
import { lugaresDe, llegar } from '../secciones.js';
import { anima, azar } from '../lienzo.js';
import { tit } from '../estado.js';
const { $$, esc, fmtTime } = window.MN.util;

const LUZ = { esmeralda: ['255,240,168', '125,255,208'], lila: ['255,222,246', '233,162,255'], azul: ['240,250,255', '138,216,255'] };
const arboles = (c, cls) => '<span class="bq-arb ' + (cls || '') + '" aria-hidden="true">' + arte('bosque-arbol-' + c, 'bq-a izq') + arte('bosque-arbol-' + c, 'bq-a der') + '</span>';
const luces = (n, cls) => '<canvas class="bq-luz ' + (cls || '') + '" data-n="' + n + '" aria-hidden="true"></canvas>';
const hongos = (c) => arte('bosque-hongos-' + c, 'bq-hon');

// Luciernagas: cada una vaga a su paso y prende y apaga
function luciernagas(view, X) {
  const col = LUZ[X.color] || LUZ.esmeralda;
  $$('.bq-luz', view).forEach((cv, k) => {
    const r = azar(91 + k * 37), L = Array.from({ length: +cv.dataset.n }, () => ({ x: r(), y: r(), f: r() * 6.28, v: 0.3 + r() * 0.7, a: 0.02 + r() * 0.07, s: 1.1 + r() * 2.5, c: col[r() > 0.35 ? 0 : 1] }));
    anima(cv, (c, w, h, t) => {
      c.globalCompositeOperation = 'lighter';
      L.forEach((p) => {
        const x = (p.x + Math.sin(t * p.v * 0.5 + p.f) * p.a * 1.6) * w, y = (p.y + Math.cos(t * p.v * 0.42 + p.f * 1.7) * p.a) * h, b = 0.16 + 0.84 * Math.pow(0.5 + 0.5 * Math.sin(t * (0.7 + p.v) + p.f * 3), 3), R = p.s * 9, g = c.createRadialGradient(x, y, 0, x, y, R);
        g.addColorStop(0, 'rgba(255,255,255,' + b + ')'); g.addColorStop(0.1, 'rgba(' + p.c + ',' + b * 0.85 + ')'); g.addColorStop(0.34, 'rgba(' + p.c + ',' + b * 0.2 + ')'); g.addColorStop(1, 'rgba(' + p.c + ',0)');
        c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2);
      });
    }, null, 1.5);
  });
}

export default {
  id: 'bosque', t: [1500, 2500], fuentes: ['MN Hechizo', 'Alegreya Sans'],
  pre: (c) => ['bosque-fondo-' + c, 'bosque-arbol-' + c, 'bosque-farol-' + c],
  apertura({ I, G, color }) {
    return '<span class="bq-fondo"></span>' + hongos(color) + arboles(color) + luces(20) + '<i class="bq-halo"></i><button type="button" class="env-box bq-farol" aria-label="Abrir la invitación">' + arte('bosque-farol-' + color, '') + '</button>' +
      '<p class="bq-para"><small>' + (G ? 'Este camino es para' : esc(I.titulo || 'Estás invitado')) + '</small>' + (G ? paraQuien(I, G, 5) : '<b data-fit>' + nombresHtml(I.nombres, 12) + '</b>') + '</p><p class="env-hint">Toca el farol</p>';
  },
  portada({ I, portada, color }) {
    return '<span class="bq-fondo"></span>' + luces(16, 'fija') + '<div class="ph-in">' + (portada ? '<div class="bq-foto rv"><span>' + fotoPortada(portada) + '</span></div>' : '') + '<div class="ph-tx">' + kicker(I) + h1(I, 12) + fechaTres(I) + '</div></div>' + hongos(color) + arboles(color, 'por');
  },
  listo: luciernagas,
  piezas: {
    lugares: ({ I, color }) => {
      const l = lugaresDe(I);
      return l.length ? tit('¿Dónde?') + '<div class="lugares n' + Math.min(3, l.length) + '">' + l.map((x) => '<article class="lugar rv"><div class="bq-claro"><span class="bq-fondo"></span>' + arboles(color, 'mini') + '<div><span class="lugar-il">' + ilustra(ilustraLugar(x)) + '</span><p class="lugar-t">' + esc(x.tipo || 'Lugar') + '</p>' +
        (x.nombre ? '<h3>' + esc(x.nombre) + '</h3>' : '') + (x.hora ? '<p class="lugar-h">' + esc(fmtTime(x.hora)) + '</p>' : '') + (x.direccion ? '<p class="lugar-d">' + esc(x.direccion) + '</p>' : '') + llegar(x) + '</div></div></article>').join('') + '</div>' : '';
    }
  },
  sep(k, n, X) { return k % 2 ? arte('bosque-guia-' + X.color, 'bq-guia', ' loading="lazy"') : ''; },
  pie({ color }) { return '<span class="bq-fondo"></span>' + hongos(color) + arboles(color, 'por'); }
};
