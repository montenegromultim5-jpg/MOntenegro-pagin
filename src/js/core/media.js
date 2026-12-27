// Fotos (Google Drive o enlaces), videos y su formato guardado.
export function driveId(p) {
  if (!p) return null;
  if (typeof p === 'object' && p.driveId) return p.driveId;
  const s = typeof p === 'string' ? p : (p.src || '');
  const m = s.match(/\/d\/([a-zA-Z0-9_-]{10,})/) || s.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  return m ? m[1] : null;
}
export function folderId(url) {
  if (!url) return '';
  const s = String(url).trim();
  const m = s.match(/\/folders\/([a-zA-Z0-9_-]+)/) || s.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (m) return m[1];
  return /^[a-zA-Z0-9_-]{18,}$/.test(s) ? s : '';
}

// Tamano en pixeles del lado mayor (Drive genera la version a la medida)
export function imgUrl(src, size) {
  size = size || 1200;
  if (!src) return '';
  if (typeof src === 'object') { const id = driveId(src), g = ((src.rot || 0) % 360 + 360) % 360; if (id) return 'https://lh3.googleusercontent.com/d/' + id + '=s' + size + (g % 90 === 0 && g ? '-r' + g : ''); src = src.src || ''; }
  if (src.indexOf('data:') === 0 || src.indexOf('blob:') === 0) return src;
  if (/\/folders\//.test(src)) return '';   // el enlace de una carpeta no es una foto
  const id = (/googleusercontent\.com\/d\//.test(src) || /drive\.google\.com/.test(src)) ? driveId(src) : null;
  if (id) return 'https://lh3.googleusercontent.com/d/' + id + '=s' + size;
  if (/googleusercontent\.com/.test(src) && /=s\d+/.test(src)) return src.replace(/=s\d+(-[a-z0-9-]+)?$/, '=s' + size);
  if (/images\.unsplash\.com/.test(src)) return src.replace(/([?&])w=\d+/, '$1w=' + size);
  return src;
}
export function imgOriginal(p) {
  const id = driveId(p);
  return id ? 'https://lh3.googleusercontent.com/d/' + id + '=s0' : imgUrl(p, 4096);
}
export function imgSrcset(src, sizes) {
  if (!src || (typeof src === 'string' && src.indexOf('data:') === 0)) return '';
  const id = driveId(src);
  if (!id && !(typeof src === 'string' && /googleusercontent|unsplash/.test(src))) return '';
  return (sizes || [480, 800, 1200, 1800]).map((s) => imgUrl(src, s) + ' ' + s + 'w').join(', ');
}

// Fotos de cliente: una linea por foto, separada por tabuladores (mismo formato que la pagina anterior, mas dos datos al final:
// 'x' si el fotografo la retiro y su proporcion si no es 3:2). Una foto retirada conserva su lugar porque las favoritas se
// guardan por posicion: si la lista se recorriera, los corazones quedarian en otras fotos
export function unpackPhotos(packed) {
  if (!packed || typeof packed !== 'string') return [];
  const out = [];
  packed.split('\n').forEach((ln) => {
    if (!ln) return;
    const parts = ln.split('\t');
    const raw = parts[0] || ''; if (!raw) return;
    const isDrive = raw.charAt(0) === '@';
    const id = isDrive ? raw.slice(1) : driveId(raw);
    const f = {
      src: isDrive ? 'https://lh3.googleusercontent.com/d/' + id + '=s1600' : raw,
      name: parts[1] || '', set: parts[2] || 'General', driveId: id || null,
      orient: parts[3] === 'v' ? 'vertical' : (parts[3] === 'h' ? 'horizontal' : ''),
      rot: parts[4] ? (parseInt(parts[4], 10) || 0) : 0
    };
    if (parts[5] === 'x') f.fuera = true;
    if (parseFloat(parts[6]) > 0) f.r = parseFloat(parts[6]);
    out.push(f);
  });
  return out;
}
export function packPhotos(photos) {
  if (!Array.isArray(photos) || !photos.length) return '';
  const clean = (s) => String(s || '').replace(/[\t\r\n]/g, ' ').trim();
  return photos.filter((p) => p && (p.src || p.driveId)).map((p) => {
    const id = driveId(p);
    const idOrUrl = id ? '@' + id : clean(p.src);
    const st = p.set && p.set !== 'General' ? clean(p.set) : '';
    const or = p.orient === 'vertical' ? 'v' : (p.orient === 'horizontal' ? 'h' : '');
    const rt = p.rot && parseInt(p.rot, 10) ? String(parseInt(p.rot, 10)) : '';
    const usual = or === 'v' ? 2 / 3 : 3 / 2, r = p.r > 0 && Math.abs(p.r / usual - 1) > .01 ? p.r.toFixed(3) : '';
    return [idOrUrl, clean(p.name), st, or, rt].concat(p.fuera || r ? [p.fuera ? 'x' : '', r] : []).join('\t');
  }).join('\n');
}

// ---------- Videos ----------
// Se guardan como codigo <iframe> o enlace; aqui se convierten a una direccion segura para insertar
export function embedSrc(raw) {
  if (!raw || typeof raw !== 'string') return '';
  let s = raw.trim();
  const m = s.match(/src\s*=\s*["']([^"']+)["']/i);
  if (/<iframe/i.test(s)) { if (!m) return ''; s = m[1]; }
  let id = s.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (id) return 'https://drive.google.com/file/d/' + id[1] + '/preview';
  id = s.match(/drive\.google\.com\/.*[?&]id=([a-zA-Z0-9_-]+)/);
  if (id) return 'https://drive.google.com/file/d/' + id[1] + '/preview';
  id = s.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|shorts\/|live\/|watch\?(?:.*&)?v=|v\/))([A-Za-z0-9_-]{6,})/);
  if (id) return 'https://www.youtube.com/embed/' + id[1] + '?rel=0&playsinline=1';
  id = s.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (id) return 'https://player.vimeo.com/video/' + id[1];
  if (/^https:\/\//.test(s)) return s;
  return '';
}
export function videoThumb(raw, big) {
  const src = embedSrc(raw);
  let m = src.match(/youtube\.com\/embed\/([A-Za-z0-9_-]+)/);
  if (m) return 'https://i.ytimg.com/vi/' + m[1] + '/' + (big ? 'maxresdefault' : 'hqdefault') + '.jpg';
  m = src.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (m) return 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w' + (big ? 1920 : 800);
  return '';
}
// Portada que el fotografo eligio para un video del portafolio, o '' si no eligio ninguna. No cuentan la foto generica
// que el panel anterior le ponia a todos (una camara, de Unsplash) ni la que sale sola del video: esa se pide de nuevo
export function videoCover(p) {
  const s = String((p && p.src) || '').trim(), v = String((p && p.videoUrl) || '').trim();
  if (!s || !v || /photo-1516035069371-29a1b244cc32|youtu|ytimg|vimeo\.com/.test(s)) return '';
  const id = driveId(s);
  return id && id === driveId(v) ? '' : s;
}
export function withAutoplay(src) {
  if (!src) return src;
  if (/youtube\.com\/embed\//.test(src) || /player\.vimeo\.com/.test(src)) return src + (src.indexOf('?') === -1 ? '?' : '&') + 'autoplay=1';
  return src;
}
export function clientVideos(c) {
  const list = [];
  if (!c || !c.hasVideo || !c.video) return list;
  const v = c.video;
  const tr = embedSrc(v.trailerId || '');
  if (tr) list.push({ key: 'trailer', isTrailer: true, title: (v.trailerTitle || '').trim() || 'Mini tráiler', src: tr, raw: v.trailerId });
  const full = embedSrc(v.youtubeId || '');
  if (full) list.push({ key: 'full', isTrailer: false, title: (v.title || '').trim() || 'Película completa', src: full, raw: v.youtubeId });
  (Array.isArray(v.extraVideos) ? v.extraVideos : []).forEach((ev, i) => {
    const s = ev && embedSrc(ev.url || '');
    if (s) list.push({ key: 'extra_' + i, isTrailer: false, title: (ev.title || '').trim() || 'Video ' + (i + 1), src: s, raw: ev.url });
  });
  return list;
}
export function iframeHtmlFor(raw) {
  // Formato que entiende tambien la pagina anterior
  const src = embedSrc(raw);
  if (!src) return '';
  return '<iframe src="' + src + '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen width="100%" height="100%" frameborder="0"></iframe>';
}
export function directVideoDownload(raw) {
  if (!raw) return '';
  const id = driveId(raw);
  if (id && /drive\.google\.com/.test(raw)) return 'https://drive.google.com/uc?export=download&id=' + id;
  return raw;
}
