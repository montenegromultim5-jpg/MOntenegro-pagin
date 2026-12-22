// Enlaces de mapa y calendario, y cuenta regresiva.
import { E } from './estado.js';
import { safeUrl, dos } from './partes.js';
const MN = window.MN;
const { $, pageUrl } = MN.util;

export function mapLink(l) {
  if (safeUrl(l.mapa)) return l.mapa.trim();
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent((l.nombre || '') + ' ' + (l.direccion || ''));
}
const stamp = (d) => d.getFullYear() + dos(d.getMonth() + 1) + dos(d.getDate()) + 'T' + dos(d.getHours()) + dos(d.getMinutes()) + '00';
const endOf = (d) => new Date(d.getTime() + 6 * 3600000);
function placeText() { const l = (E.I.lugares || []).find((x) => x && (x.nombre || x.direccion)); return l ? [l.nombre, l.direccion].filter(Boolean).join(', ') : ''; }
export function gcalLink(d) {
  const I = E.I;
  return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent((I.titulo ? I.titulo + ': ' : '') + (I.nombres || '')) +
    '&dates=' + stamp(d) + '/' + stamp(endOf(d)) + '&ctz=America/Mexico_City&location=' + encodeURIComponent(placeText()) + '&details=' + encodeURIComponent(pageUrl('inv=' + E.ID));
}
export function icsFile(d) {
  const I = E.I;
  const t = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Montenegro//Invitacion//ES', 'BEGIN:VEVENT', 'UID:' + E.ID + '@montenegro', 'DTSTAMP:' + stamp(new Date()) + 'Z',
    'DTSTART;TZID=America/Mexico_City:' + stamp(d), 'DTEND;TZID=America/Mexico_City:' + stamp(endOf(d)),
    'SUMMARY:' + ((I.titulo ? I.titulo + ': ' : '') + (I.nombres || '')).replace(/[,;]/g, ' '), 'LOCATION:' + placeText().replace(/[,;]/g, ' '), 'URL:' + pageUrl('inv=' + E.ID), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([t], { type: 'text/calendar' })); a.download = 'invitacion.ics';
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}
export function tick(view, d) {
  const s = Math.floor((d.getTime() - Date.now()) / 1000);
  const box = $('.cd', view); if (!box) { clearInterval(E.timer); return; }
  if (s <= 0) {
    box.hidden = true;
    const m = $('.cd-msg', view); m.hidden = false;
    m.textContent = s > -86400 ? '¡Hoy es el gran día!' : 'Gracias por acompañarnos.';
    const k = box.previousElementSibling; if (k && /inv-k|cd-k/.test(k.className)) k.hidden = true;
    clearInterval(E.timer); return;
  }
  const v = { d: Math.floor(s / 86400), h: Math.floor(s % 86400 / 3600), m: Math.floor(s % 3600 / 60), s: s % 60 };
  for (const k in v) { const n = box.querySelector('[data-cd="' + k + '"]'); if (n && n.textContent !== String(v[k])) n.textContent = v[k]; }
}
