// Bautizo y comunion "Paloma de yeso": relieves blancos sobre la pared y una pila con agua que se mueve. Al tocarla cae una gota y la onda descubre la portada.
import { h1, kicker, fechaPartes, fotoPortada, arte, paraQuien, nombresHtml, cap, ilustra, ilustraLugar } from '../partes.js';
import { lugaresDe, actos, llegar } from '../secciones.js';
import { tit } from '../estado.js';
const { $, $$, esc, fmtTime, reducedMotion } = window.MN.util;

// Agua: olas que se propagan en una rejilla y doblan el dibujo del fondo de la pila
const N = 168;
function agua(cv) {
  const c = cv.getContext('2d'); if (!c) return null; cv.width = cv.height = N;
  let A = new Float32Array(N * N), B = new Float32Array(N * N), raf = 0, ve = true, sig = 0;
  const im = c.createImageData(N, N), F = new Float32Array(N * N), D = new Float32Array(N * N), R = N / 2;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {       // fondo: concha tallada, mas honda al centro
    const u = (x - R) / R, v = (y - R) / R, r = Math.hypot(u, v), a = Math.atan2(v, u), k = y * N + x;
    F[k] = 1 + 0.085 * Math.pow(Math.abs(Math.cos(a * 9)), 0.6) * Math.min(1, r * 2.2) - 0.05 - 0.14 * Math.pow(r, 5) + (r < 0.17 ? 0.06 * Math.cos(a * 8) : 0); D[k] = Math.max(0, 1 - r * r);
  }
  const gota = (x, y, r, f) => { const X = x * N, Y = y * N, q = r * N; for (let j = Math.max(2, Y - q | 0); j < Math.min(N - 2, Y + q); j++) for (let i = Math.max(2, X - q | 0); i < Math.min(N - 2, X + q); i++) { const d = Math.hypot(i - X, j - Y) / q; if (d < 1) A[j * N + i] += f * (0.5 + 0.5 * Math.cos(d * Math.PI)); } };
  const paso = (t) => {
    raf = 0; if (!cv.isConnected) return;
    if (t > sig) { gota(0.2 + Math.random() * 0.6, 0.2 + Math.random() * 0.6, 0.035 + Math.random() * 0.02, -34); sig = t + 1500 + Math.random() * 1500; }
    for (let y = 1; y < N - 1; y++) for (let k = y * N + 1, f = k + N - 2; k < f; k++) B[k] = ((A[k - 1] + A[k + 1] + A[k - N] + A[k + N]) * 0.5 - B[k]) * 0.978;
    [A, B] = [B, A];
    const d = im.data;
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
      const k = y * N + x, dx = A[k - 1] - A[k + 1], dy = A[k - N] - A[k + N], X = Math.min(N - 1, Math.max(0, (x + dx * 0.9) | 0)), Y = Math.min(N - 1, Math.max(0, (y + dy * 0.9) | 0)), f = F[Y * N + X], h = D[k], l = (dx + dy) * 2.3, b = l > 14 ? (l - 14) * 2.4 : 0, p = k * 4;
      d[p] = (226 - 84 * h) * f + l + b; d[p + 1] = (240 - 42 * h) * f + l + b; d[p + 2] = (243 - 28 * h) * f + l * 0.8 + b; d[p + 3] = 255;
    }
    c.putImageData(im, 0, 0); if (ve && !document.hidden && !reducedMotion()) raf = requestAnimationFrame(paso);
  };
  const sigue = () => { if (!raf) raf = requestAnimationFrame(paso); };
  if ('IntersectionObserver' in window) new IntersectionObserver((e) => { ve = e[e.length - 1].isIntersecting; if (ve) sigue(); }).observe(cv);
  document.addEventListener('visibilitychange', () => { if (cv.isConnected && !document.hidden) sigue(); });
  let u = 0; cv.parentElement.addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(), t = Date.now(); if (t - u < 40) return; u = t; gota((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, 0.04, -14); });
  sigue(); return { gota };
}
const pila = '<canvas class="ye-agua"></canvas>';
const LEJOS = ' loading="lazy"';

export default {
  id: 'yeso', t: [1350, 1900], fuentes: ['Cormorant Upright', 'MN Marmol'],
  pre: () => ['yeso-muro', 'yeso-pila', 'yeso-paloma', 'yeso-rama', 'yeso-sombra'],
  apertura({ I, G }) {
    return '<span class="ye-pared" aria-hidden="true"></span><p class="ye-para"><small>' + (G ? 'Con cariño para' : esc(I.titulo || 'Estás invitado')) + '</small>' + (G ? paraQuien(I, G, 3) : '<b data-fit>' + nombresHtml(I.nombres, 11) + '</b>') + '</p><button type="button" class="env-box ye-pila" aria-label="Abrir la invitación">' + pila + arte('yeso-pila', '') + '</button><p class="env-hint">Toca el agua</p><i class="ye-onda" aria-hidden="true"></i><i class="ye-onda o2" aria-hidden="true"></i><i class="ye-onda o3" aria-hidden="true"></i><span class="ye-sombra" aria-hidden="true"></span>';
  },
  portada({ I, portada }) {
    const f = fechaPartes(I);
    return '<div class="ph-in">' + (portada ? '<div class="ye-nicho rv"><span>' + fotoPortada(portada) + '</span>' + arte('yeso-nicho', '') + '</div>' : '') + '<div class="ye-ave" aria-hidden="true">' + arte('yeso-paloma', '') + '</div><div class="ph-tx">' + kicker(I) + h1(I, 11) + '<span class="ye-rama rv" aria-hidden="true">' + arte('yeso-rama', '') + '</span>' +
      (f ? '<p class="ye-cuando rv"><b>' + f.dia + '</b><span>' + cap(f.semana) + '<br>' + cap(f.mes) + ' ' + f.anio + (f.hora ? '<br>' + esc(f.hora) : '') + '</span></p>' : '') + '</div></div><span class="ye-sombra" aria-hidden="true"></span>';
  },
  listo(view) { $$('.ye-agua', view).forEach((cv) => { cv._a = agua(cv); }); },
  alAbrir(env) {
    const cv = $('.ye-agua', env), a = cv && cv._a; if (!a) return;
    a.gota(0.5, 0.5, 0.15, -190); setTimeout(() => a.gota(0.5, 0.5, 0.1, 120), 130);
  },
  piezas: {
    lugares: ({ I }) => {
      const l = lugaresDe(I);
      return l.length ? tit('¿Dónde?') + '<div class="lugares n' + Math.min(3, l.length) + '">' + l.map((x) => '<article class="lugar rv"><div class="ye-losa arco"><span class="lugar-il">' + ilustra(ilustraLugar(x)) + '</span><p class="lugar-t">' + esc(x.tipo || 'Lugar') + '</p>' + (x.nombre ? '<h3>' + esc(x.nombre) + '</h3>' : '') + (x.hora ? '<p class="lugar-h">' + esc(fmtTime(x.hora)) + '</p>' : '') +
        (x.direccion ? '<p class="lugar-d">' + esc(x.direccion) + '</p>' : '') + llegar(x) + '</div></article>').join('') + '</div>' : '';
    },
    itinerario: ({ I }) => { const l = actos(I); return l.length ? tit('Itinerario') + '<ol class="ye-orden">' + l.map((x) => '<li class="rv"><b>' + esc(fmtTime(x.hora)) + '</b><span>' + esc(x.texto) + '</span></li>').join('') + '</ol>' : ''; }
  },
  sep(k) { return k % 3 === 2 ? '<span class="ye-rama sep" aria-hidden="true">' + arte('yeso-rama', '', LEJOS) + '</span>' : ''; },
  pie() { return '<span class="ye-pila pie" aria-hidden="true">' + pila + arte('yeso-pila', '', LEJOS) + '</span><span class="ye-ave pie" aria-hidden="true">' + arte('yeso-paloma', '', LEJOS) + '</span>'; }
};
