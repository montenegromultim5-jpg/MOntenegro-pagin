"""Letrero de madera con punta de flecha y cuerda torcida que se repite (boda "Arena y mar"). Uso: python madera.py [pieza...]"""
import sys
from base import *


def cuerda(n=3, paso=1.5, r=.17, R=.19, c1='#b98f5c', c2='#ecd3a4', vueltas=3, extra=1):
    """Cuerda de n cabos torcidos. Mide paso*vueltas de alto y se repite sin corte."""
    m, b = mat('cuerda', Base_Color=col(c2), Roughness=.85)
    ruido_mat(m, b, escala=9, c1=c1, c2=c2, estira=(1, 1, 1)); relieve_mat(m, b, escala=26, fuerza=.5, dist=.03)
    alto = paso * vueltas
    for k in range(n):
        pts = []
        for i in range(int((vueltas + 2 * extra) * 40) + 1):
            y = -alto / 2 - extra * paso + i * paso / 40; a = 2 * math.pi * (y / paso + k / n)
            pts.append((R * math.cos(a), y, R * math.sin(a)))
        tubo(pts, r, m, res=8, suave=False)
        # hilos finos torcidos al reves dentro de cada cabo
        h = []
        for q in range(5):
            l = []
            for i in range(int((vueltas + 2 * extra) * 60) + 1):
                y = -alto / 2 - extra * paso + i * paso / 60; a = 2 * math.pi * (y / paso + k / n); g = -2 * math.pi * (y / (paso / 3) + q / 5)
                l.append(((R + r * .97 * math.cos(g)) * math.cos(a), y + r * .5 * math.sin(g), (R + r * .97 * math.cos(g)) * math.sin(a)))
            h.append(l)
        hilos(h, .022, m)
    return alto


def tabla(w=7.2, h=1.5, e=.2, punta=.9):
    m, b = mat('madera', Roughness=.78); ruido_mat(m, b, escala=1.7, c1='#6d4a2e', c2='#c79a68', det=9, dist=1.6, p0=.3, p1=.72, estira=(.35, 5.2, 1))
    relieve_mat(m, b, escala=2.4, fuerza=.75, dist=.06, det=10, estira=(.4, 9, 1))
    import random; random.seed(4); x0, x1 = -w / 2, w / 2; pts = []
    arr = [(x0 + .25 * 0, -h / 2), (x1 - punta, -h / 2), (x1, 0), (x1 - punta, h / 2), (x0, h / 2), (x0 + .34, 0)]
    for (ax, ay), (bx, by) in zip(arr, arr[1:] + arr[:1]):
        n = max(3, int(math.hypot(bx - ax, by - ay) / .22))
        for i in range(n):
            t = i / n; j = .022 if 0 < i else 0; pts.append((ax + (bx - ax) * t + random.uniform(-j, j), ay + (by - ay) * t + random.uniform(-j, j)))
    v = [(x, y, 0) for x, y in pts] + [(x, y, -e) for x, y in pts]; n = len(pts)
    f = [tuple(range(n))] + [tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    o = malla('tabla', v, f, m, False); bv = o.modifiers.new('b', 'BEVEL'); bv.width = .05; bv.segments = 3; bv.limit_method = 'ANGLE'; bv.angle_limit = math.radians(50)
    cl = metal('clavo', '#8d8a86', .45)
    for x in (x0 + .72, x1 - 1.1):
        for y in (-h * .27, h * .27): esfera((x, y, .0), .07, cl, 24, (1, 1, .55))


def hace(p):
    limpia(); png = os.path.join(TMP, p + '.png')
    if p == 'cuerda':
        estudio(.85); alto = cuerda(); px = 300; an = .86; camara((0, 0, 10), (0, 0, 0), orto=alto); rinde(png, round(px * an / alto), px, 64); webp(png, os.path.join(ARTE, 'playa-cuerda.webp'), h=216, q=86)
    elif p == 'tabla':
        mundo('#e6eaf0', .95); area((-4, 5, 6), tam=2, energia=560); tabla(); camara((0, -.02, 12), (0, 0, 0), orto=7.3); rinde(png, 760, 170, 64); webp(png, os.path.join(ARTE, 'playa-tabla.webp'), w=700, q=78, recorta=True)


if __name__ == '__main__':
    for p in (sys.argv[1:] or ['cuerda', 'tabla']): hace(p)
