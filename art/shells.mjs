// The great crabs and the great moths among the masters. A crab's seen as
// crabs go, sideways: its face to you and one claw to the front of it.
//   (Off pictures of coconut crabs, horseshoe crabs, luna and atlas moths:
// where a leg bends, how a claw's thumb sits, which wing lies over which.)
import { figure, P } from './rig/figure.mjs';

export const file = 'great_shells';
export const key = 'GREAT_SHELL_ART';
export const about = 'The great crabs and moths among the masters, every frame of what they do.';

const FACE = { k: '#181420!' };

// Stuffs: a its shell, h its plates, b its underside, l its legs (m their
// tips), c its claws (d their teeth), e its eyes.
function crab(o) {
  const legs = [];
  const flesh = [];
  const feet = {};
  // Four walking legs a side, the hind ones behind and further out.
  const L = [[13, 13, 7, 21, 21, 27, 0, 9], [16, 14, 1, 27, 22, 35, 0, 2], [15, 15, -5, 30, 24, 41, 0, -6]];
  for (const [s, k] of [['f', 1], ['b', -1]]) {
    L.forEach(([hx, hy, hz, kx, ky, fx, fy, fz], i) => {
      const n = `${s}${i}`;
      legs.push(`hip${n} ${P(hx * k, hy, hz)} parent=body`, `kn${n} ${P(kx * k, ky, (hz + fz) / 2)} parent=hip${n}`, `ft${n} ${P(fx * k, fy + 1, fz)} parent=kn${n}`);
      feet[`ft${n}`] = [fx * k, fy + 1, fz];
      const c = i === 2 ? 'n' : 'l';
      const dx = (fx - kx) * k;
      const dy = fy - ky;
      flesh.push([i, `${c} limb (hip${n},2.8) (kn${n},${-k},-0.6,0,2.9) blend=0.5\n${c} ball (kn${n},0,0,0,2.7,2.6,2.6) blend=0\n${c} limb (kn${n},0,0,0,2.4) (kn${n},${(dx * 0.5).toFixed(1)},${(dy * 0.45).toFixed(1)},0,2.2) blend=0\n${i === 2 ? 'n' : 'm'} limb (kn${n},${(dx * 0.46).toFixed(1)},${(dy * 0.42).toFixed(1)},0,1.9) (ft${n},0,0,0,0.5) blend=0
        ${i === 2 ? '' : `${o.legHair || 'l'} spikes (kn${n},${2.4 * k},1.4,0,2.4) (kn${n},${(dx * 0.4 + 2 * k).toFixed(1)},${(dy * 0.34).toFixed(1)},0,2) step=3 dir=(${k},0.6,0)`}`]);
    });
  }
  // The claw to its front, big as its body; and the lesser one.
  const claw = (n, k, S, x, y, z) => {
    const J = [`sh${n} ${P(x * k, y, z)} parent=body`, `el${n} ${P((x + 9 * S) * k, y - 3 * S, z + 3)} parent=sh${n}`, `wr${n} ${P((x + 14 * S) * k, y + 7 * S, z + 4)} parent=el${n}`, `th${n} ${P((x + 15 * S) * k, y + 14 * S, z + 4)} parent=wr${n}`];
    const q = (a, b, c = 0) => `${(a * S * k).toFixed(1)},${(b * S).toFixed(1)},${c}`;
    const r = (v) => (v * S).toFixed(1);
    return [J, `
      l limb (sh${n},${r(3)}) (el${n},${r(3.6)}) blend=0.6
      l limb (el${n},${r(3.8)}) (wr${n},${q(0, -1)},${r(3.2)}) blend=0.6
      c ball (wr${n},${q(0, 4)},${r(6.6)},${r(7)},${r(4.4)}) blend=1.5
      c limb (wr${n},${q(-1, 6)},${r(5)}) (wr${n},${q(-3.4, 14)},${r(3.8)}) (wr${n},${q(-1, 21)},${r(2.4)}) (wr${n},${q(4.4, 25)},${r(0.8)}) blend=1.5
      c limb (th${n},${r(3)}) (th${n},${q(5, 4)},${r(2.5)}) (th${n},${q(6, 9.4)},${r(1.2)}) (th${n},${q(4.6, 12)},${r(0.6)}) blend=0.8
      d spikes (wr${n},${q(0.4, 13)},${r(2)}) (wr${n},${q(1.6, 20)},${r(2)}) step=${r(3)} dir=(${k},0,0)
      d spikes (th${n},${q(2.4, 2.6)},${r(1.6)}) (th${n},${q(4, 8)},${r(1.6)}) step=${r(3)} dir=(${-k},0.3,0)
      h coat (wr${n},${q(-3, 3)},${r(3.4)}) on=c len=1.6 w=1.6 step=3.4 form=bump
      u line (wr${n},${q(-4, 0, 8)}) (wr${n},${q(3.6, -0.6, 8)}) w=1`];
  };
  const [J1, C1] = claw('f', 1, o.claw || 1, 13, 18, 10);
  const [J2, C2] = claw('b', -1, (o.claw || 1) * 0.68, 13, 18, 10);
  return figure({
    joints: ['root (0,0,0)', 'body (0,17,0) parent=root', 'eyef (6,25,9) parent=body', 'eyeb (-4,25,9) parent=body', ...(o.top ? ['top (0,28,-2) parent=body'] : []), ...legs, ...J1, ...J2],
    feet,
    ...o,
    mats: { ...FACE, n: 'l-1.3', u: '~-1', ...o.mats },
    parts: {
      hind: flesh.filter(([i]) => i === 2).map(([, t]) => t).join('\n'),
      ...(o.top ? { top: o.top } : {}),
      body: `
        b ball (body,0,-3,1,16,6.4,10) blend=1
        a ball (body,0,2.4,0,20,9.6,13.6) blend=0
        a limb (body,-19,0.6,2,2.4) (body,-10,-1.4,9.4,2) (body,0,-1.8,11.6,2) (body,10,-1.4,9.4,2) (body,19,0.6,2,2.4) blend=1
        ${o.shell}
      `,
      legs: flesh.filter(([i]) => i !== 2).map(([, t]) => t).join('\n'),
      face: `
        b ball (body,1,-3.4,10.6,5,3.4,1.6) blend=0
        u line (body,1,-0.6,14) (body,1,-6.4,14) w=1
        l limb (body,5.4,-2.4,11.6,1.1) (body,3.4,-6.6,12.4,0.7) blend=0
        l limb (body,-3.4,-2.4,11.6,1.1) (body,-1.4,-6.6,12.4,0.7) blend=0
        ${['f', 'b'].map((s, i) => `l limb (eye${s},0,-3,0,1.5) (eye${s},${i ? -0.8 : 0.8},2.4,1,1.2) blend=0
        k ball (eye${s},${i ? -0.8 : 0.8},4,1.4,2.3,2.3,2.2) blend=0
        e dot (eye${s},${i ? -1.4 : 0.4},4.6,5) size=2x2`).join('\n')}
        l limb (body,4,3,12,0.6) (body,7,10,14,0.4) (body,13,15,14,0.3) blend=0
        l limb (body,-2,3,12,0.6) (body,-5,10,14,0.4) (body,-11,14,14,0.3) blend=0
      `,
      clawb: C2,
      clawf: C1,
    },
    gait: ['step [ftf0,ftf1,ftf2] stride=9 lift=5 duty=0.55 lag=0.5', 'step [ftb0,ftb1,ftb2] stride=9 lift=5 duty=0.55 lag=0.5 phase=0.5'],
    rules: {
      idle: ['wave [body] amp=0.6 move=(0,0.8,0)', 'wave [shf,shb] amp=3 lag=0.3', 'wave [thf,thb] amp=-7 phase=0.3 lag=0.4', 'wave [eyef,eyeb] amp=5 phase=0.6 lag=0.3'],
      walk: ['wave [body] amp=1.6 cycles=2 move=(0,0.9,0)', 'wave [shf,shb] amp=5 lag=0.4', 'wave [thf,thb] amp=-6 cycles=2', 'wave [eyef,eyeb] amp=6 cycles=2 phase=0.4'],
      roar: ['noise [shf,shb] amp=(3,0,0) speed=2', 'wave [thf,thb] amp=-16 cycles=3'],
    },
    poses: {
      back: { 'body.move': P(-4, -2), body: -4, shf: 26, elf: 14, wrf: 14, thf: -26, shb: -10, eyef: 8, eyeb: 8 },
      mid: { 'body.move': P(3, 1), body: 3, shf: 4, elf: -16, wrf: -22, thf: -32 },
      hit: { 'body.move': P(7, -1), body: -5, shf: -14, elf: -26, wrf: -40, thf: -20, shb: 10 },
      past: { 'body.move': P(6, -2), body: -6, shf: -18, elf: -26, wrf: -44, thf: 8, shb: 10 },
      up: { 'body.move': P(0, 3), body: 7, shf: 10, elf: 8, wrf: 0, thf: -26, shb: -12, elb: -8, thb: 26 },
      top: { 'body.move': P(0, 5), body: 9, shf: 14, elf: 12, wrf: 0, thf: -32, shb: -16, elb: -12, thb: 32 },
      down: { 'body.move': P(2, -5), body: -3, shf: -22, elf: -20, wrf: -36, shb: 22, elb: 20, wrb: 36 },
      low: { 'body.move': P(0, -4), shf: -8, shb: 8 },
      loud: { 'body.move': P(0, 3), body: 3, shf: 10, elf: 6, thf: -14, shb: -10, elb: -6, thb: 14 },
      hurt: { 'body.move': P(-4, -3), body: 7, shf: 14, elf: 22, shb: -12, eyef: -34, eyeb: 34 },
    },
    chain: 'shf,elf,wrf',
    marks: { head: ['body', 0, 8], mouth: ['body', 2, -5], blade: ['wrf', 3, 20], ...o.marks },
  });
}

// Stuffs: a its fur, h the coat of it, c its ruff, b its belly's bands, f
// the forewing (s far), g the hindwing (t far), o their edge, r/p the rings
// and heart of their eyes, l legs, m feelers.
function moth(o) {
  const q = (w, x, y, z, tail = '') => `(${w},${x},${y},${z}${tail})`;
  const wing = (s, k, FW, HW, E) => {
    const z = (v) => v * k;
    const F = [[0, 0], [5, 12], [2, 28], [-3, 37], [-12, 36], [-22, 28], [-25, 19], [-17, 9], [-6, 1]];
    const H = [[0, 0], [-7, 6], [-18, 8], [-27, 3], [-29, -6], [-24, -14], [-15, -16], [-7, -10], [-2, -3]];
    const pull = (L, c, t) => L.map(([x, y]) => [+(x + (c[0] - x) * t).toFixed(1), +(y + (c[1] - y) * t).toFixed(1)]);
    const sheet = (c, w, L, d) => `${c} sheet ${L.map(([x, y]) => q(w, x, y, z(d))).join(' ')}`;
    const vein = (w, L, d) => L.map(([x, y]) => `u line ${q(w, x * 0.25, y * 0.25, z(d))} ${q(w, +(x * 0.92).toFixed(1), +(y * 0.92).toFixed(1), z(d))} w=1`).join('\n');
    const eye = (w, x, y, r, d) => `${E[0]} ball ${q(w, x, y, z(d), `,${r},${r},0.7`)} blend=0\n${E[1]} ball ${q(w, x, y, z(d + 0.8), `,${r * 0.68},${r * 0.68},0.7`)} blend=0\n${E[2]} ball ${q(w, x + 0.4, y + 0.4, z(d + 1.6), `,${r * 0.34},${r * 0.34},0.7`)} blend=0`;
    return `
      ${sheet(E[3], `hw${s}`, H, 0)}
      ${sheet(HW, `hw${s}`, pull(H, [-14, -3], 0.16), 1)}
      ${vein(`hw${s}`, [[-18, 8], [-27, 1], [-26, -10], [-15, -15]], 3)}
      ${eye(`hw${s}`, -18, -4, 4.6, 1.8)}
      ${sheet(E[3], `fw${s}`, F, 2)}
      ${sheet(FW, `fw${s}`, pull(F, [-8, 19], 0.14), 3)}
      ${vein(`fw${s}`, [[2, 26], [-4, 35], [-13, 34], [-21, 26], [-22, 17]], 5)}
      ${eye(`fw${s}`, -9, 23, 5.8, 3.8)}`;
  };
  return figure({
    cx: 0,
    scale: 1.9,
    rest: { 'root.move': P(0, 6) },
    ...o,
    joints: ['root (0,0,0)', 'body (0,30,0) parent=root', 'head (11,33,0) parent=body', 'ant (14,37,2) parent=head', 'ant1 (20,44,2) parent=ant', 'ab (-8,27,0) parent=body', 'ab1 (-18,21,0) parent=ab', 'ab2 (-27,13,0) parent=ab1', 'ab3 (-32,6,0) parent=ab2',
      'fwn (1,36,4) parent=body', 'hwn (-3,31,4) parent=body', 'fwr (6,37,-4) parent=body', 'hwr (1,32,-4) parent=body',
      ...[0, 1, 2].flatMap((i) => [`lg${i} (${6 - i * 4},25,3) parent=body`, `lk${i} (${9 - i * 4},17,4) parent=lg${i}`, `lf${i} (${5 - i * 4},9,4) parent=lk${i}`])],
    mats: { ...FACE, u: '~-1', s: 'f-1.2', t: 'g-1.2', q: 'o-1', ...o.mats },
    parts: {
      far: wing('r', -1, 's', 't', ['r', 'k', 'p', 'q']).replace(/,-(\d[\d.]*)\)/g, ',$1)'),
      belly: `
        b limb (body,-4,-2,0,6.4) (ab,6) (ab1,5.2) (ab2,3.8) (ab3,1.6) blend=2
        ${[['ab', 0, 0, 6.6], ['ab', -5, -3, 6.2], ['ab1', 0, 0, 5.8], ['ab1', -4.6, -4, 5], ['ab2', 0, 0, 4.4], ['ab2', -3, -4, 3.2]].map(([j, x, y, r]) => `h ball (${j},${x},${y},0,2,${r},${r}) tilt=(35,0,0) blend=0`).join('\n')}
        h coat (ab,0,4,0,5) on=b len=4 w=1.4 step=2.2 lift=0.3 dir=(-1,-0.4,0)
      `,
      body: `
        ${[0, 1, 2].map((i) => `l limb (lg${i},1.7) (lk${i},1.3) (lf${i},0.7) blend=0.3\nl spikes (lk${i},0,-1,0,1.6) (lf${i},0,1,0,1.4) step=2 dir=(-1,0,0)`).join('\n')}
        a ball (body,0,0,0,10,8.6,8) blend=1
        h coat on=a len=6 w=1.7 step=2.4 lift=0.5 dir=(-1,-0.7,0)
        c coat (body,8,2,0,6.4) on=a len=6.4 w=1.8 step=2.2 lift=0.8 dir=(0.1,-1,0)
      `,
      head: `
        a ball (head,0,0,0,5,4.8,4.8) blend=1.4
        h coat (head,-3,2,0,4) on=a len=4 w=1.5 step=2.2 lift=0.5 dir=(-1,0.2,0)
        k ball (head,2.4,-0.2,3.2,2.8,3.2,2.2) blend=0
        e ball (head,3,0.6,4.8,1.3,1.5,1) blend=0
        l limb (head,4,-3,0,0.9) (head,6,-7,0,0.7) (head,4,-9,0,0.6) (head,2.6,-7.4,0,0.5) blend=0
        ${[-2.6, 0].map((z, i) => `m limb (ant,${i ? 0 : 2.4},0,${z},0.8) (ant1,${i ? 0 : 3},0,${z},0.7) (ant1,${i ? 5 : 9},5,${z},0.4) blend=0
        m spikes (ant,${i ? 1 : 3.4},1,${z},4.4) (ant1,${i ? 0 : 3},0,${z},4.6) (ant1,${i ? 5 : 9},5,${z},2) step=1.7 dir=(-0.6,1,0)
        m spikes (ant,${i ? 1 : 3.4},1,${z},3.4) (ant1,${i ? 0 : 3},0,${z},3.6) (ant1,${i ? 5 : 9},5,${z},1.6) step=1.7 dir=(1,-0.5,0)`).join('\n')}
      `,
      near: wing('n', 1, 'f', 'g', ['r', 'k', 'p', 'o']),
    },
    rules: {
      idle: ['wave [body] amp=1 move=(0,2,0)', 'wave [fwn,fwr] amp=(9,24,0) phase=0.25 lag=0.05', 'wave [hwn,hwr] amp=(-7,18,0) phase=0.18 lag=0.05', 'wave [lg*] amp=7 lag=0.15', 'wave [ant] amp=5 phase=0.4'],
      walk: ['wave [body] amp=1.6 cycles=2 move=(0,2,0)', 'wave [fwn,fwr] amp=(14,34,0) cycles=2 phase=0.25 lag=0.05', 'wave [hwn,hwr] amp=(-10,26,0) cycles=2 phase=0.15 lag=0.05', 'wave [lg*] amp=9 lag=0.15 cycles=2', 'wave [ant] amp=6 phase=0.4 cycles=2'],
      roar: ['noise [fwn,fwr] amp=(5,8,0) speed=2'],
      late: ['spring [ab,ab1,ab2,ab3] stiff=0.5 damp=0.3 gravity=0.1'],
    },
    poses: {
      back: { 'body.move': P(-6, 4), body: 16, head: -8, fwn: '(-26,0,0)', fwr: '(-26,0,0)', hwn: '(20,0,0)', hwr: '(20,0,0)', 'lg*': 0 },
      hit: { 'body.move': P(9, -7), body: -14, head: 10, fwn: '(30,20,0)', fwr: '(30,20,0)', hwn: '(-20,10,0)', hwr: '(-20,10,0)' },
      up: { 'body.move': P(-2, 9), body: 24, head: -12, fwn: '(-34,0,0)', fwr: '(-34,0,0)', hwn: '(26,0,0)', hwr: '(26,0,0)' },
      down: { 'body.move': P(4, -9), body: -8, fwn: '(40,24,0)', fwr: '(40,24,0)', hwn: '(-14,16,0)', hwr: '(-14,16,0)' },
      loud: { 'body.move': P(0, 5), body: 20, head: -6, fwn: '(-14,0,0)', fwr: '(-22,0,0)', hwn: '(16,0,0)', hwr: '(10,0,0)', ant: 14 },
      hurt: { 'body.move': P(-6, -3), body: 14, head: 20, fwn: '(20,40,0)', fwr: '(20,40,0)', ant: -26 },
    },
    chain: 'head,ant',
    marks: { head: ['head', 0, 0], mouth: ['head', 4, -4], wing: ['fwn', -12, 26] },
  });
}
const noStar = (m) => {
  for (const a of Object.values(m.anims)) for (const k of a.keys) delete k[1]['lg*'];
  return m;
};

const spine = (list, c, r) => list.map(([x, y, z, x2, y2]) => `${c} limb (body,${x},${y},${z},${r}) (body,${x2},${y2},${z},0.3) blend=0`).join('\n');

export default [
  crab({
    name: 'brine_crab_king',
    about: 'The brine crab king: red as cooked, barnacled, crowned in salt.',
    mats: { a: '#b8402c:shine1', h: '#cc5438', b: '#e8b088', l: '#b03c2c:shine1', m: '#5c2028', c: '#cc4c30:shine2', d: '#f0dcc0', e: '#f4f8ff!', w: '#eef2f8', i: '#c8d0e0', j: '#8890a8', g: '#e8b84c:metal' },
    shell: `
      h coat (body,-8,6,8,5) (body,9,5,8,5) on=a len=1.6 w=1.8 step=4.6 form=bump
      a spikes (body,-20,1,1,3) (body,-16,-0.6,7,3) step=4 dir=(-1,0.3,0)
      a spikes (body,20,1,1,3) (body,16,-0.6,7,3) step=4 dir=(1,0.3,0)
      ${[[-12, 7, 9, 2.2], [-8, 4.4, 12, 1.7], [13, 6, 9, 2], [9, 8.4, 9, 1.6], [-15, 3.6, 9, 1.5]].map(([x, y, z, r]) => `w ball (body,${x},${y},${z},${r},${r},${r}) blend=0\nk dot (body,${x},${y},${z + 4}) size=1x1`).join('\n')}
      g limb (body,-9,10.4,4,2) (body,0,11,7,2) (body,9,10.4,4,2) blend=0
      g limb (body,-9,10.4,4,2) (body,0,11.6,-4,2) (body,9,10.4,4,2) blend=0
      ${spine([[-8.4, 11, 3, -11, 20], [-4.6, 12, 6, -5.6, 22], [0, 12, 7, 0, 25], [4.6, 12, 6, 5.6, 22], [8.4, 11, 3, 11, 20], [-3, 12, -4, -3, 19], [4, 12, -4, 4, 19]], 'w', 1.9)}
    `,
    claw: 1.12,
  }),
  crab({
    name: 'crystal_matriarch',
    about: 'The crystal matriarch: pale shell, and a geode grown out of her back.',
    mats: { a: '#b8a8d0:shine2', h: '#d0c4e4:shine3', b: '#ece0f0', l: '#a496c0:shine2', m: '#5c5080', c: '#cabce0:shine3', d: '#ffffff', e: '#70f0ff!', w: '#bfe8f8:glass', i: '#8ccce8:glass', j: '#e8c0f0:glass', g: '#7868a0' },
    shell: `
      h shell (body,0,3,-1,20,9,13) on=a thick=0.8 bands=4 dir=(0,-1,0)
      g ball (body,0,9,0,11,3.4,8) blend=1
      ${[['w', -8, 9, 3, -17, 21, 2.6], ['i', -4, 10, 4, -9, 27, 3], ['w', 1, 10, 4, 1, 33, 3.6], ['j', 6, 10, 4, 11, 26, 3], ['w', 9, 9, 3, 18, 20, 2.4], ['j', -2, 9, 7, -4, 19, 2.2], ['i', 4, 9, 7, 6, 18, 2.2], ['w', -12, 7, 6, -19, 13, 1.8], ['i', 13, 7, 6, 20, 13, 1.8]].map(([c, x, y, z, x2, y2, r]) => `${c} blade (body,${x},${y},${z}) (body,${(x + x2) / 2},${(y + y2) / 2},${z}) (body,${x2},${y2},${z}) w=${r} form=spade\nv line (body,${x + 0.4},${y + 1},${z + 3}) (body,${(x * 0.3 + x2 * 0.7).toFixed(1)},${(y * 0.3 + y2 * 0.7).toFixed(1)},${z + 3}) w=1`).join('\n')}
    `,
    claw: 1.04,
  }),
  crab({
    name: 'stack_crab',
    about: 'The stack crab: a sea-stack got up on legs, birds and all.',
    mats: { a: '#7c7c70:stone', h: '#929284:stone', b: '#d8a888', l: '#a85c44:shine1', m: '#4c2c30', c: '#c46848:shine2', d: '#f0dcc0', e: '#ffffff!', s: '#84847a:stone', i: '#6a6a62:stone', w: '#ece8dc', g: '#5c8838', j: '#e8a040' },
    top: `
      s limb (top,0,-3,0,12) (top,0,4,0,10) (top,-1,14,0,8.6) (top,1,24,0,7.6) (top,0,33,0,7) blend=2
      ${[[0, 1, 11.4], [-0.4, 8, 10], [-0.6, 15, 9.4], [0.6, 22, 8.6], [0.4, 29, 8]].map(([x, y, r]) => `i shell (top,${x},${y},0,${r},1,${r}) on=s thick=0.8`).join('\n')}
      u line (top,-6,4,14) (top,-3,10,14) (top,-5,18,14) w=1
      u line (top,4,28,14) (top,3,22,14) (top,5,14,14) w=1
      g limb (top,-6,33,0,2.6) (top,0,35,0,3.4) (top,6,33,0,2.6) blend=1
      g coat on=g len=4 w=1.4 step=2 lift=0.7 dir=(-0.2,1,0)
      g coat (top,-7,20,3,3) (top,7,8,4,3) (top,-9,2,4,4) on=si len=4 w=1.4 step=2 lift=0.3 dir=(0,-1,0)
      w ball (top,-1,40,2,3,2.2,2.2) blend=0
      w ball (top,2,42.6,2,1.7,1.6,1.6) blend=0
      i limb (top,-1.6,40.6,4,1.3) (top,-5,40,3,0.5) blend=0
      j limb (top,3.4,42.4,2,0.7) (top,5.6,41.8,2,0.4) blend=0
      k dot (top,2.4,43,5) size=1x1
    `,
    shell: `
      h coat (body,0,5,2,16) on=a len=3 w=3 step=4.6 form=plate lift=0.2 dir=(0,-1,0.2)
      g coat (body,-13,5,6,4) (body,14,4,6,3.4) on=ah len=3.6 w=1.4 step=2 lift=0.3 dir=(0,-1,0)
      ${[[-9, 3.4, 12, 1.8], [-5, 5.4, 12, 1.4], [11, 5, 10, 1.7]].map(([x, y, z, r]) => `w ball (body,${x},${y},${z},${r},${r},${r}) blend=0\nk dot (body,${x},${y},${z + 4}) size=1x1`).join('\n')}
    `,
    marks: { head: ['top', 0, 34] },
  }),
  noStar(moth({
    name: 'moth_mother',
    about: 'The moth-mother: dusk violet, soft as soot, an eye on every wing.',
    mats: { a: '#74607c', h: '#84708c', c: '#d0bcd8', b: '#54405c', f: '#6c4490:shine0', g: '#8c4c80:shine0', o: '#3c2850:shine0', r: '#e8b850', p: '#fff0b0', l: '#40304c', m: '#d8c8a8', e: '#c8a0ff!' },
  })),
  noStar(moth({
    name: 'moth_queen',
    about: 'The moth queen: gold as lamplight, crowned.',
    mats: { a: '#c89c5c', h: '#dcb070', c: '#fff0d0', b: '#a0703c', f: '#dc9430:shine0', g: '#c8641c:shine0', o: '#7c3c20:shine0', r: '#ffe070', p: '#ffffff', l: '#5c3c28', m: '#f4e0b0', e: '#ffd860!', j: '#f0c040:metal' },
  })),
];
