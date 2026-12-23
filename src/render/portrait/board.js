// (Round 159) What a portrait's painted on: a board that knows, for every
// pixel, what it's of and how lit it is, so a hat can throw its shadow on
// whatever's under it and every stuff keeps to its own few colours. Shapes
// are laid on in order, nearest last, each with a dark line of its own
// colour round it; anything a pixel or two big is put on by hand (`dot`).
import { Px, hex, shade, mix } from '../pixel.js';

export const PW = 78;
export const PH = 104;
const N = PW * PH;
export const CX = 39;

const WARM = [255, 236, 190];
const COOL = [40, 24, 84];
// Seven to a stuff: its line, deep shadow, shadow, itself, light, bright,
// and a glint.
export function rampOf(c, kind = 'cloth') {
  const b = hex(c);
  const l = b[0] * 0.3 + b[1] * 0.59 + b[2] * 0.11;
  // (What's near white has no room over it, what's near black none under.)
  const q = l > 200 ? mix(b, shade(b, 0.8), Math.min(1, (l - 200) / 45)) : l < 40 ? mix(b, [70, 62, 84], (40 - l) / 90) : b;
  if (kind === 'skin') {
    const red = mix(q, [150, 44, 40], 0.34);
    return [mix(shade(q, 0.36), [60, 20, 30], 0.3), mix(shade(red, 0.74), COOL, 0.12), mix(shade(q, 0.86), [170, 70, 60], 0.22), q, mix(shade(q, 1.07), WARM, 0.18), mix(shade(q, 1.13), WARM, 0.38), mix(q, [255, 250, 236], 0.75)];
  }
  const dk = (k, t) => mix(shade(q, k), COOL, t);
  if (kind === 'metal') return [dk(0.26, 0.3), dk(0.46, 0.22), dk(0.7, 0.12), q, mix(shade(q, 1.18), WARM, 0.16), mix(shade(q, 1.35), [255, 255, 255], 0.35), mix(q, [255, 255, 255], 0.88)];
  if (kind === 'hair') return [dk(0.34, 0.24), dk(0.55, 0.18), dk(0.77, 0.1), q, mix(shade(q, 1.18), WARM, 0.12), mix(shade(q, 1.36), WARM, 0.26), mix(shade(q, 1.5), WARM, 0.5)];
  return [dk(0.33, 0.28), dk(0.56, 0.2), dk(0.78, 0.1), q, mix(shade(q, 1.13), WARM, 0.12), mix(shade(q, 1.24), WARM, 0.26), mix(q, [255, 252, 240], 0.7)];
}

export function noise(i, s = 0) {
  let h = Math.imul((i | 0) + 7919 * (s | 0) + 13, 374761393);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ---------------------------------------------------------------- shapes
// A closed curve through `pts` ([x, y], or [x, y, 1] where it turns sharp),
// as a mask.
function curve(pts, closed) {
  const L = pts.flatMap((p) => (p[2] ? [p, p, p] : [p]));
  const n = L.length;
  const out = [];
  const at = (i) => (closed ? L[(i + n) % n] : L[Math.max(0, Math.min(n - 1, i))]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    if (b[0] === c[0] && b[1] === c[1]) continue;
    const m = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 1.5));
    for (let k = 0; k < m; k++) {
      const t = k / m;
      const f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
      out.push([f(0), f(1)]);
    }
  }
  if (!closed) out.push([L[n - 1][0], L[n - 1][1]]);
  return out;
}
export function poly(pts) {
  const c = curve(pts, true);
  const m = new Uint8Array(N);
  for (let y = 0; y < PH; y++) {
    const Y = y + 0.5;
    const xs = [];
    for (let i = 0; i < c.length; i++) {
      const [x0, y0] = c[i];
      const [x1, y1] = c[(i + 1) % c.length];
      if (y0 <= Y !== y1 <= Y) xs.push(x0 + ((Y - y0) / (y1 - y0)) * (x1 - x0));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.max(0, Math.ceil(xs[i] - 0.5)); x < PW && x + 0.5 < xs[i + 1]; x++) m[y * PW + x] = 1;
  }
  return m;
}
// The same either side of the middle: `half`, from the top round to the
// bottom, x out from the middle.
export const both = (half, cx = CX) => [...half.map(([x, y, s]) => [cx + x, y, s]), ...half.slice().reverse().filter(([x]) => x > 0.01).map(([x, y, s]) => [cx - x, y, s])];
export const sym = (half, cx = CX) => poly(both(half, cx));
export function oval(cx, cy, rx, ry = rx, turn = 0) {
  const m = new Uint8Array(N);
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const r = Math.max(rx, ry) + 1;
  for (let y = Math.max(0, Math.floor(cy - r)); y < Math.min(PH, cy + r); y++) for (let x = Math.max(0, Math.floor(cx - r)); x < Math.min(PW, cx + r); x++) {
    const u = x + 0.5 - cx;
    const v = y + 0.5 - cy;
    const a = (u * c + v * s) / rx;
    const b = (v * c - u * s) / ry;
    if (a * a + b * b <= 1) m[y * PW + x] = 1;
  }
  return m;
}
// A stroke along `pts`, as wide as `w` says along it (a number, or [from,
// to], or [from, middle, to]).
export function stroke(pts, w = 1) {
  const c = curve(pts, false);
  const m = new Uint8Array(N);
  const ws = Array.isArray(w) ? w : [w, w];
  c.forEach(([x, y], i) => {
    const t = (i / Math.max(1, c.length - 1)) * (ws.length - 1);
    const k = Math.min(ws.length - 2, Math.floor(t));
    const r = (ws[k] + (ws[k + 1] - ws[k]) * (t - k)) / 2;
    if (r <= 0.55) {
      const X = Math.floor(x);
      const Y = Math.floor(y);
      if (X >= 0 && Y >= 0 && X < PW && Y < PH) m[Y * PW + X] = 1;
      return;
    }
    for (let v = Math.max(0, Math.floor(y - r)); v <= Math.min(PH - 1, y + r); v++) for (let u = Math.max(0, Math.floor(x - r)); u <= Math.min(PW - 1, x + r); u++) if ((u + 0.5 - x) ** 2 + (v + 0.5 - y) ** 2 <= r * r) m[v * PW + u] = 1;
  });
  return m;
}
export const box = (x0, y0, x1, y1) => {
  const m = new Uint8Array(N);
  for (let y = Math.max(0, y0); y < Math.min(PH, y1); y++) for (let x = Math.max(0, x0); x < Math.min(PW, x1); x++) m[y * PW + x] = 1;
  return m;
};
export const and = (a, b) => a.map((v, i) => v & b[i]);
export const cut = (a, b) => a.map((v, i) => (b[i] ? 0 : v));
export const or = (...l) => l[0].map((_, i) => (l.some((m) => m[i]) ? 1 : 0));
export function moved(m, dx, dy) {
  const o = new Uint8Array(N);
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
    const X = x - dx;
    const Y = y - dy;
    if (X >= 0 && Y >= 0 && X < PW && Y < PH && m[Y * PW + X]) o[y * PW + x] = 1;
  }
  return o;
}

// ----------------------------------------------------------------- light
// (From over their right shoulder as we see it: up and to the left.)
export const ball = (cx, cy, rx, ry = rx, k = 2.5, b = 0) => (x, y) => {
  const u = (x + 0.5 - cx) / rx;
  const v = (y + 0.5 - cy) / ry;
  const w = Math.sqrt(Math.max(0, 1 - u * u - v * v));
  return (-0.42 * u - 0.6 * v + 0.68 * w - 0.5) * k + b;
};
export const tube = (cx, rx, k = 2, b = 0) => (x) => {
  const u = Math.max(-1, Math.min(1, (x + 0.5 - cx) / rx));
  return (-0.5 * u + 0.8 * Math.sqrt(1 - u * u) - 0.62) * k + b;
};

export class Board {
  constructor() {
    this.v = new Float32Array(N);
    this.s = new Uint8Array(N);
    this.k = new Uint8Array(N); // (a line, or by hand: not smoothed)
    this.o = new Array(N).fill(null);
    this.ramps = [null];
    this.made = new Map();
  }

  // A stuff, by its colour.
  stuff(c, kind = 'cloth') {
    const key = `${kind}${hex(c).join()}`;
    let i = this.made.get(key);
    if (i === undefined) {
      i = this.ramps.length;
      this.ramps.push(rampOf(c, kind));
      this.made.set(key, i);
    }
    return i;
  }

  // Laid on. `line`: 1 a dark line round it, 0 none, 0.5 only where it's in
  // shade (under it and to the right).
  fill(m, st, light = 0, line = 1) {
    const f = typeof light === 'function' ? light : () => light;
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
      const i = y * PW + x;
      if (!m[i]) continue;
      this.s[i] = st;
      this.o[i] = null;
      this.k[i] = 0;
      this.v[i] = 3 + f(x, y);
      if (!line) continue;
      const up = y && !m[i - PW];
      const lf = x && !m[i - 1];
      const dn = y < PH - 1 && !m[i + PW];
      const rt = x < PW - 1 && !m[i + 1];
      if (!(up || lf || dn || rt)) continue;
      if (line < 1 && !(dn || rt)) continue;
      this.v[i] = line < 1 ? 1 : 0;
      this.k[i] = 1;
    }
    return this;
  }

  // Lighter or darker by `d` over a mask (`only`: these stuffs).
  tone(m, d, only = null) {
    for (let i = 0; i < N; i++) if (m[i] && this.s[i] && !this.k[i] && (!only || only.includes(this.s[i]))) this.v[i] += d;
    return this;
  }

  // A line drawn on whatever's there, in its own dark.
  crease(pts, w = 1, d = -1.5, only = null) {
    return this.tone(stroke(pts, w), d, only);
  }

  mark(pts, t = 0, w = 1, only = null) {
    const m = stroke(pts, w);
    for (let i = 0; i < N; i++) if (m[i] && this.s[i] && (!only || only.includes(this.s[i]))) {
      this.v[i] = t;
      this.k[i] = 1;
      this.o[i] = null;
    }
    return this;
  }

  // By hand.
  dot(x, y, c, only = null) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= PW || y >= PH) return;
    const i = y * PW + x;
    if (only && !only.includes(this.s[i])) return;
    this.o[i] = hex(c);
    if (!this.s[i]) this.s[i] = this.stuff(c);
    this.k[i] = 1;
  }

  paint(m, c, only = null) {
    for (let i = 0; i < N; i++) if (m[i]) this.dot(i % PW, (i / PW) | 0, c, only);
    return this;
  }

  // What's laid here so far of `st`.
  of(...st) {
    return this.s.map((q) => (st.includes(q) ? 1 : 0));
  }

  clear(m) {
    for (let i = 0; i < N; i++) if (m[i]) {
      this.s[i] = 0;
      this.o[i] = null;
    }
  }

  px() {
    // (No tone's left a speck: patches under three join what's round them.)
    const t = new Uint8Array(N);
    for (let i = 0; i < N; i++) if (this.s[i]) t[i] = this.k[i] ? Math.max(0, Math.min(6, Math.round(this.v[i]))) : Math.max(1, Math.min(5, Math.round(this.v[i])));
    const seen = new Uint8Array(N);
    const set = [];
    for (let i = 0; i < N; i++) {
      if (seen[i] || !this.s[i] || this.k[i]) continue;
      set.length = 0;
      set.push(i);
      seen[i] = 1;
      const rim = [0, 0, 0, 0, 0, 0, 0];
      for (let q = 0; q < set.length; q++) {
        const a = set[q];
        const x = a % PW;
        for (const j of [x ? a - 1 : -1, x < PW - 1 ? a + 1 : -1, a - PW, a + PW]) {
          if (j < 0 || j >= N || this.s[j] !== this.s[i] || this.k[j]) continue;
          if (t[j] !== t[i]) rim[t[j]]++;
          else if (!seen[j]) {
            seen[j] = 1;
            set.push(j);
          }
        }
      }
      if (set.length > 2) continue;
      const most = Math.max(...rim);
      if (most) for (const a of set) t[a] = rim.indexOf(most);
    }
    const p = new Px(PW, PH);
    for (let i = 0; i < N; i++) if (this.s[i]) {
      const c = this.o[i] || this.ramps[this.s[i]][t[i]];
      p.d[i * 4] = c[0];
      p.d[i * 4 + 1] = c[1];
      p.d[i * 4 + 2] = c[2];
      p.d[i * 4 + 3] = 255;
    }
    return p;
  }
}
