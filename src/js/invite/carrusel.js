// Carrusel de fotos de la invitacion. Estilos:
//  3d          fotos con profundidad; la del centro queda al frente
//  cinta       cinta de cine
//  tendedero   fotos instantaneas colgadas de un cordon (se mecen al deslizar)
//  baraja      montoncito de fotos: se avientan con el dedo
//  album       hojas que se voltean
//  cuadricula  todas a la vez
// Se desliza con el dedo o el raton, con flechas y con el teclado; al tocar la foto se abre en grande.
const MN = window.MN;
const { $, $$, esc, reducedMotion } = MN.util;
const { imgUrl } = MN.media;
const { lightbox } = MN.ui;
const ic = MN.ic;

const GIROS = [-4, 3, -2, 5, -5, 2.5, -3, 4];
const VACIA = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
const esArte = (f) => /^arte\//.test(f);
const lim = (v, a, b) => Math.max(a, Math.min(b, v));

export function carruselHtml(fotos, estilo) {
  const n = fotos.length;
  const foto = (f, i) => '<span class="cz-m"><img alt="" draggable="false" decoding="async" src="' + VACIA + '" data-src="' + esc(imgUrl(f, 900)) + '">' + (esArte(f) ? '<em class="cz-nota">Aqu\u00ed va tu foto</em>' : '') + '</span>';
  const boton = (f, i) => '<button type="button" class="cz-b" data-ph="' + i + '" aria-label="Ver foto ' + (i + 1) + ' de ' + n + ' en grande">' + foto(f, i) + '</button>';
  if (estilo === 'cuadricula' || n < 2) return '<div class="cz cz-cuadricula' + (n % 2 ? ' impar' : '') + '" data-cz="cuadricula">' + fotos.map((f, i) => '<figure class="cz-f rv" data-i="' + i + '">' + boton(f, i) + '</figure>').join('') + '</div>';
  return '<div class="cz cz-' + estilo + '" data-cz="' + estilo + '" role="region" aria-roledescription="carrusel" aria-label="Fotos" tabindex="-1"><div class="cz-pista">' +
    fotos.map((f, i) => '<figure class="cz-f" data-i="' + i + '" style="--r:' + GIROS[i % GIROS.length] + 'deg;--i:' + i + '">' + (estilo === 'tendedero' ? '<i class="cz-hilo" aria-hidden="true"></i>' : '') + boton(f, i) + '</figure>').join('') +
    '</div><div class="cz-ctl"><button type="button" class="cz-ant" aria-label="Foto anterior">' + ic('left') + '</button><span class="cz-n" aria-live="off">1 / ' + n + '</span><button type="button" class="cz-sig" aria-label="Foto siguiente">' + ic('right') + '</button>' +
    '<button type="button" class="cz-auto" aria-label="Pausar el paso de las fotos" hidden>' + ic('pause') + '</button></div></div>';
}

export function montarCarrusel(el, fotos) {
  const tipo = el.dataset.cz, pista = $('.cz-pista', el) || el;
  let figs = $$('.cz-f', el), i = 0, movio = false;
  const abrir = (k) => {
    const orden = figs.map((f) => +f.dataset.i).sort((a, b) => a - b);
    lightbox(orden.map((x) => ({ src: imgUrl(fotos[x], 2000) })), Math.max(0, orden.indexOf(k)), { label: 'Fotos' });
  };
  const cargar = (k) => {
    const f = figs[k], im = f && $('img[data-src]', f);
    if (!im) return;
    const u = im.dataset.src; let fallas = 0;
    im.onload = () => { f.classList.add('lista'); f.classList.toggle('ancha', im.naturalWidth > im.naturalHeight * 1.08); };
    im.onerror = () => { if (fallas++ < 2) setTimeout(() => { if (f.isConnected) im.src = u; }, fallas > 1 ? 2600 : 800); else quitar(f); };
    im.src = u; im.removeAttribute('data-src');
  };
  // Una foto que ya no existe (se borro de Drive) se quita del carrusel, despues de pedirla tres veces
  let quitar = (f) => { f.remove(); figs = figs.filter((x) => x !== f); if (!figs.length) { const s = el.closest('.isec'); if (s) s.hidden = true; } else pon(Math.min(i, figs.length - 1)); };
  let pon = () => {};

  if (tipo === 'cuadricula') {
    figs.forEach((f) => { $('.cz-b', f).onclick = () => abrir(+f.dataset.i); });
    cerca(el, () => figs.slice().forEach((f, k) => cargar(k)));
    return;
  }

  const nTx = $('.cz-n', el), bAuto = $('.cz-auto', el);
  const cerca2 = () => { const n = figs.length; [0, 1, -1, 2, -2, 3].forEach((d) => cargar(((i + d) % n + n) % n)); };
  const numero = () => { const x = +figs[i].dataset.i; return figs.filter((f) => +f.dataset.i <= x).length; };
  const cambia = (k) => {
    i = k; nTx.textContent = numero() + ' / ' + figs.length; cerca2();
    figs.forEach((f, x) => { const b = $('.cz-b', f); b.tabIndex = x === i ? 0 : -1; f.classList.toggle('es', x === i); if (x === i) f.removeAttribute('aria-hidden'); else f.setAttribute('aria-hidden', 'true'); });
  };
  let ir, medir = () => {};

  if (tipo === 'baraja' || tipo === 'album') {
    // ---- Fotos encimadas: la de arriba se avienta (baraja) o la hoja se voltea (album) ----
    const coloca = () => {
      const n = figs.length;
      figs.forEach((f, x) => {
        const k = tipo === 'album' ? x - i : ((x - i) % n + n) % n;
        f.style.setProperty('--k', lim(k, -1, 5)); f.style.zIndex = k < 0 ? n + k : n - k;
        f.classList.toggle('pasada', k < 0); f.classList.toggle('lejos', k > 3);
      });
    };
    pon = (k) => { cambia(k); coloca(); };
    const suelta = (f) => { f.style.transition = f.style.transform = ''; };
    let ocupado = false;
    ir = (k, dir) => {
      const n = figs.length; dir = dir || 1; k = (k % n + n) % n;
      if (ocupado || k === i) return;
      if (tipo === 'album' || reducedMotion()) { pon(k); return; }
      ocupado = true;
      const f = figs[dir > 0 ? i : k], ancho = el.clientWidth * 0.62 + f.offsetWidth * 0.6;
      if (dir > 0) {                                     // la de arriba sale volando y pasa al fondo
        f.style.transition = 'transform .36s cubic-bezier(.4,0,.7,.6)'; f.style.transform = 'translate(' + (-ancho) + 'px,-14px) rotate(-16deg)';
        setTimeout(() => { f.style.transition = 'none'; pon(k); f.style.transform = ''; void f.offsetWidth; suelta(f); ocupado = false; }, 360);
      } else {                                           // regresa la anterior
        f.style.transition = 'none'; f.style.transform = 'translate(' + (-ancho) + 'px,-14px) rotate(-16deg)'; void f.offsetWidth; pon(k);
        f.style.transition = 'transform .46s cubic-bezier(.2,.8,.2,1)'; f.style.transform = '';
        setTimeout(() => { suelta(f); ocupado = false; }, 470);
      }
    };
    let g = null;
    pista.addEventListener('pointerdown', (e) => { if (e.button || ocupado) return; movio = false; g = { x: e.clientX, y: e.clientY, t: performance.now(), dx: 0, id: e.pointerId, dir: 0 }; });
    pista.addEventListener('pointermove', (e) => {
      if (!g || e.pointerId !== g.id) return;
      g.dx = e.clientX - g.x; const dy = e.clientY - g.y;
      if (!movio) { if (Math.abs(g.dx) < 7 || Math.abs(dy) > Math.abs(g.dx)) return; movio = true; g.x += g.dx > 0 ? 7 : -7; g.dx = e.clientX - g.x; try { pista.setPointerCapture(e.pointerId); } catch (er) {} }
      if (tipo === 'baraja') { const f = figs[i]; f.style.transition = 'none'; f.style.transform = 'translate(' + g.dx + 'px,' + (dy * 0.35) + 'px) rotate(' + (g.dx * 0.06) + 'deg)'; return; }
      const w = pista.clientWidth * 0.9; g.dir = g.dx < 0 ? 1 : -1;
      const f = figs[g.dir > 0 ? i : i - 1]; if (!f || (g.dir > 0 && i === figs.length - 1)) return;
      if (g.f && g.f !== f) suelta(g.f); g.f = f;
      const a = g.dir > 0 ? lim(g.dx / w * 180, -178, 0) : lim(-180 + g.dx / w * 180, -180, 0);
      f.style.transition = 'none'; f.style.zIndex = figs.length + 2; f.style.opacity = 1; f.style.transform = 'rotateY(' + a + 'deg)';
    });
    const fin = () => {
      if (!g) return; const q = g; g = null; if (!movio) return;
      const rapido = Math.abs(q.dx) / Math.max(1, performance.now() - q.t) > 0.45, paso = Math.abs(q.dx) > 70 || (rapido && Math.abs(q.dx) > 24);
      if (tipo === 'album') { const f = q.f; if (f) { f.style.opacity = ''; void f.offsetWidth; suelta(f); } if (paso && f) pon(i + q.dir); else coloca(); return; }
      const f = figs[i]; f.style.transition = '';
      if (!paso) { suelta(f); return; }
      ocupado = true; const s = q.dx < 0 ? -1 : 1, lejos = el.clientWidth * 0.62 + f.offsetWidth * 0.6;
      f.style.transition = 'transform .28s ease-out'; f.style.transform = 'translate(' + s * lejos + 'px,-10px) rotate(' + s * 18 + 'deg)';
      setTimeout(() => { f.style.transition = 'none'; pon((i + 1) % figs.length); f.style.transform = ''; void f.offsetWidth; suelta(f); ocupado = false; }, 280);
    };
    pista.addEventListener('pointerup', fin); pista.addEventListener('pointercancel', fin);
    pista.addEventListener('click', (e) => {
      if (movio) { e.preventDefault(); e.stopPropagation(); movio = false; return; }
      const f = e.target.closest('.cz-f'); if (f) abrir(+figs[i].dataset.i);
    });
  } else {
    // ---- Fotos en fila: deslizamiento nativo y efectos segun la distancia al centro ----
    let g = null, paso = 1, base = 0, raf = 0, vel = 0, ultimo = 0, tw = 0, quieto = 0, tocando = false;
    medir = () => { if (!figs.length) return; paso = figs[1] ? figs[1].offsetLeft - figs[0].offsetLeft : pista.clientWidth; base = figs[0].offsetLeft + figs[0].offsetWidth / 2 - pista.clientWidth / 2; };
    const pinta = () => {
      raf = 0;
      const x = pista.scrollLeft, c = (x - base) / (paso || 1);
      figs.forEach((f, k) => {
        const d = lim(k - c, -3, 3), v = d.toFixed(3);
        if (f._d === v) return; f._d = v;
        f.style.setProperty('--d', v); f.style.setProperty('--a', Math.abs(d).toFixed(3)); f.style.zIndex = 40 - Math.round(Math.abs(d) * 10);
      });
      if (tipo === 'tendedero') { vel += (lim((x - ultimo) * 0.55, -13, 13) - vel) * 0.2; ultimo = x; pista.style.setProperty('--v', vel.toFixed(2) + 'deg'); if (Math.abs(vel) > 0.08) raf = requestAnimationFrame(pinta); else pista.style.setProperty('--v', '0deg'); }
      const n = lim(Math.round(c), 0, figs.length - 1);
      if (n !== i) cambia(n);
    };
    const pide = () => { if (!raf) raf = requestAnimationFrame(pinta); };
    const llega = (k) => base + paso * k;
    // Da la vuelta sin fin: cuando se detiene, las fotos se reacomodan para que siempre haya de los dos lados
    const recentra = () => {
      const n = figs.length, mid = n >> 1; let s = i - mid;
      if (n < 3 || !s) return;
      const resto = pista.scrollLeft - llega(i);
      figs = s > 0 ? figs.slice(s).concat(figs.slice(0, s)) : figs.slice(s).concat(figs.slice(0, s));
      figs.forEach((f, k) => { f.style.order = k; });
      i = mid; medir(); pista.scrollLeft = ultimo = llega(i) + resto; pinta();
    };
    const reposo = () => { clearTimeout(quieto); quieto = setTimeout(() => { if (tocando || g || tw) reposo(); else recentra(); }, 170); };
    // Algunos navegadores mueven la fila solos al cambiar el tamano de la pagina: si nadie la toco, regresa a su lugar
    let mano = 0;
    const marca = () => { mano = performance.now(); };
    ['pointerdown', 'touchstart', 'touchmove', 'wheel', 'keydown'].forEach((ev) => pista.addEventListener(ev, marca, { passive: true }));
    pista.addEventListener('scroll', () => {
      const t = performance.now();
      if (t - mano < 900) mano = t;
      else if (!tw && !g && !tocando && Math.abs(pista.scrollLeft - llega(i)) > paso * 0.9) { pista.scrollLeft = ultimo = llega(i); return; }
      pide(); reposo();
    }, { passive: true });
    pista.addEventListener('touchstart', () => { tocando = true; }, { passive: true });
    ['touchend', 'touchcancel'].forEach((ev) => pista.addEventListener(ev, (e) => { tocando = e.touches.length > 0; reposo(); }, { passive: true }));
    const desliza = (x, ms) => {
      cancelAnimationFrame(tw); tw = 0; const a = pista.scrollLeft, t0 = performance.now(); x = lim(x, 0, pista.scrollWidth - pista.clientWidth);
      // Al llegar se actualiza la foto actual en el acto: en telefonos lentos el aviso de "scroll" llega despues
      const llego = () => { tw = 0; pista.classList.remove('suelto'); marca(); pinta(); };
      if (reducedMotion() || Math.abs(x - a) < 2) { pista.scrollLeft = x; llego(); return; }
      pista.classList.add('suelto');
      const f = (t) => { const p = lim((t - t0) / ms, 0, 1); pista.scrollLeft = a + (x - a) * (1 - Math.pow(1 - p, 3)); if (p < 1) tw = requestAnimationFrame(f); else llego(); };
      tw = requestAnimationFrame(f);
    };
    pon = (k) => { medir(); pista.scrollLeft = llega(k); cambia(k); recentra(); pide(); };
    ir = (k) => {
      const n = figs.length;
      if (n > 2 && (k < 0 || k >= n)) { const d = k - i; recentra(); k = i + d; }
      k = (k % n + n) % n; medir(); desliza(llega(k), Math.min(1100, 520 + Math.abs(k - i) * 60));
    };
    // Con el raton tambien se arrastra
    pista.addEventListener('pointerdown', (e) => { movio = false; cancelAnimationFrame(tw); tw = 0; if (e.pointerType !== 'mouse') pista.classList.remove('suelto'); if (e.pointerType !== 'mouse' || e.button) return; medir(); g = { x: e.clientX, s: pista.scrollLeft, u: e.clientX, t: performance.now(), v: 0 }; });
    window.addEventListener('pointermove', (e) => {
      if (!g) return; const dx = e.clientX - g.x;
      if (!movio && Math.abs(dx) < 6) return; movio = true; pista.classList.add('suelto', 'arrastra');
      const t = performance.now(); g.v = (e.clientX - g.u) / Math.max(1, t - g.t); g.u = e.clientX; g.t = t; pista.scrollLeft = g.s - dx;
    });
    window.addEventListener('pointerup', () => { if (!g) return; const v = g.v; g = null; pista.classList.remove('arrastra'); if (movio) ir(lim(Math.round((pista.scrollLeft - base) / paso - v * 0.9), 0, figs.length - 1)); });
    pista.addEventListener('click', (e) => {
      if (movio) { e.preventDefault(); e.stopPropagation(); movio = false; return; }
      const f = e.target.closest('.cz-f'); if (!f) return;
      const k = figs.indexOf(f); if (k === i || tipo === 'cinta') abrir(+f.dataset.i); else ir(k);
    });
    pinta();
  }

  // ---- Controles, teclado y paso automatico (se detiene en cuanto la persona toca el carrusel) ----
  let auto = 0, sigue = !reducedMotion(), visible = false;
  const para = () => { clearInterval(auto); auto = 0; };
  const arranca = () => { para(); if (sigue && visible && figs.length > 1) auto = setInterval(() => { if (!document.hidden && !document.querySelector('.lb') && siguienteLista()) avanza(1); }, 4200); };
  // Con internet lento no pasa solo a una foto que todavia no llega
  const siguienteLista = () => { const f = figs[(i + 1) % figs.length]; return !!f && f.classList.contains('lista'); };
  const avanza = (d) => {
    const n = figs.length, k = i + d;
    if (tipo === 'album' && (k < 0 || k >= n)) { pon(k < 0 ? n - 1 : 0); return; }
    ir(k, d);
  };
  const alto = () => { if (!sigue) return; sigue = false; para(); pintaAuto(); };
  const pintaAuto = () => { bAuto.innerHTML = ic(sigue ? 'pause' : 'play'); bAuto.setAttribute('aria-label', sigue ? 'Pausar el paso de las fotos' : 'Pasar las fotos solas'); };
  $('.cz-ant', el).onclick = () => { alto(); avanza(-1); };
  $('.cz-sig', el).onclick = () => { alto(); avanza(1); };
  bAuto.hidden = reducedMotion(); bAuto.onclick = () => { sigue = !sigue; pintaAuto(); arranca(); if (sigue) avanza(1); };
  pista.addEventListener('pointerdown', alto); pista.addEventListener('wheel', alto, { passive: true });
  el.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault(); alto(); avanza(e.key === 'ArrowRight' ? 1 : -1);
    setTimeout(() => { if (el.contains(document.activeElement) && document.activeElement.closest('.cz-f')) { const b = $('.es .cz-b', el); if (b) b.focus({ preventScroll: true }); } }, 620);
  });
  pon(0);
  cerca(el, () => { cerca2(); });
  if ('IntersectionObserver' in window) new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; if (visible) arranca(); else para(); }, { threshold: 0.45 }).observe(el);
  if ('ResizeObserver' in window) { let w0 = 0; new ResizeObserver(() => { const w = el.clientWidth; if (w && w !== w0) { w0 = w; pon(i); } }).observe(el); } else window.addEventListener('resize', () => pon(i));
}

// Las fotos se empiezan a bajar cuando la persona se acerca al carrusel
function cerca(el, f) {
  if (!('IntersectionObserver' in window)) { f(); return; }
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); f(); } }, { rootMargin: '900px 0px' });
  io.observe(el);
}
