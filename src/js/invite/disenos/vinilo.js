// Boda "Vinilo": tornamesa de madera, la aguja baja y empieza la musica. Portada de disco de los setenta, lista de canciones y casetes.
import { h1, kicker, fechaTres, fotoPortada, arte, paraQuien, nombresHtml, fechaPartes } from '../partes.js';
import { lugaresDe, actos, llegar } from '../secciones.js';
import { tit } from '../estado.js';
const { esc, fmtTime } = window.MN.util;
const dos = (n) => ('0' + n).slice(-2);

// Disco: el reflejo se queda quieto y solo gira la etiqueta
const disco = (txt, cls) => '<span class="vn-disco ' + (cls || '') + '">' + arte('vinilo-disco', 'vn-d') + '<span class="vn-et"><span>' + txt + '</span></span><i class="vn-eje"></i></span>';
const etiqueta = (I) => '<em>Lado A</em><b data-fit>' + nombresHtml(I.nombres, 10) + '</b><small>' + (fechaPartes(I) ? fechaPartes(I).num : '33 rpm') + '</small>';

export default {
  id: 'vinilo', t: [2300, 3200], fuentes: ['Shrikhand', 'MN Ritmo', 'Archivo'],
  titulos: { Itinerario: 'Lista de canciones' },
  pre: () => ['vinilo-madera', 'vinilo-disco', 'vinilo-brazo'],
  apertura({ I, G }) {
    return '<p class="vn-nom" data-fit data-lin="2">' + nombresHtml(I.nombres, 16) + '</p><span class="vn-mesa">' + disco(etiqueta(I)) + arte('vinilo-brazo', 'vn-brazo') + '</span>' + (G ? '<p class="vn-nota"><small>Una canción para</small>' + esc(G.nombre) + '</p>' : '') +
      '<button type="button" class="env-box vn-play" aria-label="Abrir la invitación"><span></span></button><p class="env-hint">Ponle play</p>';
  },
  portada({ I, portada }) {
    return '<span class="vn-arcos" aria-hidden="true"><i></i>' + (portada ? '<span class="vn-foto">' + fotoPortada(portada) + '</span>' : disco(etiqueta(I))) + '</span><div class="ph-in"><div class="ph-tx">' + kicker(I) + h1(I, 11) + '</div>' + fechaTres(I) + '</div>';
  },
  piezas: {
    lugares: ({ I }) => {
      const l = lugaresDe(I);
      return l.length ? tit('¿Dónde?') + '<div class="lugares n' + Math.min(3, l.length) + '">' + l.map((x, i) => '<article class="lugar rv"><div class="vn-cas c' + (i % 3) + '"><div class="vn-cas-e"><p class="lugar-t">' + esc(x.tipo || 'Lugar') + '</p>' + (x.nombre ? '<h3>' + esc(x.nombre) + '</h3>' : '') + '<i class="vn-fr"></i></div><div class="vn-cas-v" aria-hidden="true"><i></i><b>' + (i % 2 ? 'B' : 'A') + '</b><i></i></div></div>' +
        (x.hora ? '<p class="lugar-h">' + esc(fmtTime(x.hora)) + '</p>' : '') + (x.direccion ? '<p class="lugar-d">' + esc(x.direccion) + '</p>' : '') + llegar(x) + '</article>').join('') + '</div>' : '';
    },
    itinerario: ({ I }) => {
      const l = actos(I), m = Math.ceil(l.length / 2), g = (t, a, k) => (a.length ? '<h3>' + t + '</h3><ol start="' + (k + 1) + '">' + a.map((x, i) => '<li class="rv"><i aria-hidden="true">' + dos(k + i + 1) + '</i><span>' + esc(x.texto) + '</span><b>' + esc(fmtTime(x.hora)) + '</b></li>').join('') + '</ol>' : '');
      return l.length ? tit('Itinerario') + '<div class="vn-lista">' + g('Lado A', l.slice(0, m), 0) + g('Lado B', l.slice(m), m) + '</div>' : '';
    }
  },
  sep(k) { return '<span class="vn-onda o' + (k % 3) + '" aria-hidden="true"><i></i><i></i><i></i></span>'; },
  pie({ I }) { return '<span class="vn-arcos pie" aria-hidden="true"><i></i>' + disco(etiqueta(I)) + '</span>'; }
};
