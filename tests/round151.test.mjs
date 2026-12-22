// Round 151: plots and risings. Someone in the capital has had enough of the
// ruler, and asks people one by one, and everyone they ask is somebody who
// knows; a town that's had enough finds someone to say so. Neither's end is
// written down, and anyone playing can lean on either.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, stubUI } from './helpers.mjs';
import { captainOf, composePlot, heartOf, namesKnown, ready } from '../src/sim/saga/motifs/conspiracy.js';
import { composeRising, risingHolds, strength } from '../src/sim/saga/motifs/rising.js';
import { compose, canSpeak, speakAll } from '../src/sim/saga/motifs/succession.js';
import { claimant, count, reason, recOfClaimant, running, speaker, watchOf } from '../src/sim/saga/arc.js';
import { MOTIFS } from '../src/sim/saga/core.js';
import { sagaTopics, sagaRespond } from '../src/sim/saga/talk.js';
import { alive, DAY } from '../src/sim/econ.js';
import { addItem, countItem } from '../src/game/inventory.js';
import { residents } from '../src/sim/mind/common.js';
import { QuestWindow } from '../src/ui/quests.js';
import { ageEntries, allTold } from '../src/ui/ages.js';
import { Grid } from '../src/ui/ascii.js';
import { RNG } from '../src/util/rng.js';
import { GAME_VERSION, compareVersions } from '../src/version.js';
import { STEPS } from '../src/game/migrate.js';

const PLOT = MOTIFS.conspiracy;
const RISE = MOTIFS.rising;
const reload = (game) => {
  const data = JSON.parse(JSON.stringify(game.serialize()));
  return new game.constructor({ seed: data.seed, renderer: game.renderer, audio: null, ui: game.ui, save: data });
};
const pump = (S) => {
  for (const ev of S.queue.splice(0)) S.handle(ev);
};
function world(seed = 777) {
  const g = makeGame(seed, { learned: true, wg: 10 });
  const S = g.sim.saga;
  const faults = [];
  S.fault = (th, e) => faults.push(e);
  const caps = [];
  for (const civ of g.world.ow.civs) {
    for (const q of g.sim.realms.members(civ)) g.sim.layoutOf(q.id);
    const L = g.sim.layoutOf(g.sim.realms.realm(civ).capital);
    if (!L || !L.econ) continue;
    g.sim.realms.court(civ, L, g.day, new RNG(civ.id + 1));
    pump(S);
    if (g.sim.realms.ruler(civ)) caps.push({ civ, L });
  }
  return { g, S, faults, caps };
}
// A plot begun (`fix`: how they mean to do it), with `more` in it already.
function plotted(fix = 'poison', more = 0, seed = 777) {
  const w = world(seed);
  for (const { civ, L } of w.caps) {
    L.econ.unrest = 1.2;
    const o = composePlot(w.S, civ, { force: true });
    if (!o) continue;
    const th = w.S.begin('conspiracy', o);
    const v = th.vars;
    v.plan = fix;
    const parts = fix === 'hall' ? ['door', 'door', 'door', 'voice'] : ['hand', 'door', 'voice'];
    for (const part of parts.slice(0, more)) {
      const r = residents(L).find((q) => q.age === 'adult' && q.ruler === undefined && (part === 'door') === (q.job === 'guard') && !v.mem.some((m) => m.idx === q.idx) && q !== captainOf(w.S, th));
      if (r) v.mem.push({ idx: r.idx, name: `${r.name.first} ${r.name.last}`, part, why: 'because they were asked', nerve: 0.9 });
    }
    return { ...w, th, v, civ, L, ruler: L.npcs[v.ruler.idx], heart: L.npcs[heartOf(th).idx] };
  }
  throw new Error('nobody to plot');
}
function risen(seed = 777, o = {}) {
  const w = world(seed);
  for (const { civ, L: C } of w.caps) {
    const L = w.g.sim.realms.memberLayouts(civ).find((T) => (o.seat ? T === C : T !== C) && composeRising(w.S, T, { force: true }) && watchCount(T) >= 2);
    if (!L) continue;
    L.econ.unrest = 1.4;
    const th = w.S.begin('rising', composeRising(w.S, L, { force: true }));
    return { ...w, th, v: th.vars, civ, L, cap: C };
  }
  throw new Error('nowhere to rise');
}
const watchCount = (L) => residents(L).filter((r) => r.job === 'guard').length;
const talk = (w, r, L = w.L) => {
  const npc = { rec: r, settlement: L.settlement, layout: L, rng: new RNG(r.idx + 5), id: 900000 + r.idx, dead: false };
  return { npc, topics: () => sagaTopics(npc, w.g).filter((q) => /^sg[ous]_/.test(q.id) || /^sg[ous]s_/.test(q.id)), say: (id, arg) => sagaRespond(npc, w.g, id, arg) };
};
const next = (w, M, n = 1) => {
  for (let i = 0; i < n && !w.th.done; i++) {
    w.g.day++;
    M.nodes[w.th.node].day(w.th, w.S, new RNG(w.g.day * 31 + 7));
    pump(w.S);
  }
};
const sure = (w, fn) => {
  // (Whoever's asked says yes.)
  const was = w.g.hero;
  w.g.hero = { stats: { cha: 40 } };
  try {
    return fn();
  } finally {
    w.g.hero = was;
  }
};
const page = (w, th) => {
  const ui = stubUI();
  ui.game = w.g;
  ui.mouseCell = { x: -1, y: -1 };
  const q = new QuestWindow(ui);
  q.tab = 'events';
  q.sel = Math.max(0, q.entries(w.g).findIndex((e) => e.arc === th));
  let all = '';
  for (let d = 0; d < 20; d++) {
    // (Round 155: every leaf of it.)
    q.page = d % 4;
    const G = new Grid(q.w, q.h);
    const put = G.text.bind(G);
    G.text = (x, y, s, ...o) => {
      all += `${s}\n`;
      return put(x, y, s, ...o);
    };
    q.dscroll = (d >> 2) * 9;
    q.hits = [];
    q.draw(G, w.g);
  }
  assert.ok(!/undefined|NaN|\[object/.test(all), all);
  return { q, all };
};

test('a plot begins with somebody who has a reason, and grows by asking; whoever says no knows', () => {
  const w = plotted('poison');
  assert.equal(w.th.node, 'whisper');
  assert.ok(w.v.why.length > 10);
  assert.notEqual(w.heart, w.ruler);
  const f = w.S.facts.get(w.v.facts[0]);
  assert.ok(f.secret, 'a secret');
  assert.ok(!w.S.facts.great('host', 1).includes(f), 'and nobody playing is told of it');
  next(w, PLOT, 6);
  assert.ok(w.v.mem.length + w.v.knows.length > 1 || w.th.done);
  assert.equal(new Set(w.v.mem.map((m) => m.idx)).size, w.v.mem.length);
  for (const k of w.v.knows) assert.ok(!w.v.mem.some((m) => m.idx === k.idx), 'nobody is both in it and a witness to it');
  assert.deepEqual(w.faults, []);
});

test('nothing of a plot shows to anyone playing till there\'s something to hear, and then never who', () => {
  const w = plotted('poison', 2);
  assert.equal(ageEntries(w.S, 'host').filter((e) => e.arc).length, 0);
  const shown = () => w.th.hist.filter((h) => !h.hidden).map((h) => h.text).join(' ');
  assert.ok(!shown().includes(w.v.mem[0].name));
  w.g.sim.citizen = { sid: w.v.cap };
  const s = w.L.settlement;
  w.g.player.x = s.cx * 128 + 64;
  w.g.player.z = s.cz * 128 + 64;
  w.S.go(w.th, 'night');
  assert.ok(w.v.night - w.S.day >= 2, 'at least two days\' warning');
  assert.ok(!shown().includes(w.v.mem[0].name), 'only that something is wrong');
  assert.ok(!/plot|against/i.test(w.th.title));
});

test('those who know can be asked, and each gives one name; two who agree are worth more than one', () => {
  const w = plotted('poison', 2);
  const [a, b] = residents(w.L).filter((r) => r.age === 'adult' && r.job === 'farmer' && !w.v.mem.some((m) => m.idx === r.idx)).concat(residents(w.L).filter((r) => r.age === 'adult' && r.job !== 'guard' && r.ruler === undefined && !w.v.mem.some((m) => m.idx === r.idx)));
  for (const r of [a, b]) w.v.knows.push({ idx: r.idx, name: `${r.name.first} ${r.name.last}`, of: w.heart.idx, from: 'saw them whispering by the storehouse, late', at: w.S.day });
  const t = talk(w, a);
  const q = t.topics().find((o) => o.id === 'sgo_worry');
  assert.ok(q, 'they look as if they know something');
  let got = null;
  for (let i = 0; i < 12 && !got; i++) {
    w.g.day++;
    const r = sure(w, () => t.say(q.id, q.arg));
    if (r.lines.length > 2) got = r;
  }
  assert.ok(got.lines.join(' ').includes(w.v.mem[0].name));
  assert.deepEqual(namesKnown(w.S, w.th, 'host').map((n) => [n.name, n.from.length]), [[w.v.mem[0].name, 1]]);
  for (let i = 0; i < 12 && namesKnown(w.S, w.th, 'host')[0].from.length < 2; i++) {
    w.g.day++;
    sure(w, () => talk(w, b).say('sgo_worry', q.arg));
  }
  assert.equal(namesKnown(w.S, w.th, 'host')[0].from.length, 2);
  const { all } = page(w, w.th);
  assert.match(all, /NAMES YOU'VE HEARD/);
  assert.match(all, /A Plot in/);
  // Told to the captain, that name's the end of it.
  const cp = captainOf(w.S, w.th);
  const c = talk(w, cp);
  assert.ok(c.topics().some((o) => o.id === 'sgo_warn'));
  for (let i = 0; i < 12 && !w.v.case; i++) {
    w.g.day++;
    sure(w, () => c.say('sgo_name', `t${w.th.id}:${w.heart.idx}`));
  }
  assert.equal(w.v.case.pid, 'host');
  next(w, PLOT, 1);
  assert.ok(w.th.done);
  assert.equal(w.th.outcome, 'foiled');
  assert.ok(alive(w.ruler));
  assert.ok(w.S.person('host').deeds.some((d) => /Brought down the plot/.test(d.text)));
  assert.deepEqual(w.faults, []);
});

test('the wrong name can hang the wrong person, and the plot goes on', () => {
  const w = plotted('poison', 2);
  w.ruler.personality.temper = 1;
  w.ruler.personality.kindness = 0;
  const o = residents(w.L).find((r) => r.age === 'adult' && r.job !== 'guard' && r !== w.ruler && !w.v.mem.some((m) => m.idx === r.idx));
  for (let i = 0; i < 20 && alive(o); i++) {
    w.v.case = { by: null, name: 'You', pid: 'host', of: o.idx, member: false, at: w.S.day - 1 };
    PLOT.nodes.whisper.day(w.th, w.S, new RNG(i));
    if (w.th.node !== 'whisper' || w.th.done) break;
  }
  assert.ok(!alive(o));
  assert.ok(w.v.innocent);
  assert.ok(w.S.person('host').deeds.some((d) => /wrong name/.test(d.text)));
  assert.ok(w.S.facts.last('hanged'));
  assert.ok(alive(w.ruler));
});

test('done and hidden: the realm believes a sickness, a throne falls empty, and what really happened is only for those who know', () => {
  const w = plotted('poison', 3);
  w.S.go(w.th, 'night');
  w.g.day = w.v.night - 1;
  w.v.knows = [];
  for (let i = 0; i < 30 && !w.v.done && !w.th.done; i++) {
    if (w.th.node !== 'night') w.S.go(w.th, 'night');
    w.v.night = w.S.day;
    w.v.alarm = 0;
    PLOT.nodes.night.day(w.th, w.S, new RNG(i + 40));
  }
  if (!w.v.done) return assert.ok(w.th.done);
  assert.ok(!alive(w.ruler));
  const f = w.S.facts.get(w.v.deed);
  assert.equal(f.k, 'poison');
  assert.ok(f.secret);
  pump(w.S);
  const d = w.S.facts.last('ruler_dead');
  assert.ok(d.because.includes(f.id), 'the ledger knows why');
  assert.ok(!w.S.facts.tale([d.id], 'host').includes(f), 'nobody playing does');
  // (There's a throne to be fought over, and whoever did it may be among them.)
  const o = compose(w.S, w.civ, { force: true, dead: true });
  if (o) assert.ok(o.vars.list.length >= 2);
  w.v.knows = [];
  w.v.mem = w.v.mem.slice(0, 1);
  w.th.nodeAt = w.S.now - 9 * DAY;
  PLOT.nodes.after.day(w.th, w.S, new RNG(3));
  assert.equal(w.th.outcome, 'hidden');
  assert.equal(allTold(w.th, 'host'), false);
  w.th.vars.known.host = { p: {}, c: {}, at: w.S.now };
  const { all, q } = page(w, w.th);
  assert.ok(!all.includes(w.v.mem[0].name.split(' ')[0] + ' ' + w.v.mem[0].name.split(' ')[1] + ' put something'));
  assert.equal(q.cameTo(w.th), 'nobody ever said');
  assert.deepEqual(w.faults, []);
});

test('you can join it, be talked to as one of them, and still talk its heart out of it', () => {
  const w = plotted('hall', 1);
  w.S.touch(w.th, 'host');
  const t = talk(w, w.heart);
  w.th.vars.known.host = { p: {}, c: {}, at: w.S.now, n: [{ of: w.heart.idx, from: 'Somebody' }] };
  assert.ok(t.topics().some((o) => o.id === 'sgo_face'));
  const T = `t${w.th.id}`;
  assert.ok(t.say('sgo_face', T).choices.length >= 2);
  for (let i = 0; i < 15 && !w.v.in.host; i++) {
    w.g.day++;
    sure(w, () => t.say('sgo_join', T));
  }
  assert.ok(w.v.in.host);
  assert.ok(t.topics().some((o) => o.id === 'sgo_in'));
  assert.match(page(w, w.th).all, /You're in it/);
  const g = residents(w.L).find((r) => r.job === 'guard' && !w.v.mem.some((m) => m.idx === r.idx));
  if (g) assert.ok(talk(w, g).topics().some((o) => o.id === 'sgo_door'));
  for (let i = 0; i < 25 && !w.th.done; i++) {
    w.g.day++;
    sure(w, () => t.say('sgo_stop', T));
  }
  assert.equal(w.th.outcome, 'called_off');
  assert.ok(alive(w.ruler));
  assert.deepEqual(w.faults, []);
});

test('the hall taken by night puts whoever took it on the throne', () => {
  const w = plotted('hall', 3);
  for (const r of residents(w.L)) if (r.job === 'guard') (w.v.guards ||= {})[r.idx] = 1;
  w.S.go(w.th, 'night');
  w.g.day = w.v.night;
  PLOT.nodes.night.day(w.th, w.S, new RNG(5));
  assert.equal(w.th.outcome, 'hall_taken');
  assert.equal(w.g.sim.realms.ruler(w.civ), w.heart);
  assert.deepEqual(w.faults, []);
});

test('a rising is led by somebody who was nobody much, and the town takes sides with reasons', () => {
  const w = risen();
  const [a, b] = w.v.c;
  assert.equal(a.by, 'rising');
  assert.equal(b.by, 'crown');
  const r = recOfClaimant(w.S, a);
  assert.ok(!['mayor', 'guard', 'noble'].includes(r.job));
  assert.ok(w.v.p.length >= 3);
  for (const p of w.v.p) assert.ok(p.why.length && speaker(w.S, w.th, p));
  next(w, RISE, 5);
  assert.ok(w.th.done || ['brewing', 'standoff'].includes(w.th.node));
  assert.deepEqual(w.faults, []);
});

test('at noon the square decides: with enough of the town and the watch, it\'s a free town with a new ruler', () => {
  const w = risen();
  w.S.go(w.th, 'standoff');
  assert.ok(w.v.gather - w.S.now >= 2 * DAY, 'at least two days\' warning');
  for (const p of w.v.p) reason(p, 'a', 'test', 2, 'enough', { set: true });
  (w.v.guards ||= {});
  for (const g of watchOf(w.S, w.th)) w.v.guards[g.idx] = 'a';
  const q = strength(w.th, w.S);
  assert.ok(q.a > q.b * 1.8);
  const lead = recOfClaimant(w.S, claimant(w.th, 'a'));
  w.v.gather = w.S.now;
  RISE.nodes.standoff.hour(w.th, w.S, new RNG(2));
  assert.equal(w.th.node, 'aftermath');
  assert.notEqual(w.L.settlement.civ, w.civ);
  assert.equal(w.g.sim.realms.ruler(w.L.settlement.civ), lead);
  pump(w.S);
  const f = w.S.facts.last('secession');
  assert.ok(w.S.facts.tale([f.id]).some((o) => o.k === 'won'), 'and it can be followed back');
  next(w, RISE, 5);
  assert.ok(['free_town', 'tyrant'].includes(w.th.outcome));
  assert.deepEqual(w.faults, []);
});

test('nobody behind it, and it comes to nothing; the ruler gives way, and it\'s settled', () => {
  const w = risen();
  w.S.go(w.th, 'standoff');
  for (const p of w.v.p) reason(p, 'b', 'test', 2, 'enough', { set: true });
  w.v.gather = w.S.now;
  RISE.nodes.standoff.hour(w.th, w.S, new RNG(2));
  assert.equal(w.th.outcome, 'dispersed');
  assert.equal(w.L.settlement.civ, w.civ);
  const z = risen(4242);
  z.S.go(z.th, 'standoff');
  z.v.answer = 'grant';
  claimant(z.th, 'a').will = 0.4;
  z.v.gather = z.S.now;
  RISE.nodes.standoff.hour(z.th, z.S, new RNG(2));
  assert.equal(z.th.outcome, 'reform');
  assert.ok(z.L.econ.tributeEase > z.g.day);
});

test('you can speak on the square, stand with either side, and put coin into it', () => {
  const w = risen();
  w.S.go(w.th, 'standoff');
  const s = w.L.settlement;
  const m = RISE.anchors(w.th, w.S)[0];
  w.g.player.x = m.x;
  w.g.player.z = m.z;
  assert.equal(w.g.world.ow.settlementAt(m.x, m.z).id, s.id);
  w.v.gather = w.S.now + 60;
  if (Math.floor(w.v.gather / DAY) === w.S.day) {
    assert.ok(canSpeak(w.S, w.th, 'host'));
    const was = count(w.th).by.a;
    assert.ok(speakAll(w.S, w.th, 'host', 'a') > 0);
    assert.ok(count(w.th).by.a >= was);
  }
  const b = running(w.th).find((c) => c.k === 'b');
  const t = talk(w, recOfClaimant(w.S, b));
  const T = `t${w.th.id}`;
  addItem(w.g.player.inv, 'coin', 100);
  const had = countItem(w.g.player.inv, 'coin');
  const side = t.say('sgu_side', `${T}:b`);
  assert.ok(side.choices.some((c) => c.id === 'sgu_with'));
  t.say('sgu_coin', T);
  assert.equal(countItem(w.g.player.inv, 'coin'), had - 60);
  assert.ok(w.v.p.every((p) => p.why.some((q) => q.tag === 'relief')));
  t.say('sgu_with', `${T}:b`);
  assert.equal(w.v.pledged.host, 'b');
  assert.match(page(w, w.th).all, /WHO SPEAKS/);
  assert.deepEqual(w.faults, []);
});

test('a town on the brink of leaving its realm rises for it first, and a player who rules is told of it', () => {
  const w = world();
  const { civ, L } = w.caps.map((c) => ({ civ: c.civ, L: w.g.sim.realms.memberLayouts(c.civ).find((T) => T !== c.L && composeRising(w.S, T)) })).find((c) => c.L);
  assert.equal(risingHolds(w.S, L), true);
  assert.equal(w.S.live().filter((t) => t.m === 'rising' && t.vars.cap === L.settlement.id).length, 1);
  assert.equal(risingHolds(w.S, L), true, 'and is still at it');
  const other = w.caps.find((c) => c.civ !== civ && composePlot(w.S, c.civ, { force: true }));
  const Rm = w.g.sim.realms.realm(other.civ);
  // (Round 154: it used not to happen to a realm a player rules. Now it does,
  // and it's put to them: see round154.)
  w.g.sim.crown.crownPlayer(other.civ, 'host', 'Host', 'elected', w.g.day, {});
  assert.ok(Rm.head);
  const o = composePlot(w.S, other.civ, { force: true });
  if (o) assert.equal(o.vars.pl, 'host');
});

test('both are kept in a save, and go on after it', () => {
  const w = plotted('poison', 2);
  next(w, PLOT, 1);
  if (w.th.done) return;
  const g2 = reload(w.g);
  const t2 = g2.sim.saga.thread(w.th.id);
  assert.deepEqual(t2.vars.mem, JSON.parse(JSON.stringify(w.v.mem)));
  assert.equal(ready(g2.sim.saga, t2), ready(w.S, w.th));
  PLOT.nodes[t2.node].day(t2, g2.sim.saga, new RNG(1));
  assert.ok(compareVersions(GAME_VERSION, '1.51.0') >= 0);
  assert.ok(STEPS.some((s) => s.to === '1.51.0'));
});
