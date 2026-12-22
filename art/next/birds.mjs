// (Not in the game yet: to go in art/, be drawn, and be put in forge_pix.js.)
// The great birds among the masters (see art/rig/bird.mjs), each off
// pictures of the bird it is or comes nearest: how it holds its neck, what
// its beak's shaped for, how long it is in the leg.
import { bird } from '../rig/bird.mjs';

export const file = 'great_birds';
export const key = 'GREAT_BIRD_ART';
export const about = 'The great birds among the masters, every frame of what they do.';

const FACE = { k: '#181420!', r: '#a03848!' };

export default [
  // A golden eagle's build under a bald eagle's head: brow like a shelf,
  // the beak deep and hooked, feathers down to its heels; and the legion's
  // harness on it.
  bird({
    name: 'war_eagle',
    about: 'The war eagle: the legions\' own, harnessed in red and bronze.',
    cx: -2,
    mats: { ...FACE, a: '#6e4826', h: '#7c5230', b: '#9c7040', c: '#ece4d4', d: '#f4eee0', p: '#e0a838', w: '#2c2426', f: '#6a4426', g: 'f-1.2', q: '#8a5e34', o: '#36221c', y: '#e8b040', e: '#ffd848!', s: '#a83430', m: '#c89040:metal', n: 'y-1.2' },
    spine: { neck: [11, 34], head: [16, 40], jaw: [18, 38.4] },
    body: `
      s limb (chest,-5,6,0,3) (chest,-3.6,1,7.4,2.4) (chest,-1,-6,6,2.4) blend=1
      s limb (chest,3,6.6,0,2.6) (chest,5,1,6,2.2) (chest,4,-6,3,2.2) blend=1
      m limb (chest,-3.6,1,9.4,2) (chest,5,1,7.6,2) blend=0
      m ball (chest,1.4,0.6,9.4,3,3,1.4) blend=0
      s dot (chest,1.4,0.6,12) size=2x2
      m dot (chest,-4.4,5,9) (chest,-2.4,-4,10) (chest,4.4,-4,8) size=1x1
    `,
    head: `
      c limb (chest,4,4,0,5.8) (neck,4.6) (head,-1,0,0,4) blend=2.5
      d coat (neck,-1,0,0,7) (chest,4,6,0,5) on=c len=6 w=1.7 step=2.4 lift=0.4 dir=(-0.8,-1,0)
      c ball (head,0.4,0.6,0,4.6,4,4) blend=1.5
      d coat (head,-4,1,0,3.6) on=c len=4.6 w=1.5 step=2.2 lift=0.5 dir=(-1,-0.3,0)
      y limb (head,3.6,0.4,0,2.6) (head,7.6,0.4,0,2) (head,10,-1.6,0,1.3) (head,10,-4.4,0,0.5) blend=1
      n dot (head,6.4,0.8,3) size=1x1
      c limb (head,0.4,3.2,2.6,1.3) (head,4.8,2,2.4,1) blend=0
      k dot (head,2.4,1.2,4) size=2x2
      e dot (head,2.9,1.2,5) size=1x1
    `,
    jaw: 'n limb (jaw,0,-0.6,0,1.5) (jaw,5,-1.6,0,0.8) blend=0\nr limb (jaw,1,0.2,0,1) (jaw,4,-0.4,0,0.6) blend=0',
    brow: [4, 1], mouth: [8, -1],
  }),
  bird({
    name: 'thunderbird',
    about: 'The thunderbird: storm-blue, its breast red, lightning in its wings.',
    cx: -2,
    mats: { ...FACE, a: '#2e4488', h: '#34509c', b: '#c04430', c: '#e8dcc4', p: '#dca838', w: '#1c1a2a', f: '#28408c', g: 'f-1.2', q: '#4870b8', o: '#e8b83c', y: '#e8b83c', e: '#f8ffff!', m: '#3c9c9c', n: 'y-1.2', l: '#fff6b0!' },
    spine: { neck: [11, 35], head: [16, 42], jaw: [18, 40.4] },
    tailTip: 'o',
    body: `
      y line (chest,-3,3,11) (chest,1,-1,11) (chest,-1,-3,11) (chest,4,-7,10) w=1
    `,
    over: `
      l line (wing2,-3,10,6) (wing2,-7,4,6) (wing2,-5,2,6) (wing2,-11,-5,6) w=1
      l line (wing1,-3,4,8) (wing1,-9,2,8) (wing1,-8,-1,8) (wing1,-15,-4,8) w=1
    `,
    head: `
      a limb (chest,4,4,0,5.8) (neck,4.6) (head,-1,0,0,4) blend=2.5
      h coat (neck,-1,0,0,7) (chest,4,6,0,5) on=a len=6 w=1.8 step=2.4 lift=0.4 dir=(-0.8,-1,0)
      b coat (chest,8,2,0,5.4) (neck,3,-3,0,4) on=a len=5 w=1.8 step=2.4 lift=0.3 dir=(-0.5,-1,0)
      a ball (head,0.4,0.6,0,4.6,4,4) blend=1.5
      ${[[-2, 4, -9, 12], [-3, 3, -13, 9], [-3.4, 1.4, -14, 4]].map(([x, y, x2, y2], i) => `${i === 1 ? 'q' : 'a'} limb (head,${x},${y},${i},1.6) (head,${(x + x2) / 2},${(y + y2) / 2 + 1},${i},1.6) (head,${x2},${y2},${i},0.8) blend=0\ny limb (head,${x2 * 0.8 + x * 0.2},${y2 * 0.8 + y * 0.2 + 0.3},${i},1.4) (head,${x2},${y2},${i},0.7) blend=0`).join('\n')}
      c limb (head,1.4,-0.6,2.6,2) (head,3.4,-1.6,2,1.4) blend=0
      y limb (head,3.6,0.4,0,2.6) (head,8,0.4,0,2) (head,11,-1.8,0,1.3) (head,11,-5,0,0.5) blend=1
      n dot (head,6.6,0.8,3) size=1x1
      a limb (head,0.4,3.4,2.6,1.4) (head,5,2.2,2.4,1) blend=0
      k dot (head,2.4,1.2,4) size=3x2
      e dot (head,2.9,1.2,5) size=2x1
    `,
    jaw: 'n limb (jaw,0,-0.6,0,1.5) (jaw,5.4,-1.6,0,0.8) blend=0\nr limb (jaw,1,0.2,0,1) (jaw,4,-0.4,0,0.6) blend=0',
    brow: [4, 1], mouth: [8, -1],
  }),
  // A lappet-faced vulture's: hunched, its bare neck coming out of a ruff
  // low and forward, a skull of a head, a beak to open hides.
  bird({
    name: 'carrion_roc',
    about: 'The carrion roc: hunched and black, bald to the ruff.',
    cx: -1,
    mats: { ...FACE, a: '#443a3c', h: '#4e4346', b: '#6c5a50', c: '#c47c6c', d: '#d8ccb8', p: '#a09078', w: '#241e20', f: '#3a3236', g: 'f-1.2', q: '#5c4e50', o: '#1e1a20', y: '#d4c4a0', e: '#ffd040!', n: '#4c4046', s: '#984c48', i: '#e8dcc0' },
    hip: [-4, 22], chest: [6, 30], tailDip: 40,
    spine: { neck: [14, 33], neck2: [19, 35], head: [24, 38], jaw: [26, 36] },
    nod: 0.8,
    body: `
      b coat (hip,2,-6,0,6) on=a len=6 w=1.6 step=2.4 lift=0.4 dir=(-0.6,-1,0)
    `,
    head: `
      c limb (chest,5,2,0,5) (neck,3.4) (neck2,2.8) (head,-1,0,0,3) blend=1.5
      u line (neck,-2,2,3) (neck,0,-3,4) w=1
      u line (neck2,-2,2,3) (neck2,-1,-2,4) w=1
      s limb (neck,1,-3,1,1.3) (neck2,0,-3.6,1,1.2) (neck2,1,-6,1,0.8) blend=0.5
      d limb (chest,2,7,0,4) (chest,5.6,3,3,4.4) (chest,7,-2,2,3.8) blend=2
      d coat on=d len=6 w=1.7 step=2 lift=0.7 dir=(-0.4,0.3,0)
      c ball (head,0,0.4,0,4,3.6,3.4) blend=1.5
      s limb (head,-1,-2.4,2.4,1.3) (head,-0.4,-5,2.4,0.8) blend=0
      n limb (head,3,0.4,0,2.4) (head,5,0.2,0,2.2) blend=1
      y limb (head,5,0.4,0,2.3) (head,9,0.2,0,1.9) (head,11.6,-2,0,1.3) (head,11.4,-5.4,0,0.5) blend=1
      n dot (head,6.4,0.8,3) size=2x1
      s limb (head,0,3,2.4,1.1) (head,4,2,2.2,0.9) blend=0
      k dot (head,1.8,1,4) size=2x2
      e dot (head,2.3,1,5) size=1x1
    `,
    jaw: 'y limb (jaw,0,-0.6,0,1.5) (jaw,6,-1.8,0,0.8) blend=0\nr limb (jaw,1,0.2,0,1) (jaw,5,-0.6,0,0.6) blend=0',
    brow: [4, 1], mouth: [9, -1],
  }),
  // Of the albatross's kin: a round head on no neck, a tube along the top
  // of a hooked bill, short webbed feet, and wings all length.
  bird({
    name: 'storm_petrel',
    about: 'The storm petrel: slate and white, with the gale in its wings.',
    cx: -3,
    webbed: true,
    mats: { ...FACE, a: '#59657c', h: '#617089', b: '#dce4ee', c: '#3c465a', d: '#46526a', p: '#3a3e4c', w: '#1c1e28', f: '#46526a', g: 'f-1.2', q: '#7c8ca4', o: '#1e2430', y: '#5c5e6c', e: '#f0ffff!', n: '#2a2c38', i: '#eef4fa' },
    hip: [-3, 17], chest: [7, 22], tailLen: 14, tailDip: 14, step: 7, lift: 3,
    spine: { neck: [13, 27], head: [18, 31], jaw: [21, 29.4] },
    wing: { elbow: [-5, 9], hand: [-10, 22], len: 33, from: 124, fan: 80 },
    body: `
      i coat (hip,-6,3,0,4.6) on=a len=5 w=2 step=2.6 form=plate lift=0.2 dir=(-1,-0.3,0)
      b coat (chest,5,-3,0,8) (chest,-3,-7,0,6) on=a len=4.6 w=2 step=2.6 form=plate lift=0.15 dir=(-0.9,-0.8,0)
    `,
    head: `
      a limb (chest,4,3,0,6) (neck,5.2) (head,-1,0,0,4.6) blend=2.5
      b coat (chest,9,0,0,5.4) (neck,3,-4,0,4.6) on=a len=4.6 w=1.8 step=2.4 form=plate lift=0.15 dir=(-0.8,-1,0)
      c ball (head,-0.2,1.6,0,5,4,4.6) blend=0.6
      d coat (head,-4,1,0,4.4) (neck,-3,3,0,4) on=ca len=4.6 w=1.6 step=2.2 lift=0.3 dir=(-1,-0.6,0)
      i ball (head,1,-2,1,4,2.6,3.8) blend=0.6
      y limb (head,4,-0.4,0,2.5) (head,10,-1,0,1.7) (head,14,-1.6,0,1.5) (head,14.6,-4.4,0,0.6) blend=1
      n limb (head,5,1.8,0,1.2) (head,9.4,1,0,1) blend=0
      k dot (head,10,0.8,3) size=1x1
      n line (head,5,-2.4,4) (head,12,-3,4) w=1
      k dot (head,1.6,1.4,5) size=3x2
      e dot (head,2.2,1.4,6) size=1x1
    `,
    jaw: 'y limb (jaw,0,-1,0,1.6) (jaw,8,-2.4,0,1) blend=0\nr limb (jaw,1,-0.2,0,1) (jaw,6,-1.2,0,0.6) blend=0',
    brow: [4, 1], mouth: [11, -2],
  }),
  bird({
    name: 'flamingo_seraph',
    about: 'The flamingo seraph: rose from bill to heel, four-winged, crowned with light.',
    cx: 0,
    mats: { ...FACE, a: '#ec80a8', h: '#f088b0', b: '#f8b4c8', c: '#f090b4', p: '#cc5c80', w: '#7c3454', f: '#ec6c9c', g: 'f-1.1', q: '#f8b0c8', o: '#2e1c30', y: '#ecdcc8', e: '#ffffff!', n: '#2a1c28', l: '#fff0a0!', i: '#f8a8c4' },
    hip: [-3, 34], chest: [5, 37], talon: 0.8, legs: [4.6, 2.4, 1.4, 1.1, 1.1, 0.9], z: 3,
    back: { knee: [0.12, 0.66], hock: [-0.1, 0.44], foot: [0.06, 0] },
    step: 12, lift: 8, tailLen: 12, tailDip: 34,
    spine: { neck: [12, 41], neck2: [10, 49], head: [15, 56], jaw: [18, 54] },
    nod: 0.7,
    wing: { elbow: [-5, 8], hand: [-6, 17], len: 25, from: 104, fan: 84, n: 9 },
    head: `
      c limb (chest,3,1,0,5) (chest,8,2,0,3.6) (neck,1,1,0,2.7) (neck,1,5,0,2.4) (neck2,-1,-1,0,2.2) (neck2,1,4,0,2.2) (head,-1.4,0.4,0,2.6) blend=1.5
      i coat (chest,6,0,0,5.4) on=c len=5 w=1.7 step=2.4 lift=0.3 dir=(-0.6,-1,0)
      c ball (head,0,0.4,0,3.6,3.1,3) blend=1
      y limb (head,2.6,0,0,2.1) (head,5.4,-1,0,1.9) blend=0.8
      n limb (head,6,-1.6,0,1.9) (head,7.6,-4.6,0,1.5) (head,6.8,-7.4,0,0.6) blend=0.4
      k dot (head,1.4,0.8,4) size=2x2
      e dot (head,1.9,0.8,5) size=1x1
      l limb (head,-6,8,0,0.7) (head,-3,9.4,2,0.7) (head,1,9.4,2,0.7) (head,4,8,0,0.7) (head,1,6.8,-2,0.7) (head,-3,6.8,-2,0.7) (head,-6,8,0,0.7) blend=0
    `,
    jaw: 'y limb (jaw,-0.6,-1,0,1.3) (jaw,2,-2.6,0,1.1) blend=0\nn limb (jaw,2,-3,0,1.1) (jaw,2.4,-4.6,0,0.7) blend=0',
    over: `
      ${[[-1, 'g'], [1, 'f']].map(([s, c]) => [0, 1, 2, 3, 4, 5].map((i) => {
    const a = (176 + i * 13) * Math.PI / 180;
    const l = 21 - i * 1.6;
    const at = (k) => `${(-5 + Math.cos(a) * l * k).toFixed(1)},${(1 + Math.sin(a) * l * k).toFixed(1)},${(s * (6.4 - i * 0.3)).toFixed(1)}`;
    return `${c} limb (chest,-3,2,${s * 6},1.8) (chest,${at(0.6)},2.1) (chest,${at(1)},0.8) blend=0\no limb (chest,${at(0.8)},1.9) (chest,${at(1.02)},0.8) blend=0`;
  }).join('\n')).join('\n')}
      q limb (chest,-2,3,7,2.8) (chest,-9,1,7.4,2) blend=1
    `,
    brow: [3, 1], mouth: [6, -4],
  }),
];
