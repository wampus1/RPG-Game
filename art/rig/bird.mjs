// A great bird, for tools/art.mjs: quad.mjs's skeleton on its hind legs
// alone, a pair of feathered wings (wings.mjs), a fan of a tail and rows of
// small feathers over all of it. Its knee's hidden in its flank; what bends
// backward halfway down is its heel, and it stands on its toes.
import { quad } from './quad.mjs';
import { beat, feathers } from './wings.mjs';
const n1 = (v) => Math.round(v * 10) / 10;

// Stuffs: a its back, h its feathers, b its breast's, p its scaly legs, w
// its claws, f/g the near and far wing, q the wing's coverts, o the tips.
export function bird(o) {
  const [hx, hy] = o.hip || [-3, 21];
  const [cx, cy] = o.chest || [6, 27];
  const up = o.wing || {};
  const tl = o.tailLen || 17;
  const fan = [-2, -1, 0, 1, 2].map((i) => {
    const a = (180 + (o.tailDip ?? 28) + i * (o.tailFan ?? 6)) * Math.PI / 180;
    const at = (k) => `${n1(Math.cos(a) * tl * k)},${n1(Math.sin(a) * tl * k)},${n1(i * 0.8)}`;
    return `${i < 0 ? 'g' : 'f'} limb (tail,0,0,0,1.8) (tail,${at(0.7)},2.2) (tail,${at(1)},1) blend=0\n${o.tailTip || 'o'} limb (tail,${at(0.8)},2.2) (tail,${at(1.02)},1) blend=0`;
  }).join('\n');
  const T = o.talon ?? 1;
  return quad({
    biped: true,
    toes: false,
    z: 4,
    sock: 'p',
    paw: 'p',
    toe: 3.4 * T,
    footY: 1.6,
    back: { knee: [0.26, 0.6], hock: [-0.18, 0.36], foot: [0.12, 0] },
    stance: { bl: 3, br: -4 },
    step: 9,
    lift: 5,
    crouch: 3,
    lunge: 9,
    lash: 0.5,
    bob: 1,
    ...o,
    hip: [hx, hy],
    chest: [cx, cy],
    thick: { back: o.legs || [5.6, 3.6, 2.6, 1.5, 1.6, 1.2] },
    tail: [[hx - 9, hy + 0.5]],
    tailArt: `${fan}\na limb (hip,-5,0.6,0,4.4) (tail,1,0,0,2.6) blend=2\nh coat on=a len=5 w=2 step=2.8 form=plate lift=0.2 dir=(-1,-0.2,0)`,
    legArt: (s) => {
      const c = s === 'l' ? 'p' : 'z';
      const k = s === 'l' ? 1 : -1;
      const out = [`${s === 'l' ? 'h' : 'x'} coat (th_${s},0,-1,0,8) (kn_${s},0,0,0,4.6) on=${s === 'l' ? 'a' : 'x'} len=5 w=1.8 step=2.6 form=plate lift=0.25 dir=(-0.4,-1,0)`];
      if (o.webbed) {
        out.push(`${c} sheet (ft_${s},-0.6,1,0) (tt_${s},2.4,-0.8,${k * 2}) (tt_${s},-2,-1,${k * 3})`);
        return out.join('\n');
      }
      // Three toes forward and one back, each with its talon.
      for (const [x, z] of [[1.6, -1.6], [0, 0.8], [-2.4, 2.4]]) {
        out.push(`${c} limb (ft_${s},0,0,${k * z * 0.4},1.3) (tt_${s},${n1((x - 1) * T)},0.5,${k * z},1.1) (tt_${s},${n1(x * T)},-0.2,${k * z},1) blend=0.3`,
          `w limb (tt_${s},${n1(x * T + 0.7)},0.1,${k * (z + 0.3)},0.9) (tt_${s},${n1(x * T + 2.4 * T)},-1.3,${k * (z + 0.3)},0.4) blend=0`);
      }
      out.push(`${c} limb (ft_${s},0,0,0,1.2) (ft_${s},${n1(-3 * T)},-0.6,0,0.9) blend=0.3`, `w limb (ft_${s},${n1(-3 * T)},-0.4,0,0.8) (ft_${s},${n1(-4.6 * T)},-1.5,0,0.4) blend=0`);
      return out.join('\n');
    },
    body: `
      a limb (hip,-2,0,0,6.4) (hip,2,1.6,0,7.4) (chest,-1,0,0,7.8) (chest,2,1.6,0,6.8) blend=3
      h coat on=a len=5.4 w=2.4 step=3 form=plate lift=0.2 dir=(-1,-0.5,0)
      b coat (chest,4,-6,0,8) (hip,3,-7,0,6.4) on=a len=5 w=2.2 step=2.8 form=plate lift=0.2 dir=(-0.8,-1,0)
      ${o.body || ''}
    `,
    over: `${feathers({ on: 'chest', x: cx - 3, y: cy + 4, z: 5, near: 'f', far: 'g', tip: 'o', arm: 'q', armFar: 'g', elbow: [-6, 8], hand: [-8, 20], len: 30, from: 110, fan: 96, n: 10, ...up })}\n${o.over || ''}`,
    ...beat,
    marks: { wing: ['wing2'], ...o.marks },
  });
}
