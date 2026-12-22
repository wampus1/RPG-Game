// (Round 154) What anyone may do: a purse slipped into a hand, someone
// hidden from the watch, an eye kept on a neighbour, a courtship, an order
// refused. The same deeds, weighed the same way, whoever does them: one of
// the townsfolk to another, one playing to one of the townsfolk, or one of
// the townsfolk to one playing.
//
// Each has a side of it that's only a matter of who someone is (`takes`,
// `obeys`, `hides`, `watches`), and those are asked of everyone alike. What
// comes of a deed is real: coin changes hands, charges are dropped, people
// go to ground in a real house; and it's kept as a fact, often a secret one
// (see saga/facts.js), which somebody may have seen.
//
//   daily(L, day, rng)     the townsfolk's own, a few a week in a town
//   asks                   what they've come to someone playing about
//   word(d, ctx)           what a leader who plays decided, of an item put
//                          before them (see office.js and crown.js)
//
// How one playing does them is in game/deedtalk.js.
import { alive, ledger, setOverride, mayorOf, DAY } from './econ.js';
import { P, bond, CLOSE, residents, has, nameOf } from './mind/common.js';
import { opinionOf, remember, warm } from './mind/memory.js';
import { hash4, clamp, RNG } from '../util/rng.js';
import { retrain } from '../entities/npcgen.js';
import { shortTitle } from './realms.js';
import { R, pidOf, playerOf, playerName } from './saga/refs.js';

const NOON = 12 * 60;
export const HIDE_DAYS = 3;
export const COLD_HOURS = 8; // this long out of sight, and the watch gives it up
const ASKS = 3; // the most waiting on one playing at once
const first = (r) => r.name.first;
const grown = (r) => r && alive(r) && !r.away && !r.migrated && !r.visitor && r.age !== 'child' && r.captive === undefined;
const held = (r) => !!(r.life && (r.life.held || (r.life.jailUntil && r.life.jailUntil > 0)));
const plain = (c) => (c ? c.name.replace(/^The /, '') : 'realm');
const cap = (t) => t[0].toUpperCase() + t.slice(1);

// ------------------------------------------------------------ who'd do what
// What it'd take to turn someone's head, by what's asked of them.
export const PRICE = { minor: 15, moderate: 45, severe: 160, look: 14, forget: 18, book: 60 };

// Would `r` take `n` coins for something worth `price`? (0..1) The poor and
// the shrewd sooner; the careful and the devout, hardly ever.
export function takes(r, n, price, tie = 0) {
  const p = P(r);
  const need = clamp((45 - (r.coins || 0)) / 90, -0.15, 0.4);
  return clamp(0.4 + need + (has(r, 'shrewd') ? 0.12 : 0) - (has(r, 'devout') ? 0.2 : 0) - (p.diligence - 0.5) * 0.9 - (p.kindness - 0.5) * 0.15 + tie * 0.2 + clamp(n / Math.max(1, price) - 1, -1, 1.2) * 0.35, 0.02, 0.95);
}

// Told to do something `cruel` (0: a night on the wall; 1: put a family out
// in the snow) by someone they think `tie` of (-1..1): do they do it?
export function obeys(r, cruel, tie = 0) {
  const p = P(r);
  return clamp(0.72 + (p.diligence - 0.5) * 0.5 - cruel * (0.25 + p.kindness * 0.7) + tie * 0.3 - (p.bravery - 0.5) * 0.3, 0.05, 0.97);
}

// Would they hide someone they think `tie` of, wanted for something this
// bad (1..3)?
export function hides(r, tie, sev = 1) {
  const p = P(r);
  return clamp(0.05 + tie * 0.75 + (p.kindness - 0.5) * 0.7 + (p.bravery - 0.5) * 0.5 - (p.diligence - 0.5) * 0.25 - sev * 0.1 - (r.job === 'guard' || r.job === 'mayor' ? 0.5 : 0), 0, 0.95);
}

// Would they keep an eye on someone, for `n` coins?
export function watches(r, n, tie = 0) {
  const p = P(r);
  return clamp(0.3 + (n - 8) / 30 + (p.sociability - 0.5) * 0.4 - (p.kindness - 0.5) * 0.4 - (p.diligence - 0.5) * 0.2 + tie * 0.35, 0.05, 0.95);
}

// The orders a leader gives: `cruel`, how it sits with whoever's told to.
export const ORDERS = {
  collect: { cruel: 0.55, words: 'collect what\'s owed, whoever it is owes it', short: 'collect a debt' },
  names: { cruel: 0.5, words: 'bring them the names of those who\'ve been speaking against the hall', short: 'give names' },
  clear: { cruel: 0.75, words: 'clear the square, and never mind who\'s on it', short: 'clear the square' },
  levy: { cruel: 0.2, words: 'give up something for the common good', short: 'give to the levy' },
};

export class Deeds {
  constructor(game, sim) {
    this.game = game;
    this.sim = sim;
    this.next = 1;
    this.hid = []; // { id, sid, who (ref), host (ref), b, since, until, why, sev, asked }
    this.eyes = []; // { id, sid, pid, eye, who, due, day }
    this.asks = []; // { id, pid, sid, idx, k, until, data }
    this.orders = []; // { id, pid, sid, idx, k, n, who, until, got }
    this.blind = {}; // `${sid}:${idx}` -> until (abs): a guard paid to look elsewhere
    this.hearts = {}; // pid -> { sid, idx, warm, last, said }
    this.wed = {}; // pid -> { sid, idx, day }
    this.fooled = {}; // realm id -> { civ, until }: fed false letters about that realm's strength
    this.known = {}; // pid -> [{ sid, idx, k, text, fact, used }]: what they've found out about people
    this.last = {}; // what was done last, and when, so nothing's done to death
    this.tally = {};
  }

  get S() {
    return this.sim.saga;
  }

  count(k) {
    this.tally[k] = (this.tally[k] || 0) + 1;
  }

  // How `r` feels about someone (a ref): -1..1.
  tie(L, r, who) {
    if (who.t === 'pl') return this.S.asPid(who.pid, () => this.sim.opinion({ rec: r, settlement: L.settlement, layout: L }) / 100) || 0;
    const o = who.sid === L.settlement.id ? L.npcs[who.idx] : null;
    return o ? clamp(opinionOf(r, `n:${o.idx}`) + (CLOSE[bond(r, o)] || 0) * 0.8, -1, 1) : 0;
  }

  // A secret (or not), kept with the world's others.
  fact(k, sid, text, o = {}) {
    const s = this.game.world.ow.settlements[sid];
    return this.S.facts.add({ k, w: o.w ?? 2, sid, civs: s && s.civ ? [s.civ.id] : [], text, who: o.who, by: o.by, secret: o.open ? undefined : true, wit: o.wit || null, because: o.because, data: { deed: k, ...(o.data || {}) } });
  }

  // Someone who might have seen (or nobody).
  seenBy(L, rng, not, chance = 0.4) {
    if (!rng.chance(chance)) return null;
    const o = residents(L).filter((r) => grown(r) && !not.includes(r.idx));
    return o.length ? R.rec(L.settlement.id, rng.pick(o).idx) : null;
  }

  // ------------------------------------------------------------ a purse
  // (Anyone held overnight, the night before the mayor hears it: a word with
  // the guard on the door. True: they walked. See Society.trials.)
  slip(L, r, day, rng) {
    const fine = { minor: 20, moderate: 34 }[r.life?.held?.crime === 'theft' ? 'minor' : 'moderate'];
    const g = rng.pick(residents(L).filter((q) => q.job === 'guard' && q !== r));
    const n = Math.min(Math.floor(r.coins || 0), Math.round(fine * 1.3));
    if (!g || n < 8 || !rng.chance(0.55 - (P(r).diligence - 0.5) * 0.5)) return false;
    if (!rng.chance(takes(g, n, fine, this.tie(L, g, R.rec(L.settlement.id, r.idx))))) {
      if (rng.chance(0.3)) ledger(L, day, `${nameOf(r)} offered ${nameOf(g)} of the watch a purse to leave the door on the latch. ${first(g)} told the mayor, and kept the purse for the poor box.`);
      return false;
    }
    r.coins -= n;
    g.coins = (g.coins || 0) + n;
    this.count('bribe');
    this.fact('bribe', L.settlement.id, `${nameOf(g)} of the watch took ¤${n} from ${nameOf(r)}, and left the cell door on the latch.`, { who: [R.rec(L.settlement.id, g.idx), R.rec(L.settlement.id, r.idx)], wit: this.seenBy(L, rng, [r.idx, g.idx], 0.55) });
    ledger(L, day, `${nameOf(r)} was let go this morning. The watch says there was some mistake.`);
    return true;
  }

  // Is this guard looking the other way?
  looksAway(rec, sid) {
    const k = `${sid}:${rec.idx}`;
    if (this.blind[k] === undefined) return false;
    if (this.blind[k] > this.sim.abs) return true;
    delete this.blind[k];
    return false;
  }

  // ------------------------------------------------------------ someone hidden
  hiddenOne(who) {
    return this.hid.find((h) => h.who.t === who.t && (who.t === 'pl' ? h.who.pid === who.pid : h.who.sid === who.sid && h.who.idx === who.idx)) || null;
  }

  // Is this house open to `pid` (someone's hiding them in it)?
  guestIn(sid, b, pid) {
    return this.hid.some((h) => h.who.t === 'pl' && h.who.pid === pid && h.sid === sid && h.b === b);
  }

  hide(L, who, host, b, o = {}) {
    const h = { id: this.next++, sid: L.settlement.id, who, host, b, since: this.sim.abs, until: this.sim.abs + (o.days ?? HIDE_DAYS) * DAY, why: o.why || 'something', sev: o.sev || 1, in: 0 };
    this.hid.push(h);
    this.count('shelter');
    if (who.t === 'rec') {
      const r = L.npcs[who.idx];
      const B = L.buildings[b];
      if (r && B) {
        setOverride(r, this.sim.abs, h.until, 'hide', { place: 'house', building: b });
        if (r.ent && !r.ent.dead) r.ent.activity = null;
      }
    }
    return h;
  }

  unhide(h) {
    this.hid = this.hid.filter((q) => q !== h);
    if (h.who.t !== 'rec') return;
    const r = this.sim.layoutOf(h.sid)?.npcs[h.who.idx];
    if (r && r.override && r.override.act === 'hide') r.override = null;
  }

  // The watch wants `r`, and somebody opens their door first. (True: gone to
  // ground. See Society.offscreenCrime.)
  goToGround(L, r, what, day, rng) {
    const sid = L.settlement.id;
    const me = R.rec(sid, r.idx);
    const host = residents(L).filter((q) => q !== r && grown(q) && q.home !== null && q.home !== undefined && !held(q)).map((q) => ({ q, v: hides(q, this.tie(L, q, me), 1) + rng.next() * 0.2 })).filter((o) => o.v > 0.45).sort((a, b) => b.v - a.v)[0];
    if (host && rng.chance(0.6)) {
      this.hide(L, me, R.rec(sid, host.q.idx), host.q.home, { why: what });
      warm(r, `n:${host.q.idx}`, 0.25);
      this.fact('sheltered', sid, `${nameOf(host.q)} hid ${nameOf(r)} from the watch, who wanted them for ${what}.`, { who: [R.rec(sid, host.q.idx), me], wit: this.seenBy(L, rng, [r.idx, host.q.idx], 0.35) });
      ledger(L, day, `The watch went to ${first(r)}'s door about ${what}, and there was nobody in. The neighbours all say so, in the same words.`);
      return true;
    }
    // Nobody here will: is there someone playing, with a door of their own?
    for (const { pid } of this.S.players()) {
      const c = this.S.asPid(pid, () => this.sim.citizen);
      if (!c || c.sid !== sid || c.home === null || c.home === undefined || this.tie(L, r, R.pl(pid)) < 0.05) continue;
      if (this.ask(pid, L, r, 'hideme', { what }, 1, `${nameOf(r)} is looking for you in ${L.settlement.name}. They're out of breath and they've lost a shoe.`)) {
        r.life.lowUntil = day + 3;
        return true;
      }
    }
    return false;
  }

  // Found (or given up): the one hidden to the cells, and a word for whoever
  // hid them.
  found(L, h, day, how) {
    const sid = L.settlement.id;
    this.unhide(h);
    if (h.who.t === 'rec') {
      const r = L.npcs[h.who.idx];
      if (r && alive(r)) (r.life ||= {}).held = { crime: 'theft', day, victim: null };
      if (h.host.t === 'rec') {
        const q = L.npcs[h.host.idx];
        const fine = Math.min(12, Math.floor(q?.coins || 0));
        if (q) {
          q.coins -= fine;
          q.mood = clamp((q.mood ?? 0.5) - 0.15, 0, 1);
          remember(q, { k: 'wronged', v: -0.4, s: 0.4, x: 'fined' }, day);
        }
        ledger(L, day, `The watch found ${nameOf(r)} in ${q ? nameOf(q) : 'someone'}'s house, ${how}. ${q ? `${first(q)} was fined ¤${fine}, and said they'd do it again.` : ''}`);
      } else {
        ledger(L, day, `The watch found ${nameOf(r)} in ${playerName(this.game, h.host.pid, this.S)}'s house, ${how}.`);
        this.S.asPid(h.host.pid, () => {
          this.sim.loseRenown?.(sid, 4);
          this.sim.justice.commit(sid, 'sheltering', { known: true, silent: false, desc: `Hiding ${nameOf(r)} from the watch` });
        });
      }
    }
  }

  // ------------------------------------------------------------ what's to be known of someone
  // What a pair of eyes would see of `idx`, in a day: { text, k, fact, lever
  // (something they'd pay to keep quiet) }.
  about(L, idx, day, rng) {
    const S = this.S;
    const sid = L.settlement.id;
    const r = L.npcs[idx];
    if (!r || !alive(r)) return null;
    const out = [];
    for (const th of S.live()) {
      if (th.m !== 'conspiracy' || th.vars.cap !== sid) continue;
      const m = th.vars.mem.find((q) => q.idx === idx);
      if (!m) continue;
      const o = th.vars.mem.find((q) => q !== m);
      out.push({ k: 'plot', th: th.id, of: th.vars.mem[0].idx, v: 5, lever: true, text: `${first(r)} goes out after dark, and not to the tavern. ${o ? `So does ${o.name}. They don't walk together, and they come back an hour apart.` : 'They came back with mud on their boots, and lied about it.'}` });
    }
    for (const f of S.facts.list) {
      if (!f.secret) continue;
      const c = f.data && f.data.c && S.thread(f.data.th);
      if (!(f.who || []).some((q) => q.t === 'rec' && q.sid === sid && q.idx === idx) && !(c && c.vars.c?.some((q) => q.k === f.data.c && q.ref.sid === sid && q.ref.idx === idx))) continue;
      out.push({ k: 'fact', fact: f.id, v: 4 + f.w * 0.2, lever: true, text: f.text });
    }
    const h = this.hid.find((q) => q.host.t === 'rec' && q.host.sid === sid && q.host.idx === idx && q.who.t === 'rec');
    if (h) out.push({ k: 'hides', v: 4, lever: true, text: `There's an extra plate at ${first(r)}'s table. Somebody's in that house who doesn't come out: ${nameOf(L.npcs[h.who.idx])}.` });
    if (r.life?.affair) out.push({ k: 'affair', v: 3.5, lever: true, text: `${first(r)} has been meeting ${nameOf(L.npcs[r.life.affair.with])} behind the granary. They always take a lamp, and it's never lit.` });
    if (r.life?.vice === 'thief') out.push({ k: 'thief', v: 3, lever: true, text: `${first(r)}'s hands go into other people's pockets. I counted twice.` });
    if (r.courting) out.push({ k: 'sweet', v: 1.5, text: `${first(r)} is in love. They've had their hair cut twice this week.` });
    const worst = Object.entries(r.op || {}).filter(([k, v]) => k.startsWith('n:') && v < -0.35).sort((a, b) => a[1] - b[1])[0];
    if (worst && L.npcs[+worst[0].slice(2)]) out.push({ k: 'hates', v: 1.2, text: `They cross the street when they see ${nameOf(L.npcs[+worst[0].slice(2)])} coming. Yesterday they hid behind a cow.` });
    if ((r.coins || 0) > 120) out.push({ k: 'rich', v: 1, text: `They've more put by than they let on: they counted it by the window. ¤${Math.round(r.coins / 10) * 10}, or near it.` });
    if (!out.length) return { k: 'none', v: 0, text: rng.pick([`Work, home, supper, bed. If ${first(r)} has a secret, it's how anyone can be that dull.`, `Nothing. They talked to their hens for a while.`, `I followed ${first(r)} all day, and now I know the price of turnips.`]) };
    return out.sort((a, b) => b.v - a.v)[0];
  }

  // ------------------------------------------------------------ they come to you
  waiting(pid, sid = null, idx = null) {
    return this.asks.filter((a) => a.pid === pid && (sid === null || (a.sid === sid && a.idx === idx)));
  }

  ask(pid, L, r, k, data, days, line) {
    if (this.asks.some((a) => a.pid === pid && a.k === k) || this.waiting(pid).length >= ASKS) return null;
    const a = { id: this.next++, pid, sid: L.settlement.id, idx: r.idx, k, until: this.sim.abs + days * DAY, data };
    this.asks.push(a);
    this.S.tell(pid, line, '#f0d8a0');
    return a;
  }

  done(a) {
    this.asks = this.asks.filter((q) => q !== a);
  }

  // Left waiting too long.
  lapse(a) {
    this.done(a);
    const L = this.sim.layoutOf(a.sid);
    const r = L && L.npcs[a.idx];
    if (!r || !alive(r)) return;
    if (a.k === 'hideme') this.taken(L, r, a.data.what);
    else if (a.k === 'search') {
      const h = this.hid.find((q) => q.id === a.data.h);
      if (h) this.found(L, h, this.game.day, 'after knocking twice and getting no answer');
    } else if (a.k === 'purse') this.spill(a);
  }

  taken(L, r, what) {
    (r.life ||= {}).held = { crime: 'theft', day: this.game.day, victim: null };
    ledger(L, this.game.day, `${nameOf(r)} was taken in by the watch for ${what || 'theft'}. They'd been knocking on doors.`);
  }

  // Something they know of you, told.
  spill(a) {
    const f = this.S.facts.get(a.data.f);
    const L = this.sim.layoutOf(a.sid);
    if (!f || !f.secret || !L) return;
    this.out(L, f, this.game.day, nameOf(L.npcs[a.idx]));
  }

  // One of these secrets comes out: what it does to whoever did it.
  out(L, f, day, who) {
    this.S.facts.out(f);
    this.count('told');
    ledger(L, day, `It's all over ${L.settlement.name}: ${f.text}${who ? ` (${who} saw it.)` : ''}`);
    const e = L.econ;
    if (f.data.deed === 'bribe') e.unrest = Math.min(3, (e.unrest || 0) + 0.12);
    for (const q of f.who || []) {
      if (q.t === 'rec') {
        const r = this.sim.layoutOf(q.sid)?.npcs[q.idx];
        if (!r || !alive(r)) continue;
        r.mood = clamp((r.mood ?? 0.5) - 0.12, 0, 1);
        for (const o of residents(L)) if (o !== r && hash4(o.idx, f.id, 0x0d) % 100 < 35) warm(o, `n:${r.idx}`, f.data.deed === 'sheltered' ? (P(o).kindness - 0.45) * 0.4 : -0.12);
      } else if (q.t === 'pl') {
        this.S.asPid(q.pid, () => {
          if (f.data.deed === 'bribe') this.sim.justice.commit(L.settlement.id, 'bribery', { known: true, desc: 'Bribing an officer of the town' });
          this.sim.loseRenown?.(L.settlement.id, 3);
        });
        this.S.tell(q.pid, `It's out in ${L.settlement.name}: ${f.text}`, '#ff9080');
      }
    }
  }

  // ------------------------------------------------------------ the townsfolk's own days
  daily(L, day, rng) {
    if (!L.econ || L.settlement.deserted || L.settlement.haven) return;
    this.secrets(L, day, rng);
    this.searches(L, day, rng);
    if (rng.chance(0.09)) this.snoop(L, day, rng);
    if ((L.econ.unrest || 0) > 0.3 && rng.chance(0.09)) this.command(L, day, rng);
    this.toLeaders(L, day, rng);
    this.toPlayers(L, day, rng);
  }

  // Those who saw something: some of them talk, in the end.
  secrets(L, day, rng) {
    const sid = L.settlement.id;
    for (const f of this.S.facts.list.slice()) {
      if (!f.secret || !f.wit || f.sid !== sid || !f.data || !f.data.deed || f.wit.sid !== sid) continue;
      const w = L.npcs[f.wit.idx];
      if (!w || !alive(w)) {
        delete f.wit;
        continue;
      }
      const p = P(w);
      if (rng.chance(0.03 + p.sociability * 0.06 + p.diligence * 0.03)) this.out(L, f, day, nameOf(w));
      else {
        // (Or thinks of a better use for it.)
        const pl = (f.who || []).find((q) => q.t === 'pl');
        if (pl && p.kindness < 0.5 && rng.chance(0.2)) this.ask(pl.pid, L, w, 'purse', { f: f.id, n: 15 + rng.int(0, 15) }, 2, `${nameOf(w)} would like a word with you in ${L.settlement.name}. They were smiling when they said it.`);
      }
    }
  }

  // The watch looks for those in hiding.
  searches(L, day, rng) {
    const sid = L.settlement.id;
    for (const h of this.hid.filter((q) => q.sid === sid && q.who.t === 'rec')) {
      const r = L.npcs[h.who.idx];
      if (!r || !alive(r) || r.migrated || r.away) {
        this.unhide(h);
        continue;
      }
      if (h.until <= this.sim.abs) {
        this.unhide(h);
        (r.life ||= {}).lowUntil = day + 6;
        if (h.host.t === 'pl') {
          this.S.asPid(h.host.pid, (p) => {
            this.sim.changeRep({ rec: r, settlement: L.settlement }, 40, 'saved');
            const n = Math.min(12, Math.floor((r.coins || 0) / 2));
            r.coins = (r.coins || 0) - n;
            if (n) this.S.give(h.host.pid, 'coin', n);
            void p;
          });
          this.S.tell(h.host.pid, `The watch has stopped asking after ${nameOf(r)}, who has gone home, and left you what they had on the table. There's half a cheese, and a good hat.`, '#a0ffb0');
        }
        continue;
      }
      if (h.host.t === 'rec') {
        const q = L.npcs[h.host.idx];
        if (rng.chance(0.14)) this.found(L, h, day, q && P(q).bravery < 0.4 ? 'on the word of the one who\'d hidden them, who hadn\'t slept' : 'under a pile of sacking');
      } else if (!h.asked && rng.chance(0.7)) {
        const g = rng.pick(residents(L).filter((q) => q.job === 'guard'));
        if (g && this.ask(h.host.pid, L, g, 'search', { h: h.id }, 1, `${nameOf(g)} of the watch wants to ask you about ${nameOf(r)}. (Find them in ${L.settlement.name}.)`)) h.asked = true;
      }
    }
  }

  // Someone with too much time keeps an eye on someone else, and finds
  // something: and tells, or thinks of the money.
  snoop(L, day, rng) {
    const sid = L.settlement.id;
    const ppl = residents(L).filter((r) => grown(r) && !held(r));
    const a = ppl.filter((r) => P(r).sociability > 0.5).sort((x, y) => P(x).kindness - P(y).kindness)[rng.int(0, 2)];
    const b = a && ppl.filter((r) => r !== a && !bond(a, r)).map((r) => ({ r, q: this.about(L, r.idx, day, rng) })).filter((o) => o.q && o.q.lever && o.q.k !== 'plot').sort(() => rng.next() - 0.5)[0];
    if (!b) return;
    this.count('spy');
    const n = Math.min(18, Math.floor((b.r.coins || 0) * 0.4));
    if (P(a).kindness < 0.4 && n >= 5) {
      b.r.coins -= n;
      a.coins = (a.coins || 0) + n;
      warm(b.r, `n:${a.idx}`, -0.5);
      this.count('blackmail');
      this.fact('hush', sid, `${nameOf(a)} knows something about ${nameOf(b.r)}, and has ¤${n} not to say it.`, { who: [R.rec(sid, a.idx), R.rec(sid, b.r.idx)], wit: this.seenBy(L, rng, [a.idx, b.r.idx], 0.3), because: b.q.fact ? [b.q.fact] : undefined });
    } else if (b.q.fact && this.S.facts.get(b.q.fact)?.data?.deed) this.out(L, this.S.facts.get(b.q.fact), day, nameOf(a));
    else {
      remember(a, { k: 'rumour_bad', w: `n:${b.r.idx}`, n: first(b.r), v: -0.5, s: 0.5 }, day);
      ledger(L, day, `${nameOf(a)} has been saying things about ${nameOf(b.r)}, and the whole tavern can do the voice by now.`);
    }
  }

  // The hall gives an order that doesn't sit well, and whoever's given it
  // does it, or doesn't.
  command(L, day, rng) {
    const sid = L.settlement.id;
    if (this.sim.office.governs(L) || (this.last[`o${sid}`] ?? -99) > day - 6) return null;
    const m = mayorOf(L);
    const g = rng.pick(residents(L).filter((r) => r.job === 'guard' && grown(r)));
    if (!grown(m) || !g) return null;
    this.last[`o${sid}`] = day;
    return this.told(L, m, g, rng.pick(['collect', 'names', 'clear']), day, rng);
  }

  // `m` tells `g` to: what comes of it. (`m`: a record, or null when it's
  // someone playing who said it: then only whether they'd do it.)
  told(L, m, g, k, day, rng) {
    const sid = L.settlement.id;
    const O = ORDERS[k];
    const mine = R.rec(sid, g.idx);
    if (rng.chance(obeys(g, O.cruel * (0.8 + P(m).temper * 0.4), this.tie(L, g, R.rec(sid, m.idx))))) {
      this.obeyed(L, g, k, day, rng);
      return 'obeyed';
    }
    this.count('refuse');
    const f = this.fact('refused', sid, `${nameOf(g)} of the watch in ${L.settlement.name} was told to ${O.words}, and wouldn't.`, { w: 3, open: true, who: [mine, R.rec(sid, m.idx)] });
    for (const q of residents(L)) if (q !== g && q !== m && rng.chance(0.4)) warm(q, `n:${g.idx}`, 0.2);
    if (P(m).kindness + rng.next() * 0.3 > 0.68) {
      ledger(L, day, `${f.text} ${nameOf(m)} thought about it overnight, and took the order back.`);
      L.econ.unrest = Math.max(0, (L.econ.unrest || 0) - 0.12);
      return 'taken_back';
    }
    retrain(L, g, 'laborer', rng);
    if (g.ent && !g.ent.dead) g.ent.look = g.look;
    warm(g, `n:${m.idx}`, -0.6);
    L.econ.unrest = Math.min(3, (L.econ.unrest || 0) + 0.15);
    ledger(L, day, `${f.text} ${nameOf(m)} had their badge. A good many people have bought ${first(g)} a drink since.`);
    return 'dismissed';
  }

  // An order carried out.
  obeyed(L, g, k, day, rng) {
    const e = L.econ;
    this.count('obeyed');
    if (k === 'collect') {
      const r = residents(L).filter((q) => grown(q) && q !== g && !['mayor', 'guard', 'noble'].includes(q.job) && (q.coins || 0) >= 4).sort((a, b) => a.coins - b.coins)[rng.int(0, 2)];
      if (!r) return null;
      const n = Math.min(12, Math.floor(r.coins * 0.6));
      r.coins -= n;
      e.treasury += n;
      r.mood = clamp((r.mood ?? 0.5) - 0.2, 0, 1);
      warm(r, `n:${g.idx}`, -0.35);
      e.unrest = Math.min(3, (e.unrest || 0) + 0.06);
      ledger(L, day, `${nameOf(g)} of the watch took ¤${n} from ${nameOf(r)}, who owed it, and had been hoping nobody would come.`);
      return `¤${n}, from ${nameOf(r)}`;
    }
    if (k === 'names') {
      const r = residents(L).filter((q) => grown(q) && q !== g && !['mayor', 'guard'].includes(q.job)).sort((a, b) => P(b).temper - P(a).temper)[rng.int(0, 3)];
      if (!r) return null;
      r.mood = clamp((r.mood ?? 0.5) - 0.15, 0, 1);
      ledger(L, day, `${nameOf(r)} was asked up to the hall, and came back quieter.`);
      e.unrest = Math.max(0, (e.unrest || 0) - 0.05);
      return nameOf(r);
    }
    e.unrest = Math.max(0, (e.unrest || 0) - 0.1);
    for (const q of residents(L)) if (rng.chance(0.2)) q.mood = clamp((q.mood ?? 0.5) - 0.06, 0, 1);
    ledger(L, day, `The watch cleared the square in ${L.settlement.name}. It was quick, and nobody liked watching it.`);
    return 'The square\'s empty';
  }

  // ------------------------------------------------------------ those who lead, and play
  // Once in a while someone comes to the one who governs (or rules) with a
  // purse, a match, or news of a stranger who copies letters.
  toLeaders(L, day, rng) {
    const sid = L.settlement.id;
    const O = this.sim.office;
    const T = O.of(sid);
    if (T && T.holder && (this.last[`l${sid}`] ?? -99) <= day - 5 && rng.chance(0.2)) {
      this.last[`l${sid}`] = day;
      const abs = day * DAY + 11 * 60;
      const rich = residents(L).filter((r) => grown(r) && (r.coins || 0) > 60 && r.job !== 'mayor' && !r.steward).sort((a, b) => P(a).diligence - P(b).diligence)[0];
      if (rich && rng.chance(0.55)) {
        const n = Math.min(60, Math.floor(rich.coins * 0.4));
        O.addItem(T, {
          key: 'deed:purse', kind: 'deed', prio: 6, title: `A purse, left on your desk by ${nameOf(rich)}`, why: [`¤${n}, and a note: "For your trouble. The assessor needn't call on me this year."`, 'Nobody saw them leave it, they say.'],
          opts: [{ label: `Keep it (¤${n}, to you)`, fx: { deed: ['purse', rich.idx, 'keep', n] }, trivial: true }, { label: 'Send it back', fx: { deed: ['purse', rich.idx, 'back', n] }, trivial: true }, { label: 'Read the note out in the hall', fx: { deed: ['purse', rich.idx, 'tell', n] }, trivial: true }],
        }, day, abs);
      } else {
        const foe = this.foeOf(L.settlement.civ);
        const spy = residents(L).filter((r) => grown(r) && !['mayor', 'guard'].includes(r.job) && !r.steward && r.ruler === undefined).sort((a, b) => P(a).kindness - P(b).kindness)[rng.int(0, 3)];
        if (!foe || !spy) return;
        O.addItem(T, {
          key: 'deed:spy', kind: 'deed', prio: 7, title: `${nameOf(spy)} has been copying the hall's letters`, why: [`Your steward found the copies, folded very small. They were going to the ${plain(foe)}.`, `${first(spy)} says it was only for the money.`],
          opts: [{ label: 'Give them false letters to copy', fx: { deed: ['spy', spy.idx, 'turn', foe.id] }, trivial: true }, { label: 'To the cells with them', fx: { deed: ['spy', spy.idx, 'jail', foe.id] }, trivial: true }, { label: 'Pretend you never saw', fx: { deed: ['spy', spy.idx, 'leave', foe.id] }, trivial: true }],
        }, day, abs);
      }
      O.note(T.holder.pid, `${L.settlement.name}: something's been left for you to decide (N)`, '#ffd890');
    }
    // A ruler unwed: there's always a neighbour with a cousin.
    const civ = L.settlement.civ;
    const C = civ && this.sim.crown.of(civ);
    if (!C || this.sim.realms.realm(civ).capital !== sid || this.wed[C.holder.pid] || (this.last[`m${civ.id}`] ?? -99) > day - 12 || !rng.chance(0.15)) return;
    const o = rng.pick(this.game.world.ow.civs.filter((q) => q && q !== civ && !q.merged && !this.sim.war.atWar(q) && !this.sim.crown.ruled(q) && this.sim.realms.relation(civ, q).score > -40 && this.sim.realms.ruler(q)));
    const OL = o && this.sim.layoutOf(this.sim.realms.realm(o).capital);
    const m = OL && residents(OL).filter((r) => single(r) && r.ruler === undefined && (r.job === 'noble' || bond(r, this.sim.realms.ruler(o)))).sort((a, b) => P(b).kindness - P(a).kindness)[0];
    if (!m) return;
    this.last[`m${civ.id}`] = day;
    this.sim.crown.addItem(C, {
      key: `deed:match:${o.id}`, kind: 'petition', prio: 7, title: `The ${plain(o)} proposes a match`,
      why: [`${shortTitle(o)} ${nameOf(this.sim.realms.ruler(o))} would see you wed to ${nameOf(m)}, of their court: and the two realms friends by it.`, `${first(m)} has agreed to it, "in principle".`],
      opts: [{ label: `Marry ${nameOf(m)}`, fx: { deed: ['match', m.idx, 'yes', o.id] }, trivial: true }, { label: 'Decline, with a gift (¤30)', fx: { deed: ['match', m.idx, 'gift', o.id] }, trivial: true }, { label: 'Decline', fx: { deed: ['match', m.idx, 'no', o.id] }, trivial: true }],
    }, day);
    this.sim.office.tell(C.holder.pid, `The ${plain(o)} has sent you an offer of marriage (N).`, '#ffb0d0');
  }

  // Does `a` think better of attacking `b`, from what its spies write?
  putOff(a, b, day) {
    const f = this.fooled[a.id];
    return !!f && f.civ === b.id && f.until > day;
  }

  foeOf(civ) {
    if (!civ) return null;
    return this.game.world.ow.civs.filter((q) => q && q !== civ && !q.merged).map((q) => ({ q, v: this.sim.realms.relation(civ, q).score })).filter((o) => o.v < 5).sort((a, b) => a.v - b.v)[0]?.q || null;
  }

  // What they decided: the words for the ledger, or null.
  word([k, idx, act, x], { L = null, civ = null, pid, day }) {
    if (k === 'match') return this.match(civ, idx, act, x, pid, day);
    const r = L && L.npcs[idx];
    if (!r || !alive(r)) return null;
    const sid = L.settlement.id;
    const rng = new RNG(hash4(sid, idx, day, 0xdeed));
    if (k === 'purse') {
      if (act === 'back') {
        this.S.asPid(pid, () => this.sim.changeRep({ rec: r, settlement: L.settlement }, -4));
        return null;
      }
      if (act === 'tell') {
        this.S.asPid(pid, () => {
          this.sim.changeRep({ rec: r, settlement: L.settlement }, -30, 'shamed');
          this.sim.addRenown?.(sid, 5, 'reading out a bribe in the hall');
        });
        r.mood = clamp((r.mood ?? 0.5) - 0.25, 0, 1);
        return `read out ${nameOf(r)}'s note in the hall, and what came with it`;
      }
      const n = Math.min(x, Math.floor(r.coins || 0));
      r.coins -= n;
      this.S.give(pid, 'coin', n);
      this.count('bribe_you');
      const f = this.fact('bribe', sid, `${playerName(this.game, pid, this.S)} took ¤${n} from ${nameOf(r)}, and the assessor didn't call.`, { who: [R.pl(pid), R.rec(sid, idx)], by: pid, wit: this.seenBy(L, rng, [idx], 0.6) });
      this.S.facts.tellPid(f, pid);
      L.econ.treasury = Math.max(0, L.econ.treasury - Math.round(n * 0.5));
      return null;
    }
    if (k === 'spy') {
      const foe = this.game.world.ow.civs[x];
      if (act === 'jail') {
        (r.life ||= {}).held = { crime: 'theft', day, victim: null };
        if (foe && L.settlement.civ) this.sim.realms.shift(L.settlement.civ, foe, -6, day);
        return `had ${nameOf(r)} taken up for copying letters`;
      }
      if (act === 'turn') {
        const ok = rng.chance(takes(r, 20, 16));
        if (ok && foe) this.fooled[foe.id] = { civ: L.settlement.civ?.id, until: day + 25 };
        this.S.tell(pid, ok ? `${nameOf(r)} is sending what you tell them to. The ${plain(foe)} believes you've twice the guards you have, and no money.` : `${nameOf(r)} took your false letters, and sent a note with them saying they were false.`, ok ? '#a0ffb0' : '#ffb070');
      } else {
        const n = Math.min(25, Math.floor(L.econ.treasury * 0.2));
        L.econ.treasury -= n;
        this.S.tell(pid, `${nameOf(r)} is still at it. The strongbox came up ¤${n} short this week, too.`, '#ffb070');
      }
    }
    return null;
  }

  match(civ, idx, act, x, pid, day) {
    const o = this.game.world.ow.civs[x];
    const OL = o && this.sim.layoutOf(this.sim.realms.realm(o).capital);
    const r = OL && OL.npcs[idx];
    if (!civ || !o) return null;
    if (act !== 'yes') {
      const T = this.sim.layoutOf(this.sim.realms.realm(civ).capital);
      const paid = act === 'gift' && T && T.econ.treasury >= 30;
      if (paid) T.econ.treasury -= 30;
      this.sim.realms.shift(civ, o, paid ? 4 : -8, day);
      return null;
    }
    const TL = this.sim.layoutOf(this.sim.realms.realm(civ).capital);
    if (!r || !single(r) || !TL || this.wed[pid]) return null;
    const [m] = this.sim.sendPeople(OL, [r], TL, `to marry ${playerName(this.game, pid, this.S)}`);
    if (!m) return null;
    this.marry(pid, TL, m, day);
    this.sim.realms.shift(civ, o, 45, day);
    this.fact('wed_realm', TL.settlement.id, `${playerName(this.game, pid, this.S)} of the ${plain(civ)} married ${nameOf(m)} of the ${plain(o)}.`, { w: 5, open: true, by: pid }).civs = [civ.id, o.id];
    return `married ${nameOf(m)}, of the ${plain(o)}`;
  }

  // ------------------------------------------------------------ marrying
  marry(pid, L, r, day) {
    const sid = L.settlement.id;
    delete this.hearts[pid];
    this.wed[pid] = { sid, idx: r.idx, day, name: nameOf(r) };
    r.spouse = pid;
    r.courting = null;
    this.count('wed_you');
    remember(r, { k: 'wed', w: `p:${pid}`, n: playerName(this.game, pid, this.S), v: 1, s: 0.95 }, day);
    r.mood = Math.min(1, (r.mood ?? 0.5) + 0.3);
    this.S.asPid(pid, () => {
      this.sim.changeRep({ rec: r, settlement: L.settlement }, 30, 'wed');
      for (const q of residents(L)) if (CLOSE[bond(r, q)] > 0.4) this.sim.changeRep({ rec: q, settlement: L.settlement }, 12);
      // (In with you, if you've a bed for them.)
      const c = this.sim.citizen;
      const b = c && c.sid === sid && c.home !== null && c.home !== undefined && L.buildings[c.home];
      if (b && b.beds && b.beds.length > 1 && !b.underConstruction) {
        r.home = b.id;
        r.bed = 1;
      }
    });
    ledger(L, day, `${nameOf(r)} and ${playerName(this.game, pid, this.S)} were married in ${L.settlement.name}.`);
    return r;
  }

  spouseOf(pid) {
    const w = this.wed[pid];
    const r = w && this.sim.layoutOf(w.sid)?.npcs[w.idx];
    return r && alive(r) && !r.migrated && r.spouse === pid ? r : null;
  }

  // Parted (`why`: 'left', 'dead').
  part(pid, why) {
    const w = this.wed[pid];
    if (!w) return;
    const r = this.sim.layoutOf(w.sid)?.npcs[w.idx];
    delete this.wed[pid];
    if (!r) return;
    delete r.spouse;
    if (why === 'dead') return void this.S.tell(pid, `${w.name} is dead. The house is very quiet.`, '#c0a0c0');
    const L = this.sim.layoutOf(w.sid);
    remember(r, { k: 'heartbreak', w: `p:${pid}`, v: -0.8, s: 0.8 }, this.game.day);
    r.mood = clamp((r.mood ?? 0.5) - 0.35, 0, 1);
    this.S.asPid(pid, () => this.sim.changeRep({ rec: r, settlement: L.settlement }, -45, 'heartbreak'));
    ledger(L, this.game.day, `${w.name} and ${playerName(this.game, pid, this.S)} have parted.`);
  }

  // ------------------------------------------------------------ anyone playing
  // What might come someone's way, where they live: an order from the hall,
  // a heart lost to them.
  toPlayers(L, day, rng) {
    const sid = L.settlement.id;
    for (const { pid } of this.S.players()) {
      const c = this.S.asPid(pid, () => this.sim.citizen);
      const w = this.wed[pid];
      if (w && w.sid === sid) {
        const r = L.npcs[w.idx];
        if (!r || !alive(r)) this.part(pid, 'dead');
        else if (r.spouse === pid && (this.S.asPid(pid, () => this.sim.opinion({ rec: r, settlement: L.settlement, layout: L })) < -20)) this.part(pid, 'left');
      }
      if (!c || c.sid !== sid || day - (c.since ?? day) < 3) continue;
      const leads = this.sim.office.isHolder(sid, pid) || (L.settlement.civ && this.sim.crown.isRuler(L.settlement.civ, pid));
      const war = this.sim.war.warOf && this.sim.war.warOf(L.settlement.civ);
      if (!leads && !this.orders.some((o) => o.pid === pid) && (this.last[`p${pid}`] ?? -99) <= day - 6 && rng.chance(war || (L.econ.unrest || 0) > 0.4 ? 0.3 : 0.12)) this.orderFor(pid, L, day, rng, war);
      if (!w && !this.hearts[pid] && rng.chance(0.06)) {
        const r = residents(L).filter((q) => single(q) && this.tie(L, q, R.pl(pid)) >= 0.45).sort((a, b) => P(b).bravery - P(a).bravery)[0];
        if (r) this.ask(pid, L, r, 'woo', {}, 3, `${nameOf(r)} asked where you'd be today, and then said it didn't matter.`);
      }
    }
  }

  orderFor(pid, L, day, rng, war) {
    const m = this.speaker(L);
    if (!m) return null;
    const k = war && rng.chance(0.6) ? 'levy' : rng.pick(['collect', 'names', 'levy']);
    const o = { id: this.next++, pid, sid: L.settlement.id, idx: m.idx, k, until: this.sim.abs + 2 * DAY, day, n: 0 };
    if (k === 'collect') {
      const r = residents(L).filter((q) => grown(q) && q !== m && !['mayor', 'guard', 'noble'].includes(q.job)).sort((a, b) => (a.coins || 0) - (b.coins || 0))[rng.int(0, 3)];
      if (!r) return null;
      o.who = r.idx;
      o.n = 8 + rng.int(0, 8);
    } else if (k === 'levy') o.n = war ? 20 : 12;
    this.last[`p${pid}`] = day;
    this.orders.push(o);
    this.S.tell(pid, `An order from the hall in ${L.settlement.name}: ${this.orderWords(L, o)} You've two days. (Speak to ${nameOf(m)}. You can always say no.)`, '#f0d8a0');
    return o;
  }

  // Whoever gives the orders here: the mayor, a player's steward, or the
  // first of the watch.
  speaker(L) {
    const m = mayorOf(L);
    return grown(m) ? m : residents(L).filter((r) => r.job === 'guard' && grown(r))[0] || null;
  }

  orderWords(L, o) {
    if (o.k === 'collect') return `collect ¤${o.n} that ${nameOf(L.npcs[o.who])} owes the town.`;
    if (o.k === 'names') return 'find out who\'s been speaking against the hall, and give their name.';
    return `¤${o.n} from every household, for the ${this.sim.war.warOf && this.sim.war.warOf(L.settlement.civ) ? 'war' : 'walls'}.`;
  }

  // You wouldn't. What comes of it: the hall's displeasure, the town's
  // regard; and sometimes, others who find that they won't either.
  refuse(o, quiet = false) {
    this.orders = this.orders.filter((q) => q !== o);
    const L = this.sim.layoutOf(o.sid);
    const m = L && L.npcs[o.idx];
    if (!m) return {};
    const day = this.game.day;
    const rng = new RNG(hash4(o.sid, o.id, day, 0x0f0));
    const name = playerName(this.game, o.pid, this.S);
    this.count('refuse_you');
    const res = {};
    this.S.asPid(o.pid, () => {
      this.sim.changeRep({ rec: m, settlement: L.settlement }, quiet ? -6 : -12);
      if (quiet) return;
      const f = this.fact('refused', o.sid, `${name} was told to ${ORDERS[o.k].words}, in ${L.settlement.name}, and wouldn't.`, { w: 3, open: true, by: o.pid, who: [R.pl(o.pid), R.rec(o.sid, m.idx)] });
      const v = L.npcs[o.who];
      if (v && alive(v)) this.sim.changeRep({ rec: v, settlement: L.settlement }, 18, 'kind');
      this.sim.addRenown?.(o.sid, 2, 'refusing an order');
      // (Those who were told the same.)
      const same = residents(L).filter((r) => r.job === 'guard' && grown(r) && !rng.chance(obeys(r, ORDERS[o.k].cruel, this.tie(L, r, R.rec(o.sid, m.idx)) - 0.35)));
      if (same.length && ORDERS[o.k].cruel >= 0.4) {
        res.with = same.slice(0, 2).map(nameOf);
        L.econ.unrest = P(m).kindness > 0.5 ? Math.max(0, (L.econ.unrest || 0) - 0.1) : Math.min(3, (L.econ.unrest || 0) + 0.15);
        ledger(L, day, `${f.text} ${res.with.join(' and ')} of the watch said they'd been thinking the same. ${P(m).kindness > 0.5 ? 'The order was dropped.' : 'There\'s an ugly mood in the hall.'}`);
      } else {
        ledger(L, day, f.text);
        if (P(m).temper > 0.5 && this.sim.citizen && this.sim.citizen.sid === o.sid) {
          this.sim.citizen.owed = (this.sim.citizen.owed || 0) + 8;
          res.fined = 8;
        }
      }
    });
    return res;
  }

  // ------------------------------------------------------------ hour by hour
  hourly() {
    const now = this.sim.abs;
    for (const a of this.asks.slice()) if (a.until <= now) this.lapse(a);
    for (const o of this.orders.slice()) if (o.until <= now) this.refuse(o, true);
    for (const k of Object.keys(this.blind)) if (this.blind[k] <= now) delete this.blind[k];
    for (const e of this.eyes) {
      if (e.told || e.due > now) continue;
      e.told = true;
      const L = this.sim.layoutOf(e.sid);
      const r = L && L.npcs[e.eye];
      if (r && alive(r)) this.S.tell(e.pid, `${nameOf(r)} has something to tell you about ${nameOf(L.npcs[e.who])}, in ${L.settlement.name}.`, '#f0d8a0');
    }
    this.eyes = this.eyes.filter((e) => e.due > now - 6 * DAY);
    for (const h of this.hid.filter((q) => q.who.t === 'pl')) this.lieLow(h);
  }

  // Someone playing, hidden in somebody's house.
  lieLow(h) {
    const S = this.S;
    const L = this.sim.layoutOf(h.sid);
    const host = L && L.npcs[h.host.idx];
    const name = host ? nameOf(host) : 'they';
    const p = playerOf(this.game, h.who.pid);
    const B = L && L.buildings[h.b];
    const inside = p && B && p.x >= B.x0 && p.x <= B.x1 && p.z >= B.z0 && p.z <= B.z1;
    if (inside) h.in++;
    const end = (line, color) => {
      this.unhide(h);
      S.tell(h.who.pid, line, color);
    };
    if (!host || !alive(host)) return end('There\'s nobody left to hide you.', '#ffb070');
    if (h.in >= COLD_HOURS) {
      S.asPid(h.who.pid, () => {
        const J = this.sim.justice;
        const left = J.pendingIn(h.sid).filter((c) => c.sev === 'severe');
        if (left.length) J.pending.set(h.sid, left);
        else J.pending.delete(h.sid);
        if (!left.length) this.game.wanted.delete(h.sid);
      });
      return end(`${name} came in from the street, and shook their head: the watch has stopped asking. You can go out.`, '#a0ffb0');
    }
    if (h.until <= this.sim.abs) {
      S.asPid(h.who.pid, () => {
        if (this.sim.justice.pendingIn(h.sid).length) this.game.wanted.set(h.sid, 1e9);
      });
      return end(`${name} can't keep the room for you any longer.`, '#ffb070');
    }
    // The watch, at the door: it's for whoever hid you to lie to them.
    if (inside && h.in === 3 && !h.asked) {
      h.asked = true;
      const rng = new RNG(hash4(h.id, h.sid, 0x5ea));
      if (rng.chance(clamp(0.75 + (P(host).bravery - 0.5) * 0.6 + this.tie(L, host, h.who) * 0.3 - h.sev * 0.1, 0.2, 0.97))) S.tell(h.who.pid, `A knock. You hear ${name} say they've seen nobody since Tuesday. The boots go away.`, '#f0d8a0');
      else {
        S.asPid(h.who.pid, () => {
          this.game.wanted.set(h.sid, 1e9);
          this.game.alertGuards(h.sid, this.game.player, this.game.player, true);
        });
        return end(`A knock. ${name} opens the door, and looks at the floor, and then at the cupboard you're in.`, '#ff8070');
      }
    }
    return null;
  }

  // ------------------------------------------------------------ kept
  // What someone playing has on hand of all this, for their quest log.
  affairs(pid) {
    const out = [];
    const nm = (sid, idx) => nameOf(this.sim.layoutOf(sid)?.npcs[idx]);
    const where = (sid) => this.game.world.ow.settlements[sid]?.name || 'a town';
    const day = (abs) => `day ${Math.floor(abs / DAY)}`;
    for (const o of this.orders) if (o.pid === pid) out.push(`An order in ${where(o.sid)}, by ${day(o.until)}: ${this.orderWords(this.sim.layoutOf(o.sid), o)} (${nm(o.sid, o.idx)} gave it.)`);
    for (const a of this.asks) if (a.pid === pid) out.push(`${nm(a.sid, a.idx)}, in ${where(a.sid)}, wants a word with you (before ${day(a.until)}).`);
    for (const h of this.hid) {
      if (h.host.t === 'pl' && h.host.pid === pid) out.push(`${nm(h.sid, h.who.idx)} is hiding in your house in ${where(h.sid)}, till ${day(h.until)}.`);
      if (h.who.t === 'pl' && h.who.pid === pid) out.push(`${nm(h.sid, h.host.idx)} is hiding you in ${where(h.sid)}. Stay in the house: ${Math.max(1, COLD_HOURS - h.in)} more hours.`);
    }
    for (const e of this.eyes) if (e.pid === pid) out.push(e.told ? `${nm(e.sid, e.eye)}, in ${where(e.sid)}, has news of ${nm(e.sid, e.who)}.` : `${nm(e.sid, e.eye)} is keeping an eye on ${nm(e.sid, e.who)} for you.`);
    const c = this.hearts[pid];
    if (c) out.push(c.said ? `You're promised to ${nm(c.sid, c.idx)}: any priest in ${where(c.sid)} can marry you.` : `You've been walking out with ${nm(c.sid, c.idx)}, of ${where(c.sid)}.`);
    if (this.wed[pid]) out.push(`Married to ${this.wed[pid].name}, of ${where(this.wed[pid].sid)}, since day ${this.wed[pid].day}.`);
    return out;
  }

  serialize() {
    const { next, hid, eyes, asks, orders, blind, hearts, wed, last, fooled, known } = this;
    return { next, hid, eyes, asks, orders, blind, hearts, wed, last, fooled, known };
  }

  load(d) {
    if (!d) return;
    for (const k of ['next', 'hid', 'eyes', 'asks', 'orders', 'blind', 'hearts', 'wed', 'last', 'fooled', 'known']) if (d[k] !== undefined) this[k] = d[k];
  }
}

// Free to marry: grown, unwed, nobody's sweetheart.
export const single = (r) => grown(r) && r.age === 'adult' && (r.partner === null || r.partner === undefined) && !r.spouse && !r.courting && r.job !== 'merchant';
export { NOON, pidOf, cap, grown };
