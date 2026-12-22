// Round 158: creatures drawn again in art/ (see tools/art.mjs). What the
// game reads is whole, every drawing in art/ has made it there, and each
// can stand, walk and (what fights) strike and flinch.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { lint } from '../src/render/pixart.js';
import { CREATURE_LOOKS, lookFrame } from '../src/render/sprites.js';
import { drawHumanoid, OUTFIT_COLORS } from '../src/render/people.js';
import { steedPixels } from '../src/render/steeds.js';
import { FORGE } from '../src/render/forge.js';
import '../src/render/bossbody.js';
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
      if (c.master) {
        // A master: its body, every frame, and each part cut out at its hinge.
        assert.deepEqual(lint({ ...d.body, size: d.size }, c.name), []);
        assert.equal(d.body.rows.length, d.size);
        assert.equal(d.body.frames.length, (c.walk || c.idle).length + (c.walk ? 1 : 0));
        assert.deepEqual(Object.keys(d.parts), Object.keys(c.parts || {}));
        for (const [n, q] of Object.entries(d.parts)) assert.ok(q.pix.rows.length && Number.isFinite(q.px + q.py), `${c.name}'s ${n}`);
        assert.equal(FORGE[c.name].pix.body, d.body, `${c.name} is the one the game draws`);
        continue;
      }
      assert.deepEqual(lint(d, c.name), []);
      for (const a of d.alts || []) assert.deepEqual(lint({ ...d, ...a }, c.name), []);
      assert.equal(d.rows.length, d.h || d.size);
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

test('people: legs apart that stride, whatever they wear', () => {
  const look = { skin: '#d8a070', hair: '#5a3420', shirt: '#4a7a5a', pants: '#4a4458', shoes: '#3a2418', hairStyle: 'short' };
  const wide = (p, y) => {
    const on = [];
    for (let x = 0; x < p.w; x++) if (p.alpha(x, y)) on.push(x);
    return on.length ? on[on.length - 1] - on[0] + 1 : 0;
  };
  const still = drawHumanoid(look, 1, 0);
  const step = drawHumanoid(look, 1, 1);
  assert.ok(wide(step, step.h - 3) > wide(still, still.h - 3) + 3, 'a stride is longer than a stand');
  for (const outfit of Object.keys(OUTFIT_COLORS)) {
    for (let d = 0; d < 4; d++) for (let f = 0; f < 5; f++) assert.ok(drawHumanoid({ ...look, outfit }, d, f).d.some(Boolean), outfit);
  }
});

test('a horse is flat: one of three pictures, whichever way it heads', () => {
  const at = (a) => Buffer.from(steedPixels('horse', { coat: 2, saddle: true, banner: '#3060c0' }, a).px.buffer).toString('base64');
  const seen = new Set();
  for (let i = 0; i < 48; i++) seen.add(at((i / 48) * Math.PI * 2));
  assert.equal(seen.size, 4, 'left, right, toward you and away');
});

test('the save step for it', () => {
  assert.ok(STEPS.some((s) => s.to === '1.58.0'));
});
