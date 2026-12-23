// The masters of the far islands that go on two legs: Ostria's tombs, the
// salt flats, Hollowmark, the Wyrd Isle. (See art/rig/wardrobe.mjs.)
import { person, HAT, HELD, RUFF } from './rig/wardrobe.mjs';

export const file = 'great_isles';
export const key = 'GREAT_ISLE_ART';
export const about = 'The far islands\' masters, those that go on two legs, every frame of what they do.';

// Crystals of salt, grown out of something.
const salt = (j, L, c = 'i') => L.map(([x, y, dx, dy, z = 5]) => `${c} limb (${j},${x},${y},${z},1.5) (${j},${x + dx * 0.6},${y + dy * 0.6},${z},1.2) (${j},${x + dx * 1.2},${y + dy * 1.2},${z},0.2) blend=0`).join('\n');
const curl = 'j limb (wp,0,14,0,1.2) (wp,-3.4,18,0,1.1) (wp,-2,23,0,1) (wp,2.4,23,0,0.9) (wp,3.4,19.6,0,0.8) blend=0.8';

export default [
  person({
    name: 'last_emperor',
    about: 'The last emperor: pale as a candle, in purple and gold, a laurel, an eagle on his sceptre.',
    body: 'robe', way: 'cast', tip: [0, 22],
    mats: { a: '#643080', f: '#dcb048:metal', s: '#ccc8cc:shine2', j: '#e4bc50:metal', d: '#e4bc50', q: '#f0ece4', r: '#7c3c98', e: '#ffe080!', t: '#d4a840:metal', g: '#fff0a0!', l: '#c84060' },
    hat: `${[[-5, 2], [-4.4, 4.4], [-2.4, 5.6], [0.4, 6], [3, 5.4], [4.8, 4]].map(([x, y]) => `j blade (head,${x},${y - 0.6},4) (head,${x + 0.4},${y + 0.8},4.4) (head,${x + 1.4},${y + 2.4},4.4) w=0.8 form=leaf`).join('\n')}\nj limb (head,-5,2.4,2,0.7) (head,-1,4.6,4.4,0.7) (head,4.4,4.4,1.6,0.7) blend=0`,
    held: HELD.staff('j ball (wp,0,16,0,1.8,1.8,1.8) blend=0\nj ball (wp,0.4,20,0,1.7,2.6,1.6) blend=0\nj limb (wp,0.8,22.6,0,1.2) (wp,2.6,22.8,0,0.5) blend=0\nj limb (wp,0,19,1,1.4) (wp,-4,23,1,1.2) (wp,-9,25,1,0.3) blend=0\nj limb (wp,0,18.6,1,1.2) (wp,-4,20.6,1,1) (wp,-7.4,21,1,0.3) blend=0\nj limb (wp,1,19,-1,1.4) (wp,5,23,-1,1.2) (wp,9,24,-1,0.3) blend=0\nj limb (wp,1,18.6,-1,1.2) (wp,4.6,20.4,-1,1) (wp,7.4,20.4,-1,0.3) blend=0'),
    extra: { chest: `q limb (chest,-3,5.4,5,2.4) (chest,1,1,6.4,2.8) (chest,3,-5,6,3) (rb0,4,-1,5,3) (rb1,3.4,-1,6,2.6) blend=2\nr limb (chest,-1.4,6.6,5.6,0.8) (chest,3.4,1.4,7.4,0.8) (chest,5.6,-5,6.8,0.8) (rb1,6,-1,6,0.8) blend=0` },
  }),
  person({
    name: 'jade_corpse_lord',
    about: 'The jade corpse lord: sewn over in jade, stiff-armed, a paper charm on his face.',
    body: 'robe', way: 'cast', arms: 'wide', lunge: 5,
    stand: { sh_l: 62, el_l: 0, sh_r: 58, el_r: 0 },
    mats: { a: '#2c4870', f: '#dcb040:metal', s: '#80b8a0:shine2', j: '#dcb040:metal', d: '#48a884', q: '#242c3c', r: '#cc3030', o: '#f4dc78', g: '#54b890:shine4', e: '#90ffb0!', w: '#242c2c', l: '#c83030' },
    hat: 'q shell (head,-0.4,3.8,0,8,1.6,8) on=sw thick=1.2\nq limb (head,-0.4,5,0,5) (head,-0.6,8,0,3.4) blend=1\nr ball (head,-0.6,11,0,1.9,1.9,1.9) blend=0\nj dot (head,3.8,4,9) size=2x2\nw limb (head,-4,1,0,1.8) (neck,-5,-3,0,1.4) (chest,-7,-6,0,1) blend=1',
    extra: {
      head: 'o box (head,4.4,-1.4,3,1.7,4.6,1) tilt=(4,0,0) blend=0\nr line (head,4,2,9) (head,4.4,-4,9) w=1\nr dot (head,3.6,-1,9) size=3x1',
      chest: `${[[-3, 3], [0.6, 3.4], [-3.4, -1], [0.2, -0.6], [3, 1.6]].map(([x, y]) => `g box (chest,${x},${y},6,1.4,1.4,0.8) blend=0`).join('\n')}\n${[[-3, 0], [0, 0.4], [-3.6, -4], [-0.4, -4]].map(([x, y]) => `g box (rb1,${x},${y},7,1.4,1.5,0.8) blend=0`).join('\n')}`,
      arms: (s, k, c) => `g shell (el_${s},2,-2.6,${k},6,2,6) on=${c('a')} thick=0.6\n${c('s')} digits (ha_${s},1.6,-1,0,1.8) n=4 len=3 spread=20 dir=(0.4,-1,0) claw=q stagger=1`,
    },
  }),
  person({
    name: 'bandit_khan',
    about: 'The bandit khan: lamellar of red leather, an orange cloak, a sabre.',
    body: 'mail', hair: 'long', beard: 'moustache', way: 'slash', tip: [0, 18], build: 1.1,
    mats: { a: '#7c3424', h: '#a44c30:shine1', p: '#6c3024', b: '#4c3428', c: '#d07430', m: '#8c6c44:metal', r: '#dccca4', s: '#b88054:shine1', w: '#2c2024', j: '#dcc8a0', e: '#f8f0d0!', q: '#38b8b0', i: '#c0c8d0:metal' },
    cape: { w: 7 },
    hat: 'm ball (head,-0.6,3.8,0,5,4,4.8) blend=0\nm limb (head,-0.6,7,0,1.3) (head,-0.6,13,0,0.4) blend=0\nr shell (head,-0.4,3,0,8,1.7,8) on=smw thick=1.4\nr coat on=r len=2.4 w=1.4 step=1.7 lift=0.6 dir=(0,-0.6,0)',
    held: HELD.sabre(24),
    extra: { chest: `q shell (hip,0,2,0,9,2,9) on=ahp thick=1\nq limb (hip,-3,1,5.6,1.6) (hip,-5,-7,6.4,1.7) (hip,-5,-12,6,0.5) blend=0.6\n${RUFF('r', 4.8)}` },
  }),
  person({
    name: 'terracotta_general',
    about: 'The terracotta general: baked clay all through, the paint flaking, the cracks showing.',
    body: 'mail', beard: 'moustache', way: 'slash', tip: [0, 28], build: 1.1,
    mats: { a: '#8c4830:stone', h: '#b46840:stone', p: '#a45434:stone', b: '#8c4830:stone', s: '#c87c50:stone', w: '#4c2820', r: '#c43c34', j: '#c43c34', d: '#743c28', e: '#f0c8a0!', i: '#8c9c80:metal', t: '#74402c', q: '#5c2c24' },
    hat: 'w ball (head,-1.4,3,0,4.6,3.8,4.6) blend=0\nw ball (head,-3,7.4,0,2.4,2.4,2.4) blend=0\nr limb (head,-2.6,5.4,0,2) (head,-2.6,5.8,0,2) blend=0\nr limb (head,-4,6,1,0.9) (head,-7,3,1,0.8) (head,-8,-1,1,0.4) blend=0',
    held: `${HELD.halberd(22)}\nr limb (wp,0,13,0,1.7) (wp,-1.6,9,0.6,1.4) (wp,-2.4,5.6,0.6,0.5) blend=0.6`,
    extra: {
      chest: 'q line (chest,-3,4,10) (chest,-1,0,10) w=1\nq line (chest,-1,0,10) (chest,-3,-4,10) w=1\nq line (hip,2,-2,10) (hip,4,-7,10) w=1\nr limb (chest,-4,6,4,1.3) (chest,2,5.4,5,1.3) blend=0',
      head: 'q line (head,1,4,9) (head,0,1,9) w=1\nq line (head,0,1,9) (head,1.4,-2,9) w=1',
    },
  }),
  person({
    name: 'salt_mummy',
    about: 'The salt mummy: stiff white wrappings, and crystals grown out of him.',
    body: 'bare', way: 'pound', legs: 'bare', arms: 'claw',
    stand: { sh_l: 34, el_l: 20, sh_r: 24, el_r: 20 },
    face: `
      s ball (head,-0.2,1,0,4.8,5,4.4) blend=1.4
      s limb (head,1,-2.2,0,2.9) (head,2.8,-3,0,1.9) blend=1.4
      k ball (head,2.7,1.2,3.4,2.2,1.4,1.4) blend=0
      e dot (head,3,1.2,8) size=2x2
      u line (head,-4,3.6,7) (head,4,4.4,7) w=1
      u line (head,-4.4,-1,7) (head,4.4,-0.6,7) w=1
      u line (head,-3,-3,7) (head,4,-2.8,7) w=1`,
    mats: { a: '#d0c4c8', s: '#e0d4d4', b: '#d0c4c8', p: '#c0b0b8', d: '#b8a4b0', l: '#f4ecf0', i: '#f4c8dc:glass', j: '#e8a0b8:metal', e: '#90d8ff!' },
    extra: {
      chest: `${[[-5, 3, 6, 4.4], [-5.6, 0, 6, 1.6], [-5, -3, 5, -1.6]].map(([x, y, x2, y2]) => `u line (chest,${x},${y},9) (chest,${x2},${y2},9) w=1`).join('\n')}\n${salt('chest', [[-3, 5, -5, 9, 2], [-5, 3, -8, 5, 3], [-1, 6, -1, 8, 1]])}\nd limb (hip,-3,0,5,1) (hip,-6,-7,6,1) (hip,-6,-12,6,0.6) blend=0`,
      head: salt('head', [[-2, 5, -3, 6, 1], [1, 5, 1, 5, 1]]),
      arms: (s, k) => `u line (sh_${s},-3,-2,${k * 9}) (sh_${s},3,-3,${k * 9}) w=1\n${s === 'l' ? salt('sh_l', [[-1, 2, -3, 6, 4]]) : ''}`,
    },
  }),
  person({
    name: 'salt_bride',
    about: 'The salt bride: white all through, her veil, her bouquet of salt flowers.',
    body: 'gown', face: 'lady', hair: 'long', way: 'cast', hat: HAT.veil('c'), stand: { sh_l: 30, el_l: 50, wp: -70 },
    mats: { a: '#dce0ec', f: '#fafaff', c: '#eef0fa', s: '#e8e4ec', w: '#f8f8fc', j: '#a8ccf4', d: '#a8ccf4', e: '#80c0ff!', g: '#b0e0ff!', i: '#d8ecff:glass', l: '#b8a0c0', m: '#a0b8c8' },
    held: `m limb (wp,0,-4,0,0.9) (wp,0,2,0,1.2) blend=0\n${[[-2.4, 4], [0.4, 5.6], [3, 4], [-0.6, 3]].map(([x, y]) => `f ball (wp,${x},${y},1,2.2,2,1.8) blend=0\ng dot (wp,${x},${y},6) size=1x1`).join('\n')}\n${salt('wp', [[-2, 5, -4, 5, 0], [1, 6, 1, 6, 0], [3, 5, 5, 4, 0]])}`,
    extra: { head: 'g line (head,3,-1,9) (head,3.4,-3,9) w=1', chest: salt('rb2', [[-7, -3, -4, 7, 6], [-4, -4, -2, 6, 8], [6, -4, 2, 6, 7]]) },
  }),
  person({
    name: 'salt_doge',
    about: 'The salt doge: cloth of gold, an ermine collar, a white beard, a sabre.',
    body: 'robe', beard: 'long', way: 'slash', tip: [0, 18],
    mats: { a: '#c89030', f: '#ecc050', s: '#d8b094:shine1', w: '#ece8e4', q: '#dca83c:metal', j: '#f4f0ec', d: '#8c5c28', r: '#f8f4f0', e: '#fff8e0!', i: '#dce0e8:metal', t: '#8c5c28', g: '#ff80a0!' },
    hat: 'r shell (head,-0.4,3.4,0,8,1.4,8) on=sw thick=1\nq limb (head,-0.2,5,0,4.8) (head,-1.6,8,0,4) (head,-4.6,11.4,0,2.2) blend=1.6\ng dot (head,1.6,6.4,9) size=2x2',
    held: HELD.sabre(22),
    extra: { chest: `${RUFF('r', 5.6)}\n${[[-4, 5], [-1, 3.4], [2.4, 4.4]].map(([x, y]) => `k dot (chest,${x},${y},11) size=1x2`).join('\n')}` },
  }),
  person({
    name: 'salt_mother',
    about: 'The salt mother: white crystal in pearl and pink, crowned in salt.',
    body: 'gown', face: 'lady', hair: 'long', way: 'cast',
    mats: { a: '#e8bcd0', f: '#f8e4ec', s: '#f0e4ec:shine3', w: '#fcf4f8', j: '#f090b8', d: '#f090b8', e: '#ff80b0!', i: '#fce0f0:glass', g: '#ffc0dc!', l: '#e06c94' },
    hat: `j shell (head,-0.2,3.8,0,7,1.2,7) on=sw thick=0.9\n${salt('head', [[-4, 4.4, -5, 6, 2], [-2, 5, -2.4, 9, 2], [0.4, 5, 0.4, 11, 2], [2.8, 5, 2.4, 8, 2]])}`,
    extra: { chest: `${salt('chest', [[-3, 5, -6, 8, 3], [-4, 3, -9, 4, 3], [-1, 5, -1, 6, 4]])}\n${salt('rb1', [[-5, 2, -7, 6, 4], [-6, 0, -8, 1, 4]])}`, back: salt('wq', [[2, 0, 5, 4, 0], [2, -1, 6, 0, 0]]), weapon: '' },
    held: salt('wp', [[0, 1, 1, 8, 1], [-1, 1, -4, 6, 1], [1, 1, 5, 6, 1]]),
  }),
  person({
    name: 'root_witch',
    about: 'The root witch: skin like old wood, roots down her back, amber caught in her staff.',
    body: 'robe', arms: 'claw', hair: 'wild', way: 'cast', tip: [0, 20],
    chest: [2.6, 30], neck: [4.6, 35], head: [6.6, 39], arm: { at: [2.4, 33], z: 5.8, el: [1, 25.6], ha: [7, 20.4] },
    mats: { a: '#50602c', f: '#647838', s: '#9c8458:stone', w: '#5c4830', j: '#a0b850', e: '#ffd860!', g: '#ffc040!', t: '#64482c', l: '#d8c080', d: '#4c3824', m: '#7c9c3c', o: '#fff0c0!' },
    hat: `t limb (head,-5,4,0,1.1) (head,0,4.6,5,1.1) (head,5,4.6,0,1.1) blend=0.4\n${[[-4, -8, 11], [-1, -2, 13], [2.4, 4, 12]].map(([x, x2, y2]) => `t limb (head,${x},4.6,2,1.1) (head,${x2},${y2},2,0.4) blend=0`).join('\n')}\n${[[-3, 6], [1, 6.6], [4, 5.6]].map(([x, y]) => `g ball (head,${x},${y},4.6,1.4,1.4,1) blend=0`).join('\n')}`,
    held: HELD.staff('t limb (wp,0,15,0,1.2) (wp,-3.6,19,0,1.1) (wp,-2.4,24,0,0.8) (wp,0,26,0,0.4) blend=0.8\nt limb (wp,0,15,0,1.2) (wp,3.6,18.6,0,1.1) (wp,3,23,0,0.6) blend=0.8\ng ball (wp,0,20,0,2.3,2.8,2.2) blend=0\no dot (wp,-0.6,21,5) size=1x2\nt limb (wp,0,2,0,1.1) (wp,2.6,5,0,0.4) blend=0'),
    extra: {
      chest: `m coat (chest,-4,2,4,4) (rb1,-4,1,5,5) on=a len=5 w=1.5 step=2.3 lift=0.4 dir=(-0.3,-1,0)\n${[[-4, 4, -8, -6, -7, -14], [-3, 2, -5, -8, -8, -15], [-5, 5, -11, -2, -12, -10]].map(([a, b, c, d, e, f]) => `t limb (chest,${a},${b},3,1.3) (chest,${c},${d},4,1) (chest,${e},${f},3,0.4) blend=0.6`).join('\n')}`,
      head: 'u line (head,-1,3,8) (head,0,-2,8) w=1',
    },
  }),
  person({
    name: 'lamplighter',
    about: 'The lamplighter: tall and thin in black, a lantern on a long pole.',
    body: 'coat', hair: 'short', way: 'cast', hat: HAT.tricorn(), hung: [7, 18, 3], tip: [7, 14], build: 0.94,
    hip: [0, 23], chest: [0.6, 34], neck: [1.2, 40], head: [2, 45], arm: { at: [-0.2, 37.4], z: 5.8, el: [-1.8, 29], ha: [3.4, 22] }, leg: { z: 2.8, knee: [1.8, 12.4], ankle: [-0.2, 2.2] },
    mats: { a: '#383044', f: '#54486c', b: '#2c2434', s: '#ccc0bc', w: '#443430', q: '#282034', j: '#dca848:metal', e: '#ffd870!', g: '#ffc848!', l: '#fff4c8!', t: '#4c3c34', d: '#241c28' },
    held: HELD.lamp(19),
  }),
  person({
    name: 'burrow_baron',
    about: 'The burrow baron: round and well fed, his buttons straining, his mace.',
    body: 'coat', beard: 'full', hair: 'short', way: 'slash', hat: HAT.tricorn(), tip: [0, 16], build: 1.2,
    mats: { a: '#8c6430', f: '#dcc490', b: '#54402c', s: '#d09c74:shine1', w: '#74502c', q: '#4c3424', j: '#e4bc48:metal', r: '#b83434', e: '#f8f0dc!', i: '#a0a0b0:metal', d: '#3c281c' },
    held: HELD.mace,
    extra: { chest: 'a ball (hip,3,4.6,0,10.4,9,9.6) blend=2\nf ball (hip,8.4,4.6,1,5,6.6,6) blend=1\nr shell (hip,1.4,3,0,15,1.7,15) on=af thick=0.8\nj dot (hip,11,8,9) size=1x1\nj dot (hip,12,5.6,9) size=1x1\nj ball (hip,11.6,3,4,1.7,1.7,1.4) blend=0' },
  }),
  person({
    name: 'raven_queen',
    about: 'The raven queen: pale as a moon, a mantle of feathers, a crown of black iron.',
    body: 'gown', face: 'lady', hair: 'long', way: 'cast', arms: 'wide', tip: [0, 22],
    mats: { a: '#2c2840', f: '#443c64', s: '#d8d0e0', w: '#201c2c', j: '#7864b0', d: '#7864b0', q: '#1c1828:shine3', e: '#d0a0ff!', g: '#c080ff!', i: '#4c4c60:metal', t: '#3c3448', l: '#8c4c70' },
    hat: HAT.crown('i', 7, 6, 'g').replace('j shell', 'i shell'),
    cape: { at: [-1, 36], w: 8, art: `q ball (chest,-2,4.4,0,6,3.4,7) blend=0\nq limb (cp1,1,0,0,4.6) (cp2,1.4,0,0,5.2) (cp3,2,0,0,4.8) (cp4,2,1,0,3) blend=2\nq coat on=q len=8 w=2.6 step=3.2 form=plate lift=0.3 dir=(-0.2,-1,0)` },
    held: HELD.staff('i limb (wp,0,16,0,1.6) (wp,0,20,0,2.2) (wp,3,21,0,1.6) (wp,7,19.4,0,0.5) blend=1\ng dot (wp,1,20.6,5) size=1x1\nq blade (wp,-1,19,1) (wp,-5,22,1) (wp,-9,24,1) w=3 form=leaf\nq blade (wp,-1,18,1) (wp,-5,18.6,1) (wp,-9,18,1) w=2.6 form=leaf'),
    extra: { chest: 'q ball (chest,-1,5,0,5.4,2.6,6.4) blend=0\nq coat on=q len=4.6 w=2.2 step=2.4 form=plate lift=0.3 dir=(-0.1,-1,0)' },
  }),
  person({
    name: 'antlered_one',
    about: 'The antlered one: the hunter the wood made its own.',
    body: 'coat', hair: 'long', way: 'thrust', arms: 'bare', hat: HAT.antlers('o'), tip: [0, 32],
    mats: { a: '#54643c', f: '#846848', b: '#4c3828', s: '#a08460:shine1', w: '#4c3424', o: '#e4d8bc', r: '#74583c', j: '#dccca4', e: '#b0ff80!', i: '#b0b8b0:metal', t: '#6c4c30', d: '#38281c' },
    held: HELD.spear(26),
    extra: { chest: `${RUFF('r', 5.8)}\no limb (hip,-3,1,7,0.7) (hip,-5,-3,7.4,1.3) (hip,-2.4,-6,7.4,1.9) blend=1` },
  }),
  person({
    name: 'rune_witch',
    about: 'The rune witch: deep in a hood of night, a rune burning in her staff of stone.',
    body: 'robe', way: 'cast', hat: HAT.hood('c'), face: 'lady', tip: [0, 21],
    mats: { a: '#44486c', f: '#545c88', c: '#30345c', s: '#ccc0c0', w: '#c0c0cc', j: '#70d0f0', d: '#30345c', e: '#a0f0ff!', g: '#80f0ff!', i: '#7c8088:stone', t: '#6c5c54', l: '#9c5c70' },
    held: HELD.staff('i blade (wp,0,12,0) (wp,0,19,0) (wp,0,28,0) w=5.4 form=leaf dir=(1,0,0)\ni box (wp,0,18,0,2.8,4,1.4) blend=1\ng line (wp,0,14.6,6) (wp,0,22,6) w=1\ng line (wp,0,21,6) (wp,2.4,18.6,6) w=1\ng line (wp,0,18,6) (wp,-2.4,16,6) w=1'),
    extra: { chest: `w limb (head,1,-3,4.6,1.6) (chest,2,1,6,1.4) (chest,2.4,-5,6,0.6) blend=1\n${[[-3, 0], [0.6, -1.4], [-4, -4]].map(([x, y]) => `g line (rb1,${x},${y},10) (rb1,${x + 1},${y - 2},10) w=1`).join('\n')}` },
  }),
  person({
    name: 'fey_reaver',
    about: 'The fey reaver: moon-silver over green, antlers of silver, a sabre of moonlight.',
    face: 'lady', hair: 'long', way: 'slash', hat: `${HAT.antlers('i')}\n${HAT.circlet('g')}`, tip: [0, 18],
    mats: { a: '#8c9cb0:metal', h: '#c0ccdc:metal', p: '#2c6c54', b: '#2c5044', c: '#58c8a0', s: '#e4e0e8', w: '#d4e8d8', j: '#70f0c8', e: '#d090ff!', g: '#90ffd8!', i: '#d8e8f4:metal', t: '#3c7c64', l: '#b86c88', d: '#2c5044' },
    cape: { w: 7, rags: true },
    held: `${HELD.sabre(25)}\ng line (wp,0.4,6,4) (wp,1,18,4) w=1`,
  }),
  person({
    name: 'fair_king',
    about: 'The fair king: silver over violet, golden hair, violet fire in his sword.',
    hair: 'long', way: 'slash', hat: HAT.crown('j', 6, 7, 'g'), tip: [0, 26],
    mats: { a: '#a0a8c0:metal', h: '#d0d8e8:metal', p: '#6c40a0', b: '#4c3474', c: '#50c4a0', r: '#a0ffdc', s: '#ecdcd4', w: '#f0d070', j: '#f0d070:metal', e: '#ffe070!', g: '#90ffd8!', i: '#dce0f4:metal', q: '#c070ff!', d: '#4c3474' },
    cape: { w: 7.4, trim: 'r' },
    held: `${HELD.sword(31, 2.4)}\nq line (wp,0,6,4) (wp,0,24,4) w=1\nq dot (wp,1.6,14,4) size=1x3\nq dot (wp,-1.4,19,4) size=1x3`,
  }),
  person({
    name: 'huntsman',
    about: 'The pale huntsman: white as bone, antlered, a longbow of yew.',
    body: 'coat', hair: 'long', way: 'cast', hat: HAT.antlers('o'), stand: { wp: -74 },
    mats: { a: '#445844', f: '#8c9c94', b: '#344438', c: '#4c6050', s: '#c8d4d8', w: '#ecf0f4', o: '#e0d4b8', j: '#d8ccb0', e: '#90f0ff!', t: '#7c5c3c', i: '#d0d8dc:metal', d: '#3c3028', l: '#b8a8a0', q: '#54382c' },
    cape: { w: 6.6, rags: true },
    held: 't limb (wp,-5,-15,0,0.6) (wp,-1,-9,0,1.1) (wp,1,0,0,1.4) (wp,-1,9,0,1.1) (wp,-5,15,0,0.6) blend=1\no line (wp,-5,-15,4) (wp,-5,15,4) w=1\nd limb (wp,1,-1.6,0,1.7) (wp,1,1.6,0,1.7) blend=0', tip: [2, 0],
    extra: { back: 'q limb (chest,-7,-5,3,2.4) (chest,-4,6,3,2.6) blend=0\no limb (chest,-4.4,6,3,0.5) (chest,-3,12,3,0.5) blend=0\no limb (chest,-3,6,3,0.5) (chest,-1,11,3,0.5) blend=0\ni ball (chest,-3,12,3,1,1.6,0.8) blend=0\ni ball (chest,-1,11.6,3,1,1.6,0.8) blend=0' },
  }),
  person({
    name: 'saint_shade',
    about: 'The saint\'s shade: what the hollow saint left of herself.',
    body: 'shroud', way: 'cast', floats: true, hat: HAT.veil('c'), stand: { sh_l: 60, el_l: 20, sh_r: 40, el_r: 20 },
    face: 'g ball (head,0.6,0.4,0,4,4.6,3.8) blend=0\nl ball (head,1.4,0.4,2,2.6,3.4,2.6) blend=0',
    mats: { a: '#9080c0', f: '#b8a8e0', c: '#7060a8', s: '#c8b8ec', j: '#c8b0f0', g: '#d8b8ff!', l: '#fffaff!', d: '#7060a8' },
  }),
];
