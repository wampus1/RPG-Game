// (Round 153) What a great story leaves behind it, besides who won.
//
//   - Grudges in families: someone hanged, or killed on the square, has
//     people, and they know who did it. They don't forget, and when somebody
//     next has to stand up in that town, it may well be one of them.
//   - A song: made in the town it happened in, sung at the inns round about.
//     People who know a song about the last ones who tried are a little
//     readier to try again.
//   - A book: somebody who was there, or knows someone who was, sits down
//     and writes it all out, with the days in order (see GENRES.ages in
//     game/books/books.js, and sim/publishing.js).
//
// Kept small: two dozen songs and as many tales, the oldest let go first.
import { alive, DAY, ledger } from '../econ.js';
import { remember, warm } from '../mind/memory.js';
import { hash4 } from '../../util/rng.js';
import { RNG } from '../../util/rng.js';

const KEEP = 24;
const STILL = 90; // days a family goes on about it

// ------------------------------------------------------------ grudges
const kinOf = (L, r) => L.npcs.filter((q) => q !== r && alive(q) && !q.migrated && (q.partner === r.idx || r.partner === q.idx || (r.children || []).includes(q.idx) || (r.parents || []).includes(q.idx) || (q.children || []).includes(r.idx)
  || ((r.parents || []).length && (q.parents || []).some((p) => (r.parents || []).includes(p)))));
const relOf = (r, q) => (q.partner === r.idx || r.partner === q.idx ? 'the one they married' : (r.children || []).includes(q.idx) || (q.parents || []).includes(r.idx) ? 'their father or mother' : (q.children || []).includes(r.idx) ? 'their child' : 'their own flesh and blood');

// `r` is dead (or driven out: `how`), and `by` ({ sid, idx, name }) had it
// done: their people take it to heart. How many of them.
export function grudge(S, L, r, by, how) {
  let n = 0;
  for (const q of kinOf(L, r)) {
    q.sore = { day: S.day, by: by ? by.name : null, idx: by && by.sid === L.settlement.id ? by.idx : null, how, who: r.name.first, rel: relOf(r, q) };
    remember(q, { k: how === 'driven out' ? 'loss' : 'killed', n: r.name.first, v: -1, s: 0.9 }, S.day);
    if (q.sore.idx !== null) warm(q, `n:${by.idx}`, -0.7);
    n++;
  }
  return n;
}

// Whether they've still a score to settle (and how it's told: a clause).
export const isSore = (S, r) => !!r && !!r.sore && S.day - r.sore.day < STILL;
export const soreWhy = (r) => `${r.sore.who} was ${r.sore.how}, and that was ${r.sore.rel}`;

// ------------------------------------------------------------ songs
// How each kind of ending is sung of: a title, and four lines. `{a}`: who it
// was about; `{t}`: where; `{b}`: who was against them.
const SONGS = {
  sad: [
    ['Flowers for {a}', ['They set a lamp in {t} for {a},', 'and the wind has put it out;', 'and they lit it, and they lit it,', 'and there\'s someone still about.']],
    ['The Last Morning of {a}', ['Oh who will walk with {a}, love,', 'the hill is cold and steep?', 'I\'d walk with {a} myself, love,', 'but I\'ve my place to keep.']],
  ],
  glad: [
    ['{a} on the Barrel', ['Up stood {a} on a barrel,', 'in the middle of the square,', 'and said a thing in {t}', 'that they felt from here to there.']],
    ['Open the Gate for {a}', ['Open the gate for {a},', 'and never ask who\'s come;', 'for half of {t} is out of bed', 'and the other half\'s a drum.']],
  ],
  sly: [
    ['{a}\'s New Coat', ['Oh where did you get it, {a},', 'that fine new coat of red?', 'I had it for a word or two', 'I very nearly said.']],
    ['Nobody Saw', ['Nobody saw it in {t},', 'nobody heard a thing;', 'nobody\'ll tell you, stranger,', 'but anyone will sing.']],
  ],
  road: [
    ['The Road Out of {t}', ['There\'s a road runs out of {t}', 'and it doesn\'t come back in,', 'and {a} went down it singing', 'with a hole in either shin.']],
    ['Eleven Pairs of Boots', ['Eleven pairs of boots, my dear,', 'went over the hill with {a};', 'they\'d a kettle and a candle,', 'and they\'re walking still, they say.']],
  ],
  war: [
    ['The Carts Come Home', ['The carts went out from {t}, lads,', 'the carts went out in rain;', 'and some came home with flour, lads,', 'and some came home again.']],
    ['What Was It For, {a}?', ['What was it for, then, {a},', 'the drum and the flag and the mud?', 'I\'d tell you if I knew it,', 'and I\'d hum it if I could.']],
  ],
};
const MOOD = {
  schism_martyr: 'sad', outlaw_hanged: 'sad', outlaw_sold: 'sad', martyr: 'sad', innocent: 'sad', schism_exile: 'road', schism_driven: 'road', crushed: 'road', outlaw_scattered: 'road',
  schism_new: 'glad', schism_throne: 'glad', schism_split: 'glad', schism_mended: 'glad', outlaw_friend: 'glad', outlaw_king: 'glad', reform: 'glad', free_town: 'glad', square_rules: 'glad',
  bought: 'sly', schism_recanted: 'sly', outlaw_pardoned: 'sly', tyrant: 'sly', hidden: 'sly',
  war_bled: 'war', war_won: 'war', war_lost: 'war', war_mutiny: 'war', war_coalition: 'war', war_wed: 'glad',
};

export const songsIn = (S, sid) => (S.songs || []).filter((q) => q.sids.includes(sid));

// Who it's a song about: whoever it was all for, or else whoever ruled there.
const heroOf = (th) => {
  const v = th.vars;
  const c = (v.c || []).find((q) => q.k === (v.won || 'a')) || (v.c || [])[0];
  return c ? c.name.split(' ')[0] : null;
};

function makeSong(S, th, rng) {
  const mood = MOOD[th.outcome];
  const v = th.vars;
  const s = S.game.world.ow.settlements[v.cap];
  const a = heroOf(th);
  if (!mood || !s || !a) return null;
  const taken = new Set((S.songs || []).map((q) => q.name));
  const fill = (t) => t.replace(/\{a\}/g, a).replace(/\{t\}/g, s.name);
  const opts = SONGS[mood].map(([n, l]) => ({ name: fill(n), lines: l.map(fill) })).filter((q) => !taken.has(q.name));
  if (!opts.length) return null;
  const q = rng.pick(opts);
  const near = [...S.game.world.layouts.values()].filter((L) => L.econ && L.settlement !== s && !L.settlement.deserted && Math.hypot(L.settlement.cx - s.cx, L.settlement.cz - s.cz) < 12).map((L) => L.settlement.id);
  const song = { ...q, th: th.id, arc: v.arc, mood, sid: s.id, day: S.day, sids: [s.id, ...near.slice(0, 5)], about: v.c && v.c[0] ? v.c[0].name : a, how: th.outcome };
  (S.songs ||= []).push(song);
  if (S.songs.length > KEEP) S.songs.shift();
  const L = S.game.world.layouts.get(s.id);
  if (L && L.econ) ledger(L, S.day, `Someone has made a song of it, and it's all over the inns: "${q.name}".`);
  for (const sid of song.sids.slice(1)) S.rumour(sid, s.id, `They're singing a new one, from ${s.name}: "${q.name}".`);
  return song;
}

// ------------------------------------------------------------ the tale of it
// What a book of it can draw on: only what came to be known.
function makeTale(S, th) {
  const v = th.vars;
  const s = S.game.world.ow.settlements[v.cap];
  const lines = th.hist.filter((h) => !h.hidden).map((h) => ({ day: Math.max(1, Math.floor(h.at / DAY)), text: h.text }));
  if (!s || lines.length < 4) return null;
  const root = S.facts.tale([v.facts && v.facts[0]].filter((q) => q !== undefined), null, 6).filter((f) => !f.secret && f.id !== v.facts[0]);
  const t = {
    id: `t${th.id}`, arc: v.arc, outcome: th.outcome, title: th.title, sid: s.id, civ: v.civ ?? null, from: Math.max(1, Math.floor(th.born / DAY)), to: S.day,
    lines: lines.slice(0, 26), root: root.map((f) => f.text), who: (v.c || []).map((c) => ({ name: c.name, claim: c.claim, why: c.why })),
  };
  (S.tales ||= []).push(t);
  if (S.tales.length > KEEP) S.tales.shift();
  return t;
}

// (Round 156) The same, of a smaller story (see motifs/echoes.js): kept by
// whoever's writing it till it's done.
export function taleOf(S, th, about, what) {
  const lines = th.hist.filter((h) => !h.hidden).map((h) => ({ day: Math.max(1, Math.floor(h.at / DAY)), text: h.text }));
  if (lines.length < 3 || th.sid === null) return null;
  const who = Object.entries(th.vars.mot || {}).filter(([k]) => th.names[k] && th.names[k] !== about).slice(0, 3).map(([k, m]) => ({ name: th.names[k], claim: 'was in it from the start', why: m.t }));
  return { id: `t${th.id}`, arc: th.m, outcome: th.outcome, title: th.title, sid: th.sid, civ: null, from: Math.max(1, Math.floor(th.born / DAY)), to: S.day, lines: lines.slice(0, 26), root: [], who: [{ name: about, claim: 'was at the heart of it', why: what || 'it was nobody\'s fault' }, ...who] };
}

// Someone near who writes: in a week or two, there's a book.
function setWriting(S, t, rng) {
  const s0 = S.game.world.ow.settlements[t.sid];
  const Ls = [...S.game.world.layouts.values()].filter((L) => L.econ && !L.settlement.deserted && Math.hypot(L.settlement.cx - s0.cx, L.settlement.cz - s0.cz) < 14)
    .sort((a, b) => Math.hypot(a.settlement.cx - s0.cx, a.settlement.cz - s0.cz) - Math.hypot(b.settlement.cx - s0.cx, b.settlement.cz - s0.cz));
  for (const L of Ls.slice(0, 4)) {
    const r = L.npcs.find((q) => alive(q) && !q.away && !q.migrated && !q.visitor && q.age !== 'child' && !q.jailed && !q.writing && (['scholar', 'priest', 'retired'].includes(q.job) || (q.hobbies || []).includes('reading') || (q.traits || []).includes('bookish')));
    if (!r) continue;
    r.writing = { kind: 'ages', tale: t.id, start: S.day, done: S.day + rng.int(6, 16) };
    return r;
  }
  return null;
}

// A great story over (see Saga.end).
export function legacy(S, th) {
  if (['faded', 'cut_short', 'dispersed', 'war_stood_down', 'schism_faded'].includes(th.outcome)) return;
  const rng = new RNG(hash4(th.seed, 0x1e6a));
  if (rng.chance(0.75)) makeSong(S, th, rng);
  const t = makeTale(S, th);
  if (t && rng.chance(0.6)) setWriting(S, t, rng);
}
