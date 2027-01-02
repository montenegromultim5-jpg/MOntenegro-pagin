# Arte de "Espacio" (cumpleanos infantil): astronauta de juguete con el casco abierto para la foto, cohete, planetas, suelo de luna y bandera.
# Uso: espacio.py <astronauta|visor|cohete|flama|nube|anillo|crater|mundo|luna|bandera> <azul|morado|dia|x> [escala]
import sys, math
import numpy as np
from formas import *

q, color = sys.argv[1], sys.argv[2]; esc = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
A1, A2 = {'azul': ('#ff6a12', '#ffc22e'), 'morado': ('#ff3f93', '#49e0c0'), 'dia': ('#ee3b34', '#2b8fe0')}.get(color, ('#ff6a12', '#ffc22e'))
sc = limpia(); rng = np.random.default_rng(4)


def vinil(nombre, c, rug=.34, sss=.0, barniz=.35):
    """Plastico de juguete: liso, con brillo suave."""
    return mat(nombre, Base_Color=col(c), Roughness=rug, Coat_Weight=barniz, Coat_Roughness=.16, Subsurface_Weight=sss)[0]


def luces(f=1.0, relleno='#b9c2ff', borde='#8fb2ff', fondo='#5a5f9a'):
    mundo(fondo, .62, '#f3f5ff'); area((-6, 7, 9), (0, 0, 0), 5, 1050 * f, '#fff4e4'); area((8, 2, -3), (0, 0, 0), 4, 620 * f, borde); area((5, -6, 8), (0, 0, 0), 6, 230 * f, relleno)


def enpie(o):
    """Las piezas de torno crecen en Z: las para sobre Y."""
    o.rotation_euler = (-math.pi / 2, 0, 0); return o


def aro(c, R, r, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(location=c, rotation=rot, major_radius=R, minor_radius=r, major_segments=96, minor_segments=20); o = bpy.context.object; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o


# --- Casco: bola con una ventana redondeada al frente
CC, CR, CE = np.array([0, 1.12, 0]), 1.62, np.array([1.10, .99, .98])
def ventana(n=160, k=1.0):
    t = np.linspace(0, 2 * np.pi, n, endpoint=False); x = .86 * k * np.sign(np.cos(t)) * np.abs(np.cos(t)) ** (2 / 2.5); y = .70 * k * np.sign(np.sin(t)) * np.abs(np.sin(t)) ** (2 / 2.5) - .03; return np.hypot(x, y), np.arctan2(y, x)
def encasco(al, ps, R=CR): return CC + R * CE * np.stack([np.sin(al) * np.cos(ps), np.sin(al) * np.sin(ps), np.cos(al)], -1)


def astronauta(visor=False):
    bl = vinil('blanco', '#f4f4fa', .40, .06); gr = vinil('gris', '#aeb5cc', .42); ac = vinil('acento', A1); a2 = vinil('acento2', A2); os_, _ = mat('oscuro', Base_Color=col('#23264a'), Roughness=.35)
    ah, ps = ventana(); s = np.linspace(0, 1, 60)
    if visor:
        g, _ = mat('vidrio', Base_Color=col('#000000'), Roughness=.045, Specular_IOR_Level=.9); u = np.linspace(0.001, 1, 50); return rejilla(np.stack([encasco(ah * k, ps, CR * .985) for k in u]), g, cierra_v=True)
    rejilla(np.stack([encasco(ah + (math.pi - ah) * k, ps) for k in s]), bl, cierra_v=True)
    tubo(encasco(ah - .01, ps, CR * 1.005), .135, gr, True, 10); tubo(encasco(ah - .075, ps, CR * .99), .075, a2, True, 8)
    ho = bpy.data.materials.new('hueco'); ho.use_nodes = True; nt = ho.node_tree; h = nt.nodes.new('ShaderNodeHoldout'); nt.links.new(h.outputs[0], next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL').inputs[0])
    b = encasco(ah - .03, ps, CR * .97); malla('hueco', b, [tuple(range(len(b)))], ho, False)
    for sx in (-1, 1):      # audifonos y antena
        cilindro((sx * 1.80, 1.12, -.02), .46, .30, ac, 64, (0, math.pi / 2, 0), .10); cilindro((sx * 1.96, 1.12, -.02), .24, .12, a2, 48, (0, math.pi / 2, 0), .04)
    tubo([(1.90, 1.45, -.05), (2.02, 2.05, -.05), (2.06, 2.62, -.05)], .045, gr, res=8); esfera((2.07, 2.74, -.05), .15, a2)
    # cuerpo
    esfera((0, -1.30, -.05), 1.0, bl, 64, (1.02, 1.05, .80)); aro((0, -.44, -.02), .86, .16, gr, (math.pi / 2, 0, 0)); aro((0, -1.86, -.05), .86, .10, a2, (math.pi / 2, 0, 0))
    caja((0, -1.25, .74), (.92, .66, .22), gr, .09, (-.06, 0, 0)); caja((0, -1.25, .80), (.78, .52, .20), vinil('panel', '#e9ecf7'), .07, (-.06, 0, 0))
    for i, (x, c) in enumerate(((-.24, A1), (0, '#35c98a'), (.24, A2))): esfera((x, -1.13, .90), .095, vinil('b%d' % i, c, .2), 32, (1, 1, .6))
    caja((0, -1.38, .90), (.56, .12, .05), os_, .02, (-.06, 0, 0)); caja((0, -1.15, -.85), (1.75, 1.55, .62), gr, .22)
    def miembro(pts, r0, r1, m, aros=()):
        c = cm(pts, 40); n = len(c); rr = np.linspace(r0, r1, n); tubo(c, 1.0, m, res=14, radios=rr)
        for u in aros:
            i = int(u * (n - 1)); T = c[min(i + 1, n - 1)] - c[max(i - 1, 0)]; o = aro(tuple(c[i]), rr[i] * 1.0, .075, gr); o.rotation_euler = Vector(T).to_track_quat('Z', 'Y').to_euler()
    miembro([(-.78, -.92, .05), (-1.35, -.86, .18), (-1.88, -.42, .34), (-2.10, .06, .44)], .36, .33, bl, (.34, .58)); miembro([(.80, -.95, .05), (1.28, -1.28, .22), (1.52, -1.78, .44)], .36, .33, bl, (.35, .62))
    o = aro((-2.11, .06, .44), .30, .11, ac); o.rotation_euler = Vector((-.24, .9, .2)).to_track_quat('Z', 'Y').to_euler(); o = aro((1.53, -1.82, .45), .30, .11, ac); o.rotation_euler = Vector((.24, -.9, .3)).to_track_quat('Z', 'Y').to_euler()
    gl = vinil('guante', A1); esfera((-2.16, .42, .50), .37, gl, 48, (1, 1.02, .82)); esfera((1.62, -2.14, .58), .37, gl, 48, (1, .98, .86))
    for a, l in ((152, .50), (122, .56), (94, .56), (66, .50)):      # dedos de la mano que saluda
        d = np.array([math.cos(math.radians(a)), math.sin(math.radians(a)), .04]); tubo([np.array([-2.16, .44, .50]) + d * .2, np.array([-2.16, .44, .50]) + d * l], .125, gl, res=10); esfera(tuple(np.array([-2.16, .44, .50]) + d * l), .125, gl, 24)
    tubo([(-1.95, .36, .58), (-1.72, .52, .66)], .12, gl, res=10); esfera((-1.72, .52, .66), .12, gl, 24)
    for sx, pts in ((-1, [(-.42, -2.00, .0), (-.55, -2.50, .10), (-.62, -2.98, .02)]), (1, [(.42, -2.00, .0), (.60, -2.42, .26), (.80, -2.84, .12)])):
        miembro(pts, .42, .38, bl, (.55,)); p = np.array(pts[-1]); o = aro(tuple(p + [0, -.06, 0]), .36, .10, gr, (math.pi / 2, 0, 0)); esfera(tuple(p + [sx * .05, -.34, .16]), .46, ac, 48, (.96, .74, 1.24)); esfera(tuple(p + [sx * .05, -.56, .18]), .44, os_, 48, (1.0, .34, 1.28))
    tubo(cm([(-.38, -1.0, .78), (-.86, -.70, .72), (-1.06, -.98, .1), (-.80, -1.25, -.5)], 40), .085, a2, res=8); tubo(cm([(.38, -1.0, .78), (.86, -.70, .72), (1.06, -.98, .1), (.80, -1.25, -.5)], 40), .085, a2, res=8)


CAM = dict(loc=(0, -.20, 30), mira=(0, -.20, 0), orto=7.3)
if q == 'astronauta':
    astronauta(); luces(); camara(**CAM); n = 'es-astro-%s' % color; rinde('%s/%s.png' % (TMP, n), 900 * esc, 1120 * esc, 96); webp('%s/%s.png' % (TMP, n), '%s/espacio-astronauta-%s.webp' % (ARTE, color), round(640 * (1 if esc == 1 else esc)), None, 84, 90)

if q == 'visor':          # solo los reflejos del vidrio: lo negro queda transparente
    astronauta(True); mundo('#05060f', .5, '#27306a'); area((-5.4, 6.6, 7), (0, 1, 0), 15, 11000, '#ffffff', 7.5); area((-9.6, .6, 9), (0, 1, 0), 4.6, 2500, '#ffffff', 4.2); area((9.5, -3.6, 4), (0, 1, 0), 3.4, 2600, '#9db6ff', 21)
    o = esfera((6.5, 6.5, 11), 1.5, mat('p', Base_Color=(0, 0, 0, 1), Emission_Color=col('#ffb25a'), Emission_Strength=.55)[0]); o.visible_camera = False
    camara(**CAM); rinde(TMP + '/es-visor.png', 900 * esc, 1120 * esc, 80)
    from PIL import Image
    a = np.asarray(Image.open(TMP + '/es-visor.png').convert('RGBA')).astype(float); al = a[..., 3] / 255; L = np.clip(a[..., :3].max(-1) / 255 - .03, 0, 1) * al; c = np.clip(a[..., :3] / np.maximum(a[..., :3].max(-1), 1)[..., None], 0, 1) * 255
    Image.fromarray(np.dstack([c, L * 255]).round().astype('uint8'), 'RGBA').save(TMP + '/es-visor2.png'); webp(TMP + '/es-visor2.png', ARTE + '/espacio-visor.webp', round(640 * (1 if esc == 1 else esc)), None, 70, 80)

if q == 'cohete':
    bl = vinil('blanco', '#f6f6fb', .30, .05, .6); ac = vinil('acento', A1, .26, 0, .7); a2 = vinil('acento2', A2, .26, 0, .7); gr = metal('tobera', '#8a90a8', .34); cu, _ = mat('vidrio', Base_Color=col('#123a86'), Roughness=.05, Coat_Weight=1.0)
    P = lambda z: np.interp(z, np.linspace(-2.35, 2.55, 15), [.62, .80, .95, 1.06, 1.13, 1.16, 1.15, 1.10, 1.02, .91, .77, .61, .44, .25, .05])
    def tramo(z0, z1, m, k=1.0): z = np.linspace(z0, z1, 40); pr = np.stack([P(z) * k, z], 1); return enpie(torno(pr, m, 128, recto=True))
    tramo(-2.35, 1.22, bl); tramo(1.22, 2.55, ac, 1.012); tramo(1.10, 1.26, a2, 1.05); tramo(-1.56, -1.20, a2, 1.018); tramo(-2.42, -2.16, gr, 1.05)
    enpie(torno([(.62, -2.35), (.50, -2.50), (.62, -2.78), (.74, -2.98), (.66, -2.98), (.44, -2.5)], gr, 96)); esfera((0, 2.60, 0), .13, a2)
    aro((0, .38, 1.06), .50, .115, a2, (.04, 0, 0)); esfera((0, .38, .99), .48, cu, 64, (1, 1, .30))
    for k in range(14):       # remaches
        a = k / 14 * 2 * math.pi; r = P(-1.02) * 1.0; esfera((r * math.sin(a), -1.02, r * math.cos(a)), .050, gr, 16)
    for a in (-90, 90, 0):    # aletas
        t = np.linspace(0, 1, 40); al = np.stack([np.interp(t, [0, .25, .6, 1], [0, .55, 1.02, 1.12]), np.interp(t, [0, .25, .6, 1], [-.35, -.95, -1.85, -2.95])], 1); ba = np.stack([np.interp(t, [0, .5, 1], [1.12, .62, -.28]), np.interp(t, [0, .5, 1], [-2.95, -2.50, -2.10])], 1)
        from shapely.geometry import Polygon
        g = Polygon(np.vstack([cm([(0, -.30), (.52, -.86), (.98, -1.75), (1.14, -2.95)] if a else [(0, -.95), (.30, -1.30), (.62, -1.95), (.80, -2.95)], 40), cm([(1.06 if a else .74, -2.98), (.60 if a else .40, -2.44), (0, -2.16)], 30)])).buffer(.06).buffer(-.02); o = papel(g, 0, ac, .18, .085); o.data.bevel_resolution = 5
        r = math.radians(a); o.rotation_euler = (0, r - math.pi / 2 if a else -math.pi / 2, 0); R = .88; o.location = (R * math.sin(r), 0, R * math.cos(r))
    luces(1.05); camara((0, 2.2, 30), (0, -.16, 0), orto=6.5); sc.camera.rotation_euler.rotate_axis('Z', math.pi); n = 'es-cohete-%s' % color; rinde('%s/%s.png' % (TMP, n), 760 * esc, 1040 * esc, 96); webp('%s/%s.png' % (TMP, n), '%s/espacio-cohete-%s.webp' % (ARTE, color), round(430 * (1 if esc == 1 else esc)), None, 84, 90, recorta=True)

if q == 'flama':
    for k, (c, e, s, z) in enumerate((('#ff4a08', .75, 1.0, 0), ('#ff9a12', 1.0, .74, .5), ('#ffe14a', 1.3, .50, 1.0), ('#fffbe0', 1.7, .28, 1.45))):
        m = mat('f%d' % k, Base_Color=col(c), Roughness=.5, Emission_Color=col(c), Emission_Strength=e * .62)[0]; o = enpie(torno([(0, .02), (.52, -.04), (.86, -.50), (.84, -1.15), (.55, -2.0), (.22, -2.75), (0, -3.15)], m, 96, 10)); o.scale = (s, .35, s); o.location = (0, 0, z)
        for sx in (-1, 1):
            if k < 3: o = enpie(torno([(0, .0), (.30, -.05), (.46, -.45), (.34, -1.1), (.14, -1.7), (0, -2.0)], m, 64, 10)); o.scale = (s, .35, s); o.location = (sx * .62 * s, -.10 * s, z - .1); o.rotation_euler = (-math.pi / 2, sx * -.20, 0)
    mundo('#ffffff', .25); area((-4, 4, 9), (0, -1, 0), 4, 260); camara((0, -1.55, 20), (0, -1.55, 0), orto=3.9); rinde(TMP + '/es-flama.png', 460 * esc, 700 * esc, 48); webp(TMP + '/es-flama.png', ARTE + '/espacio-flama.webp', round(230 * (1 if esc == 1 else esc)), None, 80, 88, recorta=True)

if q == 'nube':           # humo del despegue (y nube del cielo de dia)
    m, _ = mat('humo', Base_Color=col('#fbfaff'), Roughness=.85, Subsurface_Weight=.25); m.node_tree.nodes['Principled BSDF'].inputs['Subsurface Radius'].default_value = (.5, .5, .6); obs = []
    for x, y, r in ((-2.5, -.30, .72), (-1.75, .18, .95), (-.80, .72, 1.18), (.35, .92, 1.28), (1.45, .42, 1.06), (2.32, -.12, .80), (2.95, -.48, .52), (-3.05, -.55, .46), (-1.1, -.42, .92), (.1, -.38, 1.0), (1.2, -.45, .90)): obs.append(esfera((x, y, rng.uniform(-.25, .45)), r, m, 40))
    o = junta(obs); rm = o.modifiers.new('r', 'REMESH'); rm.mode = 'VOXEL'; rm.voxel_size = .055; sm = o.modifiers.new('s', 'SMOOTH'); sm.iterations = 9; sm.factor = .6; bpy.context.view_layer.objects.active = o
    o.data.materials.clear(); o.data.materials.append(m); rm.use_smooth_shade = True; mundo('#8d98de', .55, '#e9ecff'); area((-6, 9, 6), (0, 0, 0), 4, 760, '#fff3e2'); area((6, -4, 4), (0, 0, 0), 4, 120, '#9fb0ff'); camara((0, .12, 20), (0, .12, 0), orto=7.4)
    rinde(TMP + '/es-nube.png', 900 * esc, 520 * esc, 64); webp(TMP + '/es-nube.png', ARTE + '/espacio-nube.webp', round(520 * (1 if esc == 1 else esc)), None, 74, 84, recorta=True)


# --- Planetas: bolas con relieve calculado
def planeta(f, m, R=1.6, n=(300, 600), rot=(0, 0, 0)):
    """f(direcciones) -> altura sobre la bola."""
    t = np.linspace(.0001, math.pi - .0001, n[0]); p = np.linspace(0, 2 * np.pi, n[1], endpoint=False); T, H = np.meshgrid(t, p, indexing='ij'); D = np.stack([np.sin(T) * np.cos(H), np.cos(T), np.sin(T) * np.sin(H)], -1); M = np.array(Euler(rot).to_matrix()); return rejilla(D @ M.T * (R * (1 + f(D)))[..., None], m, 'planeta', False, True)
def crateres(D, lista):
    h = np.zeros(D.shape[:2])
    for c, ro, pr in lista:
        d = np.arccos(np.clip(D @ (np.array(c) / np.linalg.norm(c)), -1, 1)) / ro; h += np.where(d < 1, -pr * (1 - d ** 4) * .9, 0) + pr * .62 * np.exp(-((d - 1.06) / .17) ** 2)
    return h
def al_azar(n, r0, r1, pr, semilla, minz=-.3, o=()):
    g = np.random.default_rng(semilla); o = [(np.array(c) / np.linalg.norm(c), r, k) for c, r, k in o]
    while len(o) < n:
        v = g.normal(size=3); v /= np.linalg.norm(v); r = r0 + (r1 - r0) * g.random() ** 2.2
        if v[2] > minz and all(np.arccos(np.clip(v @ w, -1, 1)) > (r + s) * 1.18 for w, s, _ in o): o.append((v, r, pr * (r / r1) ** .6))
    return o
def bola(n, tam, q_=82): camara((0, 0, 20), (0, 0, 0), orto=tam[1]); k = 900 if n == 'mundo' else 560; rinde('%s/es-%s.png' % (TMP, n), k * esc, k * tam[2] * esc, 90); webp('%s/es-%s.png' % (TMP, n), '%s/espacio-%s.webp' % (ARTE, n), round(tam[0] * (1 if esc == 1 else esc)), None, q_, 88, recorta=True)

if q == 'anillo':
    m, b = mat('bandas', Base_Color=col('#ff9a3d'), Roughness=.42, Coat_Weight=.3, Coat_Roughness=.25); nt = m.node_tree; tc = nt.nodes.new('ShaderNodeTexCoord'); w = nt.nodes.new('ShaderNodeTexWave'); w.wave_type = 'BANDS'; w.bands_direction = 'Y'; w.inputs['Scale'].default_value = .62; w.inputs['Distortion'].default_value = 1.3; w.inputs['Detail'].default_value = 1.2; w.inputs['Detail Scale'].default_value = .9
    r = nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(tc.outputs['Object'], w.inputs['Vector']); nt.links.new(w.outputs[1], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Base Color']); cr = r.color_ramp; cr.elements[0].color = col('#f2722c'); cr.elements[1].color = col('#ffdf9a'); e = cr.elements.new(.45); e.color = col('#ffa94c')
    o = planeta(lambda D: .006 * np.sin(D[..., 1] * 15), m, 1.42); o.rotation_euler = (.42, 0, .36)
    for r0, r1, c in ((1.86, 2.10, '#ffe7bd'), (2.16, 2.46, '#f59ab0'), (2.52, 2.66, '#ffd27a')): a = enpie(torno([(r0, .0), (r0 + .02, .045), (r1 - .02, .045), (r1, 0), (r1 - .02, -.045), (r0 + .02, -.045), (r0, 0)], vinil('ar', c, .4), 160, recto=True)); a.rotation_euler = (-math.pi / 2 + .42, .0, 0); g = bpy.data.objects.new('g', None); bpy.context.collection.objects.link(g); a.parent = g; g.rotation_euler = (0, 0, .36)
    luces(.95, '#ffb9d2', '#8f9dff'); bola('anillo', (420, 5.6, .72))
if q == 'crater':
    m, b = mat('roca', Base_Color=col('#49cfc0'), Roughness=.55, Coat_Weight=.15); L = al_azar(24, .09, .30, .060, 8, o=[((-.30, .32, .9), .44, .075), ((.52, -.36, .78), .33, .065)]); ruido_mat(m, b, escala=1.3, c1='#25a9ad', c2='#7fe9cf', p0=.3, p1=.7); planeta(lambda D: crateres(D, L), m, 1.62); luces(.95, '#9ff0ff', '#a78bff'); bola('crater', (300, 3.5, 1))
if q == 'mundo':
    from mathutils import noise
    def tierra(D): return np.array([[sum(noise.noise(Vector((d * 1.35 * 2 ** k + 3.1 + k).tolist())) * .5 ** k for k in range(4)) for d in fila] for fila in D])
    n = (180, 360); t = np.linspace(.0001, math.pi - .0001, n[0]); p = np.linspace(0, 2 * np.pi, n[1], endpoint=False); T, H = np.meshgrid(t, p, indexing='ij'); D = np.stack([np.sin(T) * np.cos(H), np.cos(T), np.sin(T) * np.sin(H)], -1); h = tierra(D); u = np.clip((h - .05) / .05, 0, 1); u = u * u * (3 - 2 * u)
    esfera((0, 0, 0), 1.60, vinil('mar', '#2c86e8', .46, 0, .12), 128); rejilla(D * (1.57 + .10 * u)[..., None], vinil('tierra', '#7bd35a', .5, 0, .1), 'tierra', False, True); nb, _ = mat('nubes', Base_Color=col('#ffffff'), Roughness=.8)
    for a, e, s in ((-50, 42, 1), (30, 12, 1.1), (-15, -38, .9), (62, 50, .7), (-78, -8, .8)):
        a, e = math.radians(a), math.radians(e); c = np.array([math.sin(a) * math.cos(e), math.sin(e), math.cos(a) * math.cos(e)]) * 1.80; U = np.array([math.cos(a), 0, -math.sin(a)])
        for d, r in ((-.26, .13), (-.08, .19), (.13, .16), (.29, .10)): esfera(tuple(c + U * d * s), r * s, nb, 24)
    luces(.95, '#a9c8ff', '#8fa0ff'); bola('mundo', (760, 3.75, 1), 78)

if q == 'luna':           # suelo de luna con crateres, para la orilla de abajo
    n = (420, 900); z = np.linspace(7.5, -11, n[0]); x = np.linspace(-12, 12, n[1]); Z, X = np.meshgrid(z, x, indexing='ij'); g = np.random.default_rng(11); H = -(X ** 2) / 95 - np.clip(-Z - 2, 0, None) ** 2 / 40; cs = [(-5.6, 1.2, 1.5), (3.9, 2.6, 1.15), (.2, -.9, 1.7), (7.6, -.6, 1.3), (-9.3, -1.6, 1.2), (-1.9, 4.6, .8)]
    while len(cs) < 46:
        c = (g.uniform(-12, 12), g.uniform(-8, 7), .16 + .75 * g.random() ** 2.4)
        if all(math.hypot(c[0] - a[0], c[1] - a[1]) > (c[2] + a[2]) * 1.15 for a in cs): cs.append(c)
    for a, b_, r in cs: d = np.hypot(X - a, Z - b_) / r; k = .17 * r ** .8; H += np.where(d < 1, -k * (1 - d ** 4), 0) + k * .75 * np.exp(-((d - 1.07) / .17) ** 2)
    from scipy.ndimage import gaussian_filter as G
    H += G(g.normal(size=H.shape), 9) * .55 + G(g.normal(size=H.shape), 30) * 2.2; m, b = mat('luna', Base_Color=col('#cfd0e6'), Roughness=.75); ruido_mat(m, b, escala=.5, c1='#b4b5d6', c2='#e6e4f2', p0=.35, p1=.65); rejilla(np.stack([X, H, Z], -1), m)
    mundo('#5560b0', .55, '#aab4ff'); area((-24, 17, 7), (0, 0, 0), 8, 9500, '#fff0da'); area((10, 5, -10), (0, 0, 0), 6, 700, '#8fa6ff'); camara((0, 4.0, 15.5), (0, .28, 0), lente=46); sc.camera.rotation_euler.rotate_axis('Z', math.pi)
    rinde(TMP + '/es-luna.png', 1500 * esc, 480 * esc, 80); webp(TMP + '/es-luna.png', ARTE + '/espacio-luna.webp', round(1300 * (1 if esc == 1 else esc)), None, 66, 80)

if q == 'bandera':
    u = np.linspace(0, 1, 60); v = np.linspace(-1, 1, 40); P = np.stack([np.stack([2.5 * u, np.full(60, .80 * k) - .05 * u * np.sin(u * 5), .16 * np.sin(u * 7.0 + k * .5) * np.minimum(1, u * 3)], 1) for k in v], 1); o = rejilla(P, vinil('tela', A1, .6, 0, 0)); grosor(o, .035); pone(o, (.05, 1.3, 0)); pa = metal('palo', '#d9dce8', .3); cilindro((0, -.2, 0), .065, 4.9, pa, 32, (math.pi / 2, 0, 0)); esfera((0, 2.3, 0), .13, vinil('bolita', A2))
    luces(.9); camara((1.2, 0, 20), (1.2, 0, 0), orto=5.2); n = 'es-bandera-%s' % color; rinde('%s/%s.png' % (TMP, n), 560 * esc, 860 * esc, 64); webp('%s/%s.png' % (TMP, n), '%s/espacio-bandera-%s.webp' % (ARTE, color), round(260 * (1 if esc == 1 else esc)), None, 80, 88, recorta=True)
