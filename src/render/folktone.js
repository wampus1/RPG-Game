// (Round 160) How someone this small is toned. The pieces say what's at each
// pixel (see people.js); light taken from a sculpted form only blotches it at
// this size, so it's toned as whoever draws such a figure by hand would: each
// patch of a stuff as a patch, with a lit side and a shaded one, folds below
// the belt, a band of light on the hair, a shade under whatever overhangs,
// and one dark line where two things of a colour meet.
//   After ArtSystem's rules for small folk (its src/core/smallfolk.ts), on
// plain arrays: there are twenty pictures to a sheet, and a townful of sheets.
export const HAIR = 1;
export const FACE = 2;
export const TRUNK = 3;
export const ARM = 4;
export const HAND = 5;
export const LEG = 6;
export const SHOE = 7;
export const THING = 8;

const MOST = 28 * 44;
const part = new Int16Array(MOST);
const out = new Int8Array(MOST);
const cells = new Int16Array(MOST);
const x0s = new Int16Array(64);
const x1s = new Int16Array(64);

// `role` (0: nothing there), `hue` (one number to a colour), `limb` (which of
// a pair) and `near` for each pixel; `metal` and `skin` by hue; `far`: a limb
// on the side away from us. Sets `tone`: 0 (darkest) to 5, 3 its own colour.
export function toneFolk({ w, h, role, hue, limb, near, metal, skin, far, tone }) {
  const N = w * h;
  part.fill(-1);
  const from = [];
  const P = []; // [role, x0, x1, y0, y1, depth, count, start]
  let end = 0;
  for (let s = 0; s < N; s++) {
    if (!role[s] || part[s] >= 0) continue;
    const id = P.length;
    const r = role[s];
    const start = end;
    let x0 = w;
    let x1 = 0;
    let y0 = h;
    let y1 = 0;
    let d = 0;
    part[s] = id;
    cells[end++] = s;
    for (let k = start; k < end; k++) {
      const a = cells[k];
      const x = a % w;
      const y = (a / w) | 0;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      d += near[a];
      for (let q = 0; q < 4; q++) {
        const j = q === 0 ? (x ? a - 1 : -1) : q === 1 ? (x < w - 1 ? a + 1 : -1) : q === 2 ? a - w : a + w;
        if (j < 0 || j >= N || part[j] >= 0 || role[j] !== r || hue[j] !== hue[s] || limb[j] !== limb[s]) continue;
        part[j] = id;
        cells[end++] = j;
      }
    }
    P.push([r, x0, x1, y0, y1, d / (end - start), end - start]);
    from.push(start);
  }
  for (let id = 0; id < P.length; id++) {
    const [r, x0, x1, y0, y1, dep, count] = P[id];
    const a0 = from[id];
    const W = x1 - x0 + 1;
    const H = y1 - y0 + 1;
    const c = hue[cells[a0]];
    // How wide it is in each row, so a brim, a hem or a cuff's found.
    for (let y = y0; y <= y1; y++) {
      x0s[y] = w;
      x1s[y] = -1;
    }
    for (let k = a0; k < a0 + count; k++) {
      const y = (cells[k] / w) | 0;
      const x = cells[k] % w;
      if (x < x0s[y]) x0s[y] = x;
      if (x > x1s[y]) x1s[y] = x;
    }
    const wide = (y) => (y < y0 || y > y1 ? 0 : x1s[y] - x0s[y] + 1);
    for (let k = a0; k < a0 + count; k++) {
      const i = cells[k];
      const x = i % w;
      const y = (i / w) | 0;
      const a = x0s[y];
      const b = x1s[y];
      const n = b - a + 1;
      const u = n > 1 ? (x - a) / (n - 1) : 0.5; // (0: the side the light's on)
      const v = H > 1 ? (y - y0) / (H - 1) : 0.5;
      const up = y ? i - w : -1;
      const down = y < h - 1 ? i + w : -1;
      const last = down < 0 || part[down] !== id;
      const first = up < 0 || part[up] !== id;
      const o = up >= 0 ? part[up] : -1;
      const L = x ? part[i - 1] : -1;
      const R = x < w - 1 ? part[i + 1] : -1;
      let t = 0;
      if (r === HAIR) {
        // (A band of light that follows the skull, broken by its locks.)
        const band = Math.round(H * 0.24);
        const q = y - y0 - Math.round(1.2 * Math.abs(2 * u - 1));
        t = n < 3 ? (u > 0.6 ? -1 : 0) : u > 0.86 ? -1 : W >= 6 && q >= band && q < band + Math.max(1, Math.round(H * 0.17)) && u > 0.08 && u < 0.76 ? 1 : 0;
        if (H > 5 && v > 0.42 && (x - x0) % 3 === 0 && x > x0 && n > 3) t -= 1;
        if (last && v > 0.4) t = -1;
        if ((L >= 0 && P[L][0] === FACE) || (R >= 0 && P[R][0] === FACE) || (down >= 0 && part[down] >= 0 && P[part[down]][0] === FACE)) t = Math.min(t, -1);
      } else if (r === FACE) {
        t = u > 0.88 && n > 3 ? -1 : 0;
        if (o >= 0 && o !== id && (P[o][0] === HAIR || P[o][0] === THING)) t = -1;
        if (last && n < W) t = -1;
      } else if (r === HAND) t = last && H > 1 ? -1 : 0;
      else if (r === TRUNK) {
        if (skin[c]) t = -1;
        else if (n < 4 && W > 5) t = v < 0.5 ? 1 : 0; // (the sliver beside an arm)
        else if (H <= 2) t = u < 0.4 ? 1 : u > 0.75 ? -1 : 0;
        else {
          t = u < 0.3 && v < 0.62 ? 1 : u > 0.76 ? -1 : 0;
          if (y === y0 && u < 0.6) t = 1;
          if (H > 6) {
            // (Cloth hangs from the belt in folds, and gathers over it.)
            if (v > 0.45 && n >= 6) {
              const g = ((x - x0) / W) * n;
              const f1 = 0.3 * n;
              const f2 = 0.64 * n;
              const f3 = 0.9 * n;
              if (Math.abs(g - f1) < 0.5 || Math.abs(g - f2) < 0.5 || Math.abs(g - f3) < 0.5) t = -1;
              else if (u < 0.7 && (Math.abs(g - f1 + 1) < 0.5 || Math.abs(g - f2 + 1) < 0.5)) t = Math.max(t, 1);
            }
          } else if (last && n > 3) t = Math.min(t, u < 0.5 ? 0 : -1);
        }
      } else if (r === ARM) {
        const l = a ? part[y * w + a - 1] : -1;
        const g = b < w - 1 ? part[y * w + b + 1] : -1;
        const front = l >= 0 && g >= 0 && P[l][0] === TRUNK && P[g][0] === TRUNK;
        t = n <= 1 ? 0 : u < 0.4 && v < 0.6 ? 1 : u > 0.7 && !front ? -1 : 0;
        if (last && H > 3) t = -1;
      } else if (r === LEG) {
        t = n <= 2 ? (u > 0.6 ? -1 : 0) : u < 0.34 && v < 0.75 ? 1 : u > 0.72 ? -1 : 0;
        if (n <= 2 && u < 0.4 && v > 0.3 && v < 0.6) t = 1;
        if (last && H > 4) t = -1;
      } else if (r === SHOE) {
        t = H <= 2 ? (first ? (u < 0.7 ? 1 : 0) : -1) : first && u < 0.75 ? 1 : last || u > 0.8 ? -1 : 0;
      } else if (H <= 1 || W <= 2) t = u < 0.5 ? 0 : -1;
      else {
        // Hats, bags, plates: lit from over them and one side; a brim's a
        // light edge over a dark one.
        const above = wide(y - 1);
        const brim = above > 0 && n >= above + 4;
        const s = 0.62 * (1 - 2 * u) + 0.55 * (1 - 2 * v);
        t = s > 0.34 ? 1 : s < -0.42 ? -1 : 0;
        if (H > 3) {
          if (brim) t = u < 0.7 ? 1 : 0;
          else if (wide(y + 1) >= n + 4 && v > 0.3) t = -1;
        }
        if (last && H > 2 && !brim) t = -1;
      }
      if (metal[c] && u > 0.12 && u < 0.42 && v < 0.5 && r !== HAND) t = 2;
      // What hangs over it throws a shade; one of its own colour in front of
      // it needs a line.
      if (o >= 0 && o !== id) {
        if (r !== HAIR && r !== FACE && near[up] > near[i] && !(P[o][0] === TRUNK && r === TRUNK)) t = Math.min(t, -1);
        if (r === LEG && P[o][0] === TRUNK) t = -1;
      }
      for (let q = 0; q < 3; q++) {
        const j = q === 0 ? i - 1 : q === 1 ? i + 1 : up;
        const p = q === 0 ? L : q === 1 ? R : o;
        if (p < 0 || p === id || hue[j] !== c) continue;
        const pr = P[p][0];
        if (near[j] < near[i] + (q === 2 ? 1 : 0)) continue;
        if ((pr === TRUNK && r === ARM) || (pr === LEG && r === LEG && P[p][5] < dep) || (skin[c] && pr === HAND) || (r === TRUNK && pr === ARM && n < 4 && q === 1) || (r === THING && count < 14)) continue;
        t = Math.min(t, -2);
      }
      if (far[i]) t = Math.min(t - 1, -1);
      if (metal[c] && t < 0 && count > 24 && u > 0.8) t -= 1;
      out[i] = Math.max(0, Math.min(5, 3 + t));
    }
  }
  // Between two legs, a line of shade on the one further from the light.
  for (let i = 1; i < N; i++) {
    const a = part[i - 1];
    const b = part[i];
    if (!(i % w) || a < 0 || b < 0 || a === b || limb[i] === limb[i - 1]) continue;
    if ((P[a][0] === LEG || P[a][0] === SHOE) && (P[b][0] === LEG || P[b][0] === SHOE)) out[i] = 1;
  }
  // A tone that stands alone's a speck, not a detail.
  for (let i = 0; i < N; i++) {
    const id = part[i];
    if (id < 0) continue;
    const x = i % w;
    let n = 0;
    let best = -1;
    let most = 0;
    let alone = true;
    const q = [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w];
    for (const j of q) {
      if (j < 0 || j >= N || part[j] !== id) continue;
      n++;
      if (out[j] === out[i]) alone = false;
      let m = 0;
      for (const g of q) if (g >= 0 && g < N && part[g] === id && out[g] === out[j]) m++;
      if (m > most) {
        most = m;
        best = out[j];
      }
    }
    if (n >= 2 && alone) out[i] = best;
  }
  for (let i = 0; i < N; i++) if (role[i]) tone[i] = out[i];
}
