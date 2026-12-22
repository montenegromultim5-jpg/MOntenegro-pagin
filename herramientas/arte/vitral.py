"""Vitral para la primera comunion: ventana con roseton, caliz, trigo y uvas. Uso: python vitral.py <salida> [color...]"""
import math
import os
import sys

import skia

from acuarela import *
from relieve import guarda, luz, _norm

PAL = {  # rojo, rojo oscuro, azul, azul claro, verde, ambar, oro, marfil, violeta
    'luz': ('#b3202f', '#6d0f22', '#1d3f9b', '#5f9fdc', '#2f7d4f', '#ee9a2c', '#f6c84f', '#f7ecc8', '#6b3a8f'),
    'azul': ('#1f55a8', '#122f6e', '#173a86', '#7fc0ea', '#3a8f93', '#f0b03c', '#f7d269', '#f3f3e2', '#4c62b8'),
    'rosa': ('#c5486f', '#8a2850', '#8b4a8f', '#f0a9bd', '#7f9f63', '#f1a95a', '#f8d37c', '#fbeedd', '#b06aa8'),
}


def P(*xy):
    p = skia.Path()
    p.moveTo(*xy[0])
    for q in xy[1:]:
        if len(q) == 2:
            p.lineTo(*q)
        elif len(q) == 4:
            p.quadTo(*q)
        else:
            p.cubicTo(*q)
    p.close()
    return p


def circ(x, y, r):
    p = skia.Path(); p.addCircle(x, y, r); return p


def pol(cx, cy, r, a):
    a = math.radians(a)
    return cx + r * math.cos(a), cy + r * math.sin(a)


def sector(cx, cy, r0, r1, a0, a1):
    p = skia.Path()
    p.arcTo(skia.Rect.MakeLTRB(cx - r1, cy - r1, cx + r1, cy + r1), a0, a1 - a0, True)
    p.arcTo(skia.Rect.MakeLTRB(cx - r0, cy - r0, cx + r0, cy + r0), a1, a0 - a1, False)
    p.close()
    return p


class Vidriera:
    def __init__(self, w, h, semilla=1, k=1.5, plomo=5.0):
        self.w, self.h, self.k, self.pl = w, h, k, plomo
        W, H = int(w * k), int(h * k)
        self.col, self.lin, self.pin = skia.Surface(W, H), skia.Surface(W, H), skia.Surface(W, H)
        for s in (self.col, self.lin, self.pin):
            s.getCanvas().clear(skia.ColorBLACK)
            s.getCanvas().scale(k, k)
        self.r = np.random.default_rng(semilla)

    def pieza(self, path, color, plomo=None, varia=0.16, clip=None):
        c = rgb(color) * (1 + self.r.normal(0, varia)) + self.r.normal(0, 0.018, 3)
        c = np.clip(c, 0, 1)
        q = skia.Color4f(float(c[0]), float(c[1]), float(c[2]), 1)
        for s in (self.col, self.lin, self.pin):
            cv = s.getCanvas()
            cv.save()
            if clip is not None:
                cv.clipPath(clip, skia.ClipOp.kIntersect, True)
        self.col.getCanvas().drawPath(path, skia.Paint(AntiAlias=True, Color4f=q))
        self.lin.getCanvas().drawPath(path, skia.Paint(AntiAlias=True, Color=skia.ColorBLACK))
        self.pin.getCanvas().drawPath(path, skia.Paint(AntiAlias=True, Color=skia.ColorBLACK))
        self.lin.getCanvas().drawPath(path, skia.Paint(AntiAlias=True, Color=skia.ColorWHITE, Style=skia.Paint.kStroke_Style, StrokeWidth=plomo or self.pl, StrokeJoin=skia.Paint.kRound_Join))
        for s in (self.col, self.lin, self.pin):
            s.getCanvas().restore()

    def grisalla(self, path, ancho=1.6, a=1.0, relleno=False):
        g = int(255 * a)
        self.pin.getCanvas().drawPath(path, skia.Paint(AntiAlias=True, Color=skia.ColorSetRGB(g, g, g), Style=skia.Paint.kFill_Style if relleno else skia.Paint.kStroke_Style, StrokeWidth=ancho, StrokeCap=skia.Paint.kRound_Cap))

    def dibuja(self, foco=(0.5, 0.38), brillo=1.0, aura=0.5):
        f = lambda s, i: np.asarray(s.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType))[..., :i].astype(np.float32) / 255
        c, l, g = f(self.col, 3), f(self.lin, 3)[..., 0], f(self.pin, 3)[..., 0]
        H, W = l.shape
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        r = self.r
        # vidrio: vetas, burbujas y fuerza de la luz de atras
        v = ruido((H, W), 26, r, 3) - .5
        ve = ndi.gaussian_filter(r.normal(size=(H, W)), (1.2, 13)); ve /= ve.std()
        ve2 = ndi.gaussian_filter(r.normal(size=(H, W)), (15, 1.4)); ve2 /= ve2.std()
        d = np.hypot((xx - W * foco[0]) / (W * .85), (yy - H * foco[1]) / (H * .62))
        lz = 0.60 + 0.74 * np.exp(-(d * 1.15) ** 2)
        t = lz * (1 + 0.34 * v + 0.05 * ve + 0.05 * ve2) * brillo
        img = np.clip(c, 0.004, 1) ** (1.0 / np.clip(t, .45, 1.9)[..., None]) * (0.55 + 0.52 * t[..., None])
        img = np.clip(img, 0, 1.15)
        img *= (1 - 0.86 * np.clip(g, 0, 1))[..., None]
        # plomo con volumen
        n = ndi.distance_transform_edt(l > .5)
        z = np.sqrt(np.clip(1 - (1 - np.clip(n / (self.pl * self.k * .5), 0, 1)) ** 2, 0, 1)) * self.pl * self.k * .42
        dif, esp, _ = luz(ndi.gaussian_filter(z, .8), 1.0, -120, 48)
        pl = rgb('#26262b')[None, None] * (0.35 + 0.8 * dif[..., None]) + (esp[..., None] ** 24) * .34
        # sombra del plomo sobre el vidrio
        s = ndi.gaussian_filter(l, 2.2 * self.k)[..., None]
        img = img * (1 - .42 * s)
        img = img * (1 - l[..., None]) + pl * l[..., None]
        au = np.stack([ndi.gaussian_filter(np.clip(img[..., i] - .42, 0, 1), 9 * self.k) for i in range(3)], 2)
        img = 1 - (1 - np.clip(img, 0, 1)) * (1 - np.clip(au * aura, 0, 1))
        return Image.fromarray((np.clip(img, 0, 1) * 255 + .5).astype(np.uint8)).resize((self.w, self.h), Image.LANCZOS)


def roseton(V, cx, cy, R, pal, caliz=True):
    ro, rd, az, ac, ve, am, oro, ma, vi = pal
    V.pieza(circ(cx, cy, R), am, 8)
    n = 24
    for i in range(n):                                    # orilla
        V.pieza(sector(cx, cy, R * .90, R, i * 360 / n, (i + 1) * 360 / n), (ro, oro)[i % 2])
    n = 12
    for i in range(n):                                    # petalos goticos
        a = i * 30 - 90
        V.pieza(sector(cx, cy, R * .40, R * .90, a - 15, a + 15), (az, rd)[i % 2])
        x0, y0 = pol(cx, cy, R * .43, a); xm, ym = pol(cx, cy, R * .87, a)
        l1, l2 = pol(cx, cy, R * .70, a - 11.5), pol(cx, cy, R * .70, a + 11.5)
        k1, k2 = pol(cx, cy, R * .56, a - 9.5), pol(cx, cy, R * .56, a + 9.5)
        q1, q2 = pol(cx, cy, R * .86, a - 9.5), pol(cx, cy, R * .86, a + 9.5)
        V.pieza(P((x0, y0), (*k1, *l1), (*q1, xm, ym), (*q2, *l2), (*k2, x0, y0)), (ac, vi)[i % 2])
        c = pol(cx, cy, R * .715, a)
        V.pieza(circ(*c, R * .062), oro, 3.4)
        b = pol(cx, cy, R * .845, a + 15)
        V.pieza(circ(*b, R * .040), ma, 3.2)
    V.pieza(circ(cx, cy, R * .42), oro, 6)
    for i in range(16):
        V.pieza(sector(cx, cy, 0.5, R * .405, i * 22.5 - 11.25, i * 22.5 + 11.25), (ac, ma)[i % 2] if caliz else (az, ac)[i % 2], 3)
    if not caliz:
        V.pieza(circ(cx, cy, R * .17), oro, 4)
        for i in range(8):
            V.pieza(circ(*pol(cx, cy, R * .27, i * 45), R * .055), ro, 3)
        return
    s = R * .42 / 100                                     # caliz y hostia (caja de 100)
    Q = lambda *p: P(*[tuple((cx if j % 2 == 0 else cy) + v * s for j, v in enumerate(q)) for q in p])
    V.pieza(circ(cx, cy - 40 * s, 31 * s), ma, 4)
    V.grisalla(circ(cx, cy - 40 * s, 26 * s), 1.3, .7)
    cr = skia.Path()
    for a, b in (((0, -58), (0, -23)), ((-11, -47), (11, -47))):
        cr.moveTo(cx + a[0] * s, cy + a[1] * s); cr.lineTo(cx + b[0] * s, cy + b[1] * s)
    V.grisalla(cr, 3.4 * s, .85)
    V.pieza(Q((-33, -8), (33, -8), (33, 22, 10, 30), (6, 34), (6, 52), (24, 60, 27, 72), (-27, 72), (-24, 60, -6, 52), (-6, 34), (-10, 30), (-33, 22, -33, -8)), am, 4)
    V.pieza(Q((-33, -8), (33, -8), (33, -1), (-33, -1)), oro, 3)
    V.pieza(circ(cx, cy + 43 * s, 9 * s), ro, 3)


def tira_(V, x0, y0, x1, y1, a, color, plomo=2.4):
    d = np.array([x1 - x0, y1 - y0], float); d /= np.hypot(*d)
    n = np.array([-d[1], d[0]]) * a / 2
    V.pieza(P((x0 + n[0], y0 + n[1]), (x1 + n[0], y1 + n[1]), (x1 - n[0], y1 - n[1]), (x0 - n[0], y0 - n[1])), color, plomo, .08)


def trigo(V, x, y, L, ang, oro, am):
    px, py = pol(x, y, L * .5, ang)
    tira_(V, x, y, px, py, 8, am)
    qx, qy = pol(x, y, L * .34, ang + 180)               # tallo debajo del mono
    tira_(V, x, y, qx, qy, 8, am)
    for k in range(9):
        t = k / 8
        px, py = pol(x, y, L * (.45 + .55 * t), ang)
        for sg in (-1, 1):
            a = ang + sg * 34
            ex, ey = pol(px, py, L * .19, a)
            c1, c2 = pol(px, py, L * .12, a - 34), pol(px, py, L * .12, a + 34)
            V.pieza(P((px, py), (*c1, ex, ey), (*c2, px, py)), (oro, am)[k % 2], 2.6, .10)


def parra(V, x, y, R, giro_, ve):
    """Hoja de parra de cinco puntas con sus nervaduras."""
    pun = ((0, 1.0), (62, .86), (-62, .86), (122, .66), (-122, .66))
    pts = []
    for t in np.arange(-180, 180, 4.0):
        r = max([l * (.50 + .50 * math.exp(-(((t - a + 180) % 360 - 180) / 17.0) ** 2)) for a, l in pun])
        r *= 1 - .55 * math.exp(-((abs(t) - 180) / 15.0) ** 2)
        r *= 1 + .035 * math.sin(math.radians(t * 15))
        pts.append(pol(x, y, R * r, t + giro_))
    V.pieza(P(*pts), ve, 3.2, .06)
    n = skia.Path()
    for a, l in pun:
        n.moveTo(x, y); n.lineTo(*pol(x, y, R * l * .82, a + giro_))
    V.grisalla(n, 1.6, .7)


def uvas(V, x, y, r, vi, ve, am):
    tira_(V, x, y - r * 5.6, x, y - r * .6, 8, am)
    parra(V, x - r * 2.5, y - r * 2.7, r * 3.0, 200, ve)
    parra(V, x + r * 2.5, y - r * 2.7, r * 3.0, -20, ve)
    for f, n in enumerate((4, 5, 4, 3, 2, 1)):
        for i in range(n):
            px, py = x + (i - (n - 1) / 2) * r * 1.86, y + f * r * 1.62
            V.pieza(circ(px, py, r), vi, 2.8, .11)
            b = skia.Path(); b.addArc(skia.Rect.MakeLTRB(px - r * .62, py - r * .62, px + r * .62, py + r * .62), 20, 100)
            V.grisalla(b, 1.4, .45)


def ventana(pal, w=800, h=1700):
    ro, rd, az, ac, ve, am, oro, ma, vi = pal
    V = Vidriera(w, h, 5)
    B = 58
    # fondo: rombos claros
    V.pieza(P((0, 0), (w, 0), (w, h), (0, h)), ac)
    dx, dy = 62, 84
    tint = [ac, ma, ac, '#dfeaf0', ma, am]
    cl = P((B, B), (w - B, B), (w - B, h - B), (B, h - B))
    for j in range(-1, int(h / dy) + 2):
        for i in range(-1, int(w / dx) + 2):
            for ox, oy in ((0, 0), (dx / 2, dy / 2)):
                x, y = i * dx + ox + w / 2 % dx, j * dy + oy
                V.pieza(P((x, y - dy / 2), (x + dx / 2, y), (x, y + dy / 2), (x - dx / 2, y)), tint[int(V.r.integers(0, len(tint)))], 3, .1, cl)
    # orilla de piezas
    def tira(x0, y0, x1, y1, n, vert):
        for i in range(n):
            a, b = i / n, (i + 1) / n
            q = P((x0, y0 + (y1 - y0) * a), (x1, y0 + (y1 - y0) * a), (x1, y0 + (y1 - y0) * b), (x0, y0 + (y1 - y0) * b)) if vert else P((x0 + (x1 - x0) * a, y0), (x0 + (x1 - x0) * b, y0), (x0 + (x1 - x0) * b, y1), (x0 + (x1 - x0) * a, y1))
            V.pieza(q, (ro, az, am, ve)[i % 4])
            cx, cy = ((x0 + x1) / 2, y0 + (y1 - y0) * (a + b) / 2) if vert else (x0 + (x1 - x0) * (a + b) / 2, (y0 + y1) / 2)
            if i % 2 == 0:
                V.pieza(P((cx, cy - 15), (cx + 15, cy), (cx, cy + 15), (cx - 15, cy)), oro, 3)
    tira(0, B, B, h - B, 18, True); tira(w - B, B, w, h - B, 18, True); tira(B, 0, w - B, B, 10, False); tira(B, h - B, w - B, h, 10, False)
    for x, y in ((0, 0), (w - B, 0), (0, h - B), (w - B, h - B)):
        V.pieza(P((x, y), (x + B, y), (x + B, y + B), (x, y + B)), rd)
        V.pieza(circ(x + B / 2, y + B / 2, 17), oro, 3.4)
    # arcos goticos abajo, con trigo y uvas
    y0, y1 = h - B, h * .60
    for k, (a, b) in enumerate(((B, w / 2), (w / 2, w - B))):
        m = (a + b) / 2
        ar = P((a, y0), (a, y1 + 110), (a, y1 + 10, m, y1 - 76), (b, y1 + 10, b, y1 + 110), (b, y0))
        V.pieza(ar, (az, rd)[k], 7)
        an = 38
        V.pieza(P((a + an, y0 - an * .7), (a + an, y1 + 128), (a + an, y1 + 50, m, y1 - 22), (b - an, y1 + 50, b - an, y1 + 128), (b - an, y0 - an * .7)), (ma, ma)[k], 5)
        dentro = P((a + an, y0 - an * .7), (a + an, y1 + 128), (a + an, y1 + 50, m, y1 - 22), (b - an, y1 + 50, b - an, y1 + 128), (b - an, y0 - an * .7))
        cla = ('#f3e2ae', '#ecd9a4', '#f6e9c4', '#dfe0b6', '#f1d79a') if k == 0 else ('#e9e6cf', '#dde8e2', '#f1e9cf', '#e6dcc4', '#d3e2e4')
        for jy in range(-1, 16):
            for ix in range(-1, 7):
                for ox, oy in ((0, 0), (27, 37)):
                    x, y = a + an + ix * 54 + ox, y1 - 60 + jy * 74 + oy
                    V.pieza(P((x, y - 37), (x + 27, y), (x, y + 37), (x - 27, y)), cla[int(V.r.integers(0, 5))], 2.2, .03, dentro)
        for q in (V.lin,):
            q.getCanvas().drawPath(dentro, skia.Paint(AntiAlias=True, Color=skia.ColorWHITE, Style=skia.Paint.kStroke_Style, StrokeWidth=6))
    tx, ty = w * .285 + 1, h - B - 178
    for an_, l in ((-108, 292), (-72, 292), (-90, 336)):
        trigo(V, tx, ty, l, an_, oro, am)
    V.pieza(P((tx - 30, ty - 13), (tx + 30, ty - 13), (tx + 26, ty + 13), (tx - 26, ty + 13)), ro, 3.4)
    uvas(V, w * .715 - 1, h - B - 252, 21, vi, ve, am)
    roseton(V, w / 2, h * .325, w * .425, pal)
    return V.dibuja((.5, .325))


def rosa_sola(pal, n=560):
    V = Vidriera(n, n, 8)
    V.pieza(P((0, 0), (n, 0), (n, n), (0, n)), '#000000')
    roseton(V, n / 2, n / 2, n * .484, pal)
    im = V.dibuja((.5, .5))
    a = np.asarray(im.convert('RGBA')).copy()
    yy, xx = np.mgrid[0:n, 0:n]
    a[..., 3] = np.clip((n * .491 - np.hypot(xx - n / 2 + .5, yy - n / 2 + .5)) * 255, 0, 255)
    return Image.fromarray(a, 'RGBA')


def arco(pal, ruta, W=760, H=1060, B=62):
    """Arco gotico de piezas de vidrio (transparente adentro) para enmarcar la foto."""
    ro, rd, az, ac, ve, am, oro, ma, vi = pal
    m = 6
    V = Vidriera(W, H, 17, plomo=5)
    R = (W - 2 * m) * .80
    ys = m + math.sqrt(R * R - (R - (W / 2 - m)) ** 2)
    fo = math.acos(-(R - (W / 2 - m)) / R); fi = math.acos(-(R - (W / 2 - m)) / (R - B))
    def p(t, dentro, lado):                               # t: 0 abajo .. 1 clave
        rr = R - B if dentro else R
        largo = H - 4 - ys; ar = R * (math.pi - fo); k = largo / (largo + ar)
        if t <= k:
            x, y = m + (B if dentro else 0), H - 4 - largo * t / k
        else:
            a = math.pi - (math.pi - (fi if dentro else fo)) * (t - k) / (1 - k)
            x, y = m + R + rr * math.cos(a), ys - rr * math.sin(a)
        return (x, y) if lado == 0 else (W - x, y)
    n = 13
    todo = skia.Path()
    for lado in (0, 1):
        for i in range(n):
            t0, t1 = i / n, (i + 1) / n
            a = [p(t0 + (t1 - t0) * q / 6, False, lado) for q in range(7)]
            b = [p(t0 + (t1 - t0) * q / 6, True, lado) for q in range(7)]
            q = P(*a, *b[::-1])
            todo.addPath(q)
            V.pieza(q, (az, ro, ve, vi)[i % 4], varia=.06)
            c0, c1 = p((t0 + t1) / 2, False, lado), p((t0 + t1) / 2, True, lado)
            cx, cy = (c0[0] + c1[0]) / 2, (c0[1] + c1[1]) / 2
            if i % 2 == 0:
                e0, e1 = p(t0 + (t1 - t0) * .14, False, lado), p(t0 + (t1 - t0) * .14, True, lado)
                g0, g1 = p(t0 + (t1 - t0) * .86, False, lado), p(t0 + (t1 - t0) * .86, True, lado)
                f = lambda u, v, w_: (u[0] + (v[0] - u[0]) * w_, u[1] + (v[1] - u[1]) * w_)
                V.pieza(P(f(e0, e1, .5), f(c0, c1, .14), f(g0, g1, .5), f(c0, c1, .86)), ac if i % 4 == 0 else ma, 3, .05)
                V.pieza(circ(cx, cy, 9.5), oro, 3, .0)
            else:
                V.pieza(circ(cx, cy, 15), am, 3.2, .05)
                V.pieza(circ(cx, cy, 6), ro, 2.4, .0)
    a, b = p(1, False, 0), p(1, True, 0)                   # clave
    V.pieza(circ(W / 2, (a[1] + b[1]) / 2 + 3, 25), oro, 4, .0)
    V.pieza(circ(W / 2, (a[1] + b[1]) / 2 + 3, 11), ro, 3, .0)
    im = V.dibuja((.5, .3), 1.02, .4)
    s_ = skia.Surface(W * 2, H * 2); c = s_.getCanvas(); c.scale(2, 2)
    c.drawPath(todo, skia.Paint(AntiAlias=True, Color=skia.ColorWHITE)); c.drawPath(todo, skia.Paint(AntiAlias=True, Color=skia.ColorWHITE, Style=skia.Paint.kStroke_Style, StrokeWidth=4.6, StrokeJoin=skia.Paint.kRound_Join))
    al = Image.fromarray(np.asarray(s_.makeImageSnapshot().toarray())[..., 3]).resize((W, H), Image.LANCZOS)
    im = im.convert('RGBA'); im.putalpha(al)
    guarda(im, ruta, quality=72, alpha_quality=80)
    x0, xi = p(0, True, 0)[0], (R - B)
    print('mascara: M%g,%g V%g A%g,%g 0 0 1 %g,%g A%g,%g 0 0 1 %g,%g V%g Z' % (x0, H, ys, xi, xi, W / 2, b[1], xi, xi, W - x0, ys, H))


def marco(pal, n=312, B=36):
    """Marco cuadrado de vidrio para las tarjetas (border-image: 36 por lado, 6 piezas por orilla)."""
    ro, rd, az, ac, ve, am, oro, ma, vi = pal
    V = Vidriera(n, n, 23, plomo=4)
    V.pieza(P((0, 0), (n, 0), (n, n), (0, n)), ma, varia=0)
    L = (n - 2 * B) / 6
    for i in range(6):
        for lado in range(4):
            a, b = B + i * L, B + (i + 1) * L
            q = [(a, 1), (b, 1), (b, B), (a, B)] if lado == 0 else [(a, n - B), (b, n - B), (b, n - 1), (a, n - 1)] if lado == 1 else [(1, a), (B, a), (B, b), (1, b)] if lado == 2 else [(n - B, a), (n - 1, a), (n - 1, b), (n - B, b)]
            V.pieza(P(*q), (az, ac, ro, ac, ve, ma)[i], varia=0)
            if i % 2 == 0:
                cx, cy = sum(x for x, _ in q) / 4, sum(y for _, y in q) / 4
                V.pieza(P((cx, cy - 10), (cx + 10, cy), (cx, cy + 10), (cx - 10, cy)), oro, 2.6, 0)
    for x, y in ((0, 0), (n - B, 0), (0, n - B), (n - B, n - B)):
        V.pieza(P((x + 1, y + 1), (x + B - 1, y + 1), (x + B - 1, y + B - 1), (x + 1, y + B - 1)), rd, varia=0)
        V.pieza(circ(x + B / 2, y + B / 2, 11), oro, 3, 0)
    im = V.dibuja((.5, .5), 1.05, .3).convert('RGBA')
    a = np.asarray(im).copy(); a[B + 1:n - B - 1, B + 1:n - B - 1, 3] = 0
    return Image.fromarray(a, 'RGBA')


def franja(pal, w=480, h=64):
    ro, rd, az, ac, ve, am, oro, ma, vi = pal
    V = Vidriera(w, h, 11, plomo=3.6)
    n = 6
    for i in range(-1, n + 1):
        x = i * w / n; m = w / n
        V.pieza(P((x, 0), (x + m, 0), (x + m, h), (x, h)), (az, ro)[i % 2], varia=.0)
        V.pieza(P((x + m / 2, 4), (x + m - 5, h / 2), (x + m / 2, h - 4), (x + 5, h / 2)), (ac, ma)[i % 2], varia=.0)
        V.pieza(circ(x + m / 2, h / 2, 10), oro, 3, .0)
        V.pieza(circ(x, h / 2, 6.5), am, 2.8, .0)
    for y0 in (0, h - 8):
        for i in range(-1, n * 2 + 1):
            x = i * w / n / 2
            V.pieza(P((x, y0), (x + w / n / 2, y0), (x + w / n / 2, y0 + 8), (x, y0 + 8)), (oro, ve)[i % 2], 2.6, .0)
    return V.dibuja((.5, .5), 1.0, .35)


def luz_pared(im, ruta):
    """La luz de colores que el vitral deja caer sobre la pared."""
    a = im.crop((0, 60, 800, 1190)).resize((400, 565), Image.LANCZOS)
    W, H = 520, 700
    t = a.transform((W, H), Image.AFFINE, (1.0, 0.0, 0 - 0, -0.30, 0.86, 26), Image.BICUBIC, fillcolor=(0, 0, 0))
    x = np.asarray(t).astype(np.float32) / 255
    x = np.stack([ndi.gaussian_filter(x[..., i], 4.2) for i in range(3)], 2)
    mx = x.max(2, keepdims=True)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    v = np.exp(-(((xx - W * .45) / (W * .40)) ** 4 + ((yy - H * .5) / (H * .44)) ** 4))
    bo = np.clip(np.minimum(np.minimum(xx, W - 1 - xx) / (W * .2), np.minimum(yy, H - 1 - yy) / (H * .16)), 0, 1)
    v = v * bo * bo * (3 - 2 * bo)
    al = np.clip(mx[..., 0] * 1.05 - .18, 0, 1) * v * .62
    c = np.clip(x / np.maximum(mx, 1e-3), 0, 1) ** .8
    guarda(np.concatenate([c, al[..., None]], 2), ruta, quality=40, alpha_quality=55)


if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for n in (sys.argv[2:] or list(PAL)):
        p = PAL[n]
        v = ventana(p)
        guarda(v, os.path.join(out, 'vitral-ventana-%s.webp' % n), quality=58)
        guarda(rosa_sola(p), os.path.join(out, 'vitral-roseton-%s.webp' % n), quality=70, alpha_quality=80)
        guarda(franja(p), os.path.join(out, 'vitral-franja-%s.webp' % n), quality=72)
        arco(p, os.path.join(out, 'vitral-arco-%s.webp' % n))
        guarda(marco(p), os.path.join(out, 'vitral-marco-%s.webp' % n), quality=74, alpha_quality=70)
        luz_pared(v, os.path.join(out, 'vitral-luz-%s.webp' % n))
