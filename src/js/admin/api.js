// Sesion del administrador y acceso a Firebase con permisos (API REST, sin cargar el SDK).
const MN = window.MN;
const { FB, encodeFields, decodeFields, encodeValue } = MN.fs;
const { store } = MN.util;

const BASE = 'https://firestore.googleapis.com/v1/projects/' + FB.projectId + '/databases/(default)/documents';
const KS = 'mn_admin_v1';
let tok = null, exp = 0, sess = store.get(KS, null);

function authErr(msg) { const e = new Error(msg || 'sesion'); e.auth = true; return e; }
export function session() { return sess; }

export async function signIn(email, password) {
  const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=' + FB.apiKey, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password, returnSecureToken: true })
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw authErr((d.error && d.error.message) || 'ERROR');
  tok = d.idToken; exp = Date.now() + (Number(d.expiresIn || 3600) - 120) * 1000;
  sess = { r: d.refreshToken, uid: d.localId, email: d.email };
  store.set(KS, sess);
  return sess;
}
export function signOut() { tok = null; exp = 0; sess = null; store.del(KS); }
export async function resetPassword(email) {
  const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=' + FB.apiKey, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ requestType: 'PASSWORD_RESET', email })
  });
  if (!r.ok) throw new Error('reset');
}
export async function token() {
  if (tok && Date.now() < exp) return tok;
  if (!sess || !sess.r) throw authErr();
  const r = await fetch('https://securetoken.googleapis.com/v1/token?key=' + FB.apiKey, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(sess.r)
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) { if (r.status === 400 || r.status === 401 || r.status === 403) signOut(); throw authErr(); }
  tok = d.id_token; exp = Date.now() + (Number(d.expires_in || 3600) - 120) * 1000;
  if (d.refresh_token && d.refresh_token !== sess.r) { sess.r = d.refresh_token; store.set(KS, sess); }
  return tok;
}

async function call(method, path, body, query) {
  const t = await token();
  const r = await fetch(BASE + path + (query ? '?' + query : ''), {
    method, cache: 'no-store', headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined
  });
  if (r.status === 404 && method === 'GET') return null;
  const d = await r.json().catch(() => ({}));
  if (!r.ok) {
    const e = new Error((d.error && d.error.message) || 'HTTP ' + r.status); e.code = r.status;
    if (r.status === 401) { tok = null; e.auth = true; }
    throw e;
  }
  return d;
}
function fp(p) { return p.split('.').map((s) => (/^[A-Za-z_][A-Za-z_0-9]*$/.test(s) ? s : '`' + s.replace(/\\/g, '\\\\').replace(/`/g, '\\`') + '`')).join('.'); }
const masks = (name, paths) => paths.map((p) => name + '=' + encodeURIComponent(fp(p))).join('&');
const idOf = (doc) => doc.name.split('/').pop();

export async function get(path, fields) {
  const d = await call('GET', '/' + path, null, fields ? masks('mask.fieldPaths', fields) : '');
  return d ? decodeFields(d.fields || {}) : null;
}
// Reemplaza el documento completo
export async function set(path, data) { await call('PATCH', '/' + path, { fields: encodeFields(data) }); }
// Cambia solo los campos indicados (un campo en la lista que no viene en data se borra)
export async function merge(path, data, paths) { await call('PATCH', '/' + path, { fields: encodeFields(data) }, masks('updateMask.fieldPaths', paths || Object.keys(data))); }
export async function del(path) { await call('DELETE', '/' + path); }
export async function add(coll, data) { const d = await call('POST', '/' + coll, { fields: encodeFields(data) }); return idOf(d); }
export async function list(coll, fields) {
  const out = []; let pt = '';
  do {
    const q = 'pageSize=300' + (fields ? '&' + masks('mask.fieldPaths', fields) : '') + (pt ? '&pageToken=' + encodeURIComponent(pt) : '');
    const d = await call('GET', '/' + coll, null, q);
    ((d && d.documents) || []).forEach((doc) => out.push(Object.assign({ _id: idOf(doc) }, decodeFields(doc.fields || {}))));
    pt = (d && d.nextPageToken) || '';
  } while (pt);
  return out;
}
export async function query(coll, field, value) {
  const d = await call('POST', ':runQuery', { structuredQuery: { from: [{ collectionId: coll }], where: { fieldFilter: { field: { fieldPath: field }, op: 'EQUAL', value: encodeValue(value) } } } });
  return (d || []).filter((x) => x.document).map((x) => Object.assign({ _id: idOf(x.document) }, decodeFields(x.document.fields || {})));
}
export async function exists(path) { return !!(await call('GET', '/' + path, null, masks('mask.fieldPaths', ['_x']))); }

// ---------- Google Drive (carpetas compartidas, con la clave de la API) ----------
export async function driveList(folder, key) {
  const out = []; let pt = '';
  do {
    const url = 'https://www.googleapis.com/drive/v3/files?q=' + encodeURIComponent("'" + folder + "' in parents and trashed=false") +
      '&pageSize=1000&fields=nextPageToken,files(id,name,mimeType,imageMediaMetadata(width,height,rotation))&key=' + encodeURIComponent(key) + (pt ? '&pageToken=' + encodeURIComponent(pt) : '');
    const r = await fetch(url);
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error((d.error && d.error.message) || 'drive'); e.code = r.status; throw e; }
    (d.files || []).forEach((f) => out.push(f));
    pt = d.nextPageToken || '';
  } while (pt);
  return out.sort((a, b) => String(a.name).localeCompare(String(b.name), 'es', { numeric: true }));
}
const isImg = (f) => /^image\//.test(f.mimeType || '');
const isDir = (f) => f.mimeType === 'application/vnd.google-apps.folder';
// Orientacion y proporcion (ancho entre alto), ya con el giro de la camara
function forma(f) {
  const m = f.imageMediaMetadata; if (!m || !m.width || !m.height) return { orient: '' };
  const r = (m.rotation || 0) % 2 ? m.height / m.width : m.width / m.height;
  return { orient: r < 1 ? 'vertical' : 'horizontal', r };
}
// Fotos de una carpeta; cada subcarpeta se vuelve un grupo
export async function drivePhotos(folder, key) {
  const top = await driveList(folder, key);
  const photos = top.filter(isImg).map((f) => Object.assign({ src: '', driveId: f.id, name: f.name, set: 'General' }, forma(f)));
  for (const d of top.filter(isDir)) {
    const sub = await driveList(d.id, key);
    sub.filter(isImg).forEach((f) => photos.push(Object.assign({ src: '', driveId: f.id, name: f.name, set: d.name || 'General' }, forma(f))));
  }
  photos.forEach((p) => { p.src = 'https://lh3.googleusercontent.com/d/' + p.driveId + '=s1600'; });
  return photos;
}
export async function driveImages(folder, key) {
  return (await driveList(folder, key)).filter(isImg).map((f) => 'https://lh3.googleusercontent.com/d/' + f.id + '=s2400');
}

// ---------- Apps Script de las fotos de invitados ----------
export async function script(url, body) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
  const t = await r.text();
  try { return JSON.parse(t); } catch (e) { return { ok: false, error: 'respuesta' }; }
}
export async function scriptGet(url, params) {
  const r = await fetch(url + (url.indexOf('?') === -1 ? '?' : '&') + new URLSearchParams(params).toString(), { cache: 'no-store' });
  const t = await r.text();
  try { return JSON.parse(t); } catch (e) { return { ok: false, error: 'respuesta' }; }
}
