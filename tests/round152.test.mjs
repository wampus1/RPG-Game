// Round 152: wars with aims. A ruler puts it to a council, and anyone near
// hears of it days before; the war's for something; neighbours come in or
// stay out; and it's the councils, the soldiers, or a wedding that end it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, stubUI } from './helpers.mjs';
import { composeWar, grumbling, lean, sway, warBrewing, warCouncil, warHeld } from '../src/sim/saga/motifs/conquest.js';
import { compose } from '../src/sim/saga/motifs/succession.js';
import { claimant, reason, recOfClaimant, speaker, stance } from '../src/sim/saga/arc.js';
import { MOTIFS } from '../src/sim/saga/core.js';
import { sagaTopics, sagaRespond } from '../src/sim/saga/talk.js';
import { residents } from '../src/sim/mind/common.js';
import { DAY } from '../src/sim/econ.js';
import { QuestWindow } from '../src/ui/quests.js';
import { Grid } from '../src/ui/ascii.js';
import { RNG } from '../src/util/rng.js';
import { GAME_VERSION, compareVersions } from '../src/version.js';
import { STEPS } from '../src/game/migrate.js';

const M = MOTIFS.conquest;
const pump = (S) => {
  for (let i = 0; i < 9 && S.queue.length; i++) for (const ev of S.queue.splice(0)) S.handle(ev);
};
// Two realms with a quarrel, and `a`'s council called.
function world({ why = null, before = null, seed = 777 } = {}) {
  const g = makeGame(seed, { learned: true, wg: 10 });
  const S = g.sim.saga;
  const faults = [];
  S.fault = (th, e) => faults.push(e);
  const W = g.sim.war;
  const R = g.sim.realms;
  // (Only the two of them, and those nearest, are laid out: it's slow.)
  const live = R.civs.filter((c) => R.members(c).length);
  let pair = null;
  for (const a of live) for (const b of live) {
    const p = a !== b && R.members(b).length > 1 && g.sim.politics.strength(a) >= g.sim.politics.strength(b) * 0.9 && !g.sim.politics.bound(a, b) && W.nearestPair(a, b, 99, false);
    if (!p || R.isCapital(p[1])) continue;
    const d = Math.hypot(p[0].cx - p[1].cx, p[0].cz - p[1].cz);
    if (!pair || d < pair.d) pair = { a, b, d, near: p[1] };
  }
  const mid = (c) => g.world.ow.settlements[R.realm(c).capital];
  const far = (c) => Math.min(...[pair.a, pair.b].map((x) => Math.hypot(mid(x).cx - mid(c).cx, mid(x).cz - mid(c).cz)));
  const cs = live.sort((x, y) => far(x) - far(y)).slice(0, 5);
  for (const c of cs) {
    if (c === pair.a || c === pair.b) for (const s of R.members(c)) g.sim.layoutOf(s.id);
    R.court(c, g.sim.layoutOf(R.realm(c).capital), g.day, new RNG(c.id + 1));
  }
  pump(S);
  const { a, b } = pair;
  const w = { g, S, W, R, faults, a, b, near: pair.near, La: g.sim.layoutOf(R.realm(a).capital), Lb: g.sim.layoutOf(R.realm(b).capital), cs };
  if (before) before(w);
  assert.equal(warCouncil(S, a, b, why || { k: 'land', text: 'the land between them' }), true);
  w.th = S.live().find((t) => t.m === 'conquest');
  w.v = w.th.vars;
  return w;
}
const lean1 = (w, k, side, v = 2) => {
  for (const q of w.v.council[k]) reason(q, side, 'test', v, 'the test says so', { max: 9 });
  w.v.resolve[k] = side === 'fight' ? 0.9 : -0.9;
};
const decide = (w) => {
  w.g.day = Math.floor(w.v.gather / DAY);
  w.g.minute = 721;
  M.nodes[w.th.node].hour(w.th, w.S, new RNG(5));
  pump(w.S);
};
const toWar = (o) => {
  const w = world(o);
  lean1(w, 'a', 'fight');
  decide(w);
  assert.equal(w.th.node, 'war');
  w.war = w.W.wars.find((q) => q.id === w.v.war);
  return w;
};
const day = (w, rng = new RNG(w.g.day * 31 + 7)) => {
  w.g.day++;
  w.g.minute = 5;
  M.nodes[w.th.node].day(w.th, w.S, rng);
  pump(w.S);
};
const talk = (w, r, L) => {
  const npc = { rec: r, settlement: L.settlement, layout: L, rng: new RNG(r.idx + 5), id: 900000 + r.idx, dead: false };
  return { topics: () => sagaTopics(npc, w.g).filter((q) => q.id.startsWith('sgwr_')), say: (id, arg) => sagaRespond(npc, w.g, id, arg) };
};
const sure = (w, fn) => {
  const was = w.g.hero;
  w.g.hero = { stats: { cha: 40 } };
  try {
    return fn();
  } finally {
    w.g.hero = was;
  }
};
// (Nothing left to chance: always, or never.)
const dice = (v) => Object.assign(new RNG(1), { chance: (p) => (v ? p > 0 : p >= 1) });
const page = (w) => {
  const ui = stubUI();
  ui.game = w.g;
  ui.mouseCell = { x: -1, y: -1 };
  const q = new QuestWindow(ui);
  q.tab = 'events';
  q.sel = Math.max(0, q.entries(w.g).findIndex((e) => e.arc === w.th));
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
  return all;
};

test('a ruler with a quarrel puts it to a council first, and nobody\'s at war for days', () => {
  const w = world();
  assert.equal(w.th.node, 'council');
  assert.equal(w.W.wars.length, 0);
  assert.ok(w.v.gather >= w.S.now + 2 * DAY, 'two days\' warning at the least');
  assert.equal(warBrewing(w.S, w.a), true);
  assert.equal(warCouncil(w.S, w.b, w.a, { k: 'raids', text: 'raids' }), true, 'held: they\'ve one on their hands');
  assert.equal(w.S.live().filter((t) => t.m === 'conquest').length, 1);
  assert.ok(w.v.council.a.length >= 2 && w.v.council.b.length >= 2);
  for (const k of ['a', 'b']) for (const q of w.v.council[k]) assert.ok(q.who && q.why.length);
  assert.equal(w.v.aim.k, 'town');
  assert.equal(w.S.facts.last('gather', 1).civs[1], w.b.id);
  assert.deepEqual(w.faults, []);
});

test('anyone in either realm is told which day the council sits, before it does', () => {
  const told = [];
  const w = world();
  w.S.tell = (pid, text) => told.push(text);
  w.v.known = {};
  // (Standing in it is as good as living there.)
  const t = w.g.world.ow.settlements[w.v.aim.sid];
  const at = w.g.sim.layoutOf(t.id);
  w.S.players = () => [{ p: { x: t.x ?? at.x, z: t.z ?? at.z }, pid: 'host' }];
  w.g.world.ow.settlementAt = () => t;
  day(w);
  const line = told.find((q) => /talk of war/.test(q));
  assert.ok(line);
  assert.match(line, new RegExp(`day ${Math.floor(w.v.gather / DAY)}`));
  assert.ok(w.v.gather - w.S.now >= DAY);
  assert.deepEqual(w.faults, []);
});

test('the council can say no; or yes, and then the war is for something', () => {
  const no = world();
  lean1(no, 'a', 'peace');
  assert.ok(sway(no.th, 'a') < 0);
  decide(no);
  assert.equal(no.th.outcome, 'war_stood_down');
  assert.equal(no.W.wars.length, 0);
  assert.ok(no.W.truce(no.a, no.b, no.g.day + 5));
  const yes = toWar();
  assert.deepEqual(yes.war.aim, yes.v.aim);
  assert.equal(warHeld(yes.S, yes.war), true);
  assert.equal(yes.W.suePeace(yes.war, yes.g.day + 6, new RNG(1)), null, 'the councils settle it now');
  assert.equal(yes.S.facts.list.filter((f) => f.k === 'war').length, 1, 'told once');
  const chain = yes.S.facts.tale([yes.S.facts.last('war', 2).id]);
  assert.ok(chain.some((f) => f.k === 'gather'), 'the war knows what it came of');
  assert.deepEqual([...no.faults, ...yes.faults], []);
});

test('amends, carried in time, can stop it', () => {
  const w = world();
  w.Lb.econ.treasury = 500;
  const was = w.La.econ.treasury;
  const before = sway(w.th, 'a');
  M.tasks.amends.done(w.th, {}, { t: 'pl', pid: 'host' }, w.S);
  assert.equal(w.La.econ.treasury, was + 80);
  assert.ok(sway(w.th, 'a') < before);
  lean1(w, 'a', 'peace');
  decide(w);
  assert.equal(w.th.outcome, 'war_amends');
  assert.deepEqual(w.faults, []);
});

test('the more a conqueror takes, the more the neighbours lean to the other side; one that\'s sure comes in with an army', () => {
  const w = toWar();
  const p = w.v.p.find((q) => !q.in && !q.gone && speaker(w.S, w.th, q));
  assert.ok(p, 'somebody next door');
  p.why = [];
  w.war.captured = [{ sid: 0, by: w.a.id, day: 1 }, { sid: 1, by: w.a.id, day: 1 }];
  w.war.start = w.g.day - 3;
  const c = w.g.world.ow.civs[p.civ];
  reason(p, 'b', 'like', 0.3, 'they have been good neighbours');
  M.nodes.war.day(w.th, w.S, dice(true));
  assert.ok(p.why.some((q) => q.tag === 'next' && q.v > 0.3));
  assert.equal(stance(w.th, p).k, 'b');
  assert.equal(p.in, 'b');
  assert.ok(w.war.b.includes(c.id), 'really in it');
  assert.ok(w.S.facts.last('joined', 1, (f) => f.civs[0] === c.id));
  assert.deepEqual(w.faults, []);
});

test('a council that\'s had enough gets a table, and nobody marches till they\'ve sat at it', () => {
  const w = toWar();
  w.war.start = w.g.day - 8;
  lean1(w, 'a', 'peace');
  lean1(w, 'b', 'peace');
  w.v.p = [];
  M.nodes.war.day(w.th, w.S, Object.assign(new RNG(3), { chance: (p) => p > 0.35 }));
  assert.equal(w.th.node, 'parley');
  w.war.plan = null;
  w.W.warTick(w.war, w.g.day, new RNG(2));
  assert.equal(w.war.plan, null);
  decide(w);
  assert.ok(w.th.done || w.th.node === 'war');
  if (w.th.done) assert.ok(!w.W.wars.includes(w.war));
  assert.deepEqual(w.faults, []);
});

test('it ends by how it went: the town given up, beaten by those who came in, or nothing to show for it', () => {
  const end = (score, setup = () => {}) => {
    const w = toWar();
    w.v.p = [];
    w.war.score = score;
    for (const k of ['a', 'b']) {
      w.v.resolve[k] = 0;
      for (const q of w.v.council[k]) q.why = [];
    }
    setup(w);
    w.v.asker = 'a';
    w.S.go(w.th, 'parley');
    w.g.day += 2;
    w.g.minute = 721;
    M.nodes.parley.hour(w.th, w.S, dice(false));
    pump(w.S);
    assert.deepEqual(w.faults, []);
    return w;
  };
  const won = end(50);
  assert.equal(won.th.outcome, 'war_won');
  assert.equal(won.g.world.ow.settlements[won.v.aim.sid].civ, won.a);
  assert.equal(won.war.over.terms, 'ceded');
  const beaten = end(-50, (w) => w.war.b.splice(1));
  assert.equal(beaten.th.outcome, 'war_lost');
  const many = end(-50, (w) => {
    const c = w.cs.find((q) => q !== w.a && q !== w.b && !w.W.atWar(q));
    w.W.join(w.war, 'b', c, w.g.day, 'to help');
  });
  assert.equal(many.th.outcome, 'war_coalition');
  const none = end(0, (w) => {
    w.war.a.splice(1);
    w.war.b.splice(1);
  });
  assert.equal(none.th.outcome, 'war_bled');
  assert.equal(none.war.over.victor, null);
});

test('one realm at a time is made to serve another', () => {
  const run = (recent) => {
    const w = toWar();
    if (recent) w.S.facts.add({ k: 'yoke', w: 7, civs: [w.cs[0].id, w.cs[1].id], text: 'Another realm was made to serve.' });
    w.war.start = w.g.day - 8;
    w.war.score = 140;
    M.nodes.war.day(w.th, w.S, dice(false));
    pump(w.S);
    assert.deepEqual(w.faults, []);
    return w;
  };
  assert.equal(run(false).th.outcome, 'war_yoke');
  assert.equal(run(true).th.outcome, 'war_won');
});

test('soldiers talked out of it one at a time can end a war by going home', () => {
  const w = toWar();
  w.war.start = w.g.day - 8;
  const gs = residents(w.La).filter((r) => r.job === 'guard' && !w.v.council.a.some((q) => q.idx === r.idx && q.sid === w.La.settlement.id) && r.ruler === undefined);
  assert.ok(gs.length);
  w.th.node = 'war';
  const t = talk(w, gs[0], w.La);
  const topic = t.topics().find((q) => q.id === 'sgwr_guard');
  assert.ok(topic);
  sure(w, () => t.say('sgwr_guard', topic.arg));
  assert.ok(w.v.refuse.a <= 1);
  w.v.refuse.a = 6;
  assert.ok(grumbling(w.S, w.th, 'a') > 0);
  M.nodes.war.day(w.th, w.S, dice(true));
  pump(w.S);
  assert.equal(w.th.outcome, 'war_mutiny');
  assert.ok(w.S.facts.last('mutiny', 1));
  assert.deepEqual(w.faults, []);
});

test('a wedding, once somebody\'s said it, is as good as a victory: two people really are married', () => {
  const w = toWar();
  w.v.p = [];
  w.war.score = 0;
  w.war.a.splice(1);
  w.war.b.splice(1);
  for (const k of ['a', 'b']) for (const q of w.v.council[k]) q.why = [];
  w.v.wed = 'host';
  w.v.asker = 'b';
  w.S.go(w.th, 'parley');
  w.g.day += 2;
  w.g.minute = 721;
  M.nodes.parley.hour(w.th, w.S, Object.assign(new RNG(1), { chance: (p) => p > 0.8 }));
  pump(w.S);
  assert.equal(w.th.outcome, 'war_wed');
  const f = w.S.facts.last('peace_wed', 1);
  assert.equal(f.by, 'host');
  assert.ok(w.g.sim.politics.bound(w.a, w.b));
  assert.deepEqual(w.faults, []);
});

test('anyone can speak to a council, a ruler, a neighbour: and be heard', () => {
  const w = world();
  const q = w.v.council.a.find((o) => o.sid === w.La.settlement.id);
  const t = talk(w, w.La.npcs[q.idx], w.La);
  const topic = t.topics().find((o) => o.id === 'sgwr_seat');
  assert.ok(topic);
  const a1 = t.say(topic.id, topic.arg);
  const no = a1.choices.find((c) => c.arg.endsWith('peace'));
  const was = lean(q);
  for (let i = 0; i < 6 && lean(q) >= was; i++) {
    sure(w, () => t.say(no.id, no.arg));
    w.g.day++;
  }
  assert.ok(lean(q) < was);
  const r = recOfClaimant(w.S, claimant(w.th, 'b'));
  const tr = talk(w, r, w.Lb);
  const about = tr.topics()[0];
  assert.equal(about.id, 'sgwr_ruler');
  assert.ok(tr.say(about.id, about.arg).choices.length >= 2);
  const i = w.v.p.findIndex((p) => speaker(w.S, w.th, p));
  if (i >= 0) {
    const sp = speaker(w.S, w.th, w.v.p[i]);
    const tn = talk(w, sp.rec, w.g.sim.layoutOf(w.v.p[i].sid));
    const ask = tn.topics().find((o) => o.id === 'sgwr_realm');
    assert.equal(tn.say(ask.id, ask.arg).choices.length, 3);
  }
  const all = page(w);
  assert.match(all, /THE COUNCIL/);
  assert.match(all, /WHAT YOU COULD DO/);
  assert.deepEqual(w.faults, []);
});

test('where someone plays the ruler, it\'s theirs to answer: amends, or peace, only by their word', () => {
  const w = world({ before: (q) => {
    q.g.sim.crown.crownPlayer(q.b, 'host', 'You', 'granted', q.g.day);
    pump(q.S);
  } });
  assert.equal(claimant(w.th, 'b').by, 'player');
  const it = w.g.sim.crown.realms[w.b.id].agenda.find((q) => q.key === `council:${w.th.id}`);
  assert.ok(it, 'and it\'s on their agenda');
  assert.deepEqual(it.opts[0].fx.saga, [w.th.id, 'amends']);
  lean1(w, 'a', 'fight');
  decide(w);
  assert.equal(w.th.node, 'war');
  const war = w.W.wars.find((q) => q.id === w.v.war);
  assert.equal(warHeld(w.S, war), false);
  war.start = w.g.day - 9;
  lean1(w, 'a', 'peace');
  M.nodes.war.day(w.th, w.S, Object.assign(new RNG(3), { chance: (p) => p > 0.35 }));
  assert.ok(w.g.sim.crown.realms[w.b.id].agenda.some((q) => q.key === `peace:${war.id}`), 'they ask');
  assert.ok(w.W.wars.includes(war), 'no peace made behind their back');
  assert.deepEqual(w.faults, []);
});

test('a neighbour in trouble tempts a grasping ruler; other arcs still begin while a war is on', () => {
  const w = world();
  const r = w.R.ruler(w.a);
  r.personality = { ...r.personality, temper: 0.95, kindness: 0.05 };
  const none = w.W.reasons(w.a, w.b, w.g.day).some((q) => q.k === 'weak');
  w.S.facts.add({ k: 'ruler_dead', w: 6, civs: [w.b.id], text: 'Their ruler died.' });
  const got = w.W.reasons(w.a, w.b, w.g.day).find((q) => q.k === 'weak');
  assert.equal(none, false);
  const strong = w.g.sim.politics.strength(w.a) >= w.g.sim.politics.strength(w.b);
  const [x, y] = w.W.nearestPair(w.a, w.b, 99, false);
  if (strong && Math.hypot(x.cx - y.cx, x.cz - y.cz) <= 30) assert.ok(got && got.f);
  assert.ok(compose(w.S, w.a, { force: true, dead: false }) !== undefined);
  assert.ok(composeWar(w.S, w.a, w.b, { k: 'land', text: 'x' }));
});

test('a war is kept in a save, with its council and its aim', () => {
  const w = toWar();
  day(w);
  const data = JSON.parse(JSON.stringify(w.g.serialize()));
  const g2 = new w.g.constructor({ seed: data.seed, renderer: w.g.renderer, audio: null, ui: w.g.ui, save: data });
  const t2 = g2.sim.saga.thread(w.th.id);
  assert.deepEqual(t2.vars.council, JSON.parse(JSON.stringify(w.v.council)));
  assert.deepEqual(g2.sim.war.wars.find((q) => q.id === w.v.war).aim, w.v.aim);
  if (!t2.done) M.nodes[t2.node].day(t2, g2.sim.saga, new RNG(1));
  page(w);
  assert.ok(compareVersions(GAME_VERSION, '1.52.0') >= 0);
  assert.ok(STEPS.some((s) => s.to === '1.52.0'));
});
