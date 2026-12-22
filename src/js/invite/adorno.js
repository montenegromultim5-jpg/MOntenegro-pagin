// Adornos para las portadas sin foto: se dibujan sobre un ovalo (cx, cy, rx, ry) que rodea los nombres.
// Estilos: hojas (laurel), flores, estrellas y perlas. s = escala de los detalles; top = grados sobre la
// horizontal donde terminan las ramas (52 normal; menos abre la corona para dejar un encabezado arriba).
export const ADORNOS = [['hojas', 'Hojas'], ['flores', 'Flores'], ['estrellas', 'Estrellas'], ['perlas', 'Perlas']];

const LEAF = 'M0 0C5-5.5 15-6 22 0C15 6 5 5.5 0 0Z';
const PETAL = 'M0 0C-3.4-3.6-3.4-8.6 0-10.8C3.4-8.6 3.4-3.6 0 0Z';
const STAR = 'M0-9C.9-2 2-.9 9 0C2 .9.9 2 0 9C-.9 2-2 .9-9 0C-2-.9-.9-2 0-9Z';
const f1 = (v) => v.toFixed(1);

export function ornamento(estilo, cx, cy, rx, ry, s, top) {
  top = top || 52;
  const at = (deg) => { const t = deg * Math.PI / 180; return [cx + rx * Math.cos(t), cy + ry * Math.sin(t), Math.atan2(ry * Math.cos(t), -rx * Math.sin(t)) * 180 / Math.PI]; };
  const use = (d, x, y, rot, sc, extra) => '<path d="' + d + '" transform="translate(' + f1(x) + ' ' + f1(y) + ') rotate(' + f1(rot) + ') scale(' + sc.toFixed(2) + ')"' + (extra || '') + '/>';
  const arc = (a0, a1, side, w) => { const p0 = at(a0), p1 = at(a1); return '<path d="M' + f1(p0[0]) + ' ' + f1(p0[1]) + 'A' + f1(rx) + ' ' + f1(ry) + ' 0 0 ' + (side > 0 ? 1 : 0) + ' ' + f1(p1[0]) + ' ' + f1(p1[1]) + '" fill="none" stroke-width="' + (w * s).toFixed(2) + '"/>'; };
  const flower = (x, y, rot, sc) => { let g = ''; for (let k = 0; k < 5; k++) g += use(PETAL, x, y, rot + k * 72, sc); return g + '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + (1.9 * sc).toFixed(1) + '" fill-opacity=".55"/>'; };
  let g = '';
  const branch = (a0, a1, side) => {
    const n = 12, step = (i) => at(a0 + (a1 - a0) * i / n);
    const size = (i) => (1.15 - (i - 1) / n * 0.55) * s;
    if (estilo === 'estrellas') {
      // Puntos finos sobre el ovalo y destellos que se hacen chicos hacia arriba
      for (let i = 0; i <= 36; i++) { const q = at(a0 + (a1 - a0) * i / 36); g += '<circle cx="' + f1(q[0]) + '" cy="' + f1(q[1]) + '" r="' + (0.9 * s).toFixed(2) + '" stroke="none" fill-opacity=".7"/>'; }
      for (let i = 1; i <= n; i += 2) { const q = step(i); g += use(STAR, q[0], q[1], 0, size(i) * 0.95, ' fill-opacity=".3"'); }
      // Los destellos chicos van por fuera del ovalo (nunca encima del texto)
      for (let i = 2; i <= n; i += 2) { const q = step(i), o = -9 * s; g +=use(STAR, q[0] + o * Math.cos(q[2] * Math.PI / 180 + Math.PI / 2), q[1] + o * Math.sin(q[2] * Math.PI / 180 + Math.PI / 2), 0, size(i) * 0.45, ' fill-opacity=".3"'); }
      return;
    }
    if (estilo === 'perlas') {
      // Hilo de perlas que se adelgaza hacia arriba, con hojitas al final
      g += arc(a0, a1, side, 0.7);
      const m = 30;
      for (let i = 0; i <= m; i++) { const q = at(a0 + (a1 - a0) * i / m), r = (3.6 - 2.1 * i / m) * s * (i % 2 ? 0.72 : 1); g += '<circle cx="' + f1(q[0]) + '" cy="' + f1(q[1]) + '" r="' + r.toFixed(2) + '" fill-opacity=".28"/>'; }
      const e = at(a1);
      [-1, 1].forEach((o) => { g += use(LEAF, e[0], e[1], e[2] + (side > 0 ? 0 : 180) + o * 38 * side, 0.7 * s); });
      return;
    }
    g += arc(a0, a1, side, 1.1);
    for (let i = 1; i <= n; i++) {
      const q = step(i), tang = q[2] + (side > 0 ? 0 : 180);
      if (estilo === 'flores' && i % 3 === 0) { g += flower(q[0], q[1], tang, size(i) * 0.95); continue; }
      [-1, 1].forEach((o) => { g += use(LEAF, q[0], q[1], tang + o * 38 * side, size(i) * (estilo === 'flores' ? 0.8 : 1)); });
    }
    const e = at(a1);
    g += estilo === 'flores' ? flower(e[0], e[1], 0, 0.75 * s) : '<circle cx="' + f1(e[0]) + '" cy="' + f1(e[1]) + '" r="' + (2.6 * s).toFixed(1) + '"/>';
  };
  branch(98, 180 + top, 1); branch(82, -top, -1);
  return '<g fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width=".9" stroke-linejoin="round">' + g + '</g>';
}
