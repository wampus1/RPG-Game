// (Round 159) Hair and beards, front on, a head at a time: what hangs
// behind (drawn first), and what's over the brow and down the front.
import { shade, mix, hex } from '../pixel.js';
import { CX, noise, poly, sym, oval, stroke, moved, cut, ball } from './board.js';

// Hair catches light in a band, and falls in strands from the crown
// (`ox`, `oy`) or straight down.
const strands = (ox, oy, seed, amp = 0.75, halo = 13) => {
  const B = ball(CX - 2, 40, 25, 27, 2.1, -0.2);
  return (x, y) => {
    const dx = x + 0.5 - ox;
    const dy = y + 0.5 - oy;
    const r = Math.hypot(dx, dy);
    const a = Math.atan2(dy, dx) + Math.sin(r * 0.16 + seed) * 0.05;
    const n = noise(Math.floor(a * 9.5), seed);
    return B(x, y) + (n - 0.5) * 2 * amp + (n > 0.25 ? 1.3 * Math.exp(-(((r - halo - n * 3) / 3) ** 2)) : 0) - (n < 0.1 ? 0.9 : 0);
  };
};
const fall = (cx, rx, seed, b = 0, amp = 0.8, sway = 1.3) => (x, y) => {
  const u = (x + 0.5 - cx) / rx;
  const n = noise(Math.floor((x + Math.sin(y * 0.11 + seed + u) * sway) / 1.7), seed);
  return -0.7 * u + 0.35 * Math.sqrt(Math.max(0, 1 - u * u)) - 0.1 + b + (n - 0.5) * 2 * amp - (n < 0.12 ? 0.7 : 0) + (y > 88 ? -0.4 : 0);
};
const L = (l) => l.map(([x, y, s]) => [CX + x, y, s]);
const mirror = (l) => l.map(([x, y, s]) => [-x, y, s]);

function kit(b, look, skinSt, F) {
  const st = b.stuff(look.hair, 'hair');
  const tie = b.stuff(look.accent || '#b03030');
  const h = {
    b, st, tie, skin: skinSt, F, child: F.jaw === 'child',
    lay(m, light, line = 1, to = st) {
      b.tone(cut(moved(m, 1, 2), m), -1.2, [skinSt]);
      b.fill(m, to, light, line);
      return m;
    },
    // Over the scalp, down to `low` before the ears, its edge on the brow
    // `line` (left to right).
    scalp({ up = 0, side = 0, low = 47, line, from = [0, 19], seed = 3, amp, halo } = {}) {
      const o = [[17.4, low], [19.8 + side, 42], [20.6 + side, 34], [17.6 + side, 24.5 - up * 0.7], [10, 18.4 - up], [0, 16.8 - up]];
      const m = poly(L([...mirror(o), ...o.slice(0, 5).reverse(), [14.8, low - 1.4], [15.4, 41], ...line.slice().reverse(), [-15.4, 41], [-14.8, low - 1.4]]));
      return h.lay(m, strands(CX + from[0], from[1] - up, seed, amp, halo));
    },
    // A lock, tapering: `pts` from the middle.
    lock(pts, w, light, line = 1, to = st) {
      return h.lay(stroke(L(pts), w), light ?? fall(CX + pts[0][0], 8, 5), line, to);
    },
    // A plait: links down a line.
    plait(x, y0, y1, w, lean = 0, end = true) {
      const n = Math.round((y1 - y0) / 4.4);
      for (let i = 0; i < n; i++) {
        const y = y0 + i * 4.4;
        const X = CX + x + lean * i + (i % 2 ? 0.8 : -0.8);
        b.fill(oval(X, y, w * (1 - i * 0.035), 3.3, i % 2 ? 0.5 : -0.5), st, ball(X - 0.6, y - 0.8, w, 3.6, 2.4), 1);
      }
      if (end) {
        const y = y0 + n * 4.4 - 1;
        b.fill(stroke([[CX + x + lean * n, y], [CX + x + lean * n, y + 5]], [w * 1.2, 1]), st, 0, 1);
        b.fill(oval(CX + x + lean * n, y, w * 0.72, 1.7), tie, ball(CX + x + lean * n, y, w, 2.4, 2), 1);
      }
    },
    curls(list, r, seed = 2) {
      for (const [i, [x, y]] of list.entries()) {
        const q = r * (0.85 + noise(i, seed) * 0.3);
        b.fill(oval(CX + x, y, q, q), st, ball(CX + x - 0.4, y - 0.4, q + 1, q + 1, 2.6, -0.5 + (30 - y) * 0.02 - x * 0.02), 0.5);
        b.mark([[CX + x - q * 0.3, y + q * 0.1], [CX + x + q * 0.3, y + q * 0.3], [CX + x + q * 0.2, y - q * 0.4]], 1.4, 1, [st]);
      }
    },
  };
  return h;
}

// Fringes: along the brow, from their right to their left as we see it.
const FRINGE = {
  back: [[-14.4, 33], [-10, 27.6], [0, 25.6], [10, 27.6], [14.4, 33]],
  messy: [[-14.6, 37], [-12, 33], [-9, 35.4, 1], [-7, 30.4], [-3, 34, 1], [0, 30], [4, 33, 1], [7, 29.6], [11, 34.4, 1], [13, 32], [14.8, 37]],
  side: [[-14.8, 37], [-11, 35], [-4, 32.6], [3, 28.6], [6.4, 25.4, 1], [10, 28], [14.6, 36]],
  middle: [[-14.8, 41], [-13, 35], [-7, 29], [0, 25, 1], [7, 29], [13, 35], [14.8, 41]],
  blunt: [[-14.8, 38.4], [-9, 37.6], [0, 37.2], [9, 37.6], [14.8, 38.4]],
  high: [[-14.6, 32], [-11, 25.6], [-4, 23.6], [4, 23.6], [11, 25.6], [14.6, 32]],
  swept: [[-15, 42], [-13, 40], [-6, 37.6], [2, 32.6], [8, 25.6, 1], [11, 28.6], [14.8, 37]],
};
const behind = (h, half, seed = 7, b = -1) => h.lay(sym(half), fall(CX, 26, seed, b), 1);
const LONG = [[0, 18], [15, 21], [21.4, 32], [22.4, 48], [23, 66], [22, 82], [17, 92, 1], [0, 90]];
// (Locks that come forward over the shoulders.)
const forward = (h, x = 18, low = 88, w = [6, 7.4, 1.6], seed = 4) => {
  for (const s of [-1, 1]) h.lock([[s * (x + 0.4), 40], [s * (x + 1.2), 58], [s * (x - 1.4), 74], [s * (x - 0.6), low]], w, fall(CX + s * x, 7, seed + s));
};

export const HAIR = {
  short: { front: (h) => h.scalp({ line: FRINGE.messy, up: 0.6 }) },
  sidepart: {
    front: (h) => {
      h.scalp({ line: FRINGE.side, up: 1.4, from: [7, 19], halo: 15 });
      h.b.crease(L([[7, 16.4], [6.6, 25]]), 1, -1.6, [h.st]);
    },
  },
  long: {
    back: (h) => behind(h, LONG),
    front: (h) => {
      h.scalp({ line: FRINGE.middle, low: 50, up: 0.4 });
      forward(h);
    },
  },
  wavy: {
    back: (h) => behind(h, [[0, 18], [16, 20.6], [22.6, 31], [22, 40], [25, 50], [23, 60], [26, 70], [22, 80], [0, 82]]),
    front: (h) => {
      h.scalp({ line: FRINGE.side, up: 1.4, side: 0.8, low: 50, from: [6, 19] });
      for (const s of [-1, 1]) h.lock([[s * 18, 40], [s * 21, 48], [s * 17.6, 56], [s * 21.4, 65], [s * 18, 74], [s * 20, 81]], [5, 7.6, 7.4, 7, 3], fall(CX + s * 19, 7, 6 + s, 0, 0.9, 2.4));
    },
  },
  braids: {
    front: (h) => {
      h.scalp({ line: FRINGE.middle, low: 49 });
      h.b.crease(L([[0, 16.6], [0, 25]]), 1, -1.8, [h.st]);
      for (const s of [-1, 1]) h.plait(s * 18.6, 51, 88, 4.4, s * -0.12);
    },
  },
  ponytail: {
    back: (h) => {
      h.lock([[-13, 24], [-23, 25], [-27.4, 40], [-25, 58], [-28, 72]], [6, 10, 11, 8, 1.4], fall(CX - 25, 8, 9, -0.2));
    },
    front: (h) => {
      h.scalp({ line: FRINGE.back, from: [-12, 22], halo: 20 });
      h.b.fill(oval(CX - 18, 24, 3, 3.4), h.tie, ball(CX - 18.6, 23, 4, 4), 1);
      h.lock([[13.4, 32], [15.6, 42], [14.6, 52]], [2.4, 2.6, 1], undefined, 0.5);
    },
  },
  bun: {
    back: (h) => {
      const m = oval(CX, 12.4, 9, 8);
      h.b.fill(m, h.st, ball(CX - 1, 11, 10, 9, 2.6, -0.1));
      h.b.crease(L([[-6, 12], [0, 7.6], [6, 11.6]]), 1, -1.3, [h.st]);
      h.b.crease(L([[-3, 15], [1, 11.6], [5, 15]]), 1, -1.3, [h.st]);
    },
    front: (h) => {
      h.scalp({ line: FRINGE.back, from: [0, 17], halo: 10 });
      h.b.fill(stroke(L([[-5, 18.6], [0, 19.8], [5, 18.6]]), 2.6), h.tie, 0.3, 0);
    },
  },
  afro: {
    back: (h) => {
      h.lay(oval(CX, 33, 30, 28), ball(CX - 3, 30, 32, 30, 2.2, -0.5));
      const l = [];
      for (let r = 26.5; r > 14; r -= 5.4) for (let a = 0; a < 6.28; a += 5.2 / r) l.push([Math.cos(a) * r * 1.03, 33 + Math.sin(a) * r * 0.96]);
      h.curls(l.filter(([, y]) => y < 56), 3.3);
    },
    front: (h) => {
      h.scalp({ line: [[-14.8, 36], [-12, 31], [-5, 28.4], [5, 28.4], [12, 31], [14.8, 36]], up: 4, low: 45, amp: 0.2 });
      const l = [];
      for (let y = 14; y < 31; y += 4.6) for (let x = -18; x <= 18; x += 5) if (y < 25 || Math.abs(x) > 6 + (y - 25)) l.push([x + ((y / 4.6) & 1 ? 2.4 : 0), y]);
      h.curls(l.filter(([x, y]) => y < 27 + Math.abs(x) * 0.3), 3.3, 5);
    },
  },
  pigtails: {
    back: (h) => {
      for (const s of [-1, 1]) {
        h.lock([[s * 18, 34], [s * 26, 33], [s * 29, 46], [s * 27, 60], [s * 30, 68]], [5, 9, 11, 8, 1.4], fall(CX + s * 27, 7, 4 + s));
        h.b.fill(oval(CX + s * 20.4, 34, 2.6, 3.4), h.tie, ball(CX + s * 20, 33, 4, 4), 1);
      }
    },
    front: (h) => {
      h.scalp({ line: FRINGE.messy });
      h.b.crease(L([[0, 17], [0, 28]]), 1, -1.6, [h.st]);
    },
  },
  curly: {
    back: (h) => h.lay(oval(CX, 36, 24, 22), ball(CX, 34, 25, 24, 2, -1)),
    front: (h) => {
      h.scalp({ line: FRINGE.messy, up: 1, amp: 0.2 });
      h.curls([[-20, 50], [20, 50], [-22, 43], [22, 43], [-21.4, 35], [21.4, 35], [-18.6, 27], [18.6, 27], [-13, 21], [13, 21], [-6, 17.6], [6, 17.6], [0, 16.6], [-13.6, 30], [13.6, 30], [-9, 26.4], [9, 26.4], [-3.4, 24.6], [3.4, 24.6], [-6.6, 31.4], [6, 31.6], [0, 30]], 4.4);
    },
  },
  mohawk: {
    front: (h) => {
      shaved(h);
      for (const [x, y, t, a] of [[-5.4, 26, 9, -0.35], [5.4, 26, 9, 0.35], [-2.6, 27, 3.6, -0.14], [2.8, 27, 3.6, 0.14], [0, 29, 1.4, 0]]) h.lock([[x, y], [x + a * 9, (y + t) / 2], [x + a * 16, t]], [8, 6.6, 1], strands(CX, 34, 6, 0.8, 20));
    },
  },
  spiky: {
    back: (h) => h.lay(sym([[0, 15], [16, 20], [22, 32], [20, 48], [0, 50]]), -1),
    front: (h) => {
      const m = poly(L([[-16.6, 47], [-22, 46, 1], [-20.4, 40], [-26, 35, 1], [-21, 30], [-25, 20, 1], [-16, 20.6], [-15, 9, 1], [-7, 16], [-2, 5, 1], [3, 15], [11, 7, 1], [13, 18], [23, 14.6, 1], [20, 26], [26, 30, 1], [20.6, 36], [23, 43, 1], [16.6, 47], [14.6, 45], [15, 38, 1], [11, 32], [8, 37, 1], [4, 30], [0, 37.4, 1], [-4, 30.4], [-8, 36.6, 1], [-11, 31], [-15, 39, 1], [-14.6, 45]]));
      h.lay(m, strands(CX, 27, 4, 0.9, 10));
    },
  },
  topknot: {
    back: (h) => {
      h.lock([[0, 17], [-1, 9], [-5, 3], [-11, 5]], [6, 8, 7, 1.4], strands(CX, 18, 3, 0.8, 8));
      h.b.fill(oval(CX, 14.6, 4.4, 2.2), h.tie, ball(CX - 1, 14, 5, 3), 1);
    },
    front: (h) => h.scalp({ line: FRINGE.high, from: [0, 15], halo: 9 }),
  },
  undercut: {
    front: (h) => {
      shaved(h);
      h.lay(poly(L([[-13.6, 28], [-14.6, 20], [-7, 13], [4, 11.6], [13, 15.6], [16, 24], [17.4, 36, 1], [12.6, 31], [6, 27], [-4, 27.6]])), strands(CX - 13, 25, 5, 0.8, 16));
    },
  },
  // -------------------------------------------------- (new in Round 159)
  bob: {
    back: (h) => behind(h, [[0, 18], [15, 21], [21.6, 32], [22.6, 48], [21, 60, 1], [0, 58]]),
    front: (h) => {
      h.scalp({ line: FRINGE.blunt, low: 50, up: 0.6 });
      for (const s of [-1, 1]) h.lay(poly(L(s < 0 ? [[-15.4, 38], [-21, 34], [-23, 48], [-21, 61.6, 1], [-12.6, 60, 1], [-14.6, 50]] : [[15.4, 38], [21, 34], [23, 48], [21, 61.6, 1], [12.6, 60, 1], [14.6, 50]])), fall(CX + s * 18, 6, 6 + s));
    },
  },
  pixie: {
    front: (h) => {
      h.scalp({ line: FRINGE.swept, low: 50, up: 0.8, from: [9, 20], halo: 17 });
      for (const s of [-1, 1]) h.lock([[s * 17.6, 38], [s * 18, 47], [s * 15.4, 54]], [4, 4, 1], undefined, 0.5);
    },
  },
  shaggy: {
    back: (h) => behind(h, [[0, 18], [16, 20], [22.6, 33], [24, 50], [21, 62, 1], [18, 58], [15, 66, 1], [0, 60]]),
    front: (h) => {
      h.scalp({ line: [[-14.8, 42, 1], [-12, 36], [-10, 41, 1], [-7, 34], [-4, 40, 1], [-1, 33], [3, 40.6, 1], [6, 34], [9, 40, 1], [12, 35], [14.8, 42, 1]], up: 2, side: 1.4, low: 52, amp: 1 });
      for (const s of [-1, 1]) for (const [x, y] of [[20, 58], [22.6, 53]]) h.lock([[s * 19, 38], [s * (x + 1), y - 9], [s * x, y + 3]], [5, 5, 1], undefined, 0.5);
    },
  },
  slick: {
    front: (h) => {
      h.scalp({ line: FRINGE.high, low: 45, from: [0, 38], halo: 17, amp: 0.55, seed: 8 });
    },
  },
  sidebraid: {
    back: (h) => behind(h, [[0, 18], [15, 21], [20.6, 32], [21, 48], [17, 58], [0, 56]]),
    front: (h) => {
      h.scalp({ line: FRINGE.side, up: 0.8, low: 50, from: [8, 19], halo: 15 });
      h.lock([[17, 46], [19.4, 54], [18, 60]], [6, 8, 7]);
      h.plait(17.4, 63, 93, 5.6, -0.3);
    },
  },
  crownbraid: {
    front: (h) => {
      h.scalp({ line: FRINGE.middle, low: 49 });
      const pts = [];
      for (let a = 0; a <= 12; a++) pts.push([Math.cos(Math.PI * (1 - a / 12)) * 18.4, 30 - Math.sin(Math.PI * (a / 12)) * 11.6]);
      pts.forEach(([x, y], i) => h.b.fill(oval(CX + x, y, 3.6, 2.9, i % 2 ? 0.7 : -0.7), h.st, ball(CX + x - 0.8, y - 0.8, 4, 3.6, 2.6, 0.2), 1));
    },
  },
  twinbuns: {
    back: (h) => {
      for (const s of [-1, 1]) {
        h.b.fill(oval(CX + s * 16, 15.4, 8, 7.6), h.st, ball(CX + s * 16 - 1, 14, 9, 9, 2.6));
        h.b.crease(L([[s * 16 - 4, 16], [s * 16, 12], [s * 16 + 4, 16]]), 1, -1.4, [h.st]);
      }
    },
    front: (h) => {
      h.scalp({ line: FRINGE.blunt, low: 50 });
      h.b.crease(L([[0, 16.8], [0, 24]]), 1, -1.5, [h.st]);
      for (const s of [-1, 1]) h.b.fill(stroke(L([[s * 10.6, 19.4], [s * 14.6, 22.4], [s * 19, 23]]), 2.4), h.tie, 0, 0);
    },
  },
  halfup: {
    back: (h) => {
      behind(h, LONG);
      h.b.fill(oval(CX, 13.4, 6.6, 6), h.st, ball(CX - 1, 12, 7, 7, 2.6));
    },
    front: (h) => {
      h.scalp({ line: FRINGE.back, low: 49, from: [0, 17], halo: 10 });
      forward(h, 18.4, 84, [4.6, 6.4, 1.4]);
      h.lock([[-12.6, 29], [-15.6, 40], [-13.4, 51]], [2.6, 2.6, 1], undefined, 0.5);
    },
  },
  locs: {
    back: (h) => {
      behind(h, [[0, 18], [16, 21], [22, 34], [23, 60], [20, 78], [0, 76]], 7, -1.6);
      ropes(h, [-21, -15, -9, 9, 15, 21], 40, 84);
    },
    front: (h) => {
      h.scalp({ line: FRINGE.back, up: 1.4, side: 0.8, amp: 1.1, halo: 9 });
      ropes(h, [-22, -18, 18, 22], 32, 76);
    },
  },
  ringlets: {
    back: (h) => behind(h, [[0, 18], [15, 20.6], [22, 32], [23, 56], [20, 74], [0, 70]], 7, -1.4),
    front: (h) => {
      h.scalp({ line: FRINGE.side, up: 1.2, low: 48, from: [7, 19] });
      for (const s of [-1, 1]) for (const [x, low] of [[23.4, 76], [18.6, 84]]) for (let y = 42; y < low; y += 4.2) {
        const X = CX + s * x + (Math.round(y / 4.2) % 2 ? 0.8 : -0.8);
        h.b.fill(oval(X, y, 3.8 - (y > low - 8 ? 1 : 0), 2.8, 0.45), h.st, ball(X - 1, y - 1, 4.4, 3.4, 3), 1);
      }
    },
  },
  hime: {
    back: (h) => behind(h, [[0, 18], [15, 20.6], [21.6, 32], [23, 56], [24, 90], [22, 104, 1], [0, 104]], 7, -0.8),
    front: (h) => {
      h.scalp({ line: FRINGE.blunt, low: 48, halo: 12, amp: 0.45 });
      for (const s of [-1, 1]) h.lay(poly(L([[s * 15, 36], [s * 21, 34], [s * 22, 50], [s * 21, 66, 1], [s * 13.6, 66, 1], [s * 14.4, 50]])), fall(CX + s * 18, 6, 6, 0.2, 0.5));
    },
  },
  swept: {
    back: (h) => behind(h, [[0, 18], [15, 20], [22, 32], [22, 50], [18, 62], [0, 60]], 7, -1.2),
    front: (h) => {
      h.scalp({ line: FRINGE.swept, up: 2, side: 0.6, low: 48, from: [9, 18], halo: 18 });
      h.lock([[-16, 36], [-21.6, 50], [-18, 66], [-20.4, 80], [-14, 92]], [6, 11, 12, 10, 1.6], fall(CX - 18, 9, 3, 0.1));
    },
  },
  cornrows: {
    back: (h) => ropes(h, [-18, -13, 13, 18], 46, 80),
    front: (h) => {
      h.scalp({ line: FRINGE.high, low: 44, amp: 0 });
      for (const x of [-15, -10, -5, 0, 5, 10, 15]) {
        const top = 17 + (x * x) / 40;
        h.b.crease(L([[x * 0.6, top], [x * 1.12, 25 + Math.abs(x) * 0.5]]), 1, -2, [h.st]);
        for (let i = 0; i < 4; i++) h.b.dot(CX + x * 0.6 + 2 + (x * 0.5 * i) / 4, top + 1 + i * 2.2, h.b.ramps[h.st][4], [h.st]);
      }
    },
  },
  tonsure: {
    front: (h) => {
      const m = poly(L([[-16, 48], [-20.6, 42], [-20.8, 34], [-17.4, 28.4], [-9, 26.6], [0, 26], [9, 26.6], [17.4, 28.4], [20.8, 34], [20.6, 42], [16, 48], [15, 38], [12, 32.6], [0, 30.6], [-12, 32.6], [-15, 38]]));
      h.lay(m, strands(CX, 14, 3, 0.6, 16));
      h.b.tone(oval(CX - 6, 23.4, 5, 1.8), 1.4, [h.skin]);
    },
  },
  receding: {
    front: (h) => {
      for (const s of [-1, 1]) h.lay(poly(L([[s * 15, 48], [s * 20, 45], [s * 21, 36], [s * 18.4, 28], [s * 15, 26.6], [s * 16.4, 36], [s * 15.4, 42]])), strands(CX, 20, 3, 0.7, 20));
      h.lay(poly(L([[-7, 21.6], [0, 18.6], [7, 21], [3, 24.4], [0, 26.6, 1], [-3, 24.4]])), strands(CX, 14, 4, 0.7, 6), 0.5);
      h.b.tone(oval(CX - 9, 27, 4, 2.4), 1, [h.skin]);
    },
  },
  buzz: { front: (h) => shaved(h, 0.62) },
};
// Shorn to the skin, near enough.
function shaved(h, k = 0.36) {
  const { b } = h;
  const m = poly(L([[-17.6, 44], [-18.4, 34], [-15.6, 26], [-9, 21.4], [0, 20], [9, 21.4], [15.6, 26], [18.4, 34], [17.6, 44], [15.6, 42], [14.6, 34], [10.6, 28.6], [0, 26.6], [-10.6, 28.6], [-14.6, 34], [-15.6, 42]]));
  const st = b.stuff(mix(shade(b.ramps[h.skin][3], 0.86), hex(b.ramps[h.st][3]), k), 'skin');
  const B = ball(CX - 3, 34, 24, 22, 2.2, 0);
  b.fill(m, st, (x, y) => B(x, y) + ((x + y) % 2 ? 0 : -0.35), 0.5);
}
// Hair in ropes, bound here and there.
function ropes(h, xs, y0, y1) {
  for (const [i, x] of xs.entries()) {
    const low = y1 - noise(i, 4) * 9;
    const X = CX + x;
    const m = stroke([[X, y0], [X + x * 0.06, (y0 + low) / 2], [X + x * 0.02, low]], [4.4, 4.6, 3.4]);
    h.b.fill(m, h.st, (px, py) => ball(X + x * 0.04 - 0.6, py, 3, 9, 2)(px, py) + ((py + (px >> 1)) % 3 === 0 ? -1.1 : 0), 1);
    if (i % 2) for (const s of [-1, 0, 1]) h.b.dot(X + x * 0.05 + s, low - 6, h.b.ramps[h.tie][s < 0 ? 5 : 3]);
  }
}

// ---------------------------------------------------------------- beards
const bristle = (seed, b = 0) => {
  const B = ball(CX - 2, 56, 19, 17, 2, -0.2 + b);
  return (x, y) => B(x, y) + (noise(Math.floor((x + (x < CX ? 1 : -1) * (y - 50) * 0.22) / 1.6), seed) - 0.5) * 1.7;
};
// (The mouth's kept clear by `gap`.)
function chinHair(h, half, { gap = 1, seed = 3 } = {}) {
  let m = sym(half);
  if (gap) m = cut(m, oval(CX, 58.6, 5.6, 2.2));
  m = cut(m, oval(CX, 50, 11.4, 5.4));
  h.b.fill(m, h.st, bristle(seed), 1);
}
const tache = (h, w = 8, drop = 1.6, curl = 0) => {
  for (const s of [-1, 1]) h.b.fill(stroke(L([[s * 0.8, 55], [s * w * 0.5, 55.6], [s * w, 56 + drop], ...(curl ? [[s * (w + 2.4), 55 + drop - curl]] : [])]), curl ? [2.6, 3.2, 1.6, 1] : [2.6, 3.2, 1]), h.st, s < 0 ? 0.6 : -0.2, 0.5);
};
export const BEARD = {
  full: (h) => {
    chinHair(h, [[0, 56], [8, 55], [15.4, 48], [16.4, 42], [18.4, 44], [18.4, 52], [15.6, 61], [9, 68], [0, 70.4]]);
    tache(h);
  },
  long: (h) => {
    chinHair(h, [[0, 56], [8, 55], [15.4, 48], [16.4, 42], [18.6, 45], [18.6, 56], [16.6, 68], [12, 82], [5, 93], [0, 97, 1]]);
    tache(h, 9, 3);
  },
  goatee: (h) => {
    chinHair(h, [[0, 61], [4, 61], [6.4, 63], [5, 69], [0, 73.4, 1]], { gap: 0 });
    tache(h, 7, 2.4);
  },
  stubble: (h) => {
    const { b } = h;
    const skin = b.ramps[h.skin][3];
    const c = mix(skin, hex(b.ramps[h.st][3]), 0.36);
    const m = cut(cut(sym([[0, 54], [9, 54], [16, 47], [17.4, 50], [15, 59], [10, 66], [0, 69]]), oval(CX, 58.6, 6, 2.6)), oval(CX, 50, 11.4, 4.6));
    m.forEach((v, i) => {
      if (v && b.s[i] === h.skin && !b.o[i] && ((i % 78) + ((i / 78) | 0)) % 2) b.dot(i % 78, (i / 78) | 0, b.v[i] < 2.4 ? shade(c, 0.86) : c);
    });
  },
  chinstrap: (h) => chinHair(h, [[0, 63.4], [6, 62.6], [12, 57.4], [15.6, 48], [16.4, 42], [18.4, 44], [18.4, 52], [15, 61], [8.6, 67.4], [0, 69]], { gap: 0 }),
  // (New in Round 159.)
  mutton: (h) => {
    for (const s of [-1, 1]) h.b.fill(cut(poly(L([[s * 16, 42], [s * 18.6, 44], [s * 20.4, 54], [s * 16, 63], [s * 9, 64.4], [s * 7, 60.6], [s * 12, 56], [s * 14.6, 50]])), oval(CX, 58.6, 6, 2.4)), h.st, bristle(3), 1);
    tache(h, 8.6, 2.6);
  },
  vandyke: (h) => {
    chinHair(h, [[0, 62], [2.6, 62], [3.6, 65], [2.6, 71], [0, 77, 1]], { gap: 0 });
    tache(h, 8, 1.4, 3);
  },
  forked: (h) => {
    chinHair(h, [[0, 56], [8, 55], [15.4, 48], [16.4, 42], [18.6, 45], [18.6, 56], [16, 70], [11, 88, 1], [5, 78], [0, 71]]);
    tache(h, 9, 3);
  },
  braided: (h) => {
    chinHair(h, [[0, 56], [8, 55], [15.4, 48], [16.4, 42], [18.6, 45], [18, 55], [13.6, 65], [6, 71], [0, 72]]);
    h.plait(0, 74, 92, 4.4);
    tache(h, 9, 3.4);
  },
  bushy: (h) => {
    chinHair(h, [[0, 56], [8, 55], [15.4, 48], [16.4, 41], [20.6, 45], [23, 56], [21.6, 68], [15, 78], [6, 83], [0, 83.6]]);
    for (const [x, y] of [[-13, 62], [-6, 72], [4, 74], [12, 66], [0, 66]]) h.b.crease(L([[x - 2, y], [x, y + 3], [x - 0.6, y + 6]]), 1, -1.3, [h.st]);
    tache(h, 9.6, 3.4);
  },
};
export const MOUSTACHE = {
  mustache: (h) => tache(h, 8, 2.2),
  handlebar: (h) => tache(h, 8.4, 1.6, 4.4),
};
export { kit };
