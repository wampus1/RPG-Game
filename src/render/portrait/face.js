// (Round 159) A face, front on: its shape, eyes, brows, nose and mouth, and
// what they do as its owner feels.
import { hex, shade, mix } from '../pixel.js';
import { CX, PW, noise, sym, oval, stroke, poly, box, and, moved, ball, tube } from './board.js';

export const JAWS = ['oval', 'square', 'round', 'long', 'heart', 'broad'];
export const NOSES = ['straight', 'button', 'broad', 'hooked', 'snub', 'long'];
export const EYE_SHAPES = ['almond', 'round', 'narrow', 'hooded', 'wide', 'drooping'];
export const BROWS = ['soft', 'thick', 'thin', 'arched', 'straight', 'bushy'];
export const LIPS = ['even', 'full', 'thin', 'wide', 'small'];

// Someone's own features: those they've been given, and the rest settled
// from `seed` (who they are), always the same.
export function featuresOf(look, seed = 0) {
  let h = seed | 0;
  if (!seed) for (const c of `${look.skin}|${look.eyeColor || ''}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const of = (list, v, k) => (list.includes(v) ? v : list[Math.floor(noise(h, k) * list.length)]);
  return {
    jaw: look.small ? 'child' : of(JAWS, look.jaw, 1),
    nose: look.small ? 'button' : of(NOSES, look.nose, 2),
    eyes: of(EYE_SHAPES, look.eyeShape, 3),
    brows: look.small ? 'soft' : of(BROWS, look.brows, 4),
    lips: of(LIPS, look.lips, 5),
    set: Math.round((noise(h, 6) - 0.5) * 2), // (eyes a little closer, or wider)
    old: !!look.stoop,
  };
}

// ----------------------------------------------------------------- miens
// What a face does: brows ([inner end, outer end, arch] up), how open the
// eyes are, how far the lower lids push up, where they look, and the mouth
// (how wide, how its corners turn, how open, whether teeth show, pulled to
// one side), with whatever else shows.
const M = (brow, open, low, gaze, mouth, more = {}) => ({ brow, open, low, gaze, mouth: { w: 6, c: 0, open: 0, teeth: 0, skew: 0, ...mouth }, ...more });
export const MIENS = {
  calm: M([0, 0, 0], 1, 0, [0, 0], { c: 0.3 }),
  smile: M([0.6, 0, 0.6], 0.92, 0.7, [0, 0], { w: 7.8, c: 3.4 }, { cheeks: 0.4 }),
  joy: M([1.6, 0.6, 1], 1, 0.9, [0, 0], { w: 8, c: 3.4, open: 3.4, teeth: 1 }, { cheeks: 0.7 }),
  laugh: M([2, 0.6, 1.2], 0, 1, [0, 0], { w: 8.4, c: 3.4, open: 5.4, teeth: 1 }, { cheeks: 0.9, shut: 1 }),
  sad: M([2.6, -1.4, 0], 0.76, 0.2, [0, 0.8], { w: 5.4, c: -1.8 }),
  weep: M([3.2, -1.6, 0], 0.5, 0.8, [0, 0.8], { w: 6, c: -2.4, open: 1.6, teeth: 1 }, { tears: 1, cheeks: 0.7 }),
  cross: M([-2.4, 1, 0], 0.8, 0.4, [0, 0], { w: 5.6, c: -1.5 }, { knit: 1 }),
  rage: M([-3.4, 1.8, 0], 1.05, 0.6, [0, 0], { w: 7.4, c: -1.6, open: 4, teeth: 2 }, { knit: 2, cheeks: 0.8, vein: 1 }),
  fear: M([2.6, 0, 0.6], 1.28, -0.3, [0, 0], { w: 6, c: -1.6, open: 2, teeth: 1 }, { pin: 1, sweat: 1, pale: 1 }),
  shock: M([2.6, 2, 1.4], 1.35, -0.4, [0, 0], { w: 3.6, c: 0, open: 5 }, { pin: 0.6 }),
  sour: M([-1.4, 0.8, 0.2], 0.66, 0.5, [1.4, 0], { w: 5.4, c: -1.4, skew: 1 }, { knit: 0.5 }),
  shy: M([2, -0.2, 0.4], 0.72, 0.4, [-1.6, 1.2], { w: 4.6, c: 0.8, skew: -0.6 }, { cheeks: 1.4 }),
  smug: M([-0.8, 1.6, 1], 0.68, 0.6, [0, 0], { w: 7, c: 2.2, skew: 2 }, { one: 1 }),
  fond: M([1.6, -0.2, 0.8], 0.72, 0.8, [0, 0], { w: 7.4, c: 3 }, { cheeks: 1.1 }),
  weary: M([1, -1, 0], 0.5, 0.1, [0, 0.6], { w: 5.4, c: -0.8 }, { bags: 1 }),
  hurt: M([-1.8, -0.6, 0], 0.4, 1, [0, 0], { w: 6.4, c: -1, open: 1.4, teeth: 2 }, { knit: 1.4, sweat: 1, wink: 1 }),
  wary: M([-1.2, 0.4, 0], 0.62, 0.5, [1.6, 0], { w: 5, c: -0.6 }, { one: 0.7 }),
  think: M([0.4, 1, 0.6], 0.9, 0.1, [1.5, -1.3], { w: 4.6, c: -0.2, skew: 1.2 }, { one: 0.8 }),
};
export const MIEN_IDS = Object.keys(MIENS);

// ----------------------------------------------------------------- the head
// (Its half outline: crown, temple, cheekbone, jaw, chin.)
const SHAPES = {
  oval: [[0, 21], [10, 22.5], [16, 29], [17.4, 39], [16.8, 47], [14.6, 55], [9.6, 62], [4.4, 65], [0, 65.6]],
  square: [[0, 21], [10, 22.5], [16, 29], [17.4, 39], [17.2, 48], [16, 56], [12.2, 62.4], [6.4, 65], [0, 65.4]],
  round: [[0, 21.5], [10.4, 23], [16.6, 29.6], [18, 39], [18, 48], [16, 56], [10.8, 62], [5, 64.4], [0, 64.8]],
  long: [[0, 20.5], [9.6, 22], [15.4, 29], [16.6, 39], [16, 48], [14, 57], [9.6, 64.4], [4.4, 68], [0, 68.4]],
  heart: [[0, 21], [10.4, 22.4], [16.6, 29], [17.8, 38], [16.8, 46], [13.6, 54], [8.2, 61.4], [3.4, 65.4], [0, 66]],
  broad: [[0, 21.4], [10.8, 22.8], [17, 29.4], [18.4, 39], [18.4, 49], [17, 57], [12.6, 63], [6.6, 65.8], [0, 66.2]],
  child: [[0, 21.5], [10.8, 23], [17, 29.6], [18.2, 40], [18, 49], [15, 56.4], [9.4, 61], [4, 63], [0, 63.4]],
};
export const headMask = (F) => sym(SHAPES[F.jaw]);
export const chinOf = (F) => SHAPES[F.jaw].at(-1)[1];

export function drawHead(b, F, skin) {
  const st = b.stuff(skin, 'skin');
  const child = F.jaw === 'child';
  // The ears.
  for (const s of [-1, 1]) {
    b.fill(oval(CX + s * 18.4, 47.4, 3.4, 5), st, s < 0 ? 0 : -1);
    b.crease([[CX + s * 19.2, 45], [CX + s * 18, 47], [CX + s * 18.6, 50]], 1, -1, [st]);
  }
  const m = headMask(F);
  // (Its shadow on the neck, before it's there itself.)
  b.tone(moved(m, 1.5 | 0, 7), -1.5, [st]);
  b.tone(moved(m, 1, 3), -0.6, [st]);
  b.fill(m, st, ball(CX - 3, 40, 31, 38, 1.5, 0.15));
  // Down the side in shade: temple, under the cheekbone, along the jaw.
  const e = SHAPES[F.jaw];
  const jaw = e.at(-3);
  b.tone(and(m, poly([[CX + 16, 26], [CX + 19, 26], [CX + 19, 66], [CX + 2, 70, 1], [CX + 4, chinOf(F) - 1], [CX + jaw[0] - 1.5, jaw[1] - 3], [CX + 12.6, 53], [CX + 14.6, 47], [CX + 14, 38]])), -0.9, [st]);
  b.tone(and(m, poly([[CX - 16.4, 48], [CX - 13, 54], [CX - 8, 61], [CX - 3, 66], [CX - 20, 68, 1]])), -0.7, [st]);
  // The sockets of the eyes, and the brow over them.
  for (const s of [-1, 1]) b.tone(oval(CX + s * (8.4 + F.set * 0.5), 42.6, 6, 3.4), child ? -0.25 : -0.5, [st]);
  b.tone(oval(CX - 3, 31, 10, 5), 0.7, [st]);
  b.tone(oval(CX - 9.5, 51, 4, 2.6), 0.6, [st]);
  b.tone(oval(CX + 8.5, 50.6, 3.2, 2), 0.5, [st]);
  b.tone(oval(CX - 0.6, chinOf(F) - 4, 3.6, 2), 0.6, [st]);
  if (F.old) {
    // (Years: the brow lined, hollows under the eyes, folds by the mouth.)
    b.crease([[CX - 9, 32], [CX - 3, 31], [CX + 4, 31.4], [CX + 9, 32.4]], 1, -0.9, [st]);
    b.crease([[CX - 7, 35], [CX, 34.4], [CX + 7, 35.4]], 1, -0.8, [st]);
    for (const s of [-1, 1]) {
      b.crease([[CX + s * 4.6, 51], [CX + s * 7.6, 54.4], [CX + s * 8.6, 58.6]], 1, -1.4, [st]);
      b.crease([[CX + s * 5.4, 48.4], [CX + s * 9, 49.6], [CX + s * 12, 48.2]], 1, -1.1, [st]);
      b.crease([[CX + s * 14.4, 43], [CX + s * 16, 42]], 1, -1.2, [st]);
      b.crease([[CX + s * 14.4, 45], [CX + s * 16, 46]], 1, -1.2, [st]);
    }
  }
  return st;
}

function drawNose(b, F, st) {
  const at = { straight: [53.4, 2.6], button: [52, 2.2], broad: [53, 3.8], hooked: [54.6, 2.8], snub: [52, 2.8], long: [55.4, 2.6] }[F.nose];
  const [y, w] = at;
  const child = F.jaw === 'child';
  // (Lit down the bridge, dark beside it, a shadow under.)
  b.tone(stroke([[CX - 0.6, 43], [CX - 0.8, y - 2]], [1.4, 2.4]), child ? 0.3 : 0.7, [st]);
  if (!child) b.tone(stroke([[CX + 1.8, 43], [CX + 2, y - 4], [CX + w, y - 1]], [1, 1.6]), -0.9, [st]);
  if (F.nose === 'hooked') b.tone(oval(CX - 0.4, 47, 2, 1.6), 0.8, [st]);
  b.tone(stroke([[CX - w, y + 0.6], [CX, y + 1.4], [CX + w, y + 0.6]], 1.4), -1, [st]);
  const dark = b.ramps[st][0];
  const deep = b.ramps[st][1];
  b.dot(CX - w + 0.6, y, deep, [st]);
  b.dot(CX + w - 0.6, y, deep, [st]);
  if (!child) {
    b.dot(CX - Math.max(1, w - 1.8), y, mix(dark, deep, 0.4), [st]);
    b.dot(CX + Math.max(1, w - 1.8), y, mix(dark, deep, 0.4), [st]);
    if (w > 3) for (const s of [-1, 1]) b.dot(CX + s * (w + 0.4), y - 1, deep, [st]);
  }
  b.dot(CX - 1, y - 2, b.ramps[st][5], [st]);
}

// ------------------------------------------------------------------- eyes
const EYES = {
  // [half as wide, up, down, tilt (outer corners up), lid (heavy)]
  almond: [4.6, 3, 1.7, 0.6, 0],
  round: [4.3, 3.5, 2.1, 0, 0],
  narrow: [5, 2.3, 1.3, 0.8, 0],
  hooded: [4.7, 2.6, 1.7, 0, 1],
  wide: [5.1, 3.5, 1.9, 0.3, 0],
  drooping: [4.7, 3, 1.9, -0.8, 0.5],
};
function drawEyes(b, F, st, look, E) {
  const [w0, up0, dn0, tilt, lid] = EYES[F.eyes];
  const child = F.jaw === 'child';
  const w = w0 + (child ? 0.3 : 0);
  const eyeC = hex(look.eyeColor || '#4a2e1a');
  const [line, deep, dim] = b.ramps[st];
  const lash = mix(line, [16, 10, 20], 0.6);
  const white = [238, 234, 228];
  const y0 = child ? 47 : 45;
  for (const s of [-1, 1]) {
    const ex = CX + s * (8.6 + F.set * 0.5);
    let open = E.open;
    if (E.wink && s > 0) open = 0;
    if (E.one && s > 0) open = Math.min(1.1, open + 0.2);
    const up = up0 * open * (child ? 1.2 : 1);
    const dn = Math.max(0.2, dn0 * (child ? 1.15 : 1) - Math.max(0, E.low) * 0.9 + (E.low < 0 ? 0.6 : 0));
    const cols = [];
    for (let x = Math.round(ex - w); x <= Math.round(ex + w - 1); x++) {
      const u = (x + 0.5 - ex) / w;
      const o = u * s; // (toward the ear)
      const a = Math.max(0, 1 - Math.abs(u) ** 2.6);
      const t = y0 - up * a - tilt * o * 0.8;
      const d = y0 + dn * Math.max(0, 1 - u * u) - tilt * o * 0.4;
      cols.push([x, Math.round(t), Math.round(Math.max(t, d)), o]);
    }
    if (open < 0.2) {
      // (Shut: up in a laugh, down otherwise.)
      for (const [x, , , o] of cols) {
        const u = (x + 0.5 - ex) / w;
        const y = E.shut ? y0 + 1 - 2.4 * (1 - u * u) : y0 + 1.6 * (1 - u * u);
        b.dot(x, y, lash);
        if (Math.abs(u) < 0.7) b.dot(x, y - 1, E.shut ? lash : deep);
        else if (!E.shut && o > 0.7) b.dot(x, y + 1, lash);
      }
      continue;
    }
    const gx = ex + E.gaze[0];
    const gy = y0 - 0.7 + E.gaze[1];
    const r = (child ? 3 : 2.6) * (E.pin ? 1 - E.pin * 0.28 : 1);
    for (const [x, t, d, o] of cols) {
      for (let y = t; y <= d; y++) {
        const q = Math.hypot(x + 0.5 - gx, (y + 0.5 - gy) * 0.92);
        let c = y <= t + 1 ? mix(white, deep, 0.38) : mix(white, dim, Math.abs(o) > 0.7 ? 0.35 : 0.05);
        if (q < r) c = q > r - 0.9 ? mix(eyeC, [12, 8, 20], 0.62) : y > gy ? mix(eyeC, [255, 240, 200], 0.24) : eyeC;
        if (q < r * 0.42) c = [18, 12, 22];
        b.dot(x, y, c);
      }
      // The lash, thicker toward the ear; the lid's fold over it; the
      // lower lid's edge.
      b.dot(x, t, lash);
      if (o > 0.35 || lid) b.dot(x, t - 1, o > 0.35 ? lash : mix(line, deep, 0.3));
      else if (o > -0.7) b.dot(x, t - 2, mix(deep, b.ramps[st][3], 0.35), [st]);
      if (lid && Math.abs(o) < 0.9) b.dot(x, t - 3, deep, [st]);
      if (d > t + 1 && Math.abs(o) < 0.92) b.dot(x, d + 1, mix(deep, dim, o > 0 ? 0.2 : 0.8), [st]);
    }
    b.dot(gx - 1.3, gy - 1.4, [255, 255, 255]);
    if (child) b.dot(gx - 0.3, gy - 1.4, [255, 255, 255]);
    if (look.lashes || look.mark === 'kohl') {
      const X = Math.round(ex + s * w);
      b.dot(X, y0 - 1, lash);
      b.dot(X + s, y0 - 2, lash);
    }
    if (E.bags || F.old) b.crease([[ex - 3.4, y0 + dn + 2.4], [ex, y0 + dn + 3.4], [ex + 3.4, y0 + dn + 2.4]], 1, -1.1, [st]);
    if (E.low > 0.5) b.crease([[ex - 3, y0 + dn + 2], [ex, y0 + dn + 2.2], [ex + 3, y0 + dn + 2]], 1, -0.8, [st]);
  }
}

function drawBrows(b, F, st, hair, E) {
  const c = mix(shade(hair, 0.62), b.ramps[st][0], 0.25);
  const lite = mix(c, hex(hair), 0.5);
  const T = { soft: [2, 1], thick: [3, 1.6], thin: [1.2, 1], arched: [2, 1], straight: [2.4, 1.6], bushy: [3.4, 2.4] }[F.brows];
  const arch = { soft: 1, thick: 0.8, thin: 1.4, arched: 2.2, straight: 0.1, bushy: 0.8 }[F.brows];
  const y0 = F.jaw === 'child' ? 41 : 39;
  for (const s of [-1, 1]) {
    const lift = E.one && s > 0 ? E.one * 1.8 : 0;
    const [i, o, a] = E.brow;
    const X = (d) => CX + s * (d + F.set * 0.5);
    const pts = [[X(3.6), y0 - i + 0.6 - lift * 0.4], [X(8), y0 - (i + o) / 2 - arch - a * 0.7 - lift], [X(13.4), y0 + 1 - o - lift * 0.8]];
    b.paint(stroke(pts, T), c);
    if (F.brows === 'bushy' || F.brows === 'thick') b.paint(stroke(pts.map(([x, y]) => [x, y - 1]), [1, 1]), lite);
  }
  if (E.knit) {
    b.mark([[CX - 2, y0 + 1], [CX - 1.4, y0 - 1.6]], 1, 1, [st]);
    b.mark([[CX + 1.4, y0 + 1], [CX + 1, y0 - 1.6]], 1, 1, [st]);
    if (E.knit > 1) b.crease([[CX - 5, y0 - 4], [CX, y0 - 3], [CX + 5, y0 - 4]], 1, -1, [st]);
  }
}

// ------------------------------------------------------------------ mouth
function drawMouth(b, F, st, look, E, talk) {
  const child = F.jaw === 'child';
  const L = { even: [0, 1], full: [0, 2], thin: [-0.4, 0], wide: [1.2, 1], small: [-1.2, 1] }[F.lips];
  const m = E.mouth;
  const w = Math.max(2.4, m.w * (child ? 0.82 : 1) + L[0] - (talk ? talk * 0.4 : 0));
  const open = Math.max(m.open, talk ? talk * 1.5 : 0) * (child ? 0.85 : 1);
  const y0 = (child ? 57 : F.jaw === 'long' ? 60 : 58.6) - open * 0.3;
  const [line, deep, dim, , lite] = b.ramps[st];
  const lipC = look.mark === 'lips' ? hex('#a82a3a') : mix(dim, [186, 62, 62], 0.42);
  const inside = [70, 18, 28];
  const cols = [];
  for (let x = Math.round(CX - w); x < Math.round(CX + w); x++) {
    const u = (x + 0.5 - CX) / w;
    const y = y0 - m.c * (u * u - 0.35) - m.skew * u * 0.7;
    cols.push([x, y, u]);
  }
  for (const [x, y, u] of cols) {
    const a = 1 - u * u;
    const h = open * Math.sqrt(Math.max(0, a));
    const t = Math.round(y);
    const d = Math.round(y + h);
    if (h >= 0.8) {
      for (let q = t; q <= d; q++) b.dot(x, q, inside);
      if (m.teeth || talk) for (let q = 0; q < (open > 3 ? 2 : 1); q++) if (Math.abs(u) < 0.8) b.dot(x, t + q, q ? [214, 204, 196] : [244, 238, 228]);
      if (m.teeth === 2 && d > t + 1 && Math.abs(u) < 0.7) b.dot(x, d, [226, 218, 208]);
      if (open > 2.6 && m.teeth !== 2 && Math.abs(u) < 0.55) b.dot(x, d, [196, 82, 88]);
      if (Math.abs(u) < 0.96) b.dot(x, t - 1, mix(line, lipC, 0.35));
      b.dot(x, d + 1, a > 0.35 ? lipC : mix(line, lipC, 0.4));
    } else {
      b.dot(x, t, mix(line, deep, Math.abs(u) > 0.8 ? 0.15 : 0.3));
      if (Math.abs(u) < 0.72) b.dot(x, t - 1, mix(lipC, dim, 0.35));
      if (L[1] > 1 && Math.abs(u) < 0.4 && Math.abs(u) > 0.1) b.dot(x, t - 2, mix(lipC, dim, 0.5));
      if (Math.abs(u) < 0.62 && (L[1] || look.mark === 'lips')) b.dot(x, t + 1, lipC);
      if (L[1] > 1 && Math.abs(u) < 0.46) b.dot(x, t + 2, mix(lipC, lite, 0.35));
    }
  }
  // (The corners tucked in a smile; the shadow under the lip.)
  if (m.c > 1.4) for (const s of [-1, 1]) {
    const y = y0 - m.c * 0.65 - m.skew * s * 0.7;
    b.mark([[CX + s * (w + 0.6), y - 1.4], [CX + s * (w + 1.4), y + 0.6]], 1, 1, [st]);
  }
  const yb = y0 + open + (L[1] > 1 ? 3.6 : 2.8);
  b.crease([[CX - 2.6, yb], [CX + 2.6, yb]], 1, -0.9, [st]);
}

// The whole of it, as they feel (`mien`), blinking, or speaking (`talk`: 0
// to 2, how wide).
export function drawFace(b, F, st, look, mien, { blink = false, talk = 0 } = {}) {
  let E = MIENS[mien] || MIENS.calm;
  if (blink) E = { ...E, open: 0, shut: 0, wink: 0 };
  const skin = b.ramps[st][3];
  if (E.pale) b.tone(box(0, 24, PW, 40), 0.4, [st]);
  if (E.cheeks) for (const s of [-1, 1]) {
    const m = oval(CX + s * 10.6, 52, 4.2, 2.4);
    const c = mix(skin, [226, 84, 74], Math.min(0.4, 0.2 * E.cheeks + 0.08));
    b.paint(m, c, [st]);
  }
  drawNose(b, F, st);
  drawEyes(b, F, st, look, E);
  drawBrows(b, F, st, look.hair, E);
  drawMouth(b, F, st, look, E, talk);
  return E;
}
// What's over all: tears, sweat, a vein.
export function drawOver(b, F, st, E) {
  if (E.tears) for (const s of [-1, 1]) {
    for (let y = 48; y < 60; y++) b.dot(CX + s * 9 + (y > 54 ? s : 0), y, y % 5 === 0 ? [255, 255, 255] : [150, 200, 240]);
    b.dot(CX + s * 9 + s, 59, [190, 226, 255]);
  }
  if (E.sweat) for (const [x, y, c] of [[15, 32, '#b8e0ff'], [15, 33, '#8ac0f0'], [16, 33, '#8ac0f0'], [15, 34, '#ffffff'], [16, 34, '#8ac0f0']]) b.dot(CX + x, y, c);
  if (E.vein) for (const [x, y] of [[-13, 28], [-12, 29], [-11, 28], [-12, 31], [-13, 32], [-10, 31]]) b.dot(CX + x, y, '#a83a3a', [st]);
}
// The neck, under the jaw and in its shadow.
export function drawNeck(b, st, small) {
  const w = small ? 6 : 8;
  b.fill(poly([[CX - w, 54, 1], [CX + w, 54, 1], [CX + w, 72], [CX + w + 5, 80, 1], [CX, 96, 1], [CX - w - 5, 80, 1], [CX - w, 72]]), st, tube(CX - 1, w + 6, 1.5, -0.1), 1);
  if (!small) {
    b.crease([[CX - 5, 72], [CX - 2, 79]], 1, -0.8, [st]);
    b.crease([[CX + 5, 72], [CX + 2, 79]], 1, -0.9, [st]);
    b.crease([[CX - 10, 81], [CX - 3, 82.4]], 1, -0.8, [st]);
    b.crease([[CX + 10, 81], [CX + 3, 82.4]], 1, -0.8, [st]);
  }
}
