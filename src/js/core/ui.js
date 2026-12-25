// Ventanas y visor de fotos, accesibles con teclado.
import { esc, lockScroll } from './util.js';
import { ic } from './icons.js';

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';

function trapFocus(root, e) {
  if (e.key !== 'Tab') return;
  const f = Array.prototype.filter.call(root.querySelectorAll(FOCUSABLE), (x) => x.offsetParent !== null);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

let modalSeq = 0;
export function openModal(opts) {
  const id = 'mdl' + (++modalSeq);
  const prevFocus = document.activeElement;
  const wrap = document.createElement('div');
  wrap.className = 'modal' + (opts.className ? ' ' + opts.className : '');
  wrap.setAttribute('role', 'dialog');
  wrap.setAttribute('aria-modal', 'true');
  if (opts.title) wrap.setAttribute('aria-labelledby', id + 't'); else wrap.setAttribute('aria-label', opts.label || 'Ventana');
  wrap.innerHTML = '<div class="modal-box glass' + (opts.wide ? ' wide' : '') + '">' +
    '<button type="button" class="modal-x icon-btn" aria-label="Cerrar">' + ic('x') + '</button>' +
    (opts.title ? '<h2 class="modal-title" id="' + id + 't">' + esc(opts.title) + '</h2>' : '') +
    '<div class="modal-body"></div></div>';
  const body = wrap.querySelector('.modal-body');
  if (typeof opts.html === 'string') body.innerHTML = opts.html; else if (opts.html) body.appendChild(opts.html);
  let closed = false;
  function close() {
    if (closed) return; closed = true;
    wrap.classList.remove('open');
    document.removeEventListener('keydown', onKey);
    lockScroll(false);
    setTimeout(() => wrap.remove(), 260);
    if (prevFocus && prevFocus.focus) try { prevFocus.focus(); } catch (e) {}
    if (opts.onClose) opts.onClose();
  }
  function onKey(e) { if (e.key === 'Escape') close(); else trapFocus(wrap, e); }
  wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });
  wrap.querySelector('.modal-x').onclick = close;
  document.addEventListener('keydown', onKey);
  document.body.appendChild(wrap);
  lockScroll(true);
  requestAnimationFrame(() => {
    wrap.classList.add('open');
    const f = body.querySelector('input,select,textarea') || wrap.querySelector('.modal-x');
    if (f) try { f.focus({ preventScroll: true }); } catch (e) {}
  });
  return { el: wrap, body, close };
}

// ---------- Visor de fotos ----------
export function lightbox(items, start, opts) {
  opts = opts || {};
  let i = Math.max(0, Math.min(items.length - 1, start || 0));
  const prevFocus = document.activeElement;
  const lb = document.createElement('div');
  lb.className = 'lb';
  lb.setAttribute('role', 'dialog');
  lb.setAttribute('aria-modal', 'true');
  lb.setAttribute('aria-label', opts.label || 'Visor de fotos');
  const acts = (opts.actions || []).map((a, k) => '<button type="button" class="lb-act icon-btn' + (a.cls ? ' ' + a.cls : '') + '" data-k="' + k + '" title="' + esc(a.label) + '" aria-label="' + esc(a.label) + '">' + ic(a.icon) + '</button>').join('');
  lb.innerHTML = '<div class="lb-top"><span class="lb-count" aria-live="polite"></span><div class="lb-acts">' + acts +
    '<button type="button" class="lb-close icon-btn" aria-label="Cerrar">' + ic('x') + '</button></div></div>' +
    '<button type="button" class="lb-nav lb-prev icon-btn" aria-label="Anterior">' + ic('left') + '</button>' +
    '<div class="lb-stage"><img class="lb-img" alt="" decoding="async"><div class="lb-spin" aria-hidden="true"></div></div>' +
    '<button type="button" class="lb-nav lb-next icon-btn" aria-label="Siguiente">' + ic('right') + '</button>' +
    '<p class="lb-cap"></p>';
  const img = lb.querySelector('.lb-img'), count = lb.querySelector('.lb-count'), cap = lb.querySelector('.lb-cap'), stage = lb.querySelector('.lb-stage');
  let zoom = 1, panX = 0, panY = 0;
  function applyZoom() { img.style.transform = 'translate(' + panX + 'px,' + panY + 'px) scale(' + zoom + ')'; lb.classList.toggle('zoomed', zoom > 1); }
  // Texto y botones de la foto a la vista
  function estado() {
    cap.textContent = items[i].caption || '';
    lb.classList.toggle('marcada', !!items[i].marca);
    (opts.actions || []).forEach((a, k) => {
      const b = lb.querySelector('.lb-act[data-k="' + k + '"]');
      if (a.active) { const on = !!a.active(i); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
      if (a.hidden) b.hidden = !!a.hidden(i);
    });
  }
  function show(n, dir) {
    i = (n + items.length) % items.length;
    const it = items[i];
    zoom = 1; panX = 0; panY = 0; applyZoom();
    lb.classList.add('loading');
    img.classList.remove('in');
    if (dir) img.style.setProperty('--from', dir > 0 ? '24px' : '-24px');
    img.onload = () => { lb.classList.remove('loading'); img.classList.add('in'); };
    img.onerror = () => { lb.classList.remove('loading'); };
    img.src = it.src;
    img.alt = it.alt || '';
    count.textContent = items.length > 1 ? (i + 1) + ' / ' + items.length : '';
    estado();
    [1, -1].forEach((d) => { const nx = items[(i + d + items.length) % items.length]; if (nx && nx.src) { const p = new Image(); p.decoding = 'async'; p.src = nx.src; } });
    if (opts.onIndex) opts.onIndex(i);
  }
  function close() {
    document.removeEventListener('keydown', onKey);
    lb.classList.remove('open');
    lockScroll(false);
    setTimeout(() => lb.remove(), 240);
    if (prevFocus && prevFocus.focus) try { prevFocus.focus(); } catch (e) {}
    if (opts.onClose) opts.onClose(i);
  }
  function onKey(e) {
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight') show(i + 1, 1);
    else if (e.key === 'ArrowLeft') show(i - 1, -1);
    else trapFocus(lb, e);
  }
  lb.querySelector('.lb-close').onclick = close;
  lb.querySelector('.lb-prev').onclick = () => show(i - 1, -1);
  lb.querySelector('.lb-next').onclick = () => show(i + 1, 1);
  if (items.length < 2) lb.classList.add('single');
  lb.querySelectorAll('.lb-act').forEach((b) => { b.onclick = () => { const a = opts.actions[+b.dataset.k]; a.onClick(i, b); estado(); }; });
  // Gestos: deslizar para cambiar, doble toque para acercar, arrastrar para mover
  let sx = 0, sy = 0, dx = 0, dy = 0, down = false, lastTap = 0, startPan = null;
  stage.addEventListener('pointerdown', (e) => { down = true; sx = e.clientX; sy = e.clientY; dx = dy = 0; startPan = [panX, panY]; stage.setPointerCapture && stage.setPointerCapture(e.pointerId); });
  stage.addEventListener('pointermove', (e) => {
    if (!down) return;
    dx = e.clientX - sx; dy = e.clientY - sy;
    if (zoom > 1) { panX = startPan[0] + dx; panY = startPan[1] + dy; applyZoom(); }
    else img.style.transform = 'translateX(' + dx + 'px)';
  });
  stage.addEventListener('pointerup', () => {
    if (!down) return; down = false;
    const now = Date.now();
    if (Math.abs(dx) < 6 && Math.abs(dy) < 6) {
      if (now - lastTap < 300) { zoom = zoom > 1 ? 1 : 2.2; panX = panY = 0; applyZoom(); lastTap = 0; return; }
      lastTap = now;
    }
    if (zoom > 1) return;
    if (dx < -60) show(i + 1, 1); else if (dx > 60) show(i - 1, -1); else applyZoom();
    if (dy > 120 && Math.abs(dx) < 60) close();
  });
  stage.addEventListener('pointercancel', () => { down = false; applyZoom(); });
  lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
  document.addEventListener('keydown', onKey);
  document.body.appendChild(lb);
  lockScroll(true);
  show(i);
  requestAnimationFrame(() => { lb.classList.add('open'); lb.querySelector('.lb-close').focus({ preventScroll: true }); });
  return { close, go: show, get index() { return i; } };
}

// Imagen de fondo segura (evita inyectar comillas en el CSS)
export function setBg(node, url) {
  if (!node) return;
  node.style.backgroundImage = url ? 'url("' + String(url).replace(/["\\\n\r]/g, (c) => encodeURIComponent(c)) + '")' : '';
}
