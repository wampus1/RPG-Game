// (Round 150) The great stories: what they all have in common.
//
// A great story (an arc) is an ordinary thread of the stories (see core.js:
// so it's saved, has tasks, a journal, and people who'll talk of it), but
// nobody has written how it goes. It has:
//   - claimants (`th.vars.c`): people who each want it to come out their
//     way. Each has a nature, a way of going about things, and things they
//     won't stoop to; and each makes moves (see moves.js).
//   - powers (`th.vars.p`): those whose word decides it: the towns (their
//     mayors speak for them), the watch, the temple, the court, the
//     merchants. Each leans one way or another for reasons, every one of
//     them something somebody did or something about them, kept and told.
//   - hinges: the powers it turns on just now, whose change of heart would
//     change how it ends.
// Anyone can move a power: a claimant, a townsperson carrying a letter,
// someone playing with a good word, a coin, or a secret.
//
// What each player knows of it (`th.vars.known[pid]`) is only what they've
// been told or seen: who they've heard speak, whose secrets they've found.
//
// The shapes (who claims what, how it's decided, what comes after) are
// each their own motif: see motifs/succession.js.
import { resolve, nameOf, pidOf, playerName } from './refs.js';
import { alive, mayorOf, DAY } from '../econ.js';
import { hash4, clamp } from '../../util/rng.js';
import { P as nature, residents } from '../mind/common.js';
import { isSore, soreWhy } from './legacy.js';

// How a power stands: below this it hasn't made up its mind; above, it
// won't easily be moved.
const LEAN = 0.14;
const FIRM = 0.6;
const MOST_REASONS = 9;

export const full = (r) => (r && r.name ? `${r.name.first} ${r.name.last}` : 'someone');
export const plain = (c) => (c ? c.name.replace(/^The /, '') : 'realm');
export const arcs = (S) => S.threads.filter((t) => t.vars && t.vars.arc);
export const liveArcs = (S) => arcs(S).filter((t) => !t.done);
export const civOfArc = (S, th) => S.game.world.ow.civs[th.vars.civ] || null;
export const capOf = (S, th) => S.sim.layoutOf(th.vars.cap);
export const claimant = (th, k) => th.vars.c.find((c) => c.k === k) || null;
export const running = (th) => th.vars.c.filter((c) => !c.out);
export const firstName = (c) => c.name.split(' ')[0];

const grown = (r) => r && alive(r) && !r.migrated && !r.visitor && r.age !== 'child';

// ------------------------------------------------------------ who speaks
// Who speaks for a power just now: { rec, pid, name, title }. A town a
// player governs is theirs to speak for. The rest have someone who does
// till they're gone, and then someone else; what the last one was won over
// by (a gift, a threat, a kind word) goes with them.
export function speaker(S, th, p) {
  const L = S.game.world.layouts.get(p.sid);
  if (!L || !L.econ) return null;
  if (p.k === 'town') {
    const h = S.sim.office && S.sim.office.holder(p.sid);
    if (h) return change(p, `pl:${h.pid}`, { pid: h.pid, name: playerName(S.game, h.pid, S) || h.name, title: 'who governs it', L });
    const m = mayorOf(L) || L.npcs[p.idx];
    const r = grown(m) ? m : best(L, (q) => (q.age === 'elder' ? 1 : 0) + nature(q).sociability, th);
    return r ? change(p, r.idx, { rec: r, name: full(r), title: r.job === 'mayor' ? 'its mayor' : 'who speaks for it', L }) : null;
  }
  // (Round 152: another realm, that might come into a war: its ruler speaks.)
  if (p.k === 'realm') {
    const civ = S.game.world.ow.civs[p.civ];
    const r = civ && !civ.merged && S.sim.realms.ruler(civ);
    return r && !(S.sim.crown && S.sim.crown.ruled(civ)) ? change(p, r.idx, { rec: r, name: full(r), title: 'who rules it', L }) : null;
  }
  // (Round 153: an outlaw's own people: whoever's next after the chief.)
  if (p.k === 'crew') {
    const b = S.sim.bandits.get(p.band);
    const m = b && b.members.filter((q) => q.id !== th.vars.chief)[0];
    return m ? change(p, m.id, { rec: m, name: full(m), title: 'second in the band', L }) : null;
  }
  const cur = L.npcs[p.idx];
  // (Round 151: in a rising, the sorts of people a town's made of.)
  const fits = FOLK[p.k] ? (r) => FOLK[p.k].jobs.includes(r.job) || (p.k === 'hearth' && r.age === 'elder') : { watch: (r) => r.job === 'guard', temple: (r) => r.job === 'priest', court: (r) => r.job === 'noble' || r.councillor !== undefined, guild: () => true }[p.k];
  if (p.idx !== undefined && grown(cur) && fits(cur)) return { rec: cur, name: full(cur), title: TITLE[p.k], L };
  const rate = FOLK[p.k] ? (r) => (fits(r) ? 1 + nature(r).sociability + (r.skills?.leadership || 0) : -1) : {
    watch: (r) => (r.job === 'guard' ? 1 + (r.skills?.combat || 0) + nature(r).bravery * 0.5 : -1),
    temple: (r) => (r.job === 'priest' ? 1 + (r.skills?.lore || 0) : -1),
    court: (r) => (r.job === 'noble' || r.councillor !== undefined ? 1 + nature(r).sociability : -1),
    guild: (r) => (['merchant', 'shopkeeper', 'innkeeper', 'smith', 'baker', 'tailor'].includes(r.job) ? 1 + Math.min(4, (r.coins || 0) / 60) : -1),
  }[p.k];
  const r = best(L, rate, th);
  return r ? change(p, r.idx, { rec: r, name: full(r), title: TITLE[p.k], L }) : null;
}
// The sorts of people in a town, for a rising.
export const FOLK = {
  farm: { name: 'the farms', jobs: ['farmer', 'fisher', 'laborer', 'miner', 'lumberjack', 'trapper', 'handler', 'miller'] },
  craft: { name: 'the workshops', jobs: ['blacksmith', 'smith', 'carpenter', 'builder', 'tailor', 'glassblower', 'baker', 'herbalist', 'jeweller', 'cook', 'mason', 'potter'] },
  hearth: { name: 'the old folk', jobs: ['retired', 'beggar'] },
};
const TITLE = { farm: 'who speaks for the farms', craft: 'who speaks for the workshops', hearth: 'whom the old folk listen to', watch: 'captain of the watch', temple: 'who keeps the temple', court: 'first at court', guild: 'first among the merchants' };

function best(L, rate, th) {
  const taken = new Set((th.vars.c || []).filter((c) => !c.out && c.ref.sid === L.settlement.id).map((c) => c.ref.idx));
  let top = null;
  for (const r of L.npcs) {
    if (!grown(r) || r.away || r.ruler !== undefined || taken.has(r.idx)) continue;
    const v = rate(r);
    if (v > 0 && (!top || v > top.v)) top = { r, v };
  }
  return top ? top.r : null;
}

function change(p, idx, out) {
  if (p.idx !== idx) {
    if (p.idx !== undefined) p.why = p.why.filter((q) => !q.own);
    p.idx = idx;
  }
  p.who = out.name;
  return out;
}

export const powerName = (S, p) => (p.k === 'crew' ? 'the band' : p.k === 'realm' ? `the ${plain(S.game.world.ow.civs[p.civ])}` : {  town: S.game.world.ow.settlements[p.sid]?.name || 'a town', watch: 'the watch', temple: 'the temple', court: 'the court', guild: 'the merchants' }[p.k] || FOLK[p.k]?.name);

// The power `npc` speaks for in this story, if any (its place in the list).
export function powerOfNpc(S, th, npc) {
  const r = npc && npc.rec;
  if (!r || r.visitor) return -1;
  const sid = r.sid ?? npc.settlement?.id;
  return th.vars.p.findIndex((p) => p.sid === sid && p.idx === r.idx);
}

// ------------------------------------------------------------ why they lean
// A reason for power `p` to lean to (or from) claimant `k`. `tag` tells one
// reason from another: the same again (a second visit) adds to it, less
// each time, up to `max`. `t`: the reason, as a clause ("they gave us their
// word on the tribute"). `own`: it's the speaker's own, and goes with them.
export function reason(p, k, tag, v, t, { own = false, max = 0.7, fact = null, set = false } = {}) {
  let q = p.why.find((o) => o.k === k && o.tag === tag);
  if (!q) {
    q = { k, tag, v: 0, t };
    if (own) q.own = 1;
    p.why.push(q);
  }
  q.v = set ? v : clamp(q.v + (q.v * v > 0 ? v * 0.55 : v), -max, max);
  q.v = Math.round(q.v * 100) / 100;
  q.t = t;
  if (fact) q.f = fact;
  if (p.why.length > MOST_REASONS) {
    const i = p.why.reduce((m, o, j) => (o.tag !== 'law' && Math.abs(o.v) < Math.abs(p.why[m].v) ? j : m), 0);
    p.why.splice(i, 1);
  }
  return q;
}

// Where a power stands: { k (the claimant it's for, or null), firm, by
// ({k: how much}), margin }.
export function stance(th, p) {
  const by = {};
  for (const c of running(th)) by[c.k] = 0;
  for (const q of p.why) if (by[q.k] !== undefined) by[q.k] += q.v;
  const ks = Object.keys(by).sort((a, b) => by[b] - by[a]);
  if (!ks.length) return { k: null, firm: false, by, margin: 0 };
  // (Its own speaker claiming it: no question who they're for.)
  // (Round 152: in it already: there's no asking which side.)
  if (p.in) return { k: p.in, firm: true, by, margin: 9 };
  const self = running(th).find((c) => p.idx === c.ref.idx && p.sid === c.ref.sid);
  if (self) return { k: self.k, firm: true, by, margin: 9 };
  const margin = ks.length > 1 ? by[ks[0]] - by[ks[1]] : by[ks[0]] + 1;
  // (Where a player speaks for a town, it's for whoever they've said.)
  if (typeof p.idx === 'string') return p.said && by[p.said] !== undefined ? { k: p.said, firm: true, by, margin: 9 } : { k: null, firm: false, by, margin: 0 };
  return { k: margin >= LEAN ? ks[0] : null, firm: margin >= FIRM, by, margin, near: ks[0] };
}

// How it stands altogether: { by: {k: weight}, none, total, lead, second }.
export function count(th) {
  const by = {};
  for (const c of running(th)) by[c.k] = 0;
  let none = 0;
  let total = 0;
  for (const p of th.vars.p) {
    if (p.gone) continue;
    const s = stance(th, p);
    total += p.w;
    if (s.k) by[s.k] += p.w;
    else none += p.w;
  }
  const ks = Object.keys(by).sort((a, b) => by[b] - by[a]);
  return { by, none, total, lead: ks[0] || null, second: ks[1] || null };
}

// (Round 154) Is there room on the stage for another great story? Not while
// two are at their height, nor within a week or so of the last one: enough
// that each has time to be heard of, and to be the one people talk about.
// (Thrones and wars come when they come.)
const APART = 11;
export function stageFree(S) {
  const big = S.threads.filter((t) => ['rising', 'conspiracy', 'schism', 'outlaw'].includes(t.m));
  return big.filter((t) => !t.done && t.node !== 'aftermath').length < 2 && !big.some((t) => S.now - t.born < APART * DAY);
}

// What it turns on: the powers whose word, given to the one behind, would
// put them level or ahead. The least set in their ways first.
export function hinges(th, max = 2) {
  const n = count(th);
  if (!n.second) return [];
  const gap = n.by[n.lead] - n.by[n.second];
  const out = [];
  th.vars.p.forEach((p, i) => {
    if (p.gone) return;
    const s = stance(th, p);
    if (s.margin >= 9) return;
    const swing = s.k === n.lead ? p.w * 2 : s.k === n.second ? 0 : p.w;
    if (s.k === n.second ? gap >= 0 && p.w * 2 > -gap && s.margin < FIRM : swing >= gap) out.push({ i, ease: s.margin / p.w });
  });
  return out.sort((a, b) => a.ease - b.ease).slice(0, max).map((q) => q.i);
}

// ------------------------------------------------------------ claimants
// How far each claimant would go: what they'll never do, by their nature.
export function wont(r) {
  const n = nature(r);
  const out = [];
  if (n.kindness > 0.48 || n.temper < 0.3) out.push('poison');
  if (n.kindness > 0.6) out.push('threaten', 'rumour');
  if (n.bravery < 0.45) out.push('seize', 'rise');
  if (n.kindness > 0.55 && n.diligence > 0.55) out.push('gift');
  return out;
}

// What drives them: from what they remember, what they dream of, and who
// they are. A clause: "They want it because...".
export function drive(S, L, r, day) {
  // (Round 153: a family that hasn't forgotten.)
  if (isSore(S, r)) return soreWhy(r);
  const mem = (r.mem || []).filter((m) => m.v < 0).sort((a, b) => b.s - a.s)[0];
  const n = nature(r);
  const from = {
    loss: mem && mem.n ? `they buried ${mem.n}, and the throne did nothing for them` : null, killed: mem && mem.n ? `${mem.n} was killed, and nobody answered for it` : null,
    famine: 'they saw their town go hungry while the storehouses here were full', riot: 'they saw the watch turned on its own people', war: 'they\'ve seen enough of other people\'s wars',
    raid: 'they saw the town burn and no help come', robbed: 'they were robbed, and the crown shrugged',
  };
  if (mem && from[mem.k] && mem.s >= 0.4) return from[mem.k];
  if (r.amb && r.amb.k === 'office') return 'they\'ve dreamed of office since they were young';
  if (n.kindness > 0.65) return 'they think they could do right by people';
  if (n.temper > 0.62) return 'they can\'t bear to bow to anyone else';
  if (n.diligence > 0.62) return 'they\'ve kept the place running for years, and had no thanks for it';
  if ((r.coins || 0) > 150) return 'they\'ve money enough, and want the rest';
  return 'they believe nobody else is fit for it';
}

export function addClaimant(S, th, L, r, by, claim) {
  const n = nature(r);
  const k = 'abcd'[th.vars.c.length];
  const c = {
    k, ref: { t: 'rec', sid: L.settlement.id, idx: r.idx }, name: full(r), by, claim, why: drive(S, L, r, S.day), will: Math.round(clamp(0.35 + n.bravery * 0.3 + n.diligence * 0.2 + (1 - n.kindness) * 0.2 + (by === 'heir' ? 0.1 : 0), 0.2, 1) * 100) / 100,
    wont: wont(r), way: null, fails: 0, next: S.day, out: null, did: [],
  };
  th.vars.c.push(c);
  th.cast[`c${k}`] = c.ref;
  th.names[`c${k}`] = c.name;
  return c;
}

// (Round 154) Someone playing, where a story needs one of its people: whoever
// weighs them up sees neither the best of them nor the worst.
export function standIn(S, pid) {
  const name = playerName(S.game, pid, S) || 'someone';
  const [first, ...last] = name.split(' ');
  return { idx: -1, pl: pid, name: { first, last: last.join(' ') }, personality: { bravery: 0.5, kindness: 0.5, temper: 0.5, diligence: 0.5, sociability: 0.5 }, job: 'noble', age: 'adult', alive: true, coins: 0, mem: [], op: {}, skills: {}, traits: [], hobbies: [] };
}
// Whoever of those playing rules `civ`, or governs the town of `sid`.
export const crownPid = (S, civ) => (civ && S.sim.crown && S.sim.crown.of(civ)?.holder?.pid) || null;
export const hallPid = (S, sid) => (S.sim.office && S.sim.office.holder(sid)?.pid) || null;

export function recOfClaimant(S, c) {
  if (c.ref.t === 'pl' && c.by === 'claimant') return standIn(S, c.ref.pid);
  const r = resolve(S, c.ref);
  return r && alive(r) && !r.migrated ? r : null;
}

// Out of it: why ('withdrew', 'dead', 'shamed', 'beaten', 'wed').
export function drop(S, th, c, why, line = null) {
  if (c.out) return;
  c.out = why;
  if (line) S.note(th, line, { news: [th.vars.cap] });
  for (const t of S.tasksOf(th).filter((q) => q.data && q.data.c === c.k)) S.closeTask(t, 'void');
}

// ------------------------------------------------------------ what players know
export function known(th, pid) {
  const K = (th.vars.known ||= {});
  return (K[pid] ||= { p: {}, c: {}, at: null });
}

// `pid` hears of it (the first time, how to follow it).
export function hearOf(S, th, pid, line = null) {
  const k = known(th, pid);
  if (k.at !== null) return false;
  k.at = S.now;
  (th.seenBy ||= {})[pid] = 1;
  if (line) S.tell(pid, `${line} (Great events, in your quest log: O.)`, '#ffd890');
  return true;
}

// `pid` learns where power `i` stands.
export function learn(S, th, pid, i) {
  const p = th.vars.p[i];
  if (p) known(th, pid).p[i] = { k: stance(th, p).k, at: S.now };
}

// The one or two reasons that weigh most with a power for (or against)
// where it stands.
export function whyStands(th, p, k, n = 2) {
  // (The law's the same for everyone: what's their own is said first.)
  const say = (q) => (q.tag === 'law' ? q.v * 0.4 : q.v);
  return p.why.filter((q) => q.k === k && q.v >= 0.08 && q.t).sort((a, b) => say(b) - say(a)).slice(0, n).map((q) => q.t);
}
export function whyNot(th, p, k, n = 1) {
  return p.why.filter((q) => q.k === k && q.v <= -0.08 && q.t).sort((a, b) => a.v - b.v).slice(0, n).map((q) => q.t);
}

// ------------------------------------------------------------ the watch, each of them
// If it came to blows for claimant `k`, would this guard draw a blade for
// them? Each decides for themselves: by where the captain stands, by their
// own nature, and by whoever's had a word with them.
export function guardFor(S, th, r, k) {
  const g = (th.vars.guards ||= {})[r.idx];
  if (g !== undefined) return g === k;
  const c = claimant(th, k);
  const p = th.vars.p.find((q) => q.k === 'watch');
  const s = p ? stance(th, p) : { by: {} };
  const n = nature(r);
  const own = ((hash4(th.seed, r.idx, k.charCodeAt(0), 0x9a4d) % 1000) / 1000 - 0.5) * 0.9;
  const mate = c && c.by === 'captain' ? 0.15 : 0;
  // (Round 154: set against what pulls the watch the other way. It wasn't,
  // and nearly every guard went over, whatever the watch thought of it.)
  const other = Math.max(0, ...Object.keys(s.by).filter((q) => q !== k).map((q) => s.by[q]));
  return ((s.by[k] || 0) - other) * 0.8 + mate + (n.bravery - 0.5) * 0.4 - (n.kindness - 0.5) * 0.6 + own > 0.16;
}

export function watchOf(S, th) {
  const L = capOf(S, th);
  return L ? residents(L).filter((r) => r.job === 'guard' && r.age === 'adult') : [];
}

// ------------------------------------------------------------ told
// A clause or two put together: "x, and y".
export const both = (a) => (a.length < 2 ? a[0] || '' : `${a[0]}, and ${a[1]}`);
export const sentence = (t) => (t ? `${t[0].toUpperCase()}${t.slice(1)}${/[.!?]$/.test(t) ? '' : '.'}` : '');
export const herePid = (S) => pidOf(S.game.player);
export const refName = (S, r) => nameOf(S, r);
export const daysTo = (S, at) => Math.max(0, Math.ceil((at - S.now) / DAY));
