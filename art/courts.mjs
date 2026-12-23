// Kings, queens and those that served them, of the barrows, the mine, the
// crypt, the raiders' hold and the kiln-towns. (See art/rig/wardrobe.mjs for
// what each word of them means.)
import { person, HAT, HELD } from './rig/wardrobe.mjs';

export const file = 'great_courts';
export const key = 'GREAT_COURT_ART';
export const about = 'The old places\' lords and those that served them, every frame of what they do.';

export default [
  person({
    name: 'barrow_king',
    about: 'The barrow king: a skull in a crown of ice, in the war-gear he was buried in.',
    face: 'skull', hat: HAT.crown('l', 6, 7, 'g'), way: 'slash',
    mats: { a: '#444c5c:metal', h: '#64748c:metal', p: '#2c4454', b: '#343440', c: '#20505c', r: '#5c2c3c', j: '#b08c40:metal', e: '#80f0ff!', g: '#a0f4ff!', i: '#94b4d0:metal', l: '#b4e4f4:shine4', w: '#c8d4dc' },
    cape: { w: 7.4, trim: 'r', rags: true },
    held: `${HELD.sword(30, 2.4)}\n${HELD.runes(30)}`,
    extra: { chest: 'g dot (chest,3,1.6,9) size=2x2\nl spikes (chest,-3,6,4,3) (chest,-6,4,4,3) step=2 dir=(-0.5,1,0)' },
  }),
  person({
    name: 'mound_witch',
    about: 'The mound witch: bent over a horse\'s skull on a staff, moss on her rags.',
    body: 'robe', arms: 'claw', hair: 'wild', way: 'cast', tip: [0, 20],
    chest: [4, 29], neck: [7, 33], head: [10, 36.6], arm: { at: [4.4, 32], z: 5.6, el: [3, 24.6], ha: [9, 20] },
    face: `
      s ball (head,-0.2,1,0,4.2,4.4,4) blend=1.2
      s limb (head,1,-2,0,2.4) (head,3.6,-4,0,1.3) blend=1
      s limb (head,3.6,1,0,1.1) (head,6.4,-0.4,0,1.1) (head,7,-2.4,0,0.7) blend=0.6
      u line (head,1.8,2.6,7) (head,4.4,1.8,7) w=1
      u line (head,2.6,-2.8,7) (head,5,-3,7) w=1
      k dot (head,2.4,1,7) size=3x2
      e dot (head,2.8,1,8) size=2x2`,
    mats: { a: '#443c30', f: '#54503c', s: '#8c9c74:shine1', w: '#5c5850', e: '#c0ff80!', g: '#b0ff80!', j: '#5c8038', l: '#e0d8b8', d: '#40302a', m: '#5c8438', t: '#58422c' },
    held: HELD.staff(`
      o ball (wp,1,18,0,3.4,3.6,2.8) blend=0
      o limb (wp,3,17.4,0,2.5) (wp,9.4,13.6,0,1.7) blend=1
      k ball (wp,2.6,18.6,2.4,1.3,1.4,1.2) blend=0
      g dot (wp,2.6,18.6,6) size=2x2
      k dot (wp,9.4,14.2,4) size=1x1
      u line (wp,5,14.6,5) (wp,9.4,12.8,5) w=1
      w coat (wp,-1,20,0,3) on=o len=6 w=1.5 step=1.9 lift=0.4 dir=(-1,-0.6,0)`),
    extra: { chest: 'm coat (chest,-3,4,3,5) (chest,-5,-2,3,4) (rb1,-5,0,4,4) on=a len=4 w=1.5 step=2.2 lift=0.4 dir=(-0.4,-1,0)\na ball (chest,-4,3,0,5.4,5,5.6) blend=2' },
  }),
  person({
    name: 'foreman',
    about: 'Foreman Gask: a skull under a brass lamp, arms like hams, the great pick.',
    body: 'bare', face: 'skull', build: 1.15,
    mats: { s: '#94866c:shine1', b: '#40342c', p: '#5c4030', d: '#4c3424', j: '#c89c3c:metal', e: '#ffd060!', g: '#fff0a0!', m: '#b88c3c:metal', i: '#8c90a0:metal', a: '#6c4c34', o: '#d8d0b8' },
    hat: 'm ball (head,-0.6,3.6,0,5.2,4,5) blend=0\nm limb (head,-6,2.4,0,1) (head,0,2.6,5.4,1.1) (head,6.4,2.8,0,1) blend=0.6\nj ball (head,5,5,0,2.2,2.2,2.2) blend=0\ng ball (head,6.4,5,0.4,1.5,1.6,1.6) blend=0',
    held: HELD.pick, tip: [8, 16],
    extra: { chest: 'a limb (chest,3.4,2,0,4) (chest,4,-4,0,4) (hip,3.4,0,0,4.6) (hip,3,-9,0,4.6) blend=1\nd limb (chest,2,5.4,4,0.9) (chest,-3,6,3,0.9) (chest,-6,0,4,0.9) blend=0\nu line (hip,2,-3,9) (hip,6,-3,9) w=1' },
  }),
  person({
    name: 'priest',
    about: 'The drowned priest: grey-green and dripping, the reliquary on its chain.',
    body: 'robe', way: 'slash', hung: [0, 9, 3], hat: HAT.hood('a'),
    face: `
      s ball (head,0.4,0.6,0,4.2,4.6,4) blend=1
      s limb (head,1.4,-2.4,0,2.8) (head,3,-3,0,2) blend=1
      s limb (head,4,0.6,0,0.9) (head,5,-0.8,0,1) blend=0.6
      u line (head,3,-2.6,7) (head,5,-3.2,7) w=1
      k dot (head,2.6,0.8,7) size=3x2
      e dot (head,2.9,0.7,8) size=2x2`,
    mats: { a: '#28505c', f: '#38646c', s: '#84a08c:shine2', j: '#c8a040:metal', e: '#a0ffe0!', d: '#5c4c30', m: '#386048', i: '#c8a44c:metal', g: '#90f0ff!' },
    held: HELD.flail().replace(/i ball \(fl3[^\n]*\n[\s\S]*$/, 'j box (fl3,0,0,0,3.2,3.6,3) blend=0\nk box (fl3,0,0,2.4,1.8,2.2,1) blend=0\ng dot (fl3,0,0,6) size=2x3\nj limb (fl3,-3,4,0,1) (fl3,0,6,0,1) (fl3,3,4,0,1) blend=0'),
    extra: { chest: 'm coat (chest,-4,3,4,4) (rb1,-3,2,5,4) (chest,3,-3,4,3) on=af len=7 w=1.4 step=2.2 lift=0.3 dir=(0.1,-1,0)\nj limb (chest,1,4,5,0.8) (chest,3,-3,6,0.8) (chest,4,3,4,0.8) blend=0' },
  }),
  person({
    name: 'hollow_saint', drop: ['fx'],
    about: 'The hollow saint: white and violet, and where her face was, light.',
    body: 'gown', way: 'cast', tip: [0, 20], hat: HAT.veil('c'),
    face: 'g ball (head,0.6,0.4,0,4,4.6,3.8) blend=0\nl ball (head,1.4,0.4,2,2.6,3.4,2.6) blend=0',
    mats: { a: '#c8c0d4', f: '#ece6f0', c: '#8468b8', j: '#e0b84c:metal', g: '#d8b8ff!', l: '#fffaff!', s: '#d8d0e4', d: '#7058a8', t: '#c8a048:metal' },
    held: HELD.staff(`j ball (wp,0,19,0,3.4,3.4,1.4) blend=0\ng ball (wp,0,19,1.2,1.9,1.9,1) blend=0\n${Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return `j limb (wp,${(Math.cos(a) * 3).toFixed(1)},${(19 + Math.sin(a) * 3).toFixed(1)},0,0.9) (wp,${(Math.cos(a) * 6.6).toFixed(1)},${(19 + Math.sin(a) * 6.6).toFixed(1)},0,0.4) blend=0`; }).join('\n')}`),
    extra: { head: 'j limb (head,-9,2,-3,0.7) (head,-7,8.4,-3,0.7) (head,-1,11,-3,0.7) (head,5,8.4,-3,0.7) (head,7.4,2,-3,0.7) blend=0\ng dot (head,-7,8.4,4) size=1x1\ng dot (head,5,8.4,4) size=1x1' },
  }),
  person({
    name: 'warlord',
    about: 'The bandit warlord: a bull of a man, black-bearded, in dead men\'s plate.',
    build: 1.2, beard: 'full', way: 'slash',
    mats: { a: '#5c5058:metal', h: '#807478:metal', p: '#8c2c2c', b: '#443438', c: '#8c2828', j: '#c89c40:metal', w: '#282028', m: '#6c6468:metal', i: '#8c8c9c:metal', s: '#b0805c:shine1', e: '#f0e8d0!' },
    cape: { w: 8, rags: true },
    hat: `${HAT.helm()}\no limb (head,0,7,0,1.4) (head,0,13,0,0.4) blend=0\no limb (head,-4,4,3.6,1.6) (head,-6,9,5,1.1) (head,-4,13,5,0.4) blend=0`,
    held: HELD.hammer('i', 1.1), tip: [0, 20],
    extra: { chest: 'p limb (chest,4.4,3,1.4,3.4) (chest,4.6,-4,1.4,3.4) (hip,4,0,1,3.4) blend=1\no spikes (chest,-2,6.6,5,3) (chest,-6,4,5,3) step=2.4 dir=(-0.4,1,0.2)' },
  }),
  person({
    name: 'twins',
    about: 'Rook, the bigger twin: plate, a red crest, a shield like a door.',
    build: 1.15, hat: HAT.great('r'), face: 'dark',
    mats: { a: '#50505c:metal', h: '#70707c:metal', p: '#4c4048', b: '#3c3438', m: '#646470:metal', r: '#b02c2c', j: '#9c3030', i: '#9ca0b0:metal', e: '#ffe0a0!', q: '#7c2828', l: '#a8a8b8:metal' },
    held: HELD.hammer('i', 0.9), tip: [0, 20],
    extra: { over: 'q box (wq,4,3,-2,2,10,7) blend=0\nl box (wq,5,3,-2,1.6,11,1.4) blend=0\nl ball (wq,6.4,4,-2,1.8,2.6,2.6) blend=0' },
  }),
  person({
    name: 'twin_b',
    about: 'Wren, the lesser twin and the quicker: a red bandana, a knife in either hand.',
    body: 'coat', arms: 'bare', hair: 'short', way: 'thrust', short: true, lunge: 9,
    mats: { a: '#34303c', f: '#54404c', b: '#2c2830', s: '#b88460:shine1', w: '#40281c', r: '#b03030', j: '#b4b8c4:metal', d: '#4c3424', i: '#d0d8e8:metal', e: '#f8f0e0!' },
    held: HELD.knife, tip: [0, 10],
    off: HELD.knife.replaceAll('(wp,', '(wq,'),
    extra: {
      head: 'r shell (head,-0.2,3.4,0,7,1.6,7) on=sw thick=0.9\nr limb (head,-5,3,1,1.4) (head,-9,1,2,1.2) (head,-13,-3,2,0.5) blend=0.6\nr limb (head,2,-2.4,0,3.2) (head,3.4,-4,0,2.4) blend=0.6',
      chest: 'r shell (hip,0,2,0,9,1.9,9) on=af thick=1\nr limb (hip,-4,1,5,1.6) (hip,-6,-6,6,1.6) (hip,-6,-11,6,0.6) blend=0.6',
    },
  }),
  person({
    name: 'poisoner',
    about: 'Mother Nettle: hooded in green, vials across her, two wet knives.',
    body: 'gown', way: 'thrust', short: true, hat: HAT.hood('c'), face: 'lady', arms: 'cloth',
    mats: { a: '#48602c', f: '#5c7838', c: '#34482a', s: '#b0a078:shine1', d: '#4c3424', j: '#98b03c', e: '#d0ff60!', g: '#c0f048:glass', i: '#c0d870:metal', l: '#5c3848' },
    held: `${HELD.knife}\ng dot (wp,0.4,14,5) size=1x2\ng dot (wp,0.6,9,5) size=1x1`, tip: [0, 10],
    off: HELD.knife.replaceAll('(wp,', '(wq,'),
    extra: { chest: `d limb (chest,-3,5,4,1.3) (chest,1,0,6,1.3) (chest,4,-6,4,1.3) blend=0.5\n${[[-1.4, 2.6], [0.8, -0.4], [2.8, -3.6]].map(([x, y]) => `g ball (chest,${x},${y - 1},7.4,1.2,1.8,1.2) blend=0\no dot (chest,${x},${y + 1},10) size=1x1`).join('\n')}` },
  }),
  person({
    name: 'thorn_queen',
    about: 'The thorn queen: green-skinned, crowned in briar, roses up her skirts.',
    body: 'gown', way: 'cast', hair: 'long', face: 'lady', tip: [0, 18],
    mats: { a: '#8c2c4c', f: '#b03c5c', s: '#a0c488:shine1', w: '#44683c', j: '#58843c', r: '#e04c64', l: '#c83850', e: '#ffe070!', t: '#4c5c30', d: '#58843c', m: '#4c7434' },
    hat: `m limb (head,-5,4,0,1) (head,0,4.4,5,1) (head,5,4.6,0,1) blend=0.4\n${[[-4.6, -8, 9], [-2, -4, 11], [1, 1, 12], [4, 6, 10]].map(([x, x2, y2]) => `m limb (head,${x},4.6,2,1) (head,${x2},${y2},2,0.4) blend=0`).join('\n')}\nr ball (head,1,5.4,4.6,1.9,1.9,1.4) blend=0\nr ball (head,-3,5,4.4,1.6,1.6,1.3) blend=0`,
    held: HELD.staff('m limb (wp,0,12,0,1.2) (wp,-3,17,0,1) (wp,0,21,0,0.8) blend=0.5\nr ball (wp,1,21,0,4,3.8,3.6) blend=0\nl ball (wp,1,21.4,2,2.6,2.4,2.4) blend=0\nr ball (wp,1.2,21.6,3.8,1.3,1.2,1.2) blend=0\nm spikes (wp,0,-6,0,2.4) (wp,0,10,0,2.4) step=4 dir=(1,0.4,0)'),
    extra: { chest: `m limb (rb2,-6,-3,8,0.9) (rb1,-1,-2,9,0.9) (rb1,3,4,8,0.9) (hip,-1,0,6,0.8) blend=0.4\nm spikes (rb2,-6,-3,9,2) (rb1,-1,-2,10,2) (rb1,3,4,9,2) step=3 dir=(-0.4,1,0)\n${[['rb2', -4, -1], ['rb1', 1.4, 0], ['rb2', 4, 0]].map(([j, x, y]) => `r ball (${j},${x},${y},10,2.2,2.2,1.4) blend=0\nl dot (${j},${x},${y},13) size=2x2`).join('\n')}` },
  }),
  person({
    name: 'cinder_king',
    about: 'The cinder king: charcoal and copper, his beard on fire.',
    way: 'slash', build: 1.1,
    face: `
      s ball (head,-0.2,1,0,4.5,4.7,4.2) blend=1.4
      s limb (head,1,-2.2,0,2.9) (head,2.8,-3,0,1.9) blend=1.4
      s limb (head,4,1,0,0.9) (head,5.4,-0.8,0,1) blend=0.6
      g line (head,-1,1,7) (head,0.6,-1,7) (head,0,-3,7) w=1
      k dot (head,2.4,0.9,7) size=3x3
      e dot (head,2.7,0.8,8) size=2x2`,
    beard: 'full', hair: 'short',
    mats: { a: '#40343c:metal', h: '#5c4848:metal', p: '#5c2c24', b: '#30242c', c: '#3c2428', j: '#d07030:metal', s: '#443438', w: '#f08428:shine4', e: '#ffe060!', g: '#ff9030!', i: '#806070:metal', r: '#d04c1c' },
    cape: { w: 7.6, trim: 'r', rags: true },
    hat: `${HAT.crown('j', 6)}\n${[[-5, 9], [-1, 11.4], [4, 10]].map(([x, y]) => `w limb (head,${x},${y},3,1.4) (head,${x - 1},${y + 3.4},3,0.4) blend=0`).join('\n')}`,
    held: `${HELD.sword(31, 2.5)}\n${HELD.runes(31)}\ng line (wp,2,6,3) (wp,2,22,3) w=1`,
    extra: { chest: 'g line (chest,-3,3,9) (chest,0,0,9) (chest,-2,-3,9) w=1\ng dot (chest,3,1.6,9) size=2x2' },
  }),
  person({
    name: 'smoke_herald',
    about: 'The smoke herald: robes of ash, two coals in a hood, a great horn.',
    body: 'robe', way: 'cast', hat: HAT.hood('a'), face: 'dark', tip: [16, 4],
    mats: { a: '#544c50', f: '#3c343c', s: '#8c8488:shine1', j: '#94482c', e: '#ff8038!', d: '#34282c', o: '#dcc89c:shine3', t: '#8c6434' },
    held: 'o limb (wp,-6,-3,0,0.9) (wp,0,0,0,1.5) (wp,7,1,0,2.4) (wp,13,5,0,3.6) (wp,15.4,10,0,4.8) blend=1\nk ball (wp,16.4,12.6,0,4,1.8,4) tilt=(-20,0,0) blend=0\nt shell (wp,1,0.4,0,1.2,3.4,3.4) on=o thick=0.8\nt shell (wp,10,3,0,1.2,6,6) on=o thick=0.8',
  }),
];
