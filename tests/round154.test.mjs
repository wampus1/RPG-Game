// Round 154: what anyone may do (a purse, a hiding place, a pair of eyes, a
// wedding, an order refused), by those playing and those who aren't; those
// playing who lead a town or a realm, in every great story; and the stories
// themselves tuned: more of them caused by one another.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, stubUI } from './helpers.mjs';
import { composeRising, risingHolds } from '../src/sim/saga/motifs/rising.js';
import { composePlot, namesKnown } from '../src/sim/saga/motifs/conspiracy.js';
import { composeSchism, judgeOf, leaning } from '../src/sim/saga/motifs/schism.js';
import { composeOutlaw } from '../src/sim/saga/motifs/outlaw.js';
import { claimOf, compose } from '../src/sim/saga/motifs/succession.js';
import { claimant, reason, stageFree, stance } from '../src/sim/saga/arc.js';
import { MOTIFS } from '../src/sim/saga/core.js';
import { R, pidOf } from '../src/sim/saga/refs.js';
import { sagaRespond, sagaTopics } from '../src/sim/saga/talk.js';
import { restockStall } from '../src/sim/shops.js';
import { hides, obeys, single, takes } from '../src/sim/deeds.js';
import { deedTopics, huntedTopics, deedRespond, purseAtHalt } from '../src/game/deedtalk.js';
import { DAY } from '../src/sim/econ.js';
import { addItem, countItem } from '../src/game/inventory.js';
import { residents } from '../src/sim/mind/common.js';
import { QuestWindow } from '../src/ui/quests.js';
import { Grid } from '../src/ui/ascii.js';
import { RNG } from '../src/util/rng.js';
import { GAME_VERSION, compareVersions } from '../src/version.js';
import { STEPS } from '../src/game/migrate.js';

const reload = (game) => {
  const data = JSON.parse(JSON.stringify(game.serialize()));
  return new game.constructor({ seed: data.seed, renderer: game.renderer, audio: null, ui: game.ui, save: data });
};
const pump = (S) => {
  for (let i = 0; i < 9 && S.queue.length; i++) for (const ev of S.queue.splice(0)) S.handle(ev);
};
const dice = (v) => Object.assign(new RNG(1), { chance: (p) => (v ? p > 0 : p >= 1) });
// A realm laid out, with a ruler and no stories (`n`: this many towns at least).
function realm(n = 2, seed = 777) {
  const g = makeGame(seed, { learned: true, wg: 10 });
  const S = g.sim.saga;
  const faults = [];
  S.fault = (th, e) => faults.push(e);
  for (const civ of g.world.ow.civs) {
    const ms = g.sim.realms.members(civ);
    if (ms.length < n) continue;
    for (const q of ms.slice(0, 4)) g.sim.layoutOf(q.id);
    const C = g.sim.layoutOf(g.sim.realms.realm(civ).capital);
    if (!C || !C.econ || residents(C).length < 24) continue;
    g.sim.realms.court(civ, C, g.day, new RNG(civ.id + 1));
    pump(S);
    S.threads.length = 0;
    if (!g.sim.realms.ruler(civ)) continue;
    const L = g.sim.realms.memberLayouts(civ).find((q) => q !== C && residents(q).length >= 20);
    if (!L && n > 1) continue;
    return { g, S, faults, civ, C, L, D: g.sim.deeds, pid: pidOf(g.player) };
  }
  throw new Error('no realm');
}
const npcOf = (w, r, L) => ({ rec: r, settlement: L.settlement, layout: L, rng: new RNG(r.idx + 5), id: 900000 + r.idx, dead: false, say() {} });
const like = (w, L, r, v) => {
  w.g.sim.repEntry(L.settlement.id, r.idx).v = v;
};
const nature = (r, o) => Object.assign(r.personality, o);
const crowned = (w) => {
  w.g.sim.crown.crownPlayer(w.civ, w.pid, 'Ash', 'election', w.g.day);
  pump(w.S);
};
const governor = (w, L) => {
  w.g.sim.office.install(L, w.pid, 'Ash', 'election', w.g.day);
  pump(w.S);
};
// A plot, begun by somebody with a reason.
const plot = (w) => {
  const pl = w.g.sim.crown.isRuler(w.civ, w.pid);
  const ruler = w.g.sim.realms.ruler(w.civ);
  const r = residents(w.C).find((q) => q.age === 'adult' && q.job !== 'guard' && q.job !== 'mayor' && q.ruler === undefined && q.partner !== ruler.idx);
  r.op = { ...(r.op || {}), [pl ? `p:${w.pid}` : `n:${ruler.idx}`]: -0.9 };
  return composePlot(w.S, w.civ, { force: true });
};
const all = (th, side) => th.vars.p.forEach((p) => {
  p.why = [];
  reason(p, side, 'test', 3, 'the test says so', { max: 9 });
});
const noon = (w, th) => {
  w.g.day = Math.floor(th.vars.gather / DAY);
  w.g.minute = 721;
  MOTIFS[th.m].nodes[th.node].hour(th, w.S, dice(true));
  pump(w.S);
};
const crownItem = (w, th) => w.g.sim.crown.of(w.civ).agenda.find((q) => q.opts.some((o) => o.fx.saga && o.fx.saga[0] === th.id));
const hallItem = (w, L, th) => w.g.sim.office.of(L.settlement.id).agenda.find((q) => q.opts.some((o) => o.fx.saga && o.fx.saga[0] === th.id));
const crownDoes = (w, it, act) => w.g.sim.crown.carry(w.civ, w.g.sim.crown.of(w.civ), it, it.opts.findIndex((o) => o.fx.saga && o.fx.saga[1] === act), 'you');
const hallDoes = (w, L, it, act) => w.g.sim.office.carry(L, w.g.sim.office.of(L.settlement.id), it, w.g.day, it.opts.findIndex((o) => o.fx.saga && o.fx.saga[1] === act), 'you');

test('1.54.0, and how old worlds come to it', () => {
  assert.ok(compareVersions(GAME_VERSION, '1.54.0') >= 0);
  assert.ok(STEPS.some((s) => s.to === '1.54.0'));
});

test('who takes a purse, who hides a friend and who obeys goes by who they are', () => {
  const r = (p, o = {}) => ({ idx: 1, coins: 20, traits: [], job: 'baker', personality: { bravery: 0.5, kindness: 0.5, temper: 0.5, diligence: 0.5, sociability: 0.5, ...p }, ...o });
  assert.ok(takes(r({ diligence: 0.1 }), 20, 20) > takes(r({ diligence: 0.9 }), 20, 20) + 0.4);
  assert.ok(takes(r({}), 40, 20) > takes(r({}), 10, 20), 'more buys more');
  assert.ok(hides(r({}), 0.8) > hides(r({}), 0) + 0.4, 'a friend sooner than a stranger');
  assert.ok(obeys(r({ kindness: 0.9 }), 0.75) < obeys(r({ kindness: 0.9 }), 0.1));
});

test('a purse to the watch: the charge goes, a secret stays, and it can come out', () => {
  const w = realm(1);
  const { g, D, S, C, pid } = w;
  const sid = C.settlement.id;
  const guard = residents(C).find((r) => r.job === 'guard');
  const npc = npcOf(w, guard, C);
  addItem(g.player.inv, 'coin', 500);
  g.sim.justice.commit(sid, 'theft', { known: true, quiet: true, witnesses: [] });
  assert.ok(g.sim.justice.pendingIn(sid).length, 'wanted');
  g.wanted.set(sid, 1e9);
  assert.ok(huntedTopics(npc, g).some((t) => t.id === 'de_purse'));
  nature(guard, { diligence: 0, kindness: 0.2 });
  guard.coins = 0;
  const had = countItem(g.player.inv, 'coin');
  let r = null;
  for (let i = 0; i < 30 && !(r && r.ok); i++) {
    g.minute = 480 + i;
    r = purseAtHalt(g, npc);
  }
  assert.ok(r.ok, r.line);
  assert.ok(countItem(g.player.inv, 'coin') < had);
  assert.equal(g.sim.justice.pendingIn(sid).length, 0);
  const f = S.facts.list.find((q) => q.k === 'bribe' && q.secret);
  assert.ok(f, 'kept, as a secret');
  f.wit = R.rec(sid, residents(C).find((q) => q !== guard && q.age !== 'child').idx);
  D.out(C, f, g.day, 'Somebody');
  assert.ok(!f.secret);
  assert.ok(g.sim.justice.pendingIn(sid).some((c) => c.type === 'bribery'));
  void pid;
});

test('townsfolk bribe their way out of the cells, and hide one another', () => {
  const w = realm(1);
  const { D, C, g } = w;
  const ppl = residents(C).filter((r) => r.age === 'adult' && !['guard', 'mayor'].includes(r.job) && r.home !== null && r.ruler === undefined);
  const r = ppl[0];
  for (const q of residents(C)) if (q.job === 'guard') Object.assign(q, { coins: 0 }) && nature(q, { diligence: 0 });
  r.coins = 60;
  r.life = { held: { crime: 'theft', day: g.day - 1, victim: null } };
  g.sim.society.trials(C, g.day, dice(true));
  assert.equal(r.life.held, null);
  assert.ok(r.coins < 60, 'paid for it');
  assert.ok(D.tally.bribe >= 1);
  // Hidden, and found (or not).
  const [a, b] = [ppl[1], ppl[2]];
  nature(b, { kindness: 1, bravery: 1 });
  b.op = { ...(b.op || {}), [`n:${a.idx}`]: 1 };
  assert.ok(D.goToGround(C, a, 'theft', g.day, dice(true)));
  const h = D.hiddenOne(R.rec(C.settlement.id, a.idx));
  assert.ok(h, 'gone to ground');
  assert.equal(a.override.act, 'hide');
  h.until = 0;
  D.searches(C, g.day, new RNG(3));
  assert.equal(D.hid.length, 0);
  assert.ok(!a.life?.held, 'and it blew over');
});

test('someone hides you, and the watch gives it up', () => {
  const w = realm(1);
  const { g, D, C, pid } = w;
  const sid = C.settlement.id;
  const r = residents(C).find((q) => q.age === 'adult' && q.job !== 'guard' && q.job !== 'mayor' && q.home !== null && q.home !== undefined && q.ruler === undefined);
  nature(r, { kindness: 1, bravery: 1 });
  like(w, C, r, 95);
  g.sim.justice.commit(sid, 'theft', { known: true, quiet: true });
  g.wanted.set(sid, 1e9);
  const npc = npcOf(w, r, C);
  assert.ok(huntedTopics(npc, g).some((t) => t.id === 'de_hideme'));
  let h = null;
  for (let i = 0; i < 12 && !h; i++) {
    g.sim.repEntry(sid, r.idx).hid = null;
    g.minute = 600 + i;
    deedRespond(npc, g, 'de_hideme');
    h = D.hiddenOne(R.pl(pid));
  }
  assert.ok(h);
  assert.ok(!g.isWanted(sid));
  assert.ok(D.guestIn(sid, h.b, pid), 'no trespasser');
  const B = C.buildings[h.b];
  Object.assign(g.player, { x: Math.floor((B.x0 + B.x1) / 2), z: Math.floor((B.z0 + B.z1) / 2) });
  h.asked = true; // (the knock at the door, seen off)
  for (let i = 0; i < 9 && D.hiddenOne(R.pl(pid)); i++) D.lieLow(h);
  assert.equal(D.hiddenOne(R.pl(pid)), null);
  assert.equal(g.sim.justice.pendingIn(sid).length, 0);
});

test('an eye kept on someone finds what there is to find, plots and all', () => {
  const w = realm(1);
  const { g, D, S, C, civ, pid } = w;
  const th = S.begin('conspiracy', plot(w));
  pump(S);
  const heart = th.vars.mem[0].idx;
  const q = D.about(C, heart, g.day, new RNG(1));
  assert.equal(q.k, 'plot');
  const spy = residents(C).find((r) => r.idx !== heart && r.age === 'adult' && r.job === 'baker') || residents(C).find((r) => r.idx !== heart && r.age === 'adult' && !['mayor', 'guard', 'priest'].includes(r.job) && r.ruler === undefined);
  const npc = npcOf(w, spy, C);
  addItem(g.player.inv, 'coin', 50);
  nature(spy, { sociability: 1, kindness: 0, diligence: 0 });
  like(w, C, spy, 60);
  for (let i = 0; i < 20 && !D.eyes.length; i++) {
    g.minute = 600 + i;
    deedRespond(npc, g, 'de_eye', String(heart));
  }
  assert.equal(D.eyes.length, 1);
  g.day += 2;
  D.hourly();
  const t = deedTopics(npc, g).find((o) => o.id === 'de_report');
  assert.ok(t);
  deedRespond(npc, g, 'de_report', t.arg);
  assert.ok(namesKnown(S, th, pid).some((o) => o.of === heart), 'a name for the captain');
  assert.ok(deedTopics(npcOf(w, C.npcs[heart], C), g).some((o) => o.id === 'de_lever'), 'and something to hold over them');
});

test('walking out, asking, and marrying; and nobody else courts them', () => {
  const w = realm(1);
  const { g, D, C, pid } = w;
  const r = residents(C).find((q) => single(q) && q.job !== 'priest' && q.ruler === undefined);
  const npc = npcOf(w, r, C);
  like(w, C, r, 90);
  for (let i = 0; i < 40 && !(D.hearts[pid]?.warm >= 1); i++) {
    g.day++;
    deedRespond(npc, g, 'de_walk');
  }
  assert.ok(D.hearts[pid].warm >= 1);
  assert.match(deedRespond(npc, g, 'de_propose').lines.join(' '), /nothing in your hand/);
  addItem(g.player.inv, 'arm_ring', 1);
  deedRespond(npc, g, 'de_propose');
  assert.ok(D.hearts[pid].said);
  const priest = residents(C).find((q) => q.job === 'priest' && q !== r) || residents(C).find((q) => q !== r && q.age === 'adult');
  priest.job = 'priest';
  const vow = deedTopics(npcOf(w, priest, C), g).find((o) => o.id === 'de_vows');
  assert.ok(vow);
  deedRespond(npcOf(w, priest, C), g, 'de_vows');
  assert.equal(D.spouseOf(pid), r);
  assert.ok(!single(r));
  const g2 = reload(g);
  assert.equal(g2.sim.layoutOf(C.settlement.id).npcs[r.idx].spouse, pid);
  assert.ok(g2.sim.deeds.spouseOf(pid));
  D.part(pid, 'left');
  assert.ok(!D.wed[pid] && !r.spouse);
});

test('an order from the hall: done, or refused, and others refuse with you', () => {
  const w = realm(1);
  const { g, D, S, C, pid } = w;
  const m = D.speaker(C);
  assert.ok(m);
  for (const q of residents(C)) if (q.job === 'guard') nature(q, { kindness: 1, bravery: 1, diligence: 0 });
  const o = { id: D.next++, pid, sid: C.settlement.id, idx: m.idx, k: 'names', until: g.sim.abs + 2 * DAY, day: g.day, n: 0 };
  D.orders.push(o);
  assert.ok(D.affairs(pid).some((t) => /An order/.test(t)));
  const npc = npcOf(w, m, C);
  assert.ok(deedTopics(npc, g).some((t) => t.id === 'de_order'));
  deedRespond(npc, g, 'de_order', `${o.id}:no`);
  assert.equal(D.orders.length, 0);
  assert.ok(S.facts.list.some((f) => f.k === 'refused' && f.by === pid));
  // And between themselves.
  const guard = residents(C).find((q) => q.job === 'guard');
  assert.ok(['taken_back', 'dismissed'].includes(D.told(C, m, guard, 'clear', g.day, Object.assign(new RNG(2), { chance: () => false }))));
});

test('who governs gives the orders, and may be told no', () => {
  const w = realm(1);
  const { g, D, C } = w;
  governor(w, C);
  const guard = residents(C).find((q) => q.job === 'guard');
  const npc = npcOf(w, guard, C);
  assert.ok(deedTopics(npc, g).some((t) => t.id === 'de_command'));
  nature(guard, { kindness: 1, bravery: 1, diligence: 0, temper: 0.5 });
  like(w, C, guard, -80);
  let res = null;
  for (let i = 0; i < 30 && !(res && res.choices); i++) {
    g.minute = 500 + i;
    res = deedRespond(npc, g, 'de_command', 'clear');
  }
  assert.ok(res.choices.some((c) => c.arg === 'clear:badge'));
  deedRespond(npc, g, 'de_command', 'clear:badge');
  assert.notEqual(guard.job, 'guard');
});

test('a purse on the desk, a spy at the letters, a match for a throne', () => {
  const w = realm(1);
  const { g, D, C, civ, pid } = w;
  governor(w, C);
  const rich = residents(C).find((r) => r.age === 'adult' && r.job !== 'mayor');
  rich.coins = 100;
  const had = countItem(g.player.inv, 'coin');
  D.word(['purse', rich.idx, 'keep', 40], { L: C, pid, day: g.day });
  assert.equal(countItem(g.player.inv, 'coin'), had + 40);
  assert.equal(rich.coins, 60);
  crowned(w);
  const o = g.world.ow.civs.find((q) => q && q !== civ && !q.merged && g.sim.layoutOf(g.sim.realms.realm(q).capital));
  const OL = g.sim.layoutOf(g.sim.realms.realm(o).capital);
  const m = residents(OL).find((r) => single(r) && r.ruler === undefined);
  const was = g.sim.realms.relation(civ, o).score;
  assert.match(D.word(['match', m.idx, 'yes', o.id], { civ, pid, day: g.day }), /married/);
  assert.equal(D.spouseOf(pid)?.spouse, pid);
  assert.equal(D.wed[pid].sid, C.settlement.id);
  assert.ok(g.sim.realms.relation(civ, o).score > was);
});

test('a rising against a ruler who plays: asked, answered, and lost at the seat', () => {
  for (const act of ['grant', 'soldiers']) {
    const w = realm();
    const { g, S, L, faults } = w;
    crowned(w);
    const o = composeRising(S, L, { force: true });
    assert.ok(o, 'it comes to them too');
    assert.match(o.vars.rulerName, /Ash/);
    const th = S.begin('rising', o);
    pump(S);
    S.go(th, 'standoff');
    pump(S);
    const it = crownItem(w, th);
    assert.ok(it && it.crisis === 'rising', 'put before them');
    crownDoes(w, it, act);
    assert.equal(th.vars.answer, act);
    if (act === 'grant') {
      claimant(th, 'a').will = 0.3;
      noon(w, th);
      assert.equal(th.outcome, 'reform');
    }
    assert.deepEqual(faults, []);
    void g;
  }
  const w = realm(1);
  crowned(w);
  const th = w.S.begin('rising', composeRising(w.S, w.C, { force: true }));
  pump(w.S);
  assert.ok(th.vars.seat);
  w.S.go(th, 'standoff');
  all(th, 'a');
  for (const q of residents(w.C)) if (q.job === 'guard') (th.vars.guards ||= {})[q.idx] = 'a';
  noon(w, th);
  assert.ok(!w.g.sim.crown.isRuler(w.civ, w.pid), 'and so is the throne');
  assert.equal(w.g.sim.realms.ruler(w.civ)?.idx, claimant(th, 'a').ref.idx);
  assert.deepEqual(w.faults, []);
});

test('whoever governs a town that rises chooses where to stand', () => {
  for (const act of ['with', 'crown']) {
    const w = realm();
    const { g, S, L, civ, pid, faults } = w;
    governor(w, L);
    const th = S.begin('rising', composeRising(S, L, { force: true }));
    pump(S);
    S.go(th, 'standoff');
    const it = hallItem(w, L, th);
    assert.ok(it, 'asked');
    hallDoes(w, L, it, act);
    assert.equal(th.vars.gov, act);
    all(th, 'a');
    for (const q of residents(L)) if (q.job === 'guard') (th.vars.guards ||= {})[q.idx] = 'a';
    noon(w, th);
    assert.notEqual(L.settlement.civ, civ, 'gone');
    if (act === 'with') assert.ok(g.sim.crown.isRuler(L.settlement.civ, pid), 'theirs to lead');
    else assert.ok(!g.sim.office.isHolder(L.settlement.id, pid), 'no hall to go back to');
    assert.deepEqual(faults, []);
  }
});

test('a town left to talk of leaving rises, ruled by someone playing or not', () => {
  const w = realm();
  crowned(w);
  w.L.econ.secedeVotes = 2;
  assert.equal(risingHolds(w.S, w.L), true);
  assert.ok(w.S.threads.some((t) => t.m === 'rising'));
});

test('a plot against a ruler who plays: a name brought, and the hall lost if they sleep', () => {
  const w = realm(1);
  const { g, S, C, civ, pid, faults } = w;
  crowned(w);
  const o = plot(w);
  assert.ok(o);
  assert.equal(o.vars.pl, pid);
  const th = S.begin('conspiracy', o);
  pump(S);
  assert.equal(th.vars.plan, 'hall', 'never a knife');
  // Somebody tells the captain.
  const heart = th.vars.mem[0];
  const tell = residents(C).find((r) => r.age === 'adult' && r.idx !== heart.idx && r.job !== 'guard' && r.ruler === undefined);
  nature(tell, { diligence: 1, bravery: 1 });
  th.vars.knows.push({ idx: tell.idx, name: 'T', of: heart.idx, from: 'saw them', at: g.day - 1 });
  MOTIFS.conspiracy.nodes.whisper.day(th, S, dice(true));
  pump(S);
  const it = crownItem(w, th);
  assert.ok(it && it.crisis === 'plot', 'brought to them');
  crownDoes(w, it, 'arrest');
  g.day++;
  MOTIFS.conspiracy.nodes.whisper.day(th, S, dice(true));
  assert.ok(['foiled', 'betrayed'].includes(th.outcome), th.outcome);
  assert.ok(g.sim.crown.isRuler(civ, pid));
  assert.deepEqual(faults, []);
  // Nobody tells: the night comes.
  const x = realm(1);
  crowned(x);
  const t2 = x.S.begin('conspiracy', plot(x));
  pump(x.S);
  for (const q of residents(x.C)) if (q.job === 'guard') (t2.vars.guards ||= {})[q.idx] = 1;
  x.S.go(t2, 'night');
  x.g.day = t2.vars.night;
  MOTIFS.conspiracy.nodes.night.day(t2, x.S, dice(true));
  assert.equal(t2.outcome, 'hall_taken');
  assert.ok(!x.g.sim.crown.isRuler(x.civ, x.pid));
  assert.equal(x.g.sim.realms.ruler(x.civ).idx, t2.vars.mem[0].idx);
  assert.deepEqual(x.faults, []);
});

test('someone playing may claim a throne, and be chosen', () => {
  const w = realm(2);
  const { g, S, C, L, civ, pid, faults } = w;
  governor(w, L);
  const th = S.begin('succession', compose(S, civ, { force: true }));
  assert.ok(th);
  pump(S);
  assert.match(claimOf(S, th, pid), /governs/);
  const i = th.vars.p.findIndex((p) => typeof p.idx === 'number' && p.sid === C.settlement.id && !th.vars.c.some((c) => c.ref.idx === p.idx));
  const npc = npcOf(w, C.npcs[th.vars.p[i].idx], C);
  const t = sagaTopics(npc, g).find((q) => q.id === 'sgs_stand');
  assert.ok(t);
  sagaRespond(npc, g, 'sgs_stand', `${t.arg}:yes`);
  const c = th.vars.c.find((q) => q.ref.pid === pid);
  assert.ok(c);
  assert.equal(stance(th, th.vars.p.find((p) => p.idx === `pl:${pid}`)).k, c.k, 'their own town is theirs');
  assert.ok(sagaRespond(npc, g, 'sgs_power', `t${th.id}:${i}`).choices.some((q) => q.label === 'Stand with me.'));
  // (The days of it go by, with one of them not a townsperson.)
  for (let d = 0; d < 4; d++) {
    g.day++;
    MOTIFS.succession.nodes.brewing.day(th, S, new RNG(d + 1));
    pump(S);
  }
  assert.deepEqual(faults, []);
  const g2 = reload(g);
  assert.ok(g2.sim.saga.thread(th.id).vars.c.some((q) => q.ref.pid === pid));
  if (th.node !== 'vacant') S.go(th, 'vacant');
  all(th, c.k);
  noon(w, th);
  assert.equal(th.outcome, 'player_chosen');
  assert.ok(g.sim.crown.isRuler(civ, pid));
  assert.deepEqual(faults, []);
});

test('a quarrel over a faith, and outlaws, come before whoever governs', () => {
  const w = realm();
  const { g, S, civ, faults } = w;
  let L = null;
  let q = null;
  for (const T of g.sim.realms.memberLayouts(civ)) {
    for (let i = 0; i < 6 && !q; i++) q = composeSchism(S, T, new RNG(i + 1), { force: true });
    if (q && (L = T)) break;
  }
  assert.ok(q);
  governor(w, L);
  const th = S.begin('schism', q);
  pump(S);
  // (A free town's: nobody over them to ask.)
  const was = L.settlement.civ;
  L.settlement.civ = null;
  assert.equal(judgeOf(S, th).pid, w.pid);
  S.go(th, 'standoff');
  const it = hallItem(w, L, th);
  assert.ok(it);
  hallDoes(w, L, it, 'forbid');
  assert.equal(leaning(S, th).k, 'forbid');
  L.settlement.civ = was;
  S.end(th, 'cut_short');
  const B = g.sim.bandits;
  const band = B.form(L.settlement, new RNG(9), g.day);
  if (band) {
    while (band.members.length < 5) band.members.push(B.outlaw(new RNG(band.members.length), L.settlement.style));
    const o = composeOutlaw(S, band, { force: true });
    if (o && o.vars.cap === L.settlement.id) {
      const t2 = S.begin('outlaw', o);
      pump(S);
      S.go(t2, 'standoff');
      const i2 = hallItem(w, L, t2);
      assert.ok(i2);
      L.econ.treasury = 200;
      hallDoes(w, L, i2, 'hire');
      assert.equal(t2.vars.troops >= 3, true);
    }
  }
  assert.deepEqual(faults, []);
  void civ;
});

test('the quest log shows what you have in hand', () => {
  const w = realm(1);
  w.D.wed[w.pid] = { sid: w.C.settlement.id, idx: 1, day: 3, name: 'Ada Vale' };
  const ui = Object.assign(stubUI(), { game: w.g, mouseCell: { x: -1, y: -1 } });
  const q = new QuestWindow(ui);
  q.tab = 'mine';
  const grid = new Grid(q.w, q.h);
  q.draw(grid, w.g);
  assert.ok(q.entries(w.g).some((e) => /Ada Vale/.test(e.line)));
});

test('a pirate chief who plays has purses, spies and people to hide brought to them too', () => {
  const g = makeGame(1310, { learned: true, wg: 10 });
  const B = g.sim.brethren;
  const S = g.sim.saga;
  const pid = pidOf(g.player);
  const h = g.sim.havens.list[0];
  g.sim.layoutOf(h.sid);
  B.seat(h.guild, g.day);
  const G = B.of(h.guild);
  assert.ok(G.captains.length);
  B.crownChief(G.id, { pid, name: 'Host' }, g.day, 'chosen');
  const civ = g.world.ow.civs.find((c) => c && !c.merged);
  const seen = {};
  for (let d = 1; d < 900 && Object.keys(seen).length < 3; d++) {
    if (d === 200) S.facts.add({ k: 'crushed', w: 6, civs: [civ.id], text: 'The rising was put down.' });
    if (d >= 200) G.hidFor = null;
    G.matters.length = 0;
    G.whisper = -99;
    const m = B.whispers(G, g.day, new RNG(d));
    if (!m) continue;
    seen[m.kind] = 1;
    for (const [k] of m.opts) {
      const again = B.table(G, m.kind, m.text, m.opts, { cap: m.cap, civ: m.civ, n: m.n });
      const had = countItem(g.player.inv, 'coin');
      const out = B.decide(G.id, again.id, k, pid);
      assert.ok(typeof out === 'string' && out.length > 10 && !/undefined|null/.test(out), out);
      if (m.kind === 'purse' && k === 'keep') assert.equal(countItem(g.player.inv, 'coin'), had + m.n);
    }
    for (const c of G.captains) if (c.state === 'gone') c.state = 'haven';
  }
  assert.deepEqual(Object.keys(seen).sort(), ['purse', 'shelter', 'spy']);
});

test('one great story at a time gets the stage, and each says what it came of', () => {
  const w = realm();
  const { S } = w;
  assert.equal(stageFree(S), true);
  const f = S.facts.add({ k: 'refused', w: 3, sid: w.L.settlement.id, civs: [w.civ.id], text: 'The watch wouldn\'t.' });
  const o = composeRising(S, w.L, { force: true });
  const th = S.begin('rising', o);
  assert.ok(th);
  assert.equal(stageFree(S), false);
  const other = S.facts.add({ k: 'rising', w: 5, sid: w.L.settlement.id, civs: [w.civ.id], text: 'It began.' });
  assert.deepEqual(other.because, [f.id]);
  S.facts.add({ k: 'famine', w: 4, sid: w.L.settlement.id, civs: [w.civ.id], text: 'Hunger came.' });
  const fe = S.begin('fever', { sid: w.L.settlement.id, cast: { town: { t: 'town', sid: w.L.settlement.id } } });
  assert.ok(fe && fe.because.length, 'a fever in a hungry town came of the hunger');
});

test('a neighbour takes a job off the board that nobody else has', () => {
  const w = realm();
  const { S, g } = w;
  const r = residents(w.L).find((q) => q.age === 'adult' && q.job !== 'guard');
  const th = S.begin('help_wanted', { sid: w.L.settlement.id, cast: { giver: { t: 'rec', sid: w.L.settlement.id, idx: r.idx } }, vars: { kind: 'supply', item: 'bread', n: 2, giver: r.idx, why: 'We\'re out.' } });
  assert.ok(th);
  const t = th.tasks[0];
  t.posted -= 2 * DAY;
  for (let i = 0; i < 60 && t.status === 'open'; i++) S.npcsTakeTasks(new RNG(i));
  assert.equal(t.status, 'done');
  assert.ok(g);
});

test('a stall is restocked whatever its keeper calls themselves, and a big city finds its lot quickly, the same one as ever', () => {
  const st = { job: 'merchant', tier: 'peddler', coins: 500, stall: {} };
  for (let i = 0; i < 40; i++) restockStall(st, new RNG(i));
  assert.ok(Object.keys(st.stall).length);
  const find = (known) => {
    const w = realm();
    return [17, 13].map((side) => {
      const p = w.L.fringePlot(false, side + 5, 0, true, true, side, known);
      return p && [p.x0, p.z0, p.door.rot];
    });
  };
  const slow = { get streets() { return null; }, set streets(v) {} };
  assert.deepEqual(find({}), find(slow));
});
