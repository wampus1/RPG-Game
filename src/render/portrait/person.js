// (Round 160) Someone, said in the words ArtSystem's portrait engine knows:
// a head in space with a face, hair, clothes and a hat on it, one line to
// each (LETTER FORM points key=value: see artsystem/portrait.js). Sculpted
// from the same look their figure is (see people.js: wornBy), so whatever
// changes there changes here.
//   One unit is a twentieth of the head: its crown at y 10, the eyes at 0,
// the chin at -8 or so, the pit of the neck at -15. x to the right of the
// picture, z toward us.
import { hex, mix, toHex, shade } from '../pixel.js';
import { wornBy, hatColour, lit, dim } from '../people.js';
import { parseForms } from './artsystem/portrait.js';
import { featuresOf, noise } from './features.js';
import { flushed } from '../tones.js';

export const SIZE = 48;
const n2 = (v) => Math.round(v * 100) / 100;
const both = (f) => [-1, 1].map(f).join('\n');
const run = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('\n');

// ------------------------------------------------------------------- moods
// Each way of feeling, as what the face does (see MOODS in the engine), and
// what shows besides: tears, sweat, a flush.
export const MIENS = {
  calm: { mood: { smile: 0.22 } },
  smile: { mood: { joy: 0.7, smile: 0.95 } },
  joy: { mood: { joy: 0.9, open: 0.3, teeth: 0.8 }, flush: 1 },
  laugh: { mood: { laugh: 0.9 }, flush: 1 },
  sad: { mood: { sad: 0.8 } },
  weep: { mood: { sad: 1, lid: 0.35, knit: 0.4, open: 0.15 }, tears: 1, flush: 1 },
  cross: { mood: { anger: 0.65 } },
  rage: { mood: { rage: 0.95 }, flush: 2 },
  fear: { mood: { fear: 0.75, wide: 0.9, open: 0.45, teeth: 0.4 }, sweat: 1 },
  shock: { mood: { surprise: 1, open: 0.75 } },
  sour: { mood: { disgust: 0.6 }, gaze: [0.5, 0] },
  shy: { mood: { smile: 0.25, browIn: 0.5, lid: 0.2, nod: -5, tilt: 4 }, gaze: [-0.7, -0.6], flush: 2 },
  smug: { mood: { smug: 0.9 } },
  fond: { mood: { joy: 0.5, lid: 0.25, tilt: 5, browIn: 0.2 }, flush: 2 },
  weary: { mood: { tired: 1 }, bags: 1 },
  hurt: { mood: { pain: 0.75 }, sweat: 1 },
  wary: { mood: { squint: 0.4, browIn: -0.3, knit: 0.4, smile: -0.2, tilt: -3 }, gaze: [0.7, 0] },
  think: { mood: { thinking: 1, tilt: 4 } },
};
export const MIEN_IDS = Object.keys(MIENS);

// ------------------------------------------------------------------- faces
const JAW = {
  oval: 'jaw=0.35 chin=0.45 cheek=0.5', square: 'jaw=0.82 chin=0.6 width=1.02 cheek=0.35', round: 'jaw=0.45 chin=0.25 cheek=0.85 width=1.05 long=0.95',
  long: 'jaw=0.35 chin=0.7 cheek=0.25 long=1.06 width=0.94', heart: 'jaw=0.08 chin=0.4 cheek=0.65 width=1.02', broad: 'jaw=0.68 chin=0.45 cheek=0.65 width=1.07', child: 'jaw=0.25 chin=0.3 cheek=0.75',
};
const NOSE = { straight: 'nose=1 bridge=0.5', button: 'nose=0.6 bridge=0.2', broad: 'nose=1.05 nostril=1 bridge=0.45', hooked: 'nose=1.45 bridge=1', snub: 'nose=0.75 nostril=0.8 bridge=0.1', long: 'nose=1.6 bridge=0.6' };
// (Round 161: the engine sets eyes this small to the pixel, whatever's said
// of how open they are; a narrow eye's one that's half screwed up, and a
// hooded one's lid hangs.)
const EYE = { almond: 'size=1.04 tilt=0.15', round: 'size=1.1', narrow: 'size=1.02 tilt=0.2', hooded: 'size=1.04', wide: 'size=1.24', drooping: 'size=1.06 tilt=-0.3' };
const LIDS = { narrow: { squint: 0.55 }, hooded: { lid: 0.3 }, drooping: { browOut: -0.35 } };
const BROW = { soft: 'w=0.5 arch=0.45', thick: 'w=0.95 arch=0.35', thin: 'w=0.34 arch=0.6', arched: 'w=0.55 arch=1 tilt=0.2', straight: 'w=0.7 arch=0 tilt=0', bushy: 'w=1.2 arch=0.3 rough=0.7' };
const LIP = { even: 'width=1 full=0.4', full: 'width=1.05 full=0.6', thin: 'width=1.05 full=0.1', wide: 'width=1.28 full=0.4', small: 'width=0.75 full=0.5' };

// -------------------------------------------------------------------- hair
// (`up`: how much room it needs over the head; `f` a shaven side's letter,
// `c` whatever ties it.)
const knot = (x, y, z, r, c = 'h') => `${c} ball (${x},${y},${z},${r})`;
// Beads of a braid, from one place to another.
const plait = (a, b, n, r, end = 0.65) => run(n, (i) => {
  const t = i / (n - 1);
  return `h ball (${n2(a[0] + (b[0] - a[0]) * t + (i % 2 ? 0.35 : -0.35))},${n2(a[1] + (b[1] - a[1]) * t)},${n2(a[2] + (b[2] - a[2]) * t)},${n2(r * (1 - (1 - end) * t))})`;
});
const SHAVEN = 'f hair len=2 volume=0 w=1.6 rough=0 loose=0 tuck=2';
export const HAIR = {
  short: { art: 'h hair len=5 volume=0.4 part=-0.4 rough=0.45 fringe=4.4 loose=0.6' },
  sidepart: { art: 'h hair len=6 volume=0.45 part=-0.65 rough=0.15 loose=0.2 tuck=2' },
  long: { art: 'h hair len=26 volume=0.35 part=0.35 rough=0.15 loose=0.4' },
  wavy: { art: 'h hair len=20 volume=0.5 part=-0.45 wave=0.7 rough=0.45 w=1.1 loose=0.6' },
  braids: { art: `h hair len=6 volume=0.3 part=0 rough=0.1 loose=0 tuck=2\n${both((g) => `${plait([g * 6.6, -3.4, -1.6], [g * 6.4, -15, 1.4], 6, 1.6)}`)}` },
  ponytail: { art: `h hair len=8 volume=0.3 back=0.9 rough=0.2\nh lock (0,8,-8) (-5,8.6,-10) (-9.4,3,-9) (-9.6,-5,-7) (-7.6,-14,-5) n=5 w=1.7 spread=1.7\n${knot(-1.4, 7.8, -8.6, 1.7, 'c')}` },
  bun: { up: 2.6, art: `h hair len=8 volume=0.35 back=0.95 rough=0.1\n${knot(-0.6, 10.6, -4.6, 3.5)}\nh lock (-3,10.4,-2.6) (-0.4,12.6,-1.6) (2.2,10.6,-2.4) w=1.2` },
  afro: { up: 2.4, art: 'h hair len=10 curl=1 volume=1 w=0.95 rough=0.3' },
  pigtails: { art: `h hair len=6 volume=0.35 part=0 rough=0.3 fringe=4 tuck=2\n${both((g) => `h lock (${g * 5.6},4,-3) (${g * 9.4},3.4,-3) (${g * 10.4},-2,-2.4) (${g * 9},-9,-1.6) n=4 w=1.5 spread=1.3\n${knot(g * 6.9, 4, -2.8, 1.3, 'c')}`)}` },
  curly: { up: 0.8, art: 'h hair len=10 curl=0.95 volume=0.6 w=1 rough=0.4' },
  mohawk: { up: 3, art: `${SHAVEN}\n${[[4.4, 9, 6.6, 12], [2.4, 10, 4, 14.4], [0, 10, 0.6, 15.4], [-2.6, 9.6, -3.4, 14.6], [-5, 8, -7, 11.4]].map(([z, y, z1, y1]) => `h lock (0,${n2(y - 1.6)},${z}) (0,${n2((y + y1) / 2)},${n2((z + z1) / 2)}) (-0.6,${y1},${z1}) n=3 w=2 spread=1.1`).join('\n')}` },
  spiky: { up: 1.8, art: `h hair len=5 volume=0.6 rough=0.9 fringe=4.6 loose=1\n${[[-5, 6, -8.6, 10.6], [-2.6, 8.4, -4.6, 13.4], [0.6, 9, 0.8, 14], [3.6, 8, 5.8, 12.6], [5.6, 5.6, 9.4, 8.6]].map(([x, y, a, b]) => `h lock (${x},${y},0) (${n2((x + a) / 2)},${n2((y + b) / 2 + 0.4)},0.6) (${a},${b},0.4) w=1.9 taper=0.2`).join('\n')}` },
  topknot: { up: 2.2, art: `${SHAVEN}\nh hair len=5 volume=0.2 back=1 rough=0.1 line=6.4\n${knot(-0.4, 11.2, -3.4, 2.5)}\n${knot(-0.4, 9.2, -3, 1.6, 'c')}` },
  undercut: { up: 0.8, art: `${SHAVEN}\nh lock (-2.6,8,2) (0.6,10.6,4.4) (4.4,9,5) (6.4,5,4.4) n=5 w=2.4 spread=2.6\nh lock (-3.4,8.4,-1) (0.6,10.8,0) (4.6,9,0) (6.6,5.4,1.4) n=4 w=2.4 spread=2.4` },
  bob: { art: 'h hair len=13 volume=0.45 part=0.1 rough=0.05 fringe=3.8 w=1.3 loose=0' },
  pixie: { art: 'h hair len=7 volume=0.35 part=0.55 rough=0.45 fringe=4 w=0.9 tuck=0' },
  shaggy: { up: 0.5, art: 'h hair len=14 volume=0.6 part=0.1 rough=1 fringe=3.4 wave=0.25 loose=1' },
  slick: { art: 'h hair len=5 volume=0.32 back=0.85 part=-0.55 rough=0.2 w=1.5 loose=0.2 tuck=2' },
  sidebraid: { art: `h hair len=7 volume=0.4 part=-0.5 rough=0.2 tuck=-1\n${plait([5.8, -4, 0.6], [5.4, -15.6, 3.8], 6, 1.9, 0.75)}` },
  crownbraid: { up: 0.6, art: `h hair len=7 volume=0.25 back=0.7 rough=0.1\n${run(11, (i) => { const a = -1.55 + i * 0.31; return `h ball (${n2(Math.sin(a) * 6.9)},${n2(6.9 + Math.cos(a) * 1.6)},${n2(Math.cos(a) * 4.6 - 1.2)},1.55)`; })}` },
  twinbuns: { up: 2, art: `h hair len=6 volume=0.3 part=0 rough=0.15 fringe=4 tuck=2\n${both((g) => `${knot(g * 5.6, 9.8, -2.6, 3)}\n${knot(g * 4.6, 7.8, -2, 1.7, 'c')}`)}` },
  halfup: { up: 1.6, art: `h hair len=22 volume=0.35 part=0 rough=0.2 back=0.3\n${knot(-0.4, 10.6, -3.6, 2.5)}\n${knot(-0.4, 9, -3, 1.6, 'c')}` },
  locs: { art: `h hair len=8 volume=0.5 part=0.2 rough=0.2 w=0.8 tuck=0\n${both((g) => [[6.2, 1.4, -13], [7.4, -0.8, -11.4], [5.6, 2.6, -9.6]].map(([x, z, y]) => `h limb (${g * (x - 0.6)},2.4,${z},1.1) (${g * (x + 0.3)},-4,${z},1.15) (${g * x},${y},${z},0.9) blend=0`).join('\n') + `\nc ball (${g * 6.4},-7,1.8,1.3)`)}` },
  ringlets: { art: `h hair len=7 volume=0.45 part=-0.3 rough=0.2 tuck=0\n${both((g) => [[6.8, 0.8], [7.6, -2]].map(([x, z], k) => run(5, (i) => `h ball (${n2(g * (x + (i % 2 ? 0.5 : -0.3)))},${n2(-1.4 - i * 2.5 - k)},${z},1.7,1.25,1.5)`)).join('\n'))}` },
  hime: { art: 'h hair len=30 volume=0.25 part=0 rough=0 fringe=3.6 w=1.3 loose=0' },
  swept: { up: 0.4, art: 'h hair len=15 volume=0.55 part=-0.75 rough=0.35 wave=0.35 w=1.3 loose=0.8 tuck=-1' },
  cornrows: { art: `${SHAVEN}\n${[-5, -3, -1, 1, 3, 5].map((x) => `h limb (${n2(x * 0.86)},${n2(6.8 - Math.abs(x) * 0.22)},4.6,0.55) (${x},${n2(9.4 - Math.abs(x) * 0.42)},0,0.7) (${x},${n2(6.6 - Math.abs(x) * 0.4)},-7,0.7) blend=0`).join('\n')}\n${both((g) => plait([g * 5.6, -2.6, -3], [g * 5.8, -12, -1.4], 5, 1.2))}` },
  tonsure: { art: 'h hair len=5 volume=0.35 part=0 rough=0.2 fringe=5.2 tuck=2\ns ball (0,8.4,-2.2,5.2,2.8,5.4)' },
  receding: { art: 'h hair len=4.6 volume=0.25 back=0.85 line=8.4 rough=0.35 w=1.3 tuck=2' },
  buzz: { art: 'f hair len=3 volume=0.05 w=1.8 rough=0 loose=0 tuck=2 back=0.5' },
};
// ------------------------------------------------------------------ beards
export const BEARD = {
  full: 'h beard len=2.4 full=0.85 lip=0.8 rough=0.3',
  long: 'h beard len=8 full=0.9 lip=1 rough=0.35 wave=0.2',
  goatee: 'h beard len=3.4 full=0 lip=0.7 rough=0.2',
  chinstrap: 'h beard len=0.6 full=1 lip=0 rough=0.1',
  mutton: `h beard len=0.4 full=1 lip=0.6 rough=0.4\n${both((g) => `h lock (${g * 5.8},0,1.6) (${g * 6.4},-3,2) (${g * 5},-6.6,3) n=3 w=1.7 spread=1`)}`,
  vandyke: 'h beard len=4.4 full=0 lip=1 rough=0.05 w=0.7',
  forked: `h beard len=3 full=0.9 lip=1 rough=0.3\n${both((g) => `h lock (${g * 1.4},-9,5) (${g * 2.4},-12,5) (${g * 3.6},-15.6,4.4) n=3 w=1.6 spread=0.9`)}`,
  braided: `h beard len=2.6 full=0.9 lip=1 rough=0.2\n${run(4, (i) => `h ball (${i % 2 ? 0.3 : -0.3},${n2(-10.6 - i * 1.8)},5.2,${n2(1.7 - i * 0.18)})`)}\nc ball (0,-16.8,5.2,1.1)`,
  bushy: 'h beard len=5 full=1 lip=1.2 rough=0.9 w=1.2',
};
const STACHE = {
  mustache: both((g) => `h lock (${g * 0.2},-4,8.2) (${g * 1.8},-4.6,7.8) (${g * 3.2},-5.8,6.6) w=0.85 taper=0.5`),
  handlebar: both((g) => `h lock (${g * 0.2},-4,8.2) (${g * 2.2},-5,7.8) (${g * 4},-4.8,6.8) (${g * 4.6},-3,6.8) w=0.75 taper=0.5`),
};

// ----------------------------------------------------------------- clothes
// What shows of them: the neck, the collar and the slope of the shoulders.
// `a` the shirt or the thing itself, `c` the accent, `t` a trim, `v` what's
// over it, `u` what's under, `q` gold, `e` leather, `p` something more.
const OPEN = { v: '[(-3,-10),(3,-10),(0,-17)]', wide: '[(-5,-9),(5,-9),(4.6,-14),(0,-17),(-4.6,-14)]', scoop: '[(-6.4,-9),(6.4,-9),(6,-13.4),(3,-15.8),(-3,-15.8),(-6,-13.4)]', slit: '[(-1.1,-10),(1.1,-10),(0.5,-20),(-0.5,-20)]', front: '[(-3.4,-9),(3.4,-9),(3,-26),(-3,-26)]' };
const shirt = (l = 'a', open = 'v', trim = '', more = '') => `${l} garment open=${OPEN[open]} ${trim ? `trim=${trim} tw=0.9` : ''} ${more}`;
const shut = (l = 'a', more = '') => `${l} garment ${more}`;
// Collars: turned down (two points), standing, and a ruff.
const points = (l, k = 1) => `${l} panel shape=[(0.4,-11.4),(3.4,-9.6),(6.4,-11.6),(${n2(4.6 * k)},-15.4)] thick=0.5 mirror`;
const stand = (l, h = 3, r = 5.2) => `${l} lathe on=body profile=[(${r},-13.6),(${n2(r + 0.5)},${n2(-13.6 + h)})] thick=0.5`;
const lapels = (l) => `${l} panel shape=[(2.4,-9.4),(6.6,-10.6),(8.4,-15),(4,-24),(2,-20)] thick=0.7 mirror`;
const over = (l, trim = '') => `${l} garment open=${OPEN.front} ${trim ? `trim=${trim} tw=0.9` : ''} thick=0.7`;
const straps = (l, x = 6.4) => `${l} panel shape=[(${x - 1.4},-8),(${x + 1.4},-8),(${x + 1},-30),(${x - 1},-30)] thick=0.5 mirror`;
// (Round 163) A kerchief: rolled round the neck, its point hung over the
// chest, knotted to one side with two short ends.
const kerchief = (l) => `${l} lathe on=body profile=[(6.6,-13.6),(6.4,-12),(4.8,-10.4)] thick=0.7\n${l} panel shape=[(-7.4,-11.6),(7.4,-11.6),(4.4,-14.6),(0.6,-19),(-0.6,-19),(-4.4,-14.6)] thick=1.5\n${l} ball (-3.4,-12.4,4,1.5,1.3,1.2) on=body blend=0\n${l} lock (-3.6,-12.6,5) (-5,-14.4,5.4) (-5.4,-17,5) n=1 w=1.9 taper=0.7`;
const KERCHIEF = (l) => `${l}-2 line (5.4,-11.4,2) (2.4,-13.2,5) (0.2,-16,6) body only=${l}\n${l}-2 line (-1.6,-12,5) (0.4,-13.4,5) (0.2,-16,6) body only=${l}`;
// (A padded collar, close to the neck, under mail.)
const padded = (l) => `${l} lathe on=body profile=[(5.8,-13.6),(5,-12.2),(4.1,-10.6)] thick=0.7`;
const buttons = (l, y = -12.8) => `${l} ball (0,${y},3.4,0.75) (0,${y - 3},4.4,0.75) blend=0 on=body`;
export const WEAR = {
  // (Round 161: something under it, for most: a turned-down collar, a shirt,
  // a shift with its neck let out. See `k`: whose it is.)
  plain: (k = 0) => [shirt('a', 'v', 't'), `${shirt('u', 'v')}\n${points('u')}\na garment open=[(-4,-9),(4,-9),(1.6,-26),(-1.6,-26)] thick=0.6`, `${shut('u')}\n${shirt('a', 'v', '', 'thick=0.6')}`, `${shirt('a', 'v')}\n${points('a')}`][k],
  vest: () => `${shirt('a', 'v')}\n${points('a')}\n${over('v')}`,
  fisher: () => `${shirt('a', 'wide')}\n${over('v', 't')}`,
  miner: () => `${shirt('a', 'v')}\n${over('v')}\n${kerchief('c')}`,
  hunter: () => `${shirt('a', 'slit', 't')}\nv lathe on=body profile=[(9,-14.6),(7.6,-11.6),(5.4,-11)] thick=1 wave=(5,0.5)\ne panel shape=[(-9,-11),(-6.6,-11),(6,-22),(3.6,-23)] thick=0.4`,
  plaid: () => `${shirt('a', 'v')}\n${points('a')}\n${[-10, -6, 6, 10].map((x) => `p line (${x},-11) (${x * 1.05},-24)`).join('\n')}\np line (-13,-14.6) (0,-17.6) (13,-14.6)`,
  // (Round 163: a tall collar standing open, edged in gold; a chain of office.)
  noble: () => `${shirt('u', 'v')}\na garment open=[(-3,-9),(3,-9),(1.4,-26),(-1.4,-26)] thick=0.6\na lathe on=body profile=[(5.4,-13.4),(5.8,-10.6),(6.8,-8.2)] open=[(-3.4,-5),(3.4,-5),(1.6,-15),(-1.6,-15)] thick=0.6 trim=t tw=0.8\nq limb (11,-11.4,-3,0.55) (8.6,-12.4,1.8,0.55) (4.6,-14.2,4.4,0.55) (0,-15.6,5.6,0.55) mirror blend=0 on=body`,
  apron: () => `${shirt('a', 'v')}\n${points('a')}\n${straps('v', 6)}\nv panel shape=[(-6.6,-15),(6.6,-15),(7,-30),(-7,-30)] thick=0.6`,
  smith: () => `${shirt('a', 'wide')}\n${straps('v', 6)}\nv panel shape=[(-7,-14.6),(7,-14.6),(7,-30),(-7,-30)] thick=0.7`,
  farmer: () => `${shirt('a', 'v')}\n${points('a')}\n${straps('v', 6.2)}\nv panel shape=[(-7,-15.4),(7,-15.4),(7,-30),(-7,-30)] thick=0.6\nq ball (6,-15,3.6,0.9) mirror on=body`,
  tunic: () => `${shirt('a', 'slit', 't', 'thick=0.6')}`,
  traveller: () => `${shirt('a', 'v')}\n${over('v')}\n${lapels('t')}`,
  rags: () => `${shirt('a', 'scoop')}\np panel shape=[(-10,-11.6),(-6,-12),(-6.4,-16),(-10.4,-15.4)] thick=0.3`,
  robe: () => `${shirt('u', 'v')}\n${`v garment open=${OPEN.v} trim=t tw=1.4 thick=0.8`}`,
  holy: () => `${shirt('u', 'v')}\nv garment open=${OPEN.v} trim=t tw=1 thick=0.8\nt panel shape=[(4.2,-9),(6.6,-9.6),(6.2,-30),(4,-30)] thick=0.5 mirror`,
  // (Round 163: cloth over mail over padding, each showing at the neck.)
  guard: () => `${shut('g')}\n${padded('u')}\nc panel shape=[(-9.6,-8),(-4.6,-8),(-3.6,-13.8),(3.6,-13.8),(4.6,-8),(9.6,-8),(9,-30),(-9,-30)] thick=0.8 trim=t tw=0.9`,
  ashwrap: () => `${shirt('a', 'v', 't')}\nc panel shape=[(-13,-10),(-7,-9),(5,-19),(2,-24)] thick=0.7`,
  mistcloak: () => `${shut('a')}\nv lathe on=body profile=[(12.6,-16),(8.8,-12.6),(5.6,-10.8),(4.9,-9.2)] thick=0.8 open=[(-1.2,-6),(1.2,-6),(3,-30),(-3,-30)] trim=t tw=0.7\nq ball (0,-13,5.6,1.2) on=body`,
  tidewrap: () => `${over('v', 't')}`,
  dress: () => `${shirt('a', 'scoop', 't')}\nq ball (0,-12.8,2.6,0.75) on=body`,
  ballgown: () => `a garment open=[(-10,-8),(10,-8),(9.6,-15.4),(0,-17.6),(-9.6,-15.4)] trim=t tw=1.2\nq ball (-2.6,-12.4,2,0.6) (0,-13.2,2.6,0.9) (2.6,-12.4,2,0.6) blend=0 on=body`,
  bodice: () => `u garment open=${OPEN.scoop}\nu ball (11,-14.6,-3.4,3.8,2.8,3.4) mirror on=body\nv garment open=[(-9,-8),(9,-8),(8.6,-15),(0,-16.4),(-8.6,-15)] thick=0.6`,
  pinafore: () => `${shirt('a', 'v')}\n${points('u')}\n${straps('v', 6.6)}\nv panel shape=[(-7,-15),(7,-15),(7,-30),(-7,-30)] thick=0.6`,
  shawl: () => `${shirt('a', 'scoop')}\nc lathe on=body profile=[(13,-17.6),(9.6,-13),(6.4,-11.6)] thick=1 open=[(-2.4,-8),(2.4,-8),(3,-30),(-3,-30)]\nt line (-11,-14.4) (-6,-17.6) (-2.6,-20)\nt line (11,-14.4) (6,-17.6) (2.6,-20)`,
  poncho: () => `a garment thick=1.2 open=${OPEN.v} trim=t tw=1\nc panel shape=[(-16,-14.4),(0,-17.4),(16,-14.4),(16,-16.4),(0,-19.4),(-16,-16.4)] thick=1.3`,
  jerkin: () => `${shirt('u', 'v')}\n${points('u')}\nv garment open=${OPEN.wide} thick=0.7`,
  // (Round 163: a ruff, pleated all round.)
  doublet: () => `u lathe on=body profile=[(4.4,-12.2),(7.8,-11.4)] wave=(13,0.9) thick=0.6\n${shut('a', 'thick=0.6')}\nq ball (0,-14,3.4,0.7) (0,-16.6,4.2,0.7) blend=0 on=body\nc ball (11.6,-14.4,-3.6,3.6,2.4,3.4) mirror on=body`,
  braces: () => `${shirt('a', 'v')}\n${points('a')}\n${straps('c', 5.8)}`,
  kaftan: () => `u garment open=${OPEN.v}\na garment open=[(-4,-9),(4,-9),(0.6,-26),(-0.6,-26)] trim=t tw=0.9 thick=0.7`,
  toga: () => `u garment open=${OPEN.scoop}\na panel shape=[(-15,-10),(-6,-9.4),(6,-19),(3,-30),(-16,-30)] thick=1.2 trim=c tw=0.9`,
  tailcoat: () => `u garment\n${stand('u', 3.4, 5)}\nc panel shape=[(-3,-11.4),(0,-12.4),(3,-11.4),(3,-14.6),(0,-13.6),(-3,-14.6)] thick=1.4\n${over('v')}\n${lapels('v')}`,
  cardigan: () => `${shirt('u', 'v')}\n${points('u')}\nv garment open=[(-4.4,-9),(4.4,-9),(0.4,-22),(-0.4,-22)] trim=t tw=0.8 thick=0.7`,
};
// Armour, over whatever else.
export const ARMOUR = {
  leather: () => `${shirt('u', 'v')}\nv garment open=${OPEN.v} trim=t tw=0.8 thick=0.8\nv ball (11.6,-14.6,-3.6,4,2.6,3.6) mirror on=body lames=2`,
  linen: () => shirt('a', 'slit', 't'),
  chain: () => `g garment thick=0.6\n${padded('u')}\ne panel shape=[(-10,-8),(-7,-8),(4,-20),(1,-20)] thick=0.5`,
  tabard: () => WEAR.guard(),
  plate: () => `M garment thick=0.5\ng lathe on=body profile=[(7.6,-13.8),(6,-12.4),(5.5,-10.4)] thick=0.5\ng panel shape=[(-8,-14),(0,-15),(8,-14),(8,-30),(-8,-30)] thick=1 ridge=0.6\ng ball (11.8,-14.4,-3.4,4.8,3.4,4.4) mirror on=body lames=2`,
  coat: () => `${shirt('u', 'v')}\n${over('v')}\nv panel shape=[(2.2,-9),(7.4,-9.6),(9.4,-14),(4,-24),(2,-20)] thick=0.9 mirror trim=t tw=0.8`,
  kav: () => `${stand('g', 4, 5.8)}\ng garment thick=0.7\ng ball (11.8,-14.4,-3.4,4.6,3,4.2) mirror on=body\nz lathe on=body profile=[(6.5,-10.6),(6.5,-10)] thick=0.3\nz line (-3,-14.6) (0,-16) (3,-14.6)`,
};

// -------------------------------------------------------------------- hats
// `o` the hat, `b` its band, `d` a dark of it, `q` gold, `g` metal.
// (`bare`: nothing of the hair shows; `up`: room over the head.)
const HOOD = '[(-5.4,6.4),(-3,7.8),(3,7.8),(5.4,6.4),(6,0),(5.4,-7),(3,-11),(-3,-11),(-5.4,-7),(-6,0)]';
const hood = (l, more = '') => `${l} lathe profile=[(8.8,-14),(8.2,-9),(8.4,-2),(8.4,4),(7.4,8.4),(4,11.4),(0,12.4)] open=${HOOD} thick=0.8 sweep=(0,2.6) ${more}\n${l} lathe on=body profile=[(11.4,-16.4),(9.4,-13),(6.4,-11.6)] thick=1`;
const brimmed = (r, y, crown, more = '', tilt = 5) => `o lathe profile=[(${r},${y}),(7.8,${n2(y + 0.5)}),${crown}] bands=[(b,${n2(y + 0.9)},${n2(y + 2.8)})] tilt=(${tilt},4) ${more}`;
const garland = (l, r = 7.7, y = 6.2) => run(11, (i) => { const a = -1.5 + i * 0.3; return `${l[i % l.length]} ball (${n2(Math.sin(a) * r)},${n2(y + (i % 2) * 0.5)},${n2(Math.cos(a) * (r - 0.6) - 1.9)},${i % 2 ? 1.5 : 1.25})`; });
// (Round 163) A hat is an outline, and two or three plain pieces: what it's
// cut from, how its edge is finished, the one thing only it has. `draw`:
// what's put on it by hand once it's cast (see strokes.js). These say where:
// on something turned to `r` across, at the angle `a` round from the front;
// a line round it; a seam from the rim up over it.
const on = (r, a, y) => `(${n2(Math.sin(a) * r * 1.12)},${y},${n2(Math.cos(a) * r - 1.9)})`;
const round = (r, y, a = -1.7, b = 1.7, n = 7) => Array.from({ length: n }, (_, i) => on(r, a + ((b - a) * i) / (n - 1), typeof y === 'function' ? n2(y(a + ((b - a) * i) / (n - 1))) : y)).join(' ');
const seam = (P, a) => P.map(([r, y]) => on(r, a, y)).join(' ');
// A strip wound across the front, from one side low down to the other high up.
const wound = (l, g, y0, y1, r, w = 1.5) => `${l} limb ${[-1.5, -0.8, -0.1, 0.6, 1.3].map((a, i) => { const k = i / 4; const q = r - k * k * (y1 > 11 ? 4 : 1.6); return `(${n2(g * Math.sin(a) * q * 1.1)},${n2(y0 + (y1 - y0) * k ** 1.2)},${n2(Math.cos(a) * q - 2)},${n2(w - 0.25 * Math.abs(a))})`; }).join(' ')} blend=0`;
export const HATS = {
  straw: { up: 1.4, art: () => brimmed(12.2, 4.4, '(7.6,7.6),(5.6,10.6),(0,11.4)', 'wave=(2,0.8)') },
  widehat: { up: 1.8, art: () => brimmed(12.8, 4.6, '(7.6,8.4),(6.4,11.2),(0,11.8)', 'wave=(2,1.4)', 7) },
  feather: { up: 2.4, art: () => `${brimmed(12, 4.8, '(7.6,8.4),(6,11.2),(0,12)', 'wave=(2,1.4)', 8)}\nw lock (-5.6,7,4.4) (-7.6,12,2) (-10.6,14,-2) (-13,12.4,-5) n=2 w=1.8 spread=0.8 barbs=1` },
  bycocket: { up: 2, art: () => `o lathe profile=[(8.8,5),(8.4,6.6),(7.4,8.6),(4,12),(0,13.6)] sweep=(1.4,-2) bands=[(b,4.6,6.6)] tilt=(6,2)\nw lock (6,6.6,3) (9.4,11,0) (10.4,16,-4) w=1.6 taper=0.5 barbs=1` },
  // (A round brim, cocked up on three sides against the crown: it's low where
  // the sides meet, one of them over the nose, and high between.)
  tricorn: { up: 2.6, art: () => 'd lathe profile=[(7.4,4.8),(7.1,8.6),(5.4,10.8),(0,11.4)] thick=0.4\nd lathe profile=[(7.4,5),(9,5.2),(11.4,7.6),(12.4,10)] wave=(3,2.6,-1.57) thick=0.5 trim=o tw=1\nq ball (-7.4,8.4,6.6,1.5) blend=0\nj ball (-7.4,8.4,7.4,0.8) blend=0' },
  // (A flat cap: wide and full, falling forward onto a short stiff peak.)
  cap: { up: 0.8, art: () => 'd lathe at=(0,0,1.4) profile=[(9,3.6),(6.4,5)] oval=0.94 thick=0.5\no lathe profile=[(7.6,5),(9.6,6.8),(9,9.4),(5,11.2),(0,11.6)] sweep=(-0.6,-1.6) tilt=(4,4)', draw: () => `o-1 line (0,11.6,-1) (1,10.6,4) (0.6,7.4,8) only=o\no-1 line (0,11.6,-1) (-5,10.4,2) (-8.6,7.4,3.4) only=o\no+1 dot (0,11.8,0) only=o` },
  beret: { up: 0.8, art: () => 'o lathe profile=[(7.4,5.2),(9.8,7.2),(9.4,9.6),(5,11.6),(0,12)] sweep=(-2.6,-0.4) tilt=(-9,0)\nd lathe profile=[(7.6,4.8),(7.6,5.6)] thick=0.5 tilt=(-6,0)\no ball (-2.6,12.6,-2,0.8)' },
  bandana: { up: 0.3, art: () => 'o lathe profile=[(7.5,4.6),(7.7,6.6),(6.6,9.6),(3,11.2),(0,11.5)] tilt=(4,-6)\no ball (-8,3.6,-2.4,1.5,1.3,1.4) blend=0\no lock (-8.4,3.4,-2.6) (-10.4,2.2,-3) (-12.6,2.4,-3.4) w=1.7 taper=0.5\no lock (-8.4,3,-2.4) (-10,0.4,-2.6) (-10.8,-2.6,-2.8) w=1.8 taper=0.5', draw: () => `j dot ${[[-1, 6], [-0.35, 6], [0.3, 6], [0.95, 6], [-0.7, 8.4], [0, 8.4], [0.7, 8.4], [-0.3, 10.4], [0.5, 10.4]].map(([a, y]) => on(7.9 - Math.max(0, y - 7) * 0.9, a, y)).join(' ')} only=o\no-1 line ${round(8, 5.4)} only=o` },
  // (A long cloth wound round and crossed over the brow, full behind.)
  headwrap: { up: 2, art: () => `o lathe profile=[(7.4,4.6),(8.4,7),(8.2,10.4),(5.6,13),(0,13.8)] sweep=(0,1.6)\n${wound('o', 1, 5.4, 12.2, 7.8, 1.9)}\n${wound('o', -1, 5.4, 10.6, 8, 1.8)}\no ball (0,7.2,7.6,1.7,1.5,1.1) blend=0`, draw: () => 'o-1 line (-8,9.4,2) (-3,11.6,4) (1,13,2) only=o\no-1 line (8,9.4,2) (5,11,4) (3,12.6,2) only=o\n0 dot (-7.4,7.2,4.4) (-5,8.6,6) (-2,9.8,6.4) (4.6,7.2,7) (7,6.4,5) only=od' },
  scarf: { bare: 1, art: () => hood('o', 'trim=d tw=0.8') },
  veil: { bare: 1, art: () => `o lathe profile=[(10,-16),(8.8,-8),(8.4,0),(8.2,5),(7,9),(3.4,11.4),(0,12)] open=${HOOD} thick=0.5\nq lathe profile=[(8.5,6),(8.5,7.2)] thick=0.4` },
  bonnet: { bare: 1, up: 0.8, art: () => 'o lathe profile=[(7.6,-5),(8.4,0),(8.8,5),(7.6,9.4),(4,12),(0,12.4)] open=[(-6,6),(0,8.6),(6,6),(6.6,-1),(5,-12),(-5,-12),(-6.6,-1)] trim=d tw=1.6 thick=0.8\nb ball (0,-10.6,5.4,1.8,1.1,1)' },
  coif: { bare: 1, art: () => 'o lathe profile=[(5.8,-8.6),(7,-4),(7.5,2),(7.5,6),(6,9.6),(3,11),(0,11.4)] open=[(-5.6,6.4),(0,7.6),(5.6,6.4),(6,-1),(4.6,-8),(0,-12),(-4.6,-8),(-6,-1)] thick=0.3 trim=d tw=0.6' },
  tophat: { up: 5.4, art: () => 'o lathe profile=[(11.4,5.2),(7.6,5.6),(7.2,10),(7.8,16.4),(0,17)] bands=[(b,6.2,8.4)] tilt=(5,2)' },
  pointed: { up: 5.6, art: () => brimmed(13.6, 4.4, '(7.4,8),(5,12),(2.4,16.4),(0.6,19)', 'wave=(2,1) sweep=(-3.4,-1)', 5) },
  turban: { up: 4.4, art: () => `o lathe profile=[(7.4,4.6),(9.4,7),(9.4,9.6),(6.6,12.6),(0,13.6)]\n${wound('o', 1, 5.2, 12.6, 9.2, 1.7)}\n${wound('o', -1, 5.2, 12.6, 9.4, 1.7)}\n${wound('o', 1, 5.2, 9.8, 9, 1.6)}\n${wound('o', -1, 5, 9.2, 9.3, 1.6)}\nq ball (0,8,9.4,1.6,1.8,1) blend=0\nc ball (0,8,10.2,0.9,1.1,0.7) blend=0\nc lock (0,9.6,9) (0.4,13,8.6) (1.6,16,7) w=1.5 taper=0.3 barbs=1` },
  headband: { over: 1, art: () => 'o lathe profile=[(7.2,4.6),(7.2,6)] thick=0.5\no ball (-7.9,5,-2.2,1.1) blend=0\no lock (-8.2,4.8,-2.6) (-10.2,3,-3) (-11.4,0.4,-3.4) w=1.4 taper=0.5\no lock (-8.2,4.6,-2.4) (-9.4,1.6,-2.6) (-9.4,-1.4,-3) w=1.4 taper=0.5' },
  // (Two sprays of long leaves, meeting over the brow.)
  laurel: { over: 1, art: () => `d lathe profile=[(7.2,5.4),(7.2,6.2)] thick=0.35\n${both((g) => run(4, (i) => { const at = (a, y) => `(${n2(g * Math.sin(a) * 8.3)},${y},${n2(Math.cos(a) * 7.6 - 1.9)})`; const a = 0.14 + i * 0.4; return `q lock ${at(a, 6)} ${at(a + 0.24, 7.3)} ${at(a + 0.5, 8.6)} w=1.35 taper=0.35`; }))}` },
  chef: { up: 6.4, art: () => 'o lathe profile=[(7.4,8),(9.4,10.4),(10,13.4),(7.6,16),(0,16.8)] wave=(7,0.8) sweep=(1.2,0) thick=0.5\no lathe profile=[(7.7,4.8),(7.7,9)] thick=0.4 tilt=(4,0)', draw: () => `${[-1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2].map((a) => `o-2 line ${seam([[8.2, 9.8], [9.6, 11.4], [10.2, 13]], a)} only=o`).join('\n')}\no-2 line ${round(8.2, 9)} only=o` },
  miner: { up: 1, art: () => 'g lathe profile=[(9.4,5),(7.8,5.4),(7.4,8.4),(5,11.2),(0,12)] ridge=0.4\ne ball (0,8,6.6,2,2,1.2)\nz ball (0,8,7.6,1.4)' },
  // (A bowl of four plates in a riveted frame, a bar down before the nose,
  // mail hanging from it to the shoulders.)
  helmet: { bare: 1, up: 2.4, art: () => 'M lathe profile=[(9.8,-15),(7.8,-9),(7.4,-3),(7.4,4),(7,7)] open=[(-5,6),(5,6),(5.5,0),(4.9,-6.4),(2.6,-9.4),(-2.6,-9.4),(-4.9,-6.4),(-5.5,0)] thick=0.5\ng lathe profile=[(7.7,5),(7.6,7.8),(6,10.8),(2.8,12.8),(0,13.4)] thick=0.4\nq lathe profile=[(8,4.2),(8,6.4)] thick=0.5\nq panel on=head shape=[(-1.5,6.4),(1.5,6.4),(0.7,4),(0.7,-2.4),(-0.7,-2.4),(-0.7,4)] thick=1.6', draw: () => `${[-0.9, 0, 0.9].map((a) => `q line ${seam([[8.2, 6.4], [7.6, 9], [5.8, 11.4], [2.8, 13]], a)} only=g`).join('\n')}\nk dot ${[-1.35, -0.9, -0.45, 0.45, 0.9, 1.35].map((a) => on(8.6, a, 5.4)).join(' ')} only=q` },
  // (A round bowl with a brow guard, broad cheek pieces hung from it, and a
  // stiff fan of horsehair across it, as an officer's is worn.)
  galea: { up: 5.2, tight: 1, art: () => `c ball (0,11.4,-2,8.6,5,1.5) blend=0\ng lathe profile=[(7.6,4.8),(7.7,7.6),(6.2,10.2),(3,11.6),(0,12)] thick=0.4\nq lathe profile=[(9.4,4.6),(8.6,5.4),(7.9,6.6)] thick=0.4\ng panel on=head shape=[(5.1,5),(8,5),(8,-3),(6.6,-7.4),(3.8,-7.8),(4.9,-4.4),(4.4,-1.4),(5.4,1)] thick=0.8 mirror`, draw: () => `${[-1.45, -1.1, -0.75, -0.4, -0.1, 0.2, 0.5, 0.85, 1.2, 1.5].map((a) => `c-1 line (${n2(Math.sin(a) * 5)},${n2(11.4 + Math.cos(a) * 3)},-0.6) (${n2(Math.sin(a) * 8.6)},${n2(11.4 + Math.cos(a) * 5)},-0.9) only=c`).join('\n')}\nq line (-5.4,13,1) (-2.8,14.4,1) (0,14.9,1) (2.8,14.4,1) (5.4,13,1) only=c\nq line (5.2,0.8,6) (4.7,-1.4,6) (5.1,-4.4,6) (4.2,-7,6) only=g\nq line (-5.2,0.8,6) (-4.7,-1.4,6) (-5.1,-4.4,6) (-4.2,-7,6) only=g\nk dot (6.6,3.4,5) (-6.6,3.4,5) only=g` },
  // (Black iron: a tall comb, a peak over the eyes, plates down the cheeks,
  // and embers showing where they join.)
  ashhelm: { up: 4.4, tight: 1, art: () => 'g lathe profile=[(7.7,4.4),(7.7,7.6),(6.2,11),(3,13.4),(0,14.4)] thick=0.4\nd lathe at=(0,0,0.4) profile=[(9.2,3.9),(7.6,5.6)] oval=0.94 thick=0.5\ng panel on=head shape=[(5,4.6),(8.2,4.6),(8.2,-4),(6.4,-8),(3.4,-8.6),(4.8,-5),(4.3,-1.6),(5.4,1)] thick=0.9 mirror\ng ball (0,9.6,-1.9,0.9,6.6,9) blend=0', draw: () => `z line ${round(8.2, 6.8)} only=g\nz line (5.6,1,6) (4.7,-1.6,6) (5.2,-5,6) (4,-8,6) only=g\nz line (-5.6,1,6) (-4.7,-1.6,6) (-5.2,-5,6) (-4,-8,6) only=g\ng+2 dot ${[-1.1, -0.55, 0.55, 1.1].map((a) => on(8.2, a, 7.6)).join(' ')} only=g` },
  // (Four pieces of hide sewn together, turned up in fleece, flaps down.)
  lcap: { up: 0.5, tight: 1, art: () => 'o lathe profile=[(7.6,4.8),(7.7,7.2),(6.4,10),(3,11.6),(0,12)] thick=0.4\nd lathe profile=[(8,4.2),(8.1,6)] thick=0.5\no panel on=head shape=[(5.4,5),(8,5),(8,-3.6),(6.8,-6),(5.4,-4.4)] thick=0.8 mirror trim=d tw=0.7\nd lock (6.4,-5.4,2) (6.6,-8.6,2.6) (6,-11.4,3) w=0.7 mirror', draw: () => `${[-0.95, 0, 0.95].map((a) => `o-2 line ${seam([[8.2, 6], [7.9, 8], [6.4, 10.4], [3, 12], [0, 12.4]], a)} only=o\nj line ${seam([[8.2, 6], [7.9, 8], [6.4, 10.4], [3, 12]], a + 0.16)} only=o dash=1`).join('\n')}` },
  fur: { up: 1, tight: 1, art: () => 'o lathe profile=[(7.6,6),(7.8,9),(5.4,11.8),(0,12.6)]\nj lathe profile=[(8.2,4.4),(9.4,6.2),(8.2,8.2)] thick=1.1 wave=(9,0.5)\nj ball (8,-0.6,-1,2,5.4,2.8) mirror blend=0', draw: () => 'o-1 line (0,12.6,-1.9) (0.6,11.4,3) (0.6,8.6,6) only=o' },
  kav: { bare: 1, up: 0.6, art: () => `g lathe profile=[(6.6,-9),(8,-4),(8.4,2),(8,7),(5.6,11),(0,12.6)] open=[(-5.6,3.6),(0,4.6),(5.6,3.6),(5,-8),(3,-12),(-3,-12),(-5,-8)] thick=0.8 ridge=0.5 trim=z tw=0.5` },
  // (One great scallop: ribs from the crown out to a scalloped lip.)
  shellhelm: { up: 1.4, tight: 1, art: () => 'o lathe profile=[(10,3.8),(8.6,6),(7.4,9.4),(4.4,12),(0,13)] wave=(9,0.9) thick=0.6 trim=d tw=0.9\no ball (0,13,-1.9,1.8,1.3,1.8) blend=0', draw: () => `${[-1.45, -1, -0.55, -0.1, 0.35, 0.8, 1.25].map((a) => `o-2 line ${seam([[10.4, 4.6], [9, 6.6], [7.8, 9.6], [4.8, 12.2], [1.6, 13.2]], a)} only=od`).join('\n')}\n${[-1.22, -0.77, -0.32].map((a) => `o+1 line ${seam([[9.6, 5.6], [8.4, 8], [6.2, 11]], a)} only=o`).join('\n')}` },
  // (Rows of fired plates tied on with cord, down to the shoulders, as the
  // buried soldiers wear them.)
  clayhelm: { bare: 1, up: 2.6, art: () => 'o lathe profile=[(9.6,-13),(8.4,-8),(8,-2),(8,4),(7.2,8.4),(4,11.6),(0,12.4)] open=[(-5.2,5.6),(5.2,5.6),(5.8,0),(5,-6.6),(2.8,-10),(-2.8,-10),(-5,-6.6),(-5.8,0)] thick=0.6 trim=d tw=0.7\nd ball (0,12.8,-1.9,1.7,1.2,1.7) blend=0', draw: () => `${[8.4, 4.4, 0.4, -3.6, -7.6].map((y) => `o-2 line ${round(y > 6 ? 8 : 8.6 + Math.max(0, -y - 4) * 0.1, y)} only=o`).join('\n')}\n${[[10.4, 6.6, 0], [6.4, 8.4, 1], [2.4, 8.7, 0], [-1.6, 8.7, 1], [-5.6, 8.9, 0], [-9.6, 9.6, 1]].map(([y, r, o]) => `j dot ${[-1.5, -1, -0.5, 0, 0.5, 1, 1.5].map((a) => on(r, a + o * 0.25, y)).join(' ')} only=o`).join('\n')}` },
  hood: { bare: 1, art: () => hood('o') },
  cowl: { bare: 1, art: () => `${hood('o')}\nd panel on=head shape=[(-6.6,-2.4),(0,-1.4),(6.6,-2.4),(5.6,-9),(0,-12),(-5.6,-9)] thick=1.4` },
  ashhood: { bare: 1, art: () => hood('o', 'trim=c tw=0.8') },
  mushcap: { up: 2.4, art: () => 'o lathe profile=[(12.8,4.6),(10.4,8.6),(6.6,11.8),(0,14)]\nw ball (0.6,8,11,1.9) (-7.4,8.2,8,1.8) (6,9.2,8,1.6) (-2,12,5.6,1.5) blend=0' },
  conehat: { up: 2.2, art: () => 'o lathe profile=[(12.6,3.8),(8,8),(3,12.6),(0,15)] bands=[(d,5.4,6),(d,8.4,9),(d,11.4,12)] tilt=(3,4)' },
  // (A magistrate's winter hat: a black brim turned up all round, a crown
  // under red tassels, a knob for his rank; and the charm that holds him.)
  guanmao: { up: 5.2, art: () => 'R lathe profile=[(7.6,6),(6.6,9.4),(3.6,12),(0,12.8)] thick=0.5\no lathe profile=[(7.6,4.6),(9.2,5.2),(10.2,9.4)] thick=0.6\nq ball (0,13.6,-1.9,1.2,0.9,1.2) blend=0\n2 ball (0,15.2,-1.9,1.5) blend=0', draw: () => `${[-1.1, -0.6, -0.1, 0.4, 0.9].map((a) => `R-2 line ${seam([[7.4, 8], [6.8, 10], [3.8, 12.4], [1, 13.2]], a)} only=R`).join('\n')}\nstamp at=(0,7.6,10) over rows=YYYYy/YR2Ry/YYRYy/YRRRy/YYRYy/YRYRy/YYYYy/YRRYy/YYRYy/YRYYy/YYRRy/YYYYy/YRYRy/YYRYy/YYYYy/yyyyy` },
  // (Set on a hide band, spread wide and low.)
  antlers: { over: 1, up: 6, art: () => `d lathe profile=[(7.3,5.4),(7.3,7)] thick=0.5\n${both((g) => `o limb (${g * 4.4},8.4,0,1.2) (${g * 7},11.4,-0.6,1.05) (${g * 11},12.2,-1,0.95) (${g * 13.4},16.2,-1,0.45) blend=0.2\no limb (${g * 6.6},11,-0.4,0.95) (${g * 5.6},15.8,0.6,0.4) blend=0.2\no limb (${g * 9.8},12,-0.8,0.9) (${g * 9.8},16.6,0,0.4) blend=0.2\no limb (${g * 5.4},9.6,0,0.85) (${g * 9.6},9,2.4,0.35) blend=0.2`)}`, draw: () => `j dot ${[-1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2].map((a) => on(8, a, 6.2)).join(' ')} only=d` },
  // (Oiled canvas, shining wet: sewn in gores, short before and long behind.)
  souwester: { up: 1, art: () => 'o lathe at=(0,0,-2.8) profile=[(12.6,3.4),(9.4,4.4),(7.7,5.8)] wave=(1,2.6,1.57) thick=0.5 trim=d tw=0.7\no lathe profile=[(7.6,5.2),(7.7,7.6),(6,10.4),(2.6,12),(0,12.3)] thick=0.4\nd lathe profile=[(7.9,5),(7.9,6.2)] thick=0.4\nd lock (6.6,3,2) (6.8,-3,3) (4,-9.6,4.4) w=0.7 mirror', draw: () => `${[-1.1, -0.35, 0.4, 1.1].map((a) => `o-2 line ${seam([[8.2, 6.4], [8, 8], [6.4, 10.6], [2.8, 12.3], [0, 12.6]], a)} only=o`).join('\n')}\nj line ${seam([[7.6, 8.6], [6.2, 10.6]], -0.75)} only=o` },
  wreath: { over: 1, art: () => garland(['1', '2', '3', '1']) },
  flower: { over: 1, art: () => `${run(5, (i) => `2 ball (${n2(5.4 + Math.cos(i * 1.257) * 1.9)},${n2(6 + Math.sin(i * 1.257) * 1.9)},4.4,1.45)`)}\nq ball (5.4,6,5.6,1.15)` },
  // (Thin, and rising to a point over the brow, where the stone's set.)
  circlet: { over: 1, art: () => 'q lathe profile=[(7.2,5),(7.2,6)] thick=0.45\nq ball (0,7,6.4,1.3,1.9,0.9) blend=0\nq ball (3.4,6.8,5.7,0.9,1.2,0.8) mirror blend=0\nc ball (0,6.8,7.1,0.9,1.2,0.8) blend=0', draw: () => 'j dot (-0.4,7.4,8) only=c' },
  goggles: { over: 1, art: () => GOGGLES.art, draw: () => GOGGLES.draw },
};
// (Round 163: a hat of them is pushed up on the brow, out of the way of the
// eyes; else they're over them, dark glass with the sky in it.)
const GOGGLES = {
  art: 'e lathe profile=[(7.5,5.2),(7.5,7)] thick=0.4\nq ball (3.1,6.4,6.2,2.7,2.6,1.3) mirror blend=0\nx ball (3.1,6.4,7.2,1.9,1.8,0.8) mirror blend=0\ne ball (0,6.3,6.9,1,0.7,0.6) blend=0',
  draw: 'w line (-3.9,6.6,8) (-3,7.5,8) only=x\nw line (2.3,6.6,8) (3.2,7.5,8) only=x',
};

// ------------------------------------------------------------ on the face
const MARKS = {
  warpaint: ['#2a5aa8', () => 'y line (1.6,-1.7) (5.4,-1.3) mirror w=0.55\ny line (2.2,-2.9) (4.8,-2.6) mirror'],
  tattoo: ['#2a4a6a', () => 'y line (-4,-1.7) (-3.4,-3.2) (-4.2,-4.6)\ny dot (-4.8,-2.8)'],
  mole: ['#4a2a20', () => 'y dot (2.9,-4.2)'],
  stripes: ['#c83a32', () => 'y line (2.6,-1.6) (2.4,-4) mirror\ny line (4.1,-1.4) (3.8,-3.6) mirror'],
  tidelines: ['#2a6a9a', () => 'y line (1.8,-2) (3,-2.6) (4.2,-2) (5.4,-2.6) mirror\ny line (2.2,-3.6) (3.2,-4.1) (4.2,-3.6) mirror'],
  kohl: ['#2a1e30', () => 'y line (1.4,0.9) (2.8,1.6) (4.4,1) (5.6,1.8) mirror\ny line (1.6,-1) (4,-1.1) mirror'],
  runes: ['#3a6a8a', () => 'y line (-2.6,3.6) (-2.6,5.4)\ny line (0,3.4) (0,5.6)\ny line (2.6,3.6) (2.6,5.4)\ny dot (-1.7,5) (1,4.2) (1.7,3.8)'],
  chinlines: ['#2a4a5a', () => 'y line (-1.1,-7) (-1.1,-8.4)\ny line (0,-7) (0,-8.6)\ny line (1.1,-7) (1.1,-8.4)'],
  crescent: ['#d8a830', () => 'y line (-1.3,5) (-0.8,3.8) (0,3.4) (0.8,3.8) (1.3,5)'],
  spots: ['#f4ece0', () => 'y dot (4.7,2.4) (5.3,0.6) (5,-1.4) (4,-2.9) (2.8,-3.8) mirror'],
};
const FACE = {
  freckles: { y: 0.42, art: '3 dot (-4.4,-1.9) (-3.1,-2.4) (-1.7,-1.9) (1.6,-2.2) (3,-1.8) (4.3,-2.4) (0,-1.5)' },
  scar: { art: '4 line (-3.6,3.4) (-3.1,1.6)\n4 line (-3.3,-1.4) (-2.7,-3.8)' },
  burn: { art: '4 dot (-4,-1.8) r=0.9\n4 dot (-4.6,-3.1) r=0.8\n4 dot (-3.6,-4.4) r=0.7\n5 dot (-4.4,-2.2) (-3.6,-3.6)' },
  // (Linen wound round the head, not quite clean.)
  bandage: { art: '6 lathe profile=[(7.5,3.9),(7.6,6.9)] thick=0.45 tilt=(-9,3)', draw: () => `6-2 line ${round(8.1, (a) => 5.6 + a * 0.9)} only=6\n6-1 line ${round(8.1, (a) => 5.4 - a * 1.1)} only=6\n5 dot (-3.4,6.4,6) (-2.9,6.4,6) (-3.4,5.8,6) (-2.9,5.9,6) (-2.4,5.9,6) only=6` },
  nosering: { draw: () => 'stamp at=(0,-3.3,7) rows=q.q/.q. only=s' },
  earring: { art: 'q ball (6.7,-4.4,-1.6,0.95,1.35,0.95) mirror' },
  // (Round 163: from the eyes out: a frame round each, narrower on the far
  // side, a bridge, an arm back to the ear, a glint on the glass.)
  glasses: { draw: () => 'stamp at=near off=(0,-2) rows=.GGGGG./G~~...G/G~....G/G.....G/G....~G/.GGGGG.\nstamp at=far off=(0,-2) over rows=.GGGG./G~~..G/G~...G/G....G/G....G/.GGGG.\nstamp at=near off=(5,-1) rows=GGG only=s\nstamp at=near off=(-5,-1) rows=GGG. only=s' },
  monocle: { draw: () => 'stamp at=near off=(0,-3) rows=.qqqqq./q~~...q/q~....q/q.....q/q.....q/.qqqqq.\nstamp at=near off=(-4,2) rows=...q/..q./..../.q../..../.q../..../..q./..../...q/..../...q/..../..q./..../..q./..../..q./..../..q.' },
  eyepatch: { draw: () => '7 line (-1.6,2.6,9) (1.4,4.6,8) (5,7.6,4) (6.4,9.4,0) turn over only=shb\n7 line (-4.6,1.4,7) (-6.4,2.2,2) (-8,2.6,-3) turn over only=shb\nstamp at=near off=(0,-3) rows=.99999./9888889/9889999/9999999/.99999./..999..' },
  goggles: { art: 'e lathe profile=[(7.2,-0.9),(7.2,1.1)] thick=0.35', draw: () => 'stamp at=near off=(0,-4) rows=..qqqqq../.qkkkkkq./qkxwwxxkq/qkwwxxxkq/qkwxxxxkq/qkxxxxwkq/.qkkkkkq./..qqqqq..\nstamp at=far off=(0,-4) over rows=..qqqq./.qkkkkq/qkxwwxk/qkwwxxk/qkwxxxk/qkxxxwk/.qkkkkq/..qqqq.\nstamp at=near off=(5,-1) rows=ee/ee only=s' },
  // (A smith's mask against the ash: hide, a brass seat to each filter.)
  ashmask: { art: '9 panel on=head shape=[(-6.6,-1.9),(0,-1),(6.6,-1.9),(5.8,-8),(0,-11),(-5.8,-8)] thick=1.5\n7 ball (3.4,-5.4,6.4,2,1.9,1.3) mirror blend=0', draw: () => '7+1 line (-6.4,-2.3,6) (-3,-1.8,8) (0,-1.5,9) (3,-1.8,8) (6.4,-2.3,6) only=9 dash=1\n8 dot (3.4,-5.4,8) (2.9,-5.4,8) (3.9,-5.4,8) (-3.4,-5.4,8) (-2.9,-5.4,8) (-3.9,-5.4,8) only=7\n9-1 line (0,-2,9) (0,-10,8) only=9\n9 line (-6,-2.6,4) (-7.4,0.4,-1) only=sh\n9 line (6,-2.6,4) (7.4,0.4,-1) only=sh' },
  shells: { art: run(7, (i) => { const a = (i - 3) * 0.42; return `${i % 2 ? 4 : 6} ball (${n2(Math.sin(a) * 6.4)},${n2(-14 + (1 - Math.cos(a)) * 3)},${n2(Math.cos(a) * 6.6 - 3.4)},1.15,1.35,0.9) on=body`; }) },
};

// (Round 161) What each thing's made of, by its letter: the few marks it's
// drawn with where light turns to shade (see paint.js). One or two rough or
// woven things to a person, and plain cloth beside them.
const HAT_STUFF = {
  straw: 'o:straw', conehat: 'o:straw', widehat: 'o:rough', feather: 'o:rough', bycocket: 'o:rough', tricorn: 'd:leather', cap: 'o:rough', beret: 'o:rough', headwrap: 'o:weave',
  bonnet: 'o:quilt', pointed: 'o:rough', turban: 'o:weave', headband: 'o:weave', lcap: 'o:leather', fur: 'o:leather j:fur', shellhelm: 'o:leather',
};
const STUFF = {
  vest: 'v:rough', fisher: 'v:knit', miner: 'v:leather', hunter: 'v:rough', plaid: 'a:weave', apron: 'a:weave', smith: 'v:leather', farmer: 'v:weave', traveller: 'v:leather',
  rags: 'a:rough', robe: 'v:rough', guard: 'g:scales', ashwrap: 'a:rough', mistcloak: 'v:rough', tidewrap: 'v:leather', bodice: 'v:leather', pinafore: 'a:weave', shawl: 'c:knit', poncho: 'a:weave',
  jerkin: 'v:leather', doublet: 'a:quilt', braces: 'a:weave', kaftan: 'a:weave', cardigan: 'v:knit',
};
const ARMOUR_STUFF = { leather: 'v:leather', linen: 'a:quilt', chain: 'g:scales', tabard: 'g:scales', plate: 'M:scales', coat: 'v:leather' };
const madeOf = (ink, said = '') => {
  for (const [, l, s] of said.matchAll(/(\S):(\w+)/g)) if (ink[l] && !ink[l].endsWith('!')) ink[l] += `:${s}`;
};
// How someone's face rests when nothing's the matter (hardly anyone's is
// blank): a little pleased, amused, level, grave, wistful.
const RESTS = [{ smile: 0.4 }, { smile: 0.5, browOut: 0.2 }, { smile: 0.3, lid: 0.12 }, { smile: 0.1 }, { smile: -0.1, browIn: -0.15 }, { smile: 0.34, browIn: 0.25 }];

// ------------------------------------------------------------- the figure
const HOODED = new Set(['hood', 'cowl', 'ashhood']);
const HOLY = new Set(['robe_white', 'robe_saint', 'robe_pearl']);
// Hair lies flat under a hat: what stands up from the head goes, and what
// hangs from it stays.
const UNDER_HAT = { mohawk: 'buzz', spiky: 'short', topknot: 'buzz', undercut: 'buzz', bun: 'slick', afro: 'curly', twinbuns: 'pigtails', halfup: 'long', crownbraid: 'slick', tonsure: 'short', receding: 'short' };
const TIGHT = { curly: 'short', pigtails: 'braids', shaggy: 'short', ponytail: 'slick' };

// Turned the other way, what hangs behind one ear hangs behind the other
// (but for hair that's worn to one side: it stays there).
const SIDED = new Set(['sidebraid', 'sidepart', 'swept', 'undercut']);
const minus = (v) => (v[0] === '-' ? v.slice(1) : `-${v}`);
const mirrored = (art) => art.replace(/(^|\s)\((-?[\d.]+),/g, (q, a, x) => `${a}(${minus(x)},`).replace(/part=(-?[\d.]+)/g, (q, x) => `part=${minus(x)}`).replace(/tuck=(-?1)\b/g, (q, x) => `tuck=${minus(x)}`);

const words = (t) => t.split(/\s+/).filter(Boolean);
// (The engine's `ball` is one ball: several on a line are a line each.)
const apart = (t) => {
  const m = /^(\S+ ball) ((?:\([^)]*\) ?){2,})(.*)$/.exec(t);
  return m ? m[2].match(/\([^)]*\)/g).map((p) => `${m[1]} ${p} ${m[3]}`) : [t];
};
export const formsOf = (text) => parseForms(text.split('\n').flatMap((t) => apart(t.trim())).map((t, i) => ({ text: t, line: i + 1 })).filter((q) => q.text), words);

// `mien`: how they feel. `o`: { seed (who they are: what isn't said of
// their face is settled from it), blink, talk (0 to 2: how far their
// mouth's open as they speak) }. Gives the engine's model, and what each
// letter's made of.
export function personOf(look, mien = 'calm', o = {}) {
  const W = wornBy(look);
  const F = featuresOf(look, o.seed || 0);
  const E = MIENS[mien] || MIENS.calm;
  const child = !!look.small;
  const skin = toHex(W.skin);
  const hair = toHex(W.hair);
  const muts = !W.skel && Array.isArray(look.mut) ? look.mut : [];
  const c16 = (c) => toHex(hex(c).slice(0, 3));
  const ink = {
    s: `${skin}:skin`, k: '#221620!', w: '#f0ece6!', h: hair, m: c16(mix(shade(skin, 0.62), [150, 40, 46], 0.4)), n: '#4a1420!', t: '#f4ece0!',
  };
  const eye = look.eyeColor || '#4a3a2a';
  ink.i = c16(mix(eye, '#ffffff', 0.06));
  ink.b = c16(mix(hair, skin, W.hair[0] + W.hair[1] + W.hair[2] > 560 ? 0.28 : 0.08));
  const L = [];
  const S = []; // (what's drawn on after)
  const add = (...t) => L.push(...t);
  // (Which way they're turned: most toward what they're saying, some not.)
  const left = !!o.seed && noise(F.h, 25) < 0.4;

  // The head and what it does.
  // (Round 161: soft and round, or grown, or a little worn; it was all one
  // age before, and that nobody's.)
  const years = o.seed ? noise(F.h, 21) : 0.4;
  const age = F.old ? 0.75 : child ? 0 : years > 0.78 ? 0.36 : 0;
  const young = F.old ? 0 : child ? 0.95 : years > 0.78 ? 0 : 0.72 - years * 0.7;
  if (W.skel) add('s face jaw=0.35 width=0.95 cheek=0 chin=0.35 nose=0 bridge=0 ears=0 neck=0 age=0.6 real=0.5 brow=0.9');
  else {
    add(`s face ${JAW[F.jaw]} ${NOSE[F.nose]} age=${n2(age)} young=${n2(young)} neck=${child ? 0.2 : F.jaw === 'square' || F.jaw === 'broad' ? 0.65 : 0.35} blush=l`);
    // (Some colour in every cheek; more with some feelings.)
    const flush = look.mark === 'blush' ? 2 : Math.max(E.flush || 0, child ? 1 : 0);
    ink.l = `${flushed(skin, '#e05a50', (F.old ? 0.12 : 0.17) + 0.17 * flush)}:skin`;
    const lashes = look.lashes || look.mark === 'kohl';
    add(`k eyes white=w iris=i ${EYE[F.eyes]} gap=${n2(2.7 + F.set * 0.14)} ${lashes ? 'lash=k' : ''} ${E.bags ? 'bags=s' : ''}`);
    add(`b brows ${BROW[F.brows]}`);
    if (look.mark === 'lips') ink.m = '#b02c40';
    add(`m mouth ${LIP[child && F.lips === 'small' ? 'even' : F.lips]} inner=n teeth=t`.replace(/full=[\d.]+/, (q) => (look.mark === 'lips' ? 'full=0.95' : q)));
  }
  if (child) add('- torso wide=0.8 build=0.1');
  else add(`- torso wide=${n2(muts.includes('dense') ? 1.12 : 0.95 + noise(F.h, 22) * 0.1)} build=${muts.includes('dense') ? 1 : 0.5}`);

  // The hair, and what's grown on the chin.
  const hat = HATS[W.hat] ? W.hat : '';
  const H = hat ? HATS[hat] : null;
  let up = H?.up ? H.up + 1.3 : 0;
  let style = W.skel ? null : HAIR[look.hairStyle] ? look.hairStyle : look.hairStyle === 'bald' ? null : 'short';
  if (H && !H.over && style) {
    style = H.bare ? null : UNDER_HAT[style] || style;
    if (H.tight && TIGHT[style]) style = TIGHT[style];
  }
  if (style) {
    ink.f = c16(mix(dim(skin, 0.5), hair, 0.42));
    ink.c = ink.c || c16(W.accent);
    add(left && !SIDED.has(style) ? mirrored(HAIR[style].art) : HAIR[style].art);
    up = Math.max(up, HAIR[style].up || 0);
  } else if (H?.bare && !HOODED.has(hat) && hat !== 'kav' && look.hairStyle !== 'bald' && !W.skel) add('h hair len=5 volume=0.1 part=0.2 rough=0.2 loose=0');
  if (!W.skel && look.beard) {
    if (look.beardStyle === 'stubble') {
      ink.f = c16(mix(skin, hair, 0.26));
      add('f beard len=0.2 full=0.95 lip=0.5 rough=0');
    } else {
      ink.c = ink.c || c16(W.accent);
      add(BEARD[look.beardStyle || 'full'] || BEARD.full);
    }
  } else if (STACHE[look.acc] && !W.skel) add(STACHE[look.acc]);

  // What they've on.
  dress(add, ink, look, W, muts, c16, o.seed ? F.h : 0, S);

  // The hat.
  if (H) {
    const own = W.hatColor || W.hatTint;
    const base = {
      straw: '#dcb850', feather: '#4a3a5a', cap: '#3a6a9a', scarf: '#dccaa6', coif: '#ece6d8', chef: '#f2f0ea', lcap: '#7a5232', fur: '#6a4a34', shellhelm: '#c89a78', conehat: '#dcc070',
    }[hat];
    ink.o = c16(own && /^#[0-9a-f]{6}$/i.test(own) ? own : hatColour(hat) || base || '#6a4a2a');
    ink.d = c16(hat === 'tricorn' ? '#322a3c' : dim(ink.o, 1.5));
    if (hat === 'ashhelm') ink.d = '#463e4c:metal';
    if (hat === 'laurel') ink.d = '#8a6420';
    ink.b = ink.b || ink.o;
    // (What's dyed of a wide hat is its band.)
    const dyed = ink.o;
    if (hat === 'widehat') ink.o = '#5a4030';
    const band = { straw: '#a0402a', feather: '#c89030', pointed: '#d8b040', widehat: dyed, tophat: '#8a2a3a', bycocket: '#7a5a2a', bonnet: '#c85a6a', cap: c16(dim(ink.o, 1.4)) }[hat];
    ink['0'] = band || c16(dim(ink.o, 1.6));
    ink.g = ['helmet', 'galea', 'ashhelm', 'kav', 'miner'].includes(hat) ? `${hat === 'kav' ? '#4a4870' : hat === 'ashhelm' ? '#5a5460' : hat === 'miner' ? '#d0a838' : hat === 'galea' ? c16(W.hatColor || '#b89040') : c16(/^#[0-9a-f]{6}$/i.test(W.hatTint || '') ? W.hatTint : '#a2a6b4')}:metal` : ink.g;
    ink.q = '#e0b040:metal';
    if (hat === 'helmet') ink.M = '#5a6072:metal:scales';
    ink.c = ink.c || c16(W.accent);
    ink.z = hat === 'ashhelm' ? '#f0681e!' : hat === 'kav' ? '#5ad8f0!' : '#fff0a0!';
    ink.e = ink.e || '#4a3020';
    ink.x = '#3a4a78:metal';
    ink['1'] = '#5aa040';
    ink['2'] = hat === 'flower' ? '#e860a0' : '#d8483a';
    ink['3'] = '#4a8a34';
    if (hat === 'guanmao') Object.assign(ink, { Y: '#f0dc78!', y: '#c09a3c!', 2: '#d8483a', R: '#c02c28' });
    // (Its band's letter is the brows' in the forms: told apart here.)
    add(H.art().replace(/bands=\[(\(.*?\))\]/g, (q) => q.replace(/\(b,/g, '(0,')).replace(/^b /gm, '0 ').replace(/^w /gm, 'j '));
    ink.j = { feather: '#e8e4dc', bycocket: '#c83a32', bandana: '#f4ece0', fur: '#e4dccc', mushcap: '#f4ecdc' }[hat] || '#f0ece6';
    if (H.draw) S.push(H.draw());
    madeOf(ink, HAT_STUFF[hat]);
    if (HOODED.has(hat) || hat === 'kav') up = Math.max(up, 0.6);
  }

  // On the face, and whatever else is strange about it.
  if (!W.skel) {
    const mark = MARKS[look.mark];
    if (mark) {
      ink.y = c16(mix(skin, mark[0], 0.85));
      add(mark[1]());
    }
    const A = FACE[look.acc];
    if (A) {
      Object.assign(ink, { 3: c16(mix(skin, [150, 70, 40], 0.4)), 4: look.acc === 'shells' ? '#e8a8a0' : c16(mix(skin, [196, 74, 70], 0.55)), 5: look.acc === 'bandage' ? '#b8584a!' : c16(mix(skin, [236, 160, 140], 0.6)), 6: look.acc === 'bandage' ? '#e8dcc4:weave' : '#f0e8d8', 7: look.acc === 'eyepatch' ? (W.hair[0] + W.hair[1] + W.hair[2] > 260 ? '#2c2028!' : '#8a6244!') : '#a08058:metal', 8: look.acc === 'eyepatch' ? '#4e404e!' : '#f0681e!', 9: look.acc === 'ashmask' ? '#4a4246' : '#241c24' });
      ink.q = ink.q || '#e8c040:metal';
      ink.g = look.acc === 'glasses' && !(H && ink.g) ? '#8a86a0:metal' : ink.g || '#9a9aa8:metal';
      ink.e = ink.e || '#4a3020';
      ink.x = ink.x || '#3a4a78:metal';
      ink.G = lit(W.skin, 1)[0] * 0.3 + W.skin[1] * 0.6 > 130 ? '#3a2c3c!' : '#e0bc6a!';
      if (A.art) add(A.art);
      if (A.draw) S.push(A.draw());
    }
    if (E.tears) {
      ink.T = '#a8dcf4!';
      add('T line (-3.2,-1.5) (-3.4,-4.6)\nT line (3,-1.5) (3.2,-3.6)');
    }
    if (E.sweat) {
      ink.T = '#a8dcf4!';
      add('T dot (5,3.8) (5.2,2.9)');
    }
    strange(add, ink, muts, skin, c16);
  } else skull(add, ink);
  // Eyes that burn in the dark (the dead, the drowned, constructs).
  if (look.eyes) {
    ink.X = `${c16(look.eyes)}!`;
    ink.Y = `${c16(lit(look.eyes, 4))}!`;
    ink.Z = '#161020!';
    add(look.visor ? 'Z panel on=head shape=[(-6.6,1.7),(6.6,1.7),(6.4,-1.5),(-6.4,-1.5)] thick=1.4\nX line (-5.6,0.1) (5.6,0.1) w=0.5' : 'Z dot (-2.7,0) (2.7,0) r=1.5\nX dot (-2.7,0) (2.7,0) r=1\nY dot (-2.8,0.2) (2.6,0.2)');
  }

  if (muts.includes('antennae')) up = Math.max(up, 6);
  // How it's framed: the head big, less so under a hat, and lower down.
  // (Round 161: the face fills it, and the shoulders run out below.)
  const head = Math.max(29, (look.acc === 'shells' || muts.includes('twin_hearts') ? 35.5 : child ? 37.5 : 38.4) - up * 0.95);
  const crown = 10 + up;
  const U = head / 20;
  const top = 1.1 + crown * U;
  const mood = { ...(E === MIENS.calm && !W.skel ? RESTS[o.seed ? Math.floor(noise(F.h, 26) * RESTS.length) : 0] : E.mood) };
  if (!W.skel) for (const [k, v] of Object.entries(LIDS[F.eyes] || {})) mood[k] = Math.max(-1, Math.min(1, (mood[k] || 0) + (mood.wide ? 0 : v)));
  if (o.blink) mood.lid = 1;
  if (o.talk) mood.open = Math.max(mood.open || 0, [0, 0.32, 0.62][o.talk] || 0);
  const yaw = o.seed ? (15 + Math.round(noise(F.h, 23) * 14)) * (left ? -1 : 1) : 20;
  const text = L.join('\n');
  const model = {
    w: SIZE, h: SIZE, head, at: [n2(SIZE / 2 - 1), n2(Math.min(28.6, Math.max(20, top)))], turn: [yaw, F.old ? -4 : 2, Math.round((noise(F.h, 24) - 0.5) * 9)], body: Math.round(yaw * 0.35),
    light: [-0.566, 0.566, 0.62], rim: 0, mood, ...(E.gaze ? { gaze: E.gaze } : {}), forms: formsOf(text),
  };
  if (S.length) model.strokes = S.join('\n');
  for (const k in ink) if (!ink[k]) delete ink[k];
  return { model, inks: ink, text };
}

// What each letter of their clothes is made of (see WEAR), and the forms.
function dress(add, ink, look, W, muts, c16, h, S) {
  if (W.skel) {
    ink.d = '#3a3440';
    add('d garment open=[(-7,-9),(7,-9),(6,-16),(0,-18),(-6,-16)] thick=0.1');
    return;
  }
  const { oc, gear } = W;
  const a = c16(W.shirt);
  const own = (v, d) => c16(v || d);
  ink.a = a;
  ink.c = ink.c || c16(W.accent);
  ink.q = '#e0b040:metal';
  ink.e = own(oc.belt, '#4a2e1a');
  ink.u = '#ece4d2';
  ink.p = c16(dim(W.shirt, 2));
  let trim = c16(oc.trim || (look.accent && W.outfit === 'plain' ? dim(W.shirt, 1.6) : lit(W.shirt, 1.6)));
  let kind = W.robe ? (HOLY.has(W.outfit) ? 'holy' : 'robe') : { baker: 'apron' }[W.outfit] || (WEAR[W.outfit] ? W.outfit : 'plain');
  ink.v = own({ vest: oc.vest, fisher: oc.vest, miner: oc.vest, hunter: oc.hood, apron: oc.apron, smith: oc.apron, farmer: oc.overall, traveller: oc.coat, mistcloak: oc.mantle, tidewrap: oc.vest, pinafore: '#ece6d8', bodice: a, jerkin: a, tailcoat: a, cardigan: a, robe: oc.robe, holy: oc.robe }[kind], a);
  if (W.outfit === 'baker') ink.v = own(oc.apron, '#f0ece4');
  if (kind === 'tailcoat') ink.v = a;
  if (kind === 'fisher') trim = c16(lit(ink.v, 2));
  if (kind === 'traveller') trim = own(oc.collar, '#7a6a4a');
  if (kind === 'ashwrap') {
    ink.c = own(oc.sash, '#c84a1a');
    trim = own(oc.hem, '#1e1a1c');
  }
  if (kind === 'mistcloak') trim = own(oc.fringe, '#4a5a44');
  if (kind === 'ballgown' || kind === 'dress') trim = '#f4ecdc';
  if (kind === 'kaftan') trim = '#e0b848';
  if (kind === 'poncho') trim = '#f0e2c0';
  if (kind === 'plaid') ink.p = own(oc.check, '#5a1e1a');
  if (kind === 'rags') ink.p = own(oc.patch, '#6a5a4a');
  if (kind === 'robe' || kind === 'holy') ink.u = c16(dim(oc.robe || '#5a4a6a', 1.8));
  if (kind === 'guard') {
    ink.g = '#8a8a98:metal';
    trim = '#e6d6a4';
  }
  let art = WEAR[kind](kind === 'plain' && !W.pattern && !W.skel ? Math.floor(noise(h, 27) * 4) : 0);
  if (gear.body && ARMOUR[gear.body]) {
    art = ARMOUR[gear.body]();
    ink.v = a;
    trim = c16(dim(W.shirt, 1.6));
    if (gear.body === 'tabard') {
      ink.g = '#8a8a98:metal';
      ink.c = c16(W.tint.body || '#b03030');
      trim = '#e6d6a4';
    } else if (gear.body === 'plate') {
      ink.g = `${a}:metal`;
      ink.M = `${c16(dim(a, 1.6))}:metal`; // (mail under the plates)
      trim = c16(W.accent);
    } else if (gear.body === 'chain') ink.g = `${a}:metal`;
    else if (gear.body === 'kav') {
      ink.g = '#4a4870:metal';
      ink.z = '#5ad8f0!';
    } else if (gear.body === 'coat') trim = '#c8a030';
    else if (gear.body === 'linen') trim = c16(dim(W.shirt, 1.4));
  }
  if (kind === 'mistcloak' && !gear.body) S.push('v-1 line (-3,-11.6,4) (-5,-13.4,5) (-6.4,-15.4,5) body only=v\nv-1 line (3,-11.6,4) (5,-13.4,5) (6.4,-15.4,5) body only=v\nv-1 line (-6.6,-11.8,1) (-9.4,-14.4,1) body only=v\nv-1 line (6.6,-11.8,1) (9.4,-14.4,1) body only=v');
  if (kind === 'holy' && !gear.body) S.push('v line (5.4,-10.6,4) (5.4,-14.6,4) body only=r\nv line (4.4,-12,4) (6.4,-12,4) body only=r\nv line (-5.4,-10.6,4) (-5.4,-14.6,4) body only=r\nv line (-4.4,-12,4) (-6.4,-12,4) body only=r');
  if (gear.body === 'plate') S.push('g-2 line (-6.6,-11.9,1) (-4,-12.6,4) (0,-12.9,5) (4,-12.6,4) (6.6,-11.9,1) body only=g\nk dot (-4.6,-11.4,4) (0,-11.8,5) (4.6,-11.4,4) body only=g');
  if (kind === 'miner' && !gear.body) S.push(KERCHIEF('c'));
  if (kind === 'guard' || gear.body === 'chain' || gear.body === 'tabard') ink.u = '#a8926a';
  if (gear.body) madeOf(ink, ARMOUR_STUFF[gear.body]);
  else madeOf(ink, STUFF[kind]);
  // (The trim's letter is `t` in the forms, and the teeth's: told apart.)
  ink.r = trim;
  add(art.replace(/^t /gm, 'r ').replace(/trim=t/g, 'trim=r'));
  const pat = !W.robe && !gear.body ? W.pattern : null;
  if (pat && ['plain', 'vest', 'fisher', 'miner', 'apron', 'smith', 'hunter', 'tunic', 'dress', 'pinafore', 'braces', 'cardigan', 'shawl'].includes(kind)) {
    ink.P = pat === 'embroidered' || pat === 'trim' || pat === 'sash' ? ink.c : pat === 'patches' ? ink.p : c16(lit(W.shirt, 3));
    add({
      stripes: 'p line (-16,-14.8) (0,-17) (16,-14.8)\np line (-16,-13) (-6,-13.4)\np line (16,-13) (6,-13.4)', collar: points('P'), sash: 'P panel shape=[(-13,-10),(-9,-10),(6,-22),(2,-24)] thick=0.9',
      checks: 'p line (-9,-11) (-10,-24)\np line (9,-11) (10,-24)\np line (-14,-14) (0,-17) (14,-14)', dots: 'P dot (-11,-14) (-7.6,-13) (-9.4,-16) (7.6,-13) (11,-14) (9.4,-16) (-5.4,-15.4) (5.4,-15.4)',
      patches: 'P panel shape=[(-11.4,-10.4),(-7.2,-10.4),(-7.4,-13.8),(-11.2,-13.8)] thick=0.4', embroidered: 'P line (-3.4,-11.6) (-1.6,-15.6) (0,-18) (1.6,-15.6) (3.4,-11.6)\nP dot (-5.4,-13) (5.4,-13)', lace: 'u line (-1.4,-13.4) (1.4,-14.6)\nu line (1.4,-13.4) (-1.4,-14.6)', buttons: buttons('q'), trim: 'P line (-3.4,-11.6) (0,-17.4) (3.4,-11.6)',
    }[pat] || '');
    if (pat === 'patches') S.push('u dot (-10.6,-11.9,0) (-9,-11.5,1) (-7.8,-11.9,2) (-7.8,-13.4,3) (-9.2,-13.7,2) (-10.6,-13.4,1) body only=P');
  }
  if (muts.includes('chitin')) {
    ink.C = `${c16(mix(look.skin, [90, 74, 128], 0.6))}:metal`;
    add('C ball (11.4,-13.6,-3,4.4,3,4) mirror on=body lames=2');
  }
  if (look.cape) {
    ink.K = c16(look.cape);
    add('K lathe on=body profile=[(16,-17.4),(12.4,-13),(7.6,-11.4),(6.6,-9.6)] thick=0.9 open=[(-3,-6),(3,-6),(6.4,-30),(-6.4,-30)]\nq ball (3.8,-12.6,4.4,1.2) mirror on=body blend=0');
    S.push('q line (3.8,-12.8,5) (0,-13.8,6) (-3.8,-12.8,5) body over dash=1');
  }
  if (look.neck) {
    ink.N = c16(look.neck);
    add(kerchief('N'));
    S.push(KERCHIEF('N'));
  }
}

// ------------------------------------------------------------ stranger folk
function strange(add, ink, muts, skin, c16) {
  if (!muts.length) return;
  const has = (k) => muts.includes(k);
  if (has('gills')) {
    ink.G = '#4aa8a0';
    add(both((g) => `G lock (${g * 6},1.4,-2) (${g * 9},4.4,-3) (${g * 11},6,-4) w=2 taper=0.2\nG lock (${g * 6},-0.6,-2) (${g * 9.6},-0.4,-3) (${g * 12},0,-4) w=2 taper=0.2\nG lock (${g * 6},-2.6,-2) (${g * 9},-5,-3) (${g * 11},-6.4,-4) w=2 taper=0.2`));
  }
  if (has('dense')) add('- line (-4.4,2.6) (-1.4,1.9) (1.4,1.9) (4.4,2.6) tone=-1');
  if (has('glow')) {
    ink.L = '#a8f8ff!';
    add('L dot (-4.7,-2) (-3.6,-3.6) (4.4,-1.8) (3.8,-3.8) (-2.4,5.2) (3.4,5)');
  }
  if (has('third_eye')) {
    ink.V = '#f4f0ff!';
    ink.U = '#a030e0!';
    ink.S = c16(dim(skin, 2));
    add('S line (-1.7,4.4) (-0.8,5.3) (0.8,5.3) (1.7,4.4) (0.8,3.5) (-0.8,3.5) (-1.7,4.4)\nV line (-1.1,4.4) (1.1,4.4) w=0.4\nU dot (0,4.4) r=0.5');
  }
  if (has('antennae')) {
    ink.A = '#ffd070';
    add(both((g) => `s limb (${g * 2.6},8.6,2,0.9) (${g * 3.6},13,2.6,0.7) (${g * 6},15.6,3,0.55) blend=0.2\nA ball (${g * 6.4},15.9,3,1.3)`));
  }
  if (has('twin_hearts')) {
    ink.B = '#ff6080!';
    add('B dot (-1.7,-11.4) (1.7,-11.4) r=0.8');
  }
}
// A skull: the sockets, the nose's hollow, the teeth.
function skull(add, ink) {
  ink.D = '#1c1420!';
  ink.R = '#6a6058!';
  add('D dot (-2.9,-0.1) (2.9,-0.1) r=1.9\nD dot (0,-3) r=0.65\nD dot (0,-3.8) (-0.6,-3.8) (0.6,-3.8)\nR line (-3,-6.2) (3,-6.2)\nR line (-2,-5.4) (-2,-7.2)\nR line (-0.7,-5.4) (-0.7,-7.2)\nR line (0.7,-5.4) (0.7,-7.2)\nR line (2,-5.4) (2,-7.2)');
}
