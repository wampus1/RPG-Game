// What the blocks are made of, drawn texel by texel in the form ArtSystem's
// ink shader reads: how the surface leans, how open it lies, which ramp of
// colours it's in. So a wall of blocks is lit just as the sculpts before it
// are. Each stuff is a square of four tiles by four, going on into itself at
// its edges: courses of brick and boards run on from block to block.
//   No three.js here, so that a test (or a picture) can be made without it.
export const PER = 32; // texels to a tile
export const MAC = 4; // tiles to a square of it
export const SIDE = PER * MAC;

const hash = (x, y, s = 0) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const smooth = (t) => t * t * (3 - 2 * t), mod = (a, n) => ((a % n) + n) % n, clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
// Noise that comes round again after four tiles: `f` waves to a tile (so that
// four of them are a whole number).
function noise(x, y, f, s = 0, fy = f) {
  const nx = MAC * f, ny = MAC * fy, a = x * f, b = y * fy, X = Math.floor(a), Y = Math.floor(b), u = smooth(a - X), v = smooth(b - Y), h = (i, j) => hash(mod(X + i, nx), mod(Y + j, ny), s);
  const p = h(0, 0), q = h(1, 0), r = h(0, 1), t = h(1, 1); return p + (q - p) * u + (r - p) * v + (p - q - r + t) * u * v;
}
// Stones laid side by side (which one, how far to its edge, where its middle).
const cell = { id: 0, edge: 0, dx: 0, dy: 0 };
function stones(x, y, f, s, loose = 0.8, fy = f) {
  const nx = MAC * f, ny = MAC * fy, a = x * f, b = y * fy, X = Math.floor(a), Y = Math.floor(b); let f1 = 9, f2 = 9;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const p = X + i, q = Y + j, P = mod(p, nx), Q = mod(q, ny), dx = p + 0.5 + (hash(P, Q, s) - 0.5) * loose - a, dy = q + 0.5 + (hash(P, Q, s + 1) - 0.5) * loose - b, d = Math.sqrt(dx * dx + dy * dy);
    if (d < f1) { f2 = f1; f1 = d; cell.id = hash(P, Q, s + 2); cell.dx = dx; cell.dy = dy; } else if (d < f2) f2 = d;
  }
  cell.edge = f2 - f1; return cell;
}

// ---- the ramps: six colours from dark to light; shadows lean to blue, lights
// to yellow.
export const RAMPS = [];
const known = new Map();
export const ramp = (...c) => { const k = c.join(); if (!known.has(k)) { known.set(k, RAMPS.length); RAMPS.push(c); } return known.get(k); };
const rgb = (h) => { const v = parseInt(h.slice(1), 16); return [v >> 16, (v >> 8) & 255, v & 255]; };
const hexOf = (c) => `#${c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('')}`;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const tone = (hex, k = 1) => { const c = rgb(hex), dark = [30, 26, 58], light = [255, 244, 206]; return ramp(hexOf(mix(c, dark, 0.74 * k)), hexOf(mix(c, dark, 0.5 * k)), hexOf(mix(c, dark, 0.24 * k)), hexOf(c), hexOf(mix(c, light, 0.24 * k)), hexOf(mix(c, light, 0.5 * k))); };
const R = {
  cobble: ramp('#2a3140', '#454c5c', '#6a7078', '#8f9290', '#b0ada0', '#cfc8b2'), cobbleWarm: ramp('#332f3c', '#544c54', '#7a6e6a', '#9f9080', '#c0ad92', '#ddcca8'), cobbleBlue: ramp('#262c3c', '#3c4656', '#5a6672', '#7c8a90', '#9ca8a4', '#bcc4b4'),
  earth: ramp('#2c2230', '#443432', '#604a3c', '#80644a', '#a0825c', '#bea074'), path: ramp('#30283a', '#4e4242', '#72604e', '#968062', '#b69e78', '#d4bf94'), root: ramp('#33262c', '#574034', '#80603f', '#a5804f', '#c8a468', '#e2c688'),
  grass: ramp('#1c3034', '#2c4c38', '#42703c', '#628e42', '#88ac4c', '#b0c860'), grassDim: ramp('#1a2c38', '#264640', '#366444', '#508248', '#74a04e', '#9cbc5c'), grassDry: ramp('#2c3430', '#4a5434', '#70763c', '#969648', '#bab45a', '#d8d078'), moss: ramp('#1e3030', '#30503a', '#4a7044', '#6c9048', '#94ac54', '#bcc86c'),
  leaf: ramp('#3c1c28', '#6c2c30', '#a04834', '#cc7440', '#e8a454', '#f8d080'), daisy: ramp('#5a5a78', '#8a8ca4', '#b8bcc4', '#dcdcd4', '#f4f0dc', '#fffce8'),
  sand: ramp('#5a4a58', '#8a7468', '#b89c78', '#d8bc88', '#ecd6a0', '#f8e8bc'), snow: ramp('#5a6c94', '#8498bc', '#b0c0d8', '#d4deea', '#eef2f4', '#fffdf4'), ice: ramp('#28486c', '#3c6c90', '#5c94b0', '#84b8cc', '#b0d8e0', '#e4f4f0'),
  rock: ramp('#262838', '#3e4252', '#5c606c', '#7e8084', '#a09e98', '#c0baac'), rockWarm: ramp('#2e2a38', '#484250', '#686068', '#8a807e', '#aa9e92', '#c8baa4'), mortar: ramp('#2c2a36', '#46424a', '#665e5c', '#867c70', '#a69a84', '#c4b89c'),
  brick: ramp('#3a1e30', '#602c34', '#8c4038', '#b05a42', '#cc7a54', '#e2a074'), brickDark: ramp('#32202e', '#50282e', '#743632', '#944a3a', '#b0644a', '#ca8664'), plaster: ramp('#5a5268', '#8a7e84', '#b8a898', '#dacaa8', '#ecdfbe', '#f8f0d6'), adobe: ramp('#4c3440', '#745048', '#a07252', '#c49460', '#dab47c', '#ecd09c'),
  marble: ramp('#5c6484', '#8c94ac', '#b8bec8', '#dadcd8', '#eeece0', '#fcf8ec'), stoneSand: ramp('#54444c', '#7e6858', '#a88c64', '#c8ac74', '#deca92', '#f0e2b2'),
  thatch: ramp('#40302c', '#6c5232', '#987a3e', '#c0a04e', '#dcc26c', '#f0de94'), hay: ramp('#4c3428', '#7e5c2c', '#b08a34', '#d4b048', '#eccc68', '#f8e494'),
  tileRed: ramp('#38202e', '#5e3034', '#8a4238', '#ae5c42', '#ca7e56', '#e0a478'), tileBlue: ramp('#1e2238', '#303a54', '#485670', '#64748a', '#869a a4'.replace(' ', ''), '#aabcb8'), shake: ramp('#30242c', '#4e3a34', '#6e543e', '#8e704e', '#ae9064', '#ccb084'), tileGreen: ramp('#182c38', '#26484a', '#386a5c', '#52907a', '#7ab498', '#a8d4b8'),
  coal: ramp('#0e0e18', '#1a1a28', '#282a38', '#3a3e4c', '#5a606c', '#90989c'), iron: ramp('#40282c', '#6c4438', '#9c6848', '#c89468', '#e4bc90', '#f8e0bc'), gold: ramp('#4c2c20', '#84501c', '#bc8024', '#e4b038', '#f8d864', '#fff4a8'), gem: ramp('#142850', '#1c4c88', '#2c80bc', '#4cb4e0', '#8ce0f4', '#e4ffff'),
  gravel: ramp('#2e2c38', '#4a464e', '#6a6464', '#8c8478', '#aca28e', '#cac0a4'), clay: ramp('#444a64', '#666e88', '#8c94a4', '#aeb2b8', '#c8c8c4', '#e0dcd0'), mud: ramp('#221c28', '#362a2c', '#4e3e34', '#6a563e', '#86704e', '#a28c62'),
};
const WOODS = { planks: ['#3a2630', '#5e4034', '#86603e', '#ae854e', '#cca768', '#e4c78c'], planks_birch: ['#4c4450', '#7c6c60', '#ac9870', '#d2bd88', '#e8d8a8', '#f6ecc8'], planks_dark: ['#281c28', '#3e2a2c', '#583e32', '#745440', '#907050', '#ac8e68'], planks_cinder: ['#241820', '#3c2426', '#58342e', '#74483a', '#906250', '#ac826a'], planks_bog: ['#28282c', '#3e3e38', '#5a5848', '#787258', '#968e6e', '#b2aa88'], planks_drift: ['#484454', '#706a6c', '#9a9284', '#beb49c', '#d8d0b8', '#ece6d2'], planks_lacquer: ['#34101c', '#5c1a20', '#882a26', '#b04032', '#cc6446', '#e49468'] };
const BARK = { oak: ['#241c28', '#3c2e30', '#58443a', '#766048', '#94805e', '#b0a07a'], birch: ['#484a5c', '#7c7e88', '#b0aea8', '#d6d2c2', '#ebe8d8', '#fbf8ea'], pine: ['#241820', '#3c2826', '#58392e', '#744e3a', '#90684c', '#aa8664'], palm: ['#3c3034', '#5c4a42', '#826a50', '#a68a62', '#c4aa7c', '#dcc89c'], jungle: ['#22241c', '#383826', '#524e32', '#6e6842', '#8c8658', '#aaa478'], acacia: ['#34303a', '#524a4c', '#746a62', '#968a7a', '#b2a692', '#ccc2ac'], willow: ['#26262a', '#403c38', '#5c564a', '#7a725e', '#989076', '#b4ac90'], cherry: ['#241820', '#40262a', '#5e3a38', '#7c524c', '#986e62', '#b4907e'], olive: ['#2c2c30', '#484644', '#68645a', '#888272', '#a6a08c', '#c0bca6'], frostbirch: ['#4c5c7c', '#7c90ac', '#a8bcd0', '#ccdce8', '#e6f0f4', '#fbffff'], cinder: ['#120e14', '#221a1e', '#342a2c', '#483c3c', '#605452', '#7c706c'], mangrove: ['#28201e', '#40342c', '#5c4c3e', '#7a6852', '#988668', '#b2a284'] };
const LEAF = { oak: ['#16282c', '#224430', '#346834', '#52903a', '#7cb046', '#a8cc5c'], birch: ['#1e3028', '#36542e', '#567c34', '#7ca03e', '#a4c050', '#ccdc70'], pine: ['#10222c', '#1a3836', '#28523e', '#3e7048', '#5e9054', '#86ae64'], jungle: ['#0e2a24', '#184828', '#26702e', '#409a34', '#68bc40', '#9cd858'], acacia: ['#242c20', '#3e4a26', '#60702c', '#889638', '#aeb84c', '#d0d46c'], willow: ['#1e2c24', '#36502e', '#587438', '#7e9846', '#a4b85a', '#c8d47c'], palm: ['#143026', '#22502e', '#3a7836', '#5ea03e', '#8cc04c', '#bcdc68'], snowy: ['#2c4860', '#5478904'.slice(0, 7), '#8cacc0', '#c0d4e0', '#e4eef2', '#fdfffb'], ember: ['#34101c', '#641c1e', '#9c3420', '#d05c28', '#f08c38', '#fcc45c'], cypress: ['#10241f', '#1c3e30', '#2c5c3e', '#447a4a', '#66985a', '#8eb472'], olive: ['#24302c', '#3e5040', '#5e7454', '#84986a', '#a8b886', '#ccd6a8'], blossom: ['#54284c', '#8c4870', '#c07098', '#e49cb8', '#f8c4d0', '#fff0ec'], frost: ['#2c4c70', '#4c789c', '#7ca8c4', '#acd0e0', '#d4ecf0', '#fbffff'], bamboo: ['#1a3022', '#2e5428', '#4c7c30', '#74a43c', '#a0c450', '#ccdc74'], mangrove: ['#142a26', '#22482e', '#3a6c36', '#5c903e', '#84b04c', '#b0c868'], void: ['#1c1030', '#341c54', '#542e80', '#7c48ac', '#ac74d4', '#dcaef4'], lantern: ['#3c2420', '#6c4220', '#a46c24', '#d89c30', '#f8cc50', '#fff098'], silver: ['#343c54', '#586480', '#8490a8', '#b0bcc8', '#d4dce0', '#f4f8f4'] };
const GROUND = { grass: ['grass', 'grassDim', 'grassDry'], grass_lush: [['#142a30', '#1e4434', '#306638', '#4a883e', '#70a848', '#9cc45c'], 'grassDim', 'moss'], grass_dry: ['grassDry', ['#38342c', '#605634', '#8e8040', '#b4a44c', '#d2c464', '#e8de8c'], 'grass'], grass_jungle: [['#0e2c28', '#184c2e', '#287434', '#429c3a', '#6cbc46', '#a0d65e'], ['#122c30', '#1c4a38', '#2c6c40', '#448c46', '#68a850', '#94c460'], 'moss'], grass_taiga: [['#1e2c30', '#344638', '#50663e', '#708648', '#92a45a', '#b4c078'], 'earth', 'moss'], grass_void: [['#1c1030', '#30204c', '#4c346c', '#6c5090', '#9074b4', '#b8a0d4'], ['#241440', '#442466', '#6c3c94', '#9860c0', '#c090e0', '#ecc8fc'], 'grassDim'], grass_gold: [['#40302c', '#6c5430', '#a08038', '#cca844', '#e8cc60', '#fae894'], 'grassDry', 'grass'], frost_grass: [['#2c4058', '#4c6c80', '#7c9ca4', '#aac4c4', '#d0e2dc', '#f4fcf4'], 'snow', 'grassDim'], heath: [['#2c2438', '#4c3c50', '#70586c', '#947888', '#b49ca4', '#d2c2c0'], 'moss', 'earth'], moss: ['moss', 'grassDim', 'grass'] };
const rid = (v) => (typeof v === 'string' ? R[v] : ramp(...v));

// ---- how each is drawn: x and y in tiles (0..4; on a wall, y goes down)
const o = { nx: 0, ny: 0, ao: 1, ramp: 0, off: 0, kind: 1 };
const bump = (f, k, x, y, F, s, FY) => { const e = 0.6 / PER; o.nx += (noise(x + e, y, F, s, FY) - noise(x - e, y, F, s, FY)) * k; o.ny += (noise(x, y + e, F, s, FY) - noise(x, y - e, F, s, FY)) * k; void f; };
const grass = (pal) => { const [a, b, c] = pal.map(rid); return (x, y, i, j) => {
  const q = stones(x, y + Math.sin(x * Math.PI * 3) * 0.02, 5.5, 47, 1), id = q.id, dx = q.dx, dy = q.dy, e = q.edge, big = noise(x, y, 1.25, 3); o.ramp = big > 0.68 ? b : big < 0.22 ? c : a;
  const t = Math.atan2(dy, dx), blade = Math.sin(t * 5 + id * 20); o.nx = -dx * 0.85; o.ny = -dy * 0.85 + 0.12; o.off = (blade > 0.35 ? 0.12 : blade < -0.45 ? -0.14 : 0) + (id - 0.5) * 0.16; o.ao = e < 0.1 ? 0.62 : 0.94;
  if (id > 0.988 && Math.hypot(dx, dy) < 0.3) { o.ramp = R.daisy; o.off = 0.1; } void i; void j; }; };
const earth = (r, loose = 0.93, stone = R.cobble) => (x, y) => { o.ramp = r; bump(0, 1.5, x, y, 5, 31); o.off = Math.round((noise(x, y, 4, 5) - 0.5) * 5) / 5 * 0.26; const c = stones(x, y, 6.5, 37); if (c.id > loose && c.edge > 0.32) { o.ramp = stone; o.nx = -c.dx * 1.1; o.ny = -c.dy * 1.1; o.off = 0; } };
const sand = (r, k = 1) => (x, y, i, j) => { o.ramp = r; const w = Math.sin((y * 3 + noise(x, y, 1, 7) * 2.2) * Math.PI * 2), v = Math.cos((y * 3 + noise(x, y, 1, 7) * 2.2) * Math.PI * 2), m = smooth(clamp(noise(x, y, 0.75, 9) * 2 - 0.5)); o.ny = -v * 0.34 * m * k; o.off = w * 0.05 * m + (hash(i, j, 4) > 0.94 ? -0.1 : hash(i, j, 5) > 0.95 ? 0.1 : 0) + (noise(x, y, 2, 11) - 0.5) * 0.12; bump(0, 0.5, x, y, 3, 12); };
const cobbles = (list, joint, f = 4.5, s = 23, mossy = 0) => (x, y) => { const c = stones(x, y, f, s, 0.7), e = c.edge, m = noise(x, y, 2, 29); if (e < 0.13) { o.ramp = m < mossy ? R.moss : joint; o.off = -0.06; o.ao = 0.45; } else { o.ramp = list[Math.floor(c.id * list.length)]; const r = Math.min(1, e / 0.42); o.nx = -c.dx * (1 - r) * 1.7; o.ny = -c.dy * (1 - r) * 1.7; o.off = (hash(Math.floor(c.id * 9999), 1) - 0.5) * 0.22 + (noise(x, y, 11, 7) > 0.8 ? -0.1 : 0); o.ao = 0.7 + 0.3 * r; if (m < mossy * 0.6 && o.ny < 0.1) { o.ramp = R.moss; } } };
// Courses of blocks: `rows` to a tile and `wide` to it, each course set over by half.
const courses = (r, joint, rows, wide, { gap = 1.2, round = 2, rough = 0.5, crack = 0, mossy = 0, vary = 0.2, alt = null } = {}) => (x, y) => {
  const Y = y * rows, row = Math.floor(Y), n = wide * MAC, X = x * wide + (row % 2) * 0.5 + (hash(mod(row, rows * MAC), 3, 5) - 0.5) * 0.18, col = Math.floor(X), id = hash(mod(col, n), mod(row, rows * MAC), 71), u = ((X - col) * PER) / wide, v = ((Y - row) * PER) / rows, W = PER / wide, H = PER / rows, l = Math.min(u, W - u), t = Math.min(v, H - v), e = Math.min(l, t);
  if (e < gap) { o.ramp = noise(x, y, 2, 29) < mossy ? R.moss : joint; o.ao = 0.5; o.off = -0.06; return; }
  o.ramp = alt && id > 0.72 ? alt : r; const k = round + gap; if (l < k) o.nx = (u < W / 2 ? -1 : 1) * 0.65 * (1 - (l - gap) / round); if (t < k) o.ny = (v < H / 2 ? -1 : 1) * 0.65 * (1 - (t - gap) / round);
  bump(0, rough * 2, x, y, 6, 13); o.off = (id - 0.5) * vary * 2 + (noise(x, y, 8, 17) > 0.74 ? -0.08 : 0); o.ao = 0.94;
  if (crack && hash(col, row, 9) < crack) { const c = Math.abs(noise(x, y, 5, 41) - 0.5); if (c < 0.05) { o.off = -0.32; o.ao = 0.5; } }
  if (noise(x, y, 1.5, 29) < mossy && v > H * 0.45) { o.ramp = R.moss; o.off = (noise(x, y, 9, 7) - 0.5) * 0.3; } };
// Boards: `n` to a tile, their ends here and there, grain and nails.
const boards = (r, n = 3, along = 1, { gap = 1, nails = true } = {}) => (X, Y) => {
  const x = along ? X : Y, y = along ? Y : X, B = y * n, b = Math.floor(B), v = ((B - b) * PER) / n, H = PER / n, id = hash(mod(b, n * MAC), 7, 3), shift = id * 4, L = 1.7 + 0, len = MAC / Math.round(MAC / L), a = mod(x + shift, MAC) / len, u = (a - Math.floor(a)) * len * PER, end = Math.min(u, len * PER - u), t = Math.min(v, H - v), q = hash(mod(b, n * MAC), Math.floor(a), 11);
  let ny = 0, nx = 0; o.ramp = r; if (t < gap || end < 0.8) { o.off = -0.3; o.ao = 0.42; } else { if (t < gap + 1.6) ny = (v < H / 2 ? -1 : 1) * 0.5; if (end < 2) nx = (u < 5 ? -1 : 1) * 0.4; const g = noise(x, y + q * 3, 1.5, 19, 14); o.off = (q - 0.5) * 0.3 + (g > 0.68 ? -0.13 : g < 0.22 ? 0.09 : 0); o.ao = 0.96;
    const kx = stones(x, y, 1, 83, 1, n), kd = Math.hypot(kx.dx, kx.dy * 0.6); if (kx.id > 0.8 && kd < 0.14) { o.off = -0.24; } if (nails && end > 2.4 && end < 4.2 && Math.abs(v - H * 0.3) < 0.8) { o.off = -0.36; } }
  if (along) { o.nx = nx; o.ny = ny; } else { o.nx = ny; o.ny = nx; } };
const bark = (r, birch) => (x, y) => { o.ramp = r; if (birch) { bump(0, 0.8, x, y, 3, 5); const s = noise(x, y, 2, 61, 11); if (s > 0.74 && noise(x, y, 5, 62, 3) > 0.42) { o.ramp = R.coal; o.off = 0.05; } else o.off = (noise(x, y, 1, 63, 7) - 0.5) * 0.3; return; } const w = x + (noise(x, y, 2, 65) - 0.5) * 0.16, a = stones(w, y, 6, 67, 0.9, 1.75); if (a.edge < 0.16) { o.off = -0.26; o.ao = 0.5; } else { o.nx = -a.dx * 1.3; o.ny = -a.dy * 0.4; o.off = (a.id - 0.5) * 0.2 + (noise(x, y, 14, 69, 3) > 0.7 ? -0.1 : 0.02); } };
const rings = (r, b) => (x, y) => { const u = x - Math.floor(x) - 0.5, v = y - Math.floor(y) - 0.5, d = Math.hypot(u, v) + (noise(x, y, 3, 5) - 0.5) * 0.05; const m = Math.max(Math.abs(u), Math.abs(v)); if (m > 0.44) { o.ramp = b; o.off = -0.05; o.ao = 0.7; return; } o.ramp = r; const w = Math.sin(d * 46); o.off = w > 0.45 ? -0.18 : 0.02; if (Math.abs(noise(x, y, 4, 9) - 0.5) < 0.03 && d > 0.1) o.off = -0.28; };
const logs = (r, n = 2) => (x, y) => { const Y = y * n, b = Math.floor(Y), t = (Y - b) * 2 - 1; o.ramp = r; o.ny = t * 0.92; o.ao = Math.abs(t) > 0.86 ? 0.35 : 1; const g = noise(x, y, 1.25, 21 + mod(b, 3), 13); o.off = (hash(mod(b, n * MAC), 5) - 0.5) * 0.16 + (g > 0.68 ? -0.16 : g < 0.24 ? 0.08 : 0); if (Math.abs(t) > 0.92) o.off = -0.3; };
const plaster = (r, k = 1) => (x, y) => { o.ramp = r; bump(0, 0.9 * k, x, y, 2, 5); bump(0, 0.6 * k, x, y, 7, 6); o.off = Math.round((noise(x, y, 1.5, 8) - 0.45) * 4) / 4 * 0.16; const c = Math.abs(noise(x, y, 2, 41) - 0.5); if (c < 0.012 && noise(x, y, 1, 42) > 0.6) { o.off = -0.24; } if (noise(x, y, 1, 43) > 0.84 && noise(x, y, 6, 44) > 0.4) o.off -= 0.1; };
const rock = (r, r2) => (x, y) => { const c = stones(x + (noise(x, y, 2, 1) - 0.5) * 0.4, y, 1.5, 51, 1, 2), e = c.edge; o.ramp = c.id > 0.66 ? r2 : r; o.nx = -c.dx * 0.55; o.ny = -c.dy * 0.55; bump(0, 1.6, x, y, 4, 52); bump(0, 0.9, x, y, 10, 53); o.off = (c.id - 0.5) * 0.16 + (noise(x, y, 7, 54) > 0.72 ? -0.08 : 0); if (e < 0.05) { o.off = -0.24; o.ao = 0.55; } };
const ore = (r) => { const base = rock(R.rock, R.rockWarm); return (x, y) => { base(x, y); const c = stones(x, y, 5, 91, 0.9), k = noise(x, y, 1, 93); if (c.id > 0.56 && k > 0.42 && Math.hypot(c.dx, c.dy) < 0.36) { o.ramp = r; o.nx = -c.dx * 2; o.ny = -c.dy * 2; o.off = 0.06; o.ao = 1; o.kind = r === R.coal ? 6 : r === R.gem ? 9 : 4; } else if (c.id > 0.56 && k > 0.42 && Math.hypot(c.dx, c.dy) < 0.48) { o.off -= 0.2; o.ao *= 0.6; } }; };
const shingles = (r, r2, rows = 3, wide = 3) => (x, y) => { const Y = y * rows, b = Math.floor(Y), v = Y - b, X = x * wide + (mod(b, 2)) * 0.5 + hash(mod(b, rows * MAC), 1) * 0.3, c = Math.floor(X), u = X - c, id = hash(mod(c, wide * MAC), mod(b, rows * MAC), 5), low = 0.93 - id * 0.12; o.ramp = id > 0.8 ? r2 : r; if (v > low) { o.off = -0.4; o.ao = 0.35; return; } if (u < 0.07 || u > 0.95) { o.off = -0.26; o.ao = 0.6; return; } o.ny = 0.24 - v * 0.2; o.nx = (u - 0.5) * 0.34; o.off = (id - 0.5) * 0.3 + (v > low - 0.14 ? 0.13 : v < 0.12 ? -0.14 : 0) + (noise(x, y, 13, 8, 4) > 0.72 ? -0.08 : 0); };
const straw = (r, tied = 0) => (x, y) => { o.ramp = r; const a = noise(x, y, 12, 15, 1.5), b = noise(x, y, 9, 16, 1); o.nx = (a - 0.5) * 1.1; o.off = a > 0.66 ? 0.14 : b < 0.3 ? -0.2 : 0; const Y = (y * 2) % 1; if (tied && Math.abs(((y * tied) % 1) - 0.5) < 0.045) { o.ramp = R.earth; o.off = 0; } else if (!tied && Y > 0.92) { o.off = -0.28; o.ao = 0.55; } o.ny = 0.12; };
const leaves = (r) => (x, y) => { const c = stones(x, y, 5, 101, 1), d = Math.hypot(c.dx, c.dy); o.ramp = r; o.nx = -c.dx * 1.35; o.ny = -c.dy * 1.35 - 0.1; o.off = (c.id - 0.5) * 0.34; o.ao = c.edge < 0.12 ? 0.4 : 0.95; if (c.edge < 0.1) o.off -= 0.2; else if (Math.abs(c.dx * 0.8 + c.dy * 0.6) < 0.06 && d < 0.4) o.off += 0.12; };
const furrows = (r) => (x, y) => { const t = Math.sin(x * Math.PI * 6), c = Math.cos(x * Math.PI * 6); o.ramp = r; o.nx = -c * 0.72; o.off = t * 0.14 + (noise(x, y, 7, 5) - 0.5) * 0.2; o.ao = 0.7 + t * 0.28; bump(0, 1, x, y, 7, 8); };
// Grass (or snow) hanging a little over the side of its earth.
const overhang = (top, under) => (x, y, i, j) => { const v = (y - Math.floor(y)) * PER, l = 5 + noise(x, 0, 4, 3) * 5 + (hash(i >> 1, 0, 6) - 0.5) * 5; if (v < l) { top(x, y, i, j); o.ny += 0.1; if (v > l - 2) { o.off -= 0.14; } } else { under(x, y, i, j); if (v < l + 2.5) { o.ao *= 0.55; o.off -= 0.12; } } };
// Plaster between beams: a post on every other block's edge, a rail each course.
const timbered = (p, w) => { const a = plaster(p), b = boards(w, 1, 0, { gap: 0.1, nails: false }); return (x, y, i, j) => { const u = mod(x, 2) * PER, v = mod(y, 2) * PER; const post = u < 4 || u >= 60, rail = v < 3.4 || v >= 60.6, brace = Math.abs(u - v) < 3.4 && x < 2; if (!post && !rail && !brace) { a(x, y, i, j); if (u < 6 || v < 5.5) { o.ao = 0.6; o.off -= 0.1; } } else { b(x, y, i, j); o.nx = u === 0 || u === 60 ? -0.5 : u === 3 || u === 63 ? 0.5 : 0; o.ny = 0; o.off *= 0.7; } }; };

const W3 = Object.fromEntries(Object.entries(WOODS).map(([k, v]) => [k, ramp(...v)])), stoneList = [R.cobble, R.cobble, R.cobbleWarm, R.cobbleBlue];
const dirt = earth(R.earth), RING = { oak: '#b08a58', birch: '#dcc890', pine: '#a07a50', palm: '#d8c090', jungle: '#9a7e4e', acacia: '#c08a50', willow: '#b09a70', cherry: '#c8886a', olive: '#c8b080', frostbirch: '#d8e0e8', cinder: '#7a4a2a', mangrove: '#b08a5a' };
const M = {}; // name -> [top, side, (bottom)]
for (const [k, p] of Object.entries(GROUND)) { const g = grass(p); M[k] = [g, overhang(g, dirt), dirt]; }
for (const k of Object.keys(WOODS)) M[k] = [boards(W3[k], 3, 1), boards(W3[k], 3, 1)];
for (const [k, c] of Object.entries(BARK)) M[`log_${k}`] = [rings(tone(RING[k]), ramp(...c)), bark(ramp(...c), /birch/.test(k))];
for (const [k, c] of Object.entries(LEAF)) M[`leaves_${k}`] = [leaves(ramp(...c)), leaves(ramp(...c))];
const both = (f) => [f, f], snow = sand(R.snow, 0.6), rocky = rock(R.rock, R.rockWarm);
Object.assign(M, {
  dirt: both(dirt), path: [earth(R.path, 0.82), dirt], gravel: both(cobbles([R.gravel, R.gravel, R.cobbleWarm], R.mud, 8, 31)), mud: both(earth(R.mud, 0.97)), clay: both(sand(R.clay, 0.5)), sand: both(sand(R.sand)), snow: [snow, overhang(snow, dirt), dirt], ice: both((x, y) => { o.ramp = R.ice; o.kind = 9; bump(0, 0.5, x, y, 1.5, 4); const c = Math.abs(noise(x, y, 1.5, 9) - 0.5); o.off = c < 0.02 ? 0.26 : noise(x, y, 4, 8) > 0.7 ? 0.07 : 0; }),
  stone: both(rocky), bedrock: both((x, y) => { rocky(x, y); o.ramp = R.coal; }), coal_ore: both(ore(R.coal)), iron_ore: both(ore(R.iron)), gold_ore: both(ore(R.gold)), gem_ore: both(ore(R.gem)),
  farmland: [furrows(R.earth), dirt], farmland_wet: [furrows(R.mud), dirt], peat: both(earth(R.mud, 0.99)), scorched: both(earth(R.coal, 0.97)), basalt: both(rock(R.coal, R.rock)),
  cobblestone: both(cobbles(stoneList, R.mortar, 4)), mossy_cobblestone: both(cobbles(stoneList, R.mortar, 4, 23, 0.55)), stone_bricks: both(courses(R.cobble, R.mortar, 2, 1.25, { alt: R.cobbleWarm })), mossy_bricks: both(courses(R.cobble, R.mortar, 2, 1.25, { mossy: 0.5, alt: R.cobbleWarm })), cracked_bricks: both(courses(R.cobble, R.mortar, 2, 1.25, { crack: 0.6, alt: R.cobbleBlue })), cut_stone: both(courses(R.cobbleWarm, R.mortar, 1.5, 1, { alt: R.cobble, vary: 0.12 })),
  bricks: both(courses(R.brick, R.brickDark, 6, 2.5, { gap: 0.5, round: 1, alt: R.brickDark, vary: 0.26 })), flagstone: both(cobbles([R.path, R.cobbleWarm, tone('#a65e3c')], R.mortar, 2, 33)), sandstone: both(courses(R.stoneSand, R.stoneSand, 1.5, 1, { vary: 0.1, rough: 0.8 })), marble: both((x, y) => { courses(R.marble, R.marble, 1, 1, { vary: 0.05, rough: 0.1, round: 1.4 })(x, y); const v = Math.abs(noise(x + noise(x, y, 2, 4) * 0.5, y, 1.5, 6) - 0.5); if (v < 0.02) o.off -= 0.2; o.kind = 6; }),
  plaster: both(plaster(R.plaster)), adobe: both(plaster(R.adobe, 1.6)), ash_plaster: both(plaster(tone('#a89c94'))), timber: [boards(W3.planks_dark, 3), timbered(R.plaster, W3.planks_dark)], cob: both(plaster(R.adobe, 2)),
  log_wall: [boards(W3.planks_dark, 3), logs(W3.planks_dark)], thatch: both(straw(R.thatch)), hay_bale: [straw(R.hay), straw(R.hay, 1)], roof_reed: both(straw(R.thatch)), roof_red: both(shingles(R.tileRed, R.brickDark)), roof_slate: both(shingles(R.tileBlue, R.cobbleBlue)), roof_wood: both(shingles(R.shake, W3.planks_dark)), roof_green: both(shingles(R.tileGreen, R.tileBlue)), roof_snow: both(snow), roof_terracotta: both(shingles(tone('#c07048'), R.tileRed)), roof_jade: both(shingles(R.tileGreen, tone('#58a088'))), roof_moss: both(grass(GROUND.moss)), roof_turf: both(grass(GROUND.grass)),
  counter: [boards(W3.planks, 2), boards(W3.planks_dark, 2, 0)], root_wall: both(bark(ramp(...BARK.mangrove))), basalt_bricks: both(courses(R.coal, R.rock, 2, 1.25)), travertine: both(courses(R.stoneSand, R.mortar, 1, 1, { vary: 0.08 })), drystone: both(cobbles([R.cobble, R.cobbleWarm], R.coal, 3)), shell_sand: both(sand(R.sand)), cinder: both(earth(R.coal, 0.9)), ash: both(sand(R.gravel, 0.6)), glass: both((x, y) => { o.ramp = R.ice; o.kind = 9; void x; void y; }),
});
export const SOFT = new Set([...Object.keys(GROUND), 'dirt', 'path', 'gravel', 'mud', 'clay', 'sand', 'snow', 'stone', 'peat', 'scorched', 'shell_sand', 'cinder', 'ash', 'cobblestone', 'flagstone', 'farmland', 'farmland_wet']); // where one gives way to another with a wandering edge
export const drawnHere = (name) => name in M;

// One face's square of a stuff into `out` (the shader's two pictures): `put(i, j,
// lean and light, what it is)`.
export function paint(name, face, put) {
  const m = M[name], f = m[face === 'top' ? 0 : face === 'bottom' && m[2] ? 2 : 1];
  for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) { o.nx = o.ny = 0; o.ao = 1; o.off = 0; o.kind = 1; f((i + 0.5) / PER, (j + 0.5) / PER, i, j); const l = Math.hypot(o.nx, o.ny, 1); put(i, j, 128 + (127 * o.nx) / l, 128 + (127 * o.ny) / l, 255 * clamp(o.ao), o.ramp, clamp(128 + 255 * o.off, 0, 255), o.kind); }
}

// A picture of the game's own that has no drawing here: `at(i, j)` gives
// [r, g, b, a], `w` by `h` of them. Its light is taken for its lean, and its
// colours are sorted into ramps. Clear dots stay clear (kind 255).
export function relief(at, w, h, wrap, put, solid = 1) {
  const seen = new Map(), lum = ([r, g, b]) => 0.3 * r + 0.55 * g + 0.15 * b, groups = [], get = (i, j) => (wrap ? at(mod(i, w), mod(j, h)) : at(clamp(i, 0, w - 1), clamp(j, 0, h - 1)));
  const group = (c) => { const k = (c[0] >> 3 << 10) | (c[1] >> 3 << 5) | (c[2] >> 3); if (seen.has(k)) return seen.get(k); const L = Math.max(16, lum(c)), n = [c[0] / L, c[1] / L, c[2] / L]; let g = groups.find((q) => Math.hypot(...q.n.map((v, i) => v - n[i])) < 0.55); if (!g) groups.push((g = { n, sum: [0, 0, 0], c: 0 })); seen.set(k, g); return g; };
  for (let j = 0; j < h; j += 2) for (let i = 0; i < w; i += 2) { const c = get(i, j); if (c[3] < 100) continue; const g = group(c); for (let k = 0; k < 3; k++) g.sum[k] += c[k]; g.c++; }
  for (const g of groups) { g.mean = g.sum.map((v) => v / Math.max(1, g.c)); g.r = tone(hexOf(g.mean.map((v) => Math.round(v / 10) * 10))); g.L = lum(g.mean); }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = get(i, j); if (c[3] < 100) { put(i, j, 128, 128, 255, 0, 128, 255); continue; } const g = group(c), L = lum(c), a = (di, dj) => { const q = get(i + di, j + dj); return q[3] < 100 ? L : lum(q); }, nx = clamp((a(-2, 0) - a(2, 0)) / 90, -0.6, 0.6), ny = clamp((a(0, -2) - a(0, 2)) / 90, -0.6, 0.6), l = Math.hypot(nx, ny, 1); put(i, j, 128 + (127 * nx) / l, 128 + (127 * ny) / l, 255 * clamp(0.9 + (L - g.L) / 160, 0.45, 1), g.r ?? tone(hexOf(c)), clamp(128 + ((L - (g.L ?? L)) / 200) * 255, 30, 225), solid); }
}
// A block's face: four pictures of it (`px(v, x, y)`) set out over the square.
export const translate = (px, w, h, put) => relief((i, j) => px((Math.floor(i / PER) + Math.floor(j / PER) * MAC) % 4, Math.min(w - 1, Math.floor(((i % PER) / PER) * w)), Math.min(h - 1, Math.floor(((j % PER) / PER) * h))), SIDE, SIDE, true, put);
