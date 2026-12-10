// Piezas de formulario y ventanas del panel.
const MN = window.MN;
const { esc, $, $$ } = MN.util;
const { openModal } = MN.ui;
const ic = MN.ic;

let uid = 0;
const nid = (n) => 'af' + (++uid) + '_' + String(n).replace(/[^a-z0-9_]/gi, '');

export function text(name, label, value, o) {
  o = o || {};
  const id = nid(name);
  return '<div class="af' + (o.half ? ' half' : '') + '"><label class="lbl" for="' + id + '">' + esc(label) + '</label>' +
    '<input class="field" id="' + id + '" name="' + name + '" type="' + (o.type || 'text') + '"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') +
    (o.max ? ' maxlength="' + o.max + '"' : '') + (o.req ? ' required' : '') + (o.ro ? ' readonly' : '') + (o.list ? ' list="' + o.list + '"' : '') +
    (o.min != null ? ' min="' + o.min + '"' : '') + (o.step ? ' step="' + o.step + '"' : '') + ' value="' + esc(value == null ? '' : value) + '">' +
    (o.hint ? '<p class="af-hint">' + o.hint + '</p>' : '') + '</div>';
}
export function area(name, label, value, o) {
  o = o || {};
  const id = nid(name);
  return '<div class="af"><label class="lbl" for="' + id + '">' + esc(label) + '</label><textarea class="field" id="' + id + '" name="' + name + '" rows="' + (o.rows || 3) + '"' +
    (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + '>' + esc(value || '') + '</textarea>' + (o.hint ? '<p class="af-hint">' + o.hint + '</p>' : '') + '</div>';
}
export function select(name, label, value, options, o) {
  o = o || {};
  const id = nid(name);
  return '<div class="af' + (o.half ? ' half' : '') + '"><label class="lbl" for="' + id + '">' + esc(label) + '</label><select class="field" id="' + id + '" name="' + name + '">' +
    options.map((x) => '<option value="' + esc(x[0]) + '"' + (String(x[0]) === String(value == null ? '' : value) ? ' selected' : '') + '>' + esc(x[1]) + '</option>').join('') + '</select>' +
    (o.hint ? '<p class="af-hint">' + o.hint + '</p>' : '') + '</div>';
}
export function check(name, label, on, hint) {
  return '<label class="check af-check"><input type="checkbox" name="' + name + '"' + (on ? ' checked' : '') + '><span>' + esc(label) + (hint ? '<small>' + hint + '</small>' : '') + '</span></label>';
}
export function card(title, inner, o) {
  o = o || {};
  return '<section class="adm-card glass' + (o.cls ? ' ' + o.cls : '') + '"' + (o.id ? ' id="' + o.id + '"' : '') + '>' + (title ? '<h3>' + (o.icon ? ic(o.icon) : '') + esc(title) + '</h3>' : '') + inner + '</section>';
}
export function row(inner) { return '<div class="af-row">' + inner + '</div>'; }

// Lee todos los campos con nombre; las casillas dan true/false
export function read(root) {
  const o = {};
  $$('input[name],select[name],textarea[name]', root).forEach((n) => {
    if (n.closest('[data-rp]')) return;
    if (n.type === 'file') return;
    if (n.type === 'radio') { if (n.checked) o[n.name] = n.value; return; }
    if (n.type === 'checkbox') o[n.name] = n.checked;
    else if (n.type === 'number') o[n.name] = n.value === '' ? null : Number(n.value);
    else o[n.name] = n.value.trim();
  });
  return o;
}

// Lista editable (lugares, itinerario, videos extra...). Tipo 'area' = texto largo
function rpField(f, v) {
  const val = v == null ? '' : v;
  if (f[2] === 'area') return '<textarea class="field" data-k="' + f[0] + '" rows="3" placeholder="' + esc(f[1]) + '" aria-label="' + esc(f[1]) + '">' + esc(val) + '</textarea>';
  return '<input class="field" data-k="' + f[0] + '" ' + (f[2] ? 'type="' + f[2] + '" ' : '') + 'placeholder="' + esc(f[1]) + '" aria-label="' + esc(f[1]) + '" value="' + esc(val) + '">';
}
function rpRow(fields, it) {
  return '<div class="rp-row' + (fields.some((f) => f[2] === 'area') ? ' tall' : '') + '">' + fields.map((f) => rpField(f, it ? it[f[0]] : '')).join('') +
    '<div class="rp-ctl"><button type="button" class="icon-btn" data-up aria-label="Subir">' + ic('up') + '</button><button type="button" class="icon-btn" data-del aria-label="Quitar">' + ic('trash') + '</button></div></div>';
}
export function repeater(name, items, fields, o) {
  o = o || {};
  return '<div class="rp" data-rp="' + name + '" data-fields="' + esc(JSON.stringify(fields)) + '">' + (o.label ? '<p class="lbl">' + esc(o.label) + '</p>' : '') +
    '<div class="rp-list">' + (items || []).map((it) => rpRow(fields, it)).join('') + '</div>' +
    '<button type="button" class="btn btn-ghost btn-sm" data-add>' + ic('plus') + esc(o.add || 'Agregar') + '</button>' + (o.hint ? '<p class="af-hint">' + o.hint + '</p>' : '') + '</div>';
}
export function wireRepeaters(root) {
  $$('[data-rp]', root).forEach((rp) => {
    const fields = JSON.parse(rp.dataset.fields);
    const list = $('.rp-list', rp);
    rp.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-add')) {
        list.insertAdjacentHTML('beforeend', rpRow(fields, null));
        const inp = list.lastElementChild.querySelector('[data-k]'); if (inp) inp.focus();
      } else if (b.hasAttribute('data-del')) b.closest('.rp-row').remove();
      else if (b.hasAttribute('data-up')) { const r = b.closest('.rp-row'); if (r.previousElementSibling) list.insertBefore(r, r.previousElementSibling); }
    });
  });
}
export function readRepeater(root, name) {
  const rp = $('[data-rp="' + name + '"]', root); if (!rp) return [];
  return $$('.rp-row', rp).map((r) => {
    const o = {};
    $$('[data-k]', r).forEach((n) => { o[n.dataset.k] = n.type === 'number' ? (n.value === '' ? null : Number(n.value)) : n.value.trim(); });
    return o;
  }).filter((o) => Object.keys(o).some((k) => o[k] !== '' && o[k] != null));
}

export function confirmBox(title, text, okLabel, danger) {
  return new Promise((resolve) => {
    let done = false;
    const m = openModal({ title, html: '<p class="muted">' + esc(text) + '</p><div class="modal-actions"><button type="button" class="btn btn-ghost" data-no>Cancelar</button><button type="button" class="btn ' + (danger ? 'btn-danger' : 'btn-jewel') + '" data-yes>' + esc(okLabel || 'Aceptar') + '</button></div>', onClose: () => { if (!done) resolve(false); } });
    $('[data-no]', m.body).onclick = () => { done = true; resolve(false); m.close(); };
    $('[data-yes]', m.body).onclick = () => { done = true; resolve(true); m.close(); };
  });
}

export function thumb(src, size) { return src ? MN.media.imgUrl(src, size || 300) : ''; }
export function busy(btn, on, label) {
  if (!btn) return;
  if (on) { btn.dataset.html = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="adm-spin"></span>' + esc(label || 'Guardando…'); }
  else { btn.disabled = false; if (btn.dataset.html) btn.innerHTML = btn.dataset.html; }
}
export function errMsg(e) {
  if (!e) return 'Error desconocido.';
  if (e.auth) return 'Tu sesión terminó. Vuelve a entrar.';
  if (e.code === 403 || /PERMISSION/i.test(e.message)) return 'Sin permiso. Revisa las reglas de Firebase (guía paso 2).';
  if (e.code === 400 && /too large|exceeds/i.test(e.message)) return 'Es demasiada información para un solo documento.';
  if (/Failed to fetch|NetworkError|network/i.test(e.message)) return 'Sin conexión. Revisa tu internet.';
  return 'No se pudo completar: ' + e.message;
}
export function stamp(ms) { return ms ? MN.util.fmtShort(ms) : ''; }
