// (Round 150) Who comes after: the first of the great stories (see ../arc.js
// for what they have in common, ../moves.js for what those in them do).
//
// A ruler is failing (or is suddenly dead), and more than one person means
// to come after them: the lawful heir, and one or two of the captain of the
// watch, another child, a noble of the court, a rich merchant, the mayor of
// another town. For a week or so each goes about it their own way, while
// the towns, the watch, the temple, the court and the merchants make up
// their minds. The ruler dies; two or three days later everyone gathers at
// the capital, at noon, and it's settled. Or it isn't:
//   - the heir is crowned; or someone the realm liked better;
//   - two claimants marry, and make one claim of two;
//   - someone gives up, for a place at court;
//   - someone takes the hall by night with the watch behind them, or tries
//     to, and the watch won't;
//   - someone's shamed, their secrets out;
//   - nobody can agree, and the towns rule together, as a council;
//   - the one passed over raises the towns that stood by them, and there's
//     a war for it (a real one: see ../../war.js), and one realm or two at
//     the end of it.
// Whoever wins has promises to keep; those they break are remembered.
//
// Nobody playing is needed for any of it. Anyone playing can lean on it
// anywhere: say a word to a mayor, carry a letter (or show it to the wrong
// person), find out who's been paid, nurse the old ruler, ask a guard what
// they'd do. See townTalk below, and the GREAT EVENTS page of the quest log
// (ui/ages.js).
import { motif, R, sameRef, playerName, pidOf } from '../core.js';
import { layoutOf, town, townName, townMid, persuade, repWith, purse, renownIn, homeOf, inTown, cap, andList } from './lib.js';
import { alive, mayorOf, setOverride, DAY } from '../../econ.js';
import { formOf, shortTitle } from '../../realms.js';
import { P as nature, residents, bond, CLOSE } from '../../mind/common.js';
import { isOutworlder } from '../../../game/hero.js';
import { opinionOf } from '../../mind/memory.js';
import { hash4, clamp } from '../../../util/rng.js';
import { retrain } from '../../../entities/npcgen.js';
import { countItem, removeItem } from '../../../game/inventory.js';
import {
  addClaimant, both, capOf, civOfArc, claimant, count, daysTo, drop, tiesDay, firstName, full, guardFor, hearOf, hinges, known, learn, liveArcs, plain, powerName, powerOfNpc,
  reason, recOfClaimant, running, sentence, speaker, stance, watchOf, whyNot, whyStands,
} from '../arc.js';
import { WANTS, WAYS, deed, turn, wantOf } from '../moves.js';
import { asI, motive, tie, tiePl } from '../why.js';

const tid = (th) => `t${th.id}`;
const NOON = 12 * 60;
const DEAD_LONG = 8; // days without a ruler at which the court just chooses

// How each kind of realm settles it.
const FORMS = {
  monarch: { seat: 'the throne', gather: 'The court and the towns gather', law: 'the crown is theirs by law', heir: 'the crown' },
  council: { seat: 'the speaker\'s chair', gather: 'The council and the towns vote', law: 'the council trusts them', heir: 'the chair' },
  elder: { seat: 'the high seat', gather: 'The moot meets', law: 'it\'s their turn, by custom', heir: 'the high seat' },
};
export const formWords = (th) => FORMS[th.vars.form] || FORMS.monarch;

// ------------------------------------------------------------ is there a story in it?
// Those who might come after the ruler of `civ`: the lawful one first, then
// whoever else would dare. Null if nobody would dispute it.
function contenders(S, civ, L, old) {
  const next = S.sim.realms.successor(civ, L, old);
  if (!next) return null;
  const rf = old ? old.name.first : 'the last';
  const claims = { heir: `${rf}'s eldest child`, noble: 'the court\'s own choice', council: 'the council\'s choice', eldest: `the eldest in ${L.settlement.name}`, chosen: 'the people\'s choice' };
  const out = [{ L, r: next.rec, by: 'heir', claim: claims[next.why] }];
  const more = [];
  const add = (T, r, by, claim, plus = 0) => {
    if (!r || !alive(r) || r.migrated || r.visitor || r.away || r.age === 'child' || r.ruler !== undefined || r.soldier !== undefined || r.captive !== undefined || out.some((o) => o.r === r) || more.some((o) => o.r === r)) return;
    const n = nature(r);
    const v = n.bravery * 0.35 + (1 - n.kindness) * 0.2 + n.diligence * 0.2 + (r.amb && r.amb.k === 'office' ? 0.25 : 0) + ((r.mem || []).some((m) => m.v < -0.5 && m.s > 0.5) ? 0.1 : 0)
      + ((hash4(S.game.seed | 0, T.settlement.id, r.idx, 0x7c1) % 1000) / 1000) * 0.4 - (r.age === 'elder' ? 0.15 : 0) + plus;
    if (v > 0.55) more.push({ L: T, r, by, claim, v });
  };
  for (const i of (old && old.children) || []) add(L, L.npcs[i], 'blood', `${rf}'s child too, and not the eldest`, 0.15);
  const ppl = residents(L).filter((r) => r.age !== 'child');
  const top = (f, v) => ppl.filter(f).sort((a, b) => v(b) - v(a))[0];
  add(L, top((r) => r.job === 'guard' && r.age === 'adult', (r) => (r.skills?.combat || 0) + nature(r).bravery), 'captain', 'captain of the watch', 0.05);
  add(L, top((r) => r.job === 'noble' || r.councillor !== undefined, (r) => nature(r).sociability), 'noble', 'long at court');
  add(L, top((r) => (r.coins || 0) > 120, (r) => r.coins || 0), 'merchant', `the richest soul in ${L.settlement.name}`);
  if ((civ.values || []).includes('pious')) add(L, top((r) => r.job === 'priest', (r) => r.skills?.lore || 0), 'priest', 'keeper of the temple', 0.05);
  for (const T of S.sim.realms.memberLayouts(civ)) if (T !== L && !(S.sim.office && S.sim.office.governs(T))) add(T, mayorOf(T), 'mayor', `mayor of ${T.settlement.name}`, 0.05);
  // (Round 151: whoever saw to it that there's a throne to fill, if nobody
  // knows it was them.)
  const plot = S.threads.find((t) => t.m === 'conspiracy' && t.vars.civ === civ.id && t.vars.done && S.day - t.vars.done < 12 && t.vars.mem.length);
  if (plot) add(L, L.npcs[plot.vars.mem[0].idx], 'friend', 'a friend of the realm, by their own account', 0.35);
  more.sort((a, b) => b.v - a.v);
  // (Two of a kind make a dull story.)
  for (const m of more) if (out.length < 3 && !out.some((o) => o.by === m.by)) out.push(m);
  return out.length > 1 ? out : null;
}

// Would they fight for it? Those with a grudge or a dream of it, and the bold
// with a wrong or a grief behind them; the one who made the vacancy; and family that's
// been passed over and minds. (Not everyone who's buried somebody: that's
// everyone.)
function bitter(S, civ, q, heir, old) {
  if (q.by === 'friend') return true;
  const m = motive(S, q.L, q.r, { foe: q.L === heir.L ? heir.r : null, over: q.L === heir.L ? old : null });
  if (q.L === heir.L && (tie(q.r, heir.r)?.v || 0) > 0.5) return false;
  const bold = nature(q.r).bravery + nature(q.r).temper;
  if (q.by === 'blood') return bold > 1.05 || ['grudge', 'pride', 'greed', 'temper', 'ambition'].includes(m.k);
  return m.k === 'grudge' || (['wrong', 'grief', 'temper', 'ambition'].includes(m.k) && bold > 1.05) || (q.r.amb && q.r.amb.k === 'office');
}

// Whether there's a great story in who comes after the ruler of `civ`: its
// beginnings (for Saga.begin), or null.
export function compose(S, civ, o = {}) {
  const realms = S.sim.realms;
  // (Round 151: a rising in one of its towns, or a plot in its capital,
  // doesn't stop a throne being fought over: they feed it.)
  if (!civ || civ.merged || liveArcs(S).some((t) => t.vars.arc === 'succession' && t.vars.civ === civ.id)) return null;
  const Rm = realms.realm(civ);
  // (A player on the throne, or named to come after: see crown.js.)
  if (Rm.head || (S.sim.crown && S.sim.crown.heirs[civ.id])) return null;
  const L = layoutOf(S, Rm.capital);
  if (!L || realms.memberLayouts(civ).length < 2) return null;
  // The stage holds only so many: two, and a third for a realm someone
  // playing has to do with.
  const near = S.players().some(({ p, pid }) => {
    const s = S.game.world.ow.settlementAt(p.x, p.z);
    const h = town(S, homeOf(S, pid));
    return (s && s.civ === civ) || (h && h.civ === civ);
  });
  if (!o.force && liveArcs(S).filter((t) => t.vars.arc === 'succession' && (t.node === 'brewing' || t.node === 'vacant')).length >= (near ? 3 : 2)) return null;
  const old = realms.recOf(Rm.ruler);
  if (!old) return null;
  // (Once for each ruler: if it's come to nothing, the court chooses.)
  if (S.threads.some((t) => t.m === 'succession' && t.vars.civ === civ.id && t.vars.ruler.sid === L.settlement.id && t.vars.ruler.idx === old.idx)) return null;
  const list = contenders(S, civ, L, old);
  if (!list) return null;
  // (Round 155) It's only a story if somebody has a reason to make it one:
  // most of the time the next in line sits down, and people go home.
  if (!o.force && !near && !list.slice(1).some((q) => bitter(S, civ, q, list[0], old))) return null;
  return {
    sid: L.settlement.id, cast: { town: R.town(L.settlement.id) },
    vars: {
      arc: 'succession', civ: civ.id, cap: L.settlement.id, form: formOf(civ), ruler: R.rec(L.settlement.id, old.idx), rulerName: `${shortTitle(civ)} ${full(old)}`, first: old.name.first, dead: !!o.dead,
      c: [], p: [], facts: [], promises: [], known: {}, list: list.map((q) => ({ sid: q.L.settlement.id, idx: q.r.idx, by: q.by, claim: q.claim })),
    },
  };
}

// While a great story's deciding it, the court leaves the throne be (see
// Realms.court). `L`: the capital; its ruler's dead.
export function holdsThrone(S, civ) {
  const th = liveArcs(S).find((t) => t.vars.arc === 'succession' && t.vars.civ === civ.id && (t.node === 'brewing' || t.node === 'vacant'));
  if (th) {
    if ((S.now - th.nodeAt) / DAY < (th.node === 'brewing' ? 20 : DEAD_LONG)) return true;
    S.end(th, 'cut_short', 'Nobody came to the gathering in the end, and the court saw to it themselves.');
    return false;
  }
  if (!S.sim.realms.realm(civ).ruler) return false;
  const o = compose(S, civ, { dead: true });
  return !!(o && S.begin('succession', o));
}

// ------------------------------------------------------------ setting out
function setOut(th, S) {
  const v = th.vars;
  const civ = civOfArc(S, th);
  for (const q of v.list) {
    const L = layoutOf(S, q.sid);
    if (L && L.npcs[q.idx]) addClaimant(S, th, L, L.npcs[q.idx], q.by, q.claim);
  }
  delete v.list;
  const put = (k, sid, w) => {
    const p = { k, sid, w, why: [] };
    if (speaker(S, th, p)) v.p.push(p);
  };
  const towns = S.sim.realms.memberLayouts(civ).sort((a, b) => (b.settlement.id === v.cap) - (a.settlement.id === v.cap) || residents(b).length - residents(a).length).slice(0, 6);
  for (const L of towns) put('town', L.settlement.id, L.settlement.id === v.cap || L.settlement.type === 'city' ? 2 : 1);
  put('watch', v.cap, 2);
  put('temple', v.cap, 1);
  put('court', v.cap, 1);
  put('guild', v.cap, 1);
  for (const p of v.p) lean(th, p, S);
  tiesDay(S, th);
}

// Where a power stands before anyone's said a word: the law, who they are,
// what's been done for them, and what hasn't.
function lean(th, p, S) {
  const sp = speaker(S, th, p);
  if (!sp || !sp.rec) return;
  const n = nature(sp.rec);
  const W = formWords(th);
  for (const c of th.vars.c) {
    const r = recOfClaimant(S, c);
    if (!r) continue;
    if (c.by === 'heir') reason(p, c.k, 'law', 0.1 + n.diligence * 0.26 + (p.k === 'court' ? 0.1 : 0), W.law, { set: true });
    const taste = ((hash4(th.seed, p.sid, sp.rec.idx, c.k.charCodeAt(0)) % 1000) / 1000 - 0.5) * 0.7;
    if (Math.abs(taste) > 0.1) reason(p, c.k, 'like', taste, taste > 0 ? 'I\'ve always thought well of them' : 'I never could take to them', { own: true, set: true });
    if (p.k === 'town' && c.ref.sid === p.sid && p.sid !== th.vars.cap) reason(p, c.k, 'home', 0.55, 'they\'re one of our own', { set: true });
    if (p.k === 'watch' && c.by === 'captain') reason(p, c.k, 'home', 0.35, 'they\'re one of ours', { set: true });
    if (p.k === 'guild' && c.by === 'merchant') reason(p, c.k, 'home', 0.4, 'they know what a coin\'s worth', { set: true });
    if (p.k === 'temple' && (r.traits || []).includes('devout')) reason(p, c.k, 'home', 0.3, 'they\'re faithful', { set: true });
    if (p.k === 'court' && c.by === 'noble') reason(p, c.k, 'home', 0.3, 'they know how things are done here', { set: true });
    if (p.k !== 'town' || c.by !== 'heir') continue;
    if ((sp.L.econ.unrest || 0) > 0.4) reason(p, c.k, 'tired', -Math.min(0.4, sp.L.econ.unrest * 0.3), 'we\'ve paid that court enough already', { set: true });
    const hurt = S.facts.last(['famine', 'raid', 'raid_war', 'broken'], 40, (f) => f.sid === p.sid);
    if (hurt) reason(p, c.k, 'left', -0.25, { famine: 'nobody came when we went hungry', raid: 'nobody came when the outlaws did', raid_war: 'nobody came when the enemy did', broken: 'that court breaks its word' }[hurt.k], { fact: hurt.id, set: true });
  }
}

// (Round 154) What claim someone playing would have, if any: a town of the
// realm that's theirs, a match with the old ruler's house, or a name known
// all over the capital.
export function claimOf(S, th, pid) {
  const v = th.vars;
  if (v.arc !== 'succession' || !['brewing', 'vacant'].includes(th.node) || v.c.length >= 4 || v.c.some((c) => c.ref.pid === pid)) return null;
  const civ = civOfArc(S, th);
  if (!civ || S.sim.crown?.heldBy(pid) || S.asPid(pid, () => isOutworlder(S.game.hero))) return null;
  const L = capOf(S, th);
  const w = S.sim.deeds?.wed[pid];
  const old = L && L.npcs[v.ruler.idx];
  const T = S.sim.office?.heldBy(pid);
  if (w && w.sid === v.cap && old && CLOSE[bond(old, L.npcs[w.idx])] > 0.4) return `married to ${w.name}, of ${v.first}'s own house`;
  if (T && town(S, T.sid)?.civ === civ) return `who governs ${townName(S, T.sid)}`;
  if (renownIn(S, pid, v.cap) >= 35) return `known to everyone in ${townName(S, v.cap)}`;
  return null;
}
export function standFor(S, th, pid) {
  const v = th.vars;
  const claim = claimOf(S, th, pid);
  if (!claim) return null;
  const name = playerName(S.game, pid, S);
  const T = S.sim.office?.heldBy(pid);
  const sid = T && town(S, T.sid)?.civ === civOfArc(S, th) ? T.sid : v.cap;
  const c = { k: 'abcd'[v.c.length], ref: { t: 'pl', pid, sid, idx: -1 }, name, by: 'claimant', claim, why: 'they\'ve seen how it\'s been done, and think they could do better', will: 1, wont: ['poison', 'seize', 'rise'], way: null, fails: 0, next: Infinity, out: null, did: [] };
  v.c.push(c);
  th.cast[`c${c.k}`] = c.ref;
  th.names[`c${c.k}`] = name;
  for (const p of v.p) {
    if (p.idx === `pl:${pid}`) p.said = c.k;
    const sp = speaker(S, th, p);
    if (!sp || !sp.rec) continue;
    const op = S.asPid(pid, () => S.sim.opinion({ rec: sp.rec, settlement: sp.L.settlement, layout: sp.L })) / 100;
    if (tiePl(S, pid, sp.rec, p.sid)?.k === 'spouse') reason(p, c.k, 'tie', 0.6, 'I married them, and I\'d do it again', { own: true, set: true });
    if (Math.abs(op) > 0.05) reason(p, c.k, 'like', op * 0.7, op > 0 ? 'they\'ve always done right by me' : 'I know them too well', { own: true, set: true });
    const known0 = Math.min(0.35, renownIn(S, pid, p.sid) / 100);
    if (known0 > 0.05) reason(p, c.k, 'known', known0, 'everyone here knows what they\'ve done for us', { set: true });
  }
  const f = deed({ S, th, c }, 'claimed', `${name}, ${claim}, stood up and claimed ${formWords(th).seat} of the ${plain(civOfArc(S, th))}.`, { w: 4, by: pid });
  S.touch(th, pid);
  S.note(th, f.text, { news: v.p.filter((p) => p.k === 'town').map((p) => p.sid), by: pid });
  return c;
}

// ------------------------------------------------------------ day by day
function tick(th, S, rng) {
  const v = th.vars;
  // Speakers come and go, and so do towns.
  for (const p of v.p) {
    if (p.gone) continue;
    const s = town(S, p.sid);
    const was = p.idx;
    if (!s || s.civ !== civOfArc(S, th) || !speaker(S, th, p)) p.gone = 1;
    else if (p.idx !== was) lean(th, p, S);
  }
  tiesDay(S, th);
  for (const c of [...running(th)].sort(() => rng.next() - 0.5)) {
    if (th.done || c.out) continue;
    const r = recOfClaimant(S, c);
    if (!r) {
      drop(S, th, c, 'gone', `${c.name} is gone, and their claim with them.`);
      continue;
    }
    // (JSON has no Infinity: one playing makes their own moves.)
    if (c.ref.t === 'pl' || S.day < c.next) continue;
    c.next = S.day + 1 + (rng.chance(0.45) ? 1 : 0);
    turn({ S, th, c, r, rng, L: layoutOf(S, c.ref.sid) });
  }
  talks(th, S, rng);
  letters(th, S);
  // Word reaches whoever's playing in the realm.
  for (const { p, pid } of S.players()) {
    const s = S.game.world.ow.settlementAt(p.x, p.z);
    const h = town(S, homeOf(S, pid));
    const civ = civOfArc(S, th);
    if ((s && s.civ === civ) || (h && h.civ === civ)) hearOf(S, th, pid, v.dead ? `${v.rulerName} is dead, and nobody agrees who comes after.` : `Everyone's talking of ${v.rulerName}, who is failing, and of who comes after.`);
  }
}

// Those who saw something they weren't meant to: sooner or later, some talk.
function talks(th, S, rng) {
  for (const id of [...th.vars.facts]) {
    const f = S.facts.get(id);
    if (!f || !f.secret || !f.wit || !f.data || f.data.c === undefined) continue;
    const L = layoutOf(S, f.wit.sid);
    const w = L && L.npcs[f.wit.idx];
    if (!w || !alive(w)) {
      delete f.wit;
      continue;
    }
    const n = nature(w);
    if (rng.chance(0.02 + n.kindness * 0.05 + n.sociability * 0.06 + n.bravery * 0.04)) expose(S, th, f, `${full(w)} saw it`);
  }
}

// A letter to carry, from each of them, to a town that might yet be won.
function letters(th, S) {
  const v = th.vars;
  for (const c of running(th)) {
    if (c.ref.t === 'pl') continue;
    if (S.tasksOf(th, 'letter').some((t) => t.data.c === c.k && (t.status === 'open' || S.now - t.posted < 2 * DAY))) continue;
    const i = v.p.findIndex((p) => !p.gone && p.k === 'town' && p.sid !== c.ref.sid && typeof p.idx === 'number' && !stance(th, p).firm && !p.why.some((q) => q.k === c.k && q.tag === 'letter'));
    if (i < 0) continue;
    const p = v.p[i];
    const sp = speaker(S, th, p);
    if (!sp || !sp.rec) continue;
    const note = S.writeNote(th, 'letter', `TO ${sp.name.toUpperCase()}`, [`To ${sp.name}, of ${townName(S, p.sid)}:`, '', `${v.rulerName} ${v.dead ? 'is dead' : 'is failing'}, and before long we must choose. I ask you to stand with me.`,
      p.want || !c.wont.includes('gift') ? `I know what ${townName(S, p.sid)} needs, and I'll not forget who was with me first.` : 'I can offer you no gold for it, only my word that I\'ll do right by you.', '', c.name]);
    const t = S.post(th, {
      role: 'letter', kind: 'deliver', title: `Carry ${c.name}'s letter to ${townName(S, p.sid)}`, sid: c.ref.sid, giver: c.ref, target: R.rec(p.sid, sp.rec.idx), item: note, n: 1, at: townMid(town(S, p.sid)), r: 40, days: 5,
      pitch: `${townName(S, p.sid)} hasn't made up its mind, and I can't be everywhere. Put this in ${sp.name}'s own hand. It's sealed, and I'd thank you to leave it so.`,
      reward: { coins: 30, from: c.ref, rep: 10, fame: 1 }, data: { c: c.k, p: i }, hand: 'auto', board: false,
    });
    t.offerLabel = `You mean to come after ${v.first}?`;
  }
}

// ------------------------------------------------------------ secrets
// It's out: what it does to whoever did it.
export function expose(S, th, f, how, pid = null) {
  if (!f || !f.secret) return null;
  const c = claimant(th, f.data.c);
  S.facts.out(f);
  const g = deed({ S, th, c }, 'exposed', `It came out: ${f.text.replace(/\.$/, '')} (${how}).`, { because: [f.id], w: Math.max(3, f.w), by: pid });
  if (!c || th.done) return g;
  if (f.k === 'poison' && !c.out) {
    drop(S, th, c, 'shamed', `It's out that ${c.name} poisoned ${th.vars.rulerName}. The watch came for them at breakfast.`);
    castOut(S, th, c, 'treason');
    return g;
  }
  const bad = { bribe: [-0.35, 'they buy their friends'], threat: [-0.45, 'they frighten old people into line'], rumour: [-0.25, 'they tell lies about people'], abroad: [-0.5, 'they\'d sell us over the border'] }[f.k] || [-0.3, 'they\'re not to be trusted'];
  for (const p of th.vars.p) reason(p, c.k, 'shame', bad[0] * (0.6 + (speaker(S, th, p)?.rec ? nature(speaker(S, th, p).rec).kindness * 0.7 : 0.4)), bad[1], { max: 0.8, fact: f.id });
  // (Whoever was bought or bullied is ashamed of it.)
  for (const p of th.vars.p) for (const q of p.why) if (q.f === f.id && q.v > 0) q.v = 0;
  // (Once is enough for the same thing.)
  if (!th.hist.some((h) => h.text === `It's all over the realm: ${f.text}`)) S.note(th, `It's all over the realm: ${f.text}`, { news: [th.vars.cap, ...(f.sid !== th.vars.cap ? [f.sid] : [])], by: pid });
  return g;
}

// Driven out (to the court that backed them, if one did: which won't be
// forgiven).
export function castOut(S, th, c, why) {
  const r = recOfClaimant(S, c);
  const L = layoutOf(S, c.ref.sid);
  if (!r || r.pl || !L) return;
  const near = c.abroad !== undefined ? S.game.world.ow.civs[c.abroad] : null;
  const T = near && !near.merged ? layoutOf(S, S.sim.realms.realm(near).capital) : null;
  const civ = civOfArc(S, th);
  if (T && civ && near !== civ) {
    S.sim.sendPeople(L, [r], T, `fled from the ${plain(civ)}`);
    const f = deed({ S, th, c }, 'shelter', `The ${plain(near)} gave shelter to ${c.name}, who claims ${formWords(th).seat} of the ${plain(civ)}.`, { w: 6 });
    f.civs = [civ.id, near.id];
    S.sim.realms.shift(civ, near, -30, S.day);
    S.note(th, f.text, { news: [th.vars.cap] });
  } else if (S.sim.society) S.sim.society.exile(L, r, S.day, S.rng(th, 0xe71), why);
}

// ------------------------------------------------------------ the night before
// Someone who won't wait for the vote: the hall, by night, with as much of
// the watch as will follow.
function seize(S, th, c, rng) {
  const v = th.vars;
  const L = capOf(S, th);
  const r = recOfClaimant(S, c);
  const watch = watchOf(S, th).filter((g) => g !== r);
  // (It's one thing to say it, and another to do it, at night, with the
  // door in front of you.)
  const mine = watch.filter((g) => guardFor(S, th, g, c.k) && rng.chance(0.55 + nature(g).bravery * 0.45));
  const not = watch.filter((g) => !mine.includes(g));
  const f = deed({ S, th, c }, 'coup', `${c.name} went to the hall by night with ${mine.length} of the watch.`, { w: 6 });
  if (mine.length > not.length) {
    S.note(th, `${c.name} took the hall in the night, with ${mine.length} of the watch at their back. By morning there was nobody left to argue.`, { news: v.p.filter((p) => p.k === 'town').map((p) => p.sid) });
    v.how = 'seized';
    v.because = [f.id];
    settle(th, S, c, rng);
    return true;
  }
  // It hung on one of them.
  const spared = Object.keys(v.guards || {}).map(Number).find((i) => v.guards[i] === null && not.some((g) => g.idx === i));
  const no = spared !== undefined ? L.npcs[spared] : not.sort((a, b) => nature(b).bravery + nature(b).kindness - nature(a).bravery - nature(a).kindness)[0];
  const line = no ? `${c.name} went to take the hall by night. At the door ${full(no)} of the watch put down their spear and said no, and the rest did the same.` : `${c.name} went to take the hall by night, and found it shut.`;
  if (no) f.who = [R.rec(v.cap, no.idx)];
  if (no) no.mood = clamp((no.mood ?? 0.5) + 0.2, 0, 1);
  const by = no && v.spoke ? v.spoke[no.idx] : null;
  drop(S, th, c, 'beaten');
  S.note(th, line, { news: v.p.filter((p) => p.k === 'town').map((p) => p.sid) });
  if (by) {
    f.by = by;
    S.stat?.(by, 'fame', 0);
    S.person(by).fame += 4;
    S.person(by).deeds.push({ at: S.now, text: `Talked ${full(no)} of ${townName(S, v.cap)}'s watch out of drawing a blade on their own` });
    S.tell(by, `${full(no)} remembered what you said. The hall held.`, '#a0ffb0');
  }
  if (r) castOut(S, th, c, 'treason');
  return false;
}

// The seat lost to someone else, or the realm gone: there's nothing left to
// argue over.
function lost(th, S) {
  const civ = civOfArc(S, th);
  const s = town(S, th.vars.cap);
  if (civ && !civ.merged && s && s.civ === civ && !s.deserted && capOf(S, th)) return false;
  S.end(th, 'cut_short', `${s ? s.name : 'The capital'} isn't the seat of anything now, and there's nothing left to argue over.`);
  return true;
}

// ------------------------------------------------------------ settled
function decide(th, S, rng) {
  if (th.done || th.node !== 'vacant') return;
  const v = th.vars;
  const civ = civOfArc(S, th);
  const L = capOf(S, th);
  if (!civ || !L) return void S.end(th, 'cut_short');
  for (const c of running(th)) if (!recOfClaimant(S, c)) drop(S, th, c, 'gone');
  const left = running(th);
  if (!left.length) {
    const next = S.sim.realms.successor(civ, L, S.sim.realms.recOf(v.ruler));
    if (!next) return void S.end(th, 'cut_short', 'There was nobody left to choose.');
    const c = addClaimant(S, th, L, next.rec, 'chosen', 'someone nobody had a word against');
    v.how = 'chosen';
    S.note(th, `With nobody left who wanted it, they gave it to ${c.name}, who didn't.`);
    return void settle(th, S, c, rng);
  }
  if (left.length === 1) {
    v.how = v.wed ? 'wed' : v.c.some((c) => c.out === 'shamed') ? 'shamed' : v.c.some((c) => c.out === 'beaten') ? 'put_down' : left[0].by === 'heir' ? 'heir' : 'chosen';
    S.note(th, `${left[0].name} stood alone at the gathering in ${L.settlement.name}. It didn't take long.`);
    return void settle(th, S, left[0], rng);
  }
  // Those still undecided fall in, one way or the other, at the last.
  for (const p of v.p) {
    if (p.gone) continue;
    const s = stance(th, p);
    if (s.k) continue;
    const ks = left.map((c) => c.k).sort((a, b) => (s.by[b] || 0) - (s.by[a] || 0));
    if (typeof p.idx === 'string') continue;
    reason(p, rng.chance(0.7) ? ks[0] : ks[1], 'last', 0.2, 'somebody has to', { own: true });
  }
  const n = count(th);
  v.votes = { ...n.by };
  const [a, b] = [claimant(th, n.lead), claimant(th, n.second)];
  const gap = n.by[a.k] - n.by[b.k];
  // Nobody can agree, and nobody'll fight over it: no throne at all.
  if (v.form !== 'council' && gap <= 1 && n.by[a.k] <= n.total * 0.45 && a.will < 0.72 && b.will < 0.72 && v.p.filter((p) => p.k === 'town' && !p.gone).length >= 3 && rng.chance(0.5)) {
    v.how = 'council';
    S.sim.realms.realm(civ).form = 'republic';
    S.sim.realms.realm(civ);
    S.sim.crown?.rename(civ, S.day);
    S.note(th, `They argued till dark in ${L.settlement.name}, and nobody would give way, nor come to blows over it. In the end the towns agreed to rule together. ${a.name} has the chair, for now.`, { news: v.p.filter((p) => p.k === 'town').map((p) => p.sid) });
    return void settle(th, S, a, rng);
  }
  const votes = `${n.by[a.k]} to ${n.by[b.k]}`;
  v.how = a.by === 'heir' ? 'heir' : 'chosen';
  S.note(th, gap > n.total * 0.4 ? `The gathering in ${L.settlement.name} was hardly a contest: ${a.name}, ${votes}.` : `It was close at ${L.settlement.name}: ${a.name} over ${b.name}, ${votes}.`);
  settle(th, S, a, rng);
}

// (Round 154) It's one playing: theirs to rule, and to live with those who
// lost (see crown.js for all that comes after).
function reign(th, S, c, beaten) {
  const v = th.vars;
  const civ = civOfArc(S, th);
  const L = capOf(S, th);
  v.won = c.k;
  for (const t of S.tasksOf(th)) S.closeTask(t, 'void');
  // (Someone has to keep the books: the lawful heir, or the next in line.)
  const b = beaten.find((q) => q.ref.t === 'rec' && q.ref.sid === v.cap && recOfClaimant(S, q));
  const next = (b && recOfClaimant(S, b)) || S.sim.realms.successor(civ, L, S.sim.realms.recOf(v.ruler))?.rec;
  for (const q of beaten) if (q.ref.t === 'rec') q.out = 'bargain';
  S.end(th, 'player_chosen', `${c.name} has ${formWords(th).seat} of the ${plain(civ)}. ${beaten.length ? `${andList(beaten.map((q) => q.name))} bowed with everyone else. How low, people are still discussing.` : 'There was nobody left to say otherwise.'}`, { news: v.p.filter((p) => p.k === 'town').map((p) => p.sid), by: c.ref.pid });
  if (next) S.sim.realms.crown(civ, L, next, S.day, null, { arc: th.id });
  S.sim.crown.crownPlayer(civ, c.ref.pid, c.name, 'election', S.day);
}

// `c` it is. And then what the others do about it.
function settle(th, S, c, rng) {
  const v = th.vars;
  const civ = civOfArc(S, th);
  const TL = capOf(S, th);
  let r = recOfClaimant(S, c);
  if (!r) return void S.end(th, 'cut_short');
  const beaten = running(th).filter((q) => q !== c);
  const towns = v.p.filter((p) => p.k === 'town' && !p.gone);
  if (r.pl) return void reign(th, S, c, beaten);
  if (c.ref.sid !== v.cap) {
    const FL = layoutOf(S, c.ref.sid);
    [r] = S.sim.sendPeople(FL, [r], TL, 'to rule from the capital');
    if (r.job === 'mayor') retrain(TL, r, 'noble', rng);
    c.ref = R.rec(v.cap, r.idx);
    th.cast[`c${c.k}`] = c.ref;
  }
  v.won = c.k;
  for (const t of S.tasksOf(th)) S.closeTask(t, 'void');
  const facts = [v.deathFact, ...(v.because || [])].filter(Boolean);
  const how = { heir: 'the lawful heir', chosen: 'the choice of the realm', wed: 'two claims made one', seized: 'who took the hall by night', council: 'first among equals', shamed: 'their rival disgraced', put_down: 'their rival driven out', bargain: 'after a bargain' }[v.how] || 'at last';
  S.sim.realms.crown(civ, TL, r, S.day, (t) => `${t} rules the ${plain(civ)} now: ${how}.`, { arc: th.id, because: facts.length ? facts : undefined });
  // Those passed over.
  for (const q of beaten) {
    const o = recOfClaimant(S, q);
    if (!o) continue;
    if (o.pl) {
      q.out = 'bargain';
      S.tell(o.pl, `It's ${c.name} the ${plain(civ)} will have, and not you. They shook your hand, and called you by somebody else's name.`, '#ffd890');
      continue;
    }
    const own = towns.filter((p) => p.sid !== v.cap && stance(th, p).k === q.k);
    const heart = q.will * 0.7 + (v.votes ? 0.35 - ((v.votes[c.k] || 0) - (v.votes[q.k] || 0)) * 0.08 : 0.2) + (q.abroad !== undefined ? 0.2 : 0) + (v.how === 'seized' ? 0.25 : 0);
    if (own.length && !v.riser && !q.wont.includes('rise') && rng.chance(clamp(heart - 0.45, 0, 0.6))) {
      v.riser = q.k;
      v.risers = own.map((p) => p.sid);
      continue;
    }
    if (rng.chance(nature(r).kindness * 0.9 + 0.1)) {
      q.out = 'bargain';
      if (own.length || (v.votes && v.votes[q.k] >= 2)) {
        const R0 = S.sim.realms.realm(civ);
        if (v.form === 'council' && q.ref.sid === v.cap && o.job !== 'mayor') {
          o.councillor = civ.id;
          R0.council.push({ sid: v.cap, idx: o.idx });
        }
        S.note(th, `${c.name} offered ${q.name} their hand, and a place at court. ${firstName(q)} took both.`);
        // (Known for the bargain, if it was a near thing without it.)
        if ((v.how === 'chosen' || v.how === 'heir') && v.votes && v.votes[c.k] - v.votes[q.k] <= 2) v.soft = 'bargain';
      } else S.note(th, `${q.name} bowed with everyone else, and went home.`);
    } else {
      q.out = 'cast_out';
      S.note(th, `${c.name} had ${q.name} out of ${townName(S, q.ref.sid)} by nightfall.`, { news: [v.cap] });
      castOut(S, th, q, 'claiming the throne');
    }
  }
  S.go(th, 'aftermath');
}

// Promises come due: a kind, careful ruler keeps most of them.
function promises(th, S, rng) {
  const v = th.vars;
  const c = claimant(th, v.won);
  const r = c && recOfClaimant(S, c);
  const civ = civOfArc(S, th);
  const TL = capOf(S, th);
  if (!r || !civ || !TL) return;
  const n = nature(r);
  const Rm = S.sim.realms.realm(civ);
  const kept = [];
  const broke = [];
  for (const q of v.promises.filter((o) => o.c === v.won)) {
    const p = v.p[q.p];
    if (!p || p.gone) continue;
    const L = layoutOf(S, p.sid);
    if (!L || town(S, p.sid).civ !== civ) continue;
    const name = powerName(S, p);
    const cost = { grain: 80, guard: 90, works: 90, pay: 60, alms: 40 }[q.w] || 0;
    if (rng.chance(0.4 + n.kindness * 0.45 + n.diligence * 0.2) && TL.econ.treasury >= cost + 40) {
      TL.econ.treasury -= cost;
      if (q.w === 'tribute') L.econ.tributeEase = S.day + 30;
      else if (q.w === 'tolls') Rm.decrees.tariffOn = [];
      else if (q.w === 'pay') for (const g of watchOf(S, th)) g.coins = (g.coins || 0) + Math.max(4, Math.floor(60 / Math.max(1, watchOf(S, th).length)));
      else if (q.w === 'alms' || q.w === 'seat') { /* (Theirs to enjoy.) */ } else {
        L.econ.treasury += cost;
        Rm.aid.push({ day: S.day, sid: p.sid, kind: q.w === 'guard' ? 'watch' : 'coin', amount: cost });
        (L.econ.royalAid ||= []).push({ day: S.day, kind: q.w === 'guard' ? 'watch' : 'coin', amount: cost });
      }
      if (p.k === 'town') L.econ.unrest = Math.max(0, (L.econ.unrest || 0) - 0.4);
      kept.push(name);
    } else {
      broke.push(name);
      const f = S.facts.add({ k: 'broken', w: 4, sid: p.sid, civs: [civ.id], text: `${c.name} promised ${name} ${WANTS[q.w].ask}, and didn't keep their word.`, because: [q.f] });
      v.facts.push(f.id);
      if (p.k === 'town') {
        L.econ.unrest = (L.econ.unrest || 0) + 0.8;
        S.news(p.sid, f.text);
      }
    }
  }
  if (kept.length) S.note(th, `${c.name} kept their word to ${andList(kept)}.`);
  if (broke.length) S.note(th, `${andList(broke).replace(/^the/, 'The')} ${broke.length > 1 ? 'are' : 'is'} still waiting for what ${c.name} promised. They've asked twice in writing.`);
}

// The one passed over raises the towns that stood by them: a realm of their
// own, and a war for the other.
function rise(th, S) {
  const v = th.vars;
  const q = claimant(th, v.riser);
  const old = civOfArc(S, th);
  const realms = S.sim.realms;
  let r = q && recOfClaimant(S, q);
  const sids = (v.risers || []).filter((sid) => town(S, sid).civ === old && !town(S, sid).deserted && layoutOf(S, sid) && sid !== realms.realm(old).capital);
  if (!r || !sids.length) return false;
  const seat = sids.includes(q.ref.sid) ? q.ref.sid : sids.slice().sort((a, b) => residents(layoutOf(S, b)).length - residents(layoutOf(S, a)).length)[0];
  const s = town(S, seat);
  const kin = realms.freeCiv(s, old);
  realms.realm(kin).name = kin.name = `The ${s.name.replace(/^The /, '')} ${v.form === 'council' ? 'League' : v.form === 'elder' ? 'Clans' : 'Kingdom'}`;
  for (const sid of [seat, ...sids.filter((o) => o !== seat)]) {
    realms.join(town(S, sid), kin);
    realms.allegiance.push([sid, kin.id]);
    const e = layoutOf(S, sid).econ;
    e.unrest = 0;
    e.secedeVotes = 0;
  }
  if (q.ref.sid !== seat) {
    [r] = S.sim.sendPeople(layoutOf(S, q.ref.sid), [r], layoutOf(S, seat), 'to raise the towns');
    q.ref = R.rec(seat, r.idx);
    th.cast[`c${q.k}`] = q.ref;
  }
  if (r.job === 'mayor') retrain(layoutOf(S, seat), r, 'noble', S.rng(th, 0x415));
  const rel = realms.relation(old, kin);
  rel.score = -70;
  rel.standing = realms.standingOf(rel.score);
  const won = claimant(th, v.won);
  const f = deed({ S, th, c: q }, 'split', `${andList(sids.map((x) => townName(S, x)))} rose for ${q.name}, who should have ruled in ${won.name}'s place.`, { w: 8, because: [...v.facts.slice(-1), ...(S.facts.last('crowned', 5, (o) => (o.civs || []).includes(old.id)) ? [S.facts.last('crowned', 5, (o) => (o.civs || []).includes(old.id)).id] : [])] });
  f.civs = [old.id, kin.id];
  v.kin = kin.id;
  realms.crown(kin, layoutOf(S, seat), r, S.day, null, { arc: th.id, because: [f.id] });
  S.note(th, `${f.text} ${cap(plain(kin))}, they call it.`, { news: [v.cap, ...sids] });
  for (const { pid } of S.players()) if (sids.includes(homeOf(S, pid))) S.tell(pid, `${townName(S, homeOf(S, pid))}, your home, is one of those that rose for ${q.name}. It answers to the ${plain(kin)} now.`, '#ffb070');
  const war = S.sim.war;
  if (!war.atWar(old) && !war.atWar(kin)) {
    v.war = war.declare(old, kin, { k: 'crown', text: `who rules in ${townName(S, v.cap)}` }, S.day, S.rng(th, 0x3a7)).id;
  }
  return true;
}

// The war for it over: one realm, or two.
function reckon(th, S, victor) {
  const v = th.vars;
  const old = civOfArc(S, th);
  const kin = S.game.world.ow.civs[v.kin];
  const won = claimant(th, v.won);
  const q = claimant(th, v.riser);
  if (th.done || !kin || !old) return;
  const realms = S.sim.realms;
  const news = v.p.filter((p) => p.k === 'town').map((p) => p.sid);
  if (victor === null || victor === undefined || kin.merged || old.merged || !realms.members(old).length) {
    S.end(th, 'two_realms', `Neither could beat the other. There are two realms now where there was one: ${plain(old)}, and ${plain(kin)}.`, { news });
    return;
  }
  if (S.sim.crown?.ruled(old) || S.sim.crown?.ruled(kin)) return void S.end(th, 'two_realms', 'It\'s in other hands now.', { news });
  const loser = recOfClaimant(S, victor === kin.id ? won : q);
  S.sim.politics.merge(kin, old, S.day, victor === kin.id ? 'again, under the one who rose' : 'again, by the sword');
  const L = capOf(S, th);
  if (victor === kin.id && L) {
    let r = recOfClaimant(S, q);
    if (r) {
      if (q.ref.sid !== v.cap) {
        [r] = S.sim.sendPeople(layoutOf(S, q.ref.sid), [r], L, 'to the throne they fought for');
        q.ref = R.rec(v.cap, r.idx);
      }
      realms.crown(old, L, r, S.day, (t) => `${t} rides into ${townName(S, v.cap)}, and nobody shuts the gates.`, { arc: th.id });
    }
    if (loser) castOut(S, th, won, 'losing the war');
    S.end(th, 'overthrown', `${q.name} won the war, and the throne with it. ${won.name} didn't wait to be asked to leave.`, { news });
  } else {
    if (loser) castOut(S, th, q, 'treason');
    S.end(th, 'reunited', `The rising is beaten, and the realm is one again. ${q.name} is gone, and people have stopped saying the name.`, { news });
  }
}

// ------------------------------------------------------------ the story itself
motif({
  id: 'succession',
  family: 'realm',
  max: 6,
  tone: 'hard',
  key: (o) => `succession:${o.vars.civ}`,
  title: (th, S) => `Who Comes After ${th.vars.first}? (${plain(civOfArc(S, th))})`,
  seeds: [{ on: 'ruler_failing', make: (ev, S) => compose(S, S.game.world.ow.civs[ev.civ]) }],
  nodes: {
    // The ruler failing, and everyone being very kind about it.
    brewing: {
      fade: 30,
      enter(th, S) {
        const v = th.vars;
        setOut(th, S);
        const f = v.dead ? S.facts.last('ruler_dead', 10, (q) => (q.civs || []).includes(v.civ)) : S.facts.add({ k: 'failing', w: 4, sid: v.cap, civs: [v.civ], who: [v.ruler], text: `${v.rulerName} began to fail.` });
        if (f) v.facts.push(f.id);
        v.deathFact = v.dead && f ? f.id : null;
        const who = v.c.map((c) => `${c.name} (${c.claim})`);
        if (v.dead) return S.go(th, 'vacant');
        S.note(th, `${v.rulerName} is failing, and ${formWords(th).seat} of the ${plain(civOfArc(S, th))} will soon be empty. Those who want it: ${andList(who)}.`, { news: v.p.filter((p) => p.k === 'town').map((p) => p.sid) });
        // Someone to nurse them: a few days more, if anyone will.
        const temple = v.p.find((p) => p.k === 'temple') || v.p[0];
        const sp = speaker(S, th, temple);
        if (sp && sp.rec) {
          S.post(th, {
            role: 'cure', kind: 'fetch', title: `Herbs for ${v.rulerName}`, sid: v.cap, giver: R.rec(temple.sid, sp.rec.idx), item: 'herb', n: 5, days: 4, at: townMid(town(S, v.cap)), r: 60, hand: 'auto',
            pitch: `${v.rulerName} hasn't long. But with five good herbs I could brew something to hold it off a few days. A few days might be all it takes for them to settle this quietly.`,
            reward: { coins: 20, from: R.town(v.cap), rep: 8, renown: v.cap, renownPts: 3, renownWhy: 'nursing the ruler', fame: 1 },
          });
        }
        return null;
      },
      day(th, S, rng) {
        const v = th.vars;
        if (lost(th, S)) return null;
        const L = capOf(S, th);
        const old = L && L.npcs[v.ruler.idx];
        if (!old || !alive(old)) return void S.go(th, 'vacant');
        tick(th, S, rng);
        // They say who they'd have, if nobody's talked them round first.
        if (!v.named && (S.now - th.born) / DAY >= 3) {
          const heir = v.c.find((c) => c.by === 'heir' && !c.out);
          const fond = running(th).sort((a, b) => opinionOf(old, `n:${b.ref.idx}`) - opinionOf(old, `n:${a.ref.idx}`))[0];
          const c = heir && rng.chance(0.5) ? heir : fond;
          if (c) name0(th, S, c, null);
        }
        return null;
      },
    },
    // Nobody on the throne, and a day set.
    vacant: {
      fade: DEAD_LONG + 2,
      enter(th, S) {
        const v = th.vars;
        v.dead = true;
        const f = S.facts.last('ruler_dead', 10, (q) => (q.civs || []).includes(v.civ));
        if (f && !v.facts.includes(f.id)) v.facts.push(f.id);
        v.deathFact = f ? f.id : null;
        // (Given something: that's what they died of.)
        if (f && v.poisoned) {
          const g = v.facts.map((i) => S.facts.get(i)).find((q) => q && q.k === 'poison');
          if (g) f.because = [g.id];
        }
        const rng = S.rng(th, 0x6a7);
        v.gather = (S.day + (rng.chance(0.5) ? 3 : 2)) * DAY + NOON;
        for (const t of S.tasksOf(th, 'cure')) S.closeTask(t, 'void');
        S.emit('arc_crisis', { sid: v.cap, civ: v.civ });
        const line = `${v.rulerName} is dead. ${formWords(th).gather} in ${townName(S, v.cap)} at noon on day ${Math.floor(v.gather / DAY)} to settle who comes after: ${andList(running(th).map((c) => c.name)) || 'whoever they can find'}.`;
        S.note(th, line, { news: v.p.filter((p) => p.k === 'town').map((p) => p.sid) });
        for (const pid of Object.keys(v.known)) S.tell(pid, line, '#ffd890');
      },
      hour(th, S, rng) {
        if (S.now >= th.vars.gather && !lost(th, S)) decide(th, S, rng);
      },
      day(th, S, rng) {
        const v = th.vars;
        if (lost(th, S)) return null;
        if (S.now >= v.gather) return void decide(th, S, rng);
        tick(th, S, rng);
        const eve = Math.floor(v.gather / DAY) === S.day;
        if (!eve || th.done) return null;
        // The night before: whoever won't wait.
        const lead = count(th).lead;
        for (const c of running(th)) {
          if (c.k === lead || c.wont.includes('seize') || !(c.way === 'steel' || c.by === 'captain' || c.will > 0.75) || !rng.chance(c.will * 0.36)) continue;
          const all = watchOf(S, th);
          // (They ask themselves first whether it could be done.)
          const est = all.filter((g) => guardFor(S, th, g, c.k)).length + rng.int(0, 4);
          if (est < all.length - est) continue;
          if (seize(S, th, c, rng)) return null;
          break;
        }
        callIn(th, S);
        return null;
      },
    },
    // The new ruler's first days: promises, and whoever won't have it.
    aftermath: {
      fade: 12,
      day(th, S, rng) {
        const v = th.vars;
        if ((S.now - th.nodeAt) / DAY < 1) return null;
        if (lost(th, S)) return null;
        const c = claimant(th, v.won);
        if (!v.reckoned) {
          v.reckoned = true;
          promises(th, S, rng);
          if (v.riser && rise(th, S) && v.war !== undefined) return void S.go(th, 'war');
          if (v.kin !== undefined) return void S.end(th, 'two_realms', `${townName(S, v.cap)} has another war on its hands, and let them go. For now, there are two realms where there was one.`);
        }
        S.end(th, v.soft || v.how || 'chosen', `${c ? c.name : 'Someone'} rules in ${townName(S, v.cap)}, and people have gone back to talking about the weather.`);
        return null;
      },
    },
    // The one realm at war with itself.
    war: {
      fade: 400,
      day(th, S) {
        const v = th.vars;
        const w = S.sim.war.wars.find((q) => q.id === v.war);
        if (w) return null;
        const past = S.sim.war.past.find((q) => q.id === v.war);
        reckon(th, S, past && past.over ? past.over.victor : null);
        return null;
      },
    },
  },
  on: {
    ruler_dead(th, ev, S) {
      if (ev.civ !== th.vars.civ || th.node !== 'brewing' || !sameRef(ev.who, th.vars.ruler)) return;
      th.vars.dead = true;
      S.go(th, 'vacant');
    },
    npc_died(th, ev, S) {
      const c = running(th).find((q) => sameRef(q.ref, ev.who));
      if (!c || th.node === 'war' || th.node === 'aftermath') return;
      const pid = ev.byPlayer ? pidOf(S.game.player) : null;
      const f = deed({ S, th, c }, 'claimant_dead', `${c.name}, who would have ruled, ${pid ? `was killed by ${playerName(S.game, pid, S)}` : 'died'}.`, { w: 5, by: pid });
      if (pid) S.bloodOn(th, pid, ev.who, c.name);
      drop(S, th, c, 'dead', f.text);
    },
    crowned(th, ev, S) {
      if (ev.civ !== th.vars.civ || ev.arc === th.id || th.node === 'war' || th.node === 'aftermath') return;
      // (Late word of the old ruler's own crowning.)
      if (ev.sid === th.vars.ruler.sid && ev.idx === th.vars.ruler.idx) return;
      S.end(th, 'cut_short', `${ev.name} has ${formWords(th).seat}, and nobody asked the gathering.`);
    },
    crowned_player(th, ev, S) {
      if (ev.civ !== th.vars.civ) return;
      S.end(th, 'usurped', `${playerName(S.game, ev.pid, S)} has ${formWords(th).seat}. The others had been arguing over a chair someone else was already sitting in.`, { news: [th.vars.cap] });
    },
  },
  tasks: {
    cure: {
      yes: 'I\'ll find them.',
      npcs: { adv: 0.3, guard: 0.05 },
      npcPace: 0.4,
      npcTry(th, t, who, S, rng) {
        if (rng.chance(0.6)) S.complete(t, who);
      },
      done(th, t, by, S) {
        const L = capOf(S, th);
        const old = L && L.npcs[th.vars.ruler.idx];
        if (!old || !alive(old) || old.failing === undefined || th.vars.poisoned) return;
        old.failing += 3;
        S.note(th, `${by && by.t !== 'pl' ? `${t.doneName} brought herbs, and ` : ''}${th.vars.rulerName} ${by && by.t !== 'pl' ? 'is sitting up' : 'is sitting up, thanks to the herbs'}. A few days more, the healers say.`, { news: [th.vars.cap] });
      },
      how: () => 'Gather five herbs in the wilds (or buy them), and bring them to the one who asked.',
      thanks: () => ['Five, and good ones. Sit with me a moment, it won\'t take long to steep.'],
    },
    letter: {
      yes: 'Give it here.',
      no: 'Find someone else.',
      npcs: { adv: 0.35, guard: 0.3 },
      npcPace: 0.9,
      accepted: (th, t, who, S) => {
        if (who.t === 'pl') S.give(who.pid, t.item, 1);
      },
      npcTry(th, t, who, S, rng) {
        if (rng.chance(0.7)) S.complete(t, who);
        else if (rng.chance(0.2)) {
          S.closeTask(t, 'lapsed');
          S.note(th, `${claimant(th, t.data.c)?.name}'s letter never got to ${townName(S, th.vars.p[t.data.p].sid)}.`);
        }
      },
      done(th, t, by, S) {
        const p = th.vars.p[t.data.p];
        const c = claimant(th, t.data.c);
        if (!p || !c || p.gone) return;
        reason(p, c.k, 'letter', 0.3, 'they wrote to us, and wrote well');
        if (by && by.t === 'pl') learn(S, th, by.pid, t.data.p);
        S.note(th, `${c.name}'s letter reached ${townName(S, p.sid)}${t.doneName ? `, by ${t.doneName}'s hand` : ''}.`);
      },
      offer: (th, t, pid, S) => {
        hearOf(S, th, pid);
        return [];
      },
      thanks: (th, t) => [`From ${claimant(th, t.data.c)?.name || 'the capital'}? Hm. "...stand with me..." Well. That's more than the last one ever wrote us.`],
      how: (th, t, S) => `Put the letter in ${S.game.world.ow.settlements[t.target.sid].name}'s speaker's own hands: ${t.vname || th.vars.p[t.data.p].who}. (Or show it to a rival, if you'd rather.)`,
    },
  },
  anchors: (th, S) => [townMid(town(S, th.vars.cap))].filter(Boolean),
  journal: (th, pid, S) => [[`Who wants it: ${andList(th.vars.c.map((c) => c.name))}. (See GREAT EVENTS.)`, '#d8c8a0']].filter(() => !!S),
  townTalk,
  respond,
});

// Whom the old ruler would have: said once, and it carries.
function name0(th, S, c, pid) {
  const v = th.vars;
  v.named = c.k;
  const f = deed({ S, th, c }, 'named', `${v.rulerName} named ${c.name} to come after them.`, { w: 3, by: pid });
  for (const p of v.p) reason(p, c.k, 'named', 0.22, `${v.first} named them`, { fact: f.id });
  S.note(th, f.text, { news: v.p.filter((p) => p.k === 'town').map((p) => p.sid), by: pid });
}

// The day of the gathering: those who'll speak, and some who've only come to
// look, on the square at noon.
export function callIn(th, S) {
  const L = capOf(S, th);
  if (!L || !L.plaza) return;
  const rng = S.rng(th, 0xca11);
  const who = new Set();
  for (const c of running(th)) if (c.ref.sid === th.vars.cap) who.add(L.npcs[c.ref.idx]);
  for (const p of th.vars.p) if (p.sid === th.vars.cap && typeof p.idx === 'number') who.add(L.npcs[p.idx]);
  for (const r of rng.shuffle(residents(L).filter((q) => q.job !== 'guard')).slice(0, 14)) who.add(r);
  const m = { x: Math.round((L.plaza.x0 + L.plaza.x1) / 2), z: Math.round((L.plaza.z0 + L.plaza.z1) / 2) };
  let i = 0;
  for (const r of who) {
    if (!r || !alive(r) || r.away) continue;
    const a = (i++ / who.size) * Math.PI * 2;
    const d = 2 + (i % 2);
    setOverride(r, th.vars.gather - 50, th.vars.gather + 40, 'gathering', { place: 'square', target: { x: clamp(Math.round(m.x + Math.cos(a) * d), L.plaza.x0, L.plaza.x1), z: clamp(Math.round(m.z + Math.sin(a) * d), L.plaza.z0, L.plaza.z1) } });
    if (r.ent && !r.ent.dead) r.ent.activity = null;
  }
}

// ------------------------------------------------------------ what someone playing can do
// (All of these are for whoever's playing just now: the same moves the
// claimants make, in a player's hands.)

// A good word for `k` with power `i`. Whether it told.
export function speakFor(S, th, pid, i, k, npc) {
  const v = th.vars;
  const p = v.p[i];
  const c = claimant(th, k);
  (v.asked ||= {})[`${pid}:${i}`] = S.day;
  const s = stance(th, p);
  const rng = S.rng(th, (S.day * 31 + i * 7 + k.charCodeAt(0)) & 0xffff);
  const ok = persuade(S, npc, rng, 0.3 + Math.min(0.2, renownIn(S, pid, p.sid) / 100), s.k && s.k !== k ? (s.firm ? 0.35 : 0.12) : 0);
  const name = playerName(S.game, pid, S);
  reason(p, k, `pl:${pid}`, ok ? 0.32 : -0.08, ok ? `${name} spoke well of them` : `${name} pushed me about them`, { own: true, max: 0.55 });
  S.touch(th, pid, `${name} has taken a side: a word for ${c.name} with ${powerName(S, p)}.`);
  learn(S, th, pid, i);
  return ok;
}

// On the day, in the capital: your say before everyone. Once.
export function speakAll(S, th, pid, k) {
  const v = th.vars;
  const c = claimant(th, k);
  const s = inTown(S, pid);
  if (!canSpeak(S, th, pid) || !c || c.out || !s) return null;
  (v.orated ||= {})[pid] = k;
  let cha = 2;
  S.asPid(pid, () => {
    cha = S.game.hero?.stats?.cha ?? 2;
  });
  const push = 0.04 + cha * 0.025 + Math.min(0.2, renownIn(S, pid, v.cap) / 120) + Math.min(0.12, S.person(pid).fame / 200);
  const name = playerName(S.game, pid, S);
  for (const p of v.p) if (!p.gone) reason(p, k, `said:${pid}`, push, `${name} stood up for them before everyone`, { set: true });
  S.touch(th, pid);
  S.note(th, `${name} stood up before the gathering, and spoke for ${c.name}.`, { by: pid });
  return push;
}
export function canSpeak(S, th, pid) {
  const v = th.vars;
  const s = inTown(S, pid);
  return (th.node === 'vacant' || th.node === 'standoff') && !th.done && Math.floor(v.gather / DAY) === S.day && S.now < v.gather && !!s && s.id === v.cap && !(v.orated && v.orated[pid]);
}

// The town you govern, for one of them (or, with null, for nobody yet).
export function declareFor(S, th, pid, i, k) {
  const p = th.vars.p[i];
  if (!p || p.idx !== `pl:${pid}` || th.done || !['brewing', 'vacant', 'standoff'].includes(th.node)) return false;
  p.said = k;
  const c = claimant(th, k);
  S.touch(th, pid);
  if (c) S.note(th, `${townName(S, p.sid)} has declared for ${c.name}, by the word of ${playerName(S.game, pid, S)}.`, { news: [p.sid, th.vars.cap], by: pid });
  return true;
}

// ------------------------------------------------------------ talk
// What there is to say about it, to whom: anyone of the realm (what they've
// heard, who they'd have), those who speak for a power, those who claim it,
// the watch, the old ruler, and anyone who's seen something.
function townTalk(th, npc, pid, S) {
  const v = th.vars;
  const r = npc.rec;
  if (!r || r.visitor || r.age === 'child' || !['brewing', 'vacant'].includes(th.node)) return [];
  const sid = r.sid ?? npc.settlement?.id;
  const s = town(S, sid);
  if (!s || s.civ !== civOfArc(S, th)) return [];
  const T = tid(th);
  const out = [];
  const c = running(th).find((q) => q.ref.sid === sid && q.ref.idx === r.idx);
  if (c) {
    out.push({ id: 'sgs_claim', arg: `${T}:${c.k}`, label: `About ${formWords(th).seat}...` });
    for (const t of S.tasksOf(th, 'letter')) {
      if (t.status === 'open' && t.data.c !== c.k && countItem(S.game.player.inv, t.item) > 0) out.push({ id: 'sgs_betray', arg: `${T}:${c.k}:${t.id}`, label: `I was given a letter to carry. You should read it.` });
    }
    return out;
  }
  if (sid === v.ruler.sid && r.idx === v.ruler.idx) return v.named ? [] : [{ id: 'sgs_ruler', arg: T, label: 'Who should come after you?' }];
  const i = powerOfNpc(S, th, npc);
  if (i >= 0) out.push({ id: 'sgs_power', arg: `${T}:${i}`, label: v.dead ? `Who will you stand with, at the gathering?` : `Who would you have after ${v.first}?` });
  else out.push({ id: 'sgs_ask', arg: T, label: v.dead ? 'Who\'s to rule now?' : `Who'll come after ${v.first}?` });
  if (r.job === 'guard' && sid === v.cap && v.dead) out.push({ id: 'sgs_guard', arg: T, label: 'If it came to blows here, what would you do?' });
  if (v.facts.some((id) => seenBy(S, id, sid, r.idx, pid))) out.push({ id: 'sgs_saw', arg: T, label: 'You look as if you\'ve something on your mind.' });
  const claim = claimOf(S, th, pid);
  if (claim && i >= 0) out.push({ id: 'sgs_stand', arg: `${T}:${i}`, label: 'And if I were to stand for it?' });
  return out;
}
const seenBy = (S, id, sid, idx, pid) => {
  const f = S.facts.get(id);
  return f && f.secret && f.wit && f.wit.sid === sid && f.wit.idx === idx && !S.facts.knows(f, pid);
};

// Why they want it, in their own words: "they saw..." as "I saw...".
const secretsOf = (S, th, pid, k = null) => th.vars.facts.map((id) => S.facts.get(id)).filter((f) => f && f.secret && f.data && (k === null || f.data.c === k) && S.facts.knows(f, pid) && claimant(th, f.data.c) && !claimant(th, f.data.c).out);

export function respond(th, npc, pid, id, arg, S) {
  const v = th.vars;
  const T = tid(th);
  const [, a, b, d] = String(arg).split(':');
  const r = npc.rec;
  if (!r) return null;
  const L = layoutOf(S, r.sid ?? npc.settlement?.id);
  const W = formWords(th);
  hearOf(S, th, pid);
  if (th.done || !['brewing', 'vacant', 'standoff'].includes(th.node)) return { lines: ['That\'s all settled now.'] };
  const Kn = known(th, pid);
  const live = running(th);
  const pushK = [...live].sort((x, y) => (y.ref.pid === pid) - (x.ref.pid === pid)).slice(0, 4);
  switch (id) {
    // --- anyone in the street
    case 'sgs_ask': {
      const lines = [v.dead ? `${v.first}'s dead, and nobody's on ${W.seat}. They settle it in ${townName(S, v.cap)} at noon, ${daysTo(S, v.gather) <= 1 && Math.floor(v.gather / DAY) === S.day ? 'today' : `on day ${Math.floor(v.gather / DAY)}`}.` : `${v.first} hasn't long, they say. Days.`];
      lines.push(`It's between ${andList(live.map((c) => `${c.name} (${c.claim})`))}.`);
      for (const c of live) Kn.c[c.k] ||= 1;
      // What their own town makes of it.
      const i = v.p.findIndex((p) => p.k === 'town' && p.sid === L.settlement.id && !p.gone);
      if (i >= 0) {
        const s = stance(th, v.p[i]);
        learn(S, th, pid, i);
        lines.push(s.k ? `${v.p[i].who} speaks for us, and is ${s.firm ? 'all for' : 'leaning to'} ${claimant(th, s.k).name}.` : `${v.p[i].who} speaks for us, and hasn't made up their mind. You could try talking to them.`);
      }
      // And their own mind.
      const mine = live.map((c) => ({ c, v: ((hash4(th.seed, r.idx, c.k.charCodeAt(0), 0x0b) % 1000) / 1000) * 0.6 + (c.ref.sid === L.settlement.id ? opinionOf(r, `n:${c.ref.idx}`) + 0.1 : 0) + (c.by === 'heir' ? nature(r).diligence * 0.3 : (L.econ.unrest || 0) * 0.3) })).sort((x, y) => y.v - x.v)[0];
      if (mine) lines.push(`Me, I'd have ${firstName(mine.c)}. ${mine.c.by === 'heir' ? 'You know where you are with an heir.' : `They say ${mine.c.why}.`}`);
      return { lines, choices: live.map((c) => ({ id: 'sgs_who', arg: `${T}:${c.k}`, label: `What's ${firstName(c)} like?` })), back: 'Thanks.' };
    }
    case 'sgs_who': {
      const c = claimant(th, a);
      if (!c) return null;
      const lines = [`${c.name}? ${cap(c.claim)}.`];
      if (c.way) {
        lines.push(`${firstName(c)} ${WAYS[c.way].text}, from what I hear.`);
        Kn.c[c.k] = 2;
      } else lines.push('Keeping quiet, so far. That worries me more.');
      const bad = v.p.flatMap((p) => p.why).filter((q) => q.k === c.k && (q.tag === 'rumour' || q.tag === 'shame'))[0];
      if (bad) lines.push(`And ${bad.t}.`);
      return { lines, choices: live.filter((q) => q !== c).map((q) => ({ id: 'sgs_who', arg: `${T}:${q.k}`, label: `And ${firstName(q)}?` })), back: 'I see.' };
    }
    // (Round 154) Yourself.
    case 'sgs_stand': {
      const claim = claimOf(S, th, pid);
      if (!claim) return { lines: ['You? ...No. I don\'t think so.'] };
      if (b !== 'yes') return { lines: [`You? ${cap(claim)}. ...I've heard worse. There was one yesterday with a trumpet.`, 'You\'d have to say it out loud, mind. And then you\'d have to go round and ask people, like the rest of them.'], choices: [{ id: 'sgs_stand', arg: `${T}:${a}:yes`, label: `I claim ${W.seat}.` }], back: 'It was only a thought.' };
      const c = standFor(S, th, pid);
      if (!c) return { lines: ['It\'s too late for that.'] };
      const s = stance(th, v.p[+a]);
      return { lines: ['Well. You\'ve said it now.', s.k === c.k ? 'You can count on me.' : 'I don\'t say I\'m with you. But I\'ll listen.', '(Talk to those who speak for the towns, the watch, the temple and the merchants. The GREAT EVENTS page shows who.)'] };
    }
    // --- whoever speaks for a town, the watch, the temple...
    case 'sgs_power': {
      const i = +a;
      const p = v.p[i];
      if (!p) return null;
      const s = stance(th, p);
      learn(S, th, pid, i);
      p.want ||= wantOf(L, p.k);
      (Kn.w ||= {})[i] = 1;
      const lines = [];
      if (s.k) {
        const c = claimant(th, s.k);
        const why = whyStands(th, p, s.k);
        lines.push(`${s.firm ? 'I\'m for' : 'I lean to'} ${c.name}. ${sentence(both(why)) || 'Someone has to have it.'}`);
        const o = live.find((q) => q !== c && whyNot(th, p, q.k).length);
        if (o) lines.push(`As for ${o.name}: ${whyNot(th, p, o.k)[0]}.`);
        if (!s.firm) lines.push('I could be wrong, mind.');
      } else lines.push('I haven\'t made up my mind. They\'ve all been so very kind to me lately.');
      // (Round 153: in a quarrel over a faith, or an outlaw, it isn't that sort of thing.)
      if (!['schism', 'outlaw'].includes(v.arc) && !v.promises.some((q) => q.p === i)) lines.push(WANTS[p.want].say);
      const choices = [];
      if ((v.asked || {})[`${pid}:${i}`] !== S.day) for (const c of pushK) choices.push({ id: 'sgs_push', arg: `${T}:${i}:${c.k}`, label: c.ref.pid === pid ? 'Stand with me.' : `Stand with ${c.name}.` });
      if (purse(S, pid) >= 40) choices.push({ id: 'sgs_pay', arg: `${T}:${i}`, label: 'I could make it worth your while. (¤40)' });
      const known0 = secretsOf(S, th, pid)[0];
      if (known0) choices.push({ id: 'sgs_tell', arg: `${T}:${i}:${known0.id}`, label: `There's something you should know about ${firstName(claimant(th, known0.data.c))}.` });
      return { lines, choices, back: 'I\'ll leave you to think.' };
    }
    case 'sgs_push': {
      const i = +a;
      const c = claimant(th, b);
      if (!c || !v.p[i] || (v.asked || {})[`${pid}:${i}`] === S.day) return { lines: ['You\'ve said your piece for today.'] };
      const ok = speakFor(S, th, pid, i, b, npc);
      const s = stance(th, v.p[i]);
      if (!ok && s.k === b) return { lines: [`I'm with ${firstName(c)} already. I don't need telling.`] };
      if (!ok) return { lines: [`I hear you. I don't say I agree with you.`, ...(s.k && s.k !== b ? [`I'm still with ${claimant(th, s.k).name}.`] : [])] };
      return { lines: [s.k === b ? `Well. Put like that... ${firstName(c)} it is. ${s.firm ? 'You have my word on it.' : 'For now.'}` : `You may have something there. I'll think about ${firstName(c)}. I'm not there yet.`] };
    }
    case 'sgs_pay':
      return { lines: ['...Go on. For whom?'], choices: pushK.map((c) => ({ id: 'sgs_paid', arg: `${T}:${a}:${c.k}`, label: c.ref.pid === pid ? 'For me. (¤40)' : `For ${c.name}. (¤40)` })), back: 'Forget I said it.' };
    case 'sgs_paid': {
      const p = v.p[+a];
      const c = claimant(th, b);
      if (!p || !c || purse(S, pid) < 40) return { lines: ['With what?'] };
      const n = nature(r);
      S.touch(th, pid);
      if (n.kindness > 0.55 && n.diligence > 0.5) {
        repWith(S, L, r, -15);
        reason(p, b, `pl:${pid}`, -0.25, 'someone tried to buy me for them', { own: true });
        return { lines: ['Put that away. And tell whoever sent you that I\'ll remember it.'] };
      }
      S.asPid(pid, (q) => removeItem(q.inv, 'coin', 40));
      r.coins = (r.coins || 0) + 40;
      const wit = residents(L).filter((o) => o !== r && o.age !== 'child' && o.ruler === undefined);
      const f = deed({ S, th, c }, 'bribe', `${playerName(S.game, pid, S)} paid ${full(r)} ¤40 to stand with ${c.name}.`, { sid: p.sid, secret: true, by: pid, wit: wit.length ? R.rec(p.sid, S.rng(th, 0xb1b).pick(wit).idx) : null });
      S.facts.tellPid(f, pid);
      reason(p, b, `gift:${pid}`, 0.45, 'they\'ve generous friends', { own: true, fact: f.id });
      learn(S, th, pid, +a);
      return { lines: ['I\'ve always said so. A fine choice.', '(Somebody may have seen. If it gets out, it\'ll hurt the one you paid for.)'] };
    }
    case 'sgs_tell': {
      const f = S.facts.get(+b);
      const c = f && claimant(th, f.data.c);
      if (!f || !f.secret || !c) return { lines: ['I\'d heard. Everyone has.'] };
      S.touch(th, pid);
      const p = v.p[+a];
      if (f.k === 'poison' || p.k === 'watch') {
        expose(S, th, f, `${playerName(S.game, pid, S)} told ${powerName(S, p)}`, pid);
        S.person(pid).fame += f.k === 'poison' ? 5 : 2;
        S.person(pid).deeds.push({ at: S.now, text: `Brought ${c.name}'s secret into the open` });
        return { lines: [f.k === 'poison' ? 'Sit down and say that again from the start. ...Somebody get the watch.' : 'So that\'s how it is. People will hear about this.'] };
      }
      const pr = { max: 0.8, own: true, fact: f.id };
      reason(p, c.k, 'told', -0.55, { bribe: 'they buy their friends', threat: 'they frighten people into line', rumour: 'they tell lies about people', abroad: 'they\'ve sold us over the border' }[f.k] || 'they\'re not to be trusted', pr);
      learn(S, th, pid, +a);
      return { lines: [`${firstName(c)}? You're sure? ...No, I can see you are.`, 'I won\'t shout about it. But I won\'t forget it, either. If you want it shouted, tell the captain of the watch.'] };
    }
    // --- those who'd have it
    case 'sgs_claim': {
      const c = claimant(th, a);
      if (!c) return null;
      Kn.c[c.k] = 2;
      const lines = [v.pledged && v.pledged[pid] === c.k ? 'My friend. What news?' : `So you've heard. Yes, I mean to have ${W.seat}. ${sentence(asI(c.why))}`];
      const n = count(th);
      lines.push(n.lead === c.k ? 'It goes well, I think. I\'d still not turn away a friend.' : 'It could go better. I need people to speak for me.');
      const choices = [];
      if (!(v.pledged && v.pledged[pid])) choices.push({ id: 'sgs_pledge', arg: `${T}:${c.k}`, label: 'I\'m with you.' });
      const tip = Object.keys(Kn.w || {}).map(Number).find((i) => v.p[i] && !v.p[i].gone && !v.promises.some((q) => q.c === c.k && q.p === i) && typeof v.p[i].idx === 'number');
      if (tip !== undefined) choices.push({ id: 'sgs_tip', arg: `${T}:${c.k}:${tip}`, label: `${cap(powerName(S, v.p[tip]))} wants ${WANTS[v.p[tip].want].ask}. Promise it.` });
      const sec = secretsOf(S, th, pid, c.k)[0];
      if (sec) choices.push({ id: 'sgs_hold', arg: `${T}:${c.k}:${sec.id}`, label: 'I know what you did.' });
      if ((v.asked || {})[`${pid}:${c.k}`] !== S.day) choices.push({ id: 'sgs_down', arg: `${T}:${c.k}`, label: 'Give it up. It isn\'t worth it.' });
      return { lines, choices, back: 'Good luck to you.' };
    }
    case 'sgs_pledge': {
      const c = claimant(th, a);
      (v.pledged ||= {})[pid] = a;
      S.touch(th, pid, `${playerName(S.game, pid, S)} has sworn to stand with ${c.name}.`);
      repWith(S, L, r, 12);
      // (Someone with friends tries the harder; and says how things stand.)
      c.will = Math.min(1, c.will + 0.05);
      const hs = hinges(th);
      for (const i of hs) learn(S, th, pid, i);
      return { lines: ['Then I\'m not alone. Good.', hs.length ? `It turns on ${andList(hs.map((i) => powerName(S, v.p[i])))}, as I see it. Win them for me, and it's ours.` : 'It\'s nearly ours. Keep your ears open.'] };
    }
    case 'sgs_tip': {
      const c = claimant(th, a);
      const i = +b;
      c.tip = i;
      c.next = Math.min(c.next, S.day + 1);
      S.touch(th, pid);
      return { lines: [`${cap(WANTS[v.p[i].want].ask)}? Is that all? ${c.wont.includes('gift') ? 'I can give my word on that and mean it.' : 'I can promise anyone anything.'} I'll see to it.`] };
    }
    case 'sgs_down': {
      const c = claimant(th, a);
      (v.asked ||= {})[`${pid}:${a}`] = S.day;
      S.touch(th, pid);
      const n = count(th);
      const share = (n.by[a] || 0) / Math.max(1, n.total);
      if (persuade(S, npc, S.rng(th, S.day + 0xd0), 0.2, c.will * 0.45 + share * 0.5 - 0.1)) {
        c.will = Math.max(0, c.will - 0.35);
        if (c.will < 0.4) {
          drop(S, th, c, 'withdrew', `${c.name} has given up their claim, after a long talk with ${playerName(S.game, pid, S)}.`);
          deed({ S, th, c }, 'withdrew', `${playerName(S.game, pid, S)} talked ${c.name} out of it.`, { w: 4, by: pid });
          S.person(pid).fame += 3;
          return { lines: ['...Do you know, I haven\'t slept a night through since this began.', 'Very well. Let someone else have it. Thank you, I think.'] };
        }
        return { lines: ['My brother says the same. I threw a plate at him.', 'I\'ll think about it. Come and see me again.'] };
      }
      return { lines: [share > 0.35 ? 'Now? When I\'m winning?' : 'If I stop now, what was it all for?'] };
    }
    case 'sgs_hold':
      return {
        lines: ['...I don\'t know what you mean.', '...Who else knows?'],
        choices: [{ id: 'sgs_held', arg: `${T}:${a}:${b}:down`, label: 'Stand down, or everyone will.' }, { id: 'sgs_held', arg: `${T}:${a}:${b}:coin`, label: 'Nobody. For ¤60.' }],
        back: 'Never mind.',
      };
    case 'sgs_held': {
      const c = claimant(th, a);
      const f = S.facts.get(+b);
      if (!c || !f || !f.secret) return { lines: ['You\'re too late. Everyone knows.'] };
      S.touch(th, pid);
      if (d === 'coin') {
        const n = Math.min(60, Math.floor(r.coins || 0));
        r.coins -= n;
        S.give(pid, 'coin', n);
        S.person(pid).under += 2;
        repWith(S, L, r, -25);
        // (Paid for once, it can't be used again; but it can still get out.)
        delete f.known[pid];
        return { lines: [n ? `¤${n}. It's what I have. Now we've both something to be ashamed of.` : 'I\'ve nothing left. It all went on this.'] };
      }
      if (S.rng(th, 0x4e1d).chance(0.75 - nature(r).bravery * 0.35)) {
        drop(S, th, c, 'withdrew', `${c.name} has given up their claim, and won't say why.`);
        deed({ S, th, c }, 'withdrew', `${playerName(S.game, pid, S)} made ${c.name} stand down.`, { w: 4, by: pid, secret: true });
        repWith(S, L, r, -30);
        return { lines: ['You\'d do it, too. I can see it in your face.', 'I\'ll say I\'m ill. Get out.'] };
      }
      repWith(S, L, r, -30);
      return { lines: ['Tell them, then. I\'ll say you\'re lying, and we\'ll see who they believe.', '(Whoever speaks for a town will listen; the captain of the watch will act on it.)'] };
    }
    case 'sgs_betray': {
      const t = S.task(+b);
      const me = claimant(th, a);
      if (!t || t.status !== 'open' || countItem(S.game.player.inv, t.item) <= 0) return { lines: ['What letter?'] };
      const from = claimant(th, t.data.c);
      removeItem(S.game.player.inv, t.item, 1);
      S.closeTask(t, 'lapsed');
      S.touch(th, pid);
      const p = v.p[t.data.p];
      reason(p, me.k, 'letter', 0.25, 'they knew just what to say to us');
      me.next = S.day;
      S.give(pid, 'coin', Math.min(25, Math.floor(r.coins || 0)));
      r.coins = Math.max(0, (r.coins || 0) - 25);
      repWith(S, L, r, 15);
      const wit = residents(L).filter((o) => o !== r && o.age !== 'child');
      const f = deed({ S, th, c: me }, 'letter_shown', `${playerName(S.game, pid, S)} showed ${from.name}'s letter to ${me.name}.`, { w: 2, by: pid, secret: true, wit: wit.length ? R.rec(L.settlement.id, S.rng(th, 0xbe7).pick(wit).idx) : null });
      S.facts.tellPid(f, pid);
      Kn.c[from.k] = 2;
      return { lines: [`From ${from.name}. To ${powerName(S, p)}. Well, well.`, 'I\'ll see they get a better one. Here, for your trouble. And I\'d not go back that way for a while.'] };
    }
    // --- the watch
    case 'sgs_guard': {
      const k = live.map((c) => c.k).find((q) => guardFor(S, th, r, q));
      const c = k && claimant(th, k);
      if ((v.guards || {})[r.idx] === null) return { lines: ['I\'ve said. I won\'t lift a hand against my own. Whoever asks.'] };
      if (!c) return { lines: ['Stand at the door, and let nobody through. Whoever asks.', 'It\'s my town. I drink with these people.'] };
      return { lines: [`If ${c.name} gives the word... I'd follow. I think. I've asked to be on the back door that night.`], choices: [{ id: 'sgs_spear', arg: T, label: 'These are your own people. Put down your spear.' }], back: 'Let\'s hope it doesn\'t.' };
    }
    case 'sgs_spear': {
      const key = `${pid}:g${r.idx}`;
      if ((v.asked || {})[key] === S.day) return { lines: ['You\'ve said. Let me be.'] };
      (v.asked ||= {})[key] = S.day;
      S.touch(th, pid);
      if (persuade(S, npc, S.rng(th, r.idx + 0x59), 0.4 + (nature(r).kindness - 0.5) * 0.5, 0)) {
        (v.guards ||= {})[r.idx] = null;
        (v.spoke ||= {})[r.idx] = pid;
        return { lines: ['...No. You\'re right. My sister lives across the square.', 'If it comes to it, I\'ll not lift a hand. And I\'ll tell the others why.'] };
      }
      return { lines: ['Easy to say, when it isn\'t your captain asking.'] };
    }
    // --- the old ruler
    case 'sgs_ruler':
      if (v.named) return { lines: [`I've said. ${claimant(th, v.named)?.name}. Now let me sleep.`] };
      return { lines: ['Everyone wants to know. Nobody wants to know how I slept.', 'I\'ll have to name someone. You\'ve seen more of the realm than I have, lately. Who would you have?'], choices: live.map((c) => ({ id: 'sgs_name', arg: `${T}:${c.k}`, label: `${c.name}.` })), back: 'It isn\'t for me to say.' };
    case 'sgs_name': {
      const c = claimant(th, a);
      if (!c || v.named) return { lines: ['It\'s done.'] };
      if ((v.asked || {})[`${pid}:r`] === S.day) return { lines: ['I heard you. Let me think on it.'] };
      (v.asked ||= {})[`${pid}:r`] = S.day;
      S.touch(th, pid);
      if (persuade(S, npc, S.rng(th, S.day + 0x4a), 0.35, c.by === 'heir' ? -0.25 : 0.05)) {
        name0(th, S, c, pid);
        return { lines: [`${firstName(c)}. Yes. That's who I'd have said, if anybody had asked me.`, 'Tell them to bring me something to write with.'] };
      }
      return { lines: [`${firstName(c)}? Hm. I'd not have thought it of you.`, 'I\'ll think on it.'] };
    }
    // --- someone who saw
    case 'sgs_saw': {
      const f = v.facts.map((q) => S.facts.get(q)).find((q) => q && seenBy(S, q.id, L.settlement.id, r.idx, pid));
      if (!f) return { lines: ['Me? No. Nothing.'] };
      if ((v.asked || {})[`${pid}:w${r.idx}`] === S.day) return { lines: ['I said I saw nothing.'] };
      (v.asked ||= {})[`${pid}:w${r.idx}`] = S.day;
      if (!persuade(S, npc, S.rng(th, r.idx + S.day), 0.5, 0.1)) return { lines: ['I saw nothing. I was looking the other way. There\'s a very interesting wall over there.'] };
      S.facts.tellPid(f, pid);
      S.touch(th, pid);
      return { lines: ['Not here. ...All right. Lean in.', f.text, 'You didn\'t hear it from me. What you do with it is your business.'] };
    }
    default:
      return null;
  }
}
