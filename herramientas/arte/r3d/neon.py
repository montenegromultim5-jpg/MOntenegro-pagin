# Arte de "Neon" (XV): muro de ladrillo pintado, su luz de neon, apagador de palanca y esfera de espejos.
# Uso: neon.py <muro|luz|apaga-a|apaga-b|disco> <rosa|morado|rojo|x> [escala]
# El muro y su luz se calculan con numeros (sin Cycles): la luz sale de la misma pared, asi los ladrillos coinciden con la loseta que se repite.
import sys, math, os
import numpy as np
from PIL import Image

q, color = sys.argv[1], sys.argv[2]; esc = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
LADO, FX, FY = 6.24, 6, 16      # la loseta mide 6.24 x 6.24: 6 ladrillos por 16 hiladas


def ruido(n, e0, rng, pot=1.0):
    """Ruido que se repite: e0 = detalle mas grande (ciclos por loseta)."""
    f = np.fft.fft2(rng.standard_normal((n, n))); k = np.hypot(*np.meshgrid(np.fft.fftfreq(n) * n, np.fft.fftfreq(n) * n)); f *= np.where(k < 1, 0, np.minimum(1, (k / e0)) / np.maximum(k / e0, 1) ** (1 + pot)); r = np.fft.ifft2(f).real; return r / r.std()


def muro(n):
    """Alturas y tono de la pared (una loseta)."""
    rng = np.random.default_rng(12); g = (np.arange(n) + .5) / n * LADO; X, Y = np.meshgrid(g, g); px, py = LADO / FX, LADO / FY
    j = np.floor(Y / py).astype(int); xs = X + (j % 2) * px / 2; i = np.floor(xs / px).astype(int) % FX; u = (xs / px - np.floor(xs / px) - .5) * px; v = (Y / py - j - .5) * py
    o = ruido(n, 26, rng, .8) * .011 + ruido(n, 90, rng, .5) * .005; r = .05; a = np.abs(u) - (px / 2 - .030 - r); b = np.abs(v) - (py / 2 - .026 - r); d = np.hypot(np.maximum(a, 0), np.maximum(b, 0)) + np.minimum(np.maximum(a, b), 0) - r + o
    t = np.clip(-d / .055, 0, 1); cuerpo = 1 - (1 - t) ** 2.2; A = rng.standard_normal((FY, FX, 4)); al, ix, iy, to = (A[j, i, k] for k in range(4))
    f1, f2, f3 = ruido(n, 14, rng, .9), ruido(n, 120, rng, .35), ruido(n, 46, rng, .6); hoyo = np.clip(f3 - 1.55, 0, 1.4) * .030
    h = cuerpo * (.105 + al * .013 + u * ix * .020 + v * iy * .055 + f1 * .0065 + f2 * .0019 - hoyo) + (1 - cuerpo) * (f2 * .0042 + f3 * .006)
    tono = np.clip(.40 + to * .055 + f1 * .030 + f2 * .016 - hoyo * 2.0, .1, .8) * cuerpo + (1 - cuerpo) * (.25 + f2 * .014); return h, tono, cuerpo


def normales(h, n):
    k = n / LADO; gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k / 2; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k / 2; N = np.stack([-gx, -gy, np.ones_like(h)], -1); return N / np.linalg.norm(N, axis=-1, keepdims=True)


def tapado(h, n):
    from scipy.ndimage import gaussian_filter as G
    s = n / 1040; return np.clip(1 + (h - G(h, 7 * s, mode='wrap')) * 9 + (h - G(h, 22 * s, mode='wrap')) * 3, .18, 1.25)


if q in ('muro', 'luz'):
    AR = os.environ.get('R3D_ARTE') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../src/arte'); n = round(1040 * esc); h, tono, cu = muro(n); N = normales(h, n); ao = tapado(h, n)
    def guarda(E, f, t, q_): i = Image.fromarray((np.clip(E, 0, 1) ** (1 / 2.2) * 255).round().astype('uint8'), 'L').convert('RGB').resize((t, t), Image.LANCZOS); i.save('%s/%s.webp' % (AR, f), quality=q_, method=6); print(f, i.size, os.path.getsize('%s/%s.webp' % (AR, f)) // 1024, 'KB', flush=True)
    if q == 'muro':
        L = np.array([-.25, -.62, .62]); L /= np.linalg.norm(L); H = L + [0, 0, 1]; H /= np.linalg.norm(H); E = tono * (.34 * ao + .85 * np.clip(N @ L, 0, 1) * ao ** .6) + .10 * np.clip(N @ H, 0, 1) ** 26; guarda(E * .62, 'neon-muro', round(840 * esc), 62)
    else:
        h2, t2, ao2, N2 = (np.tile(a, (2, 2) + (1,) * (a.ndim - 2)) for a in (h, tono, ao, N)); m = h2.shape[0]; h2, t2, ao2, N2 = (np.roll(a, (n // 2, n // 2), (0, 1)) for a in (h2, t2, ao2, N2)); g = ((np.arange(m) + .5) / m - .5) * 2 * LADO; X, Y = np.meshgrid(g, g); P = np.stack([X, Y, h2], -1).astype('f4'); N2 = N2.astype('f4')
        R = LADO * .724 / 2; s = np.linspace(-2.45, 2.45, 46); T = {'aro': [(R * math.cos(a), R * math.sin(a), .42) for a in np.linspace(0, 2 * math.pi, 84, endpoint=False)], 'letra': [(x, .30 * math.sin(x * 4.2) * (1 - abs(x) / 3.2), .44) for x in s]}
        for k, pts in T.items():
            E = np.zeros(X.shape, 'f4')
            for p in pts:
                D = np.array(p, 'f4') - P; r2 = (D * D).sum(-1); D /= np.sqrt(r2)[..., None]; nl = np.clip((D * N2).sum(-1), 0, 1); H = D + np.array([0, 0, 1], 'f4'); H /= np.linalg.norm(H, axis=-1, keepdims=True); E += (t2 * nl + .55 * np.clip((H * N2).sum(-1), 0, 1) ** 34 * np.clip(D[..., 2] * 3, 0, 1)) / (r2 + .05)
            E = E * ao2 * (.060 if k == 'aro' else .100); b = np.clip((6.15 - np.hypot(X, Y)) / 2.6, 0, 1); guarda((1 - np.exp(-E * 1.15)) * b * b * (3 - 2 * b), 'neon-luz-' + k, round(1180 * esc), 52)
    sys.exit()

from formas import *
sc = limpia(); rng = np.random.default_rng(6)
NE = {'rosa': ('#ff2a8d', '#1fdcff', '#ffe9f4'), 'morado': ('#a23bff', '#a8ff2e', '#f4e6ff'), 'rojo': ('#ff3222', '#ffae1a', '#fff0dc')}.get(color, ('#ff2a8d', '#1fdcff', '#ffffff'))

if q.startswith('apaga'):     # placa de acero con palanca roja: a = apagado (abajo), b = prendido (arriba)
    on = q.endswith('b'); ac = metal('acero', '#c9ced6', .34); m2, b2 = mat('cepillo', Base_Color=col('#aab0ba'), Metallic=1.0, Roughness=.42); relieve_mat(m2, b2, 60, .12, .006, 3, 'Object', 'NOISE', (.04, 1, 1))
    ro, _ = mat('esmalte', Base_Color=col('#d3121f'), Roughness=.16, Coat_Weight=.8, Coat_Roughness=.05); ne, _ = mat('hule', Base_Color=col('#121316'), Roughness=.55)
    caja((0, 0, .06), (2.3, 3.5, .30), m2, .16); caja((0, 0, .20), (1.98, 3.18, .10), m2, .10); caja((0, 0, .27), (.62, 1.62, .14), ne, .10); caja((0, 0, .31), (.34, 1.30, .14), mat('hueco', Base_Color=col('#020203'), Roughness=.9)[0], .06)
    for x in (-.80, .80):
        for y in (-1.36, 1.36): cilindro((x, y, .29), .13, .10, ac, 32, bisel=.03); caja((x, y, .345), (.20, .035, .02), ne, 0, (0, 0, rng.uniform(0, 3)))
    s = 1 if on else -1; a = s * 46 * math.pi / 180; L = 1.28; d = np.array([0, math.sin(a), math.cos(a)]); p0 = np.array([0, 0, .18]); tubo([p0, p0 + d * .5, p0 + d * L], .115, ac, res=10); esfera(tuple(p0 + d * (L + .20)), .30, ro, 48, (1, 1, 1)); cilindro(tuple(p0 + d * (L - .02)), .17, .10, ac, 40, (-a, 0, 0), .02)
    lu, bl = mat('foco', Base_Color=col('#3dff8b' if on else '#5a1016'), Roughness=.12, Emission_Color=col('#3dff8b' if on else '#ff2230'), Emission_Strength=3.2 if on else .55); cilindro((0, -1.32 if on else 1.32, .28), .17, .10, ac, 40, bisel=.02); esfera((0, -1.32 if on else 1.32, .31), .125, lu, 32, (1, 1, .7))
    sombra(-.09); mundo('#8f97a8', .42, '#ffffff'); area((-4, 6, 8), (0, 0, 0), 4, 520, '#fff6ea'); area((6, 1, 5), (0, 0, 0), 2.5, 190, '#cfe0ff'); area((0, -7, 5), (0, 0, 0), 3, 120); camara((0, -3.2, 17), (0, 0, .2), orto=4.9)
    rinde('%s/ne-%s.png' % (TMP, q), 440 * esc, 620 * esc, 80); webp('%s/ne-%s.png' % (TMP, q), '%s/neon-%s.webp' % (ARTE, q), 260, round(260 * 620 / 440), 84, 88, fin=.12)

if q == 'disco':      # esfera de espejos con las dos luces del color
    R = 1.7; es, _ = mat('espejo', Base_Color=col('#f2f4f8'), Metallic=1.0, Roughness=.075); ju, _ = mat('junta', Base_Color=col('#0b0b10'), Roughness=.6); esfera((0, 0, 0), R * .985, ju, 64); V, F = [], []; n = 25
    for i in range(1, n):
        t = math.pi * (i + .0) / n; m = max(6, round(2 * n * math.sin(t))); ho = math.pi * R / n * .46
        for k in range(m):
            f = 2 * math.pi * (k + .5 * (i % 2)) / m; N = np.array([math.sin(t) * math.cos(f), math.cos(t), math.sin(t) * math.sin(f)]); U = np.array([-math.sin(f), 0, math.cos(f)]); W = np.cross(N, U); N2 = N + rng.normal(0, .020, 3); c = N * R; an = math.pi * R * math.sin(t) / m * .93; b = len(V)
            for su, sw in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                p = U * an * su + W * ho * sw; V.append(c + p + N * .012 - N * np.dot(N2 - N, p) * 1.0)
            F.append((b, b + 1, b + 2, b + 3))
    malla('espejos', V, F, es, False); cr = metal('cromo', '#d9dde4', .14); cilindro((0, R + .10, 0), .34, .26, cr, 48, (math.pi / 2, 0, 0), .03); cilindro((0, R + .30, 0), .10, .24, cr, 32, (math.pi / 2, 0, 0), .02)
    mundo('#2b2336', .9, '#4a4258'); area((-6, 5, 9), (0, 0, 0), 3, 420, '#ffffff'); luz = {(c, k): mat('l%s%d' % (c[1:], k), Base_Color=col('#000000'), Emission_Color=col(c), Emission_Strength=e * (.10, .26, .55, 1.0)[k])[0] for c, e in ((NE[0], 2.3), (NE[1], 2.0), (NE[2], 2.2), ('#ffffff', 4.0)) for k in range(4)}
    for k in range(620):      # focos de la pista: lo que se ve en cada espejo
        z = rng.uniform(-.55, 1); f = rng.uniform(0, 6.2832); r = math.sqrt(1 - z * z); d = np.array([r * math.cos(f), r * math.sin(f) * .9, z]) * rng.uniform(11, 15); c = '#ffffff' if k % 9 == 0 else NE[2] if k % 7 == 0 else NE[0] if d[0] + rng.normal(0, 4) < 0 else NE[1]; o = esfera(tuple(d), rng.uniform(.45, 1.35) * (.7 if c == '#ffffff' else 1), luz[c, int(rng.choice(4, p=(.34, .28, .20, .18)))], 10); o.visible_camera = False
    camara((0, .18, 16), (0, .18, 0), orto=4.15); rinde('%s/ne-disco-%s.png' % (TMP, color), 620 * esc, 620 * esc, 90); webp('%s/ne-disco-%s.png' % (TMP, color), '%s/neon-disco-%s.webp' % (ARTE, color), 460 if esc == 1 else None, None, 80, 88)
