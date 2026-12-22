// Utilidades compartidas por toda la página.
export const $ = (s, r) => (r || document).querySelector(s);
export const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));

export function esc(v) {
  if (v === undefined || v === null) return '';
  return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

let toastTimer = null;
export function toast(msg, ms) {
  let t = document.getElementById('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); document.body.appendChild(t); }
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), ms || 3200);
}

export function debounce(fn, ms) {
  let t;
  return function () { const a = arguments, c = this; clearTimeout(t); t = setTimeout(() => fn.apply(c, a), ms); };
}

export const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} },
  raw(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
};
export const sess = {
  get(k, d) { try { const v = sessionStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};

export function params() {
  const p = new URLSearchParams(location.search);
  if (location.hash && /[?#&](c|inv|subir)=/.test(location.hash)) {
    new URLSearchParams(location.hash.replace(/^#/, '?')).forEach((v, k) => { if (!p.has(k)) p.set(k, v); });
  }
  return p;
}

// Direccion base de la pagina (funciona igual en /nuevo/ y en la raiz)
export function baseUrl() { return location.origin + location.pathname.replace(/index\.html$/, ''); }
export function pageUrl(query) { return baseUrl() + (query ? '?' + query : ''); }

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export function parseDate(v) {
  if (!v) return null;
  if (typeof v === 'number') return new Date(v);
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(v);
  if (m) return new Date(+m[1], +m[2] - 1, +m[3], m[4] ? +m[4] : 12, m[5] ? +m[5] : 0);
  const d = new Date(v);
  return isNaN(d) ? null : d;
}
export function fmtDate(v, withDay) {
  const d = parseDate(v); if (!d) return '';
  return (withDay ? DIAS[d.getDay()] + ' ' : '') + d.getDate() + ' de ' + MESES[d.getMonth()] + ' de ' + d.getFullYear();
}
export function fmtShort(v) {
  const d = parseDate(v); if (!d) return '';
  return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear();
}
export function fmtTime(hhmm) {
  if (!hhmm) return '';
  const m = /^(\d{1,2}):(\d{2})/.exec(hhmm); if (!m) return hhmm;
  let h = +m[1]; const ap = h >= 12 ? 'p.m.' : 'a.m.'; h = h % 12 || 12;
  return h + ':' + m[2] + ' ' + ap;
}
export function toInputDate(ms) {
  if (!ms) return '';
  const d = new Date(ms);
  return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
}

export function digits(s) { return String(s || '').replace(/\D/g, ''); }
export function waLink(number, text) {
  let n = digits(number);
  if (n.length === 10) n = '52' + n;
  return 'https://wa.me/' + n + (text ? '?text=' + encodeURIComponent(text) : '');
}
export function waShare(text) { return 'https://wa.me/?text=' + encodeURIComponent(text); }

export async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch (e) {
    const a = document.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(a); a.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e2) {}
    a.remove(); return ok;
  }
}
export async function shareLink(data) {
  if (navigator.share) { try { await navigator.share(data); return true; } catch (e) { if (e && e.name === 'AbortError') return false; } }
  const ok = await copyText(data.url || data.text || '');
  toast(ok ? 'Enlace copiado. Pégalo donde quieras compartirlo.' : 'No se pudo copiar el enlace.');
  return ok;
}

// Con mala señal un archivo puede fallar una vez: se pide de nuevo antes de darse por vencido
const loaded = {};
function carga(url, crea) {
  if (loaded[url]) return loaded[url];
  const pide = (quedan) => new Promise((ok, fail) => {
    const e = crea();
    e.onload = () => ok();
    e.onerror = () => {
      e.remove();
      if (quedan) setTimeout(() => { pide(quedan - 1).then(ok, fail); }, quedan > 1 ? 500 : 1800);
      else fail(new Error('No se pudo cargar ' + url));
    };
    document.head.appendChild(e);
  });
  loaded[url] = pide(2).catch((x) => { delete loaded[url]; throw x; });
  return loaded[url];
}
export function loadScript(src) { return carga(src, () => { const s = document.createElement('script'); s.src = src; s.async = true; return s; }); }
export function loadCss(href) { return carga(href, () => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; return l; }); }

export function onVisible(node, cb, margin) {
  if (!node) return;
  if (!('IntersectionObserver' in window)) { cb(); return; }
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); cb(); } }, { rootMargin: margin || '300px' });
  io.observe(node);
}

let lockCount = 0;
export function lockScroll(on) {
  lockCount = Math.max(0, lockCount + (on ? 1 : -1));
  document.documentElement.classList.toggle('no-scroll', lockCount > 0);
}

export function slugify(s) {
  return String(s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
}
export function randomId(n) {
  const a = 'abcdefghjkmnpqrstuvwxyz23456789';
  const arr = new Uint32Array(n || 8);
  (window.crypto || window.msCrypto).getRandomValues(arr);
  let out = '';
  for (let i = 0; i < arr.length; i++) out += a[arr[i] % a.length];
  return out;
}

export const reducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const isIOS = () => /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const isStandalone = () => (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;

export function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

// Comprime una foto en el navegador (respeta la orientacion de la camara)
export function compressImage(file, maxSide, quality) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      let w = img.naturalWidth, h = img.naturalHeight;
      const r = Math.min(1, maxSide / Math.max(w, h));
      w = Math.round(w * r); h = Math.round(h * r);
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const ctx = cv.getContext('2d'); ctx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      cv.toBlob((b) => resolve(b ? { blob: b, width: w, height: h } : null), 'image/jpeg', quality || 0.86);
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
    img.src = url;
  });
}
export function blobToBase64(blob) {
  return new Promise((ok, fail) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result).split(',')[1] || '');
    r.onerror = () => fail(r.error);
    r.readAsDataURL(blob);
  });
}
export function blobToDataUrl(blob) {
  return new Promise((ok, fail) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => fail(r.error); r.readAsDataURL(blob); });
}
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
