// Streets and lots. A town lays new streets out from its roads as it grows
// (two tiles wide, a stretch at a time, by its builders), and marks out
// lots along them with a sign on each. Every new building, your workshop
// and your house included, goes up on one of those lots with a street at
// its door; with none free, it waits its turn until there is one. The
// town's ground grows with its streets.
import { ledger, hasMaterials } from './econ.js';
import { M, CURVY_STYLES } from '../world/settlement.js';
import { B } from '../world/blocks.js';
import { GROUND, REGION_W, REGION_D } from '../config.js';
import { hash4 } from '../util/rng.js';
import { SOFT } from './diplomacy.js';

const SEGS = [16, 11]; // tiles in a new stretch of street (a shorter one where there's no room)
const GAP = 2; // lots stand a doorstep back from the street
// (Round 148) Lots of one size or another along it, so a new street isn't a
// row of the same: along the street, and deep.
const LOTS = [[7, 6], [8, 6], [7, 7], [9, 6], [7, 6], [8, 7]];
// How far beyond its first edge a town will lay streets.
const REACH = { village: 16, town: 22, city: 28 };
// Lots kept open (more when buildings are waiting for one).
const OPEN = { village: 2, town: 3, city: 4 };
const DX = [0, -1, 0, 1];
const DZ = [1, 0, -1, 0];

export class Roads {
  constructor(game, sim) {
    this.game = game;
    this.sim = sim;
  }

  // A lot with a street at its door, nobody building on it.
  roadside(L, p) {
    if (!p || !p.outside) return false;
    const o = p.outside;
    return L.isRoadTile(o.x, o.z) || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => L.isRoadTile(o.x + dx, o.z + dz));
  }

  openLots(L) {
    return L.plots.filter((p) => p && !p.taken && this.roadside(L, p));
  }

  queue(L) {
    return (L.econ.buildQueue ||= []);
  }

  // Something to build as soon as there's a lot for it (once per kind).
  enqueue(L, entry) {
    const q = this.queue(L);
    // (Two players' cottages are two, not one.)
    const same = q.find((o) => o.kind === entry.kind && o.type === entry.type && o.job === entry.job && (o.owner ?? null) === (entry.owner ?? null));
    if (same) return same;
    q.push({ ...entry, day: this.sim.today() });
    return q[q.length - 1];
  }

  waiting(L, kind, extra = {}) {
    return this.queue(L).find((o) => o.kind === kind && Object.entries(extra).every(([k, v]) => o[k] === v)) || null;
  }

  // Your workshop and your house here, while they wait for a lot or go up:
  // what the mayor and the builders can tell you about them.
  yours(L) {
    const sim = this.sim;
    const works = sim.works;
    const sid = L.settlement.id;
    const q = this.queue(L);
    const street = works.projects.find((p) => !p.done && p.sid === sid && p.kind === 'road') || null;
    const crew = sim.builders(L).length;
    const out = [];
    // (Only yours, with others playing.)
    const g = sim.game;
    const me = g.seat ? g.seat.id : null;
    q.forEach((o, i) => {
      if (o.kind === 'home' && (o.owner ?? null) !== me) return;
      if (o.kind === 'workshop' || o.kind === 'home') out.push({ what: o.kind, state: 'queued', ahead: i, street: street ? Math.round(works.frameProgress(street) * 100) : null, since: o.day });
    });
    // In line behind someone else's cottage.
    const line = sim.homeInLine(sid);
    if (line) out.push({ what: 'home', state: 'line', ahead: sim.homeQueue.indexOf(line), after: sim.construction && !sim.construction.done ? sim.construction.ownerName : null, since: line.day });
    for (const p of works.projects) {
      if (p.done || p.sid !== sid || !p.shop) continue;
      const pct = Math.round(works.frameProgress(p) * 100);
      out.push({ what: 'workshop', state: 'building', pct, road: !!p.roadOps && pct === 0 && p.placed < p.roadOps, crew });
    }
    const c = sim.construction;
    if (c && c.sid === sid && !c.done && !c.cancelled && !sim.othersHouse(c)) {
      const road = c.road && c.road.length ? L.roadOps(c.road).length : 0;
      out.push({ what: 'home', state: 'building', pct: Math.round((sim.constructionProgress() || 0) * 100), road: road > 0 && c.placed < road, crew });
    }
    return out;
  }

  // Once a day: start what's been waiting for a lot, and lay a new street
  // if the town is short of open lots.
  daily(L, day) {
    const steps = this.dailySteps(L, day);
    while (!steps.next().done);
  }

  // The same, a piece at a time (see Sim.civicSteps).
  *dailySteps(L, day) {
    const s = L.settlement;
    if (s.deserted || s.condition === 'abandoned' || !L.econ) return;
    this.connect(L);
    this.joinUp(L);
    this.startWaiting(L);
    const e = L.econ;
    const q = this.queue(L);
    const want = (OPEN[s.type] || 2) + q.length;
    // What's waiting might need a bigger lot than any that's open.
    const big = q.map((o) => o.type || 'house_s').sort((a, b) => L.lotSize(b)[0] * L.lotSize(b)[1] - L.lotSize(a)[0] * L.lotSize(a)[1])[0] || 'house_m';
    const roomy = !q.length || this.openLots(L).some((p) => L.fits(p, big));
    if (this.openLots(L).length >= want && roomy) return;
    if (this.sim.works.projects.some((p) => !p.done && p.sid === s.id && p.kind === 'road')) return;
    if (e.streetDay !== undefined && day - e.streetDay < (q.length ? 1 : 3)) return;
    // (Round 148: a town that's looked everywhere and found no room looks
    // again in a week, or once it's a size bigger or its wall's come down;
    // it was looking everywhere again every day.)
    const lately = e.noRoom;
    if (lately && day - lately.day < 7 && lately.t === s.type && lately.g === L.gates.length) return;
    e.streetDay = day;
    this.lookOut(L);
    const plan = this.planStreet(L, L.lotSize(big));
    if (plan) {
      this.startStreet(L, plan);
      return;
    }
    yield;
    // No room for a street anywhere: a lot beside a road, or on the edge
    // with a path to it, the old way.
    const plot = yield* L.openPlotSteps(big);
    if (plot && this.addLot(L, plot, true)) return;
    if (plot) L.plots[plot.id] = null;
    // Nowhere big enough at all: it'll have to make do with a smaller lot.
    (e.cramped ||= {})[big] = day;
    if (big !== 'house_s' && !this.openLots(L).length) {
      const small = yield* L.openPlotSteps('house_s');
      if (small && !this.addLot(L, small, true)) L.plots[small.id] = null;
    }
    if (!this.openLots(L).length) e.noRoom = { day, t: s.type, g: L.gates.length };
    this.startWaiting(L);
  }

  // Start what's waiting, in turn, while there are lots for it.
  startWaiting(L) {
    const q = this.queue(L);
    const works = this.sim.works;
    // (Round 148: what the town hasn't the coin or the stuff for just now is
    // passed over, keeping its place: it held up everything behind it, your
    // own house too; or, short of timber, was dropped and forgotten.)
    for (let i = 0; i < q.length;) {
      const o = q[i];
      if (o.kind === 'build' && (L.econ.treasury < (o.cost || 0) || !hasMaterials(L, o.type))) {
        i++;
        continue;
      }
      if (!works.freePlot(L, o.type || 'house_s')) break;
      q.splice(i, 1);
      if (o.kind === 'workshop') works.startWorkshop(L, o.job, o.title, true);
      else if (o.kind === 'home') this.sim.startHome(L, o.owner || null);
      else if (works.startBuilding(L, o.type, o.reason || '', true)) L.econ.treasury -= o.cost || 0;
    }
  }

  // ------------------------------------------------------------ streets
  // Can a street go here: open ground (inside the town, not built on or
  // farmed; beyond it, dry land near enough level that's nobody else's).
  // (Round 148: it had to be ground flattened when the town was founded,
  // which gives out eight tiles past its edge: too near for any street to
  // run out from the town at all, however far it was meant to reach. The
  // builders level what's a pace or two up or down, and fell the trees:
  // see Layout.openLand.)
  streetOk(L, x, z) {
    // (Each tile's answer kept while a street's being planned: the ways it
    // might run lie over one another.)
    const memo = this.memo && this.memo.L === L ? this.memo.at : null;
    if (!memo) return this.tileOk(L, x, z);
    const k = x * 65536 + z;
    let v = memo.get(k);
    if (v === undefined) memo.set(k, (v = this.tileOk(L, x, z)));
    return v;
  }

  tileOk(L, x, z) {
    const b = L.bounds;
    const inside = L.inside(x, z);
    let from = GROUND;
    if (inside) {
      const m = L.maskAt(x, z);
      if (m !== M.FREE && m !== M.YARD) return false;
      const c = L.col(x, z);
      if (!c || c.water >= 0 || c.h !== GROUND - 1) return false;
    } else {
      const reach = REACH[L.settlement.type] || 16;
      if (Math.max(b.x0 - x, x - b.x1, b.z0 - z, z - b.z1) > reach) return false;
      const other = this.game.world.ow.settlementAt(x, z);
      if (other && other !== L.settlement) return false;
      if (L.builtNear(x, z, null) || L.isRoadTile(x, z)) return false;
      this.lookOut(L);
      if (!L.openLand(x, z)) return false;
      from = L.col(x, z).h + 1;
    }
    // (Plants and brush are cleared off the way; anything else stops it.)
    const w = this.game.world;
    if (!w.regionAt(x, z)) return true;
    for (let y = from; y <= Math.max(GROUND, from); y++) {
      const id = w.getBlock(x, y, z);
      if (id !== B.air && !SOFT.has(id)) return false;
    }
    return true;
  }

  // (Round 148) What else uses the ground past the town's edge: old places
  // and landmarks to find, an outpost, a quarter of the town's own out
  // there (`keepOff`: nothing's laid or built on it), and the realm's roads
  // (`ways`: a street may cross or follow one, but no house stands on it).
  // Looked over once a day.
  lookOut(L) {
    const day = this.sim.today();
    if (L.outDay === day && L.keepOff) return;
    L.outDay = day;
    const b = L.bounds;
    const far = 60;
    const near = (x, z) => x > b.x0 - far && x < b.x1 + far && z > b.z0 - far && z < b.z1 + far;
    const rects = [];
    for (const o of this.game.world.ow.sites || []) if (o && o.x !== undefined && near(o.x, o.z)) rects.push([o.x - 9, o.z - 9, o.x + 9, o.z + 9]);
    for (const o of (this.sim.war && this.sim.war.outposts) || []) if (o && o.x !== undefined && near(o.x, o.z)) rects.push([o.x - 12, o.z - 12, o.x + 12, o.z + 12]);
    for (const q of L.quarters || []) if (q.x0 < b.x0 || q.x1 > b.x1 || q.z0 < b.z0 || q.z1 > b.z1) rects.push([q.x0 - 2, q.z0 - 2, q.x1 + 2, q.z1 + 2]);
    L.keepOff = (x, z) => rects.some((r) => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]);
    const ways = new Set();
    for (const r of (this.sim.diplomacy && this.sim.diplomacy.roads) || []) for (const t of r.tiles || []) if (near(t[0], t[2])) ways.add(t[0] * 65536 + t[2]);
    L.ways = ways;
  }

  // Room for a lot here (and a tile clear round it, two from any house)?
  lotOk(L, r) {
    // (Its corners first: the likeliest to be in the way of something.)
    if (this.memo && !L.gateClear(r, this.memo.exits)) return false;
    for (const q of L.buildings) if (q.x0 <= r.x1 + 2 && q.x1 >= r.x0 - 2 && q.z0 <= r.z1 + 2 && q.z1 >= r.z0 - 2) return false;
    // (Its own sign, put up with the street, doesn't count against it.)
    const sx = r.door ? r.door.x - DX[r.door.rot] : null;
    const sz = r.door ? r.door.z - DZ[r.door.rot] : null;
    for (let z = r.z0 - 1; z <= r.z1 + 1; z++) {
      for (let x = r.x0 - 1; x <= r.x1 + 1; x++) {
        if (x === sx && z === sz) continue;
        const ring = x < r.x0 || x > r.x1 || z < r.z0 || z > r.z1;
        if (L.inside(x, z)) {
          const m = L.maskAt(x, z);
          if (!ring && m !== M.FREE && m !== M.YARD) return false;
          if (ring && (m === M.BUILD || m === M.WALL || m === M.FIELD || m === M.WATER)) return false;
        } else if (!ring && (!this.streetOk(L, x, z) || (L.ways && L.ways.has(x * 65536 + z)))) return false;
        else if (ring && L.builtNear(x, z, null)) return false;
      }
    }
    return L.gateClear(r, this.memo && this.memo.L === L ? this.memo.exits : undefined);
  }

  // The best place for a new stretch of street: carrying on from the end of
  // one, into open ground with room for lots either side, near the middle.
  // (Round 148: a people whose streets wind (see settlement.js) lays its
  // new ones winding too; and where a full stretch won't fit, a shorter.)
  planStreet(L, size = [7, 6]) {
    this.memo = { L, at: new Map(), exits: L.exits() };
    try {
      return this.bestStreet(L, size);
    } finally {
      this.memo = null;
    }
  }

  bestStreet(L, size) {
    const tiles = [];
    const b = L.bounds;
    for (let z = b.z0; z <= b.z1; z++) for (let x = b.x0; x <= b.x1; x++) if (L.maskAt(x, z) === M.ROAD) tiles.push([x, z]);
    for (const k of L.outRoads || []) tiles.push([Math.floor(k / 65536), k % 65536]);
    const p = L.plaza;
    const ends = [];
    for (const [x, z] of tiles) {
      for (let d = 0; d < 4; d++) {
        const dx = DX[d];
        const dz = DZ[d];
        // The end of a street, running this way.
        if (!L.isRoadTile(x - dx, z - dz) || L.isRoadTile(x + dx, z + dz)) continue;
        // Its other lane beside it (or, off a narrow lane, open ground to
        // make the new street two wide).
        const side = [[dz, dx], [-dz, -dx]].find(([px, pz]) => L.isRoadTile(x + px, z + pz) && !L.isRoadTile(x + px + dx, z + pz + dz))
          || [[dz, dx], [-dz, -dx]].find(([px, pz]) => !L.isRoadTile(x + px, z + pz) && this.streetOk(L, x + px + dx, z + pz + dz));
        if (!side || !this.streetOk(L, x + dx, z + dz)) continue;
        // (Out of a gate, or off the edge?)
        const gate = !L.inside(x + dx, z + dz) || L.gates.some((g) => Math.abs(g.x - x) + Math.abs(g.z - z) <= 16);
        ends.push({ x, z, d, dx, dz, px: side[0], pz: side[1], gate });
      }
    }
    const curvy = CURVY_STYLES.has(L.settlement.style);
    for (const len of SEGS) {
      let best = null;
      for (const e of ends) {
        const { x, z, d, dx, dz } = e;
        for (const off of this.bends(L, e, len, curvy)) {
          const road = this.streetTiles({ ...e, off, len });
          if (!road.every(([ax, az]) => this.streetOk(L, ax, az))) continue;
          const lots = this.lotsAlong(L, { ...e, off, len }, size);
          if (!lots.length) continue;
          const ex = x + dx * len;
          const ez = z + dz * len;
          const outside = road.filter(([ax, az]) => !L.inside(ax, az)).length;
          const score = Math.hypot(ex - p.cx, ez - p.cz) + outside * 0.3 - lots.length * 4 + (hash4(x, z, d, L.settlement.seed) % 7);
          if (!best || score < best.score) best = { score, road, lots, from: { x, z }, dir: [dx, dz] };
          break;
        }
      }
      if (best) return best;
    }
    return null;
  }

  // The ways a stretch might run from the end of a street, the likeliest
  // first: how far to its side it's drifted, tile by tile (off[0] where it
  // leaves the old one).
  bends(L, e, len, curvy) {
    const straight = new Array(len + 1).fill(0);
    if (!curvy) return [straight];
    const h = hash4(e.x, e.z, e.d, L.settlement.seed ^ 0xb3d);
    const s = h & 1 ? 1 : -1;
    const a = 4 + ((h >>> 1) % 3);
    const c = a + 4 + ((h >>> 3) % 3);
    const run = (s1) => straight.map((_, i) => (i < a ? 0 : i < c ? s1 : s1 * 2));
    const sway = (s1) => straight.map((_, i) => (i < a ? 0 : i < c + 1 ? s1 : 0));
    const first = (h >>> 5) & 1 ? [run(s), sway(-s)] : [sway(s), run(-s)];
    return [...first, straight];
  }

  // The tiles of a stretch, two wide (three where it shifts over, so
  // there's no pinch in it for a cart).
  streetTiles({ x, z, dx, dz, px, pz, off, len }) {
    const out = [];
    for (let i = 1; i <= len; i++) {
      const lo = Math.min(off[i], off[i - 1]);
      const hi = Math.max(off[i], off[i - 1]) + 1;
      for (let k = lo; k <= hi; k++) out.push([x + dx * i + px * k, z + dz * i + pz * k]);
    }
    return out;
  }

  // Lots either side of a planned stretch, doors facing it.
  lotsAlong(L, st, size = [7, 6]) {
    const { x, z, dx, dz, px, pz, off, len } = st;
    const out = [];
    // The two edges of the street: beyond the far lane (+p) and the near one (-p).
    for (const s of [1, -1]) {
      const sx = px * s;
      const sz = pz * s;
      // How far that edge is from the line of the near lane, at each tile.
      const edge = (i) => (s > 0 ? Math.max(off[i], off[i - 1]) + 1 : -Math.min(off[i], off[i - 1]));
      for (let i = 1, n = 0; i < len; n++) {
        // (The first on each side as big as what's waiting needs; the rest
        // of one size or another.)
        const h = hash4(x + i, z + n, s + 2, L.settlement.seed ^ 0x107);
        const [LW, LD] = n === 0 ? size : LOTS[h % LOTS.length];
        if (i + LW - 1 > len) {
          if (n === 0) break;
          if (i + 6 > len) break;
          i++;
          continue;
        }
        // Tiles along the street for this lot, and its depth away from it.
        let e = -99;
        for (let k = 0; k < LW; k++) e = Math.max(e, edge(i + k));
        // (Out by a gate the houses stand further back, clear of the way
        // in: see Layout.gateClear.)
        const back = GAP + (L.settlement.type !== 'city' && (h >>> 4) % 3 === 0 ? 1 : 0);
        const at = (a, dd) => [x + dx * a + sx * dd, z + dz * a + sz * dd];
        let r = null;
        let d0 = 0;
        for (const gap of st.gate ? [back, 4, 5] : [back]) {
          d0 = e + gap; // doorstep then lot
          const [ax, az] = at(i, d0);
          const [bx, bz] = at(i + LW - 1, d0 + LD - 1);
          r = { x0: Math.min(ax, bx), x1: Math.max(ax, bx), z0: Math.min(az, bz), z1: Math.max(az, bz) };
          const clash = out.some((q) => !(r.x1 < q.x0 - 1 || r.x0 > q.x1 + 1 || r.z1 < q.z0 - 1 || r.z0 > q.z1 + 1));
          if (!clash && this.lotOk(L, r)) break;
          r = null;
        }
        if (!r) {
          i++;
          if (n > 24) break;
          continue;
        }
        // The door in the middle of the side facing the street.
        const mid = i + Math.floor(LW / 2);
        const [doorX, doorZ] = at(mid, d0);
        const door = { x: doorX, z: doorZ, rot: [0, 1, 2, 3].find((q) => DX[q] === -sx && DZ[q] === -sz) };
        const outside = { x: door.x + DX[door.rot], z: door.z + DZ[door.rot] };
        // The doorstep between the lot and the street.
        const step = [];
        for (let dd = edge(mid) + 1; dd < d0; dd++) step.push(at(mid, dd));
        out.push({ ...r, door, outside, step });
        i += LW + 2;
      }
    }
    return out;
  }

  // (Round 148) Lamps along a new street, as along the old ones: on its
  // verge, first one side then the other, off the lots and out of the way
  // of their doors.
  lampsAlong(L, road, lots) {
    // (A town that was poor when it was founded, and can pay for them now.)
    const every = L.lampEvery() || (L.econ.treasury >= 250 ? 11 : 0);
    if (!every) return [];
    const taken = new Set(road.map(([x, z]) => x * 65536 + z));
    for (const lot of lots) {
      for (let z = lot.z0; z <= lot.z1; z++) for (let x = lot.x0; x <= lot.x1; x++) taken.add(x * 65536 + z);
      // (Its doorstep, and a pace either side of it.)
      for (const [x, z] of lot.step) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) taken.add((x + dx) * 65536 + z + dz);
    }
    const out = [];
    for (const [x, z] of road) {
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const lx = x + dx;
        const lz = z + dz;
        if (taken.has(lx * 65536 + lz) || L.isRoadTile(lx, lz) || !this.streetOk(L, lx, lz) || L.roadEndAhead(lx, lz)) continue;
        if ([...out, ...L.lamps].some((l) => Math.abs(l.x - lx) + Math.abs(l.z - lz) < every)) continue;
        out.push({ x: lx, z: lz });
      }
    }
    return out;
  }

  // The ground of a lot past the town's edge made ready: trees felled, a
  // rise dug down, a dip filled, the grass laid back over it.
  readyOps(L, r) {
    const tiles = [];
    for (let z = r.z0; z <= r.z1; z++) for (let x = r.x0; x <= r.x1; x++) if (!L.inside(x, z)) tiles.push([x, z]);
    if (!tiles.length) return [];
    return [...L.fellOps(tiles), ...tiles.flatMap(([x, z]) => L.levelOps(x, z, L.col(x, z).surf ?? B.grass))];
  }

  // The builders lay the stretch; the lots are marked out once it's done.
  startStreet(L, plan) {
    const s = L.settlement;
    // (Where its lamps go, before it's a road: see roadEndAhead.)
    const lamps = this.lampsAlong(L, plan.road, plan.lots);
    // The street, then each lot's doorstep and its sign, all by the builders.
    const ops = L.roadOps(plan.road);
    for (const l of lamps) ops.push(...L.levelOps(l.x, l.z, L.col(l.x, l.z).surf ?? B.grass), ...L.lampOps(l.x, l.z));
    for (const lot of plan.lots) {
      ops.push(...this.readyOps(L, lot), ...L.roadOps(lot.step));
      ops.push([lot.door.x - DX[lot.door.rot], GROUND, lot.door.z - DZ[lot.door.rot], B.sign, lot.door.rot]);
    }
    const xs = plan.road.map((t) => t[0]);
    const zs = plan.road.map((t) => t[1]);
    const bounds = { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
    const where = this.side(L, bounds);
    for (const [x, z] of plan.road) L.markRoad(x, z);
    for (const l of lamps) {
      if (L.inside(l.x, l.z)) L.setMask(l.x, l.z, M.DECOR);
      L.lamps.push(l);
    }
    return this.sim.works.add({ sid: s.id, kind: 'road', blocks: ops, bounds, road: plan.road, lots: plan.lots, label: `a new street on the ${where} side of ${s.name}` });
  }

  side(L, r) {
    const p = L.plaza;
    const dx = (r.x0 + r.x1) / 2 - p.cx;
    const dz = (r.z0 + r.z1) / 2 - p.cz;
    return Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'east' : 'west') : dz > 0 ? 'south' : 'north';
  }

  // (Round 148) A lot was good when the street was planned: is it still,
  // now that it's laid? Only what's come since counts against it (its own
  // street, a new way out of town, mustn't: see gateClear).
  stillFree(L, r) {
    const hit = (q, d) => q.x0 <= r.x1 + d && q.x1 >= r.x0 - d && q.z0 <= r.z1 + d && q.z1 >= r.z0 - d;
    if (L.buildings.some((q) => hit(q, 1)) || L.plots.some((q) => q && hit(q, 0)) || (L.quarters || []).some((q) => hit(q, 1))) return false;
    const w = this.game.world;
    const sx = r.door.x - DX[r.door.rot];
    const sz = r.door.z - DZ[r.door.rot];
    for (let z = r.z0; z <= r.z1; z++) {
      for (let x = r.x0; x <= r.x1; x++) {
        if (L.isRoadTile(x, z)) return false;
        if (L.inside(x, z)) {
          const m = L.maskAt(x, z);
          if (m !== M.FREE && m !== M.YARD) return false;
        }
        if ((x === sx && z === sz) || !w.regionAt(x, z)) continue;
        const id = w.getBlock(x, GROUND, z);
        if (id !== B.air && !SOFT.has(id)) return false;
      }
    }
    return true;
  }

  // The street is down: remember it, and mark out its lots.
  streetDone(L, p) {
    const e = L.econ;
    (e.streets ||= []).push(p.road);
    L.addSuburb(p.bounds);
    reachWith(L.settlement, p.road);
    let n = 0;
    for (const lot of p.lots || []) {
      if (!this.stillFree(L, lot)) {
        // (Its sign comes down again.)
        const [sx, sz] = [lot.door.x - DX[lot.door.rot], lot.door.z - DZ[lot.door.rot]];
        const w = this.game.world;
        if (!w.regionAt(sx, sz) || w.getBlock(sx, GROUND, sz) === B.sign) this.sim.setBlocks([[sx, GROUND, sz, B.air, 0]]);
        continue;
      }
      const plot = { id: L.plots.length, type: 'house_s', x0: lot.x0, z0: lot.z0, x1: lot.x1, z1: lot.z1, door: lot.door, outside: lot.outside, fringe: !L.inside(lot.x0, lot.z0) || !L.inside(lot.x1, lot.z1) };
      L.plots.push(plot);
      for (const [x, z] of lot.step) L.markRoad(x, z);
      plot.step = lot.step;
      this.addLot(L, plot, false);
      n++;
    }
    if (n) ledger(L, this.sim.today(), `${n} new building lot${n > 1 ? 's were' : ' was'} marked out along the new street.`);
    return n;
  }

  // A lot is claimed for the town: its footprint reserved, a sign put up
  // on it, and remembered for next time.
  addLot(L, plot, connect) {
    const inX = plot.door.x - DX[plot.door.rot];
    const inZ = plot.door.z - DZ[plot.door.rot];
    const sign = [inX, GROUND, inZ, B.sign, plot.door.rot];
    // A lot marked out off the streets gets a path to its door first (no
    // way to it, no lot), which the builders lay (and its sign) before
    // anything goes up on it.
    let path = null;
    if (connect && !this.roadside(L, plot)) {
      path = L.roadTo(plot);
      if (!path.length) return null;
      plot.step = path;
    }
    // (Round 148: rough ground past the edge made level first.)
    const ready = connect ? this.readyOps(L, plot) : [];
    for (let z = plot.z0; z <= plot.z1; z++) for (let x = plot.x0; x <= plot.x1; x++) if (L.inside(x, z)) L.setMask(x, z, M.BUILD);
    L.addSuburb(plot);
    if (path || ready.length) this.pave(L, plot, [...ready, ...(path ? L.roadOps(path) : []), sign]);
    else if (connect) this.sim.setBlocks([sign]);
    // (Room at last for what the town had none for.)
    const cr = L.econ.cramped;
    if (cr) for (const k of Object.keys(cr)) if (L.fits(plot, k)) delete cr[k];
    plot.signAt = { x: inX, y: GROUND, z: inZ };
    L.signs.push({ x: inX, y: GROUND, z: inZ, kind: 'plot', plot: plot.id });
    this.sim.works.registerPlot(L, plot, true);
    this.game.refreshSigns?.();
    return plot;
  }

  // Lots marked out with no way to them yet (beyond a wall that's since
  // come down, say): a path to the door, and a sign.
  connect(L) {
    for (const plot of L.plots) {
      if (!plot || plot.taken || plot.paving || this.roadside(L, plot)) continue;
      const path = L.roadTo(plot);
      if (!path.length) continue;
      plot.step = path;
      const rec = (L.econ.openPlots || []).find((q) => q.id === plot.id);
      if (rec) rec.step = path;
      // (Round 148: one of the town's first lots, which it keeps no note of:
      // the path is written down by itself, or it'd be forgotten.)
      else (L.econ.paths ||= []).push(path);
      const ops = L.roadOps(path);
      if (!plot.signAt) {
        const inX = plot.door.x - DX[plot.door.rot];
        const inZ = plot.door.z - DZ[plot.door.rot];
        ops.push([inX, GROUND, inZ, B.sign, plot.door.rot]);
        plot.signAt = { x: inX, y: GROUND, z: inZ };
        if (rec) rec.signAt = plot.signAt;
        L.signs.push({ x: inX, y: GROUND, z: inZ, kind: 'plot', plot: plot.id });
      }
      this.pave(L, plot, ops);
    }
  }

  // (Round 149) A quiet day for the builders: a bit of street that runs
  // nowhere joined to the rest (looked for once, and all of them seen to).
  joinUp(L) {
    const e = L.econ;
    const works = this.sim.works;
    if (e.joined || works.active(L.settlement.id).length) return null;
    e.joined = true;
    const tiles = [...new Map(L.strays().flat().map((t) => [t[0] * 65536 + t[1], t])).values()];
    if (!tiles.length) return null;
    const ops = L.roadOps(tiles);
    for (const [x, z] of tiles) L.markRoad(x, z);
    (e.paths ||= []).push(tiles);
    const xs = tiles.map((t) => t[0]);
    const zs = tiles.map((t) => t[1]);
    return works.add({ sid: L.settlement.id, kind: 'path', blocks: ops, bounds: { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }, label: 'joining up the loose ends of the streets' });
  }

  // The builders lay a path (and put up the sign) to a lot: until it's
  // done, nothing is built there.
  pave(L, plot, ops) {
    const xs = ops.map((o) => o[0]);
    const zs = ops.map((o) => o[2]);
    const p = this.sim.works.add({ sid: L.settlement.id, kind: 'path', blocks: ops, bounds: { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }, plot: plot.id, quiet: true, label: 'a path to a new lot' });
    plot.paving = p.id;
    const rec = (L.econ.openPlots || []).find((q) => q.id === plot.id);
    if (rec) rec.paving = p.id;
    return p;
  }

  // The path's down: the lot is ready.
  paved(L, p) {
    const plot = L.plots[p.plot];
    if (plot) delete plot.paving;
    const rec = (L.econ.openPlots || []).find((q) => q.id === p.plot);
    if (rec) delete rec.paving;
  }

  // Laid out again after a reload: the streets back on the town's map.
  restore(L) {
    for (const road of [...(L.econ.streets || []), ...(L.econ.paths || [])]) {
      for (const [x, z] of road) L.markRoad(x, z);
      reachWith(L.settlement, road);
    }
  }
}

// The squares of the world map a town's streets have reached (its own
// squares from the start, and any a new street runs into).
export function reachWith(s, road) {
  const set = new Set(s.reach || []);
  const n = set.size;
  for (const [x, z] of road) set.add(Math.floor(z / REGION_D) * 10000 + Math.floor(x / REGION_W));
  if (set.size !== n) s.reach = [...set];
}
