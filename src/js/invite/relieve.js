// Letras con relieve (escritas en la arena, en yeso...): se dibujan en un <canvas> encima del texto real y la luz se calcula punto por punto.
// o: { alto: 1 sale / -1 hundido, r: suavizado, orilla: lomo alrededor, f: fuerza de la luz, fondo: oscurece lo hundido, grano, caida: [x, y, opacidad], luz, sombra: [r, g, b], dibuja(c, k) }
function promedio(a, b, w, h, r) {                                   // promedio a lo ancho; sale volteado para repetirlo a lo alto
  const n = 2 * r + 1;
  for (let y = 0; y < h; y++) {
    const o = y * w; let s = 0;
    for (let x = -r; x <= r; x++) s += a[o + Math.min(w - 1, Math.max(0, x))];
    for (let x = 0; x < w; x++) { b[x * h + y] = s / n; s += a[o + Math.min(w - 1, x + r + 1)] - a[o + Math.max(0, x - r)]; }
  }
}
function suave(a, w, h, r) {
  r = Math.max(1, Math.round(r)); const b = new Float32Array(a.length), c = new Float32Array(a.length);
  promedio(a, b, w, h, r); promedio(b, c, h, w, r); promedio(c, b, w, h, r); promedio(b, c, h, w, r); return c;
}
export function relieve(el, o) {
  const W = el.offsetWidth, H = el.offsetHeight, m = o.margen || 26; if (!W || !H) return;
  const k = Math.min(2, window.devicePixelRatio || 1), w = Math.round((W + 2 * m) * k), h = Math.round((H + 2 * m) * k);
  const cv = document.createElement('canvas'), c = cv.getContext('2d', { willReadFrequently: true }); if (!c) return;
  cv.width = w; cv.height = h; cv.className = 'rlv'; cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:absolute;pointer-events:none;left:-' + m + 'px;top:-' + m + 'px;width:' + (W + 2 * m) + 'px;height:' + (H + 2 * m) + 'px';
  el.querySelectorAll('.nm, .nm-y').forEach((n) => {
    const cs = getComputedStyle(n), fs = parseFloat(cs.fontSize) * k, t = n.textContent; c.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + fs + 'px ' + cs.fontFamily;
    const M = c.measureText(t), s = M.fontBoundingBoxAscent || fs * 0.8, d = M.fontBoundingBoxDescent || fs * 0.2;
    c.fillText(t, (n.offsetLeft + m) * k, (n.offsetTop + m) * k + (n.offsetHeight * k - s - d) / 2 + s);
  });
  if (o.dibuja) { c.save(); c.scale(k, k); c.translate(m, m); o.dibuja(c, W, H); c.restore(); }
  const D = c.getImageData(0, 0, w, h), p = D.data, N = w * h, A = new Float32Array(N);
  for (let i = 0; i < N; i++) A[i] = p[i * 4 + 3] / 255;
  const g1 = suave(A, w, h, o.r * k), g2 = suave(A, w, h, o.r * k * (o.ancho || 3)), Z = new Float32Array(N), gr = o.grano || 0, or = o.orilla || 0;
  for (let i = 0; i < N; i++) Z[i] = o.alto * g1[i] + or * g2[i] * (1 - g1[i]) + (gr ? (Math.random() - 0.5) * gr * g2[i] : 0);
  const L = o.luz, S = o.sombra, f = o.f * k, [qx, qy, qa] = o.caida || [0, 0, 0], dx = Math.round(qx * k), dy = Math.round(qy * k);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x, v = (0.55 * (Z[i + 1] - Z[i - 1]) + 0.83 * (Z[i + w] - Z[i - w])) * f;
    let a = Math.min(0.92, Math.max(0, -v)) + (o.fondo || 0) * g1[i];
    if (qa) { const u = y - dy, q = x - dx; if (u >= 0 && q >= 0) a += qa * g2[u * w + q] * (1 - g1[i]); }
    a = Math.min(0.95, a); const b = Math.min(0.95, Math.max(0, v)), t = a + b - a * b, j = i * 4;
    if (t < 0.004) { p[j + 3] = 0; continue; }
    for (let q = 0; q < 3; q++) p[j + q] = (S[q] * a * (1 - b) + L[q] * b) / t;
    p[j + 3] = t * 255;
  }
  c.putImageData(D, 0, 0);
  const viejo = el.querySelector('.rlv'); if (viejo) viejo.remove();
  el.appendChild(cv); el.classList.add('con-rlv');
}

// Letras bordadas: cada letra rellena de puntadas, con su color, su borde y su sombra. o: { colores: ['#..'], paso: grosor del hilo, ang: inclinacion }
export function bordado(el, o) {
  const W = el.offsetWidth, H = el.offsetHeight, m = 14; if (!W || !H) return;
  const k = Math.min(2, window.devicePixelRatio || 1), w = Math.round((W + 2 * m) * k), h = Math.round((H + 2 * m) * k);
  const cv = document.createElement('canvas'), c = cv.getContext('2d', { willReadFrequently: true }); if (!c) return;
  cv.width = w; cv.height = h; cv.className = 'rlv'; cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:absolute;pointer-events:none;left:-' + m + 'px;top:-' + m + 'px;width:' + (W + 2 * m) + 'px;height:' + (H + 2 * m) + 'px';
  let q = 0;
  el.querySelectorAll('.nm, .nm-y').forEach((n) => {
    const cs = getComputedStyle(n), fs = parseFloat(cs.fontSize) * k, t = n.textContent; c.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + fs + 'px ' + cs.fontFamily;
    const M = c.measureText(t), s = M.fontBoundingBoxAscent || fs * 0.8, d = M.fontBoundingBoxDescent || fs * 0.2, y = (n.offsetTop + m) * k + (n.offsetHeight * k - s - d) / 2 + s;
    [...t].forEach((ch, i, l) => { if (ch === ' ') return; c.fillStyle = o.colores[q++ % o.colores.length]; c.fillText(ch, (n.offsetLeft + m) * k + c.measureText(l.slice(0, i + 1).join('')).width - c.measureText(ch).width, y); });
  });
  const D = c.getImageData(0, 0, w, h), p = D.data, O = new Uint8ClampedArray(p), N = w * h, A = new Float32Array(N), P = (o.paso || 2.3) * k, a = (o.ang === undefined ? -14 : o.ang) * Math.PI / 180, sn = Math.sin(a), co = Math.cos(a), R = [];
  for (let i = 0; i < 4096; i++) R.push(Math.random());
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {                                   // orilla dispareja: cada puntada empieza un poquito antes o despues
    const z = R[Math.floor((x * sn + y * co) / P) & 4095], u = Math.min(w - 1, Math.max(0, x + Math.round((z - 0.5) * 2.2 * k))); A[y * w + x] = O[(y * w + u) * 4 + 3] / 255;
  }
  const g = suave(A, w, h, 2.4 * k), e = suave(A, w, h, 1.1 * k), b = suave(A, w, h, 3.2 * k), sx = Math.round(1.6 * k), sy = Math.round(2.8 * k);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x, j = i * 4, v = A[i], so = y > sy && x > sx ? b[i - sy * w - sx] * 0.62 : 0;
    if (v < 0.03) { p[j] = p[j + 1] = p[j + 2] = 20; p[j + 3] = so * 255; continue; }
    const f = (x * sn + y * co) / P, n = Math.floor(f), hilo = Math.sin(Math.PI * (f - n)), az = R[n & 4095], borde = 0.72 + 0.28 * Math.min(1, e[i] * 1.5 - 0.35);
    const l = (0.5 + 0.56 * hilo + 0.1 * az) * borde, br = Math.max(0, (g[i + 1] - g[i - 1]) * 0.55 + (g[i + w] - g[i - w]) * 0.83) * 2.6 * k + Math.pow(hilo, 6) * 0.1, al = Math.max(v, so);
    let q0 = j; if (O[j + 3] < 200) for (const u of [-2, 2, -w * 2, w * 2, -4, 4, -w * 4, w * 4]) if (O[j + u * 4 + 3] > 200) { q0 = j + u * 4; break; }
    for (let t = 0; t < 3; t++) p[j + t] = (O[q0 + t] * l * (1 - br) + 255 * br) * v / al + 20 * (1 - v / al);
    p[j + 3] = al * 255;
  }
  c.putImageData(D, 0, 0);
  const viejo = el.querySelector('.rlv'); if (viejo) viejo.remove();
  el.appendChild(cv); el.classList.add('con-rlv');
}
