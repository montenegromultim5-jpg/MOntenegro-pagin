# Arte de "Paloma de yeso" (bautizo y comunion): relieves blancos con sombra suelta, sirven sobre cualquier color de pared.
# Uso: yeso.py <paloma|rama|nicho|pila|muro|sombra> x [escala]
import sys, math, os
import numpy as np

q = sys.argv[1]; esc = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
AR = os.environ.get('R3D_ARTE') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../src/arte')

if q == 'muro':           # yeso alisado con llana, en gris muy claro (la pagina lo multiplica por el color); la loseta se repite
    from PIL import Image
    rng = np.random.default_rng(5); n = 480; f = np.fft.fftfreq(n) * n; X, Y = np.meshgrid(f, f)
    def ruido(k0, pot, ex=1., ey=1.): k = np.hypot(X * ex, Y * ey); g = np.fft.fft2(rng.standard_normal((n, n))) * np.where(k < 1, 0, np.minimum(1, k / k0) / np.maximum(k / k0, 1) ** pot); r = np.fft.ifft2(g).real; return r / r.std()
    h = ruido(3, 2.3) * 1.2 + ruido(7, 2.5, 1.5, .7) * .5; gx = np.roll(h, -1, 1) - np.roll(h, 1, 1); gy = np.roll(h, -1, 0) - np.roll(h, 1, 0); g = gx * .6 + gy * .8; fino = ruido(70, 1.1)
    E = .968 + .0115 * np.tanh(g / g.std() / 1.6) * 1.6 + .0035 * fino + .004 * ruido(3, 2)
    Image.fromarray((np.clip(E, .88, 1) * 255).round().astype('uint8'), 'L').convert('RGB').save(AR + '/yeso-muro.webp', quality=62, method=6); print('yeso-muro', os.path.getsize(AR + '/yeso-muro.webp') // 1024, 'KB'); sys.exit()

if q == 'sombra':         # sombra de ramas de olivo que cae sobre la pared
    from PIL import Image, ImageDraw, ImageFilter
    rng = np.random.default_rng(9); W, H = 1400, 1800; im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im)
    def hoja_(x, y, a, l, w, v):
        t = np.linspace(0, 1, 18); b = w * np.sin(np.pi * t ** .85); p = [(x + math.cos(a) * l * s - math.sin(a) * k, y + math.sin(a) * l * s + math.cos(a) * k) for s, k in list(zip(t, b)) + list(zip(t[::-1], -b[::-1]))]; d.polygon(p, fill=v)
    def rama_(x, y, a, L, v, n):
        for i in range(n):
            s = i / n; a += rng.normal(0, .05) + .014; x += math.cos(a) * L / n; y += math.sin(a) * L / n; d.line([(x - math.cos(a) * L / n, y - math.sin(a) * L / n), (x, y)], fill=v, width=max(3, round(13 * (1 - s))))
            for l in (-1, 1): hoja_(x, y, a + l * rng.uniform(.5, .85), rng.uniform(150, 210) * (1 - .35 * s), rng.uniform(17, 25), v)
            if i in (n // 3, 2 * n // 3): rama_(x, y, a + rng.choice([-1, 1]) * .62, L * .42, v, n // 2) if L > 500 else None
    for x, y, a, L, v, n in ((1500, -60, 2.42, 1330, 235, 15), (1500, 640, 2.78, 900, 190, 11), (760, -140, 1.9, 640, 200, 8)): rama_(x, y, a, L, v, n)
    im = im.filter(ImageFilter.GaussianBlur(8.5)).resize((420, 540), Image.LANCZOS); o = Image.new('RGBA', im.size, (34, 30, 40, 0)); o.putalpha(im.point(lambda v: round(v * .5))); o.save(AR + '/yeso-sombra.webp', quality=40, alpha_quality=100, method=6); print('yeso-sombra', os.path.getsize(AR + '/yeso-sombra.webp') // 1024, 'KB'); sys.exit()

from formas import *
sc = limpia(); rng = np.random.default_rng(3)
ye, b = mat('yeso', Base_Color=col('#f5f2ec'), Roughness=.82, Subsurface_Weight=.06); relieve_mat(ye, b, 26, .10, .010, 6); relieve_mat(ye, b, 3.2, .16, .03, 3)


def pluma(p0, ang, L, W, z=0., sube=.10, curva=0., m=ye):
    """Pluma: nace en p0 y crece hacia ang (grados); la punta queda un poco levantada."""
    n, k = 44, 15; u = np.linspace(0, 1, n); v = np.linspace(-1, 1, k); a = math.radians(ang) + curva * u; ds = L / (n - 1); cx = p0[0] + np.concatenate([[0], np.cumsum(np.cos(a[:-1]) * ds)]); cy = p0[1] + np.concatenate([[0], np.cumsum(np.sin(a[:-1]) * ds)])
    w = W / 2 * np.minimum(1, (.30 + u / .34 * .7)) * np.sqrt(np.clip(1 - np.clip((u - .66) / .34, 0, 1) ** 2.3, .0004, 1)); P = np.zeros((n, k, 3))
    for j, q_ in enumerate(v):
        P[:, j, 0] = cx - np.sin(a) * w * q_; P[:, j, 1] = cy + np.cos(a) * w * q_
        P[:, j, 2] = z + sube * u ** 1.3 + .16 * w * (1 - q_ * q_) + .018 * np.exp(-(q_ / .10) ** 2) * (1 - u) + .0055 * np.sin((u * L - abs(q_) * w * 1.1) * 62) * (abs(q_) > .12) * np.minimum(1, (1 - u) * 6)
    o = rejilla(P, m, 'pluma'); grosor(o, .030, -1); return o


def rama(c, hojas=12, L=.44, W=.17, z=.05, olivas=3, sem=1, r=.022, punta=True):
    """Rama de olivo sobre una curva (x, y)."""
    g = np.random.default_rng(sem); c = cm(c, 90); n = len(c); tubo(np.column_stack([c, np.full(n, z)]), r, ye, res=6, radios=np.linspace(1.3, .5, n))
    for i in range(hojas):
        t = .06 + .90 * i / (hojas - 1); k = int(t * (n - 1)); T = c[min(k + 1, n - 1)] - c[max(k - 1, 0)]; a = math.degrees(math.atan2(T[1], T[0])); s = 1 if i % 2 else -1; pluma_ = L * (1 - .30 * t) * g.uniform(.86, 1.12); o = hoja(ye, pluma_, W * g.uniform(.9, 1.1), g.uniform(-.25, .05), .85); pone(o, (*c[k], z + .01), (g.uniform(-.25, .25), g.uniform(-.28, -.05), math.radians(a + s * g.uniform(30, 48))))
    if punta: o = hoja(ye, L * .72, W * .9, -.1, .85); T = c[-1] - c[-3]; pone(o, (*c[-1], z + .01), (0, -.15, math.atan2(T[1], T[0])))
    for i in range(olivas): k = int((.22 + .56 * i / max(1, olivas - 1)) * (n - 1)); T = c[k + 1] - c[k - 1]; T /= np.linalg.norm(T); s = -1 if i % 2 else 1; N = np.array([-T[1], T[0]]) * s; p = c[k] + N * .15; tubo([(*c[k], z), (*(c[k] + N * .08), z + .03), (*p, z + .05)], .010, ye, res=4); o = esfera((*p, z + .05), .072, ye, 32, (1, 1.32, .9)); o.rotation_euler = (0, 0, math.atan2(N[1], N[0]) - math.pi / 2)


def luces(): mundo('#dfe4ee', .62, '#ffffff'); sol((.50, -.58, -.74), 3.0, '#fff6ea', .08); area((-6, 6, 7), (0, 0, 0), 5, 160, '#fff6ea')
def saca(n, w, h, out, fin=.06, c=(0, 0), ancho=7.0, q_=82, mu=90): camara((c[0], c[1], 30), (c[0], c[1], 0), orto=ancho if w >= h else ancho * h / w); rinde('%s/ye-%s.png' % (TMP, n), w * esc, h * esc, mu); webp('%s/ye-%s.png' % (TMP, n), '%s/yeso-%s.webp' % (ARTE, n), round(out * (1 if esc == 1 else esc)), None, q_, 86, fin=fin)


if q == 'paloma':
    # ala de atras
    def ala(S, W_, T, prim, sec, z, k=1.0, za=1.0):
        S, W_, T = map(np.array, (S, W_, T)); h = lambda t: S + (W_ - S) * t; p = lambda t: W_ + (T - W_) * t
        for capa, (fl, fw, dz, n1, n2) in enumerate(((1.0, .285, .0, 10, 8), (.60, .25, .085, 9, 8), (.34, .21, .16, 8, 7))):
            for i in range(n2): t = i / (n2 - 1); pluma(h(t * .98), sec[0] + (sec[1] - sec[0]) * t, (.98 + .12 * t) * fl * k, fw * k, z + dz + i * .006, .06 * za, -.10)
            for i in range(n1): t = i / (n1 - 1); pluma(p(t * .96), prim[0] + (prim[1] - prim[0]) * t ** .9, (1.16 + .62 * math.sin(math.pi * (.18 + .62 * t))) * fl * k * (1 if capa == 0 else .92), fw * k * .92, z + dz + .05 + i * .006, .07 * za, -.16)
        c = cm([S - [.06, .05], h(.5) + [-.07, .02], W_ + [-.03, .03], p(.55) + [-.05, .03], T + [.03, .05]], 60); tubo(np.column_stack([c, z + .20 + .05 * np.sin(np.linspace(0, math.pi, len(c)))]), .115 * k, ye, res=10, radios=np.interp(np.linspace(0, 1, len(c)), [0, .3, .55, 1], [1.1, 1.0, .86, .34]))
    ala((-.62, .18), (-1.02, 1.12), (-.78, 2.22), (12, 78), (-4, 8), .00, .86); ala((-.30, .12), (-.02, 1.22), (.98, 2.20), (-8, 46), (-20, -10), .42, 1.0)
    for i, a in enumerate((-40, -33, -25, -17, -9, -1)): pluma((.92 + .02 * i, -.34 + .03 * i), a, 1.18 + .10 * math.sin(i / 5 * math.pi), .27, .05 + .012 * i, .08, .05)
    for i, a in enumerate((-32, -22, -12)): pluma((.72, -.32 + .05 * i), a, .62, .24, .18 + .01 * i, .05)
    c = cm([(-1.13, .47), (-.93, .36), (-.66, .16), (-.22, -.03), (.30, -.14), (.78, -.27), (1.12, -.34)], 90); u = np.linspace(0, 1, len(c)); tubo(np.column_stack([c, np.interp(u, [0, .2, .5, 1], [.30, .28, .24, .12])]), 1.0, ye, res=20, radios=np.interp(u, [0, .09, .2, .34, .52, .7, .86, 1], [.20, .255, .27, .36, .43, .36, .21, .10])).scale = (1, 1, .82)
    esfera((-1.10, .47, .27), .258, ye, 48, (1.05, 1, .86)); o = torno([(.085, 0), (.075, .10), (.045, .19), (.004, .27)], ye, 32, 8); pone(o, (-1.31, .44, .28), (0, -math.pi / 2 - .18, 0)); o.rotation_euler = (0, math.radians(-98), math.radians(8)); esfera((-1.18, .53, .47), .036, mat('ojo', Base_Color=col('#c9c3b8'), Roughness=.6)[0], 24)
    for i in range(3):        # plumitas del pecho
        for j in range(4): pluma((-.62 + j * .24 + i * .10, .02 - j * .05 - i * .10), -24 - i * 5, .30, .20, .50 - .05 * i - .02 * j, .03)
    rama([(-1.50, .40), (-1.72, .22), (-1.92, -.08), (-2.06, -.52)], 9, .40, .16, .26, 2, 4)
    sombra(-.03); luces(); saca('paloma', 1120, 1040, 820, .07, (.30, 1.20), 6.0)

if q == 'rama':
    for s in (1, -1):
        c = [(s * .30, -.05), (s * 1.05, .10), (s * 1.95, .06), (s * 2.95, -.12), (s * 3.85, -.02)]; rama(c, 17, .58, .21, .05, 4, 2 if s > 0 else 5, .026)
    t = np.linspace(0, 2 * np.pi, 9)[:-1]
    for k in t: o = hoja(ye, .30, .19, -.3, .8); pone(o, (.03 * math.cos(k), .03 * math.sin(k) - .03, .10), (0, -.35, k))
    for k in t[::2] + .4: o = hoja(ye, .19, .13, -.3, .8); pone(o, (.02 * math.cos(k), .02 * math.sin(k) - .03, .15), (0, -.6, k))
    esfera((0, -.03, .20), .07, ye, 32); sombra(-.02); luces(); saca('rama', 1400, 220, 900, .10, (0, .0), 9.3, 80)

if q == 'nicho':          # arco con molduras; el hueco queda vacio para la foto
    def arco(R, y0=-2.3, yc=.75, n=90): t = np.linspace(math.pi, 0, n); return np.vstack([[(-R, y0)], np.stack([np.full(24, -R), np.linspace(y0, yc, 24)], 1)[1:], np.stack([R * np.cos(t), yc + R * np.sin(t)], 1)[1:-1], np.stack([np.full(24, R), np.linspace(yc, y0, 24)], 1)])
    def moldura(R, r, z, ach=1.0): c = arco(R); o = tubo(np.column_stack([c, np.full(len(c), z)]), r, ye, res=14, suave=False); return o
    for R, r, z in ((1.50, .070, .10), (1.66, .125, .15), (1.86, .060, .08), (2.06, .150, .12), (2.26, .055, .06)): moldura(R, r, z)
    P = np.vstack([arco(1.46), arco(2.30)[::-1]]); from shapely.geometry import Polygon; papel(Polygon(P), .02, ye, .10, .01)
    for k, t in enumerate(np.linspace(0, 1, 46)):      # perlitas de la moldura
        c = arco(1.765, -2.25); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]); i = t * s[-1]; esfera((np.interp(i, s, c[:, 0]), np.interp(i, s, c[:, 1]), .17), .052, ye, 20)
    caja((0, -2.48, .17), (5.1, .34, .42), ye, .06); caja((0, -2.74, .11), (4.7, .22, .28), ye, .05); caja((0, -2.28, .10), (4.86, .10, .26), ye, .03)
    for s in (1, -1): rama([(s * .16, 3.02), (s * .72, 2.98), (s * 1.34, 2.66), (s * 1.92, 2.10)], 10, .46, .18, .22, 3, 3 if s > 0 else 8)
    o = hoja(ye, .46, .22, -.2, .8); pone(o, (0, 2.94, .26), (0, -.3, math.pi / 2)); esfera((.0, 2.94, .30), .085, ye, 32)
    ho = bpy.data.materials.new('hueco'); ho.use_nodes = True; nt = ho.node_tree; h = nt.nodes.new('ShaderNodeHoldout'); nt.links.new(h.outputs[0], next(x for x in nt.nodes if x.type == 'OUTPUT_MATERIAL').inputs[0]); p = arco(1.47, -2.3); malla('hueco', [(x, y, .03) for x, y in p], [tuple(range(len(p)))], ho, False)
    sombra(-.03); luces(); saca('nicho', 900, 1080, 680, .04, (0, .28), 5.7)

if q == 'pila':           # pila vista desde arriba; el hueco queda vacio para el agua
    R0 = 1.74; o = torno([(R0 - .02, -.50), (R0, -.10), (R0 + .05, .14), (R0 + .14, .24), (R0 + .25, .22), (R0 + .30, .12), (R0 + .36, .10), (R0 + .92, .10), (R0 + .97, .16), (R0 + 1.07, .22), (R0 + 1.17, .17), (R0 + 1.20, .0), (R0 + 1.20, -.3)], ye, 200, 9)
    n = 30
    for k in range(n): t = 2 * math.pi * k / n; r = R0 + .63; o = hoja(ye, .50, .235, -.16, .82); pone(o, ((r - .17) * math.cos(t - .05), (r - .17) * math.sin(t - .05), .13), (.12, -.10, t + .62))
    for k in range(n): t = 2 * math.pi * (k + .62) / n; r = R0 + .46; esfera((r * math.cos(t), r * math.sin(t), .15), .052, ye, 20)
    for k in range(64): t = 2 * math.pi * k / 64; r = R0 + .965; esfera((r * math.cos(t), r * math.sin(t), .19), .046, ye, 16)
    ho = bpy.data.materials.new('hueco'); ho.use_nodes = True; nt = ho.node_tree; h = nt.nodes.new('ShaderNodeHoldout'); nt.links.new(h.outputs[0], next(x for x in nt.nodes if x.type == 'OUTPUT_MATERIAL').inputs[0]); t = np.linspace(0, 2 * np.pi, 160, endpoint=False); malla('hueco', [((R0 - .005) * math.cos(a), (R0 - .005) * math.sin(a), -.05) for a in t], [tuple(range(160))], ho, False)
    sombra(-.30); luces(); saca('pila', 1000, 1000, 760, .05, (.10, -.10), 7.0)
