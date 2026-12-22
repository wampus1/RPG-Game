// (Round 154) What you may do, face to face: slip someone a purse, ask to
// be hidden (or take someone in), have a neighbour watched, use what you've
// found out, walk out with someone and marry them, carry out an order or
// say no to it; and, if you lead a town or a realm, give one, and be told
// no. What each comes to is in sim/deeds.js, weighed as it is for anyone.
import { alive, DAY, ledger } from '../sim/econ.js';
import { P, bond, chemistry, nameOf, residents } from '../sim/mind/common.js';
import { warm } from '../sim/mind/memory.js';
import { R, pidOf } from '../sim/saga/refs.js';
import { hearOf } from '../sim/saga/arc.js';
import { told } from '../sim/saga/motifs/conspiracy.js';
import { countItem, removeItem } from './inventory.js';
import { ITEMS } from '../world/items.js';
import { RNG, hash4, clamp } from '../util/rng.js';
import { retrain, jobTitle } from '../entities/npcgen.js';
import { COLD_HOURS, ORDERS, PRICE, hides, obeys, single, takes, watches } from '../sim/deeds.js';

const DE = 'de_';
export const isDeed = (id) => typeof id === 'string' && id.startsWith(DE);
const first = (r) => (r && r.name ? r.name.first : 'them');
const layoutOf = (npc) => npc.homeLayout || npc.layout;
const coins = (game) => countItem(game.player.inv, 'coin');
const pay = (game, npc, n) => {
  removeItem(game.player.inv, 'coin', n);
  npc.rec.coins = (npc.rec.coins || 0) + n;
};
const charm = (game) => (((game.hero && game.hero.stats && game.hero.stats.cha) || 2) - 2) * 0.03;
const tieOf = (npc, game) => game.sim.opinion(npc) / 100;
const TOKENS = ['arm_ring', 'gold_torc', 'pearl_necklace', 'gold_ingot'];
const rngOf = (npc, game, salt) => new RNG(hash4(npc.rec.idx, Math.floor(game.sim.abs), game.sim.deeds.next, salt));
// (Not for the young, on either side of it.)
const grownHero = (game) => !(game.hero && (game.hero.age === 'child' || game.hero.child));

// The worst you're wanted for here.
function charges(game, sid) {
  const list = game.sim.justice.pendingIn(sid);
  const rank = { minor: 1, moderate: 2, severe: 3 };
  const worst = list.slice().sort((a, b) => rank[b.sev] - rank[a.sev])[0];
  return { list, sev: worst ? worst.sev : game.isWanted(sid) ? 'minor' : null, n: worst ? rank[worst.sev] : game.isWanted(sid) ? 1 : 0 };
}
export const priceOf = (game, sid) => {
  const c = charges(game, sid);
  return c.sev ? PRICE[c.sev] + Math.max(0, c.list.length - 1) * 8 : 0;
};
const leads = (game, s) => game.sim.office.isHolder(s.id) || !!(s.civ && game.sim.crown.isRuler(s.civ) && game.sim.realms.realm(s.civ).capital === s.id);

// ------------------------------------------------------------ what there is to say
// With the watch after you, only these (see dialogue.topicsRaw).
export function huntedTopics(npc, game) {
  const rec = npc.rec;
  const sid = npc.settlement.id;
  if (!rec || rec.age === 'child' || npc.hired || npc.visit || rec.visitor || game.sim.justice.jail || game.sim.justice.escort || game.player.restrained) return [];
  if (rec.job === 'guard') return priceOf(game, sid) ? [{ id: 'de_purse', label: '(Quietly) Is there nothing that would change your mind?' }] : [];
  const D = game.sim.deeds;
  if (D.hiddenOne(R.pl(pidOf(game.player))) || !game.isWanted(sid) || rec.home === null || rec.home === undefined || rec.job === 'mayor') return [];
  return [{ id: 'de_hideme', label: 'They\'re after me. Hide me. Please.' }];
}

export function deedTopics(npc, game) {
  const rec = npc.rec;
  const s = npc.settlement;
  const sim = game.sim;
  const D = sim.deeds;
  if (!rec || !s || rec.age === 'child' || npc.hired || npc.visit || rec.visitor || npc.saga || !D) return [];
  const pid = pidOf(game.player);
  const L = layoutOf(npc);
  const sid = L.settlement.id;
  const op = sim.opinion(npc);
  const out = [];
  const add = (id, label, arg) => out.push(arg === undefined ? { id, label } : { id, arg, label });
  // What they've come to you about.
  for (const a of D.waiting(pid, sid, rec.idx)) add('de_ask', { hideme: 'What is it? You look dreadful.', search: 'You wanted to ask me something?', purse: 'You wanted a word?', woo: 'You were asking after me?' }[a.k], String(a.id));
  for (const e of D.eyes) if (e.pid === pid && e.told && e.sid === sid && e.eye === rec.idx) add('de_report', `What did you see of ${first(L.npcs[e.who])}?`, String(e.id));
  // An order you've been given: by them, or about them.
  for (const o of D.orders) {
    if (o.pid !== pid || o.sid !== sid) continue;
    if (o.idx === rec.idx) add('de_order', 'About that order...', String(o.id));
    if (o.who === rec.idx && !o.got) add('de_owed', `The hall sent me, for ¤${o.n}.`, String(o.id));
  }
  // What you know of them, that they'd sooner you didn't.
  const know = leverOn(D, pid, sid, rec.idx);
  if (know) add('de_lever', '(Quietly) I know something about you.', String(know.i));
  if (rec.job === 'guard') {
    if (priceOf(game, sid)) add('de_purse', '(Quietly) About that charge. Perhaps there\'s been a mistake...');
    else if (!D.looksAway(rec, sid)) add('de_away', `(Quietly) It's a fine night for a long walk. (¤${PRICE.look})`);
  } else if (sim.justice.pendingIn(sid).some((c) => c.witnesses.includes(rec.idx) || (c.seen || []).includes(rec.idx))) add('de_forget', `(Quietly) You didn't see me, did you? (¤${PRICE.forget})`);
  if (rec.job === 'mayor' && (sim.justice.recordOf(sid).convictions || 0) > 0) add('de_book', `(Quietly) A page of the town's book has my name on it. (¤${PRICE.book})`);
  if (op >= -10 && !D.eyes.some((e) => e.pid === pid && !e.told) && !['mayor', 'priest'].includes(rec.job) && rec.ruler === undefined) add('de_eye', 'Would you keep an eye on someone for me? (¤8)');
  // Hearts.
  const w = D.wed[pid];
  const c = D.hearts[pid];
  if (w && w.sid === sid && w.idx === rec.idx) {
    add('de_spouse', 'How are we?');
  } else if (!w && grownHero(game)) {
    if (c && c.sid === sid && c.idx === rec.idx) {
      if (!c.said) add('de_walk', c.last === game.day ? 'I\'ll see you tomorrow?' : 'Walk with me a while?');
      if (!c.said && c.warm >= 1) add('de_propose', 'Marry me.');
      // (A priest can say the words over their own hand, at a pinch.)
      if (c.said && rec.job === 'priest') add('de_vows', 'Marry us, would you? The two of us.');
    } else if (!c && single(rec) && op >= 35 && !sim.familyOf?.(rec)) add('de_walk', 'Would you walk out with me, this evening?');
    if (c && c.said && rec.job === 'priest' && c.sid === sid && c.idx !== rec.idx) add('de_vows', `Will you marry me to ${first(L.npcs[c.idx])}?`);
  }
  // And if you lead here: an order.
  if (leads(game, s) && rec.job === 'guard' && D.last[`y${pid}`] !== game.day) add('de_command', 'I\'ve an order for you.');
  return out;
}

// Something they'd pay to keep quiet, that you know.
function leverOn(D, pid, sid, idx) {
  const i = (D.known[pid] || []).findIndex((k) => k.sid === sid && k.idx === idx && !k.used);
  return i < 0 ? null : { ...D.known[pid][i], i };
}

export function deedRespond(npc, game, id, arg) {
  const f = ANSWERS[id.slice(DE.length)];
  return f ? f(npc, game, arg) : { lines: ['Hm?'] };
}

// Told no, over a purse: some take offence, and some report it.
function spurned(npc, game, r, n) {
  const sid = npc.settlement.id;
  game.sim.changeRep(npc, -6, 'insult');
  if (r.job === 'guard' && P(r).diligence > 0.55 && n > 0.4) {
    game.sim.justice.commit(sid, 'bribery', { known: true, quiet: true, desc: 'Offering a purse to the watch' });
    return ['Put that away. ...No. Do you know what? I\'m writing that down as well.'];
  }
  return [r.job === 'guard' ? 'I\'ll pretend I didn\'t see that. Once.' : 'Keep it. I\'d have to look at it every day.'];
}

const ANSWERS = {
  // ---------------------------------------------------------- a purse
  purse(npc, game, arg) {
    const D = game.sim.deeds;
    const sid = npc.settlement.id;
    const price = priceOf(game, sid);
    if (!price) return { lines: ['There\'s nothing against you that I know of. Move along.'] };
    if (arg === undefined || arg === null) {
      const c = charges(game, sid);
      const sums = [Math.round(price * 0.6), price, Math.round(price * 1.6)].filter((n) => n <= coins(game));
      return {
        lines: [c.n >= 3 ? 'For *that*? You\'d want a deep purse, and I\'d want a fast horse.' : 'Depends what you\'ve got in your hand.'],
        choices: sums.map((n) => ({ id: 'de_purse', arg: String(n), label: `¤${n}.` })), back: sums.length ? 'Forget I spoke.' : 'Nothing, as it turns out.',
      };
    }
    const n = +arg;
    if (coins(game) < n) return { lines: ['That isn\'t what you said.'] };
    const r = npc.rec;
    const rng = rngOf(npc, game, 0xb1);
    if (!rng.chance(takes(r, n, price, tieOf(npc, game)) + charm(game))) return { lines: spurned(npc, game, r, 0.6), close: game.isWanted(sid) };
    pay(game, npc, n);
    settleCharges(game, sid);
    D.count('bribe');
    const L = layoutOf(npc);
    const f = D.fact('bribe', sid, `${nameOf(r)} of the watch took ¤${n} from ${game.playerName}, and forgot what for.`, { by: pidOf(game.player), who: [R.pl(pidOf(game.player)), R.rec(sid, r.idx)], wit: D.seenBy(L, rng, [r.idx], 0.4) });
    D.S.facts.tellPid(f, pidOf(game.player));
    return { lines: ['...Must\'ve been somebody else. Same hat.', 'Go home. And buy a different hat.'], close: true };
  },
  away(npc, game) {
    const D = game.sim.deeds;
    const r = npc.rec;
    const sid = npc.settlement.id;
    if (coins(game) < PRICE.look) return { lines: ['It is. Isn\'t it.'] };
    const rng = rngOf(npc, game, 0xa1);
    if (!rng.chance(takes(r, PRICE.look, PRICE.look, tieOf(npc, game)) + charm(game))) return { lines: spurned(npc, game, r, 0.3) };
    pay(game, npc, PRICE.look);
    D.count('bribe');
    D.blind[`${sid}:${r.idx}`] = (game.day + (game.minute >= 360 ? 1 : 0)) * DAY + 360;
    const f = D.fact('bribe', sid, `${nameOf(r)} of the watch took ¤${PRICE.look} from ${game.playerName} to look the other way for a night.`, { by: pidOf(game.player), who: [R.pl(pidOf(game.player)), R.rec(sid, r.idx)], wit: D.seenBy(layoutOf(npc), rng, [r.idx], 0.3) });
    D.S.facts.tellPid(f, pidOf(game.player));
    return { lines: ['You\'re right. I\'ve been meaning to look at the moon.', '(Whatever you do till six tomorrow morning, they won\'t have seen it. The rest of the watch might.)'] };
  },
  forget(npc, game) {
    const r = npc.rec;
    const sid = npc.settlement.id;
    if (coins(game) < PRICE.forget) return { lines: ['I saw you well enough. And your purse is empty.'] };
    const rng = rngOf(npc, game, 0xf0);
    if (!rng.chance(takes(r, PRICE.forget, PRICE.forget, tieOf(npc, game)) + charm(game))) return { lines: spurned(npc, game, r, 0.2) };
    pay(game, npc, PRICE.forget);
    game.sim.deeds.count('bribe');
    const J = game.sim.justice;
    const left = J.pendingIn(sid).filter((c) => {
      c.witnesses = c.witnesses.filter((i) => i !== r.idx);
      c.seen = (c.seen || []).filter((i) => i !== r.idx);
      return c.guardSaw || c.witnesses.length || c.seen.length;
    });
    if (left.length) J.pending.set(sid, left);
    else {
      J.pending.delete(sid);
      game.wanted.delete(sid);
    }
    return { lines: ['It was dark. It was raining. I\'d lost my spectacles.', left.length ? '(They won\'t speak against you. But they weren\'t the only one.)' : '(Nobody else saw. That\'s the end of it.)'] };
  },
  book(npc, game) {
    const r = npc.rec;
    const sid = npc.settlement.id;
    if (coins(game) < PRICE.book) return { lines: ['It does. I wrote it.'] };
    const rng = rngOf(npc, game, 0xb0);
    if (!rng.chance(takes(r, PRICE.book, PRICE.book, tieOf(npc, game)) + charm(game))) return { lines: ['I ought to have you up for that as well. Go away, before I think about it.'], ...(game.sim.changeRep(npc, -10, 'insult') && {}) };
    pay(game, npc, PRICE.book);
    const D = game.sim.deeds;
    D.count('bribe');
    Object.assign(game.sim.justice.recordOf(sid), { minor: 0, moderate: 0, convictions: 0 });
    const f = D.fact('bribe', sid, `${nameOf(r)}, who keeps the book in ${npc.settlement.name}, took ¤${PRICE.book} from ${game.playerName} to lose a page of it.`, { w: 3, by: pidOf(game.player), who: [R.pl(pidOf(game.player)), R.rec(sid, r.idx)], wit: D.seenBy(layoutOf(npc), rng, [r.idx], 0.45) });
    D.S.facts.tellPid(f, pidOf(game.player));
    return { lines: ['There was an accident with some ink. Terrible, really. We lost the whole of last season.'] };
  },

  // ---------------------------------------------------------- hidden
  hideme(npc, game) {
    const D = game.sim.deeds;
    const r = npc.rec;
    const L = layoutOf(npc);
    const sid = L.settlement.id;
    const c = charges(game, sid);
    const e = game.sim.repEntry(game.sim.repSidOf(npc), r.idx);
    if (e.hid === game.day) return { lines: ['I said no. Please. They live two doors down from me.'] };
    e.hid = game.day;
    const rng = rngOf(npc, game, 0x41d);
    if (!rng.chance(clamp(hides(r, tieOf(npc, game), c.n) + charm(game), 0, 0.95))) {
      if (P(r).diligence > 0.7 && P(r).kindness < 0.5) {
        game.alertGuards(sid, game.player, npc, true);
        return { lines: ['Hide you? GUARDS! Over here!'], close: true };
      }
      return { lines: ['I can\'t. I\'m sorry. I\'ll say I never saw you: that\'s all I can do.'] };
    }
    const b = L.buildings[r.home];
    if (!b) return { lines: ['I\'ve nowhere to put you.'] };
    D.hide(L, R.pl(pidOf(game.player)), R.rec(sid, r.idx), b.id, { days: 1, why: 'the watch', sev: c.n });
    game.wanted.delete(sid);
    for (const g of game.guardsOf(sid)) if (g.threat === game.player) g.calmDown?.(true);
    return { lines: [`My house. ${b.homeName || 'You know the one'}. The back door's open. Go now, and stay in till I say.`, `(Stay inside for ${COLD_HOURS} hours, and the watch will give up asking. Go out before then, and it's all to do again.)`], close: true, after: () => game.sim.saga.tell(pidOf(game.player), `${nameOf(r)}'s house is at ${Math.round((b.x0 + b.x1) / 2)}, ${Math.round((b.z0 + b.z1) / 2)}.`, '#f0d8a0') };
  },

  // ---------------------------------------------------------- they came to you
  ask(npc, game, arg) {
    const [aid, act] = String(arg).split(':');
    const D = game.sim.deeds;
    const a = D.asks.find((q) => q.id === +aid);
    if (!a) return { lines: ['It doesn\'t matter now.'] };
    const r = npc.rec;
    const L = layoutOf(npc);
    const pid = pidOf(game.player);
    const say = (k, label) => ({ id: 'de_ask', arg: `${aid}:${k}`, label });
    if (a.k === 'hideme') {
      if (!act) return { lines: [`The watch wants me, for ${a.data.what}. I've been round everyone I know, and they've all looked at their feet.`, 'You\'ve a house. Three days. That\'s all. They\'ll have forgotten, by then.'], choices: [say('yes', 'Go to my house. Now. Go round by the back.'), say('no', 'I can\'t.'), say('give', 'GUARDS! Here!')] };
      D.done(a);
      if (act === 'yes') {
        D.hide(L, R.rec(a.sid, r.idx), R.pl(pid), game.sim.citizen.home, { why: a.data.what });
        game.sim.changeRep(npc, 20, 'saved');
        D.fact('sheltered', a.sid, `${game.playerName} hid ${nameOf(r)} from the watch, who wanted them for ${a.data.what}.`, { by: pid, who: [R.pl(pid), R.rec(a.sid, r.idx)], wit: D.seenBy(L, npc.rng, [r.idx], 0.3) });
        return { lines: ['I\'ll not forget this. I\'ll sit in the dark, and I won\'t touch anything.'], close: true };
      }
      D.taken(L, r, a.data.what);
      if (act === 'give') {
        game.sim.changeRep(npc, -40, 'betrayed');
        game.sim.addRenown?.(a.sid, 2, 'giving someone up to the watch');
        return { lines: ['You... I thought you were...'], close: true };
      }
      return { lines: ['No. No, I see. Why would you.'], close: true };
    }
    if (a.k === 'search') {
      const h = D.hid.find((q) => q.id === a.data.h);
      const who = h && L.npcs[h.who.idx];
      if (!h) {
        D.done(a);
        return { lines: ['It\'s seen to. Never mind.'] };
      }
      const n = 16;
      if (!act) return { lines: [`It's about ${nameOf(who)}. Somebody says there's been a light on in your house, and you out.`], choices: [say('lie', 'Nobody there but the mice.'), say('door', 'You\'ll not set foot in my house.'), ...(coins(game) >= n ? [say('purse', `(Quietly) Here's ¤${n}. For the mice.`)] : []), say('give', 'In the back room. Be gentle.')] };
      D.done(a);
      const rng = rngOf(npc, game, 0x5e);
      const sharp = (P(r).diligence - 0.5) * 0.5;
      const ok = act === 'lie' ? rng.chance(clamp(0.6 + charm(game) + tieOf(npc, game) * 0.3 - sharp, 0.1, 0.95)) : act === 'door' ? rng.chance(clamp(0.35 + (leads(game, npc.settlement) ? 0.5 : 0) + (game.sim.renown.get(a.sid) || 0) / 80 - (P(r).bravery - 0.5) * 0.5, 0.05, 0.95)) : act === 'purse' ? rng.chance(takes(r, n, PRICE.look, tieOf(npc, game)) + charm(game)) : false;
      if (act === 'purse' && ok) pay(game, npc, n);
      if (ok) return { lines: [act === 'lie' ? 'Mice. Right. Get a cat.' : act === 'door' ? 'All right! I only asked.' : 'Big mice, are they? I\'ve heard of that.'] };
      if (act === 'give') game.sim.changeRep({ rec: who, settlement: L.settlement }, -50, 'betrayed');
      D.found(L, h, game.day, act === 'give' ? 'where they\'d been told to look' : 'behind the flour');
      return { lines: [act === 'give' ? 'Thank you. I know that wasn\'t easy.' : 'I\'ll have a look, all the same. ...And who\'s this, then?'], close: true };
    }
    if (a.k === 'purse') {
      const f = D.S.facts.get(a.data.f);
      const n = a.data.n;
      if (!act) return { lines: [`I saw something, the other day. ${f ? f.text : 'You know what.'}`, `¤${n}, and I'll have seen nothing. I've a very poor memory, when it's paid.`], choices: [...(coins(game) >= n ? [say('pay', `¤${n}. And that's the last of it.`)] : []), say('no', 'Tell whoever you like.'), say('fear', '(Step closer) Say that again.')] };
      D.done(a);
      if (act === 'pay') {
        pay(game, npc, n);
        if (f) delete f.wit;
        return { lines: ['Seen what?'] };
      }
      const rng = rngOf(npc, game, 0xfe);
      const str = ((game.hero && game.hero.stats && game.hero.stats.str) || 2) * 0.05;
      if (act === 'fear' && rng.chance(clamp(0.55 + str - P(r).bravery * 0.5, 0.1, 0.9))) {
        if (f) delete f.wit;
        warm(r, `p:${pid}`, -0.3);
        game.sim.changeRep(npc, -10);
        return { lines: ['I... no. It was dark. I couldn\'t tell you who it was.'] };
      }
      if (f && f.secret) D.out(L, f, game.day, nameOf(r));
      return { lines: ['Have it your way. I\'ve a loud voice, and it\'s market day somewhere.'], close: true };
    }
    // Someone who's lost their heart to you.
    if (!act) return { lines: ['I had it all worked out, what I was going to say. It was very good.', 'Would you... walk out with me? One evening? You can say no.'], choices: [say('yes', 'I\'d like that.'), say('no', 'You\'re very kind. But no.')] };
    D.done(a);
    if (act === 'yes' && !D.wed[pid] && !D.hearts[pid] && grownHero(game)) {
      D.hearts[pid] = { sid: a.sid, idx: r.idx, warm: 0.45, last: game.day };
      r.courting = `p:${pid}`;
      game.sim.changeRep(npc, 6);
      return { lines: ['You would? You *would*. Right. Good. ...I\'ve forgotten where I live.'] };
    }
    game.sim.changeRep(npc, -5);
    return { lines: ['No. Of course. It was only a thought. Watch the step, it\'s icy.'] };
  },

  // ---------------------------------------------------------- an eye kept
  eye(npc, game, arg) {
    const D = game.sim.deeds;
    const L = layoutOf(npc);
    const sid = L.settlement.id;
    const r = npc.rec;
    const pid = pidOf(game.player);
    if (coins(game) < 8) return { lines: ['For nothing? I\'ve a living to make.'] };
    if (arg === undefined || arg === null) {
      const folk = residents(L).filter((q) => q !== r && q.age !== 'child' && !bond(q, r));
      const v = (q) => (q.job === 'mayor' || q.ruler !== undefined ? 4 : 0) + (['noble', 'guard', 'priest'].includes(q.job) ? 2 : 0) + (q.councillor !== undefined ? 2 : 0) + (game.sim.repEntry(sid, q.idx).met ? 1.5 : 0) + (hash4(q.idx, game.day, sid) % 100) / 100;
      return { lines: ['An eye? On whom?'], choices: folk.sort((a, b) => v(b) - v(a)).slice(0, 7).map((q) => ({ id: 'de_eye', arg: String(q.idx), label: `${nameOf(q)} (${jobTitle(q, L.settlement)})` })), back: 'Never mind.' };
    }
    const t = L.npcs[+arg];
    if (!t || !alive(t)) return { lines: ['Who?'] };
    const rng = rngOf(npc, game, 0xe7e);
    if (!rng.chance(watches(r, 8, tieOf(npc, game)) + charm(game))) {
      game.sim.changeRep(npc, -3);
      return { lines: [`Follow ${first(t)} about? I'll do no such thing. What would people say?`] };
    }
    pay(game, npc, 8);
    D.count('spy');
    D.eyes.push({ id: D.next++, sid, pid, eye: r.idx, who: t.idx, day: game.day, due: (game.day + 1) * DAY + 7 * 60 });
    return { lines: [`${first(t)}, is it? I'll be where they are, and they won't know it.`, 'Come and find me in the morning.'] };
  },
  report(npc, game, arg) {
    const D = game.sim.deeds;
    const L = layoutOf(npc);
    const pid = pidOf(game.player);
    const e = D.eyes.find((q) => q.id === +arg);
    if (!e) return { lines: ['I\'ve told you all I know.'] };
    D.eyes = D.eyes.filter((q) => q !== e);
    const q = D.about(L, e.who, game.day, rngOf(npc, game, 0x4e7)) || { text: 'They\'re gone. That\'s all I can tell you.' };
    if (q.fact) {
      const f = D.S.facts.get(q.fact);
      if (f) D.S.facts.tellPid(f, pid);
    }
    if (q.k === 'plot') {
      const th = D.S.thread(q.th);
      told(th, pid, e.who, nameOf(npc.rec));
      hearOf(D.S, th, pid);
    }
    if (q.lever) {
      const K = (D.known[pid] ||= []);
      K.push({ sid: e.sid, idx: e.who, k: q.k, text: q.text, fact: q.fact, day: game.day });
      if (K.length > 12) K.shift();
    }
    return { lines: [q.text, q.lever ? 'Do what you like with it. Leave my name out.' : 'That\'ll be all you get for eight coins.'] };
  },
  lever(npc, game, arg) {
    const [i, act] = String(arg).split(':');
    const D = game.sim.deeds;
    const r = npc.rec;
    const L = layoutOf(npc);
    const sid = L.settlement.id;
    const K = (D.known[pidOf(game.player)] || [])[+i];
    if (!K || K.used) return { lines: ['Do you? Good for you.'] };
    const rng = rngOf(npc, game, 0x1e);
    const say = (k, label) => ({ id: 'de_lever', arg: `${i}:${k}`, label });
    if (!act) return { lines: ['...What sort of thing?'], choices: [say('coin', 'The sort that costs ¤20 to forget.'), say('stop', 'The sort that has to stop. Today.'), say('warn', 'The sort you should be more careful about. Others will notice.'), say('tell', 'The sort everyone ought to hear. (Tell the town)')], back: 'Never mind.' };
    K.used = 1;
    if (act === 'warn') {
      game.sim.changeRep(npc, 14, 'kind');
      return { lines: ['You could\'ve... Thank you. I mean it.'] };
    }
    if (act === 'coin') {
      const n = Math.min(20, Math.floor(r.coins || 0));
      game.sim.changeRep(npc, -25, 'wronged');
      if (!n || !rng.chance(clamp(0.8 - (P(r).bravery - 0.4) * 0.6, 0.2, 0.95))) return { lines: ['Say it, then. Say it out loud, in front of everyone, and tell them what you asked me for.'] };
      r.coins -= n;
      D.S.give(pidOf(game.player), 'coin', n);
      D.count('blackmail');
      const f = D.fact('hush', sid, `${game.playerName} knows something about ${nameOf(r)}, and had ¤${n} not to say it.`, { by: pidOf(game.player), who: [R.pl(pidOf(game.player)), R.rec(sid, r.idx)], wit: D.seenBy(L, rng, [r.idx], 0.3) });
      D.S.facts.tellPid(f, pidOf(game.player));
      return { lines: [`¤${n}. I hope it chokes you.`] };
    }
    if (act === 'stop') {
      game.sim.changeRep(npc, -4);
      if (!rng.chance(clamp(0.55 + charm(game) + tieOf(npc, game) * 0.3, 0.15, 0.95))) return { lines: ['You don\'t know what you\'re talking about.'] };
      if (r.life) {
        if (K.k === 'affair') r.life.affair = null;
        if (K.k === 'thief') r.life.vice = null;
      }
      return { lines: ['...I know. I\'ve been telling myself the same thing.', 'It\'s finished. You\'ve my word.'] };
    }
    // Told.
    game.sim.changeRep(npc, -35, 'betrayed');
    const f = K.fact && D.S.facts.get(K.fact);
    if (f && f.secret && f.data?.deed) D.out(L, f, game.day, game.playerName);
    else {
      if (f && f.secret) D.S.facts.out(f);
      ledger(L, game.day, `${game.playerName} has been telling people about ${nameOf(r)}. ${K.text}`);
      for (const q of residents(L)) if (rng.chance(0.4)) warm(q, `n:${r.idx}`, -0.2);
      const h = K.k === 'hides' && D.hid.find((q) => q.host.t === 'rec' && q.host.idx === r.idx && q.sid === sid);
      if (h) D.found(L, h, game.day, `on ${game.playerName}'s word`);
    }
    return { lines: ['You wouldn\'t. ...You would.'], close: true };
  },

  // ---------------------------------------------------------- hearts
  walk(npc, game) {
    const D = game.sim.deeds;
    const r = npc.rec;
    const pid = pidOf(game.player);
    const sid = layoutOf(npc).settlement.id;
    let c = D.hearts[pid];
    const like = chemistry(r, { ...r, idx: 9000 + (hash4(sid, r.idx, 0x11) % 500), personality: (game.hero && game.hero.personality) || P(r) }) * 0.15;
    if (!c) {
      if (!single(r) || D.wed[pid]) return { lines: ['I\'m spoken for. You\'re kind to ask.'] };
      if (!rngOf(npc, game, 0x3a).chance(clamp(0.35 + tieOf(npc, game) * 0.8 + charm(game) + like, 0.1, 0.97))) {
        game.sim.changeRep(npc, -2);
        return { lines: ['I like you. I do. But not like that. Not yet, anyhow.'] };
      }
      c = D.hearts[pid] = { sid, idx: r.idx, warm: 0.3, last: game.day };
      r.courting = `p:${pid}`;
      return { lines: ['With you? ...Let me get my coat.', '(You walk to the edge of town and back, twice, because neither of you says it\'s late.)'] };
    }
    if (c.last === game.day) return { lines: ['Tomorrow. I\'d like that.'] };
    c.last = game.day;
    c.warm = Math.min(1.2, c.warm + clamp(0.2 + tieOf(npc, game) * 0.2 + like + charm(game), 0.08, 0.45));
    game.sim.changeRep(npc, 3);
    return { lines: [c.warm >= 1 ? 'We\'ve been past this gate three times, you know.' : npc.rng.pick(['Tell me something nobody else here knows. ...Is that true? It isn\'t. Is it?', 'My mother used to say you can tell a person by how they shut a gate. You shut them very well.', 'I counted the days since the last time. Nine. I had to use my toes for the last bit... no, I didn\'t. But nine.']), c.warm >= 1 ? '(You think you know what they\'d say, if you asked.)' : '(You walk, and talk, and it gets dark.)'] };
  },
  propose(npc, game) {
    const D = game.sim.deeds;
    const c = D.hearts[pidOf(game.player)];
    const t = TOKENS.find((i) => countItem(game.player.inv, i) > 0);
    if (!c || c.warm < 1) return { lines: ['You\'re making fun of me.'] };
    if (!t) return { lines: ['With nothing in your hand? I don\'t mind. But my family would.', `(Bring something to give them: ${TOKENS.map((i) => ITEMS[i].name.toLowerCase()).join(', ')}.)`] };
    removeItem(game.player.inv, t, 1);
    c.said = 1;
    game.sim.changeRep(npc, 15);
    return { lines: [`${ITEMS[t].name}? For me? You\'ll have to help me with it, my hands are...`, 'Yes! Go and ask the priest, quick, I\'ve got flour all over me.', '(Any priest of the town can marry you.)'] };
  },
  vows(npc, game) {
    const D = game.sim.deeds;
    const pid = pidOf(game.player);
    const L = layoutOf(npc);
    const c = D.hearts[pid];
    const r = c && L.npcs[c.idx];
    if (!r || !alive(r) || r.migrated) {
      if (c) delete D.hearts[pid];
      return { lines: ['I\'m sorry. There\'s nobody here to marry you to.'] };
    }
    D.marry(pid, L, r, game.day);
    const e = r.ent;
    if (e && !e.dead) e.emoteShow?.('♥', '#ff80a0', 2);
    return { lines: [`${game.playerName}. ${nameOf(r)}. I've known one of you a long time, and the other's been talked about.`, 'Be kind to each other when it\'s easy, so you\'ve had the practice.', `(You and ${first(r)} are married.)`] };
  },
  spouse(npc, game, arg) {
    const D = game.sim.deeds;
    const pid = pidOf(game.player);
    const r = npc.rec;
    const e = game.sim.repEntry(game.sim.repSidOf(npc), r.idx);
    if (arg === 'part') return { lines: ['...Say that again, so I know I heard it.'], choices: [{ id: 'de_spouse', arg: 'gone', label: 'It\'s over. I\'m sorry.' }], back: 'No. Forget it. I\'m tired.' };
    if (arg === 'gone') {
      D.part(pid, 'left');
      return { lines: ['Then go. Leave the lamp, it\'s my mother\'s.'], close: true };
    }
    const lines = [npc.rng.pick(['Better, for seeing you. You\'ve something in your hair. No, leave it.', 'You were gone when I woke. I made too much porridge again.', 'My sister asked if I\'m happy. I said ask me when the roof\'s mended. ...I am, though.'])];
    if (e.supper !== game.day) {
      e.supper = game.day;
      D.S.give(pid, 'bread', 2);
      lines.push('Here. Take this with you. You never eat, out there.');
      // (What they've heard, that you should know.)
      const L = layoutOf(npc);
      const th = D.S.live().find((t) => t.m === 'conspiracy' && t.vars.cap === L.settlement.id && t.vars.ruler?.pid === pid);
      if (th) lines.push('And be careful. People stop talking when I come into the shop. They look at my ring, and they stop.');
    }
    return { lines, choices: [{ id: 'de_spouse', arg: 'part', label: 'I can\'t do this any more.' }], back: 'I\'ll be home for supper.' };
  },

  // ---------------------------------------------------------- an order, to you
  order(npc, game, arg) {
    const [oid, act, x] = String(arg).split(':');
    const D = game.sim.deeds;
    const o = D.orders.find((q) => q.id === +oid);
    if (!o) return { lines: ['That\'s been seen to.'] };
    const L = layoutOf(npc);
    const r = npc.rec;
    const say = (k, label) => ({ id: 'de_order', arg: `${oid}:${k}`, label });
    const done = (line, rep = 8) => {
      D.orders = D.orders.filter((q) => q !== o);
      D.count('obey_you');
      game.sim.changeRep(npc, rep);
      return { lines: [line] };
    };
    if (!act) {
      const choices = [];
      if (o.k === 'collect' && (o.got || coins(game) >= o.n)) choices.push(say('give', o.got ? `Here it is: ¤${o.n}.` : `Here. ¤${o.n}. (Out of your own purse)`));
      if (o.k === 'levy' && coins(game) >= o.n) choices.push(say('give', `¤${o.n}, for the common good.`));
      if (o.k === 'names') choices.push(say('who', 'I\'ve a name for you.'), say('none', 'I asked. Nobody\'s been saying anything.'));
      choices.push(say('no', 'I won\'t do it.'));
      return { lines: [`You\'ve had it from me already: ${D.orderWords(L, o)}`, P(r).kindness > 0.6 ? 'I don\'t like it any more than you do.' : 'It isn\'t a favour I\'m asking.'], choices, back: 'I\'m seeing to it.' };
    }
    if (act === 'give') {
      if (coins(game) < o.n) return { lines: ['This is short.'] };
      removeItem(game.player.inv, 'coin', o.n);
      L.econ.treasury += o.n;
      return done('Good. I\'ll put it in the book.');
    }
    if (act === 'who') {
      const folk = residents(L).filter((q) => q !== r && q.age !== 'child' && !['mayor', 'guard'].includes(q.job)).sort((a, b) => P(b).temper - P(a).temper).slice(0, 5);
      return { lines: ['Go on.'], choices: folk.map((q) => say(`name:${q.idx}`, nameOf(q))), back: 'On second thoughts...' };
    }
    if (act === 'name') {
      const q = L.npcs[+x];
      if (!q) return { lines: ['Who?'] };
      game.sim.changeRep({ rec: q, settlement: L.settlement }, -25, 'betrayed');
      q.mood = clamp((q.mood ?? 0.5) - 0.2, 0, 1);
      ledger(L, game.day, `${nameOf(q)} was asked up to the hall, and came back quieter. ${game.playerName} had been asking questions, the day before.`);
      return done(`${first(q)}. I thought so. I'll have a word with them.`, 12);
    }
    if (act === 'none') {
      if (rngOf(npc, game, 0x90).chance(clamp(0.45 + charm(game) + tieOf(npc, game) * 0.4 + (P(r).kindness - 0.5) * 0.5, 0.1, 0.95))) return done('Nobody? ...Well. Good. That\'s good, isn\'t it.', 2);
      D.refuse(o, true);
      return { lines: ['Nobody. In this town. I see. Let\'s hope that\'s true.'] };
    }
    const res = D.refuse(o);
    return { lines: [P(r).kindness > 0.55 ? 'No. ...No, I don\'t suppose I would, either.' : 'You\'d do well to think about where you live.', ...(res.with ? [`(${res.with.join(' and ')}, of the watch, heard that. They've said the same.)`] : res.fined ? [`(¤${res.fined} is added to what you owe the town.)`] : [])] };
  },
  owed(npc, game, arg) {
    const [oid, act] = String(arg).split(':');
    const D = game.sim.deeds;
    const o = D.orders.find((q) => q.id === +oid);
    if (!o) return { lines: ['They\'ve sent somebody already.'] };
    const r = npc.rec;
    const has = Math.floor(r.coins || 0);
    const say = (k, label) => ({ id: 'de_owed', arg: `${oid}:${k}`, label });
    if (!act) return { lines: [has >= o.n ? `I have it. It was for the winter. ¤${o.n}, isn't it.` : `I haven't got it. I've ¤${has}, and that's supper till the end of the week.`], choices: [say('take', has >= o.n ? 'I\'m sorry. I\'ll have to take it.' : `Then I'll take the ¤${has}.`), say('own', `Keep it. I'll pay it. (¤${o.n})`), say('not', 'I never found you in. You weren\'t in.')], back: 'I\'ll come back.' };
    if (act === 'take') {
      const n = Math.min(has, o.n);
      r.coins = has - n;
      D.S.give(pidOf(game.player), 'coin', n);
      o.got = 1;
      game.sim.changeRep(npc, -22, 'wronged');
      r.mood = clamp((r.mood ?? 0.5) - 0.2, 0, 1);
      return { lines: ['Take it, then. Mind you count it.', '(Bring it to whoever sent you.)'] };
    }
    if (act === 'own') {
      if (coins(game) < o.n) return { lines: ['With what? You\'re as poor as I am.'] };
      o.got = 1;
      game.sim.changeRep(npc, 25, 'kind');
      return { lines: ['You? Why would you... I don\'t know what to say.', `(Give ¤${o.n} of your own to whoever sent you.)`] };
    }
    game.sim.changeRep(npc, 15, 'kind');
    D.refuse(o, true);
    return { lines: ['I was out all day. Everyone saw me go.'] };
  },

  // ---------------------------------------------------------- an order, from you
  command(npc, game, arg) {
    const D = game.sim.deeds;
    const [k, act] = String(arg ?? '').split(':');
    const r = npc.rec;
    const L = layoutOf(npc);
    const sid = L.settlement.id;
    const pid = pidOf(game.player);
    const day = game.day;
    if (!k) return { lines: ['Yes? What is it to be?'], choices: [{ id: 'de_command', arg: 'collect', label: 'Collect what\'s owed to the town.' }, { id: 'de_command', arg: 'names', label: 'Find out who\'s been speaking against me.' }, { id: 'de_command', arg: 'clear', label: 'Clear the square. All of it.' }, { id: 'de_command', arg: 'rest', label: 'Go home early. You look tired.' }], back: 'Nothing. Carry on.' };
    if (!leads(game, npc.settlement)) return { lines: ['You don\'t give the orders here.'] };
    const rng = rngOf(npc, game, 0xc0);
    if (k === 'rest') {
      D.last[`y${pid}`] = day;
      game.sim.changeRep(npc, 8, 'kind');
      return { lines: ['Home? In daylight? My children won\'t know who I am.'] };
    }
    const T = game.sim.office.of(sid);
    if (!act) {
      D.last[`y${pid}`] = day;
      if (rng.chance(obeys(r, ORDERS[k].cruel, tieOf(npc, game)) + charm(game))) {
        const got = D.obeyed(L, r, k, day, rng);
        if (T && T.holder) for (const f of ['poor', 'farmers']) T.favour[f] = clamp((T.favour[f] || 0) - 3, -30, 30);
        return { lines: [got ? `It's done. ${got}.` : 'I went round. There\'s nothing to be had.'] };
      }
      D.count('refuse');
      D.fact('refused', sid, `${nameOf(r)} of the watch in ${L.settlement.name} was told by ${game.playerName} to ${ORDERS[k].words}, and wouldn't.`, { w: 3, open: true, by: pid, who: [R.rec(sid, r.idx), R.pl(pid)] });
      return { lines: ['No.', { collect: 'I know what\'s in their cupboards. I\'ve looked. There isn\'t anything.', names: 'You want me to write down what people say when they\'re tired and cross. I won\'t.', clear: 'My mother sells eggs on that square.' }[k]], choices: [{ id: 'de_command', arg: `${k}:insist`, label: 'That wasn\'t a question.' }, { id: 'de_command', arg: `${k}:let`, label: 'You\'re right. Forget I asked.' }, { id: 'de_command', arg: `${k}:badge`, label: 'Then give me your badge.' }] };
    }
    if (act === 'let') {
      game.sim.changeRep(npc, 15, 'kind');
      L.econ.unrest = Math.max(0, (L.econ.unrest || 0) - 0.08);
      ledger(L, day, `${nameOf(r)} of the watch told ${game.playerName} no, and ${game.playerName} listened. People have been smiling about it.`);
      return { lines: ['...Thank you. I didn\'t sleep last night, thinking you might ask.'] };
    }
    if (act === 'insist' && rng.chance(clamp(0.6 - P(r).bravery * 0.6 + charm(game) + tieOf(npc, game) * 0.2, 0.08, 0.85))) {
      game.sim.changeRep(npc, -15);
      D.obeyed(L, r, k, day, rng);
      return { lines: ['It\'s done. Don\'t ask me how it went.'] };
    }
    if (act === 'insist') return { lines: ['And that wasn\'t an answer you could change.'], choices: [{ id: 'de_command', arg: `${k}:let`, label: 'All right. Leave it.' }, { id: 'de_command', arg: `${k}:badge`, label: 'Then give me your badge.' }] };
    retrain(L, r, 'laborer', rng);
    if (r.ent && !r.ent.dead) r.ent.look = r.look;
    game.sim.changeRep(npc, -30, 'wronged');
    L.econ.unrest = Math.min(3, (L.econ.unrest || 0) + 0.15);
    if (T && T.holder) T.favour.guards = clamp((T.favour.guards || 0) - 6, -30, 30);
    ledger(L, day, `${game.playerName} had ${nameOf(r)}'s badge, for refusing an order. A good many people have bought ${first(r)} a drink since.`);
    return { lines: ['Here. Mind the pin. It\'s sharp.'], close: true };
  },
};

// The charges dropped (not the record, nor what people saw).
export function settleCharges(game, sid) {
  game.sim.justice.pending.delete(sid);
  game.wanted.delete(sid);
  for (const g of game.guardsOf(sid)) if (g.threat === game.player) g.calmDown?.(true);
}

// A purse held out as they put a hand on your shoulder (see HaltWindow):
// what they say, and whether they took it.
export function purseAtHalt(game, guard) {
  const n = priceOf(game, guard.settlement.id);
  const r = ANSWERS.purse(guard, game, String(n));
  const ok = !game.sim.justice.pendingIn(guard.settlement.id).length && !game.isWanted(guard.settlement.id);
  return { ok, line: r.lines[0] };
}
