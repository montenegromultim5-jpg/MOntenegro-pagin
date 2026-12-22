"""Boda "Botanica": ramos de acuarela para las esquinas, guia para el itinerario, ramita y mancha para los iconos.
Uso: python botanica.py <carpeta de salida> [color...]"""
import os
import sys

from acuarela import *

COLORES = {
    'salvia': dict(h1='#7f9a86', h2='#5b7f7a', o1='#93a06b', o2='#647d5a', tallo='#8a7a5c',
                   r1=('#f7ddd2', '#e6a89c', '#b8605a'), r2=('#fbf0e2', '#efcfae', '#d39a6a'), r3=('#f3dfe0', '#d79ba0', '#9a5560'),
                   an=('#ece4e2', '#b9a9b8', '#3b3a4c'), ba=('#b5614f', '#7c3a3a'), gy='#d9c7b8', mancha=('#c9d6c6', '#e9cfc4')),
    'terracota': dict(h1='#8c9470', h2='#6d7a58', o1='#a89a5c', o2='#7c7445', tallo='#8b6a45',
                      r1=('#f3c6a8', '#d98a5f', '#a34f2c'), r2=('#fbecd6', '#efc792', '#cf8f45'), r3=('#e9b19a', '#bd6649', '#7d3423'),
                      an=('#f3e8d8', '#cfb193', '#4a2f26'), ba=('#c98a2f', '#8e5420'), gy='#e2cfae', mancha=('#ecd2b4', '#e4b79c')),
    'azul': dict(h1='#8aa09a', h2='#5f7f8c', o1='#9aa88c', o2='#6b8078', tallo='#8a7f70',
                 r1=('#d9e3ee', '#9fb8d2', '#54749a'), r2=('#f9f4ea', '#e9dcc6', '#c4a987'), r3=('#c3d1e3', '#7d98ba', '#3c5679'),
                 an=('#eef0f5', '#b3bccd', '#2c3650'), ba=('#5f7ba3', '#33496d'), gy='#cfd6e0', mancha=('#cbd9e8', '#dfe5dc')),
    'vino': dict(h1='#6f8a78', h2='#48685f', o1='#808f60', o2='#526a4a', tallo='#7a6350',
                 r1=('#d99a93', '#a8454c', '#6a1f2c'), r2=('#f8e3dc', '#e5b3a8', '#b3685f'), r3=('#c57a7c', '#8a2f3e', '#4f1522'),
                 an=('#f0e6e4', '#bda5b0', '#35202c'), ba=('#8a2f38', '#561a26'), gy='#e0cbbd', mancha=('#e6c3bf', '#cfd8c8')),
}


def color(p):
    C = COLORES[p]
    return {k: (tuple(rgb(x) for x in v) if isinstance(v, tuple) else rgb(v)) for k, v in C.items()}


def ramo_a(C):
    """Esquina superior izquierda (cuelga hacia abajo y hacia la derecha)."""
    L = Lienzo(1100, 960, 11)
    H = (C['h1'], C['h2'], C['tallo'])
    O = (C['o1'], C['o2'], C['tallo'])
    rama_fina(L, [(400, 120), (640, 92), (850, 120), (1040, 210)], 118, 27, *O, n=13, dens=0.42)
    rama_fina(L, [(110, 330), (92, 520), (120, 720), (206, 896)], 112, 26, *O, n=13, dens=0.42)
    rama_eucalipto(L, [(380, 200), (560, 236), (720, 262), (890, 250)], 88, *H, n=8, dens=0.46)
    rama_eucalipto(L, [(236, 262), (246, 460), (292, 630), (330, 790)], 84, *H, n=9, dens=0.44)
    rama_eucalipto(L, [(60, 300), (30, 430), (36, 560)], 84, *H, n=6, dens=0.42)
    rama_eucalipto(L, [(480, 90), (620, 40), (760, 26)], 78, *H, n=6, dens=0.4)
    nube_flor(L, [(340, 280), (500, 350), (640, 470)], 17, C['gy'], C['o2'], n=17)
    nube_flor(L, [(560, 180), (700, 180), (800, 160)], 15, C['gy'], C['o2'], n=13)
    bayas(L, [(350, 330), (440, 430), (482, 560)], 14, *C['ba'], C['tallo'], n=7)
    bayas(L, [(500, 130), (690, 100), (880, 74)], 13, *C['ba'], C['tallo'], n=7)
    rosa_jardin(L, (96, 330), 118, *C['r2'], dens=0.42)
    rosa_jardin(L, (470, 128), 112, *C['r3'], dens=0.48)
    anemona(L, (330, 330), 112, *C['an'])
    rosa_jardin(L, (226, 158), 178, *C['r1'], dens=0.5)
    r = L.rng
    for (x, y, a, s) in [(384, 236, 30, 96), (352, 214, 58, 82), (100, 208, 160, 84), (180, 330, 105, 88), (560, 176, 18, 80), (404, 420, 70, 80)]:
        q = np.array([x, y]) + s * np.array([math.cos(math.radians(a)), math.sin(math.radians(a))])
        hoja(L, (x, y), q, s * 0.42, C['h1'], C['h2'], 0.6, panza=0.46, redondez=0.3)
    salpicado(L, (560, 420), 330, C['r1'][1], n=26, tam=3.2)
    salpicado(L, (420, 620), 260, C['h1'], n=14, tam=2.8)
    return L


def ramo_b(C):
    """Esquina inferior derecha."""
    L = Lienzo(1100, 900, 23)
    W, Hh = 1100, 900
    H = (C['h1'], C['h2'], C['tallo'])
    O = (C['o1'], C['o2'], C['tallo'])
    rama_fina(L, [(700, 760), (500, 800), (300, 790), (90, 700)], 116, 26, *O, n=13, dens=0.42)
    rama_fina(L, [(1000, 560), (1010, 350), (984, 180), (900, 30)], 110, 26, *O, n=13, dens=0.42)
    rama_eucalipto(L, [(720, 700), (560, 690), (400, 650), (250, 640)], 86, *H, n=8, dens=0.48)
    rama_eucalipto(L, [(884, 680), (866, 440), (808, 270), (770, 120)], 84, *H, n=10, dens=0.44)
    rama_eucalipto(L, [(1040, 600), (1072, 430), (1066, 300)], 82, *H, n=7, dens=0.4)
    rama_eucalipto(L, [(640, 830), (500, 866), (350, 872)], 78, *H, n=6, dens=0.42)
    nube_flor(L, [(770, 640), (620, 550), (520, 440)], 17, C['gy'], C['o2'], n=17)
    bayas(L, [(770, 600), (672, 480), (640, 360)], 14, *C['ba'], C['tallo'], n=7)
    bayas(L, [(640, 770), (440, 744), (300, 730)], 13, *C['ba'], C['tallo'], n=7)
    rosa_jardin(L, (640, 770), 108, *C['r3'], dens=0.48)
    rosa_jardin(L, (1010, 570), 122, *C['r2'], dens=0.42)
    anemona(L, (770, 600), 116, *C['an'])
    rosa_jardin(L, (890, 756), 172, *C['r1'], dens=0.5)
    for (x, y, a, s) in [(716, 700, 200, 92), (740, 730, 172, 84), (930, 600, 262, 90), (990, 700, 330, 80), (690, 540, 236, 82), (560, 730, 195, 78)]:
        q = np.array([x, y]) + s * np.array([math.cos(math.radians(a)), math.sin(math.radians(a))])
        hoja(L, (x, y), q, s * 0.42, C['h1'], C['h2'], 0.6, panza=0.46, redondez=0.3)
    salpicado(L, (560, 480), 300, C['r1'][1], n=22, tam=3.2)
    salpicado(L, (720, 300), 240, C['h1'], n=12, tam=2.8)
    return L


def ramita(C):
    """Separador: dos ramitas y una flor al centro."""
    L = Lienzo(900, 240, 31)
    H = (C['h1'], C['h2'], C['tallo'])
    O = (C['o1'], C['o2'], C['tallo'])
    for s in (1, -1):
        X = lambda x: 450 + s * x
        rama_fina(L, [(X(40), 126), (X(150), 104), (X(270), 118), (X(400), 96)], 66, 17, *O, n=11, dens=0.55)
        rama_eucalipto(L, [(X(30), 132), (X(110), 150), (X(200), 150)], 44, *H, n=6, dens=0.5)
        bayas(L, [(X(40), 120), (X(110), 92), (X(180), 66)], 8, *C['ba'], C['tallo'], n=5)
    rosa_jardin(L, (450, 122), 72, *C['r1'], dens=0.5)
    return L


def guia(C):
    """Guia vertical para el itinerario: se repite de arriba a abajo."""
    alto = 720
    L = Lienzo(200, alto + 200, 41)
    pts = [(100 + 11 * math.sin((y - 100) / alto * 4 * math.pi), y) for y in range(-60, alto + 261, 40)]
    L.trazo(pts, 4.2, C['tallo'], 0.75)
    r = np.random.default_rng(5)
    n = 14
    for i in range(-2, n + 2):
        k = i % n
        rr = np.random.default_rng(100 + k)
        y = 100 + (i + 0.5) * alto / n
        x = 100 + 11 * math.sin((y - 100) / alto * 4 * math.pi)
        lado = 1 if k % 2 else -1
        a = 90 - lado * (52 + rr.normal(0, 7))
        s = 62 + 16 * rr.random()
        q = (x + s * math.cos(math.radians(a)), y + s * math.sin(math.radians(a)))
        c = (C['h1'], C['h2']) if k % 3 else (C['o1'], C['o2'])
        L.rng = np.random.default_rng(300 + k)
        hoja(L, (x, y), q, s * 0.42, *c, 0.55, panza=0.45, redondez=0.25)
    im = L.rgba()
    return im.crop((0, 100, 200, 100 + alto))


def mancha(C):
    L = Lienzo(320, 320, 51)
    a = np.linspace(0, 2 * np.pi, 90, endpoint=False)
    R = 128 + 9 * np.sin(3 * a + 1) + 6 * np.sin(5 * a)
    p = np.stack([np.cos(a) * R, np.sin(a) * R * 0.94], 1) + 160
    L.lavada(p, C['mancha'][0], 0.75, color2=C['mancha'][1], mezcla=0.5, borde=0.6, ancho=2.6, escala=130, temblor=2.6, agua=0.7, flor=0.4)
    salpicado(L, (160, 160), 158, C['mancha'][0], n=9, tam=3.4, dens=0.8)
    return L


if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for p in (sys.argv[2:] or COLORES):
        C = color(p)
        ims = {'ramo-a': ramo_a(C).rgba(), 'ramo-b': ramo_b(C).rgba(), 'ramita': ramita(C).rgba(), 'guia': guia(C), 'mancha': mancha(C).rgba()}
        for n, im in ims.items():
            f = os.path.join(out, 'botanica-%s-%s.webp' % (n, p))
            if n.startswith('ramo'):
                im = im.resize((900, round(im.height * 900 / im.width)), Image.LANCZOS)
            im.save(f, quality=70, alpha_quality=70, method=6)
            print(f, im.size, os.path.getsize(f) // 1024, 'KB')
