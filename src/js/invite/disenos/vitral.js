// Primera comunion "Vitral": la ventana se ilumina, se abre en dos hojas y deja luz de colores en la pared.
import { h1, kicker, fechaTres, fotoPortada, arte } from '../partes.js';
const { esc } = window.MN.util;

export default {
  id: 'vitral', t: [900, 2500],
  fuentes: ['Grenze Gotisch'],
  apertura({ I, G }) {
    return '<div class="vt-v" aria-hidden="true"><div class="vt-h vt-i"><i></i></div><div class="vt-h vt-d"><i></i></div></div><span class="vt-sol" aria-hidden="true"></span>' +
      '<button type="button" class="env-box vt-cinta" aria-label="Abrir la invitación"><span class="vt-ct">' +
      (G ? '<em>Para</em><b class="inv">' + esc(G.nombre) + '</b>' : '<em>' + esc(I.titulo || 'Estás invitado') + '</em><b>' + esc(I.nombres || '') + '</b>') + '</span></button><p class="env-hint">Toca para abrir</p>';
  },
  portada({ I, portada, color }) {
    return '<span class="vt-luz" aria-hidden="true">' + arte('vitral-luz-' + color, '') + '</span><div class="ph-in">' + (portada
      ? '<div class="vt-arco rv"><div class="vt-foto">' + fotoPortada(portada) + '</div>' + arte('vitral-arco-' + color, 'vt-marco') + '</div>'
      : '<div class="vt-rosa rv"><span class="vt-rayos"></span>' + arte('vitral-roseton-' + color, 'vt-ros') + '</div>') +
      '<div class="ph-tx">' + kicker(I) + h1(I, 13) + fechaTres(I) + '</div></div>';
  },
  sep(k, n, X, antes) { return n === 'fotos' || n === 'rsvp' || antes === 'fotos' ? '' : k % 2 ? '<span class="sep vt-joya rv" aria-hidden="true"><i></i><i></i><i></i></span>' : '<span class="sep vt-franja" aria-hidden="true"></span>'; },
  pie({ color }) { return arte('vitral-roseton-' + color, 'vt-pie rv', ' loading="lazy"'); }
};
