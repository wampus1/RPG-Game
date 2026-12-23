// Round 158: creatures drawn again in art/ (see tools/art.mjs). What the
// game reads is whole, every drawing in art/ has made it there, and each
// can stand, walk and (what fights) strike and flinch.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { lint } from '../src/render/pixart.js';
import { CREATURE_LOOKS, lookFrame } from '../src/render/sprites.js';
import { drawHumanoid, handAt, OUTFIT_COLORS, GEAR, SHEET_W, SHEET_H, SPR_FOOT, SPR_PAD, SPR_SIDE } from '../src/render/people.js';
import { overlayFrames, OVER_W } from '../src/mod/gear.js';
import { newAsset, encodeCel } from '../src/mod/format.js';
import { PIECES as DRAWN } from '../src/render/art/people_parts.js';
import { PIECES } from '../art/rig/people.mjs';
import { steedPixels } from '../src/render/steeds.js';
import { FORGE } from '../src/render/forge.js';
import { wholePx } from '../src/render/rigged.js';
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
      if (c.rig) {
        // A master: every frame of all it does, whole (src/render/rigged.js).
        const n = Object.values(c.anims).reduce((k, l) => k + l.n, 0);
        assert.equal(d.n, n, `${c.name}: run node tools/art.mjs`);
        for (const g of c.mob ? ['idle', 'walk', 'attack', 'hurt'] : ['idle', 'strike', 'roar', 'hurt']) assert.ok(d.groups[g], `${c.name} has its ${g}`);
        for (const [k, l] of Object.entries(d.marks || {})) assert.equal(l.length, n, `${c.name}: where its ${k} is, in every frame`);
        assert.ok(d.x >= 0 && d.y >= 0 && d.x + d.w <= d.size && d.y + d.h <= d.size, `${c.name} fits its square`);
        if (!c.mob) assert.equal(FORGE[c.name].whole, d, `${c.name} is the one the game draws`);
        const seen = new Set();
        for (let i = 0; i < n; i++) {
          const p = wholePx(d, i);
          let on = 0;
          let h = 0;
          for (let q = 0; q < p.d.length; q += 4) if (p.d[q + 3]) {
            on++;
            h = (h * 31 + q + p.d[q]) >>> 0;
          }
          assert.ok(on > (c.mob ? 40 : 200), `${c.name}, frame ${i}: there's something there`);
          seen.add(h);
        }
        assert.ok(seen.size > n * (c.mob ? 0.6 : 0.8), `${c.name}: its frames differ`);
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
      // (A master's drawn as itself: seen to above.)
      if (!L || (c.rig && !c.mob)) continue;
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

const WHO = { skin: '#d8a070', hair: '#5a3420', shirt: '#4a7a5a', pants: '#4a4458', shoes: '#3a2418', hairStyle: 'short' };
// How far down it goes, and up, and how much of it there is.
const spanOf = (p) => {
  let top = 99;
  let low = -1;
  let n = 0;
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (p.alpha(x, y)) {
    top = Math.min(top, y);
    low = Math.max(low, y);
    n++;
  }
  return { top, low, n };
};
const differs = (a, b) => a.d.some((v, i) => v !== b.d[i]);

test('people: every piece is drawn, and none twice under one name', () => {
  assert.deepEqual(Object.keys(DRAWN).sort(), Object.keys(PIECES).sort(), 'run node tools/people.mjs');
  const names = [...fs.readFileSync(new URL('rig/people.mjs', dir), 'utf8').split('export const PIECES')[1].matchAll(/^ {2}(\w+): \{/gm)].map((m) => m[1]);
  assert.equal(new Set(names).size, names.length, 'a name used again hides the first');
});

test('people: whatever they wear shows, every way round, soles on the ground', () => {
  const plain = [0, 1, 2, 3].map((d) => drawHumanoid(WHO, d, 0));
  const all = [
    ...['straw', 'helmet', 'chef', 'miner', 'cap', 'feather', 'scarf', 'fur', 'beret', 'bandana', 'wide', 'circlet', 'goggles', 'lcap', 'kav', 'hood', 'cowl', 'tricorn', 'ashhood', 'ashhelm', 'mushcap', 'conehat', 'shellhelm', 'galea', 'guanmao', 'antlers', 'souwester', 'clayhelm', 'wreath'].map((hat) => ({ hat })),
    ...Object.keys(OUTFIT_COLORS).map((outfit) => ({ outfit })),
    ...['chain', 'tabard', 'plate', 'leather', 'coat', 'linen', 'kav'].map((body) => ({ gear: { body } })),
    ...Object.keys(GEAR).filter((k) => GEAR[k].pants).map((legs) => ({ gear: { legs } })),
    ...['long', 'braids', 'ponytail', 'bun', 'afro', 'pigtails', 'curly', 'mohawk', 'sidepart', 'spiky', 'topknot', 'wavy', 'undercut', 'bald'].map((hairStyle) => ({ hairStyle })),
    { cape: '#803040' }, { gear: { shield: 'round' } }, { gear: { shield: 'iron' } },
  ];
  for (const on of all) for (let d = 0; d < 4; d++) {
    const p = drawHumanoid({ ...WHO, ...on }, d, 0);
    assert.ok(differs(p, plain[d]), `${JSON.stringify(on)} from ${d}`);
    assert.deepEqual([p.w, p.h, spanOf(p).low], [SHEET_W, SHEET_H, SHEET_H - SPR_FOOT], `${JSON.stringify(on)}: on the ground`);
  }
});

test('people: a child is smaller, an elder bent; one way is the other turned about', () => {
  const grown = spanOf(drawHumanoid(WHO, 0, 0));
  const child = spanOf(drawHumanoid({ ...WHO, small: true }, 0, 0));
  assert.ok(child.top > grown.top + 4 && child.low === grown.low);
  assert.ok(spanOf(drawHumanoid({ ...WHO, stoop: true }, 0, 0)).top > grown.top);
  const l = drawHumanoid(WHO, 1, 1);
  const r = drawHumanoid(WHO, 3, 1);
  for (let y = 0; y < SHEET_H; y++) for (let x = 0; x < SHEET_W; x++) assert.deepEqual([...l.get(x, y)], [...r.get(SHEET_W - 1 - x, y)]);
});

test('people: what is held is where the hand is', () => {
  for (const small of [false, true]) for (let d = 0; d < 4; d++) for (let f = 0; f < 5; f++) {
    const p = drawHumanoid({ ...WHO, small, gloves: '#ff00ff' }, d, f);
    const [x, y] = handAt({ small }, d, f);
    let by = 0;
    for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) by += p.alpha(x + u + SPR_SIDE, y + v + SPR_PAD) ? 1 : 0;
    assert.ok(by > 5, `facing ${d}, frame ${f}${small ? ', a child' : ''}`);
  }
});

test('people: gear art made for the old, smaller figure still sits on the head and the feet', () => {
  const a = newAsset({ name: 'old', w: 16, h: 30, use: 'gear' });
  const idx = new Uint8Array(16 * 30);
  for (let x = 4; x < 12; x++) for (const y of [6, 29]) idx[y * 16 + x] = 1;
  a.frames = [{ dur: 100, cels: { [a.layers[0].id]: encodeCel(idx) } }];
  const [f] = overlayFrames(a);
  const rows = new Set();
  f.forEach((v, i) => {
    if (i % 4 === 3 && v) rows.add(Math.floor(i / 4 / OVER_W));
  });
  const { top, low } = spanOf(drawHumanoid(WHO, 0, 0));
  assert.ok(Math.abs(Math.min(...rows) - top) <= 1, 'at the crown');
  assert.ok(Math.abs(Math.max(...rows) - low) <= 1, 'at the soles');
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
