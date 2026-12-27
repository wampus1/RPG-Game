// The measure of the world, and what of a block a body meets: plain numbers,
// for the meshes, the player's feet and the tests alike.
import { BLOCKS, B } from '../../src/world/blocks.js';

export const S = 1.3; // metres to a tile
export const V = 1.2; // and to a layer
export const LOW = 6; // the layer whose floor is at height nought
export const up = (y) => (y - LOW) * V;

// ---- blocks by what they are (worked out once for each)
const SOIL = /^(grass|dirt|sand$|snow$|mud$|gravel|clay$|path$|peat|moss$|heath|frost_grass|shell_sand|ash$|scorched|mycelium|farmland)/;
const info = [];
export function kindOf(id) {
  let k = info[id]; if (k) return k; const b = BLOCKS[id]; if (!b) return kindOf(0); const n = b.name;
  k = { id, b, name: n, cube: b.render === 'cube', leaf: n.startsWith('leaves_'), log: n.startsWith('log_') && n !== 'log_wall', roof: n.startsWith('roof_') || n === 'thatch' || n === 'copper_roof' || n === 'sail_roof', soil: SOIL.test(n), glass: n === 'glass' || n === 'stained_glass', liquid: b.liquid };
  k.shaped = SHAPED.test(n); // stands for something of its own form
  k.full = k.cube && b.solid && !k.leaf && !k.shaped && !k.glass; // fills its cell: hides what's behind it
  info[id] = k; return k;
}
export const SHAPED = /^(counter|bookshelf|scroll_shelf|iron_bars|cell_door|cell_door_top|awning_\w+|sail|hay_bale|mill_hub|cactus|bamboo_stalk|ship_rail|palisade|glowcap_cap|mushroom_cap)$/;

// How high a thing that stands on the floor is, in layers (for a body it's
// a thing to walk round: nobody climbs on the furniture in Tessera).
const TALL = { bed: 0.5, table: 0.7, chest: 0.6, bench: 0.45, stool: 0.45, chair: 0.8, stall: 0.9, counter: 0.9, barrel: 0.75, crate: 0.75 }, WIDE = { stool: 0.28, chair: 0.3, chest: 0.36, barrel: 0.32, lantern: 0.18, sign: 0.14, scarecrow: 0.2, training_dummy: 0.22, gravestone: 0.3 };
export const heightOf = (name) => TALL[name] ?? 0.9;

// The boxes of what's solid in a cell, each [x0, z0, x1, z1, y0, y1] in
// tiles and layers from its corner; `f` hears of each. `stand` tells which
// can be stood on.
const put = [0, 0, 1, 1, 0, 1, true];
const say = (f, a, b, c, d, e, g, s) => { put[0] = a; put[1] = b; put[2] = c; put[3] = d; put[4] = e; put[5] = g; put[6] = s; f(put); };
export function boxes(world, x, y, z, f) {
  const id = world.getBlock(x, y, z); if (!id) return; const k = kindOf(id), b = k.b; if (!b.solid) return; if (k.full && open((i, e, j) => world.getBlock(i, e, j), x, y, z)) return;
  const m = world.getMeta(x, y, z), n = k.name;
  if (b.interact === 'door' || b.interact === 'gate' || b.render === 'door') {
    // (Shut, it's across its doorway; open, along its side: out of the way.)
    const under = n.endsWith('_top') ? world.getMeta(x, y - 1, z) : m; if (under & 4) return; const across = doorAcross(world, x, y, z, under & 3); if (across) say(f, 0, 0.4, 1, 0.6, 0, 1, false); else say(f, 0.4, 0, 0.6, 1, 0, 1, false); return;
  }
  if (b.render === 'stair') { const [dx, dz] = stairUp(m & 3); say(f, 0, 0, 1, 1, 0, 0.5, true); say(f, dx > 0 ? 0.5 : 0, dz > 0 ? 0.5 : 0, dx < 0 ? 0.5 : 1, dz < 0 ? 0.5 : 1, 0.5, 1, true); return; }
  if (b.render === 'fence' || b.render === 'wall') {
    const w = b.render === 'wall' ? 0.2 : 0.1, h = 0.95; say(f, 0.5 - w, 0.5 - w, 0.5 + w, 0.5 + w, 0, h, false);
    if (joins(world, id, x + 1, y, z)) say(f, 0.5, 0.5 - w, 1, 0.5 + w, 0, h, false); if (joins(world, id, x - 1, y, z)) say(f, 0, 0.5 - w, 0.5, 0.5 + w, 0, h, false); if (joins(world, id, x, y, z + 1)) say(f, 0.5 - w, 0.5, 0.5 + w, 1, 0, h, false); if (joins(world, id, x, y, z - 1)) say(f, 0.5 - w, 0, 0.5 + w, 0.5, 0, h, false); return;
  }
  if (k.cube && !k.shaped) { say(f, 0, 0, 1, 1, 0, 1, b.standable || !world.getBlock(x, y + 1, z)); return; }
  if (/bars|cell_door/.test(n)) { const a = kindOf(world.getBlock(x - 1, y, z)).b.solid || kindOf(world.getBlock(x + 1, y, z)).b.solid; if (a) say(f, 0, 0.4, 1, 0.6, 0, 1, false); else say(f, 0.4, 0, 0.6, 1, 0, 1, false); return; }
  if (n === 'bed') { const q = bedAt((i, e, j) => world.getBlock(i, e, j), x, y, z, m & 3), [dx, dz] = DIR[q.r], l = q.long ? 0.47 : 0; say(f, dx ? Math.min(0.02, dx * l) : 0.07, dz ? Math.min(0.02, dz * l) : 0.07, dx ? Math.max(0.98, 0.98 + dx * l) : 0.93, dz ? Math.max(0.98, 0.98 + dz * l) : 0.93, 0, 0.5, false); return; }
  if (n === 'counter') { say(f, 0.05, 0.05, 0.95, 0.95, 0, 0.9, false); return; }
  if (n === 'hay_bale') { say(f, 0, 0, 1, 1, 0, 1, true); return; }
  const w = WIDE[n] ?? 0.4; say(f, 0.5 - w, 0.5 - w, 0.5 + w, 0.5 + w, 0, b.tall ? 1.6 : heightOf(n), false);
}
// A stairwell. In the game the floor above's only open over the middle step,
// and you stoop under it on the first; here you can't, so it's open there too.
export function open(at, i, y, j) { return y > 2 && kindOf(at(i, y - 2, j)).b.render === 'stair' && !at(i, y - 1, j) && !kindOf(at(i, y, j)).roof && kindOf(at(i, y, j)).full && !kindOf(at(i, y + 1, j)).b.solid; }
// How a bed lies: its head to a wall, if there is one, and its foot (`r`, as
// things are turned) out over half the next tile, where there's room for it.
// Where there isn't, it's a short one.
export function bedAt(at, i, y, j, meta) {
  let best = -1, r = meta, long = false; for (let d = 0; d < 4; d++) {
    const [a, b] = DIR[d], c = kindOf(at(i + a, y, j + b)), wall = kindOf(at(i - a, y, j - b)).full; let room = (!c.id || c.b.render === 'flat') && kindOf(at(i + a, y - 1, j + b)).full && !kindOf(at(i + a, y + 1, j + b)).full, by = 0;
    if (room) for (const [e, f] of DIR) { if (e === -a && f === -b) continue; const o = kindOf(at(i + a + e, y, j + b + f)); if (o.b.render === 'door' || o.b.render === 'stair') room = false; else if (o.name === 'bed' && (e !== a || f !== b)) by = 1; }
    const q = (room ? 8 : 0) + (wall ? 4 : 0) + (d === meta ? 2 : 0) - by * 3; if (q > best) { best = q; r = d; long = room; }
  }
  return { r, long };
}
export const DIR = [[0, 1], [-1, 0], [0, -1], [1, 0]]; // as the game turns things: south, west, north, east
export const stairUp = (r) => DIR[r];
export const joins = (world, id, x, y, z) => { const o = world.getBlock(x, y, z); if (!o) return false; const k = kindOf(o); return o === id || k.b.render === kindOf(id).b.render || k.full || k.b.interact === 'gate' || k.b.interact === 'door'; };
// Whether a door hangs across x (its way goes north and south).
export const doorAcross = (world, x, y, z, rot) => { const s = (a, b) => { const k = kindOf(world.getBlock(x + a, y, z + b)); return (k.full || k.glass || k.b.render === 'door') ? 1 : 0; }, ew = s(1, 0) + s(-1, 0), ns = s(0, 1) + s(0, -1); return ew === ns ? !(rot & 1) : ew > ns; };
export { BLOCKS, B };

// ---- the lie of the land. Where what's grown (not built) goes up or down by
// one, it slopes: how far, in metres, the corner of four tiles is above the
// level it's named by. `at(i, y, j)`: the block there. Null where it breaks
// off, or meets a wall.
export const natural = (k) => k.soil || k.name === 'stone' || k.name === 'sandstone' || k.name.endsWith('_ore') || k.name === 'red_rock' || k.name === 'basalt';
export function slope(at, i, y, j) {
  let sum = 0, lo = 99, hi = -99; for (let b = -1; b <= 0; b++) for (let a = -1; a <= 0; a++) { const h = kindOf(at(i + a, y, j + b)), l = kindOf(at(i + a, y - 1, j + b)); let t; if (h.full) { if (!natural(h) || kindOf(at(i + a, y + 1, j + b)).full) return null; t = 1; } else if (l.full) { if (!natural(l)) return null; t = 0; } else { const u = kindOf(at(i + a, y - 2, j + b)); if (l.liquid || !u.full || !natural(u) || (l.b.solid && !l.leaf && !l.log)) return null; t = -1; } sum += t; if (t < lo) lo = t; if (t > hi) hi = t; }
  return hi - lo > 1 ? null : hi === lo ? hi * V : square(at, i, y, j) ? null : (sum / 4) * V;
}
// Where somebody's been at work the ground's square, not sloped: about a
// block set down by itself or in a wall, or dug out by itself (what's grown
// is never only one tile wide), and under whatever's been stood there.
const set = (k) => k.b.solid && !k.full && !k.leaf && !k.log && k.b.render !== 'plant';
const lump = (at, x, y, z, f) => { const g = (a, b) => kindOf(at(x + a, y, z + b)).full === f, w = g(-1, 0), e = g(1, 0), n = g(0, -1), s = g(0, 1); return (w && n && g(-1, -1)) || (n && e && g(1, -1)) || (e && s && g(1, 1)) || (s && w && g(-1, 1)); };
export function square(at, i, y, j) {
  for (let e = y - 1; e <= y; e++) { let n = 0; for (let q = 0; q < 4; q++) { const k = kindOf(at(i - (q & 1), e, j - (q >> 1))); if (k.full) n++; else if (set(k)) return true; } if (n > 0 && n < 4) for (let q = 0; q < 4; q++) { const x = i - (q & 1), z = j - (q >> 1); if (!lump(at, x, e, z, kindOf(at(x, e, z)).full)) return true; } }
  for (let q = 0; q < 4; q++) if (set(kindOf(at(i - (q & 1), y + 1, j - (q >> 1)))) && kindOf(at(i - (q & 1), y, j - (q >> 1))).full) return true;
  return false;
}
// How far the ground of a tile's off its level, at a place on it (0 to 1).
export function lie(at, i, y, j, fx, fz) { const k = kindOf(at(i, y - 1, j)); if (!k.full || !natural(k) || kindOf(at(i, y, j)).full) return 0; const a = slope(at, i, y, j) ?? 0, b = slope(at, i + 1, y, j) ?? 0, c = slope(at, i, y, j + 1) ?? 0, d = slope(at, i + 1, y, j + 1) ?? 0; return (a * (1 - fx) + b * fx) * (1 - fz) + (c * (1 - fx) + d * fx) * fz; }
