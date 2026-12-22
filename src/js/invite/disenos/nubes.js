// Baby shower "Nubes": papel recortado. Las nubes se abren, el globo sube y queda el cielo con la foto.
import { h1, kicker, fechaTres, fotoPortada, arte } from '../partes.js';
const { esc } = window.MN.util;

const cuelga = (x, l, que, k) => '<span class="nb-hilo" style="--x:' + x + ';--l:' + l + ';--k:' + k + '">' + que + '</span>';
const estrella = '<img class="nb-est" src="arte/nubes-estrella.webp" alt="" decoding="async">';

// Un nombre corto va en banderines, una letra en cada uno
function nombre(I) {
  const n = (I.nombres || '').trim();
  if (!/^\S{2,9}$/.test(n)) return h1(I, 11);
  const L = Array.from(n), m = (L.length - 1) / 2;
  return '<h1 class="ph-n nb-ban" aria-label="' + esc(n) + '" style="--n:' + L.length + '"><svg viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true"><path d="M0 1Q50 25 100 1"/></svg>' +
    L.map((c, i) => { const t = (i - m) / (m + 0.5); return '<span aria-hidden="true" style="--y:' + (1 - t * t).toFixed(3) + ';--g:' + (-t * 11).toFixed(1) + 'deg;--k:' + i + '"><b>' + esc(c) + '</b></span>'; }).join('') + '</h1>';
}

export default {
  id: 'nubes', t: [520, 2300],
  fuentes: ['DynaPuff'],
  apertura({ I, G, color }) {
    return '<span class="nb-cielo"></span>' + cuelga('9%', '13vh', arte('nubes-luna-' + color, 'nb-luna'), 0) + cuelga('78%', '9vh', estrella, 1) + cuelga('92%', '21vh', estrella, 2) + cuelga('58%', '4vh', estrella, 3) +
      arte('nubes-a-' + color, 'nb-n nb-i n1') + arte('nubes-b-' + color, 'nb-n nb-d n2') + arte('nubes-globo-' + color, 'nb-globo') + arte('nubes-b-' + color, 'nb-n nb-i n3') + arte('nubes-a-' + color, 'nb-n nb-d n4') +
      '<button type="button" class="env-box nb-mar" aria-label="Abrir la invitación"><span class="nb-tx">' +
      (G ? '<em>Para</em><b class="inv">' + esc(G.nombre) + '</b>' : '<em>' + esc(I.titulo || 'Estás invitado') + '</em><b>' + esc(I.nombres || '') + '</b>') + '<small>Toca para abrir</small></span></button>';
  },
  portada({ I, portada, color }) {
    return cuelga('5%', '11vh', arte('nubes-luna-' + color, 'nb-luna'), 0) + cuelga('84%', '14vh', estrella, 1) + cuelga('95%', '26vh', estrella, 2) +
      arte('nubes-a-' + color, 'nb-f f1') + arte('nubes-b-' + color, 'nb-f f2') + '<div class="ph-in">' + (portada
        ? '<div class="nb-aro rv"><div class="nb-foto">' + fotoPortada(portada) + '</div>' + arte('nubes-marco-' + color, 'nb-marco') + arte('nubes-globo-' + color, 'nb-vuela') + '</div>'
        : arte('nubes-globo-' + color, 'nb-solo rv')) +
      '<div class="ph-tx">' + kicker(I) + nombre(I) + fechaTres(I) + '</div></div><span class="nb-borde" aria-hidden="true"></span>';
  },
  sep(k, n, X, antes) {
    if (n === 'fotos' || n === 'rsvp' || antes === 'fotos') return '';
    return k % 2 ? '<span class="sep nb-sep" aria-hidden="true">' + cuelga('22%', '34px', estrella, 0) + cuelga('50%', '58px', arte('nubes-luna-' + X.color, 'nb-luna'), 1) + cuelga('78%', '40px', estrella, 2) + '</span>'
      : arte('nubes-' + (k % 4 ? 'a-' : 'b-') + X.color, 'sep nb-sepn rv', ' loading="lazy"');
  },
  pie({ color }) { return arte('nubes-globo-' + color, 'nb-pie rv', ' loading="lazy"'); }
};
