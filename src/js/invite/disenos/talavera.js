// Bautizo "Talavera": pared de azulejos que se voltean, arco pintado y paloma con ramita de olivo.
import { h1, kicker, fechaTres, fotoPortada, arte } from '../partes.js';
const { esc } = window.MN.util;

export default {
  id: 'talavera', t: [420, 1900],
  fuentes: ['MN Rosal'],
  apertura({ I, G, color }) {
    const W = innerWidth, H = innerHeight, m = Math.max(86, Math.min(150, W / Math.max(3, Math.round(W / 118)))), c = Math.ceil(W / m), f = Math.ceil(H / (W / c)) + 1;
    let t = '';
    for (let y = 0; y < f; y++) for (let x = 0; x < c; x++) {
      const d = Math.hypot(x + 0.5 - c / 2, (y + 0.5) - H / (W / c) / 2);
      t += '<i class="' + ((x + y) % 2 ? 'az-c' : 'az-a') + '" style="--d:' + Math.round(d * 95) + 'ms"></i>';
    }
    return '<div class="az" style="grid-template-columns:repeat(' + c + ',1fr);--m:' + (W / c).toFixed(2) + 'px">' + t + '</div>' +
      '<button type="button" class="env-box tv-placa" aria-label="Abrir la invitación"><span class="tv-pl">' + arte('talavera-flor-' + color, 'e1') + arte('talavera-flor-' + color, 'e2') + arte('talavera-flor-' + color, 'e3') + arte('talavera-flor-' + color, 'e4') +
      (G ? '<em>Para</em><b class="inv">' + esc(G.nombre) + '</b>' : '<em>' + esc(I.titulo || 'Estás invitado') + '</em><b>' + esc(I.nombres || '') + '</b>') + '<small>Toca para abrir</small></span></button>';
  },
  portada({ I, portada, color }) {
    const paloma = arte('talavera-paloma-' + color, 'tv-paloma');
    return '<div class="ph-in">' + (portada
      ? '<div class="tv-arco rv"><div class="tv-luz">' + fotoPortada(portada) + '</div>' + arte('talavera-arco-' + color, 'tv-marco') + paloma + '</div><div class="ph-tx">' + kicker(I) + h1(I, 12) + fechaTres(I) + '</div>'
      : '<div class="tv-arco">' + arte('talavera-arco-' + color, 'tv-marco rv') + '<div class="tv-in">' + paloma + kicker(I) + h1(I, 9) + fechaTres(I) + '</div></div>') + '</div><span class="tv-zoclo" aria-hidden="true"></span>';
  },
  sep(k, n, X, antes) { return n === 'fotos' || n === 'rsvp' || antes === 'fotos' ? '' : k % 2 ? '<span class="sep tv-flor rv" aria-hidden="true"></span>' : '<span class="sep tv-cenefa" aria-hidden="true"></span>'; },
  pie({ color }) { return arte('talavera-paloma-' + color, 'tv-pie rv', ' loading="lazy"'); }
};
