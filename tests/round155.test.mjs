// Round 155: rulers who last; people with reasons for what they do; sides
// taken by who loves whom; and a quest log that can be read at a glance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, stubUI } from './helpers.mjs';
import { oldAgeRisk, reignSpan } from '../src/sim/econ.js';
import { compose, standFor } from '../src/sim/saga/motifs/succession.js';
import { addClaimant, guardFor, reason, speaker, stance, tiesDay } from '../src/sim/saga/arc.js';
import { turn } from '../src/sim/saga/moves.js';
import { asI, closeTo, foeFor, helperFor, motive, peopleIn, quarrelOf, stepIn, tie, tiePl } from '../src/sim/saga/why.js';
import { R, pidOf } from '../src/sim/saga/refs.js';
import { sagaRespond, sagaTopics } from '../src/sim/saga/talk.js';
import { residents, bond } from '../src/sim/mind/common.js';
import { remember, warm } from '../src/sim/mind/memory.js';
import { QuestWindow } from '../src/ui/quests.js';
import { Grid } from '../src/ui/ascii.js';
import { RNG } from '../src/util/rng.js';
import { STEPS } from '../src/game/migrate.js';
import { GAME_VERSION, compareVersions } from '../src/version.js';

const pump = (S) => {
  for (let i = 0; i < 9 && S.queue.length; i++) for (const ev of S.queue.splice(0)) S.handle(ev);
};
function realm(seed = 777) {
  const g = makeGame(seed, { learned: true, wg: 10 });
  const S = g.sim.saga;
  const faults = [];
  S.fault = (th, e) => faults.push(e);
  for (const civ of g.world.ow.civs) {
    const ms = g.sim.realms.members(civ);
    if (ms.length < 2) continue;
    for (const q of ms.slice(0, 4)) g.sim.layoutOf(q.id);
    const C = g.sim.layoutOf(g.sim.realms.realm(civ).capital);
    if (!C || !C.econ || residents(C).length < 24) continue;
    g.sim.realms.court(civ, C, g.day, new RNG(civ.id + 1));
    pump(S);
    S.threads.length = 0;
    if (g.sim.realms.ruler(civ)) return { g, S, faults, civ, C, pid: pidOf(g.player) };
  }
  throw new Error('no realm');
}
const npcOf = (L, r) => ({ rec: r, settlement: L.settlement, layout: L, rng: new RNG(r.idx + 5), id: 900000 + r.idx, dead: false, say() {} });
const free = (L) => residents(L).filter((r) => r.age === 'adult' && r.ruler === undefined && r.councillor === undefined && r.job !== 'mayor' && r.job !== 'guard');
// Two strangers: nothing between them, and nothing on their minds.
const strangers = (L, n = 2) => {
  const out = [];
  for (const r of free(L)) if (out.length < n && out.every((q) => !bond(r, q))) out.push(r);
  for (const r of out) {
    r.op = undefined;
    r.mem = [];
    r.amb = undefined;
    r.traits = [];
    r.sore = undefined;
  }
  assert.equal(out.length, n);
  return out;
};
const befriend = (a, b, v = 0.8) => {
  (a.friends ||= []).push(b.idx);
  (b.friends ||= []).push(a.idx);
  warm(a, `n:${b.idx}`, v);
  warm(b, `n:${a.idx}`, v);
};
const draw = (q, g) => {
  const G = new Grid(q.w, q.h);
  let all = '';
  const put = G.text.bind(G);
  const one = G.put.bind(G);
  G.text = (x, y, s, ...o) => {
    all += `${s}\n`;
    return put(x, y, s, ...o);
  };
  G.put = (x, y, ch, ...o) => {
    assert.ok(ch === ' ' || (x >= 0 && y >= 0 && x < q.w && y < q.h), `${ch} drawn outside at ${x},${y}`);
    return one(x, y, ch, ...o);
  };
  q.hits = [];
  q.draw(G, g);
  assert.ok(!/undefined|NaN|\[object|\{n\}|null/.test(all), all);
  return all;
};
const log = (g, tab) => {
  const q = new QuestWindow(Object.assign(stubUI(), { game: g, mouseCell: { x: -1, y: -1 } }));
  q.tab = tab;
  return q;
};

test('a reign is long, and nothing but age or an enemy ends it', () => {
  for (let i = 0; i < 200; i++) {
    const a = reignSpan({ idx: i }, 30);
    const b = reignSpan({ idx: i }, 30, true);
    assert.ok(a >= 150 && a <= 280, `${a}`);
    assert.ok(b >= 20 && b <= 260, `${b}`);
  }
  assert.ok(oldAgeRisk({ age: 'elder', elderSince: 0, ruler: 1 }, 20) < oldAgeRisk({ age: 'elder', elderSince: 0 }, 20) * 0.2);
  const w = realm();
  const r = w.g.sim.realms.ruler(w.civ);
  assert.ok(r.reign > w.g.day, 'told when they\'re crowned');
  // Sick, starving and old: not while they rule.
  Object.assign(r, { age: 'elder', elderSince: -400, hungry: 9, hp: 1, sick: true, reign: w.g.day + 100 });
  for (let i = 0; i < 6; i++) {
    r.hungry = 9;
    w.g.skipDays(1);
    let n = 0;
    while (w.g.skipping && n++ < 2e5) w.g.updateSkip(0.05);
  }
  assert.notEqual(r.alive, false);
  assert.equal(r.failing, undefined);
  // And when it's their time, it's seen coming.
  r.reign = w.g.day;
  w.g.skipDays(2);
  let n = 0;
  while (w.g.skipping && n++ < 2e5) w.g.updateSkip(0.05);
  assert.ok(r.failing > w.g.day);
  const d = JSON.parse(JSON.stringify(w.g.serialize()));
  assert.ok(JSON.stringify(d).includes('"reign"'));
});

test('most thrones pass quietly: it takes somebody with a reason to fight for one', () => {
  let story = 0;
  let quiet = 0;
  const w = realm();
  const Rm = w.g.sim.realms;
  for (const civ of w.g.world.ow.civs) {
    const ms = Rm.members(civ);
    if (civ.merged || ms.length < 2 || w.S.players().some(({ p }) => w.g.world.ow.settlementAt(p.x, p.z)?.civ === civ)) continue;
    for (const q of ms.slice(0, 3)) w.g.sim.layoutOf(q.id);
    const L = w.g.sim.layoutOf(Rm.realm(civ).capital);
    if (!L?.econ) continue;
    Rm.court(civ, L, w.g.day, new RNG(civ.id));
    if (!compose(w.S, civ, { force: true })) continue;
    if (compose(w.S, civ)) story++;
    else {
      quiet++;
      // Give everyone a grudge, and it's a story.
      for (const T of Rm.memberLayouts(civ)) for (const r of residents(T)) r.sore = { day: w.S.day, by: 'x', idx: null, how: 'hanged', who: 'Ada', rel: 'their parent' };
      assert.ok(compose(w.S, civ), 'now there\'s one');
    }
  }
  assert.ok(quiet >= 2, `${quiet} quiet, ${story} not`);
  assert.deepEqual(w.faults, []);
});

test('why someone does a thing comes from their own life, and from what they\'re after', () => {
  const w = realm();
  const [a, b, c] = strangers(w.C, 3);
  const why = (r, o) => motive(w.S, w.C, r, o);
  for (const goal of ['power', 'heart', 'fight', 'hold', 'mend']) {
    const m = why(a, { goal, dear: goal === 'heart' ? b : undefined });
    assert.match(m.t, /\w{3}/);
    assert.ok(!/\{|undefined/.test(m.t), m.t);
  }
  assert.deepEqual(why(a, { goal: 'power' }), why(a, { goal: 'power' }), 'the same each time it\'s asked');
  // A quarrel with the one they're up against.
  warm(a, `n:${b.idx}`, -0.8);
  remember(a, { k: 'cheated', w: `n:${b.idx}`, n: b.name.first, v: -0.8, s: 0.7 }, w.S.day);
  const m = why(a, { goal: 'fight', foe: b });
  assert.equal(m.k, 'grudge');
  assert.match(m.t, new RegExp(`${b.name.first} for cheating them`));
  assert.equal(quarrelOf(a, b), 'a bargain that wasn\'t');
  // A death in the family weighs more than anything, but it isn't why you court someone.
  a.sore = { day: w.S.day, by: 'x', idx: null, how: 'hanged', who: 'Ada', rel: 'their parent' };
  assert.match(why(a, { goal: 'power' }).t, /Ada was hanged/);
  assert.ok(!/hanged/.test(why(a, { goal: 'heart', dear: c }).t));
  assert.equal(asI('they\'ve kept their word, and they\'re tired of them'), 'I\'ve kept my word, and I\'m tired of me');
});

test('who people are to each other: family and friends, unless they\'ve fallen out', () => {
  const w = realm();
  const [a, b, c] = strangers(w.C, 3);
  assert.equal(tie(a, b), null);
  befriend(a, b);
  assert.ok(tie(a, b).v > 0.5 && tie(a, b).word === 'friend');
  a.parents = [90001];
  c.parents = [90001];
  assert.equal(tie(a, c).word, 'sibling');
  warm(a, `n:${c.idx}`, -0.9);
  assert.ok(tie(a, c).v < -0.5);
  assert.equal(tie(a, c).word, 'estranged sibling');
  // At odds with whom they can't stand; helped by whom they love.
  const count = { b: 0, c: 0 };
  for (let i = 0; i < 60; i++) {
    const rng = new RNG(i);
    assert.notEqual(foeFor(a, [b, c], rng), b, 'never a friend');
    warm(c, `n:${a.idx}`, -0.9);
    count[helperFor(a, [b, c], rng).r === b ? 'b' : 'c']++;
  }
  assert.equal(count.c, 0, 'never one who can\'t stand them');
});

test('sides go by who loves whom, and change when that does', () => {
  const w = realm();
  const th = w.S.begin('succession', compose(w.S, w.civ, { force: true }));
  assert.ok(th);
  const v = th.vars;
  const c = v.c.find((q) => q.ref.sid === v.cap);
  const r = w.C.npcs[c.ref.idx];
  const p = v.p.find((q) => q.sid === v.cap && typeof q.idx === 'number' && speaker(w.S, th, q)?.rec !== r && !bond(speaker(w.S, th, q).rec, r));
  const sp = speaker(w.S, th, p).rec;
  sp.op = undefined;
  tiesDay(w.S, th);
  const before = stance(th, p).by[c.k];
  befriend(sp, r);
  tiesDay(w.S, th);
  assert.ok(stance(th, p).by[c.k] > before + 0.2);
  assert.match(p.why.find((q) => q.k === c.k && q.tag === 'tie').t, /friend of mine/);
  sp.friends = [];
  r.friends = [];
  warm(sp, `n:${r.idx}`, -2);
  tiesDay(w.S, th);
  assert.ok(stance(th, p).by[c.k] < before - 0.2);
  // Guards too.
  const guards = residents(w.C).filter((q) => q.job === 'guard' && q !== r && q.idx !== p.idx);
  const n0 = guards.filter((q) => guardFor(w.S, th, q, c.k)).length;
  for (const q of guards) befriend(q, r, 1);
  assert.ok(guards.filter((q) => guardFor(w.S, th, q, c.k)).length >= n0);
  assert.ok(v.c.every((q) => q.why && q.mk), 'each with a motive');
  assert.deepEqual(w.faults, []);
});

test('nobody does harm to family, and a grudge makes harm likelier', () => {
  const w = realm();
  const [a, b] = strangers(w.C);
  const harm = (fn) => {
    let n = 0;
    for (let i = 0; i < 120; i++) {
      const th = { id: 1, m: 'succession', seed: i, node: 'vacant', cast: {}, names: {}, tasks: [], hist: [], vars: { arc: 'succession', civ: w.civ.id, cap: w.C.settlement.id, ruler: R.rec(w.C.settlement.id, w.g.sim.realms.ruler(w.civ).idx), dead: true, form: 'monarch', c: [], p: [], facts: [], promises: [], known: {} } };
      const c = addClaimant(w.S, th, w.C, a, 'noble', 'x');
      const q = addClaimant(w.S, th, w.C, b, 'heir', 'y');
      const p = { k: 'temple', sid: w.C.settlement.id, w: 6, why: [] };
      th.vars.p.push(p);
      reason(p, q.k, 'law', 0.5, 'z');
      c.wont = [];
      c.way = 'shadow';
      fn(c);
      const k = turn({ S: w.S, th, c, r: a, rng: new RNG(i), L: w.C });
      if (['rumour', 'threaten'].includes(k)) n++;
    }
    return n;
  };
  const plain = harm((c) => { c.mk = 'kindness'; });
  const sore = harm((c) => { c.mk = 'grudge'; });
  assert.ok(sore > plain, `${sore} > ${plain}`);
  a.parents = [90001];
  b.parents = [90001];
  warm(a, `n:${b.idx}`, 1);
  const kin = harm((c) => { c.mk = 'grudge'; });
  assert.ok(kin < sore, `${kin} < ${sore}`);
});

test('friends step in; whoever\'s asked to have a word may; and you hear of those you know', () => {
  const w = realm();
  const [a, b, c] = strangers(w.C, 3);
  const sid = w.C.settlement.id;
  const make = () => w.S.begin('feud', { cast: { a: R.rec(sid, a.idx), b: R.rec(sid, b.idx), town: R.town(sid) }, sid, vars: { why: 'a goat', fa: a.name.last, fb: b.name.last, step: 0 } });
  befriend(a, c, 1);
  c.personality.temper = 0.1;
  c.personality.kindness = 0.95;
  a.personality.temper = 0.1;
  let calmed = 0;
  for (let i = 0; i < 40 && !calmed; i++) {
    const th = make();
    stepIn(w.S, th, new RNG(i));
    if (th.vars.calmA) {
      calmed++;
      assert.match(th.hist.at(-1).text, new RegExp(`${c.name.first}.*friend`));
    }
    w.S.end(th, 'over');
  }
  assert.ok(calmed);
  // You know one of them.
  const th = make();
  w.g.sim.repEntry(sid, a.idx).v = 70;
  assert.equal(tiePl(w.S, w.pid, a, sid).k, 'friend');
  assert.ok(closeTo(w.S, w.pid).some((q) => q.name.startsWith(a.name.first)));
  w.S.daily(w.g.day + 1);
  assert.ok(th.seenBy?.[w.pid], 'word reached you');
  const p = peopleIn(w.S, th, w.pid).find((q) => q.name.startsWith(a.name.first));
  assert.ok(p.you && p.why && p.want);
  if (th.done) return;
  // Why, from their own mouth; and a word from someone they listen to.
  const na = npcOf(w.C, a);
  const t = sagaTopics(na, w.g).find((q) => q.id === 'sgy_why');
  assert.ok(t);
  assert.ok(sagaRespond(na, w.g, t.id, t.arg).lines.join(' ').length > 20);
  th.vars.calmA = false;
  const nc = npcOf(w.C, c);
  w.g.sim.repEntry(sid, c.idx).v = 90;
  const k = sagaTopics(nc, w.g).find((q) => q.id === 'sgy_kin');
  assert.ok(k, 'a friend of theirs');
  const ask = sagaRespond(nc, w.g, k.id, k.arg);
  assert.ok(ask.choices.length);
  w.S.rng = () => Object.assign(new RNG(1), { chance: (x) => x > 0 });
  sagaRespond(nc, w.g, ask.choices[0].id, ask.choices[0].arg);
  assert.ok(th.vars.calmA);
  assert.ok(!sagaTopics(nc, w.g).some((q) => q.id === 'sgy_kin'), 'asked once');
  assert.deepEqual(w.faults, []);
});

test('the one you married stands with you, and what you do for one is noticed by others', () => {
  const w = realm();
  const th = w.S.begin('succession', compose(w.S, w.civ, { force: true }));
  const p = th.vars.p.find((q) => q.sid === th.vars.cap && typeof q.idx === 'number');
  const sp = speaker(w.S, th, p).rec;
  sp.spouse = w.pid;
  w.g.sim.renown.set(th.vars.cap, 60);
  const c = standFor(w.S, th, w.pid);
  assert.ok(c);
  assert.ok(p.why.some((q) => q.k === c.k && q.tag === 'tie' && q.v > 0.4));
  const [a, b] = strangers(w.C);
  befriend(a, b, 1);
  const was = w.g.sim.repEntry(w.C.settlement.id, b.idx).v;
  w.S.reward({ title: 'A thing', reward: { fame: 1 }, giver: R.rec(w.C.settlement.id, a.idx) }, w.pid);
  assert.ok(w.g.sim.repEntry(w.C.settlement.id, b.idx).v > was);
});

test('the quest log: everything under a heading, told in the same order, and all of it inside the window', () => {
  const w = realm();
  const sid = w.C.settlement.id;
  const [a, b] = strangers(w.C);
  let q = log(w.g, 'todo');
  assert.match(draw(q, w.g), /Nothing to do just now/);
  const th = w.S.begin('feud', { cast: { a: R.rec(sid, a.idx), b: R.rec(sid, b.idx), town: R.town(sid) }, sid, vars: { why: 'a goat', fa: a.name.last, fb: b.name.last, step: 0 } });
  const t = th.tasks[0];
  w.S.hear(w.pid, t);
  assert.match(draw(q, w.g), /YOU COULD TAKE ON/);
  w.S.accept(t, R.pl(w.pid));
  const page = draw(q, w.g);
  for (const h of ['YOU\'VE TAKEN ON', 'WHAT TO DO', 'WHAT YOU GET', 'WHO IT\'S FOR', 'THE STORY SO FAR', 'Mark on map', 'Give up']) assert.ok(page.includes(h), h);
  assert.ok(page.indexOf('WHAT TO DO') < page.indexOf('WHO IT\'S FOR'));
  q.setTab('stories');
  assert.match(draw(q, w.g), /WHO'S IN IT, AND WHY[^]*Why: /);
  // A great event: four leaves, turned with the arrows; the claimant's reason on the first.
  const o = compose(w.S, w.civ, { force: true });
  const big = w.S.begin('succession', o);
  big.vars.known[w.pid] = { p: {}, c: {}, at: w.S.now };
  q.onKey({ code: 'Digit3' }, w.g);
  assert.equal(q.tab, 'events');
  assert.ok(draw(q, w.g).includes('Why: '));
  q.onKey({ code: 'ArrowRight' }, w.g);
  assert.match(draw(q, w.g), /YOU HAVEN'T ASKED/);
  q.onKey({ code: 'ArrowRight' }, w.g);
  assert.match(draw(q, w.g), /WHAT YOU COULD DO/);
  q.onKey({ code: 'ArrowRight' }, w.g);
  q.onKey({ code: 'ArrowRight' }, w.g);
  assert.match(draw(q, w.g), /DAY BY DAY/);
  q.onKey({ code: 'Digit4' }, w.g);
  assert.match(draw(q, w.g), /THOSE CLOSE TO YOU/);
  // A long list keeps the one chosen in sight.
  q = log(w.g, 'stories');
  for (let i = 0; i < 30; i++) w.S.threads.push({ ...th, id: 5000 + i, title: `A Story of Some Length, the ${i}th`, kids: [], tasks: [], hist: [], touched: { [w.pid]: 1 } });
  for (let i = 0; i < 30; i++) {
    const e = q.entries(w.g)[q.sel];
    assert.ok(draw(q, w.g).includes(e.th.title.split(' ').slice(0, 3).join(' ')));
    q.onKey({ code: 'KeyS' }, w.g);
  }
  assert.ok(q.scroll > 0);
});

test('older worlds are brought up to it', () => {
  assert.ok(STEPS.some((s) => s.to === '1.55.0'));
  assert.ok(compareVersions(GAME_VERSION, '1.55.0') >= 0);
});
