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

export default [
  // Off photographs of brown and sloth bears: the hump over the shoulder the
  // highest of it, the back dipping and up again to a round rump, the head
  // carried low, and flat feet, the hind heel down.
  quad({
    name: 'cave_bear',
    about: 'The cave bear: a hill of brown fur, scarred, its claws like picks.',
    cx: 2,
    on: 'soles',
    mats: { ...FACE, a: '#8a5c38:fur', c: '#c49a68', d: '#54362a', e: '#ffb830!', n: '#1c1418!', w: '#e4d8bc', s: '#d0a48c!' },
    hip: [-15, 25], chest: [7, 27], z: 5.6, footY: 2.6, paw: 'd', claw: 'w', clawLen: 2.6, toe: 3.6,
    spine: { neck: [16, 29.4], head: [24, 28.6], jaw: [27, 26] },
    thick: { front: [6.8, 5.2, 4.6, 4, 3.5, 2.9], back: [8.8, 5.8, 4.6, 3.1, 3.1, 2.7] },
    tail: [[-26, 28]], tailArt: 'a ball (tail,1,0,0,2.6,2.6,2.4) blend=1.5',
    step: 10, lift: 3.4,
    body: `
      a limb (hip,-4,0,0,8.4) (hip,1,2,0,10.8) (-3,26,0,11.2) (chest,-2,1,0,12) (chest,3,1.4,0,11) blend=4
      a limb (chest,-6,8.4,0,5) (chest,0,10,0,5.6) blend=4
      ${lock('a', 'hip', [5, -7], [3, -13], 4)}
      ${lock('a', 'chest', [-6, -9], [-8, -14], 4)}
      ${lock('a', 'chest', [-2, -10], [-3.6, -15], 4)}
      u line (chest,-5,6,9) (chest,-1,-3,9) w=1
      s line (chest,-3,8,9) (chest,1,-1,9) w=1
      s line (chest,0,8.4,9) (chest,4,0,9) w=1
    `,
    head: `
      a limb (chest,5,3,0,9.8) (neck,8.2) (head,-3,0,0,6.8) blend=4
      a ball (head,0,0.8,0,6.8,6.4,6) blend=2
      ${lock('a', 'neck', [-1, -6], [-3, -12], 3)}
      ${lock('a', 'neck', [4, -6], [2, -11], 3)}
      c limb (head,5,-1,0,3.4) (head,12,-2.6,0,2.5) blend=1.5
      a limb (head,3,2.4,0,3) (head,10,-0.4,0,1.8) blend=1.5
      n ball (head,14,-1.4,0,1.6,1.4,1.8) blend=0
      x ball (head,1,7,-3.6,2.3,2.4,1.4) blend=0
      a ball (head,-3,6.4,3.6,2.7,2.8,1.4) blend=0.6
      d dot (head,-3,6.6,6) size=2x2
      k line (head,3.6,3.4,6) (head,7,2.6,6) w=1
      e dot (head,5.4,2,7) size=2x1
      s line (head,3,6,6) (head,6,-1,6) w=1
    `,
    jaw: `
      c limb (jaw,-2,0,0,3) (jaw,4,-1.8,0,2.1) (jaw,7.4,-2,0,1.5) blend=0
      r line (jaw,3,0.4,2) (jaw,7.4,-0.8,2) w=1
      t dot (head,11.4,-5,2) size=1x2
    `,
    brow: [6, 2], mouth: [9, 0],
  }),
  // Off elephants, and the woolly kind as they're reconstructed: a high
  // domed head, a hump, then a back that falls away to low hips; posts of
  // legs under a skirt of hair.
  quad({
    name: 'barrow_mammoth',
    about: 'The mammoth of the barrow: long wool, a high crown, tusks that meet.',
    cx: 3,
    on: 'posts',
    mats: { ...FACE, a: '#80583f:fur', c: '#a87c58', d: '#5a3a2e', e: '#90f0ff!', w: '#e6d8b4', q: '#a8946c', o: '#c8b088' },
    hip: [-16, 29], chest: [5, 33], z: 6.6, footY: 3.4, paw: 'd', sock: 'a', toe: 0.8,
    spine: { neck: [14, 38], head: [20, 42] },
    thick: { front: [7, 5.6, 5, 4.6, 4.8, 4.4], back: [8.4, 5.6, 5, 4.4, 4.6, 4.2] },
    step: 8, lift: 3, crouch: 2.5, lunge: 6, lash: 1.4, bob: 0.4,
    tail: [[-27, 32], [-29, 23]],
    legArt: (s) => (s === 'l' ? 'o dot (pw_l,4,-2.4,4) (tt_l,3.4,-2.4,4) size=2x1' : ''),
    body: `
      a limb (hip,-4,0,0,9) (hip,1,2,0,11) (-4,31,0,12.4) (chest,-1,0.6,0,13.4) (chest,3,2,0,12) blend=4
      a limb (chest,-7,9,0,6) (chest,-1,12.4,0,6.6) blend=4
      ${[-19, -15, -11, -7, -3, 1].map((x, i) => lock(i % 2 ? 'a' : 'd', x < -12 ? 'hip' : 'chest', [x < -12 ? x + 16 : x - 5, x < -12 ? -6 : -9], [x < -12 ? x + 14.6 : x - 6.4, (x < -12 ? -14 : -19) - (i % 3)], 5 + (i % 2), 2.6)).join('\n')}
    `,
    tailArt: `
      a limb (tail,2) (tail1,1.2) blend=1
      d limb (tail1,1.4) (tail1,-0.6,-5,0,0.6) blend=0
    `,
    head: `
      a limb (chest,5,4,0,11) (neck,9.6) blend=4
      q limb (head,5,-8,-5,2.2) (head,13,-16,-6,2.1) (head,21,-16,-5,1.6) (head,25,-9,-3,0.7) blend=0
      a limb (head,-1,-3,0,8.6) (head,-0.4,4,0,7.8) (head,-0.8,9.6,0,6.4) blend=3
      ${lock('d', 'head', [-3.4, 12], [-10, 11.6], 2, 2.6)}
      ${lock('a', 'head', [-2, 14], [-8.6, 15], 2, 2.2)}
      a limb (head,5,-3,0,5.2) (head,9,-11,0,4) (head,10,-21,0,3) (head,12.6,-28,0,2.3) (head,17,-29.6,0,1.7) blend=2
      u line (head,7,-13,5) (head,12.6,-13,4) w=1
      u line (head,7.6,-17,5) (head,13,-17,4) w=1
      u line (head,8,-21,5) (head,13,-21,4) w=1
      u line (head,9,-25,5) (head,13.4,-25,4) w=1
      a limb (head,-7,1,6.4,4.4) (head,-7.6,-6,7,3.4) blend=0
      ${lock('a', 'head', [-7, -8], [-8, -14], 7, 2)}
      ${lock('a', 'head', [1, -9], [-1, -17], 6, 2.4)}
      k dot (head,5.4,1.6,7) size=2x2
      e dot (head,6,1.6,8) size=1x1
      u line (head,3.6,3.6,8) (head,7.4,3,8) w=1
      w limb (head,3.6,-8,6,2.6) (head,11,-18,8,2.6) (head,20,-19,7,2) (head,25.4,-11,4,0.8) blend=0
    `,
    brow: [6, 2], mouth: [13, -26],
  }),
  // A wolf's frame, off a standing dog's: cast in plates, so its muscles are
  // plates' edges, and what shows between them is green.
  quad({
    name: 'bronze_wolf',
    about: 'The bronze wolf of the catacombs: cast plates over a hollow body, green in the seams.',
    cx: -2,
    mats: { ...FACE, a: '#9c7848', c: '#c8a86c', d: '#54402e', g: '#3c9c80', e: '#a0ffe8!', n: '#24161a!' },
    hip: [-14, 27], chest: [7, 26], z: 4.2, paw: 'd', sock: 'a', claw: 'c', clawLen: 1.6,
    spine: { neck: [14, 32], head: [21, 37], jaw: [24, 35] },
    tail: [[-21, 28], [-28, 24], [-34, 18]],
    thick: { front: [4.8, 3.1, 2.7, 1.9, 2.1, 1.9], back: [6.2, 3.9, 2.8, 1.8, 2.1, 1.9] },
    step: 11, lift: 5, meld: 1.5,
    body: `
      g limb (hip,-2,0,0,6) (-3,26,0,6) (chest,0,0,0,8) blend=3
      a limb (hip,-3,1.4,0,5.4) (hip,2,2.2,0,6.6) blend=2
      a limb (-5.4,28.4,0,5.4) (-4.4,26.6,0,6.4) blend=0
      a limb (-0.4,28.4,0,6.2) (0,26.4,0,7.4) blend=0
      a limb (chest,-1,1.4,0,8) (chest,3,1,0,8.4) (chest,6,1.6,0,6.4) blend=0
      c limb (chest,-6,8,0,2) (chest,4,8.6,0,2.2) blend=1
      c spikes (hip,-1,8.6,0,2.6) (-5,34,0,2.6) (chest,-6,9,0,3) step=4 dir=(-0.8,1,0)
      u line (chest,-1,3,9) (chest,5,-1,9) w=1
      g dot (chest,1,5,9) size=2x2
    `,
    legArt: (s) => (s === 'l' ? `
      c limb (sh_l,-3,5,1.6,2.8) (sh_l,-0.6,0,2.4,3.4) blend=0
      g dot (sh_l,-1.4,2,6) size=2x2
      c limb (th_l,-3,3,2,3) (th_l,-0.4,-2,3,3.8) blend=0
      g dot (th_l,-1,0.6,7) size=2x2
      g line (el_l,-3,-0.6,3) (el_l,3,-0.6,3) w=1
      g line (kn_l,-3,-1.6,3) (kn_l,4,-0.4,3) w=1
      g line (hk_l,-2,-0.6,2) (hk_l,2.4,-1,2) w=1` : ''),
    tailArt: `
      a limb (tail,2.4) (tail,-4,-1.8,0,3.4) blend=0
      a limb (tail1,1.6,1,0,3.8) (tail1,-1.6,-1.6,0,3.2) blend=0
      c limb (tail2,1.6,1.4,0,2.8) (tail2,-3,-3.4,0,0.7) blend=0
    `,
    head: `
      a limb (chest,4,4.4,0,7) (neck,-3,-1.6,0,6.4) blend=0
      a limb (neck,0,0.6,0,6) (neck,2,2.4,0,5.4) blend=0
      a limb (neck,4,4,0,5) (head,-2,0,0,4.8) blend=0
      ${lock('c', 'neck', [-4, 4], [-9, 9], 1, 2.2)}
      ${lock('c', 'neck', [-1, 6.4], [-5, 12], 1, 2.2)}
      ${lock('c', 'head', [-4, 4], [-8, 9], 1, 1.8)}
      a ball (head,0,0.4,0,5,4.6,4.6) blend=1
      a limb (head,3,0.2,0,2.8) (head,8,-1,0,2) (head,12.6,-1.6,0,1.5) blend=1
      c limb (head,2,3,1,1.4) (head,11,0.2,1,1) blend=0
      n ball (head,13.8,-1,0,1.1,1.1,1.2) blend=0
      x limb (head,0.6,3,-2.4,2.1) (head,-0.6,11,-3.4,0.5) blend=0
      a limb (head,-1.6,3,2.4,2.2) (head,-3.4,11.4,3.4,0.5) blend=0
      d line (head,-2,5,5) (head,-3,9,5) w=1
      k dot (head,3,1.4,5) size=3x2
      e dot (head,3.8,1.4,6) size=2x1
      g line (head,-1,-3,5) (head,3,-2.4,5) w=1
      t dot (head,10.6,-3.4,2) size=1x2
    `,
    jaw: `
      c limb (jaw,-1,0,0,2) (jaw,4,-1.8,0,1.5) (jaw,8,-2.4,0,1) blend=0
      t dot (jaw,6,-0.4,2) size=1x1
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
    mats: { ...FACE, a: '#75604e:fur', c: '#5c483c', d: '#42322e', o: '#dccfae', q: '#a89878', e: '#ff4030!', w: '#d8ccb0', s: '#8c3a34' },
    hip: [-14, 26], chest: [6, 34], z: 4.2, paw: 'd', sock: 'c', claw: 'w', clawLen: 3.6, toe: 3.4,
    spine: { neck: [14, 37], neck2: [18, 41], head: [22, 44], jaw: [23, 41.6] },
    thick: { front: [4.6, 2.8, 2.4, 1.8, 2, 1.6], back: [5.4, 3.2, 2.3, 1.6, 2, 1.6] },
    front: { elbow: [-0.14, 0.55], wrist: [0.07, 0.2] },
    stance: { fl: 2, fr: 9, bl: 3, br: -5 },
    step: 12, lift: 5, lunge: 11, crouch: 5,
    tail: [[-20, 26], [-22, 20]], tailArt: 'c limb (tail,1.5) (tail1,0.6) blend=0',
    body: `
      a limb (hip,-3,0,0,4.6) (hip,2,1.4,0,5.6) (-4,30.6,0,4.8) (chest,-4,-0.6,0,7.6) (chest,1,0,0,8) (chest,5,1,0,5.6) blend=3
      o limb (chest,-7,7.4,0,1.2) (chest,-9.6,11,0,0.5) blend=0
      o limb (chest,-2,8.4,0,1.3) (chest,-4.6,12.4,0,0.5) blend=0
      o limb (-7,35,0,1.2) (-9.6,38,0,0.5) blend=0
      o limb (hip,-1,7,0,1.1) (hip,-3.4,9.6,0,0.5) blend=0
      ${lock('a', 'chest', [-6, -5], [-9, -14], 4)}
      ${lock('c', 'chest', [-9, -5], [-13, -12], 3.4)}
      ${lock('a', 'chest', [-1, -6], [-3, -15], 4)}
      u line (chest,-6,4,7) (chest,-5,-4,7) w=1
      u line (chest,-3,4.6,7) (chest,-2,-5,7) w=1
      u line (chest,0,4.6,7) (chest,1,-5,7) w=1
      s line (chest,-7,1,7) (chest,-5,-2,7) w=1
    `,
    head: `
      a limb (chest,4,3,0,6) (neck,4) (neck2,3) blend=3
      ${lock('c', 'neck', [-2, 2], [-7, -3], 2.4)}
      ${lock('a', 'neck2', [-2, 0], [-6, -6], 3)}
      ${antlers('o', 'q', 0.8)}
      o ball (head,0,0.4,0,4.4,4,3.6) blend=0
      o limb (head,2.4,0,0,3) (head,9,-3.4,0,2) (head,13.6,-6,0,1.3) blend=1.5
      q line (head,5,-2.4,3) (head,13,-7,2) w=1
      k dot (head,10.4,-3.4,3) size=2x1
      k dot (head,2,0.4,5) size=3x3
      e dot (head,2.4,0.4,6) size=1x1
    `,
    jaw: `
      q limb (jaw,-1,0,0,1.5) (jaw,5,-3.6,0,1.2) (jaw,10,-6.4,0,0.7) blend=0
      t dot (jaw,8,-4,2) (jaw,6,-3,2) size=1x1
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
      mats: { ...FACE, a: '#d8682e:fur', c: '#f2e2cc', d: '#46242e', e: '#ffe060!', n: '#201018!', f: 'a-1' },
      hip: [-14, 26], chest: [5, 25], z: 3.4,
      spine: { neck: [11, 31], head: [17, 36], jaw: [19, 34.4] },
      thick: { front: [3.8, 2.5, 2, 1.4, 1.7, 1.5], back: [5.2, 3.2, 2.2, 1.4, 1.7, 1.5] },
      paw: 'd', sock: 'd', step: 10, lift: 5,
      body: `
        ${joints.join('\n')}
        ${T.map((_, i) => i).sort((p, q) => T[p].z - T[q].z).map((i) => `${T[i].z < 0 ? 'f' : 'a'} limb (t${i},1.5) (t${i}b,4) (t${i}c,3) blend=0\nc limb (t${i}c,3) (t${i}c,${end(i, 5.4)},0,0.7) blend=0`).join('\n')}
        a limb (hip,-3,0.4,0,4.8) (hip,2,1.2,0,5.8) (-4,26,0,5.6) (chest,-3,0.6,0,6.8) (chest,2,0.6,0,7) (chest,5,1.4,0,5.2) blend=3
        c limb (chest,-1,-5,0,2.4) (chest,6,-2,0,3.4) blend=2
      `,
      head: `
        a limb (chest,3,4,0,6) (neck,-0.6,-0.4,0,4.8) (head,-2,-0.6,0,3.8) blend=3
        c limb (chest,8,0,0,3.4) (neck,2.6,-2.4,0,2.8) (head,0,-2.8,0,2) blend=2
        ${lock('c', 'chest', [9, -1], [7, -8], 1.6, 2.2)}
        ${lock('c', 'chest', [5.4, -3], [4, -9.4], 2, 2)}
        a ball (head,0,0.4,0,4.6,4,4) blend=1.5
        a limb (head,2.6,0,0,2.5) (head,7,-1.2,0,1.6) (head,11.4,-2.2,0,0.9) blend=1.5
        c limb (head,0,-2.2,2.4,2) (head,8,-2.6,1,0.9) blend=0.5
        n ball (head,12,-1.8,0,1,0.9,1) blend=0
        f limb (head,1,2.6,-2.4,2.1) (head,0.6,10.6,-3.2,0.5) blend=0
        a limb (head,-1.4,2.6,2.4,2.3) (head,-3,11.4,3.2,0.5) blend=0.5
        d line (head,-2.4,7,5) (head,-3,10,5) w=1
        k line (head,2.4,1.6,5) (head,5.4,0.4,5) w=1
        e dot (head,3.6,0.8,6) size=2x1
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
    mats: { ...FACE, a: '#d09a4c:fur', c: '#ecd0a0', m: '#a4502c', d: 'm-1', f: 'm+0.8', e: '#a0f0ff!', w: '#f0e4cc', q: '#b89c7c', o: '#dcae68', n: '#4a2018!' },
    hip: [-15, 25], chest: [6, 25], z: 5, footY: 2.1, paw: 'c', sock: 'a', toe: 2.8,
    spine: { neck: [13, 29], head: [20, 32], jaw: [23, 29.6] },
    thick: { front: [5.6, 4.2, 3.6, 2.8, 2.8, 2.4], back: [7, 4.6, 3.4, 2.3, 2.7, 2.3] },
    step: 11, lift: 4,
    tail: [[-22, 26], [-29, 20], [-37, 20], [-42, 27]],
    body: `
      a limb (hip,-3,0,0,6.4) (hip,2,1,0,7.6) (-4,24.6,0,7.6) (chest,-3,0.4,0,8.8) (chest,2,0.6,0,9) blend=4
      c limb (-9,19.4,0,2.4) (chest,-4,-6.6,0,3) blend=2
    `,
    tailArt: `
      a limb (tail,2) (tail1,1.6) (tail2,1.4) (tail3,1.2) blend=1
      m limb (tail3,0,-1,0,1.6) (tail3,0,2.4,0,2.6) (tail3,2,7,0,0.6) blend=0
    `,
    head: `
      d limb (chest,3,2,0,9) (neck,1,0,0,9.4) blend=3
      ${lock('d', 'chest', [-1, 7], [-7, 6], 3, 3)}
      ${lock('d', 'chest', [-1, 2], [-6.6, -1], 4, 3)}
      ${lock('d', 'chest', [1, -3], [-3, -8], 4, 3)}
      ${lock('d', 'chest', [5, -5], [2.6, -11.6], 4, 3)}
      ${lock('d', 'neck', [-3, 7], [-8, 10.6], 2, 3)}
      ${lock('d', 'neck', [1, 9], [-3, 14], 2, 3)}
      m limb (neck,2,-3,2,7) (neck,3,3,2,7) blend=3
      ${lock('m', 'neck', [-1, 5], [-7, 6], 5, 2.8)}
      ${lock('m', 'neck', [-2, 1], [-7.6, -1], 6, 2.8)}
      ${lock('m', 'neck', [-1, -4], [-5, -9], 6, 2.8)}
      ${lock('m', 'neck', [3, -7], [0.6, -13], 6, 2.8)}
      ${lock('m', 'neck', [7, -8], [6.4, -13.6], 5, 2.4)}
      ${lock('m', 'neck', [4, 8], [1, 13.4], 4, 2.6)}
      f limb (head,-4,-4,3.4,3) (head,-4,3,3.4,3) blend=2
      ${lock('f', 'head', [-3, 4], [-6.4, 8], 5, 2.2)}
      ${lock('f', 'head', [-4, 0], [-9, 0], 6, 2.2)}
      ${lock('f', 'head', [-3.6, -4], [-7.4, -8], 6, 2.2)}
      a ball (head,0.6,0.4,0,5,5,4.8) blend=0
      a limb (head,3.4,1.4,0,3.2) (head,9.4,0,0,2.4) blend=1.5
      c limb (head,6,-2.4,0,2.8) (head,10,-2.4,0,2.3) blend=0.8
      n ball (head,12,-0.2,0,1.2,1.1,1.6) blend=0
      a ball (head,-2.4,5.4,3.6,2,2.2,1.3) blend=0
      k line (head,2.6,2.6,6) (head,6,1.8,6) w=1
      e dot (head,4.4,1.4,7) size=2x1
      t dot (head,10,-4.6,2) size=1x2
    `,
    jaw: `
      c limb (jaw,-1,0,0,2.6) (jaw,5,-1.4,0,1.9) blend=0
      ${lock('m', 'jaw', [3, -2], [2, -7.6], 1.4, 2)}
      r line (jaw,2,0.8,2) (jaw,6,0,2) w=1
    `,
    over: feathers({ on: 'chest', x: -2, y: 31, near: 'w', far: 'q', tip: 'o', arm: 'c', armFar: 'q', elbow: [-6, 7], hand: [-7, 17], len: 25, from: 126, fan: 70, n: 7 }),
    ...beat,
    brow: [5, 1], mouth: [6, 0],
    marks: { wing: ['wing2'] },
  }),
  // Off moles: no neck, a loaf of velvet on hands; the hand is a spade set
  // sideways, nearly as wide as the head; the hind feet are nothing much.
  quad({
    name: 'mole_king',
    about: 'The mole king: velvet black, hands like shovels, a crown he found.',
    cx: 3,
    on: 'soles',
    mats: { ...FACE, a: '#585068:fur', c: '#d89890', p: '#dc9c94', w: '#f0e4cc', y: '#dcaa38', n: '#e87c84', q: '#e04050!', e: '#ffffff!' },
    hip: [-14, 16], chest: [6, 17], z: 6.6, footY: 2.6, paw: 'p', sock: 'a', claw: 'w', clawLen: 4, toe: 3.4, toeBack: 2.6,
    spine: { neck: [13, 18], head: [19, 17.4], jaw: [21, 15] },
    thick: { front: [6.4, 5, 4.4, 3.8, 4.4, 3.4], back: [6.6, 4, 3, 2.2, 2.1, 1.7] },
    stance: { fl: 1, fr: 9, bl: 0, br: -5 },
    step: 8, lift: 3, crouch: 2, lunge: 7,
    tail: [[-25, 16], [-31, 18]], tailArt: 'p limb (tail,1.5) (tail1,0.6) blend=0',
    body: `
      a limb (hip,-3,0.6,0,9) (hip,2,2.4,0,11.4) (-4,19.4,0,12.4) (chest,-2,2,0,12) (chest,3,1.4,0,10.6) blend=4
    `,
    head: `
      a limb (chest,4,1.4,0,10) (neck,-1,0,0,8) (head,-2,0,0,6) (head,3,-0.2,0,4) (head,9,-1,0,2.2) blend=3
      n ball (head,11.6,-0.8,0,2.2,1.9,2) blend=0
      k dot (head,2,2.6,5) size=2x2
      e dot (head,2.4,2.8,6) size=1x1
      p limb (head,3,-2.6,3,1.4) (head,8,-2.6,1.6,1) blend=0.5
      y limb (head,-6.4,7.4,0,2) (head,-6.4,8.6,0,2.4) blend=0
      y limb (head,-6,8,3.4,1.5) (head,-1,6.6,3.8,1.5) (head,3.4,5.2,2.6,1.5) blend=0
      y limb (head,-6,8.6,2.6,1.4) (head,-7.6,14.6,2.6,0.6) blend=0
      y limb (head,-1.2,7.4,3,1.5) (head,-0.6,14,3,0.6) blend=0
      y limb (head,3,6,2.4,1.4) (head,5,11.6,2.4,0.6) blend=0
      q dot (head,-1,7,6) size=2x2
      t dot (head,8.6,-3.8,2) size=1x2
    `,
    jaw: `
      p limb (jaw,-1,0,0,1.8) (jaw,5,-1,0,1.1) blend=0
      r line (jaw,2,0.6,2) (jaw,5,0,2) w=1
    `,
    brow: [4, 2], mouth: [7, 0],
  }),
  // The same beast an age older, off naked mole rats and the star-nosed
  // kind: its skin in rolls at the neck and flank, loose at the belly.
  quad({
    name: 'first_digger',
    about: 'The first digger: older than any warren, blind, bald and wrinkled, a star of flesh for a nose.',
    cx: 3,
    on: 'soles',
    mats: { ...FACE, a: '#c08a80', c: '#dcaea0', p: '#d49a8c', w: '#ecdcb8', n: '#e0606e', q: '#ff98a0!', g: '#6e7c48' },
    hip: [-15, 21], chest: [6, 24], z: 6.8, footY: 2.9, paw: 'p', sock: 'a', claw: 'w', clawLen: 5.4, toe: 3.8, toeBack: 3,
    spine: { neck: [14, 25], head: [21, 24], jaw: [22.6, 20.8] },
    thick: { front: [7, 5.4, 4.8, 4, 4.6, 3.4], back: [7.6, 4.8, 3.4, 2.5, 2.4, 1.9] },
    stance: { fl: 1, fr: 10, bl: 1, br: -5 },
    step: 9, lift: 3.4, crouch: 3, lunge: 8,
    tail: [[-26, 21], [-33, 16], [-40, 15]], tailArt: 'p limb (tail,2.2) (tail1,1.5) (tail2,0.6) blend=1',
    body: `
      a limb (hip,-3,0,0,9) (hip,2,2.4,0,11.4) (-4,24.4,0,12.4) (chest,-1,1,0,12.6) (chest,3,1.4,0,11.6) blend=4
      u line (-10,32,8) (-8,24,11) (-10,15,9) w=1
      u line (-5,35,7) (-3,26,12) (-5,15,10) w=1
      u line (chest,-6,12,6) (chest,-4,3,12) (chest,-6,-7,10) w=1
      g limb (chest,-5,12.6,0,1.6) (chest,1,12.6,0,1.4) blend=0
      g limb (-8,35,1,1.6) (-3,36.6,1,1.4) blend=0
    `,
    head: `
      a limb (chest,5,1.4,0,10.4) (neck,8.6) blend=4
      a limb (neck,3,0,0,8) (head,-1,0,0,7) (head,4,-0.4,0,5) (head,9,-1,0,3.4) blend=2
      u line (neck,-2,8,3) (neck,-1,0,9) (neck,-3,-8,5) w=1
      u line (neck,2,8,3) (neck,3.4,0,9) (neck,1,-8,5) w=1
      u line (head,-2,6.4,3) (head,-0.6,0,8) (head,-2,-6,4) w=1
      u line (head,1.6,2.6,7) (head,5,1.6,7) w=1
      n ball (head,11.6,-0.8,0,2.6,2.6,2.6) blend=0
      n limb (head,12,0.6,1,1.3) (head,13.6,5,2,1) (head,16.4,8,2,0.5) blend=0
      n limb (head,13,0.4,2,1.3) (head,17,2.6,3,1) (head,20.4,3,3,0.5) blend=0
      n limb (head,13,-1.4,2,1.3) (head,17.4,-2.6,3,1) (head,20.4,-2,3,0.5) blend=0
      n limb (head,12,-2.4,1,1.3) (head,14,-6.4,2,1) (head,17,-8.4,2,0.5) blend=0
      q dot (head,12.6,0,4) size=2x2
    `,
    jaw: `
      c limb (jaw,-2,0,0,2.6) (jaw,5.6,-1.6,0,1.7) blend=0
      t dot (jaw,3,1.6,2) (jaw,6,0.8,2) size=1x2
      r line (jaw,2,0.8,3) (jaw,6,0.2,3) w=1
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
    mats: { ...FACE, a: '#cdd6ea', c: '#f0f2fa', e: '#4aa8e8!', o: '#5a6484', n: '#3c4260!', y: '#dca838', q: 'y-1' },
    hip: [-13, 34], chest: [6, 33], z: 3.4, footY: 1.6, paw: 'o', toe: 1, step: 11, lift: 6,
    spine: { neck: [13, 41], head: [18, 49], jaw: [20, 47] },
    thick: { front: [4.4, 2.6, 2, 1.3, 1.4, 1.2], back: [6, 3.4, 2.1, 1.4, 1.5, 1.2] },
    tail: [[-20, 36], [-22, 31]], tailArt: 'c limb (tail,1.6) (tail1,1.8) (tail1,-0.4,-4,0,0.6) blend=1',
    body: `
      a limb (hip,-3,0,0,5.6) (hip,2,1,0,6.6) (-3,33.6,0,6.2) (chest,-4,0.4,0,7.4) (chest,2,0.6,0,7.8) (chest,5.4,1.6,0,5.6) blend=3
      c limb (chest,2,-5,0,3) (chest,7,-1,0,3.4) blend=2
    `,
    head: `
      a limb (chest,3,4,0,6.4) (neck,-0.6,-1,0,4.2) (head,-2,-1,0,3) blend=3
      ${lock('c', 'chest', [9, 1], [8, -6], 1.4, 2)}
      ${lock('c', 'chest', [6, -2], [4.6, -9], 1.8, 2)}
      ${antlers('y', 'q', 0.95)}
      a ball (head,-0.4,0.2,0,3.7,3.4,3.2) blend=1.5
      a limb (head,2,0,0,2.4) (head,7,-2,0,1.8) (head,10.6,-3.4,0,1.5) blend=1.5
      n ball (head,11.6,-3.2,0,0.9,1,1.1) blend=0
      a limb (head,-2,2,2.6,1.5) (head,-8,3.6,5,0.5) blend=0.5
      k dot (head,2,0.8,4) size=2x2
      e dot (head,2.4,1,5) size=1x1
    `,
    jaw: 'a limb (jaw,-1,0,0,1.6) (jaw,5.6,-3.2,0,1.1) blend=0',
    brow: [3, 1], mouth: [8, -2],
  }),
  // The same bones on a beast three times the weight, off red deer in rut
  // and moose: a hump, a shag at the throat, thick below the knee.
  quad({
    name: 'elder_stag',
    about: 'The elder stag: grey as bark, moss on its back, its antlers in leaf.',
    cx: 1,
    on: 'hooves',
    drop: ['front'],
    mats: { ...FACE, a: '#7e6c5c:fur', c: '#ab9878', d: '#56463e', e: '#b0ff70!', b: '#94704a', q: 'b-1', g: '#5c8c3a', o: '#30262a', n: '#241c1e!' },
    hip: [-15, 34], chest: [6, 34], z: 4.6, footY: 2, paw: 'o', sock: 'd', toe: 1.4, step: 10, lift: 5,
    spine: { neck: [14, 40], head: [21, 45], jaw: [23, 42.6] },
    thick: { front: [5.6, 3.4, 2.7, 2, 2.1, 1.8], back: [7.4, 4.4, 2.9, 2, 2.1, 1.8] },
    tail: [[-24, 36], [-25, 31]], tailArt: 'c limb (tail,1.8) (tail1,1.4) (tail1,0,-3,0,0.6) blend=1',
    body: `
      a limb (hip,-4,0,0,7) (hip,2,1,0,8.2) (-4,33.6,0,8.4) (chest,-3,0.4,0,10) (chest,2,1,0,10) (chest,5,2,0,7.4) blend=4
      a limb (chest,-5,7,0,4.6) (chest,0,8.4,0,4.8) blend=4
      g limb (hip,4,8,0,2.4) (-6,42,0,2.8) (chest,-6,10.4,0,3) (chest,0,12,0,2.4) blend=2
      ${lock('g', 'chest', [-5, 9], [-6.6, 2], 7)}
      ${lock('g', 'chest', [-9, 8], [-10, 2.6], 7, 1.6)}
      ${lock('g', 'hip', [4, 7], [3, 1], 6, 1.8)}
    `,
    head: `
      a limb (chest,4,4.4,0,8) (neck,-0.6,-0.4,0,5.8) (head,-2,-0.6,0,4.2) blend=3
      c limb (chest,8,0,0,5) (neck,3,-3,0,4) blend=3
      ${lock('c', 'chest', [11, 1], [10, -8], 2, 2.6)}
      ${lock('c', 'chest', [7, -2], [5.4, -11], 2.6, 2.6)}
      ${lock('c', 'neck', [5, -3], [5, -10.6], 2, 2.4)}
      ${antlers('b', 'q', 1.05, 'g')}
      a ball (head,-0.4,0.4,0,4.6,4.2,4) blend=1.5
      a limb (head,2.4,0,0,3.2) (head,8,-2.4,0,2.4) (head,12,-4,0,2.1) blend=1.5
      n ball (head,13.4,-3.8,0,1.1,1.2,1.4) blend=0
      a limb (head,-2,2,3.4,1.8) (head,-8.6,2.6,6,0.6) blend=0.5
      k dot (head,2.4,0.8,5) size=2x2
      e dot (head,2.8,1,6) size=1x1
    `,
    jaw: `c limb (jaw,-1,0,0,2.2) (jaw,7,-4,0,1.5) blend=0
      ${lock('c', 'jaw', [4, -4], [3, -9.6], 1, 1.6)}`,
    brow: [3, 1], mouth: [8, -2],
  }),
  // Off sea lions and walrus: all its weight in the chest, propped on the
  // fore flippers, falling straight away to nothing at the hind ones.
  quad({
    name: 'bull_walrus',
    about: 'The bull walrus: a wall of wrinkled hide on flippers, tusks as long as your arm.',
    cx: -2,
    mats: { ...FACE, a: '#96644e', c: '#b98a6c', f: '#6c4438', o: '#ecdcb8', q: '#e8d0b0!', e: '#ffd880!', n: '#2c1816!', s: '#c49a80!' },
    hip: [-20, 9], chest: [3, 22], z: 7, footY: 1.7, paw: 'f', sock: 'f', toe: 5, toeBack: -5.6,
    front: { elbow: [-0.1, 0.5], wrist: [-0.1, 0.18], foot: [0.02, 0] },
    back: { knee: [0.1, 0.7], hock: [-0.5, 0.3], foot: [-1.1, 0] },
    spine: { neck: [10, 32], head: [16, 38] },
    thick: { front: [6.4, 4.6, 3.8, 2.8, 2.2, 1.3], back: [5, 3.6, 2.8, 2.2, 2, 1] },
    stance: { fl: 1, fr: 7, bl: 0, br: -3 },
    step: 7, lift: 2.4, crouch: 3, lunge: 7,
    body: `
      a limb (hip,-5,-1,0,6.4) (hip,2,1.6,0,9) (-8,16,0,12.4) (chest,-2,-1,0,15) (chest,1,3,0,14) blend=4
      c limb (chest,8,-8,0,6) (chest,8,2,0,7) blend=3
      u line (-15,23,7) (-12,14,12) (-14,5,9) w=1
      u line (-9,29,7) (-6,18,13) (-9,6,10) w=1
      s line (chest,-3,9,13) (chest,1,1,15) w=1
      s line (chest,0,9,13) (chest,3,3,15) w=1
    `,
    head: `
      a limb (chest,2,8,0,13) (neck,9.6) (head,-1,0,0,7.4) blend=4
      u line (neck,-6,7,6) (neck,-2,0,10) (neck,-1,-9,9) w=1
      u line (neck,-1,9,4) (neck,3,1,9) (neck,4,-7,7) w=1
      a ball (head,1,1,0,6.8,6.2,6) blend=2
      o limb (head,8,-4,-2.6,1.9) (head,10.4,-14,-3,1.6) (head,9.6,-23,-3,0.6) blend=0
      c ball (head,7.6,-1.8,1.6,4.8,4,4) blend=1.2
      n ball (head,10.6,1.4,0,1.4,1.1,1.8) blend=0
      o limb (head,6,-4,4,2.2) (head,8,-15,5,1.9) (head,6.4,-27,5,0.6) blend=0
      k dot (head,3.6,3.4,6) size=2x2
      e dot (head,4,3.6,7) size=1x1
      u line (head,2,5.4,6) (head,6,4.6,6) w=1
      k dot (head,8,-1,6) (head,10,-2,6) (head,7,-3,6) size=1x1
      q line (head,10,-4.6,4) (head,11,-8,4) w=1
      q line (head,11.6,-3.6,3) (head,13,-7,3) w=1
    `,
    brow: [5, 3], mouth: [9, -5],
  }),
  // A monitor lizard's trunk on a cat's legs, a neck like a heron's: the
  // body one long run from the jaw to the end of the tail.
  quad({
    name: 'chained_drake',
    about: 'The chained drake: red, ridged, a broken chain still hung from its collar.',
    cx: -4,
    breathes: true,
    mats: { ...FACE, a: '#b4402e', c: '#dca868', d: '#74202e', w: '#dc7c44', q: '#94402c', i: '#707890', j: '#a8b0c4', e: '#ffe040!', o: '#e6d8b4', n: '#4a141c!' },
    hip: [-14, 25], chest: [5, 27], z: 4.6, paw: 'a', claw: 'o', clawLen: 2.2, toe: 2.8, footY: 2,
    spine: { neck: [12, 35], neck2: [15, 43], head: [20, 47], jaw: [22, 44.8] },
    tail: [[-22, 24], [-31, 18], [-40, 15], [-48, 18]],
    thick: { front: [5, 3.4, 2.8, 2, 2.2, 1.9], back: [7, 4.4, 2.9, 1.9, 2.2, 1.9] },
    step: 10, lift: 4.4, lash: 1.4, nod: 0.7,
    body: `
      a limb (hip,-3,0,0,6.6) (hip,2,1,0,7.8) (-4,26,0,7.4) (chest,-3,0.4,0,8.6) (chest,2,1,0,8.6) (chest,5,2.6,0,6.6) blend=4
      c limb (-9,20.6,0,2.6) (chest,-3,-6.4,0,3.4) (chest,5,-3.4,0,4.6) blend=2
      u line (chest,4,-6,5) (chest,8,-4,4) w=1
      u line (chest,6,-2.6,5) (chest,10,0,4) w=1
      ${[[-12, 34], [-7, 34], [-2, 35.4], [3, 37]].map(([x, y]) => `d limb (${x},${y - 1},0,1.5) (${x - 3},${y + 3},0,0.5) blend=0`).join('\n')}
    `,
    tailArt: `
      a limb (tail,2,0.6,0,5.8) (tail1,3.8) (tail2,2.5) (tail3,1.3) blend=2
      ${[['tail', 0, 5], ['tail', -5, 2.6], ['tail1', -1, 3.6], ['tail1', -5.6, 2]].map(([j, x, y]) => `d limb (${j},${x},${y - 1},0,1.3) (${j},${x - 2.8},${y + 2.4},0,0.5) blend=0`).join('\n')}
      d sheet (tail3,1,-1,0) (tail3,-2,5,0) (tail3,-8,7,0) (tail3,-6,0,0)
    `,
    head: `
      a limb (chest,4,4,0,7) (neck,-0.6,-1,0,5) (neck2,-0.4,-1,0,3.9) (head,-2,-0.6,0,3.7) blend=3
      c limb (chest,8,1,0,4) (neck,3,-2,0,3) (neck2,2.6,-2,0,2.2) blend=2
      u line (chest,8,5,3) (chest,11.6,5,2) w=1
      u line (neck,2,0,3) (neck,5.4,-0.6,2) w=1
      u line (neck,3,4,3) (neck,5.6,3.6,2) w=1
      ${[['neck', -5, 1], ['neck', -4, 6], ['neck2', -4, 2]].map(([j, x, y]) => `d limb (${j},${x + 1},${y - 0.6},0,1.4) (${j},${x - 3},${y + 2.4},0,0.5) blend=0`).join('\n')}
      i limb (neck,-5,2.4,3,1.5) (neck,0,0.6,5,1.5) (neck,5,-1.6,2.6,1.5) blend=0
      ${[[3, -4], [3.4, -7], [3, -10], [3.4, -13], [3, -16]].map(([x, y], i) => `${i % 2 ? 'j' : 'i'} dot (neck,${x},${y},8) size=${i % 2 ? '1x3' : '3x2'} loose`).join('\n')}
      d limb (head,0.6,3,-3,1.7) (head,-5,7,-4,1.2) (head,-9.4,11,-4,0.5) blend=0
      a ball (head,0,0.4,0,4.8,4.2,4.2) blend=1.5
      a limb (head,3,0.4,0,3) (head,9,-0.8,0,2.2) (head,13,-1.4,0,1.8) blend=1.5
      n dot (head,13.6,0,3) size=1x1
      o limb (head,-1.6,3,2.8,1.8) (head,-8,5.6,3.6,1.4) (head,-13,9.6,4,0.5) blend=0
      d limb (head,-3,-1,3.6,1.3) (head,-7.6,-2.6,4.4,0.5) blend=0
      k line (head,2.4,2.2,5) (head,6,1.2,5) w=1
      e dot (head,4,1.4,6) size=2x1
      t dot (head,12.4,-3.8,2) (head,9.4,-3.4,2) size=1x2
    `,
    jaw: `
      c limb (jaw,-1,0,0,2.2) (jaw,5.6,-1.6,0,1.6) (jaw,10,-1.6,0,1.1) blend=0
      r line (jaw,3,0.4,2) (jaw,9,-0.4,2) w=1
    `,
    over: skins({ on: 'chest', x: -1, y: 32, near: 'w', far: 'q', bone: 'a', boneFar: 'd', vein: 'q', hook: 'o' }),
    ...beat,
    brow: [4, 2], mouth: [10, 0],
    marks: { wing: ['wing2'] },
  }),
];
