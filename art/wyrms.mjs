// The great wyrms among the masters: what's up out of the ground of them, a
// neck like a tree, and behind it a loop of the rest and the end of a tail.
//   (Off pictures of cobras rearing, moray eels' and crocodiles' heads, a
// lamprey's mouth, a centipede's plates and where its legs come out.)
import { figure, P } from './rig/figure.mjs';

export const file = 'great_wyrms';
export const key = 'GREAT_WYRM_ART';
export const about = 'The great wyrms among the masters, every frame of what they do.';

const n1 = (v) => Math.round(v * 10) / 10;
const NECK = [[-7, -5], [-10, 9], [-8, 21], [-1, 32], [8, 40], [15, 44]];
const LOOP = [[-20, -5], [-24, 9], [-33, 14], [-42, 8], [-46, -5]];
const TAIL = [[-56, -5], [-59, 8], [-56, 19], [-61, 28], [-68, 33]];

// Points all along a chain of joints, `step` apart: each on its joint, with
// which way it goes there and which way's its back.
function along(names, pts, step, from = 0) {
  const out = [];
  let left = from;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [dx, dy] = [pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]];
    const L = Math.hypot(dx, dy);
    for (; left < L; left += step) out.push({ j: names[i], x: n1(dx * left / L), y: n1(dy * left / L), tx: dx / L, ty: dy / L, k: (i + left / L) / (pts.length - 1) });
    left -= L;
  }
  return out;
}
const mix = (R, k) => {
  const f = k * (R.length - 1);
  const i = Math.min(R.length - 2, Math.floor(f));
  return R[i] + (R[i + 1] - R[i]) * (f - i);
};

// One length of it: `R` how thick from one end to the other, `side` which
// side its back's on (1: to the left of the way it goes).
function length(o, names, pts, R, side, c = 'a', h = 'h') {
  const flesh = `${c} limb ${names.map((n, i) => `(${n},${n1(R[Math.min(R.length - 1, i)])})`).join(' ')} blend=2`;
  const back = (q, r) => [n1(q.x - q.ty * side * r), n1(q.y + q.tx * side * r)];
  const out = [flesh];
  const belly = along(names, pts, 4).map((q) => {
    const [x, y] = back(q, -mix(R, q.k) * 0.5);
    return `(${q.j},${x},${y},0,${n1(mix(R, q.k) * 0.72)})`;
  });
  if (o.scaled !== false) out.push(`${h} coat on=${c} len=${o.scale || 4.6} w=${o.scaleW || 3} step=${o.scaleStep || 4.2} form=plate lift=0.14 dir=(${o.lay || '-0.5,-1,0'})`);
  if (o.belly !== false) {
    out.push(`b limb ${belly.join(' ')} blend=0.8`);
    for (const q of along(names, pts, 3.4, 2)) {
      const r = mix(R, q.k);
      const [x, y] = back(q, -r * 0.16);
      const [x2, y2] = back(q, -r * 1.2);
      out.push(`u line (${q.j},${x},${y},${n1(r + 1)}) (${q.j},${x2},${y2},${n1(r * 0.8)}) w=1`);
    }
  }
  if (o.rings) for (const q of along(names, pts, o.rings, 1)) {
    const r = mix(R, q.k);
    const a = Math.atan2(q.ty, q.tx) * 180 / Math.PI;
    out.push(`${h} ball (${q.j},${q.x},${q.y},0,${n1(o.rings * 0.62)},${n1(r * 1.06)},${n1(r * 1.06)}) tilt=(${n1(a)},0,0) blend=0.3`);
  }
  if (o.spine) for (const q of along(names, pts, o.spineStep || 4.4, 2)) {
    const r = mix(R, q.k);
    const [x, y] = back(q, r * 0.8);
    const len = (o.spineLen || 4.6) * (0.5 + 0.7 * Math.min(1, r / 6));
    const [x2, y2] = back(q, r * 0.8 + len);
    out.push(`${o.spine} limb (${q.j},${x},${y},0,${n1(1.2 + r * 0.08)}) (${q.j},${n1(x2 - q.tx * len * 0.5)},${n1(y2 - q.ty * len * 0.5)},0,0.3) blend=0`);
  }
  if (o.legs) for (const q of along(names, pts, 5.4, 2)) {
    const r = mix(R, q.k);
    for (const [z, col] of [[-1, 'n'], [1, 'l']]) {
      const [x, y] = back(q, -r * 0.7);
      const [x2, y2] = back(q, -r - 4.6);
      const [x3, y3] = back(q, -r - 7.4);
      const s = z * 1.6;
      out.push(`${col} limb (${q.j},${n1(x + q.tx * s)},${n1(y + q.ty * s)},${n1(z * r * 0.6)},1.4) (${q.j},${n1(x2 + q.tx * (s + 1.6))},${n1(y2 + q.ty * (s + 1.6))},${n1(z * (r + 1))},1.1) (${q.j},${n1(x3 + q.tx * (s - 2.6))},${n1(y3 + q.ty * (s - 2.6))},${n1(z * (r + 1))},0.4) blend=0`);
    }
  }
  if (o.along) out.push(...along(names, pts, o.alongStep || 7, 3).map((q, i) => o.along(q, mix(R, q.k), back, i)).filter(Boolean));
  return out.join('\n');
}

// ---------------------------------------------------------------- heads
// A long-jawed one, drake's or eel's. H: how big; `n` which head.
function drakeHead(o, n = '', a = 'a', h = 'h') {
  const S = o.headSize || 1.2;
  const p = (x, y, z, r) => `(head${n},${n1(x * S)},${n1(y * S)},${n1(z * S)}${r === undefined ? '' : `,${n1(r * S)}`})`;
  const q = (x, y, z, r) => p(x, y, z, r).replace(`(head${n},`, `(jaw${n},`);
  const teeth = [13.6, 11, 8.6, 6.2, 4].map((x, i) => `t limb ${p(x, -2.4, 2, 0.8)} ${p(x - 0.3, [-5.6, -4.6, -5, -4.2, -4][i], 2, 0.3)} blend=0`).join('\n');
  return [`
    ${a} ball (head${n},${n1(-0.4 * S)},${n1(0.6 * S)},0,${n1(6 * S)},${n1(5 * S)},${n1(5 * S)}) blend=2
    ${a} limb ${p(3, 0.8, 0, 3.8)} ${p(9, -0.2, 0, 2.9)} ${p(14, -0.8, 0, 2.4)} blend=1.6
    ${a} ball (head${n},${n1(14 * S)},${n1(0.9 * S)},${n1(1.2 * S)},${n1(1.8 * S)},${n1(1.4 * S)},1.2) blend=1
    ${o.scaled !== false ? `${h} coat ${p(-3, 0, 0, 5)} on=${a} len=3.6 w=2.6 step=3.4 form=plate lift=0.14 dir=(-1,-0.4,0)` : ''}
    d limb ${p(-1.6, 4.4, 2, 2)} ${p(4.6, 3.2, 2.4, 1.7)} ${p(9, 1.8, 1.4, 1)} blend=0.5
    k dot ${p(15, 0.7, 4)} size=1x1
    k dot ${p(3.4, 1.4, 6)} size=4x2
    e dot ${p(3.6, 1, 7)} size=3x2
    ${teeth}
    ${o.horns ? o.horns(p) : ''}`,
  `
    r limb ${q(0, 0.8, 0, 2)} ${q(9.4, -0.4, 0, 1.2)} blend=0
    ${o.jawCol || 'b'} limb ${q(-1.4, -0.4, 0, 3.2)} ${q(5.6, -2, 0, 2.4)} ${q(11.4, -1.8, 0, 1.7)} blend=0
    t limb ${q(10.8, -1, 1.4, 0.7)} ${q(11, 2, 1.4, 0.35)} blend=0
    t limb ${q(8, -0.8, 1.6, 0.7)} ${q(8, 1.4, 1.6, 0.35)} blend=0
    t limb ${q(5, -0.6, 1.6, 0.7)} ${q(5, 1.4, 1.6, 0.35)} blend=0
    ${o.chin ? o.chin(q) : ''}`];
}

function wyrm(o) {
  const heads = o.necks || [{}];
  const joints = ['soil (0,0,0)', 'root (0,0,0) parent=soil'];
  const parts = { tail: '', loop: '' };
  const R = o.r || [9, 8.6, 8, 7.2, 6.4, 5.6];
  const all = { neck: [], heads: [], jaws: [] };
  if (o.loop !== false) {
    LOOP.forEach(([x, y], i) => joints.push(`lp${i} ${P(x, y, -2)} parent=${i ? `lp${i - 1}` : 'root'}`));
    parts.loop = length(o, LOOP.map((_, i) => `lp${i}`), LOOP, [6.8, 6.8, 6.6, 6.2, 5.8].map((v) => v * (R[0] / 9)), -1);
  }
  if (o.tail !== false) {
    TAIL.forEach(([x, y], i) => joints.push(`tl${i} ${P(x, y, -2)} parent=${i ? `tl${i - 1}` : 'root'}`));
    parts.tail = `${length({ ...o, belly: false, legs: false }, TAIL.map((_, i) => `tl${i}`), TAIL, [4.6, 4.2, 3.4, 2.4, 1].map((v) => v * (R[0] / 9)), -1)}\n${o.tailTip || ''}`;
  }
  heads.forEach((H, m) => {
    const id = m ? `${m}` : '';
    const pts = NECK.map(([x, y], i) => [x * (H.k ?? 1) + (H.x || 0) * (0.4 + i * 0.12) + (H.bend ? H.bend[i] : 0), y * (H.k ?? 1) * (y > 0 ? 1 : 1) + (H.y || 0) * (i / 5)]);
    const names = pts.map((_, i) => (i === 5 ? `head${id}` : `n${id}_${i}`));
    pts.forEach(([x, y], i) => joints.push(`${names[i]} ${P(x, y, H.z || 0)} parent=${i ? names[i - 1] : 'root'}`));
    const S = o.headSize || 1.2;
    joints.push(`jaw${id} ${P(pts[5][0] + 1 * S, pts[5][1] - 2.6 * S, H.z || 0)} parent=head${id}`);
    const [a, h] = m ? ['q', 's'] : ['a', 'h'];
    let body = length(o, names, pts, R.map((v) => v * (H.r ?? 1)), 1, a, h);
    let [head, jaw] = (o.head || drakeHead)(o, id, a, h);
    if (H.z) body = body.replace(/\((n\d*_\d|head\d*),(-?[\d.]+),(-?[\d.]+),(-?[\d.]+)/g, '($1,$2,$3,$4');
    all.neck.push(names.slice(1, 5));
    all.heads.push(`head${id}`);
    all.jaws.push(`jaw${id}`);
    parts[`neck${id}`] = body;
    parts[`head${id}`] = head;
    parts[`jaw${id}`] = jaw;
  });
  // (Far necks first.)
  const order = ['tail', 'loop', ...heads.map((_, m) => m).reverse().flatMap((m) => [`neck${m || ''}`, `head${m || ''}`, `jaw${m || ''}`])];
  const sorted = Object.fromEntries(order.filter((k) => parts[k]).map((k) => [k, parts[k]]));
  if (o.over) sorted.over = o.over;
  // The ground it broke coming up.
  const ground = o.ground || 'g';
  const heap = [[-46, 4], [-51, 2.4], [-40.6, 3], [-36, 1.6], [-21, 4], [-27, 2.6], [-31, 1.4], [-14, 3.4], [-8, 4.4], [-2, 3.4], [4, 4.2], [10, 2.8], [14.6, 1.6], [-57, 3.6], [-63, 2.4], [-67, 1.2]];
  sorted.ground = heap.filter(([x]) => (o.loop !== false || x > -17 || x < -50) && (o.tail !== false || x > -50)).map(([x, r], i) => `${i % 3 === 1 ? 'f' : ground} ball (soil,${P(x, r * 0.25, 13 + (i % 3)).slice(1, -1)},${n1(r * 1.3)},${r},${r}) tilt=(${(i * 37) % 60},0,0) blend=0`).join('\n');
  // (Its necks all do as the one does, each a little its own way.)
  const each = (k1, k2, k3, k4, head, jaw, extra = {}) => ({ ...Object.fromEntries(all.neck.flatMap((ns, m) => ns.map((n, i) => [n, n1([k1, k2, k3, k4][i] * (1 - m * 0.18))]))), ...Object.fromEntries(all.heads.map((n, m) => [n, n1(head * (1 - m * 0.2))])), ...Object.fromEntries(all.jaws.map((n) => [n, n1(-jaw * (o.gape ?? 1))])), ...extra });
  const ajar = -(o.ajar ?? 10);
  const necks = all.neck.map((ns, m) => `wave [${ns.join(',')}] amp=${n1((o.sway ?? 2.6) * (m ? 1.4 : 1))} lag=0.12 phase=${n1((m * 0.3) % 1)}`);
  return figure({
    cx: -22,
    scale: 1.7,
    soil: true,
    drop: ['under', 'over', 'behind', 'front'],
    ...o,
    rest: { ...Object.fromEntries(all.jaws.map((j) => [j, ajar])), ...o.rest },
    joints,
    parts: sorted,
    mats: { k: '#181420!', t: '#f4ecd8', r: '#983848', g: '#6a5038', f: '#4c3830', q: 'a-1', s: 'h-1', ...o.mats },
    rules: {
      idle: [...necks, `wave [${all.heads.join(',')}] amp=-3 phase=0.5 lag=0.2`, `wave [${all.jaws.join(',')}] amp=3 phase=0.3 lag=0.3`, ...(o.loop !== false ? ['wave [lp0] amp=0 move=(0,1.2,0) phase=0.4'] : []), ...(o.tail !== false ? ['wave [tl0] amp=7'] : [])],
      walk: [...necks.map((r) => r.replace(/amp=[\d.]+/, 'amp=5')), `wave [${all.heads.join(',')}] amp=-7 phase=0.5 lag=0.2`, ...(o.loop !== false ? ['wave [lp0] amp=0 move=(0,3,0) phase=0.4 cycles=2'] : []), ...(o.tail !== false ? ['wave [tl0] amp=12 cycles=2'] : [])],
      roar: [`noise [${all.heads.join(',')}] amp=(2,0,0) speed=2`],
      breath: [`noise [${all.heads.join(',')}] amp=(2,0,0) speed=2`],
      late: o.tail !== false ? ['spring [tl0,tl1,tl2,tl3,tl4] stiff=0.5 damp=0.3'] : [],
    },
    poses: {
      back: each(8, 9, 9, 6, -26, 12, { ...(o.tail !== false ? { tl0: 12 } : {}) }),
      mid: each(-6, -10, -10, -6, 24, 38),
      hit: each(-14, -20, -20, -12, 42, 30, { ...(o.tail !== false ? { tl0: -10 } : {}) }),
      past: each(-14, -20, -22, -13, 40, 4),
      up: each(5, 3, -4, -6, 12, 20, { 'root.move': P(0, 6) }),
      top: each(7, 4, -4, -8, 14, 34, { 'root.move': P(1, 9) }),
      down: each(-18, -26, -24, -12, 48, 20, { 'root.move': P(2, -5) }),
      low: each(6, 6, -8, -14, 0, 4),
      loud: each(2, 2, 6, 10, 12, 40),
      breath: each(-3, -8, -12, -8, 26, 40),
      hurt: each(10, 12, 8, 4, 4, 26),
      ...o.poses,
    },
    chain: all.neck[0].concat('head').join(','),
    marks: { head: ['head', 4, 2], mouth: ['head', 16, -4], tail: ['tl4', 0, 0], ...(o.tail === false ? { tail: ['lp2', 0, 0] } : {}), ...o.marks },
  });
}

const swept = (c, list) => (p) => list.map(([x, y, z, x2, y2, x3, y3, r]) => `${c} limb ${p(x, y, z, r)} ${p(x2, y2, z * 1.4, r * 0.75)} ${p(x3, y3, z * 1.5, 0.4)} blend=0`).join('\n');

// A worm's end: a ring of a mouth, and what's round it.
const maw = (o, n, a, h) => {
  const ring = Array.from({ length: 10 }, (_, i) => {
    const w = i / 10 * Math.PI * 2;
    const [y, z] = [Math.cos(w) * 7.4, 5 + Math.sin(w) * 4.6];
    return `t limb (head,${n1(9 - Math.sin(w) * 2.6)},${n1(y)},${n1(z)},1.2) (head,${n1(10.4 - Math.sin(w) * 1.4)},${n1(y * 0.42)},${n1(z)},0.4) blend=0`;
  }).join('\n');
  return [`
    ${a} limb (head,-4,0,0,7) (head,4,0,0,8.4) blend=2
    ${h} ball (head,8,0,1,3.4,9.6,8.6) blend=1
    r ball (head,9.6,0,3.4,3,7.6,6.8) blend=0
    k ball (head,11,0,5,2.4,4.6,4.4) blend=0
    ${ring}
    ${o.face || ''}`, `${h} limb (jaw,3,-6,0,1) (jaw,5,-6.4,0,0.8) blend=0`];
};

export default [
  wyrm({
    name: 'glass_wyrm',
    about: 'The glass wyrm: black glass with the kiln still in its cracks.',
    ground: 'g',
    mats: { a: '#2c2438:shine4', h: '#3a3048:shine5', b: '#4c3c54:shine3', d: '#54407c:shine4', e: '#ffb040!', p: '#a884e8:glass', i: '#ff7c28!', g: '#3c3038', f: '#5c3830', j: '#ffd070!' },
    spine: 'p', spineLen: 7.4, spineStep: 5.4,
    along: (q, r, back, i) => (i % 2 ? '' : (() => {
      const [x, y] = back(q, r * 0.5);
      const [x2, y2] = back(q, r * 0.05);
      const [x3, y3] = back(q, r * 0.3);
      return `i line (${q.j},${x},${y},${n1(r + 2)}) (${q.j},${n1(x2 + q.tx * 2)},${n1(y2 + q.ty * 2)},${n1(r + 2)}) (${q.j},${n1(x3 + q.tx * 4)},${n1(y3 + q.ty * 4)},${n1(r + 2)}) w=1`;
    })()),
    alongStep: 5,
    horns: (p) => `${swept('p', [[-2, 4, 1.6, -7, 9, -12, 14, 1.9], [-4, 3, 3, -10, 5, -16, 8, 1.6], [0, 5, -2, -2, 10, -6, 16, 1.6], [-4, -1, 4, -9, -1.6, -13, 0, 1.3]])(p)}\ni line ${p(-3, 0, 7)} ${p(0, -1.4, 7)} ${p(2, -3, 7)} w=1`,
  }),
  wyrm({
    name: 'silver_wyrm',
    about: 'The silver wyrm: bright as a drawn sword, crested in ice.',
    mats: { a: '#8c98ac:metal', h: '#a4b0c4:metal', b: '#e4ecf8:shine2', d: '#6c7894:metal', e: '#70dcff!', p: '#c4e4f8:shine4', w: '#f0f6fc', g: '#5c6070', f: '#444858' },
    spine: 'p', spineLen: 6, spineStep: 3.8,
    horns: (p) => `${swept('p', [[-2, 4.4, 2, -9, 8, -17, 9, 2.1], [-3, 2, 4, -9, 3.6, -15, 3, 1.6], [-1, 5, -2, -7, 11, -14, 14, 1.8]])(p)}\nw blade ${p(-3, 0, 4)} ${p(-8, -1, 4.6)} ${p(-13, -1, 4.6)} w=4 form=fin dir=(0,-1,0)`,
  }),
  wyrm({
    name: 'salt_wyrm',
    about: 'The salt wyrm: dried white, crusted, its eyes gone pink.',
    mats: { a: '#c8bcb8:shine0', h: '#dcd2cc:shine0', b: '#dca8a4:shine1', d: '#ece6e2', e: '#ff5478!', p: '#ffffff:shine4', w: '#ffffff', g: '#d8d0cc', f: '#a89c9c' },
    spine: 'p', spineLen: 5, spineStep: 4, scaleW: 3.4,
    along: (q, r, back, i) => {
      const [x, y] = back(q, r * (0.2 + (i * 0.37) % 0.6));
      return `w box (${q.j},${x},${y},${n1(r * 0.8)},1.7,1.7,1.7) tilt=(${(i * 41) % 80},30,20) blend=0`;
    },
    horns: (p) => `${swept('p', [[-3, 3.4, 2, -8, 7, -12, 8, 1.8], [-4, 1, 4, -9, 2, -13, 1, 1.5], [0, 5, -1, -3, 9, -8, 13, 1.6]])(p)}\n${[[-2, 5, 2], [2, 4.6, 2.4], [-5, 2, 4]].map(([x, y, z]) => `w box ${p(x, y, z).slice(0, -1)},1.6,1.6,1.6) tilt=(20,30,20) blend=0`).join('\n')}`,
  }),
  wyrm({
    name: 'ninth_wyrm',
    about: 'The ninth wyrm: violet dark, its throat lit green from under.',
    mats: { a: '#443474', h: '#54428c:shine2', b: '#5cc8a0:shine2', d: '#342858', e: '#a0ffd0!', p: '#d8ccb0', w: '#c8bc9c', i: '#88ffd0!', g: '#3c3448', f: '#544050' },
    spine: 'p', spineLen: 5, spineStep: 5.4,
    along: (q, r, back, i) => {
      const [x, y] = back(q, r * 0.36);
      return i % 2 ? '' : `i dot (${q.j},${x},${y},${n1(r + 3)}) size=2x1`;
    },
    alongStep: 5,
    horns: (p) => `w limb ${p(-1.4, 4, 2.6, 2.4)} ${p(-8, 8, 3.4, 2.1)} ${p(-14, 7.4, 3.6, 1.6)} ${p(-18, 3, 3.6, 1)} ${p(-18, 0, 3.6, 0.4)} blend=0\nw limb ${p(-1, 4.4, -2.6, 2.2)} ${p(-7, 10, -3.4, 1.9)} ${p(-13, 11, -3.6, 1.4)} ${p(-18, 8, -3.6, 0.5)} blend=0\nu line ${p(-5, 7, 7)} ${p(-6, 4.6, 7)} w=1\nu line ${p(-9, 8.6, 7)} ${p(-9.6, 6, 7)} w=1\nu line ${p(-13, 8, 7)} ${p(-13.4, 5.6, 7)} w=1`,
  }),
  wyrm({
    name: 'glowworm_queen', scale: 1.62,
    about: 'The glowworm queen: soft, ringed, lit from inside.',
    scaled: false, belly: false, rings: 5, ajar: 16,
    mats: { a: '#4c8098:shine2', h: '#68a4b8:shine3', b: '#c0f0f8', d: '#345c74', e: '#d8ffff!', i: '#a0ffff!', t: '#e8f0e8', w: '#d8f8ff', j: '#24404c', g: '#5c4c3c', f: '#443830', r: '#244454' },
    along: (q, r, back, i) => {
      const [x, y] = back(q, -r * 0.3);
      const [x2, y2] = back(q, r * 0.36);
      return `i dot (${q.j},${x},${y},${n1(r + 3)}) size=2x2${i % 2 ? '' : `\ni dot (${q.j},${x2},${y2},${n1(r + 3)}) size=1x1`}`;
    },
    alongStep: 5,
    head: (o, n, a, h) => [`
      ${a} ball (head,0,0,0,8,7.4,7) blend=2
      ${h} shell (head,-1,2,0,8,6,7) on=${a} thick=0.9 trim=d
      ${a} limb (head,5,0,0,5.6) (head,9,-1,0,4) blend=1.5
      k ball (head,5,1.6,4.6,2.6,2.8,2) blend=0
      e ball (head,5.6,2.2,6,1.2,1.3,1) blend=0
      k ball (head,9.4,1.4,3,1.4,1.5,1.2) blend=0
      e dot (head,9.6,1.8,6) size=1x1
      w limb (head,1,6,3,1) (head,5,13,4,0.7) (head,11,16,4,0.6) blend=0
      i ball (head,12,16.4,4,2,2,2) blend=0
      w limb (head,0,6,-3,1) (head,1,14,-4,0.7) (head,6,19,-4,0.6) blend=0
      i ball (head,7,19.4,-4,1.8,1.8,1.8) blend=0
      j limb (head,9,-3,3.4,1.7) (head,14,-4,4,1.4) (head,16,-8,3,0.6) blend=0
      j limb (head,9,-3,-3,1.6) (head,13,-3,-4,1.3) (head,16,-6,-3,0.6) blend=0`, `
      ${a} limb (jaw,2,-2.4,0,3.4) (jaw,7,-3.4,0,2.2) blend=0
      j limb (jaw,6,-3.6,2,1.4) (jaw,11,-4.4,2,1) (jaw,13,-2,2,0.5) blend=0
      ${[0, 1, 2, 3].map((i) => `w limb (jaw,${2 + i * 2},-4.4,3,0.6) (jaw,${2.4 + i * 2},${-9 - (i % 2) * 4},3,0.5) blend=0\ni dot (jaw,${2.4 + i * 2},${-9 - (i % 2) * 4},5) size=2x2`).join('\n')}`],
  }),
  wyrm({
    name: 'jade_dragon', scale: 1.5,
    about: 'The jade dragon: green stone alive, gold-maned, a cloud under it.',
    mats: { a: '#2c8458:shine2', h: '#3ca068:shine3', b: '#e4c468:shine2', d: '#1c5c48', e: '#ffe060!', m: '#d8a838', w: '#f0e4c4', i: '#e8b840', g: '#d4dce8', f: '#a8b8d0', t: '#fff8e8' },
    spine: 'm', spineLen: 5.4, spineStep: 3.6, r: [8.4, 7.8, 7, 6.2, 5.6, 5],
    tailTip: 'm coat (tl4,-1,1,0,4.6) (tl3,-1,2,0,3.6) on=a len=8 w=2 step=2 lift=0.5 dir=(-0.6,1,0)',
    horns: (p) => `
      m coat ${p(-5, 1, 0, 6.4)} on=ah len=9 w=2.1 step=2.6 lift=0.5 dir=(-1,0.1,0) bare=[${p(3, 0, 0, 5)}]
      ${[[2, 0, 0], [-2, 2, 2]].map(([z, dx, dy]) => `w limb ${p(-1 + dx, 4 + dy * 0.3, z, 1.5)} ${p(-5 + dx, 10 + dy, z * 1.4, 1.2)} ${p(-11 + dx, 14 + dy, z * 1.6, 0.4)} blend=0\nw limb ${p(-4.4 + dx, 9 + dy, z * 1.4, 1)} ${p(-3 + dx, 14 + dy, z * 1.6, 0.4)} blend=0`).join('\n')}
      i limb ${p(14, 0.4, 2.6, 0.9)} ${p(19, 3, 4, 0.8)} ${p(22, -1, 4, 0.7)} ${p(19, -7, 4, 0.4)} blend=0
      i limb ${p(14, 0.4, -2.6, 0.8)} ${p(18, 6, -4, 0.7)} ${p(23, 7, -4, 0.4)} blend=0`,
    chin: (q) => `m coat ${q(8, -3, 0, 3.4)} on=b len=5 w=1.4 step=1.9 lift=0.3 dir=(-0.3,-1,0)`,
    over: ['l', 'r'].map((s, i) => `${i ? 'q' : 'a'} limb (n_2,2,1,${i ? -5 : 6},3) (n_2,9,-4,${i ? -7 : 9},2.3) (n_2,14,${i ? 4 : 0},${i ? -7 : 9},1.7) blend=0.6\n${i ? 'q' : 'a'} digits (n_2,14,${i ? 4 : 0},${i ? -7 : 9},2) n=4 len=3.4 spread=34 dir=(1,-0.5,0) claw=w stagger=1.4\nm spikes (n_2,8,-4,${i ? -7 : 9},3) (n_2,5,-1.4,${i ? -7 : 9},2.4) step=2 dir=(-0.6,-1,0)`).join('\n'),
  }),
  wyrm({
    name: 'gut_wyrm',
    about: 'The gut wyrm: pale, wet and blind, all teeth in front.',
    scaled: false, rings: 5.4, belly: false, ajar: 24, headSize: 1.3, jawCol: 'h',
    mats: { a: '#b88070:shine3', h: '#cc988a:shine3', b: '#e4c0b0', d: '#a06860:shine2', e: '#c0d858!', p: '#8c4c50', w: '#a8c040:shine4', r: '#8c2438', t: '#f8f0c0', g: '#7c4848:shine2', f: '#5c3440:shine2' },
    along: (q, r, back, i) => {
      const [x, y] = back(q, r * 0.3 * ((i % 3) - 1));
      return i % 2 ? `p dot (${q.j},${x},${y},${n1(r + 3)}) size=2x1` : `p line (${q.j},${x},${y},${n1(r + 3)}) (${q.j},${n1(x + q.tx * 3 + 1)},${n1(y + q.ty * 3)},${n1(r + 3)}) (${q.j},${n1(x + q.tx * 5)},${n1(y + q.ty * 5)},${n1(r + 3)}) w=1`;
    },
    horns: (p) => `d ball ${p(3.4, 1.4, 4.4).slice(0, -1)},2.6,2,1) blend=0\nw limb ${p(8, -3, 3, 0.8)} ${p(8, -9, 3, 0.6)} blend=0\nw ball ${p(8, -10, 3).slice(0, -1)},1.1,1.5,1) blend=0\nw limb ${p(12, -3, 3, 0.7)} ${p(12, -7, 3, 0.5)} blend=0`,
  }),
  wyrm({
    name: 'great_centipede', scale: 1.42,
    about: 'The great centipede: plated red, a leg to every ring, jaws that meet sideways.',
    scaled: false, rings: 5.2, belly: false, legs: true, r: [6.6, 6.4, 6.2, 5.8, 5.4, 5.2], sway: 3.6,
    mats: { a: '#7c2820', h: '#a43820:shine3', b: '#d88c40', l: '#e08c34:shine1', n: '#94501c', d: '#6c1c1c', e: '#ffe860!', j: '#e8a040:shine2', w: '#4c1c1c', r: '#d89048' },
    tailTip: 'l limb (tl4,0,0,1,1.4) (tl4,-5,5,2,1.1) (tl4,-6,12,2,0.4) blend=0\nn limb (tl4,0,0,-1,1.4) (tl4,-2,7,-2,1.1) (tl4,-1,13,-2,0.4) blend=0',
    head: (o, n, a, h) => [`
      ${h} ball (head,2,0,0,7.4,5.8,6.4) blend=1
      ${h} shell (head,2,1,0,7.6,5.4,6.6) on=${h} thick=0.7 bands=2 dir=(-1,0,0)
      k ball (head,6,1,5,2,2,1.4) blend=0
      e dot (head,6.4,1.4,8) size=2x2
      e dot (head,3.4,2.6,8) size=1x1
      l limb (head,7,3.4,3,1.2) (head,14,10,5,0.8) (head,15,19,5,0.6) (head,10,25,5,0.4) blend=0
      n limb (head,7,3.4,-3,1.2) (head,17,7,-5,0.8) (head,24,14,-5,0.6) (head,25,21,-5,0.4) blend=0
      n limb (head,4,-4,-4,2.2) (head,11,-6,-5,1.8) (head,13,-11,-3,0.6) blend=0
      r limb (head,7,-3.4,2,1.2) (head,10,-5,2,0.8) blend=0`, `
      j limb (jaw,1,0,4,2.6) (jaw,7,-2,6,2.3) (jaw,12,-6,5.4,1.4) (jaw,11.4,-10,4.4,0.5) blend=0.6
      w limb (jaw,12,-6.4,6.4,0.8) (jaw,11.4,-10,5.4,0.5) blend=0`],
    marks: { mouth: ['head', 12, -8] },
  }),
  wyrm({
    name: 'worm',
    about: 'The worm under the mine: rock-skinned, a drill of a mouth.',
    scaled: false, rings: 5.6, belly: false, r: [10, 9.6, 9, 8.4, 7.8, 7.4], ajar: 0,
    mats: { a: '#7c5848:shine1', h: '#946c56:shine1', b: '#c89c80', d: '#5c4038', e: '#ffb040!', p: '#4c3834', w: '#e4d4b4', r: '#a03844:shine2', t: '#f4e8cc', g: '#64584c', f: '#4c4440' },
    spine: 'p', spineLen: 4.6, spineStep: 5.6,
    head: maw,
    face: ['0,9.4,0', '-1,-8.6,2', '1,4,8.4'].map((q) => { const [x, y, z] = q.split(',').map(Number); return `d limb (head,${3 + x},${y * 0.86},${z},2.6) (head,${11 + x},${y * 1.24},${z},2.2) (head,${17 + x},${y * 0.72},${z},0.7) blend=0`; }).join('\n'),
    marks: { mouth: ['head', 12, 0] },
  }),
  wyrm({
    name: 'lamprey_queen',
    about: 'The lamprey queen: slick and slate, a ring of teeth, a crown of them.',
    scaled: false, r: [9.4, 9, 8.6, 8, 7.4, 7], ajar: 0, loop: true,
    mats: { a: '#485c64:shine4', h: '#647c80:shine4', b: '#a8b0a0:shine2', d: '#34444c', e: '#f0f070!', p: '#344850:shine2', w: '#e8dcb8', r: '#b04858:shine3', t: '#f8e8b0', g: '#4c5444', f: '#38403c' },
    along: (q, r, back, i) => {
      if (q.j[0] !== 'n' || q.k < 0.4) return '';
      const [x, y] = back(q, r * 0.2);
      return `k dot (${q.j},${x},${y},${n1(r + 3)}) size=2x2\nv dot (${q.j},${n1(x - q.tx * 1.4)},${n1(y - q.ty * 1.4)},${n1(r + 3)}) size=2x1`;
    },
    alongStep: 3.6,
    head: maw,
    face: `k ball (head,-2,3,6.4,2.4,2.4,1.4) blend=0
      e dot (head,-1.8,3.4,9) size=2x2
      p blade (head,-1,8,0) (head,-7,12,0) (head,-14,10,0) w=5 form=fin dir=(0,1,0)
      ${[[6, 8.6, 9, 16], [2, 8.4, 2, 17], [-2, 7.6, -5, 15]].map(([x, y, x2, y2]) => `w limb (head,${x},${y},2,1.3) (head,${x2},${y2},2,0.4) blend=0`).join('\n')}`,
    marks: { mouth: ['head', 12, 0] },
  }),
  wyrm({
    name: 'lagoon_hydra',
    about: 'The lagoon hydra: three heads out of warm water, coral at the throat.',
    necks: [{ r: 0.86, k: 0.9, x: 8 }, { r: 0.8, k: 1.16, x: -6, z: -7, bend: [0, 0, -2, -3, -2, 0] }, { r: 0.74, k: 0.94, x: -34, z: -12, y: 4, bend: [4, 2, 0, 0, 0, 0] }],
    loop: false, headSize: 1.02, cx: -8, r: [8.6, 8, 7.4, 6.6, 6, 5.2],
    mats: { a: '#24808c:shine2', h: '#349ca0:shine3', b: '#f09cb0:shine2', d: '#185c70', e: '#ffe060!', p: '#f08c98', w: '#ffd0c8', g: '#58b8c8:shine3', f: '#c8f0f0:shine3' },
    spine: 'p', spineLen: 5, spineStep: 4,
    horns: (p) => `p blade ${p(-2, 3, 3)} ${p(-7, 5, 4)} ${p(-13, 8, 4)} w=5 form=fin dir=(0,1,0)\nu line ${p(-3, 3.4, 7)} ${p(-9, 7, 7)} w=1\n${swept('w', [[1, 4.6, 0, -2, 9, -6, 12, 1.4]])(p)}`,
  }),
];
