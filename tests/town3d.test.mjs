// The 3D town (town3d/): that what the page asks for is there, and that the
// place can be walked: its doors reached, its people able to go their rounds.
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { S, layout, makeHeight } from '../town3d/src/place.js';
import { makeWays } from '../town3d/src/walk.js';
import { FOLK } from '../town3d/src/people.js';
import { Solids } from '../town3d/vendor/artsystem-solid.js';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '../town3d');
const town = JSON.parse(fs.readFileSync(path.join(DIR, 'town.json'), 'utf8')), height = makeHeight(town), plan = layout(town, height);

test('every model the 3D town puts down has been made', () => {
  const names = new Set([...plan.models.map((m) => m.name), ...FOLK.map((f) => f.model), 'mug', 'apple', 'bread', 'candle', 'old_hound', 'war_eagle']);
  const missing = [...names].filter((n) => !fs.existsSync(path.join(DIR, `models/${n}.glb`)));
  assert.deepStrictEqual(missing, []);
  for (const f of ['hands.png', 'held.png', 'vendor/three.module.js', 'vendor/three.core.js', 'vendor/artsystem-pixels.js', 'vendor/artsystem-ink.js', 'vendor/artsystem-solid.js', 'vendor/artsystem-fire.js']) assert.ok(fs.existsSync(path.join(DIR, f)), f);
});

test('every house of the 3D town has a door that can be walked up to', () => {
  const doors = plan.uses.filter((u) => u.kind === 'door'), ways = makeWays(town, plan.solids, height);
  assert.strictEqual(doors.length, town.buildings.length);
  for (const d of doors) {
    const x = d.x + d.nx * S, z = d.z + d.nz * S, way = ways.path(33.5 * S, 12 * S, x, z);
    assert.ok(way, `${d.name}: no way there`);
    const [a, b] = way.at(-1);
    assert.ok(Math.hypot(a - x, b - z) < 1.3, `${d.name}: the way stops ${Math.hypot(a - x, b - z).toFixed(1)} m short`);
  }
});

test('those of the 3D town who go about can get to everywhere they go', () => {
  const ways = makeWays(town, plan.solids, height);
  for (const f of FOLK.filter((q) => q.round)) f.round.forEach(([x, z], i) => { const [a, b] = f.round[(i + 1) % f.round.length]; assert.ok(ways.path(x * S, z * S, a * S, b * S), `${f.name}: ${x},${z} to ${a},${b}`); });
});

// The JSON at the head of a .glb: what's solid of it, and what burns.
const glb = (name) => { const b = fs.readFileSync(path.join(DIR, `models/${name}.glb`)); return JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))); };
const solidOf = (name) => glb(name).scenes[0].extras?.solid;
const put = (m) => { const c = Math.cos(m.rot || 0) * m.k, s = Math.sin(m.rot || 0) * m.k; return [c, 0, -s, 0, 0, m.k, 0, 0, s, 0, c, 0, m.x, m.y, m.z, 1]; };

test('what stands in the 3D town is solid, from its own model', () => {
  const soft = /^(grass|flower|fern|reeds|wheat|mushroom|ivy|lily|rug|berries|bush)/, none = [...new Set(plan.models.map((m) => m.name))].filter((n) => !soft.test(n) && !solidOf(n));
  assert.deepStrictEqual(none, []);
  for (const f of [...FOLK.map((q) => q.model), 'old_hound']) assert.ok(solidOf(f)?.body, f);
});

test('every doorway of the 3D town lets one through', () => {
  const world = new Solids(), me = { r: 0.27, tall: 1.65, step: 0.32 };
  for (const m of plan.models) { const solid = solidOf(m.name); if (solid && !m.moves) world.add({ name: m.name, userData: { solid }, matrixWorld: { elements: put(m) } }, { at: put({ ...m, rot: m.along ? (m.along[0] ? 0 : Math.PI / 2) : m.rot }) }); }
  for (const d of plan.uses.filter((u) => u.kind === 'door')) {
    let p = { x: d.x + d.nx * 1.2, y: height.at(d.x + d.nx * 1.2, d.z + d.nz * 1.2), z: d.z + d.nz * 1.2 };
    for (let i = 0; i < 200; i++) { p = world.move(p, { x: -d.nx * 0.02, z: -d.nz * 0.02 }, me); p.y = world.ground(p.x, p.z, p.y, { r: 0.19, step: 0.32, floor: height.at(p.x, p.z) }); }
    const inside = (d.x - p.x) * d.nx + (d.z - p.z) * d.nz;
    assert.ok(inside > 0.7, `${d.name}: got ${inside.toFixed(2)} m in`);
  }
});

test('hearths, torches and candles of the 3D town burn', () => {
  for (const n of ['hearth', 'sconce', 'candle', 'table', 'altar']) assert.ok(glb(n).nodes.some((q) => q.extras?.fx?.kind === 'fire'), n);
});
