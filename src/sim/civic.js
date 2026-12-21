// Keeping a settlement going: a town left without guards asks someone able
// to take up the spear, and if nobody can, its people pack up and move to
// another settlement (their own civilization's if possible).
import { alive, ledger, setOverride, DAY, CHILDHOOD, ADULTHOOD } from './econ.js';
import { retrain, availOf, makeSchedules, makeChild, makeNomadBand, JOBS } from '../entities/npcgen.js';
import { initRec } from './econ.js';
import { RNG, hash4 } from '../util/rng.js';

export function deserted(s) {
  return s.condition === 'abandoned' || !!s.deserted;
}

function residents(L) {
  return L.npcs.filter((r) => alive(r) && !r.migrated && !r.visitor);
}

// (Round 148) How many more could leave a town just now, of their own accord
// and all together (families driven out by hunger, a crowd that's had
// enough of its council): a fifth of its people in any ten days, and never
// so many that fewer than eight are left to keep it going. Nine at a time
// could go before, however small the place: a hungry week could empty a
// village.
const CORE = 8;
export function canSpare(L, day) {
  const e = L.econ;
  const n = residents(L).length;
  e.left = (e.left || []).filter((q) => day - q[0] < 10);
  const gone = e.left.reduce((a, q) => a + q[1], 0);
  return Math.max(0, Math.min(Math.floor((n + gone) * 0.2) - gone, n - CORE));
}
export function noteLeft(L, day, n) {
  (L.econ.left ||= []).push([day, n]);
}

// Daily: make sure someone guards the town.
export function checkWatch(sim, L, day, rng) {
  const s = L.settlement;
  if (deserted(s)) return null;
  const people = residents(L);
  if (!people.length) return null;
  if (people.some((r) => r.job === 'guard') || sim.playerGuard(s.id)) return null;
  let able = people.filter((r) => r.age === 'adult' && !r.away && r.job !== 'mayor');
  // The mayor serves only if there's truly no one else.
  if (!able.length) able = people.filter((r) => r.age === 'adult' && !r.away);
  if (able.length) {
    able.sort((a, b) => b.personality.bravery - a.personality.bravery);
    const pick = able[Math.floor(rng.next() * Math.min(3, able.length))];
    const old = pick.job;
    retrain(L, pick, 'guard', new RNG(hash4(pick.idx, day, 0x6a4d)));
    const e = pick.ent;
    if (e && !e.dead) {
      e.look = pick.look;
      e.maxHp = pick.maxHp;
      e.hp = Math.max(e.hp, pick.hp);
      e.activity = null;
    }
    ledger(L, day, `With no one left to keep the peace, ${pick.name.first} ${pick.name.last} (${old === 'retired' ? 'retired' : `once a ${old}`}) joined the watch.`);
    if (sim.game.active.has(s.id)) sim.game.ui.msg(`${pick.name.first} of ${s.name} has become the town's guard.`, '#e8e0a0');
    return { guard: pick };
  }
  return migrate(sim, L, day);
}

// Nobody can defend the place: everyone leaves for another settlement.
export function migrate(sim, L, day) {
  const s = L.settlement;
  const ow = sim.game.world.ow;
  const others = ow.settlements.filter((o) => o.id !== s.id && !deserted(o));
  if (!others.length) return null;
  const dist = (o) => Math.hypot(o.cx - s.cx, o.cz - s.cz);
  others.sort((a, b) => (a.civ === s.civ ? 0 : 20) + dist(a) - ((b.civ === s.civ ? 0 : 20) + dist(b)));
  const to = others[0];
  const T = sim.game.world.getLayout(to);
  const people = residents(L);
  const rng = new RNG(hash4(s.seed, day, 0x3176));
  const moved = adoptAll(T, people, rng, s);
  const now = day * DAY + (sim.game.minute || 0);
  // They arrive after the journey.
  for (const n of moved) {
    n.away = true;
    sim.careers.returning.push({ sid: to.id, idx: n.idx, at: now + Math.round(dist(to) * 25) + 60 });
  }
  for (const r of people) {
    r.migrated = `s${to.id}`;
    if (r.ent && !r.ent.dead) {
      // Walk out of town with their belongings.
      r.leaving = true;
      setOverride(r, now, now + 600, 'travel', { place: 'road' });
      r.ent.activity = null;
    } else r.away = true;
  }
  s.deserted = true;
  L.econ.deserted = day;
  ledger(L, day, `With no guards and no one fit to serve, the people of ${s.name} left for ${to.name}.`);
  ledger(T, day, `${moved.length} people arrived from ${s.name}, which has been deserted.`);
  sim.game.ui.msg(`The people of ${s.name} are abandoning their home for ${to.name}.`, '#ffb080');
  sim.deserted.add(s.id);
  return { to, moved };
}

// A few people move from one town to another (lent guards, settlers).
export function relocate(sim, L, people, T, why) {
  const day = sim.game.day;
  const rng = new RNG(hash4(L.settlement.seed, day, people.length, 0x7e1));
  const moved = adoptAll(T, people, rng, L.settlement);
  const now = day * DAY + (sim.game.minute || 0);
  const dist = Math.hypot(T.settlement.cx - L.settlement.cx, T.settlement.cz - L.settlement.cz);
  for (const n of moved) {
    n.away = true;
    sim.careers.returning.push({ sid: T.settlement.id, idx: n.idx, at: now + Math.round(dist * 25) + 60 });
  }
  for (const r of people) {
    r.migrated = `s${T.settlement.id}`;
    if (r.ent && !r.ent.dead) {
      r.leaving = true;
      setOverride(r, now, now + 600, 'travel', { place: 'road' });
      r.ent.activity = null;
    } else r.away = true;
  }
  ledger(T, day, `${moved.map((n) => n.name.first).join(', ')} ${moved.length > 1 ? 'are' : 'is'} coming from ${L.settlement.name} (${why}).`);
  return moved;
}

// New arrivals get records in their new town: families stay together in a
// house with room for them, and everyone finds work they can do there.
function adoptAll(T, people, rng, from) {
  const map = new Map();
  const out = [];
  const byHouse = new Map();
  for (const r of people) {
    const k = r.home ?? `x${r.idx}`;
    if (!byHouse.has(k)) byHouse.set(k, []);
    byHouse.get(k).push(r);
  }
  const avail = availOf(T);
  for (const fam of byHouse.values()) {
    const used = (b) => T.npcs.filter((o) => o.home === b.id && alive(o) && !o.migrated).length;
    const famHouse = T.buildings.find((b) => b.residential && b.beds.length - used(b) >= fam.length);
    for (const r of fam) {
      // Families stay together where there's room, or squeeze in wherever a bed is free.
      const house = famHouse || T.buildings.find((b) => b.residential && b.beds.length > used(b));
      const bed = house ? used(house) : 0;
      const { ent, ...data } = r;
      void ent;
      const n = JSON.parse(JSON.stringify(data));
      n.idx = T.npcs.length;
      // (Round 140: theirs now, by the new town's reckoning, as every other
      // way in has it: it was left as the old town's.)
      n.sid = T.settlement.id;
      n.id = `${T.settlement.id}:${n.idx}`;
      n.home = house ? house.id : null;
      n.bed = bed;
      n.household = `m${from.id}:${r.household}`;
      n.friends = [];
      // (Round 136) What they thought of the folk back there, what they were
      // after there, and their part in its quarrels, left behind with them
      // (their memories go with them, without the names they pointed at).
      n.op = r.op ? Object.fromEntries(Object.entries(r.op).filter(([k]) => k.startsWith('p:'))) : undefined;
      n.amb = undefined;
      n.seek = undefined;
      delete n.strike;
      for (const m of n.mem || []) if (m.w && m.w.startsWith('n:')) delete m.w;
      n.away = false;
      n.leaving = false;
      n.override = null;
      n.trip = null;
      n.visit = null;
      n.snares = [];
      n.grief = [];
      n.from = from.id;
      n.arrived = true;
      if (n.job !== 'child' && n.job !== 'retired' && !T.hasWorkplaceFor(n.job)) {
        n.job = ['laborer', 'farmer', 'fisher', 'trapper'].find((j) => T.hasWorkplaceFor(j)) || 'retired';
      }
      n.work = T.assignWork(n, rng);
      n.schedule = makeSchedules(n, rng.fork(n.idx + 7), avail);
      map.set(r.idx, n.idx);
      T.npcs.push(n);
      out.push(n);
    }
  }
  // Family ties carry over to the new records.
  for (const n of out) {
    n.partner = n.partner !== null && n.partner !== undefined && map.has(n.partner) ? map.get(n.partner) : null;
    n.children = (n.children || []).filter((i) => map.has(i)).map((i) => map.get(i));
    n.parents = (n.parents || []).filter((i) => map.has(i)).map((i) => map.get(i));
  }
  return out;
}

// ------------------------------------------------------------ supply chains
// Trades depend on each other: the kitchen needs hunters, farmers or
// fishers; the smithy needs ore; the bakery needs wheat; the carpenter
// needs timber; the tavern needs a cook. A town missing a link hires
// someone into it, and puts up a building it lacks when it can pay.
const LINKS = [
  { who: ['cook', 'innkeeper'], needs: ['farmer', 'trapper', 'fisher'], why: 'the kitchen needs food' },
  { who: ['blacksmith'], needs: ['miner'], why: 'the smithy needs ore' },
  { who: ['baker'], needs: ['farmer'], why: 'the bakery needs wheat' },
  { who: ['carpenter'], needs: ['lumberjack'], why: 'the workshop needs timber' },
  { who: ['tailor'], needs: ['trapper'], why: 'the tailor needs hides' },
  { who: ['innkeeper', 'barkeep'], needs: ['cook'], why: 'the tavern needs a cook' },
];
const BUILD_COST = { tavern: 180, smithy: 150, bakery: 120, workshop: 120 };
const WORKERS = { tavern: 'cook', smithy: 'blacksmith', bakery: 'baker', workshop: 'carpenter', shop: 'merchant', library: 'scholar', study: 'researcher', tailor: 'tailor', temple: 'priest', herbalist: 'herbalist',
  windmill: 'miller', glassworks: 'glassblower', sporehouse: 'sporewright', pearlhouse: 'pearldiver' };
// People least missed when they change trade.
const SPARE = ['laborer', 'beggar', 'farmer', 'lumberjack', 'fisher', 'trapper', 'merchant', 'noble'];

const FOOD = ['farmer', 'trapper', 'fisher'];

// (`keep`: trades not to be robbed for it.)
function hireInto(sim, L, job, day, why, keep = []) {
  // (Nobody takes up a trade the realm doesn't know yet.)
  if (sim.tech && !sim.tech.allows(L.settlement, 'job', job)) return null;
  const people = residents(L).filter((r) => r.age === 'adult' && !r.away && !r.hired);
  const count = (j) => people.filter((r) => r.job === j).length;
  const cand = people.filter((r) => {
    const k = SPARE.indexOf(r.job);
    if (k < 0 || keep.includes(r.job)) return false;
    if (r.job === 'farmer' && count('farmer') <= 2) return false;
    if (['lumberjack', 'fisher', 'trapper', 'merchant'].includes(r.job) && count(r.job) <= 1) return false;
    return r.job !== job;
  }).sort((a, b) => SPARE.indexOf(a.job) - SPARE.indexOf(b.job) || (b.skills?.building || 0) - (a.skills?.building || 0));
  const pick = cand[0];
  if (!pick) return null;
  const old = pick.job;
  retrain(L, pick, job, new RNG(hash4(pick.idx, day, job.length, 0x51f)));
  const e = pick.ent;
  if (e && !e.dead) {
    e.look = pick.look;
    e.activity = null;
  }
  ledger(L, day, `${pick.name.first} ${pick.name.last} gave up being a ${old} to work as a ${job}: ${why}.`);
  return pick;
}

export function checkSupply(sim, L, day) {
  const s = L.settlement;
  if (deserted(s) || !L.econ) return null;
  const e = L.econ;
  if (e.supplyDay !== undefined && day - e.supplyDay < 2) return null;
  e.supplyDay = day;
  const people = residents(L);
  const has = (j) => people.some((r) => r.job === j);
  const can = (j) => L.hasWorkplaceFor(j);
  // A building standing empty for want of hands comes first.
  if (e.hands) {
    if (has(e.hands) || !L.buildings.some((b) => WORKERS[b.type] === e.hands && !b.underConstruction)) e.hands = null;
    else {
      const r = hireInto(sim, L, e.hands, day, 'at last someone could be spared');
      if (r) {
        const job = e.hands;
        e.hands = null;
        return { hired: r, job };
      }
    }
  }
  // Missing links in the chain: hire one person per check.
  for (const link of LINKS) {
    if (!link.who.some(has) || link.needs.some(has)) continue;
    const job = link.needs.find(can);
    // (Nobody to spare: the rest of the town's needs still get looked at.)
    const r = job ? hireInto(sim, L, job, day, link.why) : null;
    if (r) return { hired: r, job };
  }
  // (Round 148) Going hungry, day after day: another pair of hands to the
  // fields, the water or the woods, whichever has the fewest (up to a third
  // or so of the town).
  const about = people.filter((r) => !r.away);
  const hungry = about.filter((r) => (r.hungry || 0) >= 1).length;
  e.lean = hungry > about.length * 0.08 ? Math.min(6, (e.lean || 0) + 1) : Math.max(0, (e.lean || 0) - 1);
  if (e.lean >= 2) {
    const n = (j) => about.filter((r) => r.job === j).length;
    const food = FOOD.reduce((a, j) => a + n(j), 0);
    const job = food < about.filter((r) => r.age === 'adult').length * 0.45 ? FOOD.filter(can).sort((a, b) => n(a) - n(b))[0] : null;
    const r = job ? hireInto(sim, L, job, day, 'too many were going hungry', FOOD) : null;
    if (r) {
      e.lean = 0;
      return { hired: r, job };
    }
  }
  // Every place keeps a builder (a village too: someone has to mend things
  // and lay its roads).
  if (!has('builder')) {
    const r = hireInto(sim, L, 'builder', day, 'the town needs someone to build and mend');
    if (r) return { hired: r, job: 'builder' };
  }
  // Buildings the town lacks: a tavern anywhere big enough, a smithy in
  // towns and cities, a bakery in cities. (Round 121: in a town a player
  // governs, it's for the council to decide: see agenda.js.)
  if (sim.office && sim.office.governs(L)) return null;
  const want = [];
  if (people.length >= 12) want.push('tavern');
  if (s.type !== 'village' && (!sim.tech || sim.tech.allows(s, 'building', 'smithy'))) want.push('smithy');
  if (s.type === 'city') want.push('bakery');
  for (const type of want) {
    if (L.buildings.some((b) => b.type === type)) continue;
    if (sim.works.projects.some((p) => !p.done && p.sid === s.id && p.kind === 'build')) break;
    if (sim.roads.waiting(L, 'build', { type })) break;
    const cost = BUILD_COST[type];
    if (e.treasury < cost + 30) {
      e.wants = type;
      ledger(L, day, `The council wants a ${type} but the treasury can't pay for one.`);
      return { wanted: type };
    }
    // (No lot free: it waits for one, and is paid for when it starts.)
    const p = sim.works.startBuilding(L, type, ', paid by the town', false, cost);
    if (!p) return null;
    e.treasury -= cost;
    e.wants = null;
    return { building: p };
  }
  return null;
}

// A finished work building gets someone to work in it; a new house takes
// in a family short of room.
export function staffBuilding(sim, L, b, day) {
  if (b.residential) return rehouse(sim, L, b, day);
  const job = WORKERS[b.type];
  if (!job) return null;
  if (L.npcs.some((r) => alive(r) && r.job === job && r.work && r.work.building === b.id)) return null;
  // Someone who put up the money for it runs it themselves.
  const owner = L.npcs.find((r) => alive(r) && !r.migrated && r.life && r.life.opening === b.type);
  if (owner && (!sim.tech || sim.tech.allows(L.settlement, 'job', job))) {
    owner.life.opening = null;
    if (owner.job !== job) retrain(L, owner, job, new RNG(hash4(L.settlement.seed, owner.idx, day, 0x09e2)));
    if (!owner.work || owner.work.building !== b.id) owner.work = { ...(owner.work || {}), kind: 'building', building: b.id };
    owner.life.owns = b.id;
    ledger(L, day, `${owner.name.first} ${owner.name.last} has opened the doors of their own ${b.name.replace(/^The /, '').toLowerCase()}.`);
    return owner;
  }
  const r = hireInto(sim, L, job, day, `the new ${b.name.replace(/^The /, '').toLowerCase()} needed staff`);
  if (!r) {
    // Nobody to spare: the town looks for newcomers to take it on.
    L.econ.hands = job;
    ledger(L, day, `The new ${b.name.replace(/^The /, '').toLowerCase()} stands empty: nobody can be spared to work as a ${job}.`);
  }
  return r;
}

// Families without a home, or packed in with too few beds.
function crowding(L) {
  const people = residents(L).filter((r) => !r.away);
  const homeless = people.filter((r) => r.home === null || r.home === undefined || !L.buildings[r.home]);
  const packed = L.buildings.filter((h) => h.residential && !h.playerHome).map((h) => ({ h, n: people.filter((r) => r.home === h.id).length })).filter((q) => q.n > q.h.beds.length + 1);
  return { homeless, packed };
}

function rehouse(sim, L, b, day) {
  // A house built for a waiting band of nomads is theirs.
  if (sim.nomads.bands.some((n) => !n.done && n.houseBid === b.id && n.sid === L.settlement.id)) return null;
  const { homeless, packed } = crowding(L);
  let movers = [];
  if (homeless.length) {
    const hh = homeless[0].household;
    movers = homeless.filter((r) => r.household === hh).slice(0, b.beds.length + 2);
  } else if (packed.length) {
    packed.sort((a, c) => c.n - a.n);
    const from = packed[0].h;
    const inside = L.npcs.filter((r) => r.home === from.id && alive(r) && !r.migrated);
    // A grown couple (or a single adult) moves out; the old folks stay put.
    const adult = inside.find((r) => r.age === 'adult' && r.partner !== null && r.partner !== undefined && !inside.some((q) => r.parents.includes(q.idx) && q.age === 'adult'))
      || inside.find((r) => r.age === 'adult');
    if (adult) {
      movers = [adult];
      const partner = L.npcs[adult.partner];
      if (partner && partner.home === from.id) movers.push(partner);
      for (const c of inside) if (c.age === 'child' && movers.some((m) => c.parents.includes(m.idx))) movers.push(c);
    }
  }
  if (!movers.length) return null;
  movers.forEach((r, i) => {
    r.home = b.id;
    r.bed = i % Math.max(1, b.beds.length);
    r.household = `h${b.id}`;
  });
  sim.works.nameHouse(L, b, movers[0].name.last, movers.map((r) => ({ age: r.age })));
  ledger(L, day, `The ${b.family} family moved into the new house.`);
  return movers;
}

// When people run short of room, the town builds another house.
export function checkHousing(sim, L, day) {
  const s = L.settlement;
  if (deserted(s) || !L.econ) return null;
  const { homeless, packed } = crowding(L);
  if (homeless.length < 2 && !packed.length) return null;
  if (sim.works.projects.some((p) => !p.done && p.sid === s.id && p.kind === 'build')) return null;
  if (L.econ.treasury < 200 || !sim.works.freePlot(L, 'house_m')) return null;
  const p = sim.works.startBuilding(L, 'house_m', ', as families are short of room');
  if (p) L.econ.treasury -= 140;
  return p;
}

// Couples with room to spare have children now and then.
export function births(sim, L, day, rng) {
  const s = L.settlement;
  if (deserted(s)) return [];
  const born = [];
  for (const a of L.npcs) {
    if (!alive(a) || a.away || a.migrated || a.age !== 'adult' || a.partner === null || a.partner === undefined) continue;
    const b = L.npcs[a.partner];
    if (!b || !alive(b) || b.away || b.age !== 'adult' || a.idx > b.idx || a.home !== b.home || a.home === null) continue;
    const house = L.buildings[a.home];
    if (!house) continue;
    // (Grown-up children don't count: they're off living their own lives.)
    const kids = a.children.filter((i) => L.npcs[i] && alive(L.npcs[i]) && L.npcs[i].age === 'child').length;
    if (kids >= 3) continue;
    // (Round 148: not while there isn't enough to eat.)
    if ((a.hungry || 0) + (b.hungry || 0) > 0 || (L.econ && (L.econ.famineDays || 0) >= 2)) continue;
    const living = L.npcs.filter((r) => r.home === a.home && alive(r) && !r.migrated).length;
    // (Aqueducts: clean water, more children.)
    const water = (sim.tech && sim.tech.has(L.settlement, 'aqueducts') ? 1.6 : 1) * (sim.tech ? 1 + sim.tech.fxOf(L.settlement, 'births') : 1);
    // (Round 136: a couple set on a child: see mind/ambition.js.)
    const wish = (a.amb && a.amb.k === 'child') || (b.amb && b.amb.k === 'child') ? 2.5 : 1;
    // (Round 148: a child or two fewer to a family, and far fewer where
    // there's no bed for one: three were born for every one who died, and
    // towns outgrew their food and their houses within the month.)
    if (!rng.chance((living < house.beds.length ? 0.042 : 0.008) * water * wish)) continue;
    const r = bear(sim, L, a, b, day, hash4(a.idx, b.idx, day, 0xba8e));
    ledger(L, day, `A baby, ${r.name.first}, was born to ${a.name.first} and ${b.name.first} ${a.name.last}.`);
    born.push(r);
  }
  return born;
}

// A child born to `a` and `b` (in their house): the record.
export function bear(sim, L, a, b, day, seed) {
  const s = L.settlement;
  const r = makeChild(L, a, b, new RNG(seed | 0));
  const living = L.npcs.filter((q) => q.home === a.home && alive(q) && !q.migrated).length;
  const house = L.buildings[a.home];
  r.idx = L.npcs.length;
  r.id = `${s.id}:${r.idx}`;
  r.sid = s.id;
  r.bed = living % Math.max(1, house ? house.beds.length : 1);
  r.born = day;
  L.npcs.push(r);
  initRec(r, new RNG(hash4(r.idx, day, 0xb0)));
  a.children.push(r.idx);
  b.children.push(r.idx);
  a.mood = Math.min(1, (a.mood ?? 0.5) + 0.2);
  b.mood = Math.min(1, (b.mood ?? 0.5) + 0.2);
  // (Round 135) Felt, and remembered for life.
  sim.mind?.birth(L, r, a, b);
  sim.game.spawnBorn?.(L, r, [a, b]);
  return r;
}

// (Round 84) An empire's capital was built out with houses for more
// people than lived in it, and too many of them stood empty (their signs
// said so). Once, as it's laid out (in a world new or old): a household
// moves into each empty one, a single soul or a couple, people who came to
// the capital to make their way. (They're kept as newcomers are, after the
// town's own: see Sim.saveSettlement.)
export function settleEmpire(sim, L) {
  const s = L.settlement;
  if (!s.empire || s.condition === 'abandoned' || L.econ.housed84) return 0;
  L.econ.housed84 = true;
  const rng = new RNG(hash4(s.seed, 0x40e5, 84));
  const lives = (h) => L.npcs.some((q) => q.home === h.id && alive(q) && !q.migrated);
  let n = 0;
  for (const h of L.buildings) {
    if (!h || !h.residential || h.playerHome || h.underConstruction || h.type === 'palace' || lives(h)) continue;
    const a = newcomer(sim, L, { house: h, why: 'came to the capital' });
    a.household = `e${h.id}`;
    n++;
    if (rng.chance(0.5) && h.beds.length > 1) {
      const b = newcomer(sim, L, { house: h, household: a.household, name: { last: a.name.last }, why: 'came to the capital' });
      a.partner = b.idx;
      b.partner = a.idx;
      n++;
    }
    h.family ||= a.name.last;
    if (!h.homeName) h.homeName = h.type === 'house_s' ? `${a.name.last} Cottage` : `The ${a.name.last} House`;
  }
  return n;
}

// (Round 54) Someone new who makes their home in a town (a story's: one
// come home, a stranger who stays): a record of their own, a bed where
// there's room, and work the town has for them. `o`: { name, look,
// personality, traits, job, household, kin (a record they're family of:
// 'child' or 'sibling' as `rel`), why }.
export function newcomer(sim, L, o = {}) {
  const s = L.settlement;
  const day = sim.game.day;
  const rng = new RNG(hash4(s.seed, L.npcs.length, day, 0x9e1c));
  const p = makeNomadBand(rng, 1, [s.style || 'vale']).people[0];
  const r = JSON.parse(JSON.stringify(p));
  delete r.nomad;
  if (o.name) r.name = { ...r.name, ...o.name };
  if (o.look) r.look = { ...r.look, ...o.look };
  if (o.personality) r.personality = { ...r.personality, ...o.personality };
  if (o.traits) r.traits = o.traits.slice();
  const used = (h) => L.npcs.filter((q) => q.home === h.id && alive(q) && !q.migrated).length;
  const kin = o.kin || null;
  const kh = kin && kin.home !== null && kin.home !== undefined ? L.buildings[kin.home] : null;
  // (Round 84: or the house they're given.)
  const house = o.house || (kh && kh.beds.length > used(kh) ? kh : kh || L.buildings.find((h) => h.residential && !h.playerHome && !h.underConstruction && h.beds.length > used(h)) || null);
  r.idx = L.npcs.length;
  r.id = `${s.id}:${r.idx}`;
  r.sid = s.id;
  r.home = house ? house.id : null;
  r.household = kin ? kin.household : o.household || `x${r.idx}`;
  r.bed = house ? used(house) % Math.max(1, house.beds.length) : 0;
  r.arrived = true;
  r.arrivedDay = day;
  r.from = o.why || 'story';
  // (Grown, and some way off growing old.)
  r.born = day - CHILDHOOD - Math.floor(ADULTHOOD * (0.1 + rng.next() * 0.35));
  if (kin && o.rel === 'child') {
    r.parents = [kin.idx, ...(kin.partner !== null && kin.partner !== undefined ? [kin.partner] : [])];
    kin.children = [...(kin.children || []), r.idx];
  } else if (kin && o.rel === 'sibling') r.parents = (kin.parents || []).slice();
  const want = o.job && JOBS[o.job] && L.hasWorkplaceFor(o.job) ? o.job : ['farmer', 'laborer', 'builder', 'lumberjack', 'miner', 'fisher'].find((j) => L.hasWorkplaceFor(j)) || 'laborer';
  r.job = want;
  r.look = { ...r.look, outfit: JOBS[want]?.outfit || r.look.outfit };
  L.npcs.push(r);
  r.work = L.assignWork(r, rng);
  r.schedule = makeSchedules(r, rng.fork(r.idx), availOf(L));
  initRec(r, rng.fork(r.idx + 3));
  return r;
}
