// Panel: invitaciones digitales, invitados con enlace personal y confirmaciones.
import * as C from './contactos.js';
import { gestor } from './fotos.js';
import { DISENOS, EVENTOS, CARRUSELES, MAX_FOTOS, disenoDe, colorDe, disenosDe, esDe, eventoDe, eventoPropio, nombreEvento } from '../invite/catalogo.js';
const MN = window.MN;
const { $, $$, esc, toast, slugify, randomId, pageUrl, waShare, waLink, copyText, fmtShort, fmtDate, plural, store } = MN.util;
const { imgUrl } = MN.media;
const { openModal } = MN.ui;
const ic = MN.ic;

// Disenos anteriores: las invitaciones que ya los usan se siguen viendo igual
const PLANTILLAS = [['champana', 'Champán', '#f7f1e8', '#8f6d3d'], ['noche', 'Noche', '#0e1320', '#d9bb82'], ['jardin', 'Jardín', '#f3f4ee', '#56704b'], ['rosa', 'Rosa', '#fbf1ef', '#9a5860'], ['lavanda', 'Lavanda', '#f6f3f9', '#7a5f99'], ['cielo', 'Cielo', '#f2f6f9', '#48698c']];
const ADORNOS = [['hojas', 'Hojas (laurel)'], ['flores', 'Flores'], ['estrellas', 'Estrellas'], ['perlas', 'Perlas']];
const TITULOS = ['¡Nos casamos!', 'Mis XV años', 'Mi bautizo', 'Mi primera comunión', 'Mi presentación', 'Baby shower', 'Mi graduación', 'Nuestro aniversario', '¡Celebremos!'];
// Diseno que se propone segun el encabezado de una invitacion nueva
const PROPUESTA = [[/aniversario|bodas de|renovaci/i, 'album'], [/cas(amos|ar)|boda/i, 'botanica'], [/\bxv\b|quince|\b15\b/i, 'gala'], [/bautiz|presentaci/i, 'talavera'], [/comuni|confirmaci/i, 'vitral'], [/baby|beb|nacimiento/i, 'nubes'], [/gradu/i, 'deco'], [/cumpl|celebr|fiesta|\b\d{1,2}\b/i, 'fiesta']];
const MUESTRAS_URL = pageUrl('inv=muestras');
const invLink = (id, gid) => pageUrl('inv=' + encodeURIComponent(id) + (gid ? '&i=' + encodeURIComponent(gid) : ''));
const lines = (t) => String(t || '').split('\n').map((x) => x.trim()).filter(Boolean);
// WhatsApp del cliente; si no se guardo, el de los anfitriones que ya trae la invitacion
const telInv = (id, v) => C.telOf('invitaciones', id) || MN.util.digits(v && v.rsvp && v.rsvp.whatsapp);
function clientText(v, id) {
  return 'Hola' + (v.nombres ? ' ' + v.nombres : '') + ', su invitación digital ya está lista ✨\n' + invLink(id) +
    '\n\nCompártanla con sus invitados por WhatsApp o redes sociales. Si quieren enlaces con el nombre de cada invitado, avísennos.';
}
// "www.tienda.com" -> "https://www.tienda.com"; lo que no sea una direccion web se descarta
function fixUrl(u) {
  u = String(u || '').trim();
  if (!u || /^https?:\/\//i.test(u)) return u;
  return /^[\w-]+(\.[\w-]+)+([/?#].*)?$/.test(u) ? 'https://' + u : '';
}

export async function invitaciones(A) {
  A.loading();
  let invs, rs;
  try {
    [invs, rs] = await Promise.all([A.api.list('invitaciones', ['nombres', 'titulo', 'fecha', 'plantilla', 'publicada', 'portada', 'sinPortada', 'fotos', 'creado', 'rsvp.whatsapp']), A.api.list('rsvp', ['inv', 'asistira', 'personas', 'invitado', 'nombre', 'creado']).catch(() => []), C.load(A, true)]);
  } catch (e) { A.fail(e); return; }
  invs.sort((a, b) => (b.creado || 0) - (a.creado || 0));
  const counts = {};
  latest(rs).forEach((r) => { const c = counts[r.inv] = counts[r.inv] || { si: 0, p: 0, no: 0 }; if (r.asistira) { c.si++; c.p += r.personas || 1; } else c.no++; });
  A.main.innerHTML = '<div class="adm-head"><div><h2>Invitaciones</h2><p class="muted">Invitaciones digitales con música, mapa, regalos y confirmación.</p></div>' +
    '<div class="adm-head-acts"><a class="btn btn-clear" href="' + esc(MUESTRAS_URL) + '" target="_blank" rel="noopener">' + ic('eye') + 'Ver muestras</a>' +
    '<button type="button" class="btn btn-clear" data-muestras>' + ic('whatsapp') + 'Enviar muestras</button>' +
    '<button type="button" class="btn btn-jewel" data-new>' + ic('plus') + 'Nueva invitación</button></div></div>' +
    '<div class="cl-grid">' + (invs.length ? invs.map((v) => {
      const c = counts[v._id], tpl = PLANTILLAS.find((p) => p[0] === v.plantilla) || PLANTILLAS[0];
      const nd = disenoDe(v.plantilla), foto = v.sinPortada ? '' : v.portada || (v.fotos && v.fotos[0]) || '', cover = foto ? imgUrl(foto, 300) : nd ? 'arte/mini-' + nd.id + '.webp' : '', tel = telInv(v._id, v);
      return '<article class="cl-card glass"><button type="button" class="cl-open" data-edit="' + esc(v._id) + '">' +
        '<span class="cl-cover" style="' + (cover ? 'background-image:url(&quot;' + esc(cover) + '&quot;)' : 'background:' + tpl[2] + ';color:' + tpl[3]) + '">' + (cover ? '' : ic('mail')) + '</span>' +
        '<span class="cl-info"><b>' + esc(v.nombres || v._id) + '</b><span>' + esc([v.titulo, v.fecha ? fmtShort(v.fecha) : ''].filter(Boolean).join(' · ')) + '</span>' +
        '<span class="muted small">' + (c ? c.si + ' confirmados (' + plural(c.p, 'persona', 'personas') + ')' + (c.no ? ' · ' + c.no + ' no van' : '') : 'Sin confirmaciones') + '</span></span>' +
        '<span class="pill ' + (v.publicada === false ? 'off' : 'ok') + '">' + (v.publicada === false ? 'Borrador' : 'Publicada') + '</span></button>' +
        '<div class="cl-acts"><a class="icon-btn" href="' + esc(invLink(v._id)) + '&amp;vista=1" target="_blank" rel="noopener" aria-label="Ver invitación">' + ic('eye') + '</a>' +
        '<a class="icon-btn" href="' + esc(tel ? waLink(tel, clientText(v, v._id)) : waShare('Te comparto nuestra invitación: ' + invLink(v._id))) + '" target="_blank" rel="noopener" aria-label="' + (tel ? 'Enviar a su WhatsApp' : 'Compartir por WhatsApp') + '">' + ic('whatsapp') + '</a></div></article>';
    }).join('') : '<p class="adm-empty muted">Aún no hay invitaciones. Crea la primera: tarda unos minutos.</p>') + '</div>';
  $('[data-new]', A.main).onclick = () => edit(A, null);
  $('[data-muestras]', A.main).onclick = enviarMuestras;
  $$('[data-edit]', A.main).forEach((b) => { b.onclick = () => edit(A, b.dataset.edit); });
}

// Muestras para un cliente: todas o solo las de su tipo de evento
function enviarMuestras() {
  const url = (ev) => MUESTRAS_URL + (ev ? '&t=' + ev : ''), de = { boda: 'de boda', xv: 'de XV años', bautizo: 'de bautizo y primera comunión', bebe: 'de baby shower', cumple: 'de cumpleaños', gradua: 'de graduación', aniversario: 'de aniversario' };
  const fila = (ev, t) => '<li><span><b>' + esc(t) + '</b><small>' + plural(ev ? disenosDe(ev).length : DISENOS.length, 'diseño', 'diseños') + '</small></span><button type="button" class="icon-btn" data-cp="' + esc(url(ev)) + '" aria-label="Copiar el enlace: ' + esc(t) + '">' + ic('copy') + '</button>' +
    '<a class="icon-btn" target="_blank" rel="noopener" aria-label="Enviar por WhatsApp: ' + esc(t) + '" href="' + esc(waShare('Te comparto nuestras invitaciones digitales ' + (ev ? de[ev] : 'de muestra (boda, XV años, bautizo y más)') + '. Toca una para verla completa: ' + url(ev))) + '">' + ic('whatsapp') + '</a></li>';
  const m = openModal({ title: 'Enviar muestras', html: '<p class="muted">Mándale a tu cliente solo las de su evento.</p><ul class="env-m">' + fila('', 'Todas') + EVENTOS.map((e) => fila(e[0], e[1])).join('') + '</ul>' });
  $$('[data-cp]', m.body).forEach((b) => { b.onclick = async () => { toast((await copyText(b.dataset.cp)) ? 'Enlace copiado.' : 'No se pudo copiar.'); }; });
}

// La respuesta mas reciente de cada invitado
function latest(rs) {
  const m = {};
  rs.forEach((r) => { const k = r.inv + '|' + (r.invitado || slugify(r.nombre || '')); if (!m[k] || (r.creado || 0) > (m[k].creado || 0)) m[k] = r; });
  return Object.values(m);
}

async function edit(A, id) {
  A.loading();
  let v = null, eventos = [];
  try {
    if (id) { v = await A.api.get('invitaciones/' + id); if (!v) { toast('No se encontró.'); invitaciones(A); return; } }
    eventos = await A.api.list('eventos', ['titulo', 'fecha']).catch(() => []);
    await C.load(A);
  } catch (e) { A.fail(e); return; }
  const isNew = !v;
  v = v || { plantilla: 'botanica', titulo: TITULOS[0], sobre: true, publicada: true, rsvp: { activo: true, maxPersonas: 4 }, lugares: [{ tipo: 'Ceremonia' }, { tipo: 'Recepción' }] };
  const U = A.U, S = A.settings();
  const rg = v.regalos || {}, bk = rg.banco || {}, rv = v.rsvp || {};
  A.main.innerHTML = '<div class="adm-head"><div><button type="button" class="adm-back" data-back>' + ic('left') + 'Invitaciones</button><h2>' + (isNew ? 'Nueva invitación' : esc(v.nombres || id)) + '</h2></div>' +
    (isNew ? '' : '<div class="adm-head-acts"><a class="btn btn-clear btn-sm" target="_blank" rel="noopener" href="' + esc(invLink(id)) + '&amp;vista=1">' + ic('eye') + 'Vista previa</a><button type="button" class="btn btn-clear btn-sm" data-share>' + ic('share') + 'Compartir</button></div>') + '</div>' +
    '<form class="adm-form" novalidate>' +
    U.card('Diseño', '<div class="dis-ev" role="group" aria-label="Ver diseños para">' + [['', 'Todos']].concat(EVENTOS).map((e) => '<button type="button" data-dev="' + e[0] + '">' + esc(e[1]) + '</button>').join('') + '</div>' +
      '<div class="dis-pick" role="radiogroup" aria-label="Diseño">' + DISENOS.map((d) => '<label data-d="' + d.id + '"><input type="radio" name="plantilla" value="' + d.id + '"' + (v.plantilla === d.id ? ' checked' : '') + '>' +
        '<span class="dis"><img alt="" loading="lazy" decoding="async" width="480" height="960" src="arte/mini-' + d.id + '.webp"><b>' + esc(d.nombre) + '</b><small>' + esc(nombreEvento(eventoPropio(d))) + '</small></span></label>').join('') + '</div>' +
      '<div data-nuevo><div class="dis-op"></div>' + U.text('sello', 'Iniciales o número del sello (opcional)', v.sello, { max: 6, ph: 'Se pone solo: M&E, XV, 50...', hint: 'Aparece en el sello, el medallón o el timbre, según el diseño.' }) + '</div>' +
      '<details class="dis-cl"' + (disenoDe(v.plantilla) ? '' : ' open') + '><summary>Diseños clásicos</summary><div class="tpl-pick" role="radiogroup" aria-label="Diseños clásicos">' + PLANTILLAS.map((p) => '<label><input type="radio" name="plantilla" value="' + p[0] + '"' + (!disenoDe(v.plantilla) && (v.plantilla || 'champana') === p[0] ? ' checked' : '') + '>' +
        '<span class="tpl" style="background:' + p[2] + ';color:' + p[3] + '"><i>Aa</i><b>' + p[1] + '</b></span></label>').join('') + '</div></details>' +
      '<div data-clasico>' + U.select('adorno', 'Adorno de la portada', v.adorno || 'hojas', ADORNOS, { hint: 'Se dibuja alrededor de los nombres cuando la invitación no tiene foto de portada.' }) + '</div>' +
      U.row(U.check('sobre', 'Abrir con animación (sobre, cortina, puertas...)', v.sobre !== false) + U.check('publicada', 'Publicada (visible con el enlace)', v.publicada !== false)), { icon: 'sparkle' }) +
    U.card('Datos principales', U.row(U.text('titulo', 'Encabezado', v.titulo, { list: 'invTitulos', ph: '¡Nos casamos!' }) + U.text('nombres', 'Nombres', v.nombres, { req: true, ph: 'Ana & Luis' })) +
      '<datalist id="invTitulos">' + TITULOS.map((t) => '<option value="' + esc(t) + '">').join('') + '</datalist>' +
      C.telField(U, isNew ? '' : telInv(id, v), 'su invitación') +
      U.row(U.text('fecha', 'Fecha', v.fecha, { type: 'date', half: true }) + U.text('hora', 'Hora', v.hora, { type: 'time', half: true })) +
      U.area('frase', 'Frase o mensaje', v.frase, { rows: 2, ph: 'Hay momentos que se esperan toda la vida...' }) +
      U.row(U.area('padres', 'Padres (uno por línea)', v.padres, { rows: 2 }) + U.area('padrinos', 'Padrinos (uno por línea)', v.padrinos, { rows: 2 })) +
      U.row(U.text('padresTitulo', 'Título de los padres (opcional)', v.padresTitulo, { half: true, ph: 'Con la bendición de' }) + U.text('padrinosTitulo', 'Título de los padrinos (opcional)', v.padrinosTitulo, { half: true, ph: 'Nuestros padrinos o Mis padrinos' })) +
      (isNew ? U.text('id', 'Enlace de la invitación', '', { ph: 'se crea solo con los nombres', hint: 'Solo minúsculas, números y guiones.' }) : ''), { icon: 'edit' }) +
    U.card('Fotos', '<div class="fg"></div>' +
      U.row(U.select('carrusel', 'Cómo se ven las fotos', v.carrusel || '', CARRUSELES) + U.text('fotosTitulo', 'Título de las fotos (opcional)', v.fotosTitulo, { ph: 'Nuestra historia' })), { icon: 'image' }) +
    U.card('Música', U.text('musica', 'Música de fondo', v.musica, { ph: 'Enlace de Google Drive de un MP3', hint: 'Sube la canción (MP3) a Drive, compártela con cualquier persona con el enlace y pégala aquí.' }), { icon: 'music' }) +
    U.card('Lugares e itinerario', U.repeater('lugares', v.lugares || [], [['tipo', 'Tipo (Ceremonia, Recepción)'], ['hora', 'Hora', 'time'], ['nombre', 'Nombre del lugar'], ['direccion', 'Dirección'], ['mapa', 'Enlace de Google Maps (opcional)']], { label: 'Lugares', add: 'Agregar lugar' }) +
      U.repeater('itinerario', v.itinerario || [], [['hora', 'Hora', 'time'], ['texto', 'Actividad']], { label: 'Itinerario (opcional)', add: 'Agregar actividad' }), { icon: 'pin' }) +
    U.card('Vestimenta y regalos', U.row(U.text('vestimenta', 'Código de vestimenta', v.vestimenta, { ph: 'Formal, Etiqueta, Casual...' }) + U.text('vestimentaNota', 'Nota', v.vestimentaNota, { ph: 'Reservamos el blanco para la novia' })) +
      '<div class="af"><label class="lbl" for="invColores">Colores sugeridos (opcional)</label><div class="color-row"><input class="field" id="invColores" name="colores" value="' + esc((v.colores || []).join(', ')) + '" placeholder="#c9b79c, #7d8a6a"><input type="color" aria-label="Elegir color" value="#c9b79c"><button type="button" class="btn btn-ghost btn-sm" data-color>' + ic('plus') + 'Agregar</button></div><div class="swatch-prev"></div></div>' +
      U.area('rgTexto', 'Mensaje de regalos', rg.texto, { rows: 2, ph: 'Tu presencia es nuestro mejor regalo...' }) +
      U.repeater('enlaces', rg.enlaces || [], [['nombre', 'Tienda (Liverpool, Amazon...)'], ['url', 'Enlace de la mesa de regalos']], { label: 'Mesas de regalos', add: 'Agregar mesa' }) +
      U.row(U.text('bkTitular', 'Titular de la cuenta', bk.titular) + U.text('bkBanco', 'Banco', bk.banco)) + U.row(U.text('bkClabe', 'CLABE', bk.clabe) + U.text('bkCuenta', 'Cuenta o tarjeta', bk.cuenta)), { icon: 'gift' }) +
    U.card('Confirmación y fotos de invitados', U.check('rsvpActivo', 'Pedir confirmación de asistencia', rv.activo !== false) +
      U.row(U.text('rsvpLimite', 'Confirmar antes del', rv.limite, { type: 'date', half: true }) + U.text('rsvpMax', 'Máximo de personas por respuesta', rv.maxPersonas || 4, { type: 'number', min: 1, half: true })) +
      U.text('rsvpWa', 'WhatsApp de los anfitriones (opcional)', rv.whatsapp, { ph: '10 dígitos', hint: 'Al confirmar, el invitado también puede avisarles por WhatsApp.' }) +
      U.row(U.text('hashtag', 'Hashtag', v.hashtag, { ph: '#AnaYLuis2027' }) + U.select('eventoFotos', 'Álbum de fotos con QR', v.eventoFotos || '', [['', 'Ninguno']].concat(eventos.map((e) => [e._id, e.titulo || e._id])))) +
      U.area('mensajeWa', 'Mensaje para enviar la invitación por WhatsApp', v.mensajeWa || 'Hola {nombre}, con mucho cariño te compartimos nuestra invitación:', { rows: 2, hint: '{nombre} se cambia por el nombre de cada invitado. El enlace se agrega al final.' }), { icon: 'check' }) +
    (isNew ? '' : '<div class="inv-guests"></div>') +
    '<div class="adm-save"><button type="submit" class="btn btn-jewel" data-save>' + ic('check') + 'Guardar invitación</button>' +
    (isNew ? '' : '<button type="button" class="btn btn-danger btn-sm" data-del>' + ic('trash') + 'Eliminar</button>') + '</div></form>';

  const form = $('.adm-form', A.main);
  const f = (n) => form.elements[n];
  U.wireRepeaters(form);
  $('[data-back]', A.main).onclick = () => invitaciones(A);
  // Diseno: colores que tiene y opciones que le tocan
  let color = v.color || '', elegido = !isNew;
  const plantilla = () => (form.querySelector('input[name="plantilla"]:checked') || {}).value || 'champana';
  const muestraUrl = (d, c) => pageUrl('inv=' + d.m + '&p=' + c);
  // Disenos segun el tipo de evento: primero los que son de ese evento. El que ya esta elegido siempre se ve.
  let filtro = '', filtroAMano = false;
  const filtra = (ev) => {
    filtro = ev; const l = ev ? disenosDe(ev) : DISENOS, sel = plantilla();
    $$('[data-dev]', form).forEach((b) => b.setAttribute('aria-pressed', b.dataset.dev === ev));
    $$('.dis-pick label', form).forEach((n) => { const k = l.findIndex((d) => d.id === n.dataset.d); n.hidden = k < 0 && n.dataset.d !== sel; n.style.order = k < 0 ? -1 : k; n.classList.toggle('ajeno', !!ev && k >= 0 && esDe(l[k], ev) > 0); });
  };
  $$('[data-dev]', form).forEach((b) => { b.onclick = () => { filtroAMano = true; filtra(b.dataset.dev); }; });
  const pintaDiseno = () => {
    const d = disenoDe(plantilla());
    $('[data-nuevo]', form).hidden = !d; $('[data-clasico]', form).hidden = !!d;
    if (!d) return;
    const c = colorDe(d, color)[0];
    $('.dis-op', form).innerHTML = '<p class="lbl">Color</p><div class="col-pick" role="radiogroup" aria-label="Color">' + d.colores.map((x) => '<label><input type="radio" name="color" value="' + x[0] + '"' + (x[0] === c ? ' checked' : '') + '><span><i style="background:linear-gradient(135deg,' + x[2] + ' 50%,' + x[3] + ' 50%)"></i>' + esc(x[1]) + '</span></label>').join('') + '</div>' +
      '<p class="af-hint">' + esc(d.nota) + '. <a href="' + esc(muestraUrl(d, c)) + '" target="_blank" rel="noopener">Ver la muestra</a></p>';
  };
  $$('input[name="plantilla"]', form).forEach((r) => { r.addEventListener('change', () => { elegido = true; color = ''; pintaDiseno(); }); });
  $('.dis-op', form).addEventListener('change', (e) => { if (e.target.name !== 'color') return; color = e.target.value; $('.dis-op a', form).href = muestraUrl(disenoDe(plantilla()), color); });
  pintaDiseno();
  filtra(eventoDe(v.titulo) || (disenoDe(v.plantilla) ? eventoPropio(disenoDe(v.plantilla)) : ''));
  const propone = () => {
    const ev = eventoDe(f('titulo').value); if (ev && !filtroAMano && ev !== filtro) filtra(ev);
    if (elegido) return;
    const x = PROPUESTA.find((q) => q[0].test(f('titulo').value)), r = x && form.querySelector('input[name="plantilla"][value="' + x[1] + '"]');
    if (r && !r.checked) { r.checked = true; color = ''; pintaDiseno(); filtra(filtro); }
  };
  f('titulo').addEventListener('input', propone); f('titulo').addEventListener('change', propone);
  // Fotos
  const G = gestor(A, $('.fg', form), { fotos: v.fotos, portada: v.portada, sinPortada: v.sinPortada, max: MAX_FOTOS, conPortada: true });
  // Colores
  const paintColors = () => { $('.swatch-prev', form).innerHTML = f('colores').value.split(',').map((c) => c.trim()).filter((c) => /^#[0-9a-f]{3,8}$/i.test(c)).map((c) => '<span style="background:' + c + '"></span>').join(''); };
  f('colores').addEventListener('input', paintColors); paintColors();
  $('[data-color]', form).onclick = () => { const c = $('input[type="color"]', form).value; const cur = f('colores').value.trim(); f('colores').value = cur ? cur + ', ' + c : c; paintColors(); };
  // Compartir / eliminar
  const sb = $('[data-share]', A.main); if (sb) sb.onclick = () => shareInv(A, id, v);
  const db = $('[data-del]', form);
  if (db) db.onclick = async () => {
    if (!(await U.confirmBox('Eliminar invitación', 'Se borrarán la invitación, sus invitados y sus confirmaciones.', 'Eliminar', true))) return;
    try {
      const [gs, rs] = await Promise.all([A.api.query('invitados', 'inv', id), A.api.query('rsvp', 'inv', id)]);
      for (const g of gs) await A.api.del('invitados/' + g._id);
      for (const r of rs) await A.api.del('rsvp/' + r._id);
      await A.api.del('invitaciones/' + id);
      await C.saveTel(A, 'invitaciones', id, '').catch(() => {});
      toast('Invitación eliminada.'); invitaciones(A);
    } catch (er) { toast(U.errMsg(er), 5000); }
  };
  // Guardar
  form.onsubmit = async (e) => {
    e.preventDefault();
    const d = U.read(form);
    d.plantilla = plantilla();
    if (!d.nombres) { toast('Escribe los nombres.'); f('nombres').focus(); return; }
    // Si ya puso el WhatsApp de los anfitriones, ese sirve para enviarle la invitacion
    if (!(await C.checkTel(U, f('tel'), isNew && !MN.util.digits(d.rsvpWa)))) return;
    let newId = id;
    if (isNew) {
      newId = slugify(d.id || '') || (slugify(d.nombres).slice(0, 28).replace(/-+$/, '') + '-' + randomId(4));
      if (!/^[a-z0-9][a-z0-9-]{2,60}$/.test(newId)) { toast('El enlace debe tener al menos 3 letras o números.'); return; }
      if (/^muestra/.test(newId)) { toast('Los enlaces que empiezan con “muestra” están reservados para las invitaciones de muestra. Elige otro.'); return; }
    }
    const btn = $('[data-save]', form); U.busy(btn, true);
    try {
      if (isNew && (await A.api.exists('invitaciones/' + newId))) { U.busy(btn, false); toast('Ese enlace ya existe. Elige otro.'); return; }
      const out = Object.assign({}, v, {
        plantilla: d.plantilla, color: disenoDe(d.plantilla) ? d.color || '' : '', carrusel: d.carrusel, sello: d.sello, fotosTitulo: d.fotosTitulo, sinPortada: G.sin, sobre: d.sobre, publicada: d.publicada, titulo: d.titulo, nombres: d.nombres, fecha: d.fecha, hora: d.hora, frase: d.frase,
        adorno: d.adorno, padres: d.padres, padrinos: d.padrinos, padresTitulo: d.padresTitulo, padrinosTitulo: d.padrinosTitulo, portada: G.portada, fotos: G.fotos.slice(0, MAX_FOTOS), musica: d.musica,
        lugares: U.readRepeater(form, 'lugares').map((l) => Object.assign(l, { mapa: fixUrl(l.mapa) })), itinerario: U.readRepeater(form, 'itinerario'),
        vestimenta: d.vestimenta, vestimentaNota: d.vestimentaNota, colores: d.colores.split(',').map((c) => c.trim()).filter((c) => /^#[0-9a-f]{3,8}$/i.test(c)).slice(0, 6),
        regalos: { texto: d.rgTexto, enlaces: U.readRepeater(form, 'enlaces').map((x) => Object.assign(x, { url: fixUrl(x.url) })).filter((x) => x.url), banco: { titular: d.bkTitular, banco: d.bkBanco, clabe: d.bkClabe.replace(/\s/g, ''), cuenta: d.bkCuenta } },
        rsvp: { activo: d.rsvpActivo, limite: d.rsvpLimite, maxPersonas: Math.max(1, Math.min(20, d.rsvpMax || 4)), whatsapp: d.rsvpWa },
        hashtag: d.hashtag, eventoFotos: d.eventoFotos, mensajeWa: d.mensajeWa, creado: v.creado || Date.now(), actualizado: Date.now()
      });
      await A.api.set('invitaciones/' + newId, out);
      let telErr = null;
      try { await C.saveTel(A, 'invitaciones', newId, d.tel); } catch (er) { telErr = er; }
      U.busy(btn, false);
      A.setDirty(false); toast(telErr ? 'La invitación se guardó, pero no su WhatsApp: ' + U.errMsg(telErr) : 'Invitación guardada.', telErr ? 6000 : 3200);
      if (isNew) { await edit(A, newId); shareInv(A, newId, out); } else v = out;
    } catch (er) { U.busy(btn, false); toast(U.errMsg(er), 5000); }
  };
  if (!isNew) guests(A, id, v, $('.inv-guests', form));
}

async function shareInv(A, id, v) {
  const link = invLink(id), tel = telInv(id, v);
  const m = openModal({ title: 'Compartir invitación', html: '<p class="muted">Enlace general (para redes o grupos). Para enlaces con el nombre de cada invitado usa la sección Invitados.</p>' +
    '<div class="share-link"><code>' + esc(link) + '</code></div><div class="qr-box"></div>' +
    '<div class="modal-actions"><button type="button" class="btn btn-clear" data-copy>' + ic('copy') + 'Copiar</button>' +
    '<a class="btn ' + (tel ? 'btn-ghost' : 'btn-jewel') + '" target="_blank" rel="noopener" href="' + esc(waShare((v.titulo ? v.titulo + ' ' : '') + (v.nombres || '') + '\n' + link)) + '">' + ic('whatsapp') + (tel ? 'Compartir' : 'WhatsApp') + '</a>' +
    (tel ? '<a class="btn btn-jewel" target="_blank" rel="noopener" href="' + esc(waLink(tel, clientText(v, id))) + '">' + ic('whatsapp') + 'Enviar al cliente</a>' : '') + '</div>' });
  $('[data-copy]', m.body).onclick = async () => { toast((await copyText(link)) ? 'Enlace copiado.' : 'No se pudo copiar.'); };
  try { const qr = await MN.loadQr(); $('.qr-box', m.body).innerHTML = qr(link, { label: 'QR de la invitación' }); } catch (e) {}
}

// ---------- Invitados con enlace personal y confirmaciones ----------
async function guests(A, id, v, box) {
  const U = A.U;
  box.innerHTML = U.card('Invitados y confirmaciones', '<p class="muted">Cargando…</p>', { icon: 'users' });
  let gs, rs;
  try { [gs, rs] = await Promise.all([A.api.query('invitados', 'inv', id), A.api.query('rsvp', 'inv', id)]); } catch (e) { box.innerHTML = U.card('Invitados y confirmaciones', '<p class="muted">' + esc(U.errMsg(e)) + '</p>'); return; }
  gs.sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), 'es'));
  const resp = latest(rs);
  const byGuest = {}; resp.forEach((r) => { if (r.invitado) byGuest[r.invitado] = r; });
  const si = resp.filter((r) => r.asistira), no = resp.filter((r) => !r.asistira);
  const personas = si.reduce((a, r) => a + (r.personas || 1), 0);
  const pend = gs.filter((g) => !byGuest[g._id]).length;
  const pases = gs.reduce((a, g) => a + (+g.pases || 0), 0);
  const msgFor = (g) => String(v.mensajeWa || 'Hola {nombre}, con mucho cariño te compartimos nuestra invitación:').replace(/\{nombre\}/g, g.nombre) + '\n' + invLink(id, g._id);
  box.innerHTML = U.card('Invitados y confirmaciones',
    '<div class="act-row"><div class="act-n"><b>' + si.length + '</b><span>confirmaron</span></div><div class="act-n"><b>' + personas + '</b><span>personas</span></div><div class="act-n"><b>' + no.length + '</b><span>no asistirán</span></div><div class="act-n"><b>' + pend + '</b><span>sin respuesta</span></div></div>' +
    (gs.length ? '<p class="af-hint">' + plural(gs.length, 'invitado', 'invitados') + (pases ? ' · ' + plural(pases, 'pase', 'pases') + ' en total' : '') + '</p>' : '') +
    '<div class="g-add">' + U.area('nuevos', 'Agregar invitados (uno por línea)', '', { rows: 3, ph: 'Familia López, 4, mesa 3, 7221234567\nTia Rosa, 2', hint: 'Formato: nombre, pases, mesa, teléfono (todo menos el nombre es opcional).' }) +
    '<button type="button" class="btn btn-clear btn-sm" data-addg>' + ic('plus') + 'Agregar invitados</button></div>' +
    (gs.length ? '<ul class="g-list">' + gs.map((g) => {
      const r = byGuest[g._id];
      return '<li data-g="' + esc(g._id) + '"><div><b>' + esc(g.nombre) + '</b><small class="muted">' + [g.pases ? plural(+g.pases, 'pase', 'pases') : '', g.mesa ? 'Mesa ' + esc(g.mesa) : ''].filter(Boolean).join(' · ') + '</small></div>' +
        '<span class="pill ' + (r ? (r.asistira ? 'ok' : 'bad') : 'off') + '">' + (r ? (r.asistira ? 'Va (' + (r.personas || 1) + ')' : 'No va') : 'Pendiente') + '</span>' +
        '<div class="g-acts"><a class="icon-btn" target="_blank" rel="noopener" aria-label="Enviar por WhatsApp" href="' + esc(g.telefono ? waLink(g.telefono, msgFor(g)) : waShare(msgFor(g))) + '">' + ic('whatsapp') + '</a>' +
        '<button type="button" class="icon-btn" data-copyg aria-label="Copiar enlace">' + ic('copy') + '</button><button type="button" class="icon-btn" data-delg aria-label="Quitar">' + ic('trash') + '</button></div></li>';
    }).join('') + '</ul>' : '') +
    '<h4 class="g-sub">Respuestas</h4>' + (resp.length ? '<ul class="r-list">' + resp.sort((a, b) => (b.creado || 0) - (a.creado || 0)).map((r) => '<li><div><b>' + esc(r.nombre) + '</b><small class="muted">' + esc(fmtShort(r.creado)) + (r.mensaje ? ' · “' + esc(r.mensaje) + '”' : '') + '</small></div><span class="pill ' + (r.asistira ? 'ok' : 'bad') + '">' + (r.asistira ? plural(r.personas || 1, 'persona', 'personas') : 'No asistirá') + '</span></li>').join('') + '</ul>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-csv>' + ic('download') + 'Descargar lista (Excel)</button>' : '<p class="af-hint">Todavía no hay respuestas.</p>'), { icon: 'users' });
  $('[data-addg]', box).onclick = async (e) => {
    const btn = e.currentTarget;
    const rows = lines($('textarea[name="nuevos"]', box).value).map((l) => { const p = l.split(',').map((x) => x.trim()); return { nombre: p[0], pases: parseInt(p[1], 10) || 0, mesa: (p[2] || '').replace(/^mesa\s*/i, ''), telefono: (p[3] || '').replace(/[^\d+]/g, '') }; }).filter((g) => g.nombre);
    if (!rows.length) { toast('Escribe al menos un nombre.'); return; }
    U.busy(btn, true, 'Agregando…');
    try { for (const g of rows) await A.api.set('invitados/' + randomId(10), Object.assign({ inv: id, creado: Date.now() }, g)); toast('Se agregaron ' + plural(rows.length, 'invitado', 'invitados') + '.'); guests(A, id, v, box); }
    catch (er) { U.busy(btn, false); toast(U.errMsg(er), 5000); }
  };
  $$('[data-copyg]', box).forEach((b) => { b.onclick = async () => { toast((await copyText(invLink(id, b.closest('[data-g]').dataset.g))) ? 'Enlace personal copiado.' : 'No se pudo copiar.'); }; });
  $$('[data-delg]', box).forEach((b) => {
    b.onclick = async () => {
      const gid = b.closest('[data-g]').dataset.g, g = gs.find((x) => x._id === gid);
      if (!(await U.confirmBox('Quitar invitado', 'Se quitará a ' + (g ? g.nombre : '') + ' y su enlace dejará de funcionar.', 'Quitar', true))) return;
      try { await A.api.del('invitados/' + gid); guests(A, id, v, box); } catch (er) { toast(U.errMsg(er), 5000); }
    };
  });
  const csv = $('[data-csv]', box);
  if (csv) csv.onclick = () => {
    const q = (x) => '"' + String(x == null ? '' : x).replace(/"/g, '""') + '"';
    const rowsOut = [['Nombre', 'Asistira', 'Personas', 'Mesa', 'Mensaje', 'Fecha']].concat(resp.map((r) => { const g = gs.find((x) => x._id === r.invitado); return [r.nombre, r.asistira ? 'Si' : 'No', r.asistira ? r.personas || 1 : 0, g ? g.mesa || '' : '', r.mensaje || '', fmtShort(r.creado)]; }))
      .concat(gs.filter((g) => !byGuest[g._id]).map((g) => [g.nombre, 'Sin respuesta', '', g.mesa || '', '', '']));
    const blob = new Blob(['﻿' + rowsOut.map((r) => r.map(q).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'confirmaciones-' + id + '.csv'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000);
  };
}
