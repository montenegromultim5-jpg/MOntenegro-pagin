// Musica de fondo de la invitacion: pausa, volumen y aviso.
import { E } from './estado.js';
const MN = window.MN;
const { $, store } = MN.util;
const { driveId } = MN.media;
const ic = MN.ic;
export const suena = () => !!audio && !audio.paused;

// Boton para pausar y, donde el navegador lo permite, volumen. En iPhone el volumen solo se cambia
// con los botones del telefono (Safari no deja cambiarlo desde la pagina), asi que ahi solo hay pausa.
const VOL_KEY = 'mn_vol', HINT_KEY = 'mn_mhint';
let audio = null, volOk = null, fadeRaf = 0, resumeOnShow = false, musicBound = false;
function canVol() {
  if (volOk === null) { try { const a = new Audio(); a.volume = 0.5; volOk = Math.abs(a.volume - 0.5) < 0.01; } catch (e) { volOk = false; } }
  return volOk;
}
function savedVol() { const v = Number(store.get(VOL_KEY, 50)); return isFinite(v) ? Math.max(0, Math.min(100, v)) / 100 : 0.5; }
function musicSrc(u) {
  const id = /drive\.google\.com/.test(u) ? driveId(u) : null;
  return id ? 'https://drive.google.com/uc?export=download&id=' + id : u;
}
export function musicDock() {
  if (!E.I.musica) return '';
  const v = savedVol();
  return '<div class="mdock" role="group" aria-label="Música">' +
    (canVol() ? '<span class="mvol" hidden><input type="range" min="0" max="100" step="5" value="' + Math.round(v * 100) + '" aria-label="Volumen de la música"></span>' +
      '<button type="button" class="mvol-b" aria-label="Volumen" aria-expanded="false">' + ic(v ? 'volume' : 'volumeOff') + '</button>' : '') +
    '<button type="button" class="music" aria-label="Reproducir música">' + ic('music') + '</button></div>';
}
export function startMusic(fromOpen, fadeMs) {
  if (!E.I || !E.I.musica) return;
  if (!audio) { audio = new Audio(musicSrc(E.I.musica)); audio.loop = true; audio.preload = 'auto'; }
  if (!fromOpen && !audio.paused) { cancelAnimationFrame(fadeRaf); audio.pause(); resumeOnShow = false; musicState(false); return; }
  // Entra suave hasta el volumen elegido
  if (canVol()) { cancelAnimationFrame(fadeRaf); audio.volume = 0; }
  audio.play().then(() => { musicState(true); fadeTo(savedVol(), fadeMs || (fromOpen ? 2500 : 700)); hint(); }).catch(() => musicState(false));
}
function fadeTo(v, ms) {
  if (!canVol() || !audio) return;
  cancelAnimationFrame(fadeRaf);
  const a0 = audio.volume, t0 = performance.now();
  const step = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / ms)); audio.volume = a0 + (v - a0) * k; if (k < 1) fadeRaf = requestAnimationFrame(step); };
  fadeRaf = requestAnimationFrame(step);
}
function setVol(v) {
  store.set(VOL_KEY, Math.round(v * 100));
  cancelAnimationFrame(fadeRaf);
  if (audio) audio.volume = v;
  const b = document.querySelector('.mvol-b'); if (b) b.innerHTML = ic(v ? 'volume' : 'volumeOff');
}
function volPanel(on) {
  const box = document.querySelector('.mvol'), b = document.querySelector('.mvol-b');
  if (!box || !b || box.hidden === !on) return;
  box.hidden = !on; b.setAttribute('aria-expanded', on); box.parentNode.classList.toggle('open', on);
}
export function wireMusic(view) {
  const mb = $('.music', view); if (mb) mb.onclick = () => startMusic(false);
  const vb = $('.mvol-b', view), r = $('.mvol input', view);
  if (vb && r) { vb.onclick = () => { volPanel(r.parentNode.hidden); if (!r.parentNode.hidden) r.focus(); }; r.oninput = () => setVol(+r.value / 100); }
  if (musicBound) return;
  musicBound = true;
  document.addEventListener('click', (e) => { if (!e.target.closest || !e.target.closest('.mdock')) volPanel(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') volPanel(false); });
  // Se pausa al salir de la pagina (por ejemplo al cambiar a WhatsApp) y sigue al regresar
  document.addEventListener('visibilitychange', () => {
    if (!audio) return;
    if (document.hidden) { if (!audio.paused) { cancelAnimationFrame(fadeRaf); audio.pause(); resumeOnShow = true; musicState(false); } }
    else if (resumeOnShow) { resumeOnShow = false; startMusic(true, 900); }
  });
}
export function musicState(on) {
  const b = document.querySelector('.music'); if (!b) return;
  b.classList.toggle('on', on); b.setAttribute('aria-label', on ? 'Pausar música' : 'Reproducir música');
  b.innerHTML = ic(on ? 'pause' : 'music');
}
// Aviso de una sola vez junto al boton. Sale cuando la persona empieza a bajar, para no tapar la portada.
let esperaHint = false;
function hint() {
  if (esperaHint || store.get(HINT_KEY, 0)) return;
  esperaHint = true;
  const f = () => { if (window.scrollY < 160) return; window.removeEventListener('scroll', f); esperaHint = false; muestraHint(); };
  window.addEventListener('scroll', f, { passive: true });
}
function muestraHint() {
  const d = document.querySelector('.mdock');
  if (!d || store.get(HINT_KEY, 0) || !suena()) return;
  store.set(HINT_KEY, 1);
  const t = document.createElement('p'); t.className = 'mhint'; t.setAttribute('role', 'status');
  t.textContent = canVol() ? 'Aquí puedes pausar la música o bajarle el volumen.' : 'Toca aquí para pausar la música.';
  d.appendChild(t);
  setTimeout(() => t.classList.add('in'), 60);
  setTimeout(() => { t.classList.remove('in'); setTimeout(() => t.remove(), 600); }, 6500);
}
