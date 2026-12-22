"""Motor de acuarela para las ilustraciones de las invitaciones.

Cada trazo es una "lavada" transparente: el color se calcula por absorcion de luz (como el pigmento real sobre
papel), con borde mas cargado, variacion de agua y grano del papel. El resultado se guarda como WebP con
transparencia para ponerlo sobre cualquier fondo claro.
"""
import math

import numpy as np
import skia
from PIL import Image
from scipy import ndimage as ndi


def rgb(h):
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])


def ruido(shape, escala, rng, octavas=3, persistencia=0.55):
    """Ruido suave 0..1. escala = tamano aproximado de las manchas en pixeles."""
    h, w = shape
    out = np.zeros(shape, np.float32)
    amp, tot = 1.0, 0.0
    for o in range(octavas):
        e = max(2.0, escala / 2 ** o)
        gh, gw = int(h / e) + 4, int(w / e) + 4
        g = rng.random((gh, gw)).astype(np.float32)
        y = np.linspace(1, 1 + h / e, h, dtype=np.float32)
        x = np.linspace(1, 1 + w / e, w, dtype=np.float32)
        yy, xx = np.meshgrid(y, x, indexing='ij')
        out += amp * ndi.map_coordinates(g, [yy, xx], order=3, mode='reflect')
        tot += amp
        amp *= persistencia
    out /= tot
    return np.clip((out - 0.5) * 1.7 + 0.5, 0, 1)


def curva(pts, n=60):
    """Catmull-Rom por los puntos dados."""
    p = np.asarray(pts, float)
    if len(p) == 2:
        t = np.linspace(0, 1, n)[:, None]
        return p[0] * (1 - t) + p[1] * t
    q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    seg = len(p) - 1
    m = max(4, n // seg)
    for i in range(seg):
        a, b, c, d = q[i], q[i + 1], q[i + 2], q[i + 3]
        t = np.linspace(0, 1, m, endpoint=i == seg - 1)[:, None]
        out.append(0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (-a + 3 * b - 3 * c + d) * t ** 3))
    return np.vstack(out)


def tangente(c):
    d = np.gradient(c, axis=0)
    L = np.hypot(d[:, 0], d[:, 1])[:, None] + 1e-9
    return d / L


def giro(p, ang):
    a = math.radians(ang)
    return np.asarray(p) @ np.array([[math.cos(a), math.sin(a)], [-math.sin(a), math.cos(a)]])


class Lienzo:
    def __init__(self, w, h, semilla=1, papel=0.5):
        self.w, self.h = w, h
        self.rng = np.random.default_rng(semilla)
        self.T = np.ones((h, w, 3), np.float32)          # luz que deja pasar la pintura
        r = self.rng
        g = ndi.gaussian_filter(r.random((h, w)).astype(np.float32), 0.8)
        g2 = ndi.gaussian_filter(r.random((h, w)).astype(np.float32), 2.0)
        g = (g - g.mean()) / g.std() * 0.6 + (g2 - g2.mean()) / g2.std() * 0.6
        self.grano = np.clip(g, -2.4, 2.4) * papel        # grano del papel

    # ---- mascara de un poligono con suavizado ----
    def _mascara(self, poly, margen=6):
        x0, y0 = np.floor(poly.min(0)).astype(int) - margen
        x1, y1 = np.ceil(poly.max(0)).astype(int) + margen
        x0, y0, x1, y1 = max(0, x0), max(0, y0), min(self.w, x1), min(self.h, y1)
        if x1 - x0 < 3 or y1 - y0 < 3:
            return None
        s = skia.Surface(int(x1 - x0), int(y1 - y0))
        c = s.getCanvas()
        path = skia.Path()
        path.addPoly([skia.Point(float(a - x0), float(b - y0)) for a, b in poly], True)
        c.drawPath(path, skia.Paint(AntiAlias=True, Color=skia.ColorWHITE))
        m = np.asarray(s.makeImageSnapshot().toarray())[..., 3].astype(np.float32) / 255
        return m, x0, y0, x1, y1

    def lavada(self, poly, color, dens=0.6, color2=None, mezcla=0.5, borde=0.55, ancho=2.2, agua=0.75, escala=60,
               eje=None, grad=(1.0, 1.0), temblor=1.0, grano=0.13, flor=0.0):
        """Una lavada transparente. eje=(p0,p1) y grad=(d0,d1): carga de pigmento a lo largo del eje."""
        r = self.rng
        poly = np.asarray(poly, float)
        if temblor:
            n = len(poly)
            k = np.fft.rfftfreq(n) * n
            fase = r.random((2, len(k))) * 2 * np.pi
            amp = np.where((k > 1) & (k < 26), 1 / np.maximum(k, 1) ** 0.75, 0)
            des = np.stack([np.fft.irfft(amp * np.exp(1j * fase[i]), n) for i in (0, 1)], 1)
            des /= des.std() + 1e-9
            poly = poly + des * temblor
        q = self._mascara(poly)
        if q is None:
            return
        m, x0, y0, x1, y1 = q
        if m.max() < 0.05:
            return
        sh = m.shape
        d = ndi.distance_transform_edt(m > 0.35)
        n1 = ruido(sh, escala, r)
        D = dens * (1 - agua + 2 * agua * n1 ** 1.25)
        # el pigmento se junta en la orilla cuando seca
        D = D + borde * dens * np.exp(-d / ancho) * (0.35 + 0.9 * ruido(sh, escala * 0.6, r, 2))
        if flor:                                          # "flores" de agua (manchas claras con orilla)
            cx, cy = r.random() * sh[1], r.random() * sh[0]
            yy, xx = np.mgrid[0:sh[0], 0:sh[1]]
            rr = np.hypot(xx - cx, yy - cy) + 14 * (ruido(sh, 18, r) - 0.5) * 2
            R = 0.22 * max(sh)
            D = D * (1 - flor * np.exp(-(rr / R) ** 2)) + flor * dens * 0.7 * np.exp(-((rr - R) / 3.0) ** 2)
        if eje is not None:
            p0, p1 = np.asarray(eje[0], float), np.asarray(eje[1], float)
            yy, xx = np.mgrid[0:sh[0], 0:sh[1]].astype(np.float32)
            v = p1 - p0
            t = ((xx + x0 - p0[0]) * v[0] + (yy + y0 - p0[1]) * v[1]) / (v @ v + 1e-9)
            t = np.clip(t + 0.22 * (ruido(sh, escala, r, 2) - 0.5), 0, 1)
            t = t * t * (3 - 2 * t)
            D = D * (grad[0] * (1 - t) + grad[1] * t)
        D = D * (1 + grano * self.grano[y0:y1, x0:x1])
        D = np.clip(D, 0, 3) * m
        a1 = -np.log(np.clip(color, 0.012, 0.995))
        A = a1[None, None, :]
        if color2 is not None:
            a2 = -np.log(np.clip(color2, 0.012, 0.995))
            k = np.clip((ruido(sh, escala * 1.2, r, 2) - (1 - mezcla)) * 2.4 + 0.5, 0, 1)[..., None]
            A = a1[None, None, :] * (1 - k) + a2[None, None, :] * k
        self.T[y0:y1, x0:x1] *= np.exp(-D[..., None] * A).astype(np.float32)

    def luz(self, poly, fuerza=0.6, suave=1.2):
        """Levanta pigmento (raya clara), como con un pincel humedo."""
        q = self._mascara(np.asarray(poly, float))
        if q is None:
            return
        m, x0, y0, x1, y1 = q
        m = ndi.gaussian_filter(m, suave)[..., None] * fuerza
        t = self.T[y0:y1, x0:x1]
        self.T[y0:y1, x0:x1] = t + (1 - t) * m

    def reserva(self, poly, fuerza=0.92, suave=0.6):
        """Tapa lo que hay debajo casi por completo (la flor de enfrente no deja ver las hojas de atras)."""
        self.luz(poly, fuerza, suave)

    def trazo(self, pts, ancho, color, dens=0.8, **kw):
        """Linea de pincel: ancho puede ser numero o (inicio, medio, fin)."""
        c = curva(pts, 80)
        n = len(c)
        if np.isscalar(ancho):
            w = np.full(n, float(ancho))
        else:
            w = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(ancho)), ancho)
        t = tangente(c)
        nrm = np.stack([-t[:, 1], t[:, 0]], 1)
        poly = np.vstack([c + nrm * w[:, None] / 2, (c - nrm * w[:, None] / 2)[::-1]])
        o = dict(temblor=0.25, borde=0.25, agua=0.4, escala=24, ancho=1.2)
        o.update(kw)
        self.lavada(poly, color, dens, **o)

    def rgba(self):
        """Quita el blanco del papel: color + transparencia que sobre blanco da exactamente la pintura."""
        T = np.clip(self.T, 0, 1)
        a = 1 - T.min(2)
        a = np.clip(a, 0, 1)
        c = np.where(a[..., None] > 1e-3, (T - (1 - a[..., None])) / np.maximum(a[..., None], 1e-3), 1.0)
        out = np.concatenate([np.clip(c, 0, 1), a[..., None]], 2)
        return Image.fromarray((out * 255 + 0.5).astype(np.uint8), 'RGBA')


# ------------------------------------------------------------------ hojas y flores
def hoja_poly(base, punta, ancho, panza=0.42, curva_=0.0, lado=0, redondez=0.0):
    """Contorno de una hoja. lado=0 completa, 1 / -1 media hoja (para dejar la nervadura clara)."""
    b, p = np.asarray(base, float), np.asarray(punta, float)
    v = p - b
    L = np.hypot(*v)
    u = v / (L + 1e-9)
    n = np.array([-u[1], u[0]])
    t = np.linspace(0, 1, 40)
    a = panza
    sube = np.sin(np.clip(t / a, 0, 1) * np.pi / 2) ** 0.85
    baja = np.cos(np.clip((t - a) / (1 - a), 0, 1) * np.pi / 2) ** 0.92
    perfil = np.where(t < a, sube, baja)
    if redondez:
        elipse = np.sqrt(np.clip(1 - (2 * t - 1) ** 2, 0, 1))
        perfil = perfil * (1 - redondez) + elipse * redondez
    centro = b + v * t[:, None] + n * (np.sin(np.pi * t) * curva_ * L)[:, None]
    w = (perfil * ancho / 2)[:, None]
    A, B = centro + n * w, centro - n * w
    if lado == 1:
        return np.vstack([A, centro[::-1]])
    if lado == -1:
        return np.vstack([centro, B[::-1]])
    return np.vstack([A, B[::-1]])


def hoja(L, base, punta, ancho, c1, c2, dens=0.62, panza=0.42, curva_=0.0, partida=True, redondez=0.0, **kw):
    r = L.rng
    eje = (base, punta)
    g = (1.15, 0.7) if r.random() < 0.6 else (0.75, 1.15)
    esc = max(14, np.hypot(*(np.asarray(punta, float) - np.asarray(base, float))) * 0.5)
    op = dict(color2=c2, mezcla=0.35 + 0.35 * r.random(), eje=eje, grad=g, escala=esc, temblor=0.5, borde=0.5, ancho=1.8)
    op.update(kw)
    if partida:
        v = np.asarray(punta, float) - np.asarray(base, float)
        n = np.array([-v[1], v[0]]) / (np.hypot(*v) + 1e-9)
        sep = max(0.5, ancho * 0.025)
        k = 0.78 + 0.35 * r.random()
        L.lavada(hoja_poly(base, punta, ancho, panza, curva_, 1, redondez) + n * sep, c1, dens, **op)
        L.lavada(hoja_poly(base, punta, ancho, panza, curva_, -1, redondez) - n * sep, c1, dens * k, **op)
    else:
        L.lavada(hoja_poly(base, punta, ancho, panza, curva_, 0, redondez), c1, dens, **op)


def rama_eucalipto(L, pts, tam, c1, c2, tallo, n=9, dens=0.55, redonda=0.92):
    """Eucalipto de hoja redonda en pares."""
    r = L.rng
    c = curva(pts, 120)
    t = tangente(c)
    L.trazo(pts, (tam * 0.075, tam * 0.055, tam * 0.03), tallo, 0.75)
    orden = list(range(n))
    for i in orden:
        k = (i + 0.7) / n
        j = min(len(c) - 1, int(k * (len(c) - 1)))
        p, d = c[j], t[j]
        s = tam * (1.05 - 0.55 * k) * (0.9 + 0.25 * r.random())
        ang0 = math.degrees(math.atan2(d[1], d[0]))
        for lado in (1, -1):
            a = ang0 + lado * (62 - 24 * k + r.normal(0, 9))
            q = p + s * np.array([math.cos(math.radians(a)), math.sin(math.radians(a))])
            hoja(L, p + d * r.normal(0, tam * 0.05), q, s * redonda * (0.86 + 0.2 * r.random()), c1, c2, dens * (0.75 + 0.5 * r.random()),
                 panza=0.52, redondez=0.7, partida=r.random() < 0.3, flor=0.45 if r.random() < 0.2 else 0)
    a = math.degrees(math.atan2(t[-1][1], t[-1][0]))
    q = c[-1] + tam * 0.5 * np.array([math.cos(math.radians(a)), math.sin(math.radians(a))])
    hoja(L, c[-1], q, tam * 0.36, c1, c2, dens, panza=0.5, partida=False)


def rama_fina(L, pts, largo, ancho, c1, c2, tallo, n=11, dens=0.6, abre=46, partida=True, panza=0.4):
    """Hoja alargada (olivo, sauce)."""
    r = L.rng
    c = curva(pts, 120)
    t = tangente(c)
    L.trazo(pts, (ancho * 0.2, ancho * 0.15, ancho * 0.08), tallo, 0.8)
    for i in range(n):
        k = (i + 0.6) / n
        j = min(len(c) - 1, int(k * (len(c) - 1)))
        p, d = c[j], t[j]
        lado = 1 if i % 2 else -1
        s = largo * (1.08 - 0.5 * k) * (0.85 + 0.3 * r.random())
        a = math.degrees(math.atan2(d[1], d[0])) + lado * (abre - 14 * k + r.normal(0, 8))
        q = p + s * np.array([math.cos(math.radians(a)), math.sin(math.radians(a))])
        hoja(L, p, q, ancho * (1.05 - 0.4 * k) * (0.85 + 0.3 * r.random()), c1, c2, dens * (0.75 + 0.5 * r.random()), panza=panza,
             curva_=-lado * 0.05 * r.random(), partida=partida and r.random() < 0.7)
    a = math.degrees(math.atan2(t[-1][1], t[-1][0]))
    q = c[-1] + largo * 0.62 * np.array([math.cos(math.radians(a)), math.sin(math.radians(a))])
    hoja(L, c[-1], q, ancho * 0.6, c1, c2, dens, partida=False)


def petalo_poly(centro, ang, largo, ancho, r, muesca=0.06, base=0.16):
    """Petalo ancho que nace en el centro de la flor."""
    t = np.linspace(-1, 1, 70)
    y = ancho / 2 * np.sin(t * np.pi / 2) * (0.92 + 0.08 * np.cos(t * np.pi))
    x = largo * (np.cos(t * np.pi / 2) ** 0.62)
    x = x * (1 - muesca * np.exp(-(t / 0.22) ** 2)) + largo * 0.02 * np.sin(5 * t + r.random() * 6)
    y = y * (base + (1 - base) * np.clip(x / largo * 1.7, 0, 1) ** 0.75)
    p = np.stack([x, y], 1)
    return giro(p, ang) + np.asarray(centro, float)


def media_luna(c, R, ang, abre, grosor, r, desplaza=0.0):
    """Trazo en C de una rosa suelta."""
    a = np.radians(np.linspace(ang - abre / 2, ang + abre / 2, 46))
    t = np.linspace(-1, 1, 46)
    w = grosor * np.clip(1 - np.abs(t) ** 2.3, 0, 1) ** 0.85
    on = 1 + 0.035 * np.sin(np.linspace(0, 3, 46) * 2 + r.random() * 6)
    ext = np.stack([np.cos(a), np.sin(a)], 1) * ((R + w * 0.5) * on)[:, None]
    inn = np.stack([np.cos(a), np.sin(a)], 1) * ((R - w * 0.5) * on)[:, None]
    return np.vstack([ext, inn[::-1]]) + np.asarray(c, float)


def rosa(L, c, R, claro, medio, oscuro, dens=0.5, incl=0.92, giro_=0.0, tapa=True):
    """Rosa abierta en acuarela suelta: petalos en C, de mas cargado al centro a mas agua afuera."""
    r = L.rng
    c = np.asarray(c, float)

    def T(p):
        q = (np.asarray(p) - c)
        q = giro(q, -giro_) * np.array([1, incl])
        return giro(q, giro_) + c
    if tapa:
        a = np.linspace(0, 2 * np.pi, 80, endpoint=False)
        rr = R * (0.97 + 0.05 * np.sin(5 * a + r.random() * 6) + 0.02 * np.sin(9 * a))
        L.reserva(T(np.stack([np.cos(a) * rr, np.sin(a) * rr], 1) + c), 0.94)
        L.lavada(T(np.stack([np.cos(a) * rr, np.sin(a) * rr], 1) + c), claro, dens * 0.62, color2=medio, mezcla=0.22, borde=0.3, escala=R * 0.6, temblor=R * 0.012, agua=0.6)
    # petalos de afuera
    a0 = r.random() * 360
    for i in range(6):
        a = a0 + i * 60 + r.normal(0, 7)
        p = media_luna(c, R * 0.80, a, 92 + r.normal(0, 8), R * 0.42, r)
        L.lavada(T(p), claro, dens * (0.75 + 0.5 * r.random()), color2=medio, mezcla=0.42, borde=0.75, ancho=R * 0.018 + 0.8, escala=R * 0.45, temblor=R * 0.010, agua=0.75)
    a0 += 33
    for i in range(5):
        a = a0 + i * 72 + r.normal(0, 8)
        p = media_luna(c, R * 0.56, a, 104 + r.normal(0, 9), R * 0.29, r)
        L.lavada(T(p), medio, dens * (0.62 + 0.4 * r.random()), color2=claro, mezcla=0.45, borde=0.75, ancho=R * 0.016 + 0.7, escala=R * 0.36, temblor=R * 0.009, agua=0.7)
    a0 += 41
    for i in range(4):
        a = a0 + i * 90 + r.normal(0, 9)
        p = media_luna(c + r.normal(0, R * 0.012, 2), R * 0.35, a, 122 + r.normal(0, 10), R * 0.19, r)
        L.lavada(T(p), medio, dens * (0.95 + 0.5 * r.random()), color2=oscuro, mezcla=0.35, borde=0.6, ancho=R * 0.014 + 0.6, escala=R * 0.28, temblor=R * 0.007, agua=0.6)
    a0 += 50
    for i in range(3):
        a = a0 + i * 120 + r.normal(0, 10)
        p = media_luna(c + r.normal(0, R * 0.012, 2), R * 0.19, a, 150 + r.normal(0, 10), R * 0.125, r)
        L.lavada(T(p), oscuro, dens * (1.0 + 0.5 * r.random()), color2=medio, mezcla=0.35, borde=0.5, ancho=1.2, escala=R * 0.2, temblor=R * 0.005, agua=0.55)
    # corazon en espiral
    th = np.linspace(0, 4.4 * np.pi, 90)
    sp = np.stack([np.cos(th + a0) * th, np.sin(th + a0) * th], 1) / (4.4 * np.pi) * R * 0.115 + c
    L.trazo(T(sp[::6]), (R * 0.05, R * 0.034, R * 0.012), oscuro, dens * 2.1, agua=0.5)


def rosa_jardin(L, c, R, claro, medio, oscuro, dens=0.5, incl=0.93, giro_=0.0, anillos=None):
    """Rosa de jardin (o peonia): anillos de petalos encimados, claros en la orilla y con sombra hacia el centro."""
    r = L.rng
    c = np.asarray(c, float)

    def T(p, dc=(0, 0)):
        q = giro(np.asarray(p) - c, -giro_) * np.array([1, incl])
        return giro(q, giro_) + c + np.asarray(dc)
    anillos = anillos or [(1.0, 6, 1.12), (0.86, 6, 1.06), (0.70, 6, 1.0), (0.55, 5, 1.04), (0.41, 5, 1.0), (0.285, 4, 1.05), (0.18, 3, 1.15)]
    a0 = r.random() * 360
    tot = len(anillos)
    for k, (f, n, w) in enumerate(anillos):
        a0 += 180 / n + r.normal(0, 7)
        prof = k / (tot - 1)                               # 0 afuera, 1 centro
        cc = c + r.normal(0, R * 0.012, 2)
        orden = list(range(n))
        r.shuffle(orden)
        for i in orden:
            a = a0 + i * 360 / n + r.normal(0, 6)
            s = R * f * (0.95 + 0.09 * r.random())
            poly = T(petalo_poly(cc, a, s, s * w * (0.98 + 0.12 * r.random()), r, muesca=0.03 + 0.07 * r.random(), base=0.45))
            d = np.array([math.cos(math.radians(a)), math.sin(math.radians(a))])
            L.reserva(poly, 0.93, 0.7)
            dentro = 0.44 if k < tot - 1 else 0.0          # la sombra empieza donde lo tapa el siguiente anillo
            eje = (T([cc + d * s * dentro])[0], T([cc + d * s * 1.0])[0])
            col = claro * (1 - prof) + medio * prof
            col2 = medio * (1 - prof) + oscuro * prof
            L.lavada(poly, col, dens * (0.8 + 0.35 * r.random()) * (1 + 0.35 * prof), color2=col2, mezcla=0.34 + 0.2 * prof, eje=eje,
                     grad=(1.95 + 0.4 * r.random(), 0.34), borde=0.95, ancho=max(0.8, R * 0.011), escala=max(10, s * 0.45), temblor=R * 0.0055, agua=0.55, grano=0.11)
            # sombra al fondo del petalo
            q = T(petalo_poly(cc, a, s * 0.72, s * w * 0.62, r, base=0.5))
            L.lavada(q, col2, dens * (0.26 + 0.3 * prof), eje=eje, grad=(1.5, 0.0), borde=0.0, escala=s * 0.4, temblor=0, agua=0.6)
    th = np.linspace(0.6, 4.2 * np.pi, 80)
    sp = np.stack([np.cos(th + a0) * th, np.sin(th + a0) * th], 1) / (4.2 * np.pi) * R * 0.105 + c
    L.trazo(T(sp[::5]), (R * 0.042, R * 0.03, R * 0.01), oscuro, dens * 1.9, agua=0.5)


def anemona(L, c, R, petalo, sombra, centro, n=7, dens=0.34, incl=0.94, giro_=0.0):
    """Anemona blanca con centro oscuro."""
    r = L.rng
    c = np.asarray(c, float)

    def T(p):
        q = giro(np.asarray(p) - c, -giro_) * np.array([1, incl])
        return giro(q, giro_) + c
    a0 = r.random() * 360
    capas = [(0, 1.0, 1.0), (1, 0.93, 0.92)]
    for capa, f, w in capas:
        m = n if capa == 0 else n - 1
        for i in range(m):
            a = a0 + capa * 26 + i * 360 / m + r.normal(0, 5)
            s = R * f * (0.94 + 0.1 * r.random())
            p = T(petalo_poly(c, a, s, s * 0.98 * w, r, muesca=0.05 + 0.05 * r.random()))
            d = np.array([math.cos(math.radians(a)), math.sin(math.radians(a))])
            L.reserva(p, 0.9)
            L.lavada(p, petalo, dens, color2=sombra, mezcla=0.38, borde=0.85, ancho=R * 0.014 + 0.8, escala=R * 0.5, temblor=R * 0.008,
                     eje=(T([c])[0], T([c + d * s])[0]), grad=(1.7, 0.62), agua=0.7)
            for k in range(6):                            # venitas
                b = a + (k - 2.5) * 8 + r.normal(0, 2)
                e = np.array([math.cos(math.radians(b)), math.sin(math.radians(b))])
                g = np.array([math.cos(math.radians(b + (k - 2.5) * 1.6)), math.sin(math.radians(b + (k - 2.5) * 1.6))])
                L.trazo(T([c + e * s * 0.24, c + (e + g) / 2 * s * 0.45, c + g * s * (0.62 + 0.18 * r.random())]), (R * 0.010, R * 0.007, 0.3), sombra, dens * 0.85, grano=0.05)
    for k in range(46):
        a, q = r.random() * 2 * np.pi, R * (0.235 + 0.075 * r.random())
        p = c + q * np.array([math.cos(a), math.sin(a)])
        L.trazo(T([c + 0.5 * (p - c), p]), R * 0.006 + 0.3, centro, 0.55, temblor=0)
        punto(L, T([p])[0], R * (0.014 + 0.012 * r.random()), centro, 0.95)
    punto(L, c, R * 0.15, centro, 1.05, incl=incl)
    punto(L, c + np.array([-R * 0.02, -R * 0.02]), R * 0.085, centro, 0.6, incl=incl)


def punto(L, c, R, color, dens=0.8, incl=1.0, **kw):
    a = np.linspace(0, 2 * np.pi, 44, endpoint=False)
    p = np.stack([np.cos(a) * R, np.sin(a) * R * incl], 1) + np.asarray(c, float)
    o = dict(temblor=R * 0.05, borde=0.5, ancho=max(0.8, R * 0.12), escala=max(8, R), agua=0.5)
    o.update(kw)
    L.lavada(p, color, dens, **o)


def bayas(L, pts, tam, color, color2, tallo, n=7, dens=0.75, abre=40):
    """Ramita de bayas (hiperico)."""
    r = L.rng
    c = curva(pts, 80)
    t = tangente(c)
    L.trazo(pts, (tam * 0.24, tam * 0.18, tam * 0.1), tallo, 0.8)
    for i in range(n):
        k = 0.25 + 0.75 * (i + 0.5) / n
        j = min(len(c) - 1, int(k * (len(c) - 1)))
        lado = 1 if i % 2 else -1
        a = math.degrees(math.atan2(t[j][1], t[j][0])) + lado * (abre + r.normal(0, 8))
        q = c[j] + tam * (2.3 - 0.8 * k) * np.array([math.cos(math.radians(a)), math.sin(math.radians(a))])
        L.trazo([c[j], q], (tam * 0.14, tam * 0.1), tallo, 0.75)
        baya(L, q, tam * (0.82 + 0.3 * r.random()), color, color2, dens)
    baya(L, c[-1], tam * 0.95, color, color2, dens)


def baya(L, c, R, color, color2, dens=0.75):
    c = np.asarray(c, float)
    a = np.linspace(0, 2 * np.pi, 44, endpoint=False)
    L.reserva(np.stack([np.cos(a) * R, np.sin(a) * R], 1) + c, 0.85)
    punto(L, c, R, color, dens, color2=color2, mezcla=0.5, borde=0.7)
    b = c + np.array([-R * 0.32, -R * 0.34])
    L.luz(np.stack([np.cos(a) * R * 0.2, np.sin(a) * R * 0.15], 1) + b, 0.75, max(0.6, R * 0.07))


def nube_flor(L, pts, tam, color, tallo, n=16, dens=0.6):
    """Gypsophila: puntitos en ramas finisimas."""
    r = L.rng
    c = curva(pts, 80)
    t = tangente(c)
    L.trazo(pts, (tam * 0.2, tam * 0.13, tam * 0.08), tallo, 0.65)
    for i in range(n):
        k = 0.18 + 0.82 * r.random()
        j = min(len(c) - 1, int(k * (len(c) - 1)))
        lado = 1 if r.random() < 0.5 else -1
        a = math.degrees(math.atan2(t[j][1], t[j][0])) + lado * (38 + r.normal(0, 14))
        s = tam * (4.6 - 2.2 * k) * (0.55 + 0.6 * r.random())
        m = c[j] + s * 0.6 * np.array([math.cos(math.radians(a)), math.sin(math.radians(a))])
        L.trazo([c[j], m], tam * 0.09, tallo, 0.55, temblor=0)
        for b in (-26, 4, 30):
            q = m + s * 0.42 * (0.7 + 0.5 * r.random()) * np.array([math.cos(math.radians(a + b)), math.sin(math.radians(a + b))])
            L.trazo([m, q], tam * 0.07, tallo, 0.5, temblor=0)
            for _ in range(3):
                punto(L, q + r.normal(0, tam * 0.16, 2), tam * (0.17 + 0.14 * r.random()), color, dens * (0.6 + 0.6 * r.random()))


def salpicado(L, c, R, color, n=22, dens=0.5, tam=2.6):
    r = L.rng
    for _ in range(n):
        a, q = r.random() * 2 * np.pi, R * r.random() ** 0.6
        punto(L, np.asarray(c, float) + q * np.array([math.cos(a), math.sin(a)]), tam * (0.3 + r.random() ** 2.4 * 1.5), color, dens * (0.35 + 0.8 * r.random()))
