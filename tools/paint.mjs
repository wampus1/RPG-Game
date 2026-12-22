// How a figure of ArtSystem's is painted: its shapes and its light are
// ArtSystem's, its colours and their clusters are set here, as a sprite's
// are by hand.
//   A short ramp to a material (five tones, dark ones turned toward violet
// and light ones toward yellow; none near white), so nothing shines that
// isn't metal or wet; the light evened out over each form first, so it's
// lit as one body and not muscle by muscle; tones in whole patches, no
// stray pixels; no texture anywhere, but that the edge of the lit patch on
// fur is broken into short strokes that lie along it; and an edge drawn
// round it in the material's own dark.
const OUTLINE = [22, 16, 28];

const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function toLch([r, g, b]) {
  const [R, G, B] = [r, g, b].map((v) => lin(v / 255));
  const l = Math.cbrt(0.4122 * R + 0.5363 * G + 0.0515 * B);
  const m = Math.cbrt(0.2119 * R + 0.6807 * G + 0.1074 * B);
  const s = Math.cbrt(0.0883 * R + 0.2817 * G + 0.63 * B);
  const L = 0.2105 * l + 0.7936 * m - 0.0041 * s;
  const a = 1.978 * l - 2.4286 * m + 0.4506 * s;
  const q = 0.0259 * l + 0.7828 * m - 0.8087 * s;
  return [L, Math.hypot(a, q), Math.atan2(q, a) * 180 / Math.PI];
}
function fromLch([L, C, h]) {
  const a = C * Math.cos(h * Math.PI / 180);
  const b = C * Math.sin(h * Math.PI / 180);
  const l = (L + 0.3963 * a + 0.2158 * b) ** 3;
  const m = (L - 0.1056 * a - 0.0639 * b) ** 3;
  const s = (L - 0.0894 * a - 1.2915 * b) ** 3;
  return [4.0767 * l - 3.3077 * m + 0.231 * s, -1.2684 * l + 2.6098 * m - 0.3414 * s, -0.0042 * l - 0.7034 * m + 1.7076 * s]
    .map((v) => Math.max(0, Math.min(255, Math.round(gam(Math.max(0, v)) * 255))));
}
const toward = (h, to, by) => {
  const d = ((to - h + 540) % 360) - 180;
  return h + Math.sign(d) * Math.min(Math.abs(d), by);
};
export function ramp(hex) {
  const [L, C, h] = toLch(rgb(hex));
  const grey = C < 0.02;
  return [
    [L * 0.44, C * 0.52 + (grey ? 0.012 : 0.004), grey ? 295 : toward(h, 300, 26)],
    [L * 0.63, C * 0.74 + (grey ? 0.01 : 0.002), grey ? 290 : toward(h, 300, 16)],
    [L * 0.82, C * 0.92, toward(h, 300, 7)],
    [L, C, h],
    [Math.min(0.97, L + (1 - L) * 0.26), C * 0.86, toward(h, 95, 9)],
  ].map(fromLch);
}

// The words of a material: '#hex' (matte), '#hex!' (one flat colour),
// '#hex:fur' (its lit edge in strokes), '#hex:metal' (a hard light),
// 'a-1' (material `a`, a tone darker), '~-1' (whatever's under it, darker).
export function material(v) {
  let m;
  if ((m = v.match(/^~([+-][\d.]+)$/))) return { over: +m[1] };
  if ((m = v.match(/^([a-zA-Z])([+-][\d.]+)$/))) return { of: m[1], by: +m[2] };
  if ((m = v.match(/^(#[0-9a-f]{6})(!?)(?::(\w+))?$/))) return m[2] ? { flat: rgb(m[1]) } : { ramp: ramp(m[1]), kind: m[3] || 'matte' };
  throw new Error(`no such material: ${v}`);
}
export const isFlat = (v) => /!$/.test(v);

// `rows` its letters, `tones` its light ('0' to '9', evenly), as renderSculpt
// gives them; `at` [x, y] what its strokes are fast to (its hip).
export function paint({ rows, tones, w, h, mats, at = [0, 0] }) {
  const N = w * h;
  const M = Object.fromEntries(Object.entries(mats).map(([k, v]) => [k, material(v)]));
  const letter = rows.join('');
  const m = Array.from({ length: N }, (_, i) => (letter[i] === '.' ? null : M[letter[i]]));
  // A material's own, or the one it's a shade of.
  const own = (q) => (q && q.of ? M[q.of] : q);
  const light = new Float32Array(N);
  const line = new Uint8Array(N);
  for (let i = 0; i < N; i++) if (m[i] && !m[i].flat && !m[i].over) {
    light[i] = (tones.charCodeAt(i) - 47.5) / 10;
    line[i] = tones[i] === '0' ? 1 : 0;
  }
  // The light evened out over each form.
  const soft = new Float32Array(N);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (!m[i] || m[i].flat || m[i].over) continue;
    let s = 0;
    let n = 0;
    const r = own(m[i]).kind === 'metal' ? 1 : 2;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const xx = x + dx;
      const yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
      const j = yy * w + xx;
      if (letter[j] !== letter[i] || line[j]) continue;
      const k = 1 / (1 + dx * dx + dy * dy);
      s += light[j] * k;
      n += k;
    }
    soft[i] = n ? s / n : light[i];
  }
  const level = new Int8Array(N).fill(-1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    const q = m[i];
    if (!q || q.flat || q.over) continue;
    const o = own(q);
    let v = soft[i];
    if (o.kind === 'fur') {
      // (Strokes lying back and down along it, each four or so long.)
      const u = (x - at[0]) * 0.85 + (y - at[1]) * 0.5;
      const t = (x - at[0]) * -0.5 + (y - at[1]) * 0.85;
      const row = Math.floor(t / 1.7);
      const k = ((u + ((row * 7) % 5) * 1.3) / 5.2) % 1;
      v += ((k + 1) % 1 < 0.5 ? 0.045 : -0.045);
    }
    const T = o.kind === 'metal' ? [0.14, 0.36, 0.5, 0.76] : [0.13, 0.3, 0.47, 0.75];
    let l = 0;
    while (l < 4 && v > T[l]) l++;
    if (line[i]) l = 0;
    level[i] = l;
  }
  // Whole patches: what's too small to be meant goes into what's round it.
  const near = (i) => [i % w ? i - 1 : -1, i % w < w - 1 ? i + 1 : -1, i - w, i + w].filter((j) => j >= 0 && j < N);
  for (let pass = 0; pass < 2; pass++) {
    const seen = new Uint8Array(N);
    for (let s = 0; s < N; s++) {
      if (level[s] < 0 || seen[s]) continue;
      const patch = [s];
      seen[s] = 1;
      const round = {};
      for (let k = 0; k < patch.length; k++) for (const j of near(patch[k])) {
        if (level[j] < 0 || letter[j] !== letter[s]) continue;
        if (level[j] === level[s]) {
          if (!seen[j]) {
            seen[j] = 1;
            patch.push(j);
          }
        } else round[level[j]] = (round[level[j]] || 0) + 1;
      }
      const best = Object.entries(round).sort((a, b) => b[1] - a[1])[0];
      if (patch.length < (level[s] === 0 ? 3 : 5) && best) for (const i of patch) level[i] = +best[0];
    }
  }
  // Colours; then what's drawn on it, a tone off what it's on.
  const d = new Uint8Array(N * 4);
  const put = (i, c) => {
    d[i * 4] = c[0];
    d[i * 4 + 1] = c[1];
    d[i * 4 + 2] = c[2];
    d[i * 4 + 3] = 255;
  };
  const toneOf = (q, l) => own(q).ramp[Math.max(0, Math.min(4, Math.round(l + (q.by || 0))))];
  for (let i = 0; i < N; i++) {
    const q = m[i];
    if (!q) continue;
    if (q.flat) put(i, q.flat);
    else if (!q.over) put(i, toneOf(q, level[i]));
  }
  for (let i = 0; i < N; i++) {
    const q = m[i];
    if (!q || !q.over) continue;
    let b = -1;
    let bd = 99;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
      const j = i + dy * w + dx;
      if (j < 0 || j >= N || level[j] < 0 || dx * dx + dy * dy >= bd) continue;
      bd = dx * dx + dy * dy;
      b = j;
    }
    put(i, b < 0 ? OUTLINE : toneOf(m[b], Math.max(1, level[b]) + q.over));
  }
  // The edge.
  const o = new Uint8Array(d);
  for (let i = 0; i < N; i++) {
    if (d[i * 4 + 3]) continue;
    const j = near(i).find((k) => d[k * 4 + 3] && Math.abs((k % w) - (i % w)) <= 1);
    if (j === undefined) continue;
    const q = own(m[j]);
    const c = q && q.ramp ? q.ramp[0].map((v, k) => Math.round(v * 0.38 + OUTLINE[k] * 0.62)) : OUTLINE;
    o.set([...c, 255], i * 4);
  }
  return o;
}
