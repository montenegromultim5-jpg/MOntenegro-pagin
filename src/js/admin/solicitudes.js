// Panel: fotos que el cliente pide eliminar (las marca en su galeria, ver portal/quitar.js). El fotografo decide:
// "Eliminar" la quita de la galeria y "Conservar" solo cierra la solicitud. Se guarda al momento y se puede deshacer.
// Una foto eliminada conserva su lugar en la lista (las favoritas se guardan por posicion) y su archivo sigue en Drive.
import * as C from './contactos.js';
import { fotoId } from '../core/fotoid.js';
import { packPhotos, unpackPhotos, imgUrl, driveId } from '../core/media.js';   // copia propia: una pagina abierta desde antes trae la anterior
const MN = window.MN;
const { $, $$, esc, toast, plural, fmtShort, pageUrl } = MN.util;
const { safeDocKey } = MN.data;
const { openModal, lightbox } = MN.ui;
const ic = MN.ic;

const pedidas = (live) => (live && live.visitStats && live.visitStats.quitar) || {};
// Cuantas pide (para la lista de clientes, donde no se leen las fotos)
export const cuantas = (live) => Object.keys(pedidas(live)).length;
export const enGaleria = (p) => !p.fuera;

// Un cambio a la vez: todos leen y vuelven a escribir la misma lista de fotos
let cola = Promise.resolve();
const enFila = (fn) => { const r = cola.then(fn); cola = r.catch(() => {}); return r; };
export const enCurso = () => cola;

// Quita (o regresa) fotos en la galeria guardada en la nube y en la que esta abierta en el panel
async function fija(A, E, code, ids, fuera) {
  const key = safeDocKey(code), ruta = 'web_data/fvm_client_' + key, son = new Set(ids);
  const d = await A.api.get(ruta, ['photosPacked', 'photos', 'galleryCover']);
  if (!d) throw new Error('la galería ya no existe');
  let l = unpackPhotos(d.photosPacked || ''); if (!l.length && Array.isArray(d.photos)) l = d.photos;
  const pon = (p) => { if (!son.has(fotoId(p))) return; if (fuera) p.fuera = true; else delete p.fuera; };
  l.forEach(pon);
  const out = { photosPacked: packPhotos(l), hasPhotos: l.some(enGaleria), _updatedAt: Date.now() };
  // Si era la portada, se usa la automatica; al deshacer vuelve a serlo
  if (fuera && d.galleryCover && son.has(fotoId(d.galleryCover))) { E.portada = d.galleryCover; out.galleryCover = ''; }
  if (!fuera && !d.galleryCover && E.portada && son.has(fotoId(E.portada))) out.galleryCover = E.portada;
  await A.api.merge(ruta, out, Object.keys(out).concat('photos'));
  E.photos.forEach(pon);
  ids.forEach((id) => { if (fuera) E.quitadas.add(id); else E.quitadas.delete(id); });
  if (fuera && E.cover && son.has(fotoId(E.cover))) E.cover = '';
  if (out.galleryCover) E.cover = out.galleryCover;
  const g = (A.cache.clients || []).find((x) => x._id === 'fvm_client_' + key);
  if (g && 'galleryCover' in out) g.galleryCover = out.galleryCover;
}

const abrir = (p) => (driveId(p) ? '<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://drive.google.com/file/d/' + esc(driveId(p)) + '/view">' + ic('external') + 'Abrir en Drive</a>' : '');
const nombre = (p) => p.name || 'Foto sin nombre';
function fila(p, id, nota, botones, cls) {
  return '<li data-id="' + esc(id) + '"' + (cls ? ' class="' + cls + '"' : '') + '><button type="button" class="qt-f" data-ver aria-label="Ver ' + esc(nombre(p)) + ' en grande"><img loading="lazy" alt="" src="' + esc(imgUrl(p, 400)) + '" onerror="this.remove()"></button>' +
    '<div class="qt-d"><b>' + esc(nombre(p)) + '</b><small>' + nota + '</small><div class="qt-b">' + botones + '</div></div></li>';
}
const boton = (que, cls, texto) => '<button type="button" class="btn ' + cls + ' btn-sm" data-' + que + '>' + texto + '</button>';
const verGrande = (l, id, label) => lightbox(l.map((x) => ({ src: imgUrl(x.p, 2200), alt: nombre(x.p), caption: nombre(x.p) })), Math.max(0, l.findIndex((x) => x.id === id)), { label });

// Tarjeta del editor con las que faltan por revisar. alCambiar: vuelve a pintar lo que cuenta fotos
export function tarjeta(A, box, E, code, nom, live, alCambiar) {
  const U = A.U, pide = pedidas(live), ids = Object.keys(pide), l = [];
  E.photos.forEach((p) => { const id = fotoId(p); if (!p.fuera && pide[id] && !l.some((x) => x.id === id)) l.push({ id, p, t: pide[id], est: '' }); });
  const cierra = async (son) => {
    for (let i = 0; i < son.length; i += 50) await A.api.merge('web_data/fvm_live_' + safeDocKey(code), {}, son.slice(i, i + 50).map((id) => 'visitStats.quitar.' + id));
    son.forEach((id) => { delete pide[id]; });
  };
  // Las que ya no estan en la galeria no tienen nada que resolver
  const viejas = ids.filter((id) => !l.some((x) => x.id === id)).slice(0, 500);
  if (viejas.length) enFila(() => cierra(viejas)).catch(() => {});

  const texto = (f, q) => 'Hola' + (nom ? ' ' + nom : '') + ', ' + (!f ? 'revisamos ' + (q === 1 ? 'la foto que marcaste y decidimos conservarla' : 'las fotos que marcaste y decidimos conservarlas') + ' en tu galería. Si tienes alguna duda, respóndenos por aquí.' :
    q ? 'revisamos tu solicitud: eliminamos ' + plural(f, 'foto', 'fotos') + ' de tu galería y conservamos ' + q + '. Si tienes alguna duda, respóndenos por aquí.' :
      'ya eliminamos de tu galería ' + (f === 1 ? 'la foto que nos pediste.' : 'las ' + f + ' fotos que nos pediste.')) + '\n' + pageUrl('c=' + encodeURIComponent(code));
  const pinta = () => {
    const faltan = l.filter((x) => !x.est).length, f = l.filter((x) => x.est === 'fuera').length, q = l.length - faltan - f;
    box.hidden = !l.length;
    box.innerHTML = !l.length ? '' : U.card('Fotos que pide eliminar',
      '<p class="muted">Tu cliente ' + (l.length === 1 ? 'marcó esta foto en su galería. Si la eliminas deja de verse ahí; el archivo sigue' : 'marcó estas ' + l.length + ' fotos en su galería. Las que elimines dejan de verse ahí; los archivos siguen') + ' en tu Google Drive.</p>' +
      '<ul class="qt-list">' + l.map((x) => fila(x.p, x.id,
        x.est === 'fuera' ? 'Ya no está en la galería' : x.est === 'queda' ? 'Se queda en la galería' : esc([x.p.set, 'la marcó el ' + fmtShort(x.t)].filter(Boolean).join(' · ')),
        x.est === 'fuera' ? boton('deja', 'btn-ghost', 'Deshacer') + abrir(x.p) : boton('quita', 'btn-danger', 'Eliminar') + (x.est ? '' : boton('deja', 'btn-ghost', 'Conservar')), x.est)).join('') + '</ul>' +
      (faltan > 1 ? '<div class="af-acts">' + boton('quita-todas', 'btn-danger', 'Eliminar las ' + faltan) + boton('deja-todas', 'btn-ghost', 'Conservar todas') + '</div>' :
        !faltan ? '<div class="af-acts qt-fin"><p>' + ic('check') + 'Listo: ' + [f ? 'eliminaste ' + plural(f, 'foto', 'fotos') : '', q ? 'conservaste ' + (f ? q : plural(q, 'foto', 'fotos')) : ''].filter(Boolean).join(' y ') + '.</p>' +
          '<a class="btn btn-jewel btn-sm" target="_blank" rel="noopener" href="' + esc(C.waTo(C.telOf('clientes', code), texto(f, q))) + '">' + ic('whatsapp') + 'Avisarle por WhatsApp</a></div>' : ''), { icon: 'trash' });
  };
  const resuelve = async (son, est, btn) => {
    U.busy(btn, true, est === 'fuera' ? 'Eliminando…' : 'Guardando…');
    try {
      await enFila(async () => {
        const mueve = son.filter((x) => (x.est === 'fuera') !== (est === 'fuera')).map((x) => x.id), abiertas = son.filter((x) => pide[x.id]).map((x) => x.id);
        if (mueve.length) await fija(A, E, code, mueve, est === 'fuera');
        if (abiertas.length) await cierra(abiertas);
        son.forEach((x) => { x.est = est; });
      });
      pinta(); alCambiar();
      const li = son.length === 1 && $$('li', box).find((x) => x.dataset.id === son[0].id); if (li) $('.qt-b button', li).focus({ preventScroll: true });
    } catch (e) { U.busy(btn, false); toast(U.errMsg(e), 5000); }
  };
  box.onclick = async (e) => {
    const b = e.target.closest('button'), li = b && b.closest('li'), faltan = l.filter((x) => !x.est);
    if (!b || b.disabled) return;
    const una = li && l.filter((x) => x.id === li.dataset.id);
    if (b.dataset.ver !== undefined) verGrande(l, li.dataset.id, 'Fotos que pide eliminar');
    else if (b.dataset.quita !== undefined) resuelve(una, 'fuera', b);
    else if (b.dataset.deja !== undefined) resuelve(una, 'queda', b);
    else if (b.dataset.dejaTodas !== undefined) resuelve(faltan, 'queda', b);
    else if (b.dataset.quitaTodas !== undefined && (await U.confirmBox('Eliminar ' + faltan.length + ' fotos', 'Dejarán de verse en la galería. Puedes regresarlas cuando quieras y los archivos siguen en tu Google Drive.', 'Eliminar', true))) resuelve(faltan, 'fuera', b);
  };
  pinta();
}

// Ventana con las que ya se eliminaron de la galeria, para regresarlas o borrar el archivo en Drive
export function eliminadas(A, E, code, alCambiar) {
  const lista = () => E.photos.filter((p) => p.fuera).map((p) => ({ p, id: fotoId(p) }));
  const m = openModal({ title: 'Fotos eliminadas', wide: true, html: '<p class="muted">Ya no se ven en la galería. Los archivos siguen en tu Google Drive: si también quieres borrarlos, ábrelos y elimínalos ahí.</p><ul class="qt-list"></ul>' });
  const ul = $('.qt-list', m.body);
  const pinta = () => { ul.innerHTML = lista().map((x) => fila(x.p, x.id, esc(x.p.set || ''), boton('deja', 'btn-clear', 'Regresarla') + abrir(x.p))).join(''); };
  ul.onclick = async (e) => {
    const b = e.target.closest('button'), id = b && b.closest('li').dataset.id;
    if (!b || b.disabled) return;
    if (b.dataset.ver !== undefined) { verGrande(lista(), id, 'Fotos eliminadas'); return; }
    A.U.busy(b, true, 'Regresando…');
    try { await enFila(() => fija(A, E, code, [id], false)); alCambiar(); if (lista().length) pinta(); else m.close(); toast('La foto volvió a la galería.'); }
    catch (er) { A.U.busy(b, false); toast(A.U.errMsg(er), 5000); }
  };
  pinta();
}

// Aviso arriba de la lista de clientes, con un boton por cada galeria que tiene solicitudes. pide: [[codigo, nombre, cuantas]]
export function aviso(pide) {
  return !pide.length ? '' : '<div class="qt-aviso glass">' + ic('trash') + '<div><b>' + (pide.length === 1 ? 'Un cliente pide' : pide.length + ' clientes piden') + ' eliminar fotos</b>' +
    '<div class="qt-avisa">' + pide.map((x) => '<button type="button" class="btn btn-clear btn-sm" data-edit="' + esc(x[0]) + '">' + esc(x[1]) + ' <span>' + x[2] + '</span></button>').join('') + '</div></div></div>';
}

// Las favoritas se guardan por posicion: si al importar cambio el orden, cada corazon sigue a su foto
export function mueveFavoritas(favs, antes, ahora) {
  const van = new Set((Array.isArray(favs) ? favs : []).map((i) => (antes[i] ? ahora.indexOf(antes[i]) : -1)));
  return Array.from(van).filter((i) => i >= 0).sort((a, b) => a - b);
}
