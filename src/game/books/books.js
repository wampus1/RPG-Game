// (Round 126) Books: written, not shelved. Every book on every shelf is
// one of the world's own library: a town's annals, the history of a realm,
// an account of a war, a traveller's road, a people's table, the old
// places about a town, the beasts of a land, the things that were here
// before anyone, a book of a faith. What's in it is the world (see
// lore.js); how it's said is the chains' (see write.js).
//
// The library is the same for everyone and every time: each book is a kind
// and a subject (a town, a realm, a war, a land) and a number (there's more
// than one book on most things), and from those its title, its writer, the
// year it was written and every word of it follow. A book cites others,
// older than it, that are themselves in the library (and can be found on
// some shelf). No book tells of what happened after it was written: an
// old history of a town ends where its writer's day did.
//
// The lines of a book, as the reader lays them out (ui/document.js):
//   '\f'       the next page
//   '# Title'  a chapter's heading
//   '~'        an ornament between parts
//   '> text'   set to the right (a signature)
//   anything else, a paragraph.
import { RNG, hash4 } from '../../util/rng.js';
import { personName } from '../../world/names.js';
import { yearOf } from '../../sim/history.js';
import { loreOf, peopleOf, cap, bare, LANDS } from './lore.js';
import { Writer, tidy } from './write.js';
import { voiceFor } from './voice.js';
import { DISHES, DRINKS } from './corpus/table.js';
import { RECIPES } from './corpus/recipes.js';
import { DISH_RECIPES } from '../../world/recipes.js';
import { ITEMS } from '../../world/items.js';
import { newSeries, addBook, writeNovel, nextBookType } from './novels.js';
import { MEATY, FISHY } from '../../sim/culture.js';
import { alive, mayorOf } from '../../sim/econ.js';

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI'];
export const START_YEAR = yearOf(0);

function strHash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

// ------------------------------------------------------------ the kinds of book
// Each: `subjects(lore)` (what there are books of, each { id, ... });
// `title(rng, subj, lore)`; `style(subj)` (whose people the writer is);
// `fresh` (written in the present day: it tells of what's happening now);
// `write(W, lore, subj, meta, rng)` its lines.
export const GENRES = {};
const GENRE_IDS = () => Object.keys(GENRES);

// ------------------------------------------------------------ writers
// Who wrote it, and how they sign themselves.
function writerOf(rng, style, where, faith) {
  const n = personName(rng, style || 'vale');
  const name = `${n.first} ${n.last}`;
  const at = where || 'the road';
  const what = rng.pick([
    // (A lantern-bearer of the Lantern-Bearer is a lantern-bearer at the temple.)
    `of ${at}`, `of ${at}`, faith && faith.god.toLowerCase().includes(faith.clergy) ? `${faith.clergy} at the temple of ${at}` : `${faith ? faith.clergy : 'priest'} of ${faith ? faith.god : 'the old gods'}, at ${at}`,
    `clerk to the council of ${at}`, `schoolmaster of ${at}`, `once of ${at}`, `scholar, of ${at}`,
  ]);
  return { name, first: n.first, sign: `${name}, ${what}` };
}

// ------------------------------------------------------------ the library
// A book's seed, from what it is.
function seedOf(lore, genre, sid, n) {
  return hash4(lore.seed, strHash(genre), strHash(String(sid)), n | 0);
}

// What a book is, before a word of it's written: its title, its writer, its
// year. `entry`: { genre, subj, n }.
export function metaOf(lore, entry) {
  const G = GENRES[entry.genre];
  const seed = seedOf(lore, entry.genre, entry.subj.id, entry.n);
  const rng = new RNG(seed);
  const title = G.title(rng, entry.subj, lore, entry.n);
  const style = G.style(entry.subj, lore);
  const where = G.where ? G.where(entry.subj, lore) : null;
  const author = entry.meta && entry.meta.author ? entry.meta.author : G.authorOf ? G.authorOf(entry.subj) : writerOf(rng, style, where ? where.name : null, where ? where.faith : null);
  author.voice ||= voiceFor(seed, author.sign);
  // Written in the years before (the same years every time), or (a book of
  // what's happening now) this year; (Round 127) or in the year a writer of
  // the world put it out (see sim/publishing.js).
  const fresh = G.fresh ? G.fresh(entry.subj, lore, rng) : rng.chance(0.25);
  let year = fresh ? lore.now : START_YEAR - rng.int(1, 60);
  if (G.earliest) year = Math.max(year, Math.min(lore.now, G.earliest(entry.subj, lore)));
  if (G.yearOf) year = G.yearOf(entry.subj, entry.n);
  if (entry.meta && entry.meta.year) year = entry.meta.year;
  return { genre: entry.genre, subj: entry.subj, n: entry.n, seed, title, author, year, style, where, lore };
}

// Every book there is to be had in the world now (each kind, each subject,
// a few of each).
export function library(lore) {
  if (lore._library) return lore._library;
  const out = [];
  for (const g of GENRE_IDS()) {
    const G = GENRES[g];
    for (const subj of G.subjects(lore)) for (let n = 0; n < (G.copiesOf ? G.copiesOf(subj) : G.copies || 2); n++) out.push({ genre: g, subj, n });
  }
  // (Round 127) And what the writers of the world have put out since.
  const pub = lore.game.sim && lore.game.sim.publishing;
  if (pub) out.push(...pub.entries(lore));
  lore._library = out;
  return out;
}

// (Round 127) A book of the library by its id ("annals:3:0",
// "novel:nv1k2:1"), written out; null if there's no such book now.
export function bookById(lore, id) {
  const e = library(lore).find((q) => idOf(q) === id);
  return e ? writeBook(lore, e) : null;
}
export const idOf = (e) => `${e.genre}:${e.subj.id}:${e.n}`;

// Books to cite: older than this one, on something near it.
function citable(lore, meta, near = () => true) {
  const out = [];
  for (const e of library(lore)) {
    if (e.genre === meta.genre && e.subj.id === meta.subj.id) continue;
    if (e.genre === 'novel') continue;
    if (!near(e)) continue;
    const m = metaOf(lore, e);
    if (m.year < meta.year) out.push(m);
  }
  return out;
}

// ------------------------------------------------------------ a book
// The book on a shelf at (x, y, z): one of the library, more likely one on
// where the shelf is.
export function bookAt(game, x, y, z) {
  const e = shelfEntry(game, x, y, z, 0);
  return e ? writeBook(loreOf(game), e) : null;
}

// (Round 128) The few books a shelf holds (their ids, each one different):
// what its container is filled with the first time it's looked in.
export function shelfBooks(game, x, y, z, n = 3) {
  const out = [];
  for (let k = 0; k < n * 4 && out.length < n; k++) {
    const e = shelfEntry(game, x, y, z, k);
    if (!e) break;
    const id = idOf(e);
    if (!out.includes(id)) out.push(id);
  }
  return out;
}

function shelfEntry(game, x, y, z, salt) {
  const lore = loreOf(game);
  const rng = new RNG(hash4(x, y, z, (game.seed ^ 0x600c) + salt * 0x9e37));
  const ow = game.world.ow;
  const here = ow.settlementAt(x, z) || null;
  const lib = library(lore);
  if (!lib.length) return null;
  const T = here ? lore.town(here) : null;
  const R = T ? T.realm : null;
  const land = T ? T.island : 'thessa';
  // (Mostly what's about here: this town, its realm, its land.)
  const weight = (e) => {
    const s = e.subj;
    let w = GENRES[e.genre].weight || 1;
    if (T && s.town === T.id) w *= 14;
    else if (R && s.realm === R.id) w *= 4;
    else if (s.land === land) w *= 2;
    // (Round 127: and the more it's read, the more shelves it's on.)
    const pub = game.sim && game.sim.publishing;
    if (pub) w *= 0.5 + pub.popOf(idOf(e)) / 40;
    return w;
  };
  let total = 0;
  const ws = lib.map((e) => {
    const w = weight(e);
    total += w;
    return w;
  });
  let r = rng.next() * total;
  let pick = lib[lib.length - 1];
  for (let i = 0; i < lib.length; i++) {
    r -= ws[i];
    if (r <= 0) {
      pick = lib[i];
      break;
    }
  }
  return pick;
}

// A book of the library, written out.
export function writeBook(lore, entry) {
  const meta = metaOf(lore, entry);
  const G = GENRES[entry.genre];
  const W = new Writer(new RNG(meta.seed ^ 0x51ed), meta.author.voice, { records: !['road', 'table', 'deeps', 'beasts'].includes(entry.genre) });
  const rng = new RNG(meta.seed ^ 0x7a11);
  const lines = G.write(W, lore, entry.subj, meta, rng);
  return { title: meta.title, by: meta.author.name, sign: meta.author.sign, year: meta.year, lines, genre: entry.genre, id: idOf(entry), style: meta.style || null };
}

// ------------------------------------------------------------ helpers
// A clause made to follow "in 1102, ...": its first word lower-cased, if
// it's not a name.
// (Only the words that start a sentence and nothing else: never a name.)
const STARTERS = new Set(['A', 'An', 'The', 'There', 'There\'s', 'Whoever', 'Raiders', 'Wolves', 'Spice', 'New', 'Most', 'Pilgrims', 'Folk', 'By', 'Its', 'Some', 'One', 'Every', 'Each']);
function lowFirst(text, names) {
  const t = String(text).replace(/\.$/, '');
  const w = t.split(/[\s,]/)[0];
  if (names.has(w) || !STARTERS.has(w)) return t;
  return t.charAt(0).toLowerCase() + t.slice(1);
}

// A number as it's written out: "sixty-two".
const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
export function NUMW(n) {
  if (n < 20) return ONES[n];
  if (n < 100) return `${TENS[Math.floor(n / 10)]}${n % 10 ? `-${ONES[n % 10]}` : ''}`;
  if (n < 1000) return `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ` and ${NUMW(n % 100)}` : ''}`;
  return String(n);
}

// "In that same year", "Two years later"...
const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
function whenRel(dy) {
  if (dy === 0) return 'in that same year';
  const n = Math.abs(dy);
  if (n === 1) return dy < 0 ? 'the year before' : 'the year after';
  return dy < 0 ? `${NUM[n] || n} years before` : `${NUM[n] || n} years later`;
}

// Names (for telling them from ordinary words).
function namesSet(lore) {
  if (lore._names) return lore._names;
  const s = new Set();
  for (const q of lore.ow.settlements) s.add(q.name);
  for (const R of lore.realms) {
    s.add(R.people);
    s.add(R.short);
    for (const k of R.kings) s.add(k.name);
  }
  lore._names = s;
  return s;
}

// More than one of them: "vicars", "keepers of the well", "spore-wives".
export function plural(w) {
  if (!w) return w;
  const [head, ...rest] = w.split(' of ');
  let p = head;
  if (/(sheep|deer|fish|moose|salmon|cattle|bison|folk)$/.test(head)) p = head;
  else if (/larva$/.test(head)) p = `${head}e`;
  else if (/mouse$/.test(head)) p = head.replace(/mouse$/, 'mice');
  else if (/goose$/.test(head)) p = head.replace(/goose$/, 'geese');
  else if (/(wol|el|hal|cal|lea|shel|thie)f$/.test(head)) p = head.replace(/f$/, 'ves');
  else if (/wife$/.test(head)) p = head.replace(/wife$/, 'wives');
  else if (/man$/.test(head)) p = head.replace(/man$/, 'men');
  else if (/[^aeiou]y$/.test(head)) p = head.replace(/y$/, 'ies');
  else if (/(s|sh|ch|x)$/.test(head)) p = `${head}es`;
  else p = `${head}s`;
  return [p, ...rest].join(' of ');
}

// What a hunter takes, as it's said: "feathers", but "raw meat".
const dropWord = (d) => (/meat|leather|string|gel|dust|sulfur|sulphur|salt|wool|silk|mushroom|ash|resin|moss|coal|ink|glass/.test(d) ? d : plural(d));

const sentence = (s) => tidy(/[.!?]$/.test(s) ? s : `${s}.`);

// The facts every book of a town can draw on.
function townFacts(lore, T, year) {
  const R = T.realm;
  const f = T.faith;
  const h = T.hist;
  const ruler = R ? (year >= lore.now && R.ruler ? R.ruler : (lore.reigning(R, year) || {}).full) : null;
  const age = h ? year - h.founded : null;
  return {
    town: { name: T.name, again: [`the ${T.kind}`] },
    towntype: T.kind,
    realm: R ? { name: R.name, again: ['the realm'] } : null,
    capital: R && R.capital !== T.s ? R.capName : null,
    ruler,
    people: R ? R.people : peopleOf(T.style),
    land: T.land,
    ground: T.ground,
    water: T.water,
    founder: h ? { name: h.founder, again: ['the founder'] } : null,
    founded: h ? String(h.founded) : null,
    age: age ? String(age) : null,
    famous: h ? h.famous.replace(/^its /, 'its ') : null,
    dish: T.dishes[0] ? T.dishes[0].toLowerCase() : null,
    dish2: T.dishes[1] ? T.dishes[1].toLowerCase() : null,
    drink: T.cuisine.drink,
    god: f ? f.god : null,
    faith: f ? f.faith : null,
    feast: f ? f.feast : null,
    symbol: f ? f.symbol : null,
    holyday: f ? f.holyName : null,
    clergy: f ? f.clergy : null,
    clergies: f ? plural(f.clergy) : null,
    virtue: f ? f.virtue : null,
    year: String(year),
  };
}

// A book cited: its title, its writer, what it's about.
function citeFacts(m) {
  if (!m) return {};
  const G = GENRES[m.genre];
  return { otherbook: m.title, otherauthor: m.author.name, othertopic: G.topic ? G.topic(m.subj, m.lore) : null };
}

// The chapters, set out: each one starts a page.
function chapter(out, n, title) {
  if (out.length) out.push('\f');
  out.push(`# ${n ? `${ROMAN[n] || n}. ` : ''}${title}`);
}

// ============================================================ the annals of a town
const KIND_WORDS = { battle: 'Battle', ceded: 'A New Allegiance', proclaimed: 'The Crown', fire: 'Fire', flood: 'Flood', plague: 'Sickness', siege: 'Siege', famine: 'Hunger', omen: 'Omens', temple: 'The Temple', oath: 'Oaths', war: 'War', good: 'Good Years', bad: 'Hard Years', dungeon: 'Old Places', news: 'Recent Years', statue: 'Statues', drought: 'Drought', winter: 'Winter', fog: 'The Fog', wreck: 'The Wreck', lore: 'Remembered Things', founded: 'The Founding', build: 'Building', trade: 'Trade', festival: 'Feasts and Fairs', growth: 'Growing', feud: 'Feuds', scandal: 'Scandal', people: 'Its People', beast: 'Beasts', quake: 'The Shaking', name: 'A New Name', mine: 'The Mines' };

GENRES.annals = {
  weight: 1.4,
  copies: 2,
  subjects: (lore) => lore.ow.settlements.filter((s) => !s.haven).map((s) => lore.town(s)).filter((T) => T && T.hist).map((T) => ({ id: `t${T.id}`, town: T.id, realm: T.realm ? T.realm.id : null, land: T.island, T })),
  title: (rng, subj) => rng.pick([`The Annals of ${subj.T.name}`, `A History of ${subj.T.name}`, `${subj.T.name}: A Chronicle`, `The Book of ${subj.T.name}`, `Of ${subj.T.name} and Its People`, `The Story of ${subj.T.name}`]),
  style: (subj) => subj.T.style,
  topic: (subj) => subj.T.name,
  where: (subj) => ({ name: subj.T.name, faith: subj.T.faith }),
  fresh: (subj, lore, rng) => rng.chance(0.4) || subj.T.hist.founded >= START_YEAR - 2,
  earliest: (subj) => subj.T.hist.founded + 2,
  write(W, lore, subj, meta, rng) {
    const T = subj.T;
    const h = T.hist;
    const out = [];
    const facts = { ...townFacts(lore, T, meta.year), subject: T.name, histtown: T.name };
    const names = namesSet(lore);
    // Preface.
    const cite = rng.pick(citable(lore, meta, (e) => (e.subj.town === T.id && ['annals', 'deeps', 'road'].includes(e.genre)) || (T.realm && e.subj.realm === T.realm.id && ['realm', 'war'].includes(e.genre))));
    chapter(out, 0, 'To the Reader');
    // (A writer of the clergy says a word for their god.)
    const clergy = T.faith && meta.author.sign.includes(T.faith.clergy);
    out.push(W.para('preface', { ...facts, ...citeFacts(cite) }, { min: 3, max: 5, pools: clergy ? {} : { pious: 'none' } }));
    out.push(`> ${meta.author.sign}, in the year ${meta.year}`);
    // The land, and the founding.
    let n = 1;
    chapter(out, n++, 'The Land and the Founding');
    out.push(W.para('land', facts, { min: 2, max: 3 }));
    const first = h.entries.find((q) => q.kind === 'founded');
    out.push(W.para('founding', facts, { min: 3, max: 4, fixed: { arrive: sentence(first ? first.text : `${T.name} was founded by ${h.founder} in ${h.founded}`) } }));
    // The years, a chapter to each few: the town's own history, and what
    // the long past brought to it (see lore.js).
    const list = [...h.entries.filter((q) => q.kind !== 'founded'), ...pastHere(lore, T, h)].filter((q) => q.y <= meta.year).sort((p, q) => p.y - q.y);
    // (A town given up in an old war swore its first oath to the realm that
    // gave it up.)
    for (const w of lore.wars.filter((q) => q.ceded === T.s)) {
      for (const q of list) if (q.kind === 'realm' && /swore itself/.test(q.text) && q.y < w.end) q.text = q.text.replace(/to the .*\.$/, `to ${w.loser.name}.`);
    }
    const per = list.length > 6 ? 3 : 2;
    let lastQ = null;
    for (let i = 0; i < list.length; i += per) {
      const part = list.slice(i, i + per);
      const kinds = [...new Set(part.map((q) => KIND_WORDS[kindOf(q)] || 'Remembered Things'))].slice(0, 2);
      chapter(out, n++, `${part[0].y}${part[part.length - 1].y !== part[0].y ? ` to ${part[part.length - 1].y}` : ''}: ${kinds.join(' and ')}`);
      for (const q of part) {
        out.push(this.event(W, lore, T, q, facts, names, rng, lastQ));
        lastQ = q;
      }
    }
    // Its ways.
    chapter(out, n++, `The Ways of ${T.name}`);
    out.push(W.para('ways', facts, { min: 3, max: 4 }));
    // Its tale.
    if (h.legend) {
      const d = T.dungeons[0];
      chapter(out, n++, 'An Old Story');
      const leg = lowFirst(h.legend, names);
      out.push(W.para('legend', { ...facts, dungeon: d ? d.name : null, where: d ? lore.whereOf(d) : null }, { min: 3, max: 4, fixed: { tell: sentence(rng.pick([`The old folk of ${T.name} say that ${leg}`, `They say in ${T.name} that ${leg}`, `It is said that ${leg}`])) } }));
    }
    // Today.
    chapter(out, n++, `${T.name} in the Year ${meta.year}`);
    const state = T.s.condition === 'prosperous' ? rng.pick(['prosperous and growing', 'busier than it has ever been', 'thriving']) : T.s.condition === 'poor' ? rng.pick(['poorer than it was', 'hard pressed', 'struggling']) : rng.pick(['much as it has always been', 'a fair place to live', 'quiet and well kept']);
    const pools = T.realm ? {} : { realm: 'present.free' };
    // (Written this year: who lives there now, and who keeps its hall.)
    const nowF = {};
    if (meta.year >= lore.now && T.L) {
      const live = T.L.npcs.filter((r) => alive(r) && !r.migrated).length;
      if (live > 8) nowF.souls = String(Math.round(live / 10) * 10);
      const m = mayorOf(T.L);
      if (m && m.name) nowF.mayor = `${m.name.first} ${m.name.last}`;
    }
    out.push(W.para('present', { ...facts, state, ...nowF }, { min: 3, max: 5, pools }));
    out.push('~');
    return out;
  },
  // One thing that happened, its paragraph.
  event(W, lore, T, q, facts, names, rng, prevQ = null) {
    const kind = kindOf(q);
    let text = q.kind === 'news' || q.kind === 'statue' ? null : lowFirst(q.text, names);
    // (What the long past brought: the battle's own words, and its war.)
    const war = q.war ? { war: q.war.name, battle: q.b ? q.b.name : null, winner: q.b ? q.b.winner.name : null, loser: q.b ? q.b.loser.name : null, victor: q.war.victor ? q.war.victor.name : null, loser2: q.war.loser ? q.war.loser.name : null } : {};
    let when = null;
    let more = {};
    // (An old place: its whole story, as the town tells it.)
    if (kind === 'dungeon') {
      const d = T.dungeons.find((x) => x.origin && x.origin.short && cap(x.origin.short) === q.text);
      if (d) {
        when = retell(W, untold(d.origin.text.replace(/ They say[^.]*\.$/, ''), (W.told ||= new Set())));
        more = { dungeon: d.name, where: lore.whereOf(d) };
      }
    }
    // (A thing that befell it, not a thing that was done: "A hungry winter:
    // the snow lay till spring...")
    if (text && /^(a|an|the) [^,.;:]{0,40}:/i.test(text)) when ||= rng.pick([`In ${q.y} came ${text}`, `The year ${q.y} brought ${text}`]);
    // (Following on from the last thing told: how long after, and whether
    // the town was still reeling from it.)
    if (text && prevQ && !when) {
      const dy = q.y - prevQ.y;
      const was = kindOf(prevQ);
      const hard = /bad|fire|flood|plague|siege|famine|drought|winter|fog|wreck|battle|war|quake|beast|scandal/.test(was);
      const op = W.opener('then', facts);
      const nounish = /^(a|an|the) [^,.;:]{0,40}:/i.test(text);
      if (dy === 0) when = nounish ? `That same year came ${text}` : `That same year, ${text}`;
      else if (dy <= 3 && hard && !nounish) when = `${T.name} had scarcely begun to recover when, in ${q.y}, ${text}`;
      else if (dy === 1) when = nounish ? `The very next year brought ${text}` : `The very next year, ${text}`;
      else if (dy <= 5 && !nounish) when = `Only ${NUMW(dy)} years later, in ${q.y}, ${text}`;
      else if (dy >= 30) {
        const QUIET = [
          `For ${NUMW(dy)} years after that, the rolls of ${T.name} record little but births, weddings and the price of grain.`,
          `There followed ${NUMW(dy)} quiet years, in which the rolls record nothing but births, burials and a long quarrel about a drain.`,
          `A long peace followed: ${NUMW(dy)} years in which nothing happened in ${T.name} that anyone thought worth writing down.`,
          `The next ${NUMW(dy)} years passed quietly, and the rolls have little to say of them.`,
          `Then came a lull of ${NUMW(dy)} years: a generation grew up, married and grew old without anything much to tell its grandchildren.`,
        ];
        // (No quiet spell said the same way twice in a book.)
        W.quiet ||= new Set();
        let qi = QUIET.findIndex((x, i) => !W.quiet.has(i) && rng.chance(0.4));
        if (qi < 0) qi = QUIET.findIndex((x, i) => !W.quiet.has(i));
        if (qi < 0) qi = rng.int(0, QUIET.length - 1);
        W.quiet.add(qi);
        const quiet = QUIET[qi];
        when = `${quiet} ${nounish ? `Then, in ${q.y}, came ${text}` : `Then, in ${q.y}, ${text}`}`;
      } else if (!nounish && rng.chance(0.6)) {
        // (Some years on: how long, said a different way each time.)
        const GAP = [
          `${cap(NUMW(dy))} years on, in ${q.y}, ${text}`,
          `In ${q.y}, ${NUMW(dy)} years after that, ${text}`,
          `The next thing the rolls think worth telling befell in ${q.y}, when ${text}`,
          dy >= 10 ? `Nothing more of note is recorded until ${q.y}, when ${text}` : `Not long after, in ${q.y}, ${text}`,
          op ? `${op} ${text}` : `In ${q.y}, ${text}`,
        ];
        W.gaps ||= new Set();
        let gi = GAP.findIndex((x, i) => !W.gaps.has(i) && rng.chance(0.4));
        if (gi < 0) gi = GAP.findIndex((x, i) => !W.gaps.has(i));
        if (gi >= 0) {
          W.gaps.add(gi);
          when = GAP[gi];
        }
      }
    }
    if (text && (q.war || q.land || q.kind === 'proclaimed')) when ||= `In ${q.y}, ${text}`;
    when ||= text ? rng.pick([`In the year ${q.y}, ${text}`, `In ${q.y}, ${text}`, `It was in ${q.y} that ${text}`]) : rng.pick([`In ${q.y}, the rolls of ${T.name} record: "${q.text.replace(/\.$/, '')}."`, `The rolls of ${T.name} for ${q.y} say only this: "${q.text.replace(/\.$/, '')}."`]);
    // What else happened then, elsewhere.
    // (What else happened then: on the same land first.)
    // (Not the thing itself, told again from the realm's rolls.)
    const near = lore.near(q.y, 3, T.realm ? T.realm.id : -1).filter((e) => (e.kind !== 'proclaimed' || (q.kind !== 'proclaimed' && rng.chance(0.5))) && !(e.y === q.y && e.kind === q.kind));
    const here = near.filter((e) => e.land === T.island || e.realms.some((id) => (lore.byCiv.get(id) || {}).island === T.island));
    const e = here.length ? rng.pick(here) : near.length && rng.chance(0.3) ? rng.pick(near) : null;
    const link = e ? { when: cap(whenRel(e.y - q.y)), whenlow: whenRel(e.y - q.y), other: lowFirst(e.text, names) } : {};
    const pools = {};
    for (const mv of ['detail', 'after']) {
      if (W.has(`event.${mv}.${kind}`)) pools[mv] = `event.${mv}.${kind}`;
      else pools[mv] = `event.${mv}.${/fire|flood|plague|siege|famine|drought|winter|fog|wreck/.test(kind) ? 'bad' : 'lore'}`;
    }
    return W.para('event', { ...facts, ...link, ...more, ...war, year: String(q.y) }, { min: 2, max: 5, fixed: { when: sentence(when) }, pools });
  },
};

// (Round 127) How one battle of a war leads on to the next: the side that
// won the last pressing on, the side that lost it wanting it back, or the
// two of them a while getting their breath.
function warLead(prev, b, siege, f, rng) {
  const dy = b.y - prev.y;
  const prevAt = prev.at ? prev.at.name : prev.name;
  const met = siege ? `the army of ${f.besieger} came before the walls of ${f.place}, and ${b.name} began` : `the two hosts met again, at ${b.name}`;
  // (Who moved: the besiegers, or in the field whoever carried the day.)
  const actor = siege ? f.besieger : b.winner.name;
  const L = [];
  if (prev.winner.name === actor) {
    L.push(`Flushed with their success at ${prevAt}, ${actor} pressed on, and ${dy ? `in ${b.y}` : 'before the year was out'} ${met}.`);
    L.push(`${cap(prev.loser.name)} had not yet recovered from ${prev.name} when, ${dy ? `in ${b.y}` : 'that same year'}, ${met}.`);
  } else if (prev.loser.name === actor) {
    L.push(`${cap(actor)} had not forgotten ${prev.name}, and ${dy ? `in ${b.y}` : 'before the year was out'} they had their answer: ${met}.`);
    if (!siege) L.push(`The war turned in ${b.y}. ${cap(met)}.`);
  }
  if (dy >= 3) L.push(`For ${NUMW(dy)} years after ${prev.name} the two realms did little but raid each other's borders, until in ${b.y} ${met}.`);
  else if (dy === 0) L.push(`The year was not done with yet: ${met}.`);
  else L.push(`The winter after ${prev.name} was spent in mending, mustering and counting the dead. With the spring of ${b.y}, ${met}.`);
  return rng.pick(L);
}

// What the long past brought to a town: its realm proclaimed in it; the
// battles fought at it, and the peace that gave it away; the winters and
// fevers that fell on its whole land. (Only after it was founded.)
const LAND_KINDS = { winter: 'winter', fever: 'plague', comet: 'omen', quake: 'bad', blight: 'famine', locust: 'famine', flood: 'flood', dark: 'famine', sweat: 'plague', wolves: 'winter', gold: 'good', tide: 'bad' };
function pastHere(lore, T, h) {
  const out = [];
  const after = (y) => y > h.founded + 1;
  const R = T.realm;
  if (R && R.capital === T.s && after(R.founded)) out.push({ y: R.founded, kind: 'proclaimed', text: `${cap(R.name)} was proclaimed in ${T.name}, and ${R.kings[0] ? R.kings[0].full : 'its first ruler'} took the throne in the hall.` });
  for (const w of lore.wars) {
    if (w.live) continue;
    for (const b of w.battles) {
      if (b.at !== T.s || !after(b.y)) continue;
      const siege = /^the Siege of /.test(b.name);
      out.push({ y: b.y, kind: siege ? 'siege' : 'battle', war: w, b, text: siege ? `${cap(b.name)} was laid in ${w.name}, and ${b.winner === (lore.realmOf(T.s) || R) ? `${T.name} held out against ${b.loser.name}` : `the town was taken by ${b.winner.name}`}.` : `${cap(b.name)} was fought outside ${T.name}, in ${w.name}, and the day went to ${b.winner.name}.` });
    }
    if (w.ceded === T.s && after(w.end)) out.push({ y: w.end, kind: 'ceded', war: w, text: `By ${w.peace}, which ended ${w.name}, ${T.name} passed from ${w.loser.name} to ${w.victor.name}.` });
  }
  for (const e of lore.events) {
    if (!LAND_KINDS[e.kind] || e.land !== T.island || !after(e.y)) continue;
    out.push({ y: e.y, kind: LAND_KINDS[e.kind], text: `${cap(e.text.replace(/^the /, 'the '))}.`, land: true });
  }
  return out;
}

// What kind of thing happened (for what's said of it): what the history
// calls it, and for the rest, whether it went well or ill.
const GOOD = /fair|healed|so great|rich|silver was struck|pearl|whale beached|spice|foretold|so keen|guild|chartered|relic|school|ploughs|clock|laden with|wedding|statue/i;
const BAD = /blight|burn|raid|fever|collapse|avalanche|buried|drought|froze|feud|fog|flood|sank|swallowed|angry|failed|plague|sickness|did not come|never came|black for|caught fire|split|exiled|bandits|sacked/i;
function kindOf(q) {
  if (q.kind === 'realm') return /swore itself/.test(q.text) ? 'oath' : /marched to war/.test(q.text) ? 'war' : 'good';
  if (q.kind === 'lore' || q.kind === 'event') return GOOD.test(q.text) && !BAD.test(q.text) ? 'good' : BAD.test(q.text) ? 'bad' : 'lore';
  return q.kind;
}

// ============================================================ a realm's history
// "Jorn and Oswin", "Jorn, Oswin and Dell".
function listOf(xs) {
  if (xs.length <= 1) return xs[0] || '';
  return `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
}
const VALUE_WORDS = { martial: 'courage in war', mercantile: 'trade and coin', pious: 'faith', scholarly: 'learning', agrarian: 'the land and its harvest', seafaring: 'the sea', artisan: 'good work, well made' };
const VALUE_TITLES = { martial: 'Of War', mercantile: 'Of Trade', pious: 'Of Faith', scholarly: 'Of Learning', agrarian: 'Of the Land', seafaring: 'Of the Sea', artisan: 'Of the Crafts' };
// What a ruler's name says of them (which of the epithets' paragraphs).
function epithetKind(e) {
  if (/Builder/.test(e)) return 'builder';
  if (/Bold|Bloodaxe|Unbowed|Stonefist|Ironhand|Sharktooth|Jaguar/.test(e)) return 'bold';
  if (/Wise|Just|Star-Reader|Patient|Owl-Sight|Lantern/.test(e)) return 'wise';
  if (/Pious|Unburnt|Kiln-Keeper|Rain-Bringer|Root-Keeper/.test(e)) return 'pious';
  if (/Young/.test(e)) return 'young';
  if (/Unready/.test(e)) return 'unready';
  if (/Peacemaker|Quiet/.test(e)) return 'peace';
  if (/Elder|Grey|Longreign/.test(e)) return 'old';
  return 'other';
}

// What's true of a realm in a year.
function realmFacts(lore, R, year) {
  const king = lore.reigning(R, Math.min(year, lore.now - 1));
  const ruler = year >= lore.now && R.ruler ? R.ruler : king ? king.full : null;
  const f = R.faith;
  const others = R.towns.filter((s) => s !== R.capital).map((s) => s.name);
  return {
    subject: R.name,
    realm: { name: R.name, again: ['the realm'] },
    short: R.short,
    people: R.people,
    land: R.land,
    capital: R.capName,
    founded: String(R.founded),
    came: String(R.came),
    camehow: R.cameHow,
    firstking: R.kings[0] ? R.kings[0].full : null,
    ruler,
    god: f ? f.god : null,
    faith: f ? f.faith : null,
    feast: f ? f.feast : null,
    holyday: f ? f.holyName : null,
    clergy: f ? f.clergy : null,
    clergies: f ? plural(f.clergy) : null,
    virtue: f ? f.virtue : null,
    rite: f ? f.rite : null,
    values: listOf(R.values.map((v) => VALUE_WORDS[v] || v)),
    count: String(R.towns.length),
    towns: others.length >= 2 ? listOf(others.slice(0, 3)) : null,
    year: String(year),
  };
}

GENRES.realm = {
  weight: 1,
  copies: 2,
  subjects: (lore) => lore.realms.map((R) => ({ id: `r${R.id}`, realm: R.id, land: R.island, R })),
  title: (rng, subj) => rng.pick([`A History of ${subj.R.name}`, `The ${subj.R.people} and Their Realm`, `The Chronicle of ${subj.R.short}`, `${subj.R.short}: Its Rulers and Its Wars`, `The Book of the ${subj.R.people}`]),
  style: (subj) => subj.R.style,
  topic: (subj) => subj.R.name,
  where: (subj) => ({ name: subj.R.capName, faith: subj.R.faith }),
  fresh: (subj, lore, rng) => rng.chance(0.4),
  earliest: (subj) => subj.R.founded + 20,
  write(W, lore, subj, meta, rng) {
    const R = subj.R;
    const out = [];
    const facts = realmFacts(lore, R, meta.year);
    const wars = lore.wars.filter((w) => (w.a === R || w.b === R) && w.start <= meta.year);
    // Preface.
    const cite = rng.pick(citable(lore, meta, (e) => (e.subj.realm === R.id && ['annals', 'realm', 'faith'].includes(e.genre)) || (e.subj.war && (e.subj.war.a === R || e.subj.war.b === R))));
    chapter(out, 0, 'To the Reader');
    out.push(W.para('preface', { ...facts, ...citeFacts(cite) }, { min: 3, max: 4 }));
    out.push(`> ${meta.author.sign}, in the year ${meta.year}`);
    let n = 1;
    chapter(out, n++, `The Coming of the ${R.people}`);
    out.push(W.para('came', facts, { min: 3, max: 4 }));
    chapter(out, n++, `The Founding of ${R.short}`);
    out.push(W.para('proclaimed', facts, { min: 3, max: 4 }));
    // The rulers: the first, the last, those of the wars, and a few others.
    const kings = R.kings.filter((k) => k.from <= meta.year);
    const now = kings[kings.length - 1];
    const keep = new Set([kings[0], now, ...kings.filter((k) => wars.some((w) => w.start <= k.to && w.start >= k.from))]);
    for (const k of rng.shuffle(kings.slice())) if (keep.size < 5) keep.add(k);
    chapter(out, n++, `The Rulers of ${R.short}`);
    // The line, told as one reign handing on to the next: each ruler's
    // passing opens the next one's paragraph.
    let skipped = [];
    let prev = null;
    const passing = (k) => (k.how === 'died in battle' && k.war ? `fell in battle in ${k.to}, in ${k.war.name}` : `${k.how.replace(/, some say$/, '')} in ${k.to}${/some say/.test(k.how) ? ', some say' : ''}`);
    for (const k of kings) {
      if (!keep.has(k)) {
        skipped.push(k);
        continue;
      }
      const reigns = k === now && (meta.year < lore.now || !R.ruler);
      const w = wars.find((q) => q.start >= k.from && q.start <= k.to);
      const enemy = w ? (w.a === R ? w.b : w.a) : null;
      const kf = { ...facts, epithet: k.epithet, war: w ? w.name : null, enemy: enemy ? enemy.name : null, warstart: w ? String(w.start) : null, warend: w && w.end !== null ? String(w.end) : null };
      const years = k.to - k.from + 1;
      const still = reigns ? ', who reigns still' : '';
      let open;
      if (!prev) open = freshPick(W, rng, [`The first to reign was ${k.full}, chosen by the great families at ${R.capName} in ${k.from}`, `${k.full} was the first ruler of ${R.name}, and reigned from ${k.from}${reigns ? '' : ` until ${k.to}`}`, `The line begins with ${k.full}, who took the throne in ${k.from}`]);
      else if (!skipped.length) open = freshPick(W, rng, [`${prev.name} ${passing(prev)}, and the throne passed to ${k.full}${still}`, `When ${prev.name} ${passing(prev).replace(/ in \d+.*$/, '')}, in ${prev.to}, the crown went to ${k.full}${still}`, `On the death of ${prev.name} in ${prev.to}, ${k.full} came to the throne${still}`]);
      else {
        const names = listOf(skipped.map((q) => q.name));
        open = `${prev.name} ${passing(prev)}. ${freshPick(W, rng, [`Of the reigns that followed, ${skipped.length > 1 ? `those of ${names}` : `that of ${names}`}, the chronicles say little; it was ${k.full}, crowned in ${k.from}, who next left a mark on the realm${still}`, `${names} ${skipped.length > 1 ? 'reigned in their turn' : 'reigned after'}, and left little for the chroniclers; then, in ${k.from}, came ${k.full}${still}`, `There followed ${skipped.length > 1 ? `${NUM[skipped.length] || skipped.length} quiet reigns, those of ${names}` : `the quiet reign of ${names}`}, before ${k.full} took the throne in ${k.from}${still}`, `After ${names} the record grows thin, until ${k.full} was crowned in ${k.from}${still}`, `Little is written of the years of ${names}; the next reign the chroniclers dwell on is that of ${k.full}, from ${k.from}${still}`])}`;
      }
      if (!reigns && prev !== null && years > 1 && rng.chance(0.4)) open += `, and held it ${NUMW(years)} years`;
      skipped = [];
      const pools = { epithet: `reign.epithet.${epithetKind(k.epithet)}` };
      out.push(W.para('reign', kf, { min: 2, max: 4, fixed: { reign: sentence(open) }, pools: { ...pools, death: 'none' } }));
      prev = reigns ? null : k;
    }
    // (The last of the line, gone, and those after them told of in brief.)
    if (prev) {
      const names = skipped.map((q) => q.name);
      out.push(sentence(`${prev.name} ${passing(prev)}${names.length ? `; after them came ${listOf(names)}` : ''}`));
    }
    // What they hold dear.
    chapter(out, n++, `What the ${R.people} Hold Dear`);
    R.values.forEach((v, i) => {
      const pools = { show: `value.show.${v}` };
      if (i > 0) pools.open = 'none';
      if (i < R.values.length - 1) pools.close = 'none';
      if (VALUE_TITLES[v]) out.push(`## ${VALUE_TITLES[v]}`);
      out.push(W.para('value', facts, { min: 2, max: 3, pools }));
    });
    chapter(out, n++, `The Faith of ${R.short}`);
    out.push(W.para('rfaith', facts, { min: 3, max: 4 }));
    chapter(out, n++, 'The Towns of the Realm');
    out.push(W.para('towns', facts, { min: 2, max: 3 }));
    // (A word on each of the greater towns.)
    const some = R.towns.filter((q) => q !== R.capital).sort((p, q) => (q.type === 'city') - (p.type === 'city') || (q.type === 'town') - (p.type === 'town')).slice(0, 4);
    const each = some.map((q) => {
      const T = lore.town(q);
      const way = lore.wayTo(R.capital, q);
      return W.say('towns.one', { ...facts, one: q.name, onekind: T.kind, oneground: T.ground, onewater: T.water, onefamous: T.hist ? T.hist.famous : null, oneway: `${way.days} ${way.dir}`, onedish: T.dishes[0] ? T.dishes[0].toLowerCase() : null }, { want: ['one'] });
    }).filter(Boolean);
    if (each.length) out.push(each.join(' '));
    if (wars.length) {
      chapter(out, n++, `${R.short} at War`);
      for (const w of wars.slice(-3)) {
        const enemy = w.a === R ? w.b : w.a;
        const big = w.battles.slice().sort((p, q) => q.fallen - p.fallen)[0];
        const going = w.end === null || w.end > meta.year;
        const wc = citable(lore, meta, (e) => e.subj.war === w)[0] || null;
        out.push(W.para('rwar', {
          ...facts, war: w.name, enemy: enemy.name, why: w.why, warstart: String(w.start), warend: going ? null : String(w.end),
          battles: w.battles.length > 1 ? listOf(w.battles.map((b) => b.name)) : null, battle: big ? big.name : null, battleyear: big ? String(big.y) : null, battlewinner: big ? big.winner.name : null,
          endtext: going ? `As I write, ${w.name} goes on` : w.endText, ...citeFacts(wc),
        }, { min: 2, max: 4 }));
      }
    }
    chapter(out, n++, `${R.short} in the Year ${meta.year}`);
    out.push(W.para('rnow', facts, { min: 2, max: 4 }));
    out.push('~');
    return out;
  },
};

// ============================================================ an account of a war
GENRES.war = {
  weight: 1,
  copies: 2,
  subjects: (lore) => lore.wars.map((w) => ({ id: `w${strHash(`${w.name}:${w.start}:${w.a.id}:${w.b.id}`)}`, war: w, realm: w.a.id, land: w.a.island })),
  title: (rng, subj) => {
    const w = subj.war;
    const big = w.battles[0];
    return rng.pick([`An Account of ${w.name}`, `${cap(w.name)}: Its Causes and Its Battles`, `${cap(w.name)}, ${w.start}${w.end && w.end !== w.start ? ` to ${w.end}` : ''}`, ...(big && w.peace ? [`From ${big.name} to ${w.peace}`] : [])]);
  },
  style: (subj, lore) => (subj.war.victor || subj.war.a).style,
  topic: (subj) => subj.war.name,
  where: (subj) => ({ name: (subj.war.victor || subj.war.a).capName, faith: (subj.war.victor || subj.war.a).faith }),
  fresh: (subj) => subj.war.live,
  earliest: (subj, lore) => (subj.war.end !== null ? subj.war.end + 1 : lore.now),
  write(W, lore, subj, meta, rng) {
    const w = subj.war;
    const A = w.a;
    const B = w.b;
    const out = [];
    const ak = lore.reigning(A, w.start);
    const bk = lore.reigning(B, w.start);
    const facts = {
      subject: w.name, war: { name: w.name, again: ['the war'] }, aggressor: A.name, defender: B.name, acapital: A.capName, why: w.why,
      warstart: String(w.start), warend: w.end !== null ? String(w.end) : null, akings: ak ? ak.full : null, bkings: bk ? bk.full : null,
      victor: w.victor ? w.victor.name : null, loser: w.loser ? w.loser.name : null, endtext: w.endText, ceded: w.ceded ? w.ceded.name : null,
      clergy: A.faith ? A.faith.clergy : null, clergies: A.faith ? plural(A.faith.clergy) : null, feast: A.faith ? A.faith.feast : null, year: String(meta.year),
    };
    const cite = rng.pick(citable(lore, meta, (e) => (e.subj.realm === A.id || e.subj.realm === B.id) && ['realm', 'war', 'annals'].includes(e.genre)));
    chapter(out, 0, 'To the Reader');
    out.push(W.para('preface', { ...facts, ...citeFacts(cite) }, { min: 2, max: 3 }));
    out.push(`> ${meta.author.sign}, in the year ${meta.year}`);
    let n = 1;
    chapter(out, n++, 'The Causes of the War');
    out.push(W.para('cause', facts, { min: 3, max: 4 }));
    chapter(out, n++, 'The War Begins');
    out.push(W.para('opening', facts, { min: 2, max: 3 }));
    let prev = null;
    for (const b of w.battles.filter((q) => q.y <= meta.year)) {
      chapter(out, n++, `${cap(b.name)}, ${b.y}`);
      const siege = /^the Siege of /.test(b.name);
      const bf = {
        ...facts, battle: b.name, battleyear: String(b.y), place: b.at ? b.at.name : null, ground: b.at ? lore.town(b.at).ground : null,
        winner: b.winner.name, loser: b.loser.name, fallen: `${b.fallen}`, besieger: b.at ? (b.at.civ && b.at.civ.id === A.id ? B.name : A.name) : null,
        feast: (b.winner.faith || {}).feast || facts.feast,
      };
      // (A siege the town's own side won was held; one it lost, the town
      // fell, and if it's theirs now it was given back at the peace.)
      const own = b.at && b.at.civ ? lore.byCiv.get(b.at.civ.id) : null;
      const fell = siege && own && b.winner !== own;
      const returned = fell && w.end !== null && w.end <= meta.year && !(w.ceded === b.at) ? w.peace : null;
      const fixed = {};
      const lead = prev && warLead(prev, b, siege, bf, rng);
      if (lead) fixed.when = lead;
      out.push(W.para(siege ? 'siege' : 'battle', { ...bf, peace: returned }, { min: 3, max: 5, fixed, pools: siege ? { outcome: fell ? 'siege.fell' : 'siege.held' } : {} }));
      prev = b;
    }
    if (w.end !== null && w.end <= meta.year) {
      chapter(out, n++, cap(w.peace || 'The Peace'));
      // (Its terms always told: what the war came to.)
      const pp = W.para('peace', facts, { min: 2, max: 3 });
      out.push(w.endText && !pp.includes(w.endText) ? `${pp} ${cap(w.endText)}.` : pp);
      chapter(out, n++, 'After the War');
      out.push(W.para('aftermath', facts, { min: 2, max: 3 }));
    } else {
      chapter(out, n++, 'The War Goes On');
      out.push(W.para('ongoing', facts, { min: 2, max: 3 }));
    }
    out.push('~');
    return out;
  },
};

// ============================================================ a traveller's road
GENRES.road = {
  weight: 1.1,
  copies: 1,
  subjects(lore) {
    const out = [];
    const lands = new Map();
    for (const s of lore.ow.settlements) if (!s.deserted && s.condition !== 'abandoned') (lands.get(s.island || 'thessa') || lands.set(s.island || 'thessa', []).get(s.island || 'thessa')).push(s);
    for (const [land, towns] of lands) {
      if (towns.length < 3) continue;
      const starts = [...new Set([...lore.realms.filter((R) => R.island === land).map((R) => R.capital), ...towns.filter((s) => s.type !== 'village')])].slice(0, 4);
      for (const s of starts) {
        const route = lore.route(s, 5, new RNG(hash4(lore.seed, s.id, 0x50ad)));
        if (route.length >= 3) out.push({ id: `j${s.id}`, town: s.id, realm: s.civ ? s.civ.id : null, land, route });
      }
    }
    return out;
  },
  title: (rng, subj, lore) => {
    const a = subj.route[0].name;
    const b = subj.route[subj.route.length - 1].name;
    return rng.pick([`From ${a} to ${b}`, `A Traveller's Road through ${LANDS_NAME(lore, subj.land)}`, `On Foot from ${a}`, `The Road to ${b}`, `Letters from the ${LANDS_NAME(lore, subj.land)} Road`]);
  },
  style: (subj, lore) => lore.town(subj.route[0]).style,
  topic: (subj, lore) => `the roads of ${LANDS_NAME(lore, subj.land)}`,
  where: (subj, lore) => ({ name: subj.route[0].name, faith: lore.town(subj.route[0]).faith }),
  write(W, lore, subj, meta, rng) {
    const out = [];
    const route = subj.route.map((s) => lore.town(s));
    const first = route[0];
    const last = route[route.length - 1];
    const way0 = lore.wayTo(route[0].s, route[1].s);
    const base = { ...townFacts(lore, first, meta.year), subject: `the road from ${first.name} to ${last.name}`, last: last.name, gate: way0.dir, count: String(route.length) };
    const cite = rng.pick(citable(lore, meta, (e) => e.subj.land === subj.land && ['annals', 'deeps', 'beasts', 'road'].includes(e.genre)));
    chapter(out, 0, 'To the Reader');
    out.push(W.para('preface', { ...base, ...citeFacts(cite) }, { min: 2, max: 3 }));
    out.push(`> ${meta.author.sign}, in the year ${meta.year}`);
    let n = 1;
    chapter(out, n++, `Setting Out from ${first.name}`);
    out.push(W.para('setout', base, { min: 2, max: 4 }));
    for (let i = 1; i < route.length; i++) {
      const T = route[i];
      const prev = route[i - 1];
      const way = lore.wayTo(prev.s, T.s);
      const f = { ...townFacts(lore, T, meta.year), from: prev.name, way: way.dir, days: way.days };
      const d = T.dungeons[0] || null;
      const tb = T.faith && T.faith.taboos.length ? lore.taboo(rng.pick(T.faith.taboos)) : null;
      chapter(out, n++, i === route.length - 1 ? `${T.name}, and the End of the Road` : `To ${T.name}`);
      out.push(W.para('road', f, { min: 2, max: 4 }));
      const sf = { ...f, dungeon: d ? d.name : null, where: d ? lore.whereOf(d) : null, taboo: tb };
      out.push(W.para('stay', sf, { min: 3, max: 5, pools: T.realm ? {} : { first: 'stay.free' } }));
    }
    out.push(W.para('homeward', { ...townFacts(lore, last, meta.year), count: String(route.length) }, { min: 2, max: 3 }));
    out.push('~');
    return out;
  },
};
const LANDS_NAME = (lore, land) => LANDS[land] || 'the Island';

// ============================================================ a people's table
const titleCase = (t) => t.replace(/\b([a-z])/g, (m, c) => c.toUpperCase()).replace(/\b(Of|And|The|In|With|A)\b(?!^)/g, (m, w, i) => (i ? w.toLowerCase() : w));
GENRES.table = {
  weight: 0.9,
  copies: 2,
  subjects(lore) {
    const by = new Map();
    for (const s of lore.ow.settlements) {
      if (s.deserted || s.condition === 'abandoned') continue;
      const st = (s.civ ? s.civ.style : s.style) || 'vale';
      (by.get(st) || by.set(st, []).get(st)).push(s);
    }
    return [...by].map(([style, towns]) => {
      const rep = towns.find((s) => s.civ && s.civ.capital === s.id) || towns[0];
      return { id: `c${style}`, style, towns, rep, land: rep.island || 'thessa', realm: rep.civ ? rep.civ.id : null, people: peopleOf(style) };
    });
  },
  title: (rng, subj, lore) => {
    const T = lore.town(subj.rep);
    return rng.pick([`The Table of the ${subj.people}`, `On the Cooking of the ${subj.people}`, `${titleCase(T.dishes[0] || 'Bread')} and Other Dishes`, `What the ${subj.people} Eat`, `A ${subj.people} Kitchen`]);
  },
  style: (subj) => subj.style,
  topic: (subj) => `the table of the ${subj.people}`,
  where: (subj, lore) => ({ name: subj.rep.name, faith: lore.town(subj.rep).faith }),
  write(W, lore, subj, meta, rng) {
    const out = [];
    const T = lore.town(subj.rep);
    const c = T.cuisine;
    const f = T.faith;
    const food = f ? f.taboos.filter((k) => ['no_meat', 'no_fish', 'no_drink', 'no_mushroom'].includes(k)) : [];
    // A neighbouring people, and what they eat.
    const other = lore.ow.settlements
      .filter((q) => (q.island || 'thessa') === subj.land && ((q.civ ? q.civ.style : q.style) || 'vale') !== subj.style && !q.deserted)
      .sort((p, q) => Math.hypot(p.cx - subj.rep.cx, p.cz - subj.rep.cz) - Math.hypot(q.cx - subj.rep.cx, q.cz - subj.rep.cz))[0];
    const OT = other ? lore.town(other) : null;
    const base = {
      subject: `the table of the ${subj.people}`, people: subj.people, land: T.land, ground: T.ground, cuisine: c.word, drink: c.drink, drinkwhat: DRINKS[c.drink] || null,
      faith: f ? f.faith : null, god: f ? f.god : null, clergies: f ? plural(f.clergy) : null, feast: f ? f.feast : null, holyday: f ? f.holyName : null,
      dish: T.dishes[0] ? T.dishes[0].toLowerCase() : null,
      otherpeople: OT ? peopleOf(OT.style) : null, otherdish: OT && OT.dishes[0] ? OT.dishes[0].toLowerCase() : null, otherdrink: OT ? OT.cuisine.drink : null,
      year: String(meta.year),
    };
    const cite = rng.pick(citable(lore, meta, (e) => ['table', 'road'].includes(e.genre) && e.subj.land === subj.land));
    chapter(out, 0, 'To the Reader');
    out.push(W.para('preface', { ...base, ...citeFacts(cite) }, { min: 2, max: 3 }));
    out.push(`> ${meta.author.sign}, in the year ${meta.year}`);
    let n = 1;
    chapter(out, n++, `Of the ${subj.people} and Their Table`);
    out.push(W.para('tableopen', base, { min: 2, max: 4 }));
    c.dishes.forEach((k, i) => {
      const D = DISHES[k];
      if (!D) return;
      const name = T.dishes[i] || k;
      chapter(out, n++, `Of ${titleCase(name)}`);
      const many = /s$/.test(name) && !/ss$/.test(name);
      // (What the faithful do about a dish their faith forbids.)
      const not = food.includes('no_meat') && MEATY.has(k) ? ['dish.meatless', 'no_meat'] : food.includes('no_fish') && FISHY.has(k) ? ['dish.fishless', 'no_fish'] : food.includes('no_mushroom') && /mushroom|glowcap/.test(k) ? ['dish.nomush', 'no_mushroom'] : null;
      out.push(W.para('dish', { ...base, dish: name.toLowerCase(), ...D, be: many ? 'are' : 'is', it: many ? 'them' : 'it', they: many ? 'they' : 'it', taboo: not ? lore.taboo(not[1]) : null }, { min: 3, max: 4, pools: not ? { remark: not[0] } : {} }));
      // (Round 127) What it needs and how it's made, as a cookery book sets
      // it out: the list, the method numbered, the cook's own word.
      const Rx = RECIPES[k];
      if (Rx) {
        out.push(sentence(rng.pick([`Enough for ${Rx.serves}.`, `This makes enough for ${Rx.serves}.`, `For ${Rx.serves}.`])));
        // (Round 128) What the game's own recipe takes, and where it's made:
        // see world/recipes.js DISH_RECIPES.
        const G = DISH_RECIPES[k];
        out.push('## You Will Need');
        for (const [it, q] of Object.entries(G ? G.in : {})) out.push(`- ${cap(measure(it, q))}`);
        if (G) out.push(sentence(`${G.bake ? 'Bake it at a furnace, or at a baker\'s oven' : 'Cook it in the pot of a furnace'}; this makes ${NUMW(G.n)}${G.bake ? ` (a baker's oven, ${NUMW(G.n + 1)})` : ''}`));
        out.push('## The Method');
        Rx.steps.forEach((x, j) => out.push(`${j + 1}. ${x}`));
        if (Rx.tip && rng.chance(0.75)) {
          out.push(`## ${rng.pick(['A Word from the Kitchen', 'A Note', 'From the Cook', 'Mind This'])}`);
          out.push(Rx.tip);
        }
      }
    });
    chapter(out, n++, `Of ${titleCase(c.drink)}`);
    const dry = food.includes('no_drink') && /ale|mead|beer|wine|spirit|whisky|toddy/.test(c.drink);
    out.push(W.para('drink', base, { min: 2, max: 3, pools: dry ? { where: 'drink.dry', remark: 'none' } : {} }));
    if (food.length) {
      chapter(out, n++, 'What the Faithful Will Not Eat');
      for (const k of food) out.push(W.para('forbid', { ...base, taboo: lore.taboo(k) }, { min: 2, max: 3 }));
    }
    chapter(out, n++, 'Of Feast Days');
    out.push(W.para('feastday', base, { min: 2, max: 3 }));
    if (OT) {
      chapter(out, n++, 'Of Other Tables');
      out.push(W.para('abroad', base, { min: 2, max: 3 }));
    }
    out.push('~');
    return out;
  },
};

// ============================================================ the old places
const pluralName = (n) => plural(String(n).toLowerCase());
function oldPlaceFacts(lore, d, meta) {
  const now = meta.year >= lore.now;
  const cleared = now && d.cleared;
  const by = d.clearedBy === 'you' ? lore.game.playerName || 'a stranger' : d.clearedBy;
  const n = Math.max(1, d.depth | 0);
  return {
    dungeon: d.name, story: d.origin.text, where: lore.whereOf(d), near: d.townName || null,
    dwellers: listOf(lore.dwellers(d).slice(0, 3).map(pluralName)) || null,
    depth: `${NUM[n] || n} ${n === 1 ? 'level' : 'levels'}`,
    delves: now && d.delves > 0 ? String(d.delves) : null, clearedby: cleared ? by || 'a band of delvers' : null,
  };
}
// (Round 128) How much of a thing a cook's list asks for, in the kitchen's
// own words: "two sheaves of wheat", "a honeycomb".
const MEASURES = {
  wheat: ['a sheaf of wheat', 'sheaves of wheat'], flour: ['a sack of flour', 'sacks of flour'], herb: ['a bunch of herbs', 'bunches of herbs'],
  berries: ['a handful of berries', 'handfuls of berries'], glowberries: ['a handful of glowberries', 'handfuls of glowberries'], olives: ['a handful of olives', 'handfuls of olives'],
  seeds: ['a handful of wheat seeds', 'handfuls of wheat seeds'], raw_meat: ['a cut of raw meat', 'cuts of raw meat'], fish: ['a fish', 'fish'],
  salt: ['a measure of salt', 'measures of salt'], kelp: ['a frond of kelp', 'fronds of kelp'], crab_meat: ['a portion of crab meat', 'portions of crab meat'],
  bread: ['a loaf of bread', 'loaves of bread'], fish_oil: ['a jar of fish oil', 'jars of fish oil'], flower_white: ['a daisy', 'daisies'],
  honeycomb: ['a honeycomb', 'honeycombs'], ember_pod: ['an ember pod', 'ember pods'], cactus_fruit: ['a cactus fruit', 'cactus fruits'],
};
function measure(k, n) {
  const m = MEASURES[k];
  const name = (ITEMS[k] ? ITEMS[k].name : k).toLowerCase();
  if (m) return n === 1 ? m[0] : `${NUMW(n)} ${m[1]}`;
  return n === 1 ? `${/^[aeiou]/.test(name) ? 'an' : 'a'} ${name}` : `${NUMW(n)} ${plural(name)}`;
}

// (Round 128) An old place's story in other words, where the book has told
// one of the same kind already (two mines that fell in are not told in the
// same sentence twice): the first way of it not yet used.
const RETELL = [
  [/^In (\d+), (.+?) mine (.+?) fell in on its deepest gallery, and (.+?) miners were lost\./, [
    (m) => `The roof of ${m[2]} mine ${m[3]} came down in ${m[1]}, and ${m[4]} miners were buried with it.`,
    (m) => `${m[1]} was the year the deepest gallery of ${m[2]} mine ${m[3]} gave way, and took ${m[4]} of the miners with it.`,
    (m) => `Of the miners in ${m[2]} mine ${m[3]} on the day it failed, in ${m[1]}, ${m[4]} never came up.`,
  ]],
  [/^In (\d+), (.+?) stopped going into the old wood (.+?): there's a hollow under the roots there, they say, that belongs to (.+?), and what goes in is kept\./, [
    (m) => `Since ${m[1]}, ${m[2]} have kept out of the old wood ${m[3]}, for under its roots, they say, is a hollow that is ${m[4]}'s, and ${m[4]} keeps whatever goes in.`,
    (m) => `${cap(m[2])} gave up the old wood ${m[3]} in ${m[1]}; beneath its roots is a hollow belonging to ${m[4]}, and nothing that goes into it comes back.`,
  ]],
  [/^In (\d+), (.+?) sealed the great forge under the mountain (.+?) with their smiths still inside, so no lesser hand should ever work its fires\./, [
    (m) => `${cap(m[2])} shut the great forge ${m[3]} in ${m[1]}, and left their smiths inside it, sooner than let a lesser hand work its fires.`,
    (m) => `The forge under the mountain ${m[3]} has been sealed since ${m[1]}, when ${m[2]} walled it up with the smiths still at their anvils.`,
  ]],
  [/^In (\d+), (.+?) went into the sea caves (.+?) after the great pearl beds, and the tide came in behind them\./, [
    (m) => `${cap(m[2])} went down into the sea caves ${m[3]} in ${m[1]}, after the great pearl beds; the tide came in behind them, and they were not seen again.`,
    (m) => `The sea caves ${m[3]} took ${m[2]} in ${m[1]}: they went in after the pearl beds, and the tide closed the way behind them.`,
  ]],
  [/^In (\d+), (.+?) was laid in a barrow (.+?) with their hearth-guard and their grave goods, and the stone door was sealed\./, [
    (m) => `${cap(m[2])} was buried ${m[3]} in ${m[1]}, in a barrow with the hearth-guard and the grave goods, and the stone door was shut on them all.`,
    (m) => `The barrow ${m[3]} was closed in ${m[1]} over ${m[2]}, laid there with the hearth-guard about them and the grave goods at their feet.`,
  ]],
];
export function retell(W, text) {
  const t = String(text);
  const first = (t.match(/^[^.!?]+[.!?]+/) || [t])[0];
  let out = t;
  if (W.repeats(first)) {
    for (const [re, ways] of RETELL) {
      const m = re.exec(first);
      if (!m) continue;
      // (The fewest words in common with what's been said: where it is,
      // "a half day south of", may be the same as another's.)
      const fresh = ways.map((f) => f(m)).reduce((a, b) => (W.repeats(b) < W.repeats(a) ? b : a));
      if (W.repeats(fresh) < W.repeats(first)) out = fresh + t.slice(first.length);
      break;
    }
  }
  // (What follows the first sentence is the telling's colour, "the hammers
  // are still heard": left out where it's been said of another place.)
  const parts = (out.match(/[^.!?]+[.!?]+/g) || [out]).map((p) => p.trim());
  const kept = parts.filter((p, i) => i === 0 || (W.repeats(p) < 2 && !W.written.has(p)));
  for (const p of kept) W.keep(p);
  return kept.join(' ');
}

// (Round 128) One of a few ways of saying a thing: one in words the book
// hasn't used yet, if there is one.
function freshPick(W, rng, ways) {
  const all = rng.shuffle(ways.slice());
  const s = all.find((q) => !W.repeats(q)) || all.reduce((a, b) => (W.repeats(b) < W.repeats(a) ? b : a));
  W.keep(s);
  return s;
}

// A story, less the sentences of it already told in the book (old places of
// a kind often end the same way).
function untold(text, told) {
  const parts = String(text).match(/[^.!?]+[.!?]+/g) || [String(text)];
  const keep = parts.filter((p, i) => i === 0 || !told.has(p.trim()));
  for (const p of parts) told.add(p.trim());
  return keep.join('').trim();
}
const fateOf = (f) => (f.clearedby ? 'oldplace.fate.cleared' : f.delves ? 'oldplace.fate.delved' : 'oldplace.fate.none');

GENRES.deeps = {
  weight: 1.1,
  copies: 2,
  subjects(lore) {
    const out = [];
    for (const s of lore.ow.settlements) {
      const ds = lore.dungeons((d) => d.town === s.id && d.origin && d.origin.text);
      if (ds.length < 2) continue;
      // (And the old places of the towns round about, further off.)
      const far = lore.neighbours(s, 3).flatMap((n) => lore.dungeons((d) => d.town === n.T.id && d.origin && d.origin.text)).slice(0, 2);
      out.push({ id: `d${s.id}`, town: s.id, realm: s.civ ? s.civ.id : null, land: s.island || 'thessa', ds, far, near: s });
    }
    const lands = new Map();
    for (const d of lore.dungeons((x) => x.origin && x.origin.text && x.town !== null && x.town !== undefined)) {
      const s = lore.ow.settlements[d.town];
      const k = (s && s.island) || 'thessa';
      (lands.get(k) || lands.set(k, []).get(k)).push(d);
    }
    for (const [land, ds] of lands) if (ds.length >= 3) out.push({ id: `D${land}`, land, ds: new RNG(hash4(lore.seed, strHash(land), 0xdee9)).shuffle(ds.slice()).slice(0, 5) });
    return out;
  },
  title: (rng, subj) => (subj.near ? rng.pick([`Of the Old Places about ${subj.near.name}`, `Below ${subj.near.name}: A Delver's Notes`, `The Old Places of ${subj.near.name}`]) : rng.pick([`The Old Places of ${LANDS[subj.land] || 'the Island'}`, `Under ${LANDS[subj.land] || 'the Island'}: A Delver's Notes`, `Barrows, Mines and Worse`])),
  style: (subj, lore) => (subj.near ? lore.town(subj.near).style : subj.ds[0].style || 'vale'),
  topic: (subj) => (subj.near ? `the old places about ${subj.near.name}` : `the old places of ${LANDS[subj.land] || 'the island'}`),
  where: (subj, lore) => {
    const s = subj.near || lore.ow.settlements[subj.ds[0].town];
    return s ? { name: s.name, faith: lore.town(s).faith } : null;
  },
  write(W, lore, subj, meta, rng) {
    const out = [];
    const town = subj.near ? subj.near.name : (lore.ow.settlements[subj.ds[0].town] || {}).name;
    const base = { subject: subj.near ? `the old places about ${town}` : `the old places of ${LANDS[subj.land] || 'the island'}`, town, land: LANDS[subj.land] || 'the island', people: peopleOf(subj.ds[0].style || 'vale'), year: String(meta.year) };
    const cite = rng.pick(citable(lore, meta, (e) => ['deeps', 'elders', 'annals', 'road'].includes(e.genre) && ((subj.near && e.subj.town === subj.near.id) || e.subj.land === subj.land)));
    chapter(out, 0, 'To the Reader');
    out.push(W.para('preface', { ...base, ...citeFacts(cite) }, { min: 2, max: 3 }));
    out.push(W.para('delveopen', base, { min: 2, max: 3 }));
    out.push(`> ${meta.author.sign}, in the year ${meta.year}`);
    let n = 1;
    const told = new Set();
    const list = [...subj.ds.map((d) => [d, false]), ...(subj.far || []).map((d) => [d, true])];
    for (const [d, far] of list) {
      // (The places further off: one chapter, each place a part of it.)
      if (far && d === list.find(([, f]) => f)[0]) {
        chapter(out, n++, 'Further Off');
        out.push(W.para('delvefar', { ...base, other: d.townName || 'the next town' }, { min: 1, max: 2 }));
      }
      if (far) out.push(`## ${cap(d.name)}`);
      else chapter(out, n++, cap(d.name));
      const f = { ...base, ...oldPlaceFacts(lore, d, meta) };
      f.story = untold(f.story, told);
      const what = W.has(`oldplace.what.${d.type}`) ? `oldplace.what.${d.type}` : 'oldplace.what';
      const pools = { what, fate: fateOf(f) };
      if ((d.depth | 0) <= 1) pools.deep = 'oldplace.deep.one';
      if (d.type === 'kavorent') pools.dwell = 'oldplace.dwell.kav';
      out.push(W.para('oldplace', f, { min: 3, max: 5, fixed: { story: sentence(retell(W, f.story)) }, pools }));
    }
    out.push('~');
    return out;
  },
};

// ============================================================ before anyone
GENRES.elders = {
  weight: 0.6,
  copies: 3,
  subjects: (lore) => [{ id: 'k0', land: 'thessa' }],
  title: (rng) => rng.pick(['On the Kavorent', 'The Spires and Their Makers', 'Before the First Kings', 'The Long Count', 'Of Cores and Spires', 'The Things Before']),
  style: (subj, lore) => (lore.realms[0] ? lore.realms[0].style : 'vale'),
  topic: () => 'the Kavorent',
  where: (subj, lore) => (lore.realms[0] ? { name: lore.realms[0].capName, faith: lore.realms[0].faith } : null),
  write(W, lore, subj, meta, rng) {
    const out = [];
    const R = lore.realms[0];
    const now = meta.year >= lore.now;
    const base = { subject: 'the Kavorent and their works', land: R ? R.land : 'Thessa', people: R ? R.people : 'Valeborn', year: String(meta.year) };
    const cite = rng.pick(citable(lore, meta, (e) => e.genre === 'deeps'));
    chapter(out, 0, 'To the Reader');
    out.push(W.para('preface', { ...base, ...citeFacts(cite) }, { min: 2, max: 3 }));
    out.push(`> ${meta.author.sign}, in the year ${meta.year}`);
    let n = 1;
    chapter(out, n++, 'Who the Kavorent Were');
    out.push(W.para('kavwho', base, { min: 3, max: 4 }));
    const spires = rng.shuffle(lore.spires().slice()).slice(0, 3);
    if (spires.length) {
      chapter(out, n++, 'The Spires');
      for (const d of spires) {
        const s = d.town !== null && d.town !== undefined ? lore.ow.settlements[d.town] : null;
        const T = s ? lore.town(s) : null;
        out.push(W.para('spire', { ...base, spire: d.name, where: lore.whereOf(d), near: s ? s.name : null, people: T ? (T.realm ? T.realm.people : peopleOf(T.style)) : base.people }, { min: 2, max: 3 }));
      }
    }
    const arts = lore.arts();
    const held = now ? arts.filter((a) => a.realms.length) : [];
    chapter(out, n++, 'The Cores and the Old Arts');
    out.push(W.para('arts', { ...base, arts: held.length ? listOf(held.map((a) => `the ${a.name}`)) : null, artrealms: held.length ? listOf([...new Set(held.flatMap((a) => a.realms.map((R2) => R2.name)))]) : null }, { min: 1, max: 3 }));
    for (const a of rng.shuffle(arts.slice()).slice(0, 4)) {
      const has = now && a.realms.length ? listOf(a.realms.map((R2) => R2.name)) : null;
      out.push(W.para('art', { ...base, art: `the ${a.name}`, artdesc: a.desc, artrealms: has }, { min: 1, max: 2, pools: has ? {} : { held: 'none' } }));
    }
    const elders = lore.ancients();
    if (elders.length) {
      chapter(out, n++, 'The Things Older Still');
      for (const d of elders) {
        const land = d.isle ? LANDS[d.isle] : null;
        out.push(W.para('elder', { ...base, story: d.origin.text, place: d.name, land: land || base.land, where: lore.whereOf(d), master: d.origin.who || null, dwellers: listOf(lore.dwellers(d).slice(0, 3).map(pluralName)) }, { min: 2, max: 4, fixed: { story: sentence(retell(W, d.origin.text)) }, pools: d.type === 'champion' ? { what: 'elder.what.hero' } : {} }));
      }
    }
    out.push('~');
    return out;
  },
};

// ============================================================ a bestiary
GENRES.beasts = {
  weight: 0.9,
  copies: 2,
  subjects: (lore) => [...new Set(lore.ow.settlements.map((q) => q.island || 'thessa'))].filter((land) => lore.beasts(land).length >= 3).map((land) => ({ id: `b${land}`, land })),
  title: (rng, subj) => rng.pick([`A Bestiary of ${LANDS[subj.land] || 'the Island'}`, `The Beasts of ${LANDS[subj.land] || 'the Island'}`, 'Of Beasts Tame and Wild', `What Walks in ${LANDS[subj.land] || 'the Island'}`]),
  style: (subj, lore) => (lore.realms.find((R) => R.island === subj.land) || { style: 'vale' }).style,
  topic: (subj) => `the beasts of ${LANDS[subj.land] || 'the island'}`,
  where: (subj, lore) => {
    const R = lore.realms.find((q) => q.island === subj.land);
    return R ? { name: R.capName, faith: R.faith } : null;
  },
  write(W, lore, subj, meta, rng) {
    const out = [];
    const land = LANDS[subj.land] || 'the island';
    const base = { subject: `the beasts of ${land}`, land, year: String(meta.year) };
    const all = lore.beasts(subj.land);
    const cite = rng.pick(citable(lore, meta, (e) => e.subj.land === subj.land && (e.genre === 'deeps' || e.genre === 'road')));
    chapter(out, 0, 'To the Reader');
    out.push(W.para('preface', { ...base, ...citeFacts(cite) }, { min: 1, max: 2 }));
    out.push(W.para('beastopen', base, { min: 2, max: 3 }));
    out.push(`> ${meta.author.sign}, in the year ${meta.year}`);
    let n = 1;
    const parts = [
      ['Of Tame Beasts', all.filter((b) => b.tame)],
      ['Of Wild Beasts', all.filter((b) => !b.tame && b.mode !== 'hostile')],
      ['Of Things That Hunt', all.filter((b) => b.mode === 'hostile' && !b.night)],
      ['Of Things That Come by Night', all.filter((b) => b.mode === 'hostile' && b.night)],
    ];
    for (const [title, list] of parts) {
      if (!list.length) continue;
      chapter(out, n++, title);
      for (const b of list) {
        const name = b.name.toLowerCase();
        out.push(`## ${b.name}`);
        const habit = b.night ? 'beast.habit.night' : b.packs ? 'beast.habit.pack' : b.floats ? 'beast.habit.float' : b.tame ? 'beast.habit.tame' : 'none';
        // (Its size and strength: a danger only if it fights.)
        const body = b.hp <= 4 ? 'beast.body.weak' : !b.dmg ? 'beast.body.big' : b.hp <= 12 ? 'beast.body.fair' : 'beast.body.hardy';
        const f = { ...base, beast: name, beasts: plural(name), drops: b.drops.length ? listOf([...new Set(b.drops.map(dropWord))]) : null };
        out.push(W.para('beast', f, { min: 2, max: 4, pools: { nature: `beast.nature.${b.mode}`, habit, body, advice: b.tame ? 'beast.advice.tame' : `beast.advice.${b.mode}`, use: b.tame ? 'beast.use.tame' : 'beast.use' } }));
      }
    }
    // The things only told of.
    const styles = [...new Set(lore.ow.settlements.filter((q) => (q.island || 'thessa') === subj.land).map((q) => (q.civ ? q.civ.style : q.style) || 'vale'))];
    if (styles.length) {
      chapter(out, n++, 'Of Beasts Told Of, and Not Seen');
      for (const st of rng.shuffle(styles.slice()).slice(0, 3)) {
        const H = lore.haunts(st);
        const near = lore.ow.settlements.find((q) => (q.island || 'thessa') === subj.land && ((q.civ ? q.civ.style : q.style) || 'vale') === st);
        out.push(W.para('haunt', { ...base, haunt: rng.pick(H.beasts), place: rng.pick(H.places), people: peopleOf(st), near: near ? near.name : null }, { min: 2, max: 3 }));
      }
    }
    out.push('~');
    return out;
  },
};

// ============================================================ the book of a faith
GENRES.faith = {
  weight: 0.9,
  copies: 2,
  subjects: (lore) => lore.realms.filter((R) => R.faith).map((R) => ({ id: `f${R.id}`, realm: R.id, land: R.island, R })),
  title: (rng, subj) => {
    const f = subj.R.faith;
    return rng.pick([`The Book of ${bare(f.god).replace(/^(\w)/, (c) => c.toUpperCase())}`.replace(/^The Book of /, 'The Book of the ').replace(/^The Book of the (Saint|Thunderer|Mother|Father) /, 'The Book of $1 '), `${cap(f.faith)}: Its Teachings`, `Sayings of the ${titleCase(plural(f.clergy))}`, `On ${f.faith}`]).replace(/the The /g, 'the ');
  },
  style: (subj) => subj.R.style,
  topic: (subj) => subj.R.faith.faith,
  where: (subj) => ({ name: subj.R.capName, faith: subj.R.faith }),
  write(W, lore, subj, meta, rng) {
    const R = subj.R;
    const f = R.faith;
    const out = [];
    const base = { ...realmFacts(lore, R, meta.year), subject: f.faith, symbol: f.symbol, sacredbeast: f.beast, godcall: bare(f.god) };
    const cite = rng.pick(citable(lore, meta, (e) => e.subj.realm === R.id && ['realm', 'faith', 'annals'].includes(e.genre)));
    chapter(out, 0, 'To the Reader');
    out.push(W.para('preface', { ...base, ...citeFacts(cite) }, { min: 2, max: 3 }));
    out.push(`> ${meta.author.sign}, in the year ${meta.year}`);
    let n = 1;
    chapter(out, n++, `Of ${f.god}`);
    out.push(W.para('god', base, { min: 3, max: 4 }));
    chapter(out, n++, `The Holy Day, and ${f.feast}`);
    out.push(W.para('holy', base, { min: 2, max: 3 }));
    chapter(out, n++, `Of ${cap(f.virtue)}`);
    out.push(W.para('virtue', base, { min: 2, max: 4 }));
    if (f.taboos.length) {
      chapter(out, n++, 'What the Faithful Do Not Do');
      for (const k of f.taboos) out.push(W.para('rule', { ...base, taboo: lore.taboo(k) }, { min: 1, max: 3 }));
    }
    chapter(out, n++, 'Of the Dead');
    out.push(W.para('dead', base, { min: 2, max: 3 }));
    chapter(out, n++, 'A Parable');
    out.push(W.para('parable', base, { min: 3, max: 4, asides: false }));
    chapter(out, n++, 'A Prayer');
    out.push(W.para('prayer', base, { min: 3, max: 4, asides: false }));
    out.push('~');
    return out;
  },
};

// ============================================================ the tale of a great story
// (Round 153) Something that happened in the world as it's been played: a
// rising, a war, a quarrel over a faith; written by someone who was there,
// or had it from someone who was (see sim/saga/legacy.js, publishing.js).
// Nothing in it but what came to be known. (None on the old shelves: they're
// all written since.)
const TALE_WORDS = {
  succession: ['the throne', 'Everyone will tell you now that they knew how it would go. I wrote down what people said at the time, and nobody knew.'],
  rising: ['the rising', 'I have put down what I saw from my window, and what I was told by those who were braver than I was.'],
  conspiracy: ['the plot', 'I have written only what came out. The rest is in a box under my bed, and my publisher has seen it.'],
  war: ['the war', 'Those who fought in it have asked me to say less about the banners, and more about the food.'],
  schism: ['the quarrel in the temple', 'I have friends who went one way and friends who went the other, and I have tried to be fair to both. Neither will thank me.'],
  outlaw: ['the outlaw', 'There are three songs about it, and they can\'t all be true. This is as near as I could get.'],
};
export const taleSubj = (lore, t) => ({ id: t.id, town: t.sid, realm: t.civ, land: (lore.ow.settlements[t.sid] || {}).island || 'thessa', tale: t });
GENRES.ages = {
  weight: 1.4,
  copies: 0,
  subjects: () => [],
  title: (rng, subj, lore) => {
    const t = subj.tale;
    const a = t.who[0] ? t.who[0].name : t.title;
    const town = (lore.ow.settlements[t.sid] || {}).name || 'the Town';
    return rng.pick([t.title, `${a}: A True Account`, `What Happened in ${town}`, `The Days of ${a}`]);
  },
  style: (subj, lore) => (lore.ow.settlements[subj.tale.sid] || {}).style || 'vale',
  topic: (subj) => subj.tale.title,
  where: (subj, lore) => {
    const s = lore.ow.settlements[subj.tale.sid];
    return s ? { name: s.name, faith: lore.town(s).faith } : null;
  },
  write(W, lore, subj, meta) {
    const t = subj.tale;
    const [what, note] = TALE_WORDS[t.arc] || ['it', 'I have set it down as I heard it.'];
    const out = [];
    chapter(out, 0, 'To the Reader');
    out.push(note);
    out.push(`> ${meta.author.sign}, in the year ${meta.year}`);
    let n = 1;
    if (t.root.length) {
      chapter(out, n++, 'What Came Before');
      out.push(t.root.join(' '));
    }
    if (t.who.length) {
      chapter(out, n++, 'Of Those in It');
      for (const c of t.who) out.push(`${c.name}: ${c.claim}. They say ${c.why}.`);
    }
    chapter(out, n++, cap(what));
    const days = [];
    // (Counted from when it began; and nothing told twice.)
    const told = new Set();
    const counted = (x) => x.replace(/\bday (\d+)\b/g, (_, d) => `the ${ordinal(Math.max(1, d - t.from + 1))} day`);
    for (const q0 of t.lines.slice(0, -1)) {
      if (told.has(q0.text)) continue;
      told.add(q0.text);
      const q = { ...q0, text: counted(q0.text) };
      const last = days[days.length - 1];
      if (last && last.day === q.day) last.text += ` ${q.text}`;
      else days.push({ ...q });
    }
    for (const q of days) out.push(`On the ${ordinal(q.day - t.from + 1)} day: ${q.text}`);
    chapter(out, n++, 'How It Ended');
    out.push(counted(t.lines[t.lines.length - 1].text));
    out.push('~');
    return out;
  },
};
function ordinal(n) {
  const w = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'];
  return w[n - 1] || `${n}${n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th'}`;
}

export { loreOf };

// ============================================================ novels
// (Round 127) The stories the people of the island have written: a series
// of a town (its writer's own), a first book, and now and then a sequel or
// a prequel (see novels.js). These are the ones written in the years
// before; the ones written since are the publishers' (sim/publishing.js).
GENRES.novel = {
  weight: 1.2,
  subjects(lore) {
    const out = [];
    for (const s of lore.ow.settlements) {
      if (s.deserted || s.condition === 'abandoned' || s.type === 'village') continue;
      const h = hash4(lore.seed, s.id, 0x0e7e1, 5);
      if (h % 5 < 2) continue;
      const rng = new RNG(h);
      const T = lore.town(s);
      const w = writerOf(rng, T.style, s.name, T.faith);
      const year = START_YEAR - rng.int(8, 50);
      const series = newSeries(lore, { seed: h, home: s, author: { name: w.name, first: w.first, sign: w.sign, voice: voiceFor(h, w.sign) }, year });
      let y = year;
      for (let i = 0; i < 2 && rng.chance(0.55); i++) {
        const t = nextBookType(series);
        y += rng.int(3, 9);
        if (!t || y >= START_YEAR) break;
        addBook(lore, series, t, y);
      }
      out.push({ id: series.id, town: s.id, realm: s.civ ? s.civ.id : null, land: s.island || 'thessa', series });
    }
    return out;
  },
  copiesOf: (subj) => subj.series.books.length,
  title: (rng, subj, lore, n) => subj.series.books[n].title,
  authorOf: (subj) => subj.series.author,
  yearOf: (subj, n) => subj.series.books[n].year,
  style: (subj, lore) => lore.town(lore.ow.settlements[subj.series.home]).style,
  topic: () => null,
  where: (subj, lore) => ({ name: lore.ow.settlements[subj.series.home].name, faith: null }),
  write(W, lore, subj, meta) {
    return writeNovel(lore, subj.series, meta.n).lines;
  },
};
