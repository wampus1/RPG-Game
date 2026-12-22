// Round 150: great stories. The world keeps its great events and what
// brought each on; a ruler's end is seen coming; and who comes after is
// fought over by people who each want it, before powers who each have their
// reasons, in ways nobody's written down, that anyone playing can lean on.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, stubUI } from './helpers.mjs';
import { compose, canSpeak, declareFor, speakAll, expose } from '../src/sim/saga/motifs/succession.js';
import { claimant, count, hinges, known, reason, recOfClaimant, running, speaker, stance, watchOf } from '../src/sim/saga/arc.js';
import { deed, turn } from '../src/sim/saga/moves.js';
import { MOTIFS } from '../src/sim/saga/core.js';
import { sagaTopics, sagaRespond } from '../src/sim/saga/talk.js';
import { alive, DAY, oldAgeRisk } from '../src/sim/econ.js';
import { addItem, countItem } from '../src/game/inventory.js';
import { QuestWindow } from '../src/ui/quests.js';
import { ageEntries } from '../src/ui/ages.js';
import { Grid } from '../src/ui/ascii.js';
import { RNG } from '../src/util/rng.js';
import { GAME_VERSION, compareVersions } from '../src/version.js';
import { STEPS } from '../src/game/migrate.js';

const reload = (game) => {
  const data = JSON.parse(JSON.stringify(game.serialize()));
  return new game.constructor({ seed: data.seed, renderer: game.renderer, audio: null, ui: game.ui, save: data });
};
const M = MOTIFS.succession;

// (What's been told to the stories, heard now.)
const pump = (S) => {
  for (const ev of S.queue.splice(0)) S.handle(ev);
};

// A world, and in it a realm whose throne would be disputed: its story begun.
function begun(seed = 777, nth = 0) {
  const g = makeGame(seed, { learned: true, wg: 10 });
  const S = g.sim.saga;
  const faults = [];
  S.fault = (th, e) => faults.push(e);
  let n = 0;
  for (const civ of g.world.ow.civs) {
    for (const q of g.sim.realms.members(civ)) g.sim.layoutOf(q.id);
    const T = g.sim.layoutOf(g.sim.realms.realm(civ).capital);
    if (!T || !T.econ) continue;
    g.sim.realms.court(civ, T, g.day, new RNG(civ.id + 1));
    pump(S);
    const o = g.sim.realms.ruler(civ) && compose(S, civ, { force: true });
    if (!o || n++ < nth) continue;
    const old = g.sim.realms.ruler(civ);
    old.failing = g.day + 6;
    const th = S.begin('succession', o);
    return { g, S, th, civ, old, faults, v: th.vars, L: g.sim.layoutOf(th.vars.cap) };
  }
  throw new Error('no realm to dispute');
}
const asNpc = (g, L, r) => ({ rec: r, settlement: L.settlement, layout: L, rng: new RNG(r.idx + 5), id: 900000 + r.idx, dead: false });
const talk = (w, r, L = w.L) => {
  const npc = asNpc(w.g, L, r);
  return { npc, topics: () => sagaTopics(npc, w.g), say: (id, arg) => sagaRespond(npc, w.g, id, arg) };
};
const dies = (w) => {
  w.g.sim.recordDeath(w.L, w.old, 'old age', null, w.g.day);
  pump(w.S);
  return w.th.node;
};
const settleNow = (w) => {
  w.v.gather = w.S.now - 1;
  M.nodes.vacant.hour(w.th, w.S, new RNG(3));
};

test('what matters is kept with what brought it on, secrets only for those who know them, and it can be followed back', () => {
  const { S, civ, g } = begun();
  const [a, b] = [civ, g.world.ow.civs.find((c) => c !== civ && !c.merged)];
  const sid = civ.capital;
  const F = S.facts;
  F.observe({ type: 'merchant_harmed', sid, host: a.id, from: b.id, how: 'killed', pid: 'host' });
  F.observe({ type: 'war_declared', war: 91, a: a.id, b: b.id, why: 'an insult' });
  F.observe({ type: 'battle', war: 91, a: a.id, b: b.id, winner: a.id, name: 'the Battle of Nowhere', dead: 9 });
  F.observe({ type: 'war_over', war: 91, a: a.id, b: b.id, victor: a.id });
  const over = F.last('war_over');
  assert.deepEqual(F.tale([F.last('battle').id], 'host').map((f) => f.k), ['merchant', 'war', 'battle']);
  assert.ok(F.depth(over) >= 3);
  assert.match(F.whyWar(91, 'host').join(' '), /merchant/);
  const s = F.add({ k: 'poison', secret: true, text: 'A secret.', civs: [a.id] });
  assert.ok(!F.knows(s, 'host') && !F.great('host', 1).includes(s));
  F.tellPid(s, 'host');
  assert.ok(F.knows(s, 'host') && !F.knows(s, 'p2'));
  F.out(s);
  assert.ok(F.knows(s, 'p2'));
  for (let i = 0; i < 600; i++) F.add({ k: 'riot', w: 1, text: `r${i}` });
  assert.ok(F.list.length <= 421 && F.get(over.id), 'the small things go first');
});

test('a ruler reigns longer than others live, and their end is seen coming', () => {
  const r = { age: 'elder', elderSince: 0 };
  assert.ok(oldAgeRisk({ ...r, ruler: 1 }, 20) < oldAgeRisk(r, 20) * 0.6);
});

test('those who want it each have a reason and things they won\'t do; the powers lean for reasons that can be told', () => {
  const w = begun();
  const { S, th, v } = w;
  assert.ok(v.c.length >= 2 && v.c[0].by === 'heir');
  for (const c of v.c) assert.ok(recOfClaimant(S, c) && c.why && c.claim && Array.isArray(c.wont));
  assert.ok(v.p.length >= 4);
  for (const p of v.p) assert.ok(speaker(S, th, p) && p.why.every((q) => q.t && Number.isFinite(q.v)));
  const n = count(th);
  assert.equal(Object.values(n.by).reduce((a, b) => a + b, 0) + n.none, n.total);
  // A second realm-story of the same realm: no.
  assert.equal(compose(S, w.civ, { force: true }), null);
  assert.deepEqual(w.faults, []);
});

test('a change of heart in whoever it turns on changes who rules', () => {
  const run = (flip) => {
    const w = begun(777);
    const { S, th, v } = w;
    dies(w);
    const [a, b] = running(th);
    for (const c of running(th).slice(2)) c.out = 'withdrew';
    // (Set level, but for one.)
    v.p.forEach((p, i) => {
      p.why = [];
      reason(p, (i % 2 ? a : b).k, 'x', 0.7, 'because');
    });
    const n = count(th);
    const hot = hinges(th, 9);
    assert.ok(hot.length, 'it turns on someone');
    if (flip) {
      for (const i of hot) {
        v.p[i].why = [];
        reason(v.p[i], n.second, 'y', 0.7, 'a word in their ear');
        if (count(th).lead === n.second) break;
      }
      assert.equal(count(th).lead, n.second);
    }
    v.c.forEach((c) => { c.will = 0.9; });
    settleNow(w);
    assert.deepEqual(w.faults, []);
    assert.ok(v.won);
    return [v.won, w.g.sim.realms.ruler(w.civ)];
  };
  const [k1, r1] = run(false);
  const [k2, r2] = run(true);
  assert.notEqual(k1, k2);
  assert.ok(r1 && r2 && r1.name.first + r1.name.last !== r2.name.first + r2.name.last);
});

test('the throne waits for the gathering, and never for ever', () => {
  const w = begun();
  const { g, civ, L, th, S } = w;
  assert.equal(dies(w), 'vacant');
  g.sim.realms.court(civ, L, g.day, new RNG(2));
  assert.equal(g.sim.realms.ruler(civ), null, 'the court leaves it be');
  th.nodeAt = S.now - 9 * DAY;
  g.sim.realms.court(civ, L, g.day, new RNG(2));
  assert.ok(g.sim.realms.ruler(civ), 'and sees to it itself, if nobody does');
  assert.ok(th.done);
});

test('everyone in it can be talked to, whatever\'s asked, and nothing breaks', () => {
  for (const dead of [false, true]) {
    const w = begun(4242);
    const { g, S, th, v, L } = w;
    if (dead) dies(w);
    addItem(g.player.inv, 'coin', 400);
    const guard = watchOf(S, th)[0];
    // Something secret, seen.
    const c0 = v.c[1];
    const f = deed({ S, th, c: c0 }, 'bribe', `${c0.name} paid someone.`, { secret: true, wit: { t: 'rec', sid: v.cap, idx: guard.idx } });
    S.facts.tellPid(f, 'host');
    const f2 = deed({ S, th, c: c0 }, 'threat', `${c0.name} frightened someone.`, { secret: true, wit: { t: 'rec', sid: v.cap, idx: guard.idx } });
    assert.ok(!S.facts.knows(f2, 'host'));
    const who = [[L, L.npcs.find((r) => alive(r) && !r.away && !r.migrated && r.age === 'adult' && r.job === 'farmer' && !v.p.some((p) => p.sid === v.cap && p.idx === r.idx) && !v.c.some((c) => c.ref.sid === v.cap && c.ref.idx === r.idx)) || guard], ...v.p.map((p) => [g.sim.layoutOf(p.sid), g.sim.layoutOf(p.sid).npcs[p.idx]]), ...running(th).map((c) => [g.sim.layoutOf(c.ref.sid), recOfClaimant(S, c)]), [L, guard]];
    if (!dead) who.splice(1, 0, [L, w.old]);
    const said = new Set();
    for (const [T, r] of who) {
      const t = talk(w, r, T);
      const open = t.topics().filter((q) => q.id.startsWith('sgs_'));
      assert.ok(open.length, `${r.name.first} (${r.job}) has something to say`);
      const queue = open.map((q) => [q, 0]);
      let n = 0;
      while (queue.length && n++ < 60) {
        const [q, deep] = queue.shift();
        said.add(q.id);
        const a = t.say(q.id, q.arg);
        assert.ok(a && a.lines.length && a.lines.every((l) => typeof l === 'string' && l && !/undefined|null|NaN|\[object/.test(l)), `${q.id}: ${JSON.stringify(a)}`);
        if (deep < 3) for (const o of a.choices || []) queue.push([o, deep + 1]);
      }
    }
    assert.deepEqual(w.faults, []);
    for (const id of ['sgs_ask', 'sgs_who', 'sgs_power', 'sgs_push', 'sgs_claim', 'sgs_pledge', 'sgs_saw', ...(dead ? ['sgs_guard'] : ['sgs_ruler', 'sgs_name'])]) assert.ok(said.has(id), id);
    assert.ok(Object.keys(known(th, 'host').p).length >= 3, 'and what they said is remembered');
  }
});

test('a good word moves a power, once a day; a town you govern is yours to speak for', () => {
  const w = begun(777);
  const { g, S, th, v } = w;
  const i = v.p.findIndex((p) => p.k !== 'town' && stance(th, p).margin < 9);
  const T = g.sim.layoutOf(v.p[i].sid);
  const t = talk(w, T.npcs[v.p[i].idx], T);
  const k = running(th)[1].k;
  const was = stance(th, v.p[i]).by[k];
  t.say('sgs_push', `t${th.id}:${i}:${k}`);
  assert.notEqual(stance(th, v.p[i]).by[k], was);
  assert.match(t.say('sgs_push', `t${th.id}:${i}:${k}`).lines[0], /said your piece/);
  assert.ok(th.touched.host, 'you\'ve had a hand in it');
  const j = v.p.findIndex((p) => p.k === 'town' && p.sid !== v.cap);
  const real = g.sim.office.holder.bind(g.sim.office);
  g.sim.office.holder = (sid) => (sid === v.p[j].sid ? { pid: 'host', name: 'You' } : real(sid));
  speaker(S, th, v.p[j]);
  assert.equal(stance(th, v.p[j]).k, null);
  assert.ok(declareFor(S, th, 'host', j, k));
  assert.deepEqual([stance(th, v.p[j]).k, stance(th, v.p[j]).firm], [k, true]);
  assert.ok(!declareFor(S, th, 'p9', j, 'a'), 'nobody else\'s to give');
});

test('on the day, in the capital, you can speak before them all: once', () => {
  const w = begun(777);
  const { g, S, th, v, L } = w;
  dies(w);
  assert.ok(!canSpeak(S, th, 'host'));
  v.gather = g.day * DAY + 23 * 60;
  g.minute = 9 * 60;
  g.teleportPlayer(L.plaza.cx, 6, L.plaza.cz);
  assert.ok(canSpeak(S, th, 'host'));
  const k = running(th)[1].k;
  const sum = () => v.p.reduce((n, p) => n + (stance(th, p).by[k] || 0), 0);
  const was = sum();
  assert.ok(speakAll(S, th, 'host', k) > 0);
  assert.ok(sum() > was);
  assert.equal(speakAll(S, th, 'host', k), null);
});

test('a poisoning found out ends a claim; a letter can be carried, or shown to a rival', () => {
  const w = begun(12345);
  const { g, S, th, v } = w;
  const c = v.c[1];
  const f = deed({ S, th, c }, 'poison', `${c.name} had something put in the cup.`, { secret: true, w: 6 });
  expose(S, th, f, 'you told the watch', 'host');
  assert.equal(c.out, 'shamed');
  assert.ok(!f.secret && S.facts.last('exposed').because.includes(f.id));

  const w2 = begun(777);
  M.nodes.brewing.day(w2.th, w2.S, new RNG(9));
  const t = w2.S.tasksOf(w2.th, 'letter')[0];
  assert.ok(t, 'a letter to carry');
  const p = w2.v.p[t.data.p];
  w2.S.accept(t, { t: 'pl', pid: 'host' });
  assert.equal(countItem(w2.g.player.inv, t.item), 1);
  const rival = running(w2.th).find((q) => q.k !== t.data.c);
  const T = w2.g.sim.layoutOf(rival.ref.sid);
  const r = talk(w2, recOfClaimant(w2.S, rival), T);
  const top = r.topics().find((q) => q.id === 'sgs_betray');
  assert.ok(top);
  r.say(top.id, top.arg);
  assert.equal(countItem(w2.g.player.inv, t.item), 0);
  assert.ok(p.why.some((q) => q.k === rival.k && q.tag === 'letter') && !p.why.some((q) => q.k === t.data.c && q.tag === 'letter'));
  assert.notEqual(t.status, 'open');
  assert.deepEqual([...w.faults, ...w2.faults], []);
  void g;
});

test('the one passed over can raise the towns: two realms, a war for it, and one of three ends, and it all saves', () => {
  for (const how of ['rebel', 'crown', 'nobody']) {
    const w = begun(4242);
    const { g, S, th, v, civ } = w;
    dies(w);
    const [a, b] = running(th);
    settleNow(w);
    assert.equal(th.node, 'aftermath');
    const won = claimant(th, v.won);
    const lost = [a, b].find((c) => c !== won);
    lost.out = null;
    v.riser = lost.k;
    v.risers = v.p.filter((p) => p.k === 'town' && p.sid !== v.cap).map((p) => p.sid);
    if (!recOfClaimant(S, lost)) continue;
    th.nodeAt = S.now - 2 * DAY;
    M.nodes.aftermath.day(th, S, new RNG(5));
    assert.deepEqual(w.faults, []);
    const kin = g.world.ow.civs[v.kin];
    assert.ok(kin && g.sim.realms.ruler(kin) && g.sim.realms.members(kin).length >= 1);
    assert.ok(g.world.ow.civs.filter((c) => c.name === kin.name).length === 1);
    assert.equal(th.node, 'war');
    const war = g.sim.war.wars.find((q) => q.id === v.war);
    assert.ok(war && /who rules in/.test(war.why));
    const G = how === 'nobody' ? reload(g) : g;
    const S2 = G.sim.saga;
    const t2 = S2.thread(th.id);
    assert.equal(S2.facts.list.length, S.facts.list.length);
    const C2 = G.world.ow.civs;
    assert.equal(C2[kin.id].name, kin.name);
    const w2 = G.sim.war.wars.find((q) => q.id === v.war);
    G.sim.war.wars = G.sim.war.wars.filter((q) => q !== w2);
    G.sim.war.past.push({ ...w2, over: { day: G.day, victor: how === 'rebel' ? kin.id : how === 'crown' ? civ.id : null } });
    M.nodes.war.day(t2, S2, new RNG(5));
    assert.deepEqual(w.faults, []);
    assert.equal(t2.outcome, { rebel: 'overthrown', crown: 'reunited', nobody: 'two_realms' }[how]);
    assert.equal(!!C2[kin.id].merged, how !== 'nobody');
    if (how === 'rebel') assert.equal(`${G.sim.realms.ruler(C2[civ.id]).name.first}`, lost.name.split(' ')[0]);
  }
});

test('claimants act by their own lights: moves worked out from who they are, and all of them in the record', () => {
  const w = begun(777);
  const { S, th, v } = w;
  const rng = new RNG(21);
  const f0 = S.facts.list.length;
  for (let i = 0; i < 8; i++) for (const c of running(th)) {
    const r = recOfClaimant(S, c);
    if (r) turn({ S, th, c, r, rng, L: w.g.sim.layoutOf(c.ref.sid) });
  }
  assert.deepEqual(w.faults, []);
  assert.ok(S.facts.list.length > f0);
  for (const c of v.c) for (const k of c.did) assert.ok(!c.wont.includes(k), `${c.name} would never ${k}`);
  assert.ok(new Set(v.c.flatMap((c) => c.did)).size >= 3);
});

test('no story where a player rules, or is named to come after', () => {
  const w = begun(777);
  const { g, S, th, civ } = w;
  S.emit('crowned_player', { pid: 'host', civ: civ.id });
  pump(S);
  assert.equal(th.outcome, 'usurped');
  g.sim.realms.realm(civ).head = 'host';
  assert.equal(compose(S, civ, { force: true }), null);
});

test('the page for it: drawn whole at every turn, telling no more than you know; the choice on it is yours', () => {
  const w = begun(777);
  const { g, S, th, v } = w;
  const ui = stubUI();
  ui.game = g;
  ui.mouseCell = { x: -1, y: -1 };
  const qw = new QuestWindow(ui);
  qw.tab = 'events';
  const page = () => {
    const G = new Grid(qw.w, qw.h);
    const bad = [];
    let text = '';
    const put = G.put.bind(G);
    G.put = (x, y, ch, ...o) => {
      if ((x < 0 || y < 0 || x >= G.w || y >= G.h) && ch !== ' ') bad.push(ch);
      return put(x, y, ch, ...o);
    };
    const t = G.text.bind(G);
    G.text = (x, y, s, ...o) => {
      text += `${s}\n`;
      return t(x, y, s, ...o);
    };
    let all = '';
    for (let d = 0; d < 16; d++) {
      qw.page = d % 4;
      qw.dscroll = (d >> 2) * 9;
      qw.hits = [];
      text = '';
      qw.draw(G, g);
      all += text;
    }
    assert.deepEqual(bad, []);
    assert.ok(!/undefined|NaN|\[object/.test(all));
    return all;
  };
  assert.equal(ageEntries(S, 'host').filter((e) => e.arc).length, 0, 'not heard of it');
  page();
  known(th, 'host').at = S.now;
  const f = deed({ S, th, c: v.c[1] }, 'bribe', 'ZZSECRET was paid.', { secret: true });
  let p = page();
  assert.ok(p.includes(v.c[1].name) && /ask /.test(p) && !p.includes('ZZSECRET'));
  S.facts.tellPid(f, 'host');
  assert.ok(page().includes('ZZSECRET'));
  dies(w);
  p = page();
  assert.match(p, /gather|vote|moot/i);
  settleNow(w);
  page();
  S.end(th, 'heir');
  p = page();
  assert.match(p, /the heir rules/);
  for (let i = 0; i < qw.entries(g).length; i++) {
    qw.sel = i;
    page();
  }
});

test('the version and its step', () => {
  assert.ok(compareVersions(GAME_VERSION, '1.50.0') >= 0);
  assert.ok(STEPS.some((s) => s.to === '1.50.0'));
});
