// Round 161: portraits shaded form by form, of the stuff things are made of,
// and faces that are somebody's (src/render/portrait/).
import test from 'node:test';
import assert from 'node:assert/strict';
import { personOf, MIENS } from '../src/render/portrait/person.js';
import { castFrame } from '../src/render/portrait/cast.js';
import { infoOf, castInks } from '../src/render/portrait/paint.js';
import { drawPortrait } from '../src/render/portrait/index.js';
import { STEPS } from '../src/game/migrate.js';
import { GAME_VERSION, compareVersions } from '../src/version.js';

const B = { skin: '#d8a880', hair: '#6a3e22', hairStyle: 'short', shirt: '#4a7a9a', pants: '#5a4a3a', shoes: '#4a2e1a', accent: '#b03030', eyeColor: '#4a2e1a', outfit: 'plain' };
const diff = (a, b) => {
  let n = 0;
  for (let i = 0; i < a.d.length; i += 4) n += a.d[i] !== b.d[i] || a.d[i + 1] !== b.d[i + 1] || a.d[i + 3] !== b.d[i + 3];
  return n;
};

test('what a thing\'s made of is said after its colour, and shows', () => {
  const I = infoOf({ a: '#6a4a2a:straw', b: '#8a8a98:metal:scales', c: '#d8a880:skin', d: '#ffffff!', e: '#6a4a2a' });
  assert.equal(I.a.surface, 'straw');
  assert.equal(I.a.finish, 'matte');
  assert.deepEqual([I.b.finish, I.b.surface], ['metal', 'scales']);
  assert.equal(I.c.surface, undefined);
  assert.ok(I.d.fixed);
  assert.deepEqual(I.a.c, I.e.c, 'the same colours, marked otherwise');
  for (const [look, l, s] of [[{ hat: 'straw' }, 'o', 'straw'], [{ hat: 'fur' }, 'j', 'fur'], [{ outfit: 'cardigan' }, 'v', 'knit'], [{ hat: 'lcap' }, 'o', 'leather'], [{ gear: { body: 'chain' } }, 'g', 'scales']]) {
    const { model, inks } = personOf({ ...B, ...look }, 'calm', { seed: 5 });
    assert.ok(inks[l].endsWith(`:${s}`), `${JSON.stringify(look)}: ${inks[l]}`);
    const smooth = { ...inks, [l]: inks[l].replace(`:${s}`, '') };
    assert.ok(diff(castFrame(model, inks).px, castFrame(model, smooth).px) > 5, `${s} shows`);
  }
});

test('each form has its light, its middle and its shade, and no more of any than it should', () => {
  for (const seed of [5, 82, 159, 236]) {
    const { model, inks } = personOf({ ...B, hat: 'cap' }, 'calm', { seed });
    const { r, info } = castInks(model, inks);
    const L = r.rows.join('');
    const t = [0, 0, 0];
    for (let i = 0; i < L.length; i++) if (L[i] === 'o') t[Math.sign(Number(r.tones[i]) - info.o.base) + 1]++;
    const n = t[0] + t[1] + t[2];
    assert.ok(n > 100, `${n}`);
    assert.ok(t[2] / n > 0.08, `lit: ${t}`);
    assert.ok(t[0] / n > 0.12 && t[0] / n < 0.65, `shaded: ${t}`);
  }
});

test('people aren\'t one face in many hats: turned both ways, resting differently, in one thing over another', () => {
  const turns = new Set();
  const moods = new Set();
  const faces = new Set();
  const under = new Set();
  for (let s = 1; s <= 40; s++) {
    const { model, text } = personOf(B, 'calm', { seed: s * 7919 });
    turns.add(Math.sign(model.turn[0]));
    moods.add(JSON.stringify(model.mood));
    faces.add(text.split('\n')[0]);
    under.add(text.split('\n').filter((l) => /garment|panel/.test(l)).join());
  }
  assert.equal(turns.size, 2);
  assert.ok(moods.size >= 6, `${moods.size} ways to rest`);
  assert.ok(faces.size > 25, `${faces.size} faces`);
  assert.equal(under.size, 4, 'plain clothes four ways');
  // (Making someone up, every change of eyes or skin mustn't turn them about.)
  const at = (o) => personOf({ ...B, ...o }, 'calm').model.turn[0];
  assert.equal(at({ eyeColor: '#3a6a3a' }), at({ skin: '#8a5636' }));
});

test('turned the other way, a ponytail hangs behind the other ear; a braid worn to one side stays', () => {
  const by = (style) => {
    const out = {};
    for (let s = 1; s < 60; s++) {
      const { model, text } = personOf({ ...B, hairStyle: style }, 'calm', { seed: s });
      out[Math.sign(model.turn[0])] ||= text.split('\n').filter((l) => /^h (lock|ball)/.test(l)).join('\n');
    }
    return out;
  };
  const P = by('ponytail');
  const xs = (t) => [...t.matchAll(/\((-?[\d.]+),/g)].map((m) => Number(m[1]));
  assert.deepEqual(xs(P[1]).map((x) => -x + 0), xs(P[-1]).map((x) => x + 0));
  const S = by('sidebraid');
  assert.equal(S[1], S[-1]);
});

test('every mood\'s still its own on a face with heavy lids', () => {
  const seen = new Set(Object.keys(MIENS).map((m) => Buffer.from(drawPortrait({ ...B, eyeShape: 'hooded' }, m, { seed: 12 }).d.buffer).toString('base64')));
  assert.equal(seen.size, Object.keys(MIENS).length);
});

test('a saved world is told', () => {
  assert.ok(compareVersions(GAME_VERSION, '1.61.0') >= 0);
  const log = [];
  STEPS.find((s) => s.to === '1.61.0').game({}, log);
  assert.equal(log.length, 1);
});
