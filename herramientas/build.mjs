// Compila la pagina: src/ -> raiz del repositorio (pagina principal) o nuevo/ (version de prueba)
// Uso (dentro de la carpeta herramientas):
//   npm install
//   node build.mjs            pagina principal: deja los archivos en la raiz del repositorio
//                             y convierte nuevo/ en un reenvio a la pagina principal
//   node build.mjs --prueba   version de prueba en nuevo/ (Google no la indexa)
//   node build.mjs --dev      sin minificar (para revisar el codigo)
//   --base=https://.../       otra direccion para el sitio (por ejemplo, un dominio propio)
import * as esbuild from 'esbuild';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, readdirSync, statSync, rmSync, cpSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, '..');
const SRC = join(REPO, 'src');
const OUT = join(HERE, 'salida'); // se arma aqui y al final se copia a su lugar
const dev = process.argv.includes('--dev');
const prueba = process.argv.includes('--prueba');
const argBase = process.argv.find((a) => a.startsWith('--base='));
const SITE = argBase ? argBase.slice(7).replace(/\/?$/, '/') : 'https://montenegromultim5-jpg.github.io/MOntenegro-pagin/';
const BASE = prueba ? SITE + 'nuevo/' : SITE;
const ROBOTS = prueba ? '<meta name="robots" content="noindex">\n' : '';

rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, 'icons'), { recursive: true });

// Medidas reales de los dibujos de los disenos (src/arte): el navegador les aparta su lugar antes de que carguen
function medidaWebp(b) {
  const t = b.toString('latin1', 12, 16);
  if (t === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (t === 'VP8L') { const n = b.readUInt32LE(21); return [1 + (n & 0x3fff), 1 + ((n >> 14) & 0x3fff)]; }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
}
{
  const g = {};
  for (const f of readdirSync(join(SRC, 'arte')).filter((x) => /\.webp$/.test(x) && !/^(mini|tela)-/.test(x)).sort()) { const n = f.slice(0, -5), b = n.replace(/-[a-z0-9]+$/, ''); (g[b] = g[b] || {})[n] = medidaWebp(readFileSync(join(SRC, 'arte', f))).join(); }
  const M = {};
  // Si todos los colores miden lo mismo basta con el nombre sin color; si no, va cada archivo
  for (const [b, l] of Object.entries(g)) { const v = [...new Set(Object.values(l))]; if (v.length === 1 && !(b in M)) M[Object.keys(l).length > 1 ? b : Object.keys(l)[0]] = v[0]; else for (const [n, x] of Object.entries(l)) M[n] = x; }
  const txt = '// Lo escribe herramientas/build.mjs con las medidas reales de src/arte. No se edita a mano.\nexport const MED = {\n' + Object.entries(M).map(([k, v]) => "  '" + k + "': [" + v.replace(',', ', ') + ']').join(',\n') + '\n};\n';
  const p = join(SRC, 'js/invite/medidas.js'); let antes = ''; try { antes = readFileSync(p, 'utf8'); } catch (e) { /* primera vez */ }
  if (antes !== txt) writeFileSync(p, txt);
}

const common = { bundle: true, minify: !dev, sourcemap: false, charset: 'ascii', target: ['es2019', 'safari13'], legalComments: 'none', logLevel: 'warning' };

const jsEntries = {
  'app.js': 'js/main.js',
  'portal.js': 'js/portal/index.js',
  'invite.js': 'js/invite/index.js',
  'eventos.js': 'js/upload/index.js',
  'admin.js': 'js/admin/index.js',
  'qr.js': 'js/qr/index.js'
};
for (const [out, src] of Object.entries(jsEntries)) {
  await esbuild.build({ ...common, entryPoints: [join(SRC, src)], outfile: join(OUT, out), format: 'iife', nodePaths: [join(HERE, 'node_modules')], loader: { '.gs': 'text' } });
}
// Compresor de video: solo lo descargan los telefonos que saben usarlo (WebCodecs), por eso va en un formato mas nuevo
await esbuild.build({ ...common, target: ['es2021', 'safari16', 'chrome94'], entryPoints: [join(SRC, 'js/video/index.js')], outfile: join(OUT, 'video.js'), format: 'iife', nodePaths: [join(HERE, 'node_modules')],
  banner: { js: '/* Compresor de video. Incluye Mediabunny (c) Vanilagy y colaboradores, licencia MPL-2.0. Codigo fuente: https://github.com/Vanilagy/mediabunny */' } });
const cssEntries = { 'app.css': 'css/app.css', 'invite.css': 'css/invite.css', 'eventos.css': 'css/eventos.css', 'admin.css': 'css/admin.css' };
for (const [out, src] of Object.entries(cssEntries)) {
  await esbuild.build({ ...common, entryPoints: [join(SRC, src)], outfile: join(OUT, out), external: ['icons/*', 'fonts/*', 'arte/*'] });
}
// Estilos de cada diseno de invitacion: dis/<diseno>.css. Solo se descarga el que se va a ver.
const disenos = readdirSync(join(SRC, 'css/disenos')).filter((f) => /\.css$/.test(f)).sort();
mkdirSync(join(OUT, 'dis'), { recursive: true });
for (const f of disenos) {
  await esbuild.build({ ...common, entryPoints: [join(SRC, 'css/disenos', f)], outfile: join(OUT, 'dis', f), external: ['icons/*', 'fonts/*', 'arte/*'] });
  writeFileSync(join(OUT, 'dis', f), readFileSync(join(OUT, 'dis', f), 'utf8').replace(/url\((["']?)(arte|fonts|icons)\//g, 'url($1../$2/'));
}

// Iconos y manifiesto
for (const f of readdirSync(join(SRC, 'icons'))) copyFileSync(join(SRC, 'icons', f), join(OUT, 'icons', f));
mkdirSync(join(OUT, 'fonts'), { recursive: true });
for (const f of readdirSync(join(SRC, 'fonts'))) copyFileSync(join(SRC, 'fonts', f), join(OUT, 'fonts', f));
// Musica de la invitacion de muestra
mkdirSync(join(OUT, 'muestra'), { recursive: true });
for (const f of readdirSync(join(SRC, 'muestra'))) copyFileSync(join(SRC, 'muestra', f), join(OUT, 'muestra', f));
// Dibujos de los disenos de invitacion (se generan con herramientas/arte)
mkdirSync(join(OUT, 'arte'), { recursive: true });
for (const f of readdirSync(join(SRC, 'arte'))) copyFileSync(join(SRC, 'arte', f), join(OUT, 'arte', f));
const jsonAscii = (t) => t.replace(/[^\x00-\x7f]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
writeFileSync(join(OUT, 'manifest.webmanifest'), jsonAscii(JSON.stringify(JSON.parse(readFileSync(join(SRC, 'manifest.webmanifest'), 'utf8')), null, 1)));
const htmlAscii = (t) => t.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/g, (m, a, b, c) => a + jsonAscii(b) + c)
  .replace(/[^\x00-\x7f]/g, (c) => '&#x' + c.codePointAt(0).toString(16) + ';');

// Version: huella de todos los archivos generados
const files = ['app.js', 'portal.js', 'invite.js', 'eventos.js', 'video.js', 'admin.js', 'qr.js', 'app.css', 'invite.css', 'eventos.css', 'admin.css', 'manifest.webmanifest', ...disenos.map((f) => 'dis/' + f)];
const h = createHash('sha1');
for (const f of files) h.update(readFileSync(join(OUT, f)));
h.update(readFileSync(join(SRC, 'index.html')));
h.update(readFileSync(join(SRC, 'sw.js')));
h.update(BASE + ROBOTS);
for (const f of readdirSync(join(SRC, 'fonts')).sort()) h.update(readFileSync(join(SRC, 'fonts', f)));
for (const f of readdirSync(join(SRC, 'arte')).sort()) h.update(f).update(readFileSync(join(SRC, 'arte', f)));
const V = h.digest('hex').slice(0, 10);

let html = readFileSync(join(SRC, 'index.html'), 'utf8').replaceAll('{{V}}', V).replaceAll('{{BASE}}', BASE).replaceAll('{{CANON}}', SITE).replaceAll('{{ROBOTS}}', ROBOTS);
writeFileSync(join(OUT, 'index.html'), htmlAscii(html));
let sw = readFileSync(join(SRC, 'sw.js'), 'utf8').replaceAll('{{V}}', V);
if (!dev) sw = (await esbuild.transform(sw, { minify: true, charset: 'ascii', target: 'es2019' })).code;
writeFileSync(join(OUT, 'sw.js'), sw);

// Todo en ASCII puro (la subida por la web de GitHub del dueno rompe los acentos)
let bad = [];
const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.(js|css|html|webmanifest|svg|txt)$/.test(f)) { const t = readFileSync(p); for (let i = 0; i < t.length; i++) if (t[i] > 127) { bad.push(p + ' byte ' + i); break; } } } };
walk(OUT);
walk(join(SRC, 'redireccion-nuevo'));
if (bad.length) { console.error('NO ASCII:', bad.join('\n')); process.exit(1); }

const sizes = readdirSync(OUT).filter((f) => !statSync(join(OUT, f)).isDirectory()).map((f) => f + ' ' + (statSync(join(OUT, f)).size / 1024).toFixed(1) + 'KB');

// Copiar a su lugar
if (prueba) {
  rmSync(join(REPO, 'nuevo'), { recursive: true, force: true });
  cpSync(OUT, join(REPO, 'nuevo'), { recursive: true });
} else {
  for (const f of readdirSync(OUT)) {
    const dst = join(REPO, f);
    if (statSync(join(OUT, f)).isDirectory()) rmSync(dst, { recursive: true, force: true });
    cpSync(join(OUT, f), dst, { recursive: true });
  }
  // La antigua version de prueba (/nuevo/) solo reenvia a la pagina principal
  rmSync(join(REPO, 'nuevo'), { recursive: true, force: true });
  cpSync(join(SRC, 'redireccion-nuevo'), join(REPO, 'nuevo'), { recursive: true });
}
console.log('version', V, prueba ? '(prueba en nuevo/)' : '(pagina principal en la raiz)', BASE, '\n' + sizes.join('\n'));
