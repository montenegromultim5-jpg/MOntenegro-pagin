// Panel: albumes con codigo QR para que los invitados suban sus fotos.
import * as C from './contactos.js';
import { renglones, forma } from '../core/renglones.js';
const MN = window.MN;
const { $, $$, esc, toast, slugify, randomId, pageUrl, copyText, fmtShort, fmtDate, plural, waLink } = MN.util;
const { imgUrl } = MN.media;
const { openModal } = MN.ui;
const ic = MN.ic;

function links(id, k) {
  const q = (p) => pageUrl(p + '=' + encodeURIComponent(id) + '&k=' + encodeURIComponent(k));
  return { subir: q('subir'), album: q('album'), proyector: q('proyector') };
}
const newKey = () => randomId(8).toUpperCase();
function clientText(v, L) {
  return 'Hola, ya está listo el álbum para las fotos de sus invitados' + (v.titulo ? ' (' + v.titulo + ')' : '') + ' ✨\n\n' +
    'Con este enlace (el mismo del código QR) sus invitados suben sus fotos:\n' + L.subir + '\n\nY aquí pueden ver todas las fotos:\n' + L.album;
}

export async function eventos(A) {
  A.loading();
  let evs;
  try { [evs] = await Promise.all([A.api.list('eventos'), C.load(A, true)]); } catch (e) { A.fail(e); return; }
  evs.sort((a, b) => (b.creado || 0) - (a.creado || 0));
  const url = (A.settings().subidasUrl || '').trim();
  A.main.innerHTML = '<div class="adm-head"><div><h2>Fotos con QR</h2><p class="muted">Tus invitados escanean un código y suben sus fotos a tu Google Drive.</p></div>' +
    '<button type="button" class="btn btn-jewel" data-new>' + ic('plus') + 'Nuevo álbum</button></div>' +
    (url ? '' : '<div class="adm-note glass">' + ic('settings') + '<p>Para recibir fotos falta conectar tu Google Drive (una sola vez). <button type="button" class="link-btn" data-goset>Ir a Ajustes</button></p></div>') +
    '<div class="cl-grid">' + (evs.length ? evs.map((v) => '<article class="cl-card glass"><button type="button" class="cl-open" data-edit="' + esc(v._id) + '">' +
      '<span class="cl-cover"' + (imgUrl(v.portada) ? ' style="background-image:url(&quot;' + esc(imgUrl(v.portada, 300)) + '&quot;)"' : '') + '>' + (imgUrl(v.portada) ? '' : ic('qr')) + '</span>' +
      '<span class="cl-info"><b>' + esc(v.titulo || v._id) + '</b><span>' + esc(v.fecha ? fmtDate(v.fecha) : '') + '</span></span>' +
      '<span class="pill ' + (v.activo === false ? 'off' : 'ok') + '">' + (v.activo === false ? 'Cerrado' : 'Recibiendo fotos') + '</span></button>' +
      '<div class="cl-acts"><a class="icon-btn" target="_blank" rel="noopener" href="' + esc(links(v._id, v.clave).album) + '" aria-label="Ver álbum">' + ic('grid') + '</a>' +
      '<a class="icon-btn" target="_blank" rel="noopener" href="' + esc(links(v._id, v.clave).proyector) + '" aria-label="Proyector">' + ic('expand') + '</a>' +
      (C.telOf('eventos', v._id) ? '<a class="icon-btn" target="_blank" rel="noopener" href="' + esc(waLink(C.telOf('eventos', v._id), clientText(v, links(v._id, v.clave)))) + '" aria-label="Enviar a su WhatsApp">' + ic('whatsapp') + '</a>' : '') + '</div></article>').join('')
      : '<p class="adm-empty muted">Crea un álbum para cada evento y pon el código QR en las mesas.</p>') + '</div>';
  $('[data-new]', A.main).onclick = () => edit(A, null);
  $$('[data-edit]', A.main).forEach((b) => { b.onclick = () => edit(A, b.dataset.edit); });
  const gs = $('[data-goset]', A.main); if (gs) gs.onclick = () => A.go('ajustes');
}

async function edit(A, id) {
  A.loading();
  let v = null;
  try { if (id) v = await A.api.get('eventos/' + id); await C.load(A); } catch (e) { A.fail(e); return; }
  const isNew = !v;
  v = v || { activo: true, mostrarGaleria: true, maxVideoMB: 300, clave: newKey(), mensaje: '' };
  const U = A.U;
  A.main.innerHTML = '<div class="adm-head"><div><button type="button" class="adm-back" data-back>' + ic('left') + 'Fotos con QR</button><h2>' + (isNew ? 'Nuevo álbum' : esc(v.titulo || id)) + '</h2></div></div>' +
    '<form class="adm-form" novalidate>' +
    U.card('Datos del álbum', U.row(U.text('titulo', 'Nombre del evento', v.titulo, { req: true, ph: 'Boda de Ana y Luis' }) + U.text('fecha', 'Fecha', v.fecha, { type: 'date', half: true })) +
      C.telField(U, isNew ? '' : C.telOf('eventos', id), 'su álbum y el código QR') +
      U.area('mensaje', 'Mensaje para los invitados', v.mensaje, { rows: 2, ph: 'Comparte las fotos que tomes hoy.' }) +
      U.text('portada', 'Foto de portada (opcional)', v.portada, { ph: 'Enlace de Google Drive o de imagen' }) +
      U.check('activo', 'Recibiendo fotos', v.activo !== false, 'Desactívalo cuando termine el evento.') +
      U.check('mostrarGaleria', 'Los invitados pueden ver el álbum', v.mostrarGaleria !== false) +
      U.text('maxVideoMB', 'Tamaño máximo por video (MB)', v.maxVideoMB || 300, { type: 'number', min: 10, half: true }), { icon: 'camera' }) +
    (isNew ? '' : '<div class="ev-links"></div><div class="ev-mod"></div>') +
    '<div class="adm-save"><button type="submit" class="btn btn-jewel" data-save>' + ic('check') + 'Guardar álbum</button>' +
    (isNew ? '' : '<button type="button" class="btn btn-danger btn-sm" data-del>' + ic('trash') + 'Eliminar</button>') + '</div></form>';
  const form = $('.adm-form', A.main);
  $('[data-back]', A.main).onclick = () => eventos(A);
  form.onsubmit = async (e) => {
    e.preventDefault();
    const d = U.read(form);
    if (!d.titulo) { toast('Escribe el nombre del evento.'); return; }
    if (/\/folders\//.test(d.portada)) { toast('La portada tiene el enlace de una carpeta. Pega el de una foto o déjala vacía.', 5000); form.elements.portada.focus(); return; }
    if (!(await C.checkTel(U, form.elements.tel, isNew))) return;
    const newId = id || (slugify(d.titulo).slice(0, 30).replace(/-+$/, '') || 'evento') + '-' + randomId(4);
    const btn = $('[data-save]', form); U.busy(btn, true);
    try {
      const out = Object.assign({}, v, { titulo: d.titulo, fecha: d.fecha, mensaje: d.mensaje, portada: d.portada, activo: d.activo, mostrarGaleria: d.mostrarGaleria, maxVideoMB: Math.max(10, Math.min(2000, d.maxVideoMB || 300)), creado: v.creado || Date.now() });
      await A.api.set('eventos/' + newId, out);
      let telErr = null;
      const telAntes = C.telOf('eventos', newId);
      try { await C.saveTel(A, 'eventos', newId, d.tel); } catch (er) { telErr = er; }
      U.busy(btn, false); A.setDirty(false); toast(telErr ? 'El álbum se guardó, pero no su WhatsApp: ' + U.errMsg(telErr) : 'Álbum guardado.', telErr ? 6000 : 3200);
      if (isNew) edit(A, newId);
      else { v = out; if (telAntes !== C.telOf('eventos', id)) linksCard(A, id, v, $('.ev-links', form)); }
    } catch (er) { U.busy(btn, false); toast(U.errMsg(er), 5000); }
  };
  const db = $('[data-del]', form);
  if (db) db.onclick = async () => {
    if (!(await U.confirmBox('Eliminar álbum', 'El código QR dejará de funcionar. Las fotos que ya subieron se quedan en tu Google Drive.', 'Eliminar', true))) return;
    try { await A.api.del('eventos/' + id); await C.saveTel(A, 'eventos', id, '').catch(() => {}); toast('Álbum eliminado.'); eventos(A); } catch (er) { toast(U.errMsg(er), 5000); }
  };
  if (!isNew) { linksCard(A, id, v, $('.ev-links', form)); moderation(A, id, v, $('.ev-mod', form)); }
}

async function linksCard(A, id, v, box) {
  const L = links(id, v.clave);
  const U = A.U;
  box.innerHTML = U.card('Código QR y enlaces', '<div class="qr-wrap"><div class="qr-box"></div><div class="qr-side">' +
    [['subir', 'Para subir fotos (el del QR)', L.subir], ['album', 'Álbum para ver las fotos', L.album], ['proyector', 'Pantalla en vivo (proyector o TV)', L.proyector]].map((x) =>
      '<div class="lk"><p class="lbl">' + x[1] + '</p><div class="lk-row"><code>' + esc(x[2]) + '</code><button type="button" class="icon-btn" data-copy="' + esc(x[2]) + '" aria-label="Copiar">' + ic('copy') + '</button><a class="icon-btn" target="_blank" rel="noopener" href="' + esc(x[2]) + '" aria-label="Abrir">' + ic('external') + '</a></div></div>').join('') +
    '<div class="af-acts">' + (C.telOf('eventos', id) ? '<a class="btn btn-jewel btn-sm" target="_blank" rel="noopener" href="' + esc(waLink(C.telOf('eventos', id), clientText(v, L))) + '">' + ic('whatsapp') + 'Enviar al cliente</a>' : '') +
    '<button type="button" class="btn btn-jewel btn-sm" data-print>' + ic('download') + 'Imprimir tarjetas para mesas</button><button type="button" class="btn btn-clear btn-sm" data-png>' + ic('image') + 'Descargar QR</button>' +
    '<button type="button" class="btn btn-ghost btn-sm" data-rekey>' + ic('refresh') + 'Cambiar clave</button></div></div></div>', { icon: 'qr' });
  $$('[data-copy]', box).forEach((b) => { b.onclick = async () => { toast((await copyText(b.dataset.copy)) ? 'Enlace copiado.' : 'No se pudo copiar.'); }; });
  let svg = '';
  try { const qr = await MN.loadQr(); svg = qr(L.subir, { margin: 2, label: 'QR para subir fotos' }); $('.qr-box', box).innerHTML = svg; } catch (e) { $('.qr-box', box).innerHTML = '<p class="af-hint">No se pudo crear el código QR. Revisa tu conexión.</p>'; }
  $('[data-print]', box).onclick = () => printCards(v, svg);
  $('[data-png]', box).onclick = () => downloadPng(svg, 'qr-' + id + '.png');
  $('[data-rekey]', box).onclick = async () => {
    if (!(await U.confirmBox('Cambiar clave', 'Los códigos QR que ya imprimiste dejarán de funcionar. Úsalo solo si el enlace se compartió con quien no debía.', 'Cambiar clave', true))) return;
    try { v.clave = newKey(); await A.api.merge('eventos/' + id, { clave: v.clave }); toast('Clave nueva lista. Imprime los códigos de nuevo.'); linksCard(A, id, v, box); } catch (er) { toast(A.U.errMsg(er), 5000); }
  };
}

function printCards(v, svg) {
  if (!svg) { toast('Espera a que aparezca el código QR.'); return; }
  const card = '<div class="pc"><img class="pc-logo" src="icons/logo-full.svg" alt="Foto y Video Montenegro"><p class="pc-k">Comparte tus fotos</p><h2>' + esc(v.titulo || '') + '</h2>' +
    '<div class="pc-qr">' + svg + '</div><ol><li>Abre la cámara de tu teléfono</li><li>Apunta al código y toca el enlace</li><li>Sube tus fotos y videos</li></ol></div>';
  const area = document.createElement('div');
  area.className = 'print-area';
  area.innerHTML = card + card + card + card;
  document.body.appendChild(area);
  document.documentElement.classList.add('printing');
  const done = () => { area.remove(); document.documentElement.classList.remove('printing'); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  setTimeout(() => { window.print(); setTimeout(done, 1500); }, 300);
}
function downloadPng(svg, name) {
  if (!svg) return;
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = c.height = 1200;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 1200, 1200); x.imageSmoothingEnabled = false; x.drawImage(img, 0, 0, 1200, 1200);
    c.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000); }, 'image/png');
  };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', '<svg width="1200" height="1200" '));
}

// El enlace de la carpeta solo se entrega al administrador (la version 1 del codigo lo daba sin pedir la sesion)
async function infoCarpeta(A, url, id, k) {
  const r = await A.api.script(url, { action: 'info', event: id, k, idToken: await A.api.token() });
  return r && r.ok ? r : A.api.scriptGet(url, { action: 'info', event: id, k });
}
// Fotos recibidas: ver y quitar las que no deban mostrarse
async function moderation(A, id, v, box) {
  const U = A.U, url = (A.settings().subidasUrl || '').trim();
  if (!url) { box.innerHTML = U.card('Fotos recibidas', '<p class="af-hint">Conecta tu Google Drive en Ajustes para recibir fotos.</p>', { icon: 'image' }); return; }
  box.innerHTML = U.card('Fotos recibidas', '<p class="muted">Cargando…</p>', { icon: 'image' });
  let d, info;
  try { [d, info] = await Promise.all([A.api.scriptGet(url, { action: 'list', event: id, k: v.clave }), infoCarpeta(A, url, id, v.clave).catch(() => null)]); } catch (e) { d = null; }
  if (!d || !d.ok) { box.innerHTML = U.card('Fotos recibidas', '<p class="af-hint">No se pudo consultar Google Drive' + (d && d.error ? ' (' + esc(d.error) + ')' : '') + '. Revisa la conexión en Ajustes.</p>', { icon: 'image' }); return; }
  const files = d.files || [];
  const vids = files.filter((f) => /^video/.test(f.mime || '')).length;
  box.innerHTML = U.card('Fotos recibidas', '<p class="muted">' + (files.length ? plural(files.length - vids, 'foto', 'fotos') + (vids ? ' y ' + plural(vids, 'video', 'videos') : '') : 'Todavía no hay fotos.') +
    (info && info.ok && info.folderUrl ? ' · <a target="_blank" rel="noopener" href="' + esc(info.folderUrl) + '">Abrir carpeta en Drive</a>' + (info.privada ? ' (solo tú puedes abrirla)' : '') : '') + '</p>' +
    '<div class="mod-grid">' + files.slice(0, 200).map((f) => '<figure data-id="' + esc(f.id) + '" data-r="' + forma(f) + '"><img loading="lazy" alt="" src="' + esc('https://lh3.googleusercontent.com/d/' + f.id + '=s480') + '">' +
      (f.author ? '<figcaption>' + esc(f.author) + '</figcaption>' : '') + '<button type="button" class="icon-btn" data-hide aria-label="Quitar del álbum">' + ic('trash') + '</button></figure>').join('') + '</div>', { icon: 'image' });
  const acomoda = renglones($('.mod-grid', box), innerWidth < 700 ? 1 : .75); acomoda();
  $$('[data-hide]', box).forEach((b) => {
    b.onclick = async () => {
      const fig = b.closest('figure');
      if (!(await U.confirmBox('Quitar foto', 'La foto se moverá a la papelera de tu Google Drive y dejará de verse en el álbum.', 'Quitar', true))) return;
      try {
        const r = await A.api.script(url, { action: 'hide', event: id, k: v.clave, id: fig.dataset.id, idToken: await A.api.token() });
        if (!r.ok) throw new Error(r.error || 'error');
        fig.remove(); acomoda(); toast('Foto quitada.');
      } catch (er) { toast('No se pudo quitar: ' + er.message, 5000); }
    };
  });
}
