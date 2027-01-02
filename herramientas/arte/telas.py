"""Telas y superficies que se repiten sin corte. Uso: python telas.py <salida> [nombre...]"""
import os
import sys

from acuarela import *
from relieve import guarda, luz, ruido_rep, _norm


def manta(ruta, c, oscura=False, n=480, p=6, semilla=3):
    """Manta de algodon: trama de hilos que pasan por encima y por debajo, con grosor desigual."""
    r = np.random.default_rng(semilla); k = n // p; y, x = np.mgrid[0:n, 0:n]
    i, j = x // p, y // p; u, v = (x % p + .5) / p - .5, (y % p + .5) / p - .5; arriba = (i + j) % 2 == 0
    gw, gh = 1 + .16 * r.normal(size=k), 1 + .16 * r.normal(size=k)
    lw = ndi.gaussian_filter1d(r.normal(size=(n, k)), 22, axis=0, mode='wrap') * 5; lh = ndi.gaussian_filter1d(r.normal(size=(k, n)), 22, axis=1, mode='wrap') * 5
    aw, ah = gw[i] * (1 + .16 * lw[y, i]), gh[j] * (1 + .16 * lh[j, x])
    f = lambda a, b, g: np.sqrt(np.clip(1 - (2 * a / np.clip(g, .6, 1.5)) ** 2, 0, 1)) * (.55 + .45 * np.cos(np.pi * b))
    h = np.where(arriba, f(u, v, aw), f(v, u, ah)) * 1.5 + ruido_rep(n, 40, r, 2) * .5
    d, _, _ = luz(h, .42, -125, 46); t = np.where(arriba, r.normal(size=k)[i], r.normal(size=k)[j])
    l = 1 + _norm(d) * (.05 if not oscura else .16) + t * (.018 if not oscura else .05) + ruido_rep(n, 30, r, 2) * .012
    guarda(np.clip(rgb(c) * l[..., None], 0, 1), ruta, quality=50)


TELAS = {
    'tela-manta': lambda p: manta(p, '#efe5cf'),
    'tela-manta-noche': lambda p: manta(p, '#211c29', True),
}

if __name__ == '__main__':
    for t in (sys.argv[2:] or TELAS):
        TELAS[t](os.path.join(sys.argv[1], t + '.webp'))
