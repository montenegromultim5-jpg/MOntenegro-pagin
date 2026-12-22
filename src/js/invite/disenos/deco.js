// Graduacion "Art deco": puertas de elevador en laca y oro, reflectores y marquesina de cine con focos.
import { h1, kicker, fechaTres, fotoPortada, arte, paraQuien, nombresHtml, esPareja } from '../partes.js';
const { esc } = window.MN.util;

const birrete = (cls) => '<span class="dc-bir ' + (cls || '') + '" aria-hidden="true">' + arte('deco-birrete', 'dc-b') + arte('deco-borla', 'dc-bo') + '</span>';

export default {
  id: 'deco', t: [760, 2300],
  fuentes: ['MN Marquesina', 'Poiret One', 'MN Compas'],
  apertura({ I, G }) {
    return '<div class="dc-asc" aria-hidden="true"><span class="dc-h dc-i"></span><span class="dc-h dc-d"></span><span class="dc-muro dc-mi"></span><span class="dc-muro dc-md"></span></div>' +
      '<button type="button" class="env-box dc-med" aria-label="Abrir la invitación"><span class="dc-mt"><em>' + esc(G ? 'Para' : I.titulo || 'Estás invitado') + '</em>' + (G ? paraQuien(I, G, 4) : '<b data-fit' + (esPareja(I.nombres) ? ' class="par"' : '') + '>' + nombresHtml(I.nombres, 12) + '</b>') + '</span></button><p class="env-hint">Toca para abrir</p>';
  },
  portada({ I, portada }) {
    return '<span class="dc-luces" aria-hidden="true"><i></i><i></i></span><div class="ph-in">' + (portada
      ? '<div class="dc-marco rv"><div class="dc-foto">' + fotoPortada(portada) + '</div>' + arte('deco-marco', 'dc-mar') + birrete('esq') + '</div>'
      : '<div class="dc-sol rv"><i></i>' + birrete() + '</div>') +
      '<div class="ph-tx"><div class="dc-marq rv"><i class="dc-f1"></i><i class="dc-f2"></i><div class="dc-caja">' + kicker(I).replace(' rv', '') + h1(I, 11).replace(' rv', '') + '</div></div>' + fechaTres(I) + '</div></div>';
  },
  sep(k, n, X, antes) { return n === 'fotos' || antes === 'fotos' ? '' : arte('deco-abanico', 'sep dc-sep rv', ' loading="lazy"'); },
  pie() { return birrete('pie rv'); }
};
