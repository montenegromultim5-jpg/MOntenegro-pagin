// Pagina publica: se dibuja con los datos de Firebase (y con la copia local mientras llegan).
import { $, $$, esc, waLink, onVisible, params, store, toast, plural } from '../core/util.js';
import { ic } from '../core/icons.js';
import { imgUrl, imgSrcset, embedSrc, videoThumb, videoCover, withAutoplay, folderId } from '../core/media.js';
import { openModal, lightbox } from '../core/ui.js';
import { getDoc } from '../core/fsrest.js';
import { installButtonHtml, wireInstallButtons } from '../core/pwa.js';

let S = null;
let portFilter = 'Todos', portShown = 12;
const PALETAS = ['noche', 'cafe', 'esmeralda', 'vino', 'clasico'];

export function renderSite(site, stage) {
  S = site;
  const s = site.settings;
  document.documentElement.dataset.paleta = PALETAS.indexOf(s.paleta) !== -1 ? s.paleta : 'noche';
  renderHero(s);
  renderContact(s);
  renderServices(site.services);
  renderTestimonials(site.testimonials);
  renderDigital(s);
  if (site.portfolio) renderPortfolio(site.portfolio);
  const firstPhoto = (site.portfolio || []).find((p) => p.type !== 'video' && p.src);
  const st = s.studioImage || (firstPhoto && firstPhoto.src) || s.heroImage;
  const im = $('#studioImg');
  if (im) {
    im.closest('figure').hidden = !st;
    if (st && im.dataset.src !== st) { im.dataset.src = st; const ss = imgSrcset(st, [600, 900, 1200]); if (ss) { im.srcset = ss; im.sizes = '(max-width: 900px) 100vw, 50vw'; } im.src = imgUrl(st, 1200); }
  }
  document.body.classList.toggle('site-ready', true);
  if (stage !== 'cache') store.set('mn_site_seen', Date.now());
}

function quoteMsg(extra) {
  return 'Hola, vi su página y me gustaría cotizar' + (extra ? ' ' + extra : ' una fecha') + '.';
}

function renderHero(s) {
  const title = $('#heroTitle');
  const parts = String(s.heroTitle || '').split('|');
  if (title) title.innerHTML = esc(parts[0].trim()) + (parts[1] ? '<br><em>' + esc(parts[1].trim()) + '</em>' : '');
  const d = $('#heroDesc'); if (d) d.textContent = s.heroDesc || '';
  const img = $('#heroImg');
  if (img && s.heroImage && img.dataset.src !== s.heroImage) {
    img.dataset.src = s.heroImage;
    const ss = imgSrcset(s.heroImage, [800, 1280, 1920, 2560]);
    if (ss) { img.srcset = ss; img.sizes = '100vw'; }
    img.src = imgUrl(s.heroImage, 1920);
  }
  const q = $('#heroQuote'); if (q) q.href = waLink(s.waNumber, quoteMsg());
}

function renderContact(s) {
  const wa = waLink(s.waNumber, 'Hola, me gustaría información.');
  $$('[data-wa]').forEach((a) => { a.href = wa; });
  const list = $('#contactList');
  if (list) {
    let h = '';
    if (s.phone) h += '<li><span class="ci">' + ic('phone') + '</span><a href="tel:' + esc(String(s.phoneRaw || s.phone).replace(/\D/g, '')) + '">' + esc(s.phone) + '</a></li>';
    if (s.waNumber) h += '<li><span class="ci">' + ic('whatsapp') + '</span><a href="' + esc(wa) + '" target="_blank" rel="noopener">WhatsApp</a></li>';
    if (s.address) h += '<li><span class="ci">' + ic('pin') + '</span><span>' + esc(s.address) + '</span></li>';
    if (s.hours) h += '<li><span class="ci">' + ic('clock') + '</span><span>' + esc(s.hours) + '</span></li>';
    if (s.facebook) h += '<li><span class="ci">' + ic('facebook') + '</span><a href="' + esc(s.facebook) + '" target="_blank" rel="noopener">Facebook</a></li>';
    if (s.instagram) h += '<li><span class="ci">' + ic('instagram') + '</span><a href="' + esc(s.instagram) + '" target="_blank" rel="noopener">Instagram</a></li>';
    list.innerHTML = h;
  }
  $$('[data-address]').forEach((n) => { n.textContent = s.address || ''; });
  const dirs = $('#mapDirections');
  if (dirs) dirs.href = mapsLink(s);
  const mapBox = $('#mapBox');
  if (mapBox && !mapBox.dataset.ready) {
    mapBox.dataset.ready = '1';
    onVisible(mapBox, () => {
      const f = document.createElement('iframe');
      f.title = 'Mapa del estudio'; f.loading = 'lazy'; f.referrerPolicy = 'no-referrer-when-downgrade';
      f.src = mapEmbed(S.settings);
      mapBox.appendChild(f);
    }, '400px');
  }
  const soc = $('#footSocial');
  if (soc) soc.innerHTML = (s.facebook ? '<a class="icon-btn" href="' + esc(s.facebook) + '" target="_blank" rel="noopener" aria-label="Facebook">' + ic('facebook') + '</a>' : '') +
    (s.instagram ? '<a class="icon-btn" href="' + esc(s.instagram) + '" target="_blank" rel="noopener" aria-label="Instagram">' + ic('instagram') + '</a>' : '') +
    '<a class="icon-btn" data-wa href="' + esc(wa) + '" target="_blank" rel="noopener" aria-label="WhatsApp">' + ic('whatsapp') + '</a>';
}

// Ubicacion: coordenadas, enlace de Google Maps o codigo iframe (como en la pagina anterior)
function coordsOf(raw) {
  const s = String(raw || '');
  let m = s.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/); if (m) return m[1] + ',' + m[2];
  m = s.match(/^\s*(-?\d{1,2}\.\d{3,})\s*,\s*(-?\d{1,3}\.\d{3,})\s*$/); if (m) return m[1] + ',' + m[2];
  m = s.match(/[?&](?:q|query|ll)=(-?\d{1,2}\.\d{3,})\s*(?:,|%2C)\s*(-?\d{1,3}\.\d{3,})/i); if (m) return m[1] + ',' + m[2];
  m = s.match(/!2d(-?\d+\.\d+)!3d(-?\d+\.\d+)/); if (m) return m[2] + ',' + m[1];
  m = s.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/); if (m) return m[1] + ',' + m[2];
  return null;
}
function rawMap(s) {
  let r = String(s.mapRawInput || s.mapEmbed || '').trim();
  if (/<iframe/i.test(r)) { const m = r.match(/src\s*=\s*["']([^"']+)["']/i); r = m ? m[1] : ''; }
  if (/%3Ciframe/i.test(r)) r = '';
  return r;
}
function mapEmbed(s) {
  const r = rawMap(s);
  if (/^https:\/\/(www\.)?google\.[a-z.]+\/maps\/embed/.test(r)) return r;
  const c = coordsOf(r);
  const q = c || (r && !/^https?:/.test(r) ? r : (s.address || 'Capulhuac de Mirafuentes'));
  return 'https://maps.google.com/maps?q=' + encodeURIComponent(q) + '&hl=es&z=' + (c ? 18 : 16) + '&output=embed';
}
function mapsLink(s) {
  const r = rawMap(s);
  if (/^https?:\/\//.test(r) && !/\/maps\/embed|output=embed/.test(r)) return r;
  const c = coordsOf(r);
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(c || s.address || 'Capulhuac de Mirafuentes');
}

// ---------- Portafolio ----------
function renderPortfolio(list) {
  const photos = list.filter((p) => p.type !== 'video' && p.src);
  const vids = list.filter((p) => p.type === 'video' && (p.videoUrl || p.src));
  const labels = ['Todos'].concat(Array.from(new Set(photos.map((p) => (p.label || '').trim()).filter(Boolean))));
  if (labels.indexOf(portFilter) === -1) portFilter = 'Todos';
  const seg = $('#portFilters');
  if (seg) {
    seg.innerHTML = labels.length > 2 ? labels.map((l) => '<button type="button" role="tab" aria-selected="' + (l === portFilter) + '" class="seg-btn' + (l === portFilter ? ' on' : '') + '" data-l="' + esc(l) + '">' + esc(l) + '</button>').join('') : '';
    seg.hidden = labels.length <= 2;
    $$('.seg-btn', seg).forEach((b) => { b.onclick = () => { portFilter = b.dataset.l; portShown = 12; renderPortfolio(S.portfolio); }; });
  }
  const shown = photos.filter((p) => portFilter === 'Todos' || (p.label || '').trim() === portFilter);
  const grid = $('#portGrid');
  if (grid) {
    grid.innerHTML = shown.slice(0, portShown).map((p, i) => {
      const ss = imgSrcset(p.src, [400, 700, 1000]);
      return '<button type="button" class="pf-item" data-i="' + i + '" aria-label="Ver foto' + (p.label ? ' de ' + esc(p.label) : '') + '">' +
        '<img loading="lazy" decoding="async" alt="' + esc(p.label || 'Fotografía de Montenegro') + '" src="' + esc(imgUrl(p.src, 900)) + '"' + (ss ? ' srcset="' + esc(ss) + '" sizes="(max-width: 700px) 50vw, 33vw"' : '') + '>' +
        (p.label ? '<span class="chip pf-label">' + esc(p.label) + '</span>' : '') + '</button>';
    }).join('');
    $$('.pf-item', grid).forEach((b) => {
      b.onclick = () => lightbox(shown.map((p) => ({ src: imgUrl(p.src, 2000), alt: p.label || '', caption: p.label || '' })), +b.dataset.i, { label: 'Portafolio' });
    });
    if (!shown.length) grid.innerHTML = '<p class="muted">Muy pronto compartiremos aquí nuestro trabajo más reciente.</p>';
  }
  const more = $('#portMore');
  if (more) {
    const rest = shown.length - portShown;
    more.hidden = rest <= 0;
    more.innerHTML = '<button type="button" class="btn btn-clear">Ver más fotos <span class="muted">(' + rest + ')</span></button>';
    more.firstChild.onclick = () => { portShown += 12; renderPortfolio(S.portfolio); };
  }
  renderVideos(vids);
}

// ---------- Videos ----------
// Cada tarjeta ensena una imagen del propio video (o la portada que eligio el fotografo) y se reproduce ahi mismo al tocarla
function videoFrame(v, autoplay) {
  const f = document.createElement('iframe');
  f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.allowFullscreen = true; f.title = v.label || 'Video';
  if (!autoplay) f.loading = 'lazy';
  f.src = autoplay ? withAutoplay(v.src) : v.src;
  return f;
}
let vidSig = '';
function renderVideos(vids) {
  const vs = $('#videos'), vg = $('#videoGrid');
  if (!vs || !vg) return;
  const items = vids.map((v) => {
    const raw = v.videoUrl || v.src, own = videoCover(v);
    return { src: embedSrc(raw), covers: [own && imgUrl(own, 1280), videoThumb(raw, true), videoThumb(raw)].filter(Boolean), label: (v.label || '').trim() };
  }).filter((v) => v.src);
  // Al filtrar las fotos o llegar datos nuevos no se vuelve a dibujar lo mismo: cortaria el video que se esta viendo
  const sig = JSON.stringify(items);
  if (sig === vidSig) return;
  vidSig = sig;
  vs.hidden = !items.length;
  vg.innerHTML = items.map((v, i) => '<div class="vid-card glass"><button type="button" class="vid-poster" data-i="' + i + '" aria-label="Reproducir video' + (v.label ? ': ' + esc(v.label) : '') + '">' +
    (v.covers.length ? '<img loading="lazy" decoding="async" alt="" src="' + esc(v.covers[0]) + '">' : '') + '<span class="play-ring">' + ic('play') + '</span></button>' +
    (v.label ? '<p class="vid-cap">' + esc(v.label) + '</p>' : '') + '</div>').join('');
  $$('.vid-poster', vg).forEach((b) => {
    const v = items[+b.dataset.i], im = $('img', b);
    // Vimeo y otros no dan una imagen: se pone de una vez su reproductor, que ya trae la portada
    if (!im) { b.replaceWith(videoFrame(v)); return; }
    let n = 0;
    const next = () => { if (++n < v.covers.length) im.src = v.covers[n]; else im.hidden = true; };
    im.onerror = next;
    // YouTube contesta con un cuadrito gris de 120 px cuando no tiene la portada en ese tamano
    im.onload = () => { if (im.naturalWidth <= 120) next(); else im.classList.add('in'); };
    b.onclick = () => b.replaceWith(videoFrame(v, true));
  });
}

// ---------- Paquetes ----------
function sharedIds() { const p = params().get('paquetes'); return p ? p.split(',').map((x) => decodeURIComponent(x).trim()).filter(Boolean) : null; }
let showAllPkgs = false;
function renderServices(list) {
  const grid = $('#pkgGrid');
  if (!grid) return;
  const ids = sharedIds();
  const banner = $('#pkgShared');
  let shown = list;
  if (ids && ids.length && !showAllPkgs) {
    shown = list.filter((s) => ids.indexOf(s.id) !== -1);
    if (banner) {
      banner.hidden = !shown.length;
      banner.innerHTML = '<p><b>' + (shown.length === 1 ? 'Este es el paquete' : 'Estos son los paquetes') + ' que elegimos para ti.</b></p><button type="button" class="btn btn-clear btn-sm">Ver todos los paquetes</button>';
      banner.querySelector('button').onclick = () => { showAllPkgs = true; renderServices(S.services); };
    }
    if (!shown.length) shown = list;
  } else if (banner) banner.hidden = true;
  const featured = shown.filter((s) => s.isFeatured);
  let primary = (ids && !showAllPkgs) ? shown : (featured.length ? featured : shown.slice(0, 3));
  const rest = shown.filter((s) => primary.indexOf(s) === -1);
  const card = (s, k) => {
    const feats = (s.features || []).filter(Boolean);
    const badge = !ids && k === 0 && s.isFeatured;
    const hasSamples = (s.sampleCount > 0) || !!s.samplesFolder;
    return '<article class="pkg glass' + (badge ? ' top' : '') + '">' +
      (badge ? '<span class="pkg-badge">El más elegido</span>' : '') +
      '<h3>' + esc(s.title) + '</h3>' + (s.desc ? '<p class="pkg-desc">' + esc(s.desc) + '</p>' : '') +
      (feats.length ? '<ul class="pkg-feats">' + feats.map((f) => '<li>' + ic('check') + '<span>' + esc(f) + '</span></li>').join('') + '</ul>' : '') +
      '<div class="pkg-foot">' + (s.price ? '<p class="pkg-price">' + esc(s.price) + '</p>' : '') +
      '<div class="pkg-btns"><a class="btn ' + (badge ? 'btn-jewel' : 'btn-clear') + '" target="_blank" rel="noopener" href="' + esc(waLink(S.settings.waNumber, 'Hola, me interesa el paquete *' + s.title + '*' + (s.price ? ' (' + s.price + ')' : '') + '. ¿Me podrían dar más información y disponibilidad de fecha?')) + '">Cotizar</a>' +
      (hasSamples ? '<button type="button" class="btn btn-ghost" data-samples="' + esc(s.id) + '">' + ic('image') + 'Ver ejemplos</button>' : '') + '</div></div></article>';
  };
  grid.innerHTML = primary.map(card).join('') + (showAllPkgs || !rest.length ? rest.map((s, k) => card(s, k + primary.length)).join('') : '');
  const more = $('#pkgMore');
  if (more) {
    more.hidden = showAllPkgs || !rest.length;
    more.innerHTML = '<button type="button" class="btn btn-clear">Ver ' + plural(rest.length, 'paquete más', 'paquetes más') + '</button>';
    more.firstChild.onclick = () => { showAllPkgs = true; renderServices(S.services); };
  }
  $$('[data-samples]', grid).forEach((b) => { b.onclick = () => openSamples(b.dataset.samples); });
  if (ids && !showAllPkgs && !sharedIds._scrolled) {
    sharedIds._scrolled = true;
    setTimeout(() => { const sec = $('#paquetes'); if (sec) sec.scrollIntoView({ behavior: 'smooth' }); }, 400);
  }
}

async function openSamples(id) {
  const svc = S.services.find((s) => s.id === id);
  if (!svc) return;
  const m = openModal({ title: svc.title, wide: true, html: '<p class="muted">Así se ve el material que incluye este paquete.</p><div class="samples-grid"><p class="muted">Cargando fotos…</p></div>' +
    '<div class="modal-actions"><a class="btn btn-jewel" target="_blank" rel="noopener" href="' + esc(waLink(S.settings.waNumber, 'Hola, me interesa el paquete *' + svc.title + '*.')) + '">Cotizar este paquete</a></div>' });
  let list = [];
  if (svc.sampleCount) {
    try { const d = await getDoc('web_data/fvm_pb_paquete_' + String(id).toLowerCase().replace(/[^a-z0-9_-]/g, '_')); (d && d.samples || []).forEach((src) => list.push({ thumb: imgUrl(src, 600), full: imgUrl(src, 1800) })); } catch (e) {}
  }
  const fid = folderId(svc.samplesFolder || '');
  const key = (S.settings.driveApiKey || '').trim();
  if (fid && key) {
    try {
      const q = "'" + fid + "' in parents and trashed=false and mimeType contains 'image/'";
      const r = await fetch('https://www.googleapis.com/drive/v3/files?q=' + encodeURIComponent(q) + '&orderBy=name&pageSize=100&fields=files(id)&key=' + encodeURIComponent(key));
      const d = await r.json();
      (d.files || []).forEach((f) => list.push({ thumb: 'https://lh3.googleusercontent.com/d/' + f.id + '=s600', full: 'https://lh3.googleusercontent.com/d/' + f.id + '=s1800' }));
    } catch (e) {}
  }
  const g = m.body.querySelector('.samples-grid');
  if (!list.length) { g.innerHTML = '<p class="muted">Pronto agregaremos ejemplos de este paquete.</p>'; return; }
  g.innerHTML = list.map((it, i) => '<button type="button" data-i="' + i + '" aria-label="Ver ejemplo ' + (i + 1) + '"><img loading="lazy" alt="" src="' + esc(it.thumb) + '"></button>').join('');
  $$('button', g).forEach((b) => { b.onclick = () => lightbox(list.map((x) => ({ src: x.full })), +b.dataset.i, { label: 'Ejemplos de ' + svc.title }); });
}

// ---------- Testimonios ----------
function renderTestimonials(list) {
  const sec = $('#testimonios'), g = $('#testiGrid');
  if (!sec || !g) return;
  sec.hidden = !list.length;
  g.innerHTML = list.slice(0, 9).map((t) => '<figure class="testi glass"><blockquote>' + esc(String(t.text).replace(/^["\u201c\u201d]+|["\u201c\u201d]+$/g, '')) + '</blockquote>' +
    (t.author ? '<figcaption>' + esc(t.author) + '</figcaption>' : '') + '</figure>').join('');
}

// ---------- Invitaciones y fotos con QR (servicios nuevos) ----------
function renderDigital(s) {
  const demo = $('#demoInvite');
  // Sin eleccion abre la pagina con todas las muestras; 'ninguna' oculta el boton
  if (demo) {
    const id = s.demoInvitacion || 'muestras';
    demo.hidden = id === 'ninguna'; demo.href = '?inv=' + encodeURIComponent(id);
    demo.textContent = id === 'muestras' ? 'Ver ejemplos' : 'Ver un ejemplo';
  }
  $$('[data-quote]').forEach((a) => { a.href = waLink(s.waNumber, quoteMsg(a.dataset.quote)); });
}

// ---------- Formularios ----------
export function wireSite(openGallery) {
  const cf = $('#contactForm');
  if (cf) cf.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(cf);
    const name = String(f.get('nombre') || '').trim();
    if (!name) { toast('Escribe tu nombre para continuar.'); cf.nombre.focus(); return; }
    let msg = 'Hola, soy ' + name + '.';
    if (f.get('evento')) msg += '\nEvento: ' + f.get('evento');
    if (f.get('fecha')) msg += '\nFecha: ' + f.get('fecha');
    if (f.get('mensaje')) msg += '\n' + f.get('mensaje');
    window.open(waLink(S ? S.settings.waNumber : '', msg), '_blank', 'noopener');
  });
  const af = $('#accessForm');
  if (af) af.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = af.code.value.trim();
    if (!v) { af.code.focus(); return; }
    openGallery(v);
  });
  $$('[data-open-gallery]').forEach((b) => { b.onclick = () => { closeMenu(); const sec = $('#acceso'); if (sec) { sec.scrollIntoView({ behavior: 'smooth' }); setTimeout(() => { const i = $('#accessCode'); if (i) i.focus({ preventScroll: true }); }, 500); } }; });
  // Menu en celular
  const burger = $('#navBurger'), links = $('#navLinks');
  if (burger && links) {
    burger.onclick = () => { const open = !document.documentElement.classList.contains('menu-open'); document.documentElement.classList.toggle('menu-open', open); burger.setAttribute('aria-expanded', open); };
    $$('a', links).forEach((a) => { a.addEventListener('click', closeMenu); });
  }
  // Boton flotante de WhatsApp: aparece al pasar los botones de la portada (asi no los tapa en celular)
  const fab = $('.wa-float'), ctas = $('.hero-ctas');
  if (fab && ctas && 'IntersectionObserver' in window) new IntersectionObserver((es) => { fab.classList.toggle('away', es[es.length - 1].isIntersecting); }).observe(ctas);
  else if (fab) fab.classList.remove('away');
  // Menu que se compacta al bajar
  const nav = $('#nav');
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => { nav.classList.toggle('scrolled', window.scrollY > 40); ticking = false; });
  }, { passive: true });
  const ab = $('#accessInstall');
  if (ab) { ab.innerHTML = installButtonHtml('Instala la app de tu galería'); wireInstallButtons(ab); }
  // Aparicion suave de secciones (visible sin script)
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.documentElement.classList.add('js-reveal');
    const io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px' });
    $$('.reveal').forEach((n) => io.observe(n));
  }
  const y = $('#year'); if (y) y.textContent = new Date().getFullYear();
}
export function closeMenu() {
  document.documentElement.classList.remove('menu-open');
  const b = $('#navBurger'); if (b) b.setAttribute('aria-expanded', 'false');
}
