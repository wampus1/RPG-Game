// (Round 151) A town that's had enough: the second of the great stories
// (see ../arc.js and ../moves.js for what they share).
//
// A riot, an empty larder, a capital that takes and doesn't give: and
// someone says so louder than the rest. Often it's whoever already led the
// town's protest (see ../../mind/groups.js); a week ago they were a baker.
// Against them stands whoever answers for the crown there: the mayor, or
// the captain of the watch, who may well think they've a point. For some
// days each of them works on the farms, the workshops, the merchants, the
// temple, the old folk and the watch. Then demands go to the ruler, a day is
// set, and at noon the town comes to the square to have its answer:
//   - the ruler gives way, and things change (or are said to);
//   - people go home, or the one who led them is bought;
//   - the watch clears the square, and someone pays for it;
//   - the watch won't, and the town's its own: a free town, or sworn to
//     the neighbour who paid for the torches, or (in the capital) the
//     throne itself has fallen;
//   - and whoever led them has it now, and may be no better.
// Nobody playing is needed. Anyone playing can bring bread, carry the
// demands, speak for either side, turn a guard, or find out who's been paid.
import { motif, R, playerName, pidOf } from '../core.js';
import { layoutOf, town, townName, townMid, persuade, repWith, homeOf, purse, cap } from './lib.js';
import { alive, mayorOf, DAY } from '../../econ.js';
import { shortTitle } from '../../realms.js';
import { P as nature, residents } from '../../mind/common.js';
import { remember } from '../../mind/memory.js';
import { groupsOf } from '../../mind/groups.js';
import { feedHungry } from '../../agenda.js';
import { hash4, clamp } from '../../../util/rng.js';
import { retrain } from '../../../entities/npcgen.js';
import { removeItem } from '../../../game/inventory.js';
import {
  addClaimant, capOf, civOfArc, claimant, count, crownPid, drop, tiesDay, firstName, full, guardFor, hallPid, hearOf, hinges, known, learn, liveArcs, plain, powerName, powerOfNpc, reason, recOfClaimant, running, speaker, watchOf, stageFree } from '../arc.js';
import { WAYS, deed, turn } from '../moves.js';
import { grudge, isSore, songsIn } from '../legacy.js';
import { urge } from '../past.js';
import { callIn, castOut, expose, respond as arcRespond } from './succession.js';

const tid = (th) => `t${th.id}`;
const NOON = 12 * 60;
const REST = 18; // days before a town will rise again

const free = (r) => r && alive(r) && !r.migrated && !r.visitor && !r.away && r.age !== 'child' && r.ruler === undefined && r.soldier === undefined && r.captive === undefined && r.raid === undefined;

// What it's about: the thing most wrong here.
function cause(S, L) {
  const e = L.econ;
  if (residents(L).filter((r) => (r.hungry || 0) >= 1).length > residents(L).length * 0.15 || (e.famineDays || 0) >= 3) return { k: 'bread', text: 'bread', ask: 'bread, and the tribute stopped till there is some', why: 'they buried a neighbour who\'d gone without' };
  if (S.sim.war.warOf && S.sim.war.warOf(L.settlement.civ)) return { k: 'war', text: 'the war', ask: 'an end to paying for the war', why: 'they\'ve seen too many carts come home from the war' };
  if (S.facts.last('broken', 60, (f) => f.sid === L.settlement.id)) return { k: 'word', text: 'a promise broken', ask: 'what they were promised', why: 'they believed a promise once, and won\'t again' };
  return { k: 'tribute', text: 'the tribute', ask: 'the tribute halved', why: 'they\'re tired of watching the carts leave full' };
}

// Who'd stand up: the one who leads the town's protest already, or else the
// boldest of those with a grievance.
function leaderOf(S, L, not) {
  const g = groupsOf(L).find((q) => !q.out && ['tax', 'hunger', 'mayor', 'safety'].includes(q.k));
  const r = g && L.npcs[g.lead];
  if (free(r) && r !== not && r.job !== 'guard') return r;
  // (Round 156: and whoever's been through something: see past.js.)
  const v = (q) => urge(q, S.day) * 1.1 + nature(q).bravery + nature(q).temper * 0.5 + nature(q).sociability * 0.4 + (q.skills?.leadership || 0) * 0.5 + ((q.mem || []).some((m) => m.v < -0.5 && m.s > 0.4) ? 0.3 : 0) + (isSore(S, q) ? 0.6 : 0) + ((hash4(S.game.seed | 0, L.settlement.id, q.idx, S.day >> 3) % 1000) / 1000) * 0.5;
  return residents(L).filter((q) => free(q) && q !== not && !['mayor', 'guard', 'noble'].includes(q.job) && q.councillor === undefined).sort((a, b) => v(b) - v(a))[0] || null;
}

// Whether there's a rising in `L`: its beginnings (for Saga.begin), or null.
export function composeRising(S, L, o = {}) {
  const s = L && L.settlement;
  const civ = s && s.civ;
  if (!civ || civ.merged || !L.econ || s.haven || s.deserted || residents(L).length < 14) return null;
  const Rm = S.sim.realms.realm(civ);
  // (Round 154: where someone playing rules, it's their answer the town
  // comes for; where one governs, they've to choose where to stand. See ask.)
  const ruler = S.sim.realms.ruler(civ);
  if (!ruler) return null;
  const live = liveArcs(S);
  if (live.some((t) => (t.vars.arc === 'rising' && t.vars.civ === civ.id) || (!['war', 'outlaw'].includes(t.vars.arc) && t.vars.cap === s.id))) return null;
  if (!o.force) {
    if (!stageFree(S)) return null;
    if (S.threads.some((t) => t.m === 'rising' && t.vars.cap === s.id && (S.now - (t.ended ?? S.now)) / DAY < REST)) return null;
    if (S.sim.war.sieges && S.sim.war.sieges.some?.((q) => q.sid === s.id)) return null;
  }
  const m = mayorOf(L);
  const against = free(m) ? m : residents(L).filter((r) => free(r) && (r.job === 'guard' || r.job === 'noble')).sort((a, b) => nature(b).diligence - nature(a).diligence)[0];
  if (!against) return null;
  const lead = leaderOf(S, L, against);
  if (!lead) return null;
  const why = cause(S, L);
  return {
    sid: s.id, cast: { town: R.town(s.id) },
    vars: {
      arc: 'rising', civ: civ.id, cap: s.id, seat: Rm.capital === s.id, first: s.name, about: why, rulerName: Rm.head ? S.sim.crown.who(civ) : `${shortTitle(civ)} ${full(ruler)}`, ruler: R.rec(Rm.capital, ruler.idx),
      lead: lead.idx, against: against.idx, only: ['court', 'court_watch', 'promise', 'gift', 'threaten', 'rumour', 'abroad', 'rally', 'relief', 'arrest', 'buyout'],
      c: [], p: [], facts: [], promises: [], known: {},
    },
  };
}

// Asked as a town makes up its mind to leave its realm (Realms.unrestWeekly):
// true if it's a rising's to decide, or was not long ago.
export function risingHolds(S, L) {
  if (!S) return false;
  const sid = L.settlement.id;
  if (liveArcs(S).some((t) => !['war', 'outlaw'].includes(t.vars.arc) && t.vars.cap === sid)) return true;
  const last = S.threads.filter((t) => t.m === 'rising' && t.vars.cap === sid && t.done).pop();
  if (last && (S.now - last.ended) / DAY < REST) return true;
  const o = composeRising(S, L);
  if (o) return !!S.begin('rising', o);
  // (Another town of the realm is at it, or there's no more room on the
  // stage: they wait to see how it goes.)
  return residents(L).length >= 14 && !stageFree(S);
}

// ------------------------------------------------------------ setting out
function setOut(th, S) {
  const v = th.vars;
  const L = capOf(S, th);
  const [a, b] = [L.npcs[v.lead], L.npcs[v.against]];
  const ca = addClaimant(S, th, L, a, 'rising', a.job === 'retired' ? 'an old hand, who had meant to have a quiet year' : `${jobWord(a)}, until a week ago`);
  const cb = addClaimant(S, th, L, b, 'crown', b.job === 'mayor' ? 'the mayor, who answers for the crown here' : 'who answers for the crown here');
  // (Their own reason, if it's a real one; or else everyone's.)
  if (!['grudge', 'grief', 'wrong', 'need'].includes(ca.mk)) Object.assign(ca, { why: v.about.why, mk: 'wrong' });
  if (!['grudge', 'love'].includes(cb.mk)) cb.mk = nature(b).kindness > 0.55 ? 'kindness' : nature(b).diligence > 0.55 ? 'duty' : 'greed';
  if (!['grudge', 'love'].includes(cb.mk)) cb.why = nature(b).kindness > 0.55 ? 'they think people will die of it' : nature(b).diligence > 0.55 ? 'they swore an oath, and meant it' : 'they\'ve a good deal to lose';
  if (nature(b).kindness > 0.62) cb.wont.push('arrest');
  delete v.lead;
  delete v.against;
  for (const [k, w] of [['farm', 2], ['craft', 1], ['guild', 1], ['temple', 1], ['hearth', 1], ['watch', 2]]) {
    const p = { k, sid: v.cap, w, why: [] };
    if (speaker(S, th, p)) v.p.push(p);
  }
  const e = L.econ;
  const got = (S.sim.realms.realm(civOfArc(S, th)).aid || []).some((q) => q.sid === v.cap && S.day - q.day < 15);
  for (const p of v.p) {
    const sp = speaker(S, th, p);
    if (!sp || !sp.rec) continue;
    const n = nature(sp.rec);
    const taste = (k) => ((hash4(th.seed, sp.rec.idx, k) % 1000) / 1000 - 0.5) * 0.6;
    const sore = { farm: 0.15, craft: 0.08, hearth: 0, guild: -0.08, temple: -0.05, watch: -0.15 }[p.k];
    reason(p, 'a', 'cause', clamp(0.18 + (e.unrest || 0) * 0.16 + sore + (n.bravery - 0.5) * 0.3, 0.02, 0.7), { bread: 'my own children are hungry', war: 'it isn\'t our war', word: 'we were lied to', tribute: 'they take, and take' }[v.about.k], { set: true });
    reason(p, 'b', 'law', 0.1 + n.diligence * 0.2 + (p.k === 'watch' ? 0.12 : 0), p.k === 'watch' ? 'we swore to keep the peace' : 'there are proper ways to do things', { set: true });
    reason(p, 'b', 'fear', clamp((0.55 - n.bravery) * 0.5, 0, 0.3), 'I\'ve seen what happens to towns that try it', { own: true, set: true });
    if (songsIn(S, v.cap).some((q) => q.arc === 'rising' && ['sad', 'glad'].includes(q.mood))) reason(p, 'a', 'song', 0.08, 'there\'s a song about the last ones who tried', { set: true });
    if (got) reason(p, 'b', 'aid', 0.15, 'the capital did send something', { set: true });
    for (const c of v.c) {
      const t = taste(c.k.charCodeAt(0));
      if (Math.abs(t) > 0.1) reason(p, c.k, 'like', t, t > 0 ? `I've known ${firstName(c)} for years, and they're honest` : `I wouldn't follow ${firstName(c)} across the street`, { own: true, set: true });
    }
  }
  tiesDay(S, th);
}
const jobWord = (r) => (r.job === 'retired' ? 'an old hand' : `${/^[aeiou]/.test(r.job || '') ? 'an' : 'a'} ${r.job || 'neighbour'}`);

// ------------------------------------------------------------ day by day
function tick(th, S, rng) {
  const v = th.vars;
  for (const p of v.p) if (!p.gone && !speaker(S, th, p)) p.gone = 1;
  tiesDay(S, th);
  for (const c of [...running(th)].sort(() => rng.next() - 0.5)) {
    if (th.done || c.out) continue;
    const r = recOfClaimant(S, c);
    if (!r) {
      drop(S, th, c, 'gone');
      continue;
    }
    if (S.day < c.next) continue;
    c.next = S.day + 1;
    turn({ S, th, c, r, rng, L: capOf(S, th) });
  }
  if (v.held && S.day >= v.held) {
    v.held = 0;
    const a = claimant(th, 'a');
    if (!a.out) {
      for (const p of v.p) reason(p, 'a', 'held', 0.12, 'they locked them up, and had to let them go');
      S.note(th, `They had to let ${a.name} go. There was a crowd at the door of the cells all night.`, { news: [v.cap] });
    }
  }
  // Whoever saw the coin change hands.
  for (const id of [...v.facts]) {
    const f = S.facts.get(id);
    if (!f || !f.secret || !f.wit) continue;
    const w = layoutOf(S, f.wit.sid)?.npcs[f.wit.idx];
    if (w && alive(w) && rng.chance(0.05 + nature(w).kindness * 0.07 + nature(w).sociability * 0.05)) out(S, th, f, `${full(w)} saw it`);
  }
  for (const { p, pid } of S.players()) {
    const s = S.game.world.ow.settlementAt(p.x, p.z);
    if ((s && s.id === v.cap) || homeOf(S, pid) === v.cap) hearOf(S, th, pid, `${townName(S, v.cap)} is close to rising, over ${v.about.text}. ${claimant(th, 'a').name} speaks for those who've had enough.`);
  }
}
// A secret out: and if it's that the one who led them was paid, the whole
// thing's alight again, under someone else.
function out(S, th, f, how, pid = null) {
  const v = th.vars;
  if (f.id === v.bought && !v.again && !th.done) {
    S.facts.out(f);
    S.note(th, `It's out: ${f.text}`, { news: [v.cap], by: pid });
    const L = capOf(S, th);
    const b = claimant(th, 'b');
    const next = leaderOf(S, L, recOfClaimant(S, b));
    if (!next || next.idx === claimant(th, 'a').ref.idx) return;
    v.again = 1;
    const old = claimant(th, 'a');
    v.sold = old.name;
    old.ref = R.rec(v.cap, next.idx);
    old.name = full(next);
    old.claim = `${jobWord(next)}, who took it up when ${v.sold} was bought`;
    old.why = 'they followed someone once who sold them';
    old.out = null;
    old.way = null;
    th.cast.ca = old.ref;
    for (const p of v.p) {
      p.why = p.why.filter((q) => !(q.k === 'a' && q.tag === 'like'));
      reason(p, 'b', 'buying', -0.35, 'they thought we could be bought', { fact: f.id });
    }
    S.note(th, `${old.name} stood up on a barrel and said what everyone was thinking. It isn't over.`, { news: [v.cap] });
    return;
  }
  expose(S, th, f, how, pid);
}

// Gone, or not theirs to rise against any more?
function lost(th, S) {
  const civ = civOfArc(S, th);
  const s = town(S, th.vars.cap);
  if (civ && !civ.merged && s.civ === civ && !s.deserted && capOf(S, th)) return false;
  S.end(th, 'cut_short', `${s.name} answers to someone else now, and has other things to be angry about.`);
  return true;
}

// Nobody left on one side of it.
function onesided(th, S, rng) {
  const [a, b] = [claimant(th, 'a'), claimant(th, 'b')];
  if (a.out && a.out !== 'bought') {
    calm(th, S, 0.5);
    S.end(th, a.out === 'shamed' ? 'shamed' : 'dispersed', `With ${a.name} gone, nobody else would stand on the barrel. People went home.`, { news: [th.vars.cap] });
    return true;
  }
  if (a.out === 'bought' && (S.now - th.nodeAt) / DAY > 5) {
    calm(th, S, 0.6);
    S.end(th, 'bought', `${a.name} has a new coat, and doesn't talk about the ${th.vars.about.k === 'bread' ? 'bread' : 'old days'}. The rest have gone home.`, { news: [th.vars.cap] });
    return true;
  }
  if (b.out) {
    win(th, S, rng);
    return true;
  }
  return false;
}
const calm = (th, S, k) => {
  const e = capOf(S, th)?.econ;
  if (!e) return;
  e.unrest = (e.unrest || 0) * k;
  e.secedeVotes = 0;
};

// (Round 154) Those who lead there, and play, are asked: the ruler, for an
// answer; the town's own head, for which side of the square they'll be on.
function ask(th, S) {
  const v = th.vars;
  const civ = civOfArc(S, th);
  const a = claimant(th, 'a');
  const [rp, gp] = [crownPid(S, civ), hallPid(S, v.cap)];
  const name = townName(S, v.cap);
  const by = Math.floor(v.gather / DAY);
  const n = count(th);
  if (rp) {
    S.sim.crown.crisis(civ, S.sim.crown.of(civ), {
      key: `rising:${th.id}`, kind: 'crisis', crisis: 'rising', prio: 12, hours: 48, by: v.cap, title: `${name} demands ${v.about.ask}`,
      why: [`${a.name} speaks for them. At noon on day ${by} the town comes to the square for your answer.`, `About ${Math.round(((n.by.a || 0) / Math.max(1, n.total)) * 100)}% of ${name} stands with them.`, ...(v.seat ? ['It\'s your own capital: if the square is lost, so is the throne.'] : [])],
      opts: [{ label: 'Give them what they ask', fx: { saga: [th.id, 'grant'] }, note: 'half tribute for forty days, and ¤70 from the capital' }, { label: 'Send soldiers', fx: { saga: [th.id, 'soldiers'] } }, { label: 'Send no answer', fx: { saga: [th.id, 'silence'] }, trivial: true }],
      order: { crises: { cautious: 0, bold: 1 } },
    }, S.day, S.now);
  }
  if (gp) {
    const L = capOf(S, th);
    S.sim.office.crisis(L, S.sim.office.of(v.cap), {
      key: `rising:${th.id}`, kind: 'crisis', crisis: 'rising', prio: 12, hours: 48, title: `${name} is about to rise`,
      why: [`${a.name} will have the square full by noon on day ${by}, over ${v.about.text}. Everyone wants to know where you'll be standing.`],
      opts: [{ label: 'Keep the peace, for the crown', fx: { saga: [th.id, 'crown'] } }, { label: gp === rp ? 'Go down and hear them out' : 'Stand with them', fx: { saga: [th.id, gp === rp ? 'hear' : 'with'] }, note: gp === rp ? null : 'if they win, the free town is yours to lead' }, { label: 'Open the town\'s stores (¤40)', fx: { saga: [th.id, 'stores'] } }],
      order: { crises: { cautious: 0, bold: 1 } },
    }, S.day, S.now);
  }
}
// What they said: from the throne...
function crownWord(th, S, act, civ, pid) {
  const v = th.vars;
  if (!['grant', 'soldiers', 'silence'].includes(act) || v.answer || th.node !== 'standoff') return null;
  say(th, S, act, S.rng(th, 0x154), pid);
  return { grant: `gave ${townName(S, v.cap)} ${v.about.ask}`, soldiers: `sent soldiers to ${townName(S, v.cap)}`, silence: `sent ${townName(S, v.cap)} no answer` }[act];
}
// ...and from the town's own hall.
function hallWord(th, S, act, L, pid) {
  const v = th.vars;
  if (v.gov || th.node !== 'standoff' || !['with', 'crown', 'stores', 'hear'].includes(act)) return null;
  v.gov = act;
  v.govBy = pid;
  const name = pid ? playerName(S.game, pid, S) : 'the hall';
  const e = L.econ;
  if (act === 'with') {
    for (const p of v.p) reason(p, 'a', 'hall', p.k === 'watch' ? 0.4 : 0.28, `${name} is with us`);
    S.note(th, `${name} took down the crown's banner from the hall in ${L.settlement.name}, folded it, and went to stand with ${claimant(th, 'a').name}.`, { news: [v.cap], by: pid });
    return `stood with ${claimant(th, 'a').name}`;
  }
  if (act === 'crown') {
    for (const p of v.p) reason(p, 'b', 'hall', p.k === 'watch' ? 0.32 : 0.12, `${name} says to keep the peace`);
    S.note(th, `${name} has told the watch in ${L.settlement.name} to hold the square for the crown.`, { news: [v.cap], by: pid });
    return 'told the watch to hold the square';
  }
  if (act === 'stores') {
    e.treasury = Math.max(0, e.treasury - 40);
    feedHungry(L, S.day, name, true);
  }
  e.unrest = Math.max(0, (e.unrest || 0) - (act === 'stores' ? 0.4 : 0.2));
  for (const p of v.p) reason(p, 'a', 'hall', act === 'stores' ? -0.22 : -0.14, act === 'stores' ? `${name} opened the stores` : `${name} came down and listened`);
  S.note(th, act === 'stores' ? `${name} opened the stores in ${L.settlement.name}. There were people carrying sacks home till dark.` : `${name} came down to the square in ${L.settlement.name}, sat on a barrel, and listened till everybody had finished.`, { news: [v.cap], by: pid });
  return act === 'stores' ? 'opened the stores' : 'heard them out';
}

// What the ruler says to it: by who they are, and how it reached them.
function answer(th, S, rng) {
  const v = th.vars;
  const civ = civOfArc(S, th);
  const r = S.sim.realms.ruler(civ);
  if (!r) return;
  // (One who plays has till the day itself; saying nothing says something.)
  if (crownPid(S, civ)) {
    if (Math.floor(v.gather / DAY) <= S.day) say(th, S, 'silence', rng);
    return;
  }
  const n = nature(r);
  const yes = n.kindness * 0.75 - n.temper * 0.4 + (v.carried ? 0.22 : 0) + (count(th).by.a || 0) * 0.03 - (S.sim.war.warOf(civ) ? 0.1 : 0);
  say(th, S, rng.chance(clamp(yes, 0.05, 0.9)) ? 'grant' : rng.chance(0.25 + n.temper * 0.6 - n.kindness * 0.2) ? 'soldiers' : 'silence', rng);
}
function say(th, S, act, rng, by = null) {
  const v = th.vars;
  const cs = [claimant(th, 'a'), claimant(th, 'b')];
  if (act === 'grant') {
    v.answer = 'grant';
    const f = deed({ S, th, c: cs[1] }, 'grant', `${v.rulerName} agreed to give ${townName(S, v.cap)} ${v.about.ask}.`, { w: 4, by });
    for (const p of v.p) reason(p, 'b', 'grant', 0.4, 'they listened, didn\'t they?', { fact: f.id });
    S.note(th, `An answer from ${v.rulerName}: yes. ${townName(S, v.cap)} shall have ${v.about.ask}. Some say it's a trick.`, { news: [v.cap] });
  } else if (act === 'soldiers') {
    v.answer = 'soldiers';
    v.troops = 3 + rng.int(0, 3);
    const f = deed({ S, th, c: cs[1] }, 'soldiers', `${v.rulerName} sent ${v.troops} soldiers to ${townName(S, v.cap)} by way of an answer.`, { w: 4, by });
    for (const p of v.p) reason(p, 'a', 'soldiers', p.k === 'hearth' || p.k === 'guild' ? -0.12 : 0.28, p.k === 'hearth' || p.k === 'guild' ? 'I don\'t want to see blood on the square' : 'they sent soldiers against us', { fact: f.id });
    S.note(th, f.text, { news: [v.cap] });
  } else {
    v.answer = 'silence';
    for (const p of v.p) reason(p, 'a', 'silence', 0.14, 'they didn\'t even answer');
    S.note(th, `No answer has come from ${v.rulerName}. Whoever took the letter says it was read, and put under a paperweight.`, { news: [v.cap] });
  }
}

// ------------------------------------------------------------ noon, on the square
// How it stands: the crowd, and what's in front of it.
export function strength(th, S) {
  const v = th.vars;
  const L = capOf(S, th);
  const n = count(th);
  const share = (n.by.a || 0) / Math.max(1, n.total);
  const crowd = Math.round(residents(L).filter((r) => r.age !== 'child' && r.job !== 'guard').length * clamp(share * 0.9, 0.15, 0.9));
  const w = watchOf(S, th);
  const over = w.filter((g) => guardFor(S, th, g, 'a'));
  const stand = w.filter((g) => !over.includes(g) && (v.guards || {})[g.idx] !== null);
  // (Round 153: and whoever comes down from the hills, if they're the
  // town's own outlaws.)
  const hills = S.sim.bandits.live().filter((b) => b.friends && b.friends.includes(v.cap) && !b.hired).reduce((n, b) => n + b.members.length, 0);
  return { crowd, over, stand, hills, a: crowd + over.length * 3 + hills * 2.5, b: stand.length * 3.2 + (v.troops || 0) * 4 + 2 };
}

function decide(th, S, rng) {
  if (th.done || th.node !== 'standoff' || onesided(th, S, rng)) return;
  const v = th.vars;
  const a = claimant(th, 'a');
  const L = capOf(S, th);
  const q = strength(th, S);
  const share = (count(th).by.a || 0) / Math.max(1, count(th).total);
  // (Round 154: how many are with them matters more: with half the town at
  // your back you don't go home for bread; with a third, you do go home.)
  if (v.answer === 'grant' && (share < 0.46 || a.will < 0.45)) return reform(th, S);
  if (share < 0.34) {
    calm(th, S, 0.5);
    S.note(th, `Noon came to ${L.settlement.name}, and ${a.name} stood on the square with a dozen others. They waited an hour.`);
    return S.end(th, 'dispersed', `${a.name} went back to work the next day. Somebody had left a pie on the step.`, { news: [v.cap] });
  }
  if (q.a > q.b * 1.8 && share >= 0.4) {
    S.note(th, q.over.length ? `At noon ${q.crowd} people stood on the square in ${L.settlement.name}. ${full(q.over[0])} of the watch took off their badge, and went and stood with them.` : `At noon ${q.crowd} people stood on the square in ${L.settlement.name}, and the watch looked at them, and went home.`);
    return win(th, S, rng);
  }
  // Blows.
  const won = rng.chance(clamp(q.a / (q.a + q.b), 0.1, 0.9));
  const fell = [];
  const side = rng.shuffle([...residents(L).filter((r) => free(r) && r.age === 'adult' && r.job !== 'mayor' && nature(r).bravery > 0.55 && !v.c.some((c) => c.ref.idx === r.idx)).slice(0, 12)]);
  for (const r of side.slice(0, rng.int(1, 3))) {
    fell.push(full(r));
    grudge(S, L, r, { ...claimant(th, 'b').ref, name: claimant(th, 'b').name }, 'killed on the square');
    S.sim.recordDeath(L, r, 'the fighting on the square', null, S.day);
  }
  for (const r of residents(L)) if (rng.chance(0.4)) remember(r, { k: 'riot', v: -0.7, s: 0.7 }, S.day);
  const f = deed({ S, th, c: a }, 'blood', `There was fighting on the square in ${L.settlement.name}. ${fell.join(' and ') || 'Several people'} died.`, { w: 6 });
  v.because = [f.id];
  S.note(th, f.text, { news: [v.cap] });
  if (won) win(th, S, rng);
  else crush(th, S, rng);
}

function reform(th, S) {
  const v = th.vars;
  const L = capOf(S, th);
  const T = layoutOf(S, S.sim.realms.realm(civOfArc(S, th)).capital);
  L.econ.tributeEase = S.day + 40;
  if (T && T !== L && T.econ.treasury > 120) {
    T.econ.treasury -= 70;
    L.econ.treasury += 70;
  }
  feedHungry(L, S.day, 'the crown', true);
  L.econ.famineDays = Math.max(0, (L.econ.famineDays || 0) - 3);
  calm(th, S, 0.1);
  deed({ S, th, c: claimant(th, 'a') }, 'reform', `${L.settlement.name} asked for ${v.about.ask}, and got it.`, { w: 5 });
  S.end(th, 'reform', `${claimant(th, 'a').name} read the ruler's letter out on the square, twice, because nobody believed it the first time. The carts leave ${L.settlement.name} half empty now.`, { news: [v.cap] });
}

function crush(th, S, rng) {
  const v = th.vars;
  const a = claimant(th, 'a');
  const L = capOf(S, th);
  const r = recOfClaimant(S, a);
  const f = deed({ S, th, c: a }, 'crushed', `The rising in ${L.settlement.name} was put down.`, { w: 6, because: v.because });
  calm(th, S, 0.45);
  const ruler = S.sim.realms.ruler(civOfArc(S, th));
  // (Nobody's hanged in the name of someone playing.)
  const hard = crownPid(S, civOfArc(S, th)) ? 0 : ruler ? nature(ruler).temper + 1 - nature(ruler).kindness : 1;
  if (r && hard > 1.05 && rng.chance(0.6)) {
    S.facts.add({ k: 'hanged', w: 5, sid: v.cap, civs: [v.civ], who: [a.ref], because: [f.id], text: `${a.name} was hanged for the rising in ${L.settlement.name}.` });
    grudge(S, L, r, { ...claimant(th, 'b').ref, name: claimant(th, 'b').name }, 'hanged');
    S.sim.recordDeath(L, r, 'hanging', null, S.day);
    for (const q of residents(L)) if (rng.chance(0.5)) remember(q, { k: 'killed', n: a.name.split(' ')[0], v: -0.7, s: 0.75 }, S.day);
    S.end(th, 'martyr', `They hanged ${a.name} at dusk. By morning somebody had put flowers there, and by evening it was a great many flowers.`, { news: [v.cap] });
    return;
  }
  if (r) castOut(S, th, a, 'rising against the crown');
  S.end(th, 'crushed', `The square in ${L.settlement.name} was empty by nightfall. ${a.name} was put on the road with nothing. It'll be quiet for a while.`, { news: [v.cap] });
}

// The town's its own.
function win(th, S, rng) {
  const v = th.vars;
  const L = capOf(S, th);
  const old = civOfArc(S, th);
  const a = claimant(th, 'a');
  const b = claimant(th, 'b');
  const realms = S.sim.realms;
  const r = recOfClaimant(S, a);
  const [rp, gp] = [crownPid(S, old), hallPid(S, v.cap)];
  if (!r) return void S.end(th, 'dispersed', 'There was nobody left to give it to.');
  const f = deed({ S, th, c: a }, 'won', `${L.settlement.name} rose, with ${a.name} at its head, and the watch didn't stop it.`, { w: 7, because: [v.facts[0], ...(v.because || [])] });
  const br = recOfClaimant(S, b);
  if (br && br.job === 'mayor') {
    if (nature(br).kindness > 0.6) S.note(th, `${b.name} gave ${a.name} the keys, and asked them to be careful.`);
    else {
      S.note(th, `${b.name} left by the back door.`);
      castOut(S, th, b, 'standing with the crown');
    }
  }
  // (Round 154) Whoever governs there, and stood with them: it's theirs to
  // lead. One who didn't has no hall to go back to.
  if (gp && v.gov === 'with' && !v.seat) {
    const G = S.sim.office.holder(v.cap);
    const got = realms.secede(L, S.day, rng, null);
    if (!got) return void S.end(th, 'dispersed');
    calm(th, S, 0.2);
    v.won = 'a';
    if (!got.joined) S.sim.crown.crownPlayer(got.civ, gp, G.name, 'secession', S.day, { form: 'republic' });
    if (rp && rp !== gp) S.tell(rp, `${L.settlement.name} has broken away from your realm, with ${G.name} at its head.`, '#ff7060');
    return void S.end(th, 'free_town', `${L.settlement.name} is its own town tonight. ${a.name} put the keys in ${G.name}'s hand, and told them that everyone would be watching.`, { news: [v.cap], by: gp });
  }
  if (gp) S.sim.office.unseat(L, 'the town rose', S.day);
  const near = a.abroad !== undefined ? S.game.world.ow.civs[a.abroad] : null;
  if (v.seat) {
    // The capital: it's the throne itself.
    const ruler = rp ? null : realms.ruler(old);
    if (rp) S.sim.crown.depose(old, 'the capital rose', S.day);
    realms.crown(old, L, r, S.day, (t) => `${t} rules the ${plain(old)} now, by the word of the square.`, { arc: th.id, because: [f.id] });
    if (ruler && ruler !== r) S.sim.society.exile(L, ruler, S.day, rng, 'the rising');
    if (r.job !== 'mayor') retrain(L, r, 'noble', rng);
    S.note(th, `${v.rulerName} left ${L.settlement.name} in a cart, under a blanket. ${a.name} sleeps in the great bed tonight, or tries to.`, { news: realms.members(old).map((s) => s.id) });
    v.reigns = old.id;
  } else if (near && !near.merged && near !== old && realms.ruler(near)) {
    realms.secede(L, S.day, rng, near);
    calm(th, S, 0.2);
    return void S.end(th, 'joined_other', `The ${plain(near)}'s banner went up over ${L.settlement.name} the same afternoon. It had been ready for days. So that's who paid for the torches.`, { news: [v.cap] });
  } else {
    const got = realms.secede(L, S.day, rng, null);
    if (!got) return void S.end(th, 'dispersed');
    realms.crown(got.civ, L, r, S.day, null, { arc: th.id, because: [f.id] });
    if (r.job !== 'mayor') retrain(L, r, 'noble', rng);
    S.note(th, `${L.settlement.name} is its own town tonight. Nobody has gone to bed.`, { news: [v.cap] });
    v.reigns = got.civ.id;
    if (rp) S.tell(rp, `${L.settlement.name} has broken away from your realm. ${a.name} leads it.`, '#ff7060');
  }
  calm(th, S, 0.2);
  v.won = 'a';
  S.go(th, 'aftermath');
}

// ------------------------------------------------------------ the story itself
motif({
  id: 'rising',
  family: 'realm',
  max: 4,
  tone: 'hard',
  key: (o) => `rising:${o.vars.cap}`,
  title: (th, S) => `The Rising in ${townName(S, th.vars.cap)}`,
  seeds: [{ on: 'riot', make: (ev, S) => {
    const L = layoutOf(S, ev.sid);
    return L && L.econ && (L.econ.unrest || 0) >= 1.7 ? composeRising(S, L) : null;
  } }],
  nodes: {
    brewing: {
      fade: 14,
      enter(th, S) {
        const v = th.vars;
        setOut(th, S);
        const [a, b] = v.c;
        const f = S.facts.add({ k: 'rising', w: 5, sid: v.cap, civs: [v.civ], who: [a.ref], text: `${townName(S, v.cap)} began to talk of rising, over ${v.about.text}.` });
        v.facts.push(f.id);
        S.note(th, `${a.name}, ${jobWord(L0(S, th).npcs[a.ref.idx])}, stood up in ${townName(S, v.cap)} and said what everyone's been saying, over ${v.about.text}. ${b.name} asked them to sit down.`, { news: [v.cap] });
        S.emit('arc_crisis', { sid: v.cap, civ: v.civ });
        for (const pid of new Set([crownPid(S, civOfArc(S, th)), hallPid(S, v.cap)])) if (pid) hearOf(S, th, pid, `${townName(S, v.cap)}, which answers to you, is close to rising, over ${v.about.text}. ${a.name} speaks for those who've had enough. In a few days they'll want an answer.`);
      },
      day(th, S, rng) {
        if (lost(th, S) || onesided(th, S, rng)) return;
        tick(th, S, rng);
        if (th.done || claimant(th, 'a').out) return;
        const days = (S.now - th.nodeAt) / DAY;
        const n = count(th);
        if (days >= 3 && ((n.by.a || 0) >= n.total * 0.45 || days >= 5)) {
          if ((n.by.a || 0) < n.total * 0.15) {
            calm(th, S, 0.55);
            return void S.end(th, 'dispersed', `It came to nothing in ${townName(S, th.vars.cap)}. ${claimant(th, 'a').name} still says it, but to fewer people.`, { news: [th.vars.cap] });
          }
          S.go(th, 'standoff');
        }
      },
    },
    // Demands sent, and a day set: time enough for anyone to do something.
    standoff: {
      fade: 9,
      enter(th, S) {
        const v = th.vars;
        const a = claimant(th, 'a');
        v.gather = (S.day + 3) * DAY + NOON;
        S.note(th, `${a.name} has sent to ${v.rulerName} for ${v.about.ask}. On day ${S.day + 3}, at noon, ${townName(S, v.cap)} comes to the square to hear the answer, or to give its own.`, { news: [v.cap] });
        for (const pid of Object.keys(v.known)) S.tell(pid, `${townName(S, v.cap)}: they'll all be on the square at noon on day ${S.day + 3}, one way or the other.`, '#ffb070');
        ask(th, S);
        const civ = civOfArc(S, th);
        const T = layoutOf(S, v.ruler.sid);
        const ruler = S.sim.realms.ruler(civ);
        if (!v.seat && T && ruler && !crownPid(S, civ)) {
          const note = S.writeNote(th, 'letter', `TO ${v.rulerName.toUpperCase()}`, [`From the people of ${townName(S, v.cap)}:`, '', `We ask for ${v.about.ask}. We ask it politely, this once.`, '', a.name]);
          S.post(th, {
            role: 'demands', kind: 'deliver', title: `Carry ${townName(S, v.cap)}'s demands to ${townName(S, v.ruler.sid)}`, sid: v.cap, giver: a.ref, target: R.rec(v.ruler.sid, ruler.idx), item: note, n: 1, at: townMid(T.settlement), r: 40, days: 3, hand: 'auto', board: false,
            pitch: `Put this in ${v.rulerName}'s own hand, not a clerk's. If they read it themselves, there's a chance nobody gets hurt.`, reward: { coins: 10, from: a.ref, rep: 15, renown: v.cap, renownPts: 5, renownWhy: 'carrying the town\'s demands', fame: 2 },
          });
        }
        const i = v.p.findIndex((p) => p.k === 'hearth' || p.k === 'temple');
        const sp = i >= 0 && speaker(S, th, v.p[i]);
        if (v.about.k === 'bread' && sp && sp.rec) {
          S.post(th, {
            role: 'bread', kind: 'fetch', title: `Bread for ${townName(S, v.cap)}`, sid: v.cap, giver: R.rec(v.cap, sp.rec.idx), item: 'bread', n: 8, days: 3, at: townMid(town(S, v.cap)), r: 60, hand: 'auto',
            pitch: 'They\'d not be half so angry if they weren\'t so hungry. Eight loaves. It won\'t fix it, but it might get us to next week.', reward: { coins: 8, from: R.town(v.cap), rep: 12, renown: v.cap, renownPts: 6, renownWhy: 'bringing bread', fame: 1 },
          });
        }
      },
      hour(th, S, rng) {
        if (S.now >= th.vars.gather && !lost(th, S)) decide(th, S, rng);
      },
      day(th, S, rng) {
        const v = th.vars;
        if (lost(th, S) || onesided(th, S, rng)) return;
        if (S.now >= v.gather) return void decide(th, S, rng);
        tick(th, S, rng);
        const left = Math.floor(v.gather / DAY) - S.day;
        if (!v.answer && left <= 1) answer(th, S, rng);
        if (left === 0) callIn(th, S);
      },
    },
    // Whoever led it has it now.
    aftermath: {
      fade: 12,
      day(th, S) {
        const v = th.vars;
        if ((S.now - th.nodeAt) / DAY < 4) return;
        const a = claimant(th, 'a');
        const r = recOfClaimant(S, a);
        const s = town(S, v.cap);
        const civ = s.civ;
        if (!r || !civ || civ.id !== v.reigns || S.sim.realms.ruler(civ) !== r) return void S.end(th, 'free_town', `${a.name} didn't have it long. But ${s.name} did it once, and knows it.`, { news: [v.cap] });
        const n = nature(r);
        if (n.kindness < 0.42 || (n.temper > 0.6 && n.kindness < 0.55) || a.way === 'shadow') {
          const f = deed({ S, th, c: a }, 'broken', `${a.name} promised ${s.name} ${v.about.ask}, and took the same as the last one did.`, { w: 5 });
          capOf(S, th).econ.unrest = 0.9;
          S.sim.realms.realm(civ).share = Math.max(S.sim.realms.realm(civ).share, 0.13);
          return void S.end(th, 'tyrant', `${a.name} has a guard at the door now, and the carts go out as full as ever. ${f.text}`, { news: [v.cap] });
        }
        S.end(th, v.seat ? 'square_rules' : 'free_town', `${a.name} still gets up early, out of habit. ${s.name} is managing. It surprises everyone, and them most of all.`, { news: [v.cap] });
      },
    },
  },
  on: {
    npc_died(th, ev, S) {
      const c = running(th).find((q) => q.ref.sid === ev.who.sid && q.ref.idx === ev.who.idx);
      if (!c || th.node === 'aftermath') return;
      const pid = ev.byPlayer ? pidOf(S.game.player) : null;
      const f = deed({ S, th, c }, 'claimant_dead', `${c.name} ${pid ? `was killed by ${playerName(S.game, pid, S)}` : 'died'}, with ${townName(S, th.vars.cap)} on the edge.`, { w: 5, by: pid });
      if (pid) S.bloodOn(th, pid, ev.who, c.name);
      drop(S, th, c, 'dead', f.text);
      // (Killed: there's another to take it up, angrier.)
      const L = capOf(S, th);
      if (c.k !== 'a' || !L || th.vars.again || ev.cause === 'old age') return;
      const next = leaderOf(S, L, recOfClaimant(S, claimant(th, 'b')));
      if (!next || !alive(next) || next.idx === c.ref.idx) return;
      th.vars.again = 1;
      Object.assign(c, { ref: R.rec(th.vars.cap, next.idx), name: full(next), claim: `${jobWord(next)}, who took it up after ${c.name}`, why: `they carried ${c.name.split(' ')[0]} home`, out: null, way: null });
      th.cast.ca = c.ref;
      for (const p of th.vars.p) reason(p, 'a', 'martyr', 0.25, 'they killed the one who spoke for us', { fact: f.id });
      S.note(th, `${c.name} has taken it up. If anyone thought that would be the end of it, it isn't.`, { news: [th.vars.cap] });
    },
    crowned_player(th, ev, S) {
      if (ev.civ === th.vars.civ && th.node !== 'aftermath') S.end(th, 'dispersed', `There's a new ruler, ${playerName(S.game, ev.pid, S)}, and ${townName(S, th.vars.cap)} will wait and see.`, { news: [th.vars.cap] });
    },
  },
  tasks: {
    demands: {
      yes: 'I\'ll put it in their hand.',
      no: 'Not me.',
      npcs: { adv: 0.6, guard: 0.4 },
      npcPace: 1.4,
      accepted: (th, t, who, S) => {
        if (who.t === 'pl') S.give(who.pid, t.item, 1);
      },
      npcTry(th, t, who, S, rng) {
        if (rng.chance(0.7)) S.complete(t, who);
      },
      done(th, t, by, S) {
        th.vars.carried = by && by.t === 'pl' ? by.pid : true;
        S.note(th, `${th.vars.rulerName} has the demands${t.doneName ? `, from ${t.doneName}'s own hand` : ''}.`);
      },
      thanks: () => ['From the people? ...I see. They\'ve spelt my name wrong. The rest of it is clear enough.'],
      how: (th, t, S) => `Take it to ${th.vars.rulerName}, in ${townName(S, th.vars.ruler.sid)}, before noon on day ${Math.floor((th.vars.gather || 0) / DAY)}.`,
    },
    bread: {
      yes: 'I\'ll find some.',
      npcs: { adv: 0.25, guard: 0.1 },
      npcPace: 0.4,
      npcTry(th, t, who, S, rng) {
        if (rng.chance(0.5)) S.complete(t, who);
      },
      done(th, t, by, S) {
        const L = capOf(S, th);
        for (const r of residents(L).filter((q) => (q.hungry || 0) >= 1).sort((x, y) => y.hungry - x.hungry).slice(0, 8)) {
          r.hungry = Math.max(0, r.hungry - 1);
          r.fed = Math.max(r.fed || 0, 1);
        }
        L.econ.unrest = Math.max(0, (L.econ.unrest || 0) - 0.3);
        for (const p of th.vars.p) reason(p, 'a', 'bread', -0.18, 'there\'s bread on the table tonight, at least');
        S.note(th, `Eight loaves went round ${townName(S, th.vars.cap)}${t.doneName ? `, brought by ${t.doneName}` : ''}. People are a little quieter.`, { news: [th.vars.cap] });
      },
      how: () => 'Bake, buy or find eight loaves of bread, and bring them to the one who asked.',
      thanks: () => ['Real bread. Give it here, before they smell it and trample us both.'],
    },
  },
  anchors: (th, S) => [townMid(town(S, th.vars.cap))].filter(Boolean),
  journal: () => [['(See GREAT EVENTS.)', '#d8c8a0']],
  townTalk,
  respond,
  crownWord,
  hallWord,
});
const L0 = (S, th) => capOf(S, th);

// ------------------------------------------------------------ talk
function townTalk(th, npc, pid, S) {
  const v = th.vars;
  const r = npc.rec;
  if (!r || r.visitor || r.age === 'child' || !['brewing', 'standoff'].includes(th.node)) return [];
  const sid = r.sid ?? npc.settlement?.id;
  const T = tid(th);
  if (sid === v.ruler.sid && r.idx === v.ruler.idx && !v.answer && !crownPid(S, civOfArc(S, th))) return [{ id: 'sgu_ruler', arg: T, label: `About ${townName(S, v.cap)}...` }];
  if (sid !== v.cap) return [];
  const c = running(th).find((q) => q.ref.idx === r.idx);
  if (c) return [{ id: 'sgu_side', arg: `${T}:${c.k}`, label: c.k === 'a' ? 'I hear you\'ve had enough.' : 'What will you do about all this?' }];
  const out = [];
  const i = powerOfNpc(S, th, npc);
  if (i >= 0) out.push({ id: 'sgs_power', arg: `${T}:${i}`, label: 'If it comes to it, who will you stand with?' });
  else out.push({ id: 'sgu_ask', arg: T, label: 'What\'s all the shouting about?' });
  if (r.job === 'guard') out.push({ id: 'sgu_guard', arg: T, label: 'And if they tell you to clear the square?' });
  if (v.facts.some((id) => saw(S, id, r.idx, pid))) out.push({ id: 'sgu_saw', arg: T, label: 'You look as if you\'ve something on your mind.' });
  return out;
}
const saw = (S, id, idx, pid) => {
  const f = S.facts.get(id);
  return !!f && !!f.secret && !!f.wit && f.wit.idx === idx && !S.facts.knows(f, pid);
};

function respond(th, npc, pid, id, arg, S) {
  const v = th.vars;
  const T = tid(th);
  const [, x, y] = String(arg).split(':');
  const r = npc.rec;
  if (!r) return null;
  if (th.done || !['brewing', 'standoff'].includes(th.node)) return { lines: ['It\'s finished. I\'ve gone back to mending chairs.'] };
  const L = capOf(S, th);
  const [a, b] = [claimant(th, 'a'), claimant(th, 'b')];
  hearOf(S, th, pid);
  const Kn = known(th, pid);
  const once = (k) => {
    if ((v.asked ||= {})[`${pid}:${k}`] === S.day) return false;
    v.asked[`${pid}:${k}`] = S.day;
    return true;
  };
  if (id === 'sgs_tell' && +y === v.bought) {
    out(S, th, S.facts.get(+y), `${playerName(S.game, pid, S)} told everyone`, pid);
    S.touch(th, pid);
    return { lines: ['Paid? They were *paid*? ...Say that again. Come out on the step and say it louder.'] };
  }
  if (id.startsWith('sgs_')) return arcRespond(th, npc, pid, id, arg, S);
  switch (id) {
    case 'sgu_ask': {
      const lines = [`It's ${v.about.text}. ${cap(v.about.ask)}: that's what we want.`, a.out ? `${a.name} was all for it, and now says go home. Make of that what you like.` : `${a.name} speaks for us. ${b.name} says wait. ${b.out ? '' : 'We\'ve waited.'}`.trim()];
      if (th.node === 'standoff') lines.push(v.answer === 'grant' ? `And now ${v.rulerName} says yes. We'll see.` : v.answer === 'soldiers' ? 'And they\'ve sent soldiers. They\'ve put them up at the inn, and we\'re paying for it.' : `We'll all be on the square at noon on day ${Math.floor(v.gather / DAY)}.`);
      Kn.c.a ||= 1;
      Kn.c.b ||= 1;
      const own = nature(r).bravery + (r.hungry || 0) * 0.2 + (L.econ.unrest || 0) * 0.15 - 0.3;
      lines.push(own > 0.35 ? 'I\'ll be there. In the front.' : own > 0.1 ? 'I\'ll go if the others go.' : 'Me? I\'ll be at home, with the shutters closed.');
      return { lines, choices: [a, b].filter((c) => !c.out).map((c) => ({ id: 'sgu_who', arg: `${T}:${c.k}`, label: `What's ${firstName(c)} like?` })), back: 'Take care.' };
    }
    case 'sgu_who': {
      const c = claimant(th, x);
      if (!c) return null;
      Kn.c[c.k] = 2;
      return { lines: [`${c.name}? ${cap(c.claim)}.`, c.way ? `${firstName(c)} ${WAYS[c.way].text}, from what I hear.` : 'Hasn\'t shown their hand yet.', `They say ${c.why}.`] };
    }
    case 'sgu_side': {
      const c = claimant(th, x);
      if (!c || c.out) return { lines: ['I\'ve nothing more to say about it.'] };
      Kn.c[c.k] = 2;
      const n = count(th);
      const lines = c.k === 'a'
        ? [v.held ? 'They had me out of bed in my shirt. It hasn\'t changed my mind.' : `A week ago I was minding my own business. Then it was ${v.about.text}, and nobody else would say it.`, (n.by.a || 0) > (n.by.b || 0) ? 'They\'re with us. Most of them. It frightens me a little, if you want the truth.' : 'Everyone agrees with me, and nobody will stand next to me.']
        : [nature(r).kindness > 0.55 ? 'They\'re not wrong, to my mind. But I\'ve seen what the crown does to towns that try.' : 'What I\'m paid to. This will be settled, quietly or otherwise.', (n.by.b || 0) >= (n.by.a || 0) ? 'It\'ll blow over, if everybody keeps their head.' : 'I went to the square this morning, and nobody would meet my eye.'];
      const choices = [];
      if (!(v.pledged || {})[pid]) choices.push({ id: 'sgu_with', arg: `${T}:${c.k}`, label: 'I\'m with you.' });
      if ((v.asked || {})[`${pid}:soft${c.k}`] !== S.day) choices.push({ id: 'sgu_soft', arg: `${T}:${c.k}`, label: c.k === 'a' ? 'If they offer something, take it.' : 'Give them something. Before noon on that day.' });
      if (c.k === 'b' && !v.relief && purse(S, pid) >= 60) choices.push({ id: 'sgu_coin', arg: T, label: 'Use this for them, and say it\'s from the town. (¤60)' });
      const f = v.facts.map((q) => S.facts.get(q)).find((q) => q && q.secret && S.facts.knows(q, pid) && q.data?.c === c.k);
      if (f) choices.push({ id: 'sgs_hold', arg: `${T}:${c.k}:${f.id}`, label: 'I know what you did.' });
      return { lines, choices, back: 'I\'ll leave you to it.' };
    }
    case 'sgu_with': {
      const c = claimant(th, x);
      (v.pledged ||= {})[pid] = x;
      S.touch(th, pid, `${playerName(S.game, pid, S)} stands with ${c.name}.`);
      repWith(S, L, r, 12);
      const hs = hinges(th);
      for (const i of hs) learn(S, th, pid, i);
      return { lines: [c.k === 'a' ? 'Then that\'s two of us.' : 'I\'d not expected that. Thank you.', hs.length ? `It turns on ${hs.map((i) => powerName(S, v.p[i])).join(' and ')}, I think. Talk to them, would you?` : 'I think we know how it will go. Be careful on the day.'] };
    }
    case 'sgu_soft': {
      const c = claimant(th, x);
      if (!once(`soft${x}`)) return { lines: ['You\'ve said. I\'m thinking.'] };
      S.touch(th, pid);
      if (!persuade(S, npc, S.rng(th, S.day + 0x50f + x.charCodeAt(0)), 0.35, c.will * 0.3)) return { lines: [c.k === 'a' ? 'Something. They always offer something.' : 'With what? You\'ve seen the coffers.'] };
      if (c.k === 'a') {
        c.will = Math.max(0, c.will - 0.3);
        return { lines: ['...If it\'s in writing. If it\'s real. Then yes. I don\'t want anyone hurt.'] };
      }
      const e = L.econ;
      e.tributeEase = Math.max(e.tributeEase || 0, S.day + 10);
      for (const p of v.p) reason(p, 'b', 'gave', 0.2, `${firstName(c)} did what they could for us`);
      S.note(th, `${c.name} has held back half the tribute on their own word, and hopes nobody in the capital can count.`, { news: [v.cap], by: pid });
      return { lines: ['I could hold back the carts. Say there was a wheel broken. ...They\'ll have my head. All right.'] };
    }
    case 'sgu_coin': {
      if (purse(S, pid) < 60 || v.relief) return { lines: ['Keep it. You need it more.'] };
      S.asPid(pid, (q) => removeItem(q.inv, 'coin', 60));
      v.relief = 60;
      L.econ.treasury += 60;
      feedHungry(L, S.day, b.name, true);
      L.econ.unrest = Math.max(0, (L.econ.unrest || 0) - 0.3);
      for (const p of v.p) reason(p, 'b', 'relief', 0.28, 'they got us something, at last');
      S.touch(th, pid);
      S.person(pid).fame += 2;
      S.note(th, `${b.name} opened the town's purse, and there was more in it than anyone expected.`, { news: [v.cap], by: pid });
      return { lines: ['Sixty. ...I\'ll not say where it came from, if you\'d rather. Thank you.'] };
    }
    case 'sgu_guard': {
      const g = (v.guards || {})[r.idx];
      if (g === null) return { lines: ['I\'ll not lift a hand to them. I\'ve told the captain I\'ve a bad knee.'] };
      if (guardFor(S, th, r, 'a')) return { lines: ['Clear it? My mother will be on it. ...I\'ll be on it.'] };
      return { lines: ['I\'d do as I\'m told. I wouldn\'t like it.'], choices: [{ id: 'sgu_spear', arg: T, label: 'You buy your bread off half of them. Don\'t.' }], back: 'I hope they don\'t ask you.' };
    }
    case 'sgu_spear':
      if (!once(`g${r.idx}`)) return { lines: ['I heard you. Let me alone.'] };
      S.touch(th, pid);
      if (!persuade(S, npc, S.rng(th, r.idx + 0x59), 0.35 + (nature(r).kindness - 0.5) * 0.5, 0)) return { lines: ['You\'ll be gone next week. I have to live here, whoever wins.'] };
      (v.guards ||= {})[r.idx] = null;
      return { lines: ['...No. I won\'t. If it comes to it, I\'ll be looking the other way.'] };
    case 'sgu_ruler': {
      if (!once('ruler')) return { lines: ['I have heard you. You\'ll have my answer when they do.'] };
      S.touch(th, pid);
      Kn.c.r = 1;
      if (persuade(S, npc, S.rng(th, S.day + 0x71), 0.25 + (nature(r).kindness - 0.5) * 0.5, 0.05)) {
        v.carried ||= pid;
        return { lines: [`${townName(S, v.cap)}? I was told it was a few drunks.`, 'Bread. They want bread, or something like it. ...Send in my clerk.'].slice(0, v.about.k === 'bread' ? 2 : 1).concat(v.about.k === 'bread' ? [] : ['Leave it with me. I\'ll read what they send, at least.']) };
      }
      return { lines: ['Every town has a grievance. If I answered them all, I\'d be ruling an empty purse.'] };
    }
    case 'sgu_saw': {
      const f = v.facts.map((q) => S.facts.get(q)).find((q) => q && saw(S, q.id, r.idx, pid));
      if (!f) return { lines: ['Me? No.'] };
      if (!once(`w${r.idx}`)) return { lines: ['I said it was nothing.'] };
      if (!persuade(S, npc, S.rng(th, r.idx + S.day), 0.5, 0.1)) return { lines: ['It\'s nothing. It\'s none of my business, and it\'s none of yours.'] };
      S.facts.tellPid(f, pid);
      S.touch(th, pid);
      return { lines: ['You didn\'t get this from me.', f.text] };
    }
    default:
      return null;
  }
}
