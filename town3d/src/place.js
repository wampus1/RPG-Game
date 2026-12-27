// Where everything stands: the town's own list (town.json, out of the game)
// turned into models, walls to bump into, and things to put a hand to.
export const S = 1.3; // metres to a tile
export const U = S / 28; // and to a unit of the sculpts

export const spread = (n, w) => (w > 3 ? 0.85 + ((n - 1) * (w - 1.7)) / (w - 3) : w / 2);
const SIDES = { S: 0, N: Math.PI, E: Math.PI / 2, W: -Math.PI / 2 };
export const rnd = (seed) => { let a = (seed * 7919 + 13) % 2147483647; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; };

// How high the ground lies at a corner between tiles: it goes down to a pond.
const ease = (t) => t * t * (3 - 2 * t);
export function makeHeight(town) {
  const wet = (x, z) => (x >= 0 && z >= 0 && x < town.w && z < town.d && town.rows[z][x] === 'w' ? 1 : 0);
  const corner = (x, z) => -0.62 * ease((wet(x, z) + wet(x - 1, z) + wet(x, z - 1) + wet(x - 1, z - 1)) / 4);
  return { corner, wet, at(X, Z) { const x = X / S, z = Z / S, a = Math.floor(x), b = Math.floor(z), u = x - a, v = z - b; return (corner(a, b) * (1 - u) + corner(a + 1, b) * u) * (1 - v) + (corner(a, b + 1) * (1 - u) + corner(a + 1, b + 1) * u) * v; } };
}

export function layout(town, height) {
  const models = [], solids = [], uses = [], lights = [], R = rnd(town.seed);
  // x and z in tiles, y in metres; turned so that a model's front (its +z) looks along `rot`
  const put = (name, x, z, rot = 0, o = {}) => { const m = { name, x: x * S, y: o.y ?? (o.out ? height.at(x * S, z * S) : 0), z: z * S, rot, k: o.k ?? 1, moves: !!o.moves }; models.push(m); return m; };
  const solid = (x0, z0, x1, z1, y0, y1, o = {}) => { const b = { x0: x0 * S, z0: z0 * S, x1: x1 * S, z1: z1 * S, y0, y1, on: true, ...o }; solids.push(b); return b; };
  const block = (x, z, r, h, o) => solid(x - r, z - r, x + r, z + r, 0, h, o);
  const lamp = (x, y, z, o = {}) => { const l = { x: x * S, y, z: z * S, color: 0xffc484, power: 6, reach: 9, always: false, ...o }; lights.push(l); return l; };

  town.buildings.forEach((b, i) => {
    const cx = b.x + b.w / 2, cz = b.z + b.d / 2; put(`b${i}`, cx, cz);
    const inside = (n, x, z) => x > b.x && z > b.z && x < b.x + b.w - 1 && z < b.z + b.d - 1, list = town.things.filter((t) => inside(...t));
    const t = (8 * U) / S, tall = 2.95, [dx, dz] = b.door, side = dz === b.z + b.d - 1 ? 'S' : dz === b.z ? 'N' : dx === b.x ? 'W' : 'E', half = (12.6 * U) / S, D = 'SN'.includes(side) ? dx + 0.5 : dz + 0.5;
    solid(b.x, b.z, b.x + b.w, b.z + b.d, -0.1, 3 * U, { floor: true });
    const wall = (s) => {
      const z = s === 'S' ? b.z + b.d - t : b.z, x = s === 'E' ? b.x + b.w - t : b.x, along = 'SN'.includes(s), y1 = tall, y0 = 0;
      const seg = (a0, a1, lo = y0) => (along ? solid(a0, z, a1, z + t, lo, y1, { wall: true }) : solid(x, a0, x + t, a1, lo, y1, { wall: true }));
      const a = along ? b.x : b.z, e = along ? b.x + b.w : b.z + b.d; if (s === side) { seg(a, D - half); seg(D + half, e); seg(D - half, D + half, 2.35); } else seg(a, e);
    };
    for (const s of 'SNEW') wall(s);
    // the door: hung at one side of its hole, opening into the house
    const great = b.type === 'temple' || b.type === 'townhall', rot = SIDES[side], off = (11.5 * U) / S, nx = { S: 0, N: 0, E: 1, W: -1 }[side], nz = { S: 1, N: -1, E: 0, W: 0 }[side];
    const lx = nz, lz = -nx, wx = side === 'E' ? b.x + b.w - t / 2 : side === 'W' ? b.x + t / 2 : D, wz = side === 'S' ? b.z + b.d - t / 2 : side === 'N' ? b.z + t / 2 : D; // l: along the leaf, from the hinge
    const m = put(great ? 'greatdoor' : 'door', wx - lx * off, wz - lz * off, rot, { y: 3 * U, moves: true });
    const body = solid(wx - Math.abs(lx) * off - Math.abs(nx) * 0.06, wz - Math.abs(lz) * off - Math.abs(nz) * 0.06, wx + Math.abs(lx) * off + Math.abs(nx) * 0.06, wz + Math.abs(lz) * off + Math.abs(nz) * 0.06, 0, 2.3, { door: true });
    uses.push({ kind: 'door', x: wx * S, y: 1.12, z: wz * S, hx: (wx + lx * off * 0.65) * S, hz: (wz + lz * off * 0.65) * S, nx, nz, model: m, body, open: 0, want: 0, rot, name: b.name, side: [nx, nz] });
    if (b.type === 'tavern' || b.type === 'shop') { const q = b.type === 'tavern' ? 1.7 : 1.5; put(b.type === 'tavern' ? 'signpony' : 'signkettle', wx + lx * q + nx * t / 2, wz + lz * q + nz * t / 2, rot, { y: 2.45 }); }
    if (great || b.type === 'tavern' || b.type === 'guardhouse' || b.type === 'shop') { const x = wx - lx * (great ? 1.5 : 1.05) + nx * (t / 2 + 0.02), z = wz - lz * (great ? 1.5 : 1.05) + nz * (t / 2 + 0.02); if (b.type !== 'temple') { put('sconce', x, z, rot, { y: 0.1 }); lamp(x + nx * 0.3, 2.3, z + nz * 0.3, { power: 7 }); } }

    // The furniture, each against its wall or turned to its table.
    const at = (x, z) => [b.x + spread(x - b.x, b.w), b.z + spread(z - b.z, b.d)], used = new Set(list.map(([, x, z]) => `${x},${z}`)), free = (x, z) => inside(0, x, z) && !used.has(`${x},${z}`);
    const face = (x, z) => { const d = [[x - b.x, Math.PI / 2], [b.x + b.w - 1 - x, -Math.PI / 2], [z - b.z, 0], [b.z + b.d - 1 - z, Math.PI]].sort((p, q) => p[0] - q[0]); return d[0][1]; }; // away from the nearest wall
    const toward = (x, z, X, Z) => Math.atan2(X - x, Z - z);
    if (b.type === 'temple') {
      for (const x of [2.1, 3.3, 5.7, 6.9]) for (const z of [2.3, 3.5, 4.7]) { put('pew', b.x + x, b.z + z, 0, { y: 3 * U }); block(b.x + x, b.z + z, 0.42, 0.62, { seat: true }); }
      put('altar', cx, b.z + 7.9, Math.PI, { y: 8 * U }); solid(cx - 0.8, b.z + 7.5, cx + 0.8, b.z + 8.3, 0, 1.3); lamp(cx, 2.4, b.z + 7.4, { always: true, power: 9, reach: 10 });
      solid(cx - 2.4, b.z + 7.25, cx + 2.4, b.z + 8.7, 0, 7 * U, { floor: true });
      for (let k = 0; k < 5; k++) put('runner', cx, b.z + 1.3 + k * 1.02, 0, { y: 3 * U });
      for (const z of [-70, -24, 22, 68]) for (const x of [-62, 62]) block(cx + x / 28, cz + z / 28, 0.33, 4.5, { wall: true });
      for (const x of [-1.1, 1.1]) { put('lantern', cx + x, cz, 0, { y: 4.5, k: 1.3 }); } lamp(cx, 3.2, cz, { always: true, power: 11, reach: 12, color: 0xffc070 });
      uses.push({ kind: 'take', item: 'candle', many: true, x: (cx - 0.5) * S, y: 8 * U + 1.02, z: (b.z + 7.75) * S }); return;
    }
    if (b.type === 'townhall') for (const x of [-56, 56]) for (const z of [-40, 40]) block(cx + x / 28, cz + z / 28, 0.18, 3, { wall: true });
    if (b.type === 'windmill') block(cx, cz, 0.25, 3, { wall: true });
    const tables = list.filter(([n]) => /table|counter/.test(n)); let rug = 0;
    for (const [n, x, z] of list) {
      const [X, Z] = at(x, z); let r = face(x, z);
      if (n === 'bed' && b.type !== 'tavern') {
        const ways = [[1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2], [0, 1, 0], [0, -1, Math.PI]].filter(([i, j]) => free(x + i, z + j)).sort((p, q) => Number(inside(0, x - p[0], z - p[1])) - Number(inside(0, x - q[0], z - q[1]))), w = ways[0] || [0, 1, 0];
        used.add(`${x + w[0]},${z + w[1]}`); const out = inside(0, x - w[0], z - w[1]) ? 0.3 : 0.52; put('bed', X + w[0] * out, Z + w[1] * out, w[2], { y: 3 * U, k: 0.92 }); const lw = w[0] ? 0.84 : 0.42, ld = w[1] ? 0.84 : 0.42; solid(X + w[0] * out - lw, Z + w[1] * out - ld, X + w[0] * out + lw, Z + w[1] * out + ld, 0, 0.72);
      } else if (n === 'bed') { put('barrel', X, Z, R() * 6, { y: 3 * U }); block(X, Z, 0.36, 1.15); }
      else if (n === 'furnace') { const v = { N: 0, S: Math.PI, W: Math.PI / 2, E: -Math.PI / 2 }[z === b.z + 1 ? 'N' : z === b.z + b.d - 2 ? 'S' : x === b.x + 1 ? 'W' : 'E']; put('hearth', X, Z, v, { y: 3 * U }); block(X, Z, 0.44, 3); lamp(X + Math.sin(v) * 0.7, 0.75, Z + Math.cos(v) * 0.7, { always: true, fire: true, power: 7, reach: 8, color: 0xffa050 }); }
      else if (n === 'table') { put('table', X, Z, 0, { y: 3 * U }); block(X, Z, 0.44, 1.02); uses.push({ kind: 'take', item: R() < 0.5 ? 'bread' : 'apple', x: X * S + 0.3, y: 1.09, z: Z * S + 0.05 }); }
      else if (n === 'chair' || n === 'stool') { const q = tables.sort((p, s) => Math.hypot(p[1] - x, p[2] - z) - Math.hypot(s[1] - x, s[2] - z))[0]; if (q) { const [a, c] = at(q[1], q[2]); r = toward(X, Z, a, c); r = Math.round(r / (Math.PI / 2)) * (Math.PI / 2) + (R() - 0.5) * 0.3; } put(n, X, Z, r, { y: 3 * U }); block(X, Z, n === 'chair' ? 0.22 : 0.2, 0.68, { seat: true }); }
      else if (n === 'counter') { r = b.type === 'tavern' ? 0 : r + Math.PI * 0; put('counter', X, Z, r, { y: 3 * U }); block(X, Z, 0.45, 1.24); if (b.type === 'tavern' && x % 2) uses.push({ kind: 'take', item: 'mug', x: X * S, y: 1.52, z: Z * S, cost: 1 }); }
      else if (n === 'chest') { const m = put('chest', X, Z, r, { y: 3 * U, moves: true }); block(X, Z, 0.32, 0.85); uses.push({ kind: 'chest', x: X * S, y: 0.72, z: Z * S, model: m, open: 0, want: 0, coins: 1 + Math.floor(R() * 5), dir: r }); }
      else if (n === 'torch') { const s = [Math.sin(r), Math.cos(r)]; put('sconce', X - s[0] * 0.42, Z - s[1] * 0.42, r, { y: 0.1 }); lamp(X, 2.3, Z, { always: true, power: 5, reach: 9 }); }
      else if (n === 'barrel') { put('barrel', X, Z, R() * 6, { y: 3 * U }); block(X, Z, 0.36, 1.15); }
      else if (n === 'crate') { put('crate', X, Z, R() * 0.6, { y: 3 * U }); block(X, Z, 0.38, 0.95); uses.push({ kind: 'take', item: 'apple', x: X * S, y: 1.15, z: Z * S, many: true }); }
      else if (n === 'bookshelf') { const s = [Math.sin(r), Math.cos(r)]; put('shelf', X - s[0] * 0.2, Z - s[1] * 0.2, r, { y: 3 * U }); block(X, Z, 0.45, 2.3); uses.push({ kind: 'read', x: X * S, y: 1.4, z: Z * S, who: 'The town ledgers', text: ['“Paid to the miller, for flour, eleven. Paid to the miller’s cousin, for saying the flour was good, two.”', '“Bridge tolls: nothing. There is no bridge. See last year.”'] }); }
      else if (n === 'planks_dark_stairs') { put('shelf', X, Z, r, { y: 3 * U }); block(X, Z, 0.45, 2.3); }
      else if (n === 'weapon_rack') { put('rack', X, Z, r, { y: 3 * U }); block(X, Z, 0.4, 1.7); }
      else if (n === 'iron_bars') { put('bars', X, Z, 0, { y: 3 * U, k: 1.0 }); solid(X - 0.55, Z - 0.06, X + 0.55, Z + 0.06, 0, 2.9, { wall: true }); }
      else if (n === 'millstone') { put('millstone', X, Z, 0, { y: 3 * U }); block(X, Z, 0.46, 0.95); }
      else if (n === 'hay_bale') { put('hay', X, Z, r, { y: 3 * U }); block(X, Z, 0.42, 0.75); }
      else if (n === 'rug_blue') rug = [X, Z, r];
    }
    // An inn wants more tables than the game had room for.
    if (b.type === 'tavern') for (const [x, z] of [[2.3, 4.9], [8.6, 4.9], [8.6, 2.6], [2.3, 2.5]]) {
      const X = b.x + x, Z = b.z + z; if (list.some(([, i, j]) => Math.hypot(at(i, j)[0] - X, at(i, j)[1] - Z) < 1.05)) continue; put('table', X, Z, 0, { y: 3 * U }); block(X, Z, 0.44, 1.02); uses.push({ kind: 'take', item: R() < 0.6 ? 'mug' : 'bread', x: X * S - 0.25, y: 1.09, z: Z * S + 0.1 });
      for (const [i, j] of [[0.8, 0], [-0.8, 0], [0, 0.8]]) { put('stool', X + i, Z + j, R() * 6, { y: 3 * U }); block(X + i, Z + j, 0.2, 0.68, { seat: true }); }
    }
    if (rug) put('rug', rug[0], rug[1], 0, { y: 3 * U });
    // a little of what a house gathers
    for (const [x, z] of [[b.x + 1, b.z + 1], [b.x + b.w - 2, b.z + 1], [b.x + 1, b.z + b.d - 2], [b.x + b.w - 2, b.z + b.d - 2]]) if (free(x, z) && Math.hypot(x - dx, z - dz) > 1.6 && R() < 0.75) { const [X, Z] = at(x, z); put(['pots', 'sack', 'pots', 'barrel'][Math.floor(R() * 4)], X, Z, face(x, z), { y: 3 * U }); block(X, Z, 0.32, 0.8); }
    if (b.type !== 'windmill') { const X = cx, Z = cz + 0.2; if (!/house/.test(b.type) || R() < 0.7) { put('lantern', X, Z, 0, { y: 2.93, k: 0.62 }); lamp(X, 1.95, Z, { always: b.type === 'tavern' || b.type === 'townhall', power: 5, reach: 9 }); } }
    if (b.type === 'windmill') { put('sails', b.x - (56 * U) / S + (0) / S - 0.0, cz, -Math.PI / 2, { y: 203 * U, moves: true }).sails = true; models.at(-1).x = (cx * S) - 56 * U; lamp(cx + 0.8, 2, cz + 0.8, { always: true }); }
  });

  const inTown = (x, z, r = 0) => town.buildings.some((b) => x > b.x - r && z > b.z - r && x < b.x + b.w + r && z < b.z + b.d + r), ground = (x, z) => (town.rows[Math.floor(z)] || '')[Math.floor(x)] || 'g';
  const fences = new Set(town.things.filter(([n]) => n === 'fence').map(([, x, z]) => `${x},${z}`));
  for (const [n, x, z] of town.things) {
    const X = x + 0.5, Z = z + 0.5, r = R() * Math.PI * 2; if (inTown(X, Z)) continue;
    if (n === 'tall_grass') { put('grass1', X, Z, r, { out: 1 }); put('grass1', X + 0.3, Z - 0.25, r + 2, { out: 1, k: 0.8 }); }
    else if (n === 'fern') put('fern', X, Z, r, { out: 1 });
    else if (n === 'reeds') { put('reeds', X, Z, r, { out: 1 }); put('reeds', X + 0.35, Z + 0.2, r + 1.5, { out: 1, k: 0.8 }); }
    else if (n === 'rock' || n === 'rubble') { put('rock2', X, Z, r, { out: 1 }); block(X, Z, 0.4, 0.55); }
    else if (n === 'bush') put('bush', X, Z, r, { out: 1, k: 1.1 }), block(X, Z, 0.35, 0.6);
    else if (n === 'berry_bush') { put('berries', X, Z, r, { out: 1, k: 1.1 }); block(X, Z, 0.35, 0.6); }
    else if (/^flower|mushroom_red/.test(n)) put(n === 'mushroom_red' ? 'mushrooms' : 'flower1', X, Z, r, { out: 1 });
    else if (n === 'sign') { put('sign', X, Z, z < 15 ? 0 : Math.PI, { out: 1 }); block(X, Z, 0.1, 1.7); }
    else if (n === 'notice_board') { put('notice', X, Z, Math.PI / 2, { out: 1 }); solid(X - 0.12, Z - 0.6, X + 0.12, Z + 0.6, 0, 2.5); uses.push({ kind: 'read', x: X * S + 0.1, y: 1.4, z: Z * S, who: 'The notice board', text: ['“LOST: one goose, answers to Bertrand. Bites. Reward on return, or on proof.”', '“The Prancing Pony will not take buttons. — O.”', '“There is an eagle in the quarry. We know. Please stop reporting it.”'] }); }
    else if (n === 'bell') { const m = put('bell', X, Z, Math.PI / 2, { out: 1, moves: true }); solid(X - 0.25, Z - 0.6, X + 0.25, Z + 0.6, 0, 2.6); uses.push({ kind: 'bell', x: X * S, y: 1.45, z: Z * S, model: m, swing: 0 }); }
    else if (n === 'bench') { put('bench', X, Z, Math.PI, { out: 1 }); solid(X - 0.5, Z - 0.2, X + 0.5, Z + 0.2, 0, 0.6, { seat: true }); }
    else if (n === 'statue' && z < 20) { put('statue', X, Z, Math.PI, { out: 1 }); block(X, Z, 0.95, 1.35); uses.push({ kind: 'read', x: X * S, y: 1.0, z: Z * S - 1.1, who: 'The plaque', text: ['“HALDOR, who held the north gate for a night and a day.” Under it, scratched with a nail: “and never shut up about it”.'] }); }
    else if (n === 'fence') { for (const [i, j, a] of [[1, 0, Math.PI / 2], [0, 1, 0]]) if (fences.has(`${x + i},${z + j}`)) { put('fence', X + i * 0.5, Z + j * 0.5, i ? Math.PI / 2 * -1 + Math.PI : Math.PI / 2 * 0 + Math.PI / 2 * 0 + -Math.PI / 2 * 0, { out: 1 }).along = [i, j]; solid(X - 0.05, Z - 0.05, X + i + 0.05, Z + j + 0.05, 0, 1.15); void a; } }
    else if (n === 'gravestone') { put(x % 2 ? 'grave' : 'grave2', X, Z, 0, { out: 1 }); block(X, Z - 0.2, 0.26, 1.1); }
    else if (/stone_blocks|rough_statue/.test(n)) { put('blocks', X, Z, Math.floor(R() * 4) * 1.57, { out: 1 }); block(X, Z, 0.5, 0.84); }
    else if (n === 'mason_bench') { put('anvil', X, Z, 0, { out: 1 }); block(X, Z, 0.3, 0.95); }
    else if (n === 'training_dummy') { put('dummy', X, Z, -Math.PI / 2, { out: 1 }); block(X, Z, 0.25, 2); }
    else if (n === 'wheat_crop') { for (const [i, j] of [[-0.25, -0.2], [0.3, 0.1], [-0.1, 0.3]]) put('wheat', X + i, Z + j, r + i * 4, { out: 1, k: 0.9 }); }
    else if (n === 'log_oak') put(R() < 0.6 ? 'oak' : 'birch', X, Z, r, { out: 1, k: 1 + R() * 0.35 }), block(X, Z, 0.3, 6, { wall: true });
  }
  // The market, which the game sets up in the square; a well; lamps.
  for (const [m, x, z, rot] of [['stall', 28.6, 15.6, 0], ['stall2', 38.4, 15.9, 0], ['stall', 38.6, 12.2, Math.PI]]) { put(m, x, z, rot, { out: 1 }); solid(x - 0.95, z - 0.45, x + 0.95, z + 0.45, 0, 1.1); for (const i of [-0.93, 0.93]) for (const j of [-0.5, 0.5]) block(x + i, z + j, 0.05, 2.3); uses.push({ kind: 'take', item: 'apple', cost: 1, x: (x + (rot ? 0.62 : -0.62)) * S, y: 1.45, z: (z + (rot ? -0.2 : 0.2)) * S, many: true, sold: m === 'stall' ? 1 : 0 }); }
  put('cart', 42.6, 17.4, 0.9, { out: 1 }); block(42.6, 17.4, 0.6, 1.1); put('hay', 43.9, 18.6, 0.4, { out: 1 }); block(43.9, 18.6, 0.4, 0.75);
  put('well', 30.4, 19.2, 0.3, { out: 1 }); block(30.4, 19.2, 0.62, 0.78); uses.push({ kind: 'read', x: 30.4 * S, y: 1, z: 19.2 * S, who: 'The well', text: ['You can see your face in it. It could do with a wash, and there’s the water.'] });
  for (const [x, z] of [[26.4, 19.7], [41.6, 19.7], [33.5, 19.6], [24.4, 13.3], [43.2, 12.8], [14.6, 15.4], [55.6, 14.6], [6.3, 16.4], [33.4, 26.5], [32.9, 34.3], [64.5, 16.1], [46.5, 28.4]]) { put('lamp', x, z, x < 33 ? Math.PI / 2 : -Math.PI / 2, { out: 1 }); block(x, z, 0.12, 2.9); const s = x < 33 ? 1 : -1; lamp(x + s * 0.4, 2.2, z, { street: true, power: 14, reach: 12 }); }
  for (const [n, x, z] of [['barrel', 46.6, 12.6], ['barrel', 46.4, 11.8], ['crate', 24.6, 6.6], ['sack', 24.6, 7.4], ['barrel', 35.4, 35.5], ['hay', 42.6, 31.4], ['sack', 42.5, 33], ['pots', 57.6, 13.6], ['crate', 44.6, 22.6], ['blocks', 5.4, 30.5], ['blocks', 10.6, 27.5], ['blocks', 2.8, 24.7]]) { put(n, x, z, R() * 6, { out: 1 }); block(x, z, 0.38, { barrel: 1.13, crate: 0.85, sack: 0.7, hay: 0.75, pots: 0.6, blocks: 1.4 }[n]); }
  // The quarry's own guest.
  put('crag', 7.6, 34.6, 1.1, { out: 1, y: -1.2, k: 0.62 }); block(7.6, 34.6, 1.7, 2.2, { wall: true });

  // Woods and rock all round, thicker the farther out.
  const spots = [], far = (x, z, r) => !spots.some(([a, b]) => Math.hypot(a - x, b - z) < r);
  for (let i = 0; i < 2600 && spots.length < 330; i++) {
    const x = -26 + R() * (town.w + 52), z = -24 + R() * (town.d + 46), d = Math.max(-x, x - town.w, -z, z - town.d); if (d < -0.5) { if (ground(x, z) !== 'g' || inTown(x, z, 2.4) || i % 16 || (x > 52 && x < 61 && z > 21 && z < 28)) continue; if (['p', 'c', 'w', 'd'].some((k) => [ground(x + 1, z), ground(x - 1, z), ground(x, z + 1), ground(x, z - 1)].includes(k))) continue; } else if (d < 1.5) continue;
    if (d > 0 && Math.abs(z - 15) < 2.4 && (x < 0 || x > town.w)) continue; if (!far(x, z, d > 0 ? 1.9 : 3.2)) continue; spots.push([x, z]);
    const k = R(), n = z < 4 ? (k < 0.86 ? 'pine' : 'crag') : k < 0.5 ? 'pine' : k < 0.8 ? 'oak' : k < 0.97 ? 'birch' : 'rock1'; put(n, x, z, R() * 6.3, { out: 1, k: n === 'crag' ? 0.35 + R() * 0.5 : 0.95 + R() * 0.6, y: n === 'crag' ? -0.8 : undefined }); if (d < 6) block(x, z, n === 'crag' ? 0.9 : 0.3, 5, { wall: true });
  }
  for (let i = 0; i < 26; i++) { const x = -8 + i * 3.5 + R() * 2; put('crag', x, -3.5 - R() * 5, R() * 6, { out: 1, y: -1 - R(), k: 0.8 + R() * 0.9 }); solid(x - 2.2, -7, x + 2.2, -2.2, 0, 6, { wall: true }); }
  // What grows underfoot, where nobody walks.
  for (let i = 0; i < 1500; i++) {
    const x = -7 + R() * (town.w + 14), z = -3 + R() * (town.d + 8), g = x < 0 || z < 0 || x >= town.w || z >= town.d ? 'g' : ground(x, z); if (inTown(x, z, 0.15)) continue; const by = town.buildings.some((b) => x > b.x - 0.5 && z > b.z - 0.5 && x < b.x + b.w + 0.5 && z < b.z + b.d + 0.5);
    if (g !== 'g' && !(by && g !== 'w' && R() < 0.3)) continue; const k = R(); put(k < 0.66 ? 'grass1' : k < 0.75 ? 'fern' : k < 0.83 ? 'flower1' : k < 0.9 ? 'flower2' : k < 0.96 ? 'flower3' : 'bush', x, z, R() * 6.3, { out: 1, k: 0.55 + R() * 0.55 });
  }
  return { models, solids, uses, lights };
}
