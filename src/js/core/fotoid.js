// Identificador de una foto que no depende de su lugar en la lista: su archivo de Drive o, si no es de Drive, una clave
// corta sacada de su enlace (sirve como nombre de campo en Firestore: sin puntos ni diagonales)
import { driveId } from './media.js';
export function fotoId(p) {
  const id = driveId(p); if (id) return id;
  let h = 5381; for (const c of String((p && p.src) || p || '')) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0;
  return 'u' + h.toString(36);
}
