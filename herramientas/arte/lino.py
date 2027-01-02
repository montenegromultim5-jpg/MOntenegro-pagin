"""Boda "Lino": luz de ventana y sombras de olivo sobre papel. Solo formas (alfa); el color lo pone la pagina. Uso: python lino.py <salida>"""
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi


def rama(d, r, x, y, a, L, esc, n=17):
    """Rama de olivo: tallo que se curva y hojas alternas. Devuelve la punta."""
    k = r.uniform(-.5, .5) / L; p = [(x, y)]; A = a
    for i in range(60): A += k * L / 60 + r.normal() * .012; p.append((p[-1][0] + math.cos(A) * L / 60, p[-1][1] + math.sin(A) * L / 60))
    d.line(p, fill=255, width=max(2, round(5 * esc)), joint='curve')
    for i in range(n):
        q = .10 + .88 * i / (n - 1); j = int(q * 60); px, py = p[j]; t = math.atan2(p[min(60, j + 1)][1] - p[j - 1][1], p[min(60, j + 1)][0] - p[j - 1][0]); s = 1 if i % 2 else -1; t += s * (r.uniform(.45, .95) if i < n - 1 else 0); l = esc * r.uniform(74, 118) * (1 - .35 * q); w = l * r.uniform(.075, .125); c, e = math.cos(t), math.sin(t); b = r.uniform(-.16, .16); izq, der = [], []
        for u in np.linspace(0, 1, 16): m = b * l * math.sin(math.pi * u); h = w * math.sin(math.pi * min(.999, u ** .85)) ** .8; X, Y = u * l, m; izq.append((px + c * X - e * (Y + h), py + e * X + c * (Y + h))); der.append((px + c * X - e * (Y - h), py + e * X + c * (Y - h)))
        d.polygon(izq + der[::-1], fill=255)


def guarda(a, ruta, q=45):
    o = np.zeros(a.shape + (4,), np.uint8); o[..., 3] = (np.clip(a, 0, 1) * 255).astype(np.uint8); im = Image.fromarray(o).resize((a.shape[1] * 2 // 5, a.shape[0] * 2 // 5), Image.LANCZOS); im.save(ruta, quality=40, alpha_quality=100, method=6); print(os.path.basename(ruta), a.shape[::-1], os.path.getsize(ruta) // 1024, 'KB')


def ramas(ruta, semilla, W, H, capas, esc=1.0):
    r = np.random.default_rng(semilla); T = np.zeros((H, W))
    for n, sig, f, e, ini in capas:
        im = Image.new('L', (W + 400, H + 400)); d = ImageDraw.Draw(im)
        for _ in range(n): x, y, a, L = ini(r); rama(d, r, x + 200, y + 200, a, L, e * esc)
        T = 1 - (1 - T) * (1 - f * ndi.gaussian_filter(np.asarray(im).astype(float) / 255, sig)[200:-200, 200:-200])
    b = np.clip(np.arange(W) / 190, 0, 1)[None] * np.clip((H - np.arange(H)) / 190, 0, 1)[:, None]; guarda(T * b * b * (3 - 2 * b), ruta)      # se desvanece en las orillas


def ventana(ruta, W=900, H=1500):
    """Sombra alrededor de la luz que entra por la ventana (dos hojas de tres vidrios, en diagonal)."""
    y, x = np.mgrid[0:H, 0:W].astype(float); u = x + .46 * (y - 200) - 120; v = y - .20 * x; L = np.zeros((H, W)); S = lambda t, s: 1 / (1 + np.exp(-t / s))
    for a, b in ((40, 430), (478, 868)):
        for c, e in ((-60, 372), (408, 824), (860, 1290)): s = 3 + 9 * (c + 60) / 1300; L = np.maximum(L, S(u - a, s) * S(b - u, s) * S(v - c, s * 1.2) * S(e - v, s * 1.2))
    guarda(1 - L, ruta, 40)


if __name__ == '__main__':
    o = sys.argv[1]; ventana(os.path.join(o, 'lino-ventana.webp'))
    ramas(os.path.join(o, 'lino-rama-a.webp'), 11, 900, 1000, ((6, 5.5, .80, 1.25, lambda r: (900 + r.uniform(-40, 60), r.uniform(-60, 420), math.pi * r.uniform(.72, .98), r.uniform(420, 700))), (3, 2.6, .92, 1.5, lambda r: (920, r.uniform(-20, 240), math.pi * r.uniform(.70, .92), r.uniform(420, 620)))))
    ramas(os.path.join(o, 'lino-rama-b.webp'), 23, 900, 1000, ((7, 15, .62, 1.7, lambda r: (r.uniform(360, 980), -60, math.pi * r.uniform(.48, .82), r.uniform(500, 820))),))
