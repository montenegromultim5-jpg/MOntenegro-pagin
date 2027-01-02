# Arte de "Bosque encantado": arboles torcidos, hongos que brillan, farol y guia de campanitas.  Uso: bosque.py <arbol|hongos|farol|guia|fondo> <color> [escala]
import sys
from formas import *
from mathutils import noise as mn

q, color = sys.argv[1], sys.argv[2]; esc = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
TEMA = {  # brillo, brillo2, hoja, musgo, contra luz, fondo lejos, fondo cerca, tronco
    'esmeralda': ('#7dffd0', '#fff0a8', '#2f7a52', '#3f7d3c', '#9dffe0', '#2f8f78', '#04231f', '#4a3a30'),
    'lila': ('#e9a2ff', '#ffd6f2', '#5a4a96', '#5d5f9c', '#e6b8ff', '#8a5cb8', '#1a0f33', '#45304a'),
    'azul': ('#8ad8ff', '#e8f7ff', '#2c5f8a', '#33658a', '#a8e0ff', '#3a78b4', '#071a35', '#33384a')}[color]
sc = limpia(); rng = np.random.default_rng(11)


def tronco(pts, radios, m, semilla=0, nu=170, nv=72, surcos=9, tuerce=2.2, bulto=.22):
    """Tronco nudoso: tubo con corteza en relieve que va torciendose."""
    c = cm(pts, nu); nu = len(c); u = np.linspace(0, 1, nu); R = np.interp(u, np.linspace(0, 1, len(radios)), radios); T = np.gradient(c, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; N = np.array([0, 0, 1.0]); P = np.zeros((nu, nv, 3)); a = np.linspace(0, 2 * np.pi, nv, endpoint=False)
    Lc = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))])
    for i in range(nu):
        N = N - T[i] * (N @ T[i]); N /= np.linalg.norm(N); B = np.cross(T[i], N); g = np.zeros(nv)
        for j, q_ in enumerate(a):
            s = q_ * 1.0 + Lc[i] * tuerce / max(.6, R[i] * 3.2); v = mn.fractal(Vector((math.cos(s) * 1.5 + semilla, math.sin(s) * 1.5, Lc[i] * .35)), 1.0, 2.0, 3); g[j] = bulto * v + .085 * abs(math.sin(s * surcos / 2 + v * 2.6)) - .05
        r = R[i] * (1 + g); P[i] = c[i] + np.outer(np.cos(a) * r, N) + np.outer(np.sin(a) * r, B)
    return rejilla(P, m, 'tronco', False, True)


def corteza(c, musgo):
    m, b = mat('corteza', Roughness=.95); nt = m.node_tree; ruido_mat(m, b, 'Base Color', 3.0, '#1b1411', c, 9, .6, .3, .72); src = b.inputs['Base Color'].links[0].from_socket
    ge = nt.nodes.new('ShaderNodeNewGeometry'); se = nt.nodes.new('ShaderNodeSeparateXYZ'); n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.6; n.inputs['Detail'].default_value = 7; ad = nt.nodes.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; ad.inputs[1].default_value = .55; r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .46; r.color_ramp.elements[1].position = .66; mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'
    nt.links.new(ge.outputs['Normal'], se.inputs[0]); nt.links.new(se.outputs['Y'], ad.inputs[0]); nt.links.new(n.outputs[0], ad.inputs[2]); nt.links.new(ad.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], mx.inputs[0]); nt.links.new(src, mx.inputs[6]); mx.inputs[7].default_value = col(musgo); nt.links.new(mx.outputs[2], b.inputs['Base Color'])
    relieve_mat(m, b, 14, .7, .05, 9); return m


def brilla(c, f, base=None, rug=.5):
    m, b = mat('brillo', Base_Color=col(base or c), Roughness=rug, Emission_Color=col(c), Emission_Strength=f); return m


def campana():
    """Flor de campanita: por la boca sale la luz."""
    m, b = mat('campana', Roughness=.4); nt = m.node_tree; tc = nt.nodes.new('ShaderNodeTexCoord'); se = nt.nodes.new('ShaderNodeSeparateXYZ'); r = nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(tc.outputs['Generated'], se.inputs[0]); nt.links.new(se.outputs['Z'], r.inputs[0]); k = col(TEMA[0]); e = r.color_ramp.elements; e[0].color = col(TEMA[1]); e[1].color = tuple(v * .22 for v in k[:3]) + (1,); n_ = e.new(.42); n_.color = tuple(v * .8 for v in k[:3]) + (1,)
    nt.links.new(r.outputs[0], b.inputs['Base Color']); nt.links.new(r.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = .95; return m


def reparte(o, lugares, n='c'):
    """Copias ligeras de un objeto: [(lugar, giro, tamano)]."""
    for c, r, e in lugares: k = bpy.data.objects.new(n, o.data); bpy.context.collection.objects.link(k); pone(k, c, r, e)
    o.hide_render = True; o.location = (999, 0, 0)


def hoja_mat(c, c2):
    m, b = mat('hoja', Base_Color=col(c), Roughness=.55); b.inputs['Transmission Weight'].default_value = .0; oi = m.node_tree.nodes.new('ShaderNodeObjectInfo'); r = m.node_tree.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = col(c); r.color_ramp.elements[1].color = col(c2); m.node_tree.links.new(oi.outputs['Random'], r.inputs[0]); m.node_tree.links.new(r.outputs[0], b.inputs['Base Color']); return m


if q == 'arbol':       # arbol izquierdo, 10 x 21; su copa se dobla hacia la derecha
    co = corteza(TEMA[7], TEMA[3]); cu = [(1.2, -1.2, 0), (1.35, 1.2, .2), (.95, 4.2, .3), (1.75, 7.6, .0), (1.1, 11.0, .2), (1.9, 14.3, .0), (1.4, 17.5, .2), (2.3, 21.5, 0)]; tronco(cu, [2.3, 1.35, 1.12, 1.05, 1.02, .95, .98, 1.0], co, 3, 260, 84)
    for p, r, s in (([(1.5, 1.6, .5), (3.2, .9, 1.3), (4.6, .25, 1.2), (6.2, -.5, .8)], [.85, .55, .36, .12], 1), ([(1.0, 1.3, .9), (1.2, .5, 2.2), (2.2, -.3, 2.8), (3.0, -1.1, 2.6)], [.8, .55, .34, .2], 2), ([(.6, 1.5, .4), (-.6, .6, 1.4), (-1.4, -.6, 1.6)], [.8, .6, .4], 5)): tronco(p, r, co, s, 90, 44, 7)
    ramas = [([(1.5, 14.0, .2), (3.4, 15.4, .5), (5.2, 17.3, .6), (7.4, 18.0, .4), (9.6, 19.2, .2)], [.7, .46, .34, .22, .08]), ([(1.3, 10.6, .3), (2.7, 11.8, .9), (3.6, 13.3, .9), (5.2, 14.1, .6), (6.3, 15.5, .5)], [.5, .32, .22, .15, .05]), ([(1.9, 17.2, 0), (3.4, 18.9, .2), (5.0, 20.3, .1), (6.0, 21.8, 0)], [.6, .4, .3, .2]), ([(4.6, 16.7, .6), (5.5, 16.1, 1.0), (6.9, 16.2, 1.0), (8.1, 15.5, .8)], [.26, .17, .11, .04]), ([(6.2, 17.7, .5), (7.4, 19.3, .4), (8.5, 20.3, .2)], [.22, .15, .05]), ([(.9, 6.6, .6), (.0, 8.2, 1.2), (-.9, 9.4, 1.0), (-1.9, 11.4, .7)], [.45, .3, .22, .15])]
    sit = []
    for k, (p, r) in enumerate(ramas):
        tronco(p, r, co, 7 + k, 110, 36, 6); c = cm(p, 120)
        for i in range(int(36 * len(c) / 90)): t = .30 + .70 * rng.random(); w = c[int(t * (len(c) - 1))]; sit.append((w, .35 + .75 * t))
    hm = hoja_mat(TEMA[2], TEMA[3]); hs = [hoja(hm, .62, .5, .3, .8, 9, 5), hoja(hm, .5, .46, .5, .8, 9, 5)]; L = []
    for w, e in sit:
        for _ in range(7): d = rng.normal(size=3) * np.array([.62, .46, .5]) * e; L.append((tuple(w + d + np.array([0, -.1, .2])), (rng.uniform(-1, 1), rng.uniform(-1.1, .6), rng.random() * 6.28), rng.uniform(.6, 1.25)))
    reparte(hs[0], L[::2]); reparte(hs[1], L[1::2])
    # hiedra que sube por el tronco y lianas que cuelgan
    c = cm(cu, 300); hi = []
    for k in range(3):
        f = k * 2.1
        for i in range(60, 265, 2): a = f + i * .05; r = 1.02 + .1 * math.sin(i * .3); hi.append((tuple(c[i] + np.array([math.cos(a) * r * .95, 0, math.sin(a) * r])), (rng.uniform(-.6, .6) + 0, rng.uniform(-.5, .5), rng.random() * 6.28), rng.uniform(.5, .95))) if math.sin(a) > -.1 else None
    reparte(hoja(hm, .6, .8, .2, .7, 9, 5), hi); lm = corteza('#3a4a30', TEMA[3]); br = campana(); cam = []
    for x, y, l in ((3.9, 15.8, 2.9), (5.5, 17.2, 4.1), (6.9, 17.6, 2.5), (8.1, 18.2, 3.4), (4.7, 13.8, 2.3)):
        p = [(x + .10 * math.sin(t * 5 + x), y - l * t, .7 + .1 * math.sin(t * 7)) for t in np.linspace(0, 1, 14)]; tubo(p, .035, lm)
        for t in np.linspace(.12, .95, int(l * 3.2)): cam.append(((x + .10 * math.sin(t * 5 + x) + rng.uniform(-.1, .1), y - l * t, .85), (rng.uniform(-.8, .8), .9, rng.random() * 6.28), rng.uniform(.4, .7)))
        for t in (.55, .82, 1.0): o = torno([(0, .0), (.10, -.03), (.13, -.14), (.17, -.27), (.24, -.34)], br, 20, 5); pone(o, (x + .10 * math.sin(t * 5 + x) + .05, y - l * t, .95), (-math.pi / 2 + .25, 0, 0), 1.0)
    reparte(hoja(hm, .5, .6, .3, .8, 9, 5), cam)
    mundo(TEMA[5], .26); area((11, 9, -3.0), (1.5, 10, 0), 9, 2600, TEMA[4]); area((7, 5, 9), (2, 9, 0), 5, 420, TEMA[1]); area((-6, 20, 7), (1, 12, 0), 5, 480, '#bcd0ff'); area((5, -3, 6), (2, 1, 0), 3, 300, TEMA[0]); camara((4, 10, 40), (4, 10, 0), orto=21)
    rinde('%s/bq-arbol-%s.png' % (TMP, color), 750 * esc * 1.2, 1575 * esc * 1.2, 56); webp('%s/bq-arbol-%s.png' % (TMP, color), '%s/bosque-arbol-%s.webp' % (ARTE, color), 620, 1302, 74, 80)

if q == 'hongos':      # claro con hongos luminosos, 20 x 9
    ti = corteza('#3b2c22', TEMA[3]); nx, ny = 150, 60; X, Y = np.meshgrid(np.linspace(-12, 12, nx), np.linspace(-4, 7, ny), indexing='ij'); Z = np.zeros_like(X)
    for i in range(nx):
        for j in range(ny): Z[i, j] = 1.1 * mn.fractal(Vector((X[i, j] * .22, Y[i, j] * .22, 3)), 1, 2, 4) + .9 * (abs(X[i, j]) / 10) ** 2.2 - .35
    alto = lambda x, y: Z[int(np.clip((x + 12) / 24 * (nx - 1), 0, nx - 1)), int(np.clip((y + 4) / 11 * (ny - 1), 0, ny - 1))]; su, sb = mat('suelo', Roughness=.95); ruido_mat(su, sb, 'Base Color', 2.2, '#10180f', TEMA[3], 8); relieve_mat(su, sb, 9, .8, .1, 8); rejilla(np.stack([X, Y, Z], 2), su)
    ps = []                                                       # pasto y musgo
    for _ in range(5200):
        x, y = rng.uniform(-11, 11), rng.uniform(-3.4, 6.5); z = alto(x, y); h = rng.uniform(.18, .62) * (1.35 if rng.random() > .9 else 1); a = rng.random() * 6.28; d = rng.uniform(.05, .3)
        ps.append([(x + math.cos(a) * d * t * t, y + math.sin(a) * d * t * t, z + h * t, 1 - t * .85) for t in (0, .35, .7, 1)])
    hilos(ps, .022, hoja_mat(TEMA[2], TEMA[3]), 1)

    def hongo(x, y, r, h, inc=.0, lad=0.0, t=0):
        g = som[t % 2]; z = alto(x, y) - .1; pc = [(0, .78 * r), (.35 * r, .74 * r), (.72 * r, .50 * r), (.96 * r, .16 * r), (1.0 * r, .0), (.93 * r, -.05 * r)] if t != 1 else [(0, 1.05 * r), (.25 * r, .92 * r), (.48 * r, .58 * r), (.80 * r, .18 * r), (1.0 * r, -.02 * r), (.93 * r, -.07 * r)]
        tp = np.array([x + inc * h, y + lad * h, z + h]); rot = (-.34 - lad * .6 if r > .7 else -.12, inc * .6, 0); o = torno(pc, g, 64, 7); pone(o, tp, rot)
        u, ub = mat('laminas', Base_Color=col(TEMA[1]), Roughness=.6, Emission_Color=col(TEMA[1]), Emission_Strength=1.7); k = 44; P = np.zeros((k * 2, 8, 3))
        for i in range(k * 2):
            for j, s in enumerate(np.linspace(.12, .94, 8)): a = i * math.pi / k; P[i, j] = (s * r * math.cos(a), s * r * math.sin(a), -.05 * r - (.10 * r * math.sin(s * 3.1) if i % 2 else .015 * r) + .22 * r * (1 - s))
        o = rejilla(P, u, 'l', True, False, False); pone(o, tp, rot); pi, pb = mat('pie', Base_Color=col('#f4ead2'), Roughness=.6, Emission_Color=col(TEMA[1]), Emission_Strength=.28, Subsurface_Weight=.0)
        c = cm([(x, y, z), (x + inc * h * .15, y, z + h * .35), (x + inc * h * .55, y + lad * h * .5, z + h * .7), tuple(tp + np.array([0, 0, .12 * r]))], 40); tubo(c, .17 * r, pi, radios=np.interp(np.linspace(0, 1, len(c)), [0, .12, .5, 1], [1.7, 1.25, .9, .85]))
        for _ in range(int(9 + r * 5)):                           # pecas
            a, s = rng.random() * 6.28, rng.uniform(.2, .88); zz = np.interp(s * r, [p[0] for p in pc[:5]], [p[1] for p in pc[:5]]); v = Euler(rot).to_matrix() @ Vector((s * r * math.cos(a), s * r * math.sin(a), zz)); esfera(tuple(tp + np.array(v)), rng.uniform(.03, .07) * r, pecas, 12, (1, 1, .45))
    pecas = brilla('#ffffff', .5, '#ffffff'); som = []
    for cc, ff in ((TEMA[0], .62), (TEMA[1], .5)):
        m, b = mat('sombrero', Roughness=.24, Coat_Weight=.5); nt = m.node_tree; tc = nt.nodes.new('ShaderNodeTexCoord'); se = nt.nodes.new('ShaderNodeSeparateXYZ'); r = nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(tc.outputs['Generated'], se.inputs[0]); nt.links.new(se.outputs['Z'], r.inputs[0]); e = r.color_ramp.elements; k = col(cc); e[0].position = 0; e[0].color = k; e[1].position = 1; e[1].color = tuple(v * .12 for v in k[:3]) + (1,); n_ = e.new(.35); n_.color = tuple(v * .46 for v in k[:3]) + (1,)
        nt.links.new(r.outputs[0], b.inputs['Base Color']); nt.links.new(r.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = ff; som.append(m)
    for a in ((-5.6, 1.4, 1.75, 4.3, .10, -.05, 0), (-7.6, .4, 1.15, 2.7, -.18, -.1, 0), (-3.5, .2, 1.0, 2.2, .22, -.1, 1), (-4.5, -1.1, .62, 1.25, .1, -.15, 0), (-6.3, -1.3, .5, .95, -.2, -.1, 1), (-9.2, 1.9, 1.3, 3.4, -.06, 0, 1), (-1.9, -.6, .45, .9, .1, -.1, 0), (5.9, 1.6, 1.5, 3.5, -.10, -.05, 1), (7.8, .5, 1.25, 2.5, .16, -.1, 0), (4.1, .1, .85, 1.7, -.2, -.1, 0), (5.2, -1.2, .55, 1.05, .15, -.1, 1), (9.3, 1.6, 1.0, 3.2, .05, 0, 0), (2.5, -.7, .42, .8, -.1, -.1, 1), (6.9, -1.5, .46, .8, .2, -.1, 0)): hongo(*a)
    fm = hoja_mat(TEMA[2], TEMA[3]); fh = hoja(fm, .5, .32, .15, .8, 8, 5); L = []           # helechos
    for x, y, e in ((-10.0, .2, 1.4), (-2.4, 1.9, 1.1), (1.0, 2.6, .9), (3.0, 1.9, 1.1), (10.2, .3, 1.5), (-7.0, 2.6, 1.3), (7.4, 2.8, 1.2), (-.6, 3.2, .8)):
        for k in range(9):
            a = k * .698 + rng.uniform(-.2, .2); z = alto(x, y); l = e * rng.uniform(1.3, 1.9)
            for t in np.linspace(.12, 1, 15):
                p = np.array([x + math.cos(a) * l * .78 * t, y + math.sin(a) * l * .45 * t, z + l * (1.05 * t - .62 * t ** 2.4)])
                for s in (-1, 1): L.append((tuple(p), (s * .35, -.15, a + s * 1.15), e * .72 * math.sin(math.pi * min(.97, t * .86 + .12))))
    reparte(fh, L)
    mundo(TEMA[5], .30); area((0, 9, 4), (0, 0, 1), 12, 620, TEMA[4]); area((0, -6, 11), (0, 0, 0), 8, 300, '#cfdcff'); area((-3, -9, 2.5), (-4, 0, 3), 4, 160, TEMA[1]); camara((0, -26, 4.0), (0, 0, 2.5), lente=42, arriba='Z')
    rinde('%s/bq-hongos-%s.png' % (TMP, color), 1500 * esc, 720 * esc, 72); webp('%s/bq-hongos-%s.png' % (TMP, color), '%s/bosque-hongos-%s.webp' % (ARTE, color), 1200 if esc == 1 else None, None, 76, 80, True)

if q == 'farol':       # farol de hierro con luz adentro, cuelga de una liana
    hi = metal('hierro', '#6f5a3a', .42); relieve_mat(hi, next(n for n in hi.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), 9, .35, .03, 6); lu = brilla('#fff0c0' if color != 'azul' else '#f2fbff', 5.5); nu = brilla(TEMA[1], 1.6)
    v, vb = mat('vidrio', Base_Color=col('#ffffff'), Roughness=.05, Transmission_Weight=1.0, IOR=1.15, Alpha=.16)
    A = [i * math.pi / 3 + math.pi / 6 for i in range(6)]; r0, r1 = .92, 1.22
    for a in A: tubo([(r0 * math.cos(a), r0 * math.sin(a), -1.5), (r1 * math.cos(a), r1 * math.sin(a), 1.1)], .055, hi, suave=False)
    for z, r in ((-1.5, r0), (1.1, r1), (-.2, (r0 + r1) / 2)): tubo([(r * math.cos(a), r * math.sin(a), z) for a in A], .065 if z != -.2 else .032, hi, True, suave=False)
    for i in range(6):
        a, b_ = A[i], A[(i + 1) % 6]; malla('v', [(r0 * math.cos(a), r0 * math.sin(a), -1.5), (r0 * math.cos(b_), r0 * math.sin(b_), -1.5), (r1 * math.cos(b_), r1 * math.sin(b_), 1.1), (r1 * math.cos(a), r1 * math.sin(a), 1.1)], [(0, 1, 2, 3)], v, False)
        mx, my = (math.cos(a) + math.cos(b_)) / 2, (math.sin(a) + math.sin(b_)) / 2; g = [(p[0], p[1]) for p in roleo(-.02, .78, -1.1, 1.25, .9, 1)]
        for s in (-1, 1): tubo([(r1 * .985 * mx - s * x * my * 1.15, r1 * .985 * my + s * x * mx * 1.15, z) for x, z in g], .026, hi)
    o = torno([(1.42, 1.10), (1.40, 1.20), (1.12, 1.42), (.72, 1.78), (.42, 2.05), (.30, 2.20), (.36, 2.30), (.20, 2.42), (0.02, 2.48)], hi, 6, 8, False); o = torno([(.95, -1.5), (1.02, -1.60), (.72, -1.78), (.34, -1.92), (.16, -2.1), (.20, -2.2), (.02, -2.34)], hi, 6, 8, False)
    tubo([(.34 * math.cos(t), 0, 2.78 + .34 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 30, endpoint=False)], .055, hi, True)
    esfera((0, 0, -.25), .30, lu, 32); torno([(.0, -1.45), (.36, -1.42), (.40, -1.1), (.38, -.85), (.0, -.82)], mat('cera', Base_Color=col('#fff2d6'), Roughness=.5, Emission_Color=col(TEMA[1]), Emission_Strength=.5)[0], 32, 5)
    for _ in range(26): w = rng.normal(size=3) * .42; esfera((w[0], w[1], -.1 + w[2] * 1.2), .022 + .02 * rng.random(), nu, 10)
    hm = hoja_mat(TEMA[2], TEMA[3]); L = []; lm = corteza('#3a4a30', TEMA[3]); li = cm([(-.5, .1, 6.4), (.2, .2, 5.0), (-.1, .1, 3.8), (.05, 0, 3.1), (.5, .2, 2.6), (1.1, -.5, 1.9), (1.45, -.7, 1.1), (1.35, -.9, .2)], 90); tubo(li, .05, lm)
    for w in li[::2]: L.append((tuple(w + rng.normal(size=3) * .10), (rng.uniform(.6, 1.9), rng.uniform(-.6, .6), rng.random() * 6.28), rng.uniform(.5, 1.0)))
    for a in np.linspace(0, 6.28, 26): r = rng.uniform(.5, 1.3); L.append(((r * math.cos(a), r * math.sin(a), 2.5 - r * .9 + .1), (rng.uniform(-.5, .5), rng.uniform(.1, .7), a), rng.uniform(.6, 1.1)))
    reparte(hoja(hm, .6, .62, .3, .8, 10, 5), L); mundo(TEMA[5], .35, '#dfeaff'); area((-5, -6, 6), (0, 0, 0), 3, 420, '#dff0ff'); area((5, 3, 2), (0, 0, 0), 4, 520, TEMA[4]); camara((0, -24, 1.6), (0, 0, 1.35), lente=70, arriba='Z'); l = bpy.data.lights.new('p', 'POINT'); l.energy = 60; l.color = col(TEMA[1])[:3]; l.shadow_soft_size = .3; k = bpy.data.objects.new('p', l); bpy.context.collection.objects.link(k); k.location = (0, -.5, 0)
    rinde('%s/bq-farol-%s.png' % (TMP, color), 640 * esc, 1280 * esc, 90); webp('%s/bq-farol-%s.png' % (TMP, color), '%s/bosque-farol-%s.webp' % (ARTE, color), None, 860 if esc == 1 else None, 80, 86, True)

if q == 'guia':        # guia colgante de hojas y campanitas de luz
    hm = hoja_mat(TEMA[2], TEMA[3]); lm = corteza('#3a4a30', TEMA[3]); br = campana(); L = []; f = lambda x: 1.15 * (x / 9) ** 2 * 1.6 - .9 + .18 * math.sin(x * 1.3)
    for k in range(3): tubo([(x, f(x) + .10 * math.sin(x * 2.1 + k * 2), .12 * math.cos(x * 2.1 + k * 2)) for x in np.linspace(-9.6, 9.6, 90)], .05, lm)
    for x in np.linspace(-9.4, 9.4, 210): L.append(((x + rng.normal() * .1, f(x) + rng.normal() * .24, .15 + rng.random() * .3), (rng.uniform(-.7, .7), rng.uniform(-.7, .4), rng.random() * 6.28), rng.uniform(.7, 1.35)))
    for x in np.arange(-8.6, 9, .82):
        l = rng.uniform(.5, 1.7) * (1.15 - abs(x) / 14); p = [(x + .06 * math.sin(t * 6 + x), f(x) - l * t, .35) for t in np.linspace(0, 1, 10)]; tubo(p, .026, lm); o = torno([(0, .0), (.12, -.03), (.17, -.18), (.22, -.34), (.34, -.45)], br, 24, 5); pone(o, (p[-1][0], p[-1][1] + .02, .4), (-math.pi / 2 + .3, 0, rng.uniform(-.2, .2)), rng.uniform(.8, 1.15))
        for t in (.35, .7): L.append(((p[int(t * 9)][0], p[int(t * 9)][1], .42), (rng.uniform(-.5, .5), .3, rng.random() * 6.28), .55))
    reparte(hoja(hm, .62, .56, .3, .8, 10, 5), L); mundo(TEMA[5], .4); area((0, 7, 8), (0, 0, 0), 9, 620, '#dfe9ff'); area((0, -7, 5), (0, 0, 0), 9, 260, TEMA[0]); camara((0, 0, 30), (0, 0, 0), orto=20)
    rinde('%s/bq-guia-%s.png' % (TMP, color), 1400 * esc, 420 * esc, 64); webp('%s/bq-guia-%s.png' % (TMP, color), '%s/bosque-guia-%s.webp' % (ARTE, color), 1000 if esc == 1 else None, None, 76, 80, True)

if q == 'fondo':       # bosque con niebla: mientras mas lejos, mas claro
    sc.view_settings.view_transform = 'Raw'; sc.cycles.max_bounces = 0; sc.render.film_transparent = False; m = bpy.data.materials.new('z'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); cd = nt.nodes.new('ShaderNodeCameraData'); mp = nt.nodes.new('ShaderNodeMapRange'); mp.inputs[1].default_value = 12; mp.inputs[2].default_value = 62; em = nt.nodes.new('ShaderNodeEmission'); ou = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(cd.outputs['View Z Depth'], mp.inputs[0]); nt.links.new(mp.outputs[0], em.inputs[0]); nt.links.new(em.outputs[0], ou.inputs[0]); mundo('#ffffff', 1)
    for i in range(64):
        y = 14 + 46 * (i / 63) ** 1.1; an = y * .62; x = rng.uniform(-an, an); x += math.copysign(max(0, 2.6 + y * .03 - abs(x)), x) if abs(x) < 2.6 + y * .03 else 0; r = rng.uniform(.28, .75); z = [(x + rng.normal() * .5, y, -3)] + [(x + rng.normal() * .55, y, h) for h in np.linspace(3, 34, 7)]
        tronco(z, [r * 2.0, r, r * .85, r * .75, r * .7, r * .6], m, i, 70, 20, 5)
        for _ in range(4):
            h = rng.uniform(5, 24); s = rng.choice([-1, 1]); l = rng.uniform(2, 6); tronco([(x, y, h), (x + s * l * .4, y, h + l * .35), (x + s * l * .8, y, h + l * .42), (x + s * l, y, h + l * .9)], [r * .38, r * .2, r * .12, .03], m, i, 26, 8, 3)
    X = np.linspace(-60, 60, 90); Y = np.linspace(10, 64, 50); rejilla(np.array([[(x, y, -1.9 + .9 * mn.fractal(Vector((x * .12, y * .12, 1)), 1, 2, 3)) for y in Y] for x in X]), m); camara((0, 0, 2.6), (0, 30, 9.5), lente=32, arriba='Z')
    N = 1500; rinde('%s/bq-fondo-z.png' % TMP, N * esc, N * esc, 40)
    from PIL import Image, ImageFilter; from scipy import ndimage as ndi
    z = np.asarray(Image.open('%s/bq-fondo-z.png' % TMP).convert('L').resize((N, N), Image.LANCZOS)).astype(float) / 255; z = np.where(z > .985, 1, z)
    h2 = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float) / 255; yy, xx = np.mgrid[0:N, 0:N] / N; lz = np.exp(-(((xx - .5) / .30) ** 2 + ((yy - .50) / .34) ** 2)); c0, c1, c2 = h2(TEMA[6]), h2(TEMA[5]), h2(TEMA[4]); k = (z ** 1.15)[..., None]
    far = c1 * (.34 + .9 * lz[..., None]) + c2 * (lz ** 2.4)[..., None] * .62; im = c0 * (1 - k) + far * k; a = np.arctan2(xx - .5, yy + .25); ray = ndi.gaussian_filter1d(np.random.default_rng(3).normal(size=720), 5); ray = np.interp((a + 1.2) / 2.4 * 720, np.arange(720), (ray - ray.min()) / np.ptp(ray)); im += (c2 * .17) * (ray ** 1.6 * np.clip(1.1 - yy, 0, 1) * (.25 + lz) * (.3 + .7 * z))[..., None]
    nb = ndi.gaussian_filter(np.random.default_rng(8).normal(size=(N, N)), (16, 90)); nb = (nb - nb.min()) / np.ptp(nb); im += (c1 * .5) * (nb ** 2 * np.exp(-((yy - .80) / .13) ** 2))[..., None]; im = np.clip(im, 0, 1); im += np.random.default_rng(1).normal(size=(N, N, 1)) * .006
    Image.fromarray((np.clip(im, 0, 1) * 255).astype('uint8')).save('%s/bosque-fondo-%s.webp' % (ARTE, color), quality=66, method=6); print('bosque-fondo', os.path.getsize('%s/bosque-fondo-%s.webp' % (ARTE, color)) // 1024, 'KB')
