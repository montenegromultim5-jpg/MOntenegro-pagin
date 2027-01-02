"""Boda "Periodico": objetos en 3D convertidos en grabados a linea, como los de los diarios de hace un siglo. Uso: python grabado.py <pieza> [escala]"""
import sys
from scipy import ndimage as ndi
from formas import *

G = lambda c, r=.5, **k: mat('g' + c, Base_Color=col(c), Roughness=r, **k)[0]


def vidrio(claro=.97, orilla=.10, p=(.25, .93)):
    """Cristal para grabado: blanco de frente y oscuro en las orillas."""
    m, b = mat('vidrio', Roughness=.1); nt = m.node_tree; w = nt.nodes.new('ShaderNodeLayerWeight'); r = nt.nodes.new('ShaderNodeValToRGB'); e = nt.nodes.new('ShaderNodeEmission'); w.inputs[0].default_value = .5
    r.color_ramp.elements[0].position = p[0]; r.color_ramp.elements[1].position = p[1]; r.color_ramp.elements[0].color = (claro,) * 3 + (1,); r.color_ramp.elements[1].color = (orilla,) * 3 + (1,); nt.links.new(w.outputs['Facing'], r.inputs[0]); nt.links.new(r.outputs[0], e.inputs[0])
    out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'); nt.links.new(e.outputs[0], out.inputs[0]); return m


def ramo(centro, rad, semilla=2, tam=.42, hojas=9, filas=((0, 0), (5, .62), (8, 1.05))):
    """Racimo de rosas y hojas de cara a la camara (-Y)."""
    g = np.random.default_rng(semilla); mr = [G('#9a9a9a', .7), G('#dcdcdc', .7), G('#f2f2f2', .7)]; mh = G('#5c5c5c', .55); c = Vector(centro)
    for k in range(hojas):
        a = 2 * math.pi * k / hojas + .2; h = hoja(mh, rad * .95, rad * .44, .2); h.rotation_euler = Euler((math.pi / 2, 0, 0)); h.rotation_euler = (Matrix.Rotation(-a, 3, 'Y') @ Matrix.Rotation(math.pi / 2, 3, 'X')).to_euler(); h.location = c + Vector((math.cos(a) * rad * .62, .22, math.sin(a) * rad * .62))
    for n, ro in filas:
        for k in range(max(1, n)):
            a = 2 * math.pi * k / max(1, n) + ro * 2 + .3; o = rosa(mr, int(g.integers(99)), 24, g.uniform(.72, 1.0), tam * g.uniform(.88, 1.1)); d = Vector((math.cos(a) * ro * .62, -1, math.sin(a) * ro * .62)); o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); o.location = c + Vector((math.cos(a) * ro * rad * .62, -.12 - .28 * (1 - ro * .7), math.sin(a) * ro * rad * .62))


def copa(m, liq, c, incl):
    a = torno([(0, .0), (.30, .0), (.52, .0), (.53, .025), (.30, .065), (.08, .12), (.045, .30), (.04, .8), (.045, 1.2), (.09, 1.36), (.35, 1.44), (.64, 1.60), (.80, 1.84), (.83, 2.02)], m); b = torno([(.815, 2.02), (.78, 1.84), (.62, 1.63), (.33, 1.48), (0, 1.45)], m); l = torno([(0, 1.845), (.4, 1.845), (.765, 1.845), (.78, 1.855)], liq); o = junta([a, b, l]); pone(o, c, (0, incl, 0)); return o


def copas():
    v = vidrio(.97, .12, (.35, .95)); l = G('#7c7c7c', .2); copa(v, l, (-1.265, 0, .1), math.radians(13)); copa(v, l, (1.265, 0, .1), math.radians(-13)); g = np.random.default_rng(4); w = vidrio(1, .05, (.4, .9))
    for k in range(24): a = g.normal() * .6; r = g.uniform(.25, 1.1); esfera((math.sin(a) * r * 1.2, g.uniform(-.2, .2), 2.28 + math.cos(a) * r * .8), g.uniform(.022, .065), w, 20)
    ramo((0, -.5, .52), .80, 5, .60, 10, ((0, 0), (6, 1.06))); return (0, -9.5, 4.3), (0, 0, 1.36), 4.3


def anillos():
    o1, o2 = metal('a', '#d6d6d6', .16), metal('b', '#b4b4b4', .2); t = np.linspace(0, 2 * np.pi, 120, endpoint=False); s = np.linspace(0, 2 * np.pi, 24, endpoint=False)
    def aro(m, R=1.0): return rejilla(np.stack([np.outer(np.cos(t), R + .07 * np.cos(s)), np.outer(np.sin(t), R + .07 * np.cos(s)), np.repeat((.17 * np.sin(s))[None], 120, 0)], 2), m, 'aro', True, True)
    a = aro(o1); pone(a, (-.50, 0, 1.05), (math.radians(78), math.radians(6), math.radians(18))); b = aro(o2, .92); pone(b, (.62, .05, .92), (math.radians(70), math.radians(-14), math.radians(-38)))
    d = vidrio(1, .12, (.1, .75)); n = 8; P = [[(r * math.cos(2 * math.pi * (k + f) / n), r * math.sin(2 * math.pi * (k + f) / n), z) for k in range(n)] for r, z, f in ((.001, .26, 0), (.20, .26, 0), (.34, .12, .5), (.35, .08, .5), (.18, -.16, 0), (.001, -.36, 0))]; q = rejilla(np.array(P), d, 'brillante', False, True, suave=False)
    u = Vector((0, 0, 1)); pone(q, (-.55, -.20, 2.40), (math.radians(-12), math.radians(-4), .3), 1.15)
    for k in range(4): e = 2 * math.pi * k / 4 + .6; tubo([(-.55 + .16 * math.cos(e), -.06 + .12 * math.sin(e), 2.04), (-.55 + .30 * math.cos(e), -.14 + .26 * math.sin(e), 2.28), (-.55 + .36 * math.cos(e), -.20 + .32 * math.sin(e), 2.54)], .035, o1)
    return (0, -9, 2.6), (0, 0, 1.3), 3.5


def pastel():
    b = G('#f4f4f4', .6); s = G('#dedede', .6); mp = [G('#8f8f8f', .7), G('#d4d4d4', .7), G('#f0f0f0', .7)]; g = np.random.default_rng(3); z = .55
    torno([(0, 0), (.62, 0), (.66, .05), (.3, .12), (.14, .25), (.16, .42), (1.0, .47), (1.52, .48), (1.56, .53), (1.5, .55), (0, .55)], G('#c9c9c9', .3))
    for R, h in ((1.28, .82), (.92, .76), (.58, .70)):
        torno([(0, z), (R - .03, z), (R, z + .03), (R, z + h - .06), (R - .06, z + h), (0, z + h)], b, recto=True); n = round(R * 30)
        for k in range(n): a = 2 * math.pi * k / n; esfera((R * 1.02 * math.cos(a), R * 1.02 * math.sin(a), z + .05), .055, s, 16)
        f = round(R * 7.2)
        for k in range(f):
            a0, a1 = 2 * math.pi * k / f, 2 * math.pi * (k + 1) / f; t = np.linspace(0, 1, 14); tubo([((R + .03) * math.cos(a0 + (a1 - a0) * q), (R + .03) * math.sin(a0 + (a1 - a0) * q), z + h - .12 - .26 * math.sin(math.pi * q)) for q in t], .034, s); esfera(((R + .04) * math.cos(a0), (R + .04) * math.sin(a0), z + h - .12), .06, s, 16)
        z += h
    mh = G('#606060', .5)
    def flor(c, d, r): o = rosa(mp, int(g.integers(99)), 24, .95, r); o.rotation_euler = Vector(d).to_track_quat('Z', 'Y').to_euler(); o.location = c
    for c, d, r in (((0, -.1, z + .20), (.1, -.6, .8), .42), ((-.36, -.12, z + .06), (-.7, -.6, .4), .30), ((.38, -.1, z + .06), (.8, -.6, .4), .30), ((.52, -.86, 2.16), (.4, -1, .5), .34), ((.84, -.62, 2.08), (.9, -.8, .3), .26), ((.26, -1.0, 2.06), (-.1, -1, .2), .24), ((-.86, -1.06, 1.36), (-.6, -1, .4), .36), ((-1.14, -.74, 1.28), (-1, -.7, .2), .27), ((-.54, -1.26, 1.24), (0, -1, .1), .25)): flor(c, d, r)
    for c, a in (((.62, -.95, 1.98), -.9), ((.95, -.66, 1.94), -.2), ((-.95, -1.1, 1.14), -2.3), ((-.6, -1.3, 1.08), -1.4), ((-.3, -.2, z), 2.7), ((.3, -.2, z), .4)): h = hoja(mh, .5, .24, .2); h.rotation_euler = (Matrix.Rotation(-a, 3, 'Y') @ Matrix.Rotation(math.pi / 2, 3, 'X')).to_euler(); h.location = c
    return (0, -11, 4.6), (0, 0, 1.72), 4.25


def campanas():
    o = metal('b', '#c2c2c2', .24); p = [(0, 1.30), (.16, 1.29), (.30, 1.20), (.37, 1.02), (.42, .70), (.52, .38), (.70, .14), (.90, .0), (.93, -.05), (.88, -.07), (.80, -.02)]
    for s in (1, -1):
        a = torno(p, o); q = torno([(.80, -.02), (.62, .16), (.45, .4), (.34, .7), (.0, .8)], G('#3a3a3a', .6)); e = esfera((0, 0, -.12), .17, o, 32); f = [torno([(r, z - .02), (r + .03, z), (r, z + .02)], o) for r, z in ((.345, 1.1), (.435, .62), (.60, .26))]; j = junta([a, q, e] + f); pone(j, (s * .74, .1 * s, .62), (math.radians(-6), math.radians(-27 * s), 0), 1.05)
    m = mono(G('#e6e6e6', .45), True, 15, .5); pone(m, (0, -.62, 2.08), (math.radians(84), 0, 0), .46); return (0, -10, 1.0), (0, 0, 1.22), 3.75


def camara_():
    n, c, l = G('#2e2e2e', .55), metal('c', '#cfcfcf', .2), G('#8a8a8a', .5); caja((0, .25, 1.0), (1.7, .75, 1.55), n, .10); caja((0, -.15, 1.0), (1.34, .1, 1.22), c, .04); caja((0, .25, 1.84), (1.0, .34, .16), c, .05)
    for k in range(9): t = 1.06 - .05 * k; caja((0, -.22 - k * .085, 1.0 - k * .004), (t, .035 if k % 2 else .05, t * .92), l if k % 2 else n, .02)
    caja((0, -1.0, .97), (.78, .07, .82), c, .03); f = lambda p, m, y: pone(torno(p, m), (0, y, .98), (math.pi / 2, 0, 0)); f([(0, 0), (.33, 0), (.34, .03), (.34, .22), (.31, .26), (.27, .24), (.25, .12), (0, .10)], c, -1.02); f([(0, .03), (.12, .025), (.22, .0)], vidrio(.95, .05, (.0, .6)), -1.13); f([(.34, .08), (.37, .09), (.37, .14), (.34, .15)], n, -1.02)
    caja((0, -.62, .30), (.5, .95, .06), c, .02); tubo([(-.3, .25, 1.95), (-.28, .25, 2.1), (0, .25, 2.13), (.28, .25, 2.1), (.3, .25, 1.95)], .045, n)
    cilindro((1.10, .12, 1.15), .12, 1.7, c, bisel=.02); r = torno([(.02, .0), (.16, .02), (.40, .12), (.60, .32), (.66, .46), (.68, .47), (.66, .44), (.58, .30), (.39, .09), (.02, -.03)], c); pone(r, (1.10, .12, 2.15), (math.pi / 2, 0, 0)); esfera((1.10, -.12, 2.15), .17, vidrio(1, .2), 32); return (-2.6, -10, 3.0), (.22, 0, 1.28), 3.75


def regalo():
    p, t = G('#dcdcdc', .5), G('#4a4a4a', .4); caja((0, 0, .62), (1.7, 1.7, 1.24), p, .03); caja((0, 0, 1.38), (1.82, 1.82, .34), p, .03); caja((0, 0, .62), (.34, 1.72, 1.25), t, .01); caja((0, 0, .62), (1.72, .34, 1.25), t, .01); caja((0, 0, 1.385), (.34, 1.845, .35), t, .01); caja((0, 0, 1.385), (1.845, .34, .35), t, .01)
    m = mono(t, False, 20); pone(m, (0, -.1, 1.72), (math.radians(68), 0, math.radians(28)), .50); m = mono(t, False, 20); pone(m, (0, .1, 1.66), (math.radians(60), 0, math.radians(-60)), .44); return (-4.6, -8.6, 4.4), (0, 0, 1.05), 3.5


def sombrero():
    n, c = G('#333333', .38), G('#d8d8d8', .45); torno([(0, 1.5), (.62, 1.5), (.74, 1.47), (.755, 1.40), (.69, 1.0), (.66, .55), (.68, .16), (.74, .10), (.98, .10), (1.18, .20), (1.25, .26), (1.22, .18), (1.0, .05), (.70, .04), (0, .04)], n); torno([(.685, .17), (.672, .20), (.668, .44), (.68, .47)], c, recto=True)
    m = mono(G('#3c3c3c', .4), False, 4); pone(m, (1.42, -1.1, .30), (math.radians(62), 0, math.radians(-14)), .40); tubo([(-1.75, -1.0, .07), (1.0, -1.55, .07)], .05, n); esfera((-1.78, -.99, .09), .10, metal('p', '#dddddd', .15)); return (0, -9, 4.0), (0, -.3, .66), 3.9


def graba(png, out, w, paso=6.0, ang=-22, k=3.2, cruz=.44, rayos=None):
    from PIL import Image
    im = Image.open(png).convert('RGBA'); b = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox(); mg = 6; im = im.crop((max(0, b[0] - mg), max(0, b[1] - mg), min(im.width, b[2] + mg), min(im.height, b[3] + mg))); S = 2; h = round(im.height * w / im.width); im = im.resize((w * S, h * S), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32) / 255; A = a[..., 3]; L = a[..., :3] @ np.array([.3, .59, .11], np.float32); L = np.where(A > .02, L, 1); nb = lambda x, s: ndi.gaussian_filter(x, s); Lm = nb(L * A, 30) / np.maximum(nb(A, 30), .05); L = L + .55 * (L - Lm); lo, hi = np.percentile(L[A > .5], (3, 96)); L = np.clip((L - lo) / (hi - lo), 0, 1); p = paso * S
    y, x = np.mgrid[0:h * S, 0:w * S].astype(np.float32); H = nb(np.where(A > .5, L, .6), p * .9)
    def linea(an, c, d): r = math.radians(an); f = (x * math.sin(r) + y * math.cos(r)) / p + d * H; gy, gx = np.gradient(f); g = np.sqrt(gx * gx + gy * gy) + 1e-4; t = np.abs((f % 1) * 2 - 1); return np.clip((c - t) / (2 * g) * 1.0 + .5, 0, 1) * (c > .03)
    c = np.clip((1 - L) ** .92 * 1.02 - .07, 0, .92); T = linea(ang, c, k); T = np.maximum(T, linea(ang + 62, np.clip((cruz - L) * 1.7, 0, .62), -k * .5))
    D = nb(L, 1.5) - nb(L, 2.9); E = np.clip((-D - .020) * 26, 0, 1); bo = np.hypot(ndi.sobel(nb(A, 1.6), 0), ndi.sobel(nb(A, 1.6), 1)); O = np.clip(bo * 1.0 - .28, 0, 1); T = np.maximum(np.maximum(T, E) * np.clip(A * 1.4, 0, 1), O)
    if rayos:                                                                  # destellos de linea alrededor
        cx, cy, r0, r1, n = rayos; X, Y = x / S / w - cx, y / S / w - cy; ra, an = np.hypot(X, Y), np.arctan2(Y, X) / (2 * np.pi) * n; f = np.abs(an % 1 - .5) * 2; al = np.floor(an) % 2; gr = .20 * (1 - np.clip((ra - r0) / (r1 - r0), 0, 1) ** .8); e = (r1 - r0) * (.62 + .38 * al); m = (ra > r0) & (ra < r0 + e); R = np.clip((gr - (1 - f) * .0 - (1 - np.abs(1 - f))) * 0 + (gr - f) * ra * w * S / n * 6.28 * .5 + .5, 0, 1) * m; T = np.maximum(T, R * (1 - ndi.maximum_filter(A, 9)))
    T = np.asarray(Image.fromarray((T * 255).astype(np.uint8)).resize((w, h), Image.LANCZOS)).astype(np.float32) / 255; T = np.round(np.clip(T * 1.12 - .05, 0, 1) * 7) / 7; o = np.zeros((h, w, 4), np.uint8); o[..., 3] = (T * 255).astype(np.uint8); Image.fromarray(o).save(out, lossless=True, method=6, quality=100); print(os.path.basename(out), (w, h), os.path.getsize(out) // 1024, 'KB', flush=True)


P = {'copas': (copas, 860, dict(paso=5.6)), 'anillos': (anillos, 560, dict(paso=5.0)), 'pastel': (pastel, 620, dict(paso=5.0)), 'campanas': (campanas, 560, dict(paso=5.0)), 'camara': (camara_, 560, dict(paso=5.0)), 'regalo': (regalo, 520, dict(paso=5.0)), 'sombrero': (sombrero, 560, dict(paso=5.0))}


def hace(n, esc=1.0, solo=False):
    f, w, kw = P[n]; png = os.path.join(TMP, 'gb-%s.png' % n)
    if not solo: limpia(); loc, mira, orto = f(); mundo('#8c8c8c', .55, '#ffffff'); area((-5, -6, 8), (0, 0, 1), 2.2, 760); area((6, -4, 3), (0, 0, 1), 3, 90); camara(loc, mira, orto=orto); rinde(png, 1000 * esc, 1000 * esc, 24)
    graba(png, os.path.join(ARTE, 'periodico-%s.webp' % n), round(w * (1 if esc >= .8 else .7)), **kw)


if __name__ == '__main__': hace(sys.argv[1], float(sys.argv[2]) if len(sys.argv) > 2 else 1.0, 'solo' in sys.argv)
