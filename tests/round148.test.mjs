// Round 148: how towns grow, gone over. They grow at a steady pace (fewer
// births, none while they're going hungry; nobody a few coins short goes
// without while the pots are full; more hands to the fields when they're
// needed; bread from a neighbour in a famine), and are never emptied in a
// week: only so many leave at once. A place holds what it takes a while
// before it's called a town or a city, and one that's emptied is a village
// again. There's room to grow: streets run out past the edge over ground
// the builders level, winding where their people's streets wind, with lamps
// along them and lots of one size and another. New houses and taverns have
// their upper floors, and an enlarged house keeps its own. What a place is
// known for is built again grander as it grows, and one with nothing builds
// something. All of it kept, just so, in a saved world. And it's quicker.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { makeGame } from './helpers.mjs';
import { promote, growth, fade, promotionNeeds, promotionWait, TIERS, FADES, HOLD } from '../src/sim/growth.js';
import { births, canSpare, noteLeft, checkSupply } from '../src/sim/civic.js';
import { alive, stockOf, eatMeal, kitchenOf, invCount, st } from '../src/sim/econ.js';
import { grander, SPECIALTIES } from '../src/world/specialties.js';
import { FIX_WAYS } from '../src/world/quarters/index.js';
import { CURVY_STYLES, LEVEL } from '../src/world/settlement.js';
import { treeAt } from '../src/world/regiongen.js';
import { matters } from '../src/sim/agenda.js';
import { BLOCKS, B } from '../src/world/blocks.js';
import { GROUND, SURFACE } from '../src/config.js';
import { RNG } from '../src/util/rng.js';
import { GAME_VERSION, compareVersions } from '../src/version.js';
import { STEPS } from '../src/game/migrate.js';

const src = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const always = { next: () => 0.1, chance: () => true, int: (a) => a, pick: (l) => l[0], shuffle: (l) => l, float: (a) => a };
const reload = (game) => {
  const data = JSON.parse(JSON.stringify(game.serialize()));
  return new game.constructor({ seed: data.seed, renderer: game.renderer, audio: null, ui: game.ui, save: data });
};

// One world, its towns laid out as they're asked for (shared below; each
// test keeps to towns of its own).
let W = null;
function world() {
  if (W) return W;
  W = makeGame(12345, { learned: true, wg: 10 });
  W.day = 30;
  return W;
}
const places = (g, type) => g.world.ow.settlements.filter((s) => s.type === type && !s.haven && !s.empire && s.condition !== 'abandoned');
let used = 0;
const next = (g, type, ok = () => true) => {
  for (const s of places(g, type).slice(used % 7)) {
    if (s.testUsed || !ok(s)) continue;
    s.testUsed = true;
    used++;
    return g.sim.layoutOf(s.id);
  }
  return null;
};
const rich = (L) => {
  L.econ.treasury = 9000;
  Object.assign(stockOf(L), { wood: 300, stone: 300 });
  L.econ.famineDays = 0;
  L.econ.lean = 0;
};
const finishAll = (g, L) => {
  for (const p of g.sim.works.projects) if (!p.done && p.sid === L.settlement.id) g.sim.works.finishNow(L, p);
};

test('there is room to grow: nearly every place can lay streets, out past its edge, on dry ground nobody else uses', () => {
  const g = world();
  const R = g.sim.roads;
  let none = 0;
  let far = 0;
  let n = 0;
  for (const s of g.world.ow.settlements.filter((o) => !o.haven && o.condition !== 'abandoned').filter((o, i) => i % 5 === 0)) {
    const L = g.sim.layoutOf(s.id);
    R.lookOut(L);
    const plan = R.planStreet(L, L.lotSize('house_m'));
    n++;
    if (!plan) {
      none++;
      continue;
    }
    const b = L.bounds;
    for (const [x, z] of [...plan.road, ...plan.lots.flatMap((q) => [[q.x0, q.z0], [q.x1, q.z1]])]) {
      const c = L.col(x, z);
      assert.ok(c.water < 0, `${s.name}: dry`);
      if (L.inside(x, z)) continue;
      assert.ok(Math.abs(c.h - SURFACE) <= LEVEL, `${s.name}: near enough level`);
      assert.ok(!L.keepOff(x, z), `${s.name}: nobody else's`);
      const other = g.world.ow.settlementAt(x, z);
      assert.ok(!other || other === s);
      if (Math.max(b.x0 - x, x - b.x1, b.z0 - z, z - b.z1) > 9) far++;
    }
    assert.ok(plan.lots.length >= 1 && plan.lots.every((q) => q.step.length >= 1), 'each a doorstep back from it');
  }
  assert.ok(none <= n * 0.1, `${none} of ${n} with no room for a street`);
  assert.ok(far > 20, 'further than the ground a town was founded on');
});

test('every lot planned along a street is there to build on once the street\'s laid', () => {
  const g = makeGame(7, { learned: true });
  const R = g.sim.roads;
  let n = 0;
  for (const s of g.world.ow.settlements.filter((o) => !o.haven && o.condition !== 'abandoned').filter((o, i) => i % 5 === 0)) {
    const L = g.sim.layoutOf(s.id);
    R.lookOut(L);
    const plan = R.planStreet(L, L.lotSize('house_m'));
    if (!plan) continue;
    const before = L.plots.length;
    g.sim.works.finishNow(L, R.startStreet(L, plan));
    assert.equal(L.plots.length - before, plan.lots.length, s.name);
    n += plan.lots.length;
  }
  assert.ok(n >= 5, `${n} lots`);
});

test('rough ground is made level, dips and rises both, and whole trees come down', () => {
  const g = world();
  let up = 0;
  let down = 0;
  let felled = 0;
  for (const s of places(g, 'village').slice(0, 14)) {
    const L = g.sim.layoutOf(s.id);
    const b = L.bounds;
    for (let z = b.z0 - 26; z < b.z1 + 26; z += 1) {
      for (let x = b.x1 + 9; x < b.x1 + 26; x += 1) {
        const c = L.col(x, z);
        if (c.water >= 0 || Math.abs(c.h - SURFACE) > LEVEL) continue;
        const ops = L.levelOps(x, z, B.grass);
        if (c.h === SURFACE) assert.equal(ops.length, 0);
        else {
          const top = ops[ops.length - 1];
          assert.deepEqual([top[1], top[3]], [SURFACE, B.grass]);
          if (c.h > SURFACE) {
            up++;
            assert.ok(ops.some((o) => o[1] === c.h && o[3] === B.air && o[5] === 'dig'), 'dug down');
          } else {
            down++;
            assert.ok(ops.filter((o) => o[3] === B.dirt).length === SURFACE - 1 - c.h, 'filled');
          }
        }
        const t = treeAt(g.world.terrain, c, g.world.seed);
        if (t && felled < 40) {
          const cut = L.fellOps([[x, z]]);
          assert.ok(t.cells.every(([dx, dy, dz]) => cut.some((o) => o[0] === x + dx && o[1] === t.baseY + dy && o[2] === z + dz && o[3] === B.air)), 'crown and all');
          felled++;
        }
      }
    }
  }
  assert.ok(up > 20 && down >= 0 && felled > 5, `${up} rises, ${down} dips, ${felled} trees`);
  // (The tree it says is there is the tree that grows there.)
  const L = g.sim.layoutOf(places(g, 'village')[0].id);
  let seen = 0;
  for (let rx = -2; rx <= 2 && seen < 5; rx++) {
    const r = g.world.loadRegion(L.settlement.cx + rx, L.settlement.cz + 2);
    if (!r) continue;
    for (let z = r.z0 + 4; z < r.z0 + 30; z++) {
      for (let x = r.x0 + 4; x < r.x0 + 60; x++) {
        const ctx = g.world.terrain.context(r.x0 - 4, r.z0 - 4, r.x0 + 68, r.z0 + 40);
        const c = g.world.terrain.column(x, z, ctx, {});
        const t = treeAt(g.world.terrain, c, g.world.seed);
        if (!t || seen >= 5) continue;
        const [, dy, , id] = t.cells[t.cells.length - 1];
        if (BLOCKS[id].opaque) {
          assert.equal(g.world.getBlock(x, t.baseY + dy, z), id);
          seen++;
        }
      }
      if (seen >= 5) break;
    }
  }
});

test('new streets have lamps, lots of more than one size, and wind where their people\'s streets do', () => {
  const g = world();
  const R = g.sim.roads;
  let lamps = 0;
  const sizes = new Set();
  let bent = 0;
  let straight = 0;
  for (const s of g.world.ow.settlements.filter((o) => !o.haven && o.condition === 'normal' && !o.empire).slice(0, 34)) {
    const L = g.sim.layoutOf(s.id);
    R.lookOut(L);
    const plan = R.planStreet(L);
    if (!plan) continue;
    const l = R.lampsAlong(L, plan.road, plan.lots);
    lamps += l.length;
    for (const q of l) {
      assert.ok(!plan.road.some(([x, z]) => x === q.x && z === q.z), 'not in the road');
      assert.ok(!plan.lots.some((o) => q.x >= o.x0 && q.x <= o.x1 && q.z >= o.z0 && q.z <= o.z1), 'nor on a lot');
      assert.ok(!plan.lots.some((o) => o.step.some(([x, z]) => Math.abs(x - q.x) + Math.abs(z - q.z) <= 1)), 'nor in the way of a door');
    }
    for (const q of plan.lots) sizes.add(`${q.x1 - q.x0 + 1}x${q.z1 - q.z0 + 1}`);
    const [dx] = plan.dir;
    const across = new Set(plan.road.map(([x, z]) => (dx ? z : x))).size;
    if (CURVY_STYLES.has(s.style)) bent += across > 2 ? 1 : 0;
    else {
      straight++;
      assert.equal(across, 2, `${s.name}: straight, two wide`);
    }
  }
  assert.ok(lamps > 20, `${lamps} lamps`);
  assert.ok(sizes.size >= 4, [...sizes].join(' '));
  assert.ok(bent >= 3 && straight >= 3, `${bent} winding, ${straight} straight`);
});

test('what can\'t be paid for just now is passed over, not in the way of the rest, nor forgotten', () => {
  const g = world();
  const L = next(g, 'village');
  const R = g.sim.roads;
  rich(L);
  L.econ.noRoom = null;
  for (let d = 30; d < 40 && R.openLots(L).length < 2; d++) {
    R.daily(L, d);
    finishAll(g, L);
  }
  assert.ok(R.openLots(L).length, 'a lot to build on');
  L.econ.buildQueue = [{ kind: 'build', type: 'house_m', cost: 99999, day: 30 }, { kind: 'build', type: 'house_s', cost: 10, day: 30 }];
  const n = L.buildings.length;
  R.startWaiting(L);
  assert.equal(L.buildings.length, n + 1, 'the one behind it started');
  assert.deepEqual(L.econ.buildQueue.map((q) => q.cost), [99999], 'and the other still waits');
  // Short of timber: kept, too.
  L.econ.buildQueue = [{ kind: 'build', type: 'house_m', cost: 10, day: 30 }];
  stockOf(L).wood = 0;
  R.startWaiting(L);
  assert.equal(L.econ.buildQueue.length, 1);
});

test('an enlarged house keeps its upper floor, with room to stand in it; one built before is planned as it stands, and put right', () => {
  const g = world();
  let b = null;
  let L = null;
  for (const s of [...places(g, 'town'), ...places(g, 'city')]) {
    L = g.sim.layoutOf(s.id);
    b = L.buildings.find((q) => q.type === 'house_m' && q.storeys === 2 && L.expansionBounds(q));
    if (b) break;
  }
  assert.ok(b, 'a house of two storeys with room to grow');
  const nb = L.expansionBounds(b);
  // As it was: the walls two high, the floor above in under the roof.
  const old = L.rebuildPlan(b, nb, 1);
  assert.equal(old.bld.tall, 2);
  const plan = L.rebuildPlan(b, nb, 1, true);
  assert.equal(plan.bld.tall, 5);
  assert.equal(plan.bld.storeys, 2);
  const at = new Map(plan.list.map((e) => [`${e[0]},${e[1]},${e[2]}`, e[3]]));
  assert.ok(plan.bld.upBeds.length, 'beds up there');
  for (const q of plan.bld.upBeds.filter((o) => o.access)) {
    for (const dy of [0, 1]) assert.ok(!BLOCKS[at.get(`${q.access.x},${q.y + dy},${q.access.z}`) ?? B.air].solid, 'headroom beside each');
    assert.ok(plan.bld.beds.includes(q), 'and counted');
  }
  // One enlarged before this version: done over by the builders, in time.
  const works = g.sim.works;
  works.projects = works.projects.filter((p) => p.sid !== L.settlement.id);
  works.finish(L, { kind: 'expand', sid: L.settlement.id, bid: b.id, bounds: nb, rev: 1, id: 9001 }, old, true);
  assert.equal(b.planRef.up, undefined);
  const p = works.putRight(L);
  assert.ok(p && p.up && /upper floor/.test(p.label));
  works.finishNow(L, p);
  assert.ok(b.tall === 5 && b.storeys === 2 && b.planRef.up);
  assert.equal(works.putRight(L), null, 'once');
});

test('new houses often have two storeys, and a town\'s new tavern rooms to let upstairs', () => {
  const g = world();
  const L = next(g, 'town');
  const plot = { id: 77, x0: L.bounds.x0 - 24, z0: L.bounds.z0, x1: L.bounds.x0 - 14, z1: L.bounds.z0 + 6, door: { x: L.bounds.x0 - 19, z: L.bounds.z0 + 6, rot: 0 }, outside: { x: L.bounds.x0 - 19, z: L.bounds.z0 + 7 } };
  let two = 0;
  for (let i = 0; i < 100; i++) two += L.storeysFor('house_m', { id: i, x0: i * 3 }) === 2 ? 1 : 0;
  assert.ok(two > 35 && two < 75, `${two} in a hundred`);
  assert.equal(L.storeysFor('smithy', plot), 1);
  assert.equal(L.storeysFor('tavern', plot), 2);
  const plan = L.typedBlueprint(plot, 'tavern', L.buildings.length, g.sim.works.extraOf({ up: true }));
  assert.ok(plan.bld.lodging && plan.bld.lodging.length >= 2, 'rooms to let');
  const v = next(g, 'village');
  assert.equal(v.storeysFor('tavern', plot), 1, 'a village\'s has none');
});

test('nobody\'s given a child while they go hungry; and only so many can leave a place at once', () => {
  const g = world();
  const L = next(g, 'town');
  const saga = g.sim.saga;
  g.sim.saga = null;
  try {
    for (const r of L.npcs) r.children = [];
    for (const r of L.npcs) r.hungry = 1;
    assert.equal(births(g.sim, L, 30, always).length, 0, 'none in a hungry house');
    for (const r of L.npcs) r.hungry = 0;
    L.econ.famineDays = 4;
    assert.equal(births(g.sim, L, 30, always).length, 0, 'nor in a famine');
    L.econ.famineDays = 0;
    assert.ok(births(g.sim, L, 30, always).length > 0);
  } finally {
    g.sim.saga = saga;
  }
  L.econ.left = [];
  const n = L.npcs.filter((r) => alive(r) && !r.migrated && !r.visitor).length;
  const most = canSpare(L, 30);
  assert.ok(most <= Math.floor(n * 0.2) && most >= 1, `${most} of ${n}`);
  noteLeft(L, 30, most);
  assert.ok(canSpare(L, 31) <= Math.floor(most * 0.2) + 1, 'no more for now');
  assert.ok(canSpare(L, 45) >= 1, 'but in time');
  // A handful are never talked into leaving the place empty.
  const v = next(g, 'village');
  v.econ.left = [];
  v.npcs.filter((r) => alive(r)).slice(8).forEach((r) => { r.migrated = true; });
  assert.equal(canSpare(v, 30), 0);
});

test('a few coins short, and the pots full: they\'re fed; and a hungry town sends more hands to the fields', () => {
  const g = world();
  const L = next(g, 'town', (s) => !!kitchenOf(g.sim.layoutOf(s.id)));
  const k = kitchenOf(L);
  st.add(k.store, 'gruel', 9);
  const r = L.npcs.find((q) => alive(q) && q.age === 'adult' && !q.away);
  L.econ.pantry[r.home] = {};
  Object.assign(r, { coins: 1, inv: [], fed: 0, hungry: 1, missed: 0 });
  for (const q of L.npcs) if (q.household === r.household) q.coins = 0;
  r.coins = 1;
  const m = eatMeal(L, r, 'home', 30, new RNG(1), 720);
  assert.ok(m.item && r.fed === 1, 'a plain bowl');
  assert.equal(r.coins, 0, 'for what they had');
  // More hands.
  const adults = L.npcs.filter((q) => alive(q) && q.age === 'adult' && !q.away);
  for (const q of adults) if (['farmer', 'fisher', 'trapper'].includes(q.job)) q.job = 'laborer';
  adults[0].job = 'farmer';
  if (!adults.some((q) => q.job === 'builder')) adults[1].job = 'builder';
  for (const q of L.npcs) q.hungry = 1;
  const before = adults.filter((q) => ['farmer', 'fisher', 'trapper'].includes(q.job)).length;
  for (let d = 30; d < 44; d += 2) checkSupply(g.sim, L, d);
  assert.ok(adults.filter((q) => ['farmer', 'fisher', 'trapper'].includes(q.job)).length > before);
});

test('a starving place is sent bread by a neighbour that can spare it', () => {
  const g = world();
  const L = next(g, 'village', (s) => g.sim.layoutOf(s.id).npcs.length >= 10);
  const T = next(g, 'town');
  const H = g.sim.hardship;
  const keep = H.refuge;
  H.refuge = () => T;
  T.econ.treasury = 900;
  L.econ.famineDays = 6;
  for (const r of L.npcs) r.hungry = 2;
  try {
    const out = H.daily(L, 60);
    assert.ok(out && out.aid >= 2, JSON.stringify(out));
    assert.ok(T.econ.treasury < 900);
    assert.ok(L.npcs.some((r) => invCount(r.inv || [], 'bread') > 0));
    assert.ok(L.econ.ledger.some((n) => /cart of bread/.test(n.text)));
  } finally {
    H.refuge = keep;
  }
});

test('a place holds what it takes a while before it goes up a size; one that empties goes down again; its hall called what it is', () => {
  const g = world();
  const L = next(g, 'village', (s) => g.sim.layoutOf(s.id).buildings.some((b) => b.type === 'townhall') && g.sim.layoutOf(s.id).npcs.filter(alive).length >= 14);
  assert.ok(L);
  const s = L.settlement;
  const keep = { ...TIERS.village };
  Object.assign(TIERS.village, { pop: 5, buildings: 3, treasury: 0, needs: [] });
  try {
    assert.deepEqual(promotionNeeds(g.sim, L), []);
    let day = 60;
    const from = day;
    for (; day < from + 30 && s.type === 'village'; day++) {
      L.econ.treasury = 0;
      growth(g.sim, L, day);
      finishAll(g, L);
    }
    assert.equal(s.type, 'town');
    assert.ok(day - from >= HOLD, `after ${day - from} days`);
    assert.equal(promotionWait(L, day), HOLD, 'begun afresh for the next');
    const hall = L.buildings.find((b) => b.type === 'townhall');
    assert.notEqual(hall.name, 'Village Hall');
    // Emptied, for weeks.
    L.npcs.filter((r) => alive(r)).slice(6).forEach((r) => { r.migrated = true; });
    assert.equal(fade(g.sim, L, day), null, 'not at once');
    assert.equal(fade(g.sim, L, day + FADES.town.days - 1), null);
    assert.equal(fade(g.sim, L, day + FADES.town.days), 'village');
    assert.equal(s.type, 'village');
    assert.equal(hall.name, 'Village Hall');
  } finally {
    Object.assign(TIERS.village, keep);
  }
});

test('stores full of timber and none of stone: some of the one goes for the other', () => {
  const g = world();
  const L = next(g, 'village');
  L.econ.treasury = 0;
  delete L.econ.boughtDay;
  Object.assign(stockOf(L), { wood: 280, stone: 3 });
  growth(g.sim, L, 90);
  assert.ok(stockOf(L).stone >= 30 && stockOf(L).wood < 280, JSON.stringify(stockOf(L)));
});

test('a town builds something to be known for, and builds it again grander as it grows: all of it within reach', () => {
  const g = world();
  const C = g.sim.cities;
  let made = 0;
  let grew = 0;
  const bad = [];
  FIX_WAYS.seen = (L, q, ways) => {
    if (ways.missing.length) bad.push(`${L.settlement.name} ${q.k}`);
  };
  try {
    for (const type of ['village', 'town']) {
      for (let k = 0; k < 3; k++) {
        const L = next(g, type);
        promote(g.sim, L, type === 'village' ? 'town' : 'city', 60);
        for (let j = 0; j < 3; j++) {
          rich(L);
          C.qs(L).plan = null;
          const plan = C.planFor(L, 60);
          if (!plan) break;
          const n = L.quarters ? L.quarters.length : 0;
          const was = plan.up ? L.quarters[plan.i].form : null;
          const p = C.commission(L, plan, 60);
          assert.ok(p, C.shortFor(L, plan).join());
          assert.ok(L.econ.treasury <= 9000 - plan.cost, 'paid for');
          assert.equal((L.quarters || []).length, n, 'only drawn up, as yet');
          if (plan.up) assert.ok(C.shut(L, plan.i), 'shut while it\'s built');
          if (plan.up) assert.equal(C.trouble(L, { type: 'games' }, plan.i), 'works');
          g.sim.works.finishNow(L, p);
          const q = L.quarters[plan.i];
          assert.ok(q.k === plan.spec.k && q.form === plan.spec.form && q.i === plan.i);
          assert.ok(L.spots.some((o) => o.q === plan.i), 'places for people in it');
          if (plan.up) {
            grew++;
            assert.notEqual(q.form, was);
            assert.equal(L.quarters.length, n);
          } else {
            made++;
            assert.equal(L.quarters.length, n + 1);
          }
        }
      }
    }
  } finally {
    FIX_WAYS.seen = null;
  }
  assert.deepEqual(bad, []);
  assert.ok(made >= 3 && grew >= 1, `${made} built, ${grew} built again`);
  // As grand as it gets: no more.
  const any = Object.keys(SPECIALTIES).find((k) => SPECIALTIES[k].forms.city);
  assert.equal(grander({ k: any, form: SPECIALTIES[any].forms.city.key, size: 'city', f: [], v: 1 }, 'city'), null);
});

test('a new outer wall goes round what\'s built out past the edge, not through it', () => {
  const g = world();
  for (const s of g.world.ow.settlements.filter((o) => g.world.layouts.has(o.id) && !o.haven)) {
    const L = g.sim.layoutOf(s.id);
    for (const q of (L.quarters || []).filter((o) => !L.inside(o.x0, o.z0) || !L.inside(o.x1, o.z1))) {
      // (Drawn on purpose straight across it.)
      const cz = Math.floor((q.z0 + q.z1) / 2);
      const plan = L.outerWallPlan({ x0: Math.min(L.bounds.x0, q.x0) - 4, x1: Math.max(L.bounds.x1, q.x1) + 4, z0: Math.min(L.bounds.z0, cz), z1: cz });
      assert.ok(!plan.tiles.some(([x, z]) => x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1), `${s.name} ${q.k}`);
    }
  }
});

test('in a town that\'s yours to govern, it\'s put to the council', () => {
  const g = world();
  const o = g.sim.office;
  const L = next(g, 'town', (s) => s.condition !== 'poor');
  promote(g.sim, L, 'city', 60);
  const T = o.install(L, o.pid(), g.playerName, 'election', g.day);
  T.budget.works = 1;
  rich(L);
  assert.equal(g.sim.cities.consider(L, 60), null, 'not done over your head');
  const m = matters(g.sim, L, T, g.day).find((q) => q.key.startsWith('great:'));
  assert.ok(m && /^Build /.test(m.title), m && m.title);
  const words = o.apply(L, T, m.opts[0].fx, g.day);
  assert.ok(/commissioned/.test(words), words);
  assert.ok(g.sim.works.active(L.settlement.id).some((p) => p.kind === 'quarter'));
});

test('a grown town comes back from a save just as it was: streets, storeys, great places and all', () => {
  const g = makeGame(777, { learned: true, wg: 10 });
  const list = [...places(g, 'village').slice(0, 2), ...places(g, 'town').slice(0, 2)];
  for (const s of list) {
    const L = g.sim.layoutOf(s.id);
    promote(g.sim, L, s.type === 'village' ? 'town' : 'city', 8);
    for (let d = 8; d < 50; d++) {
      rich(L);
      g.day = d;
      g.sim.roads.daily(L, d);
      growth(g.sim, L, d);
      finishAll(g, L);
    }
  }
  // (And a house or two, whether they're wanted or not.)
  for (const s of list) {
    const L = g.sim.layoutOf(s.id);
    for (let k = 0; k < 3; k++) {
      rich(L);
      g.sim.works.startBuilding(L, 'house_m');
      finishAll(g, L);
    }
  }
  assert.ok(list.some((s) => g.sim.layoutOf(s.id).buildings.some((b) => b.planRef && b.planRef.up)), 'something built with a floor over it');
  const sig = (G) => list.map((s) => {
    const L = G.sim.layoutOf(s.id);
    return [L.settlement.type, (L.quarters || []).map((q) => [q.k, q.form, q.x0, q.z0, q.seats.length, q.fx.length].join()).join('|'),
      L.buildings.map((b) => [b.type, b.name, b.x0, b.z0, b.x1, b.z1, b.storeys || 1, b.tall, b.beds.length].join()).join('|'), L.outRoads ? L.outRoads.size : 0];
  });
  const g2 = reload(g);
  assert.deepEqual(sig(g2), sig(g));
  // And every wall of what's grown stands where its plan has it.
  for (const s of list) {
    const L = g2.sim.layoutOf(s.id);
    for (const b of L.buildings.filter((q) => q.planRef).slice(0, 6)) {
      for (const [x, z] of [[b.x0, b.z0], [b.x1, b.z1]]) {
        const r = g2.world.loadRegion(Math.floor(x / 64), Math.floor(z / 36));
        g2.sim.applyPending(r);
      }
      assert.equal(g2.sim.works.damageOf(L, b).length, 0, `${s.name}: ${b.type}`);
    }
  }
});

test('nothing said of a town reads wrong: no family without a name', () => {
  const t = src('src/sim/sim.js');
  assert.ok(/'A family'} paid/.test(t) && !/b\.family \|\| 'a'\} family/.test(t));
  assert.ok(/hallName\(npc\)/.test(src('src/game/dialogue.js')), 'the hall called what its sign says');
});

test('quicker: what a town laid out is kept, and one with no room doesn\'t look again every day', () => {
  const g = world();
  const E = g.sim.events;
  const L = g.sim.layoutOf(places(g, 'city')[0].id);
  const p = L.plaza;
  E.laid(L, p.cx, p.cz);
  const t0 = performance.now();
  for (let k = 0; k < 40; k++) {
    g.sim.simNow = 5000 + k * 60;
    E.findSite(L, 'feast');
  }
  g.sim.simNow = null;
  assert.ok(performance.now() - t0 < 4000, `${Math.round(performance.now() - t0)}ms`);
  assert.ok(/lately && day - lately\.day < 7/.test(src('src/sim/roads.js')));
});

test('version 1.48.0, its migration, and the README', () => {
  assert.ok(compareVersions('1.48.0', GAME_VERSION) <= 0);
  const step = STEPS.find((s) => s.to === '1.48.0');
  assert.ok(step && step.game && step.town);
  const log = [];
  step.game({}, log);
  assert.ok(/steadily/.test(log[0]));
  const L = { econ: { cramped: { house_m: 3 }, noRoom: { day: 2 } } };
  step.town(L);
  assert.deepEqual(L.econ, {});
  const readme = src('README.md');
  const at = readme.indexOf('## Round 148');
  assert.ok(at > 0 && at < readme.indexOf('## Command console'));
});
