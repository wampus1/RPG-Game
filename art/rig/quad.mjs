// A beast on four legs: its skeleton, its legs and how it goes, crouches,
// springs, roars and flinches. What it looks like is its own (see
// art/masters.mjs), in ArtSystem's words.
//   x is forward, y up from the ground, z its own left (the near side).
import { GAIT, footfall } from './legs.mjs';

const n1 = (v) => Math.round(v * 10) / 10;
const P = (...v) => `(${v.map(n1).join(',')})`;

// How its legs are made, by what it walks on: where the joints are up the
// leg, as shares of the height of the shoulder (or hip) over the foot; how
// far each is forward (+) or back of the post it stands on, as shares too.
export const LEGS = {
  // On its toes: dogs, cats, drakes.
  toes: { front: { elbow: [-0.03, 0.56], wrist: [0.03, 0.23], foot: [0, 0], reach: 0.1 }, back: { knee: [0.2, 0.55], hock: [-0.19, 0.3], foot: [-0.15, 0] } },
  // On its soles: bears, and what goes like them.
  soles: { front: { elbow: [-0.06, 0.52], wrist: [0, 0.16], foot: [0.03, 0], reach: 0.1 }, back: { knee: [0.2, 0.5], hock: [-0.16, 0.13], foot: [-0.06, 0] } },
  // On hooves: long below the knee.
  hooves: { front: { elbow: [-0.05, 0.62], wrist: [0.02, 0.34], foot: [0, 0], reach: 0.1 }, back: { knee: [0.18, 0.62], hock: [-0.2, 0.38], foot: [-0.15, 0] } },
  // Posts: elephants.
  posts: { front: { elbow: [-0.05, 0.55], wrist: [0, 0.2], foot: [0.01, 0], reach: 0.05 }, back: { knee: [0.12, 0.5], hock: [-0.04, 0.2], foot: [-0.03, 0] } },
};

export function quad(o) {
  const [hx, hy] = o.hip;
  const [cx, cy] = o.chest;
  const z = o.z ?? 5;
  const fy = o.footY ?? 1.8;
  const K = LEGS[o.on || 'toes'];
  const G = (k, x, y, S) => {
    const H = y - fy;
    const p = ([a, b]) => [n1(x + a * H), n1(fy + b * H)];
    const [e, w] = k === 'front' ? ['elbow', 'wrist'] : ['knee', 'hock'];
    return { S, E: p(o[k]?.[e] || K[k][e]), W: p(o[k]?.[w] || K[k][w]), F: p(o[k]?.foot || K[k].foot), T: [(k === 'back' ? o.toeBack : null) ?? o.toe ?? 2.2, 0] };
  };
  // (The point of the shoulder is forward of the post the foreleg makes.)
  const sx = cx + (K.front.reach * (cy - fy));
  const legs = { front: G('front', cx, cy, [sx, cy]), back: G('back', hx, hy, [hx, hy]) };
  const J = [`joint root (0,0,0)`, `joint hip ${P(hx, hy, 0)} parent=root`, `joint chest ${P(cx, cy, 0)} parent=hip`];
  let up = 'chest';
  for (const [n, p] of Object.entries(o.spine)) {
    J.push(`joint ${n} ${P(p[0], p[1], 0)} parent=${n === 'jaw' ? 'head' : up}`);
    if (n !== 'jaw') up = n;
  }
  (o.tail || []).forEach((p, i) => J.push(`joint tail${i || ''} ${P(p[0], p[1], p[2] || 0)} parent=${i ? `tail${i > 1 ? i - 1 : ''}` : 'hip'}`));
  // (`biped`: a bird, on its hind legs alone.)
  if (o.biped) delete legs.front;
  for (const [s, k] of [['l', 1], ['r', -1]]) {
    if (!o.biped) J.push(`joint sh_${s} ${P(sx, cy, z * k)} parent=chest`);
    J.push(`joint th_${s} ${P(hx, hy, z * k)} parent=hip`);
    for (const [ns, g] of [[['el', 'wr', 'pw', 'pt'], legs.front], [['kn', 'hk', 'ft', 'tt'], legs.back]]) {
      if (!g) continue;
      [g.E, g.W, g.F, [g.F[0] + g.T[0], g.F[1]]].forEach((p, i) => J.push(`joint ${ns[i]}_${s} ${P(p[0], p[1], (z + [0.4, 0.8, 1, 1][i]) * k)} parent=root`));
    }
  }
  // The flesh of its legs: `front` [shoulder, elbow, under the elbow, wrist,
  // foot, toes], `back` [thigh, knee, calf, hock, foot, toes] across.
  const fr = o.thick?.front || [4.6, 3.3, 2.9, 2, 2.1, 1.9];
  const br = o.thick?.back || [6, 4, 3, 1.9, 2.1, 1.9];
  // Its feet, as they're seen from the side: a round toe in front and the
  // knuckles of two more behind it, a claw to each with skin between them.
  // Diggers' claws (`clawLen` 4 and up) are long, and fan.
  const foot = (j, r, c) => {
    if (o.toes === false) return '';
    const k = j.endsWith('_l') ? 1 : -1;
    const L = o.clawLen || 1.8;
    const out = [`${c} limb (${j},${n1(-r * 0.5)},0.3,${k * 0.6},${n1(r * 0.8)}) (${j},${n1(r * 0.7)},${n1(-r * 0.12)},${k * 0.6},${n1(r * 0.72)}) blend=0.5`];
    if (!o.claw) return out[0];
    const tip = n1(r * 1.25);
    if (L >= 4) {
      for (const [dx, y, y2, z] of [[0, 1.4, 0.4, -1], [-1.6, -0.2, -1.6, 1]]) out.push(`${o.claw} limb (${j},${n1(tip + dx)},${y},${k * (2 + z)},1.2) (${j},${n1(tip + dx + L)},${y2},${k * (2 + z)},0.4) blend=0`);
      out.push(`u line (${j},${n1(tip - 1)},0.4,${k * 4}) (${j},${n1(tip + L * 0.7)},-0.6,${k * 4}) w=1`, `u line (${j},${n1(tip - 4)},1.4,${k * 5}) (${j},${n1(tip - 2)},-0.4,${k * 5}) w=1`);
      return out.join('\n');
    }
    out.push(`${o.claw} limb (${j},${tip},${n1(-r * 0.1)},${k},0.9) (${j},${n1(tip + L * 0.7)},${n1(-r * 0.55)},${k},0.4) blend=0`);
    for (const dx of [-2.6, -5.4]) out.push(`${o.claw} dot (${j},${n1(tip + dx)},${n1(-r * 0.3)},${k * 6}) size=${L > 2.2 ? '2x2' : '1x2'}`);
    return out.join('\n');
  };
  const mid = (a, b, k) => [(b[0] - a[0]) * k, (b[1] - a[1]) * k];
  const leg = (s, A, sock, paw) => {
    const k = s === 'l' ? 1 : -1;
    const f = o.biped ? null : mid(legs.front.E, legs.front.W, 0.3);
    const h = mid(legs.back.E, legs.back.W, 0.35);
    return `
      ${A} limb (th_${s},${n1(-br[0] * 0.12)},${n1(-br[0] * 0.15)},${-k * 1.5},${br[0]}) (th_${s},1.5,${n1(-br[0] * 0.75)},0,${n1(br[0] * 0.82)}) (kn_${s},${br[1]}) blend=${o.meld ?? 3}
      ${A} limb (kn_${s},${br[1]}) (kn_${s},${n1(h[0])},${n1(h[1])},0,${br[2]}) (hk_${s},${br[3]}) blend=1.5
      ${sock} limb (hk_${s},${br[3]}) (ft_${s},${n1(br[4] * 0.92)}) blend=1
      ${paw} limb (ft_${s},${br[4]}) (tt_${s},${br[5]}) blend=1
      ${foot(`tt_${s}`, br[5], paw)}
      ${o.biped ? '' : `${A} limb (sh_${s},${n1(-fr[0] * 0.5)},${n1(fr[0] * 0.8)},${-k * 2},${n1(fr[0] * 0.9)}) (sh_${s},0,0,${-k},${fr[0]}) (el_${s},${fr[1]}) blend=${o.meld ?? 3}
      ${A} limb (el_${s},${fr[1]}) (el_${s},${n1(f[0])},${n1(f[1])},0,${fr[2]}) (wr_${s},${fr[3]}) blend=1.5
      ${sock} limb (wr_${s},${fr[3]}) (pw_${s},${n1(fr[4] * 0.92)}) blend=1
      ${paw} limb (pw_${s},${fr[4]}) (pt_${s},${fr[5]}) blend=1
      ${foot(`pt_${s}`, fr[5], paw)}`}
      ${o.legArt ? o.legArt(s) : ''}`;
  };
  const paw = o.paw || 'a';
  const mats = { ...o.mats, x: `${o.skin || 'a'}-1.4`, z: `${paw[0]}-1.4`, u: '~-1', v: '~+1' };
  const sock = o.sock || o.skin || 'a';
  if (sock !== (o.skin || 'a') && sock !== paw) mats.y ??= `${sock}-1.4`;
  const dark = (q) => (q === (o.skin || 'a') ? 'x' : q === paw ? 'z' : 'y');
  const parts = {
    far: leg('r', 'x', dark(sock), dark(paw)), farther: o.far, body: o.body, near: leg('l', o.skin || 'a', sock, paw), tail: o.tail ? o.tailArt : '', head: o.head, jaw: o.jaw, over: o.over,
  };
  const model = `${J.join('\n')}\n${Object.entries(parts).filter(([, t]) => t).map(([n, t]) => `part ${n}\n${t}`).join('\n')}`;

  // ---------------------------------------------------------------- how it moves
  const stand = { ...(o.biped ? {} : { fl: legs.front.F[0], fr: legs.front.F[0] }), bl: legs.back.F[0], br: legs.back.F[0] };
  const st = { fl: -2, fr: 6.5, bl: 4, br: -5, ...o.stance };
  // (A foot's forward, up, how far its shank leans over it, how its toes point.)
  const feet = (d = {}) => Object.fromEntries(Object.entries(stand).map(([k, x]) => {
    const [a = 0, b = 0, roll = 0, toe = 0] = d[k] || [];
    return [k, [n1(x + st[k] + a), n1(fy + b), n1(roll), n1(toe)]];
  }));
  const T = (o.tail || []).map((_, i) => `tail${i || ''}`);
  const swing = (t, k = 1) => Object.fromEntries(T.map((n, i) => [n, n1(Math.sin(t * Math.PI * 2 - i * 0.9) * 6 * k * (o.lash ?? 1))]));
  const pose = (d, p, t) => ({ feet: feet(d), ...(t || {}), ...p });
  const nk = o.nod ?? 1;
  const J0 = (v) => (o.jaw ? { jaw: n1(-Math.max(v * (o.gape ?? 1), o.ajar ?? 0)) } : {});
  const step = o.step ?? 9;
  const lift = o.lift ?? 4;
  const walk = Array.from({ length: 8 }, (_, i) => {
    const t = i / 8;
    const d = Object.fromEntries(Object.entries(GAIT).filter(([k]) => k in stand).map(([k, ph]) => {
      const [a, b, r, toe] = footfall(t + ph, step, lift);
      return [k, [a - st[k], b, r, toe]];
    }));
    const bob = Math.cos(t * Math.PI * 4) * (o.bob ?? 0.6);
    return pose(d, { 'hip.move': P(0, bob, 0), chest: n1(Math.sin(t * Math.PI * 4 + 0.6) * 1.2), neck: n1(Math.sin(t * Math.PI * 4 + 1.6) * 2.4 * nk), ...J0(1 + (o.ajar ?? 0)), ...(o.walk?.(t) || {}) }, swing(t));
  });
  const idle = [0, 1, 2, 3].map((i) => {
    const s = Math.sin((i / 4) * Math.PI * 2);
    return pose({}, { 'chest.move': P(0, s * 0.5, 0), neck: n1(s * 2 * nk), head: n1(-s * 1.5), ...J0((i === 1 ? 3 : 0) + (o.ajar ?? 0)), ...(o.idle?.(i / 4) || {}) }, swing(i / 4, 0.8));
  });
  const c = o.crouch ?? 3.5;
  const l = o.lunge ?? 8;
  // Weight back on its haunches, forelegs braced ahead of it.
  const wind = [0.5, 1].map((k) => pose({ fl: [2 * k, 0], fr: [3 * k, 0] },
    { 'hip.move': P(-3 * k, -c * 0.5 * k, 0), chest: n1(-4 * k), neck: n1(10 * k * nk), head: n1(-6 * k), ...J0(10 * k), ...(o.wind?.(k) || {}) }, swing(0.2, 1 + k)));
  // Off its hind legs at you, both forepaws up; down on them, jaws shut.
  const strike = [
    pose({ fl: [l * 0.9, 8, -10, 14], fr: [l * 1.2, 11, -10, 14], bl: [-1, 0.6, 14, -14], br: [-1, 0.6, 14, -14] }, { 'hip.move': P(l * 0.5, 0.5, 0), chest: 13, neck: n1(2 * nk), head: 2, ...J0(32), ...(o.strike?.(0) || {}) }, swing(0.5, 1.5)),
    pose({ fl: [l * 1.25, 0, -10], fr: [l * 1.35, 0, -10], bl: [-1, 1, 22, -22], br: [-1, 1, 22, -22] }, { 'hip.move': P(l * 0.85, -0.5, 0), chest: -3, neck: n1(-16 * nk), head: 6, ...J0(26), ...(o.strike?.(1) || {}) }, swing(0.7, 1.5)),
    pose({ fl: [l * 0.6, 0], fr: [l * 0.6, 0] }, { 'hip.move': P(l * 0.4, -0.5, 0), neck: n1(-8 * nk), ...J0(3), ...(o.strike?.(2) || {}) }, swing(0.9)),
  ];
  // Up on its hind legs, forelegs hung folded; and down.
  const smash = [
    pose({ fl: [4, 7, 10, -30], fr: [9, 10, 6, -26] }, { 'hip.move': P(-2, -1, 0), chest: 24, neck: n1(-6 * nk), head: -6, ...J0(22), ...(o.wind?.(0.7) || {}) }, swing(0.4, 1.5)),
    pose({ fl: [6, 11, 12, -34], fr: [12, 15, 6, -26] }, { 'hip.move': P(-2, -1.4, 0), chest: 36, neck: n1(-12 * nk), head: -8, ...J0(32), ...(o.wind?.(1) || {}) }, swing(0.5, 1.5)),
    pose({ fl: [l * 0.6, 0], fr: [l * 0.6, 0] }, { 'hip.move': P(l * 0.35, 0.5, 0), chest: n1(-3 - c), neck: n1(-10 * nk), ...J0(24), ...(o.strike?.(1) || {}) }, swing(0.7, 1.5)),
    pose({ fl: [l * 0.3, 0], fr: [l * 0.3, 0] }, { 'hip.move': P(l * 0.15, 0, 0), chest: n1(-c * 0.7), neck: n1(-5 * nk), ...J0(5) }, swing(0.9)),
  ];
  const roar = [
    pose({}, { chest: n1(-c), neck: n1(-10 * nk), head: -8, ...J0(5), ...(o.roar?.(0) || {}) }, swing(0.2, 1.4)),
    pose({}, { 'chest.move': P(0, 1, 0), chest: 3, neck: n1(18 * nk), head: 11, ...J0(32), ...(o.roar?.(1) || {}) }, swing(0.4, 1.8)),
    pose({}, { 'chest.move': P(0.5, 0.8, 0), chest: 2.5, neck: n1(15 * nk), head: 9, ...J0(36), ...(o.roar?.(2) || {}) }, swing(0.6, 1.8)),
    pose({}, { neck: n1(6 * nk), head: 2, ...J0(12), ...(o.roar?.(3) || {}) }, swing(0.8)),
  ];
  const breath = [
    pose({}, { 'hip.move': P(-2, -0.6, 0), chest: 4, neck: n1(18 * nk), head: 2, ...J0(8), ...(o.wind?.(1) || {}) }, swing(0.2, 1.4)),
    pose({}, { 'hip.move': P(1.5, 0, 0), chest: n1(-c), neck: n1(-12 * nk), head: 12, ...J0(34), ...(o.roar?.(1) || {}) }, swing(0.5, 1.4)),
    pose({}, { 'hip.move': P(1.5, 0, 0), chest: n1(-c * 1.1), neck: n1(-14 * nk), head: 13, ...J0(30), ...(o.roar?.(2) || {}) }, swing(0.7, 1.4)),
  ];
  const hurt = [pose({ fl: [-1, 0], fr: [2, 3, 20, -20] }, { 'hip.move': P(-2.5, -0.8, 0), chest: n1(-c), neck: n1(-12 * nk), head: -12, ...J0(20), ...(o.hurt?.() || {}) }, swing(0.6, 1.6))];
  return {
    rig: true,
    name: o.name,
    about: o.about,
    cx: o.cx ?? 0,
    mats,
    model,
    legs,
    planes: o.planes,
    marks: { head: ['head', ...(o.brow || [2, 0])], jaw: [o.jaw ? 'jaw' : 'head', ...(o.mouth || [8, 0])], ...(T.length ? { tail: [T.at(-1)] } : {}), ...o.marks },
    drop: o.drop,
    alpha: o.alpha,
    looks: o.looks,
    anims: { idle, walk, wind, strike, smash, roar, ...(o.breathes ? { breath } : {}), hurt, ...o.anims?.({ pose, feet, swing, P }) },
  };
}
