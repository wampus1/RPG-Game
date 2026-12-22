// Round 158: creatures drawn again in art/ (see tools/art.mjs). What the
// game reads is whole, every drawing in art/ has made it there, and each
// can stand, walk and (what fights) strike and flinch.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { lint } from '../src/render/pixart.js';
import { CREATURE_LOOKS, lookFrame } from '../src/render/sprites.js';
import { STEPS } from '../src/game/migrate.js';

const dir = new URL('../art/', import.meta.url);
const sheets = fs.readdirSync(dir).filter((f) => f.endsWith('.mjs') && f !== 'kit.mjs');

test('every drawing in art/ is in the game, whole', async () => {
  assert.ok(sheets.length >= 1);
  for (const f of sheets) {
    const src = await import(new URL(f, dir));
    const made = (await import(`../src/render/art/${src.file}.js`))[src.key];
    assert.deepEqual(Object.keys(made).sort(), src.default.map((c) => c.name).sort(), `${f}: run node tools/art.mjs`);
    for (const c of src.default) {
      const d = made[c.name];
      assert.deepEqual(lint(d, c.name), []);
      for (const a of d.alts || []) assert.deepEqual(lint(a, c.name), []);
      assert.equal(d.rows.length, d.size);
      assert.equal(d.frames.length, Object.values(c.poses).reduce((n, p) => n + p.length, 0), `${c.name}: run node tools/art.mjs`);
      assert.equal((d.alts || []).length, (c.alts || []).length);
    }
  }
});

test('each moves: other pictures as it stands and walks, none cut off at the ground', async () => {
  for (const f of sheets) {
    const src = await import(new URL(f, dir));
    for (const c of src.default) {
      const L = CREATURE_LOOKS[c.name];
      if (!L) continue;
      const seen = new Set();
      for (let t = 0; t < 1.5; t += 0.05) seen.add(lookFrame(c.name, { moving: true, id: 0 }, t));
      assert.ok(seen.size >= 2, `${c.name} walks`);
      for (const n of seen) assert.ok(n >= 0 && n < L.frames, `${c.name}: frame ${n}`);
      // Its feet are at the bottom of its square, not above or through it.
      // (What flies or floats, `air`, needn't.)
      const p = L.draw(0, 0);
      let low = -1;
      for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (p.alpha(x, y)) low = y;
      if (!c.air) assert.ok(low >= p.h - 2, `${c.name} stands on the ground (${low} of ${p.h})`);
    }
  }
});

test('colours of their own: a sow pink or tan', () => {
  const at = (v) => Buffer.from(CREATURE_LOOKS.pig.draw(0, v).d).toString('base64');
  assert.notEqual(at(0), at(1));
  assert.notEqual(at(1), at(2));
  assert.equal(at(0), at(3), 'and round again');
});

test('the save step for it', () => {
  assert.ok(STEPS.some((s) => s.to === '1.58.0'));
});
