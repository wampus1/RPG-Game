// What else lives in the old places: hounds, rats, beetles, jellies, worms,
// flowers that bite, and the Kavorent's lesser engines. Each modelled about
// as big as it's seen, so that nothing on it is finer than a pixel.
import { quad } from './rig/quad.mjs';
import { figure, P } from './rig/figure.mjs';
import { small } from './rig/small.mjs';

export const file = 'small_beasts';
export const key = 'SMALL_BEASTS';
export const about = 'The lesser creatures of the old places, every frame of what they do.';

const n1 = (v) => Math.round(v * 10) / 10;
const ring = (n, from, to, f) => Array.from({ length: n }, (_, i) => f((from + (to - from) * i / Math.max(1, n - 1)) * Math.PI / 180, i)).join('\n');
const K = { k: '#181420!', e: '#ffe080!' };
const lit = (j, x, y, w = 2, h = 2, z = 9) => `e dot (${j},${x},${y},${z}) size=${w}x${h}`;

// ---------------------------------------------------------------- kinds
// On four legs. (`lie`: how it lies down, to rest.)
const beast = (o) => small(quad({
  scale: 0.8, on: 'toes', z: 2.8, footY: 1.4, toes: false, toe: 1.8, step: 8, lift: 3.4, crouch: 2.4, lunge: 6, meld: 1.5,
  thick: { front: [3.4, 2.3, 1.9, 1.4, 1.6, 1.4], back: [4.2, 2.7, 2, 1.4, 1.6, 1.4] },
  ...o,
  mats: { ...K, ...o.mats },
  ...(o.lie ? { anims: ({ act }) => ({ rest: act(6, [[0, { 'hip.move': P(0, -o.lie), neck: -26, head: -6 }, { fl: [7, 0], fr: [8, 0], bl: [5, 0], br: [3, 0] }]], ['wave [chest] amp=1.4'], false) }) } : {}),
}), { scale: o.scale || 0.8 });
// (How a thing with no more to it than a body goes at you.)
const GOES = (by = 5, t = 9) => ({
  back: { 'body.move': P(-by * 0.6, -0.6), body: t * 0.7 },
  mid: { 'body.move': P(by * 0.5, 1.4), body: -t * 0.3 },
  hit: { 'body.move': P(by, 0), body: -t },
  past: { 'body.move': P(by * 0.9, -0.4), body: -t * 1.1 },
  hurt: { 'body.move': P(-by * 0.6, 0), body: t * 1.3 },
});
const plain = (o) => small(figure({
  scale: 1, first: 'body',
  ...o,
  joints: ['root (0,0,0)', ...o.joints],
  mats: { ...K, ...o.mats },
  poses: Object.fromEntries(Object.entries({ ...GOES(o.by, o.tip) }).map(([k, v]) => [k, { ...v, ...o.poses?.[k] }])),
}), { scale: o.scale || 1, ...(o.air ? { air: true } : {}) });
// On jointed legs, three or four a side: `legs` [hip x, knee x, knee y,
// foot x], each once near and once far.
function bug(o) {
  const y = o.y ?? 8;
  const J = [`body (0,${y},0) parent=root`];
  const near = [];
  const far = [];
  const feet = {};
  const sets = [[], []];
  o.legs.forEach(([hx, kx, ky, fx], i) => {
    for (const [s, k] of [['n', 1], ['f', -1]]) {
      const id = `${s}${i}`;
      const dx = s === 'f' ? 1 : 0;
      const zz = (o.z ?? 4) * k;
      J.push(`h${id} ${P(hx + dx, y - 0.6, zz * 0.5)} parent=body`, `n${id} ${P(kx + dx, ky, zz)} parent=h${id}`, `t${id} ${P(fx + dx * 1.6, 0.8, zz * 1.2)} parent=n${id}`);
      feet[`t${id}`] = [fx + dx * 1.6, 0.8, zz * 1.2];
      (s === 'n' ? near : far).push(`${s === 'n' ? 'l' : 'm'} limb (h${id},${o.lr ?? 1.3}) (n${id},${o.lr ?? 1.3}) (t${id},${(o.lr ?? 1.3) * 0.6}) blend=0.3`);
      sets[(i + (k > 0 ? 0 : 1)) % 2].push(`t${id}`);
    }
  });
  return plain({
    ...o,
    joints: [...J, ...(o.joints || [])],
    feet,
    gait: sets.map((q, i) => `step [${q.join(',')}] stride=${o.stride || 6} lift=${o.lift || 2.4} duty=0.55 lag=0 phase=${i / 2}`),
    mats: { m: 'l-1.3', ...o.mats },
    parts: { far: far.join('\n'), ...o.parts, near: near.join('\n'), over: o.over },
    rules: { idle: ['wave [body] amp=0.8 move=(0,0.7,0)', ...(o.idle || [])], walk: ['wave [body] amp=1.4 cycles=2 move=(0,0.7,0)', ...(o.walk || o.idle || [])] },
  });
}
// Hung in the air (or the water).
// (`air`: it isn't on the ground.)
const drift = (o) => plain({
  air: true,
  ...o,
  joints: [`body (0,${o.y ?? 14},0) parent=root`, ...(o.joints || [])],
  rules: { idle: [`wave [body] amp=${o.sway ?? 2} move=(0,${o.rise ?? 1.6},0)`, ...(o.idle || [])], walk: [`wave [body] amp=${(o.sway ?? 2) * 1.5} move=(0,${o.rise ?? 1.6},0)`, ...(o.walk || o.idle || [])], late: o.late },
});
// A chain of joints from where it's rooted: `pts`, as thick as `r` at each.
function stem(o) {
  const n = o.pts.length;
  o = { soil: true, ...o };
  const J = o.pts.map(([x, y, z = 0], i) => `b${i} ${P(x, y, z)} parent=${i ? `b${i - 1}` : 'body'}`);
  const ids = o.pts.map((_, i) => `b${i}`);
  const all = (v) => Object.fromEntries(ids.slice(1).map((q) => [q, v]));
  return plain({
    ...o,
    joints: ['body (0,1,0) parent=root', ...J, ...(o.joints || [])],
    parts: { ...(o.under ? { under: o.under } : {}), stem: o.stem || `a limb ${ids.map((q, i) => `(${q},${o.r[i]})`).join(' ')} blend=1`, ...o.parts },
    rules: { idle: [`wave [${ids.slice(1).join(',')}] amp=${o.sway ?? 4} lag=0.12`, ...(o.idle || [])], walk: [`wave [${ids.slice(1).join(',')}] amp=${(o.sway ?? 4) * 1.6} lag=0.14`, ...(o.walk || o.idle || [])] },
    poses: { back: { 'body.move': P(0, 0), body: 0, ...all(44 / n) }, mid: { 'body.move': P(0, 0), body: 0, ...all(-20 / n) }, hit: { 'body.move': P(1, 0), body: 0, ...all(-(o.reach ?? 90) / n) }, past: { 'body.move': P(1, 0), body: 0, ...all(-(o.reach ?? 90) * 1.1 / n) }, hurt: { 'body.move': P(0, 0), body: 0, ...all(60 / n) }, ...o.more },
  });
}
// A crawler, flat on the ground: a line of rings, its head at the front, a
// hump running back along it.
function crawl(o) {
  const n = o.rings;
  const x = (i) => o.from - i * o.gap;
  const J = Array.from({ length: n }, (_, i) => `r${i} ${P(x(i), o.r[i], 0)} parent=body`);
  const seg = Array.from({ length: n }, (_, i) => `${i % 2 && o.two ? 'h' : 'a'} ball (r${i},0,0,0,${n1(o.gap * 0.72)},${o.r[i]},${o.r[i]}) blend=${o.meld ?? 0}`).reverse().join('\n');
  const hump = (amp, c) => Array.from({ length: n }, (_, i) => `wave [r${i}] amp=0 move=(0,${amp},0) cycles=${c} phase=${n1(-((i * 0.16) % 1))}`);
  return plain({
    ...o, by: o.by ?? 4, tip: 0,
    joints: ['body (0,0,0) parent=root', ...J, ...(o.joints || [])],
    parts: { ...(o.under ? { under: o.under } : {}), rings: seg, ...o.parts },
    rules: { idle: hump(0.3, 1), walk: hump(o.hump ?? 1.2, 1) },
    poses: { back: { r0: 24, 'r0.move': P(-1, 3), 'r1.move': P(-0.6, 1.6) }, hit: { r0: -10, 'r0.move': P(2.6, 1), 'r1.move': P(1.6, 1.2), 'r2.move': P(0.6, 0.6) }, past: { r0: -14, 'r0.move': P(2.6, 0), 'r1.move': P(1.6, 0.6) }, hurt: { r0: 20, 'r0.move': P(-1, 2) }, ...o.more },
  });
}

export default [
  // ================================================== the barrows
  beast({
    name: 'tomb_rat',
    about: 'A tomb rat: fat, matted, a bald tail and yellow teeth.',
    scale: 0.56, lunge: 5, step: 5, lift: 2,
    mats: { a: '#74604c', h: '#8c7860', p: '#c09084', w: '#f0e4c0', e: '#ff6040!' }, paw: 'p',
    hip: [-6, 8], chest: [6, 7.4], z: 2.6, spine: { neck: [10, 8.4], head: [14, 8.6], jaw: [15.4, 7] },
    thick: { front: [3, 1.8, 1.4, 1, 1.2, 1], back: [4.4, 2.6, 1.6, 1, 1.2, 1] },
    tail: [[-13, 6], [-19, 4], [-25, 5]], tailArt: 'p limb (tail,1.7) (tail1,1.3) (tail2,0.7) blend=1',
    body: 'a limb (hip,-1,0.6,0,6.6) (0,8.6,0,6.6) (chest,0,0.6,0,5) blend=3\nh coat on=a len=2.6 w=1.8 step=2.8 lift=0.4 dir=(-1,-0.3,0)',
    head: 'a limb (chest,2,1,0,4) (head,0,0,0,3.7) blend=1.5\na limb (head,1,-0.4,0,3) (head,6,-1.4,0,1.4) blend=1.4\np ball (head,7.2,-1.2,0,1,1,1) blend=0\np ball (head,-1.6,3.6,2,2,2.4,1) blend=0\ne dot (head,2.6,1,6) size=2x1\nw dot (head,5.4,-3,5) size=1x2',
  }),
  beast({
    name: 'old_hound',
    about: 'The old hound: a grey ghost of a good dog, waiting.',
    scale: 0.62, lie: 8, alpha: 220,
    mats: { a: '#94aebc', h: '#b8d0dc', p: '#a4bcc8', e: '#e8ffff!', w: '#e8f4f8' }, paw: 'p',
    hip: [-10, 19], chest: [6, 19], spine: { neck: [11, 24], head: [15, 29], jaw: [17, 27] },
    tail: [[-15, 18], [-18, 13], [-17, 8]], tailArt: 'a limb (tail,1.6) (tail1,1.2) (tail2,0.6) blend=1',
    body: 'a limb (hip,0,0,0,4.8) (0,20.4,0,4) (chest,0,-0.4,0,6.2) blend=3',
    head: 'a limb (chest,2,2,0,4.6) (neck,3.2) (head,-1,0,0,3.4) blend=2\na ball (head,0,0.6,0,3.8,3.4,3.2) blend=1\na limb (head,2,-0.4,0,2.4) (head,8,-1.6,0,1.6) blend=1\nk dot (head,9,-0.8,5) size=1x2\nh limb (head,-1.6,2,3,1.5) (head,-3.4,-3,3.6,1.3) blend=0.6\ne dot (head,2,1.2,6) size=2x2',
  }),
  drift({
    name: 'corpse_light',
    about: 'A corpse-light: a blue flame with a face in it.',
    y: 11, scale: 1, by: 6,
    mats: { a: '#2c90d8!', h: '#70d4ff!', g: '#e0ffff!', k: '#103860!' },
    joints: ['f1 (-0.6,17,0) parent=body', 'f2 (-2,22,0) parent=f1'],
    parts: { flame: 'a ball (body,0,0,0,6,6.4,5) blend=2\na limb (body,0,3,0,5) (f1,3.2) (f2,0.6) blend=2\na limb (body,-3,2,1,2) (body,-5,8,1,0.5) blend=1\nh ball (body,0.6,-0.4,3,4.4,4.6,3) blend=1.4\nh limb (body,0.6,3,3,2.4) (f1,0.6,0,2,1) blend=1\ng ball (body,1,-1.4,5,2.6,2.6,1.4) blend=0\nk dot (body,0,0.6,9) size=1x2\nk dot (body,3,0.6,9) size=1x2\nk dot (body,1.6,-2.4,9) size=2x2' },
    idle: ['wave [f1] amp=12 cycles=2', 'wave [f2] amp=22 cycles=2 phase=0.7'],
  }),
  // ================================================== the mines
  bug({
    name: 'slag_crab',
    about: 'A slag crab: a clinker shell with the fire showing through the cracks.',
    y: 9, scale: 0.86, by: 5, z: 5,
    legs: [[6, 11, 11, 13], [1, 2, 12, 4], [-5, -9, 12, -8], [-8, -14, 10, -14]], lr: 1.5,
    mats: { a: '#5c4c48:stone', h: '#786460:stone', l: '#c05028', g: '#ff8430!', c: '#a84428', d: '#d8683c', e: '#ffe890!' },
    joints: ['cl (13,10,7) parent=body', 'ct (17,14,7) parent=cl', 'cf (13,13,-6) parent=body'],
    idle: ['wave [cl,cf] amp=6 lag=0.3', 'wave [ct] amp=-10 phase=0.3'],
    parts: {
      back: 'm limb (body,8,2,-5,1.8) (cf,2.4) blend=0\nm ball (cf,1.6,2.6,0,2.8,3.2,2) blend=0',
      shell: 'a ball (body,-1,1.4,0,11,6.6,8) blend=0\nh ball (body,-4,5,1,4.6,3.4,4) blend=0.6\nh ball (body,3,5,2,3.6,3,3.6) blend=0.6\ng line (body,-8,2,12) (body,-4,0,12) (body,-1,3,12) w=1\ng line (body,1,-1,12) (body,4,2,12) (body,8,1,12) w=1\ng line (body,-4,0,12) (body,-3,-3,12) w=1\nk ball (body,8.4,3.4,5,1.7,1.7,1.4) blend=0\ne dot (body,8.8,3.8,10) size=2x1',
    },
    over: 'l limb (body,8,-0.6,6,1.9) (cl,0,0,0,2) blend=0\nc ball (cl,2,2,0,4,4.2,2.8) blend=1\nc limb (cl,1,4,0,2.6) (cl,3,9,0,1.8) (cl,6,10.6,0,0.6) blend=1\nd limb (ct,1.6) (ct,4,2.4,0,1.2) (ct,4.6,5,0,0.5) blend=0.6',
    poses: { back: { cl: 40, ct: -20 }, hit: { cl: -20, ct: -30 }, past: { cl: -26, ct: 14 } },
  }),
  bug({
    name: 'blast_beetle',
    about: 'A blast beetle: black, ribbed with fire, and full of it.',
    y: 6.4, scale: 0.82, z: 4,
    legs: [[6, 9, 8, 11], [0, 1, 9, 2], [-6, -10, 9, -10]],
    mats: { a: '#34282c:shine2', h: '#4c3a3c:shine2', l: '#584448', g: '#ff5c28!', q: '#ffb040!', e: '#ffe070!' },
    parts: { shell: `a ball (body,-2,2.6,0,10,7,7) blend=0\n${[-7, -2.6, 1.8].map((x) => `g line (body,${x - 1},-2,12) (body,${x},4,12) (body,${x + 1.4},8,12) w=1`).join('\n')}\nq dot (body,-2.4,4,13) size=1x2\nh ball (body,8.6,0.6,0,4,3.8,4) blend=0\nh limb (body,11,-0.6,2,1.2) (body,15,0,2.4,0.5) blend=0\nl limb (body,10,3,2,0.7) (body,14,6.6,3,0.5) blend=0\ne dot (body,9.6,1.6,9) size=2x1` },
  }),
  drift({
    name: 'firedamp',
    about: 'Firedamp: a sick yellow breath of the mine, with a face when it\'s near.',
    y: 11, scale: 1, sway: 5, alpha: 190,
    mats: { a: '#9cac60', h: '#c0cc80', g: '#e4ecaa', k: '#3c4418!' },
    joints: ['p1 (-6,9,2) parent=body', 'p2 (6,8,2) parent=body', 'p3 (-3,16,0) parent=body', 'p4 (-10,14,0) parent=p1'],
    parts: { gas: 'a ball (body,0,0,0,7,6.6,5) blend=2\na ball (p1,5,4.4,4) blend=2\na ball (p2,4.4,4,4) blend=2\na ball (p3,4.4,4,4) blend=2\na ball (p4,2,1.8,2) blend=0\nh ball (body,1,1.6,4,4.6,4,2) blend=1.6\nk ball (body,-0.4,2,9,1.4,1.8,0.8) blend=0\nk ball (body,4,2,9,1.4,1.8,0.8) blend=0\nk ball (body,1.8,-2.4,9,2,1.3,0.8) blend=0' },
    idle: ['wave [p1,p2,p3,p4] amp=20 lag=0.25 move=(1,1,0)', 'pulse [body] amp=0.06'],
  }),
  plain({
    name: 'shroom_brute',
    about: 'A shroom brute: a red cap spotted with white, over a purple lump of a body.',
    scale: 0.9, by: 5,
    joints: ['body (0,8,0) parent=root', 'cap (0,16,0) parent=body', 'an (9,9,6) parent=body', 'af (7,9,-6) parent=body', 'fl (3,1.6,3) parent=root', 'fr (-4,1.6,-2) parent=root'],
    mats: { a: '#8c6c94', h: '#a888ac', r: '#c83028', w: '#f4ece0', b: '#e4d0c0', d: '#5c4468', e: '#c0ffd0!' },
    parts: {
      far: 'd ball (fr,0,0,0,4,2.2,3) blend=0\nd limb (af,2.6) (af,3,-3,0,2.8) blend=1',
      body: 'a ball (body,0,0,0,9.6,7.6,7) blend=1\nh ball (body,2,-1,3,6,5,4.4) blend=1\nk ball (body,5,2.6,6,1.4,1.5,1) blend=0\ne dot (body,5,3,12) size=1x1\nk line (body,3,-1.4,12) (body,8,-1.6,12) w=1',
      cap: 'b ball (cap,0,-1,0,9,3,8) blend=0\nr ball (cap,0,2,0,12,7.4,10) blend=0\nr ball (cap,0,-0.4,0,13,3.2,11) blend=1\nw ball (cap,4,5,7,2.4,2,1.6) blend=0\nw ball (cap,-5,4,8,2,1.8,1.4) blend=0\nw ball (cap,9.4,0.6,6,1.6,1.4,1.2) blend=0\nw ball (cap,-1,0,10.6,1.7,1.4,1) blend=0\nw ball (cap,-10,0.4,6,1.4,1.4,1) blend=0',
      near: 'a ball (fl,0,0,0,4.4,2.4,3.2) blend=0\na limb (an,2.8) (an,4,-3,0,3.2) blend=1',
    },
    rules: { idle: ['wave [body] amp=1.6 move=(0,0.5,0)', 'wave [cap] amp=-2 phase=0.3'], walk: ['wave [body] amp=5 move=(0,0.8,0)', 'wave [cap] amp=-5 phase=0.2', 'wave [fl] amp=0 move=(3,0,0)', 'wave [fr] amp=0 move=(3,0,0) phase=0.5', 'wave [an,af] amp=14 lag=0.5'] },
    poses: { back: { cap: 14, an: 60, af: 50 }, hit: { cap: -18, an: -30, af: -30 }, past: { cap: -20, an: -34, af: -30 } },
  }),
  // ================================================== the holdouts
  beast({
    name: 'war_hound',
    about: 'A war hound: brindled, heavy in the jaw, a collar of spikes.',
    scale: 0.72, lunge: 8,
    mats: { a: '#7c4c2c', h: '#94602f', p: '#5c3824', w: '#f8ecd8', d: '#34242c', i: '#c0c8d0:metal', e: '#ffd040!', r: '#a83038' }, paw: 'p',
    hip: [-10, 18], chest: [7, 18.6], spine: { neck: [12, 23], head: [16, 26], jaw: [17, 23.4] },
    thick: { front: [4.6, 2.9, 2.2, 1.7, 2, 1.8], back: [5.4, 3.2, 2.2, 1.6, 2, 1.8] },
    tail: [[-16, 20], [-20, 24]], tailArt: 'a limb (tail,1.9) (tail1,0.8) blend=1',
    body: 'a limb (hip,0,0,0,5.6) (0,19,0,5.4) (chest,0,-0.4,0,7.6) blend=3\nu line (-7,24,10) (-8,17,10) w=1\nu line (-3,24.6,10) (-3.6,18,10) w=1\nu line (1,25,10) (1,19,10) w=1',
    head: 'a limb (chest,2,2,0,6) (neck,5) blend=2\na ball (head,0,1,0,5,4.4,4.4) blend=1\nh limb (head,2,-0.4,0,3) (head,7.6,-1,0,2.4) blend=1\nk dot (head,9.4,0,6) size=2x2\nd limb (head,-1.6,4,2.4,1.9) (head,-4,2,3,1.2) blend=0\ne dot (head,2.4,2,7) size=2x1\nw dot (head,7.6,-3.4,7) size=1x2\nw dot (head,4.4,-3.2,7) size=1x1\nd shell (neck,-0.6,0,0,7,2,7) on=ah thick=1\ni limb (neck,-3,5,3,1) (neck,-5,8.4,3,0.4) blend=0\ni limb (neck,3,-3,5,1) (neck,5,-5,6,0.4) blend=0',
    jaw: 'p limb (jaw,-1,0,0,2) (jaw,5,-1.4,0,1.5) blend=1\nr limb (jaw,1,1,0,1) (jaw,5,0,0,0.8) blend=0',
  }),
  // ================================================== the Kavorent's
  drift({
    name: 'conductor',
    about: 'A conductor: an engine like a spinning top, a rod and a fork with the charge between.',
    y: 15, scale: 0.9, rise: 1.4,
    mats: { a: '#3c5068:metal', h: '#6c8ca4:metal', j: '#8cb0c4:metal', g: '#60e8ff!', l: '#e8ffff!', e: '#60e8ff!' },
    joints: ['an (6,18,3) parent=body', 'af (-6,18,3) parent=body'],
    parts: { it: 'a limb (body,0,2,0,4.6) (body,0,-6,0,2.6) (body,0,-12,0,0.7) blend=1\nh shell (body,0,2,0,8.6,1.8,7) on=a thick=1\nj shell (body,0,-3,0,7,1.2,6) on=a thick=0.8\nh ball (body,0,6,0,3.8,3,3.6) blend=0.6\ng ball (body,0,0,4,1.9,1.9,1.4) blend=0\na limb (an,1.7) (an,3,4,0,1.3) (an,2,10,0,0.6) blend=0.6\na limb (af,1.7) (af,-3,4,0,1.3) (af,-2,10,0,0.6) blend=0.6\nj limb (body,0,8,0,1) (body,0,12,0,0.8) blend=0\ng ball (body,0,14,0,2.4,2.8,2.2) blend=0\nl dot (body,0,14.6,9) size=1x1\ng dot (body,1,6,9) size=2x1' },
    idle: ['wave [an,af] amp=5 lag=0.5'],
    poses: { back: { an: -22, af: 22 }, hit: { an: 24, af: -10 }, past: { an: 26, af: -10 } },
  }),
  drift({
    name: 'prism',
    about: 'A prism: a cut blue stone turning in two rings of steel.',
    y: 14, scale: 0.95, by: 4,
    mats: { a: '#3060c0:shine4', h: '#70a8f0:shine4', l: '#e8f8ff!', i: '#9cb0c8', g: '#80e0ff!' },
    joints: ['r1 (0,14,0) parent=body'],
    parts: {
      stone: 'a limb (body,0,0,0,5.4) (body,0,6,0,3) (body,0,10.6,0,0.4) blend=0.6\na limb (body,0,0,0,5.4) (body,0,-6,0,3) (body,0,-10.6,0,0.4) blend=0.6\nh limb (body,-1.4,0,3.6,2.4) (body,-0.6,8,1.4,0.6) blend=0\nh limb (body,-1.4,0,3.6,2.4) (body,-0.6,-7,1.4,0.6) blend=0\nl dot (body,-1.6,3,9) size=1x2\ng dot (body,1.4,-1,9) size=2x2',
      ring: `${ring(13, 180, 360, (t) => `i ball (r1,${n1(Math.cos(t) * 13)},${n1(Math.sin(t) * 3.4)},6,1.7,1.1,1) blend=0.4`)}\n${ring(13, 0, 180, (t) => `i ball (r1,${n1(Math.cos(t) * 13)},${n1(Math.sin(t) * 3.4)},-6,1.7,1.1,1) blend=0.4`)}\ng ball (r1,12.6,0,2,1.6,1.6,1.4) blend=0\ng ball (r1,-12.6,0,2,1.6,1.6,1.4) blend=0`,
    },
    idle: ['wave [r1] amp=12'], walk: ['wave [r1] amp=20'],
    poses: { back: { r1: 40 }, hit: { r1: -40 }, past: { r1: -50 } },
  }),
  beast({
    name: 'reclaimer',
    about: 'A reclaimer: a hound of blue alloy, sent to fetch back what was taken.',
    scale: 0.7, lunge: 8, meld: 0,
    mats: { a: '#40566c:metal', h: '#6c8ca4:metal', p: '#8ca8bc:metal', d: '#263448', g: '#60e8ff!', e: '#60e8ff!', w: '#c0d8e8:metal' }, paw: 'p',
    hip: [-10, 18], chest: [7, 19], spine: { neck: [12, 22], head: [16, 25], jaw: [17, 22.6] },
    thick: { front: [4, 2, 1.7, 1.3, 1.8, 1.6], back: [4.8, 2.2, 1.7, 1.3, 1.8, 1.6] },
    tail: [[-16, 21], [-21, 26], [-23, 32]], tailArt: 'a limb (tail,1.3) (tail1,1.1) (tail2,0.7) blend=0.4\ng ball (tail2,-0.4,1.6,0,1.4,1.4,1.2) blend=0',
    body: 'd limb (hip,3.6) (chest,4) blend=1\na ball (hip,-0.6,1.4,0,5.4,5,4.8) blend=0\nh ball (chest,0,1,0,7,6,5.6) blend=0\na limb (-1.6,20,0,3.8) (-1.4,23,0,2) blend=1\ng dot (-2,19,9) size=3x1\ng line (chest,-4,2,10) (chest,2,3,10) w=1\nh limb (chest,-3,6,0,1.3) (chest,-7,11,0,0.4) blend=0\nh limb (hip,2,6,0,1.2) (hip,-2,10,0,0.4) blend=0',
    head: 'd limb (chest,3,2,0,3) (head,-2,0,0,2.4) blend=1\nh ball (head,0,1,0,4.4,3.8,3.8) blend=0\nh limb (head,2,0.6,0,2.4) (head,8,-1,0,1.2) blend=0.6\na limb (head,-2,4,2,1.2) (head,-5,9,3,0.4) blend=0\ng dot (head,2,1.6,9) size=3x1',
    jaw: 'p limb (jaw,-1,0,0,1.4) (jaw,6,-1.6,0,0.8) blend=0.6',
  }),
  // ================================================== the grove
  beast({
    name: 'woodwose',
    about: 'A woodwose: a thing of moss and bark on its knuckles, antlered.',
    scale: 0.66, on: 'soles', z: 4, lunge: 6,
    mats: { a: '#5c4830', h: '#4c7434', p: '#74583c', o: '#c8a874', g: '#6c9c3c', e: '#ffe050!', w: '#d8c8a0' }, paw: 'p',
    hip: [-9, 16], chest: [6, 22], spine: { neck: [11, 26], head: [15, 27], jaw: [17, 24] },
    thick: { front: [5.6, 4, 3.6, 2.8, 3.2, 2.8], back: [5.6, 3.8, 3, 2.4, 2.8, 2.4] },
    body: 'a limb (hip,0,0,0,6.4) (-1,21,0,7) (chest,0,0,0,8.4) blend=3\nh ball (chest,-3,4,0,8,5.4,8) blend=1\nh ball (-5,24,0,6,4,6) blend=1\nh coat on=h len=4 w=2 step=2.8 lift=0.4 dir=(-0.6,-1,0)\ng ball (chest,-6,8,3,2.4,1.6,2) blend=0',
    head: `a limb (chest,3,2,0,6) (head,-1,0,0,4.4) blend=2\np ball (head,1,0,0,4.6,4.6,4) blend=1\np limb (head,3,-1.6,0,2.6) (head,6,-2.6,0,1.8) blend=1\nk dot (head,3,1,7) size=3x2\n${lit('head', 3.2, 1, 2, 2)}\nh coat (head,1,-4,2,2) on=p len=5 w=1.6 step=1.8 lift=0.2 dir=(0,-1,0)\n${[-2.4, 2.4].map((z, i) => `o limb (head,${-1 + i},4,${z},1.4) (head,${-5 + i * 3},9,${z * 1.6},1.2) (head,${-4 + i * 3},16,${z * 2},0.5) blend=0.4\no limb (head,${-4.6 + i * 3},9,${z * 1.6},1) (head,${1 + i * 3},13,${z * 1.8},0.4) blend=0`).join('\n')}`,
  }),
  stem({
    name: 'drowsebloom',
    about: 'A drowsebloom: a yellow trumpet of a flower that nods over you, and breathes.',
    scale: 0.92, reach: 70, sway: 5,
    pts: [[-3, 1], [-5, 7], [-4, 14], [1, 19], [5, 19]], r: [1.7, 1.5, 1.4, 1.4, 1.6],
    mats: { a: '#4c8430', h: '#6cac3c', f: '#f0a82c', l: '#ffd860', d: '#c87420', g: '#ffffa0!', b: '#345c24' },
    under: 'b limb (-3,1,2,1.6) (4,3,4,1.5) (9,1,4,0.4) blend=0.6\nh limb (-3,1,3,1.7) (-9,4,4,1.6) (-13,1.4,4,0.4) blend=0.6\nh limb (-3,1,3,1.5) (2,1.4,6,1.4) (6,0.6,7,0.4) blend=0.6\nh limb (b1,0,0,1,1.4) (b1,-5,3,2,1.4) (b1,-9,1,2,0.3) blend=0.4',
    parts: { bloom: 'a ball (b4,0,0,0,2.6,2.4,2.4) blend=0\nd limb (b4,1,0,-1,2.6) (b4,5,-3,-3,3) (b4,7,-1,-5,1) blend=1\nf limb (b4,0,0,0,2.4) (b4,4,-2,0,4.2) (b4,7,-4,0,4.6) blend=1\nl limb (b4,3,2,2,1.6) (b4,8,2,3,1.7) (b4,11,4,3,0.4) blend=0.6\nl limb (b4,2,-4,3,1.7) (b4,4,-8,4,1.6) (b4,3,-11,4,0.4) blend=0.6\nd ball (b4,8.4,-5,2,2.4,3.2,2.6) blend=0\ng ball (b4,9.6,-5.6,3,1.2,1.4,1.2) blend=0' },
  }),
  drift({
    name: 'glimmer',
    about: 'A glimmer: a mote of gold light with four rays to it, sparks shed behind.',
    y: 14, scale: 0.9, rise: 2.4, by: 6, sway: 8,
    mats: { a: '#ffc840!', l: '#fffce0!', f: '#ffe48c!', h: '#e89830!', k: '#6c3c18!' },
    joints: ['ry (0,14,0) parent=body', 's1 (-8,10,0) parent=body', 's2 (-11,16,0) parent=body', 's3 (-14,8,0) parent=s1'],
    parts: { rays: 'h limb (ry,0,0,-3,1.6) (ry,0,9.6,-3,0.3) blend=0\nh limb (ry,0,0,-3,1.6) (ry,0,-9.6,-3,0.3) blend=0\nh limb (ry,0,0,-3,1.6) (ry,9.6,0,-3,0.3) blend=0\nh limb (ry,0,0,-3,1.6) (ry,-9.6,0,-3,0.3) blend=0', it: 'a ball (body,0,0,0,5,5,4.4) blend=0\nf ball (body,0.4,0.6,3,3.6,3.6,2) blend=0\nl ball (body,0.8,1.8,5,1.5,1.3,0.8) blend=0\nk dot (body,0.6,0,10) size=1x2\nk dot (body,3,0,10) size=1x2', sparks: 'a ball (s1,1.4,1.4,1.2) blend=0\nf ball (s2,1.1,1.1,1) blend=0\nf ball (s3,1,1,1) blend=0' },
    idle: ['wave [ry] amp=20', 'wave [s1,s2,s3] amp=0 move=(1.6,2.4,0) lag=0.3'],
  }),
  beast({
    name: 'delver',
    about: 'A delver: a mole as big as a dog, a star of flesh for a nose, claws like spades.',
    scale: 0.82, on: 'soles', z: 5, step: 6, lift: 2, lunge: 5,
    mats: { a: '#54443c', h: '#6c584c', p: '#e09c94', w: '#f4e8d0', n: '#f0788c' }, paw: 'p',
    hip: [-8, 8], chest: [5, 8.4], spine: { neck: [9, 8.6], head: [13, 8.4], jaw: [14, 6.6] },
    thick: { front: [4.4, 3.2, 3, 2.4, 2.8, 2.6], back: [4.4, 2.6, 2, 1.6, 1.8, 1.6] },
    tail: [[-16, 8], [-20, 6]], tailArt: 'p limb (tail,1.3) (tail1,0.7) blend=1',
    body: 'a limb (hip,0,1,0,7) (-1,10,0,8) (chest,1,1,0,7) blend=3\nh coat on=a len=2.4 w=1.7 step=2.6 lift=0.3 dir=(-1,-0.2,0)',
    head: `a limb (chest,2,1,0,5.6) (head,0,0,0,4.4) (head,4,-1,0,2.4) blend=2\n${ring(6, -80, 80, (t) => `n limb (head,6,-1.4,0,0.9) (head,${n1(6 + Math.cos(t) * 3.2)},${n1(-1.4 + Math.sin(t) * 3.6)},1,0.6) blend=0`)}\nw dot (head,4.4,-3.6,6) size=1x1\nk dot (head,2,1.6,7) size=1x1`,
    legArt: (s) => (s === 'l' ? 'w limb (pt_l,0,-0.4,1,1) (pt_l,4,-1,1.6,0.6) blend=0\nw limb (pt_l,0,1.4,1,1) (pt_l,4.4,1.8,1.6,0.6) blend=0\nw limb (pt_l,-1,-1.4,2,1) (pt_l,1.6,-2,2.4,0.5) blend=0' : ''),
  }),
  // ================================================== the forges
  bug({
    name: 'bellowsback',
    about: 'A bellowsback: an iron box on wheels of legs, leather bellows working on top of it.',
    y: 8, scale: 0.86, by: 5, z: 6,
    legs: [[7, 8, 5, 9], [-7, -8, 5, -9]], lr: 2.4, stride: 5,
    mats: { a: '#4c5060:metal', h: '#6c7080:metal', l: '#3c4050:metal', d: '#8c5830', c: '#a86c38', t: '#5c3c28', j: '#c08838:metal', g: '#ff8c30!', e: '#ffb040!' },
    joints: ['lid (-11,13,0) parent=body', 'bt (8,17,0) parent=lid'],
    idle: ['wave [lid] amp=7 cycles=2'], walk: ['wave [lid] amp=9 cycles=2'],
    parts: {
      box: 'a box (body,0,0,0,12,4.4,6) round=1 blend=0\nh box (body,0,4,0,12.6,1,6.6) blend=0\nd box (body,9,-0.6,5,2.4,2.4,1.6) blend=0\ng box (body,9.4,-0.6,6.4,1.6,1.5,0.6) blend=0\nj dot (body,-9,2,12) size=1x1\nj dot (body,-9,-2,12) size=1x1\nj dot (body,3,2,12) size=1x1\ne dot (body,3,-1,12) size=3x1\nj limb (body,12,1,0,2) (body,17,2,0,1.3) blend=0',
      bag: 'd limb (body,-9,6,0,3) (body,8,6,0,3.4) blend=1\nt line (body,-8,5,12) (body,9,5.6,12) w=1\nd limb (lid,2,-1,0,2.6) (lid,19,2,0,3.4) blend=1\nt line (lid,2,0,12) (lid,20,2.4,12) w=1',
      top: 'c limb (lid,-1,2,0,1.6) (lid,20,6.4,0,1.8) blend=0\nc limb (lid,20,6.4,0,1.2) (lid,24,8,0,1) blend=0',
    },
    poses: { back: { lid: 20 }, hit: { lid: -4 }, past: { lid: -6 }, hurt: { lid: 14 } },
  }),
  // ================================================== the grotto
  stem({
    name: 'moray',
    about: 'A moray: green and gold, up out of its hole, its mouth never shut.',
    scale: 0.86, reach: 74, sway: 5,
    pts: [[-6, 0], [-9, 7], [-5, 14], [1, 17], [6, 19]], r: [4.6, 4.4, 4, 3.8, 3.6],
    mats: { a: '#8c8c30:shine2', h: '#c0b050', b: '#e0d080', d: '#5c6024', r: '#b84850', w: '#fff8e0', e: '#ffe860!', p: '#6c6470:stone' },
    under: 'p ball (-6,1,0,10,3.6,6) blend=1\np ball (3,0.6,3,5,2.4,4) blend=1\np ball (-14,0.6,2,4,2.4,4) blend=1',
    joints: ['jw (7,17,0) parent=b4'],
    parts: {
      fin: 'd limb (b1,-4.4,1,0,1.3) (b2,-3,3.6,0,1.4) (b3,-1,4.6,0,1.3) (b4,-1,4.4,0,0.6) blend=1\nh dot (b1,0,1,9) size=2x1\nh dot (b2,-1,1,9) size=1x2\nh dot (b2,1,-1,9) size=2x1\nh dot (b3,0,1,9) size=1x1',
      head: 'a ball (b4,1,0.6,0,4.6,3.8,3.6) blend=1\na limb (b4,2,1,0,3) (b4,10,2,0,1.7) blend=1\nr limb (b4,3,-1,0,1.7) (b4,9,-0.4,0,1) blend=0\nw dot (b4,9.4,0,8) size=1x2\nw dot (b4,6.4,-0.4,8) size=1x2\nk ball (b4,3,2.6,3,1.4,1.4,0.8) blend=0\ne dot (b4,3.4,2.8,9) size=1x1',
      jaw: 'a limb (jw,-2,0,0,2.2) (jw,6,-3.4,0,1.2) blend=1\nw dot (jw,5,-1,8) size=1x1\nw dot (jw,2.4,0,8) size=1x1',
    },
    idle: ['wave [jw] amp=10 phase=0.3'],
  }),
  drift({
    name: 'lantern_jelly',
    about: 'A lantern jelly: a bell of clear blue with a light in it, trailing its stings.',
    y: 17, scale: 0.9, rise: 2, by: 4, alpha: 225,
    mats: { a: '#5cb0c0', h: '#98e0e4', g: '#e8ffd0!', t: '#80ccd4', m: '#4890a4', b: '#c0f0ec' },
    joints: [0, 1, 2, 3].flatMap((i) => [0, 1, 2].map((q) => `t${i}${q} ${P(-6 + i * 4, 14 - q * 5, i % 2 ? 2 : -2)} parent=${q ? `t${i}${q - 1}` : 'body'}`)),
    parts: {
      stings: [0, 1, 2, 3].map((i) => `${i % 2 ? 't' : 'm'} limb (t${i}0,1.3) (t${i}1,${i % 2 ? 1 : -1},0,0,1) (t${i}2,0.6) blend=0.6`).join('\n'),
      bell: 'a ball (body,0,1.6,0,9.4,7,8) blend=0\na ball (body,0,-2,0,10,2.6,8.6) blend=1\nh ball (body,-2,4,4,5,3.4,3.6) blend=1\ng ball (body,1,0.6,7,3,2.4,1.4) blend=0\nb line (body,-9,-3.4,12) (body,-3,-4.4,12) (body,4,-4.4,12) (body,9,-3.4,12) w=1',
    },
    idle: ['pulse [body] amp=0.08', ...[0, 1, 2, 3].map((i) => `wave [t${i}0,t${i}1,t${i}2] amp=13 lag=0.18 phase=${i * 0.2}`)],
    also: { rest: { n: 8, once: false, keys: [[0, { 'body.move': P(0, -9), body: 0 }]], rules: ['pulse [body] amp=0.03', ...[0, 1, 2, 3].map((i) => `wave [t${i}0,t${i}1] amp=6 lag=0.18 phase=${i * 0.2}`)] } },
  }),
  plain({
    name: 'shrimpkin',
    about: 'Shrimpkin: two or three together, striped red, and never still.',
    scale: 0.9, by: 7, tip: 4, air: true,
    joints: ['body (0,10,0) parent=root', 'a0 (5,13,0) parent=body', 'a1 (-1,14,0) parent=a0', 'a2 (-6,11,0) parent=a1', 'b0 (4,5,3) parent=body', 'b1 (-2,6,3) parent=b0', 'b2 (-7,3,3) parent=b1'],
    mats: { a: '#f4e0d4', r: '#e05038', d: '#c0a098', w: '#ffffff' },
    parts: Object.fromEntries(['a', 'b'].map((q) => [q === 'a' ? 'one' : 'two', `a limb (${q}0,2.7) (${q}1,2.4) (${q}2,1.7) (${q}2,-3.4,-2.4,0,1.2) blend=1\nr limb (${q}2,-3,-2,0,1.3) (${q}2,-6.4,-1,0,1) blend=0\nr limb (${q}0,-1.6,2.4,1.4,1) (${q}0,-2.4,-2,1.4,1) blend=0\nr limb (${q}1,-0.6,2.2,1.4,1) (${q}1,-1.4,-1.8,1.4,1) blend=0\nr limb (${q}2,-0.4,1.4,1.4,0.8) (${q}2,-1.2,-1.4,1.4,0.8) blend=0\na limb (${q}0,2,0.6,0,1.6) (${q}0,6,1.6,0,0.5) blend=1\nk dot (${q}0,2.6,1.4,8) size=1x1\nr line (${q}0,4,1.4,7) (${q}0,9,4.4,7) (${q}0,13,3,7) w=1\nd line (${q}0,0,-2,7) (${q}0,1,-4.6,7) w=1\nd line (${q}1,0,-2,7) (${q}1,0.4,-4,7) w=1`])),
    rules: { idle: ['wave [a0] amp=5 move=(1,1.4,0)', 'wave [b0] amp=5 move=(1,1.2,0) phase=0.5', 'wave [a1,a2] amp=10 lag=0.2', 'wave [b1,b2] amp=10 lag=0.2 phase=0.4'], walk: ['wave [a0] amp=7 move=(1.6,1.6,0) cycles=2', 'wave [b0] amp=7 move=(1.6,1.4,0) cycles=2 phase=0.5', 'wave [a1,a2] amp=20 lag=0.2 cycles=2', 'wave [b1,b2] amp=20 lag=0.2 phase=0.4 cycles=2'] },
  }),
  // ================================================== the catacombs
  stem({
    name: 'loculus_hand',
    about: 'A grasping hand: up out of the bones, feeling for a throat.',
    scale: 0.82, reach: 90, sway: 5,
    pts: [[-3, 0], [-4, 8], [-1, 15]], r: [2.4, 1.9, 2.2],
    joints: [0, 1, 2, 3].flatMap((i) => [`f${i}0 ${P(-4.6 + i * 2.7, 19 - Math.abs(i - 1.4) * 0.8, i - 1)} parent=b2`, `f${i}1 ${P(-8 + i * 4.8, 25 - Math.abs(i - 1.4) * 1.6, i - 1)} parent=f${i}0`]),
    mats: { a: '#c8bc98', h: '#e4dcbc', d: '#8c8064', r: '#5c5048', w: '#f0e8cc' },
    under: 'd ball (-3,0.6,0,8,2.6,5) blend=0\nh ball (2,1.6,4,2.4,2,2) blend=0\nk dot (2.6,1.8,9) size=1x1\nh limb (-10,1,4,1) (-5,2,5,1) blend=0\nr coat (b0,0,3,0,3) on=a len=4 w=1.8 step=2 lift=0.3 dir=(0,-1,0)',
    stem: 'a limb (b0,2.2) (b1,1.7) (b2,0,-1,0,1.8) blend=0.6\nu line (b0,0,2,7) (b1,0,2,7) (b2,0,-3,7) w=1\nh ball (b2,0,1.6,0,3.6,3,2.4) blend=0.6',
    parts: { fingers: [0, 1, 2, 3].map((i) => `h limb (f${i}0,0,-1,0,1.3) (f${i}1,1.1) blend=0\na limb (f${i}1,1) (f${i}1,${i - 0.6},4.4,0,0.5) blend=0`).join('\n') + '\nh limb (b2,2.4,0,2,1.3) (b2,6,3,2.4,1.1) (b2,7.4,6.4,2.4,0.6) blend=0.3' },
    idle: ['wave [f01,f11,f21,f31] amp=16 lag=0.12'],
    more: { hit: { 'body.move': P(1, 0), b1: -36, b2: -40, f01: -40, f11: -46, f21: -50, f31: -54 }, past: { 'body.move': P(1, 0), b1: -40, b2: -44, f01: -70, f11: -76, f21: -80, f31: -84 } },
    also: { rest: { n: 8, once: false, keys: [[0, { 'body.move': P(0, -12), body: 0 }]], rules: ['wave [f01,f11,f21,f31] amp=9 lag=0.12'] } },
  }),
  // ================================================== the vault
  plain({
    name: 'quicksilver',
    about: 'Quicksilver: a pool of it that rears up and looks at you with nothing.',
    scale: 0.95, by: 6, tip: 0,
    joints: ['body (0,5,0) parent=root', 'top (1,9,0) parent=body', 'd1 (-9,3,3) parent=body', 'd2 (9,2.4,3) parent=body'],
    mats: { a: '#94a4b8:metal', h: '#d8e4f0:metal', l: '#ffffff!' },
    parts: { it: 'a ball (body,0,-1,0,11.6,4,8) blend=2\na ball (body,0,1,0,8.6,5.4,6.4) blend=2\na ball (top,5,4,4) blend=3\nh ball (body,-3,3.6,5,3.4,2,1.6) blend=1\nl dot (body,-4,4.4,12) size=3x1\na ball (d1,3,2.4,2.6) blend=2\na ball (d2,2.6,2,2.4) blend=2' },
    rules: { idle: ['pulse [body] amp=0.05', 'wave [top] amp=0 move=(1.4,1.4,0)', 'wave [d1,d2] amp=0 move=(1.6,0,0) lag=0.5'], walk: ['pulse [body] amp=0.1', 'wave [top] amp=0 move=(3,1.6,0)', 'wave [d1,d2] amp=0 move=(3,0,0) lag=0.5'] },
    poses: { back: { 'top.move': P(-3, 5) }, mid: { 'top.move': P(3, 5) }, hit: { 'top.move': P(9, 1), 'd2.move': P(4, 1) }, past: { 'top.move': P(9, -2), 'd2.move': P(5, 0) }, hurt: { 'top.move': P(-5, 0) } },
  }),
  plain({
    name: 'quicksilver_bead',
    about: 'A bead of quicksilver, off the pool, rolling home.',
    scale: 0.95, by: 5, tip: 0,
    joints: ['body (0,4,0) parent=root', 't1 (-6,2,0) parent=body', 't2 (-10,1.4,0) parent=t1'],
    mats: { a: '#94a4b8:metal', h: '#d8e4f0:metal', l: '#ffffff!' },
    parts: { it: 'a ball (body,0,0,0,4.8,4,4) blend=1\na limb (body,-2,-1,0,2.4) (t1,1.6) (t2,0.7) blend=1.4\nh ball (body,-0.6,1.4,3,2,1.4,1) blend=0.6\nl dot (body,-1,2,9) size=2x1\nk dot (body,2,0.6,9) size=1x1' },
    rules: { idle: ['pulse [body] amp=0.07', 'wave [t1,t2] amp=10 lag=0.2'], walk: ['wave [body] amp=0 move=(0,1.4,0) cycles=2', 'wave [t1,t2] amp=20 lag=0.2'] },
  }),
  // ================================================== the gut
  stem({
    name: 'gutworm',
    about: 'A gutworm: banded dark and red, spined down its back, a flower of a mouth full of teeth.',
    scale: 0.84, reach: 62, sway: 8,
    pts: [[-5, 0], [-9, 5], [-9, 11], [-4, 15], [2, 16]], r: [5.4, 4.6, 3.8, 3.2, 3],
    mats: { a: '#7c3450:shine2', h: '#b45468', d: '#54203c', r: '#380c24', p: '#d87c84', w: '#fff4d0', g: '#c8d850' },
    under: 'd ball (-7,0.6,0,10,2.6,5) blend=1\nd ball (3,0.6,3,4,1.8,3) blend=1\ng ball (-14,1,4,1.6,1.4,1.2) blend=0',
    parts: {
      bands: `${[0, 1, 2, 3].map((i) => `h shell (b${i},0,0,0,${[5.6, 4.9, 4.1, 3.5][i]},1.3,${[5.6, 4.9, 4.1, 3.5][i]}) on=a thick=0.7`).join('\n')}\n${[1, 2, 3].map((i) => `w limb (b${i},${[0, -4, -3, -1][i]},${[0, 0.6, 2.6, 3][i]},0,1.1) (b${i},${[0, -8, -6.4, -3][i]},${[0, 2, 5.6, 6.6][i]},0,0.3) blend=0`).join('\n')}`,
      maw: 'p limb (b4,1,2,-1,2) (b4,5,7,-2,2) (b4,9,9,-2,0.5) blend=1\np limb (b4,1,-2,-1,2) (b4,4,-7,-2,1.9) (b4,7,-10,-2,0.5) blend=1\nr ball (b4,3,0,0,2.6,4.8,3.6) blend=0\nh limb (b4,1,1.6,3,1.7) (b4,6,4,5,1.7) (b4,11,4,5,0.4) blend=1\nh limb (b4,1,-1.6,3,1.7) (b4,5,-4.4,5,1.6) (b4,9,-6,5,0.4) blend=1\nw dot (b4,5,2,10) size=1x1\nw dot (b4,5.6,-0.4,10) size=1x1\nw dot (b4,4.6,-2.6,10) size=1x1\ng dot (b3,0,1,10) size=1x1\ng dot (b1,0,1,10) size=1x1',
    },
  }),
  plain({
    name: 'bile_blister',
    about: 'A bile blister: a green swelling in the floor, near to bursting.',
    scale: 0.95, by: 0, tip: 0, soil: true,
    joints: ['body (0,4,0) parent=root', 'b1 (-5,7,4) parent=body', 'b2 (5,6,5) parent=body'],
    mats: { a: '#94b028:shine4', h: '#d0e050:shine4', d: '#a83c4c', r: '#d06070', g: '#f4ff90!', v: '#6c8c20' },
    parts: { it: 'd ball (body,0,-3,0,12,2.6,8) blend=0\nr ball (body,0,-2,2,11,1.8,7) blend=0\na ball (body,0,2,0,9.4,7.4,7) blend=0\nh ball (body,-2.6,5,4,3.6,2.6,2.4) blend=1\nv line (body,3,7,11) (body,5,2,11) (body,3.4,-1,11) w=1\nv line (body,5,2,11) (body,8,1,11) w=1\nv line (body,-6,1,11) (body,-3.4,-1.4,11) w=1\na ball (b1,2.2,1.9,1.4) blend=0\na ball (b2,1.9,1.7,1.4) blend=0\ng dot (body,-3.6,6.4,12) size=2x1' },
    rules: { idle: ['pulse [body] amp=0.06', 'pulse [b1,b2] amp=0.2 phase=0.4'], walk: ['pulse [body] amp=0.06', 'pulse [b1,b2] amp=0.2 phase=0.4'] },
    poses: { back: { 'body.scale': '(1.16,1.2,1.1)' }, mid: { 'body.scale': '(1.24,1.3,1.2)' }, hit: { 'body.scale': '(1.3,0.6,1.2)' }, past: { 'body.scale': '(1.3,0.55,1.2)' }, hurt: { 'body.scale': '(1.14,0.8,1.1)' } },
  }),
  bug({
    name: 'ambergris_hermit',
    about: 'An ambergris hermit: a crab that wears a lump of ambergris, and shuts itself in it.',
    y: 6.4, scale: 0.88, z: 4, by: 5,
    legs: [[7, 11, 7, 12], [4, 6, 8, 6], [0, 0, 8, 0]], lr: 1.4,
    mats: { a: '#a89c84:stone', h: '#c8bca0:stone', d: '#7c705c', l: '#d86438', c: '#e87c48', e: '#ffffff!', g: '#e8d8a0' },
    joints: ['cl (12,7,5) parent=body', 'hd (8,7,2) parent=body'],
    idle: ['wave [cl] amp=8', 'wave [hd] amp=3'],
    parts: {
      head: 'l ball (hd,0,0,0,3.8,3.2,3.4) blend=0\nl limb (hd,2,2,1.4,0.7) (hd,3.4,5,1.6,0.6) blend=0\nk ball (hd,3.6,5.8,1.8,1.1,1.1,0.9) blend=0\ne dot (hd,4,6,9) size=1x1',
      lump: 'a ball (body,-4,4,0,8.6,7.6,7) blend=0\na ball (body,-9,2,1,5,5,5) blend=2\na ball (body,0,7,1,5,4.4,5) blend=2\nh ball (body,-3,8,4,3.4,2.4,2) blend=1\nd ball (body,-8,4,5.4,1.7,1.5,0.8) blend=0\nd ball (body,-1.4,3,6.4,1.4,1.4,0.8) blend=0\ng dot (body,-5,10,12) size=2x1',
    },
    over: 'l limb (body,7,0,4,1.6) (cl,1.7) blend=0\nc ball (cl,2,1.4,0,3.2,3,2.2) blend=1\nc limb (cl,3,3,0,1.7) (cl,6,5.6,0,0.7) blend=0.6\nc limb (cl,3.6,0.4,0,1.5) (cl,7,1.6,0,0.6) blend=0.4',
    poses: { back: { cl: 40 }, hit: { cl: -14 }, past: { cl: -20 }, hurt: { 'hd.move': P(-6, 0), 'cl.move': P(-6, 0) } },
    also: { rest: { n: 4, once: false, planted: false, keys: [[0, { 'body.move': P(0, -3), 'hd.move': P(-8, -1), 'cl.move': P(-9, 1), ...Object.fromEntries(['n0', 'f0', 'n1', 'f1', 'n2', 'f2'].map((q, i) => [`h${q}.move`, P(-9 + (i >> 1) * 3, 1)])), ...Object.fromEntries(['n0', 'f0', 'n1', 'f1', 'n2', 'f2'].map((q) => [`n${q}.move`, P(-1, -3)])) }]], rules: ['pulse [body] amp=0.02'] } },
  }),
  // ================================================== the salt
  plain({
    name: 'salt_bloom',
    about: 'A salt bloom: a crown of white crystal, pink at its foot, that grows as you watch.',
    scale: 0.95, by: 0, tip: 0, soil: true,
    joints: ['body (0,1,0) parent=root', 'c1 (0,2,0) parent=body', 'c2 (-6,2,2) parent=body', 'c3 (6,2,2) parent=body'],
    mats: { a: '#e8e4f0:shine3', h: '#ffffff:shine3', p: '#f0a4b4', g: '#80f0d8!', d: '#c8b8c8' },
    parts: {
      back: 'd limb (c2,1,0,-3,2.2) (c2,-1,10,-3,1.6) (c2,-1.6,14,-3,0.2) blend=0\nd limb (c3,-1,0,-3,2.2) (c3,1,11,-3,1.6) (c3,1.6,15,-3,0.2) blend=0',
      it: 'a limb (c1,2.7) (c1,0,13,0,2.2) (c1,0,20,0,0.2) blend=0\nh limb (c1,-1.4,1,2,1) (c1,-0.6,14,1.4,0.8) (c1,0,18,1,0.2) blend=0\na limb (c2,2.4) (c2,-4,8,0,1.8) (c2,-6,13,0,0.2) blend=0\nh limb (c2,-1,1,2,0.9) (c2,-4.6,8.6,1.4,0.6) blend=0\na limb (c3,2.4) (c3,4,9,0,1.8) (c3,6,14,0,0.2) blend=0\na limb (body,-9,1,4,1.7) (body,-13,6,4,0.2) blend=0\na limb (body,9,1,4,1.7) (body,13,6,4,0.2) blend=0\np ball (body,0,0.4,3,11.6,2.2,5) blend=0\ng dot (c1,0,6,12) size=2x2\na limb (body,-3,0,7,1.7) (body,-3.6,5,7,0.2) blend=0\na limb (body,3.6,0,7,1.7) (body,4.6,6,7,0.2) blend=0',
    },
    rules: { idle: ['pulse [c1] amp=0.03', 'pulse [c2,c3] amp=0.04 lag=0.4'], walk: ['pulse [c1] amp=0.03', 'pulse [c2,c3] amp=0.04 lag=0.4'] },
    poses: { back: { 'c1.scale': '(1.1,0.7,1)', 'c2.scale': '(1.1,0.7,1)', 'c3.scale': '(1.1,0.7,1)' }, mid: { 'c1.scale': '(1,1.2,1)', c2: 6, c3: -6 }, hit: { 'c1.scale': '(1,1.3,1)', 'c2.scale': '(1,1.35,1)', 'c3.scale': '(1,1.35,1)', c2: 14, c3: -14 }, past: { 'c1.scale': '(1,1.24,1)', c2: 12, c3: -12 }, hurt: { c1: 6, c2: 8, c3: 4 } },
  }),
  plain({
    name: 'pale_flamingo',
    about: 'A pale flamingo: pink gone to bone, on one leg and then the other.',
    scale: 0.8, by: 5,
    joints: ['body (-2,19,0) parent=root', 'n0 (4,21,0) parent=body', 'n1 (7,26,0) parent=n0', 'n2 (4,31,0) parent=n1', 'hd (8,35,0) parent=n2', 'hn (0,17,1.4) parent=body', 'kn (-2.4,9.6,1.4) parent=hn', 'tn (0.4,1,1.4) parent=kn', 'hf (-2,17,-1.4) parent=body', 'kf (-5,9.6,-1.4) parent=hf', 'tf (-3,1,-1.4) parent=kf'],
    feet: { tn: [1.4, 1, 1.4], tf: [-4, 1, -1.4] }, gait: ['step [tn,tf] stride=9 lift=5 duty=0.55 lag=0.5'],
    mats: { a: '#f4b8c4', h: '#ffdce0', d: '#d88ca0', l: '#e0889c', m: '#a86478', o: '#2c2028' },
    parts: {
      far: 'm limb (hf,1) (kf,0.8) (tf,0.8) blend=0\nm limb (tf,0,0,0,0.8) (tf,3,-0.4,0,0.6) blend=0',
      body: 'a ball (body,0,0,0,8,5.4,5) blend=1\na limb (body,-5,0.6,0,3.6) (body,-12,-2,0,0.8) blend=2\nh ball (body,-1,1.4,4,6,3.4,2) blend=1\nd line (body,-8,-0.6,10) (body,-2,-2.4,10) w=1\no limb (body,-9,-2.4,3,0.9) (body,-13,-3.6,3,0.4) blend=0',
      neck: 'a limb (body,4,1,0,3) (n0,2.2) (n1,1.7) (n2,1.6) (hd,-1,0,0,1.8) blend=2\nh ball (hd,0,0.4,0,2.9,2.5,2.3) blend=1\no limb (hd,2,0,0,1.5) (hd,6,-0.6,0,1.3) (hd,7,-3.6,0,0.7) blend=0.6\nk dot (hd,0.8,1,7) size=1x1',
      near: 'l limb (hn,1.1) (kn,0.9) (tn,0.9) blend=0\nl ball (kn,1.2,1.2,1.2) blend=0\nl limb (tn,0,0,0,0.9) (tn,3.4,-0.4,0,0.7) blend=0',
    },
    rules: { idle: ['wave [n0,n1,n2,hd] amp=3 lag=0.15', 'wave [body] amp=0.8'], walk: ['wave [n0,n1,n2,hd] amp=6 cycles=2 lag=0.15', 'wave [body] amp=1.4 cycles=2'] },
    poses: { back: { n0: 24, n1: 10, hd: -20 }, hit: { n0: -40, n1: -34, n2: -24, hd: 30 }, past: { n0: -46, n1: -36, n2: -24, hd: 30 }, hurt: { n0: 30, n1: 14 } },
  }),
  // ================================================== the warren
  drift({
    name: 'gloom_moth',
    about: 'A gloom moth: wings like old bark, eyes on them, and dust.',
    y: 11, scale: 0.86, rise: 2.4, by: 6,
    mats: { a: '#7c6448', h: '#a08460', f: '#a8885c', s: '#5c4838', g: '#66503a', r: '#f0d080', b: '#e0d0a8', l: '#5c4838', o: '#48382c' },
    joints: ['wn (0,13,2) parent=body', 'wf (2,13,-3) parent=body'],
    parts: {
      far: 's limb (wf,1.6) (wf,3,8,0,4.4) (wf,3,14,0,3) (wf,5,18,0,0.6) blend=2.4',
      body: 'a limb (body,3,1.4,0,3) (body,-3,-1,0,2.8) (body,-10,-4,0,1.2) blend=1.6\nu line (body,-4,2,7) (body,-4,-4,7) w=1\nu line (body,-7,1,7) (body,-7,-5,7) w=1\nb ball (body,4.4,2,0,3.6,3.4,3.4) blend=1\nk ball (body,7,2.4,2,1.5,1.7,1) blend=0\nh limb (body,6,5,1,0.8) (body,10,9,1.6,0.8) (body,14,9,1.6,0.4) blend=0\nl limb (body,2,-2,3,0.7) (body,4,-5,3,0.4) blend=0\nl limb (body,-1,-2,3,0.7) (body,0,-6,3,0.4) blend=0',
      near: 'f limb (wn,0,0,0,2) (wn,-4,8,0,5.2) (wn,-7,15,0,3.8) (wn,-7,20,0,0.6) blend=3\nf limb (wn,-1,0,0,1.6) (wn,-9,3,0,3.6) (wn,-13,3,0,1.4) blend=2.6\no limb (wn,-11,14,1,1) (wn,-7.4,20,1,0.7) blend=0\ng line (wn,-1,2,8) (wn,-9,12,8) w=1\ng line (wn,-2,1,8) (wn,-12,4,8) w=1\nr ball (wn,-5,12,4.4,2.4,2.4,0.8) blend=0\nk dot (wn,-5,12,9) size=2x2',
    },
    idle: ['wave [wn] amp=34 cycles=2', 'wave [wf] amp=-24 cycles=2'], walk: ['wave [wn] amp=40 cycles=2', 'wave [wf] amp=-30 cycles=2'],
  }),
  crawl({
    name: 'larder_grub',
    about: 'A larder grub: fat, white, and somebody\'s supper.',
    scale: 0.9, rings: 6, from: 8, gap: 4, r: [3.8, 4.8, 5.4, 5.2, 4.4, 3], meld: 0.4,
    mats: { a: '#f0e4c0:shine1', h: '#fff8dc', b: '#a86c34', d: '#c8b088', l: '#b88858' },
    parts: { head: 'b ball (r0,3.4,-0.4,0,2.8,2.8,2.8) blend=0\nk dot (r0,4.4,0.4,8) size=1x1\nl limb (r0,5,-2,1.6,0.8) (r0,6.6,-3,1.6,0.4) blend=0\n' + [1, 2, 3].map((i) => `l limb (r${i},0,-3.6,4,0.9) (r${i},0.8,-5,4.4,0.5) blend=0\nd dot (r${i},0,0,10) size=1x1`).join('\n') },
  }),
  plain({
    name: 'rootbound',
    about: 'One of the rootbound: roots wound round and round something that still stands.',
    scale: 0.9, by: 4,
    joints: ['body (0,9,0) parent=root', 'tp (0,19,0) parent=body', 'an (5,17,4) parent=tp', 'ah (9,11,5) parent=an', 'af (4,17,-4) parent=tp', 'fl (3,1.4,3) parent=root', 'fr (-4,1.4,-2) parent=root'],
    mats: { a: '#5c4830', h: '#8c7048', g: '#4c7c38', d: '#34281e', e: '#d0ff70!', l: '#74a044' },
    parts: {
      far: 'd limb (af,1.6) (af,4,-6,0,1.4) (af,6,-9,0,0.6) blend=0.4\nd limb (body,-2,-4,-2,2.4) (fr,0,0,0,2) (fr,-3,-0.6,0,1) blend=0.6',
      core: `d limb (body,0,-4,0,5.4) (tp,-0.4,0,0,4.6) blend=1\na limb (tp,0,1,0,3.8) (tp,0.4,6,0,2.6) (tp,-1,10,0,0.6) blend=1\n${[[-5, 0], [-0.4, 1], [4.2, 0], [8.6, 1]].map(([y, i]) => `${i ? 'a' : 'h'} limb (body,-6,${y + 2.4},1,1.5) (body,0,${y},6,1.7) (body,6,${y + 1.6},2,1.5) blend=0.4`).join('\n')}\ng ball (body,-4,1,5,2,1.6,1.2) blend=0\nl ball (tp,-2.6,6,2,2.2,1.6,1.4) blend=0\nl ball (body,3.6,7.4,5,1.7,1.3,1) blend=0\nk ball (tp,2.4,2,3.4,1.9,1.9,1) blend=0\ne dot (tp,2.6,2.4,10) size=2x1`,
      near: 'a limb (body,2,-4,2,2.6) (fl,0,0,0,2.2) (fl,4,-0.6,0,1) blend=0.6\nh limb (fl,0,0,1,1.2) (fl,-3,-0.6,2,0.6) blend=0.4\nh limb (an,1.9) (ah,1.6) blend=0.6\nh limb (ah,1.4) (ah,3,-1.6,0,0.5) blend=0\nh limb (ah,1.4) (ah,1.6,-3.6,0,0.5) blend=0',
    },
    rules: { idle: ['wave [body] amp=1.4', 'wave [tp] amp=2 phase=0.3', 'wave [an,ah] amp=4 lag=0.2'], walk: ['wave [body] amp=3 move=(0,0.6,0)', 'wave [tp] amp=-4 phase=0.2', 'wave [fl] amp=0 move=(3,0,0)', 'wave [fr] amp=0 move=(3,0,0) phase=0.5', 'wave [an,ah] amp=12 lag=0.2'] },
    poses: { back: { an: 90, ah: 40, af: 60 }, mid: { an: 60, ah: 20 }, hit: { an: 10, ah: 30, af: 10 }, past: { an: 0, ah: 24 } },
  }),
  // ================================================== the hollow hill
  beast({
    name: 'witch_hare',
    about: 'A witch-hare: long in the ear and horned, one eye too knowing.',
    scale: 0.8, lunge: 9, step: 9, lift: 5,
    mats: { a: '#a07850', h: '#c09c70', b: '#e8d8b8', o: '#d8c8a0', p: '#c09c70', e: '#c060ff!', w: '#ffffff' }, paw: 'p',
    hip: [-7, 9.4], chest: [4, 10.4], z: 2.4, spine: { neck: [7, 14], head: [10, 18], jaw: [11.4, 16] },
    thick: { front: [2.8, 1.9, 1.5, 1.1, 1.3, 1.2], back: [5.4, 3, 1.8, 1.2, 1.4, 1.3] },
    tail: [[-13.6, 10.4]], tailArt: 'b ball (tail,-0.4,0.6,0,2.4,2.4,2.2) blend=0',
    body: 'a limb (hip,0,0.6,0,5.8) (-1,11,0,5) (chest,0,0,0,4.6) blend=2.4\nb ball (chest,1.6,-2,1,3,2.6,3) blend=1',
    head: 'a limb (chest,1,2,0,3.6) (head,-1,-1,0,2.7) blend=2\na ball (head,0,0,0,3.6,3.3,3) blend=1\na limb (head,1.4,-0.8,0,2.2) (head,4,-1.4,0,1.5) blend=1\nk dot (head,5.4,-0.8,6) size=1x1\nh limb (head,-1.4,2.4,1.6,1.4) (head,-4,8,2,1.7) (head,-6,12,2,0.6) blend=0.6\nh limb (head,-0.4,2.4,-1.6,1.3) (head,-1,9,-2,1.5) (head,-1.6,13,-2,0.5) blend=0.6\no limb (head,1.4,2.6,1.4,0.9) (head,3,6.4,2,0.7) (head,2,10,2,0.4) blend=0\no limb (head,2.8,6,2,0.7) (head,5.6,8,2,0.3) blend=0\nk dot (head,1.4,0.8,7) size=2x2\ne dot (head,1.6,1,8) size=1x2',
  }),
  // ================================================== the broch
  plain({
    name: 'fulmar',
    about: 'A fulmar: grey over white, stiff-winged, with something foul to spit.',
    scale: 0.92, by: 5,
    joints: ['body (0,9,0) parent=root', 'nk (6,12,0) parent=body', 'hd (8,15.6,0) parent=nk', 'wg (3,12,4) parent=body', 'wt (-6,11,4) parent=wg', 'hn (0,6,1.6) parent=body', 'kn (-1,3.6,1.6) parent=hn', 'tn (0.6,0.8,1.6) parent=kn', 'hf (-1,6,-1.6) parent=body', 'kf (-2,3.6,-1.6) parent=hf', 'tf (-1,0.8,-1.6) parent=kf'],
    feet: { tn: [1.6, 0.8, 1.6], tf: [-1.6, 0.8, -1.6] }, gait: ['step [tn,tf] stride=5 lift=2.4 duty=0.55 lag=0.5'],
    mats: { a: '#f0f0ec', f: '#8494a4', h: '#a8b8c4', d: '#4c5868', y: '#e0a838', l: '#c8a060', m: '#94744c' },
    parts: {
      far: 'm limb (hf,1) (kf,0.9) (tf,0.8) blend=0\nm limb (tf,0,0,0,0.8) (tf,2.6,-0.4,0,0.7) blend=0',
      body: 'f limb (body,-6,1.6,0,2.6) (body,-13,1.6,0,1.2) blend=1\na ball (body,0,0,0,8,5,4.6) blend=2\na limb (body,4,2,0,3.6) (nk,3) (hd,-0.4,0,0,3) blend=2\na ball (hd,0,0.6,0,3.5,3.1,3) blend=1\ny limb (hd,2.6,0,0,1.3) (hd,6.4,-0.4,0,1.1) (hd,7,-1.8,0,0.5) blend=0.4\nd limb (hd,2.8,1.2,0,0.7) (hd,5,1,0,0.7) blend=0\nk dot (hd,1,1.2,7) size=2x1',
      near: 'l limb (hn,1.1) (kn,1) (tn,0.9) blend=0\nl limb (tn,0,0,0,0.9) (tn,3,-0.4,0,0.8) blend=0',
      wing: 'h ball (wg,-1,-0.6,0,4.6,3.4,1.6) blend=0\nf limb (wg,-3,-1,0.6,3) (wt,0,0,0,2.4) (wt,-6,-0.6,0,1.2) blend=1.6\nd limb (wt,-3,-1,0.6,1.3) (wt,-9,-1,0,0.6) blend=0\nd line (wg,-5,-2.4,8) (wt,-1,-1.8,8) w=1',
    },
    rules: { idle: ['wave [body] amp=1', 'wave [nk,hd] amp=4 lag=0.2'], walk: ['wave [body] amp=4', 'wave [nk,hd] amp=-4 cycles=2 lag=0.2'] },
    poses: { back: { nk: 24, hd: -10, wg: -40, wt: -20 }, hit: { nk: -40, hd: 34, wg: -60, wt: -30 }, past: { nk: -44, hd: 36, wg: -50 }, hurt: { nk: 20, wg: -30 } },
  }),
  // ================================================== the rift and the gullet
  beast({
    name: 'void_stalker',
    about: 'A void stalker: a long black cat with a seam of stars down it and no face.',
    scale: 0.72, lunge: 10, step: 11,
    mats: { a: '#34285c', h: '#4c3c80', p: '#241c44', g: '#60e0ff!', e: '#80ffff!', q: '#a060ff!' }, paw: 'p',
    hip: [-11, 19], chest: [8, 19], spine: { neck: [13, 21], head: [18, 21.6], jaw: [20, 19.6] },
    thick: { front: [3.6, 2, 1.5, 1.2, 1.5, 1.3], back: [4.8, 2.4, 1.6, 1.2, 1.5, 1.3] },
    tail: [[-17, 20], [-23, 24], [-27, 30], [-25, 36]], tailArt: 'a limb (tail,1.6) (tail1,1.3) (tail2,1) (tail3,0.5) blend=1',
    body: 'a limb (hip,0,0,0,4.8) (0,20,0,4) (chest,0,0,0,5.4) blend=3\nh spikes (hip,-2,4.6,0,0.6) (chest,2,5.4,0,0.6) step=3.4 dir=(-0.5,1,0)\ng line (hip,-2,1,10) (0,20.4,10) (chest,3,1,10) w=1\nq dot (-4,18,10) size=1x1\nq dot (3,22,10) size=1x1',
    head: 'a limb (chest,3,1,0,4) (head,-1,0,0,3) blend=2\nh limb (head,-2,0.6,0,3) (head,4,0,0,2.4) (head,9,-1.6,0,0.8) blend=1\na limb (head,-1,2.4,2,1.2) (head,-5,6.4,3,0.3) blend=0\ng line (head,1,0.6,9) (head,7,-0.6,9) w=1\ne dot (head,2,1.4,10) size=2x1',
  }),
  drift({
    name: 'shard_mote',
    about: 'A shard mote: a splinter of the rift, turning, with lesser ones about it.',
    y: 13, scale: 0.9, by: 6, rise: 2,
    mats: { a: '#5c40c0:shine4', h: '#a080ff:shine4', l: '#f0e8ff!', g: '#c0a0ff!' },
    joints: ['o1 (0,13,0) parent=body', 'o2 (0,13,0) parent=body'],
    parts: { it: 'a limb (body,0,0,0,3.8) (body,1,7,0,1.7) (body,1.6,11,0,0.2) blend=0\na limb (body,0,0,0,3.8) (body,-1,-6,0,1.6) (body,-1.4,-10,0,0.2) blend=0\nh limb (body,-1,0.6,2.6,1.6) (body,0.4,8,1,0.4) blend=0\nl dot (body,-1,2.4,9) size=1x2\nh limb (o1,8,-1.6,1,1.4) (o1,9,3,1,0.2) blend=0\nh limb (o1,8,-1.6,1,1.4) (o1,7.4,-4,1,0.2) blend=0\ng limb (o2,-8,0,1,1.2) (o2,-9,4,1,0.2) blend=0\ng limb (o2,-8,0,1,1.2) (o2,-7.4,-3,1,0.2) blend=0' },
    idle: ['wave [o1] amp=36', 'wave [o2] amp=36 phase=0.4'], walk: ['wave [o1] amp=60', 'wave [o2] amp=60 phase=0.4'],
  }),
  crawl({
    name: 'gut_leech',
    about: 'A gut leech: green-banded, a red round mouth.',
    scale: 0.86, rings: 8, from: 11, gap: 3.4, two: true, r: [3.2, 3.8, 4.2, 4.4, 4.2, 3.6, 2.8, 1.8], meld: 0.2, hump: 1.8,
    mats: { a: '#5c6c34:shine3', h: '#8c9848:shine3', r: '#d04048', w: '#fff0d0', d: '#3c4820' },
    parts: { head: 'r ball (r0,2.4,0.4,0,2.2,3,2.8) blend=0\nk ball (r0,3.6,0.4,0,1.2,1.7,1.7) blend=0\nw dot (r0,3,3,8) size=1x1\nw dot (r0,3,-1.6,8) size=1x1\nw dot (r0,4.4,0.6,8) size=1x1' },
  }),
  beast({
    name: 'acid_spitter',
    about: 'An acid spitter: a warty toad of a thing, its throat full.',
    scale: 0.84, on: 'soles', z: 4.6, step: 6, lift: 3, lunge: 5,
    mats: { a: '#7c8c3c', h: '#a0b050', b: '#d8dc90', p: '#6c7834', g: '#d0ff50!', d: '#4c5828', e: '#ffc040!' }, paw: 'p',
    hip: [-7, 7], chest: [4, 8], spine: { neck: [7, 10], head: [10, 11], jaw: [10, 7.4] },
    thick: { front: [3.2, 2.2, 1.9, 1.5, 1.8, 1.7], back: [5.4, 3, 2, 1.5, 1.8, 1.7] },
    body: 'a limb (hip,0,1,0,6) (-1,9.6,0,6.8) (chest,0,0,0,6) blend=3\nh ball (-3,15.4,3,1.9,1.4,1.6) blend=0.6\nh ball (-8,12.6,4,1.6,1.4,1.4) blend=0.6\nh ball (2,14.8,4,1.6,1.3,1.4) blend=0.6\ng dot (-3,15.6,10) size=1x1\ng dot (-8,13,10) size=1x1',
    head: 'a limb (chest,2,1,0,5.6) (head,-1,0,0,5) blend=2\na ball (head,1.4,-0.4,0,6,3.9,5) blend=1.4\nh ball (head,0.6,3.6,3,2.4,2.3,2) blend=0.4\nk dot (head,1.4,4,9) size=2x2\ne dot (head,1.4,4.4,10) size=2x1\nd line (head,0,-2,9) (head,7.4,-1.6,9) w=1',
    jaw: 'b ball (jaw,1,-0.4,0,5.4,3.6,4.6) blend=0\ng ball (jaw,2,-1,3,2.6,1.7,1.7) blend=0',
  }),
  crawl({
    name: 'maw_larva',
    about: 'A maw larva: cream and red-ringed, all mouth at the one end.',
    scale: 0.92, rings: 5, from: 7, gap: 3.8, r: [4.2, 4.2, 4, 3.6, 2.6], meld: 0.2,
    mats: { a: '#e8dcb8:shine1', r: '#c03c40', w: '#fff8e0', d: '#c0a888', l: '#d0b890' },
    parts: { head: 'r ball (r0,2.4,0.4,0,2.6,3.6,3.4) blend=0\nk ball (r0,3.8,0.4,0,1.5,2.4,2.4) blend=0\nw dot (r0,3.4,3.4,9) size=1x1\nw dot (r0,4.4,-1.6,9) size=1x1\nw dot (r0,4.8,1.4,9) size=1x1\n' + [1, 2, 3].map((i) => `r dot (r${i},0,1.4,10) size=1x1\nl limb (r${i},0,-3,3.6,0.8) (r${i},0.6,-4,4,0.5) blend=0`).join('\n') },
  }),
  bug({
    name: 'curseling',
    about: 'A curseling: a green knot of legs and spite with a red mouth.',
    y: 8, scale: 0.9, z: 4, by: 7,
    legs: [[5, 9, 11, 11], [1, 1.6, 12, 3], [-4, -8, 12, -9]], lr: 1.2, stride: 7, lift: 3,
    mats: { a: '#5c8c30', h: '#84b83c', l: '#4c7428', r: '#e04850', g: '#c0ff60!', w: '#fff8d8', e: '#ffff80!' },
    parts: { it: 'a ball (body,0,0.6,0,8,6.4,6.4) blend=0\nh spikes (body,-6,5,0,1) (body,3,6.4,0,1) step=2.8 dir=(-0.4,1,0)\nh ball (body,-3,3,5,2,1.7,1) blend=0.4\nr ball (body,5.4,-1.6,3,3.2,2.6,2.6) blend=0\nw dot (body,4.4,0.4,10) size=1x1\nw dot (body,6.8,0.2,10) size=1x1\nw dot (body,5.6,-3.4,10) size=1x1\nk ball (body,4,3.4,5,1.5,1.5,0.8) blend=0\ne dot (body,4.4,3.6,10) size=1x1\ne dot (body,1,3.2,10) size=1x1' },
  }),
  bug({
    name: 'rift_weaver',
    about: 'A rift weaver: a spider the colour of the dark between stars.',
    y: 11, scale: 0.84, z: 6, by: 6, lr: 0.85, stride: 8, lift: 4,
    legs: [[6, 13, 20, 17], [3, 6, 22, 8], [-1, -6, 22, -8], [-4, -13, 20, -17]],
    mats: { a: '#44347c', h: '#6c54b0', l: '#30265c', g: '#60d8ff!', q: '#b070ff!', e: '#80f0ff!' },
    parts: { it: 'a ball (body,-7,3.4,0,8.4,7,6.4) blend=0\nh ball (body,3.4,0.4,0,5,4.2,4.4) blend=0\ng line (body,-11,3,10) (body,-8,6,10) (body,-4,4,10) w=1\nq dot (body,-8,1.6,10) size=2x2\nq dot (body,-4.4,0.6,10) size=1x1\ne dot (body,5,1.4,10) size=1x1\ne dot (body,3,2,10) size=1x1\ne dot (body,6.4,0.2,10) size=1x1\nh limb (body,6,-1.4,2,1.2) (body,8,-4.4,2,0.5) blend=0' },
  }),
  bug({
    name: 'shardback',
    about: 'A shardback: a low red beetle with the rift grown out of its back.',
    y: 6, scale: 0.86, z: 5, by: 6,
    legs: [[7, 11, 8, 13], [2, 3, 9, 4], [-3, -4, 9, -5], [-7, -11, 8, -13]],
    mats: { a: '#943c30', h: '#c05c40', l: '#a04c34', g: '#8c60e8:shine4', q: '#d0b0ff:shine4', d: '#5c2828', e: '#ffd060!' },
    parts: { it: 'g limb (body,-7,4,-2,2) (body,-11,13,-2,0.2) blend=0\ng limb (body,-2,5,-2,2.2) (body,-3,17,-2,0.2) blend=0\ng limb (body,3,5,-2,1.9) (body,6,13,-2,0.2) blend=0\na ball (body,-1,1.6,0,11,5.6,7) blend=0\nh ball (body,-3,4,4,5,2.4,2.4) blend=1\nd line (body,-4,7,10) (body,-3,-2,10) w=1\nd line (body,3,6.4,10) (body,4,-2,10) w=1\nq limb (body,-5,5,3,1.7) (body,-8,12,3,0.2) blend=0\nq limb (body,0.6,5.6,3,1.7) (body,2,13,3,0.2) blend=0\nh ball (body,9.6,0,0,3.6,3.2,3.4) blend=0\nh limb (body,12,-1,2,1) (body,15,-2,2,0.4) blend=0\ne dot (body,10.6,1,10) size=2x1' },
  }),
  crawl({
    name: 'borer',
    about: 'A borer: a thick brown worm that goes up over itself, a mouth like an auger.',
    scale: 0.9, rings: 9, from: 11, gap: 3, two: true, r: [4, 4.2, 4.2, 4, 4, 3.8, 3.6, 3, 2], meld: 0.2, hump: 2.4,
    mats: { a: '#946050:shine1', h: '#b88070:shine1', r: '#7c2c30', w: '#f8ecd0', d: '#643c34' },
    parts: { head: 'd shell (r0,2,0,0,2,4.8,4.4) on=ah thick=0.8\nr ball (r0,3.4,0,0,2,3.4,3.2) blend=0\nw limb (r0,3.4,3,1.6,0.9) (r0,7,1,1.6,0.3) blend=0\nw limb (r0,3.4,-2.8,1.6,0.9) (r0,7,-1,1.6,0.3) blend=0\nw limb (r0,3.6,0,3,0.9) (r0,7.4,0,2.4,0.3) blend=0' },
    more: { back: { r0: 40, 'r0.move': P(-4, 9), 'r1.move': P(-3, 7), 'r2.move': P(-2, 4), 'r3.move': P(0, 2) }, hit: { r0: -14, 'r0.move': P(4, 1), 'r1.move': P(3, 1.4), 'r2.move': P(2, 1.4) }, past: { r0: -20, 'r0.move': P(4, 0), 'r1.move': P(3, 0.6), 'r2.move': P(2, 1) }, hurt: { r0: 24, 'r0.move': P(-2, 4), 'r1.move': P(-1, 2) } },
  }),
  bug({
    name: 'clutch_mother',
    about: 'A clutch-mother: swollen, pale, the young moving in her.',
    y: 8, scale: 0.92, z: 6, by: 4, stride: 4,
    legs: [[9, 14, 9, 15], [6, 9, 10, 9.6], [2, 3, 9, 3]], lr: 1.2,
    mats: { a: '#e8dcb0:shine2', h: '#fff8d4', g: '#c8d850', q: '#a0b030', d: '#c8b080', l: '#b08c58', b: '#a07848', e: '#e04030!' },
    joints: ['sac (-5,9,0) parent=body', 'y1 (-8,10,6) parent=sac', 'y2 (-2,8,7) parent=sac', 'y3 (-5,14,5) parent=sac'],
    idle: ['pulse [sac] amp=0.05', 'wave [y1,y2,y3] amp=0 move=(1,0.8,0) lag=0.3'],
    parts: { it: 'a ball (sac,0,0,0,10.4,8.4,7.4) blend=0\nd line (sac,3,8,11) (sac,4.6,0,11) (sac,3,-7,11) w=1\nd line (sac,-4,7.4,11) (sac,-3,0,11) (sac,-4,-6.6,11) w=1\nh ball (sac,-2,5,5,3.4,2,1.4) blend=1\ng ball (y1,2,1.9,1.2) blend=0\ng ball (y2,2.2,2,1.2) blend=0\ng ball (y3,1.7,1.6,1) blend=0\nq dot (y1,0,0,12) size=1x1\nq dot (y2,0,0,12) size=1x1\nb ball (body,7.4,-0.4,0,4.6,4,4) blend=0\nb ball (body,12,-1,0,3,2.8,2.8) blend=0\nl limb (body,14,-2.4,1.6,1) (body,17,-4,1.6,0.4) blend=0\ne dot (body,12.8,0,10) size=1x1\ne dot (body,11,0.6,10) size=1x1' },
  }),
];
