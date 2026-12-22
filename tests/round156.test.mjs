// Round 156: what's happened in one story is a reason in the next; and
// stories out of the town's own work (inventions, blight, laws, prices...).
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, stubInput, stubUI } from './helpers.mjs';
import { R, pidOf } from '../src/sim/saga/refs.js';
import { MOTIFS } from '../src/sim/saga/core.js';
import { sagaRespond, sagaTopics } from '../src/sim/saga/talk.js';
import { motive, motivesOf, peopleIn, asI } from '../src/sim/saga/why.js';
import { leadsOn, mark, marksOf, pastMotives, scar, scarOf, theStory } from '../src/sim/saga/past.js';
import { addItem, countItem } from '../src/game/inventory.js';
import { residents, bond } from '../src/sim/mind/common.js';
import { LAWS, LAW_IDS, byDecree, lawFits, lawOn } from '../src/sim/laws.js';
import { QuestWindow } from '../src/ui/quests.js';
import { Grid } from '../src/ui/ascii.js';
import { RNG } from '../src/util/rng.js';
import { houseOfDoor } from '../src/game/doorlocks.js';
import { B } from '../src/world/blocks.js';
import { STEPS } from '../src/game/migrate.js';
import { GAME_VERSION, compareVersions } from '../src/version.js';

const g = makeGame(777, { learned: true, wg: 10 });
const S = g.sim.saga;
const pid = pidOf(g.player);
const faults = [];
S.fault = (th, e) => faults.push(e);
const L = [...g.world.layouts.values()].filter((q) => q.econ && !q.settlement.haven).sort((a, b) => residents(b).length - residents(a).length)[0];
const sid = L.settlement.id;
const npcOf = (r) => ({ rec: r, settlement: L.settlement, layout: L, rng: new RNG(r.idx + 5), id: 900000 + r.idx, dead: false, say() {} });
const free = () => residents(L).filter((r) => r.age === 'adult' && r.ruler === undefined && r.councillor === undefined && r.job !== 'mayor' && r.job !== 'guard');
// So many people nothing's happened to, and nothing to each other (nor in
// anything still going on).
const strangers = (n = 2) => {
  for (const th of S.live()) S.end(th, 'faded');
  const out = [];
  for (const r of free()) if (out.length < n && out.every((q) => !bond(r, q))) out.push(r);
  assert.equal(out.length, n);
  for (const r of out) {
    Object.assign(r, { op: undefined, mem: [], amb: undefined, traits: [], sore: undefined, past: undefined, coins: 60 });
  }
  return out;
};
const ref = (r) => R.rec(sid, r.idx);
const begin = (m, cast, vars = {}) => {
  const th = S.begin(m, { cast: { ...cast, town: R.town(sid) }, sid, vars });
  assert.ok(th, `${m} begins`);
  assert.deepEqual(faults.map((e) => e.stack), []);
  return th;
};
// (Talked to till they come round: luck plays a part.)
const ask = (r, id, arg) => sagaRespond(npcOf(r), g, id, arg);
const coins = (n) => addItem(g.player.inv, 'coin', n);

test('what happened to someone stays with them, and fades', () => {
  const [a, b] = strangers();
  const th = begin('moneylender', { debtor: ref(a), lender: ref(b) }, { sum: 50, what: 'the house' });
  S.end(th, 'lost', 'They took the house.');
  const [m] = marksOf(a, S.day);
  assert.equal(m.g, 'ruined');
  assert.match(m.t, new RegExp(`^they lost the house to ${b.name.first} ${b.name.last}$`));
  assert.equal(m.w, b.idx);
  assert.equal(marksOf(a, S.day + 90)[0].now < m.now * 0.51, true, 'half gone in three months');
  assert.equal(marksOf(a, S.day + 400).length, 0, 'and let go in the end');
  assert.equal(asI(m.t), `I lost the house to ${b.name.first} ${b.name.last}`);
  // It's a reason, and a different one for whatever they're after.
  const p = motive(S, L, a, { goal: 'power' });
  assert.equal(p.from.th, th.id);
  assert.match(p.t, /lost the house/);
  const h = motive(S, L, a, { goal: 'fight', foe: b });
  assert.equal(h.k, 'grudge');
  assert.match(h.t, /that was|haven't forgiven/);
  for (const goal of ['power', 'heart', 'fight', 'hold', 'mend']) for (const q of pastMotives(S, L, a, { goal, dear: b })) assert.doesNotMatch(q.t, /[{}]|undefined|null/);
});

test('whoever helped is remembered for it, and thanked', () => {
  const [a, b] = strangers();
  const th = begin('moneylender', { debtor: ref(a), lender: ref(b) }, { sum: 30, what: 'the farm' });
  coins(200);
  assert.ok(ask(b, 'sgl2_pay', `t${th.id}`).close);
  const [m] = marksOf(a, S.day);
  assert.equal(m.g, 'saved');
  assert.equal(m.pl, pid);
  // It leads on to a story of its own.
  const o = S.begin('old_debt', { cast: { who: ref(a), to: R.pl(pid), town: R.town(sid) }, sid, vars: { kind: 'thanks', what: m.t, led: m.th, ledBy: a.idx } });
  assert.equal(motivesOf(S, o, 'who').from.th, th.id, 'and says which');
  assert.ok(o.because.map((i) => S.facts.get(i)).some((f) => f && f.data.th === th.id), 'and can be followed back');
  assert.ok(sagaTopics(npcOf(a), g).some((t) => t.id === 'sg6_thank'));
  const n = countItem(g.player.inv, 'coin');
  assert.equal(ask(a, 'sg6_thank', `t${o.id}`).choices.length, 3);
  ask(a, 'sg6_thank', `t${o.id}:take`);
  assert.ok(countItem(g.player.inv, 'coin') > n);
  assert.equal(o.outcome, 'repaid');
});

test('people with something on their mind do something about it', () => {
  for (const q of g.world.layouts.values()) if (q.econ) for (const r of q.npcs) r.past = undefined;
  const [a, b] = strangers();
  const e = mark(S, L, a, { g: 'wronged', t: `they were cheated by ${b.name.first}`, s: 0.9, th: 99991, m: 'election', ti: 'The Trouble', w: b.idx, n: b.name.first });
  assert.equal(leadsOn(S, new RNG(3)), null, 'not the same day');
  e.d -= 5;
  const kinds = new Set();
  for (let i = 0; i < 60; i++) {
    const q = leadsOn(S, new RNG(i));
    if (!q) continue;
    kinds.add(q.m);
    assert.ok(MOTIFS[q.m]);
    assert.equal(q.o.vars.led, 99991);
  }
  assert.ok(kinds.has('reckoning') && kinds.size >= 2, [...kinds].join());
  e.u = 1;
  assert.equal(leadsOn(S, new RNG(3)), null, 'once each');
  // Every lead can begin.
  for (const [tag, m] of [['ruined', 'moneylender'], ['humbled', 'rivalry'], ['proud', 'venture'], ['guilty', 'old_debt'], ['spurned', 'courtship'], ['wronged', 'feud'], ['ruined', 'gambler'], ['ruined', 'thief']]) {
    Object.assign(e, { g: tag, u: undefined, m: 'murder' });
    a.coins = 10;
    for (let i = 0; i < 40; i++) {
      const q = leadsOn(S, new RNG(i), (k) => k === m);
      if (!q) continue;
      const th = S.begin(q.m, q.o);
      if (th) S.end(th, 'faded');
      break;
    }
  }
  assert.deepEqual(faults.map((x) => x.stack), []);
});

test('great stories mark everyone who was there', () => {
  scar(S, { sid, civ: null, g: 'wronged', t: 'they saw the square cleared with sticks', s: 0.7, th: 99992, ti: 'The Rising' });
  const seen = residents(L).filter((r) => scarOf(S, L, r));
  assert.ok(seen.length > 3 && seen.length < residents(L).length, 'not everyone takes it to heart');
  assert.ok(seen.some((r) => { r.past = undefined; return motive(S, L, r, { goal: 'power' }).from?.th === 99992; }));
  mark(S, L, seen[0], { g: 'proud', t: 'they were chosen', s: 0.7, th: 99990, m: 'election', ti: 'The Vote' });
  const d = JSON.parse(JSON.stringify(S.serialize()));
  assert.equal(d.scars.length, S.scars.length, 'saved');
  assert.ok(g.sim.serializeSettlement(L).recs.some((r) => r.past && r.past.length), 'and theirs');
});

test('a reckoning: talked down, owned up to, or gone through with', () => {
  const one = () => {
    const [a, b] = strangers();
    const th = begin('reckoning', { who: ref(a), on: ref(b) }, { gen: 1, what: 'they were cheated' });
    return { a, b, th };
  };
  let q = one();
  q.b.personality.kindness = 1;
  let i = 0;
  for (; i < 40 && !q.th.done; i++) {
    q.th.vars.said = [];
    q.th.steps++;
    ask(q.b, 'sg6_sorry', `t${q.th.id}`);
  }
  assert.equal(q.th.outcome, 'apology');
  assert.equal(marksOf(q.a, S.day)[0].g, 'mended');
  q = one();
  ask(q.a, 'sg6_back', `t${q.th.id}:night`);
  ask(q.b, 'sg6_warn', `t${q.th.id}`);
  assert.ok(q.th.vars.warned && q.th.vars.way === 'night');
  const seen = new Set();
  for (let k = 0; k < 6; k++) {
    q = one();
    q.th.vars.way = ['night', 'face', 'tell'][k % 3];
    q.th.vars.asked = true;
    q.th.vars.due = S.day;
    for (let n = 0; n < 3 && !q.th.done; n++) MOTIFS.reckoning.nodes.brooding.day(q.th, S, new RNG(k + n));
    seen.add(q.th.outcome);
  }
  assert.ok(seen.size >= 2, [...seen].join());
});

test('a book about it: burnt, softened, or printed with the names in', () => {
  const [a, b] = strangers();
  const w = free().find((r) => r !== a && r !== b);
  w.writing = null;
  const old = begin('moneylender', { debtor: ref(a), lender: ref(b) }, { sum: 50, what: 'the house' });
  S.note(old, `${old.names.debtor} sat on the step all night.`);
  S.end(old, 'lost', `${old.names.lender} took the house from ${old.names.debtor}.`);
  const o = { what: 'they lost the house', tale: old.id, tag: 'ruined' };
  const th = begin('the_book', { writer: ref(w), about: ref(a) }, { ...o });
  assert.ok(th.vars.copy.lines.length >= 3);
  th.vars.said = [];
  coins(60);
  ask(w, 'sg6_names', `t${th.id}:pay`);
  assert.equal(th.vars.soft, true);
  th.nodeAt -= 6 * 1440;
  MOTIFS.the_book.nodes.writing.day(th, S, new RNG(1));
  assert.equal(th.outcome, 'softened');
  const T = S.tales.at(-1);
  assert.ok(!T.lines.some((q) => q.text.includes(old.names.debtor)), 'their name is out of it');
  // And it's really published.
  w.writing.done = 0;
  g.sim.publishing.writers(L, g.day + 2, new RNG(4));
  assert.ok(g.sim.publishing.pieces.some((p) => p.tale && p.tale.id === T.id));
});

test('an invention teaches the town, or takes the roof off', () => {
  const ends = new Set();
  for (let k = 0; k < 12 && ends.size < 2; k++) {
    const [a, b] = strangers();
    const th = begin('invention', { maker: ref(a), doubter: ref(b) }, { tech: 'x', study: 'mills', thing: 'a very large kettle', parts: 'planks', n: 4 });
    const st = g.sim.tech.stateOf(L.settlement);
    const was = JSON.stringify([st.progress, st.done.length]);
    if (k % 2) ask(a, 'sg7_care', `t${th.id}`);
    else ask(a, 'sg7_show', `t${th.id}`);
    th.vars.quiet = true;
    th.vars.done = 1;
    MOTIFS.invention.nodes.building.day(th, S, new RNG(k * 7 + 1));
    assert.ok(th.done);
    if (th.outcome === 'worked') assert.notEqual(JSON.stringify([st.progress, st.done.length]), was);
    ends.add(th.outcome);
  }
  assert.ok(ends.has('worked'), [...ends].join());
});

test('a masterpiece: bought, hung in the hall, or given to the watch', () => {
  for (const w of ['buy', 'hang', 'watch']) {
    const [a] = strangers(1);
    a.skills.crafting = 1;
    const th = begin('masterpiece', { smith: ref(a) }, { n: 5 });
    addItem(g.player.inv, 'iron_ingot', 5);
    const t = S.tasksOf(th, 'iron')[0];
    ask(a, 'sg_give', String(t.id));
    assert.equal(th.vars.got, true, 'iron brought');
    th.nodeAt -= 4 * 1440;
    MOTIFS.masterpiece.nodes.forging.day(th, S, new RNG(2));
    assert.equal(th.node, 'finished');
    coins(th.vars.cost);
    assert.equal(ask(a, 'sg7_blade', `t${th.id}`).choices.length, 3);
    ask(a, 'sg7_blade', `t${th.id}:${w}`);
    assert.equal(th.outcome, w === 'hang' ? 'hung' : 'sold');
    if (w === 'buy') assert.equal(countItem(g.player.inv, th.vars.key), 1);
  }
});

test('blight: less grown until it is dealt with', () => {
  const [a] = strangers(1);
  const th = begin('blight', { farmer: ref(a) }, { n: 6 });
  assert.ok(L.econ.blight > S.day);
  addItem(g.player.inv, 'herb', 6);
  ask(a, 'sg_give', String(S.tasksOf(th, 'cure')[0].id));
  assert.equal(th.outcome, 'cured');
  assert.ok(!L.econ.blight);
  assert.equal(marksOf(a, S.day)[0].pl, pid);
});

test('a law can be petitioned off the books, and a governor decides', () => {
  const id = LAW_IDS.find((k) => lawFits(L.settlement, k) && !byDecree(L, k));
  const mayor = residents(L).find((r) => r.job === 'mayor');
  assert.ok(id && mayor);
  const [a, b] = strangers();
  (L.econ.laws ||= {})[id] = true;
  let th = begin('hard_law', { bold: ref(a), mayor: ref(mayor) }, { law: id, need: 5 });
  assert.match(th.title, new RegExp(LAWS[id].name));
  const n = th.vars.names;
  ask(a, 'sg7_sign', `t${th.id}`);
  assert.ok(th.vars.names > n);
  th.nodeAt -= 10 * 1440;
  th.vars.word = 1;
  MOTIFS.hard_law.nodes.asking.day(th, S, new RNG(1));
  assert.equal(th.outcome, 'repealed');
  assert.equal(lawOn(L, id), false);
  // You, governing here.
  L.econ.laws[id] = true;
  const holder = g.sim.office.holder;
  g.sim.office.holder = (q) => (q === sid ? { pid } : null);
  th = begin('hard_law', { bold: ref(b), mayor: ref(mayor) }, { law: id, need: 5 });
  assert.ok(th.touched[pid], 'and told of it');
  assert.match(S.guide(S.tasksOf(th, 'side')[0], pid).how, /your steward/);
  assert.ok(sagaTopics(npcOf(b), g).some((t) => t.id === 'sg7_decide'));
  ask(b, 'sg7_decide', `t${th.id}:yes`);
  assert.equal(th.outcome, 'repealed');
  g.sim.office.holder = holder;
});

test('a price war: cheap while it lasts, dear if they settle it between them', () => {
  const [a, b] = strangers();
  const th = begin('price_war', { a: ref(a), b: ref(b) });
  const cut = g.sim.priceParts(npcOf(a)).base;
  L.econ.priceWar.m = 1;
  const plain = g.sim.priceParts(npcOf(a)).base;
  assert.ok(Math.abs(cut / plain - 0.75) < 0.01 );
  for (let i = 0; i < 60 && !th.done; i++) {
    th.vars.said = [];
    th.steps++;
    ask(a, 'sg7_fix', `t${th.id}:a`);
  }
  assert.equal(th.outcome, 'fixed');
  assert.ok(g.sim.priceParts(npcOf(a)).base > plain);
  L.econ.priceWar = null;
});

test('bones under the site, a runaway colt, and a letter out of the dark', () => {
  let [a, b] = strangers();
  let th = begin('old_bones', { builder: ref(a), keeper: ref(b) }, { job: 1, what: 'a new house' });
  ask(b, 'sg7_bones', `t${th.id}:look`);
  assert.ok(['a murder', 'named', 'buried'].includes(th.outcome));
  [a] = strangers(1);
  th = begin('wild_colt', { handler: ref(a) }, { colour: 'grey', name: 'Biscuit' });
  th.vars.at = { x: 10, z: 10 };
  const st = g.sim.stables.of(L);
  st.horses = 1;
  S.go(th, 'loose');
  assert.equal(st.horses, 0);
  const t = S.tasksOf(th, 'catch')[0];
  S.accept(t, R.pl(pid));
  MOTIFS.wild_colt.tasks.catch.reach(th, t, pid, S);
  S.turnIn(t, pid);
  assert.equal(th.outcome, 'home');
  assert.equal(st.horses, 1);
  const d = g.sim.dungeons.all[0];
  d.fallen.push({ name: 'Ada Finch', gear: { wear: {} }, floor: 0, coins: 3 });
  [a] = strangers(1);
  th = begin('lost_below', { kin: ref(a) }, { dg: d.id, who: 'Ada Finch', place: d.name, floor: 0, was: 'a cousin' });
  const f = d.fallen.at(-1);
  assert.match(f.kept, /^note~/, 'the letter lies with them');
  addItem(g.player.inv, f.kept, 1);
  ask(a, 'sg_give', String(S.tasksOf(th, 'fetch')[0].id));
  assert.equal(th.outcome, 'brought home');
  assert.deepEqual(faults.map((e) => e.stack), []);
});

test('the quest log says what it goes back to', () => {
  const [a, b] = strangers();
  mark(S, L, a, { g: 'humbled', t: `they came off second to ${b.name.first}`, s: 1, th: 99993, m: 'rivalry', ti: 'The Pie Affair', w: b.idx, n: b.name.first });
  const th = begin('rivalry', { a: ref(a), b: ref(b) }, { over: 'pies', led: 99993, ledBy: a.idx });
  const p = peopleIn(S, th, pid).find((q) => q.role === 'a');
  assert.equal(p.from.ti, 'The Pie Affair');
  S.touch(th, pid);
  const w = new QuestWindow(Object.assign(stubUI(), { game: g, mouseCell: { x: -1, y: -1 } }));
  w.tab = 'stories';
  const G = new Grid(w.w, w.h);
  let all = '';
  const put = G.text.bind(G);
  G.text = (x, y, t, ...o) => { all += `${t} `; return put(x, y, t, ...o); };
  w.hits = [];
  w.sel = w.entries(g).findIndex((e) => e.th === th);
  assert.ok(w.sel >= 0);
  for (let i = 0; i < 5; i++) {
    w.dscroll = i * 8;
    w.draw(G, g);
  }
  assert.match(all.replace(/\s+/g, ' '), /goes back to the Pie/);
  assert.equal(theStory('Ada at Dawn'), '"Ada at Dawn"');
});

test('a shake of the screen always wears off, and a door is no cause for one', () => {
  const q = makeGame(777, { learned: true, wg: 10 });
  const run = (n) => { for (let i = 0; i < n; i++) try { q.update(0.05, stubInput()); } catch { /* as main.js does */ } };
  q.shake = 1;
  q.hurtFlash = 1;
  run(20);
  assert.equal(q.shake, 0);
  // Something in the turn going wrong, every turn.
  const was = q.sim.update;
  q.sim.update = () => { throw new Error('no'); };
  q.shake = 1;
  q.hurtFlash = 1;
  run(20);
  assert.equal(q.shake, 0);
  assert.equal(q.hurtFlash, 0);
  q.sim.update = was;
  // Paused.
  const find = q.ui.find;
  q.ui.find = (id) => id === 'pause';
  q.shake = 1;
  run(20);
  assert.equal(q.shake, 0);
  q.ui.find = find;
  // A house's front door, broken down.
  const s = q.world.ow.settlements.find((o) => o.type === 'town');
  const T = q.world.getLayout(s);
  q.loadAround(T.plaza.cx, T.plaza.cz, true);
  const c = q.findFreeSpot(T.plaza.cx, T.plaza.cz, 8);
  q.player.teleport(c.x, c.y, c.z);
  q.updateSettlements(true);
  let n = 0;
  for (const b of T.buildings) {
    if (n >= 3 || !b.door || !houseOfDoor(q, b.door.x, b.door.z)) continue;
    q.loadAround(b.door.x, b.door.z, true);
    for (let y = 1; y < 40; y++) {
      if (q.world.getBlock(b.door.x, y, b.door.z) !== B.door) continue;
      q.breakBlock(b.door.x, y, b.door.z, true);
      n++;
      break;
    }
    assert.equal(q.shake || 0, 0);
  }
  assert.ok(n > 0);
});

test('version and migration', () => {
  assert.ok(compareVersions(GAME_VERSION, '1.56.0') >= 0);
  assert.ok(STEPS.some((s) => s.to === '1.56.0'));
});
