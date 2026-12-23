// The strange ones among the masters: what floats, what's grown together,
// what was built, and what's only a heart. (On rig/figure.mjs; limbs that
// curl are chains of joints, waved and hung by ArtSystem's own rules.)
//   (Off pictures of octopuses, wolf spiders, leatherback turtles, giant
// clams and bronze bells: how an arm tapers, where a leg is jointed.)
import { figure, P } from './rig/figure.mjs';

export const file = 'great_oddities';
export const key = 'GREAT_ODDITY_ART';
export const about = 'The strangest of the masters, every frame of what they do.';

const n1 = (v) => Math.round(v * 10) / 10;
const lerp = (a, b, t) => a + (b - a) * t;
const ring = (n, from, to, f) => Array.from({ length: n }, (_, i) => f((from + (to - from) * i / Math.max(1, n - 1)) * Math.PI / 180, i)).join('\n');

// An arm that curls: through `pts` ([x, y, z]), from `r` thick to `r2`.
// Its joints (off `on`), and it drawn of `c`, with suckers of `s`.
function arm(id, on, pts, r, r2, c, s, side = -1) {
  const J = pts.map(([x, y, z = 0], i) => `${id}${i} ${P(x, y, z)} parent=${i ? `${id}${i - 1}` : on}`);
  const R = (i) => n1(lerp(r, r2, i / (pts.length - 1)));
  const art = [`${c} limb ${pts.map((_, i) => `(${id}${i},${R(i)})`).join(' ')} blend=1`];
  if (s) for (let i = 0; i < pts.length - 1; i++) for (const t of [0.2, 0.7]) {
    const [dx, dy] = [pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]];
    const L = Math.hypot(dx, dy) || 1;
    const q = R(i) * 0.75;
    art.push(`${s} ball (${id}${i},${n1(dx * t - (dy / L) * q * side)},${n1(dy * t + (dx / L) * q * side)},${n1(R(i) * 0.6)},${n1(Math.max(0.6, R(i) * 0.4))},${n1(Math.max(0.6, R(i) * 0.4))},0.8) blend=0`);
  }
  return { ids: pts.map((_, i) => `${id}${i}`), joints: J, art: art.join('\n') };
}

// One body that heaves, leans and falls on you, with what's on it.
//   at: how high; by: how far it throws itself; limbs: arms that curl
//   (`lash`: which of them strike, and how).
function odd(o) {
  const by = o.by ?? 9;
  const limbs = o.limbs || [];
  const lash = (k, ks = 1) => Object.fromEntries((o.lash || []).flatMap(([id, n, m = 1]) => Array.from({ length: n }, (_, i) => [`${id}${i}`, n1(k * m * ks * (1 + i * 0.15))])));
  const L = o.lean ?? 1;
  const go = (x, y, a, k = 0, more = {}) => ({ 'body.move': P(x, y), body: n1(a * L), ...lash(k), ...more });
  const waves = limbs.map((q, i) => `wave [${q.ids.join(',')}] amp=${o.curl ?? 6} lag=0.14 phase=${n1((i * 0.37) % 1)}`);
  const strong = limbs.map((q, i) => `wave [${q.ids.join(',')}] amp=${n1((o.curl ?? 6) * 1.5)} lag=0.14 phase=${n1((i * 0.37) % 1)}`);
  const M = o.more || {};
  return figure({
    cx: 0, scale: 1.7,
    ...o,
    joints: ['root (0,0,0)', `body ${P(0, o.at ?? 20)} parent=root`, ...(o.joints || []), ...limbs.flatMap((q) => q.joints)],
    mats: { k: '#181420!', ...o.mats },
    marks: { head: ['body', 4, 4], mouth: ['body', 8, 0], blade: ['body', 14, 0], ...o.marks },
    rules: {
      idle: [`pulse [body] amp=${o.pulse ?? 0.03}`, `wave [body] amp=${o.tilt ?? 0.8} move=(0,${o.bob ?? 0.8},0)`, ...waves, ...(o.idle || [])],
      walk: [`wave [body] amp=${n1((o.tilt ?? 0.8) * 2.4)} cycles=${o.floats ? 1 : 2} move=(0,${n1((o.bob ?? 0.8) * 1.4)},0)`, ...strong, ...(o.walk || [])],
      roar: ['noise [body] amp=(2,0,0) speed=2', ...strong, ...(o.roar || [])],
      late: o.late || [],
    },
    poses: {
      back: go(-by * 0.6, -1, 7, 24, M.back),
      mid: go(by * 0.3, 1, -2, -6, M.mid),
      hit: go(by, 0, -9, -26, M.hit),
      past: go(by * 1.1, -1, -11, -34, M.past),
      up: go(-by * 0.2, 4, 7, 34, M.top),
      top: go(0, o.hop ?? 7, 9, 44, M.top),
      down: go(by * 0.5, -3, -7, -34, M.down),
      low: go(0, -2.4, -3, -8, M.low),
      loud: go(0, 2.4, 6, 20, M.loud),
      loud2: go(0, 1.8, 3, 26, M.loud),
      cast: go(-1, 3, 5, 26, M.loud),
      hurt: go(-by * 0.7, -1, 10, 14, M.hurt),
    },
  });
}

// A skull, looking left of the picture, `S` big.
const skull = (j, x, y, z, S = 1, e = 'e') => { const q = (v) => n1(v * S); return `
  o ball (${j},${x},${n1(y + q(1.2))},${z},${q(3.6)},${q(3.4)},${q(3)}) blend=0
  o box (${j},${n1(x + q(1.8))},${n1(y - q(1.6))},${z},${q(1.9)},${q(1.7)},${q(1.9)}) blend=0.8
  k ball (${j},${n1(x + q(1.4))},${n1(y + q(1))},${n1(z + q(2.6))},${q(1.3)},${q(1.3)},1) blend=0
  ${e} dot (${j},${n1(x + q(1.4))},${n1(y + q(1))},${n1(z + 5)}) size=1x1
  k line (${j},${n1(x + q(1.4))},${n1(y - q(2.4))},${n1(z + 4)}) (${j},${n1(x + q(3.4))},${n1(y - q(2.4))},${n1(z + 4)}) w=1`; };
const eyeball = (j, x, y, z, r, c = 'w', e = 'e') => `${c} ball (${j},${x},${y},${z},${r},${r},${n1(r * 0.8)}) blend=0\n${e} ball (${j},${n1(x + r * 0.3)},${y},${n1(z + r * 0.6)},${n1(r * 0.6)},${n1(r * 0.6)},${n1(r * 0.4)}) blend=0\nk dot (${j},${n1(x + r * 0.4)},${y},${n1(z + r + 2)}) size=${r > 3 ? '2x3' : '1x1'}`;

// ------------------------------------------------------- a spider's legs
const spiderLegs = (() => {
  const J = [];
  const feet = {};
  const near = [];
  const far = [];
  const L = [[9, 26, 33, 44, 5], [5, 18, 36, 28, 8], [0, -12, 36, -22, 8], [-3, -22, 32, -40, 4]];
  for (const [s, k] of [['n', 1], ['f', -1]]) L.forEach(([hx, kx, ky, fx, fz], i) => {
    const d = k < 0 ? 4 : 0;
    J.push(`h${s}${i} ${P(hx, 16, 4 * k)} parent=body`, `j${s}${i} ${P(kx + d, ky + (k < 0 ? 2 : 0), 7 * k)} parent=h${s}${i}`, `m${s}${i} ${P(lerp(kx, fx, 0.5) + d, ky * 0.52, 8 * k)} parent=j${s}${i}`, `t${s}${i} ${P(fx + d, 0.6, fz * k)} parent=m${s}${i}`);
    feet[`t${s}${i}`] = [fx + d, 0.6, fz * k];
    const c = k > 0 ? ['a', 'h'] : ['x', 'y'];
    (k > 0 ? near : far).push(`${c[0]} limb (h${s}${i},2.6) (j${s}${i},2.4) blend=0.6\n${c[1]} limb (j${s}${i},2.7) (m${s}${i},2) blend=0\n${c[0]} limb (m${s}${i},1.9) (t${s}${i},0.7) blend=0\n${c[0]} coat (j${s}${i},0,0,0,3) (m${s}${i},2.4) on=${c.join('')} len=3 w=1 step=2.6 lift=0.7 dir=(0,-1,0)`);
  });
  return { J, feet, near: near.join('\n'), far: far.join('\n') };
})();

const all = [
  odd({
    name: 'brood_mother',
    about: 'The brood mother: a spider the size of a cart, bristling, her eggs on her back.',
    at: 18, by: 7, hop: 5, scale: 1.55, cx: 0,
    joints: ['abd (-7,20,0) parent=body', 'hd (10,18,0) parent=body', 'fg (15,14,0) parent=hd', ...spiderLegs.J],
    feet: spiderLegs.feet,
    mats: { a: '#4c342c', h: '#8c4c2c', x: '#34262a', y: '#54342c', b: '#2c2228', r: '#ff4830!', q: '#a8582c', o: '#ece0c8', w: '#e0d8cc', e: '#ff5040!', f: '#1c1820:shine4' },
    parts: {
      far: spiderLegs.far,
      abdomen: `
        b ball (abd,-14,4,0,17,13.4,14) blend=0
        b coat (abd,-14,4,0,18) on=b len=4 w=1.3 step=2.3 lift=0.4 dir=(-1,-0.2,0)
        ${[[-6, 11.6], [-14, 13.4], [-22, 12]].map(([x, r]) => `q shell (abd,${x},4,0,2.2,${r + 3},16) on=b thick=0.7`).join('\n')}
        r limb (abd,-17,8,14,1.8) (abd,-14.4,3.6,14.6,0.5) (abd,-12,-1,14,1.8) blend=0
        ${[[-8, 17, 3, 3.6], [-14, 19, 0, 4], [-20, 16.4, 3, 3.4], [-12, 15.6, 7, 3]].map(([x, y, z, r]) => `w ball (abd,${x},${y},${z},${r},${r},${r}) blend=0`).join('\n')}
        w coat (abd,-14,18,3,10) on=w len=3 w=0.8 step=2.4 lift=0.1 dir=(0.4,-1,0)
      `,
      front: `
        a ball (body,2,1,0,9.4,6.6,8) blend=1
        h coat (body,1,3,0,9) on=a len=3 w=1.2 step=2.2 lift=0.4 dir=(-1,0.1,0)
        a ball (hd,0,0,0,6.4,5.6,6) blend=1
        ${[[3.4, 2.4, 4.4, 1.5], [0.4, 3.4, 5, 1.2], [5, 0, 3.4, 1.1], [2, 0, 5.4, 1.2], [-1.6, 1.4, 5.6, 0.9]].map(([x, y, z, r]) => `k ball (hd,${x},${y},${z},${r + 0.7},${r + 0.7},1) blend=0\ne ball (hd,${n1(x + 0.2)},${n1(y + 0.2)},${z + 1},${r},${r},0.7) blend=0`).join('\n')}
      `,
      fangs: `
        h limb (fg,-3,1,2,2.6) (fg,0,-1.6,2.6,2.2) blend=0.6
        f limb (fg,0.4,-2,2.8,1.7) (fg,0.4,-6,2.8,1) (fg,-1.6,-9.4,2.6,0.3) blend=0
        h limb (fg,-1,1,-2,2.4) (fg,2,-1.6,-2.4,2) blend=0.6
        f limb (fg,2.4,-2,-2.6,1.6) (fg,2.6,-6,-2.6,0.9) (fg,1,-9,-2.4,0.3) blend=0
      `,
      near: spiderLegs.near,
    },
    gait: ['step [tn0,tf1,tn2,tf3] stride=11 lift=6 duty=0.55 lag=0.05', 'step [tf0,tn1,tf2,tn3] stride=11 lift=6 duty=0.55 lag=0.05 phase=0.5'],
    idle: ['pulse [abd] amp=0.04', 'wave [abd] amp=2 phase=0.4', 'wave [fg] amp=8 cycles=2'],
    more: { back: { fg: 30, hd: 12 }, hit: { fg: -26, abd: -8 }, past: { fg: -10, abd: -8 }, top: { fg: 36, hd: 16, abd: -10, 'tn0.move': P(-2, 18), 'tf0.move': P(-2, 20) }, down: { fg: -20 }, loud: { fg: 36, hd: 14, 'tn0.move': P(-2, 14), 'tf0.move': P(-2, 16) } },
    marks: { head: ['hd', 0, 2], mouth: ['fg', 0, -4], blade: ['fg', 0, -8] },
  }),
  (() => {
    const T = [
      arm('ta', 'body', [[-6, 14, -6], [-18, 8, -6], [-28, 10, -6], [-34, 18, -6], [-30, 25, -6]], 4.6, 1, 'x', 's', 1),
      arm('tb', 'body', [[8, 14, -6], [22, 12, -6], [32, 18, -6], [34, 28, -6], [28, 34, -6]], 4.6, 1, 'x', 's'),
      arm('tc', 'body', [[-8, 12, 5], [-20, 4, 6], [-32, 3, 7], [-41, 7, 7], [-41, 13, 7]], 5, 1, 'a', 's', 1),
      arm('td', 'body', [[-3, 11, 8], [-9, 3, 10], [-19, 2, 11], [-26, 4, 11]], 4.6, 1, 'a', 's', 1),
      arm('te', 'body', [[4, 11, 9], [10, 3, 11], [20, 2.4, 12], [28, 5, 12], [28, 10, 12]], 4.8, 1, 'a', 's'),
      arm('tf', 'body', [[9, 13, 6], [20, 9, 8], [31, 13, 8], [37, 23, 8], [33, 32, 8]], 5, 1.1, 'a', 's'),
    ];
    const kraken = (o) => odd({
      at: 18, by: 6, scale: 1.55, curl: 7, pulse: 0.035, limbs: T, lash: [['tf', 5, 0.8], ['tb', 5, 0.7]],
      ...o,
      parts: {
        far: T.slice(0, 2).map((t) => t.art).join('\n'),
        body: `
          a limb (body,0,-3,0,11) (body,-2,6,0,10.6) (body,-8,19,0,12.6) (body,-15,32,0,8.4) (body,-19,41,0,1.6) blend=5
          h coat (body,-9,20,0,15) on=a len=1.6 w=2 step=5 form=bump
          ${[[-8, 38, -26, 31], [-13, 36, -27, 26]].map(([x, y, x2, y2]) => `a limb (body,${x},${y - 6},-3,4) (body,${x2},${y2 + 3},-3,1.4) blend=2`).join('\n')}
          v line (body,-4,28,13) (body,-10,36,11) w=1
          ${o.eyes}
        `,
        near: `${T.slice(2).map((t) => t.art).join('\n')}\n${o.hoard || ''}`,
      },
    });
    return [
      kraken({
        name: 'smugglers_kraken', drop: ['behind', 'front'],
        about: 'The smugglers\' kraken: red, one eye patched, a chest of gold in its arms.',
        mats: { a: '#a83c38:shine2', h: '#c45c4c', x: '#74282f', s: '#ecb8a0', w: '#f4e4a8', e: '#e8a020', q: '#241c24', t: '#6c4428', j: '#ecc048:metal' },
        eyes: 'a ball (body,5,3,8,5,5,4) blend=2\nw ball (body,6,3,10.4,3.6,3.6,2.6) blend=0\ne ball (body,6.8,3,12,2.4,2.4,1.4) blend=0\nk box (body,7,3,13.4,1.6,0.8,0.6) blend=0\nq limb (body,-9,16,11,0.8) (body,2,8,12,0.8) (body,10,-2,8,0.8) blend=0\nq ball (body,-3.4,11,11.6,3.4,3,1.4) blend=0',
        hoard: 't box (te2,-1,6,4,6.4,3.4,4) blend=0\nj box (te2,-1,6,4,1.2,3.9,4.4) blend=0\nj ball (te2,-1,10,4,5.4,2.2,3.4) blend=0\nj coat (te2,-1,10,4,5.4) on=j len=1.6 w=1.8 step=2.2 form=bump\nt box (te2,-4.4,13.4,3,5.6,1.7,4) tilt=(38,0,0) blend=0',
      }),
      kraken({
        name: 'kraken_spawn', scale: 1.42, drop: ['front'],
        about: 'The kraken\'s spawn: pink and slick, eyes like plates.',
        mats: { a: '#d87c94:shine3', h: '#eca0ac', x: '#a05070', s: '#fce0dc', w: '#fff4d8', e: '#4c94c8', q: '#7c3454' },
        eyes: 'a ball (body,5,5,7,6.6,6.6,4) blend=2\nw ball (body,6,5,10,5.4,5.4,2.8) blend=0\ne ball (body,7,5,12,3.8,3.8,1.6) blend=0\nk ball (body,7.6,5,13.4,1.9,2.6,0.8) blend=0\nw dot (body,6.4,7,17) size=2x2\nq limb (body,9,-4,8,2) (body,12.4,-7,7,0.5) blend=0.5',
      }),
    ];
  })(),
  odd({
    name: 'tide_mother',
    about: 'The tide mother: a sea-turtle as old as the reef, and the reef on her back.',
    at: 14, by: 7, hop: 4, scale: 1.55, cx: 0, bob: 0.6,
    joints: ['nk (17,15,0) parent=body', 'hd (27,21,0) parent=nk', 'jw (28,18,0) parent=hd', 'fn (13,11,9) parent=body', 'fn1 (17,4,16) parent=fn', 'fn2 (11,1.4,19) parent=fn1', 'ff (13,11,-9) parent=body', 'ff1 (22,4,-14) parent=ff', 'ff2 (18,1.4,-16) parent=ff1', 'bn (-16,9,8) parent=body', 'bn1 (-23,3,12) parent=bn', 'bf (-16,9,-8) parent=body', 'bf1 (-26,3,-12) parent=bf'],
    mats: { a: '#4c7c74:shine2', h: '#5c9484:shine2', x: '#345854', b: '#e0d0a8', q: '#745c40:shine2', p: '#8c7048:shine2', c: '#e87078:shine1', o: '#f0b058', m: '#3c7c50', w: '#ece8dc', e: '#ffd860!' },
    parts: {
      far: 'x limb (ff,4) (ff1,4) (ff2,1.4) blend=2\nx limb (bf,3.4) (bf1,2) blend=1',
      body: `
        b ball (body,0,-3,0,20,6,13) blend=1
        a ball (body,0,-1,0,21,5,14) blend=0
        q ball (body,-1,3,0,21.6,14.6,14) blend=0
        p coat (body,-1,4,0,22) on=q len=7 w=8 step=7.4 form=plate lift=0.12 dir=(-1,-0.5,0)
        p limb (body,-21,-0.6,4,1.9) (body,-10,-1.8,12,1.9) (body,3,-1.8,14,1.9) (body,14,-1,11,1.9) (body,20,1,4,1.9) blend=0.5
        c branch (body,-8,15,2,1.8) (body,-11,22,2,1.4) (body,-11,28,2,0.8) n=4 len=7 dir=(-0.3,1,0)
        c branch (body,5,16,-1,1.6) (body,7,22,-1,1.1) (body,6,27,-1,0.7) n=3 len=6 dir=(0.4,1,0)
        o ball (body,-1,17,4,4,3,3.4) blend=0
        o coat (body,-1,18,4,4) on=o len=2.6 w=1.1 step=1.6 lift=0.9 dir=(0,1,0.2)
        ${[[8, 13, 9], [-15, 9, 9], [11, 9, 9.6], [-4, 13, 11]].map(([x, y, z]) => `w ball (body,${x},${y},${z},1.9,1.7,1.4) blend=0\nk dot (body,${x},${n1(y + 0.4)},${z + 4}) size=1x1`).join('\n')}
        m coat (body,-14,7,6,6) on=qp len=7 w=1.5 step=2.6 lift=0.2 dir=(-0.2,-1,0)
      `,
      head: `
        a limb (nk,-4,-2,0,6) (nk,5) (hd,-3,-1.4,0,4) blend=2
        u line (nk,-1,4,7) (nk,1,-4,7) w=1
        u line (nk,3,5,7) (nk,5,-3,7) w=1
        h ball (hd,0,0.6,0,5.6,4.8,4.8) blend=1
        h limb (hd,3,0,0,3.4) (hd,7,-1.6,0,1.6) (hd,8,-4,0,0.5) blend=1
        k ball (hd,2,1.2,4,1.7,1.7,1) blend=0
        e dot (hd,2.4,1.2,8) size=2x2
        u line (hd,-1,3.4,7) (hd,4,3,7) w=1
      `,
      jaw: 'b limb (jw,-3,-0.4,0,2) (jw,3.4,-1.4,0,1.2) blend=0.6\nk line (jw,-1,1,6) (jw,5,0,6) w=1',
      near: 'a limb (fn,4.6) (fn1,4.6) (fn2,1.4) blend=2\nh coat (fn,4.6) (fn1,4.6) on=a len=2.4 w=2.4 step=2.8 form=plate lift=0.1 dir=(0,-1,0)\na limb (bn,4) (bn1,2) blend=1.4',
    },
    idle: ['wave [nk] amp=3 phase=0.2', 'wave [hd] amp=-4 phase=0.4', 'wave [fn,fn1] amp=3 lag=0.2'],
    walk: ['wave [nk] amp=4 cycles=2', 'wave [fn,ff] amp=24 lag=0.5', 'wave [fn1,ff1] amp=16 phase=0.3 lag=0.5', 'wave [bn,bf] amp=18 phase=0.5 lag=0.5'],
    more: { back: { nk: 34, hd: -20, jw: -8 }, mid: { nk: -4, hd: 4, jw: -26 }, hit: { nk: -24, hd: 16, jw: -30 }, past: { nk: -28, hd: 20, jw: 0 }, top: { nk: 26, hd: 6, jw: -24, fn: 26, ff: 26 }, down: { nk: -14, hd: 8, jw: -10 }, loud: { nk: 24, hd: 12, jw: -32 }, hurt: { nk: 20, hd: -24 } },
    // (Drawn into her shell, and spinning on it.)
    also: { shell: { n: 6, once: false, planted: false, keys: [[0, { 'body.move': P(0, -3), 'nk.move': P(-13, -1), 'hd.move': P(-6, -4), 'fn.move': P(-9, 2, -8), 'fn1.move': P(-6, 5, -6), 'fn2.move': P(0, 2, -4), 'ff.move': P(-12, 3), 'ff1.move': P(-8, 4), 'bn.move': P(9, 2), 'bn1.move': P(6, 4), 'bf.move': P(12, 3), 'bf1.move': P(9, 4) }]], rules: ['wave [body] amp=7', 'wave [root] amp=0 move=(2,0,0) phase=0.25'] } },
    marks: { head: ['hd', 0, 2], mouth: ['hd', 7, -3], blade: ['hd', 8, -3] },
  }),
  odd({
    name: 'abyssal_clam',
    about: 'The abyssal clam: as big as a boat, grown with weed, a great pearl on its tongue.',
    at: 10, by: 4, hop: 2, scale: 1.6, bob: 0.2, tilt: 0.3, pulse: 0.015,
    joints: ['lid (-20,14,0) parent=body', 'pl (6,17,4) parent=body'],
    rest: { lid: 4 },
    also: { open: { n: 6, once: false, planted: false, keys: [[0, { lid: 42 }]], rules: ['wave [lid] amp=3', 'pulse [pl] amp=0.05'] } },
    mats: { a: '#5c5c80:shine1', h: '#787c9c:shine1', d: '#3c3854', f: '#4888b4:shine3', p: '#70b0d0:shine3', o: '#f8f4ff:shine5', g: '#c0f4ff!', m: '#3c7458', w: '#dcd4cc', j: '#d8c4d4:shine2' },
    parts: {
      low: `
        a ball (body,0,-2,0,27,8,15) blend=0
        ${[-20, -13, -6, 1, 8, 15, 21].map((x) => `h limb (body,${n1(x * 0.5)},-8,${n1(11 - Math.abs(x) * 0.2)},1.7) (body,${x},0,${n1(15 - Math.abs(x) * 0.3)},2.3) (body,${n1(x * 1.06)},4.4,${n1(13 - Math.abs(x) * 0.36)},1.7) blend=0.6`).join('\n')}
        d ball (body,0,4,0,25,3,12) blend=0
        f ball (body,3,5.4,2,21,3,11) blend=0
        ${[-16, -10, -4, 2, 8, 14, 20].map((x, i) => `${i % 2 ? 'p' : 'f'} ball (body,${x},${i % 2 ? 6 : 5},${n1(11 - Math.abs(x) * 0.26)},3.6,2.4,2.6) blend=0.6`).join('\n')}
      `,
      pearl: 'o ball (pl,0,0,0,5.6,5.6,5.6) blend=0',
      lid: `
        j ball (lid,20,1,0,25,3.4,12) blend=0
        a ball (lid,20,4,0,27,9.4,15) blend=0
        ${[0, 7, 14, 21, 28, 35, 41].map((x) => { const k = x - 20; return `h limb (lid,${n1(20 + k * 0.4)},12.6,3,1.7) (lid,${n1(20 + k * 0.8)},9,${n1(11 - Math.abs(k) * 0.2)},2.4) (lid,${n1(20 + k * 1.1)},1.4,${n1(14 - Math.abs(k) * 0.34)},1.8) blend=0.6`; }).join('\n')}
        m coat (lid,12,12,3,7) (lid,30,10,4,5) on=ah len=8 w=1.5 step=2.5 lift=0.2 dir=(-0.1,-1,0)
        ${[[22, 13, 6], [8, 9, 10], [33, 7, 11]].map(([x, y, z]) => `w ball (lid,${x},${y},${z},1.9,1.7,1.4) blend=0\nk dot (lid,${x},${y},${z + 4}) size=1x1`).join('\n')}
      `,
    },
    idle: ['wave [lid] amp=2', 'pulse [pl] amp=0.03 phase=0.5'],
    walk: ['wave [lid] amp=9 cycles=2'],
    more: { back: { lid: 38 }, mid: { lid: 30 }, hit: { lid: -1 }, past: { lid: 2 }, top: { lid: 44 }, down: { lid: 0 }, low: { lid: 2 }, loud: { lid: 40 }, hurt: { lid: -2 } },
    marks: { head: ['pl', 0, 2], mouth: ['pl', 6, 0], blade: ['lid', 44, 0] },
  }),
  // ------------------------------------------------------------- hearts
  odd({
    name: 'leviathan_heart',
    about: 'The leviathan\'s heart: cut out of the great whale, and still beating.',
    at: 24, by: 5, hop: 4, scale: 1.7, pulse: 0.05,
    mats: { a: '#a82c3c:shine3', h: '#c84850:shine3', d: '#6c1c34', v: '#7c5ca0:shine2', b: '#e8b088:shine2', g: '#b8d840!', r: '#e06c60' },
    parts: {
      back: 'b limb (body,-6,12,-4,5) (body,-10,24,-4,5) (body,-17,29,-4,4.6) blend=2\nd ball (body,-20,30,-3,3,3.6,3.6) blend=0',
      body: `
        a limb (body,-2,6,0,14) (body,2,-4,0,12.6) (body,6,-15,0,6) blend=4
        a ball (body,-10,9,2,9,8.4,9) blend=2
        h ball (body,9,9,3,8.4,7.6,8) blend=2
        r limb (body,1,14,11,2) (body,-2,4,14,1.9) (body,3,-7,12,1.7) (body,6,-16,6,1) blend=0.6
        ${[[1, 8, 9, 3, 13, -2], [-1, 4, -9, 0, -13, 4], [2, -2, 10, -7, 12, -11], [0, -2, -8, -7, -9, -11]].map(([x, y, x2, y2, x3, y3]) => `v limb (body,${x},${y},14,1.3) (body,${x2},${y2},12.6,1.1) (body,${x3},${y3},9,0.6) blend=0.4`).join('\n')}
        b limb (body,2,14,2,5.4) (body,4,25,2,5) (body,12,30,2,4.8) blend=2
        d ball (body,16,31,3,2.6,3.8,3.8) blend=0
        v limb (body,-5,15,6,3.6) (body,-6,25,6,3.4) (body,-5,31,6,3.2) blend=1
        d ball (body,-5,34,6,3,1.6,3) blend=0
        g limb (body,8,-19,3,1.1) (body,8,-22,3,0.6) blend=0
      `,
    },
    idle: ['pulse [body] amp=0.03 cycles=2', 'pulse [body] amp=0.025 phase=0.1'],
  }),
  odd({
    name: 'molten_heart', drop: ['under', 'over'],
    about: 'The molten heart: rock and fire, hung on chains, its veins flaring.',
    at: 26, by: 5, hop: 4, scale: 1.6, pulse: 0.04, floats: true, bob: 1,
    joints: ['c0 (-14,36,4) parent=body', 'c1 (-24,46,4) parent=c0', 'c2 (-32,54,4) parent=c1', 'd0 (14,36,4) parent=body', 'd1 (24,46,4) parent=d0', 'd2 (32,54,4) parent=d1'],
    mats: { a: '#54383c:stone', h: '#6c4844:stone', g: '#ffc040!', r: '#f06020:shine4', d: '#38242c', i: '#5c5c6c:metal', e: '#fff0a0!' },
    parts: {
      vessels: 'a limb (body,-6,10,-3,5) (body,-9,21,-3,5) blend=1\nr ball (body,-9,24,-3,4,2,4) blend=0\ng ball (body,-9,25,-2,2.4,1.2,2.4) blend=0',
      body: `
        r limb (body,-2,6,0,13) (body,2,-4,0,12) (body,6,-16,0,5) blend=4
        a coat (body,-2,6,0,15) (body,2,-4,0,14) (body,6,-15,0,7) on=r len=6 w=7 step=6.6 form=plate lift=0.16 dir=(0.1,-1,0)
        a ball (body,-11,9,2,8,7.6,8) blend=0
        h ball (body,10,9,3,7.4,7,7) blend=0
        ${[[[0, 14], [-2, 7], [2, 1], [0, -6], [4, -13]], [[-2, 7], [-9, 5], [-13, 9]], [[2, 1], [9, 4], [13, 9]], [[0, -6], [8, -5]]].map((L) => L.slice(1).map((p, i) => `g line (body,${L[i].join(',')},17) (body,${p.join(',')},17) w=${i ? 1 : 2}`).join('\n')).join('\n')}
        a limb (body,3,13,3,5.6) (body,5,23,3,5.4) blend=1
        r ball (body,5,26,3,4.4,2,4.4) blend=0
        g ball (body,5,27,4,2.8,1.2,2.8) blend=0
      `,
      chains: ['c', 'd'].map((n, k) => `i shell (body,${k ? 13 : -13},9,3,3,9,9) on=ah thick=0.8\n${[0, 1].map((i) => [0, 0.34, 0.68].map((t, j) => `i ball (${n}${i},${n1((k ? 1 : -1) * (i ? 8 : 10) * t)},${n1((i ? 8 : 10) * t)},0,${j % 2 ? 1.1 : 2.2},${j % 2 ? 2.2 : 1.7},1.2) tilt=(${k ? 45 : -45},0,0) blend=0`).join('\n')).join('\n')}`).join('\n'),
    },
    idle: ['pulse [body] amp=0.03 cycles=2'],
    fx: ['fx fl fire size=16x20 color=#ff8020 n=3 follow=fig.body offset=(-4,-40) behind=fig', 'fx fk fire size=14x18 color=#ff8020 n=3 seed=4 follow=fig.body offset=(12,-42) behind=fig'],
  }),
  odd({
    name: 'drowned_bell',
    about: 'The drowned bell: green bronze off a drowned kirk, tolling in the air.',
    at: 40, by: 7, hop: 4, scale: 1.6, floats: true, bob: 1.6, tilt: 3, lean: 2.2,
    joints: ['cl (0,18,4) parent=body', 'cl1 (0,9,4) parent=cl'],
    mats: { a: '#5c8474:metal', h: '#78a088:metal', j: '#b08c4c:metal', d: '#243430', m: '#3c7044', w: '#dcd8cc', g: '#90ffe0!', i: '#4c4c54:metal' },
    parts: {
      clapper: 'i limb (cl,0,4,0,1.4) (cl1,0,1,0,1.4) blend=0\ni ball (cl1,0,-3,0,4,4,4) blend=0',
      body: `
        i limb (body,-4,7,0,1.6) (body,-3,13,0,1.6) (body,3,13,0,1.6) (body,4,7,0,1.6) blend=0.6
        a limb (body,0,5,0,8.4) (body,0,-6,0,11) (body,0,-15,0,12.4) blend=3
        a ball (body,0,-23,0,18,6,15) blend=5
        d ball (body,0,-27.4,2,16.4,2,14) blend=0
        j shell (body,0,-24.6,0,24,2.2,22) on=a thick=1.4
        j shell (body,0,-3,0,24,1.4,22) on=a thick=0.8
        j shell (body,0,-19,0,24,1,22) on=a thick=0.7
        k ball (body,-3.4,-11,11.6,1.9,2.4,1) blend=0
        k ball (body,4.6,-11,11.6,1.9,2.4,1) blend=0
        g dot (body,-3.4,-11,16) size=2x2
        g dot (body,4.6,-11,16) size=2x2
        k line (body,9,-22,16) (body,7,-26,18) w=1
        k line (body,7,-26,18) (body,9,-30,18) w=1
        ${[[-9, -21, 11], [-6, -7, 9], [11, -16, 9]].map(([x, y, z]) => `w ball (body,${x},${y},${z},1.7,1.6,1.2) blend=0\nk dot (body,${x},${y},${z + 4}) size=1x1`).join('\n')}
        m coat (body,-8,-27,6,8) (body,8,-27,6,6) on=aj len=9 w=1.5 step=2.7 lift=0.1 dir=(0,-1,0)
      `,
    },
    late: ['spring [cl,cl1] stiff=0.25 damp=0.15 gravity=0.4'],
    idle: ['wave [cl] amp=16 phase=0.25'], walk: ['wave [cl] amp=26 phase=0.25'],
    marks: { head: ['body', 0, -11], mouth: ['body', 4, -28], blade: ['body', 14, -26] },
  }),
  // ----------------------------------------------------------- the grown
  (() => {
    const bone = (id, s, k) => ({
      joints: [`${id}0 ${P(9 * k + 3, 27, 9 * s)} parent=body`, `${id}1 ${P(18 * k + 3, 30, 11 * s)} parent=${id}0`, `${id}2 ${P(25 * k + 3, 19, 12 * s)} parent=${id}1`],
      art: `o limb (${id}0,2) (${id}1,1.7) blend=0\no ball (${id}0,0,0,0,3,3,3) blend=0\no ball (${id}1,0,0,0,2.7,2.7,2.7) blend=0\no limb (${id}1,0.4,-1,0,1.5) (${id}2,0,1,0,1.4) blend=0\no limb (${id}1,-1,-1,0,1.1) (${id}2,-1.4,1,0,1.1) blend=0\no ball (${id}2,0,0,0,2.4,2.4,2.4) blend=0\ni blade (${id}2,0,0,0) (${id}2,${n1(4 * k)},-8,0) (${id}2,${n1(1 * k)},-17,0) w=2.6 form=leaf dir=(1,0,0)`,
    });
    const N = bone('ba', 1, 1);
    const F = bone('bb', -1, 1);
    const feet = {};
    const legs = [[10, 15], [1, 3], [-9, -13]].map(([x, fx], i) => { feet[`lt${i}`] = [fx, 1, 9]; return { joints: [`lh${i} ${P(x, 14, 7)} parent=body`, `lk${i} ${P(fx + 3, 9, 10)} parent=lh${i}`, `lt${i} ${P(fx, 1, 9)} parent=lk${i}`], art: `o limb (lh${i},2.2) (lk${i},1.7) blend=0\no ball (lk${i},0,0,0,2.6,2.4,2.4) blend=0\no limb (lk${i},1.5) (lt${i},1.1) blend=0\no limb (lt${i},-1,0,0,1.2) (lt${i},3,-0.4,0,0.8) blend=0.4` }; });
    const heap = (o) => odd({
      at: 18, by: 7, hop: 3, scale: 1.6, pulse: 0.03,
      ...o,
      joints: [...N.joints, ...F.joints, ...legs.flatMap((l) => l.joints)],
      feet,
      gait: ['step [lt0,lt1,lt2] stride=8 lift=4 duty=0.6 lag=0.33'],
      parts: { far: F.art, legs: legs.map((l) => l.art).join('\n'), body: o.heap, near: N.art },
      idle: ['wave [ba0,bb0] amp=4 lag=0.3', 'wave [ba1,bb1] amp=-6 phase=0.3 lag=0.3'],
      walk: ['wave [ba0,bb0] amp=8 lag=0.4'],
      more: { back: { ba0: 40, ba1: 34, bb0: 20 }, mid: { ba0: 30, ba1: 60, ba2: 40 }, hit: { ba0: -20, ba1: 50, ba2: 46, bb0: 10 }, past: { ba0: -34, ba1: 40, ba2: 30 }, top: { ba0: 50, ba1: 60, ba2: 50, bb0: 50, bb1: 60, bb2: 50 }, down: { ba0: -20, ba1: 30, ba2: 30, bb0: -20, bb1: 30, bb2: 30 }, loud: { ba0: 40, ba1: 50, ba2: 50, bb0: 40, bb1: 50, bb2: 50 }, hurt: { ba0: 20, bb0: 20 } },
      marks: { head: ['body', 8, 14], mouth: ['body', 12, 8], blade: ['ba2', 2, -14] },
    });
    return [
      heap({
        name: 'horror',
        about: 'The ossuary horror: a crypt\'s dead heaped into one thing, a red heart in its ribs.',
        mats: { a: '#5c6c54', h: '#748468', d: '#3c3c40', o: '#dcd0b0', r: '#e04c34:shine4', e: '#ff8050!', g: '#ffb080!', i: '#ece4cc', m: '#7c4448' },
        heap: `
          a ball (body,0,0,0,18,12.4,13) blend=2
          a ball (body,-6,9,-1,13,10,11) blend=3
          a ball (body,8,8,0,9,9,9) blend=3
          h coat (body,-2,5,0,19) on=a len=1.8 w=2.4 step=4.6 form=bump
          m coat (body,-8,-5,5,9) on=a len=6 w=1.8 step=3.4 lift=0.2 dir=(0,-1,0)
          r ball (body,-3,3,10,5,5.4,4) blend=0
          g dot (body,-4,5,17) size=2x2
          ${[8, 3.4, -1.2, -5.4].map((y, i) => `o limb (body,-12,${n1(y + 1)},8,1) (body,-6,${n1(y + 2)},13.6,1.1) (body,1,${n1(y + 0.6)},15,1.1) (body,${n1(6.4 - i * 0.6)},${n1(y - 2)},13,0.8) blend=0.4`).join('\n')}
          o limb (body,-12.6,12,7,1.6) (body,-13,-6,7,1.3) blend=0
          ${skull('body', 11, 12, 6, 1.5)}
          ${skull('body', -7, 17, 5, 1.15)}
          ${skull('body', 13, 1, 8, 1)}
          ${skull('body', -15, 3, 7, 0.9)}
          ${skull('body', 2, 18, 2, 0.95)}
          o limb (body,-12,14,-2,1.1) (body,-17,24,-2,1) blend=0
          o ball (body,-17,25,-2,1.9,1.7,1.4) blend=0
          o limb (body,6,16,-3,1.1) (body,8,26,-3,1) blend=0
          o ball (body,8,27,-3,1.9,1.7,1.4) blend=0
        `,
      }),
      heap({
        name: 'scrimshaw_horror',
        about: 'The scrimshaw horror: whalebone, every piece carved with a drowned name.',
        mats: { o: '#ece0c4', a: '#c4b498', h: '#dccfb0', d: '#4c4444', e: '#70d8ff!', g: '#58b0f0!', i: '#f4ecd8' },
        heap: `
          d ball (body,-1,3,0,14,11,10) blend=1
          ${[[-14, -4, 16, 2, 7, 3.4], [-15, 6, 12, -5, 9, 3], [-8, 14, 14, 8, 6, 3.2], [-13, 12, 4, -7, 11, 2.6], [2, 17, 15, -4, 9, 2.6]].map(([x, y, x2, y2, z, r]) => `h limb (body,${x},${y},${z},${r}) (body,${n1((x + x2) / 2)},${n1((y + y2) / 2 + 1)},${z},${n1(r * 0.72)}) (body,${x2},${y2},${z},${r}) blend=0\nh ball (body,${x - 1},${y + 2},${z},${n1(r * 0.8)},${n1(r * 0.8)},${r}) blend=0.4\nh ball (body,${x2 + 1},${y2 + 2},${z},${n1(r * 0.8)},${n1(r * 0.8)},${r}) blend=0.4\n${[0.3, 0.45, 0.6, 0.72].map((t, i) => `g dot (body,${n1(lerp(x, x2, t))},${n1(lerp(y, y2, t) + (i % 2 ? 1 : 0))},${z + 6}) size=${i % 2 ? '1x2' : '2x1'}`).join('\n')}`).join('\n')}
          ${[-14, -8, -2, 4].map((x, i) => `o limb (body,${x},12,-3,1.4) (body,${x - 3},21,-3,1.6) (body,${x + 1},${n1(29 - i)},-3,1.2) (body,${x + 6},${n1(32 - i * 1.4)},-3,0.4) blend=1`).join('\n')}
          o ball (body,9,16,4,7,6,6) blend=1
          o limb (body,12,14,4,4) (body,19,10,4,2.6) (body,24,6,4,1) blend=1.4
          k ball (body,10,17,9,2.2,2,1.4) blend=0
          e dot (body,10.4,17,14) size=2x2
          k line (body,12,11,10) (body,22,6.4,10) w=1
          g line (body,14,15,10) (body,18,12.4,10) w=1
        `,
      }),
      heap({
        name: 'vitrified_horror',
        about: 'The vitrified horror: glass and bone fused, eyes all through it.',
        mats: { o: '#d8ccc0', a: '#8c5c9c:glass', h: '#c090c8:glass', d: '#54305c', e: '#ffb040!', w: '#fff0e0', g: '#ffd0ff!', i: '#d8a8e8:glass', r: '#f07850:shine4' },
        heap: `
          a ball (body,0,0,0,18,12.4,13) blend=2
          a ball (body,-6,9,-1,12,10,11) blend=3
          h ball (body,8,8,0,9,9,9) blend=3
          ${[[-14, 10, -25, 24, 2.4], [-7, 16, -13, 34, 3], [0, 17, 0, 38, 3.2], [6, 15, 13, 32, 2.8], [12, 11, 23, 22, 2.2], [-3, 16, -6, 27, 2]].map(([x, y, x2, y2, r], i) => `${i % 2 ? 'h' : 'i'} blade (body,${x},${y},${i % 2 ? 3 : -2}) (body,${n1((x + x2) / 2)},${n1((y + y2) / 2)},${i % 2 ? 3 : -2}) (body,${x2},${y2},${i % 2 ? 3 : -2}) w=${r} form=spade\ng line (body,${n1(lerp(x, x2, 0.2))},${n1(lerp(y, y2, 0.2))},8) (body,${n1(lerp(x, x2, 0.75))},${n1(lerp(y, y2, 0.75))},8) w=1`).join('\n')}
          ${[6, 1, -4].map((y) => `o limb (body,-13,${y},8,1) (body,-7,${y + 1},13,1.1) (body,-1,${y - 1},14,0.9) blend=0.4`).join('\n')}
          ${skull('body', -7, 13, 8, 1.2)}
          ${eyeball('body', 9, 9, 8, 4.4)}
          ${eyeball('body', 2, 3, 12, 3)}
          ${eyeball('body', 14, 1, 8, 2.6)}
          ${eyeball('body', 5, -6, 11, 2.2)}
          ${eyeball('body', 1, 13, 9, 2)}
        `,
      }),
    ];
  })(),
  (() => {
    const T = [
      arm('ta', 'body', [[-12, 12, 4], [-22, 18, 4], [-27, 28, 4], [-22, 37, 4], [-16, 38, 4]], 3.6, 0.9, 'a', 's'),
      arm('tb', 'body', [[12, 12, 4], [22, 16, 5], [29, 25, 5], [28, 35, 5], [22, 39, 5]], 3.8, 0.9, 'a', 's', 1),
      arm('tc', 'body', [[-15, 5, 7], [-25, 5, 8], [-33, 10, 8], [-36, 17, 8]], 3.2, 0.8, 'a', 's'),
      arm('td', 'body', [[2, 22, -4], [6, 33, -4], [2, 43, -4], [-5, 45, -4]], 3, 0.8, 'x', 's'),
    ];
    return odd({
      name: 'thing_below', soil: true,
      about: 'The thing below: mouths and eyes, rising out of the floor.',
      at: 10, by: 5, hop: 6, scale: 1.6, curl: 8, limbs: T, lash: [['tb', 5, 1]], pulse: 0.05,
      joints: ['m0 (6,17,10) parent=body', 'soil (0,0,0) parent=root'],
      mats: { a: '#6c3c6c:shine2', h: '#8c5480:shine2', x: '#48284c', s: '#d898a8', d: '#2c1428', w: '#f0e4c4', e: '#ff6040', o: '#f0e4c8', r: '#d86878:shine2', q: '#5c5454:stone', p: '#746c68:stone' },
      parts: {
        far: T[3].art,
        body: `
          a limb (body,0,-8,0,20) (body,-1,4,0,15) (body,-3,13,0,9) blend=5
          h coat (body,-1,3,0,19) on=a len=1.8 w=2.6 step=5 form=bump
          ${eyeball('body', -6, 13, 7, 4)}
          ${eyeball('body', 4, 15, 6, 2.8)}
          ${eyeball('body', -12, 4, 9, 3)}
          ${eyeball('body', 15, 3, 8, 2.6)}
          ${eyeball('body', -5, 4, 13, 2.2)}
          ${eyeball('body', 1, 20, 3, 2)}
          r ball (body,-9,-4,14,5,3.4,3) blend=0
          d ball (body,-9,-4,15.4,3.8,2.2,2.4) blend=0
          ${[-12, -10, -8, -6].map((x) => `o limb (body,${x},-2,17.6,0.8) (body,${x},-4.4,17.6,0.2) blend=0`).join('\n')}
        `,
        mouth: `
          r ball (m0,0,-4,3,8.4,6,4) blend=0
          d ball (m0,0.4,-4,5,6.8,4.4,3) blend=0
          r ball (m0,1,-7,6.4,3.4,1.7,1.7) blend=0
          ${[-6, -3.4, -0.8, 1.8, 4.4, 6.6].map((x, i) => `o limb (m0,${x},${n1(-0.4 - Math.abs(x) * 0.24)},8,1.1) (m0,${n1(x * 0.94)},${n1(-4 - (i % 2) * 0.8)},8.4,0.2) blend=0\no limb (m0,${n1(x + 1)},${n1(-8.6 + Math.abs(x) * 0.24)},8,1) (m0,${n1(x * 0.94 + 1)},${n1(-5.6 + (i % 2) * 0.6)},8.4,0.2) blend=0`).join('\n')}
        `,
        near: T.slice(0, 3).map((t) => t.art).join('\n'),
        soil: [-24, -18, -12, -5, 2, 9, 15, 21, 26].map((x, i) => `${i % 2 ? 'q' : 'p'} ball (soil,${x},${n1(1 + (i % 3) * 0.7)},${14 - (i % 2) * 2},${n1(4 + (i % 3) * 0.6)},${n1(2.6 + (i % 2) * 0.8)},3.4) blend=0`).join('\n'),
      },
      idle: ['pulse [m0] amp=0.08 phase=0.3'],
      marks: { head: ['body', -4, 12], mouth: ['m0', 2, -4], blade: ['tb4', 0, 0] },
    });
  })(),
  odd({
    name: 'magma_tender',
    about: 'The magma tender: a slug of cooling lava, its eyes on stalks.',
    at: 12, by: 8, hop: 4, scale: 1.65, cx: 0,
    joints: ['nk (14,14,0) parent=body', 'hd (22,21,0) parent=nk', 'sa (24,27,3) parent=hd', 'sa1 (28,36,3) parent=sa', 'sb (22,27,-3) parent=hd', 'sb1 (21,37,-3) parent=sb', 'jw (25,18,0) parent=hd'],
    mats: { r: '#f07028:shine4', g: '#ffd050!', a: '#4c3438:stone', h: '#644444:stone', f: '#ff9838:shine4', e: '#fff0a0!', o: '#ffd890', d: '#6c1c18' },
    parts: {
      body: `
        f limb (body,-32,-9,0,2) (body,-18,-8.4,0,5) (body,0,-8.4,0,6) (body,18,-8.4,0,5) blend=2
        r limb (body,-33,-7,0,2.4) (body,-22,-3,0,7) (body,-8,1,0,10.6) (body,6,0,0,10) (nk,0,0,0,8) (hd,-2,-1,0,6.4) blend=4
        a coat (body,-30,-6,0,4) (body,-22,-2,0,9) (body,-8,2,0,13) (body,6,1,0,12) (nk,0,0,0,10) on=r len=7 w=7 step=6.4 form=plate lift=0.2 dir=(-1,-0.2,0)
        ${[[-20, 6, -25, 13], [-13, 11, -17, 20], [-5, 13, -7, 24], [3, 12, 3, 21]].map(([x, y, x2, y2]) => `h limb (body,${x},${y - 3},0,3.6) (body,${x2},${y2},0,0.8) blend=0\ng line (body,${x},${y - 3},7) (body,${n1(lerp(x, x2, 0.5))},${n1(lerp(y, y2, 0.4))},7) w=1`).join('\n')}
      `,
      head: `
        a ball (hd,1,0.6,0,7,6,6) blend=2
        h ball (hd,4,2,2,3.6,2.6,3) blend=1
        g line (hd,-2,3,9) (hd,1,0.6,9) w=1
        g line (hd,1,0.6,9) (hd,-1,-2,9) w=1
        r limb (hd,2,-3.4,3,1.1) (hd,7.6,-2.6,2,1.1) blend=0.5
      `,
      jaw: 'a limb (jw,-3,-2,0,3) (jw,3.4,-2,0,2) blend=1\ng line (jw,-1,-0.4,7) (jw,4.4,0,7) w=1',
      stalks: ['b', 'a'].map((s) => `h limb (s${s},0,-2,0,2.2) (s${s}1,0,-1,0,1.4) blend=0\no ball (s${s}1,0,1.4,0,3.2,3.2,3) blend=0\nk ball (s${s}1,1.6,1.4,2,1.6,1.9,1.4) blend=0\ne dot (s${s}1,1,2.2,7) size=1x1`).join('\n'),
    },
    idle: ['wave [sa,sa1] amp=7 lag=0.2', 'wave [sb,sb1] amp=8 lag=0.2 phase=0.4', 'wave [nk] amp=2.4 phase=0.2'],
    walk: ['wave [sa,sa1] amp=10 lag=0.2', 'wave [sb,sb1] amp=10 lag=0.2 phase=0.4', 'wave [nk] amp=5 cycles=2'],
    more: { back: { nk: 24, hd: 10, jw: -10 }, mid: { nk: -4, jw: -26 }, hit: { nk: -20, hd: 4, jw: -34, sa: 30, sb: 30 }, past: { nk: -24, jw: -4, sa: 30, sb: 30 }, top: { nk: 30, hd: 10, jw: -20 }, down: { nk: -22, hd: 10, jw: -8 }, loud: { nk: 22, hd: 14, jw: -34 }, hurt: { nk: 16, sa: -30, sb: 20 } },
    marks: { head: ['hd', 0, 2], mouth: ['hd', 8, -3], blade: ['hd', 8, -3] },
  }),
  // ----------------------------------------------------------- the bloats
  ...[
    { name: 'gas_bloat', drop: ['behind'], about: 'The bloat: a sac of marsh-gas, blistered, a pinched face in the middle of it.', mats: { a: '#a0ac5c:shine2', h: '#bcc478:shine2', d: '#6c7840', r: '#b87c84:shine2', e: '#f8ff90!', o: '#e4dcb0', x: '#74803c' } },
    { name: 'oil_bloat', about: 'The oil bloat: a sac of whale-oil near to bursting, a rainbow sliding on it.', mats: { a: '#34283c:shine5', h: '#4c3c54:shine5', d: '#1c1828', r: '#806c30:shine4', e: '#ffd860!', o: '#c8bc98', x: '#28202c', p: '#d070c0!', q: '#60a8d8!', s: '#70c890!' }, sheen: true },
  ].map((o) => {
    const T = [-13, -7, 0, 7, 13].map((x, i) => arm(`t${'abcde'[i]}`, 'body', [[x, 23, i % 2 ? 3 : -3], [x * 1.15, 14, i % 2 ? 3 : -3], [x * 1.1 + (i % 2 ? 2 : -2), 6, i % 2 ? 3 : -3], [x * 1.2, n1(-1 + (i % 2) * 2), i % 2 ? 3 : -3]], 2.2, 0.6, i % 2 ? 'h' : 'x', null));
    return odd({
      ...o,
      at: 36, by: 9, hop: 6, scale: 1.55, floats: true, bob: 1.8, pulse: 0.05, tilt: 2, curl: 7, limbs: T,
      parts: {
        hang: T.map((t) => t.art).join('\n'),
        body: `
          a ball (body,0,0,0,21,18.6,17) blend=2
          a ball (body,-7,6,0,12,11,12) blend=4
          h ball (body,6,7,3,11,10,10) blend=4
          ${[[-14, 5, 9, 3.4], [-9, -9, 11, 2.8], [15, 0, 8, 3], [-4, 16, 6, 2.6], [12, -9, 9, 2.4], [-17, -4, 6, 2.2], [14, 13, 4, 2.6]].map(([x, y, z, r]) => `h ball (body,${x},${y},${z},${r},${r},${r}) blend=0.8\nr ball (body,${n1(x + 0.4)},${y},${n1(z + r * 0.7)},${n1(r * 0.5)},${n1(r * 0.5)},${n1(r * 0.5)}) blend=0`).join('\n')}
          ${[[[-4, 9], [-10, 13], [-17, 10]], [[3, 11], [6, 17]], [[-8, -2], [-14, -8]], [[9, -5], [16, -7]]].map((L) => L.slice(1).map((p, i) => `r line (body,${L[i].join(',')},19) (body,${p.join(',')},16) w=1`).join('\n')).join('\n')}
          ${o.sheen ? [['#d070c0', 14], ['#60a8d8', 11.6], ['#70c890', 9.2]].map(([, y], i) => `${'pqs'[i]} line (body,-13,${y - 3},20) (body,-5,${y},20) w=1\n${'pqs'[i]} line (body,-5,${y},20) (body,2,${y - 0.6},20) w=1`).join('\n') : ''}
          a ball (body,6,0,13,8,6.6,5) blend=2
          u line (body,0,4,20) (body,5,3,20) w=1
          u line (body,8,3,20) (body,12,4.4,20) w=1
          k ball (body,3,1.4,16.6,1.7,1.4,1) blend=0
          k ball (body,10,1.4,15.6,1.5,1.3,1) blend=0
          e dot (body,3.2,1.4,21) size=2x1
          e dot (body,10.2,1.4,21) size=2x1
          d ball (body,6.8,-4,16.4,3,1.7,1.2) blend=0
          o dot (body,5.4,-3.2,21) size=1x1
          o dot (body,8.4,-4.6,21) size=1x1
        `,
      },
    });
  }),
  odd({
    name: 'urn_mother', drop: ['behind'],
    about: 'The urn-mother: a painted burial urn, cracked and glowing, arms of ash.',
    at: 20, by: 6, hop: 5, scale: 1.55, tilt: 2,
    joints: ['lid (0,42,0) parent=body', 'aa0 (13,28,6) parent=body', 'aa1 (23,33,8) parent=aa0', 'aa2 (30,26,9) parent=aa1', 'ab0 (-9,28,-8) parent=body', 'ab1 (-20,34,-9) parent=ab0', 'ab2 (-27,29,-9) parent=ab1'],
    mats: { a: '#a85838:shine3', h: '#c87c4c:shine3', q: '#2c3048:shine3', w: '#ecdcb8', j: '#dca848:metal', g: '#ffb040!', e: '#ffd870!', n: '#6c6468', m: '#8c8488', r: '#a83c34' },
    parts: {
      far: 'n limb (ab0,3.4) (ab1,3) (ab2,2.2) blend=1\nn digits (ab2,2.2) n=4 len=6 spread=60 dir=(-1,-0.4,0) stagger=1',
      body: `
        q limb (body,0,-16,0,5) (body,0,-12,0,6) blend=1
        q ball (body,0,-18.4,0,10,1.8,9) blend=1.4
        j shell (body,0,-15.6,0,9,0.8,9) on=q thick=0.8
        a limb (body,0,-8,0,7.6) (body,0,1,0,16) (body,0,8,0,16) (body,0,16,0,9) blend=5
        q limb (body,0,17,0,8) (body,0,21,0,10) blend=1
        ${[[12.4, 1.1], [-6, 1.1]].map(([y, h]) => `j shell (body,0,${y},0,22,${h},22) on=ah thick=0.7`).join('\n')}
        ${ring(9, -60, 60, (a, i) => `${i % 2 ? 'w' : 'q'} dot (body,${n1(Math.sin(a) * 16)},9.6,18) size=2x2`)}
        ${ring(9, -60, 60, (a, i) => `${i % 2 ? 'q' : 'w'} dot (body,${n1(Math.sin(a) * 15)},-3.4,18) size=2x2`)}
        w ball (body,-2,3,16.4,2.8,2,0.8) blend=0
        w ball (body,7,3,14.8,2.6,2,0.8) blend=0
        k dot (body,-1.6,3,20) size=2x2
        k dot (body,7.4,3,20) size=2x2
        q line (body,-5,6.4,20) (body,0,6,20) w=1
        q line (body,5,6,20) (body,9.6,6.4,20) w=1
        r line (body,0.6,-1.4,20) (body,5,-1.4,20) w=1
        ${[[[-11, 13], [-9, 7], [-12, 3], [-9, -3]], [[12, 10], [10, 5], [13, 0]]].map((L) => L.slice(1).map((p, i) => `g line (body,${L[i].join(',')},20) (body,${p.join(',')},20) w=1`).join('\n')).join('\n')}
      `,
      lid: 'g ball (lid,0,0,0,7,1.2,7) blend=0\na ball (lid,0,2.4,0,10.4,3,10) blend=0\nj shell (lid,0,1.6,0,14,0.9,14) on=a thick=0.6\nq ball (lid,0,6.4,0,2.6,2.6,2.6) blend=0',
      near: 'm limb (aa0,3.6) (aa1,3.2) (aa2,2.4) blend=1\nn coat (aa0,3.6) (aa1,3.2) on=m len=3 w=1.4 step=2.4 lift=0.4 dir=(-0.4,-1,0)\nm digits (aa2,2.4) n=4 len=6.4 spread=60 dir=(1,-0.4,0) stagger=1\ng dot (aa1,0,0,8) size=1x1\ng dot (aa0,3,2,8) size=1x1',
    },
    fx: ['fx smk smoke size=26x34 color=#6c6470 n=6 follow=fig.body offset=(-13,-50) behind=fig'],
    idle: ['wave [lid] amp=3 move=(0,1.4,0) phase=0.3', 'wave [aa0,aa1,aa2] amp=6 lag=0.12', 'wave [ab0,ab1,ab2] amp=-6 lag=0.12 phase=0.3'],
    walk: ['wave [aa0,aa1,aa2] amp=9 lag=0.12', 'wave [ab0,ab1,ab2] amp=-9 lag=0.12 phase=0.3', 'wave [lid] amp=5 cycles=2 move=(0,1,0)'],
    more: { back: { aa0: 50, aa1: 30 }, hit: { aa0: -10, aa1: -20, 'lid.move': P(-2, 4) }, past: { aa0: -30, aa1: -26 }, top: { aa0: 50, aa1: 30, ab0: -30, 'lid.move': P(-4, 9), lid: 18 }, down: { aa0: -30, aa1: -30, ab0: 20 }, loud: { aa0: 40, aa1: 26, ab0: -30, 'lid.move': P(-5, 10), lid: 26 } },
    marks: { head: ['body', 2, 4], mouth: ['body', 4, 22], blade: ['aa2', 5, -2] },
  }),
  (() => {
    const singer = (id, x, y, z, S, tilt, f) => ({
      joints: [`${id} ${P(x, y, z)} parent=body`, `${id}h ${P(x + 1.6 * S, y + 17 * S, z)} parent=${id}`, `${id}j ${P(x + 3 * S, y + 14 * S, z)} parent=${id}h`, `${id}a ${P(x + 1, y + 11 * S, z + 5)} parent=${id}`, `${id}b ${P(x + 4 * S, y + 3 * S, z + 6)} parent=${id}a`, `${id}c ${P(x + 10 * S, y + 6 * S, z + 6)} parent=${id}b`],
      art: `
        ${f ? 'b' : 'a'} limb (${id},0,-8,0,${n1(7 * S)}) (${id},0,2,0,${n1(5 * S)}) (${id},0,${n1(9 * S)},0,${n1(5.4 * S)}) blend=2
        s limb (${id},0,${n1(11 * S)},0,${n1(3 * S)}) (${id}h,-1,-3,0,${n1(2 * S)}) blend=1
        s ball (${id}h,0,0.6,0,${n1(4.4 * S)},${n1(4.8 * S)},${n1(4.2 * S)}) blend=1
        s limb (${id}j,-1.6,-0.6,0,${n1(1.8 * S)}) (${id}j,1,-1.6,0,${n1(1.3 * S)}) blend=0.6
        k ball (${id}j,0.6,1,${n1(2.4 * S)},1.5,1.7,1) blend=0
        g dot (${id}j,0.8,1,7) size=1x1
        k ball (${id}h,2.4,1.2,${n1(3 * S)},1.5,1.4,1) blend=0
        e dot (${id}h,2.6,1.2,7) size=2x1
        w ball (${id}h,-1.6,2.4,0,${n1(4.5 * S)},${n1(4 * S)},${n1(4.5 * S)}) blend=0
        w limb (${id}h,-3,0,0,${n1(3.8 * S)}) (${id},-4,${n1(8 * S)},0,${n1(3.4 * S)}) (${id},-6,-3,0,1.6) blend=1
        w coat on=w len=7 w=1.5 step=2.2 lift=0.2 dir=(-0.1,-1,0)
        ${f ? 'b' : 'a'} limb (${id}a,${n1(2.7 * S)}) (${id}b,${n1(2.1 * S)}) blend=1
        s limb (${id}b,${n1(1.7 * S)}) (${id}c,${n1(1.2 * S)}) blend=0.5
        s digits (${id}c,${n1(1.3 * S)}) n=4 len=3.4 spread=36 dir=(1,0.5,0) stagger=1`,
    });
    const A = singer('sa', -13, 14, -3, 0.96, 0, true);
    const B = singer('sb', 1, 18, -1, 1.08, 0, false);
    const C = singer('sc', 14, 12, 4, 0.96, 0, true);
    return odd({
      name: 'drowned_choir', soil: true,
      about: 'The drowned choir: three singers drowned together and grown into one.',
      at: 6, by: 4, hop: 4, scale: 1.7,
      joints: [...A.joints, ...B.joints, ...C.joints, 'pool (0,1,0) parent=root'],
      mats: { a: '#34546c', b: '#40486c', s: '#8cacb8:shine1', w: '#283c3c', e: '#e0ffff!', g: '#90fff0!', f: '#182838:shine4', p: '#305068:shine4', q: '#90c0d0' },
      parts: {
        a: A.art, b: B.art, c: C.art,
        pool: `f ball (pool,0,0.4,8,31,3.4,12) blend=0\n${[[-20, 13], [-7, 19], [10, 19], [22, 14]].map(([x, z]) => `p ball (pool,${x},1.6,${z},7,1.4,2) blend=0`).join('\n')}\nq line (pool,-18,2.4,24) (pool,-9,2.4,24) w=1\nq line (pool,3,2.6,24) (pool,13,2.6,24) w=1`,
      },
      idle: ['wave [sa,sb,sc] amp=4 lag=0.12', 'wave [sah,sbh,sch] amp=-5 lag=0.12 phase=0.2', 'wave [saj,sbj,scj] amp=9 lag=0.33', 'wave [saa,sba,sca] amp=6 lag=0.2'],
      walk: ['wave [sa,sb,sc] amp=7 lag=0.12', 'wave [sah,sbh,sch] amp=-7 lag=0.12 phase=0.2'],
      more: { back: { sah: 14, sbh: 14, sch: 14, saa: 30, sba: 30, sca: 30 }, hit: { saj: -36, sbj: -36, scj: -36, saa: 40, sba: 40, sca: 40 }, past: { saj: -36, sbj: -36, scj: -36, saa: 34, sba: 34, sca: 34 }, top: { sah: 24, sbh: 24, sch: 24, saj: -40, sbj: -40, scj: -40, saa: 90, sba: 90, sca: 90 }, down: { saa: 10, sba: 10, sca: 10 }, loud: { sah: 22, sbh: 22, sch: 22, saj: -42, sbj: -42, scj: -42, saa: 80, sba: 80, sca: 80 } },
      marks: { head: ['sbh', 0, 2], mouth: ['sbh', 4, -3], blade: ['scc', 3, 1] },
    });
  })(),
  // ----------------------------------------------------------- the built
  (() => {
    const J = [];
    const feet = {};
    const art = { n: '', f: '' };
    for (const [s, k] of [['n', 1], ['f', -1]]) {
      J.push(`oh${s} ${P(k < 0 ? 3 : -1, 24, 11 * k)} parent=body`, `ok${s} ${P(k < 0 ? -7 : -11, 16, 13 * k)} parent=oh${s}`, `of${s} ${P(k < 0 ? 4 : 0, 3, 12 * k)} parent=ok${s}`);
      feet[`of${s}`] = [k < 0 ? 11 : -5, 3, 12 * k];
      const [a, h] = k > 0 ? ['a', 'h'] : ['x', 'y'];
      art[s] = `${h} ball (oh${s},0,0,${k * 2},4.6,4.6,4) blend=0\ng dot (oh${s},0,0,9) size=2x2\n${a} limb (oh${s},3.4) (ok${s},3) blend=0\n${h} ball (ok${s},0,0,${k},4,4,3.6) blend=0\n${h} limb (ok${s},0,0,0,3.2) (of${s},-1,2,0,2.4) blend=0\n${a} limb (of${s},-4,-1.4,0,1.7) (of${s},0,1,0,2.8) (of${s},7,-1.2,0,1.7) blend=0.6\ng line (ok${s},1.6,-3,9) (of${s},-0.6,5,9) w=1`;
    }
    return odd({
      name: 'overseer',
      about: 'The overseer: the facility\'s eye, a sphere of riveted alloy on two great legs.',
      at: 40, by: 7, hop: 5, scale: 1.6, bob: 0.8, tilt: 1.2,
      joints: [...J, 'ey (12,41,0) parent=body', ...[0, 1, 2, 3].map((i) => `sh${i} ${P([-30, -22, 27, 21][i], [44, 64, 60, 22][i], [6, -4, 4, 8][i])} parent=body`)],
      feet,
      gait: ['step [ofn,off] stride=13 lift=6 duty=0.55 lag=0.5'],
      mats: { a: '#54607c:metal', h: '#7484a4:metal', x: '#384058:metal', y: '#4c5878:metal', d: '#242838', g: '#68e4ff!', e: '#ff3c30!', r: '#a81c28:shine4', o: '#ffb090!', i: '#a0dcf0:glass' },
      parts: {
        far: art.f,
        body: `
          a ball (body,0,0,0,18.6,18.6,17) blend=0
          ${[-10, 0, 10].map((y) => `h shell (body,0,${y},0,24,1.7,24) on=a thick=0.9`).join('\n')}
          h shell (body,-5,0,0,1.9,24,24) on=ah thick=1.1
          ${[[-14, 5], [-14, -5], [-10, 14.4], [2, 5], [2, -5], [-9, 5], [-9, -5]].map(([x, y]) => `g line (body,${x},${y + 1.4},19) (body,${x},${y - 1.4},19) w=1`).join('\n')}
          ${[[-15, 0], [-9.4, 0], [0, 0], [-11, 10], [0, 10], [-11, -10], [0, -10]].map(([x, y]) => `v dot (body,${x},${y},20) size=1x1`).join('\n')}
          ${[[-9, 16, -16, 26], [-3, 18, -7, 30], [4, 18, 3, 29]].map(([x, y, x2, y2]) => `h limb (body,${x},${y},0,2.6) (body,${x2},${y2},0,0.7) blend=0`).join('\n')}
          d limb (body,5,-15,0,5) (body,7,-21,0,3.4) blend=0
          h shell (body,6.6,-20,0,6,1.4,6) on=d thick=1
          g ball (body,7.4,-24,0,2.4,2,2.4) blend=0
        `,
        eye: `
          h ball (ey,-1,0,6,9.4,9.4,7) blend=0
          d ball (ey,1,0,8.4,7.6,7.6,6) blend=0
          r ball (ey,2,0,10,6,6,5) blend=0
          e ball (ey,3,0,13,3.6,3.6,2.6) blend=0
          o dot (ey,2.4,1.6,20) size=2x2
          k box (ey,3.4,0,15.6,0.7,2,0.6) blend=0
        `,
        near: art.n,
        shards: [0, 1, 2, 3].map((i) => `i blade (sh${i},0,-6,0) (sh${i},0,0,0) (sh${i},0,6,0) w=3 form=leaf dir=(1,0,0)\ng line (sh${i},0,-3,4) (sh${i},0,3,4) w=1`).join('\n'),
      },
      idle: ['wave [sh0,sh1,sh2,sh3] amp=14 move=(2,3,0) lag=0.25', 'wave [ey] amp=0 move=(0.6,1,0) phase=0.4'],
      walk: ['wave [sh0,sh1,sh2,sh3] amp=18 move=(2,3,0) lag=0.25'],
      more: { hit: { 'ey.move': P(2, -1), sh2: 40, sh3: -40 }, top: { 'sh0.move': P(6, 4), 'sh1.move': P(4, 6), 'sh2.move': P(-4, 6), 'sh3.move': P(-2, 10) }, down: { 'sh0.move': P(-6, -8), 'sh2.move': P(8, -10) }, loud: { 'sh0.move': P(-6, 0), 'sh1.move': P(-4, 6), 'sh2.move': P(6, 6), 'sh3.move': P(6, -4) } },
      marks: { head: ['ey', 2, 0], mouth: ['ey', 7, 0], blade: ['ey', 7, 0] },
    });
  })(),
  odd({
    name: 'crucible',
    // (Hotter and hotter; and spent, frosted with its coolant.)
    looks: { vent: { a: '#7c94a8:metal', h: '#b4d0e0:metal', r: '#486880:shine5', g: '#90c8e0!', q: '#6c8ca4:shine2' }, heat1: { a: '#84545c:metal', h: '#a46c6c:metal', q: '#d86430:shine2' }, heat2: { a: '#b84c38:metal', h: '#e87c48:metal', q: '#ff9c40:shine2', g: '#fff4c0!' } },
    about: 'The crucible: a drum of molten metal on piston legs, two hammers to it.',
    at: 24, by: 6, hop: 3, scale: 1.5, bob: 0.5, pulse: 0,
    joints: ['pa0 (16,31,11) parent=body', 'pa1 (26,31,13) parent=pa0', 'pa2 (31,19,13) parent=pa1', 'pb0 (16,31,-11) parent=body', 'pb1 (30,33,-13) parent=pb0', 'pb2 (35,22,-13) parent=pb1', 'lga (13,3,11) parent=root', 'lgb (-13,3,11) parent=root', 'lgc (18,3,-9) parent=root', 'lgd (-9,3,-9) parent=root'],
    mats: { a: '#5c5c70:metal', h: '#7c7c94:metal', x: '#3c3c4c:metal', y: '#50505f:metal', j: '#b08444:metal', r: '#f06828:shine5', g: '#ffd860!', d: '#282430', q: '#a85c44:shine2', e: '#fff4b0!' },
    parts: {
      far: 'x limb (body,14,-8,-8,3.4) (lgc,0,2,0,2.6) blend=0\ny box (lgc,1,-0.6,0,5,2.2,4) blend=0\nx limb (body,-7,-8,-8,3.4) (lgd,0,2,0,2.6) blend=0\ny box (lgd,1,-0.6,0,5,2.2,4) blend=0\ny ball (pb0,0,0,0,4,4,4) blend=0\nx limb (pb0,2.8) (pb1,2.6) (pb2,0,3,0,2) blend=0\ny box (pb2,0,-2,0,5.4,5.6,4.6) blend=0',
      body: `
        a ball (body,0,-4,0,19,10,14) blend=0
        ${[-1, -8].map((y) => `j shell (body,0,${y},0,24,1.4,24) on=a thick=0.9`).join('\n')}
        a limb (body,0,3,0,16) (body,0,9,0,17) blend=3
        q shell (body,0,17,0,26,3,24) on=a thick=0.8
        h shell (body,0,22,0,26,2.4,24) on=aq thick=1.4
        d box (body,3,-5,12,7,4,2.4) blend=0
        r box (body,3,-6,13,6,3,1.7) blend=0
        ${[-2, 0.6, 3.2, 5.8, 8.4].map((x) => `x limb (body,${x},-1,16,0.7) (body,${x},-9,16,0.7) blend=0`).join('\n')}
        j ball (body,-11,6,14,3.4,3.4,1.4) blend=0
        e ball (body,-11,6,15.4,2.3,2.3,0.6) blend=0
        k line (body,-11,6,20) (body,-10,7.6,20) w=1
        j limb (body,9,10,14,1.3) (body,12,3,14,1.3) (body,11,-3,12,1.3) blend=0.5
        ${[[-15, 0], [-15, -4]].map(([x, y]) => `v dot (body,${x},${y},18) size=1x1`).join('\n')}
        a limb (body,-14,18,-6,3.4) (body,-16,34,-6,3.2) blend=0
        j shell (body,-16,33,-6,5,1.4,5) on=a thick=1
        a limb (body,-6,20,-9,2.8) (body,-7,31,-9,2.6) blend=0
        j shell (body,-7,30,-9,5,1.2,5) on=a thick=1
      `,
      melt: 'r ball (body,1,26,2,18.4,4,14) blend=0\ng ball (body,3,27.6,5,12,3,10) blend=0\nr limb (body,14,25,10,1.6) (body,15.6,18,11,1.4) (body,15.4,13,11,0.8) blend=0.5',
      legs: 'a limb (body,11,-9,10,4) (lga,0,3,0,2.8) blend=0\nj shell (lga,0,4.6,0,5,1.2,5) on=a thick=1\nh box (lga,1,-0.6,0,6,2.4,4.6) blend=0\na limb (body,-11,-9,10,4) (lgb,0,3,0,2.8) blend=0\nj shell (lgb,0,4.6,0,5,1.2,5) on=a thick=1\nh box (lgb,1,-0.6,0,6,2.4,4.6) blend=0',
      arm: 'h ball (pa0,0,0,0,5,5,4.4) blend=0\na limb (pa0,3.4) (pa1,3) blend=0\nh ball (pa1,0,0,0,3.8,3.8,3.6) blend=0\nj limb (pa1,2) (pa2,0,4,0,2) blend=0\nh box (pa2,0,-2,0,6.4,6.4,5.4) blend=0\nj box (pa2,0,3,0,6.8,1,5.8) blend=0\nr box (pa2,0,-7.6,0,5.6,1.2,4.6) blend=0',
    },
    fx: ['fx fl fire size=34x26 color=#ff8024 n=4 follow=fig.body offset=(-12,-46) behind=fig', 'fx smk smoke size=20x28 color=#7c7480 n=5 follow=fig.body offset=(14,-56) behind=fig'],
    gait: null,
    idle: ['wave [pa0,pb0] amp=4 lag=0.3', 'wave [pa1,pb1] amp=-6 lag=0.3 phase=0.3'],
    walk: ['wave [lga,lgd] amp=0 move=(4,0,0)', 'wave [lga,lgd] amp=0 move=(0,1.6,0) phase=0.25', 'wave [lgb,lgc] amp=0 move=(4,0,0) phase=0.5', 'wave [lgb,lgc] amp=0 move=(0,1.6,0) phase=0.75', 'wave [pa0,pb0] amp=6 lag=0.5'],
    lean: 0.6,
    more: { back: { pa0: 40, pa1: 20 }, mid: { pa0: 20, pa1: 40 }, hit: { pa0: -20, pa1: 30 }, past: { pa0: -34, pa1: 30 }, top: { pa0: 60, pa1: 30, pb0: 56, pb1: 30 }, down: { pa0: -34, pa1: 10, pb0: -34, pb1: 10 }, loud: { pa0: 40, pb0: 40 } },
    marks: { head: ['body', 4, 10], mouth: ['body', 6, 26], blade: ['pa2', 3, -6] },
  }),
  odd({
    name: 'condenser',
    about: 'The condenser: a coil that wrings the sea to rain, a storm for a crown.',
    at: 32, by: 8, hop: 6, scale: 1.5, floats: true, bob: 1.8, tilt: 1.6, pulse: 0,
    joints: ['v0 (24,30,8) parent=body', 'v1 (-24,30,8) parent=body', 'v2 (4,30,-16) parent=body', 'cd (0,52,0) parent=body'],
    mats: { a: '#506c84:metal', h: '#7494ac:metal', j: '#c08c58:metal', d: '#242c3c', g: '#80f0ff!', e: '#e0ffff!', b: '#3878b0:shine5', c: '#5c6884:shine0', q: '#7c8ca8:shine0', w: '#a8b8cc:shine0' },
    parts: {
      behind: 'h limb (v2,0,-10,0,1.4) (v2,0,10,0,1.4) blend=0\na box (v2,0,0,0,3,9,1.2) blend=0',
      body: `
        a limb (body,0,12,0,9) (body,0,0,0,11) (body,0,-14,0,7) (body,0,-24,0,2) blend=4
        ${[13, 9, 5, -7, -11, -15].map((y) => `j shell (body,0,${y},0,20,1.3,20) on=a thick=1.5`).join('\n')}
        h ball (body,3,-1,8,8,7.6,5) blend=0
        d ball (body,3.6,-1,10.4,6.4,6,4) blend=0
        b ball (body,4,-1,11.6,5,4.8,3.4) blend=0
        g ball (body,5,-1,14,2.6,2.6,1.4) blend=0
        e dot (body,3.6,1,20) size=2x1
        h limb (body,-14,1,4,1.5) (body,-10,0,8,1.5) blend=0
        h limb (body,14,1,4,1.5) (body,11,0,8,1.5) blend=0
        g ball (body,0,-28,0,1.9,2.6,1.9) blend=0
      `,
      cloud: `
        c ball (cd,0,-2,0,20,6,12) blend=3
        ${[[-13, 2, 2, 8], [-4, 6, 3, 10], [8, 4, 2, 9.4], [17, 0, 3, 6.4], [-19, -1, 1, 5.6]].map(([x, y, z, r], i) => `${i % 2 ? 'w' : 'q'} ball (cd,${x},${y},${z},${r},${n1(r * 0.8)},${r}) blend=1`).join('\n')}
        ${[[-10, -2, 9, 5], [2, -1, 11, 6], [13, -2, 9, 4.6]].map(([x, y, z, r]) => `c ball (cd,${x},${y},${z},${r},${n1(r * 0.6)},3) blend=1`).join('\n')}
      `,
      vanes: [0, 1].map((i) => `a box (v${i},0,0,0,3.6,10,1.4) blend=0\nh limb (v${i},0,-12,0,1.5) (v${i},0,12,0,1.5) blend=0\nj ball (v${i},0,13,0,2,2,2) blend=0\ng line (v${i},-2,-6,5) (v${i},-2,6,5) w=1`).join('\n'),
    },
    fx: ['fx zap bolt size=12x44 color=#c0f8ff len=1 n=2 follow=fig.v0 offset=(-8,6) behind=fig', 'fx rn fall size=60x46 color=#80b8e0 n=26 len=4 follow=fig.cd offset=(-30,8) behind=fig'],
    idle: ['wave [v0,v1,v2] amp=8 move=(0,2.4,0) lag=0.33', 'wave [cd] amp=2 move=(1,0.6,0) phase=0.4', 'pulse [cd] amp=0.04 phase=0.5'],
    walk: ['wave [v0,v1,v2] amp=14 move=(0,3,0) lag=0.33', 'wave [cd] amp=3 move=(-1,0.6,0)'],
    more: { back: { v0: 30, v1: -30 }, hit: { v0: -50, v1: -30, 'v0.move': P(8, 0) }, past: { v0: -60, v1: -30, 'v0.move': P(9, -2) }, top: { v0: 40, v1: -40, 'v0.move': P(4, 8), 'v1.move': P(-4, 8), 'cd.move': P(0, 3) }, down: { 'v0.move': P(6, -10), 'v1.move': P(-6, -10) }, loud: { v0: 60, v1: -60 } },
    marks: { head: ['body', 4, 0], mouth: ['body', 9, -1], blade: ['v0', 0, -10] },
  }),
];
export default all.flat();
