// WhatsApp de cada cliente. Se guarda aparte, en web_data/fvm_contactos, que solo el administrador
// puede leer: las galerias, invitaciones y albumes se abren con su enlace y no deben llevar el numero.
const MN = window.MN;
const { digits, waLink, waShare } = MN.util;
const DOC = 'web_data/fvm_contactos';
let cache = null;

export async function load(A, force) {
  if (cache && !force) return cache;
  let d = null;
  try { d = await A.api.get(DOC); } catch (e) { if (e && e.auth) throw e; }
  cache = { clientes: (d && d.clientes) || {}, invitaciones: (d && d.invitaciones) || {}, eventos: (d && d.eventos) || {} };
  return cache;
}
export function telOf(kind, id) { return (cache && cache[kind] && cache[kind][id]) || ''; }

// Guarda (o borra, si viene vacio) solo el numero de ese cliente
export async function saveTel(A, kind, id, raw) {
  const t = digits(raw);
  if (t === telOf(kind, id)) return;
  const data = { updatedAt: Date.now() };
  data[kind] = {};
  if (t) data[kind][id] = t;
  await A.api.merge(DOC, data, [kind + '.' + id, 'updatedAt']);
  if (cache) { if (t) cache[kind][id] = t; else delete cache[kind][id]; }
}

// Vacio, 10 digitos (Mexico) o con lada de otro pais (de 11 a 15 digitos)
export function telOk(raw) { const n = digits(raw).length; return n === 0 || (n >= 10 && n <= 15); }
export function fmtTel(t) {
  t = digits(t);
  if (t.length === 10) return t.replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3');
  if (t.length === 12 && t.indexOf('52') === 0) return '+52 ' + fmtTel(t.slice(2));
  return t ? '+' + t : '';
}
// Con numero abre directo su chat; sin numero, WhatsApp pide elegir a quien enviarlo
export function waTo(tel, text) { return tel ? waLink(tel, text) : waShare(text); }

// Campo del formulario (el mismo en galerias, invitaciones y albumes)
export function telField(U, value, what) {
  return U.text('tel', 'WhatsApp del cliente', fmtTel(value), { type: 'tel', ph: '729 123 4567', max: 22, hint: 'Para enviarle ' + what + ' directo a su WhatsApp. Solo tú lo ves. Si es de otro país, escribe + y su lada.' });
}

// Al crear algo nuevo sin numero, se pregunta antes de guardar. Devuelve false si hay que corregirlo.
export async function checkTel(U, input, isNew) {
  if (!telOk(input.value)) { MN.util.toast('Revisa el WhatsApp: deben ser 10 dígitos.'); input.focus(); return false; }
  if (isNew && !digits(input.value)) {
    const go = await U.confirmBox('Falta su WhatsApp', 'Sin su número no podrás enviarle el enlace ni los avisos directo a su chat. Puedes agregarlo después.', 'Guardar sin número');
    if (!go) { input.focus(); return false; }
  }
  return true;
}
