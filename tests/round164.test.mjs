// Round 164: Tessera in three dimensions (town3d/world/): that everything it
// would put down has a model, that a place comes out whole as it's made into
// shapes, floors under the ground with a roof on; and that nobody comes to
// stand between two tiles.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { makeGame } from './helpers.mjs';
import { meshChunk } from '../town3d/world/mesh.js';
import { BEASTS } from '../town3d/world/beasts.js';
import { C } from '../town3d/world/mesh.js';
import { SPECIES } from '../src/entities/creature.js';
import { STEPS } from '../src/game/migrate.js';
import { GAME_VERSION, compareVersions } from '../src/version.js';

const made = (n) => fs.existsSync(new URL(`../town3d/models/${n}.glb`, import.meta.url));
// A sheet with nothing on it: only what's asked of it matters here.
const atlas = { tu: 0.01, tv: 0.01, square: () => 0, uv: () => [0, 0], block: () => ({ s: { x: 0, y: 0, w: 0.1, h: 0.1 }, w: 1, h: 1, dot: () => [0, 0, 0, 255] }), sprite: () => ({ x: 0, y: 0, w: 0.1, h: 0.1 }) };

test('a city made into shapes: ground, houses, and only models there are', () => {
  const g = makeGame(12345, { wg: 10 }), s = g.world.ow.settlements[0], l = g.sim.layoutOf(0);
  g.teleportPlayer(Math.floor(l.plaza.cx), 6, Math.floor(l.plaza.cz));
  g.loadAround(g.player.x, g.player.z, true);
  const names = new Set(), cx = Math.floor(l.plaza.cx / C), cz = Math.floor(l.plaza.cz / C);
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
    const got = meshChunk(g.world, cx + i, cz + j, atlas);
    assert.ok(Object.values(got.bag).some((a) => a?.length > 200), `${s.name} ${i},${j}: nothing there`);
    for (const t of [...got.things, ...got.live]) { if (t.m) names.add(t.m); assert.ok([t.x, t.y, t.z].every(Number.isFinite), `${t.m} is nowhere`); }
  }
  assert.ok(names.size > 12, [...names].join());
  assert.deepStrictEqual([...names].filter((n) => !made(n)), []);
});

test('every creature of the game has a body here', () => {
  const none = Object.keys(SPECIES).filter((k) => !BEASTS[k] && !SPECIES[k].look);
  assert.deepStrictEqual(none, []);
  const gone = new Set(Object.values(BEASTS).flatMap((b) => [b.model, ...(b.names ?? [])]).filter((n) => n && !made(n)));
  assert.deepStrictEqual([...gone], []);
});

test('children have clothes and faces of their own', () => {
  const src = fs.readFileSync(new URL('../town3d/world/folks.js', import.meta.url), 'utf8');
  for (const n of ['f_kid', 'f_kidfrock', 'h_kid', 'h_kidcap', 'h_kidlong', 'h_kidbraids']) assert.ok(src.includes(`'${n}'`) && made(n), n);
});

test('what a master is about to do can be seen coming', () => {
  const src = fs.readFileSync(new URL('../town3d/world/perils.js', import.meta.url), 'utf8');
  for (const k of ['hazards', 'zones', 'lasers', 'orbs', 'lightBeams', 'kavSpikes', 'bouncers', 'rifts', 'windup', 'sentinels']) assert.ok(src.includes(k), `${k} are never drawn`);
});

test('nobody is put down between two tiles', () => {
  const g = makeGame(12345, { wg: 10 }), p = g.player;
  for (const y of [p.y, null]) { const s = g.findFreeSpot(p.x + 0.5, p.z + 0.5, y); assert.ok([s.x, s.y, s.z].every(Number.isInteger), JSON.stringify(s)); }
});

test('nor is any place in a town to stand, half on one tile and half on the next', () => {
  const g = makeGame(12345, { wg: 10 }), bad = [];
  let n = 0;
  for (const s of g.world.ow.settlements) {
    if (!s.empire && !s.capital && n > 12) continue;
    const l = g.sim.layoutOf(s.id);
    if (!l) continue;
    n++;
    for (const q of l.spots) if (q.x % 1 || q.z % 1) bad.push(`${s.name} ${q.x},${q.z} ${q.tags}`);
  }
  assert.ok(n > 5);
  assert.deepStrictEqual(bad, []);
});

test('the step to this version is there', () => {
  assert.ok(compareVersions(GAME_VERSION, '1.64.0') >= 0);
  assert.ok(STEPS.some((s) => s.to === '1.64.0'));
});
