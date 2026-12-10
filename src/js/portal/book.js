// Fotolibro 3D: portada, lienzos (cada imagen es una doble pagina) y contraportada.
const { $, esc, isIOS } = window.MN.util;
const { imgUrl } = window.MN.media;
const ic = window.MN.ic;

let B = null;

function pagesOf(pb) {
  const spreads = (Array.isArray(pb.spreads) ? pb.spreads : []).filter(Boolean);
  const papers = [];
  const n = spreads.length + 1;
  for (let i = 0; i < n; i++) {
    const front = i === 0 ? { src: pb.cover, half: '' } : { src: spreads[i - 1], half: 'r' };
    const back = i === n - 1 ? (pb.hasBackCover && pb.back ? { src: pb.back, half: '' } : { src: '', half: '' }) : { src: spreads[i], half: 'l' };
    papers.push({ front, back });
  }
  return { papers, spreads };
}

function face(f, cls) {
  if (!f.src) return '<div class="pb-face ' + cls + ' pb-blank"></div>';
  const url = imgUrl(f.src, f.half ? 2400 : 1500);
  return '<div class="pb-face ' + cls + '"><div class="pb-img' + (f.half ? ' half-' + f.half : '') + '" style="background-image:url(&quot;' + esc(url) + '&quot;)"></div><span class="pb-gloss"></span></div>';
}

export function renderBook(root, c) {
  const pb = c.photobook || {};
  const { papers, spreads } = pagesOf(pb);
  B = { s: 0, n: papers.length, max: (pb.hasBackCover && pb.back) ? papers.length : papers.length - 1, spreads: spreads.length, ratio: 1 };
  root.innerHTML = '<section class="pb wrap">' +
    '<div class="pb-head"><h1>Fotolibro</h1><p class="muted">' + (spreads.length ? spreads.length + (spreads.length === 1 ? ' lienzo' : ' lienzos') + ' &middot; ' : '') + 'Toca los lados o desliza para pasar las páginas.</p></div>' +
    '<div class="pb-stage" tabindex="0" aria-label="Fotolibro. Usa las flechas para pasar las páginas."><div class="pb-book">' +
      papers.map((p, i) => '<div class="pb-paper" data-i="' + i + '">' + face(p.front, 'pb-front') + face(p.back, 'pb-back') + '</div>').join('') +
    '</div></div>' +
    '<div class="pb-ctrl"><button type="button" class="icon-btn" data-pb="prev" aria-label="Página anterior">' + ic('left') + '</button>' +
      '<span class="pb-where" aria-live="polite"></span>' +
      '<button type="button" class="icon-btn" data-pb="next" aria-label="Página siguiente">' + ic('right') + '</button>' +
      (document.fullscreenEnabled && !isIOS() ? '<button type="button" class="icon-btn" data-pb="full" aria-label="Pantalla completa">' + ic('expand') + '</button>' : '') + '</div>' +
    '<p class="pb-tip muted small">Gira tu teléfono para verlo más grande.</p>' +
    '</section>';
  const stage = $('.pb-stage', root), book = $('.pb-book', root);
  const probe = new Image();
  probe.onload = () => { if (probe.naturalWidth && probe.naturalHeight) { B.ratio = pb.cover ? probe.naturalWidth / probe.naturalHeight : (probe.naturalWidth / 2) / probe.naturalHeight; fit(root); } };
  probe.src = imgUrl(pb.cover || spreads[0] || '', 600);
  fit(root);
  update(root);
  $('[data-pb="prev"]', root).onclick = () => go(root, -1);
  $('[data-pb="next"]', root).onclick = () => go(root, 1);
  const full = $('[data-pb="full"]', root);
  if (full) full.onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else stage.requestFullscreen().then(() => fit(root)).catch(() => {}); };
  stage.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') go(root, 1); if (e.key === 'ArrowLeft') go(root, -1); });
  let sx = null;
  stage.addEventListener('pointerdown', (e) => { sx = e.clientX; });
  stage.addEventListener('pointerup', (e) => {
    if (sx === null) return;
    const dx = e.clientX - sx; sx = null;
    if (Math.abs(dx) > 40) { go(root, dx < 0 ? 1 : -1); return; }
    const r = book.getBoundingClientRect();
    go(root, e.clientX > r.left + r.width / 2 ? 1 : -1);
  });
  B.onResize = () => fit(root);
  window.addEventListener('resize', B.onResize);
  document.addEventListener('fullscreenchange', B.onResize);
}

export function closeBook() { if (B && B.onResize) { window.removeEventListener('resize', B.onResize); document.removeEventListener('fullscreenchange', B.onResize); } B = null; }

function fit(root) {
  if (!B) return;
  const stage = $('.pb-stage', root);
  const fs = document.fullscreenElement === stage;
  const maxW = Math.min(fs ? innerWidth - 40 : stage.clientWidth || innerWidth - 32, 1240);
  const maxH = fs ? innerHeight - 40 : Math.max(220, innerHeight - (innerWidth < 700 ? 260 : 300));
  let pageW = maxW / 2, pageH = pageW / B.ratio;
  if (pageH > maxH) { pageH = maxH; pageW = pageH * B.ratio; }
  stage.style.setProperty('--pw', Math.floor(pageW) + 'px');
  stage.style.setProperty('--ph', Math.floor(pageH) + 'px');
  root.querySelector('.pb').classList.toggle('portrait', innerHeight > innerWidth && innerWidth < 700);
}

function go(root, d) {
  if (!B) return;
  const ns = Math.max(0, Math.min(B.max, B.s + d));
  if (ns === B.s) return;
  const turning = d > 0 ? B.s : ns;
  B.s = ns;
  const p = root.querySelector('.pb-paper[data-i="' + turning + '"]');
  if (p) { p.classList.remove('turning'); void p.offsetWidth; p.classList.add('turning'); setTimeout(() => p.classList.remove('turning'), 900); }
  update(root);
}

function update(root) {
  const papers = root.querySelectorAll('.pb-paper');
  papers.forEach((p, i) => {
    const flipped = i < B.s;
    p.classList.toggle('flipped', flipped);
    p.style.zIndex = flipped ? i + 1 : B.n - i;
  });
  const book = $('.pb-book', root);
  book.classList.toggle('closed-start', B.s === 0);
  book.classList.toggle('closed-end', B.s === B.n);
  const w = $('.pb-where', root);
  if (B.s === 0) w.textContent = 'Portada';
  else if (B.s === B.n) w.textContent = 'Contraportada';
  else w.textContent = 'Lienzo ' + B.s + ' de ' + B.spreads;
  $('[data-pb="prev"]', root).disabled = B.s === 0;
  $('[data-pb="next"]', root).disabled = B.s >= B.max;
}
