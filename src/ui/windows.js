// All UI windows. Each draws itself into a character grid every frame.
import { actionKeyName, ACTIONS, keyOf, keyName, bind, resetKeybinds } from '../game/keybinds.js';
import { knowsHaven } from '../sim/havenref.js';
import { GUILD_NAMES } from '../world/havenkit.js';
import { COLS, ROWS, REGION_W, REGION_D, BELT_SIZE, CHAR_W, CHAR_H, INV_SIZE } from '../config.js';
import { Window, cap, describeActivity } from './window.js';
import { C, wrap } from './ascii.js';
import { parseFx, emote } from './textfx.js';
import { dominant, FEEL_WORDS, FEEL_COLOR } from '../sim/mind/emotion.js';
import { ITEMS, maxStack, WEAR_SLOTS, GEMS, canSocket, socketed, twoHanded, offhandLight, offhandOk } from '../world/items.js';
import { recipesFor, STATIONS } from '../world/recipes.js';
import { addItem, removeItem, countItem, anyName } from '../game/inventory.js';
import { has as heroHas } from '../game/hero.js';
import { openingLine, topicsFor, respond, TOPIC_CATS, leaderOf } from '../game/dialogue.js';
import { sailorTopics, sailorRespond, sailorOpening, shipOf, isOwnCrew, roleName, background, doing } from '../game/sailortalk.js';
import { TechWindow } from './research.js';
import { RelicAnvilWindow } from './relicanvil.js';
import { AncientWindow } from './ancient.js';
import { humanoidSheet, drawFigure } from '../render/sprites.js';
import { PW, PH, PORTRAIT_SCALE, portraitCanvas, readyPortrait, faceSeed, mienOf, mouthAt, blinkAt, lightAt, backdropCanvas } from '../render/portrait/show.js';
import { STOCK, WANTS, st, mayorOf, stockOf, freshRumours, rumourAge } from '../sim/econ.js';
import { recipeOf } from '../game/cooking.js';
import { dishTrigger } from '../game/dishacts.js';
import { TIERS, FADES, townsfolk, promotionNeeds, promotionWait } from '../sim/growth.js';
import { BUILDING_NAMES } from '../world/settlement.js';
import { repLevel, RENOWN } from '../sim/sim.js';
import { describe, lcFirst } from '../sim/justice.js';
import { agoText, timeText } from '../game/saves.js';
import { GAME_VERSION, versionText, sameVersion, canUpgrade } from '../version.js';
import { LAWS, lawList, byDecree } from '../sim/laws.js';
import { headTitle } from '../sim/charters.js';
import { shortTitle } from '../sim/realms.js';
import { SETTING_ROWS, SETTING_TABS, SETTING_ACTIONS, changeSetting, setSetting } from '../game/settings.js';
import { runCommand, complete } from '../game/commands.js';
import { gemText } from '../game/gems.js';
import { mastery, gainMastery, rankText } from '../game/mastery.js';
import { pidOf as sagaPid } from '../sim/saga/refs.js';
import { questSummary } from './quests.js';
import { priceOf, purseAtHalt } from '../game/deedtalk.js';
import { sortPack, quickStack, craftSources, countFrom, takeFrom } from '../game/invtools.js';
import { ReforgeWindow } from './reforge.js';
import { forgeKind } from '../game/smithing.js';
import { openForge } from './forgewin.js';
import { clock } from '../sim/careers.js';

// How much old coin a merchant will change in a day: one on the road (a
// peddler, a trader, a trading company), up to a hundred; a shop, a few dozen.
export const OLD_COIN_WANDERING = 100;
export const OLD_COIN_SHOP = 30;

// ---------------------------------------------------------------- slot tables
function slotTable(win, g, x, y, cols, slots, start, count, opts = {}) {
  const rows = Math.ceil(count / cols);
  const ui = win.ui;
  const fg = opts.fg || C.dim;
  for (let r = 0; r <= rows; r++) {
    const yy = y + r * 3;
    let line = r === 0 ? '┌' : r === rows ? '└' : '├';
    for (let c = 0; c < cols; c++) line += '───' + (c < cols - 1 ? (r === 0 ? '┬' : r === rows ? '┴' : '┼') : r === 0 ? '┐' : r === rows ? '┘' : '┤');
    g.text(x, yy, line, fg);
    if (r < rows) for (let c = 0; c <= cols; c++) {
      g.put(x + c * 4, yy + 1, '│', fg);
      g.put(x + c * 4, yy + 2, '│', fg);
    }
  }
  for (let k = 0; k < count; k++) {
    const i = start + k;
    const c = k % cols;
    const r = Math.floor(k / cols);
    const sx = x + 1 + c * 4;
    const sy = y + 1 + r * 3;
    const hover = win.hovering(sx, sy, 3, 2);
    if (hover) win.hoverSlot = { slots, i };
    const sel = opts.selected === i;
    g.fill(sx, sy, 3, 2, ' ', C.fg, sel ? C.bgHi : hover ? 'rgba(70,60,90,0.95)' : 'rgba(26,22,34,0.95)');
    const s = slots[i];
    if (s) g.icon(sx, sy, s.item, s.count);
    if (hover && s) ui.itemTooltip(s);
    win.hit(sx, sy, 3, 2, (ck, game) => {
      if (opts.onClick) opts.onClick(i, ck, game);
      else slotClick(ui, slots, i, ck, opts.quick ? opts.quick() : null);
    });
  }
  return rows * 3 + 1;
}

// (Round 73) A number key pressed over a slot: what's in it swapped into
// that place on your belt (and what was there back where it came from).
export function beltSwap(win, p, k) {
  const m = /^Digit([1-9])$/.exec(k.code);
  if (!m || !win.hoverSlot || win.ui.cursorStack) return false;
  const { slots, i } = win.hoverSlot;
  const d = +m[1] - 1;
  if (d >= BELT_SIZE || (slots === p.inv && i === d)) return true;
  const a = slots[i];
  const b = p.inv[d];
  if (!a && !b) return true;
  slots[i] = b || null;
  p.inv[d] = a || null;
  win.ui.audio?.play('select');
  return true;
}

export function slotClick(ui, slots, i, ck, quickTarget) {
  const s = slots[i];
  const cs = ui.cursorStack;
  if (ck.shift && s && quickTarget) {
    const left = addItem(quickTarget, s.item, s.count);
    if (left) s.count = left;
    else slots[i] = null;
    ui.audio?.play('select');
    return;
  }
  if (ck.button === 0) {
    if (!cs) {
      if (!s) return;
      ui.cursorStack = s;
      slots[i] = null;
    } else if (!s) {
      slots[i] = cs;
      ui.cursorStack = null;
    } else if (s.item === cs.item) {
      const room = maxStack(s.item) - s.count;
      const mv = Math.min(room, cs.count);
      s.count += mv;
      cs.count -= mv;
      if (cs.count <= 0) ui.cursorStack = null;
    } else {
      slots[i] = cs;
      ui.cursorStack = s;
    }
  } else if (ck.button === 2) {
    if (!cs && s) {
      const half = Math.ceil(s.count / 2);
      ui.cursorStack = { item: s.item, count: half };
      s.count -= half;
      if (s.count <= 0) slots[i] = null;
    } else if (cs && (!s || (s.item === cs.item && s.count < maxStack(s.item)))) {
      if (!s) slots[i] = { item: cs.item, count: 1 };
      else s.count++;
      cs.count--;
      if (cs.count <= 0) ui.cursorStack = null;
    }
  }
  ui.audio?.play('select');
}

// ---------------------------------------------------------------- inventory
// (Round 135) Where each row of a line wrapped to `width` starts and ends
// in it ([from, to] pairs), words kept whole where they can be.
function wrapAt(text, width) {
  const rows = [];
  let i = 0;
  const n = text.length;
  while (i < n) {
    while (i < n && text[i] === ' ') i++;
    if (i >= n) break;
    let end = Math.min(n, i + width);
    if (end < n) {
      const sp = text.lastIndexOf(' ', end);
      if (sp > i) end = sp;
    }
    rows.push([i, end]);
    i = end;
  }
  return rows;
}

export class InventoryWindow extends Window {
  constructor(ui) {
    super(ui, 76, 20, { kind: 'inventory' });
  }
  onKey(k, game) {
    return !!game && beltSwap(this, game.player, k);
  }
  draw(g, game) {
    this.hoverSlot = null;
    const p = game.player;
    g.box(0, 0, this.w, this.h, { bg: C.bg, double: true, title: 'INVENTORY' });
    g.text(2, 1, 'Belt (1-9)', C.dim);
    slotTable(this, g, 1, 2, 9, p.inv, 0, BELT_SIZE, { selected: p.selected, quick: () => p.inv.slice(BELT_SIZE), onClick: (i, ck) => this.click(p, i, ck) });
    g.text(2, 6, 'Backpack', C.dim);
    slotTable(this, g, 1, 7, 9, p.inv, BELT_SIZE, INV_SIZE - BELT_SIZE, { onClick: (i, ck) => this.click(p, i, ck) });
    // What you're wearing: drop armour or clothes on a place to put it on,
    // click it to take it off.
    g.text(40, 1, 'Worn', C.dim);
    WEAR_SLOTS.forEach((k, j) => {
      const sx = 40;
      const sy = 2 + j * 3;
      const hov = this.hovering(sx, sy, 3, 2);
      g.box(sx - 1, sy - 1, 5, 4, { fg: C.faint });
      g.fill(sx, sy, 3, 2, ' ', C.fg, hov ? 'rgba(70,60,90,0.95)' : 'rgba(26,22,34,0.95)');
      const it = p.equip[k] && ITEMS[p.equip[k]];
      if (it) {
        g.icon(sx, sy, p.equip[k], 0);
        if (hov) this.ui.itemTooltip({ item: p.equip[k], count: 1 });
      } else g.text(sx + 1, sy, '·', C.faint);
      // (The shield arm: a shield, or a second blade to fight with.)
      const slung = k === 'shield' && it && twoHanded(p.heldItem());
      const lamp = k === 'shield' && it && offhandLight(p.equip[k]);
      g.text(sx + 5, sy, k === 'shield' ? (it && (it.kind === 'weapon' || lamp || it.blueprint) ? 'Offhand' : 'Shield') : cap(k), it ? C.fg : C.faint);
      g.text(sx + 5, sy + 1, slung ? 'slung (2-hand)' : lamp ? 'lights the way' : it && it.blueprint ? 'drawing' : it ? (it.kind === 'weapon' ? `dmg ${it.damage}` : it.block ? `blocks ${Math.round(it.block * 100)}%` : it.armor ? `-${Math.round(it.armor * 100)}%` : 'worn') : '', slung ? C.orange : it && it.blueprint ? '#7ab0ff' : C.dim);
      this.hit(sx, sy, 3, 2, () => this.wearClick(p, k));
    });
    g.text(40, 18, `Armour ${Math.round(p.armorValue() * 100)}%`, C.cyan);
    // Stats panel.
    const x = 53;
    g.box(x - 1, 1, 23, 17, { fg: C.faint });
    const pr = playerProfile(game);
    g.text(x + 1, 2, pr.name.toUpperCase().slice(0, 20), C.hi);
    wrap(pr.title, 20).slice(0, 2).forEach((l, i) => g.text(x + 1, 3 + i, l, pr.color));
    if (pr.job) g.text(x + 1, 5, pr.job.slice(0, 20), C.purple);
    if (pr.renown) g.text(x + 1, pr.job ? 6 : 5, pr.renown.title.slice(0, 20), C.hi);
    g.text(x + 1, 7, `HP     ${Math.ceil(p.hp)}/${p.maxHp}`, C.red);
    g.text(x + 1, 8, `Coins  ¤${countItem(p.inv, 'coin')}`, C.hi);
    g.text(x + 1, 9, `Day    ${game.day}`, C.fg);
    g.text(x + 1, 10, `Mined ${game.stats.mined} · Kills ${game.stats.kills}`.slice(0, 20), C.dim);
    g.text(x + 1, 11, `Fish ${game.stats.fish || 0} · Saved ${game.stats.rescues || 0}`.slice(0, 20), C.dim);
    const held = p.heldDef();
    g.text(x + 1, 12, 'Holding:', C.dim);
    g.text(x + 1, 13, held ? held.name.slice(0, 20) : '(empty hand)', C.fg);
    g.text(x + 1, 14, 'SHIFT+click: move', C.faint);
    g.text(x + 1, 15, 'Right-click armour:', C.faint);
    g.text(x + 1, 16, 'wear · C craft · J', C.faint);
    g.text(2, 19, ' Drag outside to drop ', C.faint);
    // (Round 78) The pack put in order; its things put away in the chests
    // about you that hold the same.
    const btn = (x, label, fn) => {
      const hov = this.hovering(x, 19, label.length, 1);
      g.text(x, 19, label, hov ? C.white : C.hi, hov ? '#3a3050' : '#2a2230');
      this.hit(x, 19, label.length, 1, (ck, gm) => fn(gm || game));
    };
    btn(25, ' Sort pack ', (gm) => {
      const moved = sortPack(gm.player.inv);
      this.ui.audio?.play(moved ? 'select' : 'error');
    });
    btn(37, ' Stack to chests ', (gm) => {
      const r = quickStack(gm);
      this.ui.audio?.play(r.moved ? 'chest' : 'error');
      this.ui.msg(r.moved ? `Put away ${r.moved} thing${r.moved > 1 ? 's' : ''} into ${r.chests > 1 ? `${r.chests} chests` : 'a chest'} nearby.` : 'No chest about you holds any of what\'s in your pack (or none\'s yours to put things in).', r.moved ? C.green : C.dim, true);
    });
  }
  // A worn place clicked: put on what's on the cursor, or take off what's there.
  wearClick(p, k) {
    const ui = this.ui;
    const cs = ui.cursorStack;
    if (cs) {
      const it = ITEMS[cs.item];
      const fits = it && ((it.kind === 'armor' && it.slot === k) || (k === 'shield' && offhandOk(cs.item)));
      if (!fits) {
        ui.audio?.play('error');
        if (it && it.kind === 'weapon' && k === 'shield') ui.msg(it.hands === 2 ? 'That takes both hands.' : 'That\'s no weapon for the off hand.', '#c8c8c8', true);
        return;
      }
      const old = p.equip[k];
      // (Round 73: the same thing already there, nothing changes; a stack
      // of something else, the rest of it stays on the cursor and what was
      // there goes back into your pack.)
      if (old === cs.item) return;
      p.equip[k] = cs.item;
      if (old && cs.count > 1) {
        ui.cursorStack = { item: cs.item, count: cs.count - 1 };
        if (addItem(p.inv, old, 1)) ui.game?.spawnDrop?.(old, 1, p.x, p.y, p.z, true);
      } else ui.cursorStack = old ? { item: old, count: 1 } : cs.count > 1 ? { item: cs.item, count: cs.count - 1 } : null;
      ui.audio?.play('equip');
      this.ui.game.lightDirty = true;
      return;
    }
    if (p.equip[k]) {
      ui.cursorStack = { item: p.equip[k], count: 1 };
      p.equip[k] = null;
      ui.audio?.play('select');
    }
  }
  click(p, i, ck) {
    const other = i < BELT_SIZE ? [...Array(INV_SIZE - BELT_SIZE).keys()].map((k) => k + BELT_SIZE) : [...Array(BELT_SIZE).keys()];
    // Right-click (or shift-click) armour to put it on.
    if ((ck.button === 2 || ck.shift) && p.inv[i] && ITEMS[p.inv[i].item]?.kind === 'armor' && !this.ui.cursorStack) {
      if (p.wear(i)) this.ui.audio?.play('equip');
      return;
    }
    // Right-click a one-handed blade: into the off hand, to fight with two.
    // (Or a torch, to light the way with a blade still in the other.)
    if (ck.button === 2 && p.inv[i] && offhandOk(p.inv[i].item) && !this.ui.cursorStack) {
      if (p.wear(i)) {
        this.ui.audio?.play('equip');
        this.ui.msg(`${ITEMS[p.equip.shield].name} in your off hand.${ITEMS[p.equip.shield].blueprint ? ' The blocks you set down now go onto it.' : ''}`, '#c8e0ff', true);
      }
      return;
    }
    if (ck.shift && p.inv[i]) {
      const s = p.inv[i];
      p.inv[i] = null;
      const left = addItem(p.inv, s.item, s.count, other);
      if (left) p.inv[i] = { item: s.item, count: left };
      return;
    }
    slotClick(this.ui, p.inv, i, ck, null);
  }
}

// ---------------------------------------------------------------- container
export class ContainerWindow extends Window {
  constructor(ui, title, slots, pos) {
    const rows = Math.ceil(slots.length / 9);
    super(ui, 39, 3 + rows * 3 + 1 + 2 + 13 + 1, { kind: 'container' });
    this.title = title;
    this.slots = slots;
    this.pos = pos;
    this.snap = this.counts();
    this.inside = this.counts(false);
  }
  counts(held = true) {
    const m = {};
    for (const s of this.slots) if (s) m[s.item] = (m[s.item] || 0) + s.count;
    // An item picked up with the cursor hasn't left the chest yet.
    const cs = this.ui.cursorStack;
    if (held && cs) m[cs.item] = (m[cs.item] || 0) + cs.count;
    return m;
  }
  onClose(game) {
    if (game && this.pos.owner) this.checkTaken(game, false);
  }
  // Notice items leaving someone else's container (possible theft).
  checkTaken(game, held = true) {
    const now = this.counts(held);
    const taken = [];
    const added = [];
    for (const [k, n] of Object.entries(this.snap)) {
      const d = n - (now[k] || 0);
      if (d > 0) taken.push({ item: k, count: d });
    }
    // What landed in the container itself since last time (drag or shift-click).
    const settled = this.counts(false);
    for (const [k, n] of Object.entries(settled)) {
      const d = n - (this.inside[k] || 0);
      if (d > 0) added.push({ item: k, count: d });
    }
    this.inside = settled;
    this.snap = now;
    if (added.length && game.onContainerPut && game.onContainerPut(this.pos, added)) {
      this.snap = this.counts(held);
      this.inside = this.counts(false);
    }
    if (taken.length && game.onContainerTake(this.pos, taken) && held) this.close();
  }
  onKey(k, game) {
    return !!game && beltSwap(this, game.player, k);
  }
  draw(g, game) {
    this.hoverSlot = null;
    const p = game.player;
    g.box(0, 0, this.w, this.h, { bg: C.bg, double: true, title: this.title.toUpperCase() });
    // (Round 128) A bookshelf: a book on it read where it stands (see
    // game/library.js).
    const shelf = this.pos.shelf;
    const onClick = shelf ? (i, ck, gm) => {
      const s = this.slots[i];
      const d = s && ITEMS[s.item];
      if (ck.button === 2 && d && d.kind === 'book' && d.work && !this.ui.cursorStack) gm.readBook(d.work, 0.1);
      else slotClick(this.ui, this.slots, i, ck, p.inv);
    } : undefined;
    const h = slotTable(this, g, 1, 1, 9, this.slots, 0, this.slots.length, { quick: () => p.inv, onClick });
    g.text(2, 1 + h, 'Your inventory', C.dim);
    slotTable(this, g, 1, 2 + h, 9, p.inv, 0, INV_SIZE, { quick: () => this.slots, selected: p.selected });
    g.text(2, this.h - 1, shelf ? ' RMB: read · SHIFT+click: take ' : ' SHIFT+click to transfer ', C.faint);
  }
  update(dt, game) {
    // Walking away closes the chest.
    const p = game.player;
    if (this.pos.owner) this.checkTaken(game);
    if (Math.max(Math.abs(p.x - this.pos.x), Math.abs(p.z - this.pos.z)) > 6) this.close();
  }
}

// ---------------------------------------------------------------- crafting
export class CraftWindow extends Window {
  constructor(ui, station) {
    super(ui, 64, 30, { kind: 'craft' });
    this.station = station;
    this.scroll = 0;
    this.recipes = recipesFor(station);
  }
  // (Round 78) `inv`: where the makings come from (your pack, and the
  // chests you've set down nearby: see invtools.craftSources).
  canCraft(inv, r) {
    for (const [k, n] of Object.entries(r.in)) if (countFrom(inv, k) < n) return false;
    return !this.ranked(r);
  }
  // (Round 132) Arms, armour and tools are worked at the forge, one at a
  // time (see ui/forgewin.js): not down in a dungeon, where it's plain
  // work at a makeshift bench, as ever.
  forged(r, game) {
    return !!forgeKind(r) && !(game || this.ui.game)?.dungeon;
  }
  // (Round 132) The Smithing rank a recipe wants, if you've not got it.
  ranked(r) {
    const game = this.ui.game;
    if (!r.rank || !game) return 0;
    return mastery(game, 'smithing').rank < r.rank ? r.rank : 0;
  }
  // (Round 79) How many times over the makings would stretch.
  maxTimes(inv, r) {
    let most = Infinity;
    for (const [k, n] of Object.entries(r.in)) most = Math.min(most, Math.floor(countFrom(inv, k) / n));
    return Number.isFinite(most) ? Math.max(0, Math.min(999, most)) : 0;
  }
  // (Round 79) Each thing you can make, as many as you can, in the
  // list's order; said once, all together.
  craftAll(game) {
    const src = craftSources(game);
    const done = [];
    for (const r of this.sorted || this.recipes) {
      if (this.forged(r, game) || this.ranked(r)) continue;
      const n = this.maxTimes(src, r);
      if (n <= 0) continue;
      const got = this.craft(r, game, n, true);
      if (got > 0) done.push(`${ITEMS[r.out]?.name || r.out} x${got * r.n}`);
    }
    if (done.length) {
      game.audio?.play('craft');
      this.ui.msg(`Crafted all you could: ${done.slice(0, 4).join(', ')}${done.length > 4 ? ` and ${done.length - 4} more` : ''}.`, C.green);
    } else game.audio?.play('error');
    return done.length;
  }
  draw(g, game) {
    const inv = craftSources(game);
    g.box(0, 0, this.w, this.h, { bg: C.bg, double: true, title: `CRAFTING · ${STATIONS[this.station].toUpperCase()}` });
    const list = [...this.recipes].sort((a, b) => (this.canCraft(inv, b) ? 1 : 0) - (this.canCraft(inv, a) ? 1 : 0));
    this.sorted = list;
    const perPage = 12;
    const maxScroll = Math.max(0, list.length - perPage);
    this.scroll = Math.max(0, Math.min(this.scroll, maxScroll));
    for (let k = 0; k < perPage && k + this.scroll < list.length; k++) {
      const r = list[k + this.scroll];
      const y = 1 + k * 2;
      const ok = this.canCraft(inv, r);
      const hover = this.hovering(1, y, this.w - 2, 2);
      g.fill(1, y, this.w - 2, 2, ' ', C.fg, hover ? (ok ? 'rgba(60,80,40,0.95)' : 'rgba(60,40,40,0.9)') : k % 2 ? 'rgba(22,18,28,0.9)' : undefined);
      g.icon(2, y, r.out, r.n);
      const name = ITEMS[r.out]?.name || r.out;
      g.text(6, y, name, ok ? C.hi : C.dim);
      g.text(6 + name.length + 1, y, r.n > 1 ? `x${r.n}` : '', C.dim);
      const ing = Object.entries(r.in).map(([key, n]) => {
        const have = countFrom(inv, key);
        return { text: `${n} ${anyName(key) || ITEMS[key]?.name || key}`, ok: have >= n };
      });
      let xx = 6;
      for (const it of ing) {
        g.text(xx, y + 1, it.text, it.ok ? C.green : C.red);
        xx += it.text.length + 2;
      }
      const want = this.ranked(r);
      if (want) g.text(xx, y + 1, `(Smithing rank ${want})`, C.red);
      this.hit(1, y, this.w - 2, 2, (ck, gm) => this.craft(r, gm, ck.shift ? 5 : 1));
      // (Round 132) Worked at the forge, one at a time.
      if (ok && this.forged(r, game)) {
        const lbl = '[forge]';
        const bx = this.w - 2 - lbl.length;
        const on = this.hovering(bx, y, lbl.length, 1);
        g.text(bx, y, lbl, on ? C.white : hover ? C.hi : '#e0a060', on ? '#5a3a2a' : undefined);
        this.hit(bx, y, lbl.length, 1, (ck, gm) => this.craft(r, gm, 1));
      } else if (ok) {
        // (Round 79) One, five, or as many as the makings allow.
        const most = this.maxTimes(inv, r);
        const btns = [['1', 1], ['x5', 5], [`max ${most}`, most]];
        let bx = this.w - 2;
        for (let i = btns.length - 1; i >= 0; i--) {
          const [t, n] = btns[i];
          const lbl = `[${t}]`;
          bx -= lbl.length + (i < btns.length - 1 ? 1 : 0);
          const on = this.hovering(bx, y, lbl.length, 1);
          const can = n <= most;
          g.text(bx, y, lbl, on && can ? C.white : can ? (hover ? C.hi : C.faint) : '#4a4450', on && can ? '#3a5a2a' : undefined);
          if (can) this.hit(bx, y, lbl.length, 1, (ck, gm) => this.craft(r, gm, n));
        }
      }
    }
    if (list.length > perPage) g.text(this.w - 14, this.h - 1, ` ${this.scroll + 1}-${Math.min(list.length, this.scroll + perPage)}/${list.length} `, C.dim);
    // (Round 79) Everything you can make from what you have, as much of
    // each as it allows (asked twice: it can eat up a lot).
    const anyOk = list.some((r) => this.canCraft(inv, r) && !this.forged(r, game));
    const allTxt = this.allArmed ? ' Sure? Click again to craft all ' : ' Craft all you can ';
    const ay = this.h - 3;
    const aHov = this.hovering(2, ay, allTxt.length, 1);
    if (this.allArmed && !aHov) this.allArmed = false;
    g.text(2, ay, allTxt, !anyOk ? '#5a5460' : aHov || this.allArmed ? C.white : C.hi, this.allArmed ? '#5a2a20' : aHov && anyOk ? '#3a5a2a' : '#2a2230');
    if (anyOk) this.hit(2, ay, allTxt.length, 1, (ck, gm) => {
      if (!this.allArmed) {
        this.allArmed = true;
        this.ui.audio?.play('select');
        return;
      }
      this.allArmed = false;
      this.craftAll(gm);
    });
    if (inv.length > 1) g.text(2, this.h - 1, ` + ${inv.length - 1} chest${inv.length > 2 ? 's' : ''} of yours nearby `, C.green);
    // The scribe's desk prints; the jeweller's bench sets stones; at a
    // furnace or an oven, a dish of your own (see ui/cook.js).
    const extra = { scribe: ' print a newspaper ', jeweller: ' set a gem ', furnace: ' Cook a dish in the pot ', baker: ' Bake a dish of your own ', anvil: ' Reforge · move a modifier ', smith: ' Reforge · move a modifier ' }[this.station] || null;
    if (extra) {
      const ey = this.h - 3;
      const hov = this.hovering(this.w - extra.length - 2, ey, extra.length, 1);
      g.text(this.w - extra.length - 2, ey, extra, hov ? C.white : C.hi, '#2a2230');
      this.hit(this.w - extra.length - 2, ey, extra.length, 1, () => this.extra());
    }
    // (Round 117) At an anvil, relic shards set into a relic.
    if (this.station === 'anvil' || this.station === 'smith') {
      const rl = ' Relic shards (H) ';
      const ry = this.h - 4;
      const hov = this.hovering(this.w - rl.length - 2, ry, rl.length, 1);
      g.text(this.w - rl.length - 2, ry, rl, hov ? C.white : '#e0b8ff', '#2a2230');
      this.hit(this.w - rl.length - 2, ry, rl.length, 1, () => this.ui.open(new RelicAnvilWindow(this.ui)));
    }
  }
  extra() {
    const game = this.ui.game;
    if (this.station === 'furnace' || this.station === 'baker') this.cook();
    else if (this.station === 'scribe') {
      const s = game.currentSettlement;
      if (!s) {
        this.ui.msg('There\'s no town here to write about.', C.dim);
        return;
      }
      this.ui.open(new PrintWindow(this.ui, game, game.world.getLayout(s)));
    } else if (this.station === 'jeweller') this.ui.open(new SettingWindow(this.ui, game));
    // (Round 78) See ui/reforge.js.
    else if (this.station === 'anvil' || this.station === 'smith') this.ui.open(new ReforgeWindow(this.ui));
  }
  onKey(k) {
    if ((this.station === 'anvil' || this.station === 'smith') && k.code === 'KeyH') {
      this.ui.open(new RelicAnvilWindow(this.ui));
      return true;
    }
    if ((this.station === 'scribe' && k.code === 'KeyP') || (this.station === 'jeweller' && k.code === 'KeyS') || ((this.station === 'anvil' || this.station === 'smith') && k.code === 'KeyR')) {
      this.extra();
      return true;
    }
    if ((this.station === 'furnace' || this.station === 'baker') && k.code === 'KeyK') {
      this.cook();
      return true;
    }
    return false;
  }
  cook() {
    const game = this.ui.game;
    if (game && game.openCooking) game.openCooking(this.station === 'furnace' ? 'p' : 'o');
  }
  craft(r, game, times, quiet = false) {
    const inv = game.player.inv;
    const src = craftSources(game);
    const want = this.ranked(r);
    if (want) {
      if (!quiet) {
        this.ui.msg(`That wants a smith of some skill (Smithing rank ${want}).`, '#ffb080');
        game.audio?.play('error');
      }
      return 0;
    }
    // (Round 132) To the forge, to be worked by hand.
    if (this.forged(r, game)) {
      if (quiet) return 0;
      if (!this.canCraft(src, r)) {
        game.audio?.play('error');
        return 0;
      }
      openForge(this.ui, game, r, { station: this.station });
      return 0;
    }
    let made = 0;
    const saved = [];
    let burnt = 0;
    for (let t = 0; t < times; t++) {
      if (!this.canCraft(src, r)) break;
      const used = [];
      for (const [k, n] of Object.entries(r.in)) used.push(...takeFrom(src, k, n));
      // A cook gets more out of the pot; a tinker wastes less.
      const food = ITEMS[r.out]?.kind === 'food';
      const extra = food && heroHas(game.hero, 'cook') && Math.random() < 0.35 ? 1 : 0;
      // (One who burns the food: now and then the whole lot's ruined.)
      if (food && heroHas(game.hero, 'burner') && Math.random() < 0.2) {
        burnt++;
        made++;
        continue;
      }
      // (Round 132) Arms, armour and tools are worked at the forge (above),
      // their stars your own work; down in a dungeon, at a makeshift bench,
      // plain work (as since Round 73); a piece dyed comes out plain too.
      const out = r.out;
      const left = addItem(inv, out, r.n + extra);
      if (left) game.spawnDrop(out, left, game.player.x, game.player.y, game.player.z, true);
      if (extra) saved.push(`an extra ${ITEMS[r.out].name}`);
      if (!food && heroHas(game.hero, 'tinker') && Math.random() < 0.25) {
        const back = used.length ? used[Math.floor(Math.random() * used.length)][0] : null;
        if (back && ITEMS[back] && !addItem(inv, back, 1)) saved.push(`a ${ITEMS[back].name}`);
      }
      made++;
    }
    if (made) {
      if (!quiet) game.audio?.play('craft');
      game.stats.crafted += made - burnt;
      if (made > burnt && !quiet) this.ui.msg(`Crafted ${ITEMS[r.out].name} x${r.n * (made - burnt)}`, C.green);
      if (burnt) this.ui.msg(`You burnt ${burnt > 1 ? `${burnt} batches` : 'a batch'}: nothing to eat from ${burnt > 1 ? 'them' : 'it'}.`, '#ff9060');
      if (saved.length) this.ui.msg(`(And ${saved.length > 1 ? `${saved.length} things` : saved[0]} to spare.)`, '#a8e090');
      // (Round 53: a dish that answers something made: see dishacts.js.)
      if (made > burnt) dishTrigger(game, game.player, 'craft', {});
    } else if (!quiet) game.audio?.play('error');
    return made - burnt;
  }
  onWheel(d) {
    this.scroll += d;
  }
}

// ---------------------------------------------------------------- dialogue
// (Round 159) The portrait's columns (PW wide: see render/portrait/), and
// where the words start, past it and its frame.
const PCOLS = Math.ceil((PW * PORTRAIT_SCALE) / CHAR_W);
const TX = PCOLS + 3;
export class DialogueWindow extends Window {
  constructor(ui, npc, game, reply = null) {
    super(ui, COLS, 21, { kind: 'dialogue', x: 0, y: ROWS - 22 });
    this.faceId = faceSeed(npc);
    this.npc = npc;
    this.queue = reply ? [...reply] : null;
    this.line = '';
    this.chars = 0;
    this.page = 0;
    this.choices = null; // follow-up options offered by the last answer
    this.back = null;
    this.game = game;
    // They stop what they're doing to listen.
    if (game) game.talkingTo = npc;
  }
  say(lines) {
    this.queue = lines.map((l) => this.feeling(l));
    this.next();
  }
  next() {
    this.line = this.queue && this.queue.length ? this.queue.shift() : this.line;
    this.read = parseFx(this.line);
    this.chars = 0;
  }
  // (Round 135) A line in their voice as they feel just now (see
  // ui/textfx.js: emote), unless it's marked already.
  feeling(l) {
    const rec = this.npc && this.npc.rec;
    const game = this.game;
    if (!rec || !game || !game.sim || this.npc.kind !== 'npc') return l;
    const d = dominant(rec, game.sim.abs, 0.3);
    const act = this.npc.activity && this.npc.activity.entry;
    const drunk = !!(act && act.place === 'tavern' && game.minute >= 21 * 60 && ((rec.hobbies || []).includes('drinking') || act.feel === 'anger' || act.feel === 'strain'));
    return emote(l, d, { drunk });
  }
  // How fast the words come: the line's own pace, and a breath at the end
  // of each sentence (a short one at a comma).
  typeRate() {
    const r = this.read || parseFx(this.line);
    const i = Math.floor(this.chars);
    const prev = r.text[i - 1];
    let k = r.pace;
    if (r.pauses && r.pauses.has(i)) k *= 0.08;
    else if (prev === '.' || prev === '!' || prev === '?') k *= r.text[i] === ' ' ? 0.14 : 1;
    else if (prev === ',' || prev === ';') k *= 0.4;
    return 60 * k;
  }
  allOptions(game) {
    if (this.choices) return this.back === null ? this.choices : [...this.choices, { id: 'back', label: this.back || '(Never mind)' }];
    // (Round 55) What's on offer is looked at afresh each frame, but each
    // topic keeps the words it first had: a label picked from a few (a
    // story's "You look troubled...") doesn't flicker from one to another.
    this.said ||= new Map();
    return this.topics(game).map((o) => {
      const k = `${o.id}|${o.arg ?? ''}`;
      if (!this.said.has(k)) this.said.set(k, o.label);
      const label = this.said.get(k);
      return label === o.label ? o : { ...o, label };
    });
  }
  // (Round 131) What there is to say, their answer, and their first words:
  // a ship's hand's are their own (see SailorDialogueWindow).
  topics(game) {
    return topicsFor(this.npc, game);
  }
  answer(o, game) {
    return respond(this.npc, game, o.id, o.arg);
  }
  opening(game) {
    return openingLine(this.npc, game);
  }
  // Long option labels get the full width (one column).
  isWide(all) {
    return all.some((o) => o.label.length > Math.floor((this.w - TX - 2) / 2) - 2);
  }
  // (Round 77) The topics in their kinds, a tab each (see
  // dialogue.TOPIC_CATS); an answer's own follow-ups as they come.
  cats(all) {
    return TOPIC_CATS.filter((c) => all.some((o) => o.cat === c.id));
  }
  options(game) {
    const all = this.allOptions(game);
    let list = all;
    if (!this.choices) {
      const cats = this.cats(all);
      if (!cats.some((c) => c.id === this.cat)) this.cat = cats.length ? cats[0].id : null;
      list = all.filter((o) => o.cat === this.cat);
      this.bye = all.find((o) => o.id === 'bye') || null;
    } else this.bye = null;
    const wide = this.isWide(list);
    const per = wide ? 6 : 12;
    const pages = Math.max(1, Math.ceil(list.length / per));
    if (this.page >= pages) this.page = 0;
    this.pages = pages;
    return list.slice(this.page * per, this.page * per + per);
  }
  choose(o, game) {
    const n = this.npc;
    if (this.closing !== undefined) return;
    if (o.id === 'more') {
      this.page++;
      return;
    }
    if (o.id === 'back') {
      this.choices = null;
      this.back = null;
      this.page = 0;
      return;
    }
    const r = this.answer(o, game);
    game.audio?.play('select');
    if (r.open === 'trade') return this.ui.openTrade(n);
    if (r.open === 'gift') return this.ui.open(new GiftWindow(this.ui, n));
    // (Round 121) The council, a campaign, an offer of office.
    if (r.open === 'office') {
      this.close();
      return this.ui.openOffice?.(game);
    }
    if (r.open === 'tech') {
      this.ui.open(new TechWindow(this.ui, game, n.settlement));
      return;
    }
    if (r.open === 'ancient') {
      const ui = this.ui;
      ui.open(new AncientWindow(ui, game, n.settlement, () => new TechWindow(ui, game, n.settlement)));
      return;
    }
    this.choices = r.choices && r.choices.length ? r.choices : null;
    this.back = this.choices ? (r.back === undefined ? '(Never mind)' : r.back) : null;
    this.page = 0;
    if (r.lines && r.lines.length) this.say(r.lines);
    if (r.close) {
      this.closing = 1.6;
      this.after = r.after || null;
    }
  }
  draw(g, game) {
    if (this.queue === null) this.say([this.opening(game)]);
    // (Round 159: their portrait beside what they say, and under it how
    // they are with you; see render/portrait/.)
    g.box(0, 0, TX - 1, this.h, { bg: C.bg, double: true });
    g.box(TX - 2, 0, this.w - TX + 2, this.h, { bg: C.bg, double: true });
    this.portraitPos = { x: (this.x + 1) * CHAR_W, y: (this.y + 1) * CHAR_H };
    g.text(1, 13, '─'.repeat(PCOLS), C.faint);
    this.aside(g, game);
    this.header(g, game);
    this.body(g, game);
  }
  // Under the portrait: what they think of you, and how they seem.
  aside(g, game) {
    const n = this.npc;
    const rec = n.rec;
    const op = game.sim.opinion(n);
    const lvl = repLevel(op);
    const bars = Math.round((op + 100) / 200 * PCOLS);
    g.text(1, 14, 'Opinion', C.dim);
    const num = `${op > 0 ? '+' : ''}${op}`;
    g.text(1 + PCOLS - num.length, 14, num, lvl.color);
    g.text(1, 15, `${'■'.repeat(bars)}${'□'.repeat(PCOLS - bars)}`, lvl.color);
    g.text(1, 16, lvl.label.slice(0, PCOLS), lvl.color);
    const mood = rec.mood ?? 0.5;
    // (Round 135) How they seem just now, if it shows.
    const fe = dominant(rec, game.sim.abs, 0.35);
    if (fe && FEEL_WORDS[fe.kind]) wrap(`Seems ${FEEL_WORDS[fe.kind][rec.idx % FEEL_WORDS[fe.kind].length]}`, PCOLS).slice(0, 3).forEach((l, i) => g.text(1, 17 + i, l, FEEL_COLOR[fe.kind]));
    else {
      g.text(1, 17, mood > 0.7 ? 'Cheerful' : mood < 0.3 ? 'Miserable' : mood < 0.45 ? 'Low' : 'In fair mood', C.faint);
      if (rec.hungry >= 1) g.text(1, 18, rec.hungry >= 2 ? 'Starving' : 'Hungry', C.orange);
    }
  }
  // Who they are: name, trade, traits, and what they're about now.
  header(g, game) {
    void game;
    const n = this.npc;
    const rec = n.rec;
    const W = this.w - TX - 2;
    g.text(TX, 1, n.name.slice(0, W), C.hi);
    const title = `${n.title}${rec.age === 'child' && n.title !== 'Child' ? ' · child' : rec.age === 'elder' && n.title !== 'Retiree' ? ' · elder' : ''} of ${n.homeName}`;
    g.text(TX, 2, title.slice(0, W), C.cyan);
    g.text(TX, 3, rec.traits.join(', ').slice(0, W), C.purple);
    if (n.activity) g.text(TX, 4, `Now: ${describeActivity(n.activity.entry)}`.slice(0, W), C.faint);
  }
  // What they're saying, and what you can say back.
  body(g, game) {
    // Current line, typed out.
    // (Round 135) Said as they say it: see ui/textfx.js.
    const said = this.read || parseFx(this.line || '...');
    const line = said.text || '...';
    const n = Math.floor(this.chars);
    const rows = wrapAt(line, this.w - TX - 4);
    let k = 0;
    for (const [a, b] of rows) {
      if (k >= 4 || a >= n) break;
      const end = Math.min(b, n);
      const part = line.slice(a, end);
      g.put(TX, 6 + k, k === 0 ? '"' : ' ', C.white);
      g.textFx(TX + 1, 6 + k, part, C.white, said.fx, a);
      if (end === b && b >= line.length && this.chars >= line.length) g.put(TX + 1 + part.length, 6 + k, '"', C.white);
      k++;
    }
    g.text(TX, 10, '─'.repeat(this.w - TX - 2), C.faint);
    if (this.queue && this.queue.length && this.chars >= line.length) g.text(this.w - 4, 10, '►', Math.floor(this.ui.time * 3) % 2 ? C.hi : C.dim);
        const opts = this.options(game);
    // (Round 77) The kinds of thing to say, as tabs.
    if (!this.choices) {
      let x = TX;
      for (const c of this.cats(this.allOptions(game))) {
        const w = c.label.length + 2;
        const on = c.id === this.cat;
        const hov = this.hovering(x, 11, w, 1);
        g.fill(x, 11, w, 1, ' ', C.fg, on ? C.bgHi : hov ? '#3a3250' : '#1c1626');
        g.text(x + 1, 11, c.label, on ? C.hi : hov ? C.white : C.dim);
        this.hit(x, 11, w, 1, () => {
          this.cat = c.id;
          this.page = 0;
          this.ui.audio?.play('select');
        });
        x += w + 1;
      }
    }
    this.opts = opts;
    const wide = this.isWide(opts);
    const colW = wide ? this.w - TX - 2 : Math.floor((this.w - TX - 2) / 2);
    const top = this.choices ? 11 : 12;
    opts.forEach((o, i) => {
      const col = wide ? 0 : i < 6 ? 0 : 1;
      const row = wide ? i : i % 6;
      const x = TX + col * colW;
      const y = top + row;
      const hov = this.hovering(x, y, colW - 1, 1);
      g.fill(x, y, colW - 1, 1, ' ', C.fg, hov ? C.bgHi : undefined);
      g.text(x + 1, y, o.label.slice(0, colW - 3), hov ? C.white : o.id === 'rude' ? C.orange : o.id === 'bye' || o.id === 'back' ? C.dim : C.fg);
      this.hit(x, y, colW - 1, 1, (ck, gm) => this.choose(o, gm));
    });
    // More of this kind, and Goodbye, along the bottom.
    if (this.pages > 1) {
      const lbl = ` More (${this.page + 1}/${this.pages}) `;
      const hov = this.hovering(TX, 19, lbl.length, 1);
      g.text(TX, 19, lbl, hov ? C.white : C.cyan, hov ? C.bgHi : undefined);
      this.hit(TX, 19, lbl.length, 1, () => this.choose({ id: 'more' }, game));
    }
    if (this.bye) {
      const lbl = ` ${this.bye.label} `;
      const x = this.w - 2 - lbl.length;
      const hov = this.hovering(x, 19, lbl.length, 1);
      g.text(x, 19, lbl, hov ? C.white : C.dim, hov ? C.bgHi : undefined);
      this.hit(x, 19, lbl.length, 1, () => this.choose(this.bye, game));
    }
  }
  onClose(game) {
    if (game && game.talkingTo === this.npc) game.talkingTo = null;
    // Walking out on the mayor's lecture counts as brushing it off.
    const cf = game && game.sim.confront;
    if (cf && this.npc.settlement && cf.arrived && cf.idx === this.npc.rec.idx && cf.sid === this.npc.settlement.id) game.sim.settleConfront(this.npc, cf.stage === 'expel' ? 'expel' : 'defy');
  }
  drawPixels(ctx) {
    if (!this.portraitPos) return;
    const { x, y } = this.portraitPos;
    const said = this.read || { text: '', fx: null };
    const at = Math.floor(this.chars);
    const time = this.ui.time || 0;
    // (Behind them: the light of the hour, or of the room.)
    const S = PORTRAIT_SCALE;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(backdropCanvas(lightAt(this.game, this.npc), PW, PH), x, y, PW * S, PH * S);
    const talk = mouthAt(said.text, at, time);
    const mien = mienOf(this.npc, this.game, said, at);
    const face = portraitCanvas(this.npc.look, mien, { seed: this.faceId, talk, blink: blinkAt(this.faceId, time) });
    if (face) ctx.drawImage(face, x, y, PW * S, PH * S);
    // (Round 160) The face that's on, and the one the rest of the line will
    // want, made ready ahead of the words.
    if (this.readied !== `${mien}|${said.text}`) {
      this.readied = `${mien}|${said.text}`;
      const then = mienOf(this.npc, this.game, said, said.text.length);
      if (then !== mien) readyPortrait(this.npc.look, then, this.faceId);
      readyPortrait(this.npc.look, mien, this.faceId);
    }
  }
  update(dt, game) {
    this.chars += dt * this.typeRate();
    if (this.closing !== undefined) {
      this.closing -= dt;
      if (this.closing <= 0) {
        this.close();
        if (this.after) this.after();
        return;
      }
    }
    const n = this.npc;
    if (n.dead || n.distTo(game.player) > 6 || n.state === 'flee' || n.state === 'fight') this.close();
  }
  onKey(k, game) {
    if (k.code === 'Space' || k.code === 'Enter') {
      const len = (this.read || parseFx(this.line)).text.length;
      if (this.chars < len) this.chars = len;
      else if (this.queue && this.queue.length) this.next();
      return true;
    }
    const m = /^Digit(\d)$/.exec(k.raw || k.code) || /^Numpad(\d)$/.exec(k.raw || k.code);
    if (m) {
      const i = m[1] === '0' ? 9 : +m[1] - 1;
      const o = this.opts && this.opts[i];
      if (o) this.choose(o, game);
      return true;
    }
    // (Round 77) From one kind of topic to the next.
    if ((k.raw || k.code) === 'ArrowLeft' || (k.raw || k.code) === 'ArrowRight') {
      const cats = this.choices ? [] : this.cats(this.allOptions(game));
      const i = cats.findIndex((c) => c.id === this.cat);
      if (cats.length) {
        this.cat = cats[(i + ((k.raw || k.code) === 'ArrowRight' ? 1 : cats.length - 1)) % cats.length].id;
        this.page = 0;
      }
      return true;
    }
    if (k.code === 'KeyT') {
      const o = (this.opts || []).find((q) => q.id === 'trade');
      if (o) this.choose(o, game);
      return true;
    }
    if (k.code === 'KeyG') {
      const o = (this.opts || []).find((q) => q.id === 'gift');
      if (o) this.choose(o, game);
      return true;
    }
    return false;
  }
}

// Pick something from your inventory to give.
export class GiftWindow extends Window {
  constructor(ui, npc) {
    super(ui, 39, 18, { kind: 'gift' });
    this.npc = npc;
  }
  draw(g, game) {
    const p = game.player;
    g.box(0, 0, this.w, this.h, { bg: C.bg, double: true, title: `GIFT FOR ${this.npc.rec.name.first.toUpperCase()}` });
    g.text(2, 1, 'Click an item to give one.', C.dim);
    slotTable(this, g, 1, 2, 9, p.inv, 0, INV_SIZE, { onClick: (i, ck, gm) => this.give(i, gm) });
  }
  give(i, game) {
    const p = game.player;
    const s = p.inv[i];
    if (!s) return;
    const item = s.item;
    s.count--;
    if (s.count <= 0) p.inv[i] = null;
    const r = game.sim.giveGift(this.npc, item);
    const n = this.npc;
    const nm = ITEMS[item].name.toLowerCase();
    const lines = {
      hungry: [`Food! Oh, thank you, I haven't eaten properly in days.`],
      hobby: [`A ${nm}? How did you know? I love it!`],
      love: [`For me? This ${nm} is beautiful. Thank you!`],
      junk: [`...A ${nm}. Thanks, I guess?`],
      coin: ['A coin? Well, I won\'t say no.'],
      fine: [n.rec.personality.kindness > 0.6 ? `How thoughtful! Thank you for the ${nm}.` : `Hm. A ${nm}. Thanks.`],
    }[r.reaction];
    game.audio?.play('pickup');
    this.close();
    // Back to the conversation you were having (not a second one on top).
    const reply = [...lines, `(${repLevel(game.sim.opinion(n)).label})`];
    const talk = this.ui.find('dialogue');
    if (talk && talk.npc === n) talk.say(reply);
    else {
      if (talk) talk.close();
      this.ui.open(new DialogueWindow(this.ui, n, game, reply));
    }
  }
}

// ---------------------------------------------------------------- trading
export class TradeWindow extends Window {
  constructor(ui, npc) {
    super(ui, 78, 26, { kind: 'trade' });
    this.npc = npc;
    this.scroll = 0;
    if (ui.game) ui.game.talkingTo = npc;
  }
  shop(game) {
    if (!this.shopData) this.shopData = game.sim.shopOf(this.npc);
    return this.shopData;
  }
  list(game) {
    const sh = this.shop(game);
    if (!sh) return [];
    const order = STOCK[sh.kind] || [];
    const keys = Object.keys(sh.store).filter((k) => sh.store[k] > 0 && ITEMS[k]);
    keys.sort((a, b) => (order.indexOf(a) < 0 ? 99 : order.indexOf(a)) - (order.indexOf(b) < 0 ? 99 : order.indexOf(b)));
    return keys;
  }
  price(k, game) {
    return game.sim.buyPrice(this.npc, k);
  }
  basePrice(k, game) {
    return game.sim.buyPrice(this.npc, k, false);
  }
  sellPrice(k, game) {
    return game.sim.sellPrice(this.npc, k);
  }
  // How much more old coin they'll change today: a peddler or any
  // merchant on the road, up to a hundred (they've the whole world to
  // spend it in); a shop in town, a few dozen.
  oldRoom(game) {
    const rec = this.npc.rec || (this.npc.rec = {});
    const wandering = !!(this.npc.visit || rec.visitor || this.npc.caravan || rec.caravanTrader !== undefined);
    const cap = wandering ? OLD_COIN_WANDERING : OLD_COIN_SHOP;
    if (!rec.oldTaken || rec.oldTaken.day !== game.day) rec.oldTaken = { day: game.day, n: 0 };
    return Math.max(0, cap - rec.oldTaken.n);
  }
  wants(k, game) {
    const sh = this.shop(game);
    if (!sh || k === 'coin' || ITEMS[k].noSell) return false;
    // (Old coin: anyone will change it.)
    if (ITEMS[k].exchange) return true;
    // (A recipe on a scroll: any cook, innkeeper or baker, and a scholar.)
    if (ITEMS[k].kind === 'recipe') return ['cook', 'inn', 'baker', 'scholar', 'general'].includes(sh.kind);
    const w = WANTS[sh.kind];
    // An adventurer will look at any weapon, armour or food you have.
    if (sh.kind === 'adventurer') {
      const it = ITEMS[k];
      if (it && (it.socket || it.kind === 'weapon' || it.kind === 'armor' || it.kind === 'food')) return true;
    }
    return w === null || w === undefined ? true : w.includes(k);
  }
  draw(g, game) {
    const p = game.player;
    const sh = this.shop(game);
    g.box(0, 0, this.w, this.h, { bg: C.bg, double: true, title: `TRADE · ${this.npc.name.toUpperCase()}` });
    const coins = countItem(p.inv, 'coin');
    g.text(2, 1, 'BUY', C.hi);
    const list = this.list(game);
    const per = 10;
    this.scroll = Math.max(0, Math.min(this.scroll, Math.max(0, list.length - per)));
    if (!list.length) g.text(3, 3, 'Nothing for sale right now.', C.dim);
    this.strikes = [];
    list.slice(this.scroll, this.scroll + per).forEach((k, i) => {
      const y = 2 + i * 2;
      const pr = this.price(k, game);
      const base = this.basePrice(k, game);
      const can = coins >= pr;
      const hov = this.hovering(1, y, 36, 2);
      g.fill(1, y, 36, 2, ' ', C.fg, hov ? 'rgba(60,70,40,0.95)' : i % 2 ? 'rgba(22,18,28,0.9)' : undefined);
      g.icon(2, y, k, sh.store[k]);
      g.text(6, y, ITEMS[k].name.slice(0, base > pr ? 16 : 20), can ? C.fg : C.dim);
      if (ITEMS[k].quality) g.text(6, y + 1, ITEMS[k].quality, ITEMS[k].quality === 'terrible' ? C.orange : ITEMS[k].quality === 'delightful' ? C.hi : C.green);
      // A discount shows the old price struck through in red.
      if (base > pr) {
        const old = `¤${base}`;
        g.text(28 - old.length, y, old, C.red);
        this.strikes.push({ x: 28 - old.length, y, len: old.length });
      }
      g.text(29, y, `¤${pr}`, can ? (base > pr ? C.green : C.hi) : C.red);
      if (hov) this.ui.itemTooltip({ item: k, count: sh.store[k] });
      this.hit(1, y, 36, 2, (ck, gm) => this.buy(k, gm, ck.shift ? 5 : 1));
    });
    if (list.length > per) g.text(2, 22, `${this.scroll + 1}-${Math.min(list.length, this.scroll + per)} of ${list.length} (wheel)`, C.faint);
    g.text(40, 1, 'SELL (click your items)', C.hi);
    slotTable(this, g, 39, 2, 9, p.inv, 0, INV_SIZE, { onClick: (i, ck, gm) => this.sell(i, gm, ck.shift) });
    const hs = p.inv.findIndex((q, i) => q && this.hovering(40 + (i % 9) * 4, 3 + Math.floor(i / 9) * 3, 3, 2));
    if (hs >= 0 && p.inv[hs].item !== 'coin') {
      const k = p.inv[hs].item;
      const pr = this.wants(k, game) ? this.sellPrice(k, game) : 0;
      const glut = game.sim.sellGlut(this.npc, k);
      const lot = ITEMS[k].exchange;
      const room = lot ? this.oldRoom(game) : 0;
      // (Wanted, but more than their purse holds: said plainly.)
      const broke = this.wants(k, game) && pr > 0 && sh && sh.purse.get() < pr;
      g.text(40, 16, !this.wants(k, game) ? 'They don\'t want that.' : pr <= 0 ? 'They have all they want of that.' : broke ? `Worth ¤${pr}, but they can't afford it` : lot ? (room >= lot ? `They'll change them: ¤${pr} for every ${lot}` : 'They\'ve changed all they will today.') : `They'll pay ¤${pr}${glut < 1 ? ' for the next one' : ' each'}`, this.wants(k, game) && pr > 0 && !broke && (!lot || room >= lot) ? C.green : C.red);
      if (broke) g.text(40, 17, `(their purse holds ¤${Math.max(0, Math.floor(sh.purse.get()))})`, C.orange);
      if (lot && room >= lot && !broke) g.text(40, 17, `(up to ${room} more today)`, C.faint);
      const mf = game.sim.market.factor(this.npc.layout, k);
      if (broke) {
        // (Said above.)
      } else if (this.wants(k, game) && pr > 0 && glut < 1) g.text(40, 17, '(they have plenty: less each)', C.orange);
      else if (this.wants(k, game) && pr > 0 && mf < 0.9) g.text(40, 17, '(plenty about round here: cheap)', C.orange);
      else if (this.wants(k, game) && pr > 0 && mf > 1.1) g.text(40, 17, '(short round here: a good price)', C.green);
      else if (this.wants(k, game) && game.sim.careers.sellFactor(this.npc, k) > 1) g.text(40, 17, '(licensed seller\'s premium)', C.cyan);
    }
    const purse = sh ? sh.purse.get() : 0;
    g.text(40, 18, `Your coins: ¤${coins}`, C.hi);
    // (Round 83) Turned down for want of coin: their purse shakes, red, a
    // moment; and why they won't take it, said here, under it all.
    const no = this.notice;
    const shake = no && no.purse && no.t < 0.6 ? (Math.floor(no.t * 22) % 2 ? 1 : -1) : 0;
    g.text(40 + shake, 19, `Their purse: ¤${Math.floor(purse)}`, no && no.purse && no.t < 1.6 ? C.red : purse < 10 ? C.orange : C.dim);
    if (no) wrap(no.text, 36).slice(0, 3).forEach((l, i) => g.text(40, 22 + i, l, no.t < 2.4 ? C.red : C.orange));
    const e = this.npc.layout.econ;
    if (e && !this.npc.visit) g.text(40, 20, `Sales tax ${Math.round(e.tax * 50)}% · ${repLevel(game.sim.opinion(this.npc)).label} prices`, C.faint);
    const parts = game.sim.priceParts(this.npc);
    if (parts.discount < 1) g.text(40, 21, `Discount ${Math.round((1 - parts.discount) * 100)}%: ${parts.reasons.join(', ')}`.slice(0, 37), C.green);
  }
  buy(k, game, n) {
    const p = game.player;
    const sh = this.shop(game);
    const e = this.npc.layout.econ;
    let bought = 0;
    let spent = 0;
    for (let i = 0; i < n; i++) {
      const pr = this.price(k, game);
      if (countItem(p.inv, 'coin') < pr || !sh.store[k]) break;
      removeItem(p.inv, 'coin', pr);
      st.take(sh.store, k, 1);
      const tax = e && !this.npc.visit ? Math.floor(pr * e.tax * 0.5) : 0;
      if (tax) e.treasury += tax;
      sh.purse.add(pr - tax);
      const left = p.give(k, 1);
      if (left) game.spawnDrop(k, left, p.x, p.y, p.z, true);
      bought++;
      spent += pr;
    }
    if (bought) {
      game.audio?.play('coin');
      game.sim.noteTrade(this.npc, spent);
      game.sim.market.trade(this.npc.layout, k, -bought, 'player');
      this.npc.say(this.npc.rng.pick(['Pleasure doing business!', 'Thank you kindly.', 'Enjoy!', 'Come again!']), 2);
    } else game.audio?.play('error');
  }
  // (Round 83) Why they won't (or can't) take it, in the window itself
  // (and their purse shaken red, if it's for want of coin).
  refuse(text, purse = false) {
    this.notice = { text, purse, t: 0 };
  }
  sell(i, game, all) {
    const p = game.player;
    const s = p.inv[i];
    const sh = this.shop(game);
    if (!s || s.item === 'coin' || !sh) return;
    const first = this.npc.name.split(' ')[0];
    const iname = ITEMS[s.item].name;
    if (!this.wants(s.item, game)) {
      this.npc.say(this.npc.rng.pick(['I\'ve no use for that.', 'Not interested, sorry.']), 2);
      this.refuse(`${first} has no use for ${iname}: it's not what they trade in.`);
      game.audio?.play('error');
      return;
    }
    // One at a time: each one they take makes the next worth a little less
    // (unless it's what their trade runs on), until they want no more.
    const item = s.item;
    // (Old coin's changed by the lot: two for a gold coin.)
    const lot = ITEMS[item].exchange || 1;
    if (s.count < lot) {
      this.npc.say(`I change those ${lot} for a coin. You've only the ${s.count === 1 ? 'one' : s.count}.`, 2.5);
      this.refuse(`Old coin is changed ${lot} at a time: you've only ${s.count}.`);
      game.audio?.play('error');
      return;
    }
    const room = ITEMS[item].exchange ? this.oldRoom(game) : Infinity;
    if (room < lot) {
      this.npc.say('I\'ve changed all the old coin I can carry today.', 2.5);
      this.refuse(`${first} has changed all the old coin they will today.`);
      game.audio?.play('error');
      return;
    }
    // (Round 83: no cap on most things. Infinity % 1 is NaN, which made a
    // NaN of the count and turned down every sale but old coin's.)
    const want = Math.min(all ? s.count - (s.count % lot) : lot, room === Infinity ? Infinity : room - (room % lot));
    let n = 0;
    let paid = 0;
    let why = null;
    while (n + lot <= want) {
      const pr = this.sellPrice(item, game);
      if (pr <= 0) {
        why = 'full';
        break;
      }
      if (sh.purse.get() < pr) {
        why = 'money';
        break;
      }
      sh.purse.add(-pr);
      st.add(sh.store, item, lot);
      paid += pr;
      n += lot;
    }
    if (n <= 0) {
      const purse = Math.max(0, Math.floor(sh.purse.get()));
      const line = why === 'full' ? this.npc.rng.pick(['I\'ve got more of those than I can use.', 'No more of those, thanks. I\'m full up.', 'I couldn\'t sell another one.']) : `I'd give you ¤${this.sellPrice(item, game)} for that, but I've only ¤${purse} to my name. Come back once I've sold a few things.`;
      this.npc.say(line, 3.5);
      if (why === 'money') {
        game.ui.msg(`${first} can't afford it: their purse holds ¤${purse}. Buy something from them first, or come back another day.`, '#ffb080');
        this.refuse(`${first} can't afford it: ¤${this.sellPrice(item, game)} wanted, ¤${purse} in their purse. Buy something first, or come back later.`, true);
      } else this.refuse(`${first} has all the ${iname} they can use just now.`);
      game.audio?.play('error');
      return;
    }
    s.count -= n;
    if (s.count <= 0) p.inv[i] = null;
    if (ITEMS[item].exchange) this.npc.rec.oldTaken.n += n;
    const left = p.give('coin', paid);
    if (left) game.spawnDrop('coin', left, p.x, p.y, p.z, true);
    game.sim.noteTrade(this.npc, Math.ceil(paid / 2));
    game.sim.market.trade(this.npc.layout, item, n, 'player');
    game.audio?.play('coin');
    // (A cook who buys a recipe learns it, and cooks it after.)
    if (ITEMS[item].kind === 'recipe' && this.npc.rec && ['cook', 'innkeeper', 'baker', 'barkeep'].includes(this.npc.rec.job)) {
      const rec = this.npc.rec;
      rec.recipes ||= [];
      if (!rec.recipes.some((r) => r.key === ITEMS[item].recipe)) {
        rec.recipes.push(recipeOf(ITEMS[item].recipe));
        if (rec.recipes.length > 6) rec.recipes.shift();
        this.npc.say(this.npc.rng.pick(['Oh, I\'ll be making this one!', 'Now that\'s a dish worth knowing.', 'I\'ll try it tonight.']), 2.5, '#ffe0a0');
      }
    }
    if (why === 'full') {
      this.npc.say('That\'s all of those I can take.', 2.5);
      this.refuse(`${first} took ${n}: that's all the ${iname} they can use.`);
    } else if (why === 'money') {
      this.npc.say('That\'s all I can afford for now.', 2.5);
      game.ui.msg(`${first} ran out of coin after ${n} (¤${paid}). Their purse is empty for now.`, '#ffb080');
      this.refuse(`${first} ran out of coin after ${n} (¤${paid}): their purse is empty for now.`, true);
    } else this.notice = null;
  }
  onWheel(d) {
    this.scroll += Math.sign(d);
  }
  drawPixels(ctx) {
    ctx.fillStyle = '#ff4040';
    for (const st of this.strikes || []) ctx.fillRect((this.x + st.x) * CHAR_W, (this.y + st.y) * CHAR_H + Math.floor(CHAR_H / 2), st.len * CHAR_W, 1);
  }
  onClose(game) {
    if (game && game.talkingTo === this.npc) game.talkingTo = null;
    if (game) game.sim.closeShop(this.npc);
  }
  update(dt, game) {
    if (this.notice && (this.notice.t += dt) > 4) this.notice = null;
    if (game && (this.npc.dead || this.npc.distTo(game.player) > 6)) this.close();
  }
}

// ---------------------------------------------------------------- justice
// (Round 83) A master's question to the class (see saga/motifs/academy.js):
// pick an answer (1 to 3), or let it pass (Esc, or wait). The same answers
// are in the master's talk, for anyone who'd rather go up and say it.
export class QuestionWindow extends Window {
  constructor(ui, spec) {
    super(ui, 58, 9 + Math.min(4, wrap(spec.q, 54).length), { kind: 'question' });
    this.spec = spec;
    this.t = 0;
  }
  draw(g, game) {
    const s = this.spec;
    g.box(0, 0, this.w, this.h, { bg: 'rgba(16,22,34,0.96)', double: true, fg: C.cyan, title: s.mine ? 'PUT TO YOU' : 'A QUESTION' });
    g.text(2, 1, `${s.who} asks${s.mine ? ' you' : ' the room'}:`.slice(0, this.w - 4), C.cyan);
    const q = wrap(`"${s.q}"`, this.w - 4).slice(0, 4);
    q.forEach((l, i) => g.text(2, 2 + i, l, C.white));
    s.opts.forEach((o, i) => {
      const y = 3 + q.length + i;
      const hov = this.hovering(2, y, this.w - 4, 1);
      g.fill(2, y, this.w - 4, 1, ' ', C.fg, hov ? C.bgHi : undefined);
      g.text(3, y, `[${i + 1}] ${o}`.slice(0, this.w - 5), hov ? C.white : C.fg);
      this.hit(2, y, this.w - 4, 1, () => this.answer(game, i));
    });
    const left = Math.max(0, 1 - this.t / (s.time || 25));
    const bw = this.w - 28;
    g.text(2, this.h - 1, ' 1-3 answer · Esc pass ', C.faint);
    g.text(this.w - bw - 2, this.h - 1, '■'.repeat(Math.round(left * bw)).padEnd(bw, '·'), left > 0.3 ? C.cyan : C.orange);
  }
  answer(game, i) {
    this.close();
    game.sim.saga?.answer(this.spec.tid, sagaPid(game.player), i);
  }
  onKey(k, game) {
    const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(k.code);
    if (i >= 0 && i < this.spec.opts.length) this.answer(game, i);
    else if (k.code === 'Escape') this.close();
    return true;
  }
  update(dt) {
    this.t += dt;
    if (this.t > (this.spec.time || 25)) this.close();
  }
}

// (Round 83) Out after curfew, told twice to leave town, and still here
// (and not from round here): be walked out on a rope, or resist and be
// arrested.
export class CurfewWindow extends Window {
  constructor(ui, guard, sid) {
    super(ui, 60, 12, { kind: 'halt' });
    this.guard = guard;
    this.sid = sid;
  }
  draw(g, game) {
    const s = game.world.ow.settlements[this.sid];
    g.box(0, 0, this.w, this.h, { bg: 'rgba(40,24,8,0.96)', double: true, fg: C.hi, title: 'CURFEW' });
    g.text(2, 1, `${this.guard.name}, ${this.guard.title}:`, C.cyan);
    const lines = wrap(`"You've been told twice. You're not staying out on ${s ? s.name : 'our'} streets tonight. I'll walk you out of town, and you can come back in the morning. Or you can make this hard."`, this.w - 4);
    lines.slice(0, 4).forEach((l, i) => g.text(2, 3 + i, l, C.white));
    const opts = [['1', 'Be led out of town on a rope (back after six)', () => this.answer(game, true)], ['2', 'Resist (the guards will arrest you)', () => this.answer(game, false)]];
    opts.forEach(([k, label, fn], i) => {
      const y = 8 + i;
      const hov = this.hovering(2, y, this.w - 4, 1);
      g.fill(2, y, this.w - 4, 1, ' ', C.fg, hov ? C.bgHi : undefined);
      g.text(3, y, `[${k}] ${label}`, hov ? C.white : C.fg);
      this.hit(2, y, this.w - 4, 1, fn);
    });
    g.text(2, this.h - 1, ' 1/2 choose ', C.faint);
  }
  answer(game, out) {
    this.answered = true;
    this.close();
    const J = game.sim.justice;
    if (out) J.leadOut(this.sid, this.guard);
    else {
      J.commit(this.sid, 'curfew', { witnesses: [this.guard] });
      J.resist(this.sid, this.guard);
    }
  }
  onKey(k, game) {
    if (k.code === 'Digit1' || k.code === 'Enter') this.answer(game, true);
    else if (k.code === 'Digit2' || k.code === 'Escape') this.answer(game, false);
    else if (k.code === 'Digit3' && this.canPay(game)) this.purse(game);
    return true;
  }
  update(dt, game) {
    if (this.guard.dead) this.close();
    else {
      for (const g of game.guardsOf(this.sid)) g.haltT = Math.max(g.haltT, 2);
      // (Round 87) The guard waits there on your answer, not off about
      // their rounds.
      this.guard.curfewHold = 0.6;
    }
  }
  close() {
    if (!this.answered) this.guard.curfewHold = 0;
    super.close();
  }
}

export class HaltWindow extends Window {
  constructor(ui, guard, crimes) {
    super(ui, 60, 14, { kind: 'halt' });
    this.guard = guard;
    this.crimes = crimes;
    // (Round 154) What it'd take for them to have the wrong person.
    this.price = priceOf(ui.game, guard.settlement.id);
  }
  draw(g, game) {
    g.box(0, 0, this.w, this.h, { bg: 'rgba(40,24,8,0.96)', double: true, fg: C.hi, title: 'HALT!' });
    g.text(2, 1, `${this.guard.name}, ${this.guard.title}:`, C.cyan);
    const what = this.crimes.slice(-3).map((c) => lcFirst(describe(c)));
    const suspect = this.crimes.length && this.crimes.every((c) => c.suspected);
    // (Round 128) Whoever governs here is arrested as such: with all due
    // respect, and the law all the same.
    const ld = leaderOf(game, this.guard.settlement);
    const A = ld ? ld.address : null;
    const lines = wrap(ld
      ? suspect
        ? `"Forgive me, ${A}. You were seen near ${what.length ? 'the scene of ' + what.join(', ') : 'trouble'}, and the law makes no exception, not even for the ${ld.title}. I must ask you to come and answer for it."`
        : `"${A[0].toUpperCase() + A.slice(1)}... I'm sorry. You're under arrest${what.length ? ' for ' + what.join(', ') : ''}. The law binds the ${ld.title} as it binds the rest of us. Will you come quietly?"`
      : suspect
        ? `"You were seen near ${what.length ? 'the scene of ' + what.join(', ') : 'trouble'}. You're coming with us to answer some questions. Come quietly."`
        : `"You're under arrest${what.length ? ' for ' + what.join(', ') : ''}. Come quietly to the ${this.guard.settlement.type === 'village' ? 'village' : 'town'} jail, or we do this the hard way."`, this.w - 4);
    lines.slice(0, 4).forEach((l, i) => g.text(2, 3 + i, l, C.white));
    const opts = [['1', ld ? 'Submit to the law (go to jail and face a hearing)' : 'Come quietly (go to jail and face a hearing)', () => this.answer(game, true)], ['2', ld ? `Resist! (your own watch will fight to subdue you)` : 'Resist! (the guards will fight to subdue you)', () => this.answer(game, false)]];
    if (this.canPay(game)) opts.push(['3', `(Quietly) Hold out a purse (¤${this.price})`, () => this.purse(game)]);
    opts.forEach(([k, label, fn], i) => {
      const y = 8 + i;
      const hov = this.hovering(2, y, this.w - 4, 1);
      g.fill(2, y, this.w - 4, 1, ' ', C.fg, hov ? C.bgHi : undefined);
      g.text(3, y, `[${k}] ${label}`, hov ? C.white : C.fg);
      this.hit(2, y, this.w - 4, 1, fn);
    });
    g.text(2, this.h - 1, this.canPay(game) ? ' 1/2/3 choose ' : ' 1/2 choose ', C.faint);
  }
  canPay(game) {
    return !this.tried && this.price > 0 && countItem(game.player.inv, 'coin') >= this.price;
  }
  purse(game) {
    this.tried = true;
    const r = purseAtHalt(game, this.guard);
    this.guard.say(r.line, 3.5);
    if (r.ok) {
      this.answered = true;
      this.close();
    }
  }
  answer(game, quiet) {
    this.answered = true;
    this.close();
    const sid = this.guard.settlement.id;
    if (quiet) game.sim.justice.surrender(sid, this.guard);
    else game.sim.justice.resist(sid, this.guard);
  }
  onKey(k, game) {
    if (k.code === 'Digit1' || k.code === 'Enter') this.answer(game, true);
    else if (k.code === 'Digit2' || k.code === 'Escape') this.answer(game, false);
    return true;
  }
  update(dt, game) {
    if (this.guard.dead) this.close();
    // The guards wait for an answer.
    else for (const g of game.guardsOf(this.guard.settlement.id)) g.haltT = Math.max(g.haltT, 2);
  }
}

export class TrialWindow extends Window {
  constructor(ui, v) {
    super(ui, 70, 26, { kind: 'trial' });
    this.v = v;
  }
  draw(g, game) {
    const v = this.v;
    g.box(0, 0, this.w, this.h, { bg: 'rgba(24,18,12,0.97)', double: true, fg: C.hi, title: `HEARING · ${v.town.toUpperCase()}` });
    g.text(2, 1, `Presiding: ${v.judgeTitle} ${v.judgeName}`, C.cyan);
    // (Round 128) A hearing of the one who governs here: the court speaks
    // to them as such, and the town will be talking of nothing else.
    const ld = leaderOf(game, game.world.ow.settlements[v.sid]);
    const A = ld ? ld.address : null;
    if (ld) g.text(2, 2, `In the matter of the ${ld.title}, ${game.playerName}`.slice(0, this.w - 4), C.hi);
    g.text(2, 3, 'CHARGES', C.hi);
    let y = 4;
    if (!v.charges.length) g.text(3, y++, 'None.', C.dim);
    for (const c of v.charges.slice(0, 6)) {
      g.text(3, y, c.proven ? '■' : '□', c.proven ? C.red : C.green);
      g.text(5, y, c.text.slice(0, 46), c.proven ? C.fg : C.dim);
      g.text(52, y, c.proven ? 'PROVEN' : 'NOT PROVEN', c.proven ? C.red : C.green);
      y++;
      const who = c.guardSaw ? ['a guard', ...c.names] : c.names;
      if (who.length) g.text(7, y++, `Witness: ${who.slice(0, 3).join(', ')}`.slice(0, 60), C.faint);
      else if (c.seenNames && c.seenNames.length) g.text(7, y++, `Seen nearby: ${c.seenNames.slice(0, 3).join(', ')}${c.found ? ' · goods found on you' : ''}`.slice(0, 60), C.faint);
      else g.text(7, y++, c.found ? 'Stolen goods found on you, but no witness' : 'No living witness', C.faint);
    }
    y++;
    const opts = [];
    if (!v.proven.length) {
      g.text(2, y++, ld ? `"Nothing can be proven. The court begs your pardon, ${A}."` : '"Nothing can be proven. You are free to go."', C.green);
      opts.push(['1', 'Leave', 'free']);
    } else if (v.sentence === 'exile' || v.sentence === 'death') {
      g.text(2, y++, `Previous serious convictions here: ${v.prior}.`, C.orange);
      const t = ld
        ? v.sentence === 'exile' ? `"It gives this court no pleasure, ${A}. No one who rules may break the law so often and still rule here. You are BANISHED from ${v.town}."` : `"Crown or no crown, ${A}, your crimes are beyond forgiveness. The sentence is DEATH."`
        : v.sentence === 'exile' ? `"You are a menace. You are BANISHED from ${v.town}, never to return."` : v.piracy ? '"For piracy on the high seas: you will HANG at the harbour mouth, at dawn."' : '"Your crimes are beyond forgiveness. The sentence is DEATH."';
      for (const l of wrap(t, this.w - 4)) g.text(2, y++, l, C.red);
      if (!v.pleaded && !v.piracy) opts.push(['2', 'Plead for mercy', 'plead']);
      opts.unshift(['1', 'Accept your fate', 'accept']);
      // (Round 130) A pirate's way out: the King's Pardon.
      if (v.piracy) {
        for (const l of wrap('"Or take the King\'s Pardon: renounce the brethren and the sea, and go free."', this.w - 4)) g.text(2, y++, l, C.hi);
        opts.push([String(opts.length + 1), 'Take the King\'s Pardon (renounce the brethren)', 'pardon']);
      }
    } else {
      if (ld) for (const l of wrap(`"The law is the same for the ${ld.title} as for the least of us, ${A}. The court sets a fine."`, this.w - 4)) g.text(2, y++, l, C.white);
      g.text(2, y, `Fine: ¤${v.fine}`, C.hi);
      if (v.fineScale !== 1) g.text(16, y, `(local fines ×${v.fineScale})`, C.faint);
      g.text(44, y++, `Your coins: ¤${v.coins}`, v.canPay ? C.green : C.red);
      if (!v.canPay) g.text(2, y++, `You can't pay: that's ${v.hours} hours in the cell.`, C.orange);
      if (v.mercy === true) g.text(2, y++, ld ? `"Very well, ${A}. The court will show some mercy."` : '"Very well, I will show some mercy."', C.green);
      else if (v.mercy === false) g.text(2, y++, ld ? `"Your rank does not move this court, ${A}."` : '"Your pleas do not move me."', C.orange);
      if (v.canPay) opts.push(['1', `Pay ¤${v.fine} and go free`, 'pay']);
      opts.push([String(opts.length + 1), `Serve ${v.hours} hours in the cell`, 'serve']);
      if (!v.pleaded) opts.push([String(opts.length + 1), ld ? 'Ask the court for leniency' : 'Plead for mercy', 'plead']);
    }
    if (v.citizen && v.proven.length) g.text(2, y++, ld && ld.scope === 'town' ? 'Your citizenship will be revoked, and your office with it.' : 'Your citizenship will be revoked.', C.red);
    if (v.weapons === 'returned' && v.sentence !== 'death') g.text(2, y++, 'Your weapons will be returned when you are released.', C.dim);
    else if (v.weapons === 'forfeit') g.text(2, y++, 'Your weapons are forfeit.', C.orange);
    if (v.stripped) g.text(2, y++, 'You are dismissed from the watch: your badge and kit are taken.', C.orange);
    y = Math.max(y + 1, this.h - 2 - opts.length);
    this.opts = opts;
    opts.forEach(([k, label, choice], i) => {
      const yy = y + i;
      const hov = this.hovering(2, yy, this.w - 4, 1);
      g.fill(2, yy, this.w - 4, 1, ' ', C.fg, hov ? C.bgHi : undefined);
      g.text(3, yy, `[${k}] ${label}`, hov ? C.white : C.fg);
      this.hit(2, yy, this.w - 4, 1, (ck, gm) => this.pick(choice, gm));
    });
  }
  pick(choice, game) {
    const r = game.sim.justice.resolve(choice);
    if (choice === 'plead' && r) {
      this.v = r;
      return;
    }
    this.close();
  }
  onKey(k, game) {
    const m = /^Digit(\d)$/.exec(k.code);
    if (m && this.opts) {
      const o = this.opts.find((q) => q[0] === m[1]);
      if (o) this.pick(o[2], game);
    }
    return true;
  }
}

// Who you are: citizenship, work, the escort you hired, open requests and
// your standing with the law.
export function playerProfile(game) {
  const sim = game.sim;
  const cz = sim.citizen;
  const town = cz ? game.world.ow.settlements[cz.sid] : null;
  // (Round 125) A ruler or a town's head is that first.
  const pid = sim.office ? sim.office.pid() : null;
  const K = sim.crown && pid ? sim.crown.heldBy(pid) : null;
  const kciv = K ? game.world.ow.civs[K.civ] : null;
  const T = !kciv && sim.office ? sim.office.heldBy(pid) : null;
  const ts = T ? game.world.ow.settlements[T.sid] : null;
  const lead = kciv ? `${shortTitle(kciv)} of the ${kciv.name.replace(/^The /, '')}` : ts ? `${headTitle(T.charter, ts, T.holder && T.holder.style)} of ${ts.name}` : null;
  return {
    name: game.playerName,
    citizen: !!town,
    leader: !!lead,
    color: lead ? '#ffd070' : town ? C.green : C.cyan,
    title: lead || (town ? `Citizen of ${town.name}` : 'Adventurer'),
    job: sim.careers.title(),
    renown: sim.bestRenown(),
  };
}

export class JournalWindow extends Window {
  constructor(ui) {
    super(ui, 70, 32, { kind: 'journal' });
    this.closeOnOutside = true;
    this.scroll = 0;
  }
  draw(g, game) {
    const sim = game.sim;
    const car = sim.careers;
    const pr = playerProfile(game);
    g.box(0, 0, this.w, this.h, { bg: 'rgba(28,22,16,0.96)', double: true, title: 'JOURNAL' });
    g.text(3, 1, pr.name, C.hi);
    g.text(4 + pr.name.length, 1, `· ${pr.title}`, pr.color);
    if (pr.renown) g.text(3, 2, `The ${pr.renown.title}`, C.hi);
    // (Written out line by line, then shown from wherever it's scrolled to.)
    const rows = [];
    let y = 0;
    const put = (x, row, text, col) => (rows[row] ||= []).push({ x, text, col });
    const head = (t) => {
      y++;
      put(2, y++, t, C.hi);
    };
    const para = (t, col = '#e0d0b0', ind = 3) => {
      for (const l of wrap(t, this.w - ind - 3)) put(ind, y++, l, col);
    };
    head('WORK');
    if (pr.job) {
      para(pr.job, C.purple);
      for (const l of car.jobDetails()) para(l, C.dim, 5);
    } else para('No trade of your own. Ask a mayor about an official profession, or a shopkeeper for work.', C.dim);
    if (car.escort) {
      head('ESCORT');
      para(`${car.escort.name}, a guard of ${car.townName(car.escort.sid)}, is with you for another ${Math.ceil(car.hoursLeft())} hours.`);
    }
    // (Round 52) What you've taken on in the world's stories (see O).
    const qs = questSummary(game);
    if (qs.length) {
      head('QUESTS (O for the full log)');
      for (const q of qs.slice(0, 6)) para(`• ${q.text}`, q.ready ? C.green : C.cyan);
      if (qs.length > 6) para(`...and ${qs.length - 6} more.`, C.dim);
    }
    head('REQUESTS');
    const fav = sim.favors.list;
    const mail = sim.diplomacy.letters.filter((q) => q.status === 'player');
    if (!fav.length && !mail.length) para('Nobody is waiting on you. Ask around: "Need a hand with anything?"', C.dim);
    for (const q of mail) para(`• Carry the mayor's dispatch from ${car.townName(q.from)} to the mayor of ${car.townName(q.to)}${q.where ? `, ${q.where} of ${car.townName(q.from)}` : ''} (¤${q.pay || 10})`, C.cyan);
    for (const f of fav) {
      const left = f.due - game.day;
      para(`• ${sim.favors.describe(f)}`, f.kind === 'slay' && f.kills >= f.count ? C.green : '#e0d0b0');
      put(this.w - 16, y - 1, left <= 0 ? 'due today' : `due in ${left}d`, left <= 0 ? C.orange : C.faint);
    }
    const cz = sim.citizen;
    if (cz) {
      const T = sim.layoutOf(cz.sid);
      if (T) {
        head('TAXES');
        const lt = cz.lastTax;
        para(`${car.townName(cz.sid)} taxes ${Math.round(T.econ.tax * 100)}% of what you earn there, plus a small head tax, each morning.${lt ? ` Last paid: ¤${lt.tax} on day ${lt.day}${lt.share ? ` (¤${lt.share} on ¤${lt.earned} earned, ¤${lt.poll} head tax)` : ''}.` : ''}${cz.owed ? ` You owe ${cz.owed} day${cz.owed > 1 ? 's' : ''}!` : ''}`, cz.owed ? C.orange : '#e0d0b0');
      }
    }
    head('STANDING');
    let any = false;
    for (const [sid, r] of sim.justice.record) {
      if (!r.convictions) continue;
      any = true;
      para(`${car.townName(sid)}: ${r.convictions} conviction${r.convictions > 1 ? 's' : ''}${sim.justice.exiled.has(sid) ? ' · BANISHED' : ''}`, C.orange);
    }
    // A deserter: one line for the whole realm, not a line a town.
    const flee = sim.war.deserters || {};
    const realmOf = (sid) => game.world.ow.settlements[sid]?.civ;
    for (const [cid, d] of Object.entries(flee)) {
      const civ = game.world.ow.civs.find((c) => String(c.id) === cid) || sim.realms.extraCivs?.find((c) => String(c.id) === cid);
      any = true;
      para(`DESERTER of the ${civ ? civ.name.replace(/^The /, '') : 'realm'} (${d.battle}): wanted in all its towns!`, C.red);
    }
    for (const sid of game.wanted.keys()) {
      if (!game.isWanted(sid)) continue;
      const civ = realmOf(sid);
      if (civ && flee[civ.id] && !sim.justice.pendingIn(sid).some((c) => c.type !== 'desertion')) continue;
      any = true;
      para(`Wanted in ${car.townName(sid)}!`, C.red);
    }
    if (!any) para('No crimes on record. Keep it that way.', C.dim);
    const deeds = [...sim.renown].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
    if (deeds.length) {
      head('RENOWN');
      para(deeds.slice(0, 4).map(([sid, v]) => {
        const t = sim.renownTitle(sid);
        const need = t === 'Hero' ? '' : ` (${(t ? RENOWN.hero : RENOWN.friend) - v} to ${t ? 'Hero' : 'Friend'})`;
        return `${car.townName(sid)}: ${t ? `${t} · ` : ''}${v} deeds${need}`;
      }).join(' · '), C.hi);
    }
    // The page: as much as fits, from where it's scrolled to.
    const top = 3;
    const view = this.h - 2 - top;
    this.maxScroll = Math.max(0, y - view);
    this.scroll = Math.max(0, Math.min(this.maxScroll, this.scroll));
    for (let r = 0; r < view; r++) for (const q of rows[r + this.scroll] || []) g.text(q.x, top + r, q.text, q.col);
    if (this.maxScroll > 0) {
      // A scroll bar down the right edge.
      const h = Math.max(1, Math.round((view * view) / y));
      const pos = Math.round((this.scroll / this.maxScroll) * (view - h));
      for (let r = 0; r < view; r++) g.text(this.w - 2, top + r, r >= pos && r < pos + h ? '█' : '│', r >= pos && r < pos + h ? C.dim : C.faint);
      if (this.scroll > 0) g.text(this.w - 12, top - 1, '▲ more', C.faint);
      if (this.scroll < this.maxScroll) g.text(this.w - 12, this.h - 2, '▼ more', C.faint);
    }
  }
  onWheel(d) {
    this.scroll = Math.max(0, Math.min(this.maxScroll || 0, this.scroll + Math.sign(d) * 3));
  }
  onKey(k) {
    if (k.code === 'KeyJ' || k.code === 'Enter') {
      this.close();
      return true;
    }
    const step = { ArrowDown: 1, ArrowUp: -1, KeyS: 1, KeyW: -1, PageDown: 10, PageUp: -10 }[k.code];
    if (step) {
      this.scroll = Math.max(0, Math.min(this.maxScroll || 0, this.scroll + step));
      return true;
    }
    return false;
  }
}

export class LedgerWindow extends Window {
  constructor(ui, game, s, L) {
    super(ui, 62, 30, { kind: 'text' });
    this.s = s;
    this.L = L;
    this.closeOnOutside = true;
    // Two sides to the board: the town's own business, and its news.
    this.tab = 'town';
    this.scrolls = { town: 0, news: 0, work: 0 };
  }
  // (Round 52) What's asked for here and hereabouts (see sim/saga): read
  // here, it's heard of; what nobody in particular asks can be taken on
  // straight from the board.
  workLines(game) {
    const S = game.sim.saga;
    const lines = [];
    if (!S) return lines;
    const pid = sagaPid(game.player);
    const sid = this.s.id;
    const list = S.tasksIn(sid, pid);
    lines.push({ t: 'HELP WANTED', c: C.hi });
    if (!list.length) for (const l of wrap('Nothing posted. Folk with trouble have a ! over their heads.', this.w - 9)) lines.push({ t: l, c: C.dim });
    for (const t of list) {
      S.hear(pid, t);
      const mine = S.claimedBy(t, pid);
      lines.push({ t: '', c: C.fg });
      for (const l of wrap(`${mine ? '✓ ' : '• '}${t.title}`, this.w - 9)) lines.push({ t: l, c: mine ? C.green : '#f0e0c0' });
      const where = t.giver ? `Ask ${t.giverName}${t.giver.t === 'rec' && t.giver.sid !== sid ? ` of ${game.world.ow.settlements[t.giver.sid]?.name || 'elsewhere'}` : ''}.` : t.at ? `It's ${S.whereTask(t, sid)}.` : '';
      const pay = t.reward && t.reward.coins ? ` ¤${t.reward.coins}.` : '';
      for (const l of wrap(`${where}${pay}`.trim(), this.w - 11)) lines.push({ t: `  ${l}`, c: '#b8a888' });
      if (!t.giver && !mine && t.status === 'open') lines.push({ t: '  [Take it on]', c: C.cyan, act: t.id });
    }
    // (Round 83) Steady work: the shops wanting a hand, the watch, and the
    // trades the mayor licenses (all taken up by asking them in person).
    const car = game.sim.careers;
    const o = car && car.openings ? car.openings(this.L) : null;
    if (!o) return lines;
    const W = this.w - 9;
    const head = o.elder ? 'the elder' : 'the mayor';
    const ask = o.mayor ? o.mayor : head;
    lines.push({ t: '', c: C.fg });
    lines.push({ t: 'POSITIONS', c: C.hi });
    if (!o.shops.length) for (const l of wrap('No shop is taking anyone on today.', W)) lines.push({ t: l, c: C.dim });
    for (const j of o.shops) {
      lines.push({ t: '', c: C.fg });
      for (const l of wrap(`${j.mine ? '✓ ' : '• '}${j.role} at the ${j.bname}`, W)) lines.push({ t: l, c: j.mine ? C.green : '#f0e0c0' });
      for (const l of wrap(`¤${j.wage} a task, ${clock(j.shift[0])}-${clock(j.shift[1])}. ${j.mine ? 'Your place.' : `Ask ${j.who}.`}`, W - 2)) lines.push({ t: `  ${l}`, c: '#b8a888' });
    }
    if (o.watch) {
      lines.push({ t: '', c: C.fg });
      for (const l of wrap(`${o.watch.mine ? '✓ ' : '• '}The watch is taking on guards`, W)) lines.push({ t: l, c: o.watch.mine ? C.green : '#f0e0c0' });
      const how = o.watch.mine ? 'You\'re sworn in.' : `Citizens only${o.watch.citizen ? ' (you are one)' : ''}; sworn service, no fee. Paid by the hour on duty. Ask ${ask}.`;
      for (const l of wrap(how, W - 2)) lines.push({ t: `  ${l}`, c: o.watch.citizen || o.watch.mine ? '#b8a888' : C.dim });
    }
    if (o.trades.length) {
      lines.push({ t: '', c: C.fg });
      for (const l of wrap(`• Licensed trades (ask ${ask})`, W)) lines.push({ t: l, c: '#f0e0c0' });
      for (const t of o.trades) {
        const fee = t.mine ? 'yours' : `¤${t.fee}${t.workshop ? ' with a workshop' : ''}`;
        lines.push({ t: `  ${t.title}: ${fee}`.slice(0, W + 2), c: t.mine ? C.green : '#b8a888' });
      }
    }
    return lines;
  }
  setTab(t) {
    if (t === this.tab) return;
    this.scrolls[this.tab] = this.scroll || 0;
    this.tab = t;
    this.scroll = this.scrolls[t] || 0;
    this.ui.audio?.play('select');
  }
  // The town's business: who runs it, its money, laws and realm.
  townLines(game) {
    const { s, L } = this;
    const e = L.econ;
    const out = [];
    const row = (k, v, col = '#f0e0c0') => out.push({ k, t: v, c: col });
    const m = mayorOf(L);
    // (Its own people: not those who've moved away for good.)
    const living = townsfolk(L);
    const you = game.sim.playerCount(s.id);
    const pop = living.length + you;
    const coffers = e.treasury > pop * 35 ? 'overflowing' : e.treasury > pop * 15 ? 'healthy' : e.treasury > pop * 5 ? 'thin' : 'nearly empty';
    row(s.type === 'village' ? 'Elder' : 'Mayor', m ? `${m.name.first} ${m.name.last}` : '(none: the council governs)');
    row('Population', `${pop}${you ? ' (you among them)' : ''}${game.sim.playerGuard(s.id) ? ', you on the watch' : ''}`);
    row('Treasury', `¤${e.treasury} (${coffers})`, coffers === 'nearly empty' ? C.orange : '#f0e0c0');
    row('Taxes', `${Math.round(e.tax * 100)}% of earnings${e.taxY ? ` (¤${e.taxY} collected)` : ''}`);
    row('Fines', e.fineScale > 1.05 ? `harsh (×${e.fineScale})` : e.fineScale < 0.95 ? `lenient (×${e.fineScale})` : 'standard');
    const laws = lawList(L);
    if (!laws.length) row('Laws', 'No special laws');
    laws.forEach((id, i) => row(i ? '' : 'Laws', LAWS[id].name + (byDecree(L, id) && !L.econ.laws[id] ? ' (realm)' : '')));
    // The realm: who rules it and from where, what they've decreed, what
    // this town sends the capital (or gets from it), and the neighbours.
    const civ = s.civ;
    const R = civ ? game.sim.realms.realm(civ) : null;
    if (R) {
      const capS = game.world.ow.settlements[R.capital];
      const rn = game.sim.realms.rulerName(civ);
      row('Realm', R.capital === s.id ? `Capital: ${rn || 'no ruler yet'}` : `${rn || 'Ruled'} from ${capS ? capS.name : '?'}`);
      const d = R.decrees;
      const dec = [d.taxFloor ? `tax at least ${Math.round(d.taxFloor * 100)}%` : null, d.armsBan ? 'no weapons' : null,
        ...d.tariffOn.map((id) => `tariff on the ${game.world.ow.civs[id]?.name.replace(/^The /, '') || '?'}`)].filter(Boolean);
      if (d.watch && d.watch !== 'standard') dec.push(d.watch === 'heavy' ? 'a heavy watch' : 'a light watch');
      if (d.draft && d.draft !== 'none') dec.push(d.draft === 'all' ? 'elders and children drafted' : 'elders drafted');
      row('Decrees', dec.length ? dec.join(', ') : 'none');
      // Allies, lords and vassals; a war, and how it goes.
      game.sim.politics.summary(civ).forEach((t, i) => row(i ? '' : 'Pacts', t, C.green));
      game.sim.war.summary(civ).forEach((t, i) => row(i ? '' : 'War', t, i ? '#f0e0c0' : C.orange));
      if (R.capital !== s.id && (e.independence ?? -1) > 0) row('Unrest', `${Math.round(Math.min(1, (e.independence + 1) / 2) * 100)}% for breaking away${e.secedeVotes ? ': talk of it everywhere' : ''}`, e.secedeVotes ? C.orange : '#f0e0c0');
      if (civ.freed) row('Freedom', `free of the ${game.world.ow.civs[civ.freed.from]?.name.replace(/^The /, '') || '?'} since day ${Math.max(1, civ.freed.day)}`, C.green);
      const aid = (e.royalAid || []).slice(-1)[0];
      if (R.capital !== s.id) row('Tribute', `${Math.round(R.share * 100)}% of taxes to the capital${e.tributeY ? ` (¤${e.tributeY})` : ''}${aid ? `; help: ${aid.kind === 'guard' ? 'a guard' : aid.kind === 'road' ? 'a road' : aid.kind === 'wall' ? 'a wall' : '¤' + aid.amount}` : ''}`);
      else row('Tribute', `¤${R.tribute} received from the realm`);
      game.world.ow.civs.filter((o) => o !== civ).forEach((o, i) => {
        const st = game.sim.realms.standing(civ, o);
        row(i ? '' : 'Relations', `${st}: ${o.name.replace(/^The /, '')}`, st === 'hostile' ? C.orange : st === 'friendly' ? C.green : '#f0e0c0');
      });
    }
    if ((e.raidAlert || 0) > game.sim.abs) row('Warning', 'Raiders have been seen nearby. Merchants are keeping off the roads.', C.orange);
    const hungry = living.filter((r) => r.hungry >= 1).length;
    row('Food', hungry ? `${hungry} going hungry` : 'Everyone is fed', hungry ? C.orange : C.green);
    const visits = (game.sim.visits.get(s.id) || []).filter((v) => game.sim.abs >= v.arrive && game.sim.abs < v.leave);
    const advs = game.sim.adventurers.here(s.id);
    if (visits.length || advs.length) row('Visitors', [visits.length ? `Merchant from ${visits[0].fromName}` : null, advs.length ? `${advs.length === 1 ? `${advs[0].name.first} ${advs[0].name.last}, adventurer` : `${advs.length} adventurers`}` : null].filter(Boolean).join('; '));
    const k = stockOf(L);
    const mk = game.sim.market.notes(L, 3);
    if (mk.length) row('Market', mk.map((q) => q.text).join('; '), '#f0e0c0');
    row('Stores', `${k.wood} timber, ${k.stone} stone${e.short ? ` (short for a ${BUILDING_NAMES[e.short]?.toLowerCase() || e.short})` : ''}`, e.short ? C.orange : '#f0e0c0');
    const t = TIERS[s.type];
    if (t) {
      const lack = promotionNeeds(game.sim, L);
      const wait = promotionWait(L, game.day);
      row('Growth', lack.length ? `To become a ${t.next}: ${lack.join(', ')}` : `Ready to become a ${t.next}${wait ? `, if it holds ${wait} more day${wait === 1 ? '' : 's'}` : ''}`, lack.length ? '#f0e0c0' : C.green);
    }
    // (Round 148) And the other way.
    const f = FADES[s.type];
    if (f && e.lowDay !== undefined) row('Decline', `Fewer than ${f.pop} people: a ${f.to} again in ${Math.max(1, f.days - (game.day - e.lowDay))} days, if none come`, C.orange);
    // (Long values wrap onto the lines below.)
    const lines = [];
    for (const r of out) wrap(r.t, this.w - 23).forEach((l, i) => lines.push({ k: i ? '' : r.k, t: l, c: r.c }));
    return lines;
  }
  // The town's news: what's happened here, newest first, and news from
  // other towns (which comes down after two days, fading as it goes).
  newsLines(game) {
    const e = this.L.econ;
    const lines = [];
    const now = game.sim.now();
    const far = freshRumours(e, now).reverse();
    // Wanted: the bands the council has put a price on.
    const wanted = game.sim.bandits ? game.sim.bandits.bountiesIn(this.L) : [];
    if (wanted.length) {
      lines.push({ t: 'WANTED', c: C.orange });
      for (const b of wanted) {
        const band = game.sim.bandits.get(b.band);
        const at = band && band.camp ? `, camped ${game.sim.bandits.where(band, this.L.settlement)}` : '';
        // (Read it here: the camp goes on your map.)
        if (band && band.camp) game.sim.bandits.learnOf(band, `the notice board in ${this.L.settlement.name}`);
        for (const l of wrap(`${b.name[0].toUpperCase()}${b.name.slice(1)} (${band ? band.members.length : '?'})${at}. ¤${b.perHead} a head, paid at the town hall.`, this.w - 7)) lines.push({ t: l, c: '#f0c090' });
      }
      lines.push({ t: '', c: C.fg });
    }
    lines.push({ t: 'NOTICES', c: C.hi });
    const notes = e.ledger.map((n, i) => ({ n, i })).sort((a, b) => b.n.day - a.n.day || b.i - a.i).map((q) => q.n);
    if (!notes.length) lines.push({ t: 'Nothing posted yet.', c: C.dim });
    // A rule between the days; the everyday comings and goings fainter
    // than the news that matters.
    let lastDay = null;
    for (const n of notes) {
      const d = Math.max(1, n.day);
      if (d !== lastDay) {
        const label = ` Day ${d}${d === game.day ? ' (today)' : d === game.day - 1 ? ' (yesterday)' : ''} `;
        const side = Math.max(2, Math.floor((this.w - 7 - label.length) / 2));
        if (lastDay !== null) lines.push({ t: '', c: C.fg });
        lines.push({ t: `${'─'.repeat(side)}${label}${'─'.repeat(side)}`, c: '#8a7a5a' });
        lastDay = d;
      }
      const minor = newsWeight(n.text) < 1;
      for (const l of wrap(n.text, this.w - 7)) lines.push({ t: l, c: minor ? '#8e826c' : '#e8d8b8' });
    }
    if (far.length) {
      lines.push({ t: '', c: C.fg });
      lines.push({ t: 'NEWS FROM AFAR', c: C.hi });
      for (const r of far) {
        const c = mixHex(C.cyan, '#3a4a4a', Math.min(0.85, rumourAge(r, now) * 1.1));
        for (const l of wrap(`${r.from}: ${r.text}`, this.w - 7)) lines.push({ t: l, c });
      }
    }
    return lines;
  }
  draw(g, game) {
    const { s } = this;
    g.box(0, 0, this.w, this.h, { bg: 'rgba(40,30,20,0.96)', double: true, title: 'NOTICE BOARD' });
    g.center(1, `${s.name.toUpperCase()} · ${s.empire ? 'Imperial capital' : cap(s.type)} of the ${s.civ ? s.civ.name.replace(/^The /, '') : 'free folk'}`, '#f0e0c0');
    // The tabs.
    const tabs = [['town', ' TOWN '], ['news', ' NEWS '], ['work', ' WORK ']];
    // (Centred: the three, and the gaps between them.)
    const span = tabs.reduce((n, [, l]) => n + l.length, 0) + (tabs.length - 1) * 3;
    let tx = Math.floor((this.w - span) / 2);
    for (const [id, label] of tabs) {
      const on = this.tab === id;
      const hov = this.hovering(tx, 3, label.length, 1);
      g.fill(tx, 3, label.length, 1, ' ', C.fg, on ? '#6a5030' : hov ? '#4a3a26' : '#2e2418');
      g.text(tx, 3, label, on ? C.hi : hov ? '#f0e0c0' : C.dim);
      this.hit(tx, 3, label.length, 1, () => this.setTab(id));
      tx += label.length + 3;
    }
    for (let x = 2; x < this.w - 2; x++) g.put(x, 4, '─', '#5a4a3a');
    const y = 5;
    const raw = this.tab === 'town' ? this.townLines(game) : this.tab === 'work' ? this.workLines(game) : this.newsLines(game);
    // (Nothing runs past the edge of the board: a line too long for it
    // wraps onto the next, indented as it was.)
    const lines = [];
    for (const l of raw) {
      if (l.k !== undefined || l.act || l.t.length <= this.w - 8) {
        lines.push(l);
        continue;
      }
      const pad = l.t.match(/^ */)[0];
      wrap(l.t.slice(pad.length), this.w - 8 - pad.length).forEach((t) => lines.push({ ...l, t: pad + t }));
    }
    const room = this.h - 1 - y;
    this.maxScroll = Math.max(0, lines.length - room);
    this.scroll = Math.max(0, Math.min(this.scroll || 0, this.maxScroll));
    lines.slice(this.scroll, this.scroll + room).forEach((l, i) => {
      if (l.act) {
        const hov = this.hovering(3, y + i, 16, 1);
        g.text(3, y + i, l.t, hov ? C.white : l.c, hov ? '#4a3a26' : undefined);
        this.hit(3, y + i, 16, 1, () => {
          const S = game.sim.saga;
          const t = S && S.task(l.act);
          if (t && t.status === 'open') {
            S.accept(t, { t: 'pl', pid: sagaPid(game.player) });
            if (t.at) game.world.ow.pin(t.at.x, t.at.z, t.pinLabel || t.title, t.glyph || '!');
            game.ui.msg(`You take it on: ${t.title}. (Quest log: O)`, C.cyan);
          }
        });
        return;
      }
      if (l.k !== undefined) {
        g.text(3, y + i, l.k, C.dim);
        g.text(18, y + i, l.t, l.c);
      } else g.text(3, y + i, l.t, l.c);
    });
    if (this.maxScroll) {
      const bar = Math.max(1, Math.floor(room * room / lines.length));
      const pos = Math.round((room - bar) * this.scroll / this.maxScroll);
      for (let i = 0; i < room; i++) g.put(this.w - 3, y + i, i >= pos && i < pos + bar ? '█' : '│', i >= pos && i < pos + bar ? '#c8a878' : '#5a4a3a');
    }
  }
  onWheel(d) {
    this.scroll = Math.max(0, Math.min(this.maxScroll || 0, (this.scroll || 0) + Math.sign(d) * 3));
  }
  onKey(k) {
    if (k.code === 'ArrowDown' || k.code === 'KeyS') this.scroll = Math.min(this.maxScroll || 0, (this.scroll || 0) + 1);
    else if (k.code === 'ArrowUp' || k.code === 'KeyW') this.scroll = Math.max(0, (this.scroll || 0) - 1);
    else if (k.code === 'PageDown') this.scroll = Math.min(this.maxScroll || 0, (this.scroll || 0) + 10);
    else if (k.code === 'PageUp') this.scroll = Math.max(0, (this.scroll || 0) - 10);
    else if (k.code === 'Digit1') this.setTab('town');
    else if (k.code === 'Digit2') this.setTab('news');
    else if (k.code === 'Digit3') this.setTab('work');
    else if (k.code === 'ArrowLeft' || k.code === 'KeyA') this.setTab({ town: 'work', news: 'town', work: 'news' }[this.tab]);
    else if (k.code === 'ArrowRight' || k.code === 'KeyD' || k.code === 'Tab') this.setTab({ town: 'news', news: 'work', work: 'town' }[this.tab]);
    else if (k.code === 'Enter' || k.code === 'Space' || k.code === 'KeyE') this.close();
    else return false;
    return true;
  }
}

// ---------------------------------------------------------------- world map
// (Zoomable and draggable, the whole world: see worldmap.js.)
export { MapWindow } from './worldmap.js';

// Where each place shows on the map, and how: a village is one square, a
// town two, a city a block of four (with a double line once it has walls).
// A place that has grown spreads into the squares next to it, but only once
// its streets have actually reached them.
const ICON_SIZE = { village: [1, 1], town: [2, 1], city: [2, 2] };
// Each road as runs of points along one lane of it (built stretches only,
// broken wherever \`open\` says the map doesn't show it).
export function roadLines(roads, open = () => true, every = 6) {
  const out = [];
  for (const r of roads) {
    const n = r.tiles.length;
    const fa = r.fromA ?? r.built ?? 0;
    const fb = r.fromB || 0;
    const built = (i) => r.done || i < fa || i >= n - fb;
    let run = [];
    const flush = () => {
      if (run.length > 1) out.push(run);
      run = [];
    };
    for (let i = 0; i < n; i += 2) {
      const [x, , z] = r.tiles[i];
      if (!built(i) || !open(x, z)) {
        flush();
        continue;
      }
      if (!run.length || i % every === 0 || i + 2 >= n) run.push([x, z]);
    }
    flush();
  }
  return out;
}

// Which way out of each map square the built roads go (N, S, E, W), from
// the order the road's tiles run in. A step across a corner goes round it.
export function roadCellLinks(roads) {
  const out = new Map();
  const link = (a, b) => {
    const ax = a % 10000;
    const az = Math.floor(a / 10000);
    const bx = b % 10000;
    const bz = Math.floor(b / 10000);
    const d = bx > ax ? 'E' : bx < ax ? 'W' : bz > az ? 'S' : 'N';
    const back = { E: 'W', W: 'E', S: 'N', N: 'S' }[d];
    if (!out.has(a)) out.set(a, new Set());
    if (!out.has(b)) out.set(b, new Set());
    out.get(a).add(d);
    out.get(b).add(back);
  };
  for (const r of roads) {
    const n = r.tiles.length;
    const fa = r.fromA ?? r.built ?? 0;
    const fb = r.fromB || 0;
    const built = (i) => r.done || i < fa || i >= n - fb;
    let prev = null;
    for (let i = 0; i < n; i += 2) {
      if (!built(i)) {
        prev = null;
        continue;
      }
      const [x, , z] = r.tiles[i];
      const k = Math.floor(z / REGION_D) * 10000 + Math.floor(x / REGION_W);
      if (prev !== null && prev !== k) {
        const px = prev % 10000;
        const pz = Math.floor(prev / 10000);
        const cx = k % 10000;
        const cz = Math.floor(k / 10000);
        if (Math.abs(cx - px) + Math.abs(cz - pz) === 1) link(prev, k);
        else if (Math.abs(cx - px) <= 1 && Math.abs(cz - pz) <= 1) {
          const mid = pz * 10000 + cx;
          link(prev, mid);
          link(mid, k);
        }
      }
      if (prev === null && !out.has(k)) out.set(k, new Set());
      prev = k;
    }
  }
  return out;
}

export function reachedCells(s) {
  const out = new Set();
  for (let cz = s.cz; cz < s.cz + (s.cd || 1); cz++) for (let cx = s.cx; cx < s.cx + (s.cw || 1); cx++) out.add(cz * 10000 + cx);
  for (const k of s.reach || []) out.add(k);
  return out;
}
export function settlementIcons(game) {
  const ow = game.world.ow;
  const out = new Map();
  let reach = null;
  // (A place that's grown a size has its bigger mark: into the squares it
  // has spread onto if it can, else onto open ground beside it.)
  let spill = false;
  const taken = (cx, cz, s) => {
    const c = ow.cell(cx, cz);
    if (!c || (!spill && !reach.has(cz * 10000 + cx))) return true;
    const o = out.get(cz * 10000 + cx);
    return (c.settlement !== null && c.settlement !== s.id) || (o && o.s !== s) || c.biome === 'ocean';
  };
  // (Round 68: an empire's capital three squares by three.)
  const size = (s) => (s.empire ? [3, 3] : ICON_SIZE[s.type] || [1, 1]);
  const list = [...ow.settlements].sort((a, b) => size(b)[0] * size(b)[1] - size(a)[0] * size(a)[1]);
  for (const s of list) {
    // (Round 130) A pirates' haven nobody here has found or heard of (or,
    // a village turned pirate, known only as the village it was).
    const hk = s.haven ? knowsHaven(game, s) : 'seen';
    if (!hk) continue;
    const shownHaven = !!s.haven && hk !== 'cover';
    const [w, h] = size(s);
    reach = reachedCells(s);
    spill = !!s.baseType && s.baseType !== s.type;
    // Start from the squares it was founded on, then grow sideways and down
    // (or up and left if there's no room).
    let x0 = s.cx;
    let z0 = s.cz;
    let cw = Math.min(w, s.cw || 1);
    let ch = Math.min(h, s.cd || 1);
    while (cw < w) {
      if (!taken(x0 + cw, z0, s)) cw++;
      else if (!taken(x0 - 1, z0, s)) {
        x0--;
        cw++;
      } else break;
    }
    while (ch < h) {
      let down = true;
      let up = true;
      for (let i = 0; i < cw; i++) {
        if (taken(x0 + i, z0 + ch, s)) down = false;
        if (taken(x0 + i, z0 - 1, s)) up = false;
      }
      if (down) ch++;
      else if (up) {
        z0--;
        ch++;
      } else break;
    }
    const L = game.world.layouts && game.world.layouts.get(s.id);
    const walled = L ? L.walled : s.type === 'city' && !s.baseType;
    for (let dz = 0; dz < ch; dz++) {
      for (let dx = 0; dx < cw; dx++) {
        let glyph;
        let shade = 0.35;
        if (cw === 1 && ch === 1) glyph = shownHaven ? (s.haven.razed ? ' †' : ' ☠') : s.type === 'village' ? ' ⌂' : s.type === 'town' ? '[]' : '▓▓';
        else if (ch === 1) {
          // (A city squeezed onto one row still reads as a city.)
          glyph = s.type === 'city' ? (dx === 0 ? '╠▓' : '▓╣') : dx === 0 ? '[■' : '■]';
          shade = s.type === 'city' ? 0.6 : 0.5;
        } else if (cw === 3 && ch === 3) {
          // An empire's capital: walls all round, its palace in the middle.
          const rows = [['╔═', '══', '═╗'], ['║▓', '▓▓', '▓║'], ['╚═', '══', '═╝']];
          glyph = rows[dz][dx];
          shade = dx === 1 && dz === 1 ? 0.95 : 0.7;
        } else {
          const [tl, tr, bl, br] = walled ? ['╔═', '═╗', '╚═', '═╝'] : ['┌─', '─┐', '└─', '─┘'];
          glyph = dz === 0 ? (dx === 0 ? tl : tr) : dx === 0 ? bl : br;
          shade = 0.6;
        }
        out.set((z0 + dz) * 10000 + x0 + dx, { s, glyph, shade, haven: shownHaven });
      }
    }
  }
  return out;
}

// A colour part way (t, 0..1) from one to another.
function mixHex(a, b, t) {
  const p = parseInt(a.slice(1), 16);
  const q = parseInt(b.slice(1), 16);
  const ch = (sh) => Math.round(((p >> sh) & 255) * (1 - t) + ((q >> sh) & 255) * t);
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')}`;
}


// ---------------------------------------------------------------- text / signs
export class TextWindow extends Window {
  constructor(ui, title, lines, book = false) {
    const wrapped = [];
    for (const l of lines) {
      if (!l) wrapped.push('');
      else wrapped.push(...wrap(l, 50));
    }
    super(ui, 56, Math.min(ROWS - 2, wrapped.length + 5), { kind: 'text' });
    this.title = title;
    this.lines = wrapped;
    this.book = book;
    this.closeOnOutside = true;
  }
  draw(g) {
    g.box(0, 0, this.w, this.h, { bg: this.book ? 'rgba(40,30,20,0.96)' : C.bg, double: true, title: this.title });
    this.lines.forEach((l, i) => g.center(2 + i, l, i === 0 && !this.book ? C.hi : this.book ? '#f0e0c0' : C.fg));
  }
  onKey(k) {
    if (k.code === 'Enter' || k.code === 'Space' || k.code === 'KeyE') {
      this.close();
      return true;
    }
    return false;
  }
}

// ---------------------------------------------------------------- banner
export class BannerWindow extends Window {
  constructor(ui, s) {
    // Only one banner at a time.
    ui.windows = ui.windows.filter((w) => w.kind !== 'banner');
    const sub = `${s.empire && s.condition !== 'abandoned' && !s.deserted ? 'Imperial capital' : cap(s.condition === 'abandoned' ? 'abandoned ' + s.type : s.deserted ? 'deserted ' + s.type : s.type)}${s.civ ? ' · ' + s.civ.name : ''}`;
    // (Round 130) A pirates' haven: whose it is.
    const hsub = s.haven && (!ui.game || knowsHaven(ui.game, s) !== 'cover') ? (s.haven.razed ? 'A pirates\' haven, burned out' : `Pirates' haven · ${cap(GUILD_NAMES[s.haven.guild] || 'the brethren')}`) : null;
    const w = Math.max(s.name.length + 8, (hsub || sub).length + 4);
    super(ui, w, 4, { kind: 'banner', modal: false, y: 5 });
    this.s = s;
    this.sub = hsub || sub;
    this.t = 3.2;
  }
  draw(g) {
    g.fill(0, 0, this.w, this.h, ' ', C.fg, 'rgba(10,8,16,0.7)');
    g.center(1, `~ ${this.s.name.toUpperCase()} ~`, C.hi);
    g.center(2, this.sub, this.s.haven ? '#e07060' : this.s.civ ? this.s.civ.color.hex : C.dim);
  }
  update(dt) {
    this.t -= dt;
    if (this.t <= 0) this.close();
  }
  contains() {
    return false;
  }
}

// ---------------------------------------------------------------- a story's card
// (Round 68) Words across the screen, from a mod's story: a chapter's
// title, a place reached, a vow. Faded in and out, over everything else.
export class CardWindow extends Window {
  constructor(ui, title, sub = '', secs = 4, color = '#f0d890') {
    ui.windows = ui.windows.filter((w) => w.kind !== 'card');
    const t = String(title || '').slice(0, 60);
    const u = String(sub || '').slice(0, 80);
    const w = Math.max(t.length + 12, u.length + 8, 24);
    super(ui, w, u ? 7 : 5, { kind: 'card', modal: false });
    this.title = t;
    this.sub = u;
    this.life = Math.max(1, secs);
    this.t = 0;
    this.color = color;
  }
  draw(g) {
    const a = Math.min(1, this.t / 0.6, (this.life - this.t) / 0.8);
    const k = Math.max(0, a);
    g.fill(0, 0, this.w, this.h, ' ', C.fg, `rgba(8,6,12,${(0.78 * k).toFixed(3)})`);
    const line = '─'.repeat(Math.max(0, Math.floor((this.w - this.title.length) / 2) - 3));
    const fade = (hex) => {
      const s = String(hex || '#f0d890').replace('#', '');
      const r = parseInt(s.slice(0, 2), 16) || 0;
      const gg = parseInt(s.slice(2, 4), 16) || 0;
      const b = parseInt(s.slice(4, 6), 16) || 0;
      return `rgba(${r},${gg},${b},${k.toFixed(3)})`;
    };
    g.center(1, `${line} ◆ ${line}`, fade('#8a7a5a'));
    g.center(2, this.title.toUpperCase(), fade(this.color));
    if (this.sub) g.center(4, this.sub, fade('#c8c0b0'));
    g.center(this.h - 2, `${line} ◆ ${line}`, fade('#8a7a5a'));
  }
  update(dt) {
    this.t += dt;
    if (this.t >= this.life) this.close();
  }
  contains() {
    return false;
  }
}

// ---------------------------------------------------------------- help
export class HelpWindow extends Window {
  constructor(ui) {
    super(ui, 66, 34, { kind: 'help' });
    this.closeOnOutside = true;
    this.open = new Set(['Controls']);
    this.top = 0;
  }
  // (Round 77) Each part folds open or shut; the whole scrolls.
  lines() {
    const k = actionKeyName;
    const out = [];
    for (const sec of HELP_SECTIONS) {
      out.push({ head: sec.title });
      if (!this.open.has(sec.title)) continue;
      if (sec.title === 'Controls') {
        const rows = [
          ['Move', `${k('up')} ${k('left')} ${k('down')} ${k('right')} (or arrows) · hold ${k('sprint')} to sprint`],
          ['Roll', k('roll')],
          ['Turn the view', `${k('turnL')} / ${k('turnR')}`],
          ['Belt', `${k('belt1')}-${k('belt9')} or the mouse wheel`],
          ['Mine', 'hold the left button on a block'],
          ['Place', 'pick a block on the belt, click where it goes'],
          ['Attack', 'click a creature (hold for your weapon\'s special)'],
          ['Block / parry', 'hold the right button in a fight'],
          ['Use / talk', `right-click, or ${k('use')}`],
          ['Rotate a block', k('rotate')],
          ['Build layer', `${k('layerDown')} / ${k('layerUp')} · ${k('layerAuto')} for auto`],
          ['Throw an item', k('toss')],
          ['Wait (sitting)', k('wait')],
          ['Bag · craft · map', `${k('bag')} · ${k('craft')} · ${k('map')}`],
          ['Journal · quests', `${k('journal')} · ${k('quests')}`],
          ['Achievements', k('feats')],
          ['Menu', 'Esc'],
        ];
        for (const [a, b] of rows) out.push({ key: a, text: b });
        out.push({ text: 'Every key can be changed in Settings, under Controls.', dim: true });
      } else for (const l of wrap(sec.text, this.w - 8)) out.push({ text: l });
      out.push({ gap: true });
    }
    return out;
  }
  draw(g) {
    g.fill(0, 0, this.w, this.h, ' ', C.fg, C.bg);
    g.box(0, 0, this.w, this.h, { bg: C.bg, double: true, title: 'HOW TO PLAY' });
    const ls = this.lines();
    const rows = this.h - 4;
    this.maxTop = Math.max(0, ls.length - rows);
    this.top = Math.max(0, Math.min(this.top, this.maxTop));
    for (let i = 0; i < rows; i++) {
      const l = ls[this.top + i];
      if (!l) break;
      const y = 2 + i;
      if (l.head) {
        const on = this.open.has(l.head);
        const hov = this.hovering(2, y, this.w - 4, 1);
        g.fill(2, y, this.w - 5, 1, ' ', C.fg, hov ? C.bgHi : '#1c1626');
        g.text(3, y, `${on ? '▼' : '►'} ${l.head}`, on ? C.hi : hov ? C.white : C.fg);
        this.hit(2, y, this.w - 5, 1, () => {
          if (on) this.open.delete(l.head);
          else this.open.add(l.head);
          this.ui.audio?.play('select');
        });
      } else if (l.key) {
        g.text(5, y, l.key, C.cyan);
        g.text(24, y, l.text, C.fg, undefined, this.w - 27);
      } else if (l.text) g.text(5, y, l.text, l.dim ? C.faint : C.fg);
    }
    if (this.maxTop > 0) {
      const bar = Math.max(1, Math.round((rows * rows) / (rows + this.maxTop)));
      const at = Math.round((this.top / this.maxTop) * (rows - bar));
      for (let i = 0; i < rows; i++) g.put(this.w - 2, 2 + i, i >= at && i < at + bar ? '█' : '│', C.faint);
    }
  }
  onWheel(d) {
    this.top = Math.max(0, Math.min(this.maxTop || 0, this.top + Math.sign(d) * 3));
  }
  onKey(k) {
    if (k.code === 'ArrowDown') this.onWheel(1);
    else if (k.code === 'ArrowUp') this.onWheel(-1);
    else return false;
    return true;
  }
}

// (Round 77) What How to Play tells of, part by part.
const HELP_SECTIONS = [
  { title: 'Controls' },
  { title: 'Mining', text: 'Hold the left button on a block to mine it; a pickaxe is quicker on stone and ore, an axe on wood, a shovel on earth and sand, and an empty hand does for soft things. Next to you, the block over the one you mine comes away too, so you can walk into the gap. To cut a step up out of a hole, hold Sprint and mine the block beside your feet: it stays as the step. What you mine drops; walk over it to pick it up. Ore needs a furnace to smelt.' },
  { title: 'Crafting', text: 'Open crafting to make things from what you carry: simple things by hand, more at a workbench, metal at a furnace and an anvil, and finer work at the trades\' own benches (a loom, a jeweller\'s bench, a still...). Stand by a bench and click it to use it. Recipes you can make are shown first; hover one to see what it needs. Cooking is done at a fire, an oven or a furnace, and recipes can be written onto scrolls.' },
  { title: 'Combat', text: 'Click a creature or person to strike; hold the click to wind up your weapon\'s special (each kind of weapon has its own: a lunge, a whirlwind, a leap and a cleave...), shown on the ground before it comes, and let go once it\'s ready. Hold the right button to raise your shield or weapon, and raise it just as a blow lands to parry. Roll to get out of the way. Bows, crossbows and slings shoot at range; javelins are thrown. Fighting costs stamina; eat to heal. Gear has stars and modifiers, gems can be set in it, and two-handed weapons hit harder. Masters below ground fight in phases: watch for what they do before they do it.' },
  { title: 'Overview of Towns', text: 'Towns live on without you. Everyone has a home, a family, a job and a day: farmers, smiths, cooks, guards, merchants and more, trading with one another and with other towns. Mayors set taxes and laws; the notice board on the square has work and news. People remember how you treat them: gifts, kind words and fair trade win them over, while theft and violence don\'t, and crimes count if someone sees them. Guards arrest you and a hearing decides the fine or jail.' },
  { title: 'Becoming a citizen', text: 'Ask the mayor in the town hall to become a citizen. A family takes you in while the town\'s builders put up a cottage for you; you can sleep in their beds and use their chests till then. Citizens pay a little tax each day and get better prices and warmer greetings. Ask the mayor or a builder to enlarge your house later.' },
  { title: 'Jobs', text: 'The mayor licenses professions: join the town watch (paid for walking your beat, a bounty for beasts killed near town), or work as a trapper, fisher or farmer with starter tools and buyers for your goods. Shopkeepers may take you on for shifts: chores and customers, paid at closing. Researchers study at an academy or library. The journal shows your job and your chores.' },
  { title: 'Dungeon Delving', text: 'Old places lie about the land: barrows, mines, crypts, holdouts, and stranger things on the far islands and continents. Folk tell of them, and they appear on your map once you know of them. Each has floors going down, with traps, locked doors, puzzles and sealed rooms, and a master at the bottom. Bring light, food and a way back up; the map shows the floors you\'ve seen. Chests deeper down hold better gear.' },
];

// ---------------------------------------------------------------- pause
export class PauseWindow extends Window {
  constructor(ui) {
    super(ui, 34, 17, { kind: 'pause' });
    this.items = [
      ['ESC', 'Resume', (g) => this.close()],
      ['S', 'Save game', (g) => this.ui.hooks.save && this.ui.hooks.save()],
      ['L', 'Load game', (g) => this.ui.hooks.load && this.ui.hooks.load()],
      ['H', 'How to play', (g) => {
        this.close();
        this.ui.open(new HelpWindow(this.ui));
      }],
      ['O', 'Settings', () => this.ui.hooks.settings && this.ui.hooks.settings()],
      // (Round 67) The world's mods: what's in it, and changes to them.
      ['M', 'Mods', () => this.ui.hooks.worldMods && this.ui.hooks.worldMods()],
      ['N', 'New world', () => this.ui.hooks.newWorld && this.ui.hooks.newWorld()],
      ['T', 'Title screen', () => this.ui.hooks.title && this.ui.hooks.title()],
    ];
    // Hosting a world for others (see multiplayer.js): who's here, and no
    // other world loaded over theirs.
    if (ui.game && ui.game.net && ui.hooks.party) {
      this.items = this.items.filter(([k]) => k !== 'L' && k !== 'N');
      this.items.splice(2, 0, ['P', 'Multiplayer', () => this.ui.hooks.party()]);
      this.items[this.items.length - 1] = ['T', 'Close the world', () => this.ui.hooks.title && this.ui.hooks.title()];
    }
    // (Round 62) Trying out a mod: back to the Workshop (the test world
    // isn't kept).
    if (ui.game && ui.game.playtest) {
      this.items = this.items.filter(([k]) => k !== 'S' && k !== 'L' && k !== 'N' && k !== 'M');
      this.items.splice(1, 0, ['W', 'Back to the Workshop', () => this.ui.hooks.workshop && this.ui.hooks.workshop({ back: true })]);
    }
  }
  draw(g, game) {
    g.box(0, 0, this.w, this.h, { bg: C.bg, double: true, title: 'PAUSED' });
    this.items.forEach(([k, label, fn], i) => {
      const y = 2 + i;
      const hov = this.hovering(2, y, this.w - 4, 1);
      g.fill(2, y, this.w - 4, 1, ' ', C.fg, hov ? C.bgHi : undefined);
      g.text(4, y, label, hov ? C.white : C.fg);
      this.hit(2, y, this.w - 4, 1, (ck, gm) => fn(gm));
    });
    if (game) g.text(3, this.h - 3, `Seed ${game.seed}`, C.faint);
    g.text(3, this.h - 2, `Day ${game ? game.day : 1}`, C.faint);
  }
  onKey(k, game) {
    const it = this.items.find(([key]) => `Key${key}` === k.code);
    if (it) {
      it[2](game);
      return true;
    }
    return false;
  }
}

// ---------------------------------------------------------------- saves
// Save or load: the autosave and as many slots of your own as you like
// (Round 82: scrolled through, the wheel or the arrows, when they don't
// all fit). Click a slot (or press its number) to save there or load it;
// X deletes the one you're on.
const SLOT_ROWS = 6;
export class SaveSlotsWindow extends Window {
  // (`then`: what to do once it's saved, as when saving before you go.)
  constructor(ui, mode, store, then = null) {
    super(ui, 60, 23, { kind: 'saves' });
    this.mode = mode;
    this.store = store;
    this.then = then;
    this.sel = mode === 'load' ? Math.max(0, store.list().findIndex((q) => q.meta && q.id === store.latest()?.id)) : 1;
    this.confirm = null;
    this.top = Math.max(0, this.sel - SLOT_ROWS + 1);
  }
  // (The one picked kept in view.)
  keepInView(n) {
    if (this.sel < this.top) this.top = this.sel;
    if (this.sel >= this.top + SLOT_ROWS) this.top = this.sel - SLOT_ROWS + 1;
    this.top = Math.max(0, Math.min(this.top, Math.max(0, n - SLOT_ROWS)));
  }
  draw(g, game) {
    const load = this.mode === 'load';
    g.fill(0, 0, this.w, this.h, ' ', C.fg, '#100c18');
    g.box(0, 0, this.w, this.h, { bg: '#100c18', double: true, title: load ? 'LOAD GAME' : 'SAVE GAME' });
    const list = this.store.list();
    this.top = Math.max(0, Math.min(this.top, Math.max(0, list.length - SLOT_ROWS)));
    list.slice(this.top, this.top + SLOT_ROWS).forEach((q, k) => {
      const i = this.top + k;
      const y = 2 + k * 3;
      const auto = q.id === 'auto';
      const usable = load ? !!q.meta : !auto;
      const hov = this.hovering(2, y, this.w - 5, 2);
      const sel = this.sel === i;
      g.fill(2, y, this.w - 5, 2, ' ', C.fg, sel ? C.bgHi : hov ? '#3a3250' : '#1a1622');
      const key = auto ? 'A' : q.id;
      g.text(3, y, `[${key}]`, usable ? C.hi : C.faint);
      const x0 = Math.max(8, 6 + key.length);
      if (q.meta) {
        const m = q.meta;
        g.text(x0, y, `${auto ? 'Autosave: ' : ''}${m.name || 'Wanderer'}`.slice(0, 30), usable ? C.white : C.dim);
        g.text(this.w - 5 - 14, y, agoText(m.savedAt).padStart(14), C.faint);
        // (And the version it was made in: another one's marked. Updating
        // an older one is done from its details: pick it.)
        const ver = versionText(m.gv);
        const same = sameVersion(m.gv);
        g.text(x0, y + 1, `Day ${m.day}, ${timeText(m.minute)} · ${cap(String(m.place || '?'))} · seed ${m.seed}`.slice(0, this.w - 7 - x0 - ver.length), C.dim);
        g.text(this.w - 5 - ver.length, y + 1, ver, same ? C.faint : C.orange);
      } else g.text(x0, y, auto ? 'Autosave (empty: written every morning at 7:00)' : '- empty -', C.faint);
      this.hit(2, y, this.w - 5, 2, () => {
        this.sel = i;
        this.pick(game);
      });
    });
    // The bar down the side: where in the list you are.
    const rows = SLOT_ROWS * 3 - 1;
    if (list.length > SLOT_ROWS) {
      const len = Math.max(2, Math.round((rows * SLOT_ROWS) / list.length));
      const at = Math.round(((rows - len) * this.top) / Math.max(1, list.length - SLOT_ROWS));
      for (let r = 0; r < rows; r++) g.text(this.w - 2, 2 + r, r >= at && r < at + len ? '█' : '│', r >= at && r < at + len ? C.dim : C.faint);
      const up = this.hovering(this.w - 2, 1, 1, 1);
      const dn = this.hovering(this.w - 2, 2 + rows, 1, 1);
      g.text(this.w - 2, 1, '▲', this.top > 0 ? (up ? C.white : C.hi) : C.faint);
      g.text(this.w - 2, 2 + rows, '▼', this.top < list.length - SLOT_ROWS ? (dn ? C.white : C.hi) : C.faint);
      this.hit(this.w - 2, 1, 1, 1, () => this.onWheel(-1));
      this.hit(this.w - 2, 2 + rows, 1, 1, () => this.onWheel(1));
    }
    const y = this.h - 3;
    if (this.confirm) g.center(y, this.confirm.text, C.orange);
    else g.center(y, load ? 'Click a save to see it, and load it.' : 'Click a slot to save there.', C.dim);
    if (list.length > SLOT_ROWS) g.center(y + 1, `${list.length - 1} slots · scroll for more`, C.faint);
  }
  onWheel(d) {
    const n = this.store.list().length;
    this.top = Math.max(0, Math.min(Math.max(0, n - SLOT_ROWS), this.top + Math.sign(d)));
  }
  pick(game) {
    const q = this.store.list()[this.sel];
    if (!q) return;
    const h = this.ui.hooks;
    if (this.mode === 'load') {
      if (!q.meta) return;
      // (What's in it, and what can be done with it: see SaveDetailsWindow.)
      const store = this.store;
      this.ui.open(new SaveDetailsWindow(this.ui, {
        id: q.id,
        title: q.id === 'auto' ? 'AUTOSAVE' : `SLOT ${q.id}`,
        meta: () => store.list().find((r) => r.id === q.id)?.meta || null,
        load: () => h.loadSlot && h.loadSlot(q.id),
        remove: () => store.remove(q.id),
        update: () => {
          const meta = store.list().find((r) => r.id === q.id)?.meta;
          h.upgradeSlot?.(q.id, meta);
        },
      }));
      return;
    }
    if (q.id === 'auto' || !game) return;
    // Saving over another game asks first.
    if (q.meta && (q.meta.seed !== game.seed || q.meta.name !== game.playerName) && !(this.confirm && this.confirm.id === q.id && this.confirm.kind === 'save')) {
      this.confirm = { id: q.id, kind: 'save', text: `Slot ${q.id} holds ${q.meta.name}'s game. Choose it again to overwrite.` };
      return;
    }
    this.confirm = null;
    if (h.saveSlot && h.saveSlot(q.id, this.then)) this.close();
  }
  remove() {
    const q = this.store.list()[this.sel];
    if (!q || !q.meta) return;
    if (!(this.confirm && this.confirm.id === q.id && this.confirm.kind === 'delete')) {
      this.confirm = { id: q.id, kind: 'delete', text: `Delete ${q.id === 'auto' ? 'the autosave' : `slot ${q.id}`}? Press X again.` };
      return;
    }
    this.store.remove(q.id);
    this.confirm = null;
    this.ui.audio?.play('break');
  }
  onKey(k, game) {
    const list = this.store.list();
    const n = list.length;
    if (k.code === 'Escape') {
      this.close();
      return true;
    }
    if (k.code === 'ArrowUp' || k.code === 'KeyW') this.sel = (this.sel + n - 1) % n;
    else if (k.code === 'ArrowDown' || k.code === 'KeyS') this.sel = (this.sel + 1) % n;
    else if (k.code === 'PageUp') this.sel = Math.max(0, this.sel - SLOT_ROWS);
    else if (k.code === 'PageDown') this.sel = Math.min(n - 1, this.sel + SLOT_ROWS);
    else if (k.code === 'Enter' || k.code === 'Space') this.pick(game);
    else if ((k.code === 'KeyX' || k.code === 'Delete') && this.mode !== 'load') this.remove();
    else if (k.code === 'KeyA') {
      this.sel = 0;
      this.pick(game);
    } else {
      const d = /^Digit([1-9])$/.exec(k.code);
      const i = d ? list.findIndex((q) => q.id === d[1]) : -1;
      if (i < 0) return true;
      this.sel = i;
      this.pick(game);
    }
    this.keepInView(n);
    if (!['Enter', 'Space', 'KeyX', 'Delete'].includes(k.code)) this.confirm = this.confirm && this.confirm.id === this.store.list()[this.sel]?.id ? this.confirm : null;
    return true;
  }
}

// ---------------------------------------------------------------- one save
// A saved world picked from a list (round 50): what's known of it, and
// what can be done with it: load it (or carry on hosting it), update it to
// this version of the game (only from an older one), or delete it (asked
// twice). `o`: { id, title, meta() (as it is now), mp, load(), remove(),
// update() }.
export class SaveDetailsWindow extends Window {
  constructor(ui, o) {
    super(ui, 52, 21, { kind: 'savedetails' });
    this.o = o;
    this.sure = false;
  }
  draw(g) {
    const m = this.o.meta();
    g.fill(0, 0, this.w, this.h, ' ', C.fg, '#100c18');
    g.box(0, 0, this.w, this.h, { bg: '#100c18', double: true, title: this.o.title });
    if (!m) {
      g.center(4, 'Nothing is saved here now.', C.dim);
      this.buttons(g, null);
      return;
    }
    let y = 2;
    const row = (label, text, col = C.fg) => {
      g.text(3, y, label, C.faint);
      g.text(15, y, String(text).slice(0, this.w - 18), col);
      y++;
    };
    if (m.world) row('World', m.world, C.hi);
    row(m.world ? 'Your hero' : 'Hero', m.name || 'Wanderer', C.white);
    if (m.origin) row('From', { native: 'born on the islands', crash: 'shipwrecked', star: 'fallen from the sky', leader: 'born to lead', brigand: 'a brigand of the Black Gulls', outworlder: 'from another world' }[m.origin] || m.origin);
    row('When', `Day ${m.day}, ${timeText(m.minute)}`);
    row('Where', cap(String(m.place || '?')));
    if (m.world) row('Players', `${m.players || 1} have played here`);
    row('Seed', m.seed);
    row('Saved', agoText(m.savedAt));
    y++;
    const same = sameVersion(m.gv);
    const up = canUpgrade(m.gv);
    row('Version', `${versionText(m.gv)}${same ? ' (this version)' : ''}`, same ? C.fg : C.orange);
    if (up) {
      g.text(3, y++, 'Made in an older version. [U]pdate brings it up to', C.dim);
      g.text(3, y++, `${versionText(GAME_VERSION)}, converting what's in it as it goes.`, C.dim);
    } else if (!same) g.text(3, y++, 'Made in a newer version: it can\'t be taken back.', C.dim);
    this.buttons(g, m);
  }
  buttons(g, m) {
    const y = this.h - 4;
    const btn = (x, w, label, fn, col, off = false) => {
      const hov = !off && this.hovering(x, y, w, 1);
      g.fill(x, y, w, 1, ' ', C.fg, hov ? C.bgHi : '#1a1622');
      g.text(x + 1, y, label, off ? C.faint : hov ? C.white : col);
      if (!off) this.hit(x, y, w, 1, fn);
    };
    btn(2, 14, this.o.mp ? 'Host' : 'Load', () => this.load(), C.hi, !m);
    btn(17, 12, 'Update', () => this.upgrade(), C.hi, !m || !canUpgrade(m.gv));
    btn(30, 12, this.sure ? 'Sure?' : 'Delete', () => this.remove(), this.sure ? C.red : C.dim, !m);
    btn(43, 7, 'Close', () => this.close(), C.fg);
    if (this.sure) g.center(this.h - 2, 'Press X again to delete it for good.', C.orange);
  }
  load() {
    if (!this.o.meta()) return;
    this.close();
    this.o.load();
  }
  // (Not `update`: that's every window's own, run every frame: see
  // UI.update. Named so, it asked to update an older world every frame.)
  upgrade() {
    const m = this.o.meta();
    if (m && canUpgrade(m.gv)) this.o.update();
  }
  remove() {
    if (!this.o.meta()) return;
    if (!this.sure) {
      this.sure = true;
      return;
    }
    this.sure = false;
    this.o.remove();
    this.ui.audio?.play('break');
    this.close();
  }
  onKey(k) {
    if (k.code === 'Escape') this.close();
    else if (k.code === 'Enter' || k.code === 'Space') this.load();
    else if (k.code === 'KeyU') this.upgrade();
    else if (k.code === 'KeyX' || k.code === 'Delete') this.remove();
    if (k.code !== 'KeyX' && k.code !== 'Delete') this.sure = false;
    return true;
  }
}

// ---------------------------------------------------------------- yes or no
// A question to answer before going on (a world from another version of
// the game, say): [Y] goes ahead, [N] or Esc doesn't.
export class ConfirmWindow extends Window {
  // (`only`: just the one button, to say it's been read.)
  // (`cancel`: a third way, just back out of it: ESC.)
  constructor(ui, title, text, onYes, { yes = 'Yes', no = 'No', onNo = null, only = false, cancel = null } = {}) {
    const lines = wrap(text, 52);
    super(ui, 58, lines.length + 7, { kind: 'confirm' });
    this.title = title;
    this.lines = lines;
    this.onYes = onYes;
    this.onNo = onNo;
    this.yes = yes;
    this.no = no;
    this.only = only;
    this.cancel = cancel;
  }
  draw(g) {
    g.fill(0, 0, this.w, this.h, ' ', C.fg, '#100c18');
    g.box(0, 0, this.w, this.h, { bg: '#100c18', double: true, title: this.title });
    this.lines.forEach((l, i) => g.text(3, 2 + i, l, C.fg));
    const y = this.h - 3;
    const btn = (x, label, fn, col) => {
      const w = label.length + 2;
      const hov = this.hovering(x, y, w, 1);
      g.fill(x, y, w, 1, ' ', C.fg, hov ? C.bgHi : '#1a1622');
      g.text(x + 1, y, label, hov ? C.white : col);
      this.hit(x, y, w, 1, fn);
    };
    if (this.only) {
      btn(3, this.yes, () => this.answer(true), C.hi);
      return;
    }
    btn(3, `${this.yes}`, () => this.answer(true), C.hi);
    if (this.cancel) {
      btn(Math.floor((this.w - this.no.length - 6) / 2), `${this.no}`, () => this.answer(false), C.fg);
      btn(this.w - this.cancel.length - 11, this.cancel, () => this.close(), C.dim);
      return;
    }
    btn(this.w - this.no.length - 9, `${this.no}`, () => this.answer(false), C.fg);
  }
  answer(yes) {
    this.close();
    if (yes) this.onYes && this.onYes();
    else this.onNo && this.onNo();
  }
  onKey(k) {
    if (this.only) {
      if (['Enter', 'Escape', 'Space', 'KeyY'].includes(k.code)) this.answer(true);
    } else if (k.code === 'KeyY' || k.code === 'Enter') this.answer(true);
    else if (k.code === 'Escape' && this.cancel) this.close();
    else if (k.code === 'KeyN' || k.code === 'Escape') this.answer(false);
    return true;
  }
}

// ---------------------------------------------------------------- a seed
// (Round 81) A world's seed, typed in: a number, or any words (the same
// seed is the same world every time). (In place of the browser's own
// little box, which the desktop app hasn't got.) `onDone(text)`.
export class SeedWindow extends Window {
  constructor(ui, onDone, title = 'NEW WORLD FROM A SEED') {
    super(ui, 52, 12, { kind: 'seed' });
    this.text = '';
    this.onDone = onDone;
    this.title = title;
  }
  draw(g) {
    g.fill(0, 0, this.w, this.h, ' ', C.fg, '#100c18');
    g.box(0, 0, this.w, this.h, { bg: '#100c18', double: true, title: this.title });
    g.text(3, 2, 'A number, or any words you like:', C.fg);
    g.text(3, 3, 'the same seed makes the same world every time.', C.dim);
    g.fill(3, 5, this.w - 6, 1, ' ', C.fg, '#2a2238');
    const shown = this.text.length > this.w - 9 ? this.text.slice(-(this.w - 9)) : this.text;
    g.text(4, 5, shown + (Math.floor((this.ui.time || 0) * 2) % 2 ? '_' : ' '), C.white);
    const y = this.h - 3;
    const ok = this.text.trim().length > 0;
    const btn = (x, label, fn, col) => {
      const w = label.length + 2;
      const hov = this.hovering(x, y, w, 1);
      g.fill(x, y, w, 1, ' ', C.fg, hov ? C.bgHi : '#1a1622');
      g.text(x + 1, y, label, hov ? C.white : col);
      this.hit(x, y, w, 1, fn);
    };
    btn(3, 'Make the world', () => this.done(), ok ? C.hi : C.faint);
    btn(this.w - 9, 'Back', () => this.close(), C.dim);
  }
  done() {
    const t = this.text.trim();
    if (!t) return;
    this.close();
    this.onDone(t);
  }
  onKey(k) {
    if (k.code === 'Escape') this.close();
    else if (k.code === 'Enter' || k.code === 'NumpadEnter') this.done();
    else if (k.code === 'Backspace') this.text = this.text.slice(0, -1);
    else if (k.key && k.key.length === 1 && this.text.length < 40 && !k.ctrl && !k.meta) this.text += k.key;
    return true;
  }
}

// ---------------------------------------------------------------- waiting
export class WaitWindow extends Window {
  // (Round 79) `opts.ride`: on the coach or ferry, the minutes yet till
  // it's in (a "till we're there" choice beside the hours).
  constructor(ui, game, opts = {}) {
    super(ui, 34, opts.ride ? 11 : 9, { kind: 'wait' });
    this.game = game;
    this.ride = opts.ride || 0;
    this.rideKind = opts.kind || 'coach';
    this.hours = 1;
  }
  draw(g, game) {
    g.fill(0, 0, this.w, this.h, ' ', C.fg, '#100c18');
    g.box(0, 0, this.w, this.h, { bg: '#100c18', double: true, title: 'WAIT' });
    const m = Math.floor((game.minute + this.hours * 60) % 1440);
    g.center(2, 'Wait for how long?', C.fg);
    // (Round 82) A slider, an hour a notch: click along it, or drag it.
    const tx = 5;
    const tw = 24;
    const mc = this.ui.mouseCell;
    if (this.dragging && this.ui.mouse && this.ui.mouse.down && mc) this.setHours(mc.x - this.x - tx + 1);
    else this.dragging = false;
    const hovT = this.hovering(tx, 4, tw, 1);
    g.text(tx - 2, 4, '1', C.faint);
    g.text(tx + tw + 1, 4, '24', C.faint);
    for (let i = 0; i < tw; i++) {
      const on = i < this.hours;
      const knob = i === this.hours - 1;
      // (Round 87: filled with whole blocks; '▬' isn't in the font.)
      g.text(tx + i, 4, on ? '█' : '─', knob ? C.white : on ? C.hi : hovT ? C.dim : C.faint);
    }
    this.hit(tx, 4, tw, 1, (ck, gm, cx) => {
      this.dragging = true;
      this.setHours(cx - tx + 1);
    });
    g.center(5, `${this.hours} hour${this.hours > 1 ? 's' : ''} (until ${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')})`, C.white);
    const hov = this.hovering(9, 7, 16, 1);
    g.fill(9, 7, 16, 1, ' ', C.fg, hov ? C.bgHi : '#1a1622');
    g.center(7, 'Wait', hov ? C.white : C.hi);
    this.hit(9, 7, 16, 1, () => this.go());
    if (this.ride) {
      const h2 = this.hovering(5, 9, 24, 1);
      const left = this.ride >= 60 ? `${Math.floor(this.ride / 60)}h ${this.ride % 60}m` : `${this.ride}m`;
      g.fill(5, 9, 24, 1, ' ', C.fg, h2 ? C.bgHi : '#1a1622');
      g.center(9, `Till we're in (${left})`, h2 ? C.white : C.hi);
      this.hit(5, 9, 24, 1, () => this.go(this.ride / 60 + 0.1));
    }
  }
  change(d) {
    this.setHours(this.hours + d);
  }
  setHours(h) {
    const v = Math.max(1, Math.min(24, Math.round(h)));
    if (v !== this.hours) this.ui.audio?.play('select');
    this.hours = v;
  }
  go(hours = this.hours) {
    this.close();
    if (this.ride) {
      if (this.game.startWait(hours, 'ride')) this.ui.msg(this.rideKind === 'ferry' ? 'You settle down on the deck and let the hours slip by on the swell. (Any key to stop.)' : 'You settle back and let the hours roll by with the wheels. (Any key to stop.)', '#c8d8ff', true);
      return;
    }
    this.game.startWait(hours);
  }
  onKey(k) {
    if (k.code === 'Escape') this.close();
    else if (k.code === 'ArrowLeft' || k.code === 'KeyA') this.change(-1);
    else if (k.code === 'ArrowRight' || k.code === 'KeyD') this.change(1);
    else if (k.code === 'Enter' || k.code === 'Space') this.go();
    else if (k.code === 'KeyT' && this.ride) this.go(this.ride / 60 + 0.1);
    else {
      const d = /^Digit([1-9])$/.exec(k.code);
      if (d) this.setHours(Number(d[1]));
    }
    return true;
  }
}

// ---------------------------------------------------------------- settings
// (Round 57: one to a line, in two parts: how it sounds and looks, and
// what to turn down if it lags.)
export class SettingsWindow extends Window {
  constructor(ui, settings) {
    super(ui, 60, 32, { kind: 'settings' });
    this.s = settings;
    // (Round 77) In tabs, each scrolling; Controls rebinds the keys.
    this.tab = 'General';
    this.top = 0;
    this.capture = null;
  }
  lines() {
    if (this.tab !== 'Controls') {
      const out = SETTING_ROWS.filter((r) => r.tab === this.tab).map((r) => ({ row: r }));
      // (Round 81) And what can be done from here, in the app or a browser.
      const app = !!(this.ui.hooks && this.ui.hooks.desktop);
      const acts = SETTING_ACTIONS.filter((a) => a.tab === this.tab && (!a.only || (a.only === 'app') === app));
      if (acts.length && this.ui.hooks && this.ui.hooks.settingAction) out.push({ gap: true }, ...acts.map((a) => ({ act2: a })));
      return out;
    }
    const out = [];
    let group = null;
    for (const a of ACTIONS) {
      if (a.group !== group) {
        if (group) out.push({ gap: true });
        out.push({ head: (group = a.group) });
      }
      out.push({ act: a });
    }
    out.push({ gap: true }, { reset: true });
    return out;
  }
  draw(g) {
    g.fill(0, 0, this.w, this.h, ' ', C.fg, '#100c18');
    g.box(0, 0, this.w, this.h, { bg: '#100c18', double: true, title: 'SETTINGS' });
    let x = 2;
    for (const t of SETTING_TABS) {
      const w = t.length + 2;
      const on = t === this.tab;
      const hov = this.hovering(x, 2, w, 1);
      g.fill(x, 2, w, 1, ' ', C.fg, on ? C.bgHi : hov ? '#3a3250' : '#1c1626');
      g.text(x + 1, 2, t, on ? C.hi : hov ? C.white : C.fg);
      this.hit(x, 2, w, 1, () => this.setTab(t));
      x += w + 1;
    }
    const ls = this.lines();
    const rows = this.h - 6;
    this.maxTop = Math.max(0, ls.length - rows);
    this.top = Math.max(0, Math.min(this.top, this.maxTop));
    for (let i = 0; i < rows; i++) {
      const l = ls[this.top + i];
      if (!l) break;
      const y = 4 + i;
      if (l.row) this.drawRow(g, l.row, y);
      else if (l.head) g.text(3, y, l.head, C.hi);
      else if (l.act) this.drawBind(g, l.act, y);
      else if (l.act2) this.drawAction(g, l.act2, y);
      else if (l.reset) {
        const hov = this.hovering(3, y, 24, 1);
        g.text(3, y, ' Reset all to defaults ', hov ? C.white : C.fg, hov ? C.bgHi : '#2a2238');
        this.hit(3, y, 24, 1, () => {
          resetKeybinds();
          this.capture = null;
          this.ui.audio?.play('select');
        });
      }
    }
    if (this.maxTop > 0) {
      const bar = Math.max(1, Math.round((rows * rows) / (rows + this.maxTop)));
      const at = Math.round((this.top / this.maxTop) * (rows - bar));
      for (let i = 0; i < rows; i++) g.put(this.w - 2, 4 + i, i >= at && i < at + bar ? '█' : '│', C.faint);
    }
    if (this.capture) g.center(this.h - 2, 'Press the key to use (Esc to leave it as it is)', C.hi);
  }
  drawRow(g, r, y) {
    const hov = this.hovering(2, y, this.w - 5, 1);
    if (hov) g.fill(2, y, this.w - 5, 1, ' ', C.fg, '#2a2238');
    g.text(3, y, r.label, hov ? C.white : C.fg);
    const v = this.s[r.key];
    const vx = 32;
    g.text(vx - 2, y, '◄', C.hi);
    if (r.kind === 'bool') g.text(vx, y, v ? 'On' : 'Off', v ? C.green : C.faint);
    else if (r.kind === 'choice') g.text(vx, y, String(r.opts[v] || r.opts[0]).slice(0, this.w - vx - 6), v ? C.cyan : C.fg);
    else {
      // (Round 82) Each square its own: the one clicked is where it's set
      // (the first, clicked again when it's the only one lit, sets none).
      for (let i = 0; i < r.max; i++) {
        const hq = this.hovering(vx + i, y, 1, 1);
        g.text(vx + i, y, i < v ? '■' : '□', hq ? C.white : C.cyan);
      }
    }
    g.text(this.w - 5, y, '►', C.hi);
    this.hit(2, y, vx - 3, 1, () => this.change(r.key, 1));
    this.hit(vx - 3, y, 2, 1, () => this.change(r.key, -1));
    this.hit(vx, y, this.w - vx - 6, 1, () => this.change(r.key, 1));
    if (r.kind !== 'bool' && r.kind !== 'choice') for (let i = 0; i < r.max; i++) this.hit(vx + i, y, 1, 1, () => this.setTo(r.key, i === 0 && v === 1 ? 0 : i + 1));
    this.hit(this.w - 6, y, 3, 1, () => this.change(r.key, 1));
  }
  drawAction(g, a, y) {
    g.text(3, y, a.label, C.fg);
    const w = a.btn.length + 2;
    const hov = this.hovering(30, y, w, 1);
    g.text(30, y, ` ${a.btn} `, hov ? C.white : C.hi, hov ? C.bgHi : '#2a2238');
    this.hit(30, y, w, 1, () => {
      this.ui.audio?.play('select');
      this.ui.hooks.settingAction(a.act, this);
    });
  }
  drawBind(g, a, y) {
    const hov = this.hovering(2, y, this.w - 5, 1);
    const on = this.capture === a.id;
    if (hov || on) g.fill(2, y, this.w - 5, 1, ' ', C.fg, on ? C.bgHi : '#2a2238');
    g.text(5, y, a.label, hov || on ? C.white : C.fg);
    const name = on ? '...' : keyName(keyOf(a.id));
    const moved = keyOf(a.id) !== a.def;
    g.text(34, y, ` ${name} `, on ? C.hi : moved ? C.cyan : C.fg, '#2a2238');
    this.hit(2, y, this.w - 5, 1, () => {
      this.capture = on ? null : a.id;
      this.ui.audio?.play('select');
    });
  }
  setTab(t) {
    if (t === this.tab) return;
    this.tab = t;
    this.top = 0;
    this.capture = null;
    this.ui.audio?.play('select');
  }
  change(key, d) {
    changeSetting(this.s, key, d);
    this.ui.hooks.settingsChanged && this.ui.hooks.settingsChanged(this.s);
    this.ui.audio?.play('select');
  }
  setTo(key, v) {
    setSetting(this.s, key, v);
    this.ui.hooks.settingsChanged && this.ui.hooks.settingsChanged(this.s);
    this.ui.audio?.play('select');
  }
  onWheel(d) {
    this.top = Math.max(0, Math.min(this.maxTop || 0, this.top + Math.sign(d) * 3));
  }
  onKey(k) {
    const code = k.raw || k.code;
    if (this.capture) {
      if (code !== 'Escape') bind(this.capture, code);
      this.capture = null;
      this.ui.audio?.play('select');
      return true;
    }
    const i = SETTING_TABS.indexOf(this.tab);
    if (code === 'Escape') this.close();
    else if (code === 'ArrowDown') this.onWheel(1);
    else if (code === 'ArrowUp') this.onWheel(-1);
    else if (code === 'ArrowLeft') this.setTab(SETTING_TABS[(i + SETTING_TABS.length - 1) % SETTING_TABS.length]);
    else if (code === 'ArrowRight') this.setTab(SETTING_TABS[(i + 1) % SETTING_TABS.length]);
    return true;
  }
}

// ---------------------------------------------------------------- death
export class DeathWindow extends Window {
  constructor(ui, cause, below = null) {
    super(ui, 44, below === 'pack' ? 10 : 9, { kind: 'death' });
    this.cause = cause;
    this.below = below;
  }
  draw(g) {
    g.box(0, 0, this.w, this.h, { bg: 'rgba(40,6,8,0.95)', double: true, fg: C.red });
    g.center(2, 'YOU HAVE FALLEN', C.red);
    g.center(3, `Slain by ${this.cause}`, C.fg);
    if (this.below === 'pack') {
      // (See DungeonRun.spill.)
      g.center(5, 'What you found below, and half your coin,', C.dim);
      g.center(6, 'lie in your pack where you fell.', C.dim);
    } else g.center(5, this.below === 'none' ? 'You lost nothing down here.' : 'You dropped half your coins.', C.dim);
    if (this.below === 'pack') {
      const hv = this.hovering(12, 8, 20, 1);
      g.center(8, 'Rise again', hv ? C.hi : C.fg);
      this.hit(0, 8, this.w, 1, (ck, gm) => this.respawn(gm));
      return;
    }
    const hov = this.hovering(12, 7, 20, 1);
    g.center(7, 'Rise again', hov ? C.hi : C.fg);
    this.hit(0, 7, this.w, 1, (ck, gm) => this.respawn(gm));
  }
  respawn(game) {
    game.respawn();
    this.close();
  }
  onKey(k, game) {
    if (k.code === 'KeyR' || k.code === 'Enter' || k.code === 'Space') {
      this.respawn(game);
      return true;
    }
    return k.code === 'Escape';
  }
}

// ---------------------------------------------------------------- title
const LOGO = [
  '█████ █████ ▄████ ▄████ █████ ████▄ ▄███▄',
  '  █   █     █     █     █     █   █ █   █',
  '  █   ████  ▀███▄ ▀███▄ ████  ████▀ █████',
  '  █   █         █     █ █     █  ▀▄ █   █',
  '  █   █████ ████▀ ████▀ █████ █   █ █   █',
];

export class TitleWindow extends Window {
  constructor(ui, store) {
    super(ui, COLS, ROWS, { kind: 'title', x: 0, y: 0 });
    this.store = store;
    this.t = 0;
  }
  get hasSave() {
    return !!(this.store && this.store.any());
  }
  draw(g) {
    const t = this.t;
    g.fill(0, 0, this.w, this.h, ' ', C.fg, '#07060b');
    // Drifting ascii landscape.
    for (let y = 22; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const v = Math.sin((x + t * 4) * 0.13 + y * 0.9) + Math.sin((x - t * 2) * 0.07 - y * 0.4);
        const ch = v > 1.2 ? '▲' : v > 0.6 ? '♣' : v > 0 ? '"' : v > -0.8 ? '·' : '≈';
        const fg = v > 1.2 ? '#6a6a7a' : v > 0.6 ? '#2e6a32' : v > 0 ? '#3a5a2a' : v > -0.8 ? '#2a3020' : '#1e3a6a';
        g.put(x, y, ch, fg);
      }
    }
    for (let i = 0; i < 40; i++) {
      const x = (i * 37 + Math.floor(t * (i % 3 + 1))) % this.w;
      const y = (i * 13) % 20;
      g.put(x, y, i % 5 ? '·' : '*', i % 2 ? '#3a3a58' : '#6a6a8a');
    }
    const lx = Math.floor((this.w - LOGO[0].length) / 2);
    LOGO.forEach((row, i) => {
      for (let k = 0; k < row.length; k++) {
        if (row[k] === ' ') continue;
        const hue = (k + i * 3 + Math.floor(t * 12)) % 40 < 3 ? '#fff4c0' : i < 2 ? '#ffd060' : i < 4 ? '#f0a040' : '#c86a28';
        g.put(lx + k, 4 + i, row[k], hue);
      }
    });
    const last = this.hasSave ? this.store.latest() : null;
    const opts = [
      ...(last ? [['C', `Continue: ${last.meta.name}, day ${last.meta.day}`.slice(0, 34)]] : []),
      ['N', 'New game (random world)'],
      ['S', 'New game from seed...'],
      ...(this.hasSave ? [['L', 'Load game...']] : []),
      ['M', 'Multiplayer'],
      // (Round 62) Where mods are made.
      ['W', 'Workshop (make mods)'],
      ['A', 'Achievements'],
      ['O', 'Settings'],
      ['H', 'How to play'],
      // (Round 81) In the desktop app: back to the desktop.
      ...(this.ui.hooks.quitApp ? [['Q', 'Quit']] : []),
    ];
    opts.forEach(([k, label], i) => {
      const y = 13 + i * 2;
      const text = label;
      const x = Math.floor((this.w - 38) / 2);
      const hov = this.hovering(x - 1, y, 40, 1);
      g.fill(x - 1, y, 40, 1, ' ', C.fg, hov ? C.bgHi : 'rgba(20,16,28,0.9)');
      g.text(x, y, text, hov ? C.hi : C.fg);
      this.hit(x - 1, y, 40, 1, () => this.choose(k));
    });
    // The game's version, bottom right.
    const ver = versionText(GAME_VERSION);
    g.text(this.w - ver.length - 1, this.h - 1, ver, C.dim);
    const ctx = this.ui.audio && this.ui.audio.ctx;
    if (!ctx || ctx.state !== 'running') g.center(this.h - 4, '♪ click anywhere for music and sound', C.dim);
    else {
      // (What's playing: the title has a few songs, in turn.)
      const song = this.ui.music && this.ui.music.nowPlaying ? this.ui.music.nowPlaying() : null;
      if (song) {
        const note = '♪♫'[Math.floor(t * 1.5) % 2];
        g.fill(1, this.h - 2, song.length + 4, 1, ' ', C.fg, 'rgba(7,6,11,0.88)');
        g.text(2, this.h - 2, `${note} ${song}`, C.dim);
      }
    }
  }
  update(dt) {
    this.t += dt;
  }
  choose(k) {
    const h = this.ui.hooks;
    if (k === 'N') h.start && h.start(null);
    if (k === 'C' && this.hasSave) h.continue && h.continue();
    if (k === 'L' && this.hasSave) h.load && h.load();
    if (k === 'S' && h.askSeed) h.askSeed();
    if (k === 'H') this.ui.open(new HelpWindow(this.ui));
    if (k === 'O' && h.settings) h.settings();
    if (k === 'M' && h.multiplayer) h.multiplayer();
    if (k === 'A' && h.feats) h.feats();
    if (k === 'W' && h.workshop) h.workshop();
    if (k === 'Q' && h.quitApp) h.quitApp();
  }
  onKey(k) {
    const map = { KeyN: 'N', KeyC: 'C', KeyL: 'L', KeyS: 'S', KeyH: 'H', KeyO: 'O', KeyM: 'M', KeyA: 'A', KeyW: 'W', KeyQ: 'Q', Enter: this.hasSave ? 'C' : 'N', Space: this.hasSave ? 'C' : 'N' };
    if (['help', 'saves', 'create', 'settings', 'multiplayer', 'account', 'host', 'invite', 'feats', 'confirm', 'modpick', 'seed', 'carry'].some((k2) => this.ui.find(k2))) return false;
    if (map[k.code]) this.choose(map[k.code]);
    return true;
  }
}

export { slotTable };

// ---------------------------------------------------------------- the press
// At a scribe's desk: pick the stories for an edition, then print it.
export class PrintWindow extends Window {
  constructor(ui, game, L) {
    super(ui, 70, 24, { kind: 'print' });
    this.game = game;
    this.L = L;
    this.stories = game.sim.press.stories(L);
    this.picked = new Set(this.stories.slice(0, Math.min(3, this.stories.length)).map((_, i) => i));
    this.sel = 0;
    this.copies = 4;
  }
  draw(g, game) {
    const press = game.sim.press;
    g.fill(0, 0, this.w, this.h, ' ', C.fg, '#14100c');
    g.box(0, 0, this.w, this.h, { bg: '#14100c', double: true, title: 'PRINT A NEWSPAPER' });
    g.center(1, press.mastheadFor(this.L.settlement).toUpperCase(), '#f0e0c0');
    g.center(2, `Day ${game.day} · pick up to ${4} stories you've recorded`, C.dim);
    if (!this.stories.length) g.center(6, 'Nothing on record yet: nothing has happened here lately.', C.faint);
    this.stories.slice(0, 12).forEach((st, i) => {
      const y = 4 + i;
      const on = this.picked.has(i);
      const hov = this.hovering(2, y, this.w - 4, 1);
      g.fill(2, y, this.w - 4, 1, ' ', C.fg, i === this.sel ? C.bgHi : hov ? '#3a3250' : undefined);
      g.text(3, y, on ? '[x]' : '[ ]', on ? C.green : C.faint);
      const tag = st.afar ? `(${st.from}) ` : '';
      g.text(7, y, `${tag}${st.text}`.slice(0, this.w - 10), on ? C.white : C.fg);
      this.hit(2, y, this.w - 4, 1, () => {
        this.sel = i;
        this.toggle(i);
      });
    });
    const inv = game.player.inv;
    const runs = Math.ceil(this.copies / 4);
    const y2 = this.h - 5;
    g.text(3, y2, `Copies: ◄ ${this.copies} ►   needs ${runs} paper and ${runs} ink (you have ${countItem(inv, 'paper')} and ${countItem(inv, 'ink')})`, press.canPrint(this.copies) ? C.fg : C.orange);
    const ok = this.picked.size && press.canPrint(this.copies);
    const hov = this.hovering(3, y2 + 2, 22, 1);
    g.fill(3, y2 + 2, 22, 1, ' ', C.fg, ok ? (hov ? C.bgHi : '#2a2230') : '#1a1418');
    g.text(4, y2 + 2, 'Print edition', ok ? C.hi : C.faint);
    this.hit(3, y2 + 2, 22, 1, () => this.print());
  }
  toggle(i) {
    if (this.picked.has(i)) this.picked.delete(i);
    else if (this.picked.size < 4) this.picked.add(i);
    this.ui.audio?.play('select');
  }
  print() {
    const picks = [...this.picked].sort((a, b) => a - b).map((i) => this.stories[i]);
    const ed = this.game.sim.press.print(this.L, picks, this.copies);
    if (!ed) {
      this.ui.audio?.play('error');
      return;
    }
    this.ui.msg(`Printed ${this.copies} copies of ${ed.title}. Hand them out to people!`, C.green);
    this.ui.audio?.play('craft');
    this.close();
  }
  onKey(k) {
    const n = Math.min(12, this.stories.length);
    if (k.code === 'Escape') this.close();
    else if (k.code === 'ArrowUp' || k.code === 'KeyW') this.sel = (this.sel + n - 1) % Math.max(1, n);
    else if (k.code === 'ArrowDown' || k.code === 'KeyS') this.sel = (this.sel + 1) % Math.max(1, n);
    else if (k.code === 'Space') this.toggle(this.sel);
    else if (k.code === 'ArrowLeft' || k.code === 'KeyA') this.copies = Math.max(4, this.copies - 4);
    else if (k.code === 'ArrowRight' || k.code === 'KeyD') this.copies = Math.min(16, this.copies + 4);
    else if (k.code === 'Enter') this.print();
    return true;
  }
}

// Reading the latest edition.
// How much a line of a town's news matters: everyday comings and goings
// (merchants in and out, the treasury, the taxes, who's moved house) are
// shown fainter than raids, wars, crimes, deaths and the like.
const MINOR_NEWS = /arrived in town|set out for|came back from|merchant|in its coffers|taxes stand|stand at \d+%|wages|moved into|is coming from|set the scholars|is selling|bought|sold|has gone to start again|by order of|delivered|letter/i;
const MAJOR_NEWS = /war|raid|battle|killed|murder|died|fire|famine|exiled|bandit|statue|crowned|rules|sacked|plague|holy|pilgrim|revolt|riot|founded|settlers|siege|surrender/i;
export function newsWeight(text) {
  if (MAJOR_NEWS.test(text)) return 2;
  return MINOR_NEWS.test(text) ? 0 : 1;
}

// ---------------------------------------------------------------- console
// Typed commands (see commands.js): teleporting, revealing the map,
// making things happen. What it said, and what you typed, stay for next time.
export class ConsoleWindow extends Window {
  constructor(ui) {
    super(ui, 76, 17, { kind: 'console', y: ROWS - 18 });
    ui.consoleLog ||= ['Type a command and press [ENTER]. "help" lists them.'];
    ui.consoleHistory ||= [];
    this.text = '';
    this.back = -1;
    this.scroll = 0;
  }
  draw(g) {
    g.fill(0, 0, this.w, this.h, ' ', C.fg, 'rgba(8,10,14,0.95)');
    g.box(0, 0, this.w, this.h, { bg: 'rgba(8,10,14,0.95)', double: true, title: 'COMMANDS' });
    const lines = [];
    for (const l of this.ui.consoleLog) for (const w of wrap(l.text ?? l, this.w - 4)) lines.push({ t: w, c: l.c || (String(l).startsWith('> ') ? C.hi : '#b8e0c0') });
    const room = this.h - 4;
    this.maxScroll = Math.max(0, lines.length - room);
    this.scroll = Math.max(0, Math.min(this.scroll, this.maxScroll));
    const end = lines.length - this.scroll;
    lines.slice(Math.max(0, end - room), end).forEach((l, i) => g.text(2, 1 + i, l.t, l.c));
    const blink = Math.floor(this.ui.time * 2) % 2 ? '█' : ' ';
    const shown = `> ${this.text}`.slice(-(this.w - 5));
    g.fill(1, this.h - 2, this.w - 2, 1, ' ', C.fg, '#141a22');
    g.text(2, this.h - 2, shown + blink, C.white, '#141a22');
  }
  run() {
    const t = this.text.trim();
    this.text = '';
    this.back = -1;
    this.scroll = 0;
    if (!t) return;
    const H = this.ui.consoleHistory;
    if (H[H.length - 1] !== t) H.push(t);
    if (H.length > 40) H.shift();
    const log = this.ui.consoleLog;
    log.push(`> ${t}`);
    // (In someone else's world, with their leave: the host runs it, as you,
    // and what it says comes back. See GuestNet.command.)
    const remote = this.ui.game && this.ui.game.remote;
    if (remote && remote.command) {
      remote.command(t);
      this.ui.audio?.play('select');
      return;
    }
    let out;
    try {
      out = runCommand(this.ui.game, t);
    } catch (err) {
      out = [{ text: `That went wrong: ${err.message}`, c: C.orange }];
    }
    log.push(...out);
    while (log.length > 200) log.shift();
    this.ui.audio?.play('select');
    // Off to somewhere else: out of the way, to see it.
    if (/^\/?tp\b/i.test(t) && out.some((l) => /^Teleported/.test(l))) this.close();
    if (/^\/?(skip|ff)\b/i.test(t) && out.some((l) => /^Fast-forwarding/.test(l))) this.close();
  }
  onWheel(d) {
    this.scroll = Math.max(0, Math.min(this.maxScroll || 0, this.scroll - Math.sign(d) * 3));
  }
  onKey(k) {
    const H = this.ui.consoleHistory;
    if (k.code === 'Escape' || (k.code === 'Backquote' && !this.text)) this.close();
    else if (k.code === 'Enter' || k.code === 'NumpadEnter') this.run();
    else if (k.code === 'Backspace') this.text = this.text.slice(0, -1);
    else if (k.code === 'Tab') {
      const c = complete(this.text);
      if (c) this.text = c;
    } else if (k.code === 'ArrowUp' && H.length) {
      this.back = this.back < 0 ? H.length - 1 : Math.max(0, this.back - 1);
      this.text = H[this.back];
    } else if (k.code === 'ArrowDown' && this.back >= 0) {
      this.back++;
      if (this.back >= H.length) {
        this.back = -1;
        this.text = '';
      } else this.text = H[this.back];
    } else if (k.code === 'PageUp') this.onWheel(-1);
    else if (k.code === 'PageDown') this.onWheel(1);
    else if (k.key && k.key.length === 1 && !k.ctrl && this.text.length < 120) this.text += k.key;
    return true;
  }
}

export class NewsWindow extends Window {
  constructor(ui, game) {
    super(ui, 60, 22, { kind: 'news' });
    this.closeOnOutside = true;
    this.ed = game.sim.press.latest();
  }
  draw(g, game) {
    const ed = this.ed;
    g.fill(0, 0, this.w, this.h, ' ', '#2a2620', '#ece6d4');
    g.box(0, 0, this.w, this.h, { bg: '#ece6d4', fg: '#2a2620', double: true });
    if (!ed) {
      g.center(8, 'The pages are blank.', '#5a5448');
      return;
    }
    g.center(1, ed.title.toUpperCase(), '#1a1612');
    g.center(2, '═'.repeat(this.w - 6), '#5a5448');
    g.center(3, `Edition ${ed.id} · Day ${ed.day} · printed by ${ed.by}`, '#5a5448');
    let y = 5;
    for (const h of ed.headlines) {
      const lines = wrap(`${h.afar ? `FROM ${h.from.toUpperCase()}: ` : ''}${h.text}`, this.w - 8);
      lines.forEach((l, i) => g.text(4, y + i, l, i === 0 ? '#1a1612' : '#3a342c'));
      y += lines.length + 1;
      if (y > this.h - 3) break;
    }
    if (game.day - ed.day > 2) g.center(this.h - 2, '(yesterday\'s news by now)', '#8a8478');
  }
  onKey(k) {
    if (k.code === 'Escape' || k.code === 'KeyF' || k.code === 'Enter') this.close();
    return true;
  }
}

// ---------------------------------------------------------------- setting gems
// At a jeweller's bench: choose a piece and a stone, then set it. The needle
// runs round the setting; press SPACE as it passes each prong to press it
// down over the stone. Three slips and the stone cracks.
const RING = 24;
// How a setting goes, by your practice (see mastery.js) and the stone: more
// claws (unevenly spaced, past the first rank), a gleam that may turn back
// on itself, quicken and slow, and (later) cracked claws among the good
// ones that must be left alone.
export function settingPlan(rank, rare, rand = Math.random) {
  const n = Math.min(6, 4 + Math.floor((rank - 1) / 4) + (rare ? 1 : 0));
  const jit = rank >= 2 ? Math.min(1.6, 0.5 + rank * 0.15) : 0;
  const prongs = [];
  for (let k = 0; k < n; k++) prongs.push(((k + 0.5) * RING) / n + (rand() - 0.5) * 2 * jit);
  const decoys = [];
  const nd = rank >= 7 ? 2 : rank >= 4 ? 1 : 0;
  for (let k = 0; k < nd; k++) {
    // (In a gap between two good claws.)
    const i = Math.floor(rand() * n);
    const a = prongs[i];
    const b = prongs[(i + 1) % n] + (i + 1 === n ? RING : 0);
    const q = ((a + b) / 2) % RING;
    if (!decoys.some((d) => Math.abs(d - q) < 1.5)) decoys.push(q);
  }
  return { prongs: prongs.map((q) => (q + RING) % RING), decoys, speed: 7 + 0.35 * (rank - 1), reverse: rank >= 3, pulse: rank >= 5 ? 0.35 : 0 };
}
export class SettingWindow extends Window {
  constructor(ui, game) {
    super(ui, 52, 22, { kind: 'setting' });
    this.game = game;
    this.phase = 'choose';
    this.piece = 0;
    this.gem = 0;
  }
  pieces() {
    const p = this.game.player;
    const out = [];
    p.inv.forEach((s, i) => {
      if (s && canSocket(s.item)) out.push({ ref: { kind: 'inv', i }, key: s.item });
    });
    for (const slot of WEAR_SLOTS) if (p.equip[slot] && canSocket(p.equip[slot])) out.push({ ref: { kind: 'equip', slot }, key: p.equip[slot] });
    return out;
  }
  gems() {
    const inv = this.game.player.inv;
    return Object.keys(GEMS).filter((k) => countItem(inv, k) > 0);
  }
  draw(g, game) {
    g.fill(0, 0, this.w, this.h, ' ', C.fg, '#100c18');
    g.box(0, 0, this.w, this.h, { bg: '#100c18', double: true, title: 'SET A GEM' });
    if (this.phase === 'choose') return this.drawChoose(g);
    this.drawRing(g);
  }
  drawChoose(g) {
    const pieces = this.pieces();
    const gems = this.gems();
    if (!pieces.length || !gems.length) {
      g.center(6, !pieces.length ? 'You have nothing to set a stone in.' : 'You have no cut stones.', C.dim);
      g.center(8, !gems.length ? 'Cut a rough gem at this bench first.' : 'Weapons and armour can take a gem.', C.faint);
      return;
    }
    this.piece = Math.min(this.piece, pieces.length - 1);
    this.gem = Math.min(this.gem, gems.length - 1);
    const pc = pieces[this.piece];
    const gk = gems[this.gem];
    g.text(3, 2, 'Piece:', C.dim);
    g.text(16, 2, `${ITEMS[pc.key].name}${pc.ref.kind === 'equip' ? ' (worn)' : ''}`, C.white);
    g.text(3, 4, 'Stone (←→):', C.dim);
    g.text(16, 4, `${GEMS[gk].name} ×${countItem(this.game.player.inv, gk)}`, GEMS[gk].color);
    const res = ITEMS[socketed(pc.key, gk)];
    // What this stone does in this piece (a blade, a bow or armour).
    const said = res ? wrap(gemText(socketed(pc.key, gk)).replace(/^Set with an? \w+: /, ''), this.w - 6) : [GEMS[gk].about];
    said.slice(0, 2).forEach((l, i) => g.text(3, 6 + i, l, C.fg));
    if (res) g.text(3, 8, `Makes: ${res.name}`, C.green);
    g.text(3, 10, 'Press SPACE as the gleam passes each claw.', C.faint);
    g.text(3, 11, 'Three slips and the stone cracks.', C.faint);
    const m = mastery(this.game, 'setting');
    g.text(3, 12, rankText(this.game, 'setting'), '#c8a060');
    const ways = [m.rank >= 2 && 'claws set unevenly', m.rank >= 3 && 'a gleam that turns back', m.rank >= 5 && 'that quickens and slows', m.rank >= 4 && 'cracked claws to leave be'].filter(Boolean);
    if (ways.length) g.text(3, 13, `Your work now: ${ways.join(', ')}.`.slice(0, this.w - 5), C.dim);
    const hov = this.hovering(3, 15, 22, 1);
    g.fill(3, 15, 22, 1, ' ', C.fg, hov ? C.bgHi : '#2a2230');
    g.text(4, 15, 'Begin setting', C.hi);
    this.hit(3, 15, 22, 1, () => this.begin());
  }
  // (The bench itself is drawn in pixels: see drawPixels.)
  drawRing(g) {
    const cy = 9;
    g.center(1, `${ITEMS[this.set.piece.key].name} · ${GEMS[this.set.gem].name}`, C.dim);
    g.center(cy + 9, this.phase === 'done' ? 'Set! The stone sits true.' : this.phase === 'fail' ? 'Crack! The stone splits.' : `Slips: ${'×'.repeat(this.slips)}${'·'.repeat(3 - this.slips)}   Claws: ${this.pressed.filter(Boolean).length}/${this.prongs.length}`, this.phase === 'fail' ? C.red : this.phase === 'done' ? C.green : C.fg);
    if (this.note && (this.t || 0) - this.note.t < 1.6) g.center(cy + 10, this.note.text, this.note.color);
    g.center(cy + 11, this.phase === 'set' ? (this.decoys.length ? 'SPACE on a good claw; leave the cracked ones' : 'SPACE as the gleam crosses a claw') : '[ENTER] close', C.faint);
  }
  // Under the loupe: the stone in its gold collet, four claws standing up
  // round it, and a gleam of light running round the rim. Press as it
  // crosses a claw and the pusher bends it down over the stone; miss, and
  // a crack runs through the stone.
  drawPixels(ctx) {
    if (this.phase === 'choose' || !this.set) return;
    const W = this.w * CHAR_W;
    const ox = this.x * CHAR_W;
    const oy = this.y * CHAR_H;
    const cx = ox + Math.floor(W / 2);
    const cy = oy + 9 * CHAR_H + 2;
    const t = this.t || 0;
    const px = (x, y, c, w = 1, h = 1) => {
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(x), Math.round(y), w, h);
    };
    const gem = GEMS[this.set.gem];
    const col = gem.color;
    const shade = (hex, f) => {
      const n = parseInt(hex.slice(1), 16);
      const r = Math.min(255, Math.round(((n >> 16) & 255) * f));
      const gg = Math.min(255, Math.round(((n >> 8) & 255) * f));
      const b = Math.min(255, Math.round((n & 255) * f));
      return `rgb(${r},${gg},${b})`;
    };
    // The loupe: a round pool of light on dark velvet, a brass rim.
    const R = 54;
    for (let y = -R; y <= R; y++) {
      const half = Math.floor(Math.sqrt(R * R - y * y));
      const d = Math.abs(y) / R;
      ctx.fillStyle = `rgb(${Math.round(40 - d * 18)},${Math.round(30 - d * 14)},${Math.round(48 - d * 20)})`;
      ctx.fillRect(cx - half, cy + y, half * 2 + 1, 1);
    }
    for (let a = 0; a < Math.PI * 2; a += 0.012) {
      const x = cx + Math.cos(a) * R;
      const y = cy + Math.sin(a) * R;
      px(x, y, a > Math.PI ? '#c8a050' : '#8a6a30', 2, 2);
    }
    // Gold collet round the stone.
    const ring = 24;
    for (let a = 0; a < Math.PI * 2; a += 0.02) {
      const lit = Math.cos(a + 2.2) * 0.5 + 0.5;
      for (let r = ring - 3; r <= ring; r++) px(cx + Math.cos(a) * r, cy + Math.sin(a) * r, shade('#d8a838', 0.6 + lit * 0.7));
    }
    // The stone: a faceted octagon, lighter to the top left.
    const crackT = this.phase === 'fail' ? Math.min(1, (t - (this.failAt || 0)) * 2) : 0;
    if (crackT < 1) {
      const S = 17;
      for (let y = -S; y <= S; y++) {
        for (let x = -S; x <= S; x++) {
          if (Math.abs(x) + Math.abs(y) > S * 1.45 || Math.abs(x) > S || Math.abs(y) > S) continue;
          const facet = (x < 0 ? 0 : 1) + (y < 0 ? 0 : 2) + (Math.abs(x) + Math.abs(y) < S * 0.55 ? 4 : 0);
          const f = [1.35, 1.05, 0.9, 0.65, 1.55, 1.2, 1.1, 0.85][facet];
          px(cx + x, cy + y, shade(col, f));
        }
      }
      // Glints turning slowly on the facets.
      for (let i = 0; i < 3; i++) {
        const a = t * 0.8 + i * 2.1;
        const gx = cx + Math.cos(a) * 8 - 3;
        const gy = cy + Math.sin(a) * 6 - 4;
        const k = 0.5 + 0.5 * Math.sin(t * 3 + i);
        ctx.globalAlpha = 0.5 + 0.5 * k;
        px(gx, gy, '#ffffff');
        px(gx - 1, gy, '#ffffff', 1, 1);
        px(gx + 1, gy, '#ffffff', 1, 1);
        px(gx, gy - 1, '#ffffff', 1, 1);
        px(gx, gy + 1, '#ffffff', 1, 1);
        ctx.globalAlpha = 1;
      }
      // Cracks from each slip.
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      (this.cracks || []).forEach((c) => {
        let x = cx + c.x0;
        let y = cy + c.y0;
        for (let k = 0; k < c.len; k++) {
          x += c.dx + (Math.sin(k * 1.7 + c.x0) > 0.6 ? 1 : 0);
          y += c.dy;
          ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
        }
      });
    }
    // Claws, standing up (pale), or bent down over the stone (bright).
    const at = (i, r) => {
      const a = (i / RING) * Math.PI * 2 - Math.PI / 2;
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, a];
    };
    // Cracked claws (leave them be): dull, dark, a split in them, red as the
    // gleam comes near.
    (this.decoys || []).forEach((q) => {
      const near = this.phase === 'set' && Math.min(Math.abs(this.pos - q), RING - Math.abs(this.pos - q)) <= 1.2;
      const [ax, ay, a] = at(q, ring - 2);
      for (let s2 = 0; s2 < 8; s2++) px(ax + Math.cos(a) * s2 - 1, ay + Math.sin(a) * s2 - 1, near ? '#c84a3a' : '#7a3a26', s2 < 3 ? 3 : 2, s2 < 3 ? 3 : 2);
      // (The crack down it, and its broken tip.)
      for (let s2 = 1; s2 < 7; s2++) px(ax + Math.cos(a) * s2 + Math.cos(a + 1.57) * ((s2 % 2) - 0.5), ay + Math.sin(a) * s2 + Math.sin(a + 1.57) * ((s2 % 2) - 0.5), '#1a0c08', 1, 1);
      px(ax + Math.cos(a) * 8 - 1, ay + Math.sin(a) * 8 - 1, '#ff6040', 2, 2);
      if (near) {
        ctx.globalAlpha = 0.3 + 0.2 * Math.sin(t * 24);
        px(ax - 4, ay - 4, '#ff4030', 8, 8);
        ctx.globalAlpha = 1;
      }
    });
    this.prongs.forEach((q, k) => {
      const near = this.phase === 'set' && !this.pressed[k] && Math.min(Math.abs(this.pos - q), RING - Math.abs(this.pos - q)) <= 0.9;
      const bend = this.pressed[k] ? Math.min(1, (t - (this.pressAt?.[k] ?? -9)) * 6) : 0;
      const [ax, ay, a] = at(q, ring - 2);
      const len = 9;
      // Out from the rim when standing; folded in over the stone's edge.
      const dir = 1 - bend * 2;
      for (let s2 = 0; s2 < len; s2++) {
        const r = s2 * dir;
        const w = s2 < 3 ? 3 : 2;
        px(ax + Math.cos(a) * r - 1, ay + Math.sin(a) * r - 1, near ? '#fff4b0' : bend ? '#f0c848' : '#b89040', w, w);
      }
      if (near) {
        ctx.globalAlpha = 0.35 + 0.25 * Math.sin(t * 20);
        px(ax - 4, ay - 4, '#fff0a0', 8, 8);
        ctx.globalAlpha = 1;
      }
    });
    // The gleam running round the rim, with its tail.
    if (this.phase === 'set') {
      for (let k = 0; k < 10; k++) {
        const [gx, gy] = at(this.pos - k * 0.12 * (this.dir || 1), ring + 4);
        ctx.globalAlpha = (1 - k / 10) * 0.9;
        px(gx - 1, gy - 1, k === 0 ? '#ffffff' : '#ffe890', k === 0 ? 3 : 2, k === 0 ? 3 : 2);
      }
      ctx.globalAlpha = 1;
      // The pusher, following the gleam from outside, thrusting on a press.
      const thrust = Math.max(0, (this.pushT || 0) / 0.15);
      const [tx, ty, ta] = at(this.pos, ring + 20 - thrust * 8);
      for (let s2 = 0; s2 < 14; s2++) px(tx + Math.cos(ta) * s2 - 1, ty + Math.sin(ta) * s2 - 1, s2 < 3 ? '#d8d8e0' : '#6a4a2a', 2, 2);
    }
    // Sparks from each claw pressed home, and the stone's pieces if it split.
    for (const f of this.fx || []) {
      ctx.globalAlpha = Math.max(0, f.life / f.max);
      px(cx + f.x, cy + f.y, f.c, f.s || 1, f.s || 1);
    }
    ctx.globalAlpha = 1;
    // Done: the stone glows in its setting.
    if (this.phase === 'done') {
      const k = 0.4 + 0.3 * Math.sin(t * 4);
      ctx.globalAlpha = k * 0.5;
      for (let r = 18; r < 30; r += 2) {
        for (let a = 0; a < Math.PI * 2; a += 0.08) px(cx + Math.cos(a) * r, cy + Math.sin(a) * r, col);
      }
      ctx.globalAlpha = 1;
    }
  }
  burst(x, y, colors, n = 10, speed = 40) {
    this.fx ||= [];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.6);
      this.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 10, life: 0.5 + Math.random() * 0.4, max: 0.9, c: colors[i % colors.length], s: Math.random() < 0.3 ? 2 : 1 });
    }
  }
  begin() {
    const pieces = this.pieces();
    const gems = this.gems();
    if (!pieces.length || !gems.length) return;
    this.set = { piece: pieces[this.piece], gem: gems[this.gem] };
    this.phase = 'set';
    const plan = settingPlan(mastery(this.game, 'setting').rank, !!GEMS[this.set.gem].rare);
    this.prongs = plan.prongs;
    this.decoys = plan.decoys;
    this.reverse = plan.reverse;
    this.pulse = plan.pulse;
    this.dir = 1;
    this.pos = 0;
    this.speed = plan.speed;
    this.slips = 0;
    this.pressed = this.prongs.map(() => false);
    this.note = null;
    this.ui.audio?.play('select');
  }
  update(dt) {
    this.t = (this.t || 0) + dt;
    if (this.pushT > 0) this.pushT -= dt;
    for (const f of this.fx || []) {
      f.life -= dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vy += 60 * dt;
    }
    if (this.fx) this.fx = this.fx.filter((f) => f.life > 0);
    if (this.phase !== 'set') return;
    const v = this.speed * (this.dir || 1) * (1 + (this.pulse || 0) * Math.sin((this.t || 0) * 2.3));
    this.pos = (((this.pos + dt * v) % RING) + RING) % RING;
  }
  press() {
    // The nearest unpressed prong within reach of the needle.
    let best = -1;
    let bd = 99;
    this.prongs.forEach((q, k) => {
      if (this.pressed[k]) return;
      const d = Math.min(Math.abs(this.pos - q), RING - Math.abs(this.pos - q));
      if (d < bd) {
        bd = d;
        best = k;
      }
    });
    this.pushT = 0.15;
    const claw = (k) => {
      const a = (this.prongs[k] / RING) * Math.PI * 2 - Math.PI / 2;
      return [Math.cos(a) * 22, Math.sin(a) * 22];
    };
    const onDecoy = (this.decoys || []).some((q) => Math.min(Math.abs(this.pos - q), RING - Math.abs(this.pos - q)) <= 0.9);
    if (best >= 0 && bd <= 0.9 && !onDecoy) {
      this.pressed[best] = true;
      (this.pressAt ||= [])[best] = this.t || 0;
      this.speed += 2.5;
      this.ui.audio?.play('clang');
      const [x, y] = claw(best);
      this.burst(x, y, ['#fff4b0', '#ffd040', '#ffffff'], 12, 45);
      // (Later on, the gleam may turn back on itself.)
      if (this.reverse && Math.random() < 0.5) {
        this.dir = -(this.dir || 1);
        this.note = { text: 'The gleam turns back!', color: C.orange, t: this.t || 0 };
      }
      if (this.pressed.every(Boolean)) {
        this.phase = 'done';
        this.endAt = this.t || 0;
        this.burst(0, 0, [GEMS[this.set.gem].color, '#ffffff', '#fff4b0'], 30, 70);
        this.game.setGem(this.set.piece.ref, this.set.gem);
        gainMastery(this.game, 'setting', 1 + (GEMS[this.set.gem].rare ? 1 : 0) + (this.slips === 0 ? 1 : 0));
      }
      return;
    }
    if (onDecoy) this.note = { text: 'That claw\'s cracked: leave it be!', color: C.red, t: this.t || 0 };
    this.slips++;
    this.ui.audio?.play('error');
    // A crack runs through the stone.
    (this.cracks ||= []).push({ x0: Math.round(Math.random() * 10 - 5), y0: -12 + Math.round(Math.random() * 6), dx: Math.random() < 0.5 ? 0.5 : -0.5, dy: 1, len: 14 + Math.round(Math.random() * 8) });
    this.burst(0, 0, ['#ffffff', '#c8c8d0'], 5, 25);
    if (this.slips >= 3) {
      this.phase = 'fail';
      this.failAt = this.t || 0;
      this.endAt = this.failAt;
      this.burst(0, 0, [GEMS[this.set.gem].color, '#ffffff', GEMS[this.set.gem].color], 40, 80);
      removeItem(this.game.player.inv, this.set.gem, 1);
      this.ui.msg(`The ${GEMS[this.set.gem].name.toLowerCase()} cracked in the setting.`, C.red);
    }
  }
  onKey(k) {
    if (k.code === 'Escape') this.close();
    else if (this.phase === 'choose') {
      const n = this.pieces().length;
      const m = this.gems().length;
      if (k.code === 'ArrowUp' || k.code === 'KeyW') this.piece = (this.piece + Math.max(1, n) - 1) % Math.max(1, n);
      else if (k.code === 'ArrowDown' || k.code === 'KeyS') this.piece = (this.piece + 1) % Math.max(1, n);
      else if (k.code === 'ArrowLeft' || k.code === 'KeyA') this.gem = (this.gem + Math.max(1, m) - 1) % Math.max(1, m);
      else if (k.code === 'ArrowRight' || k.code === 'KeyD') this.gem = (this.gem + 1) % Math.max(1, m);
      else if (k.code === 'Enter') this.begin();
    } else if (this.phase === 'set') {
      if (k.code === 'Space') this.press();
    } else if ((k.code === 'Enter' || k.code === 'Space') && (this.t || 0) - (this.endAt || 0) > 0.6) this.close();
    return true;
  }
}

// (Round 131) A word with one of a great ship's people, in the same window
// as anyone ashore (it was a box of its own, unlike any other): their name
// and berth aboard her, how they are, what they're at, and what there is
// to say to them (see game/sailortalk.js).
export class SailorDialogueWindow extends DialogueWindow {
  topics(game) {
    return sailorTopics(this.npc, game);
  }
  answer(o, game) {
    return sailorRespond(this.npc, game, o.id, o.arg);
  }
  opening(game) {
    return sailorOpening(this.npc, game);
  }
  header(g, game) {
    const c = this.npc;
    const S = shipOf(game, c);
    const W = this.w - TX - 2;
    g.text(TX, 1, c.name, c.angry ? C.red : C.hi);
    const own = isOwnCrew(game, c);
    g.text(TX, 2, `${roleName(c)}${S ? ` of ${S.name}` : ''}${own ? ' · your crew' : ''}`.slice(0, W), C.cyan);
    const b = background(c);
    g.text(TX, 3, (c.role === 'merchant' || c.role === 'passenger' ? 'aboard as a passenger' : b.years ? `${b.years} years at sea` : 'new to the sea').slice(0, W), C.purple);
    g.text(TX, 4, `Now: ${doing(c)}`.slice(0, W), C.faint);
  }
  aside(g) {
    const c = this.npc;
    const f = Math.max(0, Math.min(1, c.hp / Math.max(1, c.maxHp)));
    const bars = Math.round(f * PCOLS);
    const col = f > 0.6 ? C.green : f > 0.3 ? C.orange : C.red;
    g.text(1, 14, 'Health', C.dim);
    const num = `${Math.ceil(c.hp)}/${c.maxHp}`;
    g.text(1 + PCOLS - num.length, 14, num, C.dim);
    g.text(1, 15, `${'■'.repeat(bars)}${'□'.repeat(PCOLS - bars)}`, col);
    const mood = c.rec.mood ?? 0.6;
    g.text(1, 17, mood > 0.75 ? 'Merry' : mood < 0.35 ? 'Sour' : 'In fair mood', C.faint);
  }
  onClose(game) {
    if (game && game.talkingTo === this.npc) game.talkingTo = null;
  }
  update(dt, game) {
    this.chars += dt * this.typeRate();
    if (this.closing !== undefined) {
      this.closing -= dt;
      if (this.closing <= 0) {
        this.close();
        if (this.after) this.after();
        return;
      }
    }
    const c = this.npc;
    if (c.dead || (c.paidOff && this.closing === undefined) || c.distTo(game.player) > 6 || (c.angry && !isOwnCrew(game, c))) this.close();
  }
}
