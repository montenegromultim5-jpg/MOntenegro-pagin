// Invitacion digital interactiva: apertura, musica, cuenta regresiva, lugares, itinerario, vestimenta,
// carrusel de fotos, regalos, fotos de invitados (QR) y confirmacion de asistencia.
// Cada diseno nuevo tiene su modulo en disenos/ y sus estilos en css/disenos/ (dis/<diseno>.css, se baja solo el que se usa).
// Los clasicos estan en clasica.js. ?inv=muestras abre la pagina con las invitaciones de muestra (&t=boda: solo de ese evento).
import { E } from './estado.js';
import { disenoDe, colorDe, MAX_FOTOS } from './catalogo.js';
import { MODULOS } from './disenos/index.js';
import { CLASICOS, sobreClasico, cuerpoClasico, portadaClasica } from './clasica.js';
import { secciones } from './secciones.js';
import { carruselHtml, montarCarrusel } from './carrusel.js';
import { selloDe, fechaDeInv, fechaPartes, ajusta, nombresHtml } from './partes.js';
import { icsFile, tick } from './comun.js';
import { wireRsvp } from './rsvp.js';
import { musicDock, startMusic, wireMusic, musicState, suena } from './musica.js';
import { muestra, muestraDe, GALERIA_ID } from './muestra.js';
import { galeria, demoBar, demoPie, wireDemo } from './galeria.js';
const MN = window.MN;
const { $, $$, esc, toast, copyText, shareLink, pageUrl, reducedMotion, debounce, loadCss } = MN.util;
const { imgUrl } = MN.media;
const { lightbox } = MN.ui;
const { getDoc } = MN.fs;
const ic = MN.ic;
let vista = null;

// Una ilustracion o la foto de portada que no bajo a la primera se pide otra vez (el carrusel cuida las suyas)
function insiste(view) {
  if (view._insiste) return; view._insiste = true;
  view.addEventListener('error', (e) => {
    const im = e.target; if (!im || im.tagName !== 'IMG' || im.closest('.cz')) return;
    const n = +(im.dataset.fallas || 0), u = im.getAttribute('src'); if (n > 1 || !u) return;
    im.dataset.fallas = n + 1; setTimeout(() => { if (im.isConnected) im.src = u; }, n ? 2600 : 800);
  }, true);
}

export async function open(view, id, gid) {
  insiste(view);
  E.ID = String(id || '').trim(); E.GID = String(gid || '').trim();
  document.documentElement.classList.add('inv-mode');
  view.innerHTML = '<div class="inv-loading"><span class="lb-spin"></span></div>';
  // Muestras incluidas: no se buscan en la nube (solo las fotos que el estudio quiera ensenar en ellas)
  E.DEMO = muestraDe(E.ID); E.demoDone = null;
  document.documentElement.classList.toggle('inv-demo', !!E.DEMO);
  if (E.ID === GALERIA_ID) { galeria(view, theme, param('t')); return; }
  if (E.DEMO) {
    const [m] = await Promise.all([muestra(E.ID, E.GID, param('p')), estilos(E.DEMO.diseno).catch(() => 0)]);
    E.I = m.inv; E.G = m.guest;
  } else {
    try {
      const [inv, guest] = await Promise.all([getDoc('invitaciones/' + E.ID), E.GID ? getDoc('invitados/' + E.GID).catch(() => null) : Promise.resolve(null)]);
      if (!inv || inv.publicada === false && !param('vista')) { view.innerHTML = msg('Invitación no disponible', 'Revisa el enlace que te enviaron o pregunta a los anfitriones.'); return; }
      E.I = inv; E.G = guest && guest.inv === E.ID ? guest : null;
    } catch (e) { view.innerHTML = SIN_RED; return; }
  }
  // Los estilos del diseno y sus dibujos principales llegan antes de ensenarla (sin esperar de mas si la senal es mala)
  const cat = disenoDe(E.I.plantilla);
  if (cat) {
    try { await estilos(cat.id); } catch (e) { view.innerHTML = SIN_RED; return; }
    const M = MODULOS[cat.id];
    if (M.pre) await Promise.race([Promise.all(M.pre(colorDe(cat, E.I.color)[0], E.I).map(lista)), new Promise((ok) => setTimeout(ok, 4500))]);
  }
  render(view);
}
const estilos = (id) => loadCss('dis/' + id + '.css?v=' + MN.V);
const lista = (f) => new Promise((ok) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().then(ok, ok) : ok()); i.onerror = ok; i.src = 'arte/' + f + '.webp'; });
function param(k) { return new URLSearchParams(location.search).get(k); }
function msg(t, p) { return '<div class="inv-msg"><h1>' + esc(t) + '</h1><p>' + esc(p) + '</p></div>'; }
const SIN_RED = msg('Sin conexión', 'No pudimos abrir la invitación. Revisa tu internet e inténtalo de nuevo.');
function theme(p, color, papel) {
  const h = document.documentElement;
  h.setAttribute('data-inv', p);
  if (color) h.setAttribute('data-color', color); else h.removeAttribute('data-color');
  const meta = document.querySelector('meta[name="theme-color"]'); if (meta && papel) meta.setAttribute('content', papel);
}

function render(view, skipEnv) {
  const I = E.I, G = E.G, cat = disenoDe(I.plantilla), D = E.D = cat ? MODULOS[I.plantilla] : null;
  const fotos = (Array.isArray(I.fotos) ? I.fotos : []).filter(Boolean).slice(0, MAX_FOTOS);
  document.title = (I.nombres || 'Invitación') + ' | Invitación';
  const conSobre = I.sobre !== false && !skipEnv && !param('vista');
  let h;
  if (D) {
    const c = colorDe(cat, I.color); E.color = c[0]; theme(D.id, c[0], c[2]);
    const X = { I, G, D, color: c[0], sello: selloDe(I), fotos, portada: I.sinPortada ? '' : (I.portada || fotos.find((f) => !/^arte\//.test(f)) || ''), carrusel: I.carrusel || cat.carrusel };
    h = '<div class="inv dn d-' + D.id + '" data-plantilla="' + D.id + '">' + (conSobre ? '<div class="env env-n env-' + D.id + '" role="dialog" aria-label="Abrir invitación">' + D.apertura(X) + '</div>' : '') +
      '<header class="ph ' + (X.portada ? 'con-foto' : 'sin-foto') + '">' + D.portada(X) + '<span class="ph-baja rv" aria-hidden="true">' + ic('down') + '</span></header><main class="dn-main">' + secciones(X) + '</main>' + pie(X);
    vista = { view, X };
  } else {
    const p = CLASICOS[I.plantilla] ? I.plantilla : 'champana'; E.color = ''; theme(p, '', CLASICOS[p]); vista = null;
    h = '<div class="inv cl" data-plantilla="' + p + '">' + (conSobre ? sobreClasico() : '') + cuerpoClasico(I.carrusel && I.carrusel !== 'cuadricula' && fotos.length > 1 ? carruselHtml(fotos, I.carrusel) : '') + pieClasico();
  }
  view.innerHTML = h + (E.DEMO ? demoBar() : '') + musicDock() + '</div>';
  if (!D) portadaClasica(view, fotos);
  wire(view, fotos);
  if (D) {
    ajusta(view); atento();
    const F = document.fonts; if (F && F.load) Promise.all((D.fuentes || []).map((f) => F.load('1em "' + f + '"').catch(() => 0))).then(() => { ajusta(view); if (D.medir && vista && vista.X.D === D && view.isConnected) D.medir(view, vista.X); });
    if (D.listo) D.listo(view, vista.X);
  }
  if (suena()) musicState(true);
}
let atenta = false;
function atento() { if (atenta) return; atenta = true; window.addEventListener('resize', debounce(() => { if (vista) { ajusta(vista.view); if (vista.X.D.medir) vista.X.D.medir(vista.view, vista.X); } }, 150)); }

const compartir = () => (!E.G ? '<button type="button" class="ibtn ghost" data-share>' + ic('share') + 'Compartir invitación</button>' : '');
const firma = '<p class="firma">Invitación digital por <a href="./?sitio=1">Foto y Video Montenegro</a></p>';
function pieClasico() { return '<footer class="inv-foot">' + compartir() + (E.DEMO ? demoPie() : '') + firma.replace(' class="firma"', '') + '</footer>'; }
function pie(X) {
  const f = fechaPartes(X.I);
  return '<footer class="inv-foot dn-pie">' + (X.D.pie ? X.D.pie(X) : '') + '<p class="pie-n rv" data-fit>' + nombresHtml(X.I.nombres, 18) + '</p>' + (f ? '<p class="pie-f rv">' + f.num + '</p>' : '') +
    (X.fotos.some((u) => !/^arte\//.test(u)) ? '<p class="inv-credit rv">Fotografía: Foto y Video Montenegro</p>' : '') + compartir() + (E.DEMO ? demoPie() : '') + firma + '</footer>';
}

// ---------- Interaccion ----------
function wire(view, fotos) {
  const env = $('.env', view), D = E.D, I = E.I;
  if (env) {
    document.documentElement.classList.add('no-scroll');
    const t = D ? D.t : [1500, 2300];
    const openEnv = () => {
      if (env.classList.contains('opening')) return;
      env.classList.add('opening');
      startMusic(true);
      const rm = reducedMotion();
      if (D && D.alAbrir && !rm) D.alAbrir(env, view);
      setTimeout(() => { env.classList.add('gone'); document.documentElement.classList.remove('no-scroll'); revealHero(view); }, rm ? 50 : t[0]);
      setTimeout(() => env.remove(), rm ? 400 : t[1]);
    };
    $('.env-box', env).onclick = openEnv;
    if (D) env.onclick = openEnv;
    env.addEventListener('keydown', () => env.classList.add('tecl'));
    $('.env-box', env).focus({ preventScroll: true });
  } else revealHero(view);
  // Aparicion al bajar
  if ('IntersectionObserver' in window && !reducedMotion()) {
    view.querySelector('.inv').classList.add('rv-on');
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
    $$(D ? '.dn-main .rv, .dn-pie, .dn-pie .rv' : '.inv-main .rv, .inv-foot', view).forEach((n) => io.observe(n));
  }
  // Cuenta regresiva
  const d = fechaDeInv(I);
  if (d) { tick(view, d); clearInterval(E.timer); E.timer = setInterval(() => tick(view, d), 1000); }
  const ics = $('[data-ics]', view); if (ics) ics.onclick = () => icsFile(d);
  $$('[data-copy]', view).forEach((b) => { b.onclick = async () => { toast((await copyText(b.dataset.copy)) ? 'Copiado' : 'No se pudo copiar'); }; });
  $$('.inv-gal [data-ph]', view).forEach((b) => { b.onclick = () => lightbox(fotos.map((f) => ({ src: imgUrl(f, 2000) })), +b.dataset.ph, { label: 'Fotos' }); });
  $$('[data-cz]', view).forEach((c) => montarCarrusel(c, fotos));
  const share = $('[data-share]', view); if (share) share.onclick = () => shareLink({ title: I.nombres || 'Invitación', text: (I.titulo ? I.titulo + ' ' : '') + (I.nombres || ''), url: pageUrl('inv=' + encodeURIComponent(E.ID)) });
  const up = $('[data-upload]', view);
  if (up && E.DEMO) up.onclick = (e) => { e.preventDefault(); toast('En tu invitación, este botón abre el álbum para que tus invitados suban sus fotos y videos del evento.', 5200); };
  else if (up) getDoc('eventos/' + I.eventoFotos).then((ev) => { if (ev && ev.clave) up.href = '?subir=' + encodeURIComponent(I.eventoFotos) + '&k=' + encodeURIComponent(ev.clave); else up.closest('.isec').hidden = true; }).catch(() => {});
  wireMusic(view);
  wireRsvp(view);
  if (E.DEMO) wireDemo(view, (color) => { E.I.color = color; const y = window.scrollY; render(view, true); window.scrollTo(0, y); });
}
function revealHero(view) {
  const inv = $('.inv', view); if (inv) inv.classList.add('abierta');
  $$('.inv-hero .rv, .ph .rv', view).forEach((n, i) => setTimeout(() => n.classList.add('in'), 150 * i));
}

MN.mods.invite = { open };
