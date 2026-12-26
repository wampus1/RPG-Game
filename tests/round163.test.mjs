// Round 163: what people wear in their portraits, made again, and what's
// drawn on it by hand (src/render/portrait/strokes.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { personOf, HATS } from '../src/render/portrait/person.js';
import { castFrame } from '../src/render/portrait/cast.js';
import { parseStrokes, drawStrokes } from '../src/render/portrait/strokes.js';
import { Px } from '../src/render/pixel.js';
import { STEPS } from '../src/game/migrate.js';
import { GAME_VERSION, compareVersions } from '../src/version.js';

const B = { skin: '#d8a880', hair: '#6a3e22', hairStyle: 'short', shirt: '#4a7a9a', pants: '#5a4a3a', shoes: '#4a2e1a', accent: '#b03030', eyeColor: '#4a2e1a', outfit: 'plain' };
const diff = (a, b) => {
  let n = 0;
  for (let i = 0; i < a.d.length; i += 4) n += a.d[i] !== b.d[i] || a.d[i + 1] !== b.d[i + 1] || a.d[i + 2] !== b.d[i + 2] || a.d[i + 3] !== b.d[i + 3];
  return n;
};
const FACE = ['glasses', 'monocle', 'eyepatch', 'bandage', 'goggles', 'nosering', 'ashmask'];
const WORN = [{ outfit: 'miner' }, { outfit: 'mistcloak' }, { outfit: 'robe_white' }, { neck: '#a03030' }, { cape: '#a03030' }, { gear: { body: 'plate' } }, { pattern: 'patches' }];

test('every stroke can be read, in a colour there is, and goes to another thread', () => {
  let n = 0;
  for (const look of [...Object.keys(HATS).map((hat) => ({ hat })), ...FACE.map((acc) => ({ acc })), ...WORN]) {
    const { model, inks } = personOf({ ...B, ...look }, 'calm', { seed: 5 });
    if (!model.strokes) continue;
    n++;
    structuredClone(model);
    for (const f of parseStrokes(model.strokes)) {
      const used = f.kind === 'stamp' ? [...f.rows.replace(/[./~%]/g, '')] : [f.l];
      for (const l of used) assert.ok(inks[l], `${JSON.stringify(look)}: ${f.text}`);
      if (f.kind === 'stamp') assert.equal(new Set(f.rows.split('/').map((r) => r.length)).size, 1, `${JSON.stringify(look)}: rows as wide as each other`);
      for (const p of f.pts) assert.ok(p.length === 3 && p.every(Number.isFinite), f.text);
    }
  }
  assert.ok(n >= 26, `${n}`);
  assert.throws(() => parseStrokes('o scribble (0,0,0)'));
});

test('a line has no gaps in it and no elbows', () => {
  const at = { rows: Array(30).fill('a'.repeat(30)), tones: '3'.repeat(900), dep: new Float32Array(900), U: 1, at: [15, 15], facing: 1, eyes: [], turned: [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[1, 0, 0], [0, 1, 0], [0, 0, 1]]] };
  for (const pts of ['(-12,-9,0) (11,7,0)', '(-3,-12,0) (4,12,0)', '(-10,-10,0) (0,9,0) (10,-10,0)', '(-9,2,0) (0,0,0) (3,9,0)']) {
    const px = new Px(30, 30);
    drawStrokes(px, parseStrokes(`a line ${pts}`), at, { a: { base: 0, c: [[255, 0, 0, 255]] } });
    const on = (x, y) => (x >= 0 && y >= 0 && x < 30 && y < 30 && px.alpha(x, y) ? 1 : 0);
    let ends = 0;
    for (let y = 0; y < 30; y++) for (let x = 0; x < 30; x++) if (on(x, y)) {
      let n = -1;
      for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) n += on(x + a, y + b);
      assert.ok(n > 0, `${pts}: a pixel by itself at ${x},${y}`);
      if (n === 1) ends++;
    }
    assert.equal(ends, 2, pts);
  }
});

test('what\'s drawn on shows, whichever way they\'re turned', () => {
  for (const look of [{ hat: 'galea' }, { hat: 'clayhelm' }, { hat: 'guanmao' }, { hat: 'lcap' }, { acc: 'glasses' }, { acc: 'eyepatch' }, { acc: 'monocle' }, { acc: 'goggles' }]) {
    const seen = new Set();
    for (const seed of [5, 82, 159, 390]) {
      const { model, inks } = personOf({ ...B, ...look }, 'calm', { seed });
      const side = Math.sign(model.turn[0]);
      if (seen.has(side)) continue;
      seen.add(side);
      const n = diff(castFrame(model, inks).px, castFrame({ ...model, strokes: undefined }, inks).px);
      assert.ok(n >= 12, `${JSON.stringify(look)} turned ${side}: ${n}`);
    }
    assert.equal(seen.size, 2);
  }
});

test('a patch covers one eye, the near one; glasses leave both to be seen', () => {
  for (const seed of [5, 159]) {
    const by = (acc) => {
      const { model, inks } = personOf({ ...B, acc }, 'calm', { seed });
      return castFrame(model, inks);
    };
    const bare = by(undefined);
    const E = bare.r.eyes.map((e) => e.slice(0, 2).map(Math.floor));
    const near = bare.r.facing >= 0 ? 1 : 0;
    const same = (a, i) => a.px.get(...E[i]).join() === bare.px.get(...E[i]).join();
    const patch = by('eyepatch');
    assert.ok(!same(patch, near));
    assert.ok(same(patch, 1 - near));
    const glasses = by('glasses');
    assert.ok(same(glasses, 0) && same(glasses, 1));
  }
});

test('a blink behind glasses or under a helmet stirs nothing but the eyes', () => {
  for (const look of [{ acc: 'glasses' }, { hat: 'helmet' }, { acc: 'goggles' }]) {
    const at = (o) => personOf({ ...B, ...look }, 'calm', { seed: 9, ...o });
    const a = at({});
    const base = castFrame(a.model, a.inks);
    const q = at({ blink: true });
    const n = diff(castFrame(q.model, q.inks, base, 'blink').px, base.px);
    assert.ok(n < 60, `${JSON.stringify(look)}: ${n}`);
  }
});

test('a hat isn\'t cut off by the frame above', () => {
  for (const hat of ['tricorn', 'galea', 'turban', 'guanmao', 'clayhelm', 'antlers', 'ashhelm', 'chef', 'helmet', 'cap']) {
    const { model, inks } = personOf({ ...B, hat }, 'calm', { seed: 5 });
    const { px } = castFrame(model, inks);
    let n = 0;
    for (let x = 0; x < 48; x++) n += px.alpha(x, 0) ? 1 : 0;
    assert.ok(n <= 12, `${hat}: ${n} across the top`);
  }
});

test('a saved world is told', () => {
  assert.ok(compareVersions(GAME_VERSION, '1.63.0') >= 0);
  const log = [];
  STEPS.find((s) => s.to === '1.63.0').game({}, log);
  assert.equal(log.length, 1);
});
