/**
 * Foto y Video Montenegro: fotos de invitados (codigo QR) en Google Drive.
 *
 * Como instalarlo (una sola vez):
 *  1. Entra a script.google.com con la cuenta de Google donde quieres guardar las fotos.
 *  2. Nuevo proyecto. Borra lo que aparece y pega TODO este codigo. Guarda.
 *  3. A la izquierda, en "Servicios", toca + y agrega "Drive API". Guarda.
 *  4. Implementar > Nueva implementacion > tipo "Aplicacion web".
 *     Ejecutar como: Yo.  Quien tiene acceso: Cualquier usuario.
 *  5. Autoriza los permisos (si dice "app no verificada": Configuracion avanzada > Ir al proyecto).
 *  6. Copia la URL que termina en /exec y pegala en el panel: Ajustes > Fotos de invitados.
 *
 * Las fotos quedan en la carpeta "Fotos de invitados (Montenegro)" de tu Drive, una
 * subcarpeta por evento. Las carpetas son privadas: solo tu puedes abrirlas. Cada foto o
 * video se comparte por separado (solo ver), porque asi lo puede mostrar la pagina.
 *
 * Si ya lo tenias instalado y quieres actualizarlo:
 *  1. Abre tu proyecto en script.google.com, borra el codigo anterior, pega este y guarda.
 *  2. Implementar > Administrar implementaciones > lapiz > Version: "Nueva version" > Implementar.
 *  La URL no cambia. Las carpetas que ya existian se cierran solas.
 */
var PROYECTO = 'monte-eb262';
var CLAVE_API = 'AIzaSyAJSdiQtL0m7xFjlEyosh3Rfbt2JpMrTzs';
var CARPETA_RAIZ = 'Fotos de invitados (Montenegro)';
var ZONA = 'America/Mexico_City';
var VERSION = 2;
var DOCS = 'https://firestore.googleapis.com/v1/projects/' + PROYECTO + '/databases/(default)/documents/';
var ARCHIVOS = 'https://www.googleapis.com/drive/v3/files';

function doGet(e) {
  var p = (e && e.parameter) || {};
  try {
    var a = p.action || 'ping';
    if (a === 'ping') return salida_({ ok: true, version: VERSION, drive: driveActivo_() });
    var ev = evento_(p.event, p.k);
    if (a === 'list') return salida_(listar_(p.event, ev));
    if (a === 'info') return salida_({ ok: true, count: listar_(p.event, ev).files.length });
    return salida_({ ok: false, error: 'accion' });
  } catch (err) {
    return salida_(fallo_(err));
  }
}

function doPost(e) {
  var b;
  try { b = JSON.parse(e.postData.contents); } catch (x) { return salida_({ ok: false, error: 'datos' }); }
  try {
    if (b.action === 'estado') return salida_(estado_(b));
    var ev = evento_(b.event, b.k);
    if ((b.action === 'upload' || b.action === 'start') && ev.activo === false) throw error_('cerrado');
    if (b.action === 'upload') return salida_(subir_(b, ev));
    if (b.action === 'start') return salida_(iniciar_(b, ev));
    if (b.action === 'chunk') return salida_(parte_(b, ev));
    if (b.action === 'hide') return salida_(ocultar_(b, ev));
    if (b.action === 'info') return salida_(info_(b, ev));
    return salida_({ ok: false, error: 'accion' });
  } catch (err) {
    return salida_(fallo_(err));
  }
}

// ---------- Utilidades ----------
function salida_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function error_(code, retry) { var e = new Error(code); e.code = code; e.retry = !!retry; return e; }
function fallo_(err) {
  if (err && err.code) return { ok: false, error: err.code, retry: !!err.retry };
  console.error(err && err.stack ? err.stack : err);
  return { ok: false, error: 'servidor', retry: true };
}
function valor_(v) {
  if (!v) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  return null;
}
function cabecera_(r, nombre) {
  var h = r.getAllHeaders ? r.getAllHeaders() : r.getHeaders();
  for (var k in h) if (k.toLowerCase() === nombre.toLowerCase()) return Array.isArray(h[k]) ? h[k][0] : h[k];
  return '';
}
function token_() { return { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }; }
function autor_(a) { return String(a || '').replace(/[\r\n\t<>"]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40); }
function nombre_(autor, original, tipo) {
  var ext = (String(original || '').match(/\.([A-Za-z0-9]{2,5})$/) || [])[1];
  if (!ext) ext = /png/.test(tipo) ? 'png' : /quicktime/.test(tipo) ? 'mov' : /video/.test(tipo) ? 'mp4' : 'jpg';
  var quien = autor_(autor).replace(/[^A-Za-z0-9 ]/g, '').replace(/ /g, '-').slice(0, 24) || 'invitado';
  return Utilities.formatDate(new Date(), ZONA, 'yyyyMMdd-HHmmss') + '_' + quien + '_' + Math.random().toString(36).slice(2, 6) + '.' + ext.toLowerCase();
}

// El evento se crea en el panel (coleccion "eventos" de Firebase); aqui solo se lee
function evento_(id, k) {
  id = String(id || '');
  if (!/^[A-Za-z0-9_-]{2,60}$/.test(id)) throw error_('evento');
  var cache = CacheService.getScriptCache();
  var raw = cache.get('ev_' + id), ev;
  if (raw) ev = JSON.parse(raw);
  else {
    var r = UrlFetchApp.fetch(DOCS + 'eventos/' + id + '?key=' + CLAVE_API, { muteHttpExceptions: true });
    if (r.getResponseCode() === 404) throw error_('evento');
    if (r.getResponseCode() !== 200) throw error_('ocupado', true);
    var f = JSON.parse(r.getContentText()).fields || {};
    ev = { clave: valor_(f.clave) || '', activo: valor_(f.activo) !== false, titulo: valor_(f.titulo) || id, maxVideoMB: Number(valor_(f.maxVideoMB)) || 300 };
    cache.put('ev_' + id, JSON.stringify(ev), 60);
  }
  if (!ev.clave || ev.clave !== String(k || '')) throw error_('evento');
  return ev;
}

function raiz_(props) {
  var id = props.getProperty('raiz');
  if (id) { try { var f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (x) {} }
  var it = DriveApp.getFoldersByName(CARPETA_RAIZ);
  var r = it.hasNext() ? it.next() : DriveApp.createFolder(CARPETA_RAIZ);
  props.setProperty('raiz', r.getId());
  return r;
}
function carpeta_(id, ev) {
  var props = PropertiesService.getScriptProperties();
  var buscar = function () {
    var fid = props.getProperty('carpeta_' + id);
    if (!fid) return null;
    try { var f = DriveApp.getFolderById(fid); return f.isTrashed() ? null : f; } catch (x) { return null; }
  };
  var f = buscar();
  if (f) { cerrar_(id, f, props); return f; }
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw error_('ocupado', true);
  try {
    f = buscar();
    if (f) return f;
    f = raiz_(props).createFolder((ev.titulo || id) + ' (' + id + ')');
    props.setProperty('carpeta_' + id, f.getId());
    props.setProperty('privada_' + id, '1');
    return f;
  } finally {
    lock.releaseLock();
  }
}

// Las carpetas de la version anterior se podian abrir con su enlace: se cierran una sola vez
function cerrar_(id, f, props) {
  if (props.getProperty('privada_' + id)) return;
  var cache = CacheService.getScriptCache();
  if (cache.get('cierra_' + id)) return;
  cache.put('cierra_' + id, '1', 600);   // si no se puede, se intenta otra vez en 10 minutos
  try {
    var url = ARCHIVOS + '/' + f.getId() + '/permissions', h = token_();
    var r = UrlFetchApp.fetch(url + '?fields=permissions(id,type)', { headers: h, muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) throw new Error(r.getResponseCode() + ' ' + r.getContentText());
    (JSON.parse(r.getContentText()).permissions || []).forEach(function (p) {
      if (p.type !== 'anyone') return;     // solo se quita "cualquier persona con el enlace"
      var c = UrlFetchApp.fetch(url + '/' + p.id, { method: 'delete', headers: h, muteHttpExceptions: true }).getResponseCode();
      if (c !== 204 && c !== 200 && c !== 404) throw new Error('quitar ' + c);
    });
    props.setProperty('privada_' + id, '1');
  } catch (x) { console.error('cerrar ' + x); }
}
// Deja ver cada archivo por separado (solo ver) y dice cuales quedaron listos
function abrir_(ids) {
  var ok = {}, h = token_();
  try {
    UrlFetchApp.fetchAll(ids.map(function (id) {
      return { url: ARCHIVOS + '/' + id + '/permissions?fields=id', method: 'post', contentType: 'application/json', payload: '{"role":"reader","type":"anyone"}', headers: h, muteHttpExceptions: true };
    })).forEach(function (r, i) {
      if (r.getResponseCode() === 200) ok[ids[i]] = true;
      else console.error('abrir ' + r.getResponseCode() + ' ' + r.getContentText());
    });
  } catch (x) { console.error('abrir ' + x); }
  return ok;
}

// ---------- Fotos (ya ajustadas en el telefono) ----------
function subir_(b, ev) {
  var tipo = String(b.type || 'image/jpeg');
  if (!/^image\//.test(tipo)) throw error_('tipo');
  var bytes = Utilities.base64Decode(String(b.data || ''));
  if (!bytes.length) throw error_('datos');
  if (bytes.length > 30 * 1024 * 1024) throw error_('grande');
  var file = carpeta_(b.event, ev).createFile(Utilities.newBlob(bytes, tipo, nombre_(b.author, b.name, tipo)));
  file.setDescription(autor_(b.author));
  abrir_([file.getId()]);
  CacheService.getScriptCache().remove('ls_' + b.event);
  return { ok: true, id: file.getId() };
}

// ---------- Videos: subida por partes (sesion reanudable de Google Drive) ----------
function iniciar_(b, ev) {
  var tipo = String(b.type || 'video/mp4');
  if (!/^video\//.test(tipo)) throw error_('tipo');
  var size = Number(b.size) || 0;
  if (size <= 0) throw error_('datos');
  if (size > ev.maxVideoMB * 1048576) throw error_('grande');
  var meta = { name: nombre_(b.author, b.name, tipo), parents: [carpeta_(b.event, ev).getId()], mimeType: tipo, description: autor_(b.author) };
  var h = token_();
  h['X-Upload-Content-Type'] = tipo;
  h['X-Upload-Content-Length'] = String(size);
  var r = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable', {
    method: 'post', contentType: 'application/json; charset=UTF-8', payload: JSON.stringify(meta), headers: h, muteHttpExceptions: true
  });
  var loc = r.getResponseCode() === 200 ? cabecera_(r, 'Location') : '';
  if (!loc) { console.error('inicio ' + r.getResponseCode() + ' ' + r.getContentText()); throw error_('ocupado', true); }
  var token = Utilities.getUuid();
  CacheService.getScriptCache().put('up_' + token, JSON.stringify({ u: loc, s: size, e: String(b.event) }), 21600);
  return { ok: true, upload: token };
}
function parte_(b, ev) {
  var raw = CacheService.getScriptCache().get('up_' + String(b.upload || ''));
  if (!raw) throw error_('sesion');
  var up = JSON.parse(raw);
  if (up.e !== String(b.event)) throw error_('sesion');
  var bytes = Utilities.base64Decode(String(b.data || ''));
  var off = Number(b.offset) || 0;
  if (!bytes.length || bytes.length > 9 * 1048576) throw error_('datos');
  var h = token_();
  h['Content-Range'] = 'bytes ' + off + '-' + (off + bytes.length - 1) + '/' + up.s;
  var r = UrlFetchApp.fetch(up.u, { method: 'put', contentType: 'application/octet-stream', payload: bytes, headers: h, muteHttpExceptions: true, followRedirects: false });
  var c = r.getResponseCode();
  if (c === 200 || c === 201) {
    var id = JSON.parse(r.getContentText()).id;
    abrir_([id]);
    CacheService.getScriptCache().remove('ls_' + b.event);
    return { ok: true, done: true, id: id };
  }
  if (c === 308) {
    var rg = cabecera_(r, 'Range');
    return { ok: true, done: false, next: rg ? Number(String(rg).split('-')[1]) + 1 : 0 };
  }
  if (c === 404 || c === 410) throw error_('sesion');
  console.error('parte ' + c + ' ' + r.getContentText());
  throw error_('ocupado', true);
}

// ---------- Album ----------
function listar_(id, ev) {
  var cache = CacheService.getScriptCache();
  var raw = cache.get('ls_' + id);
  if (raw) return JSON.parse(raw);
  var carpeta = carpeta_(id, ev);
  var files = [], cerrados = {}, pagina = '';
  do {
    var url = ARCHIVOS + '?pageSize=1000&orderBy=createdTime%20desc' +
      '&fields=nextPageToken,files(id,mimeType,createdTime,description,permissions(type),imageMediaMetadata(width,height,rotation),videoMediaMetadata(width,height))' +
      '&q=' + encodeURIComponent("'" + carpeta.getId() + "' in parents and trashed=false") + (pagina ? '&pageToken=' + encodeURIComponent(pagina) : '');
    var r = UrlFetchApp.fetch(url, { headers: token_(), muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) { console.error('lista ' + r.getResponseCode() + ' ' + r.getContentText()); throw error_('ocupado', true); }
    var d = JSON.parse(r.getContentText());
    (d.files || []).forEach(function (f) {
      if (!/^(image|video)\//.test(f.mimeType)) return;
      var o = { id: f.id, mime: f.mimeType, author: f.description || '', t: Date.parse(f.createdTime) };
      var m = f.imageMediaMetadata || f.videoMediaMetadata;
      if (m && m.width) { var rot = (m.rotation || 0) % 2; o.w = rot ? m.height : m.width; o.h = rot ? m.width : m.height; }
      if (f.permissions && !f.permissions.some(function (x) { return x.type === 'anyone'; })) cerrados[f.id] = true;
      files.push(o);
    });
    pagina = d.nextPageToken || '';
  } while (pagina && files.length < 5000);
  // Lo que todavia no se puede ver (recien subido, o de una carpeta que se acaba de cerrar) se abre aqui;
  // mientras tanto no sale en el album
  var faltan = Object.keys(cerrados);
  if (faltan.length) {
    var ya = {}, lock = LockService.getScriptLock();
    if (lock.tryLock(1)) {
      try {
        for (var i = 0, t0 = Date.now(); i < faltan.length && Date.now() - t0 < 8000; i += 25) {
          var o = abrir_(faltan.slice(i, i + 25));
          for (var k in o) ya[k] = true;
        }
      } finally { lock.releaseLock(); }
    }
    files = files.filter(function (o) { return !cerrados[o.id] || ya[o.id]; });
  }
  var res = { ok: true, files: files };
  var s = JSON.stringify(res);
  if (s.length < 95000) cache.put('ls_' + id, s, 8);
  return res;
}

// ---------- Solo para el administrador (sesion del panel) ----------
function esAdmin_(idToken) {
  if (!idToken) return false;
  var r = UrlFetchApp.fetch(DOCS + 'web_data/fvm_admin_index?mask.fieldPaths=updatedAt', { headers: { Authorization: 'Bearer ' + idToken }, muteHttpExceptions: true });
  // Las reglas solo dejan leer este documento al administrador: 200 (existe) o 404 (aun no existe).
  // Cualquier otra persona recibe 403.
  var c = r.getResponseCode();
  return c === 200 || c === 404;
}
function ocultar_(b, ev) {
  if (!esAdmin_(b.idToken)) throw error_('permiso');
  var f = DriveApp.getFileById(String(b.id || ''));
  var carpeta = carpeta_(b.event, ev).getId(), dentro = false, ps = f.getParents();
  while (ps.hasNext()) if (ps.next().getId() === carpeta) dentro = true;
  if (!dentro) throw error_('permiso');
  f.setTrashed(true);
  CacheService.getScriptCache().remove('ls_' + b.event);
  return { ok: true };
}
function info_(b, ev) {
  if (!esAdmin_(b.idToken)) throw error_('permiso');
  var f = carpeta_(b.event, ev);
  return { ok: true, folderUrl: f.getUrl(), privada: !!PropertiesService.getScriptProperties().getProperty('privada_' + b.event), count: listar_(b.event, ev).files.length };
}
function estado_(b) {
  if (!esAdmin_(b.idToken)) throw error_('permiso');
  var r = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/about?fields=storageQuota', { headers: token_(), muteHttpExceptions: true });
  var q = r.getResponseCode() === 200 ? JSON.parse(r.getContentText()).storageQuota || {} : {};
  return { ok: true, version: VERSION, usado: Number(q.usage) || 0, limite: Number(q.limit) || 0, carpeta: raiz_(PropertiesService.getScriptProperties()).getUrl() };
}
function driveActivo_() {
  try {
    var r = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/about?fields=kind', { headers: token_(), muteHttpExceptions: true });
    return r.getResponseCode() === 200;
  } catch (x) { return false; }
}

// Ejecutalo una vez desde el editor (boton Ejecutar) para autorizar los permisos
function probar() {
  console.log('Drive API activa: ' + driveActivo_());
  console.log('Carpeta: ' + raiz_(PropertiesService.getScriptProperties()).getUrl());
}
