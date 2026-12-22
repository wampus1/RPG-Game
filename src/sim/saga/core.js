// Sagas: the world's stories, as they happen (round 52).
//
// Everything that matters that happens anywhere (a woodcutter meets
// outlaws in the trees, a band is wiped out, someone is killed, a raid
// goes well or badly, a core comes up out of the ground, a player is
// captured) is told to the sagas as an event. A story (a thread) takes it
// up: a woodcutter's plea for help, a band's grudge, a captive held for
// ransom. Each thread is a small graph of situations (its nodes); from
// each it goes on by what happens next: what people do about it (players,
// the watch, adventurers, the outlaws themselves), and, left alone, how it
// grows. Where it goes next is weighed then and there from how things
// stand, so no two go the same way; and when one ends its end is told
// again as an event, so one story starts the next.
//
// Two ways of telling: a story nobody playing has had a hand in, and no
// part of which is near anyone, is told plainly (a day at a time, its
// fights settled by the strength of each side, its people records); one
// that someone has touched (taken it on, talked of it, fought in it, read
// its letters), or that has a part near anyone playing, is told in full
// (every hour, every turn it can take, and its people there in the flesh
// when you're close enough to see them).
//
// What people can do in a story (clear a camp, carry a letter, pay a
// ransom, find someone lost) are its tasks. Word of a task gets round its
// town over an hour or two, then to the towns about with the merchants;
// anyone who's heard of it can take it on (players, guards, adventurers,
// and as many at once as like), and the first to see it done ends it for
// everyone.
import { DAY, ledger, hearNews, alive as recAlive } from '../econ.js';
import { isHaven } from '../havenref.js';
import { RNG, hash4, hashString, clamp } from '../../util/rng.js';
import { asSeat } from '../../game/party.js';
import { R, refKey, sameRef, resolve, isAlive, nameOf, NameOf, whereOf, entOf, pidOf, seatOfPid, playerOf, playerName, townMid, directions, poss } from './refs.js';
import { Director } from './director.js';
import { rememberStory } from './memory.js';
import { leadsOn, leaveMarks } from './past.js';
import { legacy } from './legacy.js';
import { MOVED, helperFor, motivesOf, ripple, stepIn, wordOf } from './why.js';
import { Facts, hasCauses } from './facts.js';
import { storyOn } from '../../mod/rules.js';
import { ITEMS } from '../../world/items.js';

export { R, refKey, sameRef, resolve, isAlive, nameOf, NameOf, whereOf, entOf, pidOf, playerOf, playerName, townMid, directions, poss };

// A piece of a story this near anyone playing is told in full.
export const NEAR = 120;
// This near, its people stand there in the flesh.
export const SEEN = 44;
// And this far off, they're gone from the world again (but for the record).
export const GONE = 72;
// The most stories going at once, and open tasks a town will post.
export const MAX_THREADS = 120;
export const TOWN_TASKS = 4;
// How far word of a task travels in a day (in map squares between towns).
const WORD_REACH = 9;

// The kinds of story (see motifs/*.js, which add themselves here).
export const MOTIFS = {};
// What the motifs hook into the game by: a player about to fall (taken
// alive instead?), two players who may fight (a contract between them?), a
// cell door used, a letter read. Each a list of (S, ...) => true if it was
// theirs.
export const HOOKS = { subdue: [], feud: [], door: [], read: [], chest: [], rejoin: [], answer: [], bench: [] };
// (Round 62) Mods' changes to the stories: (th, from, to, S, phase) at
// each turn a story takes. Before it ('turn'): { to } to go elsewhere, or
// { end } to end it there; after it's arrived ('arrive'): nothing.
export const GO_HOOKS = [];
// (Round 79) A task someone had taken on ran out of time: what comes of it
// (see motifs/fallout.js), each f(S, th, task).
export const LAPSE_HOOKS = [];
// (Round 79) How many lines of the stories' trace are kept (see trace).
const TRACE_KEEP = 400;
export function motif(def) {
  MOTIFS[def.id] = def;
  return def;
}

const capFirst = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
// (Round 85) "12 Planks", "a Kavorent Core".
function itemWords(k, n = 1) {
  const name = ITEMS[k] ? ITEMS[k].name : String(k).replace(/_/g, ' ');
  return n > 1 ? `${n} ${name}` : `${/^[aeiou]/i.test(name) ? 'an' : 'a'} ${name}`;
}
// (A task's title in the middle of a sentence: its first word only.)
export const lcFirst = (s) => (s ? s[0].toLowerCase() + s.slice(1) : s);
// (A story's title in the middle of a sentence: "the Feud..." but never
// "gwen and Giles".)
// (Round 56) Those whose death a story doesn't end on: the one it's out to
// see dead, villains, rivals, the dead already, go-betweens.
const PASSING = new Set(['target', 'killer', 'thief', 'fence', 'culprit', 'spy', 'rival', 'mayor', 'contact', 'victim', 'dead', 'lost', 'member', 'mid', 'avenger', 'seller']);
const pick1 = (rng, a) => a[rng.int(0, a.length - 1)];
const inLine = (t) => (/^(The|A|An) /.test(t || '') ? lcFirst(t) : t);


// (Round 83) Minute of the day `m` within [from, to) (over midnight if
// from > to).
export function offHours([from, to], m) {
  const t = ((m % 1440) + 1440) % 1440;
  return from < to ? t >= from && t < to : t >= from || t < to;
}

export class Saga {
  constructor(game, sim) {
    this.game = game;
    this.sim = sim;
    this.threads = [];
    this.next = 1;
    this.taskNext = 1;
    this.queue = [];
    // Everyone who's played in this world, as the stories know them (by
    // pidOf): their name, where they were last, their fame and their name
    // among outlaws, the grudges held against them, what they've heard of,
    // a captivity, word waiting for them.
    this.people = {};
    // Outlaws and beasts the stories have made a name of.
    this.named = {};
    // Dens of beasts out in the wilds.
    this.dens = {};
    // Counts kept between stories (heads a band has lost to someone...).
    this.tally = {};
    // (Stories' people in the flesh, by key: see syncActors.)
    this.actors = new Map();
    this.lastHour = null;
    this.started = false;
    this.liveT = 0;
    this.chronicle = [];
    this.byTask = new Map();
    // (Round 79) When new stories start (see director.js); the stories
    // remembered (memory.js); and what's fired and why, for the story
    // debugger (ui/storydebug.js).
    this.director = new Director(this);
    // (Round 150) The world's great events, and what each came of.
    this.facts = new Facts(this);
    this.memories = [];
    this.traceLog = [];
    this.traceN = 0;
  }

  // (Round 79) A line in the trace: `kind` (start, node, end, director,
  // peace, branch, event, mod...), what happened and why; `th` the story.
  trace(kind, text, th = null) {
    this.traceLog.push({ n: ++this.traceN, at: this.now, kind, text, th: th ? th.id : null, m: th ? th.m : null });
    if (this.traceLog.length > TRACE_KEEP) this.traceLog.splice(0, this.traceLog.length - TRACE_KEEP);
  }

  get now() {
    return this.sim.abs;
  }

  get day() {
    return Math.floor(this.sim.abs / DAY);
  }

  thread(id) {
    return this.threads.find((t) => t.id === id) || null;
  }

  live() {
    return this.threads.filter((t) => !t.done);
  }

  // Those still going, and those over with a reward still to be collected.
  owing() {
    return this.threads.filter((t) => !t.done || t.tasks.some((q) => q.status === 'won'));
  }

  task(id) {
    const hit = this.byTask.get(id);
    if (hit) return hit;
    for (const th of this.threads) for (const t of th.tasks) if (t.id === id) {
      this.byTask.set(id, t);
      return t;
    }
    return null;
  }

  threadOf(task) {
    return task ? this.thread(task.th) : null;
  }

  // ------------------------------------------------------------ people
  person(pid) {
    if (!pid) return null;
    let p = this.people[pid];
    if (!p) {
      p = this.people[pid] = {
        name: playerName(this.game, pid, this), fame: 0, under: 0, grudges: {}, known: {}, inbox: [], held: null, deeds: [], titles: [],
        truce: {}, joined: null, last: null, seen: this.now, owed: [],
      };
    }
    return p;
  }

  // Everyone playing in the world just now, with their pid.
  players() {
    const out = [];
    for (const p of this.game.everyone()) if (p && !p.limbo) out.push({ p, pid: pidOf(p) });
    return out;
  }

  // Do `fn` as the one playing with this pid (if they're here).
  asPid(pid, fn) {
    const g = this.game;
    if (!g.seats) return pid === 'host' ? fn(g.player) : undefined;
    const seat = seatOfPid(g, pid);
    if (!seat) return undefined;
    return asSeat(g, seat, () => fn(g.player));
  }

  // Word for someone playing: on their screen if they're here, waiting
  // for them if not.
  tell(pid, text, color = '#e8d8a8') {
    const person = this.person(pid);
    if (!person) return;
    const here = playerOf(this.game, pid);
    if (here) this.asPid(pid, () => this.game.ui.msg(text, color));
    else person.inbox.push({ text, color, at: this.now });
    if (person.inbox.length > 20) person.inbox.shift();
  }

  tellAll(text, color, except = null) {
    for (const { pid } of this.players()) if (pid !== except) this.tell(pid, text, color);
  }

  // ------------------------------------------------------------ events
  // Something happened. `type` and what it's about (see the motifs for
  // what each listens for).
  emit(type, data = {}) {
    this.queue.push({ type, ...data, at: this.now });
    if (this.queue.length > 400) this.queue.shift();
  }

  drain() {
    let n = 0;
    while (this.queue.length && n++ < 200) {
      const ev = this.queue.shift();
      this.handle(ev);
    }
  }

  handle(ev) {
    // (Round 135) Felt by the townsfolk it touches (see mind/mind.js).
    try {
      this.sim.mind?.hear(ev);
    } catch (e) {
      this.fault(null, e);
    }
    // (Round 79) Weighed by the director (see director.js).
    try {
      this.director.observe(ev);
    } catch (e) {
      this.fault(null, e);
    }
    // (Round 150) What matters is kept, with what brought it on.
    let fact = null;
    try {
      fact = this.facts.observe(ev);
    } catch (e) {
      this.fault(null, e);
    }
    // Stories under way hear it first (in the node they're in, then the
    // story as a whole).
    for (const th of this.live()) {
      const M = MOTIFS[th.m];
      if (!M) continue;
      const node = M.nodes[th.node];
      const fn = (node && node.on && node.on[ev.type]) || (M.on && M.on[ev.type]);
      if (!fn) continue;
      this.trace('event', `${th.title} heard ${ev.type}${node && node.on && node.on[ev.type] ? ` (in ${th.node})` : ''}`, th);
      try {
        fn(th, ev, this);
      } catch (e) {
        this.fault(th, e);
      }
    }
    // (Round 56) Someone at the heart of a story dead: looked at once
    // everything else that came of it has been heard (the kill that was
    // the point of it, a story's own way of minding it).
    if (ev.type === 'npc_died' && ev.who) this.emit('cast_died', { who: ev.who, cause: ev.cause, byPlayer: !!ev.byPlayer, by: ev.by || null, name: ev.name });
    if (ev.type === 'cast_died') this.castDied(ev);
    // Tasks that count it (kills toward a cull, and so on).
    this.countTasks(ev);
    // Then whatever new story it might start.
    for (const M of Object.values(MOTIFS)) {
      for (const sd of M.seeds || []) {
        if (sd.on !== ev.type) continue;
        if (!this.room(M)) break;
        let made = null;
        try {
          made = sd.make(ev, this);
        } catch (e) {
          this.fault(null, e);
        }
        for (const o of [].concat(made || [])) {
          if (!o) continue;
          // (Round 154: and what set it off is kept with it.)
          if (!o.because) {
            fact ||= this.facts.small(ev);
            if (fact) o.because = [fact.id];
          }
          const th = this.begin(M.id, o);
          if (th) this.trace('start', `${th.title} began: set off by ${ev.type}`, th);
        }
      }
    }
  }

  // Someone in a story died (round 56). A story that minds deaths its own
  // way (an npc_died of its own, or castDown) sees to it; otherwise, if
  // they were at its heart (not one whose death is what it's after), it
  // ends there. And if one playing killed them, it's held against them,
  // the worse if it was their own story: someone they'd taken on to help.
  castDied(ev) {
    for (const th of this.live()) {
      const role = Object.keys(th.cast).find((k) => !PASSING.has(k) && th.cast[k] && (th.cast[k].t === 'rec' || th.cast[k].t === 'adv') && sameRef(th.cast[k], ev.who));
      if (!role) continue;
      const M = MOTIFS[th.m];
      if (!M) continue;
      const node = M.nodes[th.node];
      if ((node && node.on && node.on.npc_died) || (M.on && M.on.npc_died)) continue;
      const by = ev.by || (ev.byPlayer ? R.pl(pidOf(this.game.player)) : null);
      let line = null;
      if (M.castDown) {
        try {
          line = M.castDown(th, role, { ...ev, by }, this);
        } catch (e) {
          this.fault(th, e);
          continue;
        }
        if (line === true || th.done) continue;
      }
      const name = ev.name || nameOf(this, ev.who);
      const mine = by && by.t === 'pl' ? by.pid : null;
      if (mine) this.bloodOn(th, mine, ev.who, name);
      const rng = this.rng(th, 0xdead);
      line ||= mine
        ? pick1(rng, [`${name} was killed by ${nameOf(this, by)}, and that was the end of it.`, `${nameOf(this, by)} cut ${name} down. There was nothing left of this after that.`])
        : pick1(rng, [`${name} died, and this died with them.`, `${name} is dead. Nobody took it up after them.`, `With ${name} gone, there was no one left to see it through.`]);
      this.end(th, mine ? 'blood' : 'cut_short', line, { news: ev.who.sid !== undefined ? [ev.who.sid] : [] });
    }
  }

  // A death at the hands of one playing, in a story: the town remembers,
  // and their kin. (Worse if it was someone they'd been helping.)
  bloodOn(th, pid, who, name) {
    const ward = !!th.touched[pid] || th.tasks.some((t) => t.claims.some((c) => c.who.t === 'pl' && c.who.pid === pid));
    const sid = who.sid;
    const L = sid !== undefined ? this.sim.layoutOf(sid) : null;
    const k = this.person(pid);
    k.fame = Math.max(0, k.fame - (ward ? 3 : 1));
    k.under += ward ? 2 : 1;
    k.deeds.push({ at: this.now, text: ward ? `Killed ${name}, in the middle of ${inLine(th.title)}` : `Killed ${name}` });
    this.asPid(pid, () => {
      if (L && this.sim.loseRenown) this.sim.loseRenown(sid, ward ? 12 : 4);
      const rec = resolve(this, who);
      if (L && rec) {
        for (const i of [rec.partner, ...(rec.children || []), ...(rec.parents || [])]) {
          const q = Number.isInteger(i) ? L.npcs[i] : null;
          if (q && recAlive(q)) this.sim.changeRep(q.ent && !q.ent.dead ? q.ent : { rec: q, settlement: L.settlement, layout: L }, ward ? -40 : -20);
        }
      }
    });
    if (L && L.econ) this.news(sid, `${capFirst(name)} was killed by ${playerName(this.game, pid) || 'a stranger'}${ward ? ', who had been helping them' : ''}.`);
    this.tell(pid, ward ? `${capFirst(name)} is dead by your hand. ${L ? L.settlement.name : 'Their town'} will not forget it.` : `${capFirst(name)} is dead by your hand. Word will get about.`, '#ff9080');
  }

  // One of a story's people in the flesh, killed, who stood for someone
  // of a town (a captive led home): it's them dead, not a stranger.
  standInDown(th, a, ref, by, e) {
    const rec = resolve(this, ref);
    const L = this.sim.layoutOf(ref.sid);
    if (!rec || !L || !recAlive(rec)) return;
    this.sim.recordDeath(L, rec, 'slain', by && by.t === 'pl' ? 'player' : 'other');
    for (let i = this.queue.length - 1; i >= 0; i--) {
      const q = this.queue[i];
      if (q.type === 'npc_died' && sameRef(q.who, ref)) {
        q.by = by;
        break;
      }
    }
    // (Their kin hear who did it: see 'vendetta'.)
    if (by) this.emit('kill', { by, victim: ref, npc: true, x: Math.round(e.x), z: Math.round(e.z), name: rec.name ? `${rec.name.first} ${rec.name.last}` : null, standIn: true });
  }

  fault(th, e) {
    if (typeof console !== 'undefined' && !this.quiet) console.warn('saga', th ? `${th.m}/${th.node}` : '', e);
    if (th) th.faults = (th.faults || 0) + 1;
    if (th && th.faults > 5) this.end(th, 'faded', null);
  }

  // ------------------------------------------------------------ stories
  // Room for another of this kind of story?
  room(M) {
    const live = this.live();
    // (Round 150: the odd jobs on the boards take no story's place.)
    if (!M.daily && live.reduce((n, t) => n + (MOTIFS[t.m]?.daily ? 0 : 1), 0) >= MAX_THREADS) return false;
    const fam = live.filter((t) => t.m === M.id).length;
    return fam < (M.max ?? 6);
  }

  // A new story. `o`: { cast: {role: ref}, vars, sid (the town it's of),
  // spots ([{x, z}]: where it happens), parent (thread id), title }.
  begin(mid, o = {}) {
    const M = MOTIFS[mid];
    if (!M) return null;
    // (Round 82) Turned off by a mod (its Rules): it never begins.
    if (!storyOn(mid)) return null;
    // (One story of a kind about the same thing at once.)
    const key = M.key ? M.key(o, this) : null;
    if (key && this.live().some((t) => t.m === mid && t.key === key)) return null;
    const id = this.next++;
    const th = {
      id, m: mid, fam: M.family || mid, key, node: null, title: o.title || null,
      cast: Object.fromEntries(Object.entries(o.cast || {}).filter(([, r]) => r)), names: {}, vars: { ...(o.vars || {}) }, sid: o.sid ?? null, spots: (o.spots || []).filter(Boolean),
      born: this.now, nodeAt: this.now, clock: 0, tasks: [], hist: [], actors: [], parent: o.parent ?? null, kids: [],
      touched: {}, tier: 'simple', done: false, outcome: null, ended: null, seed: hash4(this.game.seed | 0, id, hashString(mid)), steps: 0,
    };
    // (Round 154) What it came of: what set it off, or what lately happened
    // there that such things come of (see facts.js).
    const why = o.because || (this.facts.storyOf(mid, th.sid) ? [this.facts.storyOf(mid, th.sid).id] : null);
    if (why) th.because = why;
    // (Names kept, for when they're gone.)
    for (const [k, r] of Object.entries(th.cast)) th.names[k] = nameOf(this, r);
    if (!th.title) th.title = typeof M.title === 'function' ? M.title(th, this) : M.title || mid;
    this.threads.push(th);
    const par = th.parent !== null ? this.thread(th.parent) : null;
    if (par) {
      par.kids.push(id);
      // (Whoever had a hand in the one it came from has a hand in this.)
      for (const pid of Object.keys(par.touched)) th.touched[pid] = this.now;
    }
    for (const pid of o.touched || []) th.touched[pid] = this.now;
    this.retier(th);
    // (Round 155) Why each of them's in it: as things stand when it begins.
    if (MOVED.has(mid)) for (const role of Object.keys(th.cast)) motivesOf(this, th, role);
    this.go(th, M.start || Object.keys(M.nodes)[0], o.line || null);
    return th;
  }

  // On to node `to` (`line`: what happened, for its history).
  go(th, to, line = null, o = {}) {
    if (th.done) return;
    const M = MOTIFS[th.m];
    for (const f of GO_HOOKS) {
      let r = null;
      try {
        r = f(th, th.node, to, this, 'turn');
      } catch (e) {
        this.fault(th, e);
      }
      if (r && r.end) return this.end(th, r.end, line);
      if (r && r.to && r.to !== to) {
        to = r.to;
        break;
      }
    }
    const prev = th.node ? M.nodes[th.node] : null;
    if (prev && prev.exit) {
      try {
        prev.exit(th, this, to);
      } catch (e) {
        this.fault(th, e);
      }
    }
    this.trace('node', `${th.title}: ${th.node || 'start'} -> ${to}${line ? `: ${line}` : ''}`, th);
    th.node = to;
    th.nodeAt = this.now;
    th.clock = 0;
    th.steps++;
    if (line) this.note(th, line, o);
    const node = M.nodes[to];
    if (!node) return;
    if (node.enter) {
      try {
        node.enter(th, this, o);
      } catch (e) {
        this.fault(th, e);
      }
    }
    for (const f of GO_HOOKS) {
      try {
        f(th, null, to, this, 'arrive');
      } catch (e) {
        this.fault(th, e);
      }
    }
    if (node.final && !th.done) this.end(th, to, null);
  }

  // The story's over: how it came out. Told to the world (see the
  // motifs' seeds that listen for 'saga_end').
  end(th, outcome, line = null, o = {}) {
    if (th.done) return;
    if (line) this.note(th, line, o);
    th.done = true;
    th.outcome = outcome;
    th.ended = this.now;
    this.trace('end', `${th.title} ended: ${outcome}${line ? ` (${line})` : ''}`, th);
    // (Round 79) Remembered by its town, if anyone playing had a hand in it.
    try {
      rememberStory(this, th);
      // (Round 156) And by everyone who was in it (see past.js).
      leaveMarks(this, th);
    } catch (e) {
      this.fault(null, e);
    }
    for (const t of th.tasks) if (t.status === 'open') this.closeTask(t, 'void');
    for (const a of th.actors) {
      // (Round 139) One already walking off is left to go (see walkOff:
      // they're out of the world once there, or out of sight).
      const e = a.walkOff ? this.actors.get(`${th.id}:${a.key}`) : null;
      if (e && !e.dead && e.saga && e.saga.exit) this.actors.delete(`${th.id}:${a.key}`);
      else this.dismissActor(th, a.key);
    }
    const M = MOTIFS[th.m];
    if (M && M.ended) {
      try {
        M.ended(th, this, outcome);
      } catch (e) {
        this.fault(null, e);
      }
    }
    // (Round 153) The great ones leave songs, and somebody writing.
    if (th.vars.arc) {
      try {
        legacy(this, th);
      } catch (e) {
        this.fault(null, e);
      }
    }
    this.emit('saga_end', { th: th.id, m: th.m, fam: th.fam, outcome, cast: th.cast, vars: th.vars, touched: Object.keys(th.touched) });
    if (!(M && M.hidden && !th.seenBy)) this.chronicle.push({ at: this.now, id: th.id, title: th.title, outcome, line: th.hist.length ? th.hist[th.hist.length - 1].text : '' });
    if (this.chronicle.length > 60) this.chronicle.shift();
  }

  // A line in the story's history. `o`: { news: [sid] (put up on those
  // towns' boards), hidden (only told once the story's over), by (pid) }.
  note(th, text, o = {}) {
    th.hist.push({ at: this.now, text: capFirst(text), node: th.node, hidden: !!o.hidden, by: o.by || null });
    if (th.hist.length > 40) th.hist.splice(1, 1);
    for (const sid of o.news || []) this.news(sid, capFirst(text));
  }

  // On a town's board (and from there, talked of further off).
  news(sid, text) {
    const L = this.sim.layoutOf(sid);
    if (L && L.econ) ledger(L, this.day, text);
  }

  // Word carried to a town (as news from afar).
  rumour(sid, from, text) {
    const L = this.sim.layoutOf(sid);
    if (L && L.econ) hearNews(L, from, [text], this.day, this.now);
  }

  // The same roll every time for the same story, step and salt.
  rng(th, salt = 0) {
    return new RNG(hash4(th.seed, th.steps, Math.floor(this.now / 60), salt));
  }

  // Of a list of [{ to, w, when }]: one, weighed by how things stand
  // (`w` a number or a function of the story; `when` whether it can be at
  // all). Null if none can.
  choose(th, opts, rng = this.rng(th, 0xc0)) {
    const ok = [];
    for (const q of opts) {
      if (q.when && !q.when(th, this)) continue;
      const w = typeof q.w === 'function' ? q.w(th, this) : q.w ?? 1;
      if (w > 0) ok.push({ q, w });
    }
    if (!ok.length) return null;
    let r = rng.next() * ok.reduce((a, b) => a + b.w, 0);
    for (const o of ok) if ((r -= o.w) <= 0) return o.q;
    return ok[ok.length - 1].q;
  }

  // A story that comes of this one.
  spawn(th, mid, o = {}) {
    if (!this.room(MOTIFS[mid] || {})) return null;
    return this.begin(mid, { ...o, parent: th ? th.id : null });
  }

  // (Round 54) A story begun from outside the stories (a town's own
  // goings-on: a match made, a child on the way), if there's room for it.
  startStory(mid, o = {}) {
    const M = MOTIFS[mid];
    if (!M || !this.room(M)) return null;
    return this.begin(mid, o);
  }

  // (Round 54) A story that goes its own way from this one (this one goes
  // on too): the two told apart from here, each with a note of the other.
  split(th, mid, o = {}, line = null) {
    const kid = this.spawn(th, mid, o);
    if (!kid) return null;
    kid.split = th.id;
    this.note(th, line || `From this, a story of its own: ${inLine(kid.title)}.`);
    this.note(kid, `It began as part of ${inLine(th.title)}.`);
    return kid;
  }

  // (Round 54) Two stories that have run into each other become one: `b`
  // taken into `a` (its people, who had a hand in it, its history in a
  // line), and `b` over ('merged').
  join(a, b, line = null) {
    if (!a || !b || a.done || b.done || a === b) return;
    for (const [k, r] of Object.entries(b.cast)) {
      if (!r || a.cast[k]) continue;
      a.cast[k] = r;
      a.names[k] = b.names[k];
    }
    for (const pid of Object.keys(b.touched)) a.touched[pid] = this.now;
    (a.joined ||= []).push(b.id);
    b.mergedInto = a.id;
    const said = line || `${capFirst(b.title)} became part of this story.`;
    this.note(a, said);
    this.end(b, 'merged', `It became part of ${inLine(a.title)}.`);
    this.retier(a);
  }

  // (Round 54) Two stories that have run into each other become a third
  // (`mid`, begun with `o`): both over ('merged'), the new one theirs.
  fuse(a, b, mid, o = {}, line = null) {
    if (!a || !b || a.done || b.done) return null;
    if (!this.room(MOTIFS[mid] || {})) return null;
    const touched = [...new Set([...Object.keys(a.touched), ...Object.keys(b.touched), ...(o.touched || [])])];
    const th = this.begin(mid, { ...o, parent: a.id, touched });
    if (!th) return null;
    th.also = [b.id];
    for (const x of [a, b]) {
      x.mergedInto = th.id;
      this.end(x, 'merged', `It became part of ${inLine(th.title)}.`);
    }
    if (line) this.note(th, line);
    return th;
  }

  // (Round 54) Its title changed (a quest that's become something else).
  retitle(th, title) {
    if (!th || !title || th.title === title) return;
    (th.was ||= []).push(th.title);
    th.title = title;
  }

  // (Round 54) A hidden story: told to `pid` from here on (in their quest
  // log), as only what they've found out.
  reveal(th, pid) {
    if (!th || !pid) return;
    (th.seenBy ||= {})[pid] = this.now;
  }

  hiddenFrom(th, pid) {
    const M = MOTIFS[th.m];
    return !!(M && M.hidden) && !(th.seenBy && th.seenBy[pid]);
  }

  // (Round 54) Stories that run into each other (see each motif's
  // `meets`: { m, when(a, b, S), then(a, b, S) }), once a day.
  meetUp() {
    const live = this.live();
    for (const a of live) {
      const M = MOTIFS[a.m];
      if (!M || !M.meets || a.done) continue;
      for (const rule of M.meets) {
        for (const b of live) {
          if (a.done) break;
          if (b === a || b.done || b.m !== rule.m || (a.met && a.met.includes(b.id))) continue;
          let ok = false;
          try {
            ok = !!rule.when(a, b, this);
          } catch (e) {
            this.fault(a, e);
          }
          if (!ok) continue;
          (a.met ||= []).push(b.id);
          try {
            rule.then(a, b, this);
          } catch (e) {
            this.fault(a, e);
          }
        }
      }
    }
  }

  // ------------------------------------------------------------ in full or plainly
  // Where a story's pieces are (its people and places, and its tasks').
  anchors(th) {
    const out = [...th.spots];
    const M = MOTIFS[th.m];
    if (M && M.anchors) {
      try {
        out.push(...(M.anchors(th, this) || []));
      } catch {
        // (Nowhere, this time.)
      }
    }
    for (const [k, r] of Object.entries(th.cast)) {
      if (!r || r.t === 'pl' || r.t === 'civ' || k.startsWith('_')) continue;
      const w = whereOf(this, r);
      if (w) out.push(w);
    }
    for (const t of th.tasks) if (t.status === 'open' && t.at) out.push(t.at);
    for (const a of th.actors) if (!a.gone && a.at) out.push(a.at);
    return out;
  }

  // Nearest anyone playing is to any of these.
  nearest(pts) {
    let best = Infinity;
    for (const { p } of this.players()) for (const q of pts) best = Math.min(best, Math.max(Math.abs(q.x - p.x), Math.abs(q.z - p.z)));
    return best;
  }

  retier(th) {
    const was = th.tier;
    const touched = Object.keys(th.touched).length > 0;
    const near = this.nearest(this.anchors(th)) <= NEAR;
    th.tier = touched || near ? 'complex' : 'simple';
    th.near = near;
    if (was !== th.tier && th.tier === 'complex') {
      const M = MOTIFS[th.m];
      const node = M && M.nodes[th.node];
      if (node && node.wake) {
        try {
          node.wake(th, this);
        } catch (e) {
          this.fault(th, e);
        }
      }
    }
    return th.tier;
  }

  // Someone playing has a hand in it now: told in full from here on.
  touch(th, pid, why = null) {
    if (!th || !pid) return;
    const first = !th.touched[pid];
    th.touched[pid] = this.now;
    th.tier = 'complex';
    if (first && why) this.note(th, why, { by: pid });
  }

  touchedBy(th, pid) {
    return !!th.touched[pid];
  }

  // ------------------------------------------------------------ the clock
  update(dt) {
    if (!this.game.world || !this.game.world.ow) return;
    this.start();
    this.drain();
    // (Round 85) What anyone had already taken on, before tasks were
    // marked as they're taken: marked now, once.
    if (!this.marked85) {
      this.marked85 = true;
      for (const th of this.threads) for (const t of th.tasks) {
        if (!(t.status === 'open' && t.claims.some((c) => c.who.t === 'pl')) && !(t.status === 'won' && t.ready)) continue;
        if (this.markedTask(t)) continue;
        try {
          this.markTask(t);
        } catch (e) {
          this.fault(th, e);
        }
      }
    }
    const hour = Math.floor(this.now / 60);
    if (this.lastHour === null) this.lastHour = hour;
    // (Hours slept or waited through: caught up, a day's worth at most a
    // call.)
    let n = 0;
    while (this.lastHour < hour && n++ < 24) {
      this.lastHour++;
      try {
        this.hourly(this.lastHour);
        if (this.lastHour % 24 === 0) this.daily(Math.floor(this.lastHour / 24));
      } catch (e) {
        this.fault(null, e);
      }
    }
    if (this.lastHour < hour - 24 * 4) this.lastHour = hour - 24 * 4;
    this.liveT -= dt;
    if (this.liveT <= 0) {
      this.liveT = 0.5;
      for (const th of this.live()) {
        try {
          this.retier(th);
        } catch (e) {
          this.fault(th, e);
        }
      }
      for (const th of this.live()) {
        if (th.tier !== 'complex') continue;
        const node = MOTIFS[th.m]?.nodes[th.node];
        try {
          if (node && node.live) node.live(th, this, 0.5);
          this.liveTasks(th);
        } catch (e) {
          this.fault(th, e);
        }
      }
      try {
        this.syncActors();
        this.notePlayers();
      } catch (e) {
        this.fault(null, e);
      }
    }
  }

  start() {
    if (this.started) return;
    this.started = true;
    for (const M of Object.values(MOTIFS)) {
      if (!M.begin) continue;
      try {
        for (const o of [].concat(M.begin(this) || [])) if (o) this.begin(M.id, o);
      } catch (e) {
        this.fault(null, e);
      }
    }
  }

  hourly(h) {
    try {
      this.sim.deeds?.hourly();
    } catch (e) {
      this.fault(null, e);
    }
    for (const th of this.live()) {
      const M = MOTIFS[th.m];
      const node = M && M.nodes[th.node];
      if (!node) continue;
      th.clock += node.pressure ?? 0;
      if (th.tier === 'complex' && node.hour) {
        try {
          node.hour(th, this, this.rng(th, h & 0xffff));
        } catch (e) {
          this.fault(th, e);
        }
      }
    }
    // Tasks run out.
    for (const th of this.live()) {
      for (const t of th.tasks) {
        if (t.status !== 'open' || !t.due || this.now < t.due) continue;
        this.closeTask(t, 'lapsed');
        this.trace('lapse', `${th.title}: "${t.title}" ran out of time`, th);
        const M = MOTIFS[th.m];
        const fn = M.tasks && M.tasks[t.role] && M.tasks[t.role].lapsed;
        if (fn) fn(th, t, this);
        // (Round 79) What comes of it, if someone playing had taken it on.
        for (const f of LAPSE_HOOKS) {
          try {
            f(this, th, t);
          } catch (e) {
            this.fault(th, e);
          }
        }
      }
    }
  }

  daily(d) {
    for (const th of this.live()) {
      const M = MOTIFS[th.m];
      const node = M && M.nodes[th.node];
      if (!node) continue;
      if (node.day) {
        try {
          // (Round 155) Those who love them may step in first; and word of
          // it gets to anyone playing whom they're something to.
          if (MOVED.has(th.m)) stepIn(this, th, this.rng(th, 0x155 + (d & 0xff)));
          node.day(th, this, this.rng(th, d & 0xffff));
          if (MOVED.has(th.m)) wordOf(this, th);
        } catch (e) {
          this.fault(th, e);
        }
      }
      // A story that's gone quiet for too long fades.
      const quiet = (this.now - th.nodeAt) / DAY;
      if (!th.done && quiet > (node.fade ?? M.fade ?? 20)) this.end(th, 'faded', node.faded ? node.faded(th, this) : null);
    }
    // Stories that have run into each other.
    this.meetUp();
    // New stories, out of how things stand: (Round 79) as many as the
    // director allows today, of the kinds it allows, looked at in a
    // shuffled order (see director.js).
    const rng = new RNG(hash4(this.game.seed | 0, d, 0x5a9a));
    this.director.newDay(d, rng);
    // (Round 156) First, whoever has something on their mind from the last
    // one (see past.js): it counts as one of the day's.
    for (let i = 0; i < 2 && rng.chance(i ? 0.35 : 0.85); i++) {
      try {
        const q = leadsOn(this, rng, (k) => MOTIFS[k] && this.room(MOTIFS[k]) && this.director.allows(MOTIFS[k], rng));
        const th = q && this.begin(q.m, q.o);
        if (th) {
          q.used.u = 1;
          this.director.begun(MOTIFS[q.m], th);
        }
      } catch (e) {
        this.fault(null, e);
      }
    }
    for (const M of rng.shuffle(Object.values(MOTIFS))) {
      // (Round 83: the odd jobs on the boards, each day's own, aren't
      // counted against the stories the director lets start: it shapes
      // them itself, see Director.workPlan.)
      if (!M.scan || !this.room(M) || (!M.daily && !this.director.allows(M, rng))) continue;
      try {
        // (Round 154) Where it might begin in more than one place, sooner
        // where something's happened that it could come of.
        let got = [].concat(M.scan(this, rng, d) || []);
        if (got.length === 1 && got[0] && !M.daily && hasCauses(M.id)) {
          for (let i = 0; i < 5 && !this.facts.storyOf(M.id, got[0].sid); i++) {
            const o = [].concat(M.scan(this, rng, d) || [])[0];
            if (o && this.facts.storyOf(M.id, o.sid)) got = [o];
          }
        }
        for (const o of got) {
          if (!o || !this.room(M)) continue;
          const th = this.begin(M.id, o);
          if (th && !M.daily) this.director.begun(M, th);
        }
      } catch (e) {
        this.fault(null, e);
      }
    }
    this.spreadWord(rng);
    this.npcsTakeTasks(rng);
    // Old stories cleared away (kept a while, for the journal).
    this.threads = this.threads.filter((t) => !t.done || this.now - t.ended < 30 * DAY || this.kept(t));
    this.byTask.clear();
    // Grudges and names cool, slowly.
    for (const p of Object.values(this.people)) {
      p.under = Math.max(0, p.under * 0.985 - 0.05);
      for (const k of Object.keys(p.grudges)) {
        p.grudges[k] *= 0.97;
        if (p.grudges[k] < 0.5) delete p.grudges[k];
      }
    }
  }

  // (A finished story someone playing had a hand in is kept longer.)
  kept(t) {
    return Object.keys(t.touched).length > 0 && this.now - t.ended < 120 * DAY;
  }

  // Where everyone playing is (for when they're gone).
  notePlayers() {
    const here = new Set();
    for (const { p, pid } of this.players()) {
      here.add(pid);
      const k = this.person(pid);
      // (Back in the world: what happened to them while they were away.)
      if (!this.present || !this.present.has(pid)) for (const fn of HOOKS.rejoin) fn(this, pid, p);
      k.last = { x: Math.round(p.x), z: Math.round(p.z) };
      k.seen = this.now;
      k.name = playerName(this.game, pid, this);
      if (k.inbox.length) {
        const msgs = k.inbox.splice(0);
        this.asPid(pid, () => {
          this.game.ui.msg('While you were away:', '#e8d8a8');
          for (const m of msgs.slice(-4)) this.game.ui.msg(m.text, m.color);
        });
      }
    }
    this.present = here;
  }

  // ------------------------------------------------------------ tasks
  // Something people can do in a story. `o`: { role (which of the
  // motif's task handlers), kind ('clear', 'slay', 'deliver', 'fetch',
  // 'meet', 'rescue', 'escort', 'find', 'pay', 'contract', 'retrieve',
  // 'defend', 'investigate', 'talk'), title, pitch (what the one asking
  // says), giver (a ref: who asks, and who you go back to), sid (the town
  // it's posted in), at ({x, z}: where it's done), r, target (a ref),
  // need, item, count, reward ({ coins, from (a ref: who pays; a town
  // pays from its treasury), rep, renown, fame, under, items: [[k, n]] }),
  // days, only ([pid]: only they hear of it), secret (pid: never told of
  // it), npc (false: not for townsfolk or adventurers), hand ('giver', or
  // 'auto': paid where it's done), delay (minutes before word of it gets
  // round its town) }.
  post(th, o) {
    const id = this.taskNext++;
    const now = this.now;
    const t = {
      id, th: th.id, role: o.role || o.kind, kind: o.kind, title: o.title, pitch: o.pitch || null,
      giver: o.giver || null, giverName: o.giver ? nameOf(this, o.giver) : null, sid: o.sid ?? null,
      at: o.at || null, r: o.r ?? 10, target: o.target || null, need: o.need ?? 1, count: 0, item: o.item || null, n: o.n || 0,
      reward: o.reward || {}, claims: [], status: 'open', posted: now, due: o.days ? now + o.days * DAY : null,
      known: {}, only: o.only || null, secret: o.secret || null, npc: o.npc !== false, hand: o.hand || (o.giver ? 'giver' : 'auto'),
      ready: null, doneBy: null, doneName: null, data: o.data || {}, board: o.board ?? (o.sid !== null && o.sid !== undefined),
    };
    if (t.sid !== null && t.sid !== undefined) t.known[t.sid] = now + (o.delay ?? 90);
    th.tasks.push(t);
    this.byTask.set(id, t);
    // Told straight to those it's for.
    for (const pid of t.only || []) this.hear(pid, t);
    return t;
  }

  // (Round 85) What to do about a task, said plainly, and where:
  // { how (one plain sentence), at ({x, z}, or null), where (the place in
  // words) }. The story's own words for it first (its task handler's
  // `how` and `where`: see motifs), else made from what the task is (who
  // it's for, what to bring, who to take it to). Done and waiting to be
  // turned in: back to whoever asked.
  guide(t, pid = null) {
    const th = this.threadOf(t);
    const M = th && MOTIFS[th.m];
    const h = M && M.tasks && M.tasks[t.role];
    let how = null;
    let at = null;
    if (t.status === 'won') {
      at = t.giver ? whereOf(this, t.giver) : null;
      how = `Go back to ${t.giverName || 'whoever asked'}${this.inTown(t.giver)} for your reward.`;
    } else {
      try {
        if (h && h.where) at = h.where(th, t, this) || null;
      } catch (e) {
        this.fault(th, e);
      }
      try {
        if (h && h.how) how = h.how(th, t, this, pid) || null;
      } catch (e) {
        this.fault(th, e);
      }
      at = at || t.at || this.placeOf(t);
      how = how || this.howOf(t);
    }
    return { how, at, where: at ? (at.words || this.whereWords(at)) : null };
  }

  // Where a task without a place of its own is done: with whoever it's
  // about (the one to take it to, the one to bring down), else with
  // whoever asked, else in its town.
  placeOf(t) {
    const ow = this.game.world.ow;
    const at = (t.target && whereOf(this, t.target)) || (t.giver && whereOf(this, t.giver)) || (t.sid !== null && t.sid !== undefined ? townMid(ow.settlements[t.sid]) : null);
    return at ? { x: at.x, z: at.z } : null;
  }

  // " in Ashford" (for someone of a town), else "".
  inTown(r) {
    if (!r || r.t !== 'rec') return '';
    const s = this.game.world.ow.settlements[r.sid];
    return s ? ` in ${s.name}` : '';
  }

  // A place in words: in a town, or how far and which way from the
  // nearest.
  whereWords(at) {
    const ow = this.game.world.ow;
    const inside = ow.settlementAt ? ow.settlementAt(at.x, at.z) : null;
    if (inside) return `in ${inside.name}`;
    let near = null;
    let bd = Infinity;
    for (const s of ow.settlements) {
      if (s.deserted || isHaven(s)) continue;
      const m = townMid(s);
      const d = Math.hypot(m.x - at.x, m.z - at.z);
      if (d < bd) {
        bd = d;
        near = s;
      }
    }
    const sea = ow.continentAt && ow.continentAt(at.x, at.z) < 0;
    return `${sea ? 'at sea, ' : ''}${near ? directions(near, at.x, at.z) : 'out in the wilds'}`;
  }

  // What to do, made from what the task is (when its story hasn't said).
  howOf(t) {
    const g = t.giverName || 'whoever asked';
    const inG = this.inTown(t.giver);
    const tg = t.target ? nameOf(this, t.target) : null;
    const inT = this.inTown(t.target);
    const it = t.item && !String(t.item).startsWith('note~') ? itemWords(t.item, t.n || t.need || 1) : null;
    switch (t.kind) {
      case 'fetch':
        if (t.item === 'food') return `Give ${g}${inG} ${t.n || 1} things to eat (any food).`;
        return it ? `Get ${it} and give ${(t.n || 1) > 1 ? 'them' : 'it'} to ${g}${inG}.` : `Bring ${g}${inG} what they asked for.`;
      case 'deliver': {
        const what = t.item && String(t.item).startsWith('note~') ? `the ${String(t.item).split('~')[3] || 'letter'}` : t.item && ITEMS[t.item] ? `the ${ITEMS[t.item].name}` : 'it';
        return tg ? `Take ${what} to ${tg}${inT} and talk to them.` : `Take ${what} where ${g} asked.`;
      }
      case 'pay': return `Talk to ${g}${inG} and pay.`;
      case 'talk': return `Talk to ${g}${inG}.`;
      case 'meet': case 'visit': return 'Go to the place marked on your map.';
      case 'find': return 'Go to the place marked on your map and search there.';
      case 'hunt': return tg ? `Find ${tg} and kill them.` : 'Find them and kill them.';
      case 'slay': return `Kill ${t.need > 1 ? t.need : 'them'}${t.need > 1 ? ' of them' : ''}.`;
      case 'clear': return 'Go to the place marked on your map and kill everything there.';
      case 'rescue': return tg ? `Free ${tg} and bring them out.` : 'Free them and bring them out.';
      case 'retrieve': return `Get ${t.item && ITEMS[t.item] ? `the ${ITEMS[t.item].name}` : 'it'} back from the place marked on your map, and give it to ${g}${inG}.`;
      case 'defend': return `Be there when the fighting starts, and help.`;
      case 'escort': return tg ? `Walk with ${tg} and keep them safe.` : 'Walk with them and keep them safe.';
      case 'contract': return tg ? `Track down ${tg} and ${/alive/i.test(t.title || '') ? 'take them alive' : 'kill them'}.` : null;
      default: return null;
    }
  }

  // (Round 85) Marked on the map, for a task you've taken on (each task
  // has one mark at most, moved as it goes on, and gone when it's over).
  markTask(t) {
    const g = this.guide(t);
    const ow = this.game.world.ow;
    if (!g.at || !ow.pin) return false;
    this.unmarkTask(t);
    ow.pin(g.at.x, g.at.z, t.status === 'won' ? `${t.pinLabel || t.title} (go back to ${t.giverName || 'them'})` : t.pinLabel || t.title, t.glyph || '!', { quest: true, task: t.id });
    return true;
  }

  unmarkTask(t) {
    const ow = this.game.world.ow;
    if (!ow.pins || !ow.pins.some((q) => q.task === t.id)) return;
    ow.pins = ow.pins.filter((q) => q.task !== t.id);
    ow.pinsV = (ow.pinsV || 0) + 1;
  }

  // Marked already?
  markedTask(t) {
    const ow = this.game.world.ow;
    return !!(ow.pins && ow.pins.some((q) => q.task === t.id));
  }

  tasksOf(th, role = null) {
    return th.tasks.filter((t) => t.status === 'open' && (!role || t.role === role));
  }

  openTasks() {
    const out = [];
    for (const th of this.live()) for (const t of th.tasks) if (t.status === 'open') out.push(t);
    return out;
  }

  // May `pid` know of it at all?
  visibleTo(t, pid) {
    if (t.secret && t.secret === pid) return false;
    if (t.only && !t.only.includes(pid)) return false;
    return true;
  }

  // Is it known in town `sid` (yet)?
  knownIn(t, sid) {
    const at = t.known[sid];
    return at !== undefined && this.now >= at;
  }

  // `pid` hears of it (and it's on their list of what's going on).
  hear(pid, t) {
    if (!this.visibleTo(t, pid)) return false;
    const k = this.person(pid);
    if (k.known[t.id]) return false;
    k.known[t.id] = this.now;
    return true;
  }

  heardOf(pid, t) {
    return !!this.person(pid).known[t.id] || this.claimedBy(t, pid);
  }

  claimedBy(t, pid) {
    return t.claims.some((c) => c.who.t === 'pl' && c.who.pid === pid);
  }

  // Take it on (a player or anyone else).
  accept(t, who) {
    if (!t || t.status !== 'open') return false;
    if (t.claims.some((c) => sameRef(c.who, who))) return false;
    t.claims.push({ who, at: this.now, name: nameOf(this, who) });
    const th = this.threadOf(t);
    if (who.t === 'pl') {
      // (Round 70: taken on by something you did, not offered by anyone:
      // said so, and whose it is, so it isn't a mystery in your journal.)
      const unasked = !this.person(who.pid).known[t.id];
      this.hear(who.pid, t);
      if (unasked && !t.only) {
        const town = t.giver && t.giver.t === 'rec' ? this.game.world.ow.settlements[t.giver.sid]?.name : null;
        this.tell(who.pid, `In your journal now: ${t.title}${t.giverName ? ` (it's ${t.giverName}'s${town ? `, of ${town}` : ''})` : ''}.`, '#e8d8a8');
      }
      this.touch(th, who.pid, `${nameOf(this, who)} took it on: ${lcFirst(t.title)}.`);
      // (Round 85) Somewhere else to go: marked on the map, and said so.
      this.markAway(t, who.pid);
    } else if (th) this.note(th, `${NameOf(this, who)} took it on: ${lcFirst(t.title)}.`);
    const M = MOTIFS[th.m];
    const fn = M.tasks && M.tasks[t.role] && M.tasks[t.role].accepted;
    if (fn) fn(th, t, who, this);
    return true;
  }

  // (Round 85) Marked on the map for `pid`, if it's done somewhere away
  // from where they are; and what to do, told plainly.
  markAway(t, pid) {
    const g = this.guide(t, pid);
    const p = playerOf(this.game, pid);
    const far = g.at && (!p || Math.hypot(g.at.x - p.x, g.at.z - p.z) > 24);
    if (far) this.markTask(t);
    if (g.how) this.tell(pid, `${g.how}${far ? ` (${g.where ? `${capFirst(g.where)}: m` : 'M'}arked on your map.)` : ''}`, '#a0e0ff');
  }

  drop(t, who) {
    t.claims = t.claims.filter((c) => !sameRef(c.who, who));
    if (who.t === 'pl' && !t.claims.some((c) => c.who.t === 'pl')) this.unmarkTask(t);
  }

  closeTask(t, status, by = null) {
    if (t.status !== 'open' && t.status !== 'won') return;
    t.status = status;
    t.closed = this.now;
    this.unmarkTask(t);
    if (by) {
      t.doneBy = by;
      t.doneName = nameOf(this, by);
    }
  }

  // Done: by `by` (a ref). If it's turned in to the one who asked, it
  // waits for that (for whoever did it); others who'd taken it on hear
  // it's been seen to.
  complete(t, by, line = null) {
    if (!t || (t.status !== 'open')) return;
    const th = this.threadOf(t);
    const M = MOTIFS[th.m];
    const who = nameOf(this, by);
    for (const c of t.claims) {
      if (c.who.t !== 'pl' || sameRef(c.who, by)) continue;
      this.tell(c.who.pid, `${capFirst(who)} has seen to it before you: ${lcFirst(t.title)}.`, '#c8c8c8');
    }
    if (by && by.t === 'pl' && t.hand === 'giver' && t.giver && isAlive(this, t.giver)) {
      t.status = 'won';
      t.doneBy = by;
      t.doneName = who;
      t.ready = by.pid;
      this.tell(by.pid, `Done: ${t.title}. Go back to ${nameOf(this, t.giver)}${this.inTown(t.giver)} for your reward.`, '#a0e0ff');
      // (Round 85: the mark on the map moved to them, if there was one.)
      if (this.markedTask(t)) this.markTask(t);
    } else {
      this.closeTask(t, 'done', by);
      if (by && by.t === 'pl') this.reward(t, by.pid);
      else this.npcReward(t, by);
    }
    if (line) this.note(th, line, { by: by && by.t === 'pl' ? by.pid : null });
    const fn = M.tasks && M.tasks[t.role] && M.tasks[t.role].done;
    if (fn) fn(th, t, by, this);
  }

  // Turned in to the one who asked (see talk.js).
  turnIn(t, pid) {
    if (!t || t.status !== 'won' || t.ready !== pid) return null;
    this.closeTask(t, 'done', R.pl(pid));
    const paid = this.reward(t, pid);
    const th = this.threadOf(t);
    const M = MOTIFS[th.m];
    const fn = M.tasks && M.tasks[t.role] && M.tasks[t.role].paid;
    if (fn) fn(th, t, pid, this);
    return paid;
  }

  // What the one who did it gets.
  reward(t, pid) {
    const rw = t.reward || {};
    const out = { coins: 0, items: [] };
    const k = this.person(pid);
    this.asPid(pid, (p) => {
      const sim = this.sim;
      let coins = rw.coins || 0;
      if (coins) {
        const from = rw.from || t.giver;
        coins = this.pay(from, coins);
        if (coins) {
          const left = p.give('coin', coins);
          if (left) this.game.spawnDrop('coin', left, p.x, p.y, p.z, true);
          this.game.audio?.play('coin');
        }
      }
      out.coins = coins;
      for (const [item, n] of rw.items || []) {
        const left = p.give(item, n);
        if (left) this.game.spawnDrop(item, left, p.x, p.y, p.z, true);
        out.items.push([item, n]);
      }
      if (rw.rep && t.giver && t.giver.t === 'rec') {
        const rec = resolve(this, t.giver);
        const L = this.sim.layoutOf(t.giver.sid);
        if (rec && L) sim.changeRep(rec.ent && !rec.ent.dead ? rec.ent : { rec, settlement: L.settlement, layout: L }, rw.rep);
      }
      if (rw.renown !== undefined && rw.renown !== null) sim.addRenown(rw.renown, rw.renownPts || 3, rw.renownWhy || lcFirst(t.title));
    });
    // (Round 155: those who love whoever asked have heard of it too.)
    ripple(this, t, pid);
    k.fame += rw.fame ?? 1;
    if (rw.under) k.under = Math.max(0, k.under + rw.under);
    k.deeds.push({ at: this.now, text: t.title });
    if (k.deeds.length > 30) k.deeds.shift();
    this.stat(pid, 'sagaTasks');
    return out;
  }

  // An adventurer or a guard who saw to it: paid (out of the same purse).
  npcReward(t, by) {
    if (!by) return;
    const coins = this.pay(t.reward.from || t.giver, t.reward.coins || 0);
    if (by.t === 'adv') {
      const a = resolve(this, by);
      if (a) {
        a.coins += coins;
        a.deeds = (a.deeds || 0) + 1;
      }
    } else if (by.t === 'rec') {
      const r = resolve(this, by);
      if (r) r.coins = (r.coins || 0) + coins;
    }
  }

  // Coins out of someone's purse (or a town's treasury): as many as they
  // have, up to `n`.
  pay(from, n) {
    if (!n || !from) return n || 0;
    if (from.t === 'town') {
      const L = this.sim.layoutOf(from.sid);
      if (!L || !L.econ) return 0;
      const c = Math.max(0, Math.min(n, Math.floor(L.econ.treasury)));
      L.econ.treasury -= c;
      return c;
    }
    if (from.t === 'rec') {
      const r = resolve(this, from);
      if (!r) return 0;
      const c = Math.max(0, Math.min(n, Math.floor(r.coins || 0)));
      r.coins -= c;
      // (Short: their family, or the town, makes it up.)
      if (c < n && from.sid !== undefined) {
        const L = this.sim.layoutOf(from.sid);
        const more = L && L.econ ? Math.max(0, Math.min(n - c, Math.floor(L.econ.treasury * 0.2))) : 0;
        if (L && L.econ) L.econ.treasury -= more;
        return c + more;
      }
      return c;
    }
    if (from.t === 'band') {
      const b = resolve(this, from);
      if (!b) return 0;
      const c = Math.max(0, Math.min(n, Math.floor(b.loot || 0)));
      b.loot -= c;
      return c;
    }
    if (from.t === 'purse') return n;
    return n;
  }

  stat(pid, k, n = 1) {
    this.asPid(pid, () => {
      const st = this.game.stats;
      if (st) st[k] = (st[k] || 0) + n;
    });
  }

  // Kills and the like, toward tasks that count them.
  countTasks(ev) {
    if (ev.type !== 'kill' || !ev.by) return;
    for (const th of this.live()) {
      for (const t of th.tasks) {
        if (t.status !== 'open' || t.kind !== 'slay') continue;
        if (!t.claims.some((c) => sameRef(c.who, ev.by))) continue;
        const d = t.data;
        if (d.species && !d.species.includes(ev.species)) continue;
        if (d.hostile && !ev.hostile) continue;
        if (t.at && Math.max(Math.abs(ev.x - t.at.x), Math.abs(ev.z - t.at.z)) > t.r) continue;
        t.count++;
        if (ev.by.t === 'pl') this.tell(ev.by.pid, `${t.title}: ${Math.min(t.count, t.need)}/${t.need}`, '#a0e0ff');
        if (t.count >= t.need) this.complete(t, ev.by);
      }
    }
  }

  // Tasks done by being somewhere (a meeting kept, someone found, a
  // captive led home).
  liveTasks(th) {
    const M = MOTIFS[th.m];
    for (const t of th.tasks) {
      if (t.status !== 'open' || !t.at) continue;
      const h = M.tasks && M.tasks[t.role];
      if (!h || !h.reach) continue;
      for (const { p, pid } of this.players()) {
        if (!this.claimedBy(t, pid) && !h.anyone) continue;
        if (Math.max(Math.abs(p.x - t.at.x), Math.abs(p.z - t.at.z)) > t.r) continue;
        try {
          h.reach(th, t, pid, this);
        } catch (e) {
          this.fault(th, e);
        }
        if (t.status !== 'open') break;
      }
    }
  }

  // ------------------------------------------------------------ word of it
  // Word of open tasks goes out from town to town with the merchants (and
  // what they're about with it).
  spreadWord(rng) {
    const ow = this.game.world.ow;
    for (const t of this.openTasks()) {
      if (t.only || t.secret === 'all') continue;
      const th = this.threadOf(t);
      const known = Object.keys(t.known).map(Number).filter((sid) => this.knownIn(t, sid));
      for (const sid of known) {
        const s = ow.settlements[sid];
        if (!s) continue;
        for (const o of ow.settlements) {
          if (o === s || t.known[o.id] !== undefined || o.deserted || isHaven(o)) continue;
          const d = Math.hypot(o.cx - s.cx, o.cz - s.cz);
          if (d > WORD_REACH || !rng.chance(0.35 * (1 - d / (WORD_REACH + 1)))) continue;
          t.known[o.id] = this.now + rng.int(0, 600);
          this.rumour(o.id, s.name, `${t.giverName ? `${t.giverName} of ${s.name}` : s.name} is asking for help: ${lcFirst(t.title)}.`);
          if (th) th.reach = (th.reach || 0) + 1;
        }
      }
    }
  }

  // Tasks known in towns you're near: heard of (it's on your list, and
  // its one asking shows it), and the way to them on your map.
  tasksIn(sid, pid = null) {
    return this.openTasks().filter((t) => this.knownIn(t, sid) && (!pid || this.visibleTo(t, pid)));
  }

  // ------------------------------------------------------------ townsfolk and adventurers
  // The watch (unless the town's under attack) and adventurers staying in
  // town take on what's posted there that's theirs to do.
  npcsTakeTasks(rng) {
    for (const th of this.live()) {
      const M = MOTIFS[th.m];
      for (const t of th.tasks) {
        if (t.status !== 'open' || !t.npc) continue;
        const h = M.tasks && M.tasks[t.role];
        if (!h || !h.npcs) continue;
        for (const sid of Object.keys(t.known).map(Number)) {
          if (!this.knownIn(t, sid)) continue;
          const L = this.sim.layoutOf(sid);
          if (!L || !L.econ) continue;
          // (Raided lately: the watch stays home.)
          const besieged = (L.econ.raidedDay ?? -9) >= this.day - 1 || (this.sim.war.live && this.sim.war.live.TL === L);
          for (const a of this.sim.adventurers.here(sid)) {
            if (t.claims.some((c) => c.who.t === 'adv' && c.who.id === a.id)) continue;
            if (rng.chance(h.npcs.adv ?? 0.3)) this.accept(t, R.adv(a.id));
          }
          if (!besieged && h.npcs.guard && L.npcs.filter((r) => recAlive(r) && r.job === 'guard').length >= 3 && rng.chance(h.npcs.guard)) {
            // (Round 155: a friend of whoever's asking, first.)
            const from = t.giver && t.giver.t === 'rec' && t.giver.sid === sid ? L.npcs[t.giver.idx] : null;
            const g = helperFor(from, L.npcs.filter((r) => recAlive(r) && r.job === 'guard' && !r.away && r.soldier === undefined), rng)?.r;
            if (g && !t.claims.some((c) => c.who.t === 'rec' && c.who.sid === sid && c.who.idx === g.idx)) this.accept(t, R.rec(sid, g.idx));
          }
        }
        // (Round 154) What nobody else has taken after a day, a neighbour
        // does: for the coin, or to have it done.
        if (h.npcs.folk && !t.claims.length && this.now - t.posted > DAY * 0.6 && t.sid !== null && t.sid !== undefined && rng.chance(h.npcs.folk)) {
          const L = this.sim.layoutOf(t.sid);
          const from = L && t.giver && t.giver.t === 'rec' && t.giver.sid === t.sid ? L.npcs[t.giver.idx] : null;
          const h2 = L && L.econ && helperFor(from, L.npcs.filter((q) => recAlive(q) && q.age === 'adult' && !q.away && !q.migrated && q.soldier === undefined && q.captive === undefined && ['laborer', 'trapper', 'farmer', 'fisher', 'lumberjack', 'miner', 'beggar', 'handler'].includes(q.job) && q !== from), rng);
          if (h2) {
            this.accept(t, R.rec(t.sid, h2.r.idx));
            if (h2.tie && h2.tie.v > 0.3 && th) this.note(th, `(${h2.r.name.first} did it for ${from.name.first}'s sake: ${from.name.first}'s their ${h2.tie.word}.)`);
          }
        }
        // And each who's taken it on has a go at it (out of sight), now
        // and then (they've their own business too).
        if (h.npcTry) {
          for (const c of t.claims) {
            if (c.who.t === 'pl' || t.status !== 'open') continue;
            if (!rng.chance(h.npcPace ?? 0.3)) continue;
            // (Round 154: a job off the board is done all round you, and you none the wiser.)
            if (!h.npcNear && this.nearest(this.anchors(th)) <= SEEN) continue;
            try {
              h.npcTry(th, t, c.who, this, rng);
            } catch (e) {
              this.fault(th, e);
            }
          }
        }
      }
    }
  }

  // How strong someone is in a fight (as the plain telling settles one).
  strengthOf(r) {
    const o = resolve(this, r);
    if (!o) return 0;
    switch (r.t) {
      case 'adv': return 1.4 + (o.level || 1) * 0.9;
      case 'rec': return o.job === 'guard' ? (o.drilled ? 1.6 : 1.2) : 0.6;
      case 'band': return o.members.reduce((a, m) => a + m.hp / m.maxHp, 0) * (1 + (o.outpost || 0) * 0.25) * (o.windfall ? 1.5 : 1);
      case 'named': return o.power || 2;
      case 'den': return (o.pack || 1) * 0.8 + (o.alpha ? 2 : 0);
      default: return 1;
    }
  }

  // ------------------------------------------------------------ in the flesh
  // A story's person (or beast) who stands in the world when you're near:
  // `a`: { key, kind ('npc' | 'beast'), role, at ({x, z}), rec (for a
  // person: name, look, job, weapon, hp...), species (a beast's), hp,
  // name, hostile, talk (they can be talked to: see talk.js), wb (their
  // orders: see entities/sagaman.js) }.
  actor(th, a) {
    const i = th.actors.findIndex((q) => q.key === a.key);
    const spec = { gone: false, dead: false, spawned: false, walkOff: false, ...a };
    if (i >= 0) th.actors[i] = { ...th.actors[i], ...spec };
    else th.actors.push(spec);
    // (Round 83: called back while still on their way out: they turn round
    // and take up their new orders.)
    const e = this.actors.get(`${th.id}:${a.key}`);
    if (e && !e.dead && e.saga && e.saga.exit) {
      e.saga.exit = null;
      Object.assign(e.saga, a.orders || {});
    }
    return spec;
  }

  // (Round 83) Sent off on foot (out through the door, say) rather than
  // gone from where they stand: out of the story at once, and out of the
  // world once they're there, or out of sight.
  walkOff(th, key, to) {
    const a = this.actorSpec(th, key);
    if (!a || a.gone) return;
    const e = this.actorEnt(th, key);
    a.gone = true;
    if (!e || e.kind !== 'npc' || !e.saga || !to || !this.game.inSight(e.x, e.z, 2)) {
      this.dismissActor(th, key);
      return;
    }
    a.walkOff = true;
    e.saga.exit = { x: to.x, z: to.z };
    e.saga.exitT = 0;
    e.saga.seated = false;
  }

  // (Round 139) Done talking: off on foot, away from whoever they were
  // talking to (out through the door of wherever they are, the way they'd
  // go), so they're seen to leave rather than vanish where they stood.
  sendOff(th, key) {
    const e = this.actorEnt(th, key);
    if (!e || e.kind !== 'npc') return this.dismissActor(th, key);
    const g = this.game;
    const p = g.closestPlayer(e.x, e.z).p;
    const ang = Math.atan2(e.z - p.z, e.x - p.x);
    for (let k = 0; k < 8; k++) {
      const a = ang + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.6;
      const x = Math.round(e.x + Math.cos(a) * 18);
      const z = Math.round(e.z + Math.sin(a) * 18);
      if (!g.world.regionAt(x, z)) continue;
      const y = g.world.findStandY(x, z, e.y);
      if (y > 0 && !g.world.isWaterAt(x, y, z)) return this.walkOff(th, key, { x, z });
    }
    return this.walkOff(th, key, null);
  }

  actorSpec(th, key) {
    return th.actors.find((q) => q.key === key) || null;
  }

  dismissActor(th, key) {
    const a = this.actorSpec(th, key);
    if (a) a.gone = true;
    const e = this.actors.get(`${th.id}:${key}`);
    if (e && !e.dead) {
      if (e.kind === 'npc') this.game.despawnNpc(e);
      else {
        e.dead = true;
        this.game.removeOcc(e);
      }
    }
    this.actors.delete(`${th.id}:${key}`);
  }

  actorEnt(th, key) {
    const e = this.actors.get(`${th.id}:${key}`);
    return e && !e.dead ? e : null;
  }

  syncActors() {
    const g = this.game;
    for (const th of this.live()) {
      for (const a of th.actors) {
        const k = `${th.id}:${a.key}`;
        const e = this.actors.get(k);
        if (a.gone) {
          // (Walking off: left to get where they're going.)
          if (e && !e.dead && a.walkOff && e.saga && e.saga.exit) continue;
          if (e && !e.dead) this.dismissActor(th, a.key);
          else if (e) this.actors.delete(k);
          continue;
        }
        if (e && !e.dead) {
          a.at = { x: Math.round(e.x), z: Math.round(e.z) };
          if (e.hp !== undefined) a.hp = e.hp;
          if (this.nearest([a.at]) > GONE && !a.stay) {
            if (e.kind === 'npc') g.despawnNpc(e);
            else {
              e.dead = true;
              g.removeOcc(e);
            }
            this.actors.delete(k);
          }
          continue;
        }
        if (e && e.dead) {
          this.actors.delete(k);
          // (Killed, not just gone from sight.)
          if (e.sagaKilled) {
            a.gone = true;
            a.dead = true;
            // (One of a band, killed while talking or standing guard: one
            // fewer of them. Their fighters are seen to by Game.kill.)
            if (!e.warband && a.person && a.person.band !== undefined && a.person.band !== null) this.bandMemberDown(a.person.band, a.person.member, e.sagaKilledBy || null, a.person);
            const M = MOTIFS[th.m];
            const fn = M.actorDown;
            if (fn) {
              try {
                fn(th, a, e.sagaKilledBy || null, this);
              } catch (err) {
                this.fault(th, err);
              }
            }
            // (Round 56: one who stood for someone of a town.)
            const ref = th.cast[a.key];
            if (ref && ref.t === 'rec') this.standInDown(th, a, ref, e.sagaKilledBy || null, e);
            continue;
          }
        }
        if (!a.at || this.nearest([a.at]) > SEEN || !g.world.regionAt(a.at.x, a.at.z)) continue;
        // (Things of the night only come out at night; (Round 83) and
        // someone with hours of their own isn't about outside them.)
        if (a.night && g.isDay()) continue;
        if (a.away && offHours(a.away, g.minute)) continue;
        if (g.dungeon && g.world.inInstance(g.player.x) && !g.isParty()) continue;
        const ent = this.spawnActor(th, a);
        if (ent) this.actors.set(k, ent);
      }
    }
  }

  spawnActor(th, a) {
    const g = this.game;
    const y = g.world.findStandY(a.at.x, a.at.z, 6);
    if (y <= 0) return null;
    const spot = g.findFreeSpot(a.at.x, a.at.z, y);
    if (!spot) return null;
    if (a.kind === 'beast') {
      return g.sagaBeast ? g.sagaBeast(a, spot, th) : null;
    }
    return g.sagaPerson ? g.sagaPerson(a, spot, th) : null;
  }

  // One of a band, dead, who wasn't a fighter in the band's own camp.
  bandMemberDown(band, member, by, person = null) {
    const b = this.sim.bandits.get(band);
    if (!b) return;
    const m = b.members.find((q) => q.id === member);
    if (!m) return;
    b.members = b.members.filter((q) => q !== m);
    this.emit('bandit_down', { band, member, n: 1, by, name: `${m.name.first} ${m.name.last}`, title: m.title || (person && person.title) || null });
    if (!b.members.length) this.sim.bandits.wipedOut(b, this.day, by ? nameOf(this, by) : null, by);
  }

  // One of the stories' own was killed (see Game.kill).
  onKilled(e, source) {
    e.sagaKilled = true;
    e.sagaKilledBy = source && source.kind === 'player' ? R.pl(pidOf(source)) : source && source.rec && source.rec.adventurer !== undefined ? R.adv(source.rec.adventurer) : null;
  }

  // ------------------------------------------------------------ hooks
  // `p` about to fall to `source`: taken alive instead? (True if so.)
  subdue(p, source) {
    for (const fn of HOOKS.subdue) if (fn(this, p, source)) return true;
    return false;
  }

  // May these two players fight (outside a bout, with the host saying
  // players may not)? Yes, if one has taken a contract on the other.
  feud(a, b) {
    for (const fn of HOOKS.feud) if (fn(this, a, b)) return true;
    return false;
  }

  // (Round 83) An answer given to a question put to a class (see
  // motifs/academy.js), from its window. True if it was heard.
  answer(tid, pid, i) {
    for (const fn of HOOKS.answer) if (fn(this, tid, pid, i)) return true;
    return false;
  }

  // (Round 83) A trade's bench used by one not of the trade: let, for a
  // class at the Academy that's working at it? True if so.
  bench(st, x, z, pid) {
    for (const fn of HOOKS.bench) if (fn(this, st, x, z, pid)) return true;
    return false;
  }

  // A cell door (a cage at a camp?) used. True if it was one of ours.
  door(x, y, z) {
    for (const fn of HOOKS.door) if (fn(this, x, y, z)) return true;
    return false;
  }

  // A chest opened (an outlaws' strongbox?). True if it was one of ours.
  chest(x, y, z) {
    for (const fn of HOOKS.chest) if (fn(this, x, y, z)) return true;
    return false;
  }

  // A letter read (a note~ item): what it says, and the story it's from
  // hears that it's been read.
  read(key) {
    for (const fn of HOOKS.read) if (fn(this, key)) return true;
    const [, tid, n] = String(key).split('~');
    const th = this.thread(+tid);
    const note = th && th.vars.notes && th.vars.notes[+n];
    if (!note) return false;
    const pid = pidOf(this.game.player);
    // (Round 125: held up to read, in its writer's own hand.)
    this.game.ui.openBook([note.title, ...note.lines], { kind: note.kind || 'letter', from: note.from || null, key: `${th.m}:${th.id}` });
    this.game.audio?.play('page');
    if (!note.read || !note.read.includes(pid)) {
      (note.read ||= []).push(pid);
      this.touch(th, pid);
      const M = MOTIFS[th.m];
      if (M && M.onRead) M.onRead(th, +n, pid, this);
    }
    return true;
  }

  // A letter for a story (its title and what it says): its item key.
  writeNote(th, kind, title, lines) {
    th.vars.notes ||= [];
    th.vars.notes.push({ title, lines, kind });
    return `note~${th.id}~${th.vars.notes.length - 1}~${kind}`;
  }

  // Into someone's hands (dropped at their feet if their pack's full).
  give(pid, item, n = 1) {
    return this.asPid(pid, (p) => {
      const left = p.give(item, n);
      if (left) this.game.spawnDrop(item, left, p.x, p.y, p.z, true);
      return true;
    });
  }

  // ------------------------------------------------------------ what you see over their heads
  // '!': they've something to ask of you; '?' (ready): you've done what
  // they asked, come and say so; '…': you're on it. Null for nothing.
  markOf(npc, pid) {
    if (!npc || !npc.rec || npc.dead) return null;
    if (npc.saga) {
      if (npc.saga.markFor && npc.saga.markFor !== pid) return null;
      return npc.saga.mark || null;
    }
    const sid = npc.rec.sid ?? (npc.settlement && npc.settlement.id);
    let best = null;
    for (const th of this.owing()) {
      for (const t of th.tasks) {
        if (!t.giver || t.giver.t !== 'rec' || t.giver.sid !== sid || t.giver.idx !== npc.rec.idx) continue;
        if (t.status === 'won' && t.ready === pid) return 'ready';
        if (t.status !== 'open' || !this.visibleTo(t, pid)) continue;
        if (this.claimedBy(t, pid)) best = best || 'busy';
        else if (this.knownIn(t, sid)) best = 'offer';
      }
    }
    return best;
  }

  // ------------------------------------------------------------ standing
  // A grudge someone (a band, a family, a realm) holds against `pid`.
  grudge(pid, key, n) {
    const k = this.person(pid);
    k.grudges[key] = (k.grudges[key] || 0) + n;
    return k.grudges[key];
  }

  // What a town thinks of you for what the stories tell of you (riding
  // with the outlaws who raided them; killing the beast that took their
  // children): the one playing now.
  townMod(sid) {
    const k = this.people[pidOf(this.game.player)];
    return k && k.towns ? clamp(k.towns[sid] || 0, -40, 25) : 0;
  }

  // Change it (for `pid`, in town `sid`, and the towns about by half).
  townSay(pid, sid, n, spread = true) {
    const k = this.person(pid);
    k.towns ||= {};
    k.towns[sid] = (k.towns[sid] || 0) + n;
    const s = this.game.world.ow.settlements[sid];
    if (spread && s) {
      for (const o of this.game.world.ow.settlements) {
        if (o === s || o.deserted || isHaven(o) || Math.hypot(o.cx - s.cx, o.cz - s.cz) > 7) continue;
        k.towns[o.id] = (k.towns[o.id] || 0) + Math.round(n / 2);
      }
    }
    this.asPid(pid, () => this.sim.areaCache.clear());
  }

  count(key, n = 1) {
    this.tally[key] = (this.tally[key] || 0) + n;
    return this.tally[key];
  }

  // Does band `id` count player `p` one of their own (and not turned on
  // them since)?
  friendOfBand(id, p) {
    if (id === undefined || id === null || !p) return false;
    const k = this.people[pidOf(p)];
    // (One of them, or under a truce with them: safe passage, say.)
    return !!k && (k.joined === id || !!(k.truce && k.truce[id] > this.now));
  }

  // A truce with a band, broken by a blow.
  breakTruce(id, p) {
    const k = this.people[pidOf(p)];
    if (!k || !k.truce || !(k.truce[id] > this.now)) return;
    k.truce[id] = 0;
    const b = this.sim.bandits.get(id);
    this.tell(pidOf(p), `You struck one of ${b ? b.name : 'them'}: there's no truce between you now.`, '#ff9080');
  }

  // How the outlaws see you: a word for it.
  underWord(pid) {
    const u = this.person(pid).under;
    return u >= 40 ? 'a legend to fear' : u >= 22 ? 'a marked name' : u >= 10 ? 'known' : u >= 4 ? 'heard of' : 'nobody';
  }

  // ------------------------------------------------------------ save
  serialize() {
    return {
      threads: this.threads.map((t) => ({ ...t, near: undefined })),
      next: this.next, taskNext: this.taskNext, people: this.people, named: this.named, dens: this.dens, tally: this.tally,
      lastHour: this.lastHour, started: this.started, chronicle: this.chronicle, queue: this.queue.slice(-50),
      director: this.director.save(), facts: this.facts.save(), memories: this.memories, marked85: !!this.marked85, songs: this.songs || [], tales: this.tales || [], scars: this.scars || [],
    };
  }

  load(d) {
    this.actors = new Map();
    this.byTask = new Map();
    if (!d) return;
    this.threads = (d.threads || []).map((t) => ({ ...t, actors: (t.actors || []).map((a) => ({ ...a, spawned: false })) }));
    this.next = d.next || 1;
    this.taskNext = d.taskNext || 1;
    this.people = d.people || {};
    for (const p of Object.values(this.people)) {
      p.grudges ||= {};
      p.known ||= {};
      p.inbox ||= [];
      p.deeds ||= [];
      p.titles ||= [];
      p.truce ||= {};
      p.owed ||= [];
    }
    this.named = d.named || {};
    this.dens = d.dens || {};
    this.tally = d.tally || {};
    this.lastHour = d.lastHour ?? null;
    this.started = !!d.started;
    this.chronicle = d.chronicle || [];
    this.queue = d.queue || [];
    this.director.load(d.director);
    this.facts.load(d.facts);
    this.memories = d.memories || [];
    this.marked85 = !!d.marked85;
    this.songs = d.songs || [];
    this.tales = d.tales || [];
    this.scars = d.scars || [];
  }

  // ------------------------------------------------------------ for the journal
  // The stories `pid` knows of (had a hand in, or heard of a task in),
  // newest first.
  storiesFor(pid) {
    const k = this.person(pid);
    return this.threads.filter((th) => !this.hiddenFrom(th, pid) && (th.touched[pid] || (th.seenBy && th.seenBy[pid]) || th.tasks.some((t) => k.known[t.id] || this.claimedBy(t, pid))))
      .sort((a, b) => (a.done - b.done) || (b.nodeAt - a.nodeAt));
  }

  // The chain a story's part of: its first, and everything that came of it.
  rootOf(th) {
    let t = th;
    let n = 0;
    while (t && t.parent !== null && n++ < 30) {
      const p = this.thread(t.parent);
      if (!p) break;
      t = p;
    }
    return t;
  }

  // Where a task is, as someone in town `sid` would tell you.
  whereTask(t, sid) {
    const s = this.game.world.ow.settlements[sid];
    if (!t.at) return t.giver ? `ask ${t.giverName}` : '';
    return directions(s, t.at.x, t.at.z);
  }
}

export function clampN(v, a, b) {
  return clamp(v, a, b);
}
