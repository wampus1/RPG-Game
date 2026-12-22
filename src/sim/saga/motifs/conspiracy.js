// (Round 151) A plot against a ruler: the third of the great stories (see
// ../arc.js for what they have in common).
//
// Someone in the capital has had enough of whoever rules: passed over for
// the throne, or kin to somebody who was hanged, or only sure they'd do it
// better. They can't do it alone. So they ask people, one by one, those
// they're close to and those with a grudge of their own; and every time
// they ask, somebody else knows. Those who know lie awake. They tell a
// sister, who tells the captain; or they're frightened quiet; or they name
// the wrong person, and the wrong person hangs. When there are enough of
// them a night is set, three days off, and in the town people begin to feel
// there's something wrong. Then:
//   - it's done, and the realm goes on believing the ruler died in their
//     sleep (and there's a throne to fill: see succession.js);
//   - it's done, and it comes out who did it;
//   - the hall's taken without a drop of blood, or with a good deal;
//   - one of them loses their nerve, and gives up the others;
//   - they're caught at the door;
//   - an innocent pays for it;
//   - they think better of it, and nobody ever knows.
//
// What's known of it, and by whom, is all there is to find (`th.vars.knows`:
// each of them knows one name, and it isn't always the right one). Anyone
// playing can learn it from them, and then warn, join, sell their silence,
// hush the witnesses, or talk the plotters out of it, one at a time.
import { grudge as familyGrudge } from '../legacy.js';
import { motif, R, sameRef, playerName, pidOf } from '../core.js';
import { layoutOf, town, townName, townMid, persuade, repWith, homeOf, inTown, andList, cap } from './lib.js';
import { alive, DAY } from '../../econ.js';
import { shortTitle } from '../../realms.js';
import { P as nature, residents, bond, CLOSE } from '../../mind/common.js';
import { opinionOf, remember } from '../../mind/memory.js';
import { clamp, hash4 } from '../../../util/rng.js';
import { capOf, civOfArc, crownPid, full, hearOf, known, liveArcs, plain, standIn, stageFree } from '../arc.js';
import { castOut } from './succession.js';
import { tie } from '../why.js';

const tid = (th) => `t${th.id}`;
const REST = 30; // days before a realm has another
const LONGEST = 16; // days of whispering before they dare, or don't

const free = (r) => r && alive(r) && !r.migrated && !r.visitor && !r.away && r.age !== 'child' && r.ruler === undefined && r.soldier === undefined && r.captive === undefined && r.raid === undefined && !r.life?.jailUntil;
const recAt = (S, th, idx) => {
  const r = capOf(S, th)?.npcs[idx];
  return r && alive(r) && !r.migrated ? r : null;
};
export const heartOf = (th) => th.vars.mem[0];
const memberOf = (th, idx) => th.vars.mem.find((m) => m.idx === idx) || null;
const knowerOf = (th, idx) => th.vars.knows.find((k) => k.idx === idx) || null;
// (Round 154) The one it's against may be playing: then it's the hall they
// mean to have, by night, and never a knife; and word of it comes to them.
const rulerRec = (S, th) => (th.vars.pl ? (crownPid(S, civOfArc(S, th)) === th.vars.pl ? standIn(S, th.vars.pl) : null) : recAt(S, th, th.vars.ruler.idx));
const feels = (S, r, ruler, sid) => (ruler.pl
  ? clamp(opinionOf(r, `p:${ruler.pl}`) + S.asPid(ruler.pl, () => S.sim.opinion({ rec: r, settlement: S.game.world.ow.settlements[sid], layout: layoutOf(S, sid) })) / 100, -1, 1)
  : opinionOf(r, `n:${ruler.idx}`));

// The captain of the watch, or whoever does for one: not one of them, if
// they can help it (whoever warns them takes their chance on that).
export function captainOf(S, th) {
  const L = capOf(S, th);
  return L ? residents(L).filter((r) => r.job === 'guard' && r.age === 'adult').sort((a, b) => (b.skills?.combat || 0) + nature(b).bravery * 0.5 - (a.skills?.combat || 0) - nature(a).bravery * 0.5)[0] || null : null;
}

// How little someone here thinks of their ruler (about 0 to 1).
function grudge(S, L, r, ruler) {
  return clamp(0.18 - feels(S, r, ruler, L.settlement.id) * 0.7 + (L.econ.unrest || 0) * 0.12 + (0.5 - (r.mood ?? 0.5)) * 0.3 + (nature(r).temper - 0.5) * 0.3 + ((r.mem || []).some((m) => m.v < -0.5 && m.s > 0.4) ? 0.12 : 0), 0, 1);
}

// ------------------------------------------------------------ is there a story in it?
// Who'd begin it, and why: { r, why, heat }, the hottest first.
function hearts(S, civ, L, ruler) {
  const Rm = S.sim.realms.realm(civ);
  const lost = S.threads.filter((t) => t.m === 'succession' && t.done && t.vars.civ === civ.id && t.vars.cap === L.settlement.id).pop();
  const out = [];
  for (const r of residents(L)) {
    // (Round 155: nobody plots against someone they love.)
    if (!free(r) || r.partner === ruler.idx || (tie(r, ruler)?.v || 0) > 0.3) continue;
    const n = nature(r);
    const why = [];
    const was = lost && lost.vars.c.find((c) => c.k !== lost.vars.won && c.ref.sid === L.settlement.id && c.ref.idx === r.idx);
    if (was) why.push([0.5, `they were passed over, when ${ruler.name.first} got ${lost.vars.form === 'council' ? 'the chair' : 'the throne'}`]);
    const m = (r.mem || []).filter((q) => q.k === 'killed' && q.s > 0.5 && q.n).sort((a, b) => b.s - a.s)[0];
    if (m) why.push([0.3, `${m.n} was killed, and they think ${ruler.name.first} could have stopped it`]);
    const op = feels(S, r, ruler, L.settlement.id);
    if (op < -0.2) why.push([-op * 0.6, `they've hated ${ruler.name.first} for years, and have their reasons`]);
    if (Rm.share >= 0.13 || (L.econ.unrest || 0) > 0.9) why.push([0.2, `they've watched ${ruler.name.first} bleed the towns white`]);
    if (n.kindness < 0.45 && (r.job === 'noble' || r.councillor !== undefined || (r.coins || 0) > 120)) why.push([0.22, 'they think the seat would suit them better']);
    if (!why.length) continue;
    why.sort((a, b) => b[0] - a[0]);
    const heat = why.reduce((q, w) => q + w[0], 0) + (n.bravery - 0.5) * 0.4 + (n.temper - 0.5) * 0.2 + (0.5 - n.kindness) * 0.35 + ((hash4(S.game.seed | 0, r.idx, S.day >> 2, 0x9107) % 1000) / 1000) * 0.2;
    out.push({ r, why: why[0][1], heat });
  }
  return out.sort((a, b) => b.heat - a.heat);
}

export function composePlot(S, civ, o = {}) {
  if (!civ || civ.merged) return null;
  const Rm = S.sim.realms.realm(civ);
  const L = layoutOf(S, Rm.capital);
  const ruler = S.sim.realms.ruler(civ);
  if (!L || !L.econ || !ruler || ruler.sid !== undefined && ruler.sid !== L.settlement.id || !L.npcs.includes(ruler)) return null;
  if (residents(L).length < 14 || residents(L).filter((r) => r.job === 'guard').length < 2) return null;
  const pl = Rm.head ? crownPid(S, civ) : null;
  if (Rm.head && !pl) return null;
  const who = pl ? standIn(S, pl) : ruler;
  const since = pl ? S.sim.crown.of(civ).holder.since : Rm.since ?? 0;
  const live = liveArcs(S);
  if (live.some((t) => !['war', 'outlaw'].includes(t.vars.arc) && t.vars.cap === L.settlement.id)) return null;
  if (!o.force) {
    if (live.filter((t) => t.vars.arc === 'conspiracy').length >= 2 || (!pl && ruler.failing !== undefined) || S.day - since < 6) return null;
    if (S.threads.some((t) => t.m === 'conspiracy' && t.vars.civ === civ.id && (S.now - (t.ended ?? S.now)) / DAY < REST)) return null;
  }
  const h = hearts(S, civ, L, who)[0];
  if (!h || (!o.force && h.heat < 0.46)) return null;
  return {
    sid: L.settlement.id, cast: { town: R.town(L.settlement.id) },
    vars: {
      arc: 'conspiracy', civ: civ.id, cap: L.settlement.id, ruler: R.rec(L.settlement.id, ruler.idx), rulerName: pl ? S.sim.crown.who(civ) : `${shortTitle(civ)} ${full(ruler)}`, first: who.name.first, ...(pl ? { pl } : {}),
      heart: h.r.idx, why: h.why, heat: h.heat, mem: [], knows: [], alarm: 0, c: [], p: [], facts: [], known: {}, in: {},
    },
  };
}

// ------------------------------------------------------------ those who are in it
const PLANS = {
  poison: { need: 3, text: 'something in the ruler\'s cup', said: 'a sudden sickness', kill: true },
  blade: { need: 3, text: 'a knife, and a door left open', said: 'a knife in the dark', kill: true },
  hall: { need: 3, text: 'the hall, by night, with the watch looking the other way', kill: false },
};
export const planOf = (th) => PLANS[th.vars.plan];
const HANDS = { poison: ['cook', 'herbalist', 'innkeeper', 'priest', 'noble', 'baker'], blade: ['guard', 'trapper', 'miner', 'smith', 'blacksmith', 'laborer', 'lumberjack', 'noble'] };

function fact(S, th, k, w, text, o = {}) {
  const f = S.facts.add({ k, w, text, sid: th.vars.cap, civs: [th.vars.civ], secret: o.open ? undefined : true, who: o.who, by: o.by, because: o.because || (th.vars.facts.length ? [th.vars.facts[0]] : []), data: { th: th.id } });
  th.vars.facts.push(f.id);
  return f;
}
function join(S, th, r, part, why, nerve) {
  th.vars.mem.push({ idx: r.idx, name: full(r), part, why, nerve: Math.round(clamp(nerve, 0.1, 1) * 100) / 100 });
  th.vars.knows = th.vars.knows.filter((k) => k.idx !== r.idx);
}
// `r` knows something: that it's `of` they should be watching. (Not always:
// what's seen in the dark, or heard through a wall, isn't.)
function hears(S, th, r, of, from, rng, clear = false) {
  if (!r || memberOf(th, r.idx) || knowerOf(th, r.idx) || th.vars.knows.length >= 12 || r.idx === th.vars.ruler.idx) return null;
  let name = of;
  if (!clear && rng.chance(0.3)) {
    const L = capOf(S, th);
    const o = residents(L).filter((q) => free(q) && q !== r && !memberOf(th, q.idx) && q.job !== 'guard').sort((a, b) => nature(b).temper + grudge(S, L, b, rulerRec(S, th) || L.npcs[th.vars.ruler.idx]) - nature(a).temper - grudge(S, L, a, rulerRec(S, th) || L.npcs[th.vars.ruler.idx]))[rng.int(0, 2)];
    if (o) name = o.idx;
  }
  const k = { idx: r.idx, name: full(r), of: name, from, at: S.day };
  th.vars.knows.push(k);
  return k;
}
// Whoever `r` would tell, if they told anyone.
function closest(S, th, r, rng) {
  const L = capOf(S, th);
  let best = null;
  for (const q of residents(L)) {
    if (!free(q) || q === r || memberOf(th, q.idx) || knowerOf(th, q.idx)) continue;
    const v = (CLOSE[bond(r, q)] || 0) + opinionOf(r, `n:${q.idx}`) * 0.4 + rng.next() * 0.15;
    if (v > 0.2 && (!best || v > best.v)) best = { q, v, b: bond(r, q) };
  }
  return best;
}
const KIN = { partner: 'their partner', child: 'their child', parent: 'their parent', sibling: 'their sibling', household: 'someone they live with', friend: 'a friend', workmate: 'someone they work with' };

// How near they are to being ready.
export function ready(S, th) {
  const v = th.vars;
  if (v.plan === 'hall') {
    const w = residents(capOf(S, th)).filter((r) => r.job === 'guard');
    return v.mem.length >= 3 && v.mem.filter((m) => m.part === 'door').length >= Math.max(1, Math.ceil(w.length * 0.34));
  }
  return v.mem.length >= planOf(th).need && v.mem.some((m) => m.part === 'hand') && (v.plan !== 'blade' || v.mem.some((m) => m.part === 'door'));
}

// One of them asks somebody.
function recruit(S, th, rng) {
  const v = th.vars;
  const L = capOf(S, th);
  const ruler = rulerRec(S, th);
  const w = residents(L).filter((r) => r.job === 'guard').length;
  const want = v.plan !== 'hall' && !v.mem.some((m) => m.part === 'hand') ? 'hand' : v.plan !== 'poison' && v.mem.filter((m) => m.part === 'door').length < (v.plan === 'hall' ? Math.max(1, Math.ceil(w * 0.34)) : 1) ? 'door' : 'voice';
  let best = null;
  for (const m of v.mem) {
    const by = recAt(S, th, m.idx);
    if (!by) continue;
    for (const r of residents(L)) {
      if (!free(r) || memberOf(th, r.idx) || knowerOf(th, r.idx) || (v.no || []).includes(r.idx) || r.partner === ruler.idx || (tie(r, ruler)?.v || 0) > 0.4 || (tie(r, by)?.v || 0) < -0.2) continue;
      const fits = want === 'hand' ? HANDS[v.plan].includes(r.job) : want === 'door' ? r.job === 'guard' : r.job !== 'guard';
      if (!fits) continue;
      const close = CLOSE[bond(by, r)] || 0;
      const g = grudge(S, L, r, ruler);
      const s = close * 0.6 + g + opinionOf(by, `n:${r.idx}`) * 0.2 + rng.next() * 0.25;
      if (!best || s > best.s) best = { r, m, close, g, s };
    }
  }
  if (!best) return;
  const { r, m, close, g } = best;
  const n = nature(r);
  const kill = planOf(th).kill;
  if (rng.chance(clamp(0.22 + g * 0.8 + close * 0.3 - (kill ? (n.kindness - 0.5) * 0.7 : 0) - (n.diligence - 0.5) * 0.2, 0.06, 0.92))) {
    const why = close >= 0.5 ? `because ${m.name.split(' ')[0]} asked, and they've never said no to ${m.name.split(' ')[0]}` : g > 0.45 ? `because they can't stand ${v.first} either` : 'because they were promised something for it';
    join(S, th, r, want, why, 0.45 + n.bravery * 0.4 + g * 0.3 - (kill ? n.kindness * 0.25 : 0));
    S.note(th, `${m.name} asked ${full(r)}, who said yes: ${why}.`, { hidden: true });
  } else {
    (v.no ||= []).push(r.idx);
    hears(S, th, r, m.idx, `${m.name.split(' ')[0]} asked them outright`, rng, true);
    S.note(th, `${m.name} asked ${full(r)}, who went white and said they hadn't heard that.`, { hidden: true });
  }
  // (Two people with their heads together: somebody may see.)
  if (rng.chance(0.22)) {
    const o = rng.pick(residents(L).filter((q) => free(q) && !memberOf(th, q.idx) && !knowerOf(th, q.idx)));
    if (o && hears(S, th, o, m.idx, 'saw them whispering by the storehouse, late', rng)) S.note(th, `${full(o)} was passing, and saw more than they wanted to.`, { hidden: true });
  }
}

// ------------------------------------------------------------ those who know
// What each does with it: lies awake, tells somebody, or tells the captain.
function whispers(S, th, rng) {
  const v = th.vars;
  const L = capOf(S, th);
  const ruler = rulerRec(S, th);
  for (const k of [...v.knows]) {
    const r = recAt(S, th, k.idx);
    if (!r || r.away) {
      v.knows = v.knows.filter((q) => q !== k);
      continue;
    }
    if (k.quiet || k.told || k.at === S.day) continue;
    const n = nature(r);
    const loyal = clamp(0.4 + (n.diligence - 0.5) * 0.6 + (ruler ? feels(S, r, ruler, L.settlement.id) * 0.6 : 0) - (L.econ.unrest || 0) * 0.08, 0.05, 1);
    // (Round 155: it's harder to say the name of someone you love, and
    // easier if it's someone you never could stand.)
    const whose = tie(r, recAt(S, th, k.of));
    if (whose && whose.v > 0.45 && memberOf(th, k.of) && rng.chance(0.3)) {
      const m = memberOf(th, k.of);
      const q = recAt(S, th, k.of);
      k.quiet = 'love';
      m.nerve = Math.max(0, m.nerve - 0.18);
      S.note(th, `${k.name} begged ${m.name}, their ${whose.word === 'friend' ? 'friend' : `own ${tie(r, q)?.word || 'kin'}`}, to have nothing more to do with it; and told nobody else.`, { hidden: true });
      continue;
    }
    if (!v.case && rng.chance(loyal * (0.25 + n.bravery * 0.75) * 0.15 * (whose ? clamp(1 - whose.v * 1.1, 0.15, 1.8) : 1))) {
      k.told = true;
      // (If the captain's in it too, that's as far as it goes.)
      const cp = captainOf(S, th);
      if (cp && memberOf(th, cp.idx)) {
        k.quiet = 'scared';
        S.note(th, `${k.name} told the captain of the watch, ${full(cp)}, who thanked them, and wrote nothing down.`, { hidden: true });
      } else inform(S, th, { by: r, of: k.of });
      continue;
    }
    if (rng.chance(0.05 + n.sociability * 0.16)) {
      const c = closest(S, th, r, rng);
      if (c && hears(S, th, c.q, k.of, `${k.name.split(' ')[0]} told them`, rng)) S.note(th, `${k.name} couldn't sleep, and told ${KIN[c.b] || 'someone'}, ${full(c.q)}.`, { hidden: true });
    }
  }
  // And those who are in it: it's one thing to say yes.
  for (const m of v.mem.slice(1)) {
    const r = recAt(S, th, m.idx);
    if (!r) {
      v.mem = v.mem.filter((q) => q !== m);
      continue;
    }
    if (v.done) continue;
    const n = nature(r);
    m.nerve = Math.round(clamp(m.nerve + (rng.next() - 0.5) * 0.12 - (planOf(th).kill ? n.kindness * 0.04 : 0.01) - v.alarm * 0.03, 0, 1) * 100) / 100;
    if (m.nerve > 0.24 || !rng.chance(0.45)) continue;
    if (!v.case && rng.chance(0.25 + n.diligence * 0.3 + (ruler ? feels(S, r, ruler, L.settlement.id) * 0.3 : 0))) {
      S.note(th, `${m.name} went to the captain of the watch before dawn, and told it all.`, { hidden: true });
      v.turned = m.name;
      inform(S, th, { by: r, of: v.mem[0].idx, member: true });
      v.mem = v.mem.filter((q) => q !== m);
      return;
    }
    v.mem = v.mem.filter((q) => q !== m);
    hears(S, th, r, v.mem[0].idx, 'was one of them, for a while', rng, true);
    S.note(th, `${m.name} said they wanted no more to do with it.`, { hidden: true });
  }
}

// The heart of it looks to who might talk.
function hush(S, th, rng) {
  const v = th.vars;
  const h = recAt(S, th, v.mem[0].idx);
  const k = v.knows.find((q) => !q.quiet && !q.told && !q.kept && memberOf(th, q.of));
  if (!h || !k || !rng.chance(0.22)) return;
  const n = nature(h);
  const r = recAt(S, th, k.idx);
  if (!r) return;
  if (n.kindness < 0.36 && n.temper > 0.45 && rng.chance(0.35) && !v.hushed) {
    v.hushed = k.name;
    v.knows = v.knows.filter((q) => q !== k);
    const f = fact(S, th, 'silenced', 5, `${v.mem[0].name} had ${k.name} killed, because of what ${k.name.split(' ')[0]} knew.`);
    S.sim.recordDeath(capOf(S, th), r, 'a fall in the dark', null, S.day);
    S.note(th, f.text, { hidden: true });
    S.note(th, `${k.name} was found at the bottom of the steps this morning. A fall, they say. ${k.name.split(' ')[0]} had walked down those steps every day for years.`, { news: [v.cap] });
    const c = closest(S, th, h, rng);
    if (c) hears(S, th, c.q, v.mem[0].idx, 'was out that night, and saw who came back up', rng);
    return;
  }
  if (nature(r).bravery < 0.3 + n.temper * 0.5) {
    k.quiet = 'scared';
    S.note(th, `${v.mem[0].name} had a word with ${k.name}. ${k.name.split(' ')[0]} hasn't said much since.`, { hidden: true });
  }
}

// ------------------------------------------------------------ told
// Word brought to the captain: `by` (a record) or `pid`, that it's `of`.
function inform(S, th, { by = null, of, pid = null, member = false }) {
  th.vars.alarm = Math.min(3, th.vars.alarm + 1);
  th.vars.case = { by: by ? by.idx : null, name: by ? full(by) : playerName(S.game, pid, S), pid, of, member, at: S.day };
  if (!member) S.note(th, `${th.vars.case.name} went to the captain of the watch in ${townName(S, th.vars.cap)}, and gave a name.`, { hidden: true, by: pid });
  if (th.vars.pl && pid !== th.vars.pl) bring(S, th);
}
// The captain brings the name to whoever rules, if they play: it's for them
// to say what's done about it.
function bring(S, th) {
  const v = th.vars;
  const civ = civOfArc(S, th);
  const K = S.sim.crown.of(civ);
  if (!K || !K.holder) return;
  const name = full(recAt(S, th, v.case.of));
  v.case.wait = 1;
  told(th, v.pl, v.case.of, v.case.name);
  hearOf(S, th, v.pl);
  S.sim.crown.crisis(civ, K, {
    key: `plot:${th.id}`, kind: 'crisis', crisis: 'plot', prio: 12, hours: 24, by: v.cap, title: `The captain has been given a name: ${name}`,
    why: [`${v.case.name} says ${name} means to have the hall from you, by night. ${v.case.member ? 'They were in it themselves.' : 'They were drunk at the time, mind.'}`],
    opts: [{ label: `Arrest ${name}`, fx: { saga: [th.id, 'arrest'] } }, { label: 'Have them followed, and double the lamps', fx: { saga: [th.id, 'follow'] } }, { label: 'Do nothing. It\'s gossip', fx: { saga: [th.id, 'gossip'] } }],
    order: { crises: { cautious: 1, bold: 0 } },
  }, S.day, S.now);
}
function crownWord(th, S, act, civ, pid) {
  const v = th.vars;
  const q = v.case;
  if (!q || !q.wait || th.done) return null;
  const name = full(recAt(S, th, q.of));
  if (act === 'arrest') {
    delete q.wait;
    return `had ${name} taken up`;
  }
  v.case = null;
  if (act === 'follow') {
    const m = memberOf(th, q.of);
    const o = m && v.mem.find((k) => k !== m);
    v.alarm = Math.min(3, v.alarm + 0.5);
    if (o) told(th, pid, o.idx, 'the one you had following them', true);
    if (m) told(th, pid, m.idx, 'the one you had following them', true);
    S.tell(pid, m ? `${name} was followed to the old storehouse, and stayed an hour.${o ? ` ${o.name} was there before them.` : ''}` : `${name} was followed for a night and a day. They went to work, and home, and to bed.`, m ? '#ffb070' : '#a0ffb0');
    return `had ${name} followed`;
  }
  return act === 'gossip' ? 'paid no heed to gossip' : null;
}

const hard = (S, th) => {
  // (Nobody's hanged in the name of someone playing.)
  if (th.vars.pl) return 0;
  const r = S.sim.realms.ruler(civOfArc(S, th));
  return r ? nature(r).temper + 1 - nature(r).kindness : 1;
};
function hang(S, th, r, why) {
  const L = capOf(S, th);
  for (const q of residents(L)) {
    const c = CLOSE[bond(q, r)] || 0;
    if (c > 0.4 || S.rng(th, q.idx + 0x4a).chance(0.3)) remember(q, { k: 'killed', n: r.name.first, v: c > 0.4 ? -1 : -0.5, s: c > 0.4 ? 0.95 : 0.5 }, S.day);
  }
  const f = fact(S, th, 'hanged', 5, `${full(r)} was hanged in ${townName(S, th.vars.cap)} ${why}.`, { open: true, who: [R.rec(th.vars.cap, r.idx)] });
  familyGrudge(S, L, r, { ...th.vars.ruler, name: th.vars.rulerName }, 'hanged');
  S.sim.recordDeath(L, r, 'hanging', null, S.day);
  return f;
}

// The watch goes to somebody's door. True if that was the end of it.
function inquiry(S, th, rng) {
  const v = th.vars;
  const q = v.case;
  v.case = null;
  const r = recAt(S, th, q.of);
  const L = capOf(S, th);
  if (!r) return false;
  const m = memberOf(th, q.of);
  const h = v.mem[0];
  // The wrong door.
  if (!m) {
    const f0 = `${full(r)} was taken from their house by the watch, on the word of someone who'd seen something.`;
    S.note(th, f0, { news: [v.cap] });
    if (hard(S, th) + (v.done ? 0.35 : 0) > 0.95 && rng.chance(0.75)) {
      v.innocent = full(r);
      hang(S, th, r, v.done ? `for the death of ${v.rulerName}` : `for plotting against ${v.rulerName}`);
      const ware = WARES[r.job];
      S.note(th, `They hanged ${v.innocent} at noon. ${ware ? `"I sell ${ware}," ${r.name.first} kept saying. "I only sell ${ware}."` : `${r.name.first} asked them, quite politely, who had said it. Nobody answered.`}`, { news: [v.cap] });
      if (q.pid) blamed(S, th, q.pid, v.innocent);
      const c = closest(S, th, r, rng);
      if (c) c.q.mood = 0.1;
      return false;
    }
    S.note(th, `They let ${full(r)} go two days later. It was somebody else they wanted, and now that somebody knows it.`, { news: [v.cap] });
    if (q.pid) S.tell(q.pid, `They had to let ${full(r)} go. It wasn't them.`, '#ffb070');
    return false;
  }
  const crime = v.done ? `the death of ${v.rulerName}` : `the plot against ${v.rulerName}`;
  if (q.pid) S.person(q.pid).fame += 5;
  // The right one: the heart of it, or someone who'll give them up, or won't.
  if (m === h) return caught(S, th, rng, q.member ? 'betrayed' : v.done ? 'exposed' : 'foiled', q.member ? `${q.name} was one of them, and couldn't go through with it.` : `${q.name} had told the watch whom to ask.`, q.pid);
  if (rng.chance(clamp(0.95 - m.nerve * 0.8, 0.15, 0.9))) {
    v.turned = m.name;
    return caught(S, th, rng, 'betrayed', `The watch asked ${m.name} about it all night. By morning they had every name.`, q.pid);
  }
  v.mem = v.mem.filter((o) => o !== m);
  if (hard(S, th) > 1.05) {
    hang(S, th, r, `for ${crime}`);
    S.note(th, `${m.name} was hanged for ${crime}, and went without giving them a single name.`, { news: [v.cap] });
  } else {
    S.sim.society.exile(L, r, S.day, rng, 'plotting');
    S.note(th, `${m.name} was driven out for ${crime}. They never said who else was in it.`, { news: [v.cap] });
  }
  v.took = m.name;
  if (q.pid) S.tell(q.pid, `${m.name} was in it, as you said. But not alone, and they wouldn't say with whom.`, '#ffd890');
  return false;
}
const WARES = { farmer: 'onions', baker: 'bread', fisher: 'fish', miller: 'flour', smith: 'nails', blacksmith: 'nails', tailor: 'coats', merchant: 'cloth', herbalist: 'tea', cook: 'soup', trapper: 'furs', glassblower: 'bottles', shopkeeper: 'candles', miner: 'coal', lumberjack: 'firewood' };

function blamed(S, th, pid, name) {
  const p = S.person(pid);
  p.under += 1;
  p.fame = Math.max(0, p.fame - 2);
  p.deeds.push({ at: S.now, text: `Gave the watch ${name}'s name. It was the wrong name` });
  S.tell(pid, `They've hanged ${name}, on your word. It wasn't them.`, '#ff9080');
}

// It's all out: who, and what for.
function caught(S, th, rng, how, line, pid = null) {
  const v = th.vars;
  const L = capOf(S, th);
  const h = v.mem[0];
  const r = recAt(S, th, h.idx);
  const civ = civOfArc(S, th);
  retitle(S, th);
  for (const id of v.facts) {
    const f = S.facts.get(id);
    if (f && f.secret) S.facts.out(f);
  }
  const f = fact(S, th, 'exposed', 6, v.done ? `It came out that ${h.name} had ${v.rulerName} killed.` : `${h.name}'s plot against ${v.rulerName} was found out.`, { open: true, by: pid, because: v.deed ? [v.deed] : undefined });
  S.note(th, `${line} ${f.text}`, { news: [v.cap], by: pid });
  const now = S.sim.realms.ruler(civ);
  let tail;
  if (r && now === r) {
    // (They have the throne. Everyone knows how they got it.)
    for (const T of S.sim.realms.memberLayouts(civ)) if (T.econ) T.econ.unrest = Math.min(3, (T.econ.unrest || 0) + 0.8);
    tail = `And ${h.name} sits where ${v.first} sat, with everybody knowing it. Nobody dares say so to their face. They say it everywhere else.`;
  } else {
    if (r) {
      if (hard(S, th) + (v.done ? 0.3 : 0) > 1.05) {
        hang(S, th, r, `for ${v.done ? `the death of ${v.rulerName}` : `plotting against ${v.rulerName}`}`);
        tail = `They hanged ${h.name} in the morning.`;
      } else {
        castOut(S, th, { name: h.name, ref: R.rec(v.cap, h.idx), k: 'a' }, 'treason');
        tail = `${h.name} was put out of the gate with what they stood up in.`;
      }
    } else tail = `${h.name} was past caring.`;
  }
  for (const m of v.mem.slice(1)) {
    const o = recAt(S, th, m.idx);
    if (o) o.mood = clamp((o.mood ?? 0.5) - 0.3, 0, 1);
    if (o && o !== now && rng.chance(0.4)) S.sim.society.exile(L, o, S.day, rng, 'treason');
  }
  if (v.innocent) tail += ` ${v.innocent} is still dead.`;
  for (const p of Object.keys(v.in)) {
    S.person(p).under += 1;
    S.tell(p, `It's all come out in ${townName(S, v.cap)}. Your name was in it, somewhere.`, '#ff9080');
    S.asPid(p, () => S.sim.loseRenown?.(v.cap, 10));
  }
  if (pid) {
    S.person(pid).deeds.push({ at: S.now, text: `Brought down the plot against ${v.rulerName}` });
    S.tell(pid, `You were right about ${h.name}.`, '#a0ffb0');
  }
  S.end(th, how, tail, { news: S.sim.realms.members(civ).map((s) => s.id) });
  return true;
}
function retitle(S, th) {
  th.title = th.vars.done ? `The Death of ${th.vars.rulerName}` : `The Plot Against ${th.vars.rulerName}`;
}
function over(S, th, how, line, o = {}) {
  if (th.vars.innocent && !o.keep) {
    how = 'innocent';
    line = `${line || ''} ${th.vars.innocent} was hanged for it, and had nothing to do with it. Hardly anybody knows.`.trim();
  }
  S.end(th, how, line, o);
  return true;
}

// ------------------------------------------------------------ the night
function strike(S, th, rng) {
  const v = th.vars;
  const L = capOf(S, th);
  const ruler = rulerRec(S, th);
  const h = v.mem[0];
  const r = recAt(S, th, h.idx);
  const helped = Object.keys(v.in).length ? 0.1 : 0;
  // Those who find, with their hand on the door, that they can't.
  const there = v.mem.filter((m, i) => !i || rng.chance(0.55 + m.nerve * 0.45));
  if (v.plan === 'hall') {
    const watch = residents(L).filter((g) => g.job === 'guard' && g !== r);
    const with0 = watch.filter((g) => there.some((m) => m.idx === g.idx) || (v.guards || {})[g.idx]);
    const against = watch.filter((g) => !with0.includes(g) && rng.chance(0.14 + v.alarm * 0.2 + nature(g).diligence * 0.25));
    if (with0.length + helped * 10 > against.length || (with0.length === against.length && rng.chance(0.5))) return void taken(S, th, r, ruler, with0, rng);
    return void caught(S, th, rng, 'foiled', `They came to the hall in the night, ${there.length} of them, and found ${full(against[0])} of the watch in front of the door with the lamp lit.`);
  }
  const hand = v.mem.find((m) => m.part === 'hand') || h;
  const odds = (v.plan === 'poison' ? 0.94 : 0.84) + helped - v.alarm * 0.22 - (there.includes(hand) ? 0 : 0.5) - (v.plan === 'blade' ? nature(ruler).bravery * 0.12 : 0);
  if (!rng.chance(clamp(odds, 0.08, 0.95))) {
    if (!there.includes(hand)) {
      v.night = null;
      v.missed = (v.missed || 0) + 1;
      S.note(th, `${hand.name} stood outside ${v.rulerName}'s door for an hour with it in their hand, and then went home.`, { hidden: true });
      if (v.missed > 1) return void over(S, th, 'called_off', `It never happened. ${h.name} grew old telling themself it would have been a mistake.`);
      return void S.go(th, 'whisper');
    }
    return void caught(S, th, rng, 'foiled', v.plan === 'poison' ? `${v.first} gave the cup to the dog first, as it happened.` : `${v.first} was awake. There was a good deal of shouting, and then a good many lamps.`);
  }
  v.done = S.day;
  const f = fact(S, th, v.plan === 'poison' ? 'poison' : 'murder', 7, v.plan === 'poison' ? `${hand.name} put something in ${v.rulerName}'s cup, and ${h.name} had asked them to.` : `${hand.name} killed ${v.rulerName} in the night, and ${h.name} had opened the door.`);
  if (hand === h) f.text = v.plan === 'poison' ? `${h.name} put something in ${v.rulerName}'s cup.` : `${h.name} killed ${v.rulerName} in the night.`;
  v.deed = f.id;
  S.note(th, f.text, { hidden: true });
  S.sim.recordDeath(L, ruler, planOf(th).said, null, S.day);
  retitle(S, th);
  const line = v.plan === 'poison' ? `${v.rulerName} was well at supper, and dead by morning. A sudden sickness, the healers say. They've packed, too.` : `${v.rulerName} was found dead this morning, with a knife in them and the side door open. The watch is asking questions of everyone.`;
  S.note(th, line, { news: S.sim.realms.members(civOfArc(S, th)).map((s) => s.id) });
  for (const { pid } of S.players()) if (homeOf(S, pid) === v.cap || inTown(S, pid)?.id === v.cap) hearOf(S, th, pid, line);
  const o = rng.pick(residents(L).filter((q) => free(q) && !memberOf(th, q.idx) && !knowerOf(th, q.idx)));
  if (o) hears(S, th, o, hand.idx, 'couldn\'t sleep that night, and was at the window', rng);
  S.go(th, 'after');
}

// The hall theirs by morning.
function taken(S, th, r, ruler, with0, rng) {
  const v = th.vars;
  const L = capOf(S, th);
  const civ = civOfArc(S, th);
  retitle(S, th);
  for (const id of v.facts) {
    const f = S.facts.get(id);
    if (f && f.secret) S.facts.out(f);
  }
  const f = fact(S, th, 'deposed', 7, `${full(r)} took the hall in ${L.settlement.name} by night, and put ${v.rulerName} out of it.`, { open: true });
  const how = v.why.replace(/\bthey were\b/g, 'I was').replace(/\bthey've\b/g, 'I\'ve').replace(/\bthey\b/g, 'I').replace(/\btheir\b/g, 'my').replace(/\bthem\b/g, 'me');
  S.note(th, `The watch in ${L.settlement.name} looked the other way (${with0.length} of them, at least), and in the morning it was ${full(r)} who came out on the steps. "You'll want to know why," they said. "${cap(how)}."`, { news: S.sim.realms.members(civ).map((s) => s.id) });
  if (v.pl) {
    if (S.sim.office.isHolder(v.cap, v.pl)) S.sim.office.unseat(L, 'put out of the hall by night', S.day);
    S.sim.crown.depose(civ, `${full(r)} took the hall by night`, S.day);
  }
  S.sim.realms.crown(civ, L, r, S.day, (t) => `${t} rules the ${plain(civ)} now, having taken the hall by night.`, { arc: th.id, because: [f.id] });
  if (ruler && alive(ruler) && !v.pl) S.sim.society.exile(L, ruler, S.day, rng, 'losing the hall');
  for (const pid of Object.keys(v.in)) {
    S.person(pid).fame += 3;
    S.asPid(pid, () => S.sim.addRenown?.(v.cap, 12, 'standing with those who took the hall'));
    S.tell(pid, `${full(r)} has the hall, and hasn't forgotten who was with them.`, '#a0ffb0');
  }
  over(S, th, 'hall_taken', v.pl ? `${v.first}'s things were put out on the steps, folded. Somebody had taken trouble over the folding.` : `${v.first} was seen on the west road at sunrise, on foot. Nobody stopped them, and nobody waved.`, { news: [v.cap], keep: true });
}

// ------------------------------------------------------------ gone wrong of itself
function lost(th, S) {
  const v = th.vars;
  const civ = civOfArc(S, th);
  const s = town(S, v.cap);
  if (!civ || civ.merged || !s || s.civ !== civ || s.deserted || !capOf(S, th)) return S.end(th, 'cut_short', 'There was a new banner over the town, and other things to whisper about.'), true;
  if (!v.done && (!rulerRec(S, th) || (!v.pl && S.sim.realms.ruler(civ) !== rulerRec(S, th)))) return over(S, th, 'called_off', `${v.first} was gone before anybody could do anything about it. ${v.mem[0].name} laughed, when they heard, and then sat down for a while.`);
  if (!v.done && !recAt(S, th, v.mem[0].idx)) return over(S, th, 'called_off', `With ${v.mem[0].name} gone, the rest of them never spoke of it again.`);
  return false;
}

// The signs of it, for anyone who lives there or is about: never who, only
// that there's something. Days before.
const SIGNS = [
  'There\'s been a light in the old storehouse three nights running, and nobody will own to it.',
  'The dogs bark after midnight, and when people look out there\'s nobody there. Somebody\'s been oiling the hinges on the hall\'s side door.',
  'People stop talking when you come into the tavern. Some of them have started going home early, and not alone.',
];
function sign(S, th, rng) {
  const v = th.vars;
  const line = rng.pick(SIGNS);
  S.note(th, line, { news: [v.cap] });
  for (const { pid } of S.players()) if (pid === v.pl || homeOf(S, pid) === v.cap || inTown(S, pid)?.id === v.cap) hearOf(S, th, pid, `Something's wrong in ${townName(S, v.cap)}. ${line} Somebody there must know something.`);
}

// ------------------------------------------------------------ the story itself
motif({
  id: 'conspiracy',
  family: 'realm',
  max: 3,
  tone: 'hard',
  key: (o) => `conspiracy:${o.vars.civ}`,
  title: (th, S) => `Something Wrong in ${townName(S, th.vars.cap)}`,
  scan(S, rng) {
    if (!stageFree(S)) return null;
    for (const civ of rng.shuffle(S.game.world.ow.civs.slice())) {
      if (!civ || civ.merged || !rng.chance(0.3)) continue;
      const o = composePlot(S, civ);
      if (o && rng.chance(clamp((o.vars.heat - 0.4) * 0.5, 0.04, 0.35))) return o;
    }
    return null;
  },
  nodes: {
    // One of them, then two, then more.
    whisper: {
      fade: LONGEST + 8,
      enter(th, S) {
        const v = th.vars;
        if (v.mem.length) return;
        const L = capOf(S, th);
        const r = L.npcs[v.heart];
        const n = nature(r);
        const rng = S.rng(th, 0x3a7);
        v.plan = v.pl || n.kindness > 0.5 || r.job === 'guard' ? 'hall' : n.temper > 0.55 ? 'blade' : rng.chance(0.65) ? 'poison' : 'hall';
        th.cast.heart = R.rec(v.cap, r.idx);
        th.names.heart = full(r);
        join(S, th, r, r.job === 'guard' && v.plan === 'hall' ? 'door' : 'voice', v.why, 0.8 + n.bravery * 0.2);
        delete v.heart;
        fact(S, th, 'plot', 5, `${full(r)} began to plot against ${v.rulerName}: ${v.why}.`, { because: [], who: [th.cast.heart] });
        S.note(th, `${full(r)} has made up their mind about ${v.rulerName}: ${v.why}. The way of it: ${planOf(th).text}.`, { hidden: true });
      },
      day(th, S, rng) {
        const v = th.vars;
        if (lost(th, S)) return;
        if (v.case && !v.case.wait && v.case.at < S.day && inquiry(S, th, rng)) return;
        whispers(S, th, rng);
        hush(S, th, rng);
        const days = (S.now - th.born) / DAY;
        if (rng.chance(0.72)) recruit(S, th, rng);
        if (!v.signed && days >= 4 && v.knows.length >= 2) {
          v.signed = true;
          sign(S, th, rng);
        }
        if (days >= 3 && ready(S, th)) return void S.go(th, 'night');
        if (days >= LONGEST) over(S, th, 'called_off', `${v.mem[0].name} waited for the right people and the right night, and there never was one. ${v.first} went on ruling, and never knew.`);
      },
    },
    // A night's set. Time enough for anyone to do something about it.
    night: {
      fade: 8,
      enter(th, S) {
        const v = th.vars;
        v.night = S.day + 3;
        S.note(th, `It's to be the night of day ${v.night - 1}: ${planOf(th).text}. ${andList(v.mem.map((m) => m.name))} are in it.`, { hidden: true });
        sign(S, th, S.rng(th, 0x519));
        S.emit('arc_crisis', { sid: v.cap, civ: v.civ });
        for (const pid of Object.keys(v.in)) S.tell(pid, `Word from ${v.mem[0].name}: the night of day ${v.night - 1}. Say nothing.`, '#e0a0ff');
      },
      day(th, S, rng) {
        const v = th.vars;
        if (lost(th, S)) return;
        if (v.case && !v.case.wait && v.case.at < S.day && inquiry(S, th, rng)) return;
        if (S.day >= v.night) return void strike(S, th, rng);
        whispers(S, th, rng);
        hush(S, th, rng);
        if (v.alarm >= 2 && rng.chance(0.25)) return void over(S, th, 'called_off', `There were too many lamps lit in ${townName(S, v.cap)}. ${v.mem[0].name} sent word round: not now. They never did pick another night.`);
        if (!ready(S, th) && rng.chance(0.4)) {
          v.night = null;
          S.note(th, 'They\'ve lost someone they needed, and it\'s put off.', { hidden: true });
          S.go(th, 'whisper');
        }
      },
    },
    // Done, and now it has to stay quiet.
    after: {
      fade: 16,
      day(th, S, rng) {
        const v = th.vars;
        if (lost(th, S)) return;
        const days = (S.now - th.nodeAt) / DAY;
        if (v.case && !v.case.wait && v.case.at < S.day && inquiry(S, th, rng)) return;
        whispers(S, th, rng);
        hush(S, th, rng);
        // (A knife's a knife: somebody has to be found for it.)
        if (v.plan === 'blade' && !v.hunted && days >= 2 && !v.case) {
          v.hunted = true;
          const k = rng.pick(v.knows.filter((q) => !q.quiet));
          const L = capOf(S, th);
          const o = k ? k.of : residents(L).filter((q) => free(q) && q.job !== 'guard' && !memberOf(th, q.idx)).sort((a, b) => nature(b).temper - nature(a).temper)[0]?.idx;
          if (o !== undefined) v.case = { by: null, name: k ? k.name : 'Somebody', pid: null, of: o, member: false, at: S.day };
          return;
        }
        if (days < 8 || v.case) return;
        const h = v.mem[0];
        const r = recAt(S, th, h.idx);
        const rules = r && S.sim.realms.ruler(civOfArc(S, th)) === r;
        over(S, th, 'hidden', v.took ? `Everyone in the ${plain(civOfArc(S, th))} will tell you it was ${v.took}, and nobody else. ${h.name} ${rules ? 'says so too, from the throne' : 'says so too, a little too quickly'}.` : v.plan === 'poison' ? `Everyone in the ${plain(civOfArc(S, th))} will tell you ${v.rulerName} died of a sickness. ${h.name} ${rules ? 'says so too, from the throne' : 'will tell you so as well'}.` : `They never found who killed ${v.rulerName}. ${h.name} still helps to look.`);
      },
    },
  },
  on: {
    npc_died(th, ev, S) {
      const v = th.vars;
      if (ev.who.sid !== v.cap || !ev.byPlayer) return;
      const m = memberOf(th, ev.who.idx);
      const pid = pidOf(S.game.player);
      if (m || knowerOf(th, ev.who.idx)) S.bloodOn(th, pid, ev.who, ev.name || m?.name || 'someone');
      if (sameRef(ev.who, v.ruler) && !v.done) v.in[pid] = 1;
    },
  },
  castDown: () => true, // (Those in it are looked to day by day: see lost.)
  tasks: {},
  anchors: (th, S) => [townMid(town(S, th.vars.cap))].filter(Boolean),
  journal: () => [['(See GREAT EVENTS.)', '#d8c8a0']],
  townTalk,
  respond,
  crownWord,
});

// ------------------------------------------------------------ what someone playing knows
// (`known(th, pid).n`: the names they've been given, each with who gave it.)
const namesFor = (th, pid) => (th.vars.known[pid] && th.vars.known[pid].n) || [];
export function namesKnown(S, th, pid) {
  const L = capOf(S, th);
  const by = new Map();
  for (const q of namesFor(th, pid)) {
    if (!by.has(q.of)) by.set(q.of, { of: q.of, name: full(L && L.npcs[q.of]), from: [], sure: false });
    const o = by.get(q.of);
    if (q.from) o.from.push(q.from);
    if (q.sure) o.sure = true;
  }
  return [...by.values()];
}
export function told(th, pid, of, from, sure = false) {
  const K = known(th, pid);
  K.n ||= [];
  if (!K.n.some((q) => q.of === of && q.from === from)) K.n.push({ of, from, ...(sure ? { sure: 1 } : {}) });
}

// ------------------------------------------------------------ talk
function townTalk(th, npc, pid, S) {
  const v = th.vars;
  const r = npc.rec;
  if (th.done || !v.mem.length || !r || r.visitor || r.age === 'child' || (r.sid ?? npc.settlement?.id) !== v.cap) return [];
  const T = tid(th);
  const out = [];
  const names = namesFor(th, pid);
  const m = memberOf(th, r.idx);
  const k = knowerOf(th, r.idx);
  if (v.in[pid] && m) out.push({ id: 'sgo_in', arg: T, label: 'How does it stand?' });
  else if (names.some((q) => q.of === r.idx)) out.push({ id: 'sgo_face', arg: T, label: '(Quietly) I\'ve been hearing your name.' });
  else if (m && m === v.mem[0] && !v.done && pid !== v.pl && S.sim.opinion && S.sim.opinion(npc) >= 12) out.push({ id: 'sgo_late', arg: T, label: 'You\'re keeping late hours.' });
  if (k && !(known(th, pid).k || {})[k.idx]) out.push({ id: 'sgo_worry', arg: T, label: 'You look as if you\'ve something on your mind.' });
  else if (k && !k.quiet && !k.told) out.push({ id: 'sgo_again', arg: T, label: 'About what you told me...' });
  const cp = captainOf(S, th);
  if (names.length && !v.case && (r === cp || (r.idx === v.ruler.idx && !v.done))) out.push({ id: 'sgo_warn', arg: T, label: v.done ? `It's about how ${v.first} died.` : 'There\'s something you should know.' });
  if (v.in[pid] && !v.done && v.plan === 'hall' && r.job === 'guard' && !m && (v.guards || {})[r.idx] === undefined) out.push({ id: 'sgo_door', arg: T, label: '(Quietly) One of these nights, you might take a long walk.' });
  return out;
}

function respond(th, npc, pid, id, arg, S) {
  const v = th.vars;
  const T = tid(th);
  const r = npc.rec;
  if (!r) return null;
  if (th.done || !v.mem.length) return { lines: ['I don\'t know what you mean.'] };
  const L = capOf(S, th);
  const x = String(arg).split(':')[1];
  const K = known(th, pid);
  const m = memberOf(th, r.idx);
  const k = knowerOf(th, r.idx);
  const h = v.mem[0];
  const once = (q) => {
    if ((v.asked ||= {})[`${pid}:${q}`] === S.day) return false;
    v.asked[`${pid}:${q}`] = S.day;
    return true;
  };
  hearOf(S, th, pid);
  switch (id) {
    // --- those who know something
    case 'sgo_worry': {
      if (!k) return { lines: ['No, no. It\'s nothing.'] };
      if (!once(`k${r.idx}`)) return { lines: ['Not today. Please.'] };
      S.touch(th, pid);
      if (!persuade(S, npc, S.rng(th, r.idx + S.day * 7), 0.5, k.quiet ? 0.3 : 0)) return { lines: [k.quiet === 'scared' ? 'I\'ve a family. I was in bed. I was in bed all night with a poultice on.' : 'Me? No. I haven\'t been sleeping, that\'s all. It\'s the dogs.'] };
      (K.k ||= {})[r.idx] = 1;
      told(th, pid, k.of, k.name);
      const who = full(L.npcs[k.of]);
      const how = { t: v.done ? `${v.first} didn't just die. I'd swear to it. And I'd look at ${who}.` : `Somebody means ${v.rulerName} harm. I'd look at ${who}.` };
      return { lines: ['Not so loud.', how.t, `How do I know? ${cap(asMe(k.from))}.`], choices: againChoices(T, k), back: 'I\'ll be careful.' };
    }
    case 'sgo_again':
      if (!k) return { lines: ['I\'ve said all I\'m going to.'] };
      return { lines: ['I wish I hadn\'t. ...What about it?'], choices: againChoices(T, k), back: 'Nothing. Keep your door locked.' };
    case 'sgo_send':
      if (!k || k.told) return { lines: ['It\'s done. I\'ve told them.'] };
      if (!once(`s${r.idx}`)) return { lines: ['Ask me tomorrow. I\'m trying to be brave.'] };
      S.touch(th, pid);
      if (v.case) return { lines: ['The watch is already asking questions. I\'ll wait and see who they take.'] };
      if (!persuade(S, npc, S.rng(th, r.idx + S.day * 11), 0.4 + (nature(r).bravery - 0.5) * 0.5, 0)) return { lines: ['Walk in there and say it? And then walk home past their house? No.'] };
      k.told = true;
      inform(S, th, { by: r, of: k.of });
      return { lines: ['...All right. Now, before I think about it. Walk with me as far as the door?'] };
    case 'sgo_quiet':
      if (!k) return null;
      S.touch(th, pid);
      k.quiet = 'asked';
      return { lines: ['That\'s what I was hoping somebody would say. I never saw a thing.'] };
    case 'sgo_keep':
      if (!k) return null;
      S.touch(th, pid);
      k.kept = 1;
      repWith(S, L, r, 8);
      return { lines: ['My cousin has a loft, over the stable. Nobody would look there. ...Thank you. I hadn\'t thought of that.'] };
    // --- somebody whose name you've been given
    case 'sgo_face': {
      if (!m) {
        // (An innocent. They sound like one; so would anybody.)
        return { lines: [nature(r).temper > 0.55 ? 'My name? In whose mouth? You tell them to come and say it to me.' : 'Mine? What for? ...You\'re not joking.', nature(r).kindness > 0.5 ? `I don't care for ${v.first}, and I've said so in the tavern. Is that a crime now?` : 'I go to work, and I go home. Ask anybody.'], back: 'Forget I spoke.' };
      }
      const lines = [nature(r).temper > 0.55 ? 'From whom? ...No, don\'t tell me. I\'d only do something about it.' : 'People say all sorts of names. It\'s a dull town.', 'You\'d better come in off the street.'];
      const choices = [{ id: 'sgo_stop', arg: T, label: v.done ? 'Give yourself up. It won\'t stay hidden.' : 'Whatever it is, don\'t.' }];
      if (!v.done && pid !== v.pl) choices.push({ id: 'sgo_join', arg: T, label: 'I want to help.' });
      if (!(v.paid || {})[pid]) choices.push({ id: 'sgo_price', arg: T, label: 'My silence costs ¤60.' });
      return { lines, choices, back: 'I\'ve seen enough.' };
    }
    case 'sgo_late':
      return { lines: ['Am I? I don\'t sleep. There\'s too much to think about.', `Tell me something. Do you think ${v.first} is good for this town? Honestly.`], choices: [{ id: 'sgo_join', arg: T, label: 'No. Somebody ought to do something.' }, { id: 'sgo_loyal', arg: T, label: 'Good enough. Why?' }], back: 'It\'s not for me to say.' };
    case 'sgo_loyal':
      told(th, pid, r.idx, null);
      return { lines: ['No reason. I ask everybody that. ...I don\'t, actually. Forget it.'] };
    case 'sgo_join': {
      if (!m || v.done) return { lines: ['I don\'t know what you mean.'] };
      if (!once(`j${r.idx}`)) return { lines: ['Not today. I\'m still deciding about you.'] };
      S.touch(th, pid);
      told(th, pid, r.idx, null, true);
      if (!persuade(S, npc, S.rng(th, S.day * 13 + r.idx), 0.55, 0)) return { lines: ['Help with what? There\'s nothing to help with. Goodnight.'] };
      v.in[pid] = S.day;
      for (const q of v.mem) told(th, pid, q.idx, null, true);
      const f = S.facts.get(v.facts[0]);
      if (f) S.facts.tellPid(f, pid);
      return { lines: [m === h ? `Then you should know why. ${sentenceI(v.why)}` : `It's ${h.name} you want to thank. Or curse.`, `This is how it'll be: ${planOf(th).text}.`, v.night ? `The night of day ${v.night - 1}. Wear something dark, and eat first.` : `We're ${v.mem.length}. We're not enough, yet. ${v.plan === 'hall' ? 'Talk to the guards, if they like you.' : 'If you hear of anyone with a loose tongue, see to it.'}`] };
    }
    case 'sgo_in':
      for (const q of v.mem) told(th, pid, q.idx, null, true);
      return { lines: [v.done ? 'It\'s done. We don\'t talk about it, and we don\'t meet.' : v.night ? `The night of day ${v.night - 1}. There's nothing to do now but sleep, if you can.` : `There are ${v.mem.length} of us. ${ready(S, th) ? 'It\'s nearly time.' : 'It\'s not enough.'}`, v.knows.filter((q) => !q.quiet).length ? `There's talk, though. ${v.knows.find((q) => !q.quiet).name} looks at me oddly. Somebody should have a quiet word.` : 'Nobody suspects a thing, as far as I know.'], choices: v.done ? [] : [{ id: 'sgo_stop', arg: T, label: 'I\'ve changed my mind. So should you.' }], back: 'Goodnight.' };
    case 'sgo_stop': {
      if (!m) return { lines: ['I don\'t know what you mean.'] };
      if (!once(`o${r.idx}`)) return { lines: ['You\'ve had your say. Let me think.'] };
      S.touch(th, pid);
      if (v.done) {
        if (!persuade(S, npc, S.rng(th, S.day * 17 + r.idx), 0.1 + nature(r).kindness * 0.3, 0)) return { lines: ['It has stayed hidden so far. I\'ll thank you to keep it that way.'] };
        v.case = { by: r.idx, name: m.name, pid: null, of: h.idx, member: true, at: S.day };
        return { lines: ['...I\'ve not slept since I agreed to it. ...All right. I\'ll go to the captain in the morning.'] };
      }
      if (!persuade(S, npc, S.rng(th, S.day * 17 + r.idx), 0.42 + (planOf(th).kill ? (nature(r).kindness - 0.4) * 0.5 : 0), m.nerve * 0.32)) return { lines: [m === h ? 'I\'ve thought of nothing else for a month. You\'ve thought about it since breakfast.' : 'It\'s too late for that. They know I know.'] };
      if (m === h) {
        S.person(pid).fame += 3;
        S.person(pid).deeds.push({ at: S.now, text: `Talked ${h.name} out of something in ${townName(S, v.cap)}` });
        over(S, th, 'called_off', `${h.name} burned a list of names in the stove, and went to bed early, for the first time in weeks.`, { by: pid });
        return { lines: ['...', 'Do you know, you\'re the first person who\'s said it out loud? "Don\'t." As if it were that easy.', 'Perhaps it is. Go home. There\'s nothing here to see.'] };
      }
      v.mem = v.mem.filter((q) => q !== m);
      hears(S, th, r, h.idx, 'was one of them, for a while', S.rng(th, r.idx), true);
      (K.k ||= {})[r.idx] = 1;
      told(th, pid, h.idx, m.name, true);
      S.note(th, `${m.name} said they wanted no more to do with it.`, { hidden: true, by: pid });
      return { lines: ['I never wanted to. I only didn\'t know how to say no.', `It's ${h.name}. I'm out of it. I'm going to my sister's.`], choices: [{ id: 'sgo_send', arg: T, label: 'Then tell the captain, and be quick about it.' }], back: 'You\'ve done the right thing.' };
    }
    case 'sgo_price':
      if ((v.paid || {})[pid] || !m) return { lines: ['You\'ve had all you\'re getting.'] };
      if ((r.coins || 0) < 20) return { lines: ['Sixty? If I had sixty I\'d have left town by now.'] };
      {
        const n = Math.min(60, r.coins);
        (v.paid ||= {})[pid] = n;
        r.coins -= n;
        S.give(pid, 'coin', n);
        S.person(pid).under += 1;
        repWith(S, L, r, -15);
        told(th, pid, r.idx, null, true);
        S.touch(th, pid);
        return { lines: [n < 60 ? `¤${n}. It's all I have. Now you've never seen me.` : 'Here. And if I hear you\'ve been talking, it won\'t be coin I bring next time.'] };
      }
    // --- the captain, or the ruler
    case 'sgo_warn': {
      const list = namesKnown(S, th, pid).slice(0, 5);
      return { lines: [r.idx === v.ruler.idx ? 'You\'ve an odd look about you. Say it.' : 'I\'m listening. I want a name, mind. Last week it was somebody\'s dream.'], choices: list.map((q) => ({ id: 'sgo_name', arg: `${T}:${q.of}`, label: `${q.name}.${q.from.length > 1 ? ` (${q.from.length} people say so)` : ''}` })), back: 'It\'s nothing. I was mistaken.' };
    }
    case 'sgo_name': {
      const q = namesKnown(S, th, pid).find((o) => o.of === +x);
      if (!q || v.case) return { lines: ['The watch is already looking into it.'] };
      if (!once('warn')) return { lines: ['You\'ve said. Bring me something more than talk.'] };
      S.touch(th, pid);
      // (The captain may be one of them.)
      if (m) {
        told(th, pid, r.idx, null, true);
        v.knows = v.knows.filter((o) => { if (o.of === +x) o.quiet = 'scared'; return true; });
        return { lines: [`${q.name}. I see.`, 'And who else have you told? ...Nobody. Good. Don\'t, then. Leave it with me.', '(They don\'t write it down.)'] };
      }
      if (!persuade(S, npc, S.rng(th, S.day * 19 + q.of), 0.3 + q.from.length * 0.17 + (q.sure ? 0.2 : 0), 0)) return { lines: [`${q.name}? On whose word? I can't go kicking in doors over gossip.`, 'Find somebody else who\'ll say the same, and come back.'] };
      if (v.in[pid]) delete v.in[pid];
      inform(S, th, { of: q.of, pid });
      return { lines: [`${q.name}. ...You're certain? Because it won't be me who has to live with it.`, 'We\'ll go tonight.'] };
    }
    case 'sgo_door':
      if (!once(`g${r.idx}`)) return { lines: ['I didn\'t hear that yesterday, and I don\'t hear it now.'] };
      S.touch(th, pid);
      if (persuade(S, npc, S.rng(th, S.day * 23 + r.idx), 0.25 + grudge(S, L, r, rulerRec(S, th) || L.npcs[v.ruler.idx]) * 0.6, 0)) {
        (v.guards ||= {})[r.idx] = 1;
        return { lines: ['A long walk. ...I do like a walk.'] };
      }
      if (nature(r).diligence > 0.55 && !k) hears(S, th, r, h.idx, 'was asked to look the other way', S.rng(th, r.idx), true);
      return { lines: ['I\'ll pretend you\'re drunk. Go home and have some water.'] };
    default:
      return null;
  }
}
function againChoices(T, k) {
  const out = [];
  if (!k.told) out.push({ id: 'sgo_send', arg: T, label: 'Tell the captain of the watch.' });
  if (!k.quiet) out.push({ id: 'sgo_quiet', arg: T, label: 'Say nothing. To anyone.' });
  if (!k.kept) out.push({ id: 'sgo_keep', arg: T, label: 'Sleep somewhere else for a while.' });
  return out;
}
// How they came to know it, from their own mouth.
const asMe = (t) => (/^(saw|was|couldn't)/.test(t) ? `I ${t}` : t.replace(/\bthem\b/g, 'me'));
const sentenceI = (t) => `${cap(t.replace(/\bthey were\b/g, 'I was').replace(/\bthey've\b/g, 'I\'ve').replace(/\bthey think\b/g, 'I think').replace(/\bthey\b/g, 'I').replace(/\btheir\b/g, 'my').replace(/\bthem\b/g, 'me'))}.`;
