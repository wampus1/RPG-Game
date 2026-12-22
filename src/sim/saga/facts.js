// (Round 150) The world's great events, and why each came about.
//
// Of all that's told to the stories (see Saga.handle), what matters beyond
// the day is kept here as a fact: a war declared, a battle, a town broken
// away, a ruler dead or crowned, a hungry season, a riot. Each fact knows
// what brought it on (`because`: the facts it came of), so anything can be
// followed back: the war, to the merchant robbed on the road; the robbery,
// to whoever did it.
//
// Some facts are secret (a bribe, a poisoning): known only to those who
// were there, until someone talks. What each player knows is kept with the
// fact (`known`), so nobody's told more than they've found out.
//
// Kept small: a few hundred, the least and oldest let go first.
import { DAY } from '../econ.js';
import { playerName } from './refs.js';

const KEEP = 420;
const plain = (c) => (c ? c.name.replace(/^The /, '') : 'realm');
const idOf = (c) => (c && typeof c === 'object' ? c.id : c);

// What each kind of thing can have come of: looked for among the facts of
// the last `days`, the newest that fits. `same`: about the same town
// ('sid'), the same two realms ('both'), one of them ('civ'), or the same
// war ('war').
const LINKS = {
  gather: [['schism_split', 60, 'both'], ['split', 40, 'both'], ['secession', 60, 'both'], ['merchant', 30, 'both'], ['shelter', 60, 'both'], ['raid_war', 30, 'both'], ['stood_down', 60, 'both'], ['famine', 20, 'civ']],
  war: [['gather', 10, 'both'], ['schism_split', 60, 'both'], ['split', 40, 'both'], ['secession', 60, 'both'], ['merchant', 30, 'both'], ['shelter', 60, 'both'], ['raid_war', 30, 'both'], ['famine', 20, 'civ']],
  battle: [['war', 200, 'war']],
  siege: [['war', 200, 'war']],
  town_taken: [['siege', 40, 'sid'], ['battle', 20, 'war'], ['war', 200, 'war']],
  war_over: [['mutiny', 3, 'civ'], ['town_taken', 40, 'war'], ['war', 300, 'war']],
  raid_war: [['war', 200, 'civ']],
  // (Round 153)
  schism: [['famine', 30, 'sid'], ['hanged', 40, 'sid'], ['town_taken', 60, 'sid'], ['eruption', 40, null], ['hanged', 40, 'civ'], ['war_over', 30, 'civ'], ['crushed', 40, 'civ'], ['raid', 15, 'sid']],
  outlaw: [['raid', 15, 'sid'], ['crushed', 80, 'sid'], ['driven', 60, 'sid'], ['famine', 40, 'sid'], ['crushed', 80, 'civ'], ['war', 60, 'civ'], ['famine', 30, 'civ']],
  rising: [['riot', 20, 'sid'], ['hanged', 40, 'sid'], ['famine', 30, 'sid'], ['broken', 60, 'sid'], ['crushed', 60, 'sid'], ['raid_war', 30, 'sid'], ['war', 60, 'civ']],
  plot: [['stood_down', 30, 'civ'], ['war_over', 30, 'civ'], ['broken', 60, 'civ'], ['crushed', 60, 'civ'], ['coup', 60, 'civ'], ['hanged', 60, 'civ'], ['town_taken', 40, 'civ'], ['famine', 30, 'civ'], ['crowned', 60, 'civ']],
  riot: [['famine', 25, 'sid'], ['raid', 12, 'sid'], ['broken', 30, 'sid']],
  famine: [['raid', 12, 'sid'], ['raid_war', 15, 'sid'], ['eruption', 25, null]],
  secession: [['won', 10, 'sid'], ['schism', 40, 'sid'], ['outlaw', 40, 'sid'], ['rising', 30, 'sid'], ['riot', 30, 'sid'], ['broken', 60, 'sid'], ['famine', 40, 'sid'], ['town_taken', 40, 'sid'], ['war', 80, 'civ']],
  ruler_dead: [['poison', 12, 'civ'], ['murder', 2, 'civ'], ['won', 2, 'civ'], ['battle', 3, 'civ']],
  crowned: [['won', 3, 'civ'], ['deposed', 3, 'civ'], ['ruler_dead', 20, 'civ']],
};

export class Facts {
  constructor(S) {
    this.S = S;
    this.list = [];
    this.next = 1;
  }

  get(id) {
    return this.list.find((f) => f.id === id) || null;
  }

  // Something that mattered. `o`: { k (its kind), w (how much: 1 to 9),
  // text (told plainly), sid, civs ([realm ids]), who ([refs]), by (pid, if
  // someone playing did it), because ([fact ids]; else worked out from
  // LINKS), secret, wit (a ref: who saw it), war, data }.
  add(o) {
    const f = { id: this.next++, at: this.S.now, k: o.k, w: o.w ?? 3, text: o.text };
    for (const k of ['sid', 'civs', 'who', 'by', 'secret', 'wit', 'war', 'data']) if (o[k] !== undefined && o[k] !== null) f[k] = o[k];
    f.because = (o.because || []).filter((q) => q !== null && q !== undefined);
    if (!f.because.length) {
      const c = this.causeOf(f);
      if (c) f.because = [c.id];
    }
    this.list.push(f);
    if (this.list.length > KEEP) this.prune();
    this.S.trace('fact', `${f.secret ? '(secret) ' : ''}${f.text}${f.because.length ? ` [because: ${f.because.map((id) => this.get(id)?.text || '?').join(' ')}]` : ''}`);
    return f;
  }

  // The newest of these kinds within `days`, that `fn` takes.
  last(kinds, days = 30, fn = null) {
    const ks = [].concat(kinds);
    for (let i = this.list.length - 1; i >= 0; i--) {
      const f = this.list[i];
      if (this.S.now - f.at > days * DAY) return null;
      if (ks.includes(f.k) && (!fn || fn(f))) return f;
    }
    return null;
  }

  causeOf(f) {
    for (const [k, days, same] of LINKS[f.k] || []) {
      const hit = this.last(k, days, (q) => {
        if (q === f) return false;
        if (same === 'sid') return q.sid === f.sid;
        if (same === 'war') return q.war === f.war;
        const n = (f.civs || []).filter((c) => (q.civs || []).includes(c)).length;
        if (same === 'both') return n >= 2;
        if (same === 'civ') return n >= 1;
        return true;
      });
      if (hit) return hit;
    }
    return null;
  }

  prune() {
    const day = this.S.now / DAY;
    const worth = (f) => f.w * 12 - (day - f.at / DAY) + (f.by ? 20 : 0);
    const keep = new Set(this.list.slice().sort((a, b) => worth(b) - worth(a)).slice(0, Math.floor(KEEP * 0.9)));
    this.list = this.list.filter((f) => keep.has(f));
  }

  // ------------------------------------------------------------ who knows
  // Does `pid` know of it? (Everyone does, unless it's a secret.)
  knows(f, pid) {
    return !f.secret || !!(f.known && f.known[pid]);
  }

  tellPid(f, pid) {
    if (f.secret) (f.known ||= {})[pid] = 1;
  }

  // Out in the open: everyone knows now.
  out(f) {
    delete f.secret;
    delete f.known;
  }

  // How it came to this: the facts behind these (as far as `pid` knows
  // them), oldest first.
  tale(ids, pid = null, max = 12) {
    const seen = new Map();
    const queue = [].concat(ids);
    while (queue.length && seen.size < 40) {
      const id = queue.shift();
      if (seen.has(id)) continue;
      const f = this.get(id);
      if (!f) continue;
      seen.set(id, f);
      queue.push(...f.because);
    }
    return [...seen.values()].filter((f) => pid === null || this.knows(f, pid)).sort((a, b) => a.at - b.at || a.id - b.id).slice(-max);
  }

  // How far back it goes (how many things, one behind the other).
  depth(f, n = 0) {
    if (!f || n > 30) return n;
    return f.because.reduce((m, id) => Math.max(m, this.depth(this.get(id), n + 1)), n + 1);
  }

  // The great events everyone's heard of, newest first.
  great(pid, min = 5) {
    return this.list.filter((f) => f.w >= min && this.knows(f, pid)).reverse();
  }

  // ------------------------------------------------------------ hearing
  civ(id) {
    return this.S.game.world.ow.civs[idOf(id)] || null;
  }

  town(sid) {
    return this.S.game.world.ow.settlements[sid] || null;
  }

  observe(ev) {
    const s = ev.sid !== undefined && ev.sid !== null ? this.town(ev.sid) : null;
    const home = s && s.civ ? [s.civ.id] : [];
    switch (ev.type) {
      case 'war_declared':
        // (Round 152: told already, by the council that settled on it.)
        if (this.last('war', 3, (f) => f.war === ev.war)) return null;
        return this.add({ k: 'war', w: 8, war: ev.war, civs: [idOf(ev.a), idOf(ev.b)], text: `The ${plain(this.civ(ev.a))} went to war with the ${plain(this.civ(ev.b))} over ${ev.why}.`, because: ev.because });
      case 'battle':
        return this.add({ k: 'battle', w: ev.decisive ? 6 : 5, war: ev.war, civs: [ev.a, ev.b], text: `The ${plain(this.civ(ev.winner))} won ${ev.name}${ev.dead ? ` (${ev.dead} dead)` : ''}.` });
      case 'siege_begun':
        return s ? this.add({ k: 'siege', w: 5, war: ev.war, sid: s.id, civs: [...home, idOf(ev.by)], text: `The ${plain(this.civ(ev.by))} laid siege to ${s.name}.` }) : null;
      case 'town_taken':
        return s ? this.add({ k: 'town_taken', w: 7, war: ev.war, sid: s.id, civs: [ev.from, ev.by], text: `${s.name} fell to the ${plain(this.civ(ev.by))}.` }) : null;
      case 'war_over': {
        const v = ev.victor !== null && ev.victor !== undefined ? this.civ(ev.victor) : null;
        const other = v ? this.civ(idOf(ev.victor) === idOf(ev.a) ? ev.b : ev.a) : null;
        return this.add({ k: 'war_over', w: 7, war: ev.war, civs: [idOf(ev.a), idOf(ev.b)], text: v ? `The ${plain(v)} won its war with the ${plain(other)}.` : `The war between the ${plain(this.civ(ev.a))} and the ${plain(this.civ(ev.b))} ended with nothing won.` });
      }
      case 'secession':
        return s ? this.add({ k: 'secession', w: 7, sid: s.id, civs: [ev.from, ev.to], text: ev.joined ? `${s.name} left the ${plain(this.civ(ev.from))} for the ${plain(this.civ(ev.to))}.` : `${s.name} broke away from the ${plain(this.civ(ev.from))}.` }) : null;
      case 'riot':
        return s ? this.add({ k: 'riot', w: 4, sid: s.id, civs: home, text: `There was a riot in ${s.name}.` }) : null;
      case 'famine':
        return s ? this.add({ k: 'famine', w: 4, sid: s.id, civs: home, text: `Hunger came to ${s.name}.` }) : null;
      case 'raid':
        return s && ev.won ? this.add({ k: 'raid', w: 2, sid: s.id, civs: home, text: `Outlaws raided ${s.name}.` }) : null;
      case 'war_raid':
        return s ? this.add({ k: 'raid_war', w: 3, sid: s.id, civs: home, text: `${s.name} was raided by the enemy.` }) : null;
      case 'merchant_harmed':
        return s ? this.add({ k: 'merchant', w: 3, sid: s.id, civs: [ev.host, ev.from], by: ev.pid || null, text: `A merchant of the ${plain(this.civ(ev.from))} was ${ev.how} in ${s.name}${ev.pid ? `, by ${playerName(this.S.game, ev.pid, this.S)}` : ''}.` }) : null;
      case 'eruption':
        return this.add({ k: 'eruption', w: 7, text: 'The fire mountain woke.' });
      case 'ruler_dead':
        return this.add({ k: 'ruler_dead', w: 6, sid: ev.sid, civs: [ev.civ], who: [ev.who], by: ev.pid || null, text: `${ev.name}, ruler of the ${plain(this.civ(ev.civ))}, died${ev.cause && ev.cause !== 'old age' ? ` (${ev.cause})` : ''}.` });
      case 'crowned': {
        // (The first rulers were on their thrones before the tale began.)
        if (ev.first) return null;
        return this.add({ k: 'crowned', w: 6, sid: ev.sid, civs: [ev.civ], who: [{ t: 'rec', sid: ev.sid, idx: ev.idx }], text: `${ev.name || 'A new ruler'} came to rule the ${plain(this.civ(ev.civ))}.`, because: ev.because });
      }
      case 'crowned_player':
        return this.add({ k: 'crowned', w: 7, civs: [idOf(ev.civ)], by: ev.pid, text: `${playerName(this.S.game, ev.pid, this.S)} came to rule the ${plain(this.civ(ev.civ))}.` });
      default:
        return null;
    }
  }

  // Why two realms are at war (or how one came to be as it is), as someone
  // in the street would tell it: a line or two, or null.
  whyWar(war, pid) {
    const f = this.last('war', 400, (q) => q.war === war);
    if (!f) return null;
    const back = this.tale([f.id], pid).filter((q) => q !== f && q.k !== 'gather').slice(-2);
    return back.length ? back.map((q) => q.text) : null;
  }

  save() {
    return { list: this.list, next: this.next };
  }

  load(d) {
    this.list = (d && d.list) || [];
    this.next = (d && d.next) || 1;
  }
}
