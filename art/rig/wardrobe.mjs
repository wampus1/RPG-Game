// What the people among the masters wear and carry, for tools/art.mjs, on
// the bones of biped.mjs. Everything's said in the same letters:
//   a what's on its body, h that where it's light (or its plates), f a panel
// down the front, b its legs, d leather, s skin, j gold (or its trim), w hair,
// c a cloak, q a hat, t a shaft, i a blade, g what glows, e eyes, o bone,
// k black; x y z v' far off: the sleeve, the skin and the leg of the far side.
import { biped } from './biped.mjs';

const FAR = { a: 'x', s: 'y', b: 'z', h: 'x', d: 'z' };
const n1 = (v) => Math.round(v * 10) / 10;

// ---------------------------------------------------------------- bodies
const waist = (y = 0) => `d shell (hip,0,${2 + y},0,8,1.3,8) on=ahfpr thick=0.8\nj ball (hip,5,${2 + y},3,1.7,1.7,1.4) blend=0`;
const folds = (L) => L.map(([x, x2, y2, z]) => `u line (hip,${x},-2,${z}) (rb1,${n1(x2 * 0.6)},0,${z + 1}) (rb2,${x2},${y2},${z + 2}) w=1`).join('\n');
export const BODY = {
  // Plate over a tunic, with a skirt of it.
  plate: (o) => `
    p limb (hip,0,0,0,5.6) (hip,-0.6,-5,0,6.4) (hip,-0.8,-8.4,0,6.6) blend=1
    u line (hip,-4,-1,9) (hip,-5,-13,9) w=1
    u line (hip,0,-1,9) (hip,-0.4,-14,9) w=1
    u line (hip,3.6,-1,9) (hip,4,-13,9) w=1
    a limb (hip,0,1,0,5) (chest,0,-4,0,5.4) blend=1
    h shell (hip,0,-1.4,0,7,3.4,7) on=ap thick=0.9 trim=j bands=2
    a ball (chest,0,0.4,0,6.4,6.4,6.6) blend=1
    h ball (chest,1.6,1.2,1.4,5.6,4.8,5.6) blend=0.8
    h shell (chest,0,-5.4,0,7,2.6,7) on=a thick=0.8 bands=2
    j shell (chest,0.4,5.6,0,6,1.2,6) on=ah thick=0.9
    ${o.belt === false ? '' : waist()}`,
  // Rings or scales, belted.
  mail: (o) => `
    p limb (hip,0,0,0,5.6) (hip,-0.6,-5,0,6.4) (hip,-0.8,-7.6,0,6.4) blend=1
    a limb (hip,0,1,0,5.4) (chest,0,-3,0,5.8) blend=1
    a ball (chest,0,0.4,0,6.4,6.6,6.6) blend=1
    h coat on=ap len=2.2 w=2 step=2.6 form=plate lift=0.2 dir=(0,-1,0)
    ${o.belt === false ? '' : waist()}`,
  // A long coat, open down the front.
  coat: () => `
    b limb (hip,0,0,0,5) (hip,1,-6,0,4.6) blend=1
    a limb (chest,0,0,0,6.2) (hip,0,0,0,5.8) blend=2
    a limb (hip,-0.6,0,0,5.8) (hip,-2,-6,0,6.6) (hip,-3.4,-12,0,6.8) blend=2
    f limb (chest,5,3,1.6,1.6) (chest,5.4,-3,2,1.4) (hip,5,0,2,1.4) blend=0
    a limb (chest,-2,6,0,3.4) (chest,2,5.4,3,2) blend=1
    u line (hip,2.6,0,9) (hip,1,-18,9) w=1
    u line (hip,-3.6,-3,9) (hip,-5.6,-18,9) w=1
    ${[4, 0.6, -2.8].map((y) => `j dot (chest,3.4,${y},9) size=1x1`).join('\n')}
    ${waist()}`,
  // To the floor. (rb0..2: a chain from the hip, so it swings.)
  robe: () => `
    a limb (rb0,0,0,0,5.6) (rb1,6.8) (rb2,0,0,0,8.4) blend=2
    a limb (chest,0,0.6,0,6) (hip,0,0,0,5.6) blend=2
    f limb (chest,4,2,1,2.4) (chest,4.4,-4,1,2.4) (rb0,4,0,1,2.4) blend=1
    f limb (rb0,4,0,1,2.4) (rb1,4.8,0,1.4,2.8) (rb2,6,0,2,3.4) blend=1
    j shell (rb2,0,-3.4,0,12,1.4,12) on=af thick=0.5
    ${folds([[-3, -5, -2, 8], [0.4, -0.6, -2, 9]])}
    a limb (chest,-1,5.4,0,4) (chest,2,4.6,0,3.4) blend=1
    ${waist()}`,
  // A lady's: narrow in the waist, full below.
  gown: () => `
    a limb (rb0,0,1,0,4.4) (rb1,-0.4,2,0,6.6) (rb1,-0.8,-2,0,7.8) (rb2,0,0,0,9.6) blend=2.4
    f limb (rb0,3,-1,1,2) (rb1,5,0,2,3) (rb2,7.4,0,2.6,3.8) blend=1
    j shell (rb2,0,-3.6,0,14,1.4,14) on=af thick=0.5
    ${folds([[-2, -7, -2, 8], [-0.4, -3, -2, 9], [1.4, 1.6, -2, 9]])}
    a limb (chest,0,0,0,4.8) (hip,0,2.4,0,3.8) blend=2
    a ball (chest,2.2,0.6,1,4,3.6,4.6) blend=1.6
    s ball (chest,1,4.8,0,4,2.4,4.6) blend=0.6
    j shell (hip,0,2,0,6,1.1,6) on=a thick=0.7`,
  // A ghost's: nothing below the knee but rags. (It `floats`.)
  shroud: () => `
    a limb (chest,0,0.6,0,5.4) (hip,0,0,0,5) (rb0,0,-1,0,5.2) (rb1,4.8) (rb2,-2,1,0,2.6) blend=2
    a coat (rb1,-0.4,0,0,6) (rb2,-1,1,0,5) on=a len=8 w=2 step=2.2 lift=0.2 dir=(-0.4,-1,0)
    f coat (hip,1,0,3,5) on=a len=6 w=1.8 step=2.6 lift=0.2 dir=(-0.2,-1,0)
    a limb (chest,-1,5.4,0,3.8) (chest,2,4.6,0,3.2) blend=1`,
  // Skin, and a cloth about its hips.
  bare: () => `
    p limb (hip,0,0,0,5.6) (hip,-0.6,-6,0,6) blend=1
    s limb (hip,0,2,0,4.8) (chest,0,-3,0,5.6) blend=2
    s ball (chest,0,0.6,0,6.4,6,6.6) blend=2
    s ball (chest,3,1.4,3,3.6,3,3.4) blend=1
    u line (chest,1.4,-1.4,9) (chest,5,-1.8,9) w=1
    u line (hip,3,3,9) (chest,3,-4,9) w=1
    ${waist()}`,
};

// ---------------------------------------------------------------- limbs
const sleeve = {
  plate: (s, k, c) => `
    ${c('a')} limb (sh_${s},3.4) (el_${s},2.7) blend=1
    ${c('h')} limb (el_${s},0,-0.4,0,2.7) (ha_${s},-0.6,1.4,0,2.6) blend=0
    ${c('h')} ball (el_${s},-0.4,0,${k * 0.6},2.8,2.6,2.6) blend=0
    ${c('h')} ball (sh_${s},-0.2,1,${k},4.8,3.8,4.2) blend=0
    ${c('h')} ball (sh_${s},-0.4,-1.6,${k * 1.4},4.2,2.6,3.8) blend=0
    j limb (sh_${s},-4,-0.6,${k * 2.4},0.9) (sh_${s},0,-1.6,${k * 4.6},0.9) (sh_${s},3.8,-0.6,${k * 2.4},0.9) blend=0
    ${c('h')} limb (ha_${s},0,0.6,0,2.6) (ha_${s},0.6,-1,0,2.5) blend=0.6`,
  cloth: (s, k, c) => `
    ${c('a')} ball (sh_${s},0,0.4,0,3.8,3.6,3.6) blend=1
    ${c('a')} limb (sh_${s},3.4) (el_${s},2.8) (ha_${s},-1,1.6,0,2.4) blend=1
    j limb (ha_${s},-0.8,1.4,0,2.6) (ha_${s},-0.4,0.8,0,2.6) blend=0
    ${c('s')} limb (ha_${s},0,0,0,2) (ha_${s},0.8,-1.4,0,1.9) blend=0.5`,
  wide: (s, k, c) => `
    ${c('a')} limb (sh_${s},3.6) (el_${s},3.4) (ha_${s},-1.6,1,0,4.6) blend=1.5
    ${c('a')} limb (ha_${s},-1.8,0,0,4) (ha_${s},-3.4,-4.4,0,2.4) blend=1.5
    j limb (ha_${s},0.8,3,0,1) (ha_${s},0.4,-1,${k * 3},1) (ha_${s},-2.4,-6,0,1) blend=0
    ${c('s')} limb (ha_${s},0.4,0,0,1.9) (ha_${s},1.6,-1.2,0,1.8) blend=0.5`,
  bare: (s, k, c) => `
    ${c('s')} ball (sh_${s},0,0.4,0,4,3.8,3.8) blend=1
    ${c('s')} limb (sh_${s},0,-1,0,3.4) (el_${s},2.7) blend=1
    ${c('s')} limb (el_${s},2.7) (el_${s},1.4,-1.4,0,2.9) (ha_${s},2) blend=1
    d limb (el_${s},2.6,-2.8,0,2.9) (ha_${s},-1,1,0,2.4) blend=0
    ${c('s')} limb (ha_${s},0,0,0,2.1) (ha_${s},0.8,-1.4,0,2) blend=0.5`,
  // Thin, and ending in claws.
  claw: (s, k, c) => `
    ${c('a')} limb (sh_${s},3.4) (el_${s},3) blend=1
    ${c('a')} coat (el_${s},0,-1,0,3.6) on=${c('a')} len=5 w=1.7 step=1.9 lift=0.3 dir=(-0.4,-1,0)
    ${c('s')} limb (el_${s},1.7) (ha_${s},1.5) blend=0
    ${c('s')} digits (ha_${s},0.4,-0.6,0,1.9) n=4 len=3.6 spread=40 dir=(0.8,-0.8,0) claw=l stagger=1`,
};
const leg = {
  plate: (s, k, c) => `
    ${c('b')} limb (th_${s},4) (kn_${s},3) blend=1
    ${c('h')} limb (kn_${s},0,-0.6,0,2.9) (an_${s},0,1.4,0,2.3) blend=0
    ${c('h')} ball (kn_${s},0.8,0.2,${k * 0.6},2.9,2.8,2.8) blend=0
    j limb (an_${s},0,2.4,0,2.6) (an_${s},0,2.9,0,2.6) blend=0
    ${c('h')} limb (an_${s},-0.4,0,0,2.4) (an_${s},4.2,-0.6,0,1.9) blend=0.5`,
  boot: (s, k, c) => `
    ${c('b')} limb (th_${s},4) (kn_${s},2.9) (an_${s},0,3,0,2.2) blend=1
    ${c('d')} limb (kn_${s},-0.2,-2.6,0,2.9) (an_${s},0,0.6,0,2.4) blend=0
    ${c('d')} limb (kn_${s},-0.2,-2.2,0,3.1) (kn_${s},-0.2,-2.8,0,3.1) blend=0
    ${c('d')} limb (an_${s},-0.4,0,0,2.4) (an_${s},4.4,-0.4,0,2) blend=0.6`,
  bare: (s, k, c) => `
    ${c('b')} limb (th_${s},4) (kn_${s},3) blend=1
    ${c('s')} limb (kn_${s},2.7) (kn_${s},-0.6,-3,0,2.7) (an_${s},1.7) blend=1
    ${c('s')} limb (an_${s},0,0,0,2) (an_${s},4,-0.6,0,1.6) blend=0.6`,
};

// ---------------------------------------------------------------- heads
export const eye = (x = 2.6, y = 0.8) => `k dot (head,${x},${y},7) size=3x2\ne dot (head,${x + 0.3},${y - 0.1},8) size=2x2`;
export const FACE = {
  man: `
    s ball (head,-0.2,1,0,4.5,4.7,4.2) blend=1.4
    s limb (head,1,-2.2,0,2.9) (head,2.8,-3,0,1.9) blend=1.4
    s limb (head,4,1,0,0.9) (head,5.4,-0.8,0,1) blend=0.6
    s ball (head,-1,0,4,1.1,1.5,0.8) blend=0
    u line (head,1.8,2.4,7) (head,4.4,2.2,7) w=1
    u line (head,3,-2.8,6) (head,4.8,-2.8,6) w=1
    ${eye()}`,
  lady: `
    s ball (head,-0.2,1,0,4.2,4.5,4) blend=1.4
    s limb (head,1,-2,0,2.6) (head,2.8,-3,0,1.4) blend=1.4
    s limb (head,3.8,0.8,0,0.7) (head,4.7,-0.4,0,0.7) blend=0.6
    l dot (head,3.4,-2.4,7) size=2x1
    u line (head,1.6,2.6,7) (head,3.8,2.8,7) w=1
    ${eye(2.4)}`,
  skull: `
    o ball (head,-0.4,1.6,0,4.7,4.4,4.2) blend=1
    o box (head,3,-1.2,0,2.2,1.9,2.6) blend=0.8
    o limb (head,1,0.8,3,1.4) (head,4,0.4,2.6,1) blend=0.6
    k ball (head,2.7,1.6,3.6,1.7,1.7,1.4) blend=0
    k dot (head,5,0,5) size=1x2
    e dot (head,2.8,1.6,8) size=2x2
    u line (head,3,-2.2,7) (head,5.4,-2.2,7) w=1
    u line (head,3.4,-1.6,7) (head,3.4,-3.4,7) w=1
    u line (head,4.8,-1.6,7) (head,4.8,-3.4,7) w=1`,
  dark: `
    k ball (head,0.6,0,0,4.6,5,4.4) blend=0
    e dot (head,2.4,0.8,8) size=3x2`,
};
const skullJaw = 'o limb (jaw,-1.6,0,0,1.4) (jaw,0,-1.8,0,1.3) (jaw,3,-2.2,0,1.3) blend=0\nk line (jaw,1,-1.2,5) (jaw,4,-1.2,5) w=1';
export const HAIR = {
  short: 'w ball (head,-1.6,2.6,0,4.4,3.8,4.6) blend=0\nw coat on=w len=3 w=1.6 step=2.2 lift=0.3 dir=(-1,-0.4,0)',
  long: 'w ball (head,-1.4,2.6,0,4.6,4,4.7) blend=0\nw limb (head,-2.6,1,0,4.2) (neck,-3.6,0,0,3.8) (chest,-5,1,0,3.4) (chest,-6,-6,0,1.6) blend=1.4\nw coat on=w len=6 w=1.7 step=2.3 lift=0.2 dir=(-0.3,-1,0)',
  wild: 'w ball (head,-2,2.6,0,5,4.4,5) blend=0\nw limb (head,-3,0,0,4.6) (neck,-5,-1,0,4.2) blend=1\nw coat on=w len=7 w=1.8 step=2.2 lift=0.8 dir=(-1,-0.2,0)',
  bun: 'w ball (head,-1.4,2.6,0,4.5,4,4.4) blend=0\nw ball (head,-4,6,0,2.6,2.6,2.6) blend=0\nj limb (head,-2.6,4.8,2,0.7) (head,-5.4,7,2,0.7) blend=0',
};
export const BEARD = {
  full: 'w limb (head,2.4,-3.4,0,2.7) (head,3,-6.4,0,2) blend=1\nw coat on=w len=3.6 w=1.6 step=2 lift=0.3 dir=(0.2,-1,0)\nw limb (head,3.6,-1.7,2,0.9) (head,5,-2,1,0.8) blend=0',
  long: 'w limb (head,2.4,-3.4,0,2.8) (head,4,-8,0,2.8) (head,3.4,-13,0,1.7) (head,3,-16,0,0.6) blend=1\nw coat on=w len=5 w=1.7 step=2.1 lift=0.3 dir=(0.1,-1,0)\nw limb (head,3.6,-1.7,2,1) (head,5.2,-2,1,0.8) blend=0',
  moustache: 'w limb (head,4.6,-1.8,2,0.9) (head,3.8,-4,3,0.8) (head,4,-8,3,0.4) blend=0',
};
const around = (n, from, to) => Array.from({ length: n }, (_, i) => (from + (to - from) * i / (n - 1)) * Math.PI / 180);
export const HAT = {
  // Points standing round a band: `p` what of, `L` how long.
  crown: (p = 'j', L = 5, n = 7, stone = '') => `j shell (head,-0.2,4,0,7,1.3,7) on=sowhkm thick=0.9\n${around(n, 0, 180).map((a) => `${p} limb (head,${n1(-0.2 + Math.cos(a) * 5)},4.6,${n1(Math.sin(a) * 4.8)},1.2) (head,${n1(-0.2 + Math.cos(a) * 5.8)},${n1(4.6 + L * (0.8 + 0.4 * Math.sin(a * 3) ** 2))},${n1(Math.sin(a) * 5.4)},0.4) blend=0`).join('\n')}${stone ? `\n${stone} dot (head,3.6,4,9) size=2x2\n${stone} dot (head,-1,4,9) size=1x1` : ''}`,
  circlet: (g = 'g') => `j shell (head,-0.2,3.4,0,7,0.8,7) on=sow thick=0.8\n${g} dot (head,3.6,3.6,9) size=2x2`,
  // A helm open at the face; `crest` a horse's tail over it.
  helm: (crest = '') => `m ball (head,-0.6,2.8,0,5.4,4.8,5.2) blend=0\nm limb (head,-3.4,0,0,3.8) (head,-3.6,-3,0,3) blend=1\nm limb (head,0.6,0,4,1.4) (head,1.4,-3,3.6,1.2) blend=0\nj limb (head,-5,1.4,2.4,0.9) (head,0,1.9,5.2,0.9) (head,4.8,2.2,1.6,0.9) blend=0\nm limb (head,4.4,3,0,0.9) (head,5,0,0,0.8) blend=0${crest ? `\n${crest} limb (head,3,8,0,1.6) (head,-2,9,0,2) (head,-6.4,6,0,1.8) (head,-8,0,0,1.3) blend=1\n${crest} coat on=${crest} len=4.6 w=1.6 step=1.8 lift=0.6 dir=(-0.8,0.5,0)` : ''}`,
  // One shut, with a slit.
  great: (crest = '') => `m ball (head,-0.2,1.6,0,5.2,5.6,5) blend=0\nm limb (head,1.6,0,0,4.2) (head,2.8,-3.4,0,2.8) blend=1\nh limb (head,0,6.4,0,1.2) (head,4.6,4,0,1.1) (head,5.8,-1,0,1.1) blend=0\nk limb (head,1.4,1,4.4,0.9) (head,5,1,2,0.9) blend=0\ne dot (head,3,1,9) size=2x1\n${[0, 1, 2].map((i) => `k dot (head,${3 + i * 0.9},${-2 - (i % 2)},8) size=1x1`).join('\n')}\nj limb (head,-5,-0.4,1.6,0.8) (head,-0.4,-0.6,4.9,0.8) blend=0${crest ? `\n${crest} limb (head,2,8,0,1.6) (head,-3,9.4,0,2) (head,-8,6,0,1.8) (head,-10,0,0,1.2) blend=1\n${crest} coat on=${crest} len=4.6 w=1.6 step=1.8 lift=0.6 dir=(-0.8,0.4,0)` : ''}`,
  hood: (c = 'c') => `${c} ball (head,-1.4,1.2,0,5.6,6,5.6) blend=1\n${c} limb (head,-3,4.6,0,3.4) (head,-7,5,0,2) (head,-10,2.6,0,0.7) blend=1.6\n${c} limb (head,-1.6,-3,0,5) (neck,-0.6,-2,0,5.4) blend=1.6\n${c} limb (head,-0.4,7,0,1.2) (head,2.6,4.8,2.6,1.2) (head,2.4,0,4,1.2) (head,1,-4,3.6,1.2) blend=0.4\nu line (head,-3,3,8) (head,-4,-3,8) w=1`,
  tricorn: (trim = 'j') => `q ball (head,-0.6,4.6,0,4.8,3.2,4.6) blend=0\nq limb (head,-7.4,7,0,1.2) (head,-4,4.4,4,1.7) (head,1.6,3.4,4.8,1.7) (head,7.6,4.6,0,1.1) blend=0.6\nq limb (head,-7.4,7,0,1.2) (head,-1,8.4,-4,1.4) (head,7.6,4.6,0,1.1) blend=0.6\n${trim} line (head,-7.6,8.2,9) (head,-4,6.2,9) (head,1.6,5.2,9) (head,8,5.6,9) w=1`,
  veil: (c = 'c') => `${c} ball (head,-1.2,1.8,0,5,4.9,5) blend=0\n${c} limb (head,-2.6,0.4,0,4.4) (neck,-4,-2,0,4.4) (chest,-6,-4,0,3.8) (hip,-7,2,0,2.6) blend=1.6\nu line (head,-3,2,8) (chest,-6,2,8) w=1\nu line (head,-5,0,7) (chest,-8,-4,7) w=1\nj limb (head,0.6,6.2,0,0.8) (head,2.6,3.6,3.6,0.8) (head,0.6,-0.6,4.8,0.8) blend=0`,
  antlers: (c = 'o') => [-2.4, 2.4].map((z, i) => { const d = i ? 0 : 3; return `${c} limb (head,${-0.6 + d * 0.4},5,${z},1.3) (head,${-3 + d},10,${z * 1.6},1.1) (head,${-2 + d},16,${z * 2},0.9) (head,${1 + d},20,${z * 2.2},0.4) blend=0.4\n${c} limb (head,${-3 + d},9.6,${z * 1.6},0.9) (head,${1.4 + d},12.4,${z * 1.8},0.4) blend=0\n${c} limb (head,${-2.6 + d},13.4,${z * 1.8},0.8) (head,${-6.4 + d},17.4,${z * 1.8},0.4) blend=0`; }).join('\n'),
};

// Over the shoulders: a pelt or a ruff, of `c`.
export const RUFF = (c = 'r', r = 5) => `${c} ball (chest,-0.6,5,0,${r},2.8,${r + 1}) blend=0\n${c} coat on=${c} len=4.4 w=1.7 step=2 lift=0.4 dir=(0,-1,0)`;
// Weed, hung off it.
export const WEED = 'm coat (chest,-4,3,4,4) (hip,-3,1,5,4) (chest,3,-3,4,3) on=afhp len=7 w=1.4 step=2.3 lift=0.3 dir=(0.1,-1,0)';
// A shield on the far arm, seen from its edge.
export const SHIELD = (c = 'q', h = 9) => `${c} ball (wq,4,2,-2,2.2,${h},${h - 1}) blend=0\nj shell (wq,4,2,-2,3,${h + 1},${h}) on=${c} thick=0.6\nj ball (wq,6.4,2,-2,1.6,2.2,2.2) blend=0`;

// ---------------------------------------------------------------- what's held
// All on the joint `wp`, upright, gripped at its foot.
const shaft = (lo, hi, r = 0.9, c = 't') => `${c} limb (wp,0,${lo},0,${r}) (wp,0,${hi},0,${r}) blend=0`;
export const HELD = {
  sword: (L = 26, w = 2) => `t limb (wp,0,-3,0,0.9) (wp,0,2.4,0,0.9) blend=0\nj ball (wp,0,-4,0,1.4,1.4,1.2) blend=0\nj limb (wp,-4,3.6,0,0.9) (wp,0,2.8,0,1.2) (wp,4,3.6,0,0.9) blend=0.4\ni blade (wp,0,3,0) (wp,0,${n1(L * 0.6)},0) (wp,0,${L},0) w=${w} form=sword dir=(1,0,0)`,
  runes: (L = 26) => [0.28, 0.42, 0.56, 0.7].map((k, i) => `g dot (wp,${i % 2 ? 0.2 : -0.2},${n1(L * k)},4) size=1x2`).join('\n'),
  sabre: (L = 22) => `t limb (wp,0,-3,0,0.9) (wp,0,2,0,0.9) blend=0\nj limb (wp,-2,2.6,0,0.9) (wp,3,2.4,0,0.9) (wp,3.4,-2,0,0.7) (wp,0,-3.4,0,0.7) blend=0\ni blade (wp,0,2.6,0) (wp,1.6,${n1(L * 0.55)},0) (wp,-2,${L},0) w=2.2 form=leaf dir=(1,0,0)`,
  knife: `t limb (wp,0,-2,0,0.9) (wp,0,1.6,0,0.9) blend=0\nj limb (wp,-2,2,0,0.7) (wp,2,2,0,0.7) blend=0\ni blade (wp,0,2,0) (wp,0.4,6.4,0) (wp,0,11,0) w=1.4 form=leaf dir=(1,0,0)`,
  spear: (L = 30) => `${shaft(-15, L - 6)}\nj limb (wp,0,${L - 7},0,1.4) (wp,0,${L - 6},0,1.4) blend=0\ni blade (wp,0,${L - 6},0) (wp,0,${L},0) (wp,0,${L + 6},0) w=2.8 form=leaf dir=(1,0,0)`,
  halberd: (L = 26) => `${shaft(-15, L)}\ni blade (wp,0,${L},0) (wp,0,${L + 4},0) (wp,0,${L + 9},0) w=1.8 form=leaf dir=(1,0,0)\ni box (wp,3,${L - 3},0,3,2.4,0.7) blend=0\ni limb (wp,6,${L + 1},0,0.9) (wp,7.6,${L - 3},0,1) (wp,6,${L - 7},0,0.9) blend=1\ni limb (wp,-1,${L - 3},0,1) (wp,-5,${L - 5},0,0.5) blend=0`,
  harpoon: (L = 30) => `${shaft(-14, L - 8)}\ni limb (wp,0,${L - 8},0,0.9) (wp,0,${L + 4},0,0.6) blend=0\ni blade (wp,0,${L},0) (wp,0,${L + 3},0) (wp,0,${L + 7},0) w=2.6 form=arrow dir=(1,0,0)\no limb (wp,-1.6,-9,0.6,1.2) (wp,1.6,-10,0.6,1.2) blend=0\no limb (wp,-1.6,-11,0.6,1.2) (wp,1.6,-12,0.6,1.2) blend=0`,
  hammer: (c = 'i', S = 1) => `${shaft(-6, 18)}\n${c} box (wp,0,20,0,${n1(6.4 * S)},${n1(3.6 * S)},${n1(3.4 * S)}) blend=0\nj box (wp,${n1(-4.6 * S)},20,0,1,${n1(4.2 * S)},${n1(4 * S)}) blend=0\nj box (wp,${n1(4.6 * S)},20,0,1,${n1(4.2 * S)},${n1(4 * S)}) blend=0`,
  mace: `${shaft(-5, 14)}\ni ball (wp,0,17,0,4,4,4) blend=0\n${around(7, 0, 360).slice(0, 6).map((a) => `i limb (wp,${n1(Math.cos(a) * 3)},${n1(17 + Math.sin(a) * 3)},1,1.2) (wp,${n1(Math.cos(a) * 6.4)},${n1(17 + Math.sin(a) * 6.4)},1,0.4) blend=0`).join('\n')}\nj limb (wp,0,12,0,1.4) (wp,0,13,0,1.4) blend=0`,
  axe: `${shaft(-7, 21)}\ni limb (wp,1,17,0,1.6) (wp,5,17,0,2) blend=0\ni limb (wp,7,23,0,0.9) (wp,8.8,17,0,1.4) (wp,7,11,0,0.9) blend=2\ni limb (wp,-1,17,0,1.4) (wp,-4.4,18,0,0.5) blend=0`,
  pick: `${shaft(-7, 19)}\ni limb (wp,-10,14,0,0.6) (wp,-5,18.6,0,1.4) (wp,0,19.8,0,2) (wp,5,18.6,0,1.4) (wp,10,14,0,0.6) blend=1`,
  staff: (top = '') => `t limb (wp,0.4,-19,0,1) (wp,-0.4,-8,0,1.1) (wp,0.4,4,0,1) (wp,0,16,0,1.1) blend=0.4\n${top}`,
  // On a chain (joints fl0..3) that swings of itself.
  flail: (heads = 1) => `t limb (wp,0,-4,0,1) (wp,0,9,0,1) blend=0\nj limb (wp,0,8,0,1.4) (wp,0,9,0,1.4) blend=0\n${[0, 1, 2].map((i) => `i ball (fl${i},0,-0.6,0,0.9,1.3,0.8) blend=0`).join('\n')}\ni ball (fl3,0,0,0,3.4,3.4,3.4) blend=0\n${around(7, 0, 360).slice(0, 6).map((a) => `i limb (fl3,${n1(Math.cos(a) * 2.4)},${n1(Math.sin(a) * 2.4)},1,1) (fl3,${n1(Math.cos(a) * 5)},${n1(Math.sin(a) * 5)},1,0.4) blend=0`).join('\n')}${heads}`.replace(/\d$/, ''),
  // A lamp hung from the end of whatever it's on (joints fl0..3).
  lamp: (top = 12) => `${shaft(-16, top)}\nt limb (wp,0,${top},0,0.9) (wp,3,${top + 4},0,0.9) (wp,7,${top + 2},0,0.8) blend=0\nj limb (fl0,0,0,0,0.5) (fl1,0,0,0,0.5) blend=0\nj limb (fl1,-1.6,-0.6,0,0.8) (fl1,1.6,-0.6,0,0.8) blend=0\ng ball (fl1,0,-4,0,2.4,2.8,2.2) blend=0\nl ball (fl1,0,-4,1.8,1.3,1.8,1) blend=0\n${[-2.4, 0, 2.4].map((x) => `j limb (fl1,${x},-1,${x ? 0 : 2.4},0.5) (fl1,${x},-7,${x ? 0 : 2.4},0.5) blend=0`).join('\n')}\nj limb (fl1,-2.4,-7.4,0,0.9) (fl1,2.4,-7.4,0,0.9) blend=0`,
};
// The chain for a flail's head or a lamp, from a point on `wp`.
const hung = (x, y, len) => Array.from({ length: 4 }, (_, i) => `fl${i} (${n1(3.4 + x)},${n1(20.6 + y - i * len)},7.4) parent=${i ? `fl${i - 1}` : 'wp'}`);

// ---------------------------------------------------------------- a person
const KINDS = { plate: ['plate', 'plate'], mail: ['plate', 'boot'], coat: ['cloth', 'boot'], robe: ['wide', null], gown: ['cloth', null], bare: ['bare', 'boot'], shroud: ['wide', null] };
export function person(o) {
  const kind = o.body || 'plate';
  const [arm, lg] = KINDS[kind];
  const skirts = kind === 'robe' || kind === 'gown' || kind === 'shroud';
  const far = (s) => (q) => (s === 'l' ? q : FAR[q] || q);
  const f = o.face || 'man';
  const x = o.extra || {};
  const neck = f === 'skull' ? 'o' : f === 'dark' ? 'k' : 's';
  const joints = [...(skirts ? ['rb0 (0,21,0) parent=hip', 'rb1 (-0.4,13,0) parent=rb0', `rb2 (-1,${kind === 'gown' ? 6 : 5},0) parent=rb1`] : []), ...(o.hung ? hung(...o.hung) : []), ...(o.joints || [])];
  const wide = o.build ?? 1;
  return biped({
    scale: 1.85,
    soil: skirts && !o.floats,
    lunge: skirts ? 2.6 : 6,
    hip: [0, 21], chest: [0.6, 31], neck: [1.2, 36.6], head: [2, 41.4], jawAt: [1.4, -2.4],
    arm: { at: [-0.2, 34], z: 6.2 * wide, el: [-1.8, 26.6], ha: [3.4, 20.6] },
    leg: { z: 2.8, knee: [1.8, 11.6], ankle: [-0.2, 2.2] },
    jaws: f === 'skull',
    jawArt: f === 'skull' ? skullJaw : '',
    ...o,
    joints,
    springs: [...(skirts ? ['rb0,rb1,rb2'] : []), ...(o.hung ? ['fl0,fl1,fl2,fl3'] : []), ...(o.springs || [])],
    idle: [...(skirts ? ['wave [rb0] amp=2 phase=0.3'] : []), ...(o.idle || [])],
    walk: [...(skirts ? ['wave [rb0] amp=6 cycles=2 phase=0.3'] : []), ...(o.walk || [])],
    mats: { k: '#1a1420!', d: '#4a3428', j: '#d0a040:metal', o: '#e4dcc4', t: '#5c4030', i: '#b0bccc:metal', p: 'a-0.6', x: 'a-1.3', y: 's-1.3', z: 'b-1.3', s: '#c89870:shine1', l: '#a84848', f: 'a+0.7', h: 'a+0.8', b: '#443840', w: '#403028', ...o.mats },
    legArt: skirts || o.floats ? null : (s, k) => leg[o.legs || lg](s, k, far(s)),
    armArt: (s, k) => sleeve[o.arms || arm](s, k, far(s)) + (x.arms ? `\n${x.arms(s, k, far(s))}` : ''),
    body: `${(BODY[kind])(o)}\n${x.chest || ''}`,
    headArt: `${neck} limb (chest,0.4,4,0,3) (head,-0.4,-2.4,0,2.4) blend=1\n${FACE[f] || f}\n${o.beard ? BEARD[o.beard] : ''}\n${o.hair ? HAIR[o.hair] : ''}\n${o.hat || ''}\n${x.head || ''}`,
    weapon: o.held,
    offhand: o.off,
    back: x.back,
    front: x.front,
    over: x.over,
  });
}
