// People, and everything they can wear (Round 158), for tools/people.mjs:
// modelled piece by piece on one skeleton with ArtSystem's forms for bodies,
// seen flat from the front, the side and behind. The game puts the pieces
// together as it needs them, each pixel knowing how near it is, and colours
// them for whoever it is (see src/render/people.js).
//   One unit is one pixel. x forward, y up, z toward their left hand.
//   Letters: s skin, h hair, a the shirt, b trousers, d shoes, c the accent;
// others are the piece's own, coloured by the game. `m` is the body under a
// piece, that it's laid on: not drawn.
const n1 = (v) => Math.round(v * 100) / 100;
const R = 4.2; // (the skull)

// Two builds: grown, and a child's (the same head on a shorter body).
export const BUILDS = {
  man: { hip: [0, 11.6], chest: [0.3, 16.4], neck: [0.5, 19.8], head: [0.9, 23.6], sh: [-0.1, 18.3, 4.1], el: [-1.1, 14.3, 5.2], ha: [0.7, 10.9, 5.5], th: [0, 11, 2.1], kn: [0.7, 6.2, 2.4], an: [-0.2, 1.7, 2.6], k: 1 },
  child: { hip: [0, 7.6], chest: [0.2, 11], neck: [0.4, 13.6], head: [0.8, 17.6], sh: [-0.1, 12.2, 3.1], el: [-0.8, 9.4, 3.9], ha: [0.5, 7, 4.2], th: [0, 7.2, 1.7], kn: [0.5, 4.2, 1.9], an: [-0.2, 1.5, 2], k: 0.76 },
};
// (`u`: units to a pixel.)
export const joints = (B, u = 1) => {
  const P = ([x, y, z = 0], g = 1) => `(${n1(x * u)},${n1(y * u)},${n1(z * g * u)})`;
  return ['root (0,0,0)', `hip ${P(B.hip)} parent=root`, `chest ${P(B.chest)} parent=hip`, `neck ${P(B.neck)} parent=chest`, `head ${P(B.head)} parent=neck`,
    ...[['l', 1], ['r', -1]].flatMap(([s, g]) => [`sh_${s} ${P(B.sh, g)} parent=chest`, `el_${s} ${P(B.el, g)} parent=sh_${s}`, `ha_${s} ${P(B.ha, g)} parent=el_${s}`, `th_${s} ${P(B.th, g)} parent=hip`, `kn_${s} ${P(B.kn, g)} parent=th_${s}`, `an_${s} ${P(B.an, g)} parent=kn_${s}`]),
    // (What hangs: a cloak from the shoulders, a skirt from the hip.)
    `tail ${P([-1.6 * B.k, B.neck[1] - 1])} parent=chest`, `sk ${P(B.hip)} parent=hip`];
};

// How they stand, step, strike, sit, stretch and wave. (Degrees, + forward
// and up; `x` a second turn, out to the side.)
export const POSES = {
  idle: {},
  walkA: { sh_l: -26, el_l: 8, sh_r: 26, el_r: 22, th_l: 27, kn_l: -20, th_r: -22, kn_r: -24, tail: -14, 'hip.move': '(0,-0.4,0)' },
  walkB: { sh_l: 26, el_l: 22, sh_r: -26, el_r: 8, th_l: -22, kn_l: -24, th_r: 27, kn_r: -20, tail: -18, 'hip.move': '(0,-0.4,0)' },
  act: { chest: -8, sh_l: 74, el_l: 8, sh_r: -14, el_r: 24, th_l: 12, kn_l: -8, th_r: -12 },
  sit: { sk: 58, th_l: 82, kn_l: -84, th_r: 82, kn_r: -84, sh_l: 14, el_l: 44, sh_r: 14, el_r: 44, 'hip.move': '(0,-4.4,0)' },
  stretch: { sh_l: '(160,38,0)', el_l: 14, sh_r: '(160,-38,0)', el_r: 14 },
  waveL: { sh_l: '(60,26,0)', el_l: 84 },
  waveR: { sh_r: '(60,-26,0)', el_r: 84 },
};

// ------------------------------------------------------------------ pieces
// Each: what it's made of, in the grown body's own measure (a child's is
// the same said smaller); `col`, its own colours ('@hat' the hat's, '@tint'
// what it's dyed, '@accent' theirs); `metal`, which of them shine; `at`:
// 'head' for what's worn there, and so drawn but once each way round.
const both = (f) => ['l', 'r'].map((s, i) => f(s, i ? -1 : 1)).join('\n');
// Its legs, for a skirt to lie on.
const legsUnder = both((s) => `m leg (th_${s},2.1) (kn_${s},1.75) (an_${s},1.3) muscle=0`);
// Whatever hangs from the shoulders to `skirt` under the belt.
const dress = (c, g, skirt, rest = '', neck = '', legs = legsUnder) => `${c} torso (hip,${n1(2.7 + g)}) (chest,${n1(2.95 + g)})${neck} wide=1.36 waist=0.95 skirt=${skirt} ${rest}\n${legs}`;
const M = (g = 0) => `m torso (hip,${2.7 + g}) (chest,${3 + g}) (neck,1.3) wide=1.36 waist=0.86`;
// The body again, `g` bigger all round, of `c`: a coat, a vest, a cuirass.
const over = (c, g, rest = '') => `${c} torso (hip,${n1(2.7 + g)}) (chest,${n1(3 + g)}) wide=1.36 waist=0.88 ${rest}`;
const hand = (s, c = 's') => `${c} hand (ha_${s},0.2,-0.5,0,1.5) blend=0`;
const shoe = (s, c = 'd', k = 1) => `${c} foot (an_${s},${n1(1.35 * k)}) len=${n1(4.3 * k)}`;
const leg = (s, c = 'b') => `${c} limb (th_${s},1.95) (kn_${s},1.65) (an_${s},1.4) blend=0`;
const ring = (c, y, r, h = 0.55, x = 0) => `${c} ball (head,${x},${y},0,${r},${h},${r}) blend=0`;
const lock = (c, ...pts) => `${c} limb ${pts.map((q) => `(${q.join(',')})`).join(' ')} blend=0.4`;
const skull = `(head,0,0,0,${R})`;
// (Hair lying close: to the nape behind, and off the face before: `y`, how
// far up the hairline is; `up`, how thick it stands.)
const cap = (y = 1.7, up = 0) => `h ball (head,-0.6,${n1(0.8 + up / 2)},0,4.5,${n1(4.1 + up / 2)},4.55) blend=0\n. ball (head,4.8,${n1(y - 4.6)},0,5.1,4.6,5)\n. box (head,3.2,-4.4,0,3.4,2.4,7)`;
const hoodOf = (c) => `${c} ball (head,-0.7,0.6,0,4.7,4.8,4.9) blend=0\n. ball (head,5.2,-0.6,0,4.7,4.1,4.1)\n${c} limb (head,-1.6,-1,0,4) (head,-1.6,-4.6,0,3.8) blend=1.4\n${c} limb (head,-3,3,0,2.4) (head,-5.2,1.6,0,1.2) blend=1.6\n. ball (head,5,-1.4,0,4.1,3.8,3.9)\n${c} limb (head,2,-4.6,1.6,1) (head,1.6,-4.8,-1.6,1) blend=0.6`;

export const PIECES = {
  // ---------------------------------------------------------------- the body
  head: { at: 'head', art: `s head ${skull} jaw=0.7 nose=1 brow=0.2 chin=0.3 ear=0\ns ball (head,-0.2,-0.4,0,3.2,3.3,4.1) blend=0.6\ns limb (head,-0.4,-2.4,0,1.6) (head,-0.5,-4.4,0,1.6)` },
  skull: { at: 'head', art: `s ball (head,-0.2,0.7,0,4.3,3.8,4) blend=1\ns box (head,1.8,-2.6,0,1.9,1.5,2.2) blend=0.7\ns limb (head,-0.5,-2,0,0.8) (head,-0.5,-4.6,0,0.8)` },
  torso: { art: `${dress('a', 0, 3.4, 'hips=b neck=s belt=e', ' (neck,1.35)')}` },
  ribs: { col: { k: '#4a4450' }, art: `k ball (chest,0,0.2,0,2,3.6,3.4) blend=0\n${[2.6, 0.6, -1.4].map((y, i) => `s ball (chest,0.2,${y},0,${n1(2.8 - i * 0.2)},0.6,${n1(4 - i * 0.4)}) blend=0`).join('\n')}\ns limb (chest,2.6,2.6,0,0.45) (chest,2.6,-1.6,0,0.45) blend=0\ns limb (neck,0,0,0,0.7) (hip,-0.8,0,0,0.8)\ns ball (hip,0,0.2,0,2,1.2,2.9) blend=0` },
  arms: { art: both((s) => `a arm (sh_${s},1.75) (el_${s},1.45) (ha_${s},1.15)\n${hand(s)}`) },
  rolled: { art: both((s) => `s arm (sh_${s},1.6) (el_${s},1.35) (ha_${s},1.1)\na limb (sh_${s},0,0.2,0,1.8) (el_${s},0,0.4,0,1.75) blend=0.6 open\n${hand(s)}`) },
  bare: { art: both((s) => `s arm (sh_${s},1.75) (el_${s},1.45) (ha_${s},1.15) muscle=0.9\n${hand(s)}`) },
  wide: { art: both((s) => `a arm (sh_${s},1.8) (el_${s},1.6) (ha_${s},1.3)\na limb (el_${s},0,0,0,1.6) (ha_${s},-0.3,0.4,0,2.3) blend=1 open\n${hand(s)}`) },
  puffed: { art: both((s) => `a arm (sh_${s},1.6) (el_${s},1.35) (ha_${s},1.1)\na ball (sh_${s},0,-0.4,0,2.3,2.4,2.2) blend=0.4\nt limb (el_${s},0,0.9,0,1.5) (el_${s},0,0.5,0,1.5) blend=0\nw limb (ha_${s},0,0.8,0,1.4) (ha_${s},0,0.3,0,1.4) blend=0\n${hand(s)}`), col: { t: '#e0b030', w: '#f0e8d8' } },
  bones: { art: both((s) => `s limb (sh_${s},1) (el_${s},0.7) blend=0\ns limb (el_${s},0.75) (ha_${s},0.65) blend=0\ns ball (ha_${s},0.2,-0.7,0,1,1.1,0.9) blend=0`) },
  legs: { art: both((s) => `${leg(s)}\n${shoe(s)}`) },
  boots: { art: both((s) => `${leg(s)}\nd limb (kn_${s},-0.1,-0.8,0,1.75) (an_${s},0,0.4,0,1.5) blend=0 open\nf limb (kn_${s},-0.1,-0.4,0,1.85) (kn_${s},-0.1,-1.2,0,1.85) blend=0 open\n${shoe(s, 'd', 1.05)}`) },
  // (Under a robe: a shorter step, or they'd swing out through it.)
  slippers: { stride: 0.5, art: both((s) => `m leg (th_${s},2.1) (kn_${s},1.75) (an_${s},1.35) muscle=0\n${shoe(s)}`) },
  greaves: { col: { g: '@legs' }, art: both((s) => `${leg(s, 'g')}\ng ball (kn_${s},0.7,0.2,0,1.6,1.5,1.9) blend=0\nd foot (an_${s},1.6) len=4.5`) },
  shins: { art: both((s) => `s leg (th_${s},1.9) (kn_${s},1.5) (an_${s},1.15) muscle=0.8\nb limb (th_${s},2.2) (kn_${s},0,0.6,0,2) blend=0.4 open\nd limb (an_${s},-0.3,-0.2,0,1.35) (an_${s},2.5,-0.6,0,1.05) blend=0.6`) },
  legbones: { art: both((s) => `s limb (th_${s},1) (kn_${s},0.8) blend=0\ns limb (kn_${s},0.9) (an_${s},0.7) blend=0\ns limb (an_${s},-0.3,-0.7,0,0.9) (an_${s},2.6,-0.9,0,0.7) blend=0.4`) },

  // (Round 159: skirts. The body again, with its hips' cloth let down: to
  // the knee, to the ankle, pleated and short. Shorts, and breeches full to
  // the shin.)
  skirt: { col: { q: '@skirthem' }, art: `a torso (hip,2.6) (chest,2.95) (neck,1.35) wide=1.36 waist=0.95 neck=s belt=e\n${legsUnder}\nb torso (hip,0,-0.4,0,3.1) (hip,0,1.6,0,2.7) wide=1.36 skirt=7.4 hem=q\nb limb (sk,0,-0.6,0,3.3) (sk,0,-6.2,0,4.3) blend=1` },
  longskirt: { stride: 0.5, col: { q: '@skirthem' }, art: `a torso (hip,2.6) (chest,2.95) (neck,1.35) wide=1.36 waist=0.95 neck=s belt=e\nb torso (hip,0,-0.4,0,3.1) (hip,0,1.6,0,2.7) wide=1.36 skirt=11 hem=q\nb limb (sk,0,-0.6,0,3.3) (sk,0,-8.6,0,4.6) blend=1` },
  kilt: { col: { j: '@buckle', p: '#5a3a22' }, art: `a torso (hip,2.6) (chest,2.95) (neck,1.35) wide=1.36 waist=0.95 neck=s belt=e\n${legsUnder}\nb torso (hip,0,-0.4,0,3) (hip,0,1.6,0,2.7) wide=1.36 skirt=6.6\nb limb (sk,0,-0.6,0,3.2) (sk,0,-5.6,0,3.7) blend=1\np box (sk,4.2,-2.4,0,0.6,1.4,1.4) blend=0 round=0.4\nj box (hip,3.4,1.6,0,0.5,0.8,0.9) blend=0` },
  shorts: { art: both((s) => `s leg (th_${s},1.9) (kn_${s},1.5) (an_${s},1.15) muscle=0.8\nb limb (th_${s},2.1) (kn_${s},0,0.4,0,2.1) blend=0.4 open\n${shoe(s)}`) },
  baggy: { art: both((s) => `b limb (th_${s},2.1) (kn_${s},2.4) (an_${s},0,1.4,0,2.3) blend=0.6\nb limb (an_${s},0,1.2,0,1.6) (an_${s},0,0.4,0,1.4) blend=0.3\n${shoe(s)}`) },
  // (Sleeves gathered at the shoulder.)
  puffs: { art: both((s) => `a arm (sh_${s},1.5) (el_${s},1.3) (ha_${s},1.1)\na ball (sh_${s},0,-0.5,0,2.2,2.3,2.1) blend=0.4\nw limb (ha_${s},0,0.8,0,1.4) (ha_${s},0,0.3,0,1.4) blend=0\n${hand(s)}`), col: { w: '#f4ecdc' } },
  longgloves: { art: both((s) => `s arm (sh_${s},1.5) (el_${s},1.3) (ha_${s},1.05) muscle=0.6\nw limb (el_${s},0,0.6,0,1.5) (ha_${s},0,0.2,0,1.25) blend=0\n${hand(s, 'w')}`), col: { w: '#f4ecdc' } },

  // ------------------------------------------------------------- everyday wear
  // A tunic's skirts, a leather belt over them.
  tunic: { col: { t: '@belt', j: '@buckle', q: '@edge' }, art: `${dress('a', 0.25, 7, 'belt=t hem=q')}\nj box (hip,3.6,1.6,0,0.5,0.9,1) blend=0` },
  shirttail: { art: dress('a', 0.2, 6) },
  // To the ankle, corded, trimmed at the hem.
  robe: { stride: 0.5, col: { r: '@robe', t: '@trim' }, art: `${dress('r', 0.3, 11.6, 'belt=t hem=t', ' (neck,1.6)', '')}\nt limb (hip,3.4,1.4,0,0.75) (hip,3.9,-2.4,0,0.7) blend=0` },
  // (Its front, for the holy ones.)
  stole: { col: { t: '@trim' }, art: `t limb (chest,3.6,2.4,0,1) (hip,3.8,1,0,1) (hip,4.6,-8,0,1) blend=0\nt ball (chest,0,3,0,2.9,0.8,3) blend=0` },
  apron: { col: { p: '@apron' }, art: `${M()}\n${legsUnder}\np box (chest,3.2,-1.2,0,0.6,2.9,2.4) blend=0 round=0.4\np box (hip,3.3,-1.8,0,0.7,4.4,3.6) blend=0 round=0.5\n${both((_, z) => `p limb (chest,2.8,1.6,${2 * z},0.7) (chest,0,3.7,${2.2 * z},0.7) blend=0`)}\np limb (hip,-2.9,1.6,-3,0.7) (hip,-3.3,1.6,0,0.7) (hip,-2.9,1.6,3,0.7) blend=0` },
  // The bib and braces of a farmer's overalls.
  bib: { col: { j: '#d8b040' }, art: `${M()}\nb box (chest,2.9,-2.2,0,0.7,2.4,2.5) blend=0 round=0.4\nb torso (hip,2.9) (chest,0,-3.4,0,2.7) wide=1.36\n${both((_, z) => `b limb (chest,2.9,0,${1.9 * z},0.55) (chest,0,3.5,${2.4 * z},0.6) (chest,-2.9,0,${1 * z},0.55) (hip,-2.6,2,0,0.6) blend=0\nj box (chest,3.4,0,${1.9 * z},0.4,0.5,0.5) blend=0`)}` },
  vest: { col: { v: '@vest', j: '@button' }, art: `${over('v', 0.35)}\n. box (chest,3,-1,0,2.4,8,1.5)\n${both((_, z) => `v limb (chest,2.6,2.2,${2.2 * z},0.7) (chest,3.1,-3,${1.9 * z},0.6) blend=0.3`)}\nj box (chest,3.4,-0.6,-1.9,0.4,0.45,0.45) blend=0\nj box (chest,3.4,-2.8,-1.9,0.4,0.45,0.45) blend=0` },
  // A long coat, open down the front, its collar up.
  coat: { col: { v: '@coat', w: '@collar', j: '#d8b040' }, art: `${dress('v', 0.45, 9)}\n. box (chest,3.6,-6,0,2.4,12,1.2)\n${both((_, z) => `w limb (chest,2.9,0.4,${1.7 * z},0.9) (chest,1.6,3.6,${2 * z},1) (chest,-1.8,3.8,0.6,1) blend=0.5`)}` },
  // The Mirefolk's: a mantle, and a cloak to the shins closed before.
  mistcloak: { stride: 0.7, col: { w: '@mantle', f: '@fringe', j: '#c8a040' }, art: `${dress('a', 0.4, 9.6, 'hem=f')}\nw limb (neck,0,0,0,1.8) (chest,-0.1,2.6,0,3.9) (chest,-0.1,0.4,0,4.6) blend=1 open\n${both((s, z) => `w ball (sh_${s},0,-0.2,${0.2 * z},2.3,2.3,2.1) blend=1`)}\nj ball (chest,3.6,2.4,0,0.8,0.9,0.9) blend=0` },
  // The Ashborn's: folded across, to the knee, a sash over the shoulder.
  ashwrap: { stride: 0.8, col: { r: '@sash', f: '@hem' }, art: `${dress('a', 0.3, 8, 'hem=f')}\nr limb (chest,0.6,3.4,-2.8,0.9) (chest,3.4,0,-0.6,0.9) (hip,3,2,2.6,0.9) (hip,-1,1.7,3.8,0.9) blend=0.3\nr limb (hip,1.4,1.8,3.9,0.9) (hip,1.8,-3,4.4,0.8) blend=0.3\nr limb (chest,0.6,3.4,-2.8,0.9) (chest,-3.3,0,-0.4,0.9) (hip,-2.9,2,2.4,0.9) blend=0.3` },
  // The Stiltfolk's vest, and a rope for a belt.
  tidewrap: { col: { v: '@vest', t: '@trim', j: '#c8a870' }, art: `${over('v', 0.3)}\n. box (chest,3,-1,0,2.6,9,2.1)\n${both((_, z) => `t limb (chest,2.2,2.6,${2.4 * z},0.6) (chest,2.8,-3,${2.5 * z},0.6) blend=0.3`)}\nj ball (hip,0.1,1.7,0,3.3,0.7,4.2) blend=0\nj limb (hip,3,1.5,-1.4,0.6) (hip,3.2,-1.8,-1.8,0.5) blend=0` },
  // A watchman's tabard over his mail.
  tabard: { col: { r: '@tabard', w: '@device' }, art: `${M(0.1)}\nr box (chest,3.3,-1,0,0.6,3.6,2.2) blend=0 round=0.3\nr box (hip,3.2,-1.4,0,0.6,3.8,2.4) blend=0 round=0.3\nr box (chest,-3.2,-1,0,0.6,3.6,2.6) blend=0 round=0.3\nr box (hip,-3,-1,0,0.6,3.4,2.6) blend=0 round=0.3\nw box (chest,3.8,0,0,0.5,1.3,0.7) blend=0\nw box (chest,3.8,0.3,0,0.5,0.5,1.4) blend=0\ne ball (hip,0.1,1.7,0,3.6,0.7,3.9) blend=0` },
  sash: { col: { r: '@accent' }, art: `r limb (chest,0.4,3.4,-2.8,0.8) (chest,3.2,0,-0.6,0.8) (hip,2.6,2,2.4,0.8) (hip,0,1.5,3.4,0.8) blend=0.3\nr limb (chest,0.4,3.4,-2.8,0.8) (chest,-3.1,0,-0.4,0.8) (hip,-2.6,2,2.2,0.8) blend=0.3` },
  // A hunter's strap, and the quiver on it.
  quiver: { col: { t: '#5a3a1e', f: '#e8e0d0', q: '#7a5232' }, art: `t limb (chest,0.4,3.4,-2.8,0.6) (chest,3.2,0,-0.6,0.6) (hip,2.6,2,2.4,0.6) blend=0.3\nt limb (chest,0.4,3.4,-2.8,0.6) (chest,-3.1,0,-0.4,0.6) blend=0.3\nq limb (chest,-4,-4,1.6,1.4) (chest,-4.4,3,-2,1.5) blend=0\nf limb (chest,-4.4,4,-2.4,0.6) (chest,-4.5,6.4,-3.4,0.8) blend=0\nf limb (chest,-4.9,4,-1.8,0.6) (chest,-5.2,6.8,-1.6,0.8) blend=0` },
  kerchief: { col: { n: '@neck' }, art: `n ball (chest,0.2,3.5,0,2.5,1,2.6) blend=0\nn limb (chest,2.5,3,0,1) (chest,3.3,1,0,0.4) blend=0.3` },
  collar: { col: { w: '#e8e0d0' }, art: `w ball (chest,0.2,3.6,0,2.3,0.8,2.5) blend=0\n${both((_, z) => `w limb (chest,2.4,3.3,${0.5 * z},0.6) (chest,2.9,2.1,${1.5 * z},0.5) blend=0.2`)}` },
  cape: { col: { r: '@cape', j: '#d8b040' }, art: `r limb (tail,0,0.6,0,2.6) (tail,-1.4,-6,0,2.6) (tail,-2.6,-15.4,0,2.6) blend=2\n${both((_, z) => `r limb (tail,0.6,0.6,${2.6 * z},1.7) (tail,-1.2,-6,${3.4 * z},1.8) (tail,-2.4,-15.2,${4.2 * z},2) blend=1.6\nr limb (chest,1.4,3.4,${2 * z},0.9) (chest,0,2.8,${3.8 * z},1.4) (tail,0.4,0,${3.4 * z},1.6) blend=0.8\nj ball (chest,2.7,3,${1.9 * z},0.7,0.7,0.7) blend=0`)}` },
  broad: { art: both((s, z) => `a ball (sh_${s},0,0,${0.6 * z},2.4,2.2,2) blend=0.6`) },

  // (Round 159.)
  frock: { col: { w: '#f4ecdc' }, art: `${dress('a', 0.15, 8.6, 'belt=c neck=s hem=w', ' (neck,1.35)')}\na limb (sk,0,-0.6,0,3.4) (sk,0,-7.2,0,4.7) blend=1\ns ball (chest,1.2,3,0,2,1,2.2) blend=0\nw limb (chest,2.8,2,-1.8,0.5) (chest,3.4,1.6,0,0.5) (chest,2.8,2,1.8,0.5) blend=0` },
  ballgown: { stride: 0.4, col: { w: '#f8f0e4', j: '#e0b848' }, art: `${dress('a', 0.1, 11.4, 'neck=s belt=c', ' (neck,1.35)', '')}\na limb (sk,0,0,0,3.2) (sk,0,-5,0,5) (sk,0,-9.4,0,6.2) blend=1.4\nw limb (sk,0,-9.6,0,6.3) (sk,0,-10,0,6.3) blend=0 open\ns ball (chest,0.2,3,0,2.9,1.2,4.4) blend=0\nw ball (chest,0.2,1.7,0,3.3,0.6,4.7) blend=0\nj ball (chest,3.1,2.9,0,0.4,0.6,0.7) blend=0` },
  bodice: { col: { v: '@body' }, art: `${over('v', 0.3)}\n. box (chest,2.4,3.4,0,3.4,2.3,3)\n. box (chest,-2.4,3.6,0,3,1.8,3)` },
  pinafore: { col: { p: '#ece6d8' }, art: `${M()}\n${legsUnder}\np box (chest,3.2,-1.2,0,0.6,2.9,2.4) blend=0 round=0.4\np limb (sk,1.2,-0.6,0,3) (sk,1.6,-5.4,0,3.9) blend=1\n. box (sk,-3.4,-3,0,4,7,7)\n${both((s, z) => `p limb (chest,2.8,1.6,${2 * z},0.7) (chest,0,3.7,${2.4 * z},0.7) (chest,-2.8,1,${1.6 * z},0.7) blend=0\np ball (sh_${s},0,0.6,${0.4 * z},2.2,1.1,1.8) blend=0`)}\np limb (hip,-2.9,1.6,-2.6,0.7) (hip,-3.4,1.6,0,1) (hip,-2.9,1.6,2.6,0.7) blend=0` },
  shawl: { col: { w: '@accent' }, art: `w limb (neck,0,-0.4,0,1.9) (chest,-0.3,2,0,3.9) (chest,-0.5,0,0,4.7) blend=1 open\n${both((s, z) => `w ball (sh_${s},0,-0.4,${0.2 * z},2.3,2.5,2.1) blend=1\nw limb (chest,1.4,3,${2.6 * z},1) (chest,3.6,0,0,0.9) blend=0.6`)}\nw limb (chest,3.8,0,0.2,1) (chest,4,-3.4,-0.9,0.8) blend=0.4\nw limb (chest,-3,1,0,1.6) (chest,-3.8,-4,0,0.8) blend=1` },
  poncho: { art: `a limb (neck,0,-0.4,0,1.9) (chest,0,2.2,0,3.9) (chest,0.1,-1.4,0,5.4) (hip,0.2,-0.6,0,5.6) blend=1 open\n${both((s, z) => `a ball (sh_${s},0,-0.4,${0.3 * z},2.4,2.5,2.1) blend=1`)}\nc ball (chest,0.2,3.6,0,2.4,0.7,2.5) blend=0` },
  waistcoat: { col: { v: '@body', t: '@belt', j: '@buckle' }, art: `${dress('v', 0.35, 5.2, 'belt=t')}\n. box (chest,3.4,1.8,0,2.4,2.6,1.1)\nj box (hip,3.7,1.6,0,0.5,0.9,1) blend=0\n${both((s, z) => `v ball (sh_${s},0,0.3,${0.2 * z},2.1,1.7,1.9) blend=0`)}` },
  doublet: { col: { t: '@belt', q: '@accent', j: '#e0b848' }, art: `${dress('a', 0.35, 5, 'belt=t')}\na ball (chest,0.2,3.7,0,2.4,1,2.5) blend=0\n${both((s, z) => `q ball (sh_${s},-0.1,0.9,${0.1 * z},2.2,1,2) blend=0`)}\n${[2.6, 0.6, -1.4, -3.4].map((y) => `j ball (chest,3.7,${y},0,0.45,0.5,0.5) blend=0`).join('\n')}` },
  braces: { col: { j: '#d8b040' }, art: `${M()}\nb torso (hip,2.95) (chest,0,-3.6,0,2.7) wide=1.36\n${both((_, z) => `c line (hip,3.6,1.8,${2 * z}) (chest,3.8,0,${2 * z}) (chest,1.6,3.6,${2.2 * z}) (chest,-1.6,3.6,${2 * z}) (chest,-3.8,0,${1 * z}) (hip,-3.6,1.8,0.2) w=1\nj dot (hip,4,1.8,${2 * z}) size=1x1`)}` },
  kaftan: { stride: 0.7, col: { t: '#e0b848' }, art: `${dress('a', 0.35, 10, 'belt=c hem=t')}\nc limb (chest,3.3,2.6,0,0.9) (hip,3.7,1,0,0.9) (hip,4.6,-7,0,0.9) blend=0\n${both((_, z) => `t limb (chest,3.2,2.4,${1.1 * z},0.45) (hip,3.5,1,${1.1 * z},0.45) (hip,4.4,-7,${1.2 * z},0.45) blend=0`)}\nt ball (chest,0.2,3.6,0,2.4,0.7,2.5) blend=0` },
  toga: { stride: 0.5, col: { j: '#e0b848' }, art: `${dress('a', 0.35, 11, 'hem=c', '', '')}\ns ball (chest,0.4,2.6,2.8,2.6,1.7,2.4) blend=0\na limb (chest,0,3,-3,2.1) (chest,2.4,0,-0.6,2) (hip,1.8,1,3,1.9) blend=1\na limb (chest,0,3,-3,2.1) (chest,-2,0,-0.6,2) (hip,-1.4,1,3,1.9) blend=1\nc limb (chest,1.4,4,-1.6,0.6) (chest,4,0.6,0.6,0.6) (hip,3.6,2.4,3.6,0.6) blend=0\na limb (sh_r,0,0.4,0,2.3) (sh_r,-0.6,-5,0,2.1) blend=0.6 open\nj ball (chest,2.2,3,-2.8,0.8,0.8,0.8) blend=0` },
  tailcoat: { col: { v: '@body', w: '#f8f4ea', j: '@accent' }, art: `${over('v', 0.4)}\n. box (chest,3.4,-1.6,0,2.4,8,1.4)\n. box (hip,4,-1,0,3.6,3,6)\n${both((_, z) => `v limb (hip,-2,1,${2 * z},1.8) (hip,-3,-4,${2 * z},1.7) (hip,-3.4,-8.6,${1.7 * z},1) blend=0.8\nv limb (chest,2.9,1,${1.9 * z},0.9) (chest,1.4,3.6,${2 * z},0.9) (chest,-1.8,3.7,0.6,0.9) blend=0.5`)}\nw limb (chest,2.7,3,0,1.1) (chest,3.4,0,0,0.9) blend=0.4\nj ball (chest,3.9,2,0,0.5,0.6,0.6) blend=0` },

  // ------------------------------------------------------------------ armour
  plate: { metal: 'gk', col: { g: '@body', k: '@steel', e: '#4a3020' }, art: `${dress('k', 0.3, 5.4, 'belt=e')}\ng ball (chest,0.2,0,0,3.5,3.3,4.5) blend=0\n${both((s, z) => `g ball (sh_${s},0,0,${0.4 * z},2.5,2.3,2.3) blend=0\ng limb (el_${s},0,-0.6,0,1.8) (ha_${s},0,0.9,0,1.6) blend=0`)}` },
  pauldrons: { metal: 'g', col: { g: '#5a4a80' }, art: both((s, z) => `g ball (sh_${s},0,0.6,${0.3 * z},2.6,1.9,2.3) blend=0`) },
  jerkin: { col: { g: '@body', t: '#3a2414', j: '#c8a850' }, art: `${dress('g', 0.35, 5.4, 'belt=t')}\nj box (hip,3.7,1.6,0,0.5,0.9,1) blend=0\n${both((s, z) => `g ball (sh_${s},0,0.1,${0.2 * z},2.1,1.9,2) blend=0`)}` },
  gown: { col: { g: '#3a2a4a', t: '#c8a030' }, art: `${dress('g', 0.45, 9, 'hem=t')}\nt limb (chest,3.6,2.6,0,0.8) (hip,3.7,1,0,0.75) (hip,4.4,-5,0,0.75) blend=0\nt ball (chest,0,3.3,0,2.8,0.8,3) blend=0` },
  kavsuit: { metal: 'g', col: { g: '@body', t: '#4a4870', c: '#5ad8f0!' }, art: `${over('g', 0.4)}\nt ball (chest,0,3,0,2.9,0.9,3.6) blend=0\n${both((s, z) => `g ball (sh_${s},0,0.3,${0.2 * z},2.3,2,2.1) blend=0\nc line (sh_${s},-1.6,-0.6,${2.4 * z}) (sh_${s},1.6,-0.6,${2.4 * z}) w=1`)}\nc box (chest,4.5,-1.4,0,0.7,2.9,0.45) blend=0\nc box (chest,-4.2,0.4,0,0.7,0.45,2.6) blend=0` },
  // On the off arm (their right: what's wielded is in the left, as we see
  // it from in front, on the right).
  round: { metal: 'j', col: { q: '@shield', t: '#5a3a1a', j: '#e8d8a0' }, art: 't ball (ha_r,2.6,2.2,-1,4,4,0.7) blend=0\nq ball (ha_r,2.6,2.2,-0.4,3.2,3.2,0.7) blend=0\nj ball (ha_r,2.6,2.2,0.4,1.1,1.1,0.7) blend=0', front: 't ball (ha_r,2,2,-0.4,0.7,4,4) blend=0\nq ball (ha_r,2.6,2,-0.4,0.7,3.2,3.2) blend=0\nj ball (ha_r,3.4,2,-0.4,0.7,1.1,1.1) blend=0' },
  kite: { metal: 'j', col: { q: '@shield', t: '@rim', j: '#c8c8d4' }, art: 't ball (ha_r,2.6,3,-1,3.4,2.7,0.7) blend=1\nt limb (ha_r,2.6,2.4,-1,2.8) (ha_r,2.6,-2.6,-1,0.6) blend=1\nq ball (ha_r,2.6,3,1.4,2.6,2,0.7) blend=1\nq limb (ha_r,2.6,2,1,1.9) (ha_r,2.6,-1.4,1,0.4) blend=1\nj ball (ha_r,2.6,2.6,3,1,1,0.6) blend=0', front: 't ball (ha_r,2,3,-0.4,0.7,2.7,3.4) blend=1\nt limb (ha_r,2,2.4,-0.4,2.8) (ha_r,2,-2.6,-0.4,0.6) blend=1\nq ball (ha_r,4.4,3,-0.4,0.7,2,2.6) blend=1\nq limb (ha_r,3.6,2,-0.4,1.9) (ha_r,3.6,-1.4,-0.4,0.4) blend=1\nj ball (ha_r,6,2.6,-0.4,0.6,1,1) blend=0' },

  // -------------------------------------------------------------------- hair
  short: { at: 'head', art: `${cap(1.9, 0.3)}\nh limb (head,2.6,3.5,-1.6,1.1) (head,3.7,3,0.8,0.9) (head,3.8,2.2,2,0.6) blend=0.6` },
  sidepart: { at: 'head', art: `${cap(2.2, 0.5)}\nh limb (head,1,3.9,-1.4,1.1) (head,3.2,3.5,0.4,1.1) (head,3.4,2.6,3,0.9) (head,2,0.4,4.2,0.6) blend=0.6` },
  long: { at: 'head', art: `${cap(1.9)}\nh limb (head,-1.8,0,0,3.7) (head,-2.6,-4,0,2.9) (head,-3,-7.8,0,1.9) blend=1\n${both((_, z) => lock('h', ['head', -0.2, 1.6, 4 * z, 1.1], ['head', 0.2, -3, 4.1 * z, 1.1], ['head', 0.8, -6.8, 3.6 * z, 0.7]))}\nh limb (head,2.4,3.4,-1.4,1) (head,3.6,2.7,1.4,0.8) blend=0.5` },
  wavy: { at: 'head', art: `${cap(2.1, 0.4)}\nh limb (head,1.6,4.2,-1.4,1.2) (head,3.4,3.6,1,1) (head,3,2,3.4,0.9) blend=0.6\n${both((_, z) => `h ball (head,-0.2,0.2,${4.3 * z},1.6,1.8,1.1) blend=0.3\nh ball (head,0.1,-2.6,${4.4 * z},1.6,1.5,1.2) blend=0.3\nh ball (head,-0.6,-4.8,${3.8 * z},1.5,1.2,1.2) blend=0.3`)}\nh ball (head,-2.8,-3,0,2.2,3,3.9) blend=0.6` },
  braids: { at: 'head', art: `${cap(2)}\n${both((_, z) => [0, 1, 2, 3].map((i) => `h ball (head,${n1(0.2 + i * 0.3)},${n1(-1.6 - i * 2)},${4.3 * z},${n1(1.25 - i * 0.12)},1.2,${n1(1.15 - i * 0.1)}) blend=0`).join('\n') + `\nc ball (head,1.2,-9.2,${4.3 * z},0.8,0.7,0.8) blend=0`)}` },
  ponytail: { at: 'head', art: `${cap(2.2)}\nc ball (head,-4.8,2,0,0.9,1,1) blend=0\nh limb (head,-5.2,2.2,0,1.2) (head,-6.8,0,0,1.6) (head,-6.4,-4,0,1.4) (head,-5.6,-6.8,0,0.5) blend=0.6` },
  bun: { at: 'head', art: `${cap(2.2)}\nh ball (head,-2.6,5.4,0,2.2,2,2.2) blend=0` },
  afro: { at: 'head', art: `h ball (head,-1,2,0,5.4,5.2,6.2) blend=0\nh ball (head,-1.8,-0.6,0,4.4,3.8,5.8) blend=1\n${[[1.6, 5.6, 2.6], [-2, 6, -2], [-3.6, 4, 3.4], [2.4, 4.4, -3.4], [-0.6, 1.6, 6], [-0.6, 1.6, -6], [-5.4, 1, 0], [-1.6, -2.4, 5], [-1.6, -2.4, -5]].map((q) => `h ball (head,${q.join(',')},1.8,1.7,1.8) blend=0`).join('\n')}\n. ball (head,5.4,-2,0,5.6,4.2,4.4)` },
  pigtails: { at: 'head', art: `${cap(1.8)}\n${both((_, z) => `c ball (head,-0.8,1.4,${4.7 * z},0.8,0.8,0.7) blend=0\nh limb (head,-0.8,1.2,${5.4 * z},0.8) (head,-0.6,-1.4,${6.4 * z},1.2) (head,-0.4,-4.6,${6.2 * z},0.4) blend=0.5`)}\nh limb (head,2.6,3.8,-1.6,1) (head,3.8,2.4,0,0.8) (head,2.8,3.6,1.8,1) blend=0.4` },
  curly: { at: 'head', art: `${cap(2.2)}\n${[[2.6, 3.4, 0], [2.4, 3.2, 2.4], [2.4, 3.2, -2.4], [0.4, 4.6, 1.6], [0.4, 4.6, -1.6], [0, 2, 4.4], [0, 2, -4.4], [-0.6, -0.8, 4.6], [-0.6, -0.8, -4.6], [-2, 4, 0], [-3.6, 1.6, 2], [-3.6, 1.6, -2], [-3.6, -1.6, 2.4], [-3.6, -1.6, -2.4]].map(([x, y, z]) => `h ball (head,${x},${y},${z},1.7,1.6,1.7) blend=0`).join('\n')}` },
  mohawk: { at: 'head', col: { f: '@shaved' }, art: `f ball (head,-0.5,1,0,4,3.8,3.8) blend=0\n${[[2.6, 4, 40], [1, 5, 15], [-1, 5.2, -10], [-2.8, 4.4, -40], [-4, 2.4, -70]].map(([x, y, a]) => `h limb (head,${n1(x * 0.8)},${n1(y * 0.75)},0,1.2) (head,${n1(x + Math.sin(a / 57.3) * 2)},${n1(y + 1.8)},0,0.6) blend=0.3`).join('\n')}` },
  spiky: { at: 'head', art: `${cap(2.2)}\n${[[1, 4.6, 0, 6], [3, 3.4, 0, 20], [2.6, 3, 2.6, 34], [2.6, 3, -2.6, 34], [0.4, 4.6, 1.2, 4], [0.2, 4.2, -2.6, 0], [-0.4, 3.6, 3.6, -10], [-2, 4.2, 0, -30], [-3.6, 2.6, 2, -60], [-3.6, 2.6, -2, -60], [-4.2, 0, 0, -90]].map(([x, y, z, a]) => `h limb (head,${x},${y},${z},1.3) (head,${n1(x + Math.sin(a / 57.3) * 2.8)},${n1(y + Math.cos(a / 57.3) * 2.8)},${n1(z * 1.25)},0.3) blend=0.3`).join('\n')}` },
  topknot: { at: 'head', art: `${cap(2.5)}\nc ball (head,-1,5,0,1,0.7,1) blend=0\nh limb (head,-1,5.4,0,0.9) (head,-1.2,7.2,0,1.4) (head,-2.2,8.4,0,0.7) blend=0.4` },
  undercut: { at: 'head', col: { f: '@shaved' }, art: `f ball (head,-0.7,0.8,0,3.9,3.9,3.9) blend=0\nh limb (head,-2.6,3.4,0,1.8) (head,0.6,4.4,0,2) (head,3,3.8,0.8,1.5) (head,3.7,2.4,2.4,0.7) blend=0.8\nh ball (head,-0.4,3.8,0,3,1.6,2.8) blend=0.6` },

  // (Round 159.)
  bob: { at: 'head', art: `${cap(1.5)}\nh limb (head,-1.8,0,0,3.7) (head,-1.9,-1.5,0,3.1) blend=1\n${both((_, z) => `h limb (head,0.6,1.8,${3.9 * z},1.3) (head,1,-0.8,${4.1 * z},1.3) (head,1.3,-2.6,${3.9 * z},1.1) blend=0.5`)}\nh limb (head,3.6,2.2,-2.4,1.1) (head,4.1,2,0,1.1) (head,3.6,2.2,2.4,1.1) blend=0.5` },
  pixie: { at: 'head', art: `${cap(2, 0.4)}\nh limb (head,1,4.2,2,1.2) (head,3.3,3.4,0.4,1.2) (head,3.8,1.6,-2.4,0.9) (head,2.6,0,-3.6,0.6) blend=0.6\nh limb (head,1,1,4.2,0.8) (head,1.4,-1.4,3.8,0.5) blend=0.3` },
  shaggy: { at: 'head', art: `${cap(2, 0.7)}\nh limb (head,-1.8,0,0,3.9) (head,-2.2,-2,0,3.2) blend=1\n${both((_, z) => `h limb (head,0.4,1.6,${4.2 * z},1.4) (head,0.8,-1.4,${4.5 * z},1.2) (head,1,-3.8,${4.8 * z},0.4) blend=0.4\nh limb (head,-1.6,-1,${4 * z},1.4) (head,-2,-5.4,${4 * z},0.4) blend=0.4`)}\n${[[3.6, 1.6, -2.4], [4.2, 1.4, -0.6], [4, 1.6, 1.4]].map(([x, y, z]) => `h limb (head,2,4,${z * 0.6},1.2) (head,${x},${y},${z},0.6) blend=0.4`).join('\n')}` },
  slick: { at: 'head', art: `${cap(2.9)}\nh limb (head,2.6,3.6,0,1.4) (head,-1,4.4,0,1.7) (head,-4,2.4,0,1.4) blend=1\nh limb (head,-3.4,-1.4,0,2) (head,-4.2,-3.8,0,0.9) blend=0.8` },
  sidebraid: { at: 'head', art: `${cap(2)}\nh limb (head,1.2,4,-1.6,1.2) (head,3.4,3.3,0.6,1.1) (head,3,1.6,3.4,0.9) blend=0.6\n${[0, 1, 2, 3, 4].map((i) => `h ball (head,${n1(1 + i * 0.5)},${n1(-1.6 - i * 1.9)},${n1(4.2 - i * 0.2)},${n1(1.6 - i * 0.14)},1.3,${n1(1.5 - i * 0.12)}) blend=0`).join('\n')}\nc ball (head,3.4,-10.8,3.2,0.9,0.7,0.9) blend=0` },
  crownbraid: { at: 'head', art: `${cap(2.1)}\n${Array.from({ length: 13 }, (_, i) => { const a = -1.9 + (i * 3.8) / 12; return `h ball (head,${n1(Math.cos(a) * 3.4 - 0.4)},${n1(2.5 + Math.cos(a) * 0.8)},${n1(Math.sin(a) * 4.2)},1.3,1.1,1) blend=0`; }).join('\n')}` },
  twinbuns: { at: 'head', art: `${cap(1.7)}\n${both((_, z) => `c ball (head,-1,4,${3.2 * z},1.2,0.9,1.2) blend=0\nh ball (head,-1.4,5.6,${3.9 * z},2.1,2,2) blend=0`)}\nh limb (head,3.6,2.4,-2.2,1) (head,4.1,2.2,0,1) (head,3.6,2.4,2.2,1) blend=0.5` },
  halfup: { at: 'head', art: `${cap(2.2)}\nc ball (head,-2,4.7,0,1.5,0.7,1.5) blend=0\nh ball (head,-2.2,6.3,0,1.8,1.6,1.8) blend=0\nh limb (head,-1.8,0,0,3.7) (head,-2.6,-4,0,2.8) (head,-3,-7.4,0,1.8) blend=1\n${both((_, z) => lock('h', ['head', -0.4, 0.6, 4.1 * z, 1], ['head', 0, -3.4, 4 * z, 1], ['head', 0.6, -6.4, 3.4 * z, 0.6]))}` },
  locs: { at: 'head', art: `${cap(2.2, 0.5)}\n${[[1.4, 4.3], [-0.4, 4.6], [-2.2, 4.1], [-3.8, 2.6], [-4.4, 0.8]].flatMap(([x, z], i) => [1, -1].map((g) => `h limb (head,${x},1.4,${z * g},0.9) (head,${n1(x - 0.2)},-3,${n1(z * g * 1.08)},0.9) (head,${x},${n1(-6 - ((i * 7 + (g > 0 ? 3 : 0)) % 5) * 0.4)},${n1(z * g)},0.6) blend=0`)).join('\n')}\nc ball (head,1.4,-4.6,4.6,1,0.5,1) blend=0\nc ball (head,-0.4,-5,-4.9,1,0.5,1) blend=0` },
  ringlets: { at: 'head', art: `${cap(2.1, 0.3)}\nh limb (head,1.4,4.2,-1.4,1.2) (head,3.4,3.4,0.8,1) (head,3,1.8,3.2,0.8) blend=0.6\n${both((_, z) => [[0.9, 4.5], [-1.4, 4.5]].flatMap(([x, w], k) => [0, 1, 2, 3].map((i) => `h ball (head,${n1(x + (i % 2) * 0.3)},${n1(0.2 - i * 1.9 - k * 0.8)},${n1(w * z)},1.35,1.05,1.2) blend=0`)).join('\n'))}\nh ball (head,-3,-2.4,0,2,4,3.8) blend=0.6` },
  hime: { at: 'head', art: `${cap(1.6)}\nh limb (head,-1.8,0,0,3.8) (head,-2.6,-4,0,3.4) (head,-3,-9.6,0,3.3) blend=1\n${both((_, z) => `h limb (head,1.2,2,${3.9 * z},1.2) (head,1.5,-3.8,${3.9 * z},1.2) blend=0`)}\nh box (head,3.9,2.5,0,0.8,1.1,3) blend=0.4 round=0.6` },
  swept: { at: 'head', art: `${cap(2.1, 0.6)}\nh limb (head,1.4,4.6,2,1.3) (head,3.6,3.4,-0.4,1.2) (head,3.2,1.6,-3,1.2) blend=0.6\nh limb (head,2,1.4,-3.8,1.4) (head,1.4,-2.6,-4.4,1.8) (head,2,-6,-3.8,1.6) (head,2.6,-8.6,-3,0.6) blend=0.6\nh limb (head,-2.4,-1,0,3.2) (head,-1.6,-4,-2,2.2) blend=1` },
  cornrows: { at: 'head', col: { f: '@shaved' }, art: `f ball (head,-0.6,0.8,0,4.3,4,4.3) blend=0\n. ball (head,4.8,-2.4,0,5.1,4.6,5)\n${[-3.4, -1.7, 0, 1.7, 3.4].map((z) => `h limb (head,${n1(3.2 - Math.abs(z) * 0.4)},${n1(3.4 - Math.abs(z) * 0.3)},${z},0.6) (head,0,${n1(5 - Math.abs(z) * 0.35)},${n1(z * 1.05)},0.65) (head,-4,${n1(2 - Math.abs(z) * 0.2)},${n1(z * 0.8)},0.65) (head,-4.6,-2.4,${n1(z * 0.8)},0.7) (head,-4.6,-5.6,${n1(z * 0.8)},0.5) blend=0`).join('\n')}` },
  tonsure: { at: 'head', art: `${cap(1.9)}\n. ball (head,-0.4,5.6,0,3.7,2.5,3.7)` },
  receding: { at: 'head', art: `${cap(1.9)}\n. ball (head,1.6,5,0,4.6,3,3.3)` },
  buzz: { at: 'head', col: { f: '@shaved' }, art: `f ball (head,-0.6,0.8,0,4.3,4,4.3) blend=0\n. ball (head,4.8,-2.6,0,5.1,4.6,5)\n. box (head,3.2,-4.4,0,3.4,2.4,7)` },

  // ------------------------------------------------------------------ beards
  full: { at: 'head', art: `h ball (head,1.1,-3.2,0,3.3,2,3.3) blend=0\n. ball (head,4.4,-0.6,0,3.6,2.1,3.2)\nh limb (head,4,-2.3,-1.5,0.45) (head,4.5,-2,0,0.4) (head,4,-2.3,1.5,0.45) blend=0.2\n${both((_, z) => `h limb (head,0.4,0,${3.5 * z},0.6) (head,0.8,-2.2,${3.2 * z},0.9) blend=0.4`)}` },
  longbeard: { at: 'head', art: `h ball (head,1.1,-3.2,0,3.3,2,3.3) blend=0\n. ball (head,4.4,-0.6,0,3.6,2.1,3.2)\nh limb (head,4,-2.3,-1.5,0.45) (head,4.5,-2,0,0.4) (head,4,-2.3,1.5,0.45) blend=0.2\nh limb (head,1.8,-3.4,0,2.9) (head,2.8,-6.4,0,2.1) (head,3,-9,0,0.6) blend=0.8` },
  goatee: { at: 'head', art: 'h ball (head,3.6,-2.2,0,0.7,0.5,1.5) blend=0\nh limb (head,3.2,-3.6,0,1.1) (head,3.4,-5.2,0,0.5) blend=0.3' },
  chinstrap: { at: 'head', art: both((_, z) => `h limb (head,0.2,-0.4,${3.5 * z},0.7) (head,0.8,-2.8,${2.6 * z},0.8) (head,3,-4,0,0.9) blend=0.4`) },
  mustache: { at: 'head', art: both((_, z) => `h limb (head,4.2,-1.8,0,0.6) (head,3.4,-2.2,${1.8 * z},0.7) (head,3,-3.2,${2.4 * z},0.4) blend=0.3`) },

  // (Round 159.)
  mutton: { at: 'head', art: both((_, z) => `h limb (head,0.4,0.4,${3.5 * z},0.7) (head,0.8,-2,${3.5 * z},1.2) (head,2.2,-3.4,${2.5 * z},0.9) blend=0.4\nh limb (head,4.2,-1.8,0,0.5) (head,3.4,-2.2,${1.8 * z},0.7) blend=0.3`) },
  vandyke: { at: 'head', art: `${both((_, z) => `h limb (head,4.2,-1.8,0,0.6) (head,3.6,-2,${1.8 * z},0.6) (head,3.2,-1.2,${2.8 * z},0.35) blend=0.2`)}\nh limb (head,3.4,-3.8,0,0.9) (head,3.6,-6,0,0.4) blend=0.3` },
  forked: { at: 'head', art: `h ball (head,1.1,-3.2,0,3.3,2,3.3) blend=0\n. ball (head,4.4,-0.6,0,3.6,2.1,3.2)\nh limb (head,4,-2.3,-1.5,0.45) (head,4.5,-2,0,0.4) (head,4,-2.3,1.5,0.45) blend=0.2\n${both((_, z) => `h limb (head,2,-4,${1 * z},1.7) (head,2.8,-6.6,${1.8 * z},1.3) (head,3,-9,${2.4 * z},0.4) blend=0.2`)}` },
  braidbeard: { at: 'head', art: `h ball (head,1.1,-3.2,0,3.3,2,3.3) blend=0\n. ball (head,4.4,-0.6,0,3.6,2.1,3.2)\nh limb (head,4,-2.3,-1.5,0.45) (head,4.5,-2,0,0.4) (head,4,-2.3,1.5,0.45) blend=0.2\n${[0, 1, 2].map((i) => `h ball (head,${n1(3 + i * 0.2)},${n1(-5.6 - i * 1.6)},0,${n1(1.4 - i * 0.2)},1,${n1(1.4 - i * 0.2)}) blend=0`).join('\n')}\nc ball (head,3.5,-9.8,0,0.8,0.6,0.8) blend=0` },
  bushy: { at: 'head', art: `h ball (head,1.6,-4.2,0,3.4,3.2,4) blend=0\n. ball (head,4.4,-0.4,0,3.6,2,3.2)\n${both((_, z) => `h limb (head,0.4,0,${3.7 * z},0.9) (head,0.8,-2.6,${3.8 * z},1.4) blend=0.4\nh limb (head,4.4,-2,0,0.5) (head,3.9,-2.6,${1.9 * z},0.8) blend=0.2`)}` },
  handlebar: { at: 'head', art: both((_, z) => `h limb (head,4.2,-1.8,0,0.6) (head,3.6,-2.2,${1.9 * z},0.7) (head,3,-1,${3.4 * z},0.4) blend=0.3`) },

  // -------------------------------------------------------------------- hats
  // (`brim`: how far up the head it sits; no hair above that shows.)
  straw: { at: 'head', brim: 2, col: { q: '#dcb850', t: '#a0602a' }, art: `${ring('q', 1.9, 7.6, 0.75)}\nq ball (head,-0.1,3.4,0,4.4,2.7,4.4) blend=0.4\n${ring('t', 2.9, 4.9, 0.75)}` },
  helmet: { at: 'head', brim: -4, metal: 'g', col: { g: '@hattint', c: '@accent' }, art: `g ball (head,-0.3,1.2,0,4.7,4.5,4.7) blend=0\ng limb (head,-1.2,0,0,3.9) (head,-1,-2.8,0,3.6) blend=1\n. ball (head,5,-1.4,0,4.4,3.5,3.4)\n${both((_, z) => `g limb (head,1.4,0.4,${3.8 * z},0.9) (head,1.8,-2.6,${3.2 * z},0.8) blend=0.4`)}\nc limb (head,3.4,4.6,0,0.9) (head,0,5.9,0,1.2) (head,-3.4,4.6,0,1.1) (head,-4.9,2,0,0.7) blend=0.8` },
  chef: { at: 'head', brim: 2.4, col: { w: '#f4f4f0', f: '#dcdcd6' }, art: `f ball (head,-0.2,3,0,4.4,1.3,4.4) blend=0\n${[[1.8, 0], [-0.4, 2.2], [-0.4, -2.2], [-2.6, 0]].map(([x, z]) => `w ball (head,${x},6.2,${z},2.6,2.5,2.6) blend=0.3`).join('\n')}` },
  miner: { at: 'head', brim: 1.6, metal: 'q', col: { q: '#d0a838', l: '#fff8a0!', k: '#4a3a20' }, art: `q ball (head,-0.2,2.8,0,4.7,3.4,4.7) blend=0\n${ring('q', 2.7, 5.8, 0.6)}\nk ball (head,4,3.6,0,1.2,1.4,1.4) blend=0\nl ball (head,5,3.8,0,0.7,1,1) blend=0` },
  cap: { at: 'head', brim: 1.8, col: { q: '#4a5a7a', k: '#2a3a5a' }, art: `q ball (head,-0.5,2.4,0,4.8,3,4.8) blend=0\nk ball (head,4.2,1.7,0,2.4,0.6,3) blend=0` },
  feather: { at: 'head', brim: 2.2, col: { q: '#4a3a5a', t: '#c8a030', w: '#f4ecd8' }, art: `q ball (head,0,2.4,0,7,0.8,6.4) blend=0\nq ball (head,-0.3,3.8,0,4.2,2.6,4.2) blend=0.4\n${ring('t', 3.1, 4.6, 0.6)}\nw limb (head,-1,4,4.3,0.7) (head,-3.4,7,4.6,1) (head,-6.4,8,4.4,0.6) blend=0.3` },
  scarf: { at: 'head', brim: 1.6, col: { q: '#dccaa6', t: '#b8a07c' }, art: `q ball (head,-0.4,1.4,0,4.8,4.5,4.9) blend=0\nq limb (head,-2.6,0,0,3.6) (head,-3.2,-4.8,0,3) (head,-3.4,-7.4,0,2.4) blend=1 open\n. ball (head,4.8,-1.6,0,3.4,3.6,3.9)\nt limb (head,3.6,2.6,-2,0.6) (head,4.3,2.8,0,0.6) (head,3.6,2.6,2,0.6) blend=0` },
  fur: { at: 'head', brim: 1.6, col: { q: '#5a3e2a', f: '#c0a080' }, art: `q ball (head,-0.4,3.6,0,4.4,2.9,4.4) blend=0\nf ball (head,-0.2,2.9,0,5.2,1.3,5.2) blend=0\n${both((_, z) => `f limb (head,-0.8,1,${4.4 * z},1.2) (head,-0.6,-1.8,${4.3 * z},1) blend=0`)}` },
  beret: { at: 'head', brim: 2, col: { q: '@hat' }, hat: '#8a2a3a', art: `q ball (head,-0.6,3.5,-1,5.6,1.7,5.8) blend=0\nq ball (head,0,2.5,0,4.6,0.8,4.6) blend=0.3\nq limb (head,-0.6,5,-1,0.5) (head,-0.8,5.9,-1,0.4) blend=0` },
  bandana: { at: 'head', brim: 1.6, col: { q: '@hat', w: '#f0e8dc' }, hat: '#c83a32', art: `q ball (head,-0.4,1.8,0,4.7,3.8,4.7) blend=0\n. ball (head,4.9,-2.2,0,4.4,3.8,5.4)\nq ball (head,-4.7,0.6,0,0.9,0.9,1) blend=0\nq limb (head,-4.9,0.4,0.4,0.7) (head,-6.4,-2.4,1.4,0.5) blend=0\nq limb (head,-4.9,0.4,-0.4,0.7) (head,-6,-3,-1.2,0.5) blend=0\n${[[3.8, 3.2, 0], [2.8, 3.4, 2.6], [2.8, 3.4, -2.6], [0.4, 4, 3.4], [0.4, 4, -3.4]].map((q) => `w dot (head,${q.join(',')}) size=1x1`).join('\n')}` },
  widehat: { at: 'head', brim: 2, col: { q: '#5a4030', t: '@hat' }, hat: '#8a2a2a', art: `q ball (head,0,2.2,0,7.8,0.75,7.6) blend=0\nq limb (head,-0.2,2.6,0,4) (head,-0.3,5.6,0,3) blend=0.6\n${ring('t', 3.1, 4.6, 0.7)}` },
  circlet: { at: 'head', metal: 'j', col: { j: '#e0b830', g: '#50c0e0!' }, art: `${ring('j', 2.2, 4.8, 0.7)}\ng ball (head,4.6,2.4,0,0.7,0.9,0.8) blend=0` },
  goggles: { at: 'head', metal: 'j', col: { t: '#3a2a1e', j: '#c87a40', l: '#7a90b8' }, art: `${ring('t', 2.8, 4.9, 0.7)}\n${both((_, z) => `j ball (head,4.4,2.9,${1.9 * z},1.1,1.6,1.8) blend=0\nl ball (head,5.4,2.9,${1.9 * z},0.7,0.8,0.9) blend=0`)}` },
  flower: { at: 'head', col: { p: '#f080b0', y: '#ffe070', g: '#4a8a3a' }, art: `${[[0, 1.1], [1.1, 0], [0, -1.1], [-1.1, 0]].map(([a, b]) => `p ball (head,${n1(1.6 + a)},${n1(3.2 + b)},4.4,1,1,0.8) blend=0`).join('\n')}\ny ball (head,1.6,3.2,5.1,0.8,0.8,0.6) blend=0\ng ball (head,0,2,4.4,1.2,0.7,0.6) blend=0` },
  lcap: { at: 'head', brim: 1.4, col: { q: '@hattint', t: '#4a2e18', f: '#a07a50' }, art: `q ball (head,-0.3,1.6,0,4.8,4.2,4.8) blend=0\n. box (head,2,-3,0,9,4.2,7)\nt ball (head,-0.1,1.4,0,5,0.7,5) blend=0\n${both((_, z) => `q limb (head,-0.6,1,${4.3 * z},1.2) (head,-0.2,-2.6,${3.9 * z},0.9) blend=0.4`)}\nt line (head,4.6,2,0) (head,0,6,0) (head,-4.8,2,0) w=1` },
  kav: { at: 'head', brim: 0.4, metal: 'g', col: { g: '#34325a', t: '#5a5890', c: '#5ad8f0!' }, art: `g ball (head,-0.1,1,0,4.9,4.9,4.9) blend=0\n. box (head,4,-3.2,0,4,3,8)\ng limb (head,-1.6,0,0,3.6) (head,-1.6,-3,0,3.2) blend=1\nt limb (head,3.6,4,0,0.8) (head,0,6.2,0,0.9) (head,-4.2,3.4,0,0.8) blend=0.3\nc line (head,4.2,0.6,-3) (head,5,0.6,0) (head,4.2,0.6,3) w=1` },
  hood: { at: 'head', brim: 9, col: { q: '@hat' }, hat: '#6a4a2a', art: hoodOf('q') },
  cowl: { at: 'head', brim: 9, col: { q: '@hat', k: '#20202a' }, hat: '#2a2a32', art: `${hoodOf('q')}\nk ball (head,1,-3.4,0,3.6,1.9,3.6) blend=0` },
  ashhood: { at: 'head', brim: 9, col: { q: '@hat', r: '#c84a1a' }, hat: '#2a2426', art: `${hoodOf('q')}\n${both((_, z) => `r line (head,2.4,5.2,0) (head,3.4,3.6,${3 * z}) (head,2.9,-1,${4.8 * z}) (head,2,-4.4,${3.6 * z}) w=1`)}` },
  tricorn: { at: 'head', brim: 2, col: { q: '#322a3c', t: '@hat' }, hat: '#c8a030', art: `q ball (head,-0.2,3.8,0,4.2,2.4,4.2) blend=0\nq limb (head,6.6,3,0,0.9) (head,2.4,2.8,4.6,1.4) (head,-3.4,4.2,5.6,1) (head,-5,3.4,0,1.3) blend=0.6\nq limb (head,6.6,3,0,0.9) (head,2.4,2.8,-4.6,1.4) (head,-3.4,4.2,-5.6,1) (head,-5,3.4,0,1.3) blend=0.6\n${both((_, z) => `t line (head,7,4,0) (head,2.8,4,${5.4 * z}) (head,-3.8,5.2,${6.2 * z}) (head,-5.6,4.6,0) w=1`)}` },
  ashhelm: { at: 'head', brim: -4, metal: 'g', col: { g: '#403a40', r: '#d8501c', y: '#ffc050!' }, art: `g ball (head,-0.2,2,0,4.9,4.3,4.9) blend=0\n. ball (head,4.8,-2.8,0,4.6,4,5.2)\ng limb (head,4.4,2.2,0,0.7) (head,5,-0.6,0,0.4) blend=0\n${both((_, z) => `g limb (head,0,0,${4.4 * z},1.1) (head,0.8,-3,${3.8 * z},0.9) blend=0.6`)}\nr limb (head,2,5,0,1.2) (head,0,8,0,1.3) (head,-3,9.4,0,0.4) blend=0.5\nr limb (head,-2,4.6,0,1.3) (head,-4,6.8,0,0.9) (head,-6,7,0,0.3) blend=0.5\ny limb (head,1.6,5.6,0,0.8) (head,0,7.4,0,0.6) blend=0` },
  mushcap: { at: 'head', brim: 2, col: { q: '@hat', w: '#f0ece0', f: '#d8c8a8' }, hat: '#a83a2a', art: `q ball (head,-0.1,2.6,0,6.8,3.6,6.8) blend=0\n. box (head,0,-1,0,9,2.8,9)\nf ball (head,0,1.8,0,6.2,0.6,6.2) blend=0\n${[[4.6, 4.4, 1.6], [2.4, 5.4, -3], [0, 5, 4.4], [-1, 6.4, 0], [-3.8, 4.6, -3], [-4, 4.6, 3], [5.4, 3.2, -3]].map((q) => `w ball (head,${q.join(',')},0.9,0.8,0.9) blend=0`).join('\n')}` },
  conehat: { at: 'head', brim: 1.6, col: { q: '#dcbc74', t: '#b08c48' }, art: `q limb (head,0,6.4,0,0.7) (head,0,2.2,0,7.6) blend=0 open\n${ring('t', 2, 7.8, 0.6)}\nt line (head,0.4,6.4,1) (head,5,2.6,5) w=1\nt line (head,0.4,6.4,-1) (head,5,2.6,-5) w=1` },
  shellhelm: { at: 'head', brim: 1.4, col: { q: '#5a6a3a', k: '#36462a', l: '#8a9a5a' }, art: `q ball (head,-0.2,2,0,5.4,4,5.4) blend=0\n. box (head,0,-1.4,0,9,2.8,9)\n${ring('l', 1.7, 5.7, 0.6)}\nk line (head,4.8,2.6,2) (head,2.4,5.2,1.6) (head,-2.4,5.4,1.6) (head,-5,3,2) w=1\nk line (head,4.8,2.6,-2) (head,2.4,5.2,-1.6) (head,-2.4,5.4,-1.6) (head,-5,3,-2) w=1\nk line (head,0,3,5) (head,0,5.8,1.6) w=1\nk line (head,0,3,-5) (head,0,5.8,-1.6) w=1` },
  galea: { at: 'head', brim: -4, metal: 'g', col: { g: '@hat', c: '@accent' }, hat: '#b89040', art: `g ball (head,-0.2,2,0,4.8,4.2,4.8) blend=0\n. ball (head,4.8,-2.6,0,4.6,3.9,5.2)\ng limb (head,3.6,2.4,-2.6,0.6) (head,5,2.4,0,0.6) (head,3.6,2.4,2.6,0.6) blend=0.2\n${both((_, z) => `g limb (head,0.4,0.6,${4.4 * z},1.2) (head,1.4,-3,${3.3 * z},0.9) blend=0.3`)}\ng limb (head,-3,-0.4,0,2.6) (head,-4.6,-2.4,0,1.4) blend=0.6\nc limb (head,3.6,5.4,0,1) (head,1,7.4,0,1.5) (head,-2.6,7,0,1.6) (head,-5.6,3.6,0,1.4) (head,-6.4,0,0,0.8) blend=1\nc coat (head,-1,5,0,6) on=c len=1.4 w=1.3 step=1.6 lift=0.6 dir=(0,1,0)` },
  guanmao: { at: 'head', brim: 2, col: { q: '@hat', r: '#d83a30', p: '#f0d860', k: '#c82020!' }, hat: '#26382e', art: `q limb (head,0,2.6,0,5.6) (head,-0.2,4.8,0,3) blend=0 open\nr ball (head,-0.2,5.6,0,3,0.8,3) blend=0\nr ball (head,-0.2,6.9,0,0.9,1,0.9) blend=0\np box (head,5.4,-0.8,0,0.3,3.2,1.9) blend=0\nk line (head,6,1.4,0) (head,6,-2.6,0) w=1\nk line (head,6,0.4,-1) (head,6,0.4,1) w=1` },
  antlers: { at: 'head', col: { o: '@hat', c: '@accent' }, hat: '#d8c8a0', art: both((_, z) => `o limb (head,0,3.8,${2 * z},0.9) (head,-0.6,6.4,${4 * z},0.8) (head,-0.4,9.4,${5 * z},0.6) (head,0.4,11.6,${4.4 * z},0.4) blend=0.3\no limb (head,-0.5,6,${3.8 * z},0.7) (head,1.6,8,${6.4 * z},0.4) blend=0\no limb (head,-0.4,8.6,${4.8 * z},0.6) (head,0,10.4,${7 * z},0.4) blend=0`) },
  souwester: { at: 'head', brim: 1.8, col: { q: '@hat' }, hat: '#d8b030', art: `q ball (head,-0.3,2.8,0,4.7,3.4,4.7) blend=0\nq ball (head,0.4,2.9,0,6,0.7,5.8) blend=0.2\nq limb (head,-3,2,0,2.8) (head,-6.4,-1,0,1.4) blend=1\n${both((_, z) => `q limb (head,-3.4,1.4,${3 * z},1) (head,-5.6,-0.8,${2 * z},0.9) blend=0.6`)}` },
  clayhelm: { at: 'head', brim: 1.4, col: { q: '@hat', c: '@accent' }, hat: '#8a4a2a', art: `q ball (head,-0.3,1.8,0,4.7,3.8,4.7) blend=0\n. box (head,3,-2.6,0,7,3.6,7)\nq ball (head,-1.6,6,0.8,1.8,1.7,1.8) blend=0\nc ball (head,-1.4,4.9,0.6,1.5,0.6,1.5) blend=0` },
  wreath: { at: 'head', col: { g: '#5aa040', r: '#d8483a' }, art: `${Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return `${i % 4 === 1 ? 'r' : 'g'} ball (head,${n1(Math.cos(a) * 4.5)},${n1(2.4 + (i % 2) * 0.7)},${n1(Math.sin(a) * 4.5)},1.2,0.9,1.2) blend=0`; }).join('\n')}` },
  // (Round 159.)
  headwrap: { at: 'head', brim: 1.8, col: { q: '@hat' }, hat: '#c89030', art: `q ball (head,-0.5,2.6,0,4.9,3.7,4.9) blend=0\n. box (head,3,-1.6,0,7,3.2,7)\n${both((_, z) => `q ball (head,0.6,6.2,${n1(1.4 + 1.6 * z)},1.5,1.4,1.8) blend=0`)}\nq limb (head,3.6,2.6,-3,0.8) (head,3,5,1.4,0.9) blend=0` },
  bonnet: { at: 'head', brim: 1.6, col: { q: '@hat' }, hat: '#e8dcc8', art: `q ball (head,-1.4,1.4,0,4.6,4.8,5) blend=0\n. ball (head,4.9,-1.6,0,4,4.3,4)\nq limb (head,2.4,5,-2,0.9) (head,2.8,5.8,0,1) (head,2.4,5,2,0.9) blend=0.4\n${both((_, z) => `q limb (head,2.4,5,${2 * z},0.9) (head,1.6,2,${4.7 * z},0.9) (head,1,-1.6,${4.4 * z},0.8) blend=0.4\nc limb (head,0.8,-2,${4 * z},0.5) (head,2.4,-4.8,${1.4 * z},0.6) blend=0`)}\nc ball (head,3,-5.2,0,0.9,0.8,1.5) blend=0` },
  coif: { at: 'head', brim: 1.2, col: { q: '#ece6d8' }, art: `q ball (head,-0.7,1,0,4.6,4.7,4.8) blend=0\n. ball (head,5,-1,0,4.6,4.3,4)\nq limb (head,-2,-1,0,3.4) (head,-2,-3.4,0,2.8) blend=1\n${both((_, z) => `q limb (head,0.6,-0.6,${4.2 * z},0.8) (head,1.6,-3.8,${2.6 * z},0.6) blend=0.3`)}` },
  veil: { at: 'head', brim: 1.6, metal: 'j', col: { q: '@hat', j: '#e0b848' }, hat: '#a8b0d0', art: `q ball (head,-0.6,1.6,0,4.8,4.5,4.9) blend=0\n. ball (head,5.2,-1.8,0,4.6,4.4,4.1)\nq limb (head,-2,0,0,3.9) (head,-3,-5,0,3.7) (head,-3.6,-11,0,3.8) blend=1 open\n${both((_, z) => `q limb (head,-0.2,1,${4.4 * z},1) (head,-0.4,-5,${4.8 * z},1.1) (head,-1,-10,${5 * z},1) blend=0.5`)}\n${ring('j', 2.8, 4.9, 0.6)}` },
  tophat: { at: 'head', brim: 2.2, col: { q: '@hat', c: '@accent' }, hat: '#2a2630', art: `${ring('q', 2.4, 6.3, 0.7)}\nq limb (head,-0.2,3,0,3.9) (head,-0.2,8.4,0,4.2) blend=0\n. box (head,0,11.4,0,8,2.4,8)\n${ring('c', 3.6, 4.4, 0.8)}` },
  pointed: { at: 'head', brim: 2.2, col: { q: '@hat', t: '#d8b040', y: '#ffe890!' }, hat: '#4a3a7a', art: `${ring('q', 2.2, 7.6, 0.75)}\nq limb (head,0,2.6,0,4.2) (head,-0.4,6,0,2.6) (head,-1.6,9,0,1.5) (head,-4,10.4,0,0.5) blend=0.8\n${ring('t', 3.2, 4.5, 0.7)}\ny dot (head,3,5.6,0.8) size=1x1\ny dot (head,2.4,5,-2.4) size=1x1\ny dot (head,0,6,2.8) size=1x1\ny dot (head,0,6,-2.8) size=1x1` },
  turban: { at: 'head', brim: 1.6, metal: 'j', col: { q: '@hat', j: '#e0b848' }, hat: '#e0d4b8', art: `q ball (head,-0.5,2.8,0,5.3,4.2,5.4) blend=0\n. box (head,0,-2,0,9,3.2,9)\nq limb (head,4,2,-2.8,1.2) (head,3.4,5,1.4,1.3) (head,-1,6.4,3,1.2) blend=0\nq limb (head,3.8,2.2,3,1.2) (head,2.4,4.8,-2.4,1.3) (head,-2,5.6,-3.4,1.2) blend=0\nj ball (head,5,3.8,0,0.7,0.9,0.9) blend=0` },
  headband: { at: 'head', col: { q: '@hat' }, hat: '#c83a32', art: `${ring('q', 2, 4.9, 0.8)}\nq limb (head,-4.6,1.8,0.4,0.7) (head,-6.2,-1.4,1.2,0.5) blend=0` },
  laurel: { at: 'head', metal: 'g', col: { g: '#c8b040' }, art: `${Array.from({ length: 12 }, (_, i) => { const a = 0.3 + (i * 5.7) / 11; return `g ball (head,${n1(Math.cos(a) * 4.6)},${n1(2.4 + (i % 2) * 0.9)},${n1(Math.sin(a) * 4.7)},1,0.8,1.1) blend=0`; }).join('\n')}` },
  bycocket: { at: 'head', brim: 2, col: { q: '@hat', r: '#c83a32' }, hat: '#3a6a3a', art: `q ball (head,-0.4,3.4,0,4.6,3,4.6) blend=0\nq limb (head,2.6,2.6,0,2.4) (head,7.6,2.2,0,0.6) blend=0.6\nq limb (head,-2,3.4,0,3.2) (head,-5,4.2,0,1.2) blend=0.6\nq limb (head,1,2.8,-4.4,0.8) (head,-4,3.8,-3,0.8) blend=0.4\nq limb (head,1,2.8,4.4,0.8) (head,-4,3.8,3,0.8) blend=0.4\nr limb (head,0,4,-4.2,0.5) (head,-3,7,-4.8,0.8) (head,-6,8.4,-4.6,0.4) blend=0.3` },
};
