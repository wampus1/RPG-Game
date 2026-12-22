// (Round 152) A war, and what it's for: the fourth of the great stories (see
// ../arc.js and ../moves.js for what they share). The fighting itself is
// war.js's; this is everything round it.
//
// A ruler with a quarrel doesn't just wake up at war. They put it to their
// council first: the captain, whoever speaks for the merchants, the temple,
// and the town that lies nearest the other side. Three days, and everyone
// near the border hears of it. The council may say no; the other side may
// send amends. If it's war, it's for something: a town, tribute, someone
// handed over. From then on:
//   - each ruler sends to the neighbours, to bring them in or keep them out.
//     The more a conqueror takes, the more of them see who's next;
//   - each council counts the cost, by the battles as they're really fought,
//     and the day it's had enough, its ruler asks for a table;
//   - the soldiers may have had enough sooner than the council;
//   - round the table it's settled: what they came for, or a price paid, or
//     a wedding, or nothing at all. Or the talks fail, and it goes on.
// Nobody playing is needed. Anyone playing can speak to either council,
// carry amends or a letter, bring a neighbour in or keep it out, bring bread
// to the soldiers or talk them out of going, or make a match of it.
//
// (Where someone playing rules one of the realms, that side's decisions are
// theirs: this only tells them of it. See crown.js.)
import { MOTIFS, motif, R, playerName } from '../core.js';
import { layoutOf, town, townName, townMid, persuade, repWith, homeOf, cap, single, andList } from './lib.js';
import { DAY } from '../../econ.js';
import { shortTitle } from '../../realms.js';
import { P as nature, residents } from '../../mind/common.js';
import { marry } from '../../events.js';
import { cutOff } from '../../../world/farlands.js';
import { hash4, clamp } from '../../../util/rng.js';
import {
  addClaimant, claimant, full, hearOf, known, learn, liveArcs, plain, powerName, reason, recOfClaimant, speaker, stance,
} from '../arc.js';
import { turn } from '../moves.js';

const tid = (th) => `t${th.id}`;
const NOON = 12 * 60;
const TALK = 3; // days a council talks of it before it's settled
const TABLE = 2; // days from asking for a table to sitting down at it
const FALLS = 28; // days between one realm made to serve another, and the next

const other = (k) => (k === 'a' ? 'b' : 'a');
export const civOf = (S, th, k) => S.game.world.ow.civs[k === 'a' ? th.vars.civ : th.vars.foe] || null;
const seatOf = (S, th, k) => S.sim.realms.realm(civOf(S, th, k)).capital;
const capital = (S, th, k) => S.sim.layoutOf(seatOf(S, th, k));
const ruled = (S, th, k) => !!(S.sim.crown && S.sim.crown.ruled(civOf(S, th, k)));
const warOf = (S, th) => S.sim.war.wars.find((w) => w.id === th.vars.war) || null;
const The = (S, th, k) => `the ${plain(civOf(S, th, k))}`;
const wars = (S) => liveArcs(S).filter((t) => t.vars.arc === 'war');
// How the war goes, for side `k` (over nought: ahead).
const ahead = (S, th, k) => {
  const w = warOf(S, th);
  return w ? (k === 'a' ? w.score : -w.score) : 0;
};

// ------------------------------------------------------------ the council
const SEATS = { captain: ['watch', 2], purse: ['guild', 1], temple: ['temple', 1], town: ['town', 2] };
// Who sits there now (as arc.js's `speaker`), a town's mayor for the town.
export function sitting(S, th, q) {
  const view = { ...q, k: SEATS[q.k][0] };
  const s = speaker(S, th, view);
  Object.assign(q, { idx: view.idx, who: view.who, why: view.why });
  return s;
}
export const seatName = (S, q) => ({ captain: 'the captain', purse: 'the merchants', temple: 'the temple', town: S.game.world.ow.settlements[q.sid]?.name || 'the border' })[q.k];
// For the war (over nought) or against it: one of them; and the lot, with
// whoever rules among them.
export const lean = (q) => clamp(q.why.reduce((n, o) => n + (o.k === 'fight' ? o.v : -o.v), 0), -1, 1);
export function sway(th, k) {
  const qs = th.vars.council[k];
  const w = qs.reduce((n, q) => n + q.w, 2);
  return (qs.reduce((n, q) => n + q.w * lean(q), 0) + 2 * th.vars.resolve[k]) / w;
}
const all = (th, k, side, tag, v, t, o = {}) => {
  for (const q of th.vars.council[k]) reason(q, side, tag, v * (o.but && o.but[q.k] !== undefined ? o.but[q.k] : 1), t, o);
};
const steel = (th, k, by) => {
  th.vars.resolve[k] = Math.round(clamp(th.vars.resolve[k] + by, -1, 1) * 100) / 100;
};

function resolveOf(S, civ, r, day) {
  if (!r) return 0;
  const n = nature(r);
  const amb = S.sim.realms.ambition ? S.sim.realms.ambition(civ, day) : null;
  return clamp((n.temper - 0.45) * 0.9 + (n.bravery - 0.5) * 0.4 - (n.kindness - 0.5) * 0.8 + (amb === 'warlord' ? 0.4 : amb === 'merchant' ? -0.15 : 0), -0.6, 0.9);
}

function seatCouncil(th, S, k) {
  const v = th.vars;
  const civ = civOf(S, th, k);
  const foe = civOf(S, th, other(k));
  const capS = seatOf(S, th, k);
  const near = S.sim.war.nearestPair(civ, foe, 99, false);
  const out = [];
  for (const [q, [, w]] of Object.entries(SEATS)) {
    const sid = q === 'town' ? near && near[0].id : capS;
    if (sid === null || sid === undefined || (q === 'town' && sid === capS)) continue;
    S.sim.layoutOf(sid);
    const m = { k: q, sid, w, why: [] };
    if (sitting(S, th, m)) out.push(m);
  }
  v.council[k] = out;
  const ratio = S.sim.politics.strength(civ) / Math.max(1, S.sim.politics.strength(foe));
  const e = S.sim.layoutOf(capS)?.econ;
  for (const m of out) {
    const sp = sitting(S, th, m);
    if (!sp || !sp.rec) continue;
    const n = nature(sp.rec);
    // (Whoever's been set upon has less to argue about.)
    if (k === 'b') reason(m, 'fight', 'attacked', 0.4, 'they came to us, not we to them', { set: true });
    if (m.k === 'captain') {
      reason(m, 'fight', 'trade', 0.05 + n.bravery * 0.35, 'it\'s what the watch is for', { own: true, set: true });
      if (ratio >= 1.15) reason(m, 'fight', 'odds', Math.min(0.35, (ratio - 1) * 0.4), 'we\'ve more blades than they have', { set: true });
      else if (ratio < 0.95) reason(m, 'peace', 'odds', Math.min(0.45, (1 - ratio) * 0.8), 'they\'ve more blades than we have', { set: true });
    } else if (m.k === 'purse') {
      if (v.why.k === 'merchants') reason(m, 'fight', 'cause', 0.45, 'our people have been robbed on their roads', { set: true });
      reason(m, 'peace', 'cost', 0.28, 'nobody buys a hat in the middle of a war', { set: true });
      if (e && e.treasury < 120) reason(m, 'peace', 'coffers', 0.2, 'there\'s nothing in the coffers to fight it with', { set: true });
    } else if (m.k === 'temple') {
      if (v.why.k === 'faith') reason(m, 'fight', 'cause', 0.6, 'the faithful over there are waiting for us', { set: true });
      reason(m, 'peace', 'mercy', 0.05 + n.kindness * 0.4, 'I\'d be the one to bury them', { own: true, set: true });
    } else {
      if (v.why.k === 'weak' && k === 'a') reason(m, 'fight', 'cause', 0.2, 'they\'d do the same to us', { set: true });
      else if (['raids', 'land', 'farmland'].includes(v.why.k) && k === 'a') reason(m, 'fight', 'cause', 0.38, v.why.k === 'raids' ? 'we\'re the ones who get raided' : 'it\'s our fields they\'re quarrelling over', { set: true });
      reason(m, 'peace', 'near', 0.28, 'it\'ll be fought in our barley', { set: true });
    }
    const t = ((hash4(th.seed, sp.rec.idx, 0x77a) % 1000) / 1000 - 0.5) * 0.4;
    reason(m, t > 0 ? 'fight' : 'peace', 'gut', Math.abs(t), t > 0 ? 'if we let this go, there\'ll be another' : 'I\'ve a bad feeling about it', { own: true, set: true });
  }
}

// ------------------------------------------------------------ how it begins
function neighbours(S, a, b) {
  const realms = S.sim.realms;
  const P = S.sim.politics;
  const mid = (c) => S.game.world.ow.settlements[realms.realm(c).capital];
  const far = (c) => Math.min(...[a, b].map((x) => (mid(x) && mid(c) ? Math.hypot(mid(x).cx - mid(c).cx, mid(x).cz - mid(c).cz) : 99)));
  return realms.civs.filter((c) => c !== a && c !== b && !c.merged && realms.members(c).length && mid(c) && !(S.sim.crown && S.sim.crown.ruled(c)) && !cutOff(S.game.world.ow, a, c) && !cutOff(S.game.world.ow, b, c) && realms.ruler(c))
    .sort((x, y) => far(x) - far(y)).slice(0, 4).map((c) => ({ k: 'realm', civ: c.id, sid: realms.realm(c).capital, w: clamp(Math.round((P.strength(c) / Math.max(1, (P.strength(a) + P.strength(b)) / 2)) * 2), 1, 3), why: [] }));
}

export function composeWar(S, a, b, why, o = {}) {
  const realms = S.sim.realms;
  if (!a || !b || a.merged || b.merged || !realms.members(a).length || !realms.members(b).length) return null;
  const A = realms.realm(a).capital;
  const B = realms.realm(b).capital;
  if (!S.sim.layoutOf(A)?.econ || !S.sim.layoutOf(B)?.econ) return null;
  return {
    sid: A, cast: { town: R.town(A) },
    vars: {
      arc: 'war', civ: a.id, foe: b.id, cap: A, capB: B, why: { k: why.k, text: why.text, f: why.f }, aim: o.aim || S.sim.war.aimOf(a, b, why), war: o.war ?? null,
      only: ['envoy', 'spoils', 'warn_off', 'hire', 'rouse'], council: { a: [], b: [] }, resolve: { a: 0, b: 0 }, refuse: { a: 0, b: 0 }, trust: 0,
      c: [], p: neighbours(S, a, b), facts: [], promises: [], known: {},
    },
  };
}

// Asked by war.js: is this realm's council at it already?
export const warBrewing = (S, a) => !!S && wars(S).some((t) => t.node === 'council' && t.vars.civ === a.id);
// A ruler would go to war: put to their council, if there's a story to be
// told of it. True if it was (or if either of them has one on its hands
// already: one war at a time).
export function warCouncil(S, a, b, why) {
  if (!S) return false;
  if (wars(S).some((t) => [t.vars.civ, t.vars.foe].some((id) => id === a.id || id === b.id))) return true;
  // (And not the whole world at once.)
  if (wars(S).length >= 3) return true;
  const o = composeWar(S, a, b, why);
  return !!(o && S.begin('conquest', o));
}
// Is how this war ends for the councils to settle?
export const warHeld = (S, w) => !!S && wars(S).some((t) => t.vars.war === w.id && !ruled(S, t, 'a') && !ruled(S, t, 'b'));

function setOut(th, S) {
  const v = th.vars;
  for (const k of ['a', 'b']) {
    const civ = civOf(S, th, k);
    const r = S.sim.realms.ruler(civ);
    const claim = k === 'a' ? `rules the ${plain(civ)}, and wants ${v.aim.text}` : `rules the ${plain(civ)}, and means to keep what's theirs`;
    if (ruled(S, th, k) || !r) {
      const C = S.sim.crown && S.sim.crown.of(civ);
      const h = C && C.holder;
      v.c.push({ k, ref: h ? { t: 'pl', pid: h.pid } : { t: 'none' }, name: h ? h.name : `the ${plain(civ)}`, by: 'player', claim, why: '', will: 1, wont: [], way: 'law', fails: 0, next: Infinity, out: null, did: [] });
    } else {
      const c = addClaimant(S, th, capital(S, th, k), r, k === 'a' ? 'conqueror' : 'defender', claim);
      c.name = `${shortTitle(civ)} ${full(r)}`;
      th.names[`c${k}`] = c.name;
      v.resolve[k] = Math.round((resolveOf(S, civ, r, S.day) + (k === 'b' ? 0.35 : 0.24)) * 100) / 100;
    }
  }
  for (const k of ['a', 'b']) seatCouncil(th, S, k);
  // Where the neighbours stand, before anyone's sent to them.
  const P = S.sim.politics;
  const [A, B] = [civOf(S, th, 'a'), civOf(S, th, 'b')];
  const strong = P.strength(A) / Math.max(1, P.strength(B));
  for (const p of v.p) {
    const c = S.game.world.ow.civs[p.civ];
    const sp = speaker(S, th, p);
    const n = sp && sp.rec ? nature(sp.rec) : { bravery: 0.5 };
    for (const [k, x] of [['a', A], ['b', B]]) {
      const s = S.sim.realms.relation(c, x).score;
      if (Math.abs(s) > 8) reason(p, k, 'like', clamp(s / 130, -0.45, 0.45), s > 0 ? `the ${plain(x)} have been good neighbours` : `we've no love for the ${plain(x)}`, { set: true });
      if (P.allied(c, x)) reason(p, k, 'oath', 0.4, 'we swore an oath', { set: true });
    }
    if (strong > 1.25) reason(p, 'b', 'fear', clamp((strong - 1) * 0.18, 0, 0.25), `the ${plain(A)} are too strong already`, { set: true });
    if (n.bravery > 0.6 && S.sim.realms.relation(c, A).score < 0) reason(p, 'b', 'right', 0.1, 'somebody ought to stand up to them', { own: true, set: true });
  }
}

// ------------------------------------------------------------ told
const homes = (S, th) => [seatOf(S, th, 'a'), seatOf(S, th, 'b'), ...(th.vars.aim.sid !== undefined ? [th.vars.aim.sid] : [])];
function spread(th, S) {
  const v = th.vars;
  for (const { p, pid } of S.players()) {
    const s = S.game.world.ow.settlementAt(p.x, p.z);
    const h = homeOf(S, pid) !== null && homeOf(S, pid) !== undefined ? S.game.world.ow.settlements[homeOf(S, pid)] : null;
    if (![s, h].some((q) => q && q.civ && [v.civ, v.foe].includes(q.civ.id))) continue;
    const mine = h && v.aim.sid === h.id;
    hearOf(S, th, pid, v.war === null
      ? `The ${plain(civOf(S, th, 'a'))} talk of war with the ${plain(civOf(S, th, 'b'))}, over ${v.why.text}. Their council settles it at noon on day ${Math.floor(v.gather / DAY)}.${mine ? ` It's ${h.name}, your home, that they want.` : ''}`
      : `The ${plain(civOf(S, th, 'a'))} are at war with the ${plain(civOf(S, th, 'b'))}, ${v.aim.text}.${mine ? ` ${h.name} is your home.` : ''}`);
  }
}
const tellKnown = (S, th, text, col) => {
  for (const pid of Object.keys(th.vars.known)) S.tell(pid, text, col);
};

// A letter from one ruler to another (or to anyone with a rule of their own).
function letter(th, S, o) {
  const from = claimant(th, o.k);
  const L = S.sim.layoutOf(o.sid);
  const r = S.sim.realms.ruler(o.to);
  const giver = recOfClaimant(S, from);
  if (!L || !r || !giver) return;
  const note = S.writeNote(th, 'letter', `TO ${shortTitle(o.to).toUpperCase()} ${full(r).toUpperCase()}`, [...o.lines, '', from.name]);
  S.post(th, {
    role: o.role, kind: 'deliver', title: o.title, sid: from.ref.sid, giver: from.ref, target: R.rec(o.sid, r.idx), item: note, n: 1, at: townMid(L.settlement), r: 40, days: o.days || 3, hand: 'auto', data: o.data,
    pitch: o.pitch, reward: { coins: 25, from: from.ref, rep: 12, fame: 2 },
  });
}

// ------------------------------------------------------------ day by day
// Is there still a war to be had here? (A ruler changed, a realm gone.)
function lost(th, S) {
  const v = th.vars;
  for (const k of ['a', 'b']) {
    const civ = civOf(S, th, k);
    if (!civ || civ.merged || !S.sim.realms.members(civ).length) {
      S.end(th, 'war_fell', `There's no ${plain(civ)} any more, and so nothing to fight over.`, { news: [seatOf(S, th, other(k))] });
      return true;
    }
    v[k === 'a' ? 'cap' : 'capB'] = seatOf(S, th, k);
  }
  if (v.war !== null && !warOf(S, th)) {
    over(th, S, (S.sim.war.past.find((w) => w.id === v.war) || {}).over);
    return true;
  }
  return false;
}

// Someone new on one of the thrones: not their war, till they make it so.
function heirs(th, S) {
  const v = th.vars;
  for (const c of v.c) {
    const civ = civOf(S, th, c.k);
    if (ruled(S, th, c.k)) {
      const h = S.sim.crown.of(civ)?.holder;
      if (h && c.ref.pid !== h.pid) Object.assign(c, { ref: { t: 'pl', pid: h.pid }, name: h.name, by: 'player', next: Infinity });
      continue;
    }
    const r = S.sim.realms.ruler(civ);
    if (!r || (c.ref.t === 'rec' && r.idx === c.ref.idx && c.ref.sid === seatOf(S, th, c.k))) continue;
    const moved = c.ref.t === 'rec' && c.name.endsWith(full(r));
    const was = c.name;
    c.ref = R.rec(seatOf(S, th, c.k), r.idx);
    if (moved) continue;
    Object.assign(c, { name: `${shortTitle(civ)} ${full(r)}`, by: c.k === 'a' ? 'conqueror' : 'defender', way: null, fails: 0, next: S.day + 1 });
    th.cast[`c${c.k}`] = c.ref;
    th.names[`c${c.k}`] = c.name;
    v.resolve[c.k] = Math.round((resolveOf(S, civ, r, S.day) - 0.25) * 100) / 100;
    all(th, c.k, 'peace', 'new', 0.18, 'it was the last one\'s war');
    S.note(th, `${c.name} rules the ${plain(civ)} now, and has ${was}'s war to finish, or not.`, { news: [c.ref.sid] });
  }
}

function moves(th, S, rng) {
  const v = th.vars;
  for (const p of v.p) if (!p.gone && !speaker(S, th, p)) p.gone = 1;
  for (const c of rng.shuffle(v.c.slice())) {
    if (c.by === 'player' || S.day < c.next) continue;
    const r = recOfClaimant(S, c);
    const L = capital(S, th, c.k);
    if (!r || !L || !L.econ) continue;
    c.next = S.day + 1 + (rng.chance(0.4) ? 1 : 0);
    turn({ S, th, c, r, rng, L });
  }
  spread(th, S);
}

// What the councils make of how it goes: the wear of it, and trouble at
// home (a town risen, or hungry).
function count(th, S) {
  const v = th.vars;
  const w = warOf(S, th);
  for (const k of ['a', 'b']) {
    const civ = civOf(S, th, k);
    for (const q of v.council[k]) sitting(S, th, q);
    const tired = w ? w.weary[civ.id] || 0 : 0;
    const days = w ? S.day - w.start : 0;
    all(th, k, 'peace', 'weary', clamp(tired * 0.6 + Math.max(0, days - 7) * 0.02, 0, 0.7), 'it\'s gone on long enough', { set: true, but: { captain: 0.7 } });
    const e = capital(S, th, k)?.econ;
    if (e && e.treasury < 60) all(th, k, 'peace', 'coffers', 0.2, 'there\'s nothing left to pay for it with', { set: true, but: { temple: 0.3 } });
    const home = S.facts.last(['rising', 'famine'], 15, (f) => (f.civs || [])[0] === civ.id);
    if (home) all(th, k, 'peace', 'home', 0.22, 'we\'ve trouble enough at home', { set: true, fact: home.id });
  }
}

// The neighbours: what a conqueror takes frightens them, and one who's sure
// of it comes in.
function nations(th, S, rng) {
  const v = th.vars;
  const w = warOf(S, th);
  if (!w) return;
  const took = (w.captured || []).filter((q) => q.by === v.civ).length;
  for (const p of v.p) {
    if (p.gone) continue;
    const c = S.game.world.ow.civs[p.civ];
    const side = S.sim.war.sideOf(w, c);
    if (side) {
      p.in = side;
      continue;
    }
    delete p.in;
    if (took || w.score > 20) reason(p, 'b', 'next', clamp(took * 0.2 + w.score / 220, 0, 0.6), took ? 'first them, and then who?' : 'they\'re winning, and they\'ll not stop there', { set: true });
    const s = stance(th, p);
    if (!s.k || s.margin < 0.5 || S.day - w.start < 2 || S.sim.war.atWar(c) || !rng.chance(0.4)) continue;
    const with_ = civOf(S, th, s.k);
    const lead = whyJoin(p, s.k);
    if (S.sim.war.truce(c, civOf(S, th, other(s.k)), S.day) || S.sim.politics.bound(c, civOf(S, th, other(s.k)))) continue;
    if (!S.sim.war.join(w, s.k, c, S.day, lead ? `because ${lead}` : `to stand with the ${plain(with_)}`)) continue;
    p.in = s.k;
    p.came = 1;
    const f = S.facts.add({ k: 'joined', w: 6, war: w.id, sid: p.sid, civs: [c.id, with_.id], because: [v.facts[v.facts.length - 1]], text: `The ${plain(c)} came into the war beside the ${plain(with_)}${lead ? `: "${lead}"` : ''}.` });
    v.facts.push(f.id);
    S.note(th, f.text, { news: [p.sid, ...homes(S, th)] });
    all(th, s.k, 'fight', 'friends', 0.18, 'we\'re not alone in it');
    all(th, other(s.k), 'peace', 'foes', 0.24, 'there are more of them every week');
  }
}
const whyJoin = (p, k) => p.why.filter((q) => q.k === k && q.v > 0 && q.t).sort((x, y) => y.v - x.v).map((q) => q.t)[0] || null;

// The soldiers, each side: have they had enough? How near they are to it.
export function grumbling(S, th, k) {
  const w = warOf(S, th);
  if (!w) return 0;
  const tired = w.weary[civOf(S, th, k).id] || 0;
  const cpt = th.vars.council[k].find((q) => q.k === 'captain');
  return clamp(th.vars.refuse[k] * 0.09 + tired * 0.18 + (cpt && lean(cpt) < 0 ? 0.08 : 0) + (th.vars.overruled && k === 'a' ? 0.05 : 0) + (ahead(S, th, k) < -25 ? 0.05 : 0) - (sway(th, k) > 0.2 ? 0.08 : 0) - 0.12, 0, 0.5);
}

function mutiny(th, S, k, rng) {
  const v = th.vars;
  const civ = civOf(S, th, k);
  const c = claimant(th, k);
  const f = S.facts.add({ k: 'mutiny', w: 6, war: v.war, sid: seatOf(S, th, k), civs: [civ.id], because: [v.facts[v.facts.length - 1]], text: `The soldiers of the ${plain(civ)} put down their spears and went home.` });
  v.facts.push(f.id);
  S.note(th, `${c.name}'s soldiers were told to march, and sat down. Then one of them stood up, and walked home, and the rest went after.`, { news: homes(S, th) });
  const L = capital(S, th, k);
  if (L) L.econ.unrest = (L.econ.unrest || 0) + 0.5;
  settle(th, S, rng, { mutiny: k });
}

// Whether either of them asks for a table today.
function asking(th, S, rng) {
  const v = th.vars;
  const w = warOf(S, th);
  if (!w || S.day - w.start < 6 || S.day < (v.nextTable || 0)) return;
  const mine = ['a', 'b'].filter((q) => ruled(S, th, q));
  if (mine.length) {
    // (Someone playing rules one of them: the other's council, once it's had
    // enough, has them asked. The answer's theirs.)
    const k = other(mine[0]);
    if (mine.length > 1 || sway(th, k) > -0.06 || !rng.chance(0.4)) return;
    v.nextTable = S.day + 4;
    if (S.sim.crown.peaceOffer(civOf(S, th, mine[0]), civOf(S, th, k), w, S.day)) S.note(th, `${claimant(th, k).name} has asked ${claimant(th, mine[0]).name} for peace.`, { news: homes(S, th) });
    return;
  }
  if (Math.abs(w.score) >= 100) return void settle(th, S, rng);
  const got = v.aim.k === 'town' && town(S, v.aim.sid).civ === civOf(S, th, 'a');
  if (got) all(th, 'a', 'peace', 'have', 0.35, 'we have what we came for', { set: true });
  const s = { a: sway(th, 'a') + (ahead(S, th, 'a') < -20 ? -0.12 : 0), b: sway(th, 'b') + (ahead(S, th, 'b') < -20 ? -0.12 : 0) };
  const k = s.a <= s.b ? 'a' : 'b';
  if (s[k] > -0.06 || !rng.chance(0.4)) return;
  const o = other(k);
  const [me, them] = [claimant(th, k), claimant(th, o)];
  if (s[o] < 0.25 || rng.chance(0.3 + v.trust * 0.4)) {
    v.asker = k;
    S.go(th, 'parley');
    return;
  }
  v.nextTable = S.day + 4;
  steel(th, o, -0.08);
  all(th, o, 'peace', 'refused', 0.1, 'they asked for terms, and we sent them away');
  S.note(th, `${me.name} asked for a table to talk at. ${them.name} sent the messenger back without a horse.`, { news: homes(S, th) });
}

// ------------------------------------------------------------ settled
// How it lies between them when they sit down: over nought, for `a`.
export function balance(S, th) {
  const w = warOf(S, th);
  if (!w) return 0;
  const [A, B] = [civOf(S, th, 'a'), civOf(S, th, 'b')];
  return w.score + ((w.weary[B.id] || 0) - (w.weary[A.id] || 0)) * 25 + (sway(th, 'a') - sway(th, 'b')) * 25 - (w.b.length - w.a.length) * 14;
}

// Someone from each capital who might be wed: the ruler's own kin, or the
// ruler, or else whoever's of the best family there.
const fine = (q) => (q.job === 'noble' || q.councillor !== undefined ? 500 : 0) + (q.coins || 0);
function match(S, th) {
  const out = [];
  const v0 = (q) => th.vars.c.some((c) => c.ref.idx === q.idx && c.ref.sid === q.sid);
  for (const k of ['a', 'b']) {
    const L = capital(S, th, k);
    const r = L && S.sim.realms.ruler(civOf(S, th, k));
    if (!r) return null;
    const ok = (q) => q.age === 'adult' && single(L, q) && !q.away && q.soldier === undefined && q.captive === undefined && !['guard', 'priest', 'mayor'].includes(q.job);
    const kin = residents(L).filter((q) => q !== r && ok(q) && ((q.parents || []).includes(r.idx) || (r.parents || []).some((x) => (q.parents || []).includes(x))))[0];
    const one = kin || (ok(r) ? r : null) || residents(L).filter((q) => ok(q) && !v0(q)).sort((x, y) => fine(y) - fine(x))[0];
    if (!one) return null;
    out.push({ L, r: one, ruler: one === r });
  }
  // (Whoever rules stays where they rule.)
  return out[0].ruler && out[1].ruler ? null : out;
}

function settle(th, S, rng, o = {}) {
  const v = th.vars;
  const w = warOf(S, th);
  if (!w || th.done) return;
  const [A, B] = [civOf(S, th, 'a'), civOf(S, th, 'b')];
  const [a, b] = [claimant(th, 'a'), claimant(th, 'b')];
  const bal = balance(S, th) + (o.mutiny === 'a' ? -30 : o.mutiny === 'b' ? 30 : 0);
  const realms = S.sim.realms;
  const friends = w.b.filter((id) => id !== B.id && S.sim.politics.lordOf(S.game.world.ow.civs[id]) !== B);
  let victor = bal >= 25 ? 'a' : bal <= (friends.length ? -8 : -25) ? 'b' : null;
  let deal = null;
  let out = null;
  const pair = !o.mutiny && Math.abs(bal) < 45 && match(S, th);
  if (pair && rng.chance(v.wed ? 0.9 : 0.22 + (nature(recOfClaimant(S, a)).kindness - 0.5) * 0.3)) {
    // A wedding.
    const [x, y] = pair;
    const names = [full(x.r), full(y.r)];
    const [stay, go] = x.ruler || !y.ruler ? [x, y] : [y, x];
    const [came] = S.sim.sendPeople(go.L, [go.r], stay.L, 'to be married') || [];
    if (came) {
      marry(stay.L, stay.r, came);
      victor = null;
      deal = { k: 'marriage', text: `${names[0]} of ${townName(S, seatOf(S, th, 'a'))} and ${names[1]} of ${townName(S, seatOf(S, th, 'b'))} are to be married, and nobody else is to die of it.` };
      out = 'war_wed';
    }
  }
  if (!deal && victor === 'a') {
    const aim = v.aim;
    const s = aim.k === 'town' ? town(S, aim.sid) : null;
    const yoke = (aim.k === 'yoke' || bal >= 85) && !S.facts.last('yoke', FALLS);
    if (yoke) {
      deal = { k: 'vassal', text: `The ${plain(B)} will serve the ${plain(A)}, and pay tribute every week.` };
      out = 'war_yoke';
    } else if (s && s.civ === A) deal = { k: 'keep', text: `The ${plain(A)} keep ${s.name}, which is what they came for.` };
    else if (s && s.civ === B && !realms.isCapital(s)) deal = { k: 'town', sid: s.id, text: `The ${plain(B)} give up ${s.name}.` };
    else if (aim.k === 'handover') deal = { k: 'handover', text: handOver(th, S, rng) };
    deal ||= { k: 'paid', n: 160, text: `The ${plain(B)} will pay for it, in coin.` };
    out ||= 'war_won';
  } else if (!deal && victor === 'b') {
    deal = { k: 'paid', n: 140, text: `The ${plain(A)} go home with nothing, and pay for the damage.` };
    out = friends.length ? 'war_coalition' : 'war_lost';
  }
  deal ||= { k: 'white', text: 'Neither has anything to show for it. Both are too tired to say so.' };
  out ||= 'war_bled';
  if (o.mutiny) out = 'war_mutiny';
  const why = [v.facts[v.facts.length - 1]];
  v.settled = 1;
  if (deal.k === 'vassal') S.facts.add({ k: 'yoke', w: 7, war: w.id, sid: seatOf(S, th, 'b'), civs: [A.id, B.id], because: why, text: `The ${plain(B)} were made to serve the ${plain(A)}.` });
  if (deal.k === 'marriage') S.facts.add({ k: 'peace_wed', w: 6, war: w.id, sid: seatOf(S, th, 'a'), civs: [A.id, B.id], because: why, by: v.wed && v.wed !== 1 ? v.wed : null, text: `The ${plain(A)} and the ${plain(B)} made peace with a wedding.` });
  S.sim.war.peace(w, S.day, rng, victor, false, deal);
  if (deal.k === 'marriage') {
    realms.shift(A, B, 45, S.day);
    if (!S.sim.politics.bound(A, B)) S.sim.politics.ally(A, B, S.day);
  }
  owed(th, S, victor);
  // Whoever won has frightened everyone else a little.
  if (victor === 'a') for (const p of v.p) if (!p.gone && !p.in) realms.shift(S.game.world.ow.civs[p.civ], A, -8, null);
  for (const k of ['a', 'b']) {
    const L = capital(S, th, k);
    if (L && k !== victor && victor) L.econ.unrest = (L.econ.unrest || 0) + 0.35;
    else if (L) L.econ.unrest = Math.max(0, (L.econ.unrest || 0) - 0.2);
  }
  const last = {
    war_wed: `${deal.text} There was a good deal of food, and both armies came.`,
    war_won: `${deal.text} ${a.name} got what they wanted. There are a good many graves to show for it.`,
    war_yoke: `${deal.text} ${b.name} signed it standing up, and sat down after.`,
    war_coalition: `${deal.text} It was ${andList(friends.map((id) => `the ${plain(S.game.world.ow.civs[id])}`))} coming in that settled it.`,
    war_lost: `${deal.text} ${b.name} had only wanted to be let alone.`,
    war_bled: deal.text,
    war_mutiny: `${deal.text} ${claimant(th, o.mutiny || 'a').name} has a crown still, and no army to speak of.`,
  }[out];
  S.end(th, out, last, { news: homes(S, th) });
}

// The one sheltered there, given up.
function handOver(th, S, rng) {
  const f = S.facts.last('shelter', 90, (q) => q.civs[0] === th.vars.civ);
  const t = f && f.data && S.thread(f.data.th);
  const c = t && t.vars.c && claimant(t, f.data.c);
  const r = c && recOfClaimant(S, c);
  const L = r && layoutOf(S, c.ref.sid);
  if (!L) return `The ${plain(civOf(S, th, 'b'))} will shelter nobody who claims that throne again.`;
  const a = recOfClaimant(S, claimant(th, 'a'));
  if (a && nature(a).kindness < 0.45) {
    S.facts.add({ k: 'hanged', w: 5, sid: c.ref.sid, civs: [th.vars.civ], who: [c.ref], because: [f.id], text: `${c.name}, who claimed a throne, was handed over and hanged.` });
    S.sim.recordDeath(L, r, 'hanging', null, S.day);
    return `${c.name} was handed over at the border. They asked for their hat, and were given it.`;
  }
  S.sim.society.exile(L, r, S.day, rng, 'the peace');
  return `${c.name} is to go over the sea, and claim nothing from there.`;
}

// Shares of the spoils, promised: paid, or not.
function owed(th, S, victor) {
  const v = th.vars;
  for (const q of v.promises) {
    const p = v.p[q.p];
    if (q.w !== 'spoils' || p.in !== q.c || victor !== q.c) continue;
    const L = capital(S, th, q.c);
    const T = S.sim.layoutOf(p.sid);
    const c = S.game.world.ow.civs[p.civ];
    const c0 = claimant(th, q.c);
    if (L && T && T.econ && L.econ.treasury >= 140) {
      L.econ.treasury -= 120;
      T.econ.treasury += 120;
      S.note(th, `${c0.name} paid the ${plain(c)} their share, to the coin.`);
    } else {
      S.facts.add({ k: 'broken', w: 5, sid: p.sid, civs: [civOf(S, th, q.c).id, c.id], because: [q.f], text: `${c0.name} promised the ${plain(c)} ¤120 of the spoils, and never paid it.` });
      S.sim.realms.shift(c, civOf(S, th, q.c), -25, S.day);
      S.note(th, `The ${plain(c)} are still waiting for their share. ${c0.name} doesn't answer the letters.`, { news: [p.sid] });
    }
  }
}

// It ended some other way: a realm beaten flat, or the one who ruled it (and
// plays) made peace.
function over(th, S, o) {
  if (th.done || th.vars.settled) return;
  const v = th.vars;
  const won = o && o.victor === v.civ ? 'a' : o && o.victor === v.foe ? 'b' : null;
  owed(th, S, won);
  const text = (o && o.text) || 'The war is over.';
  S.end(th, won === 'a' ? (o.terms === 'vassal' ? 'war_yoke' : 'war_won') : won === 'b' ? (v.p.some((p) => p.came && p.in === 'b') ? 'war_coalition' : 'war_lost') : 'war_bled', text, { news: homes(S, th) });
}

// ------------------------------------------------------------ the council's day
function decide(th, S, rng) {
  const v = th.vars;
  const [A, B] = [civOf(S, th, 'a'), civOf(S, th, 'b')];
  const a = claimant(th, 'a');
  const n = sway(th, 'a');
  const W = S.sim.war;
  const home = homes(S, th);
  const off = W.atWar(A) || W.atWar(B) || S.sim.politics.bound(A, B) || W.truce(A, B, S.day);
  // (A ruler set on it may go against the lot of them; and they'll remember.)
  const force = n < 0 && v.resolve.a > 0.3 && !v.amends && rng.chance(v.resolve.a * 0.5);
  if (!off && (n >= 0 || force)) {
    if (force) {
      v.overruled = 1;
      all(th, 'a', 'peace', 'overruled', 0.2, 'we told them not to');
      S.note(th, `${townName(S, v.cap)}'s council said no. ${a.name} thanked them, and sent for a horse.`, { news: home });
    }
    const w = W.declare(A, B, { ...v.why, aim: v.aim }, S.day, rng);
    v.war = w.id;
    return void S.go(th, 'war');
  }
  const f = S.facts.add({ k: 'stood_down', w: 4, sid: v.cap, civs: [A.id, B.id], because: [v.facts[0]], text: v.amends ? `The ${plain(B)} made amends, and the ${plain(A)} stayed at home.` : `The council of the ${plain(A)} would not have a war with the ${plain(B)}.` });
  v.facts.push(f.id);
  S.sim.realms.shift(A, B, v.amends ? 18 : 6, S.day);
  // (A truce of sorts: they'll not be back at the same table next week.)
  W.truces[W.key(A, B)] = S.day + (v.amends ? 30 : 18);
  S.end(th, v.amends ? 'war_amends' : 'war_stood_down', off ? 'Something else came up. It was not mentioned again.' : v.amends ? `${f.text} ${a.name} counted it twice, and said it would do.` : `${f.text} ${a.name} has taken to walking about at night.`, { news: home });
}

// `b` may try to buy its way out of it: if it's kind, or the weaker.
function amends(th, S, rng) {
  const v = th.vars;
  const b = claimant(th, 'b');
  const r = b.by !== 'player' && recOfClaimant(S, b);
  if (!r || v.offered || !rng.chance(clamp(0.05 + nature(r).kindness * 0.45 - v.resolve.b * 0.4 + (S.sim.politics.strength(civOf(S, th, 'a')) > S.sim.politics.strength(civOf(S, th, 'b')) * 1.2 ? 0.2 : 0), 0.05, 0.85))) return;
  v.offered = 1;
  S.note(th, `${b.name} has written to ${claimant(th, 'a').name}, offering amends. It has to get there before the council sits.`, { news: [v.capB] });
  letter(th, S, {
    k: 'b', role: 'amends', to: civOf(S, th, 'a'), sid: v.cap, days: TALK, title: `Carry an offer of amends to ${townName(S, v.cap)}`,
    lines: [`I hear there is talk of ${v.why.text}.`, '', 'It need not come to swords. ¤80, and my word it will not happen again.'],
    pitch: `If this is in ${claimant(th, 'a').name}'s hand before their council sits, there may be no war at all. If it isn't, there may.`,
  });
}

function paidAmends(th, S, by = null) {
  const v = th.vars;
  if (v.amends || v.war !== null) return;
  const from = capital(S, th, 'b');
  const to = capital(S, th, 'a');
  const n = from && to ? Math.min(80, Math.max(0, Math.floor(from.econ.treasury) - 10)) : 0;
  if (n > 0) {
    from.econ.treasury -= n;
    to.econ.treasury += n;
  }
  v.amends = 1;
  all(th, 'a', 'peace', 'amends', 0.24, 'they\'ve offered to put it right');
  steel(th, 'a', -0.18);
  S.note(th, `The offer of amends reached ${townName(S, v.cap)}. The council passed it round the table.`, { news: [v.cap], by });
}

// Said from a throne someone playing sits on (see crown.js).
// (Round 154) The same, from whoever governs the town it's in.
export function hallWord(S, id, act, L) {
  const th = S && S.thread(id);
  if (!th || th.done) return null;
  const pid = S.sim.office.holder(L.settlement.id)?.pid || null;
  if (pid) S.touch(th, pid);
  const M = MOTIFS[th.m];
  return M && M.hallWord ? M.hallWord(th, S, act, L, pid) : null;
}
export function crownWord(S, id, act, civ, k = null) {
  const th = S && S.thread(id);
  if (!th || th.done) return null;
  const pid = S.sim.crown.of(civ)?.holder?.pid || null;
  if (pid) S.touch(th, pid);
  // (Round 153: the other great stories have words of their own for it.)
  const M = MOTIFS[th.m];
  if (M && M.crownWord) return M.crownWord(th, S, act, civ, pid);
  if (act === 'amends') {
    paidAmends(th, S, pid);
    return 'sent amends';
  }
  const w = warOf(S, th);
  if (act === 'join' && w && !S.sim.war.atWar(civ) && S.sim.war.join(w, k, civ, S.day, 'by its ruler\'s word')) {
    all(th, k, 'fight', 'friends', 0.18, 'we\'re not alone in it');
    all(th, other(k), 'peace', 'foes', 0.24, 'there are more of them every week');
    return `went to war beside ${The(S, th, k)}`;
  }
  return null;
}
function askCrowns(th, S) {
  const v = th.vars;
  const crown = S.sim.crown;
  if (!crown) return;
  const [A, B] = [civOf(S, th, 'a'), civOf(S, th, 'b')];
  if (v.war === null) {
    const C = crown.of(B);
    if (!C || !C.holder) return;
    crown.addItem(C, {
      key: `council:${th.id}`, kind: 'war', prio: 9, title: `The ${plain(A)} talk of war with us`,
      why: [`Their council sits at noon on day ${Math.floor(v.gather / DAY)}, over ${v.why.text}. They want ${v.aim.text}.`, 'Amends might turn them. So might a word with their council.'],
      opts: [{ label: 'Send amends (¤80)', fx: { saga: [th.id, 'amends'] } }, { label: 'Let them talk', fx: {}, trivial: true }],
    }, S.day);
    crown.office.tell(C.holder.pid, `The ${plain(A)}'s council talks of war with your realm. It sits on day ${Math.floor(v.gather / DAY)} (N).`, '#ffb070');
    return;
  }
  for (const c of S.sim.realms.civs) {
    const C = crown.of(c);
    if (c === A || c === B || !C || !C.holder || S.sim.war.atWar(c) || S.sim.politics.bound(c, A) || S.sim.politics.bound(c, B) || cutOff(S.game.world.ow, A, c)) continue;
    crown.addItem(C, {
      key: `side:${th.id}`, kind: 'war', prio: 5, title: `War between the ${plain(A)} and the ${plain(B)}`,
      why: [`The ${plain(A)} went to war ${v.aim.text}. Both have sent to ask where you stand.`],
      opts: [{ label: `Stand with the ${plain(B)}`, fx: { saga: [th.id, 'join', 'b'] } }, { label: `Stand with the ${plain(A)}`, fx: { saga: [th.id, 'join', 'a'] } }, { label: 'Keep out of it', fx: {}, trivial: true }],
    }, S.day);
  }
}

// ------------------------------------------------------------ the story itself
motif({
  id: 'conquest',
  family: 'realm',
  max: 4,
  tone: 'hard',
  key: (o) => `war:${o.vars.civ}:${o.vars.foe}`,
  title: (th, S) => {
    const v = th.vars;
    return v.aim.k === 'town' ? `The War for ${townName(S, v.aim.sid)}` : `War with the ${plain(civOf(S, th, 'b'))}`;
  },
  // (A war that began some other way: a ruler who plays, a mod. One over who
  // rules is the succession's to tell.)
  seeds: [{ on: 'war_declared', make: (ev, S) => {
    const w = S.sim.war.wars.find((q) => q.id === ev.war);
    if (!w || w.reason === 'crown' || w.reason === 'story' || wars(S).some((t) => t.vars.war === w.id)) return null;
    const [a, b] = [S.game.world.ow.civs[ev.a], S.game.world.ow.civs[ev.b]];
    return composeWar(S, a, b, { k: w.reason, text: w.why }, { war: w.id, aim: w.aim });
  } }],
  nodes: {
    council: {
      fade: 8,
      enter(th, S) {
        const v = th.vars;
        setOut(th, S);
        if (v.war !== null) return void S.go(th, 'war');
        const [a, b] = v.c;
        v.gather = (S.day + TALK) * DAY + NOON;
        const f = S.facts.add({ k: 'gather', w: 5, sid: v.cap, civs: [v.civ, v.foe], because: v.why.f ? [v.why.f] : null, text: `${a.name} put it to the council that there should be war with ${The(S, th, 'b')}, over ${v.why.text}.` });
        v.facts.push(f.id);
        S.note(th, `${f.text} They settle it on day ${S.day + TALK}, at noon.`, { news: homes(S, th) });
        S.emit('arc_crisis', { sid: v.cap, civ: v.civ });
        S.trace('war', `${b.name}: council ${sway(th, 'a').toFixed(2)}`, th);
        spread(th, S);
        askCrowns(th, S);
      },
      hour(th, S, rng) {
        if (S.now >= th.vars.gather && !lost(th, S)) decide(th, S, rng);
      },
      day(th, S, rng) {
        if (lost(th, S)) return;
        heirs(th, S);
        if (S.now >= th.vars.gather) return void decide(th, S, rng);
        amends(th, S, rng);
        moves(th, S, rng);
      },
    },
    war: {
      fade: 90,
      enter(th, S, o) {
        const v = th.vars;
        if (o && o.back) return;
        for (const t of S.tasksOf(th, 'amends')) S.closeTask(t, 'void');
        const f = S.facts.last('war', 3, (q) => q.war === v.war) || S.facts.add({ k: 'war', w: 8, war: v.war, civs: [v.civ, v.foe], because: v.facts.slice(0, 1), text: `The ${plain(civOf(S, th, 'a'))} went to war with the ${plain(civOf(S, th, 'b'))} over ${v.why.text}.` });
        v.facts.push(f.id);
        S.note(th, `It's war. ${cap(The(S, th, 'a'))} mean ${v.aim.text}.`, { news: homes(S, th) });
        spread(th, S);
        tellKnown(S, th, `It's war between ${The(S, th, 'a')} and ${The(S, th, 'b')}.`, '#ff7060');
        askCrowns(th, S);
        for (const p of v.p) {
          const side = S.sim.war.sideOf(warOf(S, th), S.game.world.ow.civs[p.civ]);
          if (side) p.in = side;
        }
        // A letter to whoever's likeliest to come in, from whoever needs it.
        const i = v.p.map((p, j) => ({ j, p, s: stance(th, p) })).filter((q) => !q.p.in && !q.p.gone && q.s.k !== 'a').sort((x, y) => (y.s.by.b - y.s.by.a) - (x.s.by.b - x.s.by.a))[0];
        if (i) {
          const c = S.game.world.ow.civs[i.p.civ];
          letter(th, S, {
            k: 'b', role: 'call', to: c, sid: i.p.sid, days: 6, data: { p: i.j }, title: `Carry a call for help to ${townName(S, i.p.sid)}`,
            lines: [`The ${plain(civOf(S, th, 'a'))} have come over our border, ${v.aim.text}.`, '', 'If we fall, look at a map, and see who is next.'],
            pitch: `The ${plain(c)} might stand with us, if somebody asks them properly. Will you?`,
          });
        }
        const L = capital(S, th, 'b');
        const cpt = v.council.b.find((q) => q.k === 'captain');
        if (L && cpt && !ruled(S, th, 'b')) {
          S.post(th, {
            role: 'supper', kind: 'fetch', title: `Bread for the soldiers of ${townName(S, v.capB)}`, sid: v.capB, giver: R.rec(v.capB, cpt.idx), item: 'bread', n: 8, days: 8, at: townMid(L.settlement), r: 60, hand: 'auto',
            pitch: 'They\'ll stand if they\'re fed. They won\'t if they\'re not. Eight loaves would see them to the border.', reward: { coins: 12, from: R.town(v.capB), rep: 10, renown: v.capB, renownPts: 5, renownWhy: 'feeding the soldiers', fame: 1 },
          });
        }
      },
      day(th, S, rng) {
        if (lost(th, S)) return;
        heirs(th, S);
        count(th, S);
        nations(th, S, rng);
        for (const k of ['a', 'b']) if (!ruled(S, th, k) && S.day - warOf(S, th).start >= 7 && rng.chance(grumbling(S, th, k))) return void mutiny(th, S, k, rng);
        moves(th, S, rng);
        asking(th, S, rng);
      },
    },
    // A table, and a day to sit at it: nobody marches till then.
    parley: {
      fade: 8,
      enter(th, S) {
        const v = th.vars;
        const w = warOf(S, th);
        v.gather = (S.day + TABLE) * DAY + NOON;
        if (w) w.parley = S.day + TABLE;
        const pair = S.sim.war.nearestPair(civOf(S, th, 'a'), civOf(S, th, 'b'), 99, false);
        v.table = pair ? pair[1].id : v.capB;
        const me = claimant(th, v.asker);
        S.note(th, `${me.name} has asked for a table. They sit down in ${townName(S, v.table)} at noon on day ${S.day + TABLE}. Till then nobody marches.`, { news: [...homes(S, th), v.table] });
        tellKnown(S, th, `${cap(The(S, th, 'a'))} and ${The(S, th, 'b')} will talk, in ${townName(S, v.table)}, at noon on day ${S.day + TABLE}.`, '#a0e8a0');
      },
      hour(th, S, rng) {
        if (S.now >= th.vars.gather && !lost(th, S)) table(th, S, rng);
      },
      day(th, S, rng) {
        if (lost(th, S)) return;
        heirs(th, S);
        spread(th, S);
        if (S.now >= th.vars.gather) table(th, S, rng);
      },
    },
  },
  on: {
    battle(th, ev, S) {
      const v = th.vars;
      if (ev.war !== v.war) return;
      const k = ev.winner === v.civ ? 'a' : 'b';
      const hard = ev.decisive ? 1.4 : 1;
      all(th, k, 'fight', 'won', 0.12 * hard, 'we\'re winning');
      all(th, other(k), 'peace', 'lost', 0.18 * hard, `we lost too many at ${ev.name}`);
      steel(th, other(k), -0.05 * hard);
      if (ev.dead >= 3) for (const s of ['a', 'b']) for (const q of v.council[s]) if (q.k === 'temple') reason(q, 'peace', 'dead', 0.15, `I've buried ${ev.dead} this week`);
      const f = S.facts.last('battle', 2, (q) => q.war === ev.war);
      if (f && !v.facts.includes(f.id)) v.facts.push(f.id);
      S.note(th, f ? f.text : `${cap(The(S, th, k))} won ${ev.name}.`);
    },
    town_taken(th, ev, S) {
      const v = th.vars;
      if (ev.war !== v.war) return;
      const w = warOf(S, th);
      const k = w && w.a.includes(ev.by) ? 'a' : 'b';
      all(th, k, 'fight', 'taken', 0.15, `we've taken ${townName(S, ev.sid)}`);
      all(th, other(k), 'peace', 'fallen', 0.2, `we've lost ${townName(S, ev.sid)}`);
      const f = S.facts.last('town_taken', 2, (q) => q.sid === ev.sid);
      if (f && !v.facts.includes(f.id)) v.facts.push(f.id);
      S.note(th, f ? f.text : `${townName(S, ev.sid)} has fallen.`);
    },
    war_over(th, ev, S) {
      if (ev.war === th.vars.war) over(th, S, (S.sim.war.past.find((w) => w.id === ev.war) || {}).over);
    },
  },
  tasks: {
    amends: {
      yes: 'I\'ll get it there.',
      no: 'Not me.',
      npcs: { adv: 0.5, guard: 0.4 },
      npcPace: 0.8,
      accepted: (th, t, who, S) => {
        if (who.t === 'pl') S.give(who.pid, t.item, 1);
      },
      npcTry(th, t, who, S, rng) {
        if (rng.chance(0.4)) S.complete(t, who);
      },
      done: (th, t, by, S) => paidAmends(th, S, by && by.t === 'pl' ? by.pid : null),
      thanks: () => ['Amends? ...Hm. And they had it sent by hand. I\'ll put it to the council.'],
      how: (th, t, S) => `Take it to ${claimant(th, 'a').name}, in ${townName(S, th.vars.cap)}, before noon on day ${Math.floor((th.vars.gather || 0) / DAY)}.`,
    },
    call: {
      yes: 'I\'ll ask them.',
      no: 'Not me.',
      npcs: { adv: 0.5, guard: 0.4 },
      npcPace: 1,
      accepted: (th, t, who, S) => {
        if (who.t === 'pl') S.give(who.pid, t.item, 1);
      },
      npcTry(th, t, who, S, rng) {
        if (rng.chance(0.5)) S.complete(t, who);
      },
      done(th, t, by, S) {
        const p = th.vars.p[t.data.p];
        if (!p) return;
        reason(p, 'b', 'letter', by && by.t === 'pl' ? 0.4 : 0.26, 'they asked us, in so many words');
        S.note(th, `The call for help reached ${powerName(S, p)}${t.doneName ? `, by ${t.doneName}'s hand` : ''}.`, { news: [p.sid], by: by && by.t === 'pl' ? by.pid : null });
      },
      thanks: () => ['I\'ve been expecting this. I\'d hoped not to get it. Sit down, you look half dead.'],
      how: (th, t, S) => `Take it to the ruler of the ${plain(S.game.world.ow.civs[th.vars.p[t.data.p].civ])}, in ${townName(S, th.vars.p[t.data.p].sid)}.`,
    },
    supper: {
      yes: 'I\'ll find some.',
      npcs: { adv: 0.2, guard: 0.1 },
      npcPace: 0.4,
      npcTry(th, t, who, S, rng) {
        if (rng.chance(0.4)) S.complete(t, who);
      },
      done(th, t, by, S) {
        const w = warOf(S, th);
        const id = th.vars.foe;
        if (w) w.weary[id] = Math.max(0, (w.weary[id] || 0) - 0.15);
        th.vars.refuse.b = Math.max(0, th.vars.refuse.b - 1);
        all(th, 'b', 'fight', 'fed', 0.1, 'the soldiers have eaten, at least');
        S.note(th, `The soldiers of ${townName(S, th.vars.capB)} marched on full stomachs${t.doneName ? `, thanks to ${t.doneName}` : ''}.`, { news: [th.vars.capB] });
      },
      how: () => 'Bake, buy or find eight loaves of bread, and bring them to the one who asked.',
      thanks: () => ['Bread! Line up. LINE UP. One each!'],
    },
  },
  anchors: (th, S) => [townMid(town(S, th.node === 'parley' ? th.vars.table : th.node === 'council' ? th.vars.cap : th.vars.aim.sid ?? th.vars.capB))].filter(Boolean),
  journal: () => [['(See GREAT EVENTS.)', '#d8c8a0']],
  townTalk,
  respond,
});

function table(th, S, rng) {
  const v = th.vars;
  if (th.done || th.node !== 'parley') return;
  const w = warOf(S, th);
  if (!w) return;
  const [a, b] = v.c;
  const hot = Math.max(v.resolve.a, v.resolve.b, 0);
  const fail = clamp(0.2 + hot * 0.35 - v.trust * 0.5 - (v.broke || 0) * 0.15 - Math.max(0, -Math.max(sway(th, 'a'), sway(th, 'b'))) * 0.4, 0, 0.6);
  delete w.parley;
  if (!rng.chance(fail)) return void settle(th, S, rng);
  v.broke = (v.broke || 0) + 1;
  v.nextTable = S.day + 4;
  const loud = v.resolve.a >= v.resolve.b ? a : b;
  for (const k of ['a', 'b']) steel(th, k, -0.1);
  S.note(th, `The talks in ${townName(S, v.table)} lasted till ${loud.name} threw a cup. It goes on.`, { news: [...homes(S, th), v.table] });
  tellKnown(S, th, `The talks in ${townName(S, v.table)} came to nothing. The war goes on.`, '#ff9080');
  S.go(th, 'war', null, { back: true });
}

// ------------------------------------------------------------ talk
const sideOfTown = (S, th, sid) => {
  const c = S.game.world.ow.settlements[sid]?.civ;
  return !c ? null : c.id === th.vars.civ ? 'a' : c.id === th.vars.foe ? 'b' : null;
};
function townTalk(th, npc, pid, S) {
  const v = th.vars;
  const r = npc.rec;
  if (!r || r.visitor || r.age === 'child' || !v.c.length) return [];
  const sid = r.sid ?? npc.settlement?.id;
  const T = tid(th);
  const c = v.c.find((q) => q.ref.t === 'rec' && q.ref.sid === sid && q.ref.idx === r.idx);
  if (c) return [{ id: 'sgwr_ruler', arg: `${T}:${c.k}`, label: v.war === null ? 'They say there\'ll be a war.' : 'About the war...' }];
  const i = v.p.findIndex((p) => !p.gone && p.sid === sid && p.idx === r.idx);
  if (i >= 0) return [{ id: 'sgwr_realm', arg: `${T}:${i}`, label: `Where do you stand on the ${plain(civOf(S, th, 'a'))} and the ${plain(civOf(S, th, 'b'))}?` }];
  const k = sideOfTown(S, th, sid);
  if (!k) return [];
  const j = v.council[k].findIndex((q) => q.sid === sid && q.idx === r.idx);
  const out = [];
  if (j >= 0) out.push({ id: 'sgwr_seat', arg: `${T}:${k}:${j}`, label: v.war === null ? 'What will you tell the council?' : 'What does the council say of the war?' });
  else out.push({ id: 'sgwr_ask', arg: `${T}:${k}`, label: v.war === null ? 'Is it true there\'ll be a war?' : 'What\'s this war for?' });
  if (r.job === 'guard' && j < 0 && v.war !== null) out.push({ id: 'sgwr_guard', arg: `${T}:${k}`, label: 'What if you just didn\'t go?' });
  return out;
}

function respond(th, npc, pid, id, arg, S) {
  const v = th.vars;
  const T = tid(th);
  const [, x, y, z] = String(arg).split(':');
  const r = npc.rec;
  if (!r) return null;
  if (th.done) return { lines: ['It\'s over. Let\'s leave it over.'] };
  const L = layoutOf(S, r.sid ?? npc.settlement?.id);
  hearOf(S, th, pid);
  const Kn = known(th, pid);
  const said = (k) => (v.asked || {})[`${pid}:${k}`] === S.day;
  const once = (k) => {
    if (said(k)) return false;
    (v.asked ||= {})[`${pid}:${k}`] = S.day;
    return true;
  };
  const who = playerName(S.game, pid, S);
  switch (id) {
    case 'sgwr_ask': {
      const back = v.war !== null ? S.facts.whyWar(v.war, pid) : null;
      const lines = [`It's over ${v.why.text}. ${cap(The(S, th, 'a'))} mean ${v.aim.text}.`];
      if (back) lines.push(`It goes back further than that. ${back[0]}`);
      if (v.war === null) lines.push(`${x === 'a' ? 'Our' : 'Their'} council sits on day ${Math.floor(v.gather / DAY)}. It could go either way.`);
      else if (th.node === 'parley') lines.push(`They're to talk, in ${townName(S, v.table)}, on day ${Math.floor(v.gather / DAY)}. I'm not getting my hopes up.`);
      else lines.push(ahead(S, th, x) > 20 ? 'We\'re winning. That\'s what they tell us.' : ahead(S, th, x) < -20 ? 'We\'re losing. Look at the carts: they go out full and there\'s half as many come back.' : 'Nobody\'s winning it, that I can see.');
      lines.push(nature(r).temper > 0.6 ? 'If they asked me, I\'d go tomorrow.' : nature(r).kindness > 0.55 ? 'I keep thinking there are people over there asking the same thing.' : 'I only want to know if I should be buying flour.');
      return { lines, back: 'Take care.' };
    }
    case 'sgwr_seat': {
      const q = v.council[x] && v.council[x][+y];
      if (!q) return null;
      const n = lean(q);
      (Kn.m ||= {})[`${x}${y}`] = { v: n, at: S.now };
      const side = n > 0 ? 'fight' : 'peace';
      const why = q.why.filter((o) => o.k === side && o.v > 0.05).sort((p1, p2) => p2.v - p1.v).slice(0, 2).map((o) => o.t);
      const but = q.why.filter((o) => o.k !== side && o.v > 0.12).sort((p1, p2) => p2.v - p1.v)[0];
      const lines = [`${v.war === null ? (n > 0 ? 'I\'ll say we should go' : 'I\'ll say we should stay at home') : n > 0 ? 'I say we see it through' : 'I say we end it'}: ${why.join(', and ') || 'somebody has to say something'}.`];
      if (but) lines.push(`Mind you, ${but.t}.`);
      if (Math.abs(n) < 0.2) lines.push('Ask me tomorrow and I may say the other thing.');
      const choices = said(`s${x}${y}`) ? [] : [{ id: 'sgwr_push', arg: `${T}:${x}:${y}:peace`, label: v.war === null ? 'Tell them no.' : 'Tell them to end it.' }, { id: 'sgwr_push', arg: `${T}:${x}:${y}:fight`, label: v.war === null ? 'Tell them yes.' : 'Tell them to hold on.' }];
      return { lines, choices, back: 'I\'ll leave you to think.' };
    }
    case 'sgwr_push': {
      const q = v.council[x] && v.council[x][+y];
      if (!q || !once(`s${x}${y}`)) return { lines: ['You\'ve said your piece for today.'] };
      S.touch(th, pid);
      const n = lean(q) * (z === 'fight' ? 1 : -1);
      if (!persuade(S, npc, S.rng(th, S.day + r.idx * 7 + z.length), 0.4, n < -0.5 ? 0.15 : 0)) return { lines: ['It\'s easy for you. You\'ll not be in the room.'] };
      reason(q, z, `pl:${pid}`, 0.34, z === 'peace' ? 'someone asked me who\'d be left to bring the harvest in' : 'someone reminded me what we stand to lose', { own: true });
      (Kn.m ||= {})[`${x}${y}`] = { v: lean(q), at: S.now };
      const now = lean(q) * (z === 'fight' ? 1 : -1);
      return { lines: [now > 0 ? (z === 'peace' ? '...No. You\'re right. I\'ll tell them no.' : '...You\'re right. I\'ll stand up and say so.') : 'There\'s something in that. I\'ll sleep on it.'] };
    }
    case 'sgwr_ruler': {
      const c = claimant(th, x);
      if (!c) return null;
      const n = v.resolve[x];
      Kn.c[x] = 2;
      const lines = [v.war === null
        ? x === 'a' ? `I've put it to the council. I want ${v.aim.text}, and I've asked nicely for long enough.` : `So I hear. Over ${v.why.text}. I don't want it. I don't say I'd lose it.`
        : th.node === 'parley' ? `We talk on day ${Math.floor(v.gather / DAY)}. I'll believe it when I've signed it.`
          : ahead(S, th, x) > 20 ? 'It goes well. It goes well, and I don\'t sleep.' : ahead(S, th, x) < -20 ? 'It goes badly. You\'re the first who hasn\'t pretended otherwise.' : 'It goes on.'];
      lines.push(n > 0.35 ? 'I\'ll not be the one to stop.' : n > 0 ? 'I\'d want a good reason to stop.' : 'If there was a way out of it that didn\'t shame us, I\'d take it.');
      const choices = [];
      if (!said(`r${x}`)) choices.push({ id: 'sgwr_calm', arg: `${T}:${x}`, label: v.war === null && x === 'a' ? 'There are other ways to settle it.' : 'Talk to them.' }, { id: 'sgwr_steel', arg: `${T}:${x}`, label: 'Don\'t give way.' });
      if (v.war !== null && !v.wed && match(S, th)) choices.push({ id: 'sgwr_wed', arg: `${T}:${x}`, label: 'There are good families here, and there. A wedding would cost less.' });
      return { lines, choices, back: 'I\'ll leave you to it.' };
    }
    case 'sgwr_calm':
    case 'sgwr_steel': {
      if (!once(`r${x}`)) return { lines: ['I heard you.'] };
      S.touch(th, pid);
      const calm = id === 'sgwr_calm';
      const n = v.resolve[x];
      if (!persuade(S, npc, S.rng(th, S.day * 3 + (calm ? 1 : 2)), 0.35, calm ? Math.max(0, n) * 0.3 : Math.max(0, -n) * 0.3)) return { lines: [calm ? 'Everyone who doesn\'t have to decide says that.' : 'It isn\'t your people doing the not giving way.'] };
      steel(th, x, calm ? -0.3 : 0.25);
      if (calm) v.trust = Math.min(1, v.trust + 0.3);
      return { lines: [calm ? '...I\'ll think about what I\'d say to them. I\'ve not let myself, till now.' : 'No, you\'re right. We hold.'] };
    }
    case 'sgwr_wed': {
      if (!once(`w${x}`) || v.wed) return { lines: ['One thing at a time.'] };
      S.touch(th, pid);
      if (!persuade(S, npc, S.rng(th, S.day * 5 + 3), 0.35, Math.max(0, v.resolve[x]) * 0.25)) return { lines: ['I\'m trying to win a war, and you\'ve come about a wedding.'] };
      v.wed = pid;
      v.trust = Math.min(1, v.trust + 0.25);
      steel(th, x, -0.15);
      S.note(th, `${who} put it to ${claimant(th, x).name} that a wedding costs less than a war.`, { by: pid });
      return { lines: ['A wedding. ...It\'s been done. My grandmother was married off to settle a fishing quarrel.', 'I\'ll not raise it first. But if we ever sit down with them, I\'ll not laugh at it either.'] };
    }
    case 'sgwr_realm': {
      const p = v.p[+x];
      if (!p) return null;
      learn(S, th, pid, +x);
      if (p.in) return { lines: [`We're in it already, with the ${plain(civOf(S, th, p.in))}. Talk to the captain if you want to help.`] };
      const s = stance(th, p);
      const why = s.k ? whyJoin(p, s.k) : null;
      const lines = [s.k ? `${s.firm ? 'We\'re for' : 'I lean to'} the ${plain(civOf(S, th, s.k))}. ${cap(why || 'I couldn\'t tell you why')}.` : 'It\'s their quarrel. I\'d like it to stay theirs.'];
      if (s.k && !s.firm) lines.push('Leaning isn\'t marching.');
      return { lines, choices: said(`p${x}`) ? [] : [['b', `Stand with the ${plain(civOf(S, th, 'b'))}.`], ['a', `Stand with the ${plain(civOf(S, th, 'a'))}.`], ['o', 'Stay out of it.']].map(([k, label]) => ({ id: 'sgwr_stand', arg: `${T}:${x}:${k}`, label })), back: 'Thank you.' };
    }
    case 'sgwr_stand': {
      const p = v.p[+x];
      if (!p || !once(`p${x}`)) return { lines: ['You\'ve said. I\'m thinking.'] };
      S.touch(th, pid);
      const s = stance(th, p);
      if (!persuade(S, npc, S.rng(th, S.day * 11 + r.idx), 0.38, y !== 'o' && s.k && s.k !== y ? 0.15 : 0)) return { lines: ['And will you be standing at the front of it? No. I thought not.'] };
      if (y === 'o') {
        for (const k of ['a', 'b']) reason(p, k, `out:${pid}`, -0.02, 'it isn\'t our quarrel', { own: true });
        if (s.k) reason(p, s.k, `pl:${pid}`, -0.4, 'I was asked to think who\'d be sent', { own: true });
      } else reason(p, y, `pl:${pid}`, 0.4, y === 'b' ? 'someone made me look at a map' : 'someone made a good case for it', { own: true });
      learn(S, th, pid, +x);
      return { lines: [y === 'o' ? 'You\'re the first to come here and ask me for nothing. We\'ll stay at home.' : `...I'll call my own council. ${v.war === null ? 'If it comes to it, we\'ll see.' : 'I promise nothing. But I\'ll call them.'}`] };
    }
    case 'sgwr_guard': {
      const g = (v.guards ||= {})[`${L.settlement.id}.${r.idx}`];
      if (g) return { lines: ['I told you. When they call the names out, I\'ll be sitting down.'] };
      if (!once(`g${L.settlement.id}.${r.idx}`)) return { lines: ['Don\'t. Not where the captain can hear.'] };
      S.touch(th, pid);
      if (!persuade(S, npc, S.rng(th, r.idx * 13 + S.day), 0.28 + (nature(r).kindness - 0.5) * 0.5 + (S.sim.war.weariness(civOf(S, th, x)) || 0) * 0.25, 0.05)) {
        if (nature(r).temper > 0.65) {
          repWith(S, L, r, -8);
          return { lines: ['Say that again and I\'ll have you up before the captain.'] };
        }
        return { lines: ['And let the rest go without me? I couldn\'t look at them after.'] };
      }
      v.guards[`${L.settlement.id}.${r.idx}`] = 1;
      v.refuse[x] += 1;
      return { lines: ['...There\'s a few of us have said it. Not out loud.', v.refuse[x] >= 3 ? 'There\'s more than a few, now.' : 'If enough of us sat down at once, what could they do?'] };
    }
    default:
      return null;
  }
}
