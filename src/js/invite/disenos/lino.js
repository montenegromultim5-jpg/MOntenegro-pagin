// Boda "Lino": minimalista. Luz de ventana con sombras de olivo sobre papel; una hoja de papel vegetal se levanta y deja leer los nombres.
import { kicker, fotoPortada, paraQuien, partesNombre, fechaPartes, fechaDeInv } from '../partes.js';
import { lugaresDe, actos, llegar, faltan, agenda } from '../secciones.js';
import { calendario } from '../partes.js';
import { tit } from '../estado.js';
const { esc, fmtTime } = window.MN.util;

const luz = (cls) => '<span class="ln-luz ' + (cls || '') + '" aria-hidden="true"><i class="b"></i><i class="a"></i><i class="v"></i></span>';
// Los nombres van en minusculas y alineados a la izquierda; la "&" acompana al segundo nombre
function nombres(I) {
  const p = partesNombre(I.nombres);
  return p.length > 1 ? '<span class="nm">' + esc(p[0]) + '</span> <span class="nm"><span class="nm-y">' + esc(p[1]) + '</span> ' + esc(p[2]) + '</span>' : p[0].split(/\s+/).map((x) => '<span class="nm">' + esc(x) + '</span>').join(' ');
}

export default {
  id: 'lino', t: [1000, 1800], fuentes: ['Instrument Serif', 'MN Lino'],
  pre: () => ['lino-ventana', 'lino-rama-a', 'lino-rama-b'],
  apertura({ I, G }) {
    return '<button type="button" class="env-box" aria-label="Abrir la invitación"><span class="ln-de"><small>' + (G ? 'para' : esc(I.titulo || 'estás invitado')) + '</small>' + (G ? paraQuien(I, G, 3) : '') + '</span></button><p class="env-hint">Toca para levantar la hoja</p>';
  },
  portada({ I, portada }) {
    const f = fechaPartes(I);
    return luz() + '<div class="ph-in">' + (portada ? '<div class="ln-foto rv">' + fotoPortada(portada) + '</div>' : '') + '<div class="ph-tx"><h1 class="ph-n" data-fit>' + nombres(I) + '</h1><div class="ln-pie">' + kicker(I) +
      (f ? '<p class="ln-f rv">' + f.semana + ' ' + f.dia + ' de ' + f.mes + (f.hora ? '<br>' + esc(f.hora) : '') + '<br>' + f.anio + '</p>' : '') + '</div></div></div>';
  },
  piezas: {
    fecha: ({ I }) => { const d = fechaDeInv(I); return d ? '<div class="ln-dos"><div>' + faltan('Faltan') + '</div><div>' + calendario(I) + agenda(d) + '</div></div>' : ''; },
    lugares: ({ I }) => {
      const l = lugaresDe(I);
      return l.length ? tit('¿Dónde?') + '<div class="lugares ln-lug">' + l.map((x) => '<article class="lugar rv"><p class="lugar-t">' + esc(x.tipo || 'Lugar') + (x.hora ? '<span>' + esc(fmtTime(x.hora)) + '</span>' : '') + '</p>' + (x.nombre ? '<h3>' + esc(x.nombre) + '</h3>' : '') + (x.direccion ? '<p class="lugar-d">' + esc(x.direccion) + '</p>' : '') + llegar(x) + '</article>').join('') + '</div>' : '';
    },
    itinerario: ({ I }) => { const l = actos(I); return l.length ? tit('Itinerario') + '<ol class="ln-it">' + l.map((x) => '<li class="rv"><b>' + esc(fmtTime(x.hora)) + '</b><span>' + esc(x.texto) + '</span></li>').join('') + '</ol>' : ''; },
    vestimenta: (X, P) => P.vestimenta(X).replace(/<span class="sec-il rv">[\s\S]*?<\/span>/, ''),
    regalos: (X, P) => P.regalos(X).replace(/<span class="sec-il rv">[\s\S]*?<\/span>/, ''),
    album: (X, P) => P.album(X).replace(/<span class="sec-il rv">[\s\S]*?<\/span>/, '')
  },
  sep(k, n) { return n === 'familia' || n === 'vestimenta' || n === 'rsvp' ? luz('sec' + (k % 2 ? ' inv2' : '')) : ''; },
  pie() { return luz('sec'); }
};
