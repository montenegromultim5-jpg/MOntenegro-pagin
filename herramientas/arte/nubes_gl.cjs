// Mar de nubes volumetrico (boda "Vuelo"): se recorre la nube por dentro y se calcula la luz del sol en cada paso.
// Uso: NODE_PATH=$(npm root -g) node nubes_gl.cjs <carpeta> <color> [ancho] [alto]   -> <carpeta>/nubes-<color>.png
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const C = {   // sombra, luz ambiente, sol, direccion del sol
  coral: [[0.34, 0.22, 0.44], [0.74, 0.47, 0.55], [0.92, 0.50, 0.26], [0.55, 0.20, -0.8]], cielo: [[0.36, 0.53, 0.77], [0.72, 0.83, 0.94], [0.46, 0.40, 0.32], [0.55, 0.42, -0.5]],
  oliva: [[0.42, 0.42, 0.33], [0.80, 0.77, 0.64], [0.46, 0.33, 0.17], [-0.55, 0.26, -0.7]], noche: [[0.05, 0.07, 0.19], [0.17, 0.22, 0.40], [0.36, 0.42, 0.56], [-0.55, 0.45, -0.5]]
};
const FS = `precision highp float; uniform vec2 R, O; uniform vec3 S, A, L, D;
float h(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float n(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*f*(f*(f*6.-15.)+10.); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fb(vec3 p, int o){ float a = .5, s = 0.; for (int i = 0; i < 7; i++) { if (i >= o) break; float q = n(p); q = i > 1 ? 1. - abs(2.*q - 1.) * .9 : q; s += a*q; p = p*2.03 + vec3(1.7, 9.2, 4.1); a *= .5; } return s; }
float den(vec3 p, int o){ float g = n(vec3(p.xz*.17, 3.)), k = n(vec3(p.xz*.47 + 7., 8.)); return clamp(-p.y*1.05 - .78 + 2.9*(fb(p*vec3(.5,.66,.5), o) - .34) + 2.2*(g - .42) + .9*(k - .5), 0., 1.); }
void main(){ vec2 q = (gl_FragCoord.xy + O - .5*R) / R.y; vec3 ro = vec3(3., 2.7, 0.), rd = normalize(vec3(q.x, q.y*1. - .17, -1.15)), sd = normalize(D); vec4 c = vec4(0.); float t = 1.2 + .35*h(vec3(gl_FragCoord.xy + O, 1.));
  for (int i = 0; i < 150; i++) { vec3 p = ro + rd*t; if (c.a > .985 || t > 46. || p.y > 3.4 && rd.y > 0.) break; int o = t < 9. ? 7 : t < 20. ? 5 : 4; float d = den(p, o);
    if (d > .004) { float s1 = den(p + sd*.28, 4), s2 = den(p + sd*.8, 3), s3 = den(p + sd*1.7, 2); float lu = exp(-(s1*1.1 + s2*1.5 + s3*1.3)*1.7); vec3 k = mix(A, S, clamp(d*.95 + .25*smoothstep(.6, -1.6, p.y), 0., 1.)) + L*lu*(1.1 - .5*d); float fo = 1. - exp(-.0016*t*t); k = mix(k, A*.82 + L*.28, fo*.75); float al = clamp(d*.62*max(.14, .055*t)*4., 0., 1.); c.rgb += k*al*(1. - c.a); c.a += al*(1. - c.a); }
    t += max(.11, .034*t); }
  gl_FragColor = vec4(min(c.rgb, vec3(c.a)), c.a); }`;
(async () => {
  const [sal, col, W = 1600, H = 720] = process.argv.slice(2), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage();
  const url = await p.evaluate(async ([FS, c, W, H]) => {
    const T = 200, cv = document.createElement('canvas'); cv.width = cv.height = T; const g = cv.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true }), s = (t, x) => { const o = g.createShader(t); g.shaderSource(o, x); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); return o; };
    const P = g.createProgram(); g.attachShader(P, s(g.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }')); g.attachShader(P, s(g.FRAGMENT_SHADER, FS)); g.linkProgram(P); g.useProgram(P); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    const u = (n) => g.getUniformLocation(P, n); g.uniform2f(u('R'), W, H); ['S', 'A', 'L', 'D'].forEach((k, i) => g.uniform3fv(u(k), c[i])); const o = document.createElement('canvas'); o.width = W; o.height = H; const d = o.getContext('2d');
    for (let y = 0; y < H; y += T) for (let x = 0; x < W; x += T) { g.uniform2f(u('O'), x, y); g.clear(g.COLOR_BUFFER_BIT); g.drawArrays(g.TRIANGLES, 0, 3); g.finish(); d.drawImage(cv, x, H - y - T); await new Promise((r) => setTimeout(r, 0)); }
    return o.toDataURL('image/png');
  }, [FS, C[col], +W, +H]);
  fs.writeFileSync(path.join(sal, 'nubes-' + col + '.png'), Buffer.from(url.split(',')[1], 'base64')); console.log(col, W + 'x' + H); await b.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
