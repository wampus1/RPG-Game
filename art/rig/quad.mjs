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
  const J1 = [`joint root (0,0,0)`, `joint hip ${P(hx, hy, 0)} parent=root`, `joint chest ${P(cx, cy, 0)} parent=hip`];
  let up = 'chest';
  for (const [n, p] of Object.entries(o.spine)) {
    J1.push(`joint ${n} ${P(p[0], p[1], 0)} parent=${n === 'jaw' ? 'head' : up}`);
    if (n !== 'jaw') up = n;
  }
  (o.tail || []).forEach((p, i) => J1.push(`joint tail${i || ''} ${P(p[0], p[1], p[2] || 0)} parent=${i ? `tail${i > 1 ? i - 1 : ''}` : 'hip'}`));
  // (`biped`: a bird, on its hind legs alone.)
  if (o.biped) delete legs.front;
  J1.push(...(o.joints || []));
  for (const [s, k] of [['l', 1], ['r', -1]]) {
    if (!o.biped) J1.push(`joint sh_${s} ${P(sx, cy, z * k)} parent=chest`);
    J1.push(`joint th_${s} ${P(hx, hy, z * k)} parent=hip`);
    for (const [ns, g] of [[['el', 'wr', 'pw', 'pt'], legs.front], [['kn', 'hk', 'ft', 'tt'], legs.back]]) {
      if (!g) continue;
      [g.E, g.W, g.F, [g.F[0] + g.T[0], g.F[1]]].forEach((p, i) => J1.push(`joint ${ns[i]}_${s} ${P(p[0], p[1], (z + [0.4, 0.8, 1, 1][i]) * k)} parent=root`));
    }
  }
  // The flesh of its legs: `front` [shoulder, elbow, under the elbow, wrist,
  // foot, toes], `back` [thigh, knee, calf, hock, foot, toes] across.
  const fr = o.thick?.front || [4.6, 3.3, 2.9, 2, 2.1, 1.9];
  const br = o.thick?.back || [6, 4, 3, 1.9, 2.1, 1.9];
  // Its feet: toes one behind another, spaced (`stagger`) so each claw's
  // seen apart in a side view.
  // (`hoof`: hooves of that instead, cloven.)
  const foot = (j, r, c) => (o.hoof ? `${o.hoof} limb (${j},-0.9,1.3,0,${n1(r * 1.15)}) (${j},0.5,-0.1,0,${n1(r * 1.3)}) blend=0\nu line (${j},0.6,1.2,4) (${j},1.2,-1,4) w=1` : o.toes === false ? '' : `${c} digits (${j},${n1(-r * 0.2)},${n1(-r * 0.1)},0,${n1(r * 1.05)}) n=${o.toes || 3} len=${o.toeLen || 2.6} spread=20 stagger=${o.stagger ?? 1.5}${o.claw ? ` claw=${o.claw}` : ''}`);
  const mid = (a, b, k) => [(b[0] - a[0]) * k, (b[1] - a[1]) * k];
  const leg = (s, A, sock, paw) => {
    const k = s === 'l' ? 1 : -1;
    const f = o.biped ? null : mid(legs.front.E, legs.front.W, 0.3);
    const h = mid(legs.back.E, legs.back.W, 0.35);
    return `
      ${A} limb (th_${s},${n1(-br[0] * 0.12)},${n1(-br[0] * 0.15)},${-k * 1.5},${br[0]}) (th_${s},1.5,${n1(-br[0] * 0.75)},0,${n1(br[0] * 0.82)}) (kn_${s},${br[1]}) blend=${o.meld ?? 3}
      ${A} limb (kn_${s},${br[1]}) (kn_${s},${n1(h[0])},${n1(h[1])},0,${br[2]}) (hk_${s},${br[3]}) blend=1.5
      ${sock} limb (hk_${s},${br[3]}) (ft_${s},${n1(br[4] * 0.92)}) blend=1
      ${paw} limb (ft_${s},0,0.5,0,${br[4]}) (tt_${s},${br[5]}) blend=1
      ${foot(`tt_${s}`, br[5], paw)}
      ${o.biped ? '' : `${A} limb (sh_${s},${n1(-fr[0] * 0.5)},${n1(fr[0] * 0.8)},${-k * 2},${n1(fr[0] * 0.9)}) (sh_${s},0,0,${-k},${fr[0]}) (el_${s},${fr[1]}) blend=${o.meld ?? 3}
      ${A} limb (el_${s},${fr[1]}) (el_${s},${n1(f[0])},${n1(f[1])},0,${fr[2]}) (wr_${s},${fr[3]}) blend=1.5
      ${sock} limb (wr_${s},${fr[3]}) (pw_${s},${n1(fr[4] * 0.92)}) blend=1
      ${paw} limb (pw_${s},0,0.5,0,${fr[4]}) (pt_${s},${fr[5]}) blend=1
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
  const model = `${J1.join('\n')}\n${Object.entries(parts).filter(([, t]) => t).map(([n, t]) => `part ${n}\n${t}`).join('\n')}`;

  // ---------------------------------------------------------------- how it moves
  // Few strong poses, and ArtSystem's rules between them (`help motion`): it
  // winds up the other way from its blow, the blow goes from its haunches out
  // to its head, goes past, and it comes back slowly; its tail and what hangs
  // on it (`hangs`: chains) are on springs and arrive late. Its feet are here.
  const stand = { ...(o.biped ? {} : { fl: legs.front.F[0], fr: legs.front.F[0] }), bl: legs.back.F[0], br: legs.back.F[0] };
  const st = { fl: -2, fr: 7, bl: 4, br: -5, ...o.stance };
  // (A foot's forward, up, how far its shank leans over it, how its toes point.)
  const four = (d = {}) => Object.fromEntries(Object.keys(stand).map((k) => [k, [...(d[k] || []), 0, 0, 0, 0].slice(0, 4)]));
  const put = (d) => Object.fromEntries(Object.entries(stand).map(([k, x]) => [k, [n1(x + st[k] + d[k][0]), n1(fy + d[k][1]), n1(d[k][2]), n1(d[k][3])]]));
  const EASE = { in: (t) => t * t, out: (t) => 1 - (1 - t) ** 2, over: (t) => 1 - (1 - t) ** 2, linear: (t) => t };
  const between = (keys, n) => Array.from({ length: n }, (_, f) => {
    let i = keys.length - 1;
    while (i > 0 && keys[i][0] > f) i--;
    const [f0, a, e] = keys[i];
    const [f1, b] = keys[i + 1] || keys[i];
    const t = f1 > f0 ? (EASE[e] || ((q) => q * q * (3 - 2 * q)))((f - f0) / (f1 - f0)) : 0;
    const [A, B] = [four(a), four(b)];
    return put(Object.fromEntries(Object.keys(A).map((k) => [k, A[k].map((v, q) => v + (B[k][q] - v) * t)])));
  });
  const T = (o.tail || []).map((_, i) => `tail${i || ''}`);
  const up2 = Object.keys(o.spine).filter((n) => n !== 'jaw');
  const wag = (amp, cycles = 1) => (T.length ? [`wave [${T[0]}] amp=${n1(amp * (o.lash ?? 1))} cycles=${cycles}`] : []);
  const late = [...(T.length > 1 ? [`spring [${T.join(',')}] stiff=${o.tailStiff ?? 0.5} damp=0.35 gravity=${o.tailWeight ?? 0}`] : []), ...(o.hangs || []).map((q) => `spring [${q}*] stiff=0.06 damp=0.25 gravity=0.5`)];
  const nk = o.nod ?? 1;
  const J0 = (v) => (o.jaw ? { jaw: n1(-Math.max(v * (o.gape ?? 1), o.ajar ?? 0)) } : {});
  // Keys as [frame, body, feet, ease].
  const act = (n, keys, rules = [], once = true) => ({ n, once, keys: keys.map(([f, p, , e]) => (e ? [f, p, e] : [f, p])), feet: between(keys.map(([f, , d, e]) => [f, d, e]), n), rules: [...rules, ...late] });
  const step = o.step ?? 9;
  const lift = o.lift ?? 4;
  const W = o.walkFrames || 8;
  const walk = act(W, [[0, { chest: 0, ...J0(1 + (o.ajar ?? 0)) }]], [
    `wave [hip] amp=0.8 cycles=2 move=(0,${o.bob ?? 0.8},0)`, `wave [chest] amp=1.6 cycles=2 phase=0.2`, `wave [${up2.join(',')}] amp=${n1(2.6 * nk)} cycles=2 phase=0.4 lag=0.12`, ...wag(6), ...(o.rules?.walk || [])], false);
  walk.feet = Array.from({ length: W }, (_, i) => put(Object.fromEntries(Object.entries(GAIT).filter(([k]) => k in stand).map(([k, ph]) => {
    const [a, b, r, toe] = footfall(i / W + ph, step, lift);
    return [k, [a - st[k], b, r, toe]];
  }))));
  const idle = act(8, [[0, { chest: 0, ...J0(o.ajar ?? 0) }]], [
    `wave [chest] amp=0.6 move=(0,0.7,0)`, `wave [${up2.join(',')}] amp=${n1(1.8 * nk)} phase=0.8 lag=0.1`, ...(o.jaw ? ['wave [jaw] amp=2 phase=0.6'] : []), ...wag(7), ...(o.rules?.idle || [])], false);
  const c = o.crouch ?? 3.5;
  const l = o.lunge ?? 8;
  const chain = `delay [chest,${up2.join(',')}] by=0.35`;
  const J = (...a) => Object.assign({}, ...a);
  // Weight back on its haunches, forelegs braced ahead of it.
  const back = J({ 'hip.move': P(-4, -c * 0.8, 0), chest: n1(-5), neck: n1(14 * nk), head: n1(-8), ...J0(10) }, o.wind?.(1));
  const backFeet = { fl: [2, 0], fr: [3, 0] };
  const wind = act(4, [[0, { chest: 0, ...J0(0) }, {}, 'out'], [3, back, backFeet]], [...wag(4)]);
  // Off its hind legs at you, both forepaws up; down on them past where it
  // meant, jaws shut; and back.
  const strike = act(6, [
    [0, back, backFeet, 'in'],
    [1, J({ 'hip.move': P(l * 0.5, 0.5, 0), chest: 14, neck: n1(4 * nk), head: 2, ...J0(34) }, o.strike?.(0)), { fl: [l * 0.9, 8, -10, 14], fr: [l * 1.2, 11, -10, 14], bl: [-1, 0.6, 14, -14], br: [-1, 0.6, 14, -14] }, 'in'],
    [2, J({ 'hip.move': P(l * 0.95, -0.8, 0), chest: -5, neck: n1(-19 * nk), head: 7, ...J0(30) }, o.strike?.(1)), { fl: [l * 1.3, 0, -10], fr: [l * 1.4, 0, -10], bl: [-1, 1, 24, -24], br: [-1, 1, 24, -24] }],
    [3, J({ 'hip.move': P(l * 0.9, -1.4, 0), chest: -6, neck: n1(-17 * nk), head: 3, ...J0(6) }, o.strike?.(1)), { fl: [l * 1.3, 0, -8], fr: [l * 1.4, 0, -8], bl: [-1, 1, 22, -22], br: [-1, 1, 22, -22] }, 'out'],
    [5, J({ 'hip.move': P(l * 0.25, -0.3, 0), neck: n1(-4 * nk), ...J0(2) }, o.strike?.(2)), { fl: [l * 0.3, 0], fr: [l * 0.3, 0] }],
  ], [...wag(5)]);
  // Up on its hind legs, forelegs hung folded, and down with all of it.
  const smash = act(7, [
    [0, back, backFeet, 'out'],
    [2, J({ 'hip.move': P(-2, -1.4, 0), chest: 37, neck: n1(-10 * nk), head: -8, ...J0(30) }, o.wind?.(1)), { fl: [6, 11, 12, -34], fr: [12, 15, 6, -26] }],
    [3, J({ 'hip.move': P(-1, -0.8, 0), chest: 40, neck: n1(-6 * nk), head: -4, ...J0(34) }, o.wind?.(1)), { fl: [8, 14, 8, -30], fr: [14, 18, 4, -22] }, 'in'],
    [4, J({ 'hip.move': P(l * 0.4, 0.4, 0), chest: n1(-5 - c), neck: n1(-14 * nk), ...J0(26) }, o.strike?.(1)), { fl: [l * 0.6, 0], fr: [l * 0.6, 0] }],
    [5, J({ 'hip.move': P(l * 0.35, -0.6, 0), chest: n1(-4 - c), neck: n1(-10 * nk), ...J0(14) }, o.strike?.(1)), { fl: [l * 0.6, 0], fr: [l * 0.6, 0] }, 'out'],
    [6, J({ 'hip.move': P(l * 0.15, 0, 0), chest: n1(-c * 0.5), neck: n1(-4 * nk), ...J0(4) }), { fl: [l * 0.25, 0], fr: [l * 0.25, 0] }],
  ], [...wag(5)]);
  // Down first, then up with it, and shaking while it lasts.
  const roar = act(7, [
    [0, { chest: 0, ...J0(2) }, {}, 'out'],
    [1, J({ 'hip.move': P(-1.5, -0.8, 0), chest: n1(-c), neck: n1(-13 * nk), head: -9, ...J0(4) }, o.roar?.(0)), {}, 'in'],
    [3, J({ 'chest.move': P(0, 1, 0), chest: 4, neck: n1(19 * nk), head: 11, ...J0(36) }, o.roar?.(1)), {}],
    [5, J({ 'chest.move': P(0.5, 0.8, 0), chest: 3, neck: n1(16 * nk), head: 9, ...J0(33) }, o.roar?.(2)), {}, 'out'],
    [6, J({ neck: n1(5 * nk), head: 2, ...J0(10) }, o.roar?.(3)), {}],
  ], [`noise [head] amp=(1.6,0,0) speed=2`, ...wag(8)]);
  const breath = act(6, [
    [0, J({ 'hip.move': P(-2, -0.6, 0), chest: 4, neck: n1(18 * nk), head: 2, ...J0(8) }, o.wind?.(1)), {}, 'in'],
    [2, J({ 'hip.move': P(1.5, 0, 0), chest: n1(-c), neck: n1(-14 * nk), head: 13, ...J0(36) }, o.roar?.(1)), {}],
    [5, J({ 'hip.move': P(1.5, 0, 0), chest: n1(-c * 1.1), neck: n1(-10 * nk), head: 11, ...J0(30) }, o.roar?.(2)), {}],
  ], [`noise [head] amp=(2,0,0) speed=2`, ...wag(5)]);
  const hurt = act(2, [[0, J({ 'hip.move': P(-3, -1, 0), chest: n1(-c), neck: n1(-13 * nk), head: -14, ...J0(24) }, o.hurt?.()), { fl: [-1, 0], fr: [2, 3, 20, -20] }], [1, { 'hip.move': P(-1.5, -0.4, 0), neck: n1(-6 * nk), head: -5, ...J0(12) }, { fr: [1, 1, 8, -8] }]], []);
  for (const a of [wind, strike, smash, roar, breath, hurt]) if (a.n > 2) a.rules = [chain, ...a.rules];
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
    anims: { idle, walk, wind, strike, smash, roar, ...(o.breathes ? { breath } : {}), hurt, ...o.anims?.({ act, P, J0, back, wag }) },
    fx: o.fx,
  };
}
