"""Papel recortado para el diseno Nubes (baby shower). Uso: python nubes.py <salida> [color...]"""
import os
import sys

from papel import *

PAL = {  # capas de nube (clara a oscura), fuerte, oro, sombra
    'rosa': ('#ffffff', '#fdebec', '#f8cfd5', '#efb0bb', '#cf6f86', '#ecbb63', '#5a2038'),
    'cielo': ('#ffffff', '#eaf4fa', '#c5dff0', '#98c3e0', '#4880b0', '#ecbb63', '#1c3350'),
    'menta': ('#ffffff', '#ebf6ee', '#c8e5d3', '#9dcdb1', '#4a9172', '#ecbb63', '#1b4032'),
    'lavanda': ('#ffffff', '#f2ecfa', '#dacdef', '#baa6de', '#7f61b6', '#ecbb63', '#2f2150'),
}


def nube(pal, ruta, tipo):
    G = Papel(760, 420, 3 + tipo, 2, sombra=pal[6])
    if tipo == 0:
        capas = [
            (pal[3], [(150, 250, 92), (270, 170, 118), (410, 140, 122), (545, 190, 108), (640, 268, 84), (80, 310, 62), (710, 322, 44)]),
            (pal[2], [(190, 290, 88), (310, 225, 104), (450, 215, 112), (575, 268, 88), (105, 335, 56), (660, 335, 56)]),
            (pal[0], [(150, 345, 62), (240, 305, 78), (355, 285, 92), (480, 300, 84), (585, 338, 64), (655, 368, 40)]),
        ]
    else:
        capas = [
            (pal[2], [(110, 280, 74), (225, 215, 98), (360, 200, 104), (500, 160, 118), (625, 230, 96), (700, 306, 54)]),
            (pal[1], [(75, 330, 52), (170, 290, 80), (300, 262, 92), (440, 250, 100), (570, 290, 84), (668, 334, 58)]),
            (pal[0], [(130, 356, 50), (215, 330, 64), (320, 322, 72), (435, 318, 78), (545, 340, 62), (625, 368, 40)]),
        ]
    for col, cs in capas:
        x0, x1 = min(x - r * .55 for x, y, r in cs), max(x + r * .55 for x, y, r in cs)
        y1 = 398
        cs = [(x, min(y, y1 - r) if y + r > y1 else y, r) for x, y, r in cs]
        ym = max(y for x, y, r in cs)
        base = P((x0, ym - 10), (x1, ym - 10), (x1 + 16, y1 - 20, x1 - 26, y1), (x0 + 26, y1), (x0 - 16, y1 - 20, x0, ym - 10))
        m = np.maximum(G.mascara(circulos(cs)), G.mascara(base))
        G.capa(m, col, 9, .17, grad=('#ffffff' if col == pal[0] else col, 100, 400))
    G.guarda(ruta, 78, 78)


def orilla(pal, ruta, colores, semilla):
    """Borde de nubes que se repite a lo ancho; abajo termina en el color liso de la seccion."""
    w, h = 900, 150
    G = Papel(w, h, semilla, 2, gira=True, sombra=pal[6])
    r = np.random.default_rng(semilla)
    n = len(colores)
    for i, col in enumerate(colores):
        y0 = 58 + i * (h - 78) / n
        cs, x = [], 0
        k = (9, 8, 10)[i % 3]
        for j in range(k):
            R = w / k * (.60 + .22 * r.random())
            cs.append(((j + .5 + .2 * (r.random() - .5)) * w / k, y0 + R * .55 - 18 * r.random(), R))
        G.capa(np.maximum(G.mascara(circulos(cs)), G.mascara(circulos([], (-5, y0 + 42, w + 5, h + 40)))), col, 7, .26, canto=.4)
    G.guarda(ruta, 80, 80)


def marco(pal, ruta):
    """Marco redondo de varias capas: la foto queda al fondo."""
    n = 800
    G = Papel(n, n, 11, 1.5, sombra=pal[6])
    c = n / 2
    r = np.random.default_rng(5)
    bul, a = [], 0.0                                     # orilla de nube: bultos de distinto tamano
    while a < 352:
        q = 30 + 17 * r.random()
        bul.append((*pol(c, c, 392 - q, a), q)); a += math.degrees(q * 1.22 / 350)
    fuera = G.mascara(circulos(bul + [(c, c, 358)]))
    for i, (col, R) in enumerate(((pal[4], 244), (pal[3], 267), (pal[2], 290), (pal[1], 312), (pal[0], 332))):
        k = 14 + i
        g0 = r.random() * 40
        bultos = [(*pol(c, c, R + 24, g0 + j * 360 / k + 4 * r.random()), 30 + 13 * r.random()) for j in range(k)]
        hoyo = G.mascara(circulos([(c, c, R + 20)]))
        m = np.clip(fuera - hoyo, 0, 1)
        m = np.maximum(m, G.mascara(circulos(bultos)) * np.clip(fuera, 0, 1))
        if i < 4:                                        # solo la capa de arriba llega a la orilla
            m = m * G.mascara(circulos([(c, c, 366)]))
        G.capa(m, col, 8, .34, canto=.42)
    G.guarda(ruta, 74, 78)


def estrella_path(cx, cy, R, r=.5, g=-90, n=5):
    q = [pol(cx, cy, R if i % 2 == 0 else R * r, g + i * 180 / n) for i in range(n * 2)]
    return P(*q), q


def estrella(pal, ruta):
    G = Papel(150, 150, 8, 3, sombra=pal[6])
    p, q = estrella_path(74, 74, 62, .5)
    m = G.mascara(p)
    t = np.ones_like(m)
    for i in range(10):                                  # facetas dobladas
        a, b = q[i], q[(i + 1) % 10]
        f = G.mascara(P((74, 74), a, b))
        t = np.where(f > .5, (1.10, .86)[i % 2], t)
    G.capa(m, pal[5], 5, .34, tono=ndi.gaussian_filter(t, 1.2).astype(np.float32))
    G.guarda(ruta, 80, 80)


def luna(pal, ruta):
    G = Papel(420, 460, 9, 2, sombra=pal[6])
    cx, cy, R = 200, 222, 178
    def media(R, dx, dy, r):
        return np.clip(G.mascara(circulos([(cx, cy, R)])) - G.mascara(circulos([(cx + dx, cy + dy, r)])), 0, 1)
    G.capa(media(R, 92, -46, 150), pal[5], 10, .30)
    G.capa(media(R - 20, 92, -46, 164), '#f7d897', 5, .24)
    G.capa(media(R - 40, 92, -46, 178), '#fdebc4', 5, .20)
    # carita dormida
    o = skia.Path(); o.addArc(skia.Rect.MakeLTRB(92, 236, 138, 272), 15, 150)
    G.capa(o, '#8a5a2a', 0, trazo=6, canto=0)
    for a in (35, 80, 125):
        x, y = pol(115, 254, 21, a); x2, y2 = pol(115, 254, 32, a)
        l = skia.Path(); l.moveTo(x, y); l.lineTo(x2, y2); G.capa(l, '#8a5a2a', 0, trazo=4.6, canto=0)
    s = skia.Path(); s.addArc(skia.Rect.MakeLTRB(142, 300, 178, 326), 20, 130); G.capa(s, '#8a5a2a', 0, trazo=5, canto=0)
    G.capa(circulos([(104, 300, 17)]), pal[3], 0, canto=0)
    # gorrito con pompon
    G.capa(P((98, 86), (150, 26, 236, 34), (300, 44, 322, 118), (276, 78, 226, 82), (160, 86, 118, 132)), pal[3], 7, .30)
    G.capa(P((84, 104), (92, 78, 112, 72), (118, 108, 136, 132), (120, 150, 104, 150), (84, 130, 84, 104)), pal[0], 5, .28)
    G.capa(circulos([(326, 130, 22), (318, 122, 12), (336, 136, 12)]), pal[0], 5, .28)
    G.guarda(ruta, 78, 78)


def globo(pal, ruta):
    G = Papel(520, 760, 13, 2, sombra=pal[6])
    cx, W = 260, 224
    yy, xx = np.mgrid[0:G.H, 0:G.W].astype(np.float32) / G.k
    y0, y1 = 24, 500
    t = np.clip((yy - y0) / (y1 - y0), 0, 1)
    # perfil del globo: media esfera arriba, se cierra hacia la boca
    a = .43
    pr = np.where(t < a, np.sqrt(np.clip(1 - ((a - t) / a) ** 2, 0, 1)), np.cos(np.clip((t - a) / (1 - a), 0, 1) * 1.33) ** .92)
    X = (xx - cx) / np.maximum(pr * W, 1e-3)
    dentro = np.clip((pr * W - np.abs(xx - cx)) * G.k + .5, 0, 1) * (yy >= y0) * (yy <= y1)
    n = 8
    th = np.degrees(np.arcsin(np.clip(X, -1, 1))) + 90   # 0..180
    g = np.clip(th / 180 * n, 0, n - 1e-3)
    gi, gf = np.floor(g).astype(int), g - np.floor(g)
    cols = np.array([rgb(c) for c in (pal[3], pal[0], pal[4], pal[1], pal[4], pal[0], pal[3], pal[1])], np.float32)
    tono = (.80 + .30 * np.sin(np.radians(th * .86 + 26))) * (1.05 - .17 * gf)  # volumen y doblez de cada gajo
    borde = np.minimum(gf, 1 - gf) * 60
    tono = tono * (1 - .20 * np.exp(-borde / 1.6))
    # canasta primero (queda atras de las cuerdas)
    for x0, x1 in ((206, 218), (234, 240), (286, 280), (314, 302)):
        l = skia.Path(); l.moveTo(x0, 492); l.lineTo(x1, 636); G.capa(l, '#8a6238', 2, .2, trazo=3.4)
    # osito
    oso, cl = '#b07c50', '#ecd3b0'
    G.capa(circulos([(232, 562, 15), (288, 562, 15)]), oso, 4, .3); G.capa(circulos([(232, 563, 8), (288, 563, 8)]), cl, 2, .2)
    G.capa(circulos([(260, 634, 40)]), oso, 4, .3)
    G.capa(circulos([(260, 590, 38)]), oso, 5, .3)
    G.capa(P((241, 604), (244, 590, 260, 590), (276, 590, 279, 604), (276, 620, 260, 620), (244, 620, 241, 604)), cl, 2.5, .24)
    G.capa(circulos([(246, 583, 4.2), (274, 583, 4.2)]), '#3a2416', 0, canto=0)
    G.capa(P((253, 598), (260, 594, 267, 598), (266, 605, 260, 606), (254, 605, 253, 598)), '#3a2416', 0, canto=0)
    b = skia.Path(); b.addArc(skia.Rect.MakeLTRB(252, 604, 268, 615), 20, 140); G.capa(b, '#3a2416', 0, trazo=2.2, canto=0)
    G.capa(circulos([(236, 598, 6), (284, 598, 6)]), pal[3], 0, canto=0)
    # canasta tejida
    ca = P((212, 632), (308, 632), (300, 706), (299, 718, 286, 718), (234, 718), (221, 718, 220, 706))
    tej = 1 + .13 * np.sign(np.sin(xx * .62) * np.sin(yy * .74)) * np.abs(np.sin(xx * .62) * np.sin(yy * .74)) ** .5
    G.capa(ca, '#c08a52', 8, .34, tono=tej.astype(np.float32))
    G.capa(P((206, 624), (314, 624), (320, 624, 320, 632), (320, 641, 312, 641), (208, 641), (200, 641, 200, 632), (200, 624, 206, 624)), '#a06c38', 4, .3)
    G.capa(circulos([(230, 632, 11), (290, 632, 11)]), oso, 3, .3)
    # tela del globo
    G.sombra(dentro, 9, .30)
    f = 1 + .02 * G.g
    G._pon(dentro, np.clip(cols[gi] * (tono * f)[..., None], 0, 1))
    # olanes con estrellitas
    yb = 352
    for k in range(n):
        x0 = cx - math.cos(math.radians(k * 180 / n)) * 1.0 * W * .965
        x1 = cx - math.cos(math.radians((k + 1) * 180 / n)) * W * .965
        xm, cu = (x0 + x1) / 2, (x1 - x0)
        o = P((x0, yb - 20), (x1, yb - 20), (x1, yb + 6), (x1 - cu * .08, yb + 18 + cu * .30, xm, yb + 18 + cu * .30), (x0 + cu * .08, yb + 18 + cu * .30, x0, yb + 6))
        m = G.mascara(o) * dentro
        G.capa(m, pal[5] if k % 2 else '#fbe6bb', 4, .30, sobre=dentro, tono=(1.02 - .03 * abs(k - 3.5)) * np.ones_like(m))
    ba = G.mascara(P((20, yb - 34), (500, yb - 34), (500, yb - 14), (20, yb - 14))) * dentro
    G.capa(ba, pal[0], 3, .26, sobre=dentro)
    p, _ = estrella_path(cx, 196, 44, .52)
    G.capa(G.mascara(p) * dentro, pal[5], 5, .32, sobre=dentro)
    G.capa(P((206, 484), (314, 484), (318, 506), (202, 506)), pal[5], 4, .3)
    G.guarda(ruta, 78, 80, (468, 684))


if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for c in (sys.argv[2:] or list(PAL)):
        p = PAL[c]
        f = lambda n: os.path.join(out, 'nubes-%s-%s.webp' % (n, c))
        globo(p, f('globo'))
        nube(p, f('a'), 0); nube(p, f('b'), 1)
        marco(p, f('marco'))
        luna(p, f('luna'))
        orilla(p, f('orilla'), (p[1], p[2], p[3]), 4)
        orilla(p, f('borde'), (p[2], p[1], p[0]), 7)
        if c == 'rosa':
            estrella(p, os.path.join(out, 'nubes-estrella.webp'))
