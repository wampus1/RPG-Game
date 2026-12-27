// Round 166: the 3D world gone over for what didn't fit: stairs that can be
// climbed, beds clear of the walls, roofs with no sky through them, and
// blocks that sit square on the ground.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeGame } from './helpers.mjs';
import { DIR, S, V, bedAt, kindOf, lie, slope, square, up } from '../town3d/world/grid.js';
import { C, meshChunk } from '../town3d/world/mesh.js';
import { Body } from '../town3d/world/body.js';
import { B } from '../src/world/blocks.js';
import { STEPS } from '../src/game/migrate.js';
import { GAME_VERSION, compareVersions } from '../src/version.js';

const atlas = { tu: 0.01, tv: 0.01, square: () => 0, uv: () => [0, 0], block: () => null };
const g = makeGame(12345, { wg: 10 }), w = g.world, at = (x, y, z) => w.getBlock(x, y, z);
// One or two of each kind of place, as laid out.
const places = [], seen = {};
for (const s of w.ow.settlements) { if ((seen[s.type] = (seen[s.type] ?? 0) + 1) > 2) continue; const l = g.sim.layoutOf(s.id); if (Number.isFinite(l.plaza?.cx)) places.push([s, l]); }

test('every stair in a house can be climbed', () => {
  const b = new Body(g); let n = 0;
  for (const [s, l] of places) for (const h of l.buildings.filter((q) => q.stair).slice(0, 10)) {
    const t = h.stair; g.loadAround(t.low.x, t.low.z, true); g.visibleEntities = []; Object.assign(g.player, { x: t.from.x, y: 6, z: t.from.z }); b.place(); const y0 = b.y, dx = Math.sign(t.top.x - t.low.x), dz = Math.sign(t.top.z - t.low.z);
    for (let k = 0; k < 160 && Math.hypot(b.x - t.top.x - 0.5, b.z - t.top.z - 0.5) > 0.3; k++) b.update(0.033, [dx * 2.4, dz * 2.4]);
    assert.ok((b.y - y0) / V > 2.4, `${s.name}: ${h.type} at ${t.low.x},${t.low.z}: got ${((b.y - y0) / V).toFixed(1)} up`); n++;
  }
  assert.ok(n > 10, `${n} stairs`);
});

test('no bed goes into a wall', () => {
  let n = 0;
  for (const [s, l] of places) for (const h of l.buildings.slice(0, 40)) { g.loadAround(h.x0, h.z0, true); for (let x = h.x0; x <= h.x1; x++) for (let z = h.z0; z <= h.z1; z++) for (let y = 6; y < 12; y++) {
    if (at(x, y, z) !== B.bed) continue; n++; const q = bedAt(at, x, y, z, w.getMeta(x, y, z) & 3), [dx, dz] = DIR[q.r]; if (q.long) { const o = kindOf(at(x + dx, y, z + dz)); assert.ok(!o.b.solid, `${s.name}: a bed at ${x},${y},${z} into ${o.name}`); }
  } }
  assert.ok(n > 20, `${n} beds`);
});

test('no sky through a roof, but where a house is open to it', () => {
  let n = 0; const bad = [];
  for (const [s, l] of places) { const over = new Set(), done = new Set(); for (const b of l.buildings.slice(0, 16)) {
    if (b.underConstruction) continue; g.loadAround(b.x0, b.z0, true);
    for (const [x, z] of [[b.x0, b.z0], [b.x1, b.z1], [b.x0, b.z1], [b.x1, b.z0]]) { const q = `${Math.floor(x / C)},${Math.floor(z / C)}`; if (done.has(q)) continue; done.add(q); const m = meshChunk(w, ...q.split(',').map(Number), atlas).bag;
      for (let v = 0; v < m.k; v += 4) { const c = [0, 1, 2, 3].map((e) => [m.p[(v + e) * 3], m.p[(v + e) * 3 + 1], m.p[(v + e) * 3 + 2]]), X = c.map((p) => p[0]), Z = c.map((p) => p[2]); if (Math.max(...c.map((p) => p[1])) < 2) continue; for (let i = Math.floor(Math.min(...X) / S + 0.3); i <= Math.floor(Math.max(...X) / S - 0.3); i++) for (let j = Math.floor(Math.min(...Z) / S + 0.3); j <= Math.floor(Math.max(...Z) / S - 0.3); j++) over.add(`${i},${j}`); } }
    for (let x = b.x0 + 1; x < b.x1; x++) for (let z = b.z0 + 1; z < b.z1; z++) { n++; if (!over.has(`${x},${z}`)) bad.push(`${s.type} ${b.type} ${x},${z}`); }
  } }
  assert.ok(n > 500); assert.deepEqual(bad, []);
});

test('a block set down is square, a hole is a hole, and a hill still slopes', () => {
  // (A field all of grass, five layers deep, with what's done to it.)
  const land = (f) => (x, y, z) => f(x, y, z) ?? (y < 5 ? B.dirt : y === 5 ? B.grass : 0);
  const block = land((x, y, z) => (x === 0 && z === 0 && y === 6 ? B.dirt : undefined));
  for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { assert.ok(square(block, i, 6, j)); assert.equal(slope(block, i, 6, j), null); assert.equal(slope(block, i, 7, j), null); }
  const hole = land((x, y, z) => (x === 0 && z === 0 && y === 5 ? 0 : undefined));
  assert.equal(lie(hole, 0, 5, 0, 0.5, 0.5), 0, 'its floor is a whole layer down');
  const post = land((x, y, z) => (y === 5 ? (x < 0 ? B.grass : 0) : y === 4 ? B.grass : x === -1 && z === 0 && y === 6 ? B.fence : undefined));
  assert.equal(slope(post, 0, 6, 0), null, 'level under a fence');
  const hill = land((x, y) => (y === 6 && x < 0 ? B.grass : undefined));
  assert.equal(slope(hill, 0, 6, 0), V / 2); assert.equal(slope(hill, 0, 7, 0), -V / 2);
  assert.equal(up(7) + slope(hill, 0, 7, 0), up(6) + slope(hill, 0, 6, 0), 'one height, whichever side it is asked from');
});

test('a world from before comes on', () => {
  assert.ok(compareVersions(GAME_VERSION, '1.66.0') >= 0);
  assert.ok(STEPS.some((s) => s.to === '1.66.0'));
});
