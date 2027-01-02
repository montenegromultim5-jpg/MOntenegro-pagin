"""Boda "Boho": pampas secas, dunas al atardecer y macrame. Uso: python boho.py pampas|dunas|macrame [color] [escala]"""
import sys
from scipy import ndimage as ndi
from formas import *


def pluma(g, base, largo, inc, giro, m, n=1500):
    """Una espiga de pampa: tallo curvo y miles de hilitos que caen."""
    t = np.linspace(0, 1, 40); d = np.array([math.sin(inc) * math.cos(giro), math.sin(inc) * math.sin(giro), math.cos(inc)]); caida = np.array([math.cos(giro), math.sin(giro), 0]); E = np.array(base) + np.outer(t * largo, d) + np.outer(.16 * largo * t ** 2.6, caida) - np.outer(.05 * largo * t ** 4, [0, 0, 1])
    P = []; u0 = .50
    for k in range(n):
        u = u0 + (1 - u0) * g.random() ** .9; i = u * 39; a = int(min(38, i)); p = E[a] + (E[a + 1] - E[a]) * (i - a); tg = E[a + 1] - E[a]; tg /= np.linalg.norm(tg); q = (u - u0) / (1 - u0); w = math.sin(math.pi * min(.985, .10 + .84 * q ** .72)) ** .75; ang = g.random() * 6.28
        x = np.cross(tg, [0, 1, .01]); x /= np.linalg.norm(x); y = np.cross(tg, x); r = math.cos(ang) * x + math.sin(ang) * y; L = largo * (.085 + .115 * w) * g.uniform(.65, 1.25); ab = g.uniform(.35, .95); s = np.linspace(0, 1, 7)
        P.append([(*(p + tg * L * v * (1 - ab * .55 * v) + r * L * ab * v ** .9 * (.55 + .45 * w) + np.array([0, 0, -1]) * L * .55 * v ** 2.4 + g.normal(size=3) * L * .03 * v), 1 - .82 * v) for v in s])
    hilos(P, .0046 * largo / 2.6, m[int(g.integers(len(m)))], 1); tubo(E[:34], .013 * largo / 2.6, m[0], radios=np.linspace(1.3, .5, 34))


def colita(g, c, m, tallo, base):
    """Cola de conejo (lagurus)."""
    c = np.array(c, float); P = []
    for k in range(700):
        v = g.normal(size=3); v /= np.linalg.norm(v); e = np.array([.075, .075, .15]); p = c + v * e * .72; f = v * np.array([1, 1, .8]) + np.array([0, 0, .7]); P.append([(*(p + f * .085 * q + np.array([0, 0, -.02]) * q * q), 1 - .7 * q) for q in np.linspace(0, 1, 4)])
    hilos(P, .0035, m, 1); tubo(cm([base, (np.array(base) + c) / 2 + [.06, 0, .08], c], 20), .008, tallo)


def palma(g, c, r, giro, inc, m, n=17):
    """Abanico de palma seca recortada."""
    obs = []
    for k in range(n):
        a = math.radians(-78 + 156 * k / (n - 1)); L = r * (.78 + .22 * math.cos(a)) * g.uniform(.97, 1.03); w = r * .060; s = np.linspace(0, 1, 10); P = np.zeros((10, 3, 3))
        for i, q in enumerate(s): d = L * q; an = w * (.18 + 1.0 * q) * (1 if q < .9 else 1 - (q - .9) * 6.5); P[i, :, 0] = math.sin(a) * d + math.cos(a) * np.array([-an, 0, an]); P[i, :, 2] = math.cos(a) * d - math.sin(a) * np.array([-an, 0, an]); P[i, :, 1] = np.array([.02, -.02, .02]) * r * (1 + q) + .05 * r * q * q * g.normal()
        o = rejilla(P, m, 'palma'); grosor(o, .006 * r); obs.append(o)
    tubo([c, np.array(c) - [0, 0, r * 1.2]], .022 * r, m); o = junta(obs); pone(o, c, (inc, giro, 0)); return o


PAL = {  # cielo bajo (luz de fondo), arena clara, arena oscura
    'terracota': ('#ffb27a', '#e79a63', '#a3492a'), 'arena': ('#ffe0b0', '#edcf9d', '#b98a58'), 'rosa': ('#ffc0b0', '#e9b09f', '#a8605a'), 'salvia': ('#f4e6bd', '#cfc69b', '#7e805a')}


def hace(p, c='terracota', esc=1.0):
    limpia(); png = os.path.join(TMP, 'bh-%s-%s.png' % (p, c)); g = np.random.default_rng(6); S = lambda n: os.path.join(ARTE, 'boho-' + n + '.webp')
    if p == 'pampas':
        M = [mat('h%d' % i, Base_Color=col(k), Roughness=.75, Subsurface_Weight=.3, Subsurface_Scale=.05, Sheen_Weight=.6, Emission_Color=col('#ffdcb0'), Emission_Strength=.10)[0] for i, k in enumerate(('#fdf0d8', '#f8e3c2', '#fff6e6', '#f0d4ab'))]; t = mat('tallo', Base_Color=col('#b38d5c'), Roughness=.7)[0]; pal = mat('palma', Base_Color=col('#d9a877'), Roughness=.62)[0]; pal2 = mat('palma2', Base_Color=col('#b9683f'), Roughness=.62)[0]
        for b, L, inc, gi in (((-.2, .5, -2.9), 5.3, .10, .2), ((-.5, .3, -2.9), 4.7, -.16, .1), ((.05, .2, -2.9), 4.5, .34, -.1), ((-.35, 0, -2.9), 3.9, .22, .1), ((-.7, .1, -2.9), 3.7, -.30, 0), ((.1, -.1, -2.9), 3.5, .52, .1), ((-.3, -.3, -2.9), 3.0, .04, .3), ((-.1, -.4, -2.9), 2.7, .46, -.2), ((-.6, -.4, -2.9), 2.5, -.14, .2)): pluma(g, b, L, inc, gi, M)
        palma(g, (.55, -.35, -1.75), 1.25, .55, .15, pal); palma(g, (-.75, -.5, -1.9), 1.05, -.42, .1, pal2); palma(g, (.05, -.75, -2.35), .95, .12, .22, pal)
        for k in range(9): x = g.uniform(-.9, 1.25); colita(g, (x, -.9 - .2 * g.random(), g.uniform(-1.9, -.7) - .25 * abs(x)), M[int(g.integers(4))], t, (x * .3 - .1, -.7, -2.9))
        mundo('#ffeedd', .82, '#fff8ee'); area((3.2, 5, 3.4), (0, 0, 0), 2, 760, '#ffb87c'); area((-5, -6, 5), (0, 0, 0), 4, 430, '#fff0dc'); camara((.55, -14, .62), (.55, 0, .42), orto=6.1); rinde(png, 930 * esc, 1240 * esc, 36); webp(png, S('pampas'), w=720, q=72, qa=78)
    elif p == 'palma':
        a, b_, c_ = (mat('p%d' % i, Base_Color=col(k), Roughness=.62)[0] for i, k in enumerate(('#dcae7e', '#b9683f', '#ecd0a6'))); palma(g, (-.62, .1, 0), 1.25, -.55, .1, b_); palma(g, (.62, .1, 0), 1.25, .55, .1, b_); palma(g, (0, -.25, -.05), 1.35, 0, .12, a)
        for k in range(7): x = (k - 3) * .30; colita(g, (x * 1.5, -.55, .62 - .12 * abs(k - 3) + .1 * g.random()), mat('c%d' % k, Base_Color=col('#fbeed6'), Roughness=.8)[0], c_, (x * .2, -.5, -.9))
        mundo('#ffeedd', .8, '#fff8ee'); area((-5, -6, 5), (0, 0, 0), 3, 560, '#fff0dc'); camara((0, -12, .1), (0, 0, .1), orto=3.9); rinde(png, 800 * esc, 640 * esc, 40); webp(png, S('palma'), w=420, q=78, recorta=True)
    elif p == 'dunas':
        luz, cl, os_ = PAL[c]; n = 1000; y = -6.8 + 33 * np.linspace(0, 1, 1000) ** 1.6; x = np.linspace(-1, 1, n); Y = np.repeat(y[None], n, 0); X = x[:, None] * (6.5 + .62 * np.maximum(Y + 4, 0)); f = lambda a, b, q: np.sin(a * X + b * Y + q)
        cr = Y * .30 + .62 * np.sin(X * .27 + .8) + .30 * f(.5, .21, .4) + .16 * f(-.33, .42, 2.1); th = np.pi * cr; th = th + .42 * np.sin(2 * th); cre = (1 - np.abs(np.sin(th))) ** .92; A = (.72 + .035 * Y) * (1 - .55 * np.clip((Y - 14) / 9, 0, 1)); Z = cre * A + .14 * f(.5, .35, 3)
        ba = np.clip(1 - cre * 1.25, 0, 1) * np.clip(1.25 - .075 * np.maximum(Y + 1, 0), 0, 1); Z += .0135 * ba * np.sin((Y * 1.25 + .35 * np.sin(X * 1.7 + Y * .6) + .9 * cre + X * .22) * 24)
        Z = ndi.gaussian_filter(Z, (1.2, 1.5))
        m, b = mat('arena', Roughness=.95, Sheen_Weight=.12); ruido_mat(m, b, 'Base Color', .9, os_, cl, 5, p0=.0, p1=.50); relieve_mat(m, b, 190, .14, .008); rejilla(np.stack([X, Y, Z], 2), m, 'duna'); mundo('#f3c9c0' if c != 'salvia' else '#e9ead2', .50, luz); sol((.88, -.40, -.27), 4.6, luz, .05); camara((0, -8.2, 2.35), (0, 4, .55), lente=36); rinde(png, 1600 * esc, 900 * esc, 32)
        from PIL import Image
        im = Image.open(png).convert('RGBA'); b = im.getchannel('A').getbbox(); im = im.crop((0, b[1], im.width, im.height)); im.save(S('dunas-' + c), quality=70, alpha_quality=80, method=6); print(im.size, os.path.getsize(S('dunas-' + c)) // 1024, 'KB')
    else:
        m, b = mat('algodon', Base_Color=col('#f4ead8'), Roughness=.8, Sheen_Weight=.4); nt = m.node_tree; tx = nt.nodes.new('ShaderNodeTexCoord'); w = nt.nodes.new('ShaderNodeTexWave'); w.inputs['Scale'].default_value = 9; w.inputs['Distortion'].default_value = 0; w.bands_direction = 'DIAGONAL'; bu = nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .55; bu.inputs['Distance'].default_value = .02; nt.links.new(tx.outputs['Object'], w.inputs['Vector']); nt.links.new(w.outputs['Fac'], bu.inputs['Height']); nt.links.new(bu.outputs[0], b.inputs['Normal'])
        v, bv = mat('vara', Roughness=.7); ruido_mat(v, bv, 'Base Color', 2.2, '#7a4d2c', '#b98555', 8, estira=(.5, 6, 6)); tubo([(-5.2, 0, 1.0), (-2, 0, 1.02), (1.5, 0, .985), (5.2, 0, 1.0)], .095, v); N = 24; an = 10.0 / N; r = .050      # se repite cada 10 de ancho
        H = []
        for i in range(-1, N + 1):
            x0 = -5 + an * (i + .5)
            for s in (-1, 1):
                p_ = [(x0 + s * .05, -.11, 1.10), (x0 + s * .05, -.15, .98), (x0 + s * .05, -.08, .82)]
                for k in range(4): z = .70 - .34 * k; lado = s * (1 if k % 2 == 0 else -1); p_ += [(x0 + lado * an * .5 if k % 2 == 0 else x0 + s * .05, -.07 - .03 * (k % 2), z - .17)]
                largo = -1.20 - .62 * (1 - abs(((i + .5) % 8) / 4 - 1)) - .12 * g.random(); xf = p_[-1][0]; p_ += [(xf + g.normal() * .02, -.06, -.75), (xf + g.normal() * .035, -.05, (largo - .75) / 2), (xf + g.normal() * .05, -.05, largo)]; tubo(cm(p_, 60), r, m); 
                for q in range(16): a = g.random() * 6.28; H.append([(xf + .03 * math.cos(a), -.05 + .03 * math.sin(a), largo + .03, 1), (xf + .07 * math.cos(a) + g.normal() * .02, -.05 + .05 * math.sin(a), largo - .10, .8), (xf + .09 * math.cos(a) + g.normal() * .03, -.05, largo - .20 - .05 * g.random(), .4)])
            for k in range(4):
                xx = x0 + (an * .5 if k % 2 == 0 else 0); z = .53 - .34 * k; o = esfera((xx, -.10, z), .085, m, 20, (1.15, .9, .8))
        hilos(H, .007, m, 1); mundo('#fff2df', .7, '#ffffff'); area((-5, -7, 7), (0, 0, 0), 2.2, 900, '#fff1da'); camara((0, -12, -.35), (0, 0, -.35), orto=10); rinde(png, 1500 * esc, 480 * esc, 40); webp(png, S('macrame'), w=1100, q=70, qa=78)


if __name__ == '__main__': hace(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else 'terracota', float(sys.argv[3]) if len(sys.argv) > 3 else 1.0)
