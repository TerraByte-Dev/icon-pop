#!/usr/bin/env node
// icon-pop: turns a still logo into an animated 3D Discord server icon.
//   node pop.mjs logo.png --look globe --palette terrabyte -o icon.gif
// No packages to install. It draws in the Chrome, Edge or Chromium already on the machine.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { packGif } from './web/engine.js';
import { looks, palettes, LOOP } from './web/looks.js';
import * as gifenc from './web/vendor/gifenc.esm.js';

const WEB = path.join(path.dirname(fileURLToPath(import.meta.url)), 'web');
const HELP = `Usage: node pop.mjs LOGO [--look NAME] [--palette NAME|#hex] [-o icon.gif]
       node pop.mjs LOGO --try      one picture of every look, to choose from

Looks:    ${Object.keys(looks).join(', ')}
Palettes: ${Object.keys(palettes).join(', ')}, or one colour like "#7a2cf0"
          (leave it out and the colours come from the logo)
Options:  --size 512   pixels per side
          -o FILE      where to write it`;

export function parse(argv) {
  const o = { look: 'globe', size: 512 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i], next = () => { if (argv[i + 1] === undefined) throw new Error(`${a} needs a value.`); return argv[++i]; };
    if (a === '--look') o.look = next().toLowerCase(); else if (a === '--palette') o.palette = next().toLowerCase(); else if (a === '--size') o.size = Number(next());
    else if (a === '-o' || a === '--out') o.out = next(); else if (a === '--try') o.sheet = true; else if (a === '-h' || a === '--help') o.help = true;
    else if (a.startsWith('-')) throw new Error(`Unknown option ${a}.`); else if (o.icon) throw new Error(`One logo at a time (got ${o.icon} and ${a}).`); else o.icon = a;
  }
  if (o.help) return o;
  if (!o.icon) throw new Error('Which logo? Give me a picture file.');
  if (!looks[o.look]) throw new Error(`No look called "${o.look}". Pick one of: ${Object.keys(looks).join(', ')}.`);
  if (o.palette && !palettes[o.palette] && !/^#[0-9a-f]{6}$/.test(o.palette)) throw new Error(`No palette called "${o.palette}". Pick one of: ${Object.keys(palettes).join(', ')}, or a colour like "#7a2cf0".`);
  if (!(o.size >= 128 && o.size <= 1024)) throw new Error('--size goes from 128 to 1024.');
  o.out ||= o.sheet ? 'icon-pop-looks.png' : `server-icon-${o.look}.gif`;
  return o;
}

function findBrowser() {
  const env = process.env, home = os.homedir(), list = [env.CHROME_PATH, env.CHROME];
  for (const b of [env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA]) if (b) list.push(path.join(b, 'Google/Chrome/Application/chrome.exe'), path.join(b, 'Microsoft/Edge/Application/msedge.exe'));
  for (const n of ['Google Chrome', 'Microsoft Edge', 'Chromium', 'Brave Browser']) list.push(`/Applications/${n}.app/Contents/MacOS/${n}`);
  for (const d of (env.PATH || '').split(path.delimiter)) for (const n of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'brave-browser']) list.push(path.join(d, n));
  // browsers that Playwright has downloaded
  for (const root of [env.PLAYWRIGHT_BROWSERS_PATH, '/opt/pw-browsers', path.join(home, '.cache/ms-playwright'), path.join(home, 'Library/Caches/ms-playwright'), env.LOCALAPPDATA && path.join(env.LOCALAPPDATA, 'ms-playwright')]) {
    if (!root || !fs.existsSync(root)) continue;
    for (const v of fs.readdirSync(root).filter(n => /^chromium/.test(n)).sort().reverse()) for (const tail of ['chrome-linux/chrome', 'chrome-linux64/chrome', 'chrome-linux/headless_shell', 'chrome-headless-shell-linux64/chrome-headless-shell', 'chrome-win/chrome.exe', 'chrome-win64/chrome.exe', 'chrome-headless-shell-win64/chrome-headless-shell.exe', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium']) list.push(path.join(root, v, tail));
  }
  return list.find(p => { try { return p && fs.statSync(p).isFile(); } catch { return false; } });
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.avif': 'image/avif' };

// Serve the drawing page to one or more headless browsers and collect what they draw.
function draw(o, say) {
  const exe = findBrowser();
  if (!exe) throw new Error('No Chrome, Edge or Chromium found. Install one (npx playwright install chromium works), or set CHROME_PATH.');
  const N = Math.round(LOOP * 1000 / 30), frames = new Array(N), kids = [], dirs = [];
  let next = 0, done = 0;
  return new Promise((ok, no) => {
    const end = (f, v) => { clearTimeout(clock); srv.close(); srv.closeAllConnections?.(); for (const k of kids) { k.removeAllListeners('exit'); k.kill(); } setTimeout(() => { for (const d of dirs) try { fs.rmSync(d, { recursive: true, force: true, maxRetries: 5 }); } catch { /* the browser may still hold it */ } f(v); }, 300); };
    const clock = setTimeout(() => end(no, new Error('Gave up after 15 minutes.')), 9e5);
    const srv = http.createServer((q, s) => {
      const u = new URL(q.url, 'http://x'), send = (c, t, b) => { s.writeHead(c, { 'content-type': t }); s.end(b); }, body = f => { const c = []; q.on('data', d => c.push(d)).on('end', () => { send(200, 'text/plain', ''); f(Buffer.concat(c)); }); };
      if (u.pathname === '/_icon') return send(200, TYPES[path.extname(o.icon).toLowerCase()] || 'application/octet-stream', fs.readFileSync(o.icon));
      if (u.pathname === '/_job') return send(200, 'application/json', JSON.stringify({ look: o.look, palette: o.palette, size: o.size, sheet: !!o.sheet, frames: N }));
      if (u.pathname === '/_next') { const f = []; while (f.length < 3 && next < N) f.push(next++); return send(200, 'application/json', JSON.stringify(f)); }
      if (u.pathname === '/_hello') return body(b => { // no graphics card: share the frames out between several browsers
        if (kids.length === 1 && !o.sheet && /swiftshader|llvmpipe|software|basic render/i.test(b)) { const n = Math.min(4, os.cpus().length); say(`No graphics card here, so this takes a minute or two (${n} at once).`); for (let i = 1; i < n; i++) start(); } });
      if (u.pathname === '/_fail') return body(b => end(no, new Error(String(b))));
      if (u.pathname === '/_sheet') return body(b => end(ok, b));
      if (u.pathname === '/_frame') return body(b => { frames[+u.searchParams.get('k')] = new Uint8ClampedArray(b); if (++done % 20 === 0) say(`${done} of ${N} frames`); if (done === N) end(ok, frames); });
      const f = path.join(WEB, path.normalize(decodeURIComponent(u.pathname)));
      if (!f.startsWith(WEB + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) return send(404, 'text/plain', 'no');
      send(200, TYPES[path.extname(f)] || 'application/octet-stream', fs.readFileSync(f));
    });
    const start = () => {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'icon-pop-')); dirs.push(dir);
      const args = ['--headless=new', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--disable-background-networking', '--disable-component-update', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--disable-background-timer-throttling', `--user-data-dir=${dir}`];
      if (process.platform === 'linux') args.push('--no-sandbox', '--disable-dev-shm-usage'); // containers; the page is our own and local
      const k = spawn(exe, [...args, `http://127.0.0.1:${srv.address().port}/render.html`], { stdio: 'ignore' });
      k.on('error', e => end(no, e)); k.on('exit', c => end(no, new Error(`The browser closed early (code ${c}).`))); kids.push(k);
    };
    srv.listen(0, '127.0.0.1', start);
  });
}

// A strip of moments from the loop, plus the true 40 px size, so whoever ran this can look at it.
function strip(frames, S) {
  const T = 160, at = [0, 6, 10, 16, 30, 60], W = T * at.length + 60, px = Buffer.alloc(W * T * 4, 24);
  for (let i = 3; i < px.length; i += 4) px[i] = 255;
  const put = (f, x0, y0, t) => { const k = S / t; for (let y = 0; y < t; y++) for (let x = 0; x < t; x++) { const c = [0, 0, 0]; let n = 0; for (let j = y * k | 0; j < Math.max((y * k | 0) + 1, (y + 1) * k | 0); j++) for (let i = x * k | 0; i < Math.max((x * k | 0) + 1, (x + 1) * k | 0); i++) { const p = (j * S + i) * 4; c[0] += f[p]; c[1] += f[p + 1]; c[2] += f[p + 2]; n++; } const q = ((y + y0) * W + x + x0) * 4; for (let z = 0; z < 3; z++) px[q + z] = c[z] / n; } };
  at.forEach((k, i) => put(frames[k], i * T, 0, T)); put(frames[0], T * at.length + 10, 60, 40);
  return png(px, W, T);
}
function png(rgba, w, h) {
  const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(d.length); c.writeUInt32BE(crc(b)); return Buffer.concat([l, b, c]); };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 6;
  const raw = Buffer.alloc((w * 4 + 1) * h); for (let y = 0; y < h; y++) rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
function crc(b) { let c = ~0; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xEDB88320 : 0); } return ~c >>> 0; }

export async function pop(o, say = () => {}) {
  if (!fs.existsSync(o.icon)) throw new Error(`Can't find ${o.icon}.`);
  const got = await draw(o, say);
  fs.mkdirSync(path.dirname(path.resolve(o.out)), { recursive: true });
  if (o.sheet) { fs.writeFileSync(o.out, got); return { out: path.resolve(o.out) }; }
  o.peek?.(got); // lets the tests look at the raw frames
  say('Packing the GIF');
  const { bytes, size } = packGif(gifenc, got, o.size, 30), check = o.out.replace(/\.gif$/i, '') + '-check.png';
  fs.writeFileSync(o.out, bytes); fs.writeFileSync(check, strip(got, o.size));
  return { out: path.resolve(o.out), check: path.resolve(check), size, bytes: bytes.length };
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const o = parse(process.argv.slice(2));
    if (o.help) console.log(HELP);
    else {
      const r = await pop(o, m => console.error(m));
      console.log(o.sheet ? `Every look, side by side: ${r.out}` : `${r.out}\n${r.size} x ${r.size}, ${(r.bytes / 1e6).toFixed(1)} MB\nLook at this before you hand it over: ${r.check}`);
    }
  } catch (e) { console.error(`icon-pop: ${e.message}`); process.exit(1); }
}
