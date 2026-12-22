// Aniversario "Album": album de piel con estampado dorado; adentro, fotos pegadas, flor prensada, sello y letra a mano.
import { h1, fechaPartes, fotoPortada, arte, cap, iniciales, nombresHtml, paraQuien } from '../partes.js';
const { esc } = window.MN.util;

const esquinas = '<i class="al-esq a"></i><i class="al-esq b"></i><i class="al-esq c"></i><i class="al-esq d"></i>';
const cinta = (cls) => '<span class="al-cinta ' + (cls || '') + '" aria-hidden="true"></span>';

// Matasellos con la fecha del evento
function matasellos(I) {
  const f = fechaPartes(I); if (!f) return '';
  const id = 'ms' + f.num.replace(/\D/g, '');
  return '<svg class="al-mata" viewBox="0 0 190 104" fill="none" stroke="currentColor" aria-hidden="true"><circle cx="52" cy="52" r="47" stroke-width="2.4"/><circle cx="52" cy="52" r="31" stroke-width="1.4"/>' +
    '<path d="M102 26q11-9 22 0t22 0 22 0 22 0M104 43q11-9 22 0t22 0 22 0 22 0M104 60q11-9 22 0t22 0 22 0 22 0M102 77q11-9 22 0t22 0 22 0 22 0" stroke-width="2.2"/>' +
    '<path id="' + id + 'a" d="M15 52a37 37 0 0 1 74 0"/><path id="' + id + 'b" d="M11 52a41 41 0 0 0 82 0"/><g fill="currentColor" stroke="none" font-family="Courier Prime, monospace" font-weight="700" text-anchor="middle"><text font-size="11" letter-spacing="1.6"><textPath href="#' + id + 'a" startOffset="50%">' + f.mes.toUpperCase() + '</textPath></text><text font-size="11" letter-spacing="2.4"><textPath href="#' + id + 'b" startOffset="50%">' + f.anio + '</textPath></text><text x="52" y="61" font-size="27">' + f.dia + '</text></g></svg>';
}
const timbre = (I) => '<span class="al-timbre" aria-hidden="true"><span>' + arte('album-flor', '') + '<b>' + esc(iniciales(I)) + '</b></span></span>';

export default {
  id: 'album', t: [380, 1750],
  fuentes: ['MN Antigua', 'Homemade Apple', 'Courier Prime'],
  apertura({ I, G }) {
    return '<div class="al-libro"><div class="al-tapa"><span class="al-lomo"></span><span class="al-marco"></span><button type="button" class="env-box al-tit" aria-label="Abrir la invitación"><span class="al-tx"><em>' + esc(G ? 'Para' : I.titulo || 'Nuestra historia') + '</em>' +
      (G ? paraQuien(I, G, 4) : '<b data-fit>' + nombresHtml(I.nombres, 10) + '</b>') + '<i></i></span></button><p class="env-hint">Toca para abrir</p></div><span class="al-guarda"></span></div>';
  },
  portada({ I, portada }) {
    const f = fechaPartes(I), t = I.titulo ? '<p class="ph-k rv"><span>' + esc(I.titulo) + '</span></p>' : '';
    return '<div class="ph-in">' + (portada
      ? '<div class="al-hoja rv"><div class="al-foto">' + fotoPortada(portada) + '</div>' + esquinas + '<span class="al-correo">' + timbre(I) + matasellos(I) + '</span>' + arte('album-flor', 'al-flor') + cinta('f') + '</div>'
      : '<div class="al-ramo rv">' + arte('album-flor', 'al-flor') + cinta('f') + '<span class="al-correo">' + timbre(I) + matasellos(I) + '</span></div>') +
      '<div class="ph-tx">' + t + h1(I, 11) + (f ? '<p class="al-fecha rv">' + cap(f.semana) + ' ' + f.dia + ' de ' + f.mes + ' de ' + f.anio + (f.hora ? '<br>' + esc(f.hora) : '') + '</p>' : '') + '</div></div>';
  },
  sep(k, n, X, antes) { return n === 'fotos' || antes === 'fotos' ? '' : '<span class="sep al-canto" aria-hidden="true"></span>'; },
  pie() { return '<span class="al-pief rv">' + arte('album-flor', '', ' loading="lazy"') + cinta('f') + '</span>'; }
};
