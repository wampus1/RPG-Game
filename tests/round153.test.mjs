// Round 153: quarrels over a faith, and outlaws with a name; and what a great
// story leaves behind it: grudges, songs, and somebody writing it all down.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, stubUI } from './helpers.mjs';
import { composeSchism, judgeOf, leaning } from '../src/sim/saga/motifs/schism.js';
import { composeOutlaw, strength } from '../src/sim/saga/motifs/outlaw.js';
import { composeRising, strength as risingStrength } from '../src/sim/saga/motifs/rising.js';
import { claimant, count, reason, recOfClaimant, speaker, stance } from '../src/sim/saga/arc.js';
import { grudge, isSore, legacy, songsIn } from '../src/sim/saga/legacy.js';
import { MOTIFS } from '../src/sim/saga/core.js';
import { sagaTopics, sagaRespond } from '../src/sim/saga/talk.js';
import { alive, DAY } from '../src/sim/econ.js';
import { addItem, countItem } from '../src/game/inventory.js';
import { religionOf, realmFaith } from '../src/sim/culture.js';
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
function world(seed = 777) {
  const g = makeGame(seed, { learned: true, wg: 10 });
  const S = g.sim.saga;
  const faults = [];
  S.fault = (th, e) => faults.push(e);
  // (One realm laid out at a time, as it's looked at: it's slow.)
  const caps = function* () {
    for (const civ of g.world.ow.civs) {
      const ms = g.sim.realms.members(civ);
      if (ms.length < 2) continue;
      for (const q of ms.slice(0, 5)) g.sim.layoutOf(q.id);
      const L = g.sim.layoutOf(g.sim.realms.realm(civ).capital);
      if (!L || !L.econ) continue;
      g.sim.realms.court(civ, L, g.day, new RNG(civ.id + 1));
      pump(S);
      S.threads.length = 0;
      if (g.sim.realms.ruler(civ)) yield { civ, L };
    }
  };
  return { g, S, faults, caps };
}
// A town quarrelling (`seat`: a capital, or not), over `about` if given.
function quarrel({ seat = false, about = null, seed = 777 } = {}) {
  const w = world(seed);
  for (const { civ, L: C } of w.caps()) {
    for (const L of w.g.sim.realms.memberLayouts(civ)) {
      if ((L === C) !== seat || residents(L).length < 24) continue;
      const o = composeSchism(w.S, L, new RNG(L.settlement.id + 3), { force: true });
      if (!o) continue;
      if (about) Object.assign(o.vars.about, about);
      const th = w.S.begin('schism', o);
      pump(w.S);
      return { ...w, M: MOTIFS.schism, th, v: th.vars, civ, L, cap: C };
    }
  }
  throw new Error('nowhere to quarrel');
}
function hunted({ seat = false, seed = 777, before = null } = {}) {
  const w = world(seed);
  const B = w.g.sim.bandits;
  for (const { civ, L: C } of w.caps()) {
    for (const L of w.g.sim.realms.memberLayouts(civ)) {
      if ((L === C) !== seat) continue;
      const rng = new RNG(L.settlement.id + 9);
      const band = B.form(L.settlement, rng, w.g.day);
      if (!band) continue;
      while (band.members.length < 5) band.members.push(B.outlaw(rng, L.settlement.style));
      if (before) before(w, band, L);
      const o = composeOutlaw(w.S, band, { force: true });
      if (!o || o.vars.cap !== L.settlement.id) {
        band.done = true;
        continue;
      }
      const th = w.S.begin('outlaw', o);
      pump(w.S);
      return { ...w, M: MOTIFS.outlaw, th, v: th.vars, civ, L, cap: C, band };
    }
  }
  throw new Error('no outlaws');
}
// Everyone (or only some kinds) made firmly for one side.
const all = (w, side, only = null, but = null) => {
  w.v.p.forEach((p) => {
    if ((only && !only.includes(p.k)) || (but && but.includes(p.k))) return;
    p.why = [];
    reason(p, side, 'test', 3, 'the test says so', { max: 9 });
  });
};
const noon = (w, rng = new RNG(5)) => {
  if (w.th.node !== 'standoff') w.S.go(w.th, 'standoff');
  w.g.day = Math.floor(w.v.gather / DAY);
  w.g.minute = 721;
  w.M.nodes.standoff.hour(w.th, w.S, rng);
  pump(w.S);
};
const dice = (v) => Object.assign(new RNG(1), { chance: (p) => (v ? p > 0 : p >= 1) });
const talk = (w, r, L = w.L) => {
  const npc = { rec: r, settlement: L.settlement, layout: L, rng: new RNG(r.idx + 5), id: 900000 + r.idx, dead: false };
  return { topics: () => sagaTopics(npc, w.g), say: (id, arg) => sagaRespond(npc, w.g, id, arg) };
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
const T = (w) => `t${w.th.id}`;
const page = (w) => {
  const ui = stubUI();
  ui.game = w.g;
  ui.mouseCell = { x: -1, y: -1 };
  const q = new QuestWindow(ui);
  q.tab = 'events';
  q.sel = Math.max(0, q.entries(w.g).findIndex((e) => e.arc === w.th));
  let text = '';
  for (let d = 0; d < 16; d++) {
    // (Round 155: every leaf of it.)
    q.page = d % 4;
    const G = new Grid(q.w, q.h);
    const put = G.text.bind(G);
    G.text = (x, y, s, ...o) => {
      text += `${s}\n`;
      return put(x, y, s, ...o);
    };
    q.dscroll = (d >> 2) * 9;
    q.hits = [];
    q.draw(G, w.g);
  }
  assert.ok(!/undefined|NaN|\[object/.test(text), text);
  return text;
};
const know = (w) => {
  const r = residents(w.L).find((q) => q.age === 'adult' && !w.v.c.some((c) => c.ref.idx === q.idx) && !w.v.p.some((p) => p.idx === q.idx) && q.idx !== w.v.friend && q.ruler === undefined && q.job !== 'mayor');
  const t = talk(w, r);
  const top = t.topics().find((q) => /^sg[mo]_ask$/.test(q.id));
  assert.ok(top, 'anyone there can tell you of it');
  return { r, t, a: t.say(top.id, top.arg) };
};

// ------------------------------------------------------------ faith
test('a quarrel over a faith has two sides, people who weigh them, and somebody who settles it', () => {
  const w = quarrel();
  assert.equal(w.th.node, 'brewing');
  const [a, b] = w.v.c;
  assert.ok(alive(recOfClaimant(w.S, a)));
  assert.equal(recOfClaimant(w.S, b).job, 'priest');
  assert.ok(w.v.p.length >= 3);
  const j = judgeOf(w.S, w.th);
  assert.equal(j.rec, w.g.sim.realms.ruler(w.civ), 'the ruler of the realm');
  assert.ok(['forbid', 'tolerate', 'embrace'].includes(leaning(w.S, w.th).k));
  know(w);
  const p = page(w);
  assert.match(p, /WHO DECIDES/);
  w.S.go(w.th, 'standoff');
  assert.ok(w.v.gather - w.S.now >= 2 * DAY, 'at least two days\' warning');
  page(w);
  assert.deepEqual(w.faults, []);
});

test('a town that goes over to it keeps a new faith: with its own rules, and still there when saved', () => {
  const w = quarrel({ about: { k: 'rule', key: undefined, name: 'the Plain Way' } });
  const was = religionOf(w.L.settlement);
  w.v.word = 'tolerate';
  recOfClaimant(w.S, claimant(w.th, 'b')).personality.kindness = 0;
  all(w, 'a');
  noon(w);
  assert.equal(w.th.outcome, 'schism_new');
  const now = religionOf(w.L.settlement);
  assert.notEqual(now.key, was.key);
  assert.equal(now.faith, 'the Plain Way');
  assert.equal(now.taboos.length, Math.max(0, was.taboos.length - 1));
  assert.equal(realmFaith(w.civ).key, was.key, 'the realm keeps the old one');
  const g2 = reload(w.g);
  assert.equal(religionOf(g2.world.ow.settlements[w.L.settlement.id]).key, now.key);
  assert.deepEqual(w.faults, []);
});

test('from the throne down: a realm converted, and a town that would not have it', () => {
  const w = quarrel({ seat: true, about: { k: 'alms', key: undefined, name: 'the Open Hand' } });
  const was = religionOf(w.L.settlement).key;
  const same = w.g.sim.realms.members(w.civ).filter((s) => religionOf(s).key === was).length;
  w.v.word = 'embrace';
  all(w, 'a', null, ['town']);
  all(w, 'b', ['town']);
  noon(w);
  assert.equal(w.th.outcome, 'schism_throne');
  const f = realmFaith(w.civ);
  assert.equal(f.faith, 'the Open Hand');
  const keys = w.g.sim.realms.members(w.civ).map((s) => religionOf(s).key);
  assert.ok(keys.includes(f.key));
  assert.ok(keys.filter((k) => k === f.key || k === was).length >= same);
  const g2 = reload(w.g);
  assert.deepEqual(g2.sim.realms.members(g2.world.ow.civs[w.civ.id]).map((s) => religionOf(s).key), keys);
  assert.deepEqual(w.faults, []);
});

test('forbidden, with the town behind it: it breaks away, and its old rulers have a war to fight over it', () => {
  const w = quarrel({ about: { k: 'voice', key: undefined, name: 'the Small Lamp' } });
  w.v.word = 'forbid';
  all(w, 'a');
  noon(w);
  assert.equal(w.th.outcome, 'schism_split');
  const s = w.L.settlement;
  assert.notEqual(s.civ, w.civ);
  assert.equal(realmFaith(s.civ).faith, 'the Small Lamp');
  assert.equal(religionOf(s).key, realmFaith(s.civ).key);
  const why = w.g.sim.war.reasons(w.civ, s.civ, w.g.day).find((q) => q.k === 'faith');
  assert.ok(why, 'a reason for a holy war');
  assert.equal(w.S.facts.get(why.f).k, 'schism_split');
  assert.deepEqual(w.faults, []);
});

test('forbidden, with only some behind it: they hang the preacher, or the preacher goes, and founds a town', () => {
  const w = quarrel();
  w.v.word = 'forbid';
  all(w, 'b');
  all(w, 'a', ['farm']);
  w.v.soft = 0.5;
  const a = claimant(w.th, 'a');
  const n = residents(w.L).length;
  noon(w);
  assert.match(w.th.outcome, /^schism_(exile|driven)$/);
  assert.ok(residents(w.L).length < n);
  if (w.v.new !== undefined) {
    const s = w.g.world.ow.settlements[w.v.new];
    assert.ok(!s.civ, 'nobody\'s realm');
    assert.notEqual(religionOf(s).key, w.v.was);
  }
  const h = quarrel();
  h.v.word = 'forbid';
  all(h, 'b');
  all(h, 'a', ['farm']);
  const r = recOfClaimant(h.S, claimant(h.th, 'a'));
  h.g.sim.crown.of = () => null;
  h.S.sim.realms.ruler(h.civ).personality = { ...h.S.sim.realms.ruler(h.civ).personality, temper: 1, kindness: 0 };
  noon(h, dice(true));
  assert.equal(h.th.outcome, 'schism_martyr');
  assert.ok(!alive(r));
  assert.ok(a.name);
  assert.deepEqual([...w.faults, ...h.faults], []);
});

test('both of them talked round, by the same person: nobody has to leave', () => {
  const w = quarrel();
  know(w);
  for (const k of ['a', 'b']) {
    const r = recOfClaimant(w.S, claimant(w.th, k));
    const t = talk(w, r);
    assert.ok(t.topics().some((q) => q.id === 'sgm_side'));
    sure(w, () => {
      for (let d = 0; d < 12 && !(w.v.bent || {})[k]; d++) {
        t.say('sgm_bend', `${T(w)}:${k}`);
        w.g.day++;
      }
    });
    assert.ok(w.v.bent[k], `${k} would talk`);
  }
  assert.match(page(w), /sit down and talk/);
  w.v.word = 'tolerate';
  all(w, 'b');
  all(w, 'a', ['farm']);
  const b = recOfClaimant(w.S, claimant(w.th, 'b'));
  b.personality.kindness = 0.6;
  noon(w);
  assert.equal(w.th.outcome, 'schism_mended');
  assert.deepEqual(w.faults, []);
});

test('whoever rules is asked for their word, and it counts', () => {
  const w = quarrel({ seat: false });
  const items = [];
  const C = { holder: { pid: 'host' }, civ: w.civ.id };
  w.g.sim.crown.of = (c) => (c === w.civ ? C : null);
  w.g.sim.crown.addItem = (c, it) => items.push(it);
  w.S.go(w.th, 'standoff');
  assert.equal(items.length, 1);
  assert.equal(items[0].opts.length, 3);
  for (const o of items[0].opts) assert.equal(o.fx.saga[0], w.th.id);
  w.M.crownWord(w.th, w.S, 'embrace', w.civ, 'host');
  assert.equal(leaning(w.S, w.th).k, 'embrace');
  assert.deepEqual(w.faults, []);
});

// ------------------------------------------------------------ outlaws
test('an outlaw with a name: the towns, the law, and their own people all have a say', () => {
  const w = hunted();
  assert.equal(w.th.node, 'brewing');
  const a = recOfClaimant(w.S, claimant(w.th, 'a'));
  assert.equal(a, w.band.members[0]);
  assert.ok(a.title);
  const crew = w.v.p.find((p) => p.k === 'crew');
  assert.notEqual(speaker(w.S, w.th, crew).rec, a);
  know(w);
  page(w);
  for (let i = 0; i < 9 && w.th.node === 'brewing'; i++) {
    w.g.day++;
    w.M.nodes.brewing.day(w.th, w.S, new RNG(w.g.day * 31));
    pump(w.S);
  }
  assert.equal(w.th.node, 'standoff');
  assert.ok(w.v.gather - w.S.now >= 2 * DAY);
  page(w);
  const g2 = reload(w.g);
  const t2 = g2.sim.saga.live().find((t) => t.m === 'outlaw');
  assert.equal(recOfClaimant(g2.sim.saga, claimant(t2, 'a')).name.first, a.name.first);
  assert.deepEqual(w.faults, []);
});

test('sold by their own; or hidden by everyone, and a friend to the towns after', () => {
  const s = hunted();
  all(s, 'b');
  noon(s, dice(true));
  assert.equal(s.th.outcome, 'outlaw_sold');
  assert.ok(!s.g.sim.bandits.get(s.band.id));
  const f = hunted({ seat: true });
  all(f, 'a');
  noon(f, dice(false));
  assert.equal(f.th.outcome, 'outlaw_friend');
  const b = f.g.sim.bandits.get(f.band.id);
  assert.ok(b.friends.includes(f.L.settlement.id));
  assert.ok(f.g.sim.bandits.spares(b, f.L.settlement.id));
  assert.deepEqual([...s.faults, ...f.faults], []);
});

test('pardoned, they live there, and carry a spear for the town', () => {
  const w = hunted();
  const a = recOfClaimant(w.S, claimant(w.th, 'a'));
  const law = recOfClaimant(w.S, claimant(w.th, 'b'));
  law.personality.kindness = 1;
  know(w);
  const t = talk(w, law);
  sure(w, () => {
    for (let d = 0; d < 12 && !w.v.pardon; d++) {
      t.say('sgo_plead', T(w));
      w.g.day++;
    }
  });
  assert.ok(w.v.pardon);
  a.personality.kindness = 1;
  claimant(w.th, 'a').will = 0;
  w.v.tired = 'host';
  noon(w, dice(true));
  assert.equal(w.th.outcome, 'outlaw_pardoned');
  const r = residents(w.L).find((q) => q.name.first === a.name.first && q.name.last === a.name.last);
  assert.equal(r.job, 'guard');
  assert.ok(!w.g.sim.bandits.get(w.band.id));
  assert.deepEqual(w.faults, []);
});

test('a town that opens its gate: an outlaw on its throne, and their people in its watch', () => {
  const w = hunted();
  all(w, 'a');
  w.v.urged = 'host';
  noon(w, dice(false));
  assert.equal(w.th.node, 'aftermath');
  const civ = w.L.settlement.civ;
  assert.notEqual(civ, w.civ);
  const r = w.g.sim.realms.ruler(civ);
  assert.equal(`${r.name.first} ${r.name.last}`, claimant(w.th, 'a').name);
  page(w);
  for (let i = 0; i < 6 && !w.th.done; i++) {
    w.g.day++;
    w.M.nodes.aftermath.day(w.th, w.S, new RNG(3));
  }
  assert.equal(w.th.outcome, 'outlaw_king');
  assert.deepEqual(w.faults, []);
});

test('killed in the hills, another takes it up; and when they\'re all gone, it\'s over', () => {
  const w = hunted();
  const a = claimant(w.th, 'a');
  const was = a.name;
  w.band.members.shift();
  w.S.emit('bandit_down', { band: w.band.id, member: w.v.chief, by: { t: 'pl', pid: 'host' }, name: was });
  pump(w.S);
  assert.ok(!w.th.done);
  assert.notEqual(a.name, was);
  w.g.sim.bandits.wipedOut(w.band, w.g.day, 'you', { t: 'pl', pid: 'host' });
  pump(w.S);
  assert.equal(w.th.outcome, 'outlaw_slain');
  assert.deepEqual(w.faults, []);
});

test('finding who feeds them, and what you can send up the hill (or tell the law)', () => {
  const w = hunted();
  assert.ok(w.v.friend !== undefined);
  const k = know(w);
  sure(w, () => {
    for (let d = 0; d < 20 && !(w.v.found || {}).host; d++) {
      k.t.say('sgo_find', T(w));
      w.g.day++;
    }
  });
  assert.ok(w.v.found.host);
  const f = talk(w, w.L.npcs[w.v.friend]);
  assert.ok(f.topics().some((q) => q.id === 'sgo_friend'));
  addItem(w.g.player.inv, 'coin', 100);
  const before = countItem(w.g.player.inv, 'coin');
  const loot = w.band.loot;
  f.say('sgo_coin', T(w));
  assert.equal(countItem(w.g.player.inv, 'coin'), before - 40);
  assert.equal(w.band.loot, loot + 40);
  f.say('sgo_coin', T(w));
  assert.equal(countItem(w.g.player.inv, 'coin'), before - 40, 'once');
  const str = strength(w.th, w.S).b;
  const law = talk(w, recOfClaimant(w.S, claimant(w.th, 'b')));
  law.say('sgo_tell', T(w));
  assert.ok(strength(w.th, w.S).b > str);
  assert.ok(law.say('sgo_name', T(w)).lines.length);
  assert.deepEqual(w.faults, []);
});

// ------------------------------------------------------------ what's left behind
test('a family remembers; a song is made of it, and sung; and somebody writes it down', () => {
  const w = quarrel();
  const r = residents(w.L).find((q) => (q.children || []).some((i) => w.L.npcs[i] && alive(w.L.npcs[i]) && !w.L.npcs[i].migrated));
  const kid = w.L.npcs[r.children.find((i) => alive(w.L.npcs[i]))];
  assert.ok(grudge(w.S, w.L, r, { sid: w.L.settlement.id, idx: claimant(w.th, 'b').ref.idx, name: 'X' }, 'hanged') > 0);
  assert.ok(isSore(w.S, kid));
  w.v.word = 'tolerate';
  recOfClaimant(w.S, claimant(w.th, 'b')).personality.kindness = 0;
  all(w, 'a');
  noon(w);
  for (let i = 0; i < 30 && !songsIn(w.S, w.L.settlement.id).length; i++) {
    w.th.seed = i * 7919;
    legacy(w.S, w.th);
  }
  const sung = w;
  assert.ok(songsIn(w.S, w.L.settlement.id).length, 'a song');
  assert.ok(sung.S.tales.length, 'and the tale of it');
  const old = residents(sung.L).find((q) => q.age === 'elder' || q.job === 'innkeeper');
  const t = talk(sung, old);
  assert.ok(t.topics().some((q) => q.id === 'sg_song'));
  assert.match(t.say('sg_song').lines[1], /♪/);
  const g2 = reload(sung.g);
  assert.equal(g2.sim.saga.songs.length, sung.S.songs.length);
  assert.equal(g2.sim.saga.tales.length, sung.S.tales.length);
});

test('outlaws a town has hidden come down when it rises', () => {
  const w = hunted();
  w.S.end(w.th, 'outlaw_friend');
  w.L.econ.unrest = 1.4;
  const th = w.S.begin('rising', composeRising(w.S, w.L, { force: true }));
  assert.ok(th);
  const before = risingStrength(th, w.S).a;
  w.band.friends = [w.L.settlement.id];
  assert.ok(risingStrength(th, w.S).a > before);
});

test('any way they go, they go without a fault, and never the same way each time', () => {
  for (const make of [quarrel, hunted]) {
    const ends = new Set();
    for (const seed of [777, 4242, 31337]) {
      const w = make({ seed });
      const rng = new RNG(seed);
      for (let d = 0; d < 25 && !w.th.done; d++) {
        w.g.day++;
        for (const m of [5, 760]) {
          w.g.minute = m;
          const N = w.M.nodes[w.th.node];
          if (w.th.done) break;
          if (m === 5) N.day?.(w.th, w.S, rng);
          else N.hour?.(w.th, w.S, rng);
          pump(w.S);
        }
      }
      assert.ok(w.th.done);
      const n = count(w.th);
      assert.ok(n.total >= 0 && w.v.p.every((p) => p.gone || stance(w.th, p)));
      for (const h of w.th.hist) assert.ok(!/undefined|NaN|\[object|\bnull\b/.test(h.text), h.text);
      ends.add(w.th.outcome);
      assert.deepEqual(w.faults, []);
    }
    assert.ok(ends.size >= 2, [...ends].join());
  }
});

test('version', () => {
  assert.ok(compareVersions(GAME_VERSION, '1.53.0') >= 0);
  assert.ok(STEPS.some((s) => s.to === '1.53.0'));
});
