// Baby shower "Tejido": se toca la bola de estambre y la portada se teje sola, renglon por renglon, con el nombre del bebe dentro del tejido. La cuidan un conejo y un oso de ganchillo.
import { h1, kicker, fechaPartes, fotoPortada, arte, paraQuien, nombresHtml, renglones, cap, ilustra, ilustraLugar } from '../partes.js';
import { lugaresDe, actos, llegar } from '../secciones.js';
import { tela, FIG } from '../punto.js';
import { tit } from '../estado.js';
const { $, $$, esc, fmtTime, reducedMotion } = window.MN.util;

const colores = (el) => { const cs = getComputedStyle(el); return ['--k0', '--k1', '--k2', '--k3', '--k4'].map((n) => cs.getPropertyValue(n).trim()); };
const de = (c) => (/^(menta|azul)$/.test(c) ? c : 'rosa');
const INICIO = 0.19;     // parte de la portada que ya esta tejida antes de tocar

// Portada: cenefa de corazones y flores, el nombre y una orilla en zigzag donde se sientan los munecos
function portada(cv, I) {
  return (M, w, h) => {
    const ph = cv.parentElement, B = ph.getBoundingClientRect(), n = $('.ph-n', ph).getBoundingClientRect(), pc = B.width > B.height && B.width >= 640;
    const y0 = Math.round((pc ? 16 : 66) / h); M.semillas(y0, 2); M.banda(y0 + 3, [FIG.corazon, FIG.flor], 12, [{ a: 1 }, { a: 2, b: 4 }]); M.semillas(y0 + 13, 2);
    M.letras(renglones(I.nombres, 9), '"MN Estambre", cursive', Math.floor((n.left - B.left) / w), Math.floor((n.top - B.top) / h), Math.ceil((n.right - B.left) / w), Math.ceil((n.bottom - B.top) / h), 1);
    const yz = M.f - Math.round((pc ? 0.13 : 0.12) * M.f); M.semillas(yz - 5, 3, 4, 2); M.zigzag(yz, 2, 6, true); M.zigzag(yz + 6, 4, 6); M.semillas(yz + 16, 4);
  };
}
const TIRA = [(M) => { M.raya(0, 2, 2); M.semillas(4, 1); M.banda(6, [FIG.conejo, FIG.corazon], 16, [{ a: 4, b: 3, c: 1 }, { a: 1 }]); M.semillas(21, 1); M.raya(24, 2, 2); }, (M) => { M.raya(0, 3, 2); M.semillas(4, 2); M.banda(6, [FIG.oso, FIG.flor], 16, [{ a: 2, b: 4, c: 1 }, { a: 1, b: 4 }]); M.semillas(18, 2); M.raya(21, 3, 2); }, (M) => { M.raya(0, 2, 2); M.semillas(4, 3); M.banda(6, [FIG.nube, FIG.corazon], 17, [{ a: 4 }, { a: 1 }]); M.semillas(16, 3); M.raya(19, 2, 2); }];
const ALTO = [26, 23, 21];

async function teje(view, I) {
  const env = $('.env', view);
  for (const cv of $$('.tj-tela', view)) {
    const i = +cv.dataset.t; if (cv.dataset.t) { const W = cv.clientWidth, w = W / Math.round(W / Math.max(4.9, Math.min(8.2, W / 150))); cv.style.height = (ALTO[i] - 0.4) * w * 0.8 + 'px'; }
    const R = await tela(cv, colores(cv), cv.dataset.t ? TIRA[i] : cv.classList.contains('pie') ? (M) => { M.zigzag(2, 2, 6, true); M.zigzag(8, 4, 6); M.semillas(18, 4); } : portada(cv, I)); if (!R) continue;
    cv._r = R;
    if (cv.parentElement.classList.contains('ph') && env && env.isConnected && !env.dataset.tj) { const n = Math.round(R.filas * INICIO); R.pinta(n); aguja(env, R, n); } else R.pinta(R.filas);
  }
}
// Acomoda las agujas y el hilo en el renglon que se esta tejiendo
function aguja(env, R, f) {
  const y = R.y(f), W = env.clientWidth, b = $('.tj-bola', env), B = b.getBoundingClientRect(), E = env.getBoundingClientRect(), k = Math.min(0.34, 300 / W), x1 = W * (0.5 + k * Math.cos((f - R.filas * INICIO) * 0.9)), x2 = B.left - E.left + B.width * 0.84, y2 = B.top - E.top + B.height * 0.2, dx = Math.min(W * 0.99, x2 + W * 0.2), dy = Math.max(30, y2 - y);
  env.style.setProperty('--yk', y.toFixed(1) + 'px'); const d = 'M' + x1.toFixed(1) + ' ' + y.toFixed(1) + 'C' + dx.toFixed(1) + ' ' + (y + dy * 0.3).toFixed(1) + ' ' + dx.toFixed(1) + ' ' + (y + dy * 0.8).toFixed(1) + ' ' + x2.toFixed(1) + ' ' + (y + dy).toFixed(1);
  $$('.tj-hilo path', env).forEach((p) => p.setAttribute('d', d));
}

export default {
  id: 'tejido', t: [1750, 2400], fuentes: ['MN Estambre', 'MN Cuna'],
  pre: (c) => ['tejido-punto', 'tejido-bola-' + de(c), 'tejido-aguja', 'tejido-conejo', 'tejido-oso'],
  apertura({ I, G, color }) {
    return '<span class="tj-aguja a" aria-hidden="true">' + arte('tejido-aguja', '') + '</span><span class="tj-aguja b" aria-hidden="true">' + arte('tejido-aguja', '') + '</span><svg class="tj-hilo" aria-hidden="true"><path/><path class="v"/></svg>' +
      '<p class="tj-para"><small>' + (G ? 'Tejido con cariño para' : esc(I.titulo || 'Estás invitado')) + '</small>' + (G ? paraQuien(I, G, 3) : '<b data-fit>' + nombresHtml(I.nombres, 9) + '</b>') + '</p>' +
      '<button type="button" class="env-box tj-bola" aria-label="Abrir la invitación">' + arte('tejido-bola-' + de(color), '') + '</button><p class="env-hint">Toca la bola de estambre</p>';
  },
  portada({ I, portada: foto, color }) {
    const f = fechaPartes(I);
    return '<canvas class="tj-tela" aria-hidden="true"></canvas><div class="ph-in">' + (foto ? '<div class="tj-marco rv"><span>' + fotoPortada(foto) + '</span>' + arte('tejido-marco-' + de(color), '') + '</div>' : '') + '<div class="ph-tx">' + kicker(I) + h1(I, 9) +
      (f ? '<p class="tj-et rv"><span>' + cap(f.semana) + ' ' + f.dia + ' de ' + f.mes + '</span>' + (f.hora ? '<b>' + esc(f.hora) + '</b>' : '') + '</p>' : '') + '</div></div><span class="tj-an co" aria-hidden="true">' + arte('tejido-conejo', '') + '</span><span class="tj-an os" aria-hidden="true">' + arte('tejido-oso', '') + '</span>';
  },
  listo(view, { I }) { teje(view, I); },
  medir(view, { I }) { const e = $('.env', view); if (!e || !e.dataset.tj) teje(view, I); },
  alAbrir(env, view) {
    const R = ($('.ph > .tj-tela', view) || {})._r; env.dataset.tj = '1'; if (!R) return;
    const n0 = Math.round(R.filas * INICIO), D = 1500; let t0 = 0;
    const paso = (t) => { if (!t0) t0 = t; const u = Math.min(1, (t - t0) / D), f = n0 + (R.filas - n0) * (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2); R.pinta(f); if (env.isConnected) aguja(env, R, f); if (u < 1) requestAnimationFrame(paso); };
    if (reducedMotion()) R.pinta(R.filas); else requestAnimationFrame(paso);
  },
  piezas: {
    lugares: ({ I }) => {
      const l = lugaresDe(I);
      return l.length ? tit('¿Dónde?') + '<div class="lugares n' + Math.min(3, l.length) + '">' + l.map((x) => '<article class="lugar rv"><div class="tj-fieltro"><i class="tj-bo"></i><i class="tj-bo d"></i><span class="lugar-il">' + ilustra(ilustraLugar(x)) + '</span><p class="lugar-t">' + esc(x.tipo || 'Lugar') + '</p>' + (x.nombre ? '<h3>' + esc(x.nombre) + '</h3>' : '') + (x.hora ? '<p class="lugar-h">' + esc(fmtTime(x.hora)) + '</p>' : '') +
        (x.direccion ? '<p class="lugar-d">' + esc(x.direccion) + '</p>' : '') + llegar(x) + '</div></article>').join('') + '</div>' : '';
    },
    itinerario: ({ I }) => { const l = actos(I); return l.length ? tit('Itinerario') + '<ol class="tj-puntos">' + l.map((x) => '<li class="rv"><i class="tj-bo"></i><b>' + esc(fmtTime(x.hora)) + '</b><span>' + esc(x.texto) + '</span></li>').join('') + '</ol>' : ''; }
  },
  sep(k) { return k % 2 ? '<canvas class="tj-tela tira" data-t="' + ((k - 1) / 2) % 3 + '" aria-hidden="true"></canvas>' : ''; },
  pie() { return '<canvas class="tj-tela pie" aria-hidden="true"></canvas><span class="tj-an co" aria-hidden="true">' + arte('tejido-conejo', '', ' loading="lazy"') + '</span><span class="tj-an os" aria-hidden="true">' + arte('tejido-oso', '', ' loading="lazy"') + '</span>'; }
};
