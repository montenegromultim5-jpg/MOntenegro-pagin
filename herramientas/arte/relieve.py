"""Texturas con luz: papel, lacre, saten, piel, oro. Se dibujan como un relieve (mapa de alturas) iluminado."""
import math
import os
import sys

from acuarela import *


def luz(h, fuerza=1.0, az=-125, alt=48):
    """Luz difusa y brillo a partir de un relieve."""
    gy, gx = np.gradient(h.astype(np.float32))
    n = np.stack([-gx * fuerza, -gy * fuerza, np.ones_like(h)], 2)
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    a, e = math.radians(az), math.radians(alt)
    l = np.array([math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)])
    dif = np.clip(n @ l, 0, 1)
    hv = l + np.array([0, 0, 1])
    hv /= np.linalg.norm(hv)
    return dif / math.sin(e), np.clip(n @ hv, 0, 1), n


def ruido_rep(n, escala, rng, octavas=3, pers=0.5):
    """Ruido que se repite sin costura (textura en mosaico)."""
    f = np.fft.fftfreq(n)[:, None] ** 2 + np.fft.fftfreq(n)[None, :] ** 2
    w = np.fft.fft2(rng.normal(size=(n, n)))
    out = np.zeros((n, n))
    for o in range(octavas):
        s = escala / 2 ** o
        out += pers ** o * _norm(np.real(np.fft.ifft2(w * np.exp(-f * (s * 2.2) ** 2))))
    return _norm(out)


def _norm(a):
    return (a - a.mean()) / (a.std() + 1e-9)


def guarda(arr, ruta, **kw):
    im = arr if isinstance(arr, Image.Image) else Image.fromarray((np.clip(arr, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA' if arr.shape[2] == 4 else 'RGB')
    o = dict(quality=70, method=6)
    o.update(kw)
    im.save(ruta, **o)
    print(ruta, im.size, os.path.getsize(ruta) // 1024, 'KB')
    return im


def papel(ruta, n=300, semilla=2):
    """Grano de papel de algodon: sombras y luces transparentes que sirven sobre cualquier color."""
    r = np.random.default_rng(semilla)
    h = ruido_rep(n, 5.0, r, 3, 0.6) * 0.9 + ruido_rep(n, 26, r, 2) * 0.5
    d, _, _ = luz(h, 0.32, -120, 40)
    v = _norm(d)
    a = np.clip(np.abs(v) * 0.022, 0, 0.09)
    c = np.where(v[..., None] > 0, 1.0, 0.18)
    guarda(np.concatenate([np.repeat(c, 3, 2), a[..., None]], 2), ruta, quality=30, alpha_quality=45)


def lacre(ruta, base, n=360, semilla=4):
    """Sello de lacre con orilla irregular y aro hundido (las iniciales van como texto encima)."""
    r = np.random.default_rng(semilla)
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
    c = n / 2
    a = np.arctan2(yy - c, xx - c)
    d = np.hypot(xx - c, yy - c)
    R = n * 0.405 + n * 0.016 * np.sin(3 * a + 0.8) + n * 0.013 * np.sin(5 * a + 2.1) + n * 0.008 * np.sin(9 * a + 1.0) + n * 0.02 * np.exp(-((a - 2.2) / 0.35) ** 2)
    alfa = np.clip((R - d) / 1.6, 0, 1)
    borde = np.clip((R - d) / (n * 0.055), 0, 1)
    h = np.sqrt(np.clip(1 - (1 - borde) ** 2, 0, 1)) * n * 0.05
    ri = n * 0.292
    hund = 1 / (1 + np.exp((d - ri) / (n * 0.007)))
    h = h - hund * n * 0.026
    h += np.exp(-((d - n * 0.262) / (n * 0.0055)) ** 2) * n * 0.0095
    for k in range(48):                                    # puntitos alrededor
        t = k / 48 * 2 * math.pi
        h += np.exp(-(((xx - c - math.cos(t) * n * 0.236) ** 2 + (yy - c - math.sin(t) * n * 0.236) ** 2) / (n * 0.0058) ** 2)) * n * 0.007
    h += ndi.gaussian_filter(r.normal(size=(n, n)), 5) * 1.9 * (1 - hund * 0.45) + ndi.gaussian_filter(r.normal(size=(n, n)), 1.4) * 0.11
    h = ndi.gaussian_filter(h, 1.1)
    dif, esp, _ = luz(h, 0.95, -122, 46)
    col = rgb(base)[None, None, :] * (0.30 + 0.70 * dif[..., None] ** 1.25)
    col = col + (esp[..., None] ** 46) * 0.42 + (esp[..., None] ** 9) * 0.055
    col *= (0.93 + 0.07 * np.clip(borde * 2, 0, 1))[..., None]
    guarda(np.concatenate([np.clip(col, 0, 1), alfa[..., None]], 2), ruta, quality=80, alpha_quality=80)


if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    papel(os.path.join(out, 'papel.webp'))
    for n, c in dict(salvia='#b0665b', terracota='#a4532f', azul='#4d6c92', vino='#7a2230').items():
        lacre(os.path.join(out, 'lacre-%s.webp' % n), c)
