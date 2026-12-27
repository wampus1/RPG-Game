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

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '../town3d');
const town = JSON.parse(fs.readFileSync(path.join(DIR, 'town.json'), 'utf8')), height = makeHeight(town), plan = layout(town, height);

test('every model the 3D town puts down has been made', () => {
  const names = new Set([...plan.models.map((m) => m.name), ...FOLK.map((f) => f.model), 'mug', 'apple', 'bread', 'candle', 'old_hound', 'war_eagle']);
  const missing = [...names].filter((n) => !fs.existsSync(path.join(DIR, `models/${n}.glb`)));
  assert.deepStrictEqual(missing, []);
  for (const f of ['hands.png', 'held.png', 'vendor/three.module.js', 'vendor/three.core.js', 'vendor/artsystem-pixels.js', 'vendor/artsystem-ink.js']) assert.ok(fs.existsSync(path.join(DIR, f)), f);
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
