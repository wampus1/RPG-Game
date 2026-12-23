// Wings for anything that has them: their joints and skins, and how they
// beat. `wing` hangs from `on` at (x, y); near and far are each their own.
const n1 = (v) => Math.round(v * 10) / 10;

// (Where the shoulder, elbow and wrist of each are; the far one a step
// ahead and more upright, so its edge shows past the near one's.)
function arms(o) {
  const [ex, ey] = o.elbow || [-6, 9];
  const [hx, hy] = o.hand || [-1, 21];
  const [fx, fy] = o.ahead || [4, 1];
  return [['fing', -1], ['wing', 1]].map(([w, s]) => {
    const z = (o.z ?? 5) * s;
    const f = s < 0 ? 1 : 0;
    const x = o.x + f * fx;
    const y = o.y + f * fy;
    const lean = f * (o.lean ?? 5);
    return { w, s, joints: [`joint ${w} (${n1(x)},${n1(y)},${z}) parent=${o.on}`, `joint ${w}1 (${n1(x + ex + lean * 0.4)},${n1(y + ey)},${z + s * 2}) parent=${w}`, `joint ${w}2 (${n1(x + hx + lean)},${n1(y + hy)},${z + s * 2}) parent=${w}1`] };
  });
}
const V = (v) => `(${v.join(',')})`;

// Feathered (ArtSystem's `wing`): three rows of them on an arm of two bones.
// `near`/`far` the long ones, `cover` the rows over them, `arm` the leading
// edge, `tip` the ends.
export function feathers(o) {
  return arms(o).map(({ w, s, joints }) => {
    const far = s < 0;
    return `${joints.join('\n')}
      ${far ? o.far : o.near} wing (${w}) (${w}1) (${w}2) len=${o.len || 26} n=${o.n || 9} w=${o.w || 2.6} dir=${V(o.dir || [-1, -0.35, 0])} cover=${far ? o.coverFar || o.far : o.cover || o.near} bone=${far ? o.armFar || o.far : o.arm || o.near} tip=${far ? o.tipFar || o.tip : o.tip}`;
  }).join('\n');
}

// Skin stretched on fingers.
export function skins(o) {
  return arms({ elbow: [-4, 14], hand: [-3, 20], ...o }).map(({ w, s, joints }) => {
    const far = s < 0;
    const bone = far ? o.boneFar || o.bone : o.bone;
    return `${joints.join('\n')}
      ${far ? o.far : o.near} wing (${w}) (${w}2) form=membrane len=${o.len || 30} n=${o.n || 5} dir=${V(far ? o.dirFar || [-0.55, 0.85, 0] : o.dir || [-0.9, 0.55, 0])} to=${V(o.to || [-0.45, -0.9, 0])} bone=${far ? o.veinFar || o.vein : o.vein}
      ${bone} limb (${w},${o.r || 3}) (${w}1,${n1((o.r || 3) * 0.75)}) (${w}2,${n1((o.r || 3) * 0.5)}) blend=0
      ${o.hook ? `${o.hook} limb (${w}2,0.4,0.6,${s},1.2) (${w}2,2.4,4,${s},0.8) (${w}2,2,7,${s},0.4) blend=0` : ''}`;
  }).join('\n');
}

// How they go with the rest of it (for quad.mjs): folded and breathing,
// lifted to threaten, beaten down on the blow.
const both = (a, b = 0) => ({ wing: n1(a), fing: n1(a * 0.85), ...(b ? { wing1: n1(b), fing1: n1(b) } : {}) });
export const beat = {
  rules: {
    walk: ['wave [wing,fing] amp=5 lag=0.08', 'wave [wing2,fing2] amp=4 phase=0.8'],
    idle: ['wave [wing,fing] amp=4 lag=0.08 phase=0.9', 'wave [wing2,fing2] amp=3 phase=0.7'],
  },
  wind: (k) => both(14 * k, -10 * k),
  strike: (i) => both([-20, 24, 8][i]),
  roar: (i) => both([14, -22, -18, 0][i], [0, -12, -10, 0][i]),
};
