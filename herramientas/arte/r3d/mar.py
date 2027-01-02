# Arte de "Perla" (XV): concha que se abre, perla, arrecife, medusa y agua con rayos de luz.  Uso: mar.py <valva-f|valva-d|perla|coral|medusa|fondo> <color> [escala]
import sys
from formas import *
from conchas import concha_pts, material_concha, charnela, estrella, PAL
from mathutils import noise as mn

q, color = sys.argv[1], sys.argv[2]; esc = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
TEMA = {  # corales (4), pasto, agua arriba, medio, hondo, luz, concha
    'turquesa': (('#ff7f66', '#ff9fc0', '#ffc861', '#a77fe0'), '#2f9a72', '#37c3c8', '#0c7f95', '#05304d', '#e6fffb', ('#fff6ee', '#ffcdb8', '#f08f80')),
    'lila': (('#b98bff', '#ff97cf', '#86cfff', '#ffb9dc'), '#7a78d0', '#b9a4f0', '#6a52b4', '#21164f', '#fdf3ff', ('#fdf6ff', '#dcc4f2', '#a386d4')),
    'coral': (('#ff6455', '#ffa184', '#ffd08c', '#ea5a88'), '#c77a58', '#ffb79c', '#c65a66', '#4a1538', '#fff4e6', ('#fff8ef', '#ffd6bb', '#ee9a72'))}[color]
COR, PASTO, A0, A1, A2, LUZ, CON = TEMA; sc = limpia(); rng = np.random.default_rng(6)

if q.startswith('valva'):
    f = q.endswith('f')
    if f: m = material_concha(*CON); o = rejilla(concha_pts(260, 110, 19, 1, .50), m); grosor(o, .03); charnela(m)
    else:
        m = material_concha('#ffe9f2' if color != 'coral' else '#fff0dc', '#fbfbff', CON[1], True); b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = .2; b.inputs['Metallic'].default_value = .25; o = rejilla(concha_pts(260, 110, 19, -1, .42), m); grosor(o, .035, 1); charnela(m, 1)
    estudio(.52 if f else .26, fondo='#dfe9f2' if f else '#b9c9dc', f_fondo=.6 if f else .42); area((0, 3.5, 3.5), (0, .4, 0), 2.5, 90 if f else 30, LUZ); camara((0, .47, 12), (0, .47, 0), orto=2.5); rinde('%s/mar-%s-%s.png' % (TMP, q, color), 1150 * esc, 1150 * esc, 72); webp('%s/mar-%s-%s.png' % (TMP, q, color), '%s/mar-%s-%s.webp' % (ARTE, q, color), 820 if esc == 1 else None, None, 78, 86, True)

if q == 'perla':
    m, b = mat('perla', Base_Color=col('#fff6f2'), Roughness=.16, Metallic=.18, Coat_Weight=1.0, Coat_Roughness=.06, Subsurface_Weight=.2); b.inputs['Thin Film Thickness'].default_value = 460; b.inputs['Thin Film IOR'].default_value = 1.5; esfera((0, 0, 0), 1, m, 96); b.inputs['Emission Color'].default_value = col('#ffe9ee'); b.inputs['Emission Strength'].default_value = .20; mundo('#b9b0c6', .7, '#ffffff'); L = [area((-4, 5, 7), (0, 0, 0), 3.4, 330), area((4, -6, 1), (0, 0, 0), 5, 190, '#ffb9cf'), area((6, 4, .5), (0, 0, 0), 4, 150, '#bfe3ff')]
    for l in L: l.data.shape = 'DISK'
    b.inputs['Roughness'].default_value = .24; b.inputs['Coat Roughness'].default_value = .16; camara((0, 0, 12), (0, 0, 0), orto=2.06); rinde('%s/mar-perla.png' % TMP, 420 * esc, 420 * esc, 72); webp('%s/mar-perla.png' % TMP, '%s/mar-perla.webp' % ARTE, 260, 260, 84, 90)

if q == 'coral':       # arrecife de la esquina izquierda, 10 x 13
    def piel(c, c2=None, esc_=22, f=.5, emi=.10, rug=.6):
        m, b = mat('coral', Base_Color=col(c), Roughness=rug, Emission_Color=col(c), Emission_Strength=emi); ruido_mat(m, b, 'Base Color', 1.6, c, c2 or c, 5, 0, .3, .7); relieve_mat(m, b, esc_, f, .05, 3, 'Object', 'VORONOI'); return m

    lote = []

    def junta_ramas(m): hilos(lote, 1.0, m, 4); lote.clear()

    def rama(p, d, l, r, n, m, abre=.55, plano=False, sep=2):
        d = d / np.linalg.norm(d); k = 7; pts = [p]; dd = d.copy()
        for _ in range(k): dd = dd + rng.normal(size=3) * .10 * (np.array([1, 1, .12]) if plano else 1) + np.array([0, .05, 0]); dd /= np.linalg.norm(dd); pts.append(pts[-1] + dd * l / k)
        pts = np.array(pts); R = r * np.linspace(1.15, .82, k + 1); g = dd * r * .8; fin = [] if n else [(*(pts[-1] + g * .45), R[-1] * .9), (*(pts[-1] + g * .8), R[-1] * .6), (*(pts[-1] + g), R[-1] * .12)]; pts = list(pts); lote.append([(*p_, e) for p_, e in zip(pts, R)] + (fin or [(*(pts[-1] + g * .4), R[-1] * .9)]))
        if n:
            for s in np.linspace(-1, 1, sep + (rng.random() > .6)):
                e = np.array([dd[1], -dd[0], 0]) * s * abre + rng.normal(size=3) * (.02 if plano else .26) * np.array([1, 1, .15 if plano else 1]); rama(pts[-1], dd + e, l * rng.uniform(.70, .88), r * .80, n - 1, m, abre, plano, sep)
    a, b_, c, d = COR
    ro, rb = mat('roca', Roughness=.95); ruido_mat(ro, rb, 'Base Color', 1.3, A2, A1, 8); relieve_mat(ro, rb, 3.5, .9, .25, 9)
    for x, y, r, e in ((-.6, -1.2, 2.5, 1), (1.9, -1.5, 1.8, .9), (4.2, -1.7, 1.25, .8), (6.1, -1.9, .9, .7), (-2.4, .6, 2.4, 1.2)):
        u, v = np.meshgrid(np.linspace(0, 2 * np.pi, 80, endpoint=False), np.linspace(0, np.pi, 44), indexing='ij'); P = np.stack([np.cos(u) * np.sin(v), np.cos(v), np.sin(u) * np.sin(v)], 2)
        for i in range(80):
            for j in range(44): P[i, j] *= r * (1 + .32 * mn.fractal(Vector(P[i, j] * 1.4 + x), 1, 2, 5))
        o = rejilla(P, ro, 'roca', True); o.location = (x, y, -.6); o.scale = (1, e, .8)
    m1, m2, m3, m4 = piel(a, '#ffffff', 26, .35), piel(b_, '#ffe3ec', 30, .3), piel(c, '#fff0c8', 18, .5), piel(d, '#ffffff', 20, .4)
    for s in range(3): rama(np.array([-1.5 + s * .5, .9, .3 - s * .3]), np.array([-.25 + .34 * s, 1.0, .1]), 1.75, .27, 4, m1, .62)                       # cuernos grandes
    junta_ramas(m1)
    for s in range(5): rama(np.array([2.6 + (s - 2) * .16, .0, 1.0]), np.array([(s - 2) * .42, 1.0, 0]), .82, .085, 6, m2, .42, True)                       # abanico
    junta_ramas(m2)
    for x, y, r, h in ((-.9, .3, .34, 1.5), (-.2, .15, .42, 2.3), (.55, .0, .36, 1.7), (1.15, -.2, .28, 1.1), (-1.5, .1, .28, .95)):                         # esponjas de tubo
        o = torno([(r * .72, 0), (r * .8, h * .4), (r * 1.0, h * .85), (r * 1.06, h * .98), (r * .96, h * 1.02), (r * .70, h * .96), (r * .5, h * .7), (0.02, h * .55)], m3, 48, 8); pone(o, (x, y, 1.5), (-math.pi / 2 + .16, rng.uniform(-.1, .1), 0))
    u, v = np.meshgrid(np.linspace(0, 2 * np.pi, 260, endpoint=False), np.linspace(0, np.pi, 130), indexing='ij')                                             # cerebro
    P = np.stack([np.cos(u) * np.sin(v), np.cos(v), np.sin(u) * np.sin(v)], 2)
    for i in range(260):
        for j in range(130): w = Vector(P[i, j] * 2.3); k = mn.noise(w * 1.5 + Vector((3, 1, 2))); P[i, j] *= 1.05 * (1 + .075 * math.cos(22 * k + 5 * mn.noise(w * .7)))
    o = rejilla(P, m4, 'cerebro', True); o.location = (3.95, -.55, .9)
    ten, punta = piel(b_, '#ffffff', 40, .1, .16, .4), piel('#ffffff', c, 40, .1, .3, .35)                                                                    # anemona
    pun = []
    for k in range(150):
        z, an = rng.random() * .9 + .1, rng.random() * 6.28; n_ = np.array([math.sqrt(1 - z * z) * math.cos(an), z, math.sqrt(1 - z * z) * math.sin(an)]); p0 = np.array([5.3, -1.2, 1.2]) + n_ * np.array([.5, .28, .5]); l = rng.uniform(.7, 1.15); cur = rng.normal(size=3) * .22; pts = [p0 + n_ * l * t + cur * t * t + np.array([.2 * math.sin(t * 3 + an), 0, 0]) * t for t in np.linspace(0, 1, 7)]; lote.append([(*p_, e) for p_, e in zip(pts, np.linspace(.064, .046, 7))]); gg = (pts[-1] - pts[-2]) / np.linalg.norm(pts[-1] - pts[-2]); pun.append([(*(pts[-1] + gg * d_), e) for d_, e in ((-.03, .04), (.02, .074), (.07, .088), (.12, .074), (.155, .04), (.165, .005))])
    junta_ramas(ten); hilos(pun, 1.0, punta, 4)
    pa, pb = mat('pasto', Base_Color=col(PASTO), Roughness=.5, Emission_Color=col(PASTO), Emission_Strength=.06)                                              # pasto marino
    for k in range(26):
        x = -3.1 + rng.random() * 2.6; h = rng.uniform(4.0, 9.2); f = rng.random() * 6.28; z = rng.uniform(-1.6, .6); w = rng.uniform(.09, .17); t = np.linspace(0, 1, 46); xs = x + .42 * np.sin(t * 5.5 + f) * t + .5 * t * t; P = np.zeros((46, 3, 3))
        for j, s in enumerate((-1, 0, 1)): P[:, j] = np.stack([xs + s * w * np.sin(np.pi * np.clip(t * .94 + .06, 0, 1)) ** .6, h * t, np.full(46, z) + .04 * (s == 0) + .2 * np.sin(t * 4 + f) * s * .2], 1)
        rejilla(P, pa)
    e, eb = mat('estrella', Roughness=.7); ruido_mat(e, eb, 'Base Color', 5, '#d9583a', '#ffb27a'); relieve_mat(e, eb, 17, .9, .05, 5, 'Object', 'VORONOI'); o = estrella(e); pone(o, (2.3, -.75, 2.1), (-.5, .1, .4), .55)
    mundo(A1, .55, LUZ); area((3, 16, 8), (0, 2, 0), 7, 1900, LUZ); area((-7, 4, 9), (0, 2, 0), 5, 420, '#ffffff'); area((9, 3, 5), (2, 1, 0), 4, 420, c); camara((2.6, 4.6, 30), (2.6, 4.6, 0), orto=13)
    rinde('%s/mar-coral-%s.png' % (TMP, color), 1000 * esc, 1300 * esc, 64); webp('%s/mar-coral-%s.png' % (TMP, color), '%s/mar-coral-%s.webp' % (ARTE, color), 760 if esc == 1 else None, None, 74, 80, True)

if q == 'medusa':      # campana transparente que brilla en la orilla
    def gel(c, c2, op0, op1, emi):
        m = bpy.data.materials.new('gel'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); lw = nt.nodes.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value = .42; r = nt.nodes.new('ShaderNodeMapRange'); r.inputs[3].default_value = op0; r.inputs[4].default_value = op1; rc = nt.nodes.new('ShaderNodeValToRGB'); rc.color_ramp.elements[0].color = col(c); rc.color_ramp.elements[1].color = col(c2); em = nt.nodes.new('ShaderNodeEmission'); em.inputs[1].default_value = emi; gl = nt.nodes.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = .16; ad = nt.nodes.new('ShaderNodeMixShader'); ad.inputs[0].default_value = .14; tr = nt.nodes.new('ShaderNodeBsdfTransparent'); mx = nt.nodes.new('ShaderNodeMixShader'); ou = nt.nodes.new('ShaderNodeOutputMaterial'); L = nt.links.new
        L(lw.outputs['Facing'], r.inputs[0]); L(lw.outputs['Facing'], rc.inputs[0]); L(rc.outputs[0], em.inputs[0]); L(em.outputs[0], ad.inputs[1]); L(gl.outputs[0], ad.inputs[2]); L(r.outputs[0], mx.inputs[0]); L(tr.outputs[0], mx.inputs[1]); L(ad.outputs[0], mx.inputs[2]); L(mx.outputs[0], ou.inputs[0]); return m
    sc.cycles.transparent_max_bounces = 40; m1 = gel(COR[1], LUZ, .16, .92, .95); m2 = gel(COR[0], COR[1], .5, .95, .9); m3 = gel(COR[1], LUZ, .35, .8, .9); nu, nv = 220, 70; P = np.zeros((nu, nv, 3))
    pr = cm([(0, 1.5), (.55, 1.42), (1.12, 1.08), (1.48, .52), (1.60, -.05), (1.52, -.42), (1.40, -.55)], nv); pr = pr[np.linspace(0, len(pr) - 1, nv).astype(int)]
    for i, a in enumerate(np.linspace(0, 2 * np.pi, nu, endpoint=False)):
        k = np.clip((np.arange(nv) / nv - .55) / .45, 0, 1); r = pr[:, 0] * (1 + .045 * np.cos(a * 16) * k ** 1.5); P[i] = np.stack([r * math.cos(a), pr[:, 1] - .10 * np.abs(np.cos(a * 8)) * k ** 3, r * math.sin(a)], 1)
    rejilla(P, m1, 'campana', True); o = torno([(0, 1.05), (.5, .98), (.85, .66), (.98, .2), (.9, -.1)], m2, 64, 8); o.rotation_euler = (-math.pi / 2, 0, 0); o.scale = (1, 1, 1)
    for k in range(4):
        a = k * math.pi / 2 + .5; esfera((.48 * math.cos(a), .62, .48 * math.sin(a)), .26, m2, 24, (1, .5, 1))
    for k in range(30):                                            # hilos de la orilla
        a = k / 30 * 2 * np.pi; l = rng.uniform(3.2, 6.4); f = rng.random() * 6.28; t = np.linspace(0, 1, 40); pts = np.stack([1.42 * math.cos(a) * (1 - .25 * t) + .36 * np.sin(t * 6 + f) * t, -.5 - l * t, 1.42 * math.sin(a) * (1 - .25 * t) + .3 * np.cos(t * 5 + f) * t], 1); tubo(pts, .022, m3, res=2, radios=np.linspace(1.3, .35, 40))
    for k in range(7):                                             # brazos de encaje
        a = k / 7 * 2 * np.pi; l = rng.uniform(2.6, 4.2); f = rng.random() * 6.28; n_ = 90; t = np.linspace(0, 1, n_); cx, cz = .34 * math.cos(a) + .34 * np.sin(t * 4.5 + f) * t, .34 * math.sin(a) + .3 * np.cos(t * 4 + f) * t; w = .27 * np.sin(np.pi * np.clip(t * .9 + .1, 0, 1)) ** .7; P = np.zeros((n_, 7, 3))
        for j, s in enumerate(np.linspace(-1, 1, 7)): on = .13 * np.sin(t * 46 + f) * abs(s); P[:, j] = np.stack([cx + s * w * math.cos(a + 1.2) + on, .2 - l * t, cz + s * w * math.sin(a + 1.2) + on], 1)
        rejilla(P, m2, 'brazo')
    mundo(A1, .5, '#ffffff'); area((-4, 7, 7), (0, 0, 0), 4, 420, LUZ); camara((0, -2.2, 24), (0, -2.35, 0), orto=8.6, arriba='Y'); bpy.context.scene.camera.location.y = 1.2; bpy.context.scene.camera.rotation_euler = (Vector((0, -2.35, 0)) - bpy.context.scene.camera.location).to_track_quat('-Z', 'Y').to_matrix().to_3x3().to_quaternion().__matmul__(Euler((0, 0, math.pi)).to_quaternion()).to_euler()
    rinde('%s/mar-medusa-%s.png' % (TMP, color), 560 * esc, 980 * esc, 90); webp('%s/mar-medusa-%s.png' % (TMP, color), '%s/mar-medusa-%s.webp' % (ARTE, color), 360 if esc == 1 else None, None, 80, 84, True)

if q == 'fondo':       # bajo el agua: superficie brillante arriba y rayos que bajan
    from PIL import Image; from scipy import ndimage as ndi
    W, H = 1100, 1500; h2 = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float) / 255; yy, xx = np.mgrid[0:H, 0:W]; y = yy / H; x = xx / W - .5; g = lambda s, sg, n: ndi.gaussian_filter(np.random.default_rng(s).normal(size=(n, n)), sg, mode='wrap')
    t = y[..., None]; im = np.where(t < .42, h2(A0) + (h2(A1) - h2(A0)) * (t / .42) ** .8, h2(A1) + (h2(A2) - h2(A1)) * ((t - .42) / .58) ** .9)
    n = 900; c = sum(np.abs(k := (g(s, sg, n) / g(s, sg, n).std())) ** -.55 * p for s, sg, p in ((1, 26, .6), (2, 15, .4))); c = np.clip((c - np.percentile(c, 55)) / (np.percentile(c, 99.3) - np.percentile(c, 55)), 0, 1)
    d = 1 / (y * 3.0 + .10); u = (x * d * 620 + 450) % n; v = (d * 560) % n; sup = ndi.map_coordinates(c, [v, u], order=1, mode='wrap') * np.exp(-(y / .17) ** 1.5); sup = ndi.gaussian_filter(sup, (1.2, 2.2)); im += sup[..., None] * (h2(LUZ) * .62)
    a = np.arctan2(x - .06, y + .42); r = ndi.gaussian_filter1d(np.random.default_rng(5).normal(size=1400), 9); r2 = ndi.gaussian_filter1d(np.random.default_rng(9).normal(size=1400), 26); r = (r - r.min()) / np.ptp(r); r2 = (r2 - r2.min()) / np.ptp(r2); R = np.interp((a + 1) / 2 * 1400, np.arange(1400), r ** 2.2 * .6 + r2 ** 2 * .7); im += (R * np.exp(-(y / .62) ** 1.7) * (1 - np.exp(-(y / .05) ** 2)) * np.exp(-(x / .52) ** 2))[..., None] * (h2(LUZ) * .40 + h2(A0) * .12)
    p = ndi.gaussian_filter((np.random.default_rng(7).random((H, W)) > .99975).astype(float), 1.5); im += (p / p.max())[..., None] * .22; im += np.random.default_rng(1).normal(size=(H, W, 1)) * .006
    Image.fromarray((np.clip(im, 0, 1) * 255).astype('uint8')).save('%s/mar-fondo-%s.webp' % (ARTE, color), quality=70, method=6); print('mar-fondo', os.path.getsize('%s/mar-fondo-%s.webp' % (ARTE, color)) // 1024, 'KB')
