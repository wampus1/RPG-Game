// The masters that go on four legs, or fly: each built in space out of its
// masses, and seen dead level from its left side (see tools/art.mjs's
// `master`). x is forward, y up from the ground, z its own left.

export const file = 'great_beasts';
export const key = 'GREAT_BEAST_ART';
export const about = 'The great beasts among the masters, drawn from the side: bodies that stride, and what moves of itself.';

// Four legs: `f` where the front pair's hung ([x, y]), `b` the back; `z` how
// far out; `r` how thick at the top, the knee and the foot. The far pair's in
// letter `far`. `bend` is how the knee and the hock lie.
const legs = (o) => ['fn', 'ff', 'bn', 'bf'].map((n) => {
  const front = n[0] === 'f';
  const [x, y] = front ? o.f : o.b;
  const z = (n[1] === 'n' ? 1 : -1) * o.z;
  const [r0, r1, r2] = front ? o.r : o.rb || o.r;
  const dx = n[1] === 'n' ? 0 : o.off ?? 4;
  const [k, h] = o.bend || [1, -2];
  const mid = y * (front ? 0.5 : 0.46);
  const c = n[1] === 'n' ? o.near || 'l' : o.far || 'f';
  const foot = o.foot || [2.4, 1.6];
  return `
    part ${n}
    joint ${n}0 (${x + dx},${y},${z}) parent=root
    joint ${n}1 (${x + dx + (front ? k : h)},${mid},${z}) parent=${n}0
    joint ${n}2 (${x + dx},${Math.max(r2, foot[1])},${z}) parent=${n}1
    ${c} limb (${n}0,${r0}) (${n}1,${r1}) (${n}2,${r2})
    ${n[1] === 'n' ? o.paw || c : o.pawFar || o.paw || c} ball (${n}2,1,${foot[1] - Math.max(r2, foot[1])},0,${foot[0]},${foot[1]},${foot[0]})
    ${o.claw ? `${o.claw} dot (${n}2,${foot[0] + 0.6},${1 - Math.max(r2, foot[1])},0) size=1x1\n${o.claw} dot (${n}2,${foot[0] - 1.6},${0.8 - Math.max(r2, foot[1])},1) size=1x1` : ''}`;
}).join('\n');
// The four steps: opposite legs together, a foot down going back, then up
// and forward; its back up a little on the odd ones.
const stride = (s = 3, up = 2.5, also = () => ({})) => [0, 1, 2, 3].map((k) => {
  const t = {};
  for (const [n, p] of [['fn', 0], ['bf', 0], ['ff', 2], ['bn', 2]]) {
    const at = (k + p) % 4;
    const dx = [s, 0, -s, 0][at];
    const dy = at === 3 ? up : 0;
    t[`${n}1.move`] = `(${dx * 0.5 + (at === 3 ? 1 : 0)},${dy * 0.6},0)`;
    t[`${n}2.move`] = `(${dx * 0.5 - (at === 3 ? 1 : 0)},${dy * 0.4},0)`;
  }
  return Object.assign(t, also(k));
});
const head = (o) => ({ layer: 'front', role: 'head', z: 6, amp: 1, ...o });
const jaw = (o) => ({ layer: 'front', role: 'jaw', z: 6.5, amp: 1.2, parent: 'head', ...o });
const tail = (o) => ({ layer: 'back', role: 'tail', z: -2, amp: 1, phase: 0, depth: 0.2, rate: 1.6, ...o });
const wing = (o) => ({ role: 'wing', amp: 1, phase: 0, depth: 0.32, rate: 1.4, ...o });
// An antler from its burr at (x, y, z), sweeping back or up; `t` its tines.
const antler = (c, x, y, z, o = {}) => {
  const k = o.k || 1;
  const r = o.r || 1.1;
  const p = (a, b, q = 0) => `(${x + a * k},${y + b * k},${z + Math.sign(z || 1) * q},`;
  return `
    ${c} limb ${p(0, 0)}${r}) ${p(-3, 6, 1)}${r}) ${p(-5, 12, 2)}${r * 0.9}) ${p(-3, 18, 3)}${r * 0.5}) blend=0
    ${c} limb ${p(-1.5, 3, 0.5)}${r * 0.9}) ${p(4, 6, 2)}${r * 0.6}) ${p(6, 10, 2)}${r * 0.4}) blend=0
    ${c} limb ${p(-4, 8, 1)}${r * 0.9}) ${p(1, 12, 2)}${r * 0.6}) ${p(2, 16, 2)}${r * 0.4}) blend=0
    ${c} limb ${p(-5, 11, 2)}${r * 0.8}) ${p(-10, 15, 3)}${r * 0.4}) blend=0`;
};
// The fox's nine tails, each its own way out from the root of them.
const tails = () => Object.fromEntries([...Array(9)].map((_, i) => {
  const a = (-20 + i * 14) * Math.PI / 180;
  const at = (r, bend) => `${(-15 - Math.cos(a + bend) * r).toFixed(1)},${(26 + Math.sin(a + bend) * r).toFixed(1)}`;
  return [`tail${i}`, tail({ z: -2 - i * 0.01, phase: +(i * 0.7).toFixed(1), hinge: [-15, 26], sculpt: `
    joint root (-15,26,0)
    b limb (${at(0, 0)},0,1.6) (${at(9, -0.12)},0,2.6) (${at(19, 0)},0,3.5) (${at(25, 0.1)},0,2.4)
    w limb (${at(23, 0.06)},0,2.9) (${at(28, 0.16)},0,1.7) (${at(31, 0.24)},0,0.6) blend=1
  ` })];
}));
// A wing of feathers, up and back from its shoulder.
const feathered = (n, [x, y], layer, z, phase, c, o = {}) => ({ [n]: wing({ layer, z, phase, depth: 0.35, hinge: [x, y], sculpt: `
  joint root (${x},${y},0)
  ${[0, 1, 2, 3, 4, 5].map((k) => {
    // (The first nearly straight up, each after further back.)
    const a = ((o.from ?? 14) + k * (o.fan ?? 14)) * Math.PI / 180;
    const L = (o.len || 28) - k * 2.6;
    const b = [x - 1 - k * 1.4, y + 13 - k * 2.4];
    const at = (r) => `${(b[0] - Math.sin(a) * r).toFixed(1)},${(b[1] + Math.cos(a) * r).toFixed(1)},${(2 - k * 0.4).toFixed(1)}`;
    return `${o.tip && k < 4 ? o.tip : c} limb (${at(0)},2) (${at(L * 0.6)},2.1) (${at(L)},0.7) blend=0`;
  }).join('\n')}
  ${o.arm || c} limb (${x},${y},3,3) (${x - 2},${y + 7},4,2.8) (${x - 1},${y + 14},4,2) blend=0
` }) });
// A wing of skin on long fingers.
const webbed = (n, [x, y], layer, z, phase, c, bone, k = 1) => {
  const p = (a, b, q = 0) => `(${x + a * k},${y + b * k},${q}`;
  return { [n]: wing({ layer, z, phase, depth: 0.3, hinge: [x, y], sculpt: `
    joint root (${x},${y},0)
    ${c} sheet ${p(0, 0)}) ${p(-3, 16)}) ${p(-14, 28)}) ${p(-15, 20)}) ${p(-25, 22)}) ${p(-22, 14)}) ${p(-30, 11)}) ${p(-22, 6)}) ${p(-14, 0)})
    ${bone} limb ${p(0, 0, 1)},2.4) ${p(-3, 16, 1)},1.6) ${p(-14, 28, 1)},0.6) blend=0
    ${bone} limb ${p(-3, 16, 1)},1.3) ${p(-15, 21, 1)},0.9) ${p(-25, 22, 1)},0.5) blend=0
    ${bone} limb ${p(-3, 16, 1)},1.3) ${p(-17, 14, 1)},0.9) ${p(-30, 11, 1)},0.5) blend=0
    ${bone} spikes ${p(-2, 17, 1)},3) dir=(0.4,1,0)
  ` }) };
};

export default [
  {
    master: true,
    name: 'cave_bear',
    about: 'The cave bear: a hill of brown fur, scarred, its claws like picks.',
    cx: 1,
    mats: { b: '#6e4c2e:fur', h: '#82603c:fur+1', l: '#604228:fur', f: '#442e1c:fur-1', s: '#a08458', k: '#140c08!', c: '#e8dcb8!', e: '#ffb040!', m: '#5a2420', t: '#f4ecd0!', n: '#241814' },
    sculpt: `
      joint root (0,20,0)
      ${legs({ f: [13, 19], b: [-16, 18], z: 6, r: [6, 4.6, 4], rb: [7, 4.8, 4], foot: [4.6, 2.4], claw: 'c', off: 6 })}
      part body
      b ball (-13,22,0,13,12.5,10)
      b ball (1,22,0,13,11.5,10) blend=5
      b ball (12,24,0,11.5,13,10) blend=4
      h ball (10,32,0,9,6.5,6) blend=4
      b ball (-25,24,0,2.5,2.5,2) blend=2
      s line (4,30,10) (8,24,10) w=1
      s line (7,31,10) (11,25,10) w=1
    `,
    walk: stride(3.5, 2.5),
    parts: {
      head: head({ hinge: [18, 29], sculpt: `
        joint root (18,29,0)
        b ball (18,28,0,8.5,9,7.5)
        b ball (26,29,0,7.5,7,6.5) blend=4
        h limb (30,27,0,4.4) (36,25.5,0,3.4) blend=2
        h ball (28,33,0,4.5,3,5) blend=3
        b ball (23,35.5,4.5,2.4,2.6,1.4) mirror blend=1
        n ball (39,27,0,1.6,1.5,2)
        k dot (31,30,6) size=3x2
        e dot (32,30,7) size=1x1
        t spikes (37,22.5,2,3) (33,22.8,3,2) dir=(0,-1,0)
        s line (27,34,6) (31,27,6) w=1
      ` }),
      jaw: jaw({ hinge: [27, 23.5], sculpt: `
        joint root (27,23,0)
        b limb (26,23,0,3.2) (31,21.5,0,2.6) (36,21,0,1.9)
        m line (30,23.6,2) (36,22.8,1) w=1
        t dot (35.5,24,1) size=1x2
        t dot (32,24.4,2) size=1x1
      ` }),
    },
  },
  {
    master: true,
    name: 'barrow_mammoth',
    about: 'The mammoth of the barrow: long wool, a high crown, tusks that meet.',
    cx: 2,
    mats: { b: '#6e5242:fur', h: '#86684e:fur+1', w: '#543c30:fur', l: '#5e4538:fur', f: '#3e2c26:fur-1', k: '#140c0a!', t: '#e8dcbc', u: '#c0ae88', e: '#80e8ff!', c: '#cabd9a!', p: '#4a342c' },
    sculpt: `
      joint root (0,24,0)
      ${legs({ f: [13, 20], b: [-15, 19], z: 6, r: [6, 5.2, 5], rb: [6.5, 5.2, 5], foot: [5, 2.2], claw: 'c', bend: [0.5, -0.5], off: 6 })}
      part body
      b ball (-13,27,0,12,12.5,10)
      b ball (2,28,0,15,13,11) blend=6
      h ball (9,37,0,10,7,7) blend=5
      w ball (-2,19,0,17,6,10) blend=3
      w limb (-14,15,7,2.6) (-13,10,7,0.8) blend=3
      w limb (-6,14,7,3) (-5,9,7,0.8) blend=3
      w limb (2,14,7,3) (3,9.5,7,0.8) blend=3
    `,
    walk: stride(3, 2),
    parts: {
      tail0: tail({ hinge: [-24, 31], sculpt: `
        joint root (-24,31,0)
        b limb (-24,31,0,1.8) (-27.5,25,0,1.4) (-28,18,0,1.1)
        w ball (-28,15.5,0,1.8,3,1.5)
      ` }),
      head: head({ hinge: [15, 34], sculpt: `
        joint root (15,34,0)
        b ball (17,34,0,9,11,8)
        b ball (22,33,0,7.5,9,7) blend=5
        h ball (19,44,0,7,6,6) blend=4
        w spikes (13,47,0,4) (16,49,0,4) (19,49.5,0,3) dir=(-0.5,1,0)
        w ball (13,33,7.5,5,7,1.6) blend=0
        b ball (13,34,8.4,3.6,5.4,1) blend=0
        k dot (25,37,6) size=3x2
        e dot (26,37,7) size=1x1
        t limb (26,28,5,2.2) (31,20,6,2.2) (38,17,5,1.7) (43,22,3,1.1) (43,28,2,0.6) blend=0
        u limb (26,28,-4,2.1) (33,21,-5,2) (40,19,-4,1.5) (45,24,-2,1) blend=0
      ` }),
      trunk: { hinge: [28, 30], layer: 'front', role: 'sway', z: 5.9, parent: 'head', depth: 0.25, rate: 1.3, amp: 1.4, sculpt: `
        joint root (28,30,0)
        b limb (27,31,0,4.6) (30,22,0,3.6) (30,13,0,2.8) (32,7,0,2.3) (35.5,5.5,0,1.8)
        p line (31,25,4) (34,25,2) w=1
        p line (30,20,4) (33,20,2) w=1
        p line (30,15,3) (33,15,2) w=1
        p line (30,10,3) (33,10,2) w=1
      ` },
    },
  },
  {
    master: true,
    name: 'bronze_wolf',
    about: 'The bronze wolf of the catacombs: cast plates over a hollow body, green in the seams.',
    cx: 3,
    mats: { b: '#a87430:metal', h: '#cc9a48:metal+1', l: '#96642a:metal', f: '#5e3e1c:metal-1', g: '#3a9a80', a: '#64d0b0!', k: '#1a1008!', e: '#8affe0!', t: '#f0e8cc!', d: '#7a5224:metal' },
    sculpt: `
      joint root (0,22,0)
      ${legs({ f: [14, 20], b: [-16, 20], z: 5, r: [4.6, 2.8, 2.2], rb: [6, 2.8, 2.2], foot: [3, 1.7], claw: 'k', bend: [-1, -5], off: 5 })}
      part body
      b ball (-14,23,0,8.5,8,6.5)
      b limb (-10,23,0,6.6) (2,22.5,0,6.4) blend=4
      b ball (11,24,0,9.5,10,7.5) blend=3
      h ball (9,31,0,8,4,5) blend=2
      d ball (9,24,7,5.5,6.5,1.6) blend=0
      h ball (-15,25,6,5,5,1.4) blend=0
      g line (3,30,8) (1,24,8) (3,17,8) w=1
      g line (-7,28,8) (-8,22,8) (-6,17,8) w=1
      g line (-2,29,8) (-3,22,8) (-2,17,8) w=1
      a dot (9,24,9) size=2x2
      h spikes (2,31,0,3) (-3,31,0,4) (-8,31,0,4) (-13,31,0,3) dir=(-0.6,1,0)
    `,
    walk: stride(4.5, 3),
    parts: {
      tail0: tail({ hinge: [-21, 27], sculpt: `
        joint root (-21,27,0)
        b limb (-21,27,0,2.4) (-28,25,0,3.2) (-34,20,0,3) (-37,14,0,1)
        g line (-25,28,3) (-26,22,3) w=1
        g line (-30,26,3) (-31,20,3) w=1
      ` }),
      head: head({ hinge: [16, 31], sculpt: `
        joint root (16,31,0)
        b limb (14,29,0,7) (21,36,0,5.6) blend=3
        h spikes (13,37,0,5) (10,33,0,5) (16,41,0,4) dir=(-0.8,0.7,0)
        b ball (25,38,0,6,5.4,5) blend=3
        h limb (28,37,0,3.6) (37,35,0,2.4) blend=2
        h limb (21,42,3,2) (19,49,3.6,0.7) mirror blend=1
        k dot (28,39.5,5) size=3x2
        e dot (28.6,39.5,6) size=2x1
        k dot (39,36,0) size=2x2
        g line (22,42,5) (23,35,5) w=1
        t spikes (36,33,1.6,2.5) (32,33.5,2,2) dir=(0,-1,0)
      ` }),
      jaw: jaw({ hinge: [26, 34], sculpt: `
        joint root (26,34,0)
        d limb (25,33.8,0,2.6) (31,32,0,2) (36,31.4,0,1.4)
        t dot (35,33.6,1) size=1x2
        t dot (31,34.4,2) size=1x1
      ` }),
    },
  },
  {
    master: true,
    name: 'skinwalker',
    about: 'The skinwalker: a deer\'s skull on something that isn\'t a deer, its hide too big for it.',
    cx: 0,
    mats: { b: '#6a5648:fur', h: '#7e6856:fur+1', l: '#58473c:fur', f: '#3a2e28:fur-1', s: '#dcd2b8:planes', q: '#b8ac90', k: '#120c0c!', e: '#ff4030!', a: '#8a7a64', r: '#7a2a24', c: '#c8bc9c!', w: '#9a8a78' },
    sculpt: `
      joint root (0,26,0)
      ${legs({ f: [11, 25], b: [-14, 24], z: 4.5, r: [4, 2, 1.6], rb: [5, 2, 1.6], foot: [2.8, 1.5], claw: 'c', bend: [-2, -6], off: 5 })}
      part body
      b ball (-12,26,0,8,7,6)
      b limb (-10,27,0,5.4) (0,29,0,5) blend=4
      b ball (9,28,0,9,9,6.5) blend=3
      h ball (6,36,0,6,4,4) blend=3
      r line (2,33,6) (1,27,6) (2,23,6) w=1
      r line (-2,33,6) (-3,28,6) (-2,24,6) w=1
      r line (-6,32,6) (-7,28,6) (-6,24,6) w=1
      b limb (10,20,5,2.6) (11,14,5,1) blend=2
      b limb (-2,24,4,3) (-3,16,4,0.9) blend=2
      b limb (-7,23,4,3) (-8,17,4,0.9) blend=2
    `,
    walk: stride(4.5, 3.5),
    parts: {
      tail0: tail({ hinge: [-19, 29], sculpt: `
        joint root (-19,29,0)
        b limb (-19,29,0,1.8) (-25,26,0,1.4) (-29,20,0,0.8)
      ` }),
      head: head({ hinge: [13, 32], sculpt: `
        joint root (13,32,0)
        b limb (12,30,0,6) (19,35,0,4.4) (23,39,0,4) blend=3
        b limb (16,28,3,2.4) (17,21,3,0.8) blend=2
        b limb (20,31,3,2) (21,25,3,0.7) blend=2
        s ball (26,41,0,5,4.4,4) blend=1
        s limb (28,40,0,3) (38,36,0,1.8) blend=1
        q limb (26,36.5,0,1.4) (36,33.6,0,1) blend=0
        k dot (28,41,4) size=3x3
        e dot (28.6,41,5) size=1x1
        k line (34,38,2) (37,37,1) w=1
        k line (29,36.8,3) (37,34.8,2) w=1
        ${antler('a', 23, 44, 2.5)}
        ${antler('a', 22, 44, -2.5, { k: 0.9 })}
      ` }),
    },
  },
  {
    master: true,
    name: 'nine_tailed_fox',
    about: 'The nine-tailed fox: narrow and red, its tails a fan behind it.',
    cx: 1,
    mats: { b: '#dc6424:fur', h: '#f08038:fur+1', l: '#3a2224:fur+1', f: '#241618:fur', w: '#f6ecdc:fur', k: '#1a0e10!', e: '#ffe060!', p: '#8a3a4a', t: '#ffffff!' },
    sculpt: `
      joint root (0,20,0)
      ${legs({ f: [12, 19], b: [-13, 19], z: 4, r: [3.6, 2, 1.7], rb: [4.6, 2, 1.7], foot: [2.6, 1.4], bend: [-0.5, -5], off: 4.5 })}
      part body
      b ball (-11,22,0,7.5,7.5,6)
      b ball (-13,19,4,5,6,3) blend=2
      b limb (-8,22,0,5.6) (3,21.5,0,5.2) blend=4
      b ball (10,22.5,0,7.5,8,6) blend=3
      b ball (12,18,3,3.6,5,3) blend=2
      w ball (15,21,0,4.4,7,4.6) blend=2
      h limb (6,28,0,3) (-10,27.5,0,3) blend=4
    `,
    walk: stride(4.5, 3),
    parts: {
      ...tails(),
      head: head({ hinge: [14, 28], sculpt: `
        joint root (14,28,0)
        b limb (13,26,0,5.6) (18,32,0,4.6) blend=3
        w ball (18.5,27,0,3.6,5,4) blend=2
        b ball (22,35,0,6,5.4,5.4) blend=2
        w ball (24,32.5,3.4,4,2.4,2.4) blend=1
        b limb (26,34.4,0,3) (34.5,32.4,0,1.5) blend=1
        w limb (27,32.4,0,1.8) (33,31.2,0,1.1) blend=0
        b limb (19.5,38,3.4,2.6) (17.5,46,4,0.7) blend=1
        b limb (21,38,-3,2.6) (20,46,-3.4,0.7) blend=1
        l limb (18.4,43,4.2,1) (17.5,46.5,4.2,0.7) blend=0
        k dot (35.6,33,0) size=2x2
        k dot (25,36,5) size=3x2
        e dot (25.6,36,6) size=1x1
        p line (28,37.5,4) (21,40,5) w=1
      ` }),
      jaw: jaw({ hinge: [24, 31], sculpt: `
        joint root (24,31,0)
        w limb (24,30.6,0,1.9) (29,29.6,0,1.4) (32.5,29.4,0,1)
        t dot (31.5,30.8,1) size=1x1
      ` }),
    },
  },
  {
    master: true,
    name: 'mirage_lion',
    about: 'The mirage lion: gold, winged, a mane like the sun coming up.',
    cx: 1,
    mats: { b: '#d8a03c:fur', h: '#ecbc5c:fur+1', l: '#cc9434:fur', f: '#8a5c22:fur', m: '#a8602a:fur', n: '#c87a34:fur+1', k: '#1e120c!', e: '#a0f0ff!', t: '#fff8e4!', w: '#f4ead0', v: '#d8c090', y: '#ffe89a!', p: '#5a3018' },
    sculpt: `
      joint root (0,22,0)
      ${legs({ f: [13, 21], b: [-15, 21], z: 5, r: [5, 3.2, 3], rb: [6.4, 3, 2.8], foot: [3.9, 2], claw: 't', bend: [0, -4.5], off: 5 })}
      part body
      b ball (-13,23.5,0,8.5,8.5,7)
      b limb (-10,23,0,7) (2,22.5,0,7) blend=4
      b ball (10,24,0,9,9.5,8) blend=3
      h limb (8,31.5,0,3) (-12,30,0,3) blend=4
      m ball (12,19,0,5,7,6) blend=2
    `,
    walk: stride(4.5, 2.8),
    parts: {
      ...feathered('wingF', [4, 32], 'back', -2, 0.5, 'v'),
      tail: tail({ z: -1, depth: 0.25, rate: 1.2, hinge: [-20, 27], sculpt: `
        joint root (-20,27,0)
        b limb (-20,27,0,1.7) (-26,22,0,1.3) (-27,13,0,1.2) (-31,9,0,1.2)
        m ball (-33,9,0,3.4,2.8,2.4)
      ` }),
      head: head({ hinge: [14, 28], sculpt: `
        joint root (14,28,0)
        m ball (15,31,0,10,12,8)
        n ball (17,33,3,8,10,6) blend=1
        m spikes (8,40,2,4) (13,43,2,4) (18,44.5,2,4) dir=(-0.5,1,0)
        m spikes (5,33,2,4) (5,27,2,4) (8,21,2,4) dir=(-1,-0.2,0)
        b ball (24,33,0,6.4,6.4,5.6) blend=1
        h limb (27,32,0,3.8) (32,30.6,0,3) blend=1
        b ball (20,39.6,5,2.2,2.4,1.4) blend=0
        k dot (34.6,32.4,0) size=2x2
        p dot (33,30,2) size=2x1
        k dot (27,35,5) size=3x2
        e dot (27.6,35,6) size=1x1
        y dot (22,41,4) size=1x1
        t spikes (32,28.6,2,2.4) dir=(0,-1,0)
      ` }),
      jaw: jaw({ hinge: [25, 28.6], sculpt: `
        joint root (25,28.6,0)
        h limb (25,28.4,0,2.6) (30.5,27,0,2)
        m ball (28,24.6,0,2.6,3,2) blend=1
        t dot (31,28.6,1) size=1x1
      ` }),
      ...feathered('wingN', [6, 31], 'front', 5, 0, 'w'),
    },
  },
  {
    master: true,
    name: 'mole_king',
    about: 'The mole king: velvet black, hands like shovels, a crown he found.',
    cx: 1,
    mats: { b: '#3c3640:fur', h: '#544c5a:fur+1', l: '#463e4a:fur', f: '#28222c:fur', p: '#e8a0a0', c: '#f4e8d0!', y: '#e8b830:metal+1', r: '#e04050!', k: '#100c12!', n: '#f0a8a8' },
    sculpt: `
      joint root (0,16,0)
      ${legs({ f: [12, 13], b: [-16, 12], z: 7, r: [5, 4, 3], rb: [5, 3.4, 2.6], foot: [4, 1.9], paw: 'p', claw: 'c', off: 5, bend: [2, -1] })}
      part body
      b ball (-12,16,0,14.5,14,11)
      b ball (6,16.5,0,14,13,10.5) blend=6
      h limb (10,26,0,4) (-12,27,0,5) blend=5
      p ball (16,4.4,9,6,4.4,2.6) blend=1
      c spikes (20,6,10,5) (21,4,10,5) (20,2,10,5) dir=(1,-0.25,0)
    `,
    walk: stride(3, 2),
    parts: {
      tail0: tail({ hinge: [-25, 18], sculpt: `
        joint root (-25,18,0)
        p limb (-25,18,0,1.6) (-30,15,0,1.2) (-33,11,0,0.8)
      ` }),
      head: head({ hinge: [15, 18], sculpt: `
        joint root (15,18,0)
        b ball (16,18,0,9,9.5,8)
        b limb (22,17,0,6) (31,14.6,0,3) blend=3
        n limb (32,14.4,0,2.4) (37,14,0,2) blend=1
        n spikes (38,15,0,3) dir=(1,0.8,0)
        n spikes (38,14,0,3) dir=(1,0,0)
        n spikes (38,13,0,3) dir=(1,-0.8,0)
        k dot (24,20,5) size=2x1
        c dot (29,12.6,3) size=1x2
        c dot (31,12.4,3) size=1x2
        y ball (15,27.4,0,6,1.8,5.4) blend=0
        y spikes (10,28,2,5) (13,28.6,3,5) (17,28.6,3,5) (20,28,2,5) dir=(0,1,0)
        r dot (15,27.6,6) size=2x1
        h line (28,17,4) (33,20,5) w=1
        h line (28,15,4) (33,10,5) w=1
      ` }),
    },
  },
  {
    master: true,
    name: 'first_digger',
    about: 'The first digger: older than any warren, blind, bald and wrinkled, a star of flesh for a nose.',
    cx: 0,
    mats: { b: '#c08c84:folds', h: '#d4a49a:folds+1', l: '#ac7a74', f: '#74504e', p: '#e06a78', q: '#f08a98!', c: '#f0e4c8', d: '#8e605c!', t: '#fff4d8!', g: '#8a8a5a:fur', k: '#2a1416!' },
    sculpt: `
      joint root (0,16,0)
      ${legs({ f: [13, 13], b: [-17, 13], z: 7, r: [5, 4, 3], rb: [5.6, 3.6, 2.8], foot: [4.4, 1.9], claw: 'c', off: 5, bend: [2, -1.5] })}
      part body
      b ball (-13,16,0,14,12,10)
      b ball (5,17.5,0,14,12.5,10) blend=6
      h limb (12,27,0,4) (0,29,0,4.4) (-14,26.5,0,4) blend=5
      d line (6,28,8) (4,20,10) (6,12,9) w=1
      d line (-1,29,8) (-3,20,10) (-1,11,9) w=1
      d line (-8,28,8) (-10,20,10) (-8,11,9) w=1
      g spikes (8,30,0,3) (3,32,0,4) (-2,32.6,0,3) (-8,31,0,4) (-14,29.6,0,3) dir=(-0.6,1,0)
      b ball (17,5,9,6.4,4.6,2.8) blend=1
      c limb (21,7,10,1.6) (28,4,10,0.6) blend=0
      c limb (21,4.6,10.6,1.6) (28,1.6,10,0.6) blend=0
      c limb (20,2.6,10,1.5) (25,0.6,10,0.6) blend=0
    `,
    walk: stride(3, 2),
    parts: {
      tail: tail({ z: -1, rate: 1.2, hinge: [-26, 18], sculpt: `
        joint root (-26,18,0)
        b limb (-26,18,0,2) (-31,13,0,1.4) (-36,11,0,0.8)
      ` }),
      head: head({ hinge: [16, 19], sculpt: `
        joint root (16,19,0)
        b ball (17,19,0,8.6,8.6,7.6)
        h limb (22,19,0,6) (31,17.6,0,4) blend=3
        d line (15,27,5) (14,20,8) w=1
        d line (19,26.5,5) (18,19,8) w=1
        d line (23,24,5) (23,20,7) w=1
        p ball (34.6,17.8,0,2,3,3) blend=1
        q spikes (35,20.4,1,4) dir=(0.6,1,0)
        q spikes (35.6,19,1,4) dir=(1,0.5,0)
        q spikes (36,17.6,1,4) dir=(1,-0.1,0)
        q spikes (35.4,15.6,1,4) dir=(0.8,-0.8,0)
        q spikes (34.4,21,1,4) dir=(-0.1,1,0)
        d line (26,21,6) (29,21,5) w=1
        t spikes (33,14.4,1.6,4) (31,14.4,2,4) dir=(0.2,-1,0)
      ` }),
      jaw: jaw({ hinge: [25, 14.6], sculpt: `
        joint root (25,14.6,0)
        b limb (24,14.4,0,2.8) (31,12,0,1.8)
        t spikes (32,13,1,3) dir=(0.2,1,0)
      ` }),
    },
  },
  {
    master: true,
    name: 'white_hart',
    about: 'The white hart: slender, snow white, its antlers gold.',
    cx: 0,
    mats: { b: '#dce0ec:fur', h: '#f6f8ff:fur+1', l: '#ccd2e2', f: '#98a0ba', k: '#202436!', e: '#8ad0ff!', a: '#e0b040:metal+1', g: '#b88428:metal', o: '#5a6078', n: '#6a7090' },
    sculpt: `
      joint root (0,26,0)
      ${legs({ f: [10, 25], b: [-13, 25], z: 4, r: [4, 1.9, 1.4], rb: [5.4, 2, 1.4], foot: [2, 1.6], paw: 'o', bend: [0, -5], off: 5 })}
      part body
      b ball (-11,27,0,8,7.5,6)
      b limb (-8,27,0,6.2) (2,26.5,0,6) blend=4
      b ball (8,28,0,8,8.4,6.4) blend=3
      h limb (8,34.5,0,3) (-11,33,0,3) blend=4
      h ball (12,24,0,4,5,4.6) blend=2
    `,
    walk: stride(5, 3.5),
    parts: {
      tail0: tail({ hinge: [-18, 31], sculpt: `
        joint root (-18,31,0)
        h limb (-18,31,0,2) (-22,32,0,2.2) (-24,30,0,1.2)
      ` }),
      head: head({ hinge: [11, 33], sculpt: `
        joint root (11,33,0)
        b limb (10,31,0,6) (15,38,0,4.4) (18,43,0,3.6) blend=3
        h ball (14,33,0,4,6,4.4) blend=3
        b ball (20.5,45,0,4.6,4.2,3.8) blend=2
        h limb (23,44,0,2.8) (30,41.6,0,1.9) blend=2
        b limb (16.5,47,3,1.6) (11.5,49,4.6,0.7) blend=1
        n dot (31,42,0) size=2x2
        k dot (22,46,4) size=3x2
        e dot (22.4,46,5) size=1x1
        ${antler('g', 18, 48, -2.4, { k: 0.95, r: 1 })}
        ${antler('a', 19, 48, 2.4, { r: 1.1 })}
      ` }),
    },
  },
  {
    master: true,
    name: 'elder_stag',
    about: 'The elder stag: grey as bark, moss on its back, its antlers in leaf.',
    cx: 0,
    drop: ['front'],
    mats: { b: '#7a7062:fur', h: '#928876:fur+1', l: '#5c5248:fur', f: '#3e3630', m: '#5a8a38:leaf', v: '#3e6a2a:leaf', k: '#161210!', e: '#a0ff70!', a: '#8a6e50:wood', g: '#64503c:wood', o: '#2a2420', w: '#a89c86:fur+1' },
    sculpt: `
      joint root (0,25,0)
      ${legs({ f: [12, 24], b: [-14, 24], z: 5, r: [5, 2.6, 2], rb: [6.4, 2.8, 2], foot: [2.7, 2], paw: 'o', bend: [0, -5], off: 5 })}
      part body
      b ball (-12,26,0,9,9,7)
      b limb (-9,26,0,7.6) (2,25.5,0,7.4) blend=4
      b ball (9,28,0,10,10.5,8) blend=3
      w ball (14,23,0,6,8,6) blend=2
      w limb (13,18,3,3.4) (13,12,2,1) blend=2
      m limb (9,37,0,3) (0,34,0,2.6) (-12,34,0,3.4) blend=1
      v limb (5,34,7,1.8) (4,28,8,0.6) blend=0
      v limb (-6,33,7,1.8) (-7,26,7.6,0.6) blend=0
      m limb (-13,33,6,2) (-15,27,7,0.7) blend=0
    `,
    walk: stride(4.5, 3),
    parts: {
      head: head({ hinge: [13, 34], sculpt: `
        joint root (13,34,0)
        b limb (11,32,0,7.4) (17,38,0,5.6) blend=3
        w ball (17,31,0,5.6,7.6,5.4) blend=3
        w limb (17,26,0,3) (17,20,0,0.8) blend=2
        b ball (22,40.5,0,5.6,5,4.6) blend=2
        h limb (25,39.5,0,3.6) (33,36.6,0,2.6) blend=2
        b limb (17.6,43,3.6,1.8) (11.5,44.6,5.4,0.7) blend=1
        k dot (34.6,37.4,0) size=2x2
        k dot (24.6,41.6,5) size=3x2
        e dot (25,41.6,6) size=1x1
        ${antler('g', 19, 44, -3, { k: 1.05, r: 1.3 })}
        ${antler('a', 20.5, 44, 3, { k: 1.12, r: 1.5 })}
        m ball (12.5,57,5,3,2.2,2) blend=0
        m ball (18,64.6,6,3.4,2.2,2) blend=0
        v ball (8.5,61,6,3.2,2.4,2) blend=0
        v limb (13,57,6,1) (12.6,50,6,0.5) blend=0
      ` }),
    },
  },
  {
    master: true,
    name: 'bull_walrus',
    about: 'The bull walrus: a wall of wrinkled hide on flippers, tusks as long as your arm.',
    cx: -4,
    mats: { b: '#8a5a48', h: '#a4705a+1', d: '#623c32!', l: '#74483a', f: '#4e3028', t: '#f4ecd4', k: '#180e0c!', e: '#ffd880!', w: '#d8c0a0', q: '#c49a80' },
    sculpt: `
      joint root (0,14,0)
      joint chest (8,18,0) parent=root
      part body
      b ball (chest,0,0,0,14,17,12)
      b limb (0,15,0,14) (-14,11,0,10.5) (-24,6.4,0,5.6) blend=6
      h limb (10,32,0,4) (-6,26,0,5) (-18,18,0,4) blend=5
      d line (3,31,9) (0,22,13) (3,12,13) w=1
      d line (-4,28,9) (-7,19,13) (-5,9,12) w=1
      d line (-11,24,9) (-14,16,11) (-12,7,10) w=1
      l limb (13,11,9,5) (16,3,11,3) (22,1.6,12,1.8) blend=2
      f limb (18,8,-8,4) (22,2,-9,2.4) (26,1.4,-9,1.4) blend=1
      l limb (-25,5,3,3.6) (-31,3,4,2.4) (-32,1.6,5,1.4) blend=2
      f limb (-25,6,-3,3) (-31,6,-4,2) (-32,6,-4,1) blend=1
    `,
    idle: [{}, { 'chest.move': '(0,0.6,0)' }, { 'chest.move': '(0,1.2,0)' }, { 'chest.move': '(0,0.6,0)' }],
    parts: {
      head: head({ hinge: [14, 28], sculpt: `
        joint root (14,28,0)
        b ball (15,28,0,9.6,10,9)
        h ball (18,31,0,7,7,7) blend=4
        q ball (25,27,2.6,4.6,4.4,4.4) blend=1
        q ball (25,27,-2.6,4.6,4.4,4.4) blend=1
        d line (8,34,6) (10,24,9) w=1
        d line (12,37,4) (13,22,9) w=1
        k dot (28.6,30,2) size=2x1
        k dot (22,33,6) size=3x2
        e dot (22.4,33,7) size=1x1
        w line (27,26.4,6) (31,24,7) w=1
        w line (25,25.4,7) (28,22,8) w=1
        w line (28,28,6) (32,27,7) w=1
        t limb (24.6,24,5,2) (26,14,5.6,1.7) (24.6,5,5,0.7) blend=0
        t limb (28,24,-3,1.8) (30,14,-3.4,1.5) (29,6,-3,0.6) blend=0
      ` }),
    },
  },
  {
    master: true,
    name: 'chained_drake',
    about: 'The chained drake: red, ridged, a broken chain still hung from its collar.',
    cx: -1,
    mats: { b: '#a83424:scales', h: '#c84a30:scales+1', l: '#98301f:scales', f: '#5e1c18:scales', y: '#d8a868', d: '#7a2018', w: '#c86a3c:membrane', v: '#8a3c2a:membrane', i: '#6a6a78:metal+1', k: '#1a0c0c!', e: '#ffe040!', t: '#f4ecd0!', o: '#e8d8b0' },
    sculpt: `
      joint root (0,20,0)
      ${legs({ f: [11, 20], b: [-13, 20], z: 5.4, r: [4.6, 3, 2.6], rb: [6.6, 3.2, 2.6], foot: [3.6, 1.8], claw: 'o', bend: [-1.5, -5], off: 5 })}
      part body
      b ball (-11,22,0,9,8.5,7)
      b limb (-8,22,0,7.6) (3,22,0,7.4) blend=4
      b ball (9,24,0,8.4,9,7.4) blend=3
      y limb (12,16,0,3.4) (0,15.6,0,3.6) (-9,17,0,3) blend=2
      d spikes (6,32,0,4) (1,30.6,0,4) (-4,30,0,4) (-9,30,0,4) (-14,29,0,3) dir=(-0.5,1,0)
    `,
    walk: stride(4, 3),
    parts: {
      ...webbed('wingF', [2, 30], 'back', -3, 0.6, 'v', 'f'),
      tail: tail({ z: -1, depth: undefined, rate: undefined, phase: undefined, hinge: [-18, 22], sculpt: `
        joint root (-18,22,0)
        b limb (-17,22,0,4.6) (-26,16,0,3.4) (-35,15,0,2.4) (-43,20,0,1.4)
        d spikes (-23,21,0,3) (-28,19,0,3) (-33,18,0,3) dir=(-0.3,1,0)
        d limb (-43,20,0,1.4) (-46,24,0,2.6) (-49,28,0,0.6) blend=0
      ` }),
      head: head({ hinge: [12, 29], sculpt: `
        joint root (12,29,0)
        b limb (10,27,0,6) (17,35,0,4.4) (21,41,0,3.8) blend=3
        y limb (15,27,0,2.8) (21,35,0,2) blend=1
        d spikes (9,34,0,3) (12,38,0,3) (15,42,0,3) dir=(-0.9,0.6,0)
        i limb (12.6,38,3.6,1.8) (17,36,4.4,1.8) (21,33,3.6,1.8) blend=0
        i ball (20,30,5,1.6,2,1) blend=0
        i ball (20.6,26,5,1,2,1.4) blend=0
        i ball (20,22,5,1.6,2,1) blend=0
        i ball (20.6,18,5,1,2,1.4) blend=0
        i ball (20,14,5,1.6,2,1) blend=0
        b ball (24,43.6,0,5.4,4.6,4.6) blend=2
        h limb (27,43,0,3.6) (37,40.6,0,2.4) blend=2
        o limb (21,47,3,1.6) (15,50,4,1.2) (11,54,4.4,0.5) blend=0
        o limb (22.6,47,-3,1.5) (17.6,51,-4,1.1) (14,55,-4,0.5) blend=0
        k dot (27,45,5) size=3x2
        e dot (27.6,45,6) size=2x1
        k dot (37,42,2) size=1x1
        t spikes (36.6,38.6,1.6,2.6) (33,39,2,2) (30,39.6,2,2) dir=(0,-1,0)
      ` }),
      jaw: jaw({ amp: 1.3, hinge: [25, 39.6], sculpt: `
        joint root (25,39.6,0)
        b limb (24.6,39.4,0,2.8) (31,37,0,2) (36,36.2,0,1.4)
        t dot (35.4,38,1) size=1x2
        t dot (32,38.8,2) size=1x1
      ` }),
      ...webbed('wingN', [0, 30], 'front', 8, 0, 'w', 'h'),
    },
  },
];
