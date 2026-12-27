// A piece of the world, sixteen tiles by sixteen, turned into what's drawn:
// the blocks' outsides, water, and a list of what stands in it (trees,
// furniture, flowers) for the sculpts. The ground bends a little at its
// edges, so that a field's a field and only what's been built is square;
// roofs, flat in the game, get their pitch here.
import { WORLD_Y } from '../../src/config.js';
import { B, DIR, S, V, doorAcross, joins, kindOf, lie, natural, open as stairwell, slope, square, stairUp, up } from './grid.js';
import { FITS, scatter } from './fits.js';

export const C = 16, M = 7, N = C + 2 * M; // tiles to a chunk; how far round it we look
const ids = new Uint16Array(N * N * WORLD_Y);
const at = (i, y, j) => (y < 0 || y >= WORLD_Y ? 0 : ids[((j + M) * N + i + M) * WORLD_Y + y]);
const hash = (x, y, s = 0) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export { hash };

export class Bag { // corners and what's known of each
  constructor() { this.p = []; this.uv = []; this.n = []; this.t = []; this.m = []; this.e = []; this.ix = []; this.k = 0; }
  quad(P, U, n, t, w, m, e, flip) { const k = this.k; for (let i = 0; i < 4; i++) { this.p.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); this.uv.push(U[i * 2], U[i * 2 + 1]); this.n.push(n[0] * 127, n[1] * 127, n[2] * 127, 0); this.t.push(t[0] * 127, t[1] * 127, t[2] * 127, w * 127); this.m.push(m[i], m[i + 4] ?? 255, 0, 0); this.e.push(e[0], e[1], e[2], e[3]); } if (flip) this.ix.push(k + 1, k + 2, k + 3, k + 1, k + 3, k); else this.ix.push(k, k + 1, k + 2, k, k + 2, k + 3); this.k += 4; }
}
// Which stuff lies over which where they meet.
const OVER = { snow: 9, grass_lush: 7, grass: 6, grass_jungle: 6, grass_taiga: 6, grass_dry: 5, grass_gold: 6, frost_grass: 7, heath: 6, moss: 6, grass_void: 6, sand: 4, shell_sand: 4, dirt: 3, mud: 3, peat: 3, gravel: 3, ash: 3, path: 2, clay: 2, stone: 1, cobblestone: 1, flagstone: 1 }, NONE = [0, 0, 0, 0], FULL = [255, 255, 255, 255, 255, 255, 255, 255];
const bushy = (k) => k.leaf;
const under = [0, 0, 0]; // where a corner of the ground's been bent to

// The face of each side: which way it looks, how the picture's right hand
// goes along it, and its corners (right and down) from the block's own.
const SIDES = [
  { d: [0, 1], n: [0, 0, 1], t: [1, 0, 0], c: [[0, 1, 1], [0, 0, 1], [1, 0, 1], [1, 1, 1]], u: (x) => x },
  { d: [-1, 0], n: [-1, 0, 0], t: [0, 0, 1], c: [[0, 1, 0], [0, 0, 0], [0, 0, 1], [0, 1, 1]], u: (x, z) => z },
  { d: [0, -1], n: [0, 0, -1], t: [-1, 0, 0], c: [[1, 1, 0], [1, 0, 0], [0, 0, 0], [0, 1, 0]], u: (x) => -x - 1 },
  { d: [1, 0], n: [1, 0, 0], t: [0, 0, -1], c: [[1, 1, 1], [1, 0, 1], [1, 0, 0], [1, 1, 0]], u: (x, z) => -z - 1 },
];
const P = new Array(12), U = new Array(8), A = new Array(8);

export function meshChunk(world, cx, cz, atlas, cave = null, marks = null) {
  const X0 = cx * C, Z0 = cz * C, bag = new Bag(), wet = { p: [], s: [], ix: [], k: 0 }, things = [], lights = [], live = [];
  for (let j = -M; j < C + M; j++) for (let i = -M; i < C + M; i++) { const r = world.regionAt(X0 + i, Z0 + j), o = ((j + M) * N + i + M) * WORLD_Y; if (!r) { ids.fill(B.bedrock, o, o + WORLD_Y); continue; } const q = ((Z0 + j - r.z0) * 64 + X0 + i - r.x0) * WORLD_Y; for (let y = 0; y < WORLD_Y; y++) ids[o + y] = r.blocks[q + y]; }
  for (let j = 1 - M; j < C + M - 1; j++) for (let i = 1 - M; i < C + M - 1; i++) for (let y = 8; y < WORLD_Y - 1; y++) if (stairwell(at, i, y, j)) ids[((j + M) * N + i + M) * WORLD_Y + y] = 0;
  const full = (i, y, j) => y < 0 || kindOf(at(i, y, j)).full, known = (i, j) => at(i, 0, j) !== B.bedrock || at(i, 6, j) !== B.bedrock;

  // ---- the trees that stand here: a trunk on the ground with leaves about
  // its head. All of it's one sculpt, that comes down when it's cut.
  const tree = new Map(), leafy = (i, y, j) => kindOf(at(i, y, j)).leaf;
  for (let j = -4; j < C + 4; j++) for (let i = -4; i < C + 4; i++) for (let y = 3; y < WORLD_Y - 2; y++) {
    const k = kindOf(at(i, y, j)); if (!k.log || !kindOf(at(i, y - 1, j)).soil) continue; let h = 1; while (at(i, y + h, j) === k.id) h++;
    const round = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]; let n = 0; for (let e = -1; e <= 2; e++) for (const [a, b] of round) if (leafy(i + a, y + h - 1 + e, j + b)) n++;
    const lone = [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => !full(i + a, y, j + b)); if (!lone || (n < 2 && h < 2)) continue;
    let leaf = null, high = y + h; const R = k.name === 'log_palm' || k.name === 'log_jungle' ? 3 : k.name === 'log_acacia' ? 3 : 2;
    for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) for (let e = y; e < Math.min(WORLD_Y, y + h + 3); e++) { const q = kindOf(at(i + a, e, j + b)); if (q.leaf) { tree.set((e * 64 + j + b + 16) * 64 + i + a + 16, 1); if (!leaf || q.name === 'leaves_snowy') leaf = q.name; high = Math.max(high, e + 1); } else if (q.id === k.id) tree.set((e * 64 + j + b + 16) * 64 + i + a + 16, 1); }
    if (i >= 0 && j >= 0 && i < C && j < C) things.push({ tree: k.name.slice(4), leaf, x: X0 + i, y, z: Z0 + j, high: high - y, trunk: h, dy: lie(at, i, y, j, 0.5, 0.5) });
    y += h;
  }
  const inTree = (i, y, j) => tree.size > 0 && tree.has((y * 64 + j + 16) * 64 + i + 16);

  // ---- the ground's corners, bent: down where it breaks off, up a little
  // where more of it begins, and a hand's breadth this way and that.
  const bend = (i, y, j) => { // (i, j: a corner of tiles; y: the layer whose floor it's on)
    under[0] = under[1] = under[2] = 0; const g = slope(at, i, y, j); if (g !== null) { const X = X0 + i, Z = Z0 + j; under[0] = (hash(X, Z, 3) - 0.5) * 0.12; under[2] = (hash(X, Z, 43) - 0.5) * 0.12; under[1] = g; return; } if (square(at, i, y, j)) return; let below = 0, above = 0, dx = 0, dz = 0;
    for (let b = -1; b <= 0; b++) for (let a = -1; a <= 0; a++) { const l = kindOf(at(i + a, y - 1, j + b)), h = kindOf(at(i + a, y, j + b)); if (l.full && !natural(l)) return; if (h.full && !natural(h)) return; if (!l.full && !l.liquid) { const u = kindOf(at(i + a, y - 2, j + b)); if (u.full && !natural(u)) return; } if (!l.full && !l.liquid && l.b.solid) return; if (l.full) { below++; dx += a + 0.5; dz += b + 0.5; } if (h.full) above++; }
    const X = X0 + i, Z = Z0 + j; under[0] = (hash(X, Z, y) - 0.5) * 0.16; under[2] = (hash(X, Z, y + 40) - 0.5) * 0.16; 
    if (below > 0 && below < 4 && !above) { under[1] -= 0.24; under[0] += dx * 0.16; under[2] += dz * 0.16; } else if (above > 0 && above < 4) under[1] += 0.1;
  };
  const dim = (i, y, j) => { let n = 0; for (let e = y; e < WORLD_Y; e++) if (full(i, e, j) || kindOf(at(i, e, j)).roof) { n = 1; break; } return n; }; // under something
  const sky = (i, y, j) => { let c = 0; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) if (!full(i + a, y, j + b) && !dim(i + a, y, j + b)) c++; return 128 + c * 14; };

  // ---- the pitch of a roof. In the game it's laid in steps, a row further
  // in with each layer; here each row's the slope from its own height up to
  // the next one's, the top one's the ridge, and one that's all on one layer
  // is given hips. `lev`: which layer the roof's on over each tile.
  const PITCH = V / S, lev = new Int8Array(N * N).fill(-1), at2 = (i, j) => (i < -M || j < -M || i >= C + M || j >= C + M ? -1 : lev[(j + M) * N + i + M]), FOUR = [[1, 0], [-1, 0], [0, 1], [0, -1]]; let roofed = false;
  for (let j = -M; j < C + M; j++) for (let i = -M; i < C + M; i++) for (let y = WORLD_Y - 1; y > 6; y--) if (kindOf(at(i, y, j)).roof) { lev[(j + M) * N + i + M] = y; roofed = true; break; }
  const gaps = new Map(), raw = at2, isRoof = (i, y, j) => kindOf(at(i, y, j)).roof, holes = []; for (let pass = 0; pass < 2 && roofed; pass++) { holes.length = 0; for (let j = 1 - M; j < C + M - 1; j++) for (let i = 1 - M; i < C + M - 1; i++) { const n = (j + M) * N + i + M; let best = 0; for (const [a, b] of [[1, 0], [0, 1]]) for (const [e, f] of [[1, 1], [1, 2], [2, 1], [2, 2], [1, 3], [3, 1]]) { const p = raw(i + a * e, j + b * e), q = raw(i - a * f, j - b * f); if (p > 6 && p === q && (e + f === 2 || Math.abs(raw(i + b, j + a) - p) < 2 || Math.abs(raw(i - b, j - a) - p) < 2) && lev[n] !== p && lev[n] < p - 1) best = Math.max(best, p); } if (best) holes.push(n, best); }
  for (let k = 0; k < holes.length; k += 2) { const n = holes[k], y = holes[k + 1], i = (n % N) - M, j = ((n / N) | 0) - M, by = FOUR.map(([a, b]) => at2(i + a, j + b)).filter((l) => Math.abs(l - y) < 2); const near = (a, b) => { for (let r = 1; r < 4; r++) if (Math.abs(at2(i + a * r, j + b * r) - y) <= r) return r; return 9; }; if (by.length > 2 || (near(1, 0) + near(-1, 0) < 5 && Math.min(near(0, 1), near(0, -1)) < 4) || (near(0, 1) + near(0, -1) < 5 && Math.min(near(1, 0), near(-1, 0)) < 4)) for (const [a, b] of FOUR) { const o = kindOf(at(i + a, at2(i + a, j + b), j + b)), q = o.roof ? o : gaps.get((j + b + M) * N + i + a + M); if (q) { gaps.set(n, q); break; } } }
  for (let k = 0; k < holes.length; k += 2) lev[holes[k]] = holes[k + 1]; } // (a chimney comes through, or a shingle's gone)
  const comp = new Int16Array(N * N).fill(-1), comps = []; if (roofed) for (let n = 0; n < N * N; n++) { if (lev[n] < 0 || comp[n] >= 0) continue; const y = lev[n], c = { y, low: [], up: false, k: PITCH }, list = [n], id = comps.push(c) - 1; comp[n] = id; for (let q = 0; q < list.length; q++) { const i = (list[q] % N) - M, j = ((list[q] / N) | 0) - M; for (const [a, b] of FOUR) if (at2(i + a, j + b) === y) { const m = (j + b + M) * N + i + a + M; if (comp[m] < 0) { comp[m] = id; list.push(m); } } }
    const air = [], out = []; for (const m of list) { const i = (m % N) - M, j = ((m / N) | 0) - M; for (const [a, b] of FOUR) { const l = at2(i + a, j + b); if (l === y - 1) c.low.push([i + a, j + b]); else if (l === y + 1) c.up = true; else if (l !== y) { air.push([i + a, j + b]); if (at2(i - a, j - b) === y + 1) out.push([i + a, j + b]); } } } if (c.up) c.low.push(...out); if (!c.low.length) { c.low = air; c.k = 0.6; } }
  // (A flat roof with a parapet round it is as flat here: its battlements stand on it.)
  for (let id = 0; id < comps.length; id++) { const c = comps[id]; if (c.up || c.k !== 0.6) continue; const on = []; let rim = 0; for (let n = 0; n < N * N; n++) if (comp[n] === id) { on.push(n); const i = (n % N) - M, j = ((n / N) | 0) - M; if (full(i, c.y + 1, j) && FOUR.some(([a, b]) => at2(i + a, j + b) !== c.y)) rim++; } if (rim > 1 && on.length > 8) for (const n of on) { lev[n] = -1; comp[n] = -1; } }
  // How high it is at a point (tiles, to the half).
  const roofH = (c, x, z) => { let d = c.up ? 1 : 3.5; for (const [a, b] of c.low) { const p = Math.max(a - x, x - a - 1, b - z, z - b - 1, 0); if (p < d) d = p; } return up(c.y) + 0.06 + d * c.k * S; };
  const roofOf = (i, j) => comps[comp[(j + M) * N + i + M]];
  const slate = (sq, pts, dir, mark, PITCH = V / S) => { // a piece of roof: three or four corners [x, y, z] in tiles, its courses running across `dir`, the way down
    const [dx, dz] = dir, l = Math.hypot(1, PITCH), n = [(dx * PITCH) / l, 1 / l, (dz * PITCH) / l], t = [dz, 0, -dx], b = Math.floor(Math.min(...pts.map((p) => p[0] * t[0] + p[2] * t[2])) + 1e-4), c = Math.floor(Math.min(...pts.map((p) => p[0] * dx + p[2] * dz)) + 1e-4), [u0, v0] = atlas.uv(sq, b, c), P = [], U = [];
    for (let i = 0; i < 4; i++) { const p = pts[Math.min(i, pts.length - 1)]; P.push((X0 + p[0]) * S, p[1], (Z0 + p[2]) * S); U.push(u0 + (p[0] * t[0] + p[2] * t[2] - b) * atlas.tu, v0 + (p[0] * dx + p[2] * dz - c) * atlas.tv); }
    const ax = P[3] - P[0], ay = P[4] - P[1], az = P[5] - P[2], bx = P[6] - P[0], by = P[7] - P[1], bz = P[8] - P[2], ny = az * bx - ax * bz; void ay; void by; bag.quad(ny > 0 ? P : [P[0], P[1], P[2], P[9], P[10], P[11], P[6], P[7], P[8], P[3], P[4], P[5]], ny > 0 ? U : [U[0], U[1], U[6], U[7], U[4], U[5], U[2], U[3]], n, t, -1, mark, NONE); };

  // ---- a box of some stuff: corners in tiles (from the chunk's) and layers
  const box = (name, id, x0, y0, z0, x1, y1, z1, light = 255, skip = 0) => {
    const i = Math.floor((x0 + x1) / 2), j = Math.floor((z0 + z1) / 2), y = Math.floor((y0 + y1) / 2), side = atlas.square(name, 'side', id), top = atlas.square(name, 'top', id), m = [255, 255, 255, 255, light, light, light, light], c = [x0, x1, y0, y1, z0, z1];
    for (let f = 0; f < 4; f++) { if (skip & (1 << f)) continue; const q = SIDES[f], [u0, v0] = atlas.uv(side, q.u(X0 + i, Z0 + j), 15 - y); for (let v = 0; v < 4; v++) { const e = q.c[v], px = c[e[0]], py = c[2 + e[1]], pz = c[4 + e[2]], a = f === 0 ? px - i : f === 1 ? pz - j : f === 2 ? i + 1 - px : j + 1 - pz; P[v * 3] = (X0 + px) * S; P[v * 3 + 1] = up(py); P[v * 3 + 2] = (Z0 + pz) * S; U[v * 2] = u0 + Math.max(0, Math.min(1, a)) * atlas.tu; U[v * 2 + 1] = v0 + Math.max(0, Math.min(1, y + 1 - py)) * atlas.tv; } bag.quad(P, U, q.n, q.t, -1, m, NONE); }
    const [u0, v0] = atlas.uv(top, X0 + i, Z0 + j), flat = (yy, n, order, w) => { order.forEach(([a, b], v) => { P[v * 3] = (X0 + a) * S; P[v * 3 + 1] = up(yy); P[v * 3 + 2] = (Z0 + b) * S; U[v * 2] = u0 + Math.max(0, Math.min(1, a - i)) * atlas.tu; U[v * 2 + 1] = v0 + Math.max(0, Math.min(1, b - j)) * atlas.tv; }); bag.quad(P, U, n, [1, 0, 0], w, m, NONE); };
    if (!(skip & 16)) flat(y1, [0, 1, 0], [[x0, z0], [x0, z1], [x1, z1], [x1, z0]], -1); if (!(skip & 32)) flat(y0, [0, -1, 0], [[x0, z1], [x0, z0], [x1, z0], [x1, z1]], 1);
  };
  // A small picture on something flat: `x`, `z` in tiles and `y` in metres
  // its middle, `n` the way it looks.
  const stamp = (q, x, y, z, [nx, nz], size) => { const { s } = q, tx = nz, tz = -nx, a = size / 2, W = (o, e) => [(X0 + x) * S + tx * o, y + e, (Z0 + z) * S + tz * o]; bag.quad([...W(-a, a), ...W(-a, -a), ...W(a, -a), ...W(a, a)], [s.x, s.y, s.x, s.y + s.h, s.x + s.w, s.y + s.h, s.x + s.w, s.y], [nx, 0, nz], [tx, 0, tz], -1, FULL, NONE); };
  const laid = (q, x, y, z, turn, size) => { const { s } = q, c = Math.cos(turn) * size / 2, d = Math.sin(turn) * size / 2, W = (a, b) => [(X0 + x) * S + a * c + b * d, y, (Z0 + z) * S - a * d + b * c]; bag.quad([...W(-1, -1), ...W(-1, 1), ...W(1, 1), ...W(1, -1)], [s.x, s.y, s.x, s.y + s.h, s.x + s.w, s.y + s.h, s.x + s.w, s.y], [0, 1, 0], [c * 2 / size, 0, -d * 2 / size], -1, FULL, NONE); };
  // A picture of the game's own, stood up or laid down: two crossed sheets
  // for a plant, one with some thickness for anything else.
  const pic = (k, i, y, j, how, meta = 0) => {
    const q = atlas.block(k.id, meta, hash(X0 + i, Z0 + j, 5)); if (!q) return; const { s, w, h } = q, x = i + 0.5, z = j + 0.5, u0 = s.x, u1 = s.x + s.w, v0 = s.y, v1 = s.y + s.h, m = FULL, W = (a, e, b) => [(X0 + a) * S, e, (Z0 + b) * S];
    if (how === 'flat') { const l = up(y) + 0.03 + hash(X0 + i, Z0 + j) * 0.01; bag.quad([...W(i, l, j), ...W(i, l, j + 1), ...W(i + 1, l, j + 1), ...W(i + 1, l, j)], [u0, v0, u0, v1, u1, v1, u1, v0], [0, 1, 0], [1, 0, 0], -1, m, NONE); return; }
    const hw = w / 32, top = up(y) + (h / 16) * S * 0.82, bot = up(y) - 0.02; if (how === 'cross') { const a = hash(X0 + i, Z0 + j, 6) * 1.57, c = Math.cos(a) * hw, d = Math.sin(a) * hw; for (const [p, r] of [[c, d], [-d, c]]) for (const f of [1, -1]) bag.quad([...W(x - p * f, top, z - r * f), ...W(x - p * f, bot, z - r * f), ...W(x + p * f, bot, z + r * f), ...W(x + p * f, top, z + r * f)], [u0, v0, u0, v1, u1, v1, u1, v0], [-r * f / hw * 0.6, 0.6, p * f / hw * 0.6], [p * f / hw, 0, r * f / hw], -1, m, NONE); return; }
    const r = k.b.rotatable ? meta & 3 : 0, [nx, nz] = DIR[r], tx = nz, tz = -nx, th = 0.12; for (const f of [1, -1]) bag.quad([...W(x - tx * hw * f + nx * th * f, top, z - tz * hw * f + nz * th * f), ...W(x - tx * hw * f + nx * th * f, bot, z - tz * hw * f + nz * th * f), ...W(x + tx * hw * f + nx * th * f, bot, z + tz * hw * f + nz * th * f), ...W(x + tx * hw * f + nx * th * f, top, z + tz * hw * f + nz * th * f)], f > 0 ? [u0, v0, u0, v1, u1, v1, u1, v0] : [u1, v0, u1, v1, u0, v1, u0, v0], [nx * f, 0, nz * f], [tx * f, 0, tz * f], -1, m, NONE);
    const du = (u1 - u0) / w, dv = (v1 - v0) / h, e = (top - bot) / h, solid = (a, b) => a >= 0 && b >= 0 && a < w && b < h && q.dot(a, b)[3] > 100; // and its edges, dot by dot
    for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) { if (!solid(a, b)) continue; const o = (g, l) => [x + tx * ((a + g) / 16 - hw), top - (b + l) * e, z + tz * ((a + g) / 16 - hw)], uv = [u0 + (a + 0.5) * du, v0 + (b + 0.5) * dv], U4 = [...uv, ...uv, ...uv, ...uv], side = (A, C, n) => { const g = (p, f) => W(p[0] + nx * th * f, p[1], p[2] + nz * th * f); bag.quad([...g(A, 1), ...g(C, 1), ...g(C, -1), ...g(A, -1)], U4, n, [nx, 0, nz], -1, m, NONE); };
      if (!solid(a - 1, b)) side(o(0, 1), o(0, 0), [-tx, 0, -tz]); if (!solid(a + 1, b)) side(o(1, 0), o(1, 1), [tx, 0, tz]); if (!solid(a, b - 1)) side(o(0, 0), o(1, 0), [0, 1, 0]); if (!solid(a, b + 1)) side(o(1, 1), o(0, 1), [0, -1, 0]); }
  };
  const here = { pic, stamp, laid, marks, world, X0, Z0, atlas, bag, box, things, lights, live, at, full, kindOf, sky, hash, doorAcross, joins, DIR };

  const tiled = (i, y, j, k, id) => { // (one tile of a roof: its slope, its edges and its underside)
    const X = X0 + i, Z = Z0 + j;
      const sq = atlas.square(k.name, 'top', id), c = roofOf(i, j), G = [0, 1, 2].map((b) => [0, 1, 2].map((a) => roofH(c, i + a / 2, j + b / 2))), m = FULL, E = 1e-3, pt = (a, b) => [i + a / 2, G[b][a], j + b / 2];
      const lay = (list) => { let [p, q, r] = list, ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2], nx = uy * vz - uz * vy, nz = ux * vy - uy * vx, s = uz * vx - ux * vz > 0 ? 1 : -1; slate(sq, list, Math.abs(nx) > Math.abs(nz) + E ? [Math.sign(nx * s) || 1, 0] : [0, Math.sign(nz * s) || 1], m, c.k); };
      const plain = Math.abs(G[1][1] - (G[0][0] + G[2][2]) / 2) < E && Math.abs(G[1][1] - (G[0][2] + G[2][0]) / 2) < E && Math.abs(G[0][1] - (G[0][0] + G[0][2]) / 2) < E && Math.abs(G[1][0] - (G[0][0] + G[2][0]) / 2) < E;
      if (plain) lay([pt(0, 0), pt(0, 2), pt(2, 2), pt(2, 0)]); else for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) { const q = [pt(a, b), pt(a, b + 1), pt(a + 1, b + 1), pt(a + 1, b)], d1 = Math.abs(q[0][1] - q[2][1]), d2 = Math.abs(q[1][1] - q[3][1]); if (Math.abs(q[0][1] + q[2][1] - q[1][1] - q[3][1]) < E) lay(q); else if (d1 > d2) { lay([q[0], q[1], q[2]]); lay([q[0], q[2], q[3]]); } else { lay([q[0], q[1], q[3]]); lay([q[1], q[2], q[3]]); } }
      // Its edges: eaves run out past the wall and down, boarded beneath; the
      // slope of a gable end goes a little past it, with a board along it.
      const edge = atlas.square('planks_dark', 'side', B.planks_dark), [u0, v0] = atlas.uv(edge, 0, 0), W = (p, d = 0) => [(X0 + p[0]) * S, p[1] - d, (Z0 + p[2]) * S], wall = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => kindOf(at(i + a, a || b ? y : y - 1, j + b))).find((q) => q.full && !q.roof) ?? kindOf(B.planks);
      for (let f = 0; f < 4; f++) {
        const [a, b] = SIDES[f].d, l2 = at2(i + a, j + b); if (l2 >= 0 && Math.abs(l2 - y) <= 1) continue; const [tx, , tz] = SIDES[f].t, n = SIDES[f].n, t = SIDES[f].t, cxx = i + 0.5 + a * 0.5, czz = j + 0.5 + b * 0.5, P3 = [-1, 0, 1].map((e) => { const x = cxx + tx * 0.5 * e, z = czz + tz * 0.5 * e; return [x, roofH(c, x, z), z]; }), base = up(y) + 0.06, eave = P3.every((p) => p[1] < base + E), blocked = full(i + a, y, j + b);
        const ends = [-1, 1].map((e) => { const g = at2(i + tx * e, j + tz * e); return (g >= 0 && Math.abs(g - y) <= 1) || full(i + tx * e, y, j + tz * e) ? 0 : 1; });
        if (!eave) { const sw = atlas.square(wall.name, 'side', wall.id), [a0, b0] = atlas.uv(sw, SIDES[f].u(X, Z), 15 - y); for (const [p, q, r0] of [[P3[0], P3[1], 0], [P3[1], P3[2], 0.5]]) { const g = (w) => b0 + (1 - (w - up(y)) / V) * atlas.tv, bo = up(y) - 0.02; bag.quad([...W(p), (X0 + p[0]) * S, bo, (Z0 + p[2]) * S, (X0 + q[0]) * S, bo, (Z0 + q[2]) * S, ...W(q)], [a0 + r0 * atlas.tu, g(p[1]), a0 + r0 * atlas.tu, b0 + atlas.tv, a0 + (r0 + 0.5) * atlas.tu, b0 + atlas.tv, a0 + (r0 + 0.5) * atlas.tu, g(q[1])], n, t, -1, m, NONE); bag.quad([...W(q), (X0 + q[0]) * S, bo, (Z0 + q[2]) * S, (X0 + p[0]) * S, bo, (Z0 + p[2]) * S, ...W(p)], [a0, g(q[1]), a0, b0 + atlas.tv, a0 + atlas.tu * 0.5, b0 + atlas.tv, a0 + atlas.tu * 0.5, g(p[1])], [-n[0], 0, -n[2]], [-t[0], 0, -t[2]], -1, m, NONE); } }
        if (blocked) continue; const O = eave ? 0.36 : 0.2, drop = eave ? O * c.k * S : 0, o = (p, e) => [p[0] + a * O + (eave ? tx * e * 0.2 : 0), p[1] - drop, p[2] + b * O + (eave ? tz * e * 0.2 : 0)], runs = eave ? [[P3[0], P3[2], -ends[0], ends[1]]] : [[P3[0], P3[1], 0, 0], [P3[1], P3[2], 0, 0]];
        for (const [p, q, e0, e1] of runs) { const p0 = eave ? [p[0] + tx * e0 * 0.2, p[1], p[2] + tz * e0 * 0.2] : p, q0 = eave ? [q[0] + tx * e1 * 0.2, q[1], q[2] + tz * e1 * 0.2] : q, po = o(p, e0), qo = o(q, e1), T = 0.13;
          if (eave) slate(sq, [p0, q0, qo, po], [a, b], m, c.k); else { const up1 = q[1] > p[1] ? 1 : -1; slate(sq, [p0, q0, qo, po], Math.abs(q[1] - p[1]) < E ? [a, b] : [-tx * up1, -tz * up1], m, c.k); }
          bag.quad([...W(po), ...W(po, T), ...W(qo, T), ...W(qo)], [u0, v0, u0, v0 + atlas.tv * 0.2, u0 + atlas.tu * 0.6, v0 + atlas.tv * 0.2, u0 + atlas.tu * 0.6, v0], n, t, -1, m, NONE); bag.quad([...W(po, T), ...W(p0, T), ...W(q0, T), ...W(qo, T)], [u0, v0, u0, v0 + atlas.tv * 0.34, u0 + atlas.tu, v0 + atlas.tv * 0.34, u0 + atlas.tu, v0], [0, -1, 0], t, -1, [150, 150, 150, 150, 200, 200, 200, 200], NONE);
          if (eave) for (const [g, h2, e] of [[p0, po, e0], [q0, qo, e1]]) if (e) { const nn = [tx * e, 0, tz * e]; const Q1 = [...W(g), ...W(g, T), ...W(h2, T), ...W(h2)], Q2 = [...W(h2), ...W(h2, T), ...W(g, T), ...W(g)]; bag.quad(e < 0 ? Q1 : Q2, [u0, v0, u0, v0 + atlas.tv * 0.2, u0 + atlas.tu * 0.4, v0 + atlas.tv * 0.2, u0 + atlas.tu * 0.4, v0], nn, [a * -e, 0, b * -e], -1, m, NONE); } }
      }
      // The boards of its underside, as they're seen from a loft.
      { const g = (q) => q.map(([a, b]) => [i + a / 2, G[b][a] - 0.1, j + b / 2]), dn = (q) => { const pts = g(q); bag.quad([...W(pts[0]), ...W(pts[1]), ...W(pts[2]), ...W(pts[3])], q.flatMap(([a, b]) => [u0 + (a / 2) * atlas.tu, v0 + (b / 2) * atlas.tv]), [0, -1, 0], [1, 0, 0], 1, [220, 220, 220, 220, 150, 150, 150, 150], NONE); }; for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) dn([[a, b + 1], [a, b], [a + 1, b], [a + 1, b + 1]]); }
  };

  for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) { if (!known(i, j)) continue; for (let y = 0; y < WORLD_Y; y++) {
    const id = at(i, y, j), gap = gaps.size && at2(i, j) === y ? gaps.get((j + M) * N + i + M) : null, X = X0 + i, Z = Z0 + j;
    // (Where a chimney comes through, the roof goes up to it all round; where
    // a shingle's gone, somebody's nailed boards over it.)
    if (gap && !kindOf(id).roof) { const k = id ? gap : kindOf(B.planks_dark); tiled(i, y, j, k, k.id); }
    if (!id) continue; const k = kindOf(id);
    if (k.leaf && inTree(i, y, j)) continue; if (k.log && inTree(i, y, j)) continue;
    if (k.liquid) {
      if (kindOf(at(i, y + 1, j)).liquid) continue; const n = wet.k, deep = (a, b) => { let d = 0; for (const [p, q] of [[a - 1, b - 1], [a, b - 1], [a - 1, b], [a, b]]) { const o = kindOf(at(p, y, q)); if (o.liquid) d++; } return d / 4; };
      for (const [a, b] of [[0, 0], [0, 1], [1, 1], [1, 0]]) { wet.p.push((X + a) * S, up(y + 1) - 0.2, (Z + b) * S); wet.s.push(k.name === 'lava' ? 9 : deep(i + a, j + b)); } wet.ix.push(n, n + 1, n + 2, n, n + 2, n + 3); wet.k += 4; if (k.b.light) lights.push({ x: X + 0.5, y: y + 1, z: Z + 0.5, power: 3, reach: 7, color: 0xff7030, fire: true }); continue;
    }
    if ((k.roof || (k.full && !k.soil && y > 7 && (!at(i, y + 1, j) || (kindOf(at(i, y + 1, j)).log && !at(i, y + 2, j))))) && at2(i, j) === y) { tiled(i, y, j, k, id); continue; }
    if (k.roof) { box(k.name, id, i, y, j, i + 1, y + 1, j + 1, 200); continue; }
    const fit = !k.full && FITS(k); if (fit) {
      // (On a slope it stands as high as the ground does there.)
      const p0 = bag.p.length, t0 = things.length; fit(here, k, i, y, j, world.getMeta(X, y, Z)); const dy = lie(at, i, y, j, 0.5, 0.5); if (dy) { for (let q = p0 + 1; q < bag.p.length; q += 3) bag.p[q] += dy; for (let q = t0; q < things.length; q++) things[q].y += dy; } continue; }
    if (!k.cube) continue;
    // (A beam along the ridge, more than a block of it, is laid on the ridge.)
    if (y > 7 && k.log && roofed && at2(i, j) === y - 1) { const w = FOUR.findIndex(([a, b]) => kindOf(at(i + a, y, j + b)).log && at2(i + a, j + b) === y - 1); if (w >= 0) { const h = (roofH(roofOf(i, j), i + 0.5, j + 0.5) - 0.12) / V + 6, x = w < 2; box(k.name, id, i + (x ? 0 : 0.36), h, j + (x ? 0.36 : 0), i + (x ? 1 : 0.64), h + 0.26, j + (x ? 0.64 : 1)); continue; } }
    // (And the end of a beam, that comes out through a wall.)
    if (y > 7 && k.log && !at(i, y + 1, j) && !full(i, y - 1, j)) { const w = FOUR.filter(([a, b]) => full(i + a, y, j + b)); if (w.length === 1) { const [a, b] = w[0], q = (e, l) => [Math.min(e + l * 0.02, e + l * 0.52), Math.max(e + l * 0.02, e + l * 0.52)], [x0, x1] = a ? q(i + (a > 0 ? 1.02 : -0.02), -a) : [i + 0.36, i + 0.64], [z0, z1] = b ? q(j + (b > 0 ? 1.02 : -0.02), -b) : [j + 0.36, j + 0.64]; box(k.name, id, x0, y + 0.4, z0, x1, y + 0.7, z1); continue; } }
    // What stands up out of a roof: a chimney, drawn in from the block it's
    // of, with its lip and flue; or the carved end of a ridge.
    if (y > 7 && !k.soil && !bushy(k) && roofed && !FOUR.some(([a, b]) => full(i + a, y, j + b)) && (at2(i, j) >= 6 || FOUR.some(([a, b]) => at2(i + a, j + b) >= 6))) {
      const l = at2(i, j), top = !kindOf(at(i, y + 1, j)).cube, wood = k.log || /planks|log/.test(k.name), hung = l === y - 1;
      if ((hung || wood) && top) { if (!hung && !full(i, y - 1, j) && !full(i, y - 2, j)) continue;  const h = hung ? (roofH(roofOf(i, j), i + 0.5, j + 0.5) - 0.1) / V + 6 : full(i, y - 1, j) ? y : y - 1; if (wood) { box(k.name, id, i + 0.42, h, j + 0.42, i + 0.58, h + 0.62, j + 0.58); box(k.name, id, i + 0.36, h + 0.42, j + 0.36, i + 0.64, h + 0.56, j + 0.64); } else { box(k.name, id, i + 0.34, h, j + 0.34, i + 0.66, h + 0.4, j + 0.66); box(k.name, id, i + 0.41, h + 0.4, j + 0.41, i + 0.59, h + 0.72, j + 0.59); } continue; }
      if (y > l || l < 0) { const y0 = kindOf(at(i, y - 1, j)).cube ? y : y - 1; if (y0 < y && !hung && l < 0 && !kindOf(at(i, y - 2, j)).cube) continue; box(k.name, id, i + 0.17, y0, j + 0.17, i + 0.83, y + (top ? 0.62 : 1), j + 0.83); if (top) { box(k.name, id, i + 0.1, y + 0.56, j + 0.1, i + 0.9, y + 0.78, j + 0.9, 255, 0); box('obsidian', B.obsidian, i + 0.3, y + 0.7, j + 0.3, i + 0.7, y + 0.8, j + 0.7, 190); } continue; }
    }
    // ---- a plain block, or a hedge of leaves
    const earth = natural(k), bush = k.leaf, open = !full(i, y + 1, j) && !(bush && kindOf(at(i, y + 1, j)).leaf);
    const corner = (a, e, b, v) => { let x = i + a, z = j + b, h = up(y + e) ; if (earth) { bend(i + a, y + e, j + b); x += under[0]; z += under[2]; h += under[1]; } else if (bush) { const p = X + a, q = Z + b; x += (hash(p, q, y + e) - 0.5) * 0.3 + (a ? 0.06 : -0.06); z += (hash(p, q, y + e + 50) - 0.5) * 0.3 + (b ? 0.06 : -0.06); h += (hash(p, q, y + e + 90) - 0.5) * 0.24; } P[v * 3] = (X0 + x) * S; P[v * 3 + 1] = h; P[v * 3 + 2] = (Z0 + z) * S; };
    for (let f = 0; f < 4; f++) {
      const q = SIDES[f], [a, b] = q.d, o = kindOf(at(i + a, y, j + b)); if (!known(i + a, j + b) || o.full || (bush && o.leaf)) continue; if (o.liquid && y < 3) continue;
      const sq = atlas.square(k.name, k.soil && !open ? 'bottom' : 'side', id), [u0, v0] = atlas.uv(sq, q.u(X, Z), 15 - y), l = sky(i + a, y, j + b); let flip = 0;
      for (let v = 0; v < 4; v++) { const e = q.c[v]; corner(e[0], e[1], e[2], v); const right = v > 1 ? 1 : 0, down = v === 1 || v === 2 ? 1 : 0; U[v * 2] = u0 + right * atlas.tu; U[v * 2 + 1] = v0 + down * atlas.tv; const s = right ? 1 : -1, w = down ? -1 : 1, [tx, , tz] = q.t, p1 = full(i + a + tx * s, y, j + b + tz * s) ? 1 : 0, p2 = full(i + a, y + w, j + b) ? 1 : 0, p3 = full(i + a + tx * s, y + w, j + b + tz * s) ? 1 : 0; A[v] = 255 - (p1 && p2 ? 3 : p1 + p2 + p3) * 36; A[v + 4] = l; if (v % 2) flip -= A[v]; else flip += A[v]; }
      bag.quad(P, U, q.n, q.t, -1, A, NONE, flip < 0);
    }
    if (open) {
      const sq = atlas.square(k.name, 'top', id), [u0, v0] = atlas.uv(sq, X, Z), l = sky(i, y + 1, j), e = [0, 0, 0, 0], mine = OVER[k.name]; let flip = 0;
      if (mine) [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([a, b], f) => { const o = kindOf(at(i + a, y, j + b)); if (OVER[o.name] > mine && !full(i + a, y + 1, j + b)) e[f] = atlas.square(o.name, 'top', o.id) + 1; });
      [[0, 0], [0, 1], [1, 1], [1, 0]].forEach(([a, b], v) => { corner(a, 1, b, v); U[v * 2] = u0 + a * atlas.tu; U[v * 2 + 1] = v0 + b * atlas.tv; const s = a ? 1 : -1, w = b ? 1 : -1, p1 = full(i + s, y + 1, j) ? 1 : 0, p2 = full(i, y + 1, j + w) ? 1 : 0, p3 = full(i + s, y + 1, j + w) ? 1 : 0; A[v] = 255 - (p1 && p2 ? 3 : p1 + p2 + p3) * 36; A[v + 4] = l; if (v % 2) flip -= A[v]; else flip += A[v]; });
      bag.quad(P, U, [0, 1, 0], [1, 0, 0], -1, A, e, flip < 0); if (k.soil && !at(i, y + 1, j)) scatter(here, k, i, y + 1, j);
    }
    if (y > 0 && !full(i, y - 1, j) && !(bush && kindOf(at(i, y - 1, j)).leaf)) { const sq = atlas.square(k.name, k.soil ? 'bottom' : 'top', id), [u0, v0] = atlas.uv(sq, X, Z), l = sky(i, y - 1, j) * 0.8; [[0, 1], [0, 0], [1, 0], [1, 1]].forEach(([a, b], v) => { corner(a, 0, b, v); U[v * 2] = u0 + a * atlas.tu; U[v * 2 + 1] = v0 + b * atlas.tv; A[v] = 235; A[v + 4] = l; }); bag.quad(P, U, [0, -1, 0], [1, 0, 0], 1, A, NONE); }
  } }
  // Under the ground there's a roof: low by the walls and in the passages,
  // stepping up over the middle of a room.
  if (cave) for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) {
    const F = cave.floor; if (!at(i, F - 1, j) || full(i, F, j)) continue; let d = 6; for (let r = 5; r > 0; r--) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (full(i + a, F, j + b) || !at(i + a, F - 1, j + b)) d = Math.min(d, r);
    const y = F + 2 + (cave.flat ? Math.min(2, Math.floor(d / 2)) : (d - 1) * 0.5); box(cave.name, cave.id, i, y, j, i + 1, y + (cave.flat ? 1 : 0.5), j + 1, 225 - Math.min(5, d) * 16, 16);
  }
  return { bag, wet, things, lights, live };
}
void stairUp;
