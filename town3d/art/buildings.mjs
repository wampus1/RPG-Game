// The town's buildings, each on the footprint and with the door the game gave
// it (../town.json): stone or brick below, timber and plaster above, a roof of
// real courses. You go inside, so they're hollow: walls with holes for the
// windows, a floor, rafters, a chimney over the hearth.
//   Model space: x is the town's south, z its east, U to a tile; the middle of
// the footprint is zero, the ground y = 0.
import fs from 'node:fs';

export const U = 28, FLOOR = 3, STOREY = 64, DOOR_H = 47, DOOR_W = 11.5;
// Where the n-th tile's furniture goes in a house w tiles wide. (The game's
// walls are a whole tile thick and these aren't: what stood against a wall
// goes out to it, the rest spreads between.)
export const spread = (n, w) => (w > 3 ? 0.85 + ((n - 1) * (w - 1.7)) / (w - 3) : w / 2);
const town = JSON.parse(fs.readFileSync(new URL('../town.json', import.meta.url), 'utf8'));
const r1 = (v) => Math.round(v * 10) / 10;
const rand = (seed) => { let a = seed * 7919 + 13; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; };

const WOODS = ['#4a3122', '#5a3a26', '#3e2c28'], PLASTER = ['#e6d4ac', '#d9c3a0', '#e8dcc8', '#d8b890'];
const ROOFS = ['#a8482e', '#4e6484', '#8a4a34', '#5c6a5a', '#b05a34'];
const SHUT = ['#3f7a66', '#8a3438', '#3a5a8c', '#a87a34'];

// The four walls of a storey: S faces the south (+x), N, E (+z), W.
function walls(o) {
  const { hx, hz, y, h, letter, build, holes, extra = '', t = 4, tag = '' } = o;
  const hole = (side) => (holes[side] || []).map((q) => `(${q.map((v) => (typeof v === 'number' ? r1(v) : v)).join(',')})`).join(',');
  const one = (side, cx, cz, ax, az) => `${letter} wall (${r1(cx)},${r1(y + h / 2)},${r1(cz)},${r1(ax)},${r1(h / 2)},${r1(az)}) name=${side}${tag} build=${build} ${extra}${holes[side] && holes[side].length ? ` holes=[${hole(side)}] ${o.trim || ''}` : ''}`;
  return [one('S', hx - t, 0, t, hz), one('N', -hx + t, 0, t, hz), one('E', 0, hz - t, hx - 2 * t, t), one('W', 0, -hz + t, hx - 2 * t, t)];
}
const FACE = { S: 'front', N: 'back', E: 'left', W: 'right' };

export function house(b, i) {
  const R = rand(i * 31 + b.x + b.z * 7), pick = (l) => l[Math.floor(R() * l.length)];
  const hx = (b.d * U) / 2, hz = (b.w * U) / 2, two = b.high > 9 || b.type === 'tavern';
  const stony = b.type === 'guardhouse' || b.type === 'shop' || i === 10;
  const lit = b.type === 'tavern';
  const L = [], put = (...l) => L.push(...l);
  // where the door is, on which wall
  const [dx, dz] = b.door, side = dz === b.z + b.d - 1 ? 'S' : dz === b.z ? 'N' : dx === b.x ? 'W' : 'E';
  const doorAt = side === 'S' || side === 'N' ? (dx - b.x + 0.5) * U - hz : (dz - b.z + 0.5) * U - hx;
  const long = { S: hz, N: hz, E: hx - 8, W: hx - 8 };
  const holes = { S: [], N: [], E: [], W: [] }, up = { S: [], N: [], E: [], W: [] };
  holes[side].push([doorAt, 0, DOOR_W, DOOR_H + FLOOR, 'square', 'doorway']);
  const fire = (b.fire || null);
  for (const s of 'SNEW') {
    const span = 2 * long[s], n = Math.max(1, Math.round(span / (U * 2.4)));
    for (let k = 0; k < n; k++) {
      const a = -long[s] + (span * (k + 0.5)) / n;
      if (!(s === side && Math.abs(a - doorAt) < 26) && !(fire && fire.side === s && Math.abs(a - fire.at) < 24)) holes[s].push([a, 25, 8.5, 20, 'square', `w${s}${k}`]);
      if (two) up[s].push([a, 14, 8, 21, 'square', `u${s}${k}`]);
    }
  }
  const mats = { s: '#8f8a86:stone', p: pick(PLASTER), w: `${pick(WOODS)}:wood`, r: `${b.type === 'tavern' ? '#a8482e' : pick(ROOFS)}:shingle`, f: '#7a5232:wood', q: '#6d6a72', c: `${pick(SHUT)}:wood`, g: lit ? '#e8a03c' : '#7fa6b8', t: '#4a7a3c', y: pick(['#e0554a', '#e8b23c', '#d870a8']), m: '#5a6070:metal' };
  put(`part shell`);
  put(`f wall (0,${FLOOR / 2},0,${r1(hx - 6)},${FLOOR / 2},${r1(hz - 6)}) name=floor build=boards size=60,7 turn=90`);
  put(...walls({ hx, hz, y: 0, h: STOREY, letter: stony ? 's' : 'p', build: stony ? 'stone' : 'plain', extra: stony ? 'size=13,8 rough=0.5' : '', holes, trim: `ring=0 frame=w` }));
  // the cross in each window, which stands open to the light
  for (const s of 'SNEW') for (const h of holes[s]) if (h[5] !== 'doorway') {
    const [a, y, w, hh] = h, x = { S: hx - 3, N: -hx + 3, E: hz - 3, W: -hz + 3 }[s], at = (al, yy, hl, hy) => (s === 'S' || s === 'N' ? `(${r1(x)},${r1(yy)},${r1(al)},1,${hy},${hl})` : `(${r1(al)},${r1(yy)},${r1(x)},${hl},${hy},1)`);
    put(`w box ${at(a, y + hh / 2, 0.9, hh / 2)}`, `w box ${at(a, y + hh * 0.55, w, 0.9)}`);
    // the sill, the shutters thrown back and what's grown in the box
    const o = { S: 1, N: -1, E: 1, W: -1 }[s], X = (n) => r1((s === 'S' || s === 'N' ? hx : hz) * o + n * o);
    const bx = (al, yy, n, hl, hy, hn) => (s === 'S' || s === 'N' ? `(${X(n)},${r1(yy)},${r1(al)},${hn},${hy},${hl})` : `(${r1(al)},${r1(yy)},${X(n)},${hl},${hy},${hn})`);
    put(`w box ${bx(a, y - 1.6, 1.4, w + 2.5, 1.6, 2.4)}`);
    if (R() < 0.75) put(`c wall ${bx(a - w - 5.6, y + hh / 2, 1.2, 4.4, hh / 2, 1)} build=boards size=30,3`, `c wall ${bx(a + w + 5.6, y + hh / 2, 1.2, 4.4, hh / 2, 1)} build=boards size=30,3`);
    if (R() < 0.45) { const p = (al, yy, n) => (s === 'S' || s === 'N' ? `(${X(n)},${yy},${r1(al)}` : `(${r1(al)},${yy},${X(n)}`); put(`w box ${bx(a, y - 4, 4, w, 2.4, 2.8)}`, `t foliage ${p(a - 4, y - 0.4, 4)},4) ${p(a + 4, y - 0.6, 4)},3.8) form=leaf tip=y`); }
  }
  const post = Math.max(2, Math.round(b.w / 2)) + 1, postZ = Math.max(2, Math.round(b.d / 2)) + 1;
  if (!stony) {
    put(`part timber`);
    for (const s of 'SNEW') put(`w beams on=${s}.${FACE[s]} posts=${'SN'.includes(s) ? post : postZ} rails=[${s === side ? '' : '10%,'}97%] brace=up w=5`);
    // stone at the foot, where the rain comes back up
    const foot = (s, a0, a1) => { const c = (a0 + a1) / 2, h = (a1 - a0) / 2; if (h > 2) put('SN'.includes(s) ? `s wall (${r1(s === 'S' ? hx + 0.6 : -hx - 0.6)},5,${r1(c)},2.4,6,${r1(h)}) build=stone size=11,6 rough=0.5` : `s wall (${r1(c)},5,${r1(s === 'E' ? hz + 0.6 : -hz - 0.6)},${r1(h)},6,2.4) build=stone size=11,6 rough=0.5`); };
    for (const s of 'SNEW') { const l = 'SN'.includes(s) ? hz + 2 : hx; if (s === side) { foot(s, -l, doorAt - DOOR_W - 4); foot(s, doorAt + DOOR_W + 4, l); } else foot(s, -l, l); }
  } else {
    put(`part timber`, `w box (0,${STOREY + 1},0,${r1(hx + 2)},3,${r1(hz + 2)}) bevel=1 name=plate cut`.replace(' cut', ''));
    L.pop(); for (const s of 'SNEW') put('SN'.includes(s) ? `w box (${r1(s === 'S' ? hx - 2 : 2 - hx)},${STOREY},0,4,3,${r1(hz + 2)})` : `w box (0,${STOREY},${r1(s === 'E' ? hz - 2 : 2 - hz)},${r1(hx - 6)},3,4)`);
  }
  // round the doorway: posts, a lintel, a worn step
  { const o = { S: 1, N: -1, E: 1, W: -1 }[side], base = ('SN'.includes(side) ? hx : hz) * o;
    const bx = (al, yy, n, hl, hy, hn) => ('SN'.includes(side) ? `(${r1(base + n * o)},${yy},${r1(al)},${hn},${hy},${hl})` : `(${r1(al)},${yy},${r1(base + n * o)},${hl},${hy},${hn})`);
    put('part porch', `s box ${bx(doorAt, 1.2, 5, DOOR_W + 4, 1.2, 6)} bevel=1`, `w box ${bx(doorAt - DOOR_W - 2.2, 26, 1, 2.6, 25, 3)}`, `w box ${bx(doorAt + DOOR_W + 2.2, 26, 1, 2.6, 25, 3)}`, `w box ${bx(doorAt, 52.6, 1.4, DOOR_W + 7, 3.2, 3.6)} bevel=1`); }
  let top = STOREY, ox = hx, oz = hz;
  if (two) {
    ox += 5; oz += 5; top = STOREY + 50;
    put('part upper', `f wall (0,${STOREY + 1.6},0,${r1(ox - 2)},1.6,${r1(oz - 2)}) build=boards size=60,7`);
    for (let z = -hz + 14; z < hz; z += U) put(`w box (0,${STOREY - 2.4},${r1(z)},${r1(hx + 6)},2.4,2.2)`);
    put(...walls({ hx: ox, hz: oz, y: STOREY + 3, h: 47, letter: 'p', build: 'plain', holes: up, tag: '2', trim: 'frame=w glass=g bars=2x3' }));
    for (const s of 'SNEW') put(`w beams on=${s}2.${FACE[s]} posts=${'SN'.includes(s) ? post : postZ} rails=[4%,97%] brace=x w=5`);
  }
  const alongZ = oz >= ox, half = alongZ ? ox : oz, rh = r1(half * 0.95);
  put('part roof', `r roof (0,${top},0,${r1(ox + 10)},${rh},${r1(oz + 10)}) name=roof form=gable ridge=${alongZ ? 'z' : 'x'} thick=4 rows=${Math.round(half / 7)} flare=0.35 gable=p cap=w`);
  if (!two) put(`f roof (0,${top - 1},0,${r1(ox - 5)},${r1(rh - 9)},${r1(oz - 5)}) form=gable ridge=${alongZ ? 'z' : 'x'} thick=1.5 flare=0.35`);
  if (!two) for (let k = 0, n = alongZ ? b.w : b.d, l = alongZ ? hz : hx; k < n; k += 2) { const a = r1(-l + (k + 0.75) * U); if (Math.abs(a) < l - 8) put(alongZ ? `w box (0,${STOREY + 1},${a},${r1(hx - 2)},3,2.6)` : `w box (${a},${STOREY + 1},0,2.6,3,${r1(hz - 2)})`); }
  for (const s of alongZ ? 'EW' : 'SN') put(`w beams on=roof.${FACE[s]} posts=3 rails=[0,45%] w=4`);
  if (fire) {
    const cx = spread(fire.z - b.z, b.d) * U - hx, cz = spread(fire.x - b.x, b.w) * U - hz, tall = top + rh + 12;
    put('part chimney', `s wall (${r1(cx)},${r1((42 + tall) / 2)},${r1(cz)},9,${r1((tall - 42) / 2)},9) build=stone size=8,6 rough=0.6`, `q box (${r1(cx)},${r1(tall)},${r1(cz)},11,2,11) bevel=1`, `r box (${r1(cx)},${r1(tall + 4)},${r1(cz)},4.5,3,4.5) taper=0.2`);
  }
  return { name: `b${i}`, id: b.name, mats, size: [224, 224], yaw: 35, pitch: 22, opt: `scale=${r1(Math.min(0.8, 120 / Math.max(hx, hz, 90)))} place=true`, density: (U / 1.3) * 1.5, texel: 1.5, text: L.join('\n') };
}
// what the hearth stands against, so that there's no window behind it
export const BUILDINGS = town.buildings.map((b) => {
  const f = town.things.find(([n, x, z]) => n === 'furnace' && x > b.x && z > b.z && x < b.x + b.w - 1 && z < b.z + b.d - 1);
  if (!f) return b;
  const [, x, z] = f, hx = (b.d * U) / 2, hz = (b.w * U) / 2;
  const side = z === b.z + 1 ? 'N' : z === b.z + b.d - 2 ? 'S' : x === b.x + 1 ? 'W' : 'E';
  return { ...b, fire: { x, z, side, at: 'SN'.includes(side) ? spread(x - b.x, b.w) * U - hz : spread(z - b.z, b.d) * U - hx } };
});
export const HOUSES = BUILDINGS.map((b, i) => (['temple', 'townhall', 'windmill'].includes(b.type) ? null : house(b, i)));

const byType = (t) => { const i = BUILDINGS.findIndex((b) => b.type === t); return [BUILDINGS[i], i]; };
const holesText = (l) => `holes=[${l.map((q) => `(${q.join(',')})`).join(',')}]`;
// The temple: pale stone to the ridge, pointed windows of coloured glass,
// buttresses, a rose over the door and a spire you can see from the fields.
function temple([b, i]) {
  const h = 126, top = 112, W = [-84, -42, 0, 42, 84];
  const mats = { s: '#cfc6b4:stone', d: '#8d8478:stone', a: '#e4c04a:gold'.replace('gold', 'metal'), r: '#4a5f86:shingle', w: '#4a3122:wood', g: '#3f78c8:glow', o: '#d85a3a:glow', f: '#a89a88:stone', k: '#6d6a72:stone', b: '#8a2c3c:weave', y: '#e8c860:glow' };
  const pane = (al) => `(${al},26,11,62,pointed,g${al + 90})`;
  return { name: `b${i}`, id: b.name, mats, size: [240, 256], yaw: 215, pitch: 20, opt: 'scale=0.56 place=true', density: (U / 1.3) * 1.5, texel: 1.5, text: `
part shell
f wall (0,1.5,0,120,1.5,120) name=floor build=stone size=20,20 round=0
s wall (122,56,0,4,56,126) name=S build=stone size=18,10 rough=0.3 holes=[(-74,30,10,56,pointed,s1),(74,30,10,56,pointed,s2)] glass=g bars=3x5 ring=5 frame=d
s wall (-122,56,0,4,56,126) name=N build=stone size=18,10 rough=0.3 holes=[(0,0,${DOOR_W + 1.5},${DOOR_H + 9},pointed,doorway),(-74,30,10,56,pointed,n1),(74,30,10,56,pointed,n2)] ring=5 frame=d
s wall (0,56,122,118,56,4) name=E build=stone size=18,10 rough=0.3 holes=[${W.map(pane).join(',')}] glass=g bars=3x5 ring=5 frame=d
s wall (0,56,-122,118,56,4) name=W build=stone size=18,10 rough=0.3 holes=[${W.map(pane).join(',')}] glass=o bars=3x5 ring=5 frame=d
g window (-122,58,-74,9,28) dir=(-1,0,0) bars=3x5 form=arch frame=d
g window (-122,58,74,9,28) dir=(-1,0,0) bars=3x5 form=arch frame=d
part rose
d disc (-127,102,0,17,2) axis=x
y dial (-129.5,102,0,14,1) time=6:00 rim=a hand=a n=12
o window (125.5,74,0,20,30) dir=(1,0,0) bars=5x5 form=arch frame=d lit
o window (117.5,74,0,20,30) dir=(-1,0,0) bars=5x5 form=arch frame=d lit
part buttress
d box (-104,36,132,6,36,7) row=6 by=(41.5,0,0) taper=0.12
d box (-104,36,-132,6,36,7) row=6 by=(41.5,0,0) taper=0.12
d box (-104,75,130,7,3,6) row=6 by=(41.5,0,0) bevel=2
d box (-104,75,-130,7,3,6) row=6 by=(41.5,0,0) bevel=2
d box (0,4,0,129,4,129) name=foot
part inside
s column (-70,3,62,8,92) flutes=10 row=4 by=(46,0,0)
s column (-70,3,-62,8,92) flutes=10 row=4 by=(46,0,0)
w box (-70,104,0,4,5,118) row=4 by=(46,0,0)
w box (0,100,62,116,4,5)
w box (0,100,-62,116,4,5)
f box (96,4.5,0,20,2.5,66) bevel=1
b box (84,64,-34,0.8,26,11)
b box (84,64,34,0.8,26,11)
part roof
r roof (0,${top},0,138,76,138) name=roof form=gable ridge=x thick=5 rows=14 flare=0.25 gable=s cap=a
part spire
s box (-104,180,0,20,60,20)
d box (-104,240,0,24,3,24) bevel=1.5
d box (-104,190,0,22,2.5,22) bevel=1
k window (-124.5,216,0,8,14) dir=(-1,0,0) bars=1x5 form=arch frame=d
k window (-83.5,216,0,8,14) dir=(1,0,0) bars=1x5 form=arch frame=d
k window (-104,216,20.5,8,14) dir=(0,0,1) bars=1x5 form=arch frame=d
k window (-104,216,-20.5,8,14) dir=(0,0,-1) bars=1x5 form=arch frame=d
r roof (-104,243,0,24,70,24) form=hip rows=14 flare=0.5
a limb (-104,310,0,2) (-104,330,0,1)
a ball (-104,331,0,4)
part porch
d box (-134,1.5,0,10,1.5,26) bevel=1
d box (-131,1.5,0,4,3.4,20) bevel=1
s column (-134,3,-20,4.5,56) flutes=8
s column (-134,3,20,4.5,56) flutes=8
r roof (-134,60,0,13,20,28) form=gable ridge=x thick=3 rows=4 gable=s cap=a`.replace("d box (0,4,0,129,4,129) name=foot\n", ['d box (128,4,0,2,4,128)', 'd box (0,4,128,128,4,2)', 'd box (0,4,-128,128,4,2)', 'd box (-128,4,75,2,4,54)', 'd box (-128,4,-75,2,4,54)', ''].join('\n')) };
}
// The town hall: arches of brick below, timber above, and the clock.
function townhall([b, i]) {
  const mats = { s: '#a89c8c:stone', k: '#b0563e:bricks', p: '#ead9b4', w: '#4a3122:wood', r: '#4a6a78:shingle', f: '#8a5c36:wood', g: '#e8a83c', h: '#7fa6b8', a: '#d8b04a:metal', c: '#f4ead0', b: '#8a2c3c:weave' };
  const win = (l) => l.map(([a, n]) => `(${a},24,10,28,arch,${n})`).join(',');
  return { name: `b${i}`, id: b.name, mats, size: [250, 250], yaw: 215, pitch: 20, opt: 'scale=0.6 place=true', density: (U / 1.3) * 1.5, texel: 1.5, text: `
part shell
f wall (0,1.5,0,106,1.5,148) name=floor build=boards size=60,8 turn=90
s wall (108,36,0,4,36,154) name=S build=stone size=16,9 rough=0.4 holes=[${win([[-110, 's0'], [-55, 's1'], [0, 's2'], [55, 's3'], [110, 's4']])}] ring=5 frame=w
s wall (-108,36,0,4,36,154) name=N build=stone size=16,9 rough=0.4 holes=[(0,0,${DOOR_W},${DOOR_H + 4},arch,doorway),${win([[-110, 'n0'], [-60, 'n1'], [60, 'n3'], [110, 'n4']])}] ring=5 frame=w
s wall (0,36,150,104,36,4) name=E build=stone size=16,9 rough=0.4 holes=[${win([[-60, 'e0'], [0, 'e1'], [60, 'e2']])}] ring=5 frame=w
s wall (0,36,-150,104,36,4) name=W build=stone size=16,9 rough=0.4 holes=[${win([[-60, 'w0'], [0, 'w1'], [60, 'w2']])}] ring=5 frame=w
part inside
w box (0,68,-112,104,4,4) row=5 by=(0,0,56)
w column (-40,3,-56,4,62) form=square row=2 by=(0,0,112)
w column (40,3,-56,4,62) form=square row=2 by=(0,0,112)
b box (103,44,-28,0.8,20,9)
b box (103,44,28,0.8,20,9)
part upper
f wall (0,73.5,0,112,1.5,154) build=boards size=60,8
p wall (113,100,0,4,26,160) name=S2 build=plain holes=[${[-120, -72, -24, 24, 72, 120].map((a, k) => `(${a},12,10,28,square,us${k})`).join(',')}] frame=w glass=g bars=2x3
p wall (-113,100,0,4,26,160) name=N2 build=plain holes=[${[-124, -84, 84, 124].map((a, k) => `(${a},12,10,28,square,un${k})`).join(',')}] frame=w glass=g bars=2x3
p wall (0,100,156,109,26,4) name=E2 build=plain holes=[${[-72, -24, 24, 72].map((a, k) => `(${a},12,10,28,square,ue${k})`).join(',')}] frame=w glass=g bars=2x3
p wall (0,100,-156,109,26,4) name=W2 build=plain holes=[${[-72, -24, 24, 72].map((a, k) => `(${a},12,10,28,square,uw${k})`).join(',')}] frame=w glass=g bars=2x3
w beams on=S2.front posts=8 rails=[4%,97%] brace=x w=5
w beams on=N2.back posts=8 rails=[4%,97%] brace=up w=5
w beams on=E2.left posts=5 rails=[4%,97%] brace=x w=5
w beams on=W2.right posts=5 rails=[4%,97%] brace=x w=5
w box (-116,70,-150,5,3,3) row=12 by=(0,0,27.3)
w box (116,70,-150,5,3,3) row=12 by=(0,0,27.3)
part roof
r roof (0,126,0,130,92,172) name=roof form=gable ridge=z thick=5 rows=15 flare=0.3 gable=p cap=w
w beams on=roof.left posts=5 rails=[0,40%] w=5
w beams on=roof.right posts=5 rails=[0,40%] w=5
part tower
k box (-104,150,0,24,80,30)
s box (-104,71,0,27,3,33) bevel=1
s box (-104,196,0,27,3,33) bevel=1
s box (-104,232,0,28,3,34) bevel=1
c dial (-129,214,0,14,2) time=10:10 rim=a hand=w n=12
c dial (-104,214,31.5,14,2) dir=(0,0,1) time=10:10 rim=a hand=w n=12
c dial (-104,214,-31.5,14,2) dir=(0,0,-1) time=10:10 rim=a hand=w n=12
g window (-128.5,118,0,11,24) dir=(-1,0,0) bars=2x4 form=arch frame=s
h window (-128.5,172,0,9,13) dir=(-1,0,0) bars=2x3 form=arch frame=s
r roof (-104,235,0,32,66,38) form=hip rows=13 flare=0.5
a limb (-104,298,0,1.6) (-104,318,0,0.8)
a panel (-104,312,8) shape=[(-8,5),(8,2),(4,0),(8,-3),(-8,-5)] face=front thick=1.2 sharp
part porch
s box (-122,1.5,0,12,1.5,30) bevel=1
s column (-124,3,-24,5,58) form=square row=2 by=(0,0,48)
s wall (-124,66,0,6,6,32) build=stone size=12,6
b box (-129,46,-24,0.8,16,4) row=2 by=(0,0,48)` };
}
// The mill: a room of stone, and a smock of boards on it that carries the cap.
// Its sails are a model of their own, and turn.
function windmill([b, i]) {
  const mats = { s: '#9a9288:stone', w: '#4a3122:wood', q: '#a87c50:shingle', r: '#8a4030:shingle', f: '#8a5c36:wood', p: '#e6d4ac', g: '#e8a83c', m: '#5a6070:metal' };
  return { name: `b${i}`, id: b.name, mats, size: [230, 250], yaw: 250, pitch: 14, opt: 'scale=0.7 place=true', density: (U / 1.3) * 1.5, texel: 1.5, text: `
part shell
f wall (0,1.5,0,78,1.5,78) name=floor build=boards size=60,8
s wall (80,33,0,4,33,84) name=S build=stone size=14,9 rough=0.6 holes=[(-34,24,8,20,arch,s0),(34,24,8,20,arch,s1)] ring=4 frame=w
s wall (-80,33,0,4,33,84) name=N build=stone size=14,9 rough=0.6 holes=[(-34,24,8,20,arch,n0),(34,24,8,20,arch,n1)] ring=4 frame=w
s wall (0,33,80,76,33,4) name=E build=stone size=14,9 rough=0.6 holes=[(-30,24,8,20,arch,e0),(30,24,8,20,arch,e1)] ring=4 frame=w
s wall (0,33,-80,76,33,4) name=W build=stone size=14,9 rough=0.6 holes=[(${-70 + 28},0,${DOOR_W},${DOOR_H + 3},square,doorway),(34,24,8,20,arch,w1)] ring=4 frame=w
f wall (0,66,0,82,1.5,82) build=boards size=60,8
w box (0,62,-54,76,3,3) row=5 by=(0,0,27)
w column (0,3,0,6,60) form=square
part gallery
w box (0,68,0,96,2,96) bevel=1
w limb (-92,70,-92,1.6) (-92,86,-92,1.6) row=5x2 by=(46,0,0) up=(0,0,184)
w limb (-92,70,-46,1.6) (-92,86,-46,1.6) row=3x2 by=(0,0,46) up=(184,0,0)
w box (0,86,-92,94,1.4,1.4) row=2 by=(0,0,184)
w box (-92,86,0,1.4,1.4,94) row=2 by=(184,0,0)
w limb (84,44,-60,2) (94,66,-60,2) row=3 by=(0,0,60)
w limb (-84,44,-60,2) (-94,66,-60,2) row=3 by=(0,0,60)
part tower
q lathe (0,70,0) profile=[(34,122),(42,80),(52,36),(63,0)] thick=0
w lathe (0,70,0) profile=[(39,124),(38,117)] thick=2
g window (-52,112,0,7,11) dir=(-1,0.2,0) bars=2x3 frame=w
g window (0,112,52,7,11) dir=(0,0.2,1) bars=2x3 frame=w
g window (0,100,-55,7,11) dir=(0,0.2,-1) bars=2x3 frame=w
part cap
r lathe (0,192,0) profile=[(0,42),(14,39),(30,24),(42,2),(43,0)] thick=0
w ball (0,235,0,3)
w limb (0,204,-20,5) (0,204,-52,5)
w box (0,196,38,3,3,14)` };
}
export const GREAT = [temple(byType('temple')), townhall(byType('townhall')), windmill(byType('windmill'))];
