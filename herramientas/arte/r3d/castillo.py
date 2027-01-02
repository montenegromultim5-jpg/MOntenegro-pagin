# Arte de "Castillo": libro de cuento antiguo y castillo de papel recortado por capas.  Uso: castillo.py <tapa|libro|a|b|c|d> <color> [escala]
import sys
from formas import *
from shapely.geometry import Polygon, Point, box
from shapely.ops import unary_union
from shapely import affinity as af

q, color = sys.argv[1], sys.argv[2]; esc = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
TEMA = {  # pared, pared2, techo, techo2, adorno, colina1, colina2, flor, tapa
    'rosa': ('#fbe2e0', '#f3c9cb', '#d2607f', '#a83c60', '#e3b04b', '#a9c59b', '#7fa67d', '#e88aa0', '#8e2b4b'),
    'celeste': ('#eef4fc', '#cfdff2', '#4f86c4', '#2f5c98', '#e0b65a', '#a8cbbf', '#77a79c', '#f2f6ff', '#22477c'),
    'lila': ('#f3ebfb', '#dccdf0', '#8d68c2', '#64429c', '#e0b65a', '#b0c69f', '#86a67f', '#c8a4e6', '#4f3080'),
    'noche': ('#4b4f8c', '#3a3d74', '#8a5bb0', '#5b3b86', '#f0c060', '#2b4a63', '#1d3450', '#d78bb8', '#1b1c44')}; TEMA = TEMA.get(color, TEMA['rosa'])
sc = limpia(); rng = np.random.default_rng(4)
AN, AL = 18.0, 20.0


def pap(c, **k):
    m, b = mat('papel', Base_Color=col(c), Roughness=.92, **k); relieve_mat(m, b, 9, .10, .03, 6); return m


if q in 'abcd':
    pared, pared2, techo, techo2, flor = [pap(TEMA[i]) for i in (0, 1, 2, 3, 7)]; col1, col2 = pap(TEMA[5]), pap(TEMA[6]); oro = metal('oro', TEMA[4], .34); madera = pap('#8a5a3c' if color != 'noche' else '#5d3b45')
    luz, lb = mat('luz', Base_Color=col('#ffd98a'), Roughness=1, Emission_Color=col('#ffc765'), Emission_Strength=.75 if color != 'noche' else 1.5)
    P = lambda g, z, m, gr=.07: papel(g, z, m, gr, .014)

    def arco(x, y, w, h, punta=1.25):
        """Ventana ojival: base en y, ancho w, alto h."""
        r = w * punta; d = r - w / 2; a = Point(x - w / 2 + r, y + h - math.sqrt(max(.01, r * r - d * d))).buffer(r, 48); b = Point(x + w / 2 - r, y + h - math.sqrt(max(.01, r * r - d * d))).buffer(r, 48)
        return unary_union([a.intersection(b).intersection(box(x - w, y, x + w, y + h + 1)), box(x - w / 2, y, x + w / 2, y + h - math.sqrt(max(.01, r * r - d * d)) + .01)])

    def ventanas(l, z):
        for x, y, w, h in l:
            v = arco(x, y, w, h); P(v.buffer(.13).difference(v), z + .09, oro, .05); P(box(x - w * .62 - .1, y - .2, x + w * .62 + .1, y - .06), z + .1, oro, .09)
            P(box(x - .025, y, x + .025, y + h).intersection(v), z + .03, oro, .03); P(box(x - w, y + h * .45, x + w, y + h * .45 + .05).intersection(v), z + .03, oro, .03); P(v.buffer(.05), z - .16, luz, .02)
        return unary_union([arco(*v) for v in l])

    def almenas(x0, x1, y, n, h=.55):
        w = (x1 - x0) / (2 * n - 1); return unary_union([box(x0 + 2 * i * w, y - .01, x0 + (2 * i + 1) * w, y + h) for i in range(n)])

    def cono(x, y, w, h, z, m, m2, filas=7, asta=True, lado=1):
        """Techo de tejas: tiras con orilla de ondas, cada una encima de la de abajo."""
        t = np.linspace(0, 1, 30); d = w / 2 * (1 - t) ** 1.16; pts = [(x - a, y + h * b) for a, b in zip(d, t)] + [(x + a, y + h * b) for a, b in zip(d[::-1], t[::-1])]; base = Polygon(pts)
        for i in range(filas):
            yy = y + h * (i / filas) ** 1.06; wa = w / 2 * (1 - (yy - y) / h) ** 1.16; nn = max(3, round(wa * 2 / .46)); pa = wa * 2 / nn
            on = unary_union([Point(x - wa + pa * (k + .5), yy + .04).buffer(pa * .52, 14) for k in range(nn)] + [box(x - w, yy + .03, x + w, y + h + 1)])
            P(base.buffer(.05 if i else .12).intersection(on), z + .045 * i, m if i % 2 == 0 else m2, .035)
        P(Point(x, y + h + .02).buffer(.16), z + .4, oro, .12)
        if asta:
            P(box(x - .03, y + h, x + .03, y + h + 1.5), z + .38, oro, .05); b = [(x, y + h + 1.45)] + [(x + lado * (u * 1.35), y + h + 1.45 - .10 * math.sin(u * 5) - .22 * u) for u in np.linspace(.1, 1, 12)] + [(x + lado * (u * 1.35), y + h + .75 - .10 * math.sin(u * 5) + .28 * u) for u in np.linspace(1, .1, 12)] + [(x, y + h + .78)]
            P(Polygon(b).buffer(0), z + .36, flor, .03)

    def torre(x, y0, w, h, z, m, vent, filas=7, htecho=None, corona=True, lado=1, m_t=(techo, techo2)):
        c = box(x - w / 2, y0, x + w / 2, y0 + h); v = ventanas(vent, z); P(c.difference(v), z, m)
        k = max(3, round(w / .42)); pa = (w + .5) / k; yb = y0 + h - .2
        P(unary_union([box(x - w / 2 - .25, yb, x + w / 2 + .25, yb + .5)] + [Point(x - w / 2 - .25 + pa * (i + .5), yb + .02).buffer(pa * .42, 12) for i in range(k)]), z + .12, m, .08); P(box(x - w / 2 - .27, yb + .42, x + w / 2 + .27, yb + .54), z + .2, oro, .05)
        if htecho: cono(x, yb + .5, w + .95, htecho, z + .22, m_t[0], m_t[1], filas, True, lado)
        # piedras en relieve salteadas
        ya = []
        for _ in range(int(w * h * .42)):
            px, py = x + (rng.random() - .5) * (w - .7), y0 + .3 + rng.random() * (h - 1.1); s = box(px - .2, py - .09, px + .2, py + .09).buffer(.03)
            if not s.intersects(v.buffer(.3)) and all(s.distance(t) > .16 for t in ya): P(s, z + .05, m, .035); ya.append(s)

    def arbol(x, y, r, h, z, capas=3):
        P(box(x - .09, y - h, x + .09, y), z - .05, madera)
        for i in range(capas):
            rr = r * (1 - .27 * i); n = 11 - 2 * i; g = unary_union([Point(x + rr * .8 * math.cos(a), y + .12 * i + rr * .8 * math.sin(a)).buffer(rr * .30, 14) for a in np.linspace(0, 6.283, n, endpoint=False)] + [Point(x, y + .12 * i).buffer(rr * .84, 30)]); P(g, z + .1 * i, col2 if i % 2 == 0 else col1, .04)

    def pino(x, y, w, h, z, m, m2):
        P(box(x - .1, y - .5, x + .1, y + .4), z - .05, madera); n = 5
        for i in range(n):
            a = y + h * i / n * .86; ww = w * (1 - i / n * .84); k = 6; on = [(x - ww / 2 + ww * j / k, a - (.14 if j % 2 else 0)) for j in range(k + 1)]; P(Polygon(on + [(x, a + h / n * 1.75)]), z + .05 * i, m if i % 2 else m2, .035)

    if q == 'a':       # torres del fondo
        torre(-4.3, 0, 1.9, 10.6, 0, pared2, [(-4.3, 8.3, .62, 1.3), (-4.3, 5.9, .62, 1.3)], 7, 4.3, lado=-1); torre(4.6, 0, 1.8, 9.2, 0, pared2, [(4.6, 7.0, .6, 1.25)], 7, 4.1)
        torre(0, 0, 2.7, 12.5, .5, pared2, [(-.62, 9.8, .62, 1.5), (.62, 9.8, .62, 1.5), (0, 7.5, .7, 1.4)], 9, 5.0); torre(-1.95, 0, 1.15, 10.4, 1.0, pared2, [(-1.95, 8.8, .42, .9)], 5, 2.9, lado=-1); torre(2.0, 0, 1.15, 11.2, 1.0, pared2, [(2.0, 9.6, .42, .9)], 5, 2.9)
    if q == 'b':       # cuerpo principal con roseton
        cu = Polygon([(-3.3, 0), (3.3, 0), (3.3, 6.7), (0, 10.4), (-3.3, 6.7)]); ro = Point(0, 7.0).buffer(1.0, 48); V = [(-1.7, 3.5, .8, 2.2), (0, 3.5, .9, 2.35), (1.7, 3.5, .8, 2.2)]; v = ventanas(V, 0); P(cu.difference(v).difference(ro), 0, pared)
        P(Point(0, 7).buffer(1.22, 48).difference(ro), .1, oro, .06); P(unary_union([af.rotate(af.scale(Point(0, 7.56).buffer(.2, 16), .8, 2.05), a, origin=(0, 7)) for a in range(0, 360, 45)] + [Point(0, 7).buffer(.24, 20)] + [Point(0, 7).buffer(1.02, 40).difference(Point(0, 7).buffer(.93, 40))]), .04, oro, .04); P(ro.buffer(.05), -.16, luz, .02)
        te = cu.exterior.buffer(.01); borde = Polygon([(-3.75, 6.35), (0, 10.55), (3.75, 6.35), (3.75, 6.95), (0, 11.15), (-3.75, 6.95)]); P(borde, .16, techo, .1); P(Polygon([(-3.55, 6.38), (0, 10.3), (3.55, 6.38), (3.45, 6.38), (0, 10.16), (-3.45, 6.38)]).buffer(.03), .24, oro, .05); P(Point(0, 11.2).buffer(.2), .3, oro, .12); P(box(-.035, 11.2, .035, 12.3), .28, oro, .05)
        for s in (-1, 1): torre(s * 3.75, 0, 2.15, 8.3, .6, pared, [(s * 3.75, 6.0, .72, 1.5), (s * 3.75, 3.7, .72, 1.5)], 8, 4.9, lado=s); torre(s * 5.9, 0, 1.6, 6.0, .3, pared, [(s * 5.9, 4.1, .56, 1.15)], 6, 3.7, lado=s)
    if q == 'c':       # muralla y puerta
        pu = arco(0, 0, 2.7, 3.7, .95); mu = unary_union([box(-7.2, 0, 7.2, 3.9), almenas(-7.2, 7.2, 3.9, 13, .62)]); P(mu.difference(pu), 0, pared); P(box(-7.2, 3.35, 7.2, 3.5), .08, oro, .05)
        cu = unary_union([box(-2.3, 0, 2.3, 5.0), almenas(-2.3, 2.3, 5.0, 5, .6)]); P(cu.difference(pu), .35, pared); P(pu.buffer(.26).difference(pu), .46, oro, .08); P(box(-2.3, 4.45, 2.3, 4.6), .44, oro, .05)
        for s in (-1, 1):
            hoja_ = pu.intersection(box(min(0, s * 3), 0, max(0, s * 3), 5)).buffer(-.03); P(hoja_, .12, madera, .08)
            for k in range(1, 5): P(box(-.02 + s * k * .27, 0, .02 + s * k * .27, 4).intersection(hoja_), .18, pap('#5d3824'), .02)
            for y in (.7, 2.0): P(box(min(s * .1, s * 1.25), y, max(s * .1, s * 1.25), y + .15).intersection(hoja_), .2, oro, .04)
            P(Point(s * .24, 1.45).buffer(.11), .24, oro, .08); torre(s * 6.7, 0, 2.7, 5.9, .55, pared, [(s * 6.7, 3.7, .86, 1.6)], 9, 4.7, lado=s)
            e = Polygon([(s * 2.95, 4.15), (s * 4.15, 4.15), (s * 4.15, 2.6), (s * 3.55, 2.1), (s * 2.95, 2.6)]); P(e, .12, techo, .04); P(af.scale(e, .6, .6), .18, oro, .03)
    if q == 'd':       # jardin
        on = lambda y, a, f, n: Polygon([(-9.2, -.2)] + [(x, y + a * math.sin(x * f + n) + .25 * math.sin(x * 1.7 + n * 2)) for x in np.linspace(-9.2, 9.2, 90)] + [(9.2, -.2)])
        cam = Polygon([(-.9, 2.3), (.9, 2.3), (1.3, 1.5), (2.2, .7), (2.9, -.2), (-2.5, -.2), (-1.7, .7), (-1.2, 1.5)]); P(on(1.75, .35, .62, .6), 0, col1); P(cam, .1, pared, .05)
        for x, y, w, h in ((-8.0, 1.9, 1.7, 3.6), (-6.6, 1.7, 1.4, 2.8), (8.1, 1.8, 1.7, 3.3), (6.9, 1.6, 1.3, 2.5)): pino(x, y, w, h, .25, col1, col2)
        arbol(-4.3, 3.0, .95, 1.5, .4); arbol(4.3, 3.0, .95, 1.5, .4); arbol(-3.0, 2.2, .62, .9, .7); arbol(3.05, 2.2, .62, .9, .7)
        i, d = on(1.05, .3, .5, 2.2).intersection(box(-10, -1, -1.5, 5)), on(1.05, .3, .5, 2.2).intersection(box(1.9, -1, 10, 5)); P(i.buffer(.2).buffer(-.2), .6, col2); P(d.buffer(.2).buffer(-.2), .6, col2)
        fl, _ = mat('flor', Base_Color=col(TEMA[7]), Roughness=.8); fl2, _ = mat('flor2', Base_Color=col(TEMA[2]), Roughness=.8); ho = pap(TEMA[6]); R = [rosa(fl, 2, 20, 1, 1, 9, 13), rosa(fl2, 5, 20, 1, 1, 9, 13)]
        for k in range(30):
            s = -1 if k % 2 else 1; x = s * (2.9 + rng.random() ** .8 * 5.9); y = .15 + rng.random() * .75; r = .24 + rng.random() * .22; o = bpy.data.objects.new('r', R[k % 3 == 0].data); bpy.context.collection.objects.link(o); pone(o, (x, y, .95 + rng.random() * .2), (rng.uniform(-.5, .2), rng.uniform(-.4, .4), rng.random() * 6), r)
            for j in range(2): h = hoja(ho, .5, .5, .2); pone(h, (x, y, .85), (0, -.3, rng.random() * 6.28), 1)
        for r in R: r.hide_render = True
    luz_s = sol((.55, -.75, -1.25), 2.05, '#fff2e2' if color != 'noche' else '#cfd8ff', .12); mundo('#ffffff' if color != 'noche' else '#8c93d8', .44 if color != 'noche' else .42); area((6, 12, 12), (0, 8, 0), 8, 110, '#ffffff')
    camara((0, AL / 2, 30), (0, AL / 2, 0), orto=AL); W, H = 900, 1000
    rinde('%s/cas-%s-%s.png' % (TMP, q, color), W * 1.25 * esc, H * 1.25 * esc, 48); webp('%s/cas-%s-%s.png' % (TMP, q, color), '%s/castillo-%s-%s.webp' % (ARTE, q, color), W, H, 80, 80)

if q == 'tapa':        # cubierta de tela con filigrana dorada en relieve, 8 x 11
    m, b = mat('tela', Base_Color=col(TEMA[8]), Roughness=.82, Sheen_Weight=.35); nt = m.node_tree
    tejido_mat(m, b, .062, .8, .03); oro = metal('oro', '#e8b95a', .27)
    W, H = 8.0, 11.0; P = box(-W / 2, -H / 2, W / 2, H / 2).buffer(-.25).buffer(.25, 8); papel(P, 0, m, .3, .08)
    lomo = box(-W / 2, -H / 2, -W / 2 + .8, H / 2); papel(box(-W / 2 + .78, -H / 2, -W / 2 + .86, H / 2), .225, mat('surco', Base_Color=col('#000000'), Roughness=1)[0], .02, .0)
    marco = lambda d, t: P.buffer(-d, join_style=2).difference(P.buffer(-d - t, join_style=2)); cx = .42
    M = lambda d, t: box(-W / 2 + .95 + d, -H / 2 + .12 + d, W / 2 - .12 - d, H / 2 - .12 - d).difference(box(-W / 2 + .95 + d + t, -H / 2 + .12 + d + t, W / 2 - .12 - d - t, H / 2 - .12 - d - t))
    papel(M(.16, .09), .24, oro, .05, .02); papel(M(.34, .035), .24, oro, .04, .012)
    x0, x1, y0, y1 = -W / 2 + .95 + .5, W / 2 - .12 - .5, -H / 2 + .62, H / 2 - .62; mx = (x0 + x1) / 2
    def pinta(l, r=.05):
        for p, n in l: k = len(p); tubo(np.c_[p, np.full(k, .25)], r * (.62 + .2 * n), oro, radios=adelgaza(k, 1, .5)); esfera((p[-1, 0], p[-1, 1], .25), r * (1.25 + .25 * n), oro, 20)
    def esquina(sx, sy):
        cxx, cyy = (x0 if sx > 0 else x1), (y0 if sy > 0 else y1); l = []
        for f in (lambda p: p, lambda p: p[:, ::-1]):
            for p, n in ((roleo(.28, .30, .10, 2.9, .98, 1), 2), (roleo(.95, .30, -.03, 2.35, .86, 1, 70, 3.4), 1), (roleo(1.30, .36, .62, .95, .95, 1), 1), (roleo(.62, .44, .95, 1.15, .9, -1), 1)): l.append((f(p), n))
        pinta([(np.c_[cxx + sx * p[:, 0], cyy + sy * p[:, 1]], n) for p, n in l]); esfera((cxx + sx * 1.62, cyy + sy * 1.62, .27), .07, oro, 20); esfera((cxx + sx * 1.82, cyy + sy * 1.82, .27), .045, oro, 20)
        for a, L in ((math.pi / 4 - .42, .62), (math.pi / 4 + .42, .62), (math.pi / 4, .95)): h = hoja(oro, L, .40, .03); pone(h, (cxx + sx * .18, cyy + sy * .18, .28 + .03 * (L > .7)), (0, 0, math.atan2(sy * math.sin(a), sx * math.cos(a))), 1)
        esfera((cxx + sx * .16, cyy + sy * .16, .27), .12, oro, 24)
    for sx in (-1, 1):
        for sy in (-1, 1): esquina(sx, sy)
    for sy in (-1, 1):
        cy = sy * 3.1; l = []
        for s in (-1, 1): g = guia(0, 0, math.pi / 2 - s * 1.2, 2.3, .95, -s, 1, (.3,), .55); l += [(np.c_[mx + p[:, 0], cy + sy * p[:, 1] * .9], n) for p, n in g]
        pinta(l, .045); c = af.translate(af.scale(Point(0, 0).buffer(.19, 24), .75, 1.25), mx, cy + sy * .05); papel(c, .27, oro, .1, .05)
    sol((.5, -.6, -1.5), 2.2, '#fff1dc', .2); mundo('#ffffff', .4, '#ffffff'); area((-4, 8, 7), (0, 0, 0), 5, 420, '#fff6e6'); area((5, -2, 5), (0, 0, 0), 3, 120); camara((0, 0, 20), (0, 0, 0), orto=H)
    rinde('%s/cas-tapa-%s.png' % (TMP, color), 1000 * esc, 1375 * esc, 64); webp('%s/cas-tapa-%s.png' % (TMP, color), '%s/castillo-tapa-%s.webp' % (ARTE, color), 760, 1045, 78, 90)

if q == 'filo':        # adorno dorado para separar secciones
    oro = metal('oro', '#e8b95a' if color != 'plata' else '#dfe4ec', .25); l = []
    for s in (-1, 1):
        for g, k in ((guia(.35, .02, .62, 3.9, .95, -1, 2, (.22, .5), .46), .05), (guia(.35, -.02, -.62, 3.0, .95, 1, 1, (.3,), .46), .042)): l += [(np.c_[s * p[:, 0], p[:, 1]], n) for p, n in g]
        for a, L in ((.0, .9), (.55, .6), (-.55, .6)): h = hoja(oro, L, .36, .03); pone(h, (s * .2, 0, .04 if L < .7 else .07), (0, 0, a if s > 0 else math.pi - a), 1)
    for p, n in l: k = len(p); tubo(np.c_[p, np.zeros(k)], .05 * (.62 + .2 * n), oro, radios=adelgaza(k, 1, .5)); esfera((p[-1, 0], p[-1, 1], 0), .05 * (1.25 + .25 * n), oro, 20)
    c = af.scale(Point(0, 0).buffer(.2, 24), .8, 1.35); papel(c, .06, oro, .12, .06); estudio(1.1); camara((0, 0, 20), (0, 0, 0), orto=8.4)
    rinde('%s/cas-filo-%s.png' % (TMP, color), 1400 * esc, 700 * esc, 64); webp('%s/cas-filo-%s.png' % (TMP, color), '%s/castillo-filo.webp' % ARTE, 620 if esc == 1 else None, None, 80, 88, True)

if q == 'nube':        # nube de papel en tres capas
    for i, (k, c) in enumerate(((1, '#ffffff'), (.8, '#ffffff'), (.56, '#ffffff'))):
        g = unary_union([Point(x * 3.2 * k, y * k + .0).buffer(r * k, 30) for x, y, r in ((-1, 0, .72), (-.62, .38, .86), (-.1, .78, 1.12), (.45, .46, .92), (.82, .12, .78), (1.06, -.1, .55))] + [box(-3.3 * k, -.72 * k, 3.4 * k, .2 * k)]).intersection(box(-9, -.62 * k, 9, 9)); papel(af.translate(g, .25 * i, -.12 * i).buffer(.14).buffer(-.28).buffer(.14), .22 * i, pap(c), .05, .015)
    sol((.55, -.75, -1.25), 2.0, '#fff2e2', .12); mundo('#ffffff', .46); camara((0, .6, 20), (0, .6, 0), orto=9.6); rinde('%s/cas-nube-%s.png' % (TMP, color), 900 * esc, 420 * esc, 40); webp('%s/cas-nube-%s.png' % (TMP, color), '%s/castillo-nube.webp' % ARTE, 460 if esc == 1 else None, None, 78, 82, True)

if q == 'libro':       # libro abierto visto de frente
    m, b = mat('hoja', Base_Color=col('#fbf2df' if color != 'noche' else '#e9ddc8'), Roughness=.9); relieve_mat(m, b, 3, .12, .05, 5); ca, cb = mat('canto', Base_Color=col('#efe0c0'), Roughness=.9); nt = ca.node_tree; n = nt.nodes.new('ShaderNodeTexNoise'); mp = nt.nodes.new('ShaderNodeMapping'); tc = nt.nodes.new('ShaderNodeTexCoord'); mp.inputs['Scale'].default_value = (.3, .3, 60); r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = col('#b9a27a'); r.color_ramp.elements[1].color = col('#fff4da'); r.color_ramp.elements[0].position = .38; r.color_ramp.elements[1].position = .6; nt.links.new(tc.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], n.inputs['Vector']); nt.links.new(n.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], cb.inputs['Base Color'])
    tp, _ = mat('tapa', Base_Color=col(TEMA[8]), Roughness=.6); oro = metal('oro', '#e8b95a', .3); F = 6.4
    for s in (-1, 1):
        x = np.linspace(0, 1, 60); alto = lambda x, k: .12 + (1.15 - .09 * k) * np.clip(1 - np.exp(-x * 9), 0, 1) * (1 - .30 * x ** 1.5) - .10 * k * x
        for k in range(3):   # unas hojas sueltas encima
            Pz = np.zeros((60, 12, 3)); L = 10.2 - k * .16
            for j, y in enumerate(np.linspace(-F / 2, F / 2, 12)): Pz[:, j] = np.stack([s * x * L, np.full(60, y), alto(x, 0) + .03 * (2 - k) + .10 * (2 - k) * x ** 2], 1)
            rejilla(Pz, m)
        V = []; X = s * x * 10.2; z = alto(x, 0)
        for y, sg in ((-F / 2, -1),): rejilla(np.stack([np.stack([X, np.full(60, y), np.full(60, .06)], 1), np.stack([X, np.full(60, y), z], 1)], 1), ca)
        rejilla(np.array([[[s * 10.2, -F / 2, .06], [s * 10.2, -F / 2, z[-1]]], [[s * 10.2, F / 2, .06], [s * 10.2, F / 2, z[-1]]]]), ca); caja((s * 5.35, 0, -.02), (10.7, F + .6, .14), tp, .05)
    sombra(-.1); sol((.4, .5, -1.4), 1.5, '#fff2e2' if color != 'noche' else '#cfd6ff', .2); mundo('#ffffff', .42); area((0, -8, 9), (0, 0, 0), 8, 130); camara((0, -24, 12.5), (0, .2, .2), lente=50, arriba='Z'); bpy.context.scene.camera.data.sensor_width = 36; bpy.context.scene.camera.data.lens = 40
    rinde('%s/cas-libro-%s.png' % (TMP, color), 1500 * esc, 560 * esc, 56); webp('%s/cas-libro-%s.png' % (TMP, color), '%s/castillo-libro-%s.webp' % (ARTE, color), 1100 if esc == 1 else None, None, 80, 85, True)
