# Arte de "Charra" (XV): gamuza, piteado, botonadura, hebilla, sombrero, herradura y rosas.  Uso: charra.py <boton|cadena|hebilla|cinto|greca|gamuza|sombrero|herradura|rosas> <variante> [escala]
import sys
from formas import *
from shapely.geometry import Point, box, Polygon
from shapely import affinity as af

q, var = sys.argv[1], sys.argv[2]; esc = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
sc = limpia(); rng = np.random.default_rng(8)
PLATA, ORO = ('#e4e7ee', .24), ('#e9b650', .24)
mt = lambda t: metal('m', t[0], t[1])


def hilo_mat(tipo):
    """Hilo de pita (fibra clara) o hilo metalico."""
    if tipo == 'pita': return mat('pita', Base_Color=col('#f3e7c8'), Roughness=.55, Sheen_Weight=.3)[0]
    c = '#dfe3ea' if tipo == 'plata' else '#e2b04c'; return mat('hilo', Base_Color=col(c), Metallic=.75, Roughness=.36)[0]


def iguala(p, paso):
    d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); s = np.arange(0, d[-1], paso); return np.stack([np.interp(s, d, p[:, 0]), np.interp(s, d, p[:, 1])], 1), s / max(d[-1], 1e-6)


def satin(p, w, L, paso=.022, alto=.05, inc=.45, z=0.0):
    """Puntadas atravesadas a lo largo de una curva; w(t) es el ancho."""
    c, t = iguala(p, paso); T = np.gradient(c, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9
    for i in range(len(c)):
        n = np.array([-T[i, 1], T[i, 0]]); a = w(t[i]); v = n * a / 2 + T[i] * inc * a / 2; k = np.linspace(-1, 1, 6); pts = c[i] + np.outer(k, v); zz = z + (alto * min(1, a / .1)) * np.sqrt(np.clip(1 - k ** 2, 0, 1)) + .006 * rng.random(); L.append([(x, y, h, paso * .60) for (x, y), h in zip(pts, zz)])


def hojita(x, y, a, l, an, L, paso=.022):
    """Hoja bordada en dos mitades que se juntan en la vena."""
    u = np.arange(.03, .99, paso / l); d = np.array([math.cos(a), math.sin(a)]); n = np.array([-d[1], d[0]])
    for s in (-1, 1):
        for t in u: w = an * math.sin(math.pi * t ** .8) ** .9; p0 = np.array([x, y]) + d * l * t; p1 = p0 + n * s * w + d * w * .55; k = np.linspace(0, 1, 5); pts = p0 + np.outer(k, p1 - p0); L.append([(px, py, .045 * math.sin(math.pi * (.15 + .75 * q_)), paso * .6) for (px, py), q_ in zip(pts, k)])


def flor(x, y, r, n, L, paso=.022, gira=0.0):
    for i in range(n): a = gira + i * 2 * math.pi / n; hojita(x + .22 * r * math.cos(a), y + .22 * r * math.sin(a), a, r * .80, r * .30, L, paso)
    for k in np.linspace(0, math.pi, int(.4 * r / paso) + 4, endpoint=False): d = np.array([math.cos(k), math.sin(k)]) * r * .24; v = np.linspace(-1, 1, 6); L.append([(x + d[0] * s, y + d[1] * s, .06 + .05 * math.sqrt(max(0, 1 - s * s)), paso * .6) for s in v])


def cuerda(f, n, r, m, vueltas, paso_r=.5):
    """Dos cabos torcidos que siguen la curva cerrada f(t)."""
    t = np.linspace(0, 1, n, endpoint=False); c = np.array([f(x) for x in t]); T = np.roll(c, -1, 0) - np.roll(c, 1, 0); T /= np.linalg.norm(T, axis=1)[:, None]; N = np.stack([-T[:, 1], T[:, 0], np.zeros(n)], 1)
    for k in (0, math.pi): a = t * vueltas * 2 * math.pi + k; tubo(c + N * (np.cos(a) * r * paso_r)[:, None] + np.stack([np.zeros(n), np.zeros(n), np.sin(a) * r * paso_r], 1), r * .62, m, True, 4)


def luces(f=1.0, piso=False): estudio(.62 * f, fondo='#9aa0ab', f_fondo=.42); area((-2, 6, 4), (0, 0, 0), 1.2, 90 * f, tamy=4)


if q == 'boton':       # botonadura: disco repujado con orilla de cordon
    p, o = mt(PLATA), mt(ORO if var == 'oro' else PLATA); torno([(1.0, 0), (1.02, .06), (.95, .13), (.80, .12), (.74, .09), (.55, .20), (.3, .33), (.0, .38)], p, 96, 6); cuerda(lambda t: (.93 * math.cos(6.2832 * t), .93 * math.sin(6.2832 * t), .13), 260, .075, o, 24)
    for k in range(10): a = k * math.pi / 5; h = hoja(o, .52, .34, -.30); pone(h, (.22 * math.cos(a), .22 * math.sin(a), .31), (0, .46, a))
    esfera((0, 0, .40), .15, o, 32, (1, 1, .7)); [esfera((.66 * math.cos(a), .66 * math.sin(a), .15), .05, o, 16) for a in np.linspace(0, 6.2832, 20, endpoint=False) + .157]; luces(); camara((0, 0, 12), (0, 0, 0), orto=2.16); rinde('%s/ch-boton-%s.png' % (TMP, var), 300 * esc, 300 * esc, 72); webp('%s/ch-boton-%s.png' % (TMP, var), '%s/charra-boton-%s.webp' % (ARTE, var), 190, 190, 84, 88)

if q == 'cadena':      # cadenilla que une dos botones
    p = mt(PLATA if var != 'oro' else ORO)
    for i in range(7): x = -1.5 + i * .5; f = i % 2; tubo([(x + .36 * math.cos(a) * 1.0, .17 * math.sin(a) * (0.25 if f else 1), -.06 * (x / 1.5) ** 2 * 0 + .17 * math.sin(a) * (1 if f else .1) - 0) for a in np.linspace(0, 6.2832, 26, endpoint=False)], .062, p, True, 5)
    luces(); camara((0, 0, 12), (0, 0, 0), orto=4.0); rinde('%s/ch-cadena-%s.png' % (TMP, var), 480 * esc, 120 * esc, 72); webp('%s/ch-cadena-%s.png' % (TMP, var), '%s/charra-cadena-%s.webp' % (ARTE, var), 240, 60, 84, 88)

if q == 'hebilla':     # hebilla de plata con roleos de oro; el centro queda liso para las iniciales
    pl, oro = mt(PLATA), mt(ORO); rb = lambda w, h, r: box(-w / 2, -h / 2, w / 2, h / 2).buffer(-r).buffer(r, 24); fo = rb(9.2, 6.6, 1.5); papel(fo, 0, pl, .34, .09); papel(fo.buffer(-.5), .2, mat('fondo', Base_Color=col('#3a3d46'), Metallic=1, Roughness=.5)[0], .06, .01)
    def orilla(d):
        r = fo.buffer(-d).exterior; return lambda t: (*r.interpolate(t, normalized=True).coords[0], .27)
    cuerda(orilla(.24), 620, .17, pl, 62); tubo([orilla(.52)(t) for t in np.linspace(0, 1, 200, endpoint=False)], .055, oro, True)
    ov = af.scale(Point(0, 0).buffer(1, 90), 2.15, 1.7); papel(ov, .36, mat('placa', Base_Color=col('#eef0f5'), Metallic=1, Roughness=.34)[0], .12, .05); cuerda(lambda t: (2.15 * math.cos(6.2832 * t), 1.7 * math.sin(6.2832 * t), .46), 300, .11, oro, 34)
    l = []
    for sx in (-1, 1):
        for sy in (-1, 1):
            for p_, n_ in guia(2.35, .18, .62, 3.5, .98, -1, 1, (.22, .50), .5) + guia(1.5, 1.75, .18, 2.5, .92, 1, 0) + [(roleo(2.3, .10, -.05, 1.5, .8, 1), 1)]: l.append((np.c_[sx * p_[:, 0], sy * p_[:, 1]], n_))
        for a, L_ in ((0, 1.15), (.5, .8), (-.5, .8)): h = hoja(oro, L_, .42, .05); pone(h, (sx * 2.45, 0, .36), (0, 0, a if sx > 0 else math.pi - a))
    for p_, n_ in l: k = len(p_); tubo(np.c_[p_, np.full(k, .30)], .075 * (.7 + .25 * n_), oro, radios=adelgaza(k, 1, .5)); esfera((p_[-1, 0], p_[-1, 1], .32), .105 + .03 * n_, oro, 20)
    for sx in (-1, 1):
        for sy in (-1, 1): r0 = rosa(pl, 3, 22, 1, .52); pone(r0, (sx * 3.72, sy * 2.42, .22))
    luces(1.05); sombra(-.25); camara((0, 0, 20), (0, 0, 0), orto=9.9); rinde('%s/ch-hebilla.png' % TMP, 1000 * esc, 730 * esc, 90); webp('%s/ch-hebilla.png' % TMP, '%s/charra-hebilla.webp' % ARTE, 720 if esc == 1 else None, None, 82, 88, fin=.05)

if q in ('cinto', 'greca'):
    L = []; hm = hilo_mat('pita' if q == 'cinto' else var)
    def tramo(dx, flip=1):   # un tramo de guia de 6 de largo sobre el eje X
        t = np.linspace(0, 1, 160); on = np.stack([dx + 6 * t, flip * .62 * np.sin(t * 2 * np.pi)], 1); satin(on, lambda u: .13, L)
        for x, s, lado in ((1.5, 1, 1), (4.5, -1, -1)):
            x0 = dx + x; y0 = flip * .62 * s; flor(x0, -flip * s * .42, .62, 8, L, gira=.2)
            for d in (-1, 1):
                m_ = flip * s; p = roleo(x0 + d * .05, flip * .62 * s + m_ * .04, m_ * (math.pi / 2 - d * .10), 1.75, 1.10, -d * m_, cierra=1.5); satin(p, lambda u: .16 * (1 - .5 * u), L); hojita(x0 + d * 1.02, m_ * .66, m_ * (math.pi / 2 - d * .62), .64, .17, L); hojita(x0 + d * .66, m_ * .18, m_ * (-math.pi / 2 + d * 1.15), .52, .14, L)
        for x in (0, 3): hojita(dx + x + .05, 0.02, .9 * flip * (1 if x == 0 else -1), .78, .20, L); hojita(dx + x - .05, -.02, math.pi + .9 * flip * (1 if x == 0 else -1), .78, .20, L)
    for k in range(-1, 3): tramo(6 * k)
    for s in (-1, 1):
        for y, w in ((1.52, .10), (1.78, .05)): satin(np.array([[-6, s * y], [18, s * y]], float), lambda u, w=w: w, L, inc=1.1)
        for x in np.arange(-6, 18, .375): satin(np.array([[x, s * 1.60], [x + .1875, s * 1.70], [x + .375, s * 1.60]]), lambda u: .045, L, inc=.2)
    hilos(L, 1.0, hm, 2)
    if q == 'cinto':
        m, b = mat('cuero', Base_Color=col('#1d1513' if var == 'negro' else '#5b2f19'), Roughness=.5, Coat_Weight=.25, Coat_Roughness=.35); relieve_mat(m, b, 7, .35, .03, 8); relieve_mat(m, b, 26, .4, .015, 3, 'Object', 'VORONOI'); papel(box(-8, -2.15, 20, 2.15), -.22, m, .22, .09); sombra(-.45)
    else: sombra(-.012)
    sol((.5, -.7, -1.0), 2.3, '#fff6e8', .08); estudio(.35, fondo='#aeb4bf', f_fondo=.5); H = 4.7 if q == 'cinto' else 3.9; camara((6, 0, 20), (6, 0, 0), orto=12)
    rinde('%s/ch-%s-%s.png' % (TMP, q, var), 1200 * esc, round(100 * H) * esc, 56); q == 'cinto' and empareja('%s/ch-%s-%s.png' % (TMP, q, var)); im = webp('%s/ch-%s-%s.png' % (TMP, q, var), '%s/charra-%s-%s.webp' % (ARTE, q, var), 640, round(640 * H / 12), 76, 80)
    if q == 'greca':
        from PIL import Image
        v = im.transpose(Image.ROTATE_90); f = '%s/charra-%sv-%s.webp' % (ARTE, q, var); v.save(f, quality=76, alpha_quality=80, method=6); print(os.path.basename(f), v.size, os.path.getsize(f) // 1024, 'KB')

if q == 'gamuza':      # textura de gamuza que se repite, en gris para tenirla con CSS
    from PIL import Image; from scipy import ndimage as ndi
    N = 480; g = lambda s, sg: ndi.gaussian_filter(np.random.default_rng(s).normal(size=(N, N)), sg, mode='wrap'); nz = lambda a: (a - a.mean()) / a.std(); im = .80 + .030 * nz(g(1, 46)) + .030 * nz(g(2, 18)) + .020 * nz(g(3, (1.1, .5))) + .028 * nz(g(4, .7)); d = nz(ndi.gaussian_filter(np.random.default_rng(5).normal(size=(N, N)), (30, 7), mode='wrap')); im += .022 * d
    Image.fromarray((np.clip(im, 0, 1) * 255).astype('uint8')).convert('RGB').save('%s/charra-gamuza.webp' % ARTE, quality=62, method=6); print('charra-gamuza', os.path.getsize('%s/charra-gamuza.webp' % ARTE) // 1024, 'KB')

if q == 'sombrero':    # sombrero de charro con galon bordado
    F, H = {'negro': ('#151314', 'plata'), 'vino': ('#5a1020', 'oro'), 'blanco': ('#efe4cf', 'oro'), 'rosa': ('#a92c5c', 'plata')}[var]; fm, b = mat('fieltro', Base_Color=col(F), Roughness=.95, Sheen_Weight=.5, Sheen_Roughness=.5); relieve_mat(fm, b, 60, .25, .01, 4); nu, nr = 220, 90; A = np.linspace(0, 2 * np.pi, nu, endpoint=False)
    def perfil(r, a):        # altura del ala y de la copa para cada radio
        ala = 1.55 * np.clip((r - 1.55) / 2.9, 0, 1) ** 2.1 * (.72 + .28 * np.cos(2 * a)) + .30 * np.clip((r - 3.9) / .55, 0, 1); return ala
    R = np.concatenate([np.linspace(1.35, 4.25, nr - 14), 4.25 + .16 * np.sin(np.linspace(0, math.pi, 14))]); P = np.zeros((nu, nr, 3))
    for i, a in enumerate(A): z = perfil(R, a); z[-14:] += .16 * (1 - np.cos(np.linspace(0, math.pi, 14))); P[i] = np.stack([R * math.cos(a) * 1.06, R * math.sin(a), z], 1)
    o = rejilla(P, fm, 'ala', True); grosor(o, .05); C = [(1.42, -.05), (1.40, .5), (1.28, 1.3), (1.10, 2.1), (.92, 2.62), (.62, 2.92), (.25, 3.02), (0, 3.02)]; cp = cm(C, 80); Q = np.zeros((nu, len(cp), 3))
    for i, a in enumerate(A): h = np.clip((cp[:, 1] - 1.2) / 1.8, 0, 1); pz = 1 - .30 * h * np.exp(-((np.abs(np.arctan2(np.sin(a), np.cos(a)) + .0) - 1.15) / .42) ** 2) * (np.sin(a) * -1 > -2); Q[i] = np.stack([cp[:, 0] * pz * math.cos(a), cp[:, 0] * pz * math.sin(a), cp[:, 1] - .16 * h * np.exp(-(cp[:, 0] / .35) ** 2)], 1)
    rejilla(Q, fm, 'copa', True); hm = hilo_mat(H); me = mt(PLATA if H == 'plata' else ORO); L = []
    def sobre(p):            # lleva el bordado (angulo, radio) a la superficie del ala
        x, y, h, g = p; a, r = x, y; return (r * math.cos(a) * 1.06, r * math.sin(a), float(perfil(np.array([r]), a)[0]) + .04 + h * .9, g)
    def banda(r0, w, n, tipo):
        M = []
        for k in range(n):
            a0 = k * 2 * math.pi / n; s = 2 * math.pi / n * r0
            if tipo: 
                for d in (-1, 1): satin(roleo(s * .5 + d * .06, -w * .30, math.pi / 2 - d * 1.1, s * 1.15, .98, -d), lambda u: .11 * (1 - .5 * u), B := [], paso=.03); M += [[(a0 + x / r0, r0 + y, h, g) for x, y, h, g in z] for z in B]
                B = []; hojita(s * .5, -w * .25, math.pi / 2, w * .72, .12, B, .03); M += [[(a0 + x / r0, r0 + y, h, g) for x, y, h, g in z] for z in B]
        for y, g_ in ((r0 - w * .62, .07), (r0 + w * .62, .07)):
            B = []; satin(np.array([[0, 0], [2 * math.pi * y, 0]], float), lambda u: g_, B, paso=.03); M += [[(x / y, y + v, h, g) for x, v, h, g in z] for z in B]
        L.extend([[sobre(p) for p in z] for z in M])
    banda(3.45, .80, 30, 1); banda(2.35, .55, 24, 1); hilos(L, 1.0, hm, 1)
    for zz, r in ((.12, 1.50), (.52, 1.47)): tubo([(r * math.cos(a), r * math.sin(a), zz + .02) for a in np.linspace(0, 2 * math.pi, 120, endpoint=False)], .06, me, True)
    for a in np.linspace(0, 2 * math.pi, 22, endpoint=False): esfera((1.50 * math.cos(a), 1.50 * math.sin(a), .33), .10, me, 20)
    r_ = R[-7] ; tubo([(4.33 * math.cos(a) * 1.06, 4.33 * math.sin(a), float(perfil(np.array([4.33]), a)[0]) + .30) for a in np.linspace(0, 2 * math.pi, 200, endpoint=False)], .07, me, True)
    sombra(-.02); mundo('#c9ced8', .5, '#ffffff'); area((-6, -5, 9), (0, 0, 1), 4, 900, '#fff3e0'); area((7, -3, 6), (0, 0, 1), 3, 420, '#dfe8ff'); area((0, 9, 5), (0, 0, 1), 5, 520); camara((0, -22, 9.2), (0, 0, .95), lente=72, arriba='Z'); rinde('%s/ch-sombrero-%s.png' % (TMP, var), 1000 * esc, 560 * esc, 72); webp('%s/ch-sombrero-%s.png' % (TMP, var), '%s/charra-sombrero-%s.webp' % (ARTE, var), 780 if esc == 1 else None, None, 80, 86, fin=.14)

if q == 'herradura':
    me = mt(PLATA if var == 'plata' else ORO); t = np.linspace(-2.45, 2.45, 120); c = np.stack([1.25 * np.sin(t) * (1 - .10 * (np.abs(t) / 2.45) ** 3), -1.45 * np.cos(t), np.zeros(120)], 1); T = np.gradient(c, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; N = np.stack([-T[:, 1], T[:, 0], np.zeros(120)], 1); s = [(-.30, 0), (-.30, .12), (-.22, .17), (-.05, .17), (-.02, .10), (.08, .10), (.11, .17), (.24, .17), (.30, .12), (.30, 0)]; rejilla(np.stack([c + N * a + np.array([0, 0, b_]) for a, b_ in s], 1), me, 'h')
    for k in (12, 24, 36, 84, 96, 108): o = caja((c[k, 0] + N[k, 0] * .03, c[k, 1] + N[k, 1] * .03, .12), (.11, .11, .1), mat('clavo', Base_Color=col('#3a3a40'), Metallic=1, Roughness=.5)[0], .02, (0, 0, math.atan2(T[k, 1], T[k, 0])))
    luces(); camara((0, 0, 12), (0, 0, 0), orto=3.5); rinde('%s/ch-herradura-%s.png' % (TMP, var), 360 * esc, 400 * esc, 72); webp('%s/ch-herradura-%s.png' % (TMP, var), '%s/charra-herradura-%s.webp' % (ARTE, var), 200, None, 84, 88, True)

if q == 'rosas':       # ramo de tres rosas con hojas
    c = {'rojo': ('#7d0716', '#b80f25', '#d8243a'), 'rosa': ('#b02a5c', '#e0608c', '#f39ab6'), 'blanco': ('#e6cfae', '#f6ead2', '#fff8ea')}[var]; ms = []
    for h in c: m, b = mat('petalo', Base_Color=col(h), Roughness=.6, Sheen_Weight=.5, Subsurface_Weight=.08); ms.append(m)
    hm, b = mat('hoja', Base_Color=col('#25502c'), Roughness=.5); ruido_mat(hm, b, 'Base Color', 2.4, '#183a20', '#3c7040', 5)
    for x, y, z, r, s, rt in ((0, .15, .5, 1.75, 2, (-.25, 0, 0)), (-1.75, -.2, .1, 1.45, 5, (-.2, -.45, .6)), (1.75, -.15, .1, 1.48, 9, (-.2, .45, 1.2))): o = rosa(ms, s, 36, 1, r); pone(o, (x, y, z), rt)
    for x, y, a, l in ((-2.1, .2, 2.75, 1.9), (-2.1, -.4, 3.5, 1.8), (-.80, .42, 4.20, 1.75), (.80, .42, 5.22, 1.75), (2.1, -.4, 5.95, 1.8), (2.1, .2, .40, 1.9), (-1.0, .5, 2.1, 1.7), (1.0, .5, 1.05, 1.7), (-.3, .6, 1.75, 1.5), (-1.6, .4, 2.4, 1.6), (1.6, .4, .75, 1.6)): h = hoja(hm, l, .52, .18); pone(h, (x, y, -.35), (0, -.15, a))
    mundo('#aab2c0', .5, '#ffffff'); area((-5, 5, 8), (0, 0, 0), 3, 620, '#fff1de'); area((6, -4, 5), (0, 0, 0), 4, 220, '#d9e4ff'); camara((0, -1.5, 20), (0, -.05, 0), orto=8.4); rinde('%s/ch-rosas-%s.png' % (TMP, var), 900 * esc, 460 * esc, 64); webp('%s/ch-rosas-%s.png' % (TMP, var), '%s/charra-rosas-%s.webp' % (ARTE, var), 620 if esc == 1 else None, None, 80, 86, True, fin=.14)
