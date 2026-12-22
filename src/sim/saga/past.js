// (Round 156) What stories leave in people, and what that makes of them.
//
// When a story ends, everyone in it is changed by it a little: one's ruined,
// one's shown up in front of the town, one was pulled out of a hole by a
// neighbour and hasn't forgotten it. That's kept with them (`rec.past`, four
// things at most), with whose doing it was, and which story. So:
//
//   - It's a motive. Whatever they're in next, what they've been through
//     weighs more than what they're like (see `motive` in why.js): someone
//     who lost their house to a lender may stand up in the square over it, or
//     go to the dice table, or marry the one who still came round.
//   - It starts the next story. `leadsOn`: someone with a thing on their mind
//     does something about it, in a few days or a few weeks.
//   - Their people carry it too, though not as far.
//   - And the great ones mark everyone who saw them (`S.scars`): a town that's
//     had its square cleared remembers it.
//
// It fades: by half in three months.
import { alive, DAY } from '../econ.js';
import { blood, bond, nk, residents } from '../mind/common.js';
import { opinionOf, warm } from '../mind/memory.js';
import { hash4 } from '../../util/rng.js';

const KEEP = 4;
const SCARS = 40;
const HALF = 90;
const LONG = 240; // days, and it's let go

const KIN = { partner: 'the one they married', child: 'their child', parent: 'their parent', sibling: 'their own kin' };
// What each sort of mark is, as a motive (see LOVES in why.js).
export const TAGS = { ruined: 'need', humbled: 'pride', spurned: 'grief', wronged: 'wrong', saved: 'debt', proud: 'ambition', guilty: 'guilt', hunted: 'fear', mended: 'kindness' };

// Whom it was about, in a clause: {x} is whoever's telling it ("they"), {was}
// agrees with it; {role} a name out of the story, {$k} something kept in its
// vars. Each: role: { outcome: [mark, clause, how strong (0..1), whose doing] }.
// '*': any other way it could end (but for those that came to nothing).
const FELT = {
  moneylender: {
    debtor: { lost: ['ruined', '{x} lost {$what} to {$lenderName}', 0.95, 'lender'], saved: ['saved', '{x} {was} saved from the lender by a hat passed round the neighbours', 0.8], paid: ['saved', '{x} had a debt paid off by someone who owed them nothing', 0.9], exposed: ['saved', '{x} {was} got out of a crooked lender\'s hands', 0.85], 'run out': ['saved', '{x} had half the town turn out against the lender', 0.8] },
    lender: { exposed: ['humbled', '{x} {was} shown up in front of the town for a cheat', 0.9], 'run out': ['humbled', '{x} {was} run out of a yard by {debtor}\'s neighbours', 0.8, 'debtor'] },
  },
  courtship: {
    a: { jilted: ['spurned', '{x} {was} left waiting by {b}', 0.95, 'b'], broken: ['spurned', '{x} lost {b}, over nothing much', 0.75, 'b'], parted: ['spurned', '{x} had to let {b} go', 0.7], lost: ['spurned', '{x} asked {b}, and {was} told no', 0.75, 'b'] },
    b: { jilted: ['guilty', '{x} left {a} waiting, and never said why', 0.6, 'a'], broken: ['spurned', '{x} lost {a}, over nothing much', 0.75, 'a'], parted: ['spurned', '{x} had to let {a} go', 0.7] },
    rival: { wed: ['spurned', '{x} watched {a} marry somebody else', 0.8, 'b'], eloped: ['spurned', '{x} woke to find {a} gone, with somebody else', 0.85, 'b'] },
    kin: { eloped: ['humbled', '{x} forbade a wedding, and it went ahead all the same', 0.7] },
  },
  feud: {
    a: { blood: ['wronged', '{x} buried one of {their} own over the quarrel with the {$fb}s', 0.95, 'b'], peace: ['mended', '{x} made peace with the {$fb}s, when nobody thought it could be done', 0.65] },
    b: { blood: ['wronged', '{x} buried one of {their} own over the quarrel with the {$fa}s', 0.95, 'a'], peace: ['mended', '{x} made peace with the {$fa}s, when nobody thought it could be done', 0.65] },
  },
  rivalry: {
    a: { judged: 'score', settled: 'score', friends: ['mended', '{x} spent a season trying to beat {b}, and came out of it with a friend', 0.6] },
    b: { judged: 'score', settled: 'score', friends: ['mended', '{x} spent a season trying to beat {a}, and came out of it with a friend', 0.6] },
  },
  honour_duel: {
    a: { reconciled: ['mended', '{x} went out to fight {b} at dawn, and came home laughing', 0.6], stopped: ['humbled', '{x} {was} led home from a duel by the watch, like a child', 0.65], 'first blood': ['humbled', '{x} bled for it at dawn, in front of {b}', 0.6, 'b'] },
    b: { reconciled: ['mended', '{x} went out to fight {a} at dawn, and came home laughing', 0.6], stopped: ['humbled', '{x} {was} led home from a duel by the watch, like a child', 0.65], 'first blood': ['proud', '{x} stood up to {a} at dawn, and didn\'t run', 0.55] },
  },
  election: { a: 'vote', b: 'vote' },
  sore_loser: { loser: { grumbled: ['humbled', '{x} had the votes counted twice, and lost twice', 0.75], stayed: ['humbled', '{x} stood for the hall, and lost', 0.65], left: ['humbled', '{x} stood for the hall, and lost', 0.7] } },
  strike: { lead: { broke: ['humbled', '{x} led everyone out of work, and watched them go back one by one', 0.85, 'mayor'], left: ['humbled', '{x} led everyone out of work, and half of them left town over it', 0.8, 'mayor'], '*': ['proud', '{x} led everyone out of work once, and the whole lot followed', 0.65] }, mayor: { '*': ['humbled', '{x} had the whole town down tools against {them}', 0.6, 'lead'] } },
  gambler: {
    gambler: { ruined: ['ruined', '{x} lost everything at the dice table', 0.9], 'sent off': ['saved', '{x} {was} got away from the dice by people who cared', 0.7], 'won back': ['saved', '{x} had {their} money won back by a stranger', 0.75], 'won it back': ['proud', '{x} won it all back on one throw', 0.6], quit: ['proud', '{x} gave up the dice', 0.55] },
    kin: { ruined: ['ruined', '{x} saw the roof money go at the dice table', 0.75, 'gambler'], 'won back': ['saved', '{x} had the roof money won back by a stranger', 0.7] },
  },
  runaway: {
    parent: { gone: ['guilty', '{x} said a thing to {youth}, and {youth} left', 0.85], outlaw: ['guilty', '{x} said a thing to {youth}, and the hills got {youth}', 0.9], home: ['mended', '{x} had {youth} back, after thinking it was too late', 0.7] },
    youth: { home: ['mended', '{x} ran away once, and {was} let back in', 0.6], gone: ['wronged', '{x} had to leave home to be listened to', 0.7] },
  },
  murder: { asker: { confessed: ['saved', '{x} got an answer about {victim}, in the end', 0.75], solved: ['saved', '{x} got an answer about {victim}, because somebody bothered to look', 0.85], fled: ['wronged', '{x} saw whoever killed {victim} get clean away', 0.95], faded: ['wronged', '{x} never got an answer about {victim}', 0.95] } },
  thief: { thief: { caught: ['humbled', '{x} {was} caught stealing, and everyone knows', 0.85], bought: ['guilty', '{x} got away with something, and it cost somebody else', 0.7] } },
  witch_hunt: {
    accused: { 'stood firm': ['wronged', '{x} {was} called a witch by the neighbours', 0.9, 'lead'], 'blew over': ['wronged', '{x} {was} called a witch, and then nobody mentioned it again', 0.8, 'lead'], 'driven out': ['wronged', '{x} {was} driven out for a witch', 1, 'lead'] },
    lead: { 'stood firm': ['guilty', '{x} led a mob to {accused}\'s door, and {was} wrong', 0.8, 'accused'], 'driven out': ['guilty', '{x} had {accused} driven out, and nothing got better', 0.75, 'accused'] },
  },
  apprentice: {
    youth: { 'let go': ['humbled', '{x} {was} let go by {master}, and told to try something easier', 0.85, 'master'], 'ran away': ['wronged', '{x} couldn\'t stand another day under {master}', 0.75, 'master'], quit: ['humbled', '{x} gave up a trade half learned', 0.65], orphaned: ['ruined', '{x} lost a master, and the trade went too', 0.75], journeyman: ['proud', '{x} came up from nothing in {master}\'s workshop', 0.75, '+master'], inherited: ['saved', '{x} {was} left a whole workshop by {master}', 0.9, '+master'] },
    master: { 'ran away': ['guilty', '{x} {was} too hard on {youth}, and found out too late', 0.65, 'youth'], journeyman: ['proud', '{x} made a craftsman out of {youth}', 0.55, '+youth'] },
  },
  venture: { owner: { failed: ['ruined', '{x} put everything into {$biz}, and lost it', 0.9], closed: ['ruined', '{x} put everything into {$biz}, and lost it', 0.85], thriving: ['proud', '{x} made a go of {$biz}, when people laughed', 0.75], sold: ['proud', '{x} built up {$biz}, and sold it for good money', 0.6] } },
  treasure_map: { finder: { cheated: ['wronged', '{x} {was} cheated out of buried money', 0.8], stolen: ['wronged', '{x} had the find of {their} life stolen', 0.85], nothing: ['humbled', '{x} dug a very large hole, and half the town came to look in it', 0.6], rich: ['proud', '{x} dug where everyone said not to, and came home rich', 0.7], cursed: ['hunted', '{x} dug up something that should have been left', 0.75] } },
  barn_raising: { family: { raised: ['saved', '{x} had the whole town turn out to raise a barn for {them}', 0.75], 'half built': ['ruined', '{x} asked the town for help with a barn, and half of one is what came', 0.6] } },
  reconcile: { x: { mended: ['mended', '{x} made it up with {y}, after years', 0.75, '+y'], unmended: ['wronged', '{x} held out a hand to {y}, and it was left there', 0.75, 'y'], torn: ['wronged', '{x} went to make peace with {y}, and it came to shouting', 0.8, 'y'], hardened: ['wronged', '{x} held out a hand to {y}, and it was left there', 0.75, 'y'], 'too late': ['guilty', '{x} left it too late to make it up with {y}', 0.9] }, y: { mended: ['mended', '{x} made it up with {x2}, after years', 0.75, '+x'] } },
  lost_child: { parent: { '*': ['saved', '{x} had {child} found, and brought home', 0.9], lost: null } },
  missing: { lost: { home: ['saved', '{x} lay two nights by the road with a bad leg, and somebody came', 0.75] } },
  captive: { captive: { '*': ['hunted', '{x} {was} kept in a cage by outlaws', 0.9] } },
  reclaim: { owner: { recovered: ['saved', '{x} got back what the outlaws took', 0.7], lost: ['wronged', '{x} {was} robbed by outlaws, and never saw any of it again', 0.8] } },
  student: { student: { home: ['humbled', '{x} {was} sent home from the Academy', 0.8], lost: ['humbled', '{x} went to the Academy, and came home with nothing', 0.75], graduated: ['proud', '{x} came home from the Academy with a paper to prove it', 0.8] } },
  prodigy: { youth: { flourished: ['proud', '{x} {was} good at something, once, in front of everybody', 0.7], famous: ['proud', '{x} {was} known three towns over by the age of ten', 0.75] } },
  orphan: { child: { 'taken in': ['saved', '{x} {was} taken in, when there was nobody', 0.95, '+guardian'], 'sent away': ['wronged', '{x} {was} sent away, when there was nobody', 0.95] }, guardian: { 'ran away': ['guilty', '{x} took {child} in, and couldn\'t keep {child}', 0.7] } },
  harvest: { farmer: { ruined: ['ruined', '{x} lost the whole harvest', 0.8], blighted: ['ruined', '{x} lost the harvest to blight', 0.8], trampled: ['wronged', '{x} had the harvest trampled', 0.7], saved: ['saved', '{x} had the harvest brought in by neighbours, with the rain coming', 0.7] } },
  bard_song: { mayor: { sung: ['humbled', '{x} had a song made about {them}, and not a kind one', 0.75] } },
  old_soldier: { vet: { honoured: ['saved', '{x} {was} thanked for the war, once, properly', 0.65], empty: ['wronged', '{x} {was} never paid for the war', 0.8], lied: ['guilty', '{x} told a story about the war, and it wasn\'t true', 0.65] } },
  pow: { prisoner: { freed: ['saved', '{x} {was} brought home from the enemy\'s cells', 0.9], '*': ['hunted', '{x} spent a season in the enemy\'s cells', 0.8] } },
  infiltrator: { mayor: { '*': ['wronged', '{x} had a spy at {their} own table, and trusted them', 0.75] } },
  tonic: { herb: { vindicated: ['proud', '{x} said the tonic was coloured water, and {was} right', 0.65], exposed: ['proud', '{x} said the tonic was coloured water, and {was} right', 0.65] } },
  last_wish: { friend: { 'too late': ['guilty', '{x} promised {elder} one thing, and didn\'t do it in time', 0.85], granted: ['proud', '{x} kept a promise to {elder}', 0.55] } },
  pretender: { claimant: { crushed: ['humbled', '{x} claimed to be a lost heir, and {was} laughed out of the gate', 0.8] } },
  vendetta: { avenger: { settled: ['guilty', '{x} got even, and it didn\'t help', 0.75], forgiven: ['mended', '{x} had somebody\'s life in {their} hands, and let it go', 0.75] } },
};
// (New kinds of story say what they leave for themselves: see `felt` in
// motifs/echoes.js and the rest.)
export const addFelt = (m, table) => {
  FELT[m] = table;
};

// How it was for someone who wanted something, in a great story: by how it
// came out for them, and for their side ('a': whoever began it).
const ARC_LOST = {
  rising: {
    a: { crushed: ['wronged', '{x} stood up for {town}, and saw the square cleared', 1, 'cb'], martyr: ['wronged', '{x} stood up for {town}, and somebody hanged for it', 1, 'cb'], bought: ['guilty', '{x} took the crown\'s money to go quiet', 0.9], dispersed: ['humbled', '{x} called {town} to the square, and they went home again', 0.8] },
    b: { free_town: ['humbled', '{x} lost {town}, and handed over the keys', 0.9, 'ca'], tyrant: ['humbled', '{x} {was} put out of {their} own hall', 0.9, 'ca'], square_rules: ['humbled', '{x} {was} put out by the people in the square', 0.9, 'ca'], reform: ['humbled', '{x} had to read out the crown\'s surrender to a crowd', 0.65] },
  },
  schism: {
    a: { schism_exile: ['wronged', '{x} {was} put out of {town} for a sermon', 0.95, 'cb'], schism_driven: ['wronged', '{x} {was} put out of {town} for a sermon', 0.95, 'cb'], schism_recanted: ['guilty', '{x} took back every word, to be let alone', 0.9], schism_faded: ['humbled', '{x} preached to an empty square', 0.75] },
    b: { schism_new: ['humbled', '{x} saw the old faith put out of its own temple', 0.9, 'ca'], schism_throne: ['humbled', '{x} saw the old faith put out of its own temple', 0.9, 'ca'], schism_split: ['guilty', '{x} would not bend, and {town} broke over it', 0.75] },
  },
  outlaw: { b: { outlaw_friend: ['humbled', '{x} hunted an outlaw all season, and nobody had seen a thing', 0.75], outlaw_feared: ['humbled', '{x} had to pay outlaws to be let alone', 0.85], outlaw_king: ['humbled', '{x} hunted an outlaw, and ended up bowing to that same outlaw', 0.95] } },
  conquest: { a: { war_lost: ['guilty', '{x} wanted a war, and lost it', 0.9], war_bled: ['guilty', '{x} wanted a war, and buried half a town for it', 0.9], war_mutiny: ['humbled', '{x} gave an order, and an army put down its spears', 0.9] }, b: { war_won: ['wronged', '{x} lost a war to {a}', 0.9], war_yoke: ['wronged', '{x} had to kneel to {a}', 1] } },
};
const ARC_WON = {
  rising: { a: ['proud', '{x} stood up in the square of {town}, and won', 0.8], b: ['proud', '{x} held {town} when it was ready to burn', 0.65] },
  schism: { a: ['proud', '{x} changed what {town} believes', 0.8], b: ['proud', '{x} held the temple together', 0.65] },
  outlaw: { b: ['proud', '{x} brought in an outlaw nobody else would go near', 0.75] },
  succession: { '*': ['proud', '{x} {was} chosen over the rest of them', 0.6] },
};
// And for everyone who was there to see it: [mark, clause, how strong].
const SCAR = {
  rising: { crushed: ['wronged', 'they saw {town}\'s square cleared with sticks', 0.6], martyr: ['wronged', 'they saw somebody hanged for speaking up', 0.7], reform: ['proud', 'they saw {town} stand up and be listened to', 0.5], free_town: ['proud', 'they were there when {town} threw off the crown', 0.6], tyrant: ['wronged', 'they stood in the square for {a}, and got a worse master', 0.6] },
  schism: { schism_exile: ['guilty', 'they stood by while a preacher was put out on the road', 0.45], schism_martyr: ['guilty', 'they watched a preacher hang, and said nothing', 0.65], schism_split: ['wronged', 'they lost half their friends over a sermon', 0.55] },
  outlaw: { outlaw_hanged: ['wronged', 'they saw {a} hanged, who\'d fed half the town', 0.5], outlaw_feared: ['hunted', 'they\'ve paid outlaws to be let alone', 0.55], outlaw_friend: ['proud', 'they hid an outlaw once, and nobody told', 0.5] },
  succession: { usurped: ['wronged', 'they saw the throne taken by whoever got there first', 0.5], two_realms: ['wronged', 'they saw the realm cut in half over a chair', 0.55] },
  conquest: { war_won: ['proud', 'they came home from the war on the winning side', 0.45], war_lost: ['wronged', 'they lost a war somebody else wanted', 0.6], war_bled: ['wronged', 'they saw the carts come home from the war', 0.65], war_yoke: ['proud', 'they saw another realm kneel', 0.4], war_mutiny: ['proud', 'they saw an army refuse', 0.55] },
  conspiracy: { exposed: ['wronged', 'they found out who had really been running things', 0.45] },
};

const first = (n) => String(n || 'someone').split(' ')[0];
// `x`: 'they' (it happened to them), or whoever of theirs it did.
function clause(S, th, t, x) {
  const they = x === 'they';
  const v = th.vars;
  const town = S.game.world.ow.settlements[v.cap ?? th.sid]?.name || 'the town';
  return t.replace(/\{was\}/g, they ? 'were' : 'was')
    .replace(/\{x2\}/g, first(th.names.x))
    .replace(/\{x\}/g, (_, at) => (at === 0 ? x : 'they')).replace(/\{their\}/g, 'their').replace(/\{them\}/g, 'them').replace(/\{town\}/g, town)
    .replace(/\{\$(\w+)\}/g, (_, k) => (v[k] === undefined || v[k] === null ? 'it' : String(v[k])))
    .replace(/\{(\w+)\}/g, (_, k) => first(k === 'a' && v.c ? v.c[0]?.name : th.names[k]));
}

// The past still with `r`, the heaviest first: [{ ...mark, now (how much it
// still weighs) }].
export function marksOf(r, day) {
  return (r && r.past ? r.past : []).filter((m) => day - m.d < LONG).map((m) => ({ ...m, now: m.s * Math.pow(0.5, Math.max(0, day - m.d) / HALF) })).sort((a, b) => b.now - a.now);
}

// Something left with someone: `m`: { g (a TAGS key), t (a clause), s, th, ti
// (the story's title), w (idx of whose doing it was, if of their own town),
// n (their name), pl (the one playing who had a hand in it), kin }.
export function mark(S, L, r, m) {
  const list = (r.past ||= []);
  if (list.some((q) => q.th === m.th)) return null;
  // (Asking for a recount's the same loss, twice over.)
  if (m.m === 'sore_loser' && list.some((q) => q.m === 'election' && S.day - q.d < 12)) return null;
  const e = { ...m, d: S.day, sid: L.settlement.id, s: Math.round(m.s * 100) / 100 };
  for (const k of Object.keys(e)) if (e[k] === undefined || e[k] === null) delete e[k];
  list.push(e);
  if (list.length > KEEP) {
    const lo = marksOf(r, S.day).at(-1);
    r.past = list.filter((q) => q.th !== lo.th);
  }
  return e;
}

const NOTHING = new Set(['faded', 'cut_short', 'merged', 'void', 'over', 'war_stood_down']);
const helperOf = (th) => th.vars.helpedBy || th.tasks.find((t) => t.doneBy && t.doneBy.t === 'pl' && (t.status === 'done' || t.status === 'won'))?.doneBy.pid || null;

// What it came to for whoever played `role` (a row of FELT), or null.
function feltBy(th, role, outcome) {
  const F = FELT[th.m]?.[role];
  if (!F) return null;
  if (F === 'vote' || F[outcome] === 'score') {
    // (Two against each other: who came out on top.)
    const o = role === 'a' ? 'b' : 'a';
    const v = th.vars;
    const top = F === 'vote' ? { kept: 'a', 'new leader': 'b' }[outcome] : v.won || (v.score ? (v.score.a >= v.score.b ? 'a' : 'b') : null);
    if (!top) return null;
    if (F === 'vote') return top === role ? ['proud', '{x} {was} chosen by the whole town', 0.65] : ['humbled', `{x} stood for the hall, and lost it to {${o}}`, 0.8, o];
    return top === role ? ['proud', `{x} beat {${o}} fair and square`, 0.5] : ['humbled', `{x} came off second to {${o}}, and heard about it for weeks`, 0.75, o];
  }
  if (outcome in F) return F[outcome];
  return NOTHING.has(outcome) ? null : F['*'] || null;
}

function leave(S, th, ref, row, pid) {
  let L = ref && ref.t === 'rec' ? S.sim.layoutOf(ref.sid) : null;
  let r = L && L.econ ? L.npcs[ref.idx] : null;
  if (!row || !r) return;
  // (Gone to live somewhere else over it: it goes with them.)
  const gone = /^s(\d+)$/.exec(r.migrated || '');
  if (gone) {
    const T = S.sim.layoutOf(+gone[1]);
    const q = T && T.econ && T.npcs.find((x) => !x.migrated && x.name.first === r.name.first && x.name.last === r.name.last);
    if (!q) return;
    [L, r] = [T, q];
  }
  const [g, t, s, by] = row;
  const good = by && by[0] === '+';
  const bref = by ? th.cast[good ? by.slice(1) : by] : null;
  const w = bref && bref.t === 'rec' && bref.sid === L.settlement.id && bref.idx !== r.idx ? L.npcs[bref.idx] : null;
  // (One grudge breeds another, but each a little less: see 'reckoning'.)
  const k = s * Math.pow(0.82, th.vars.gen || 0);
  const base = { g, th: th.id, m: th.m, ti: th.title, w: w ? w.idx : null, n: w ? w.name.first : null, up: good ? 1 : null, gen: th.vars.gen || null };
  if (alive(r)) {
    mark(S, L, r, { ...base, t: clause(S, th, t, 'they'), s: k, pl: g === 'saved' ? pid : null });
    if (w) warm(r, `n:${w.idx}`, good ? 0.35 : g === 'guilty' ? 0.05 : -0.35 * k);
  }
  // (Their own people have heard it often enough to know it by heart.)
  // (Said of somebody else, 'their' and 'them' would be anybody's.)
  if (s < 0.75 || g === 'proud' || g === 'mended' || /\{(their|them)\}|.\{x\}/.test(t)) return;
  let n = 0;
  for (const q of residents(L)) {
    const b = n < 3 && q !== r && q.age !== 'child' && KIN[bond(q, r)];
    if (!b || Object.values(th.cast).some((c) => c && c.t === 'rec' && c.sid === L.settlement.id && c.idx === q.idx)) continue;
    if (w && bond(q, w)) continue;
    if (!mark(S, L, q, { ...base, t: clause(S, th, t, b), s: k * 0.6, kin: r.name.first })) continue;
    if (w && !good && g !== 'guilty') warm(q, `n:${w.idx}`, -0.18 * k);
    n++;
  }
}

// A story's over: what it leaves (see Saga.end).
export function leaveMarks(S, th) {
  const out = th.outcome;
  if (!out || NOTHING.has(out) && !FELT[th.m]) return;
  const pid = helperOf(th);
  const v = th.vars;
  if (v.arc) {
    if (NOTHING.has(out)) return;
    // (What stayed a secret leaves nothing anyone could give as a reason.)
    const lost = ARC_LOST[v.arc] || {};
    const won = ARC_WON[v.arc] || {};
    for (const c of v.c || []) {
      let row = v.won === c.k || (v.arc === 'conquest' && v.won === undefined) ? null : lost[c.k]?.[out];
      if (!row && v.won === c.k) row = won[c.k] || won['*'];
      if (!row && v.arc === 'succession' && v.won && v.won !== c.k) row = ['humbled', '{x} stood for the throne, and {was} passed over', 0.85, `c${v.won}`];
      if (row) leave(S, th, c.ref, row, null);
    }
    const q = SCAR[v.arc]?.[out];
    if (q) scar(S, { sid: v.cap, civ: v.arc === 'conquest' || v.arc === 'succession' ? v.civ : null, g: q[0], t: clause(S, th, q[1], 'they'), s: q[2], th: th.id, ti: th.title });
    return;
  }
  for (const [role, ref] of Object.entries(th.cast)) leave(S, th, ref, feltBy(th, role, out), pid);
}

export function scar(S, q) {
  (S.scars ||= []).push({ ...q, d: S.day });
  if (S.scars.length > SCARS) S.scars.shift();
}
// The heaviest thing everyone in this town saw, if `r` was there and grown.
export function scarOf(S, L, r) {
  const s = L.settlement;
  let best = null;
  for (const q of S.scars || []) {
    if (S.day - q.d >= LONG || (q.sid !== s.id && (q.civ === null || q.civ === undefined || !s.civ || s.civ.id !== q.civ))) continue;
    // (Not everyone takes it to heart: the same ones, each time.)
    if (hash4(r.idx, q.th, s.id, 0x5ca) % 100 >= 45) continue;
    const now = q.s * Math.pow(0.5, (S.day - q.d) / HALF);
    if (!best || now > best.now) best = { ...q, now };
  }
  return best;
}

// How ready `r` is to stand up in front of everybody, for what's been done to
// them (0..1): for the great stories, choosing who begins them.
export function urge(r, day) {
  return Math.max(0, ...marksOf(r, day).map((m) => m.now * ({ wronged: 1, ruined: 0.8, humbled: 0.6, guilty: 0.5, proud: 0.45, saved: 0.35 }[m.g] || 0.2)));
}

// ------------------------------------------------------------ as a motive
// What comes of having been through it, by what they're after now (see SAY in
// why.js): said after the clause. {n}: whoever it's about now.
const SO = {
  power: {
    ruined: [', and nobody in charge lifted a finger', ', and they swore they\'d never be at anyone\'s mercy again'], humbled: [', and they\'ve wanted to show everyone since', ', and they haven\'t slept right since'],
    spurned: [', and they want something to fill the days', ', and they\'ve nobody to go home to'], wronged: [', and they won\'t see it done to anyone else', ', and they\'ve been waiting for the day'],
    saved: [', and they want to do as much for somebody else', ', and they\'ve not forgotten what a town can do'], proud: [', and they found they\'d a taste for it', ', and they think they could do more'],
    guilty: [', and they want something to put on the other side of the scales', ', and they mean to do better by people'], hunted: [', and they won\'t sleep till the roads are safe', ', and they never want to be that helpless again'], mended: [', and they think there\'s nothing that can\'t be talked out'],
  },
  heart: {
    ruined: [', and {n} was the one who still came round', ', and {n} never once brought it up'], humbled: [', and {n} was the only one who didn\'t laugh', ', and {n} said it didn\'t matter, and meant it'], spurned: [', and they\'d given up, till {n}', ', and {n} knows what that\'s like'],
    wronged: [', and {n} believed them', ', and {n} was angrier about it than they were'], saved: [', and they don\'t want to waste any more time'], proud: [', and there was nobody to tell but {n}'], guilty: [', and {n} knows, and stayed'],
    hunted: [', and they sleep when {n}\'s near'], mended: [', and they\'re not afraid of a quarrel any more'],
  },
  fight: {
    ruined: [', and they\'ve nothing left to be careful of', ', and they\'ll not lose this as well'], humbled: [', and they won\'t be laughed at twice', ', and this time they mean to win'], spurned: [', and they\'ve been spoiling for a quarrel since'],
    wronged: [', and they\'ll not be walked over again', ', and they said "never again", and this is again'], saved: [', and they won\'t let anyone down who stood by them'], proud: [', and they don\'t see why they should back down now'], guilty: [', and it\'s easier to be angry at somebody else'],
    hunted: [', and they see enemies in every doorway now'], mended: [', and it\'s made them bold'],
  },
  hold: {
    ruined: [', and they can\'t go through that again', ', and this is all that\'s left'], humbled: [', and they can\'t face being talked about again'], spurned: [', and this is all they\'ve got'], wronged: [', and nobody helped then either', ', and it can\'t be allowed to happen twice'],
    saved: [', and they know it\'s worth asking', ', and they think there\'s more good in people than gets said'], proud: [', and they won\'t see it all undone'], guilty: [', and they can\'t have another thing on their conscience'], hunted: [', and they can\'t be that frightened again'], mended: [', and they\'d hate to see it spoiled'],
  },
  mend: {
    ruined: [', and it\'s shown them who matters'], humbled: [', and they\'ve had to think about how they were'], spurned: [', and they don\'t want to lose anybody else'], wronged: [', and they\'re tired of carrying it'], saved: [', and they\'d like to pass it on', ', and they\'ve never paid it back'],
    proud: [', and it\'s worth less than they thought'], guilty: [', and they think of it every night', ', and it won\'t let them alone'], hunted: [', and it might have been the end of them'], mended: [', and it was easier than they\'d feared'],
  },
};
// The reasons `r` has out of what they've been through: [{ k, t, v, w, from
// ({ th, ti, d }) }]. `o`: as for `motive`; `o.led`: the story that this one
// comes straight out of.
export function pastMotives(S, L, r, o = {}) {
  const goal = o.goal || 'power';
  const out = [];
  const say = (m, how, scarred) => {
    const list = SO[goal][m.g];
    const n = o.dear && o.dear.name ? o.dear.name.first : null;
    const fit = (list || []).filter((t) => n || !t.includes('{n}'));
    const from = { th: m.th, ti: m.ti, d: m.d };
    const mine = !scarred && o.foe && m.w === o.foe.idx && !m.up && m.sid === L.settlement.id;
    if (mine) return void out.push({ k: m.g === 'guilty' ? 'guilt' : 'grudge', v: how + 0.4, t: m.t.includes(m.n) ? `${m.t}, and they haven't forgiven it` : `${m.t}, and that was ${m.n}'s doing`, w: m.w, from });
    if (!list) return;
    const tail = fit.length ? fit[hash4(r.idx, m.th, goal.length, goal.charCodeAt(0)) % fit.length].replace(/\{n\}/g, n) : '';
    out.push({ k: TAGS[m.g], v: how, t: `${m.t}${tail}`, w: m.w, from });
  };
  for (const m of marksOf(r, S.day)) {
    if (m.now < 0.15 && o.led !== m.th) continue;
    say(m, 0.18 + m.now * 0.72 + (o.led === m.th ? 1 : 0), false);
  }
  if (goal === 'power' || goal === 'hold') {
    const q = scarOf(S, L, r);
    if (q && !(r.past || []).some((m) => m.th === q.th)) say(q, 0.18 + q.now * 0.72, true);
  }
  return out;
}

// The past story a motive goes back to, kept as something that happened
// (see facts.js): so the story it leads to can be followed back to it.
export function pastFact(S, from) {
  const had = S.facts.list.find((f) => f.data && f.data.th === from.th);
  if (had) return had.id;
  const th = S.thread(from.th);
  const arc = th && th.vars.facts && th.vars.facts[0];
  if (arc && S.facts.get(arc) && !S.facts.get(arc).secret) return arc;
  const line = th && [...th.hist].reverse().find((h) => !h.hidden);
  const s = th && th.sid !== null ? S.game.world.ow.settlements[th.sid] : null;
  const f = S.facts.add({ k: 'past', w: 1, sid: th ? th.sid : undefined, civs: s && s.civ ? [s.civ.id] : [], text: line ? line.text : `${from.ti}.`, data: { th: from.th }, because: (th && th.because) || [] });
  // (It happened when it happened.)
  f.at = th && th.ended ? th.ended : from.d * DAY;
  // (Kept in order of when things happened: see Facts.last.)
  const list = S.facts.list;
  list.splice(list.indexOf(f), 1);
  let i = list.length;
  while (i > 0 && list[i - 1].at > f.at) i--;
  list.splice(i, 0, f);
  return f.id;
}

// ------------------------------------------------------------ and so...
// What someone with a thing on their mind may do about it: the story it leads
// to, by the mark. Each (S, L, r, m, w, rng) => begin's options, or null.
const REF = (L, r) => ({ t: 'rec', sid: L.settlement.id, idx: r.idx });
const base = (L, cast, vars) => ({ cast: { ...cast, town: { t: 'town', sid: L.settlement.id } }, sid: L.settlement.id, vars });
const same = (a, b) => a.household !== undefined && a.household !== null && a.household === b.household;
const quarrel = (m) => `what came of ${theStory(m.ti)}`;
// A story's name, in the middle of a sentence.
export function theStory(ti) {
  return /^(The|A|An) /.test(ti) ? ti[0].toLowerCase() + ti.slice(1) : `"${ti}"`;
}
const GO = {
  reckoning: (S, L, r, m, w) => (w && !same(r, w) ? base(L, { who: REF(L, r), on: REF(L, w) }, { gen: (m.gen || 0) + 1, what: m.t }) : null),
  feud: (S, L, r, m, w) => (w && !same(r, w) && w.name.last !== r.name.last ? base(L, { a: REF(L, r), b: REF(L, w) }, { why: quarrel(m), fa: r.name.last, fb: w.name.last, step: 0 }) : null),
  honour_duel: (S, L, r, m, w) => (w && !same(r, w) ? base(L, { a: REF(L, r), b: REF(L, w) }, { insult: quarrel(m) }) : null),
  rivalry: (S, L, r, m, w) => (w && !same(r, w) ? base(L, { a: REF(L, r), b: REF(L, w) }, { over: w.job === r.job ? `who's the better ${r.job}` : 'the last word' }) : null),
  old_debt: (S, L, r, m, w) => {
    if (m.g === 'guilty') return w ? base(L, { who: REF(L, r), to: REF(L, w) }, { kind: 'amends', what: m.t }) : null;
    // (Under one roof, it's paid every day.)
    const to = m.pl ? { t: 'pl', pid: m.pl } : m.up && w && !same(r, w) ? REF(L, w) : null;
    return to ? base(L, { who: REF(L, r), to }, { kind: 'thanks', what: m.t }) : null;
  },
  venture: (S, L, r, m, w, rng) => {
    const v = rng.pick([['teahouse', 'a teahouse', 'herb', 6], ['pies', 'a pie stall', 'apple', 8], ['hats', 'a hat shop', 'cloth', 6], ['smoke', 'a smokehouse', 'fish', 8]]);
    return r.venture ? null : base(L, { owner: REF(L, r) }, { kind: v[0], biz: v[1], wants: v[2], n: v[3], need: 20 + rng.int(0, 50) });
  },
  moneylender: (S, L, r, m, w, rng) => {
    const lender = residents(L).find((q) => q !== r && q.age === 'adult' && q.idx !== m.w && (q.traits || []).some((t) => t === 'stingy' || t === 'shrewd') && (q.coins || 0) > 30 && !bond(q, r));
    return (r.coins || 0) < 40 && lender ? base(L, { debtor: REF(L, r), lender: REF(L, lender) }, { sum: 40 + rng.int(0, 60), what: rng.pick(['the tools of their trade', 'the cow and the cart', 'the last of the furniture']) }) : null;
  },
  gambler: (S, L, r, m, w, rng) => {
    const tav = L.buildings.find((b) => b.type === 'tavern' && b.inside && !b.underConstruction);
    const kin = residents(L).find((q) => q !== r && q.age !== 'child' && ['partner', 'child', 'parent', 'sibling', 'household'].includes(bond(r, q)));
    return tav && kin ? base(L, { gambler: REF(L, r), kin: REF(L, kin) }, { lost: 30 + rng.int(0, 60), at: { x: tav.inside.x, z: tav.inside.z } }) : null;
  },
  thief: (S, L, r) => ((r.coins || 0) < 25 && !['guard', 'mayor', 'priest'].includes(r.job) ? base(L, { thief: REF(L, r) }, {}) : null),
  courtship: (S, L, r, m, w, rng) => {
    const free = (q) => q.age === 'adult' && !q.courting && !q.spouse && (q.partner === null || q.partner === undefined) && !q.jailed;
    if (!free(r)) return null;
    // (Whoever helped them, if they're free; else somebody they've warmed to.)
    const at = m.up && w && free(w) ? w : rng.shuffle(residents(L).filter((q) => q !== r && free(q))).sort((x, y) => opinionOf(r, nk(y)) - opinionOf(r, nk(x)))[0];
    return at && !same(r, at) && !blood(r, at) ? base(L, { a: REF(L, r), b: REF(L, at) }, {}) : null;
  },
  election: (S, L, r, m, w, rng) => {
    const mayor = residents(L).find((q) => q.job === 'mayor');
    if (!mayor || mayor === r || r.job === 'guard' || L.settlement.type === 'village' || S.sim.office.holder(L.settlement.id)) return null;
    // (Not again so soon: the town's only just voted.)
    if (S.threads.some((t) => t.m === 'election' && t.sid === L.settlement.id && S.now - t.born < 25 * DAY)) return null;
    const [p, q] = rng.shuffle(['tax', 'walls', 'feast', 'roads', 'school']);
    return base(L, { a: REF(L, mayor), b: REF(L, r) }, { pa: p, pb: q });
  },
  the_book: (S, L, r, m) => {
    // (An election isn't a book, whatever the loser thinks.)
    if (['sore_loser', 'election', 'the_book'].includes(m.m)) return null;
    const who = residents(L).find((q) => q !== r && q.age !== 'child' && !q.writing && (['scholar', 'priest'].includes(q.job) || (q.hobbies || []).includes('reading') || (q.traits || []).includes('bookish')));
    return who && S.thread(m.th) && S.thread(m.th).hist.filter((h) => !h.hidden).length >= 3 ? base(L, { writer: REF(L, who), about: REF(L, r) }, { tale: m.th, what: m.t, tag: m.g }) : null;
  },
};
const LEADS = {
  ruined: [['reckoning', 2.5], ['moneylender', 1.5], ['gambler', 1.2], ['thief', 1], ['venture', 0.8]], humbled: [['reckoning', 1.6], ['rivalry', 1.6], ['honour_duel', 1.2], ['venture', 0.8], ['the_book', 0.8]],
  spurned: [['courtship', 1.4], ['reckoning', 0.8], ['rivalry', 1], ['gambler', 0.7], ['venture', 0.6]], wronged: [['reckoning', 3], ['feud', 1.5], ['election', 1.2], ['honour_duel', 1], ['the_book', 0.8]],
  saved: [['old_debt', 3], ['courtship', 1], ['venture', 0.5]], proud: [['venture', 1], ['the_book', 1], ['election', 0.7], ['courtship', 0.6], ['old_debt', 0.4]], guilty: [['old_debt', 3], ['gambler', 0.6]], mended: [['courtship', 1], ['venture', 0.5]], hunted: [['election', 0.8], ['venture', 0.5]],
};

// Of everyone about, someone with a thing on their mind who does something
// about it today: { m (the kind of story), o (for Saga.begin) }, or null.
export function leadsOn(S, rng, room = () => true) {
  const busy = new Set();
  for (const th of S.live()) for (const c of Object.values(th.cast)) if (c && c.t === 'rec') busy.add(`${c.sid}:${c.idx}`);
  const all = [];
  for (const L of S.game.world.layouts.values()) {
    if (!L.econ || L.settlement.deserted) continue;
    for (const r of L.npcs) {
      if (!r.past || !r.past.length || !alive(r) || r.away || r.migrated || r.visitor || r.age === 'child' || r.ruler !== undefined || r.soldier !== undefined || r.captive !== undefined || r.jailed || busy.has(`${L.settlement.id}:${r.idx}`)) continue;
      for (const m of r.past) {
        const age = S.day - m.d;
        // (Not the same day; and what's theirs, not their people's, mostly.)
        if (m.u || age < 3 || age > 60 || !LEADS[m.g] || (m.kin && !rng.chance(0.15))) continue;
        const w = m.w !== undefined && m.sid === L.settlement.id ? L.npcs[m.w] : null;
        all.push([{ L, r, m, w: w && alive(w) && !w.away && !w.migrated && w.ruler === undefined && !busy.has(`${L.settlement.id}:${w.idx}`) ? w : null }, m.s * (m.pl ? 3 : 1)]);
      }
    }
  }
  for (let i = 0; i < 6 && all.length; i++) {
    const q = rng.weighted(all);
    const opts = LEADS[q.m.g].filter(([k]) => room(k));
    while (opts.length) {
      const k = rng.weighted(opts);
      opts.splice(opts.findIndex((x) => x[0] === k), 1);
      const o = GO[k](S, q.L, q.r, q.m, q.w, rng);
      if (!o) continue;
      o.vars.led = q.m.th;
      o.vars.ledBy = q.r.idx;
      return { m: k, o, used: q.m };
    }
  }
  return null;
}
