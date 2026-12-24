// Comprime un video en el mismo telefono antes de subirlo (WebCodecs).
// Es un archivo aparte (video.js): se descarga solo cuando un invitado elige un video.
// Usa Mediabunny, con licencia MPL-2.0: https://github.com/Vanilagy/mediabunny
import { Input, Output, Conversion, BlobSource, BufferTarget, Mp4OutputFormat, MP4, QTFF, WEBM, CustomVideoEncoder, EncodedPacket, VideoSample, registerEncoder } from 'mediabunny';

const de16 = (n) => Math.max(16, Math.round(n / 16) * 16);   // muchos telefonos solo aceptan medidas multiplos de 16
const SIN_AVANZAR = 25000;   // si el telefono se queda pasmado este tiempo, se sube el original
const AUDIO = 160000;        // el sonido se copia tal cual (bits por segundo, aproximado)

// Cada cuadro se entrega ya en la escala de color estandar de video (BT.709 limitada, 16 a 235). Si se entrega en RGB,
// algunos Android guardan la escala completa pero la etiquetan como limitada: en Google Drive el video se ve oscuro.
function aYuv(px, W, H, out) {
  let u = W * H, v = u + (u >> 2);
  for (let y = 0; y < H; y += 2) {
    let i = y * W, j = i + W;
    for (let x = 0; x < W; x += 2, i += 2, j += 2) {
      const p = px[i], q = px[i + 1], s = px[j], t = px[j + 1];   // rojo en los 8 bits bajos
      const r1 = p & 255, g1 = (p >> 8) & 255, b1 = (p >> 16) & 255, r2 = q & 255, g2 = (q >> 8) & 255, b2 = (q >> 16) & 255;
      const r3 = s & 255, g3 = (s >> 8) & 255, b3 = (s >> 16) & 255, r4 = t & 255, g4 = (t >> 8) & 255, b4 = (t >> 16) & 255;
      out[i] = (11966 * r1 + 40254 * g1 + 4064 * b1 + 1081344) >> 16;
      out[i + 1] = (11966 * r2 + 40254 * g2 + 4064 * b2 + 1081344) >> 16;
      out[j] = (11966 * r3 + 40254 * g3 + 4064 * b3 + 1081344) >> 16;
      out[j + 1] = (11966 * r4 + 40254 * g4 + 4064 * b4 + 1081344) >> 16;
      const r = r1 + r2 + r3 + r4, g = g1 + g2 + g3 + g4, b = b1 + b2 + b3 + b4;
      out[u++] = (-6596 * r - 22189 * g + 28785 * b + 33685504) >> 18;
      out[v++] = (28785 * r - 26145 * g - 2640 * b + 33685504) >> 18;
    }
  }
}
function colorEstandar(W, H) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d', { alpha: false, willReadFrequently: true }), yuv = new Uint8Array(W * H * 3 / 2);
  return (m) => {
    m.draw(x, 0, 0, W, H);
    aYuv(new Uint32Array(x.getImageData(0, 0, W, H).data.buffer), W, H, yuv);
    return new VideoSample(yuv, { format: 'I420', codedWidth: W, codedHeight: H, timestamp: m.timestamp, duration: m.duration,
      colorSpace: { primaries: 'bt709', transfer: 'bt709', matrix: 'bt709', fullRange: false } });
  };
}

// Muchos Android solo comprimen con el perfil basico de H.264 y la biblioteca pide el "High".
// Si el telefono no puede con ese, se usa el que si acepte.
let respaldo = null;
class Basico extends CustomVideoEncoder {
  static supports(codec) { return codec === 'avc' && !!respaldo; }
  init() {
    this.mal = null;
    this.enc = new VideoEncoder({ output: (c, m) => this.onPacket(EncodedPacket.fromEncodedChunk(c), m), error: (e) => { this.mal = e; this.onError(e); } });
    this.enc.configure(Object.assign({}, this.config, respaldo));
  }
  async encode(muestra, op) {
    const f = muestra.toVideoFrame();
    try { this.enc.encode(f, op); } finally { f.close(); }
    while (this.enc.encodeQueueSize > 3 && !this.mal) await new Promise((r) => setTimeout(r, 4));
    if (this.mal) throw this.mal;
  }
  flush() { return this.enc.flush(); }
  close() { if (this.enc.state !== 'closed') this.enc.close(); }
}
registerEncoder(Basico);
async function eligePerfil(width, height, bitrate) {
  const cuadros = width * height / 256, nivel = cuadros <= 3600 ? '1f' : cuadros <= 8192 ? '28' : '33';
  const sirve = async (codec, bitrateMode) => {
    try { return (await VideoEncoder.isConfigSupported({ codec: codec + nivel, width, height, bitrate, bitrateMode, avc: { format: 'avc' } })).supported; } catch (e) { return false; }
  };
  respaldo = null;
  if (await sirve('avc1.6400', 'variable')) return;
  for (const c of ['avc1.42e0', 'avc1.4200', 'avc1.4d00', 'avc1.6400']) {
    for (const m of ['variable', 'constant']) if (await sirve(c, m)) { respaldo = { codec: c + nivel, bitrateMode: m }; return; }
  }
}

// op: { lado: px del lado corto, tasa: bits por segundo, maximo: bytes, avance: fn(0..1) }
// Devuelve { blob, w, h, dur }, o null si este telefono no puede con ese video (entonces se sube el original).
// Si falla porque salieron de la pantalla, el error trae .oculta = true y conviene volver a intentarlo.
export async function comprime(file, op) {
  const input = new Input({ source: new BlobSource(file), formats: [MP4, QTFF, WEBM] });
  let conv = null, vigia = 0, oculta = document.visibilityState === 'hidden';
  const mira = () => { if (document.visibilityState === 'hidden') oculta = true; };
  document.addEventListener('visibilitychange', mira);
  try {
    const v = await input.getPrimaryVideoTrack();
    if (!v || !(await v.canDecode())) return null;
    const a = await input.getPrimaryAudioTrack();
    const w = await v.getDisplayWidth(), h = await v.getDisplayHeight();
    const dur = (await v.getDurationFromMetadata()) || (await v.computeDuration());
    if (!w || !h || !dur) return null;

    const f = Math.min(1, op.lado / Math.min(w, h));
    const W = de16(w * f), H = de16(h * f);
    // La tasa es para 16:9 al tamano pedido; si el video es mas chico, alcanza con menos
    let tasa = op.tasa * Math.min(1, Math.pow((W * H) / (op.lado * op.lado * 16 / 9), 0.8));
    if (op.maximo) tasa = Math.min(tasa, op.maximo * 0.88 * 8 / dur - AUDIO);
    if (tasa < 180000) return null;
    // Ya viene ligero (por ejemplo, un video de WhatsApp): se queda como esta
    if (f > 0.75 && file.size * 8 / dur < (tasa + AUDIO) * 1.35 && (!op.maximo || file.size <= op.maximo)) return { blob: file, w, h, dur, igual: true };

    await eligePerfil(W, H, Math.round(tasa));
    const video = { width: W, height: H, fit: 'cover', codec: 'avc', bitrate: Math.round(tasa), keyFrameInterval: 3, allowTransformationMetadata: false, forceTranscode: true,
      process: colorEstandar(W, H), processedWidth: W, processedHeight: H };
    const st = await v.computePacketStats(120).catch(() => null);
    if (st && st.averagePacketRate > 34) video.frameRate = 30;

    const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() });
    conv = await Conversion.init({ input, output, tracks: 'primary', video, showWarnings: false });
    const usa = (tipo) => conv.utilizedTracks.some((t) => t.type === tipo);
    if (!conv.isValid || !usa('video') || (a && !usa('audio'))) return null;

    let ultimo = Date.now();
    conv.onProgress = (p) => { ultimo = Date.now(); if (op.avance) op.avance(Math.min(1, p)); };
    vigia = setInterval(() => {
      if (document.visibilityState === 'hidden') ultimo = Date.now();
      else if (Date.now() - ultimo > SIN_AVANZAR) conv.cancel().catch(() => {});
    }, 1000);
    await conv.execute();

    const buf = output.target.buffer;
    if (!buf || buf.byteLength < 2000) return null;
    const blob = new Blob([buf], { type: 'video/mp4' });
    // Revision: el resultado tiene que durar lo mismo que el original
    const rev = new Input({ source: new BlobSource(blob), formats: [MP4] });
    let dur2 = 0;
    try { dur2 = await (await rev.getPrimaryVideoTrack()).computeDuration(); } finally { rev.dispose(); }
    if (Math.abs(dur2 - dur) > Math.max(1.5, dur * 0.08)) return null;
    if (blob.size > file.size * 0.92 && (!op.maximo || file.size <= op.maximo)) return { blob: file, w, h, dur, igual: true };
    return { blob, w: W, h: H, dur };
  } catch (e) {
    if (!oculta) return null;
    const x = new Error('comprimir'); x.oculta = true; throw x;
  } finally {
    clearInterval(vigia);
    document.removeEventListener('visibilitychange', mira);
    try { input.dispose(); } catch (e) { /* ya estaba cerrado */ }
  }
}

window.MN.mods.video = { comprime };
