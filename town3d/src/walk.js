// Finding the way: the outdoors as a grid of half tiles, what stands in it
// left out, and paths over it pulled straight.
import { S } from './place.js';

export function makeWays(town, solids, height) {
  const G = S / 2, W = town.w * 2, D = town.d * 2, no = new Uint8Array(W * D);
  for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) { const x = (i + 0.5) * G, z = (j + 0.5) * G; if (height.at(x, z) < -0.2) no[j * W + i] = 1; }
  for (const b of solids) { const r = 0.3; for (let j = Math.max(0, Math.floor((b.z0 - r) / G)); j <= Math.min(D - 1, Math.floor((b.z1 + r) / G)); j++) for (let i = Math.max(0, Math.floor((b.x0 - r) / G)); i <= Math.min(W - 1, Math.floor((b.x1 + r) / G)); i++) { const x = (i + 0.5) * G, z = (j + 0.5) * G; if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) no[j * W + i] = 1; } }
  const cell = (x, z) => [Math.max(0, Math.min(W - 1, Math.floor(x / G))), Math.max(0, Math.min(D - 1, Math.floor(z / G)))];
  const near = (x, z) => { const [a, b] = cell(x, z); for (let r = 0; r < 12; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r) { const X = a + i, Z = b + j; if (X >= 0 && Z >= 0 && X < W && Z < D && !no[Z * W + X]) return Z * W + X; } return -1; };
  const clear = (x0, z0, x1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.2); for (let k = 0; k <= n; k++) { const [a, b] = cell(x0 + ((x1 - x0) * k) / n, z0 + ((z1 - z0) * k) / n); if (no[b * W + a]) return false; } return true; };
  return {
    open: (x, z) => { const [a, b] = cell(x, z); return !no[b * W + a]; },
    path(x0, z0, x1, z1) {
      const s = near(x0, z0), e = near(x1, z1); if (s < 0 || e < 0) return null; const from = new Int32Array(W * D).fill(-1), q = [e]; from[e] = e;
      for (let h = 0; h < q.length && from[s] < 0; h++) { const c = q[h], x = c % W, z = (c / W) | 0; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const X = x + i, Z = z + j; if (X < 0 || Z < 0 || X >= W || Z >= D) continue; const n = Z * W + X; if (no[n] || from[n] >= 0 || (i && j && (no[z * W + X] || no[Z * W + x]))) continue; from[n] = c; q.push(n); } }
      if (from[s] < 0) return null; const raw = [[x0, z0]]; for (let c = s; c !== e; c = from[c]) raw.push([((c % W) + 0.5) * G, (((c / W) | 0) + 0.5) * G]); raw.push([((e % W) + 0.5) * G, (((e / W) | 0) + 0.5) * G]);
      const out = [raw[0]]; for (let i = 0; i < raw.length - 1;) { let k = raw.length - 1; while (k > i + 1 && !clear(...raw[i], ...raw[k])) k--; out.push(raw[k]); i = k; } return out.slice(1);
    },
  };
}
