// The 3D town is a real town of the game's: Karspire, as world generation
// makes it from seed 12345. This asks the game for it (the middle of it) and
// writes down where everything stands: ../town.json.
//   node town3d/art/layout.mjs
import fs from 'node:fs';
import { makeGame } from '../../tests/helpers.mjs';
import { BLOCKS } from '../../src/world/blocks.js';

const SEED = 12345, W = 72, D = 44;
const g = makeGame(SEED, { learned: true, wg: 10 });
const s = g.world.ow.settlements.filter((q) => q.type === 'town' && !q.haven && !q.empire)[0];
const L = g.sim.layoutOf(s.id);
const x0 = Math.min(...L.buildings.map((b) => b.x0)) - 5 + 21, z0 = Math.min(...L.buildings.map((b) => b.z0)) - 5;
for (let a = Math.floor(x0 / 64); a <= Math.floor((x0 + W) / 64); a++) for (let b = Math.floor(z0 / 36); b <= Math.floor((z0 + D) / 36); b++) g.world.loadRegion(a, b);
const name = (x, y, z) => { const id = g.world.getBlock(x, y, z); return id ? BLOCKS[id].name : null; };
const GROUND = [[/water|ice|lily|reeds/, 'w'], [/path|gravel/, 'p'], [/stone|cobble|brick|marble|cracked/, 'c'], [/dirt|farmland|crop|carrot|sand/, 'd'], [/plank/, 'c']];
const inB = (x, z) => L.buildings.find((b) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1);
const rows = [], things = [];
for (let z = 0; z < D; z++) {
  let r = '';
  for (let x = 0; x < W; x++) {
    const X = x0 + x, Z = z0 + z, under = name(X, 5, Z) || 'water', on = name(X, 6, Z);
    r += (GROUND.find(([re]) => re.test(under)) || [0, 'g'])[1];
    if (on && !(/wall|bricks$|planks$|^marble$|^cut_stone$|cobblestone$/.test(on)) && !(inB(X, Z) && /log_|stone_blocks/.test(on))) things.push([on, x, z]);
  }
  rows.push(r);
}
const buildings = L.buildings.filter((b) => b.x0 >= x0 && b.x1 < x0 + W - 1 && b.z1 < z0 + D).map((b) => ({ type: b.type, name: b.name || null, x: b.x0 - x0, z: b.z0 - z0, w: b.x1 - b.x0 + 1, d: b.z1 - b.z0 + 1, door: [b.door.x - x0, b.door.z - z0, b.door.rot], high: b.roofBase }));
// (The temple's and the hall's doors stand in the middle of their fronts here:
// a rose window and a clock tower go over them.)
for (const b of buildings) if (/temple|townhall/.test(b.type)) b.door[0] = b.x + (b.w - 1) / 2;
const town = { name: s.name, seed: SEED, w: W, d: D, rows, buildings, things };
fs.writeFileSync(new URL('../town.json', import.meta.url), JSON.stringify(town).replace(/("rows"|"buildings"|"things"):/g, '\n$1:').replace(/\},\{/g, '},\n{'));
if (process.env.SAY) {
  const m = rows.map((r) => [...r]);
  for (const [n, x, z] of things) m[z][x] = n.startsWith('door') ? 'D' : /tall|flower|fern|mushroom/.test(n) ? m[z][x] : n[0].toUpperCase();
  for (const b of buildings) for (let z = b.z; z < b.z + b.d; z++) for (let x = b.x; x < b.x + b.w; x++) if (z === b.z || x === b.x || z === b.z + b.d - 1 || x === b.x + b.w - 1) if (m[z][x] !== 'D') m[z][x] = '#';
  console.log(m.map((r) => r.join('')).join('\n'));
  for (const b of buildings) console.log(JSON.stringify(b), things.filter(([, x, z]) => x >= b.x && z >= b.z && x < b.x + b.w && z < b.z + b.d).map(([n, x, z]) => `${n}@${x - b.x},${z - b.z}`).join(' '));
  const out = {}; for (const [n, x, z] of things) if (!buildings.some((b) => x >= b.x && z >= b.z && x < b.x + b.w && z < b.z + b.d)) (out[n] ||= []).push(`${x},${z}`);
  for (const k in out) console.log(k, out[k].length, out[k].slice(0, 14).join(' '));
}
process.exit(0);
