"""Art deco dorado en relieve para el diseno Deco (graduacion). Uso: python deco.py <salida> [color...]"""
import math
import os
import sys

import skia
from PIL import Image

from acuarela import np, ndi, rgb, ruido
from relieve import guarda

LACA = {'noche': ('#101a38', '#070c1e'), 'esmeralda': ('#0c3a30', '#041b16'), 'marfil': ('#f4ecda', '#e2d5b8'), 'vino': ('#481225', '#22060f')}
ORO = ([0, .16, .34, .46, .54, .66, .8, .9, 1], ['#3a2408', '#75501a', '#b98a34', '#d9ae56', '#ecd08a', '#fff4cf', '#e2ba66', '#c79a43', '#f8e6ab'])
ORO_T = (np.array(ORO[0]), np.stack([rgb(c) for c in ORO[1]]))


class Lamina:
    """Dibuja lineas y formas; la altura sale de la distancia a la orilla y se pinta como hoja de oro."""
    def __init__(self, w, h, k=2, semilla=1):
        self.w, self.h, self.k = w, h, k
        self.W, self.H = int(w * k), int(h * k)
        self.r = np.random.default_rng(semilla)
        self.sup = skia.Surface(self.W, self.H)
        self.cv = self.sup.getCanvas(); self.cv.scale(k, k)

    def linea(self, path, g=2.2, tapa=False):
        self.cv.drawPath(path, skia.Paint(AntiAlias=True, Color=skia.ColorWHITE, Style=skia.Paint.kStroke_Style, StrokeWidth=g, StrokeJoin=skia.Paint.kMiter_Join, StrokeCap=skia.Paint.kButt_Cap))

    def seg(self, x0, y0, x1, y1, g=2.2):
        p = skia.Path(); p.moveTo(x0, y0); p.lineTo(x1, y1); self.linea(p, g)

    def lleno(self, path):
        self.cv.drawPath(path, skia.Paint(AntiAlias=True, Color=skia.ColorWHITE))

    def borra(self, path, g=0):
        pt = skia.Paint(AntiAlias=True, BlendMode=skia.BlendMode.kDstOut)
        if g:
            pt.setStyle(skia.Paint.kStroke_Style); pt.setStrokeWidth(g)
        self.cv.drawPath(path, pt)

    def arcos(self, cx, cy, radios, a0, a1, g=2.2):
        for R in radios:
            p = skia.Path(); p.addArc(skia.Rect.MakeLTRB(cx - R, cy - R, cx + R, cy + R), a0, a1 - a0); self.linea(p, g)

    def rayos(self, cx, cy, r0, r1, a0, a1, n, g=2.2):
        for i in range(n + 1):
            a = math.radians(a0 + (a1 - a0) * i / max(n, 1))
            self.seg(cx + r0 * math.cos(a), cy + r0 * math.sin(a), cx + r1 * math.cos(a), cy + r1 * math.sin(a), g)

    def oro(self, bisel=1.7):
        m = np.asarray(self.sup.makeImageSnapshot().toarray())[..., 3].astype(np.float32) / 255
        d = ndi.distance_transform_edt(m > .5) / self.k
        z = np.sqrt(np.clip(1 - (1 - np.clip(d / bisel, 0, 1)) ** 2, 0, 1)) * bisel * .8
        z = ndi.gaussian_filter(z, .45 * self.k)
        gy, gx = np.gradient(z * self.k)
        nz = 1 / np.sqrt(1 + gx * gx + gy * gy)
        nx, ny = -gx * nz, -gy * nz
        on = ndi.gaussian_filter(self.r.normal(size=m.shape), 26 * self.k); on /= on.std() + 1e-9
        fi = ndi.gaussian_filter(self.r.normal(size=m.shape), .8 * self.k); fi /= fi.std()
        yy, xx = np.mgrid[0:self.H, 0:self.W].astype(np.float32)
        franja = .13 * np.sin((xx * .8 + yy) / self.k / 74.0 * 2 * np.pi / 2.2)
        v = np.clip(.50 - (ny * .62 + nx * .34) + .075 * on + .022 * fi + franja, 0, 1)
        col = np.stack([np.interp(v, ORO_T[0], ORO_T[1][:, i]) for i in range(3)], 2)
        return col, m

    def sobre(self, base, sombra=.5, tono=1):
        """Oro estampado sobre una base RGB (con sombra de contacto)."""
        col, m = self.oro()
        col = col * tono
        s = ndi.shift(ndi.gaussian_filter(m, 1.5 * self.k), (1.5 * self.k, 1.0 * self.k), order=1, mode='nearest')
        im = base * (1 - sombra * s[..., None])
        return im * (1 - m[..., None]) + col * m[..., None]


def laca(w, h, k, c0, c1, r, cx=.5, cy=.42):
    H, W = int(h * k), int(w * k)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    d = np.clip(np.hypot((xx / W - cx) * .9, yy / H - cy) * 1.55, 0, 1)[..., None]
    d = d * d * (3 - 2 * d)
    g = ndi.gaussian_filter(r.normal(size=(H, W)), .7 * k); g /= g.std()
    ve = ndi.gaussian_filter(r.normal(size=(H, W)), (60 * k, 1.0 * k)); ve /= ve.std()
    return np.clip((rgb(c0) * (1 - d) + rgb(c1) * d) * (1 + .016 * g + .018 * ve)[..., None], 0, 1)


def rect(x0, y0, x1, y1):
    p = skia.Path(); p.addRect(skia.Rect.MakeLTRB(x0, y0, x1, y1)); return p


def escalon(x0, y0, x1, y1, e, n=2):
    """Rectangulo con esquinas en escalera."""
    q = []
    def esc(cx, cy, sx, sy, orden):
        z = []
        for i in range(n + 1):
            z.append((cx + sx * e * (n - i), cy + sy * e * i))
            if i < n:
                z.append((cx + sx * e * (n - i), cy + sy * e * (i + 1)) if False else (cx + sx * e * (n - i - 0), cy + sy * e * (i + 1)))
        return z if orden else z[::-1]
    p = skia.Path()
    def lado(cx, cy, sx, sy):
        s = [(cx, cy + sy * e * n)]
        for i in range(n):
            s.append((cx + sx * e * (i + 1), cy + sy * e * (n - i)))
            s.append((cx + sx * e * (i + 1), cy + sy * e * (n - i - 1)))
        return s
    a = lado(x0, y0, 1, 1); b = lado(x1, y0, -1, 1)[::-1]; c = lado(x1, y1, -1, -1); d = lado(x0, y1, 1, -1)[::-1]
    pts = a + b + c + d
    p.moveTo(*pts[0]); [p.lineTo(*z) for z in pts[1:]]; p.close()
    return p


def puerta(c, ruta, w=480, h=1300):
    """Hoja izquierda; la derecha es la misma en espejo. El centro del conjunto esta en x = w."""
    L = Lamina(w, h, 1.5, 4)
    an_ = w < 400                                         # hoja angosta para celular
    cx, cy, R = w, 560, 176
    marco = rect(44, 44, w + 200, h - 44)
    # sol de rayos desde el medallon
    L.cv.save(); L.cv.clipPath(rect(62, 62, w - 6, h - 62), skia.ClipOp.kIntersect, True)
    n = 34
    for i in range(n + 1):
        a = 90 + 180 * i / n
        L.rayos(cx, cy, R + (22 if i % 2 else 46), 1200, a, a, 0, 3.6 if i % 2 == 0 else 1.5)
    # abanicos en las orillas (se borran los rayos detras)
    for fx, fy, fr in (((62, 62, 150), (62, h - 62, 176)) if an_ else ((62, 62, 214), (62, h - 62, 300))):
        q = skia.Path(); q.addCircle(fx, fy, fr + 8); L.borra(q)
        s = 1 if fy < h / 2 else -1
        a0, a1 = (0, 90) if s > 0 else (-90, 0)
        L.arcos(fx, fy, [fr * t for t in (.30, .52, .55, .76, .79, .97, 1.0)], a0, a1, 2.6)
        L.rayos(fx, fy, fr * .30, fr * .52, a0, a1, 6, 2.2); L.rayos(fx, fy, fr * .55, fr * .76, a0, a1, 10, 2.0); L.rayos(fx, fy, fr * .79, fr * .97, a0, a1, 18, 1.8)
        for t in (.42, .655, .88):
            for i in range({.42: 6, .655: 10, .88: 18}[t]):
                m = {.42: 6, .655: 10, .88: 18}[t]
                a = math.radians(a0 + (a1 - a0) * (i + .5) / m); q = skia.Path(); q.addCircle(fx + fr * t * math.cos(a), fy + fr * t * math.sin(a), 3.2); L.lleno(q)
    # columna escalonada al centro abajo
    for i, (an, y0) in enumerate(((104, 1010), (80, 950), (56, 890), (30, 830)) if an_ else ((128, 1010), (96, 950), (64, 890), (34, 830))):
        q = rect(cx - an, y0, cx + an, h); L.borra(q); L.linea(q, 2.8)
        q = rect(cx - an + 8, y0 + 8, cx + an - 8, h); L.linea(q, 1.4)
    for j in range(9):
        y = 1050 + j * 24
        x = cx - (92 if an_ else 98 + 14)
        p = skia.Path(); p.moveTo(x - (8 if an_ else 0), y + 18); p.lineTo(x + (0 if an_ else 14), y); p.lineTo(x + (8 if an_ else 28), y + 18); L.linea(p, 1.6)
    L.seg(cx - 16, 846, cx - 16, h, 1.8)
    L.cv.restore()
    # medallon
    q = skia.Path(); q.addCircle(cx, cy, R + 14); L.borra(q)
    for R_, g in ((R + 12, 4.4), (R, 1.8), (R - 8, 1.8)):
        L.arcos(cx, cy, [R_], 90, 270, g)
    for i in range(37):
        a = math.radians(90 + 180 * i / 36); q = skia.Path(); q.addCircle(cx + (R - 20) * math.cos(a), cy + (R - 20) * math.sin(a), 2.8); L.lleno(q)
    # marcos
    for d, g in ((26, 5.5), (40, 1.8), (48, 1.8)):
        p = skia.Path(); p.moveTo(w + 20, d); p.lineTo(d, d); p.lineTo(d, h - d); p.lineTo(w + 20, h - d); L.linea(p, g)
    L.seg(w - 3, 0, w - 3, h, 3.2)
    base = laca(w, h, L.k, *LACA[c], L.r, 1.0, .43)
    im = L.sobre(base, .55 if c != 'marfil' else .25, .80 if c == 'marfil' else 1)
    guarda(Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)).resize((w, h), Image.LANCZOS), ruta, quality=66)


def suelto(L, ruta, w, h, q=78, extra=None):
    col, m = L.oro()
    s = ndi.shift(ndi.gaussian_filter(m, 1.6 * L.k), (1.8 * L.k, 1.0 * L.k), order=1, mode='nearest') * .42
    if extra is not None:                                # relleno de laca debajo del oro
        ce, me = extra
        so = ndi.shift(ndi.gaussian_filter(me, 7 * L.k), (9 * L.k, 3 * L.k), order=1, mode='nearest') * .42
        a = so; c = np.zeros_like(col)
        a = me + a * (1 - me); c = ce * me[..., None]
        s = s * me + s * .3 * (1 - me)
        c = c * (1 - s[..., None]); a = s + a * (1 - s)
    else:
        a = s; c = np.zeros_like(col)
    c = c * (1 - m[..., None]) + col * m[..., None]; a = m + a * (1 - m)
    c = np.where(a[..., None] > 1e-3, c / np.maximum(a[..., None], 1e-3), 0)
    im = Image.fromarray((np.clip(np.concatenate([c, a[..., None]], 2), 0, 1) * 255 + .5).astype(np.uint8), 'RGBA').resize((w, h), Image.LANCZOS)
    guarda(im, ruta, quality=q, alpha_quality=84)


def marco(ruta, w=720, h=880):
    """Marco dorado con esquinas escalonadas y abanico arriba; la foto va dentro."""
    L = Lamina(w, h, 2, 9)
    for d, g, e in ((14, 6, 26), (26, 2, 26), (34, 2, 26), (52, 3.4, 22)):
        L.linea(escalon(d, d, w - d, h - d, e), g)
    for sx, sy in ((0, 0), (1, 0), (0, 1), (1, 1)):       # cuarto de abanico en cada esquina interior
        fx, fy = (w - 52 if sx else 52), (h - 52 if sy else 52)
        a0 = {(0, 0): 0, (1, 0): 90, (1, 1): 180, (0, 1): 270}[(sx, sy)]
        L.cv.save(); L.cv.clipPath(escalon(52, 52, w - 52, h - 52, 22), skia.ClipOp.kIntersect, True)
        L.arcos(fx, fy, (86, 91, 118), a0, a0 + 90, 2.6); L.rayos(fx, fy, 91, 118, a0, a0 + 90, 9, 2.0)
        L.cv.restore()
    suelto(L, ruta, w, h, 76)


def birrete(ruta, w=560, h=460):
    k = 2
    L = Lamina(w, h, k, 6)
    def poli(*q):
        p = skia.Path(); p.moveTo(*q[0]); [p.lineTo(*z) for z in q[1:]]; p.close(); return p
    copa = skia.Path(); copa.moveTo(150, 176); copa.lineTo(150, 292); copa.quadTo(275, 372, 400, 292); copa.lineTo(400, 176); copa.close()
    tabla = poli((22, 150), (275, 48), (528, 150), (275, 252))
    canto = poli((22, 150), (275, 252), (528, 150), (528, 166), (275, 268), (22, 166))
    # laca con luz suave
    H, W = L.H, L.W
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32) / k
    def masc(p):
        s = skia.Surface(W, H); c = s.getCanvas(); c.scale(k, k); c.drawPath(p, skia.Paint(AntiAlias=True, Color=skia.ColorWHITE)); return np.asarray(s.makeImageSnapshot().toarray())[..., 3].astype(np.float32) / 255
    mc, mt, mb = masc(copa), masc(tabla), masc(canto)
    g = ndi.gaussian_filter(L.r.normal(size=(H, W)), .8 * k); g /= g.std()
    t1 = np.clip(1 - np.abs((xx - 214) / 190), 0, 1) ** 1.6
    ccop = rgb('#171a2c')[None, None] * (.55 + 1.35 * t1)[..., None]
    lu = np.clip(((xx - 22) / 506) * .55 + ((yy - 48) / 204) * .5, 0, 1)
    ctab = rgb('#33395c')[None, None] * (1 - lu)[..., None] + rgb('#10121f')[None, None] * lu[..., None]
    ctab = ctab + (np.exp(-(((xx - 168) * .45 + (yy - 128)) / 34) ** 2) * .16)[..., None]
    so = np.clip(ndi.shift(ndi.gaussian_filter(mb + mt, 9 * k), (17 * k, 0), order=1), 0, 1) * .62
    c = ccop * (1 - so[..., None]) * mc[..., None]
    a = mc.copy()
    c = c * (1 - mb[..., None]) + rgb('#0b0d18') * mb[..., None]; a = np.maximum(a, mb)
    c = c * (1 - mt[..., None]) + ctab * mt[..., None]; a = np.maximum(a, mt)
    c = c * (1 + .03 * g)[..., None]
    # oro
    L.linea(tabla, 5)
    for f in (.90, .84):
        L.linea(poli(*[(275 + (x - 275) * f, 150 + (y - 150) * f) for x, y in ((22, 150), (275, 48), (528, 150), (275, 252))]), 1.8)
    p = skia.Path(); p.moveTo(22, 166); p.lineTo(275, 268); p.lineTo(528, 166); L.linea(p, 2.4)
    L.cv.save(); L.cv.clipPath(copa, skia.ClipOp.kIntersect, True); L.cv.clipPath(poli((22, 172), (275, 274), (528, 172), (528, 420), (22, 420)), skia.ClipOp.kIntersect, True)
    for i in range(11):
        x = 162 + i * 22.6; L.seg(x, 150, x, 400, 1.7)
    for d, g_ in ((0, 5.5), (11, 1.8)):
        p = skia.Path(); p.moveTo(150, 290 - d); p.quadTo(275, 370 - d, 400, 290 - d); L.linea(p, g_)
    L.cv.restore()
    q = skia.Path(); q.addOval(skia.Rect.MakeLTRB(257, 140, 293, 158)); L.borra(q); L.lleno(q)
    p = skia.Path(); p.moveTo(275, 149); p.quadTo(380, 158, 446, 190); L.borra(p, 9); L.linea(p, 5.5)
    suelto(L, ruta, w, h, 80, (np.clip(c, 0, 1), a))


def borla(ruta, w=90, h=250):
    L = Lamina(w, h, 3, 8)
    p = skia.Path(); p.moveTo(45, 0); p.lineTo(45, 96); L.linea(p, 5.5)
    q = skia.Path(); q.addOval(skia.Rect.MakeLTRB(31, 88, 59, 118)); L.lleno(q)
    q = skia.Path(); q.addRect(skia.Rect.MakeLTRB(31, 116, 59, 130)); L.lleno(q); L.borra(rect(28, 113.5, 62, 116), 0)
    for i in range(9):
        x0, x1 = 33 + i * 3, 20 + i * 6.25
        p = skia.Path(); p.moveTo(x0, 131); p.quadTo(x0 - (45 - x0) * .4, 180, x1, 238 - abs(i - 4) * 1.6); L.linea(p, 3.1)
    suelto(L, ruta, w, h, 80)


def abanico(ruta, w=420, h=104):
    """Separador: abanico con lineas a los lados."""
    L = Lamina(w, h, 3, 5)
    cx, cy = w / 2, h - 12
    L.arcos(cx, cy, (24, 54, 58, 82), 180, 360, 2.4)
    L.rayos(cx, cy, 24, 54, 180, 360, 10, 2.0); L.rayos(cx, cy, 58, 82, 180, 360, 20, 1.6)
    for i in range(10):
        a = math.radians(180 + 18 * (i + .5)); q = skia.Path(); q.addCircle(cx + 42 * math.cos(a), cy + 42 * math.sin(a), 2.6); L.lleno(q)
    q = skia.Path(); q.addCircle(cx, cy, 12); L.linea(q, 2.4)
    for sg in (-1, 1):
        for d, g, x1 in ((0, 3, 200), (-7, 1.5, 176), (7, 1.5, 176)):
            L.seg(cx + sg * 88, cy + d, cx + sg * x1, cy + d, g)
        q = skia.Path(); q.moveTo(cx + sg * 200, cy - 6); q.lineTo(cx + sg * 206, cy); q.lineTo(cx + sg * 200, cy + 6); q.lineTo(cx + sg * 194, cy); q.close(); L.lleno(q)
    suelto(L, ruta, w, h, 80)


if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    cs = sys.argv[2:] or list(LACA)
    for c in cs:
        puerta(c, os.path.join(out, 'deco-puerta-%s.webp' % c))
        puerta(c, os.path.join(out, 'deco-hoja-%s.webp' % c), 300)
    if 'noche' in cs:
        marco(os.path.join(out, 'deco-marco.webp'))
        birrete(os.path.join(out, 'deco-birrete.webp'))
        abanico(os.path.join(out, 'deco-abanico.webp'))
        borla(os.path.join(out, 'deco-borla.webp'))
