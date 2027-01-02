// XV "Neon": un letrero de tubos apagado sobre ladrillo. Se sube la palanca, parpadea y prende toda la pared.
import { h1, kicker, fechaTres, fotoPortada, arte, paraQuien, ilustra, ilustraLugar } from '../partes.js';
import { lugaresDe, actos, llegar } from '../secciones.js';
import { anima, azar } from '../lienzo.js';
import { tit } from '../estado.js';
const { $$, esc, fmtTime } = window.MN.util;

// Figuras de tubo: cada trazo lleva su color (a, b o c)
const FIG = {
  rayo: ['c', 'M58 6 22 58h24L36 98 78 40H52Z'],
  corazon: ['a', 'M50 88C18 62 8 46 8 31 8 17 19 8 30 8c9 0 16 5 20 13C54 13 61 8 70 8c11 0 22 9 22 23 0 15-10 31-42 57Z'],
  estrella: ['b', 'M50 6l12 30 32 2-25 21 8 32-27-18-27 18 8-32L6 38l32-2Z'],
  nota: ['c', 'M34 76V20l44-10v56M34 76a13 10 0 1 1-26 0 13 10 0 0 1 26 0ZM78 66a13 10 0 1 1-26 0 13 10 0 0 1 26 0Z'],
  copa: ['b', 'M12 12h76L50 52ZM50 52v38M30 90h40M64 12 76-4'],
  flecha: ['a', 'M50 6v74M24 56l26 28 26-28'],
  labios: ['a', 'M6 42C20 26 34 18 42 18c4 0 6 3 8 5 2-2 4-5 8-5 8 0 22 8 36 24-12 22-28 32-44 32S18 64 6 42ZM6 42c16 0 28-2 36-2 4 0 6 2 8 2s4-2 8-2c8 0 20 2 36 2']
};
const capas = (d) => '<path class="ap" d="' + d + '"/><path class="co" d="' + d + '"/><path class="nu" d="' + d + '"/>';
const tubo = (n, cls) => '<svg class="ne-f ' + FIG[n][0] + ' ' + (cls || '') + '" viewBox="-4 -8 108 112" aria-hidden="true">' + capas(FIG[n][1]) + '</svg>';
// Aro de tubo con su corte abajo a la derecha
const ARO = 'M263.2 377.4A187 187 0 1 1 318.6 345.9';
const aro = '<svg class="ne-aro b" viewBox="0 0 400 400" aria-hidden="true">' + capas(ARO) + '<path class="ta" d="M263.2 377.4l-9 3M318.6 345.9l7-5"/></svg>';

export default {
  id: 'neon', t: [1500, 1900], fuentes: ['MN Trazo', 'Tilt Neon'],
  pre: () => ['neon-muro', 'neon-luz-aro', 'neon-luz-letra', 'neon-apaga-a', 'neon-apaga-b'],
  apertura({ I, G }) {
    return (G ? '<p class="ne-para"><small>Esta luz se prende para</small>' + paraQuien(I, G, 3) + '</p>' : '') + '<button type="button" class="env-box ne-apaga" aria-label="Abrir la invitación">' + arte('neon-apaga-a', 'of') + arte('neon-apaga-b', 'on') + '</button><p class="env-hint">Sube la palanca</p>';
  },
  portada({ I, portada }) {
    return '<span class="ne-muro" aria-hidden="true"></span><i class="ne-luz b" aria-hidden="true"></i><i class="ne-luz a" aria-hidden="true"></i><div class="ph-in"><div class="ne-letrero">' + aro + (portada ? '<span class="ne-foto">' + fotoPortada(portada) + '</span>' : '') +
      tubo('rayo', 'f1') + tubo('corazon', 'f2') + tubo('estrella', 'f3') + '<div class="ne-nom">' + kicker(I) + h1(I, 9) + '</div></div>' + fechaTres(I) + '</div>';
  },
  listo(view) {
    // Puntos de luz de la esfera de espejos: giran por la pared
    $$('.ne-pista', view).forEach((cv) => {
      const r = azar(9), cs = getComputedStyle(cv), C = ['--na', '--nb', '--nw'].map((n) => cs.getPropertyValue(n).trim() || '255,255,255');
      const L = Array.from({ length: 90 }, () => ({ a: r() * 6.283, b: Math.asin(r() * 1.7 - 0.85), c: C[Math.floor(r() * 2.99)], s: 0.7 + r() * 0.8, v: r() }));
      anima(cv, (c, w, h, t) => {
        const x0 = w / 2, y0 = 52 + Math.min(w * 0.33, 135), d = Math.max(w * 0.34, 150);
        L.forEach((p) => {
          const a = p.a + t * 0.16, z = Math.cos(a) * Math.cos(p.b); if (z < 0.12) return;
          const k = d / z, x = x0 + Math.sin(a) * Math.cos(p.b) * k, y = y0 + Math.sin(p.b) * k; if (x < -20 || x > w + 20 || y < -20 || y > h + 20) return;
          c.globalAlpha = Math.min(1, (z - 0.12) * 3) * (0.16 + 0.2 * p.v); c.fillStyle = 'rgb(' + p.c + ')';
          c.save(); c.translate(x, y); c.rotate(Math.atan2(y - y0, x - x0)); c.scale(Math.min(2.4, 1 / z), 1); c.beginPath(); c.arc(0, 0, (5 + 2.4 / z) * p.s, 0, 6.3); c.fill(); c.restore();
        });
        c.globalAlpha = 1;
      }, null, 2);
    });
  },
  piezas: {
    lugares: ({ I }) => {
      const l = lugaresDe(I);
      return l.length ? tit('¿Dónde?') + tubo('flecha', 'gui') + '<div class="lugares n' + Math.min(3, l.length) + '">' + l.map((x, k) => '<article class="lugar rv"><div class="ne-caja ' + 'ba'[k % 2] + '"><span class="lugar-il">' + ilustra(ilustraLugar(x)) + '</span><p class="lugar-t">' + esc(x.tipo || 'Lugar') + '</p>' + (x.nombre ? '<h3>' + esc(x.nombre) + '</h3>' : '') + (x.hora ? '<p class="lugar-h">' + esc(fmtTime(x.hora)) + '</p>' : '') +
        (x.direccion ? '<p class="lugar-d">' + esc(x.direccion) + '</p>' : '') + llegar(x) + '</div></article>').join('') + '</div>' : '';
    },
    itinerario: ({ I }) => { const l = actos(I); return l.length ? tit('Itinerario') + '<ol class="ne-ruta">' + l.map((x, k) => '<li class="rv ' + 'ab'[k % 2] + '"><b>' + esc(fmtTime(x.hora)) + '</b><span>' + esc(x.texto) + '</span></li>').join('') + '</ol>' : ''; }
  },
  sep(k) { return k % 2 ? '' : '<span class="ne-sep" aria-hidden="true">' + tubo(['rayo', 'labios', 'nota', 'estrella', 'copa', 'corazon'][(k / 2 - 1) % 6]) + '</span>'; },
  pie({ color }) { return '<canvas class="ne-pista" aria-hidden="true"></canvas><span class="ne-disco" aria-hidden="true">' + arte('neon-disco-' + color, '', ' loading="lazy"') + '</span>'; }
};
