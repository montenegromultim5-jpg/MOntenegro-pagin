// Cielo de una noche: donde estan las estrellas, la luna y los planetas (formulas cortas; fallan menos de un grado).
// Angulos en grados. d = dias desde el 1 de enero de 2000 a mediodia.
const R = Math.PI / 180, sen = (a) => Math.sin(a * R), cos = (a) => Math.cos(a * R), mod = (a) => ((a % 360) + 360) % 360, OBL = 23.4393;
export const dias = (ms) => ms / 864e5 - 10957.5;
// De la ecliptica a ascension recta y declinacion
const ecu = (x, y, z) => { const a = y * cos(OBL) - z * sen(OBL), b = y * sen(OBL) + z * cos(OBL); return [mod(Math.atan2(a, x) / R), Math.atan2(b, Math.hypot(x, a)) / R]; };
export function sol(d) { const g = 357.529 + 0.98560028 * d; return mod(280.459 + 0.98564736 * d + 1.915 * sen(g) + 0.02 * sen(2 * g)); }
export function luna(d) {
  const L = 218.316 + 13.176396 * d, M = 134.963 + 13.064993 * d, F = 93.272 + 13.22935 * d, D = 297.85 + 12.190749 * d, m = 357.529 + 0.98560028 * d;
  const lon = L + 6.289 * sen(M) + 1.274 * sen(2 * D - M) + 0.658 * sen(2 * D) + 0.214 * sen(2 * M) - 0.186 * sen(m) - 0.114 * sen(2 * F), lat = 5.128 * sen(F) + 0.281 * sen(M + F) + 0.278 * sen(M - F) + 0.173 * sen(2 * D - F);
  const [ra, dec] = ecu(cos(lat) * cos(lon), cos(lat) * sen(lon), sen(lat)); return { lon: mod(lon), ra, dec };
}
// Fase: e = angulo entre la luna y el sol (0 nueva, 180 llena); luz = parte iluminada
const FASES = [[8, 'Luna nueva'], [82, 'Luna creciente'], [98, 'Cuarto creciente'], [172, 'Luna gibosa creciente'], [188, 'Luna llena'], [262, 'Luna gibosa menguante'], [278, 'Cuarto menguante'], [352, 'Luna menguante'], [361, 'Luna nueva']];
export function fase(d) { const e = mod(luna(d).lon - sol(d)); return { e, luz: (1 - cos(e)) / 2, nombre: FASES.find((f) => e < f[0])[1] }; }
// Orbitas (JPL, "Keplerian elements for approximate positions"): a, e, i, L, perihelio y nodo, con su cambio por siglo
const ORB = {
  tierra: [1.00000261, 0.00000562, 0.01671123, -0.00004392, -0.00001531, -0.01294668, 100.46457166, 35999.37244981, 102.93768193, 0.32327364, 0, 0],
  Mercurio: [0.38709927, 0.00000037, 0.20563593, 0.00001906, 7.00497902, -0.00594749, 252.2503235, 149472.67411175, 77.45779628, 0.16047689, 48.33076593, -0.12534081],
  Venus: [0.72333566, 0.0000039, 0.00677672, -0.00004107, 3.39467605, -0.0007889, 181.9790995, 58517.81538729, 131.60246718, 0.00268329, 76.67984255, -0.27769418],
  Marte: [1.52371034, 0.00001847, 0.0933941, 0.00007882, 1.84969142, -0.00813131, -4.55343205, 19140.30268499, -23.94362959, 0.44441088, 49.55953891, -0.29257343],
  'J\u00fapiter': [5.202887, -0.00011607, 0.04838624, -0.00013253, 1.30439695, -0.00183714, 34.39644051, 3034.74612775, 14.72847983, 0.21252668, 100.47390909, 0.20469106],
  Saturno: [9.53667594, -0.0012506, 0.05386179, -0.00050991, 2.48599187, 0.00193609, 49.95424423, 1222.49362201, 92.59887831, -0.41897216, 113.66242448, -0.28867794]
};
function lugar(n, d) {
  const T = d / 36525, [a, e, i, L, p, o] = [0, 2, 4, 6, 8, 10].map((k) => ORB[n][k] + ORB[n][k + 1] * T), M = mod(L - p), w = p - o; let E = M + (e / R) * sen(M);
  for (let k = 0; k < 6; k++) E += (M - E + (e / R) * sen(E)) / (1 - e * cos(E));
  const x = a * (cos(E) - e), y = a * Math.sqrt(1 - e * e) * sen(E);
  return [(cos(w) * cos(o) - sen(w) * sen(o) * cos(i)) * x + (-sen(w) * cos(o) - cos(w) * sen(o) * cos(i)) * y, (cos(w) * sen(o) + sen(w) * cos(o) * cos(i)) * x + (-sen(w) * sen(o) + cos(w) * cos(o) * cos(i)) * y, sen(w) * sen(i) * x + cos(w) * sen(i) * y];
}
export function planetas(d) {
  const t = lugar('tierra', d); return Object.keys(ORB).slice(1).map((n) => { const p = lugar(n, d), [ra, dec] = ecu(p[0] - t[0], p[1] - t[1], p[2] - t[2]); return { n, ra, dec }; });
}
export const solEcu = (d) => { const l = sol(d); return ecu(cos(l), sen(l), 0); };
// Hora sideral del lugar y proyeccion del cielo visto hacia arriba: centro = arriba de la cabeza, orilla = horizonte, norte arriba, este a la izquierda
export const sideral = (d, lon) => mod(280.46061837 + 360.98564736629 * d + lon);
export function ve(ra, dec, ts, lat) {
  const h = ts - ra, a = sen(lat) * sen(dec) + cos(lat) * cos(dec) * cos(h), n = cos(lat) * sen(dec) - sen(lat) * cos(dec) * cos(h), e = -cos(dec) * sen(h), m = Math.hypot(n, e) || 1, r = m / (1 + a);
  return { alt: Math.asin(Math.max(-1, Math.min(1, a))) / R, x: (-e / m) * r, y: (-n / m) * r };
}
// Via Lactea: de galacticas a ecuatoriales
export const galaxia = (l, b) => { const x = cos(b) * cos(l), y = cos(b) * sen(l), z = sen(b), X = -0.0548755604 * x + 0.4941094279 * y - 0.867666149 * z, Y = -0.8734370902 * x - 0.44482963 * y - 0.1980763734 * z, Z = -0.4838350155 * x + 0.7469822445 * y + 0.4559837762 * z; return [mod(Math.atan2(Y, X) / R), Math.asin(Z) / R]; };
// Estrellas guardadas en texto: 2 signos por angulo, 1 de brillo y 1 de color
const v = (s, k) => { const c = s.charCodeAt(k); return c - 35 - (c > 92 ? 1 : 0); }, ang = (s, k) => (v(s, k) * 91 + v(s, k + 1)) / 8280;
export function abre(J) {
  const e = []; for (let k = 0; k < J.e.length; k += 6) e.push([ang(J.e, k) * 360, ang(J.e, k + 2) * 180 - 90, v(J.e, k + 4) / 12 - 1.5, v(J.e, k + 5) / 36 - 0.4]);
  return { e, n: J.n, l: J.l.split(' ').map((t) => { const p = []; for (let k = 0; k < t.length; k += 4) p.push([ang(t, k) * 360, ang(t, k + 2) * 180 - 90]); return p; }) };
}
