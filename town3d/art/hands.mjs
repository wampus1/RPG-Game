// The player's hands, drawn flat: outlines first, two or three plain tones
// inside them with hard edges, and the lines a pen would put in (creases,
// nails, the folds of a sleeve). No sculpt, no light worked out.
//
// Proportions are off photographs of hands: the fingers start on a slant, not
// a level; they taper; the middle one's as long as the back of the hand; the
// little one stops at the ring finger's last joint; the thumb grows from the
// wrist; the wrist's narrower than the palm.
//
//   node hands.mjs     writes ../hands.png (a right hand, six drawings), ../held.png and ../grip.png
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const W = 112, H = 186, Q = 72;
const C = { line: '#43202a', deep: '#93473a', dark: '#c07a56', skin: '#e6a87c', lite: '#f8cfa4', nail: '#fbdcc4', wrap: '#7a5c46', wrapD: '#553c34', wrapL: '#9c7a5a', cuff: '#e8dcc0', cuffD: '#b8a68c', red: '#a83a40', redD: '#742634', redL: '#c8524a', ink: '#281820' };
const rgb = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));

// ---- a sheet of paper, and the pen
class Paper {
  constructor(w, h, way = null) { this.w = w; this.h = h; this.c = new Array(w * h).fill(null); this.way = way; }
  // Lays a shape down: `where(x, y)` says if a pixel's in it, `tone(x, y)` its
  // colour. A soft shape gets no line where it lies on what's drawn already.
  lay(where0, tone0, { soft = false, line = C.line } = {}) {
    const way = this.way, where = way ? (x, y) => where0(...way.from(x, y)) : where0, tone = way ? (x, y) => tone0(...way.from(x, y)) : tone0;
    const { w, h } = this, m = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (where(x + 0.5, y + 0.5)) m[y * w + x] = 1;
    // (a pixel hanging on by a corner is a slip of the pen)
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (m[i] && m[i - 1] + m[i + 1] + m[i - w] + m[i + w] < 2) m[i] = 0; }
    const was = this.c.slice();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!m[i]) continue; let edge = false; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const n = Y * w + X; if (!m[n] && !(soft && was[n] && was[n] !== C.line)) edge = true; } this.c[i] = edge ? line : tone(x + 0.5, y + 0.5); }
  }
  // Drawn over what's there, and only there (never over a line).
  stroke(pts, color, over = null) { if (this.way) pts = pts.map(([x, y]) => this.way.to(x, y)); for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = pts[i], [c, d] = pts[i + 1], n = Math.max(1, Math.ceil(Math.max(Math.abs(c - a), Math.abs(d - b)))); for (let k = 0; k <= n; k++) this.dot(Math.floor(a + ((c - a) * k) / n), Math.floor(b + ((d - b) * k) / n), color, over); } }
  dot(x, y, color, over = null) { const i = y * this.w + x; if (x < 0 || y < 0 || x >= this.w || y >= this.h || !this.c[i] || this.c[i] === C.line || (over && !over.includes(this.c[i]))) return; this.c[i] = color; }
}
const spline = (p, closed = true, n = 10) => { const out = [], L = p.length, g = (i) => (closed ? p[(i + L) % L] : p[Math.max(0, Math.min(L - 1, i))]); for (let i = 0; i < (closed ? L : L - 1); i++) for (let k = 0; k < n; k++) { const t = k / n, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); } if (!closed) out.push(p[L - 1]); return out; };
const inside = (poly) => (x, y) => { let r = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [c, d] = poly[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) r = !r; } return r; };
const blob = (...p) => inside(spline(p)), flat = (...p) => inside(p);

// A finger: a line through its joints, how thick it is at each, and what's
// drawn on it. `u` runs along it from 0 to 1, `s` across it from -1 to 1.
function finger(P, joints, thick, { nail = 1, crease = [0.42, 0.72], soft = false, tight = false, shade = 0.3, fat = 1.13, root = 0 } = {}) {
  const mid = spline(joints, false, 14), len = [0]; for (let i = 1; i < mid.length; i++) len.push(len[i - 1] + Math.hypot(mid[i][0] - mid[i - 1][0], mid[i][1] - mid[i - 1][1])); const all = len.at(-1);
  const wide = (u) => { if (u > 1) u = 1; const k = Math.min(thick.length - 1.001, Math.max(0, u * (thick.length - 1))), i = Math.floor(k); return (thick[i] + (thick[i + 1] - thick[i]) * (k - i)) * fat; };
  const at = (x, y) => { let best = 1e9, r = null; for (let i = 0; i + 1 < mid.length; i++) { const [a, b] = mid[i], [c, d] = mid[i + 1], dx = c - a, dy = d - b, q = dx * dx + dy * dy, t = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / q)), X = x - a - dx * t, Y = y - b - dy * t, l = Math.hypot(X, Y); if (l < best) { best = l; const u = (len[i] + (len[i + 1] - len[i]) * t) / all; r = { u, l, s: ((X * -dy + Y * dx) / Math.sqrt(q)) / wide(u) }; } } return r; };
  P.lay((x, y) => { const q = at(x, y); return q.l < wide(q.u); }, (x, y) => {
    const q = at(x, y), px = 1 / all;
    if (nail && q.u > 1 - 6.2 * px) { const e = Math.hypot(q.s / 0.62, (q.u - (1 - 2.6 * px)) / (3.4 * px)); if (e < 1) return q.u < 1 - 4.6 * px ? C.lite : C.nail; if (e < 1.42 && q.u < 1 - 2 * px) return C.dark; }
    for (const c of crease) if (Math.abs(q.u - c - Math.abs(q.s) * 1.2 * px) < 0.62 * px && Math.abs(q.s + 0.08) < 0.46) return C.deep;
    if (q.u < root) return C.skin; if (q.s > shade) return C.dark; if (tight && q.u > 0.55 && q.s < 0.1) return C.lite; if (q.s < -0.12 && q.s > -0.62 && crease.every((c) => Math.abs(q.u - c) > 2.4 * px) && q.u > 0.2) return C.lite; return C.skin;
  }, { soft });
}
// The back of the hand, over the roots of the fingers.
function back(P, pts, { knuckles = [], tendons = [], shade = [] } = {}) {
  const w = blob(...pts), sh = shade.length ? blob(...shade) : () => false; P.lay(w, (x, y) => (sh(x, y) ? C.dark : C.skin), { soft: true });
  for (const [x, y] of knuckles) { P.stroke([[x - 2, y + 1], [x - 1, y], [x + 1, y], [x + 2, y + 1]], C.lite); P.stroke([[x - 1, y + 2], [x + 2, y + 2]], C.dark); }
  for (const t of tendons) P.stroke(t, C.dark, [C.skin, C.lite]);
}
// Wrist, wrappings, shirt cuff and sleeve: the same under every hand.
let LONG = 1.45; // how far down the sleeve goes
function arm(P, long = LONG) {
  const L = (t) => [33 + 34 * t + 2 * t * t, 84 + 104 * t], R = (t) => [56 + 53 * t, 82 + 88 * t], cut = (a, b, out = 0) => flat([L(a)[0] - out, L(a)[1]], [L((a + b) / 2)[0] - out - 0.6, L((a + b) / 2)[1]], [L(b)[0] - out, L(b)[1]], [R(b)[0] + out, R(b)[1]], [R((a + b) / 2)[0] + out + 0.6, R((a + b) / 2)[1]], [R(a)[0] + out, R(a)[1]]);
  const across = (x, y) => { const t = Math.max(0, Math.min(1.3, (y - 83) / 97)), a = L(t)[0], b = R(t)[0] + 4; return (x - a) / (b - a); };
  P.lay(cut(0.3, long, 3), (x, y) => (across(x, y) > 0.66 ? C.redD : across(x, y) < 0.2 ? C.redL : C.red));
  for (const f of [[[60, 128], [66, 134], [75, 137]], [[63, 140], [72, 148], [84, 150]], [[72, 158], [80, 166], [94, 167]], [[92, 146], [86, 151], [84, 158]]]) { P.stroke(f, C.redD, [C.red, C.redL]); P.stroke(f.map(([x, y]) => [x, y + 1]), C.redL, [C.red]); }
  P.lay(cut(0.27, 0.43, 4), (x, y) => (across(x, y) > 0.72 ? C.cuffD : C.cuff)); P.stroke([[52, 121], [62, 119], [74, 111]], C.cuffD, [C.cuff]);
  P.lay(cut(-0.02, 0.29, 0.6), (x, y) => (across(x, y) > 0.7 ? C.wrapD : C.wrap));
  for (const [i, k] of [[0, 0], [1, 8], [2, 16], [3, 24]]) { const a = [30 + k * 0.36, 90 + k + (i % 2 ? -3 : 1)], b = [64 + k * 0.5, 84 + k * 0.9 + (i % 2 ? 4 : -2)]; P.stroke([a, b], C.ink, [C.wrap, C.wrapD]); P.stroke([[a[0], a[1] + 1], [a[0] + 15, a[1] + 1 + ((b[1] - a[1]) * 15) / (b[0] - a[0])]], C.wrapL, [C.wrap]); }
}
const PALM = [[33, 90], [31, 78], [27, 66], [25, 54], [27, 46], [33, 42], [41, 41], [49, 43], [56, 48], [59, 56], [58, 68], [56, 80], [56, 90]], PALM_SHADE = [[60, 44], [54, 50], [54, 62], [51, 74], [47, 84], [47, 94], [62, 94], [64, 60]];
const TENDONS = [[[37, 52], [38, 59]], [[45, 53], [44, 59]]];

const DRAWN = {
  // Hanging easy, half open.
  rest(P) {
    arm(P); finger(P, [[54, 52], [59, 41], [61, 31], [60, 24]], [4.4, 4, 3.6, 3], { crease: [0.45, 0.72] }); finger(P, [[46, 48], [49, 33], [50, 21], [48, 13]], [4.9, 4.5, 4.1, 3.4], { crease: [0.44, 0.72] }); finger(P, [[38, 47], [38, 31], [38, 17], [36, 9]], [5, 4.7, 4.3, 3.6], { crease: [0.44, 0.72] }); finger(P, [[30, 50], [27, 35], [26, 23], [26, 15]], [4.8, 4.5, 4.1, 3.4], { crease: [0.44, 0.72] });
    back(P, PALM, { knuckles: [[30, 47], [38, 45], [46, 46], [54, 51]], tendons: TENDONS, shade: PALM_SHADE }); finger(P, [[37, 80], [27, 70], [20, 59], [20, 47]], [6.4, 6.2, 4.8, 3.8], { crease: [0.68], soft: true, root: 0.4, fat: 1.2 });
  },
  // Spread, going out to something.
  open(P) {
    arm(P); finger(P, [[54, 52], [62, 39], [68, 28], [71, 20]], [4.4, 3.8, 3.5, 2.9]); finger(P, [[46, 48], [51, 31], [54, 18], [55, 8]], [4.9, 4.3, 3.9, 3.2]); finger(P, [[38, 47], [38, 28], [38, 15], [37, 6]], [5, 4.5, 4.1, 3.4]); finger(P, [[30, 50], [25, 33], [22, 20], [20, 11]], [4.8, 4.3, 3.9, 3.2]);
    back(P, PALM, { knuckles: [[30, 47], [38, 45], [46, 46], [54, 51]], tendons: [[[37, 52], [38, 62]], [[45, 53], [44, 61]], [[30, 54], [33, 61]]], shade: PALM_SHADE }); finger(P, [[38, 80], [25, 71], [14, 61], [6, 50]], [6.6, 6.2, 4.7, 3.7], { crease: [0.66], soft: true, root: 0.4, fat: 1.2 });
  },
  // Hooked over an edge: short from here, the joints standing up.
  grab(P) {
    arm(P); const hook = (x, y, X, Y, r) => { finger(P, [[x, y], [(x + X) / 2 + 0.5, (y + Y) / 2], [X, Y]], [r, r, r + 0.3], { nail: 0, crease: [], tight: true }); P.stroke([[X - 2, Y - 1], [X, Y - 2], [X + 1, Y - 1]], C.nail); P.stroke([[X - 2, Y + 3], [X + 2, Y + 3]], C.deep); P.stroke([[X - 1, Y + 1], [X + 1, Y + 1]], C.dark); };
    hook(54, 52, 57, 35, 4.3); hook(46, 48, 48, 27, 4.8); hook(38, 47, 38, 25, 5); hook(30, 50, 28, 29, 4.7);
    back(P, PALM, { knuckles: [[30, 47], [38, 45], [46, 46], [54, 51]], tendons: [[[37, 51], [38, 62]], [[46, 52], [44, 62]], [[30, 53], [33, 61]]], shade: PALM_SHADE }); finger(P, [[38, 80], [27, 71], [19, 60], [20, 47], [24, 41]], [6.6, 6.2, 4.8, 4.1, 3.6], { crease: [0.6], soft: true, root: 0.36, fat: 1.2 });
  },
  // Round something: the fingers go behind it…
  hold(P) {
    arm(P); [[[56, 46], [44, 42], [33, 44], [27, 48]], [[57, 54], [44, 51], [32, 53], [25, 57]], [[57, 62], [44, 60], [33, 62], [27, 65]], [[55, 69], [45, 68], [36, 70], [31, 72]]].reverse().forEach((j, i) => finger(P, j, [4.6, 4.8, 4.5, 3.8 - (i === 0 ? 0.5 : 0)], { nail: 0, crease: [0.45], shade: -0.35 }));
    back(P, [[34, 91], [36, 82], [42, 74], [47, 62], [48, 48], [53, 41], [60, 43], [64, 52], [64, 64], [60, 77], [56, 91]], { shade: [[62, 38], [59, 50], [58, 64], [53, 78], [48, 86], [48, 95], [70, 95], [70, 50]], tendons: [[[53, 48], [54, 56], [52, 66]]] });
  },
  // …and the thumb in front, a drawing of its own.
  thumb(P) {
    finger(P, [[52, 84], [48, 73], [39, 64], [28, 59]], [7.4, 6.6, 5.2, 4], { crease: [0.66], root: 0.36, fat: 1.12 }); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (y > 84 || (x > 52 && y > 70)) P.c[y * W + x] = null;
  },
  // One finger out.
  point(P) {
    arm(P); finger(P, [[30, 50], [28, 32], [27, 17], [27, 6]], [4.9, 4.5, 4.1, 3.4]);
    const fold = (x, y, r) => { P.lay(blob([x - r, y + 11], [x - r, y + 2], [x - r * 0.6, y - 3], [x + r * 0.6, y - 3], [x + r, y + 2], [x + r, y + 11]), (X) => (X > x + r * 0.35 ? C.dark : C.skin)); P.stroke([[x - 2, y], [x + 1, y - 1]], C.lite); P.stroke([[x - 2, y + 4], [x + 2, y + 4]], C.deep); };
    fold(55, 42, 4.6); fold(47, 37, 5); fold(38, 36, 5.2); back(P, PALM, { knuckles: [[30, 47], [38, 47], [46, 48], [54, 52]], tendons: TENDONS, shade: PALM_SHADE }); finger(P, [[36, 81], [27, 71], [24, 60], [31, 51]], [6.4, 6.2, 4.9, 3.9], { crease: [0.66], soft: true, root: 0.4, fat: 1.2 });
  },
};
export const POSES = Object.keys(DRAWN);

// ---- what's held, the same way; the grip's in the middle
const ITEMS = {
  mug(P) {
    P.lay((x, y) => { const e = Math.hypot((x - 17) / 10, (y - 38) / 12); return e < 1 && e > 0.55; }, () => '#8a5a34'); P.lay(flat([18, 18], [54, 18], [52, 61], [20, 61]), (x) => (x > 45 ? '#7a4c2e' : x < 24 ? '#c08a50' : '#a46c3c')); for (const x of [27, 36, 45]) P.stroke([[x, 19], [x - (x - 36) * 0.05, 60]], '#6a3f28');
    for (const y of [26, 53]) P.lay(flat([17, y], [55, y], [54.6, y + 5], [17.4, y + 5]), (x) => (x > 46 ? '#4c5468' : x < 25 ? '#a8b2c0' : '#78829a')); P.lay(blob([16, 17], [22, 11], [30, 13], [38, 9], [46, 12], [55, 14], [55, 20], [47, 21], [44, 25], [40, 21], [28, 21], [20, 22]), (x, y) => (y > 17 ? '#d8c8a4' : '#fbf2dc'));
  },
  apple(P) { P.lay(blob([36, 23], [46, 20], [54, 28], [53, 42], [44, 52], [36, 50], [28, 52], [19, 42], [18, 28], [26, 20]), (x, y) => (Math.hypot(x - 31, y - 31) > 19 ? '#8c2430' : x < 30 && x > 24 && y > 25 && y < 32 ? '#fbb49a' : Math.hypot(x - 30, y - 31) < 11 ? '#e2583f' : '#c43a34')); P.lay(flat([34, 25], [36, 13], [39, 13], [37, 25]), () => '#6a4630'); P.lay(blob([38, 18], [44, 10], [53, 11], [48, 18]), (x, y) => (y > 15 ? '#4a7a3a' : '#7aa648')); },
  bread(P) { P.lay(blob([6, 40], [12, 28], [28, 22], [46, 22], [60, 28], [66, 40], [58, 50], [36, 53], [14, 50]), (x, y) => (y > 45 ? '#8a4c28' : y < 31 ? '#e8b468' : '#c8843e')); for (const x of [20, 33, 46]) { P.stroke([[x - 3, 38], [x + 1, 31], [x + 7, 26]], '#f6dca4'); P.stroke([[x - 2, 39], [x + 2, 32], [x + 8, 27]], '#8a4c28'); } },
  candle(P) { P.lay(flat([31, 24], [41, 24], [41, 62], [31, 62]), (x) => (x > 38 ? '#c8b48c' : '#f4e8c8')); P.lay(blob([30, 24], [36, 22], [42, 24], [42, 29], [40, 35], [38, 29], [34, 28], [32, 32], [30, 29]), () => '#fff6e0'); P.stroke([[36, 22], [36, 20]], C.ink); P.lay(blob([36, 3], [40, 11], [40, 17], [36, 21], [32, 17], [32, 11]), (x, y) => (Math.hypot(x - 36, (y - 16) * 0.7) < 2.4 ? '#fffbe0' : '#ffd060'), { line: '#f08a30' }); },
};
export const HELD = Object.keys(ITEMS);

function png(w, h, papers) {
  const raw = Buffer.alloc((w * 4 + 1) * h); papers.forEach((p, i) => { for (let y = 0; y < h; y++) for (let x = 0; x < p.w; x++) { const c = p.c[y * p.w + x]; if (c) raw.set([...rgb(c), 255], y * (w * 4 + 1) + 1 + (i * p.w + x) * 4); } });
  const part = (n, d) => { const b = Buffer.concat([Buffer.from(n), d]), l = Buffer.alloc(4), s = Buffer.alloc(4); l.writeUInt32BE(d.length); s.writeUInt32BE(zlib.crc32(b)); return Buffer.concat([l, b, s]); }, head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', zlib.deflateSync(raw, { level: 9 })), part('IEND', Buffer.alloc(0))]);
}
const draw = (list, w, h) => png(w * Object.keys(list).length, h, Object.values(list).map((f) => { const p = new Paper(w, h); f(p); return p; }));

// ---- the same hands for the world itself (grip.png), with what they hold
// passed between them: the back of the hand and the fingers' far side first,
// then the thing, then the fingertips that come round it and the thumb over
// those. A fist's drawn at every slant it's held at (eleven of them, fifteen
// degrees apart), the forearm turning half as far as the wrist does, and a
// sleeve long enough to be off the picture whatever it's doing.
export const CELL = [250, 240], HUB = [70, 80], ACROSS = 7, SLANTS = [-45, -30, -15, 0, 15, 30, 45, 60, 75, 90, 105];
const turned = (deg, about, put) => { const a = (-deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return { to: (x, y) => { const X = x - about[0], Y = y - about[1]; return [put[0] + X * c - Y * s, put[1] + X * s + Y * c]; }, from: (x, y) => { const X = x - put[0], Y = y - put[1]; return [about[0] + X * c + Y * s, about[1] - X * s + Y * c]; } }; };
const PALM_AT = [44, 62], WRIST = [45, 88];
function posed(P, deg, part) { const hand = turned(deg, PALM_AT, HUB), arms = turned(deg * 0.5, WRIST, hand.to(...WRIST)); return part(P, () => { P.way = hand; }, () => { P.way = arms; }); }
const RIDGE = [[32, 92], [35, 83], [43, 74], [47, 62], [47, 48], [52, 41], [59, 42], [64, 50], [65, 64], [61, 77], [58, 91]], RIDGE_SHADE = [[63, 38], [60, 50], [59, 64], [54, 78], [49, 86], [49, 95], [72, 95], [72, 50]];
const FIST = {
  back(P, hand, sleeve) { // the far side of a fist: knuckles going away round it, and the back of the hand
    sleeve(); arm(P, 3); hand(); [[[56, 45], [44, 41], [33, 42]], [[57, 54], [44, 50], [32, 51]], [[57, 62], [44, 59], [33, 60]], [[55, 69], [45, 67], [35, 68]]].reverse().forEach((j) => finger(P, j, [4.8, 5, 4.8], { nail: 0, crease: [], shade: -1.2 }));
    back(P, RIDGE, { shade: RIDGE_SHADE, tendons: [[[53, 48], [54, 56], [52, 66]]] }); P.stroke([[55, 45], [57, 44], [59, 45]], C.lite); P.stroke([[56, 54], [58, 53], [60, 54]], C.lite);
  },
  front(P, hand) { // the last joints of four fingers, come round to this side; the thumb across them
    hand(); const tips = [[41, 11.6, 0], [50.4, 12.8, 1], [59.8, 12.2, 1.4], [68.4, 10.4, 2]];
    tips.reverse().forEach(([y, l, d]) => { const x = 28.4 + d, r = 5; P.lay(blob([x, y - r + 0.6], [x + l * 0.6, y - r + 0.4], [x + l + 0.6, y - r + 2], [x + l + 1.6, y + 0.6], [x + l + 0.4, y + r - 0.6], [x + l * 0.5, y + r + 0.2], [x, y + r - 0.6], [x - 3.2, y]), (X, Y) => (X < x + 0.4 || Y > y + 2.6 ? C.dark : Y < y - 1.6 ? C.lite : C.skin)); P.lay(blob([x + l - 5, y - 2.2], [x + l - 1, y - 2.4], [x + l + 0.4, y + 0.2], [x + l - 1, y + 2.2], [x + l - 5, y + 1.8]), () => C.nail, { line: C.dark }); P.stroke([[x + 2.4, y - 2.6], [x + 2.8, y + 1]], C.deep, [C.skin, C.lite]); });
    finger(P, [[53, 85], [50, 74], [43, 62], [34, 53]], [7.4, 6.6, 5.3, 4.2], { crease: [0.68], root: 0.34, fat: 1.12 });
    for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) { const [X, Y] = P.way.from(x + 0.5, y + 0.5); if (Y > 84.5 || (X > 53.5 && Y > 69)) P.c[y * P.w + x] = null; else if (X > 51.2 && Y > 74 && P.c[y * P.w + x] === C.line) P.c[y * P.w + x] = C.skin; }
  },
  cup(P, hand, sleeve) { // under and behind something small: the fingers' ends show past it
    sleeve(); arm(P, 3); hand(); finger(P, [[55, 47], [44, 36], [31, 31], [21, 33]], [4.8, 4.8, 4.4, 3.6], { crease: [0.46, 0.74], nail: 0, shade: 0.2 }); finger(P, [[57, 70], [46, 71], [34, 70], [25, 63]], [4.6, 4.5, 4, 3.3], { crease: [0.46], nail: 0, shade: 0.2 }); finger(P, [[57, 62], [44, 61], [27, 60], [16, 53]], [5, 4.9, 4.4, 3.6], { crease: [0.44, 0.72], nail: 0, shade: 0.2 }); finger(P, [[56, 54], [43, 50], [25, 47], [13, 42]], [5.1, 5, 4.5, 3.7], { crease: [0.44, 0.72], nail: 0, shade: 0.2 });
    back(P, RIDGE, { shade: RIDGE_SHADE, tendons: [[[53, 48], [54, 56], [52, 66]]] });
  },
  over(P, hand) { hand(); finger(P, [[53, 85], [48, 74], [42, 63], [38, 51]], [7.4, 6.6, 5.4, 4.3], { crease: [0.66], root: 0.34, fat: 1.12 }); for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) { const [X, Y] = P.way.from(x + 0.5, y + 0.5); if (Y > 84.5 || (X > 53.5 && Y > 69)) P.c[y * P.w + x] = null; else if (X > 51.2 && Y > 74 && P.c[y * P.w + x] === C.line) P.c[y * P.w + x] = C.skin; } },
};
const cells = [...['rest', 'open', 'grab', 'point'].map((k) => (P) => { P.way = turned(0, PALM_AT, HUB); LONG = 3; DRAWN[k](P); LONG = 1.45; }), (P) => posed(P, 0, FIST.cup), (P) => posed(P, 0, FIST.over), () => {}, ...SLANTS.map((d) => (P) => posed(P, d, FIST.back)), ...SLANTS.map((d) => (P) => posed(P, d, FIST.front))];
{ const rows = Math.ceil(cells.length / ACROSS), [w, h] = CELL, all = new Paper(w * ACROSS, h * rows); cells.forEach((f, i) => { const P = new Paper(w, h); f(P); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) all.c[(Math.floor(i / ACROSS) * h + y) * all.w + (i % ACROSS) * w + x] = P.c[y * w + x]; }); fs.writeFileSync(path.join(HERE, '../grip.png'), png(all.w, all.h, [all])); }
fs.writeFileSync(path.join(HERE, '../hands.png'), draw(DRAWN, W, H)); fs.writeFileSync(path.join(HERE, '../held.png'), draw(ITEMS, Q, Q));
