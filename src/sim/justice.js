// Crime and punishment. Crimes only count when someone sees them. Guards
// try to arrest (or subdue) the culprit instead of killing them; the town's
// leader then hears the guard and the witnesses at the jail and decides what
// can be proven, the fine or jail time, or, for repeat offenders, exile or
// execution.
import { seatPart } from '../game/party.js';
import { GROUND } from '../config.js';
import { B } from '../world/blocks.js';
import { ITEMS } from '../world/items.js';
import { CONTAINER_SIZE } from '../world/loot.js';
import { clamp } from '../util/rng.js';
import { jobTitle } from '../entities/npcgen.js';
import { DAY, ledger, mayorOf, alive, st, setOverride, invAdd } from './econ.js';
import { removeItem, countItem } from '../game/inventory.js';
import { findPath } from '../entities/pathfind.js';
import { lawOn } from './laws.js';
import { innsOf, stayAt } from './inns.js';
import { pidOf } from './saga/refs.js';

export const CRIMES = {
  theft: { label: 'Theft', sev: 'minor', fine: 10 },
  vandalism: { label: 'Vandalism', sev: 'minor', fine: 15 },
  trespass: { label: 'Trespassing', sev: 'minor', fine: 10 },
  brandishing: { label: 'Brandishing a weapon', sev: 'minor', fine: 10 },
  curfew: { label: 'Breaking the curfew', sev: 'minor', fine: 6 },
  poaching: { label: 'Poaching', sev: 'minor', fine: 12 },
  felling: { label: 'Felling a tree in town', sev: 'minor', fine: 10 },
  assault: { label: 'Assault', sev: 'moderate', fine: 40 },
  assault_guard: { label: 'Assaulting a guard', sev: 'moderate', fine: 60 },
  resisting: { label: 'Resisting arrest', sev: 'moderate', fine: 30 },
  jailbreak: { label: 'Escaping jail', sev: 'moderate', fine: 60 },
  // (Round 114) Picking a cell's lock to let someone out (see game/cells.js).
  freeing: { label: 'Freeing a prisoner', sev: 'moderate', fine: 60 },
  murder: { label: 'Murder', sev: 'severe', fine: 250 },
  desertion: { label: 'Desertion', sev: 'severe', fine: 120 },
  // (Round 79) A forged paper, spotted (see saga/resolve.js).
  forgery: { label: 'Forgery', sev: 'moderate', fine: 50 },
  // (Round 154: see deeds.js.)
  bribery: { label: 'Bribery', sev: 'minor', fine: 25 },
  sheltering: { label: 'Hiding someone from the watch', sev: 'minor', fine: 20 },
  // (Round 130) Known for a pirate in a realm whose ships you've sunk, and
  // recognised by its watch: the gallows, or the King's Pardon.
  piracy: { label: 'Piracy on the high seas', sev: 'severe', fine: 300 },
};
export const SEV_RANK = { minor: 1, moderate: 2, severe: 3 };
const HOURLY_RATE = 5; // coins of fine worked off per hour in a cell

const SHOUTS = {
  theft: ['THIEF! Stop, thief!', 'Guards! A thief!', 'Put that back, thief!'],
  vandalism: ['Stop wrecking our town! GUARDS!', 'Vandal! Guards!'],
  trespass: ['Intruder! GUARDS!', 'Get out of our house! Guards!'],
  brandishing: ['Halt! You were warned!'],
  curfew: ['Curfew! You were told to get indoors!'],
  poaching: ['Poacher! That game belongs to the town!', 'Guards! A poacher!'],
  felling: ['Hey! You can\'t cut those down! Guards!', 'Leave our trees alone!'],
  assault: ['Leave them alone! GUARDS!', 'Help! Someone\'s being attacked!', 'GUARDS! Murder!'],
  assault_guard: ['They attacked a guard!', 'Guard down! Help!'],
  resisting: ['They\'re resisting!', 'Get them!'],
  jailbreak: ['The prisoner\'s escaping!', 'Jailbreak! Stop them!'],
  freeing: ['They\'re letting the prisoners out! GUARDS!', 'Jailbreak! Stop them!'],
  murder: ['MURDER! Murder in the streets!', 'They killed them! GUARDS!'],
  desertion: ['Deserter! Seize them!', 'There\'s the one who ran from the war!'],
};

// (Round 139) How many guards a town needs before it can spare one to
// stand at the jail door while someone's in the cell.
export const SENTRY_MIN = 3;

export class Justice {
  constructor(game, sim) {
    this.game = game;
    this.sim = sim;
    this.pending = new Map(); // sid -> [crime]
    this.record = new Map(); // sid -> {minor, moderate, severe, convictions}
    this.exiled = new Set();
    this.jail = null;
    this.resisted = new Set();
    this.haltCd = 0;
    this.checkT = 0;
    this.trespass = null;
    this.brandish = null;
    this.exileWarn = -1;
    this.sightings = new Map(); // sid -> [{t, x, z, who: [idx]}]
    this.repairs = []; // jails to patch up after a breakout
    this.unsolved = []; // crimes nobody saw, waiting to be discovered
    this.vaults = new Map(); // sid -> the evidence chest (see evidenceChest)
  }

  pendingIn(sid) {
    return this.pending.get(sid) || [];
  }

  recordOf(sid) {
    let r = this.record.get(sid);
    if (!r) {
      r = { minor: 0, moderate: 0, severe: 0, convictions: 0 };
      this.record.set(sid, r);
    }
    return r;
  }

  // A killing the town knows of, counted once.
  knownKilling(sid, crime) {
    if (crime.counted) return;
    crime.counted = true;
    const r = this.recordOf(sid);
    r.murders = (r.murders || 0) + 1;
    r.murderDay = this.game.day;
  }

  // How much the town fears you: the killings it knows of, fading a little
  // with every ten days since the last. Two or more and folk run from you
  // (children sooner); see NPC.maybeGreet.
  dreadIn(sid) {
    const r = this.record.get(sid);
    if (!r || !r.murders) return 0;
    const days = Math.max(0, this.game.day - (r.murderDay ?? this.game.day));
    return Math.max(0, r.murders - Math.floor(days / 10));
  }

  notoriety(sid) {
    const r = this.record.get(sid);
    return this.pendingIn(sid).length + (r ? r.convictions * 0.5 + r.severe : 0);
  }

  // ------------------------------------------------------------ crimes
  commit(sid, type, info = {}) {
    const game = this.game;
    const def = CRIMES[type];
    const wits = (info.witnesses || []).filter((n) => n && !n.dead && !n.sleeping);
    const L = this.sim.layoutOf(sid);
    // Circumstantial: people who saw you near the scene around the time.
    const seen = (info.circumstantial || []).filter((i) => L.npcs[i] && alive(L.npcs[i]));
    if (!wits.length && !seen.length && !info.known) return null;
    const s = L.settlement;
    // Taking several things from the same place in one go is one theft.
    if (type === 'theft') {
      const prev = this.sameTheft(this.pending.get(sid) || [], info, game.day * DAY + game.minute, (c) => c.day * DAY + c.minute);
      if (prev) return this.addToTheft(prev, info, wits, L, sid);
    }
    let sev = info.sev || def.sev;
    if (type === 'theft' && (info.value || 0) >= 25) sev = 'moderate';
    const crime = {
      type, sev, desc: info.desc || def.label, victim: info.victim || null, value: info.value || 0, items: info.items || null, owner: info.owner || null,
      witnesses: wits.filter((n) => !n.visit && !n.rec.visitor).map((n) => n.rec.idx), guardSaw: wits.some((n) => n.rec.job === 'guard') || !!info.known, day: game.day, minute: Math.floor(game.minute),
      seen, at: info.at || null, when: info.when ?? null, suspected: !wits.length && !info.known, bid: info.bid ?? undefined,
    };
    const list = this.pending.get(sid) || [];
    list.push(crime);
    this.pending.set(sid, list);
    // (The stories hear of it: a bounty on a killer, a victim's kin.)
    this.sim.saga?.emit('crime', { pid: game.player && game.player.seat ? (game.player.seat.host ? 'host' : String(game.player.seat.id)) : 'host', sid, type, sev, victim: crime.victim, seen: !crime.suspected });
    // A killing people saw: the town knows what you are (see dreadIn).
    if (type === 'murder' && !crime.suspected) this.knownKilling(sid, crime);
    const r = L.econ.recent;
    if (type === 'theft' || type === 'vandalism' || type === 'trespass') r.thefts++;
    else if (type === 'poaching') r.poached = (r.poached || 0) + 1;
    else if (type === 'felling') r.felled = (r.felled || 0) + 1;
    else if (type !== 'curfew') r.violence++;
    const hm = game.minute;
    if (hm >= 1320 || hm < 300) r.night = (r.night || 0) + 1;
    r.calm = 0;
    const hit = { minor: 6, moderate: 12, severe: 25 }[sev];
    for (const w of wits) this.sim.changeRep(w, -hit, 'crime');
    for (const i of seen) this.sim.changeRep({ rec: L.npcs[i], settlement: s }, -Math.ceil(hit / 3));
    if (info.victimNpc && !info.victimNpc.dead) this.sim.changeRep(info.victimNpc, -hit * 2, { why: 'victim', how: type === 'theft' ? 'robbed me' : type === 'assault' || type === 'murder' ? 'attacked me' : 'wronged me' });
    const was = game.isWanted(sid);
    game.wanted.set(sid, Math.max(game.wanted.get(sid) || 0, sev === 'minor' ? 240 : 1e9));
    const shouter = wits.find((n) => n.state === 'routine' || n.rec.job === 'guard') || wits[0];
    if (!info.quiet && shouter) shouter.say(shouter.rng.pick(SHOUTS[type] || SHOUTS.assault), 3.2, '#ff9080');
    if (!was && !info.silent) {
      game.ui.msg(wits.length ? `${def.label} witnessed! You are wanted in ${s.name}.` : info.known ? `${def.label}: you are wanted in ${s.name}.` : `You are suspected of ${lcFirst(describe(crime))} in ${s.name}!`, '#ff5050');
      game.audio?.play('alarm');
    }
    if (wits.length || !info.known) game.alertGuards(sid, game.player, shouter || game.player, true);
    this.sim.areaCache.delete(sid);
    return crime;
  }

  // A crime nobody saw: it will be discovered later, and then the town asks
  // who was seen nearby around that time.
  unseen(sid, info) {
    const now = this.sim.abs;
    if (info.type === 'theft') {
      const prev = this.sameTheft(this.unsolved.filter((u) => u.sid === sid), info, now, (u) => u.t);
      if (prev) {
        prev.value += info.value || 0;
        prev.items = mergeItems(prev.items, info.items);
        prev.desc = theftDesc(prev.desc, prev.items);
        prev.discoverAt = Math.max(prev.discoverAt, now + 10);
        return;
      }
    }
    const delay = info.type === 'murder' ? 8 + Math.random() * 30 : 20 + Math.random() * 70;
    this.unsolved.push({ sid, ...info, t: now, discoverAt: now + delay });
  }

  // A theft from the same owner (or building) within the hour or so.
  sameTheft(list, info, now, when) {
    const key = (o) => (o ? `${o.kind}:${o.id}` : null);
    const k = key(info.owner);
    return list.find((c) => c.type === 'theft' && now - when(c) <= 90 && ((k && key(c.owner) === k) || (info.bid !== undefined && info.bid !== null && c.bid === info.bid))) || null;
  }

  // One more thing taken: added to the same theft (anyone new who saw it
  // counts as a witness to the whole thing).
  addToTheft(c, info, wits, L, sid) {
    const game = this.game;
    c.value += info.value || 0;
    c.items = mergeItems(c.items, info.items);
    c.desc = theftDesc(c.desc, c.items);
    if (c.value >= 25 && c.sev === 'minor') c.sev = 'moderate';
    if (info.bid !== undefined && c.bid === undefined) c.bid = info.bid;
    const fresh = wits.filter((n) => !n.visit && !n.rec.visitor && !c.witnesses.includes(n.rec.idx));
    const hit = { minor: 6, moderate: 12, severe: 25 }[c.sev];
    for (const n of fresh) {
      c.witnesses.push(n.rec.idx);
      this.sim.changeRep(n, -hit);
    }
    if (wits.some((n) => n.rec.job === 'guard')) c.guardSaw = true;
    if (wits.length) c.suspected = false;
    if (fresh.length && !info.quiet) fresh[0].say(fresh[0].rng.pick(['And again!', 'Stop, thief!', 'Put that back!']), 3, '#ff9080');
    game.wanted.set(sid, Math.max(game.wanted.get(sid) || 0, c.sev === 'minor' ? 240 : 1e9));
    if (fresh.length) game.alertGuards(sid, game.player, fresh[0], true);
    this.sim.areaCache.delete(sid);
    void L;
    return c;
  }

  // Remember who saw the player where (checked about once a second).
  recordSightings() {
    const game = this.game;
    const p = game.player;
    if (p.dead) return;
    const now = Math.floor(this.sim.abs);
    for (const [sid, a] of game.active) {
      const b = a.layout.bounds;
      if (p.x < b.x0 - 24 || p.x > b.x1 + 24 || p.z < b.z0 - 20 || p.z > b.z1 + 20) continue;
      const who = this.sim.witnesses(sid, p.x, p.z, 10).filter((n) => !n.visit && !n.hired).map((n) => n.rec.idx);
      if (!who.length) continue;
      const list = this.sightings.get(sid) || [];
      const last = list[list.length - 1];
      if (last && last.t === now && last.x === p.x && last.z === p.z) continue;
      list.push({ t: now, x: p.x, z: p.z, who });
      if (list.length > 300) list.splice(0, list.length - 300);
      this.sightings.set(sid, list);
    }
  }

  // Who saw the player within 12 tiles of (x, z) between t-25 and t+20 minutes.
  suspectsNear(sid, x, z, t, exclude = null) {
    const L = this.sim.layoutOf(sid);
    const seen = new Map();
    for (const s of this.sightings.get(sid) || []) {
      if (s.t < t - 25 || s.t > t + 20) continue;
      if (Math.max(Math.abs(s.x - x), Math.abs(s.z - z)) > 12) continue;
      for (const i of s.who) if (i !== exclude && L.npcs[i] && alive(L.npcs[i]) && !seen.has(i)) seen.set(i, s.t);
    }
    return seen;
  }

  investigate() {
    const now = this.sim.abs;
    for (const u of [...this.unsolved]) {
      if (now < u.discoverAt) continue;
      this.unsolved.splice(this.unsolved.indexOf(u), 1);
      this.solve(u);
    }
  }

  solve(u) {
    const game = this.game;
    const L = this.sim.layoutOf(u.sid);
    const day = game.day;
    const seen = this.suspectsNear(u.sid, u.x, u.z, u.t, u.victimIdx ?? null);
    const what = u.type === 'murder' ? `${u.victim} was found dead` : `The ${u.ownerName || 'owners'} found things missing`;
    if (!seen.size) {
      ledger(L, day, `${what}. Nobody knows who did it.`);
      if (game.active.has(u.sid)) game.ui.msg(`${what} in ${L.settlement.name}. No one suspects you.`, '#c8c8c8');
      return null;
    }
    const names = [...seen.keys()].map((i) => L.npcs[i].name.first);
    const hh = Math.floor((u.t % DAY) / 60);
    const mm = Math.floor(u.t % 60);
    const crime = this.commit(u.sid, u.type, {
      witnesses: [], circumstantial: [...seen.keys()], victim: u.victim, value: u.value, items: u.items, owner: u.owner, desc: u.desc,
      at: u.place || null, when: `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`,
    });
    ledger(L, day, `${what}. ${names.slice(0, 2).join(' and ')} saw ${game.playerName} nearby around then.`);
    if (game.active.has(u.sid)) game.ui.msg(`${what}! ${names.slice(0, 2).join(' and ')} saw you near the scene. The guards want a word.`, '#ff7060');
    return crime;
  }

  // A victim who was the only one to see an attack takes it to the grave.
  forgetVictim(sid, idx) {
    const list = this.pendingIn(sid).filter((c) => !(c.witnesses.length === 1 && c.witnesses[0] === idx && !c.guardSaw && !(c.seen || []).length));
    if (list.length) this.pending.set(sid, list);
    else {
      this.pending.delete(sid);
      this.game.wanted.delete(sid);
    }
  }

  // (Round 140) Pardoned, by the head of the town (or the realm's ruler):
  // the charges dropped, the record wiped clean, an exile lifted, the guards
  // called off, the cell door opened. (What folk saw you do isn't forgotten:
  // see dreadIn.) What was lifted: ['charges', 'wanted', 'exile', 'cell',
  // 'record'], or [] if there was nothing to.
  pardon(sid) {
    const game = this.game;
    const p = game.player;
    const out = [];
    if (this.pendingIn(sid).length) out.push('charges');
    if (game.wanted.has(sid)) out.push('wanted');
    if (this.exiled.has(sid)) out.push('exile');
    const r = this.record.get(sid);
    if (r && (r.convictions || r.minor || r.moderate || r.severe)) out.push('record');
    this.pending.delete(sid);
    game.wanted.delete(sid);
    this.exiled.delete(sid);
    this.resisted.delete(sid);
    this.sightings.delete(sid);
    this.unsolved = this.unsolved.filter((u) => u.sid !== sid);
    if (r) Object.assign(r, { minor: 0, moderate: 0, severe: 0, convictions: 0 });
    // Being led to the cell: the guard lets go of the rope.
    const e = this.escort;
    if (e && e.sid === sid) {
      this.escort = null;
      p.restrained = false;
      if (e.guard && !e.guard.dead) {
        e.guard.calmDown(true);
        e.guard.say?.('A pardon? ...Very well. Off you go.', 3);
      }
      this.returnWeapons(false);
      out.push('cell');
    }
    // In it: let out.
    if (this.jail && this.jail.sid === sid && !this.jail.pow) {
      this.release('pardoned');
      out.push('cell');
    }
    for (const g of game.guardsOf ? game.guardsOf(sid) : []) if (g.threat === p) g.calmDown(true);
    return [...new Set(out)];
  }

  // Crimes lapse for the petty stuff when the guards lose interest.
  forgetMinor(sid) {
    const list = this.pendingIn(sid).filter((c) => SEV_RANK[c.sev] >= 2);
    if (list.length) this.pending.set(sid, list);
    else this.pending.delete(sid);
    this.resisted.delete(sid);
  }

  // ------------------------------------------------------------ arrests
  canHalt(sid) {
    // Murderers caught in the act get no warning; suspects are asked to come along.
    const caught = this.pendingIn(sid).some((c) => c.sev === 'severe' && !c.suspected);
    return this.haltCd <= 0 && !this.jail && !this.escort && !this.resisted.has(sid) && !caught && !this.game.ui.modal && !this.game.player.dead && !this.game.player.restrained;
  }

  halt(guard) {
    const sid = guard.settlement.id;
    this.haltCd = 30;
    for (const g of this.game.guardsOf(sid)) g.haltT = 12;
    this.game.ui.openHalt?.(guard, this.pendingIn(sid));
  }

  // Coming quietly: a guard takes your weapons, ties your hands and leads
  // you to the cell on a rope.
  surrender(sid, guard = null) {
    const game = this.game;
    const L = this.sim.layoutOf(sid);
    const p = game.player;
    const guards = game.guardsOf(sid).filter((g) => !g.sleeping && g.distTo(p) <= 40);
    if (!guard || guard.dead || guard.rec.job !== 'guard') guard = guards.sort((a, b) => a.distTo(p) - b.distTo(p))[0] || null;
    if (!guard || !L.jail || p.dead) return this.imprison(sid, 'surrender');
    for (const n of game.npcs) if (n !== guard && n.threat === p && (n.state === 'fight' || n.state === 'alert' || n.state === 'flee')) n.calmDown(true);
    game.wanted.delete(sid);
    game.stopPlayerActions?.();
    p.sitting = null;
    const returned = this.confiscateStolen(L, sid);
    const weapons = this.confiscateWeapons(sid);
    const spot = this.trialSpots(L, 1)[0];
    this.escort = { sid, guard, goal: { x: spot.x, y: L.jail.y, z: spot.z }, phase: 'walk', t: 0, wait: 0, stepT: 0 };
    p.restrained = true;
    guard.wake?.();
    guard.state = 'escort';
    guard.escortOf = p;
    guard.threat = null;
    guard.path = null;
    guard.releaseSpot();
    // Sat down (or across the room): up, and over to your side first.
    this.guardBeside(guard);
    guard.face(p.x, p.z);
    guard.say(weapons.length ? 'I\'ll take those. Hands out.' : 'Hands out. Come along.', 3);
    game.ui.msg(`${guard.name} ${weapons.length ? `takes your ${listItems(weapons)}, ` : ''}ties your hands and leads you to the jail.`, '#ffb080');
    if (returned) game.ui.msg('Stolen goods were confiscated.', '#ffb080');
    game.audio?.play('select');
  }

  // Weapons (and arrows) are held by the guards until you're released:
  // (Round 139) locked in the evidence chest (see evidenceChest), not
  // carried off somewhere unseen.
  confiscateWeapons(sid) {
    const p = this.game.player;
    const taken = [];
    for (let i = 0; i < p.inv.length; i++) {
      const s = p.inv[i];
      if (!s) continue;
      const d = ITEMS[s.item];
      if (d && (d.kind === 'weapon' || s.item === 'arrow' || s.item === 'bolt')) {
        taken.push({ item: s.item, count: s.count });
        p.inv[i] = null;
      }
    }
    // (And the blade in your off hand.)
    const off = p.equip && p.equip.shield;
    if (off && ITEMS[off] && ITEMS[off].kind === 'weapon') {
      taken.push({ item: off, count: 1, slot: 'shield' });
      p.equip.shield = null;
    }
    const prev = this.held && this.held.sid === sid ? this.held.items : this.held ? (this.stashWeapons(this.sim.layoutOf(this.held.sid)), []) : [];
    if (!taken.length && !prev.length) return taken;
    this.held = { sid, items: [...prev, ...taken] };
    const at = this.lockAway(this.sim.layoutOf(sid), taken);
    if (at) this.held.at = at;
    return taken;
  }

  // (Round 139) Where the guards keep what they take off a prisoner: a
  // chest of the jail's own (not the treasury's, where the jail is in the
  // town hall), else the town hall's, else one set down for it by the
  // cell; under a strongroom lock (see game.chestLocked), and guarded.
  evidenceChest(L, make = true) {
    if (!L || !L.jail || !L.settlement) return null;
    const w = this.game.world;
    const sid = L.settlement.id;
    const at = this.vaults.get(sid);
    if (at && w.regionAt(at.x, at.z) && w.getBlock(at.x, at.y, at.z) === B.chest) return at;
    if (!make) return at || null;
    const jb = L.buildings[L.jail.building];
    if (!jb || !w.regionAt(jb.door.x, jb.door.z)) return null;
    const coffers = new Set((L.treasury || []).map((t) => `${t.x},${t.z}`));
    // (An empty one for choice: not the guards' own stores.)
    const scan = (b, y, empty) => {
      for (let z = b.z0; z <= b.z1; z++) {
        for (let x = b.x0; x <= b.x1; x++) {
          if (w.getBlock(x, y, z) !== B.chest || coffers.has(`${x},${z}`)) continue;
          if (!empty || !w.getContainer(x, y, z).some(Boolean)) return { x, y, z };
        }
      }
      return null;
    };
    const hall = L.buildings.find((b) => b.type === 'townhall' && !b.playerHome);
    const hy = hall ? hall.floorY ?? L.jail.y : 0;
    const v = scan(jb, L.jail.y, true) || this.setEvidenceChest(L) || scan(jb, L.jail.y, false) || (hall && hall !== jb ? scan(hall, hy, true) || scan(hall, hy, false) : null);
    if (v) this.vaults.set(sid, v);
    return v;
  }

  // A chest put down against a wall of the jail, near the cell, out of
  // everyone's way (not the cell, its door, the spot before it, or the
  // way in).
  setEvidenceChest(L) {
    const w = this.game.world;
    const J = L.jail;
    const b = L.buildings[J.building];
    const skip = new Set([...J.cell, J.door, J.front].map((t) => `${t.x},${t.z}`));
    let best = null;
    for (let z = b.z0; z <= b.z1; z++) {
      for (let x = b.x0; x <= b.x1; x++) {
        if (skip.has(`${x},${z}`) || Math.abs(x - b.door.x) + Math.abs(z - b.door.z) <= 2) continue;
        if (w.getBlock(x, J.y, z) !== B.air || w.getBlock(x, J.y + 1, z) !== B.air || !w.canStand(x, J.y, z, true)) continue;
        // (Against a wall: a solid side not the bars of the cell.)
        let walls = 0;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const id = w.getBlock(x + dx, J.y, z + dz);
          if (id !== B.air && id !== B.iron_bars && id !== B.cell_door && !skip.has(`${x + dx},${z + dz}`)) walls++;
        }
        if (!walls) continue;
        const score = walls * 4 - Math.abs(x - J.front.x) - Math.abs(z - J.front.z);
        if (!best || score > best.score) best = { x, z, score };
      }
    }
    if (!best) return null;
    w.setBlock(best.x, J.y, best.z, B.chest, 0);
    // (Empty: nothing in it but what's taken off prisoners.)
    w.putContainer(best.x, J.y, best.z, new Array(CONTAINER_SIZE.chest || 9).fill(null));
    return { x: best.x, y: J.y, z: best.z };
  }

  isEvidence(x, y, z) {
    for (const v of this.vaults.values()) if (v.x === x && v.y === y && v.z === z) return true;
    return false;
  }

  // What's taken goes into the evidence chest, each marked as so (what
  // won't fit the guards keep by them, as before).
  lockAway(L, items) {
    const at = this.evidenceChest(L);
    const slots = at ? this.game.world.getContainer(at.x, at.y, at.z) : null;
    if (!slots) return null;
    for (const it of items) {
      const i = slots.findIndex((s) => !s);
      if (i < 0) break;
      slots[i] = { item: it.item, count: it.count };
      it.locked = true;
    }
    return at;
  }

  // Released: the guards hand your weapons back (out of the evidence
  // chest), unless you killed someone. What's no longer in the chest (you
  // got in and took it, say) isn't given twice.
  returnWeapons(forfeit) {
    const h = this.held;
    if (!h || !h.items.length) {
      this.held = null;
      return;
    }
    const game = this.game;
    const p = game.player;
    this.held = null;
    if (forfeit) {
      game.ui.msg('Your weapons are forfeit: murderers don\'t get them back.', '#ff9060');
      return;
    }
    const slots = h.at && game.world.regionAt(h.at.x, h.at.z) && game.world.getBlock(h.at.x, h.at.y, h.at.z) === B.chest ? game.world.getContainer(h.at.x, h.at.y, h.at.z) : null;
    const back = [];
    for (const it of h.items) {
      if (it.locked) {
        const i = slots ? slots.findIndex((s) => s && s.item === it.item) : -1;
        if (i < 0) continue;
        const n = Math.min(it.count, slots[i].count);
        slots[i].count -= n;
        if (slots[i].count <= 0) slots[i] = null;
        it.count = n;
      }
      back.push(it);
      // (The off-hand blade back where it was, if that hand's still free.)
      if (it.slot === 'shield' && p.equip && !p.equip.shield) {
        p.equip.shield = it.item;
        continue;
      }
      const left = p.give(it.item, it.count);
      if (left) game.spawnDrop(it.item, left, p.x, p.y, p.z, true);
    }
    if (back.length) game.ui.msg(`The guard unlocks the evidence chest and hands back your ${back.map((i) => ITEMS[i.item].name.toLowerCase()).slice(0, 3).join(', ')}.`, '#a0e0a0');
    else game.ui.msg('The guard opens the evidence chest: whatever of yours was in it is gone.', '#ffb080');
  }

  // Escaped: your weapons stay locked in the evidence chest (what the
  // guards kept by them goes in too).
  stashWeapons(L) {
    const h = this.held;
    this.held = null;
    if (!h || !h.items.length || !L || !L.jail) return;
    const loose = h.items.filter((it) => !it.locked);
    const at = loose.length ? this.lockAway(L, loose) : h.at || this.evidenceChest(L, false);
    if (!at) return;
    const b = L.buildings.find((q) => at.x >= q.x0 && at.x <= q.x1 && at.z >= q.z0 && at.z <= q.z1);
    this.game.ui.msg(`Your weapons are locked in the evidence chest${b ? ` in the ${b.name}` : ''}.`, '#ffb080');
  }

  confiscateStolen(L, sid) {
    const p = this.game.player;
    let returned = 0;
    for (const c of this.pendingIn(sid)) {
      if (c.type !== 'theft' || !c.items) continue;
      for (const it of c.items) {
        const n = Math.min(countItem(p.inv, it.item), it.count);
        if (n <= 0) continue;
        removeItem(p.inv, it.item, n);
        returned += n;
        c.found = true;
        this.returnGoods(L, c.owner, it.item, n);
      }
    }
    return returned;
  }

  // The guard steps up beside you (getting up off a bench, or round a
  // table), so the walk to the cells can start.
  guardBeside(g) {
    const game = this.game;
    const p = game.player;
    g.spot = null;
    g.atGoal = false;
    if (g.distTo(p) <= 1 && Math.abs(g.y - p.y) <= 1 && !g.moving) return false;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const x = p.x + dx;
      const z = p.z + dz;
      const y = game.world.findStandY(x, z, p.y);
      if (y < 0 || Math.abs(y - p.y) > 1 || game.occupiedBySolid(x, y, z, g)) continue;
      g.teleport(x, y, z);
      g.face(p.x, p.z);
      return true;
    }
    return false;
  }

  // Each frame of an escort: the guard walks, the prisoner is pulled along.
  updateEscort(dt) {
    const e = this.escort;
    const game = this.game;
    const p = game.player;
    const g = e.guard;
    const L = this.sim.layoutOf(e.sid);
    e.t += dt;
    if (!g || g.dead || g.state !== 'escort' || p.dead) {
      // The guard is gone: the rope goes slack and you're free (and wanted).
      this.escort = null;
      p.restrained = false;
      if (g && !g.dead) g.calmDown(true);
      game.ui.msg('The rope goes slack. You are free... for now.', '#ffe070');
      game.wanted.set(e.sid, Math.max(game.wanted.get(e.sid) || 0, 1e9));
      return;
    }
    // Nobody getting anywhere (the guard boxed in, or the way blocked):
    // the guard comes round to you and tries again; failing that, it's
    // straight to the cells.
    const key = `${g.x},${g.z},${p.x},${p.z}`;
    if (key !== e.lastKey) {
      e.lastKey = key;
      e.still = 0;
    } else e.still = (e.still || 0) + dt;
    if (e.phase === 'walk' && e.still > 5) {
      e.still = 0;
      e.unstuck = (e.unstuck || 0) + 1;
      g.path = null;
      this.guardBeside(g);
      if (e.unstuck >= 3) e.t = 999;
    }
    if (e.t > 90 && e.out) {
      // (Stuck on the way out: out you go anyway.)
      game.teleportPlayer(e.goal.x, e.goal.y, e.goal.z);
      return this.letOut(e);
    }
    if (e.t > 90) {
      // Taking too long (stuck somewhere): march straight to the cell.
      g.calmDown(true);
      this.escort = null;
      p.restrained = false;
      this.imprison(e.sid, 'surrender', true);
      return;
    }
    if (p.moving) return;
    if (e.phase === 'walk') {
      if (Math.abs(g.x - p.x) + Math.abs(g.z - p.z) > 1 && !g.moving) this.pullToward(g.x, g.y, g.z, 1);
      else if (g.moving && Math.abs(g.fx - p.x) + Math.abs(g.fz - p.z) >= 1 && Math.abs(g.x - p.x) + Math.abs(g.z - p.z) > 1) this.pullToward(g.fx, g.fy, g.fz, 0);
    } else if (e.phase === 'enter') {
      const st = L.jail.stand;
      if (p.x === st.x && p.z === st.z) {
        this.escort = null;
        p.restrained = false;
        this.setCellDoor(L, false);
        g.say('In you go. The hearing will be soon.', 3);
        g.calmDown(true);
        this.jail = { sid: e.sid, phase: 'gather', t: 0, how: 'surrender', party: [], lines: [], li: 0, lt: 0, release: null, cellless: false, floor: this.floorOf(L) };
        this.beginTrial(L);
        game.audio?.play('door');
        return;
      }
      if (!this.pullToward(st.x, L.jail.y, st.z, 0)) {
        e.stuck = (e.stuck || 0) + dt;
        if (e.stuck > 3) game.teleportPlayer(st.x, L.jail.y, st.z);
      }
    }
  }

  // Take one step of the prisoner toward (x, z); false if no way.
  pullToward(x, y, z, near) {
    const game = this.game;
    const p = game.player;
    if (Math.max(Math.abs(x - p.x), Math.abs(z - p.z)) <= near && Math.abs(x - p.x) + Math.abs(z - p.z) <= Math.max(1, near)) return true;
    const path = findPath(game.world, p.x, p.y, p.z, x, y, z, { maxNodes: 400, near, partial: true });
    if (!path || !path.length) return false;
    const [nx, ny, nz] = path[0];
    // (Anyone in the way is pushed aside by the guard's rope.)
    const blocker = game.occupiedBySolid(nx, ny, nz, p);
    if (blocker && !(blocker.kind === 'npc' && (!this.escort || blocker !== this.escort.guard) && game.shove(blocker, p, this.escort ? { x: this.escort.guard.x, z: this.escort.guard.z } : null))) return false;
    const w = game.world;
    if (w.getBlock(nx, ny, nz) === B.door && !w.getState(nx, ny, nz)) game.setDoor(nx, ny, nz, true);
    p.face(nx, nz);
    p.startMove(nx, ny, nz, 0.26);
    game.onPlayerStep(nx, ny, nz, w.isWaterAt(nx, ny, nz));
    return true;
  }

  // The guard reached the jail: open the cell and put the prisoner in.
  escortArrived() {
    const e = this.escort;
    if (!e || e.phase !== 'walk') return;
    // (Round 83) Walked out of town after curfew: let go there.
    if (e.out) return this.letOut(e);
    const L = this.sim.layoutOf(e.sid);
    e.phase = 'enter';
    e.t = Math.min(e.t, 100);
    this.setCellDoor(L, true);
    this.makeRoom(L);
    this.game.audio?.play('door');
  }

  // (Round 128) The town's one cell wanted for you: whoever of its own is
  // in there doing time is let out early (their time counted served), and
  // stood outside it, so you're never put in on top of them.
  makeRoom(L) {
    const J = L.jail;
    if (!J) return 0;
    const game = this.game;
    let n0 = 0;
    for (const r of L.npcs) {
      const n = r.ent;
      if (!n || n.dead || !['jailed', 'toCell'].includes(n.state)) continue;
      const lf = r.life || {};
      lf.held = false;
      this.sim.society.release(L, r);
      // (Out of the cell, onto open floor by its door: not on anyone.)
      const spot = this.freeNear(L, J.front, [...J.cell, J.door]);
      if (spot) n.teleport(spot.x, J.y, spot.z);
      n.bedTile = null;
      ledger(L, game.day, `${r.name.first} ${r.name.last} was let out of the cell early, to make room.`);
      n0++;
    }
    return n0;
  }

  // An open tile near `from` (not one of `not`), for someone to stand on.
  freeNear(L, from, not = []) {
    const w = this.game.world;
    const skip = new Set(not.map((t) => `${t.x},${t.z}`));
    const y = L.jail.y;
    for (let r = 0; r <= 4; r++) {
      for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          const x = from.x + dx;
          const z = from.z + dz;
          if (skip.has(`${x},${z}`) || !w.canStand(x, y, z)) continue;
          if (this.game.occupiedBySolid(x, y, z, null) || this.game.npcAt?.(x, y, z)) continue;
          return { x, z };
        }
      }
    }
    return null;
  }

  // (Round 83) Out past the edge of town: the rope off, and back in the
  // morning (back in before then, and it's the cells).
  letOut(e) {
    const game = this.game;
    const p = game.player;
    const g = e.guard;
    this.escort = null;
    p.restrained = false;
    const now = this.sim.abs;
    const m = now % DAY;
    // (Till six in the morning.)
    this.curfewOut = { sid: e.sid, until: now - m + (m >= 360 ? DAY : 0) + 360 };
    this.curfewT = null;
    if (g && !g.dead) {
      g.face(p.x, p.z);
      g.say(g.rng.pick(['There. Come back in the daylight, and welcome.', 'Off you go. Gates are open from six.', 'Morning\'s soon enough. Don\'t let me see you before then.']), 3.5);
      g.calmDown(true);
    }
    game.ui.msg('The guard unties you outside the town. Come back after six in the morning (back in tonight, and it\'s the cells).', '#ffe070', true);
  }

  resist(sid, guard) {
    this.resisted.add(sid);
    for (const g of this.game.guardsOf(sid)) g.haltT = 0;
    this.commit(sid, 'resisting', { witnesses: this.game.guardsOf(sid).filter((g) => g.distTo(this.game.player) <= 10), quiet: true });
    if (guard) guard.say('Then we do this the hard way!', 3, '#ff9080');
  }

  // The player dropped to 0 HP at the hands of the town: they wake up in jail.
  knockout(sid) {
    const p = this.game.player;
    p.hp = 1;
    this.imprison(sid, 'knockout');
  }

  imprison(sid, how, quick = false) {
    const game = this.game;
    const L = this.sim.layoutOf(sid);
    const p = game.player;
    for (const n of game.npcs) if (n.threat === p && (n.state === 'fight' || n.state === 'alert' || n.state === 'flee')) n.calmDown(true);
    game.wanted.delete(sid);
    game.stopPlayerActions?.();
    p.restrained = false;
    // Stolen goods are returned; weapons are held until release.
    const returned = this.confiscateStolen(L, sid);
    const weapons = this.confiscateWeapons(sid);
    if (!quick) game.advanceTime(how === 'knockout' ? 90 : 20);
    const jail = L.jail;
    if (jail) {
      this.makeRoom(L);
      game.teleportPlayer(jail.stand.x, jail.y, jail.stand.z);
      this.setCellDoor(L, false);
    } else {
      const pl = L.plaza;
      game.teleportPlayer(pl.cx + 1, GROUND, pl.cz + 1);
    }
    if (how === 'knockout') p.hp = Math.max(p.hp, 6);
    this.jail = { sid, phase: 'gather', t: 0, how, party: [], lines: [], li: 0, lt: 0, release: null, cellless: !jail, floor: jail ? this.floorOf(L) : null };
    if (!quick) game.ui.showKnockout?.(how, L.settlement.name, returned, weapons.length);
    this.beginTrial(L);
  }

  // Open or shut the cell. (The bars above the door let you walk under.)
  setCellDoor(L, open) {
    const j = L.jail;
    if (!j) return;
    const w = this.game.world;
    const ops = [[j.door.x, j.y, j.door.z, open ? B.cell_door_open : B.cell_door, 0]];
    if (!w.regionAt(j.door.x, j.door.z) || w.getBlock(j.door.x, j.y + 1, j.door.z) === B.iron_bars) ops.push([j.door.x, j.y + 1, j.door.z, B.cell_door_top, 0]);
    this.sim.setBlocks(ops);
  }

  // Where the hearing's party stands: separate tiles near the cell door,
  // leaving the way out of the cell clear.
  trialSpots(L, n) {
    const jail = L.jail;
    const w = this.game.world;
    if (!jail) return [...Array(n)].map((_, i) => ({ x: L.plaza.cx - 2 + i * 2, z: L.plaza.cz + 3 }));
    const b = L.buildings[jail.building];
    const key = (x, z) => x * 100000 + z;
    const skip = new Set([...jail.cell, jail.door, jail.front].map((t) => key(t.x, t.z)));
    const seen = new Set([key(jail.front.x, jail.front.z)]);
    const q = [jail.front];
    const out = [];
    while (q.length && out.length < n && seen.size < 300) {
      const t = q.shift();
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = t.x + dx;
        const z = t.z + dz;
        const k = key(x, z);
        if (seen.has(k)) continue;
        seen.add(k);
        const inside = x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1;
        const nearDoor = Math.abs(x - b.door.x) + Math.abs(z - b.door.z) <= 3;
        if (!inside && !nearDoor) continue;
        if (!w.canStand(x, jail.y, z, true)) continue;
        q.push({ x, z });
        const id = w.getBlock(x, jail.y, z);
        if (!skip.has(k) && id !== B.door && !(x === b.door.x && z === b.door.z)) out.push({ x, z });
      }
    }
    while (out.length < n) out.push({ x: b.outside.x + out.length, z: b.outside.z });
    return out;
  }

  returnGoods(L, owner, item, n) {
    const e = L.econ;
    if (owner && owner.kind === 'house' && e.pantry[owner.id]) st.add(e.pantry[owner.id], item, n);
    else if (owner && owner.kind === 'biz' && item === 'coin' && L.treasury && L.treasury.some((t) => t.building === owner.id)) e.treasury += n;
    else if (owner && owner.kind === 'biz' && e.biz[owner.id]) st.add(e.biz[owner.id].store, item, n);
    else if (owner && owner.kind === 'rec' && L.npcs[owner.id]) invAdd(L.npcs[owner.id].inv, item, n);
    // (Round 79) The town's own racks: their worth back to the treasury.
    else if (owner && owner.kind === 'town') e.treasury += (ITEMS[item]?.value || 1) * n;
  }

  // The hearing waits for daylight, and for everyone who has to be there
  // to be up; until then the prisoner stays in the cell.
  beginTrial(L) {
    if (this.trialReady(L)) {
      this.jail.phase = 'gather';
      this.jail.t = 0;
      this.summon(L);
      return;
    }
    this.jail.phase = 'night';
    this.jail.t = 0;
    this.game.ui.msg('You are locked in the cell for the night. The hearing will be held in the morning.', '#e8c080');
  }

  trialReady(L) {
    const m = this.game.minute;
    if (m < 420 || m >= 1260) return false;
    // Past mid-morning nobody lies in any longer.
    if (m >= 600) return true;
    return this.partyOf(L).party.every((r) => !r.ent || r.ent.dead || !r.ent.sleeping);
  }

  partyOf(L) {
    const sid = L.settlement.id;
    const ok = (r) => r && alive(r) && !r.away && !r.visitor;
    const judge = mayorOf(L) && !mayorOf(L).away ? mayorOf(L) : L.npcs.find((r) => ok(r) && r.job === 'guard') || [...L.npcs].filter((r) => ok(r) && r.age !== 'child').sort((a, b) => (b.age === 'elder') - (a.age === 'elder'))[0];
    const guard = L.npcs.find((r) => ok(r) && r.job === 'guard' && r !== judge);
    const wit = [];
    for (const c of this.pendingIn(sid)) {
      for (const i of [...c.witnesses, ...(c.seen || [])]) {
        const r = L.npcs[i];
        if (ok(r) && r !== judge && r !== guard && !wit.includes(r) && r.job !== 'guard') wit.push(r);
      }
    }
    const party = [judge, guard, ...wit.slice(0, 3)].filter(Boolean);
    return { judge, guard, wit, party };
  }

  // Leader, a guard and the witnesses come to the jail.
  summon(L) {
    const j = this.jail;
    const { judge, guard, wit, party } = this.partyOf(L);
    j.judge = judge ? judge.idx : null;
    j.guard = guard ? guard.idx : null;
    j.witnesses = wit.slice(0, 3).map((r) => r.idx);
    j.party = party.map((r) => r.idx);
    const now = this.sim.abs;
    const spots = this.trialSpots(L, party.length);
    party.forEach((r, i) => {
      setOverride(r, now, now + 300, 'trial', { target: spots[i], place: 'jail' });
      if (r.ent && !r.ent.dead) {
        r.ent.wake();
        r.ent.activity = null;
      }
    });
  }

  script(L) {
    const j = this.jail;
    const sid = L.settlement.id;
    const npc = (i) => (i === null || i === undefined ? null : L.npcs[i]);
    const judge = npc(j.judge);
    const guard = npc(j.guard);
    const crimes = this.pendingIn(sid);
    const worst = [...crimes].sort((a, b) => SEV_RANK[b.sev] - SEV_RANK[a.sev])[0];
    const lines = [];
    const say = (r, text) => lines.push({ idx: r ? r.idx : null, text });
    say(judge, j.how === 'surrender' ? 'You gave yourself up. That counts for something.' : 'Well now. What have we here?');
    if (guard) say(guard, worst ? `We brought them in for ${lcFirst(describe(worst))}.` : 'Caught them causing trouble.');
    for (const i of j.witnesses) {
      const w = npc(i);
      const c = crimes.find((q) => q.witnesses.includes(i));
      if (!w || !c) continue;
      say(judge, `${w.name.first}, you saw what happened?`);
      say(w, testimony(c));
    }
    // Nobody saw the deed itself: put together who was where, and when.
    for (const c of crimes.filter((q) => q.suspected)) {
      const seen = (c.seen || []).map((i) => npc(i)).filter((r) => r && alive(r));
      say(judge, `No one saw ${c.type === 'murder' ? 'the killing' : 'the theft'} itself. So who was near when ${c.type === 'murder' ? `${(c.victim || 'the victim').split(' ')[0]} died` : 'the goods went missing'}?`);
      for (const r of seen.slice(0, 2)) {
        say(judge, `${r.name.first}?`);
        say(r, `I saw them right near there, ${c.when ? `around ${c.when}` : 'about that time'}.`);
      }
      if (c.found && guard) say(guard, `And the stolen goods were in their pack when we took them in.`);
      const score = seen.length + (c.found ? 2 : 0);
      say(judge, score >= 2 ? 'Put together, that is hard to explain away.' : 'One sighting alone proves nothing.');
    }
    say(judge, 'I have heard enough.');
    return lines;
  }

  // Anyone playing held in the jail of town `sid` just now (with others
  // in the world, any of you)?
  jailedIn(sid) {
    const game = this.game;
    if (!game.seats || game.seats.length < 2) return !!(this.jail && this.jail.sid === sid);
    return game.seats.some((s) => {
      const j = seatPart(game, s, 'j', 'jail');
      return !!(j && j.sid === sid);
    });
  }

  update(dt) {
    this.haltCd -= dt;
    if (this.pendingEscort !== null && this.pendingEscort !== undefined && this.game.active.has(this.pendingEscort)) {
      const sid = this.pendingEscort;
      this.pendingEscort = null;
      this.imprison(sid, 'surrender', true);
    }
    if (this.escort) this.updateEscort(dt);
    if (this.jail) this.updateJail(dt);
    this.checkT -= dt;
    if (this.checkT <= 0) {
      this.checkT = 1;
      this.recordSightings();
      this.investigate();
      this.updateRepairs();
      this.patrol();
      this.postSentries();
    }
  }

  // (Round 139) A town with guards enough (SENTRY_MIN and more) puts one
  // on the jail's door while there's anyone in its cell: you, another
  // player, or one of its own doing time. Stood just outside, to one side
  // of the door, facing the street; called off once the cell's empty.
  postSentries() {
    const game = this.game;
    const now = this.sim.abs;
    for (const [sid, a] of game.active) {
      const L = a.layout;
      if (!L || !L.jail) continue;
      const on = L.npcs.find((r) => r.override && r.override.act === 'watch' && r.override.post);
      const held = this.prisonerIn(L);
      const guards = held ? game.guardsOf(sid).filter((g) => !g.sleeping && g.state !== 'escort' && !g.rec.away) : [];
      if (!held || guards.length < SENTRY_MIN) {
        if (on) on.override = null;
        if (on && on.ent && on.ent.act === 'watch') on.ent.activity = null;
        continue;
      }
      const post = this.sentryPost(L);
      if (!post) continue;
      let g = on && on.ent && !on.ent.dead ? on.ent : null;
      if (!g) {
        // (Whoever's nearest and free: not the one at the cell for a
        // hearing, or patching it up.)
        const free = guards.filter((n) => !(n.rec.override && n.rec.override.e > now) && n.state === 'routine');
        g = free.sort((p, q) => Math.abs(p.x - post.x) + Math.abs(p.z - post.z) - Math.abs(q.x - post.x) - Math.abs(q.z - post.z))[0];
        if (!g) continue;
      }
      if (!g.rec.override || !g.rec.override.post || g.rec.override.e - now < 30) {
        setOverride(g.rec, now, now + 120, 'watch', { target: { x: post.x, z: post.z }, place: 'jail', post: true, face: post.face });
        if (g.activity && g.activity.entry.act !== 'watch') g.activity = null;
      }
    }
  }

  // (Round 139) Someone (any player) in a town's cell just now: where a
  // visitor stands to talk to them through the bars (in the jail, before
  // the cell door), and `has(n)`, whether a visitor's in the jail with
  // them (not up against its outside wall). Null if they're not in a cell.
  cellside(p) {
    if (!p || p.dead) return null;
    const px = Math.round(p.x);
    const pz = Math.round(p.z);
    const s = this.game.world.ow.settlementAt(px, pz);
    if (!s || s.condition === 'abandoned') return null;
    const L = this.game.world.getLayout(s);
    const J = L && L.jail;
    if (!J || Math.abs(p.y - J.y) > 1 || !J.cell.some((c) => c.x === px && c.z === pz)) return null;
    const b = L.buildings[J.building];
    // (Within its walls: not stood in its doorway.)
    return { x: J.front.x, y: J.y, z: J.front.z, has: (n) => n.x > b.x0 && n.x < b.x1 && n.z > b.z0 && n.z < b.z1 && Math.abs(n.y - J.y) <= 1 };
  }

  // Is anyone in the cell of the town just now?
  prisonerIn(L) {
    const sid = L.settlement.id;
    if (this.jailedIn(sid) && !(this.jail && this.jail.sid === sid && this.jail.cellless)) return true;
    return L.npcs.some((r) => r.ent && !r.ent.dead && (r.ent.state === 'jailed' || r.ent.state === 'toCell'));
  }

  // Beside the jail's door, outside: a tile to one side of the step, so
  // the way in stays clear; facing out.
  sentryPost(L) {
    const w = this.game.world;
    const b = L.buildings[L.jail.building];
    if (!b || !b.outside || !b.door) return null;
    const ox = Math.sign(b.outside.x - b.door.x);
    const oz = Math.sign(b.outside.z - b.door.z);
    const face = ox > 0 ? 3 : ox < 0 ? 1 : oz > 0 ? 0 : 2;
    for (const s of [1, -1]) {
      const x = b.outside.x + s * Math.abs(oz);
      const z = b.outside.z + s * Math.abs(ox);
      const y = w.findStandY(x, z, L.jail.y);
      if (y >= 0 && Math.abs(y - L.jail.y) <= 1 && !this.game.occupiedBySolid(x, y, z, null)) return { x, z, face };
    }
    return { x: b.outside.x, z: b.outside.z, face };
  }

  updateJail(dt) {
    const j = this.jail;
    const game = this.game;
    const L = this.sim.layoutOf(j.sid);
    j.t += dt;
    if (j.phase === 'night') {
      if (j.t > 2) {
        j.t = 0;
        if (this.trialReady(L)) {
          game.ui.msg('Morning. The hearing is being called.', '#e8c080');
          this.beginTrial(L);
        }
      }
    } else if (j.phase === 'gather') {
      const target = L.jail ? L.jail.front : { x: L.plaza.cx, z: L.plaza.cz + 2 };
      const ents = j.party.map((i) => L.npcs[i]?.ent).filter((e) => e && !e.dead);
      const here = ents.filter((e) => e.atGoal || Math.max(Math.abs(e.x - target.x), Math.abs(e.z - target.z)) <= 2);
      if ((j.t > 2 && here.length === ents.length) || j.t > 50) {
        j.phase = 'hearing';
        j.lines = this.script(L);
        j.li = 0;
        j.lt = 0.5;
      }
    } else if (j.phase === 'hearing') {
      j.lt -= dt;
      if (j.lt <= 0) {
        const line = j.lines[j.li++];
        if (!line) {
          j.phase = 'verdict';
          this.verdictData = this.verdict();
          game.ui.openTrial?.(this.verdictData);
          return;
        }
        const r = line.idx !== null ? L.npcs[line.idx] : null;
        if (r && r.ent && !r.ent.dead) {
          r.ent.say(line.text, 3.2);
          r.ent.face(game.player.x, game.player.z);
        } else game.ui.msg(`${r ? r.name.first : 'Someone'}: "${line.text}"`, '#e8e0c0');
        j.lt = Math.min(4, 1.6 + line.text.length * 0.045);
      }
    } else if (j.phase === 'verdict') {
      if (!game.ui.find?.('trial') && game.ui.openTrial) game.ui.openTrial(this.verdictData);
    } else if (j.phase === 'serving') {
      if (this.sim.abs >= j.release) this.release('served');
    }
    // Leaving the cell without being released is an escape.
    if (j && this.jail === j && !j.cellless && L.jail && j.phase !== 'free') {
      const p = game.player;
      const inCell = L.jail.cell.some((c) => c.x === p.x && c.z === p.z);
      if (!inCell && !p.moving) this.escape(L);
    }
  }

  verdict() {
    const j = this.jail;
    const L = this.sim.layoutOf(j.sid);
    const s = L.settlement;
    const judge = j.judge !== null ? L.npcs[j.judge] : null;
    const crimes = this.pendingIn(j.sid);
    const charges = crimes.map((c) => {
      const names = c.witnesses.map((i) => L.npcs[i]).filter((r) => r && alive(r)).map((r) => `${r.name.first} ${r.name.last}`);
      const seenNames = (c.seen || []).map((i) => L.npcs[i]).filter((r) => r && alive(r)).map((r) => `${r.name.first} ${r.name.last}`);
      const direct = c.guardSaw || names.length > 0;
      const score = seenNames.length + (c.found ? 2 : 0);
      const proven = direct || score >= 2;
      return { ...c, text: describe(c), names, seenNames, proven, circumstantial: !direct && seenNames.length > 0 };
    });
    const proven = charges.filter((c) => c.proven);
    // A guard on trial is a disgrace to the watch, whatever the verdict.
    const stripped = this.sim.careers.isGuard(j.sid) ? this.sim.careers.stripGuard('held on trial') : null;
    const rec = this.recordOf(j.sid);
    const prior = rec.moderate + rec.severe;
    const seriousNow = proven.filter((c) => SEV_RANK[c.sev] >= 2).length;
    const severeNow = proven.some((c) => c.sev === 'severe');
    const harsh = (s.civ && s.civ.values.includes('martial')) || (judge && judge.personality.temper > 0.55);
    let sentence = 'fine';
    if (seriousNow && prior + seriousNow >= 3) sentence = severeNow && (harsh || rec.severe >= 1) ? 'death' : 'exile';
    else if (severeNow && rec.severe >= 1) sentence = 'death';
    // (Round 130) Piracy proven: the gallows (unless they'll take the
    // King's Pardon).
    const piracy = proven.some((c) => c.type === 'piracy');
    if (piracy) sentence = 'death';
    const e = L.econ;
    let fine = 0;
    for (const c of proven) fine += CRIMES[c.type].fine + (c.type === 'theft' ? c.value * 2 : 0);
    const mercy = judge ? 1.15 - judge.personality.kindness * 0.3 : 1;
    // (Iron law: dearer fines; clemency: shorter terms.)
    const T = this.sim.tech;
    fine = Math.round(fine * e.fineScale * mercy * (this.sim.isCitizen(j.sid) ? 0.9 : 1) * (j.how === 'surrender' ? 0.85 : 1) * (T && T.has(s, 'ironlaw') ? 1.5 : 1));
    const coins = countItem(this.game.player.inv, 'coin');
    const hours = clamp(Math.ceil((fine / HOURLY_RATE) * (T && T.has(s, 'clemency') ? 0.5 : 1)), 2, 72);
    return {
      sid: j.sid, town: s.name, judgeName: judge ? `${judge.name.first} ${judge.name.last}` : 'The council', judgeTitle: judge ? jobTitle(judge, s) : 'Council',
      charges, proven, fine, hours, coins, canPay: coins >= fine, sentence, citizen: this.sim.isCitizen(j.sid), pleaded: false, prior,
      fineScale: e.fineScale, weapons: this.held && this.held.items.length ? (proven.some((c) => c.type === 'murder') ? 'forfeit' : 'returned') : null,
      stripped, piracy, civ: s.civ ? s.civ.id : null,
    };
  }

  // Player's choice in the trial window: 'pay' | 'serve' | 'plead' | 'accept' | 'free'.
  resolve(choice) {
    const v = this.verdictData;
    const j = this.jail;
    if (!v || !j) return null;
    const game = this.game;
    const L = this.sim.layoutOf(v.sid);
    const judge = j.judge !== null ? L.npcs[j.judge] : null;
    if (choice === 'plead') {
      if (v.pleaded) return v;
      v.pleaded = true;
      const op = judge && judge.ent ? this.sim.opinion(judge.ent) : 0;
      const chance = 0.25 + (judge ? judge.personality.kindness * 0.4 : 0.2) + op / 200;
      if (Math.random() < chance) {
        v.fine = Math.round(v.fine * 0.7);
        v.hours = clamp(Math.ceil(v.fine / HOURLY_RATE), 1, 72);
        v.canPay = v.coins >= v.fine;
        v.mercy = true;
        if (v.sentence === 'death') v.sentence = 'exile';
      } else {
        v.mercy = false;
        if (judge && judge.ent) this.sim.changeRep(judge.ent, -4);
      }
      return v;
    }
    // (Round 130) The King's Pardon: the brethren renounced, the noose off.
    if (choice === 'pardon' && v.piracy) {
      this.pending.delete(v.sid);
      game.sim.havens?.pardon(game.player, v.civ);
      ledger(L, game.day, `${game.playerName}, a pirate, took the King's Pardon and swore off the sea.`);
      game.ui.msg('You take the King\'s Pardon: the noose is lifted, and your name struck from the realm\'s bills. The brethren will call you turncoat.', '#ffe070');
      return this.release('paid');
    }
    this.convict(L, v);
    if (!v.proven.length || choice === 'free') return this.release('acquitted');
    if (v.sentence === 'exile') return this.exile(L, v);
    if (v.sentence === 'death') return this.execute(L, v);
    if (choice === 'pay' && v.canPay) {
      removeItem(game.player.inv, 'coin', v.fine);
      L.econ.treasury += v.fine;
      ledger(L, game.day, `${game.playerName} paid a fine of ¤${v.fine} (${v.proven.map((c) => CRIMES[c.type].label.toLowerCase()).join(', ')}).`);
      return this.release('paid');
    }
    j.phase = 'serving';
    j.release = this.sim.abs + v.hours * 60;
    ledger(L, game.day, `${game.playerName} was jailed for ${v.hours} hours (${v.proven.map((c) => CRIMES[c.type].label.toLowerCase()).join(', ')}).`);
    game.ui.msg(`Sentenced to ${v.hours} hours in the cell. Sleep on the cot to pass the time.`, '#ffb080');
    this.dismissParty(L);
    return v;
  }

  convict(L, v) {
    this.forfeit = v.proven.some((c) => c.type === 'murder');
    const rec = this.recordOf(v.sid);
    for (const c of v.proven) {
      rec[c.sev]++;
      rec.convictions++;
      // (Proved at the hearing: now they know.)
      if (c.type === 'murder') this.knownKilling(v.sid, c);
    }
    this.pending.delete(v.sid);
    this.resisted.delete(v.sid);
    if (v.proven.length && this.sim.isCitizen(v.sid)) this.sim.revoke('convicted of a crime');
    // Answered for desertion here: the charge is dropped across the realm.
    if (v.proven.some((c) => c.type === 'desertion')) this.sim.war.pardonDesertion(L.settlement.civ);
    if (v.proven.length) this.sim.careers.onConviction(v.sid);
    for (const c of v.proven) {
      // Victims and witnesses feel a little better once justice is done.
      for (const i of c.witnesses) if (L.npcs[i] && L.npcs[i].ent) this.sim.changeRep(L.npcs[i].ent, 2);
    }
  }

  dismissParty(L) {
    const j = this.jail;
    for (const i of (j && j.party) || []) {
      const r = L.npcs[i];
      if (r && r.override && r.override.act === 'trial') r.override = null;
    }
  }

  release(why) {
    const j = this.jail;
    if (!j) return null;
    const game = this.game;
    const L = this.sim.layoutOf(j.sid);
    this.dismissParty(L);
    this.setCellDoor(L, true);
    const guard = j.guard !== null && j.guard !== undefined ? L.npcs[j.guard] : null;
    if (guard && guard.ent && !guard.ent.dead) guard.ent.say(why === 'acquitted' ? 'Off you go, then.' : why === 'pardoned' ? 'Pardoned, eh? Friends in high places. Out you go.' : 'You\'re free to go. Behave yourself.', 3);
    this.returnWeapons(this.forfeit);
    this.forfeit = false;
    // A prisoner of war: let go, traded back, or freed by the peace.
    if (j.pow) {
      game.ui.msg(why === 'peace' ? 'Peace is made, and the prisoners are let go: you are free.' : why === 'exchanged' ? 'You\'re traded back for one of theirs. You are free.' : 'They\'ve no more use for you: the cell door opens. You are free.', '#80e070');
      this.jail = null;
      return { released: true };
    }
    game.ui.msg(why === 'acquitted' ? 'Nothing could be proven. You are free to go.' : why === 'paid' ? 'Fine paid. You are free to go.' : why === 'pardoned' ? 'Pardoned: the cell door opens. You are free.' : 'Your time is served. You are free.', '#80e070');
    this.jail = null;
    return { released: true };
  }

  // Breaking out: an empty cell doesn't lie, so the town knows. Guards who
  // spot you will try to arrest you, and the jail gets patched up.
  escape(L) {
    const j = this.jail;
    const p = this.game.player;
    this.dismissParty(L);
    this.jail = null;
    this.stashWeapons(L);
    this.game.ui.msg('You broke out of jail! The guards will be looking for you.', '#ffb080');
    const wits = this.sim.witnesses(j.sid, p.x, p.z, 9);
    this.commit(j.sid, 'jailbreak', { witnesses: wits, known: true });
    this.repairs.push({ sid: j.sid, at: this.sim.abs + 20, floor: j.floor || null });
    ledger(L, this.game.day, `${this.game.playerName} broke out of the jail.`);
  }

  // The blocks that make up a jail cell, and which are missing.
  jailDamage(L, rep) {
    const jl = L.jail;
    if (!jl || !jl.blocks) return [];
    const w = this.game.world;
    const want = [...jl.blocks, ...(rep && rep.floor ? rep.floor : [])];
    return want.filter(([x, y, z, id]) => w.regionAt(x, z) && w.getBlock(x, y, z) !== id);
  }

  // A guard goes to fix the jail after a breakout.
  updateRepairs() {
    if (!this.repairs.length) return;
    const game = this.game;
    const now = this.sim.abs;
    this.repairs = this.repairs.filter((r) => {
      if (now < r.at) return true;
      const L = this.sim.layoutOf(r.sid);
      if (!L || !L.jail) return false;
      const a = game.active.get(r.sid);
      const missing = this.jailDamage(L, r);
      if (!a) {
        // Nobody to watch: the town just fixes it.
        this.sim.setBlocks(L.jail.blocks.map((b) => [...b]));
        return false;
      }
      if (!missing.length) return false;
      if (r.guard && L.npcs[r.guard] && L.npcs[r.guard].override && L.npcs[r.guard].override.act === 'repair') return true;
      const guards = game.guardsOf(r.sid).filter((g) => g.state === 'routine' && !g.sleeping && !g.hired);
      if (!guards.length) return now < r.at + 600;
      const f = L.jail.front;
      guards.sort((p, q) => Math.hypot(p.x - f.x, p.z - f.z) - Math.hypot(q.x - f.x, q.z - f.z));
      const g = guards[0];
      setOverride(g.rec, now, now + 180, 'repair', { target: { x: f.x, z: f.z }, place: 'jail', sid: r.sid });
      g.activity = null;
      r.guard = g.rec.idx;
      return true;
    });
  }

  exile(L, v) {
    const game = this.game;
    const s = L.settlement;
    this.exiled.add(s.id);
    ledger(L, game.day, `${game.playerName} was banished from ${s.name} by ${v.judgeName}.`);
    this.dismissParty(L);
    this.jail = null;
    // Escorted out of town, well clear of it (and of its guards' sight),
    // and the guards called off.
    game.advanceTime(30);
    const spot = exileSpot(game, L);
    game.teleportPlayer(spot.x, GROUND, spot.z);
    for (const g of game.guardsOf(s.id)) if (g.threat === game.player || g.state === 'fight') g.calmDown(true);
    this.returnWeapons(v.proven.some((c) => c.type === 'murder'));
    game.ui.msg(`You have been EXILED from ${s.name}. Its guards will attack you on sight.`, '#ff5050');
    game.ui.showKnockout?.('exile', s.name, 0);
    return { exiled: true };
  }

  execute(L, v) {
    const game = this.game;
    this.dismissParty(L);
    this.jail = null;
    this.held = null;
    ledger(L, game.day, v.piracy ? `${game.playerName}, the pirate, was hanged at the harbour mouth by order of ${v.judgeName}.` : `${game.playerName} was executed by order of ${v.judgeName}.`);
    if (v.piracy) game.sim.havens?.hanged(game.player, v.civ);
    game.executePlayer(v.piracy ? `the hangman of ${L.settlement.name}` : `the executioner of ${L.settlement.name}`);
    return { executed: true };
  }

  // ------------------------------------------------------------ patrols
  // Laws that are checked as you walk around: trespassing in homes at night,
  // weapons bans, and exile.
  patrol() {
    const game = this.game;
    const p = game.player;
    const s = game.currentSettlement;
    if (!s || !game.active.has(s.id) || p.dead || this.jail) return;
    const a = game.active.get(s.id);
    const L = a.layout;
    if (this.exiled.has(s.id)) {
      if (this.exileWarn !== s.id) {
        this.exileWarn = s.id;
        game.ui.msg(`You are exiled from ${s.name}! The guards will attack.`, '#ff5050');
      }
      for (const g of game.guardsOf(s.id)) if (!g.sleeping && g.distTo(p) <= 16 && g.state !== 'fight') g.engage(p);
      return;
    }
    this.exileWarn = -1;
    const m = game.minute;
    const night = m >= 1320 || m < 330;
    const b = this.game.buildingAtPlayer?.();
    const c = this.sim.citizen;
    const mine = b && c && c.sid === s.id && (b.id === c.home || b.id === c.host) || (!!b && this.sim.deeds.guestIn(s.id, b.id, pidOf(p)));
    // (Round 114: inside its walls, not standing in its doorway: on the
    // threshold after a knock, say, you're not in anyone's house.)
    const within = b && p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1;
    if (night && within && b.residential && !mine) {
      const residents = a.npcs.filter((n) => n.rec.home === b.id && !n.sleeping && !n.dead && n.x >= b.x0 && n.x <= b.x1 && n.z >= b.z0 && n.z <= b.z1);
      if (residents.length) {
        if (!this.trespass || this.trespass.b !== b.id) {
          this.trespass = { b: b.id, t: 0 };
          residents[0].say('Hey! What are you doing in our house? Get out!', 3.5, '#ffb080');
          this.sim.changeRep(residents[0], -5);
        } else if ((this.trespass.t += 1) >= 10 && !this.trespass.done) {
          this.trespass.done = true;
          this.commit(s.id, 'trespass', { witnesses: residents, desc: `Trespassing in the ${b.homeName || 'house'}` });
        }
      }
    } else this.trespass = null;
    const held = p.heldDef();
    // (Round 55) Something coming at you (a beast, a cutthroat): a blade in
    // hand is self-defence, and the watch doesn't say a word about it till
    // you've been clear of them a good five seconds.
    const foe = game.creatures.some((c) => !c.dead && c.hostileNow && Math.hypot(c.x - p.x, c.z - p.z) <= 16)
      || game.npcs.some((n) => !n.dead && (((n.state === 'fight' || n.state === 'warband') && n.threat === p) || n.hostileNow) && Math.hypot(n.x - p.x, n.z - p.z) <= 16);
    this.calmT = foe ? 0 : (this.calmT ?? 99) + 1;
    if (this.calmT < 5) this.brandish = null;
    // Guards of the town may carry arms where others may not.
    // (Not while a scene plays out and you can't do anything about it.)
    const busy = !!(game.cutscene || game.scene);
    if (lawOn(L, 'armsBan') && held && held.kind === 'weapon' && !game.isWanted(s.id) && !this.sim.careers.isGuard(s.id) && !busy && this.calmT >= 5) {
      const guard = a.npcs.find((n) => n.rec.job === 'guard' && !n.sleeping && n.state === 'routine' && n.distTo(p) <= 5);
      if (guard) {
        if (!this.brandish) {
          this.brandish = { t: 0 };
          guard.say(`Put that weapon away! It's the law in ${s.name}.`, 3.5, '#ffe070');
          game.ui.msg(`Weapons are banned in ${s.name}: hold something else (or nothing), or the guard will take you in.`, '#ffe070', true);
        } else if ((this.brandish.t += 1) >= 12 && !this.brandish.done) {
          this.brandish.done = true;
          this.commit(s.id, 'brandishing', { witnesses: [guard] });
        }
      }
    } else if (!held || held.kind !== 'weapon' || this.calmT < 5) this.brandish = null;
    // Out in the streets after curfew (guards on duty and people heading
    // into their own house excepted): a guard on watch who sees you comes
    // over, tells you to get indoors, and fines you if you don't.
    const late = m >= 1320 || m < 300;
    if (lawOn(L, 'curfew') && late) this.curfewWatch(a, L, p, b);
    else this.curfewT = null;
  }

  // (Round 83) Not from round here: no citizen of the town, nobody with a
  // home in it, nor a room let at its tavern.
  outsider(L) {
    const s = L.settlement;
    if (this.sim.isCitizen(s.id)) return false;
    const pid = pidOf(this.game.player);
    const now = this.sim.abs;
    for (const b of innsOf(L)) {
      const st0 = stayAt(L, b, now);
      if (st0 && st0.pid === pid) return false;
    }
    return true;
  }

  // (Round 83) Out after curfew, and you'd rather be walked out of town
  // than arrested: a guard ties your hands and leads you out past its
  // edge on a rope (where you're let go, to come back in the morning).
  leadOut(sid, guard) {
    const game = this.game;
    const L = this.sim.layoutOf(sid);
    const p = game.player;
    if (!guard || guard.dead || !L || p.dead) return this.commit(sid, 'curfew', { witnesses: guard ? [guard] : [] });
    const goal = this.townEdge(L, p);
    game.stopPlayerActions?.();
    p.sitting = null;
    this.escort = { sid, guard, goal, phase: 'walk', t: 0, wait: 0, stepT: 0, out: true };
    p.restrained = true;
    guard.wake?.();
    guard.state = 'escort';
    guard.escortOf = p;
    guard.threat = null;
    guard.path = null;
    guard.releaseSpot();
    guard.curfewHold = 0;
    // (Round 87: they're stood right there, waiting on your answer (see
    // CurfewWindow): led off from where they are, not put beside you.)
    if (guard.distTo(p) > 6) this.guardBeside(guard);
    guard.face(p.x, p.z);
    guard.say('Hands out. This way: and no trouble.', 3);
    game.ui.msg(`${guard.name} ties a rope round your wrists and walks you out of ${L.settlement.name}.`, '#ffb080');
    game.audio?.play('select');
  }

  // Just outside a town, the nearest way out from (p.x, p.z).
  townEdge(L, p) {
    const s = L.settlement;
    const b = s.bounds;
    const w = this.game.world;
    const opts = [{ x: b.x0 - 3, z: p.z }, { x: b.x1 + 3, z: p.z }, { x: p.x, z: b.z0 - 3 }, { x: p.x, z: b.z1 + 3 }];
    opts.sort((a, c) => Math.abs(a.x - p.x) + Math.abs(a.z - p.z) - (Math.abs(c.x - p.x) + Math.abs(c.z - p.z)));
    for (const o of opts) {
      for (let k = 0; k < 8; k++) {
        const x = Math.round(o.x + (o.x === p.x ? k * (k % 2 ? 1 : -1) : 0));
        const z = Math.round(o.z + (o.z === p.z ? k * (k % 2 ? 1 : -1) : 0));
        if (!w.regionAt(x, z)) continue;
        const y = w.findStandY(x, z, p.y);
        if (y > 0 && !w.isWaterAt(x, y, z)) return { x, y, z };
      }
    }
    return { x: b.x0 - 3, y: p.y, z: p.z };
  }

  curfewWatch(a, L, p, b) {
    const game = this.game;
    const s = L.settlement;
    const now = this.sim.abs;
    const onWatch = (n) => n.rec.job === 'guard' && !n.dead && !n.sleeping && (n.state === 'routine' || n.state === 'curfew');
    // The player.
    if (!b && !this.escort && !p.restrained && !this.sim.careers.isGuard(s.id) && !game.isWanted(s.id)) {
      const c = this.curfewT;
      let guard = c && c.guard && onWatch(c.guard) ? c.guard : null;
      if (!guard) guard = this.sim.witnesses(s.id, p.x, p.z, 12).find(onWatch) || null;
      if (guard) {
        const d = guard.distTo(p);
        if (!this.curfewT || this.curfewT.guard !== guard) this.curfewT = { t: 0, guard, warned: false, done: false, stage: 0 };
        const ct = this.curfewT;
        // (Round 83) Someone not from round here (no citizen, no home here,
        // no room at the tavern) is given more of a chance: told to leave
        // town till morning, then told again, more firmly, and only then
        // offered the choice of being walked out on a rope, or arrest.
        // Back again the same night, after being put out: no more chances.
        const away = this.outsider(L);
        const back = this.curfewOut && this.curfewOut.sid === s.id && now < this.curfewOut.until;
        if (back && ct.stage < 2) {
          ct.stage = 2;
          ct.warned = true;
          ct.t = 14;
        }
        // Over to you first (and, once they've warned you, they stay and
        // keep an eye on you till you're indoors).
        if (!ct.done && (d > 3 || ct.warned)) {
          setOverride(guard.rec, now, now + 15, 'watch', { target: { x: p.x, z: p.z }, curfew: true });
          if (guard.activity && guard.activity.entry.act !== 'watch') guard.activity = null;
          else if (guard.goal && Math.abs(guard.goal.x - p.x) + Math.abs(guard.goal.z - p.z) > 2) guard.activity = null;
        }
        const tell = (line, msg, col = '#ffe070') => {
          guard.face(p.x, p.z);
          guard.say(line, 4, col);
          if (msg) game.ui.msg(msg, col, true);
        };
        if (d <= 4 && ct.stage === 0) {
          ct.warned = true;
          ct.stage = 1;
          ct.t = 0;
          // (Round 87) This guard's own memory of warning you (not the
          // watch's: another guard doesn't know): earlier tonight, or on
          // some night before.
          const pid = pidOf(p);
          const night = game.minute < 300 ? (game.day || 0) - 1 : game.day || 0;
          const mem = (guard.rec.curfewWarned ||= {});
          const last = mem[pid];
          mem[pid] = night;
          if (last === night) {
            // (Told already tonight: less patience this time.)
            ct.t = 9;
            tell(guard.rng.pick(['You again? I told you already tonight: get off the streets!', 'Didn\'t I just send you indoors? Go. Now.', 'Back out again? I\'ve warned you once tonight.']), `This guard already warned you tonight: get indoors${away ? ' or out of town' : ''}, quickly.`);
          } else if (last !== undefined) {
            tell(guard.rng.pick([`You again, out after curfew? Same as the other night: ${away ? 'out of town, or into a room' : 'indoors'}.`, 'I remember you. Out past curfew last time too. Indoors with you.', 'Making a habit of this, are we? Curfew. Off the streets.']), `This guard remembers warning you on another night. ${s.name} keeps a curfew: get indoors${away ? ' or leave town till morning' : ''}.`);
          } else if (away) tell(guard.rng.pick(['Evening, stranger. There\'s a curfew here: nobody on the streets after ten. Find a bed, or head out of town and come back by day.', 'You\'re not from here, are you? Curfew\'s on. Off the streets: out of town, or into a room at the tavern.']), `${s.name} keeps a curfew. Get indoors (a room at the tavern), or leave town till morning.`);
          else tell(guard.rng.pick(['It\'s past curfew! Get indoors, or I\'ll have to fine you.', 'Curfew! Off the streets, now.', 'You there! Home with you. It\'s past ten.']), `Curfew in ${s.name}: get indoors, or you'll be fined.`);
        } else if (ct.stage === 1 && (ct.t += 1) >= 18 && d <= 8) {
          ct.stage = 2;
          ct.t = 0;
          if (away) tell(guard.rng.pick(['I said out. I mean it. Leave town, now, and come back in the morning.', 'I won\'t ask again, stranger. Out of town, or into a room. Now.']), 'The guard means it: leave town, or find a room, or they\'ll see you out themselves.', '#ffb080');
          else tell(guard.rng.pick(['Last warning. Indoors. Now.', 'I won\'t tell you again. Home!']), 'Last warning: get indoors.', '#ffb080');
        } else if (ct.stage === 2 && !ct.done && (ct.t += 1) >= 15 && d <= 8) {
          ct.done = true;
          if (guard.rec.override && guard.rec.override.curfew) guard.rec.override = null;
          if (away && !back && !game.ui.modal && game.ui.openCurfew) {
            tell(guard.rng.pick(['Right. You\'re coming with me: I\'ll walk you out myself.', 'That\'s it. Out you go: on a rope, if need be.']), null, '#ffb080');
            guard.curfewHold = 0.6;
            guard.path = null;
            game.ui.openCurfew(guard, s.id);
          } else {
            guard.say(back ? 'I told you not to come back tonight.' : 'I warned you.', 2.5, '#ffb080');
            this.commit(s.id, 'curfew', { witnesses: [guard] });
          }
        }
      }
    } else if (b && this.curfewT) {
      // Indoors: that's all they wanted (and next time is a new warning).
      const g = this.curfewT.guard;
      if (g && g.rec.override && g.rec.override.curfew) {
        g.rec.override = null;
        g.activity = null;
      }
      this.curfewT = null;
    }
    // Townsfolk still out: sent home.
    this.curfewSent ||= new Map();
    for (const g of a.npcs) {
      if (!onWatch(g)) continue;
      for (const n of a.npcs) {
        if (n === g || n.dead || n.sleeping || n.rec.job === 'guard' || n.state !== 'routine' || n.hired) continue;
        if (Math.max(Math.abs(n.x - g.x), Math.abs(n.z - g.z)) > 6 || L.buildings.some((q) => n.x >= q.x0 && n.x <= q.x1 && n.z >= q.z0 && n.z <= q.z1)) continue;
        if ((this.curfewSent.get(n) || -1e9) > now - 60) continue;
        if (!this.sim.canSee(g, n.x, n.z)) continue;
        this.curfewSent.set(n, now);
        g.say(g.rng.pick([`${n.rec.name.first}! Curfew. Home with you.`, 'Off the streets, you. It\'s late.', 'Curfew! Indoors, please.']), 3, '#ffe070');
        n.sayLater?.(n.rng.pick(['Yes, yes, I\'m going.', 'Just on my way home!', 'Sorry, officer.']), 1.4, 2.5);
        n.face(g.x, g.z);
        if (!n.visit && !n.nomad && !n.adventurer && !n.company) {
          setOverride(n.rec, now, now + 120, 'home', {});
          n.activity = null;
        }
        break;
      }
    }
  }

  // ------------------------------------------------------------ save
  serialize() {
    const j = this.jail ? { ...this.jail, lines: [], phase: this.jail.phase === 'serving' || this.jail.phase === 'night' ? this.jail.phase : 'gather', t: 0 } : null;
    return { pending: [...this.pending], record: [...this.record], exiled: [...this.exiled], jail: j, held: this.held, escortSid: this.escort ? this.escort.sid : null, unsolved: this.unsolved, sightings: [...this.sightings], repairs: this.repairs.map((r) => ({ sid: r.sid, at: r.at, floor: r.floor })), vaults: [...this.vaults] };
  }

  load(d) {
    if (!d) return;
    this.pending = new Map(d.pending || []);
    this.record = new Map(d.record || []);
    this.exiled = new Set(d.exiled || []);
    this.jail = d.jail || null;
    this.held = d.held || null;
    this.unsolved = d.unsolved || [];
    this.sightings = new Map(d.sightings || []);
    this.pendingEscort = d.escortSid ?? null;
    this.repairs = d.repairs || [];
    this.vaults = new Map(d.vaults || []);
  }

  // The cell floor as it was when you were locked in (for repairs).
  floorOf(L) {
    const w = this.game.world;
    if (!L || !L.jail) return null;
    return L.jail.cell.filter((t) => w.regionAt(t.x, t.z)).map((t) => [t.x, L.jail.y - 1, t.z, w.getBlock(t.x, L.jail.y - 1, t.z), 0]);
  }
}

// "a wood sword, a hunting bow and 20 arrows"
export function listItems(items) {
  const parts = items.map((w) => `${w.count > 1 ? `${w.count} ` : ''}${ITEMS[w.item].name.toLowerCase()}${w.count > 1 && !/s$/.test(ITEMS[w.item].name) ? 's' : ''}`);
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts[0] || '';
}

export function lcFirst(s) {
  return s ? s[0].toLowerCase() + s.slice(1) : s;
}

export function describe(c) {
  switch (c.type) {
    case 'theft': return c.desc && c.desc !== 'Theft' ? c.desc : `Theft worth ¤${c.value}`;
    case 'assault': return c.victim ? `Assaulting ${c.victim}` : 'Assault';
    case 'assault_guard': return c.victim ? `Assaulting guard ${c.victim}` : 'Assaulting a guard';
    case 'murder': return c.victim ? `The murder of ${c.victim}` : 'Murder';
    default: return c.desc || CRIMES[c.type].label;
  }
}

function testimony(c) {
  switch (c.type) {
    case 'theft': return c.items && c.items.length ? `I saw them take ${c.items.map((i) => `${i.count} ${ITEMS[i.item]?.name || i.item}`).slice(0, 2).join(' and ')}!` : 'I saw them stealing, plain as day!';
    case 'assault': case 'assault_guard': return c.victim ? `They attacked ${c.victim.split(' ')[0]}! Just like that!` : 'They started a fight!';
    case 'murder': return c.victim ? `They killed ${c.victim.split(' ')[0]}! I saw it all...` : 'I saw them kill someone!';
    case 'vandalism': return 'They were smashing up the town!';
    case 'trespass': return 'They crept into a house in the middle of the night!';
    case 'jailbreak': return 'They broke out of this very cell!';
    case 'brandishing': return 'Waving a weapon about after being told not to.';
    case 'curfew': return 'Out in the streets in the dead of night, after curfew, and wouldn\'t go home.';
    case 'poaching': return 'Hunting the town\'s game with no licence!';
    case 'felling': return 'Chopping down the trees right here in town!';
    default: return 'I saw the whole thing.';
  }
}

export { DAY };

// Items taken, with the same things added together.
function mergeItems(a, b) {
  const out = (a || []).map((q) => ({ ...q }));
  for (const q of b || []) {
    const had = out.find((o) => o.item === q.item);
    if (had) had.count += q.count;
    else out.push({ ...q });
  }
  return out;
}

// "Stealing 3 Bread, 2 Apple and more from the Golden Crust".
function theftDesc(desc, items) {
  const from = (desc || '').match(/ from .*$/);
  const what = items.map((t) => `${t.count} ${ITEMS[t.item]?.name || t.item}`);
  return `Stealing ${what.slice(0, 2).join(', ')}${what.length > 2 ? ' and more' : ''}${from ? from[0] : ''}`;
}

// Where the banished are left: out past the town's edge the way its gate
// faces, on and on till they're clear of it (its outskirts too) by more
// than a guard can see.
export const EXILE_CLEAR = 22;
export function exileSpot(game, L) {
  const s = L.settlement;
  const b = s.bounds;
  const rects = [b, ...(s.suburbs || [])];
  const gap = (x, z) => Math.min(...rects.map((r) => Math.max(r.x0 - x, x - r.x1, r.z0 - z, z - r.z1)));
  const cx = (b.x0 + b.x1) / 2;
  const cz = (b.z0 + b.z1) / 2;
  const e = L.entrances[0] || { x: b.x0, z: cz };
  const ow = game.world.ow;
  // Out from the middle through the gate first; failing that, any way out.
  const dirs = [[e.x - cx, e.z - cz], [1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const [ux, uz] of dirs) {
    const n = Math.hypot(ux, uz) || 1;
    for (let d = 4; d < 400; d += 2) {
      const x = Math.round(e.x + (ux / n) * d);
      const z = Math.round(e.z + (uz / n) * d);
      if (gap(x, z) < EXILE_CLEAR || ow.settlementAt(x, z)) continue;
      // (Somewhere to stand: not out in a lake.)
      const c = game.world.terrain.column(x, z, game.world.terrain.context(x, z, x, z), {});
      if (c.water >= 0 && c.h < c.water) continue;
      return { x, z };
    }
  }
  return { x: Math.round(e.x + Math.sign(e.x - cx || 1) * (EXILE_CLEAR + 10)), z: e.z };
}
