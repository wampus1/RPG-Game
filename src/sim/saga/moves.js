// (Round 150) What someone who wants something can do about it.
//
// A claimant in a great story (see arc.js) looks round every day or two at
// where everyone stands, and makes a move: calls on a mayor, gives their
// word on something, sends a purse, blackens a rival's name, or worse. Which
// one is weighed from their own nature, the way they've chosen to go about
// it, what they have (coins, a sword arm, friends abroad), and what it's
// worth just now. Each does something real, and each is kept as a fact:
// some open, some secret, with someone who saw.
//
// `MOVES[k]`: { look(cx) => the ways it could be done now ([{ v: how much
// it's worth, ... }]), act(cx, it) => did it work? }. `cx`: { S, th, c (the
// claimant), r (their record), L (their town), rng }.
import { guardFor, watchOf, stance, count, reason, running, claimant, speaker, powerName, drop, capOf, civOfArc, plain, recOfClaimant } from './arc.js';
import { P as nature, residents, bond } from '../mind/common.js';
import { remember, warm } from '../mind/memory.js';
import { marry } from '../events.js';
import { feedHungry } from '../agenda.js';
import { R } from './refs.js';
import { LOVES, tie } from './why.js';

const pick = (rng, a) => a[Math.floor(rng.next() * a.length)];
const charm = (r) => 0.35 + nature(r).sociability * 0.4 + (r.skills?.charm ?? 0.3) * 0.3;

// The ways of going about it, and what each inclines to.
export const WAYS = {
  law: { text: 'means to let the law speak for them', love: ['court', 'promise', 'relief', 'envoy', 'pardon', 'patrol', 'debate'] },
  friends: { text: 'is going from door to door, making friends', love: ['court', 'promise', 'marry', 'rally', 'envoy', 'preach', 'table', 'share', 'nightcall'] },
  coin: { text: 'is opening their purse', love: ['gift', 'promise', 'buyout', 'spoils', 'hire', 'table', 'price', 'share'] },
  steel: { text: 'is often seen with the watch', love: ['court_watch', 'threaten', 'seize', 'arrest', 'rally', 'rouse', 'warn_off', 'ban', 'patrol', 'heist', 'toll'] },
  shadow: { text: 'smiles a great deal, and is seldom where you\'d expect', love: ['rumour', 'poison', 'gift', 'warn_off', 'spoils', 'sign', 'toll', 'price'] },
  abroad: { text: 'has had visitors from over the border', love: ['abroad', 'promise'] },
};

// The way someone like that would go about it (not one that's failed them).
export function chooseWay(cx, not = null) {
  const { r, c, th, rng } = cx;
  const n = nature(r);
  const w = {
    law: c.by === 'heir' || c.by === 'crown' ? 0.9 : 0.1, friends: n.sociability * 0.9 + n.kindness * 0.3, coin: Math.min(0.9, (r.coins || 0) / 160),
    steel: c.by === 'captain' ? 1 : n.bravery * 0.5 + n.temper * 0.4 - 0.2, shadow: c.wont.includes('rumour') ? 0 : (1 - n.kindness) * 0.9 - 0.1, abroad: th.vars.c.some((q) => q.abroad) ? 0 : (1 - n.kindness) * 0.35 + n.bravery * 0.2,
  };
  const ks = Object.keys(w).filter((k) => k !== not).sort((a, b) => w[b] + rng.next() * 0.35 - w[a] - rng.next() * 0.35);
  return ks[0];
}

// What a power wants, that a claimant could give their word on.
export const WANTS = {
  tribute: { ask: 'lower tribute', gave: 'they gave us their word on the tribute', say: 'We send too much to the capital, and see too little of it.' },
  grain: { ask: 'grain sent before winter', gave: 'they\'ve promised us grain', say: 'There are cupboards in this town with nothing in them. Whoever fills them will have us.' },
  guard: { ask: 'coin for a proper watch', gave: 'they\'ve promised to pay for our watch', say: 'We\'ve been raided, and nobody came. I want guards, not speeches.' },
  works: { ask: 'help with the town\'s works', gave: 'they\'ve promised to help us build', say: 'There\'s work here that wants doing, and we can\'t pay for all of it.' },
  pay: { ask: 'better pay', gave: 'they\'ve promised us our pay', say: 'My people stand out in the rain for a pittance. They\'ve one pair of gloves between two.' },
  alms: { ask: 'more alms', gave: 'they\'ve promised to be good to the temple', say: 'The roof leaks on the faithful. I pray for a ruler who looks up.' },
  seat: { ask: 'a place at their right hand', gave: 'there\'s a place for me at their right hand', say: 'I\'ve served this court for years. I\'d like to go on doing so, from a little nearer the fire.' },
  tolls: { ask: 'an end to the tariffs', gave: 'they\'ve promised to lift the tolls', say: 'Every toll is a hand in my pocket. Take the hand out, and we\'re friends.' },
};
export function wantOf(L, k) {
  if (k !== 'town') return { crew: 'pay', watch: 'pay', temple: 'alms', court: 'seat', guild: 'tolls', craft: 'works', hearth: 'alms', farm: residents(L).filter((r) => (r.hungry || 0) >= 1).length > 2 ? 'grain' : 'tribute' }[k];
  const e = L.econ;
  if ((e.recent?.raids || 0) > 0 || !L.npcs.some((r) => r.job === 'guard' && r.alive !== false && !r.migrated)) return 'guard';
  if (residents(L).filter((r) => (r.hungry || 0) >= 2).length > 2) return 'grain';
  return (e.unrest || 0) > 0.5 || (e.tributeY || 0) > 12 ? 'tribute' : 'works';
}

// The powers worth going after, and how much: most, those undecided or only
// just against; nothing, those already sure.
function targets(cx, fn = null) {
  const { th, c } = cx;
  const out = [];
  th.vars.p.forEach((p, i) => {
    if (p.gone || typeof p.idx === 'string') return;
    const s = stance(th, p);
    if (s.margin >= 9 || (fn && !fn(p, i, s))) return;
    const need = s.k === c.k ? (s.firm ? 0.05 : 0.45) : s.k === null ? 1 : s.firm ? 0.3 : 0.75;
    out.push({ p, i, v: p.w * need });
  });
  return out;
}
const rivals = (cx) => running(cx.th).filter((q) => q !== cx.c);
const top = (cx) => {
  const n = count(cx.th);
  const k = n.lead === cx.c.k ? n.second : n.lead;
  return claimant(cx.th, k) || rivals(cx)[0] || null;
};
const recsOf = (cx, p) => speaker(cx.S, cx.th, p);

// A fact of this story: what it came of is whatever set the story going (or
// the thing it answers).
export function deed(cx, k, text, o = {}) {
  const { S, th } = cx;
  const f = S.facts.add({ k, w: o.w ?? 2, text, sid: o.sid ?? th.vars.cap, civs: [th.vars.civ], who: o.who, by: o.by, secret: o.secret, wit: o.wit, because: o.because || [th.vars.facts[0]], data: { th: th.id, c: o.c ?? cx.c?.k } });
  th.vars.facts.push(f.id);
  if (th.vars.facts.length > 30) th.vars.facts.splice(1, 1);
  return f;
}

// Someone who happened to see it.
function witness(cx, L, not = []) {
  const ids = new Set(not.map((r) => r && r.idx));
  const ppl = residents(L).filter((r) => r.age !== 'child' && !ids.has(r.idx) && r.ruler === undefined);
  return ppl.length ? R.rec(L.settlement.id, pick(cx.rng, ppl).idx) : null;
}

export const MOVES = {
  // Calling on them, and talking.
  court: {
    // (Round 153: and not to the same door every day, where there are others.)
    look: (cx) => targets(cx, (p) => p.k !== 'watch').map((q) => ({ ...q, v: (q.v * charm(cx.r)) / (1 + 0.6 * ((cx.c.seen || {})[q.i] || 0)) })),
    act(cx, { p, i }) {
      const { S, th, c, r, rng } = cx;
      if (['schism', 'outlaw'].includes(th.vars.arc)) (c.seen ||= {})[i] = (c.seen[i] || 0) + 1;
      const sp = recsOf(cx, p);
      if (!sp || !sp.rec) return false;
      const like = 1 - Math.abs(nature(sp.rec).temper - nature(r).temper) * 0.6 + (p.sid === c.ref.sid ? (tie(sp.rec, r)?.v || 0) * 0.5 : 0);
      if (rng.chance(charm(r) * like)) {
        reason(p, c.k, 'court', 0.3, pick(rng, ['they came and listened', 'they talk sense', 'they took the trouble to come here']), { own: true });
        // (Round 153: nobody calls on an outlaw's own people by the front door.)
        S.note(th, p.k !== 'crew' ? `${c.name} called on ${sp.name} of ${powerName(S, p)}, and was well received.` : c.k === 'a' ? `${c.name} sat up late by the fire with ${sp.name} and the rest of them. There was singing.` : `${c.name} got word to ${sp.name}, one of the band, and had an answer back.`, p.k === 'crew' && c.k !== 'a' ? { hidden: true } : {});
        return true;
      }
      reason(p, c.k, 'court', -0.1, 'they talked a great deal and said nothing', { own: true });
      S.note(th, p.k !== 'crew' ? `${c.name} called on ${sp.name} of ${powerName(S, p)}. It didn't go well.` : c.k === 'a' ? `There were words at the fire between ${c.name} and ${sp.name}, over whose turn it was to go cold.` : `${c.name} sent word up the hill, to any who'd come in. It came back torn in four.`);
      return false;
    },
  },
  court_watch: {
    look: (cx) => targets(cx, (p) => p.k === 'watch').map((q) => ({ ...q, v: q.v * (0.3 + nature(cx.r).bravery * 0.7) })),
    act(cx, { p }) {
      const { S, th, c, r, rng } = cx;
      const ok = rng.chance(0.3 + nature(r).bravery * 0.45 + (c.by === 'captain' ? 0.2 : 0));
      reason(p, c.k, 'court', ok ? 0.35 : -0.1, ok ? 'they drill with us, and know our names' : 'they hold a sword like a ladle', { own: true });
      S.note(th, ok ? `${c.name} spent the day at drill with the watch.` : `${c.name} came to drill with the watch, and was laughed at.`);
      return ok;
    },
  },
  // Their word on something the power wants. Kept, or not: see succession.
  promise: {
    look: (cx) => targets(cx, (p) => !(cx.th.vars.promises || []).some((q) => q.c === cx.c.k && q.p === cx.th.vars.p.indexOf(p))).map((q) => ({ ...q, v: q.v * (cx.c.tip === q.i ? 3 : 0.75 / (1 + 0.3 * (cx.th.vars.promises || []).filter((o) => o.c === cx.c.k).length)) })),
    act(cx, { p, i }) {
      const { S, th, c } = cx;
      const sp = recsOf(cx, p);
      if (!sp || !sp.rec) return false;
      p.want ||= wantOf(sp.L, p.k);
      if (c.tip === i) c.tip = null;
      const f = deed(cx, 'promise', `${c.name} promised ${powerName(S, p)} ${WANTS[p.want].ask}.`);
      (th.vars.promises ||= []).push({ c: c.k, p: i, w: p.want, f: f.id });
      reason(p, c.k, 'promise', 0.45, WANTS[p.want].gave, { fact: f.id });
      S.note(th, `${c.name} gave ${powerName(S, p)} their word on ${WANTS[p.want].ask}.`, { news: p.k === 'town' ? [p.sid] : [] });
      return true;
    },
  },
  // A purse, quietly.
  gift: {
    look: (cx) => ((cx.r.coins || 0) < 40 ? [] : targets(cx).filter((q) => !(q.p.why.some((o) => o.tag === 'gift' && o.k === cx.c.k))).map((q) => ({ ...q, v: q.v * 0.8 }))),
    act(cx, { p }) {
      const { S, th, c, r } = cx;
      const sp = recsOf(cx, p);
      if (!sp || !sp.rec) return false;
      const n = Math.min(80, 30 + Math.floor((r.coins - 40) * 0.4));
      if (nature(sp.rec).kindness > 0.55 && nature(sp.rec).diligence > 0.5) {
        const f = deed(cx, 'bribe', `${c.name} tried to buy ${sp.name}'s word, and was shown the door.`, { sid: p.sid, w: 2 });
        reason(p, c.k, 'gift', -0.4, 'they tried to buy me', { own: true, fact: f.id });
        S.note(th, f.text, { news: [p.sid] });
        return false;
      }
      r.coins -= n;
      sp.rec.coins = (sp.rec.coins || 0) + n;
      const f = deed(cx, 'bribe', `${c.name} paid ${sp.name} ¤${n} for the word of ${powerName(S, p)}.`, { sid: p.sid, secret: true, wit: witness(cx, sp.L, [sp.rec, r]) });
      reason(p, c.k, 'gift', 0.45, 'they\'ve been generous', { own: true, fact: f.id });
      S.note(th, f.text, { hidden: true });
      return true;
    },
  },
  threaten: {
    look: (cx) => targets(cx, (p) => p.k !== 'watch').map((q) => ({ ...q, v: q.v * (nature(cx.r).temper * 0.8 - 0.1) })),
    act(cx, { p }) {
      const { S, th, c, r } = cx;
      const sp = recsOf(cx, p);
      if (!sp || !sp.rec) return false;
      const ok = nature(sp.rec).bravery < 0.35 + nature(r).bravery * 0.25;
      const f = deed(cx, 'threat', ok ? `${c.name} frightened ${sp.name} into giving their word.` : `${c.name} threatened ${sp.name}, who wouldn't have it.`, { sid: p.sid, secret: ok, wit: ok ? witness(cx, sp.L, [sp.rec, r]) : null });
      reason(p, c.k, 'threat', ok ? 0.4 : -0.45, ok ? 'I\'d rather not say why' : 'nobody threatens us', { own: true, fact: f.id });
      S.note(th, f.text, ok ? { hidden: true } : { news: [p.sid] });
      return ok;
    },
  },
  // A word in the right ears about a rival.
  rumour: {
    look: (cx) => {
      const q = top(cx);
      return q ? [{ q, v: cx.th.vars.p.filter((p) => stance(cx.th, p).k === q.k).reduce((n, p) => n + p.w, 0) * 0.45 }] : [];
    },
    act(cx, { q }) {
      const { S, th, c, rng } = cx;
      const true0 = S.facts.list.find((f) => f.secret && f.data && f.data.th === th.id && f.data.c === q.k);
      const what = true0 ? 'there\'s ugly talk about them, and I think it\'s true' : pick(rng, ['there\'s ugly talk about them', 'they say they drink', 'they say they laughed when they heard the news']);
      let n = 0;
      for (const p of th.vars.p) {
        const sp = recsOf(cx, p);
        if (!sp || !sp.rec || nature(sp.rec).kindness > 0.7 || !rng.chance(0.65)) continue;
        reason(p, q.k, 'rumour', -0.2, what, { max: 0.45 });
        n++;
      }
      const L = capOf(S, th);
      if (L && q.ref.sid === th.vars.cap) {
        for (const o of rng.shuffle(residents(L).filter((x) => x.idx !== q.ref.idx)).slice(0, 5)) {
          remember(o, { k: 'rumour_bad', w: q.ref.pid ? `p:${q.ref.pid}` : `n:${q.ref.idx}`, n: q.name.split(' ')[0], v: -0.4, s: 0.45, h: 1 }, S.day);
          warm(o, q.ref.pid ? `p:${q.ref.pid}` : `n:${q.ref.idx}`, -0.12);
        }
      }
      deed(cx, 'rumour', `${c.name} spread ugly talk about ${q.name}.`, { secret: true, wit: L ? witness(cx, L, [cx.r]) : null, w: 1 });
      // (The talk of it is news once, however often it's added to.)
      const heard = (th.vars.talk ||= {});
      S.note(th, `There's ugly talk going round about ${q.name}. Nobody can say who started it.`, heard[q.k] ? { hidden: true } : { news: [th.vars.cap] });
      heard[q.k] = 1;
      return n > 1;
    },
  },
  // Two claims made one, or a claimant married into a power.
  marry: {
    look: (cx) => {
      const { th, r, S } = cx;
      const free = (q) => q.partner === null || q.partner === undefined;
      if (!free(r) || r.sid !== undefined && cx.c.ref.sid !== th.vars.cap) return [];
      const out = [];
      for (const q of rivals(cx)) {
        const o = recOfClaimant(S, q);
        if (!o || o.pl || q.ref.sid !== cx.c.ref.sid || !free(o) || blood(r, o) || (r.age === 'elder') !== (o.age === 'elder')) continue;
        out.push({ q, o, v: 1.8 * (nature(r).kindness + nature(o).kindness) * (1.2 - q.will) });
      }
      return out;
    },
    act(cx, { q, o }) {
      const { S, th, c, r, L, rng } = cx;
      if (!rng.chance(0.35 + nature(o).kindness * 0.3 - q.will * 0.25 + (nature(r).sociability - 0.5) * 0.3)) {
        S.note(th, `${c.name} asked for ${q.name}'s hand, and was refused.`, { news: [th.vars.cap] });
        q.will = Math.min(1, q.will + 0.1);
        return false;
      }
      marry(L, r, o);
      S.sim.mind?.wedding?.(L, r, o);
      deed(cx, 'wedding', `${c.name} and ${q.name} wed, and made one claim of two.`, { w: 4 });
      for (const p of th.vars.p) {
        const s = stance(th, p);
        if (s.k === q.k) reason(p, c.k, 'wed', Math.min(0.7, s.margin + 0.15), `they and ${q.name.split(' ')[0]} are one house now`);
      }
      th.vars.wed = [c.k, q.k];
      drop(S, th, q, 'wed', `${c.name} and ${q.name} are to be wed. They've ordered one big throne.`);
      return true;
    },
  },
  // A foreign court behind them. It won't be for nothing.
  abroad: {
    look: (cx) => {
      if (cx.c.abroad !== undefined) return [];
      const civ = civOfArc(cx.S, cx.th);
      const near = cx.S.sim.realms.neighbourRealm(cx.S.game.world.ow.settlements[cx.th.vars.cap]);
      if (!civ || !near || cx.S.sim.war.atWar(near)) return [];
      return [{ near, v: count(cx.th).lead === cx.c.k ? 0.1 : 0.9 }];
    },
    act(cx, { near }) {
      const { S, th, c, r, L } = cx;
      if (!S.sim.realms.ruler(near)) return false;
      c.abroad = near.id;
      r.coins = (r.coins || 0) + 80;
      const f = deed(cx, 'abroad', `${c.name} took the ${plain(near)}'s coin, and owes it a favour.`, { secret: true, wit: witness(cx, L, [r]), w: 3 });
      f.civs = [th.vars.civ, near.id];
      S.note(th, f.text, { hidden: true });
      return true;
    },
  },
  // Hurrying the old ruler along.
  poison: {
    look: (cx) => (cx.th.vars.dead || cx.th.vars.poisoned || count(cx.th).lead !== cx.c.k ? [] : [{ v: 0.8 }]),
    act(cx) {
      const { S, th, c, r } = cx;
      const L = capOf(S, th);
      const ruler = L && L.npcs[th.vars.ruler.idx];
      if (!ruler || ruler.alive === false) return false;
      th.vars.poisoned = c.k;
      ruler.failing = S.day + 1;
      const f = deed(cx, 'poison', `${c.name} had something put in ${th.vars.rulerName}'s cup.`, { secret: true, wit: witness(cx, L, [r, ruler]), w: 6 });
      S.note(th, f.text, { hidden: true });
      S.note(th, `${th.vars.rulerName} has taken a sudden turn for the worse.`, { news: [th.vars.cap] });
      return true;
    },
  },
  // (Round 151) In a rising. Everyone out on the square, to be counted.
  rally: {
    rising: true,
    look: (cx) => (cx.c.by === 'crown' ? [] : [{ v: (0.7 + nature(cx.r).sociability * 0.6) / (1 + (cx.th.vars.rallies || 0) * 0.35) }]),
    act(cx) {
      const { S, th, c, r, rng } = cx;
      const ok = rng.chance(0.4 + nature(r).sociability * 0.3 + (r.skills?.leadership || 0) * 0.2);
      for (const p of th.vars.p) if (p.k !== 'watch' && stance(th, p).k !== 'b') reason(p, c.k, 'rally', ok ? 0.18 : -0.06, ok ? 'there were so many of us' : 'hardly anyone came', { max: 0.4 });
      const n = (th.vars.rallies = (th.vars.rallies || 0) + 1);
      const yes = ['spoke on the square, and half the town stood in the rain to listen.', 'spoke on the square again. There were people on the roofs, to hear.', 'didn\'t have to call anyone to the square. They were there already, singing.'];
      const no = ['called people to the square. Not many came.', 'spoke on the square again, to the same faces as before.', 'stood on the square till dark. A few people brought soup.'];
      S.note(th, `${c.name} ${(ok ? yes : no)[Math.min(n, 3) - 1]}`, { news: [th.vars.cap] });
      return ok;
    },
  },
  // Something real done about it, out of the capital's coffers.
  relief: {
    rising: true,
    look: (cx) => {
      const civ = civOfArc(cx.S, cx.th);
      const L = civ && cx.S.sim.layoutOf(cx.S.sim.realms.realm(civ).capital);
      return cx.c.by === 'crown' && !cx.th.vars.relief && L && L.econ.treasury > 160 ? [{ L, v: 0.6 + nature(cx.r).kindness }] : [];
    },
    act(cx, { L: from }) {
      const { S, th, c } = cx;
      const L = capOf(S, th);
      const n = Math.min(90, Math.floor(from.econ.treasury * 0.3));
      th.vars.relief = n;
      if (from !== L) {
        from.econ.treasury -= n;
        L.econ.treasury += n;
      }
      feedHungry(L, S.day, c.name, true);
      L.econ.unrest = Math.max(0, (L.econ.unrest || 0) - 0.3);
      const f = deed(cx, 'relief', `${c.name} got ¤${n} out of the capital for ${L.settlement.name}.`, { w: 3 });
      for (const p of th.vars.p) reason(p, c.k, 'relief', 0.3, 'they got us something, at last', { fact: f.id });
      S.note(th, f.text, { news: [th.vars.cap] });
      return true;
    },
  },
  // The one at the head of it, taken in the night. It may end it, or be
  // what starts it.
  arrest: {
    rising: true,
    look: (cx) => (cx.c.by !== 'crown' || cx.th.vars.held ? [] : [{ v: (nature(cx.r).temper + 1 - nature(cx.r).kindness) * 0.55 }]),
    act(cx) {
      const { S, th, c, rng } = cx;
      const q = rivals(cx)[0];
      if (!q) return false;
      const w = watchOf(S, th);
      const ok = w.length > 0 && w.filter((g) => !guardFor(S, th, g, q.k)).length > w.length / 2;
      const f = deed(cx, 'arrest', ok ? `${c.name} had ${q.name} taken from their bed by the watch.` : `${c.name} sent the watch for ${q.name}. The watch came back without them, and wouldn't say why.`, { w: 3 });
      for (const p of th.vars.p) if (p.k !== 'watch') reason(p, c.k, 'arrest', -0.3, 'they sent the watch to people\'s doors at night', { fact: f.id });
      if (ok) {
        th.vars.held = S.day + 1 + (rng.chance(0.5) ? 1 : 0);
        q.next = Math.max(q.next, th.vars.held);
      }
      S.note(th, f.text, { news: [th.vars.cap] });
      return ok;
    },
  },
  // Coin, or a post, for the one at the head of it.
  buyout: {
    rising: true,
    look: (cx) => (cx.c.by === 'crown' && !cx.th.vars.offered && capOf(cx.S, cx.th).econ.treasury > 100 ? [{ v: 0.75 }] : []),
    act(cx) {
      const { S, th, c } = cx;
      const q = rivals(cx)[0];
      const r = q && recOfClaimant(S, q);
      const L = capOf(S, th);
      if (!r) return false;
      th.vars.offered = true;
      const n = nature(r);
      if (n.kindness + q.will + n.diligence * 0.4 < 1.35 + ((r.coins || 0) < 20 ? 0.15 : 0)) {
        L.econ.treasury -= 80;
        r.coins = (r.coins || 0) + 80;
        const f = deed(cx, 'bought', `${c.name} paid ${q.name} ¤80 to let it drop.`, { w: 3, secret: true, wit: witness(cx, L, [r, cx.r]) });
        th.vars.bought = f.id;
        drop(S, th, q, 'bought', `${q.name} says it's gone far enough, and that everyone should go home. Half of them had only just got there.`);
        S.note(th, f.text, { hidden: true });
        return true;
      }
      const f = deed(cx, 'refused', `${c.name} offered ${q.name} ¤80 to let it drop. ${q.name.split(' ')[0]} read the offer out on the square.`, { w: 2 });
      for (const p of th.vars.p) {
        reason(p, q.k, 'refused', 0.2, 'they can\'t be bought', { fact: f.id });
        reason(p, c.k, 'buying', -0.15, 'they tried to buy us off', { fact: f.id });
      }
      S.note(th, f.text, { news: [th.vars.cap] });
      return false;
    },
  },
  // (Round 152) In a war. Someone sent to another court, to talk.
  envoy: {
    rising: true,
    look: (cx) => targets(cx, (p) => p.k === 'realm' && (p.why.find((q) => q.k === cx.c.k && q.tag === 'court')?.v || 0) < 0.4).map((q) => ({ ...q, v: q.v * (0.35 + charm(cx.r)) })),
    act(cx, { p }) {
      const { S, th, c, r, rng } = cx;
      const ok = rng.chance(charm(r));
      reason(p, c.k, 'court', ok ? 0.26 : -0.08, ok ? 'they sent to us, and spoke as equals' : 'their envoy talked down to us', { max: 0.45 });
      S.note(th, `${c.name} sent an envoy to ${powerName(S, p)}, who ${ok ? pick(rng, ['came home smiling', 'was kept to supper', 'was heard out to the end', 'came home with a cheese']) : pick(rng, ['came home early', 'was left standing in the yard', 'was asked to wait, and is thought to be waiting still'])}.`);
      return ok;
    },
  },
  // A share of it, promised. (Owed, if they come in and it's won.)
  spoils: {
    rising: true,
    look: (cx) => (cx.th.vars.promises.filter((q) => q.c === cx.c.k).length >= 2 ? [] : targets(cx, (p, i) => p.k === 'realm' && !cx.th.vars.promises.some((q) => q.p === i && q.c === cx.c.k))).map((q) => ({ ...q, v: q.v * 0.85 })),
    act(cx, { p, i }) {
      const { S, th, c } = cx;
      const f = deed(cx, 'promise', `${c.name} promised ${powerName(S, p)} ¤120 out of the spoils.`);
      th.vars.promises.push({ c: c.k, p: i, w: 'spoils', f: f.id });
      reason(p, c.k, 'promise', 0.36, 'there\'s something in it for us', { fact: f.id });
      S.note(th, f.text);
      return true;
    },
  },
  // What'll happen to them if they don't keep out of it.
  warn_off: {
    rising: true,
    look: (cx) => targets(cx, (p, i, s) => p.k === 'realm' && s.k !== cx.c.k && !p.why.some((q) => q.tag === 'warned' && q.k !== cx.c.k)).map((q) => ({ ...q, v: q.v * (0.2 + nature(cx.r).temper * 0.7) })),
    act(cx, { p }) {
      const { S, th, c, r } = cx;
      const sp = recsOf(cx, p);
      if (!sp || !sp.rec) return false;
      const other = rivals(cx)[0];
      const ok = nature(sp.rec).bravery < 0.35 + nature(r).bravery * 0.3;
      if (ok) reason(p, other.k, 'warned', -0.4, 'we\'ve been told what happens to us if we meddle');
      else reason(p, other.k, 'warned', 0.3, `${c.name} thinks we can be frightened`);
      S.note(th, `${c.name} sent word to ${powerName(S, p)} to keep out of it. ${ok ? 'No answer came, which is an answer.' : 'The word came back torn in half.'}`);
      return ok;
    },
  },
  // Swords for hire, out of the capital's coffers.
  hire: {
    rising: true,
    look: (cx) => (cx.th.vars.war !== null && cx.L.econ.treasury > 220 && !(cx.th.vars.hired || {})[cx.c.k] ? [{ v: 0.7 }] : []),
    act(cx) {
      const { S, th, c, L } = cx;
      const w = S.sim.war.wars.find((q) => q.id === th.vars.war);
      const civ = S.game.world.ow.civs[c.k === 'a' ? th.vars.civ : th.vars.foe];
      if (!w || !civ) return false;
      (th.vars.hired ||= {})[c.k] = S.day;
      L.econ.treasury -= 110;
      w.weary[civ.id] = Math.max(0, (w.weary[civ.id] || 0) - 0.15);
      w.score = Math.max(-150, Math.min(150, w.score + (c.k === 'a' ? 6 : -6)));
      for (const q of th.vars.council[c.k]) {
        if (q.k === 'captain') reason(q, 'fight', 'hired', 0.2, 'we\'ve hired blades, and they know their work');
        if (q.k === 'purse') reason(q, 'fight', 'hired', -0.25, 'we\'re paying strangers to fight for us');
      }
      S.note(th, `${c.name} has hired swords, and the ${plain(civ)} is ¤110 the poorer.`, { news: [L.settlement.id] });
      return true;
    },
  },
  // On the steps, before everyone.
  rouse: {
    rising: true,
    look: (cx) => (((cx.th.vars.roused || {})[cx.c.k] || 0) < 2 ? [{ v: 0.35 + nature(cx.r).sociability * 0.5 }] : []),
    act(cx) {
      const { S, th, c, r, L, rng } = cx;
      const n = ((th.vars.roused ||= {})[c.k] = (th.vars.roused[c.k] || 0) + 1);
      const ok = rng.chance(charm(r) * (n > 1 ? 0.7 : 1));
      for (const q of th.vars.council[c.k]) if (q.k !== 'purse') reason(q, 'fight', 'roused', ok ? 0.14 : -0.08, ok ? 'the town would walk into the sea for them just now' : 'nobody cheered', { max: 0.3 });
      S.note(th, ok ? `${c.name} spoke from the steps in ${L.settlement.name}, and people cheered themselves hoarse.` : `${c.name} spoke from the steps in ${L.settlement.name}. Somebody's baby cried all the way through.`, { news: [L.settlement.id] });
      return ok;
    },
  },
  // (Round 153) In a quarrel over a faith. On the steps of the temple, or a
  // barrel, or out in a field.
  preach: {
    rising: true,
    look: (cx) => [{ v: (0.55 + nature(cx.r).sociability * 0.6) / (1 + ((cx.th.vars.preached || {})[cx.c.k] || 0) * 0.3) }],
    act(cx) {
      const { S, th, c, r, rng } = cx;
      const n = ((th.vars.preached ||= {})[c.k] = (th.vars.preached[c.k] || 0) + 1);
      const ok = rng.chance(charm(r) + 0.05);
      for (const p of th.vars.p) reason(p, c.k, 'preach', ok ? (p.k === 'town' ? 0.1 : 0.17) : -0.05, ok ? (c.k === 'a' ? 'I heard them, and I went home and couldn\'t sleep' : 'they reminded us who we are') : 'I couldn\'t follow a word of it', { max: 0.5 });
      const yes = c.k === 'a' ? ['spoke in the open, by the well, and people put down their buckets to listen.', 'spoke again. There were people from two towns over.', 'spoke in the rain, and nobody left.'] : ['spoke from the temple steps, and the temple was full for the first time in years.', 'spoke in the temple again. People stood at the back.', 'read the old words out, slowly, and some of the old folk wept.'];
      const no = c.k === 'a' ? ['spoke by the well. A dog barked all the way through.', 'spoke again, to much the same faces.', 'lost their thread halfway, and had to start again.'] : ['spoke from the temple steps for two hours. People remembered things they had to do.', 'spoke in the temple again, and could be heard echoing.', 'spoke against it once more. Everybody\'s heard it now.'];
      S.note(th, `${c.name} ${(ok ? yes : no)[Math.min(n, 3) - 1]}`, { news: n === 1 ? [th.vars.cap] : [] });
      return ok;
    },
  },
  // Something to eat, for whoever comes: out of the temple's own money, or
  // whatever people bring.
  table: {
    rising: true,
    look: (cx) => ((cx.th.vars.fed || {})[cx.c.k] || (cx.c.k === 'b' && cx.L.econ.treasury < 60) ? [] : [{ v: 0.35 + nature(cx.r).kindness * 0.7 }]),
    act(cx) {
      const { S, th, c, L } = cx;
      (th.vars.fed ||= {})[c.k] = S.day;
      if (c.k === 'b') L.econ.treasury -= 20;
      feedHungry(L, S.day, c.name, true);
      const f = deed(cx, 'table', c.k === 'a' ? `${c.name} set a long table in the street in ${L.settlement.name}, and anyone could sit at it.` : `${c.name} opened the temple's stores in ${L.settlement.name}, and fed whoever came.`, { w: 3 });
      for (const p of th.vars.p) reason(p, c.k, 'table', p.k === 'farm' || p.k === 'hearth' ? 0.3 : 0.14, 'they fed people, and didn\'t ask who they prayed to', { fact: f.id });
      S.note(th, f.text, { news: [th.vars.cap] });
      return true;
    },
  },
  // A sign. It may have been one. It may have been a bucket of red dye.
  sign: {
    rising: true,
    look: (cx) => (cx.th.vars.sign ? [] : [{ v: 0.85 - nature(cx.r).kindness * 0.5 }]),
    act(cx) {
      const { S, th, c, r, L, rng } = cx;
      th.vars.sign = c.k;
      const what = pick(rng, ['The well in {t} ran red at dawn, and clear by noon', 'The bell in {t} rang in the night, with nobody at the rope', 'Every candle in the temple at {t} went out at once', 'A white bird sat on {c}\'s shoulder in {t}, and wouldn\'t be shooed']).replace('{t}', L.settlement.name).replace('{c}', c.name);
      for (const p of th.vars.p) reason(p, c.k, 'sign', 0.24, 'there\'s been a sign', {});
      deed(cx, 'sign', `${c.name} had a hand in that sign: ${what[0].toLowerCase()}${what.slice(1)}, because it was made to.`, { secret: true, wit: witness(cx, L, [r]), w: 3 });
      S.note(th, `${what}. ${c.k === 'a' ? `${c.name} said only that they weren't surprised.` : `${c.name} says the god is angry, and it's no secret who with.`}`, { news: [th.vars.cap] });
      return true;
    },
  },
  // The temple's doors shut to whoever goes to hear the other one.
  ban: {
    rising: true,
    look: (cx) => (cx.c.k !== 'b' || cx.th.vars.banned ? [] : [{ v: 0.15 + nature(cx.r).temper * 0.7 }]),
    act(cx) {
      const { S, th, c, L } = cx;
      const q = rivals(cx)[0];
      th.vars.banned = S.day;
      L.econ.unrest = Math.min(3, (L.econ.unrest || 0) + 0.25);
      const f = deed(cx, 'ban', `${c.name} shut the temple in ${L.settlement.name} to anyone who'd been to hear ${q ? q.name : 'the other one'}: no weddings, and no burials.`, { w: 4 });
      for (const p of th.vars.p) {
        const sp = recsOf(cx, p);
        const bold = sp && sp.rec ? nature(sp.rec).bravery : 0.5;
        if (bold > 0.5) reason(p, c.k, 'ban', -0.32, 'they turned away a widow at the door', { fact: f.id });
        else reason(p, c.k, 'ban', 0.22, 'I want to be buried with my people', { fact: f.id });
      }
      S.note(th, f.text, { news: [th.vars.cap] });
      return true;
    },
  },
  // The two of them, in front of everyone.
  debate: {
    rising: true,
    look: (cx) => (cx.th.vars.debated || !rivals(cx).length ? [] : [{ v: 0.3 + (cx.r.skills?.lore || 0) * 0.4 + nature(cx.r).bravery * 0.4 }]),
    act(cx) {
      const { S, th, c, r, rng } = cx;
      const q = rivals(cx)[0];
      const o = recOfClaimant(S, q);
      if (!o) return false;
      th.vars.debated = true;
      const wit = (x) => charm(x) + (x.skills?.lore || 0) * 0.5 + rng.next() * 0.5;
      const won = wit(r) > wit(o);
      const w = won ? c : q;
      for (const p of th.vars.p) reason(p, w.k, 'debate', 0.26, 'they had the better of it, when the two of them stood up together');
      S.note(th, `${c.name} and ${q.name} argued it out in front of everyone, till the lamps were lit. ${w.name} had the last word, and it was a good one.`, { news: [th.vars.cap] });
      return won;
    },
  },
  // (Round 153) In an outlaw's story. What was taken from some, given to
  // others.
  share: {
    rising: true,
    look: (cx) => (cx.c.k === 'a' && cx.band && cx.band.loot >= 24 ? targets(cx, (p) => ['farm', 'hearth', 'town'].includes(p.k)).map((q) => ({ ...q, v: q.v * (0.15 + nature(cx.r).kindness) })) : []),
    act(cx, { p }) {
      const { S, th, c, band } = cx;
      const sp = recsOf(cx, p);
      if (!sp) return false;
      const n = Math.min(60, Math.floor(band.loot * 0.5));
      band.loot -= n;
      const poor = residents(sp.L).filter((q) => q.age !== 'child').sort((x, y) => (x.coins || 0) - (y.coins || 0)).slice(0, 8);
      for (const q of poor) q.coins = (q.coins || 0) + Math.floor(n / Math.max(1, poor.length));
      feedHungry(sp.L, S.day, c.name, true);
      const f = deed(cx, 'share', `There were coins on eight doorsteps in ${sp.L.settlement.name} one morning, and ${c.name} was seen on the road.`, { sid: p.sid, w: 3 });
      for (const q of th.vars.p) if (q === p || (q.sid === p.sid && ['farm', 'hearth'].includes(q.k))) reason(q, c.k, 'share', q === p ? 0.36 : 0.2, 'there were coins on the doorstep', { fact: f.id });
      S.note(th, f.text, { news: [p.sid] });
      return true;
    },
  },
  // The carts with the tribute in them, on their way to the capital.
  heist: {
    rising: true,
    look: (cx) => {
      const civ = civOfArc(cx.S, cx.th);
      const C = civ && cx.S.sim.layoutOf(cx.S.sim.realms.realm(civ).capital);
      return cx.c.k === 'a' && cx.band && C && C.econ.treasury > 80 && ((cx.th.vars.heists || 0) < 2) ? [{ C, v: (0.25 + nature(cx.r).bravery * 0.8) / (1 + (cx.th.vars.heists || 0)) }] : [];
    },
    act(cx, { C }) {
      const { S, th, c, band, rng } = cx;
      th.vars.heists = (th.vars.heists || 0) + 1;
      if (!rng.chance(0.35 + band.members.length * 0.06)) {
        const lost = band.members.length > 3 ? band.members.pop() : null;
        S.note(th, `${c.name} went for the tribute carts, and the guards were ready for them.${lost ? ` ${lost.name.first} ${lost.name.last} didn't come back.` : ''}`, { news: [th.vars.cap] });
        for (const p of th.vars.p) if (p.k === 'crew') reason(p, c.k, 'heist', -0.2, 'they\'ll get us all killed');
        return false;
      }
      const n = Math.min(90, Math.floor(C.econ.treasury * 0.3));
      C.econ.treasury -= n;
      band.loot += n;
      const f = deed(cx, 'heist', `${c.name} took the tribute carts on the road, with ¤${n} in them, and let the drivers walk home.`, { w: 4 });
      for (const p of th.vars.p) reason(p, c.k, 'heist', { guild: -0.15, watch: -0.12, crew: 0.3 }[p.k] ?? 0.2, { guild: 'if it\'s the crown\'s carts today, it\'s ours tomorrow', watch: 'we were laughed at', crew: 'we ate well that night' }[p.k] || 'nobody here wept for the tribute', { fact: f.id });
      S.note(th, f.text, { news: [th.vars.cap] });
      return true;
    },
  },
  // Pay, or else.
  toll: {
    rising: true,
    look: (cx) => (cx.c.k === 'a' && cx.band ? targets(cx, (p) => ['guild', 'town'].includes(p.k) && !p.why.some((q) => q.tag === 'toll')).map((q) => ({ ...q, v: q.v * (0.75 - nature(cx.r).kindness + nature(cx.r).temper * 0.4) })) : []),
    act(cx, { p }) {
      const { S, th, c, r, band } = cx;
      const sp = recsOf(cx, p);
      if (!sp || !sp.rec) return false;
      const ok = nature(sp.rec).bravery < 0.4 + nature(r).bravery * 0.25;
      if (ok) {
        const n = Math.min(40, Math.floor(sp.L.econ.treasury * 0.12));
        sp.L.econ.treasury -= n;
        band.loot += n;
        reason(p, c.k, 'toll', 0.3, 'it\'s cheaper to pay them than to fight them');
        S.note(th, `${powerName(S, p)[0].toUpperCase()}${powerName(S, p).slice(1)} paid ${c.name} ¤${n} to be let alone.`, { news: [p.sid] });
      } else {
        reason(p, c.k, 'toll', -0.4, 'they tried to make us pay');
        S.note(th, `${c.name} sent to ${powerName(S, p)} for money. ${sp.name} sent back a dead fish.`, { news: [p.sid] });
      }
      return ok;
    },
  },
  // Someone who'd sooner be out there.
  recruit: {
    rising: true,
    look: (cx) => (cx.c.k === 'a' && cx.band && cx.band.members.length < 9 ? [{ v: 0.75 - cx.band.members.length * 0.06 }] : []),
    act(cx) {
      const { S, th, c, L, band, rng } = cx;
      const who = residents(L).filter((q) => q.age === 'adult' && !['mayor', 'guard', 'priest', 'noble'].includes(q.job) && q.ruler === undefined && q.councillor === undefined && !q.away && q.soldier === undefined && (q.partner === null || q.partner === undefined) && !(q.children || []).length && !q.hired && !(q.trip && q.trip.phase !== 'home') && (nature(q).bravery > 0.5 || q.sore));
      const q = who.length && residents(L).length > 14 ? pick(rng, who) : null;
      if (!q) {
        if (band.members.length < 6) band.members.push(S.sim.bandits.outlaw(rng, L.settlement.style));
        S.note(th, `Another has gone to join ${c.name} in the hills. There's talk of them as far as the coast.`);
        return true;
      }
      S.sim.society.gone(L, q, 'left', null, S.day);
      q.away = true;
      (q.life ||= {}).exiled = { from: L.settlement.id, day: S.day, why: 'gone to the hills' };
      if (q.ent && !q.ent.dead) S.game.despawnNpc(q.ent);
      const m = S.sim.bandits.member(q.name, q.look, q.personality, q.traits, null, rng);
      m.from = L.settlement.id;
      band.members.push(m);
      for (const p of th.vars.p) if (p.k === 'farm' || p.k === 'crew') reason(p, c.k, 'joined', 0.14, `${q.name.first} ${q.name.last}'s gone to them, and ${q.name.first}'s no thief`);
      S.note(th, `${q.name.first} ${q.name.last}, a ${q.job} of ${L.settlement.name}, left a note on the table, and has gone to ${c.name}.`, { news: [th.vars.cap] });
      return true;
    },
  },
  // By the back door, after dark.
  nightcall: {
    rising: true,
    look: (cx) => (cx.c.k === 'a' ? targets(cx, (p) => p.k !== 'crew').map((q) => ({ ...q, v: q.v * charm(cx.r) * 0.9 })) : []),
    act(cx, { p }) {
      const { S, th, c, r, rng } = cx;
      const sp = recsOf(cx, p);
      if (!sp || !sp.rec) return false;
      const ok = rng.chance(charm(r) * (p.k === 'watch' ? 0.6 : 1));
      reason(p, c.k, 'court', ok ? 0.3 : -0.14, ok ? 'they came themselves, and sat at my table' : 'I found them in my kitchen, and I didn\'t like it', { own: true });
      S.note(th, ok ? `Somebody saw ${c.name} leave by ${sp.name}'s back door, before light.` : `${sp.name} of ${powerName(S, p)} found ${c.name} in their kitchen one night, and shouted till the neighbours came.`, { news: ok ? [] : [p.sid] });
      return ok;
    },
  },
  // The watch out on the road, night after night.
  patrol: {
    rising: true,
    look: (cx) => (cx.c.k === 'b' && cx.band && watchOf(cx.S, cx.th).length ? [{ v: 0.4 + nature(cx.r).diligence * 0.4 }] : []),
    act(cx) {
      const { S, th, c, band, rng } = cx;
      const w = watchOf(S, th);
      const hid = th.vars.p.filter((p) => ['farm', 'hearth'].includes(p.k) && stance(th, p).k === 'a').length;
      if (band.members.length > 2 && rng.chance(0.12 + w.length * 0.05 - hid * 0.08)) {
        const i = band.members.findIndex((m, j) => j > 0 && m.id !== th.vars.chief);
        const m = i > 0 ? band.members.splice(i, 1)[0] : null;
        if (m) {
          S.note(th, `The watch caught ${m.name.first} ${m.name.last}, one of ${band.name}, asleep in a barn.`, { news: [th.vars.cap] });
          for (const p of th.vars.p) reason(p, c.k, 'patrol', p.k === 'crew' ? 0.2 : 0.16, p.k === 'crew' ? 'they\'re picking us off, one by one' : 'the road\'s safer than it was');
          return true;
        }
      }
      for (const p of th.vars.p) if (p.k === 'guild') reason(p, c.k, 'patrol', 0.12, 'there are guards on the road, at least');
      S.note(th, `${c.name} had the watch out all night after ${claimant(th, 'a').name}. ${hid ? 'Nobody in any house they knocked at had seen a thing.' : 'They found a warm fire, and nobody at it.'}`);
      return false;
    },
  },
  // More on their heads: enough for a friend to think about.
  price: {
    rising: true,
    look: (cx) => (cx.c.k === 'b' && cx.band && cx.L.econ.treasury > 90 && (cx.th.vars.priced || 0) < 2 ? [{ v: 0.7 }] : []),
    act(cx) {
      const { S, th, c, L, band } = cx;
      th.vars.priced = (th.vars.priced || 0) + 1;
      const b = S.sim.bandits.postBounty(L, band, 60, S.day);
      for (const p of th.vars.p) if (p.k === 'crew') reason(p, c.k, 'price', 0.28, `¤${b.perHead} a head is a great deal of money`);
      S.note(th, `The price on ${claimant(th, 'a').name} and the rest is ¤${b.perHead} a head now. That's more than most people here see in a season.`, { news: [th.vars.cap] });
      return true;
    },
  },
  // Come in, and it's forgotten.
  pardon: {
    rising: true,
    look: (cx) => (cx.c.k !== 'b' || cx.th.vars.pardon ? [] : [{ v: 0.02 + nature(cx.r).kindness * 0.55 }]),
    act(cx) {
      const { S, th, c } = cx;
      th.vars.pardon = c.name;
      const f = deed(cx, 'pardon', `${c.name} gave out that any of them who came in, and took the realm's pay, would be forgiven.`, { w: 3 });
      for (const p of th.vars.p) reason(p, c.k, 'pardon', p.k === 'crew' ? 0.34 : 0.12, p.k === 'crew' ? 'I\'d like to sleep in a bed again' : 'they offered them a fair way out', { fact: f.id });
      S.note(th, f.text, { news: [th.vars.cap] });
      return true;
    },
  },
  // Enough.
  withdraw: {
    look: (cx) => {
      const n = count(cx.th);
      const mine = n.by[cx.c.k] || 0;
      if (running(cx.th).length < 2 || mine >= n.total * 0.25) return [];
      // (Round 155: sooner for a brother or a friend; never for someone they
      // can't abide.)
      const q = top(cx);
      const fond = q && q.ref.t === 'rec' && q.ref.sid === cx.c.ref.sid ? tie(cx.r, cx.L?.npcs[q.ref.idx])?.v || 0 : 0;
      return [{ v: fond * 0.7 + Math.max(0, 1.5 - cx.c.will * 1.8) + cx.c.fails * 0.25 + (cx.th.vars.dead && mine <= 1 ? 0.9 - cx.c.will * 0.6 : 0) }];
    },
    act(cx) {
      const { S, th, c } = cx;
      const q = top(cx);
      if (q) for (const p of th.vars.p) if (stance(th, p).k === c.k) reason(p, q.k, 'heir_of', 0.3, `${c.name.split(' ')[0]} asked us to stand with them`);
      deed(cx, 'withdrew', `${c.name} gave up their claim${q ? `, and spoke for ${q.name}` : ''}.`);
      drop(S, th, c, 'withdrew', `${c.name} has given up their claim${q ? `, and asks their friends to stand with ${q.name}` : ''}.`);
      return true;
    },
  },
};
const blood = (a, b) => ['child', 'parent', 'sibling', 'household'].includes(bond(a, b));

// A claimant's turn: the best of what they could do, with a little of
// chance in it. What they passed over is kept for the story debugger.
// (Round 155) What it is to them to do it to that one: a door's easier
// knocked at if it's a friend's, and there are things you don't do to family.
const HARM = new Set(['threaten', 'rumour', 'poison', 'arrest', 'seize', 'price', 'toll', 'debate', 'ban']);
function closeTo(cx, k, o) {
  const { S, th, c, r } = cx;
  let v = 0;
  if (o.p) {
    const sp = o.p.sid === c.ref.sid && speaker(S, th, o.p);
    v = (sp && sp.rec && tie(r, sp.rec)?.v) || 0;
  } else {
    const q = o.q || (HARM.has(k) && (th.vars.ruler && k === 'poison' ? { ref: th.vars.ruler } : top(cx)));
    if (q && q.ref && q.ref.t === 'rec' && q.ref.sid === c.ref.sid) v = tie(r, S.sim.layoutOf(q.ref.sid)?.npcs[q.ref.idx])?.v || 0;
  }
  if (k === 'withdraw') return 1;
  return HARM.has(k) ? (v > 0.5 ? 0.06 : 1 - v * 0.7) : 1 + v * 0.45;
}
export function turn(cx) {
  const { S, th, c, rng } = cx;
  c.way ||= chooseWay(cx);
  if (c.fails >= 2) {
    const was = c.way;
    c.way = chooseWay(cx, was);
    c.fails = 0;
  }
  const love = WAYS[c.way].love;
  const all = [];
  for (const [k, M] of Object.entries(MOVES)) {
    // (Round 151: some of them belong to one kind of story, or one side.)
    if (c.wont.includes(k) || (th.vars.only ? !th.vars.only.includes(k) : M.rising)) continue;
    let opts = [];
    try {
      opts = M.look(cx);
    } catch (e) {
      S.fault(null, e);
    }
    for (const o of opts) if (o.v > 0) all.push({ k, o, v: o.v * (LOVES[c.mk]?.includes(k) ? 1.35 : 1) * closeTo(cx, k, o) * (love.includes(k) ? 1.7 : ['rumour', 'poison', 'abroad', 'threaten', 'gift'].includes(k) ? 0.6 : 1) * (0.65 + rng.next() * 0.7) * (c.did[c.did.length - 1] === k ? 0.6 : 1) });
  }
  all.sort((a, b) => b.v - a.v);
  const best = all[0];
  if (!best || best.v < 0.12) return null;
  const ok = MOVES[best.k].act(cx, best.o);
  c.fails = ok ? 0 : c.fails + 1;
  c.did.push(best.k);
  if (c.did.length > 8) c.did.shift();
  S.trace('move', `${c.name} (${c.way}): ${best.k}${best.o.p ? ` ${powerName(S, best.o.p)}` : best.o.q ? ` ${best.o.q.name}` : ''} ${ok ? 'worked' : 'failed'}; passed over ${all.slice(1, 4).map((q) => `${q.k} ${q.v.toFixed(2)}`).join(', ') || 'nothing'}`, th);
  return best.k;
}
