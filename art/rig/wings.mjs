// Wings for anything that has them: their joints and skins, and how they
// beat. `wing` hangs from `on` at (x, y); near and far are each their own.
const n1 = (v) => Math.round(v * 10) / 10;

// Feathered: an arm of two bones, long feathers fanned from its hand, short
// ones along it. `len` the longest; `c` its feathers, `tip` their ends, `arm`
// what covers the bone; `rest` where the elbow and hand are, from its root.
export function feathers(o) {
  const [ex, ey] = o.elbow || [-6, 9];
  const [hx, hy] = o.hand || [-1, 21];
  const L = o.len || 26;
  const out = [];
  for (const [w, z, c, arm, tip] of [['fing', -(o.z ?? 5), o.far, o.armFar || o.far, o.tipFar || o.tip], ['wing', o.z ?? 5, o.near, o.arm || o.near, o.tip]]) {
    const s = Math.sign(z);
    const x = o.x + (s < 0 ? o.apart ?? 3 : 0);
    out.push(`joint ${w} (${x},${o.y},${z}) parent=${o.on}`, `joint ${w}1 (${x + ex},${o.y + ey},${z + s * 2}) parent=${w}`, `joint ${w}2 (${x + hx},${o.y + hy},${z + s * 2}) parent=${w}1`);
    const n = o.n || 9;
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1);
      const a = ((o.from ?? 104) + k * (o.fan ?? 88)) * Math.PI / 180;
      const l = L * (1 - k * 0.42);
      // (The hand's feathers grow from the hand, the arm's along the arm.)
      const j = k < 0.45 ? `${w}2` : `${w}1`;
      const b = k < 0.45 ? 0 : 1 - (k - 0.45) / 0.55;
      const [rx, ry] = [(hx - ex) * b, (hy - ey) * b];
      const at = (q) => `${n1(rx + Math.cos(a) * l * q)},${n1(ry + Math.sin(a) * l * q)},${n1(s * (2 - i * 0.25))}`;
      out.push(`${c} limb (${j},${at(0)},2) (${j},${at(0.6)},2.5) (${j},${at(1)},0.8) blend=0`);
      if (tip) out.push(`${tip} limb (${j},${at(0.72)},2.6) (${j},${at(1.02)},0.9) blend=0`);
    }
    for (let i = 0; i < 4; i++) {
      const k = i / 3;
      const a = (150 + k * 60) * Math.PI / 180;
      const l = L * 0.38;
      out.push(`${arm} limb (${w}1,${n1((hx - ex) * (1 - k))},${n1((hy - ey) * (1 - k))},${s * 3},2) (${w}1,${n1((hx - ex) * (1 - k) + Math.cos(a) * l)},${n1((hy - ey) * (1 - k) + Math.sin(a) * l)},${s * 3},1.1) blend=0`);
    }
    out.push(`${arm} limb (${w},0,0,${s},3.2) (${w}1,0,0,${s * 2},2.6) (${w}2,0,0,${s * 2},1.8) blend=1`);
  }
  return out.join('\n');
}

// Skin stretched on fingers.
export function skins(o) {
  const [ex, ey] = o.elbow || [-4, 14];
  const [hx, hy] = o.hand || [-18, 25];
  const k = o.k || 1;
  const out = [];
  for (const [w, z, c, bone] of [['fing', -(o.z ?? 6), o.far, o.boneFar || o.bone], ['wing', o.z ?? 6, o.near, o.bone]]) {
    const s = Math.sign(z);
    const x = o.x + (s < 0 ? o.apart ?? 4 : 0);
    const p = (a, b) => `(${w}2,${n1(a * k)},${n1(b * k)},0)`;
    out.push(`joint ${w} (${x},${o.y},${z}) parent=${o.on}`, `joint ${w}1 (${x + ex},${o.y + ey},${z + s * 2}) parent=${w}`, `joint ${w}2 (${x + hx},${o.y + hy},${z + s * 2}) parent=${w}1`,
      `${c} sheet (${w}) (${w}1) (${w}2) ${p(-4, -8)} ${p(-12, -7)} ${p(-10, -15)} ${p(-14, -20)} ${p(-4, -21)} (${w},-10,-1,0)`,
      ...[[-12, -7], [-13, -20], [-4, -21]].map(([a, b]) => `${o.vein || o.far} line (${w}1,0,0,${s}) (${w}2,${n1(a * k)},${n1(b * k)},${s}) w=1`),
      `${bone} limb (${w},3) (${w}1,2) (${w}2,0.7) blend=0`);
    if (o.hook) out.push(`${o.hook} limb (${w}1,0,0,${s},1.2) (${w}1,1.6,3.4,${s},0.5) blend=0`);
  }
  return out.join('\n');
}

// How they go with the rest of it (for quad.mjs): folded and breathing,
// lifted to threaten, beaten down on the blow.
const both = (a, b = 0) => ({ wing: n1(a), fing: n1(a * 0.85), ...(b ? { wing1: n1(b), fing1: n1(b) } : {}) });
export const beat = {
  walk: (t) => both(Math.sin(t * 6.28) * 5),
  idle: (t) => both(Math.sin(t * 6.28) * 4),
  wind: (k) => both(14 * k, -10 * k),
  strike: (i) => both([-20, 24, 8][i]),
  roar: (i) => both([14, -22, -18, 0][i], [0, -12, -10, 0][i]),
};
