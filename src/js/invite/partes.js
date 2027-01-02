// Piezas que comparten los disenos nuevos: datos, textos e ilustraciones de linea.
const MN = window.MN;
const { esc, fmtTime, parseDate } = MN.util;

export const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
export const lineas = (t) => String(t || '').split('\n').map((s) => s.trim()).filter(Boolean);
export const dos = (n) => ('0' + n).slice(-2);
export function safeUrl(u) { u = String(u || '').trim(); return /^https?:\/\//i.test(u) ? u : ''; }
export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

export function iniciales(n) {
  const w = String(n || '').split(/\s*[&+]\s*|\s+y\s+/i).map((x) => x.trim()).filter(Boolean);
  return w.slice(0, 2).map((x) => x.charAt(0).toUpperCase()).join(w.length > 1 ? '&' : '');
}
// Iniciales o numero del sello: el que se escribio, "XV" en quince anos, el numero del titulo o las iniciales
export function selloDe(I) {
  if (I.sello) return String(I.sello).trim();
  const t = I.titulo || '';
  if (/\bxv\b|quince/i.test(t)) return 'XV';
  const n = /\b(\d{1,3})\b/.exec(t);
  return n ? n[1] : iniciales(I.nombres);
}
// "Mariana & Emiliano" -> ['Mariana', '&', 'Emiliano']; una sola persona -> ['Valentina']
export function partesNombre(n) {
  n = String(n || '').trim();
  const m = /^(.+?)\s+(&|\+|y)\s+(.+)$/i.exec(n);
  return m ? [m[1].trim(), m[2] === '+' ? '&' : m[2], m[3].trim()] : [n];
}
export const esPareja = (n) => /&|\+|\sy\s/i.test(n || '');
// Nombre en renglones. Los nombres largos de una sola persona se parten en dos.
export function renglones(n, max) {
  const p = partesNombre(n);
  if (p.length > 1) return p;
  const w = p[0].split(/\s+/);
  if (p[0].length <= (max || 13) || w.length < 2) return p;
  let best = 1, dif = 1e9;
  for (let i = 1; i < w.length; i++) { const d = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length); if (d < dif) { dif = d; best = i; } }
  return [w.slice(0, best).join(' '), w.slice(best).join(' ')];
}
export function nombresHtml(n, max) {
  const r = renglones(n, max);
  return r.map((x) => (/^(&|y)$/i.test(x) ? '<span class="nm-y">' + esc(x) + '</span>' : '<span class="nm">' + esc(x) + '</span>')).join(' ');
}
export function fechaDeInv(I) { return parseDate((I.fecha || '') + (I.hora ? 'T' + I.hora : '')); }
export function fechaPartes(I) {
  const d = fechaDeInv(I); if (!d) return null;
  return { d, semana: DIAS[d.getDay()], dia: d.getDate(), mes: MESES[d.getMonth()], anio: d.getFullYear(), hora: I.hora ? fmtTime(I.hora) : '', num: dos(d.getDate()) + '.' + dos(d.getMonth() + 1) + '.' + d.getFullYear() };
}
// Fecha en tres columnas: sabado | 17 | 5:00 p.m.  /  abril 2027
export function fechaTres(I) {
  const f = fechaPartes(I); if (!f) return '';
  return '<p class="f3 rv"><span class="f3-m">' + cap(f.mes) + '</span><span class="f3-s">' + cap(f.semana) + '</span><b class="f3-d">' + f.dia + '</b><span class="f3-h">' + esc(f.hora || String(f.anio)) + '</span>' + (f.hora ? '<span class="f3-a">' + f.anio + '</span>' : '') + '</p>';
}
// Hoja del mes con el dia del evento marcado (la semana empieza en lunes)
export function calendario(I) {
  const f = fechaPartes(I); if (!f) return '';
  const y = f.d.getFullYear(), m = f.d.getMonth(), n = new Date(y, m + 1, 0).getDate(), ini = (new Date(y, m, 1).getDay() + 6) % 7;
  let h = '';
  for (let i = 0; i < ini; i++) h += '<i></i>';
  for (let k = 1; k <= n; k++) h += k === f.dia ? '<b>' + k + '</b>' : '<i>' + k + '</i>';
  return '<div class="cal rv" role="img" aria-label="' + esc(cap(f.semana) + ' ' + f.dia + ' de ' + f.mes + ' de ' + f.anio) + '"><p class="cal-m">' + cap(f.mes) + ' <span>' + f.anio + '</span></p><div class="cal-g">' + ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((x) => '<u>' + x + '</u>').join('') + h + '</div></div>';
}

// ---------- Ilustraciones de linea (96 x 96) ----------
const IL = {
  iglesia: '<path d="M48 6v14M42 11h12M36 32c0-7 5-12 12-12s12 5 12 12M33 32h30v14H33zM40 32v14M56 32v14"/><path d="M45 38h6v8h-6zM24 86V56l24-12 24 12v30M12 86V66l12-6M84 86V66l-12-6M8 86h80"/><path d="M41 86V74a7 7 0 0 1 14 0v12M48 67v19"/><circle cx="48" cy="58" r="4.5"/><path d="M30 66v8M66 66v8M17 74v6M79 74v6"/>',
  copas: '<g transform="translate(29 53) rotate(14)"><path d="M-10.5-31h21l-1.6 17.5C8.2-6.8 4.8-3.5 0-3.5S-8.2-6.8-8.9-13.5zM-9.6-21h19.2M0-3.5V24M-9.5 24h19"/><circle cx="-3" cy="-14" r="1.1"/><circle cx="3" cy="-10.5" r="1.1"/></g><g transform="translate(67 53) rotate(-14)"><path d="M-10.5-31h21l-1.6 17.5C8.2-6.8 4.8-3.5 0-3.5S-8.2-6.8-8.9-13.5zM-9.6-21h19.2M0-3.5V24M-9.5 24h19"/><circle cx="-3" cy="-14" r="1.1"/><circle cx="3" cy="-10.5" r="1.1"/></g><path d="M48 6v7M38 9l3 6M58 9l-3 6"/>',
  jardin: '<path d="M8 86h80M23 86V54M23 72l8-7M23 66l-7-5"/><path d="M16 61c-7-1-10-6-9-12 1-5 4-7 7-8 0-8 5-13 12-12 6 1 9 5 9 10 5 1 8 5 7 11-1 7-6 11-13 11z"/><path d="M75 86V70"/><path d="M75 72c-7 0-11-6-11-17 0-12 5-24 11-28 6 4 11 16 11 28 0 11-4 17-11 17zM75 46v18M75 56l5-5M75 61l-5-5"/><path d="M35.5 34c9 7 22 8 33 0"/><circle cx="44.5" cy="40.6" r="2.1"/><circle cx="51.3" cy="41.8" r="2.1"/><circle cx="58" cy="41" r="2.1"/><path d="M40 68h22M51 68v18M45 86h12M43 68c1 4 3 6 8 6s7-2 8-6"/>',
  auditorio: '<path d="M10 38L48 16l38 22zM16 38v6h64v-6M22 44v32M34 44v32M48 44v32M62 44v32M74 44v32M16 76h64v5H16zM10 81h76v5H10z"/><circle cx="48" cy="30" r="4"/>',
  pastel: '<path d="M18 84h60M22 84V62c0-3 2-5 5-5h42c3 0 5 2 5 5v22M30 57V42c0-3 2-5 5-5h26c3 0 5 2 5 5v15M41 37V27M48 37V25M55 37V27"/><path d="M22 66c4 5 9 5 13 0 4 5 9 5 13 0 4 5 9 5 13 0 4 5 9 5 13 0M30 46c3 4 6 4 9 0 3 4 6 4 9 0 3 4 6 4 9 0 3 4 6 4 9 0"/><path d="M41 23c-2-2.5-1-5 0-7 1 2 2 4.5 0 7zM48 21c-2-2.5-1-5 0-7 1 2 2 4.5 0 7zM55 23c-2-2.5-1-5 0-7 1 2 2 4.5 0 7z"/>',
  gala: '<path d="M30 12l5 7 5-7M30 12l-2 12 5 6-13 46c8 5 22 5 30 0L37 30l5-6-2-12"/><path d="M33 30h4M24 62c6 3 16 3 22 0M35 34v10"/><path d="M62 14h10l10 8v28l-5 1v33H57V51l-5-1V22zM62 14l5 14 5-14M67 28v56M67 34l-6-4v8zM67 34l6-4v8z"/><path d="M72 44h5"/>',
  regalo: '<path d="M16 40h64v12H16zM21 52v32h54V52M43 40v44M53 40v44"/><path d="M48 40c-6-14-22-18-24-9-1.5 7 12 9 24 9zM48 40c6-14 22-18 24-9 1.5 7-12 9-24 9z"/><path d="M48 40c-3 6-8 10-13 12M48 40c3 6 8 10 13 12"/>',
  sobre: '<path d="M12 28h72v46H12zM12 28l36 26 36-26M12 74l27-25M84 74L57 49"/><path d="M48 24c-4-6-12-3-10 3 1.5 4 6 7 10 9 4-2 8.5-5 10-9 2-6-6-9-10-3z" fill="var(--il,none)"/>',
  camara: '<path d="M14 32h16l6-10h24l6 10h16v44H14z"/><circle cx="48" cy="53" r="15"/><circle cx="48" cy="53" r="9"/><path d="M72 40h4M22 26h8"/>',
  birrete: '<path d="M48 22L8 40l40 18 40-18zM24 48v18c0 6 11 12 24 12s24-6 24-12V48"/><path d="M48 40c12 2 24 5 30 8v18M74 66h8l1 14H73z"/>',
  globo: '<path d="M48 8c17 0 28 12 28 27 0 14-12 24-20 32H40C32 59 20 49 20 35 20 20 31 8 48 8zM48 8c-9 6-13 16-13 27s5 24 9 32M48 8c9 6 13 16 13 27s-5 24-9 32M42 67l1 8M54 67l-1 8M41 75h14v11H41zM41 80h14"/>',
  anillos: '<circle cx="36" cy="56" r="20"/><circle cx="60" cy="56" r="20"/><circle cx="36" cy="56" r="15.5"/><circle cx="60" cy="56" r="15.5"/><path d="M29 36l-5-8 6-7h12l6 7-5 8M24 28h24M30 21l6 15 6-15"/>'
};
export function ilustra(n, cls) {
  return '<svg class="il' + (cls ? ' ' + cls : '') + '" viewBox="0 0 96 96" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (IL[n] || IL.sobre) + '</svg>';
}
export function ilustraLugar(l) {
  const t = (l.tipo || ''), todo = t + ' ' + (l.nombre || '');
  if (/misa|iglesia|parroquia|capilla|templo|religios|bautiz|bendici|catedral/i.test(t)) return 'iglesia';
  if (/gradua|auditorio|escuela|universidad|colegio|c.vic/i.test(todo)) return 'auditorio';
  if (/jard.n|quinta|hacienda|rancho|terraza|campo|bosque/i.test(l.nombre || '')) return 'jardin';
  if (/parroquia|iglesia|capilla|templo|catedral/i.test(l.nombre || '')) return 'iglesia';
  if (/pastel|merienda|celebraci|cumple/i.test(t)) return 'pastel';
  return 'copas';
}
// Achica los nombres que no caben a lo ancho (se repite al cargar la letra y al girar el telefono)
const lados = (cs) => parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
export function ajusta(view) {
  MN.util.$$('[data-fit]', view).forEach((el) => {
    el.style.fontSize = '';
    const cs = getComputedStyle(el), pa = el.parentElement, max = +el.dataset.lin || 0;
    // La caja puede crecer con el nombre: manda el espacio del contenedor
    const av = Math.min(el.clientWidth, pa.clientWidth - lados(getComputedStyle(pa))) - lados(cs);
    let w = 0, fs = parseFloat(cs.fontSize);
    MN.util.$$('.nm', el).forEach((n) => { w = Math.max(w, n.offsetWidth); });
    if (av > 0 && w > av) { fs *= av / w; el.style.fontSize = fs.toFixed(2) + 'px'; }
    // Nombres muy largos: letra mas chica para no pasar de los renglones que caben
    for (let i = 0; max && i < 6 && el.clientHeight > parseFloat(getComputedStyle(el).lineHeight) * (max + 0.5); i++) { fs *= 0.92; el.style.fontSize = fs.toFixed(2) + 'px'; }
  });
}
// Texto grande de la apertura: el nombre del invitado o el de los festejados, sin partir palabras
export function paraQuien(I, G, max) {
  const t = String((G ? G.nombre : I.nombres) || '').trim();
  return '<b' + (G ? ' class="n-gst"' : '') + ' data-fit data-lin="' + (max || 3) + '">' + t.split(/\s+/).map((x) => '<span class="nm">' + esc(x) + '</span>').join(' ') + '</b>';
}
// Foto de portada dentro del marco de cada diseno
export function fotoPortada(url, cls) {
  return '<img class="ph-foto' + (cls ? ' ' + cls : '') + '" alt="" decoding="async" src="' + esc(MN.media.imgUrl(url, 1400)) + '">';
}
export const h1 = (I, max) => '<h1 class="ph-n rv" data-fit>' + nombresHtml(I.nombres, max) + '</h1>';
export const kicker = (I) => (I.titulo ? '<p class="ph-k rv">' + esc(I.titulo) + '</p>' : '');
// Medidas de las ilustraciones: el navegador les aparta su lugar y la pagina no brinca mientras cargan
const MED = {
  'album-flor': [520, 620], 'botanica-ramita': [900, 240], 'botanica-ramo-a': [900, 785], 'botanica-ramo-b': [900, 736], 'deco-abanico': [420, 104], 'deco-borla': [90, 250], 'fiesta-pinata': [520, 520],
  'nubes-a': [760, 420], 'nubes-b': [760, 420], 'nubes-globo': [468, 684], 'nubes-luna': [420, 460], 'nubes-estrella': [150, 150], 'talavera-paloma': [520, 436], 'vitral-roseton': [560, 560], 'vitral-luz': [520, 700],
  'tenango-aves': [1000, 560], 'tenango-venados': [1000, 580], 'tenango-aro': [820, 865], 'tenango-flor': [150, 150], 'mar-concha': [300, 181], 'mar-estrella': [280, 275], 'mar-caracol': [280, 389]
};
export const arte = (f, cls, extra) => {
  const m = MED[f] || MED[f.replace(/-[a-z]+$/, '')] || MED[f.replace(/\d?(-[a-z]+)?$/, '')];
  return '<img class="' + cls + '" alt="" decoding="async" src="arte/' + f + '.webp"' + (m ? ' width="' + m[0] + '" height="' + m[1] + '"' : '') + (extra || '') + '>';
};
