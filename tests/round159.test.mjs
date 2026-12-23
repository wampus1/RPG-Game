// Round 159: skirts and the rest to wear, more hair and faces, and the
// portrait beside what people say (src/render/portrait/).
import test from 'node:test';
import assert from 'node:assert/strict';
import { drawHumanoid, wornBy, BOTTOMS, SKIRTS, WORN_OUTFITS } from '../src/render/people.js';
import { drawPortrait, PW, PH, MIENS } from '../src/render/portrait/index.js';
import { HAIR, BEARD } from '../src/render/portrait/hair.js';
import { WEAR, HATS as HAT_ART } from '../src/render/portrait/wear.js';
import { featuresOf, JAWS, NOSES } from '../src/render/portrait/face.js';
import { mienOf, cueOf, sentenceAt, mouthAt, blinkAt, faceSeed } from '../src/render/portrait/show.js';
import { HAIR_STYLES, HATS, OUTFITS, BEARD_STYLES, DETAILS, MARKS, PATTERNS, randomHero, normalizeHero } from '../src/game/hero.js';
import { makeLook, newerDress } from '../src/entities/npcgen.js';
import { parseFx } from '../src/ui/textfx.js';
import { DialogueWindow } from '../src/ui/windows.js';
import { ITEMS } from '../src/world/items.js';
import { recipesFor } from '../src/world/recipes.js';
import { STOCK } from '../src/sim/econ.js';
import { smithIcon } from '../src/render/iconsmith.js';
import { RNG } from '../src/util/rng.js';
import { STEPS } from '../src/game/migrate.js';
import { COLS } from '../src/config.js';

const B = { skin: '#d8a880', hair: '#6a3e22', hairStyle: 'short', shirt: '#4a7a9a', pants: '#5a4a3a', shoes: '#4a2e1a', accent: '#b03030', eyeColor: '#3a5a9a', outfit: 'plain' };
const sum = (p) => {
  let h = 2166136261;
  for (let i = 0; i < p.d.length; i++) h = Math.imul(h ^ p.d[i], 16777619);
  return h >>> 0;
};

test('what\'s worn below shows, every way someone faces and walking', () => {
  for (let dir = 0; dir < 4; dir++) for (let f = 0; f < 3; f++) {
    const seen = new Set(BOTTOMS.map((bottom) => sum(drawHumanoid({ ...B, bottom }, dir, f))));
    assert.equal(seen.size, BOTTOMS.length, `facing ${dir}, frame ${f}`);
  }
  assert.ok(SKIRTS.has ? SKIRTS.has('skirt') : SKIRTS.includes('skirt'));
  // (A robe or a gown covers it; trousers put on go over a skirt.)
  assert.equal(wornBy({ ...B, bottom: 'skirt', outfit: 'robe_blue' }).bottom, null);
  assert.equal(wornBy({ ...B, bottom: 'skirt', outfit: 'ballgown' }).bottom, null);
  assert.equal(wornBy({ ...B, bottom: 'skirt', gear: { legs: 'leather' } }).bottom, null);
  assert.equal(wornBy({ ...B, gear: { legs: 'kilt:#2f5fc0' } }).bottom, 'kilt');
});

test('skirts, gowns and hats can be made, bought, dyed and put on', () => {
  const made = new Set(['hand', 'workbench', 'tailor', 'anvil'].flatMap((s) => recipesFor(s)).map((r) => r.out));
  const keys = ['wool_skirt', 'long_skirt', 'kilt', 'short_trousers', 'baggy_trousers', 'linen_dress', 'ball_gown', 'poncho', 'knitted_shawl', 'leather_jerkin', 'quilted_doublet', 'silk_kaftan', 'tailcoat', 'top_hat', 'turban', 'head_wrap', 'bonnet', 'forester_hat', 'feathered_hat', 'laurel_crown'];
  const pics = new Set();
  const plain = sum(drawHumanoid(B, 0, 0));
  for (const k of keys) {
    const it = ITEMS[k];
    assert.ok(it && it.kind === 'armor', k);
    assert.ok(made.has(k), `${k} can be made`);
    pics.add(sum(smithIcon(k, it)));
    const look = it.slot === 'head' ? { ...B, hat: it.look } : { ...B, gear: { [it.slot]: it.look } };
    assert.notEqual(sum(drawHumanoid(look, 0, 0)), plain, `${k} shows on you`);
    assert.notEqual(sum(drawPortrait({ ...look, gear: look.gear && { ...look.gear } }, 'calm')), it.slot === 'legs' ? 0 : sum(drawPortrait(B, 'calm')), `${k} shows close to`);
  }
  assert.equal(pics.size, keys.length, 'each with a picture of its own');
  for (const k of ['wool_skirt_red', 'kilt_green', 'linen_dress_blue', 'ball_gown_purple']) assert.ok(ITEMS[k] && ITEMS[k].tailored, k);
  for (const k of STOCK.tailor) assert.ok(ITEMS[k], `the tailor's ${k} is a thing`);
  for (const k of Object.keys(WORN_OUTFITS)) assert.ok(WEAR[k], k);
});

test('everything to pick from is drawn, small and large', () => {
  for (const h of HAIR_STYLES) assert.ok(h === 'bald' || HAIR[h], `hair: ${h}`);
  for (const b of BEARD_STYLES) assert.ok(BEARD[b], `beard: ${b}`);
  for (const h of HATS.filter(Boolean)) assert.ok(HAT_ART[h] || HAT_ART[`${h}hat`], `hat: ${h}`);
  for (const [k, list] of Object.entries({ hairStyle: HAIR_STYLES, hat: HATS, outfit: OUTFITS, acc: DETAILS, mark: MARKS, pattern: PATTERNS })) {
    const big = new Set();
    for (const v of list) {
      const look = { ...B, [k]: v };
      assert.ok(drawHumanoid(look, 0, 0));
      big.add(sum(drawPortrait(look)));
    }
    assert.equal(big.size, list.length, `every ${k} looks like itself`);
  }
});

test('a face is the same person\'s in every mood, and each mood shows', () => {
  const seen = new Set();
  for (const m of Object.keys(MIENS)) {
    const p = drawPortrait(B, m, { seed: 5 });
    assert.equal(p.w, PW);
    assert.equal(p.h, PH);
    seen.add(sum(p));
  }
  assert.equal(seen.size, Object.keys(MIENS).length);
  assert.notEqual(sum(drawPortrait(B, 'calm', { talk: 2 })), sum(drawPortrait(B, 'calm')));
  assert.notEqual(sum(drawPortrait(B, 'calm', { blink: true })), sum(drawPortrait(B, 'calm')));
  assert.deepEqual(featuresOf({ ...B, hat: 'cap', shirt: '#ffffff' }, 9), featuresOf(B, 9));
  assert.equal(featuresOf({ ...B, jaw: 'heart' }, 9).jaw, 'heart');
  const faces = new Set();
  for (let i = 1; i < 60; i++) faces.add(JSON.stringify(featuresOf(B, i)));
  assert.ok(faces.size > 50, 'few people share a face');
});

test('the face goes with what\'s said, and how they feel', () => {
  const npc = { kind: 'npc', name: 'Ada Reed', hp: 10, maxHp: 10, rec: { name: { first: 'Ada', last: 'Reed' }, mood: 0.6, idx: 1 }, settlement: { id: 1 } };
  const game = { sim: { abs: 100, opinion: () => 0 } };
  const say = (l, at = 0) => mienOf(npc, game, parseFx(l), at);
  assert.equal(say('The road goes north.'), 'calm');
  assert.equal(say('Thank you, friend.'), 'smile');
  assert.equal(say('My brother died last winter.'), 'sad');
  assert.equal(say('{sr:Get away from there!}'), 'rage');
  assert.equal(say('{t:It came out of the well.}'), 'fear');
  // (It changes along the line, sentence by sentence.)
  const l = 'Welcome in. My brother died last winter.';
  assert.equal(say(l, 3), 'smile');
  assert.equal(say(l, 25), 'sad');
  assert.equal(say(`${l} I keep his coat.`, 50), 'sad', 'and stays till something changes it');
  assert.equal(sentenceAt(l, 25), 'My brother died last winter.');
  assert.equal(cueOf('The mill is by the river.'), null);
  game.sim.opinion = () => -60;
  assert.equal(say('The road goes north.'), 'sour');
  assert.equal(say('Thank you.'), 'sour', 'no smile for someone they can\'t stand');
  npc.hp = 2;
  assert.equal(say('The road goes north.'), 'hurt');
  // (The mouth's shut when they've done, and at a breath.)
  assert.equal(mouthAt('Hello.', 6, 1), 0);
  const m = new Set();
  for (let t = 0; t < 2; t += 0.1) m.add(mouthAt('Hello there', 4, t));
  assert.equal(m.size, 3);
  let shut = 0;
  for (let t = 0; t < 60; t += 0.05) if (blinkAt(faceSeed(npc), t)) shut++;
  assert.ok(shut > 15 && shut < 90, `${shut} in a minute`);
});

test('the talk window: a portrait at the side, the words beside it', () => {
  const npc = { kind: 'npc', name: 'Ada Reed', rec: { name: { first: 'Ada', last: 'Reed' } }, look: B };
  const game = {};
  const w = new DialogueWindow({}, npc, game, ['Hello.']);
  assert.equal(game.talkingTo, npc);
  assert.ok(w.x >= 0 && w.x + w.w <= COLS);
  assert.equal(w.faceId, faceSeed(npc));
});

test('townsfolk wear them, each as suits them, and nobody\'s dice change', () => {
  const n = { skirt: 0, longskirt: 0, kilt: 0, none: 0 };
  const hair = new Set();
  const outfits = new Set();
  for (let i = 0; i < 500; i++) {
    const a = new RNG(i);
    const look = makeLook(a, 'vale', i % 9 ? 'adult' : 'child', 'laborer', null);
    n[look.bottom || 'none'] = (n[look.bottom || 'none'] || 0) + 1;
    hair.add(look.hairStyle);
    outfits.add(look.outfit);
    if (look.beard) assert.ok(!['skirt', 'longskirt'].includes(look.bottom) && !['dress', 'ballgown'].includes(look.outfit));
    if (look.small) assert.ok(!look.beard && !['tonsure', 'receding', 'bald'].includes(look.hairStyle));
    // (Dressed again, they're dressed the same.)
    assert.deepEqual(newerDress({ ...look, outfit: 'fisher', hat: 'cap' }, 'vale', 'adult', 'fisher'), newerDress({ ...look, outfit: 'fisher', hat: 'cap' }, 'vale', 'adult', 'fisher'));
  }
  assert.ok(n.skirt > 30 && n.longskirt > 30 && n.kilt > 3 && n.none > 150, JSON.stringify(n));
  assert.ok(hair.size > 22, `${hair.size} ways to wear it`);
  assert.ok(outfits.size > 8, [...outfits].join());
  for (const job of ['guard', 'priest', 'beggar']) for (let i = 0; i < 40; i++) assert.ok(!makeLook(new RNG(i), 'vale', 'adult', job, null).bottom, job);
});

test('heroes: made before, they\'re in trousers still; made now, as picked', () => {
  const old = normalizeHero({ name: 'Old', look: { skin: B.skin, hair: B.hair, hairStyle: 'bun', shirt: B.shirt, pants: B.pants, shoes: B.shoes } });
  assert.equal(old.look.bottom, null);
  assert.equal(old.look.outfit, 'plain');
  assert.ok(JAWS.includes(old.look.jaw) && NOSES.includes(old.look.nose));
  const again = normalizeHero(JSON.parse(JSON.stringify(old)));
  assert.deepEqual(again.look, old.look);
  const h = normalizeHero({ ...randomHero(4), look: { ...randomHero(4).look, bottom: 'longskirt', jaw: 'heart' } });
  assert.equal(h.look.bottom, 'longskirt');
  assert.equal(h.look.jaw, 'heart');
});

test('an older world\'s people get something new to wear, their hair as it was', () => {
  const s = STEPS.find((q) => q.to === '1.59.0');
  const npcs = Array.from({ length: 80 }, (_, i) => ({ age: 'adult', job: 'laborer', look: { ...B, shirt: `#4a7a${(16 + i).toString(16)}` } }));
  s.town({ npcs: [...npcs, { age: 'adult' }], settlement: { style: 'vale' } });
  assert.ok(npcs.some((r) => r.look.bottom === 'longskirt') && npcs.some((r) => !r.look.bottom));
  assert.ok(npcs.every((r) => r.look.hairStyle === 'short'));
});
