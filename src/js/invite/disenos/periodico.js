// Boda "Periodico": la noticia en primera plana. El diario llega girando, se desdobla y trae cartelera, avisos y cupon para confirmar.
import { h1, kicker, fechaTres, fotoPortada, arte, fechaPartes, esPareja, partesNombre, nombresHtml, renglones, cap } from '../partes.js';
import { lugaresDe, actos, llegar } from '../secciones.js';
import { tit } from '../estado.js';
const { esc, fmtTime } = window.MN.util;

// "Centro, Capulhuac de Mirafuentes, Edo. Mex." -> "Capulhuac de Mirafuentes"
function ciudad(I) { const p = String((lugaresDe(I)[0] || {}).direccion || '').split(',').map((x) => x.trim()).filter(Boolean); return p.length > 1 ? p[p.length - 2] : ''; }
const larga = (f) => cap(f.semana) + ' ' + f.dia + ' de ' + f.mes + '<i> de ' + f.anio + '</i>';
const quien = (I) => partesNombre(I.nombres).map((x) => (x === '&' ? 'y' : x)).join(' ').replace(/ y (?=h?i(?![aeou]))/i, ' e ');
function cabeza(I, f) {
  return '<p class="pr-cab"><span>Edición especial</span><span>Precio: un abrazo</span></p><p class="pr-mas" aria-hidden="true">El Gran Día</p>' + (f ? '<p class="pr-fec" style="--l:' + ((ciudad(I) || 'Año I, número 1').length + f.semana.length + f.mes.length + 8) + '"><span>' + esc(ciudad(I) || 'Año I, número 1') + '</span><span>' + larga(f) + '</span></p>' : '');
}
function nota(I, f) {
  const l = lugaresDe(I)[0], p = esPareja(I.nombres), c = ciudad(I);
  return '<div class="pr-cols" lang="es"><p class="rv">' + (c ? '<b>' + esc(c) + '.</b> ' : '') + 'La noticia es oficial. ' + (f ? 'El ' + f.semana + ' ' + f.dia + ' de ' + f.mes + ' de ' + f.anio + (f.hora ? ', a las ' + esc(f.hora) + ',' : '') + ' ' : '') + esc(quien(I)) + (p ? ' reunirán' : ' reunirá') + ' a su familia y a sus amigos' + (l && l.nombre ? ' en ' + esc(l.nombre) : '') + '.</p>' +
    '<p class="rv">' + (p ? 'Los protagonistas' : 'Quien celebra') + (p ? ' prepararon' : ' preparó') + ' esta edición especial para contarte todos los detalles. Léela completa en las páginas que siguen y guarda la fecha.</p></div>';
}

export default {
  id: 'periodico', t: [1250, 1950], fuentes: ['Manufacturing Consent', 'MN Titular', 'Old Standard TT'],
  titulos: { Itinerario: 'Cartelera del día' },
  pre: () => ['periodico-copas'],
  apertura({ I, G }) {
    const f = fechaPartes(I);
    return '<i class="pr-rayos" aria-hidden="true"></i><div class="pr-hoja"><span class="pr-abajo" aria-hidden="true"></span><div class="pr-arriba">' + cabeza(I, f) + '<p class="pr-tit" data-fit>' + renglones(I.titulo || '¡Habrá fiesta!', 15).map((x) => '<span class="nm">' + esc(x) + '</span>').join(' ') + '</p><p class="pr-nom" data-fit>' + nombresHtml(I.nombres, 16) + '</p>' + arte('periodico-copas', 'pr-cop') +
      (G ? '<p class="pr-eti"><small>Ejemplar para</small>' + esc(G.nombre) + '</p>' : '') + '</div><button type="button" class="env-box" aria-label="Abrir la invitación"></button></div><p class="env-hint">Toca para leer la noticia</p>';
  },
  portada({ I, portada }) {
    const f = fechaPartes(I);
    return '<div class="ph-in">' + cabeza(I, f) + kicker(I) + h1(I, 16) + '<figure class="pr-fig rv">' + (portada ? '<span>' + fotoPortada(portada) + '</span>' : arte('periodico-copas', 'pr-gra')) + '</figure>' + fechaTres(I) + nota(I, f) + '</div>';
  },
  piezas: {
    frase: (X, P) => { const t = P.frase(X); return t ? arte('periodico-anillos', 'pr-il rv') + t : ''; },
    familia: (X, P) => { const t = P.familia(X); return t ? arte('periodico-campanas', 'pr-il rv', ' loading="lazy"') + t : ''; },
    lugares: ({ I }) => {
      const l = lugaresDe(I);
      return l.length ? tit('¿Dónde?') + '<div class="lugares n' + Math.min(3, l.length) + '">' + l.map((x) => '<article class="lugar rv"><p class="lugar-t">' + esc(x.tipo || 'Lugar') + '</p>' + (x.nombre ? '<h3>' + esc(x.nombre) + '</h3>' : '') + (x.hora ? '<p class="lugar-h">' + esc(fmtTime(x.hora)) + '</p>' : '') + (x.direccion ? '<p class="lugar-d">' + esc(x.direccion) + '</p>' : '') + llegar(x) + '</article>').join('') + '</div>' : '';
    },
    itinerario: ({ I }) => { const l = actos(I); return l.length ? tit('Itinerario') + '<ol class="pr-car">' + l.map((x) => '<li class="rv"><b>' + esc(fmtTime(x.hora)) + '</b><i aria-hidden="true"></i><span>' + esc(x.texto) + '</span></li>').join('') + '</ol>' : ''; },
    vestimenta: (X, P) => grabado(P.vestimenta(X), 'sombrero'),
    regalos: (X, P) => grabado(P.regalos(X), 'regalo'),
    album: (X, P) => grabado(P.album(X), 'camara'),
    rsvp: (X, P) => P.rsvp(X)
  },
  sep(k) { return '<span class="sep pr-reg' + (k % 2 ? ' dos' : '') + '" aria-hidden="true"></span>'; },
  pie() { return arte('periodico-pastel', 'pr-il rv', ' loading="lazy"'); }
};
// Cambia el dibujo de linea de la seccion por el grabado
const grabado = (h, n) => h.replace(/<span class="sec-il rv">[\s\S]*?<\/span>/, arte('periodico-' + n, 'pr-il rv', ' loading="lazy"'));
