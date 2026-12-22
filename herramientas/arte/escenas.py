"""Escenas a contraluz para los huecos "Aqui va tu foto" de las muestras (arte/foto-<diseno>-1..5.webp).
Uso: python escenas.py <salida> [diseno...]"""
import math
import os
import sys

import numpy as np
import skia
from PIL import Image
from scipy import ndimage as ndi

W, H = 480, 600


def rgb(h):
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)


# cielo de arriba a abajo, silueta, luz y colores de acento
PAL = {
    'botanica': dict(g=0.66, c=('#e9b9a6', '#f6d5b4', '#eaa584', '#a06d62'), s='#43302e', luz='#fff4d8', ac=('#fff0d2', '#f3b9a2', '#d98d86', '#b9b98a')),
    'gala': dict(g=0.8, c=('#4a1526', '#a5485a', '#f0b79c', '#5a1a2c'), s='#23070f', luz='#ffe6c8', ac=('#ffd9b0', '#f19a94', '#d2667c', '#f7e2c4')),
    'talavera': dict(g=0.62, c=('#5f8ac2', '#a9c7e4', '#f9e6bf', '#6c90c0'), s='#24406f', luz='#fffbe8', ac=('#ffffff', '#f6d68c', '#8fb2de', '#4d78b8')),
    'vitral': dict(g=0.86, c=('#5f2338', '#b9604c', '#f7cf86', '#6b2a3a'), s='#35121f', luz='#fff0c4', ac=('#ffe3a0', '#f2a45c', '#7fa4d8', '#c4566a')),
    'nubes': dict(g=0.6, c=('#f4aeb4', '#fbcfc4', '#ffe9cb', '#e79ca4'), s='#a65f70', luz='#fffaf0', ac=('#ffffff', '#ffd98f', '#a9d3ee', '#f48fa2')),
    'fiesta': dict(g=0.8, c=('#43195c', '#b72e66', '#ff9b52', '#4a1550'), s='#220a30', luz='#ffe9a6', ac=('#ffd34d', '#ff5f8f', '#2fc4bc', '#ff8a3c')),
    'deco': dict(g=0.8, c=('#0a1230', '#22315f', '#c49a5c', '#0b1330'), s='#060a1c', luz='#ffe6b0', ac=('#ffdf9a', '#e0ac5a', '#8ea6dc', '#fff4d6')),
    'album': dict(g=0.62, c=('#c0935c', '#dfb985', '#f4d8a4', '#85572f'), s='#3a2414', luz='#fff6dc', ac=('#fff0cc', '#dcb078', '#b97a4c', '#f7e2b6')),
}


class Escena:
    def __init__(self, pal, semilla):
        self.p = PAL[pal]
        self.r = np.random.default_rng(semilla)
        self.yy, self.xx = np.mgrid[0:H, 0:W].astype(np.float32)
        self.s, self.luz = rgb(self.p['s']), rgb(self.p['luz'])
        self.ac = [rgb(c) for c in self.p['ac']]

    # ----- fondo -----
    def cielo(self, sol=None, radio=230, disco=0, hor=430, rayos=0):
        c = [rgb(q) for q in self.p['c']]
        y = np.clip(self.yy / hor, 0, 1)[..., None]
        a = np.where(y < .55, c[0] + (c[1] - c[0]) * (y / .55), c[1] + (c[2] - c[1]) * ((y - .55) / .45))
        b = np.clip((self.yy - hor) / (H - hor), 0, 1)[..., None]
        self.im = np.where(self.yy[..., None] < hor, a, c[2] * .82 + (c[3] * .8 - c[2] * .82) * b ** .7)
        n = ndi.gaussian_filter(self.r.normal(size=(H, W)), (16, 90)); n /= n.std()
        self.im *= 1 + .035 * n[..., None] * (self.yy[..., None] < hor)
        self.sol = sol
        if sol:
            d = np.hypot(self.xx - sol[0], self.yy - sol[1])
            g = np.exp(-(d / radio) ** 1.25)[..., None]
            if rayos:
                an = np.arctan2(self.yy - sol[1], self.xx - sol[0])
                q = .5 + .5 * np.sin(an * rayos + 1.3) * np.sin(an * rayos * .37 + .4)
                g = g * (.72 + .6 * ndi.gaussian_filter(q, 2)[..., None])
            self.im = 1 - (1 - np.clip(self.im, 0, 1)) * (1 - self.luz * np.clip(g, 0, 1) * self.p['g'])
            if disco:
                m = np.clip((disco - d) / 2.2 + .5, 0, 1)[..., None]
                self.im = self.im * (1 - m) + (self.luz * .7 + .3) * m
        return self

    def bokeh(self, n=22, y0=40, y1=430, r=(10, 38), k=.42):
        cap = np.zeros((H, W, 3), np.float32)
        for _ in range(n):
            x, y, q = self.r.uniform(0, W), self.r.uniform(y0, y1), self.r.uniform(*r)
            d = np.hypot(self.xx - x, self.yy - y)
            m = np.clip((q - d) / 2.4 + .5, 0, 1) * (.62 + .38 * np.clip(d / q, 0, 1) ** 4)
            cap += self.ac[self.r.integers(0, 4)] * (m * self.r.uniform(.25, 1) * k)[..., None]
        self.im = 1 - (1 - np.clip(self.im, 0, 1)) * (1 - np.clip(cap, 0, 1))
        return self

    # ----- capas -----
    def _dibuja(self, f):
        s = skia.Surface.MakeRasterN32Premul(W, H)
        cv = s.getCanvas(); cv.clear(0); f(cv)
        a = s.toarray(colorType=skia.kRGBA_8888_ColorType).astype(np.float32) / 255
        return a[..., :3], a[..., 3:]

    def sil(self, f, tono=None, blur=0, borde=.55, k=1):
        """Silueta a contraluz: el sol se cuela por las orillas."""
        _, a = self._dibuja(f)
        if blur:
            a = ndi.gaussian_filter(a, (blur, blur, 0))
        c = self.s if tono is None else tono
        fuga = ndi.gaussian_filter(1 - a, (5, 5, 0)) * a
        lejos = np.exp(-(np.hypot(self.xx - self.sol[0], self.yy - self.sol[1]) / 300) ** 2)[..., None] if self.sol else .4
        col = c + (self.luz - c) * np.clip(fuga * borde * 1.5 * lejos, 0, .85) + self.luz * .10 * lejos
        self.im = self.im * (1 - a * k) + col * a * k
        return self

    def pinta(self, f, blur=0, k=1):
        c, a = self._dibuja(f)
        if blur:
            c, a = ndi.gaussian_filter(c * a, (blur, blur, 0)), ndi.gaussian_filter(a, (blur, blur, 0))
            self.im = self.im * (1 - a * k) + c * k
        else:
            self.im = self.im * (1 - a * k) + c * a * k
        return self

    def brillo(self, f, blur=8, k=1.0):
        c, a = self._dibuja(f)
        g = c * a
        t = ndi.gaussian_filter(g, (blur, blur, 0)) * 2.2 + g
        self.im = 1 - (1 - np.clip(self.im, 0, 1)) * (1 - np.clip(t * k, 0, 1))
        return self

    def pasto(self, y=470, alto=46, blur=0, k=1.0, tono=None):
        def f(cv):
            p = pinc()
            q = skia.Path(); q.moveTo(0, H)
            for x in range(0, W + 1, 12):
                q.lineTo(x, y + 7 * math.sin(x * .014 + 1) + 3 * math.sin(x * .05))
            q.lineTo(W, H); q.close(); cv.drawPath(q, p)
            for _ in range(int(330 * k)):
                x = self.r.uniform(-10, W + 10); h = self.r.uniform(.3, 1) * alto; d = self.r.uniform(-.35, .35) * h
                y0 = y + 7 * math.sin(x * .014 + 1) + 12
                q = skia.Path(); q.moveTo(x - 1.6, y0); q.quadTo(x + d * .3, y0 - h * .6, x + d, y0 - h); q.quadTo(x + d * .3 + 2, y0 - h * .5, x + 1.8, y0); cv.drawPath(q, p)
        return self.sil(f, tono, blur, .4)

    def flores(self, y=600, n=9, r=(16, 34), blur=7):
        """Flores fuera de foco en primer plano."""
        def f(cv):
            for _ in range(n):
                x, q = self.r.uniform(0, W), self.r.uniform(*r); yy = y - self.r.uniform(0, 74)
                c = self.ac[self.r.integers(0, 4)] * .9
                cv.drawLine(x, yy, x + self.r.uniform(-14, 14), H + 10, pinc(self.s, 1, q * .16))
                for i in range(6):
                    a = i * math.pi / 3 + q
                    cv.drawCircle(x + q * .55 * math.cos(a), yy + q * .5 * math.sin(a), q * .5, pinc(c))
                cv.drawCircle(x, yy, q * .3, pinc(self.s * .6 + self.ac[0] * .4))
        return self.pinta(f, blur)

    def guarda(self, ruta):
        im = np.clip(self.im, 0, 1)
        d = np.hypot((self.xx - W / 2) / (W * .76), (self.yy - H / 2) / (H * .74))
        im = im * (1 - .34 * np.clip(d - .52, 0, 1) ** 1.3)[..., None]
        im = im + self.r.normal(size=(H, W, 1)) * .012
        out = Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype(np.uint8))
        out.save(ruta, quality=74, method=6)
        return os.path.getsize(ruta) // 1024


def pinc(c=(1, 1, 1), a=1, g=0):
    p = skia.Paint(AntiAlias=True, Color4f=skia.Color4f(float(c[0]), float(c[1]), float(c[2]), a))
    if g:
        p.setStyle(skia.Paint.kStroke_Style); p.setStrokeWidth(g); p.setStrokeCap(skia.Paint.kRound_Cap); p.setStrokeJoin(skia.Paint.kRound_Join)
    return p


def suave(pts, cerrada=True):
    """Curva por los puntos (Catmull-Rom)."""
    q = skia.Path(); n = len(pts)
    g = (lambda i: pts[i % n]) if cerrada else (lambda i: pts[max(0, min(n - 1, i))])
    q.moveTo(*pts[0])
    for i in range(n if cerrada else n - 1):
        a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2)
        q.cubicTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1])
    if cerrada:
        q.close()
    return q


def recta(pts):
    q = skia.Path(); q.moveTo(*pts[0]); [q.lineTo(*p) for p in pts[1:]]; q.close(); return q


def en(x, y, e, f, giro=0, espejo=False):
    """Dibuja f con su origen en (x, y), a escala e."""
    def g(cv):
        cv.save(); cv.translate(x, y); cv.rotate(giro); cv.scale(-e if espejo else e, e); f(cv); cv.restore()
    return g


def varios(*fs):
    return lambda cv: [f(cv) for f in fs]


B = pinc()


def _m(cv, pts, g):
    cv.drawPath(suave(pts, False), pinc(g=g))


# ----- personas: 100 unidades de alto, los pies en y = 0 -----
def hombre(brazo_d=None, brazo_i=None, cabeza=0):
    def f(cv):
        cv.save(); cv.rotate(cabeza, 0, -80)
        cv.drawOval(skia.Rect.MakeLTRB(-5.4, -100, 5.4, -85), B); cv.drawOval(skia.Rect.MakeLTRB(-5.9, -101.5, 5.6, -92), B); cv.restore()
        cv.drawPath(recta([(-2.6, -88), (2.6, -88), (3.6, -81), (-3.6, -81)]), B)
        cv.drawPath(suave([(-3, -83), (-10.5, -80), (-12.6, -76), (-11, -62), (-10, -50), (-10.6, -43), (0, -42), (10.6, -43), (10, -50), (11, -62), (12.6, -76), (10.5, -80), (3, -83)]), B)
        for s in (-1, 1):
            cv.drawPath(recta([(s * .3, -45), (s * 10.3, -45), (s * 8.6, -22), (s * 7.8, -2), (s * 2.8, -2), (s * 1.8, -22)]), B)
            cv.drawPath(suave([(s * 2.6, -3), (s * 8, -3), (s * 12, -.6), (s * 11, .4), (s * 2.6, .4)]), B)
        _m(cv, brazo_i or [(-11, -76), (-14.6, -62), (-14, -46)], 5.2)
        _m(cv, brazo_d or [(11, -76), (14.6, -62), (14, -46)], 5.2)
    return f


def mujer(falda=17, vuelo=0, brazo_d=None, brazo_i=None, cabeza=0, cola=0, corona=False, corto=False):
    def f(cv):
        cv.save(); cv.rotate(cabeza, 0, -78)
        cv.drawOval(skia.Rect.MakeLTRB(-4.7, -94, 4.7, -80.5), B)
        if corona:
            cv.drawOval(skia.Rect.MakeLTRB(-5.6, -95.5, 5.6, -84), B); cv.drawPath(suave([(-5, -92), (-7.4, -82), (-7, -72), (-3, -72), (-2, -84)]), B)
            cv.drawPath(recta([(-4.8, -94), (-6.2, -100), (-2.8, -96.5), (0, -102.5), (2.8, -96.5), (6.2, -100), (4.8, -94)]), B)
        else:
            cv.drawOval(skia.Rect.MakeLTRB(-5.2, -95.5, 5.2, -85), B); cv.drawCircle(-4.6, -93.5, 3.5, B)
        cv.restore()
        cv.drawPath(recta([(-1.9, -83), (1.9, -83), (2.7, -76), (-2.7, -76)]), B)
        cv.drawPath(suave([(-2.6, -78), (-8, -75.5), (-8, -70), (-6.4, -65), (-5, -59), (0, -58), (5, -59), (6.4, -65), (8, -70), (8, -75.5), (2.6, -78)]), B)
        w = falda; y1 = -26 if corto else 0
        cv.drawPath(suave([(-4.8, -61), (-6 - vuelo * .55, -52), (-w * .62 - vuelo * .55, -32), (-w * .9 - vuelo * .2, -14 if not corto else -30), (-w - cola, y1), (-w * .4, y1 + 1.4), (w * .4, y1 + 1.4), (w, y1), (w * .9 + vuelo * .2, -14 if not corto else -30), (w * .62 + vuelo * .55, -32), (6 + vuelo * .55, -52), (4.8, -61)]), B)
        if corto:
            for s in (-1, 1):
                _m(cv, [(s * 3.4, -28), (s * 3.2, -12), (s * 3.4, -2)], 4)
        _m(cv, brazo_i or [(-7.4, -73), (-10.6, -61), (-9.6, -47)], 3.5)
        _m(cv, brazo_d or [(7.4, -73), (10.6, -61), (9.6, -47)], 3.5)
    return f


def pareja(cv):
    en(-15, 0, 1, hombre(brazo_d=[(11, -76), (15.5, -62), (15, -49)], cabeza=7))(cv)
    en(16, 0, .95, mujer(17, 0, brazo_i=[(-7.4, -73), (-12, -61), (-16.5, -51)], cabeza=-9, cola=0))(cv)


def vals(cv, corona=True):
    en(-13, 0, 1, hombre(brazo_i=[(-11, -76), (-22, -74), (-31, -83)], brazo_d=[(11, -76), (19, -68), (24, -64)], cabeza=6))(cv)
    en(16, 0, .97, mujer(33, 10, brazo_i=[(-7.4, -73), (-18, -80), (-29, -76)], brazo_d=[(7.4, -73), (4, -79), (-12, -80)], cabeza=-8, corona=corona), 3)(cv)


def familia(cv):
    en(-22, 0, 1, hombre(brazo_d=[(11, -76), (15.5, -62), (15.5, -48)]))(cv)
    en(23, 0, .94, mujer(16, 0, brazo_i=[(-7.4, -73), (-12, -62), (-15.5, -50)]))(cv)
    en(1, 0, .52, mujer(20, 3, corto=True, brazo_i=[(-7.4, -73), (-13, -82), (-15, -92)], brazo_d=[(7.4, -73), (13, -82), (15, -92)]))(cv)


def espera(cv):
    """Pareja esperando bebe."""
    en(-13, 0, 1, hombre(brazo_d=[(11, -76), (17, -64), (22, -55)], cabeza=8))(cv)
    en(14, 0, .95, mujer(13, 0, brazo_i=[(-7.4, -73), (-10, -62), (3, -52)], brazo_d=[(7.4, -73), (13, -64), (11, -54)], cabeza=-8))(cv)
    cv.drawOval(skia.Rect.MakeLTRB(9, -62, 27, -42), B)


def graduado(cv):
    hombre(brazo_i=[(-10, -74), (-17, -66), (-13, -52)], brazo_d=[(10, -76), (19, -86), (23, -102)])(cv)
    cv.drawPath(suave([(-4, -82), (-12.5, -78), (-17, -56), (-19, -18), (0, -15), (19, -18), (17, -56), (12.5, -78), (4, -82)]), B)
    cv.drawPath(recta([(-14, -97.5), (1, -92.5), (15, -98.5), (0, -103.5)]), B); cv.drawPath(recta([(-6, -97), (6, -97), (6, -91), (-6, -91)]), B)
    _m(cv, [(0, -98), (10.5, -96.5), (11, -88)], .9); cv.drawPath(recta([(10, -89), (12, -89), (12.8, -82), (9.2, -82)]), B)
    en(24, -106, 1, lambda c: c.drawRRect(skia.RRect.MakeRectXY(skia.Rect.MakeLTRB(-9, -2.2, 9, 2.2), 1, 1), B), -28)(cv)


def birrete_s(cv):
    cv.drawPath(recta([(-30, -3), (0, 9), (30, -3), (0, -15)]), B)
    cv.drawPath(suave([(-15, 1), (-14.5, 14), (0, 19), (14.5, 14), (15, 1), (0, 7)]), B)
    _m(cv, [(0, -4), (19, 3), (22, 15)], 1.3); cv.drawPath(recta([(20.5, 14), (23.5, 14), (25, 25), (19, 25)]), B)


def gente(r, y=600, n=9):
    def f(cv):
        for i in range(n):
            x = W * (i + .5) / n + r.uniform(-14, 14); e = r.uniform(.92, 1.24); t = y - r.uniform(74, 116) * e
            cv.drawOval(skia.Rect.MakeLTRB(x - 13 * e, t - 17 * e, x + 13 * e, t + 17 * e), B)
            cv.drawPath(suave([(x - 7 * e, t + 12 * e), (x - 29 * e, t + 30 * e), (x - 33 * e, t + 80 * e), (x - 33 * e, H + 60), (x + 33 * e, H + 60), (x + 33 * e, t + 80 * e), (x + 29 * e, t + 30 * e), (x + 7 * e, t + 12 * e)]), B)
            for s in (-1, 1):
                if r.random() < .72:
                    a = r.uniform(10, 34) * s; b = r.uniform(84, 124) * e
                    _m(cv, [(x + s * 25 * e, t + 40 * e), (x + s * 34 * e + a * .2, t - 2), (x + s * 26 * e + a, t - b * .72)], 11 * e)
                    cv.drawCircle(x + s * 26 * e + a, t - b * .72 - 3, 7.4 * e, B)
    return f


# ----- cosas -----
def globo(c, r, e=1.0):
    def f(cv):
        g = skia.Path(); g.moveTo(0, 40)
        g.cubicTo(-34, 14, -36, -40, 0, -42); g.cubicTo(36, -40, 34, 14, 0, 40); g.close()
        cl = [np.clip(c * 1.24 + .1, 0, 1), c, c * .70]
        p = pinc(); p.setShader(skia.GradientShader.MakeRadial((-11, -18), 62, [skia.Color4f(*[float(v) for v in q], .96).toColor() for q in cl], [0, .5, 1]))
        cv.drawPath(g, p); cv.drawPath(recta([(-4, 45), (4, 45), (0, 38)]), pinc(c * .7))
        cv.drawPath(suave([(-20, -24), (-14, -33), (-8, -35), (-13, -25), (-18, -15)]), pinc((1, 1, 1), .5))
        cv.drawPath(suave([(0, 45), (5, 80), (-4, 120), (r.uniform(-14, 14), 190)], False), pinc((1, 1, 1), .5, 1.2))
    return f


def pastel(E):
    def f(cv):
        cr = E.luz * .25 + .75 * np.array([1, .95, .9]); so = E.s * .25 + cr * .62
        y = 0
        for w, h in ((92, 58), (68, 50), (45, 42)):
            p = pinc(); p.setShader(skia.GradientShader.MakeLinear([(-w, 0), (w, 0)], [skia.Color4f(*[float(v) for v in q], 1).toColor() for q in (so * .82, cr, cr * .96, so * .7)], [0, .4, .62, 1]))
            cv.drawRRect(skia.RRect.MakeRectXY(skia.Rect.MakeLTRB(-w, y - h, w, y), 5, 5), p)
            q = skia.Path(); q.moveTo(-w, y - h + 4); q.lineTo(-w, y - h + 13); n = int(w / 9)
            for i in range(n):
                x0 = -w + 2 * w * i / n; x1 = -w + 2 * w * (i + 1) / n; q.quadTo((x0 + x1) / 2, y - h + 15 + E.r.uniform(6, 20), x1, y - h + 13)
            q.lineTo(w, y - h + 4); q.close(); cv.drawPath(q, pinc(E.ac[1] * .92))
            for i in range(int(w / 5.5)):
                cv.drawCircle(-w + 5 + i * (2 * w - 10) / max(1, int(w / 5.5) - 1), y - 3, 4.2, pinc(E.ac[0] * .96))
            y -= h
        for i in range(5):
            x = -30 + i * 15; cv.drawRRect(skia.RRect.MakeRectXY(skia.Rect.MakeLTRB(x - 2.4, y - 34, x + 2.4, y), 1, 1), pinc(E.ac[(i % 2) * 2 + 1]))
        cv.drawOval(skia.Rect.MakeLTRB(-108, -5, 108, 11), pinc(cr * .82))
    return f


def llama(cv, x, y, e):
    p = pinc(); p.setShader(skia.GradientShader.MakeRadial((x, y + 3 * e), 13 * e, [skia.Color4f(1, 1, .92, 1).toColor(), skia.Color4f(1, .86, .42, 1).toColor(), skia.Color4f(1, .52, .14, .85).toColor()], [0, .5, 1]))
    cv.drawPath(suave([(x, y - 15 * e), (x + 4.6 * e, y - 3 * e), (x + 3.9 * e, y + 5 * e), (x, y + 7.5 * e), (x - 3.9 * e, y + 5 * e), (x - 4.3 * e, y - 3 * e)]), p)


def copa(E):
    def f(cv):
        v = E.luz
        cuerpo = suave([(-19, -86), (-20, -50), (-15, -20), (-3, -4), (3, -4), (15, -20), (20, -50), (19, -86)], False)
        cv.drawPath(cuerpo, pinc(v, .17))
        q = suave([(-19.5, -66), (-19.5, -46), (-14.5, -19), (-3, -5), (3, -5), (14.5, -19), (19.5, -46), (19.5, -66)], False); q.close()
        p = pinc(); p.setShader(skia.GradientShader.MakeLinear([(-20, 0), (20, 0)], [skia.Color4f(*[float(x) for x in np.clip(E.ac[i] * k, 0, 1)], .82).toColor() for i, k in ((1, .8), (0, 1.05), (0, .95), (1, .72))], [0, .35, .6, 1]))
        cv.drawPath(q, p); cv.drawOval(skia.Rect.MakeLTRB(-19.5, -69.5, 19.5, -62.5), pinc(np.clip(E.ac[0] * 1.1, 0, 1), .9))
        for _ in range(26):
            cv.drawCircle(E.r.uniform(-14, 14), E.r.uniform(-62, -16), E.r.uniform(.6, 1.7), pinc((1, 1, 1), .75))
        cv.drawPath(cuerpo, pinc((1, 1, 1), .8, 1.3)); cv.drawOval(skia.Rect.MakeLTRB(-19, -89, 19, -83), pinc((1, 1, 1), .8, 1.1))
        cv.drawLine(-13, -78, -14, -44, pinc((1, 1, 1), .6, 2.4))
        cv.drawLine(0, -4, 0, 48, pinc((1, 1, 1), .72, 3)); cv.drawOval(skia.Rect.MakeLTRB(-18, 45, 18, 52), pinc(v, .55)); cv.drawOval(skia.Rect.MakeLTRB(-18, 45, 18, 52), pinc((1, 1, 1), .8, 1.2))
    return f


def anillo(R, g):
    def f(cv):
        for dg, cols in ((g, ('#7a4e16', '#f8dfa0', '#b27a2c', '#fff3cc', '#8e5f20')), (g * .34, ('#fff2c8', '#fffdf2', '#f2d083', '#ffffff', '#f6dc9c'))):
            p = pinc(g=dg); p.setShader(skia.GradientShader.MakeLinear([(-R, -R), (R, R)], [skia.Color4f(*[float(v) for v in rgb(c)], 1).toColor() for c in cols], [0, .28, .5, .72, 1]))
            cv.drawOval(skia.Rect.MakeLTRB(-R, -R * .92, R, R * .92), p)
    return f


def iglesia(cv):
    cv.drawRect(skia.Rect.MakeLTRB(-62, -78, 40, 0), B)
    cv.drawPath(suave([(-62, -76), (-36, -94), (-11, -100), (14, -94), (40, -76)], False), B)
    cv.drawRect(skia.Rect.MakeLTRB(40, -142, 82, 0), B)
    cv.drawPath(recta([(36, -142), (86, -142), (82, -148), (40, -148)]), B)
    cv.drawRect(skia.Rect.MakeLTRB(46, -178, 76, -148), B); cv.drawPath(suave([(44, -178), (48, -194), (61, -203), (74, -194), (78, -178)], False), B)
    for x, y, e in ((61, -203, 1), (-11, -99, .9)):
        cv.drawLine(x, y, x, y - 22 * e, pinc(g=3)); cv.drawLine(x - 7 * e, y - 14 * e, x + 7 * e, y - 14 * e, pinc(g=3))
    q = skia.Path(); q.addArc(skia.Rect.MakeLTRB(-118, -76, -62, -20), 180, 180); q.close(); cv.drawPath(q, B); cv.drawRect(skia.Rect.MakeLTRB(-118, -48, -62, 0), B)
    p = skia.Paint(AntiAlias=True, BlendMode=skia.BlendMode.kClear)
    for x, y, w, h in ((61, -154, 7, 18), (-11, -58, 8, 16)):
        cv.drawRRect(skia.RRect.MakeRectXY(skia.Rect.MakeLTRB(x - w, y - h, x + w, y), w, w), p)


def puerta_luz(cv):
    p = pinc(rgb('#ffd98a')); cv.drawRRect(skia.RRect.MakeRectXY(skia.Rect.MakeLTRB(-23, -40, 1, 6), 12, 12), p); cv.drawRRect(skia.RRect.MakeRectXY(skia.Rect.MakeLTRB(-19, -74, -3, -58), 8, 8), p)


def paloma(cv):
    cv.drawPath(suave([(-52, 6), (-34, -4), (-14, -7), (8, -9), (24, -16), (36, -15), (44, -9), (36, -6), (27, 2), (10, 13), (-12, 14), (-30, 12), (-50, 20), (-60, 17)]), B)
    cv.drawPath(suave([(12, -8), (10, -34), (-8, -62), (-34, -84), (-44, -86), (-42, -72), (-46, -66), (-40, -56), (-42, -48), (-34, -40), (-34, -32), (-24, -20), (-14, -6)]), B)
    cv.drawPath(suave([(18, -10), (30, -34), (26, -60), (12, -82), (10, -70), (2, -62), (4, -50), (-2, -40), (2, -22)]), B)


def oso(cv):
    for x, y, rx, ry in ((0, -34, 29, 33), (0, -84, 26, 23), (-21, -103, 9.5, 9.5), (21, -103, 9.5, 9.5), (-28, -44, 9, 19), (28, -44, 9, 19), (-19, -8, 14, 12), (19, -8, 14, 12)):
        cv.drawOval(skia.Rect.MakeLTRB(x - rx, y - ry, x + rx, y + ry), B)


def carriola(cv):
    q = skia.Path(); q.moveTo(-52, -62); q.lineTo(50, -62); q.cubicTo(50, -22, 24, -14, 0, -14); q.cubicTo(-30, -14, -52, -30, -52, -62); q.close(); cv.drawPath(q, B)
    q = skia.Path(); q.moveTo(-52, -66); q.cubicTo(-54, -106, -18, -122, 6, -114); q.lineTo(-4, -66); q.close(); cv.drawPath(q, B)
    _m(cv, [(48, -62), (62, -80), (78, -84)], 5); _m(cv, [(-34, -16), (0, -4), (32, -18)], 3)
    for x in (-32, 32):
        cv.drawCircle(x, 0, 19, pinc(g=4)); cv.drawCircle(x, 0, 4, B)
        for i in range(8):
            a = i * math.pi / 4; cv.drawLine(x, 0, x + 18 * math.cos(a), 18 * math.sin(a), pinc(g=1.3))


def arbol(r, x, y, e):
    def f(cv):
        cv.drawPath(suave([(x - 13 * e, y), (x - 7 * e, y - 70 * e), (x - 9 * e, y - 130 * e), (x + 7 * e, y - 130 * e), (x + 7 * e, y - 70 * e), (x + 15 * e, y)]), B)
        for a, l in ((-150, 90), (-120, 100), (-88, 110), (-58, 104), (-30, 92)):
            t = math.radians(a); _m(cv, [(x, y - 112 * e), (x + l * .5 * e * math.cos(t), y - 128 * e + l * .5 * e * math.sin(t)), (x + l * e * math.cos(t), y - 122 * e + l * e * math.sin(t))], 6 * e)
        for _ in range(900):
            a, q = r.uniform(0, 6.283), r.uniform(0, 1) ** .5
            px, py = x + 128 * e * q * math.cos(a), y - 200 * e + 88 * e * q * math.sin(a)
            if math.sin(px * .06 + 1) * math.sin(py * .07) > -.55:
                cv.drawOval(skia.Rect.MakeXYWH(px, py, r.uniform(5, 13) * e, r.uniform(4, 9) * e), B)
    return f


def guirnalda(E, x0, y0, x1, y1, cae, n):
    pts = [(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n + cae * 4 * (i / n) * (1 - i / n)) for i in range(n + 1)]
    E.sil(lambda cv: cv.drawPath(suave(pts, False), pinc(g=1.6)), borde=0)
    E.brillo(lambda cv: [cv.drawCircle(x, y + 6, 4.4, pinc(E.luz)) for x, y in pts[1:-1]], 9, 1.0)
    return E


def fuegos(E, x, y, R, c, n=34):
    def f(cv):
        for i in range(n):
            a = i * 6.283 / n + E.r.uniform(-.06, .06); q = R * E.r.uniform(.78, 1.06)
            for j in range(9):
                t = .22 + .78 * j / 8; cv.drawCircle(x + q * t * math.cos(a), y + q * t * math.sin(a) + 16 * t * t, .7 + 1.7 * t, pinc(c, .25 + .75 * t))
    return E.brillo(f, 5, 1.0)


def ciudad(E, y=600):
    r = E.r; xs = []; x = -10
    while x < W + 10:
        w = r.uniform(34, 66); xs.append((x, w, r.uniform(90, 250) * (1.12 if 140 < x < 330 else .82))); x += w - 2
    E.sil(lambda cv: [(cv.drawRect(skia.Rect.MakeLTRB(a, y - h, a + w, H), B), cv.drawRect(skia.Rect.MakeLTRB(a + w * .2, y - h - 13, a + w * .8, y - h + 2), B), cv.drawLine(a + w / 2, y - h - 13, a + w / 2, y - h - 38, pinc(g=2)) if w > 52 else 0) for a, w, h in xs], borde=.25)
    def f(cv):
        for a, w, h in xs:
            for px in np.arange(a + 7, a + w - 6, 9):
                for py in np.arange(y - h + 10, H, 13):
                    if r.random() < .33:
                        cv.drawRect(skia.Rect.MakeXYWH(float(px), float(py), 4, 6), pinc(E.ac[0], r.uniform(.35, .95)))
    return E.brillo(f, 3, .7)


def corona(cv):
    q = skia.Path(); q.moveTo(-88, 24); q.quadTo(0, 52, 88, 24)
    for x, y in ((104, -44), (66, -8), (54, -66), (27, -8), (0, -86), (-27, -8), (-54, -66), (-66, -8), (-104, -44)):
        q.lineTo(x, y)
    q.close()
    p = pinc(); p.setShader(skia.GradientShader.MakeLinear([(-100, -60), (100, 40)], [skia.Color4f(*[float(v) for v in rgb(c)], 1).toColor() for c in ('#8a5d1e', '#f9e2a6', '#c08a38', '#fff4d0', '#a87428', '#f0cf86')], [0, .2, .42, .6, .8, 1]))
    cv.drawPath(q, p); g = pinc(g=2); g.setShader(p.getShader()); cv.drawPath(q, pinc(rgb('#fff6d8'), .7, 1.6))
    cv.drawPath(suave([(-88, 26), (0, 53), (88, 26)], False), pinc(rgb('#a8782e'), 1, 13)); cv.drawPath(suave([(-88, 23), (0, 50), (88, 23)], False), pinc(rgb('#ffe9b0'), 1, 3))
    for x, y in ((104, -46), (54, -68), (0, -89), (-54, -68), (-104, -46)):
        cv.drawCircle(x, y, 7, pinc(rgb('#fff8ea'))); cv.drawCircle(x + 1.5, y + 2, 5, pinc(rgb('#e8cfae'), .7))
    for i in range(7):
        t = -72 + i * 24; cv.drawOval(skia.Rect.MakeXYWH(t - 5, 38 - (t / 88) ** 2 * 22 - 5, 10, 11), pinc(rgb('#fff2f2') if i % 2 else rgb('#d2506e')))


def caliz(cv):
    p = pinc(); p.setShader(skia.GradientShader.MakeLinear([(-46, 0), (46, 0)], [skia.Color4f(*[float(v) for v in rgb(c)], 1).toColor() for c in ('#7a4e16', '#fbe6a8', '#c48c36', '#fff6d2', '#a06c22', '#6b4312')], [0, .24, .46, .62, .84, 1]))
    cv.drawPath(recta([(-44, -112), (44, -112), (43, -110), (-43, -110)]), p)
    q = skia.Path(); q.moveTo(-44, -112); q.cubicTo(-42, -64, -20, -48, -7, -44); q.lineTo(7, -44); q.cubicTo(20, -48, 42, -64, 44, -112); q.close(); cv.drawPath(q, p)
    cv.drawPath(suave([(-6, -46), (-5, -34), (-12, -28), (-5, -21), (-6, -10), (-18, -2), (-38, 5), (-39, 11), (39, 11), (38, 5), (18, -2), (6, -10), (5, -21), (12, -28), (5, -34), (6, -46)]), p)
    cv.drawOval(skia.Rect.MakeLTRB(-44, -118, 44, -106), pinc(rgb('#6b3a14'))); cv.drawOval(skia.Rect.MakeLTRB(-44, -118, 44, -106), pinc(rgb('#fff0c0'), 1, 2))


# ----- escenas -----
def s_pareja(E, f=pareja, e=2.55, x=240, hor=448):
    E.cielo((x, 330), 250, 118, hor); E.sil(lambda cv: [en(80 + i * 34, 128 + 16 * math.sin(i * 2.1), .20 + .05 * (i % 2), paloma, -10, i % 2 == 0)(cv) for i in range(3)], borde=0) if f is pareja else 0
    E.pasto(hor + 28, 30); E.sil(en(x, hor + 40, e, f)); E.pasto(hor + 62, 52); E.flores(596, 7)


def s_vals(E, corona=True):
    E.cielo((240, 300), 260, 0, 470).bokeh(30, 20, 330, (9, 30), .5)
    for i in range(3):
        guirnalda(E, -20, 60 + i * 26, 500, 40 + i * 34, 46 + i * 12, 12)
    E.sil(lambda cv: cv.drawRect(skia.Rect.MakeLTRB(0, 520, W, H), B), blur=10, borde=0, k=.8); E.sil(en(240, 530, 3.35, lambda cv: vals(cv, corona))); E.bokeh(8, 520, 600, (16, 40), .22)


def s_quince(E):
    E.cielo((240, 300), 250, 150, 470).bokeh(14, 20, 200, (6, 20), .4)
    E.sil(en(240, 540, 3.7, mujer(38, 15, brazo_i=[(-7.4, -73), (-16, -63), (-17, -50)], brazo_d=[(7.4, -73), (16, -63), (17, -50)], corona=True))); E.pasto(548, 26); E.flores(604, 9)


def s_corona(E):
    E.cielo((250, 190), 270, 0, 380).bokeh(30, 10, 330, (12, 42), .46)
    E.pinta(lambda cv: cv.drawPath(suave([(30, 430), (120, 398), (240, 412), (360, 398), (450, 430), (470, 520), (440, 600), (40, 600), (10, 520)]), pinc(rgb(E.p['c'][1]) * .72)), 5)
    E.sil(lambda cv: cv.drawOval(skia.Rect.MakeLTRB(116, 396, 364, 436), B), blur=9, borde=0, k=.6); E.pinta(en(240, 372, 1.35, corona)); E.brillo(lambda cv: [cv.drawCircle(x, y, 2.6, pinc()) for x, y in ((240, 252), (167, 282), (313, 282), (300, 388))], 7, .9)


def s_pastel(E):
    E.cielo((240, 210), 260, 0, 430).bokeh(28, 10, 380, (10, 36), .44)
    E.sil(lambda cv: cv.drawRect(skia.Rect.MakeLTRB(0, 500, W, H), B), blur=3, borde=.2, k=.85); E.pinta(en(240, 508, 1.62, pastel(E)))
    y = 508 - 1.62 * 184; E.brillo(lambda cv: [llama(cv, 240 + 1.62 * (-30 + i * 15), y - 12, 1.05) for i in range(5)], 13, 1)


def s_copas(E):
    E.cielo((240, 230), 260, 0, 520).bokeh(34, 0, 560, (12, 44), .46)
    f = copa(E); E.pinta(varios(en(176, 392, 2.2, f, 15), en(304, 392, 2.2, f, -15)))
    E.brillo(lambda cv: [cv.drawCircle(240 + E.r.normal() * 34, 176 - abs(E.r.normal()) * 52, E.r.uniform(1, 3.6), pinc(E.ac[0])) for _ in range(42)], 5, .9)


def s_anillos(E):
    E.cielo((280, 190), 260, 0, 390).bokeh(30, 0, 360, (14, 46), .46)
    E.sil(lambda cv: (cv.drawOval(skia.Rect.MakeLTRB(96, 452, 286, 486), B), cv.drawOval(skia.Rect.MakeLTRB(206, 462, 390, 494), B)), blur=11, borde=0, k=.5)
    a, b = en(196, 384, 1, anillo(86, 17), -12), en(298, 400, 1, anillo(74, 13), 16)
    E.pinta(a); E.pinta(b)
    E.pinta(lambda cv: (cv.save(), cv.clipRect(skia.Rect.MakeLTRB(200, 280, 300, 372)), a(cv), cv.restore()))
    def d(cv):
        cv.save(); cv.translate(318, 322); cv.rotate(16)
        cv.drawPath(recta([(-17, -8), (-9, -18), (9, -18), (17, -8), (0, 13)]), pinc(rgb('#f4fbff')))
        for q, k in (([(-17, -8), (-6, -8), (0, 13)], .55), ([(17, -8), (6, -8), (0, 13)], .75), ([(-6, -8), (6, -8), (0, -18)], .3)):
            cv.drawPath(recta(q), pinc(rgb('#8fb0cc'), k))
        cv.restore()
    E.pinta(d); E.brillo(lambda cv: [(cv.drawLine(x - r, y, x + r, y, pinc((1, 1, 1), .9, 1.4)), cv.drawLine(x, y - r, x, y + r, pinc((1, 1, 1), .9, 1.4))) for x, y, r in ((318, 306, 20), (128, 336, 12), (236, 454, 9))], 5, .8)


def s_vela(E):
    E.cielo((240, 190), 210, 0, 520).bokeh(18, 20, 420, (8, 26), .3)
    c = np.array([1, .96, .88]) * .97
    def f(cv):
        p = pinc(); p.setShader(skia.GradientShader.MakeLinear([(200, 0), (280, 0)], [skia.Color4f(*[float(v) for v in q], 1).toColor() for q in (c * .72, c, c * .97, c * .62)], [0, .36, .6, 1]))
        cv.drawRRect(skia.RRect.MakeRectXY(skia.Rect.MakeLTRB(200, 262, 280, 640), 9, 9), p); cv.drawOval(skia.Rect.MakeLTRB(200, 254, 280, 276), pinc(np.clip(c * 1.03, 0, 1)))
        for x, l in ((212, 60), (262, 92), (272, 44)):
            cv.drawPath(suave([(x - 6, 264), (x - 5, 264 + l), (x, 270 + l), (x + 5, 264 + l), (x + 6, 264)]), pinc(c))
        g = E.p['ac'][1]; cv.drawLine(240, 352, 240, 470, pinc(rgb('#b98528'), 1, 8)); cv.drawLine(210, 392, 270, 392, pinc(rgb('#b98528'), 1, 8)); cv.drawLine(239, 353, 239, 469, pinc(rgb('#ffe6a2'), 1, 2.6)); cv.drawLine(211, 391, 269, 391, pinc(rgb('#ffe6a2'), 1, 2.6))
        cv.drawLine(240, 264, 240, 238, pinc(rgb('#3a2418'), 1, 3))
    E.pinta(f); E.brillo(lambda cv: llama(cv, 240, 208, 3.1), 26, 1); E.flores(610, 10, (18, 36), 5)


def s_iglesia(E):
    E.cielo((300, 330), 260, 74, 460); E.sil(lambda cv: [en(100 + i * 44, 110 + 24 * math.sin(i * 1.7), .22, paloma, -8, i % 2 == 0)(cv) for i in range(4)], borde=0)
    f = en(232, 488, 1.52, iglesia); E.sil(f, borde=.5); E.brillo(en(232, 488, 1.52, puerta_luz), 8, .8); E.pasto(494, 26)
    E.sil(lambda cv: [en(x, 500, .3, h)(cv) for x, h in ((170, hombre()), (182, mujer()), (262, mujer()))], borde=.2); E.pasto(548, 50); E.flores(600, 8)


def s_paloma(E):
    E.cielo((240, 120), 290, 0, 560, 17); E.sil(en(236, 330, 2.5, paloma, -8), np.array([1, .995, .98]) * .97, 0, .9)
    E.brillo(lambda cv: [cv.drawCircle(E.r.uniform(40, 440), E.r.uniform(60, 520), E.r.uniform(.8, 2.6), pinc(E.luz)) for _ in range(46)], 4, .7)


def s_caliz(E):
    E.cielo((240, 200), 270, 0, 470, 21); E.sil(lambda cv: cv.drawRect(skia.Rect.MakeLTRB(0, 516, W, H), B), blur=4, borde=.2, k=.7)
    E.brillo(lambda cv: cv.drawCircle(240, 188, 56, pinc(np.array([1, .97, .88]))), 18, .95); E.pinta(lambda cv: (cv.drawCircle(240, 188, 55, pinc(rgb('#fffaf0'))), cv.drawLine(240, 160, 240, 216, pinc(rgb('#d9b878'), .8, 4)), cv.drawLine(218, 180, 262, 180, pinc(rgb('#d9b878'), .8, 4))))
    E.pinta(en(240, 506, 2.05, caliz)); E.flores(612, 10, (18, 34), 5)


def s_globos(E):
    E.cielo((330, 250), 280, 0, 640).bokeh(14, 60, 560, (8, 24), .3); r = E.r; L = []
    for x, y, e in ((150, 200, 1.35), (330, 170, 1.5), (240, 120, 1.25), (90, 330, 1.2), (390, 330, 1.3), (240, 290, 1.75)):
        L.append((x, y, e, E.ac[len(L) % 4] if len(L) % 4 else E.ac[1] * .5 + E.ac[2] * .5))
    for x, y, e, c in L[:3]:
        E.pinta(en(x, y, e, globo(c, r)), 1.6)
    for x, y, e, c in L[3:]:
        E.pinta(en(x, y, e, globo(c, r)))


def s_gente(E):
    E.cielo((240, 300), 290, 0, 640, 23).bokeh(20, 0, 300, (6, 20), .4)
    for i in range(2):
        guirnalda(E, -20, 40 + i * 60, 500, 70 + i * 24, 70, 11)
    E.sil(gente(E.r, 540, 11), blur=2.2, k=.62); E.sil(gente(E.r, 626, 7))
    E.pinta(lambda cv: [cv.drawPath(recta([(x, y), (x + w, y + 3), (x + w - 2, y + 8), (x - 1, y + 6)]), pinc(E.ac[int(i % 4)])) for i, (x, y, w) in enumerate(zip(E.r.uniform(0, W, 60), E.r.uniform(0, 430, 60), E.r.uniform(5, 11, 60)))], .5)


def s_fuegos(E):
    E.cielo((240, 520), 260, 0, 640)
    for x, y, R, i in ((150, 170, 112, 0), (338, 128, 92, 1), (306, 300, 82, 2), (92, 330, 58, 3)):
        fuegos(E, x, y, R, E.ac[i])
    ciudad(E, 640)


def s_birretes(E):
    E.cielo((240, 420), 320, 0, 640).bokeh(16, 200, 560, (8, 26), .3)
    for x, y, e, g, b in ((110, 330, 1.2, -24, 2.4), (380, 300, 1.1, 30, 2.4), (250, 90, 1.5, 12, .8), (130, 150, 2.3, -16, 0), (352, 178, 2.8, 20, 0)):
        E.sil(en(x, y, e, birrete_s, g), blur=b, borde=.7)
    E.sil(gente(E.r, 650, 7), borde=.6)


def s_graduado(E):
    E.cielo((240, 320), 260, 132, 470); E.pasto(500, 24); E.sil(en(232, 512, 3.05, graduado)); E.pasto(540, 46); E.flores(604, 6)


def s_oso(E):
    E.cielo((240, 260), 270, 150, 640); r = E.r
    E.brillo(lambda cv: [cv.drawPath(estrella(r.uniform(20, 460), r.uniform(30, 330), r.uniform(3, 8)), pinc()) for _ in range(26)], 4, .8)
    nubes(E, 470, .55, 5); E.sil(en(240, 492, 2.15, oso), E.ac[3] * .35 + E.s * .65); nubes(E, 520, .95, 2)


def s_carriola(E):
    E.cielo((250, 290), 270, 140, 470); E.pasto(500, 26); E.sil(en(236, 484, 2.1, carriola)); E.pinta(en(392, 250, .9, globo(E.ac[3], E.r))); E.pasto(546, 44); E.flores(604, 9)


def s_movil(E):
    E.cielo((240, 330), 300, 0, 640).bokeh(14, 60, 560, (10, 30), .3)
    L = ((90, 210, 26, 0), (165, 330, 34, 1), (315, 300, 30, 3), (396, 190, 24, 2)); E.sil(lambda cv: ([cv.drawLine(x, 0, x, y, pinc(g=1.5)) for x, y, _, _ in L], cv.drawLine(240, 0, 240, 170, pinc(g=1.5))), borde=0, k=.6)
    for x, y, q, i in L:
        E.pinta(lambda cv: cv.drawPath(estrella(x, y + q * .8, q), pinc(E.ac[i] * .97)))
    q = skia.Path(); q.addCircle(240, 236, 66); m = skia.Path(); m.addCircle(270, 216, 58)
    E.pinta(lambda cv: cv.drawPath(skia.Op(q, m, skia.PathOp.kDifference_PathOp), pinc(E.ac[1]))); nubes(E, 520, .95, 2)


def estrella(x, y, r, k=.5):
    return suave([(x + (r if i % 2 == 0 else r * k) * math.cos(-math.pi / 2 + i * math.pi / 5), y + (r if i % 2 == 0 else r * k) * math.sin(-math.pi / 2 + i * math.pi / 5)) for i in range(10)])


def nubes(E, y, k, blur):
    r = E.r; L = [(r.uniform(-20, W + 20), y + r.uniform(-14, 40), r.uniform(34, 74)) for _ in range(20)]
    return E.pinta(lambda cv: ([cv.drawCircle(a, b, c, pinc((1, .975, .965))) for a, b, c in L], cv.drawRect(skia.Rect.MakeLTRB(0, y + 26, W, H), pinc((1, .975, .965)))), blur, k)


def s_arbol(E):
    E.cielo((300, 330), 260, 84, 456); E.sil(arbol(E.r, 108, 486, 1.45)); guirnalda(E, 150, 190, 500, 130, 66, 9); guirnalda(E, 160, 226, 500, 214, 54, 8); E.pasto(482, 28)
    E.sil(en(318, 508, 1.55, pareja)); E.pasto(544, 52); E.flores(602, 8)


def s_banca(E):
    E.cielo((262, 300), 280, 96, 470); E.sil(arbol(E.r, 416, 500, 1.35)); E.pasto(486, 22)
    def f(cv):
        for x, e, a in ((196, 1.0, 9), (284, .93, -11)):
            cv.save(); cv.rotate(a * .4, x, 480); cv.drawPath(suave([(x - 13, 338), (x - 42 * e, 360), (x - 47 * e, 420), (x - 44 * e, 500), (x + 44 * e, 500), (x + 47 * e, 420), (x + 42 * e, 360), (x + 13, 338)]), B)
            cv.rotate(a, x, 340); cv.drawOval(skia.Rect.MakeLTRB(x - 21 * e, 280, x + 21 * e, 344), B)
            if a < 0:
                cv.drawOval(skia.Rect.MakeLTRB(x - 25, 274, x + 25, 332), B); cv.drawCircle(x, 282, 13, B)
            cv.restore()
        _m(cv, [(232, 384), (270, 404), (318, 398)], 19)
        for y in (418, 444, 470):
            cv.drawRRect(skia.RRect.MakeRectXY(skia.Rect.MakeLTRB(96, y, 384, y + 17), 4, 4), B)
        for x in (112, 360):
            cv.drawRect(skia.Rect.MakeLTRB(x, 410, x + 9, 560), B)
    E.sil(f); E.pasto(552, 50); E.flores(604, 7)


GUION = {
    'botanica': (s_pareja, s_anillos, s_arbol, s_copas, s_iglesia),
    'gala': (s_quince, s_corona, s_vals, s_pastel, s_copas),
    'talavera': (lambda E: s_pareja(E, familia, 2.45), s_paloma, s_iglesia, s_vela, s_globos),
    'vitral': (s_caliz, s_iglesia, s_vela, s_paloma, lambda E: s_pareja(E, familia, 2.45)),
    'nubes': (lambda E: s_pareja(E, espera, 2.6), s_oso, s_globos, s_carriola, s_movil),
    'fiesta': (s_gente, s_pastel, s_globos, s_fuegos, s_copas),
    'deco': (s_graduado, s_birretes, s_fuegos, s_copas, s_gente),
    'album': (s_banca, lambda E: s_vals(E, False), s_anillos, s_pastel, s_arbol),
}

if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for d in (sys.argv[2:] or list(GUION)):
        kb = []
        for i, f in enumerate(GUION[d], 1):
            E = Escena(d, 40 + i * 7 + len(d)); f(E)
            kb.append(E.guarda(os.path.join(out, 'foto-%s-%d.webp' % (d, i))))
        print(d, kb, 'KB')
