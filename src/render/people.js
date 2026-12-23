// People, drawn (Round 158, again): put together from pieces modelled on one
// skeleton (art/rig/people.mjs), four ways round and five frames (standing,
// two steps, a blow, sitting), and three more poses of the arms.
//   Each piece is a picture of what its every pixel's made of, how lit it
// is and how near it is: a coat, a head of hair, a helm. They're laid over
// each other nearest first, whatever order they're put on in, each stuff in
// this one's own colours, with a little shade where one thing's in front of
// another. The face, being a few pixels, is put on by hand after, and round
// it all an outline in a dark of whatever colour it borders.
import { Px, hex, shade, mix } from './pixel.js';
import { ISLE_ROBES } from './islebossart.js';
import { MODS } from '../mod/state.js';
import { PEOPLE_ART, PLACES, PIECES } from './art/people_parts.js';
import { unpacker, bitsFor } from './pixcode.js';

const OUT = '#1c1622';
// Where someone stands: a place sixteen across and twenty-four high, their
// soles on its last row, that everything about them is measured from (the
// hand something's held in, a name over the head)...
export const CHAR_W = 16;
export const CHAR_H = 24;
// ...and the picture of them, bigger all round: this much over it and to
// each side.
export const SPR_PAD = 18;
export const SPR_SIDE = 6;
export const SHEET_W = PEOPLE_ART.w;
export const SHEET_H = PEOPLE_ART.h;
export const FRAMES = 5; // idle, walk A, walk B, action, sitting
// (How much of it's under the ground.)
export const SPR_FOOT = 2;

// ---------------------------------------------------------------- light
// A step into the light (warmer and paler) or into shadow (darker and
// cooler), as a painter shifts the hue rather than just the brightness.
const WARM = [255, 238, 196];
const COOL = [34, 26, 76];
export function lit(c, k = 1) {
  return mix(shade(hex(c), 1 + 0.13 * k), WARM, Math.min(0.45, 0.08 * k));
}
export function dim(c, k = 1) {
  return mix(shade(hex(c), Math.max(0.25, 1 - 0.18 * k)), COOL, Math.min(0.45, 0.1 * k));
}
// The five a stuff's drawn in, dark to light, and one darker for a hand's
// or a hem's shadow; brighter ends for metal.
const TONES = [-3.4, -2.3, -1, 0, 0.95, 1.9];
const SKIN = [-2.4, -1.5, -0.55, 0, 0.5, 1];
const METAL = [-3.8, -2.9, -1.4, 0, 1.3, 2.8];
function ramp(c, metal) {
  // (What's near white has no room over it: it's drawn a little under.)
  const full = hex(c);
  const l = full[0] * 0.3 + full[1] * 0.59 + full[2] * 0.11;
  const q = l > 196 ? dim(full, Math.min(0.7, (l - 196) / 40)) : full;
  return (metal ? METAL : TONES).map((k) => (k < 0 ? dim(q, -k) : k ? lit(q, k) : q));
}

// The outline: each edge pixel a deep shade of what it borders (black
// under the feet, where it meets the ground).
export function outlineSel(p, base = OUT) {
  const W = p.w;
  const H = p.h;
  const src = new Uint8ClampedArray(p.d);
  const a = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : src[(y * W + x) * 4 + 3]);
  const col = (x, y) => {
    const i = (y * W + x) * 4;
    return [src[i], src[i + 1], src[i + 2]];
  };
  const b = hex(base);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (a(x, y) || !(a(x, y - 1) || a(x - 1, y) || a(x + 1, y) || a(x, y + 1))) continue;
      const n = [[x, y - 1], [x - 1, y], [x + 1, y], [x, y + 1]].filter(([u, v]) => a(u, v));
      // (Below the figure: plain dark.)
      if (n.length === 1 && n[0][1] === y - 1 && !a(x, y + 1)) {
        p.set(x, y, b);
        continue;
      }
      let best = null;
      let lum = 1e9;
      for (const [u, v] of n) {
        const c = col(u, v);
        const l = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
        if (l < lum) {
          lum = l;
          best = c;
        }
      }
      p.set(x, y, mix(shade(best, 0.3), b, 0.6));
    }
  }
  return p;
}

// ---------------------------------------------------------------- clothes
const OUTFIT_COLORS = {
  guard: { chain: '#8a8a98', chain2: '#6a6a78' },
  smith: { apron: '#6a4a2e' },
  apron: { apron: '#e8e4d8' },
  baker: { apron: '#f0ece4' },
  robe_white: { robe: '#e8e4dc', trim: '#c8a030' },
  robe_blue: { robe: '#3a4a8a', trim: '#c8a030' },
  robe_green: { robe: '#4a6a3a', trim: '#a8c070' },
  robe_witch: { robe: '#2e2c24', trim: '#6a8a3a' },
  robe_saint: { robe: '#dcd8cc', trim: '#8a6ad8' },
  robe_poison: { robe: '#3a4a2a', trim: '#a8c040' },
  noble: { trim: '#e0b030' },
  fisher: { vest: '#4a5a6a' },
  farmer: { overall: '#4a6a9a' },
  plaid: { check: '#5a1e1a' },
  miner: { vest: '#5a4a3a' },
  hunter: { tunic: '#4a6a32', hood: '#3c5628' },
  tunic: { belt: '#4a2e1a', buckle: '#d8b040' },
  traveller: { coat: '#5a4a32', collar: '#7a6a4a' },
  // (The islands' masters' robes: see islebossart.js.)
  ...ISLE_ROBES,
  rags: { patch: '#6a5a4a' },
  vest: { vest: '#3a2a22' },
  // The other Dagoni Islands' dress (see npcgen.islandDress).
  ashwrap: { sash: '#c84a1a', hem: '#1e1a1c' },
  mistcloak: { mantle: '#7a8a6a', fringe: '#4a5a44' },
  tidewrap: { vest: '#e8dcc0', trim: '#2a8a9a' },
  skeleton: {},
};
export { OUTFIT_COLORS };

// Colours of worn armour and clothes (see items.js: look).
export const GEAR = {
  leather: { shirt: '#7a5232', pants: '#6a4a2e', shoes: '#4a2e1a' },
  chain: { shirt: '#8a8a98' },
  plate: { shirt: '#a8aab8', pants: '#9a9aa8' },
  coat: { shirt: '#3a2a4a' },
  linen: { shirt: '#e8e0cc' },
  cloth: { pants: '#4a4a6a' },
  skirt: { pants: '#7a4a3a' },
  longskirt: { pants: '#4a4a6a' },
  kilt: { pants: '#2f5a3a' },
  shorts: { pants: '#8a7a5a' },
  baggy: { pants: '#6a5a7a' },
  iron: { shoes: '#8a8a98' },
  // The Kavorent's: dark alloy, seamed with cold light.
  kav: { shirt: '#2a2840', pants: '#24223a', shoes: '#1c1a2a' },
};

const GOLD = '#d8b040';

// (Round 66) A mod's gear look ('modgear<n>': see mod/gear.js), or null.
function modGear(v) {
  const m = /^modgear(\d+)$/.exec(String(v || ''));
  return m && MODS.gearLooks ? MODS.gearLooks[+m[1]] || null : null;
}

// ---------------------------------------------------------------- the pieces
// (Each unpacked when it's first worn, and kept.)
const opened = new Map();
const W = SHEET_W;
const H = SHEET_H;
const bytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
function piece(name, small) {
  const P = PIECES[name];
  const head = !P.child;
  const key = head || !small ? name : `${name}/s`;
  let q = opened.get(key);
  if (!q) {
    const [x, y, w, h, ink, deep] = head || !small ? P.man : P.child;
    const n = head ? 3 : 3 * PEOPLE_ART.poses.length;
    q = {
      name, x, y, w, h, head, letters: P.letters, brim: P.brim,
      ink: unpacker(bytes(ink), w, w * h * n, bitsFor(P.letters.length * 5 + 1))(w * h * n),
      deep: unpacker(bytes(deep), w, w * h * n, 5)(w * h * n),
    };
    opened.set(key, q);
  }
  return q;
}
const AT = { head: 0, neck: 1, left: 2, right: 3, hip: 4 };
const POSE = Object.fromEntries(PEOPLE_ART.poses.map((k, i) => [k, i]));

// What's worn over what: a piece's name, and what its letters are coloured.
const ROBES = (o) => o.startsWith('robe');
const SHINY = new Set(['plate', 'kav', 'kavsuit', 'greaves', 'helmet', 'galea', 'ashhelm', 'round', 'kite', 'pauldrons', 'miner', 'circlet', 'goggles', 'laurel', 'veil']);
const LONG_HAIR = new Set(['long', 'braids', 'wavy', 'afro', 'curly', 'pigtails', 'bob', 'shaggy', 'halfup', 'locs', 'ringlets', 'hime']);
const HOODS = new Set(['hood', 'cowl', 'ashhood', 'scarf', 'veil', 'bonnet', 'coif']);
const CLOSE = new Set(['helmet', 'galea', 'ashhelm', 'fur', 'lcap', 'clayhelm', 'shellhelm', 'souwester']);
// (What keeps its shape under a cloth drawn close over the head.)
const SMOOTH = new Set(['short', 'sidepart', 'long', 'wavy', 'bob', 'pixie', 'slick', 'halfup', 'hime', 'swept', 'ringlets', 'buzz', 'tonsure', 'receding']);
// (Round 159) What's worn below: null trousers. Whatever's a skirt is the
// body's own piece let down, so it goes in the body's place.
export const BOTTOMS = [null, 'skirt', 'longskirt', 'kilt', 'shorts', 'baggy'];
export const SKIRTS = new Set(['skirt', 'longskirt', 'kilt']);
// (Clothes that hang to the leg as they are: nothing else goes under them.)
export const LONG_WEAR = new Set(['dress', 'ballgown', 'kaftan', 'toga', 'mistcloak', 'ashwrap', 'tidewrap', 'skeleton', 'farmer']);
// (Outfits that can be put on as a thing of their own, over whatever
// someone's in, and their colour if they've not been dyed: see items.js.)
export const WORN_OUTFITS = { dress: '#5a7aa0', ballgown: '#7a2a4a', poncho: '#b8763a', shawl: '#8a4a5a', doublet: '#3a4a6a', kaftan: '#2f6f6a', tailcoat: '#2a2a3a', jerkin: '#6a4a2e' };
const isHex = (t) => t && /^#[0-9a-f]{6}$/i.test(t);

// (Round 159) What newer clothes are of, over the body; and what's under
// those that open: [the body's, the sleeves' (null: the shirt's colour)].
const WORN_OVER = {
  dress: ['frock'], ballgown: ['ballgown'], bodice: ['bodice'], pinafore: ['pinafore', 'collar'], shawl: ['shawl'], poncho: ['poncho'], jerkin: ['waistcoat'],
  doublet: ['doublet'], braces: ['braces', 'collar'], kaftan: ['kaftan'], toga: ['toga'], tailcoat: ['tailcoat'], cardigan: ['vest', 'collar'],
};
const UNDER = { bodice: ['#efe8da', '#efe8da'], jerkin: ['#e4dac4', '#e4dac4'], tailcoat: ['#f0eadc', null], cardigan: ['#ece4d0', null] };
const ARMS = new Set(['arms', 'rolled', 'bare', 'wide', 'puffed', 'bones', 'puffs', 'longgloves']);

// Patches of one tone smaller than `least` join what's round them, within
// what's of one `kin`.
const seen = new Uint8Array(W * H);
function whole(tone, kin, least) {
  seen.fill(0);
  const set = [];
  for (let i = 0; i < seen.length; i++) {
    if (seen[i] || !kin[i]) continue;
    set.length = 1;
    set[0] = i;
    seen[i] = 1;
    const rim = [0, 0, 0, 0, 0, 0];
    for (let k = 0; k < set.length; k++) {
      const a = set[k];
      const x = a % W;
      for (let q = 0; q < 4; q++) {
        const j = q === 0 ? (x ? a - 1 : -1) : q === 1 ? (x < W - 1 ? a + 1 : -1) : q === 2 ? a - W : a + W;
        if (j < 0 || j >= seen.length || kin[j] !== kin[i]) continue;
        if (tone[j] !== tone[i]) rim[tone[j]]++;
        else if (!seen[j]) {
          seen[j] = 1;
          set.push(j);
        }
      }
    }
    if (set.length >= least) continue;
    const most = Math.max(...rim);
    if (most) for (const a of set) tone[a] = rim.indexOf(most);
  }
}

// Where the hand that holds things is (or the other), from the place
// they stand in: [across, down]. `frame` as it's drawn.
export function handAt(look, dir, frame, off = false) {
  const view = dir === 0 ? 0 : dir === 2 ? 2 : 1;
  const l = PLACES[look && look.small ? 'child' : 'man'][view];
  const [x, y] = l[POSE[['idle', 'walkA', 'walkB', 'act', 'sit'][frame] || 'idle']][off ? AT.right : AT.left];
  return [(dir === 3 ? W - 1 - x : x) - SPR_SIDE, y - SPR_PAD];
}

// What someone has on, and in what colours: their outfit, whatever they've
// put on over it, and their hat (for the figure here, and for a portrait:
// see portrait/index.js).
export function wornBy(look, extra = null) {
  const skel = look.outfit === 'skeleton';
  const over = String(look.gear?.body || '').split(':');
  const put = !skel && Object.hasOwn(WORN_OUTFITS, over[0]) ? over[0] : null;
  const outfit = put || (look.gear && look.gear.body && !ROBES(look.outfit || '') ? 'plain' : look.outfit || 'plain');
  const oc = OUTFIT_COLORS[outfit] || {};
  const robe = ROBES(outfit);
  const skin = skel ? hex('#e8e4d4') : hex(look.skin);
  const hair = hex(look.hair);
  let accent = hex(look.accent || '#b03030');
  let shirt = hex(look.shirt);
  let pants = hex(look.pants);
  let shoes = hex(look.shoes);
  if (outfit === 'plaid') shirt = hex('#b03a2e');
  if (outfit === 'rags') {
    shirt = hex('#8a7a62');
    pants = hex('#5a4a3a');
  }
  if (outfit === 'noble') shirt = accent;
  if (outfit === 'hunter') shirt = hex(oc.tunic);
  if (outfit === 'farmer') pants = hex(oc.overall);
  if (outfit === 'guard') shirt = hex(oc.chain);
  // Worn gear, as "kind" or "kind:#tint": it changes the colours under it
  // (and covers the everyday outfit's details).
  const gear = {};
  const tint = {};
  const overlays = extra && extra.overlays ? extra.overlays.slice() : [];
  for (const k of Object.keys(look.gear || {})) {
    let [kind, t] = String(look.gear[k]).split(':');
    // (A mod's: the game's look under it, its tint, and its art over it.)
    const G = modGear(kind);
    if (G) {
      kind = G.base === 'none' ? '' : G.base;
      t = G.tint || t;
      if (G.frames) overlays.push({ frames: G.frames, slot: k });
    }
    if (!kind || (put && k === 'body')) continue;
    gear[k] = kind;
    if (t) tint[k] = t;
  }
  if (put) {
    const c = hex(isHex(over[1]) ? over[1] : WORN_OUTFITS[put]);
    if (put === 'shawl') accent = c;
    else shirt = c;
  }
  // (The head's: a hat of the game's, tinted, or a mod's.)
  let [hat, hatTint] = String(look.hat || '').split(':');
  const HG = modGear(hat);
  if (HG) {
    hat = HG.base === 'none' ? '' : HG.base;
    hatTint = HG.tint || hatTint;
    if (HG.frames) overlays.push({ frames: HG.frames, slot: 'head' });
  }
  let hatColor = look.hatColor;
  if (!hat && outfit === 'hunter') {
    hat = 'hood';
    hatColor = oc.hood;
  }
  if (hat === 'wide') hat = 'widehat';
  // (Dyed, or of a colour of its own.)
  if (isHex(hatTint) && PIECES[hat]?.hat) hatColor = hatTint;
  if (hat && (!PIECES[hat] || PIECES[hat].brim === undefined) && !['flower', 'antlers', 'wreath', 'circlet', 'goggles', 'headband', 'laurel'].includes(hat)) hat = '';
  if (gear.body && (tint.body || GEAR[gear.body]?.shirt || gear.body === 'tabard')) shirt = hex(gear.body === 'tabard' ? '#7c7c8a' : tint.body || GEAR[gear.body].shirt);
  if (gear.legs && (tint.legs || GEAR[gear.legs]?.pants)) pants = hex(tint.legs || GEAR[gear.legs].pants);
  if (gear.feet && (tint.feet || GEAR[gear.feet]?.shoes)) shoes = hex(tint.feet || GEAR[gear.feet].shoes);
  const bottom = skel || robe || (!gear.body && LONG_WEAR.has(outfit)) ? null
    : gear.legs ? (BOTTOMS.includes(gear.legs) ? gear.legs : null) : BOTTOMS.includes(look.bottom) ? look.bottom : null;
  return { outfit, oc, robe, skin, hair, accent, shirt, pants, shoes, gear, tint, overlays, hat, hatTint, hatColor, skel, bottom, pattern: put ? null : look.pattern };
}

// `extra.overlays` (round 66, the Workshop's Gear tab): gear art to lay
// over, as a mod's worn gear's is ([{ frames, slot }]). `extra.pose`
// (round 128): the arms' ('stretch', 'waveL', 'waveR').
export function drawHumanoid(look, dir, frame, extra = null) {
  const front = dir === 0;
  const back = dir === 2;
  const side = !front && !back;
  const flip = dir === 3;
  const view = front ? 0 : side ? 1 : 2;
  const small = !!look.small;
  const sit = frame === 4;
  const { outfit, oc, robe, skin, hair, accent, shirt, pants, shoes, gear, tint, overlays, hat, hatTint, hatColor, skel, bottom, pattern } = wornBy(look, extra);
  const mail = !skel && (gear.body === 'chain' || gear.body === 'tabard' || outfit === 'guard');
  const named = {
    s: skin, h: hair, a: robe ? hex(oc.robe) : shirt, b: pants, d: shoes, c: accent, e: dim(pants, 1.6), f: lit(shoes, 0.9),
    '@accent': accent, '@edge': outfit === 'noble' ? oc.trim : shirt, '@belt': oc.belt || '#4a2e1a', '@buckle': oc.buckle || GOLD, '@robe': oc.robe, '@trim': oc.trim || '#e0b030',
    '@apron': oc.apron, '@vest': oc.vest, '@button': outfit === 'miner' ? '#c8a040' : lit(oc.vest || '#806040', 2.4),
    '@coat': oc.coat, '@collar': oc.collar, '@mantle': oc.mantle, '@fringe': oc.fringe, '@sash': oc.sash, '@hem': oc.hem,
    '@tabard': gear.body === 'tabard' ? tint.body || '#b03030' : accent, '@device': lit(gear.body === 'tabard' ? tint.body || '#b03030' : accent, 3),
    '@neck': look.neck, '@cape': look.cape, '@body': shirt, '@steel': dim(shirt, 1.7), '@skirthem': dim(pants, 0.9), '@legs': gear.legs === 'plate' ? tint.legs || '#a8aab8' : pants,
    '@shield': tint.shield || (gear.shield === 'iron' ? '#9a9aa8' : gear.shield === 'round' ? '#b83a32' : '#8a5a2a'),
    '@rim': gear.shield === 'iron' ? '#c8c8d4' : '#5a3a1a', '@shaved': mix(dim(skin, 0.6), hair, 0.3),
    '@hat': hatColor || (hat && PIECES[hat].hat) || '#6a4a2a', '@hattint': isHex(hatTint) ? hatTint : hat === 'lcap' ? '#7a5232' : '#a2a2b0',
  };

  // ---------------------------------------------------------- what they've on
  const on = [];
  const wear = (name, as = {}) => on.push({ name, as });
  const style = PIECES[look.hairStyle] && !PIECES[look.hairStyle].child ? look.hairStyle : look.hairStyle === 'bald' ? null : 'short';
  if (skel) {
    wear('skull');
    wear('ribs');
    wear('bones');
    wear('legbones');
  } else {
    wear('head');
    // The legs, and what's on the feet.
    if (robe) {
      wear('slippers');
      if (sit) wear('legs', { b: oc.robe });
    }
    else if (outfit === 'tidewrap' && !gear.legs) wear('shins');
    else if (bottom === 'longskirt' || ['ballgown', 'toga'].includes(outfit)) {
      wear('slippers');
      if (sit) wear('legs', { b: bottom ? pants : shirt });
    } else if (bottom === 'skirt' || bottom === 'kilt' || outfit === 'dress') wear(gear.feet ? 'boots' : 'legs', { b: bottom === 'kilt' ? '#e0d8c4' : skin });
    else if (bottom === 'shorts' || bottom === 'baggy') wear(bottom);
    else if (gear.legs === 'plate' || gear.legs === 'kav') wear('greaves');
    else if (gear.feet || ['traveller', 'hunter', 'fisher', 'guard', 'noble', 'tunic', 'miner', 'jerkin', 'doublet', 'tailcoat', 'kaftan'].includes(outfit)) wear('boots');
    else wear('legs');
    // The arms.
    if (outfit === 'tidewrap' || outfit === 'toga') wear('bare');
    else if (outfit === 'dress') wear('puffs');
    else if (outfit === 'ballgown') wear('longgloves');
    else if (outfit === 'kaftan') wear('wide');
    else if (UNDER[outfit]) wear('arms', { a: UNDER[outfit][1] || shirt });
    else if (robe || outfit === 'mistcloak') wear('wide');
    else if (outfit === 'noble') wear('puffed', { t: oc.trim });
    else if (['smith', 'farmer'].includes(outfit) && !gear.body) wear('rolled');
    else wear('arms', outfit === 'traveller' ? { a: oc.coat } : gear.body === 'coat' ? { a: GEAR.coat.shirt } : {});
    // The body.
    if (robe) {
      wear('robe');
      if (['robe_white', 'robe_saint', 'robe_pearl'].includes(outfit)) wear('stole');
    } else wear(SKIRTS.has(bottom) ? bottom : 'torso', outfit === 'tidewrap' || outfit === 'ballgown' ? { a: skin } : UNDER[outfit] ? { a: UNDER[outfit][0] } : {});
    if (outfit === 'guard') wear('tabard');
    else if (outfit === 'smith' || outfit === 'apron' || outfit === 'baker') wear('apron');
    else if (outfit === 'vest' || outfit === 'fisher' || outfit === 'miner') wear('vest');
    else if (outfit === 'farmer') wear('bib');
    else if (outfit === 'noble' || outfit === 'hunter' || outfit === 'tunic') wear('tunic', outfit === 'noble' ? { t: oc.trim, j: '#fff0a0' } : {});
    else if (outfit === 'rags') wear('shirttail');
    else if (outfit === 'ashwrap') wear('ashwrap');
    else if (outfit === 'mistcloak') wear('mistcloak');
    else if (outfit === 'tidewrap') wear('tidewrap');
    else if (outfit === 'traveller') wear('coat');
    else if (WORN_OVER[outfit]) for (const q of WORN_OVER[outfit]) wear(q, outfit === 'cardigan' ? { v: shirt, j: '#5a3a22' } : {});
    if (outfit === 'hunter') wear('quiver');
    // Armour, over the top.
    if (gear.body === 'plate') wear('plate');
    else if (gear.body === 'tabard') wear('tabard');
    else if (gear.body === 'leather') wear('jerkin');
    else if (gear.body === 'coat') wear('gown');
    else if (gear.body === 'kav') wear('kavsuit');
    else if (gear.body === 'chain') wear('shirttail');
    const pat = pattern;
    if (pat && !robe && !gear.body && ['plain', 'vest', 'fisher', 'miner', 'apron', 'baker', 'smith', 'hunter', 'plaid', 'tunic', 'dress', 'pinafore', 'shawl', 'braces'].includes(outfit)) {
      if (pat === 'collar') wear('collar');
      if (pat === 'sash') wear('sash');
    }
    if (look.neck) wear('kerchief');
    if (look.cape && !sit) wear('cape');
    if (gear.shield && !sit) wear(gear.shield === 'round' ? 'round' : 'kite');
    const muts = Array.isArray(look.mut) ? look.mut : [];
    if (muts.includes('chitin')) wear('pauldrons');
    if (muts.includes('dense')) wear('broad', robe ? {} : { a: shirt });
    // The hair, what's grown on the chin, and the hat.
    if (style && !['kav', 'hood', 'cowl', 'ashhood'].includes(hat)) wear((HOODS.has(hat) && !SMOOTH.has(style)) || (CLOSE.has(hat) && ['afro', 'curly', 'twinbuns', 'shaggy'].includes(style)) ? 'short' : style);
    if (look.beard) {
      const b = { full: 'full', long: 'longbeard', goatee: 'goatee', chinstrap: 'chinstrap', mutton: 'mutton', vandyke: 'vandyke', forked: 'forked', braided: 'braidbeard', bushy: 'bushy' }[look.beardStyle || 'full'];
      if (b) wear(b);
    } else if (look.acc === 'mustache' || look.acc === 'handlebar') wear(look.acc);
  }
  if (hat) wear(hat);
  const gloves = look.gloves && !skel ? hex(look.gloves) : null;

  // ---------------------------------------------------------- how they stand
  const pose = POSE[extra && extra.pose && frame !== 4
    // (Raised on the side it's asked for as we see it: side on, the near.)
    ? extra.pose === 'stretch' ? 'stretch' : side || (extra.pose === 'waveR') === front ? 'waveL' : 'waveR'
    : ['idle', 'walkA', 'walkB', 'act', 'sit'][frame] || 'idle'];
  const put = PLACES[small ? 'child' : 'man'][view][pose];
  const rest = PLACES.man[view][POSE.idle][AT.head];
  // (An old back's bent: the head's low, and forward.)
  const bow = look.stoop && !small ? 1 : 0;
  const headX = put[AT.head][0] + (side ? -bow : 0);
  const headY = put[AT.head][1] + bow;

  // ---------------------------------------------------------- laid together
  const n = W * H;
  const near = new Uint8Array(n); // how near what's there is
  const tone = new Uint8Array(n); // how lit (0: nothing there)
  const what = new Uint8Array(n); // whose it is, in `on`, and one more
  const stuff = new Uint8Array(n); // which of its letters
  const ramps = [];
  const flats = [];
  on.forEach((o, k) => {
    const P = PIECES[o.name];
    const q = piece(o.name, small);
    const metal = SHINY.has(o.name) || (mail && (['arms', 'shirttail'].includes(o.name) || (o.name === 'torso')));
    ramps[k] = [...q.letters].map((l) => {
      let c = o.as[l] || (P.col && P.col[l]) || named[l] || '#a08060';
      let glow = false;
      if (typeof c === 'string' && c[0] === '@') c = named[c] || '#a08060';
      if (typeof c === 'string' && c.endsWith('!')) {
        c = c.slice(0, -1);
        glow = true;
      }
      if (glow) {
        const g = hex(c);
        return [g, g, g, g, lit(g, 1.4), lit(g, 2)];
      }
      // (A face is lit softly.)
      if (l === 's' && o.name === 'head') return SKIN.map((d) => (d < 0 ? dim(hex(c), -d) : lit(hex(c), d)));
      return ramp(c, metal && !(l === 'e' || l === 's') && !(o.name === 'plate' && l === 'e'));
    });
    flats[k] = q.letters;
    const f = q.head ? view : view * PEOPLE_ART.poses.length + pose;
    const dx = q.head ? headX - rest[0] : 0;
    const dy = q.head ? headY - rest[1] : 0;
    const dz = q.head ? put[AT.head][2] - rest[2] : 0;
    const off = f * q.w * q.h;
    const isHair = q.head && (q.letters === 'h' || style === o.name);
    const cut = hat && isHair && (style === o.name || o.name === 'short') && PIECES[hat].brim !== undefined && PIECES[hat].brim < 9 ? headY - PIECES[hat].brim : -99;
    for (let y = 0; y < q.h; y++) {
      const Y = q.y + y + dy;
      if (Y < 0 || Y >= PEOPLE_ART.gy || Y < cut) continue;
      for (let x = 0; x < q.w; x++) {
        const v = q.ink[off + y * q.w + x];
        if (!v) continue;
        const X = q.x + x + dx;
        if (X < 0 || X >= W) continue;
        const z = q.deep[off + y * q.w + x] + dz;
        const i = Y * W + X;
        // (As near as each other: what's put on later is over.)
        if (what[i] && z < near[i]) continue;
        near[i] = Math.max(1, z);
        what[i] = k + 1;
        stuff[i] = ((v - 1) / 5) | 0;
        tone[i] = ((v - 1) % 5) + 1;
      }
    }
  });
  // (Soles flat to the ground.)
  for (let x = 0; x < W; x++) {
    const i = (PEOPLE_ART.gy - 1) * W + x;
    if (what[i] || !what[i - W] || !'ds'.includes(flats[what[i - W] - 1][stuff[i - W]])) continue;
    what[i] = what[i - W];
    stuff[i] = stuff[i - W];
    near[i] = near[i - W];
    tone[i] = Math.max(1, tone[i - W] - 1);
  }
  // Put right as a person this small is by hand: the pieces of one cloth
  // are one patch, however many they were drawn as (an arm's its own)...
  const at = (i) => flats[what[i] - 1][stuff[i]];
  const kin = new Uint8Array(n);
  const kins = [];
  const hues = on.map((o, k) => ramps[k].map((r) => {
    const key = (r[3][0] << 16) | (r[3][1] << 8) | r[3][2];
    if (!kins.includes(key)) kins.push(key);
    return kins.indexOf(key) * 2 + (ARMS.has(o.name) ? 2 : 1);
  }));
  for (let i = 0; i < n; i++) if (what[i]) kin[i] = hues[what[i] - 1][stuff[i]];
  whole(tone, kin, 4);
  // ...one dark line parts an arm from the body behind it, and what's
  // behind something goes dark along its edge...
  const over = (i, j, d) => what[j] && what[j] !== what[i] && near[j] - near[i] >= d;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (!what[i]) continue;
    // (An arm's kin is even, and one more than the same cloth's elsewhere.)
    const k = kin[i];
    if (k & 1 && ((x && kin[i - 1] === k + 1 && near[i - 1] > near[i] - 2) || (x < W - 1 && kin[i + 1] === k + 1 && near[i + 1] > near[i] - 2))) {
      tone[i] = 1;
      continue;
    }
    // (Over it, either side, under it; if it's not too thin to lose any.)
    const by = y && y < H - 1 && what[i + W] && over(i, i - W, 2) ? 2
      : x && x < W - 1 && ((what[i + 1] && over(i, i - 1, 3)) || (what[i - 1] && over(i, i + 1, 3))) ? 1
        : y && y < H - 1 && what[i - W] && over(i, i + W, 3) ? 1 : 0;
    if (by) tone[i] = Math.max(1, tone[i] - by);
  }
  // ...and no tone's left a speck.
  whole(tone, kin, 3);
  const p = new Px(W, H);
  const gloved = gloves && ramp(gloves);
  for (let i = 0; i < n; i++) if (what[i]) {
    const glove = gloved && at(i) === 's' && ARMS.has(on[what[i] - 1].name);
    p.set(i % W, (i / W) | 0, (glove ? gloved : ramps[what[i] - 1][stuff[i]])[tone[i]]);
  }

  // ---------------------------------------------------------- by hand
  // (A pixel of their own: from the head's middle, or the neck's; on what's
  // named, so a fringe still falls over a brow.)
  const P = (X, Y, c, ok) => {
    if (X < 0 || Y < 0 || X >= W || Y >= H) return;
    const i = Y * W + X;
    if (ok && (!what[i] || !ok(i))) return;
    p.set(X, Y, typeof c === 'string' ? hex(c) : c);
  };
  const isFace = (i) => ['head', 'skull'].includes(on[what[i] - 1].name);
  const isFaceOrBeard = (i) => isFace(i) || ['full', 'longbeard', 'goatee', 'chinstrap', 'mustache', 'handlebar', 'mutton', 'vandyke', 'forked', 'braidbeard', 'bushy'].includes(on[what[i] - 1].name);
  const isWorn = (i) => !ARMS.has(on[what[i] - 1].name) && !['round', 'kite'].includes(on[what[i] - 1].name);
  const cloth = (i) => at(i) === 'a' && what[i];
  const F = (dx, dy, c, ok = isFace) => P(headX + dx, headY + dy, c, ok);
  const nx = put[AT.neck][0];
  const ny = put[AT.neck][1];

  // Weaves and patterns, on whatever's of the shirt's own cloth.
  const each = (fn) => {
    for (let y = ny; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (what[i] && cloth(i)) fn(x - nx + 16, y - ny, i);
    }
  };
  const again = (i, d) => {
    const r = ramps[what[i] - 1][stuff[i]];
    p.set(i % W, (i / W) | 0, r[Math.max(0, Math.min(5, tone[i] + d))]);
  };
  if (mail) each((x, y, i) => {
    // (Rings, row on row.)
    if ((x + y) % 2) again(i, -1);
    else if (y % 4 === 0 && x % 4 === 0) again(i, 1);
  });
  if (outfit === 'plaid' && !skel) {
    const r = ramp(oc.check);
    each((x, y, i) => {
      const a = x % 4 === 1;
      const b = y % 4 === 2;
      if (a || b) p.set(i % W, (i / W) | 0, r[Math.max(0, tone[i] - (a && b ? 2 : 0))]);
    });
  }
  const pat = pattern;
  if (pat && !skel && !robe && !gear.body) {
    if (pat === 'stripes') each((x, y, i) => {
      if (y % 3 === 1) again(i, -2);
    });
    if (pat === 'patches') each((x, y, i) => {
      if (x > 11 && x < 15 && y > 3 && y < 7) again(i, x === 12 && y === 4 ? 0 : -2);
      if (x > 17 && x < 20 && y > 5 && y < 9) again(i, 1);
    });
    // (Round 159.)
    if (pat === 'checks') each((x, y, i) => {
      if (((x >> 1) + (y >> 1)) % 2) again(i, -1);
    });
    if (pat === 'dots') each((x, y, i) => {
      if (y % 3 === 1 && (x + (y % 6 === 1 ? 0 : 2)) % 4 === 0) p.set(i % W, (i / W) | 0, lit(shirt, 3));
    });
    if (pat === 'trim') for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      // (Its edges: the last row of the shirt's before something else.)
      if (what[i] && cloth(i) && (y === ny + 1 || (y < H - 1 && what[i + W] && !cloth(i + W) && 'sbe'.includes(at(i + W))))) p.set(x, y, accent);
    }
    if (pat === 'embroidered' && !side) for (const [x, y] of [[-3, 2], [-2, 4], [-3, 6], [2, 2], [1, 4], [2, 6]]) P(nx + x, ny + y, y === 4 ? lit(accent, 2.4) : accent, cloth);
    if (pat === 'lace' && front) for (let y = 1; y < 6; y++) P(nx - (y % 2), ny + y, '#f0e8d4', cloth);
    if (pat === 'buttons' && front) for (let y = 2; y < 9; y += 2) P(nx, ny + y, '#e8d8a0', cloth);
  }
  if (outfit === 'poncho' && !skel) for (let y = ny + 2; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (!what[i] || on[what[i] - 1].name !== 'poncho' || at(i) !== 'a') continue;
    // (Woven in bands, dipping before.)
    const q = (y - ny + Math.round(Math.abs(x - nx + 0.5) * 0.35)) % 5;
    if (q === 2) p.set(x, y, ramp(accent)[tone[i]]);
    else if (q === 4) p.set(x, y, ramp('#f0e2c0')[tone[i]]);
  }
  if (bottom === 'kilt') for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    // (A tartan, and its pleats.)
    const i = y * W + x;
    if (!what[i] || on[what[i] - 1].name !== 'kilt' || at(i) !== 'b') continue;
    const u = (x - nx + 40) % 4 === 0;
    const v = (y - ny) % 3 === 0;
    if (u || v) p.set(x, y, ramp(u && v ? accent : lit(pants, 1.6))[tone[i]]);
  }
  if (outfit === 'bodice' && front) for (let y = 3; y < 8; y++) P(nx - (y % 2), ny + y, '#f0e8d4', (i) => at(i) === 'v');
  if (outfit === 'rags' && !skel) each((x, y, i) => {
    // (Patched, and the stitches showing.)
    if (x > 11 && x < 15 && y > 2 && y < 6) p.set(i % W, (i / W) | 0, x === 12 || y === 3 ? lit(oc.patch, 1.4) : hex(oc.patch));
    if (x > 16 && x < 19 && y > 6 && y < 9) p.set(i % W, (i / W) | 0, dim(oc.patch, 0.7));
  });
  if (gear.body === 'leather' && front) for (let y = 2; y < 8; y++) P(nx - (y % 2), ny + y, '#3a2414', (i) => at(i) === 'g');
  if (gear.body === 'linen' && front) for (let y = 1; y < 5; y++) P(nx, ny + y, dim(shirt, 1.2), cloth);

  // (A skeleton's ribs.)
  if (skel) for (const y of [2, 4, 6]) for (let x = side ? -2 : -3; x < (side ? 2 : 3); x++) if (y < 6 || Math.abs(x + 0.5) < 2) P(nx + x, ny + y, '#4a4450', (i) => on[what[i] - 1].name === 'ribs');

  // The face.
  const eye = hex(look.eyeColor || '#1e1a28');
  const brow = mix(skin, hair, 0.65);
  const mouthed = !look.beard || look.beardStyle === 'stubble' || look.beardStyle === 'chinstrap' || look.beardStyle === 'mutton';
  if (skel) {
    const e = '#1a1414';
    if (front) {
      for (const x of [-3, -2, 0, 1]) for (const y of [0, 1]) F(x, y, e);
      F(-1, 2, e);
      for (const x of [-2, 0]) F(x, 3, '#6a6458');
    } else if (side) for (const [x, y] of [[-3, 0], [-2, 0], [-3, 1], [-2, 1], [-4, 3], [-2, 3]]) F(x, y, e);
  } else if (front) {
    for (const x of [-2, 1]) {
      F(x, 0, dim(eye, 3));
      F(x, 1, dim(eye, 1));
    }
    if (look.stoop) for (const x of [-3, 2]) F(x, 2, dim(skin, 0.7));
    F(0, 2, dim(skin, 0.8));
    if (mouthed) for (const x of [-1, 0]) F(x, 3, mix(dim(skin, 1.2), [150, 50, 50], 0.35));
  } else if (side) {
    F(-4, 0, dim(eye, 3));
    F(-4, 1, dim(eye, 1));
    if (mouthed) F(-5, 3, mix(dim(skin, 1.2), [150, 50, 50], 0.35));
  }
  // (An ear, where the hair's not over it.)
  if (!skel && !LONG_HAIR.has(look.hairStyle) && !back) {
    if (side) {
      F(0, 0, lit(skin, 0.9));
      F(0, 1, dim(skin, 1.3));
    }
  }
  // Stubble.
  if (look.beard && look.beardStyle === 'stubble' && !back && !skel) {
    const st = mix(skin, hair, 0.4);
    if (front) for (let y = 2; y < 5; y++) for (let x = -3; x < 3; x++) if ((x + y) & 1 && y > 2 - (Math.abs(x) > 1)) F(x, y, st);
    if (side) for (let y = 2; y < 5; y++) for (let x = -4; x < 1; x++) if ((x + y) & 1) F(x, y, st);
  }
  // Marks on the face (paint, ink, a blush, a mole), under the eyes.
  const mark = look.mark;
  if (mark && !skel && !back) {
    const M = (l, c) => {
      for (const [x, y] of l) F(x, y, c);
    };
    if (mark === 'warpaint') M(front ? [[-3, 2], [-2, 2], [1, 2], [2, 2], [3, 2], [-4, 2]] : [[-3, 2], [-2, 2], [-1, 2]], '#2a5aa8');
    else if (mark === 'tattoo') M(front ? [[2, 1], [2, 2], [2, 3]] : [[-2, 2], [-2, 3], [-1, 1]], '#2a4a6a');
    else if (mark === 'blush') M(front ? [[-3, 2], [2, 2]] : [[-2, 2]], mix(skin, hex('#e8685a'), 0.6));
    else if (mark === 'mole') M(front ? [[2, 3]] : [[-3, 3]], shade(skin, 0.5));
    else if (mark === 'tidelines') M(front ? [[-3, 2], [-2, 3], [2, 2], [1, 3]] : [[-3, 2], [-2, 3], [-1, 2]], '#2a6a9a');
    else if (mark === 'kohl') M(front ? [[-3, 1], [-3, 0], [2, 1], [2, 0]] : [[-3, 0], [-3, 1]], mix(skin, hex('#2a1e30'), 0.7));
    else if (mark === 'runes') M(front ? [[-2, -2], [0, -2], [1, -1]] : [[-3, -2], [-2, -1]], '#3a6a8a');
    else if (mark === 'chinlines') M(front ? [[-1, 4], [0, 4]] : [[-4, 4]], '#2a4a5a');
    else if (mark === 'crescent') M(front ? [[-1, -1], [0, -1]] : [[-4, -1]], '#d8b040');
    else if (mark === 'spots') M(front ? [[-4, 0], [-3, 2], [3, 0], [2, 2]] : [[-2, 0], [-2, 2]], '#f4ece0');
    else if (mark === 'lips') M(front ? [[-1, 3], [0, 3]] : [[-5, 3]], '#b83a44');
    else if (mark === 'stripes') M(front ? [[-3, 2], [-3, 3], [2, 2], [2, 3]] : [[-2, 2], [-2, 3]], '#c83a32');
  }
  // Eyes that burn in the dark (the dead, the drowned, constructs).
  if (look.eyes && !back) {
    const ec = hex(look.eyes);
    const any = (i) => isWorn(i);
    if (look.visor) {
      if (front) for (let x = -3; x < 3; x++) F(x, 1, x === -2 ? lit(ec, 2) : ec, any);
      else for (let x = -4; x < 0; x++) F(x, 1, ec, any);
    } else for (const x of front ? [-2, 1] : [-4]) {
      F(x, 0, lit(ec, 1.6), any);
      F(x, 1, ec, any);
    }
  }
  // Worn on the face.
  const acc = look.acc;
  if (acc && !skel) {
    const A = (l, c, ok) => {
      for (const [x, y] of l) F(x, y, c, ok);
    };
    const row = (a, b, y) => Array.from({ length: b - a + 1 }, (_, i) => [a + i, y]);
    if (acc === 'glasses') {
      if (front) A([[-4, 0], [-3, 0], [-1, 0], [0, 0], [2, 0], [3, 0], [-3, 2], [-2, 2], [1, 2], [2, 2]], '#d8d8e8');
      else if (side) A([[-5, 0], [-3, 0], [-2, 0], [-1, 0], [-4, 2]], '#d8d8e8');
    } else if (acc === 'earring') {
      if (front) A([[-4, 3], [3, 3]], '#e8c030', null);
      else if (side) A([[0, 2]], '#e8c030', isWorn);
    } else if (acc === 'freckles') {
      if (front) A([[-3, 2], [2, 2], [-1, 2]], shade(skin, 0.78));
      else if (side) A([[-3, 2], [-2, 3]], shade(skin, 0.78));
    } else if (acc === 'scar') {
      if (front) A([[2, -1], [2, 2], [1, 2]], '#a0584a');
      else if (side) A([[-4, -1], [-4, 2]], '#a0584a');
    } else if (acc === 'monocle') {
      if (front) A([[0, 0], [3, 0], [1, -1], [2, -1], [1, 2], [2, 2]], '#e8c040');
      else if (side) A([[-5, 0], [-3, 0], [-4, -1], [-4, 2]], '#e8c040');
    } else if (acc === 'nosering') {
      if (front) A([[0, 2]], '#ffe070');
      else if (side) A([[-5, 2]], '#ffe070', null);
    } else if (acc === 'bandage') {
      if (front) A([[1, 2], [2, 2], [3, 2]], '#f0e8d8');
      else if (side) A([[-3, 2], [-2, 2]], '#f0e8d8');
    } else if (acc === 'burn') {
      if (front) A([[2, 0], [3, 1], [2, 2], [2, 3]], mix(skin, [206, 90, 80], 0.5));
      else if (side) A([[-2, 1], [-2, 2], [-3, 3]], mix(skin, [206, 90, 80], 0.5));
    } else if (acc === 'ashmask') {
      // (The Ashborn's mask against the ash: dark cloth, two red vents.)
      if (!back) {
        for (let y = 2; y < 5; y++) A(row(front ? -4 : -5, front ? 3 : 0, y), y === 2 ? '#544c50' : '#3a3436', isFaceOrBeard);
        A(front ? [[-2, 3], [1, 3]] : [[-3, 3]], '#e0561e', isFaceOrBeard);
      }
    } else if (acc === 'shells') {
      // (A string of shells round the neck.)
      if (!back) for (let x = front ? -4 : -3; x <= (front ? 3 : 1); x++) P(nx + x, ny + (Math.abs(x + 0.5) > 3 ? 0 : Math.abs(x + 0.5) > 1.6 ? 1 : 2), x % 2 ? '#f4ece0' : '#e8a8a0', isWorn);
    } else if (acc === 'eyepatch') {
      if (front) A([[-4, -2], [-3, -1], [-2, -1], [-1, -1], [0, -1], [1, 0], [2, 0], [1, 1], [2, 1], [0, 0], [1, -1], [2, -1], [3, -1]], '#1a1414', isFace);
      else if (side) A([[-5, 0], [-4, 0], [-3, 0], [-5, 1], [-4, 1], [-3, 1], [-2, -1], [-1, -2]], '#1a1414');
    } else if (acc === 'goggles') {
      if (front) {
        A([[-4, 0], [-1, 0], [0, 0], [3, 0]], '#c87a40', isWorn);
        A([[-3, 0], [-2, 0], [1, 0], [2, 0], [-3, 1], [-2, 1], [1, 1], [2, 1]], '#3a3a58', isWorn);
        A([[-3, 0], [1, 0]], '#a8c0e0', isWorn);
      } else if (side) {
        A([[-5, 0], [-4, 0], [-5, 1], [-4, 1]], '#3a3a58', isWorn);
        A([[-3, 0], [-3, 1]], '#c87a40', isWorn);
        A([[-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0]], '#3a2a1e', isWorn);
      }
    }
  }
  // (Round 123) An outworlder's mutations, worn on the body: a third eye,
  // glowing spots, gills and fins, antennae, a heavy brow, twin hearts
  // glowing through the chest (chitin and the broad shoulders are pieces).
  const muts = Array.isArray(look.mut) ? look.mut : null;
  if (muts && muts.length && !skel) {
    const has = (k) => muts.includes(k);
    if (has('dense') && !back) for (let x = front ? -3 : -4; x < (front ? 3 : -1); x++) F(x, -1, dim(skin, 1.6));
    if (has('gills')) {
      const fin = hex('#4aa8a0');
      if (side) for (const [x, y] of [[4, -1], [4, 0], [5, 0], [4, 1], [5, 1]]) F(x, y, y < 0 ? lit(fin, 1.4) : fin, null);
      else for (const x of [-5, 4]) for (const y of [-1, 0, 1]) F(x, y, y < 0 ? lit(fin, 1.4) : fin, null);
      if (!back) for (const [x, y] of front ? [[-3, 4], [2, 4]] : [[-1, 3], [0, 4]]) F(x, y, dim(skin, 1.6));
    }
    if (has('third_eye') && !back) {
      if (front) {
        F(-1, -2, '#f4f0ff', null);
        F(0, -2, '#c040ff', null);
        F(-1, -3, dim(skin, 0.9), null);
        F(0, -3, dim(skin, 0.9), null);
      } else {
        F(-4, -2, '#c040ff', null);
        F(-3, -2, '#f4f0ff', null);
      }
    }
    if (has('glow')) {
      const g = hex('#7af0ff');
      for (const [x, y] of front ? [[-3, 3], [2, 2]] : side ? [[-2, 3]] : [[-2, 3], [1, 4]]) F(x, y, g, null);
      for (const [x, y] of side ? [[-1, 3], [1, 6]] : [[-3, 2], [2, 4], [-2, 6]]) P(nx + x, ny + y, g, isWorn);
    }
    if (has('twin_hearts') && front) for (const x of [-3, 2]) {
      P(nx + x, ny + 3, '#ff6080', isWorn);
      P(nx + x, ny + 4, '#b03050', isWorn);
    }
    if (has('antennae')) {
      const up = hat ? -8 : -5;
      for (const [x, lean] of side ? [[-1, -1]] : [[-2, -1], [1, 1]]) {
        F(x, up, dim(skin, 1), null);
        F(x, up - 1, dim(skin, 1), null);
        F(x + lean, up - 2, dim(skin, 1), null);
        F(x + lean, up - 3, dim(skin, 1), null);
        F(x + lean, up - 4, '#ffd070', null);
      }
    }
  }
  // (Round 66) Gear of a mod's own laid over: its art for the way they
  // face (front, side, back), moving with the body as it steps (the legs'
  // and feet's staying with the ground).
  const still = PLACES.man[view][POSE.idle];
  for (const ov of overlays) {
    const fr = ov.frames && (ov.frames[view] || ov.frames[0]);
    if (!fr) continue;
    const low = ov.slot === 'legs' || ov.slot === 'feet';
    const k = ov.slot === 'head' ? AT.head : AT.neck;
    const dy = low ? 0 : (k === AT.head ? headY : ny) - still[k][1];
    const dx = low ? 0 : (k === AT.head ? headX : nx) - still[k][0];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      if (fr[i + 3] >= 128) P(x + dx, y + dy, [fr[i], fr[i + 1], fr[i + 2]], null);
    }
  }
  const out = outlineSel(p);
  if (!flip) return out;
  const m = new Px(W, H);
  m.blit(out, 0, 0, true);
  return m;
}
