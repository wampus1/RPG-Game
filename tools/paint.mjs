// The words a master's stuffs are said in (art/*.mjs), put into ArtSystem's.
//   (Round 158: this used to colour them itself, and took all the depth out
// of what ArtSystem had lit. Now all it does is say which colour's which.)
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
export const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const hexOf = (c) => `#${c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;
// `by` tones lighter or darker (a dark one a little toward violet).
export function shade(hex, by) {
  const [R, G, B] = rgb(hex).map((v) => lin(v / 255));
  const l = Math.cbrt(0.4122 * R + 0.5363 * G + 0.0515 * B);
  const m = Math.cbrt(0.2119 * R + 0.6807 * G + 0.1074 * B);
  const s = Math.cbrt(0.0883 * R + 0.2817 * G + 0.63 * B);
  const k = 1 + by * 0.18;
  const L = (0.2105 * l + 0.7936 * m - 0.0041 * s) * k;
  const a = (1.978 * l - 2.4286 * m + 0.4506 * s) * k;
  const b = (0.0259 * l + 0.7828 * m - 0.8087 * s) * k + (by < 0 ? by * 0.008 : 0);
  const p = (L + 0.3963 * a + 0.2158 * b) ** 3;
  const q = (L - 0.1056 * a - 0.0639 * b) ** 3;
  const r = (L - 0.0894 * a - 1.2915 * b) ** 3;
  return hexOf([4.0767 * p - 3.3077 * q + 0.231 * r, -1.2684 * p + 2.6098 * q - 0.3414 * r, -0.0042 * p - 0.7034 * q + 1.7076 * r].map((v) => gam(Math.max(0, v)) * 255));
}

// '#hex', '#hex!' (one flat colour) and '#hex:words' are ArtSystem's own;
// 'a-1' is stuff `a` a tone darker; '~-1' a line drawn darker than whatever
// it's drawn on (its own flat colour till then: see `drawnOn`).
const KEYS = ['#ff00fe', '#fe00ff'];
export function materials(mats) {
  const out = {};
  const over = {};
  for (const [k, v] of Object.entries(mats)) {
    let m;
    if ((m = v.match(/^~([+-][\d.]+)$/))) {
      const key = KEYS[Object.keys(over).length];
      over[key] = +m[1];
      out[k] = `${key}!`;
    } else if ((m = v.match(/^([a-zA-Z])([+-][\d.]+)$/))) {
      const of = mats[m[1]];
      out[k] = shade(of.slice(0, 7), +m[2]) + of.slice(7);
    } else out[k] = v;
  }
  return { out, over };
}
// The lines drawn over it, in a dark (or light) of what's under them.
export function drawnOn(d, w, h, over) {
  const o = new Uint8Array(d);
  const key = (i) => (d[i + 3] ? over[hexOf([d[i], d[i + 1], d[i + 2]])] : undefined);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    const by = key(i);
    if (by === undefined) continue;
    const c = [0, 0, 0];
    let n = 0;
    for (let r = 1; r < 4 && !n; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const X = x + dx;
      const Y = y + dy;
      const j = (Y * w + X) * 4;
      if (X < 0 || Y < 0 || X >= w || Y >= h || !d[j + 3] || key(j) !== undefined || d[j] + d[j + 1] + d[j + 2] < 110) continue;
      for (let q = 0; q < 3; q++) c[q] += d[j + q];
      n++;
    }
    const t = n ? rgb(shade(hexOf(c.map((v) => v / n)), by * 1.7)) : [28, 20, 34];
    // (Few colours: to the nearest eight.)
    for (let q = 0; q < 3; q++) o[i + q] = Math.min(255, Math.round(t[q] / 8) * 8);
  }
  return o;
}
