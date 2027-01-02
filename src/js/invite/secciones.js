// Contenido de los disenos nuevos. Cada pieza es el interior de una seccion; el diseno decide el orden (D.orden),
// los separadores (D.sep) y como se ve. Tambien puede cambiar una pieza por la suya (D.piezas) usando las de aqui.
import { E, tit } from './estado.js';
import { lineas, safeUrl, esPareja, fechaDeInv, calendario, ilustra, ilustraLugar } from './partes.js';
import { gcalLink, mapLink } from './comun.js';
import { rsvpHtml } from './rsvp.js';
import { bancoHtml } from './clasica.js';
import { carruselHtml } from './carrusel.js';
const MN = window.MN;
const { esc, fmtTime } = MN.util;
const ic = MN.ic;

export const ORDEN = ['frase', 'invitado', 'fecha', 'familia', 'fotos', 'lugares', 'itinerario', 'vestimenta', 'regalos', 'album', 'rsvp'];
const color = (c) => /^#[0-9a-f]{3,8}$/i.test(c);
// #MarianaYEmiliano: si no cabe, se parte entre palabras
const etiqueta = (t) => '<p class="tag rv">' + esc(t).replace(/([a-z\u00e0-\u00ff0-9])(?=[A-Z\u00c0-\u00dd])/g, '$1<wbr>') + '</p>';
const tonos = (l) => (l.length ? '<div class="tonos rv" aria-hidden="true">' + l.map((c, i) => (l.length > 5 && i === Math.ceil(l.length / 2) ? '<i></i>' : '') + '<span style="--t:' + c + '"></span>').join('') + '</div>' : '');

// Cuenta regresiva y botones para guardar la fecha
export const faltan = (k) => '<p class="cd-k rv">' + (k || 'Faltan') + '</p><div class="cd rv" aria-live="off"><div><b data-cd="d">0</b><span>días</span></div><div><b data-cd="h">0</b><span>horas</span></div><div><b data-cd="m">0</b><span>min</span></div><div><b data-cd="s">0</b><span>seg</span></div></div><p class="cd-msg rv" hidden></p>';
export const agenda = (d) => '<div class="inv-btns rv"><a class="ibtn" target="_blank" rel="noopener" href="' + esc(gcalLink(d)) + '">' + ic('calendar') + 'Google Calendar</a><button type="button" class="ibtn ghost" data-ics>' + ic('download') + 'Calendario del teléfono</button></div>';
export const lugaresDe = (I) => (Array.isArray(I.lugares) ? I.lugares : []).filter((x) => x && (x.nombre || x.direccion));
export const actos = (I) => (Array.isArray(I.itinerario) ? I.itinerario : []).filter((x) => x && x.texto);
export const llegar = (x, t) => '<a class="ibtn" target="_blank" rel="noopener" href="' + esc(mapLink(x)) + '">' + ic('pin') + (t || 'Cómo llegar') + '</a>';

export const PIEZAS = {
  frase: ({ I }) => (I.frase ? '<p class="frase rv">' + esc(I.frase).split('\n').map((l) => (l.trim() ? '<span class="ln">' + l + '</span>' : '<br>')).join('') + '</p>' : ''),
  invitado: ({ G }) => (G ? '<div class="pase rv"><p class="pase-k">Esta invitación es para</p><p class="pase-n">' + esc(G.nombre) + '</p>' +
    (G.pases || G.mesa ? '<p class="pase-d">' + (G.pases ? '<span><b>' + (+G.pases) + '</b> ' + (+G.pases === 1 ? 'lugar reservado' : 'lugares reservados') + '</span>' : '') + (G.mesa ? '<span>Mesa <b>' + esc(G.mesa) + '</b></span>' : '') + '</p>' : '') + '</div>' : ''),
  fecha: ({ I }) => {
    const d = fechaDeInv(I); if (!d) return '';
    return calendario(I) + '<div class="falta">' + faltan() + agenda(d) + '</div>';
  },
  familia: ({ I }) => {
    const a = lineas(I.padres), b = lineas(I.padrinos); if (!a.length && !b.length) return '';
    const g = (t, l) => (l.length ? '<div class="fam-b rv"><h3>' + esc(t) + '</h3>' + l.map((x) => '<p>' + esc(x) + '</p>').join('') + '</div>' : '');
    return '<div class="fam">' + g(I.padresTitulo || 'Con la bendición de', a) + g(I.padrinosTitulo || (esPareja(I.nombres) ? 'Nuestros padrinos' : 'Mis padrinos'), b) + '</div>';
  },
  fotos: ({ I, D, fotos, carrusel }) => (fotos.length ? tit(esc(I.fotosTitulo || (esPareja(I.nombres) ? 'Nuestra historia' : 'Momentos'))) + '<div class="rv">' + carruselHtml(fotos, carrusel) + '</div>' : ''),
  lugares: ({ I }) => {
    const l = lugaresDe(I);
    return l.length ? tit('¿Dónde?') + '<div class="lugares n' + Math.min(3, l.length) + '">' + l.map((x) => '<article class="lugar rv"><span class="lugar-il">' + ilustra(ilustraLugar(x)) + '</span><div class="lugar-tx"><p class="lugar-t">' + esc(x.tipo || 'Lugar') + '</p>' +
      (x.hora ? '<p class="lugar-h">' + esc(fmtTime(x.hora)) + '</p>' : '') + (x.nombre ? '<h3>' + esc(x.nombre) + '</h3>' : '') + (x.direccion ? '<p class="lugar-d">' + esc(x.direccion) + '</p>' : '') +
      llegar(x) + '</div></article>').join('') + '</div>' : '';
  },
  itinerario: ({ I }) => {
    const l = actos(I);
    return l.length ? tit('Itinerario') + '<ol class="prog">' + l.map((x) => '<li class="rv"><b>' + esc(fmtTime(x.hora)) + '</b><i aria-hidden="true"></i><span>' + esc(x.texto) + '</span></li>').join('') + '</ol>' : '';
  },
  vestimenta: ({ I }) => (I.vestimenta ? '<span class="sec-il rv">' + ilustra('gala') + '</span>' + tit('Código de vestimenta') + '<p class="grande rv">' + esc(I.vestimenta) + '</p>' + (I.vestimentaNota ? '<p class="rv">' + esc(I.vestimentaNota) + '</p>' : '') +
    tonos((I.colores || []).filter(color)) : ''),
  regalos: ({ I }) => {
    const r = I.regalos || {}, e = (r.enlaces || []).filter((x) => x && safeUrl(x.url)), b = r.banco || {};
    return r.texto || e.length || b.clabe || b.cuenta ? '<span class="sec-il rv">' + ilustra('regalo') + '</span>' + tit('Mesa de regalos') + (r.texto ? '<p class="rv">' + esc(r.texto) + '</p>' : '') +
      (e.length ? '<div class="inv-btns rv">' + e.map((x) => '<a class="ibtn" target="_blank" rel="noopener" href="' + esc(safeUrl(x.url)) + '">' + esc(x.nombre || 'Ver mesa de regalos') + '</a>').join('') + '</div>' : '') + bancoHtml(b) : '';
  },
  album: ({ I }) => (I.eventoFotos ? '<span class="sec-il rv">' + ilustra('camara') + '</span>' + tit('Comparte tus fotos') + '<p class="rv">El día del evento sube aquí las fotos y videos que tomes. Todos los veremos en un mismo álbum.</p><div class="inv-btns rv"><a class="ibtn" data-upload href="#">' + ic('upload') + 'Subir mis fotos</a></div>' + (I.hashtag ? etiqueta(I.hashtag) : '')
    : I.hashtag ? '<p class="cd-k rv">Comparte en redes con</p>' + etiqueta(I.hashtag) : ''),
  rsvp: ({ I }) => (I.rsvp && I.rsvp.activo ? rsvpHtml() : '')
};

export function secciones(X) {
  const D = E.D, orden = D.orden || ORDEN;
  let h = '', k = 0, antes = '';
  orden.forEach((n) => {
    const t = ((D.piezas && D.piezas[n]) || PIEZAS[n])(X, PIEZAS); if (!t) return;
    const s = k && D.sep ? D.sep(k, n, X, antes) : '';
    h += '<section class="isec s-' + n + '">' + (s || '') + '<div class="isec-in"' + (n === 'rsvp' ? ' data-rs' : '') + '>' + t + '</div></section>';
    k++; antes = n;
  });
  return h;
}
