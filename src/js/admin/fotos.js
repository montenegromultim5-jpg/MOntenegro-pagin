// Fotos de una invitacion (y de las muestras): miniaturas con orden, foto de portada y una ventana para
// elegirlas de una carpeta de Drive, de la galeria de un cliente, del portafolio o con enlaces.
// No se copia ningun archivo: solo se guarda la direccion de cada foto.
import { imgUrl, folderId, driveId, unpackPhotos } from '../core/media.js';
const MN = window.MN;
const { $, $$, esc, toast, plural, fmtShort } = MN.util;
const { openModal } = MN.ui;
const ic = MN.ic;

const clave = (u) => driveId(u) || String(u || '').trim();
const POR_PAGINA = 60;

// ---------- Lista de fotos dentro del formulario ----------
// o: { fotos, portada, sinPortada, max, conPortada, titulo, alCambiar }
export function gestor(A, caja, o) {
  const max = o.max || 20;
  const F = { fotos: (o.fotos || []).filter(Boolean).slice(0, max), portada: o.portada || '', sin: !!o.sinPortada };
  const cambio = () => { A.setDirty(true); if (o.alCambiar) o.alCambiar(F); };
  const tapa = () => (F.sin ? '' : F.portada || F.fotos[0] || '');

  // foco: a que boton regresar despues de volver a dibujar
  function pinta(foco) {
    const p = tapa(), k = p ? clave(p) : '', cual = p ? F.fotos.findIndex((u) => clave(u) === k) : -1;
    const nota = F.sin ? 'La portada se ve solo con el dibujo del diseño.' : F.portada ? 'Elegiste esta foto para la portada.' : F.fotos.length ? 'Se usa la primera foto. Toca la estrella de otra para cambiarla.' : 'Sin fotos, la portada se ve con el dibujo del diseño.';
    caja.innerHTML = (o.conPortada ? '<div class="fg-port"><span class="fg-tapa">' + (p ? '<img alt="" src="' + esc(imgUrl(p, 400)) + '">' : ic('sparkle')) + '</span><div><p class="lbl">Foto de portada</p><p class="af-hint">' + nota + '</p>' +
        '<div class="af-acts"><button type="button" class="btn btn-ghost btn-sm" data-portada>' + ic('image') + 'Elegir otra foto</button>' + (F.portada ? '<button type="button" class="btn btn-ghost btn-sm" data-primera>Usar la primera</button>' : '') + '</div>' +
        '<label class="check af-check"><input type="checkbox" data-sin' + (F.sin ? ' checked' : '') + '><span>Portada sin foto</span></label></div></div>' : '') +
      '<div class="fg-top"><p class="lbl">' + esc(o.titulo || 'Fotos del carrusel') + '</p><span>' + F.fotos.length + ' de ' + max + '</span></div>' +
      '<ul class="fg-list">' + F.fotos.map((u, i) => '<li class="fg-f" data-i="' + i + '"><img alt="Foto ' + (i + 1) + '" loading="lazy" draggable="false" src="' + esc(imgUrl(u, 300)) + '">' +
        (o.conPortada && i === cual ? '<b class="fg-es">Portada</b>' : '') + '<span class="fg-ctl">' +
        (o.conPortada ? '<button type="button" data-estrella aria-pressed="' + (i === cual) + '" aria-label="Usar la foto ' + (i + 1) + ' en la portada" title="Usar en la portada">' + ic('star') + '</button>' : '') +
        '<button type="button" data-mueve aria-label="Mover la foto ' + (i + 1) + ' (con las flechas del teclado)" title="Arrastra para mover">' + ic('menu') + '</button>' +
        '<button type="button" data-quita aria-label="Quitar la foto ' + (i + 1) + '" title="Quitar">' + ic('trash') + '</button></span></li>').join('') +
      (F.fotos.length < max ? '<li class="fg-mas"><button type="button" data-agrega>' + ic('plus') + '<span>Agregar fotos</span></button></li>' : '') + '</ul>' +
      (F.fotos.length > 1 ? '<p class="af-hint">Para cambiar el orden, arrastra el botón de las tres rayitas.</p>' : '');
    $$('.fg-f img', caja).forEach((im) => { im.onerror = () => { const li = im.closest('.fg-f'); if (!li) return; im.remove(); li.insertAdjacentHTML('afterbegin', '<span class="fg-mal">No se puede ver. Revisa que esté compartida.</span>'); }; });
    if (foco) { const b = $(foco, caja); if (b) b.focus({ preventScroll: true }); }
  }
  const boton = (i, cual) => '.fg-f:nth-child(' + (i + 1) + ') [data-' + cual + ']';

  caja.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const li = b.closest('.fg-f'), i = li ? +li.dataset.i : -1, u = F.fotos[i];
    if (b.hasAttribute('data-quita')) {
      F.fotos.splice(i, 1);
      if (F.portada && clave(F.portada) === clave(u)) F.portada = '';
      cambio(); pinta(F.fotos.length ? boton(Math.min(i, F.fotos.length - 1), 'quita') : '[data-agrega]');
    } else if (b.hasAttribute('data-estrella')) {
      F.sin = false; F.portada = i ? u : ''; cambio(); pinta(boton(i, 'estrella'));
    } else if (b.hasAttribute('data-primera')) { F.portada = ''; cambio(); pinta('[data-portada]'); }
    else if (b.hasAttribute('data-portada')) {
      const r = await elegir(A, { uno: true, titulo: 'Foto de portada' });
      if (r.length) { F.sin = false; F.portada = r[0]; cambio(); pinta('[data-portada]'); }
    } else if (b.hasAttribute('data-agrega')) {
      const r = await elegir(A, { max: max - F.fotos.length, ya: F.fotos });
      if (r.length) { F.fotos = F.fotos.concat(r).slice(0, max); cambio(); pinta('[data-agrega]'); toast(plural(r.length, 'foto agregada', 'fotos agregadas') + '. No olvides guardar.'); }
    }
  });
  caja.addEventListener('change', (e) => { if (e.target.hasAttribute('data-sin')) { F.sin = e.target.checked; cambio(); pinta('[data-sin]'); } });

  // Mover: arrastrando (dedo o raton) o con las flechas del teclado. Mientras se arrastra solo cambia el orden
  // visual (order): si el boton cambiara de lugar en la pagina, el telefono soltaria el dedo a la mitad.
  let g = null, vuelta = 0;
  const acomoda = () => {
    const t = document.elementFromPoint(g.x, g.y), x = t && t.closest('.fg-f');
    if (!x || x === g.li || !caja.contains(x)) return;
    const de = g.orden.indexOf(g.li), a = g.orden.indexOf(x);
    g.orden.splice(de, 1); g.orden.splice(a, 0, g.li);
    g.orden.forEach((n, i) => { n.style.order = i; });
    const mas = $('.fg-mas', caja); if (mas) mas.style.order = 99;
    g.n++;
  };
  // Cerca de la orilla de la pantalla, el panel sube o baja solo
  const corre = () => {
    if (!g) return;
    const d = g.y < 90 ? g.y - 90 : g.y > window.innerHeight - 110 ? g.y - window.innerHeight + 110 : 0;
    if (d) { g.cont.scrollTop += Math.max(-14, Math.min(14, d / 5)); acomoda(); }
    vuelta = requestAnimationFrame(corre);
  };
  caja.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-mueve]'); if (!b || e.button || g) return;
    e.preventDefault(); b.focus({ preventScroll: true });
    g = { li: b.closest('.fg-f'), id: e.pointerId, x: e.clientX, y: e.clientY, orden: $$('.fg-f', caja), n: 0, cont: caja.closest('.adm') || document.scrollingElement };
    g.li.classList.add('va');
    try { b.setPointerCapture(e.pointerId); } catch (er) {}
    vuelta = requestAnimationFrame(corre);
  });
  caja.addEventListener('pointermove', (e) => { if (g && e.pointerId === g.id) { g.x = e.clientX; g.y = e.clientY; acomoda(); } });
  const fin = (e) => {
    if (!g || e.pointerId !== g.id) return;
    const q = g; g = null; cancelAnimationFrame(vuelta); q.li.classList.remove('va');
    if (!q.n) return;
    F.fotos = q.orden.map((n) => F.fotos[+n.dataset.i]); cambio(); pinta(boton(q.orden.indexOf(q.li), 'mueve'));
  };
  caja.addEventListener('pointerup', fin); caja.addEventListener('pointercancel', fin);
  caja.addEventListener('keydown', (e) => {
    const b = e.target.closest && e.target.closest('[data-mueve]'); if (!b || g) return;
    const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]; if (!d) return;
    e.preventDefault(); const i = +b.closest('.fg-f').dataset.i, j = i + d;
    if (j < 0 || j >= F.fotos.length) return;
    F.fotos.splice(j, 0, F.fotos.splice(i, 1)[0]); cambio(); pinta(boton(j, 'mueve'));
  });
  pinta();
  return F;
}

// ---------- Ventana para elegir ----------
const FUENTES = [['drive', 'Carpeta de Drive'], ['cliente', 'Galería de un cliente'], ['portafolio', 'Portafolio'], ['enlaces', 'Enlaces']];
let fuente = 'drive', carpeta = '', galeria = '';

// o: { max, uno, ya, titulo } -> promesa con las direcciones elegidas
export function elegir(A, o) {
  return new Promise((listo) => {
    const max = o.uno ? 1 : o.max || 20, ya = {}; (o.ya || []).forEach((u) => { ya[clave(u)] = 1; });
    let hecho = false, sel = [], fotos = [], grupo = '', ver = POR_PAGINA, turno = 0;
    const m = openModal({
      title: o.titulo || 'Agregar fotos', wide: true, className: 'fp-win',
      html: '<div class="adm-seg" role="tablist" aria-label="De dónde vienen las fotos">' + FUENTES.map((f) => '<button type="button" role="tab" data-fu="' + f[0] + '">' + f[1] + '</button>').join('') + '</div>' +
        '<div class="fp-de"></div><div class="fp-gr"></div><div class="fp-grid" aria-live="polite"></div>' +
        (o.uno ? '' : '<div class="fp-pie"><span class="fp-n"></span><button type="button" class="btn btn-jewel" data-ok disabled></button></div>'),
      onClose: () => { if (!hecho) listo([]); }
    });
    const de = $('.fp-de', m.body), gr = $('.fp-gr', m.body), grid = $('.fp-grid', m.body), ok = $('[data-ok]', m.body), num = $('.fp-n', m.body);
    const acaba = (r) => { hecho = true; listo(r); m.close(); };
    const visibles = () => fotos.filter((f) => !grupo || (grupo === '*fav' ? f.fav : f.g === grupo));
    const aviso = (t) => { grid.innerHTML = '<p class="fp-vacio muted">' + esc(t) + '</p>'; };
    const cuenta = () => {
      if (o.uno) return;
      num.textContent = sel.length ? plural(sel.length, 'elegida', 'elegidas') + ' de ' + max : 'Puedes agregar ' + plural(max, 'foto', 'fotos') + '.';
      ok.disabled = !sel.length; ok.innerHTML = ic('check') + (sel.length ? 'Agregar ' + plural(sel.length, 'foto', 'fotos') : 'Agregar');
      $$('.fp-f', grid).forEach((b) => { const i = sel.indexOf(b.dataset.u); b.setAttribute('aria-pressed', String(i >= 0)); $('i', b).textContent = i >= 0 ? i + 1 : ''; });
    };
    const pinta = () => {
      const gs = []; fotos.forEach((f) => { if (f.g && gs.indexOf(f.g) < 0) gs.push(f.g); });
      const nf = fotos.filter((f) => f.fav).length, ch = [['', 'Todas (' + fotos.length + ')']].concat(nf ? [['*fav', 'Favoritas del cliente (' + nf + ')']] : [], gs.length > 1 ? gs.map((x) => [x, x]) : []);
      const v = visibles(), libres = v.filter((f) => !ya[clave(f.u)]);
      gr.innerHTML = (ch.length > 1 ? '<div class="fp-ch">' + ch.map((c) => '<button type="button" data-g="' + esc(c[0]) + '" aria-pressed="' + (grupo === c[0]) + '">' + esc(c[1]) + '</button>').join('') + '</div>' : '') +
        (!o.uno && libres.length > 1 ? '<button type="button" class="link-btn" data-todas>' + (libres.length <= max ? 'Elegir las ' + libres.length : 'Elegir las primeras ' + max) + '</button>' : '');
      grid.innerHTML = v.slice(0, ver).map((f) => '<button type="button" class="fp-f" data-u="' + esc(f.u) + '" aria-pressed="false"' + (ya[clave(f.u)] ? ' disabled aria-label="Ya está en la invitación"' : ' aria-label="Elegir foto"') + '><img alt="" loading="lazy" decoding="async" src="' + esc(imgUrl(f.u, 300)) + '"><i></i></button>').join('') +
        (v.length > ver ? '<button type="button" class="btn btn-ghost btn-sm fp-mas" data-mas>Ver más fotos</button>' : '');
      cuenta();
    };
    const muestra = (l, vacio) => { fotos = l; grupo = ''; ver = POR_PAGINA; gr.innerHTML = ''; if (l.length) pinta(); else aviso(vacio); };
    const cargando = () => { gr.innerHTML = ''; grid.innerHTML = '<div class="adm-loading" role="status"><span class="adm-spin"></span>Cargando fotos…</div>'; };

    const abreCarpeta = async () => {
      const key = String(A.settings().driveApiKey || '').trim(), fid = folderId(carpeta), t = ++turno;
      if (!key) { aviso('Falta la clave de Google Drive. Agrégala en Ajustes.'); return; }
      if (!fid) { toast('Pega el enlace de una carpeta de Google Drive.'); return; }
      cargando();
      try {
        const l = await A.api.drivePhotos(fid, key); if (t !== turno) return;
        muestra(l.map((p) => ({ u: p.src, g: p.set })), 'Esa carpeta no tiene fotos.');
      } catch (e) { if (t === turno) aviso(e.code === 403 || e.code === 404 ? 'No se pudo abrir la carpeta. Debe estar compartida con “cualquier persona con el enlace”.' : A.U.errMsg(e)); }
    };
    const abreGaleria = async () => {
      const t = ++turno; if (!galeria) { gr.innerHTML = ''; aviso('Elige una galería para ver sus fotos.'); return; }
      cargando();
      try {
        const [c, live] = await Promise.all([A.api.get('web_data/' + galeria, ['photosPacked', 'favorites']), A.api.get('web_data/' + galeria.replace('fvm_client_', 'fvm_live_'), ['favorites']).catch(() => null)]);
        if (t !== turno) return;
        const fav = {}; ((live && live.favorites) || (c && c.favorites) || []).forEach((i) => { fav[i] = 1; });
        muestra(unpackPhotos((c && c.photosPacked) || '').map((p, i) => ({ u: p.src, g: p.set, fav: !!fav[i], fuera: p.fuera })).filter((f) => !f.fuera && /^https:/.test(f.u)), 'Esa galería no tiene fotos.');
      } catch (e) { if (t === turno) aviso(A.U.errMsg(e)); }
    };
    const pon = async () => {
      const t = ++turno; $$('[data-fu]', m.body).forEach((b) => b.setAttribute('aria-selected', String(b.dataset.fu === fuente)));
      fotos = []; gr.innerHTML = ''; grid.innerHTML = '';
      if (fuente === 'drive') {
        de.innerHTML = '<label class="lbl" for="fpCar">Enlace de la carpeta</label><form class="fp-fila" novalidate><input class="field" id="fpCar" inputmode="url" autocomplete="off" placeholder="https://drive.google.com/drive/folders/..." value="' + esc(carpeta) + '"><button type="submit" class="btn btn-clear btn-sm">Abrir</button></form>';
        $('form', de).onsubmit = (e) => { e.preventDefault(); carpeta = $('#fpCar', de).value.trim(); abreCarpeta(); };
        if (carpeta) abreCarpeta(); else aviso('Pega el enlace de una carpeta compartida y toca “Abrir”.');
      } else if (fuente === 'cliente') {
        de.innerHTML = '<label class="lbl" for="fpCli">Galería</label><select class="field" id="fpCli"><option value="">Cargando…</option></select>'; aviso('');
        try {
          if (!A.cache.galerias) A.cache.galerias = (await A.api.list('web_data', ['_code', 'name', 'event', 'eventDate', 'createdAt', 'hasPhotos'])).filter((d) => /^fvm_client_/.test(d._id)).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        } catch (e) { if (t === turno) aviso(A.U.errMsg(e)); return; }
        if (t !== turno) return;
        const cl = A.cache.galerias.filter((d) => d.hasPhotos !== false), s = $('#fpCli', de);
        s.innerHTML = '<option value="">' + (cl.length ? 'Elige una galería' : 'Aún no hay galerías con fotos') + '</option>' + cl.map((d) => '<option value="' + esc(d._id) + '"' + (d._id === galeria ? ' selected' : '') + '>' + esc((d.name || d._code || d._id) + [d.event, d.eventDate ? fmtShort(d.eventDate) : ''].filter(Boolean).map((x) => ' · ' + x).join('')) + '</option>').join('');
        s.onchange = () => { galeria = s.value; abreGaleria(); };
        if (galeria && !s.value) galeria = ''; abreGaleria();
      } else if (fuente === 'portafolio') {
        de.innerHTML = ''; cargando();
        try { await A.loadSite(); } catch (e) { if (t === turno) aviso(A.U.errMsg(e)); return; }
        if (t === turno) muestra(A.site.portfolio.filter((p) => p && p.type !== 'video' && /^https:/.test(p.src || '')).map((p) => ({ u: p.src, g: String(p.label || '').trim() })), 'Tu portafolio no tiene fotos.');
      } else {
        de.innerHTML = '<label class="lbl" for="fpEn">' + (o.uno ? 'Enlace de la foto' : 'Enlaces de las fotos, uno por línea') + '</label><form class="fp-en" novalidate><textarea class="field" id="fpEn" rows="' + (o.uno ? 2 : 4) + '" placeholder="https://drive.google.com/file/d/..."></textarea><button type="submit" class="btn btn-clear btn-sm">Ver fotos</button></form>';
        aviso('Sirven los enlaces de fotos de Google Drive y los que terminan en .jpg, .png o .webp.');
        $('form', de).onsubmit = (e) => {
          e.preventDefault();
          const l = $('#fpEn', de).value.split(/\s+/).map((u) => (/^(drive|lh3)\./.test(u) ? 'https://' + u : u)).filter(Boolean);
          if (l.some((u) => /\/folders\//.test(u))) { toast('Ese enlace es de una carpeta: ábrelo en “Carpeta de Drive”.', 4500); return; }
          const b = l.filter((u) => /^https:\/\//i.test(u));
          if (!b.length) { toast('Pega enlaces que empiecen con https://'); return; }
          muestra(b.map((u) => ({ u })), ''); if (o.uno) acaba([b[0]]); else { sel = b.filter((u) => !ya[clave(u)]).slice(0, max); cuenta(); }
        };
      }
    };
    m.body.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b || b.type === 'submit') return;
      if (b.dataset.fu) { fuente = b.dataset.fu; pon(); return; }
      if (b.hasAttribute('data-g')) { grupo = b.dataset.g; ver = POR_PAGINA; pinta(); return; }
      if (b.hasAttribute('data-mas')) { ver += POR_PAGINA * 2; pinta(); return; }
      if (b.hasAttribute('data-todas')) { sel = visibles().map((f) => f.u).filter((u) => !ya[clave(u)]).slice(0, max); cuenta(); return; }
      if (b.hasAttribute('data-ok')) { acaba(sel.slice(0, max)); return; }
      if (!b.classList.contains('fp-f')) return;
      const u = b.dataset.u, i = sel.indexOf(u);
      if (o.uno) { acaba([u]); return; }
      if (i >= 0) sel.splice(i, 1); else if (sel.length >= max) { toast('Solo caben ' + plural(max, 'foto más', 'fotos más') + '.'); return; } else sel.push(u);
      cuenta();
    });
    pon(); cuenta();
  });
}
