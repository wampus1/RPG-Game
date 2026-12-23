// The masters of the fire, the mire and the wrecks, and of the cold coasts:
// everyone among them that goes on two legs. (See art/rig/wardrobe.mjs.)
import { person, HAT, HELD, RUFF, WEED, SHIELD } from './rig/wardrobe.mjs';

export const file = 'great_shores';
export const key = 'GREAT_SHORE_ART';
export const about = 'The masters of the kilns, the mire, the wrecks and the skerries, every frame of what they do.';

const flame = (j, x, y, z = 0, h = 4) => `g limb (${j},${x},${y},${z},1.7) (${j},${x - 0.6},${y + h},${z},0.4) blend=0\ne limb (${j},${x + 0.4},${y - 0.4},${z + 1.4},0.9) (${j},${x},${y + h * 0.5},${z + 1.4},0.3) blend=0`;
const icicles = (y = 5.4) => [-5, -3, -0.6, 2, 4.4].map((x, i) => `i limb (head,${x},${y},${i % 2 ? 3 : 1},1.2) (head,${x * 1.25},${y + 5 + (i % 2) * 2.4},${i % 2 ? 3 : 1},0.3) blend=0`).join('\n');

export default [
  person({
    name: 'obsidian_abbess',
    about: 'The obsidian abbess: black glass and black velvet, a face as pale as a moth.',
    body: 'gown', face: 'lady', way: 'cast', hat: HAT.veil('c'), arms: 'wide',
    mats: { a: '#2c2438', f: '#3c304c', c: '#241c30', s: '#dcd4e0', j: '#8c70c0', e: '#d8a8ff!', g: '#c890ff!', i: '#483c60:glass', t: '#3c3450', d: '#8c70c0', l: '#7c4c70' },
    held: HELD.staff('i blade (wp,0,13,0) (wp,0,20,0) (wp,0,28,0) w=4.4 form=leaf dir=(1,0,0)\ni limb (wp,-4,14,0,1) (wp,0,16,0,1.4) (wp,4,14,0,1) blend=0.6\ng dot (wp,0,19,4) size=2x3'), tip: [0, 24],
    extra: { chest: 'g ball (chest,4.4,3.4,4,1.4,1.6,1) blend=0', back: '', head: 'i blade (head,-12,2,-2) (head,-11,7,-2) (head,-12,13,-2) w=3 form=leaf dir=(1,0,0)\ni blade (head,8,8,-3) (head,8.4,11,-3) (head,8,15,-3) w=2.4 form=leaf dir=(1,0,0)' },
  }),
  person({
    name: 'kiln_priest',
    about: 'The kiln priest: old and broad, a cone of a hat, a censer of coals.',
    body: 'robe', way: 'slash', beard: 'long', hung: [0, 9, 3], tip: [4, 12],
    hat: 'q shell (head,-0.4,4.6,0,8,1.4,8) on=sw thick=1\nq limb (head,-0.4,5,0,5) (head,-0.8,12,0,3.2) (head,-1.4,20,0,1) blend=1\nj shell (head,-0.6,8.4,0,8,0.8,8) on=q thick=0.6\nj shell (head,-0.8,12.6,0,8,0.8,8) on=q thick=0.6\ng dot (head,2,7,9) size=2x2',
    mats: { a: '#a04820', f: '#c86c2c', q: '#8c3c1c', s: '#b88460:shine1', w: '#e8dccc', j: '#ecb840:metal', e: '#ffe070!', g: '#ffa830!', i: '#a87038:metal', d: '#5c2c1c' },
    held: `${HELD.flail().split('\n').slice(0, 5).join('\n')}\ni ball (fl3,0,0,0,3.6,3.4,3.4) blend=0\nk box (fl3,0,0.2,3,2.6,1,1) blend=0\ng dot (fl3,-1,0.2,8) size=1x1\ng dot (fl3,1,0.2,8) size=1x1\n${flame('fl3', 0, 3, 0, 3.4)}`,
  }),
  person({
    name: 'ash_reaver',
    looks: { berserk: { a: '#7c4440', h: '#a45c50:metal', m: '#7c4040:metal', e: '#ffe070!', r: '#ff4c30', i: '#e09080:metal' } },
    about: 'The ash reaver: mail gone grey, a horsehair crest, a flail of spikes.',
    body: 'mail', face: 'dark', hat: HAT.great('r'), way: 'slash', build: 1.1, hung: [0, 9, 3], tip: [4, 12],
    mats: { a: '#5c5450', h: '#78706c:metal', p: '#544038', b: '#3c3030', m: '#544c50:metal', r: '#b43828', c: '#483c3c', j: '#8c5440:metal', i: '#a8a4ac:metal', e: '#ff7030!' },
    cape: { w: 6.6, rags: true },
    held: HELD.flail(),
    extra: { chest: `r shell (hip,0,2,0,9,2.2,9) on=ahp thick=1\nr limb (hip,-4,1,5,1.6) (hip,-6,-7,6,1.7) (hip,-6,-12,6,0.5) blend=0.6\n${RUFF('c', 4.6)}\ni spikes (chest,-3,6.6,5,3) (chest,-6,4,5,3) step=2.4 dir=(-0.4,1,0.2)` },
  }),
  person({
    name: 'bombard_queen',
    about: 'The bombard queen: goggles, a yellow bandana, little bombs, a cocked crossbow.',
    body: 'coat', face: 'lady', hair: 'long', way: 'cast', stand: { wp: -112, el_l: 40 },
    mats: { a: '#6c4634', f: '#c8a878', b: '#443028', s: '#c08460:shine1', w: '#d04c20', q: '#e8b838', j: '#d0a03c:metal', d: '#3c2820', e: '#fff0c0!', g: '#ffd040!', i: '#707480:metal', t: '#7c5030', m: '#34343c:metal', l: '#a83c38' },
    hat: 'q shell (head,-0.4,4,0,8,2.4,8) on=sw thick=0.8\nq limb (head,-5,4,1,1.3) (head,-9,2.6,2,0.6) blend=0\nd shell (head,-0.2,3.8,0,9,0.9,9) on=qsw thick=1.1\nj ball (head,3.4,4.4,3,1.9,1.9,1.4) blend=0\ni ball (head,3.6,4.4,4.2,1.1,1.1,0.8) blend=0',
    held: 't limb (wp,-0.4,-5,0,1.6) (wp,0,4,0,1.4) (wp,0,14,0,1.1) blend=0.6\ni limb (wp,-7,8,0,0.6) (wp,-4,12,0,1.1) (wp,0,13,0,1.3) (wp,4,12,0,1.1) (wp,7,8,0,0.6) blend=1\no line (wp,-7,8,4) (wp,0,3,4) w=1\no line (wp,7,8,4) (wp,0,3,4) w=1\nj limb (wp,0,3,1.4,0.6) (wp,0,17,1.4,0.6) blend=0\nm ball (wp,0,18,1,2.2,2.2,2.2) blend=0\ng dot (wp,0,20,5) size=1x2', tip: [0, 18],
    extra: { chest: `d limb (chest,-3,5,4,1.2) (chest,1,0,6,1.2) (chest,4,-6,4,1.2) blend=0.5\n${[[-1.6, 2.4], [1, -1.4], [3.2, -5]].map(([x, y]) => `m ball (chest,${x},${y},7,1.9,1.9,1.7) blend=0\ng dot (chest,${x - 1},${y + 2},11) size=1x1`).join('\n')}` },
  }),
  person({
    name: 'kiln_king',
    looks: { vent: { l: '#6c7c8c:shine4', g: '#a0c8d8!', w: '#a86848' } },
    about: 'The kiln king: a smith-king as broad as a door, his beard like his forge.',
    build: 1.2, beard: 'full', hair: 'short', way: 'slash', tip: [0, 20],
    mats: { a: '#5c4c44:metal', h: '#7c6858:metal', p: '#4c342c', b: '#382820', s: '#8c5840:shine1', w: '#f08028', j: '#f0bc40:metal', e: '#fff0a0!', g: '#ffb030!', i: '#8c7c80:metal', q: '#704430', l: '#ff7020:shine4' },
    hat: HAT.crown('j', 5, 7, 'g'),
    held: `${HELD.hammer('i', 1.15)}\nl box (wp,0,20,2.4,3.6,1.6,2.4) blend=0\ng dot (wp,-1,20,8) size=2x1`,
    extra: { chest: 'q limb (chest,3.6,2,1,4) (chest,4.4,-4,1,4.2) (hip,4,0,1,4.4) (hip,4,-10,1,4.6) blend=1\nd limb (chest,2,5.4,4,0.9) (chest,-3,6,3,0.9) blend=0\nk dot (hip,4,-4,9) size=2x1\nk dot (hip,6,-8,9) size=1x2' },
  }),
  person({
    name: 'bog_king',
    about: 'The bog king: risen out of the drowned hall, moss and slime on rotted mail.',
    body: 'mail', hair: 'wild', beard: 'full', way: 'slash', tip: [0, 16], build: 1.1,
    mats: { a: '#4c4830', h: '#686040:metal', p: '#483c28', b: '#383020', c: '#3c4424', s: '#8c9058:shine1', w: '#3c4c24', j: '#a08c38:metal', e: '#f8f060!', i: '#787454:metal', m: '#4c7030', g: '#f0f080!', l: '#6c8c3c' },
    cape: { w: 7, rags: true, c: 'c' },
    hat: HAT.crown('j', 4, 6),
    held: `${HELD.mace}\nm coat (wp,0,15,0,5) on=i len=5 w=1.4 step=2.4 lift=0.2 dir=(0,-1,0)`,
    extra: { chest: WEED },
  }),
  person({
    name: 'willow_wight',
    about: 'The willow wight: a drowned girl gone to bark, willow fronds for arms.',
    body: 'gown', face: 'lady', hair: 'long', arms: 'claw', way: 'cast', stand: { sh_l: 44, el_l: 10, sh_r: 20 },
    mats: { a: '#54503c', f: '#6c6848', s: '#a4ac90', w: '#5c8448', j: '#74984c', l: '#c8d4b0', d: '#4c4030', e: '#d8ffb0!', g: '#b8f0ff!', m: '#789c48' },
    hat: 'm shell (head,-0.2,4,0,8,1.4,8) on=sw thick=1\nm coat (head,-1,4.4,0,6) on=m len=4 w=1.2 step=1.8 lift=0.8 dir=(-0.4,0.6,0)',
    extra: {
      head: 'g line (head,3,-1,9) (head,3.4,-3,9) w=1',
      arms: (s, k) => `m coat (el_${s},0,-1,${k},3.4) (ha_${s},-1,1,${k},3) on=${s === 'l' ? 'as' : 'xy'} len=11 w=1.2 step=1.7 lift=0.2 dir=(0,-1,0)`,
      chest: 'm coat (rb1,-3,2,5,5) on=af len=8 w=1.3 step=2.4 lift=0.2 dir=(0,-1,0)',
    },
  }),
  person({
    name: 'lantern_lord', drop: ['front'],
    about: 'The lantern lord: a toadstool for a hat, a crook, a cold light swinging.',
    body: 'robe', hair: 'long', beard: 'long', way: 'cast', hung: [7, 14, 3], tip: [7, 10],
    mats: { a: '#24403c', f: '#345c50', s: '#c4d0c0', w: '#dce4dc', j: '#5cc89c', e: '#a0ffd8!', g: '#90ffd0!', l: '#f0fff8!', q: '#a83c50:shine1', d: '#3c3028', o: '#f0e4d0', t: '#54402c' },
    hat: 'o limb (head,-0.4,4,0,3.6) (head,-0.4,7,0,3.2) blend=0\nq ball (head,-0.4,8.4,0,9.4,4.4,8.4) blend=0\no ball (head,-0.4,6.4,0,8,1.4,7) blend=0\no ball (head,2.4,10.6,5.6,1.8,1.3,0.9) blend=0\no ball (head,-4.6,10,5.4,1.6,1.3,0.9) blend=0\no ball (head,-1,12.4,3.4,1.4,0.9,0.9) blend=0',
    held: HELD.lamp(14).replaceAll('j limb', 't limb'),
  }),
  person({
    name: 'hollow_king',
    about: 'The hollow king: cold blue plate with nobody in it.',
    face: 'dark', hat: HAT.great('r'), way: 'slash',
    mats: { a: '#4c5c74:metal', h: '#6c80a0:metal', p: '#2c3450', b: '#30384c', m: '#5c7090:metal', c: '#28305c', j: '#a0b4d0:metal', r: '#d0d8ec', e: '#b0f0ff!', g: '#90e0ff!', i: '#a8c0dc:metal' },
    cape: { w: 7.4, rags: true },
    held: `${HELD.sword(30, 2.4)}\n${HELD.runes(30)}`,
    extra: { chest: 'k line (chest,-2,-3,9) (chest,5,-3,9) w=1\ng dot (chest,3,1.6,9) size=2x2\nk line (hip,-3,0,9) (hip,4,0,9) w=1' },
  }),
  person({
    name: 'sharktooth',
    about: 'Sharktooth: a big man gone to salt, a necklace of teeth, a barbed harpoon.',
    body: 'coat', hair: 'long', beard: 'full', way: 'thrust', build: 1.12, hat: HAT.tricorn(), tip: [0, 32],
    mats: { a: '#2c5468', f: '#c8b890', b: '#4c4030', s: '#b07c54:shine1', w: '#5c4028', q: '#342c2c', j: '#dcb048:metal', i: '#b8bcc4:metal', e: '#f8f0d8!', t: '#74583c', d: '#3c2c24' },
    held: HELD.harpoon(28),
    extra: { chest: 'o spikes (chest,-1,4.6,5,0.6) (chest,3,2.4,6,0.6) (chest,6,4,4,0.6) step=1.6 len=2.4 dir=(0,-1,0.2)' },
  }),
  person({
    name: 'pearl_queen',
    about: 'The pearl queen: a great fanned shell for a crown, ropes of pearls, a sabre.',
    body: 'gown', face: 'lady', hair: 'long', way: 'slash', tip: [0, 18],
    mats: { a: '#d8ccc8', f: '#f4ece4', s: '#a06c48:shine1', w: '#2c2024', j: '#70b8d8', d: '#70b8d8', o: '#fff8f4:shine4', q: '#f0c0c8:shine2', e: '#c0f0ff!', i: '#d0e0ec:metal', t: '#70b8d8', l: '#b84c58', g: '#c0f4ff!' },
    hat: `${[-70, -45, -20, 5, 30, 55].map((a, i) => { const q = (a + 90) * Math.PI / 180; return `${i % 2 ? 'o' : 'q'} limb (head,-0.6,4,0,1.4) (head,${(-0.6 + Math.cos(q) * 10).toFixed(1)},${(4 + Math.sin(q) * 10).toFixed(1)},0,2.2) blend=0`; }).join('\n')}\nj shell (head,-0.2,4,0,8,1.2,8) on=sw thick=0.9\no ball (head,3.8,4.4,3,1.4,1.4,1.2) blend=0`,
    held: HELD.sabre(20), off: 'q ball (wq,4,2,-2,2,8,7) blend=0\no shell (wq,4,2,-2,3,9,8) on=q thick=0.6 bands=4',
    extra: { chest: `${[[-0.4, 4.4], [1, 3], [2.6, 2], [4.2, 2.4], [5.4, 3.6]].map(([x, y]) => `o ball (chest,${x},${y},5.4,0.9,0.9,0.9) blend=0`).join('\n')}\n${[[0, 1], [1.8, -0.8], [3.8, -0.8], [5.2, 0.6]].map(([x, y]) => `o ball (chest,${x},${y},6,0.9,0.9,0.9) blend=0`).join('\n')}` },
  }),
  person({
    name: 'frost_jarl',
    about: 'The frost jarl: skin like old ice, a beard stiff with frost, a sword of it.',
    body: 'mail', beard: 'long', hair: 'long', way: 'slash', build: 1.12,
    mats: { a: '#405468', h: '#7c90a4:metal', p: '#34485c', b: '#343c4c', c: '#dce4ec', m: '#6c8098:metal', s: '#94b0c8:shine2', w: '#ecf4fc', j: '#b8d0e4:metal', i: '#90d0f4:glass', e: '#c8f8ff!', g: '#e0ffff!', d: '#4c3c34' },
    cape: { w: 7, rags: true },
    hat: `${HAT.helm()}\n${icicles(6)}`,
    held: `${HELD.sword(30, 2.6)}\n${HELD.runes(30)}`,
    extra: { chest: RUFF('c', 5.6) },
  }),
  person({
    name: 'iron_legate',
    about: 'The iron legate: dead a thousand years in bronze and red, spear and shield.',
    way: 'thrust', tip: [0, 32], hat: HAT.helm('r'),
    mats: { a: '#a87c34:metal', h: '#c89c48:metal', p: '#a02828', b: '#a0b0c0', m: '#c09444:metal', r: '#c82c28', c: '#982428', s: '#98acc0', j: '#ecc868:metal', q: '#a42428', e: '#d8f8ff!', i: '#b0bcc8:metal' },
    cape: { w: 7 },
    held: HELD.spear(27), off: SHIELD('q', 10),
  }),
  person({
    name: 'pale_vestal',
    about: 'The pale vestal: white and gold, and a bowl of fire that never went out.',
    body: 'gown', face: 'lady', way: 'cast', hat: HAT.veil('c'), tip: [0, 22],
    mats: { a: '#dcd4cc', f: '#f8f4ec', c: '#ece4e0', s: '#e0d0cc', j: '#dca840:metal', d: '#dca840', t: '#c89840:metal', e: '#ffd070!', g: '#ff9830!', i: '#dca840:metal', l: '#b86c64' },
    held: HELD.staff(`i ball (wp,0,17.4,0,4.6,2.4,4) blend=0\ni shell (wp,0,18.6,0,6,0.8,6) on=i thick=0.8\n${flame('wp', -1.6, 20.4, 0, 5)}\n${flame('wp', 1.6, 20.4, 0.6, 7)}`),
  }),
  person({
    name: 'deserter_general',
    about: 'The deserter general: dented plate, a torn crest, a scar he earned.',
    beard: 'full', hat: HAT.helm('r'), way: 'slash', tip: [0, 18],
    mats: { a: '#7c7060:metal', h: '#9c9080:metal', p: '#6c2c2c', b: '#44342c', m: '#948874:metal', r: '#8c3830', c: '#6c2c30', s: '#b8845c:shine1', w: '#4c3428', j: '#c89c44:metal', e: '#f8ecd0!', i: '#bcc0c8:metal' },
    cape: { w: 6.8, rags: true },
    held: HELD.sabre(23),
    extra: { chest: 'r limb (chest,-3,5,5,1.7) (chest,1,-1,7,1.7) (hip,3,2,6,1.7) blend=0.6\nk line (chest,3,-1,10) (chest,5,-4,10) w=1', head: 'l line (head,3,2.6,9) (head,4,-1,9) w=1' },
  }),
  person({
    name: 'bone_thane',
    about: 'The bone thane: a skull under whalebone, a rib on his shoulder.',
    body: 'mail', face: 'skull', way: 'slash', build: 1.1, tip: [0, 20],
    mats: { a: '#3c4c54', h: '#687880:metal', p: '#344048', b: '#343440', c: '#4c5c64', j: '#d8ccb0', o: '#ece0c8', m: '#d0c4a8', e: '#90e8ff!', i: '#e4d8bc', d: '#3c3028' },
    cape: { w: 6.4, rags: true },
    hat: `m ball (head,-0.6,3.4,0,5.4,4.6,5.2) blend=0\nk line (head,-4,3,8) (head,3,4,8) w=1\n${[-4, -1.4, 1.2, 3.8].map((x) => `o limb (head,${x},6.4,2,1.3) (head,${x * 1.5},11.4,2.4,0.3) blend=0`).join('\n')}\nm limb (head,4.4,3.6,0,1) (head,5.4,1.4,0,0.7) blend=0`,
    held: HELD.hammer('i', 1.1),
    extra: { over: 'o limb (sh_l,-6,8,3,0.7) (sh_l,-1,8,4.6,1.3) (sh_l,3.6,4,5,1.3) (sh_l,4.6,-2,5,0.6) blend=1\no limb (sh_l,-7,4,4,0.7) (sh_l,-3,5,5.4,1.2) (sh_l,1,1,5.8,1.2) (sh_l,1.4,-4,5.4,0.5) blend=1' },
  }),
  person({
    name: 'whale_priest',
    about: 'The whale priest: a whale\'s skull for a mask, lit from inside.',
    body: 'robe', way: 'cast', hung: [7, 14, 3], tip: [7, 10],
    face: `
      c ball (head,-1.6,1.4,0,5.4,5.6,5.4) blend=1
      c limb (head,-1.6,-3,0,4.8) (neck,-0.6,-2,0,5) blend=1.6
      o ball (head,1,2,0,5,4.4,4.6) blend=1
      o limb (head,4,1.4,0,3) (head,9,-1,0,1.9) (head,13,-3.4,0,0.9) blend=1.4
      k ball (head,2.6,2.2,4,1.9,1.7,1.3) blend=0
      e dot (head,2.8,2.2,8) size=2x2
      k line (head,5,-1.4,7) (head,12,-4,7) w=1
      u line (head,5,2.6,7) (head,10,-0.4,7) w=1`,
    mats: { a: '#2c566c', f: '#3c7088', c: '#dce4e8', s: '#a8bcc8', j: '#e0d4b8', o: '#f0e8d4', e: '#90e8ff!', g: '#ffd880!', l: '#fff4c8!', t: '#6c5844', d: '#3c4854' },
    held: HELD.lamp(14),
  }),
  person({
    name: 'harpoon_queen',
    about: 'The harpoon queen: oiled leather, a red sash, a harpoon of whalebone.',
    body: 'coat', face: 'lady', hair: 'long', way: 'thrust', hat: HAT.tricorn(), tip: [0, 32],
    mats: { a: '#34484c', f: '#d0c4a4', b: '#2c3438', s: '#b88460:shine1', w: '#2c2024', q: '#2c2c34', j: '#e4c060:metal', r: '#b83434', i: '#c4c8d0:metal', t: '#e4d8bc', o: '#c8b488', e: '#f8f0d8!', d: '#4c3024' },
    held: HELD.harpoon(28),
    extra: { chest: 'r shell (hip,0,2,0,9,2,9) on=abf thick=1\nr limb (hip,-4,1,5,1.6) (hip,-6,-7,6,1.7) (hip,-6,-12,6,0.5) blend=0.6' },
  }),
  person({
    name: 'trow_king',
    about: 'The trow king: squat and hunched, a great nose, a crown gone green.',
    body: 'coat', arms: 'bare', beard: 'long', hair: 'wild', way: 'slash', build: 1.3, tip: [0, 20],
    chest: [3, 29], neck: [6, 33], head: [9, 36.4], arm: { at: [3, 32], z: 7.4, el: [1.6, 24], ha: [7.4, 18] },
    face: `
      s ball (head,-0.2,1,0,5,4.8,4.8) blend=1.4
      s limb (head,1,-2,0,3.2) (head,2.8,-2.6,0,2.2) blend=1.4
      s limb (head,3.6,1.4,0,1.6) (head,7,-0.4,0,2.1) (head,7.6,-2,0,1.4) blend=0.8
      s limb (head,-1,0.6,4,1.3) (head,-5,3,5.4,0.4) blend=0.4
      u line (head,1.8,2.8,7) (head,4.6,2.2,7) w=1
      k dot (head,2.4,1,8) size=3x2
      e dot (head,2.8,1,9) size=2x2`,
    mats: { a: '#5c5440', f: '#746a4c', b: '#443c30', s: '#849470:shine1', w: '#4c4838', j: '#a8944c:metal', g: '#80f0b0!', e: '#ffd860!', i: '#7c7c74:stone', d: '#3c3024' },
    hat: HAT.crown('j', 4, 6, 'g'),
    held: HELD.hammer('i', 1.2),
    extra: { chest: 'a ball (chest,-4,3,0,6,5.4,6.6) blend=2' },
  }),
  person({
    name: 'finnman',
    about: 'The finnman: hooded in oiled skins, weed on him, his oar for a staff.',
    body: 'coat', way: 'cast', hat: HAT.hood('c'), face: 'dark', tip: [0, 22],
    mats: { a: '#34505c', f: '#24343c', b: '#2c3840', c: '#406468', s: '#90a8b0', j: '#70d0e0', e: '#90f4ff!', m: '#3c6c4c', d: '#2c2c30', t: '#8c6c48' },
    held: 't limb (wp,0.4,-18,0,1) (wp,0,0,0,1.1) (wp,0,12,0,1.2) blend=0.4\nt ball (wp,0,20,0,3,8.4,1) blend=0\nu line (wp,0,13,4) (wp,0,26,4) w=1\nj limb (wp,-1.4,11,0,1) (wp,1.4,11,0,1) blend=0',
    extra: { chest: WEED },
  }),
  person({
    name: 'selkie_widow',
    about: 'The selkie widow: mourning greys, her spotted sealskin half off her shoulders.',
    body: 'gown', face: 'lady', hair: 'long', way: 'cast', stand: { sh_l: 36, el_l: 50 }, arms: 'cloth',
    mats: { a: '#5c6878', f: '#74808c', s: '#dcd0cc', w: '#282430', j: '#a8c0cc', d: '#444c5c', c: '#8c98a0', q: '#54606c', e: '#a0d8ff!', g: '#c0f0ff!', l: '#a86870' },
    extra: {
      head: 'g line (head,2.6,-1,9) (head,3,-3,9) w=1',
      over: `c limb (chest,2,4.6,6,1.8) (chest,-3,5,5,3) (chest,-7,1,2,4) (hip,-7,0,2,4.4) (rb1,-8,0,2,3.6) (rb2,-11,-1,2,1.4) blend=2\n${[[-4, 4, 9], [-7, 0, 8], [-8, -4, 8]].map(([x, y, z]) => `q ball (chest,${x},${y},${z},1.5,1.2,0.9) blend=0`).join('\n')}\nq ball (hip,-7,-3,7,1.6,1.3,0.9) blend=0\nq ball (rb1,-9,0,6,1.4,1.2,0.9) blend=0`,
    },
  }),
  person({
    name: 'the_wrecker',
    about: 'The wrecker: black oilskins, and a false light held out to the sea.',
    body: 'coat', beard: 'full', hair: 'short', way: 'cast', hat: HAT.tricorn('u'), hung: [7, 8, 3], tip: [7, 4],
    mats: { a: '#343844:shine3', f: '#4c4c54', b: '#2c2c34', s: '#b48860:shine1', w: '#3c2c28', q: '#242430:shine2', j: '#c89c48:metal', e: '#f8f0d0!', g: '#ffc840!', l: '#fff4c0!', t: '#5c4434', d: '#2c2424', i: '#a8acb8:metal' },
    held: HELD.lamp(8).replace('0,-16,0', '0,-4,0'),
    extra: { chest: 'j limb (hip,-3,2,6.4,1.4) (hip,-1.4,2.4,6.8,1.4) blend=0\ni blade (hip,-3,1,6.6) (hip,-7,-6,6.6) (hip,-9,-13,6.6) w=1.8 form=leaf dir=(1,-0.4,0)' },
  }),
  person({
    name: 'beacon_keeper',
    about: 'The beacon keeper: a white beard under a hood, the skerry lamp on a pole.',
    body: 'coat', beard: 'long', way: 'cast', hat: HAT.hood('c'), tip: [0, 22],
    mats: { a: '#44586c', f: '#2c3848', b: '#2c3440', c: '#50687c', s: '#b8a898', w: '#e8ecf0', j: '#b89858:metal', e: '#fff0b0!', g: '#ffd860!', l: '#fffbe0!', d: '#34302c', t: '#6c5440', i: '#6c747c:metal' },
    held: HELD.staff('i box (wp,0,16,0,4,1,3.4) blend=0\ng box (wp,0,20,0,3,3.4,2.6) blend=0\nl ball (wp,0,20,2.4,1.6,2.2,1) blend=0\ni limb (wp,-3,16,2,0.7) (wp,-3,24,2,0.7) blend=0\ni limb (wp,3,16,2,0.7) (wp,3,24,2,0.7) blend=0\ni limb (wp,0,24,0,4) (wp,0,28,0,0.8) blend=0'),
  }),
  person({
    name: 'banshee', drop: ['behind'],
    about: 'The banshee: mist and grey rags, her hair streaming, her mouth open.',
    body: 'shroud', arms: 'claw', hair: 'wild', way: 'cast', floats: true, hip: [0, 24], chest: [0.6, 34], neck: [1.2, 39.6], head: [2, 44.4], arm: { at: [-0.2, 37], z: 6, el: [-1.8, 29.6], ha: [3.4, 23.6] }, stand: { sh_l: 60, el_l: 20, sh_r: 40, el_r: 20 },
    face: `
      s ball (head,-0.2,1,0,4.2,4.6,4) blend=1.4
      s limb (head,1,-2.4,0,2.6) (head,2.4,-5,0,1.6) blend=1.4
      s limb (head,3.8,1,0,0.7) (head,4.6,-0.2,0,0.7) blend=0.6
      k ball (head,3,-3,2.4,1.7,2.4,1.4) blend=0
      k ball (head,2.6,1.4,3.4,1.7,1.9,1.2) blend=0
      e dot (head,2.8,1.4,8) size=2x2`,
    mats: { a: '#98a8b8', f: '#c0ccd8', s: '#dce4ec', w: '#f0f4f8', e: '#80ffff!', l: '#f4fcff', j: '#c0ccd8' },
  }),
  person({
    name: 'hungry_ghost', drop: ['behind'],
    about: 'The hungry ghost: a swollen belly on a neck like a thread.',
    body: 'shroud', arms: 'claw', way: 'cast', floats: true, stand: { sh_l: 60, el_l: 30, sh_r: 44, el_r: 30 },
    hip: [0, 22], chest: [0.6, 31], neck: [4, 39], head: [7, 45], arm: { at: [0.6, 33], z: 6, el: [-1.4, 26], ha: [4, 20] },
    face: `
      s limb (chest,1,4,0,1.8) (neck,1.2) (head,-1,-3,0,1.4) blend=1
      s ball (head,0,1.4,0,5,5,4.6) blend=1
      s limb (head,2.4,-1.6,0,2.4) (head,4.6,-3,0,1.1) blend=1
      k dot (head,5.4,-3.2,6) size=1x1
      k ball (head,2.8,1.4,3.6,2,2,1.4) blend=0
      e dot (head,3,1.4,8) size=2x2
      w coat (head,-3,3,0,4) on=s len=6 w=1.3 step=2.4 lift=0.5 dir=(-1,-0.4,0)`,
    mats: { a: '#5c8c78', f: '#78a890', s: '#a0ccb0:shine1', w: '#3c5c50', e: '#f0fff8!', l: '#e0f0d0', j: '#78a890' },
    extra: { chest: 's ball (hip,2.4,3,0,8,7,7.4) blend=1\nu line (hip,3,-1,10) (hip,4.6,3,10) w=1\nu dot (hip,7,2.4,11) size=1x1' },
  }),
  person({
    name: 'sea_trow',
    about: 'The sea trow: green and dripping, weed for hair and beard.',
    body: 'bare', legs: 'bare', beard: 'long', hair: 'wild', way: 'pound', build: 1.2,
    chest: [2.6, 29.4], neck: [5, 33.6], head: [8, 37], arm: { at: [2.4, 32.4], z: 7.4, el: [0, 23.6], ha: [5, 15] },
    face: `
      s ball (head,-0.2,1,0,5,4.8,4.8) blend=1.4
      s limb (head,1,-2,0,3) (head,2.8,-2.6,0,2.1) blend=1.4
      s limb (head,3.6,1.4,0,1.4) (head,6.6,-0.4,0,1.7) blend=0.8
      s limb (head,-1,0.6,4,1.3) (head,-5,3.4,5.4,0.4) blend=0.4
      u line (head,1.8,2.8,7) (head,4.6,2.2,7) w=1
      k dot (head,2.4,1,8) size=3x2
      e dot (head,2.8,1,9) size=2x2`,
    mats: { s: '#649474:shine3', b: '#649474:shine2', p: '#3c5c48', a: '#3c5c48', w: '#2c6440', m: '#38784c', d: '#4c4838', e: '#f0ffa0!', j: '#8c8c5c' },
    extra: { chest: 's ball (chest,-4,3,0,6,5.4,6.6) blend=2\nm coat (hip,0,0,0,8) on=ps len=8 w=1.5 step=2.1 lift=0.2 dir=(0,-1,0)' },
  }),
];
