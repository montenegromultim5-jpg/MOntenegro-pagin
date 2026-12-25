// Fotos completas en renglones parejos y en orden: galeria del cliente, album de invitados y fotos recibidas del panel.
// Cada celda trae data-r (ancho entre alto). Los renglones van de lado a lado, con un alto parecido al ideal, y ninguna
// foto se recorta. Devuelve la funcion que acomoda: se llama al agregar o quitar celdas.
// escala: cuanto mas grandes que lo normal, o una funcion que da el alto ideal segun el ancho y el numero de renglon
export function renglones(caja, escala) {
  let W = 0, turno = 0;
  const acomoda = () => {
    W = caja.clientWidth; if (!W) return;
    // En telefono el alto ideal deja tres fotos verticales o dos horizontales por renglon
    const g = parseFloat(getComputedStyle(caja).columnGap) || 0, alIdeal = typeof escala === 'function' ? escala : () => (W < 600 ? W * .515 : 130 + W * .12) * (escala || 1);
    let fila = [], suma = 0, n = 0, ideal = alIdeal(W, 0);
    const alto = (n, s) => (W - 1 - g * (n - 1)) / s;
    const cierra = (h) => { fila.forEach((c) => { c.style.width = (c.dataset.r * h).toFixed(2) + 'px'; c.style.height = Math.round(h) + 'px'; }); fila = []; suma = 0; ideal = alIdeal(W, ++n); };
    Array.from(caja.children).forEach((c) => {
      const r = +c.dataset.r; if (!r) return;
      // Se cierra el renglon si sin esta foto queda mas cerca del alto ideal que con ella
      if (fila.length) { const con = alto(fila.length + 1, suma + r); if (con < ideal && con * alto(fila.length, suma) < ideal * ideal) cierra(alto(fila.length, suma)); }
      fila.push(c); suma += r;
    });
    // El ultimo renglon solo se estira si le falta poco para llenarse
    if (fila.length) { const h = alto(fila.length, suma); cierra(h > ideal * 1.25 ? ideal : h); }
  };
  // Si la medida guardada no coincide con la foto real, manda la foto
  caja.addEventListener('load', (e) => {
    const c = e.target.closest('[data-r]'), r = e.target.naturalWidth / e.target.naturalHeight;
    if (!c || !(r > 0) || Math.abs(r / c.dataset.r - 1) < .02) return;
    c.dataset.r = r.toFixed(4); clearTimeout(turno); turno = setTimeout(acomoda, 80);
  }, true);
  if (window.ResizeObserver) new ResizeObserver(() => { if (caja.clientWidth && caja.clientWidth !== W) acomoda(); }).observe(caja);
  return acomoda;
}
// Proporcion de un archivo de la lista; si todavia no se conoce se supone una foto vertical y se corrige al cargar
export const forma = (f) => (f.w > 0 && f.h > 0 ? f.w / f.h : .75).toFixed(4);
