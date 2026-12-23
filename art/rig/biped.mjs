// Anything on two legs, for tools/art.mjs, seen from its side: a king, a
// witch, a giant of stone. Hip, chest, neck and head on one line; the arms
// two bones and a hand with what it holds; the legs two bones and a foot
// that stays where it's put (ArtSystem works out the knee); cloaks, hair and
// chains on springs.
//   Near limbs end in _l, far ones in _r.
import { figure, P } from './figure.mjs';
const n1 = (v) => Math.round(v * 10) / 10;

// How blows go, by what they're struck with. (Arms: + is up and forward.)
const WAYS = {
  // A blade or a club, from behind its head down across to the floor.
  slash: {
    back: { chest: 10, neck: -6, sh_l: 150, el_l: 60, sh_r: 34, el_r: 20, wp: -170 },
    mid: { chest: -6, sh_l: 120, el_l: 20, sh_r: 6, wp: -134 },
    hit: { chest: -20, neck: 10, sh_l: 52, el_l: 4, sh_r: -34, el_r: 10, wp: -111 },
    past: { chest: -24, neck: 14, sh_l: 26, el_l: 6, sh_r: -42, el_r: 10, wp: -113 },
    top: { chest: 15, neck: -6, sh_l: 165, el_l: 40, sh_r: 150, el_r: 30, wp: -180 },
    down: { chest: -32, neck: 20, sh_l: 58, el_l: 0, sh_r: 50, el_r: 6, wp: -126 },
    loud: { chest: 13, neck: 14, head: 8, sh_l: 92, el_l: 10, sh_r: -34, el_r: 34, wp: -95 },
  },
  // A spear, a trident, a rapier: drawn back level, and straight out.
  thrust: {
    back: { chest: 8, sh_l: -52, el_l: 80, sh_r: 58, el_r: 14, wp: -124 },
    mid: { chest: -4, sh_l: 10, el_l: 50, sh_r: 20, wp: -146 },
    hit: { chest: -17, neck: 10, sh_l: 78, el_l: 2, sh_r: -46, el_r: 16, wp: -153 },
    past: { chest: -19, neck: 12, sh_l: 82, el_l: 0, sh_r: -50, el_r: 16, wp: -153 },
    top: { chest: 14, neck: -6, sh_l: 155, el_l: 40, sh_r: 120, el_r: 30, wp: -189 },
    down: { chest: -28, neck: 18, sh_l: 64, el_l: 0, sh_r: 44, el_r: 6, wp: -146 },
    loud: { chest: 12, neck: 14, head: 8, sh_l: 84, el_l: 14, sh_r: -30, el_r: 34, wp: -110 },
  },
  // A staff, or bare hands: gathered in, and thrown out open.
  cast: {
    back: { chest: 8, neck: -4, sh_l: 6, el_l: 70, sh_r: 40, el_r: 74, wp: -58 },
    mid: { chest: -3, sh_l: 62, el_l: 34, sh_r: 72, el_r: 30, wp: -93 },
    hit: { chest: -14, neck: 8, sh_l: 92, el_l: 2, sh_r: 86, el_r: 4, wp: -115 },
    past: { chest: -16, neck: 10, sh_l: 96, el_l: 0, sh_r: 90, el_r: 0, wp: -118 },
    top: { chest: 14, neck: 10, sh_l: 150, el_l: 12, sh_r: 145, el_r: 16, wp: -166 },
    down: { chest: -24, neck: 16, sh_l: 56, el_l: 4, sh_r: 60, el_r: 4, wp: -76 },
    loud: { chest: 13, neck: 14, head: 8, sh_l: 118, el_l: 14, sh_r: 104, el_r: 20, wp: -145 },
  },
  // Fists.
  pound: {
    back: { chest: 8, neck: -6, sh_l: -58, el_l: 60, ha_l: 10, sh_r: 40, el_r: 40 },
    mid: { chest: -4, sh_l: 14, el_l: 60 },
    hit: { chest: -17, neck: 12, sh_l: 80, el_l: 4, sh_r: -40, el_r: 30 },
    past: { chest: -20, neck: 14, sh_l: 88, el_l: 0, sh_r: -46, el_r: 30 },
    top: { chest: 16, neck: -4, sh_l: 158, el_l: 30, sh_r: 150, el_r: 30 },
    down: { chest: -24, neck: 18, sh_l: 50, el_l: 0, sh_r: 46, el_r: 4 },
    loud: { chest: 14, neck: 16, head: 6, sh_l: -26, el_l: 60, sh_r: -20, el_r: 60 },
  },
};

// And how it stands between them: a blade held low before it, a staff planted
// a little ahead; never across its face.
const STANDS = {
  slash: { sh_l: 2, el_l: 24, wp: -92, sh_r: 16, el_r: 24 },
  thrust: { sh_l: 30, el_l: 24, wp: -68, sh_r: 20, el_r: 30 },
  cast: { sh_l: 48, el_l: 14, wp: -62, sh_r: -16, el_r: 26 },
  pound: {},
};

export function biped(o) {
  const [hx, hy] = o.hip || [0, 20];
  const [cx, cy] = o.chest || [0.6, 30];
  const [nx, ny] = o.neck || [cx + 0.6, cy + 5];
  const [ex, ey] = o.head || [nx + 0.8, ny + 4];
  const A = o.arm || { at: [cx - 0.6, cy + 2.6], z: 6, el: [cx - 2.4, cy - 6], ha: [cx + 4, cy - 11] };
  const Lg = { z: 2.8, knee: [hx + 1.6, hy * 0.52], ankle: [hx - 0.4, 2], ...o.leg };
  const st = o.stance || [4, -4];
  const [wx, wy] = o.grip || [0, 0];
  const joints = ['root (0,0,0)', `hip ${P(hx, hy)} parent=root`, `chest ${P(cx, cy)} parent=hip`, `neck ${P(nx, ny)} parent=chest`, `head ${P(ex, ey)} parent=neck`, `jaw ${P(ex + (o.jawAt?.[0] ?? 1), ey + (o.jawAt?.[1] ?? -2))} parent=head`];
  const feet = {};
  for (const [s, k] of [['l', 1], ['r', -1]]) {
    joints.push(`sh_${s} ${P(A.at[0], A.at[1], A.z * k)} parent=chest`, `el_${s} ${P(A.el[0], A.el[1], (A.z + 1) * k)} parent=sh_${s}`, `ha_${s} ${P(A.ha[0], A.ha[1], (A.z + 1) * k)} parent=el_${s}`,
      `th_${s} ${P(hx, hy - 1, Lg.z * k)} parent=hip`, `kn_${s} ${P(Lg.knee[0], Lg.knee[1], Lg.z * k)} parent=th_${s}`, `an_${s} ${P(Lg.ankle[0], Lg.ankle[1], Lg.z * k)} parent=kn_${s}`);
    feet[`an_${s}`] = [Lg.ankle[0] + st[k > 0 ? 0 : 1], Lg.ankle[1], Lg.z * k];
  }
  joints.push(`wp ${P(A.ha[0] + wx, A.ha[1] + wy, A.z + 1)} parent=ha_l`, `wq ${P(A.ha[0], A.ha[1], -A.z - 1)} parent=ha_r`, ...(o.joints || []));
  // (Legs under a skirt or a robe don't show, nor need to be drawn.)
  const both = (f) => ['r', 'l'].map((s) => (f ? f(s, s === 'l' ? 1 : -1) : ''));
  const [legF, legN] = both(o.legArt);
  const [armF, armN] = both(o.armArt);
  const w = WAYS[o.way || 'slash'];
  const f = o.force ?? 1;
  // (Round 158) `twist`: its chest turned a little to you, its face still
  // where it goes: both shoulders seen, though it's drawn flat from the side.
  const turned = (j, v) => (typeof v !== 'number' || !o.twist ? v : j === 'chest' ? `(${v},0,${o.twist})` : j === 'neck' ? `(${v},0,${n1(-o.twist * 0.7)})` : v);
  const some = (q) => Object.fromEntries(Object.entries(q).map(([j, v]) => [j, turned(j, typeof v === 'number' ? n1(v * (/^(chest|neck|head)$/.test(j) ? f : 1)) : v)]));
  const by = o.lunge ?? 6;
  const go = (x, y, q) => ({ 'hip.move': P(x, y - (o.sink || 0)), ...(o.twist ? some({ chest: 0, neck: 0 }) : {}), ...some(q) });
  const jaw = (v) => (o.jaws ? { jaw: -v } : {});
  const chains = [...(o.cape ? ['cp1,cp2,cp3,cp4'] : []), ...(o.springs || [])];
  if (o.cape) {
    const [kx, ky] = o.cape.at || [cx - 3, cy + 4];
    const h = o.cape.len || ky - (o.twist ? 7 : 3);
    for (let i = 0; i < 5; i++) joints.push(`cp${i} ${P(kx - 1 - i * (o.cape.flare ?? 1.6), ky - h * i / 4)} parent=${i ? `cp${i - 1}` : 'chest'}`);
  }
  return figure({
    chain: 'hip,chest,neck,head',
    marks: { head: ['head', 1, 1], mouth: ['head', 5, -1], blade: ['wp', ...(o.tip || [0, 18])], ...o.marks },
    rest: { ...(o.twist ? some({ chest: 0, neck: 0 }) : {}), ...(o.sink ? { 'hip.move': P(0, -o.sink) } : {}), ...STANDS[o.way || 'slash'], ...(o.short ? { sh_l: -4, el_l: 36, wp: -118, sh_r: 34, el_r: 40 } : {}), ...o.stand },
    ...o,
    joints,
    feet: o.floats ? {} : feet,
    parts: {
      ...(o.cape ? { cape: o.cape.art || [
        `${o.cape.c || 'c'} limb ${[0, 1, 2, 3, 4].map((i) => `(cp${i},${n1(i * 0.7)},0,0,${n1([2.6, 3.6, 4.4, 5.2, 5.4][i] * (o.cape.w || 7) / 7)})`).join(' ')} blend=2`,
        ...[-2, 0.6].map((x) => `u line ${[1, 2, 3, 4].map((i) => `(cp${i},${n1(x + i * (x < 0 ? -0.2 : 0.7))},${i === 4 ? -4 : 0},8)`).join(' ')} w=1`),
        ...(o.cape.trim ? [`${o.cape.trim} limb (cp4,-3.4,-3.6,2,1.2) (cp4,2,-4.6,4,1.2) (cp4,7,-3.6,2,1.2) blend=0.4`] : []),
        ...(o.cape.rags ? [`${o.cape.c || 'c'} coat (cp4,1,-1,0,6.4) on=${o.cape.c || 'c'} len=6 w=2 step=2.4 lift=0.1 dir=(-0.2,-1,0)`] : []),
      ].join('\n') } : {}),
      back: o.back,
      offhand: o.offhand,
      armfar: armF,
      legfar: legF,
      legnear: legN,
      body: o.body,
      headed: o.headArt,
      jaw: o.jawArt,
      front: o.front,
      weapon: o.weapon,
      armnear: armN,
      over: o.over,
    },
    gait: o.floats ? null : [`step [an_l,an_r] stride=${o.stride || 10} lift=${o.lift || 3} duty=0.55 lag=0.5`],
    rules: {
      idle: [`wave [chest] amp=${o.breath ?? 1.4}`, 'wave [head] amp=-1.2 phase=0.2', 'wave [sh_l,sh_r] amp=2.6 phase=0.3 lag=0.2', 'wave [el_l,el_r] amp=2.4 phase=0.45', ...(o.floats ? ['wave [root] amp=0 move=(0,1.6,0)'] : ['wave [hip] amp=0 move=(0,0.5,0)']), ...(o.cape ? ['wave [cp0] amp=5'] : []), ...(o.idle || [])],
      walk: ['wave [hip] amp=0 move=(0,0.8,0) cycles=2', 'wave [chest] amp=1.6 cycles=2', `wave [sh_l] amp=${o.swing ?? 16} phase=0.5`, `wave [sh_r] amp=${o.swing ?? 16}`, 'wave [el_l,el_r] amp=6 phase=0.2', ...(o.floats ? ['wave [root] amp=0 move=(0,1.6,0)'] : []), ...(o.cape ? ['wave [cp0] amp=9 cycles=2'] : []), ...(o.walk || [])],
      roar: ['noise [sh_l,sh_r,head] amp=(2,0,0) speed=2'],
      cast: ['noise [ha_l,ha_r] amp=(4,0,0) speed=2'],
      late: [...chains.map((q) => `spring [${q}] stiff=${/^rb/.test(q) ? 0.7 : 0.32} damp=0.35 gravity=0.25`), ...(o.late || [])],
    },
    poses: {
      back: { ...go(-by * 0.6, -1.4, w.back), ...jaw(8) },
      mid: { ...go(by * 0.4, 0.2, w.mid), ...jaw(20) },
      hit: { ...go(by, -2, w.hit), ...jaw(24) },
      past: { ...go(by, -2.6, w.past), ...jaw(8) },
      up: { ...go(-by * 0.4, 0.4, { ...w.top, chest: w.top.chest * 0.6 }), ...jaw(18) },
      top: { ...go(-by * 0.3, 1, w.top), ...jaw(26) },
      down: { ...go(by * 0.7, -4, w.down), ...jaw(16) },
      low: { ...go(-1, -2, { chest: -9, neck: -8, sh_l: 8, sh_r: 8 }) },
      loud: { ...go(0, 0.6, w.loud), ...jaw(30) },
      cast: { ...go(1, 0, { ...WAYS.cast.loud }), ...jaw(14) },
      hurt: { ...go(-by * 0.7, -1.6, { chest: 17, neck: -14, head: -14, sh_l: 40, el_l: 20, wp: -57, sh_r: 50, el_r: 20 }), ...jaw(18) },
      ...o.poses,
    },
  });
}
