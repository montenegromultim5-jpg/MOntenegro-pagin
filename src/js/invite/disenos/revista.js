// XV "Revista": una camara en la alfombra roja. Al tocarla dispara el flash y aparece la portada de la revista con el nombre, los titulares y su codigo de barras.
import { h1, kicker, fechaPartes, fotoPortada, arte, paraQuien, nombresHtml, renglones, cap, dos, ilustra, ilustraLugar } from '../partes.js';
import { lugaresDe, actos, llegar } from '../secciones.js';
import { anima, azar } from '../lienzo.js';
import { tit } from '../estado.js';
const { $, esc, fmtTime, reducedMotion } = window.MN.util;

const TIARA = { rojo: 'plata', negro: 'oro', rosa: 'plata' };

// Codigo de barras (EAN) con la fecha y la hora del evento
const LADO = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
function barras(I) {
  const f = fechaPartes(I), n = f ? '' + f.anio + dos(f.d.getMonth() + 1) + dos(f.dia) + (I.hora || '00:00').replace(/\D/g, '').slice(0, 4).padEnd(4, '0') : '150015001500';
  const neg = (s) => s.replace(/./g, (c) => (c === '1' ? '0' : '1')), b = '101' + n.slice(0, 6).replace(/\d/g, (c) => LADO[c]) + '01010' + n.slice(6).replace(/\d/g, (c) => neg(LADO[c])) + '101';
  let d = ''; for (let k = 0; k < b.length; k++) if (b[k] === '1') { const g = k < 3 || k > 91 || (k > 44 && k < 50); d += 'M' + (k + 8) + ' 4v' + (g ? 46 : 40) + 'h1v-' + (g ? 46 : 40) + 'z'; }
  return '<span class="re-barras" aria-hidden="true"><svg viewBox="0 0 111 62"><path d="' + d + '"/><text x="33" y="57">' + n.slice(0, 6) + '</text><text x="79" y="57">' + n.slice(6) + '</text></svg></span>';
}
// Titulares de la portada: salen de los datos de la invitacion
function titulares(I) {
  const f = fechaPartes(I), l = lugaresDe(I).filter((x) => x.nombre), a = actos(I).find((x) => /vals|baile|show/i.test(x.texto)), o = [], u = l[l.length - 1];
  if (f) o.push(['f', cap(f.semana) + ' ' + f.dia + ' de ' + f.mes, f.hora ? f.hora + ', ' + f.anio : String(f.anio)]);
  if (u) o.push(['', u.nombre, u.tipo && !/^lugar$/i.test(u.tipo) ? u.tipo : 'El lugar']);
  if (I.vestimenta) o.push(['', I.vestimenta, 'El look de la noche']); else if (a) o.push(['', a.texto, fmtTime(a.hora)]);
  return '<ul class="re-tit">' + o.slice(0, 3).map((x) => '<li class="' + x[0] + ' rv"><b>' + esc(x[1]) + '</b><span>' + esc(x[2]) + '</span></li>').join('') + '</ul>';
}

export default {
  id: 'revista', t: [560, 1700], fuentes: ['Rozha One', 'Archivo'],
  titulos: { Itinerario: 'En esta edición', Momentos: 'Sesión de fotos', 'Código de vestimenta': 'El look' },
  pre: (c) => ['revista-camara', 'revista-saten-' + c, 'revista-tiara-' + (TIARA[c] || 'plata')],
  apertura({ I, G }) {
    return '<span class="re-alf" aria-hidden="true"></span><canvas class="re-papa" aria-hidden="true"></canvas><button type="button" class="env-box re-cam" aria-label="Abrir la invitación">' + arte('revista-camara', '') + '<span class="re-iris">' + [0, 1, 2, 3, 4, 5, 6].map((k) => '<i style="--k:' + k + '"></i>').join('') + '</span><i class="re-dest"></i></button>' +
      '<p class="re-para"><small>' + (G ? 'En la lista de invitados' : esc(I.titulo || 'Estás invitado')) + '</small>' + (G ? paraQuien(I, G, 4) : '<b data-fit>' + nombresHtml(I.nombres, 12) + '</b>') + '</p><p class="env-hint">Toca la cámara</p><i class="re-flash" aria-hidden="true"></i>';
  },
  portada({ I, portada, color }) {
    const f = fechaPartes(I);
    return '<div class="re-fondo">' + (portada ? '<span class="re-eco" aria-hidden="true">' + fotoPortada(portada) + '</span>' + fotoPortada(portada, 're-pose') : '<span class="re-sat"></span>' + arte('revista-tiara-' + (TIARA[color] || 'plata'), 're-tia')) + '</div><div class="ph-in"><p class="re-ceja"><span>Edición única</span><span>' + (f ? cap(f.mes) + ' ' + f.anio : 'Edición especial') + '</span></p>' + h1(I, 9) + '<div class="re-bajo">' + kicker(I) + titulares(I) + barras(I) + '</div></div>';
  },
  // La foto empieza mas abajo cuanto mas ocupa el nombre, para no taparle la cabeza (casi siempre cerca del 12 % de la foto).
  // El hueco de arriba lo llena .re-eco: la orilla de la misma foto, estirada y desenfocada.
  medir(view) {
    const ph = $('.ph.con-foto', view), n = ph && $('.ph-n', ph); if (!n) return;
    const H = ph.clientHeight, p = n.offsetParent, b = n.offsetTop + n.offsetHeight + (p && p !== ph ? p.offsetTop : 0);
    ph.style.setProperty('--alto', H + 'px'); ph.style.setProperty('--baja', Math.round(Math.max(0, Math.min(H * 0.3, (b - H * 0.12) / 0.88))) + 'px');
  },
  listo(view) {
    const cv = $('.re-papa', view); if (!cv || reducedMotion()) return;
    const r = azar(3); let L = [], sig = 0.3;       // flashes chicos de los fotografos del fondo
    anima(cv, (c, w, h, t) => {
      if (t > sig && L.length < 3) { L.push({ x: (0.04 + r() * 0.92) * w, y: (0.08 + r() * 0.56) * h, s: 16 + r() * 34, t0: t }); sig = t + 0.25 + r() * 0.6; }
      L = L.filter((p) => t - p.t0 < 0.42);
      L.forEach((p) => {
        const u = (t - p.t0) / 0.42, a = Math.pow(1 - u, 1.6), R = p.s * 2.4, g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, R); g.addColorStop(0, 'rgba(255,255,255,' + a * 0.9 + ')'); g.addColorStop(0.18, 'rgba(226,234,255,' + a * 0.5 + ')'); g.addColorStop(1, 'rgba(200,214,255,0)');
        c.fillStyle = g; c.fillRect(p.x - R, p.y - R, R * 2, R * 2); c.globalAlpha = a; c.fillStyle = '#fff'; c.fillRect(p.x - p.s * 2, p.y - 0.7, p.s * 4, 1.4); c.fillRect(p.x - 0.7, p.y - p.s, 1.4, p.s * 2); c.globalAlpha = 1;
      });
    }, null, 2);
  },
  piezas: {
    lugares: ({ I }) => {
      const l = lugaresDe(I);
      return l.length ? tit('¿Dónde?') + '<div class="lugares n' + Math.min(3, l.length) + '">' + l.map((x, k) => '<article class="lugar rv"><div class="re-nota"><b class="re-num">' + (k + 1) + '</b><span class="lugar-il">' + ilustra(ilustraLugar(x)) + '</span><p class="lugar-t">' + esc(x.tipo || 'Lugar') + '</p>' + (x.nombre ? '<h3>' + esc(x.nombre) + '</h3>' : '') + (x.hora ? '<p class="lugar-h">' + esc(fmtTime(x.hora)) + '</p>' : '') +
        (x.direccion ? '<p class="lugar-d">' + esc(x.direccion) + '</p>' : '') + llegar(x) + '</div></article>').join('') + '</div>' : '';
    },
    itinerario: ({ I }) => { const l = actos(I); return l.length ? tit('Itinerario') + '<ol class="re-indice">' + l.map((x) => '<li class="rv"><b>' + esc(fmtTime(x.hora)) + '</b><span>' + esc(x.texto) + '</span></li>').join('') + '</ol>' : ''; }
  },
  sep(k, n, { I }) { return '<p class="re-folio" aria-hidden="true"><span>' + esc(renglones(I.nombres, 99).join(' ')) + '</span><span>' + (k * 2 + 1) + '</span></p>'; },
  pie({ I, color }) { return '<span class="re-sat"></span>' + arte('revista-tiara-' + (TIARA[color] || 'plata'), 're-tia', ' loading="lazy"') + barras(I); }
};
