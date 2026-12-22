// (Round 153) An outlaw with a name: the sixth of the great stories (see
// ../arc.js and ../moves.js for what they share).
//
// There are always bands in the hills (see ../../bandits.js), and most of
// them are only that. But now and then one has somebody at the head of it:
// put out of a town for speaking up, or for nothing much; and there's a name
// for them, and it's said in kitchens. Against them stands whoever answers
// for the law in the town nearest. For some days each of them works on the
// farms, the merchants, the old folk, the watch, the towns about; and on the
// band itself, who are cold, and have a price on their heads. Then soldiers
// come, and at noon:
//   - somebody in the band has sold them;
//   - or they come in, and are forgiven, and are given a spear and a bed;
//   - or nobody in any house has seen a thing, and the soldiers go home:
//     they're the people's own now, and leave them be;
//   - or the soldiers are beaten, and the towns pay to be let alone;
//   - or the town opens its gate, and there's an outlaw on the throne of it;
//   - or they're caught, and hanged; or get away over the hill with a few.
// Nobody playing is needed. Anyone playing can find who carries word to them,
// feed them, speak for them, plead for a pardon, or say where they sleep.
import { motif, R, playerName } from '../core.js';
import { layoutOf, laidTowns, town, townName, townMid, persuade, repWith, homeOf, purse, cap, single } from './lib.js';
import { alive, mayorOf, ledger, DAY } from '../../econ.js';
import { shortTitle } from '../../realms.js';
import { P as nature, residents } from '../../mind/common.js';
import { hash4, clamp } from '../../../util/rng.js';
import { removeItem } from '../../../game/inventory.js';
import { newcomer } from '../../civic.js';
import {
  addClaimant, capOf, civOfArc, claimant, count, crownPid, drop, tiesDay, firstName, full, hallPid, hearOf, hinges, known, learn, liveArcs, plain, powerName, powerOfNpc, reason, recOfClaimant, running, speaker, stance, watchOf, stageFree } from '../arc.js';
import { WAYS, deed, turn } from '../moves.js';
import { grudge, songsIn } from '../legacy.js';
import { castOut, expose, respond as arcRespond } from './succession.js';

const tid = (th) => `t${th.id}`;
const NOON = 12 * 60;
const REST = 30; // days before the same town has another
const bandOf = (S, th) => S.sim.bandits.get(th.vars.band);
const free = (r) => r && alive(r) && !r.migrated && !r.visitor && !r.away && r.age !== 'child' && r.ruler === undefined && r.soldier === undefined && r.captive === undefined && r.raid === undefined;
const KIND = ['the Lamplighter', 'Doorstep', 'the Quiet Fox', 'the Hedge Baker', 'Open Purse'];
const GRASPING = ['the Hill King', 'Red Toll', 'the Long Knife', 'the Tax Collector', 'Old Winter'];
// (Whether they're the sort who gives it away.)
const giving = (m) => nature(m).kindness >= nature(m).temper - 0.08;

// ------------------------------------------------------------ whether there is one
export function composeOutlaw(S, band, o = {}) {
  if (!band || band.done || !band.camp || band.members.length < 3 || band.hired) return null;
  const live = liveArcs(S);
  if (live.some((t) => t.vars.arc === 'outlaw' && (t.vars.band === band.id || !o.force && t.vars.cap === band.near))) return null;
  if (!o.force && live.filter((t) => t.vars.arc === 'outlaw').length >= 2) return null;
  // The town they trouble most: the nearest that answers to a realm.
  const at = (s) => Math.hypot(s.cx - band.camp.x / 64, s.cz - band.camp.z / 36);
  const L = laidTowns(S).filter((q) => q.econ && q.settlement.civ && !q.settlement.civ.merged && !q.settlement.haven && residents(q).length >= 12 && at(q.settlement) < 13)
    .sort((a, b) => at(a.settlement) - at(b.settlement))[0];
  if (!L) return null;
  const s = L.settlement;
  const civ = s.civ;
  if (!o.force && S.threads.some((t) => t.m === 'outlaw' && t.done && t.vars.cap === s.id && (S.now - t.ended) / DAY < REST)) return null;
  const m = mayorOf(L);
  const g = residents(L).filter((r) => free(r) && r.job === 'guard').sort((a, b) => (b.skills?.combat || 0) - (a.skills?.combat || 0))[0];
  const law = free(m) ? m : g;
  if (!law) return null;
  // (Someone put out for speaking up leads sooner than someone put out for
  // stealing.)
  const v = (q) => nature(q).bravery + nature(q).sociability * 0.7 + (/rising|preach|faith|crown/.test(q.why || '') ? 0.9 : 0) + (q === band.members[0] ? 0.4 : 0) + (q.title ? 0.4 : 0);
  const chief = band.members.slice().sort((a, b) => v(b) - v(a))[0];
  const ruler = S.sim.realms.ruler(civ);
  const Rm = S.sim.realms.realm(civ);
  return {
    sid: s.id, cast: { town: R.town(s.id), band: R.band(band.id) },
    vars: {
      arc: 'outlaw', civ: civ.id, cap: s.id, seat: Rm.capital === s.id, first: s.name, band: band.id, chief: chief.id, law: law.idx, rulerName: ruler ? `${shortTitle(civ)} ${full(ruler)}` : `the ${plain(civ)}`, ruler: ruler ? R.rec(Rm.capital, ruler.idx) : null,
      only: ['share', 'heist', 'toll', 'recruit', 'nightcall', 'patrol', 'price', 'pardon', 'gift', 'threaten', 'rumour', 'court'], c: [], p: [], facts: [], promises: [], known: {},
    },
  };
}

function setOut(th, S) {
  const v = th.vars;
  const L = capOf(S, th);
  const b = bandOf(S, th);
  const i = b.members.findIndex((q) => q.id === v.chief);
  const m = b.members[i];
  b.members.splice(i, 1);
  b.members.unshift(m);
  const rng = S.rng(th, 0x0c0);
  const kind = giving(m);
  m.title ||= rng.pick(kind ? KIND : GRASPING);
  m.maxHp = Math.max(m.maxHp, 26);
  m.hp = m.maxHp;
  while (b.members.length < 4) b.members.push(S.sim.bandits.outlaw(rng, L.settlement.style));
  const from = m.from !== undefined ? townName(S, m.from) : null;
  const ca = addClaimant(S, th, L, m, 'outlaw', from ? `once of ${from}, put out ${m.why ? `for ${m.why}` : 'of the gate with nothing'}; they call them ${m.title} now` : `whom they call ${m.title}, and nobody can say where they're from`);
  ca.ref = R.bandit(b.id, m.id);
  th.cast.ca = ca.ref;
  ca.why = m.why && /rising|preach|faith|crown/.test(m.why) ? 'they said a thing out loud once, and lost everything for it' : kind ? 'they were hungry once, and nobody opened a door' : nature(m).temper > 0.6 ? 'they mean to have back what was taken from them, and then some' : 'they found out that they were good at it';
  // (The way they are is the way they'll be known.)
  if (kind) ca.wont.push('toll', 'threaten');
  ca.wont = ca.wont.filter((q) => q !== 'rumour');
  const law = L.npcs[v.law];
  const cb = addClaimant(S, th, L, law, 'crown', law.job === 'mayor' ? 'the mayor, who answers for the roads here' : 'who has the watch here, and has had no sleep');
  if (!['grudge', 'love'].includes(cb.mk)) cb.mk = nature(law).kindness > 0.55 ? 'kindness' : nature(law).diligence > 0.55 ? 'duty' : 'greed';
  if (!['grudge', 'love'].includes(cb.mk)) cb.why = nature(law).kindness > 0.55 ? 'they\'ve a town to look after, and the carts have stopped coming' : nature(law).diligence > 0.55 ? 'the law\'s the law, or it\'s nothing' : 'they\'ve been laughed at, in their own square';
  delete v.law;
  for (const [k, w] of [['farm', 2], ['guild', 1], ['hearth', 1], ['watch', 1]]) {
    const p = { k, sid: v.cap, w, why: [] };
    if (speaker(S, th, p)) v.p.push(p);
  }
  const crew = { k: 'crew', sid: v.cap, band: b.id, w: 2, why: [] };
  if (speaker(S, th, crew)) v.p.push(crew);
  const s = L.settlement;
  const near = laidTowns(S).filter((q) => q !== L && q.econ && !q.settlement.haven && residents(q).length > 6 && Math.hypot(q.settlement.cx - b.camp.x / 64, q.settlement.cz - b.camp.z / 36) < 14)
    .sort((x, y) => Math.hypot(x.settlement.cx - s.cx, x.settlement.cz - s.cz) - Math.hypot(y.settlement.cx - s.cx, y.settlement.cz - s.cz));
  for (const q of near.slice(0, 2)) {
    const p = { k: 'town', sid: q.settlement.id, w: 1, why: [] };
    if (speaker(S, th, p)) v.p.push(p);
  }
  for (const p of v.p) {
    const sp = speaker(S, th, p);
    if (!sp || !sp.rec) continue;
    const n = nature(sp.rec);
    const e = sp.L.econ;
    if (p.k === 'crew') {
      reason(p, 'a', 'cause', clamp(0.25 + nature(m).sociability * 0.3 + (nature(m).kindness - 0.5) * 0.2, 0.1, 0.6), 'they\'ve shared every crust with us', { set: true });
      reason(p, 'b', 'law', clamp(0.12 + (1 - n.bravery) * 0.35, 0, 0.45), 'I don\'t want to hang', { set: true });
      continue;
    }
    const sore = { farm: 0.14, hearth: 0.06, guild: -0.16, watch: -0.16, town: 0 }[p.k];
    const hurt = S.facts.last('raid', 20, (f) => f.sid === p.sid) ? 0.22 : 0;
    reason(p, 'a', 'cause', clamp(0.16 + sore + (e.unrest || 0) * 0.14 + (kind ? 0.08 : -0.05) + (n.bravery - 0.5) * 0.2, 0.02, 0.6), (e.unrest || 0) > 0.6 ? 'they only take what the crown would have taken' : 'they\'ve never harmed anyone I know', { set: true });
    reason(p, 'b', 'law', clamp(0.14 + n.diligence * 0.16 + (p.k === 'watch' ? 0.14 : p.k === 'guild' ? 0.12 : 0) + hurt, 0, 0.7), hurt ? 'they came over our fence in the night, with torches' : p.k === 'guild' ? 'I\'ve lost two carts this season' : 'thieves are thieves', { set: true });
    if (songsIn(S, p.sid).some((q) => q.arc === 'outlaw' || q.arc === 'rising')) reason(p, 'a', 'song', 0.08, 'there\'s an old song, and it\'s on their side', { set: true });
    if (m.from === p.sid) reason(p, 'a', 'ours', 0.15, `${m.name.first}'s one of ours, whatever they've done`, { set: true });
    const t = ((hash4(th.seed, sp.rec.idx, 0x0b) % 1000) / 1000 - 0.5) * 0.4;
    if (Math.abs(t) > 0.1) reason(p, 'b', 'like', t, t > 0 ? `${firstName(cb)}'s doing their best` : `I'd sooner trust the outlaw than ${firstName(cb)}`, { own: true, set: true });
  }
  // Somebody in the town takes word to them.
  const kinOfOne = b.members.map((q) => q.from === s.id && L.npcs.find((r) => full(r) === full(q))).filter(Boolean).flatMap((r) => residents(L).filter((q) => q !== r && (q.household === r.household || (q.children || []).includes(r.idx) || (r.children || []).includes(q.idx))));
  const f = [...kinOfOne, ...residents(L).filter((r) => (r.age === 'elder' || single(L, r)) && !['mayor', 'guard', 'noble', 'priest'].includes(r.job)).sort((x, y) => nature(y).sociability + nature(y).bravery - nature(x).sociability - nature(x).bravery)]
    .find((r) => free(r) && r.idx !== law.idx && !v.p.some((p) => p.sid === s.id && p.idx === r.idx));
  if (f) {
    v.friend = f.idx;
    v.friendName = full(f);
  }
  tiesDay(S, th);
}

// ------------------------------------------------------------ day by day
function tick(th, S, rng) {
  const v = th.vars;
  const b = bandOf(S, th);
  if (!b) return;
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
    turn({ S, th, c, r, rng, L: capOf(S, th), band: b });
  }
  // The towns that are for them, they leave alone.
  b.friends = friendsOf(th);
  for (const id of [...v.facts]) {
    const f = S.facts.get(id);
    const w = f && f.secret && f.wit && layoutOf(S, f.wit.sid)?.npcs[f.wit.idx];
    if (w && alive(w) && rng.chance(0.05 + nature(w).kindness * 0.06 + nature(w).sociability * 0.05)) expose(S, th, f, `${full(w)} saw it`);
  }
  for (const { p, pid } of S.players()) {
    const s = S.game.world.ow.settlementAt(p.x, p.z);
    if ((s && s.id === v.cap) || homeOf(S, pid) === v.cap) hearOf(S, th, pid, `They talk of nobody but ${claimant(th, 'a').name} in ${townName(S, v.cap)}: outlaw, or better than that, depending on who you ask.`);
  }
}
const friendsOf = (th) => [...new Set(th.vars.p.filter((p) => !p.gone && ['town', 'farm'].includes(p.k) && stance(th, p).k === 'a').map((p) => p.sid).concat(th.vars.spared || []))];

function lost(th, S) {
  const s = town(S, th.vars.cap);
  const civ = civOfArc(S, th);
  if (!bandOf(S, th)) {
    S.end(th, 'outlaw_slain', `${claimant(th, 'a').name} is gone, and all who followed them. There's nobody out there now.`, { news: [th.vars.cap] });
    return true;
  }
  if (civ && !civ.merged && s.civ === civ && !s.deserted && capOf(S, th)) return false;
  S.end(th, 'cut_short', `${s.name} answers to somebody else now, and the watch have had to be told twice who pays them.`);
  return true;
}

// One of them gone from it: someone else has to.
function onesided(th, S) {
  const v = th.vars;
  const [a, b] = [claimant(th, 'a'), claimant(th, 'b')];
  const band = bandOf(S, th);
  if (a.out) {
    // (The next in the band, if there's enough of it left, and they've the
    // heart for it.)
    const m = band && band.members[0];
    if (m && band.members.length >= 3 && !v.again && a.out !== 'withdrew') {
      const was = a.name;
      v.again = 1;
      v.chief = m.id;
      Object.assign(a, { ref: R.bandit(band.id, m.id), name: full(m), claim: `who took it up after ${was}`, why: `they buried ${was.split(' ')[0]} under a hedge`, out: null, way: null, fails: 0 });
      th.cast.ca = a.ref;
      for (const p of v.p) reason(p, 'a', 'martyr', p.k === 'crew' ? 0.25 : 0.12, `they killed ${was.split(' ')[0]}`);
      S.note(th, `There's another at the head of them already: ${a.name}. There generally is.`, { news: [v.cap] });
      return false;
    }
    const others = band && band.members.length;
    S.end(th, 'outlaw_scattered', `Without ${a.name} they were only cold people in a wood. ${others ? 'Most of them have gone home, or somewhere like it.' : 'They\'re gone.'}`, { news: [v.cap] });
    if (band) S.sim.bandits.disband(band);
    return true;
  }
  if (b.out) {
    const L = capOf(S, th);
    const m = mayorOf(L);
    const next = free(m) && m.idx !== b.ref.idx ? m : residents(L).find((r) => free(r) && r.job === 'guard' && r.idx !== b.ref.idx);
    if (!next) {
      befriended(th, S);
      return true;
    }
    Object.assign(b, { ref: R.rec(v.cap, next.idx), name: full(next), claim: `who has it to deal with now, after ${b.name}`, out: null, way: null, fails: 0 });
    th.cast.cb = b.ref;
  }
  return false;
}

function askCrown(th, S) {
  const v = th.vars;
  const civ = civOfArc(S, th);
  const C = S.sim.crown && S.sim.crown.of(civ);
  if (!C || !C.holder) return false;
  const a = claimant(th, 'a');
  S.sim.crown.addItem(C, {
    key: `outlaw:${th.id}`, kind: 'petition', prio: 8, by: v.cap, title: `${a.name}, in the hills by ${townName(S, v.cap)}`,
    why: [`${claimant(th, 'b').name} asks for soldiers, to have done with ${a.name}. Some there would hide them.`, `The watch means to go up at noon on day ${Math.floor(v.gather / DAY)}, with or without them.`],
    opts: [{ label: 'Send soldiers', fx: { saga: [th.id, 'soldiers'] } }, { label: 'Offer a pardon', fx: { saga: [th.id, 'pardon'] } }, { label: 'Let the town see to it', fx: { saga: [th.id, 'leave'] } }],
  }, S.day);
  S.sim.crown.office.tell(C.holder.pid, `${townName(S, v.cap)} asks you for soldiers, against an outlaw called ${a.name} (N).`, '#ffb070');
  return true;
}
// (Round 154) Whoever governs the town, if they play: it's their watch, and
// their bread that's going up the hill.
function askHall(th, S) {
  const v = th.vars;
  const pid = hallPid(S, v.cap);
  if (!pid || pid === crownPid(S, civOfArc(S, th))) return;
  const a = claimant(th, 'a');
  S.sim.office.addItem(S.sim.office.of(v.cap), {
    key: `outlaw:${th.id}`, kind: 'petition', prio: 8, title: `${a.name}, in the hills`,
    why: [`${claimant(th, 'b').name} means to go up after them at noon on day ${Math.floor(v.gather / DAY)}. Some of your own people would hide them.`],
    opts: [{ label: 'Hire men to go with the watch (¤40)', fx: { saga: [th.id, 'hire'] } }, { label: 'Send up food, and a word of warning', fx: { saga: [th.id, 'warn'] } }, { label: 'Leave it to the watch', fx: {}, trivial: true }],
    until: v.gather - 30,
  }, S.day, S.now);
  S.sim.office.tell(pid, `The watch of ${townName(S, v.cap)} is going up into the hills after ${a.name}, and asks what you'd have them do (N).`, '#ffb070');
}
function hallWord(th, S, act, L, pid) {
  const v = th.vars;
  const a = claimant(th, 'a');
  if (act === 'hire') {
    if (L.econ.treasury < 40) return null;
    L.econ.treasury -= 40;
    v.troops = (v.troops || 0) + 3;
    S.note(th, `${townName(S, v.cap)} has hired three men to go up the hill with the watch. They're not from round here.`, { news: [v.cap], by: pid });
    return `hired men to go after ${a.name}`;
  }
  if (act !== 'warn') return null;
  for (const p of v.p) reason(p, 'a', 'hall', 0.16, 'even the hall feeds them');
  a.will = Math.max(0, a.will - 0.15);
  deed({ S, th, c: a }, 'sheltered', `${pid ? playerName(S.game, pid, S) : 'Somebody at the hall'} sent food and a warning up the hill to ${a.name}.`, { w: 3, secret: true, by: pid, wit: R.rec(v.cap, claimant(th, 'b').ref.idx) });
  return null;
}
function crownWord(th, S, act, civ, pid) {
  if (!['soldiers', 'pardon', 'leave'].includes(act)) return null;
  const who = pid ? playerName(S.game, pid, S) : th.vars.rulerName;
  if (act === 'pardon') pardoned(th, S, who, pid);
  else sendTroops(th, S, act === 'soldiers' ? 6 : 0);
  if (act === 'leave') S.note(th, `Word from the throne: ${townName(S, th.vars.cap)} must see to its own outlaws.`, { news: [th.vars.cap], by: pid });
  return { soldiers: `sent soldiers after ${claimant(th, 'a').name}`, pardon: `offered ${claimant(th, 'a').name} a pardon`, leave: 'left it to the town' }[act];
}
function pardoned(th, S, who, pid = null) {
  const v = th.vars;
  if (v.pardon) return;
  v.pardon = who;
  const f = deed({ S, th, c: claimant(th, 'b') }, 'pardon', `${who} gave out that any of them who came in, and took the realm's pay, would be forgiven.`, { w: 3, by: pid });
  for (const p of v.p) reason(p, 'b', 'pardon', p.k === 'crew' ? 0.34 : 0.12, p.k === 'crew' ? 'I\'d like to sleep in a bed again' : 'they offered them a fair way out', { fact: f.id });
  S.note(th, f.text, { news: [v.cap] });
}
function sendTroops(th, S, n) {
  const v = th.vars;
  const war = S.sim.war.warOf && S.sim.war.warOf(civOfArc(S, th));
  v.troops = war ? Math.floor(n / 2) : n;
  if (!n) return;
  S.note(th, war ? `${v.rulerName} has sent ${v.troops} soldiers to ${townName(S, v.cap)}. It's all that can be spared, with a war on.` : `${v.rulerName} has sent ${v.troops} soldiers to ${townName(S, v.cap)}, to finish it.`, { news: [v.cap] });
  for (const p of v.p) if (p.k === 'farm' || p.k === 'hearth') reason(p, 'a', 'soldiers', 0.12, 'there are soldiers eating in my kitchen');
}

// ------------------------------------------------------------ noon, in the hills
export function strength(th, S) {
  const v = th.vars;
  const b = bandOf(S, th);
  const n = count(th);
  const share = (n.by.a || 0) / Math.max(1, n.total);
  const hid = v.p.filter((p) => ['farm', 'hearth', 'town'].includes(p.k) && !p.gone && stance(th, p).k === 'a').length;
  return { a: b.members.length * 1.15 + hid * 0.9 + 1, b: watchOf(S, th).length * 0.8 + (v.troops || 0) * 1.2 + (v.told ? 3 : 0) + 1, share, hid };
}

function decide(th, S, rng) {
  if (th.done || th.node !== 'standoff' || lost(th, S) || onesided(th, S)) return;
  const v = th.vars;
  const L = capOf(S, th);
  const b = bandOf(S, th);
  const a = claimant(th, 'a');
  const m = recOfClaimant(S, a);
  const q = strength(th, S);
  const crew = v.p.find((p) => p.k === 'crew' && !p.gone);
  const cs = crew ? stance(th, crew) : { k: 'a', margin: 1 };
  const mine = giving(m);
  // Sold.
  if (cs.k === 'b' && !v.pardon && rng.chance(0.85)) {
    const who = speaker(S, th, crew);
    deed({ S, th, c: claimant(th, 'b') }, 'sold', `${who ? who.name : 'One of their own'} sold ${a.name} to the watch.`, { w: 5 });
    S.note(th, `There was no need for the soldiers. ${who ? who.name : 'One of the band'} came down the hill alone in the night, and knocked at the watch-house, and asked first about the money.`, { news: [v.cap] });
    return hanged(th, S, m, 'outlaw_sold');
  }
  // In from the cold.
  if (v.pardon) {
    const tired = (cs.k === 'b' ? 0.4 : cs.k === null ? 0.2 : -0.1) + (1 - a.will) * 0.4 + nature(m).kindness * 0.35 + (v.tired ? 0.35 : 0) + (q.b > q.a ? 0.15 : 0) - (q.share > 0.6 ? 0.2 : 0);
    if (rng.chance(clamp(tired, 0.05, 0.95))) return comeIn(th, S, rng);
    S.note(th, `The pardon was read out at the edge of the trees, twice. ${a.name} sent back a loaf, with their thanks.`);
  }
  if (q.share >= 0.5) {
    // The town's gate, opened from inside.
    if (!v.seat && (v.urged || !mine || (L.econ.unrest || 0) > 1.2 || hash4(th.seed, 0x7a) % 100 < 35) && b.members.length >= 4 && q.a > q.b * 0.7 && stance(th, v.p.find((p) => p.k === 'farm') || { why: [] }).k === 'a') return takeTown(th, S, rng, m);
    if (q.share >= 0.55 && q.hid >= (mine ? 2 : 3)) return befriended(th, S);
  }
  // Up the hill.
  const won = rng.chance(clamp(q.a / (q.a + q.b), 0.1, 0.9));
  const fell = Math.min(b.members.length - 1, rng.int(1, won ? 1 : 3));
  if (fell > 0) b.members.splice(1, fell);
  const f = deed({ S, th, c: a }, 'blood', `There was fighting in the hills by ${L.settlement.name}. ${fell + (won ? 2 : 0)} didn't come down again.`, { w: 5 });
  v.because = [f.id];
  if (won) {
    for (const p of v.p) if (p.k === 'town' || p.k === 'guild') reason(p, 'a', 'beat', 0.2, 'they beat the realm\'s own soldiers');
    b.friends = [...new Set([v.cap, ...v.p.filter((p) => p.k === 'town' && !p.gone).map((p) => p.sid)])];
    let paid = 0;
    for (const sid of b.friends) {
      const T = layoutOf(S, sid);
      if (!T || !T.econ) continue;
      const n = Math.min(35, Math.floor(T.econ.treasury * 0.12));
      T.econ.treasury -= n;
      T.econ.bounties = (T.econ.bounties || []).filter((o) => o.band !== b.id);
      paid += n;
      ledger(T, S.day, `${T.settlement.name} pays ${a.name} to be let alone now. It's put down in the books as "roads".`);
    }
    b.loot += paid;
    b.tribute = { sids: b.friends.slice(), until: S.day + 40 };
    for (let i = 0; i < 2 && b.members.length < 9; i++) b.members.push(S.sim.bandits.outlaw(rng, L.settlement.style));
    return void S.end(th, 'outlaw_feared', `The soldiers went up at noon, and came down at a run. ${mine ? `${a.name} sent their boots after them.` : `${a.name} sent a bill.`} The towns about pay to be let alone now, and the carts go through.`, { news: [v.cap, ...b.friends] });
  }
  if (rng.chance(q.hid >= 2 || cs.margin > 0.6 ? 0.35 : 0.65)) return hanged(th, S, m, 'outlaw_hanged');
  S.end(th, 'outlaw_scattered', `They found the fire still warm, and six blankets, and a chessboard with a game half played. ${a.name} went over the hill with ${b.members.length > 2 ? 'a few of them' : 'one other'}, and hasn't been seen since.`, { news: [v.cap] });
  S.sim.bandits.disband(b);
}

function hanged(th, S, m, how) {
  const v = th.vars;
  const L = capOf(S, th);
  const a = claimant(th, 'a');
  const b = bandOf(S, th);
  const lb = claimant(th, 'b');
  S.facts.add({ k: 'hanged', w: 5, sid: v.cap, civs: [v.civ], who: [a.ref], because: [v.facts[v.facts.length - 1]], text: `${a.name}, the outlaw, was hanged in ${L.settlement.name}.` });
  // (Someone's child, somewhere.)
  const H = m && m.from !== undefined ? layoutOf(S, m.from) : null;
  const r = H && H.npcs.find((q) => full(q) === full(m));
  if (r) grudge(S, H, r, { ...lb.ref, name: lb.name }, 'hanged');
  const loved = count(th).by.a > count(th).total * 0.4;
  if (loved) L.econ.unrest = Math.min(3, (L.econ.unrest || 0) + 0.5);
  S.end(th, how, `They hanged ${a.name} in ${L.settlement.name} at first light, to have it over before people were up. ${loved ? 'People stood in their doorways in their nightshirts and watched them go through.' : 'There was some cheering, and then it was market day.'}`, { news: [v.cap, ...v.p.filter((p) => p.k === 'town').map((p) => p.sid)] });
  S.sim.bandits.wipedOut(b, S.day, how === 'outlaw_sold' ? 'one of their own' : `the watch of ${L.settlement.name}`, { t: 'town', sid: v.cap });
}

// A band member made one of the town's people.
function settle(S, L, m, job) {
  const own = m.from === L.settlement.id ? residents(L).find((q) => (q.parents || []).some((i) => L.npcs[i] && full(L.npcs[i]) === full(m))) : null;
  return newcomer(S.sim, L, { name: { first: m.name.first, last: m.name.last }, look: { hair: m.look.hair, skin: m.look.skin }, personality: m.personality, traits: m.traits, job, kin: own || undefined, why: 'came in from the hills' });
}

function comeIn(th, S, rng) {
  const v = th.vars;
  const L = capOf(S, th);
  const a = claimant(th, 'a');
  const b = bandOf(S, th);
  const n = b.members.length;
  for (const m of b.members.slice(0, 3)) settle(S, L, m, 'guard');
  L.econ.treasury += Math.min(60, Math.floor(b.loot * 0.5));
  L.econ.unrest = (L.econ.unrest || 0) * 0.6;
  v.won = null;
  const f = deed({ S, th, c: claimant(th, 'b') }, 'came_in', `${a.name} came in from the hills, and was pardoned by ${v.pardon}.`, { w: 5 });
  void f;
  void rng;
  S.end(th, 'outlaw_pardoned', `They came down at noon with their hands held out from their sides, ${n} of them, thinner than anyone had thought. ${v.pardon} kept their word. ${a.name} has a spear from the watch-house now, and a bed, and says the bed's too soft.`, { news: [v.cap] });
  S.sim.bandits.disband(b);
}

function befriended(th, S) {
  const v = th.vars;
  const L = capOf(S, th);
  const a = claimant(th, 'a');
  const b = bandOf(S, th);
  b.friends = [...new Set([v.cap, ...friendsOf(th)])];
  for (const sid of b.friends) {
    const T = layoutOf(S, sid);
    if (T && T.econ) T.econ.bounties = (T.econ.bounties || []).filter((o) => o.band !== b.id);
  }
  L.econ.unrest = (L.econ.unrest || 0) * 0.5;
  deed({ S, th, c: a }, 'sheltered', `${L.settlement.name} hid ${a.name} from the realm's own soldiers.`, { w: 5 });
  S.end(th, 'outlaw_friend', `The soldiers knocked at every door in ${L.settlement.name}. Nobody had seen anybody. A child said that ${firstName(a)} was in the cupboard, and everyone laughed very hard. They've gone home now. ${a.name} takes nothing from ${b.friends.length > 1 ? 'these towns' : 'this town'} any more, and there's been a brace of rabbits on the widow's step.`, { news: [v.cap] });
}

function takeTown(th, S, rng, m) {
  const v = th.vars;
  const L = capOf(S, th);
  const s = L.settlement;
  const old = s.civ;
  const a = claimant(th, 'a');
  const b = bandOf(S, th);
  const lb = claimant(th, 'b');
  const got = S.sim.realms.secede(L, S.day, rng, null);
  if (!got) return befriended(th, S);
  // (Round 154: and whoever governed it, playing, is on the wrong side of it.)
  if (hallPid(S, s.id)) S.sim.office.unseat(L, `${a.name} came in by the gate`, S.day);
  const f = deed({ S, th, c: a }, 'won', `${s.name} opened its gate to ${a.name}, and shut it again behind them.`, { w: 7, because: [v.facts[0]] });
  f.civs = [old.id, got.civ.id];
  const r = settle(S, L, m, 'laborer');
  for (const q of b.members.slice(1, 4)) settle(S, L, q, 'guard');
  L.econ.treasury += b.loot;
  S.sim.realms.crown(got.civ, L, r, S.day, null, { arc: th.id, because: [f.id] });
  a.ref = R.rec(s.id, r.idx);
  th.cast.ca = a.ref;
  v.won = 'a';
  v.reigns = got.civ.id;
  const rb = recOfClaimant(S, lb);
  if (rb && nature(rb).kindness < 0.6) castOut(S, th, lb, 'standing with the crown');
  S.note(th, `Somebody lifted the bar of the gate in ${s.name} at noon, while the soldiers were still up in the hills looking. ${a.name} walked in along the main street, and people came out to look, and then to walk with them. ${lb.name} ${rb && nature(rb).kindness >= 0.6 ? 'handed over the keys' : 'went out by the back'}.`, { news: [v.cap, ...S.sim.realms.members(old).map((q) => q.id)] });
  S.go(th, 'aftermath');
  S.sim.bandits.disband(b);
}

// ------------------------------------------------------------ the story itself
motif({
  id: 'outlaw',
  family: 'bandits',
  max: 2,
  tone: 'hard',
  key: (o) => `outlaw:${o.vars.band}`,
  title: (th, S) => {
    const b = bandOf(S, th);
    const m = b && b.members.find((q) => q.id === th.vars.chief);
    return m ? `${full(m)} of the Hills` : 'The Outlaw';
  },
  crownWord,
  hallWord,
  scan(S, rng) {
    if (!stageFree(S)) return null;
    // (Round 154: from 0.35; they hardly ever came to anything.)
    if (!rng.chance(0.7)) return null;
    for (const b of rng.shuffle(S.sim.bandits.live())) {
      const age = S.day - b.since;
      const hard = laidTowns(S).some((L) => L.econ && Math.hypot(L.settlement.cx - (b.camp?.x || 0) / 64, L.settlement.cz - (b.camp?.z || 0) / 36) < 12 && ((L.econ.unrest || 0) > 0.6 || (L.econ.famineDays || 0) > 0));
      if (age < 4 || (b.friends && b.friends.length) || !rng.chance(0.2 + Math.min(0.2, age * 0.01) + (hard ? 0.25 : 0) + (b.members.some((m) => m.why) ? 0.2 : 0))) continue;
      const o = composeOutlaw(S, b);
      if (o) return o;
    }
    return null;
  },
  nodes: {
    brewing: {
      fade: 16,
      enter(th, S) {
        const v = th.vars;
        setOut(th, S);
        const [a, c] = v.c;
        const f = S.facts.add({ k: 'outlaw', w: 5, sid: v.cap, civs: [v.civ], who: [a.ref], text: `People round ${townName(S, v.cap)} began to talk of an outlaw called ${a.name}.` });
        v.facts.push(f.id);
        S.note(th, `There's a name for whoever's out in the hills by ${townName(S, v.cap)}: ${a.name}, ${a.claim}. ${c.name} has said they'll be in a cell by the end of the week.`, { news: [v.cap, ...v.p.filter((p) => p.k === 'town').map((p) => p.sid)] });
        S.emit('arc_crisis', { sid: v.cap, civ: v.civ });
      },
      day(th, S, rng) {
        if (lost(th, S) || onesided(th, S)) return;
        tick(th, S, rng);
        if (th.done || onesided(th, S)) return;
        const days = (S.now - th.nodeAt) / DAY;
        const n = count(th);
        if (days >= 4 && ((n.by.a || 0) + (n.by.b || 0) >= n.total * 0.75 || days >= 7)) S.go(th, 'standoff');
      },
    },
    // Soldiers asked for, and a day they'll be there by.
    standoff: {
      fade: 9,
      enter(th, S) {
        const v = th.vars;
        const [a, b] = v.c;
        const L = capOf(S, th);
        v.gather = (S.day + 3) * DAY + NOON;
        S.note(th, `${b.name} has sent to the capital for soldiers. On day ${S.day + 3}, at noon, they mean to go up into the hills by ${townName(S, v.cap)}, and not come down without ${a.name}.`, { news: [v.cap] });
        for (const pid of Object.keys(v.known)) S.tell(pid, `They're going up into the hills after ${a.name} at noon on day ${S.day + 3}.`, '#ffb070');
        if (!askCrown(th, S)) v.sending = 1;
        askHall(th, S);
        const f = L.npcs[v.friend];
        if (!f || !alive(f)) return;
        const giver = R.rec(v.cap, f.idx);
        S.post(th, {
          role: 'supper', kind: 'fetch', title: `Bread, to be left by the stile outside ${townName(S, v.cap)}`, sid: v.cap, giver, item: 'bread', n: 6, days: 3, at: townMid(L.settlement), r: 60, hand: 'auto', board: false,
          pitch: 'I bake too much. I always bake too much. And what\'s left I put out by the stile, for the birds. ...Six loaves more would do it. They\'re very hungry birds.', reward: { coins: 4, from: giver, rep: 15, renown: v.cap, renownPts: 2, renownWhy: 'a kindness to the birds', under: 1 },
        });
        if (v.ruler && !v.pardon && !(S.sim.crown && S.sim.crown.ruled(civOfArc(S, th)))) {
          const T = layoutOf(S, v.ruler.sid);
          const ruler = S.sim.realms.ruler(civOfArc(S, th));
          if (T && ruler) {
            const note = S.writeNote(th, 'letter', `TO ${v.rulerName.toUpperCase()}`, [`${a.name} has never harmed a soul in ${townName(S, v.cap)}.`, '', 'If there was a way in from the cold, they\'d take it. We\'d all of us stand surety.', '', 'Forty-one names, and some crosses.']);
            S.post(th, {
              role: 'plea', kind: 'deliver', title: `Carry a plea for ${a.name} to ${v.rulerName}`, sid: v.cap, giver, target: R.rec(v.ruler.sid, ruler.idx), item: note, n: 1, at: townMid(T.settlement), r: 40, days: 3, hand: 'auto', board: false,
              pitch: `There's a paper going round, and I've got it. Everybody's put their name to it who can write one. It ought to go to ${v.rulerName}. It ought to go before noon that day.`, reward: { coins: 8, from: giver, rep: 15, renown: v.cap, renownPts: 5, renownWhy: 'carrying the town\'s plea', fame: 2 },
            });
          }
        }
      },
      hour(th, S, rng) {
        if (S.now >= th.vars.gather) decide(th, S, rng);
      },
      day(th, S, rng) {
        const v = th.vars;
        if (lost(th, S) || onesided(th, S)) return;
        if (S.now >= v.gather) return void decide(th, S, rng);
        tick(th, S, rng);
        const left = Math.floor(v.gather / DAY) - S.day;
        if (v.sending && left <= 1 && v.troops === undefined) sendTroops(th, S, 3 + rng.int(0, 4));
      },
    },
    // An outlaw with a town to run.
    aftermath: {
      fade: 12,
      day(th, S) {
        const v = th.vars;
        if ((S.now - th.nodeAt) / DAY < 4) return;
        const a = claimant(th, 'a');
        const r = recOfClaimant(S, a);
        const s = town(S, v.cap);
        const civ = s.civ;
        if (!r || !civ || civ.id !== v.reigns || S.sim.realms.ruler(civ) !== r) return void S.end(th, 'outlaw_king', `${a.name} didn't have ${s.name} long. They've kept the chair they sat in, though, and people are shown it.`, { news: [v.cap] });
        if (!giving(r)) {
          capOf(S, th).econ.unrest = 0.7;
          S.sim.realms.realm(civ).share = Math.max(S.sim.realms.realm(civ).share, 0.13);
          return void S.end(th, 'outlaw_king', `${a.name} has a tax on carts now, and a guard to collect it. Someone asked what the difference was. They're thinking of asking again, from the hills.`, { news: [v.cap] });
        }
        S.end(th, 'outlaw_king', `${a.name} rules in ${s.name}, and can't be got to sit with their back to a door. There's bread on the steps of the hall, every morning, and the baker says it's nothing to do with the bakery.`, { news: [v.cap] });
      },
    },
  },
  on: {
    bandit_down(th, ev, S) {
      const v = th.vars;
      if (ev.band !== v.band || th.node === 'aftermath') return;
      const a = claimant(th, 'a');
      const by = ev.by && ev.by.t === 'pl' ? ev.by.pid : null;
      if (by) S.touch(th, by);
      if (ev.member === v.chief || !recOfClaimant(S, a)) {
        if (a.out) return;
        const f = deed({ S, th, c: a }, 'claimant_dead', `${a.name}, the outlaw, was killed${by ? ` by ${playerName(S.game, by, S)}` : ''}.`, { w: 5, by });
        drop(S, th, a, 'dead', f.text);
        onesided(th, S);
        return;
      }
      for (const p of v.p) if (p.k === 'crew') reason(p, 'b', 'patrol', 0.2, 'they\'re picking us off, one by one');
    },
    band_gone(th, ev, S) {
      if (ev.band !== th.vars.band || th.node === 'aftermath' || ev.quiet) return;
      S.end(th, 'outlaw_slain', `${claimant(th, 'a').name} is dead, and the rest of them${ev.byName ? `. It was ${ev.byName} who did it` : ''}. ${count(th).by.a > count(th).total * 0.4 ? 'There\'s no thanks for it in the kitchens.' : 'The carts went out this morning with nobody walking beside them.'}`, { news: [th.vars.cap] });
    },
    npc_died(th, ev, S) {
      const c = running(th).find((q) => q.k === 'b' && q.ref.sid === ev.who.sid && q.ref.idx === ev.who.idx);
      if (!c || th.node === 'aftermath') return;
      drop(S, th, c, 'dead', `${c.name} is dead, with ${claimant(th, 'a').name} still out in the hills. Some say the one had to do with the other.`);
    },
    robbery(th, ev, S) {
      if (ev.band !== th.vars.band) return;
      for (const p of th.vars.p) if (p.sid === ev.sid && p.k === 'guild') reason(p, 'b', 'robbed', 0.16, 'they robbed one of ours, on the open road');
    },
    raid(th, ev, S) {
      if (ev.band !== th.vars.band) return;
      const hit = th.vars.p.filter((p) => p.sid === ev.sid && p.k !== 'crew');
      for (const p of hit) reason(p, 'b', 'raid', 0.4, 'they came over our fence in the night, with torches');
      if (hit.length) S.note(th, `${claimant(th, 'a').name}'s people raided ${townName(S, ev.sid)}. There are fewer there who'll hear a good word of them.`);
    },
  },
  // (Arcs meet.)
  meets: [
    { m: 'rising', when: (a, b) => a.node !== 'aftermath' && a.vars.cap === b.vars.cap && ['brewing', 'standoff'].includes(b.node) && (count(a).by.a || 0) >= count(a).total * 0.4,
      then(a, b, S) {
        const n = claimant(a, 'a').name;
        for (const p of b.vars.p) reason(p, 'a', 'outlaw', p.k === 'watch' || p.k === 'guild' ? -0.1 : 0.18, p.k === 'watch' || p.k === 'guild' ? 'there are outlaws in it now' : `${n} would stand with us`);
        for (const t of [a, b]) S.note(t, `${n} has sent down word from the hills to ${claimant(b, 'a').name}: when it comes to it, they'll be there.`, { news: [a.vars.cap] });
      } },
    { m: 'conquest', when: (a, b) => a.node !== 'aftermath' && b.node === 'war' && [b.vars.civ, b.vars.foe].includes(a.vars.civ),
      then(a, b, S) {
        for (const p of a.vars.p) reason(p, 'a', 'war', p.k === 'crew' ? 0.15 : 0.08, p.k === 'crew' ? 'the soldiers are all at the border' : 'the soldiers are all at the border, and somebody has to mind the road');
        S.note(a, `The soldiers have gone to the war. The hills by ${townName(S, a.vars.cap)} are ${claimant(a, 'a').name}'s, for now.`);
      } },
  ],
  tasks: {
    supper: {
      yes: 'For the birds. Right.',
      npcs: {},
      done(th, t, by, S) {
        for (const p of th.vars.p) if (p.k === 'crew') reason(p, 'a', 'supper', 0.24, 'there was bread by the stile');
        const b = bandOf(S, th);
        if (b) for (const m of b.members) m.hp = m.maxHp;
        S.note(th, `Somebody left six loaves by the stile outside ${townName(S, th.vars.cap)}. By morning there weren't any.`, { by: by && by.t === 'pl' ? by.pid : null });
      },
      how: () => 'Bake, buy or find six loaves of bread, and bring them to the one who asked.',
      thanks: () => ['Bless you. The birds\'ll be so pleased.'],
    },
    plea: {
      yes: 'I\'ll put it in their hand.',
      no: 'Not me.',
      npcs: { adv: 0.4 },
      accepted: (th, t, who, S) => {
        if (who.t === 'pl') S.give(who.pid, t.item, 1);
      },
      npcTry(th, t, who, S, rng) {
        if (rng.chance(0.5)) S.complete(t, who);
      },
      done(th, t, by, S) {
        const r = S.sim.realms.ruler(civOfArc(S, th));
        const n = r ? nature(r) : { kindness: 0.5, temper: 0.5 };
        const pid = by && by.t === 'pl' ? by.pid : null;
        if (S.rng(th, 0x91ea).chance(clamp(0.4 + (n.kindness - n.temper) * 0.6 + (pid ? 0.15 : 0), 0.1, 0.92))) pardoned(th, S, th.vars.rulerName, pid);
        else S.note(th, `${th.vars.rulerName} read the plea from ${townName(S, th.vars.cap)} to the end, and asked who'd taught them all to write.`, { by: pid });
      },
      thanks: () => ['Forty-one names? ...This one\'s drawn a chicken. Leave it with me.'],
      how: (th, t, S) => `Take it to ${th.vars.rulerName}, in ${townName(S, th.vars.ruler.sid)}, before noon on day ${Math.floor((th.vars.gather || 0) / DAY)}.`,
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
  const a = claimant(th, 'a');
  const b = claimant(th, 'b');
  if (sid === v.cap && r.idx === b.ref.idx) return [{ id: 'sgo_law', arg: T, label: `What will you do about ${a.name}?` }];
  if (sid === v.cap && r.idx === v.friend && (v.found || {})[pid]) return [{ id: 'sgo_friend', arg: T, label: `I'd like to get word to ${firstName(a)}.` }];
  const i = powerOfNpc(S, th, npc);
  if (i >= 0) return [{ id: 'sgs_power', arg: `${T}:${i}`, label: `What do you make of ${a.name}?` }];
  const out = [];
  if (sid === v.cap || v.p.some((p) => p.k === 'town' && p.sid === sid)) out.push({ id: 'sgo_ask', arg: T, label: `Who's this ${a.name}?` });
  if (v.facts.some((id) => saw(S, id, r.idx, sid, pid))) out.push({ id: 'sgo_saw', arg: T, label: 'You look as if you\'ve something on your mind.' });
  return out;
}
const saw = (S, id, idx, sid, pid) => {
  const f = S.facts.get(id);
  return !!f && !!f.secret && !!f.wit && f.wit.idx === idx && f.wit.sid === sid && !S.facts.knows(f, pid);
};

function respond(th, npc, pid, id, arg, S) {
  const v = th.vars;
  const T = tid(th);
  const [, x] = String(arg).split(':');
  const r = npc.rec;
  if (!r) return null;
  if (th.done || !['brewing', 'standoff'].includes(th.node)) return { lines: ['You\'re a bit late, that\'s done with.'] };
  const L = capOf(S, th);
  const band = bandOf(S, th);
  const [a, b] = [claimant(th, 'a'), claimant(th, 'b')];
  if (!band) return { lines: ['Gone, they say. All of them.'] };
  hearOf(S, th, pid);
  const Kn = known(th, pid);
  const once = (k) => {
    if ((v.asked ||= {})[`${pid}:${k}`] === S.day) return false;
    v.asked[`${pid}:${k}`] = S.day;
    return true;
  };
  if (id.startsWith('sgs_')) return arcRespond(th, npc, pid, id, arg, S);
  switch (id) {
    case 'sgo_ask': {
      Kn.c.a ||= 1;
      Kn.c.b ||= 1;
      const here = v.p.find((p) => (p.k === 'farm' || p.k === 'town') && p.sid === L0sid(npc));
      const s = here && stance(th, here);
      const lines = [`${a.name}: ${a.claim}.`, s && s.k === 'a' ? 'I wouldn\'t know anything about it. Nobody here would. You might remember that, if anyone asks.' : s && s.k === 'b' ? 'A thief\'s a thief. They had my good kettle.' : 'I\'ve heard they gave a man his own purse back. I\'ve heard they cut off his thumbs. I expect it was a different man.'];
      if (v.pardon) lines.push('There\'s a pardon out for them, if they\'ll come in. I wonder would you, if you were them.');
      if (th.node === 'standoff') lines.push(`The soldiers go up at noon on day ${Math.floor(v.gather / DAY)}.`);
      return { lines, choices: [...[a, b].map((c) => ({ id: 'sgo_who', arg: `${T}:${c.k}`, label: `What's ${firstName(c)} like?` })), ...(v.friend !== undefined && !(v.found || {})[pid] ? [{ id: 'sgo_find', arg: T, label: 'If someone wanted to get word to them...?' }] : [])], back: 'I never asked.' };
    }
    case 'sgo_who': {
      const c = claimant(th, x);
      if (!c) return null;
      Kn.c[c.k] = 2;
      return { lines: [`${c.name}? ${cap(c.claim)}.`, c.way ? `${c.k === 'a' && c.way === 'steel' ? 'They\'re quick with a blade, they say, and quicker to laugh' : `${firstName(c)} ${WAYS[c.way].text}, from what I hear`}.` : 'Nobody\'s sure what they mean to do.', `They say ${c.why}.`] };
    }
    case 'sgo_find': {
      if (!once(`find${r.idx}`)) return { lines: ['I said I didn\'t know.'] };
      S.touch(th, pid);
      if (r.idx !== v.friend && !persuade(S, npc, S.rng(th, r.idx + S.day), 0.45 + (nature(r).sociability - 0.5) * 0.3, 0.05)) return { lines: ['Someone would be a fool, then. Good day.'] };
      (v.found ||= {})[pid] = 1;
      return { lines: r.idx === v.friend ? ['...Keep your voice down. You\'d want to talk to me.'] : [`...${v.friendName} bakes a great deal of bread, for one person. Don't say I told you.`] };
    }
    case 'sgo_friend': {
      v.p.forEach((p, i) => p.k === 'crew' && learn(S, th, pid, i));
      const lines = ['I don\'t know who you mean. ...But if I did, I could leave a note under a stone.', stance(th, v.p.find((p) => p.k === 'crew') || { why: [] }).k === 'b' ? 'It isn\'t good, up there. They\'ve stopped singing. I don\'t like how one or two of them looked at me.' : `${firstName(a)}'s well. They ask after everybody.`];
      const choices = [];
      if (!(v.pledged || {})[pid]) choices.push({ id: 'sgo_with', arg: T, label: 'Tell them they\'ve a friend in me.' });
      if (!v.fedBy && purse(S, pid) >= 40) choices.push({ id: 'sgo_coin', arg: T, label: 'Give them this. Say it\'s for whoever\'s hungry. (¤40)' });
      if (!(v.spared || []).includes(v.cap)) choices.push({ id: 'sgo_spare', arg: T, label: `Ask them to leave ${townName(S, v.cap)} be.` });
      if (!v.tired) choices.push({ id: 'sgo_rest', arg: T, label: v.pardon ? 'Tell them to take the pardon.' : 'Ask if they\'d come in, if they were let.' });
      if (!v.seat && !v.urged) choices.push({ id: 'sgo_urge', arg: T, label: `Ask why they don't just take ${townName(S, v.cap)}.` });
      return { lines, choices, back: 'It was nice bread.' };
    }
    case 'sgo_with': {
      (v.pledged ||= {})[pid] = 'a';
      S.touch(th, pid);
      S.person(pid).under += 1;
      // (Safe among them, while it lasts.)
      S.person(pid).truce[band.id] = Math.max(S.person(pid).truce[band.id] || 0, S.now + 8 * DAY);
      for (const p of v.p) if (p.k === 'crew') reason(p, 'a', 'friend', 0.12, 'there are people down there who\'d help us');
      const hs = hinges(th);
      for (const i of hs) learn(S, th, pid, i);
      return { lines: ['I\'ll tell them. They\'ll know your face: nobody up there will lift a hand to you.', hs.length ? `It turns on ${hs.map((i) => powerName(S, v.p[i])).join(' and ')}, if you ask me.` : 'I think it\'s been settled for a while who\'s for them, and who isn\'t.'] };
    }
    case 'sgo_coin': {
      if (purse(S, pid) < 40 || v.fedBy) return { lines: ['Keep it. They\'ve had some luck lately.'] };
      S.asPid(pid, (q) => removeItem(q.inv, 'coin', 40));
      v.fedBy = pid;
      band.loot += 40;
      S.touch(th, pid);
      for (const p of v.p) if (['crew', 'hearth', 'farm'].includes(p.k)) reason(p, 'a', 'share', 0.2, p.k === 'crew' ? 'somebody sent us money, and asked for nothing' : 'there were coins on the doorstep');
      S.note(th, `Money's come up the hill to ${a.name} from somebody in ${townName(S, v.cap)}, and gone down again by night to a good many doorsteps.`, { by: pid });
      return { lines: ['Forty. ...You\'ll not see where it goes. But if you\'re up early you might see who\'s smiling.'] };
    }
    case 'sgo_spare': {
      if (!once('spare')) return { lines: ['I\'ve asked. There\'s no stone been turned over yet.'] };
      S.touch(th, pid);
      if (!giving(recOfClaimant(S, a) || band.members[0]) && !S.rng(th, S.day + 0x5a).chance(0.45)) return { lines: ['I had an answer. It was a picture of a cart, with an arrow through it. I don\'t think it was a yes.'] };
      (v.spared ||= []).push(v.cap);
      band.friends = friendsOf(th);
      for (const p of v.p) if (p.sid === v.cap && p.k !== 'crew') reason(p, 'a', 'spared', 0.2, 'they\'ve let us be, and they needn\'t have');
      S.note(th, `Nothing's been taken from ${townName(S, v.cap)} since word went up the hill. Nobody will say who sent it.`, { news: [v.cap], by: pid });
      return { lines: ['There was an answer under the stone this morning. "Never again from there," it says. And there\'s a flower with it. Well.'] };
    }
    case 'sgo_rest': {
      if (!once('rest')) return { lines: ['Give them a day to think.'] };
      S.touch(th, pid);
      if (!persuade(S, npc, S.rng(th, S.day + 0x7e), 0.35, a.will * 0.25)) return { lines: ['They laughed, I\'m told. And then they were quiet for a long time.'] };
      v.tired = pid;
      a.will = Math.max(0, a.will - 0.25);
      return { lines: [v.pardon ? 'They\'ve asked what the beds are like. I think that\'s a yes.' : 'If they were let, they said. If somebody would say it out loud. You\'d have to ask whoever says such things.'] };
    }
    case 'sgo_urge':
      v.urged = pid;
      S.touch(th, pid);
      a.will = Math.min(1, a.will + 0.15);
      return { lines: [`Take it? Take ${townName(S, v.cap)}? ...`, 'I\'ll put that under the stone. I don\'t say what they\'ll do with it.'] };
    case 'sgo_law': {
      const lines = [nature(r).kindness > 0.55 ? 'I\'d sooner not hang anybody. I\'ve said so. But I\'ve had carts stopped, and people look at me.' : 'Have them. That\'s what I\'ll do about them.', th.node === 'standoff' ? `Noon, on day ${Math.floor(v.gather / DAY)}.${v.troops ? ` I've ${v.troops} soldiers, and the watch.` : ''}` : 'I\'ve knocked on every door here twice. You\'d think I\'d asked them for money.'];
      const choices = [];
      if (!(v.pledged || {})[pid]) choices.push({ id: 'sgo_help', arg: T, label: 'I\'ll help you, if I can.' });
      if (!v.pardon) choices.push({ id: 'sgo_plead', arg: T, label: 'Offer them a pardon. They\'d come in.' });
      if (band.known && !v.told) choices.push({ id: 'sgo_tell', arg: T, label: 'I know where they\'re camped.' });
      if ((v.found || {})[pid] && !v.named) choices.push({ id: 'sgo_name', arg: T, label: `${v.friendName} takes word to them.` });
      return { lines, choices, back: 'I\'ll keep my eyes open.' };
    }
    case 'sgo_help':
      (v.pledged ||= {})[pid] = 'b';
      S.touch(th, pid);
      repWith(S, L, r, 12);
      for (const i of hinges(th)) learn(S, th, pid, i);
      return { lines: ['Then talk to people. They won\'t talk to me. If you find out where they sleep, or who feeds them, I\'d be obliged.'] };
    case 'sgo_plead': {
      if (!once('plead')) return { lines: ['I heard you the first time.'] };
      S.touch(th, pid);
      if (!persuade(S, npc, S.rng(th, S.day + 0x9d), 0.32 + (nature(r).kindness - 0.5) * 0.7, 0.05)) return { lines: ['And what do I tell the ones who paid for the carts? No.'] };
      pardoned(th, S, b.name, pid);
      return { lines: ['...The watch is short of people who know the hills. I\'d want them where I could see them. All right. I\'ll have it read out.'] };
    }
    case 'sgo_tell':
      v.told = pid;
      S.touch(th, pid);
      repWith(S, L, r, 18);
      for (const p of v.p) if (p.k === 'crew') reason(p, 'b', 'found', 0.2, 'they know where we sleep');
      S.give(pid, 'coin', 25);
      S.note(th, `The watch in ${townName(S, v.cap)} knows where ${a.name} sleeps now. Somebody told them.`, { by: pid });
      return { lines: ['Show me. ...By the stream. I walked past that! I stopped there and ate my lunch!', 'Here. It isn\'t much. I\'d take it, and not talk about it.'] };
    case 'sgo_name': {
      v.named = pid;
      S.touch(th, pid);
      const f = L.npcs[v.friend];
      if (f) repWith(S, L, f, -40);
      for (const p of v.p) {
        if (p.k === 'crew') reason(p, 'b', 'cut_off', 0.25, 'nobody comes to the stile any more');
        if (p.k === 'hearth' || p.k === 'farm') reason(p, 'b', 'informer', -0.22, 'they turned out a neighbour\'s flour bins, on some stranger\'s word');
      }
      for (const t of S.tasksOf(th)) if (t.status === 'open') S.closeTask(t, 'void');
      S.note(th, `The watch went to see ${v.friendName}, and turned out the flour bins. There's no more bread by the stile.`, { news: [v.cap], by: pid });
      return { lines: [`*${v.friendName}*? I've had supper there. ...Thank you. I think.`] };
    }
    case 'sgo_saw': {
      const f = v.facts.map((q) => S.facts.get(q)).find((q) => q && saw(S, q.id, r.idx, L0sid(npc), pid));
      if (!f) return { lines: ['Me? No.'] };
      if (!once(`w${r.idx}`)) return { lines: ['I said it was nothing.'] };
      if (!persuade(S, npc, S.rng(th, r.idx + S.day), 0.5, 0.1)) return { lines: ['I mind my own business. I sell buttons.'] };
      S.facts.tellPid(f, pid);
      S.touch(th, pid);
      return { lines: ['You didn\'t get this from me.', f.text] };
    }
    default:
      return null;
  }
}
const L0sid = (npc) => npc.rec.sid ?? npc.settlement?.id;
