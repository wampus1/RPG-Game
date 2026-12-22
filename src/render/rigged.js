// (Round 158) The masters built in space on a skeleton (art/*.mjs, with
// ArtSystem's `sculpt`; see tools/art.mjs) and seen dead level: every frame
// of what they do posed and lit whole, as one body, rather than cut in
// pieces and turned about their hinges. Here: how those frames are kept
// (packed small: some twenty to a master), and which is shown when.
import { Px, hex } from './pixel.js';

// ------------------------------------------------------------ unpacking
// Deflate, undone (RFC 1951): all of it there is to it. (A browser's own
// only answers later, and a master's wanted now.)
const LEN = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
const LENX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DIST = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
const DISTX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
const ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
function tree(lens) {
  const count = new Uint16Array(16);
  for (const l of lens) count[l]++;
  count[0] = 0;
  const at = new Uint16Array(16);
  for (let i = 1; i < 16; i++) at[i] = at[i - 1] + count[i - 1];
  const symbols = new Uint16Array(lens.length);
  lens.forEach((l, i) => {
    if (l) symbols[at[l]++] = i;
  });
  return { count, symbols };
}
export function inflate(src, size) {
  const out = new Uint8Array(size);
  let n = 0;
  let pos = 0;
  let bit = 0;
  const bits = (k) => {
    let v = 0;
    for (let i = 0; i < k; i++) {
      v |= ((src[pos] >> bit) & 1) << i;
      if (++bit === 8) {
        bit = 0;
        pos++;
      }
    }
    return v;
  };
  const symbol = (t) => {
    let code = 0;
    let first = 0;
    let index = 0;
    for (let l = 1; l < 16; l++) {
      code |= bits(1);
      const c = t.count[l];
      if (code - c < first) return t.symbols[index + (code - first)];
      index += c;
      first = (first + c) << 1;
      code <<= 1;
    }
    throw new Error('bad packing');
  };
  for (let last = 0; !last;) {
    last = bits(1);
    const type = bits(2);
    if (type === 0) {
      if (bit) {
        bit = 0;
        pos++;
      }
      const len = src[pos] | (src[pos + 1] << 8);
      out.set(src.subarray(pos + 4, pos + 4 + len), n);
      pos += 4 + len;
      n += len;
      continue;
    }
    let lit;
    let dist;
    if (type === 1) {
      lit = tree(Array.from({ length: 288 }, (_, i) => (i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8)));
      dist = tree(new Array(30).fill(5));
    } else {
      const nl = bits(5) + 257;
      const nd = bits(5) + 1;
      const nc = bits(4) + 4;
      const cl = new Array(19).fill(0);
      for (let i = 0; i < nc; i++) cl[ORDER[i]] = bits(3);
      const ct = tree(cl);
      const lens = [];
      while (lens.length < nl + nd) {
        const s = symbol(ct);
        if (s < 16) lens.push(s);
        else {
          const v = s === 16 ? lens[lens.length - 1] : 0;
          for (let r = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); r > 0; r--) lens.push(v);
        }
      }
      lit = tree(lens.slice(0, nl));
      dist = tree(lens.slice(nl));
    }
    for (;;) {
      const s = symbol(lit);
      if (s === 256) break;
      if (s < 256) {
        out[n++] = s;
        continue;
      }
      const len = LEN[s - 257] + bits(LENX[s - 257]);
      const d = symbol(dist);
      const back = DIST[d] + bits(DISTX[d]);
      for (let i = 0; i < len; i++, n++) out[n] = out[n - back];
    }
  }
  return out;
}

const unpacked = new Map();
function bytesOf(A) {
  let b = unpacked.get(A);
  if (!b) {
    const s = atob(A.data);
    const src = Uint8Array.from(s, (c) => c.charCodeAt(0));
    b = inflate(src, A.w * A.h * A.n);
    unpacked.set(A, b);
  }
  return b;
}

// Frame `n` of a master's, on a square of its `size` with its feet's middle
// at (ax, ay); in other colours if it has some for how it is (`look`).
export function wholePx(A, n, look = '') {
  const p = new Px(A.size, A.size);
  const b = bytesOf(A);
  const pal = ((look && A.looks && A.looks[look]) || A.pal).map((c) => (c ? hex(c) : null));
  const base = n * A.w * A.h;
  for (let y = 0; y < A.h; y++) {
    for (let x = 0; x < A.w; x++) {
      const c = pal[b[base + y * A.w + x]];
      if (!c) continue;
      const i = ((y + A.y) * A.size + x + A.x) * 4;
      p.d[i] = c[0];
      p.d[i + 1] = c[1];
      p.d[i + 2] = c[2];
      p.d[i + 3] = A.alpha || 255;
    }
  }
  return p;
}

// ------------------------------------------------------------ which frame
// What each of its moves (see bossanim.js) is drawn by, the first of these
// it has. A run of frames goes by over the length of the move.
const MOVES = {
  strike: ['strike'], smash: ['smash', 'strike'], slam: ['slam', 'smash', 'strike'], throw: ['throw', 'strike'],
  breath: ['breath', 'roar'], beam: ['breath', 'cast', 'roar'], cast: ['cast', 'roar'], summon: ['cast', 'roar'],
  roar: ['roar'], emerge: ['emerge', 'roar'], charge: ['charge', 'walk'], flinch: ['hurt'],
};
const at = (g, k) => g[0] + Math.min(g[1] - 1, Math.max(0, Math.floor(k * g[1])));
export function wholeFrame(A, e, M, phase, st = {}) {
  const G = A.groups;
  if (e.dying !== undefined && G.hurt) return at(G.die || G.hurt, Math.min(1, e.dying));
  for (const k of Object.keys(st)) if (st[k] && G[k] && !MOVES[k] && k !== 'walk' && k !== 'wind') return at(G[k], phase);
  if (M && M.k) {
    const g = (MOVES[M.k] || []).map((n) => G[n]).find(Boolean);
    if (g) return at(g, M.t / M.dur);
  }
  if (e.windup && !e.windup.dash && G.wind) return at(G.wind, e.windup.t / Math.max(0.05, e.windup.dur));
  if (e.moving && G.walk) return at(G.walk, phase);
  return at(G.idle, phase);
}
// Where something of its is in frame `n` (its head, its mouth, the end of
// its blade), from its feet's middle; for what comes off it.
export const markOf = (A, n, name) => {
  const m = A.marks || {};
  const list = m[name] || m[name.replace(/[NF0-9]+$/, '')] || m.head;
  return list ? list[n] : [0, -A.h / 2];
};
