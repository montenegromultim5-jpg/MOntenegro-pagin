"""Boda "Hacienda": fachada con arco de cantera, hoja del porton, patio con arcos y bugambilias. Uso: python hacienda.py <pieza> [color] [escala]
piezas: muro patio hoja bugambilia farol"""
import random
import sys
from base import *

C = {   # muro, zocalo, flores, luz del sol, cielo de relleno, noche
    'atardecer': dict(muro='#d99a55', zoc='#8a3f2a', flor=('#c2185b', '#e0457b', '#a3104a'), sol='#ffc98a', cielo='#a9b6d8', noche=0),
    'rosa': dict(muro='#dc8f86', zoc='#a8505a', flor=('#f4efe6', '#ffffff', '#e9dccb'), sol='#ffd9b0', cielo='#b9c2dd', noche=0),
    'anil': dict(muro='#2d5c9c', zoc='#e9e1cf', flor=('#e0457b', '#f06a98', '#c2185b'), sol='#ffe0b8', cielo='#b6c8e4', noche=0),
    'noche': dict(muro='#c48a52', zoc='#6e3626', flor=('#b01654', '#d13a72', '#8c0f42'), sol='#8fa6e0', cielo='#2b3a78', noche=1),
}
RN = random.Random(3)
REC = (math.radians(90), 0, 0)


def plano2d(formas, prof, m, loc=(0, 0, 0), giro=0, bisel=.0):
    """Muro o piedra parado: contornos (x, z), con huecos, y grueso "prof" hacia atras."""
    c = bpy.data.curves.new('p', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = prof / 2 - bisel; c.bevel_depth = bisel; c.bevel_resolution = 2; c.offset = -bisel
    for f in formas:
        s = c.splines.new('POLY'); s.points.add(len(f) - 1); s.use_cyclic_u = True
        for i, p in enumerate(f): s.points[i].co = (p[0], p[1], 0, 1)
    o = bpy.data.objects.new('p', c); bpy.context.collection.objects.link(o); c.materials.append(m); o.location = loc; o.rotation_euler = (math.radians(90), 0, math.radians(giro)); return o


def arco(cx, z, w, h, n=24):
    """Hueco con medio punto: base en z, parte recta h y medio circulo encima."""
    r = w / 2; return [(cx - r, z), (cx - r, z + h)] + [(cx - r * math.cos(a), z + h + r * math.sin(a)) for a in np.linspace(0, math.pi, n)[1:-1]] + [(cx + r, z + h), (cx + r, z)]


def aplanado(c, oscuro=.82):
    m, b = mat('muro', Roughness=.92); r = np.array(col(c)[:3]); hx = lambda q: '#%02x%02x%02x' % tuple(int(255 * max(0, min(1, v)) ** (1 / 2.2)) for v in q)
    ruido_mat(m, b, escala=.55, c1=hx(r * oscuro), c2=hx(np.clip(r * 1.1, 0, 1)), det=10, dist=.5, p0=.25, p1=.78); relieve_mat(m, b, escala=2.2, fuerza=.35, dist=.05, det=12); return m


def cantera(c1='#a88f78', c2='#d9c4a8'):
    m, b = mat('cantera', Roughness=.9); ruido_mat(m, b, escala=1.7, c1=c1, c2=c2, det=12, dist=.4); relieve_mat(m, b, escala=7, fuerza=.6, dist=.03, det=12); return m


def dovelas(cx, z, w, h, g, prof, m, y, n=11, filas=5):
    """Marco de cantera: piedras de las jambas y dovelas del arco, cada una por separado."""
    r = w / 2; e = .014
    for s in (-1, 1):
        for k in range(filas):
            z0, z1 = z + h * k / filas, z + h * (k + 1) / filas; an = g * (1.16 if k % 2 else 1); x0, x1 = cx + s * r, cx + s * (r + an)
            plano2d([[(min(x0, x1) + e, z0 + e), (max(x0, x1) - e, z0 + e), (max(x0, x1) - e, z1 - e), (min(x0, x1) + e, z1 - e)]], prof, m, (0, y, 0), 0, .022)
    for k in range(n):
        a0, a1 = math.pi * k / n + .008, math.pi * (k + 1) / n - .008; R = r + g * (1.34 if k == n // 2 else 1); t0, t1 = np.linspace(a0, a1, 6), np.linspace(a1, a0, 6)
        plano2d([[(cx - r * math.cos(a) * 1.006, z + h + r * math.sin(a) * 1.006) for a in t0] + [(cx - R * math.cos(a), z + h + R * math.sin(a)) for a in t1]], prof * (1.25 if k == n // 2 else 1), m, (0, y, 0), 0, .022)


def bugambilia(nubes, cols, n=2600, tam=.085, hojas=.42, sem=5):
    """Racimos de bracteas de tres petalos y hojas. nubes: (x, y, z, rx, ry, rz)."""
    r = np.random.default_rng(sem); w = np.array([a[3] * a[5] for a in nubes]); w = w / w.sum()
    for k, c in enumerate(list(cols) + ['#3c6b2f', '#5a8a3a']):
        q = int(n * (hojas / 2 if k >= 3 else (1 - hojas) / 3)); i = r.choice(len(nubes), q, p=w); N = np.array(nubes)[i]; d = r.normal(size=(q, 3)); d /= np.linalg.norm(d, axis=1)[:, None]; f = r.random((q, 1)); f = np.where(r.random((q, 1)) < .2, 1 + .55 * f * f, f ** .5); P = N[:, :3] + d * N[:, 3:6] * f; P[:, 2] -= .22 * (f[:, 0] > 1.02) * r.random(q)
        V, F = [], []; t = tam * (1.15 if k >= 3 else 1)
        for p in P:
            a = r.normal(size=3); a /= np.linalg.norm(a); b = np.cross(a, r.normal(size=3)); b /= np.linalg.norm(b) + 1e-6; u = np.cross(a, b); pet = 3 if k < 3 else 1
            for j in range(pet):
                g = 2 * math.pi * j / 3; x = b * math.cos(g) + u * math.sin(g); y = -b * math.sin(g) + u * math.cos(g); e = t * r.uniform(.8, 1.25); o = len(V)
                V += [p, p + x * e * .55 + y * e * .46 + a * e * .18, p + x * e * 1.18 + a * e * .42, p + x * e * .55 - y * e * .46 + a * e * .18, p + x * e * .6 + a * e * .06]; F += [(o, o + 1, o + 4), (o + 1, o + 2, o + 4), (o + 2, o + 3, o + 4), (o + 3, o, o + 4)]
        m, _ = mat('bug%d' % k, Base_Color=col(c), Roughness=.62, Transmission_Weight=0); _.inputs['Subsurface Weight'].default_value = .18; malla('bug', V, F, m, False)


def losetas(m, b, esc=1.15, c1='#8a6a52', c2='#c9a684', junta='#4a382c'):
    """Piso de losetas de barro con junta."""
    n, r = ruido_mat(m, b, escala=.9, c1=c1, c2=c2, det=10); nt = m.node_tree; k = nt.nodes.new('ShaderNodeTexBrick'); tc = nt.nodes.new('ShaderNodeTexCoord'); bu = nt.nodes.new('ShaderNodeBump'); mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1
    for a, v in (('Scale', esc), ('Mortar Size', .016), ('Mortar Smooth', .3), ('Bias', 0), ('Brick Width', .62), ('Row Height', .62)): k.inputs[a].default_value = v
    k.offset = 0; k.inputs['Color1'].default_value = (1, 1, 1, 1); k.inputs['Color2'].default_value = (.66, .6, .56, 1); k.inputs['Mortar'].default_value = col(junta); bu.inputs['Strength'].default_value = .5; bu.inputs['Distance'].default_value = .02; bu.invert = True
    nt.links.new(tc.outputs['Object'], k.inputs['Vector']); nt.links.new(r.outputs[0], mx.inputs[6]); nt.links.new(k.outputs['Color'], mx.inputs[7]); nt.links.new(mx.outputs[2], b.inputs['Base Color']); nt.links.new(k.outputs['Fac'], bu.inputs['Height']); nt.links.new(bu.outputs[0], b.inputs['Normal'])


def maceta(x, y, z, e=1, n=26, c='#a8552f'):
    m, b = mat('barro', Roughness=.85); ruido_mat(m, b, escala=3, c1='#8a3f22', c2='#c4703f'); P = np.zeros((40, 9, 3))
    for i in range(40):
        a = 2 * math.pi * i / 40
        for j, (r, h) in enumerate(((.0, 0), (.24, 0), (.27, .05), (.36, .42), (.42, .46), (.43, .56), (.37, .57), (.34, .5), (0, .48))): P[i, j] = (x + e * r * math.cos(a), y + e * r * math.sin(a), z + e * h)
    rejilla(P, m, 'maceta', True); h, b = mat('agave', Base_Color=col('#5f8467'), Roughness=.5); ruido_mat(h, b, escala=2, c1='#45705a', c2='#8fb08a')
    for k in range(n):
        a = k * 2.4; t = k / n; L = e * (.95 - .25 * t); el = math.radians(22 + 62 * t); P = np.zeros((8, 3, 3))
        for i, u in enumerate(np.linspace(0, 1, 8)):
            q = L * u; cu = el + .5 * u * (1 - t); R = q * math.cos(cu) + .05; H = q * math.sin(cu); w = e * .085 * math.sin(math.pi * min(1, .18 + .82 * u)) ** .7
            for j, s in enumerate((-1, 0, 1)): P[i, j] = (x + R * math.cos(a) - s * w * math.sin(a), y + R * math.sin(a) + s * w * math.cos(a), z + e * .5 + H + (.03 * e if s else 0))
        rejilla(P, h, 'hoja')


def farol(x, y, z, e=1, luz=1.0, color='#ffb454'):
    h, _ = mat('hierro', Base_Color=col('#1b1714'), Roughness=.45, Metallic=.7); v, b = mat('vidrio', Base_Color=col('#ffcf87'), Emission_Color=col('#ffb04a'), Emission_Strength=1.2 + 7 * luz, Roughness=.3)
    cilindro((x, y, z), .11 * e, .34 * e, v, 6); cilindro((x, y, z + .19 * e), .15 * e, .04 * e, h, 6); cilindro((x, y, z - .19 * e), .12 * e, .04 * e, h, 6)
    for k in range(6): a = math.pi / 3 * k; caja((x + .112 * e * math.cos(a), y + .112 * e * math.sin(a), z), (.018 * e, .018 * e, .36 * e), h)
    P = np.zeros((6, 2, 3))
    for i in range(6): a = math.pi / 3 * i; P[i, 0] = (x + .16 * e * math.cos(a), y + .16 * e * math.sin(a), z + .2 * e); P[i, 1] = (x + .02 * e * math.cos(a), y + .02 * e * math.sin(a), z + .36 * e)
    rejilla(P, h, 'techo', True, suave=False); tubo([(x, y, z + .34 * e), (x, y, z + .5 * e), (x, y + .12 * e, z + .6 * e), (x, y + .34 * e, z + .5 * e)], .016 * e, h)
    if luz:
        l = bpy.data.lights.new('f', 'POINT'); l.energy = 26 * luz * e * e; l.color = col(color)[:3]; l.shadow_soft_size = .1; o = bpy.data.objects.new('f', l); bpy.context.collection.objects.link(o); o.location = (x, y - .22 * e, z)


def sol(rot, f, c, ang=3):
    l = bpy.data.lights.new('sol', 'SUN'); l.energy = f; l.color = col(c)[:3]; l.angle = math.radians(ang); o = bpy.data.objects.new('sol', l); bpy.context.collection.objects.link(o); o.rotation_euler = [math.radians(a) for a in rot]


def punto(p, e, c='#ffb060', s=.3):
    l = bpy.data.lights.new('pt', 'POINT'); l.energy = e; l.color = col(c)[:3]; l.shadow_soft_size = s; o = bpy.data.objects.new('pt', l); bpy.context.collection.objects.link(o); o.location = p


AW, AH = 2.7, 3.15          # hueco del porton: ancho y parte recta


def muro(c):
    K = C[c]; m = aplanado(K['muro']); z = aplanado(K['zoc'], .85); q = cantera(); H, W = 9.0, 16
    plano2d([[(-W / 2, 0), (W / 2, 0), (W / 2, H), (-W / 2, H)], arco(0, -.05, AW + .1, AH + .05)], .7, m, (0, .35, 0), 0, .0)
    for s in (-1, 1): plano2d([[(s * (AW / 2 + .46), 0), (s * W / 2, 0), (s * W / 2, 1.05), (s * (AW / 2 + .46), 1.05)][::s]], .07, z, (0, -.03, 0), 0, .02)
    dovelas(0, .12, AW, AH, .44, .95, q, .18); plano2d([[(-2.15, 0), (2.15, 0), (2.15, .12), (-2.15, .12)]], 1.5, q, (0, -.1, 0), 0, .03)
    plano2d([[(-W / 2, 7.3), (W / 2, 7.3), (W / 2, 7.52), (-W / 2, 7.52)]], .5, q, (0, 0, 0), 0, .05)
    p, b = mat('piso', Roughness=.8); losetas(p, b, 1.3); malla('piso', [(-W / 2, -6, 0), (W / 2, -6, 0), (W / 2, 0, 0), (-W / 2, 0, 0)], [(0, 1, 2, 3)], p, False)
    bugambilia([(-2.5, -.3, 6.2, .95, .3, .55), (-1.5, -.34, 6.05, .7, .28, .42), (-3.5, -.3, 5.7, .9, .3, .8), (-2.75, -.28, 5.2, .5, .22, .7), (-2.35, -.25, 4.5, .26, .16, .5), (-4.6, -.3, 5.9, 1.0, .3, .8), (-3.3, -.24, 4.3, .34, .18, .7), (-.6, -.36, 5.9, .5, .24, .25)], K['flor'], 9000, .1)
    bugambilia([(2.9, -.3, 5.9, .7, .26, .42), (3.9, -.3, 5.6, .9, .3, .6), (3.2, -.26, 5.2, .36, .2, .5), (5.2, -.3, 5.8, 1.1, .3, .7)], K['flor'], 3600, .1, sem=9)
    for s in (-1, 1): farol(s * 2.33, -.42, 3.05, 1.25, 1.6 if K['noche'] else .5); maceta(s * 2.3, -.62, 0, 1.0)
    for x in (-6.2, 6.2): maceta(x, -.7, 0, 1.3)
    mundo(K['cielo'], .30 if K['noche'] else .55)
    if K['noche']: sol((38, 14, 20), .55, '#8fa6e0'); area((0, -7, 6), (0, 0, 3), 7, 90, '#ffb878')
    else: sol((52, -26, -12), 3.1, K['sol'], 2)
    camara((0, -15.5, 3.3), (0, 0, 3.05), lente=40)


def patio(c):
    K = C[c]; m = aplanado(K['muro']); q = cantera(); z = aplanado(K['zoc'], .85); N = K['noche']; t, b = mat('teja', Roughness=.8); ruido_mat(t, b, escala=2.5, c1='#8c4327', c2='#cf7c4c'); D = 15.0
    def pared(largo, n, loc, g, w=1.95, h=1.95, alto=4.5):
        fs = [[(0, 0), (largo, 0), (largo, alto), (0, alto)]]; p = largo / n
        for k in range(n): fs.append(arco(p * (k + .5), -.02, w, h))
        plano2d(fs, .5, m, loc, g); a = math.radians(g); ux, uy = math.cos(a), math.sin(a)
        for k in range(n):
            cx = p * (k + .5); r = w / 2; an = np.linspace(0, math.pi, 24); G = .2
            plano2d([[(cx - r * math.cos(x), h + r * math.sin(x)) for x in an] + [(cx - (r + G) * math.cos(x), h + (r + G) * math.sin(x)) for x in an[::-1]]], .62, q, loc, g, .02)
        for k in range(n + 1):
            x0, x1 = max(0, p * k - (p - w) / 2), min(largo, p * k + (p - w) / 2)
            plano2d([[(x0 - .05, h - .16), (x1 + .05, h - .16), (x1 + .05, h + .04), (x0 - .05, h + .04)]], .66, q, loc, g, .02); plano2d([[(x0 - .03, 0), (x1 + .03, 0), (x1 + .03, .5), (x0 - .03, .5)]], .6, z, loc, g, .02)
        plano2d([[(0, alto - .3), (largo, alto - .3), (largo, alto - .1), (0, alto - .1)]], .7, q, loc, g, .03)
        for k in range(int(largo / .24)): cilindro((loc[0] + ux * (.12 + k * .24), loc[1] + uy * (.12 + k * .24), alto + .06), .125, .9, t, 14, (math.radians(78), 0, a))
    X = 4.9; pared(D, 5, (-X, 0, 0), 90); pared(D, 5, (X, D, 0), -90); pared(2 * X, 3, (-X, D, 0), 0, 2.1, 1.9)
    plano2d([[(-1.5, 4.5), (1.5, 4.5), (1.5, 5.3), (1.16, 5.55), (1.1, 6.3), (.8, 6.9), (0, 7.3), (-.8, 6.9), (-1.1, 6.3), (-1.16, 5.55), (-1.5, 5.3)], arco(0, 5.0, .95, .75)], .5, m, (0, D, 0), 0, .0); plano2d([[(x, h + d) for x, h, d in ((-1.18, 6.3, 0), (-.84, 6.93, 0), (0, 7.34, 0), (.84, 6.93, 0), (1.18, 6.3, 0), (1.26, 6.42, .0), (.9, 7.08, 0), (0, 7.52, 0), (-.9, 7.08, 0), (-1.26, 6.42, 0))]], .62, q, (0, D, 0), 0, .02)
    br = metal('bronce', '#8a6a35', .4); P = np.zeros((32, 7, 3))
    for i in range(32):
        a = 2 * math.pi * i / 32
        for j, (r, h) in enumerate(((.02, .5), (.12, .5), (.19, .42), (.21, .2), (.25, .06), (.33, -.06), (.3, -.06))): P[i, j] = (r * math.cos(a), D + r * math.sin(a), 5.55 + h)
    rejilla(P, br, 'campana', True); caja((0, D, 6.13), (.9, .1, .1), br)
    for s in (-1, 1): caja((s * (X + 2.6), D / 2, 2.2), (.2, D + 6, 4.4), m); caja((s * (X + 1.3), D / 2, 4.3), (2.8, D + 4, .2), m)
    caja((0, D + 2.7, 2.2), (14, .2, 4.4), m); caja((0, D + 1.4, 4.3), (12, 2.8, .2), m)
    p, b = mat('piso', Roughness=.4); losetas(p, b, 1.0); malla('piso', [(-9, -7, 0), (9, -7, 0), (9, D + 4, 0), (-9, D + 4, 0)], [(0, 1, 2, 3)], p, False)
    F = (0, 8.4); ag, _ = mat('agua', Base_Color=col('#5f8f95'), Roughness=.04, Metallic=.35); R8 = math.radians(22.5)
    for R, h0, h1, rr in ((1.55, 0, .62, 1.3), (1.68, .5, .66, 1.28)):
        P = np.zeros((8, 4, 3))
        for i in range(8):
            a = R8 + math.pi / 4 * i
            for j, (r, h) in enumerate(((R, h0), (R, h1), (rr, h1), (rr, h0))): P[i, j] = (F[0] + r * math.cos(a), F[1] + r * math.sin(a), h)
        rejilla(P, q, 'pila', True, suave=False)
    cilindro((*F, .46), 1.34, .02, ag, 48); cilindro((*F, .8), .17, 1.1, q, 24); P = np.zeros((40, 6, 3))
    for i in range(40):
        a = 2 * math.pi * i / 40
        for j, (r, h) in enumerate(((.12, 1.2), (.5, 1.34), (.72, 1.5), (.76, 1.56), (.68, 1.56), (.1, 1.46))): P[i, j] = (F[0] + r * math.cos(a), F[1] + r * math.sin(a), h)
    rejilla(P, q, 'copa', True); cilindro((*F, 1.53), .66, .015, ag, 40); cilindro((*F, 1.75), .07, .5, q, 16); esfera((*F, 2.04), .13, q, 24)
    bugambilia([(-4.55, 2.6, 4.5, .5, 1.1, .5), (-4.4, 3.4, 3.9, .34, .7, .7), (-4.6, 5.4, 4.6, .45, 1.2, .4), (-4.4, 1.6, 3.5, .32, .5, .8), (-4.35, 5.9, 4.0, .3, .5, .5), (-4.35, 2.1, 2.7, .26, .3, .6), (-4.6, 9, 4.6, .4, 1.3, .32)], K['flor'], 9000, .09)
    bugambilia([(4.55, 3.4, 4.5, .5, 1.3, .5), (4.4, 4.2, 3.9, .34, .6, .6), (4.4, 2.4, 3.7, .34, .5, .8), (4.6, 7.6, 4.6, .4, 1.4, .36), (4.4, 8.1, 4.1, .28, .4, .5)], K['flor'], 7000, .09, sem=8)
    for s in (-1, 1):
        for y in (3.0, 6.0, 9.0, 12.0): maceta(s * 4.25, y, 0, .9, 20)
        for y in (3.0, 6.0, 9.0, 12.0): punto((s * 6.1, y - 1.5, 3.0), 75 if N else 34)
        maceta(s * 1.95, 14.3, 0, .9, 20)
    punto((0, D + 1.3, 3), 110 if N else 50); punto((-3, D + 1.3, 3), 60 if N else 26); punto((3, D + 1.3, 3), 60 if N else 26)
    f, _ = mat('foco', Base_Color=(1, .8, .5, 1), Emission_Color=col('#ffc46a'), Emission_Strength=26 if N else 13); cb = mat('cable', Base_Color=(.03, .03, .03, 1), Roughness=.8)[0]
    for y0, y1, h, caida in ((1.6, 2.6, 4.7, .75), (4.6, 3.6, 4.8, .85), (6.2, 7.4, 4.8, .9), (10.2, 9.0, 4.8, .85), (11.6, 12.8, 4.9, .7)):
        pt = [(-X + 2 * X * u, y0 + (y1 - y0) * u, h - caida * 4 * u * (1 - u)) for u in np.linspace(0, 1, 40)]; tubo(pt, .012, cb, res=2, suave=False)
        for k in range(1, 14): u = k / 14; esfera((-X + 2 * X * u, y0 + (y1 - y0) * u, h - caida * 4 * u * (1 - u) - .09), .052, f, 12)
    for s in (-1, 1): farol(s * 4.55, 1.5, 2.6, 1.0, 1.3 if N else .3); farol(s * 1.63, D - .42, 2.75, 1.0, 1.3 if N else .3)
    mundo(K['cielo'], .22 if N else .62)
    if N: sol((30, 18, 10), .4, '#8fa6e0')
    else: sol((58, 0, 62), 3.2, K['sol'], 2)
    camara((0, -4.4, 1.75), (0, 8, 3.5), lente=25)


def hoja():
    """Hoja izquierda del porton (la derecha es su espejo): tablones, herrajes, clavos y aldaba."""
    m, b = mat('mezquite', Roughness=.55, Coat_Weight=.15); ruido_mat(m, b, escala=1.5, c1='#3a1d10', c2='#7d4a28', det=10, dist=1.3, estira=(7, 1, .5), p0=.28, p1=.75); relieve_mat(m, b, escala=2.2, fuerza=.7, dist=.03, det=10, estira=(12, 1, .5)); h, _ = mat('hierro', Base_Color=col('#2a2522'), Roughness=.42, Metallic=.85)
    r = AW / 2; n = 5; y = lambda x: AH + math.sqrt(max(0, r * r - min(0, x) ** 2))
    for k in range(n):
        x0, x1 = -r + r * k / n + .008, -r + r * (k + 1) / n - .008; plano2d([[(x0, 0), (x1, 0)] + [(x, y(x) - .012) for x in np.linspace(x1, x0, 9)]], .09, m, (0, 0, 0), 0, .012)
    plano2d([[(-r + .02, 0), (0, 0)] + [(x, y(x) - .03) for x in np.linspace(0, -r + .02, 20)]], .03, mat('fondo', Base_Color=col('#1a0d07'), Roughness=.9)[0], (0, .07, 0))
    for z in (.34, 1.42, 2.5, 3.45): plano2d([[(-r + .03 if z < 3.3 else -r + .1, z - .1), (-.02, z - .1), (-.02, z + .1), (-r + .03 if z < 3.3 else -r + .1, z + .1)]], .06, m, (0, -.07, 0), 0, .014)
    for z in (.34, 1.42, 2.5, 3.45):
        for k in range(5): x = -r + r * (k + .5) / n; esfera((x + (.03 if z > 3.3 and k == 0 else 0), -.1, z), .058, h, 20, (1, .62, 1))
    for z in (.88, 1.96, 3.0):
        for k in range(5): esfera((-r + r * (k + .5) / n, -.045, z), .038, h, 16, (1, .6, 1))
    for x, z in ((-.78, 3.9), (-.52, 4.08), (-.26, 4.17), (-1.02, 3.72)): esfera((x, -.045, z), .038, h, 16, (1, .6, 1))
    cilindro((-.2, -.1, 1.96), .1, .05, h, 32, REC, .012); bpy.ops.mesh.primitive_torus_add(location=(-.2, -.16, 1.83), rotation=(math.radians(82), 0, 0), major_radius=.125, minor_radius=.02, major_segments=48); bpy.context.object.data.materials.append(h); bpy.ops.object.shade_smooth()
    mundo('#b9b4b6', .75); area((-3.5, -5, 6), (-.7, 0, 2.3), 2.2, 480, '#ffe3bd'); camara((-r / 2, -12, (AH + r) / 2), (-r / 2, 0, (AH + r) / 2), orto=AH + r, arriba='Y')


def marco():
    """Marco de cantera en arco para la foto."""
    q = cantera('#b39a80', '#e6d3b8'); dovelas(0, 0, 2.4, 1.75, .3, .3, q, 0, 11, 4); plano2d([[(-1.62, -.24), (1.62, -.24), (1.62, 0), (-1.62, 0)]], .42, q, (0, -.05, 0), 0, .03); plano2d([[(-1.5, -.36), (1.5, -.36), (1.44, -.24), (-1.44, -.24)]], .36, q, (0, -.03, 0), 0, .02)
    mundo('#d8dcea', .7); area((-4, -6, 6), (0, 0, 1), 2.4, 640, '#ffe9cc'); camara((0, -12, 1.44), (0, 0, 1.44), orto=3.72)


def reja():
    """Herreria: roleos de hierro forjado."""
    h, b = mat('forja', Base_Color=col('#26211f'), Roughness=.48, Metallic=.75); relieve_mat(h, b, escala=16, fuerza=.35, dist=.02)
    def rol(x, z, R, s, v, a0, vueltas=1.55):
        return [(x + s * R * math.exp(-.235 * t) * math.cos(a0 + t), 0, z + v * R * math.exp(-.235 * t) * math.sin(a0 + t)) for t in np.linspace(0, vueltas * 2 * math.pi, 60)]
    for s in (-1, 1):
        for cx, R, v in ((.95, .5, 1), (2.15, .44, -1), (3.2, .36, 1)):
            p = rol(s * cx, 0, R, s, v, math.pi); tubo([(s * (cx - R - .32), 0, -v * R * .62), (s * (cx - R - .05), 0, -v * R * .3)] + p, .042, h, res=6, radios=np.linspace(1.15, .7, len(p) + 2)); esfera(p[-1], .065, h, 20)
        tubo([(0, 0, 0), (s * 4.1, 0, 0)], .03, h); tubo([(s * 4.1, 0, 0), (s * 4.35, 0, .1), (s * 4.45, 0, .28), (s * 4.3, 0, .36)], .034, h); esfera((s * 4.28, 0, .34), .055, h, 20)
    for k in range(8):
        a = math.pi / 4 * k; esfera((.2 * math.cos(a), -.03, .2 * math.sin(a)), .1, h, 24, (1, .5, 1))
    esfera((0, -.07, 0), .12, h, 24); mundo('#cdd3e2', .8); area((-4, -6, 6), tam=3, energia=700, color='#fff0dc'); camara((0, -12, 0), (0, 0, 0), orto=9.3)


def hace(p, c='', esc=1.0):
    limpia(); RN.seed(3); png = os.path.join(TMP, 'hac-%s-%s.png' % (p, c)); A = lambda n: os.path.join(ARTE, 'hacienda-' + n + '.webp'); from PIL import Image
    if p == 'hoja':
        hoja(); al = 1300 * esc; rinde(png, al * (AW / 2) / (AH + AW / 2), al, 64); webp(png, A('hoja'), q=80)
    elif p == 'marco':
        marco(); rinde(png, 620, 620 * 3.72 / 3.72, 56); webp(png, A('marco'), q=82)
    elif p == 'reja':
        reja(); rinde(png, 840, 130, 56); webp(png, A('reja'), q=84, recorta=True)
    elif p in ('muro', 'patio'):
        (muro if p == 'muro' else patio)(c); W, H = (2000, 1240) if p == 'muro' else (1500, 1400); rinde(png, W * esc, H * esc, 26 if p == 'muro' else 34)
        if esc == 1:
            im = Image.open(png).convert('RGBA'); w, h = im.size; an = 720
            for n, caja_, q in (('v', ((w - an) // 2, 0, (w + an) // 2, h), 74), ('h', (0, 0 if p == 'muro' else 300, w, h if p == 'muro' else 1280), 66)): i = im.crop(caja_); f = A('%s-%s-%s' % (p, c, n)); i.save(f, quality=q, alpha_quality=70, method=6); print(os.path.basename(f), i.size, os.path.getsize(f) // 1024, 'KB', flush=True)
    elif p == 'bugambilia':
        bugambilia([(-.9, 0, .5, .8, .3, .5), (-.1, 0, .75, .7, .3, .36), (-1.5, 0, -.1, .45, .3, .6), (.7, 0, .7, .6, .25, .28), (-1.25, 0, -.9, .25, .2, .5), (1.3, 0, .5, .35, .2, .22)], C[c]['flor'], 4200, .1); mundo('#dfe3ee', .7); area((-4, -6, 6), tam=3, energia=620, color='#fff0dc'); camara((0, -12, 0), (0, 0, 0), orto=4.4); rinde(png, 620, 520, 48); webp(png, A('bugambilia-' + c), q=82, recorta=True)


if __name__ == '__main__':
    hace(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else '', float(sys.argv[3]) if len(sys.argv) > 3 else 1.0)
