# Prepara las estrellas de "Noche de estrellas" a partir de los datos abiertos de d3-celestial (Olaf Frohn, licencia BSD de 3 clausulas).
# Uso: cielo.py <carpeta con stars.6.json, constellations.lines.json y constellations.json>
# Escribe src/arte/estrellas-cielo.json (mapa) y src/js/invite/constelaciones.js (figuras de los separadores).
import json, math, os, sys
D = sys.argv[1]; RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); lee = lambda f: json.load(open(os.path.join(D, f), encoding='utf8'))['features']
A = [chr(c) for c in range(35, 127) if c != 92]                       # 91 signos que no estorban en JSON
n2 = lambda v: (lambda k: A[k // 91] + A[k % 91])(max(0, min(8280, round(v * 8280)))); n1 = lambda v: A[max(0, min(90, round(v)))]
pos = lambda ra, de: n2((ra % 360) / 360) + n2((de + 90) / 180)
E = sorted(((f['properties']['mag'], *f['geometry']['coordinates'], float(f['properties']['bv'] or .6)) for f in lee('stars.6.json')), key=lambda s: s[0]); E = [s for s in E if s[0] <= 5.05 and s[2] > -72]
L = []
for f in lee('constellations.lines.json'):
    for t in f['geometry']['coordinates']:
        if max(p[1] for p in t) > -70: L.append((f['id'], t))
N = {'Ori': 'Orión', 'UMa': 'Osa Mayor', 'Leo': 'Leo', 'Vir': 'Virgo', 'Boo': 'Boyero', 'CMa': 'Can Mayor', 'Gem': 'Géminis', 'Tau': 'Tauro', 'Cru': 'Cruz del Sur', 'Cen': 'Centauro', 'Sco': 'Escorpión', 'Sgr': 'Sagitario', 'Cyg': 'Cisne', 'Lyr': 'Lira', 'Aql': 'Águila', 'Peg': 'Pegaso', 'Cas': 'Casiopea', 'Aur': 'Auriga', 'Per': 'Perseo', 'And': 'Andrómeda', 'UMi': 'Osa Menor', 'Her': 'Hércules', 'Cnc': 'Cáncer', 'Psc': 'Piscis', 'Aqr': 'Acuario', 'Cap': 'Capricornio', 'Ari': 'Aries', 'Lib': 'Libra', 'Hya': 'Hidra', 'Crv': 'Cuervo'}
C = {f['id']: f['geometry']['coordinates'] for f in lee('constellations.json')}
def centro(i):   # centro de la figura (mejor que el del catalogo para poner el letrero)
    v = [(math.cos(math.radians(d)) * math.cos(math.radians(r)), math.cos(math.radians(d)) * math.sin(math.radians(r)), math.sin(math.radians(d))) for k, t in L if k == i for r, d in t]; x, y, z = (sum(a) for a in zip(*v)); return math.degrees(math.atan2(y, x)) % 360, math.degrees(math.atan2(z, math.hypot(x, y)))
o = {'e': ''.join(pos(r, d) + n1((m + 1.5) * 12) + n1((b + .4) * 36) for m, r, d, b in E), 'l': ' '.join(''.join(pos(*p) for p in t) for _, t in L), 'n': [[N[i], *(round(v, 1) for v in centro(i))] for i in N]}
f = os.path.join(RAIZ, 'src/arte/estrellas-cielo.json'); open(f, 'w').write(json.dumps(o, separators=(',', ':'))); print('estrellas', len(E), 'lineas', len(L), os.path.getsize(f) // 1024, 'KB')
# Figuras chicas: cada constelacion vista de frente, en una caja de 200 x 90
def figura(i):
    r0, d0 = centro(i); P = lambda r, d: (lambda a, b, c: (k := 2 / (1 + math.sin(b) * math.sin(c) + math.cos(b) * math.cos(c) * math.cos(a)), (-k * math.cos(c) * math.sin(a), -k * (math.cos(b) * math.sin(c) - math.sin(b) * math.cos(c) * math.cos(a))))[1])(math.radians(r - r0), math.radians(d0), math.radians(d))
    T = [[P(*p) for p in t] for k, t in L if k == i]; q = [p for t in T for p in t]; g = max(((a, (lambda X, Y: max(X) - min(X) - 1.6 * (max(Y) - min(Y)))([x * math.cos(a) - y * math.sin(a) for x, y in q], [x * math.sin(a) + y * math.cos(a) for x, y in q])) for a in [k * math.pi / 36 for k in range(-18, 19)]), key=lambda v: v[1])[0]; G = lambda x, y: (x * math.cos(g) - y * math.sin(g), x * math.sin(g) + y * math.cos(g)); q2 = [G(*p) for p in q]
    x0, x1, y0, y1 = min(p[0] for p in q2), max(p[0] for p in q2), min(p[1] for p in q2), max(p[1] for p in q2); k = min(184 / (x1 - x0), 74 / (y1 - y0)); M = lambda p: (round(100 + (G(*p)[0] - (x0 + x1) / 2) * k), round(45 + (G(*p)[1] - (y0 + y1) / 2) * k))
    br = lambda r, d: min((m for m, a, b, _ in E if abs(b - d) < .15 and abs((a - r + 180) % 360 - 180) * math.cos(math.radians(d)) < .15), default=4.6); s = {}
    for k_, t in L:
        if k_ == i:
            for p in t: s[M(P(*p))] = max(1.5, round(5.6 - 1.0 * br(*p), 1))
    return [N[i], ''.join('M' + 'L'.join('%d %d' % M(p) for p in t) for t in T), [[*p, v] for p, v in s.items()]]
F = [figura(i) for i in ('Leo', 'Cas', 'Ori', 'Cyg', 'Sco', 'UMa')]; f = os.path.join(RAIZ, 'src/js/invite/constelaciones.js')
open(f, 'w', encoding='utf8').write('// Lo escribe herramientas/arte/cielo.py (datos de d3-celestial, Olaf Frohn, licencia BSD): nombre, lineas y estrellas [x, y, tamano] en 200 x 90.\nexport const FIGURAS = ' + json.dumps(F, separators=(',', ':'), ensure_ascii=True).replace('"', "'") + ';\n'); print('figuras', os.path.getsize(f), 'bytes')
