// Codigo QR en SVG (se carga solo en el proyector y en el panel).
import qrcode from 'qrcode-generator';

window.MN.qrSvg = function (text, opt) {
  opt = opt || {};
  const q = qrcode(0, opt.ec || 'M');
  q.addData(String(text), 'Byte');
  q.make();
  const n = q.getModuleCount(), m = opt.margin == null ? 2 : opt.margin, s = n + m * 2;
  let d = '';
  for (let r = 0; r < n; r++) {
    let c = 0;
    while (c < n) {
      if (!q.isDark(r, c)) { c++; continue; }
      let e = c; while (e < n && q.isDark(r, e)) e++;
      d += 'M' + (c + m) + ' ' + (r + m) + 'h' + (e - c) + 'v1h-' + (e - c) + 'z';
      c = e;
    }
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + s + ' ' + s + '" shape-rendering="crispEdges" role="img" aria-label="' + (opt.label || 'Código QR') + '">' +
    '<rect width="100%" height="100%" fill="' + (opt.bg || '#fff') + '"/><path fill="' + (opt.fg || '#000') + '" d="' + d + '"/></svg>';
};
