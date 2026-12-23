// Settlement economy. Every villager record carries coins, an inventory,
// skills, hunger and mood; every business has a till and a store; every
// household has a pantry; the settlement has a treasury, taxes and laws.
//
// The same hour-by-hour rules run whether or not the player is nearby: an
// active settlement is ticked as game time passes, and a distant one is
// simply caught up (hour by hour, capped) the next time it's needed.
import { foundingLaws, reviewLaws, LAWS, LAW_IDS } from './laws.js';
import { blackGlassStock } from './islelaws.js';
import { TRADE_GOODS, tradeOutput } from './isletrades.js';
import { RNG, hash4, clamp } from '../util/rng.js';
import { ITEMS, GEMS } from '../world/items.js';
import { JOBS, activityAt } from '../entities/npcgen.js';
import { personName, familyName } from '../world/names.js';
import { planShopping, buyAt, setUpMerchants, tierOf, rollTier, tierGoods, MERCHANT_TIERS, restockStall } from './shops.js';
import { townWeather, rainedRecently, STORMS } from '../world/weather.js';
import { dishesOf, forbiddenFood } from './culture.js';
import { npcCook, marketRun, stockPantry } from '../game/cooking.js';

export const DAY = 1440;
// How far back a town's story is caught up when you return (towns you've
// been to are also kept ticking over in the background).
const MAX_CATCHUP = 45 * DAY;

// What each kind of trader deals in (also what their shop restocks).
export const STOCK = {
  general: ['torch', 'bread', 'apple', 'planks', 'cloth', 'string', 'fishing_rod', 'lantern', 'glass', 'chest', 'bed', 'seeds', 'arrow', 'bucket', 'lute', 'flute', 'pipe', 'scroll'],
  smith: ['iron_ingot', 'coal', 'stone_pickaxe', 'stone_axe', 'stone_sword', 'iron_sword', 'iron_pickaxe', 'iron_axe', 'spear', 'mace', 'dagger', 'hammer', 'anvil', 'lantern', 'iron_bars', 'iron_helmet', 'chainmail', 'iron_breastplate', 'iron_greaves', 'iron_boots', 'iron_shield', 'steel_sword',
    'short_sword', 'sabre', 'hand_axe', 'flail', 'greatsword', 'battle_axe', 'warhammer', 'halberd', 'crossbow', 'bolt', 'javelin'],
  baker: ['bread', 'pie', 'wheat', 'apple', 'berries'],
  inn: ['stew', 'feast', 'gruel', 'cooked_meat', 'bread', 'cooked_fish', 'dice', 'ale'],
  cook: ['stew', 'feast', 'gruel', 'cooked_meat', 'cooked_fish', 'bread'],
  tailor: ['cloth', 'string', 'leather', 'rug_red', 'rug_blue', 'rug_green', 'bed', 'linen_shirt', 'wool_trousers', 'wool_hood', 'straw_hat', 'fine_coat', 'leather_tunic', 'leather_boots', 'linen_shirt_red', 'linen_shirt_blue', 'wool_hood_green', 'wool_trousers_black', 'fine_coat_purple',
    'wool_skirt', 'long_skirt', 'kilt', 'short_trousers', 'baggy_trousers', 'linen_dress', 'linen_dress_blue', 'long_skirt_red', 'kilt_green', 'poncho', 'knitted_shawl', 'leather_jerkin', 'quilted_doublet', 'silk_kaftan', 'tailcoat', 'ball_gown', 'top_hat', 'turban', 'head_wrap', 'bonnet', 'forester_hat', 'feathered_hat'],
  carpenter: ['planks', 'planks_dark', 'chest', 'door', 'table', 'chair', 'stool', 'bench', 'bookshelf', 'fence', 'workbench', 'barrel', 'crate', 'hanging_sign', 'bucket', 'raft', 'wooden_shield', 'round_shield', 'quarterstaff', 'lyre', 'fiddle', 'hand_drum'],
  herbalist: ['herb', 'mushroom', 'berries', 'seeds', 'sapling', 'flower_red', 'flower_blue', 'healing_salve', 'potion_vigor', 'potion_might', 'potion_swiftness', 'potion_breath', 'potion_wind', 'potion_fury', 'potion_haste'],
  fisher: ['fish', 'cooked_fish', 'fishing_rod', 'reeds', 'string', 'raft'],
  farmer: ['wheat', 'carrot', 'cabbage', 'seeds', 'hay_bale', 'pumpkin', 'apple', 'bucket'],
  scholar: ['book', 'scroll', 'sketchbook', 'bookshelf', 'lantern', 'paper', 'ink'],
  trapper: ['raw_meat', 'leather', 'feather', 'arrow', 'bow', 'snare', 'leather_cap', 'leather_trousers', 'sling', 'longbow', 'hunting_horn'],
  // The islands' own trades (see isletrades.js).
  miller: ['flour', 'bread', 'wheat', 'seeds', 'hay_bale'],
  glassblower: ['glass', 'lantern', 'ash_goggles', 'obsidian_blade', 'obsidian_shard'],
  sporewright: ['glowcap', 'mushroom', 'mushroom_broth', 'glowcap_tea', 'spore_tincture', 'peat_turf'],
  pearldiver: ['pearl', 'pearl_necklace', 'crab_meat', 'harpoon', 'fish'],
};

// (Round 130) What a haven's fence sells: no questions asked.
export const HAVEN_STOCK = ['cannonball', 'sabre', 'dagger', 'spyglass', 'rum', 'grog', 'hardtack', 'lockpick', 'torch', 'lantern', 'cloth', 'string', 'pipe', 'dice', 'iron_shovel', 'gem', 'old_coin'];

// What a trader keeps in stock here: herbalists brew potions only where
// the realm knows alchemy (herbs and salves otherwise), smiths forge steel
// only where it knows steelworking.
export function stockFor(L, t) {
  let list = STOCK[t] || [];
  // (Round 130) A pirates' haven: the fence's black market, the rum
  // house's rum and grog and hardtack, the gunsmith's shot.
  const hv = L && L.settlement && L.settlement.haven && !L.settlement.haven.razed;
  if (hv && t === 'general') return HAVEN_STOCK;
  if (hv && (t === 'inn' || t === 'cook')) list = ['rum', 'grog', 'hardtack', ...list];
  if (hv && t === 'smith') list = ['cannonball', ...list];
  // The kitchens and ovens of each people make its own dishes, and nothing
  // its faith forbids.
  const s = L && L.settlement;
  if (s && (t === 'inn' || t === 'cook' || t === 'baker')) {
    const [hot, carry] = dishesOf(s);
    list = (t === 'baker' ? [...list, carry] : [hot, carry, ...list]).filter((k) => !forbiddenFood(s, k));
  }
  // (The Mirefolk's spore lore does as well as alchemy.)
  if (t === 'herbalist' && L && L.settlement && !(L.sim && L.sim.tech && (L.sim.tech.has(L.settlement, 'alchemy') || L.sim.tech.has(L.settlement, 'spore_lore')))) return list.filter((k) => !k.startsWith('potion_'));
  // Black glass from the Ashborn's smiths.
  if (t === 'smith' && L && L.settlement && L.sim && L.sim.tech && L.sim.tech.has(L.settlement, 'obsidian_edge')) list = [...list, 'obsidian_blade'];
  // (Under Kharos's black-glass law: obsidian, and no iron blades.)
  if (t === 'smith' && L && L.econ) list = blackGlassStock(L, list);
  // Steel only from a realm whose smiths know how (or whose forges burn
  // with the mountain's fire).
  if (t === 'smith' && !(L && L.settlement && L.sim && L.sim.tech && (L.sim.tech.has(L.settlement, 'steel') || L.sim.tech.has(L.settlement, 'magma_forges')))) return list.filter((k) => k !== 'steel_sword');
  return list;
}

// Which items each trade will buy from the player.
// Kavorent crystal shards, every colour.
const SHARD_KEYS = Object.keys(GEMS).map((g) => `shard_${g}`);
export const WANTS = {
  general: null, // anything
  // (Smiths take Kavorent scrap too, to work into iron; old coin for its
  // silver; and shards of crystal, for a jeweller they know.)
  smith: ['iron_ore', 'gold_ore', 'coal', 'iron_ingot', 'gold_ingot', 'gem', 'cobblestone', 'iron_helmet', 'chainmail', 'iron_breastplate', 'iron_greaves', 'iron_boots', 'kav_scrap', 'old_coin', ...SHARD_KEYS],
  baker: ['wheat', 'berries', 'apple', 'carrot'],
  // (And what the islands grow and catch: a kitchen there takes those too.)
  inn: ['raw_meat', 'fish', 'carrot', 'cabbage', 'mushroom', 'wheat', 'berries', 'cooked_meat', 'cooked_fish', 'coconut', 'kelp', 'crab_meat', 'cooked_crab', 'smoked_fish', 'ember_pod', 'mangrove_pod', 'glowcap', 'ale', 'bread'],
  cook: ['raw_meat', 'fish', 'carrot', 'cabbage', 'mushroom', 'wheat', 'berries', 'pumpkin', 'apple', 'coconut', 'kelp', 'crab_meat', 'smoked_fish', 'ember_pod', 'mangrove_pod', 'glowcap', 'flour'],
  tailor: ['string', 'leather', 'cloth', 'feather', 'wheat', ...['linen_shirt', 'wool_trousers', 'wool_hood', 'fine_coat', 'wool_skirt', 'long_skirt', 'kilt', 'linen_dress', 'ball_gown'].flatMap((g) => ['red', 'blue', 'yellow', 'green', 'purple', 'black', 'white'].map((c) => `${g}_${c}`)), 'linen_shirt', 'wool_trousers', 'wool_hood', 'straw_hat', 'fine_coat', 'leather_tunic', 'leather_trousers', 'leather_boots', 'leather_cap', 'wool_skirt', 'long_skirt', 'kilt', 'linen_dress', 'ball_gown', 'poncho', 'knitted_shawl', 'leather_jerkin', 'quilted_doublet', 'silk_kaftan', 'tailcoat', 'top_hat', 'feathered_hat'],
  carpenter: ['log_oak', 'log_birch', 'log_pine', 'log_palm', 'log_jungle', 'log_acacia', 'log_willow', 'planks', 'stick'],
  herbalist: ['herb', 'mushroom', 'berries', 'flower_red', 'flower_blue', 'flower_yellow', 'flower_white', 'flower_purple', 'sapling', 'slime_gel', 'potion_vigor', 'potion_might', 'potion_swiftness', 'potion_fortitude', 'potion_charm', 'healing_salve', 'potion_breath', 'potion_wind', 'potion_fury', 'potion_haste'],
  fisher: ['string', 'reeds', 'fish', 'kelp', 'crab_meat', 'fishing_rod'],
  farmer: ['seeds', 'cabbage_seeds', 'bone', 'wheat', 'carrot', 'cabbage', 'apple', 'pumpkin', 'coconut', 'ember_pod', 'mangrove_pod'],
  scholar: ['book', 'scroll', 'gem', 'reeds', 'feather', 'paper', 'ink', 'newspaper', 'old_blueprint', 'old_coin', ...SHARD_KEYS],
  trapper: ['string', 'stick', 'feather', 'arrow', 'raw_meat', 'leather', 'bone'],
  miller: ['wheat', 'flour', 'seeds'],
  glassblower: ['sand', 'obsidian_shard', 'coal', 'sulfur', 'glass'],
  sporewright: ['mushroom', 'glowcap', 'peat_turf', 'herb', 'moth_dust'],
  pearldiver: ['pearl', 'string', 'fish', 'crab_meat'],
  adventurer: ['arrow', 'bow', 'bread', 'stew', 'feast', 'cooked_meat', 'cooked_fish', 'apple', 'healing_salve', 'potion_vigor', 'potion_might', 'potion_swiftness', 'potion_fortitude', 'potion_breath', 'potion_fury', 'potion_haste',
    'iron_sword', 'gold_sword', 'spear', 'iron_helmet', 'chainmail', 'iron_breastplate', 'iron_greaves', 'iron_boots', 'leather_boots', 'leather_cap', 'gem', 'torch', 'leather', 'bone', 'raw_meat'],
};

export const MEAL_ITEMS = ['feast', 'stew', 'gruel'];
export const MEAL_PRICE = { gruel: 2, stew: 5, feast: 9, cooked_fish: 3, cooked_meat: 3, pottage: 5, chowder: 5, spiced_lentils: 5, tamales: 5, goulash: 6, pepper_stew: 6, mushroom_broth: 5, crab_boil: 6,
  garum_stew: 6, reindeer_roast: 7, dumplings: 6, chili_squash: 5, whale_stew: 7, shrimp_soup: 5, root_stew: 5, seer_stew: 5, fish_pie: 6 };
// (Anything else on the menu goes for a stew's price.)
const mealPrice = (m) => MEAL_PRICE[m] ?? 5;

// Mend any purse, till or treasury that's come to hold something other than
// a number (from an old save, before every island dish had its price).
export function mendEcon(L) {
  const e = L.econ;
  if (!e) return;
  const ok = (v) => typeof v === 'number' && Number.isFinite(v);
  if (!ok(e.treasury)) e.treasury = 0;
  for (const b of Object.values(e.biz)) {
    if (!ok(b.till)) b.till = 0;
    if (!ok(b.earned)) b.earned = 0;
    if (!ok(b.earnedY)) b.earnedY = 0;
    if (b.taxDue !== undefined && !ok(b.taxDue)) b.taxDue = 0;
  }
  for (const r of L.npcs) {
    if (!ok(r.coins)) r.coins = 0;
    if (r.taxDue !== undefined && !ok(r.taxDue)) r.taxDue = 0;
  }
}
// Plain cooked food the tavern also sells (cheaper than a hot meal).
const SIMPLE_MEALS = ['cooked_fish', 'cooked_meat'];
// What each food trade's staff may eat from their own stock.
const STAFF_FOOD = { baker: ['pie', 'bread'], cook: ['stew', 'feast', 'gruel', 'cooked_fish', 'cooked_meat'], innkeeper: ['stew', 'feast', 'gruel', 'cooked_fish', 'cooked_meat', 'bread'], barkeep: ['stew', 'gruel', 'cooked_fish', 'bread'] };
const PLAIN_FOOD = ['pie', 'cooked_meat', 'cooked_fish', 'bread', 'apple', 'carrot', 'cabbage', 'berries', 'coconut', 'mushroom'];
const RAW_FOOD = ['raw_meat', 'fish'];
const VEG = ['carrot', 'cabbage', 'mushroom', 'wheat'];

// What a trade can always use more of (its raw materials): a cook takes all
// the fish you bring, a smith all the ore. Anything else, a trader only
// wants a few of: the more they already have, the less they'll pay, and in
// the end they'll take no more (until they've sold some on).
const LOGS = ['log_oak', 'log_birch', 'log_pine', 'log_palm', 'log_jungle', 'log_acacia', 'log_willow'];
export const ESSENTIAL = {
  cook: [...RAW_FOOD, ...VEG, 'pumpkin', 'apple', 'berries'],
  inn: [...RAW_FOOD, ...VEG, 'pumpkin', 'apple', 'berries'],
  smith: ['iron_ore', 'gold_ore', 'coal', 'iron_ingot', 'gold_ingot', 'cobblestone', 'kav_scrap'],
  baker: ['wheat', 'berries', 'apple', 'carrot', 'pumpkin'],
  tailor: ['string', 'leather', 'cloth', 'feather', 'wheat'],
  carpenter: [...LOGS, 'planks', 'stick'],
  herbalist: ['herb', 'mushroom', 'berries', 'flower_red', 'flower_blue', 'flower_yellow', 'flower_white', 'flower_purple', 'slime_gel'],
  fisher: ['string', 'reeds'],
  farmer: ['seeds', 'bone'],
  scholar: ['paper', 'ink', 'feather', 'reeds'],
  trapper: ['string', 'stick', 'feather'],
  miller: ['wheat'],
  glassblower: ['sand', 'obsidian_shard', 'coal'],
  sporewright: ['mushroom', 'peat_turf'],
  pearldiver: ['pearl', 'string'],
};
export const GLUT_FREE = 2; // they'll take this many at the full price
export const GLUT_MAX = 8; // and no more once they have this many
export function glutFactor(kind, item, have) {
  if ((ESSENTIAL[kind] || []).includes(item)) return 1;
  if (have >= GLUT_MAX) return 0;
  return Math.max(0.15, 1 - 0.14 * Math.max(0, have - GLUT_FREE));
}

// ------------------------------------------------------------ helpers
export function invCount(inv, item) {
  let n = 0;
  for (const s of inv) if (s && s.item === item) n += s.count;
  return n;
}
export function invAdd(inv, item, n = 1) {
  if (n <= 0) return;
  const s = inv.find((q) => q && q.item === item);
  if (s) s.count += n;
  else inv.push({ item, count: n });
}
export function invTake(inv, item, n = 1) {
  let taken = 0;
  for (let i = inv.length - 1; i >= 0 && taken < n; i--) {
    const s = inv[i];
    if (!s || s.item !== item) continue;
    const k = Math.min(n - taken, s.count);
    s.count -= k;
    taken += k;
    if (s.count <= 0) inv.splice(i, 1);
  }
  return taken;
}
export const st = {
  count: (o, k) => o[k] || 0,
  add(o, k, n = 1) {
    if (n > 0) o[k] = (o[k] || 0) + n;
  },
  take(o, k, n = 1) {
    const t = Math.min(n, o[k] || 0);
    if (t > 0) {
      o[k] -= t;
      if (!o[k]) delete o[k];
    }
    return t;
  },
  total: (o) => Object.values(o).reduce((a, b) => a + b, 0),
};

export function price(item) {
  return ITEMS[item] ? Math.max(1, Math.round(ITEMS[item].value)) : 1;
}

export function alive(rec) {
  return rec.alive !== false;
}

export function traderOf(rec) {
  if (rec.visitor) return 'general';
  return JOBS[rec.job]?.trader || null;
}

// (Kept in order of the day: a town caught up after you've been away logs
// its days as they come, and never ahead of what came before.)
export function ledger(L, day, text) {
  const list = L.econ.ledger;
  let i = list.length;
  while (i > 0 && list[i - 1].day > day) i--;
  list.splice(i, 0, { day, text });
  if (list.length > 200) list.shift();
}

// Stories worth passing on to another town (not the comings and goings of
// the merchants themselves).
export function notableNews(L, sinceDay, max = 3) {
  const out = [];
  for (const it of [...L.econ.ledger].reverse()) {
    if (it.day < sinceDay) break;
    if (/merchant|came back from|set out for|arrived in town|wrote to|traveling|in its coffers|stand at \d+%|wages/i.test(it.text)) continue;
    out.push(it.text);
    if (out.length >= max) break;
  }
  return out;
}

// News from elsewhere, as heard from the merchants. It's posted on the
// notice board and talked about for two days, fading as it goes stale.
export const RUMOUR_DAYS = 2;
const heardAt = (r) => r.at ?? r.day * DAY + 12 * 60;
// How stale a piece of news is, from 0 (just heard) to 1 (gone).
export function rumourAge(r, now) {
  return Math.max(0, (now - heardAt(r)) / (RUMOUR_DAYS * DAY));
}
export function freshRumours(e, now) {
  return (e.rumours || []).filter((r) => rumourAge(r, now) < 1);
}
export function hearNews(L, from, items, day, at = day * DAY + 12 * 60) {
  const e = L.econ;
  e.rumours = freshRumours(e, at);
  if (!items || !items.length) return;
  const known = new Set(e.rumours.map((r) => r.text));
  e.rumours = [...e.rumours, ...items.filter((t) => !known.has(t)).map((text) => ({ from, text, day, at }))].slice(-8);
}

export function mayorOf(L) {
  return L.npcs.find((r) => r.job === 'mayor' && alive(r) && !r.migrated) || null;
}

export function kitchenOf(L) {
  const t = L.buildings.find((b) => b.type === 'tavern' && L.econ.biz[b.id]);
  return t ? L.econ.biz[t.id] : null;
}

// ------------------------------------------------------------ setup
const SKILL_JOBS = {
  cooking: { cook: [0.35, 0.95], innkeeper: [0.3, 0.6], baker: [0.3, 0.6], barkeep: [0.2, 0.5] },
  hunting: { trapper: [0.45, 0.95], guard: [0.3, 0.6], fisher: [0.15, 0.4] },
  fishing: { fisher: [0.45, 0.95], trapper: [0.2, 0.4] },
  farming: { farmer: [0.4, 0.9], herbalist: [0.3, 0.6] },
  trading: { merchant: [0.45, 0.95], innkeeper: [0.3, 0.6], noble: [0.3, 0.7] },
  building: { carpenter: [0.5, 0.95], laborer: [0.35, 0.7], blacksmith: [0.3, 0.6], miner: [0.25, 0.5], lumberjack: [0.25, 0.5] },
  crafting: { blacksmith: [0.45, 0.95], tailor: [0.45, 0.95], carpenter: [0.4, 0.9], herbalist: [0.4, 0.8], scholar: [0.4, 0.9], miller: [0.4, 0.8], glassblower: [0.45, 0.95], sporewright: [0.4, 0.85], pearldiver: [0.3, 0.6] },
};

export function skillsFor(rec, rng) {
  const out = {};
  for (const [k, jobs] of Object.entries(SKILL_JOBS)) {
    const r = jobs[rec.job];
    let v = r ? rng.float(r[0], r[1]) : rng.float(0.05, 0.4);
    // (Round 135) A child has next to none of any of it yet (see
    // mind/talent.js: they learn it day by day).
    if (rec.age === 'child') v *= 0.12;
    if (rec.age === 'elder') v = Math.min(1, v * 1.15);
    out[k] = Math.round(v * 100) / 100;
  }
  return out;
}

export function initRec(rec, rng) {
  rec.coins = rec.equipment.coins || 0;
  rec.inv = [];
  const keep = [];
  for (const it of rec.equipment.items) {
    if (ITEMS[it.item]?.kind === 'food' || it.item === 'arrow') invAdd(rec.inv, it.item, it.count);
    else keep.push(it);
  }
  rec.equipment.items = keep;
  rec.skills = skillsFor(rec, rng);
  rec.fed = 1;
  rec.hungry = 0;
  rec.mood = clamp(0.55 + rng.float(-0.12, 0.12), 0, 1);
  rec.earned = 0;
  rec.earnedY = 0;
  rec.lastMeal = null;
  rec.grief = [];
  rec.override = null;
  rec.away = false;
  rec.trip = null;
  rec.doneKeys = [];
}

// Timber and stone for building, cut and quarried by the town's own
// lumberjacks, miners and labourers (or bought in when the council can
// afford it). Each new building needs its share.
export const MATERIALS = {
  house_s: [12, 6], house_m: [20, 10], house_l: [30, 16], tavern: [30, 20], smithy: [20, 30], bakery: [18, 16], workshop: [26, 8],
  shop: [20, 14], library: [26, 22], tailor: [18, 10], guardhouse: [14, 30], temple: [20, 40], herbalist: [16, 8], warehouse: [24, 12],
  stables: [26, 6],
  academy: [28, 24],
  college: [60, 70],
  study: [12, 6],
  stockade: [16, 30],
  prison: [30, 70],
  windmill: [24, 18], glassworks: [14, 28], sporehouse: [20, 8], pearlhouse: [22, 4],
};
const STOCK_CAP = 300;

export function stockOf(L) {
  const e = L.econ;
  if (!e.stock) {
    const s = L.settlement;
    const [w, st0] = { village: [40, 24], town: [80, 60], city: [150, 120] }[s.baseType || s.type] || [40, 24];
    const k = { prosperous: 1.4, poor: 0.6 }[s.condition] || 1;
    e.stock = { wood: Math.round(w * k), stone: Math.round(st0 * k) };
  }
  return e.stock;
}

export function hasMaterials(L, type) {
  const [w, s] = MATERIALS[type] || [15, 10];
  const k = stockOf(L);
  return k.wood >= w && k.stone >= s;
}

export function useMaterials(L, type) {
  const [w, s] = MATERIALS[type] || [15, 10];
  const k = stockOf(L);
  k.wood = Math.max(0, k.wood - w);
  k.stone = Math.max(0, k.stone - s);
}

function gather(L, kind, n) {
  const k = stockOf(L);
  k[kind] = Math.min(STOCK_CAP, k[kind] + n);
}

// (The peoples of Thessa roll their weapons ban again here, as they
// always have; the other islands' founding laws stand as made.)
function islandLaws(s, laws, armsBan) {
  return s.style === 'ember' || s.style === 'mist' || s.style === 'tide' ? laws : { ...laws, armsBan };
}

export function initEcon(L) {
  if (L.econ) return L.econ;
  const s = L.settlement;
  const rng = new RNG(hash4(s.seed, 0xec0));
  const pop = L.npcs.length;
  const vals = s.civ ? s.civ.values : [];
  const wealth = { prosperous: rng.float(1.4, 2.2), normal: rng.float(0.7, 1.3), poor: rng.float(0.15, 0.5) }[s.condition] ?? 0;
  const typeF = { city: 1.5, town: 1.2, village: 1 }[s.baseType || s.type] || 1;
  const e = (L.econ = {
    wealth,
    treasury: Math.round(pop * 14 * wealth * typeF),
    tax: Math.round(clamp((s.condition === 'poor' ? 0.14 : s.condition === 'prosperous' ? 0.06 : 0.1) + rng.float(-0.02, 0.02), 0.02, 0.3) * 100) / 100,
    fineScale: vals.includes('martial') ? 1.25 : vals.includes('pious') ? 0.85 : 1,
    laws: islandLaws(s, foundingLaws(s, new RNG(hash4(s.seed, 0x1a55)), vals), vals.includes('martial') || rng.chance(0.25)),
    ledger: [],
    biz: {},
    pantry: {},
    lastAbs: null,
    recent: { thefts: 0, violence: 0, deaths: 0, calm: 0, night: 0, poached: 0, felled: 0, raids: 0 },
    taxY: 0,
    unpaid: 0,
    festival: -99,
    crops: [],
  });
  e.crops = L.fields.length ? ['wheat', 'carrot', 'cabbage'] : ['carrot', 'cabbage'];
  for (const b of L.buildings) {
    if (b.residential) continue;
    e.biz[b.id] = { till: Math.round(rng.int(12, 40) * wealth), store: {}, earned: 0, earnedY: 0 };
  }
  for (const b of L.buildings) {
    if (!b.residential || !b.household) continue;
    const pan = (e.pantry[b.id] = {});
    const n = b.household.members.length;
    st.add(pan, 'bread', Math.round(n * wealth * rng.float(0.5, 1.2)));
    st.add(pan, rng.pick(['carrot', 'cabbage', 'apple']), Math.round(n * wealth * rng.float(0.3, 1)));
    if (rng.chance(0.4 * wealth)) st.add(pan, 'cooked_meat', 1);
  }
  for (const rec of L.npcs) initRec(rec, rng.fork(rec.idx + 31));
  // One merchant per place travels between settlements with goods.
  const traveler = L.npcs.find((r) => r.job === 'merchant' && r.age === 'adult');
  if (traveler) traveler.traveler = true;
  // Seed shop stores and the tavern kitchen.
  for (const rec of L.npcs) {
    const t = traderOf(rec);
    const b = rec.work && rec.work.building != null ? e.biz[rec.work.building] : null;
    if (!t || !b || t === 'cook' || t === 'inn') continue;
    for (const k of stockFor(L, t)) if (ITEMS[k] && rng.chance(0.7)) st.add(b.store, k, rng.int(1, 3));
  }
  // Merchants: peddlers, traders and master merchants, with stock to match.
  setUpMerchants(L, rng);
  const k = kitchenOf(L);
  if (k) {
    st.add(k.store, 'stew', Math.round(rng.int(2, 5) * Math.max(0.4, wealth)));
    // (and the dish the place is known for)
    const [hot, carry] = dishesOf(s);
    if (!forbiddenFood(s, hot)) st.add(k.store, hot, rng.int(1, 3));
    if (!forbiddenFood(s, carry)) st.add(k.store, carry, rng.int(0, 2));
    st.add(k.store, 'raw_meat', rng.int(1, 3));
    if (rng.chance(0.4)) st.add(k.store, 'feast', 1);
    if (s.condition === 'poor') st.add(k.store, 'gruel', rng.int(1, 3));
    // (Round 50: a little of everything a kitchen cooks with, for the
    // cook's own dishes: see game/cooking.js.)
    stockPantry(k.store, () => rng.float(0, 1));
  }
  const m = mayorOf(L);
  ledger(L, 0, `${s.name} keeps ¤${e.treasury} in its coffers.`);
  ledger(L, 0, `Taxes stand at ${Math.round(e.tax * 100)}%${m ? `, by order of ${m.name.first} ${m.name.last}` : ''}.`);
  for (const id of LAW_IDS) if (e.laws[id]) ledger(L, 0, `Law: ${LAWS[id].desc}`);
  return e;
}

// ------------------------------------------------------------ time
// The activity a record is doing at an absolute time, including temporary
// overrides (mourning, foraging, building, trials, travel...).
export function activityFor(rec, day, minute) {
  const o = rec.override;
  const abs = day * DAY + minute;
  if (o && abs >= o.s && abs < o.e) {
    // Long plans (a day of building) still break for meals.
    if (o.allowMeals) {
      const a = activityAt(rec, minute, day);
      if (a.entry.act === 'eat') {
        a.key = `${day}:${a.rest ? 'r' : 'w'}${a.index}`;
        return a;
      }
    }
    return { entry: o.entry, index: -1, override: o, key: `o${o.id}` };
  }
  if (o && abs >= o.e) rec.override = null;
  const a = activityAt(rec, minute, day);
  a.key = `${day}:${a.rest ? 'r' : 'w'}${a.index}`;
  return a;
}

// Outdoor trades, and whether this person packs it in when the weather
// turns: the lazy and the gloomy go home, the hardworking carry on.
const OUTDOOR = new Set(['farmer', 'fisher', 'lumberjack', 'miner', 'trapper', 'builder', 'laborer']);
export function weatherQuits(rec, kind) {
  if (kind === 'clear' || !OUTDOOR.has(rec.job) || rec.age !== 'adult') return false;
  const tr = rec.traits || [];
  if (tr.includes('hardworking') || tr.includes('disciplined')) return false;
  let w = 0.5 - (rec.personality?.diligence ?? 0.5);
  if (tr.includes('lazy')) w += 0.35;
  if (tr.includes('gloomy')) w += 0.15;
  if (tr.includes('timid')) w += 0.05;
  if (tr.includes('cheerful') || tr.includes('patient')) w -= 0.1;
  if (kind === 'snow') w += 0.1;
  if (kind === 'fog') w -= 0.3;
  // (Round 84) A storm sends all but the hardiest in.
  if (STORMS[kind]) w += 0.45;
  return w > 0.12;
}

// Knocking off early for the weather: home until the shift would have ended.
export function weatherBreak(rec, kind, day, minute) {
  if (rec.override || rec.hired) return null;
  const a = activityFor(rec, day, minute);
  if (a.entry.act !== 'work' || !weatherQuits(rec, kind)) return null;
  const now = day * DAY + minute;
  const end = day * DAY + a.entry.e;
  if (end - now < 30) return null;
  return setOverride(rec, now, end, 'home', { place: 'home', weather: kind });
}

let overrideId = 1;
// Replace part of today's schedule with a special activity.
export function setOverride(rec, s, e, act, extra = {}) {
  const m0 = ((s % DAY) + DAY) % DAY;
  rec.override = { id: overrideId++, s, e, act, entry: { s: m0, e: m0 + (e - s), act, place: extra.place || act, ...extra }, ...extra };
  return rec.override;
}

// First free stretch (hobby, wander, social, play or evening at home) in a
// record's schedule for `day` at or after `fromMin`.
export function freeSlot(rec, day, fromMin = 0, len = 90) {
  const sched = day % 7 === rec.restDay ? rec.schedule.rest : rec.schedule.work;
  for (const e of sched) {
    if (e.e <= fromMin) continue;
    if (!['hobby', 'wander', 'social', 'play', 'home'].includes(e.act)) continue;
    if (e.act === 'home' && e.s < 600) continue;
    const s = Math.max(e.s, fromMin);
    if (e.e - s < 30) continue;
    return { s: day * DAY + s, e: day * DAY + Math.min(e.e, s + len) };
  }
  return null;
}

// ------------------------------------------------------------ meals
function payer(L, rec) {
  // Families share: parents pay for their children's food (and grown-ups
  // for their elders) when they can.
  let best = rec;
  for (const o of L.npcs) {
    if (o.home !== rec.home || o === rec || !alive(o) || o.away || o.age === 'child') continue;
    if (o.coins > best.coins) best = o;
  }
  return best;
}

function mealEffects(rec, item, rng) {
  const q = ITEMS[item]?.quality || (RAW_FOOD.includes(item) ? 'raw' : 'plain');
  if (q === 'terrible') {
    rec.mood = clamp(rec.mood - 0.08, 0, 1);
    if (rng.chance(0.3)) {
      rec.hp = Math.max(1, (rec.hp ?? rec.maxHp) - 1);
      rec.sick = true;
    }
  } else if (q === 'acceptable') rec.mood = clamp(rec.mood + 0.02, 0, 1);
  else if (q === 'delightful') {
    rec.mood = clamp(rec.mood + 0.1, 0, 1);
    rec.hp = rec.maxHp;
    rec.sick = false;
  }
  if (rec.ent && !rec.ent.dead) rec.ent.hp = rec.hp ?? rec.ent.hp;
  return q;
}

// Cook raw food at home: the result depends on the cook's skill.
function homeCook(rec, raw, rng) {
  const skill = rec.skills?.cooking ?? 0.2;
  const roll = skill * 0.8 + rng.float(0, 0.45);
  if (roll < 0.25) return 'gruel';
  return raw === 'fish' ? 'cooked_fish' : 'cooked_meat';
}

function takeFood(storeLike, isInv, list) {
  for (const k of list) {
    const n = isInv ? invCount(storeLike, k) : st.count(storeLike, k);
    if (n > 0) {
      if (isInv) invTake(storeLike, k, 1);
      else st.take(storeLike, k, 1);
      return k;
    }
  }
  return null;
}

export function buyMeal(L, rec, rng) {
  const k = kitchenOf(L);
  if (!k) return null;
  const who = payer(L, rec);
  const e = L.econ;
  const hot = dishesOf(L.settlement)[0];
  for (const m of who.coins > 20 ? [hot, ...MEAL_ITEMS, ...SIMPLE_MEALS] : [hot, 'stew', 'cooked_fish', 'cooked_meat', 'gruel', 'feast']) {
    if (!st.count(k.store, m) || forbiddenFood(L.settlement, m)) continue;
    const pr = Math.round(mealPrice(m) * (1 + e.tax * 0.5));
    if (who.coins < pr) continue;
    st.take(k.store, m, 1);
    who.coins -= pr;
    k.till += pr;
    k.earned += pr;
    return m;
  }
  return null;
}

// (Round 148) A few coins short, and going without: if there's food in the
// pots, a child, or anyone who's already missed a meal, is given a plain
// bowl for whatever they have on them. (Half of all who went hungry did so
// with the kitchen full.)
function onTheSlate(L, rec) {
  const k = kitchenOf(L);
  if (!k || (rec.age !== 'child' && !(rec.hungry || 0) && !(rec.missed || 0))) return null;
  const m = ['gruel', 'stew', 'cooked_fish', 'cooked_meat'].find((q) => st.count(k.store, q) > 2 && !forbiddenFood(L.settlement, q));
  if (!m) return null;
  const who = payer(L, rec);
  const pay = Math.max(0, Math.min(who.coins || 0, mealPrice(m)));
  st.take(k.store, m, 1);
  who.coins = (who.coins || 0) - pay;
  k.till += pay;
  k.earned += pay;
  return m;
}

// Staff of a bakery or a kitchen eat from its stock (a perk of the job).
function staffMeal(L, rec) {
  const list = STAFF_FOOD[rec.job];
  const id = rec.work && rec.work.building;
  if (!list || id === null || id === undefined) return null;
  const biz = L.econ.biz[id] || (rec.job !== 'baker' ? kitchenOf(L) : null);
  return biz ? takeFood(biz.store, false, list) : null;
}

// Someone with nothing to eat buys (or is given) part of a fisher's or a
// trapper's catch, and cooks it.
function buyCatch(L, rec) {
  const who = payer(L, rec);
  for (const o of L.npcs) {
    if (o === rec || !alive(o) || o.away || !['fisher', 'trapper'].includes(o.job)) continue;
    const raw = RAW_FOOD.find((k) => invCount(o.inv, k) > 2);
    if (!raw) continue;
    const pr = Math.max(1, price(raw) - 1);
    if (who.coins >= pr) {
      who.coins -= pr;
      o.coins += pr;
      o.earned += pr;
    } else if ((o.personality?.kindness ?? 0.5) < 0.55) continue;
    invTake(o.inv, raw, 1);
    return raw;
  }
  return null;
}

function buyBread(L, rec) {
  const bakery = L.buildings.find((b) => b.type === 'bakery');
  const biz = bakery ? L.econ.biz[bakery.id] : null;
  const who = payer(L, rec);
  if (!biz || !st.count(biz.store, 'bread') || who.coins < 3) return null;
  st.take(biz.store, 'bread', 1);
  who.coins -= 3;
  biz.till += 3;
  biz.earned += 3;
  return 'bread';
}

// Someone sits down to eat: their own food, the family pantry, a meal bought
// from the tavern kitchen (children's meals are paid by their parents), or
// nothing at all.
export function eatMeal(L, rec, place, day, rng, minute = 720) {
  const e = L.econ;
  const pantry = e.pantry[rec.home];
  let item = null;
  let source = null;
  // Two good meals a day is plenty.
  if (rec.fed >= 2) return { day, item: null, q: null, source: 'full', full: true };
  // Breakfast is whatever is in the house; nobody goes to buy food for it.
  const light = minute < 600 && place === 'home';
  const atTavern = place === 'tavern' || (place === 'work' && (rec.job === 'cook' || rec.job === 'innkeeper' || rec.job === 'barkeep'));
  if (atTavern) {
    item = buyMeal(L, rec, rng);
    if (item) source = 'tavern';
  }
  if (!item) {
    item = takeFood(rec.inv, true, [...MEAL_ITEMS, ...PLAIN_FOOD]);
    if (item) source = 'own';
  }
  if (!item) {
    item = staffMeal(L, rec);
    if (item) source = 'work';
  }
  if (!item && pantry) {
    item = takeFood(pantry, false, [...MEAL_ITEMS, ...PLAIN_FOOD]);
    if (item) source = 'pantry';
  }
  // Raw food gets cooked at home.
  if (!item) {
    let raw = takeFood(rec.inv, true, RAW_FOOD);
    if (!raw && pantry) raw = takeFood(pantry, false, RAW_FOOD);
    if (raw) {
      item = homeCook(rec, raw, rng);
      source = 'cooked';
    }
  }
  if (!item && !light) {
    item = buyMeal(L, rec, rng) || buyBread(L, rec);
    if (item) source = 'bought';
  }
  if (!item && !light) {
    const raw = buyCatch(L, rec);
    if (raw) {
      item = homeCook(rec, raw, rng);
      source = 'catch';
    }
  }
  if (!item && !light) {
    item = onTheSlate(L, rec);
    if (item) source = 'bought';
  }
  if (!item && light) return { day, item: null, q: null, source: 'skipped', full: true };
  if (!item) {
    rec.missed = (rec.missed || 0) + 1;
    // Really going without (not just a snack skipped after a good meal)?
    const starving = (rec.hungry || 0) >= 1 || (!rec.fed && rec.missed >= 2);
    rec.lastMeal = { day, item: null, q: null, source: null, starving };
    rec.mood = clamp(rec.mood - 0.04, 0, 1);
    return rec.lastMeal;
  }
  const q = mealEffects(rec, item, rng);
  rec.fed++;
  rec.lastMeal = { day, item, q, source };
  return rec.lastMeal;
}

// ------------------------------------------------------------ foraging
export function forage(L, rec, rng) {
  const s = L.settlement;
  const skill = rec.skills?.hunting ?? 0.2;
  const chance = (0.35 + skill * 0.6) * (rec.age === 'child' ? 0.6 : 1) * (s.biome === 'desert' || s.biome === 'tundra' ? 0.6 : 1);
  if (!rng.chance(chance)) return null;
  let item;
  if ((s.river || s.lake || s.coast) && rng.chance(0.35)) item = 'fish';
  else if (rec.age !== 'child' && rng.chance(0.5)) item = 'raw_meat';
  else item = rng.pick(['berries', 'mushroom', 'berries', 'apple']);
  const n = rng.int(1, 2);
  invAdd(rec.inv, item, n);
  return { item, n };
}

// ------------------------------------------------------------ entries
// Called exactly once per schedule entry (by the active entity when it
// starts the activity, or by the hourly tick for everyone else).
export function entryStart(sim, L, rec, act, day, rng) {
  const done = rec.doneKeys || (rec.doneKeys = []);
  if (done.includes(act.key)) return false;
  done.push(act.key);
  if (done.length > 6) done.shift();
  const e = act.entry;
  if (e.act === 'eat') {
    const r = eatMeal(L, rec, e.place, day, rng, e.s);
    if (sim && rec.ent && !r.full) rec.ent.onMeal(r);
  } else if (e.act === 'forage') {
    const got = forage(L, rec, rng);
    rec.forageResult = got;
    // Children bring what they find home to the pantry.
    if (got && rec.age === 'child' && L.econ.pantry[rec.home]) {
      invTake(rec.inv, got.item, got.n);
      st.add(L.econ.pantry[rec.home], got.item, got.n);
    }
  }
  return true;
}

// ------------------------------------------------------------ production
const INCOME = { miner: 3, lumberjack: 2, laborer: 2, beggar: 0.5, priest: 1, innkeeper: 2, barkeep: 2, noble: 1, miller: 2.5, glassblower: 3, sporewright: 2, pearldiver: 2.5 };
// Trades that live by selling from a shop.
const SELLS = new Set(['tailor', 'carpenter', 'herbalist', 'scholar', 'merchant']);
const GOODS = {
  blacksmith: ['iron_ingot', 'iron_sword', 'stone_pickaxe', 'stone_axe', 'lantern', 'iron_bars', 'iron_helmet', 'chainmail', 'iron_boots'],
  tailor: ['cloth', 'cloth', 'leather', 'rug_red', 'bed', 'linen_shirt', 'wool_trousers', 'leather_tunic'],
  carpenter: ['planks', 'chair', 'stool', 'table', 'chest', 'barrel', 'door'],
  herbalist: ['herb', 'herb', 'mushroom', 'sapling', 'healing_salve'],
  scholar: ['book', 'scroll'],
  miner: ['coal', 'coal', 'iron_ore', 'cobblestone'],
  lumberjack: ['log_oak', 'planks', 'stick'],
};

// An hour's pay for work that isn't sold over a counter.
function earn(L, rec, biz, rng) {
  const base = INCOME[rec.job];
  if (!base) return;
  const sk = rec.skills;
  // (Guild monopolies and apprenticeships: the trades earn more.)
  const T = L.sim && L.sim.tech;
  const guild = T ? (T.has(L.settlement, 'monopolies') ? 1.25 : 1) * (T.has(L.settlement, 'apprenticeships') ? 1.3 : 1) : 1;
  const inc = Math.round(base * rng.float(0.5, 1.5) * (0.6 + (sk.crafting + sk.trading) * 0.4) * Math.max(0.3, L.econ.wealth) * guild);
  if (biz) {
    biz.till += inc;
    biz.earned += inc;
  } else {
    rec.coins += inc;
    rec.earned += inc;
  }
}

function produce(L, rec, rng) {
  const e = L.econ;
  const sk = rec.skills;
  const s = L.settlement;
  const bizId = rec.work && rec.work.building != null ? rec.work.building : null;
  const biz = bizId != null ? e.biz[bizId] : null;
  // Felled timber and hauled stone go to the town's building stores.
  if (rec.job === 'lumberjack' && rng.chance(0.6)) gather(L, 'wood', rng.int(1, 2));
  // (Round 148: sent for whichever the town has less of.)
  else if (rec.job === 'laborer' && rng.chance(0.25)) gather(L, rng.chance(stockOf(L).stone < stockOf(L).wood ? 0.25 : 0.65) ? 'wood' : 'stone', 1);
  switch (rec.job) {
    case 'trapper': {
      const game = s.biome === 'desert' ? 0.5 : s.biome === 'tundra' ? 0.7 : 1;
      if (rng.chance(0.4 * (0.5 + sk.hunting) * game)) invAdd(rec.inv, 'raw_meat', rng.int(1, 3));
      if (rng.chance(0.08)) invAdd(rec.inv, 'leather', 1);
      if (rng.chance(0.05)) invAdd(rec.inv, 'feather', 1);
      return;
    }
    case 'fisher': {
      // (Half as much again for fishers who know the tides: tide charts.)
      const tides = L.sim && L.sim.tech && L.sim.tech.has(L.settlement, 'tide_charts') ? 1.5 : 1;
      if (rng.chance(Math.min(0.95, 0.45 * (0.5 + sk.fishing) * tides))) invAdd(rec.inv, 'fish', rng.int(1, 3));
      return;
    }
    case 'farmer':
      // Moist fields (recent rain, or water carried from the well) yield more.
      // (Watermills: more from the same fields.)
      // (Round 156: blight in the fields: a third of what there'd be.)
      if (rng.chance(0.5 * ((e.blight || 0) > (L.sim ? L.sim.today() : 0) ? 0.33 : 1) * (0.5 + sk.farming) * (e.moist ? 1.5 : 1) * (L.sim && L.sim.tech && L.sim.tech.has(L.settlement, 'mills') ? 1.5 : 1) * (L.sim && L.sim.tech && L.sim.tech.has(L.settlement, 'crop_rotation') ? 1.3 : 1) * (L.sim && L.sim.tech ? 1 + L.sim.tech.fxOf(L.settlement, 'farms') : 1))) invAdd(rec.inv, e.cropFocus && e.crops.includes(e.cropFocus) && rng.chance(0.6) ? e.cropFocus : rng.pick(e.crops), rng.int(1, 3));
      return;
    case 'baker': {
      if (!biz) return;
      if (st.count(biz.store, 'wheat') >= 2) {
        st.take(biz.store, 'wheat', 2);
        st.add(biz.store, 'bread', 2 + (rng.chance(sk.cooking) ? 1 : 0));
      } else if (rng.chance(0.3)) st.add(biz.store, 'bread', 1); // flour from the stores
      // (Round 50) Now and then something of their own from the oven: a
      // pie, a tart, a loaf, of whatever they have in (see cooking.js).
      cookShift(L, rec, biz, rng, 0.2);
      return;
    }
    case 'cook': {
      const k = kitchenOf(L) || biz;
      if (!k) return;
      const pop = L.npcs.length;
      const hot = dishesOf(L.settlement)[0];
      const meals = [...MEAL_ITEMS, hot].reduce((a, m) => a + st.count(k.store, m), 0);
      for (let n = 0; n < 3 && meals + n * 2 < pop * 0.7 + 4; n++) {
        const raw = st.count(k.store, 'raw_meat') ? 'raw_meat' : st.count(k.store, 'fish') ? 'fish' : null;
        const veg = VEG.find((v) => st.count(k.store, v) > 0);
        if (!raw && !veg) break;
        if (raw) st.take(k.store, raw, 1);
        if (veg) st.take(k.store, veg, 1);
        // Skill decides whether the pot turns out terrible, fine or delightful.
        const roll = sk.cooking * 0.75 + rng.float(0, 0.45) + (raw && veg ? 0.08 : 0) - (raw ? 0 : 0.15);
        let meal = roll < 0.38 ? 'gruel' : roll < 0.84 ? (rng.chance(0.45) ? hot : 'stew') : 'feast';
        // (Nothing the faith forbids goes in the pot.)
        if (forbiddenFood(L.settlement, meal)) meal = forbiddenFood(L.settlement, hot) ? 'stew' : hot;
        // A pot of stew feeds several people.
        st.add(k.store, meal, (raw === 'raw_meat' ? 3 : raw ? 2 : 1) + (raw && veg ? 1 : 0));
      }
      // (Round 50) And now and then a dish of the cook's own, of whatever's
      // in: one of their recipes, or something new (see cooking.js).
      cookShift(L, rec, k, rng, 0.35);
      // Raw fish and meat don't keep: whatever the pots don't need is
      // grilled and sold as it is.
      for (const [raw, done] of [['fish', 'cooked_fish'], ['raw_meat', 'cooked_meat']]) {
        const extra = Math.min(3, st.count(k.store, raw) - 4);
        if (extra <= 0 || st.count(k.store, done) >= pop * 0.3 + 4) continue;
        st.take(k.store, raw, extra);
        st.add(k.store, done, extra);
      }
      return;
    }
    case 'miner': {
      // Out at the rock face: stone, coal and ore (a little gold if lucky),
      // and blocks of stone for the town's builders.
      // (Deep mines: half as much again, and more gems.)
      const deep = L.sim && L.sim.tech && L.sim.tech.has(L.settlement, 'mining');
      if (rng.chance(deep ? 0.75 : 0.5)) gather(L, 'stone', 1);
      if (rng.chance(0.55 * (0.6 + (sk.building || 0.3)) * (deep ? 1.5 : 1))) {
        const ore = rng.weighted([['cobblestone', 3], ['coal', 3], ['iron_ore', 2.5], ['gold_ore', 0.3]]);
        invAdd(rec.inv, ore, rng.int(1, 2));
      }
      // Now and then a rough gem turns up in the rock (kept for a jeweller).
      if (rng.chance(deep ? 0.06 : 0.03)) invAdd(rec.inv, 'gem', 1);
      // Too much rubble to carry: leave it.
      const rubble = invCount(rec.inv, 'cobblestone');
      if (rubble > 16) invTake(rec.inv, 'cobblestone', rubble - 16);
      return;
    }
    case 'blacksmith': {
      // Iron ore and coal make ingots and tools; without them the forge idles.
      // (With iron cheap they turn to arms and armour, which sell dear;
      // with none, to mending and stone tools, which need little.)
      // (Kavorent scrap first, if anyone's brought some: it takes a long
      // heat, but there's good iron in it, and plenty.)
      if (biz && st.count(biz.store, 'kav_scrap') >= 1 && rng.chance(0.5)) {
        st.take(biz.store, 'kav_scrap', 1);
        st.add(biz.store, 'iron_ingot', 2);
      } else if (biz && st.count(biz.store, 'iron_ore') >= 1) {
        st.take(biz.store, 'iron_ore', 1);
        if (st.count(biz.store, 'coal')) st.take(biz.store, 'coal', 1);
        // (Stock for the shelves: the money comes when somebody buys it.)
        const arms = e.smithMode === 'arms' && rng.chance(0.6);
        st.add(biz.store, arms ? rng.pick(['iron_sword', 'spear', 'mace', 'iron_shield', 'iron_helmet', 'chainmail']) : rng.chance(0.6) ? 'iron_ingot' : rng.pick(GOODS.blacksmith), 1);
      } else if (biz && e.smithMode === 'mend' && rng.chance(0.4)) st.add(biz.store, rng.pick(['stone_axe', 'stone_pickaxe', 'stone_sword', 'hoe']), 1);
      return;
    }
    case 'guard': case 'mayor': case 'child': case 'retired':
      return;
    // The islands' own trades: a day's grinding, blowing, growing and diving
    // for their shelves (twice the work where the realm knows how).
    case 'miller': case 'glassblower': case 'sporewright': case 'pearldiver': {
      // (Round 135: the better the hand, the more comes of the day.)
      if (biz && rng.chance(0.25 * (0.6 + (sk.crafting ?? 0.5) * 0.8))) for (const item of tradeOutput(L, rec.job, rng)) if (ITEMS[item] && st.count(biz.store, item) < 6) st.add(biz.store, item, 1);
      else if (!biz && rng.chance(0.1)) invAdd(rec.inv, rng.pick(TRADE_GOODS[rec.job]), 1);
      // (And what the town pays for it: flour for the ovens, glass for the
      // windows, caps for the pot, pearls for the dealers.)
      earn(L, rec, biz, rng);
      return;
    }
    default: {
      // Shopkeepers and craftsmen make and stock their goods; they earn what
      // they sell (see shops.js). Others are paid for their work.
      if (SELLS.has(rec.job)) {
        if (!biz && rec.job === 'merchant') restockStall(rec, rng);
        const g = GOODS[rec.job] || STOCK[traderOf(rec)] || [];
        // (Round 135: a skilled maker turns out more.)
        if (biz && g.length && rng.chance(0.25 * (0.6 + (sk.crafting ?? 0.5) * 0.8))) {
          const item = rng.pick(g);
          if (ITEMS[item] && st.count(biz.store, item) < 6) st.add(biz.store, item, 1);
        }
        return;
      }
      if (!INCOME[rec.job]) return;
      earn(L, rec, biz, rng);
      const g = GOODS[rec.job];
      if (g && rng.chance(0.15)) {
        const item = rng.pick(g);
        if (biz) st.add(biz.store, item, 1);
        else invAdd(rec.inv, item, 1);
      }
    }
  }
}

// ------------------------------------------------------------ market
// Producers sell surplus food to the tavern kitchen and the bakery.
function market(L, rng) {
  const e = L.econ;
  const k = kitchenOf(L);
  const bakery = L.buildings.find((b) => b.type === 'bakery');
  const bb = bakery ? e.biz[bakery.id] : null;
  const pop = L.npcs.length;
  for (const rec of L.npcs) {
    if (!alive(rec) || rec.away || !rec.inv.length) continue;
    if (!['trapper', 'fisher', 'farmer', 'miner'].includes(rec.job) && !rec.forageResult) continue;
    for (const it of [...rec.inv]) {
      let buyer = null;
      // The smithy buys ore and coal to work.
      if (['iron_ore', 'coal', 'gold_ore'].includes(it.item)) {
        const smithy = L.buildings.find((b) => b.type === 'smithy' && e.biz[b.id]);
        if (smithy && st.count(e.biz[smithy.id].store, it.item) < 10) buyer = e.biz[smithy.id];
      }
      if (k && (RAW_FOOD.includes(it.item) || VEG.includes(it.item))) {
        const have = st.count(k.store, 'raw_meat') + st.count(k.store, 'fish') + VEG.reduce((n, v) => n + st.count(k.store, v), 0);
        const meals = MEAL_ITEMS.reduce((a, m) => a + st.count(k.store, m), 0);
        if (have < 6 + pop / 10 && meals < pop * 0.8 + 6 && !(it.item === 'wheat' && st.count(k.store, 'wheat') >= 4)) buyer = k;
      }
      if (!buyer && bb && it.item === 'wheat' && st.count(bb.store, 'wheat') < 8) buyer = bb;
      if (!buyer) continue;
      // Keep one for the family table.
      const sell = Math.max(0, it.count - 1);
      for (let i = 0; i < sell; i++) {
        const pr = price(it.item);
        let pay = buyer.till >= pr ? buyer : null;
        if (!pay) break;
        pay.till -= pr;
        rec.coins += pr;
        rec.earned += pr;
        invTake(rec.inv, it.item, 1);
        st.add(buyer.store, it.item, 1);
      }
    }
  }
}

// Households top up their pantries in the morning.
function shopForPantries(L, rng) {
  const e = L.econ;
  for (const b of L.buildings) {
    const pan = e.pantry[b.id];
    if (!pan || !b.household) continue;
    const members = L.npcs.filter((r) => r.home === b.id && alive(r));
    if (!members.length) continue;
    const food = st.total(pan);
    if (food >= members.length) continue;
    const buyer = members.filter((r) => r.age !== 'child').sort((a, c) => c.coins - a.coins)[0];
    if (!buyer) continue;
    const sellers = L.npcs.filter((r) => alive(r) && !r.away && r.home !== b.id && r.inv.length && ['farmer', 'fisher', 'trapper'].includes(r.job));
    for (let i = food; i < members.length * 2; i++) {
      let got = null;
      // Straight from a farmer, fisher or trapper...
      for (const sl of sellers) {
        const it = sl.inv.find((q) => q.count > 1 && (VEG.includes(q.item) || RAW_FOOD.includes(q.item)));
        if (!it || buyer.coins < price(it.item)) continue;
        buyer.coins -= price(it.item);
        sl.coins += price(it.item);
        sl.earned += price(it.item);
        invTake(sl.inv, it.item, 1);
        got = it.item;
        break;
      }
      // ...or bread from the bakery, or a pot of stew from the tavern.
      if (!got) got = buyBread(L, buyer) || (buyer.coins > 12 ? buyMeal(L, buyer, rng) : null);
      if (!got) break;
      st.add(pan, got, 1);
    }
  }
}

// Shops restock the goods they deal in from outside suppliers; the kitchen
// and the bakery also buy food from the farms around town (dearer than what
// local trappers, fishers and farmers sell).
function restock(L, rng) {
  const e = L.econ;
  const pop = L.npcs.filter(alive).length;
  const k = kitchenOf(L);
  if (k) {
    const raw = st.count(k.store, 'raw_meat') + st.count(k.store, 'fish') + VEG.reduce((n, v) => n + st.count(k.store, v), 0);
    const meals = MEAL_ITEMS.reduce((a, m) => a + st.count(k.store, m), 0);
    for (let i = raw; i < pop / 3 && meals < pop; i++) {
      const item = rng.pick(['raw_meat', 'carrot', 'cabbage', 'raw_meat', 'fish']);
      const cost = Math.round(price(item) * 1.4);
      if (k.till < cost + 10) break;
      k.till -= cost;
      st.add(k.store, item, 1);
    }
  }
  // The town looks after elders and others with no income: enough for
  // two meals a day.
  for (const r of L.npcs) {
    if (!alive(r) || r.away || r.age === 'child' || (r.job !== 'retired' && r.job !== 'beggar') || r.coins >= 11) continue;
    const give = Math.min(11 - r.coins, e.treasury - 10);
    if (give <= 0) break;
    e.treasury -= give;
    r.coins += give;
  }
  const bakery = L.buildings.find((b) => b.type === 'bakery');
  const bb = bakery ? e.biz[bakery.id] : null;
  if (bb) {
    for (let i = st.count(bb.store, 'wheat'); i < 8; i++) {
      if (bb.till < 12) break;
      bb.till -= 3;
      st.add(bb.store, 'wheat', 1);
    }
  }
  // What's piled up beyond what they can use goes to passing traders,
  // a third of the surplus a day (so they'll buy it again in time).
  const cleared = new Set();
  for (const rec of L.npcs) {
    if (!alive(rec)) continue;
    const t = traderOf(rec);
    if (!t) continue;
    const b = rec.work && rec.work.building != null ? e.biz[rec.work.building] : null;
    const store = b ? b.store : rec.stall;
    if (!store || cleared.has(store)) continue;
    cleared.add(store);
    for (const [k, n] of Object.entries(store)) {
      if (n <= GLUT_FREE + 1 || (ESSENTIAL[t] || []).includes(k) || (STOCK[t] || []).includes(k)) continue;
      const off = Math.ceil((n - GLUT_FREE - 1) / 3);
      st.take(store, k, off);
      const got = Math.round(price(k) * 0.4 * off);
      if (b) b.till += got;
      else rec.coins += got;
    }
  }
  for (const rec of L.npcs) {
    if (!alive(rec)) continue;
    const t = traderOf(rec);
    if (!t || t === 'cook' || t === 'inn' || t === 'trapper' || t === 'fisher' || t === 'farmer') continue;
    const b = rec.work && rec.work.building != null ? e.biz[rec.work.building] : null;
    if (!b) continue;
    for (const k of stockFor(L, t)) {
      if (!ITEMS[k] || st.count(b.store, k) >= 2 || !rng.chance(0.35)) continue;
      const cost = Math.max(1, Math.round(price(k) * 0.4));
      // (Keeping enough back for the wages.)
      if (b.till < cost + 25) break;
      b.till -= cost;
      st.add(b.store, k, 1);
    }
  }
}

// ------------------------------------------------------------ daily
// Each morning the catch comes home: fishers and trappers put what they
// haven't sold in the family pantry, and someone in the house cooks the raw
// fish and meat for the day (what's been lying about too long goes off).
function homeKitchens(L, rng) {
  const e = L.econ;
  for (const b of L.buildings) {
    const pan = e.pantry[b.id];
    if (!pan) continue;
    const members = L.npcs.filter((r) => r.home === b.id && alive(r) && !r.away && !r.migrated);
    if (!members.length) continue;
    for (const r of members) {
      for (const raw of RAW_FOOD) {
        const extra = invCount(r.inv, raw) - 2;
        if (extra > 0) {
          invTake(r.inv, raw, extra);
          st.add(pan, raw, extra);
        }
      }
    }
    const cook = members.reduce((best, r) => ((r.skills?.cooking ?? 0.2) > (best.skills?.cooking ?? 0.2) ? r : best), members[0]);
    let n = members.length * 2;
    for (const raw of RAW_FOOD) {
      while (n > 0 && st.count(pan, raw) > 0) {
        st.take(pan, raw, 1);
        st.add(pan, homeCook(cook, raw, rng), 1);
        n--;
      }
      // More than the family could ever eat spoils.
      const keep = members.length * 3;
      if (st.count(pan, raw) > keep) st.take(pan, raw, st.count(pan, raw) - keep);
    }
    for (const done of ['cooked_fish', 'cooked_meat', 'gruel']) {
      const keep = members.length * 4;
      if (st.count(pan, done) > keep) st.take(pan, done, st.count(pan, done) - keep);
    }
  }
}

function dailyNeeds(sim, L, day, rng) {
  homeKitchens(L, rng);
  for (const rec of L.npcs) {
    if (!alive(rec)) continue;
    if (rec.fed === 0 && !rec.away) rec.hungry++;
    else rec.hungry = 0;
    rec.fed = 0;
    rec.missed = 0;
    rec.earnedY = rec.earned;
    rec.earned = 0;
    rec.forageResult = null;
    if (rec.hungry >= 2) {
      rec.hp = Math.max(1, (rec.hp ?? rec.maxHp) - 2);
      rec.mood = clamp(rec.mood - 0.12, 0, 1);
    } else if (!rec.sick) rec.hp = Math.min(rec.maxHp, (rec.hp ?? rec.maxHp) + 3);
    if (rec.ent && !rec.ent.dead) rec.ent.hp = rec.hp;
    rec.sick = false;
    // Mood drifts back toward normal.
    rec.mood += (0.55 - rec.mood) * 0.15;
    if (rec.away || rec.hungry < 1) continue;
    // Wheat in the pantry can be baked into bread at home.
    const pan = rec.home !== null && rec.home !== undefined ? L.econ.pantry[rec.home] : null;
    if (pan && st.count(pan, 'wheat') >= 2) {
      st.take(pan, 'wheat', 2);
      rec.fed = 1;
      rec.hungry = 0;
      continue;
    }
    // Hungry: go out and catch something. Parents who can't afford food go
    // themselves, and send the older children out too.
    if (rec.age === 'child') {
      const parents = rec.parents.map((i) => L.npcs[i]).filter((p) => p && alive(p) && !p.away);
      // Money's no use when the kitchen's bare: after two hungry days the
      // family goes out for food anyway.
      const canPay = parents.some((p) => p.coins >= 4);
      if (canPay && rec.hungry < 2) continue;
      for (const p of parents) {
        if (p.override && p.override.e > day * DAY) continue;
        const slot = freeSlot(p, day, 600, 120);
        if (slot) setOverride(p, slot.s, slot.e, 'forage', { forFamily: true });
      }
      if (!parents.length || rng.chance(0.5)) {
        const slot = freeSlot(rec, day, 780, 90);
        if (slot) setOverride(rec, slot.s, slot.e, 'forage');
      }
    } else if (rec.coins < 5 || !kitchenOf(L) || rec.hungry >= 2) {
      const slot = freeSlot(rec, day, 600, 120);
      if (slot && !(rec.override && rec.override.e > day * DAY)) setOverride(rec, slot.s, slot.e, 'forage');
    }
  }
  for (const b of Object.values(L.econ.biz)) {
    b.earnedY = b.earned;
    b.earned = 0;
  }
  if (sim) sim.dailySocial(L, day, rng);
}

// Each morning the tax collector takes the town's share of yesterday's
// earnings. Fractions of a coin carry over (so even small earners pay, and
// a higher rate really does bring in more); what can't be paid is owed.
function collectTaxes(L, day) {
  mendEcon(L);
  const e = L.econ;
  let total = 0;
  const take = (o, earned, purse) => {
    o.taxDue = Math.min(50, (o.taxDue || 0) + Math.max(0, earned) * e.tax);
    const t = Math.min(purse, Math.floor(o.taxDue));
    o.taxDue -= t;
    return t;
  };
  for (const rec of L.npcs) {
    if (!alive(rec) || rec.age === 'child' || rec.away) continue;
    const t = take(rec, rec.earnedY, rec.coins);
    rec.coins -= t;
    rec.taxPaid = t;
    total += t;
  }
  for (const b of Object.values(e.biz)) {
    const t = take(b, b.earnedY, b.till);
    b.till -= t;
    total += t;
  }
  // (Bookkeeping: nothing slips through the ledgers.)
  if (L.sim && L.sim.tech && L.sim.tech.has(L.settlement, 'bookkeeping')) total = Math.round(total * 1.2);
  // (Round 68: a far people's own ways with tax: see sim/fartech.js.)
  if (L.sim && L.sim.tech) total = Math.round(total * (1 + L.sim.tech.fxOf(L.settlement, 'tax')));
  // (Round 121: a shrewd treasurer, named by a town's governor.)
  if (e.taxBoost && e.taxBoost !== 1) total = Math.round(total * e.taxBoost);
  e.treasury += total;
  e.taxY = total;
  e.taxDay = day;
}

// Evening: businesses share profits with their workers and the treasury
// pays the guards and the mayor.
function payWages(L, day) {
  const e = L.econ;
  const pop = L.npcs.filter(alive).length;
  for (const [id, b] of Object.entries(e.biz)) {
    const workers = L.npcs.filter((r) => alive(r) && !r.away && r.work && r.work.building === +id);
    if (!workers.length) continue;
    const float = Math.min(20, 8 + Math.round(pop / 6));
    const pay = Math.max(0, b.till - float);
    if (!pay) continue;
    const each = Math.floor(pay / workers.length);
    for (const w of workers) {
      w.coins += each;
      w.earned += each;
    }
    b.till -= each * workers.length;
  }
  let owed = 0;
  // The town pays its guards, mayor, priest and builders.
  const staff = L.npcs.filter((r) => alive(r) && !r.away && (r.job === 'guard' || r.job === 'mayor' || r.job === 'priest' || r.job === 'builder'));
  // (Round 121: the watch's pay as a governor sets it.)
  const gw = e.guardWage ?? 5;
  for (const r of staff) owed += r.job === 'guard' ? gw : r.job === 'mayor' ? 8 : r.job === 'builder' ? 4 : 3;
  if (e.treasury >= owed) {
    e.treasury -= owed;
    for (const r of staff) {
      const wage = r.job === 'guard' ? gw : r.job === 'mayor' ? 8 : r.job === 'builder' ? 4 : 3;
      r.coins += wage;
      r.earned += wage;
    }
    e.unpaid = 0;
  } else {
    e.unpaid++;
    for (const r of staff) r.mood = clamp(r.mood - 0.1, 0, 1);
    if (e.unpaid === 1) ledger(L, day, 'The treasury could not pay the guards today.');
  }
  guardSupplies(L);
}

// (Round 50) A cook's own cooking, an hour at work: a dish now and then
// (never more than a few of them on sale at once), and a run round the
// town's farmers, fishers and traders for what the kitchen's short of.
function cookShift(L, rec, k, rng, chance) {
  if (!k || !k.store) return;
  const f = () => rng.float(0, 1);
  if (rng.chance(0.12)) {
    const sellers = Object.values(L.econ.biz || {}).filter((b) => b && b !== k && b.store);
    marketRun(k, sellers, f);
  }
  const onSale = Object.keys(k.store).filter((q) => q.startsWith('dish~')).reduce((n, q) => n + k.store[q], 0);
  if (onSale < 4 && rng.chance(chance)) npcCook(rec, k.store, f);
  // (Round 51) And now and then one of their recipes copied out, for sale
  // (two at most on the counter).
  const scrolls = Object.keys(k.store).filter((q) => q.startsWith('recipe~') && k.store[q] > 0).length;
  if ((rec.recipes || []).length && scrolls < 2 && rng.chance(chance * 0.08)) {
    const r = rng.pick(rec.recipes);
    if (r && r.key && !k.store[`recipe~${r.key}`]) k.store[`recipe~${r.key}`] = 1;
  }
}

// (Round 50) The watch keep something by them to patch themselves up: each
// guard buys a healing salve or two, while they've the coin, from whoever
// in town has them (the herbalist, a trader's stall). They drink one when
// they've fallen back hurt (see NPC.fight).
export const GUARD_SUPPLY = ['healing_salve'];
export function guardSupplies(L) {
  const e = L.econ;
  const sellers = Object.values(e.biz || {}).filter((b) => b && b.store && GUARD_SUPPLY.some((k) => st.count(b.store, k) > 0));
  if (!sellers.length) return 0;
  let bought = 0;
  for (const r of L.npcs) {
    if (!alive(r) || r.away || r.job !== 'guard') continue;
    r.inv ||= [];
    for (let i = GUARD_SUPPLY.reduce((n, k) => n + invCount(r.inv, k), 0); i < 2; i++) {
      const b = sellers.find((q) => GUARD_SUPPLY.some((k) => st.count(q.store, k) > 0));
      const k = b && GUARD_SUPPLY.find((q) => st.count(b.store, q) > 0);
      if (!k) return bought;
      const pr = Math.max(1, Math.round(price(k) * 0.9));
      if ((r.coins || 0) < pr + 4) break;
      st.take(b.store, k, 1);
      b.till = (b.till || 0) + pr;
      r.coins -= pr;
      invAdd(r.inv, k, 1);
      bought++;
    }
  }
  return bought;
}

// The mayor looks over the books: taxes, relief for the hungry, laws.
// (Round 121: a town a player governs holds its council's sitting instead:
// see office.js.)
function mayorReview(sim, L, day, rng) {
  if (sim && sim.office && sim.office.daily(L, day, rng)) {
    if (sim.events.rites) sim.events.rites(L, day);
    sim.dailyCivic(L, day, rng);
    return;
  }
  const e = L.econ;
  const s = L.settlement;
  const m = mayorOf(L);
  const who = m ? `${s.type === 'village' ? 'Elder' : 'Mayor'} ${m.name.last}` : 'The council';
  const living = L.npcs.filter(alive);
  const pop = living.length + (sim ? sim.playerCount(s.id) : 0);
  const guards = living.filter((r) => r.job === 'guard').length + (sim ? sim.playerGuard(s.id) : 0);
  const reserve = pop * 8 + guards * 15;
  if (e.treasury < reserve && e.tax < 0.3) {
    e.tax = Math.round(Math.min(0.3, e.tax + 0.02) * 100) / 100;
    ledger(L, day, `${who} raised taxes to ${Math.round(e.tax * 100)}%: the coffers are thin.`);
  } else if (e.treasury > pop * 35 && e.tax > 0.04 && e.tax - 0.02 >= (sim && sim.realms ? sim.realms.taxFloor(s) : 0) - 1e-9) {
    e.tax = Math.round(Math.max(0.02, e.tax - 0.02) * 100) / 100;
    ledger(L, day, `${who} lowered taxes to ${Math.round(e.tax * 100)}%.`);
  }
  // Bread for the hungry: when many go without, or anyone has for two days.
  const hungry = living.filter((r) => r.hungry >= 1 && !r.away);
  if ((hungry.length >= Math.max(2, pop * 0.12) || hungry.some((r) => r.hungry >= 2)) && e.treasury > 25) {
    let spent = 0;
    let fed = 0;
    const k = kitchenOf(L);
    for (const r of hungry) {
      if (e.treasury < 4) break;
      // A hot meal from the tavern if there is one (bread from passing
      // traders if not), put in their own hands for their next meal...
      const meal = (k && ['stew', 'gruel', 'cooked_fish', 'cooked_meat'].find((m) => st.take(k.store, m, 1))) || 'bread';
      invAdd(r.inv, meal, 1);
      // ...and the one who's gone longest without eats it straight away.
      if (r.hungry >= 2) {
        invTake(r.inv, meal, 1);
        r.fed = Math.max(r.fed || 0, 1);
        r.hungry = 1;
      }
      e.treasury -= 4;
      if (k && meal !== 'bread') k.till += 4;
      spent += 4;
      fed++;
    }
    e.feeding = { day, fed, spent };
    if (spent) ledger(L, day, `${who} paid ¤${spent} to feed ${fed} hungry ${fed === 1 ? 'person' : 'folk'}.`);
  }
  // A kitchen with no money to buy ingredients gets a small grant.
  const k = kitchenOf(L);
  if (k && k.till < 10 && e.treasury > 60) {
    k.till += 20;
    e.treasury -= 20;
  }
  const r = e.recent;
  if (r.thefts >= 2 && e.fineScale < 1.6) {
    e.fineScale = Math.round(e.fineScale * 1.25 * 100) / 100;
    ledger(L, day, `${who} raised fines after a spate of thefts.`);
    r.thefts = 0;
  }
  // The town's laws: what people want, and what's been going on.
  reviewLaws(L, day, who);
  if (r.calm >= 6 && e.fineScale > 1) {
    e.fineScale = Math.max(1, Math.round(e.fineScale * 0.85 * 100) / 100);
    ledger(L, day, `${who} eased fines: the streets have been calm.`);
    r.calm = 0;
  }
  r.calm++;
  // Money to spare: a feast day, two days on (the cheer comes from going).
  if (e.treasury > pop * 50 && day - e.festival > 5 && rng.chance(0.35) && !(sim && sim.events.upcoming(L).length)) {
    const spend = Math.round(e.treasury * 0.15);
    e.treasury -= spend;
    e.festival = day;
    if (sim) sim.events.feast(L, day, spend);
    else {
      for (const rec of living) rec.mood = clamp(rec.mood + 0.12, 0, 1);
      ledger(L, day, `A feast day was held in the square (¤${spend} from the treasury).`);
    }
  }
  // The island's own rite, when its day comes round.
  if (sim && sim.events.rites) sim.events.rites(L, day);
  if (sim) sim.dailyCivic(L, day, rng);
}

// ------------------------------------------------------------ merchants
function tradeGoodsFor(L, rng) {
  const s = L.settlement;
  const out = [];
  if (s.coast || s.river || s.lake) out.push('fish', 'cooked_fish');
  if (s.nearMountain) out.push('iron_ore', 'coal', 'iron_ingot');
  if (['forest', 'taiga', 'jungle'].includes(s.biome)) out.push('planks', 'log_oak', 'leather');
  if (L.fields.length) out.push('wheat', 'bread', 'carrot');
  if (s.biome === 'desert') out.push('glass', 'sandstone');
  out.push('cloth', 'string', 'torch', 'apple', 'herb', 'lantern', 'book');
  return rng.shuffle(out);
}

// Goods a traveling merchant carries: bought from local businesses where
// possible, topped up with the region's specialties.
export function packGoods(L, rec, rng) {
  const e = L.econ;
  const goods = {};
  const T = tierOf(rec);
  let budget = Math.round(rec.coins * (T ? T.share : 0.6));
  for (const b of Object.values(e.biz)) {
    for (const [k, n] of Object.entries(b.store)) {
      if (MEAL_ITEMS.includes(k) || n < 2 || budget < price(k)) continue;
      st.take(b.store, k, 1);
      st.add(goods, k, 1);
      b.till += price(k);
      budget -= price(k);
      rec.coins -= price(k);
    }
  }
  for (const k of tradeGoodsFor(L, rng).slice(0, 5)) if (ITEMS[k]) st.add(goods, k, rng.int(1, 4));
  // A higher standing buys better wares to carry.
  if (T) for (const [k, n] of Object.entries(tierGoods(rec.tier, rng))) st.add(goods, k, n);
  return goods;
}

function merchants(sim, L, h, day, hod, rng) {
  if (!sim) return;
  for (const rec of L.npcs) {
    if (rec.errand && h >= rec.errand.ret && sim.diplomacy) sim.diplomacy.courierHome(L, rec, day);
    if (!rec.traveler || !alive(rec)) continue;
    const t = rec.trip || (rec.trip = { phase: 'home', since: day - 1 });
    const keen = sim.diplomacy ? Object.values(L.econ.relations || {}).reduce((m, r) => Math.max(m, r.trade || 0), 0) : 0;
    if (t.phase === 'home' && hod === 8 && day - t.since >= (keen >= 2 ? 1 : 2) && rng.chance(0.5 + keen * 0.1)) sim.departMerchant(L, rec, h, day, rng);
    else if (t.phase === 'away' && h >= t.ret) sim.returnMerchant(L, rec, day);
  }
  sim.merchantVisits(L, h, rng);
}

// ------------------------------------------------------------ deaths
// Lives run much faster than in the real world: a child grows up in a few
// weeks, a grown-up works for a few months before growing old, and old age
// lasts a few weeks (the longer it's been, the likelier each night is the
// last).
export const CHILDHOOD = 24;
export const ADULTHOOD = 96;
export function oldAgeRisk(rec, day) {
  if (rec.age !== 'elder') return 0;
  const years = Math.max(0, day - (rec.elderSince ?? day));
  // (Round 150: those who rule have the best of care, and reign the longer
  // for it. Round 155: a good deal longer: see reignSpan.)
  return Math.min(0.3, 0.008 + 0.003 * years) * (rec.ruler !== undefined ? 0.1 : 1);
}

// (Round 155) How long someone will rule, if nobody cuts it short: the best
// part of a lifetime. (A ruler died of old age somewhere every week, and
// every one of them was a great story: nobody had time to care.) `old`:
// they were ruling before anyone was counting, so some of it's behind them.
export function reignSpan(rec, day, old = false) {
  const h = hash4(rec.idx, day, 0x4e16, 5) % 1000;
  return old ? 20 + Math.floor(h * 0.24) : 150 + Math.floor(h * 0.13);
}

// (Round 150) A ruler's end is seen coming: some days of failing first, the
// whole realm watching (see saga/motifs/succession.js). Not that
// night, but in five to eight days (it can be put off a little: see the
// succession's healer). What they die of today, if anything.
function rulerFails(sim, L, rec, day, cause) {
  if (rec.failing === undefined) {
    const civ = L.settlement.civ;
    const R = civ && sim.realms.realm(civ);
    if (!R || R.head || !sim.saga) return cause;
    rec.failing = day + 5 + (hash4(rec.idx, day, 0xfa11) % 4);
    sim.saga.emit('ruler_failing', { civ: civ.id, sid: L.settlement.id, idx: rec.idx, until: rec.failing });
    return null;
  }
  return day >= rec.failing ? 'old age' : cause === 'old age' ? null : cause;
}

function mortality(sim, L, day, rng) {
  if (!sim) return;
  for (const rec of L.npcs) {
    if (!alive(rec) || rec.away) continue;
    let cause = null;
    // (Round 155) A ruler wants for neither bread nor a physician, and
    // doesn't check traps: only age has them, and only when it's their time.
    if (rec.ruler !== undefined) {
      if (rec.reign === undefined) rec.reign = day + reignSpan(rec, day, true);
      if (rec.failing !== undefined || (day >= rec.reign && !rec.visitor)) cause = rulerFails(sim, L, rec, day, 'old age');
      if (cause) sim.recordDeath(L, rec, cause, null, day);
      continue;
    }
    if (rec.age === 'elder' && !rec.visitor && rng.chance(oldAgeRisk(rec, day))) cause = 'old age';
    else if (rec.job === 'trapper' && rng.chance(0.0006)) cause = 'a hunting accident';
    else if (rec.hungry >= 5 && rng.chance(0.15)) cause = 'starvation';
    else if (rec.hp <= 1 && rec.sick && rng.chance(0.05)) cause = 'illness';
    if (cause) sim.recordDeath(L, rec, cause, null, day);
  }
}

// ------------------------------------------------------------ tick
export function tickHour(sim, L, h) {
  const s = L.settlement;
  const day = Math.floor(h / DAY);
  const hm = h - day * DAY;
  const hod = Math.floor(hm / 60);
  const rng = new RNG(hash4(s.seed, day, hod, 0x71c));
  const sky = sim && sim.game ? townWeather(sim.game.seed, s, h + 30) : 'clear';
  const active = sim && sim.game && sim.game.active && sim.game.active.has(s.id);
  for (const rec of L.npcs) {
    if (!alive(rec) || rec.away) continue;
    // Out in the rain? Some would rather be at home (people in a town you're
    // in decide for themselves, on the spot).
    if (!active && sky !== 'clear') weatherBreak(rec, sky, day, hm + 30);
    // Schedule entries starting within this hour (active entities usually
    // handled these already, which the done-keys make harmless).
    const rest = day % 7 === rec.restDay;
    const sched = rest ? rec.schedule.rest : rec.schedule.work;
    const o = rec.override;
    for (let i = 0; i < sched.length; i++) {
      const en = sched[i];
      if (en.s < hm || en.s >= hm + 60) continue;
      if (o && h + (en.s - hm) >= o.s && h + (en.s - hm) < o.e && !(o.allowMeals && en.act === 'eat')) continue;
      entryStart(sim, L, rec, { entry: en, index: i, key: `${day}:${rest ? 'r' : 'w'}${i}` }, day, rng);
    }
    if (o && o.s >= h && o.s < h + 60) entryStart(sim, L, rec, { entry: o.entry, index: -1, key: `o${o.id}` }, day, rng);
    // Off to the shops: where nobody's watching, it's bought when they go.
    if (o && o.act === 'shop' && h + 60 > o.s && (!active || !rec.ent || rec.ent.dead)) {
      buyAt(L, rec, o, day);
      rec.override = null;
    }
    const mid = activityFor(rec, day, hm + 30);
    // (Round 135) Grief, fear and strain take some hours from the work; each
    // hour worked, they get a little better at it (see mind/mind.js).
    if (mid.entry.act === 'work' && (!sim || !sim.mind || sim.mind.canWork(rec, h))) {
      produce(L, rec, rng);
      if (sim && sim.mind) sim.mind.worked(L, rec);
    }
  }
  if (hod >= 7 && hod <= 20) market(L, rng);
  if (hod === 5) {
    // Are the fields moist today? Rain in the last day, or a well to water from.
    if (sim && sim.game) L.econ.moist = rainedRecently(sim.game.seed, s, h, 24) || !!(L.wells && L.wells.length);
    dailyNeeds(sim, L, day, rng);
  }
  if (hod === 6) restock(L, rng);
  if (hod === 7) {
    shopForPantries(L, rng);
    planShopping(sim, L, day);
  }
  if (hod === 8) {
    collectTaxes(L, day);
    // (and the realm's share goes to the capital)
    if (sim && sim.realms) sim.realms.tribute(L, day);
  }
  if (hod === 10) mayorReview(sim, L, day, rng);
  if (hod === 18) payWages(L, day);
  if (hod === 3) mortality(sim, L, day, rng);
  merchants(sim, L, h, day, hod, rng);
  if (sim) sim.hourly(L, h, day, hod, rng);
}

// Bring a settlement's books up to `abs` (absolute game minutes).
// (`wait`: a town you're in, its day of business still being worked
// through a little each frame: its hours wait for it, rather than it all
// being done there and then. See Sim.dailyCivic.)
// (Round 134: `ms`, how long it may take: an hour at least, then no more
// once that's up, the rest left for the next time; see Sim.backgroundTick.)
export function simulateTo(sim, L, abs, wait = false, ms = Infinity) {
  const e = L.econ;
  // A settlement's story starts on the first morning of the world.
  if (e.lastAbs === null) e.lastAbs = Math.floor(Math.min(abs - 60, DAY + 360) / 60) * 60;
  if (abs - e.lastAbs > MAX_CATCHUP) e.lastAbs = Math.floor((abs - MAX_CATCHUP) / 60) * 60;
  // (Its day of business, if it's still being worked through, first: see
  // Sim.civicTick.)
  if (sim && sim.civicJob && sim.civicJob.L === L) sim.civicTick();
  if (sim && sim.hereJob && sim.hereJob.L === L) {
    if (wait) return 0;
    sim.civicTick(Infinity, 'hereJob');
  }
  let n = 0;
  const t0 = ms < Infinity ? performance.now() : 0;
  while (e.lastAbs + 60 <= abs) {
    tickHour(sim, L, e.lastAbs);
    e.lastAbs += 60;
    n++;
    if (ms < Infinity && performance.now() - t0 > ms) break;
    // (A far town's day of business, left for the frames to come: the
    // rest of its time waits for it.)
    if (sim && ((sim.civicJob && sim.civicJob.L === L) || (sim.hereJob && sim.hereJob.L === L))) break;
  }
  return n;
}

// A synthetic traveling merchant from another settlement (random event).
export function makeVisitor(from, rng, h, goods) {
  const style = from.style;
  const fam = familyName(rng, style);
  const tier = rollTier(rng.int(0, 99));
  for (const [k, n] of Object.entries(tierGoods(tier, rng))) st.add(goods, k, n);
  return {
    tier,
    from: from.id,
    fromName: from.name,
    name: personName(rng, style, fam),
    style,
    goods,
    arrive: h,
    leave: h + rng.int(5, 9) * 60,
    coins: Math.round(MERCHANT_TIERS[tier].coins * rng.float(0.4, 0.8)),
    traded: false,
    earned: 0,
    id: `v${hash4(from.id, h, rng.int(0, 1e6))}`,
  };
}
