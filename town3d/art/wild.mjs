// The animals: on the ground they walk on, as big as they are (58.5 units to
// a metre), each with a skeleton of its own; x forward, y up, z its left.
//   a coat, b back, p belly and muzzle, h hoof, m mane or bristle, e eye.
const n1 = (v) => Math.round(v * 10) / 10, P = (...v) => `(${v.map(n1).join(',')})`;
const lines = (t) => (t ?? '').trim().split('\n').map((l) => l.trim()).filter(Boolean);
const SCALE = { density: 58.5, size: [224, 224], yaw: 28, pitch: 8, opt: 'scale=1' };

// On four legs. fore/hind: where it stands and how thick it is on the way
// down: [x, y of its joint, [thigh, knee, shank, foot]]; z: half its stance.
export function four(o) {
  const J = [`joint root (0,0,0)`, `joint hip ${P(...o.hip, 0)} parent=root`, `joint chest ${P(...o.chest, 0)} parent=hip`]; let up = 'chest';
  for (const [n, p] of Object.entries(o.spine)) { J.push(`joint ${n} ${P(...p, 0)} parent=${up}`); up = n; } (o.tail ?? []).forEach((p, i) => J.push(`joint tail${i} ${P(p[0], p[1], 0)} parent=${i ? `tail${i - 1}` : 'hip'}`)); J.push(...(o.joints ?? []));
  const [fx, fy, fr] = o.fore, [bx, by, br] = o.hind, z = o.z, lo = o.low ?? 2.4, K = o.knee ?? { el: [-0.06, 0.62], wr: [0.02, 0.32], kn: [0.12, 0.6], hk: [-0.13, 0.34], ft: [-0.07, 0] }, at = (x, y, [a, b]) => [x + a * (y - lo), lo + b * (y - lo)];
  J.push(`joint sh ${P(fx, fy, z)} parent=chest mirror`, `joint el ${P(...at(fx, fy, K.el), z)} parent=sh mirror`, `joint wr ${P(...at(fx, fy, K.wr), z)} parent=el mirror`, `joint pw ${P(fx + 0.5, lo, z)} parent=wr mirror`, `joint th ${P(bx, by, z)} parent=hip mirror`, `joint kn ${P(...at(bx, by, K.kn), z)} parent=th mirror`, `joint hk ${P(...at(bx, by, K.hk), z)} parent=kn mirror`, `joint ft ${P(...at(bx, by, K.ft), z)} parent=hk mirror`);
  const A = o.leg ?? 'a', S = o.sock ?? A, H = o.hoof ?? 'h', m = o.meld ?? 4, toe = o.paws ? `${o.pawArt ?? S} ball (pw,1.4,-0.6,0,${n1(fr[3] * 1.5)},${n1(fr[3] * 0.95)},${n1(fr[3] * 1.25)}) blend=0.8 mirror\n${o.pawArt ?? S} ball (ft,1.4,-0.6,0,${n1(br[3] * 1.5)},${n1(br[3] * 0.95)},${n1(br[3] * 1.25)}) blend=0.8 mirror` : `${H} limb (pw,0,1.2,0,${n1(fr[3] * 1.05)}) (pw,1.2,-1,0,${n1(fr[3] * 1.25)}) blend=0 mirror\n${H} limb (ft,0,1.2,0,${n1(br[3] * 1.05)}) (ft,1.2,-1,0,${n1(br[3] * 1.25)}) blend=0 mirror`;
  const legs = `${A} limb (sh,-1,2,-2,${n1(fr[0] * 0.92)}) (sh,${fr[0]}) (el,${fr[1]}) blend=${m} mirror
    ${A} limb (el,${fr[1]}) (wr,${fr[2]}) blend=1.2 mirror
    ${S} limb (wr,${fr[2]}) (pw,0,1.5,0,${fr[3]}) blend=0.8 mirror
    ${A} limb (th,-1,1,-2,${br[0]}) (th,1.5,${n1(-br[0] * 0.6)},0,${n1(br[0] * 0.86)}) (kn,${br[1]}) blend=${m} mirror
    ${A} limb (kn,${br[1]}) (hk,${br[2]}) blend=1.2 mirror
    ${S} limb (hk,${br[2]}) (ft,0,1.5,0,${br[3]}) blend=0.8 mirror
    ${toe}`;
  const w = { stride: 26, lift: 5, bob: 1, nod: 3, run: 58, ...o.go }, T = o.tail?.length ? `wave [tail0*] amp=(${w.wag ?? 4},0,${w.wag ?? 8}) lag=0.12`.replace('tail0*', (o.tail ?? []).map((_, i) => `tail${i}`).join(',')) : '', neck = Object.keys(o.spine), N = neck[0];
  const anims = `anim NAME idle frames=24 fps=8
  0 rest
  wave [chest] amp=(0.8,0,0) lag=0.1
  wave [${neck.join(',')}] amp=(2,2,0) lag=0.2
  ${T}
  ${o.ears ?? ''}
end
anim NAME walk frames=16 fps=14
  0 rest
  step [pw_l,ft_r,pw_r,ft_l] stride=${w.stride} lift=${w.lift} lag=0.25 duty=0.62
  wave [root] amp=0 move=(0,${w.bob},0) cycles=2
  wave [${neck.join(',')}] amp=(${w.nod},0,0) cycles=2 lag=0.15
  ${T}
end
anim NAME run frames=10 fps=20
  0 rest
  wave [sh_l] amp=(${w.reach ?? 34},0,0)
  wave [sh_r] amp=(${w.reach ?? 34},0,0) phase=0.12
  wave [el_l] amp=(${w.fold ?? 30},0,0) phase=0.3
  wave [el_r] amp=(${w.fold ?? 30},0,0) phase=0.42
  wave [wr_l] amp=(${w.fold ?? 30},0,0) phase=0.34
  wave [wr_r] amp=(${w.fold ?? 30},0,0) phase=0.46
  wave [th_l] amp=(${w.reach ?? 34},0,0) phase=0.5
  wave [th_r] amp=(${w.reach ?? 34},0,0) phase=0.6
  wave [kn_l] amp=(${n1((w.fold ?? 30) * 0.7)},0,0) phase=0.8
  wave [kn_r] amp=(${n1((w.fold ?? 30) * 0.7)},0,0) phase=0.9
  wave [hk_l] amp=(${n1((w.fold ?? 30) * 0.8)},0,0) phase=0.3
  wave [hk_r] amp=(${n1((w.fold ?? 30) * 0.8)},0,0) phase=0.4
  wave [root] amp=(${w.rock ?? 4},0,0) move=(0,${w.bob * 2.4},0)
  wave [chest] amp=(${w.flex ?? 5},0,0) phase=0.25
  wave [${neck.join(',')}] amp=(${w.nod * 1.4},0,0) lag=0.15 phase=0.4
  ${T}
end
${o.graze ? `pose NAME down ${N}=${o.graze[0]} ${neck[1]}=${o.graze[1]}
anim NAME graze frames=32 fps=8
  0 rest
  6 down hold=20
  31 rest
  wave [${neck.at(-1)}] amp=(4,0,0) cycles=5
  ${T}
end` : ''}
pose NAME cock hip.move=(${-(o.back ?? 6)},${-(o.sink ?? 4)},0) chest=${o.rear ?? -4} ${N}=${o.draw?.[0] ?? 16} ${neck[1]}=${o.draw?.[1] ?? -10}
pose NAME hit hip.move=(${o.spring ?? 12},0,0) chest=${o.dip ?? -6} ${N}=${o.bite?.[0] ?? -20} ${neck[1]}=${o.bite?.[1] ?? 14}
anim NAME windup frames=8 fps=14 mode=once
  0 rest
  7 cock
end
anim NAME attack frames=8 fps=18 mode=once
  0 cock
  2 hit hold=2 ease=in
  7 rest
end`.replace(/\n\s*\n/g, '\n');
  return { name: o.name, mats: o.mats, ...SCALE, ...o.scale, text: [...J, 'part body', ...lines(o.body), 'part legs', ...lines(legs), ...(o.tailArt ? ['part tail', ...lines(o.tailArt)] : []), 'part head', ...lines(o.head)].join('\n'), anims };
}
const EYE = (x, y, z, r = 1.5, j = 'head') => `e ball (${j},${x},${y},${z},${r}) blend=0 mirror\nw ball (${j},${n1(x + r * 0.5)},${n1(y + r * 0.6)},${n1(z + r * 0.62)},${n1(r * 0.42)}) blend=0 mirror`;
const M = { e: '#1c1418', w: '#fff8ec!', h: '#3a2c28' };
export const WILD = [
  four({ name: 'cow', mats: { ...M, a: '#e8dccb', b: '#5a3a2c', p: '#f0c8b4', m: '#7c5038', c: '#e8dcb8', t: '#5a3a2d' }, z: 11, hip: [-42, 66], chest: [30, 66], spine: { neck: [48, 74], head: [66, 76] }, fore: [34, 52, [13, 6.4, 5, 4.6]], hind: [-40, 58, [16, 8, 5.4, 5]], sock: 'a', meld: 6,
    body: `a limb (hip,-6,2,0,17) (hip,14,-3,0,20) (chest,-14,-4,0,21) (chest,4,-1,0,18) blend=8
      b ball (hip,2,2,10,16,14,13) blend=0.6
      b ball (hip,32,5,-10,14,11,14) blend=0.6
      b ball (chest,-6,3,10,10,13,14) blend=0.6
      b ball (hip,-8,2,-10,12,13,12) blend=0.6
      a limb (hip,-10,12,0,7) (hip,20,15,0,6) (chest,0,14,0,7) blend=6
      p ball (hip,8,-24,0,9,7,8) blend=2
      p limb (hip,6,-29,3,1.6) (hip,6,-33,3,1.2) mirror`,
    tail: [[-62, 72], [-66, 52], [-65, 36]], tailArt: `a limb (tail0,-2,0,0,2.4) (tail1,1.8) (tail2,1.6) blend=1\nt ball (tail2,0,-4,0,3,6,3) ragged=1`,
    head: `a limb (chest,8,2,0,15) (neck,11) (head,-6,0,0,9) blend=6
      a ball (head,0,0,0,9.5,9.5,8.5) blend=3
      b ball (head,0,4,0,10,7,9) blend=1
      a limb (head,4,-1,0,7.4) (head,16,-7,0,6.4) blend=3
      p ball (head,20,-8,0,6,6,7) blend=1.5
      h ball (head,25,-6,2.8,1,1.5,1.2) blend=0 mirror
      h line (head,25,-11,2) (head,18,-12.4,6) w=1
      b limb (head,-4,4,8,3) (head,-7,3,16,3.6) (head,-7,1,21,1.6) blend=0.6 mirror
      p ball (head,-5,2.6,15,1.2,2.4,4) blend=0 mirror
      c limb (head,-3,9,5,2.4) (head,-2,12,12,2) (head,1,18,14,0.9) blend=0 mirror
      ${EYE(6, 2.6, 7.6, 1.9)}`, graze: [-46, -20], go: { stride: 34, run: 70, nod: 2.4, lift: 5 }, draw: [-14, -16], bite: [10, 16] }),
  four({ name: 'pig', mats: { ...M, a: '#e8a494', b: '#d88c80', p: '#f4beac', n: '#cf7a72', h: '#6a4640' }, z: 8, hip: [-20, 29], chest: [16, 29], spine: { neck: [27, 31], head: [37, 32] }, fore: [17, 22, [8, 4.4, 3.5, 3.4]], hind: [-21, 24, [10.5, 5, 3.6, 3.4]], meld: 5, low: 2,
    body: `a limb (hip,-2,1,0,13) (hip,14,-1,0,15.4) (chest,-4,0,0,15) (chest,4,1,0,13) blend=6
      p ball (0,18,0,20,6,10) blend=3
      b limb (hip,-6,12,0,4) (hip,16,14.6,0,4) (chest,2,13,0,4) blend=3`,
    tail: [[-34, 34], [-38, 37], [-39, 33]], tailArt: `b limb (tail0,1.5) (tail1,1.4) (-41,34,2,1.3) (tail2,1.1) (-37,34,-2,0.8) blend=0.8`,
    head: `a limb (chest,8,1,0,12) (neck,11.4) (head,9.6) blend=5
      a limb (head,2,-1,0,8.4) (head,9,-3.4,0,5.4) blend=3
      b disc (head,15,-3.6,0,4.8,1.4) axis=x blend=0.6
      n ball (head,16.6,-3.4,1.9,0.8,1.5,1) blend=0 mirror
      b panel (head,1,10,7) shape=[(-4,-3),(4,-3),(5,3),(1.5,7),(-2,4)] face=side thick=1.6 tilt=(-26,18,24) mirror
      b limb (head,-1,7,5.6,3) (head,3,11.6,8.6,2.8) (head,8,9.6,9.6,1.2) blend=0.6 mirror
      n line (head,13,-7.6,3) (head,6,-8.4,6.4) w=1
      ${EYE(7, 2.4, 6.4, 1.4)}`, graze: [-22, -26], go: { stride: 17, run: 36, nod: 2.6, lift: 3.4, bob: 0.8 }, back: 4, sink: 2 }),
  four({ name: 'sheep', mats: { ...M, a: '#4a3c38', b: '#efe6d2', p: '#fbf6e8', s: '#c8b8a0' }, z: 6.6, hip: [-17, 34], chest: [14, 34], spine: { neck: [25, 40], head: [33, 45] }, fore: [14, 26, [6.4, 3.2, 2.7, 2.6]], hind: [-17, 27, [7, 3.6, 2.8, 2.6]], meld: 3,
    body: `b limb (hip,-2,1,0,14) (hip,14,0,0,16) (chest,-2,0,0,15) blend=5
      b coat on=b len=3.4 w=6 step=6 lift=2.4 dir=(-0.3,-1,0)
      p ball (hip,-6,10,4,7,6,6) (hip,8,13,-3,7,5,7) (chest,-6,13,4,7,5,6) (chest,4,10,-4,6,6,6) blend=2 ragged=0.6`,
    tail: [[-33, 36], [-37, 30]], tailArt: `b limb (tail0,4) (tail1,3) blend=1 ragged=0.6`,
    head: `b limb (chest,6,2,0,12) (neck,9.4) (head,-5,0,0,7) blend=4 ragged=0.6
      a limb (head,0,0,0,6) (head,8,-4,0,4.4) (head,11,-5.4,0,3.6) blend=2.5
      b ball (head,-2,6,0,6.4,4.6,6) blend=1 ragged=0.8
      a limb (head,-1,2,5,2.2) (head,-3,0,11,2.4) (head,-3,-2,14.6,1) blend=0.6 mirror
      s ball (head,14,-5,1.6,0.6,0.9,0.7) blend=0 mirror
      ${EYE(4.6, 1.6, 4.9, 1.4)}`, graze: [-52, -24], go: { stride: 17, run: 40, nod: 2.6, lift: 4, bob: 1 }, draw: [-20, -20], bite: [8, 20] }),
  four({ name: 'wolf', mats: { ...M, a: '#6e6e7a', b: '#4c4c5a', p: '#b4b2b4', e: '#f0c840!', w: '#f8f4e8', k: '#1c181e', m: '#565664', r: '#7a2c30' }, z: 5.4, hip: [-20, 40], chest: [14, 40], spine: { neck: [25, 47], head: [34, 52], }, joints: ['joint jaw (37,48,0) parent=head'], fore: [15, 33, [7.4, 3.6, 2.7, 2.5]], hind: [-20, 36, [8.6, 4.4, 2.6, 2.5]], paws: true, meld: 4,
    body: `a limb (hip,-1,0,0,8.4) (hip,14,0,0,9) (chest,-4,-1,0,11.4) (chest,3,-1,0,10.6) blend=5
      b limb (hip,-4,7,0,4) (hip,16,8,0,4.6) (chest,0,9.4,0,5.4) blend=3
      p limb (hip,10,-6,0,4.6) (chest,2,-9,0,5.6) blend=3
      m coat on=b len=5 w=3 step=4 lift=1.6 dir=(-1,-0.2,0)`,
    tail: [[-29, 41], [-38, 34], [-45, 25], [-48, 17]], tailArt: `b limb (tail0,3) (tail1,4.4) (tail2,4.4) (tail3,2) blend=2 ragged=0.7\nk ball (tail3,-0.6,-1,0,2.2) ragged=0.8`,
    head: `a limb (chest,5,2,0,10.6) (neck,8.8) (head,-3,0,0,6.8) blend=4 ragged=0.8
      p limb (chest,10,-3,0,6) (neck,3,-6,0,5) blend=2 ragged=0.8
      m limb (chest,2,9,0,5) (neck,-2,7,0,5) (head,-5,5,0,3.4) blend=2 ragged=1.2
      a ball (head,0,0,0,7,6.4,6.4) blend=2
      p limb (head,1,-3.6,4,3.2) (head,-3,-5,5,2.4) blend=1 ragged=0.6 mirror
      a limb (head,5,-0.6,0,4) (head,15,-2.4,0,2.6) blend=2
      p limb (head,6,-2.4,1.4,2.6) (head,14,-3.4,1,1.9) blend=1 mirror
      k ball (head,18,-1.4,0,1.7,1.5,1.7) blend=0
      p limb (jaw,-1,-1,0,2.4) (jaw,8,-1.6,0,1.5) blend=0.6
      r limb (jaw,0,0.8,0,1.4) (jaw,7,0.2,0,1) blend=0
      w spikes (head,14,-4.4,1.7,1.5) (head,11,-4.4,2.2,1.2) mirror
      a limb (head,-3,4.6,3.6,2.6) (head,-4,11,4.6,0.7) blend=0.8 mirror
      k limb (head,-2,5.4,4.2,1.3) (head,-3.2,9,4.8,0.4) blend=0 mirror
      e ball (head,5.8,2,3.9,1.2) blend=0 mirror
      k ball (head,6.7,2.1,4.5,0.55) blend=0 mirror`, go: { stride: 26, run: 62, nod: 2, lift: 5, wag: 5, rock: 6, flex: 9 }, draw: [-6, -8], bite: [-6, 14], spring: 16, sink: 7 }),
  four({ name: 'boar', mats: { ...M, a: '#6e4e3a', b: '#3e2c28', p: '#8a6850', n: '#7c5650', t: '#f2e8cc', h: '#2a2022' }, z: 7, hip: [-22, 32], chest: [14, 34], spine: { neck: [26, 33], head: [36, 29] }, fore: [15, 26, [9.4, 4, 3, 2.8]], hind: [-23, 26, [9.4, 4.4, 3, 2.8]], meld: 5, low: 2,
    body: `a limb (hip,-1,0,0,11.6) (hip,14,1,0,13.6) (chest,-4,2,0,16) (chest,4,1,0,14) blend=6
      b limb (hip,-6,10,0,3.6) (hip,14,14,0,4.4) (chest,-2,17,0,5) (chest,8,14,0,4.6) blend=2 ragged=1.6
      b coat on=a len=4 w=2 step=5 lift=0.8 dir=(-1,-0.4,0)`,
    tail: [[-34, 35], [-38, 28], [-39, 21]], tailArt: `a limb (tail0,1.5) (tail1,1.2) (tail2,1) blend=1\nb ball (tail2,0,-1.6,0,1.8,3,1.8) ragged=1`,
    head: `a limb (chest,8,0,0,13.4) (neck,11.4) (head,8.4) blend=5
      b limb (chest,10,13,0,4) (neck,2,10.6,0,3.8) (head,-2,7.4,0,2.8) blend=1.5 ragged=1.4
      a limb (head,3,-1,0,7) (head,13,-6,0,4.4) blend=3
      n disc (head,19,-8,0,3.9,1.3) axis=x blend=0.6
      h ball (head,20.4,-7.8,1.6,0.7,1.1,0.8) blend=0 mirror
      t limb (head,12,-9,4,1.6) (head,15,-7,6.4,1.4) (head,15.6,-1.6,7.2,0.5) blend=0 mirror
      a limb (head,-3,6,5,3) (head,-5,12,8,1) blend=0.8 mirror
      b limb (head,-2.4,7,5.8,1.5) (head,-4.2,10.6,8,0.5) blend=0 mirror
      ${EYE(5, 2.2, 5.9, 1.2)}`, go: { stride: 19, run: 46, nod: 2.4, lift: 3.6, bob: 1 }, draw: [-14, -10], bite: [6, 26], spring: 14 }),
  four({ name: 'deer', mats: { ...M, a: '#a8703e', b: '#8a5630', p: '#ecdcbc', c: '#d8c29a', h: '#2e2220', n: '#3a2a28' }, z: 5.4, hip: [-24, 60], chest: [16, 60], spine: { neck: [30, 76], head: [38, 90] }, fore: [17, 50, [7.6, 3.4, 2.3, 2.1]], hind: [-24, 55, [10, 4.4, 2.5, 2.2]], meld: 5,
    body: `a limb (hip,-1,0,0,10) (hip,16,-1,0,10.6) (chest,-4,-1,0,11.6) (chest,3,0,0,10.4) blend=6
      b limb (hip,-4,8,0,3.6) (hip,18,9,0,3.6) (chest,2,9,0,3.8) blend=3
      p limb (hip,8,-8,0,4.4) (chest,-4,-9,0,4.4) blend=3
      p ball (hip,-9,0,0,4,6,6) blend=1.5`,
    tail: [[-34, 64], [-39, 58]], tailArt: `b limb (tail0,2.4) (tail1,1.8) blend=1\np limb (tail0,-0.4,-2,0,1.8) (tail1,0.6,-1.6,0,1.4) blend=0.5`,
    head: `a limb (chest,6,3,0,9.4) (neck,-1,-2,0,6.4) (head,-2,-3,0,5) blend=4
      p limb (chest,12,-2,0,4) (neck,4,-4,0,3) blend=2
      a ball (head,0,0,0,6,5.6,5) blend=2
      a limb (head,4,-1,0,4.4) (head,13,-4.4,0,2.9) blend=2
      p limb (head,8,-4.4,0,2.6) (head,13,-6,0,2.1) blend=1
      n ball (head,15.4,-3.8,0,1.6,1.5,1.9) blend=0
      a limb (head,-3,3,3.6,2) (head,-6,6,9,2.6) (head,-8,7,13,0.8) blend=0.6 mirror
      p ball (head,-5.4,5.6,8.6,0.9,1.7,2.6) blend=0 mirror
      c limb (head,-1,5,2.6,1.5) (head,-5,14,7,1.5) (head,-4,24,12,1.3) (head,2,32,13,0.6) blend=0 mirror
      c limb (head,-2,8,4,1.2) (head,5,13,6,0.5) blend=0 mirror
      c limb (head,-5,16,8,1.2) (head,2,22,8,0.5) blend=0 mirror
      c limb (head,-4,24,12,1.1) (head,-9,30,14,0.5) blend=0 mirror
      ${EYE(4.6, 1.6, 4.3, 1.5)}`, graze: [-72, -42], go: { stride: 28, run: 70, nod: 2.4, lift: 6, bob: 1, rock: 7, flex: 6 }, draw: [-24, -26], bite: [-30, -18] }),
  four({ name: 'horse', mats: { ...M, a: '#8a5232', b: '#6e3e26', p: '#a86c48', m: '#2a2022', n: '#5a3a30', h: '#2a2220', s: '#7a4428' }, z: 8, hip: [-34, 82], chest: [24, 80], spine: { neck: [44, 98], head: [58, 118] }, fore: [27, 64, [11, 5, 3.6, 3.4]], hind: [-34, 74, [15, 6.4, 3.9, 3.5]], leg: 'a', sock: 's', meld: 7,
    body: `a limb (hip,-2,1,0,16) (hip,20,-2,0,16) (chest,-10,-2,0,17.6) (chest,4,-1,0,15.6) blend=8
      b limb (hip,-6,13,0,5) (hip,24,12,0,4.6) (chest,-2,13,0,5) blend=5`,
    tail: [[-51, 86], [-59, 72], [-60, 50], [-58, 34]], tailArt: `m limb (tail0,3) (tail1,4.6) (tail2,5.4) (tail3,2.4) blend=2 ragged=1.2`,
    head: `a limb (chest,6,4,0,14.4) (neck,-2,0,0,10.6) (head,-5,-3,0,7.6) blend=6
      a ball (head,-1,-1,0,8,8.4,6) blend=3
      a limb (head,3,-3,0,6.4) (head,15,-11.6,0,4.8) blend=3
      n limb (head,14,-11,0,4.8) (head,17.4,-14,0,4.7) blend=1.5
      h ball (head,21,-12,2.6,0.8,1.4,1) blend=0 mirror
      h line (head,20,-17,2.4) (head,14,-16,4.6) w=1
      m limb (head,-4,9,0,3) (neck,-10,8,0,4.4) (chest,0,20,0,3.4) blend=2 ragged=1.8
      m limb (head,-2,8,0,2.6) (head,6,5,0,2.4) (head,9,0,0,1.2) blend=1 ragged=1
      a limb (head,-3,6,3.4,2.2) (head,-2,14,4.4,0.7) blend=0.6 mirror
      n limb (head,-2,7.6,4,1.1) (head,-1.6,11.6,4.7,0.4) blend=0 mirror
      ${EYE(6, 0, 5.6, 1.7)}`, graze: [-70, -34], go: { stride: 40, run: 96, nod: 2.2, lift: 7, bob: 1.4, rock: 5, flex: 5 }, draw: [14, -10], bite: [-14, 6] }),
  four({ name: 'tiger', mats: { ...M, a: '#d88a3c', b: '#3a2826', p: '#f4e8d0', e: '#e8d040!', k: '#2a1c1e', t: '#d8887c' }, z: 6.6, hip: [-28, 41], chest: [18, 41], spine: { neck: [30, 47], head: [41, 50] }, fore: [19, 34, [9.4, 4.8, 4, 3.8]], hind: [-28, 37, [11, 5.4, 3.8, 3.6]], paws: true, meld: 5,
    body: `a limb (hip,-1,0,0,10.4) (hip,18,-1,0,11.4) (chest,-4,0,0,12.6) (chest,4,0,0,11.8) blend=6
      p limb (hip,12,-8,0,5) (chest,2,-9,0,6) blend=3
      ${[-10, 1, 11, 21].map((x, i) => `b limb (hip,${x},10.8,0,1.3) (hip,${x - 1.4},6,9.6,1.6) (hip,${x + 0.6},-2,${i % 2 ? 11.4 : 11},0.7) blend=0 mirror`).join('\n')}
      ${[-14, -5, 4].map((x) => `b limb (chest,${x},12.6,0,1.3) (chest,${x - 1.2},7,10.6,1.6) (chest,${x + 1},-2,12.4,0.8) blend=0 mirror`).join('\n')}
      b limb (th,-6,2,9,1.2) (th,3,0,9.6,1) blend=0 mirror
      b limb (sh,-6,-1,8,1.1) (sh,3,-2,8.4,0.9) blend=0 mirror`,
    tail: [[-40, 42], [-52, 34], [-60, 25], [-70, 24]], tailArt: `a limb (tail0,3) (tail1,2.8) (tail2,2.7) (tail3,2.3) blend=1.4\nb ball (tail1,0,0,0,2,3.3,3.3) blend=0\nb ball (tail2,0,0,0,2,3.1,3.1) blend=0\nb ball (tail3,0,0,0,2.8) blend=0.6`,
    head: `a limb (chest,6,3,0,11.4) (neck,9.6) (head,-3,0,0,8) blend=4
      a ball (head,1,0,0,8.4,8,8.6) blend=2
      p ball (head,2,-4,5.4,4.6,4.4,3.4) ragged=0.8 blend=1 mirror
      p limb (head,7,-2.4,2.2,3.4) (head,10.4,-3.4,1.6,2.6) blend=0.8 mirror
      a limb (head,6,2,0,3.2) (head,11,-0.6,0,2.2) blend=1
      t ball (head,13,-0.8,0,1.3,1.1,1.9) blend=0
      p ball (head,8.4,-6.4,0,3,1.7,3) blend=0.6
      a ball (head,-2,7.4,5.6,1.7,3,2.8) blend=0.6 mirror
      k ball (head,-0.8,7.2,5.8,1,1.9,1.7) blend=0 mirror
      b limb (head,4,6.6,1.4,0.7) (head,-2,8.2,1.8,0.7) blend=0 mirror
      b limb (head,1,3,8.2,0.8) (head,-1,-1,9,0.7) blend=0 mirror
      e ball (head,7.6,2.4,3.8,1.3) blend=0 mirror
      k ball (head,8.6,2.5,4.3,0.6) blend=0 mirror`, go: { stride: 28, run: 60, nod: 2, lift: 5, wag: 7, rock: 6, flex: 9 }, draw: [-8, -6], bite: [-4, 12], spring: 18, sink: 9 }),
  four({ name: 'bear', mats: { ...M, a: '#6a4a34', b: '#4c3426', p: '#a8845c', n: '#241a1c', h: '#d8ccb0' }, z: 9.4, hip: [-30, 46], chest: [20, 48], spine: { neck: [36, 50], head: [49, 48] }, fore: [21, 38, [13, 7.6, 6.2, 5.6]], hind: [-30, 38, [14.6, 8, 6, 5.6]], paws: true, meld: 7,
    body: `a limb (hip,-3,1,0,16.4) (hip,18,-1,0,18) (chest,-4,0,0,18.6) (chest,4,2,0,17) blend=9
      a ball (chest,2,13,0,12,8,10) blend=5
      b coat on=a len=4 w=3 step=6 lift=0.7 dir=(-1,-0.5,0)`,
    tail: [[-47, 50], [-51, 47]], tailArt: `a limb (tail0,3.6) (tail1,2.8) blend=1 ragged=0.6`,
    head: `a limb (chest,8,2,0,16) (neck,13) (head,-4,0,0,10) blend=6
      a ball (head,0,0,0,10.4,10,10.4) blend=3 ragged=0.6
      p limb (head,8,-3,0,5.6) (head,16,-4.6,0,4.4) blend=2.4
      n ball (head,20,-2.6,0,2.2,1.9,2.6) blend=0
      n line (head,19.6,-7,1) (head,12,-8,5) w=1
      a ball (head,-3,9.4,8,2.6,4,3.8) blend=0.8 mirror
      b ball (head,-1.8,9.2,8.2,1.4,2.3,2.2) blend=0 mirror
      ${EYE(7.4, 2.8, 5.8, 1.4)}`, go: { stride: 28, run: 50, nod: 2.6, lift: 5, bob: 1.4, rock: 5, flex: 6 }, draw: [12, -8], bite: [-12, 10], spring: 14 }),
  four({ name: 'badger', mats: { ...M, a: '#8a8680', b: '#2c282a', p: '#f2ece0', h: '#e8dcc0' }, z: 5, hip: [-12, 14], chest: [8, 14], spine: { neck: [16, 15], head: [23, 14] }, fore: [9, 11, [5.6, 3.4, 2.8, 2.6]], hind: [-13, 11.6, [6, 3.6, 2.8, 2.6]], leg: 'b', paws: true, pawArt: 'b', meld: 3, low: 1.6,
    body: `a limb (hip,-1,0.6,0,8) (hip,10,1,0,8.8) (chest,0,0,0,7.6) blend=5
      b limb (hip,0,-5,0,5) (chest,0,-5,0,4.8) blend=2
      p coat on=a len=3.4 w=1.6 step=4 lift=0.5 dir=(-1,-0.4,0)`,
    tail: [[-21, 14], [-26, 11]], tailArt: `a limb (tail0,2.8) (tail1,1.8) blend=1 ragged=0.8`,
    head: `p limb (chest,4,1,0,7) (neck,6) (head,-1,0,0,5) blend=3
      p limb (head,2,0,0,4.4) (head,9,-2.4,0,2.4) blend=2
      b limb (head,-5,2,4.4,1.8) (head,2,2,3.6,1.6) (head,7,-1,2.2,1.1) blend=0.4 mirror
      b ball (head,11.4,-2,0,1.4,1.2,1.5) blend=0
      b ball (head,-3,4.6,4.6,1.3,1.8,1.8) blend=0 mirror
      w ball (head,3.6,2.4,3.8,0.6) blend=0 mirror`, go: { stride: 9, run: 18, nod: 2.6, lift: 2.4, bob: 0.8 }, back: 3, sink: 1, spring: 8 }),
];

// ---- the lesser and the stranger: each with joints of its own
export const made = (o) => ({ name: o.name, mats: { ...M, ...o.mats }, ...SCALE, ...o.scale, text: [...lines(o.joints).map((l) => `joint ${l}`), 'part body', ...lines(o.body)].join('\n'), anims: o.anims.trim() });
export const GO = (idle, walk, more = {}) => `anim NAME idle frames=${more.i ?? 20} fps=8
  0 rest
  ${idle}
end
anim NAME walk frames=${more.w ?? 12} fps=${more.f ?? 14}
  0 rest
  ${walk}
end
pose NAME cock ${more.cock}
pose NAME hit ${more.hit}
anim NAME windup frames=8 fps=14 mode=once
  0 rest
  7 cock
end
anim NAME attack frames=8 fps=18 mode=once
  0 cock
  2 hit hold=2 ease=in
  7 rest
end`;
// A bird on its legs: [hip height, body, legs, neck].
const bird = (o) => made({ name: o.name, mats: { a: '#f0ead8', b: '#d8cbb0', r: '#d0362c', y: '#e0a03c', ...o.mats }, scale: { density: 58.5, ...o.scale }, joints: `root (0,0,0)\nhip (0,${o.hip},0) parent=root\nneck (${o.neck[0]},0) parent=hip\nhead (${o.neck[1]},0) parent=neck\ntail (${-o.len},${o.hip + o.up},0) parent=hip\nth (0,${o.hip - 2},${o.z}) parent=hip mirror\nkn (${-o.hip * 0.1},${n1(o.hip * 0.42)},${o.z}) parent=th mirror\nft (0.6,1,${o.z}) parent=kn mirror\nwg (1,${o.hip + 2},${o.w}) parent=hip mirror\nwt (${n1(-o.len * 0.8)},${o.hip + 1},${n1(o.w * 1.05)}) parent=wg mirror`,
  body: `${o.body}
    a limb (th,0,0,-1,${n1(o.w * 0.5)}) (kn,1.1) blend=1 mirror
    y limb (kn,0,1,0,${o.leg}) (ft,${o.leg}) blend=0 mirror
    y limb (ft,-1.6,-0.4,0,${n1(o.leg * 0.8)}) (ft,3.2,-0.5,0,${n1(o.leg * 0.7)}) blend=0 mirror
    y limb (ft,0,-0.4,0,${n1(o.leg * 0.8)}) (ft,2.4,-0.5,2,${n1(o.leg * 0.6)}) blend=0 mirror
    y limb (ft,0,-0.4,0,${n1(o.leg * 0.8)}) (ft,2.4,-0.5,-2,${n1(o.leg * 0.6)}) blend=0 mirror`,
  anims: GO(`wave [neck,head] amp=(5,4,0) lag=0.2\n  wave [tail] amp=(4,0,0) phase=0.4`, `step [ft_l,ft_r] stride=${o.stride} lift=${o.lift} lag=0.5 duty=0.6\n  wave [neck] amp=(9,0,0) cycles=2\n  wave [head] amp=(-8,0,0) cycles=2\n  wave [wg] amp=(3,3,0) cycles=2`, { cock: 'neck=20 head=-10 hip.move=(-2,-1,0)', hit: 'neck=-46 head=18 hip.move=(3,0,0)', w: 10, f: 16 }) + `
pose NAME peck neck=${o.peck?.[0] ?? -88} head=${o.peck?.[1] ?? -20}
anim NAME graze frames=24 fps=10
  0 rest
  4 peck
  6 rest
  8 peck hold=3
  13 rest
end
anim NAME run frames=8 fps=20
  0 rest
  step [ft_l,ft_r] stride=${n1(o.stride * 1.15)} lift=${n1(o.lift * 1.5)} lag=0.5 duty=0.45
  wave [wg] amp=(0,34,0) cycles=2
end` });
const wing = (c, w) => `${c} limb (wg,0,0,0,${w}) (wg,-3,-1,0.4,${n1(w * 0.95)}) (wt,${n1(w * 0.36)}) blend=0.6 mirror`;
export const LESSER = [
  bird({ name: 'chicken', hip: 9, neck: ['5,16', '7,20.6'], len: 9, up: 5, z: 2.6, w: 5, leg: 0.8, stride: 7, lift: 2,
    body: `a limb (hip,-3,2,0,5.6) (hip,2.6,1.6,0,6) blend=3
      a limb (hip,4,3,0,5) (neck,3.6) (head,3) blend=2.4
      b coat on=a len=2 w=2.4 step=3 lift=0.5 dir=(-1,-0.5,0)
      b limb (hip,-6,4,0,3.4) (tail,0,2,0,2.6) (tail,-1.6,6,0,1.2) blend=1 ragged=0.8
      ${wing('b', 3.4)}
      y limb (head,2.4,-0.2,0,1.2) (head,5.4,-0.9,0,0.4) blend=0
      r ball (head,0.4,3.2,0,2.6,1.5,0.7) ragged=0.8 blend=0
      r ball (head,2.4,-3,0,0.9,1.7,1) blend=0
      e ball (head,1.5,0.8,2.4,0.75) blend=0 mirror` }),
  bird({ name: 'crow', mats: { a: '#2c2a38', b: '#1c1a26', y: '#3a3640', w: '#d8e0f0!' }, hip: 9, neck: ['6,13', '9.4,16'], len: 13, up: 0, z: 2.2, w: 4.4, leg: 0.7, stride: 6, lift: 2,
    body: `a limb (hip,-4,1,0,4.4) (hip,3,1.4,0,5) (neck,3.6) (head,3.2) blend=2.6
      b limb (hip,-8,0.6,0,2.6) (tail,0,-0.6,0,1.6) (tail,-4,-1,0,1.4) blend=1
      ${wing('b', 2.9)}
      y limb (head,2.4,0,0,1.5) (head,8,-1,0,0.5) blend=0
      w ball (head,1.6,0.9,2.5,0.6) blend=0 mirror`, peck: [-80, -20] }),
  bird({ name: 'gull', mats: { a: '#f2f0ea', b: '#9aa4b0', y: '#e8b040', k: '#2a2a34' }, hip: 10, neck: ['6,15', '9,19'], len: 13, up: 1, z: 2.3, w: 4.6, leg: 0.7, stride: 7, lift: 2,
    body: `a limb (hip,-4,1,0,4.6) (hip,3,1.4,0,5.2) (neck,3.4) (head,3.2) blend=2.6
      a limb (hip,-8,0.6,0,2.4) (tail,-1,0,0,1.6) blend=1
      ${wing('b', 3)}
      k ball (wt,-0.6,0,0.3,2,1.2,0.8) blend=0 mirror
      y limb (head,2.4,-0.2,0,1.3) (head,7,-1.2,0,0.5) blend=0
      e ball (head,1.6,0.8,2.5,0.65) blend=0 mirror`, peck: [-80, -20] }),
  bird({ name: 'crane', mats: { a: '#f4f2ec', b: '#d4d6de', y: '#6a5a50', k: '#26262e' }, hip: 40, neck: ['13,58', '16,73'], len: 16, up: -2, z: 3.4, w: 6.6, leg: 1.1, stride: 26, lift: 7,
    body: `a limb (hip,-6,1,0,6.4) (hip,4,2,0,7.4) blend=4
      a limb (hip,7,4,0,4.6) (neck,-3,-6,0,2.8) (neck,2.3) (head,-1,-2,0,2.2) blend=2
      a ball (head,0,0,0,3.2,2.9,2.8) blend=1
      k limb (hip,-10,3,0,4) (tail,2.8) (tail,-4,-7,0,1.2) blend=1 ragged=1
      ${wing('b', 4.4)}
      y limb (head,2.4,-0.4,0,1.3) (head,13,-3.4,0,0.5) blend=0
      r ball (head,0,2.4,0,2.2,1,1.8) blend=0
      e ball (head,1.5,0.5,2.3,0.6) blend=0 mirror`, peck: [-96, -40] }),
  made({ name: 'rabbit', mats: { a: '#a88560', b: '#8a6a4a', p: '#efe4d0', t: '#e0a496' }, joints: `root (0,0,0)\nhip (-6,8,0) parent=root\nchest (4,8,0) parent=hip\nhead (9,14,0) parent=chest\near (7,18,1.6) parent=head mirror\ntip (3,27,2.6) parent=ear mirror\nth (-6,8,3.4) parent=hip mirror\nkn (-3,5,4) parent=th mirror\nft (-6,1.4,4) parent=kn mirror\npw (6,1.4,2.4) parent=chest mirror`,
    body: `a limb (hip,-0.6,0.6,0,7) (chest,0,0,0,5.6) blend=4
      p ball (hip,-7.4,2,0,2.8) ragged=0.6 blend=0.6
      a limb (chest,2,2,0,4.6) (head,-1,0,0,4) blend=2
      a limb (head,0,0,0,4) (head,3.6,-1.2,0,2.6) blend=1.4
      p ball (chest,2,-3,0,3.4,3,3) blend=1.4
      a limb (ear,1.7) (ear,-2,5,0.4,1.9) (tip,0.8) blend=0.6 mirror
      t limb (ear,0.6,1,0.6,0.8) (ear,-1.4,5,1.1,1) (tip,0.7,-1.6,0.4,0.4) blend=0 mirror
      a ball (th,0,-0.6,0.6,5.2,5,3) blend=1.4 mirror
      a limb (kn,2.6) (ft,-1,0.4,0,1.8) (ft,4,-0.2,0,1.5) blend=1 mirror
      a limb (chest,2,-1,2.2,2.2) (pw,0,0,0,1.4) (pw,1.4,-0.4,0,1.3) blend=1 mirror
      t ball (head,6.2,-0.9,0,0.7) blend=0
      e ball (head,1.8,1,3,1.2) blend=0 mirror
      w ball (head,2.4,1.6,3.8,0.45) blend=0 mirror`,
    anims: GO(`wave [chest] amp=(1.4,0,0)\n  wave [head] amp=(3,3,0) lag=0.3 cycles=2\n  wave [ear] amp=(5,3,0) lag=0.2`, `wave [root] amp=(8,0,0) move=(0,5,0)\n  wave [chest] amp=(9,0,0) phase=0.2\n  wave [th] amp=(34,0,0) phase=0.45\n  wave [kn] amp=(26,0,0) phase=0.6\n  wave [pw] amp=(30,0,0) phase=0.05\n  wave [ear] amp=(16,0,0) phase=0.4`, { cock: 'chest=-6 head=-10', hit: 'chest=8 head=6', w: 8, f: 14 }) }),
  made({ name: 'rat', mats: { a: '#6a5a50', b: '#4e423c', p: '#c89a8c', w: '#f0e4c0', e: '#e85038!' }, scale: { density: 58.5 }, joints: `root (0,0,0)\nhip (-9,9,0) parent=root\nchest (6,8.4,0) parent=hip\nhead (15,10,0) parent=chest\ntail1 (-18,7,0) parent=hip\ntail2 (-27,4,1) parent=tail1\ntail3 (-36,3,-1) parent=tail2\nth (-8,7,4.4) parent=hip mirror\nft (-6,1.2,5) parent=th mirror\nsh (7,6,3.6) parent=chest mirror\npw (9,1.2,4) parent=sh mirror`,
    body: `a limb (hip,-1,0,0,7.4) (hip,8,0.6,0,7.4) (chest,1,0,0,5.6) blend=4
      b coat on=a len=2.6 w=2 step=4 lift=0.5 dir=(-1,-0.4,0)
      a limb (chest,4,1,0,4.8) (head,0,0,0,4.2) (head,7,-2,0,2) blend=2
      p ball (head,9,-2.2,0,1) blend=0
      p ball (head,-2,4,3.2,1.2,2.6,2.2) blend=0 mirror
      w limb (head,6.6,-3.4,0.6,0.6) (head,6.4,-5.4,0.6,0.5) blend=0 mirror
      e ball (head,3,1,2.8,1) blend=0 mirror
      p limb (hip,-7,-1,0,1.9) (tail1,1.6) (tail2,1.2) (tail3,0.6) blend=1
      a limb (th,3.8) (ft,-2,1.4,0,1.6) blend=1 mirror
      p limb (ft,-1,0,0,1.1) (ft,3,-0.3,0,0.9) blend=0 mirror
      a limb (sh,2.8) (pw,0,1,0,1.3) blend=1 mirror
      p limb (pw,0,0,0,1) (pw,2.6,-0.3,0,0.8) blend=0 mirror`,
    anims: GO(`wave [head] amp=(4,5,0) cycles=2\n  wave [tail1,tail2,tail3] amp=(0,0,9) lag=0.15`, `wave [root] amp=(3,0,0) move=(0,1,0) cycles=2\n  wave [th_l,pw_r] amp=(28,0,0)\n  wave [th_r,sh_l] amp=(28,0,0) phase=0.5\n  wave [sh_r] amp=(26,0,0)\n  wave [tail1,tail2,tail3] amp=(0,0,14) lag=0.15`, { cock: 'hip.move=(-4,-1,0) chest=14 head=8', hit: 'hip.move=(9,3,0) chest=-6 head=-10', w: 8, f: 18 }) }),
  made({ name: 'crawler', mats: { a: '#6c5a48', b: '#463a34', p: '#a08c6c', j: '#d8c49a', e: '#ffb040!' }, joints: `root (0,0,0)\nhip (-10,18,0) parent=root\nchest (8,16,0) parent=hip\nhead (22,15,0) parent=chest\nmd (28,12,4) parent=head mirror\n${[14, 4, -6, -16].map((x, i) => `ha${i} (${x},15,8) parent=${i < 2 ? 'chest' : 'hip'} mirror\nkn${i} (${n1(x * 1.5 + 2)},27,24) parent=ha${i} mirror\nfo${i} (${n1(x * 1.9 + 2)},1.4,34) parent=kn${i} mirror`).join('\n')}`,
    body: `b ball (hip,-8,3,0,18,13,14) blend=2
      a ball (hip,-14,9,0,9,7,9) (hip,-1,11,0,8,6,9) blend=1.4
      p spikes (hip,-18,14,0,5) (hip,-9,17,0,6) (hip,2,15,0,5)
      a ball (chest,1,0,0,11,9,11) blend=2
      a ball (head,0,0,0,8,7,8.4) blend=1.6
      ${[14, 4, -6, -16].map((x, i) => `b limb (ha${i},4) (kn${i},2.8) blend=0.6 mirror\nj ball (kn${i},0,0,0,2.9) blend=0.4 mirror\na limb (kn${i},2.4) (fo${i},0.8) blend=0.4 mirror`).join('\n')}
      j limb (md,-5,1,0,2.4) (md,1,-1,1,1.9) (md,6,-3,-3,0.5) blend=0.4 mirror
      e ball (head,6,3,3.4,1.7) blend=0 mirror
      e ball (head,3.6,5,6,1.2) blend=0 mirror
      e ball (head,7.6,0.6,1.8,0.9) blend=0 mirror`,
    anims: GO(`wave [hip] amp=(1,0,0) move=(0,0.8,0)\n  wave [md] amp=(0,9,0) cycles=2\n  wave [ha0] amp=(0,3,0)`, `wave [hip] amp=(1.4,0,0) move=(0,1,0) cycles=2\n  step [fo0_l,fo1_r,fo2_l,fo3_r] stride=15 lift=7 lag=0 duty=0.55\n  step [fo0_r,fo1_l,fo2_r,fo3_l] stride=15 lift=7 lag=0 duty=0.55 phase=0.5`, { cock: 'hip.move=(-5,-2,0) chest=22 head=10 ha0=(0,30,0) md=(0,26,0)', hit: 'hip.move=(10,0,0) chest=-10 head=-8 md=(0,-16,0)', w: 10, f: 18 }) }),
  made({ name: 'moth', mats: { a: '#c4b49a', b: '#7c6a5a', p: '#e8dcc0', j: '#a05a3c', e: '#40e0c0!', k: '#3a2e30' }, joints: `root (0,0,0)\nhip (0,24,0) parent=root\nab (-7,17,0) parent=hip\nhead (6,30,0) parent=hip\nan (9,33,2) parent=head mirror\nwg (1,28,4) parent=hip mirror\nw2 (-2,22,4) parent=hip mirror\nleg (4,20,3) parent=hip mirror`,
    body: `a ball (hip,0,0,0,7,8,7) ragged=1.2 blend=2
      b limb (hip,-2,-4,0,5) (ab,4.6) (ab,-4,-7,0,1.6) blend=2 folds=5
      p ball (hip,3,3,0,5,5,6) ragged=1.4 blend=1
      a ball (head,0,0,0,4.6,4.4,4.6) ragged=0.6 blend=1.4
      e ball (head,2.6,0.6,2.9,1.9) blend=0 mirror
      j limb (an,-1,-1,0,0.7) (an,4,6,3,0.7) (an,7,8,7,0.4) blend=0 mirror
      a panel (wg,-1,5,15) shape=[(-15,-6),(-11,8),(2,17),(16,18),(18,8),(10,-4),(-4,-9)] face=front thick=1 tilt=(0,14,0) mirror
      j panel (wg,0,8,17) shape=[(-4,0),(0,4),(4,0),(0,-4)] face=front thick=1.7 tilt=(0,14,0) mirror
      b panel (w2,-2,-6,10) shape=[(-9,6),(6,7),(12,-1),(7,-12),(-2,-13),(-9,-4)] face=front thick=0.9 tilt=(0,10,0) mirror
      k limb (leg,0.9) (leg,4,-5,1,0.7) (leg,3,-10,0,0.4) blend=0 mirror`,
    anims: GO(`wave [hip] amp=(3,0,0) move=(0,2,0)\n  wave [wg] amp=(0,0,40) cycles=4\n  wave [w2] amp=(0,0,34) cycles=4 phase=0.1\n  wave [an] amp=(6,4,0)`, `wave [hip] amp=(3,0,0) move=(0,2.4,0)\n  wave [wg] amp=(0,0,48) cycles=4\n  wave [w2] amp=(0,0,40) cycles=4 phase=0.1`, { cock: 'hip=16 hip.move=(-6,4,0) wg=(0,0,-40)', hit: 'hip=-20 hip.move=(10,-5,0) wg=(0,0,40)', i: 16, w: 16, f: 16 }) }),
  made({ name: 'slime', mats: { a: '#5cb860:slime', b: '#8ee07a:slime', k: '#1c3a2c', e: '#12261e', g: '#d8ffc0!' }, joints: `root (0,0,0)\nhip (0,10,0) parent=root\ntop (0,20,0) parent=hip`,
    body: `a ball (hip,0,-2,0,19,8.4,18) blend=4
      a ball (hip,0,4,0,15.4,13,15) blend=6
      a ball (hip,12,-7,9,5,3,5) (hip,-13,-7,-8,5,3,5) (hip,-9,-7,12,5,3,5) (hip,8,-7,-13,5,3,5) blend=3
      b ball (top,-3,1,5,6,3.4,5) blend=1.4
      g ball (top,2,2.4,6.4,1.9,1.2,1.7) blend=0
      e ball (hip,13.6,6,5,1.9,3,1.9) blend=0 mirror
      g ball (hip,15.2,7.4,5.4,0.7) blend=0 mirror
      k limb (hip,16,0.4,-3,1) (hip,16.6,-1,0,1.1) (hip,16,0.4,3,1) blend=0`,
    anims: GO(`pulse [hip] amp=0.05`, `wave [top] amp=(9,0,0) move=(1.4,0,0)\n  pulse [hip] amp=0.08`, { cock: 'hip.move=(-4,-1,0) top.move=(-6,-3,0)', hit: 'hip.move=(9,3,0) top.move=(9,3,0)', w: 10 }) }),
  made({ name: 'wisp', mats: { a: '#8fd8ff!', b: '#dff6ff!', c: '#4a9ae0!', e: '#143a66' }, joints: `root (0,0,0)\nhip (0,22,0) parent=root\nt1 (-3,30,0) parent=hip\nt2 (-7,38,1) parent=t1\nt3 (-12,43,0) parent=t2\ns1 (-4,14,0) parent=hip`,
    body: `c limb (hip,0,-1,0,7.6) (hip,-1,4,0,6.6) (t1,4.4) (t2,2.6) (t3,0.5) blend=2.4
      c limb (hip,1,3,4,4) (hip,2,11,5,2.4) (hip,0,17,6,0.4) blend=2 mirror
      c limb (hip,-4,2,3,4) (hip,-8,9,4,2) (hip,-13,13,4,0.4) blend=2 mirror
      c limb (hip,-3,-5,3,2.4) (s1,-2,-2,4,1.6) (s1,-5,-7,3,0.4) blend=1.4 mirror
      a ball (hip,1.4,-1,0,7,7.2,7.6) blend=0.4
      a limb (hip,0.6,3,0,5.4) (hip,1,10,0.6,2.6) (hip,-0.6,15,0,0.6) blend=1
      b ball (hip,3.4,-2,0,5.4,5,5.6) blend=0.4
      e ball (hip,8.2,-0.4,2.7,1.1,2.1,1.2) blend=0 mirror`,
    anims: GO(`wave [hip] amp=(4,0,0) move=(0,2,0)\n  wave [t1,t2,t3] amp=(12,0,10) lag=0.2\n  wave [s1] amp=(12,0,0)`, `wave [hip] amp=(6,0,0) move=(0,2,0)\n  wave [t1,t2,t3] amp=(18,0,12) lag=0.2`, { cock: 'hip.move=(-6,3,0) hip=12 t1=20', hit: 'hip.move=(12,-3,0) hip=-14 t1=30', i: 16 }) }),
  made({ name: 'crab', mats: { a: '#c8583c', b: '#8e3a30', p: '#efc49a', e: '#1c1418' }, joints: `root (0,0,0)\nhip (0,11,0) parent=root\nst (8,17,4) parent=hip mirror\ncl (12,11,13) parent=hip mirror\ncw (23,13,14) parent=cl mirror\n${[7, 0, -7].map((x, i) => `ha${i} (${x},9,10) parent=hip mirror\nkn${i} (${n1(x * 1.3)},16,19) parent=ha${i} mirror\nfo${i} (${n1(x * 1.7)},1,26) parent=kn${i} mirror`).join('\n')}`,
    body: `a ball (hip,0,1,0,12.6,7.4,15) blend=2
      b ball (hip,-3,6,0,7,3,8) blend=1.4
      p ball (hip,3,-4,0,9,4,11) blend=1.4
      a spikes (hip,10,3,9,3) (hip,11,4,5,2.6) (hip,-4,8,6,3) (hip,-4,8,-6,3) (hip,11,4,-5,2.6) (hip,10,3,-9,3)
      a limb (st,0,-4,0,1) (st,0.9) blend=0 mirror
      e ball (st,0.4,1.6,0,1.7) blend=0 mirror
      ${[0, 1, 2].map((i) => `b limb (ha${i},2.6) (kn${i},1.9) blend=0.4 mirror\na limb (kn${i},1.8) (fo${i},0.6) blend=0.4 mirror`).join('\n')}
      b limb (cl,-4,-1,-3,2.6) (cl,2.6) (cw,-3,0,0,2.4) blend=0.6 mirror
      a ball (cw,1,0,0,5.6,4.6,4) blend=0.8 mirror
      a limb (cw,4,2,0,2.4) (cw,10,2.4,-3,0.7) blend=0.4 mirror
      p limb (cw,4,-2,0,2) (cw,9,-1.2,-2.6,0.6) blend=0.3 mirror`,
    anims: GO(`wave [cl] amp=(6,0,0)\n  wave [st] amp=(5,5,0) cycles=2`, `wave [hip] amp=(0,2,0) move=(0,1,0) cycles=2\n  step [fo0_l,fo1_r,fo2_l] stride=9 lift=4 lag=0 duty=0.55\n  step [fo0_r,fo1_l,fo2_r] stride=9 lift=4 lag=0 duty=0.55 phase=0.5\n  wave [cl] amp=(6,0,0)`, { cock: 'hip=8 cl=(40,16,0) hip.move=(-3,0,0)', hit: 'hip=-6 cl=(-14,-20,0) hip.move=(7,0,0)', w: 10, f: 18 }) }),
  made({ name: 'lizard', mats: { a: '#7a7068', b: '#4a4444', p: '#c8a078', e: '#ffb040!', r: '#d86038' }, joints: `root (0,0,0)\nhip (-14,12,0) parent=root\nchest (10,12,0) parent=hip\nhead (28,14,0) parent=chest\njaw (30,10.4,0) parent=head\ntail1 (-32,9,0) parent=hip\ntail2 (-48,5,2) parent=tail1\ntail3 (-62,3,-1) parent=tail2\nsh (11,10,8) parent=chest mirror\nel (8,9,17) parent=sh mirror\npw (13,1.4,18) parent=el mirror\nth (-15,10,8) parent=hip mirror\nkn (-9,9,18) parent=th mirror\nft (-14,1.4,19) parent=kn mirror`,
    body: `a limb (hip,0,0,0,8.6) (hip,12,0,0,10.4) (chest,0,0,0,9) blend=5
      p limb (hip,2,-5,0,5) (chest,0,-5,0,5) blend=3
      a limb (hip,-6,0,0,7) (tail1,4.6) (tail2,2.8) (tail3,0.8) blend=2
      b fan (chest,6,9,0,4) (hip,12,10.4,0,6) (hip,-2,8.4,0,5) (tail1,0,4,0,3) n=11 w=2 dir=(-0.2,1,0) to=(-0.6,1,0)
      a limb (chest,8,1,0,7) (head,-4,0,0,6.4) (head,4,0,0,6) (head,14,-2,0,3.8) blend=3
      p limb (jaw,0,0,0,4.4) (jaw,11,-1,0,2.6) blend=0.6
      r limb (jaw,8,1.6,0,0.8) (jaw,20,1,0,0.6) blend=0
      b spikes (head,-5,5,3.6,4) (head,-5,5,-3.6,4) (head,-3,2,6,4) (head,-3,2,-6,4)
      e ball (head,5,3,4.6,1.4) blend=0 mirror
      a limb (sh,4.6) (el,3) (pw,0,1,0,2.2) blend=1.4 mirror
      a limb (th,5) (kn,3.6) (ft,0,1,0,2.4) blend=1.4 mirror
      b digits (pw,1,-0.4,0,1.4) n=3 len=4 spread=50 mirror
      b digits (ft,1,-0.4,0,1.5) n=3 len=4 spread=50 mirror`,
    anims: GO(`wave [chest] amp=(1,0,0)\n  wave [head] amp=(2,4,0) lag=0.3\n  wave [tail1,tail2,tail3] amp=(0,0,6) lag=0.15`, `step [pw_l,ft_r] stride=20 lift=4 lag=0 duty=0.55\n  step [pw_r,ft_l] stride=20 lift=4 lag=0 duty=0.55 phase=0.5\n  wave [chest] amp=(0,6,0)\n  wave [head] amp=(0,-5,0)\n  wave [tail1,tail2,tail3] amp=(0,12,0) lag=0.15`, { cock: 'hip.move=(-5,-2,0) chest=6 head=14', hit: 'hip.move=(12,0,0) head=-6 jaw=-26', w: 12, f: 16 }) }),
  made({ name: 'snake', mats: { a: '#b08a54', b: '#6e4e34', p: '#e4d0a0', e: '#1c1418', r: '#c8383c' }, joints: `root (0,0,0)\nb0 (-4,3.4,0) parent=root\nb1 (4,7,3) parent=b0\nb2 (7,14,1) parent=b1\nhead (11,19,0) parent=b2\nt1 (-9,3,-7) parent=b0\nt2 (-17,2.8,2) parent=t1\nt3 (-25,2.6,-6) parent=t2\nt4 (-33,2.6,1) parent=t3\nt5 (-41,4,-2) parent=t4`,
    body: `a limb (head,-1,-1,0,3) (b2,3.2) (b1,3.8) (b0,4) (t1,3.8) (t2,3.4) (t3,3) (t4,2.3) (t5,1.2) blend=2
      b ball (b2,-2.4,1,0,2.4,2.6,2.8) (b1,-1,3,0,3,2,3) (b0,0,2.6,0,3.4,2.2,3) (t1,0,2.4,0,3,2,2.8) (t2,0,2.2,0,2.8,1.8,2.6) (t3,0,1.8,0,2.4,1.8,2.4) blend=0.4
      p limb (b2,2.4,-1,0,1.8) (b1,2.4,-1.4,0,2) blend=1
      a ball (head,1.4,0,0,5,2.9,4.2) blend=1.4
      p ball (head,2.4,-1.8,0,4,1.4,3) blend=0.6
      r limb (head,6,-0.8,0,0.5) (head,11,-1,0,0.4) blend=0
      e ball (head,3,1.3,2.8,0.9) blend=0 mirror
      p ball (t5,-0.6,1,0,2,1.6,1.6) (t5,-3,2.4,0,1.5,1.3,1.3) blend=0.3`,
    anims: GO(`wave [b2,head] amp=(3,5,0) lag=0.2\n  wave [t5] amp=(8,0,0) cycles=8`, `wave [b1,b2] amp=(0,5,0)\n  wave [t1,t2,t3,t4,t5] amp=(0,18,0) lag=0.2`, { cock: 'b1=16 b2=20 head=-24', hit: 'b1=-34 b2=-30 head=40 b0.move=(6,0,0)', w: 14 }) }),
  made({ name: 'toad', mats: { a: '#6c7c44', b: '#4c5a34', p: '#d4cc94', e: '#1c1418', y: '#e8b83c!' }, joints: `root (0,0,0)\nhip (-7,9,0) parent=root\nchest (6,12,0) parent=hip\nhead (14,15,0) parent=chest\nth (-7,8,8) parent=hip mirror\nkn (0,8,13) parent=th mirror\nft (-6,1.4,12) parent=kn mirror\nsh (7,9,7) parent=chest mirror\npw (10,1.4,9) parent=sh mirror`,
    body: `a limb (hip,-2,0,0,9.4) (chest,0,0,0,10) blend=5
      p ball (chest,3,-4,0,7.4,7,8.4) blend=2
      a limb (head,-3,0,0,8.4) (head,3,-1.4,0,6.6) blend=3
      p limb (head,3,-4.6,0,6) blend=1
      b ball (hip,-2,7.6,4,2.6,1.7,2.4) (hip,2,8.6,-3,2.8,1.7,2.4) (chest,-2,9,3,2.4,1.6,2.2) (hip,-7,5,-4,2.2,1.6,2.2) blend=0.6
      a ball (head,1,6,4.4,3.2) blend=0.8 mirror
      y ball (head,2.6,6.8,5.6,2) blend=0 mirror
      e ball (head,4,7,6.4,0.9) blend=0 mirror
      b line (head,9.6,-2.4,1) (head,5,-3,7) w=1
      a limb (th,5.4) (kn,3.4) (ft,2) blend=1.4 mirror
      b limb (ft,0,0,0,1.6) (ft,6,-0.5,1,1.3) blend=0.4 mirror
      a limb (sh,3.6) (pw,1.8) blend=1 mirror
      b limb (pw,0,-0.2,0,1.5) (pw,3,-0.5,1,1.2) blend=0.4 mirror`,
    anims: GO(`pulse [chest] amp=0.05\n  wave [head] amp=(2,0,0)`, `wave [root] amp=(10,0,0) move=(0,6,0)\n  wave [th] amp=(30,0,0) phase=0.45\n  wave [kn] amp=(30,0,0) phase=0.6\n  wave [sh] amp=(34,0,0) phase=0.05`, { cock: 'hip.move=(-3,-2,0) chest=8 head=8', hit: 'hip.move=(10,3,0) chest=-4 head=-6', w: 9 }) }),
  made({ name: 'seal', mats: { a: '#7a8490', b: '#525a68', p: '#b4bcc0' }, joints: `root (0,0,0)\nhip (-14,8,0) parent=root\nchest (8,12,0) parent=hip\nhead (17,24,0) parent=chest\ntail (-32,4,0) parent=hip\nfl (9,7,9) parent=chest mirror\nfn (13,1.4,18) parent=fl mirror\nbf (-40,3,4) parent=tail mirror`,
    body: `a limb (tail,3.4) (hip,-6,0,0,7) (hip,4,2,0,9.6) (chest,0,0,0,10) (head,-3,-4,0,6.6) blend=5
      a ball (head,1,0,0,6.6,6,6) blend=2
      p limb (chest,5,-3,0,6.4) (hip,6,-2.6,0,6.4) blend=3
      b ball (hip,-4,5,4,3,2,2.6) (hip,6,9,-4,3.4,2.2,3) (chest,-3,8.4,4,3,2,3) blend=0.6
      p ball (head,6,-2,2,2.4,2,2.2) blend=0.6 mirror
      e ball (head,8.2,-0.4,0,1.2,1,1.5) blend=0
      e ball (head,4.6,2,4.2,1.5) blend=0 mirror
      w ball (head,5.4,2.8,5.1,0.5) blend=0 mirror
      a limb (fl,3.4) (fn,2,0,0,1.6) blend=1 mirror
      b limb (fn,-2,0,0,1.8) (fn,5,-0.4,2,1.2) blend=0.6 mirror
      b limb (tail,-1,0,1,2.4) (bf,0,0,0,2) (bf,-5,0,2,1) blend=0.8 mirror`,
    anims: GO(`wave [head] amp=(3,5,0) lag=0.2\n  wave [bf] amp=(4,3,0)`, `wave [root] amp=(4,0,0) move=(0,2,0) cycles=2\n  wave [chest] amp=(7,0,0) cycles=2 phase=0.2\n  wave [head] amp=(-6,0,0) cycles=2\n  wave [fl] amp=(26,0,0) cycles=2`, { cock: 'chest=12 head=8', hit: 'chest=-16 head=-6 hip.move=(8,0,0)', w: 16 }) }),
];
