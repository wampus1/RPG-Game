// The giants and the golems among the masters: hunched, their knuckles near
// the floor, each of something else.
//   (Off pictures of gorillas standing and of quarried stone: the weight's in
// the shoulders, the legs are short, and no two blocks are of a size.)
import { biped } from './rig/biped.mjs';

export const file = 'great_giants';
export const key = 'GREAT_GIANT_ART';
export const about = 'The giants and golems among the masters, every frame of what they do.';

// Letters: a its stone, h the lit faces of it, d the dark in its joints, g
// what glows in it, e its eyes; x, y the far arm and leg of a and h.
function giant(o) {
  const R = o.bulk || 1;
  const far = { a: 'x', h: 'y' };
  const rough = o.rough ?? true;
  const block = (c, at, r, s = '') => `${c} ball (${at},${r.join(',')}) ${s} blend=0`;
  return biped({
    cx: 0,
    scale: 1.75,
    way: 'pound',
    hip: [-4, 22], chest: [2, 38], neck: [9, 46], head: [13, 49], jawAt: [1, -4],
    arm: { at: [1, 43], z: 13, el: [-1, 28], ha: [6, 13] },
    leg: { z: 6, knee: [-1, 13], ankle: [-4, 3] },
    stance: [7, -5],
    stride: 11, lift: 4, lunge: 8, swing: 11, breath: 1,
    ...o,
    mats: { k: '#181420!', x: 'a-1', y: 'h-1', ...o.mats },
    legArt: (s, k) => {
      const c = (q) => (s === 'l' ? q : far[q] || q);
      return `
        d limb (th_${s},5.4) (kn_${s},4.6) (an_${s},4) blend=1
        ${block(c('a'), `th_${s},0.6,-2,${k}`, [7, 7.4, 6])}
        ${block(c('h'), `kn_${s},1,0.4,${k * 1.6}`, [5.6, 4.6, 5.4])}
        ${c('a')} box (an_${s},0.4,2.4,${k},4.8,4.2,5) tilt=(4,0,0) blend=1.6
        ${c('h')} box (an_${s},2.4,-0.6,${k},7.4,2.4,5.4) blend=1.2
        u line (an_${s},5,-2.6,${k * 9}) (an_${s},5,0.6,${k * 9}) w=1
        u line (an_${s},8,-2.6,${k * 9}) (an_${s},8,0,${k * 9}) w=1
        ${o.legs ? o.legs(s, k, c) : ''}`;
    },
    armArt: (s, k) => {
      const c = (q) => (s === 'l' ? q : far[q] || q);
      return `
        d limb (sh_${s},5) (el_${s},4.4) (ha_${s},3.6) blend=1
        ${block(c('a'), `sh_${s},0,0,${k}`, [8 * R, 7.4 * R, 7])}
        ${block(c('a'), `sh_${s},-0.6,-8,${k * 1.4}`, [5.6 * R, 5.6 * R, 5.4])}
        ${block(c('h'), `el_${s},-0.4,0.6,${k * 1.6}`, [4.8 * R, 4.4 * R, 4.8])}
        ${c('a')} limb (el_${s},1.4,-4,${k},${(5.4 * R).toFixed(1)}) (el_${s},4.6,-10,${k},${(6.4 * R).toFixed(1)}) blend=0
        ${c('h')} box (ha_${s},1,-3.6,${k * 1.4},${(5.2 * R).toFixed(1)},4.6,5) tilt=(12,0,0) blend=1.4
        ${c('h')} box (ha_${s},${(5.4 * R).toFixed(1)},-1,${k * 2},2,2.4,3) tilt=(24,0,0) blend=0.6
        ${[-3, 0, 3].map((x) => `u line (ha_${s},${x},-8.2,${k * 9}) (ha_${s},${x + 0.6},-4.6,${k * 9}) w=1`).join('\n')}
        ${o.arms ? o.arms(s, k, c) : ''}`;
    },
    body: `
      d limb (hip,0,0,0,8) (chest,0,-4,0,9) blend=2
      a ball (hip,0,1,0,10,7.4,9.6) blend=0
      h ball (chest,-1,-10,0,10.6,6.6,10) blend=0
      a ball (chest,-1,1,0,${(14 * R).toFixed(1)},${(11.4 * R).toFixed(1)},13) blend=0
      ${rough ? `h ball (chest,5,3,7,6,5.4,5) tilt=(20,0,0) blend=0\nh ball (chest,-8,5,5,6.4,5.4,6) tilt=(-20,0,0) blend=0\na ball (chest,-3,-5,9,5.4,4.4,4) tilt=(10,0,0) blend=0` : ''}
      ${o.trunk || ''}
    `,
    headArt: `
      d limb (chest,6,6,0,6) (neck,5.4) (head,-1,-1,0,4.4) blend=1
      ${o.face}
    `,
  });
}
// A line of what glows in it, along points on a joint.
const seam = (j, pts, c = 'g') => pts.slice(1).map((p, i) => `${c} line (${j},${pts[i].join(',')}) (${j},${p.join(',')}) w=1`).join('\n');
const stoneFace = (extra = '') => `
  a box (head,0,1,0,6.4,5.6,5.6) tilt=(-8,0,0) blend=2
  h box (head,3.4,3.6,0,4.6,1.7,5.8) tilt=(-10,0,0) blend=0.8
  h ball (head,6.6,0,0,1.8,2.2,1.8) blend=0.8
  a box (head,2.2,-4.2,0,5,2.6,5) blend=1.2
  k dot (head,4,1,8) size=4x2
  e dot (head,4.4,1,9) size=3x2
  u line (head,2,-2.4,8) (head,7.6,-2.6,8) w=1
  ${extra}`;

export default [
  giant({
    name: 'marble_colossus',
    about: 'The marble colossus: a hero\'s statue got down off its base, mended in gold.',
    rough: false,
    mats: { a: '#d4ccc4:stone', h: '#ece6da:shine1', d: '#a89c98', g: '#e8b43c:metal', e: '#ffdc60!', w: '#f4eee4', j: '#e8b43c:metal' },
    trunk: `
      h ball (chest,6,3,6,6.4,5.6,6) blend=1.6
      h ball (chest,-6,4,6,5,6.6,5) blend=1.6
      u line (chest,2,-1.4,14) (chest,8,-2.4,14) (chest,11,0,14) w=1
      u line (chest,4,-6,13) (chest,3,-13,13) w=1
      u line (chest,-1,-8.4,13) (chest,7,-8.8,13) w=1
      w cloth (chest,-6,9,9,3) (chest,-1,0,13,4) (chest,4,-9,12,5) (hip,4,-4,10,6) (hip,3,-12,10,7) folds=4
      j ball (chest,-6,8.6,13,2.2,2.2,1.4) blend=0
      ${seam('chest', [[-9, 2, 15], [-6, -1, 15], [-8, -5, 15], [-5, -9, 15]])}
    `,
    arms: (s) => (s === 'l' ? seam('sh_l', [[2, 4, 9], [0, 0, 9], [3, -4, 9]]) : ''),
    face: `
      h ball (head,0,1,0,5.6,6.4,5) blend=2
      h limb (head,3.4,3,0,3) (head,4.4,-3,0,2.6) blend=1.6
      h limb (head,5,2.4,0,1.2) (head,7,-0.4,0,1.2) blend=0.8
      a coat (head,-1.6,3,0,6.4) on=h len=2.6 w=2 step=2.6 form=bump bare=[(head,5,0,0,4.6)]
      u line (head,4.4,-3.4,6) (head,7,-3.2,6) w=1
      k dot (head,3.6,1,6) size=3x2
      e dot (head,4,1,7) size=2x2
      ${[-4.6, -2, 0.6, 3.2].map((x, i) => `j limb (head,${x},${5.4 + (i === 1 || i === 2 ? 1 : 0)},4,1.3) (head,${x + 2.6},${8.4 + (i === 1 || i === 2 ? 0.6 : 0)},4.4,0.5) blend=0`).join('\n')}
      ${seam('head', [[1, 6, 7], [0, 3, 7], [2, 0.4, 7]])}
    `,
  }),
  giant({
    name: 'turquoise_golem',
    about: 'The turquoise golem: red clay and blue stone, a god\'s mask for a face.',
    mats: { a: '#a4502c:stone', h: '#bc6438:stone', d: '#5c2c24', g: '#40dccc!', e: '#a0fff0!', t: '#30b0a8:shine4', j: '#e0a83c:metal', w: '#f0e4cc' },
    trunk: `
      t shell (chest,2,2,0,14,8,14) on=ah thick=0.8 trim=j
      ${[[-4, 2], [1, 3], [6, 2]].map(([x, y]) => `j box (chest,${x},${y},14,1.9,1.9,1) blend=0\nt box (chest,${x},${y},15,0.9,0.9,1) blend=0`).join('\n')}
      j limb (hip,-9,4,6,1.6) (hip,0,4,11,1.6) (hip,9,4,6,1.6) blend=0
      t box (hip,3,-2,10,3,5,1.4) blend=0
      j box (hip,3,-7.6,10,3,1,1.6) blend=0
    `,
    arms: (s, k, c) => `t shell (el_${s},4.4,-8.4,${k},8,2.4,8) on=${c('a')} thick=1 trim=j\n${s === 'l' ? 't box (sh_l,1,1,7,3.4,3.4,1.6) tilt=(45,0,0) blend=0\nj box (sh_l,1,1,8.4,1.6,1.6,1) tilt=(45,0,0) blend=0' : ''}`,
    legs: (s, k, c) => `t shell (kn_${s},1,0,${k},7,1.8,7) on=${c('h')}${c('a')} thick=0.8`,
    face: `
      a box (head,0,1,0,6.6,6.4,5.8) blend=1
      t box (head,3,4.4,0,4.4,1.6,6.2) blend=0
      t box (head,7,0.6,0,1.4,3.4,1.8) blend=0
      j box (head,1.6,-4.6,0,5.4,1.6,5.8) blend=0
      w box (head,5,-3,2,2.4,0.9,3.6) blend=0
      k dot (head,4.4,-3,8) size=1x1
      k dot (head,6.6,-3,8) size=1x1
      k dot (head,3.6,1.2,8) size=4x3
      e dot (head,4,1.2,9) size=3x2
      t ball (head,-1.4,0,5.6,2.4,2.4,1.4) blend=0
      j ball (head,-1.4,0,6.8,1.1,1.1,0.8) blend=0
      ${[[-6, 6, -11, 11], [-4, 7, -7, 15], [-1, 8, -2, 17], [2, 8, 3, 15]].map(([x, y, x2, y2], i) => `${i % 2 ? 't' : 'j'} blade (head,${x},${y},0) (head,${(x + x2) / 2},${(y + y2) / 2},0) (head,${x2},${y2},0) w=3.6 form=leaf`).join('\n')}
    `,
  }),
  giant({
    name: 'deep_golem',
    about: 'The deep golem: black rock, still hot in the cracks.',
    mats: { a: '#443c48:stone', h: '#5c5058:stone', d: '#e0581c:shine4', g: '#ffb040!', e: '#ffe070!', j: '#2c2430:stone' },
    trunk: `
      ${[[-9, 11, -13, 18], [-4, 12, -6, 20], [2, 12, 2, 18]].map(([x, y, x2, y2]) => `j limb (chest,${x},${y},2,3) (chest,${x2},${y2},2,0.8) blend=0`).join('\n')}
      ${seam('chest', [[10, 5, 15], [7, 1, 15], [9, -3, 15], [5, -6, 15]])}
      ${seam('chest', [[-2, 7, 15], [-4, 2, 15], [-1, -1, 15]])}
    `,
    arms: (s) => (s === 'l' ? `${seam('sh_l', [[4, 4, 9], [1, 0, 9], [2, -5, 9]])}\n${seam('el_l', [[2, -3, 9], [5, -7, 9], [3, -10, 9]])}\nj limb (sh_l,-3,5,2,2.6) (sh_l,-6,12,2,0.7) blend=0\nj limb (sh_l,2,6,2,2.2) (sh_l,2,12,2,0.7) blend=0` : ''),
    face: stoneFace('j limb (head,-3,5,0,2.2) (head,-7,10,0,0.7) blend=0\nj limb (head,1,6,0,1.8) (head,0,11,0,0.6) blend=0\ng dot (head,3,-2.6,9) size=1x1\ng dot (head,5.4,-2.6,9) size=1x1\ng dot (head,7,-2.6,9) size=1x1'),
  }),
  giant({
    name: 'rune_golem',
    about: 'The rune golem: standing stones, mossed over, cut with letters that light.',
    mats: { a: '#7c7c78:stone', h: '#949490:stone', d: '#4c4c50', g: '#80f0ff!', e: '#c0ffff!', m: '#588038' },
    trunk: `
      m coat (chest,-8,10,4,7) (chest,3,11,2,6) (chest,-13,3,4,4) on=ah len=4 w=1.5 step=2 lift=0.3 dir=(-0.3,-1,0)
      ${seam('chest', [[4, 6, 15], [4, -2, 15]])}
      ${seam('chest', [[4, 5, 15], [8, 2, 15], [4, 0, 15]])}
      ${seam('chest', [[-6, 0, 15], [-3, 4, 15], [0, 0, 15]])}
    `,
    arms: (s) => (s === 'l' ? `m coat (sh_l,-2,6,3,5) on=ah len=4 w=1.5 step=2 lift=0.3 dir=(-0.2,-1,0)\n${seam('sh_l', [[1, 3, 9], [1, -4, 9]])}\n${seam('sh_l', [[-2, 1, 9], [4, -1, 9]])}\n${seam('el_l', [[2, -5, 9], [6, -8, 9], [3, -10, 9]])}` : ''),
    legs: (s) => (s === 'l' ? 'm coat (kn_l,-2,3,3,3.4) on=ah len=3 w=1.4 step=2 lift=0.3 dir=(-0.2,-1,0)' : ''),
    face: stoneFace(`m coat (head,-2,6,0,5) on=ah len=4 w=1.5 step=2 lift=0.4 dir=(-0.5,-1,0)\n${seam('head', [[-3, 3, 8], [-1, -1, 8], [-4, -3, 8]])}`),
  }),
  giant({
    name: 'storm_giant',
    about: 'The storm giant: grey as rain, a cloud for a beard, lightning under the skin.',
    rough: false,
    mats: { a: '#64788c:shine1', h: '#7890a4:shine1', d: '#48586c', g: '#f0f8ff!', e: '#f8ffff!', w: '#d4e0ec', q: '#a8bccc', l: '#4c3c3c:shine1', j: '#c8a048:metal', f: '#5c4c54' },
    trunk: `
      h ball (chest,6,2,7,6.6,5.6,6) blend=2
      h ball (chest,-6,4,6,5,6.6,5) blend=2
      u line (chest,1,-3,15) (chest,8,-3.6,15) (chest,12,-1,15) w=1
      u line (chest,3,-7,13) (chest,2,-14,13) w=1
      l limb (hip,-9,3.4,6,2.4) (hip,0,3,11,2.4) (hip,9,3.4,6,2.4) blend=0
      j ball (hip,4,3,12.6,3.2,3.2,1.6) blend=0
      f coat (hip,0,-2,0,12) on=ad len=9 w=2 step=2.2 lift=0.2 dir=(0,-1,0)
      ${seam('chest', [[-10, 7, 15], [-6, 3, 15], [-9, 1, 15], [-4, -5, 15]])}
    `,
    arms: (s, k, c) => `j shell (el_${s},3.4,-7.4,${k},9,3,8.4) on=${c('a')} thick=0.8\n${s === 'l' ? seam('sh_l', [[3, 4, 9], [0, 0, 9], [3, -2, 9], [0, -8, 9]]) : ''}`,
    face: `
      a ball (head,0,1,0,5.8,6,5.4) blend=2
      a limb (head,4,2.6,0,2.4) (head,7.4,-0.4,0,1.8) blend=1
      h limb (head,1,3.6,3,1.6) (head,6,3,2.6,1.4) blend=0
      k dot (head,3.8,1.2,7) size=3x2
      e dot (head,4.2,1.2,8) size=2x2
      w limb (head,2,-3.4,2,3.4) (head,5,-8,2,4.4) (head,3,-15,2,3.6) (head,0,-20,1,1.2) blend=1
      w coat on=w len=6 w=2 step=2.4 lift=0.5 dir=(0.2,-1,0)
      q coat (head,-4,3,0,5) on=a len=8 w=2 step=2.4 lift=0.5 dir=(-1,-0.3,0)
      w limb (head,3,-2,3,1.3) (head,8,-3,3,1) blend=0
    `,
  }),
  giant({
    name: 'hill_sleeper',
    about: 'The hill sleeper: a hill that lay there till it was built on, trees and all.',
    mats: { a: '#6c6044:stone', h: '#847450:stone', d: '#4c4030', g: '#c8a0ff!', e: '#e0c8ff!', m: '#4c7c2c', n: '#64983c', t: '#5c3c28', f: '#386c30', q: '#88847c:stone' },
    trunk: `
      m ball (chest,-7,9,0,14,9,13) blend=2
      m coat (chest,-7,9,0,16) on=ma len=4.4 w=1.6 step=2.1 lift=0.4 dir=(-0.3,-1,0)
      n coat (chest,-5,16,0,8) on=m len=3.6 w=1.5 step=2.2 lift=0.7 dir=(-0.1,1,0)
      ${[[-13, 14, 9, 5], [-4, 18, 11, 5.4], [-19, 9, 6, 3.6]].map(([x, y, h, r]) => `t limb (chest,${x},${y},2,1.5) (chest,${x - 0.6},${y + h},2,1) blend=0\n${[[0, h - 2, r], [-0.4, h + 2.4, r * 0.76], [-0.4, h + 6, r * 0.46]].map(([dx, dy, q]) => `f ball (chest,${x + dx},${y + dy},2,${q},${(q * 0.8).toFixed(1)},${q}) blend=0.6`).join('\n')}\nf coat (chest,${x},${y + h + 1},2,${r + 3}) on=f len=2.6 w=1.6 step=2 lift=0.3 dir=(0,-1,0)`).join('\n')}
      q box (chest,4,14.6,4,1.6,3.6,1.4) tilt=(8,0,0) blend=0
      q box (chest,8.4,12.4,4,1.4,2.8,1.4) tilt=(-10,0,0) blend=0
      ${seam('chest', [[6, 3, 15], [2, 0, 15], [6, -3, 15]])}
    `,
    arms: (s) => `m coat (sh_${s},-1,3,${s === 'l' ? 4 : -4},7) (el_${s},2,-4,${s === 'l' ? 4 : -4},4.6) on=${s === 'l' ? 'ah' : 'xy'} len=4.6 w=1.6 step=2.2 lift=0.3 dir=(-0.3,-1,0)`,
    legs: (s) => (s === 'l' ? 'm coat (th_l,-2,1,3,6) on=ah len=4 w=1.6 step=2.2 lift=0.3 dir=(-0.2,-1,0)' : ''),
    face: stoneFace('m coat (head,-2,6,0,5.4) on=ah len=4 w=1.6 step=2 lift=0.4 dir=(-0.6,-1,0)\nm coat (head,3,-7,2,4) on=a len=7 w=1.6 step=1.9 lift=0.3 dir=(0,-1,0)'),
  }),
  giant({
    name: 'slag_titan',
    looks: { lode: { c: '#a0e8ff!', d: '#4c84e8:shine5', g: '#90d0ff!' } },
    about: 'The slag titan: what the kilns threw out, crusted on itself, a lodestone at the heart.',
    bulk: 1.06,
    mats: { a: '#503c3c:stone', h: '#6c4c44:stone', d: '#ec6420:shine5', g: '#ffc850!', e: '#fff0a0!', j: '#382c34:stone', c: '#4c9cf0:shine4', q: '#a8583c' },
    trunk: `
      d ball (chest,7,0,9,5.4,6,5) blend=0
      j limb (chest,2,5,13,1.7) (chest,8,7,12,1.7) (chest,13,2,10,1.7) (chest,11,-5,10,1.7) (chest,4,-6,13,1.7) (chest,2,0,14,1.7) (chest,2,5,13,1.7) blend=0
      c ball (chest,7,0,12,2.8,3.4,2.4) blend=0
      j coat (chest,-6,4,0,13) on=a len=4 w=3 step=4.4 form=bump
      ${[[-12, 9, -18, 15], [-7, 11, -10, 20], [-1, 12, -2, 18]].map(([x, y, x2, y2]) => `j limb (chest,${x},${y},1,3.4) (chest,${x2},${y2},1,1) blend=0\nq limb (chest,${(x * 0.3 + x2 * 0.7).toFixed(1)},${(y * 0.3 + y2 * 0.7).toFixed(1)},1,1.9) (chest,${x2},${y2},1,1.1) blend=0`).join('\n')}
      ${seam('chest', [[-4, 6, 16], [-7, 2, 16], [-4, -2, 16], [-7, -7, 16]])}
    `,
    arms: (s) => (s === 'l' ? `j coat (sh_l,0,2,3,7) (el_l,4,-9,3,6) on=ah len=3 w=2.6 step=4.4 form=bump\n${seam('sh_l', [[4, 5, 10], [1, 1, 10], [3, -5, 10]])}\n${seam('el_l', [[1, -3, 9], [5, -6, 9], [3, -11, 9]])}` : ''),
    face: stoneFace('j limb (head,-3,5,0,2.4) (head,-8,8,0,1) blend=0\ng line (head,3,-3,9) (head,7,-3.4,9) w=1'),
  }),
  giant({
    name: 'coral_colossus', drop: ['behind', 'front'],
    about: 'The coral colossus: a reef that stood up, with the reef still living on it.',
    mats: { a: '#4c7078:stone', h: '#648c90:stone', d: '#30484c', g: '#80ffe8!', e: '#fff0a0!', c: '#e86c74:shine2', p: '#f0a050', q: '#a868b8:shine2', w: '#f4e4d0', m: '#3c7850' },
    trunk: `
      c branch (chest,-9,9,3,2.4) (chest,-13,17,3,1.8) (chest,-14,25,3,1.1) n=4 len=9 dir=(-0.4,1,0)
      c branch (chest,-2,11,-2,2.2) (chest,-2,19,-2,1.6) (chest,-4,26,-2,1) n=3 len=8 dir=(0.4,1,0)
      q ball (chest,-6,10,8,4,3.4,3.4) blend=0
      p coat (chest,-6,12,9,3.4) on=q len=3 w=1.2 step=1.7 lift=0.9 dir=(0,1,0.3)
      ${[[4, 6, 13], [8, 2, 12], [2, -3, 14], [-9, -2, 12]].map(([x, y, z], i) => `${i % 2 ? 'p' : 'c'} ball (chest,${x},${y},${z},2.4,2.4,1.6) blend=0\nw ball (chest,${x},${y},${z + 1.4},1.1,1.1,0.8) blend=0`).join('\n')}
      m coat (chest,-10,-6,6,5) (hip,-6,3,7,5) on=ah len=7 w=1.5 step=2.2 lift=0.3 dir=(0.2,-1,0)
    `,
    arms: (s) => (s === 'l' ? 'c branch (sh_l,-1,5,3,2) (sh_l,0,12,3,1.4) (sh_l,-1,18,3,0.9) n=3 len=6 dir=(0.3,1,0)\nq ball (el_l,3,-6,7,2.4,2.4,1.6) blend=0\nw ball (el_l,3,-6,8.4,1.1,1.1,0.8) blend=0\nm coat (el_l,-2,-1,3,4) on=ah len=6 w=1.5 step=2.2 lift=0.3 dir=(0,-1,0)' : 'm coat (el_r,0,-2,-3,4) on=xy len=6 w=1.5 step=2.2 dir=(0,-1,0)'),
    face: stoneFace('c branch (head,-2,5,2,1.6) (head,-4,11,2,1) n=3 len=5 dir=(-0.4,1,0)\np coat (head,2,-6,3,3) on=a len=6 w=1.4 step=1.9 lift=0.3 dir=(0.1,-1,0)\nw ball (head,-3,1,5.6,1.7,1.7,1.2) blend=0'),
  }),
  giant({
    name: 'bellows_golem',
    about: 'The bellows golem: a boiler on legs, a fire behind bars, a bellows to its back.',
    rough: false,
    mats: { a: '#5c6474:metal', h: '#7c8494:metal', d: '#3c3c48:metal', g: '#ffb040!', e: '#ffdc60!', j: '#b87c40:metal', r: '#f06020:shine4', l: '#7c4c34:shine1', q: '#4c3028:shine0' },
    trunk: `
      a ball (chest,1,-3,0,14,14,13) blend=0
      ${[8, 0, -9].map((y) => `j limb (chest,-12,${y},4,1.3) (chest,1,${y},13.4,1.3) (chest,14,${y},4,1.3) blend=0`).join('\n')}
      k box (chest,7,-4.6,11,5,3.4,2) blend=0
      r box (chest,7,-5.4,12,4.4,2.4,1.4) blend=0
      g dot (chest,5,-5,15) size=2x3
      g dot (chest,9,-6,15) size=2x2
      ${[3, 5.6, 8.2, 10.8].map((x) => `d limb (chest,${x},-1,14,0.6) (chest,${x},-8,14,0.6) blend=0`).join('\n')}
      ${[0, 1, 2, 3, 4].map((i) => `h ball (chest,${-9 + i * 4.6},4,${(13 - Math.abs(i - 2) * 1.6).toFixed(1)},0.9,0.9,0.9) blend=0`).join('\n')}
      ${[0, 1, 2, 3].map((i) => `${i % 2 ? 'q' : 'l'} ball (chest,${-14 - i * 2.6},${1 - i * 0.6},0,1.7,${8.6 - i * 0.8},8) blend=0`).join('\n')}
      j limb (chest,-25,-2,0,1.4) (chest,-30,-4,0,1.4) blend=0
      d limb (chest,-7,9,3,2.8) (chest,-8,21,3,2.8) blend=0
      j limb (chest,-8,20,3,3.3) (chest,-8,21.4,3,3.3) blend=0
      d limb (chest,0,10,-4,2.6) (chest,0,19,-4,2.6) blend=0
      j limb (chest,0,18,-4,3.1) (chest,0,19.4,-4,3.1) blend=0
    `,
    arms: (s, k, c) => `j shell (el_${s},2.4,-5,${k},9,1.2,8.4) on=${c('a')} thick=0.8\nj shell (el_${s},4.6,-10.6,${k},9,1.2,8.4) on=${c('a')} thick=0.8\nh ball (sh_${s},0,0,${k * 7.4},2.4,2.4,1.4) blend=0`,
    face: `
      a ball (head,0,0.6,0,6,5.4,5.6) blend=0
      j limb (head,-5,2.6,4,1) (head,0,3,5.8,1) (head,6,2.6,3,1) blend=0
      a box (head,4,-3.6,0,4,2.4,4.6) blend=0
      ${[2, 4.4, 6.8].map((x) => `k line (head,${x},-2.4,7) (head,${x},-5,7) w=1`).join('\n')}
      k ball (head,4,1,4.6,2.4,2.2,1.4) blend=0
      e ball (head,4.4,1,5.8,1.5,1.4,0.8) blend=0
      d limb (head,-1,5,0,1.4) (head,-1,9,0,1.4) blend=0
      j ball (head,-1,10,0,2,1.2,2) blend=0
    `,
  }),
  giant({
    name: 'spore_colossus',
    about: 'The spore colossus: a spotted cap over a body of pale stalk, gills and roots.',
    rough: false,
    mats: { a: '#c8b494:shine0', h: '#dcccac:shine0', d: '#7c6850', g: '#c0ff80!', e: '#d8ff80!', q: '#a43c40:shine2', o: '#f4e8d0', m: '#8c7458', r: '#6c4c40' },
    trunk: `
      ${[-9, -5, -1, 3, 7].map((x) => `u line (chest,${x},7,15) (hip,${(x * 0.8).toFixed(1)},2,14) w=1`).join('\n')}
      m coat (hip,0,1,0,11) on=ahd len=11 w=2 step=2.6 lift=0.2 dir=(0,-1,0)
      ${[[-10, 4, 9], [-6, -6, 13], [8, -8, 12]].map(([x, y, z]) => `o limb (chest,${x},${y},${z},1) (chest,${x - 1},${y + 4},${z},0.9) blend=0\nq ball (chest,${x - 1},${y + 5},${z},3,1.9,2.4) blend=0`).join('\n')}
    `,
    face: `
      a ball (head,0,0,0,6,6,5.6) blend=2
      k ball (head,3.4,0.6,4.4,1.7,1.7,1.2) blend=0
      e dot (head,3.6,0.6,8) size=2x2
      k limb (head,3,-3,5,0.7) (head,6,-2.6,3,0.7) blend=0
      r ball (head,-3,5.4,0,14,3,12) blend=0
      ${[-14, -11, -8, -5, -2, 1, 4, 7].map((x) => `u line (head,${x},4.6,13) (head,${(x * 0.9).toFixed(1)},2.8,13) w=1`).join('\n')}
      q ball (head,-3,10,0,17,8.6,14) blend=0
      q ball (head,-3,6.6,0,17.4,2.4,14.4) blend=0
      ${[[4, 13, 11, 3], [-6, 15, 9, 3.4], [-14, 9, 9, 2.4], [9, 9, 10, 2.2], [-3, 9, 13, 2.2]].map(([x, y, z, r]) => `o ball (head,${x},${y},${z},${r},${(r * 0.8).toFixed(1)},1.2) blend=0`).join('\n')}
    `,
  }),
  giant({
    name: 'hollow_oak',
    about: 'The hollow oak: an old oak that walks, a light deep in the face of it.',
    rough: false, scale: 1.65,
    mats: { a: '#5c4434:stone', h: '#745840:stone', d: '#3c2c28', g: '#ffc860!', e: '#ffe090!', f: '#4c8c3c', n: '#68a848', m: '#3c5c2c', o: '#c8a878' },
    looks: { season0: { f: '#e898b8', n: '#f8c0d4' }, season2: { f: '#c05c24', n: '#e89030' }, season3: { f: '#c0d0e0', n: '#eef4fc' } },
    trunk: `
      a limb (hip,0,-4,0,9) (chest,-1,0,0,11) (chest,1,8,0,9) blend=3
      ${[[-9, 6, -7, -12], [-5, 8, -4, -14], [-1, 7, 0, -14], [9, -4, 6, -14]].map(([x, y, x2, y2]) => `u line (chest,${x},${y},15) (chest,${x2},${y2},15) w=1`).join('\n')}
      k ball (chest,5,-8,11,3,4,2) blend=0
      g ball (chest,5.4,-9,12,1.6,2.2,1.4) blend=0
      o ball (chest,-6,-2,11.6,2.4,2.4,1) blend=0
      u ball (chest,-6,-2,12.6,1.2,1.2,0.6) blend=0
      m coat (hip,-7,2,5,5) on=ah len=4 w=1.5 step=2.2 lift=0.3 dir=(0,-1,0)
    `,
    arms: (s, k, c) => `${c('h')} limb (el_${s},-1,1,${k},2) (el_${s},-6,6,${k},1.3) (el_${s},-9,5,${k},0.5) blend=0\nf ball (el_${s},-8,7,${k},4,3.4,3.6) blend=0\nn coat (el_${s},-8,7,${k},4.6) on=f len=3 w=2 step=2.6 form=plate lift=0.5 dir=(0,-1,0)`,
    face: `
      a limb (chest,4,6,0,9) (head,-1,0,0,7.6) blend=3
      k ball (head,3,1,5.6,2.4,1.9,1.6) blend=0
      e ball (head,3.4,1,6.8,1.3,1.2,0.8) blend=0
      h limb (head,0,3.8,6,1.2) (head,6.4,3,4,1.3) blend=0.6
      h limb (head,5,1.4,2,1.6) (head,9,-1.4,2,1.3) blend=1
      k limb (head,1.6,-4,6,1.5) (head,6,-4.6,4.4,1.5) blend=0.6
      g limb (head,2.4,-4.2,7,0.7) (head,5.4,-4.6,5.8,0.7) blend=0
      ${[[-4, 5, -11, 13], [1, 6, -1, 15], [4, 5, 10, 12]].map(([x, y, x2, y2]) => `h limb (head,${x},${y},0,2.8) (head,${x2},${y2},0,1.5) blend=1`).join('\n')}
      ${[[-15, 13, 7, 6, -3], [10, 14, 6.4, 5.4, -3], [-3, 19, 9.6, 7, -3], [-10, 16, 7, 6, 3], [4, 16, 7, 5.6, 3], [-3, 12.6, 6, 4.4, 6]].map(([x, y, r, q, z]) => `f ball (head,${x},${y},${z},${r},${q},${r}) blend=1`).join('\n')}
      n coat (head,-3,15,3,17) on=f len=3.4 w=2.4 step=3 form=plate lift=0.5 dir=(0,-1,0)
    `,
  }),
  giant({
    name: 'prime',
    about: 'The Prime: the foundry\'s engine of war, violet stone over a core of fire.',
    rough: false, bulk: 1.1, scale: 1.7,
    joints: ['fsa (-3,62,10) parent=chest', 'fsb (-10,66,-6) parent=chest'],
    idle: ['wave [fsa,fsb] amp=5 move=(0,2,0) lag=0.4'],
    walk: ['wave [fsa,fsb] amp=6 move=(0,2.4,0) lag=0.4'],
    mats: { a: '#54406c:metal', h: '#7c60a0:metal', d: '#30243c', g: '#70e8ff!', e: '#ffc850!', r: '#ff7828:shine5', q: '#3c2c50:metal', j: '#9c80c0:metal' },
    trunk: `
      j shell (chest,0,8,0,18,1.4,18) on=ah thick=1
      q ball (chest,6,-2,11,6,6,3) blend=0
      r ball (chest,7,-2,13,4.4,4.4,2) blend=0
      e ball (chest,7.6,-2,14.4,2.2,2.2,1) blend=0
      ${[[-9, 3], [-7, -4]].map(([x, y]) => `g line (chest,${x},${y},16) (chest,${x + 5},${y - 1},16) w=1`).join('\n')}
      g line (chest,-9,3,16) (chest,-11,-4,16) w=1
      r shell (hip,0,6,0,12,1.4,12) on=ahd thick=0.6
      j shell (hip,0,-1,0,14,1.4,14) on=ah thick=1
    `,
    over: ['a', 'b'].map((s) => `h box (fs${s},0,0,0,6,4,5) tilt=(${s === 'a' ? 14 : -10},0,0) blend=0\nj box (fs${s},0,3.4,0,4.4,1.4,4) tilt=(${s === 'a' ? 14 : -10},0,0) blend=0\ng line (fs${s},-3,0,8) (fs${s},3,1,8) w=1`).join('\n'),
    arms: (s, k, c) => `q shell (el_${s},2,-3.4,${k},9,1.7,9) on=${c('a')} thick=1\n${c('h')} box (ha_${s},1.4,-4,${k * 1.4},8,6.6,6.6) tilt=(10,0,0) blend=0\nj box (ha_${s},1.4,1.6,${k * 1.4},8.4,1.2,7) tilt=(10,0,0) blend=0\n${s === 'l' ? 'g line (ha_l,-3,-4,11) (ha_l,6,-5,11) w=1\ng line (sh_l,-2,3,10) (sh_l,2,-3,10) w=1' : ''}`,
    face: `
      a box (head,0,1,0,6.4,5.8,5.8) tilt=(-8,0,0) blend=1
      h box (head,2.6,4.4,0,5,1.7,6) tilt=(-12,0,0) blend=0
      h limb (head,-3,6,0,2.6) (head,-9,11,0,0.7) blend=0
      h limb (head,1,6,0,2.4) (head,-1,13,0,0.6) blend=0
      k box (head,3.6,1.4,5,4,1.3,1) blend=0
      e limb (head,1.4,1.4,6,0.9) (head,6.4,1.2,4,0.9) blend=0
      h box (head,3.4,-3.6,0,4.4,2.4,5) blend=0.6
      ${[1.6, 3.8, 6].map((x) => `k line (head,${x},-2.4,7) (head,${x},-5,7) w=1`).join('\n')}
    `,
  }),
];
