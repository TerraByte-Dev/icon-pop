// icon-pop engine: turns any flat icon into a lit 3D object and renders a looping scene.
// One WebGL2 fragment shader per look; the icon goes in as a distance field.

const N = 512;            // working resolution of the shape textures
const PAD = 1.3;          // the textures cover [-PAD, PAD] in tile units (the tile is [-1, 1])

/* ------------------------------------------------------------------ shape */

// Signed distance in tile units from a 0..1 coverage mask, negative inside. Each edge pixel becomes a short
// piece of edge (a point and a normal) and every other pixel measures to its nearest piece. Measuring to
// pixel centres instead leaves a ripple along any side that is almost, but not quite, vertical.
function signedDistance(a, n) {
  const c = new Float32Array(n * n); for (let p = 0; p < n * n; p++) c[p] = Math.max(0, Math.min(1, (a[p] - .04) / .86)); // a noisy 90% alpha still counts as solid
  const b = blur(c, n, 1), B = blur(b, n, 3), id = new Int32Array(n * n).fill(-1), D = new Float32Array(n * n).fill(1e5), ex = [], ey = [], nx = [], ny = [];
  const dist = (p, x, y, e) => { const X = x - ex[e], Y = y - ey[e], t = X * nx[e] + Y * ny[e], l = Math.max(0, Math.abs(X * ny[e] - Y * nx[e]) - .6), v = Math.sqrt(t * t + l * l); if (v < D[p]) { D[p] = v; id[p] = e; } };
  for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) {
    const p = y * n + x, s = b[p] >= .5; if (s === b[p - 1] >= .5 && s === b[p + 1] >= .5 && s === b[p - n] >= .5 && s === b[p + n] >= .5) continue;
    const gx = (b[p + 1] - b[p - 1]) / 2, gy = (b[p + n] - b[p - n]) / 2, g = Math.hypot(gx, gy) || 1e-6, t = Math.max(-1, Math.min(1, (.5 - b[p]) / Math.max(g, .1)));
    let sx = B[p + 1] - B[p - 1], sy = B[p + n] - B[p - n]; const sg = Math.hypot(sx, sy); if (sg < .01 || (sx * gx + sy * gy) < .8 * sg * g) { sx = gx; sy = gy; } // a steadier normal, except where a thin gap confuses it
    const sl = Math.hypot(sx, sy) || 1;     ex.push(x + gx / g * t); ey.push(y + gy / g * t); nx.push(sx / sl); ny.push(sy / sl); D[p] = 1e4; dist(p, x, y, ex.length - 1);
  }
  for (let r = 0; r < 2; r++) for (const s of [1, -1]) for (let i = 0; i < n; i++) { const y = s > 0 ? i : n - 1 - i;
    for (const h of [1, -1]) for (let j = 0; j < n; j++) { const x = h > 0 ? j : n - 1 - j, p = y * n + x;
      for (let X = -1; X <= 1; X++) for (let Y = 0; Y >= -1; Y--) { const u = x + X, v = y + Y * s; if (u >= 0 && u < n && v >= 0 && v < n) { const e = id[v * n + u]; if (e >= 0 && e !== id[p]) dist(p, x, y, e); } } } }
  const k = 2 * PAD / n; for (let p = 0; p < n * n; p++) D[p] *= b[p] >= .5 ? -k : k;
  return D;
}
function blur(src, n, r) {
  const k = []; let sum = 0; for (let i = -r * 2; i <= r * 2; i++) { const w = Math.exp(-i * i / (2 * r * r / 1.6)); k.push(w); sum += w; }
  const h = r * 2, t = new Float32Array(n * n), o = new Float32Array(n * n), c = v => v < 0 ? 0 : v > n - 1 ? n - 1 : v;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0; for (let i = -h; i <= h; i++) s += src[y * n + c(x + i)] * k[i + h]; t[y * n + x] = s / sum; }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0; for (let i = -h; i <= h; i++) s += t[c(y + i) * n + x] * k[i + h]; o[y * n + x] = s / sum; }
  return o;
}
// Balloon height: solve lap(u) = -4 inside the shape, height = sqrt(u). Smooth everywhere, no ridges.
// Neighbours outside the edge are extrapolated through the true sub-pixel edge, so slanted sides stay clean.
function balloon(sd, n) {
  let u = null, m = 32;
  for (; m <= n; m *= 2) {
    const k = n / m, h = 2 * PAD / m, d = new Float32Array(m * m), w = new Float32Array(m * m), R = new Float32Array(m * m), list = [[], []];
    for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const X = Math.min(n - 1, (x + .5) * k | 0), Y = Math.min(n - 1, (y + .5) * k | 0); d[y * m + x] = k > 1 ? (sd[Y * n + X] + sd[(Y - 1) * n + X] + sd[Y * n + X - 1] + sd[(Y - 1) * n + X - 1]) / 4 : sd[Y * n + X]; }
    for (let y = 1; y < m - 1; y++) for (let x = 1; x < m - 1; x++) { const p = y * m + x; if (d[p] >= 0) continue; const dp = Math.min(d[p], -.12 * h); let r = 0; for (const q of [p - 1, p + 1, p - m, p + m]) if (d[q] >= 0) r += Math.max(-6, -d[q] / -dp); R[p] = 1 / (4 - r); list[(x + y) & 1].push(p); if (u) { const M = m / 2, fx = Math.min(M - 1.001, Math.max(0, (x + .5) / 2 - .5)), fy = Math.min(M - 1.001, Math.max(0, (y + .5) / 2 - .5)), X = fx | 0, Y = fy | 0, ax = fx - X, ay = fy - Y, i = Y * M + X; w[p] = (u[i] * (1 - ax) + u[i + 1] * ax) * (1 - ay) + (u[i + M] * (1 - ax) + u[i + M + 1] * ax) * ay; } }
    const om = 1.9, its = m > 256 ? 90 : 200;
    for (let it = 0; it < its; it++) { const o = it > its - 12 ? 1 : om; for (const L of list) for (let i = 0; i < L.length; i++) { const p = L[i]; const g = (w[p - 1] + w[p + 1] + w[p - m] + w[p + m] + 4 * h * h) * R[p]; w[p] += o * (g - w[p]); } }
    u = w;
  }
  // Next to the edge the grid shows through as ripples. There height is just slope x distance, so take
  // the slope from a few pixels in, smooth it, and rebuild the rim (and a little beyond it) from that.
  const px = 2 * PAD / n, g = new Float32Array(n * n), deep = p => sd[p] < -3 * px;
  for (let p = 0; p < n * n; p++) if (deep(p)) g[p] = u[p] / -sd[p];
  flood(g, 1, n, deep); const s = blur(g, n, 3);
  for (let p = 0; p < n * n; p++) { const k = Math.max(0, Math.min(1, (-sd[p] / px - 3) / 5)); u[p] = s[p] * Math.max(-sd[p], -12 * px) * (1 - k) + u[p] * k; }
  return blur(u, n, 4);
}
// Carry values from the chosen pixels out to all the others, nearest first.
function flood(v, ch, n, from) {
  const seen = new Uint8Array(n * n); let edge = []; for (let p = 0; p < n * n; p++) if (from(p)) { seen[p] = 1; edge.push(p); }
  while (edge.length) { const next = []; for (const p of edge) { const x = p % n; for (const q of [x ? p - 1 : p, x < n - 1 ? p + 1 : p, p - n, p + n]) if (q >= 0 && q < n * n && !seen[q]) { seen[q] = 1; for (let c = 0; c < ch; c++) v[q * ch + c] = v[p * ch + c]; next.push(q); } } edge = next; }
}
function hsl(r, g, b) {
  const M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2; let h = 0;
  if (d) h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l];
}

// Read an image and work out what the object is: transparent logo, logo on a flat colour, or full-bleed art.
export function analyse(img, { fill = .8 } = {}) {
  const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, S = N;
  const cv = new OffscreenCanvas(S, S), g = cv.getContext('2d', { willReadFrequently: true });
  const k = S / Math.max(w, h); g.imageSmoothingQuality = 'high';
  g.drawImage(img, (S - w * k) / 2, (S - h * k) / 2, w * k, h * k);
  let d = g.getImageData(0, 0, S, S).data, a = new Float32Array(S * S), clear = 0;
  for (let p = 0; p < S * S; p++) { a[p] = d[p * 4 + 3] / 255; if (a[p] < .1) clear++; }
  const inside = w === h ? S * S : S * S * Math.min(w, h) / Math.max(w, h); clear -= S * S - inside;
  let kind = 'cutout', bg = null;
  if (clear < S * S * .03) {
    // Opaque: is the border one flat colour?
    const e = []; const m = 6;
    for (let i = m; i < S - m; i += 4) for (const p of [m * S + i, (S - m) * S + i, i * S + m, i * S + S - m]) if (a[p] > .9) e.push(p);
    const med = c => e.map(p => d[p * 4 + c]).sort((x, y) => x - y)[e.length >> 1]; bg = [med(0), med(1), med(2)];
    const dist = p => Math.hypot(d[p * 4] - bg[0], d[p * 4 + 1] - bg[1], d[p * 4 + 2] - bg[2]);
    const flat = e.filter(p => dist(p) < 26).length / e.length;
    if (flat > .86) {
      kind = 'flat';
      // Flood from the border so holes the same colour as the background stay part of the object's art.
      const out = new Uint8Array(S * S), st = [];
      for (let i = 0; i < S; i++) st.push(i, (S - 1) * S + i, i * S, i * S + S - 1);
      while (st.length) { const p = st.pop(); if (out[p] || (a[p] > .5 && dist(p) > 60)) continue; out[p] = 1; const x = p % S; if (x) st.push(p - 1); if (x < S - 1) st.push(p + 1); if (p >= S) st.push(p - S); if (p < S * S - S) st.push(p + S); }
      for (let p = 0; p < S * S; p++) a[p] *= out[p] ? Math.min(1, dist(p) / 90) * (dist(p) > 20) : 1; // times the old alpha, so the padding round a wide picture stays empty
    } else kind = 'art';
  }
  // Fit the object to the tile.
  let x0 = S, x1 = 0, y0 = S, y1 = 0;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (a[y * S + x] > .5) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const src = new OffscreenCanvas(S, S), sg = src.getContext('2d'), im = sg.createImageData(S, S);
  for (let p = 0; p < S * S; p++) { im.data[p * 4] = d[p * 4]; im.data[p * 4 + 1] = d[p * 4 + 1]; im.data[p * 4 + 2] = d[p * 4 + 2]; im.data[p * 4 + 3] = a[p] * 255; }
  sg.putImageData(im, 0, 0);
  g.clearRect(0, 0, S, S);
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
  const half = (kind === 'art' ? .82 : fill * Math.min(1.12, 1.18 - .18 * Math.min(bw, bh) / Math.max(bw, bh))) / PAD * S; // full size of the box's long side
  const z = half / Math.max(bw, bh), W = bw * z, H = bh * z;
  if (kind === 'art') { g.save(); g.beginPath(); g.roundRect((S - W) / 2, (S - H) / 2, W, H, W * .27); g.clip(); }
  g.drawImage(kind === 'art' ? cv0(img, S, w, h, k) : src, x0, y0, bw, bh, (S - W) / 2, (S - H) / 2, W, H);
  if (kind === 'art') g.restore();
  d = g.getImageData(0, 0, S, S).data;
  for (let p = 0; p < S * S; p++) a[p] = d[p * 4 + 3] / 255;

  // A logo saved at 90% alpha is still a solid logo: "solid" means close to the most opaque it gets.
  const lv = new Uint32Array(256); let seen = 0, n = 0, top8 = 255; for (let p = 0; p < S * S; p++) if (a[p] > .5) { lv[a[p] * 255 | 0]++; seen++; }
  for (; top8 > 128 && (n += lv[top8]) < seen * .3; top8--); const full = Math.min(.97, top8 / 255 - .02);

  // Main colour, and where the art departs from it (eyes, spots, letters).
  const bins = new Map();
  for (let p = 0; p < S * S; p += 3) if (a[p] > full - .02) { const q = (d[p * 4] >> 4) << 8 | (d[p * 4 + 1] >> 4) << 4 | d[p * 4 + 2] >> 4; const b = bins.get(q) || [0, 0, 0, 0]; b[0]++; b[1] += d[p * 4]; b[2] += d[p * 4 + 1]; b[3] += d[p * 4 + 2]; bins.set(q, b); }
  const top = [...bins.values()].sort((x, y) => y[0] - x[0]).map(b => [b[1] / b[0], b[2] / b[0], b[3] / b[0], b[0]]);
  const main = top[0] || [255, 255, 255];
  let accent = main, best = 0; for (const c of top) { const s = hsl(c[0] / 255, c[1] / 255, c[2] / 255); const v = s[1] * (1 - Math.abs(2 * s[2] - 1)) * Math.sqrt(c[3]); if (v > best) { best = v; accent = c; } }
  const det = new Float32Array(S * S);
  if (kind !== 'art') for (let p = 0; p < S * S; p++) if (a[p] > .5) { const q = Math.hypot(d[p * 4] / a[p] * a[p] - main[0], d[p * 4 + 1] - main[1], d[p * 4 + 2] - main[2]); det[p] = Math.max(0, Math.min(1, (q - 60) / 60)); }
  const inner = signedDistance(a, S); for (let p = 0; p < S * S; p++) if (inner[p] > -.02) det[p] = 0; // no false detail on the soft rim
  let hasDetail = 0; for (let p = 0; p < S * S; p++) hasDetail += det[p];
  if (hasDetail > 200) flood(det, 1, S, p => inner[p] <= -.02);
  const sdf = blur(inner, S, 3), dd = blur(signedDistance(det, S), S, 1), pf = balloon(sdf, S);

  // Bleed colour outwards so the sides of the object carry the rim colour.
  const col = new Float32Array(S * S * 3), wt = new Float32Array(S * S);
  for (let p = 0; p < S * S; p++) if (a[p] > full) { wt[p] = 1; for (let c = 0; c < 3; c++) col[p * 3 + c] = d[p * 4 + c]; }
  flood(col, 3, S, p => wt[p]);
  const shape = new Float32Array(S * S * 4), art = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const p = y * S + x, q = ((S - 1 - y) * S + x) * 4; // flip: +y is up
    shape[q] = sdf[p]; shape[q + 1] = pf[p]; shape[q + 2] = dd[p]; shape[q + 3] = a[p];
    for (let c = 0; c < 3; c++) art[q + c] = col[p * 3 + c]; art[q + 3] = det[p] * 255; }
  let reach = 0; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (sdf[y * S + x] < 0) reach = Math.max(reach, Math.hypot(x + .5 - S / 2, y + .5 - S / 2) * 2 * PAD / S); // how far it sticks out from the middle
  return { reach, shape, art, kind, main: main.slice(0, 3).map(v => v / 255), accent: accent.slice(0, 3).map(v => v / 255), bg: bg && bg.map(v => v / 255), detail: hasDetail > 200, size: S };
}
function cv0(img, S, w, h, k) { const c = new OffscreenCanvas(S, S), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; const z = S / Math.min(w, h); g.drawImage(img, (S - w * z) / 2, (S - h * z) / 2, w * z, h * z); return c; }

/* --------------------------------------------------------------- renderer */

export class Renderer {
  constructor(size, looks, common) {
    this.size = size; this.looks = looks; this.common = common;
    const c = this.canvas = typeof document !== 'undefined' ? document.createElement('canvas') : new OffscreenCanvas(size, size);
    c.width = c.height = size;
    const gl = this.gl = c.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true, alpha: false });
    if (!gl) throw new Error('This browser has no WebGL2.');
    if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('This GPU cannot draw to float textures.');
    this.prog = {}; this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
    this.acc = this.target(size); this.b1 = this.target(size >> 2); this.b2 = this.target(size >> 2);
    this.pBlur = this.compile(`uniform sampler2D uT;uniform vec2 uD;uniform float uCut;in vec2 v;out vec4 o;void main(){vec3 s=vec3(0);float w=0.;for(int i=-9;i<=9;i++){float g=exp(-float(i*i)/34.);vec3 c=texture(uT,v+uD*float(i)).rgb/max(texture(uT,v+uD*float(i)).a,1e-4);c=max(c-uCut,0.);s+=min(c,vec3(12.))*g;w+=g;}o=vec4(s/w,1);}`);
    this.pOut = this.compile(`uniform sampler2D uT,uB;uniform float uBloom,uVig;in vec2 v;out vec4 o;
      vec3 tm(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){vec4 a=texture(uT,v);vec3 c=a.rgb/a.a+texture(uB,v).rgb*uBloom;vec2 q=v*2.-1.;c*=1.-uVig*smoothstep(.5,1.5,length(q));o=vec4(pow(tm(c*.78),vec3(1./2.2)),1);}`);
  }
  compile(fs) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, `#version 300 es\nout vec2 v;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1);v=p*2.;gl_Position=vec4(p*4.-1.,0,1);}`], [gl.FRAGMENT_SHADER, `#version 300 es\nprecision highp float;precision highp sampler2D;\n${fs}`]]) {
      const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h);
      if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h);
    }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  }
  tex(w, h, i, f, t, d, lin = true) {
    const gl = this.gl, x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, i, w, h, 0, f, t, d);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, lin ? gl.LINEAR : gl.NEAREST], [gl.TEXTURE_MAG_FILTER, lin ? gl.LINEAR : gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return x;
  }
  target(s) { const gl = this.gl, t = this.tex(s, s, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, s }; }
  setIcon(info) { const gl = this.gl; for (const t of [this.tShape, this.tArt, this.tFine]) if (t) gl.deleteTexture(t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    this.tShape = this.tex(info.size, info.size, gl.RGBA16F, gl.RGBA, gl.FLOAT, info.shape); this.tFine = this.tex(info.size, info.size, gl.RGBA32F, gl.RGBA, gl.FLOAT, info.shape, false); this.tArt = this.tex(info.size, info.size, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, info.art); this.info = info; }
  // Draw loop position t (0..1). Samples cover both edge smoothing and motion blur.
  draw(id, t, { samples = 8, most = 0, shutter = .5, frames = 80, colors = {}, params = {} } = {}) {
    const gl = this.gl, L = this.looks[id], P = this.prog[id] ||= this.compile(`#define PAD ${PAD.toFixed(3)}\n${this.common}\n${L.glsl}\n${MAIN}`);
    gl.useProgram(P.p); gl.bindFramebuffer(gl.FRAMEBUFFER, this.acc.f); gl.viewport(0, 0, this.size, this.size); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tShape); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tArt); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.tFine);
    const P2 = { info: this.info, ...params };
    if (most > samples) { // fast frames get more samples, so motion blur is a smear and not a row of ghosts
      const at = o => L.motion(((t + o * shutter / frames) % 1 + 1) % 1, P2).slice(0, 2).flat(), A = at(-.5), B = at(.5);
      samples = Math.min(most, Math.round(samples + 110 * Math.max(...A.map((v, i) => Math.abs(v - B[i])))));
    }
    const lin = c => c.map(v => Math.pow(v, 2.2)), pal = { ...L.colors(this.info), ...colors };
    for (let i = 0; i < samples; i++) {
      const f = (i + .5) / samples - .5, tt = ((t + (samples > 1 ? f * shutter / frames : 0)) % 1 + 1) % 1;
      const jx = (i * .7548776662 + .5) % 1 - .5, jy = (i * .5698402909 + .5) % 1 - .5;
      const m = L.motion(tt, P2), U = P.u;
      gl.uniform1i(U.uS, 0); gl.uniform1i(U.uArt, 1); gl.uniform1i(U.uF, 2); gl.uniform1f(U.uT, tt); gl.uniform1f(U.uSeed, i); gl.uniform1f(U.uDetail, this.info.detail ? 1 : 0); gl.uniform1f(U.uIsArt, this.info.kind === 'art' ? 1 : 0);
      gl.uniform2f(U.uJ, jx * 2.4 / this.size, jy * 2.4 / this.size);
      gl.uniform4fv(U['uM[0]'], new Float32Array(m.flat().concat(Array(16).fill(0)).slice(0, 16)));
      gl.uniform3fv(U.uMain, lin(this.info.main)); gl.uniform3fv(U.uC0, lin(pal.bg)); gl.uniform3fv(U.uC1, lin(pal.a)); gl.uniform3fv(U.uC2, lin(pal.b));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE0);
    const q = this.pBlur; gl.useProgram(q.p); gl.viewport(0, 0, this.b1.s, this.b1.s); gl.uniform1i(q.u.uT, 0);
    let src = this.acc.t; for (let r = 0; r < 2; r++) for (const [d, b] of [[[1, 0], this.b1], [[0, 1], this.b2]]) { gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.bindTexture(gl.TEXTURE_2D, src); gl.uniform2f(q.u.uD, d[0] * (1 + r) / 128, d[1] * (1 + r) / 128); gl.uniform1f(q.u.uCut, src === this.acc.t ? (L.cut ?? 1.2) : 0); gl.drawArrays(gl.TRIANGLES, 0, 3); src = b.t; }
    const o = this.pOut; gl.useProgram(o.p); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.size, this.size); gl.uniform1i(o.u.uT, 0); gl.uniform1i(o.u.uB, 1); gl.uniform1f(o.u.uBloom, L.bloom ?? .35); gl.uniform1f(o.u.uVig, L.vignette ?? .25);
    gl.bindTexture(gl.TEXTURE_2D, this.acc.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, src); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0);
  }
  pixels() { const gl = this.gl, s = this.size, b = new Uint8Array(s * s * 4), o = new Uint8ClampedArray(s * s * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, s, s, gl.RGBA, gl.UNSIGNED_BYTE, b); for (let y = 0; y < s; y++) o.set(b.subarray((s - 1 - y) * s * 4, (s - y) * s * 4), y * s * 4); return o; }
}
const MAIN = `void main(){vec2 uv=v*2.-1.+uJ;vec3 c=scene(uv);if(any(isnan(c))||any(isinf(c)))c=vec3(0);o=vec4(min(c,vec3(30.)),1);}`;

/* --------------------------------------------------------------------- gif */

// Fixed 8x8 dither: a pixel that doesn't change keeps its colour, so still areas cost nothing.
const BAYER = (() => { let m = [[0]]; for (let s = 1; s < 8; s *= 2) { const r = []; for (let y = 0; y < s * 2; y++) { r.push([]); for (let x = 0; x < s * 2; x++) r[y].push(4 * m[y % s][x % s] + [[0, 2], [3, 1]][y / s | 0][x / s | 0]); } m = r; } return m.flat().map(v => (v + .5) / 64 - .5); })();
export function encodeGif(G, frames, size, delay, { colors = 255, dither = 9 } = {}) {
  const pick = Math.min(frames.length, 14), sheet = new Uint8ClampedArray(pick * size * size); // quarter of the pixels from each picked frame
  let o = 0; for (let k = 0; k < pick; k++) { const f = frames[Math.floor(k * frames.length / pick)]; for (let y = k & 1; y < size; y += 2) for (let x = 0; x < size; x += 2) { const p = (y * size + x) * 4; sheet[o++] = f[p]; sheet[o++] = f[p + 1]; sheet[o++] = f[p + 2]; sheet[o++] = 255; } }
  const pal = G.quantize(sheet.subarray(0, o), colors, { format: 'rgb565' }), T = pal.length; pal.push([0, 0, 0]);
  const gif = G.GIFEncoder(), cache = new Int16Array(1 << 18).fill(-1); let prev = null;
  const near = (r, g, b) => { const k = (r >> 2) << 12 | (g >> 2) << 6 | b >> 2; if (cache[k] >= 0) return cache[k]; let m = 1e9, q = 0; for (let i = 0; i < T; i++) { const c = pal[i], a = r - c[0], e = g - c[1], f = b - c[2], s = 2 * a * a + 4 * e * e + 3 * f * f; if (s < m) { m = s; q = i; } } return cache[k] = q; };
  frames.forEach((f, n) => {
    const idx = new Uint8Array(size * size); let same = 0;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const p = y * size + x, d = BAYER[(y & 7) * 8 + (x & 7)] * dither, c = v => v < 0 ? 0 : v > 255 ? 255 : v; idx[p] = near(c(f[p * 4] + d), c(f[p * 4 + 1] + d), c(f[p * 4 + 2] + d)); }
    const out = idx.slice(); if (prev) for (let p = 0; p < out.length; p++) if (out[p] === prev[p]) { out[p] = T; same++; }
    gif.writeFrame(out, size, size, { palette: n ? undefined : pal, delay, transparent: !!prev, transparentIndex: T, dispose: 1, repeat: 0 }); prev = idx;
  });
  gif.finish(); return gif.bytes();
}

// Discord turns away big files, so a busy picture gets smaller pixels rather than fewer frames.
export function packGif(gifenc, frames, size, delay, { max = 7.9e6, ...opts } = {}) {
  let bytes = encodeGif(gifenc, frames, size, delay, opts), s = size;
  while (bytes.length > max && s > 160) {
    const t = Math.max(160, Math.floor(s * Math.min(.94, Math.sqrt(max / bytes.length) * .97) / 8) * 8);
    bytes = encodeGif(gifenc, frames.map(f => shrink(f, size, t)), t, delay, opts); s = t;
  }
  return { bytes, size: s };
}
function shrink(f, n, m) { // area average
  const o = new Uint8ClampedArray(m * m * 4), k = n / m;
  for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) {
    let r = 0, g = 0, b = 0, w = 0; const X = x * k, Y = y * k;
    for (let j = Y | 0; j < Math.min(n, Y + k); j++) for (let i = X | 0; i < Math.min(n, X + k); i++) { const v = (Math.min(i + 1, X + k) - Math.max(i, X)) * (Math.min(j + 1, Y + k) - Math.max(j, Y)), p = (j * n + i) * 4; r += f[p] * v; g += f[p + 1] * v; b += f[p + 2] * v; w += v; }
    const q = (y * m + x) * 4; o[q] = r / w; o[q + 1] = g / w; o[q + 2] = b / w; o[q + 3] = 255;
  }
  return o;
}
