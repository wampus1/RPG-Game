// (Round 153) A quarrel over a faith: the fifth of the great stories (see
// ../arc.js and ../moves.js for what they share).
//
// Somebody devout has been thinking. The rule about the holy day isn't the
// god's, it's the priests'; the temple's silver would buy a great deal of
// bread; the god will hear anyone, and never asked for clergy; or it's all
// gone soft, and ought to be stricter. They say so by the well. Whoever
// keeps the temple says otherwise. For some days the two of them work on the
// farms, the workshops, the old folk and the towns nearby; then it's to be
// settled, at noon, before whoever judges such things there. And:
//   - nobody comes, or the preacher takes it back;
//   - the temple finds it can bend a little, and nobody has to leave;
//   - they agree to differ, and there are two lamps lit;
//   - the town goes over to it, or the whole realm does, and the throne too;
//   - they're told to stop, and won't, and the town breaks away over it (and
//     there's a holy war in that, if its old rulers are the kind);
//   - or they're driven out, and go singing, to begin a town of their own;
//   - or the preacher's hanged, which has never yet ended anything.
// A new faith is a real one: its rules, its clergy and its name are kept by
// the towns that take it up, and go along the roads (see ../../religion.js).
// Nobody playing is needed. Anyone playing can speak for either side, bring
// bread to the table, find out about a sign, carry the teaching to the next
// town (or to the temple's), or talk the two of them into the same room.
import { motif, R, playerName, pidOf } from '../core.js';
import { layoutOf, laidTowns, town, townName, townMid, persuade, repWith, homeOf, cap } from './lib.js';
import { alive, mayorOf, ledger, DAY } from '../../econ.js';
import { shortTitle } from '../../realms.js';
import { religionOf, TABOOS } from '../../culture.js';
import { P as nature, residents, bond, CLOSE } from '../../mind/common.js';
import { remember } from '../../mind/memory.js';
import { hash4, clamp } from '../../../util/rng.js';
import { retrain } from '../../../entities/npcgen.js';
import {
  addClaimant, capOf, civOfArc, claimant, count, drop, tiesDay, firstName, full, hearOf, hinges, known, learn, liveArcs, plain, powerName, powerOfNpc, reason, recOfClaimant, running, sentence, speaker, stance, stageFree } from '../arc.js';
import { WAYS, deed, turn } from '../moves.js';
import { grudge, isSore, songsIn } from '../legacy.js';
import { urge } from '../past.js';
import { callIn, castOut, expose, respond as arcRespond } from './succession.js';

const tid = (th) => `t${th.id}`;
const NOON = 12 * 60;
const REST = 45; // days before a town will quarrel over it again
const devout = (r) => (r.traits || []).includes('devout');
const free = (r) => r && alive(r) && !r.migrated && !r.visitor && !r.away && r.age !== 'child' && r.ruler === undefined && r.soldier === undefined && r.captive === undefined && r.raid === undefined && !r.jailed;

// What it's about.
const NAMES = {
  rule: ['the Plain Way', 'the Open Door', 'the Unbound'],
  alms: ['the Open Hand', 'the Long Table', 'the Empty Purse'],
  voice: ['the Small Lamp', 'the Listeners', 'the Quiet Voice'],
  strict: ['the Narrow Path', 'the Clean Hands', 'the Early Risers'],
};
const lower = (t) => t.replace(/^The /, 'the ');
function teaching(S, L, rng) {
  const f = religionOf(L.settlement);
  const sore = L.econ.resent;
  if (sore && sore.from !== f.key && S.day - sore.day < 45) return { k: 'old', name: sore.faith, key: sore.from, text: `the temple of ${sore.god}`, says: `that the gods here are the wrong ones, and that ${sore.god} is still waiting to be asked back`, want: `${sore.god} back in the temple` };
  const hungry = residents(L).filter((r) => (r.hungry || 0) >= 1).length > 3 || (L.econ.famineDays || 0) > 0;
  const ks = [...(f.taboos.length ? ['rule'] : []), 'voice', ...(f.taboos.length < 3 ? ['strict'] : []), ...(hungry ? ['alms', 'alms', 'alms'] : ['alms'])];
  const k = rng.pick(ks);
  const used = new Set(Object.values(S.sim.religion.creeds).map((c) => c.faith));
  const name = rng.pick(NAMES[k].filter((n) => !used.has(n)).concat(used.size > 8 ? NAMES[k] : [])) || NAMES[k][0];
  return {
    k, name, text: { rule: 'a rule of the temple\'s', alms: 'the temple\'s silver', voice: 'who may speak to the god', strict: 'how lax it\'s all got' }[k],
    says: {
      rule: `that ${f.god} never said we must ${f.taboos.length ? TABOOS[f.taboos[0]].rule : 'do as we\'re told'}, and that the priests made it up`, alms: `that the silver in the temple would buy a great deal of bread, and that ${f.god} doesn't eat off plates`,
      voice: `that ${f.god} will hear anyone, at any hour, and never asked for a ${f.clergy} to stand in the way`, strict: `that people have grown soft, and ${f.god} has noticed`,
    }[k],
    want: { rule: 'the rule struck out', alms: 'the silver sold, for bread', voice: 'the temple open to anyone who\'d speak in it', strict: 'the old rules kept again, and one more besides' }[k],
  };
}

// Who'd say it aloud.
function preacherOf(S, L, not) {
  const v = (r) => urge(r, S.day) * 0.7 + (devout(r) ? 0.8 : 0) + nature(r).sociability * 0.6 + nature(r).bravery * 0.7 + (isSore(S, r) ? 0.4 : 0) + ((hash4(S.game.seed | 0, L.settlement.id, r.idx, S.day >> 4) % 1000) / 1000) * 0.6;
  const busy = new Set(liveArcs(S).flatMap((t) => (t.vars.c || []).filter((c) => c.ref.sid === L.settlement.id).map((c) => c.ref.idx)));
  return residents(L).filter((r) => free(r) && !not.includes(r) && !busy.has(r.idx) && !['mayor', 'guard', 'noble', 'priest'].includes(r.job) && r.councillor === undefined && !residents(L).some((q) => q !== r && full(q) === full(r))).sort((a, b) => v(b) - v(a))[0] || null;
}

// Who settles such things there: the realm's ruler, or (in a free town) its
// mayor. Whoever it is by then: { rec, pid, name, zeal }.
export function judgeOf(S, th) {
  const L = capOf(S, th);
  const civ = L && L.settlement.civ;
  if (civ && !civ.merged) {
    const C = S.sim.crown && S.sim.crown.of(civ);
    if (C && C.holder) return { pid: C.holder.pid, name: playerName(S.game, C.holder.pid, S), zeal: 0, sid: S.sim.realms.realm(civ).capital };
    const r = S.sim.realms.ruler(civ);
    const amb = S.sim.realms.ambition(civ, S.day);
    if (r) return { rec: r, name: `${shortTitle(civ)} ${full(r)}`, zeal: (amb === 'zealot' ? 0.5 : 0) + ((civ.values || []).includes('pious') ? 0.15 : 0), sid: S.sim.realms.realm(civ).capital };
  }
  const h = L && S.sim.office && S.sim.office.holder(L.settlement.id);
  if (h) return { pid: h.pid, name: playerName(S.game, h.pid, S) || h.name, zeal: 0, sid: L.settlement.id };
  const m = L && mayorOf(L);
  return m ? { rec: m, name: full(m), zeal: devout(m) ? 0.2 : 0, sid: L.settlement.id } : null;
}

// Whether there's a quarrel in `L`: its beginnings (for Saga.begin), or null.
export function composeSchism(S, L, rng, o = {}) {
  const s = L && L.settlement;
  if (!s || !L.econ || s.haven || s.deserted || s.condition === 'abandoned' || residents(L).length < 14) return null;
  if (!L.buildings.some((b) => b.type === 'temple' && !b.underConstruction)) return null;
  const priest = residents(L).filter((r) => free(r) && r.job === 'priest').sort((a, b) => (b.skills?.lore || 0) - (a.skills?.lore || 0))[0];
  if (!priest) return null;
  const live = liveArcs(S);
  if (live.some((t) => t.vars.cap === s.id && t.vars.arc !== 'war' && t.vars.arc !== 'outlaw')) return null;
  if (!o.force) {
    if (live.filter((t) => t.vars.arc === 'schism').length >= 2 || live.some((t) => t.vars.arc === 'schism' && t.vars.civ !== null && t.vars.civ === s.civ?.id)) return null;
    if (S.threads.some((t) => t.m === 'schism' && t.done && (t.vars.cap === s.id || (t.vars.p || []).some((p) => p.k === 'town' && p.sid === s.id)) && (S.now - t.ended) / DAY < REST)) return null;
    if (S.sim.siege && S.sim.war.sieges && S.sim.war.sieges.some?.((q) => q.sid === s.id)) return null;
  }
  const lead = preacherOf(S, L, [priest]);
  if (!lead) return null;
  const f = religionOf(s);
  return {
    sid: s.id, cast: { town: R.town(s.id) },
    vars: {
      arc: 'schism', civ: s.civ ? s.civ.id : null, cap: s.id, seat: !!s.civ && S.sim.realms.realm(s.civ).capital === s.id, first: s.name, about: o.about || teaching(S, L, rng), god: f.god, faith: f.faith, clergy: f.clergy, was: f.key,
      lead: lead.idx, against: priest.idx, only: ['preach', 'table', 'sign', 'ban', 'debate', 'court', 'gift', 'threaten', 'rumour'], c: [], p: [], facts: [], promises: [], known: {},
    },
  };
}

// How ready a town is for it: hard times, a hanging, a faith forced on it.
function ripe(S, L) {
  const e = L.econ;
  const s = L.settlement;
  const lately = (ks, d) => (S.facts.last(ks, d, (f) => f.sid === s.id || (s.civ && (f.civs || []).includes(s.civ.id))) ? 1 : 0);
  return 0.12 + (e.famineDays ? 0.35 : 0) + (e.unrest || 0) * 0.15 + (e.resent ? 0.6 : 0) + lately(['hanged', 'crushed', 'blood'], 30) * 0.3 + lately(['war_over', 'battle', 'eruption'], 20) * 0.2 + (e.faithPull ? Math.max(0, ...Object.values(e.faithPull)) * 0.3 : 0);
}

// ------------------------------------------------------------ setting out
function setOut(th, S) {
  const v = th.vars;
  const L = capOf(S, th);
  const [a, b] = [L.npcs[v.lead], L.npcs[v.against]];
  const ca = addClaimant(S, th, L, a, 'preacher', `${/^[aeiou]/.test(a.job || '') ? 'an' : 'a'} ${a.job === 'retired' ? 'grey head' : a.job || 'neighbour'}, who says ${v.about.says}`);
  const cb = addClaimant(S, th, L, b, 'temple', `who keeps the temple of ${v.god}, and says that it's always been done this way`);
  if (!['grudge', 'grief', 'wrong'].includes(ca.mk)) ca.why = nature(a).kindness > 0.55 ? 'they can\'t see people go wanting and say nothing' : nature(a).temper > 0.55 ? 'they never could be told' : 'they lay awake with it for a month, and then it was easy';
  if (!['grudge', 'love'].includes(cb.mk)) cb.mk = nature(b).kindness > 0.55 ? 'kindness' : nature(b).diligence > 0.55 ? 'duty' : 'greed';
  if (!['grudge', 'love'].includes(cb.mk)) cb.why = nature(b).kindness > 0.55 ? 'they\'ve sat with half the town\'s dying, and know what the old words are for' : nature(b).diligence > 0.55 ? 'they swore to hand it on as they had it' : 'they\'re nobody at all without the temple';
  // (A preacher who believes it doesn't frighten people into it.)
  if (devout(a) || nature(a).kindness > 0.45) ca.wont.push('threaten', 'gift');
  if (nature(b).kindness > 0.6) cb.wont.push('ban');
  delete v.lead;
  delete v.against;
  for (const [k, w] of [['farm', 2], ['craft', 1], ['guild', 1], ['hearth', 2], ['watch', 1], ['court', 1]]) {
    const p = { k, sid: v.cap, w, why: [] };
    if (speaker(S, th, p)) v.p.push(p);
  }
  // The nearest towns that keep the same faith.
  const s = L.settlement;
  const near = laidTowns(S).filter((q) => q !== L && q.econ && religionOf(q.settlement).key === v.was && Math.hypot(q.settlement.cx - s.cx, q.settlement.cz - s.cz) < 12)
    .sort((x, y) => Math.hypot(x.settlement.cx - s.cx, x.settlement.cz - s.cz) - Math.hypot(y.settlement.cx - s.cx, y.settlement.cz - s.cz));
  for (const q of near.slice(0, 2)) {
    const p = { k: 'town', sid: q.settlement.id, w: 1, why: [] };
    if (speaker(S, th, p)) v.p.push(p);
  }
  for (const p of v.p) {
    const sp = speaker(S, th, p);
    if (!sp || !sp.rec) continue;
    const n = nature(sp.rec);
    const T = sp.L;
    const taste = (k) => ((hash4(th.seed, sp.rec.idx, k) % 1000) / 1000 - 0.5) * 0.5;
    const to = { rule: { craft: 0.12, farm: 0.08, hearth: -0.1, guild: 0.1 }, alms: { farm: 0.18, hearth: 0.1, guild: -0.12, court: -0.1 }, voice: { farm: 0.06, craft: 0.1, court: -0.12 }, strict: { hearth: 0.16, watch: 0.06, craft: -0.1, guild: -0.1 }, old: { hearth: 0.25, farm: 0.12, court: -0.1 } }[v.about.k][p.k] || 0;
    reason(p, 'a', 'cause', clamp(0.24 + to + (n.bravery - 0.5) * 0.35 + (T.econ.unrest || 0) * 0.08, 0.02, 0.6), {
      rule: 'I\'ve wondered about that rule since I was a child', alms: 'I\'ve seen that silver, and I\'ve seen the bread queue', voice: 'I never knew what to say to a priest', strict: 'it did use to mean something', old: 'we were never asked',
    }[v.about.k], { set: true });
    reason(p, 'b', 'law', clamp(0.18 + n.diligence * 0.15 + (devout(sp.rec) ? 0.2 : 0) + (sp.rec.age === 'elder' && v.about.k !== 'old' && v.about.k !== 'strict' ? 0.1 : 0), 0, 0.6), 'it was good enough for my mother', { set: true });
    if (songsIn(S, p.sid).some((q) => q.arc === 'schism')) reason(p, 'a', 'song', 0.08, 'there\'s a song about the last one who said it', { set: true });
    for (const c of v.c) {
      const t = taste(c.k.charCodeAt(0));
      if (Math.abs(t) > 0.1) reason(p, c.k, 'like', t, t > 0 ? `there's no harm in ${firstName(c)}, and a good deal of sense` : `${firstName(c)} likes the sound of their own voice`, { own: true, set: true });
    }
  }
  tiesDay(S, th);
}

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
  // Whoever filled the bucket, or was paid to look away.
  for (const id of [...v.facts]) {
    const f = S.facts.get(id);
    const w = f && f.secret && f.wit && layoutOf(S, f.wit.sid)?.npcs[f.wit.idx];
    if (w && alive(w) && rng.chance(0.05 + nature(w).kindness * 0.06 + nature(w).sociability * 0.06)) out(S, th, f, `${full(w)} saw it`);
  }
  for (const { p, pid } of S.players()) {
    const s = S.game.world.ow.settlementAt(p.x, p.z);
    if ((s && s.id === v.cap) || homeOf(S, pid) === v.cap) hearOf(S, th, pid, `There's a quarrel in the temple at ${townName(S, v.cap)}. ${claimant(th, 'a').name} says ${v.about.says}.`);
  }
}
// A secret out. (A made-up sign is its own kind of shame.)
function out(S, th, f, how, pid = null) {
  if (!f || !f.secret) return;
  if (f.k !== 'sign') return void expose(S, th, f, how, pid);
  S.facts.out(f);
  const c = claimant(th, f.data.c);
  for (const p of th.vars.p) {
    p.why = p.why.filter((q) => q.tag !== 'sign');
    reason(p, c.k, 'shame', -0.4, 'it was a bucket of dye, or as good as', { fact: f.id });
  }
  S.note(th, `It's out (${how}): ${f.text}`, { news: [th.vars.cap], by: pid });
}

// ------------------------------------------------------------ how it's judged
// Which way whoever judges it leans, and why: 'forbid', 'tolerate' or
// 'embrace' (a throne's no fool: it can count).
export function leaning(S, th) {
  const v = th.vars;
  const j = judgeOf(S, th);
  if (!j) return { k: 'tolerate', why: 'nobody\'s there to say no' };
  if (v.word) return { k: v.word, why: 'they\'ve said so' };
  if (j.pid) return { k: 'tolerate', why: 'they\'ve not said' };
  const n = count(th);
  const share = (n.by.a || 0) / Math.max(1, n.total);
  const q = nature(j.rec);
  const hard = 0.36 + q.temper * 0.5 - q.kindness * 0.55 + q.diligence * 0.1 + j.zeal + (devout(j.rec) ? 0.12 : 0) + (v.about.k === 'old' ? 0.15 : 0) - (v.soft || 0) - (share > 0.6 ? 0.12 : 0);
  if (hard > 0.24) return { k: 'forbid', why: j.zeal >= 0.5 ? 'they\'ll have one faith, and it\'s this one' : 'they don\'t like being told' };
  if (hard < 0 && share > 0.55) return { k: 'embrace', why: 'they went to listen, in a borrowed cloak' };
  return { k: 'tolerate', why: q.kindness > 0.55 ? 'they don\'t want anybody hurt' : 'they\'ve other things to think about' };
}

function askCrown(th, S) {
  const v = th.vars;
  const civ = civOfArc(S, th);
  const C = civ && !civ.merged && S.sim.crown && S.sim.crown.of(civ);
  const j = judgeOf(S, th);
  if (!j || !j.pid) return;
  // (Round 154: or whoever governs, where there's no realm over them.)
  const rules = !!(C && C.holder);
  const spec = {
    key: `schism:${th.id}`, kind: 'petition', prio: 8, by: v.cap, title: `The quarrel in the temple at ${townName(S, v.cap)}`,
    why: [`${claimant(th, 'a').name} says ${v.about.says}. ${claimant(th, 'b').name}, who keeps the temple, wants it stopped.`, `It's to be settled at noon on day ${Math.floor(v.gather / DAY)}, and both of them ask for your word.`],
    opts: [{ label: 'Let both be heard', fx: { saga: [th.id, 'tolerate'] } }, { label: 'Forbid the new teaching', fx: { saga: [th.id, 'forbid'] } }, { label: 'Take it up yourself', fx: { saga: [th.id, 'embrace'] } }],
    until: v.gather - 30,
  };
  if (rules) S.sim.crown.addItem(C, spec, S.day);
  else S.sim.office.addItem(S.sim.office.of(v.cap), spec, S.day, S.now);
  S.sim.office.tell(j.pid, `${townName(S, v.cap)} is quarrelling over its faith, and both sides ask for your word (N).`, '#ffd890');
}
function crownWord(th, S, act, civ, pid) {
  if (!['tolerate', 'forbid', 'embrace'].includes(act)) return null;
  th.vars.word = act;
  const words = { tolerate: 'let both be heard', forbid: 'forbade the new teaching', embrace: 'took up the new teaching' }[act];
  S.note(th, `Word has come from ${civ ? 'the throne' : 'the hall'}: ${pid ? playerName(S.game, pid, S) : 'the ruler'} ${words}.`, { news: [th.vars.cap], by: pid });
  return words;
}

// Not theirs to quarrel over any more?
function lost(th, S) {
  const s = town(S, th.vars.cap);
  if (!s.deserted && capOf(S, th) && religionOf(s).key === th.vars.was) return false;
  S.end(th, 'cut_short', `${s.name} has other gods now, and other things to quarrel about.`);
  return true;
}

function onesided(th, S, rng) {
  const [a, b] = [claimant(th, 'a'), claimant(th, 'b')];
  if (a.out) {
    ease(th, S, 0.7);
    S.end(th, a.out === 'withdrew' ? 'schism_recanted' : 'schism_faded', a.out === 'withdrew' ? `${a.name} stood up in the temple in ${townName(S, th.vars.cap)}, and said they'd been mistaken. They said it very quietly.` : `With ${a.name} gone, it was only talk, and then it wasn't even that.`, { news: [th.vars.cap] });
    return true;
  }
  if (b.out) {
    const L = capOf(S, th);
    const next = residents(L).find((r) => free(r) && r.job === 'priest' && r.idx !== b.ref.idx && r.idx !== a.ref.idx);
    if (next) {
      Object.assign(b, { ref: R.rec(th.vars.cap, next.idx), name: full(next), claim: `who has the keys of the temple, now that ${b.name} hasn't`, out: null, way: null, fails: 0 });
      th.cast.cb = b.ref;
      return false;
    }
    S.note(th, 'There\'s nobody left in the temple to say no.');
    goOver(th, S, rng);
    return true;
  }
  return false;
}
const ease = (th, S, k) => {
  const e = capOf(S, th)?.econ;
  if (e) e.unrest = (e.unrest || 0) * k;
};

// ------------------------------------------------------------ noon, before the temple
function decide(th, S, rng) {
  if (th.done || th.node !== 'standoff' || lost(th, S) || onesided(th, S, rng)) return;
  const v = th.vars;
  const L = capOf(S, th);
  const [a, b] = [claimant(th, 'a'), claimant(th, 'b')];
  const n = count(th);
  const share = (n.by.a || 0) / Math.max(1, n.total);
  const j = judgeOf(S, th);
  const J = j ? j.name : 'Nobody';
  const w = leaning(S, th).k;
  v.judged = w;
  if (share < 0.12) {
    ease(th, S, 0.8);
    return void S.end(th, 'schism_faded', `Eleven people came to hear ${a.name}, and four of them were cousins. ${b.name} was kind about it.`, { news: [v.cap] });
  }
  // The two of them, talked into the same room; or a priest who can bend.
  const rb = recOfClaimant(S, b);
  const bend = (rb ? nature(rb).kindness : 0.5) + ((v.bent || {}).b ? 0.35 : 0) + ((v.bent || {}).a ? 0.25 : 0) - (v.banned ? 0.25 : 0) - (v.about.k === 'old' ? 0.3 : 0);
  if (w !== 'forbid' && share < 0.66 && bend > 0.72) return mend(th, S);
  if (w === 'embrace' || (w === 'tolerate' && share >= 0.62)) {
    S.note(th, w === 'embrace' ? `${J} came to ${L.settlement.name} to judge it, listened to ${a.name} for an hour, and knelt.` : `${J} said it was for ${L.settlement.name} to settle, and ${L.settlement.name} settled it. There was hardly anybody on ${b.name}'s side of the square.`, { news: [v.cap] });
    return goOver(th, S, rng, w === 'embrace');
  }
  if (w === 'tolerate') return twoLamps(th, S, J);
  // Forbidden.
  const f = deed({ S, th, c: b }, 'forbidden', `${J} forbade the teaching of ${a.name} in ${L.settlement.name}.`, { w: 4 });
  S.note(th, f.text, { news: [v.cap] });
  L.econ.unrest = Math.min(3, (L.econ.unrest || 0) + 0.4);
  const ra = recOfClaimant(S, a);
  if (share >= 0.55 && L.settlement.civ && !v.seat) return breakAway(th, S, rng, f);
  if (share >= 0.6 && v.seat && ra && nature(ra).bravery > 0.5 && rng.chance(0.5)) {
    S.note(th, `Nobody went home. By evening they were on the palace steps, with lamps. ${J} looked out at them for a long time.`, { news: [v.cap] });
    return goOver(th, S, rng, true);
  }
  const hard = j && j.rec ? nature(j.rec).temper + 1 - nature(j.rec).kindness + j.zeal * 0.6 : v.word === 'forbid' ? 0.8 : 1;
  if (ra && hard > 0.92 && !(v.soft > 0.2) && rng.chance(0.7)) return martyr(th, S, ra, j, f);
  walkOut(th, S, rng, ra, f);
}

// It gives a little, and they give a little.
function mend(th, S) {
  const v = th.vars;
  const L = capOf(S, th);
  const [a, b] = [claimant(th, 'a'), claimant(th, 'b')];
  const ra = recOfClaimant(S, a);
  deed({ S, th, c: b }, 'mended', `${L.settlement.name}'s temple bent a little, and nobody had to leave it.`, { w: 5 });
  ease(th, S, 0.3);
  for (const r of residents(L)) r.mood = clamp((r.mood ?? 0.5) + 0.06, 0, 1);
  if (ra && L.hasWorkplaceFor && L.hasWorkplaceFor('priest') && ra.job !== 'priest' && ra.age !== 'elder') retrain(L, ra, 'priest', S.rng(th, 0x9e2));
  S.end(th, 'schism_mended', `${b.name} and ${a.name} went into the temple at noon and shut the door. They came out at dusk. ${cap({ rule: 'the rule\'s to be a matter for each of us', alms: 'half the silver\'s to go', voice: 'on every second holy day, anyone may speak', strict: 'whoever likes may keep the old rules, and nobody\'s to boast of it', old: 'there\'s to be a small altar in the corner, for those who want it' }[v.about.k])}. They were both hoarse, and neither would say who'd won.`, { news: [v.cap] });
}

// Two lamps lit.
function twoLamps(th, S, J) {
  const v = th.vars;
  const L = capOf(S, th);
  const c = creedOf(th, S);
  spread(th, S, c.key, 0.45);
  deed({ S, th, c: claimant(th, 'a') }, 'tolerated', `${J} let both faiths be, in ${L.settlement.name}.`, { w: 5 });
  ease(th, S, 0.6);
  S.end(th, 'schism_tolerated', `${J} said they could both be right, and went to lunch. There are two lamps lit in ${L.settlement.name} on the holy day now, at two ends of the same street, and people walk between them.`, { news: [v.cap] });
}

// The faith it is, once it's one.
function creedOf(th, S) {
  const v = th.vars;
  if (v.about.key) return S.sim.religion.creeds[v.about.key] || { key: v.about.key, faith: v.about.name };
  if (v.creed) return S.sim.religion.creeds[v.creed];
  const c = S.sim.religion.newCreed(religionOf(town(S, v.cap)), { k: v.about.k, name: v.about.name, sid: v.cap, by: claimant(th, 'a').name });
  v.creed = c.key;
  return c;
}
// The towns that liked the sound of it take a little of it home.
function spread(th, S, key, n) {
  for (const p of th.vars.p) {
    if (p.k !== 'town' || p.gone) continue;
    const L = layoutOf(S, p.sid);
    const s = stance(th, p);
    if (L && L.econ) S.sim.religion.pullKey(L, key, s.k === 'a' ? n : s.k === 'b' ? n * 0.15 : n * 0.5);
  }
  const L = capOf(S, th);
  if (L) S.sim.religion.pullKey(L, key, n * 0.8);
}

// The town goes over to it (`throne`: and whoever judged it, with all they
// rule, if this is where they rule from).
function goOver(th, S, rng, throne = false) {
  const v = th.vars;
  const L = capOf(S, th);
  const s = L.settlement;
  const [a, b] = [claimant(th, 'a'), claimant(th, 'b')];
  const c = creedOf(th, S);
  const Rl = S.sim.religion;
  L.econ.resent = null;
  ease(th, S, 0.5);
  const rb = recOfClaimant(S, b);
  const ra = recOfClaimant(S, a);
  if (rb && ra && nature(rb).kindness < 0.5) castOut(S, th, b, 'keeping the old faith');
  if (ra && ra.job !== 'priest' && L.hasWorkplaceFor && L.hasWorkplaceFor('priest') && ra.age !== 'elder') retrain(L, ra, 'priest', S.rng(th, 0x9e3));
  if (v.seat && !v.about.key && (throne || count(th).by.a > count(th).total * 0.8)) {
    const civ = s.civ;
    // (Some of its towns won't have it, and keep the old one.)
    const not = S.sim.realms.members(civ).filter((q) => q !== s && Rl.keyOf(q) === v.was).filter((q) => {
      const p = v.p.find((o) => o.k === 'town' && o.sid === q.id);
      return p ? stance(th, p).k === 'b' : hash4(th.seed, q.id) % 100 < 35;
    }).map((q) => q.id);
    Rl.convertRealm(civ, c, not);
    deed({ S, th, c: a }, 'throne_faith', `The ${plain(civ)} took up ${lower(c.faith)}, from its throne down.`, { w: 7 });
    for (const id of not) {
      const T = layoutOf(S, id);
      if (!T || !T.econ) continue;
      T.econ.unrest = Math.min(3, (T.econ.unrest || 0) + 0.5);
      ledger(T, S.day, `The throne keeps ${lower(c.faith)} now. ${T.settlement.name} doesn't, and has said so.`);
    }
    return void S.end(th, 'schism_throne', `There's a new lamp in the palace window in ${s.name}. The ${plain(civ)} keeps ${lower(c.faith)} now${not.length ? `, but for ${not.length === 1 ? townName(S, not[0]) : `${not.length} of its towns`}, where they've barred the temple door` : ', all of it'}. A year ago ${a.name} was talking to a well.`, { news: S.sim.realms.members(civ).map((q) => q.id) });
  }
  Rl.adopt(s, c.key);
  spread(th, S, c.key, 0.5);
  deed({ S, th, c: a }, 'new_faith', `${s.name} took up ${lower(c.faith)}, and left ${lower(v.faith)}.`, { w: 6 });
  S.end(th, 'schism_new', `They carried ${v.about.key ? 'the old altar back in' : 'the benches out into the square'}, because there wasn't room inside. ${s.name} keeps ${lower(c.faith)} now. ${b.name} handed ${a.name} the key${rb && nature(rb).kindness > 0.5 ? ', and showed them how the lock sticks' : ' without a word'}.`, { news: [v.cap] });
}

// Told to stop, and it won't: the town's its own, over a faith.
function breakAway(th, S, rng, f) {
  const v = th.vars;
  const L = capOf(S, th);
  const s = L.settlement;
  const old = s.civ;
  const a = claimant(th, 'a');
  const c = creedOf(th, S);
  // (It's their faith before it's their banner.)
  S.sim.religion.adopt(s, c.key);
  const got = S.sim.realms.secede(L, S.day, rng, null);
  if (!got) return void walkOut(th, S, rng, recOfClaimant(S, a), f);
  if (S.sim.religion.creeds[c.key]) got.civ.creed = c;
  if (got.civ.creed) S.sim.religion.adopt(s, c.key);
  L.econ.resent = null;
  const m = mayorOf(L);
  const r = m && free(m) && nature(m).bravery > 0.4 ? m : recOfClaimant(S, a);
  const g = deed({ S, th, c: a }, 'schism_split', `${s.name} broke with the ${plain(old)} sooner than give up ${lower(c.faith)}.`, { w: 7, because: [f.id] });
  g.civs = [old.id, got.civ.id];
  if (r) S.sim.realms.crown(got.civ, L, r, S.day, null, { arc: th.id, because: [g.id] });
  ease(th, S, 0.2);
  S.end(th, 'schism_split', `They were told to stop. They rang the bell instead, all night. In the morning ${s.name} had its own faith and its own flag, and ${r ? full(r) : 'somebody'} at the head of it, looking pale. The ${plain(old)} won't leave it there.`, { news: [v.cap, ...S.sim.realms.members(old).map((q) => q.id)] });
}

function martyr(th, S, r, j, f) {
  const v = th.vars;
  const L = capOf(S, th);
  const a = claimant(th, 'a');
  S.facts.add({ k: 'hanged', w: 6, sid: v.cap, civs: v.civ !== null ? [v.civ] : [], who: [a.ref], because: [f.id], text: `${a.name} was hanged in ${L.settlement.name} for what they preached.` });
  for (const q of residents(L)) {
    if (S.rng(th, q.idx + 0x31).chance(0.35) || (CLOSE[bond(q, r)] || 0) > 0.4) remember(q, { k: 'killed', n: a.name.split(' ')[0], v: -0.7, s: 0.75 }, S.day);
  }
  grudge(S, L, r, { sid: j.sid, idx: j.rec ? j.rec.idx : null, name: j.name }, 'hanged');
  S.sim.recordDeath(L, r, 'hanging', null, S.day);
  // (It goes on, where nobody's looking.)
  const c = creedOf(th, S);
  spread(th, S, c.key, 0.6);
  L.econ.unrest = Math.min(3, (L.econ.unrest || 0) + 0.7);
  S.end(th, 'schism_martyr', `They hanged ${a.name} for it in ${L.settlement.name}, on a fine morning. ${a.name} forgave everybody by name, and it took some time. There were lamps in a good many windows that night.`, { news: [v.cap] });
}

// Out by the gate, and whoever will go with them.
function walkOut(th, S, rng, ra, f) {
  const v = th.vars;
  const L = capOf(S, th);
  const a = claimant(th, 'a');
  if (!ra) return void S.end(th, 'schism_faded', 'There was nobody left to say it.');
  const c = creedOf(th, S);
  const kin = residents(L).filter((r) => r !== ra && (r.partner === ra.idx || (r.age === 'child' && (r.parents || []).includes(ra.idx))));
  const with_ = residents(L).filter((r) => r !== ra && !kin.includes(r) && free(r) && r.age === 'adult' && !['mayor', 'guard', 'priest'].includes(r.job) && r.councillor === undefined && (r.partner === null || r.partner === undefined) && !(r.children || []).some((i) => L.npcs[i] && alive(L.npcs[i]) && L.npcs[i].age === 'child') && !r.hired && !(r.trip && r.trip.phase !== 'home'))
    .sort((x, y) => (devout(y) ? 0.6 : 0) + nature(y).bravery - (devout(x) ? 0.6 : 0) - nature(x).bravery).slice(0, 5);
  const party = residents(L).length > 22 ? S.sim.founding.found(L, S.day, rng, { head: a.name, free: true }, [ra, ...kin, ...with_]) : null;
  if (party) {
    const s = town(S, party.sid);
    S.sim.religion.adopt(s, c.key);
    if (S.sim.religion.creeds[c.key]) S.sim.religion.creeds[c.key].sid = s.id;
    v.new = s.id;
    deed({ S, th, c: a }, 'exodus', `${a.name} and ${party.idxs.length - 1} others left ${L.settlement.name} for their faith, to begin a town called ${s.name}.`, { w: 6, because: [f.id] });
    ease(th, S, 0.6);
    return void S.end(th, 'schism_exile', `They're gone by the gate already, ${party.idxs.length} of them, with a handcart, singing. They mean to build a town where nobody can tell them to stop. They're calling it ${s.name}.`, { news: [v.cap] });
  }
  deed({ S, th, c: a }, 'driven', `${a.name} was put out of ${L.settlement.name} for what they preached.`, { w: 5, because: [f.id] });
  grudge(S, L, ra, { ...claimant(th, 'b').ref, name: claimant(th, 'b').name }, 'driven out');
  castOut(S, th, a, 'preaching');
  spread(th, S, c.key, 0.3);
  S.end(th, 'schism_driven', `${a.name} was put out of the gate of ${L.settlement.name} with a loaf and a blanket. They gave the loaf to the guard.`, { news: [v.cap] });
}

// ------------------------------------------------------------ the story itself
motif({
  id: 'schism',
  family: 'faith',
  max: 2,
  tone: 'neutral',
  key: (o) => `schism:${o.vars.cap}`,
  title: (th, S) => `The Quarrel in the Temple at ${townName(S, th.vars.cap)}`,
  crownWord,
  hallWord: (th, S, act, L, pid) => (judgeOf(S, th)?.pid === pid ? crownWord(th, S, act, null, pid) : null),
  scan(S, rng) {
    if (!stageFree(S)) return null;
    if (!rng.chance(0.3)) return null;
    for (const L of rng.shuffle(laidTowns(S).filter((q) => q.econ)).slice(0, 5)) {
      if (!rng.chance(ripe(S, L) * 0.5)) continue;
      const o = composeSchism(S, L, rng);
      if (o) return o;
    }
    return null;
  },
  nodes: {
    brewing: {
      fade: 14,
      enter(th, S) {
        const v = th.vars;
        setOut(th, S);
        const [a] = v.c;
        const f = S.facts.add({ k: 'schism', w: 5, sid: v.cap, civs: v.civ !== null ? [v.civ] : [], who: [a.ref], text: `${townName(S, v.cap)} began to quarrel over its faith.` });
        v.facts.push(f.id);
        S.note(th, `${a.name} stood up by the well in ${townName(S, v.cap)}, and said ${v.about.says}. People looked at their feet. Nobody left.`, { news: [v.cap] });
        S.emit('arc_crisis', { sid: v.cap, civ: v.civ });
      },
      day(th, S, rng) {
        if (lost(th, S) || onesided(th, S, rng)) return;
        tick(th, S, rng);
        if (th.done || onesided(th, S, rng)) return;
        const days = (S.now - th.nodeAt) / DAY;
        const n = count(th);
        if (days >= 3 && ((n.by.a || 0) + (n.by.b || 0) >= n.total * 0.7 || days >= 5)) S.go(th, 'standoff');
      },
    },
    // A day set, and both sides know it.
    standoff: {
      fade: 9,
      enter(th, S) {
        const v = th.vars;
        const [a, b] = v.c;
        const j = judgeOf(S, th);
        v.gather = (S.day + 3) * DAY + NOON;
        S.note(th, `${b.name} has asked ${j ? j.name : 'the council'} to settle it. On day ${S.day + 3}, at noon, before the temple in ${townName(S, v.cap)}, they'll both be heard.`, { news: [v.cap] });
        for (const pid of Object.keys(v.known)) S.tell(pid, `The quarrel in the temple at ${townName(S, v.cap)} is to be settled at noon on day ${S.day + 3}.`, '#ffd890');
        askCrown(th, S);
        const p = v.p.find((q) => q.k === 'town' && !q.gone);
        const sp = p && speaker(S, th, p);
        if (sp && sp.rec) {
          const note = S.writeNote(th, 'letter', `WHAT ${a.name.toUpperCase()} SAYS`, [`It is said ${v.about.says}.`, '', `We ask for ${v.about.want}. Read this out, if you would, to anyone who'll sit still.`, '', a.name]);
          S.post(th, {
            role: 'word', kind: 'deliver', title: `Carry ${a.name}'s words to ${townName(S, p.sid)}`, sid: v.cap, giver: a.ref, target: R.rec(p.sid, sp.rec.idx), item: note, n: 1, at: townMid(town(S, p.sid)), r: 40, days: 3, hand: 'auto', board: false, data: { p: v.p.indexOf(p) },
            pitch: `They keep the same faith in ${townName(S, p.sid)}. If they were to hear it in my own words, and not in ${firstName(b)}'s... It's one sheet. I've written small.`, reward: { coins: 6, from: a.ref, rep: 15, renown: v.cap, renownPts: 3, renownWhy: 'carrying a hard word', fame: 1 },
          });
        }
        if (v.about.k === 'alms') {
          S.post(th, {
            role: 'table', kind: 'fetch', title: `Bread for the long table in ${townName(S, v.cap)}`, sid: v.cap, giver: a.ref, item: 'bread', n: 6, days: 3, at: townMid(town(S, v.cap)), r: 60, hand: 'auto',
            pitch: 'I keep saying the temple ought to feed people. It would sound better if I was feeding some. Six loaves would do it.', reward: { coins: 5, from: a.ref, rep: 12, renown: v.cap, renownPts: 5, renownWhy: 'bringing bread', fame: 1 },
          });
        }
      },
      hour(th, S, rng) {
        if (S.now >= th.vars.gather) decide(th, S, rng);
      },
      day(th, S, rng) {
        const v = th.vars;
        if (lost(th, S) || onesided(th, S, rng)) return;
        if (S.now >= v.gather) return void decide(th, S, rng);
        tick(th, S, rng);
        if (Math.floor(v.gather / DAY) === S.day) callIn(th, S);
      },
    },
  },
  on: {
    npc_died(th, ev, S) {
      const c = running(th).find((q) => q.ref.sid === ev.who.sid && q.ref.idx === ev.who.idx);
      if (!c) return;
      const pid = ev.byPlayer ? pidOf(S.game.player) : null;
      const f = deed({ S, th, c }, 'claimant_dead', `${c.name} ${pid ? `was killed by ${playerName(S.game, pid, S)}` : 'died'}, with the quarrel unsettled.`, { w: 5, by: pid });
      if (pid) S.bloodOn(th, pid, ev.who, c.name);
      if (c.k === 'a' && ev.cause !== 'old age') for (const p of th.vars.p) if (p.k === 'town') S.sim.religion.pullKey(layoutOf(S, p.sid), creedOf(th, S).key, 0.3);
      drop(S, th, c, 'dead', f.text);
    },
  },
  // (Arcs meet: a throne gone empty has other things to judge, and an army
  // at the gate makes people pray harder, to whoever's nearest.)
  meets: [{
    m: 'conquest', when: (a, b) => b.node === 'war' && a.vars.civ !== null && [b.vars.civ, b.vars.foe].includes(a.vars.civ) && a.node === 'brewing',
    then(a, b, S) {
      const pious = a.vars.about.k === 'strict' || a.vars.about.k === 'old';
      for (const p of a.vars.p) reason(p, pious ? 'a' : 'b', 'war', 0.16, pious ? 'perhaps that\'s why there\'s a war' : 'this isn\'t the time, with a war on');
      S.note(a, `There's a war on now, and people are praying harder. ${pious ? claimant(a, 'a').name : claimant(a, 'b').name} says it's no accident.`, { news: [a.vars.cap] });
    },
  }],
  tasks: {
    word: {
      yes: 'I\'ll carry it.',
      no: 'Not me.',
      npcs: { adv: 0.4, guard: 0.05 },
      accepted: (th, t, who, S) => {
        if (who.t === 'pl') S.give(who.pid, t.item, 1);
      },
      npcTry(th, t, who, S, rng) {
        if (rng.chance(0.6)) S.complete(t, who);
      },
      done(th, t, by, S) {
        const p = th.vars.p[t.data.p];
        if (p) reason(p, 'a', 'word', 0.34, 'we read it ourselves, and it isn\'t what we\'d been told');
        S.note(th, `${townName(S, p ? p.sid : t.sid)} has ${claimant(th, 'a').name}'s words now, in their own hand${t.doneName ? `, brought by ${t.doneName}` : ''}. They read it aloud, twice.`, { by: by && by.t === 'pl' ? by.pid : null });
      },
      thanks: (th) => [`From ${claimant(th, 'a').name}? ...It's shorter than I expected. "${cap(th.vars.about.says.replace(/^that /, ''))}." Hm. I'd expected more shouting.`],
      how: (th, t, S) => `Take the letter to the one who speaks for ${townName(S, th.vars.p[t.data.p].sid)}, before noon on day ${Math.floor((th.vars.gather || 0) / DAY)}. (Or show it to ${claimant(th, 'b').name}, who'd like to see it.)`,
    },
    table: {
      yes: 'I\'ll find some.',
      npcs: { adv: 0.2 },
      npcTry(th, t, who, S, rng) {
        if (rng.chance(0.5)) S.complete(t, who);
      },
      done(th, t, by, S) {
        for (const p of th.vars.p) reason(p, 'a', 'table', p.k === 'farm' || p.k === 'hearth' ? 0.28 : 0.12, 'they fed people, and didn\'t ask who they prayed to');
        for (const r of residents(capOf(S, th)).filter((q) => (q.hungry || 0) >= 1).slice(0, 6)) r.hungry = Math.max(0, r.hungry - 1);
        S.note(th, `There was bread on ${claimant(th, 'a').name}'s table in ${townName(S, th.vars.cap)}${t.doneName ? `, brought by ${t.doneName}` : ''}, and nobody was asked who they prayed to.`, { news: [th.vars.cap] });
      },
      how: () => 'Bake, buy or find six loaves of bread, and bring them to the one who asked.',
      thanks: () => ['Put it here, by the lamp. Sit down. You eat too: that\'s rather the point.'],
    },
  },
  anchors: (th, S) => [townMid(town(S, th.vars.cap))].filter(Boolean),
  journal: () => [['(See GREAT EVENTS.)', '#d8c8a0']],
  townTalk,
  respond,
});

// ------------------------------------------------------------ talk
function townTalk(th, npc, pid, S) {
  const v = th.vars;
  const r = npc.rec;
  if (!r || r.visitor || r.age === 'child' || !['brewing', 'standoff'].includes(th.node)) return [];
  const sid = r.sid ?? npc.settlement?.id;
  const T = tid(th);
  const j = judgeOf(S, th);
  const out = [];
  const c = running(th).find((q) => q.ref.sid === sid && q.ref.idx === r.idx);
  if (c) return [{ id: 'sgm_side', arg: `${T}:${c.k}`, label: c.k === 'a' ? 'I hear you\'ve been talking about the temple.' : 'What do you make of this new teaching?' }];
  if (j && j.rec === r) out.push({ id: 'sgm_judge', arg: T, label: `About the quarrel in the temple${sid === v.cap ? '' : ` at ${townName(S, v.cap)}`}...` });
  const i = powerOfNpc(S, th, npc);
  if (i >= 0) out.push({ id: 'sgs_power', arg: `${T}:${i}`, label: 'Which of them do you believe?' });
  else if (sid === v.cap && !out.length) out.push({ id: 'sgm_ask', arg: T, label: 'What\'s this quarrel in the temple?' });
  if (sid === v.cap && v.facts.some((id) => saw(S, id, r.idx, pid))) out.push({ id: 'sgm_saw', arg: T, label: 'You look as if you\'ve something on your mind.' });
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
  if (th.done || !['brewing', 'standoff'].includes(th.node)) return { lines: ['That\'s settled now, one way or the other.'] };
  const L = capOf(S, th);
  const [a, b] = [claimant(th, 'a'), claimant(th, 'b')];
  hearOf(S, th, pid);
  const Kn = known(th, pid);
  const once = (k) => {
    if ((v.asked ||= {})[`${pid}:${k}`] === S.day) return false;
    v.asked[`${pid}:${k}`] = S.day;
    return true;
  };
  if (id === 'sgs_tell' && S.facts.get(+y)?.k === 'sign') {
    out(S, th, S.facts.get(+y), `${playerName(S.game, pid, S)} told everyone`, pid);
    S.touch(th, pid);
    return { lines: ['It was *made* to? ...I told my children about that. I told my mother.'] };
  }
  if (id.startsWith('sgs_')) return arcRespond(th, npc, pid, id, arg, S);
  switch (id) {
    case 'sgm_ask': {
      const lines = [`${a.name} says ${v.about.says}. ${b.name} says that's how it starts.`];
      if (v.sign && !S.facts.list.some((f) => f.k === 'sign' && f.data?.th === th.id && !f.secret)) lines.push('And there\'s been a sign. I don\'t say what of.');
      if (v.banned) lines.push(`${firstName(b)} shut the temple to anyone who'd been to listen. My neighbour's to be married on the holy day. Was to be.`);
      if (th.node === 'standoff') lines.push(`${judgeOf(S, th)?.name || 'Somebody'} settles it at noon on day ${Math.floor(v.gather / DAY)}.`);
      const n = nature(r);
      const own = n.bravery * 0.5 + (L.econ.unrest || 0) * 0.1 - (devout(r) ? 0.25 : 0) - (r.age === 'elder' ? 0.12 : 0) + ((hash4(th.seed, r.idx, 0x0d) % 100) / 100 - 0.5) * 0.5;
      lines.push(own > 0.35 ? 'I went to hear them. I only meant to stay a minute.' : own > 0.1 ? 'I don\'t know. I light the lamp, and I say the words. Then I go home for my breakfast.' : 'I was named in that temple. So was my father. That\'s all I\'ve got to say.');
      Kn.c.a ||= 1;
      Kn.c.b ||= 1;
      return { lines, choices: [a, b].filter((c) => !c.out).map((c) => ({ id: 'sgm_who', arg: `${T}:${c.k}`, label: `What's ${firstName(c)} like?` })), back: 'Thank you.' };
    }
    case 'sgm_who': {
      const c = claimant(th, x);
      if (!c) return null;
      Kn.c[c.k] = 2;
      return { lines: [`${c.name}: ${c.claim}.`, c.way ? `${firstName(c)} ${WAYS[c.way].text}, from what I hear.` : 'You\'d have to ask them.', `They say ${c.why}.`] };
    }
    case 'sgm_side': {
      const c = claimant(th, x);
      if (!c || c.out) return { lines: ['I\'ve said all I mean to.'] };
      Kn.c[c.k] = 2;
      const n = count(th);
      const ahead = (n.by[c.k] || 0) > (n.by[c.k === 'a' ? 'b' : 'a'] || 0);
      const lines = c.k === 'a'
        ? [`${sentence(v.about.says.replace(/^that /, ''))} That's all it is. I didn't think it was very much, till I said it.`, ahead ? 'They keep coming. I\'d hoped someone would come who knew more than I do.' : 'A few of them nod. Then they go home, and I sit by the well.']
        : [nature(r).kindness > 0.55 ? `I taught ${firstName(a)} their letters. That's what I keep thinking about.` : v.about.k === 'strict' ? 'One person says we don\'t pray hard enough. Then it\'s ten people, and then they\'re writing down who wasn\'t there.' : 'One person says a rule doesn\'t matter. Then it\'s ten people, and then it\'s which rules. Then there\'s no roof on the temple.', ahead ? 'People like to know where things are kept. It will pass.' : 'I said the words this morning to four people and a cat.'];
      const choices = [];
      if (!(v.pledged || {})[pid]) choices.push({ id: 'sgm_with', arg: `${T}:${c.k}`, label: c.k === 'a' ? 'I think you\'re right.' : 'I think it ought to stay as it is.' });
      if (!(v.bent || {})[c.k]) choices.push({ id: 'sgm_bend', arg: `${T}:${c.k}`, label: c.k === 'a' ? 'Would you sit down with them, if they gave a little?' : 'Could the temple not bend, a little?' });
      const t = c.k === 'b' && S.tasksOf(th, 'word').find((q) => q.status === 'open' && S.claimedBy(q, pid));
      if (t) choices.push({ id: 'sgm_show', arg: T, label: `${firstName(a)} asked me to carry this. You'd better read it.` });
      const f = v.facts.map((q) => S.facts.get(q)).find((q) => q && q.secret && S.facts.knows(q, pid) && q.data?.c === c.k);
      if (f) choices.push({ id: f.k === 'sign' ? 'sgm_sign' : 'sgs_hold', arg: `${T}:${c.k}:${f.id}`, label: f.k === 'sign' ? 'I know about the sign.' : 'I know what you did.' });
      return { lines, choices, back: 'I\'ll think about it.' };
    }
    case 'sgm_with': {
      const c = claimant(th, x);
      (v.pledged ||= {})[pid] = x;
      S.touch(th, pid, `${playerName(S.game, pid, S)} stands with ${c.name}.`);
      repWith(S, L, r, 12);
      const hs = hinges(th);
      for (const i of hs) learn(S, th, pid, i);
      return { lines: [c.k === 'a' ? 'Do you? Say that again. ...I want my mother to hear it.' : 'Thank you. It\'s been a long week.', hs.length ? `It turns on ${hs.map((i) => powerName(S, v.p[i])).join(' and ')}, I think. They might listen to someone who isn't me.` : 'I think most of them know their own minds by now.'] };
    }
    // The one way nobody has to leave: both of them, talked round.
    case 'sgm_bend': {
      const c = claimant(th, x);
      if (!once(`bend${x}`)) return { lines: ['You\'ve asked. I\'m praying about it.'] };
      S.touch(th, pid);
      if (!persuade(S, npc, S.rng(th, S.day + 0xbe + x.charCodeAt(0)), 0.3 + (nature(r).kindness - 0.5) * 0.6, c.will * 0.2 + (v.about.k === 'old' ? 0.15 : 0))) return { lines: [c.k === 'a' ? 'I\'ve bent all my life. That\'s how I know what it is.' : 'It\'s not mine to bend. That\'s what none of you understand.'] };
      (v.bent ||= {})[x] = pid;
      const both = v.bent.a && v.bent.b;
      if (both) S.note(th, `${a.name} and ${b.name} have each said, to the same person, that they'd sit down and talk.`, { by: pid });
      return { lines: [c.k === 'a' ? '...If they\'d say it out loud, even once, that it\'s a fair question. Yes. I\'d go back in. I miss it.' : '...There was a time it was done differently. It\'s in the old books. I\'ve never told anyone that. Yes. I\'d talk.', both ? 'They\'ve said so too? Then we\'ll need somewhere quiet, and a pot of something.' : 'You\'d have to ask the other one.'] };
    }
    case 'sgm_show': {
      const t = S.tasksOf(th, 'word').find((q) => q.status === 'open' && S.claimedBy(q, pid));
      if (!t) return { lines: ['Read what?'] };
      S.closeTask(t, 'failed');
      S.touch(th, pid);
      for (const p of v.p) if (p.k === 'town') reason(p, 'b', 'warned', 0.24, 'the temple wrote to us first');
      repWith(S, L, r, 15);
      const ra = recOfClaimant(S, a);
      if (ra) repWith(S, L, ra, -30);
      S.note(th, `The letter ${a.name} sent to the next town never came there. ${b.name} had it in their sleeve.`, { news: [v.cap], by: pid });
      return { lines: ['May I? ...', 'It\'s well put. I\'d hoped it wouldn\'t be. I\'ll write to them myself, tonight. Thank you. I don\'t feel as pleased as I thought I would.'] };
    }
    case 'sgm_sign': {
      const c = claimant(th, x);
      if (!once(`sign${x}`)) return { lines: ['Please.'] };
      S.touch(th, pid);
      c.will = Math.max(0, c.will - 0.35);
      return { lines: ['...I thought it might help them to see it. I didn\'t think they\'d all *believe* it.', 'What are you going to do?'], choices: [{ id: 'sgm_own', arg: `${T}:${x}:${y}`, label: 'Tell them yourself.' }], back: 'I haven\'t decided.' };
    }
    case 'sgm_own': {
      const f = S.facts.get(+y);
      const c = claimant(th, x);
      if (!f || !f.secret) return { lines: ['I have told them. It was worse than I thought, and then it was better.'] };
      S.touch(th, pid);
      if (nature(r).kindness + nature(r).bravery * 0.4 < 0.62) return { lines: ['And lose all of it? No, it\'s done now. You\'ll do what you like.'] };
      out(S, th, f, `${c.name} told them so`, pid);
      for (const p of v.p) reason(p, c.k, 'owned', 0.3, 'they told us so themselves, and it can\'t have been easy');
      return { lines: ['...Yes. Before the lamps. Will you stand somewhere I can see you?'] };
    }
    case 'sgm_judge': {
      const j = judgeOf(S, th);
      const q = leaning(S, th);
      Kn.j = { k: q.k, at: S.now };
      return {
        lines: [q.k === 'forbid' ? `${a.name}. Yes. I've been told. I'll have it stopped.` : q.k === 'embrace' ? 'I went to hear it. I wore a hood. Don\'t tell anyone.' : 'They could both be right. I\'d like one of them to be shorter.', th.node === 'standoff' ? `I settle it at noon on day ${Math.floor(v.gather / DAY)}.` : j.zeal >= 0.5 ? 'There\'s one faith in my lands. I\'d thought that was plain.' : 'It hasn\'t come to me yet. It\'s under the drains, in the pile.'],
        choices: [...(q.k !== 'tolerate' || (v.soft || 0) < 0.2 ? [{ id: 'sgm_mercy', arg: T, label: 'Whatever you decide, nobody ought to hang for it.' }] : []), ...(q.k !== 'forbid' ? [{ id: 'sgm_firm', arg: T, label: 'If you let it go on, it will spread.' }] : [])], back: 'As you say.',
      };
    }
    case 'sgm_mercy':
    case 'sgm_firm': {
      if (!once('judge')) return { lines: ['I heard you. I hear a great many people.'] };
      S.touch(th, pid);
      const soft = id === 'sgm_mercy';
      if (!persuade(S, npc, S.rng(th, S.day + 0x3d), 0.32 + (nature(r).kindness - 0.5) * (soft ? 0.5 : -0.5), 0.05)) return { lines: [soft ? 'Let them have that, and it\'ll be the bells next. No.' : 'Rain spreads. I don\'t forbid it.'] };
      v.soft = (v.soft || 0) + (soft ? 0.28 : -0.28);
      Kn.j = { k: leaning(S, th).k, at: S.now };
      return { lines: [soft ? '...No, you\'re right. I\'d have to look at it from my window.' : 'Spread to where? ...Hm. I\'d not thought of the garrison.'] };
    }
    case 'sgm_saw': {
      const f = v.facts.map((q) => S.facts.get(q)).find((q) => q && saw(S, q.id, r.idx, pid));
      if (!f) return { lines: ['Me? No.'] };
      if (!once(`w${r.idx}`)) return { lines: ['I said it was nothing.'] };
      if (!persuade(S, npc, S.rng(th, r.idx + S.day), 0.5, 0.1)) return { lines: ['It\'s between me and the god. And whoever else was up.'] };
      S.facts.tellPid(f, pid);
      S.touch(th, pid);
      return { lines: ['I couldn\'t sleep. I was at the window. ...', f.text] };
    }
    default:
      return null;
  }
}

