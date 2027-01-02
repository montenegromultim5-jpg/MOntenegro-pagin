// Boda "Vuelo": ventanilla de avion sobre un mar de nubes, pase de abordar, tablero de salidas y etiquetas de equipaje.
import { h1, fotoPortada, paraQuien, partesNombre, esPareja, fechaPartes, nombresHtml, MESES, dos } from '../partes.js';
import { lugaresDe, actos, llegar } from '../secciones.js';
import { tit } from '../estado.js';
const { $, $$, esc, fmtTime, reducedMotion } = window.MN.util;

const sin = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const cod = (s) => esc(sin(s).replace(/[^a-z0-9]/gi, '').slice(0, 3).toUpperCase());
// Codigos del boleto: CAM -> AND (pareja) o XIM -> 12JUN (una persona)
function ruta(I) { const p = partesNombre(I.nombres).filter((x) => !/^(&|y)$/i.test(x)), f = fechaPartes(I); return [cod(p[0]), esPareja(I.nombres) ? cod(p[1]) : f ? f.dia + sin(f.mes).slice(0, 3).toUpperCase() : 'FTA']; }
const avion = (cls) => '<svg class="vj-av ' + (cls || '') + '" viewBox="0 0 64 64" aria-hidden="true"><path fill="currentColor" d="M61 32c0-2.4-3.6-4.3-8-4.3H39.6L24.4 5.2h-5.6l7.4 22.5H13.5L8.3 20H3.2l3.6 12-3.6 12h5.1l5.2-7.7h12.7l-7.4 22.5h5.6l15.2-22.5H53c4.4 0 8-1.9 8-4.3z"/></svg>';
const barras = (t) => { let x = 0, h = '', s = 7; for (const c of sin(t) + 'MN2027') { s = (s * 31 + c.charCodeAt(0)) % 9973; for (let k = 0; k < 4; k++) { const w = 1 + ((s >> (k * 2)) & 3) * 0.9; h += '<rect x="' + x.toFixed(1) + '" width="' + w.toFixed(1) + '" height="40"/>'; x += w + 1 + ((s >> (k + 3)) & 1) * 1.4; } } return '<svg class="vj-bar" viewBox="0 0 ' + x.toFixed(0) + ' 40" preserveAspectRatio="none" fill="currentColor" aria-hidden="true">' + h + '</svg>'; };
// Dibujo de seguridad como el de los pasaportes: muchas vueltas de una misma curva
function guilloche(R, r, d, n, cls) { let p = ''; for (let i = 0; i <= n; i++) { const t = (i / n) * Math.PI * 2 * r, a = 200 + (R - r) * Math.cos(t / r) * 1 + d * Math.cos(((R - r) / r) * t / r * 7), b = 200 + (R - r) * Math.sin(t / r) - d * Math.sin(((R - r) / r) * t / r * 7); p += (i ? 'L' : 'M') + a.toFixed(1) + ' ' + b.toFixed(1); } return '<svg class="vj-gui ' + cls + '" viewBox="0 0 400 400" fill="none" stroke="currentColor" stroke-width=".7" aria-hidden="true"><path d="' + p + 'Z"/><path transform="rotate(7 200 200) scale(.82) translate(44 44)" d="' + p + 'Z"/></svg>'; }
const dato = (k, v, cls) => (v ? '<div' + (cls ? ' class="' + cls + '"' : '') + '><dt>' + k + '</dt><dd>' + esc(v) + '</dd></div>' : '');

export default {
  id: 'viaje', t: [1350, 2200], fuentes: ['B612 Mono', 'MN Tablero'],
  titulos: { Itinerario: 'Itinerario de vuelo', 'Confirma tu asistencia': 'Haz tu check-in' },
  pre: (c) => ['viaje-cabina-' + (innerWidth / innerHeight <= 0.58 ? 'v' : 'h'), 'viaje-nubes-' + c, 'viaje-persiana'],
  apertura({ I, G }) {
    const r = ruta(I);
    return '<span class="vj-cab"><span class="vj-vano"><i class="vj-per"></i><button type="button" class="env-box" aria-label="Abrir la invitación"><span><em>' + (G ? 'Pasajero' : esc(I.titulo || 'Estás invitado')) + '</em>' + (G ? paraQuien(I, G, 4) : '<b data-fit>' + nombresHtml(I.nombres, 10) + '</b>') + '<small>' + r[0] + avion() + r[1] + '</small></span></button></span><i class="vj-pared"></i></span><p class="env-hint">Toca para subir la persiana</p>';
  },
  portada({ I, G, portada }) {
    const r = ruta(I), f = fechaPartes(I);
    return '<span class="vj-cielo" aria-hidden="true"><i class="n1"></i><i class="n2"></i><b>' + avion() + '</b></span><div class="ph-in"><article class="vj-pase rv' + (I.titulo ? ' cs' : '') + (String(I.nombres || '').length > 20 ? ' lg' : '') + '"><div class="vj-p1"><p class="vj-cab1"><span>Pase de abordar</span>' + avion() + '</p>' + (portada ? '<div class="vj-foto">' + fotoPortada(portada) + '</div>' : '') +
      '<div class="vj-cu">' + guilloche(118, 33, 46, 900, 'g1') + '<p class="vj-ruta"><b>' + r[0] + '</b><span><i></i>' + avion() + '<i></i></span><b>' + r[1] + '</b></p>' + h1(I, 14).replace(' rv', '') + (f ? '<dl class="vj-d">' + dato('Fecha', dos(f.dia) + ' ' + f.mes.slice(0, 3).toUpperCase() + ' ' + f.anio) + dato('Hora', f.hora) + '<div><dt>Día</dt><dd>' + f.semana.slice(0, 3) + '<span class="vj-r">' + f.semana.slice(3) + '</span></dd></div>' + dato('Clase', 'PRIMERA', 'vj-cl') + '</dl>' : '') + '</div>' +
      (I.titulo ? '<p class="vj-sello" aria-label="' + esc(I.titulo) + '"><span>' + esc(I.titulo) + '</span></p>' : '') + '</div><div class="vj-p2"><dl class="vj-d">' + (G ? dato('Pasajero', G.nombre, 'an') : dato('Pasajero', 'INVITADO ESPECIAL', 'an')) + (G && G.pases ? dato('Asientos', String(G.pases)) : '') + (G && G.mesa ? dato('Mesa', String(G.mesa)) : '') + '</dl>' + barras(I.nombres) + '</div></article></div>';
  },
  // Las letras del tablero se voltean cuando cambia el numero
  listo(view) { if (reducedMotion() || !window.MutationObserver) return; $$('[data-cd]', view).forEach((b) => { new MutationObserver(() => { b.classList.remove('gira'); void b.offsetWidth; b.classList.add('gira'); }).observe(b, { childList: true, characterData: true, subtree: true }); }); },
  piezas: {
    frase: (X, P) => { const t = P.frase(X); return t ? '<div class="vj-hoja rv">' + guilloche(118, 33, 46, 900, 'g2') + '<span class="vj-visa a" aria-hidden="true">' + ruta(X.I)[0] + '<i>Salida</i></span><span class="vj-visa b" aria-hidden="true">' + ruta(X.I)[1] + '<i>Llegada</i></span>' + t.replace(' rv', '') + '</div>' : ''; },
    lugares: ({ I }) => {
      const l = lugaresDe(I);
      return l.length ? tit('¿Dónde?') + '<div class="lugares n' + Math.min(3, l.length) + '">' + l.map((x, i) => '<article class="lugar rv"><div class="vj-eti"><p class="vj-eti-c">' + (l.length > 1 ? 'Destino ' + (i + 1) : 'Destino') + '</p><p class="vj-eti-k" aria-hidden="true">' + cod((x.nombre || x.tipo).replace(/^(sal[o\u00f3]n|jard[i\u00ed]n|parroquia de|templo de|la|el|los|las|san|santa)\s+/i, '')) + '</p><p class="lugar-t">' + esc(x.tipo || 'Lugar') + (x.hora ? ', ' + esc(fmtTime(x.hora)) : '') + '</p>' + (x.nombre ? '<h3>' + esc(x.nombre) + '</h3>' : '') + (x.direccion ? '<p class="lugar-d">' + esc(x.direccion) + '</p>' : '') + llegar(x) + barras(x.nombre || 'MN') + '</div></article>').join('') + '</div>' : '';
    },
    itinerario: ({ I }) => { const l = actos(I); return l.length ? tit('Itinerario') + '<div class="vj-tab rv"><p class="vj-tab-c" aria-hidden="true"><span>Hora</span><span>Actividad</span></p><ol>' + l.map((x) => '<li><b>' + esc(fmtTime(x.hora)) + '</b><span>' + esc(x.texto) + '</span></li>').join('') + '</ol><p class="vj-tab-p">Todos los vuelos salen en horario</p></div>' : ''; }
  },
  sep(k) { return '<svg class="sep vj-vuelo' + (k % 2 ? ' vv' : '') + '" viewBox="0 0 320 70" fill="none" aria-hidden="true"><path d="M4 60C70 62 92 8 160 20s70 40 112 22" stroke="currentColor" stroke-width="2" stroke-dasharray="2 8" stroke-linecap="round"/><g transform="translate(274 25) rotate(-26) scale(.5)" fill="currentColor"><path d="M61 32c0-2.4-3.6-4.3-8-4.3H39.6L24.4 5.2h-5.6l7.4 22.5H13.5L8.3 20H3.2l3.6 12-3.6 12h5.1l5.2-7.7h12.7l-7.4 22.5h5.6l15.2-22.5H53c4.4 0 8-1.9 8-4.3z"/></g></svg>'; },
  pie() { return '<span class="vj-cielo pie" aria-hidden="true"><i class="n1"></i><b>' + avion() + '</b></span>'; }
};
