// Cumpleanos "Papel picado": cartel de feria con letras de madera; el papel picado se levanta y cae confeti.
import { h1, kicker, fechaPartes, fotoPortada, arte, cap } from '../partes.js';
import { confetti } from '../rsvp.js';
const { esc, reducedMotion } = window.MN.util;

const hojas = (n, s) => { let h = ''; for (let i = 0; i < n; i++) h += '<i class="p' + (1 + (i * 3 + s) % 4) + ' c' + (1 + (i * 5 + s * 3) % 8) + '"></i>'; return h; };
const tira = (cls, ancho, s) => '<span class="fp-tira ' + (cls || '') + '" aria-hidden="true">' + hojas(Math.ceil(innerWidth / ancho) + 1, s) + '</span>';
// La edad sale del titulo o del nombre ("Celebremos mis 50", "Mateo cumple 3")
function edad(I) { const m = /(^|\D)(\d{1,3})(?=\D|$)/.exec((I.titulo || '') + ' ' + (I.nombres || '') + ' ' + (I.sello || '')); return m ? m[2] : ''; }
function fecha(I) {
  const f = fechaPartes(I); if (!f) return '';
  return '<p class="fp-fecha rv"><span>' + cap(f.semana) + '</span><b>' + f.dia + ' <i>de</i> ' + f.mes + '</b>' + (f.hora ? '<span>' + esc(f.hora) + '</span>' : '') + '</p>';
}

export default {
  id: 'fiesta', t: [420, 1900],
  fuentes: ['MN Losa', 'Bahiana'],
  apertura({ I, G }) {
    const W = innerWidth, a = Math.max(128, Math.min(200, W / 2.7)), n = Math.ceil(W / a) + 1, f = Math.ceil(innerHeight / (a * 0.62)) + 1;
    let t = '';
    for (let k = 0; k < f; k++) t += '<span class="fp-fila" style="--k:' + k + ';--r:' + (f - k) + ';--a:' + a.toFixed(0) + 'px;z-index:' + (f - k) + '"><span class="fp-tira">' + hojas(n, k) + '</span></span>';
    return '<span class="fp-fondo"></span><span class="fp-cortina" aria-hidden="true">' + t + '</span><button type="button" class="env-box fp-boleto" aria-label="Abrir la invitación"><span class="fp-bo"><em>' +
      (G ? 'Invitación para' : '¡Estás invitado!') + '</em><b' + (G ? ' class="inv"' : '') + '>' + esc(G ? G.nombre : I.nombres || '') + '</b><small>Toca para abrir</small></span></button>';
  },
  portada({ I, portada }) {
    const n = edad(I);
    return '<span class="fp-rayos" aria-hidden="true"></span>' + tira('t1', 104, 1) + tira('t2', 104, 6) + '<div class="ph-in"><div class="fp-cartel">' + (portada
      ? '<div class="fp-foto rv">' + fotoPortada(portada) + (n ? '<span class="fp-edad" aria-hidden="true"><b>' + n + '</b></span>' : '') + '</div>'
      : '<div class="fp-arte rv">' + (n ? '<b class="fp-num" aria-hidden="true">' + n + '</b>' : '') + arte('fiesta-pinata', n ? 'fp-pin chica' : 'fp-pin') + '</div>') +
      '<div class="ph-tx">' + kicker(I) + h1(I, 11) + fecha(I) + '</div></div></div>';
  },
  sep(k, n, X, antes) { return n === 'fotos' || n === 'rsvp' || n === 'itinerario' || antes === 'fotos' || antes === 'itinerario' ? '' : '<span class="sep fp-regla rv" aria-hidden="true"><i></i></span>'; },
  alAbrir() { if (!reducedMotion()) setTimeout(confetti, 700); },
  listo(view) {
    // Una tira de papel picado cuelga arriba de cada seccion de color
    view.querySelectorAll('.dn-main > .s-fotos, .dn-main > .s-rsvp, .dn-main > .s-itinerario').forEach((s, k) => s.insertAdjacentHTML('afterbegin', tira('cuelga', 104, k + 2)));
  },
  pie() { return arte('fiesta-pinata', 'fp-pie rv', ' loading="lazy"'); }
};
