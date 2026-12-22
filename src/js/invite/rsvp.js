// Confirmacion de asistencia (RSVP).
import { E, tit } from './estado.js';
const MN = window.MN;
const { $, $$, esc, toast, fmtDate, parseDate, waLink, store, reducedMotion } = MN.util;
const { addDoc } = MN.fs;
const ic = MN.ic;

function rsvpKey() { return 'mn_rsvp_' + E.ID + '_' + (E.GID || 'pub'); }
export function rsvpHtml() {
  const { I, G, DEMO } = E, r = I.rsvp || {};
  const lim = r.limite ? parseDate(r.limite) : null;
  const closed = lim && Date.now() > lim.getTime() + 86400000;
  const done = DEMO ? E.demoDone : store.get(rsvpKey(), null);
  let h = tit('Confirma tu asistencia');
  if (lim) h += '<p class="rv">' + (closed ? 'La confirmación cerró el ' : 'Por favor confírmanos antes del ') + esc(fmtDate(lim)) + '.</p>';
  if (closed) return h;
  if (done) return h + '<div class="rsvp-done rv">' + ic('check') + '<p>' + (done.asistira ? '¡Gracias por confirmar! Te esperamos.' : 'Gracias por avisarnos. Te vamos a extrañar.') + '</p><button type="button" class="ibtn ghost sm" data-redo>Cambiar mi respuesta</button></div>';
  const max = G && G.pases ? Math.max(1, +G.pases) : (r.maxPersonas || 6);
  h += '<form class="rsvp-form rv" novalidate>' +
    '<label class="ilbl" for="rsName">Nombre</label><input class="ifield" id="rsName" name="nombre" required autocomplete="name" value="' + esc(G ? G.nombre : '') + '"' + (G ? ' readonly' : '') + '>' +
    '<div class="rs-yn" role="radiogroup" aria-label="¿Asistirás?"><label><input type="radio" name="asistira" value="si" checked><span>' + ic('check') + 'Sí asistiré</span></label><label><input type="radio" name="asistira" value="no"><span>' + ic('x') + 'No podré ir</span></label></div>' +
    '<div class="rs-n"><label class="ilbl" for="rsN">¿Cuántas personas?</label><select class="ifield" id="rsN" name="personas">' + Array.from({ length: max }, (_, i) => '<option' + (i + 1 === (G ? max : 1) ? ' selected' : '') + '>' + (i + 1) + '</option>').join('') + '</select></div>' +
    '<label class="ilbl" for="rsMsg">Mensaje para los anfitriones (opcional)</label><textarea class="ifield" id="rsMsg" name="mensaje" rows="3" maxlength="500"></textarea>' +
    '<button type="submit" class="ibtn solid">' + ic('mail') + 'Enviar confirmación</button></form>';
  return h;
}
async function sendRsvp(form, view) {
  const { I, DEMO } = E;
  const f = new FormData(form);
  const nombre = String(f.get('nombre') || '').trim().slice(0, 80);
  if (!nombre) { toast('Escribe tu nombre.'); form.nombre.focus(); return; }
  const asistira = f.get('asistira') === 'si';
  const data = { inv: E.ID, invitado: E.GID || '', nombre, asistira, personas: asistira ? Math.min(20, +f.get('personas') || 1) : 0, mensaje: String(f.get('mensaje') || '').trim().slice(0, 500), creado: Date.now() };
  const btn = form.querySelector('button[type="submit"]'); btn.disabled = true; btn.textContent = 'Enviando…';
  try {
    if (DEMO) await new Promise((ok) => setTimeout(ok, 500)); else await addDoc('rsvp', data);
    // En la muestra la respuesta no se guarda: al volver a entrar se puede probar otra vez
    if (DEMO) E.demoDone = { asistira }; else store.set(rsvpKey(), { asistira, at: Date.now() });
    const box = form.closest('[data-rs]');
    box.innerHTML = rsvpHtml();
    $$('.rv', box).forEach((n) => n.classList.add('in'));
    wireRsvp(view);
    if (asistira && !reducedMotion()) confetti();
    if (DEMO) box.insertAdjacentHTML('beforeend', '<p class="rv in demo-note">Así de fácil confirman tus invitados. En tu invitación, cada respuesta te llega al momento con nombre, personas y mensaje.</p>');
    const wa = I.rsvp && I.rsvp.whatsapp;
    if (wa) {
      const t = (asistira ? 'Confirmo mi asistencia' : 'Lamento no poder asistir') + ' a ' + (I.titulo ? I.titulo.replace(/[!\u00a1]/g, '') + ' de ' : '') + (I.nombres || '') + '. ' + nombre + (asistira ? ' (' + data.personas + (data.personas === 1 ? ' persona' : ' personas') + ')' : '') + (data.mensaje ? '\n' + data.mensaje : '');
      box.insertAdjacentHTML('beforeend', '<p class="rv in"><a class="ibtn ghost" target="_blank" rel="noopener" href="' + esc(waLink(wa, t)) + '">' + ic('whatsapp') + 'Avisar también por WhatsApp</a></p>');
    }
  } catch (e) {
    btn.disabled = false; btn.innerHTML = ic('mail') + 'Enviar confirmación';
    toast('No se pudo enviar. Revisa tu internet e inténtalo de nuevo.', 4500);
  }
}
export function wireRsvp(view) {
  const form = $('.rsvp-form', view);
  if (form) {
    form.onsubmit = (e) => { e.preventDefault(); sendRsvp(form, view); };
    $$('input[name="asistira"]', form).forEach((r) => { r.onchange = () => { $('.rs-n', form).hidden = form.asistira.value === 'no'; }; });
  }
  const redo = $('[data-redo]', view);
  if (redo) redo.onclick = () => { if (E.DEMO) E.demoDone = null; else store.del(rsvpKey()); const box = redo.closest('[data-rs]'); box.innerHTML = rsvpHtml(); $$('.rv', box).forEach((n) => n.classList.add('in')); wireRsvp(view); };
}

// Confeti ligero al confirmar
export function confetti() {
  const c = document.createElement('canvas'); c.className = 'confetti'; c.setAttribute('aria-hidden', 'true');
  document.body.appendChild(c);
  const x = c.getContext('2d'); const W = c.width = innerWidth, H = c.height = innerHeight;
  const cols = ['#d8b77e', '#f1d9a8', '#ffffff', '#e8a0a8', '#9fb89a'];
  const ps = Array.from({ length: 120 }, () => ({ x: W / 2 + (Math.random() - .5) * 120, y: H * .55, vx: (Math.random() - .5) * 11, vy: -Math.random() * 13 - 5, r: Math.random() * 6 + 3, c: cols[(Math.random() * cols.length) | 0], a: Math.random() * 6, va: (Math.random() - .5) * .3 }));
  let t = 0;
  (function f() {
    t++; x.clearRect(0, 0, W, H);
    ps.forEach((p) => { p.vy += .32; p.x += p.vx; p.y += p.vy; p.a += p.va; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); x.restore(); });
    if (t < 160) requestAnimationFrame(f); else c.remove();
  })();
}
