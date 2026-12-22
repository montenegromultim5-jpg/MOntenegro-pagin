// Boda "Botanica": sobre a pantalla completa con sello de lacre, ramos en acuarela y letra de caligrafia.
import { h1, kicker, fechaTres, fotoPortada, arte, paraQuien } from '../partes.js';
const { esc } = window.MN.util;

export default {
  id: 'botanica', t: [760, 2000],
  fuentes: ['WindSong', 'MN Fina'],
  apertura({ I, G, color, sello }) {
    return '<div class="sb"><div class="sb-dentro"></div>' +
      '<svg class="sb-f sb-lados" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0L52 50 0 100Z"/><path d="M100 0L48 50 100 100Z"/></svg>' +
      '<svg class="sb-f sb-bajo" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 100V92L45.5 45.5Q50 41 54.5 45.5L100 92V100Z"/></svg>' +
      '<div class="sb-tapa"><svg class="sb-f" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0H100V7L54.5 54Q50 58.5 45.5 54L0 7Z"/><path class="sb-filo" d="M0 5L45.8 52.2Q50 56.3 54.2 52.2L100 5"/></svg></div>' +
      '<p class="sb-para">' + (G ? '<span>Para</span>' + paraQuien(I, G) : '<span>' + esc(I.titulo || 'Estás invitado') + '</span>') + '</p>' +
      arte('botanica-ramita-' + color, 'sb-ramita') +
      '<button type="button" class="env-box sb-sello" aria-label="Abrir la invitación">' + arte('lacre-' + color, 'sb-lacre') + '<span class="sb-ini' + (sello.length > 3 ? ' largo' : '') + '">' + esc(sello) + '</span></button>' +
      '<p class="env-hint">Toca el sello para abrir</p></div>';
  },
  portada({ I, portada, color }) {
    return arte('botanica-ramo-a-' + color, 'bt-a') + arte('botanica-ramo-b-' + color, 'bt-b') +
      '<div class="ph-in">' + (portada ? '<div class="bt-arco rv">' + fotoPortada(portada) + '</div>' : '') + '<div class="ph-tx">' + kicker(I) + h1(I, 14) + fechaTres(I) + '</div></div>';
  },
  sep(k, n, { color }) {
    if (n === 'fotos' || n === 'rsvp') return '';
    return k % 2 ? arte('botanica-ramita-' + color, 'sep sep-ramita rv', ' loading="lazy" width="900" height="240"') : '<span class="sep sep-hoja rv" aria-hidden="true"></span>';
  },
  pie({ color }) { return arte('botanica-ramo-b-' + color, 'bt-pie', ' loading="lazy"') + arte('botanica-ramita-' + color, 'sep-ramita rv', ' loading="lazy" width="900" height="240"'); }
};
