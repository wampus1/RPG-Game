// (Round 158) The masters built in space on a skeleton (art/*.mjs, with
// ArtSystem's `sculpt`; see tools/art.mjs) and seen dead level: every frame
// of what they do posed and lit whole, as one body, rather than cut in
// pieces and turned about their hinges. Here: how those frames are kept
// (packed small, see pixcode.js: some fifty to a master), and which is shown when.
import { Px, hex } from './pixel.js';
import { unpacker, bitsFor } from './pixcode.js';

const unpacked = new Map();
// (The frames of it up to the `n`th.)
function bytesOf(A, n) {
  let b = unpacked.get(A);
  if (!b) {
    b = unpacker(Uint8Array.from(atob(A.data), (c) => c.charCodeAt(0)), A.w, A.w * A.h * A.n, bitsFor(A.pal.length));
    unpacked.set(A, b);
  }
  return b((n + 1) * A.w * A.h);
}

// Frame `n` of a master's, on a square of its `size` with its feet's middle
// at (ax, ay); in other colours if it has some for how it is (`look`).
export function wholePx(A, n, look = '', colours = null) {
  const p = new Px(A.size, A.size);
  const b = bytesOf(A, n);
  const pal = (colours || (look && A.looks && A.looks[look]) || A.pal).map((c) => (c ? hex(c) : null));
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
