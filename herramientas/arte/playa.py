"""Boda "Arena y mar": arena en mosaico, olas con espuma y agua. Uso: python playa.py <salida>"""
import os
import sys

from scipy.spatial import cKDTree

from acuarela import *
from relieve import guarda, luz, ruido_rep, _norm

# arena: sombra, medio, luz | agua: orilla, media, honda | espuma
COLORES = {
    'turquesa': (('#a9875c', '#e2c79c', '#fbeed3'), ('#bfe6dc', '#5fc3bf', '#1e8f9f'), '#ffffff'),
    'atardecer': (('#a9735a', '#e9bd9c', '#ffe6cf'), ('#f6d3c8', '#d693a0', '#6f5d8f'), '#fff6f0'),
    'noche': (('#151d33', '#303c5b', '#5c6a8c'), ('#33608a', '#1c3f6b', '#0c1f42'), '#dff4ff'),
}


def mezcla(t, cs):
    """Degradado de varios colores segun t (0..1)."""
    t = np.clip(t, 0, 1) * (len(cs) - 1)
    c = np.stack([rgb(x) for x in cs])
    i = np.minimum(t.astype(int), len(cs) - 2)
    f = (t - i)[..., None]
    return c[i] * (1 - f) + c[i + 1] * f


def arena(ruta, cs, n=460, semilla=5):
    r = np.random.default_rng(semilla)
    h = ruido_rep(n, 1.1, r, 2, .7) * .55 + ruido_rep(n, 9, r, 2) * .6 + ruido_rep(n, 46, r, 2) * 3.2
    y, x = np.mgrid[0:n, 0:n] / n * 2 * np.pi
    h += .9 * np.sin(5 * y + 1.1 * np.sin(x) + .8 * np.sin(2 * x + y)) * (1 + .5 * ruido_rep(n, 60, r, 1))
    d, _, _ = luz(h, .34, -118, 44)
    t = .52 + _norm(d) * .105 + ruido_rep(n, .8, r, 1) * .035
    k = r.random((n, n)) > .9965                            # granitos oscuros
    t = t - ndi.gaussian_filter(k.astype(float), .6, mode='wrap') * .9
    guarda(mezcla(t, cs), ruta, quality=58)


def worley(w, h, paso, rng, px, py):
    """Distancias a las dos semillas mas cercanas (espuma en celdas). Se repite a lo ancho."""
    nx, ny = max(3, round(w / paso)), max(3, round(h / paso))
    gx, gy = np.meshgrid(np.arange(-2, nx + 2), np.arange(-2, ny + 2))
    jx, jy = rng.random((ny + 4, nx)), rng.random((ny + 4, nx))
    jx = np.take(jx, gx[0] % nx, 1); jy = np.take(jy, gx[0] % nx, 1)
    P = np.stack([(gx + jx) * (w / nx), (gy + jy) * (h / ny)], 2).reshape(-1, 2)
    d, _ = cKDTree(P).query(np.stack([px, py], -1).reshape(-1, 2), k=2)
    d = d.reshape(px.shape + (2,))
    return d[..., 0] / paso, d[..., 1] / paso


def onda(w, semilla, rng, amp=(26, 14, 7)):
    """Linea de la ola que se repite a lo ancho."""
    x = np.arange(w) / w * 2 * np.pi
    f = rng.random(8) * 6.28
    return amp[0] * np.sin(x * 2 + f[0]) + amp[1] * np.sin(x * 3 + f[1]) + amp[1] * .7 * np.sin(x * 5 + f[2]) + amp[2] * np.sin(x * 9 + f[3]) + amp[2] * .5 * np.sin(x * 15 + f[4])


def ola(ruta, agua, espuma, w=1200, h=620, semilla=3, cuerpo=1.0, encaje=1.0, q=72):
    """Lengua de agua: arriba la espuma, hacia abajo el agua cada vez mas honda. Transparente sobre la arena."""
    r = np.random.default_rng(semilla)
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    base = 64 + onda(w, semilla, r)
    nz = lambda e, a: a * ndi.gaussian_filter(r.normal(size=(h, w)), e, mode=('nearest', 'wrap')) * e * 1.9
    d = y - base[None] + nz(7, 1.0) + nz(2.4, .7)            # distancia a la orilla
    wx, wy = x + nz(26, 9), y * 1.25 + nz(26, 9)
    a1, a2 = worley(w, h * 1.3, 44, r, wx, wy)
    b1, b2 = worley(w, h * 1.3, 17, r, wx + nz(9, 3), wy)
    red = np.clip(1 - (a2 - a1) / (.20 + .10 * np.sin(x / 90)), 0, 1)
    fina = np.clip(1 - (b2 - b1) / .34, 0, 1)
    frente = np.exp(-np.clip(d, 0, None) / 13) * (d > 0)
    lejos = np.exp(-np.clip(d, 0, None) / (150 * encaje))
    man = np.clip(.5 + ndi.gaussian_filter(r.normal(size=(h, w)), 34, mode=('nearest', 'wrap')) * 46, 0, 1)
    f = np.clip(frente * 1.45 * (.78 + .5 * fina) + red ** 1.5 * lejos * (.35 + .95 * man) + fina ** 2 * np.exp(-np.clip(d, 0, None) / 52) * .75, 0, 1)
    f = f * np.clip(d / 2.2, 0, 1)
    # agua
    p = np.clip(d / (h * .86), 0, 1)
    c1, c2 = worley(w, h * 1.3, 64, r, wx + nz(18, 12), wy + nz(18, 12))
    cau = np.clip(1 - (c2 - c1) / .30, 0, 1) ** 2.4
    col = mezcla(p ** .75, agua) * (1 + .10 * cau[..., None] * (1 - p[..., None])) + cau[..., None] * .05
    al = np.clip(d / 5, 0, 1) * (.30 + .70 * np.clip(p * 2.6, 0, 1) ** .8) * cuerpo
    al = np.maximum(al, np.clip(p * 1.6 - .35, 0, 1) * cuerpo)
    # sombra de la espuma sobre la arena y el agua
    so = ndi.shift(ndi.gaussian_filter(f, 2.2, mode=('nearest', 'wrap')), (4, 1), order=1, mode='nearest') * .20 * (1 - f)
    osc = rgb(agua[2]) * .45
    a = 1 - (1 - al) * (1 - so)
    c = (col * (al * (1 - so))[..., None] + osc * so[..., None]) / np.maximum(a, 1e-3)[..., None]
    brillo = np.clip(.86 + .16 * _norm(ndi.gaussian_filter(f + .25 * fina, 1.0)) * .5, .74, 1)
    A = 1 - (1 - a) * (1 - f)
    C = (c * (a * (1 - f))[..., None] + (rgb(espuma) * brillo[..., None]) * f[..., None]) / np.maximum(A, 1e-3)[..., None]
    guarda(np.concatenate([np.clip(C, 0, 1), np.clip(A, 0, 1)[..., None]], 2), ruta, quality=q, alpha_quality=80)


if __name__ == '__main__':
    out = sys.argv[1]
    for n in (sys.argv[2:] or COLORES):
        ar, ag, es = COLORES[n]
        arena(os.path.join(out, 'playa-arena-%s.webp' % n), ar)
        ola(os.path.join(out, 'playa-ola-a-%s.webp' % n), ag, es, semilla=3)
        ola(os.path.join(out, 'playa-ola-b-%s.webp' % n), ag, es, h=300, semilla=11, cuerpo=.42, encaje=.55)
