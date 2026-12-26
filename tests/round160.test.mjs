// Round 160: portraits sculpted by ArtSystem's engine (src/render/portrait/),
// and how the small figures are toned (src/render/folktone.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { drawPortrait } from '../src/render/portrait/index.js';
import { personOf, MIENS, SIZE } from '../src/render/portrait/person.js';
import { castFrame, boxOf } from '../src/render/portrait/cast.js';
import { castPortrait } from '../src/render/portrait/artsystem/portrait.js';
import { featuresOf } from '../src/render/portrait/features.js';
import { PORTRAIT_SCALE, PW, PH, readyNear } from '../src/render/portrait/show.js';
import { tonesOf, toLab, flushed } from '../src/render/tones.js';
import { toneFolk, TRUNK, HAIR, HAND } from '../src/render/folktone.js';
import { drawHumanoid } from '../src/render/people.js';
import { hex } from '../src/render/pixel.js';
import { STEPS } from '../src/game/migrate.js';
import { HAIR_STYLES, HATS, OUTFITS, BEARD_STYLES, DETAILS, MARKS } from '../src/game/hero.js';

const B = { skin: '#d8a880', hair: '#6a3e22', hairStyle: 'short', shirt: '#4a7a9a', pants: '#5a4a3a', shoes: '#4a2e1a', accent: '#b03030', eyeColor: '#3a5a9a', outfit: 'plain' };
const same = (a, b) => Buffer.compare(Buffer.from(a.d.buffer), Buffer.from(b.d.buffer)) === 0;
const light = (c) => toLab(c).L;

test('a portrait is forty-eight across, shown at twice that, and fills its frame', () => {
  assert.equal(SIZE, 48);
  assert.equal(PW * PORTRAIT_SCALE, 96);
  const p = drawPortrait(B, 'calm', { seed: 5 });
  assert.deepEqual([p.w, p.h], [PW, PH]);
  let n = 0;
  const colours = new Set();
  for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) if (p.alpha(x, y)) {
    n++;
    colours.add(p.get(x, y).join());
  }
  assert.ok(n > 1000 && n < 2100, `${n} pixels`);
  assert.ok(colours.size < 40, `${colours.size} colours: few and flat`);
  assert.ok(same(p, drawPortrait(B, 'calm', { seed: 5 })), 'the same every time');
});

test('a blink or an open mouth is cast only where it moves, and nothing else stirs', () => {
  for (const look of [{ ...B, hairStyle: 'long' }, { ...B, hat: 'widehat' }]) {
    const at = (o) => personOf(look, 'calm', { seed: 9, ...o });
    const a = at({});
    const base = castFrame(a.model, a.inks);
    for (const [frame, o] of [['blink', { blink: true }], ['talk2', { talk: 2 }]]) {
      const q = at(o);
      const [x0, y0, x1, y1] = boxOf(frame, q.model, base);
      assert.ok((x1 - x0) * (y1 - y0) < 48 * 48 * 0.4, 'a small part of it');
      const part = castFrame(q.model, q.inks, base, frame).px;
      // (Round 161: the same as if it were cast whole where it moves, but for
      // a pixel or two; and nothing stirs anywhere else.)
      const whole = castFrame(q.model, q.inks).px;
      let off = 0;
      for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) {
        const inside = x >= x0 && x < x1 && y >= y0 && y < y1;
        // (Round 163: of the face. How a chin's shadow falls on a collar goes by
        // the whole picture; kept as it was, it's steadier than cast again.)
        if (inside) off += !'au'.includes(base.r.rows[y][x]) && part.get(x, y).join() !== whole.get(x, y).join();
        else assert.deepEqual(part.get(x, y), base.px.get(x, y), `${frame}: ${x},${y} stirred`);
      }
      assert.ok(off <= 3, `${frame}: ${off}`);
      assert.ok(!same(part, base.px), `${frame} shows`);
    }
  }
});

test('whatever they\'ve on, it can be said in the engine\'s words, with a colour for each', () => {
  const every = [];
  for (const [k, list] of Object.entries({ hairStyle: HAIR_STYLES, hat: HATS, outfit: OUTFITS, acc: DETAILS, mark: MARKS })) for (const v of list) every.push({ ...B, [k]: v });
  for (const v of BEARD_STYLES) every.push({ ...B, beard: true, beardStyle: v });
  for (const v of ['leather', 'linen', 'chain', 'tabard', 'plate', 'coat', 'kav']) every.push({ ...B, gear: { body: v } });
  for (const v of ['third_eye', 'glow', 'chitin', 'gills', 'antennae', 'dense', 'twin_hearts']) every.push({ ...B, mut: [v] });
  every.push({ ...B, small: true }, { ...B, stoop: true }, { ...B, outfit: 'skeleton' }, { ...B, eyes: '#f0a030', visor: true }, { ...B, cape: '#a03030', neck: '#30a030' });
  for (const look of every) for (const m of ['calm', 'weep']) {
    const { model, inks, text } = personOf(look, m, { seed: 3 });
    assert.ok(model.forms.length > 4);
    for (const l of text.split('\n').map((t) => t.trim()).filter(Boolean)) if (!'-.'.includes(l[0])) assert.ok(inks[l[0]], `${l} (${JSON.stringify(look)})`);
    for (const c of Object.values(inks)) assert.match(c, /^#[0-9a-f]{6}(!|(:skin|:metal)?(:(straw|knit|rough|fur|leather|weave|quilt|rib|scales))?)$/);
    // (It goes to another thread: nothing in it that can't.)
    structuredClone({ model, inks });
  }
  for (const m of Object.keys(MIENS)) assert.ok(personOf(B, m).model.mood);
  assert.equal(typeof castPortrait, 'function');
});

test('a face is whose it was: hats, clothes and moods don\'t change it', () => {
  assert.deepEqual(featuresOf({ ...B, hat: 'cap', shirt: '#ffffff' }, 9), featuresOf(B, 9));
  const a = personOf(B, 'calm', { seed: 9 }).model;
  const b = personOf({ ...B, shirt: '#a03030' }, 'rage', { seed: 9 }).model;
  assert.deepEqual(a.turn, b.turn);
  assert.deepEqual(a.at, b.at);
});

test('six tones to a stuff, each lighter than the last, its own the fourth', () => {
  for (const c of ['#4a7a9a', '#d8a880', '#2a2028', '#b03030', '#5a7a4a', '#c0a060']) {
    const T = tonesOf(c);
    assert.equal(T.c.length, 6);
    assert.deepEqual(T.c[T.base], hex(c));
    for (let i = 1; i < 6; i++) assert.ok(light(T.c[i]) > light(T.c[i - 1]) - 0.002, `${c} ${i}`);
  }
  assert.equal(tonesOf('#d8a880', 'skin').c.length, 10);
  const M = tonesOf('#a2a6b4', 'metal');
  assert.ok(light(M.c[M.c.length - 1]) - light(M.c[0]) > 0.6, 'metal goes from dark to bright');
  assert.match(flushed('#d8a880', '#e05a50'), /^#[0-9a-f]{6}$/);
});

test('small figures are toned as patches: lit on the left, shaded on the right, no specks', () => {
  const w = 12;
  const h = 14;
  const n = w * h;
  const A = () => new Uint8Array(n);
  const [role, hue, limb, near, far, tone] = [A(), A(), A(), A(), A(), A()];
  for (let y = 1; y < 13; y++) for (let x = 1; x < 11; x++) {
    const i = y * w + x;
    role[i] = y < 4 ? HAIR : TRUNK;
    hue[i] = y < 4 ? 1 : 0;
    near[i] = y < 4 ? 20 : 16;
  }
  role[8 * w + 5] = HAND;
  hue[8 * w + 5] = 2;
  near[8 * w + 5] = 24;
  toneFolk({ w, h, role, hue, limb, near, metal: [], skin: [false, false, true], far, tone });
  assert.equal(tone[4 * w + 6], 2, 'shade under the hair');
  assert.ok(tone[7 * w + 1] > tone[7 * w + 10], 'lit from the left');
  assert.equal(tone[0], 0);
  const used = new Set([...tone].filter((_, i) => role[i]));
  assert.ok(used.size <= 5, [...used].join());
  // (On people: nobody's more than a few dozen colours.)
  for (let d = 0; d < 4; d++) {
    const p = drawHumanoid({ ...B, hairStyle: 'wavy', outfit: 'vest' }, d, 1);
    const c = new Set();
    for (let i = 0; i < p.d.length; i += 4) if (p.d[i + 3]) c.add(`${p.d[i]},${p.d[i + 1]},${p.d[i + 2]}`);
    assert.ok(c.size > 12 && c.size < 60, `${c.size}`);
  }
});

test('nobody near, no thread, no document: nothing\'s asked for, nothing breaks', () => {
  readyNear(null, 1);
  readyNear({ player: { x: 0, z: 0 }, npcs: [{ x: 1, z: 0, look: B }] }, 9);
  const s = STEPS.find((q) => q.to === '1.60.0');
  const L = { npcs: [{ age: 'child', look: { ...B, outfit: 'bodice' } }, { age: 'adult', look: { ...B, outfit: 'bodice' } }, { age: 'child' }] };
  s.town(L);
  assert.deepEqual(L.npcs.map((r) => r.look && r.look.outfit), ['pinafore', 'bodice', undefined]);
});
