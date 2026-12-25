// Firestore por su API REST: la pagina publica no carga el SDK de Firebase (unos 300 KB).
export const FB = {
  apiKey: 'AIzaSyAJSdiQtL0m7xFjlEyosh3Rfbt2JpMrTzs',
  authDomain: 'monte-eb262.firebaseapp.com',
  projectId: 'monte-eb262',
  storageBucket: 'monte-eb262.firebasestorage.app',
  messagingSenderId: '812663532268',
  appId: '1:812663532268:web:96392bf5f0475517c593c9'
};
const BASE = 'https://firestore.googleapis.com/v1/projects/' + FB.projectId + '/databases/(default)/documents';

export function decodeValue(v) {
  if (!v || typeof v !== 'object') return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('booleanValue' in v) return v.booleanValue;
  if ('nullValue' in v) return null;
  if ('timestampValue' in v) return Date.parse(v.timestampValue);
  if ('mapValue' in v) return decodeFields((v.mapValue && v.mapValue.fields) || {});
  if ('arrayValue' in v) return ((v.arrayValue && v.arrayValue.values) || []).map(decodeValue);
  if ('referenceValue' in v) return v.referenceValue;
  if ('geoPointValue' in v) return v.geoPointValue;
  if ('bytesValue' in v) return v.bytesValue;
  return null;
}
export function decodeFields(f) {
  const o = {};
  for (const k in f) o[k] = decodeValue(f[k]);
  return o;
}
export function encodeValue(x) {
  if (x === null || x === undefined) return { nullValue: null };
  if (typeof x === 'boolean') return { booleanValue: x };
  if (typeof x === 'number') return Number.isSafeInteger(x) ? { integerValue: String(x) } : { doubleValue: x };
  if (typeof x === 'string') return { stringValue: x };
  if (Array.isArray(x)) return { arrayValue: { values: x.map(encodeValue) } };
  if (typeof x === 'object') return { mapValue: { fields: encodeFields(x) } };
  return { nullValue: null };
}
export function encodeFields(o) {
  const f = {};
  for (const k in o) if (o[k] !== undefined) f[k] = encodeValue(o[k]);
  return f;
}
function fieldPath(p) {
  return p.split('.').map((s) => (/^[A-Za-z_][A-Za-z_0-9]*$/.test(s) ? s : '`' + s.replace(/`/g, '\\`') + '`')).join('.');
}

async function req(url, opts, tries) {
  tries = tries || 2;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, opts);
      if (r.status === 404) return { status: 404 };
      if (r.status === 403) { const e = new Error('permiso'); e.code = 403; throw e; }
      if (!r.ok) { if (i < tries - 1 && r.status >= 500) continue; const e = new Error('HTTP ' + r.status); e.code = r.status; throw e; }
      return { status: r.status, json: await r.json() };
    } catch (e) {
      if (e.code || i === tries - 1) throw e;
      await new Promise((ok) => setTimeout(ok, 600));
    }
  }
}

// Lee un documento; `fields` limita los campos (mascara) para no bajar todo
export async function getDoc(path, fields) {
  let url = BASE + '/' + path + '?key=' + FB.apiKey;
  (fields || []).forEach((f) => { url += '&mask.fieldPaths=' + encodeURIComponent(fieldPath(f)); });
  const r = await req(url, { cache: 'no-store' });
  if (r.status === 404) return null;
  return decodeFields((r.json && r.json.fields) || {});
}

// Actualiza solo los campos indicados (crea el documento si no existe)
export async function patchDoc(path, data, maskPaths) {
  let url = BASE + '/' + path + '?key=' + FB.apiKey;
  (maskPaths || Object.keys(data)).forEach((p) => { url += '&updateMask.fieldPaths=' + encodeURIComponent(fieldPath(p)); });
  const body = JSON.stringify({ fields: encodeFields(data) });
  // Al cerrar la pagina, lo ultimo que se marco alcanza a llegar
  const keepalive = document.visibilityState === 'hidden' && body.length < 15000;
  const r = await req(url, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body, keepalive }, 1);
  return r.json ? decodeFields(r.json.fields || {}) : null;
}

// Crea un documento con identificador automatico
export async function addDoc(collection, data) {
  const url = BASE + '/' + collection + '?key=' + FB.apiKey;
  const r = await req(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: encodeFields(data) }) }, 1);
  return r.json && r.json.name ? r.json.name.split('/').pop() : null;
}
