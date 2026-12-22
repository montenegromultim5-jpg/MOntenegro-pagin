"""Motor de papel recortado: capas con sombra, canto claro y fibra. Sirve para nubes, papel picado y recortes."""
import math

import numpy as np
import skia
from scipy import ndimage as ndi

from acuarela import rgb
from relieve import guarda


def P(*xy):
    p = skia.Path()
    p.moveTo(*xy[0])
    for q in xy[1:]:
        (p.lineTo if len(q) == 2 else p.quadTo if len(q) == 4 else p.cubicTo)(*q)
    p.close()
    return p


def pol(cx, cy, r, a):
    a = math.radians(a)
    return cx + r * math.cos(a), cy + r * math.sin(a)


def circulos(cs, base=None):
    p = skia.Path()
    p.setFillType(skia.PathFillType.kWinding)
    for x, y, r in cs:
        p.addCircle(x, y, r)
    if base:
        p.addRect(skia.Rect.MakeLTRB(*base))
    return p


class Papel:
    def __init__(self, w, h, semilla=1, k=2, gira=False, sombra='#33203f'):
        self.w, self.h, self.k = w, h, k
        self.W, self.H = int(w * k), int(h * k)
        self.C = np.zeros((self.H, self.W, 3), np.float32)
        self.A = np.zeros((self.H, self.W), np.float32)
        self.m = ('nearest', 'wrap') if gira else 'nearest'
        self.gira = gira
        self.som = rgb(sombra)
        r = self.r = np.random.default_rng(semilla)
        f = lambda s: (lambda g: g / g.std())(ndi.gaussian_filter(r.normal(size=(self.H, self.W)).astype(np.float32), s, mode=('nearest', 'wrap')))
        self.g = f(.7 * k) * .5 + f(2.2 * k) * .35 + f((.6 * k, 5 * k)) * .25

    def mascara(self, path, trazo=0):
        s = skia.Surface(self.W, self.H)
        c = s.getCanvas()
        c.scale(self.k, self.k)
        pt = skia.Paint(AntiAlias=True, Color=skia.ColorWHITE)
        if trazo:
            pt.setStyle(skia.Paint.kStroke_Style); pt.setStrokeWidth(trazo); pt.setStrokeCap(skia.Paint.kRound_Cap)
        c.drawPath(path, pt)
        if self.gira:
            for d in (-self.w, self.w):
                c.save(); c.translate(d, 0); c.drawPath(path, pt); c.restore()
        return np.asarray(s.makeImageSnapshot().toarray())[..., 3].astype(np.float32) / 255

    def _pon(self, a, c):
        a3 = a[..., None]
        self.C = self.C * (1 - a3) + a3 * c
        self.A = self.A * (1 - a) + a

    def sombra(self, m, alto, fuerza=.34, sobre=None):
        k = self.k
        s = np.zeros_like(m)
        for sg, dx, dy, f in ((alto * .85, .40, 1.05, fuerza), (alto * .22, .10, .28, fuerza * .75)):
            b = ndi.gaussian_filter(m, sg * k, mode=self.m)
            b = np.roll(b, int(alto * dx * k), 1) if self.gira else ndi.shift(b, (0, alto * dx * k), order=1, mode='nearest')
            b = ndi.shift(b, (alto * dy * k, 0), order=1, mode='nearest')
            s = 1 - (1 - s) * (1 - b * f)
        if sobre is not None:
            s = s * sobre
        self._pon(s, self.som)

    def capa(self, path, color, alto=6, fuerza=.34, grano=.022, canto=.5, grad=None, sobre=None, trazo=0, tono=None):
        """grad=(color2, y0, y1): degradado vertical. tono: matriz que multiplica el color (dobleces)."""
        m = path if isinstance(path, np.ndarray) else self.mascara(path, trazo)
        if alto:
            self.sombra(m, alto, fuerza, sobre)
        c = np.broadcast_to(rgb(color).astype(np.float32), self.C.shape)
        if grad:
            t = np.clip((np.arange(self.H, dtype=np.float32) / self.k - grad[1]) / (grad[2] - grad[1]), 0, 1)[:, None, None]
            c = c * (1 - t) + rgb(grad[0]) * t
        b = ndi.gaussian_filter(m, .75 * self.k, mode=self.m)
        gy, gx = np.gradient(b)
        lz = (gx * .55 + gy * .83) * self.k                 # orilla de arriba-izquierda clara, abajo oscura
        f = (1 + grano * self.g + canto * lz)
        if tono is not None:
            f = f * tono
        self._pon(m, np.clip(c * f[..., None], 0, 1))
        return m

    def rgba(self):
        a = self.A[..., None]
        c = np.where(a > 1e-3, self.C / np.maximum(a, 1e-3), 1)
        return np.clip(np.concatenate([c, a], 2), 0, 1)

    def guarda(self, ruta, quality=80, alpha_quality=80, tam=None):
        from PIL import Image
        im = Image.fromarray((self.rgba() * 255 + .5).astype(np.uint8), 'RGBA').resize(tam or (self.w, self.h), Image.LANCZOS)
        guarda(im, ruta, quality=quality, alpha_quality=alpha_quality)
