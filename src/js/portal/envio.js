// Ventana para mandarnos por WhatsApp una lista de fotos: la seleccion para imprimir o las que pide eliminar.
import { imgUrl } from '../core/media.js';
const { $, esc, toast, plural, waLink } = window.MN.util;
const { openModal } = window.MN.ui;
const ic = window.MN.ic;

// Nombres de archivo, uno por linea; si son demasiados para un mensaje se dice cuantos faltan
function nombres(lista) {
  let t = '', faltan = 0;
  for (let i = 0; i < lista.length; i++) {
    const n = lista[i].name || 'Foto ' + (lista[i].i + 1);
    if (t.length + n.length > 3200) { faltan = lista.length - i; break; }
    t += (t ? '\n' : '') + n;
  }
  return t + (faltan ? '\n… y ' + plural(faltan, 'foto más', 'fotos más') + ' (la lista completa quedó guardada en la galería)' : '');
}
export const galeria = (c, code) => '\n*Galería:* ' + (c.name || '') + (c.event ? ' (' + c.event + ')' : '') + '\n*Código:* ' + code;

// o: { titulo, texto, lista, ejemplo (del comentario), volver (texto del boton), waNum, mensaje, gracias, alEnviar }
export function ventanaEnvio(o) {
  const tt = document.getElementById('toast'); if (tt) tt.classList.remove('show');
  const m = openModal({
    title: o.titulo, className: 'ps-modal',
    html: '<p>' + o.texto + '</p>' +
      '<div class="ps-mini">' + o.lista.slice(0, 11).map((p) => '<img loading="lazy" alt="" src="' + esc(imgUrl(p, 200)) + '">').join('') + (o.lista.length > 11 ? '<span>+' + (o.lista.length - 11) + '</span>' : '') + '</div>' +
      '<button type="button" class="link-btn" data-addnote>Agregar un comentario</button>' +
      '<div class="ps-notebox" hidden><label class="lbl" for="psNote">Comentarios (opcional)</label><textarea class="field" id="psNote" rows="3" maxlength="500" placeholder="' + esc(o.ejemplo) + '"></textarea></div>' +
      '<p class="small muted">Se abrirá WhatsApp con la lista de fotos; solo toca enviar.</p>' +
      '<div class="modal-actions"><button type="button" class="btn btn-ghost" data-no>' + esc(o.volver) + '</button><a class="btn btn-jewel" data-yes target="_blank" rel="noopener" href="#">' + ic('whatsapp') + 'Enviar por WhatsApp</a></div>'
  });
  const a = $('[data-yes]', m.body), note = $('#psNote', m.body), lista = nombres(o.lista);
  const upd = () => { const n = note.value.trim(); a.href = waLink(o.waNum, o.mensaje + (n ? '\n*Comentarios:* ' + n : '') + '\n\n' + lista); };
  upd();
  note.oninput = upd;
  $('[data-addnote]', m.body).onclick = (e) => { e.currentTarget.hidden = true; $('.ps-notebox', m.body).hidden = false; note.focus(); };
  $('[data-no]', m.body).onclick = () => m.close();
  a.onclick = () => { o.alEnviar(); setTimeout(() => { m.close(); toast(o.gracias, 5000); }, 400); };
}
