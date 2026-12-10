// Videos del cliente: reproductor, lista y la intro de cine antes de la pelicula.
const { $, $$, esc, sess, reducedMotion } = window.MN.util;
const { clientVideos, videoThumb, withAutoplay, directVideoDownload } = window.MN.media;
const ic = window.MN.ic;

export function renderVideos(root, c, start, withIntro, autoplay) {
  const vids = clientVideos(c);
  let cur = Math.max(0, Math.min(vids.length - 1, start || 0));
  root.innerHTML = '<section class="vx wrap">' +
    '<div class="vx-player glass"><div class="vx-frame"></div></div>' +
    '<div class="vx-info"><h1 class="vx-title"></h1>' +
    (c.videoDownloadUrl ? '<a class="btn btn-clear btn-sm" href="' + esc(directVideoDownload(c.videoDownloadUrl)) + '" target="_blank" rel="noopener">' + ic('download') + 'Descargar video</a>' : '') + '</div>' +
    (vids.length > 1 ? '<div class="vx-list">' + vids.map((v, i) => '<button type="button" class="vx-item glass" data-i="' + i + '"><span class="vx-thumb" style="background-image:url(&quot;' + esc(videoThumb(v.raw, false)) + '&quot;)"><span class="vx-play">' + ic('play') + '</span>' + (v.isTrailer ? '<span class="chip vx-badge">Tráiler</span>' : '') + '</span><span class="vx-cap">' + esc(v.title) + '</span></button>').join('') + '</div>' : '') +
    '</section>';
  function play(i, autoplay) {
    cur = i;
    const v = vids[i];
    $('.vx-title', root).textContent = v.title;
    const frame = $('.vx-frame', root);
    frame.innerHTML = '';
    const f = document.createElement('iframe');
    f.src = autoplay ? withAutoplay(v.src) : v.src;
    f.title = v.title; f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.allowFullscreen = true;
    frame.appendChild(f);
    $$('.vx-item', root).forEach((b) => b.classList.toggle('on', +b.dataset.i === i));
  }
  $$('.vx-item', root).forEach((b) => { b.onclick = () => { play(+b.dataset.i, true); $('.vx-player', root).scrollIntoView({ behavior: 'smooth', block: 'center' }); }; });
  if (!vids.length) { root.innerHTML = '<p class="view-msg glass">Tu video estará aquí muy pronto.</p>'; return; }
  if (withIntro && !reducedMotion()) {
    playIntro(c, vids[cur]).then(() => play(cur, true));
  } else play(cur, !!(withIntro || autoplay));
}

// Intro de cine: barras, logo que aparece, "Montenegro presenta", nombre y titulo
export function playIntro(c, v) {
  return new Promise((done) => {
    const seen = sess.get('mn_intro_seen', false);
    sess.set('mn_intro_seen', true);
    const o = document.createElement('div');
    o.className = 'cin' + (seen ? ' short' : '');
    o.setAttribute('role', 'presentation');
    o.innerHTML = '<div class="cin-bar top"></div><div class="cin-bar bot"></div>' +
      '<div class="cin-core"><span class="cin-ring"><span class="lg-icon"></span></span>' +
      '<p class="cin-pre">Montenegro presenta</p><p class="cin-name">' + esc(c.name || '') + '</p><p class="cin-sub">' + esc(v ? v.title : '') + '</p></div>' +
      '<button type="button" class="btn btn-ghost btn-sm cin-skip">Saltar intro</button>';
    document.body.appendChild(o);
    let ended = false;
    const end = () => { if (ended) return; ended = true; o.classList.add('out'); setTimeout(() => { o.remove(); done(); }, 520); };
    $('.cin-skip', o).onclick = end;
    const onKey = (e) => { if (e.key === 'Escape' || e.key === 'Enter') { document.removeEventListener('keydown', onKey); end(); } };
    document.addEventListener('keydown', onKey);
    requestAnimationFrame(() => o.classList.add('run'));
    setTimeout(end, seen ? 1400 : 3600);
  });
}
