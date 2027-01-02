# Arte de "Revista" (XV): camara que dispara el flash, saten drapeado y tiara.
# Uso: revista.py <camara|saten|tiara> <rojo|negro|rosa|plata|oro|x> [escala]
import sys
from formas import *

q, color = sys.argv[1], sys.argv[2]; esc = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
sc = limpia(); rng = np.random.default_rng(4)


def gemas(L, m, lados=8):
    """Muchas piedras talladas en un solo objeto. L = [(centro, normal, radio)]."""
    V, F = [], []; a = np.linspace(0, 2 * math.pi, lados, endpoint=False); per = [(.56, .34), (1.0, .06), (.0, -.62)]
    for c, n, r in L:
        n = np.asarray(n, float); n /= np.linalg.norm(n); u = np.cross(n, [.13, .97, .2]); u /= np.linalg.norm(u); w = np.cross(n, u); b = len(V); g = rng.uniform(0, 1)
        for k, (pr, pz) in enumerate(per[:2]): V += [tuple(np.asarray(c) + r * (pr * (math.cos(t + g + k * math.pi / lados) * u + math.sin(t + g + k * math.pi / lados) * w) + pz * n)) for t in a]
        V.append(tuple(np.asarray(c) + r * per[2][1] * n)); F.append(tuple(range(b, b + lados)))
        for i in range(lados):
            j = (i + 1) % lados; F += [(b + i, b + lados + i, b + j), (b + j, b + lados + i, b + lados + j), (b + lados + i, b + 2 * lados, b + lados + j)]
    return malla('gemas', V, F, m, False)


if q == 'camara':      # camara de estudio con flash, sin marca
    cu, b = mat('piel', Base_Color=col('#17171a'), Roughness=.60); relieve_mat(cu, b, 15, .55, .03, 2, 'Object', 'VORONOI'); ne, b = mat('negro', Base_Color=col('#121214'), Roughness=.36); relieve_mat(ne, b, 220, .05, .004, 2)
    pl = metal('cromo', '#cfd3da', .22); os_ = metal('oscuro', '#3a3c42', .30); go, _ = mat('goma', Base_Color=col('#0b0b0c'), Roughness=.72)
    caja((0, 0, 0), (6.3, 3.5, 1.5), cu, .30); caja((0, 1.86, 0), (6.24, .62, 1.52), ne, .16); caja((0, -1.72, 0), (6.24, .30, 1.52), ne, .12); caja((0, 1.56, .02), (6.28, .06, 1.52), pl, .02)
    caja((-2.72, -.05, .42), (.95, 3.1, 1.25), go, .38)                                       # empunadura
    P = [(-1.25, 2.05), (-.86, 2.98), (.86, 2.98), (1.25, 2.05)]; V = [(x * k, y if y < 2.5 else y - (.0 if k == 1 else .0), z) for z, k in ((.86, 1), (-.7, 1)) for x, y in P]; o = malla('prisma', V, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], ne, False); d = o.modifiers.new('b', 'BEVEL'); d.width = .10; d.segments = 4; d.limit_method = 'NONE'
    caja((0, 3.08, 0), (.9, .16, .9), pl, .03); caja((0, 3.34, .05), (1.0, .40, .8), ne, .08)                            # zapata y cuello del flash
    caja((0, 4.22, .16), (3.1, 1.46, 1.35), ne, .20); caja((0, 4.22, .86), (2.84, 1.20, .12), os_, .06)
    di, b = mat('difusor', Base_Color=col('#b9c0cc'), Roughness=.34, Emission_Color=col('#eef3ff'), Emission_Strength=.03); n = 46; X = np.linspace(-1.32, 1.32, n * 8); rejilla(np.stack([np.stack([X, np.full_like(X, y), .935 + .028 * np.abs(np.sin(X / 2.64 * n * math.pi))], 1) for y in np.linspace(-.50, .50, 2) + 4.22]), di, 'dif', suave=False)
    for x, r, h, m in ((-2.35, .30, .34, pl), (-1.72, .17, .26, ne), (2.25, .48, .34, ne), (1.45, .20, .22, pl)): cilindro((x, 2.16 + h / 2, 0), r, h, m, 48, (math.pi / 2, 0, 0), .04)
    cilindro((-2.35, 2.52, 0), .20, .10, metal('boton', '#c8102e', .25), 40, (math.pi / 2, 0, 0), .03)
    for s in (-1, 1): tubo([(3.16 * s, 1.35, 0), (3.40 * s, 1.35, .14), (3.42 * s, 1.15, 0), (3.16 * s, 1.10, 0)], .045, pl, suave=True)
    c = (0, -.22); L = lambda per, m: pone(torno(per, m, 160, recto=True), (c[0], c[1], 0))        # lente, de atras hacia adelante
    L([(0, .7), (1.92, .7), (1.92, 1.0), (1.80, 1.06), (0, 1.06)], pl); L([(0, 1.0), (1.72, 1.0), (1.72, 2.0), (1.66, 2.06), (0, 2.06)], ne)
    a = np.linspace(0, 2 * math.pi, 90, endpoint=False); [caja((c[0] + 1.735 * math.cos(t), c[1] + 1.735 * math.sin(t), 1.50), (.10, .060, .66), go, .015, (0, 0, t)) for t in a]
    L([(1.60, 2.0), (1.60, 2.34), (1.55, 2.40), (1.42, 2.40), (1.36, 2.30), (1.30, 2.02)], ne); L([(1.66, 2.05), (1.70, 2.09), (1.70, 2.17), (1.66, 2.21)], metal('aro', '#c8102e', .3)); L([(1.34, 2.20), (1.16, 2.00), (1.14, 1.86), (.98, 1.72), (.96, 1.60)], os_)
    vi, b = mat('vidrio', Base_Color=col('#05060b'), Roughness=.03, Coat_Weight=1.0, Coat_Roughness=.01, Specular_IOR_Level=.9); b.inputs['Coat Tint'].default_value = col('#9fb4ff'); t = np.linspace(0, 1, 24); L([(1.16 * math.sin(x * 1.1) / math.sin(1.1), 1.98 + .30 * (math.cos(x * 1.1) - math.cos(1.1)) / (1 - math.cos(1.1))) for x in t][::-1], vi)
    for r, z, h, e in ((.78, 2.262, '#5a3cff', .10), (.52, 2.290, '#19c2a0', .10), (.28, 2.304, '#c23cff', .12)): m_, _ = mat('rev' + h[1:], Base_Color=col('#000000'), Roughness=.05, Emission_Color=col(h), Emission_Strength=e, Alpha=.42); pone(torno([(r, 0), (r * .70, .008)], m_, 90, recto=True), (c[0], c[1], z + .02))
    mundo('#3b3f4a', .34, '#ffffff'); area((-5.5, 7, 9), (0, 0, 0), 4.5, 950, '#fff4e6'); area((7, 3, 6), (0, 0, 0), 2, 420, '#dbe6ff', 6); area((0, -8, 7), (0, 0, 0), 5, 190, '#ffffff', 1.6); area((-2.2, 3.6, 12), (0, 0, 2), 1.5, 130, '#ffffff')
    camara((0, 1.1, 26), (0, 1.1, 0), lente=100, arriba='Y'); bpy.context.scene.camera.data.sensor_width = 36
    rinde('%s/rv-camara.png' % TMP, 900 * esc, 900 * esc, 96); webp('%s/rv-camara.png' % TMP, '%s/revista-camara.webp' % ARTE, 760 if esc == 1 else None, None, 80, 88)

if q == 'saten':       # tela drapeada que llena la portada
    h1, h2, s1 = {'rojo': ('#b30a20', '#ff7a7a', .40), 'negro': ('#1b1b21', '#b6bed4', .38), 'rosa': ('#ee5f98', '#ffe6f0', .40)}[color]; W, H = 6.0, 9.4; nx, ny = 620, 960; x, y = np.meshgrid(np.linspace(-W / 2, W / 2, nx), np.linspace(-H / 2, H / 2, ny))
    def suave(e, s, k=5): g = np.random.default_rng(s); o = np.zeros_like(x); [o.__iadd__(math.exp(-i * .5) * np.sin(x * g.normal(0, e) + y * g.normal(0, e) + g.uniform(0, 6.3))) for i in range(k)]; return o
    def drape(px, py, n, am, s0, k):      # pliegues que nacen de un punto prendido, como cortina recogida
        dx, dy = x - px + .30 * suave(.45, s0), y - py + .30 * suave(.45, s0 + 1); ph = np.arctan2(dy, dx); d = np.hypot(dx, dy); t = ph * n + .55 * suave(.38, s0 + 2, 3) + 1.1 * np.sin(d * .55 + s0) + .8 * suave(.8, s0 + 5, 3); return ((1 + np.cos(t)) / 2) ** k * (am * (.25 + .17 * d)), d
    a1, d1 = drape(-4.1, 6.3, 27, .30, 3, 1.25); a2, d2 = drape(4.6, -6.2, 24, .32, 9, 1.2); w = 1 / (1 + np.exp(((d1 - d2) + .9 * suave(.5, 21, 3)) * 1.25)); z = a1 * w + a2 * (1 - w) + .16 * suave(.55, 31, 3)
    m, b = mat('saten', Base_Color=col(h1), Roughness=s1, Specular_IOR_Level=.55, Sheen_Weight=.6, Sheen_Roughness=.3, Anisotropic=.55); b.inputs['Sheen Tint'].default_value = col(h2); relieve_mat(m, b, 120, .035, .003, 2, 'Object', 'NOISE', (.3, 3, 1)); rejilla(np.stack([x, y, z], 2), m, 'tela')
    if color == 'negro': b.inputs['Coat Weight'].default_value = .35; b.inputs['Coat Roughness'].default_value = .25
    mundo('#8a8f9c', .30, '#ffffff'); area((-9, 7, 6), (0, 0, 0), 9, 1500 if color != 'negro' else 2600, '#fff3e4'); area((9, -4, 4), (0, 0, 0), 8, 520 if color != 'negro' else 1300, '#e6ecff'); area((1, 10, 5), (0, 1, 0), 8, 420); camara((0, 0, 14), (0, 0, 0), orto=8.6)
    rinde('%s/rv-saten-%s.png' % (TMP, color), 900 * esc, 1480 * esc, 56); webp('%s/rv-saten-%s.png' % (TMP, color), '%s/revista-saten-%s.webp' % (ARTE, color), 820 if esc == 1 else None, None, 72)

if q == 'tiara':       # tiara de piedras, de frente y un poco desde arriba
    me = metal('metal', '#e9ebf0' if color == 'plata' else '#f0c062', .16); ge, b = mat('gema', Base_Color=col('#fbfcff'), Metallic=.92, Roughness=.025); RX, RZ, AM = 3.1, 2.3, 1.36; G = []
    def en(s, h): a = s * AM; r = 1 + h * .045; return np.array([RX * math.sin(a) * r, h, RZ * math.cos(a) * r])      # s de -1 a 1 alrededor de la cabeza, h = altura
    def nor(s, h): a = s * AM; return np.array([math.sin(a), .16, math.cos(a)])
    def linea(P, r, cada=None, g=.06, tam=None):
        c = cm(P, 90); tubo([en(*p) for p in c], r, me, res=6, suave=False)
        if cada:
            L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff([en(*p) for p in c], axis=0), axis=1))]); k = max(2, int(L[-1] / cada))
            for v in np.linspace(.02, .98, k): i = np.searchsorted(L, v * L[-1]); p = c[min(i, len(c) - 1)]; G.append((en(*p) + nor(*p) * r * 1.1, nor(*p), g if tam is None else tam(v)))
    alto = lambda s: .42 + 1.95 * math.cos(s * 1.42) ** 2.1
    linea([(s, 0) for s in np.linspace(-1, 1, 40)], .050); linea([(s, .30) for s in np.linspace(-1, 1, 40)], .050)
    for s in np.linspace(-.985, .985, 45): G.append((en(s, .15) + nor(s, 0) * .03, nor(s, 0), .098))
    N = 9; cs = np.linspace(-.80, .80, N); an = 1.6 / (N - 1) / 2
    for i, s in enumerate(cs):                       # arcos en punta con piedra colgante
        H = alto(s); linea([(s - an, .30), (s - an * .96, .30 + H * .34), (s - an * .52, .30 + H * .74), (s, .30 + H)], .036, .135, .060); linea([(s + an, .30), (s + an * .96, .30 + H * .34), (s + an * .52, .30 + H * .74), (s, .30 + H)], .036, .135, .060)
        linea([(s - an * .55, .32), (s - an * .50, .30 + H * .26), (s - an * .1, .30 + H * .50), (s, .30 + H * .66)], .022, .12, .040); linea([(s + an * .55, .32), (s + an * .50, .30 + H * .26), (s + an * .1, .30 + H * .50), (s, .30 + H * .66)], .022, .12, .040)
        p = en(s, .30 + H + .13); g = .10 + .085 * H / 2.4; G.append((p, nor(s, H), g * 1.25)); G.append((en(s, .30 + H * .34), nor(s, H), g * .95)); G.append((en(s, .30 + H * .34 - g * 1.6), nor(s, H), g * .45)); esfera(tuple(en(s, .30 + H + .13 + g * 1.7)), g * .52, me, 24)
        if i < N - 1: t = s + an; h2 = .62 + .30 * (alto(t) - .42); linea([(t, .30), (t, .30 + h2)], .026, .11, .042); G.append((en(t, .30 + h2 + .09), nor(t, h2), .085))
    for s in (-1, 1): tubo([en(s, 0), en(s, .15) + np.array([s * .05, 0, -.10]), en(s, .30)], .05, me)
    gemas(G, ge); print('gemas', len(G)); sombra(0) if False else None
    bpy.ops.mesh.primitive_plane_add(size=30, location=(0, -.06, 0), rotation=(-math.pi / 2, 0, 0)); bpy.context.object.is_shadow_catcher = True
    mundo('#14161c', .5, '#6d7484'); area((-5, 8, 6), (0, 1, 0), 3, 620, '#fff6ea'); area((6, 5, 7), (0, 1, 0), 1.6, 360, '#e2ebff', 4)
    for k in range(190): a = rng.uniform(0, 6.28); r = rng.uniform(6, 11); y = rng.uniform(.5, 9); m_, _ = mat('luz', Base_Color=col('#000000'), Emission_Color=col(['#ffffff', '#fff1d6', '#dfe9ff'][k % 3]), Emission_Strength=rng.choice([2, 6, 16, 34])); o = esfera((r * math.cos(a), y, r * math.sin(a)), rng.uniform(.10, .46), m_, 12); o.visible_camera = False; o.visible_diffuse = False; o.visible_shadow = False
    area((0, 7, 24), (0, 1, 0), 11, 1500, '#ffffff'); camara((0, 6.0, 20), (0, 1.02, .3), lente=92, arriba='Y'); bpy.context.scene.camera.rotation_euler.rotate_axis('Z', math.pi); rinde('%s/rv-tiara-%s.png' % (TMP, color), 1000 * esc, 600 * esc, 96); webp('%s/rv-tiara-%s.png' % (TMP, color), '%s/revista-tiara-%s.webp' % (ARTE, color), 820 if esc == 1 else None, None, 82, 88, fin=.14)
