"""Boda "Vuelo": pared de la cabina con ventanillas y persiana. Uso: python avion.py cabina|persiana [escala]"""
import sys
from base import *


def sup(a, w, h, n=4.2):
    """Rectangulo de esquinas redondas (superelipse)."""
    c, s = math.cos(a), math.sin(a); k = (abs(c) ** n + abs(s) ** n) ** (-1 / n); return w / 2 * c * k, h / 2 * s * k


def plastico(c='#e9e6e1', rug=.42, grano=.10):
    m, b = mat('plastico', Base_Color=col(c), Roughness=rug, Specular_IOR_Level=.45, Coat_Weight=.15, Coat_Roughness=.35); relieve_mat(m, b, escala=230, fuerza=grano, dist=.004, tipo='VORONOI'); return m


def ventana(cx, m, g, W=1.05, H=1.9):
    N = 160; f = [(1.0, 0, 0), (.985, 0, .008), (.97, 0, .0), (.8, .0, .0)]                       # del borde del panel hacia el marco
    A = [(.66, .92, .000), (.63, .885, .012), (.60, .85, .006), (.575, .82, -.016), (.53, .765, -.050), (.48, .70, -.084), (.445, .655, -.098), (.43, .635, -.096), (.42, .622, -.105), (.415, .615, -.15)]
    R = []
    for s, _, y in f:
        fila = []
        for i in range(N):
            a = 2 * math.pi * i / N; c, e = math.cos(a), math.sin(a); k = 1 / max(abs(c) / (W / 2), abs(e) / (H / 2)); fila.append((cx + c * k * s if s > .9 else cx + (c * k * .55 + sup(a, .74, 1.02)[0] * .45), -y * 1.0 if s > .9 else 0, e * k * s if s > .9 else e * k * .55 + sup(a, .74, 1.02)[1] * .45))
        R.append(fila)
    for w, h, y in A: R.append([(cx + sup(2 * math.pi * i / N, w, h)[0], -y, sup(2 * math.pi * i / N, w, h)[1]) for i in range(N)])
    rejilla(np.array(R), m, 'panel', False, True); 


def hace(p, esc=1.0):
    limpia(); png = os.path.join(TMP, 'av-%s.png' % p); A = lambda n: os.path.join(ARTE, 'viaje-' + n + '.webp'); from PIL import Image
    if p == 'cabina':
        m = plastico()
        for k in range(-2, 3): ventana(k * 1.05, m, None)
        mundo('#d6dcea', .68); area((-2.2, -3.2, 2.6), (0, 0, 0), 1.2, 125, '#fff0da'); area((2.6, -3, -1.2), (0, 0, 0), 2.4, 26, '#dfe8ff'); camara((0, -6, 0), (0, 0, 0), orto=2.08); W, H = 2000 * esc, 1250 * esc; rinde(png, W, H, 40); im = Image.open(png).convert('RGBA'); w, h = im.size; an = round(740 * esc)
        for n, c, q in (('v', ((w - an) // 2, 0, (w + an) // 2, h), 82), ('h', (0, 0, w, h), 76)): i = im.crop(c); i.save(A('cabina-' + n), quality=q, alpha_quality=80, method=6); print(n, i.size, os.path.getsize(A('cabina-' + n)) // 1024, 'KB')
    else:
        m = plastico('#f0eeea', .5, .05); P = []; N = 120
        for k in range(N):
            z = .32 - .64 * k / (N - 1); y = -.0055 * abs(math.sin(z * math.pi / .0533)) ** .7; P.append([(x, y, z) for x in np.linspace(-.22, .22, 24)])
        rejilla(np.array(P), m, 'persiana'); R = []
        for w, h, y in ((.17, .05, 0), (.165, .046, .012), (.15, .036, .016), (.14, .028, .006)): R.append([(sup(2 * math.pi * i / 80, w, h, 3)[0], -y - .004, -.262 + sup(2 * math.pi * i / 80, w, h, 3)[1]) for i in range(80)])
        R.append([(0, -.008, -.262)] * 80); rejilla(np.array(R), m, 'jaladera', False, True)
        mundo('#d6dcea', .72); area((-2.2, -3.2, 2.9), (0, 0, 0), 1.0, 110, '#fff0da'); camara((0, -6, 0), (0, 0, 0), orto=.64); rinde(png, 500 * esc, 740 * esc, 40); webp(png, A('persiana'), w=440, q=82)


if __name__ == '__main__': hace(sys.argv[1], float(sys.argv[2]) if len(sys.argv) > 2 else 1.0)
