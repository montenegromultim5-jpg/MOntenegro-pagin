// Boda "Arena y mar": los nombres escritos en la arena y una ola que los cubre al abrir.
import { h1, kicker, fechaTres, fotoPortada, arte, paraQuien, partesNombre, esPareja, cap } from '../partes.js';
import { relieve } from '../relieve.js';
import { lugaresDe, llegar } from '../secciones.js';
import { tit } from '../estado.js';
const { $, esc, fmtTime } = window.MN.util;

const TINTA = { turquesa: [[255, 246, 226], [104, 70, 34]], atardecer: [[255, 240, 228], [122, 62, 50]], noche: [[178, 203, 242], [5, 9, 26]] };
const olas = (cls) => '<span class="pl-agua ' + cls + '" aria-hidden="true"><i class="pl-ob"></i><i class="pl-oa"></i></span>';
const corazon = (c, w, h) => { const s = Math.min(w, h), x = w / 2, y = h / 2; c.lineWidth = s * 0.042; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(x, y + s * 0.44); c.bezierCurveTo(x - s * 0.62, y + s * 0.06, x - s * 0.5, y - s * 0.46, x - s * 0.17, y - s * 0.42); c.bezierCurveTo(x - s * 0.06, y - s * 0.41, x + s * 0.01, y - s * 0.33, x + s * 0.02, y - s * 0.2); c.bezierCurveTo(x + s * 0.06, y - s * 0.42, x + s * 0.52, y - s * 0.52, x + s * 0.49, y - s * 0.1); c.bezierCurveTo(x + s * 0.46, y + s * 0.14, x + s * 0.2, y + s * 0.3, x - s * 0.02, y + s * 0.5); c.stroke(); };
function escribe(view, X) {
  const [luz, sombra] = TINTA[X.color] || TINTA.turquesa, o = { alto: -1, r: 1.5, orilla: 0.8, f: 2.5, fondo: 0.2, grano: 0.24, luz, sombra }; if (X.color === 'noche') Object.assign(o, { f: 3.6, orilla: 1.1 });
  const a = $('.pl-esc b', view), n = $('.ph-n', view);
  if (a) relieve(a, Object.assign({}, o, a.classList.contains('pl-cor') ? { dibuja: corazon, r: 2.2, f: 3.2 } : {}));
  if (n) relieve(n, o);
}

export default {
  id: 'playa', t: [1250, 2900], fuentes: ['Covered By Your Grace'],
  titulos: { Itinerario: 'El plan del día' },
  pre: (c) => ['playa-arena-' + c, 'playa-ola-a-' + c],
  apertura({ I, G }) {
    const p = partesNombre(I.nombres).filter((x) => !/^(&|y)$/i.test(x)).map((x) => x.charAt(0).toUpperCase());
    return '<span class="pl-arena" aria-hidden="true"></span>' + arte('mar-estrella', 'pl-c1') + arte('mar-caracol', 'pl-c2') +
      '<button type="button" class="env-box pl-esc" aria-label="Abrir la invitación"><span>' + (G ? '<em>Para</em>' + paraQuien(I, G, 3) : '<b class="pl-cor">' + p.slice(0, 2).map((x) => '<span class="nm">' + esc(x) + '</span>').join('<span class="nm-y">+</span>') + '</b>') + '</span></button>' +
      '<p class="env-hint">Toca y deja que llegue la ola</p>' + olas('pl-sube');
  },
  portada({ I, portada }) {
    return olas('pl-orilla') + '<div class="ph-in">' + (portada ? '<div class="pl-foto rv"><span>' + fotoPortada(portada) + '</span>' + arte('mar-estrella', 'pl-e') + '</div>' : arte('mar-concha-rosa', 'pl-con rv')) +
      '<div class="ph-tx">' + kicker(I) + h1(I, 11).replace(/(class="nm-y">)(&amp;|&|y)</gi, '$1+<') + fechaTres(I) + '</div></div>' + (portada ? '' : arte('mar-caracol', 'pl-c3')) + arte('mar-concha-crema', 'pl-c4');
  },
  listo: escribe, medir: escribe,
  piezas: {
    lugares: ({ I }) => {
      const l = lugaresDe(I);
      return l.length ? tit('¿Dónde?') + '<div class="lugares n' + Math.min(3, l.length) + '">' + l.map((x, i) => '<article class="lugar rv' + (i % 2 ? ' izq' : '') + '"><h3 class="pl-tabla"><span>' + esc(x.nombre || x.tipo) + '</span></h3><p class="lugar-h">' + esc([cap(x.nombre ? x.tipo || '' : ''), x.hora ? fmtTime(x.hora) : ''].filter(Boolean).join(', ')) + '</p>' +
        (x.direccion ? '<p class="lugar-d">' + esc(x.direccion) + '</p>' : '') + llegar(x) + '</article>').join('') + '</div>' : '';
    }
  },
  sep(k, n, X, antes) { return n === 'fecha' || antes === 'fecha' ? '' : k % 2 ? arte(k % 4 === 1 ? 'mar-estrella' : 'mar-concha-rosa', 'pl-s ' + (k % 4 === 1 ? 'der' : 'izq'), ' loading="lazy"') : ''; },
  pie({ I }) { return olas('pl-fin') + (esPareja(I.nombres) ? arte('mar-concha-crema', 'pl-con pie rv') : arte('mar-estrella', 'pl-con pie rv')); }
};
