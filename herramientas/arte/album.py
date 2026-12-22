"""Album de fotos antiguo para el diseno Album (aniversario): piel, estampado dorado y flor prensada.
Uso: python album.py <salida> [color...]"""
import os
import sys

from scipy.spatial import cKDTree

from acuarela import *
from deco import Lamina, suelto
from relieve import guarda, luz, ruido_rep

PIEL = {'cafe': '#7a4528', 'vino': '#6d1b28', 'verde': '#2a4d39', 'kraft': '#a37b50'}


def piel(c, ruta, n=480, m=12):
    """Textura que se repite: grano de piel (celdas con pliegues) o tela de lino en el color kraft."""
    r = np.random.default_rng(3)
    N = n + 2 * m
    yy, xx = np.mgrid[-m:n + m, -m:n + m].astype(np.float32)
    g = ruido_rep(n, 150, r, 2)
    g = np.pad(g, m, mode='wrap')
    if c == 'kraft':
        p = 4.0
        a, b = np.sin(xx * 2 * np.pi / p / 2), np.sin(yy * 2 * np.pi / p / 2)
        h1 = ndi.gaussian_filter(r.normal(size=(n, n)), (.6, 14), mode='wrap'); h2 = ndi.gaussian_filter(r.normal(size=(n, n)), (14, .6), mode='wrap')
        h1, h2 = (np.pad(q / q.std(), m, mode='wrap') for q in (h1, h2))
        z = np.where(a * b > 0, np.abs(b) * (1 + .3 * h1), np.abs(a) * (1 + .3 * h2)) * 1.0 + .12 * (h1 + h2)
        fz, e = .8, 0
    else:
        k = int(n / 9.6); d = n / k
        gy, gx = np.mgrid[0:k, 0:k]
        pts = np.stack([(gx + .5 + (r.random((k, k)) - .5) * .95) * d, (gy + .5 + (r.random((k, k)) - .5) * .95) * d], -1).reshape(-1, 2)
        todo = np.vstack([pts + (i * n, j * n) for i in (-1, 0, 1) for j in (-1, 0, 1)])
        q, _ = cKDTree(todo).query(np.stack([xx.ravel(), yy.ravel()], 1), k=2)
        s = (q[:, 1] - q[:, 0]).reshape(N, N)
        z = np.clip(s / 3.4, 0, 1); z = z * z * (3 - 2 * z) * 1.5
        z += .5 * np.pad(ruido_rep(n, 26, r, 2), m, mode='wrap')
        fz, e = .95, .16
    z = ndi.gaussian_filter(z, .7)
    dif, esp, _ = luz(z, fz, -125, 50)
    dif = dif / dif.mean()
    im = rgb(PIEL[c])[None, None] * (.30 + .70 * dif[..., None]) * (1 + .05 * g[..., None]) + e * (esp[..., None] ** 14) * .55
    guarda(np.clip(im[m:-m, m:-m], 0, 1), ruta, quality=58)


def espiral(L, cx, cy, R, a0, vueltas, sentido, g0, g1):
    n = 260
    for i in range(n):
        t = i / (n - 1)
        a = a0 + sentido * 2 * math.pi * vueltas * t
        q = R * (1 - t) ** .86 + R * .10
        p = skia.Path(); p.addCircle(cx + q * math.cos(a), cy + q * math.sin(a), (g0 * (1 - t) + g1 * t) / 2); L.lleno(p)
    p = skia.Path(); p.addCircle(cx, cy, R * .17); L.lleno(p)


def hojita(L, x, y, largo, ang, ancho):
    a = math.radians(ang)
    q = hoja_poly((x, y), (x + largo * math.cos(a), y + largo * math.sin(a)), ancho, .5)
    p = skia.Path(); p.addPoly([skia.Point(float(u), float(v)) for u, v in q], True); L.lleno(p)


def dorado(ruta, n=720):
    """Marco estampado: florituras en las esquinas (240 px) y filetes que se estiran."""
    L = Lamina(n, n, 2, 7)
    for d, g in ((18, 5), (30, 1.6), (52, 1.6)):
        p = skia.Path(); p.addRect(skia.Rect.MakeLTRB(d, d, n - d, n - d)); L.linea(p, g)
    for i in range(30):                                  # puntos entre filetes (paso de 24, se repiten)
        c = 12 + i * 24
        for x, y in ((c, 41), (c, n - 41), (41, c), (n - 41, c)):
            if 41 <= c <= n - 41:
                p = skia.Path(); p.addCircle(x, y, 2.6); L.lleno(p)
    for sx, sy in ((1, 1), (-1, 1), (1, -1), (-1, -1)):
        L.cv.save(); L.cv.translate(0 if sx > 0 else n, 0 if sy > 0 else n); L.cv.scale(sx, sy)
        for eje in (0, 1):                               # cada floritura y su espejo en la diagonal
            L.cv.save()
            if eje:
                L.cv.concat(skia.Matrix().setAll(0, 1, 0, 1, 0, 0, 0, 0, 1))
            espiral(L, 142, 92, 27, math.radians(205), 1.45, 1, 6.2, 2.4)
            espiral(L, 206, 78, 17, math.radians(150), 1.3, -1, 4.8, 2.0)
            p = skia.Path(); p.moveTo(70, 70); p.cubicTo(84, 58, 104, 64, 118, 80); L.linea(p, 5.4)
            p = skia.Path(); p.moveTo(160, 66); p.cubicTo(172, 58, 184, 60, 192, 70); L.linea(p, 4.2)
            for x, y, l, a, w in ((124, 66, 30, -8, 11), (152, 121, 30, 38, 11), (170, 104, 26, 12, 9), (222, 76, 20, 2, 8), (112, 100, 26, 78, 10), (190, 96, 18, 66, 7)):
                hojita(L, x, y, l, a, w)
            for x, y, q in ((232, 92, 2.8), (178, 128, 2.8), (246, 70, 2.2)):
                p = skia.Path(); p.addCircle(x, y, q); L.lleno(p)
            L.cv.restore()
        for a, l, w in ((45, 74, 21), (25, 58, 15), (65, 58, 15), (7, 40, 11), (83, 40, 11)):
            hojita(L, 80, 80, l, a, w)
        p = skia.Path(); p.addCircle(78, 78, 9); L.lleno(p); L.borra(p, 2.2)
        p = skia.Path(); p.addCircle(143, 143, 4); L.lleno(p)
        L.cv.restore()
    suelto(L, ruta, n, n, 74)


def flor(ruta):
    """Flores prensadas: colores apagados, petalos translucidos."""
    L = Lienzo(1040, 1240, 31, papel=.7)
    v1, v2, ta = rgb('#8f8d55'), rgb('#6a6d43'), rgb('#7a6a3e')
    p1, p2, p3 = rgb('#d79a86'), rgb('#b8686c'), rgb('#8a4a3a')
    rama_fina(L, [(500, 1180), (430, 860), (320, 560), (230, 260)], 150, 40, v1, v2, ta, n=15, dens=.62, abre=52)
    rama_fina(L, [(540, 1180), (640, 900), (760, 700), (850, 470)], 110, 30, v2, v1, ta, n=11, dens=.58, abre=44)
    nube_flor(L, [(520, 1180), (560, 860), (640, 520), (720, 200)], 20, rgb('#d9b98a'), ta, n=20, dens=.62)
    L.trazo([(512, 1190), (500, 860), (470, 560), (468, 420)], (9, 8, 6), ta, .95)
    L.trazo([(524, 1190), (600, 980), (690, 800), (706, 690)], (7, 6, 5), ta, .95)
    hoja(L, (506, 900), (330, 790), 74, v1, v2, .66); hoja(L, (556, 1010), (720, 960), 66, v2, v1, .62)
    for c, R, pe, so in (((470, 380), 216, p1, p2), ((712, 650), 142, p2, p3)):
        L.reserva(np.stack([c[0] + R * .92 * np.cos(np.linspace(0, 6.283, 60)), c[1] + R * .88 * np.sin(np.linspace(0, 6.283, 60))], 1), .80, 3)
        anemona(L, c, R, pe, so, rgb('#4a3222'), n=8, dens=.60)
    im = np.asarray(L.rgba().resize((520, 620), Image.LANCZOS)).astype(np.float32) / 255
    a = im[..., 3:]                                       # base clara debajo, para que no se oscurezca sobre una foto
    base = np.clip(a * 1.7, 0, 1) * .86
    f = a + base * (1 - a)
    c = (im[..., :3] * a + np.array([.965, .925, .84]) * base * (1 - a)) / np.maximum(f, 1e-4)
    guarda(np.concatenate([c, f], 2), ruta, quality=74, alpha_quality=80)


if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    cs = sys.argv[2:] or list(PIEL)
    for c in cs:
        if c in PIEL:
            piel(c, os.path.join(out, 'album-piel-%s.webp' % c))
    if 'dorado' in cs or len(cs) == 4:
        dorado(os.path.join(out, 'album-dorado.webp'))
    if 'flor' in cs or len(cs) == 4:
        flor(os.path.join(out, 'album-flor.webp'))
