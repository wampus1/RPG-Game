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
  // (Round 154) What anyone may do (see ../deeds.js), and the smaller things
  // that smaller stories come of.
  refused: [['refused', 20, 'sid'], ['riot', 20, 'sid'], ['war', 60, 'civ'], ['famine', 25, 'sid']],
  sheltered: [['riot', 15, 'sid'], ['famine', 25, 'sid'], ['raid', 12, 'sid']],
  death: [['blood', 2, 'sid'], ['hanged', 1, 'sid'], ['silenced', 1, 'sid'], ['raid', 3, 'sid'], ['raid_war', 3, 'sid'], ['town_taken', 3, 'sid'], ['battle', 3, 'civ'], ['famine', 20, 'sid']],
  theft: [['famine', 25, 'sid'], ['raid', 12, 'sid'], ['war', 60, 'civ']],
  cause: [['refused', 15, 'sid'], ['riot', 20, 'sid'], ['famine', 25, 'sid'], ['war', 60, 'civ']],
};
LINKS.rising.push(['refused', 20, 'sid']);
LINKS.riot.push(['refused', 15, 'sid']);
LINKS.gather.push(['wed_realm', 90, 'both']);

// (Round 154) And what each kind of story, begun out of how things stand,
// can have come of. (Those that answer something that just happened have
// that; those nothing leads to, like two people falling in love, have none.)
const WHY = {
  fever: [['famine', 30, 'sid'], ['siege', 30, 'sid'], ['town_taken', 30, 'sid'], ['raid_war', 20, 'sid'], ['battle', 15, 'civ'], ['war', 60, 'civ']],
  shortage: [['famine', 30, 'sid'], ['raid', 15, 'sid'], ['raid_war', 20, 'sid'], ['theft', 15, 'sid'], ['war', 60, 'civ']],
  refugees: [['town_taken', 30, 'civ'], ['raid_war', 20, 'civ'], ['famine', 20, 'civ'], ['eruption', 25, null], ['crushed', 25, 'civ']],
  election: [['refused', 25, 'sid'], ['riot', 30, 'sid'], ['secession', 40, 'sid'], ['famine', 30, 'sid'], ['reform', 40, 'sid'], ['bribe', 25, 'sid'], ['cause', 20, 'sid'], ['death', 15, 'sid']],
  strike: [['refused', 25, 'sid'], ['famine', 25, 'sid'], ['broken', 60, 'sid'], ['war', 60, 'civ'], ['cause', 20, 'sid']],
  plea: [['raid', 15, 'sid'], ['raid_war', 20, 'sid'], ['famine', 25, 'sid'], ['war', 60, 'civ']],
  spy: [['war', 60, 'civ'], ['gather', 20, 'civ'], ['shelter', 60, 'civ'], ['secession', 40, 'civ']],
  pow: [['battle', 40, 'civ'], ['war', 200, 'civ']],
  old_soldier: [['war_over', 60, 'civ'], ['battle', 60, 'civ'], ['war', 200, 'civ']],
  homecoming: [['war_over', 40, 'civ'], ['battle', 40, 'civ'], ['town_taken', 40, 'civ']],
  venture: [['theft', 15, 'sid'], ['war_over', 40, 'civ'], ['famine', 30, 'sid'], ['reform', 40, 'sid'], ['crowned', 15, 'civ']],
  moneylender: [['famine', 40, 'sid'], ['raid', 20, 'sid'], ['theft', 15, 'sid'], ['war', 60, 'civ']],
  thief: [['famine', 30, 'sid'], ['theft', 15, 'sid'], ['refused', 15, 'sid']],
  murder: [['hush', 25, 'sid'], ['bribe', 25, 'sid'], ['riot', 20, 'sid']],
  runaway: [['refused', 20, 'sid'], ['famine', 25, 'sid'], ['hanged', 30, 'sid'], ['war', 60, 'civ']],
  smuggle: [['war', 60, 'civ'], ['famine', 30, 'sid'], ['bribe', 25, 'sid']],
  witch_hunt: [['famine', 30, 'sid'], ['death', 12, 'sid'], ['schism', 40, 'sid']],
  haunting: [['hanged', 60, 'sid'], ['blood', 60, 'sid'], ['death', 15, 'sid']],
  bard_song: [['won', 60, 'civ'], ['crushed', 60, 'civ'], ['crowned', 30, 'civ'], ['battle', 40, 'civ'], ['hanged', 60, 'civ']],
  festival: [['war_over', 30, 'civ'], ['crowned', 20, 'civ'], ['reform', 30, 'sid'], ['wed_realm', 30, 'civ']],
  tournament: [['war_over', 30, 'civ'], ['crowned', 20, 'civ']],
  pilgrim: [['schism', 60, 'civ'], ['famine', 30, 'sid'], ['death', 15, 'sid']],
  barn_raising: [['raid', 25, 'sid'], ['raid_war', 25, 'sid'], ['famine', 25, 'sid']],
  hidden_noble: [['deposed', 60, null], ['crowned', 30, 'civ'], ['hall_taken', 60, null], ['crushed', 60, 'civ']],
  lost_traveller: [['war', 60, 'civ'], ['raid', 15, 'sid']],
  missing: [['raid', 15, 'sid'], ['war', 60, 'civ'], ['refused', 15, 'sid']],
  feud: [['hush', 30, 'sid'], ['sheltered', 30, 'sid'], ['death', 15, 'sid'], ['cause', 20, 'sid']],
  honour_duel: [['hush', 30, 'sid'], ['bribe', 30, 'sid'], ['cause', 20, 'sid']],
  vendetta: [['hanged', 60, 'sid'], ['death', 20, 'sid'], ['blood', 60, 'sid']],
  apprentice: [['death', 15, 'sid'], ['war', 60, 'civ']],
  den: [['famine', 25, 'sid'], ['battle', 15, 'civ']],
  // (Round 156)
  invention: [['war', 60, 'civ'], ['famine', 40, 'sid'], ['reform', 40, 'sid']],
  masterpiece: [['war_over', 40, 'civ'], ['battle', 40, 'civ'], ['raid', 20, 'sid']],
  blight: [['raid_war', 25, 'sid'], ['eruption', 40, null], ['raid', 12, 'sid']],
  hard_law: [['refused', 25, 'sid'], ['riot', 30, 'sid'], ['crushed', 60, 'sid'], ['reform', 40, 'sid']],
  price_war: [['famine', 30, 'sid'], ['war_over', 40, 'civ'], ['theft', 15, 'sid']],
};
export const hasCauses = (m) => !!WHY[m];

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

  causeOf(f, links = LINKS[f.k]) {
    for (const [k, days, same] of links || []) {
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

  // What a story of kind `m` in this town came of, if anything did.
  storyOf(m, sid) {
    const s = sid !== null && sid !== undefined ? this.town(sid) : null;
    return s && WHY[m] ? this.causeOf({ sid, civs: s.civ ? [s.civ.id] : [] }, WHY[m]) : null;
  }

  // A smaller thing, that matters only because a story began with it.
  small(ev) {
    const s = ev.sid !== undefined && ev.sid !== null ? this.town(ev.sid) : ev.who && ev.who.sid !== undefined ? this.town(ev.who.sid) : null;
    if (!s) return null;
    const o = { npc_died: ['death', `${ev.name || 'Someone'} of ${s.name} died${ev.cause && ev.cause !== 'old age' ? ` (${ev.cause})` : ''}.`], robbery: ['theft', `There was a robbery in ${s.name}.`], crime: ['theft', `There was trouble with the law in ${s.name}.`], cause_decided: ['cause', `${s.name} settled an argument, and not everyone was happy.`] }[ev.type];
    return o ? this.add({ k: o[0], w: 1, sid: s.id, civs: s.civ ? [s.civ.id] : [], text: o[1], by: ev.byPlayer && ev.by ? ev.by : null }) : null;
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
