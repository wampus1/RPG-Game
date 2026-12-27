// The ground of the town, drawn once when it's loaded: every texel of it says
// what it is (a cobble, moss, a blade of grass), how it leans and how much sky
// it sees, in the form ArtSystem's ink shader reads. So the light falls on it
// as on everything else, and no two yards of it are the same.
import * as THREE from 'three';
import { inkMaterial } from '../vendor/artsystem-ink.js';
import { S } from './place.js';

export const MARGIN = 12; // tiles of country drawn round the town
const PER = 26; // texels to a tile

const hash = (x, y, s = 0) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const smooth = (t) => t * t * (3 - 2 * t);
export function noise(x, y, s = 0) {
  const X = Math.floor(x), Y = Math.floor(y), u = smooth(x - X), v = smooth(y - Y), a = hash(X, Y, s), b = hash(X + 1, Y, s), c = hash(X, Y + 1, s), d = hash(X + 1, Y + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
// Stones laid side by side: which one's here, how far it is to its edge, and
// which way its middle lies.
const cell = { id: 0, edge: 0, dx: 0, dy: 0 };
function stones(x, y, s, loose = 0.8) {
  const X = Math.floor(x), Y = Math.floor(y); let f1 = 9, f2 = 9;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const a = X + i, b = Y + j, dx = a + 0.5 + (hash(a, b, s) - 0.5) * loose - x, dy = b + 0.5 + (hash(a, b, s + 1) - 0.5) * loose - y, d = Math.sqrt(dx * dx + dy * dy);
    if (d < f1) { f2 = f1; f1 = d; cell.id = hash(a, b, s + 2); cell.dx = dx; cell.dy = dy; } else if (d < f2) f2 = d;
  }
  cell.edge = f2 - f1; return cell;
}
// Ramps from dark to light; shadows lean to blue, lights to yellow.
const RAMPS = [
  ['#2a3140', '#454c5c', '#6a7078', '#8f9290', '#b0ada0', '#cfc8b2'], // 0 cobble
  ['#332f3c', '#544c54', '#7a6e6a', '#9f9080', '#c0ad92', '#ddcca8'], // 1 cobble, warm
  ['#262c3c', '#3c4656', '#5a6672', '#7c8a90', '#9ca8a4', '#bcc4b4'], // 2 cobble, blue
  ['#2c2230', '#443432', '#604a3c', '#80644a', '#a0825c', '#bea074'], // 3 earth
  ['#30283a', '#4e4242', '#72604e', '#968062', '#b69e78', '#d4bf94'], // 4 path
  ['#1c3034', '#2c4c38', '#42703c', '#628e42', '#88ac4c', '#b0c860'], // 5 grass
  ['#1a2c38', '#264640', '#366444', '#508248', '#74a04e', '#9cbc5c'], // 6 grass in the shade
  ['#2c3430', '#4a5434', '#70763c', '#969648', '#bab45a', '#d8d078'], // 7 grass gone dry
  ['#1e3030', '#30503a', '#4a7044', '#6c9048', '#94ac54', '#bcc86c'], // 8 moss
  ['#1c2438', '#2c3a48', '#42545a', '#5e6e68', '#7c8674', '#9a9e80'], // 9 the bed of a pond
  ['#3c1c28', '#6c2c30', '#a04834', '#cc7440', '#e8a454', '#f8d080'], // 10 fallen leaves
  ['#5a5a78', '#8a8ca4', '#b8bcc4', '#dcdcd4', '#f4f0dc', '#fffce8'], // 11 daisies
];

export function groundMaps(town) {
  const TW = town.w + MARGIN * 2, TD = town.d + MARGIN * 2, W = TW * PER, H = TD * PER, rows = RAMPS.length, w = W * 2, h = H + rows + 1, px = new Uint8Array(w * h * 4).fill(255);
  const kind = (x, z) => { const X = Math.max(0, Math.min(town.w - 1, x)), Z = Math.max(0, Math.min(town.d - 1, z)), k = town.rows[Z][X]; return x !== X || z !== Z ? (z === Z && k !== 'w' && k !== 'c' ? k : 'g') : k; };
  const wheat = new Set(town.things.filter(([n]) => /crop/.test(n)).map(([, x, z]) => `${x},${z}`)), field = (x, z) => [...wheat].some((q) => { const [a, b] = q.split(',').map(Number); return Math.abs(a - x) <= 1.6 && Math.abs(b - z) <= 0.6; });
  const walls = new Float32Array(TW * TD * 16).fill(9); // how near a house stands, in quarter tiles
  for (let j = 0; j < TD * 4; j++) for (let i = 0; i < TW * 4; i++) { const x = (i + 0.5) / 4 - MARGIN, z = (j + 0.5) / 4 - MARGIN; for (const b of town.buildings) { const dx = Math.max(b.x - x, x - b.x - b.w, 0), dz = Math.max(b.z - z, z - b.z - b.d, 0), d = Math.hypot(dx, dz); if (d < walls[j * TW * 4 + i]) walls[j * TW * 4 + i] = d; } }
  let nx = 0, nz = 0, ao = 1, ramp = 0, off = 0, k = 1;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = (i + 0.5) / PER - MARGIN, z = (j + 0.5) / PER - MARGIN, big = noise(x * 1.3, z * 1.3, 3), mid = noise(x * 4.1, z * 4.1, 5), fine = noise(x * 11, z * 11, 7);
    // where one ground gives way to another the edge wanders
    const jx = (noise(x * 1.7, z * 1.7, 11) - 0.5) * 0.9 + (noise(x * 7, z * 7, 13) - 0.5) * 0.5, jz = (noise(x * 1.7, z * 1.7, 17) - 0.5) * 0.9 + (noise(x * 7, z * 7, 19) - 0.5) * 0.5;
    const g = kind(Math.floor(x + jx), Math.floor(z + jz)), near = walls[Math.floor((z + MARGIN) * 4) * TW * 4 + Math.floor((x + MARGIN) * 4)];
    nx = nz = 0; ao = 1; off = 0; k = 1;
    if (g === 'c') {
      const c = stones(x * 4.4, z * 4.4, 23), e = c.edge;
      if (e < 0.13) { const m = noise(x * 2.2, z * 2.2, 29) + (near < 0.8 ? 0.2 : 0); ramp = m > 0.62 ? 8 : 3; off = m > 0.62 ? (fine - 0.5) * 0.3 : -0.08; ao = 0.5; }
      else { ramp = c.id < 0.5 ? 0 : c.id < 0.8 ? 1 : 2; const r = Math.min(1, e / 0.42); nx = -c.dx * (1 - r) * 1.7; nz = -c.dy * (1 - r) * 1.7; off = (hash(Math.floor(c.id * 9999), 1) - 0.5) * 0.2 + (fine > 0.8 ? -0.1 : 0); ao = 0.7 + 0.3 * r; }
    } else if (g === 'p' || g === 'd') {
      ramp = g === 'p' ? 4 : 3; nx = (noise(x * 5 + 0.3, z * 5, 31) - noise(x * 5 - 0.3, z * 5, 31)) * 0.9; nz = (noise(x * 5, z * 5 + 0.3, 31) - noise(x * 5, z * 5 - 0.3, 31)) * 0.9; off = Math.round((mid - 0.5) * 5) / 5 * 0.24;
      if (g === 'd' && field(x, z)) { const r = Math.sin(z * Math.PI * 5); nz = Math.cos(z * Math.PI * 5) * 0.55; off += r * 0.1; ramp = 3; }
      const c = stones(x * 6.5, z * 6.5, 37); if (c.id > (g === 'p' ? 0.8 : 0.93) && c.edge > 0.34) { ramp = c.id > 0.95 ? 1 : 0; nx = -c.dx * 1.1; nz = -c.dy * 1.1; off = 0; }
      else if (noise(x * 3, z * 3, 41) > 0.8 && fine > 0.45) { ramp = 5; off = (fine - 0.6) * 0.4; }
    } else if (g === 'w') {
      ramp = 9; off = (mid - 0.5) * 0.3; const c = stones(x * 5, z * 5, 43); if (c.id > 0.66 && c.edge > 0.25) { ramp = 2; nx = -c.dx; nz = -c.dy; }
    } else {
      // Grass: tufts, each a small fan of blades lit from its own side.
      const c = stones(x * 5.6, z * 5.6 + Math.sin(x * 9) * 0.12, 47, 1); ramp = big > 0.66 ? 6 : big < 0.24 ? 7 : 5;
      const a = Math.atan2(c.dy, c.dx), blade = Math.sin(a * 5 + c.id * 20); nx = -c.dx * 0.85; nz = -c.dy * 0.85 + 0.12; off = (blade > 0.35 ? 0.12 : blade < -0.45 ? -0.14 : 0) + (c.id - 0.5) * 0.16; ao = c.edge < 0.1 ? 0.62 : 0.94;
      if (c.id > 0.985 && Math.hypot(c.dx, c.dy) < 0.3) { ramp = 11; off = 0.1; }
      else if (noise(x * 0.6, z * 0.6, 53) > 0.7 && hash(Math.floor(i / 3), Math.floor(j / 2), 59) > 0.955) { ramp = 10; off = 0; }
    }
    if (near < 0.5) { ao *= 0.55 + near * 0.9; }
    const l = Math.hypot(nx, nz, 1), q = (j * w + i) * 4, r = q + W * 4;
    px[q] = 128 + (127 * nx) / l; px[q + 1] = 128 + (127 * nz) / l; px[q + 2] = 255 * ao;
    px[r] = ramp; px[r + 1] = Math.max(0, Math.min(255, 128 + 255 * off)); px[r + 2] = k;
  }
  RAMPS.forEach((c, y) => { for (let x = 0; x < 64; x++) { const v = parseInt(c[Math.min(5, Math.floor(((x + 0.5) / 64) * 6.4))].slice(1), 16), q = ((H + y) * w + x) * 4; px[q] = v >> 16; px[q + 1] = (v >> 8) & 255; px[q + 2] = v & 255; } });
  const last = (h - 1) * w * 4; px.set([W >> 8, W & 255, 0, 255, H >> 8, H & 255, 0, 255, 0, rows, 0, 255], last);
  const t = new THREE.DataTexture(px, w, h, THREE.RGBAFormat); t.needsUpdate = true; return { t, kind, TW, TD };
}

export function makeGround(town, height) {
  const { t, kind, TW, TD } = groundMaps(town), out = new THREE.Group(), FAR = 60, pos = [], uv = [], nor = [], tan = [], ix = [];
  // Beyond the margin it's the grass of the margin over and over.
  const spare = []; for (let z = -MARGIN; z < town.d + MARGIN; z++) for (let x = -MARGIN; x < town.w + MARGIN; x++) if ((x < -2 || z < -2 || x > town.w + 1 || z > town.d + 1) && [0, 1, -1].every((d) => kind(x + d, z) === 'g' && kind(x, z + d) === 'g')) spare.push([x, z]);
  for (let z = -FAR; z < town.d + FAR; z++) for (let x = -FAR; x < town.w + FAR; x++) {
    const inside = x >= -MARGIN && z >= -MARGIN && x < town.w + MARGIN && z < town.d + MARGIN, [a, b] = inside ? [x, z] : spare[Math.floor(hash(x, z, 61) * spare.length)], n = pos.length / 3;
    for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { pos.push((x + i) * S, height.corner(x + i, z + j), (z + j) * S); uv.push((a + i + MARGIN) / TW, (b + j + MARGIN) / TD); nor.push(0, 1, 0); tan.push(1, 0, 0, -1); }
    ix.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('tangent', new THREE.Float32BufferAttribute(tan, 4)); g.setIndex(ix);
  const m = new THREE.Mesh(g, inkMaterial(t, { name: 'ground' }, { follow: 0 })); m.receiveShadow = true; out.add(m); return out;
}
