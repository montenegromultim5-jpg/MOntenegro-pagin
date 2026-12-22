// XV anos "Gala": cortina de saten que se abre, letras doradas y mariposas que aletean.
import { h1, kicker, fechaTres, fotoPortada, paraQuien, nombresHtml } from '../partes.js';
const { $, $$, esc } = window.MN.util;

// x, y: posicion; s: tamano; r: giro; t: segundos por aleteo; clase extra
const mariposa = (x, y, s, r, t, cls) => '<span class="mp' + (cls ? ' ' + cls : '') + '" aria-hidden="true" style="--x:' + x + ';--y:' + y + ';--s:' + s + ';--g:' + r + 'deg;--t:' + t + 's"><span class="mp-v"><span class="mp-c"><i></i><i></i></span></span></span>';

export default {
  id: 'gala', t: [620, 2100],
  fuentes: ['Imperial Script', 'Bodoni Moda'],
  apertura({ I, G, sello }) {
    return '<div class="tl-l tl-i"></div><div class="tl-l tl-d"></div>' +
      '<div class="gl-c"><p class="gl-para">' + (G ? '<span>Para</span>' + paraQuien(I, G, 2) : '<span>' + esc(I.titulo || 'Estás invitado') + '</span>') + '</p>' +
      '<button type="button" class="env-box gl-med" aria-label="Abrir la invitación"><span class="gl-aro"></span><span class="gl-xv oro' + (sello.length > 2 ? ' largo' : '') + '">' + esc(sello) + '</span></button><p class="gl-nom oro" data-fit>' + nombresHtml(I.nombres, 18) + '</p></div>' +
      mariposa('8%', '7%', '92px', -24, 0.9, 'v1') + mariposa('74%', '13%', '70px', 22, 0.7, 'v2') + mariposa('66%', '77%', '108px', 12, 1.1, 'v3') + mariposa('9%', '82%', '60px', -14, 0.8, 'v4') +
      '<p class="env-hint">Toca para abrir</p>';
  },
  portada({ I, portada, sello }) {
    return '<div class="gl-fondo"></div>' + (portada ? '<div class="gl-foto">' + fotoPortada(portada) + '</div>' : '') +
      '<div class="ph-in">' + (portada ? '<span class="gl-hueco"></span>' : '') + '<div class="ph-tx">' + kicker(I) + '<div class="gl-n">' + (portada ? '' : '<span class="gl-num oro rv" aria-hidden="true">' + esc(sello) + '</span>') + h1(I, 11) + '</div>' + fechaTres(I) + '</div></div>' +
      (portada ? mariposa('7%', '52%', '74px', -22, 0.8, 'p1') + mariposa('79%', '45%', '56px', 24, 0.65, 'p2') + mariposa('5%', '90%', '58px', -12, 1, 'p3')
        : mariposa('6%', '20%', '96px', -24, 0.9, 'p1') + mariposa('74%', '15%', '62px', 26, 0.65, 'p2') + mariposa('76%', '71%', '104px', 14, 1.1, 'p3') + mariposa('11%', '79%', '58px', -12, 0.75, 'p4'));
  },
  sep(k, n) {
    if (n === 'fotos' || n === 'rsvp') return '';
    return '<span class="sep gl-sep rv" aria-hidden="true">' + (k % 2 ? mariposa('50%', '50%', '46px', 0, 0.9, 'p0') : '<b></b>') + '</span>';
  },
  pie() { return '<div class="gl-fondo"></div>' + mariposa('14%', '14%', '76px', -20, 0.9, 'p1') + mariposa('78%', '5%', '54px', 20, 0.7, 'p2'); },
  // Las mariposas salen volando, cada una por su lado
  alAbrir(env) {
    $$('.mp', env).forEach((m, i) => {
      const a = [-2.45, -0.85, -0.45, -2.75][i % 4], d = Math.max(innerWidth, innerHeight) * 0.95;
      m.style.transition = 'transform 1.7s cubic-bezier(.3,.05,.6,1) ' + i * 60 + 'ms, opacity .5s 1.25s';
      m.style.transform = 'translate(' + Math.round(Math.cos(a) * d) + 'px,' + Math.round(Math.sin(a) * d) + 'px) rotate(' + (a < -1.57 ? -58 : 58) + 'deg) scale(1.7)'; m.style.opacity = 0;
      m.style.setProperty('--t', '.16s');
    });
  }
};
