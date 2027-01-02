"""Formas que se usan en varios disenos: piezas de torno, rosas, hojas y monos de liston."""
from base import *


def cm(p, n=90):
    """Curva suave que pasa por todos los puntos (Catmull-Rom)."""
    p = np.asarray(p, float); q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); o = []
    for i in range(len(p) - 1):
        a, b_, c, d = q[i:i + 4]; t = np.linspace(0, 1, max(2, n // (len(p) - 1)), endpoint=i == len(p) - 2)[:, None]
        o.append(.5 * (2 * b_ + (c - a) * t + (2 * a - 5 * b_ + 4 * c - d) * t ** 2 + (3 * b_ - a - 3 * c + d) * t ** 3))
    return np.vstack(o)


def pone(o, c=(0, 0, 0), rot=(0, 0, 0), esc=1.0):
    o.location = c; o.rotation_euler = rot; o.scale = (esc,) * 3 if np.isscalar(esc) else esc; return o


def torno(perfil, m, seg=96, suave=8, recto=False):
    """Gira un perfil [(radio, z), ...] alrededor del eje Z."""
    p = np.asarray(perfil, float) if recto else cm(perfil, len(perfil) * suave); a = np.linspace(0, 2 * np.pi, seg, endpoint=False)
    return rejilla(np.stack([np.outer(np.maximum(p[:, 0], 0), np.cos(a)), np.outer(np.maximum(p[:, 0], 0), np.sin(a)), np.repeat(p[:, 1:2], seg, 1)], 2), m, 'torno', False, True)


def junta(objs):
    """Une varios objetos en uno para moverlos juntos (primero aplica modificadores)."""
    bpy.ops.object.select_all(action='DESELECT'); dg = bpy.context.evaluated_depsgraph_get(); n = []
    for o in objs:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); q = bpy.data.objects.new('j', me); q.matrix_world = o.matrix_world.copy(); bpy.context.collection.objects.link(q); n.append(q)
    for o in objs: bpy.data.objects.remove(o)
    for q in n: q.select_set(True)
    bpy.context.view_layer.objects.active = n[0]; bpy.ops.object.join(); return bpy.context.object


def rosa(m, semilla=1, n=34, abre=1.0, r=1.0, nu=15, nv=21):
    """Rosa abierta mirando hacia +Z, de radio r. m: material o lista [centro..orilla]."""
    g = np.random.default_rng(semilla); obs = []; ms = m if isinstance(m, list) else [m]; s = np.linspace(0, 1, nu); v = np.linspace(-1, 1, nv)
    for i in range(n):
        o = i / (n - 1); az = i * 2.39996 + g.normal() * .10; L = (.50 + .46 * o) * (1 + g.normal() * .04); r0 = .012 + .20 * o ** 1.1; z0 = .22 - .36 * o; W = math.radians(128 - 66 * o ** .8) * (1 + g.normal() * .05); P = np.zeros((nu, nv, 3)); f = g.random(4) * 6.28; rz = g.uniform(.35, 1.0)
        tip = 92 - 104 * np.clip((o * abre - .10) / .9, 0, 1) ** 1.1                       # inclinacion de la punta: las de afuera se acuestan
        for j, q in enumerate(v):
            se = s * (1 - .20 * abs(q) ** 3.2 + .045 * math.cos(q * 2.2)); al = np.radians(97 + (tip - 97) * np.clip((s - .05) / .95, 0, 1) ** 1.35) - rz * np.radians(58) * o ** .6 * np.clip((s - .74) / .26, 0, 1) ** 1.8 * (.55 + .45 * np.cos(q * 2.6 + f[2]))
            ds = np.gradient(se) * L; rho = np.maximum(r0 + np.cumsum(np.cos(al) * ds), .006); z = z0 + np.cumsum(np.sin(al) * ds); w = W * np.clip(np.sin(np.pi * (.17 + .70 * s ** .75)), .05, 1) ** .7; a = az + q * w * (1 - .22 * o * s)
            rho = rho * (1 + .05 * o * (1 - q * q) * s) + .016 * o * np.sin(q * 6 + f[0] + s * 4) * s ** 2; P[:, j] = np.stack([rho * np.cos(a), rho * np.sin(a), z + .07 * o * q * q * s + .020 * (o + .2) * np.sin(q * 5 + f[1]) * s ** 2], 1)
        h = rejilla(P * r / .98, ms[min(len(ms) - 1, int(o * len(ms)))], 'petalo'); grosor(h, .010 * r); subdiv(h, 1); obs.append(h)
    return junta(obs)


def hoja(m, largo=1.0, ancho=.42, dobla=.25, punta=.9, n=18, k=9):
    """Hoja que nace en el origen y apunta a +X."""
    u = np.linspace(0, 1, n); v = np.linspace(-1, 1, k); w = ancho * np.sin(np.pi * np.clip(u, .01, .995) ** punta) ** .85 * .5; P = np.zeros((n, k, 3))
    for i in range(n): P[i, :, 0] = largo * u[i]; P[i, :, 1] = v * w[i]; P[i, :, 2] = -dobla * largo * u[i] ** 2 + .22 * w[i] * np.abs(v) + .03 * np.sin(u[i] * 26) * np.abs(v) * ancho
    o = rejilla(P, m, 'hoja'); grosor(o, .008 * largo); subdiv(o, 1); return o


def mono(m, colas=True, abre=13, largo=1.0, caida=None):
    """Mono de liston de cara a +Z: lazos de ~2.1 de largo, nudo en el origen."""
    obs = []
    for s, fase in ((1, .3), (-1, 1.5)):
        c = cm([(0.10, .00, .22), (0.55, .16, .62), (1.20, .34, .80), (1.86, .36, .60), (2.14, .22, .16), (1.86, .06, -.16), (1.15, -.02, -.10), (0.50, -.02, .0), (0.10, .0, .02)], 120); n = len(c); u = np.linspace(0, 1, n); v = np.linspace(-1, 1, 41)
        an = .20 + .62 * np.sin(np.pi * np.clip(u * 1.02, 0, 1)) ** .62; P = np.zeros((n, 41, 3)); T = np.gradient(c, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]
        for i in range(n):
            d = min(u[i], 1 - u[i]); N = np.array([-T[i, 2], 0, T[i, 0]]); P[i] = c[i] + np.outer(v * an[i], [.05, 1, 0]) + np.outer(.085 * np.exp(-d / .13) * np.cos(v * 9.5 + fase) + .05 * np.sin(v * 3.1 + u[i] * 5 + fase) * np.sin(np.pi * u[i]), N); P[i, :, 2] += -.06 * v ** 2 * np.sin(np.pi * u[i])
        P[..., 0] *= s; a = math.radians(abre * s); P = P @ np.array([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1]]).T; P[..., 2] += .05; o = rejilla(P, m); grosor(o, .012); subdiv(o, 1); obs.append(o)
    if colas:
        for pts, fase in caida or (([(-.05, -.05, .05), (-.42, -.75, .30), (-.62, -1.55, .05), (-1.02, -2.35, .22), (-1.02, -3.15, .02)], .6), ([(.05, -.05, .02), (.40, -.70, .12), (.52, -1.60, .26), (.98, -2.45, .06), (1.12, -3.45, .20)], 2.2)):
            pts = [(x, y * largo, z) for x, y, z in pts]; c = cm(pts, 120); n = len(c); u = np.linspace(0, 1, n); v = np.linspace(-1, 1, 31); T = np.gradient(c, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; P = np.zeros((n, 31, 3))
            for i in range(n):
                l = np.cross(T[i], [0, 0, 1]); l /= np.linalg.norm(l) + 1e-9; gi = .55 * math.sin(u[i] * 6.2 + fase) * min(1, u[i] * 2.2); l = l * math.cos(gi) + np.array([0, 0, 1]) * math.sin(gi); N = np.cross(l, T[i]); w = .40 * (.34 + .66 * min(1, u[i] / .22) ** .8)
                P[i] = c[i] + np.outer(v * w, l) + np.outer(.07 * np.exp(-u[i] / .12) * np.cos(v * 9), N); P[i] -= np.outer((1 - np.abs(v)) * .616 * max(0, (u[i] - .9) / .1), T[i]) * .55
            o = rejilla(P, m); grosor(o, .012); subdiv(o, 1); obs.append(o)
    t = np.linspace(0, 2 * np.pi, 60, endpoint=False); v = np.linspace(-1, 1, 25); P = np.zeros((60, 25, 3))
    for i, a in enumerate(t):
        r = 1 + .10 * np.cos(v * 8.5 + 1.2 * np.sin(a)); P[i, :, 0] = .27 * np.cos(a) * r; P[i, :, 1] = v * .30 * (1 + .1 * np.cos(2 * a)); P[i, :, 2] = .20 + .30 * np.sin(a) * r * (1 - .25 * v ** 2)
    o = rejilla(P, m, cierra_u=True); subdiv(o, 1); obs.append(o); return junta(obs)


# --- Papel recortado: figuras planas de shapely con grosor y orilla redondeada
def papel(g, z, m, gr=.05, bis=.012):
    """Figura plana (shapely) como papel o cartulina a la altura z."""
    if g.is_empty: return None
    c = bpy.data.curves.new('p', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = gr / 2; c.bevel_depth = bis; c.bevel_resolution = 1
    for p in (g.geoms if hasattr(g, 'geoms') else [g]):
        if p.geom_type != 'Polygon' or p.area < 1e-4: continue
        for r in [p.exterior, *p.interiors]:
            q = list(r.coords)[:-1]; s = c.splines.new('POLY'); s.points.add(len(q) - 1); s.points.foreach_set('co', [v for x in q for v in (x[0], x[1], 0, 1)]); s.use_cyclic_u = True
    o = bpy.data.objects.new('p', c); o.location.z = z; bpy.context.collection.objects.link(o); c.materials.append(m); return o


def roleo(x, y, ang, largo, vueltas=.9, lado=1, n=70, cierra=1.9):
    """Curva que se va enrollando (voluta). Devuelve puntos (n, 2)."""
    s = np.linspace(0, 1, n); a = ang + lado * 2 * math.pi * vueltas * s ** cierra; d = largo / (n - 1)
    return np.stack([x + np.concatenate([[0], np.cumsum(np.cos(a[:-1]) * d)]), y + np.concatenate([[0], np.cumsum(np.sin(a[:-1]) * d)])], 1)


def guia(x, y, ang, largo, vueltas=.9, lado=1, nivel=2, pos=(.20, .46), prop=.52, abre=1.0):
    """Rama de filigrana: [(puntos, nivel)] con volutas hijas que salen hacia afuera."""
    p = roleo(x, y, ang, largo, vueltas, lado); o = [(p, nivel)]
    if nivel:
        for k, t in enumerate(pos):
            i = int(t * len(p)); d = p[min(i + 1, len(p) - 1)] - p[i]; a = math.atan2(d[1], d[0]); o += guia(p[i, 0], p[i, 1], a - lado * .62 * abre, largo * prop * (1 - .22 * k), vueltas * 1.04, -lado, nivel - 1, pos[:1] if nivel > 1 else (), prop, abre)
    return o


def adelgaza(n, r0=1.0, r1=.35, bola=True):
    """Grosor de una voluta: nace fina, engorda y termina en una bolita."""
    u = np.linspace(0, 1, n); r = np.interp(u, [0, .12, .45, .93, 1], [r0 * .35, r0, r0 * .9, r1, r1]); return r
