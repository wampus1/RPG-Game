// (Round 160) How someone this small is toned. The pieces say what's at each
// pixel (see people.js); light taken from a sculpted form only blotches it at
// this size, so it's toned as whoever draws such a figure by hand would: each
// patch of a stuff as a patch, with a lit side and a shaded one, folds below
// the belt, a band of light on the hair, a shade under whatever overhangs,
// and one dark line where two things of a colour meet.
//   (Round 162) Light and shade follow the outline and taper to a pixel, and
// folds and locks are single lines of no two lengths. Cut by columns and bands
// they came out as squares, and a square of tone two pixels wide looks like
// one big pixel beside a line one wide.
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
const flood = new Int16Array(MOST);
const seen = new Uint8Array(MOST);
// How far down a lock parts from the rest, how the shine's edge frays, and
// where folds start (how far across, how far down), wide and narrow.
const LOCKS = [0.5, 0.68, 0.42, 0.78, 0.58];
const FRAY = [0.9, 0, 1.4, 0.3, 0];
const FOLDS = [[0.26, 0.5], [0.5, 0.72], [0.7, 0.38]];
const FEW = [[0.34, 0.45], [0.64, 0.66]];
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
    const [r, x0, x1, y0, y1, , count] = P[id];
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
      const lit = x - a; // (how far in from the light's edge, and the dark's)
      const dim = b - x;
      const up = y ? i - w : -1;
      const down = y < h - 1 ? i + w : -1;
      const last = down < 0 || part[down] !== id;
      const first = up < 0 || part[up] !== id;
      const o = up >= 0 ? part[up] : -1;
      const L = x ? part[i - 1] : -1;
      const R = x < w - 1 ? part[i + 1] : -1;
      let t = 0;
      if (r === HAIR) {
        // (A band of light that bends with the skull, thick toward the light
        // and frayed below; the locks lean out from the middle.)
        const mid = 2 * u - 1;
        const q = y - y0 - H * 0.27 - 1.5 * mid * mid;
        t = n >= 3 && dim < Math.max(1, Math.round(n * 0.15 * (0.5 + v))) ? -1 : 0;
        if (W >= 6 && n >= 5 && !t && lit > 0 && u < 0.78 && q >= -0.5 && q < (u < 0.46 ? 1.6 : 0.8) * Math.min(1, H / 11) + (H > 9 ? FRAY[(x * 7 + 3) % 5] : 0) - 0.5) t = 1;
        if (H > 5 && n > 4 && lit > 0 && dim > 0) for (let g = 0; g * 3.4 + 2.2 < W; g++) {
          const root = x0 + 2.2 + g * 3.4 + ((g * 5) % 3) * 0.4;
          if (v >= LOCKS[g % 5] && x === Math.round(root + ((root - (x0 + x1) / 2) / W) * 2.4 * (v - LOCKS[g % 5]))) t = -1;
        }
        if ((L >= 0 && P[L][0] === FACE) || (down >= 0 && part[down] >= 0 && P[part[down]][0] === FACE)) t = -1;
      } else if (r === FACE) {
        t = u > 0.88 && n > 3 ? -1 : 0;
        if (o >= 0 && o !== id && (P[o][0] === HAIR || P[o][0] === THING)) t = -1;
        if (last && n < W) t = -1;
      } else if (r === HAND) t = last && H > 1 && lit > 0 ? -1 : 0;
      else if (r === TRUNK) {
        if (skin[c]) t = -1;
        else if (n < 4 && W > 5) t = v < 0.5 && !lit ? 1 : 0; // (the sliver beside an arm)
        else if (H <= 2) t = dim < Math.max(1, Math.round(n * 0.2)) ? -1 : first && lit < n * 0.4 ? 1 : 0;
        else {
          const swell = Math.sin(Math.PI * Math.min(1, (v + 0.12) / 0.86));
          t = n >= 3 && dim < Math.max(1, Math.round(n * (0.1 + 0.13 * v))) ? -1 : lit < Math.round(n * 0.27 * swell) ? 1 : 0;
          if (metal[c] && lit === 1 && n > 4 && v > 0.1 && v < 0.45) t = 2;
          if (H > 5 && n >= 6) {
            // (Cloth hangs from the belt in folds that lean outward.)
            for (const [f, top] of n >= 9 ? FOLDS : FEW) {
              const at = f * n + (f - 0.5) * 2.6 * (v - top);
              if (v >= top && u * n >= at && u * n < at + 1) t = -1;
            }
          } else if (last && n > 3 && lit > n * 0.55) t = -1;
        }
      } else if (r === ARM) {
        const l = a ? part[y * w + a - 1] : -1;
        const g = b < w - 1 ? part[y * w + b + 1] : -1;
        const front = l >= 0 && g >= 0 && P[l][0] === TRUNK && P[g][0] === TRUNK;
        t = n >= 3 && !dim && !front ? -1 : !lit && v < 0.55 && (n > 1 || v < 0.3) ? 1 : 0;
        if (last && H > 3 && lit > 0) t = -1;
      } else if (r === LEG) {
        t = n >= 2 && !dim ? -1 : n >= 3 && !lit && v > 0.08 && v < 0.6 ? 1 : 0;
        if (n > 4 && dim === 1 && v > 0.55) t = -1;
      } else if (r === SHOE) {
        t = H <= 2 ? (!first && dim < n * 0.4 ? -1 : 0) : n >= 3 && !dim ? -1 : first && lit < Math.max(1, n * 0.5) ? 1 : 0;
      } else if (H <= 1 || W <= 2) t = u < 0.5 ? 0 : -1;
      else {
        // Hats, bags, plates: light and shade are crescents along the rim; a
        // brim's a light edge over a dark one.
        const above = wide(y - 1);
        const brim = above > 0 && n >= above + 4;
        const big = W >= 5 && H >= 5;
        let up2 = 0; // (how far to the rim, toward the light and away)
        let down2 = 0;
        for (let q = i - w - 1; up2 < 3 && q >= 0 && x > up2 && part[q] === id; q -= w + 1) up2++;
        for (let q = i + w + 1; down2 < 3 && q < N && x + down2 < w - 1 && part[q] === id; q += w + 1) down2++;
        t = down2 < (big && u > 0.5 ? 2 : 1) && up2 > 0 ? -1 : up2 < (big ? 2 : 1) && u < 0.62 && v < 0.62 && !(big && !up2 && !lit) ? 1 : 0;
        if (H > 3) {
          if (brim) t = lit > 0 && u < 0.6 ? 1 : 0;
          else if (wide(y + 1) >= n + 4 && v > 0.3) t = -1;
        }
        if (metal[c] && big && up2 === 1 && u > 0.12 && u < 0.45 && v < 0.5) t = 2;
      }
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
        if ((pr === TRUNK && r === ARM) || ((pr === LEG || pr === SHOE) && (r === LEG || r === SHOE) && limb[j] !== limb[i]) || (skin[c] && pr === HAND) || (r === TRUNK && pr === ARM && n < 4 && q === 1) || (r === THING && count < 14)) continue;
        t = Math.min(t, -2);
      }
      if (r === TRUNK && n > 3) {
        // (One line between a sleeve and the coat it's of, light beside it.)
        const sleeve = (j, p) => p >= 0 && P[p][0] === ARM && hue[j] === c;
        if (sleeve(i - 1, L) || sleeve(i + 1, R)) t = -1;
        else if (lit === 1 && v > 0.1 && v < 0.5 && L === id && x > 1 && sleeve(i - 2, part[i - 2])) t = 1;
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
  unblock(w, h);
  // (A hand all of one tone has its thumb side in shade.)
  for (let id = 0; id < P.length; id++) {
    const n = P[id][6];
    if (P[id][0] !== HAND || n < 4) continue;
    let m = cells[from[id]];
    let flat = true;
    for (let k = from[id] + 1; k < from[id] + n; k++) {
      const i = cells[k];
      if (out[i] !== out[m]) flat = false;
      if (((i / w) | 0) + (i % w) > ((m / w) | 0) + (m % w)) m = i;
    }
    if (flat) out[m] = Math.max(0, out[m] - 1);
  }
  for (let i = 0; i < N; i++) if (role[i]) tone[i] = out[i];
}

// (Round 162) A patch of tone that fills a square, two to four across, looks
// like a pixel of another size: it loses the corner that reaches furthest
// into what it's part of, and reads as a curve.
const CORNERS = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
function unblock(w, h) {
  const N = w * h;
  seen.fill(0);
  for (let s = 0; s < N; s++) {
    if (seen[s] || part[s] < 0) continue;
    const id = part[s];
    let end = 1;
    let x0 = w;
    let x1 = 0;
    let y0 = h;
    let y1 = 0;
    flood[0] = s;
    seen[s] = 1;
    for (let k = 0; k < end; k++) {
      const a = flood[k];
      const x = a % w;
      const y = (a / w) | 0;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      for (let q = 0; q < 4; q++) {
        const j = q === 0 ? (x ? a - 1 : -1) : q === 1 ? (x < w - 1 ? a + 1 : -1) : q === 2 ? a - w : a + w;
        if (j < 0 || j >= N || seen[j] || part[j] !== id || out[j] !== out[a]) continue;
        seen[j] = 1;
        flood[end++] = j;
      }
    }
    const W = x1 - x0 + 1;
    const H = y1 - y0 + 1;
    if (W < 2 || H < 2 || W > 4 || H > 4 || end < W * H) continue;
    let best = -1;
    let most = 0;
    let to = 0;
    for (const [dx, dy] of CORNERS) {
      const x = dx < 0 ? x0 : x1;
      const i = (dy < 0 ? y0 : y1) * w + x;
      const p = x + dx >= 0 && x + dx < w && part[i + dx] === id;
      const q = i + dy * w >= 0 && i + dy * w < N && part[i + dy * w] === id;
      const m = (p ? 1 : 0) + (q ? 1 : 0);
      if (m > most && (m > 1 || W * H < 10)) {
        most = m;
        best = i;
        to = out[p ? i + dx : i + dy * w];
      }
    }
    if (best >= 0) out[best] = to;
  }
}
