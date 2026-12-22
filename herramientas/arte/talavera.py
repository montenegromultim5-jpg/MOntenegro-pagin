"""Azulejos pintados a mano para el diseno Talavera (bautizo). Uso: python talavera.py <salida> [color...]"""
import math
import os
import sys

from acuarela import *
from relieve import guarda, luz, _norm

PAL = {  # linea, relleno, aguada, amarillo, verde, acento
    'cobalto': ('#142b74', '#2f52ad', '#8fade3', '#e2a126', '#5b8a55', '#c4602b'),
    'verde': ('#28452c', '#4a7a4b', '#aecb98', '#dc9727', '#7d9a3f', '#b2502a'),
    'rosa': ('#7d3447', '#bd6877', '#efc0c4', '#dba25a', '#8aa287', '#8297ab'),
}
S = 2  # se pinta al doble y se reduce


def circulo(cx, cy, r, n=48, a0=0, a1=360):
    t = np.radians(np.linspace(a0, a1, n, endpoint=a1 - a0 < 360))
    return np.stack([cx + r * np.cos(t), cy + r * np.sin(t)], 1)


def polar(cx, cy, r, a):
    a = math.radians(a)
    return np.array([cx + r * math.cos(a), cy + r * math.sin(a)])


class Azulejo:
    def __init__(self, w, h, pal, semilla):
        self.L = Lienzo(w * S, h * S, semilla, papel=0.25)
        self.w, self.h = w, h
        self.li, self.re, self.ag, self.am, self.ve, self.ac = [rgb(c) for c in pal]
        self.fondo = np.zeros((h * S, w * S), np.float32)

    def tapa(self, poly):
        """Reserva la pieza y la anota para que quede sobre barro blanco."""
        self.L.reserva(np.asarray(poly) * S, .99)
        q = self.L._mascara(np.asarray(poly, float) * S)
        if q:
            m, x0, y0, x1, y1 = q
            self.fondo[y0:y1, x0:x1] = np.maximum(self.fondo[y0:y1, x0:x1], m)

    def suelto(self, w, h):
        T = np.clip(self.L.T, 0, 1)
        a = np.maximum(self.fondo, 1 - T.min(2))
        c = np.clip((T - (1 - a[..., None])) / np.maximum(a[..., None], 1e-3), 0, 1)
        k = self.fondo[..., None]
        c = np.where(a[..., None] > 1e-3, c, 1) * (1 - k) + rgb('#fbf8ef') * T * k
        return Image.fromarray((np.concatenate([c, a[..., None]], 2) * 255 + .5).astype(np.uint8), 'RGBA').resize((w, h), Image.LANCZOS)

    def mancha(self, poly, color, dens=1.0, **k):
        o = dict(borde=0.35, agua=0.32, escala=40, ancho=3.0, temblor=1.3, grano=0.05)
        o.update(k)
        self.L.lavada(np.asarray(poly) * S, color, dens, **o)

    def linea(self, pts, ancho=2.4, color=None, dens=1.35, **k):
        a = ancho * S if np.isscalar(ancho) else [x * S for x in ancho]
        self.L.trazo(np.asarray(pts, float) * S, a, self.li if color is None else color, dens, agua=0.18, grano=0.04, **k)

    def aro(self, cx, cy, r, ancho=2.4, a0=0, a1=360, color=None):
        p = circulo(cx, cy, r, 60, a0, a1)
        if a1 - a0 >= 360:
            p = np.vstack([p, p[:2]])
        self.linea(p, ancho, color)

    def petalo(self, cx, cy, r0, r1, ang, ancho, claro=True, contorno=2.0):
        b, p = polar(cx, cy, r0, ang), polar(cx, cy, r1, ang)
        po = hoja_poly(b, p, ancho, 0.62, 0, 0, 0.35)
        self.mancha(po, self.ag if claro else self.re, 1.0 if claro else 1.1, eje=(b * S, p * S), grad=(1.5, 0.55) if claro else (1.2, 0.8))
        if claro:                                      # pincelada de sombra en la base
            m = b + (p - b) * 0.52
            self.mancha(hoja_poly(b, m, ancho * 0.46, 0.4), self.re, 1.0, eje=(b * S, m * S), grad=(1.2, 0.35))
        if contorno:
            self.linea(np.vstack([po, po[:1]])[::3], contorno)

    def hojita(self, b, p, ancho, color=None, cu=0.0):
        color = self.ve if color is None else color
        self.mancha(hoja_poly(b, p, ancho, 0.45, cu), color, 1.05, temblor=0.55)
        self.linea([b, (np.asarray(b) + np.asarray(p)) / 2, p], (0.6, 1.3, 0.4), dens=0.9)

    def flor(self, cx, cy, r, n=8, giro0=0, centro=0.26, claro=True):
        for k in range(n):
            self.petalo(cx, cy, r * centro * 0.8, r, giro0 + k * 360 / n, r * 2.0 * math.sin(math.pi / n) * 1.02, claro)
        self.L.reserva(circulo(cx, cy, r * centro) * S, 0.97)
        self.mancha(circulo(cx, cy, r * centro), self.am, 1.15, eje=((cx - r * .2) * S, (cy - r * .2) * S) and None)
        self.aro(cx, cy, r * centro, 2.0)
        for k in range(6):
            p = polar(cx, cy, r * centro * 0.55, k * 60 + 15)
            self.mancha(circulo(p[0], p[1], r * 0.028, 14), self.ac, 1.3, temblor=0.2)

    def esmalte(self, junta=True, relieve=True):
        """Junta la pintura con el barro vidriado: orillas redondeadas, brillo y tono irregular."""
        w, h = self.w * S, self.h * S
        T = np.clip(self.L.T, 0, 1)
        r = np.random.default_rng(7)
        base = rgb('#faf6ea')[None, None] * (1 - 0.028 * ruido((h, w), 160, r, 2)[..., None])
        img = base * T
        yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
        d = np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy)) if junta else np.minimum(yy, h - 1 - yy)
        e = 9.0 * S / 2
        z = np.sqrt(np.clip(1 - (1 - np.clip(d / e, 0, 1)) ** 2, 0, 1)) * e * 0.9
        z += (1 - T.mean(2)) * 0.9 + ndi.gaussian_filter(r.normal(size=(h, w)), 16) * 6
        dif, esp, _ = luz(ndi.gaussian_filter(z, 1.2), 0.8, -125, 50)
        img = img * np.clip(0.42 + 0.58 * dif, 0, 1.06)[..., None] + (esp[..., None] ** 60) * 0.30
        if junta:
            g = np.clip((2.1 * S / 2 - d) / 1.2, 0, 1)[..., None]
            img = img * (1 - g) + rgb('#cfc7b6') * g
        im = Image.fromarray((np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8)).resize((self.w, self.h), Image.LANCZOS)
        return im


def esquinas(A, r, tipo=0):
    n = A.w
    for i, (x, y, a0) in enumerate(((0, 0, 0), (n, 0, 90), (n, n, 180), (0, n, 270))):
        A.mancha(np.vstack([[x, y], circulo(x, y, r, 24, a0, a0 + 90)]), A.re, 1.15)
        A.aro(x, y, r, 2.6, a0, a0 + 90)
        A.L.reserva(np.vstack([[x, y], circulo(x, y, r * .5, 20, a0, a0 + 90)]) * S, 0.98)
        A.mancha(np.vstack([[x, y], circulo(x, y, r * .5, 20, a0, a0 + 90)]), A.am, 1.1)
        A.aro(x, y, r * .5, 1.8, a0, a0 + 90)
        for t in (15, 45, 75):
            p = polar(x, y, r * .76, a0 + t)
            A.L.reserva(circulo(p[0], p[1], r * .085, 16) * S, 0.97)
        for t in (22, 45, 68):
            q = polar(x, y, r * 1.04, a0 + t)
            p = polar(x, y, r * (1.5 if t == 45 else 1.32), a0 + t)
            A.hojita(q, p, r * .26, A.ve if t == 45 else A.re)


def azul_flor(pal, s=3):
    A = Azulejo(240, 240, pal, s)
    esquinas(A, 46)
    A.flor(120, 120, 70, 8, 22.5)
    for k in range(4):
        a = k * 90
        A.hojita(polar(120, 120, 74, a), polar(120, 120, 112, a), 15, A.ac)
        for sg in (-1, 1):
            A.linea([polar(120, 120, 76, a + sg * 9), polar(120, 120, 96, a + sg * 16), polar(120, 120, 104, a + sg * 27), polar(120, 120, 95, a + sg * 30)], (1.8, 2.8, 1.0))
    return A.esmalte()


def azul_estrella(pal, s=5):
    A = Azulejo(240, 240, pal, s)
    c = 120
    for k in range(4):                                   # hojas grandes en diagonal
        a = 45 + k * 90
        A.petalo(c, c, 26, 150, a, 62, True, 2.6)
        b, p = polar(c, c, 40, a), polar(c, c, 142, a)
        A.linea([b, (b + p) / 2, p], (2.6, 2.0, .8))
        for sg in (-1, 1):
            for t in (.3, .5, .7):
                q = b + (p - b) * t
                A.linea([q, q + (polar(0, 0, 17, a + sg * 48))], (1.6, .6))
    for k in range(4):                                   # medias lunas en los lados
        x, y, a0 = ((120, 0, 0), (240, 120, 90), (120, 240, 180), (0, 120, 270))[k]
        A.mancha(circulo(x, y, 40, 40, a0, a0 + 180), A.re, 1.15)
        A.aro(x, y, 40, 2.6, a0, a0 + 180)
        A.L.reserva(circulo(x, y, 24, 40, a0, a0 + 180) * S, .98)
        A.mancha(circulo(x, y, 24, 40, a0, a0 + 180), A.am, 1.1)
        A.aro(x, y, 24, 2.0, a0, a0 + 180)
        A.mancha(circulo(x, y, 11, 30, a0, a0 + 180), A.ac, 1.1)
        for t in (22, 56, 90, 124, 158):
            p = polar(x, y, 32, a0 + t)
            A.L.reserva(circulo(p[0], p[1], 3.2, 14) * S, .97)
    A.L.reserva(circulo(c, c, 40) * S, .985)
    A.flor(c, c, 42, 6, 0, .34, False)
    return A.esmalte()


def azul_dalia(pal, s=9):
    A = Azulejo(240, 240, pal, s)
    c = 120
    for k in range(4):
        x, y, a0 = ((0, 0, 0), (240, 0, 90), (240, 240, 180), (0, 240, 270))[k]
        A.mancha(np.vstack([[x, y], circulo(x, y, 74, 30, a0, a0 + 90)]), A.am, .95)
        A.aro(x, y, 74, 2.4, a0, a0 + 90)
        for t in (18, 45, 72):
            A.hojita(polar(x, y, 14, a0 + t), polar(x, y, 64, a0 + t), 19, A.ac if t == 45 else A.ve)
    A.L.reserva(circulo(c, c, 104) * S, .99)
    A.aro(c, c, 104, 3.2)
    for k in range(16):
        A.petalo(c, c, 40, 97, k * 22.5, 23, k % 2 == 0, 1.8)
    A.L.reserva(circulo(c, c, 44) * S, .985)
    A.aro(c, c, 44, 2.6)
    A.flor(c, c, 36, 8, 0, .3)
    return A.esmalte()


def cenefa(pal, s=12, w=240, h=104, junta=False):
    """Orilla que se repite a lo ancho: guia con flores entre dos filetes."""
    A = Azulejo(w, h, pal, s)
    x = np.linspace(-w, 2 * w, 200)
    for y0, an, co in ((7, 5.5, A.li), (h - 7, 5.5, A.li), (15, 3.4, A.am), (h - 15, 3.4, A.am)):
        A.mancha(np.vstack([np.c_[x, x * 0 + y0 - an / 2 * 1.2], np.c_[x, x * 0 + y0 + an / 2 * 1.2][::-1]]), co, 1.25, temblor=.5)
    cy, am = h / 2, 11
    f = lambda t: cy + am * np.sin(t / w * 2 * np.pi)
    A.linea(np.c_[x, f(x)], 2.6)
    for off in (-w, 0, w):
        for t, sg in ((30, -1), (92, 1), (150, 1), (212, -1)):
            b = np.array([t + off, f(t)])
            A.hojita(b, b + np.array([24, sg * 21]), 12, A.ve, .15 * sg)
            A.hojita(b, b + np.array([-19, sg * 19]), 10, A.re, -.15 * sg)
        for t, sg in ((60, -1), (180, 1)):
            p = (t + off, cy + sg * 1.5)
            A.L.reserva(circulo(p[0], p[1], 23) * S, .985)
            A.flor(p[0], p[1], 23, 7, 10 * sg, .34, sg < 0)
    return A.esmalte(junta=junta)


def arco(banda, ruta, W=760, H=1500, B=74):
    """Marco en forma de arco cubierto con la cenefa (transparente adentro y afuera)."""
    tex = np.asarray(banda.convert('RGB')).astype(np.float32) / 255
    th, tw = tex.shape[:2]
    k = 2
    w, h, b = W * k, H * k, B * k
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    R = w / 2 - 6                                       # radio de afuera
    cx, cy = w / 2, R + 6
    rec = yy > cy
    r = np.where(rec, np.abs(xx - cx), np.hypot(xx - cx, yy - cy))
    v = (R - r) / b
    rm = R - b / 2
    ang = np.arctan2(cy - yy, np.where(xx < cx, cx - xx, xx - cx))     # 0 en el arranque, 90 arriba
    s = np.where(rec, -(yy - cy), np.clip(ang, 0, math.pi / 2) * rm)
    esc = b / th
    largo = rm * math.pi / 2
    n = max(1, round(largo / (tw * esc / 2)))          # medias repeticiones exactas hasta la clave
    u = (s / largo * n * tw / 2) % tw
    u = np.where(xx < cx, u, (-u) % tw)
    c = np.stack([ndi.map_coordinates(tex[..., i], [np.clip(v, 0, 1) * (th - 1), u % (tw - 1)], order=1) for i in range(3)], 2)
    a = np.clip((v * b) / 1.2, 0, 1) * np.clip(((1 - v) * b) / 1.2, 0, 1)
    # juntas entre piezas
    pie = tw * esc / 2
    dj = np.abs(((s + pie / 2) % pie) - pie / 2)
    j = np.clip((2.2 - dj) / 1.2, 0, 1)[..., None]
    c = c * (1 - j) + rgb('#cbc3b2') * j
    som = np.clip(np.minimum(v, 1 - v) * b / (5 * k), 0, 1)
    c = c * (0.72 + 0.28 * som[..., None])
    im = Image.fromarray((np.clip(np.concatenate([c, a[..., None]], 2), 0, 1) * 255 + .5).astype(np.uint8), 'RGBA').resize((W, H), Image.LANCZOS)
    guarda(im, ruta, quality=74, alpha_quality=80)


def paloma(pal, ruta, s=21):
    """Paloma en vuelo con ramita de olivo, pintada como en los platos de talavera."""
    A = Azulejo(560, 470, pal, s)
    P = lambda *q: np.array(q, float)

    def pluma(b, ang, largo, ancho, claro=True, cu=0.0):
        p = P(*b) + polar(0, 0, largo, ang)
        po = hoja_poly(b, p, ancho, 0.66, cu, 0, 0.45)
        A.tapa(po)
        b_ = np.asarray(b, float)
        A.mancha(po, A.ag if claro else A.re, 1.0, eje=(b_ * S, p * S), grad=(1.35, .55) if claro else (1.1, .85))
        A.mancha(hoja_poly(b, b_ + (p - b_) * .5, ancho * .42, .4, cu), A.re if claro else A.li, .9, eje=(b_ * S, p * S), grad=(1.2, .2))
        A.linea(np.vstack([po, po[:1]])[::3], 2.0)
        A.linea([b_ + (p - b_) * .3, b_ + (p - b_) * .86], (1.4, .5), dens=.9)

    # ala de atras
    for k, (a, l) in enumerate(((-128, 128), (-118, 150), (-107, 158), (-96, 150), (-85, 128))):
        pluma((214, 236), a, l, 33, k % 2 == 1, .05)
    # cola
    for k, (a, l) in enumerate(((36, 128), (24, 146), (12, 154), (0, 146), (-12, 126))):
        pluma((352, 288), a, l, 36, k % 2 == 0, .03)
    # cuerpo
    cu = curva([P(112, 206), P(126, 182), P(154, 176), P(182, 190), P(214, 212), P(270, 222), P(330, 246), P(382, 284), P(372, 312), P(322, 336), P(256, 342), P(196, 322), P(160, 284), P(140, 248), P(122, 232), P(112, 218)], 120)
    A.tapa(cu)
    A.mancha(cu, A.ag, .62, eje=(P(210, 200) * S, P(240, 344) * S), grad=(.25, 1.35), agua=.45)
    A.linea(np.vstack([cu, cu[:2]]), 3.0)
    # escamas del pecho
    for fila, (n, x0, y0) in enumerate(((3, 168, 252), (4, 186, 276), (4, 212, 298))):
        for k in range(n):
            x, y = x0 + k * 24 + fila * 2, y0 + k * 7 - fila * 3
            A.linea(circulo(x, y, 9, 14, 10, 170), (1.0, 2.0, 1.0))
            A.mancha(circulo(x, y - 3, 2.4, 12), A.am, 1.2, temblor=.2)
    # ala de enfrente
    for k, (a, l) in enumerate(((-88, 196), (-77, 206), (-66, 204), (-55, 192), (-44, 176), (-33, 156), (-22, 134))):
        pluma((246 + k * 6, 252 + k * 4), a, l, 40, k % 2 == 0, .06)
    for k, (a, l) in enumerate(((-92, 96), (-76, 100), (-60, 98), (-44, 90), (-28, 80))):
        pluma((240 + k * 8, 262 + k * 3), a, l, 32, k % 2 == 1, .05)
    h = curva([P(228, 262), P(236, 230), P(262, 224), P(300, 246), P(322, 276), P(296, 296), P(256, 294), P(228, 262)], 60)
    A.tapa(h)
    A.mancha(h, A.re, 1.05)
    A.linea(h, 2.4)
    A.L.reserva(circulo(268, 262, 21) * S, .985)
    A.flor(268, 262, 21, 7, 0, .34, True)
    # cabeza: ojo y pico
    A.L.reserva(circulo(140, 204, 6.5) * S, .99)
    A.aro(140, 204, 6.2, 1.8)
    A.mancha(circulo(140, 204, 2.8, 14), A.li, 1.6, temblor=.1)
    pi = P([112, 206], [92, 214], [112, 219])
    A.tapa(pi)
    A.mancha(pi, A.am, 1.25, temblor=.2)
    A.linea(np.vstack([pi, pi[:1]]), 1.8)
    # ramita de olivo
    t = curva([P(104, 214), P(82, 232), P(58, 262), P(44, 300), P(40, 336)], 60)
    A.linea(t, (2.6, 2.2, 1.2), A.ve, 1.3)
    for k, i in enumerate((8, 17, 26, 35, 44, 52)):
        if i < len(t):
            b = t[i]; sg = 1 if k % 2 else -1
            d = np.degrees(np.arctan2(*(t[min(i + 3, len(t) - 1)] - t[i - 3])[::-1]))
            A.tapa(hoja_poly(b, b + polar(0, 0, 40 - k * 2, d + sg * 46), 14, .45, .1 * sg))
            A.hojita(b, b + polar(0, 0, 40 - k * 2, d + sg * 46), 14, A.ve, .1 * sg)
            if k in (1, 2, 4):
                q = b + polar(0, 0, 12, d - sg * 60)
                A.tapa(circulo(q[0], q[1], 5.2, 20))
                A.mancha(circulo(q[0], q[1], 5.2, 20), A.re, 1.25, temblor=.3)
                A.aro(q[0], q[1], 5.2, 1.3)
    A.hojita(t[-1], t[-1] + P(-3, 32), 13, A.ve)
    im = A.suelto(520, 436)
    guarda(im, ruta, quality=62, alpha_quality=70)


def flor_suelta(pal, ruta, s=4):
    A = Azulejo(130, 130, pal, s)
    for k in range(8):
        a = 22.5 + k * 45
        A.tapa(hoja_poly(polar(65, 65, 38, a), polar(65, 65, 60, a), 11, .45))
        A.hojita(polar(65, 65, 38, a), polar(65, 65, 60, a), 11, A.ve if k % 2 else A.ac)
    for k in range(8):
        A.tapa(hoja_poly(polar(65, 65, 8, k * 45), polar(65, 65, 46, k * 45), 36, .62, 0, 0, .35))
    A.flor(65, 65, 46, 8, 0, .27)
    guarda(A.suelto(130, 130), ruta, quality=76, alpha_quality=84)


if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for n in (sys.argv[2:] or list(PAL)):
        p = PAL[n]
        for m, f in (('a', azul_flor), ('b', azul_estrella), ('c', azul_dalia)):
            guarda(f(p), os.path.join(out, 'talavera-%s-%s.webp' % (m, n)), quality=80)
        c = cenefa(p)
        guarda(c, os.path.join(out, 'talavera-cenefa-%s.webp' % n), quality=80)
        arco(c, os.path.join(out, 'talavera-arco-%s.webp' % n))
        paloma(p, os.path.join(out, 'talavera-paloma-%s.webp' % n))
        flor_suelta(p, os.path.join(out, 'talavera-flor-%s.webp' % n))
