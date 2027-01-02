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


def estuco(ruta, n=520, semilla=8):
    """Aplanado a mano, casi blanco: se tine en la pagina con el color de la pared."""
    r = np.random.default_rng(semilla); h = ruido_rep(n, 26, r, 3, .6) * 5 + ruido_rep(n, 7, r, 2) * 1.1 + ruido_rep(n, 1.2, r, 1) * .28; y, x = np.mgrid[0:n, 0:n]
    for _ in range(70):                                                       # pasadas de la llana
        cx, cy, a, L = r.random() * n, r.random() * n, r.random() * 3.14, r.uniform(50, 130); dx, dy = (x - cx + n / 2) % n - n / 2, (y - cy + n / 2) % n - n / 2; u, v = dx * np.cos(a) + dy * np.sin(a), -dx * np.sin(a) + dy * np.cos(a) + u_(dx, L); h += .8 * np.exp(-(v / 9) ** 2) * np.exp(-(u / L) ** 4)
    d, _, _ = luz(h, .16, -125, 48); l = .955 + _norm(d) * .017 + ruido_rep(n, 60, r, 2) * .014; guarda(np.clip(np.repeat(l[..., None], 3, 2), 0, 1), ruta, quality=52)


def u_(dx, L):
    return 6 * np.sin(dx / L * 2)


def prensa(ruta, n=420, semilla=5):
    """Papel de periodico viejo, casi blanco: fibras cortas, motas y manchas suaves. Se tine en la pagina."""
    r = np.random.default_rng(semilla); l = .962 + ruido_rep(n, 1.1, r, 1) * .012 + ruido_rep(n, 46, r, 3) * .012; y, x = np.mgrid[0:n, 0:n]
    for k in range(520):
        cx, cy, a, L = r.random() * n, r.random() * n, r.random() * 3.14, r.uniform(3, 11); t = np.linspace(-L, L, 26); c = r.normal() * .05; px, py = (cx + t * np.cos(a) - c * t * t * np.sin(a)) % n, (cy + t * np.sin(a) + c * t * t * np.cos(a)) % n; l[py.astype(int) % n, px.astype(int) % n] += r.choice([-.07, -.045, .035], p=[.35, .35, .3])
    for k in range(150): cx, cy, q = int(r.integers(n)), int(r.integers(n)), r.uniform(.06, .22); l[cy, cx] -= q; l[cy, (cx + 1) % n] -= q * .5
    l = ndi.gaussian_filter(l, .45, mode='wrap'); guarda(np.clip(np.repeat(l[..., None], 3, 2), 0, 1), ruta, quality=46)


TELAS = {
    'tela-prensa': prensa,
    'tela-estuco': estuco,
    'tela-manta': lambda p: manta(p, '#efe5cf'),
    'tela-manta-noche': lambda p: manta(p, '#211c29', True),
}

if __name__ == '__main__':
    for t in (sys.argv[2:] or TELAS):
        TELAS[t](os.path.join(sys.argv[1], t + '.webp'))
