// Round 165: what can be shown is shown, not written out: blows, pickups and
// refusals; and what's held in the 3D world drawn flat, true to the fist.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeGame } from './helpers.mjs';
import { ART, SIGN_T, addSign, floatSign, signFor, tickSigns } from '../src/ui/signs.js';
import { WOUND_T, drawWound, woundAngle, woundKind } from '../src/render/wound.js';
import { ITEMS } from '../src/world/items.js';
import { FORMS, STUFF, draw, reach } from '../town3d/world/flat.js';
import { STEPS } from '../src/game/migrate.js';
import { GAME_VERSION, compareVersions } from '../src/version.js';

test('a blow on you leaves a mark on the side it came from, and no words', () => {
  const g = makeGame(12345, { wg: 10 }), p = g.player, heard = [];
  g.audio = { play: (n) => heard.push(n) };
  const n = g.ui.msgs.length, wolf = { kind: 'creature', species: 'wolf', name: 'Wolf', x: p.x + 1, y: p.y, z: p.z };
  p.hp = p.maxHp = 20;
  g.damage(p, 3, wolf);
  assert.equal(g.ui.msgs.length, n, 'said nothing');
  const w = g.wounds.at(-1);
  assert.deepEqual([w.dx, w.dz, w.kind], [1, 0, 'claw']);
  assert.ok(heard.includes('blow_claw'));
  g.damage(p, 8, { kind: 'npc', heldItem: () => 'iron_sword', x: p.x, y: p.y, z: p.z - 1 });
  assert.equal(g.wounds.at(-1).kind, 'edge');
  assert.ok(heard.includes('blow_heavy'), 'a heavy one sounds it');
  for (let i = 0; i < 40; i++) g.fadeJolt(0.05);
  assert.ok(g.wounds.every((q) => q.t > WOUND_T), 'and it fades');
  for (let i = 0; i < 12; i++) g.wound(p, wolf, 1);
  assert.ok(g.wounds.length <= 4, 'never piling up');
});

test('every kind of mark is drawn, whichever way it came and however late', () => {
  let n = 0;
  const pen = { fillRect: (...a) => { n++; assert.ok(a.every(Number.isFinite)); } };
  for (const kind of ['edge', 'claw', 'blunt']) for (const [x, z] of [[1, 0], [0, 1], [-1, -1], [0, 0]]) for (const t of [0, 0.1, 0.3, 0.6]) {
    n = 0;
    drawWound(pen, 512, 288, { t, k: 0.5, kind, seed: 3 }, woundAngle(x, z));
    if (t === 0.1) assert.ok(n > 20, `${kind} ${x},${z}`);
  }
  assert.equal(woundKind(null, ITEMS), 'blunt');
});

test('notices become signs; news stays news', () => {
  assert.deepEqual(signFor(`+3 ${ITEMS.apple.name}`), { item: 'apple', n: 3, got: true });
  assert.equal(signFor('You can only sleep at night.').k, 'moon');
  assert.equal(signFor('You have no arrows.').item, 'arrow');
  assert.equal(signFor('Ate Apple. (+2 HP, and 3 more over 4s)').n, 5);
  assert.ok(signFor('You sit down. (T to wait a while, move to stand up)').gone);
  for (const s of ['+2 Charisma from the feast', 'You have no idea.', 'Hazelham is raided!', 'Mira the smith has died.', 'You are now a citizen of Hazelham!', 'The builders have started on your cottage.']) assert.equal(signFor(s), null, s);
  assert.equal(floatSign('PARRY!'), 'burst');
  assert.equal(floatSign('the bones rise'), null);
  for (const [k, rows] of Object.entries(ART)) assert.ok(rows.every((r) => r.length === 12) && rows.length === 11, `${k} is square`);
});

test('the same sign again adds to the first, and all of them go', () => {
  const L = [];
  addSign(L, signFor('+1 Apple'));
  tickSigns(L, 0.3);
  addSign(L, signFor('+2 Apple'));
  assert.equal(L.length, 1);
  assert.equal(L[0].n, 3);
  for (let i = 0; i < 20; i++) addSign(L, { k: 'moon', no: true, item: `x${i}` });
  assert.ok(L.length <= 9);
  tickSigns(L, SIGN_T + 0.1);
  assert.equal(L.length, 0);
});

test('everything held is drawn flat at any angle, and a sword is longer than a dagger', () => {
  const made = { m: STUFF.iron, gem: null, rim: null };
  for (const f of Object.keys(FORMS)) for (const a of [-1.5, 0, 0.7, 1.6]) for (const t of [-1, 0, 0.8]) {
    const c = draw(f, made, { a, t, m: 1, pull: 0.5, nock: [40, -60] });
    assert.ok(c && c.w > 8 && c.h > 8, `${f} at ${a}, ${t}`);
  }
  const tall = (f) => draw(f, made, { a: 0, t: 0, m: 1 }).h;
  assert.ok(tall('dagger') < tall('short') && tall('short') < tall('sword') && tall('sword') < tall('great'));
  assert.ok(reach('sword', 194) > 300, 'true to the fist');
});

test('a world from before comes on', () => {
  assert.ok(compareVersions(GAME_VERSION, '1.65.0') >= 0);
  assert.ok(STEPS.some((s) => s.to === '1.65.0'));
});
