"""Conchas, caracol y estrella de mar en 3D (boda "Arena y mar", XV "Concha y perla"). Uso: python conchas.py [pieza...]"""
import sys
from base import *


def concha_pts(nu=150, nv=70, costillas=17, lado=1, alto=.52):
    """Valva de ostion: abanico con costillas. lado=1 por fuera (bombeada)."""
    P = np.zeros((nu, nv, 3))
    for i, u in enumerate(np.linspace(-1, 1, nu)):
        a = u * 1.16                                                            # abanico
        for j, v in enumerate(np.linspace(0.02, 1, nv)):
            cz = .5 + .5 * math.cos(u * costillas * math.pi)
            r = v * (1.0 - .10 * abs(u) ** 2.2) * (1 + .035 * cz * v ** 6)
            x, y = r * math.sin(a) * 1.06, r * math.cos(a) * (1 - .10 * u * u)
            dom = math.sin(min(1, v * 1.02) * math.pi * .5) * (1 - v ** 3.2 * .78) * (1 - .55 * abs(u) ** 2.6)
            P[i, j] = (x, y, lado * (dom * alto + .030 * cz * v ** .7 * (1 - .2 * v) + .006 * math.sin(v * 46) * v))
    return P


def material_concha(c1, c2, c3, nacar=False):
    m, b = mat('concha', Roughness=.30 if nacar else .42, Coat_Weight=.35 if not nacar else .8, Coat_Roughness=.18, Subsurface_Weight=.12, Specular_IOR_Level=.5)
    b.inputs['Subsurface Radius'].default_value = (.06, .03, .02)
    nt = m.node_tree; uv = nt.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'uv'; s = nt.nodes.new('ShaderNodeSeparateXYZ'); r = nt.nodes.new('ShaderNodeValToRGB')
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 3; n.inputs['Detail'].default_value = 5
    mx = nt.nodes.new('ShaderNodeMath'); mx.operation = 'MULTIPLY_ADD'; mx.inputs[1].default_value = .34
    w = nt.nodes.new('ShaderNodeMath'); w.operation = 'MULTIPLY_ADD'; w.inputs[1].default_value = .92; w.inputs[2].default_value = -.1
    nt.links.new(uv.outputs[0], s.inputs[0]); nt.links.new(uv.outputs[0], n.inputs['Vector']); nt.links.new(n.outputs[0], mx.inputs[0]); nt.links.new(s.outputs['Y'], w.inputs[0]); nt.links.new(w.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Base Color'])
    e = r.color_ramp.elements; e[0].position = .05; e[0].color = col(c1); e[1].position = .98; e[1].color = col(c3); k = e.new(.55); k.color = col(c2)
    if nacar:
        b.inputs['Thin Film Thickness'].default_value = 420; b.inputs['Thin Film IOR'].default_value = 1.45
    return m


def charnela(m, lado=1):
    """Las dos orejitas de abajo de la concha."""
    for s in (-1, 1):
        P = np.zeros((18, 12, 3))
        for i, u in enumerate(np.linspace(0, 1, 18)):
            for j, v in enumerate(np.linspace(0, 1, 12)):
                P[i, j] = (s * u * .30, (-.02 + v * .16 * (1 - .45 * u)) * 1.0 + .02 * u, lado * (.05 * math.sin(v * math.pi) + .02 * math.cos(u * 18)))
        o = rejilla(P, m, 'oreja'); grosor(o, .02)


def estrella(m):
    nu, nv = 200, 60; P = np.zeros((nu, nv, 3)); rng = np.random.default_rng(2)
    for i in range(nu):
        a = i / nu * 2 * math.pi; k = abs(math.cos(a * 2.5)) ** 2.4; R = .30 + .74 * k
        for j, v in enumerate(np.linspace(0, 1, nv)):
            r = R * v; lomo = (1 - (1 - k) * v) * .0
            e = max(0, 1 - v ** 2.3); P[i, j] = (r * math.cos(a), r * math.sin(a), .25 * e ** .62 * (1 - .45 * v) + .035 * k ** 6 * (1 - v) + lomo)
    # brazos un poco curvos
    for i in range(nu):
        for j in range(nv):
            x, y, z = P[i, j]; r = math.hypot(x, y); t = .22 * r * r; P[i, j, 0], P[i, j, 1] = x * math.cos(t) - y * math.sin(t), x * math.sin(t) + y * math.cos(t)
    return rejilla(P, m, 'estrella', cierra_u=True)


def caracol(m):
    """Caracol en espiral."""
    nu, nv = 420, 40; P = np.zeros((nu, nv, 3))
    for i, u in enumerate(np.linspace(0, 1, nu)):
        a = u * 2 * math.pi * 5.2; g = math.exp(u * 2.35) / math.exp(2.35); R = .52 * g; r = .36 * g * (1 + .25 * (u > .9) * (u - .9) / .1)
        cx, cy, cz = R * math.cos(a), R * math.sin(a), -1.55 * g + .9
        for j in range(nv):
            b = j / nv * 2 * math.pi; rr = r * (1 + .05 * math.cos(b * 9) * g) * (1.22 if math.sin(b) < 0 else 1)
            P[i, j] = (cx + rr * math.cos(b) * math.cos(a), cy + rr * math.cos(b) * math.sin(a), cz + rr * math.sin(b) * 1.15)
    return rejilla(P, m, 'caracol', cierra_v=True)


def escena(fuerza=1.0, orto=2.6, centro=(0, .45, 0), altura=12):
    estudio(.55 * fuerza, fondo='#cfd4da', f_fondo=.55); camara((centro[0], centro[1] - .01, altura), centro, orto=orto)


PAL = {'rosa': ('#fff3ea', '#f6c9b6', '#e08f7c'), 'crema': ('#fffaf0', '#f1dcc0', '#cf9f72'), 'lila': ('#fbf4ff', '#d9c2e6', '#9d86c6'), 'luna': ('#eef4ff', '#a9bbd8', '#5f769f')}


def hace(p):
    sc = limpia(); png = os.path.join(TMP, p + '.png')
    if p.startswith('concha-'):
        m = material_concha(*PAL[p[7:]]); o = rejilla(concha_pts(), m); grosor(o, .03); charnela(m); escena(); rinde(png, 420, 420, 64); webp(png, os.path.join(ARTE, 'mar-' + p + '.webp'), w=300, q=84, recorta=True)
    elif p == 'estrella':
        m, b = mat('e', Base_Color=col('#d9774a'), Roughness=.7, Subsurface_Weight=.15); ruido_mat(m, b, escala=5, c1='#c4623a', c2='#eda077'); relieve_mat(m, b, escala=17, fuerza=.9, dist=.05, tipo='VORONOI'); estrella(m); escena(orto=2.35, centro=(0, 0, 0)); rinde(png, 420, 420, 64); webp(png, os.path.join(ARTE, 'mar-estrella.webp'), w=280, q=84, recorta=True)
    elif p == 'caracol':
        m, b = mat('c', Base_Color=col('#f1dcc0'), Roughness=.35, Coat_Weight=.5); ruido_mat(m, b, escala=2.2, c1='#b98555', c2='#fbefdc', dist=.8, estira=(1, 1, 5)); o = caracol(m); o.rotation_euler = (math.radians(78), math.radians(24), math.radians(38)); escena(orto=2.9, centro=(0, 0, 0)); rinde(png, 420, 420, 64); webp(png, os.path.join(ARTE, 'mar-caracol.webp'), w=280, q=84, recorta=True)


if __name__ == '__main__':
    for p in (sys.argv[1:] or ['concha-rosa', 'concha-crema', 'concha-luna', 'estrella', 'caracol']):
        hace(p)
