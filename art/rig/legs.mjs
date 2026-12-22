// Legs that bend as legs do: the foot goes where it's put, the bones keep
// their lengths, and each joint only bends its own way (an elbow back, a
// knee forward). Used by tools/art.mjs for every frame of a rig.
//   What the lengths are, measured on photographs of standing animals (dog,
// hyena, horse, gazelle, buffalo, bear, elephant), as shares of the height
// at the shoulder: the elbow at the belly line, just under half; the wrist a
// fifth to a third; the foreleg one straight post under the shoulder; the
// knee at the belly line, forward of the hip; the hock a quarter (a third,
// on hooves), behind the rump; the shank below it upright.
const R = Math.PI / 180;
const turn = ([x, y], a) => [x * Math.cos(a * R) - y * Math.sin(a * R), x * Math.sin(a * R) + y * Math.cos(a * R)];
const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// The joint between A and C, bones `p` and `q` long, bent to `side` (1: back
// of the line from A down to C; -1: forward). Too far: C comes nearer.
function between(A, C, p, q, side) {
  let d = len(A, C);
  let c = C;
  const most = (p + q) * 0.995;
  if (d > most) {
    c = [A[0] + (C[0] - A[0]) * most / d, A[1] + (C[1] - A[1]) * most / d];
    d = most;
  }
  d = Math.max(d, Math.abs(p - q) + 0.05);
  const a = (p * p - q * q + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, p * p - a * a));
  const u = [(c[0] - A[0]) / d, (c[1] - A[1]) / d];
  return [[A[0] + u[0] * a + u[1] * h * side, A[1] + u[1] * a - u[0] * h * side], c];
}

// `L`: { front: {S,E,W,F,T}, back: {S,E,W,F,T} }, each joint where it is on
// the leg standing square ([x, y]), T the toes from the foot. `feet`: for
// each leg [x, y, roll, toe]: where its foot is, how far its shank leans
// over it, how its toes point. `at(n)`: where a joint of the body is now.
export function legsAt(L, feet, at) {
  const out = {};
  for (const [k, [names, top, G, side]] of Object.entries({
    fl: [['el_l', 'wr_l', 'pw_l', 'pt_l'], 'sh_l', L.front, 1], fr: [['el_r', 'wr_r', 'pw_r', 'pt_r'], 'sh_r', L.front, 1],
    bl: [['kn_l', 'hk_l', 'ft_l', 'tt_l'], 'th_l', L.back, -1], br: [['kn_r', 'hk_r', 'ft_r', 'tt_r'], 'th_r', L.back, -1],
  })) {
    if (!G || !feet[k]) continue; // (a bird: hind legs only)
    const [fx, fy, roll = 0, toe = 0] = feet[k];
    const A = at(top);
    const shank = turn([G.W[0] - G.F[0], G.W[1] - G.F[1]], -roll);
    const [e, w] = between(A, [fx + shank[0], fy + shank[1]], len(G.S, G.E), len(G.E, G.W), side);
    const f = [w[0] - shank[0], w[1] - shank[1]];
    const t = turn(G.T, toe);
    const z = A[2];
    const s = Math.sign(z);
    [e, w, f, [f[0] + t[0], f[1] + t[1]]].forEach((p, i) => {
      out[names[i]] = [p[0], p[1], z + s * [0.4, 0.8, 1, 1][i]];
    });
  }
  return out;
}

// One step of a walk, for a foot `ph` through its own round: on the ground
// for most of it (`duty`), pushed back under the body; then up, folded, and
// set down ahead. [forward, up, roll, toe]
export function footfall(ph, step, lift, duty = 0.64) {
  const u = ((ph % 1) + 1) % 1;
  if (u < duty) {
    const k = u / duty;
    const off = Math.max(0, (k - 0.72) / 0.28);
    return [step * (0.5 - k), off * 1.2, off * 26 - (1 - k) * 6, -off * 30];
  }
  const v = (u - duty) / (1 - duty);
  const s = v * v * (3 - 2 * v);
  return [step * (s - 0.5), Math.sin(v * Math.PI) * lift + (1 - v) * 1.2, 26 + Math.sin(v * Math.PI) * 26 - v * 32, -30 - Math.sin(v * Math.PI) * 20 + v * 34];
}
// (A walk's order: hind, fore of one side, hind, fore of the other.)
export const GAIT = { bl: 0, fl: 0.25, br: 0.5, fr: 0.75 };
