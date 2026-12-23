// The people of the old places, quick and dead: guards, monks, miners,
// bandits, ghosts. On the masters' own bones and in their wardrobe, at a
// person's size, with a bigger head.
//   (See art/rig/wardrobe.mjs for the letters: a what's on its body, s
// skin, w hair, q a hat, c a cloak, d leather, i steel, g what glows.)
import { person, HAT, HELD, RUFF } from './rig/wardrobe.mjs';
import { small } from './rig/small.mjs';
import { P } from './rig/figure.mjs';

export const file = 'small_folk';
export const key = 'SMALL_FOLK';
export const about = 'The people of the old places, quick and dead, every frame of what they do.';

const TARGE = 'q ball (wq,4,2,-2,2.8,8.6,8) blend=0\nj ball (wq,6.6,2,-2,1.6,2.2,2.2) blend=0';
const folk = (o, s = {}) => small(person({ scale: 0.6, ...o, mats: { e: '#f8f0d0!', g: '#ffe8a0!', q: '#6c5038', c: '#4c4650', m: '#8c98a4:metal', r: '#a03c30', ...o.mats } }), { head: 1.26, held: 1.1, ...s });
// (Fists up; a shield held out before it.)
const FISTS = { sh_l: 30, el_l: 44, sh_r: 52, el_r: 30 };
const GUARD = { sh_r: 40, el_r: 30, wq: -68 };
// Gone down: `x`, `y` how far its hips are moved, `t` how it leans.
const down = (y, q, n = 4) => ({ n, once: false, keys: [[0, { 'hip.move': P(0, y), ...q }]], rules: ['wave [chest] amp=1'] });
const HAIR = '#4c3828';
const miner = 'q ball (head,-0.6,3.8,0,5.2,3.6,5) blend=0\nq limb (head,-5.4,2.6,0,1) (head,0,2.4,5,1.2) (head,6.6,2,0,1) blend=0\ng ball (head,4.4,5,2,1.8,1.8,1.6) blend=0';

export default [
  // ---------------------------------------------------- the barrows
  folk({
    name: 'hearthguard',
    about: 'A hearthguard: dead at their post, round shield and spear, a horned helm.',
    body: 'mail', way: 'thrust', face: 'skull', beard: 'full',
    mats: { a: '#4c5c70:metal', h: '#6c8094:metal', b: '#34303c', o: '#b0a890', m: '#7c8c9c:metal', w: '#8c8478', e: '#80e8ff!', q: '#b07830', j: '#d8a840:metal' },
    hat: `${HAT.helm()}\no limb (head,-3,6,3,1.4) (head,-5,9.6,4,1.1) (head,-3.6,13,4,0.4) blend=0.4`,
    held: HELD.spear(26), off: TARGE, stand: GUARD,
    also: { rest: down(-14, { chest: -34, neck: -20, sh_l: 40, el_l: 30, wp: -20, th_l: 60, th_r: 50 }) },
  }),
  folk({
    name: 'bone_thrall',
    about: 'A bone thrall: a skeleton in what\'s left of a shroud, a thighbone for a club.',
    body: 'bare', way: 'slash', face: 'skull', arms: 'claw', legs: 'bare', scale: 0.5, belt: false,
    mats: { a: '#5c5448', p: '#5c5448', s: '#d8d0b8', o: '#e0d8c0', b: '#cfc7ae', l: '#e8e0cc', e: '#ff8040!', i: '#ece4d0', n: '#2c2430', d: '#74685c', j: '#74685c' },
    extra: { chest: `n ball (chest,0,0,0,6.8,6.4,6.8) blend=0\nn limb (hip,0,0,0,5) (hip,0,6,0,5) blend=0\n${[3.4, 0.4, -2.6].map((y) => `s limb (chest,-5,${y + 1},4,1) (chest,1,${y},8,1.1) (chest,6,${y - 0.6},4,1) blend=0`).join('\n')}\ns limb (hip,-2.4,0,4,1.3) (chest,-3,-4,4,1.3) blend=0\na coat (hip,0,-1,2,6) on=pn len=7 w=2 step=2.4 lift=0.2 dir=(-0.2,-1,0)` },
    held: 'i limb (wp,0,-3,0,1.2) (wp,0,14,0,1.3) blend=0\ni ball (wp,-1.3,15.4,0,1.9,1.9,1.7) blend=0\ni ball (wp,1.5,15.4,0,1.9,1.9,1.7) blend=0',
    also: { rest: down(-15, { chest: -58, neck: -30, sh_l: 50, el_l: 10 }) },
  }),
  // ---------------------------------------------------- the mines
  folk({
    name: 'lost_miner',
    about: 'A lost miner: grey with dust, his lamp still lit, his pick on his shoulder.',
    body: 'coat', way: 'slash', face: 'man', beard: 'full',
    mats: { a: '#6c5c48', h: '#8c7c60', b: '#4c4438', s: '#98a088', w: '#807868', q: '#8c6c30:metal', g: '#ffb040!', e: '#d8ff90!', i: '#8c98a4:metal' },
    hat: miner, held: HELD.pick,
    also: { rest: down(-15, { chest: -50, neck: -20, sh_l: 60, el_l: 20, wp: -10 }) },
  }),
  folk({
    name: 'knocker',
    about: 'A knocker: a little old man of the seams, big-eared, a hammer for the walls.',
    body: 'mail', way: 'slash', face: 'man', beard: 'long', scale: 0.4,
    mats: { a: '#5c6474', h: '#7c8494', b: '#3c3c48', s: '#a89c94', w: '#d8d4cc', q: '#6c4a34', g: '#ffd070!', e: '#ffe890!', i: '#98a0a8:metal' },
    hat: `${miner}\ns limb (head,-1.4,0.4,4,1.4) (head,-5,2.4,5.6,0.5) blend=0`, held: HELD.hammer('i', 0.8),
  }, { head: 1.6 }),
  // ---------------------------------------------------- the crypts
  folk({
    name: 'entombed',
    about: 'One of the entombed: a knight walled up in his plate, sword and blue shield.',
    body: 'plate', way: 'slash', face: 'dark',
    mats: { a: '#3c4454:metal', h: '#6c7888:metal', p: '#3c5488', b: '#303444:metal', m: '#74808e:metal', e: '#a0f0ff!', q: '#3858a0', j: '#c8a040:metal', r: '#3858a0' },
    hat: HAT.great(), held: HELD.sword(22, 2), off: TARGE, stand: GUARD,
  }),
  folk({
    name: 'mourner',
    about: 'A mourner: a black veil, and nobody under it; it drifts, and weeps.',
    body: 'shroud', way: 'cast', face: 'dark', floats: true,
    mats: { a: '#34303c', f: '#4c4658', c: '#282430', s: '#a8a0b0', e: '#c8d0ff!', j: '#6c6478' },
    hat: HAT.veil('c'), stand: { sh_l: 60, el_l: 60, sh_r: 56, el_r: 64 },
  }),
  folk({
    name: 'sexton',
    about: 'The sexton: a broad hat, a sack of what he digs for, a spade.',
    body: 'coat', way: 'slash', face: 'man', hair: 'short',
    mats: { a: '#5c4a34', b: '#3c3428', s: '#a09c80', w: '#3c342c', q: '#3c3024', c: '#8c7444', e: '#ffd060!', i: '#8c949c:metal' },
    hat: 'q shell (head,-0.4,3.8,0,8.4,1.4,8) on=sw thick=1.2\nq ball (head,-0.6,6,0,4.4,3.4,4.4) blend=0',
    extra: { back: 'c ball (chest,-7.6,2,0,5.2,6.6,5) blend=0\nc limb (chest,-5,8,2,1.4) (chest,1,7,5,1) blend=0\nd limb (chest,-7,7.6,3,0.9) (chest,-4,8.6,3,0.9) blend=0' },
    held: 't limb (wp,0,-8,0,0.9) (wp,0,14,0,0.9) blend=0\ni box (wp,0,18,0,3.4,4.6,0.9) blend=0.4\ni limb (wp,-2.6,22,0,0.9) (wp,0,24,0,0.9) (wp,2.6,22,0,0.9) blend=0.4',
  }),
  folk({
    name: 'cantor',
    about: 'A cantor: grey robes, a drowned face under the hood, a gilt staff.',
    body: 'robe', way: 'cast', face: 'dark',
    mats: { a: '#6c6c7c', f: '#dcd8d0', c: '#585868', s: '#a0a4b0', j: '#d0a848:metal', e: '#e0f0ff!', t: '#a87c38', g: '#ffe890!' },
    hat: HAT.hood('c'), held: HELD.staff('j ball (wp,0,17.4,0,2.4,2.4,1.6) blend=0\ng dot (wp,0,17.4,4) size=1x1'),
  }),
  folk({
    name: 'penitent',
    about: 'A penitent: a ghost bent over its clasped hands, pale as water.',
    body: 'shroud', way: 'cast', face: 'dark', floats: true, scale: 0.5,
    mats: { a: '#88b0b0', f: '#b0d4d0', c: '#74a0a4', s: '#c0e0dc', k: '#40686c!', e: '#e8ffff!' },
    hat: HAT.hood('c'), stand: { chest: -18, neck: -12, sh_l: 50, el_l: 74, sh_r: 46, el_r: 76 }, alpha: 200,
  }),
  // ---------------------------------------------------- the holdouts
  folk({
    name: 'lookout',
    about: 'A lookout: lean, in a green hood, with a brass glass and a knife.',
    body: 'coat', way: 'slash', face: 'man', short: true,
    mats: { a: '#5c4430', b: '#40382c', c: '#3c5834', s: '#c08c60', e: '#f8f0d0!', i: '#b0bcc8:metal', j: '#d0a040:metal' },
    hat: HAT.hood('c'), held: HELD.knife,
    off: 'j limb (wq,0,0,0,1.6) (wq,6,2,0,2) blend=0\nj limb (wq,6,2,0,1.5) (wq,13,4.4,0,1.7) blend=0\ng ball (wq,13.4,4.6,0,0.8,1.8,1.6) blend=0',
  }),
  folk({
    name: 'houndmaster',
    about: 'The houndmaster: bald and red-bearded, a grey jerkin, a chain in his fist.',
    body: 'mail', way: 'slash', face: 'man', beard: 'full', build: 1.15, hung: [0, 0, 3.4],
    mats: { a: '#5c5c64', h: '#74747c', b: '#40342c', s: '#d09870', w: '#b04c28', i: '#98a0a8:metal', m: '#4c3428' },
    held: HELD.flail(1), extra: { chest: RUFF('m', 4.6) },
  }),
  folk({
    name: 'bruiser',
    about: 'A bruiser: all belly and shoulders, and a barn door for a shield.',
    body: 'bare', way: 'pound', face: 'man', beard: 'moustache', build: 1.5, scale: 0.66, arm: { at: [-0.6, 34], z: 9, el: [-2.8, 25.6], ha: [4, 18] }, stand: FISTS,
    mats: { a: '#5c4030', p: '#5c4030', b: '#483428', s: '#d08c60', w: '#382820', q: '#8c5c34', j: '#7c8490:metal', d: '#40302a' },
    extra: { chest: 's ball (hip,2.6,5,0,11,8.4,9) blend=2\ns ball (chest,-0.6,1.4,0,9.6,7.4,9.6) blend=2\nd limb (chest,-6,6,7,1.4) (chest,2,-1,11,1.4) (hip,8,4,8,1.4) blend=0\nu line (hip,6,1,12) (hip,12,2.4,10) w=1', over: 'q box (chest,15,-8,1,2.4,17,9) blend=0\nj box (chest,15,3,1,3,1.4,9.4) blend=0\nj box (chest,15,-19,1,3,1.4,9.4) blend=0\nu line (chest,15,8,12) (chest,15,-24,12) w=1' },
    stand: { sh_l: 20, el_l: 36, sh_r: 50, el_r: 20 },
  }, { head: 1.1 }),
  folk({
    name: 'captive',
    about: 'A captive: on their knees in rags, their wrists tied.',
    body: 'coat', way: 'cast', face: 'lady', hair: 'long', scale: 0.52, lunge: 1,
    mats: { a: '#74688c', b: '#5c5048', s: '#d09c74', w: '#5c3c28', l: '#a85c50', t: '#c8b080', d: '#7c6c4c' },
    stand: { 'hip.move': P(0, -9), chest: -10, neck: -8, sh_l: 34, el_l: 40, sh_r: 32, el_r: 42 },
    extra: { over: 't limb (ha_l,-0.8,1.6,2,1) (ha_l,1.6,0.6,2.4,1) blend=0' },
  }),
  // ---------------------------------------------------- the Kavorent's
  folk({
    name: 'archivist',
    about: 'An archivist: a robe of blue alloy, a hood with a light in it, a book held to it.',
    body: 'robe', way: 'cast', face: 'dark',
    mats: { a: '#3c5870:metal', f: '#5c7c94:metal', c: '#486884:metal', s: '#7c98ac:metal', j: '#8cb4c8:metal', d: '#2c3c50', e: '#80f0ff!', g: '#80f0ff!', q: '#24344c' },
    hat: HAT.hood('c'), stand: { sh_l: 34, el_l: 60, sh_r: 40, el_r: 56 },
    extra: { over: 'q box (ha_l,2.6,2,0,1.4,4.6,3.6) tilt=(-14,0,0) blend=0\ng dot (ha_l,2,2.6,6) size=2x2' },
  }),
  // ---------------------------------------------------- the forges
  folk({
    name: 'hob',
    about: 'A hob: a brown face, a leather cap, a leaf for a coat.',
    body: 'coat', way: 'cast', face: 'man', beard: 'full', scale: 0.42,
    mats: { a: '#5c7c34', f: '#c84c30', b: '#6c4830', s: '#b07c50', w: '#c87c38', q: '#5c3c28', e: '#ffe890!', d: '#4c3424' },
    hat: 'q ball (head,-0.8,3.8,0,5.2,3.4,4.8) blend=1\nq limb (head,-1,6,0,3.6) (head,-3,11,0,1.8) (head,-6.4,13,0,0.6) blend=1.4\ns limb (head,-1.4,0.4,4,1.4) (head,-5,2.6,5.6,0.5) blend=0',
  }, { head: 1.6 }),
  folk({
    name: 'ash_smith',
    about: 'An ash-smith: a leather apron burnt through, coals under the skin, a hammer.',
    body: 'bare', way: 'slash', face: 'man', beard: 'full', build: 1.25,
    mats: { a: '#5c4438', p: '#7c5030', b: '#3c3230', s: '#8c7468', w: '#c8c0b8', q: '#7c5030', g: '#ff8030!', e: '#ffb040!', i: '#707c88:metal' },
    held: HELD.hammer('i', 1.1),
    extra: { chest: 'q limb (chest,3.4,1,1,3.8) (hip,4.4,2,1,3.8) (hip,3.6,-8,1,4) blend=1\nq limb (chest,4,5,3,0.9) (chest,-2,7,4,0.9) blend=0\ng dot (chest,-3,0,9) size=2x1\ng dot (sh_l,0,-3,7) size=1x2' },
  }),
  folk({
    name: 'iron_warden',
    about: 'An iron warden: a suit of black iron as wide as a door, a fire banked in it.',
    body: 'plate', way: 'pound', face: 'dark', build: 1.5, scale: 0.68, arm: { at: [-0.6, 34], z: 9, el: [-3, 25.6], ha: [3.6, 17.4] }, stand: FISTS,
    mats: { a: '#3c4050:metal', h: '#646c80:metal', p: '#343848:metal', b: '#343848:metal', m: '#5c6478:metal', j: '#a07838:metal', e: '#ff9030!', g: '#ff9030!', s: '#646c80:metal' },
    hat: HAT.great(),
    extra: {
      chest: 'h ball (chest,0.4,0.6,0,9.8,8,9) blend=0\nj shell (chest,0.6,-3,0,10,1.3,10) on=h thick=0.8\nd box (chest,5,1,5,1.6,2.6,2.8) blend=0\ng dot (chest,5,2,9) size=2x1\ng dot (chest,5,0,9) size=2x1',
      arms: (s, k, c) => `${c('h')} box (ha_${s},0.6,-1,0,3.8,3.8,3.6) round=1 blend=0`,
    },
  }, { head: 1.05 }),
  // ---------------------------------------------------- the sea
  folk({
    name: 'drowned_diver',
    about: 'A drowned diver: a brass helmet, weed on the suit, an air hose cut short.',
    body: 'mail', way: 'thrust', face: 'dark',
    mats: { a: '#3c5c5c', h: '#54787a', b: '#34504c', s: '#7ca094', q: '#a88444:metal', j: '#c89c50:metal', g: '#b0ffe0!', e: '#b0ffe0!', m: '#4c8440', i: '#a0b0b4:metal' },
    hat: 'q ball (head,0,1.6,0,5.8,5.8,5.6) blend=0\nj shell (head,0,-3.6,0,7,1.4,7) on=q thick=1\nk ball (head,3.4,1.6,2.6,2.8,3,2.8) blend=0\ng dot (head,3.6,2,9) size=2x2\nj limb (head,-3,6.4,0,1.2) (head,-7,5,0,1.2) (chest,-9,0,0,1.2) (chest,-10,-7,0,1) blend=0.6',
    extra: { chest: 'm coat (chest,-3,3,4,4) on=ah len=6 w=1.4 step=3 lift=0.3 dir=(0.1,-1,0)' },
    held: HELD.knife, short: true,
    also: { rest: down(-16, { chest: -72, neck: -10, sh_l: 60, el_l: 10 }) },
  }),
  // ---------------------------------------------------- the catacombs
  folk({
    name: 'aquilifer',
    about: 'An aquilifer: a lion\'s skin over his helm, red tunic, the gilt eagle on its pole.',
    body: 'mail', way: 'cast', face: 'skull',
    mats: { a: '#8c949c:metal', h: '#aab2ba:metal', p: '#a83028', b: '#b0a088', o: '#c8bca0', s: '#c8bca0', q: '#c08840', r: '#a06c30', j: '#f0c040:metal', e: '#ffc060!', t: '#6c4c30' },
    hat: 'q ball (head,-0.8,3.6,0,5.6,4.4,5.2) blend=0\nq ball (head,4,4.6,0,2.6,1.9,2.8) blend=1\nq ball (head,-1,7.4,3,1.4,1.4,1) blend=0\nr limb (head,-3,0.4,0,4.6) (neck,-4,-3,0,4.8) (chest,-6,-4,0,3) blend=1\nr coat on=r len=3 w=1.7 step=2.2 lift=0.4 dir=(-0.4,-1,0)',
    held: HELD.staff('j ball (wp,0,18,0,1.6,2.4,1.6) blend=0\nj limb (wp,0,19,0,1.2) (wp,-4,22.4,0,1.1) (wp,-7,21.4,0,0.4) blend=0.4\nj limb (wp,0,19,0,1.2) (wp,4,22.4,0,1.1) (wp,7,21.4,0,0.4) blend=0.4\nj limb (wp,0,20,0,1.1) (wp,-1.6,22,0,0.9) blend=0'),
  }),
  folk({
    name: 'lemur',
    about: 'A lemur: a hungry shade of the catacombs, a hole for a mouth.',
    body: 'shroud', way: 'cast', floats: true, arms: 'claw', scale: 0.56,
    face: 's ball (head,0,0.6,0,4.6,5.4,4.4) blend=1\nk ball (head,2,1.8,3.4,1.5,1.7,1) blend=0\nk ball (head,2.8,-2.4,3,1.7,2.4,1) blend=0\ne dot (head,2,1.8,8) size=1x1',
    mats: { a: '#74848c', f: '#8ca0a4', s: '#a8bcbc', l: '#c8dcdc', k: '#2c3840!', e: '#ffffff!' }, alpha: 215,
    stand: { sh_l: 56, el_l: 20, sh_r: 40, el_r: 24 },
  }),
  folk({
    name: 'fossor',
    about: 'A fossor: one who dug the catacombs and is digging yet, bent, a lamp and a mattock.',
    body: 'coat', way: 'slash', face: 'man', hair: 'short',
    mats: { a: '#8c5c38', b: '#4c4038', s: '#a4a090', w: '#5c544c', q: '#7c5434', g: '#ffc050!', e: '#ffd070!', i: '#8c949c:metal' },
    hat: 'q ball (head,-0.8,3.8,0,5,3.2,4.8) blend=0\nq limb (head,-4.6,2,2,1) (head,3.8,2.6,2.6,1) blend=0', stand: { chest: -12, neck: 8 },
    held: HELD.pick,
  }),
  // ---------------------------------------------------- the vault
  folk({
    name: 'drummer',
    about: 'A clay drummer: terracotta, his topknot, a red drum slung before him.',
    body: 'mail', way: 'slash', face: 'man', short: true,
    mats: { a: '#8c5838:stone', h: '#a86c44:stone', p: '#a06040:stone', b: '#8c5838:stone', s: '#c08458:stone', w: '#54342c', r: '#b83830', q: '#e0d0ac', j: '#d0a040', d: '#74442c', t: '#6c4430', i: '#c89860', e: '#f0d8b0!' },
    hat: 'w ball (head,-1.4,3.2,0,4.6,3.6,4.4) blend=0\nw ball (head,-2.6,8,0,2.3,2.6,2.3) blend=0',
    extra: { over: 'r ball (hip,8,5,4,3.8,5,5) blend=0\nq ball (hip,8,9.4,4,3.6,1,4.8) blend=0\nj limb (hip,4.6,8,8,0.7) (hip,11.4,8,6,0.7) blend=0\nj limb (hip,4.6,2,8,0.7) (hip,11.4,2,6,0.7) blend=0' },
    held: 't limb (wp,0,-1,0,0.9) (wp,0,9,0,0.8) blend=0\ni ball (wp,0,10,0,1.6,1.6,1.6) blend=0',
  }),
  folk({
    name: 'artisan',
    about: 'A sealed artisan: buried with his work, wrapped, the colour of the clay.',
    body: 'coat', way: 'cast', face: 'dark', hair: 'bun',
    mats: { a: '#8c8c64', f: '#a8a478', b: '#74704c', s: '#a4a07c', w: '#5c5c40', j: '#74744c', d: '#5c583c', k: '#44482c!', e: '#e8f0a0!' },
    extra: { head: 's ball (head,-0.6,1.6,0,4.7,4.9,4.4) blend=1\nk ball (head,3,1.4,2.6,1.6,1.4,1.4) blend=0\ne dot (head,3,1.4,8) size=1x1\nu line (head,-4,3.4,7) (head,4,2.8,7) w=1\nu line (head,-3,-1.4,7) (head,4,-2,7) w=1' },
    stand: { chest: -10, sh_l: 40, el_l: 40, sh_r: 34, el_r: 44 },
  }),
  // ---------------------------------------------------- the salt
  folk({
    name: 'salt_raker',
    about: 'A salt raker: crusted white to the eyes, a wooden rake.',
    body: 'coat', way: 'thrust', face: 'man', hair: 'wild',
    mats: { a: '#c8c4c0', f: '#e8e4e0', b: '#a8a4a4', s: '#d8d0cc', w: '#f0ecec', d: '#9c9490', j: '#b8b0a8', e: '#ff90a8!', t: '#8c6c50', o: '#f4f0f0' },
    extra: { chest: 'o limb (chest,-4,4,3,1.6) (chest,-7,9,3,0.4) blend=0\no limb (chest,-5,0,4,1.4) (chest,-10,3,4,0.3) blend=0' },
    held: 't limb (wp,0,-15,0,0.9) (wp,0,20,0,0.9) blend=0\nt limb (wp,-4.6,20,0,1) (wp,4.6,20,0,1) blend=0\nt limb (wp,-4.4,20,0,0.8) (wp,-4.4,24,0,0.5) blend=0\nt limb (wp,0,20,0,0.8) (wp,0,24,0,0.5) blend=0\nt limb (wp,4.4,20,0,0.8) (wp,4.4,24,0,0.5) blend=0',
  }),
  // ---------------------------------------------------- the hollow hill
  folk({
    name: 'changeling',
    about: 'A changeling: a child\'s shape, not quite; grey skin, ears too long, eyes all one colour.',
    body: 'coat', way: 'cast', face: 'dark', scale: 0.44, arms: 'claw',
    mats: { a: '#6c7c6c', f: '#8ca08c', b: '#54605c', s: '#b0c0b0', w: '#40504c', l: '#e0f0e0', e: '#d8fff0!', d: '#4c4438' },
    extra: { head: 's ball (head,0,1,0,5,5.2,4.7) blend=1\ns limb (head,-1.4,1.4,4,1.6) (head,-6,4.6,5.6,0.4) blend=0\nk ball (head,2.6,0.8,3.4,1.7,2.1,1.2) blend=0\ne dot (head,2.8,1.4,8) size=1x1\nk line (head,1.8,-2.8,7) (head,4.4,-2.6,7) w=1\nw ball (head,-1.6,4,0,4.6,3,4.6) blend=0' },
  }, { head: 1.6 }),
  // ---------------------------------------------------- the broch
  folk({
    name: 'trowie',
    about: 'A trowie: a small grey trow, hunched, a snout and long arms, in a sealskin.',
    body: 'bare', way: 'pound', arms: 'claw', legs: 'bare', scale: 0.46, build: 1.2,
    face: 's ball (head,-0.6,1,0,5,4.8,4.6) blend=1.4\ns limb (head,2,-0.6,0,3) (head,6.6,-1.6,0,1.9) blend=1.4\nk dot (head,8,-0.8,6) size=2x2\nk line (head,2.6,-3,7) (head,7,-3,7) w=1\nl limb (head,4,-3,3,0.7) (head,4.2,-4.8,3,0.2) blend=0\ns limb (head,-1.4,2,4,1.6) (head,-6.4,5,5,0.4) blend=0\nk dot (head,2.4,1.8,7) size=3x2\ne dot (head,2.6,1.8,8) size=2x2', stand: FISTS,
    mats: { a: '#5c5044', p: '#54483c', b: '#74786c', s: '#84887c', w: '#4c443c', l: '#e8e0c8', e: '#ffe060!', d: '#3c342c', q: '#54483c' },
    stand: { chest: -30, neck: 24, head: 6, sh_l: 34, sh_r: 30 },
    extra: { chest: 'q ball (chest,-2,1,0,7.4,7,7.6) blend=0\nq coat on=q len=3.6 w=1.8 step=2.4 lift=0.4 dir=(-0.4,-1,0)' },
  }, { head: 1.3 }),
  folk({
    name: 'lantern_bearer',
    about: 'A lantern-bearer: a sea-coat, a red cap, a lantern on a crook to draw ships in.',
    body: 'coat', way: 'cast', face: 'man', hair: 'short', hung: [7, -3.4, 2.4],
    mats: { a: '#345048', b: '#34343c', s: '#a0a894', w: '#5c4c40', q: '#b83430', j: '#4c5460:metal', g: '#ffc850!', l: '#fff4c0!', e: '#ffe890!', t: '#6c4c34' },
    hat: 'q ball (head,-0.8,4,0,4.8,3.6,4.6) blend=0\nq limb (head,-4.4,2.4,2,1.2) (head,3.6,2.8,2.6,1.2) blend=0\nq ball (head,-2.4,8,0,1.5,1.5,1.5) blend=0',
    held: HELD.lamp(12),
  }, { held: 1 }),
  // ---------------------------------------------------- the athanor
  folk({
    name: 'quicksilver_homunculus',
    about: 'A homunculus of quicksilver: a small bright man poured, not born.',
    body: 'bare', way: 'pound', arms: 'bare', legs: 'bare', scale: 0.46,
    face: 's ball (head,0,1,0,5,5.2,4.7) blend=1\nk ball (head,2.6,1.4,3.2,1.5,1.9,1.2) blend=0\ne dot (head,2.8,1.8,8) size=1x1', stand: FISTS,
    mats: { a: '#b8c4d0:metal', p: '#a8b4c4:metal', b: '#b0bccc:metal', s: '#c4d0dc:metal', d: '#98a8b8:metal', j: '#d8e4ec:metal', k: '#2c3444!', e: '#ffffff!' },
  }, { head: 1.4 }),
  folk({
    name: 'alembic_golem',
    about: 'An alembic golem: clay limbs, a green flask for a belly, copper bands and a spout.',
    body: 'bare', way: 'pound', build: 1.35, arms: 'bare', legs: 'bare', scale: 0.64, arm: { at: [-0.6, 34], z: 8.4, el: [-2.8, 25.6], ha: [4, 17.6] },
    face: 's ball (head,-0.2,1,0,4.6,4.4,4.4) blend=1\nj shell (head,0,3.4,0,6,1.2,6) on=s thick=0.8\nj limb (head,-1,5,0,1.6) (head,-3,8,0,1.3) (head,-8,7,0,1) (head,-10,3,0,0.8) blend=1\nk dot (head,2.4,1,7) size=3x2\ne dot (head,2.6,1,8) size=2x2', stand: FISTS,
    mats: { a: '#8c5434:stone', p: '#7c4830:stone', b: '#8c5434:stone', s: '#a86440:stone', d: '#c88444:metal', j: '#d08c48:metal', g: '#70f090!', q: '#48b868:shine4', l: '#d0ffd8!', e: '#a0ffb0!' },
    extra: { chest: 'q ball (hip,1.4,5.6,0,9,8.2,7.6) blend=0\ng ball (hip,1.8,4,3,6,4.4,5.4) blend=0\nl dot (hip,0,7,9) size=1x1\nl dot (hip,4,4,9) size=1x1\nj shell (hip,1.4,11,0,9,1.3,9) on=q thick=0.9\nj shell (hip,1.4,0,0,9,1.3,9) on=qg thick=0.9' },
  }, { head: 1.1 }),
  folk({
    name: 'sulphur_imp',
    about: 'A sulphur imp: yellow as brimstone, horned, a tail with a flame at the end of it.',
    body: 'bare', way: 'cast', arms: 'claw', legs: 'bare', scale: 0.44,
    joints: ['tl0 (-4,20,0) parent=hip', 'tl1 (-9,17,0) parent=tl0', 'tl2 (-14,20,0) parent=tl1', 'tl3 (-16,26,0) parent=tl2'], springs: ['tl1,tl2,tl3'], idle: ['wave [tl0] amp=14'], walk: ['wave [tl0] amp=16 cycles=2'],
    face: 's ball (head,0,1,0,4.8,4.8,4.4) blend=1.2\ns limb (head,2,-1.4,0,2.8) (head,5,-2,0,1.6) blend=1\nd limb (head,0,5,2.6,1.3) (head,-1.6,8,3.4,1) (head,0.6,11,3.4,0.3) blend=0.4\nk dot (head,2.4,1.4,7) size=3x2\ne dot (head,2.6,1.4,8) size=2x2\nl line (head,2.6,-2.8,7) (head,5.8,-2.6,7) w=1',
    mats: { a: '#e0a428', p: '#b87820', b: '#d89824', s: '#f0c040', d: '#8c4c20', l: '#fff8d8', e: '#ff4020!', g: '#ff8020!', q: '#ffe870!' },
    extra: { back: 's limb (tl0,2) (tl1,1.6) (tl2,1.2) (tl3,0.8) blend=1\ng ball (tl3,0,2,0,2.6,3.6,2.4) blend=0\nq ball (tl3,0,1.4,2,1.4,2,1.2) blend=0' },
  }, { head: 1.5 }),
  folk({
    name: 'leaden_sentinel',
    about: 'A leaden sentinel: poured grey and faceless; struck by the right light it goes to gold.',
    body: 'plate', way: 'pound', face: 'dark', build: 1.4, scale: 0.68, arm: { at: [-0.6, 34], z: 8.6, el: [-3, 25.6], ha: [3.6, 17.4] }, stand: FISTS,
    mats: { a: '#5c6470:metal', h: '#7c8690:metal', p: '#545c68:metal', b: '#5c6470:metal', m: '#74808a:metal', j: '#8c969e:metal', d: '#4c5460', s: '#7c8690:metal', e: '#c8d8e0!' },
    hat: HAT.great(),
    extra: { chest: 'h ball (chest,0.4,0.6,0,9.4,7.8,8.6) blend=0\nu line (chest,1,6,10) (chest,1.4,-5,10) w=1', arms: (s, k, c) => `${c('h')} box (ha_${s},0.6,-1,0,3.4,3.6,3.2) round=1 blend=0` },
    also: { gilt: { n: 8, once: false, planted: false, keys: [[0, { chest: 0 }]], rules: ['wave [chest] amp=2 cycles=2'] } },
  }, { head: 1.05, dress: { gilt: { a: '#c08c30:metal', h: '#f0c858:metal', p: '#b07c28:metal', b: '#c08c30:metal', m: '#f0d070:metal', j: '#fff0a8:metal', d: '#a07028', s: '#f0c858:metal', e: '#ffffff!' } } }),
  folk({
    name: 'adept',
    about: 'An adept: white robes edged with gold and red, a beaked mask, a burning rod.',
    body: 'robe', way: 'cast', face: 'dark',
    mats: { a: '#d8d4dc', f: '#b83440', c: '#e8e4ec', s: '#c8a080', j: '#d8a840:metal', e: '#ffb040!', t: '#8c5c38', g: '#ff9030!', l: '#fff0a0!' },
    hat: HAT.hood('c'), held: HELD.staff('j ball (wp,0,16.6,0,2,1.4,2) blend=0\ng ball (wp,0,20,0,2.4,3.4,2.2) blend=0\nl ball (wp,0,19.4,2,1.2,1.8,1) blend=0'),
    extra: { head: 'j limb (head,3,0,1.4,2) (head,8.4,-2.4,1,0.6) blend=0.8' },
  }),
  folk({
    name: 'vat_tender',
    about: 'A vat-tender: a stained apron, goggles, a long ladle.',
    body: 'coat', way: 'slash', face: 'man', hair: 'short',
    mats: { a: '#7c5c44', f: '#d8c8a8', b: '#4c4038', s: '#c09070', w: '#d8d0c8', j: '#c08c40:metal', g: '#80ff90!', e: '#a0ffb0!', q: '#d0c0a0', i: '#98a4ac:metal' },
    extra: { chest: 'q limb (chest,3.6,1,1.4,3.2) (hip,4.6,2,1.4,3.6) (hip,3.4,-9,1.4,4) blend=1', head: 'j limb (head,-4,1.6,3,0.9) (head,2,1.4,4.6,0.9) blend=0\nj ball (head,3.4,1.2,3.4,1.9,1.9,1.2) blend=0\ng dot (head,3.4,1.2,9) size=2x2' },
    held: 't limb (wp,0,-6,0,0.9) (wp,0,16,0,0.9) blend=0\ni ball (wp,1.6,17.6,0,3,2.2,2.8) blend=0\ng ball (wp,1.6,18.8,0,2.2,1,2) blend=0',
  }),
  // ---------------------------------------------------- the champion's
  folk({
    name: 'banner_wraith',
    about: 'A banner wraith: an empty helm and mail, holding up a red banner still.',
    body: 'mail', way: 'cast', face: 'dark', floats: true, legs: 'bare',
    joints: ['bn0 (4,46,7) parent=wp', 'bn1 (9,44,7) parent=bn0', 'bn2 (14,42,7) parent=bn1'], springs: ['bn1,bn2'], idle: ['wave [bn0] amp=8'], walk: ['wave [bn0] amp=12 cycles=2'],
    mats: { a: '#6c84a0:metal', h: '#8ca4bc:metal', p: '#54688c', m: '#94a8bc:metal', s: '#a0b8cc', r: '#c03430', j: '#e0b040', e: '#b0f0ff!', t: '#74604c' },
    hat: HAT.helm(), held: 't limb (wp,0,-14,0,0.9) (wp,0,28,0,0.9) blend=0\nj ball (wp,0,29.4,0,1.4,1.8,1.4) blend=0\nr limb (wp,0,25,0,1.4) (wp,-6,24.6,0,1.4) (wp,-12,24,0,1.2) blend=0\nr limb (wp,0,21,0,1.7) (wp,-6,20.6,0,1.7) (wp,-11,20,0,1.4) blend=0\nr limb (wp,0,17.4,0,1.5) (wp,-6,17,0,1.5) (wp,-12,16.4,0,1.2) blend=0\nj dot (wp,-6,21,6) size=2x2', stand: { sh_l: 36, el_l: 28, wp: -64 }, alpha: 225,
  }, { air: true }),
  folk({
    name: 'shade_archer',
    about: 'The huntress\'s shade: pale and hooded, a bow drawn on nothing.',
    body: 'gown', way: 'thrust', face: 'dark',
    mats: { a: '#8cb0c8', f: '#b0d0e0', c: '#a4c4d8', s: '#c8e0ec', k: '#34506c!', e: '#ffffff!', j: '#d0ecf4', t: '#6c8ca4', i: '#e8ffff!' },
    hat: HAT.hood('c'), alpha: 220,
    held: 't limb (wp,-3,-13,0,0.6) (wp,1.6,-8,0,1.1) (wp,2,0,0,1.2) (wp,1.6,8,0,1.1) (wp,-3,13,0,0.6) blend=1\ni line (wp,-3,-13,1) (wp,-3,13,1) w=1', stand: { sh_l: 70, el_l: 10, wp: -80, sh_r: 60, el_r: 50 },
  }, { held: 0.9 }),
  // ---------------------------------------------------- the gullet's
  folk({
    name: 'keener',
    about: 'A keener: grey rags to the floor, no face, a mouth.',
    body: 'robe', way: 'cast',
    face: 's ball (head,0,1,0,4.4,5,4.2) blend=1\nk ball (head,2.4,-1.4,3,1.8,3,1.2) blend=0\ne dot (head,2,3,8) size=2x1',
    mats: { a: '#585868', f: '#74748a', c: '#4c4c5c', s: '#a8a8b8', j: '#4c4c5c', e: '#e080ff!', d: '#3c3c48', k: '#241c30!' },
    hat: HAT.veil('c'), stand: { chest: -10, neck: 6, sh_l: 50, el_l: 50, sh_r: 44, el_r: 54 },
  }),
  folk({
    name: 'sky_watcher',
    about: 'The sky-watcher\'s echo: a brown shift, long braids, one arm up at the stars.',
    body: 'gown', way: 'cast', face: 'lady', hair: 'long',
    mats: { a: '#d8c498', f: '#ece0bc', b: '#c08860', s: '#c08058', w: '#3c2820', j: '#38a0a0', l: '#a85040', e: '#fff0b0!', g: '#c8f0ff!', d: '#a84c30' },
    stand: { sh_l: 176, el_l: 6, sh_r: 20 },
    extra: { chest: 'j limb (chest,-3,4.6,5,1.2) (chest,3,3,6,1.2) blend=0\nd shell (rb2,0,2,0,14,1.4,14) on=af thick=0.6', arms: (q) => (q === 'l' ? 'g dot (ha_l,1,-5,9) size=1x1\ng dot (ha_l,4,-7,9) size=1x1' : ''), head: 'j limb (head,-4,2.8,2,0.8) (head,0,3.4,4.8,0.8) (head,4,3,2,0.8) blend=0' },
  }),
  folk({
    name: 'swallowed_one',
    about: 'One of the swallowed: a blue coat gone grey, a pale face, a lamp gone out.',
    body: 'coat', way: 'cast', face: 'man', hair: 'long',
    mats: { a: '#3c5c84', f: '#b8a878', b: '#34384c', s: '#c8c4b4', w: '#d0ccc4', j: '#d0b050', e: '#a0ff80!', d: '#4c3c34', t: '#7c5c3c', q: '#e0b850' },
    held: 'q limb (wp,0,2,0,0.8) (wp,0,8,0,0.8) blend=0\nq ball (wp,0,11,0,2.6,3,2.4) blend=0', short: true,
  }),
];
