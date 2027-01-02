// XV "Perla": bajo el mar. La concha se abre, la perla llena todo de luz y la pagina va bajando hacia lo hondo.
import { h1, kicker, fechaTres, fotoPortada, arte, paraQuien, nombresHtml, ilustra, ilustraLugar } from '../partes.js';
import { lugaresDe, llegar } from '../secciones.js';
import { anima, azar } from '../lienzo.js';
import { tit } from '../estado.js';
const { $$, esc, fmtTime } = window.MN.util;

const concha = (c, cls, dentro) => '<span class="mr-c ' + (cls || '') + '">' + arte('mar-valva-d-' + c, 'mr-d') + '<span class="mr-v">' + arte('mar-valva-f-' + c, 'f') + arte('mar-valva-d-' + c, 'd') + '</span><span class="mr-p">' + (dentro || arte('mar-perla', '')) + '</span></span>';
const arrecife = (c, cls) => '<span class="mr-arr ' + (cls || '') + '" aria-hidden="true">' + arte('mar-coral-' + c, 'izq') + arte('mar-coral-' + c, 'der') + '</span>';
const medusas = (c, n) => '<span class="mr-meds" aria-hidden="true">' + ['uno', 'dos'].slice(0, n).map((k) => arte('mar-medusa-' + c, 'mr-med ' + k)).join('') + '</span>';
const agua = '<span class="mr-agua"></span>';
const luz = (n, p, cls) => '<canvas class="mr-luz ' + (cls || '') + '" data-n="' + n + '" data-p="' + (p || 0) + '" aria-hidden="true"></canvas>';

// Una burbuja dibujada una sola vez; luego solo se copia de distinto tamano
function gota() {
  const s = document.createElement('canvas'), c = s.getContext('2d'); s.width = s.height = 96;
  let g = c.createRadialGradient(48, 48, 26, 48, 48, 44); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.72, 'rgba(255,255,255,.16)'); g.addColorStop(0.93, 'rgba(255,255,255,.62)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.beginPath(); c.arc(48, 48, 45, 0, 6.3); c.fill();
  g = c.createRadialGradient(33, 30, 1, 33, 30, 13); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 96, 96);
  c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.arc(48, 48, 33, 0.35, 1.25); c.stroke(); return s;
}
function pez(c, x, y, s, t) {
  const k = Math.sin(t * 7) * 2.6; c.save(); c.translate(x, y); c.scale(s, s); c.rotate(Math.sin(t * 1.3) * 0.08); c.beginPath(); c.moveTo(13, 0); c.quadraticCurveTo(4, -6, -7, -0.7); c.lineTo(-13, -4.6 + k); c.quadraticCurveTo(-10.4, k * 0.6, -13, 4.6 + k); c.lineTo(-7, 0.7); c.quadraticCurveTo(4, 6, 13, 0); c.fill(); c.restore();
}
function vida(view) {
  const sp = gota();
  $$('.mr-luz', view).forEach((cv, k) => {
    const r = azar(17 + k * 31), B = Array.from({ length: +cv.dataset.n }, () => ({ x: r(), y: r() * 1.2, v: 0.03 + r() * 0.055, s: 2.5 + r() * r() * 17, f: r() * 6.28, a: 0.35 + r() * 0.5 })), Z = Array.from({ length: 54 }, () => ({ x: r() - 0.5, v: 0.28 + r() * 0.6, s: 4 + r() * r() * 30, f: r() * 6.28, d: r() * 0.5 }));
    const P = Array.from({ length: +cv.dataset.p }, () => ({ x: r() * 0.34, y: r() * 0.15, s: 0.55 + r() * 0.5, f: r() * 6.28 })), caja = cv.parentNode; let t0 = 0;
    anima(cv, (c, w, h, t) => {
      if (P.length) { const X = ((t / 30 + 0.2) % 1) * 1.7 - 0.4; c.fillStyle = 'rgba(255,255,255,.5)'; P.forEach((p) => pez(c, (X + p.x) * w, (0.42 + p.y + Math.sin(t * 0.5 + p.x * 9) * 0.014) * h, p.s * Math.min(1.5, Math.max(0.8, w / 640)), t + p.f)); }
      B.forEach((b) => { const y = 1.06 - ((b.y + t * b.v) % 1.2); c.globalAlpha = b.a; c.drawImage(sp, (b.x + Math.sin(t * 1.1 + b.f) * 0.012) * w - b.s, y * h, b.s * 2, b.s * 2); });
      if (caja.dataset.brota) { if (!t0) t0 = t; const q = t - t0; Z.forEach((z) => { const u = q - z.d; if (u < 0) return; c.globalAlpha = Math.max(0, 1 - u / 2.2); c.drawImage(sp, w / 2 + z.x * Math.min(w, h * 0.7) * (0.5 + u) + Math.sin(u * 5 + z.f) * 8 - z.s, h * (0.56 - u * z.v), z.s * 2, z.s * 2); }); }
      c.globalAlpha = 1;
    }, null, 1.5);
  });
}

export default {
  id: 'mar', t: [1900, 2900], fuentes: ['MN Marea', 'Bodoni Moda'],
  titulos: { Itinerario: 'Programa' },
  pre: (c) => ['mar-fondo-' + c, 'mar-valva-f-' + c, 'mar-valva-d-' + c, 'mar-perla'],
  apertura({ I, G, color }) {
    return agua + medusas(color, 2) + luz(16, 0) + arrecife(color) + '<p class="mr-para"><small>' + (G ? 'Una perla para' : esc(I.titulo || 'Estás invitado')) + '</small>' + (G ? paraQuien(I, G, 5) : '<b data-fit>' + nombresHtml(I.nombres, 12) + '</b>') + '</p>' +
      '<button type="button" class="env-box mr-concha" aria-label="Abrir la invitación">' + concha(color) + '</button><i class="mr-halo"></i><p class="env-hint">Toca la concha</p>';
  },
  portada({ I, portada, color, sello }) {
    return agua + luz(13, 11, 'fija') + medusas(color, 2) + '<div class="ph-in"><div class="ph-tx">' + kicker(I) + h1(I, 12) + fechaTres(I) + '</div><div class="mr-esc">' + concha(color, 'abierta', portada ? '<span class="mr-foto">' + fotoPortada(portada) + '</span>' : arte('mar-perla', '') + '<b>' + esc(sello) + '</b>') + '</div></div>' + arrecife(color);
  },
  alAbrir(env) { env.dataset.brota = 1; },
  listo: vida,
  piezas: {
    lugares: ({ I }) => {
      const l = lugaresDe(I);
      return l.length ? tit('¿Dónde?') + '<div class="lugares n' + Math.min(3, l.length) + '">' + l.map((x) => '<article class="lugar rv"><div class="mr-burbuja"><span class="lugar-il">' + ilustra(ilustraLugar(x)) + '</span><p class="lugar-t">' + esc(x.tipo || 'Lugar') + '</p>' + (x.nombre ? '<h3>' + esc(x.nombre) + '</h3>' : '') + (x.hora ? '<p class="lugar-h">' + esc(fmtTime(x.hora)) + '</p>' : '') +
        (x.direccion ? '<p class="lugar-d">' + esc(x.direccion) + '</p>' : '') + llegar(x) + '</div></article>').join('') + '</div>' : '';
    }
  },
  sep(k) { return k % 2 ? '<p class="mr-prof" aria-hidden="true"><b>' + k * 10 + ' m</b></p>' : ''; },
  pie({ color }) { return medusas(color, 2) + arrecife(color) + '<span class="mr-fin" aria-hidden="true">' + arte('mar-perla', '') + '</span>'; }
};
