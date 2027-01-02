// XV "Noche de estrellas": un astrolabio con la luna. Al tocarla pasa de nueva a llena. Adentro va el cielo real de la fecha del evento.
import { h1, kicker, fechaTres, fechaPartes, fotoPortada, arte, paraQuien, nombresHtml, ilustra, ilustraLugar } from '../partes.js';
import { lugaresDe, actos, llegar, ORDEN } from '../secciones.js';
import { anima, azar } from '../lienzo.js';
import { dias, luna, fase, planetas, solEcu, sideral, ve, galaxia, abre } from '../cielo.js';
import { FIGURAS } from '../constelaciones.js';
import { tit } from '../estado.js';
const { $$, esc, fmtTime, reducedMotion } = window.MN.util;

const LAT = 19.19, LON = -99.47;                       // centro de Mexico
const METAL = { medianoche: 'oro', violeta: 'plata', aurora: 'plata', marfil: 'oro' };
const astro = (c, cls, dentro) => '<span class="es-astro ' + cls + '"><span class="es-disco">' + dentro + '</span>' + arte('estrellas-aro-' + (METAL[c] || 'oro'), 'es-aro') + '</span>';
const cielo = (n, cls) => '<canvas class="es-cielo ' + (cls || '') + '" data-n="' + n + '" aria-hidden="true"></canvas>';
const junta = (l) => (l.length > 1 ? l.slice(0, -1).join(', ') + (/^h?i/i.test(l[l.length - 1]) ? ' e ' : ' y ') + l[l.length - 1] : l[0] || '');

// La noche del evento: a las 9, o a la hora de la fiesta si empieza despues (hora del centro: UTC-6)
function noche(I) {
  const p = /^(\d{4})-(\d{2})-(\d{2})/.exec(I.fecha || ''); if (!p) return null;
  const h = Math.max(21, parseInt(I.hora, 10) || 0); return { d: dias(Date.UTC(+p[1], p[2] - 1, +p[3], h + 6)), h };
}
const alto = (N, q) => ve(q.ra, q.dec, sideral(N.d, LON), LAT).alt;

// Luna con su sombra: e = 0 nueva, 180 llena, 360 nueva otra vez
function pintaLuna(c, im, x, y, r, e, tinta) {
  c.save(); c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.clip();
  if (im && im.naturalWidth) c.drawImage(im, x - r * 1.03, y - r * 1.03, r * 2.06, r * 2.06); else { c.fillStyle = '#f2ecdc'; c.fillRect(x - r, y - r, r * 2, r * 2); }
  const k = Math.cos(e * Math.PI / 180), cr = e <= 180, s = cr ? k : -k; c.beginPath();
  if (cr) { c.arc(x, y, r * 1.02, Math.PI / 2, Math.PI * 1.5); c.ellipse(x, y, Math.abs(s) * r * 1.02, r * 1.02, 0, -Math.PI / 2, Math.PI / 2, s < 0); }
  else { c.arc(x, y, r * 1.02, -Math.PI / 2, Math.PI / 2); c.ellipse(x, y, Math.abs(s) * r * 1.02, r * 1.02, 0, Math.PI / 2, Math.PI * 1.5, s < 0); }
  c.shadowColor = tinta; c.shadowBlur = r * 0.16; c.fillStyle = tinta; c.fill(); c.fill(); c.restore();
}

// Estrellas que titilan y, de vez en cuando, una fugaz
function brillos(view, X) {
  const mar = X.color === 'marfil';
  $$('.es-cielo', view).forEach((cv, k) => {
    const r = azar(41 + k * 13), t3 = mar && cv.classList.contains('fija') ? '60,74,128' : '255,248,232', L = Array.from({ length: +cv.dataset.n }, () => ({ x: r(), y: r(), s: 0.45 + r() * r() * r() * 1.9, f: r() * 6.28, v: 0.4 + r() * 1.5, a: 0.35 + r() * 0.65 }));
    anima(cv, (c, w, h, t) => {
      c.fillStyle = 'rgb(' + t3 + ')';
      L.forEach((p) => {
        const b = p.a * (0.55 + 0.45 * Math.sin(t * p.v + p.f)), x = p.x * w, y = p.y * h; c.globalAlpha = b; c.beginPath(); c.arc(x, y, p.s, 0, 6.3); c.fill();
        if (p.s > 1.35) { const g = p.s * 5.5; c.globalAlpha = b * 0.5; c.fillRect(x - g, y - 0.4, g * 2, 0.8); c.fillRect(x - 0.4, y - g, 0.8, g * 2); c.globalAlpha = b * 0.13; c.beginPath(); c.arc(x, y, p.s * 4.4, 0, 6.3); c.fill(); }
      });
      const q = (t + 4) % 9;
      if (t > 1 && q < 0.9 && !reducedMotion()) {
        const z = azar(7 + Math.floor((t + 4) / 9) * 61), x0 = (0.15 + z() * 0.6) * w, y0 = (0.06 + z() * 0.34) * h, u = q / 0.9, d = Math.min(w, 620) * 0.5, x = x0 + u * d, y = y0 + u * d * 0.42, g = c.createLinearGradient(x, y, x - d * 0.34, y - d * 0.143); g.addColorStop(0, 'rgba(' + t3 + ',1)'); g.addColorStop(1, 'rgba(' + t3 + ',0)');
        c.globalAlpha = Math.sin(u * 3.14); c.strokeStyle = g; c.lineWidth = 1.7; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x - d * 0.34, y - d * 0.143); c.stroke();
      }
      c.globalAlpha = 1;
    }, null, 2);
  });
}

// Mapa: el cielo gira desde la tarde hasta la hora del evento
const TONO = (b) => (b < 0 ? '190,212,255' : b < 0.4 ? '236,242,255' : b < 0.9 ? '255,250,234' : b < 1.35 ? '255,226,180' : '255,200,158');
function mapa(cv, J, N, im) {
  const w = cv.clientWidth, r = Math.min(2, window.devicePixelRatio || 1), c = cv.getContext('2d'); if (!w || !c) return; cv.width = cv.height = Math.round(w * r); const Q = w / 2, k = w / 380;
  const suave = document.createElement('canvas'); suave.width = suave.height = 64; { const q = suave.getContext('2d'), g = q.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(206,214,255,1)'); g.addColorStop(1, 'rgba(206,214,255,0)'); q.fillStyle = g; q.fillRect(0, 0, 64, 64); }
  const z = azar(5), via = Array.from({ length: 760 }, () => { const l = z() * 360, b = (z() + z() + z() - 1.5) * 15, f = Math.pow(0.5 + 0.5 * Math.cos(l * Math.PI / 180), 1.4); return [...galaxia(l, b), 0.018 + 0.05 * (0.25 + f) * z(), 10 + z() * 20]; });
  const L = luna(N.d), F = fase(N.d), P = planetas(N.d).filter((p) => p.n !== 'Mercurio');
  const pinta = (horas, letras) => {
    const ts = sideral(N.d + horas / 24, LON), en = (ra, dec) => { const p = ve(ra, dec, ts, LAT); return [Q + p.x * Q, Q + p.y * Q, p.alt]; }; c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, w, w); c.save(); c.beginPath(); c.arc(Q, Q, Q, 0, 6.3); c.clip();
    let g = c.createRadialGradient(Q, Q, 0, Q, Q, Q); g.addColorStop(0, '#111c4d'); g.addColorStop(0.7, '#0b1338'); g.addColorStop(1, '#050920'); c.fillStyle = g; c.fillRect(0, 0, w, w);
    c.strokeStyle = 'rgba(190,205,255,.13)'; c.lineWidth = 0.7; [30, 60].forEach((a) => { c.beginPath(); c.arc(Q, Q, Q * Math.tan((90 - a) / 2 * Math.PI / 180), 0, 6.3); c.stroke(); });
    via.forEach((v) => { const p = en(v[0], v[1]); if (p[2] < -4) return; c.globalAlpha = v[2]; c.drawImage(suave, p[0] - v[3] * k, p[1] - v[3] * k, v[3] * 2 * k, v[3] * 2 * k); }); c.globalAlpha = 1;
    c.strokeStyle = 'rgba(240,214,150,.5)'; c.lineWidth = 0.8 * Math.max(1, k * 0.8); c.beginPath(); J.l.forEach((t) => { let a = null; t.forEach((q) => { const p = en(q[0], q[1]); if (a && (a[2] > -2 || p[2] > -2)) { c.moveTo(a[0], a[1]); c.lineTo(p[0], p[1]); } a = p; }); }); c.stroke();
    J.e.forEach((s) => { const p = en(s[0], s[1]); if (p[2] < 0) return; const t = Math.max(0.38, (5.4 - s[2]) * 0.40) * k, q = TONO(s[3]); c.globalAlpha = Math.min(1, 0.5 + (4.4 - s[2]) * 0.2); c.fillStyle = 'rgb(' + q + ')'; c.beginPath(); c.arc(p[0], p[1], t, 0, 6.3); c.fill(); if (s[2] < 1.6) { c.globalAlpha = 0.2; c.beginPath(); c.arc(p[0], p[1], t * 2.3, 0, 6.3); c.fill(); } }); c.globalAlpha = 1;
    const cajas = [], cabe = (x, y, t) => { const a = c.measureText(t).width / 2 + 3; if (Math.hypot(x - Q, y - Q) + a * 0.8 > Q - 20 * k || cajas.some((q) => Math.abs(q[0] - x) < q[2] + a && Math.abs(q[1] - y) < 14 * k)) return false; cajas.push([x, y, a]); return true; };
    c.textAlign = 'center'; c.textBaseline = 'middle'; const e = (x, y, t, tam, col) => { c.font = tam * Math.max(1, k * 0.86) + 'px Bellefair, serif'; c.lineWidth = 3; c.strokeStyle = 'rgba(6,10,32,.85)'; if (!cabe(x, y, t)) return; c.globalAlpha = letras; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); c.globalAlpha = 1; };
    const cuerpo = (q, t, col) => { const p = en(q.ra, q.dec); if (p[2] < 1) return; c.fillStyle = col; c.globalAlpha = 0.28; c.beginPath(); c.arc(p[0], p[1], t * 2.5, 0, 6.3); c.fill(); c.globalAlpha = 1; c.beginPath(); c.arc(p[0], p[1], t, 0, 6.3); c.fill(); if (letras > 0) e(p[0], p[1] + t + 9 * Math.max(1, k * 0.86), q.n, 13, col); };
    const m = en(L.ra, L.dec); if (m[2] > 0) { const R = 9 * k; c.globalAlpha = 0.25; c.fillStyle = '#fff3cf'; c.beginPath(); c.arc(m[0], m[1], R * 1.9, 0, 6.3); c.fill(); c.globalAlpha = 1; pintaLuna(c, im, m[0], m[1], R, F.e, 'rgba(8,12,36,.94)'); if (letras > 0) e(m[0], m[1] + R + 9 * k, 'Luna', 13, '#fff3cf'); }
    P.forEach((p) => cuerpo(p, 2.5 * k, '#ffd98a')); if (letras > 0) J.n.slice(0, 26).forEach((n) => { const p = en(n[1], n[2]); if (p[2] > 14) e(p[0], p[1], n[0], 12.5, '#c9d4ff'); });
    c.restore(); c.font = 15 * Math.max(1, k * 0.9) + 'px Bellefair, serif'; c.fillStyle = '#ffe3a6'; c.textAlign = 'center'; c.textBaseline = 'middle'; const o = Q - 13 * Math.max(1, k * 0.9); [['N', 0, -1], ['S', 0, 1], ['E', -1, 0], ['O', 1, 0]].forEach((q) => c.fillText(q[0], Q + q[1] * o, Q + q[2] * o));
  };
  if (reducedMotion() || cv.dataset.ya || !('IntersectionObserver' in window)) { pinta(0, 1); return; }
  pinta(-6, 0);
  const io = new IntersectionObserver((x) => { if (!x.some((y) => y.isIntersecting)) return; io.disconnect(); cv.dataset.ya = 1; let t0 = 0; const paso = (t) => { if (!cv.isConnected) return; if (!t0) t0 = t; const u = Math.min(1, (t - t0) / 3200), v = 1 - Math.pow(1 - u, 3); pinta(-6 * (1 - v), Math.max(0, (u - 0.72) / 0.28)); if (u < 1) requestAnimationFrame(paso); }; requestAnimationFrame(paso); }, { threshold: 0.35 }); io.observe(cv);
}

let datos = null;
function cargaMapa(view, X) {
  const N = noche(X.I), cv = view.querySelector('[data-mapa]'); if (!N || !cv) return;
  const im = new Image(); im.src = 'arte/estrellas-luna.webp'; const va = (f) => Promise.race([f, new Promise((ok) => setTimeout(ok, 2500))]);
  datos = datos || fetch('arte/estrellas-cielo.json').then((r) => r.json()).then(abre);
  Promise.all([datos, va(im.decode().catch(() => 0)), va(document.fonts && document.fonts.load ? document.fonts.load('14px Bellefair').catch(() => 0) : 0)]).then((a) => { if (cv.isConnected) mapa(cv, a[0], N, im); }).catch(() => { datos = null; const s = cv.closest('.es-mapa'); if (s) s.remove(); });
}
function lunas(view) {
  const im = new Image(); im.src = 'arte/estrellas-luna.webp';
  $$('canvas[data-luna]', view).forEach((cv) => {
    const env = cv.closest('.env'); let t0 = 0;
    anima(cv, (c, w, h, t) => {
      let e = +cv.dataset.luna; if (env) { e = 40 + 9 * Math.sin(t * 0.9 - 1.5); if (env.classList.contains('opening')) { if (!t0) t0 = t; const u = Math.min(1, (t - t0) / 1.25); e += (180 - e) * (u * u * (3 - 2 * u)); } }
      pintaLuna(c, im, w / 2, h / 2, w / 2 - (env ? 0 : 1), e, env ? 'rgba(5,8,24,.89)' : 'rgba(8,12,36,.92)');
    }, null, 2);
  });
}

export default {
  id: 'estrellas', t: [1500, 2500], fuentes: ['Aboreto', 'Bellefair'],
  orden: [ORDEN[0], 'cielo', ...ORDEN.slice(1)],
  pre: (c) => ['estrellas-luna', 'estrellas-aro-' + (METAL[c] || 'oro'), 'estrellas-fondo-' + c],
  apertura({ I, G, color }) {
    return '<span class="es-fondo"></span>' + cielo(150) + '<i class="es-halo"></i><button type="button" class="env-box es-toca" aria-label="Abrir la invitación">' + astro(color, 'cuelga', '<canvas data-luna="0"></canvas>') + '</button>' +
      '<p class="es-para"><small>' + (G ? 'El cielo de esta noche es para' : esc(I.titulo || 'Estás invitado')) + '</small>' + (G ? paraQuien(I, G, 4) : '<b data-fit>' + nombresHtml(I.nombres, 12) + '</b>') + '</p><p class="env-hint">Toca la luna</p>';
  },
  portada({ I, portada, color }) {
    return cielo(110, 'fija') + '<div class="ph-in"><div class="ph-tx">' + kicker(I) + h1(I, 11) + fechaTres(I) + '</div><div class="es-obra">' + astro(color, portada ? 'foto' : 'llena', portada ? fotoPortada(portada) : arte('estrellas-luna', 'es-llena')) + '</div></div>';
  },
  listo(view, X) { brillos(view, X); lunas(view); cargaMapa(view, X); },
  medir(view, X) { const cv = view.querySelector('[data-mapa]'); if (cv && cv.dataset.ya && Math.abs(cv.width / Math.min(2, window.devicePixelRatio || 1) - cv.clientWidth) > 2) cargaMapa(view, X); },
  piezas: {
    cielo: ({ I }) => {
      const N = noche(I), F = fechaPartes(I); if (!N || !F) return '';
      const f = fase(N.d), de = alto(N, { ra: solEcu(N.d)[0], dec: solEcu(N.d)[1] }) < -6, P = de ? planetas(N.d).filter((p) => p.n !== 'Mercurio' && alto(N, p) > 6).map((p) => p.n) : [];
      return tit('El cielo de esa noche') + '<div class="es-mapa rv"><canvas data-mapa role="img" aria-label="Mapa de las estrellas que se verán la noche del evento"></canvas></div><p class="es-hora rv">Así se verá el ' + esc(F.semana + ' ' + F.dia + ' de ' + F.mes) + ' a las ' + esc(fmtTime(N.h + ':00')) + ' al mirar hacia arriba desde el centro de México.</p>' +
        '<div class="es-datos rv"><p><canvas data-luna="' + f.e.toFixed(1) + '"></canvas><b>' + f.nombre + '</b><span>' + Math.round(f.luz * 100) + '% iluminada</span></p>' + (P.length ? '<p><i class="es-pl" aria-hidden="true"></i><b>' + junta(P) + '</b><span>a simple vista</span></p>' : '') + '</div>';
    },
    lugares: ({ I, color }) => {
      const l = lugaresDe(I);
      return l.length ? tit('¿Dónde?') + '<div class="lugares n' + Math.min(3, l.length) + '">' + l.map((x) => '<article class="lugar rv"><div class="es-obs">' + astro(color, 'mini', '<span class="lugar-il">' + ilustra(ilustraLugar(x)) + '</span>') + '<p class="lugar-t">' + esc(x.tipo || 'Lugar') + '</p>' + (x.nombre ? '<h3>' + esc(x.nombre) + '</h3>' : '') + (x.hora ? '<p class="lugar-h">' + esc(fmtTime(x.hora)) + '</p>' : '') +
        (x.direccion ? '<p class="lugar-d">' + esc(x.direccion) + '</p>' : '') + llegar(x) + '</div></article>').join('') + '</div>' : '';
    },
    itinerario: ({ I }) => { const l = actos(I); return l.length ? tit('Itinerario') + '<ol class="es-ruta">' + l.map((x) => '<li class="rv"><i aria-hidden="true"></i><div><b>' + esc(fmtTime(x.hora)) + '</b><span>' + esc(x.texto) + '</span></div></li>').join('') + '</ol>' : ''; }
  },
  sep(k) {
    if (k % 2) return ''; const f = FIGURAS[(k / 2 - 1) % FIGURAS.length];
    return '<svg class="es-fig rv" viewBox="0 0 200 90" aria-hidden="true"><path d="' + f[1] + '"/>' + f[2].map((p) => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + p[2] * 0.62 + '"/>').join('') + '</svg>';
  },
  pie() { return arte('estrellas-luna', 'es-pie', ' loading="lazy"'); }
};
