// Tejido de punto dibujado en un <canvas>: cada celda es un punto de estambre de verdad (arte/tejido-punto.webp) tenido del color que le toca.
// Sirve para tejer nombres, corazones y conejos con cualquier color.
const AL = 0.8;      // alto de un punto contra su ancho
let hoja;
const carga = () => hoja || (hoja = new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { hoja = null; ok(null); }; i.src = 'arte/tejido-punto.webp'; }));
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

// Figuras: cada letra es un color de la tabla que se da al ponerlas
export const FIG = {
  corazon: ['.aa.aa.', 'aaaaaaa', 'aaaaaaa', 'aaaaaaa', '.aaaaa.', '..aaa..', '..aaa..', '...a...'],
  flor: ['..a.a..', '.aa.aa.', '..aba..', 'aabbbaa', 'aabbbaa', '..aba..', '.aa.aa.', '..a.a..'],
  conejo: ['..aa...aa..', '..aa...aa..', '.aba...aba.', '.aba...aba.', '.aba...aba.', '.aaaa.aaaa.', '..aaaaaaa..', '.aaaaaaaaa.', '.aacaaacaa.', '.aacaaacaa.', '.aaaabaaaa.', '..aaaaaaa..', '...aaaaa...'],
  oso: ['.aa.....aa.', 'aaaa...aaaa', 'aaaaaaaaaaa', '.aaaaaaaaa.', '.aacaaacaa.', '.aacaaacaa.', '.aaabbbaaa.', '.aaabcbaaa.', '..aabbbaa..', '...aaaaa...'],
  nube: ['....aaa......', '...aaaaa.aa..', '.aaaaaaaaaaa.', 'aaaaaaaaaaaaa', 'aaaaaaaaaaaaa', '.aaaaaaaaaaa.']
};

class Mapa {
  constructor(c, f) { this.c = c; this.f = f; this.m = new Uint8Array(c * f); }
  pon(x, y, v) { if (x >= 0 && y >= 0 && x < this.c && y < this.f) this.m[y * this.c + x] = v; }
  sello(p, x, y, t) { p.forEach((l, j) => { for (let i = 0; i < l.length; i++) if (t[l[i]] !== undefined) this.pon(x + i, y + j, t[l[i]]); }); }
  // Figuras repetidas a lo ancho, centradas
  banda(y, figs, paso, tablas) {
    const n = Math.ceil(this.c / paso / 2) + 1, x0 = Math.round(this.c / 2), alto = Math.max(...figs.map((p) => p.length));
    for (let k = -n; k <= n; k++) { const i = ((k % figs.length) + figs.length) % figs.length, p = figs[i]; this.sello(p, x0 + k * paso - Math.floor(p[0].length / 2), y + Math.round((alto - p.length) / 2), tablas[i]); }
  }
  raya(y, v, n = 1) { for (let j = 0; j < n; j++) for (let x = 0; x < this.c; x++) this.pon(x, y + j, v); }
  semillas(y, v, paso = 4, des = 0) { const x0 = Math.round(this.c / 2); for (let x = (x0 + des) % paso; x < this.c; x += paso) this.pon(x, y, v); }
  // Zigzag de alto n; con relleno pinta todo lo de abajo
  zigzag(y, v, n = 5, relleno) { const x0 = Math.round(this.c / 2), p = (n - 1) * 2; for (let x = 0; x < this.c; x++) { const u = (((x - x0) % p) + p) % p, d = u < n ? u : p - u; if (relleno) for (let j = y + d; j < this.f; j++) this.pon(x, j, v); else { this.pon(x, y + d, v); this.pon(x, y + d + 1, v); } } }
  // Letras tejidas dentro de la caja (en puntos)
  letras(lin, fuente, x0, y0, x1, y1, v) {
    const S = 10, T = S * AL, W = (x1 - x0) * S, H = (y1 - y0) * T, n = lin.length; if (W < S * 8 || H < T * 6) return;
    const q = lienzo(W, H), c = q.getContext('2d', { willReadFrequently: true }); c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    const mide = (fs) => { c.font = fs + 'px ' + fuente; return lin.map((l) => { const m = c.measureText(l); return [Math.max(m.width, m.actualBoundingBoxLeft + m.actualBoundingBoxRight), m.actualBoundingBoxAscent, m.actualBoundingBoxDescent]; }); };
    let fs = H / n, M = mide(fs); const alto = (L) => L.reduce((a, m, i) => a + (i ? fs * 0.94 : 0), 0) + L[0][1] + L[n - 1][2];
    fs *= Math.min((W - S * 2) / Math.max(...M.map((m) => m[0])), (H - T) / alto(M), 1.6); M = mide(fs); let y = (H - alto(M)) / 2 + M[0][1];
    lin.forEach((l, i) => { c.fillText(l, W / 2, y + i * fs * 0.94); });
    const d = c.getImageData(0, 0, W, H).data;
    for (let j = 0; j < y1 - y0; j++) for (let i = 0; i < x1 - x0; i++) { let s = 0; for (let b = 1; b < T; b += 2) for (let a = 1; a < S; a += 2) s += d[((j * T + b) * W + i * S + a) * 4 + 3]; if (s > 255 * 20 * 0.46) this.pon(x0 + i, y0 + j, v); }
  }
}

// Prepara la tela de un lienzo. dibuja(mapa, w, alto) acomoda colores; colores = lista de css (el 0 es el fondo). Devuelve { filas, y(f), pinta(hasta) }
export async function tela(cv, colores, dibuja) {
  const img = await carga(), W = cv.clientWidth, H = cv.clientHeight; if (!img || !W || !H) return null;
  const r = Math.min(2.5, window.devicePixelRatio || 1), cols = Math.round(W / Math.max(4.9, Math.min(8.2, W / 150))), w = W / cols, h = w * AL, filas = Math.ceil(H / h) + 1, M = new Mapa(cols, filas);
  dibuja(M, w, h);
  cv.width = Math.round(W * r); cv.height = Math.round(H * r); const c = cv.getContext('2d'), sw = Math.ceil(1.2 * w * r), sh = Math.ceil(1.5 * w * r), hc = cv.width / cols, hh = hc * AL;
  const T = colores.map((k) => { const q = lienzo(sw * 4, sh), x = q.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, sw * 4, sh); x.globalCompositeOperation = 'multiply'; x.fillStyle = k; x.fillRect(0, 0, sw * 4, sh); x.globalCompositeOperation = 'destination-in'; x.drawImage(img, 0, 0, sw * 4, sh); return q; });
  let hecho = 0;
  const R = {
    filas, alto: h, y: (f) => Math.min(H, f * h),
    pinta(hasta) {
      hasta = Math.min(filas, Math.ceil(hasta));
      for (; hecho < hasta; hecho++) {
        const y = hecho, yy = (y + 0.5) * hh + 0.1 * hc - sh / 2; c.globalCompositeOperation = 'source-over';
        for (let x = 0; x < cols; x++) c.drawImage(T[M.m[y * cols + x]] || T[0], ((x * 5 + y * 3 + ((x * y) >> 2)) & 3) * sw, 0, sw, sh, (x + 0.5) * hc - sw / 2, yy, sw, sh);
        c.globalCompositeOperation = 'destination-over'; c.fillStyle = 'rgba(60,28,20,.3)'; c.fillRect(0, y * hh, cv.width, hh + 1); c.fillStyle = colores[0]; c.fillRect(0, y * hh, cv.width, hh + 1);      // sombra entre puntos
      }
    }
  };
  return R;
}
