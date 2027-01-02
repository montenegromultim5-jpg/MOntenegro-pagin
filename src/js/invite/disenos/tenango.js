// Boda "Bordado": manta de algodon con animales y flores bordados. Abre con un bastidor que se acerca hasta pasar por el.
import { h1, kicker, fechaTres, fotoPortada, arte, paraQuien, nombresHtml } from '../partes.js';
import { bordado } from '../relieve.js';
const { $, esc } = window.MN.util;

const HILOS = { color: ['#c2203f', '#e06a22', '#2f7a45', '#1f5fa8', '#7a3c92', '#d9437c'], noche: ['#ea3f60', '#f58a30', '#58b86c', '#4a97e0', '#b674d6', '#f27fb1'], azul: ['#163a78', '#2b5ca6'], rojo: ['#a3122c', '#c22844'] };
const pal = (c) => (c === 'noche' ? 'color' : c);
const flores = (cls, c) => '<span class="tn-fl ' + cls + '" aria-hidden="true">' + [1, 2, 3].map((n) => arte('tenango-flor' + n + '-' + pal(c), 'f' + n)).join('') + '</span>';
const hilvan = '<svg class="tn-hil" viewBox="0 0 400 400" fill="none" aria-hidden="true"><circle cx="200" cy="200" r="192"/></svg>';
function borda(view, X) { const o = { colores: HILOS[X.color] || HILOS.color }, a = $('.tn-tx b', view), n = $('.ph-n', view); if (a) bordado(a, Object.assign({ paso: 1.9 }, o)); if (n) bordado(n, o); }

export default {
  id: 'tenango', t: [1000, 1900], fuentes: ['Caprasimo', 'MN Hilo'],
  pre: (c) => ['tenango-aro', 'tenango-aves-' + pal(c)],
  apertura({ I, G, color }) {
    return '<span class="tn-bas">' + hilvan + '<span class="tn-tx"><em>' + (G ? 'Para' : esc(I.titulo || 'Estás invitado')) + '</em>' + (G ? paraQuien(I, G, 4) : '<b data-fit>' + nombresHtml(I.nombres, 12) + '</b>') + flores('', color) + '</span>' + arte('tenango-aro', 'tn-aro') + '<button type="button" class="env-box" aria-label="Abrir la invitación"></button></span><p class="env-hint">Toca el bastidor</p>';
  },
  portada({ I, portada, color }) {
    const p = pal(color);
    return (portada ? '' : arte('tenango-aves-' + p, 'tn-aves')) + '<div class="ph-in">' + (portada ? '<div class="tn-marco rv"><span>' + fotoPortada(portada) + '</span>' + arte('tenango-aro', 'tn-aro') + flores('esq', color) + '</div>' : '') +
      '<div class="ph-tx">' + kicker(I) + h1(I, 11) + fechaTres(I) + '</div></div>' + arte('tenango-venados-' + p, 'tn-ven') + '<span class="tn-tira" aria-hidden="true"></span>';
  },
  listo: borda, medir: borda,
  sep(k, n, X, antes) { return k % 2 === 0 && n !== 'rsvp' ? '<span class="tn-tira rv" aria-hidden="true"></span>' : ''; },
  pie({ color }) { return arte('tenango-venados-' + pal(color), 'tn-ven pie', ' loading="lazy"'); }
};
