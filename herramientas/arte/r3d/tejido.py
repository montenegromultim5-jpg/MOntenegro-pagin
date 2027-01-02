# Arte de "Tejido" (baby shower): un punto de estambre suelto (con el se teje la pagina en el navegador), conejo y oso de ganchillo, bola de estambre, aguja y marco.
# Uso: tejido.py <punto|conejo|oso|bola|aguja|marco> <x|rosa|menta|azul> [escala]
import sys, math
import numpy as np
from formas import *

q, color = sys.argv[1], sys.argv[2]; esc = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
sc = limpia(); rng = np.random.default_rng(7)


def lana(nombre, c, pelo=.5):
    """Estambre: mate, con pelusa que aclara las orillas."""
    m, b = mat(nombre, Base_Color=col(c), Roughness=.95, Sheen_Weight=pelo, Sheen_Roughness=.4, Subsurface_Weight=.08); relieve_mat(m, b, 42, .35, .012, 4); return m


def torcido(P, r, paso, ref=(0, 0, 1), fase=0., radios=None, n=3):
    """Las tres hebras torcidas de un estambre que sigue los puntos P."""
    P = np.asarray(P, float); T = np.gradient(P, axis=0); d = np.linalg.norm(T, axis=1); T /= d[:, None] + 1e-9; s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); R = np.asarray(ref(P) if callable(ref) else np.tile(ref, (len(P), 1)), float); N = R - (R * T).sum(1)[:, None] * T; N /= np.linalg.norm(N, axis=1)[:, None] + 1e-9; B = np.cross(T, N); k = np.ones(len(P)) if radios is None else np.asarray(radios, float); o = []
    for i in range(n): a = 2 * np.pi * (s / paso + i / n) + fase; Q = P + (r * .52 * k)[:, None] * (np.cos(a)[:, None] * N + np.sin(a)[:, None] * B); o.append(np.column_stack([Q, k]))
    return o


# --- Ganchillo: puntos en V sobre una bola u ovalo
def ganchillo(a, b, m, pone_=None, w=.112, h=.100, base=None, aplana=1.0):
    """Ovalo de radio a (a lo ancho) y b (a lo alto), cubierto de puntos. pone_ = matriz 4x4."""
    M = pone_ or Matrix(); u = np.linspace(0, math.pi, 600); r, y = a * np.sin(u), -b * np.cos(u); s = np.concatenate([[0], np.cumsum(np.hypot(np.diff(r), np.diff(y)))]); nf = max(3, round(s[-1] / h)); ti = []; E = Matrix.Diagonal((1, 1, aplana, 1))
    for i in range(nf):
        si = (i + .5) * s[-1] / nf; r0, y0 = np.interp(si, s, r), np.interp(si, s, y); dr, dy = np.interp(si + .01, s, r) - np.interp(si - .01, s, r), np.interp(si + .01, s, y) - np.interp(si - .01, s, y); L = math.hypot(dr, dy); dr /= L; dy /= L; n = max(4, round(2 * math.pi * r0 / w)); hh = s[-1] / nf
        for k in range(n):
            t = 2 * math.pi * (k + .5 * (i % 2) + .1 * rng.normal()) / n; c, z = math.cos(t), math.sin(t); P = np.array([r0 * c, y0, r0 * z]); et = np.array([-z, 0, c]); es = np.array([dr * c, dy, dr * z]); no = np.array([dy * c, -dr, dy * z]); ww = 2 * math.pi * r0 / n
            for l in (-1, 1): q_ = cm([P - es * .70 * hh - no * .014, P - es * .22 * hh + et * l * .15 * ww + no * .020, P + es * .24 * hh + et * l * .31 * ww + no * .024, P + es * .66 * hh + et * l * .40 * ww - no * .012], 7); ti.append([tuple(M @ E @ Vector(p)) for p in q_])
    hilos(ti, w * .262, m, 2); e = esfera((0, 0, 0), 1, base or m, 48, (1, 1, 1)); e.matrix_world = M @ E @ Matrix.Diagonal((a * .988, b * .988, a * .988, 1)); return e


def en(c, rot=(0, 0, 0)): return Matrix.Translation(c) @ Euler([math.radians(v) for v in rot]).to_matrix().to_4x4()
def luces(f=1.0): mundo('#c9bfb4', .62, '#ffffff'); area((-5, 7, 8), (0, 1, 0), 4.5, 720 * f, '#fff4e6'); area((7, 2, 5), (0, 1, 0), 4, 210 * f, '#ffe3e6'); area((0, -3, 9), (0, 1, 0), 5, 130 * f)


if q == 'punto':      # cuatro puntos sueltos en gris; en el navegador se tinen y se acomodan en renglones
    from PIL import Image
    g = lana('gris', '#d9d9d9', .25); AL = .80; K = 200 * esc; W, H = round(1.2 * K), round(1.5 * K); hojas = []
    def punto(i, j, sem):
        r = np.random.default_rng(sem); ti = []
        for l in (-1, 1):
            p = cm([(l * .035, -.66, -.20), (l * .115, -.36, .05), (l * .215, .02, .135), (l * .285, .34, .07), (l * .275, .62, -.16)], 36) + r.normal(0, .010, 3); k = np.interp(np.linspace(0, 1, len(p)), [0, .3, .62, 1], [.62, 1.0, 1.06, .74]); p[:, 0] += i; p[:, 1] += j * AL; ti += torcido(p, .178, .46 * l, (0, 0, 1), r.uniform(0, 6.28), k)
        return hilos(ti, .178 * .56, g, 4)
    P = {(i, j): punto(i, j, 100 + (i % 2) + 2 * (j % 2)) for i in range(-3, 4) for j in range(-3, 4)}; fo = malla('fondo', [(-5, -5, -.30), (5, -5, -.30), (5, 5, -.30), (-5, 5, -.30)], [(0, 1, 2, 3)], g, False); fo.is_holdout = True
    mundo('#ffffff', .42); area((-3.4, 5.0, 5), (0, 0, 0), 2.6, 330, '#ffffff'); area((4, -2, 5), (0, 0, 0), 3, 60)
    for c in ((0, 0), (1, 0), (0, 1), (1, 1)):
        for k, o in P.items(): o.is_holdout = k != c
        camara((c[0], c[1] * AL - .10, 20), (c[0], c[1] * AL - .10, 0), orto=1.5); rinde('%s/te-p%d%d.png' % (TMP, *c), W, H, 90); hojas.append(Image.open('%s/te-p%d%d.png' % (TMP, *c)).convert('RGBA').resize((96, 120), Image.LANCZOS))
    A = Image.new('RGBA', (96 * 4, 120))
    for k, i in enumerate(hojas): A.paste(i, (96 * k, 0))
    a = np.asarray(A).astype(float); L = a[..., :3].mean(-1); t = np.percentile(L[a[..., 3] > 200], 93); L = np.clip(L / t, 0, 1.03) ** .56 * 248; Image.fromarray(np.dstack([L, L, L, a[..., 3]]).clip(0, 255).round().astype('uint8'), 'RGBA').save(ARTE + '/tejido-punto.webp', quality=86, method=6, alpha_quality=92); print('tejido-punto', os.path.getsize(ARTE + '/tejido-punto.webp') // 1024, 'KB')

if q in ('conejo', 'oso'):
    co = q == 'conejo'; pi = lana('piel', '#f6ead9' if co else '#c58a57'); cl = lana('claro', '#fff8ee' if co else '#f0d7b4'); ro = lana('rosa', '#eda7a5'); oj, _ = mat('ojo', Base_Color=col('#17110f'), Roughness=.08, Coat_Weight=1.0); hi = lana('hilo', '#5a382c', .1); bu = lana('bufanda', '#8cc3b0')
    ganchillo(1.04, .98, pi, en((0, 1.56, 0))); ganchillo(.92, 1.02, pi, en((0, .02, -.05))); ganchillo(.60, .66, cl, en((0, .00, .42)), aplana=.9)
    if co:
        for l in (-1, 1): ganchillo(.29, .92, pi, en((l * .47, 3.10, -.12), (0, 0, -l * 9)), aplana=.62); ganchillo(.155, .68, ro, en((l * .47, 3.05, .045), (0, 0, -l * 9)), aplana=.5)
    else:
        for l in (-1, 1): ganchillo(.37, .37, pi, en((l * .80, 2.32, -.05)), aplana=.62); ganchillo(.20, .20, ro, en((l * .78, 2.30, .16)), aplana=.5)
    ganchillo(.34 if co else .42, .25 if co else .32, cl, en((0, 1.33, .80 if co else .78)), aplana=.86); z = 1.14 if co else 1.15
    e = esfera((0, 1.43 if co else 1.47, z - .02), .105 if co else .135, ro if co else oj, 32, (1.15, .78, .7))
    tubo([(0, 1.37, z + .01), (0, 1.27, z + .02)], .018, hi, res=4)
    for l in (-1, 1): tubo(cm([(0, 1.27, z + .02), (l * .08, 1.215, z), (l * .165, 1.25, z - .05)], 14), .018, hi, res=4); esfera((l * .40, 1.60, .93), .105, oj, 40); tubo(cm([(l * .30, 1.79, .965), (l * .40, 1.83, .955), (l * .50, 1.79, .915)], 12), .015, hi, res=4); ganchillo(.17, .135, ro, en((l * .66, 1.36, .71), (0, l * 42, 0)), aplana=.35)
    for l in (-1, 1): ganchillo(.25, .60, pi, en((l * .86, .22, .44), (-38, 0, l * 34))); ganchillo(.38, .46, pi, en((l * .66, -.74, .62), (74, l * 14, 0))); ganchillo(.24, .24, ro, en((l * .735, -.70, 1.035), (0, l * 14, 0)), aplana=.30)
    if co:            # corazon que abraza
        t = np.linspace(0, 2 * np.pi, 400); X, Y = 16 * np.sin(t) ** 3, 13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t); cz = lana('corazon', '#e77f7d'); ti = []
        for j in range(-17, 13):
            x = np.sort([X[i] for i in range(399) if (Y[i] - j) * (Y[i + 1] - j) <= 0])
            if len(x) < 2: continue
            pa = [(x[0], x[-1])] if len(x) < 4 else [(x[0], x[1]), (x[2], x[3])]
            for a_, b_ in pa:
                for k in range(max(1, round((b_ - a_) / 2.0))):
                    c = a_ + (k + .5) * (b_ - a_) / max(1, round((b_ - a_) / 2.0)); f = lambda x_, y_: (x_ * .031, .30 + y_ * .031, 1.13 + .17 * math.sqrt(max(0, 1 - (x_ / 17) ** 2 - ((y_ + 2) / 17) ** 2)))
                    if j % 2 == 0:
                        for l in (-1, 1): ti.append([f(c, j - 1.0), f(c + l * .45, j), f(c + l * .85, j + 1.1)])
        hilos(ti, .0285, cz, 2); pl = papel(__import__('shapely').geometry.Polygon(np.stack([X, Y], 1)[:-1] * .0292).buffer(.03).buffer(-.045).simplify(.004), 0, cz, .16, .07); pl.location = (0, .30, 1.10)
    else:             # bufanda
        o = bpy.context.scene.objects; ti = []
        for j in range(4):
            n = 60
            for k in range(n):
                t = 2 * math.pi * (k + .5 * (j % 2)) / n; R = .80 + .07 * math.sin(math.pi * (j + .5) / 4); y = .70 + j * .085
                for l in (-1, 1): ti.append([(R * math.cos(t), y - .07, R * math.sin(t)), ((R + .03) * math.cos(t + l * .022), y, (R + .03) * math.sin(t + l * .022)), (R * math.cos(t + l * .040), y + .06, R * math.sin(t + l * .040))])
        for j in range(11):
            for k in range(5):
                x = .34 + (k - 2) * .095 + j * .012; y = .72 - j * .092; zz = .88 + .10 * math.sin(j / 10 * 2.2)
                for l in (-1, 1): ti.append([(x, y - .065, zz), (x + l * .025, y, zz + .025), (x + l * .042, y + .06, zz)])
        for k in range(8): x = .30 + k * .055 + .12; ti.append([(x, -.28, .96), (x + .02, -.40, .99), (x + .01, -.52, .97)])
        hilos(ti, .030, bu, 2); c_ = bpy.ops.mesh.primitive_torus_add(location=(0, .83, 0), rotation=(math.pi / 2, 0, 0), major_radius=.76, minor_radius=.16); bpy.context.object.data.materials.append(bu); caja((.44, .25, .86), (.46, 1.0, .06), bu, .03)
    luces(); top = 4.1 if co else 2.85; camara((0, top / 2 - .62, 30), (0, top / 2 - .62, 0), orto=top + 1.5); n = 'te-' + q; rinde('%s/%s.png' % (TMP, n), 620 * esc, 620 * esc * (top + 1.5) / 3.9, 80); webp('%s/%s.png' % (TMP, n), '%s/tejido-%s.webp' % (ARTE, q), round(430 * (1 if esc == 1 else esc)), None, 80, 88, recorta=True)

if q == 'bola':
    C = {'rosa': '#e9a3a2', 'menta': '#93c6b1', 'azul': '#94b6d6', 'x': '#e9a3a2'}[color]; m = lana('lana', C, .6); R = 1.45; esfera((0, 0, 0), R * .93, m, 64); ti = []; ref = lambda P: P / np.linalg.norm(P, axis=1)[:, None]
    for g_ in range(11):       # tandas de vueltas paralelas, cada tanda en otra direccion
        ax = rng.normal(size=3); ax /= np.linalg.norm(ax)
        if g_ == 10: ax = np.array([.35, .78, .45]); ax /= np.linalg.norm(ax)
        u = np.cross(ax, [.3, .5, .81]); u /= np.linalg.norm(u); v = np.cross(ax, u); nv = 10 if g_ < 10 else 9
        for k in range(nv):
            d = (k - (nv - 1) / 2) * .138 + rng.normal(0, .010); RR = R + .012 * g_; t = np.linspace(0, 2 * np.pi, 150); r = math.sqrt(max(.02, RR * RR - d * d)); P = np.outer(np.cos(t), u) * r + np.outer(np.sin(t), v) * r + ax * (d + .045 * np.sin(t * 2 + g_))[:, None]; P *= (RR * (1 + .010 * np.sin(t * 3 + k)) / np.linalg.norm(P, axis=1))[:, None]; ti += torcido(P, .074, .30, ref, rng.uniform(0, 6))
    hilos(ti, .074 * .56, m, 3); luces(.95); camara((0, 0, 30), (0, 0, 0), orto=3.3); n = 'te-bola-' + color; rinde('%s/%s.png' % (TMP, n), 560 * esc, 560 * esc, 80); webp('%s/%s.png' % (TMP, n), '%s/tejido-bola-%s.webp' % (ARTE, color), round(380 * (1 if esc == 1 else esc)), None, 80, 88, recorta=True)

if q == 'aguja':      # aguja de bambu acostada
    m, b = mat('bambu', Base_Color=col('#d9ab6c'), Roughness=.38, Coat_Weight=.4, Coat_Roughness=.2); ruido_mat(m, b, escala=3, c1='#b98443', c2='#ecc98d', estira=(.12, 5, 5)); L = 10; o = torno([(0, -L), (.10, -L + .35), (.17, -L + .9), (.19, -L + 1.6), (.19, 0), (.19, L - .5)], m, 48, 12); o.rotation_euler = (0, math.pi / 2, 0); e = esfera((L - .25, 0, 0), .46, mat('tope', Base_Color=col('#c9803f'), Roughness=.3, Coat_Weight=.5)[0], 48)
    luces(.9); camara((0, 0, 30), (0, 0, 0), orto=21); rinde(TMP + '/te-aguja.png', 1400 * esc, 80 * esc, 64); webp(TMP + '/te-aguja.png', ARTE + '/tejido-aguja.webp', round(1000 * (1 if esc == 1 else esc)), None, 80, 88, recorta=True)

def tinte():
    """Del aro rosa saca los de las otras versiones: solo cambia el tono de las bolitas de color, lo crema queda igual."""
    import colorsys
    from PIL import Image
    im = Image.open(ARTE + '/tejido-marco-rosa.webp').convert('RGBA'); a = np.asarray(im).astype(float) / 255; R, G, B = a[..., 0], a[..., 1], a[..., 2]; mx, mn = a[..., :3].max(-1), a[..., :3].min(-1); sa = (mx - mn) / np.maximum(mx, 1e-3); k = np.clip((R - G) / np.maximum(R, 1e-3) / .20 - .55, 0, 1) * (sa > .1)
    for n, c, g in (('menta', (.56, .78, .66), 1.02), ('azul', (.60, .74, .90), 1.0)):
        L = (.35 * R + .5 * G + .15 * B) / .68 * g; o = a.copy(); o[..., :3] = a[..., :3] * (1 - k[..., None]) + np.clip(L[..., None] * np.array(c), 0, 1) * k[..., None]; Image.fromarray((o.clip(0, 1) * 255).round().astype('uint8'), 'RGBA').save(ARTE + '/tejido-marco-' + n + '.webp', quality=78, alpha_quality=86, method=6)

if q == 'tinte': tinte(); sys.exit()
if q == 'marco':      # aro de ganchillo con bolitas; el centro queda vacio para la foto
    cr = lana('crema', '#fbf1e2'); ro = lana('rosa', '#eda7a5'); ti = []; R0, r0 = 1.62, .17; nt = 104
    for k in range(nt):
        for j in range(9):
            f = 2 * math.pi * (j + .5 * (k % 2)) / 9
            if math.sin(f) < -.55: continue
            t = 2 * math.pi * k / nt; dt = 2 * math.pi / nt
            pt = lambda a, b_, e=0: ((R0 + (r0 + e) * math.cos(b_)) * math.cos(a), (R0 + (r0 + e) * math.cos(b_)) * math.sin(a), (r0 + e) * math.sin(b_))
            for l in (-1, 1): ti.append([pt(t - .6 * dt, f), pt(t, f + l * .13, .02), pt(t + .6 * dt, f + l * .27)])
    hilos(ti, .026, cr, 2); bpy.ops.mesh.primitive_torus_add(major_radius=R0, minor_radius=r0 * .95, major_segments=128, minor_segments=24); bpy.context.object.data.materials.append(cr); n = 24
    for k in range(n): t = 2 * math.pi * (k + .5) / n; ganchillo(.205, .205, ro if k % 2 else cr, en((1.97 * math.cos(t), 1.97 * math.sin(t), -.04), (60, 0, 0)), w=.098, h=.088)
    luces(.95); camara((0, 0, 30), (0, 0, 0), orto=4.5); rinde(TMP + '/te-marco.png', 900 * esc, 900 * esc, 80); webp(TMP + '/te-marco.png', ARTE + '/tejido-marco-rosa.webp', round(640 * (1 if esc == 1 else esc)), None, 76, 86); tinte()
