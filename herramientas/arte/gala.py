"""Gala (XV anos): saten, cortina, mariposas y marco dorado. Uso: python gala.py <salida> [color...]"""
import math
import os
import sys

import skia

from acuarela import *
from relieve import guarda, _norm

COLORES = {  # sombra, medio, luz, brillo
    'vino': ('#1a040b', '#5e1a2d', '#a33d55', '#f3c3c0'),
    'noche': ('#050a18', '#182a57', '#3f5c9e', '#cddbff'),
    'rosa': ('#a8656f', '#e2aeb0', '#f8dbd7', '#ffffff'),
    'esmeralda': ('#011513', '#0b4a43', '#2b8274', '#c9f2e2'),
}


def suave(w, h, esc, rng):
    """Ruido suave: puntos al azar ampliados con curva."""
    a = rng.normal(size=(max(3, int(h / esc) + 3), max(3, int(w / esc) + 3)))
    im = Image.fromarray(a.astype(np.float32)).resize((w + int(esc * 2), h + int(esc * 2)), Image.BICUBIC)
    a = np.asarray(im)[int(esc):int(esc) + h, int(esc):int(esc) + w]
    return (a - a.mean()) / (a.std() + 1e-6)


def tela(h, col, fuerza, lx=-0.62, ly=-0.5, brillo=1.0):
    """Tiñe un relieve como saten: sombras profundas, medios limpios y un brillo largo."""
    s, m, l, b = [rgb(c) for c in col]
    gy, gx = np.gradient(ndi.gaussian_filter(h, 1.2))
    nz = 1 / np.sqrt(1 + (gx * fuerza) ** 2 + (gy * fuerza) ** 2)
    d = (-gx * fuerza * lx - gy * fuerza * ly) * nz + nz * 0.6
    t = np.clip(0.5 + d * 0.62 - 0.36, 0, 1)
    c = np.zeros(h.shape + (3,))
    k = np.clip(t / 0.5, 0, 1)[..., None]
    c = s * (1 - k) + m * k
    k = np.clip((t - 0.44) / 0.36, 0, 1)[..., None] ** 1.1
    c = c * (1 - k) + l * k
    k = (np.clip((t - 0.60) / 0.32, 0, 1)[..., None] ** 1.8) * 0.85 * brillo
    c = c * (1 - k) + b * k
    return c


def saten(ruta, col, w=900, h=1500, semilla=3):
    r = np.random.default_rng(semilla)
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (x * 0.80 + y * 0.42) / 150 + suave(w, h, 380, r) * 0.95 + suave(w, h, 170, r) * 0.20
    a = 0.55 + 0.45 * np.tanh(suave(w, h, 420, r))
    p = np.sin(u * 2.1 + 0.5 * np.sin(u * 1.1)) * 0.5 + 0.5
    hh = (p ** 1.5) * 46 * a + suave(w, h, 300, r) * 9
    guarda(tela(hh, col, 1.15), ruta, quality=84)


def cortina(ruta, col, w=560, h=1240, semilla=5):
    """Media cortina con pliegues verticales; el lado derecho es el que se abre."""
    r = np.random.default_rng(semilla)
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    n = 6
    pos = np.cumsum(r.uniform(0.55, 1.6, n + 1))
    pos = pos / pos[-1] * w
    f = np.interp(x[0], np.r_[0, pos], np.arange(n + 2))
    u = np.repeat(f[None], h, 0) + suave(w, h, 480, r) * 0.16 * (0.3 + y / h) + np.sin(y / h * 2.4 + f * 1.7) * 0.07
    amp = np.interp(u, np.arange(n + 3), r.uniform(0.7, 1.25, n + 3))
    p = 0.5 + 0.5 * np.cos(u * 2 * math.pi + 0.5 * np.sin(u * 2 * math.pi))
    hh = p * 27 * amp + (0.5 + 0.5 * np.cos(u * 6 * math.pi + 1.1 + suave(w, h, 300, r))) * 3.2 + suave(w, h, 160, r) * 1.6
    c = tela(hh, col, 0.62, lx=-0.85, ly=-0.16, brillo=0.9)
    c *= (1 - 0.42 * np.clip(1 - y / (h * 0.16), 0, 1) ** 1.6)[..., None]      # sombra de arriba
    c *= (1 - 0.35 * np.clip((x - w * 0.955) / (w * 0.045), 0, 1) ** 2)[..., None]
    guarda(c, ruta, quality=84)


# ---------- Mariposas ----------
MARIPOSA = {  # cuerpo, base del ala, medio, luz, orilla, puntos
    'vino': ('#3a1012', '#7c1f33', '#d9736f', '#ffd9b8', '#4a0f1d', '#ffe9cf'),
    'noche': ('#0a0f22', '#1d3f96', '#4f8fe0', '#c9ecff', '#0b1430', '#e8f3ff'),
    'rosa': ('#5a2a35', '#c9687c', '#f2a9b2', '#fff0ec', '#8f3f55', '#ffffff'),
    'esmeralda': ('#06201b', '#0e6a5c', '#4fc0a0', '#e2ffd9', '#052a25', '#f3ffe6'),
    'oro': ('#3a260a', '#9a6a22', '#dcae58', '#fff0c0', '#6b4612', '#fff6da'),
}


def _c(hexa, a=1.0):
    r, g, b = [int(round(v * 255)) for v in rgb(hexa)]
    return skia.ColorSetARGB(int(a * 255), r, g, b)


def ala(ruta, col, n=420):
    """Medio par de alas (lado derecho). El cuerpo queda en la orilla izquierda."""
    cu, ba, me, lu, orl, pu = col
    s = skia.Surface(n, n)
    cv = s.getCanvas()
    cv.clear(0)
    k = n / 420
    cv.scale(k, k)
    # ala trasera
    tr = skia.Path()
    tr.moveTo(8, 214); tr.cubicTo(70, 200, 190, 205, 238, 246); tr.cubicTo(272, 276, 258, 316, 238, 330)
    tr.cubicTo(232, 352, 206, 372, 182, 366); tr.cubicTo(170, 392, 128, 400, 108, 376); tr.cubicTo(72, 352, 30, 290, 8, 240); tr.close()
    # ala delantera
    de = skia.Path()
    de.moveTo(8, 206); de.cubicTo(40, 130, 150, 34, 300, 20); de.cubicTo(352, 14, 392, 30, 388, 62)
    de.cubicTo(384, 96, 364, 112, 360, 138); de.cubicTo(356, 172, 330, 190, 318, 214); de.cubicTo(296, 246, 236, 254, 190, 244); de.cubicTo(120, 236, 50, 226, 8, 222); de.close()
    raiz = (10, 212)
    for path, r0, venas in ((tr, 300, [(232, 262), (246, 300), (222, 338), (184, 362), (134, 386), (84, 344)]),
                            (de, 420, [(318, 30), (374, 52), (372, 96), (352, 142), (330, 188), (286, 230), (216, 240)])):
        p = skia.Paint(AntiAlias=True, Shader=skia.GradientShader.MakeRadial(skia.Point(*raiz), r0, [_c(ba), _c(me), _c(lu), _c(me)], [0.05, 0.48, 0.82, 1.0]))
        cv.drawPath(path, p)
        cv.save(); cv.clipPath(path, skia.ClipOp.kIntersect, True)
        # celdas: sombra suave junto a las venas
        for w_, a_, blur in ((9, .30, 5), (2.2, .75, .5)):
            pv = skia.Paint(AntiAlias=True, Style=skia.Paint.kStroke_Style, StrokeWidth=w_, Color=_c(orl, a_), StrokeCap=skia.Paint.kRound_Cap, MaskFilter=skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, blur))
            for (vx, vy) in venas:
                q = skia.Path(); q.moveTo(*raiz)
                mx, my = (raiz[0] + vx) / 2, (raiz[1] + vy) / 2
                q.quadTo(mx + (vy - raiz[1]) * 0.10, my - (vx - raiz[0]) * 0.10, vx, vy); cv.drawPath(q, pv)
        # orilla oscura
        for w_, a_, blur in ((58, .55, 13), (30, .95, 4)):
            cv.drawPath(path, skia.Paint(AntiAlias=True, Style=skia.Paint.kStroke_Style, StrokeWidth=w_, Color=_c(orl, a_), MaskFilter=skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, blur)))
        # puntos claros en la orilla
        m = skia.PathMeasure(path, False)
        L = m.getLength(); t0, t1 = (0.20, 0.86) if path is tr else (0.34, 0.74)
        for j in range(15 if path is de else 17):
            t = t0 + (t1 - t0) * j / (14 if path is de else 16)
            pos, tan = m.getPosTan(L * t)
            nx, ny = -tan.y(), tan.x()
            for off, rad, al in ((8, 3.0, .95), (17, 2.2, .7)):
                cv.drawCircle(pos.x() + nx * off, pos.y() + ny * off, rad, skia.Paint(AntiAlias=True, Color=_c(pu, al)))
        # brillo que cruza el ala
        cv.drawPath(path, skia.Paint(AntiAlias=True, Shader=skia.GradientShader.MakeLinear([skia.Point(60, 330), skia.Point(330, 40)], [_c('#ffffff', 0), _c('#ffffff', .28), _c('#ffffff', 0), _c('#ffffff', .16), _c('#ffffff', 0)], [0.1, 0.38, 0.52, 0.74, 0.95])))
        cv.restore()
        cv.drawPath(path, skia.Paint(AntiAlias=True, Style=skia.Paint.kStroke_Style, StrokeWidth=1.6, Color=_c(pu, .55)))
    a = np.asarray(s.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType)).copy()
    guarda(Image.fromarray(a, 'RGBA'), ruta, quality=78, alpha_quality=80)


if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for n in (sys.argv[2:] or list(COLORES)):
        saten(os.path.join(out, 'gala-saten-%s.webp' % n), COLORES[n])
        cortina(os.path.join(out, 'gala-cortina-%s.webp' % n), COLORES[n])
        ala(os.path.join(out, 'gala-ala-%s.webp' % n), MARIPOSA[n])
    ala(os.path.join(out, 'gala-ala-oro.webp'), MARIPOSA['oro'])
