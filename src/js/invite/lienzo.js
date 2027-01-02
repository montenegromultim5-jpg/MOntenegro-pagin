// Dibujo animado en un <canvas>: cuida la nitidez, el tamano, y se detiene cuando no se ve o si el telefono pide menos movimiento.
// pinta(c, w, h, t): c = contexto en pixeles CSS, t = segundos. medir(w, h) se llama al empezar y cuando cambia el tamano.
const { reducedMotion } = window.MN.util;
export function anima(cv, pinta, medir, max) {
  const c = cv.getContext('2d'); if (!c) return;
  let w = 0, h = 0, raf = 0, ve = true, t0 = 0;
  const talla = () => {
    const r = Math.min(max || 2, window.devicePixelRatio || 1); w = cv.clientWidth; h = cv.clientHeight; if (!w || !h) return;
    cv.width = Math.round(w * r); cv.height = Math.round(h * r); c.setTransform(r, 0, 0, r, 0, 0); if (medir) medir(w, h);
  };
  const paso = (t) => {
    raf = 0; if (!cv.isConnected) return; if (!t0) t0 = t;
    if (cv.clientWidth !== w || cv.clientHeight !== h) talla();
    if (w && h) { c.clearRect(0, 0, w, h); pinta(c, w, h, (t - t0) / 1000); }
    if (!reducedMotion() && ve && !document.hidden) raf = requestAnimationFrame(paso);
  };
  const sigue = () => { if (!raf) raf = requestAnimationFrame(paso); };
  if ('IntersectionObserver' in window) new IntersectionObserver((e) => { ve = e[e.length - 1].isIntersecting; if (ve) sigue(); }).observe(cv);
  document.addEventListener('visibilitychange', () => { if (cv.isConnected && !document.hidden && ve) sigue(); });
  sigue();
}
// Numeros al azar que siempre salen iguales (para que el cielo o las luces no cambien en cada vuelta)
export const azar = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
