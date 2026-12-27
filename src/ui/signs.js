// (Round 165) Showing, not telling. A good many of the game's notices only
// said what you could see for yourself ("You sit down."), or why a thing
// can't be done just now ("You can only sleep at night."). Those aren't
// written out any more. What you can see, you see; what you've picked up
// drops into your belt; what can't be done shakes its head at you, a small
// picture of why where you were pointing, and a knock. Words are kept for
// what only words can say: news, names, what people tell you.
//
// The game still says all of it (another player's screen is sent the words
// and shows them its own way); this is where a notice is made a sign.
import { ITEMS } from '../world/items.js';

// Each picture is drawn here, dot by dot.
const INK = { k: '#1c1420', w: '#fff8ec', r: '#d8364a', R: '#8a1c34', p: '#ff9aa4', y: '#f4c84c', Y: '#a87428', b: '#5a9cf0', B: '#2c5494', c: '#b4e0ff', g: '#78c058', G: '#3c7438', n: '#a87448', N: '#6a4228', s: '#c4ccd8', S: '#767f96', o: '#ff8c34', t: '#e8b48c', T: '#b07850', '.': null, ' ': null };
export const ART = {
  heart: ['..kkk..kkk..', '.krrrkkrrrk.', 'krpprrrrrrrk', 'krpprrrrrrRk', 'krprrrrrrrRk', 'krrrrrrrrrRk', '.krrrrrrrRk.', '..krrrrrRk..', '...krrrRk...', '....krRk....', '.....kk.....'],
  blue: ['..kkk..kkk..', '.kbbbkkbbbk.', 'kbccbbbbbbbk', 'kbccbbbbbbBk', 'kbcbbbbbbbBk', 'kbbbbbbbbbBk', '.kbbbbbbbBk.', '..kbbbbbBk..', '...kbbbBk...', '....kbBk....', '.....kk.....'],
  drop: ['.....kk.....', '....kbbk....', '....kbbk....', '...kbbbbk...', '..kbcbbbbk..', '..kbcbbbbk..', '.kbccbbbbBk.', '.kbcbbbbbBk.', '.kbbbbbbBBk.', '..kbbbbBBk..', '...kkkkkk...'],
  moon: ['....kkkk....', '..kkyyyk....', '.kyyyyk.....', '.kyyyk......', 'kyyyyk......', 'kyyyyk......', 'kyyyyyk...kk', '.kyyyyykkkyk', '.kYyyyyyyyYk', '..kkYyyyYkk.', '....kkkkk...'],
  lock: ['....kkkk....', '...kssSSk...', '..ksk..kSk..', '..ksk..kSk..', '.kkkkkkkkkk.', '.kyyyyyyyYk.', '.kyyykkyyYk.', '.kyyykkyyYk.', '.kyyyykyyYk.', '.kYYYYYYYYk.', '.kkkkkkkkkk.'],
  eye: ['............', '...kkkkkk...', '.kkwwwwwwkk.', 'kwwwkkkkwwwk', 'kwwkbbBkkwwk', 'kwwkbkkBkwwk', 'kwwkbkkBkwwk', 'kwwwkkkkwwwk', '.kkwwwwwwkk.', '...kkkkkk...', '............'],
  swords: ['kk........kk', 'kwk......kwk', '.kwk....kwk.', '..kwk..kwk..', '...kwkkwk...', '....kwwk....', '....kwwk....', '.kykswwskyk.', '..kyk..kyk..', '.kNkyk.kykNk', '.kk..k.k..kk'],
  hand: ['.....kk.....', '...kkttkkk..', '..kttkttktk.', '..kttkttktkk', '..kttkttktkt', '.kkttttttttk', 'ktkttttttttk', 'kttttttttTk.', '.kttttttTTk.', '..kttttTTk..', '...kkkkkk...'],
  fork: ['.kkkkk...kk.', 'kskskskkkwsk', 'kskskskkwwsk', 'kskskskkwwsk', 'kssssskkwwsk', '.ksssk.kwwsk', '..ksk..kkssk', '..knk...knk.', '..knk...knk.', '..kNk...kNk.', '...k.....k..'],
  puff: ['............', '...kkk..kk..', '..kwwwkkwwk.', '.kwwwwwwwwwk', '.kwwwwwwwwsk', 'kwwwwwwwwssk', 'kwwwwwwwsssk', '.kswwwwsssk.', '..kkssskkk..', '....kkk.....', '............'],
  pack: ['....kkkk....', '...kNkkNk...', '..kkkkkkkk..', '.knnnnnnnNk.', 'knnnnnnnnnNk', 'kNNNNNNNNNNk', 'knnnkyyknnNk', 'knnnkYYknnNk', 'knnnnnnnnnNk', 'kNNNNNNNNNNk', '.kkkkkkkkkk.'],
  bell: ['.....kk.....', '....kyyk....', '...kyyyYk...', '..kywyyyYk..', '..kywyyyYk..', '..kywyyyYk..', '.kyywyyyyYk.', 'kyyyyyyyyyYk', 'kkkkkkkkkkkk', '....kYYk....', '.....kk.....'],
  flame: ['.....k......', '....kok.....', '....kook.k..', '...kooookok.', '..koooyooook', '..kooyyyoook', '.kooyyyyyook', '.kooywwyyook', '.kooywwwyok.', '..kooywyok..', '...kkkkkk...'],
  waves: ['............', '..kk....kk..', '.kcck..kcck.', 'kcbbckkcbbck', 'kbbbbccbbbbk', 'kbbBBbbbBBbk', 'kbccbbbccbbk', 'kccbbcccbbck', 'kbbBBbbbBBbk', 'kBBBBBBBBBBk', '.kkkkkkkkkk.'],
  person: ['....kkkk....', '...kttttk...', '...kttttk...', '...ktttTk...', '....kTTk....', '..kkbbbbkk..', '.kbbbbbbbBk.', '.kbbbbbbbBk.', '.kbbbbbbbBk.', '.kbbbbbbBBk.', '.kkkkkkkkkk.'],
  house: ['.....kk.....', '....krrk....', '...krrrRk...', '..krrrrrRk..', '.krrrrrrrRk.', 'kkkkkkkkkkkk', '.kwwwwwwwsk.', '.kwwkkkwwsk.', '.kwwkNkwwsk.', '.kwwkNkwwsk.', '.kkkkkkkkkk.'],
  sick: ['..kkk.......', '.kgggk..kk..', '.kgwGk.kggk.', '.kgGGk.kgGk.', '..kkk...kk..', '.....kkkk...', '....kggggk..', '....kgwgGk..', '....kggGGk..', '....kGGGGk..', '.....kkkk...'],
  glass: ['.kkkkkkkkkk.', '.kNnnnnnnNk.', '..kwwwwwwk..', '..kwyyyywk..', '...kwyywk...', '....kyyk....', '...kwyywk...', '..kwwyywwk..', '..kwyyyywk..', '.kNnnnnnnNk.', '.kkkkkkkkkk.'],
  shield: ['.kkkkkkkkkk.', 'kssssyysssSk', 'ksnnnyynnNSk', 'ksnnnyynnNSk', 'ksyyyyyyyYSk', 'ksnnnyynnNSk', '.ksnnyynNSk.', '.ksnnyynNSk.', '..ksnyyNSk..', '...ksyYSk...', '....kkkk....'],
  broken: ['.kkkk..kkkk.', 'ksssk..kssSk', 'ksnnkk..kNSk', 'ksnnnyk.kNSk', 'ksyyyk.kyYSk', 'ksnnk..knNSk', '.ksnnk..kSk.', '.ksnk..kNSk.', '..ksk.kNSk..', '...kk.kSk...', '......kk....'],
  ward: ['.kkkkkkkkkk.', 'kccccwwcccbk', 'kcbbbwwbbbBk', 'kcbbbwwbbbBk', 'kcwwwwwwwwBk', 'kcbbbwwbbbBk', '.kcbbwwbbBk.', '.kcbbwwbbBk.', '..kcbwwbBk..', '...kcwwBk...', '....kkkk....'],
  burst: ['.....kk.....', '....kwwk....', 'kk..kwwk..kk', 'kykkkwwkkkyk', '.kyywwwwyyk.', '..kywwwwyk..', 'kkwwwwwwwwkk', '..kywwwwyk..', '.kyywwwwyyk.', 'kykkkwwkkkyk', 'kk..kwwk..kk'],
  dizzy: ['..k.........', '.kyk....k...', 'kywyk..kyk..', '.kyk..kywyk.', '..k....kyk..', '...k....k...', '..kyk....k..', '.kywyk..kyk.', '..kyk..kywyk', '...k....kyk.', '.........k..'],
  quill: ['.........kkk', '.......kkwwk', '.....kkwwwsk', '....kwwwwsk.', '...kwwswsk..', '..kwwswsk...', '..kwswsk....', '..kswsk.....', '.kskkk......', '.kk....kkkkk', 'k...kkk.....'],
};

const no = (k, o) => ({ k, no: true, ...o }), GONE = {};
let names = null;
function keyOf(name) {
  if (!names) {
    names = new Map();
    for (const [k, it] of Object.entries(ITEMS)) if (it && it.name && !names.has(it.name.toLowerCase())) names.set(it.name.toLowerCase(), k);
  }
  const n = String(name).trim().toLowerCase();
  return names.get(n) || names.get(n.replace(/s$/, '')) || null;
}
// (Things made in play, a dish or a forged piece, turn up later than the
// list of names did.)
const freshKey = (name) => {
  const k = keyOf(name);
  if (k || names.size >= Object.keys(ITEMS).length) return k;
  names = null;
  return keyOf(name);
};

// What's said, and what's shown for it: nothing at all (it's plain to see),
// a picture (crossed out, if it's a no), or a thing of yours.
const RULES = [
  [/^\+(\d+) (.+)$/, (m) => { const item = freshKey(m[2]); return item && { item, n: +m[1], got: true }; }],
  // Plain to see.
  [/^(You get up\.|You sit down|You pull the chair|You push the chair|You lift the bar and|Timber!|You fall \d+ blocks|Layer: |You take up the reins|You swing up into|You climb into bed|You lie down on|You turn in, below|You settle in to wait|You reel in your line|You cast your line|You haul yourself up over|The hook bites|You let go of the wheel|You leave the gun|You get back on your feet|You get your breath back|You wake, stiff|A step cut|You clamber out over|You take the catch|You're yourself again|Good morning! You feel rested|You tie the animals up|You fill the bucket)/, () => GONE],
  // Out of reach; no room for it there.
  [/^(Too far away|Get closer|Closer\.|Closer to |Closer, to |You can't reach that|No bank close enough|No way (?:to|down)|Too close: throw|Too near the mark|Nowhere to blink|No room for the field|There's nowhere clear|There's no room for a)/, () => no('hand')],
  [/^(You've no room to carry|Your pack is full|No room in your pack)/, () => no('pack')],
  [/^The raft needs open water/, () => no('waves')],
  // Not at this hour; not in this bed, or this house.
  [/^You can only sleep at night/, () => no('moon')],
  [/^(This bed belongs|This isn't your home|A guard's cot)/, () => no('house')],
  [/^Someone is already/, () => no('person')],
  [/^(The gate is barred for the night|.{1,40} keeps a curfew)/, () => no('lock', { k2: 'moon' })],
  [/^The gate is barred and braced/, () => no('lock', { k2: 'swords' })],
  [/^(Locked\. Knock|The iron gate won't budge)/, () => no('lock')],
  [/^Not with someone watching/, () => no('eye')],
  [/^Not with fighting going on/, () => no('swords')],
  [/^(Not now\.$|Nothing there to mend)/, () => no(null)],
  [/^(Still loading|Still swabbing|The .{1,40} is still gathering itself|A snare, set and waiting|Too soon! Wait)/, () => no('glass')],
  // The body: fed, hurt, winded.
  [/^You're not hungry/, () => no('fork')],
  [/^(You're not hurt|You can't hold any more vigour)/, () => no('heart')],
  [/^(?:Ate|Drank) .{1,60}\(\+(\d+) HP(?:, and (\d+) more over)?/, (m) => ({ k: 'heart', n: +m[1] + (+m[2] || 0), sound: 'heal' })],
  [/^You drink the cool well water/, () => ({ k: 'heart', n: 2, sound: 'heal' })],
  [/^(Delightful! You feel well fed|A warm light washes over you)/, () => ({ k: 'heart', glow: true, sound: 'heal' })],
  [/^(The water of this well is crisp|A night's sleep in a good)/, () => ({ k: 'blue', glow: true, sound: 'heal' })],
  [/^Your blue hearts (are gone|fade)/, () => no('blue', { sound: 'glass' })],
  [/^(You can't keep the .{1,40} down|Ugh\.\.\. your stomach|Your stomach turns)/, () => ({ k: 'sick', sound: 'gulp' })],
  [/^(Too winded|Your arm gives out)/, () => no('puff', { sound: 'winded', tired: true })],
  [/^(The lava burns|The bile burns)/, () => ({ k: 'flame', sound: 'hiss' })],
  // What's wanting, or in hand, or on your back.
  [/^You have no stones to sling/, () => no(null, { item: 'cobblestone' })],
  [/^You have no (.+?)\.$/, (m) => { const item = freshKey(m[1]); return item && no(null, { item }); }],
  [/^You put on the (.+?)(?: \(and take off.*)?\.$/, (m) => { const item = freshKey(m[1]); return item && { item, sound: 'equip' }; }],
  [/^(.+?) in your off hand\./, (m) => { const item = freshKey(m[1]); return item && { item, sound: 'equip' }; }],
  [/^You water the soil/, () => ({ k: 'drop', sound: 'pour' })],
  [/^You fished up: (.+)!$/, (m) => { const item = freshKey(m[1]); return item && { item, got: true, n: 1 }; }],
  [/^You come up with an oyster/, () => ({ item: 'pearl', got: true, n: 1 })],
  [/^(Only empty shells|It got away\.\.\.|The line goes slack)/, () => no('puff')],
  // The law.
  [/^The guards have been called/, () => ({ k: 'bell', sound: 'alarm' })],
  [/^The guards of .{1,60} have lost interest/, () => ({ k: 'eye', no: true, sound: 'chime' })],
  [/^(Game saved|World saved|Saved)\b[^:]{0,40}$/, () => ({ k: 'quill', sound: 'page' })],
];
export function signFor(text) {
  for (const [r, f] of RULES) {
    const m = r.exec(text);
    if (!m) continue;
    const s = f(m);
    if (s) return s === GONE ? { gone: true } : s;
  }
  return null;
}

// The words that flew up from a fight, the same: a blow taken on a shield is
// a shield; one turned aside, a burst of light; a head sent ringing, stars.
const FLOATS = [
  [/^(blocked|guarded)$/, 'shield'], [/^PARRY!?$/i, 'burst'], [/^guard broken!?$/, 'broken'], [/^(stunned|dazed|interrupted)!?$/, 'dizzy'],
  [/^(warded|warded!|warded by runes|turned back!|no effect)$/, 'ward'], [/^(dodged|dodged!|too winded.*)$/, 'puff'],
];
export const floatSign = (text) => FLOATS.find(([r]) => r.test(text))?.[1] ?? null;

// ---- up on the screen, and off it again
export const SIGN_T = 1.5;
export function addSign(list, s, at = null) {
  const same = list.find((q) => q.k === s.k && q.item === s.item && !!q.no === !!s.no && !!q.got === !!s.got && q.t < SIGN_T);
  if (same) {
    same.n = s.n ? (same.n || 0) + s.n : same.n;
    same.t = same.t < 0.12 ? same.t : 0.12;
    same.jog = 0;
    if (at && !s.got) same.at = at;
    return same;
  }
  const q = { ...s, t: 0, jog: 0, at: s.got ? null : at };
  list.push(q);
  while (list.length > 9) list.shift();
  return q;
}
export function tickSigns(list, dt) {
  for (const q of list) {
    q.t += dt;
    q.jog += dt;
  }
  for (let i = list.length - 1; i >= 0; i--) if (list[i].t > SIGN_T) list.splice(i, 1);
}
const sheets = new Map();
export function picture(k) {
  let c = sheets.get(k);
  if (c) return c;
  const A = ART[k];
  c = document.createElement('canvas');
  c.width = A[0].length;
  c.height = A.length;
  const g = c.getContext('2d');
  A.forEach((r, y) => [...r].forEach((q, x) => {
    if (!INK[q]) return;
    g.fillStyle = INK[q];
    g.fillRect(x, y, 1, 1);
  }));
  sheets.set(k, c);
  return c;
}
// A small cross, for a no.
const CROSS = ['kk...kk', 'krk.krk', '.krkrk.', '..krk..', '.krkrk.', 'krk.krk', 'kk...kk'];
function cross(g, x, y) {
  CROSS.forEach((r, j) => [...r].forEach((q, i) => {
    if (q === '.') return;
    g.fillStyle = q === 'r' ? '#ff5a5c' : '#5c1220';
    g.fillRect(x + i, y + j, 1, 1);
  }));
}
// `icon(key)` gives an item's picture, `num(g, text, x, y)` writes a number;
// `row` is where what you've picked up drops to, `at` where you're pointing.
export function drawSigns(g, list, { icon, plain = icon, num, row, at, scale = 1 }) {
  const got = list.filter((q) => q.got), rest = list.filter((q) => !q.got), step = 20 * scale;
  let x = Math.round(row[0] - ((got.length - 1) * step) / 2);
  for (const q of got) {
    const c = icon(q.item), w = 16 * scale, drop = q.t < 0.22 ? (1 - q.t / 0.22) ** 2 * -26 : 0, hop = q.jog < 0.18 ? -Math.sin((q.jog / 0.18) * Math.PI) * 3 : 0, sink = q.t > SIGN_T - 0.3 ? ((q.t - SIGN_T + 0.3) / 0.3) ** 2 * 16 : 0;
    g.globalAlpha = q.t > SIGN_T - 0.15 ? Math.max(0, (SIGN_T - q.t) / 0.15) : 1;
    const X = Math.round(x - w / 2), Y = Math.round(row[1] - w + drop + hop + sink);
    if (c) g.drawImage(c, 0, 0, c.width, c.height, X, Y, w, w);
    if (q.n > 1) num(g, String(q.n), X + w, Y + w - 6);
    x += step;
  }
  const near = new Map();
  for (const q of rest) {
    const p = q.at || at, key = `${Math.round(p[0] / 40)},${Math.round(p[1] / 40)}`, i = near.get(key) || 0;
    near.set(key, i + 1);
    const pics = [q.item ? plain(q.item) : null, q.k ? picture(q.k) : null, q.k2 ? picture(q.k2) : null].filter(Boolean), size = (c, j) => (q.item && j === 0 ? 16 : 12);
    const tail = q.no ? 9 : q.n ? 6 * `+${q.n}`.length + 2 : 0, W = pics.reduce((a, c, j) => a + size(c, j) + 2, 0) - 2 + (pics.length ? tail : 7), H = q.item ? 16 : 12;
    // (A no shakes its head; a yes floats up.)
    const shake = q.no && q.jog < 0.42 ? Math.round(Math.sin(q.jog * 38) * 4 * (1 - q.jog / 0.42)) : 0, up = q.no ? 0 : Math.round(q.t * 9), pop = q.t < 0.09 ? 3 : 0;
    g.globalAlpha = Math.min(1, (SIGN_T - q.t) * 3.5);
    let X = Math.round(p[0] - W / 2) + shake;
    const Y = Math.round(p[1] - H - 9 - i * (H + 8) - up + pop);
    // (A dark chip under it, its corners off, so it's read over anything.)
    g.fillStyle = q.no ? '#8a2234' : '#8a7040';
    g.fillRect(X - 3, Y - 4, W + 6, H + 8);
    g.fillRect(X - 4, Y - 3, W + 8, H + 6);
    g.fillStyle = '#17111e';
    g.fillRect(X - 3, Y - 3, W + 6, H + 6);
    if (q.glow) {
      g.fillStyle = '#ffffff';
      for (let a = 0; a < 8; a++) {
        const t = a * 0.785 + q.t * 2, r = 12 + q.t * 6;
        g.fillRect(Math.round(p[0] + Math.cos(t) * r), Math.round(Y + H / 2 + Math.sin(t) * r), 1 + (a & 1), 1 + (a & 1));
      }
    }
    for (const [j, c] of pics.entries()) {
      const z = size(c, j), w = Math.round((z * c.width) / Math.max(c.width, c.height)), h = Math.round((z * c.height) / Math.max(c.width, c.height));
      if (q.item && j === 0) g.drawImage(c, 0, 0, c.width, c.height, X, Y, 16, 16);
      else g.drawImage(c, 0, 0, c.width, c.height, X + Math.round((z - w) / 2), Y + Math.round((H - h) / 2), w, h);
      X += z + 2;
    }
    if (q.no) cross(g, X, Y + Math.round((H - 7) / 2));
    else if (q.n) num(g, `+${q.n}`, X + tail - 2, Y + Math.round((H - 7) / 2));
  }
  g.globalAlpha = 1;
}
