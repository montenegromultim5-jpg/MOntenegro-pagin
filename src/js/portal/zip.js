// Descarga de fotos en un ZIP (sin pasar por Google Drive), en partes si es muy grande.
import { driveId, imgUrl } from '../core/media.js';
const { toast, loadScript } = window.MN.util;

const JSZIP = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
let running = null;

function safeName(s) { return String(s || 'Galeria').normalize('NFD').replace(/\p{M}/gu, '').replace(/[^A-Za-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 60) || 'Galeria'; }
function fileName(p, i) {
  let n = String(p.name || '').trim() || ('Foto_' + (i + 1) + '.jpg');
  n = n.replace(/[\\/:*?"<>|]+/g, '_');
  if (!/\.(jpe?g|png|heic|webp|tiff?)$/i.test(n)) n += '.jpg';
  return n;
}

async function fetchBlob(p, apiKey) {
  const id = driveId(p);
  const urls = [];
  if (id) {
    if (apiKey) urls.push('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id) + '?alt=media&key=' + encodeURIComponent(apiKey));
    urls.push('https://lh3.googleusercontent.com/d/' + id + '=s0');
  } else if (p.src) urls.push(imgUrl(p.src, 4096));
  for (const u of urls) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 90000);
    try {
      const r = await fetch(u, { mode: 'cors', credentials: 'omit', signal: ctrl.signal });
      clearTimeout(t);
      if (r.ok) { const b = await r.blob(); if (b.size > 1500 && !/text\/html/.test(b.type)) return b; }
    } catch (e) { clearTimeout(t); }
  }
  return null;
}

function saveBlob(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; a.rel = 'noopener';
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 60000);
}

export function isZipRunning() { return !!running; }
export function cancelZip() { if (running) running.cancel = true; }

// photos: lista de fotos; onProgress(texto, porcentaje)
export async function downloadZip(photos, baseName, apiKey, onProgress) {
  if (running) { cancelZip(); return; }
  if (!photos.length) { toast('No hay fotos para descargar.'); return; }
  const job = running = { cancel: false };
  try {
    onProgress('Preparando la descarga…', 0);
    await loadScript(JSZIP);
    const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && innerWidth < 1100);
    const LIMIT = (mobile ? 250 : 800) * 1024 * 1024;
    const multiSet = new Set(photos.map((p) => p.set || 'General')).size > 1;
    const base = safeName(baseName);
    let zip = new window.JSZip(), bytes = 0, inPart = 0, part = 1, done = 0, failed = 0, saved = 0, used = {};
    const total = photos.length;
    const flush = async (last) => {
      if (!inPart) return;
      onProgress('Armando el archivo' + (part > 1 || !last ? ' (parte ' + part + ')' : '') + '…', (done / total) * 100);
      const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE', streamFiles: true });
      saveBlob(blob, base + (part > 1 || !last ? '_parte' + part : '') + '.zip');
      saved++; zip = new window.JSZip(); bytes = 0; inPart = 0; used = {}; part++;
    };
    for (let i = 0; i < total && !job.cancel; i += 3) {
      const batch = photos.slice(i, i + 3);
      const blobs = await Promise.all(batch.map((p) => fetchBlob(p, apiKey)));
      for (let j = 0; j < batch.length; j++) {
        done++;
        const b = blobs[j];
        if (!b) { failed++; continue; }
        const folder = multiSet ? safeName(batch[j].set || 'General') + '/' : '';
        let n = folder + fileName(batch[j], i + j);
        if (used[n]) n = folder + (i + j + 1) + '_' + fileName(batch[j], i + j);
        used[n] = true;
        zip.file(n, b, { binary: true });
        bytes += b.size; inPart++;
        if (bytes >= LIMIT) await flush(false);
      }
      onProgress('Descargando ' + done + ' de ' + total + ' fotos', (done / total) * 100);
    }
    if (job.cancel) { onProgress('Descarga detenida.', null); return; }
    await flush(saved === 0);
    if (failed === total) onProgress('No se pudieron descargar desde aquí. Usa el botón de Google Drive.', 0);
    else onProgress('Listo: ' + (total - failed) + ' fotos' + (saved > 1 ? ' en ' + saved + ' archivos' : '') + (failed ? ' (' + failed + ' no se pudieron)' : '') + '.', 100);
  } catch (e) {
    onProgress('Ocurrió un error. Intenta por partes o usa Google Drive.', null);
  } finally {
    running = null;
  }
}

export async function downloadOne(p, apiKey) {
  toast('Descargando foto…', 1500);
  const b = await fetchBlob(p, apiKey);
  if (b) saveBlob(b, fileName(p, 0));
  else window.open(imgUrl(p, 0).replace(/=s0$/, '=s0'), '_blank', 'noopener');
}
