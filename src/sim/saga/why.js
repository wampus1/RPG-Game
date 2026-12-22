// (Round 155) Why people do what they do, and who they are to each other.
//
// Two things every story asks of its people, in one place:
//   - A motive (`motive`): the thing that weighs most with someone, out of
//     what's been done to them, who they love, what they want out of life,
//     what's in the cupboard, and only then what they're like. It's worked
//     out from how their life's gone, not rolled for; it's kept with the
//     story (so it doesn't change with the weather), and it changes what
//     they do (see LOVES, and moves.js).
//   - A tie (`tie`): who two people are to each other, and how that's going.
//     Family and friends stand together, unless they've fallen out; someone
//     you can't stand is someone whose side you won't take, whatever the
//     side. (`tiePl`: the same, for someone playing.)
//
// The stories use them to choose who's in them (`foeFor`, `helperFor`), to
// weigh sides (`leanTies`), to have friends step in (`stepIn`), and to tell
// you: on the page (`peopleIn`) and to your face (`whyTopics`).
import { alive } from '../econ.js';
import { P, bond, CLOSE, chemistry, firstOf, nameOf, nk, has, residents } from '../mind/common.js';
import { opinionOf, warm } from '../mind/memory.js';
import { AMBITIONS } from '../mind/ambition.js';
import { resolve } from './refs.js';
import { isSore, soreWhy } from './legacy.js';
import { clamp, hash4 } from '../../util/rng.js';
import { pastFact, pastMotives, theStory } from './past.js';
export { theStory };

const KIN = { partner: 1, child: 1, parent: 1, sibling: 1, household: 1 };
const WORD = { partner: 'partner', child: 'child', parent: 'parent', sibling: 'sibling', household: 'housemate', friend: 'friend', workmate: 'workmate' };
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const own = (n) => (/s$/.test(n) ? `${n}'` : `${n}'s`);

// Who `b` is to `a`, of one town: { k (their bond, or 'foe'/'fond'), v (-1..1:
// how much they'd do for them, or against them), word }. Null: nobody in
// particular.
export function tie(a, b) {
  if (!a || !b || a === b || b.idx === undefined || b.idx < 0) return null;
  const k = bond(a, b);
  const op = opinionOf(a, nk(b));
  if (!k) return op >= 0.3 ? { k: 'fond', v: op * 0.7, word: 'friend' } : op <= -0.25 ? { k: 'foe', v: op, word: 'enemy' } : null;
  // (Blood that's gone bad is worse than none.)
  const v = clamp(op <= -0.35 ? op * 1.1 : CLOSE[k] * 0.75 + op * 0.4, -1, 1);
  return { k: v < 0 ? 'foe' : k, kin: !!KIN[k], bond: k, v, word: v < 0 ? `${KIN[k] ? 'estranged ' : 'one-time '}${WORD[k]}` : WORD[k] };
}

// Who someone playing is to `r`: the one they married, a friend, or somebody
// they can't abide.
export function tiePl(S, pid, r, sid) {
  if (!r || r.visitor || sid === null || sid === undefined) return null;
  const L = S.sim.layoutOf(sid);
  if (!L) return null;
  // (Only those who've a mind about them in particular.)
  const v = S.asPid(pid, () => (S.sim.rep.has(`${sid}:${r.idx}`) || r.spouse === pid ? S.sim.opinion({ rec: r, settlement: L.settlement, layout: L }) : 0)) / 100;
  if (r.spouse === pid) return { k: 'spouse', v: Math.max(0.5, v), word: 'the one you married' };
  if (v >= 0.35) return { k: 'friend', v, word: 'your friend' };
  if (v <= -0.25) return { k: 'foe', v, word: 'no friend of yours' };
  return null;
}

// ------------------------------------------------------------ motives
// What was done to them, by someone in particular.
const DONE = { hurt: 'for hurting them', wronged: 'for wronging them', insult: 'for what was said', quarrel: 'for the quarrel they had', row: 'for the things they shouted', slander: 'for the lies', scorned: 'for laughing at them', cheated: 'for cheating them', killed: 'for a death in the family' };

// The same thing in someone's life pushes them different ways, by what
// they're after. So: for each thing one might be after (`goal`), what could
// be behind it, as clauses ("they..."); with {n} (whoever it's about).
//   power: to rule, or to bring down who does.   heart: to win someone.
//   fight: to get the better of someone.         hold: to keep what's theirs.
//   mend: to put something right.
const SAY = {
  power: {
    grief: ['they buried {n}, and swore it would mean something', 'they promised {n}, at the end, that they\'d not sit quiet any more', 'since {n} died they\'ve had nothing left to be careful for', 'they think {n} would be alive if anyone in charge had cared'],
    killed: ['{n} was killed, and nobody answered for it'],
    famine: ['they saw the town go hungry while there was grain behind a locked door'], riot: ['they saw the watch turned on its own people'], war: ['they\'ve seen enough of other people\'s wars'],
    raid: ['they saw the town burn and no help come'], robbed: ['they were robbed, and the crown shrugged'],
    kid: ['they want {n} to grow up somewhere better than this', 'they\'d like to be able to look {n} in the eye, one day'], ill: ['{n} lies ill at home, and the healer only calls at the big houses'],
    hungry: ['there isn\'t enough to eat at home, and they know whose fault that is'], amb: ['they\'ve dreamed of office since they were young'], love: ['they gave {n} their word they\'d look after things'],
    pride: ['they\'ve never once backed down, and won\'t start now', 'they were told once that they\'d come to nothing'], greed: ['they\'ve money enough, and want the rest', 'they\'ve seen what there is to be had out of it'],
    faith: ['they believe it\'s what they were put here to do'], fear: ['they\'re frightened of what comes if nobody does anything'], temper: ['they can\'t bear to bow to anyone else', 'they\'ve bitten their tongue for ten years, and they\'re done'],
    kindness: ['they think they could do right by people', 'they can\'t see people go without, and say nothing'], duty: ['they\'ve kept the place running for years, and had no thanks for it', 'they said they would, and they do what they say'], alone: ['they\'ve nobody waiting at home, and a lot of evenings'],
  },
  heart: {
    grief: ['the house has been too quiet since {n} died'], killed: ['the house has been too quiet since {n} died'], kid: ['{n} has started asking why there\'s an empty chair'], love: ['they were friends first, and then one day it wasn\'t only that', '{n} laughs at their jokes, and nobody else ever has'],
    amb: ['they\'ve thought of little else since the spring'], alone: ['they\'ve eaten alone for long enough', 'they don\'t know many people, and {n} said good morning'], pride: ['somebody told them they\'d no chance'], faith: ['they prayed on it, and got the answer they wanted'],
    romance: ['they think everything ought to end like it does in the songs'], kindness: ['{n} looked as if they needed somebody', 'they saw {n} be good to someone, when they thought nobody was looking'], temper: ['nobody else has ever dared to argue with them'], duty: ['{n} does what they say they\'ll do, and that\'s rarer than you\'d think'], greed: ['{n} is steady, and has a good roof'], fear: ['they\'re afraid of growing old by themselves'],
  },
  fight: {
    grief: ['they\'ve been angry at everyone since {n} died'], killed: ['they\'ve been angry at everyone since {n} was killed'], kid: ['{n} was watching, and they couldn\'t be seen to back down'], hungry: ['things are hard at home, and it had to come out somewhere'], ill: ['{n} is ill, and they haven\'t slept'],
    pride: ['they\'ve never once backed down, and won\'t start now', 'they said they would, once, in front of people'], temper: ['they were angry before they knew what about', 'it was a small thing, and then it wasn\'t'], greed: ['there\'s money in it, if they win'], fear: ['they\'re afraid of what people will say if they let it go'],
    duty: ['they think it\'s the principle of the thing'], kindness: ['they were sticking up for somebody else, at the start of it'], alone: ['it\'s something to get up for'], faith: ['they\'re sure they\'re in the right, and that somebody\'s keeping count'],
  },
  hold: {
    grief: ['it\'s all that\'s left to them of {n}'], killed: ['they\'ve lost {n}, and can\'t lose any more'], raid: ['they saw the town burn once, and can\'t see it again'], kid: ['they\'ve {n} to think of, who\'s small yet'], ill: ['{n} is ill at home, and medicine costs money'], hungry: ['there isn\'t enough to eat at home as it is'],
    robbed: ['they were robbed once already, and everyone shrugged'], love: ['it\'s {n} it\'s about, and they\'d do anything for {n}'], pride: ['they\'ve never had to ask for anything before'], greed: ['they count every coin, and sleep better for it'], fear: ['they\'re frightened, and tired of hiding it'], duty: ['people are relying on them'],
    kindness: ['they can\'t bear to see others hurt by it'], temper: ['they\'ll not be pushed out by anyone'], faith: ['they believe somebody will come'], alone: ['they\'ve nobody else to turn to'], amb: ['they\'d plans, and this has stopped them all'],
  },
  mend: {
    grief: ['they never got to say sorry to {n}, and there\'ll be no more of that'], killed: ['they never got to say goodbye to {n}'], love: ['they miss {n}, and won\'t say so'], kid: ['they want {n} to grow up with a whole family'], ill: ['{n} is ill, and it makes other things look small'],
    kindness: ['it\'s weighed on them for years'], pride: ['they want to hear the other one say it first'], temper: ['they\'re tired of being angry'], duty: ['they gave their word they\'d see to it'], fear: ['they\'re afraid it\'ll be too late'], alone: ['there\'s nobody left who remembers the same things'], faith: ['the priest told them to'], greed: ['it\'s cost them both, and they\'d like it to stop'],
  },
};
// How each sort of thing counts as a motive (see LOVES).
const KIND = { killed: 'grief', famine: 'wrong', riot: 'wrong', war: 'wrong', raid: 'wrong', robbed: 'wrong', kid: 'love', ill: 'need', hungry: 'need', amb: 'ambition', alone: 'love', romance: 'love' };
const TRAITS = { proud: 'pride', stubborn: 'pride', stingy: 'greed', shrewd: 'greed', devout: 'faith', 'hot-headed': 'temper', superstitious: 'fear', timid: 'fear', kind: 'kindness', hardworking: 'duty', romantic: 'romance' };
const AIMS = { power: ['office', 'revenge'], heart: ['wed'], hold: ['venture', 'feed'], mend: ['mend'], fight: ['revenge'] };

// What moves `r`, given what they're after (`o.goal`): { k (kind), t (a clause:
// "they..."), v, w (whom it's about, if one of their own town) }. `o.foe`,
// `o.dear`: those in it with them, if anybody in particular; `o.over`: whose
// place it's about.
export function motive(S, L, r, o = {}) {
  const goal = o.goal || 'power';
  const out = [];
  const luck = (k) => (hash4(r.idx, L.settlement.id, k.length * 31 + k.charCodeAt(0), goal.length) % 1000) / 1000;
  const add = (k, v, n = null, w) => {
    const list = SAY[goal][k];
    if (!list) return;
    const fit = n ? list : list.filter((t) => !t.includes('{n}'));
    if (fit.length) out.push({ k: KIND[k] || k, v: v + luck(k) * 0.24, t: fit[Math.floor(luck(`${k}?`) * fit.length)].replace(/\{n\}/g, n), w });
  };
  const say = (k, v, t, w) => out.push({ k, v, t, w });
  // (Round 156: what the stories they've been in have made of them.)
  for (const q of pastMotives(S, L, r, o)) out.push(q);
  if (isSore(S, r) && goal !== 'heart') say('grudge', 1.2, soreWhy(r), r.sore.idx);
  const mem = (r.mem || []).filter((m) => m.v < 0 && (!m.h || m.s > 0.6)).sort((a, b) => b.s - a.s);
  if (goal !== 'heart') {
    for (const [who, base] of [[o.foe, 0.75], [o.over, 0.6]]) {
      const q = who && tie(r, who);
      if (!q || q.v > -0.2) continue;
      const m = mem.find((x) => x.w === nk(who) && DONE[x.k]);
      const n = firstOf(who);
      say('grudge', base + Math.min(0.35, -q.v * 0.4), m ? `they haven't forgiven ${n} ${DONE[m.k]}` : q.kin ? `they and ${n} haven't spoken in a long while, for all they're family` : `they've never been able to stand ${n}`, who.idx);
    }
  }
  const d = o.dear && tie(r, o.dear);
  if (d && d.v > 0.2) add('love', 0.55 + d.v * 0.4, firstOf(o.dear), o.dear.idx);
  const f = o.over && tie(r, o.over);
  if (f && f.v > 0.35) add('love', 0.5 + f.v * 0.3, firstOf(o.over), o.over.idx);
  // (What they've lived through: of the same sort, the worst of it.)
  const told = new Set();
  for (const m of mem) {
    const k = m.k === 'loss' ? 'grief' : m.k;
    if (m.s < 0.4 || told.has(k) || !['grief', 'killed', 'famine', 'riot', 'war', 'raid', 'robbed'].includes(k)) continue;
    told.add(k);
    if ((k !== 'grief' && k !== 'killed') || m.n) add(k, 0.3 + m.s * (k === 'grief' ? 0.22 : 0.4), m.n || null);
  }
  // (Those at home.)
  const home = residents(L).filter((q) => q !== r && KIN[bond(r, q)]);
  const ill = home.find((q) => q.sick);
  if (ill) add('ill', 0.55, firstOf(ill), ill.idx);
  if ((r.hungry || 0) >= 1 || home.some((q) => (q.hungry || 0) >= 2)) add('hungry', 0.62);
  const kid = home.find((q) => q.age === 'child' && bond(r, q) === 'child');
  if (kid) add('kid', 0.34 + P(r).kindness * 0.2, firstOf(kid), kid.idx);
  if (r.amb && AIMS[goal].includes(r.amb.k)) r.amb.k === 'revenge' ? say('grudge', 0.8, `they want ${AMBITIONS.revenge.label(r.amb)}, and think of little else`) : add('amb', 0.8);
  if (!home.length && (r.friends || []).length < 2) add('alone', goal === 'heart' ? 0.5 : 0.32, o.dear ? firstOf(o.dear) : null);
  // (And what they're like.)
  const dn = o.dear ? firstOf(o.dear) : null;
  for (const [t, k] of Object.entries(TRAITS)) if (has(r, t)) add(k, 0.42, dn);
  const n = P(r);
  add('kindness', n.kindness * 0.5, dn);
  add('temper', n.temper * 0.5, dn);
  add('duty', n.diligence * 0.48, dn);
  add('fear', (1 - n.bravery) * 0.4, dn);
  if ((r.coins || 0) > 150) add('greed', 0.36, dn);
  return out.sort((x, y) => y.v - x.v)[0];
}

// What each kind of motive makes likelier, of all a claimant might do (see
// `turn` in moves.js).
export const LOVES = {
  grudge: ['rumour', 'threaten', 'poison', 'arrest', 'seize', 'price', 'ban'], grief: ['rally', 'promise', 'table', 'preach', 'rouse'], wrong: ['rally', 'promise', 'rouse', 'relief'],
  need: ['promise', 'heist', 'toll', 'buyout', 'spoils'], love: ['court', 'marry', 'nightcall', 'table', 'withdraw'], ambition: ['court', 'marry', 'gift', 'envoy'], greed: ['gift', 'abroad', 'buyout', 'spoils', 'toll'],
  faith: ['preach', 'sign', 'debate', 'ban'], pride: ['debate', 'rally', 'court_watch', 'arrest'], temper: ['threaten', 'rally', 'heist', 'rouse'], duty: ['promise', 'court_watch', 'patrol', 'relief'],
  kindness: ['promise', 'relief', 'share', 'pardon', 'table'], debt: ['promise', 'share', 'relief', 'gift'], guilt: ['pardon', 'relief', 'withdraw', 'promise'], fear: ['patrol', 'withdraw', 'hire', 'warn_off'],
};
export const MOTIVE_WORD = { grudge: 'a grudge', grief: 'grief', wrong: 'an old wrong', need: 'need', love: 'love', ambition: 'ambition', greed: 'money', faith: 'faith', pride: 'pride', temper: 'temper', duty: 'duty', kindness: 'kindness', fear: 'fear', debt: 'a debt', guilt: 'a bad conscience' };

// A clause about them, said by them.
export const asI = (t) => t.replace(/\bthey were\b/g, 'I was').replace(/\bthey're\b/g, 'I\'m').replace(/\bthey are\b/g, 'I am').replace(/\bthey\b/g, 'I').replace(/\bthem\b/g, 'me').replace(/\btheir\b/g, 'my');

// ------------------------------------------------------------ who's chosen
// Of `list`, the one `a` would most likely be at odds with: someone they've
// fallen out with, sooner than a stranger. Never someone they love.
export function foeFor(a, list, rng) {
  const w = list.map((q) => {
    const t = tie(a, q);
    if (t && t.v > 0.25) return [q, 0];
    return [q, 0.12 + Math.max(0, -chemistry(a, q)) * 0.5 + (t ? -t.v * 5 : 0) + (a.amb && a.amb.k === 'revenge' && a.amb.t === nk(q) ? 4 : 0)];
  }).filter((q) => q[1] > 0);
  return w.length ? rng.weighted(w) : null;
}
// What it's over, if there's something real between them ("words at the
// well" and so on, otherwise).
const OVER = { hurt: 'a blow struck in front of everyone', wronged: 'an old wrong', insult: 'an insult', quarrel: 'a falling-out', row: 'things shouted across the street', slander: 'lies told about them', scorned: 'being laughed at', cheated: 'a bargain that wasn\'t', killed: 'a death' };
export function quarrelOf(a, b) {
  for (const [x, y] of [[a, b], [b, a]]) {
    const m = (x.mem || []).find((q) => q.w === nk(y) && OVER[q.k]);
    if (m) return OVER[m.k];
  }
  return null;
}

// Of `list`, who'd take on something that needs doing for `giver`: friends
// and family first, the kind and the hard-up next, and nobody who can't
// stand them. { r, tie }, or null.
export function helperFor(giver, list, rng) {
  const w = list.map((q) => {
    const t = giver ? tie(q, giver) : null;
    if (t && t.v < -0.2) return [null, 0];
    return [{ r: q, tie: t }, 0.15 + P(q).kindness * 0.4 + ((q.coins || 0) < 15 ? 0.3 : 0) + (t ? t.v * 4 : 0)];
  }).filter((q) => q[1] > 0);
  return w.length ? rng.weighted(w) : null;
}

// ------------------------------------------------------------ sides
// Whom a power's speaker leans to for no better reason than who they are to
// each other: worked out anew each day, as such things change. (`reason`:
// see arc.js.) A tie between two who aren't of one town counts for nothing.
export function leanTies(S, th, p, sp, reason) {
  if (!sp || !sp.rec || p.in) return;
  for (const c of th.vars.c) {
    if (c.out) continue;
    if (c.ref.t === 'pl') {
      const q = tiePl(S, c.ref.pid, sp.rec, p.sid);
      if (q && q.k === 'spouse') reason(p, c.k, 'tie', 0.6, 'I married them, and I\'d do it again', { own: true, set: true });
      continue;
    }
    if (c.ref.t !== 'rec' || c.ref.sid !== p.sid) continue;
    const q = tie(sp.rec, sp.L.npcs[c.ref.idx]);
    const was = p.why.find((o) => o.k === c.k && o.tag === 'tie');
    if (!q || Math.abs(q.v) < 0.12) {
      if (was) p.why.splice(p.why.indexOf(was), 1);
      continue;
    }
    const n = c.name.split(' ')[0];
    const t = q.v > 0 ? (q.kin ? `${n}'s my own ${q.word}` : q.k === 'workmate' ? `I've worked beside ${n} for years` : `${n}'s a friend of mine`)
      : q.kin ? `${n}'s my own ${WORD[q.bond]}, and I know them too well` : `${n} and I don't speak`;
    reason(p, c.k, 'tie', clamp(q.v * 0.6, -0.55, 0.6), t, { own: true, set: true });
  }
}
// How much `r` would do for claimant `c`, over the rest of them (-1..1).
export function pullOf(S, th, r, c) {
  const at = (x) => (x && x.ref.t === 'rec' && x.ref.sid === th.vars.cap ? tie(r, S.sim.layoutOf(x.ref.sid)?.npcs[x.ref.idx])?.v || 0 : x && x.ref.t === 'pl' ? tiePl(S, x.ref.pid, r, th.vars.cap)?.v || 0 : 0);
  return at(c) - Math.max(0, ...th.vars.c.filter((q) => q !== c && !q.out).map(at));
}

// ------------------------------------------------------------ the small stories' people
// Those whose part in it nobody's supposed to know till it's over.
const SECRET = { murder: ['killer'], thief: ['thief'], infiltrator: ['spy'], smuggle: ['contact', 'fence'], double: ['local'], hidden_noble: ['noble'], spy: ['spy'], ill_luck: ['cause'] };
// Who's against whom in it, and who it's for.
const FOE = { feud: ['a', 'b'], rivalry: ['a', 'b'], honour_duel: ['a', 'b'], election: ['a', 'b'], strike: ['lead', 'mayor'], moneylender: ['debtor', 'lender'], witch_hunt: ['lead', 'accused'], murder: ['killer', 'victim'],
  reckoning: ['who', 'on'], invention: ['maker', 'doubter'], hard_law: ['bold', 'mayor'], price_war: ['a', 'b'], the_book: ['writer', 'about'] };
const DEAR = { courtship: { a: 'b', b: 'a' }, runaway: { parent: 'youth' }, gambler: { kin: 'gambler' }, murder: { asker: 'victim' }, reconcile: { x: 'y', y: 'x' }, old_debt: { who: 'to' } };
// What sort of thing it is that they're after (see SAY).
const GOAL = {
  feud: 'fight', rivalry: 'fight', honour_duel: 'fight', election: 'power', strike: { lead: 'power', mayor: 'hold' }, moneylender: 'hold', witch_hunt: { lead: 'fight', accused: 'hold' }, courtship: 'heart',
  runaway: { youth: 'fight', parent: 'hold' }, gambler: 'hold', murder: { asker: 'hold', killer: 'fight' }, apprentice: 'hold', reconcile: 'mend', sore_loser: 'fight', plea: 'hold',
  venture: 'power', reckoning: { who: 'fight', on: 'hold' }, old_debt: 'mend', the_book: { writer: 'power', about: 'hold' }, invention: { maker: 'power', doubter: 'hold' }, masterpiece: 'power', blight: 'hold',
  hard_law: { bold: 'power', mayor: 'hold' }, price_war: 'fight', old_bones: { builder: 'hold', keeper: 'mend' }, wild_colt: 'mend', lost_below: 'mend',
};
const goalOf = (th, role) => (typeof GOAL[th.m] === 'string' ? GOAL[th.m] : GOAL[th.m]?.[role]) || 'hold';
// What each wants out of it.
const WANT = {
  feud: { a: 'to see the other family humbled', b: 'to see the other family humbled' }, rivalry: { a: 'to be the better of the two', b: 'to be the better of the two' }, honour_duel: { a: 'satisfaction', b: 'satisfaction' },
  election: { a: 'to keep the hall', b: 'the hall' }, strike: { lead: 'to be listened to', mayor: 'everyone back at work' }, moneylender: { debtor: 'to keep a roof overhead', lender: 'what they\'re owed' },
  witch_hunt: { lead: 'somebody to blame', accused: 'to be let alone' }, courtship: { a: '{o}, for good', b: '{o}, for good' }, runaway: { youth: 'a life of their own', parent: 'their child home' }, gambler: { gambler: 'to win it back', kin: 'them home, with the money' },
  murder: { asker: 'to know who did it' }, apprentice: { youth: 'to learn the trade', master: 'someone to leave the workshop to' }, reconcile: { x: 'an apology', y: 'to be forgiven' }, sore_loser: { loser: 'to have it all counted again' }, plea: { giver: 'the trouble gone' },
  venture: { owner: 'something of their own' }, reckoning: { who: 'to get even', on: 'to be let alone' }, old_debt: { who: 'to put it right' }, the_book: { writer: 'to have it told', about: 'some say in how it\'s told' },
  invention: { maker: 'to see it work', doubter: 'it gone, before it hurts somebody' }, masterpiece: { smith: 'to make one thing perfectly' }, blight: { farmer: 'the field saved' }, hard_law: { bold: 'the law struck out', mayor: 'the law kept, and a quiet life' },
  price_war: { a: 'the other one to give in first', b: 'the other one to give in first' }, old_bones: { builder: 'to get on with the job', keeper: 'the dead done right by' }, wild_colt: { handler: 'to ride that horse' }, lost_below: { kin: 'to know what happened' },
};
const small = (th) => th && th.vars && !th.vars.arc;
// (A motive, not just a nature, in stories where people act on one.)
export const MOVED = new Set(Object.keys(WANT).concat(Object.keys(FOE)));
const recIn = (S, th, role) => {
  const ref = th.cast[role];
  return ref && ref.t === 'rec' ? resolve(S, ref) : null;
};
const other = (S, th, role, table) => {
  const q = table[th.m];
  const x = Array.isArray(q) ? q.includes(role) && q.find((k) => k !== role) : q && q[role];
  return x && th.cast[x] && th.cast[role] && th.cast[x].sid === th.cast[role].sid ? recIn(S, th, x) : null;
};
const wantOf = (S, th, role) => {
  const o = other(S, th, role, DEAR);
  return (WANT[th.m]?.[role] || '').replace('{o}', o ? firstOf(o) : 'someone') || null;
};

// Worked out once, as the story begins (or the first time it's asked).
export function motivesOf(S, th, role) {
  if (!small(th) || !MOVED.has(th.m)) return null;
  const all = (th.vars.mot ||= {});
  if (all[role]) return all[role];
  const r = recIn(S, th, role);
  const L = r && S.sim.layoutOf(th.cast[role].sid);
  if (!L) return null;
  const m = motive(S, L, r, { goal: goalOf(th, role), foe: other(S, th, role, FOE), dear: other(S, th, role, DEAR), led: th.vars.ledBy === r.idx ? th.vars.led : null });
  all[role] = { k: m.k, t: m.t };
  // (Round 156: out of an older story: so this one can be followed back.)
  if (m.from) {
    all[role].from = m.from;
    if (!secretRole(th, role)) th.because = [...new Set([...(th.because || []), pastFact(S, m.from)])];
  }
  return all[role];
}

const secretRole = (th, role) => !th.done && (SECRET[th.m] || []).includes(role);

// Everyone in it, as a page would list them: { name, job, want, why, you (what
// they are to you), ties: [who they are to the others in it] }.
export function peopleIn(S, th, pid) {
  const out = [];
  if (!small(th)) return out;
  const seen = new Set();
  const list = [];
  for (const [role, ref] of Object.entries(th.cast)) {
    if (!ref || ref.t !== 'rec' || secretRole(th, role) || seen.has(`${ref.sid}:${ref.idx}`)) continue;
    const r = resolve(S, ref);
    if (!r) continue;
    seen.add(`${ref.sid}:${ref.idx}`);
    list.push({ role, ref, r });
  }
  for (const { role, ref, r } of list.slice(0, 5)) {
    const m = motivesOf(S, th, role);
    const ties = [];
    for (const q of list) {
      if (q.r === r || q.ref.sid !== ref.sid) continue;
      const t = tie(r, q.r);
      const u = tie(q.r, r);
      if (t && t.k === 'foe' && !t.bond) ties.push(`can't stand ${nameOf(q.r)}`);
      else if (u && u.k !== 'workmate' && !(u.k === 'foe' && !u.bond)) ties.push(`${own(nameOf(q.r))} ${u.word}`);
    }
    out.push({ role, name: nameOf(r), dead: !alive(r), job: r.age === 'child' ? 'child' : r.job, want: wantOf(S, th, role), why: m ? m.t : null, kind: m ? m.k : null, from: (m && m.from) || null, you: tiePl(S, pid, r, ref.sid), ties });
  }
  return out;
}

// Those someone playing is close to, and those they aren't: the strongest
// first ({ name, job, place, v, k }), for their own page.
export function closeTo(S, pid, max = 8) {
  const out = [];
  S.asPid(pid, () => {
    for (const [key, e] of S.sim.rep) {
      if (Math.abs(e.v) < 20) continue;
      const [sid, idx] = key.split(':').map(Number);
      const L = S.game.world.layouts.get(sid);
      const r = L && L.econ && L.npcs[idx];
      if (!r || !alive(r) || r.migrated || r.visitor || r.spouse === pid) continue;
      const v = S.sim.opinion({ rec: r, settlement: L.settlement, layout: L }) / 100;
      if (v >= 0.35 || v <= -0.25) out.push({ name: nameOf(r), job: r.job, place: L.settlement.name, v, k: v > 0 ? 'friend' : 'foe' });
    }
  });
  return out.sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).slice(0, max);
}

// ------------------------------------------------------------ friends step in
// How a quarrel's cooled, by someone they'd listen to.
export const COOL = {
  feud: { roles: ['a', 'b'], cool: (th, role) => { th.vars[role === 'a' ? 'calmA' : 'calmB'] = true; }, done: (th, role) => !!th.vars[role === 'a' ? 'calmA' : 'calmB'] },
  honour_duel: { roles: ['a', 'b'], cool: (th, role) => { th.vars.cool = (th.vars.cool || 0) + 1; (th.vars.cooled ||= {})[role] = 1; }, done: (th, role) => !!(th.vars.cooled || {})[role] },
  rivalry: { roles: ['a', 'b'], cool: (th, role) => { th.vars.heat = Math.max(0, (th.vars.heat || 0) - 0.2); th.vars.warm = Math.min(1, (th.vars.warm || 0) + 0.15); (th.vars.cooled ||= {})[role] = 1; }, done: (th, role) => !!(th.vars.cooled || {})[role] },
  // (Round 156)
  reckoning: { roles: ['who'], cool: (th, role) => { th.vars.calm = (th.vars.calm || 0) + 1; (th.vars.cooled ||= {})[role] = 1; }, done: (th, role) => !!(th.vars.cooled || {})[role] },
  price_war: { roles: ['a', 'b'], cool: (th, role) => { if (th.vars.purse) th.vars.purse[role] -= 10; (th.vars.cooled ||= {})[role] = 1; }, done: (th, role) => !!(th.vars.cooled || {})[role] },
  witch_hunt: { roles: ['lead'], cool: (th, role) => { th.vars.calmed = (th.vars.calmed || 0) + 1; (th.vars.cooled ||= {})[role] = 1; }, done: (th, role) => !!(th.vars.cooled || {})[role] },
};
// Each day of it, somebody who loves one of them may have a word (or, if
// they've a temper themselves, make it worse).
export function stepIn(S, th, rng) {
  const K = COOL[th.m];
  if (!K || th.done || !rng.chance(0.3)) return false;
  const open = K.roles.filter((q) => !K.done(th, q) && recIn(S, th, q));
  if (!open.length) return false;
  const role = rng.pick(open);
  const r = recIn(S, th, role);
  const L = S.sim.layoutOf(th.cast[role].sid);
  if (!L || !alive(r)) return false;
  const inIt = new Set(Object.values(th.cast).filter((q) => q && q.t === 'rec').map((q) => q.idx));
  const near = residents(L).filter((q) => q.age !== 'child' && !inIt.has(q.idx)).map((q) => ({ q, t: tie(r, q) })).filter((x) => x.t && x.t.v > 0.45 && !(th.vars.stept || []).includes(x.q.idx)).sort((a, b) => b.t.v - a.t.v)[0];
  if (!near) return false;
  (th.vars.stept ||= []).push(near.q.idx);
  const n = P(near.q);
  const who = `${nameOf(near.q)}, ${own(firstOf(r))} ${near.t.word},`;
  if (n.temper > 0.66 && n.kindness < 0.5) {
    if (th.vars.heat !== undefined) th.vars.heat = Math.min(1, th.vars.heat + 0.12);
    S.note(th, `${who} has taken ${own(firstOf(r))} side, and is louder about it than ${firstOf(r)} is.`, { news: [th.sid] });
    return false;
  }
  if (!rng.chance(clamp(0.2 + near.t.v * 0.4 + n.kindness * 0.2 - P(r).temper * 0.2, 0.05, 0.85))) {
    S.note(th, `${who} asked them to let it go. They wouldn't.`);
    return false;
  }
  K.cool(th, role);
  S.note(th, `${who} talked to them half the night. ${firstOf(r)} came out of it quieter.`, { news: [th.sid] });
  return true;
}

// ------------------------------------------------------------ told to those playing
// Somebody they care about (or can't stand) is in it: word reaches them, and
// it's in their quest log. (Once a story, and not from across the world
// about a neighbour's friend: only those who are something to them.)
export function wordOf(S, th) {
  if (!small(th) || th.done || !MOVED.has(th.m)) return;
  for (const { pid } of S.players()) {
    if (S.hiddenFrom(th, pid) || th.touched[pid] || (th.seenBy && th.seenBy[pid])) continue;
    const q = peopleIn(S, th, pid).find((x) => x.you && !x.dead);
    if (!q) continue;
    (th.seenBy ||= {})[pid] = 1;
    S.tell(pid, `Word reaches you of ${q.name}, ${q.you.word}: ${th.title}. (Stories, in your quest log.)`, q.you.v > 0 ? '#ffc0d0' : '#e8c890');
  }
}

// What's done for someone is noticed by those who love them, and those who
// don't.
export function ripple(S, t, pid) {
  if (!t.giver || t.giver.t !== 'rec') return;
  const L = S.sim.layoutOf(t.giver.sid);
  const g = L && L.npcs[t.giver.idx];
  if (!g) return;
  let up = 0;
  let down = 0;
  S.asPid(pid, () => {
    for (const q of residents(L)) {
      if (q === g || q.age === 'child') continue;
      const v = tie(q, g);
      if (!v || v.k === 'workmate') continue;
      if (v.v > 0.4 && up < 4) up++;
      else if (v.v < -0.4 && down < 2) down++;
      else continue;
      S.sim.changeRep(q.ent && !q.ent.dead ? q.ent : { rec: q, settlement: L.settlement, layout: L }, v.v > 0 ? 3 : -2, v.v > 0 ? { why: 'favor', how: `helped ${firstOf(g)}` } : null);
    }
  });
}

// ------------------------------------------------------------ to your face
const knows = (S, th, pid) => (th.vars.arc ? !!th.vars.known?.[pid] && th.vars.known[pid].at !== null : !!th.touched[pid] || !!th.seenBy?.[pid] || th.tasks.some((t) => S.heardOf(pid, t)));
const sidOf = (npc) => npc.rec.sid ?? npc.settlement?.id;
const NOT = new Set(['conspiracy', 'war']);
const roleOf = (S, th, npc) => {
  const sid = sidOf(npc);
  if (th.vars.arc) {
    const c = NOT.has(th.vars.arc) || th.vars.arc === 'succession' ? null : th.vars.c.find((q) => !q.out && q.ref.t === 'rec' && q.ref.sid === sid && q.ref.idx === npc.rec.idx);
    return c ? { c } : null;
  }
  const q = MOVED.has(th.m) && Object.entries(th.cast).find(([role, r]) => r && r.t === 'rec' && r.sid === sid && r.idx === npc.rec.idx && !secretRole(th, role));
  return q ? { role: q[0] } : null;
};
// Whom `npc` could have a word with, in it: someone of their own whose mind
// matters. { r, role } or { r, i } (a power's place).
function wordWith(S, th, npc, pid) {
  const sid = sidOf(npc);
  const L = S.sim.layoutOf(sid);
  if (!L || (th.vars.asked155 || []).includes(`${pid}:${sid}:${npc.rec.idx}`)) return null;
  if (th.vars.arc) {
    if (NOT.has(th.vars.arc) || th.vars.won || !['brewing', 'vacant', 'standoff'].includes(th.node)) return null;
    let best = null;
    th.vars.p.forEach((p, i) => {
      if (p.gone || p.sid !== sid || typeof p.idx !== 'number' || p.idx === npc.rec.idx || ['crew', 'realm'].includes(p.k) || th.vars.c.some((c) => c.ref.idx === p.idx && c.ref.sid === sid)) return;
      const r = L.npcs[p.idx];
      const t = r && alive(r) && tie(r, npc.rec);
      if (t && t.v > 0.3 && t.k !== 'workmate' && (!best || t.v > best.t.v)) best = { r, i, t };
    });
    return best;
  }
  const K = COOL[th.m];
  if (!K || th.sid !== sid) return null;
  for (const role of K.roles) {
    const r = recIn(S, th, role);
    const t = r && alive(r) && !K.done(th, role) && tie(r, npc.rec);
    if (t && t.v > 0.3 && t.k !== 'workmate') return { r, role, t };
  }
  return null;
}

export function whyTopics(S, npc, pid) {
  const out = [];
  const r = npc.rec;
  if (!r || r.visitor || r.age === 'child') return out;
  for (const th of S.live()) {
    if (!th.vars.arc && !MOVED.has(th.m)) continue;
    const near = th.vars.arc || th.sid === sidOf(npc);
    if (!near || !knows(S, th, pid)) continue;
    if (!out.some((q) => q.id === 'sgy_why') && roleOf(S, th, npc)) out.push({ id: 'sgy_why', arg: `t${th.id}`, label: 'Why does it matter so much to you?' });
    else if (!out.some((q) => q.id === 'sgy_kin')) {
      const w = wordWith(S, th, npc, pid);
      if (w) out.push({ id: 'sgy_kin', arg: `t${th.id}`, label: `${firstOf(w.r)}'s your ${tie(r, w.r)?.word || 'friend'}, isn't that so?` });
    }
    if (out.length > 1) break;
  }
  return out;
}

export function whyRespond(S, npc, pid, id, arg, kit) {
  const [tid, k] = String(arg).split(':');
  const th = S.thread(+tid.slice(1));
  const r = npc.rec;
  if (!th || th.done || !r) return { lines: ['That\'s over and done with.'] };
  const me = tiePl(S, pid, r, sidOf(npc));
  if (id === 'sgy_why') {
    if (me && me.k === 'foe') return { lines: ['You\'d be the last one I\'d tell.'] };
    const at = roleOf(S, th, npc);
    if (!at) return { lines: ['It doesn\'t, any more.'] };
    const m = at.c ? { t: at.c.why } : motivesOf(S, th, at.role);
    const lines = [`${cap(asI(m.t))}.`];
    const from = at.c ? at.c.from : m.from;
    if (from) lines.push(`(It goes back to ${theStory(from.ti)}, on day ${Math.max(1, from.d)}.)`);
    if (at.c && at.c.claim) lines.unshift('Why? Have you got a minute?');
    const want = !at.c && wantOf(S, th, at.role);
    if (want) lines.push(`I want ${asI(want)}. You'd want the same.`);
    if (me && me.k !== 'foe') lines.push(me.k === 'spouse' ? 'You know me. You knew that already.' : 'I wouldn\'t say that to just anyone.');
    S.touch(th, pid);
    return { lines };
  }
  const w = wordWith(S, th, npc, pid);
  if (!w) return { lines: ['We\'ve talked about it. It\'s for them to say, now.'] };
  const on = th.vars.arc ? th.vars.c.filter((c) => !c.out) : [];
  if (id === 'sgy_kin' && k === undefined) {
    const mine = on.map((c) => ({ c, t: c.ref.t === 'rec' && c.ref.sid === sidOf(npc) ? tie(r, S.sim.layoutOf(c.ref.sid)?.npcs[c.ref.idx]) : null })).filter((q) => q.t).sort((a, b) => Math.abs(b.t.v) - Math.abs(a.t.v))[0];
    const lines = [`My ${tie(r, w.r)?.word || 'friend'}, yes. ${th.vars.arc ? `${firstOf(w.r)}'s word counts for something in this. They ask me what I think, at supper.` : `I've tried shouting. I've tried cake. ${firstOf(w.r)} won't listen to strangers.`}`];
    if (mine) lines.push(mine.t.v > 0 ? `And ${mine.c.name.split(' ')[0]}'s ${mine.t.kin ? 'family' : 'a friend'}, so you know where I stand.` : `And I wouldn't cross the road for ${mine.c.name.split(' ')[0]}.`);
    const choices = th.vars.arc ? on.slice(0, 3).map((c) => ({ id: 'sgy_kin', arg: `t${th.id}:${c.k}`, label: `Ask them to stand with ${c.name.split(' ')[0]}.` })) : [{ id: 'sgy_kin', arg: `t${th.id}:calm`, label: 'Ask them to let it go.' }];
    return { lines, choices, back: 'I only wondered.' };
  }
  const c = on.find((q) => q.k === k);
  if (th.vars.arc && !c) return { lines: ['They\'re out of it now.'] };
  (th.vars.asked155 ||= []).push(`${pid}:${sidOf(npc)}:${r.idx}`);
  // (They'd have to want it themselves.)
  const ct = c && c.ref.t === 'rec' && c.ref.sid === sidOf(npc) ? tie(r, S.sim.layoutOf(c.ref.sid)?.npcs[c.ref.idx]) : null;
  if (ct && ct.v < -0.2) return { lines: [`For ${c.name.split(' ')[0]}? I'd sooner eat my hat.`] };
  if (me && me.k === 'foe') return { lines: ['For you? No.'] };
  S.touch(th, pid);
  const rng = S.rng(th, 0x4155 + r.idx);
  if (!kit.persuade(S, npc, rng, 0.35 + (me ? 0.25 : 0) + (ct ? ct.v * 0.3 : 0) + (c ? 0 : 0.15), 0)) return { lines: ['I\'d rather not come between them. I\'m sorry.'] };
  if (c) {
    kit.reason(th.vars.p[w.i], k, 'asked', clamp(0.18 + w.t.v * 0.25, 0.1, 0.45), `my ${tie(w.r, r)?.word || 'friend'} ${firstOf(r)} asked me to`, { own: true });
    S.note(th, `${nameOf(r)} had a word with ${nameOf(w.r)}, over supper, about ${c.name}.`, { by: pid });
  } else {
    COOL[th.m].cool(th, w.role);
    S.note(th, `${nameOf(r)} asked ${nameOf(w.r)} to let it go, and they said they'd think about it.`, { by: pid });
  }
  warm(w.r, nk(r), 0.03);
  return { lines: [`I'll talk to ${firstOf(w.r)} tonight. They listen to me, mostly.`] };
}
