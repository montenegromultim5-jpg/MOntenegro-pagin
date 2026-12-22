"""Papel picado y cartel de madera para el diseno Fiesta (cumpleanos). Uso: python fiesta.py <salida>"""
import os
import sys

from papel import *
from PIL import Image

# colores de papel de china
CHINA = {'rosa': '#e5267e', 'naranja': '#f47a1f', 'amarillo': '#f8bd1c', 'verde': '#3f9e45', 'turquesa': '#12a3a8', 'azul': '#2459b5', 'morado': '#7b3aa3', 'rojo': '#d7282f'}


def flor(p, cx, cy, R, n=8, giro=0, r=.36):
    """Flor calada: petalos separados y centro."""
    for k in range(n):
        a = giro + k * 360 / n
        b, t = pol(cx, cy, R * r * 1.25, a), pol(cx, cy, R, a)
        w = 180 / n * .86
        c1, c2 = pol(cx, cy, R * .86, a - w), pol(cx, cy, R * .86, a + w)
        p.moveTo(*b); p.quadTo(*c1, *t); p.quadTo(*c2, *b); p.close()
    p.addCircle(cx, cy, R * r)


def rombo(p, x, y, a, b):
    p.moveTo(x, y - b); p.lineTo(x + a, y); p.lineTo(x, y + b); p.lineTo(x - a, y); p.close()


def hoja(p, x, y, L, ang, an=.34):
    t = pol(x, y, L, ang); c1, c2 = pol(x, y, L * .6, ang - 34), pol(x, y, L * .6, ang + 34)
    p.moveTo(x, y); p.quadTo(*c1, *t); p.quadTo(*c2, x, y); p.close()


def bandera(tipo, w=300, h=230):
    """Devuelve (papel, calado) para una hoja de papel picado. La orilla de abajo va en ondas."""
    m = 8
    s = skia.Path()
    s.moveTo(m, 0); s.lineTo(w - m, 0); s.lineTo(w - m, h - 34)
    n = 9
    d = (w - 2 * m) / n
    for i in range(n):
        x = w - m - i * d
        s.cubicTo(x, h - 4, x - d, h - 4, x - d, h - 34)
    s.close()
    q = skia.Path()
    cx, cy = w / 2, 100
    # orillas: rombos y puntos
    for i in range(12):
        x = 24 + i * (w - 48) / 11
        rombo(q, x, 22, 6.6, 6.6)
    for i in range(9):
        q.addCircle(w - m - (i + .5) * d, h - 29, 6.2)
    for i in range(11):
        rombo(q, 30 + i * (w - 60) / 10, h - 50, 7, 5.2)
    for sg in (0, 1):
        x = 20 if sg == 0 else w - 20
        for i in range(6):
            q.addCircle(x, 48 + i * 22, 4.2)
    if tipo == 0:                                        # flor grande con hojas
        flor(q, cx, cy, 52, 10, 0, .30)
        for sg in (-1, 1):
            flor(q, cx + sg * 92, cy - 24, 24, 6, 0, .30); flor(q, cx + sg * 92, cy + 40, 20, 6, 30, .30)
            for a in (-26, 8, 40):
                hoja(q, cx + sg * 60, cy + a * .5, 26, (180 if sg < 0 else 0) + sg * a)
    elif tipo == 1:                                      # sol
        for k in range(16):
            a = k * 22.5
            b1, b2, t = pol(cx, cy, 34, a - 7.6), pol(cx, cy, 34, a + 7.6), pol(cx, cy, 60 if k % 2 == 0 else 49, a)
            q.moveTo(*b1); q.lineTo(*t); q.lineTo(*b2); q.close()
        q.addCircle(cx, cy, 25)
        for sg in (-1, 1):
            for j in range(3):
                x, y = cx + sg * (86 + (j == 1) * 13), cy - 40 + j * 40
                e = [pol(x, y, 16 if i % 2 == 0 else 7, -90 + i * 36) for i in range(10)]
                q.moveTo(*e[0]); [q.lineTo(*z) for z in e[1:]]; q.close()
    elif tipo == 2:                                      # pajaritos y corazon
        def cor(x, y, r):
            q.moveTo(x, y + r); q.cubicTo(x - r * 1.7, y - r * .1, x - r * .9, y - r * 1.25, x, y - r * .38); q.cubicTo(x + r * .9, y - r * 1.25, x + r * 1.7, y - r * .1, x, y + r); q.close()
        cor(cx, cy - 6, 30)
        flor(q, cx, cy + 50, 19, 6, 0, .30); 
        for sg in (-1, 1):
            f = lambda x, y: (cx + sg * x, cy + y)
            q.moveTo(*f(50, -14)); q.quadTo(*f(60, -34), *f(78, -26)); q.quadTo(*f(92, -18), *f(118, -40)); q.quadTo(*f(116, -6), *f(92, 8)); q.quadTo(*f(72, 18), *f(60, 2)); q.quadTo(*f(56, -8), *f(50, -14)); q.close()
            hoja(q, *f(66, 22), 30, 90 - sg * 62); hoja(q, *f(58, 30), 26, 90 - sg * 26); hoja(q, *f(88, 18), 28, 90 - sg * 80)
            flor(q, *f(104, 48), 17, 6, 0, .30)
    else:                                                # rejilla de estrellas
        for j in range(3):
            for i in range(7 - j % 2):
                x, y = cx + (i - (6 - j % 2) / 2) * 34, 56 + j * 44
                (flor(q, x, y, 17, 6, 0, .30) if (i + j) % 2 else rombo(q, x, y, 11, 16))
    return s, q


def hojas(out):
    w, h = 300, 230
    # una tira con los cuatro dibujos en blanco y negro: el color lo pone la pagina con mascara
    k = 2
    for t in range(4):
        s, q = bandera(t, w, h)
        sup = skia.Surface(w * k, h * k); cv = sup.getCanvas(); cv.scale(k, k)
        cv.drawPath(s, skia.Paint(AntiAlias=True, Color=skia.ColorWHITE))
        cv.drawPath(q, skia.Paint(AntiAlias=True, BlendMode=skia.BlendMode.kDstOut))
        a = np.asarray(sup.makeImageSnapshot().toarray())[..., 3]
        im = Image.fromarray(np.dstack([np.full_like(a, 255)] * 3 + [a]), 'RGBA').resize((w, h), Image.LANCZOS)
        guarda(im, os.path.join(out, 'fiesta-picado-%d.webp' % (t + 1)), quality=60, alpha_quality=90)


def tinta(ruta, n=420):
    """Mascara de tinta gastada: letra de madera impresa a mano (se repite sin costura)."""
    r = np.random.default_rng(3)
    f = lambda s: (lambda g: (g - g.mean()) / g.std())(ndi.gaussian_filter(r.normal(size=(n, n)), s, mode='wrap'))
    grande, medio, fino = f(26), f(3.2), f(.8)
    veta = f((1.0, 26))
    a = 1.0 - .55 * np.clip((fino * .8 + medio * .5 + grande * .7 - 2.05) * 2.2, 0, 1)
    a -= .75 * np.clip((medio + grande * .55 - 2.45) * 2.4, 0, 1)
    a -= .34 * np.clip((veta + fino * .35 - 1.95) * 2, 0, 1)
    a = np.clip(a, 0, 1)
    guarda(Image.fromarray((np.dstack([np.zeros((n, n, 3)), a]) * 255).astype(np.uint8), 'RGBA'), ruta, quality=40, alpha_quality=60)


def fleco(p0, p1, q0, q1, n):
    """Tira de papel crepe: lado liso p0-p1 y lado con flecos q0-q1."""
    p0, p1, q0, q1 = map(np.asarray, (p0, p1, q0, q1))
    pts = [tuple(p0), tuple(p1)]
    for i in range(n, 0, -1):
        b, m, a = i / n, (i - .5) / n, (i - 1) / n
        f = lambda t, k: tuple((p0 + (p1 - p0) * t) * (1 - k) + (q0 + (q1 - q0) * t) * k)
        pts += [f(b - .12 / n, .55), f(m, 1.0), f(a + .12 / n, .55)]
    return P(*[(float(x), float(y)) for x, y in pts])


def pinata(ruta):
    n = 640
    G = Papel(n, n, 6, 1.4, sombra='#3a1230')
    r = np.random.default_rng(12)
    cx, cy, R = 320, 330, 104
    co = [CHINA[k] for k in ('rosa', 'amarillo', 'turquesa', 'naranja', 'morado', 'verde')]
    pu = 7
    for k in range(pu):
        a = -90 + k * 360 / pu + 4
        tip = np.array(pol(cx, cy, 236, a)); u = (tip - (cx, cy)) / 236; nn = np.array([-u[1], u[0]])
        for j in range(9):                               # borla en la punta
            d = a + (j - 4) * 7 + r.normal(0, 3); L = 46 + 26 * r.random()
            t = np.array(pol(*tip, L, d)); mm = (tip + t) / 2 + nn * r.normal(0, 7)
            l = skia.Path(); l.moveTo(*map(float, tip)); l.quadTo(*map(float, mm), *map(float, t))
            G.capa(l, co[(k + j) % 6], 1.6, .22, trazo=5.2)
        filas = 7
        for j in range(filas):                           # del pico hacia la bola
            t0, t1 = j / filas, (j + 1.0) / filas
            d0, d1 = 240 - t0 * 150, 240 - t1 * 150      # distancia al centro
            w0, w1 = 4 + t0 * 50, 4 + t1 * 50
            c_ = np.array([cx, cy], float)
            lisa = c_ + u * d1; fle = c_ + u * (d0 + 9)
            G.capa(fleco(lisa - nn * w1, lisa + nn * w1, fle - nn * (w0 + 3), fle + nn * (w0 + 3), 4 + j), co[(k * 2 + j) % 6], 3, .30, canto=.6)
    bola = G.mascara(circulos([(cx, cy, R)]))
    G.sombra(bola, 12, .42)
    yy, xx = np.mgrid[0:G.H, 0:G.W].astype(np.float32) / G.k
    x, y = (xx - cx) / R, (yy - cy) / R
    z = np.sqrt(np.clip(1 - x * x - y * y, 0, 1))
    vol = (.72 + .42 * np.clip(-x * .42 - y * .58 + z * .70, 0, 1)).astype(np.float32)
    G._pon(bola, np.broadcast_to(rgb(co[0]), G.C.shape).astype(np.float32))
    for j in range(10, -1, -1):                          # de abajo hacia arriba
        y0 = cy - R + j * R * 2 / 11
        f = fleco((cx - R, y0 - 3), (cx + R, y0 - 3), (cx - R, y0 + 34), (cx + R, y0 + 34), 17)
        G.capa(G.mascara(f) * bola, co[(j * 5 + 1) % 6], 3, .30, canto=.6, sobre=bola, tono=vol)
    G.guarda(ruta, 78, 80, (520, 520))


if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    hojas(out)
    tinta(os.path.join(out, 'fiesta-tinta.webp'))
    pinata(os.path.join(out, 'fiesta-pinata.webp'))
