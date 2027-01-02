# Arte de "Monos" (XV): mono de saten por partes, perlas y encaje.  Uso: monos.py <mono|lazo|nudo|cola|perlas|marco|encaje> <color> [escala]
# Las partes (lazo, nudo, cola) no se recortan: el CSS las junta con las medidas de su camara.
import sys
from formas import *
from shapely.geometry import Point, box, Polygon
from shapely.ops import unary_union
from shapely import affinity as af

q, color = sys.argv[1], sys.argv[2]; esc = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
C = {'rosa': ('#f3a6b8', '#ffd9e2'), 'azul': ('#9dbfe3', '#dcebfa'), 'mantequilla': ('#f0d083', '#fff1c4'), 'cereza': ('#b3112f', '#ff8c9a')}[color]
sc = limpia(); rng = np.random.default_rng(3)


def saten(c, c2):
    """Saten: brillo alargado y orillas mas claras."""
    m, b = mat('saten', Base_Color=col(c), Roughness=.43, Specular_IOR_Level=.5, Sheen_Weight=.45, Sheen_Roughness=.35, Anisotropic=.6); b.inputs['Sheen Tint'].default_value = col(c2); relieve_mat(m, b, 170, .07, .004, 1, 'UV', 'NOISE', (.06, 1, 1)); relieve_mat(m, b, 3.4, .16, .05, 3, 'UV', 'NOISE', (1.6, 1, 1)); return m


def banda(c, ancho, ondas=lambda u, v: 0, m=None, nv=33):
    """Cinta que sigue una curva 3D; ancho(u) y ondas(u, v) dan la forma."""
    n = len(c); u = np.linspace(0, 1, n); v = np.linspace(-1, 1, nv); T = np.gradient(c, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; P = np.zeros((n, nv, 3))
    for i in range(n):
        N = np.array([-T[i, 2], 0, T[i, 0]]) if True else None; N /= np.linalg.norm(N) + 1e-9; l = np.cross(N, T[i]); P[i] = c[i] + np.outer(v * ancho(u[i]), l) + np.outer(ondas(u[i], v), N)
    o = rejilla(P, m, 'cinta'); grosor(o, .014); subdiv(o, 1); return o


def lazo(m):
    """Lazo derecho, redondo y con pliegues que nacen en el nudo."""
    c = cm([(.05, .02, .16), (.50, .22, .62), (1.15, .52, .86), (1.86, .64, .74), (2.34, .44, .26), (2.16, .10, -.18), (1.45, -.12, -.22), (.65, -.10, -.06), (.06, -.02, .0)], 150)
    an = lambda u: (.17 + .78 * math.sin(math.pi * min(1, max(0, u))) ** .74) * (1 - .30 * math.exp(-((u - .50) / .105) ** 2))
    def on(u, v): d = min(u, 1 - u); return .13 * np.exp(-d / .15) * np.cos(v * 9.0 + .5) + .055 * np.sin(v * 3.6 + u * 6) * math.sin(math.pi * u) - .10 * v ** 2 * math.sin(math.pi * u)
    return banda(c, an, on, m, 45)


def cola(m, largo=1.0, otra=0):
    """Cola derecha del liston, con punta en pico."""
    pts = [(.02, -.02, .05), (.34, -.62, .26), (.50, -1.45, .10), (.92, -2.35, .28), (1.02, -3.2, .06)] if not otra else [(.02, -.02, .02), (.16, -.8, .16), (.56, -1.7, .28), (.52, -2.7, .06), (.95, -3.9, .22)]
    c = cm([(x, y * largo, z) for x, y, z in pts], 130); n = len(c); u = np.linspace(0, 1, n); v = np.linspace(-1, 1, 33); T = np.gradient(c, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; P = np.zeros((n, 33, 3))
    for i in range(n):
        l = np.cross(T[i], [0, 0, 1]); l /= np.linalg.norm(l) + 1e-9; gi = .62 * math.sin(u[i] * 6.4 + .6 + otra * 1.7) * min(1, u[i] * 2.2); l = l * math.cos(gi) + np.array([0, 0, 1]) * math.sin(gi); N = np.cross(l, T[i]); w = .42 * (.32 + .68 * min(1, u[i] / .24) ** .8)
        P[i] = c[i] + np.outer(v * w, l) + np.outer(.09 * np.exp(-u[i] / .14) * np.cos(v * 9), N); P[i] -= np.outer((1 - np.abs(v)) * .62 * max(0, (u[i] - .9) / .1), T[i]) * .55
    o = rejilla(P, m, 'cola'); grosor(o, .014); subdiv(o, 1); return o


def nudo(m):
    t = np.linspace(0, 2 * np.pi, 70, endpoint=False); v = np.linspace(-1, 1, 29); P = np.zeros((70, 29, 3))
    for i, a in enumerate(t): r = 1 + .10 * np.cos(v * 8.0 + 1.4 * np.sin(a)) - .10 * v ** 2; P[i, :, 0] = .30 * np.cos(a) * r + .03 * v; P[i, :, 1] = v * .34 * (1 + .08 * np.cos(2 * a)); P[i, :, 2] = .24 + .30 * np.sin(a) * r
    o = rejilla(P, m, 'nudo', cierra_u=True); subdiv(o, 1); return o


def espejo(o): k = bpy.data.objects.new('e', o.data); bpy.context.collection.objects.link(k); k.scale = (-1, 1, 1); [k.modifiers.new(x.name, x.type) for x in []]; return k


def luces(f=1.0): mundo(C[1], .48, '#ffffff'); area((-3.4, 5.5, 6), (0, 0, 0), 2.4, 330 * f); area((5, 3, 5), (0, -.5, 0), 1.6, 120 * f, tamy=4); area((0, -7, 5), (0, -1, 0), 5, 120 * f, C[1], 1.5)


if q in ('mono', 'lazo', 'nudo', 'cola'):
    m = saten(*C)
    if q == 'mono': l1, l2 = lazo(m), lazo(m); l2.scale = (-1, .97, 1); l2.rotation_euler = (0, 0, .07); c1, c2 = cola(m), cola(m, .9, 1); c2.scale = (-1, 1, 1); nudo(m); cen, oro, W, H, w = (0, -1.05, 0), 5.9, 1060, 1060, 760
    if q == 'lazo': lazo(m); cen, oro, W, H, w = (1.24, .3, 0), 3.0, 700, 700, 420
    if q == 'nudo': nudo(m); cen, oro, W, H, w = (0, 0, 0), .9, 240, 240, 150
    if q == 'cola': cola(m, 1.15, 1); cen, oro, W, H, w = (.55, -2.3, 0), 4.9, 420, 1000, 230
    luces(); camara((cen[0], cen[1], 16), cen, orto=oro); rinde('%s/mo-%s-%s.png' % (TMP, q, color), W * esc, H * esc, 72); webp('%s/mo-%s-%s.png' % (TMP, q, color), '%s/monos-%s-%s.webp' % (ARTE, q, color), w if esc == 1 else None, None, 80, 86, q == 'mono')

if q == 'perlas':      # hilo de perlas que se repite: 12 perlas por tramo
    m, b = mat('perla', Base_Color=col('#fff8f3'), Roughness=.2, Coat_Weight=.9, Coat_Roughness=.12, Metallic=.12, Emission_Color=col('#ffeef0'), Emission_Strength=.14); n = 12
    for k in range(-2, n + 3): esfera((k + .5, .045 * math.sin(k * 2.4), 0), .49, m, 40)
    mundo('#a79db0', .62, '#ffffff'); sol((.5, -.62, -.62), 1.25, '#ffffff', .55); sol((-.5, .7, -.5), .5, '#ffc3d3', .9)
    camara((n / 2, 0, 20), (n / 2, 0, 0), orto=n); rinde('%s/mo-perlas.png' % TMP, 720 * esc, 72 * esc, 72); webp('%s/mo-perlas.png' % TMP, '%s/monos-perlas.webp' % ARTE, 480, 48, 86, 90)

if q == 'marco':       # ovalo de perlas para la foto o el nombre
    m, b = mat('perla', Base_Color=col('#fff8f3'), Roughness=.2, Coat_Weight=.9, Coat_Roughness=.12, Metallic=.12, Emission_Color=col('#ffeef0'), Emission_Strength=.14); t = np.linspace(0, 2 * np.pi, 4000); P = np.stack([3.0 * np.sin(t), 3.8 * np.cos(t)], 1); d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); n = 56; s_ = np.arange(n) * d[-1] / n; r = d[-1] / n / 2
    for k in range(n): esfera((np.interp(s_[k], d, P[:, 0]), np.interp(s_[k], d, P[:, 1]), 0), r * .985, m, 40)
    mundo('#a79db0', .62, '#ffffff'); sol((.5, -.62, -.62), 1.25, '#ffffff', .55); sol((-.5, .7, -.5), .5, '#ffc3d3', .9); camara((0, 0, 20), (0, 0, 0), orto=8.04); rinde('%s/mo-marco.png' % TMP, 820 * esc, 1000 * esc, 56); webp('%s/mo-marco.png' % TMP, '%s/monos-marco.webp' % ARTE, 656 if esc == 1 else None, None, 80, 88)

if q == 'encaje':      # tira de encaje de algodon que se repite (ondas, ojales y flores), 8 x 3.2
    m, b = mat('hilo', Base_Color=col('#ffffff'), Roughness=.95); tejido_mat(m, b, .05, .5, .02); A, n = 8.0, 4; pa = A / n; P0 = lambda x, y: Point(x, y)
    on = unary_union([box(-2, 1.1, A + 2, 3.2)] + [P0(pa * (k + .5), 1.15).buffer(pa * .5 + .02, 40) for k in range(-1, n + 1)]); ho = []
    for k in range(-1, n + 1):
        cx = pa * (k + .5)
        for a in np.linspace(math.pi * 1.02, math.pi * 1.98, 7): ho.append(P0(cx + .76 * math.cos(a), 1.15 + .76 * math.sin(a)).buffer(.075, 16))
        for a in range(6): ho.append(af.rotate(af.scale(P0(cx, 1.15 + .33).buffer(.12, 16), .70, 1.35), a * 60, origin=(cx, 1.15)))
        for s in (-1, 1): ho.append(af.rotate(af.scale(P0(cx + s * .62, 2.02).buffer(.15, 16), .6, 1.7), s * 38)); ho.append(af.rotate(af.scale(P0(cx + s * .30, 2.02).buffer(.13, 16), .6, 1.6), s * 22))
        ho.append(P0(cx, 2.28).buffer(.10, 16)); ho.append(P0(cx + pa / 2, 1.64).buffer(.10, 16))
        for j in range(4): ho.append(box(cx - pa / 2 + j * pa / 4 + .09, 2.62, cx - pa / 2 + (j + 1) * pa / 4 - .09, 2.92))
    H = unary_union(ho); papel(on.difference(H), 0, m, .05, .02)
    papel(unary_union([h.buffer(.055) for h in ho]).difference(H), .05, m, .03, .022)
    papel(unary_union([P0(pa * (k + .5) + (pa * .5 + .02) * math.cos(a), 1.15 + (pa * .5 + .02) * math.sin(a)).buffer(.075, 12) for k in range(-1, n + 1) for a in np.linspace(math.pi * 1.07, math.pi * 1.93, 13)]), .02, m, .03, .02)   # en una sola pieza: encimadas salen puntos negros
    papel(box(-2, 3.02, A + 2, 3.2), .05, m, .04, .02); sol((.5, -.8, -1.1), 1.9, '#fffaf2', .1); mundo('#ffffff', .52); camara((A / 2, 1.6, 20), (A / 2, 1.6, 0), orto=A); rinde('%s/mo-encaje.png' % TMP, 800 * esc, 320 * esc, 48); webp('%s/mo-encaje.png' % TMP, '%s/monos-encaje.webp' % ARTE, 400, 160, 78, 88)
