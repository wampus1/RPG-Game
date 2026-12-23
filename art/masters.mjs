// The great beasts among the masters: each one figure on a skeleton (see
// art/rig/quad.mjs), seen dead level from its left side, and drawn against
// photographs of the animal it is: how high its joints are, where its
// weight is, the one line its back makes.
import { quad } from './rig/quad.mjs';
import { beat, feathers, skins } from './rig/wings.mjs';

export const file = 'great_beasts';
export const key = 'GREAT_BEAST_ART';
export const about = 'The great beasts among the masters, every frame of what they do.';

const FACE = { k: '#181420!', r: '#a03848!', t: '#f4ead4!' };

// A stag's rack: a beam that sweeps up and back, its tines all to the front;
// the far one a tone down. (`k` its size; `leaf` what grows on it.)
const antlers = (c, far, k, leaf) => [[-1, -3, far], [1, 2.4, c]].map(([s, z, m]) => {
  const x = s > 0 ? -1 : 2.4;
  const at = (a, b, r) => `(head,${Math.round((x + a * k) * 10) / 10},${Math.round((3 + b * k) * 10) / 10},${Math.round((z + s * b * 0.08) * 10) / 10},${r})`;
  const tuft = (a, b, r) => `${leaf} ball ${at(a, b, r).replace(/\)$/, `,${r * 0.8},2)`)} blend=0`;
  return `
    ${m} limb ${at(0, 0, 1.5)} ${at(-4, 8, 1.4)} ${at(-9, 17, 1.2)} ${at(-7, 27, 0.6)} blend=0
    ${m} limb ${at(-1, 2, 1.2)} ${at(5, 6, 1)} ${at(8, 11, 0.5)} blend=0.5
    ${m} limb ${at(-5, 10, 1.2)} ${at(1, 14, 1)} ${at(3, 21, 0.5)} blend=0.5
    ${m} limb ${at(-9, 17, 1.1)} ${at(-15, 20, 0.9)} ${at(-17, 26, 0.5)} blend=0.5
    ${leaf ? `${tuft(-7, 26, 3)}\n${tuft(-15, 23, 2.8)}\n${tuft(3, 19, 2.4)}\n${leaf} limb ${at(-10, 17, 1.2)} ${at(-11, 11, 0.6)} blend=0\n${leaf} limb ${at(-15, 21, 1.1)} ${at(-16, 15, 0.5)} blend=0` : ''}`;
}).join('\n');

// A lock of hair or a hanging tuft: from (x, y) to (x2, y2), bent.
const lock = (c, j, [x, y], [x2, y2], z, r = 2) => `${c} limb (${j},${x},${y},${z},${r}) (${j},${((x + x2) / 2 - 0.8).toFixed(1)},${((y + y2) / 2).toFixed(1)},${z},${(r * 0.85).toFixed(1)}) (${j},${x2},${y2},${z},0.5) blend=0`;

// A coat over a leg: `h` on the near one, a tone down on the far one.
const legCoat = (h, far, on, o) => (s) => `${s === 'l' ? h : far} coat on=${s === 'l' ? on : 'x'} ${o}`;

export default [
  // Off photographs of brown and sloth bears: the hump over the shoulder the
  // highest of it, the back dipping and up again to a round rump, the head
  // carried low, and flat feet, the hind heel down.
  quad({
    name: 'cave_bear',
    about: 'The cave bear: a hill of brown fur, scarred, its claws like picks.',
    cx: 2,
    on: 'soles',
    mats: { ...FACE, a: '#8a5c38', h: '#8a5c38', g: 'h-1.3', m: '#54403a', c: '#c8a070', b: '#a87848', d: '#5c443e', e: '#ffb830!', n: '#1c1418!', w: '#ece4cc', s: '#dca498!' },
    hip: [-16, 26], chest: [7, 28], z: 5.6, footY: 2.8, paw: 'd', sock: 'd', claw: 'w', clawLen: 2.6, toe: 3.4, ajar: 16,
    front: { wrist: [0, 0.3] }, back: { hock: [-0.25, 0.28] },
    spine: { neck: [16, 30], head: [25, 29], jaw: [28, 26] },
    thick: { front: [6.8, 5.2, 4.8, 4.2, 3.7, 3], back: [8.8, 6, 4.8, 3.6, 3.3, 2.8] },
    tail: [[-27, 29]], tailArt: 'a ball (tail,1,0,0,2.6,2.6,2.4) blend=1.5\nh coat on=a len=4 w=1.5 step=2.6',
    step: 10, lift: 3.4,
    legArt: (s) => `${s === 'l' ? 'h' : 'g'} coat (sh_${s},0,0,0,10) (el_${s},0,1.4,0,6.4) (th_${s},0,0,0,11) (kn_${s},0,0,0,6.6) on=${s === 'l' ? 'a' : 'x'} len=4.4 w=1.6 step=3 lift=0.3 dir=(-0.6,-1,0)`,
    body: `
      a limb (hip,-4,0,0,8.4) (hip,1,2,0,10.8) (-3,27,0,11.2) (chest,-2,1,0,12) (chest,3,1.4,0,11) blend=4
      a limb (chest,-6,8.4,0,5) (chest,0,10,0,5.6) blend=4
      h coat on=a len=5 w=1.6 step=3.2 lift=0.3 dir=(-0.9,-0.6,0)
      b coat (chest,2,-13,0,9) (-5,15,0,8) on=a len=6 w=1.6 step=3 lift=0.4 dir=(-0.5,-1,0)
      m coat (chest,-1,14,0,9.4) (chest,-10,10,0,7.6) (-10,38,0,6) on=a len=7 w=1.7 step=2.8 lift=0.55 dir=(-1,0.3,0)
    `,
    over: `
      s line (chest,-3,6,14) (chest,1,-2,14) w=1
      s line (chest,0,7,14) (chest,4,-1,14) w=1
      s line (chest,3,7,14) (chest,6,1,14) w=1
    `,
    head: `
      a limb (chest,5,3,0,9.8) (neck,8.2) blend=4
      h coat on=a len=5 w=1.6 step=3 lift=0.35 dir=(-1,-0.4,0)
      m coat (neck,-4,9,0,6.6) on=a len=6 w=1.6 step=2.8 lift=0.5 dir=(-1,0.3,0)
      c ball (head,-1,0.6,0,6.8,6.4,6) blend=0
      h coat (head,-7,-2,2,6.4) (head,-5,-7,2,4.6) on=c len=4.6 w=1.5 step=2.6 lift=0.5 dir=(-1,-0.5,0)
      c limb (head,3,2.6,0,3.4) (head,8,0.4,0,2.6) blend=1.5
      c limb (head,5,-1.6,0,3.2) (head,12,-3,0,2.6) blend=1
      n ball (head,14,-1.4,0,1.8,1.6,2) blend=0
      d ball (head,1.4,7.4,-3.6,2.4,2.5,1.4) blend=0
      d ball (head,-3,6.8,3.6,2.8,2.9,1.4) blend=0
      b ball (head,-2.6,6.6,4.6,1.4,1.5,0.8) blend=0
      a limb (head,2,4.4,4,1.2) (head,6.4,3,3,1) blend=0.4
      k dot (head,4.8,1.8,6) size=3x3
      e dot (head,5.2,2,7) size=2x2
      s line (head,6.6,4.4,5) (head,9,-0.6,5) w=1
      t limb (head,12.4,-5,1.6,0.8) (head,12.2,-7.6,1.6,0.4) blend=0
      t dot (head,9.4,-5,3) (head,7.4,-4.6,3) size=1x1
    `,
    jaw: `
      r limb (jaw,0,0.6,0,2.2) (jaw,6.4,-1,0,1.4) blend=0
      c limb (jaw,-2,-0.6,0,2.8) (jaw,4,-2.4,0,2) (jaw,8,-2.4,0,1.5) blend=0
      t limb (jaw,7.4,-1.6,1.6,0.8) (jaw,7.6,1,1.6,0.4) blend=0
      t dot (jaw,4.6,-0.4,3) size=1x1
    `,
    brow: [6, 2], mouth: [9, 0],
  }),
  // Off elephants, and the woolly kind as they're reconstructed: a high
  // domed head, a hump, then a back that falls away to low hips; posts of
  // legs under a skirt of hair.
  quad({
    name: 'barrow_mammoth',
    about: 'The mammoth of the barrow: long wool, a high crown, tusks that meet.',
    cx: 4,
    on: 'posts',
    front: { wrist: [0, 0.28] }, back: { hock: [-0.04, 0.28] },
    mats: { ...FACE, a: '#6e4e3c', h: '#7c5a46', g: 'h-1.2', m: '#4c4048', b: '#a87a50', c: '#a89c9a', d: '#7e7072', e: '#90f0ff!', w: '#ece0bc', q: 'w-1', o: '#d8c8a4' },
    hip: [-17, 30], chest: [5, 34], z: 6.6, footY: 3.6, paw: 'd', sock: 'd', toe: 0.6, toes: false,
    spine: { neck: [14, 39], head: [21, 43] },
    thick: { front: [7, 5.8, 5.2, 4.8, 4.8, 4.6], back: [8.4, 5.8, 5.2, 4.6, 4.6, 4.4] },
    stance: { fl: -3, fr: 7, bl: 4, br: -4 },
    step: 8, lift: 3, crouch: 2.5, lunge: 6, lash: 1.4, bob: 0.4,
    tail: [[-28, 34], [-30, 24]],
    legArt: (s) => `
      ${s === 'l' ? 'h' : 'g'} coat on=${s === 'l' ? 'a' : 'x'} len=6.4 w=1.7 step=3.4 lift=0.2 dir=(-0.3,-1,0)
      ${s === 'l' ? `b coat (wr_l,0,3.4,0,5.4) (hk_l,0,3.4,0,5.4) on=a len=5 w=1.5 step=2.8 lift=0.3 dir=(0,-1,0)` : ''}
      o dot (pw_${s},-2,-2,5) (pw_${s},1,-2,5) (pw_${s},4,-2,4) (tt_${s},-2,-2,5) (tt_${s},1,-2,5) (tt_${s},3.6,-2,4) size=2x2`,
    body: `
      a limb (hip,-4,0,0,9) (hip,1,2,0,11) (-4,32,0,12.4) (chest,-1,0.6,0,13.4) (chest,3,2,0,12) blend=4
      a limb (chest,-7,9,0,6) (chest,-1,12.4,0,6.6) blend=4
      h coat on=a len=9 w=1.8 step=3.6 lift=0.22 dir=(-0.6,-1,0)
      b coat (chest,4,-13,0,9) (-5,18,0,8) (hip,2,-11,0,7) on=a len=11 w=1.7 step=3.2 lift=0.2 dir=(-0.2,-1,0)
      m coat (chest,-3,17,0,10) (-9,43,0,8) (hip,-2,13,0,7) on=a len=9 w=1.8 step=3 lift=0.35 dir=(-1,-0.1,0)
    `,
    tailArt: `
      a limb (tail,2) (tail1,1.2) blend=1
      m limb (tail1,1.6) (tail1,-0.6,-6,0,0.6) blend=0
    `,
    head: `
      a limb (chest,5,4,0,11) (neck,9.6) blend=4
      h coat on=a len=8 w=1.7 step=3.2 lift=0.25 dir=(-0.8,-0.8,0)
      m coat (neck,-5,10,0,8) on=a len=8 w=1.7 step=3 lift=0.4 dir=(-1,0.1,0)
      q limb (head,6,-8,-5,2.4) (head,13,-17,-6,2.3) (head,21,-17,-5,1.8) (head,26,-10,-3,0.7) blend=0
      c limb (head,-1,-3,0,8.4) (head,-0.4,4,0,7.8) (head,-0.8,9,0,6.4) blend=3
      m coat (head,-3,15,0,8.6) on=c len=8 w=1.7 step=2.6 lift=0.7 dir=(-0.9,0.5,0)
      c limb (head,5,-3,0,5.4) (head,9,-11,0,4.4) (head,10,-21,0,3.4) (head,13,-28.6,0,2.7) (head,18.4,-29,0,2.2) (head,21,-25,0,1.7) blend=2
      ${[-9, -12.4, -16, -19.4, -22.8, -26].map((y, i) => `u line (head,${8 + i * 0.6},${y},5) (head,${13.6 - (i > 3 ? 0 : 0.4)},${y + 0.6},4) w=1`).join('\n')}
      d limb (head,-6.6,2,6.4,4.6) (head,-7.2,-5,7,3.6) blend=0
      a limb (head,-6,2,8.6,2.4) (head,-6.8,-4,8.8,1.8) blend=0
      b coat (head,-6,-9,5,7) on=dc len=8 w=1.6 step=2.6 lift=0.3 dir=(-0.2,-1,0)
      d limb (head,2.4,5,6.4,1.3) (head,7.4,4,5,1.2) blend=0.4
      k dot (head,5,1.6,7) size=4x3
      e dot (head,5.4,1.6,8) size=2x2
      w limb (head,3.6,-8,6,3) (head,11,-19,8,3) (head,20,-20.4,7,2.4) (head,26,-12,4,0.9) blend=0
      o limb (head,2.6,-5,5.4,3.4) (head,4.4,-9,6.4,3.4) blend=0
    `,
    brow: [6, 2], mouth: [13, -26],
  }),
  // A wolf's frame, off a standing dog's: cast in plates, so its muscles are
  // plates' edges, and what shows between them is green.
  quad({
    name: 'bronze_wolf',
    about: 'The bronze wolf of the catacombs: cast plates over a hollow body, green in the seams.',
    cx: -1,
    mats: { ...FACE, a: '#584c54', p: '#b88a48:metal', h: '#b88a48', c: '#dcb470:metal', g: '#2c8474', m: '#2c7a70', e: '#a8ffee!', q: '#54d4bc!', n: '#1c1218!', w: '#ece4cc', d: '#7a6c6c' },
    hip: [-15, 28], chest: [7, 27], z: 4.4, paw: 'd', sock: 'a', claw: 'w', clawLen: 1.8, ajar: 12,
    spine: { neck: [14, 33], head: [22, 39], jaw: [25, 36.6] },
    tail: [[-22, 30], [-28, 32], [-33, 38]],
    thick: { front: [4.8, 3.1, 2.8, 2, 2.3, 2.1], back: [6.2, 3.9, 2.9, 2, 2.3, 2.1] },
    step: 11, lift: 5, meld: 1.5,
    body: `
      a limb (hip,-2,0,0,6) (-3,27,0,6) (chest,0,0,0,8) blend=3
      h limb (hip,-3,1.4,0,5.8) (hip,2,1.6,0,7) blend=0
      h coat on=h len=4 w=2 step=3.4 form=plate lift=0.12 dir=(-1,-0.2,0)
      ${[-9.4, -6, -2.6].map((x, i) => `p limb (${x},${33.6 - i * 0.3},0,2.4) (${x + 1},29,5,2.2) (${x + 2.2},${22.6 + i * 0.2},4,1.5) blend=0`).join('\n')}
      h limb (chest,-1,0.6,0,8.2) (chest,4,0.4,0,8.4) blend=0
      h coat on=h len=4.4 w=2.2 step=3.6 form=plate lift=0.12 dir=(-0.8,-0.7,0)
      m coat (chest,-4,9,0,5) (chest,-9,8,0,5) (-10,35,0,4.6) on=hpa len=6 w=1.6 step=2.4 lift=0.9 dir=(-0.8,1,0)
    `,
    legArt: (s) => (s === 'l' ? `
      p limb (sh_l,-3,5,1.6,3.4) (sh_l,-0.6,-0.4,2.6,4.2) blend=0
      c limb (sh_l,-5,2,4,1) (sh_l,-1,-4,5,1) (sh_l,3,-1,4.6,1) blend=0
      q ball (sh_l,-1.4,2,5.6,1.7,1.7,1.2) blend=0
      p limb (th_l,-3,3,2,4) (th_l,0.4,-3,3,4.6) blend=0
      c limb (th_l,-5,-2,5,1) (th_l,0,-7.6,5,1) (th_l,4.6,-4.6,5,1) blend=0
      q ball (th_l,-1,0.6,6.6,1.7,1.7,1.2) blend=0
      p limb (el_l,1,-3,0.6,3.2) (wr_l,0,1.6,0.6,2.5) blend=0
      c limb (wr_l,-1.6,0.6,2,1.1) (wr_l,2,0.8,2,1.1) blend=0
      p ball (kn_l,1,0,1,3.6,3.6,3.4) blend=0
      p limb (hk_l,0.4,0.6,0.6,2.6) (ft_l,0,2.6,0.6,2.3) blend=0
      q dot (el_l,0.6,-3,5) size=1x3` : `
      g limb (el_r,1,-3,0,2.9) (wr_r,0,1.6,0,2.3) blend=0
      g limb (hk_r,0.4,0.6,0,2.4) (ft_r,0,2.6,0,2.1) blend=0`),
    tailArt: `
      a limb (tail,2.2) (tail1,1.8) (tail2,1.6) blend=2
      p limb (tail,0,0.4,0,3) (tail,-3,1,0,2.8) blend=0
      p limb (tail1,1,-0.6,0,2.7) (tail1,-1.4,1.8,0,2.4) blend=0
      q limb (tail2,0,-0.4,0,2.2) (tail2,-1.6,4,0,2.7) (tail2,0.4,9,0,1.6) (tail2,-1.4,13,0,0.5) blend=0
      e limb (tail2,-0.4,1.4,1.6,1.1) (tail2,-1.2,4.6,2,1.4) (tail2,-0.4,8,1,0.5) blend=0
    `,
    head: `
      a limb (chest,4,4.4,0,6.6) (neck,5.6) (head,-2,-1,0,4.4) blend=2
      p limb (chest,5,5,0,7.4) (chest,6.4,7,0,7) blend=0
      p limb (neck,0,1,0,6.4) (neck,1.4,2.8,0,6) blend=0
      p limb (neck,4,4.4,0,5.4) (neck,5,5.6,0,5.2) blend=0
      m coat (neck,-5,6,0,6) (neck,0,9,0,5) (chest,-1,12,0,5) on=pa len=7 w=1.6 step=2.4 lift=0.8 dir=(-0.9,0.8,0)
      p ball (head,0,0.4,0,5,4.8,4.6) blend=0
      p limb (head,3,0.6,0,3) (head,8,-0.8,0,2.2) (head,13,-1.4,0,1.7) blend=1
      c limb (head,1,3.6,1.6,1.4) (head,7,1.6,1.4,1.1) (head,12.6,0,1,0.9) blend=0
      n ball (head,14.2,-0.8,0,1.2,1.2,1.3) blend=0
      g limb (head,0.8,3,-2.4,2.2) (head,-0.4,13,-3.4,0.6) blend=0
      p limb (head,-1.6,3,2.4,2.3) (head,-3.4,14,3.4,0.6) blend=0
      g limb (head,-1.6,5,4.2,1) (head,-3,11,4.4,0.5) blend=0
      k dot (head,3.2,1.4,5) size=4x3
      e dot (head,3.8,1.4,6) size=3x2
      q line (head,2,-1,5) (head,8,-2.4,4) w=1
      t limb (head,11.4,-2.8,1.4,0.8) (head,11,-5.6,1.4,0.4) blend=0
      t dot (head,8.4,-3.2,3) (head,6.4,-3,3) size=1x2
    `,
    jaw: `
      a limb (jaw,-1,0,0,2.4) (jaw,4,-1.8,0,1.8) (jaw,9,-2.4,0,1.2) blend=0
      c limb (jaw,3,-2.6,0.6,1) (jaw,9,-3,0.4,0.8) blend=0
      t dot (jaw,8,-0.6,2) size=1x2
      t dot (jaw,5.4,0,2) size=1x1
    `,
    brow: [4, 1.6], mouth: [8, 0],
  }),
  // A gazelle's build gone wrong: the forelegs a third too long, hands at
  // the ends of them, the hide hanging off the ribs, and for a head only
  // the skull (a stag's, from its own photographs: long, straight-faced).
  quad({
    name: 'skinwalker',
    about: 'The skinwalker: a deer\'s skull on something that isn\'t a deer, its hide too big for it.',
    cx: 3,
    mats: { ...FACE, a: '#8a7464', h: '#6e5444', g: 'h-1.2', m: '#40343c', c: '#5c4a44', d: '#463840', o: '#e4d8b8', q: 'o-1', p: '#321e24', e: '#ff4030!', w: '#e0d4b8', s: '#8c3a34' },
    hip: [-14, 27], chest: [6, 35], z: 4.2, paw: 'd', sock: 'd', claw: 'w', clawLen: 3.6, toe: 3.6, ajar: 8,
    spine: { neck: [14, 38], neck2: [18, 42], head: [22, 45], jaw: [23, 42.4] },
    thick: { front: [4.6, 2.8, 2.4, 1.8, 2.2, 1.9], back: [5.4, 3.2, 2.3, 1.7, 2.2, 1.9] },
    front: { elbow: [-0.14, 0.55], wrist: [0.07, 0.2] },
    stance: { fl: 0, fr: 11, bl: 5, br: -5 },
    step: 12, lift: 5, lunge: 11, crouch: 5,
    tail: [[-20, 27], [-22, 20]], tailArt: 'c limb (tail,1.5) (tail1,0.6) blend=0\nm coat on=c len=5 w=1.3 step=2.4',
    legArt: (s) => `${s === 'l' ? 'h' : 'g'} coat (th_${s},0,-1,0,8) (sh_${s},-1,0,0,8) (el_${s},-1,0,0,3.4) on=${s === 'l' ? 'a' : 'x'} len=6 w=1.5 step=2.8 lift=0.4 dir=(-0.6,-1,0)
      u line (el_${s},1,-3,3) (wr_${s},0.6,2,3) w=1`,
    body: `
      a limb (hip,-3,0,0,4.6) (hip,2,1.4,0,5.6) (-4,31.6,0,4.8) blend=3
      a limb (chest,-5,-0.4,0,7.4) (chest,1,0,0,8) (chest,5,1,0,5.6) blend=3
      p limb (chest,-7.6,-1.4,4.6,3.6) (chest,-3,-2.6,5,4.4) blend=0
      ${[-8.6, -5.6, -2.6].map((x, i) => `o limb (chest,${x + 0.6},${4.6},5.6,0.9) (chest,${x + 1.8},${-1},8.6,0.95) (chest,${x},${-6 + i * -0.4},7,0.7) blend=0`).join('\n')}
      h coat (hip,-1,2,0,8) (-6,34,0,5) on=a len=6 w=1.5 step=2.8 lift=0.4 dir=(-0.8,-0.8,0)
      m coat (chest,0,9,0,7) (chest,-7,8,0,6) (-9,37,0,5) on=a len=8 w=1.6 step=2.4 lift=0.7 dir=(-1,0.2,0)
      ${lock('h', 'chest', [-8, -5], [-12, -15], 4, 1.8)}
      ${lock('c', 'chest', [-4, -7], [-7, -18], 4, 2)}
      ${lock('h', 'chest', [0, -7], [-2, -17], 4, 1.8)}
      o limb (chest,-6,7,0,1.3) (chest,-9,12.6,0,0.5) blend=0
      o limb (chest,-1,8.4,0,1.4) (chest,-4,14.6,0,0.5) blend=0
      o limb (-8,35,0,1.2) (-11,39.6,0,0.5) blend=0
    `,
    head: `
      a limb (chest,4,3,0,6) (neck,4) (neck2,3) blend=3
      m coat (neck,-4,3,0,6) (neck2,-3,2,0,5) (chest,4,9,0,5) on=a len=8 w=1.6 step=2.4 lift=0.6 dir=(-1,-0.1,0)
      h coat (chest,10,-3,0,6) (neck,3,-4,0,4.4) on=a len=7 w=1.5 step=2.6 lift=0.3 dir=(-0.2,-1,0)
      ${antlers('o', 'q', 0.85)}
      o ball (head,-0.4,0.6,0,4.8,4.4,3.8) blend=0
      o limb (head,2.4,0.4,0,3.2) (head,9,-3.2,0,2.3) (head,14.4,-6.4,0,1.4) blend=1.5
      q limb (head,2,-2.6,2.6,1.4) (head,8,-4.6,2,1) blend=0
      p dot (head,11,-3.6,3) size=3x1
      p dot (head,2,0.4,5) size=4x4
      e dot (head,2.4,0.4,6) size=2x2
      u line (head,-2,3.4,4) (head,0.4,1.4,5) w=1
      t dot (head,8.4,-6,3) (head,10.6,-7.2,3) (head,6.4,-5,3) size=1x2
    `,
    jaw: `
      q limb (jaw,-1,0,0,1.7) (jaw,5,-4,0,1.4) (jaw,11,-7.4,0,0.8) blend=0
      t dot (jaw,8.4,-4.6,2) (jaw,6,-3.2,2) size=1x2
    `,
    brow: [3, 1], mouth: [8, -4],
  }),
  (() => {
    // Its nine tails: a fan, each its own curve, waving one after another.
    const T = Array.from({ length: 9 }, (_, i) => ({ a: 92 + i * 12.5, l: 33 - Math.abs(i - 3) * 1.6, z: [0, -3, 3, -5, 1, 5, -2, 4, 0][i] }));
    const joints = T.map((t, i) => {
      const r = (d) => (t.a + d) * Math.PI / 180;
      const p = (d, l) => `${(-19 + Math.cos(r(d)) * l).toFixed(1)},${(27 + Math.sin(r(d)) * l).toFixed(1)},${t.z}`;
      return `joint t${i} (-19,27,${t.z}) parent=hip\njoint t${i}b (${p(10, t.l * 0.55)}) parent=t${i}\njoint t${i}c (${p(-2, t.l)}) parent=t${i}b`;
    });
    const wave = (t, k = 1) => Object.fromEntries(T.flatMap((_, i) => [[`t${i}`, Math.round(Math.sin(t * 6.28 - i * 0.7) * 5 * k)], [`t${i}b`, Math.round(Math.sin(t * 6.28 - i * 0.7 - 1) * 9 * k)]]));
    const end = (i, l) => `${(Math.cos(T[i].a * Math.PI / 180) * l).toFixed(1)},${(Math.sin(T[i].a * Math.PI / 180) * l).toFixed(1)}`;
    // Off foxes: finer than a dog in the leg, the muzzle a wedge, the ears
    // big; black stockings.
    return quad({
      name: 'nine_tailed_fox',
      about: 'The nine-tailed fox: narrow and red, its tails a fan behind it.',
      cx: -5,
      mats: { ...FACE, a: '#d8682e', h: '#d8682e', c: '#f6e8d4', b: '#f6e8d4', m: '#8c3030', d: '#46242e', e: '#ffe060!', n: '#201018!', f: 'a-1', g: 'h-1' },
      hip: [-14, 26], chest: [5, 25], z: 3.4,
      spine: { neck: [11, 31], head: [17, 36], jaw: [19, 34.4] },
      thick: { front: [3.8, 2.5, 2, 1.4, 1.7, 1.5], back: [5.2, 3.2, 2.2, 1.4, 1.7, 1.5] },
      paw: 'd', sock: 'd', claw: 'c', clawLen: 1.2, step: 10, lift: 5,
      body: `
        ${joints.join('\n')}
        ${T.map((_, i) => i).sort((p, q) => T[p].z - T[q].z).map((i) => `${T[i].z < 0 ? 'f' : 'a'} limb (t${i},1.5) (t${i}b,3.6) (t${i}c,2.8) blend=0\nc limb (t${i}c,2.8) (t${i}c,${end(i, 3.4)},0,1.4) blend=0`).join('\n')}
        ${T.map((t, i) => `${t.z < 0 ? 'g' : 'h'} coat (t${i}b,0,0,0,9) (t${i},${end(i, 8)},0,6) (t${i}c,${end(i, -5)},0,5) on=${t.z < 0 ? 'f' : 'a'} len=6 w=1.6 step=3 lift=0.35 dir=(${end(i, 1)},0)\nb coat (t${i}c,${end(i, 1)},0,4.4) on=c len=6 w=1.6 step=2.4 lift=0.4 dir=(${end(i, 1)},0)`).join('\n')}
        a limb (hip,-3,0.4,0,4.8) (hip,2,1.2,0,5.8) (-4,26,0,5.6) (chest,-3,0.6,0,6.8) (chest,2,0.6,0,7) (chest,5,1.4,0,5.2) blend=3
        c limb (chest,-1,-5,0,2.4) (chest,6,-2,0,3.4) blend=2
        m coat (-6,32,0,4.6) (chest,-3,8,0,5) (hip,1,7,0,4.6) on=a len=4.6 w=1.4 step=2.6 lift=0.25 dir=(-1,0,0)
        b coat (chest,-2,-8,0,5) (-7,20,0,4) on=ac len=4.6 w=1.4 step=2.4 lift=0.35 dir=(-0.7,-1,0)
      `,
      head: `
        a limb (chest,3,4,0,6) (neck,-0.6,-0.4,0,4.8) (head,-2,-0.6,0,3.8) blend=3
        c limb (chest,8,0,0,3.4) (neck,2.6,-2.4,0,2.8) (head,0,-2.8,0,2) blend=2
        b coat (chest,9,-1,0,6) (neck,4,-3,0,4) on=c len=6 w=1.6 step=2.3 lift=0.4 dir=(-0.4,-1,0)
        h coat (neck,-4,3,0,5) (chest,1,10,0,4) on=a len=5 w=1.5 step=2.4 lift=0.4 dir=(-1,-0.2,0)
        a ball (head,0,0.4,0,4.6,4,4) blend=1.5
        a limb (head,2.6,0,0,2.5) (head,7,-1.2,0,1.6) (head,11.4,-2.2,0,0.9) blend=1.5
        c limb (head,0,-2.2,2.4,2) (head,8,-2.6,1,0.9) blend=0.5
        n ball (head,12,-1.8,0,1,0.9,1) blend=0
        f limb (head,1,2.6,-2.4,2.1) (head,0.6,10.6,-3.2,0.5) blend=0
        a limb (head,-1.4,2.6,2.4,2.3) (head,-3,11.4,3.2,0.5) blend=0.5
        d line (head,-2.4,7,5) (head,-3,10,5) w=1
        k line (head,2.4,1.6,5) (head,5.4,0.4,5) w=1
        k dot (head,3.4,0.8,5) size=3x2
        e dot (head,3.6,0.8,6) size=2x1
        b coat (head,-3,-2.6,2,3.4) on=c len=4 w=1.4 step=2 lift=0.5 dir=(-1,-0.5,0)
        t dot (head,9,-3.4,2) size=1x2
      `,
      jaw: `
        c limb (jaw,-1,0,0,1.6) (jaw,4,-1.6,0,1.1) (jaw,7.2,-2.2,0,0.7) blend=0
        r line (jaw,3,0,2) (jaw,6.4,-1,2) w=1
      `,
      walk: (t) => wave(t),
      idle: (t) => wave(t),
      wind: (k) => wave(0.2, 1 + k),
      strike: (i) => wave(0.3 + i * 0.2, 2),
      roar: (i) => wave(i * 0.25, 2.4),
      hurt: () => wave(0.6, 2.4),
      brow: [4, 1], mouth: [7, 0],
      marks: { tail: ['t3c'] },
    });
  })(),
  // Off lions, a cougar and a tiger: long in the back and low to the ground,
  // heavy forelegs, broad soft paws, a square muzzle; the mane in locks.
  quad({
    name: 'mirage_lion',
    about: 'The mirage lion: gold, winged, a mane like the sun coming up.',
    cx: -2,
    mats: { ...FACE, a: '#cc9650', h: '#cc9650', c: '#f0d8a8', m: '#a84c30', d: '#6a2c30', f: '#e08c3c', b: '#8a4030', e: '#a0f0ff!', w: '#f4ecd8', q: '#a88c80', o: '#d8a050', j: '#5a7ab0', n: '#4a2018!', i: '#ece4cc' },
    hip: [-16, 26], chest: [6, 26], z: 5, footY: 2.4, paw: 'c', sock: 'a', claw: 'i', clawLen: 1.4, toe: 2.8,
    spine: { neck: [13, 31], head: [21, 34], jaw: [24, 31.2] },
    thick: { front: [5.6, 4.2, 3.6, 2.8, 3, 2.6], back: [7, 4.6, 3.4, 2.4, 2.9, 2.5] },
    step: 11, lift: 4,
    tail: [[-23, 27], [-30, 21], [-38, 21], [-43, 28]],
    legArt: (s) => `${s === 'l' ? 'b' : 'x'} limb (el_${s},-1.6,-1,${s === 'l' ? 1 : -1},2) (el_${s},-5,-4,${s === 'l' ? 1 : -1},0.6) blend=0
      ${s === 'l' ? 'u line (th_l,3,4,8) (th_l,5,-3,8) (th_l,2,-8,7) w=1' : ''}`,
    body: `
      a limb (hip,-3,0,0,6.4) (hip,2,1,0,7.6) (-4,25.6,0,7.6) (chest,-3,0.4,0,8.8) (chest,2,0.6,0,9) blend=4
      c limb (-10,20.4,0,2.6) (chest,-4,-6.6,0,3.2) blend=2
      m coat (-4,17,0,7) (chest,-1,-10,0,6) on=ca len=6 w=1.5 step=2.6 lift=0.4 dir=(-0.5,-1,0)
    `,
    tailArt: `
      a limb (tail,2.2) (tail1,1.8) (tail2,1.6) (tail3,1.4) blend=1
      b limb (tail3,0,-1,0,1.6) (tail3,0,2,0,2.2) blend=0
      m coat on=b len=7 w=1.6 step=2 lift=0.5 dir=(0.3,1,0)
    `,
    head: `
      b limb (chest,4,2,0,9.4) (neck,0,0,0,9.8) (neck,4,1,0,8.6) blend=3
      d coat (chest,1,1,0,13) (neck,-6,9,0,9) (chest,6,-8,0,8) on=b len=9 w=1.9 step=3 lift=0.5 dir=(-1,-0.35,0)
      m coat (neck,3,1,2,11) on=b len=8 w=1.8 step=2.8 lift=0.45 dir=(-1,-0.3,0)
      f coat (neck,8,3,2,7) (neck,7,9,0,5) (neck,7,-6,2,6) on=b len=7 w=1.7 step=2.4 lift=0.6 dir=(-1,-0.2,0)
      a ball (head,0.6,0.6,0,5.2,5.2,5) blend=0
      a limb (head,3.4,1.8,0,3.4) (head,9.6,0.4,0,2.6) blend=1.5
      c limb (head,6,-2.2,0,3) (head,10.4,-2.4,0,2.5) blend=0.8
      n ball (head,12.4,0,0,1.4,1.3,1.8) blend=0
      a ball (head,-2.4,5.8,3.6,2.4,2.6,1.4) blend=0
      b ball (head,-2.2,5.6,4.6,1.2,1.4,0.8) blend=0
      a limb (head,2.4,4.2,4,1.2) (head,6.4,3,3,1) blend=0.4
      k dot (head,4.2,1.6,6) size=4x3
      e dot (head,4.8,1.6,7) size=2x2
      k dot (head,8,-2,5) (head,9.6,-3,5) size=1x1
      t limb (head,10.8,-4.4,1.4,0.8) (head,10.6,-7,1.4,0.4) blend=0
    `,
    jaw: `
      r limb (jaw,0,0.6,0,2) (jaw,5,-0.4,0,1.3) blend=0
      c limb (jaw,-1,-0.6,0,2.6) (jaw,5.4,-1.8,0,2) blend=0
      m coat (jaw,3,-5,0,5) on=c len=6 w=1.5 step=2 lift=0.4 dir=(-0.4,-1,0)
      t dot (jaw,5.6,0,3) size=1x2
    `,
    over: feathers({ on: 'chest', x: -2, y: 32, near: 'w', far: 'q', tip: 'o', arm: 'c', armFar: 'q', elbow: [-7, 9], hand: [-13, 21], len: 31, n: 10, w: 2.8, dir: [-1, 0.1, 0] }),
    ...beat,
    brow: [5, 1], mouth: [6, 0],
    marks: { wing: ['wing2'] },
  }),
  // Off moles: no neck, a loaf of velvet on hands; the hand is a spade set
  // sideways, nearly as wide as the head; the hind feet are nothing much.
  quad({
    name: 'mole_king',
    about: 'The mole king: velvet black, hands like shovels, a crown he found.',
    cx: 4,
    on: 'soles',
    mats: { ...FACE, a: '#5c5470', h: '#5c5470', p: '#e4a49c', w: '#f0e8d0', y: '#e0ae3c', n: '#f08890', q: '#40c8e0!', e: '#ffffff!', m: '#9c2c3c', b: '#e4dccc', c: '#8c7c94' },
    hip: [-15, 17], chest: [7, 18], z: 6.6, footY: 3, paw: 'p', sock: 'a', claw: 'w', clawLen: 4.4, toe: 3.2, toeBack: 2.4,
    spine: { neck: [14, 19], head: [21, 18.4], jaw: [23, 16] },
    thick: { front: [6.4, 5, 4.4, 3.8, 4.8, 4.2], back: [6.6, 4, 3, 2.4, 2.4, 2.1] },
    stance: { fl: 0, fr: 11, bl: 3, br: -5 },
    step: 8, lift: 3, crouch: 2, lunge: 7,
    tail: [[-25, 15], [-32, 14], [-37, 17]], tailArt: 'p limb (tail,1.7) (tail1,1.2) (tail2,0.6) blend=1',
    legArt: (s) => (s === 'l' ? 'h coat on=a len=3.4 w=1.4 step=2.8 lift=0.25 dir=(-0.6,-1,0)' : ''),
    body: `
      a limb (hip,-3,0.6,0,9) (hip,2,2.4,0,11.4) (-4,20.4,0,12.4) (chest,-2,2,0,12) (chest,3,1.4,0,10.6) blend=4
      h coat on=a len=3.6 w=1.5 step=3 lift=0.2 dir=(-1,-0.4,0)
      c coat (-4,8,0,9) (chest,2,-10,0,8) on=a len=4.6 w=1.5 step=2.6 lift=0.3 dir=(-0.7,-1,0)
    `,
    head: `
      a limb (chest,4,1.4,0,10) (neck,-1,0,0,8) blend=3
      h coat on=a len=3.4 w=1.4 step=2.8 lift=0.25 dir=(-1,-0.3,0)
      a limb (neck,2,0,0,7.4) (head,-1,0,0,6.4) (head,3,-0.2,0,4.4) (head,9,-1,0,2.6) blend=2
      p limb (head,3.6,-2.4,2,2) (head,9.6,-2,1,1.5) blend=0.8
      n ball (head,12.4,-0.6,0,2.4,2.1,2.2) blend=0
      k dot (head,13.4,-0.4,3) size=1x1
      k dot (head,2.4,2.4,5) size=3x3
      e dot (head,2.4,3,6) size=1x1
      p line (head,6,-1,4) (head,4,-0.4,5) w=1
      y limb (head,-7,6.8,0,2.2) (head,-1.4,7,3.2,1.8) (head,3,5.4,1.6,1.8) blend=0
      y limb (head,-7.4,7,1,1.6) (head,-9.6,14,1,0.6) blend=0
      y limb (head,-3.4,7.6,2.6,1.6) (head,-4.2,15.6,2.6,0.6) blend=0
      y limb (head,0.4,7,2.6,1.6) (head,1,14,2.6,0.6) blend=0
      y limb (head,3.4,6,1.4,1.4) (head,5.6,12,1.4,0.6) blend=0
      q dot (head,-1.6,7,7) size=2x2
      r dot (head,-5.6,7.4,7) (head,2,6.4,7) size=1x2
      t limb (head,8.4,-3.4,1.6,0.8) (head,8.2,-5.8,1.6,0.4) blend=0
    `,
    jaw: `
      r limb (jaw,0,0.4,0,1.5) (jaw,5,-0.4,0,1) blend=0
      p limb (jaw,-1,-0.6,0,2) (jaw,5.4,-1.4,0,1.2) blend=0
    `,
    over: `
      m limb (chest,-1,12.4,0,4) (chest,-1.6,8,8,4) (chest,-2,2,10.6,3.2) blend=2
      m limb (chest,-6,12.6,0,4) (chest,-7,7,8.6,4) (chest,-8,0,11,3.2) blend=2
      m limb (-6,33,0,3.4) (-7,28,8,3.8) (-9,19,11.4,2.8) blend=2
      m limb (-11,31.4,0,3.4) (-13,26,8,3.8) (-16,17.4,10.6,2.4) blend=2
      m limb (chest,-5,12.6,0,4.2) (hip,5,14.6,0,4.2) blend=2
      m limb (chest,-7,7,9.2,5.6) (hip,3,9,9.4,5.6) blend=2
      m limb (chest,-8,1,10.6,3) (hip,1,3,10.6,2.8) blend=2
      u line (-3,30,12) (-5,19,14) w=1
      u line (-9,29,12) (-12,19,14) w=1
      y dot (-7,18,15) (-1,19,15) (-12,17,15) size=2x1
      b limb (chest,3,11.6,0,3) (chest,3.4,7,7.6,3) (chest,2,1,10.6,2.4) blend=1
      b coat on=b len=3.6 w=1.6 step=2.4 lift=0.4
      k dot (chest,3,8,12) (chest,2.6,3,13) size=1x2
      y ball (chest,3,-1.6,11.6,1.7,1.7,1) blend=0
    `,
    brow: [4, 2], mouth: [7, 0],
  }),
  // The same beast an age older, off naked mole rats and the star-nosed
  // kind: its skin in rolls at the neck and flank, loose at the belly.
  quad({
    name: 'first_digger',
    about: 'The first digger: older than any warren, blind, bald and wrinkled, a star of flesh for a nose.',
    cx: 4,
    on: 'soles',
    mats: { ...FACE, a: '#c08a84', c: '#e4bca8', p: '#dc9c90', w: '#ecdcb8', n: '#e0606e', q: '#ff98a0!', g: '#5e7440', d: '#5c4438', h: '#5c4438', i: '#8a5c60', o: '#c8b48c' },
    hip: [-16, 22], chest: [7, 25], z: 6.8, footY: 3.2, paw: 'p', sock: 'a', claw: 'w', clawLen: 5.6, ajar: 6, toe: 3.6, toeBack: 3,
    spine: { neck: [15, 26], head: [22, 25], jaw: [23.6, 21.6] },
    thick: { front: [7, 5.4, 4.8, 4, 5, 4.4], back: [7.6, 4.8, 3.4, 2.6, 2.6, 2.3] },
    stance: { fl: -1, fr: 11, bl: 4, br: -5 },
    step: 9, lift: 3.4, crouch: 3, lunge: 8,
    tail: [[-27, 21], [-34, 16], [-41, 15]], tailArt: 'p limb (tail,2.4) (tail1,1.6) (tail2,0.7) blend=1\nu line (tail,-2,2,3) (tail,-3,-2,3) w=1\nu line (tail1,1,2,3) (tail1,0,-2,3) w=1',
    legArt: (s) => (s === 'l' ? `
      u line (sh_l,-5,-1,8) (sh_l,0,-4,8) (sh_l,5,-2,8) w=1
      u line (el_l,-4,0,6) (el_l,4,0.6,6) w=1
      u line (el_l,-3,-3,6) (el_l,4,-2.4,6) w=1
      u line (th_l,-6,-3,8) (th_l,0,-7,9) (th_l,6,-5,8) w=1` : ''),
    body: `
      a limb (hip,-3,0,0,9) (hip,2,2.4,0,11.4) (-4,25.4,0,12.4) (chest,-1,1,0,12.6) (chest,3,1.4,0,11.6) blend=4
      c limb (-12,15,0,7) (-3,16,0,9) (chest,4,-6,0,8) blend=1
      u line (-12,33,8) (-10,25,11) (-12,16,9) w=1
      u line (-7,36,7) (-5,27,12) (-7,16,10) w=1
      u line (-2.6,37,7) (-0.6,28,12) (-2,17,10) w=1
      d limb (hip,-1,8.6,0,5) (-5,34,0,6.4) (chest,-3,10.4,0,7) (chest,4,9,0,5.4) blend=0
      h coat on=d len=6 w=1.8 step=2.6 lift=0.5 dir=(-1,-0.5,0)
      g coat (hip,2,14,0,5.4) (-4,39,0,5) (chest,-3,16,0,6) on=d len=6 w=1.7 step=2.4 lift=0.8 dir=(-0.7,0.6,0)
      o limb (chest,-6,13,3,1.2) (chest,-8,19,4,0.5) blend=0
      o limb (-9,36,3,1) (-12,41,3,0.5) blend=0
    `,
    head: `
      a limb (chest,5,1.4,0,10.4) (neck,8.6) blend=4
      a limb (neck,-1,0,0,9) (neck,1,0,0,8.4) blend=0
      a limb (neck,3,0,0,8) (neck,4.6,0,0,7.6) blend=0
      a limb (head,-1,0,0,7) (head,4,-0.4,0,5) (head,9,-1,0,3.6) blend=2
      c limb (head,1,-4,2,2.6) (head,8,-3,1,2) blend=1
      u line (head,0.6,3.4,7) (head,3,2.6,7) (head,5.4,2.8,7) w=1
      u line (head,-3,-2,8) (head,2,-3.4,8) w=1
      i line (head,1,1.4,8) (head,4.6,1,7) w=1
      n ball (head,12,-0.8,0,2.8,2.8,2.8) blend=0
      ${[[80, 9, 1], [50, 10, 2], [22, 9.6, 3], [-6, 9.8, 3], [-34, 9.6, 2], [-64, 8.4, 1]].map(([a, l, z]) => {
    const r = a * Math.PI / 180;
    const p = (k, d = 0) => `${(12.4 + Math.cos(r + d) * l * k).toFixed(1)},${(-0.8 + Math.sin(r + d) * l * k).toFixed(1)}`;
    return `n limb (head,${p(0.2)},${z},1.5) (head,${p(0.65, 0.12)},${z},1.2) (head,${p(1)},${z},0.6) blend=0`;
  }).join('\n')}
      q dot (head,12.8,-0.4,5) size=2x2
      i dot (head,11.4,-2.4,5) size=1x1
    `,
    jaw: `
      r limb (jaw,0,0.6,0,2.2) (jaw,5.6,-0.6,0,1.5) blend=0
      c limb (jaw,-2,-0.8,0,2.8) (jaw,6,-2.4,0,1.8) blend=0
      t limb (jaw,6,-1,1.4,0.9) (jaw,6.6,2.4,1.4,0.5) blend=0
      t limb (jaw,3.4,-0.4,1.6,0.8) (jaw,3.6,2,1.6,0.5) blend=0
    `,
    brow: [3, 3], mouth: [7, 0],
  }),
  // Off gazelles and impala: the barrel small and high, tucked up behind;
  // the neck set on steep; the legs two fifths of it, all bone below.
  quad({
    name: 'white_hart',
    about: 'The white hart: slender, snow white, its antlers gold.',
    cx: 1,
    on: 'hooves',
    hoof: 'o',
    mats: { ...FACE, a: '#d4dcf0', h: '#d4dcf0', c: '#f6f6fc', d: '#8c98c0', e: '#4ac0ff!', o: '#4c5478', n: '#3c4260!', b: '#e0ac3c', q: 'b-1', i: '#b8c4e4', g: '#f0c860!' },
    hip: [-13, 35], chest: [6, 34], z: 3.4, footY: 1.8, paw: 'o', sock: 'd', toe: 1.2, step: 11, lift: 6,
    spine: { neck: [13, 42], head: [18, 50], jaw: [20, 48] },
    thick: { front: [4.4, 2.6, 2.1, 1.4, 1.6, 1.3], back: [6, 3.4, 2.2, 1.5, 1.7, 1.3] },
    tail: [[-20, 37], [-23, 32]], tailArt: 'a limb (tail,1.6) (tail1,1.4) blend=1\nc coat on=a len=5 w=1.5 step=2 lift=0.3 dir=(-0.3,-1,0)',
    legArt: (s) => (s === 'l' ? 'g dot (wr_l,-1,1,3) (wr_l,1,1,3) (hk_l,-1,1,3) (hk_l,1,1,3) size=2x1\nu line (th_l,4,2,7) (th_l,5,-4,7) w=1' : ''),
    body: `
      a limb (hip,-3,0,0,5.6) (hip,2,1,0,6.6) (-3,34.6,0,6.2) (chest,-4,0.4,0,7.4) (chest,2,0.6,0,7.8) (chest,5.4,1.6,0,5.6) blend=3
      i limb (-9,29.6,0,2.6) (chest,-3,-5.6,0,3) blend=2
      c coat (chest,0,-9,0,6) (-5,27,0,5) on=ai len=4 w=1.4 step=2.6 lift=0.3 dir=(-0.8,-1,0)
      g dot (hip,3,4,7) (hip,-1,5.4,7) (-5,38,7) (-8,36.6,7) (hip,1,1,8) size=1x1
    `,
    head: `
      a limb (chest,3,4,0,6.4) (neck,-0.6,-1,0,4.2) (head,-2,-1,0,3) blend=3
      c coat (chest,8,-2,0,7) (chest,7,5,0,5) (neck,2,-3,0,5) on=a len=6.4 w=1.6 step=2.3 lift=0.4 dir=(-0.35,-1,0)
      c coat (neck,-5,3,0,4.6) (chest,-1,11,0,4.6) on=a len=5 w=1.5 step=2.2 lift=0.5 dir=(-1,-0.2,0)
      ${antlers('b', 'q', 1)}
      a ball (head,-0.4,0.4,0,3.9,3.6,3.4) blend=1.5
      a limb (head,2,0,0,2.6) (head,7,-2,0,1.9) (head,10.8,-3.4,0,1.6) blend=1.5
      i limb (head,3,-2,1.6,1.4) (head,10,-4.6,0.6,1) blend=0.6
      n ball (head,12,-3.2,0,1.1,1.1,1.2) blend=0
      a limb (head,-2,2,2.6,1.6) (head,-8.4,3.6,5,0.5) blend=0.5
      d limb (head,-3.4,2,4,0.8) (head,-6.8,3,5,0.5) blend=0
      k dot (head,2,0.8,4) size=3x3
      e dot (head,2.4,1,5) size=2x2
      g dot (head,2,4,4) size=2x1
    `,
    jaw: 'a limb (jaw,-1,0,0,1.6) (jaw,6,-3.4,0,1.1) blend=0\nc coat on=a len=3 w=1.2 step=2 dir=(-0.6,-1,0)',
    brow: [3, 1], mouth: [8, -2],
  }),
  // The same bones on a beast three times the weight, off red deer in rut
  // and moose: a hump, a shag at the throat, thick below the knee.
  quad({
    name: 'elder_stag',
    about: 'The elder stag: grey as bark, moss on its back, its antlers in leaf.',
    cx: 1,
    on: 'hooves',
    hoof: 'o',
    drop: ['front'],
    mats: { ...FACE, a: '#80705e', h: '#80705e', c: '#bca884', m: '#5a4a44', d: '#54443e', e: '#b0ff70!', b: '#98744c', q: 'b-1', g: '#5c9038', i: '#568834', o: '#2e262c', n: '#241c1e!', f: '#f0b0c0!', w: '#b0a08a' },
    hip: [-16, 35], chest: [6, 35], z: 4.6, footY: 2.2, paw: 'o', sock: 'd', toe: 1.6, step: 10, lift: 5,
    spine: { neck: [14, 41], head: [21, 46], jaw: [23, 43.6] },
    thick: { front: [5.6, 3.4, 2.8, 2.1, 2.4, 2], back: [7.4, 4.4, 3, 2.2, 2.4, 2] },
    tail: [[-25, 37], [-26, 31]], tailArt: 'a limb (tail,1.8) (tail1,1.2) blend=1\nc coat on=a len=5 w=1.5 step=2 dir=(-0.2,-1,0)',
    legArt: (s) => (s === 'l' ? `
      m coat (wr_l,-1,1,0,4.4) (hk_l,-1,1,0,4.4) (ft_l,-1,4,0,2.4) (pw_l,-1,4,0,2.4) on=ad len=3.4 w=1.4 step=2.2 lift=0.4 dir=(-0.4,-1,0)
      h coat (th_l,-2,-2,0,8) on=a len=4.6 w=1.5 step=3 lift=0.25 dir=(-0.7,-1,0)` : ''),
    body: `
      a limb (hip,-4,0,0,7) (hip,2,1,0,8.2) (-4,34.6,0,8.4) (chest,-3,0.4,0,10) (chest,2,1,0,10) (chest,5,2,0,7.4) blend=4
      a limb (chest,-5,7,0,4.6) (chest,0,8.4,0,4.8) blend=4
      h coat on=a len=4.6 w=1.5 step=3.2 lift=0.22 dir=(-1,-0.6,0)
      m coat (-6,24,0,8) (chest,0,-11,0,7) on=a len=5.4 w=1.5 step=2.6 lift=0.3 dir=(-0.5,-1,0)
      i coat (chest,-2,14,0,8.6) (-9,43,0,7.6) (hip,-2,9.6,0,5.4) on=a len=6 w=1.9 step=2.4 lift=0.45 dir=(-0.6,-0.8,0)
      f dot (chest,-3,11,12) (chest,1,9.4,12) (-9,42,12) (-5,40,12) size=1x1
    `,
    head: `
      a limb (chest,4,4.4,0,8) (neck,-0.6,-0.4,0,5.8) (head,-2,-0.6,0,4.2) blend=3
      m coat (neck,-5,4,0,6.6) (chest,1,12,0,5) on=a len=6 w=1.6 step=2.4 lift=0.45 dir=(-1,-0.3,0)
      c coat (chest,10,0,0,8.6) (neck,3,-4,0,6.6) on=a len=8.6 w=1.8 step=2.4 lift=0.35 dir=(-0.2,-1,0)
      ${antlers('b', 'q', 1.08, 'g')}
      a ball (head,-0.4,0.4,0,4.8,4.4,4.2) blend=1.5
      a limb (head,2.4,0,0,3.4) (head,8,-2.4,0,2.6) (head,12.4,-4,0,2.3) blend=1.5
      w limb (head,8,-3.6,1.4,1.8) (head,12.6,-5,0.6,1.5) blend=0.6
      n ball (head,14,-3.6,0,1.3,1.4,1.6) blend=0
      a limb (head,-2,2,3.4,2) (head,-9.4,2.6,6,0.6) blend=0.5
      d limb (head,-3.6,2,5,1) (head,-7.6,2.4,6,0.5) blend=0
      m limb (head,1,3.6,3.6,1.1) (head,5,2.4,3,0.9) blend=0
      k dot (head,2.6,0.8,5) size=3x3
      e dot (head,3,1,6) size=2x2
      i coat (head,-4,3.6,0,3.4) on=a len=4.6 w=1.5 step=2 lift=0.5
    `,
    jaw: `a limb (jaw,-1,0,0,2.2) (jaw,7.4,-4,0,1.6) blend=0
      c coat (jaw,1.4,-3.6,0,3) on=a len=8 w=1.6 step=1.8 lift=0.1 dir=(-0.3,-1,0)`,
    brow: [3, 1], mouth: [8, -2],
  }),
  // Off sea lions and walrus: all its weight in the chest, propped on the
  // fore flippers, falling straight away to nothing at the hind ones.
  quad({
    name: 'bull_walrus',
    about: 'The bull walrus: a wall of wrinkled hide on flippers, tusks as long as your arm.',
    cx: -2,
    toes: false,
    mats: { ...FACE, a: '#96644e', c: '#c89c7c', f: '#5c3c38', o: '#f0e4c4', q: '#f0dcc0', e: '#ffd880!', n: '#2c1816!', s: '#d8a898!', b: '#7c4c40', i: '#8c98a0', w: '#d8d0c0' },
    hip: [-21, 9], chest: [3, 23], z: 7, footY: 1.8, paw: 'f', sock: 'f', toe: 5.4, toeBack: -6.4,
    front: { elbow: [-0.1, 0.5], wrist: [-0.1, 0.18], foot: [0.02, 0] },
    back: { knee: [0.1, 0.7], hock: [-0.5, 0.3], foot: [-1.1, 0] },
    spine: { neck: [10, 33], head: [17, 39] },
    thick: { front: [6.4, 4.6, 3.8, 2.8, 2.4, 1.4], back: [5, 3.6, 2.8, 2.2, 2.2, 1.1] },
    stance: { fl: 0, fr: 9, bl: 0, br: -4 },
    step: 7, lift: 2.4, crouch: 3, lunge: 7,
    legArt: (s) => (s === 'l' ? 'v line (pw_l,0,1.6,3) (pt_l,0,0.6,3) w=1\nu line (pw_l,2,0,3) (pt_l,1,-0.6,3) w=1\nu line (ft_l,-2,0.4,3) (tt_l,1,0,3) w=1' : ''),
    body: `
      a limb (hip,-5,-1,0,6.4) (hip,2,1.6,0,9) (-8,17,0,12.4) (chest,-2,-1,0,15) blend=4
      a limb (chest,-3,1,0,15) (chest,1,3,0,14.4) blend=0.6
      c limb (chest,9,-10,0,6.4) (chest,9,2,0,7) blend=1.5
      b limb (hip,-6,5,0,4) (-13,27,0,5) (chest,-9,12,0,5) blend=2
      ${[[-22, 15, -20, 4], [-17, 21, -14, 3], [-11.6, 27, -8, 4]].map(([x, y, x2, y2]) => `u line (${x},${y},7) (${(x + x2) / 2 + 2.4},${(y + y2) / 2 + 1},12) (${x2},${y2},9) w=1`).join('\n')}
      u line (chest,2,-6,14) (chest,6,-9,12) (chest,12,-8,8) w=1
      u line (chest,5,-1,13) (chest,9,-3,11) (chest,14,-2,7) w=1
      s line (chest,-4,9,14) (chest,1,0,16) w=1
      s line (chest,-1,10,14) (chest,4,2,16) w=1
      s line (chest,2,10,14) (chest,6,4,16) w=1
      w ball (chest,-9,-4,11,1.6,1.6,1) blend=0
      w ball (chest,-6,-7,12,1.3,1.3,1) blend=0
      w ball (chest,-11.4,-8,10,1.2,1.2,1) blend=0
      k dot (chest,-9,-4,14) (chest,-6,-7,14) size=1x1
    `,
    head: `
      a limb (chest,2,8,0,13) (neck,-1,-1,0,10.4) blend=1
      a limb (neck,0,0,0,10) (neck,2,2,0,9) blend=0.4
      a limb (neck,4,3.6,0,8.4) (head,-1,0,0,7.6) blend=0.6
      c limb (chest,10,5,0,6) (neck,5,-5,0,5.6) blend=1.4
      a ball (head,1,1,0,7,6.6,6.2) blend=2
      b limb (head,-4,6,0,3) (head,2,6.6,0,2.6) blend=2
      o limb (head,8.4,-4,-2.6,2.1) (head,11,-15,-3,1.8) (head,10,-25,-3,0.6) blend=0
      c ball (head,8,-1.8,1.6,5.2,4.4,4.2) blend=0.6
      q coat (head,10,-5,3,5) on=c len=6 w=1 step=1.8 lift=0.7 dir=(0.3,-1,0)
      n ball (head,11,1.8,0,1.7,1.4,2) blend=0
      o limb (head,6,-4,4,2.6) (head,8.4,-16,5,2.3) (head,6.4,-30,5,0.7) blend=0
      i limb (head,5.6,-8.6,4.4,2.6) (head,6.2,-10.4,4.6,2.6) blend=0
      b limb (head,1.6,5.4,4.6,1.3) (head,6,4.2,4,1.1) blend=0.4
      k dot (head,3.8,3,6) size=3x3
      e dot (head,4,3.4,7) size=2x2
      k dot (head,7,-0.6,7) (head,9,-1.6,7) (head,6,-2.6,7) (head,8,-3.4,7) size=1x1
      u line (head,-2.6,2,7) (head,-1,-4,7) w=1
    `,
    brow: [5, 3], mouth: [9, -5],
  }),
  // A monitor lizard's trunk on a cat's legs, a neck like a heron's: the
  // body one long run from the jaw to the end of the tail.
  quad({
    name: 'chained_drake',
    about: 'The chained drake: red, plated, in the raiders\' iron, a broken chain hung from its collar.',
    cx: -4,
    breathes: true,
    mats: { ...FACE, a: '#9c2c24', h: '#b43a2c:shine2', c: '#d8a868:shine1', d: '#64284a:shine1', m: '#7c2c40:shine1', w: '#d06c34:shine1', q: '#84281c:shine0', b: '#6c2c48', i: '#66789c:metal', j: '#e0b048:metal', l: '#a8b0c0:metal', e: '#ffe040!', o: '#e8dcbc', n: '#3c1018!', p: '#5c2440:shine0', f: 'i-1.2', g: 'h-1.6', s: 'd-1' },
    hip: [-15, 25], chest: [6, 27], z: 5, paw: 'a', claw: 'o', toe: 3, footY: 2.8, ajar: 22, toeLen: 2.8,
    spine: { neck: [13, 35], neck2: [15, 43], head: [20, 49], jaw: [21, 46.4] },
    tail: [[-23, 24], [-31, 18], [-40, 14], [-49, 16], [-56, 21]],
    thick: { front: [5.4, 3.8, 3.3, 2.7, 2.6, 2.6], back: [8, 5.2, 3.5, 2.5, 2.6, 2.6] },
    stance: { fl: -2, fr: 9, bl: 5, br: -8 }, gape: 1.15,
    step: 10, lift: 4.4, lash: 0.7, nod: 0.7, crouch: 3,
    legArt: (s) => `
      ${s === 'l' ? 'h' : 'g'} coat on=${s === 'l' ? 'a' : 'x'} len=4 w=2.8 step=3.8 form=plate lift=0.14 dir=(-0.6,-1,0)
      ${s === 'l' ? 'i' : 'f'} limb (wr_${s},0.2,-0.6,0,3.7) (wr_${s},-0.2,1.6,0,3.8) blend=0
      j limb (wr_${s},0.3,-3.8,0,3.4) (wr_${s},0.3,-3.6,0,3.4) blend=0
      j limb (wr_${s},-0.3,4.8,0,3.7) (wr_${s},-0.3,5,0,3.7) blend=0
      ${s === 'l' ? 'd' : 's'} spikes (kn_${s},-3,1,0,3) (hk_${s},-2,1,0,2.6) step=3 dir=(-1,0.4,0)`,
    joints: ['chain link (20,28,5) (20.4,20,5) (20.6,12,5) n=6 parent=neck'],
    hangs: ['link'],
    body: `
      a limb (hip,-3,0,0,7.4) (hip,2,1,0,8.6) (-4,26,0,8.4) (chest,-3,0.4,0,9.4) (chest,2,1,0,9.6) (chest,5,2.6,0,7.6) blend=4
      h coat on=a len=5 w=3.4 step=4.6 form=plate lift=0.14 dir=(-1,-0.5,0) bare=[c]
      c limb (-10,19.4,0,3.4) (chest,-3,-7,0,4.4) (chest,4,-5,0,5) blend=1
      d spikes (chest,-1,10.4,0,4.6) (-6,35,0,4.6) (hip,2,9.6,0,4.4) (hip,-5,7.4,0,4) step=4 dir=(-0.8,1,0)
    `,
    tailArt: `
      a limb (hip,-3,0,0,7) (tail,5.8) (tail1,4.4) (tail2,3.2) (tail3,2.3) (tail4,1.4) blend=2
      h coat on=a len=4.4 w=3 step=4 form=plate lift=0.14 dir=(-1,-0.2,0)
      d spikes (tail,0,5.6,0,4) (tail1,0,4,0,3.6) (tail2,0,3,0,3) (tail3,0.6,2.2,0,2.4) step=4 dir=(-0.8,1,0)
      p blade (tail4,0.6,-1,0) (tail4,-3.4,6,0) (tail4,-5,14,0) w=5 form=leaf dir=(1,0.4,0)
      d line (tail4,0,0,3) (tail4,-3.4,6,3) (tail4,-4.6,12,3) w=1
    `,
    head: `
      a limb (chest,5,4,0,8) (neck,0,-1,0,6.2) (neck2,0,-1,0,5) (head,-2,-0.4,0,4.4) blend=3
      h coat on=a len=4 w=2.8 step=3.8 form=plate lift=0.14 dir=(-0.7,-0.8,0) bare=[c,(head,0,0,0,5)]
      d spikes (chest,1,11.4,0,4) (neck,-5.4,1.4,0,4.4) (neck2,-4.4,0,0,4.4) (head,-5,3,0,4) step=3.4 dir=(-1,0.7,0)
      c limb (chest,10,1,0,4.6) (neck,4,-2,0,3.8) (neck2,3.4,-2,0,3.2) (head,0,-3,0,2.6) blend=0.8
      ${[['neck', 4.4, -4.4, 7.6, -5], ['neck', 4.6, -1.4, 7.6, -2], ['neck', 4.6, 1.8, 7.4, 1.4], ['neck2', 3, -3.2, 6.4, -3.4], ['neck2', 3, -0.2, 6.4, -0.4], ['neck2', 3.4, 2.6, 6, 2.4]].map(([j, x, y, x2, y2]) => `u line (${j},${x},${y},5) (${j},${x2},${y2},3) w=1`).join('\n')}
      o limb (head,-0.6,4,-3,2.4) (head,-5,8,-5,2) (head,-10,10,-6,1.5) (head,-14,15,-6,0.5) blend=0
      a ball (head,0,0.4,0,5.6,4.8,4.8) blend=1.5
      a limb (head,3,0.8,0,3.6) (head,9,-0.4,0,2.7) (head,14,-1,0,2.2) blend=1.5
      a ball (head,14,0.6,1.2,1.7,1.4,1.2) blend=1
      d limb (head,-1,4.4,1.8,2) (head,5,3,2.2,1.7) (head,9,1.8,1.4,1) blend=0.5
      n dot (head,14.8,0.6,4) size=1x1
      o limb (head,-1.6,3.8,3.4,2.5) (head,-7,6.4,4.4,2.1) (head,-12,7.4,5,1.5) (head,-17,11.4,5,0.5) blend=0
      o limb (head,-3,-1,4,1.7) (head,-8,-2,4.8,1.2) (head,-11.4,-0.6,5,0.4) blend=0
      n dot (head,3.8,1.4,6) size=4x2
      e dot (head,3.8,0.8,7) size=3x2
      ${[13.4, 10.6, 8, 5.6].map((x, i) => `t limb (head,${x},-2.6,2,0.8) (head,${x - 0.2},${[-5.6, -4.8, -5, -4.4][i]},2,0.35) blend=0`).join('\n')}
    `,
    jaw: `
      r limb (jaw,0,0.8,0,2) (jaw,9,-0.4,0,1.2) blend=0
      c limb (jaw,-1,-0.6,0,3) (jaw,5.6,-2,0,2.3) (jaw,11,-1.8,0,1.6) blend=0
      t limb (jaw,10.6,-1,1.4,0.7) (jaw,10.8,1.8,1.4,0.35) blend=0
      t limb (jaw,7.4,-0.8,1.6,0.7) (jaw,7.4,1.4,1.6,0.35) blend=0
      d spikes (jaw,4,-3.4,0,2.4) (jaw,-1,-3,0,3) step=3 dir=(-0.8,-0.8,0)
    `,
    over: `
      i shell (chest,8,-2,0,7,9,12) on=ahc thick=1.2 trim=j bands=3 dir=(0.3,-1,0)
      i limb (neck,-6,4,0,3) (neck,-4.6,1.4,5.6,3.2) (neck,1,-3,7.4,3.2) (neck,6.4,-5.6,4.6,2.8) (neck,8.4,-6,0,2.6) blend=0
      j limb (neck,-6.4,0.6,4.6,1) (neck,-3.6,-1.8,8,1) (neck,1.4,-6,9,1) (neck,6.6,-8,6,1) (neck,9,-8.2,0,1) blend=0
      j ball (chest,-2.6,-1.2,8,6.2,5.6,2.4) blend=0
      i ball (chest,-2.6,-1,9,4.9,4.3,3) blend=0
      ${[1, 2, 3, 4, 5].map((i) => `l ${i % 2 ? `ball (link${i},0,-1,0,1.5,1.7,0.8)` : `limb (link${i},0,0.6,0,0.7) (link${i},0,-2.4,0,0.7)`} blend=0`).join('\n')}
      l limb (link6,0,0,0,1.6) (link6,1,-2,0,0.5) blend=0
      ${skins({ on: 'chest', x: -3, y: 34, z: 5, near: 'w', far: 'q', bone: 'a', boneFar: 'x', vein: 'b', hook: 'o', len: 34, n: 4, r: 3.2, elbow: [-5, 11], hand: [-9, 22], ahead: [6, 2], lean: 6, dir: [-1, 0.12, 0], dirFar: [-0.8, 0.5, 0], to: [-0.35, -1, 0] })}
    `,
    ...beat,
    brow: [4, 2], mouth: [12, -2],
    marks: { wing: ['wing2'] },
  }),
];
