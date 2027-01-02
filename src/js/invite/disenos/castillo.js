// XV "Castillo": libro de cuento. La tapa se abre y el castillo de papel se levanta capa por capa; cada seccion es un capitulo.
import { h1, kicker, fechaTres, fotoPortada, arte, paraQuien, nombresHtml, ilustra, ilustraLugar } from '../partes.js';
import { lugaresDe, actos, llegar } from '../secciones.js';
import { tit } from '../estado.js';
const { esc, fmtTime } = window.MN.util;

const castillo = (c, cls) => '<span class="cs-cast ' + (cls || '') + '" aria-hidden="true">' + ['a', 'b', 'c', 'd'].map((k) => arte('castillo-' + k + '-' + c, 'cs-c ' + k)).join('') + '</span>';
const nubes = '<span class="cs-nubes" aria-hidden="true">' + [1, 2, 3].map((n) => arte('castillo-nube', 'n' + n)).join('') + '</span>';

export default {
  id: 'castillo', t: [1500, 2500], fuentes: ['MN Cuento', 'MN Pluma'],
  titulos: { Itinerario: 'La gran noche', 'Código de vestimenta': 'Cómo vestir', 'Comparte tus fotos': 'Guarda el recuerdo' },
  pre: (c) => ['castillo-tapa-' + c, 'castillo-b-' + c, 'castillo-c-' + c],
  apertura({ I, G, color }) {
    return nubes + '<button type="button" class="env-box cs-libro" aria-label="Abrir la invitación"><span class="cs-hoja"><i>Había una vez…</i></span><span class="cs-tapa">' + arte('castillo-tapa-' + color, 'cs-t') + '<span class="cs-tt"><em>' + esc(I.titulo || 'Un cuento') + '</em><b data-fit>' + nombresHtml(I.nombres, 11) + '</b>' + (G ? '<small>Un cuento para</small>' + paraQuien(I, G, 3) : '') + '</span></span></button><p class="env-hint">Abre el libro</p>';
  },
  portada({ I, portada, color }) {
    return nubes + '<div class="ph-in"><div class="ph-tx">' + kicker(I) + h1(I, 12) + fechaTres(I) + '</div>' + (portada ? '<div class="cs-foto rv"><span>' + fotoPortada(portada) + '</span></div>' : '') + '</div><span class="cs-esc" aria-hidden="true">' + arte('castillo-libro-' + color, 'cs-lb') + castillo(color) + '</span>';
  },
  piezas: {
    lugares: ({ I }) => {
      const l = lugaresDe(I);
      return l.length ? tit('¿Dónde?') + '<div class="lugares n' + Math.min(3, l.length) + '">' + l.map((x) => '<article class="lugar rv"><div class="cs-torre"><span class="lugar-il">' + ilustra(ilustraLugar(x)) + '</span><p class="lugar-t">' + esc(x.tipo || 'Lugar') + '</p>' + (x.nombre ? '<h3>' + esc(x.nombre) + '</h3>' : '') + (x.hora ? '<p class="lugar-h">' + esc(fmtTime(x.hora)) + '</p>' : '') +
        (x.direccion ? '<p class="lugar-d">' + esc(x.direccion) + '</p>' : '') + llegar(x) + '</div></article>').join('') + '</div>' : '';
    },
    itinerario: ({ I }) => { const l = actos(I); return l.length ? tit('Itinerario') + '<ol class="cs-ban">' + l.map((x) => '<li class="rv"><b>' + esc(fmtTime(x.hora)) + '</b><span>' + esc(x.texto) + '</span></li>').join('') + '</ol>' : ''; }
  },
  sep(k) { return k % 2 ? arte('castillo-filo', 'sep cs-filo rv', ' loading="lazy"') : ''; },
  pie({ color }) { return '<p class="cs-fin">…y la historia continúa</p>' + castillo(color, 'pie'); }
};
