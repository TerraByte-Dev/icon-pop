import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse, pop } from '../pop.mjs';
import { looks, palettes, paint, LOOP } from '../web/looks.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), logo = path.join(ROOT, 'web/logos/bolt.svg');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('the command line explains itself when something is wrong', () => {
  assert.equal(parse(['a.png']).look, 'globe');
  assert.equal(parse(['a.png', '--look', 'Neon']).out, 'server-icon-neon.gif');
  assert.throws(() => parse([]), /Which logo/);
  assert.throws(() => parse(['a.png', '--look', 'blob']), /Pick one of: globe/);
  assert.throws(() => parse(['a.png', '--palette', 'beige']), /terrabyte/);
  assert.equal(parse(['a.png', '--palette', '#7A2CF0']).palette, '#7a2cf0');
});

test('every look moves, and ends where it starts', () => {
  for (const [id, l] of Object.entries(looks)) {
    const at = t => l.motion(t, { info: { reach: .8 } }).flat();
    assert.ok(at(.05).some((v, i) => Math.abs(v - at(0)[i]) > .01), `${id} moves`);
    // whole turns look the same, and the last slot of each row is a scale
    const a = at(0), b = at(1 - 1e-6);
    for (const i of [3, 7, 11]) assert.ok(Math.abs(a[i] - b[i]) < .02, `${id} slot ${i} closes the loop`);
  }
  assert.equal(LOOP, 3);
});

test('every palette paints every look', () => {
  const info = { kind: 'cutout', main: [.1, .8, .6] };
  for (const p of [...Object.keys(palettes), '#7a2cf0']) for (const l of Object.keys(looks)) for (const c of Object.values(paint(l, p, info))) assert.ok(c.length === 3 && c.every(v => v >= 0 && v <= 1), `${l} ${p}`);
  assert.deepEqual(paint('puff', undefined, info), {});
});

test('AGENT.md names every look and palette that exists', () => {
  const a = read('AGENT.md');
  for (const n of [...Object.keys(looks), ...Object.keys(palettes)]) assert.ok(a.includes(`\`${n}\``), n);
});

test('a logo comes out as a looping GIF that Discord will take', { timeout: 600000 }, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pop-test-')), out = path.join(dir, 'i.gif');
  const r = await pop({ icon: logo, look: 'depth', size: 128, out }), g = fs.readFileSync(out);
  assert.equal(g.subarray(0, 6).toString(), 'GIF89a');
  assert.ok(g.includes(Buffer.from('NETSCAPE2.0')), 'loops');
  assert.ok(r.bytes > 20000 && r.bytes < 8e6);
  assert.ok(fs.existsSync(r.check));
  fs.rmSync(dir, { recursive: true });
});
