"""Boda "Bordado": animales y flores de trazo propio, con cada puntada como un hilo de verdad, y el bastidor de madera.
Uso: python tenango.py <pieza> [paleta...]   piezas: aves venados tira flor aro"""
import random
import sys
from base import *

PAL = {
    'color': dict(r='#c2203f', n='#e2702a', a='#e8a92c', v='#2f7a45', w='#8fb23a', z='#1f5fa8', c='#2aa0b5', m='#7a3c92', s='#e0558c', k='#2b2530', b='#f7efe0'),
    'azul': dict(r='#163a78', n='#3b6fb5', a='#7fa8d8', v='#1d4d8f', w='#5c8fca', z='#12305f', c='#4a82c2', m='#244f94', s='#6f9cd2', k='#0f2447', b='#e9f0f8'),
    'rojo': dict(r='#a3122c', n='#c8324a', a='#dd6a78', v='#8c0f26', w='#c02340', z='#7a0d20', c='#d04a5e', m='#951530', s='#d9566a', k='#5f0817', b='#fbeeee'),
}
T = []          # puntadas: (color, puntos)
RN = random.Random(7)


def spl(P, n=10):
    """Contorno suave que pasa por los puntos."""
    P = np.array(P, float); N = len(P); o = []
    for i in range(N):
        a, b, c, d = P[i - 1], P[i], P[(i + 1) % N], P[(i + 2) % N]
        for t in np.linspace(0, 1, n, endpoint=False):
            o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(o)


def curva(P, n=14):
    P = np.array(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); o = []
    for i in range(1, len(Q) - 2):
        a, b, c, d = Q[i - 1:i + 3]
        for t in np.linspace(0, 1, n, endpoint=i == len(Q) - 3):
            o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(o)


def trazo(P, w0, w1):
    """Rama, pata o asta: linea con ancho que cambia."""
    c = curva(P); d = np.gradient(c, axis=0); d /= np.linalg.norm(d, axis=1)[:, None] + 1e-9; n = np.stack([-d[:, 1], d[:, 0]], 1); w = np.linspace(w0, w1, len(c))[:, None] / 2
    return np.vstack([c + n * w, (c - n * w)[::-1]])


def hoja(x, y, a, l, w, gota=False):
    a = math.radians(a); t = np.linspace(0, 1, 16); p = np.sin(np.pi * t ** (.62 if not gota else 1.5)) ** (.85 if not gota else .75) * w / 2
    u = np.concatenate([t * l, t[::-1] * l]); v = np.concatenate([p, -p[::-1]])
    return np.stack([x + u * math.cos(a) - v * math.sin(a), y + u * math.sin(a) + v * math.cos(a)], 1)


def elip(x, y, rx, ry=None, a=0):
    t = np.linspace(0, 2 * np.pi, 40, endpoint=False); a = math.radians(a); u, v = rx * np.cos(t), (ry or rx) * np.sin(t)
    return np.stack([x + u * math.cos(a) - v * math.sin(a), y + u * math.sin(a) + v * math.cos(a)], 1)


def borda(P, cols, ang, z=0, paso=.074, largo=1.15, banda=None, alto=.07):
    """Relleno de puntadas dentro de un contorno. cols: un color o varios en bandas de ancho "banda"."""
    a = math.radians(ang); R = np.array([[math.cos(a), math.sin(a)], [-math.sin(a), math.cos(a)]]); Q = P @ R.T; cols = cols if isinstance(cols, (list, tuple)) else [cols]
    y = Q[:, 1].min() + paso * .5; i = 0
    while y < Q[:, 1].max():
        xs = []
        for (x0, y0), (x1, y1) in zip(Q, np.roll(Q, -1, 0)):
            if (y0 <= y) != (y1 <= y): xs.append(x0 + (y - y0) / (y1 - y0) * (x1 - x0))
        xs.sort()
        for s, e in zip(xs[::2], xs[1::2]):
            L = e - s
            if L < .05: continue
            k = max(1, round(L / largo)); cor = [0] + [(j + (.32 if i % 2 else -.06) + RN.uniform(-.12, .12)) / k for j in range(1, k)] + [1]
            for f, g in zip(cor[:-1], cor[1:]):
                x0, x1 = s + L * f - .02, s + L * g + .02; h = alto * min(1, .45 + (x1 - x0)) * RN.uniform(.85, 1.15); dy = RN.uniform(-.012, .012); pts = []
                for t in np.linspace(0, 1, 7):
                    q = np.array([x0 + (x1 - x0) * t, y + dy]) @ R; pts.append((q[0], q[1], z * .075 + .012 + h * math.sin(math.pi * min(1, max(0, t))) ** .6))
                c = cols[0] if len(cols) == 1 else cols[int((i * paso) // banda) % len(cols)]
                T.append((c, pts))
        y += paso * RN.uniform(.94, 1.06); i += 1


def flor(x, y, r, n, c1, c2, c3, giro=0, doble=True, z=1):
    for k in range(n):
        a = giro + 360 * k / n; borda(hoja(x, y, a, r, r * 2.5 / n * 1.18, True), c1, a + 90 - 18, z)
    if doble:
        for k in range(n):
            a = giro + 360 * k / n; borda(hoja(x + .1 * r * math.cos(math.radians(a)), y + .1 * r * math.sin(math.radians(a)), a, r * .6, r * .95 / n, True), c2, a + 90, z + 1)
    borda(elip(x, y, r * .25), c3, 30, z + 2)


def tallo(P, w=.13, c='v'):
    C = curva(P); d = trazo(P, w, w * .8); borda(d, c, math.degrees(math.atan2(*(C[-1] - C[0])[::-1])) + 62, 0, .07)


def ave(x, y, e=1, s=1, c=('r', 'n', 'a', 'z', 'c', 'm', 's')):
    f = lambda P: np.asarray(P, float) * [e * s, e] + [x, y]; g = lambda a: 180 - a if s < 0 else a
    for a, l, q in ((148, 3.3, c[3]), (166, 3.9, c[1]), (184, 3.6, c[6]), (202, 3.1, c[4])): borda(f(hoja(-1.7, .1, a, l, .8)), q, g(a + 68), 0)
    for lx in (.25, .85):
        borda(f(trazo([(lx, -.6), (lx + .08, -1.3), (lx, -1.95)], .15, .11)), c[2], g(20), 0)
        for a in (-35, 5, 195): borda(f(hoja(lx, -1.9, a - 5, .5, .14)), c[2], g(a + 90), 0)
    borda(f(spl([(-2.0, .1), (-1.0, .85), (.2, 1.05), (1.0, 1.5), (1.5, 2.25), (2.1, 2.34), (2.5, 1.95), (2.35, 1.45), (2.1, .75), (1.6, -.1), (.6, -.8), (-.6, -.75), (-1.5, -.35)])), c[0], g(72), 1)
    borda(f(spl([(1.02, 1.44), (1.25, 1.05), (1.8, .78), (2.16, .95), (2.1, .6), (1.7, .42), (1.1, .68), (.72, 1.2)])), c[2], g(60), 2)
    borda(f([(2.44, 2.1), (3.2, 1.78), (2.4, 1.58)]), c[1], g(80), 1)
    borda(f(elip(2.02, 1.93, .2)), 'b', 0, 2); borda(f(elip(2.04, 1.93, .1)), 'k', 40, 4)
    for a, q in ((72, c[3]), (96, c[6]), (120, c[1])): borda(f(hoja(1.75, 2.2, a, .95, .3, True)), q, g(a + 90), 0)
    borda(f(hoja(1.15, .55, 192, 3.0, 1.35, True)), c[3], g(118), 2); borda(f(hoja(.95, .5, 192, 2.2, .85, True)), c[2], g(118), 3); borda(f(hoja(.7, .46, 192, 1.35, .42, True)), c[0], g(118), 4)


def venado(x, y, e=1, s=1, c=('n', 'a', 'r', 'v', 'z', 'm')):
    f = lambda P: np.asarray(P, float) * [e * s, e] + [x, y]; g = lambda a: 180 - a if s < 0 else a
    for P in ([(-1.9, .1), (-2.05, -1.1), (-1.8, -1.7), (-1.95, -2.75)], [(-1.2, 0), (-1.25, -1.1), (-1.05, -1.7), (-1.15, -2.75)], [(1.35, 0), (1.3, -1.3), (1.38, -2.75)], [(2.0, .2), (2.12, -1.2), (2.05, -2.75)]):
        borda(f(trazo(P, .55, .2)), c[0], g(12), 0); q = P[-1]; borda(f(elip(q[0] + .03, q[1] + .02, .17, .14)), 'k', 0, 1)
    borda(f(hoja(-2.3, .5, 140, 1.0, .42, True)), c[2], g(50), 1)
    for P in ([(2.25, 3.2), (1.9, 4.0), (1.25, 4.6), (1.0, 5.3)], [(1.95, 3.9), (2.3, 4.5), (2.15, 5.15)], [(1.5, 4.35), (.8, 4.45), (.35, 4.85)], [(2.5, 3.25), (2.95, 4.0), (3.6, 4.35), (3.95, 5.0)], [(2.9, 3.9), (2.72, 4.55), (3.0, 5.2)]):
        borda(f(trazo(P, .2, .1)), c[5], g(35), 0)
    borda(f(spl([(-2.45, .25), (-1.6, .98), (0, .9), (1.15, 1.05), (1.8, 1.9), (2.0, 2.85), (2.45, 3.3), (3.0, 3.12), (3.72, 2.76), (3.66, 2.42), (3.0, 2.3), (2.78, 1.7), (2.55, .6), (1.9, -.25), (.4, -.4), (-1.4, -.36), (-2.35, -.25)])), [c[0], c[0], c[0], c[1]], g(78), 1, banda=.3)
    borda(f(hoja(2.15, 3.05, 152, .95, .42, True)), c[2], g(60), 2); borda(f(elip(2.72, 2.86, .15)), 'b', 0, 2); borda(f(elip(2.74, 2.86, .08)), 'k', 30, 4); borda(f(elip(3.62, 2.6, .13)), 'k', 60, 3)
    flor(f([(-.1, .3)])[0][0], f([(-.1, .3)])[0][1], .62 * e, 6, c[2], c[1], c[4], 12, True, 3)
    for px, py in ((-1.5, .35), (1.3, .35)): borda(f(elip(px, py, .2)), c[3], 20, 3)


def conejo(x, y, e=1, s=1, c=('s', 'm', 'a')):
    f = lambda P: np.asarray(P, float) * [e * s, e] + [x, y]; g = lambda a: 180 - a if s < 0 else a
    borda(f(elip(-1.35, .05, .3)), 'b', 20, 1)
    for a, q in ((98, c[0]), (118, c[1])): borda(f(hoja(.95, 1.1, a, 1.5, .46)), q, g(a + 75), 0)
    borda(f(spl([(-1.3, -.2), (-1.0, .65), (0, .85), (.6, .8), (.85, 1.25), (1.35, 1.3), (1.62, .95), (1.4, .55), (1.0, .35), (.95, -.3), (1.25, -.62), (.3, -.62), (-.9, -.62)])), c[0], g(66), 1)
    borda(f(elip(-.5, -.05, .5, .42)), c[1], g(110), 2); borda(f(elip(-.5, -.05, .24, .2)), c[2], g(20), 3); borda(f(elip(1.2, .98, .09)), 'k', 30, 4)


def planta(x, y, h, esp=1.0, cs=('r', 'n', 'a')):
    """Mata con flores a los dos lados (simetrica)."""
    tallo([(x, y), (x, y + h * .5), (x, y + h)], .17)
    for s in (-1, 1):
        for k, (fy, lx, ly) in enumerate(((.16, 1.5, .5), (.42, 1.75, .75), (.68, 1.25, .8))):
            a = y + h * fy; tallo([(x, a), (x + s * lx * .55 * esp, a + ly * .3), (x + s * lx * esp, a + ly)], .11)
            for t, d in ((.45, 1), (.7, -1)): borda(hoja(x + s * lx * t * esp, a + ly * t * .75, (90 - s * 90) + s * d * 52, .8, .32), 'w' if k % 2 else 'v', 90 - s * 25, 0)
            flor(x + s * lx * esp, a + ly, .62 - .07 * k, 6, cs[k % 3], cs[(k + 1) % 3], 'z' if k % 2 else 'm', 30 * k)
        borda(hoja(x, y + .1, 90 - s * 58, 1.3, .44), 'v', 90 + s * 20, 0)


def dibuja(p):
    if p == 'aves':
        planta(0, -4.2, 6.6, 1.15, ('s', 'r', 'n')); flor(0, 3.0, 1.35, 8, 'r', 'a', 'z', 22)
        for s in (-1, 1):
            ave(s * 5.0, .4, .98, -s, ('z', 'n', 'a', 'r', 'w', 'm', 's') if s > 0 else ('z', 'n', 'a', 'r', 'w', 'm', 's'))
            tallo([(s * 2.2, -4.4), (s * 4.6, -3.5), (s * 7.4, -3.9), (s * 9.3, -2.6)], .14)
            for t, a in ((3.2, 60), (4.3, -50), (5.5, 70), (6.7, -60), (7.9, 65)): borda(hoja(s * t, -3.85 + .08 * abs(t - 5), 90 - s * (90 - a), 1.0, .38), 'v' if int(t) % 2 else 'w', 90 - s * 30, 0)
            flor(s * 9.1, -2.3, .8, 7, 's', 'a', 'm', 10); flor(s * 7.6, 3.3, .72, 7, 'n', 'a', 'r'); borda(hoja(s * 8.2, 2.9, 90 - s * 125, 1.0, .36), 'w', 60, 0); borda(hoja(s * 7.9, 3.9, 90 - s * 40, .9, .34), 'v', 120, 0); borda(elip(s * 9.3, 3.7, .17), 's', 0, 0)
            flor(s * 2.9, 4.1, .5, 6, 'm', 's', 'a', 15); borda(hoja(s * 2.5, 3.5, 90 + s * 120, .8, .3), 'w', 80, 0); borda(elip(s * 4.6, 4.1, .17), 'a', 0, 0); borda(elip(s * 6.4, 4.4, .15), 'r', 30, 0)
    elif p == 'venados':
        planta(0, -4.6, 6.2, 1.1, ('m', 's', 'r')); flor(0, 2.3, 1.2, 8, 'n', 'a', 'm', 0)
        for s in (-1, 1):
            venado(s * 5.6, -1.2, 1.0, -s, ('n', 'a', 'r', 'v', 'z', 'm'))
            conejo(s * 8.6, -3.9, .72, -s); flor(s * 9.0, 1.2, .72, 7, 'r', 's', 'a', 8); tallo([(s * 9.3, -2.6), (s * 9.5, -.8), (s * 9.0, .8)], .11); borda(hoja(s * 9.45, -1.2, 90 + s * 42, .95, .34), 'w', 70, 0); borda(hoja(s * 9.42, -.5, 90 - s * 40, .8, .3), 'v', 110, 0)
            flor(s * 5.5, -4.5, .5, 6, 'z', 'c', 'a'); borda(hoja(s * 5.1, -4.5, 90 + s * 75, .9, .32), 'v', 90, 0); borda(hoja(s * 5.9, -4.5, 90 - s * 75, .9, .32), 'w', 90, 0); borda(elip(s * 2.0, 3.6, .16), 'r', 0, 0); borda(elip(s * 7.3, 3.4, .17), 'a', 0, 0)
    elif p == 'tira':                                                             # se repite cada 14
        W = 14
        for d in (-W, 0, W):
            tallo([(d - 7, 0)] + [(d - 7 + k * 1.75, .42 * (-1) ** k) for k in range(1, 8)] + [(d + 7, 0)], .12)
            for k in range(8):
                x = d - 6.1 + k * 1.75; u = (-1) ** k; borda(hoja(x, .25 * u, 90 * u + 28, .95, .34), 'v' if k % 2 else 'w', 20, 0); borda(hoja(x + .1, -.2 * u, -90 * u + 28, .85, .3), 'w' if k % 2 else 'v', 40, 0)
            for x, c in ((-5.2, 'r'), (-1.7, 'z'), (1.8, 'n'), (5.3, 'm')): flor(d + x, 0, .82, 7, c, 'a' if c != 'n' else 's', 'b', 12)
    elif p.startswith('flor'):
        c = {'flor1': ('r', 'a', 'z'), 'flor2': ('z', 'c', 'a'), 'flor3': ('n', 'a', 'm')}[p]; flor(0, 0, 1.0, 8, *c, 11)
        for a in (40, 160, 280): borda(hoja(.5 * math.cos(math.radians(a)), .5 * math.sin(math.radians(a)), a, .95, .4), 'v', a + 60, 0)


def aro():
    """Bastidor: dos aros de madera y el tornillo de laton."""
    m, b = mat('haya', Roughness=.42, Coat_Weight=.25, Coat_Roughness=.3); ruido_mat(m, b, escala=1.3, c1='#a8743c', c2='#dcae74', det=8, dist=1.2, estira=(1, 1, 6)); relieve_mat(m, b, escala=3, fuerza=.18, dist=.03, estira=(1, 1, 12))
    for R, g, h, z in ((4.55, .17, .62, 0), (4.86, .24, .74, 0)):
        P = np.zeros((180, 16, 3))
        for i in range(180):
            a = 2 * math.pi * i / 180
            for j in range(16):
                t = 2 * math.pi * j / 16; r = R + g / 2 * math.copysign(abs(math.cos(t)) ** .5, math.cos(t)); P[i, j] = (r * math.cos(a), r * math.sin(a), h / 2 * math.copysign(abs(math.sin(t)) ** .5, math.sin(t)) + .3)
        rejilla(P, m, 'aro', True, True)
    l = metal('laton', '#c9a24e', .28)
    for s in (-1, 1): caja((s * .3, 5.16, .36), (.2, .52, .5), l, .05)
    cilindro((0, 5.22, .4), .085, 1.5, l, 24, (0, math.radians(90), 0)); cilindro((.86, 5.22, .4), .25, .2, l, 20, (0, math.radians(90), 0), .04); cilindro((-.66, 5.22, .4), .17, .14, l, 6, (0, math.radians(90), 0), .02)


TAM = {'aves': (20, 11.2, 1000), 'venados': (20, 11.6, 1000), 'tira': (14, 2.5, 760), 'flor1': (2.7, 2.7, 150), 'flor2': (2.7, 2.7, 150), 'flor3': (2.7, 2.7, 150), 'aro': (11, 11.6, 820)}

if __name__ == '__main__':
    p = sys.argv[1]; w, h, px = TAM[p]; T.clear(); RN.seed(7)
    if p != 'aro': dibuja(p)
    for n in (sys.argv[2:] or (['color', 'azul', 'rojo'] if p != 'aro' else [''])):
        limpia(); mundo('#e8ecf2', .62); area((-6, 8, 9), tam=3.0, energia=1150, color='#fff6e8'); area((8, -4, 8), tam=6, energia=160)
        if p == 'aro': aro()
        else:
            g = {}
            for c, pts in T: g.setdefault((c, RN.randrange(3)), []).append(pts)
            for (c, k), l in g.items():
                q = np.clip(np.array(col(PAL[n][c])[:3]) * (.86, 1.0, 1.16)[k], 0, 1); m, _ = mat('hilo', Base_Color=(*q, 1), Roughness=.52, Sheen_Weight=.35, Sheen_Roughness=.4, Specular_IOR_Level=.35); hilos(l, .047, m, 1)
        sombra(); camara((0, (.15 if p == 'aro' else 0) - .01, 20), (0, .15 if p == 'aro' else 0, 0), orto=max(w, h)); png = os.path.join(TMP, 'tn-%s-%s.png' % (p, n)); rinde(png, px, round(px * h / w), 40); webp(png, os.path.join(ARTE, 'tenango-%s%s.webp' % (p, '-' + n if n else '')), q=80, qa=70 if p != 'aro' else 100, fin=.07 if p == 'aro' else 0)
