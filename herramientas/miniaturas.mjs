// Saca las miniaturas de la pagina de muestras y del panel (src/arte/mini-<diseno>.webp) a partir de las portadas reales.
// Uso, despues de compilar:  node miniaturas.mjs [diseno,diseno...]   (necesita Playwright instalado). Al final se vuelve a compilar.
import http from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png' };
// Los disenos y su muestra salen del catalogo
const { DISENOS } = await import('data:text/javascript;base64,' + (await readFile(join(RAIZ, 'src/js/invite/catalogo.js'))).toString('base64'));
const pide = (process.argv[2] || '').split(',').filter(Boolean), L = DISENOS.filter((d) => !pide.length || pide.includes(d.id)).map((d) => [d.id, d.m]);
const srv = http.createServer(async (q, r) => {
  const p = new URL(q.url, 'http://x').pathname;
  try { const d = await readFile(join(RAIZ, p === '/' ? 'index.html' : p)); r.writeHead(200, { 'Content-Type': TIPOS[extname(p)] || (p === '/' ? 'text/html' : 'application/octet-stream') }); r.end(d); } catch (e) { r.writeHead(404); r.end(); }
});
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
const base = 'http://127.0.0.1:' + srv.address().port + '/';
const b = await chromium.launch();
const saca = async ([d, id]) => {
  const c = await b.newContext({ viewport: { width: 400, height: 800 }, deviceScaleFactor: 1.2, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  await c.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  const p = await c.newPage();
  await p.goto(base + '?inv=' + id + '&vista=1'); await p.waitForSelector('.ph');
  await p.evaluate(() => { document.documentElement.classList.remove('inv-demo'); document.querySelectorAll('.demo-bar,.mdock,.ph-baja').forEach((e) => e.remove()); return document.fonts.ready; });
  await p.waitForTimeout(6500);
  const png = await p.screenshot(); const url = await p.evaluate(async (s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const k = document.createElement('canvas'); k.width = i.width; k.height = i.height; k.getContext('2d').drawImage(i, 0, 0); return k.toDataURL('image/webp', 0.8); }, png.toString('base64'));
  const buf = Buffer.from(url.split(',')[1], 'base64'); await writeFile(join(RAIZ, 'src/arte/mini-' + d + '.webp'), buf); console.log(d, Math.round(buf.length / 1024) + ' KB');
  await c.close();
};
// De cuatro en cuatro para no ahogar a la maquina
await Promise.all([0, 1, 2, 3].map(async () => { for (let x; (x = L.shift());) await saca(x); }));
await b.close(); srv.close();
