// Fotos de invitados con codigo QR: subir (?subir), ver el album (?album) y proyectar en vivo (?proyector).
// Las fotos se guardan en Google Drive por medio de un Apps Script (ver guia).
import { renglones, forma } from '../core/renglones.js';
const MN = window.MN;
const { $, $$, esc, toast, store, fmtDate, pageUrl, onVisible, blobToBase64, sleep, plural, waLink } = MN.util;
const { setBg, lightbox, openModal } = MN.ui;
const { getDoc } = MN.fs;
const { loadSettings } = MN.data;
const ic = MN.ic;

// ---------- Comun ----------
function api(url) {
  const sep = url.indexOf('?') === -1 ? '?' : '&';
  const parse = async (r) => {
    const t = await r.text();
    try { return JSON.parse(t); } catch (e) { throw new Error('respuesta'); }
  };
  return {
    get: (q) => fetch(url + sep + new URLSearchParams(q).toString(), { cache: 'no-store' }).then(parse),
    // ms: si la conexion se queda muda ese tiempo, se corta para volver a intentar. Sin senal el error es 'red'
    post: (b, ms) => {
      const c = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const t = c && ms ? setTimeout(() => c.abort(), ms) : 0;
      const fin = () => clearTimeout(t);
      const q = fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(b), signal: c ? c.signal : undefined }).then(parse);
      q.then(fin, fin);
      return q.catch((e) => { throw e.message === 'respuesta' ? e : new Error('red'); });
    }
  };
}
function photoUrl(id, size) { return 'https://lh3.googleusercontent.com/d/' + id + '=s' + (size || 1200); }
function isVideo(f) { return /^video/.test(f.mime || ''); }
const FINAL = ['evento', 'cerrado', 'grande', 'leer', 'tipo', 'datos'];
function setPaleta(s) { if (s && s.paleta) document.documentElement.setAttribute('data-paleta', s.paleta); }
function shell(view, cls, inner) { view.innerHTML = '<div class="ev ' + cls + '">' + inner + '</div>'; return view.firstElementChild; }
function msgBox(view, title, text, extra) {
  shell(view, 'ev-msg', '<div class="view-msg glass"><span class="lg-icon ev-mono"></span><h1>' + esc(title) + '</h1><p class="muted">' + esc(text) + '</p>' + (extra || '') + '</div>');
}
function links(id, k) {
  const q = 'evento=' + encodeURIComponent(id) + '&k=' + encodeURIComponent(k);
  return { subir: pageUrl(q.replace('evento=', 'subir=')), album: pageUrl(q.replace('evento=', 'album=')), proyector: pageUrl(q.replace('evento=', 'proyector=')) };
}
async function loadEvent(view, id, k) {
  view.innerHTML = '<div class="ev-loading"><span class="lb-spin"></span></div>';
  let ev, s;
  try { [ev, s] = await Promise.all([getDoc('eventos/' + id), loadSettings()]); } catch (e) {
    msgBox(view, 'Sin conexión', 'No pudimos abrir el álbum. Revisa tu internet e inténtalo de nuevo.', '<button type="button" class="btn btn-jewel" onclick="location.reload()">' + ic('refresh') + 'Reintentar</button>');
    return null;
  }
  setPaleta(s);
  if (!ev || !ev.clave || ev.clave !== k) { msgBox(view, 'Enlace no válido', 'Vuelve a escanear el código QR del evento o pide el enlace a los anfitriones.'); return null; }
  const url = String((s && s.subidasUrl) || '').trim();
  if (!url) { msgBox(view, 'Casi listo', 'El álbum de este evento todavía no está configurado. Inténtalo más tarde.'); return null; }
  document.title = (ev.titulo || 'Álbum') + ' | Fotos de invitados';
  return { ev, s, id, url, api: api(url) };
}
function heroHtml(ev, kicker) {
  return '<header class="ev-hero"><div class="ev-bg"></div><div class="ev-shade"></div><div class="ev-hin">' +
    '<span class="lg-icon ev-mono" aria-hidden="true"></span><p class="ev-k">' + esc(kicker) + '</p><h1>' + esc(ev.titulo || 'Álbum del evento') + '</h1>' +
    (ev.fecha ? '<p class="ev-date">' + esc(fmtDate(ev.fecha)) + '</p>' : '') + '</div></header>';
}
// Sin portada, el encabezado queda compacto
function paintHero(root, ev) { const u = MN.media.imgUrl(ev.portada, 1600); setBg($('.ev-bg', root), u); if (!u) root.classList.add('no-cover'); }
const informes = (r) => waLink(r.s.waNumber, 'Hola, vi el álbum de ' + (r.ev.titulo || 'un evento') + ' y me gustaría pedir informes para mi evento.');
function pie(r) {
  return '<footer class="ev-foot"><a href="./?sitio=1"><span class="lg-text" aria-hidden="true"></span><span class="sr-only">Foto y Video Montenegro</span></a>' +
    '<p>Fotografía y video profesional' + (r.s.waNumber ? ' · <a target="_blank" rel="noopener" href="' + esc(informes(r)) + '">Pide informes</a>' : '') + '</p></footer>';
}
// Aviso discreto para pedir informes: una tarjeta pequena, una sola vez por telefono en cada evento y sin tapar fotos ni videos.
// Se apaga en el panel: Ajustes > Fotos de invitados
function avisoInformes(root, r) {
  const k = 'mn_inf_' + r.id;
  if (r.s.avisoInvitados === false || !r.s.waNumber || store.get(k, 0) || document.querySelector('.modal, .lb')) return;
  store.set(k, Date.now());
  root.insertAdjacentHTML('beforeend', '<aside class="ev-inf glass" aria-label="Foto y Video Montenegro"><span class="lg-icon" aria-hidden="true"></span><div><b>¿Se acerca una fiesta?</b>' +
    '<p>Foto, video y un álbum como este para tu evento.</p><a target="_blank" rel="noopener" href="' + esc(informes(r)) + '">' + ic('whatsapp') + 'Pedir informes</a></div>' +
    '<button type="button" class="icon-btn" aria-label="Cerrar">' + ic('x') + '</button></aside>');
  const n = root.lastElementChild, cierra = () => { n.classList.remove('on'); root.style.paddingBottom = ''; setTimeout(() => n.remove(), 500); };
  root.style.paddingBottom = n.offsetHeight + 12 + 'px';   // para poder deslizar hasta ver lo que queda debajo
  $('button', n).onclick = cierra; $('a', n).onclick = () => setTimeout(cierra, 400);
  requestAnimationFrame(() => requestAnimationFrame(() => n.classList.add('on')));
}

// ---------- Subir fotos ----------
// Calidad que elige el invitado. "Rapida" va marcada: todo mas ligero, para que pase aunque haya mala senal
const CALIDAD = {
  rapida: { lado: 1600, q: 0.74, video: { lado: 540, tasa: 1200000 } },
  alta: { lado: 2560, q: 0.86, video: null }
};
const VIDEO_GRANDE = { lado: 720, tasa: 4000000 };          // en "alta", solo si el original pasa del limite
const BLOQUE = 256 * 1024;                                   // Google Drive pide partes multiplos de 256 KB
const PARTE_INI = 2 * BLOQUE, PARTE_MAX = 16 * BLOQUE;       // empieza con 512 KB y crece hasta 4 MB si la senal es buena
const PACIENCIA = { red: 15 * 60000, google: 5 * 60000 };    // tiempo sin avanzar antes de marcar el error
const PUEDE_COMPRIMIR = typeof VideoEncoder !== 'undefined' && typeof VideoDecoder !== 'undefined';
const Q = { items: [], active: 0, ok: 0, wake: null };
let U = null;

const mb = (n) => { const m = n / 1048576; return (m >= 10 ? Math.round(m) : m.toFixed(1)) + ' MB'; };
const pct = (x) => Math.round(Math.max(0, Math.min(1, x || 0)) * 100) + '%';
const calidad = () => (store.get('mn_up_cal', 'rapida') === 'alta' ? 'alta' : 'rapida');
function notaCalidad(cal) {
  const lim = Math.round(U.maxVideo / 1048576) + ' MB';
  if (cal === 'alta') return 'Las fotos suben en grande y los videos como los grabaste (hasta ' + lim + ').';
  return PUEDE_COMPRIMIR ? 'Tus fotos y videos se hacen más ligeros aquí mismo, en tu teléfono, antes de subir.' : 'Las fotos suben más ligeras. Tu navegador no puede comprimir videos: suben como los grabaste (hasta ' + lim + ').';
}

export async function upload(view, id, k) {
  const r = await loadEvent(view, id, k);
  if (!r) return;
  const { ev } = r;
  const L = links(id, k);
  U = Object.assign(r, { id, k, maxVideo: (ev.maxVideoMB || 300) * 1048576 });
  if (ev.activo === false) {
    msgBox(view, 'El álbum ya cerró', 'Gracias por compartir. Este evento ya no recibe fotos nuevas.', ev.mostrarGaleria ? '<a class="btn btn-jewel" href="' + esc(L.album) + '">' + ic('image') + 'Ver el álbum</a>' : '');
    return;
  }
  const mine = store.get('mn_up_n_' + id, 0), cal = calidad();
  const op = (v, icono, t, d) => '<label class="up-op"><input type="radio" name="upCal" value="' + v + '"' + (cal === v ? ' checked' : '') + '><span>' + ic(icono) + '<b>' + t + '</b><small>' + d + '</small></span></label>';
  const root = shell(view, 'ev-up', heroHtml(ev, 'Álbum compartido') +
    '<main class="wrap ev-main"><section class="ev-card glass">' +
    '<h2>Comparte tus fotos</h2><p class="muted">' + esc(ev.mensaje || 'Sube las fotos y videos que tomaste. Todos quedan juntos en el álbum del evento.') + '</p>' +
    '<label class="lbl" for="upName">Tu nombre (opcional)</label><input class="field" id="upName" maxlength="40" autocomplete="name" placeholder="Así sabremos quién tomó cada foto" value="' + esc(store.get('mn_guest_name', '')) + '">' +
    '<fieldset class="up-cal"><legend class="lbl">Calidad</legend><div class="up-ops">' +
      op('rapida', 'bolt', 'Rápida', 'Sube aunque haya mala señal') + op('alta', 'sparkle', 'Alta calidad', 'Tarda más; pide buena señal') + '</div></fieldset>' +
    '<div class="up-pick"><button type="button" class="btn btn-jewel btn-block up-big" data-pick>' + ic('upload') + 'Elegir fotos y videos</button>' +
    '<button type="button" class="btn btn-clear btn-block" data-cam>' + ic('camera') + 'Tomar una foto</button></div>' +
    '<input type="file" id="upFiles" accept="image/*,video/*" multiple hidden><input type="file" id="upCam" accept="image/*" capture="environment" hidden>' +
    '<p class="up-note small muted">' + ic('lock') + '<span>' + esc(notaCalidad(cal)) + '</span></p>' +
    '<p class="up-mine small"' + (mine ? '' : ' hidden') + '>' + ic('check') + '<span>Desde este teléfono has compartido <b>' + plural(mine, 'archivo', 'archivos') + '</b>.</span></p></section>' +
    '<section class="up-queue glass" hidden><div class="up-sum" aria-live="polite"><div><b class="up-count"></b><span class="up-sub muted small"></span></div><i class="up-total"><i></i></i></div>' +
    '<p class="up-keep small muted">' + ic('sun') + '<span>Mantén esta pantalla abierta hasta que termine.</span></p><ul class="up-list"></ul></section>' +
    (ev.mostrarGaleria ? '<p class="center"><a class="btn btn-ghost" href="' + esc(L.album) + '">' + ic('grid') + 'Ver el álbum del evento</a></p>' : '') +
    '</main>' + pie(r));
  paintHero(root, ev);
  const files = $('#upFiles', root), cam = $('#upCam', root), name = $('#upName', root);
  $('[data-pick]', root).onclick = () => { files.click(); if (PUEDE_COMPRIMIR && calidad() === 'rapida') MN.load('video').catch(() => {}); };   // mientras elige, se baja el compresor
  $('[data-cam]', root).onclick = () => cam.click();
  name.onchange = () => store.set('mn_guest_name', name.value.trim().slice(0, 40));
  $$('input[name="upCal"]', root).forEach((x) => { x.onchange = () => { if (x.checked) { store.set('mn_up_cal', x.value); $('.up-note span', root).textContent = notaCalidad(x.value); } }; });
  [files, cam].forEach((inp) => { inp.onchange = () => { addFiles(root, Array.prototype.slice.call(inp.files || [])); inp.value = ''; }; });
  window.addEventListener('beforeunload', (e) => { if (Q.active || Q.items.some((x) => x.st === 'wait')) { e.preventDefault(); e.returnValue = ''; } });
  // Al volver la senal (o al regresar a la pantalla) lo que habia fallado se intenta solo
  const revive = () => {
    if (document.visibilityState === 'hidden' || navigator.onLine === false) return;
    if (Q.active) keepAwake(true);
    const l = Q.items.filter((x) => x.st === 'err' && sePuede(x));
    l.forEach((x) => { x.st = 'wait'; paint(root, x); });
    if (l.length) pump(root);
  };
  window.addEventListener('online', revive);
  document.addEventListener('visibilitychange', revive);
}

function sigKey() { return 'mn_up_sig_' + U.id; }
function addFiles(root, list) {
  const sigs = new Set(store.get(sigKey(), [])), cal = calidad();
  let dup = 0, other = 0;
  list.forEach((f) => {
    const vid = /^video\//.test(f.type) || /\.(mp4|mov|m4v|3gp|webm|avi)$/i.test(f.name);
    const img = !vid && (/^image\//.test(f.type) || /\.(jpe?g|png|heic|heif|webp|gif)$/i.test(f.name));
    if (!vid && !img) { other++; return; }
    // La marca "|R" es de lo que subio en rapida: eso si se puede repetir en alta calidad
    const huella = f.name + '|' + f.size + '|' + f.lastModified, sig = cal === 'alta' ? huella : huella + '|R';
    if (sigs.has(huella) || sigs.has(sig) || Q.items.some((x) => (x.sig === huella || x.sig === sig) && x.st !== 'err')) { dup++; return; }
    const it = { f, sig, cal, kind: vid ? 'v' : 'i', st: 'wait', p: 0, id: 'q' + Q.items.length };
    Q.items.push(it);
    $('.up-list', root).insertAdjacentHTML('beforeend', '<li class="up-it" id="' + it.id + '" data-st="wait"><span class="up-th">' + ic(vid ? 'film' : 'image') + '</span>' +
      '<div class="up-info"><b>' + esc(f.name || (vid ? 'Video' : 'Foto')) + '</b><span class="up-st">En espera</span><i class="up-bar"><i></i></i></div>' +
      '<button type="button" class="icon-btn up-retry" hidden aria-label="Reintentar">' + ic('refresh') + '</button></li>');
    $('#' + it.id + ' .up-retry', root).onclick = () => { it.st = 'wait'; paint(root, it); pump(root); };
  });
  if (dup) toast('Omitimos ' + plural(dup, 'archivo que ya habías subido', 'archivos que ya habías subido') + '.');
  if (other && !dup) toast('Solo se pueden subir fotos y videos.');
  const qs = $('.up-queue', root);
  if (Q.items.length && qs.hidden) { qs.hidden = false; setTimeout(() => qs.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); }
  pump(root);
}

// Errores que ya no tiene caso repetir
function sePuede(it) { return FINAL.indexOf((it.err && it.err.message) || '') === -1; }
function errText(it) {
  const m = (it.err && it.err.message) || '', v = it.kind === 'v';
  if (m === 'evento') return 'Este código ya no es válido.';
  if (m === 'cerrado') return 'El álbum ya no recibe fotos.';
  if (m === 'grande') return v ? 'Pesa ' + mb(it.peso || 0) + ' y el límite es ' + mb(U.maxVideo) + '.' : 'La foto es demasiado grande.';
  if (m === 'leer') return v ? 'Tu teléfono no dejó leer este video. Elígelo otra vez.' : 'No se pudo leer la foto.';
  if (m === 'datos') return 'El archivo llegó incompleto. Elígelo otra vez.';
  if (m === 'tipo') return 'Ese tipo de archivo no se puede subir.';
  if (m === 'red') return 'Se perdió la señal. Toca para seguir.';
  return 'Google no contestó. Toca para seguir.';
}
function estado(it) {
  if (it.st === 'wait') return 'En espera';
  if (it.st === 'err') return errText(it);
  if (it.st === 'ok') return 'Listo' + (it.antes ? ' (de ' + mb(it.antes) + ' a ' + mb(it.peso) + ')' : '');
  if (it.aviso) return it.aviso;
  if (it.st === 'prep') return 'Preparando…';
  if (it.st === 'comp') return 'Comprimiendo ' + pct(it.cp);
  return it.kind === 'v' ? 'Subiendo ' + pct(it.sp) + ' de ' + mb(it.peso) : 'Subiendo…';
}
function paint(root, it) {
  const li = $('#' + it.id, root); if (!li) return;
  const st = $('.up-st', li), txt = estado(it), ancho = pct(it.st === 'ok' ? 1 : it.p);
  if (li.dataset.st !== it.st) li.dataset.st = it.st;
  if (st.textContent !== txt) st.textContent = txt;
  const b = $('.up-bar i', li); if (b.style.width !== ancho) b.style.width = ancho;
  $('.up-retry', li).hidden = it.st !== 'err' || !sePuede(it);
  if (it.thumb && !li.querySelector('.up-th img')) $('.up-th', li).innerHTML = '<img alt="" src="' + it.thumb + '">';
}
function summary(root) {
  const total = Q.items.length, done = Q.items.filter((x) => x.st === 'ok').length, err = Q.items.filter((x) => x.st === 'err').length;
  const pending = total - done - err;
  const pon = (s, t) => { const n = $(s, root); if (n.textContent !== t) n.textContent = t; };
  pon('.up-count', pending ? 'Subiendo ' + (done + 1 > total ? total : done + 1) + ' de ' + total : (err ? done + ' de ' + total + ' subidas' : '¡Listo! Gracias por compartir'));
  pon('.up-sub', err ? plural(err, 'no se pudo subir', 'no se pudieron subir') + '. Toca reintentar.' : (pending ? '' : plural(done, 'archivo compartido', 'archivos compartidos')));
  const part = Q.items.reduce((a, x) => a + (x.st === 'ok' ? 1 : x.p || 0), 0);
  $('.up-total i', root).style.width = (total ? Math.round(part / total * 100) : 0) + '%';
  $('.up-keep', root).hidden = !pending;
  if (!pending && done) setTimeout(() => { if (!Q.active) avisoInformes(root, U); }, 1800);
  const mine = store.get('mn_up_n_' + U.id, 0), m = $('.up-mine', root);
  if (mine) { m.hidden = false; m.querySelector('b').textContent = plural(mine, 'archivo', 'archivos'); }
}

// Dos envios a la vez, pero un solo video: las fotos pasan primero porque son ligeras
function pump(root) {
  while (Q.active < 2) {
    const video = Q.items.some((x) => x.vivo && x.kind === 'v');
    const it = Q.items.find((x) => x.st === 'wait' && !x.vivo && x.kind === 'i') || (!video && Q.items.find((x) => x.st === 'wait' && !x.vivo));
    if (!it) break;
    Q.active++; it.vivo = true; it.err = null; it.aviso = '';
    keepAwake(true);
    run(root, it).then(() => {
      it.st = 'ok'; it.p = 1;
      const sigs = store.get(sigKey(), []); sigs.push(it.sig); store.set(sigKey(), sigs.slice(-3000));
      store.set('mn_up_n_' + U.id, store.get('mn_up_n_' + U.id, 0) + 1);
      it.f = it.sub = null;
    }).catch((e) => { it.st = 'err'; it.err = e; }).then(() => {
      Q.active--; it.vivo = false; it.aviso = ''; paint(root, it); summary(root); pump(root);
    });
  }
  summary(root);
  if (!Q.active) keepAwake(false);
}

async function run(root, it) {
  const author = ($('#upName', root).value || '').trim().slice(0, 40);
  if (author) store.set('mn_guest_name', author);
  const base = { event: U.id, k: U.k, author };
  await (it.kind === 'i' ? subeFoto : subeVideo)(root, it, base, CALIDAD[it.cal]);
}

// ---------- Mala senal: esperar y seguir ----------
function fatal(m) { const e = new Error(m); e.fatal = true; return e; }
function revisa(r) {
  if (r && r.ok) return r;
  const e = new Error((r && r.error) || 'respuesta');
  e.fatal = !!r && !r.retry;
  throw e;
}
// Tiempo maximo de un envio: holgado para senal lenta, pero sin quedarse colgado en una conexion muerta
function espera(bytes, vel) { return 40000 + Math.min(bytes / 12, vel ? 4 * bytes / vel : Infinity); }
// Espera (25 s cuando mucho) a que vuelva el internet o la pantalla
function conectado() {
  const listo = () => navigator.onLine !== false && document.visibilityState !== 'hidden';
  if (listo()) return Promise.resolve();
  return new Promise((ok) => {
    let t = 0;
    const fin = () => { clearTimeout(t); window.removeEventListener('online', ve); document.removeEventListener('visibilitychange', ve); ok(); };
    const ve = () => { if (listo()) fin(); };
    t = setTimeout(fin, 25000);
    window.addEventListener('online', ve); document.addEventListener('visibilitychange', ve);
  });
}
// Solo se rinde si el servicio dice que no, o si pasan varios minutos sin avanzar nada
function paciencia(root, it) {
  let desde = 0, n = 0;
  return {
    bien() { desde = n = 0; if (it.aviso) { it.aviso = ''; paint(root, it); } },
    async falla(e) {
      if (e.fatal) throw e;
      const red = e.message === 'red';
      n++; if (!desde) desde = Date.now();
      if (Date.now() - desde > (red ? PACIENCIA.red : PACIENCIA.google)) throw e;
      if (n > 1) { it.aviso = red ? 'Poca señal. Seguimos intentando…' : 'Google está ocupado. Seguimos intentando…'; paint(root, it); }
      await conectado();
      await sleep(Math.min(20000, 900 * Math.pow(1.7, n)) + Math.random() * 700);
    }
  };
}
async function insiste(root, it, fn) {
  const p = paciencia(root, it);
  for (;;) {
    try { const r = revisa(await fn()); p.bien(); return r; } catch (e) { await p.falla(e); }
  }
}
// Lee un pedazo del archivo; algunos telefonos fallan la primera vez
async function lee(blob, ini, fin) {
  for (let i = 1; ; i++) {
    try {
      const d = await blobToBase64(blob.slice(ini, fin));
      if (d.length !== Math.ceil((fin - ini) / 3) * 4) throw new Error('corto');
      return d;
    } catch (e) { if (i > 3) throw fatal('leer'); await sleep(500 * i); }
  }
}

// ---------- Fotos ----------
async function subeFoto(root, it, base, c) {
  if (!it.sub) {
    it.st = 'prep'; paint(root, it);
    const f = it.f, prep = await prepImage(f, c.lado, c.q);
    let blob = prep && prep.blob;
    if (prep) it.thumb = prep.thumb;
    if (!blob || (blob.size > f.size && /jpe?g$/i.test(f.type))) blob = f.size <= 20 * 1048576 ? f : null;
    if (!blob) throw fatal(prep ? 'grande' : 'leer');
    const type = blob.type || 'image/jpeg';
    it.sub = { blob, type, w: prep ? prep.w : 0, h: prep ? prep.h : 0, name: (f.name || 'foto').replace(/\.[^.]+$/, '') + (/png/.test(type) ? '.png' : /heic|heif/.test(type) ? '.heic' : '.jpg') };
  }
  const s = it.sub;
  it.st = 'work'; it.p = 0.15; paint(root, it);
  const data = await lee(s.blob, 0, s.blob.size);
  it.p = 0.35; paint(root, it);
  await insiste(root, it, () => U.api.post(Object.assign({ action: 'upload', name: s.name, type: s.type, data, w: s.w, h: s.h }, base), espera(data.length)));
}

// ---------- Videos: comprimir (si se eligio) y subir por partes ----------
function tipoVideo(f) {
  if (/^video\//.test(f.type)) return f.type;
  const e = (/\.([a-z0-9]+)$/i.exec(f.name || '') || [])[1];
  return { mov: 'video/quicktime', '3gp': 'video/3gpp', webm: 'video/webm', avi: 'video/x-msvideo' }[(e || '').toLowerCase()] || 'video/mp4';
}
async function preparaVideo(root, it, c) {
  const f = it.f, meta = c.video || (f.size > U.maxVideo ? VIDEO_GRANDE : null);
  let blob = f;
  if (meta && PUEDE_COMPRIMIR) {
    it.st = 'comp'; it.cp = 0; paint(root, it);
    const mod = (await insiste(root, it, () => MN.load('video').then((m) => ({ ok: true, m }), () => { throw new Error('red'); }))).m;
    const avance = (x) => { it.cp = x; it.p = 0.3 * x; paint(root, it); summary(root); };
    for (let i = 0; i < 4; i++) {
      try { const r = await mod.comprime(f, Object.assign({ maximo: U.maxVideo, avance }, meta)); if (r) blob = r.blob; break; } catch (e) { await conectado(); } // salio de la pantalla a medio camino
    }
  }
  it.peso = blob.size; it.antes = blob === f ? 0 : f.size;
  if (blob.size > U.maxVideo) throw fatal('grande');
  miniVideo(root, it, blob);
  return blob === f ? { blob, name: f.name || 'video.mp4', type: tipoVideo(f), token: '', off: 0 }
    : { blob, name: ((f.name || '').replace(/\.[^.]+$/, '') || 'video') + '.mp4', type: 'video/mp4', token: '', off: 0 };
}
async function subeVideo(root, it, base, c) {
  const s = it.sub || (it.sub = await preparaVideo(root, it, c));   // al reintentar sigue donde se quedo
  const size = s.blob.size, de = it.antes ? 0.3 : 0, p = paciencia(root, it);
  const avanza = () => { it.sp = s.off / size; it.p = de + (1 - de) * it.sp; paint(root, it); summary(root); };
  let parte = PARTE_INI, vel = 0, vueltas = 0;
  it.st = 'work'; avanza();
  for (;;) {
    try {
      if (!s.token) {
        s.token = revisa(await U.api.post(Object.assign({ action: 'start', name: s.name, type: s.type, size }, base), 45000)).upload;
        s.off = 0; avanza();
      }
      const ini = s.off, fin = Math.min(size, ini + parte);
      const data = await lee(s.blob, ini, fin), t = Date.now();
      const r = revisa(await U.api.post(Object.assign({ action: 'chunk', upload: s.token, offset: ini, length: fin - ini, total: size, data }, base), espera(data.length, vel)));
      if (r.done) return;                                            // solo termina cuando Drive confirma el archivo completo
      const sig = typeof r.next === 'number' ? r.next : fin, ms = Math.max(1, Date.now() - t);
      if (sig >= size) { s.off = Math.floor((size - 1) / BLOQUE) * BLOQUE; throw new Error('ocupado'); }   // falta que Drive lo confirme
      if (sig <= ini) throw new Error('ocupado');                    // Drive no guardo esta parte
      vel = (sig - ini) / ms; s.off = sig;
      if (ms < 5000) parte = Math.min(PARTE_MAX, parte * 2); else if (ms > 18000) parte = Math.max(BLOQUE, parte / 2);
      p.bien(); avanza();
    } catch (e) {
      if (e.message === 'sesion' && vueltas++ < 3) { s.token = ''; continue; }
      parte = Math.max(BLOQUE, parte / 2); vel /= 2;
      await p.falla(e);
    }
  }
}

// Un cuadro del video para la lista (si el telefono se deja)
function miniVideo(root, it, blob) {
  try {
    const v = document.createElement('video'), url = URL.createObjectURL(blob);
    let t = 0;
    const fin = () => { clearTimeout(t); v.onloadeddata = v.onseeked = v.onerror = null; v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); };
    t = setTimeout(fin, 8000);
    v.muted = true; v.playsInline = true; v.preload = 'auto'; v.onerror = fin;
    v.onloadeddata = () => { v.currentTime = Math.min(0.6, (v.duration || 1) / 3); };
    v.onseeked = () => {
      try {
        const c = document.createElement('canvas'), r = 120 / Math.max(v.videoWidth, v.videoHeight);
        c.width = Math.max(1, Math.round(v.videoWidth * r)); c.height = Math.max(1, Math.round(v.videoHeight * r));
        c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
        it.thumb = c.toDataURL('image/jpeg', 0.7); paint(root, it);
      } catch (e) { /* sin miniatura */ }
      fin();
    };
    v.src = url;
  } catch (e) { /* sin miniatura */ }
}

// Ajusta la foto al tamano elegido (conserva la orientacion) y crea una miniatura
function prepImage(file, lado, q) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      try {
        let w = img.naturalWidth, h = img.naturalHeight;
        const r = Math.min(1, lado / Math.max(w, h));
        w = Math.round(w * r); h = Math.round(h * r);
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        const x = cv.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, w, h);
        const t = document.createElement('canvas'), tr = 120 / Math.max(w, h);
        t.width = Math.max(1, Math.round(w * tr)); t.height = Math.max(1, Math.round(h * tr));
        t.getContext('2d').drawImage(cv, 0, 0, t.width, t.height);
        const thumb = t.toDataURL('image/jpeg', 0.7);
        URL.revokeObjectURL(url);
        cv.toBlob((b) => { cv.width = cv.height = 0; resolve(b ? { blob: b, w, h, thumb } : null); }, 'image/jpeg', q);
      } catch (e) { URL.revokeObjectURL(url); resolve(null); }
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
    img.src = url;
  });
}

// Evita que la pantalla se apague mientras se sube
async function keepAwake(on) {
  try {
    if (on && !Q.wake && navigator.wakeLock && document.visibilityState === 'visible') { Q.wake = await navigator.wakeLock.request('screen'); Q.wake.addEventListener('release', () => { Q.wake = null; }); }
    else if (!on && Q.wake) { const w = Q.wake; Q.wake = null; await w.release(); }
  } catch (e) { Q.wake = null; }
}

// ---------- Album ----------
export async function album(view, id, k) {
  const r = await loadEvent(view, id, k);
  if (!r) return;
  const { ev } = r;
  const L = links(id, k);
  if (ev.mostrarGaleria === false) {
    msgBox(view, 'El álbum se comparte pronto', 'Los anfitriones compartirán las fotos al terminar el evento.', ev.activo !== false ? '<a class="btn btn-jewel" href="' + esc(L.subir) + '">' + ic('upload') + 'Subir mis fotos</a>' : '');
    return;
  }
  const root = shell(view, 'ev-album', heroHtml(ev, 'Fotos de los invitados') +
    '<main class="wrap ev-main"><div class="al-bar"><p class="al-count muted"></p>' +
    (ev.activo !== false ? '<a class="btn btn-jewel btn-sm" href="' + esc(L.subir) + '">' + ic('upload') + 'Subir mis fotos</a>' : '') + '</div>' +
    '<div class="al-grid"></div></main>' + pie(r));
  paintHero(root, ev);
  const grid = $('.al-grid', root);
  let files = [], rato = 0, vistos = 0;
  const seen = new Set();
  const visto = () => { if (++vistos >= 2) setTimeout(() => avisoInformes(root, r), 700); };
  const fotos = rejilla(grid, r.s.driveApiKey, { bajar: true, alCerrar: visto });
  function count() { const v = files.filter(isVideo).length; $('.al-count', root).textContent = files.length ? plural(files.length - v, 'foto', 'fotos') + (v ? ' y ' + plural(v, 'video', 'videos') : '') : ''; }
  async function load(first) {
    let d;
    try { d = await r.api.get({ action: 'list', event: id, k }); } catch (e) { if (first) grid.innerHTML = '<p class="muted">No pudimos cargar el álbum. Revisa tu conexión.</p>'; return; }
    const list = (d && d.ok && d.files) || [];
    if (first) {
      files = list; list.forEach((f) => seen.add(f.id));
      if (files.length) fotos.pon(files); else grid.innerHTML = '<p class="al-empty muted">Todavía no hay fotos. ¡Sé el primero en compartir!</p>';
    } else {
      const nu = list.filter((f) => !seen.has(f.id));
      if (!nu.length) return;
      nu.forEach((f) => seen.add(f.id));
      const empty = $('.al-empty', grid); if (empty) empty.remove();
      files = nu.concat(files);
      fotos.agrega(nu);
    }
    count();
  }
  await load(true);
  setInterval(() => { if (document.visibilityState === 'visible') load(false); }, 30000);
  setInterval(() => { if (files.length && document.visibilityState === 'visible' && ++rato >= 8) avisoInformes(root, r); }, 5000);
}
// Fotos y videos completos, en renglones parejos; al tocar uno se abre aqui mismo. La usan el album y el area del cliente
function rejilla(grid, clave, op) {
  op = op || {};
  const acomoda = renglones(grid), fin = document.createElement('div');
  fin.className = 'al-more'; grid.after(fin);
  let files = [], shown = 0;
  // En WebP pesan menos; si el telefono no lo entiende se pide la normal
  const mini = (f) => photoUrl(f.id, innerWidth < 700 ? 600 : f.w > f.h ? 900 : 640) + '-rw';
  const cell = (f) => '<button type="button" class="al-it' + (isVideo(f) ? ' vid' : '') + '" data-id="' + esc(f.id) + '" data-r="' + forma(f) + '" aria-label="' + (isVideo(f) ? 'Ver video' : 'Ver foto') + (f.author ? ' de ' + esc(f.author) : '') + '">' +
    '<img loading="lazy" decoding="async" alt="" src="' + esc(mini(f)) + '" onerror="/-rw$/.test(this.src)?this.src=this.src.slice(0,-3):this.remove()">' + (isVideo(f) ? '<span class="al-play">' + ic('play') + '</span>' : '') +
    (f.author ? '<span class="al-by">' + esc(f.author) + '</span>' : '') + '</button>';
  function more() {
    const next = files.slice(shown, shown + 60);
    grid.insertAdjacentHTML('beforeend', next.map(cell).join(''));
    shown += next.length; acomoda();
    if (shown < files.length) onVisible(fin, more, '600px');
  }
  grid.onclick = (e) => {
    const b = e.target.closest('.al-it'); if (!b) return;
    const f = files.find((x) => x.id === b.dataset.id); if (!f) return;
    if (isVideo(f)) { verVideo(clave, f, $('img', b), op.alCerrar); return; }
    const pics = files.filter((x) => !isVideo(x));
    lightbox(pics.map((p) => ({ src: photoUrl(p.id, 2000), caption: p.author ? 'Foto de ' + p.author : '' })), pics.indexOf(f), {
      label: 'Fotos de invitados', onClose: op.alCerrar,
      actions: op.bajar ? [{ icon: 'download', label: 'Descargar', onClick: (i) => saveOriginal(pics[i].id) }] : []
    });
  };
  return {
    pon(l) { files = l; shown = 0; grid.innerHTML = ''; more(); },
    agrega(nu) { files = nu.concat(files); shown += nu.length; grid.insertAdjacentHTML('afterbegin', nu.map(cell).join('')); acomoda(); }
  };
}
// Los videos solo se ven dentro de la pagina: sin enlaces a Drive ni descarga (asi lo pidio el estudio).
// Con la clave de Drive de los ajustes se reproducen directo, con su forma y su luz reales. Si no hay clave, si el telefono no
// entiende el formato o si la senal es lenta, se usa aqui mismo la copia ligera de Google, con la salida a Drive cerrada
function verVideo(clave, f, img, alCerrar) {
  const id = encodeURIComponent(f.id);
  let v = null;
  clave = String(clave || '').trim();
  const m = openModal({ label: 'Video', className: 'al-vid', html: '<p class="al-de">' + (f.author ? 'Video de ' + esc(f.author) : 'Video') + '</p>' +
    '<div class="al-frame"><button type="button" class="al-lento" hidden>¿Va lento? Ver versión ligera</button></div>',
    onClose: () => { apaga(); if (alCerrar) alCerrar(); } });
  function apaga() { if (v) { v.onerror = v.onloadedmetadata = null; v.pause(); v.removeAttribute('src'); v.load(); v = null; } }
  const caja = $('.al-frame', m.el), forma = (w, h) => m.el.style.setProperty('--r', (w / h).toFixed(4));
  if (f.w && f.h) forma(f.w, f.h); else if (img && img.naturalWidth > 1) forma(img.naturalWidth, img.naturalHeight);
  const ligera = () => {
    apaga();
    caja.innerHTML = '<iframe src="https://drive.google.com/file/d/' + id + '/preview" sandbox="allow-scripts allow-same-origin" allow="autoplay; fullscreen" allowfullscreen title="Video"></iframe>' +
      '<span class="al-tapa" aria-hidden="true"></span>';
  };
  if (!clave) { ligera(); return; }
  v = document.createElement('video');
  v.controls = v.playsInline = true; v.preload = 'auto'; v.poster = photoUrl(f.id, 1200);
  v.setAttribute('controlslist', 'nodownload'); v.oncontextmenu = () => false;
  v.onerror = ligera;
  v.onloadedmetadata = () => { if (v.videoWidth) forma(v.videoWidth, v.videoHeight); else ligera(); };
  v.src = 'https://www.googleapis.com/drive/v3/files/' + id + '?alt=media&key=' + encodeURIComponent(clave);
  caja.appendChild(v);
  const p = v.play(); if (p && p.catch) p.catch(() => {});
  const lento = $('.al-lento', caja); let espera = 0; lento.onclick = ligera;
  const reloj = setInterval(() => { if (!v) clearInterval(reloj); else if (!v.paused && v.readyState < 3 && ++espera === 5) lento.hidden = false; }, 1000);
}
async function saveOriginal(id) {
  toast('Descargando…');
  try {
    const r = await fetch(photoUrl(id, 0)); if (!r.ok) throw new Error();
    const b = await r.blob();
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'foto-' + id.slice(0, 8) + '.jpg';
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  } catch (e) { window.open(photoUrl(id, 0), '_blank', 'noopener'); }
}

// ---------- Proyector (pantalla en vivo) ----------
export async function projector(view, id, k) {
  const r = await loadEvent(view, id, k);
  if (!r) return;
  const { ev } = r;
  const L = links(id, k);
  document.documentElement.classList.add('pj-mode');
  const root = shell(view, 'pj', '<div class="pj-stage"><div class="pj-slide"></div><div class="pj-slide"></div></div>' +
    '<div class="pj-col"><p class="pj-new" aria-live="polite"></p><aside class="pj-side glass"><div class="pj-qr"></div><p class="pj-t">Escanea y comparte tus fotos</p><h1>' + esc(ev.titulo || '') + '</h1><p class="pj-count"></p></aside></div>' +
    '<div class="pj-empty"><div class="pj-qr big"></div><h1>' + esc(ev.titulo || 'Comparte tus fotos') + '</h1><p>Escanea el código con la cámara de tu teléfono y sube las fotos que tomes.</p></div>' +
    '<div class="pj-ctl"><button type="button" class="icon-btn" data-fs aria-label="Pantalla completa">' + ic('expand') + '</button><button type="button" class="icon-btn" data-pause aria-label="Pausar">' + ic('pause') + '</button></div>');
  try {
    const qr = await MN.loadQr();
    $$('.pj-qr', root).forEach((n) => { n.innerHTML = qr(L.subir, { margin: 2, label: 'Código QR para subir fotos' }); });
  } catch (e) { $$('.pj-qr', root).forEach((n) => { n.innerHTML = '<p class="small">' + esc(L.subir) + '</p>'; }); }
  const slides = $$('.pj-slide', root);
  let files = [], order = [], pos = -1, front = 0, paused = false, timer = null;
  const seen = new Set(), fresh = [];
  async function refresh() {
    let d; try { d = await r.api.get({ action: 'list', event: id, k }); } catch (e) { return; }
    const list = ((d && d.ok && d.files) || []).filter((f) => !isVideo(f));
    const first = !files.length && !seen.size;
    list.forEach((f) => { if (!seen.has(f.id)) { seen.add(f.id); if (!first) fresh.push(f); } });
    files = list;
    order = files.map((f) => f.id);
    $('.pj-count', root).textContent = files.length ? plural(files.length, 'foto compartida', 'fotos compartidas') : '';
    root.classList.toggle('has', files.length > 0);
    if (files.length && pos < 0) next();
  }
  function show(f, isNew) {
    const url = photoUrl(f.id, 1920);
    const pre = new Image();
    // Si una foto no carga se queda la anterior hasta la siguiente vuelta
    pre.onload = () => {
      const s = slides[front = 1 - front];
      s.style.setProperty('--r', (pre.naturalWidth / pre.naturalHeight).toFixed(4));
      s.innerHTML = '<div class="pj-blur"></div><img alt="" src="' + esc(url) + '">';
      setBg(s.firstElementChild, photoUrl(f.id, 200));
      s.classList.add('on'); slides[1 - front].classList.remove('on');
      const n = $('.pj-new', root);
      n.textContent = isNew ? 'Nueva foto' + (f.author ? ' de ' + f.author : '') : (f.author ? 'Foto de ' + f.author : '');
      n.classList.toggle('show', !!n.textContent);
      n.classList.toggle('is-new', !!isNew);
    };
    pre.src = url;
  }
  function next(step) {
    clearTimeout(timer);
    if (!files.length) return;
    let f, isNew = false;
    if (fresh.length && !step) { f = fresh.shift(); isNew = true; }
    else { pos = (pos + (step || 1) + order.length) % order.length; f = files.find((x) => x.id === order[pos]); }
    if (f) show(f, isNew);
    if (!paused) timer = setTimeout(next, isNew ? 9000 : 7000);
  }
  $('[data-fs]', root).onclick = () => { const d = document.documentElement; if (document.fullscreenElement) document.exitFullscreen(); else if (d.requestFullscreen) d.requestFullscreen().catch(() => {}); };
  const pb = $('[data-pause]', root);
  pb.onclick = () => { paused = !paused; pb.innerHTML = ic(paused ? 'play' : 'pause'); pb.setAttribute('aria-label', paused ? 'Continuar' : 'Pausar'); if (!paused) next(); else clearTimeout(timer); };
  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') next(1); else if (e.key === 'ArrowLeft') next(-1);
    else if (e.key === ' ') { e.preventDefault(); pb.click(); } else if (e.key === 'f' || e.key === 'F') $('[data-fs]', root).click();
  });
  let idle = null;
  const wake = () => { root.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => root.classList.add('idle'), 3000); };
  document.addEventListener('pointermove', wake); wake();
  keepAwake(true);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') keepAwake(true); });
  await refresh();
  setInterval(refresh, 12000);
}

MN.mods.eventos = { upload, album, projector, links, rejilla, verVideo };
