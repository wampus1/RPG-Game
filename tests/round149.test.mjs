// Round 149: loose ends. A tavern gets its rooms to let once its village is
// a town; bits of street that ran nowhere are joined to the rest; everyone
// in a pirates' haven has somewhere to sleep; and nobody's place of work
// moves when a neighbour's house is enlarged.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { makeGame } from './helpers.mjs';
import { promote } from '../src/sim/growth.js';
import { stockOf } from '../src/sim/econ.js';
import { innsOf } from '../src/sim/inns.js';
import { B } from '../src/world/blocks.js';
import { GROUND } from '../src/config.js';
import { GAME_VERSION, compareVersions } from '../src/version.js';
import { STEPS } from '../src/game/migrate.js';

const reload = (game) => {
  const data = JSON.parse(JSON.stringify(game.serialize()));
  return new game.constructor({ seed: data.seed, renderer: game.renderer, audio: null, ui: game.ui, save: data });
};
const g = makeGame(777, { learned: true, wg: 10 });
const W = g.sim.works;
const live = (t) => g.world.ow.settlements.filter((s) => s.type === t && !s.haven && s.condition !== 'abandoned');

test('a village\'s tavern gets rooms to let once it\'s a town, and keeps its name, sign and door, after a reload too', () => {
  const s = live('village').find((q) => g.sim.layoutOf(q.id).buildings.some((b) => b.type === 'tavern'));
  const L = g.sim.layoutOf(s.id);
  Object.assign(stockOf(L), { wood: 300, stone: 300 });
  assert.equal(W.raiseRooms(L), null, 'not for a village');
  promote(g.sim, L, 'town', 5);
  const b = L.buildings.find((q) => q.type === 'tavern');
  const name = b.name;
  const signs = L.signs.filter((q) => q.building === b.id).length;
  const p = W.raiseRooms(L);
  assert.ok(p && /rooms to let/.test(p.label));
  assert.equal(W.raiseRooms(L), null, 'once');
  W.finishNow(L, p);
  const check = (G) => {
    const l = G.sim.layoutOf(s.id);
    const t = l.buildings[b.id];
    assert.ok(t.name === name && t.storeys === 2 && t.lodging.length >= 1);
    assert.equal(l.signs.filter((q) => q.building === t.id).length, signs);
    assert.ok(innsOf(l).includes(t), 'a room to let');
    for (const q of t.lodging) {
      const r = G.world.loadRegion(Math.floor(q.x / 64), Math.floor(q.z / 36));
      G.sim.applyPending(r);
      assert.equal(G.world.getBlock(q.x, q.y, q.z), B.bed);
    }
    assert.equal(G.sim.works.damageOf(l, t).length, 0);
  };
  check(g);
  assert.equal(W.raiseRooms(L), null, 'and never again');
  check(reload(g));
});

test('bits of street that ran nowhere are joined to the rest, over open ground, and stay so', () => {
  let n = 0;
  const seen = [];
  for (const s of g.world.ow.settlements.filter((q) => !q.haven && q.condition !== 'abandoned')) {
    const L = g.sim.layoutOf(s.id);
    const was = L.strays();
    if (!was.length) continue;
    for (const [x, z] of was.flat()) assert.ok(!L.buildings.some((b) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1));
    W.projects = W.projects.filter((p) => p.sid !== s.id);
    const p = g.sim.roads.joinUp(L);
    assert.ok(p, s.name);
    W.finishNow(L, p);
    assert.equal(L.strays().length, 0, s.name);
    assert.equal(g.sim.roads.joinUp(L), null, 'seen to once');
    seen.push(s.id);
    n += was.length;
  }
  assert.ok(n >= 5, `${n} joined`);
  const g2 = reload(g);
  for (const id of seen) assert.equal(g2.sim.layoutOf(id).strays().length, 0);
});

test('everyone in a haven has a bed or a hammock of their own', () => {
  let slung = 0;
  for (const s of g.world.ow.settlements.filter((q) => q.haven)) {
    const L = g.sim.layoutOf(s.id);
    for (let z = s.cz; z < s.cz + (s.cd || 1); z++) for (let x = s.cx; x < s.cx + (s.cw || 1); x++) g.world.loadRegion(x, z);
    slung += g.sim.havens.bunks(L);
    assert.equal(g.sim.havens.bunks(L), 0, 'slung once');
    for (const b of L.buildings.filter((q) => q.residential)) {
      const crew = L.npcs.filter((r) => r.home === b.id);
      assert.ok(b.beds.length >= crew.length, `${s.name}: ${crew.length} to ${b.beds.length}`);
      assert.equal(new Set(crew.map((r) => r.bed)).size, crew.length);
      for (const q of b.beds.filter((o) => o.hammock)) assert.equal(g.world.getBlock(q.x, GROUND, q.z), B.hammock);
    }
  }
  assert.ok(slung > 0);
});

test('nobody\'s place of work moves when a neighbour\'s house is enlarged', () => {
  const s = live('town').find((q) => {
    const l = g.sim.layoutOf(q.id);
    return l.buildings.some((b) => l.expansionBounds(b)) && l.npcs.some((r) => r.work && r.work.kind === 'spot');
  });
  const L = g.sim.layoutOf(s.id);
  const b = L.buildings.find((q) => L.expansionBounds(q));
  const nb = L.expansionBounds(b);
  const at = () => L.npcs.filter((r) => r.work && r.work.kind === 'spot').map((r) => L.spots[r.work.spot]);
  const was = at();
  W.finishNow(L, W.startExpansion(L, b, nb, null));
  at().forEach((q, i) => assert.ok(q === was[i] || q.gone, 'where it was'));
});

test('version 1.49.0, its migration, and the README', () => {
  assert.ok(compareVersions('1.49.0', GAME_VERSION) <= 0);
  const log = [];
  STEPS.find((q) => q.to === '1.49.0').game({}, log);
  assert.ok(/hammock/.test(log[0]));
  const readme = fs.readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  assert.ok(readme.indexOf('## Round 149') > 0 && readme.indexOf('## Round 149') < readme.indexOf('## Command console'));
});
