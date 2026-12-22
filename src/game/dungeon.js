// Being down in a dungeon (or a Kavorent ruin): its floors made as you
// reach them, in a place apart from the island (see World.inst) while the
// towns carry on above; everything you've done on a floor kept for when
// you're back (chests emptied, gates raised, things killed); the stairs and
// the lifts between floors, a crack in the floor that drops you to the next;
// and its traps and puzzles:
//   loose flagstones that set off arrow slits along the passage;
//   levers that raise iron gates somewhere else on the floor;
//   coffins (a ghoul in some), crumbling walls with rooms behind them;
//   a sealed door that only a sigil opens (its holder's on the floor);
//   three cold braziers in a shrine: light them all;
//   a flooded hall a lever drains;
// and the Kavorent's: emitters firing across a hall in turn, walls of light
// a console's glyph drops (tread the plate that matches), plates to tread
// in the order a console shows, rings of power nodes to put out, vaults
// under glyph seals.
import { drain as drainTide } from './grottowork.js';
import { restand } from './vaultwork.js';
import { buildFloor, FY, dtypeOf, kavFloor, SPIKE_CYCLE, KAV_KINDS, gearFor, lootTier, FAR_LOOT } from '../world/dungeongen.js';
import { ISLE_BOSS_HP, ISLE_BOSS_DMG, ISLE_BOSS_TEMPO } from '../world/isledeep.js';
import { farMotes } from './fardeep.js';
import { ancientTick, ancientMotes, gulletPass } from './ancient.js';
import { dropEvolvedLoot } from './evolvedgear.js';
import { noteSeen, flushSeen } from '../ui/dungeonmap.js';
import { settleAfflictions } from './afflict.js';
import { clearWorks, dropWorks, raiseWorks } from '../entities/bosskit.js';
import { Region } from '../world/region.js';
import { B, BLOCKS, META_STATE } from '../world/blocks.js';
import { bossMaterials, RARITY } from '../world/smithmats.js';
import { ITEMS, RELICS } from '../world/items.js';
import { relicAt, placeTag, RELIC_R } from './relics.js';
// (Round 139) How often a master below the third tier keeps a relic.
export const RELIC_DROP = 0.12;
import { maybeWallFalls } from './wallfall.js';
import { Creature } from '../entities/creature.js';
import { fits, fitNear } from '../entities/footprint.js';
import { restoreFields } from '../entities/fields.js';
import { addHazard, lineTiles, BOSS_TITLES, sporeCloud, sentinelDown } from '../entities/monsters.js';
import { countItem, removeItem, addItem, canAdd } from './inventory.js';
import { hash4 } from '../util/rng.js';
import { restamp } from '../world/sites.js';
import { dropFields, raiseFields } from './kavtech.js';
import { bossEntrance, bossDefeat, liftRide } from './scenes.js';
import { seatField } from './party.js';
import { applyTier, roman, CRYSTAL_COLORS } from '../entities/bosstier.js';
import { REGION_W, INST_RX, INST_X0, INST_SLOT_RX } from '../config.js';

// (Round 94) How near the way on the rest of you must be to go on together.
export const GATHER_R = 5;

// (Round 91) A floor as it's laid out (a mod's as it builds it): for the
// map, on a guest's screen too.
export function planFloor(rec, n, rx0) {
  return rec.mod && MODS.buildFloor ? MODS.buildFloor(rec, n, rx0) : buildFloor(rec, n, rx0);
}

// (Round 69) A place the sea has (or had): its master may have a ship in
// a bottle about it (see onKill).
export const SUNKEN_SHIP_CHANCE = 0.35;
const SUNKEN_TYPES = new Set(['gut', 'broch', 'grotto']);
export function sunkenPlace(rec) {
  return !!rec && (SUNKEN_TYPES.has(rec.type) || /drown|sunk|sea cave|tide|wreck/i.test(rec.name || ''));
}
import { MODS } from '../mod/state.js';
import { interact as deepInteract, restore as deepRestore, tick as deepTick, touched as deepTouched, killed as deepKilled } from './deeps.js';

const GLYPHS = ['the ring', 'the eye', 'the three bars', 'the spiral'];
// Which way floors are laid out (see dungeongen.js). A floor kept from an
// older way is made afresh rather than patched onto a new plan.
// (Round 80: 6, the floors with great rooms in them.)
const FLOOR_GEN = 6;
// (Round 95) A kind made over by its own architect (see world/deeps/) lays
// its floors out its own way: older floors of it are made afresh.
// (Round 106: the gut's 8, its rope ladders up to its ledges kept now.)
// (Round 114: all of them a step on: their stairs turned the right way,
// their pools let into the floor, no room with more foes than its tier
// allows, and the barrow's terraces and sunken floors.)
const KIND_GEN = { barrow: 8, mine: 8, crypt: 8, holdout: 8, kavorent: 8, grove: 8, forge: 8, grotto: 8, catacomb: 8, vault: 8, gut: 9, saltworks: 8, warren: 8, mound: 8, broch: 8, athanor: 8, champion: 8, rift: 8, gullet: 8 };
const genOf = (rec) => KIND_GEN[rec.type] ?? FLOOR_GEN;
// How much tougher a floor's master is than its kind (its health, its
// blows).
// (Round 61: half as much again, 1.43 before.)
export const BOSS_HP = 1.43 * 1.5;
// (And the great slow ones carry more on top: a worm, a colossus, a golem.)
export const BOSS_HP_EXTRA = {
  worm: 1.12, horror: 1.08, foreman: 1.08, brood_mother: 1.06, warlord: 1.05, prime: 1.06,
  hollow_oak: 1.12, elder_stag: 1.05,
  slag_titan: 1.15, bellows_golem: 1.12, glass_wyrm: 1.08, chained_drake: 1.08, cinder_king: 1.05, vitrified_horror: 1.06,
  spore_colossus: 1.15, coral_colossus: 1.15, abyssal_clam: 1.1, smugglers_kraken: 1.08, bog_king: 1.06, lamprey_queen: 1.05,
};
export const BOSS_DMG = 1.15;
// With more of you down there, a master's the more to get through: this
// much again of its health for each of you beside the first.
export const BOSS_PARTY_HP = 0.6;
export const partyHpScale = (n) => 1 + BOSS_PARTY_HP * Math.max(0, n - 1);
// How much of its kin's health a blighted thing keeps.
export const INFECTED_HP = 0.65;
// Kinds of block a dungeon handles itself (see Game.interact).
export const DUNGEON_INTERACTS = new Set(['dungeon', 'stairs', 'lever', 'portcullis', 'sealed', 'coffin', 'brazier', 'kav_pillar', 'kav_lift', 'kav_console', 'kav_node', 'boss_gate', 'idol', 'lore', 'spiral', 'offering', 'pump', 'cart', 'rail_switch', 'shaft_bell', 'vigil', 'tomb', 'loose_flag', 'reliquary', 'plunder', 'stash', 'powder', 'kav_glyph', 'kav_well', 'gr_offering', 'gr_sunbed', 'gr_seedpod', 'fg_singanvil', 'fg_lever', 'fg_kilndoor', 'fg_guilddoor', 'fg_castkey', 'gt_clam', 'gt_scallop', 'gt_seadoor', 'gt_bell', 'cc_loculus', 'cc_lamp', 'cc_bust', 'cc_tombdoor', 'tv_disc', 'tv_crack', 'tv_bronzedoor', 'tv_crossbow', 'tv_lamp', 'tv_bells', 'tv_drum', 'lv_scar', 'lv_valve', 'sw_cleat', 'sw_wheel', 'sw_singer', 'sw_bricked', 'wr_door', 'wr_smalldoor', 'wr_dresser', 'wr_stopper', 'wr_pod', 'hh_hilldoor', 'hh_slab', 'hh_stone', 'hh_ringcap', 'hh_harp', 'hh_feast', 'bc_cell', 'bc_bardoor', 'bc_beacon', 'bc_falselight', 'bc_lamp', 'bc_oilcask', 'bc_keeperkist', 'an_seal', 'an_athanor', 'an_vat', 'an_mirror', 'an_sunlamp', 'an_transmute', 'ch_oathdoor', 'ch_kneel', 'ch_ward', 'ch_memorial', 'rf_dial', 'rf_lid', 'gl_bricked', 'gl_offering', 'gl_wheel']);

// Each old place's own space apart, out past the map (see
// config.INST_SLOT_RX): its slot, after the one a ship at sea has. (Its own,
// always: so more than one can be open at once, for players down different
// ones, and what's kept of its floors is always where it was left.)
export const slotOf = (rec) => rec.id + 1;

export class DungeonRun {
  constructor(game, rec) {
    this.game = game;
    this.rec = rec;
    // (As its island makes it: see isledeep.js.)
    this.T = dtypeOf(rec);
    this.floor = 0;
    this.data = null;
    this.state = null;
    this.t = 0;
    this.plateOn = new Map();
    this.crumble = null;
    this.dripT = 2;
    this.fight = null;
    this.hazardT = 20;
    this.moteT = 0;
    // Its space: x from x0 up to (not including) x1.
    this.slot = slotOf(rec);
    this.rx0 = INST_RX + this.slot * INST_SLOT_RX;
    this.x0 = this.rx0 * REGION_W;
    this.x1 = this.x0 + INST_SLOT_RX * REGION_W;
    this.inst = null;
    // What each of you came down with (see unbound).
    this.carriedBy = new Map();
  }

  // What the one it's being done as came down with (each their own).
  get carried() {
    return (this.carriedBy && this.carriedBy.get(this.game.player)) || null;
  }

  set carried(v) {
    this.carriedBy ||= new Map();
    if (v) this.carriedBy.set(this.game.player, v);
    else this.carriedBy.delete(this.game.player);
  }

  // Is `e` (or the spot x) down here, in this place's own space?
  has(e) {
    const x = typeof e === 'number' ? e : e && e.x;
    return x !== undefined && x >= this.x0 && x < this.x1;
  }

  // Its own things (not another old place's, nor the island's).
  creatures() {
    return this.game.creatures.filter((c) => this.has(c));
  }

  // (Round 80) Is (x, z) in its master's hall (or `pad` from it)?
  inHall(x, z, pad = 2) {
    const br = this.data && this.data.bossRoom;
    return !!br && x >= br.x0 - pad && x <= br.x1 + pad && z >= br.z0 - pad && z <= br.z1 + pad;
  }

  // (Round 80) Its master being fought, with none of you down here
  // anywhere but the hall (the dead aside): the rest of the place holds
  // still till the fight's won or lost (its beasts elsewhere, its traps,
  // its machines, the notes left about). One of you off on the floor
  // still, and it all goes on as ever.
  focused() {
    if (!this.fight || !this.data || !this.data.bossRoom) return false;
    const all = this.players();
    return all.length > 0 && all.every((q) => q.dead || this.inHall(q.x, q.z, 1));
  }

  // (Round 80) Does `c` (one of its own) carry on while the place holds
  // still? In the hall, the master's own and what it raised, and anything
  // already at one of you.
  inFight(c) {
    const f = this.fight;
    if (!f) return true;
    if (this.inHall(c.x, c.z, 3) || f.boss.includes(c)) return true;
    const s = c.summoner;
    return !!s && (s.isBoss || f.boss.includes(s));
  }

  // Everyone down here (each player whose old place this is).
  players() {
    const game = this.game;
    if (!game.seats || game.seats.length < 2) return game.dungeon === this && game.player ? [game.player] : [];
    const out = [];
    for (const s of game.seats) {
      if (seatField(game, s, 'dungeon') !== this) continue;
      const p = s === game.seat ? game.player : s.ent;
      if (p) out.push(p);
    }
    return out;
  }

  // One of you down here (on your feet, if any are), for the place's own
  // goings-on to be done as (see Game.inPlace).
  lead() {
    const all = this.players();
    return all.find((q) => !q.dead) || all[0] || null;
  }

  get kav() {
    return this.rec.type === 'kavorent';
  }

  // This floor's colours (each of a Kavorent ruin's floors is lit its own;
  // see KAV_FLOORS).
  get pal() {
    return this.kav ? kavFloor(this.floor, this.rec.depth) : null;
  }

  // ------------------------------------------------------------ going down
  // From the surface, down onto the first floor (or, with someone of yours
  // already down here, onto the floor they're on). With nobody left up top,
  // everything up there is put by (the beasts about you, the birds).
  enter() {
    const game = this.game;
    const p = game.player;
    this.surface = { x: p.x, y: p.y, z: p.z };
    // (What you came down with: anything more you find below isn't yours
    // for keeps till you've brought it back up. See unbound.)
    this.carried = Object.fromEntries(holdings(p));
    this.rec.entered = true;
    this.rec.known = true;
    const others = this.players().filter((q) => q !== p);
    game.dungeon = this;
    game.mining = null;
    // (Nobody left on the island: what was about you up there waits
    // where it was. See Game.putByIsland.)
    game.putByIsland?.();
    if (!game.seat || game.seat.host) game.wildlife?.clear();
    if (game.runs) game.runs.set(this.rec.id, this);
    if (others.length && this.data) {
      // The others are down here already: you join them on their floor.
      this.arrive(p, 'top');
      const who = others.map((q) => (q.account && q.account.name) || 'the others');
      game.ui.msg(`You go down into ${this.rec.name}, after ${who.length > 1 ? 'the others' : who[0]}: floor ${this.floor + 1} of ${this.rec.depth}${this.kindTitle()}.`, '#e0c890');
    } else {
      this.open(0, 'top');
      game.ui.msg(this.kav ? `The lift sinks into the dark. ${cap(this.rec.name)}: floor 1 of ${this.rec.depth}${this.kindTitle()}.` : `You go down into ${this.rec.name}. (Floor 1 of ${this.rec.depth}.)`, '#e0c890');
    }
    this.scaleBosses();
    game.updateSettlements(true);
    if (this.rec.cleared) game.ui.msg('It\'s quiet down here now.', '#c8c8c8');
    game.audio?.play(this.kav ? 'lift' : 'door');
    game.renderer.flashScreen?.('#000000', 0.6);
    // (Round 78) Saved as you go down (see Game.autosave).
    game.autosaveDue = `going down into ${this.rec.name}`;
  }

  // Back up to the surface (or a respawn): you alone (anyone else down here
  // stays, on their floor). The last of you out: the floor's kept, the
  // place apart is gone, and what was put by up top comes back.
  leave(to = null) {
    const game = this.game;
    const p = game.player;
    // Up and out alive with what you found: it's yours now.
    if (!p.dead && this.unbound().length) game.ui.msg('Up in the daylight, what you found below is yours to keep.', '#ffe070');
    settleAfflictions(game);
    this.carried = null;
    game.dungeon = null;
    this.plateOn.delete(p);
    const last = !this.players().length;
    if (last) this.close();
    else this.scaleBosses();
    game.raiseIsland?.();
    const site = game.sim.dungeons.site(this.rec);
    // (Beaten, and the last of you out: the way in falls shut behind you.)
    const fallsIn = last && this.rec.cleared && site && this.rec.type !== 'kavorent';
    if (fallsIn) site.state = { ...(site.state || {}), cleared: true };
    // (Up out of the last of the three spires beaten: the storm wall's
    // scene, as soon as you're out. See wallfall.js.)
    if (this.rec.type === 'kavorent' && this.rec.cleared) maybeWallFalls(game);
    const at = to || this.exitSpot();
    game.loadAround(at.x, at.z, true);
    if (fallsIn) restamp(game.world, site);
    const spot = game.findFreeSpot(at.x, at.z, at.y);
    p.teleport(spot.x, spot.y, spot.z);
    game.moveEntity?.(p, spot.x, spot.y, spot.z);
    game.renderer.camInit = false;
    game.lightDirty = true;
    game.updateSettlements(true);
    game.ui.msg(fallsIn ? `You climb out of ${this.rec.name} into the air. Behind you, the way down falls in.` : `You climb back up into the air.`, '#e0c890');
    // (Round 78) And saved again as you come up.
    if (!p.dead) game.autosaveDue = `out of ${this.rec.name}`;
    game.renderer.flashScreen?.('#ffffff', 0.25);
    // The way in coming down: dust, the rumble of it, the ground shaking
    // (for all of you there to see).
    if (fallsIn) {
      const h = site.h || at.y;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) game.renderer.emit(site.x + dx, h + 1, site.z + dz, { n: 8, color: ['#8a8270', '#5a5650', '#c8b898'], up: 26, speed: 34, life: 0.9 });
      game.audio?.play('crumble', { x: site.x, y: h, z: site.z });
      game.audio?.play('thud', { x: site.x, y: h, z: site.z });
      for (const q of this.partyHereUp(spot)) game.asPlayer(q, () => (game.shake = Math.min(1, (game.shake || 0) + 0.6)));
    }
  }

  // Nobody left down here: the floor kept as it is, its things gone, the
  // place apart closed.
  close() {
    const game = this.game;
    this.saveFloor();
    this.clearFloor();
    if (this.inst) game.world.closeInst(this.inst);
    this.inst = null;
    this.fight = null;
    if (game.runs && game.runs.get(this.rec.id) === this) game.runs.delete(this.rec.id);
  }

  // Everyone come up beside `spot` (the whole party, or just you).
  partyHereUp(spot) {
    const game = this.game;
    const all = game.everyone ? game.everyone() : [game.player];
    return all.filter((q) => q && !q.dead && Math.max(Math.abs(q.x - spot.x), Math.abs(q.z - spot.z)) <= 6);
  }

  // Down here with others (see game/party.js): where one of you goes, to
  // another floor, the rest down here go too (the floor's the same for all
  // of you), beside whoever led the way.
  gatherParty(spot, way) {
    const game = this.game;
    if (!game.isParty || !game.isParty()) return;
    const lead = game.player;
    for (const q of this.players()) {
      if (q === lead) continue;
      game.asPlayer(q, () => {
        this.stopFor(q);
        const at = game.findFreeSpot(spot.x + 1, spot.z + 1, spot.y);
        q.teleport(at.x, at.y, at.z);
        game.moveEntity(q, at.x, at.y, at.z);
        const who = (lead.account && lead.account.name) || game.seats[0].name;
        if (way === 'down') game.ui.msg(`${who} leads the way: floor ${this.floor + 1} of ${this.rec.depth} of ${this.rec.name}.`, '#e0c890');
      });
    }
  }

  // Whatever you were at, stopped (moved to another floor).
  stopFor(q) {
    const game = this.game;
    game.stopPlayerActions?.();
    if (game.sleep) game.sleep = null;
    game.sleepFast = 0;
    game.waiting = null;
    q.sleeping = false;
    q.sitting = null;
    q.raft = null;
    game.mining = null;
  }

  // Someone left standing down here besides `p` (with others playing)?
  partyBelow(p) {
    return this.players().some((q) => q !== p && !q.dead);
  }

  // Where you come out: in front of the way in.
  exitSpot() {
    const r = this.rec;
    const s = this.game.sim.dungeons.site(r);
    const h = (s && s.h) || 5;
    if (r.type === 'kavorent') {
      const side = r.spire && r.spire.open !== null && r.spire.open !== undefined ? r.spire.open : 0;
      const [ox, oz] = [[0, 4], [-4, 0], [0, -4], [4, 0]][side];
      return { x: r.x + ox, y: h + 1, z: r.z + oz };
    }
    const off = { barrow: [0, 5], holdout: [0, 3], crypt: [0, 2], mine: [0, 2] }[r.type] || [0, 2];
    return { x: r.x + off[0], y: h + 1, z: r.z + off[1] };
  }

  // ------------------------------------------------------------ floors
  // Make floor `n` (as it was left, if you've been) and put you on it:
  // `arrive` 'top' (the way in), 'bottom' (by the way down), or a spot
  // (fallen through).
  open(n, arrive) {
    const game = this.game;
    this.floor = n;
    // (Round 62) A mod's dungeon: its floors as built (see mod/build.js).
    const data = planFloor(this.rec, n, this.rx0);
    let kept = this.rec.floors[n];
    // (Kept from before each old place had its own space: moved over.)
    if (kept && kept.gen === genOf(this.rec) && kept.rx0 === undefined) kept = this.rec.floors[n] = movedFloor(game, this.rec, n, kept, this.rx0);
    const saved = kept && kept.gen === genOf(this.rec) ? kept : null;
    if (saved && saved.regions) for (const sr of saved.regions) data.regions.set(sr.rx * 4096 + sr.rz, Region.deserialize(sr));
    this.data = data;
    this.state = saved && saved.state ? saved.state : { killed: [], solved: {}, nodes: {}, step: {}, fallen: false, looted: false };
    // (What you've built down here: a master will smash through it.)
    this.placed = new Set(this.state.placed || []);
    this.inst = { slot: this.slot, regions: data.regions, floor: n, maxY: data.maxY || FY };
    game.world.openInst(this.inst);
    // First time down here: adventurers have been before you, perhaps.
    if (!saved) this.firstVisit();
    // The packs of those who fell down here, where they fell (each told
    // as someone comes near it: see packNote).
    this.rec.packs = (this.rec.packs || []).filter((pk) => pk.floor !== n || game.world.getBlock(pk.x, FY, pk.z) === B.satchel);
    this.notes = (this.notes || []).filter((q) => !q.pack);
    for (const pk of this.rec.packs) if (pk.floor === n) this.notes.push({ x: pk.x, z: pk.z, floor: n, pack: pk });
    // The relic on the sealed vault's plinth (what kind it is, remembered).
    const ra = data.relicAt;
    if (ra && game.world.getBlock(ra.x, FY, ra.z) === B.relic && !relicAt(game, ra.x, FY, ra.z)) {
      if (!game.relics) game.relics = new Map();
      game.relics.set(`${ra.x},${FY},${ra.z}`, { x: ra.x, y: FY, z: ra.z, kind: ra.kind, r: RELIC_R, inst: placeTag(game, ra.x) });
    }
    // Who's still about.
    for (const s of data.spawns) {
      if (this.state.killed.includes(s.id)) continue;
      // (What adventurers cut down before you came stays down; never the master.)
      if (!s.boss && !s.key && (hash4(this.rec.seed, n, s.id) % 100) / 100 < this.rec.weakened * 0.8) continue;
      if (this.rec.cleared && s.boss) continue;
      const y = game.world.findStandY(s.x, s.z, FY);
      const c = this.spawn(s.species, s.x, y > 0 ? y : FY, s.z, { id: s.id, boss: s.boss, key: s.key, ambush: s.ambush, infected: s.infected, dormant: s.dormant, group: s.group, rest: s.rest, buried: s.buried, peaceful: s.peaceful, role: s.role, effigy: s.effigy, variant: s.variant, vigil: s.vigil, route: s.route, hole: s.hole, out: s.out, anvil: s.anvil, lying: s.lying });
      if (c && s.species === 'golem' && !s.boss) c.dormant = 5;
      // (A great master stood where all of it fits: never half in a wall.)
      if (c && c.foot && !fits(game, c, c.x, c.y, c.z, true)) {
        const f = fitNear(game, c, c.x, c.z, c.y, 8);
        if (f) {
          game.removeOcc(c);
          c.teleport(f.x, f.y, f.z);
          game.moveEntity(c, f.x, f.y, f.z);
        }
      }
      // (The master keeps to its hall, and waits there till you come in.)
      if (c && s.boss && data.bossRoom) {
        c.leash = data.bossRoom;
        c.waiting = true;
        c.dormant = 1;
      }
      // (A foundry's Prime: standing still till you're well inside.)
      if (c && s.guardian) {
        c.dormant = 6;
        c.guardian = true;
        c.isBoss = true;
        // (As every master: half as much again. Round 61.)
        c.maxHp = c.hp = Math.round(c.maxHp * 1.5);
      }
    }
    // (Round 95) What's been done to its architect's works, put back.
    deepRestore(this);
    // Where you come in (and the rest of you down here with you).
    const spot = this.arrive(game.player, arrive);
    this.gatherParty(spot, 'down');
    game.lightDirty = true;
    this.plateOn.clear();
    this.crumble = null;
    this.arriveT = 1;
    this.fight = null;
    // (A gate left up on a master still living comes down again.)
    const g = data.bossGate;
    if (g && !this.rec.cleared && game.world.getBlock(g.x, FY, g.z) === B.boss_gate_open) game.world.setBlock(g.x, FY, g.z, B.boss_gate, g.rot);
  }

  // `p` put down on this floor: at 'top' (the way in), 'bottom' (by the
  // way down), or a spot (fallen through to). Where they stand.
  arrive(p, arrive) {
    const game = this.game;
    const data = this.data;
    let at;
    if (arrive === 'top') at = data.upAt || { x: data.up.x, z: data.up.z + 1 };
    else if (arrive === 'bottom') at = data.down ? data.downAt || { x: data.down.x + 1, z: data.down.z } : data.entry;
    else at = this.landing(arrive.x, arrive.z);
    const y = game.world.findStandY(at.x, at.z, FY);
    const spot = game.world.canStand(at.x, y, at.z) && !game.occupiedBySolid(at.x, y, at.z, p) ? { x: at.x, y, z: at.z } : game.findFreeSpot(at.x, at.z, FY);
    p.teleport(spot.x, spot.y, spot.z);
    game.moveEntity?.(p, spot.x, spot.y, spot.z);
    if (p === game.player) game.renderer.camInit = false;
    return spot;
  }

  // Where you come down, through a floor that gave way above: the nearest
  // floor of a room to the spot (never the top of a wall, nor solid rock;
  // nor the master's hall, nor a sealed vault).
  landing(x, z) {
    const d = this.data;
    const P = d.plan;
    const game = this.game;
    const lx = x - d.x0;
    let best = null;
    for (let r = 0; r < 40 && !best; r++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          const tx = lx + dx;
          const tz = z + dz;
          if (tx < 1 || tz < 1 || tx >= P.W - 1 || tz >= P.D - 1) continue;
          const ri = P.room[tz * P.W + tx];
          if (ri < 0) continue;
          const room = d.rooms[ri];
          if (!room || room.sealed || room.kit === 'hidden') continue;
          const wx = d.x0 + tx;
          if (game.world.getBlock(wx, FY, tz) !== B.air || !game.world.canStand(wx, FY, tz) || game.occupiedBySolid(wx, FY, tz, game.player)) continue;
          const dd = dx * dx + dz * dz;
          if (!best || dd < best.dd) best = { x: wx, z: tz, dd };
        }
      }
    }
    return best ? { x: best.x, z: best.z } : d.entry;
  }

  // The first time a floor's opened: chests adventurers have been at are
  // lighter, and those of them who died down here left their gear.
  firstVisit() {
    const game = this.game;
    const w = game.world;
    const looted = this.rec.looted || 0;
    if (looted > 0) {
      for (const r of this.data.regions.values()) {
        for (const [i, slots] of r.containers) {
          if (((hash4(this.rec.seed, i, this.floor) % 100) / 100) >= looted) continue;
          // (They leave the least of it: never the chest quite bare.)
          const keep = slots.filter(Boolean).sort((p, q) => (ITEMS[p.item]?.value || 0) - (ITEMS[q.item]?.value || 0))[0];
          for (let k = 0; k < slots.length; k++) if (slots[k] && (k % 3 !== 0)) slots[k] = null;
          if (keep && !slots.some(Boolean)) slots[slots.indexOf(null)] = keep;
        }
      }
    }
    // The ruin's cores: those adventurers carried off before you came are
    // gone from where they lay; those still here are yours to find (and
    // nobody else's now).
    if (this.kav) {
      for (const r of this.data.regions.values()) {
        for (const slots of r.containers.values()) {
          for (let k = 0; k < slots.length; k++) {
            if (!slots[k] || slots[k].item !== 'kav_core') continue;
            if ((this.rec.coresGone || 0) > 0) {
              slots[k] = { item: 'kav_scrap', count: 3 };
              this.rec.coresGone--;
              r.modified = true;
            } else this.rec.cores = Math.max(0, (this.rec.cores ?? 4) - 1);
          }
        }
      }
    }
    for (const f of this.rec.fallen || []) {
      if (f.floor !== this.floor || f.placed) continue;
      const room = this.data.rooms.filter((q) => q.kit !== 'entry' && q.kit !== 'boss')[f.name.length % Math.max(1, this.data.rooms.length - 2)];
      if (!room) continue;
      const x = this.data.x0 + room.cx;
      const z = room.cz;
      if (w.getBlock(x, FY, z) !== B.air) continue;
      w.setBlock(x, FY, z, B.chest, 0);
      const slots = w.getContainer(x, FY, z);
      slots.fill(null);
      const gear = [f.gear.weapon, f.gear.bow, ...Object.values(f.gear.wear || {})].filter((k) => k && ITEMS[k]);
      gear.slice(0, 7).forEach((k, j) => {
        slots[j] = { item: k, count: 1 };
      });
      // (Round 156: something somebody's asked for: see lost_below in
      // sim/saga/motifs/crafts.js.)
      if (typeof f.kept === 'string') slots[7] = { item: f.kept, count: 1 };
      if (f.coins) slots[8] = { item: 'coin', count: Math.min(64, f.coins) };
      w.setBlock(x + 1, FY, z, B.bones, 0);
      f.placed = true;
      this.notes = [...(this.notes || []), { x, z, text: `The remains of ${f.name}, an adventurer, and their pack.` }];
    }
  }

  // Keep this floor as it is now (blocks and what's in the chests; who's
  // dead), for when you're back.
  saveFloor() {
    if (!this.data) return;
    flushSeen(this);
    this.settleMimics();
    if (this.state && this.placed) this.state.placed = [...this.placed];
    // (Not a Field Projector's wall: that's only for the moment. A field
    // the Overseer turned off is back up, though.)
    restoreFields(this.game);
    dropFields(this.game);
    // (Nor what a master's done to its hall: see bosskit.js.)
    dropWorks(this.game);
    // (Nor the tide's water over the flats: see grottowork.js.)
    drainTide(this);
    // (Nor a clay soldier woken and still standing: back to its place, a
    // statue again: see vaultwork.js.)
    restand(this);
    const regions = [];
    for (const r of this.data.regions.values()) if (r.modified) regions.push(r.serialize());
    this.rec.floors[this.floor] = { regions, state: this.state, gen: genOf(this.rec), rx0: this.rx0 };
    raiseWorks(this.game);
    raiseFields(this.game);
  }

  // Off this floor: its things go (they're kept, or will be made again).
  // (Only its own: anyone else's old place, and the island, carry on.)
  clearFloor() {
    const game = this.game;
    const mine = (x) => this.has(x);
    clearWorks(game, null, (q) => mine(q.x) || (q.by && mine(q.by)));
    for (const c of game.creatures) {
      if (!mine(c)) continue;
      game.removeOcc(c);
      c.dead = true;
    }
    game.creatures = game.creatures.filter((c) => !mine(c));
    game.drops = game.drops.filter((d) => !mine(d));
    const at = (q) => (q.tiles && q.tiles[0] ? q.tiles[0].x : q.x0 ?? q.x ?? (q.by && q.by.x));
    // (Round 71: rifts and bouncers too; and a trial-hall's barring.)
    if (game.rifts) game.rifts = game.rifts.filter((R) => !mine(R.a.x));
    this.trialOn = null;
    for (const k of ['hazards', 'zones', 'projectiles', 'orbs', 'flames', 'lasers', 'kavSpikes', 'fieldsOff', 'bulwarks', 'bouncers']) {
      if (!Array.isArray(game[k])) continue;
      game[k] = game[k].filter((q) => !mine(k === 'fieldsOff' ? q.off && q.off[0] && q.off[0].x : k === 'bulwarks' ? q.put && q.put[0] && q.put[0].x : at(q)));
    }
    if (game.lodestar && mine(game.player)) game.lodestar = null;
    if (game.fireTiles) for (const k of [...game.fireTiles.keys()]) if (mine(Math.floor(k / 65536))) game.fireTiles.delete(k);
  }

  // (Round 94) Down or up the way (`dir`), with others playing down here:
  // only once all of you are by it. True if it's to go now; otherwise the
  // rest are told who's waiting, and where, and it goes when they come
  // (see waitTick). (Never anyone pulled off the floor from across it.)
  readyToGo(dir, how = 'stairs') {
    const game = this.game;
    const p = game.player;
    const away = this.players().filter((q) => q !== p && !q.dead && Math.max(Math.abs(q.x - p.x), Math.abs(q.z - p.z)) > GATHER_R);
    if (!away.length) return true;
    const w = this.waitFor;
    if (w && w.p === p && w.dir === dir) return false;
    this.waitFor = { p, dir, how, x: p.x, z: p.z, t: 0 };
    const who = ownerName(game, p);
    const way = how === 'lift' ? `the lift ${dir > 0 ? 'down' : 'up'}` : `the stairs ${dir > 0 ? 'down' : 'up'}`;
    game.ui.msg(`The others are still about this floor. You wait by ${way}: on when they're all here with you.`, '#e0c890');
    for (const q of away) game.asPlayer(q, () => game.ui.msg(`${who} waits by ${way}. Join them there to go on together.`, '#e0c890'));
    return false;
  }

  // (Round 94) Someone waiting by the way on: gone off from it, they've
  // changed their mind; all of you there, on you all go.
  waitTick(dt) {
    const w = this.waitFor;
    if (!w) return;
    const game = this.game;
    w.t += dt;
    const p = w.p;
    if (!p || p.dead || (game.runs && game.runs.get(this.rec.id)) !== this || !this.players().includes(p) || Math.max(Math.abs(p.x - w.x), Math.abs(p.z - w.z)) > GATHER_R) {
      this.waitFor = null;
      return;
    }
    const here = this.players().every((q) => q.dead || Math.max(Math.abs(q.x - p.x), Math.abs(q.z - p.z)) <= GATHER_R);
    if (!here) return;
    this.waitFor = null;
    game.asPlayer(p, () => this.changeFloor(w.dir, null, true));
  }

  // To another floor (`dir` +1 down, -1 up): this one kept, that one made.
  // (`now`: whoever's still about, they're all taken: a floor that gave
  // way, or everyone gathered.)
  changeFloor(dir, arrive = null, now = false) {
    const game = this.game;
    const to = this.floor + dir;
    if (to < 0) return this.leave();
    if (to >= this.rec.depth) return false;
    if (!now && !this.readyToGo(dir)) return false;
    this.waitFor = null;
    this.saveFloor();
    this.clearFloor();
    this.open(to, arrive || (dir > 0 ? 'top' : 'bottom'));
    game.ui.msg(`${dir > 0 ? 'Down' : 'Up'} to floor ${to + 1} of ${this.rec.depth}${this.kindTitle()}.${to === this.rec.depth - 1 && !this.rec.cleared ? ' Something old waits down here.' : ''}`, '#e0c890');
    game.audio?.play(this.kav ? 'lift' : 'step_stone');
    game.renderer.flashScreen?.('#000000', 0.5);
    return true;
  }

  // What this floor of a Kavorent ruin was (": the Archive"), if anything.
  kindTitle() {
    const k = this.data && this.data.kind;
    return k && KAV_KINDS[k] ? `: ${KAV_KINDS[k].title}` : '';
  }

  // Something lying still, up and about (and if it was under the floor,
  // up out of it).
  wake(c) {
    const game = this.game;
    c.dormant = 0;
    c.resting = false;
    c.sitting = null;
    if (c.buried) {
      c.buried = false;
      c.burrowed = false;
      game.renderer.emit(c.x, c.y + 0.2, c.z, { n: 14, color: ['#3a2a1c', '#5a4632', '#8a8270'], up: 50, speed: 50, life: 0.6 });
      game.audio?.play('dig', c);
    }
    game.renderer.emit(c.x, c.y + 1, c.z, { n: 10, color: c.S.construct ? ['#5ad8f0', '#ffffff'] : ['#8a8270', '#d8d0b8'], up: 30, speed: 40, life: 0.5 });
    game.audio?.play(c.S.construct ? 'hum' : 'scream', c);
    if (c.S.construct) game.renderer.floatText(c.x, c.y + 2.6, c.z, 'ACTIVATED', '#5ad8f0');
  }

  // Something of the place's opened (a grave-goods chest): see deeps.js.
  touched(x, y, z) {
    deepTouched(this, x, y, z);
  }

  // Wake all of a group (something of theirs taken, a bowl emptied: see
  // game/deeps.js).
  wakeGroup(group) {
    for (const c of this.creatures()) if (c.group === group && c.dormant && !c.dead && !c.waiting) this.wake(c);
  }

  // Something of the place's, made and set loose.
  spawn(species, x, y, z, o = {}) {
    const game = this.game;
    const c = new Creature(game, species, x, y, z, o.variant || 0);
    // (A place turned back with a time crystal: everything in it the harder
    // for each tier past the first. See timecrystal.js.)
    // (Not its master: its tier does that, exactly. See applyTier.)
    const lvl = (this.rec.level || 1) + this.floor * 0.5 + (o.boss ? 0 : ((this.rec.tier || 1) - 1) * 1.0);
    c.inst = true;
    c.level = lvl;
    c.maxHp = c.hp = Math.round(c.S.hp * (1 + 0.3 * (lvl - 1)));
    c.dmgMult = 1 + 0.15 * (lvl - 1);
    c.spawnId = o.id;
    c.carries = o.key || null;
    c.home = { x, z };
    // (Round 73: lying in wait, they rise a little sooner: four paces, not two.)
    if (o.ambush) c.dormant = 4;
    // (Round 95) Set out by the place's architect (see world/deeps/): still
    // till you come within `dormant` paces of them (`rest`: sat or laid
    // down so, drawn so); one of a `group` that wakes as one; `buried`
    // under the floor till they wake; a `role` in their fighting; and the
    // `peaceful`, who never fight at all.
    if (o.dormant) c.dormant = o.dormant;
    if (o.group) c.group = o.group;
    if (o.rest) {
      c.resting = true;
      // (One of the people's shape sits, as they do on a bench.)
      if (c.S.humanoid) c.sitting = true;
    }
    if (o.effigy) c.effigy = true;
    if (o.buried) {
      c.burrowed = true;
      c.buried = true;
      c.dormant ||= 1;
    }
    if (o.role) c.role = o.role;
    if (o.peaceful) c.peaceful = true;
    // (Round 97) Asleep by the vigil's candles; a walk to go (see
    // game/cryptwork.js).
    if (o.vigil) c.vigil = true;
    if (o.route) c.route = o.route;
    // (Round 101) An ash-smith's anvil, where it works (see forgemobs.js).
    if (o.anvil) c.anvil = o.anvil;
    // (Round 102) A moray's hole in the wall, and which way out of it it
    // lunges; a drowned diver lying in the sand till the tide (see
    // grottomobs.js).
    if (o.hole) {
      c.hole = o.hole;
      c.holeOut = o.out;
    }
    if (o.lying) c.lying = true;
    // (Down here, nothing's minding its own business: see fardeep.js.)
    if (c.S.mode === 'neutral' && !o.peaceful) c.angry = true;
    if (species === 'drowned' && game.world.isWaterAt(x, y, z)) c.submerged = true;
    // (Changed by the blight: see monsters.js, blightTick.)
    // (Its tricks are what make it dangerous; the blight's eaten into it,
    // so it's frailer than its kin.)
    if (o.infected) {
      c.infected = true;
      c.maxHp = c.hp = Math.max(1, Math.round(c.maxHp * INFECTED_HP));
    }
    // (A master's a good deal harder than what it rules.)
    if (o.boss) {
      c.isBoss = true;
      // (And the far islands' masters harder still than Thessa's.)
      const isle = this.rec.isle;
      c.maxHp = c.hp = Math.round(c.maxHp * BOSS_HP * (BOSS_HP_EXTRA[species] || 1) * (ISLE_BOSS_HP[isle] || 1));
      c.dmgMult *= BOSS_DMG * (ISLE_BOSS_DMG[isle] || 1);
      if (ISLE_BOSS_TEMPO[isle]) c.tempo = ISLE_BOSS_TEMPO[isle];
      // (Round 61) Its tier: as its place was turned back (see bosstier.js).
      applyTier(c, this.rec.tier || 1);
    }
    game.addCreature(c);
    return c;
  }

  // ------------------------------------------------------------ each frame
  // Into the room with the stairs (or the lift) in it: they're marked on
  // your map from then on (see ui.renderMinimap), this floor.
  markStairs() {
    const p = this.game.player;
    const d = this.data;
    const st = this.state;
    for (const [k, at, rm] of [['up', d.up, d.upRoom], ['down', d.down, d.downRoom]]) {
      if (!at || (st.stairs || []).includes(k)) continue;
      const box = rm || { x0: at.x - 3, x1: at.x + 3, z0: at.z - 3, z1: at.z + 3 };
      if (p.x < box.x0 - 1 || p.x > box.x1 + 1 || p.z < box.z0 - 1 || p.z > box.z1 + 1) continue;
      st.stairs = [...(st.stairs || []), k];
    }
  }

  // The stairs of this floor you've found: [{ x, z, down }].
  knownStairs() {
    const d = this.data;
    const st = (this.state && this.state.stairs) || [];
    const out = [];
    if (st.includes('up') && d.up) out.push({ ...d.up, down: false });
    if (st.includes('down') && d.down) out.push({ ...d.down, down: true });
    return out;
  }

  // Everyone down here (with others in the world, any of you).
  partyHere() {
    const all = this.players();
    return all.length ? all : [this.game.player];
  }

  // Everyone down here, each as themselves (their own screen, scene and
  // words): what a master's waking or fall does to all of you.
  eachHere(fn) {
    const game = this.game;
    for (const q of this.partyHere()) game.asPlayer(q, () => fn(q));
  }

  // Its masters' health for as many of you as are down here now (someone
  // coming down, or going up, mid-fight: how far gone it is stays the same).
  scaleBosses(n = this.partyHere().length) {
    const k = partyHpScale(n);
    for (const c of this.creatures()) {
      if (!c.isBoss || !c.inst || c.dead) continue;
      const was = c.partyScale || 1;
      if (Math.abs(was - k) < 1e-6) continue;
      const full = c.hp >= c.maxHp;
      const rested = c.restHp !== undefined && c.restHp >= c.maxHp;
      const frac = c.hp / c.maxHp;
      c.maxHp = Math.max(1, Math.round((c.maxHp / was) * k));
      c.hp = full ? c.maxHp : Math.max(1, Math.min(c.maxHp, Math.round(c.maxHp * frac)));
      if (c.restHp !== undefined) c.restHp = rested ? c.maxHp : Math.max(1, Math.min(c.maxHp, Math.round((c.restHp / was) * k)));
      c.partyScale = k;
    }
  }

  update(dt) {
    const game = this.game;
    const p = game.player;
    const party = this.partyHere();
    // (Round 94) Someone waiting by the way on for the rest of you.
    this.waitTick(dt);
    // (Round 73) What you've seen of the floor, for its map (Round 91: each
    // of you, so the record has what guests have seen too).
    party.forEach((q, i) => noteSeen(this, q, i ? 0 : dt));
    this.scaleBosses(party.length);
    const near = (x, z, rx, rz) => party.some((q) => Math.abs(x - q.x) <= rx && Math.abs(z - q.z) <= rz);
    const inHall = (q, br, m = 0) => q.x >= br.x0 - m && q.x <= br.x1 + m && q.z >= br.z0 - m && q.z <= br.z1 + m;
    this.t += dt;
    // (Round 80) The master being fought with all of you in its hall: the
    // rest of the place holds still (see focused).
    this.focus = this.focused();
    const own = this.focus ? this.creatures().filter((c) => this.inFight(c)) : this.creatures();
    // (Fields the Overseer turned off, and what a master's done to its
    // hall, are put back in their time once a frame for every old place
    // at once: see Game.update.)
    this.markStairs();
    if (this.arriveT > 0) this.arriveT -= dt;
    // The dead stirring as you pass; golems waking.
    for (const c of own) {
      if (!c.dormant || c.dead) continue;
      if (c.waiting) {
        // (Struck where it waits, by you, from its hall or its doorway: it
        // wakes. Not for the wounds it settled back with, nor anything
        // that hurt it while you're nowhere near.)
        const br = this.data.bossRoom;
        const by = br && party.find((q) => !q.dead && inHall(q, br, 3));
        if (c.hp < (c.restHp ?? c.maxHp) && by) game.asPlayer(by, () => this.bossFight());
        c.restHp = Math.min(c.restHp ?? c.maxHp, c.hp);
        continue;
      }
      const d = Math.min(...party.map((q) => Math.max(Math.abs(c.x - q.x), Math.abs(c.z - q.z))));
      // (Round 73) And a fight close by rouses them: one of their own
      // already after you, a few paces off.
      const stirred = !c.guardian && own.some((o) => o !== c && !o.dead && !o.dormant && o.target && o.target.kind === 'player' && Math.max(Math.abs(o.x - c.x), Math.abs(o.z - c.z)) <= 6);
      if (d <= c.dormant || c.hp < c.maxHp || stirred) {
        this.wake(c);
        // (And the rest of its company with it: see world/deeps/.)
        if (c.group) for (const o of own) if (o !== c && o.group === c.group && o.dormant && !o.dead && !o.waiting) this.wake(o);
      }
    }
    // (Round 95) Its architect's works at work: see deeps.js.
    deepTick(this, dt, party);
    // Plates trodden on (by anyone: the dead set traps off too).
    for (const e of [...party, ...own]) {
      if (!e || e.dead || e.burrowed || e.S?.floats) continue;
      const k = `${e.x},${e.z}`;
      const prev = this.plateOn.get(e);
      if (prev === k) continue;
      this.plateOn.set(e, k);
      const id = game.world.getBlock(e.x, e.y, e.z);
      if (id === B.pressure_plate) this.plate(e.x, e.z, e);
      else if (id === B.kav_plate && e.kind === 'player') game.asPlayer(e, () => this.glyphPlate(e.x, e.z));
    }
    // A cracked floor giving way under you.
    if (this.crumble) {
      this.crumble.t -= dt;
      if (Math.random() < dt * 20) game.renderer.emit(this.crumble.x, FY - 0.5, this.crumble.z, { n: 1, color: ['#5a5650', '#3a3632'], up: 4, speed: 10, life: 0.4, oy: 8 });
      if (this.crumble.t <= 0) {
        const c = this.crumble;
        this.crumble = null;
        game.world.setBlock(c.x, FY - 1, c.z, B.air);
        const who = party.find((q) => q.x === c.x && q.z === c.z && !q.dead);
        if (who) return game.asPlayer(who, () => this.fall(c.x, c.z));
      }
    }
    // A dynamo floor's pylons, arcing between each pair in turn (a crackle
    // and sparks at both as it gathers).
    for (const ar of this.data.arcs || []) {
      if (!near(ar.a.x, ar.a.z, 18, 12) || (this.focus && !this.inHall(ar.a.x, ar.a.z, 4))) continue;
      ar.t = (ar.t ?? ar.phase) + dt;
      if (ar.t > 3.2 && Math.random() < dt * 14) for (const e of [ar.a, ar.b]) game.renderer.emit(e.x, FY + 1.4, e.z, { n: 1, color: ['#c8fbff', '#ffffff', '#5ad8f0'], up: 20, speed: 30, life: 0.25, glow: true });
      if (ar.t < 4.2) continue;
      ar.t = 0;
      const tiles = [];
      for (let x = Math.min(ar.a.x, ar.b.x) + 1; x < Math.max(ar.a.x, ar.b.x); x++) tiles.push({ x, z: ar.a.z });
      addHazard(game, { tiles, y: FY, dur: 1.1, dmg: Math.round(4 + this.floor * 0.6), kind: 'beam', from: ar.a, to: ar.b, color: [150, 220, 255], beamColor: '#ffffff', halo: '#5ad8f0', width: 2, trap: true, place: true });
      game.audio?.play('charge', ar.a);
    }
    // The Kavorent's emitters, firing across their halls in turn.
    for (const em of this.data.emitters) {
      if (!near(em.x, em.z, 16, 12) || (this.focus && !this.inHall(em.x, em.z, 4))) continue;
      em.t = (em.t ?? em.phase) + dt;
      if (em.t < 3.4) continue;
      em.t = 0;
      const to = { x: em.x + em.dx * (em.len + 1), z: em.z + em.dz * (em.len + 1) };
      const tiles = lineTiles(game, { x: em.x, y: FY, z: em.z }, to, em.len + 1);
      addHazard(game, { tiles, y: FY, dur: 1.0, dmg: Math.round(3 + this.floor * 0.6), kind: 'beam', from: { x: em.x, z: em.z }, to: tiles[tiles.length - 1] || to, color: [255, 70, 50], trap: true, place: true });
    }
    // (Round 71) An ancient place's rooms, doing what they do (see
    // ancient.js).
    if (this.data.anc) ancientTick(this, dt);
    // (Round 73) The Gullet's master, passing through above its hall.
    gulletPass(this, dt);
    // Into the master's hall: the gate comes down behind you, and it wakes.
    const br = this.data.bossRoom;
    const entrant = br && !this.rec.cleared && !this.fight && party.find((q) => !q.dead && inHall(q, br));
    if (entrant) game.asPlayer(entrant, () => this.bossFight());
    if (this.fight) this.updateFight(dt);
    // (Its dangers come for one of you at a time.)
    const up = party.filter((q) => !q.dead);
    const victim = up.length ? up[Math.floor(Math.random() * up.length)] : p;
    if (!this.focus) game.asPlayer(victim, () => this.placeDangers());
    this.spikesTick(dt);
    this.ambience(dt);
    // Notes left (an adventurer's remains): told as you come near. (A pack
    // someone fell and left: told to each of you, as theirs or yours.)
    for (const nt of this.focus ? [] : this.notes || []) {
      if (nt.told || (nt.floor !== undefined && nt.floor !== this.floor)) continue;
      const by = party.find((q) => Math.abs(nt.x - q.x) <= 3 && Math.abs(nt.z - q.z) <= 3 && !(nt.toldTo && nt.toldTo.has(q)));
      if (!by) continue;
      if (nt.pack) (nt.toldTo ||= new Set()).add(by);
      else nt.told = true;
      game.asPlayer(by, () => game.ui.msg(nt.pack ? packNote(game, nt.pack, by) : nt.text, '#c8b8a0'));
    }
  }

  bossDead() {
    return this.rec.cleared;
  }

  // ------------------------------------------------------------ the master
  // Into its hall: the gate crashes down behind you, it wakes (its name
  // across the top of the screen), and the music turns.
  bossFight() {
    if (this.fight || this.rec.cleared) return;
    const game = this.game;
    const p = game.player;
    const boss = this.creatures().filter((c) => c.isBoss && !c.dead && c.leash);
    if (!boss.length) return;
    const g = this.data.bossGate;
    // (Not on anyone still outside the hall: with others down here, it
    // comes down only once all of you are in.)
    const br0 = this.data.bossRoom;
    const shut = !game.isParty?.() || this.partyHere().every((q) => q.dead || !br0 || (q.x >= br0.x0 && q.x <= br0.x1 && q.z >= br0.z0 && q.z <= br0.z1));
    if (g && shut && !this.partyHere().some((q) => q.x === g.x && q.z === g.z)) {
      const cur = game.world.getBlock(g.x, FY, g.z);
      if (cur !== B.boss_gate && cur !== B.kav_gate) {
        game.world.setBlock(g.x, FY, g.z, this.kav ? B.kav_gate : B.boss_gate, g.rot);
        game.audio?.play('gate_slam', { x: g.x, z: g.z });
        game.renderer.emit(g.x, FY + 1, g.z, { n: 18, color: ['#8a8478', '#5a5650'], up: 20, speed: 50, life: 0.7, shape: 'puff' });
        this.eachHere(() => game.ui.msg('The gate crashes down behind you!', '#ff9060', true));
      }
    }
    for (const c of boss) {
      c.waiting = false;
      c.dormant = 0;
      c.target = p;
      c.face(p.x, p.z);
    }
    const lead = boss[0];
    const T = BOSS_TITLES[lead.species] || {};
    // (Its tier under its name, past the first: see bosstier.js.)
    const tier = lead.tier || 1;
    this.fight = { boss, name: T.name || lead.S.name, title: `${T.title || ''}${tier > 1 ? `${T.title ? ' · ' : ''}Tier ${roman(tier)}` : ''}`, tier, t: 0, frac: 1, trail: 1, hitT: -9, away: 0 };
    if (T.taunt) lead.say?.(T.taunt, 3.5, '#ff9080');
    // (On everyone's screen down here, not only the one who walked in.)
    // The camera goes to it as it wakes, and its fires catch (see
    // scenes.js): only the first time you come in; after, it's straight to
    // it. (Its waking scene once a place, not every time you come back.)
    const first = !this.metBoss && !this.rec.metBoss;
    let shown = false;
    this.eachHere(() => {
      game.shake = Math.min(1.4, (game.shake || 0) + 0.9);
      game.audio?.play('sting');
      game.renderer.flashScreen?.('#400000', 0.35);
      if (first && !game.scene) {
        game.scene = bossEntrance(game, this, boss);
        shown = true;
      }
    });
    if (shown) {
      this.metBoss = true;
      this.rec.metBoss = true;
    } else game.audio?.play('roar', lead);
  }

  updateFight(dt) {
    const f = this.fight;
    const game = this.game;
    f.t += dt;
    f.phaseT = (f.phaseT ?? 9) + dt;
    const alive = f.boss.filter((c) => !c.dead);
    const max = f.boss.reduce((n, c) => n + c.maxHp, 0);
    const frac = max ? alive.reduce((n, c) => n + Math.max(0, c.hp), 0) / max : 0;
    if (frac < f.frac - 1e-6) f.hitT = f.t;
    f.frac = frac;
    // (The pale trail behind the bar catches up a moment after each blow.)
    if (f.t - f.hitT > 0.5) f.trail = Math.max(f.frac, f.trail - dt * 0.45);
    if (!alive.length) return;
    // Out of its hall a while (back out the gate, or up the stairs): it
    // settles to wait for you again.
    const br = this.data.bossRoom;
    const party = this.partyHere();
    const inside = party.some((q) => !q.dead && q.x >= br.x0 && q.x <= br.x1 && q.z >= br.z0 && q.z <= br.z1);
    f.away = inside || party.every((q) => q.dead) ? 0 : f.away + dt;
    if (f.away > 5) {
      for (const c of alive) {
        c.waiting = true;
        c.dormant = 1;
        c.target = null;
        c.windup = null;
        c.act = null;
        c.hp = Math.min(c.maxHp, c.hp + Math.round(c.maxHp * 0.25));
        c.restHp = c.hp;
      }
      this.fight = null;
      settleAfflictions(game);
      this.eachHere(() => game.ui.msg('Behind you, the thing in the hall settles back to wait.', '#c8b8a0'));
    }
  }

  // It's dead: the gate grinds up of itself, and the hall's quiet.
  endFight() {
    const game = this.game;
    const g = this.data.bossGate;
    if (g) {
      const cur = game.world.getBlock(g.x, FY, g.z);
      if (cur === B.boss_gate || cur === B.kav_gate) game.world.setBlock(g.x, FY, g.z, cur === B.kav_gate ? B.air : B.boss_gate_open, g.rot);
      game.audio?.play('gate', { x: g.x, z: g.z });
    }
    if (this.fight) this.fallen = { name: this.fight.name, t: 0 };
    settleAfflictions(game, this.fight && this.fight.boss);
    this.fight = null;
    // (Its fall's scene plays the fanfare itself.)
    this.eachHere(() => {
      if (!(game.scene && game.scene.kind === 'boss_down')) game.audio?.play('victory');
    });
  }

  // ------------------------------------------------------------ its dangers
  // What a place does besides its dead and its beasts: a holdout's gongs
  // rouse the whole place when one of them sees you.
  placeDangers() {
    const game = this.game;
    const p = game.player;
    const type = this.rec.type;
    if (p.dead || this.arriveT > 0) return;
    // Gongs: whoever's after you strikes the nearest.
    if (type === 'holdout') {
      for (const c of this.creatures()) {
        if (c.dead || !c.target || c.target.kind !== 'player' || c.rang || c.isBoss) continue;
        const gong = this.data.gongs.find((q) => !q.rung && Math.max(Math.abs(q.x - c.x), Math.abs(q.z - c.z)) <= 9 && game.world.getBlock(q.x, FY, q.z) === B.gong);
        c.rang = true;
        if (gong) this.ringGong(gong, c);
      }
    }
    // (Round 73: and nothing else. The perils that once came for you
    // wherever you stood, every half-minute or so (the roof, the hands in
    // the earth, the vents, the surges, the ancient places' own), are gone:
    // what can hurt you down here is where it is, and can be seen.)
  }

  // A gong struck: the whole holdout knows you're here.
  ringGong(gong, by) {
    const game = this.game;
    const p = game.player;
    gong.rung = true;
    game.world.setState(gong.x, FY, gong.z, true);
    game.audio?.play('gong', gong);
    game.renderer.effect?.({ type: 'ring', wx: gong.x, wy: FY + 1, wz: gong.z, r0: 4, r1: 60, color: ['#f0c860', '#ffffff'], life: 0.9, oy: -6, flat: 0.5 });
    game.renderer.floatText(gong.x, FY + 2.4, gong.z, 'BONG!', '#f0c860');
    by.say?.('Alarm! To arms!', 2.5, '#ff9070');
    let n = 0;
    for (const c of this.creatures()) {
      if (c.dead || c.isBoss || c.waiting || Math.max(Math.abs(c.x - gong.x), Math.abs(c.z - gong.z)) > 24) continue;
      c.dormant = 0;
      c.target = p;
      c.rang = true;
      n++;
    }
    game.ui.msg(`A gong booms through the holdout: ${n > 1 ? 'they all know you\'re here!' : 'they know you\'re here!'}`, '#ffb080', true);
  }

  // ------------------------------------------------------------ the air
  // How the place sounds and moves round you: its own noises now and then
  // (drips and whispers in a barrow, a mine's groans and scuttling, a
  // crypt's chains, a holdout's fires), and its own motes in the dark.
  ambience(dt) {
    const game = this.game;
    // (Round one of you at a time, with others down here.)
    const party = this.partyHere();
    const p = party[Math.floor(Math.random() * party.length)];
    this.dripT -= dt;
    if (this.dripT <= 0) {
      this.dripT = 4 + Math.random() * 7;
      const sounds = this.T.ambient || ['drip'];
      // (Where one of you is: heard by whoever's near, with others down here.)
      game.audio?.play(sounds[Math.floor(Math.random() * sounds.length)], game.isParty?.() ? { x: p.x, z: p.z } : undefined);
    }
    if (this.kav) this.kavAir(dt);
    this.moteT -= dt;
    if (this.moteT > 0) return;
    this.moteT = 0.12;
    const x = p.x + Math.round((Math.random() - 0.5) * 22);
    const z = p.z + Math.round((Math.random() - 0.5) * 14);
    const c = this.pal?.motes || this.T.motes || ['#8a8a8a'];
    switch (this.rec.type) {
      case 'barrow':
        // Mist, low along the floor.
        game.renderer.emit(x, FY + 0.1, z, { n: 1, color: c, up: 2, speed: 5, life: 2.4, oy: 6, shape: 'puff', gravity: -2 });
        break;
      case 'mine':
        // Grit sifting down from the roof.
        if (Math.random() < 0.6) game.renderer.emit(x, FY + 2.6, z, { n: 1, color: c, up: -4, speed: 2, gravity: 60, life: 1.2, oy: -10 });
        break;
      case 'crypt':
        // Pale motes drifting up, like breath.
        game.renderer.emit(x, FY + 0.6, z, { n: 1, color: c, up: 6, speed: 3, gravity: -6, life: 2.2, glow: true });
        break;
      case 'grove':
        // Pollen and seed-fluff drifting down through the roots, glowing.
        game.renderer.emit(x, FY + 2.4, z, { n: 1, color: c, up: -3, speed: 3, gravity: 4, life: 2.6, glow: Math.random() < 0.4 });
        break;
      case 'forge':
        // Embers rising, and the heat shimmering off the floor.
        if (Math.random() < 0.6) game.renderer.emit(x, FY + 0.3, z, { n: 1, color: c, up: 10, speed: 4, gravity: -8, life: 1.4, glow: true });
        if (Math.random() < 0.1) game.renderer.emit(x, FY + 0.2, z, { n: 1, color: ['#8a5a40'], up: 2, speed: 3, life: 1.6, oy: 6, shape: 'puff', gravity: -3 });
        break;
      case 'grotto':
        // Drips off the roof, and bubbles off the pools.
        if (Math.random() < 0.5) game.renderer.emit(x, FY + 2.6, z, { n: 1, color: c, up: -2, speed: 1, gravity: 90, life: 0.9, oy: -10 });
        else game.renderer.emit(x, FY + 0.2, z, { n: 1, color: c, up: 4, speed: 2, gravity: -10, life: 1.2, glow: true });
        break;
      case 'catacomb':
      case 'vault':
      case 'gut':
      case 'saltworks':
      case 'warren':
      case 'mound':
      case 'broch':
        farMotes(game, this.rec.type, x, z, c);
        break;
      case 'athanor':
      case 'champion':
      case 'rift':
      case 'gullet':
        ancientMotes(game, this.rec.type, x, z, c);
        break;
      case 'holdout':
        // Smoke from the fires, and an ember now and then.
        game.renderer.emit(x, FY + 1.8, z, { n: 1, color: Math.random() < 0.15 ? ['#ff9030', '#ffd070'] : c, up: 4, speed: 4, gravity: -4, life: 1.8, shape: 'puff', glow: Math.random() < 0.15 });
        break;
      default:
        // Motes of the floor's own light, rising slow; and now and then a
        // haze of it along the floor.
        if (Math.random() < 0.55) game.renderer.emit(x, FY + 0.4 + Math.random(), z, { n: 1, color: c, up: 5, speed: 4, gravity: -5, life: 1.8, glow: true });
        if (Math.random() < 0.12) game.renderer.emit(x, FY + 0.1, z, { n: 1, color: [c[0]], up: 1, speed: 4, life: 2.6, oy: 6, shape: 'puff', gravity: -1 });
    }
  }

  // A Kavorent floor's machinery breathing round you: vents puffing, the
  // monoliths and light-screens shedding sparks, conduits spitting now and
  // then. (What's near is looked for twice a second.)
  kavAir(dt) {
    const game = this.game;
    const party = this.partyHere();
    const c = this.pal.motes;
    // In a room the blight's got into: its spores in the air and a whisper
    // (no more said: you can see it).
    for (const p of party) {
      const bl = (this.data.blighted || []).find((q) => p.x >= q.x0 && p.x <= q.x1 && p.z >= q.z0 && p.z <= q.z1);
      if (!bl) continue;
      if (Math.random() < dt * 9) game.renderer.emit(p.x + (Math.random() - 0.5) * 14, FY + 0.2 + Math.random() * 1.5, p.z + (Math.random() - 0.5) * 9, { n: 1, color: ['#b070e0', '#e090ff', '#7a3aa0'], up: 5, speed: 3, gravity: -5, life: 2, glow: true });
      if (Math.random() < dt * 0.08) game.audio?.play('whisper', p);
    }
    this.kavScanT = (this.kavScanT || 0) - dt;
    if (this.kavScanT <= 0) {
      this.kavScanT = 0.5;
      const got = [];
      const seen = new Set();
      const w = game.world;
      for (const p of party) {
        for (let z = p.z - 8; z <= p.z + 8; z++) {
          for (let x = p.x - 13; x <= p.x + 13; x++) {
            const k = x * 4096 + z;
            if (seen.has(k)) continue;
            seen.add(k);
            const id = w.getBlock(x, FY, z);
            if (id === B.kav_vent || id === B.kav_monolith || id === B.kav_holo || id === B.kav_conduit || id === B.kav_statue) got.push({ x, z, id });
          }
        }
      }
      this.kavNear = got;
    }
    for (const q of this.kavNear || []) {
      const r = Math.random();
      if (q.id === B.kav_vent) {
        if (r < dt * 3) game.renderer.emit(q.x, FY + 0.15, q.z, { n: 1, color: ['#d8e4ec', '#9aa8b8', c[1]], up: 14, speed: 3, gravity: -10, life: 1.3, shape: 'puff' });
        if (r < dt * 0.06 && party.some((p) => Math.abs(q.x - p.x) + Math.abs(q.z - p.z) < 6)) game.audio?.play('hiss', q);
      } else if (q.id === B.kav_monolith) {
        if (r < dt * 2) game.renderer.emit(q.x, FY + 1 + Math.random() * 1.6, q.z, { n: 1, color: c, up: 6, speed: 3, gravity: -8, life: 1.2, glow: true });
      } else if (q.id === B.kav_holo) {
        if (r < dt * 1.5) game.renderer.emit(q.x, FY + 1.8, q.z, { n: 2, color: c, up: 2, speed: 9, life: 0.4, glow: true });
      } else if (q.id === B.kav_statue) {
        if (r < dt * 0.6) game.renderer.emit(q.x, FY + 2.3, q.z, { n: 1, color: c, up: 2, speed: 2, gravity: -2, life: 1.6, glow: true });
      } else if (r < dt * 0.35) {
        game.renderer.emit(q.x, FY + 0.6, q.z, { n: 6, color: ['#ffffff', c[0]], up: 12, speed: 26, gravity: 90, life: 0.45, glow: true });
      }
    }
  }

  // ------------------------------------------------------------ stepping
  // You've stepped onto (x, y, z).
  onStep(x, y, z) {
    const game = this.game;
    if (this.arriveT > 0) return;
    const below = game.world.getBlock(x, y - 1, z);
    if (below === B.stairs_down || below === B.mine_shaft) return this.changeFloor(1);
    if (below === B.cracked_floor && !this.crumble) {
      this.crumble = { x, z, t: 0.6 };
      game.ui.msg('The floor cracks under your feet!', '#ffb080', true);
      game.audio?.play('crumble');
      game.shake = Math.min(1, (game.shake || 0) + 0.3);
    }
    const at = game.world.getBlock(x, y, z);
    if (at === B.stairs_up) return this.changeFloor(-1);
    if (below === B.kav_lift && !this.liftTold) {
      this.liftTold = true;
      game.ui.msg('A lift platform, humming under your feet. (Click it, or face it and press F, to ride it.)', '#5ad8f0');
    }
    return false;
  }

  // Through the floor, onto the next one down (hurt a little).
  fall(x, z) {
    const game = this.game;
    if (this.floor + 1 >= this.rec.depth) return false;
    game.ui.msg('The floor gives way!', '#ff9060');
    game.audio?.play('crumble');
    this.changeFloor(1, { x, z }, true);
    game.damage(game.player, 3, null);
    game.shake = 1;
    return true;
  }

  // A loose flagstone trodden on: the slits along it fire.
  plate(x, z, by) {
    const game = this.game;
    const pl = this.data.plates.find((q) => q.x === x && q.z === z);
    if (!pl) return;
    game.audio?.play('click', { x, z });
    if (by === game.player) game.renderer.floatText(x, FY + 1.6, z, 'click!', '#e0c8a0');
    for (const s of pl.slits) {
      const to = { x: s.x + s.dx * 12, z: s.z + s.dz * 12 };
      const tiles = lineTiles(game, { x: s.x, y: FY, z: s.z }, to, 12);
      addHazard(game, { tiles, y: FY, dur: 0.45, dmg: Math.round(3 + this.floor + (this.rec.level || 1)), kind: 'dart', from: { x: s.x, z: s.z }, to: tiles[tiles.length - 1] || to, color: [255, 200, 120], trap: true, place: true });
    }
  }

  // A glyph plate trodden on: is it the one the console wants?
  glyphPlate(x, z) {
    const game = this.game;
    for (const con of this.data.consoles) {
      const pl = con.plates.find((q) => q.x === x && q.z === z);
      if (!pl || this.state.solved[`${con.x},${con.z}`]) continue;
      const key = `${con.x},${con.z}`;
      if (con.order) {
        const step = this.state.step[key] || 0;
        if (con.order[step] === con.plates.indexOf(pl)) {
          this.state.step[key] = step + 1;
          game.renderer.emit(x, FY + 0.5, z, { n: 6, color: ['#7affb0', '#ffffff'], up: 14, life: 0.5, glow: true });
          game.audio?.play('rune', { x, z });
          if (step + 1 >= con.order.length) this.solve(con);
        } else {
          this.state.step[key] = 0;
          this.zap(x, z);
        }
      } else if (con.plates.indexOf(pl) === con.answer) this.solve(con);
      else this.zap(x, z);
      return;
    }
  }

  zap(x, z) {
    const game = this.game;
    game.ui.msg('The glyph flares red under your feet!', '#ff7060', true);
    addHazard(game, { tiles: [{ x, z }], y: FY, dur: 0.15, dmg: 3, stun: 0.5, kind: 'burst', center: { x, z }, color: [255, 80, 60], trap: true, place: true });
  }

  solve(con) {
    const game = this.game;
    const w = game.world;
    this.state.solved[`${con.x},${con.z}`] = true;
    w.setState(con.x, FY, con.z, true);
    for (const f of con.fields || []) {
      for (const y of [FY, FY + 1]) if (w.getBlock(f.x, y, f.z) === B.kav_field) w.setBlock(f.x, y, f.z, B.air);
      game.renderer.emit(f.x, FY + 1, f.z, { n: 16, color: ['#5ad8f0', '#e0fbff'], up: 30, speed: 30, life: 0.7, glow: true });
    }
    if (con.cache) game.ui.msg('Somewhere in the room, a cache unseals with a sigh of air.', '#7affb0');
    game.ui.msg('The console chimes. The way is open.', '#7affb0');
    game.audio?.play('secret');
    game.lightDirty = true;
  }

  // ------------------------------------------------------------ hands on
  // (x, y, z) clicked (or faced and F pressed). True if it was ours.
  interact(x, y, z, b) {
    const game = this.game;
    const w = game.world;
    const p = game.player;
    // (Round 95) What a place's architect set down: see deeps.js.
    if (deepInteract(this, x, y, z, b)) return true;
    switch (b.interact) {
      case 'idol':
        this.blessing(x, z);
        return true;
      case 'stairs':
        if (b.id === B.stairs_up) this.changeFloor(-1);
        else this.changeFloor(1);
        return true;
      case 'kav_lift': {
        // A ride up or down its shaft (see scenes.liftRide).
        const d = this.data;
        if (game.scene) return true;
        const n = this.rec.depth;
        if (d.up && d.up.x === x && d.up.z === z) {
          if (this.floor === 0) game.scene = liftRide(game, -1, () => this.leave(), 'To the surface');
          else if (this.readyToGo(-1, 'lift')) game.scene = liftRide(game, -1, () => this.changeFloor(-1, null, true), `Floor ${this.floor} of ${n}`);
        } else if (d.down && d.down.x === x && d.down.z === z && this.readyToGo(1, 'lift')) game.scene = liftRide(game, 1, () => this.changeFloor(1, null, true), `Floor ${this.floor + 2} of ${n}`);
        return true;
      }
      case 'lever': {
        const on = !w.getState(x, y, z);
        w.setState(x, y, z, on);
        game.audio?.play('lever', { x, z });
        const lv = this.data.levers.find((q) => q.x === x && q.z === z);
        if (lv) {
          for (const g of lv.gates) {
            const cur = w.getBlock(g.x, FY, g.z);
            if (cur === B.portcullis || cur === B.portcullis_up) w.setBlock(g.x, FY, g.z, on ? B.portcullis_up : B.portcullis, g.rot);
          }
          game.audio?.play('gate');
          game.ui.msg(on ? 'Somewhere, chains rattle and an iron gate grinds up.' : 'Somewhere, an iron gate crashes down.', '#c8c8c8');
          game.shake = Math.min(1, (game.shake || 0) + 0.2);
        }
        const dr = this.data.drains.find((q) => q.lever.x === x && q.lever.z === z);
        if (dr && on && !this.state.solved[`drain${x},${z}`]) {
          this.state.solved[`drain${x},${z}`] = true;
          const lava = dr.water.some((q) => w.getBlock(q.x, q.y ?? FY, q.z) === B.lava);
          // (Lava sunk in the floor leaves the floor behind it, scorched
          // black; water over the floor, just the floor.)
          for (const q of dr.water) {
            const y = q.y ?? FY;
            const cur = w.getBlock(q.x, y, q.z);
            // (Round 114: water let into the floor leaves its floor.)
            if (cur === B.water || cur === B.lava) w.setBlock(q.x, y, q.z, q.y === undefined ? B.air : cur === B.lava ? (B.basalt ?? q.floor ?? B.stone) : (q.floor ?? B.stone));
          }
          // (On Kharos the pool's of lava: drained, it runs off down a
          // channel somewhere below.)
          game.ui.msg(lava ? 'A sluice grinds open: the lava runs away down some channel below, hissing.' : 'A sluice opens: the black water drains away with a long gurgle.', lava ? '#ffb070' : '#80c8e0');
          game.audio?.play('pour');
          for (const c of this.creatures()) if (c.submerged) {
            c.submerged = false;
            c.stunT = 0.5;
          }
        }
        return true;
      }
      case 'portcullis':
        game.ui.msg('The iron gate won\'t budge. There must be a lever somewhere.', '#c8c8c8');
        return true;
      case 'boss_gate': {
        const g = this.data.bossGate;
        const shut = b.id !== B.boss_gate_open;
        const open = b.id === B.kav_gate ? B.air : B.boss_gate_open;
        if (!shut) {
          game.ui.msg('The great gate stands open.', '#c8c8c8');
          return true;
        }
        // (From inside, with its master alive: heaved up, slowly, and only
        // while it isn't looking.)
        const inside = !!g && (p.x - g.x) * g.ox + (p.z - g.z) * g.oz < 0;
        if (inside && this.fight && this.fight.boss.some((c) => !c.dead && c.target === p && c.distTo(p) < 5)) {
          game.ui.msg('You can\'t get the gate up with that thing on your back!', '#ff9060', true);
          game.audio?.play('error');
          return true;
        }
        w.setBlock(x, FY, z, open, g ? g.rot : 0);
        game.audio?.play('gate', { x, z });
        game.shake = Math.min(1, (game.shake || 0) + 0.25);
        game.ui.msg(this.rec.cleared ? 'The gate grinds up.' : inside ? 'You heave the great gate up, and it holds.' : 'The great gate grinds up. Beyond it, something waits in the dark.', '#e0c890');
        return true;
      }
      case 'sealed': {
        const key = b.id === B.kav_seal ? 'kav_key' : 'sigil';
        if (countItem(p.inv, key) <= 0) {
          game.ui.msg(b.id === B.kav_seal ? 'A vault seal: a hollow in it the shape of a glyph key. Something on this floor carries one.' : 'A sealed door, its sigil cut deep. Whoever holds the sigil to it is somewhere on this floor.', '#e0c890');
          return true;
        }
        removeItem(p.inv, key, 1);
        for (const yy of [FY, FY + 1]) if (w.getBlock(x, yy, z) === b.id) w.setBlock(x, yy, z, B.air);
        game.renderer.emit(x, FY + 1, z, { n: 20, color: b.id === B.kav_seal ? ['#5ad8f0', '#ffffff'] : ['#e8c060', '#ffffff'], up: 30, speed: 40, life: 0.8, glow: true });
        game.ui.msg('The seal turns, and the door grinds open.', '#ffe070');
        game.audio?.play('secret');
        game.audio?.play('gate');
        return true;
      }
      case 'coffin': {
        const open = w.getState(x, y, z);
        if (open) {
          const slots = w.getContainer(x, y, z);
          game.ui.openContainer(b.label, slots, { x, y, z, owner: null });
          return true;
        }
        w.setState(x, y, z, true);
        game.audio?.play('creak', { x, z });
        const cf = this.data.coffins.find((q) => q.x === x && q.z === z);
        if (cf && cf.ghoul && !this.state.solved[`coffin${x},${z}`]) {
          this.state.solved[`coffin${x},${z}`] = true;
          const at = game.findFreeSpot(x, z + 1, FY);
          const c = this.spawn('ghoul', at.x, at.y, at.z);
          c.target = p;
          game.renderer.emit(x, FY + 1, z, { n: 16, color: ['#8a8270', '#3a3428', '#d8d0b8'], up: 30, speed: 40, life: 0.6 });
          game.audio?.play('scream', c);
          game.ui.msg('Something bursts out of the coffin!', '#ff9060');
        } else game.ui.msg('You shove the lid aside.', '#c8c8c8');
        return true;
      }
      case 'brazier': {
        if (w.getState(x, y, z)) return true;
        const held = p.heldItem();
        const fire = held === 'torch' || held === 'lantern' || p.equip.shield === 'torch' || p.equip.shield === 'lantern';
        if (!fire) {
          game.ui.msg('A brazier, gone cold. You\'d need a flame to light it.', '#c8c8c8');
          return true;
        }
        w.setState(x, y, z, true);
        game.lightDirty = true;
        game.audio?.play('fire', { x, z });
        game.renderer.emit(x, FY + 1, z, { n: 10, color: ['#ffb040', '#ffe070'], up: 30, life: 0.6 });
        for (const set of this.data.braziers) {
          if (this.state.solved[`br${set.reward.x},${set.reward.z}`]) continue;
          if (!set.set.every((q) => w.getState(q.x, FY, q.z))) continue;
          this.state.solved[`br${set.reward.x},${set.reward.z}`] = true;
          game.ui.msg('The last brazier catches, and the altar answers: something shines on it.', '#ffe070');
          game.audio?.play('secret');
          const item = set.relic || 'old_blueprint';
          game.spawnDrop(item, 1, set.reward.x, FY, set.reward.z, true);
          if (!set.relic) game.spawnDrop('old_coin', 4, set.reward.x, FY, set.reward.z, true);
          game.renderer.effect?.({ type: 'ring', wx: set.reward.x, wy: FY, wz: set.reward.z, r0: 2, r1: 26, color: ['#ffe070', '#ffffff'], life: 0.8, oy: 4, flat: 0.5 });
        }
        return true;
      }
      case 'kav_console': {
        const con = this.data.consoles.find((q) => q.x === x && q.z === z);
        if (!con) {
          game.ui.msg('Glyphs scroll across the console, meaning nothing you can read.', '#5ad8f0');
          return true;
        }
        if (this.state.solved[`${con.x},${con.z}`]) {
          game.ui.msg('The console glows a steady green.', '#7affb0');
          return true;
        }
        game.audio?.play('rune', { x, z });
        if (con.order) game.ui.msg(`The console shows three glyphs, one after another: ${con.order.map((i) => GLYPHS[con.plates[i].glyph]).join(', then ')}. (Tread the plates in that order.)`, '#5ad8f0');
        else game.ui.msg(`The console shows a single glyph: ${GLYPHS[con.plates[con.answer].glyph]}. (Tread the plate that bears it.)`, '#5ad8f0');
        return true;
      }
      case 'kav_node': {
        if (!w.getState(x, y, z)) {
          game.ui.msg('The node is dark.', '#c8c8c8');
          return true;
        }
        w.setState(x, y, z, false);
        game.lightDirty = true;
        game.audio?.play('thunder', { x, z });
        game.renderer.emit(x, FY + 1, z, { n: 14, color: ['#5af0c8', '#ffffff', '#fff8a0'], up: 30, speed: 50, life: 0.5, glow: true });
        game.damage(p, 1, null);
        for (const nd of this.data.nodes) {
          if (nd.set && nd.set.some((q) => q.x === x && q.z === z) && nd.set.every((q) => !w.getState(q.x, FY, q.z)) && !this.state.solved[`rx${x},${z}`]) {
            for (const q of nd.set) this.state.solved[`rx${q.x},${q.z}`] = true;
            for (const f of nd.field || []) for (const yy of [FY, FY + 1]) if (w.getBlock(f.x, yy, f.z) === B.kav_field) w.setBlock(f.x, yy, f.z, B.air);
            game.ui.msg('The ring of nodes is dark: the housing in the middle of the room opens.', '#7affb0');
            game.audio?.play('secret');
          }
        }
        return true;
      }
    }
    return false;
  }

  // A container in here, opened: a glyph-locked cache stays shut.
  locked(x, z) {
    for (const con of this.data.consoles) if (con.cache && con.cache.x === x && con.cache.z === z && !this.state.solved[`${con.x},${con.z}`]) return true;
    return false;
  }

  // ------------------------------------------------------------ the dead
  onKill(e) {
    const game = this.game;
    if (e.spawnId !== undefined && !this.state.killed.includes(e.spawnId)) this.state.killed.push(e.spawnId);
    // (Round 97) Its bones, where one of a crypt's dead fell: see
    // game/cryptwork.js.
    deepKilled(this, e);
    // One of the Overseer's sentinels: the last of them, and its shield
    // breaks. (The Overseer gone: its sentinels go dark and fall.)
    if (e.sentinel) sentinelDown(game, e);
    if (e.species === 'overseer' && e.sentinels) {
      for (const s of e.sentinels) {
        if (s.dead) continue;
        s.sentinel = null;
        game.renderer.emit(s.x, s.y + 1.2, s.z, { n: 10, color: ['#5ad8f0', '#8a8478'], up: 20, speed: 30, life: 0.6, glow: true });
        game.kill(s, null);
      }
    }
    // One the blight was in: it bursts into a cloud of spores.
    if (e.infected && !e.sporeless) sporeCloud(game, e, 1, null);
    // A mimic: what was in it spills out, and something it swallowed
    // whole: a piece of somebody's arms or armour.
    if (e.mimicLoot) {
      for (const it of e.mimicLoot) game.spawnDrop(it.item, it.count, e.x, e.y, e.z, true);
      e.mimicLoot = null;
      this.dropGear(e, 1, lootTier(this.rec, this.floor));
    }
    if (e.carries) {
      game.spawnDrop(e.carries, 1, e.x, e.y, e.z, true);
      game.ui.msg(e.carries === 'sigil' ? `${e.S.name} drops a bronze sigil.` : e.carries === 'kav_key' ? `${e.S.name} drops a glyph key.` : `${e.S.name} drops ${(ITEMS[e.carries]?.name || 'a key').toLowerCase()}.`, '#ffe070');
    }
    const masters = this.data.spawns.filter((s) => s.boss);
    const master = e.spawnId !== undefined && masters.some((s) => s.id === e.spawnId);
    // (Two of them: the one left takes it hard.)
    if (master && !masters.every((s) => this.state.killed.includes(s.id))) {
      for (const c of this.creatures()) if (!c.dead && c.isBoss && c !== e) bossRage(game, c, e);
      return;
    }
    if (e.isBoss && master && !this.rec.cleared) {
      game.sim.dungeons.cleared(this.rec, 'you');
      // Its fall: the world slowed, the camera on it as it comes apart (on
      // everyone's screen down here).
      this.eachHere(() => {
        if (!game.scene || game.scene.kind === 'boss_in') game.scene = bossDefeat(game, this, e);
      });
      this.endFight(true);
      // (Round 139) A relic: rare off a master, and the only way to come
      // by one; a master of the third tier always keeps one about it.
      if (!this.kav && ((e.tier || this.rec.tier || 1) >= 3 || Math.random() < RELIC_DROP)) {
        const keys = Object.keys(RELICS);
        const rk = keys[Math.floor(Math.random() * keys.length)];
        game.spawnDrop(`relic_${rk}`, 1, e.x, e.y, e.z, true);
        game.renderer.emit(e.x, e.y + 1.6, e.z, { n: 30, color: [RELICS[rk].color, '#ffffff', '#fff4c0'], up: 50, speed: 36, life: 1.2, glow: true, shape: 'star' });
        this.eachHere(() => game.ui.msg(`Something of power was kept about it: the ${RELICS[rk].name}, a relic!`, RELICS[rk].color));
      }
      // And the arms and armour of those who came down before you and
      // didn't go back up: one piece or two, the best of the place's.
      // (Round 132: one, and a second only off a great master.)
      const btier = e.tier || this.rec.tier || 1;
      this.dropGear(e, btier >= 3 && Math.random() < 0.5 ? 2 : 1, lootTier(this.rec, this.floor) + 1, true);
      // (Round 132) And what the place was made of, for the forge: one or
      // two of its materials, rarer off a greater master (see
      // world/smithmats.js).
      const mats = bossMaterials(btier, { chance: (q) => Math.random() < q, int: (a, b) => a + Math.floor(Math.random() * (b - a + 1)), float: (a, b) => a + Math.random() * (b - a) });
      for (const m of mats) game.spawnDrop(m, 1, e.x, e.y, e.z, true);
      if (mats.length) {
        const best = mats.map((m) => ITEMS[m]).sort((a, b) => (RARITY[b.smithMat]?.n || 0) - (RARITY[a.smithMat]?.n || 0))[0];
        game.renderer.emit(e.x, e.y + 1.2, e.z, { n: 18, color: [RARITY[best.smithMat].color, '#ffffff'], up: 36, speed: 28, life: 1, glow: true, shape: 'star' });
        this.eachHere(() => game.ui.msg(`It leaves ${mats.map((m) => `${ITEMS[m].name} (${RARITY[ITEMS[m].smithMat].name.toLowerCase()})`).join(' and ')}: a smith's material.`, RARITY[best.smithMat].color));
      }
      // (Round 72) An evolved master: its own thing, and the best arms and
      // armour there are (see evolvedgear.js).
      dropEvolvedLoot(this, e);
      // (Round 61) A time crystal of its tier: with it, a beaten place can
      // be turned back to what it was, and harder (see timecrystal.js).
      const tier = e.tier || this.rec.tier || 1;
      game.spawnDrop(`time_crystal_${tier}`, 1, e.x, e.y, e.z, true);
      game.renderer.emit(e.x, e.y + 1.6, e.z, { n: 24, color: [CRYSTAL_COLORS[tier], '#ffffff', '#c8a0ff'], up: 50, speed: 30, life: 1.2, glow: true, shape: 'star' });
      this.eachHere(() => game.ui.msg(`A time crystal (tier ${roman(tier)}) hangs in the air where it fell, ticking. Hold it at the way into a beaten place and use it to turn that place back.`, CRYSTAL_COLORS[tier]));
      // (Round 69) The master of a sunken place (a drowned crypt, a tide
      // grotto, a drowned broch, a leviathan's gut, a sea cave): now and
      // then, a ship it took down, in a bottle.
      if (sunkenPlace(this.rec) && Math.random() < SUNKEN_SHIP_CHANCE) {
        const type = ['sloop', 'sloop', 'brigantine', 'galleon', 'frigate'][Math.floor(Math.random() * 5)];
        game.spawnDrop(`ship_${type}`, 1, e.x, e.y, e.z, true);
        game.renderer.emit(e.x, e.y + 1.2, e.z, { n: 20, color: ['#c8e8ff', '#ffffff', '#80b8e0'], up: 40, speed: 30, life: 1, glow: true, shape: 'star' });
        this.eachHere(() => game.ui.msg(`Something rolls out of the wrack where it fell: a ${type} in a bottle!`, '#a0d8ff'));
      }
      // What's left of the power it kept about it: one to three relic
      // shards (see relics.fitShard).
      const shards = 1 + Math.floor(Math.random() * 3);
      game.spawnDrop('relic_shard', shards, e.x, e.y, e.z, true);
      game.renderer.emit(e.x, e.y + 1.4, e.z, { n: 14 + shards * 6, color: ['#e0b8ff', '#ffffff', '#a060e0'], up: 40, speed: 34, life: 1, glow: true, shape: 'star' });
      this.eachHere(() => game.ui.msg(`${shards === 1 ? 'A relic shard glitters' : `${shards} relic shards glitter`} where it fell.`, '#e0b8ff'));
      this.eachHere(() => game.ui.msg(`${e.S.name} falls. ${cap(this.rec.name)} is beaten!`, '#ffe070'));
      // The rest of the place's things lose heart (the dead fall still);
      // its images and its brood go with it.
      for (const c of this.creatures()) {
        if (c.dead || c === e) continue;
        if (c.master === e || c.species === 'egg_sac') game.kill(c, null);
        else if ((c.S.undead || c.S.construct) && Math.max(Math.abs(c.x - e.x), Math.abs(c.z - e.z)) < 20) c.stunT = 3;
      }
      if (this.kav) {
        this.eachHere(() => game.ui.msg('The ruin\'s hum dies away. Somewhere above, the runes on the spire go out.', '#5ad8f0'));
        // (Two cores in it, and its Eye: see its drops.)
        game.spawnDrop('kav_core', 2, e.x, e.y, e.z, true);
        this.rec.cores = Math.max(0, (this.rec.cores ?? 4) - 2);
      }
    }
  }

  // ------------------------------------------------------------ saving
  serialize() {
    this.saveFloor();
    const p = this.game.player;
    return { id: this.rec.id, floor: this.floor, x: p.x, z: p.z, surface: this.surface, carried: this.carried || null };
  }

  // A block you've set down here.
  notePlaced(x, y, z) {
    (this.placed ||= new Set()).add(`${x},${y},${z}`);
  }

  // ------------------------------------------------------------ spikes
  // Each spike comes round in its turn: down a while, a rattle (a puff of
  // grit, a click if you're near), then up; anyone standing on it as it
  // comes up, or who steps onto it while it's up, is hurt.
  spikesTick(dt) {
    const game = this.game;
    const w = game.world;
    const party = this.partyHere();
    const near = (x, z, rx, rz) => party.some((q) => Math.abs(x - q.x) <= rx && Math.abs(z - q.z) <= rz);
    const within = (x, z, d) => party.some((q) => Math.abs(x - q.x) + Math.abs(z - q.z) < d);
    const list = this.data.spikes || [];
    if (!list.length) return;
    const dmg = Math.round(4 + this.floor + (this.rec.level || 1));
    this.spikeHit = this.spikeHit || new Map();
    for (const [e, t] of this.spikeHit) if (t - dt <= 0) this.spikeHit.delete(e);
    else this.spikeHit.set(e, t - dt);
    for (const sp of list) {
      if (!near(sp.x, sp.z, 20, 14) || (this.focus && !this.inHall(sp.x, sp.z, 3))) continue;
      if (w.getBlock(sp.x, FY, sp.z) !== B.spikes) continue;
      const ph = (this.t + sp.phase) % SPIKE_CYCLE;
      const up = ph > SPIKE_CYCLE - 1;
      const warn = !up && ph > SPIKE_CYCLE - 1.45;
      if (warn && !sp.warned) {
        sp.warned = true;
        game.renderer.emit(sp.x, FY + 0.05, sp.z, { n: 4, color: ['#8a8478', '#5a5650'], up: 8, speed: 10, life: 0.4, shape: 'puff' });
        if (within(sp.x, sp.z, 7)) game.audio?.play('click', sp);
      }
      if (up !== w.getState(sp.x, FY, sp.z)) {
        w.setState(sp.x, FY, sp.z, up);
        if (up) {
          sp.warned = false;
          if (within(sp.x, sp.z, 9)) game.audio?.play('spikes', sp);
        }
      }
      if (!up) continue;
      for (const e of [...party, ...(this.focus ? this.creatures().filter((c) => this.inFight(c)) : this.creatures())]) {
        if (!e || e.dead || e.burrowed || e.S?.floats || e.x !== sp.x || e.z !== sp.z || this.spikeHit.has(e)) continue;
        if (e.kind !== 'player' && (e.S?.construct || e.isBoss)) continue;
        // (Not while you're busy in your pack or a chest.)
        if (e.kind === 'player' && game.rummaging?.(e)) continue;
        this.spikeHit.set(e, 0.9);
        game.damage(e, e.kind === 'player' ? dmg : Math.round(dmg * 1.5), null);
        game.renderer.emit(e.x, FY + 0.4, e.z, { n: 8, color: ['#c82a2a', '#e8e0d0'], up: 30, speed: 30, life: 0.5 });
      }
    }
  }

  // ------------------------------------------------------------ the idol
  // Lay a hand on it: one blessing, chosen by it (strength in your arm,
  // speed in your feet, breath in your lungs, or your wounds closed), and
  // its eyes go dark.
  blessing(x, z) {
    const game = this.game;
    const w = game.world;
    const p = game.player;
    if (!w.getState(x, FY, z)) {
      game.ui.msg('The idol\'s eyes are dark. Whatever it had to give, it\'s given.', '#a8a098');
      return;
    }
    w.setState(x, FY, z, false);
    game.lightDirty = true;
    const now = game.day * 1440 + game.minute;
    const pick = BLESSINGS[hash4(this.rec.seed, x, z, this.floor) % BLESSINGS.length];
    if (pick.heal) {
      p.hp = p.maxHp;
      game.renderer.flashScreen?.('#a0ffb0', 0.3);
    } else {
      p.buffs = (p.buffs || []).filter((q) => q.combat !== pick.combat || q.until <= now);
      p.buffs.push({ combat: pick.combat, n: pick.n, until: now + 60, name: pick.name });
    }
    game.ui.msg(`You lay a hand on the idol. ${pick.text}`, '#ffe070', true);
    game.audio?.play('secret');
    game.renderer.emit(x, FY + 1.2, z, { n: 24, color: ['#ffe070', '#ffffff', '#ffc040'], up: 40, speed: 40, life: 0.9, glow: true });
    game.renderer.emit(p.x, p.y + 1, p.z, { n: 16, color: ['#ffe070', '#ffffff'], up: 30, speed: 20, life: 0.8, glow: true, gravity: -20 });
  }

  // `n` pieces of arms or armour where `e` fell (see dungeongen.gearFor;
  // `boss`: a master's, a star better), and everyone down here told what.
  dropGear(e, n, tier, boss = false) {
    const game = this.game;
    const rng = {
      chance: (p) => Math.random() < p,
      int: (a, b) => a + Math.floor(Math.random() * (b - a + 1)),
      float: (a, b) => a + Math.random() * (b - a),
      pick: (a) => a[Math.floor(Math.random() * a.length)],
    };
    const got = [];
    for (let i = 0; i < n; i++) {
      const k = gearFor(this.rec.type, tier, rng, this.T, boss, FAR_LOOT[this.rec.isle] ? this.rec.isle : false);
      if (!k || !ITEMS[k]) continue;
      game.spawnDrop(k, 1, e.x, e.y, e.z, true);
      got.push(ITEMS[k].name);
    }
    if (got.length) {
      const name = e.S && e.S.name ? e.S.name : 'It';
      this.eachHere(() => game.ui.msg(`${name} leaves ${got.join(' and ')}.`, '#ffe070'));
    }
    return got;
  }

  // ------------------------------------------------------------ mimics
  // A chest you reach for that has teeth: it wakes (what was in it in its
  // belly, to spill when it dies). Returns whether it was one.
  wakeMimic(x, y, z) {
    const game = this.game;
    const w = game.world;
    if (y !== FY || w.getBlock(x, FY, z) !== B.chest) return false;
    const m = (this.data.mimics || []).find((q) => q.x === x && q.z === z);
    const key = `${x},${z}`;
    this.state.mimics = this.state.mimics || [];
    if (!m || this.state.mimics.includes(key)) return false;
    this.state.mimics.push(key);
    const loot = (w.getContainer(x, FY, z) || []).filter(Boolean).map((q) => ({ ...q }));
    w.setBlock(x, FY, z, B.air);
    const c = this.spawn('mimic', x, FY, z);
    c.mimicLoot = loot;
    c.mimicHome = { x, z };
    c.target = game.player;
    c.attackCd = 0.4;
    game.ui.msg('The chest has teeth!', '#ff9060', true);
    game.audio?.play('roar', c);
    game.shake = Math.max(game.shake || 0, 0.5);
    game.renderer.emit(x, FY + 0.6, z, { n: 14, color: ['#7a5232', '#f0e8d0', '#c84050'], up: 30, speed: 40, life: 0.6 });
    return true;
  }

  // Off the floor with a mimic still about: it settles back into a chest
  // where it was (what it held back in it) to wait for you again.
  settleMimics() {
    const game = this.game;
    for (const c of this.creatures()) {
      if (c.dead || c.species !== 'mimic' || !c.mimicHome) continue;
      const { x, z } = c.mimicHome;
      if (game.world.getBlock(x, FY, z) !== B.air) continue;
      game.world.setBlock(x, FY, z, B.chest, 0);
      const slots = game.world.getContainer(x, FY, z);
      slots.fill(null);
      for (const it of c.mimicLoot || []) addItem(slots, it.item, it.count);
      this.state.mimics = (this.state.mimics || []).filter((k) => k !== `${x},${z}`);
      c.mimicHome = null;
    }
  }

  // ------------------------------------------------------------ what you found
  // What you've found down here and still have about you (more of a thing
  // than you came down with): [item, how many].
  unbound() {
    if (!this.carried) return [];
    const out = [];
    for (const [k, n] of holdings(this.game.player)) {
      const d = n - (this.carried[k] || 0);
      if (d > 0) out.push([k, d]);
    }
    return out;
  }

  // Fallen down here: what you found comes out of your pack (off your back,
  // out of your hands), and half your coin with it, and it lies where you
  // fell in a pack of its own, kept with the floor for when you come back
  // for it. (Not in a place that's beaten and shut behind you: nothing
  // down there keeps it from you.) What's in it: [item, how many].
  spill() {
    const game = this.game;
    const p = game.player;
    if (this.rec.cleared && !this.kav) return [];
    const out = [];
    for (const [k, n] of this.unbound()) {
      let left = n;
      const inv = Math.min(left, countItem(p.inv, k));
      if (inv > 0) {
        removeItem(p.inv, k, inv);
        left -= inv;
      }
      for (const slot of Object.keys(p.equip || {})) {
        if (left > 0 && p.equip[slot] === k) {
          p.equip[slot] = null;
          left--;
        }
      }
      if (n - left > 0) out.push([k, n - left]);
    }
    const coins = countItem(p.inv, 'coin');
    if (coins > 0) {
      const lost = Math.ceil(coins / 2);
      removeItem(p.inv, 'coin', lost);
      const c = out.find((q) => q[0] === 'coin');
      if (c) c[1] += lost;
      else out.push(['coin', lost]);
    }
    this.dropPack(out, p.x, p.z);
    return out;
  }

  // A pack on the floor near (x, z), with these in it.
  dropPack(items, x, z) {
    if (!items.length) return null;
    const w = this.game.world;
    let at = null;
    for (let r = 0; r <= 3 && !at; r++) {
      for (let dz = -r; dz <= r && !at; dz++) {
        for (let dx = -r; dx <= r && !at; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          if (w.getBlock(x + dx, FY, z + dz) === B.air && BLOCKS[w.getBlock(x + dx, FY - 1, z + dz)].solid) at = { x: x + dx, z: z + dz };
        }
      }
    }
    if (!at) at = { x, z };
    w.setBlock(at.x, FY, at.z, B.satchel, 0);
    const slots = w.getContainer(at.x, FY, at.z);
    for (const [k, n] of items) {
      while (!canAdd(slots, k, n)) slots.push(...new Array(9).fill(null));
      addItem(slots, k, n);
    }
    // (Whose it is, by name: see packAt.)
    const p = this.game.player;
    const pk = { floor: this.floor, x: at.x, z: at.z, name: ownerName(this.game, p), id: p.seat ? p.seat.id : null };
    this.rec.packs = [...(this.rec.packs || []).filter((q) => !(q.floor === pk.floor && q.x === pk.x && q.z === pk.z)), pk];
    // (The latest of them.)
    this.rec.pack = pk;
    this.notes = [...(this.notes || []), { x: at.x, z: at.z, floor: this.floor, pack: pk, toldTo: new Set([p]) }];
    this.game.ui.msg(`What you found down here spills out where you fall. Your pack's still there, floor ${this.floor + 1} of ${this.rec.name}.`, '#ffb080', true);
    return at;
  }

  // The pack fallen at (x, z) on this floor (whose it is), if there is one.
  packAt(x, z) {
    return (this.packs || this.rec.packs || []).find((q) => q.floor === this.floor && q.x === x && q.z === z) || null;
  }
}

// What an old idol might give (an hour of it).
const BLESSINGS = [
  { combat: 'fury', n: 0.3, name: 'Idol\'s Might', text: 'Strength floods your arm. (An hour of harder blows.)' },
  { combat: 'haste', n: 0.3, name: 'Idol\'s Speed', text: 'Your feet feel light. (An hour of quicker swings.)' },
  { combat: 'wind', n: 0.8, name: 'Idol\'s Breath', text: 'Your lungs fill deep. (An hour of quicker breath.)' },
  { heal: true, text: 'Warmth runs through you, and your wounds close.' },
];

// A player's name, as a fallen pack's called by it: the one the others
// know them by (with others playing), else their character's.
export function ownerName(game, p) {
  return (p && p.account && p.account.name) || game.playerName || 'Someone';
}

// What a fallen pack's called: "Wren's Fallen Pack".
export function packLabel(pk) {
  return `${pk && pk.name ? `${pk.name}'s` : 'A'} Fallen Pack`;
}

// A fallen pack, as `by` comes near it.
function packNote(game, pk, by) {
  const mine = pk.id ? by.seat && by.seat.id === pk.id : !by.seat || by.seat.host;
  return mine ? 'Your pack, where you fell. What you found is still in it.' : `${pk.name}'s pack, where they fell. What they found down here is still in it.`;
}

// A floor kept from before each old place had a space of its own apart
// (they were all laid out in the first then): moved over to its own, with
// what was done on it (the keys of what's been solved, what you set down,
// a relic left on it).
function movedFloor(game, rec, n, kept, rx0) {
  const dRx = rx0 - INST_RX;
  const lo = INST_X0;
  const hi = INST_X0 + INST_SLOT_RX * REGION_W;
  const dx = dRx * REGION_W;
  const inOld = (x) => x >= lo && x < hi;
  const str = (v) => v.replace(/-?\d+/, (m) => (inOld(+m) ? String(+m + dx) : m));
  const walk = (o) => {
    if (typeof o === 'string') return str(o);
    if (Array.isArray(o)) return o.map(walk);
    if (!o || typeof o !== 'object') return o;
    const out = {};
    for (const [k, v] of Object.entries(o)) out[str(k)] = (k === 'x' || k === 'x0' || k === 'x1') && typeof v === 'number' && inOld(v) ? v + dx : walk(v);
    return out;
  };
  const tag = `${rec.id}:${n}`;
  if (game.relics) {
    for (const [k, q] of [...game.relics]) {
      if (q.inst !== tag || !inOld(q.x)) continue;
      game.relics.delete(k);
      q.x += dx;
      game.relics.set(`${q.x},${q.y},${q.z}`, q);
    }
  }
  return { ...kept, regions: (kept.regions || []).map((r) => ({ ...r, rx: r.rx + dRx })), state: walk(kept.state), rx0 };
}

// What's about you, thing by thing: in your pack, worn, in your hands.
export function holdings(p) {
  const m = new Map();
  for (const s of p.inv) if (s) m.set(s.item, (m.get(s.item) || 0) + s.count);
  for (const k of Object.values(p.equip || {})) if (k) m.set(k, (m.get(k) || 0) + 1);
  return m;
}

function cap(s) {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

// One of the Twins down: the other in a fury (quicker, harder).
function bossRage(game, c, fallen) {
  c.raged = true;
  c.hasteT = 9999;
  c.dmgMult = (c.dmgMult || 1) * 1.35;
  c.say?.(`${fallen.S.name.split(' ').pop()}! You'll pay for that!`, 3, '#ff7060');
  game.renderer.emit(c.x, c.y + 1.5, c.z, { n: 18, color: ['#ff4030', '#ffb080'], up: 30, speed: 50, life: 0.7 });
  game.audio?.play('roar', c);
  game.shake = Math.min(1.2, (game.shake || 0) + 0.5);
}

export { BLOCKS, META_STATE };
