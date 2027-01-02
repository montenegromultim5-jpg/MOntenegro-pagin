# Arte de "Noche de estrellas" (XV): luna, astrolabio de laton y cielos.  Uso: estrellas.py <luna|aro|fondo> <color> [escala]
import sys
import numpy as np
q, color = sys.argv[1], sys.argv[2]; esc = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0

if q in ('luna', 'fondo'):
    from PIL import Image; from scipy import ndimage as ndi
    import os
    ARTE = os.environ.get('R3D_ARTE') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../src/arte'); h2 = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float) / 255
    def nube(s, n, oct_=6, base=2.0):        # ruido suave de varias escalas, de 0 a 1
        r = np.random.default_rng(s); a = np.zeros((n, n))
        for k in range(oct_): m = int(base * 2 ** k) + 2; g = r.random((m, m)); a += ndi.zoom(g, n / m, order=3, mode='wrap')[:n, :n] * .55 ** k
        a -= a.min(); return a / a.max()

if q == 'luna':        # luna llena con sus mares en su lugar, crateres y rayos (todo calculado)
    N = int(1000 * esc); R = N * .485; yy, xx = np.mgrid[0:N, 0:N]; x = (xx - N / 2 + .5) / R; y = -(yy - N / 2 + .5) / R; r2 = x * x + y * y; d = r2 < 1; z = np.sqrt(np.clip(1 - r2, 0, 1)); P = np.stack([x, y, z], 2); rng = np.random.default_rng(12)
    v = lambda lo, la: np.array([np.cos(np.radians(la)) * np.sin(np.radians(lo)), np.sin(np.radians(la)), np.cos(np.radians(la)) * np.cos(np.radians(lo))])
    n1, n2 = nube(3, N), nube(8, N, 7, 5); al = np.full((N, N), .86) + .10 * (n2 - .5)
    mares = [(-16, 33, 19), (17, 28, 12), (31, 8, 14), (23, 15, 9), (59, 17, 8.5), (51, -7, 11), (35, -15, 6.5), (-39, -24, 8), (-17, -20, 11), (-56, 18, 19), (-50, 2, 15), (-60, 34, 13), (-23, -9, 8), (4, 13, 5), (-33, 48, 9), (-8, 57, 7), (14, 57, 7), (32, 56, 6), (-34, 12, 12), (43, 2, 9)]; M = np.zeros((N, N))
    for lo, la, g in mares: a = np.degrees(np.arccos(np.clip(P @ v(lo, la), -1, 1))); a += (n1 - .5) * 11 + (n2 - .5) * 8; M = np.maximum(M, 1 / (1 + np.exp((a - g) / 1.05)))
    al -= M * (.335 + .10 * (n2 - .5)); H = np.zeros((N, N))
    def crater(c, g, h):       # fondo hundido y orilla levantada
        cx, cy = c[0], c[1]; w = np.radians(g) * 1.9; i0, i1 = int(max(0, (1 - (cy + w)) * R + N / 2 - R)), int(min(N, (1 - (cy - w)) * R + N / 2 - R)); j0, j1 = int(max(0, (cx - w) * R + N / 2)), int(min(N, (cx + w) * R + N / 2))
        if i1 - i0 < 2 or j1 - j0 < 2: return
        t = np.degrees(np.arccos(np.clip(P[i0:i1, j0:j1] @ c, -1, 1))) / g; H[i0:i1, j0:j1] += h * np.radians(g) * (np.where(t < 1, (t ** 4 - 1) * .55, 0) + .42 * np.exp(-((t - 1.02) / .16) ** 2) + .12 * np.exp(-((t - 1.2) / .3) ** 2))
    for k in range(2100):
        s = rng.normal(size=3); s[2] = abs(s[2]); s /= np.linalg.norm(s); g = min(3.6, .42 * (rng.random() + 1e-3) ** -.46)
        i, j = int(N / 2 - s[1] * R), int(N / 2 + s[0] * R); m = M[min(N - 1, max(0, i)), min(N - 1, max(0, j))]
        if m > .4 and (g > 1.5 or rng.random() < .72): continue
        crater(s, g, rng.uniform(.5, 1.0))
    for lo, la, g, l, f in ((-11, -43, 2.6, 62, .30), (-20, 10, 2.7, 17, .26), (-38, 8, 1.3, 11, .22), (-47.5, 23.7, 1.5, 9, .36), (61, 16, .9, 12, .2), (39, -2, 1.0, 9, .16), (-63, 5, .8, 8, .16)):   # crateres con rayos
        c = v(lo, la); crater(c, g, 1.1); u = np.cross(c, [0, 1, 0]); u /= np.linalg.norm(u); w = np.cross(c, u); a = np.degrees(np.arccos(np.clip(P @ c, -1, 1))); th = np.arctan2(P @ w, P @ u); ra = np.random.default_rng(int(g * 100)).random(90); ra = np.interp((th + np.pi) / (2 * np.pi) * 90, np.arange(91), np.r_[ra, ra[0]]) ** 2.6; al += f * (np.exp(-(a / (g * 1.6)) ** 2) + ra * np.exp(-a / (l * .42)) * (.5 + .7 * n2) * np.clip((l * 1.6 - a) / l, 0, 1))
    H += (n2 - .5) * .010 * (1 - .7 * M) + ndi.gaussian_filter(np.random.default_rng(4).normal(size=(N, N)), 1.1) * .0012; gx, gy = ndi.sobel(H, 1) / 8 * R, -ndi.sobel(H, 0) / 8 * R; n = P.copy(); k = .30; n[..., 0] -= gx * k; n[..., 1] -= gy * k; n /= np.linalg.norm(n, axis=2)[..., None] + 1e-9
    L = np.array([-.52, .46, .72]); L /= np.linalg.norm(L); lu = np.clip(n @ L, 0, 1) / np.clip(P @ L, .42, 1); sh = .46 + .54 * np.clip(np.where(P @ L > .42, lu, lu + (.42 - P @ L) * 1.6), .1, 1.5) ** 1.1; lim = .80 + .20 * z ** .5; im = np.clip(al * sh * lim, 0, 1.15)[..., None] * np.array([1.0, .975, .925]); im = np.clip(im, 0, 1) ** .96; a = np.clip((1 - np.sqrt(r2)) * R + .5, 0, 1)
    o = Image.fromarray((np.dstack([im, a]) * 255).astype('uint8'), 'RGBA').resize((int(640 * min(1, esc)) if esc < 1 else 640,) * 2, Image.LANCZOS); f = '%s/estrellas-luna.webp' % ARTE; o.save(f, quality=80, alpha_quality=90, method=6); print('estrellas-luna', o.size, os.path.getsize(f) // 1024, 'KB')

if q == 'fondo':       # cielo profundo: nebulosa y polvo de estrellas (aurora: cortinas de luz)
    W, Hh = 1100, 1600; C = {'medianoche': ('#050818', '#101c4a', '#3c4f9c', '#c79a5c'), 'violeta': ('#0d0620', '#2c1357', '#7a3c9e', '#f09ac4'), 'aurora': ('#031018', '#062c38', '#0f6a68', '#6df2b8'), 'marfil': ('#0b1230', '#1a2654', '#3d5190', '#e2c489')}[color]; c0, c1, c2, c3 = map(h2, C); n = 1600; w1, w2 = nube(21, n, 5, 2), nube(22, n, 5, 2); yy, xx = np.mgrid[0:n, 0:n].astype(float)
    tuerce = lambda s, o, b, f: ndi.map_coordinates(nube(s, n, o, b), [yy + (w1 - .5) * f, xx + (w2 - .5) * f], order=1, mode='mirror'); a, b, c = tuerce(31, 7, 2, 620), tuerce(32, 7, 3, 520), tuerce(33, 6, 2, 420); sm = lambda v, p, q_: np.clip((v - p) / (q_ - p), 0, 1) ** 1.3; ys = yy / n; xs = xx / n
    im = c0 + (c1 - c0) * (sm(a, .25, .85))[..., None]; di = np.exp(-((xs - .36 + (ys - .5) * .42) / .36) ** 2); im = im + (c2 * 1.05) * (sm(b, .42, .95) * di)[..., None] + c3 * .50 * (sm(c, .55, .98) * sm(b, .45, .9) * di)[..., None]; im *= (1 - .55 * (sm(c, .5, .9) * (1 - sm(b, .5, .9)) * di))[..., None]
    if color == 'aurora':
        for s, y0, amp, al, fu in ((5, .40, .10, .30, .62), (6, .30, .08, .24, .44), (7, .52, .09, .22, .34)):
            r = np.random.default_rng(s); t = np.linspace(0, 1, n); cu = y0 + amp * np.sin(t * 5.2 + s) + .04 * np.sin(t * 13 + s * 2); ra = ndi.gaussian_filter1d(r.normal(size=n), 5); ra = (ra - ra.min()) / np.ptp(ra); br = ndi.gaussian_filter1d(r.normal(size=n), 70); br = (br - br.min()) / np.ptp(br); u = (cu[None, :] - ys) / al; f = np.where(u > 0, np.exp(-u * 2.6), np.exp(-(u * 9) ** 2)) * (.45 + .75 * ra[None, :]) * (.25 + br[None, :]); im = im + f[..., None] * (c3 * np.exp(-np.clip(u, 0, 9) * 1.1)[..., None] + h2('#7a5cff') * .55 * (1 - np.exp(-np.clip(u, 0, 9) * 1.1))[..., None]) * fu
    rs = np.random.default_rng(2); im = im[:Hh, :W] if Hh <= n else im; es = np.zeros((Hh, W)); k = rs.random((Hh, W)); p = .0022 + .0050 * (sm(b, .4, .9) * di)[:Hh, :W]; es[k < p] = rs.random((k < p).sum()) ** 3.2; es = ndi.gaussian_filter(es, .62) * 2.6; im = im + es[..., None] * np.array([1, .97, .93]) + rs.normal(size=(Hh, W, 1)) * .004
    f = '%s/estrellas-fondo-%s.webp' % (ARTE, color); Image.fromarray((np.clip(im, 0, 1) * 255).astype('uint8')).save(f, quality=62, method=6); print(os.path.basename(f), os.path.getsize(f) // 1024, 'KB')

if q == 'aro':         # astrolabio: aro grabado con fases de luna, estrellas y su corona para colgarlo
    from formas import *
    from shapely.geometry import Point, box, Polygon
    from shapely import affinity as af
    from shapely.ops import unary_union
    sc = limpia(); O = {'oro': ('#e0ab52', .27), 'plata': ('#dfe3ee', .25)}[color]; m = metal('aro', O[0], O[1]); ob = metal('obscuro', '#6d4a1c' if color == 'oro' else '#596078', .5); C = lambda r: Point(0, 0).buffer(r, 180); pol = lambda r, a: (r * math.cos(a), r * math.sin(a))
    papel(C(4.52).difference(C(3.50)), 0, ob, .16, .03); papel(C(4.62).difference(C(4.36)), .10, m, .18, .05); papel(C(3.66).difference(C(3.46)), .10, m, .20, .05); papel(C(4.20).difference(C(4.14)), .12, m, .07, .015)
    for k in range(180): a = k * math.pi / 90; l = .15 if k % 15 == 0 else (.11 if k % 5 == 0 else .06); g = .028 if k % 5 == 0 else .016; papel(af.rotate(box(4.345 - l, -g, 4.345, g), math.degrees(a), origin=(0, 0)), .13, m, .05, .008)
    es = lambda n, r, s: Polygon([pol(r if i % 2 == 0 else r * s, math.pi / 2 + i * math.pi / n) for i in range(2 * n)])
    for k in range(24):
        a = math.pi / 2 + k * math.pi / 12; x, y = pol(3.90, a)
        if k % 3 == 0:                                # fases: de nueva a llena y de regreso
            f = (k // 3) / 8; papel(Point(x, y).buffer(.20, 40).difference(Point(x, y).buffer(.172, 40)), .13, m, .07, .012); t = np.linspace(-math.pi / 2, math.pi / 2, 30); k_ = math.cos(2 * math.pi * f); lado = 1 if f <= .5 else -1; p = [(x + lado * .165 * math.cos(u), y + .165 * math.sin(u)) for u in t] + [(x + lado * .165 * k_ * math.cos(u), y + .165 * math.sin(u)) for u in t[::-1]]
            if f > 0: papel(Polygon(p).buffer(.001), .13, m, .08, .02)
        else: papel(af.translate(es(8 if k % 3 == 1 else 4, .15 if k % 3 == 1 else .11, .42 if k % 3 == 1 else .3), x, y), .13, m, .08, .02)
    for a in np.linspace(0, 2 * math.pi, 96, endpoint=False): esfera((*pol(3.56, a), .33), .040, m, 12)
    for p_, n_ in guia(.0, 4.62, 2.75, 2.5, .92, 1, 1, (.3,), .55) + guia(.0, 4.62, .39, 2.5, .92, -1, 1, (.3,), .55): k = len(p_); tubo(np.c_[p_, np.full(k, .16)], .085 * (.75 + .25 * n_), m, radios=adelgaza(k, 1.1, .6)); esfera((p_[-1, 0], p_[-1, 1], .18), .12, m, 20)
    papel(af.translate(es(8, .52, .46), 0, 5.20), .12, m, .16, .05); esfera((0, 5.20, .30), .17, m, 32); tubo([(.33 * math.cos(a), 6.02 + .33 * math.sin(a), .16) for a in np.linspace(0, 2 * math.pi, 60, endpoint=False)], .065, m, True)
    estudio(.62, fondo='#8d93a6', f_fondo=.45); area((-4, 7, 7), (0, 0, 0), 3, 320, tamy=6); camara((0, .86, 30), (0, .86, 0), orto=11.3); rinde('%s/es-aro-%s.png' % (TMP, color), 1000 * esc, 1200 * esc, 72); webp('%s/es-aro-%s.png' % (TMP, color), '%s/estrellas-aro-%s.webp' % (ARTE, color), 800 if esc == 1 else None, None, 80, 88)
