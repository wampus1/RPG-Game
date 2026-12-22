// How a figure of ArtSystem's is coloured: its shapes, its light and which
// tone of its colour each pixel has are ArtSystem's own; here's only what
// those tones are, and the edge drawn round it.
//   (Round 158: this used to even its light out over each form and bring it
// down to five tones in whole patches. That was where all the depth of it
// went: every lock and scale it had been given, painted out again.)
//   Seven tones to a stuff, the dark ones turned toward violet and the light
// ones toward yellow; the lightest well short of white, but on metal.
const OUTLINE = [22, 16, 28];
export const TONES = 7;
export const BASE = 4;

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
// `by`: the whole of it that many tones lighter or darker (a far leg).
function ramp(hex, kind, by = 0) {
  let [L, C, h] = toLch(rgb(hex));
  const grey = C < 0.02;
  L *= 1 + by * 0.16;
  C *= 1 + by * 0.08;
  const down = [0.36, 0.5, 0.66, 0.83].map((k, i) => [L * k, C * [0.62, 0.8, 0.95, 1.02][i] + (grey ? 0.012 : 0), grey ? 292 : toward(h, 300, [24, 17, 10, 4][i])]);
  const up = (kind === 'metal' ? [0.38, 0.82] : [0.2, 0.42]).map((k, i) => [L + (1 - L) * k, C * (kind === 'metal' ? [0.8, 0.4] : [0.94, 0.78])[i], toward(h, 95, [6, 13][i])]);
  return [...down, [L, C, h], ...up].map(fromLch);
}

// The words of a stuff: '#hex', '#hex!' (one flat colour), '#hex:metal'
// (a hard light), 'a-1' (stuff `a`, a tone darker), '~-1' (whatever's under
// it, darker).
export function materials(mats) {
  const out = {};
  const of = (v) => {
    let m;
    if ((m = v.match(/^~([+-][\d.]+)$/))) return { over: +m[1] };
    if ((m = v.match(/^([a-zA-Z])([+-][\d.]+)$/))) {
      const [, hex, , kind] = mats[m[1]].match(/^(#[0-9a-f]{6})(!?)(?::(\w+))?$/);
      return { ramp: ramp(hex, kind, +m[2]), kind: kind || 'matte' };
    }
    if ((m = v.match(/^(#[0-9a-f]{6})(!?)(?::(\w+))?$/))) return m[2] ? { flat: rgb(m[1]) } : { ramp: ramp(m[1], m[3]), kind: m[3] || 'matte' };
    throw new Error(`no such stuff: ${v}`);
  };
  for (const [k, v] of Object.entries(mats)) out[k] = of(v);
  return out;
}
export const isFlat = (v) => /!$/.test(v) || v[0] === '~';

// `rows` its letters, `tones` the tone each is ('0' its darkest), as
// renderSculpt gives them.
export function paint({ rows, tones, w, h, mats }) {
  const N = w * h;
  const M = materials(mats);
  const letter = rows.join('');
  const m = Array.from({ length: N }, (_, i) => (letter[i] === '.' ? null : M[letter[i]]));
  const tone = (i) => Math.max(0, Math.min(TONES - 1, parseInt(tones[i], 36) || 0));
  const d = new Uint8Array(N * 4);
  const put = (i, c) => d.set([c[0], c[1], c[2], 255], i * 4);
  for (let i = 0; i < N; i++) {
    const q = m[i];
    if (!q || q.over) continue;
    put(i, q.flat || q.ramp[tone(i)]);
  }
  // What's drawn on it (a crease, a scar): some tones off what it's on.
  for (let i = 0; i < N; i++) {
    if (!m[i] || !m[i].over) continue;
    let b = -1;
    let bd = 99;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
      const j = i + dy * w + dx;
      if (j < 0 || j >= N || !m[j] || !m[j].ramp || dx * dx + dy * dy >= bd) continue;
      bd = dx * dx + dy * dy;
      b = j;
    }
    put(i, b < 0 ? OUTLINE : m[b].ramp[Math.max(0, Math.min(TONES - 1, Math.round(Math.max(2, tone(b)) + m[i].over * 2)))]);
  }
  // The edge, in the dark of what it's the edge of.
  const o = new Uint8Array(d);
  for (let i = 0; i < N; i++) {
    if (m[i]) continue;
    const j = [i % w ? i - 1 : -1, i % w < w - 1 ? i + 1 : -1, i - w, i + w].find((k) => k >= 0 && k < N && m[k]);
    if (j === undefined) continue;
    o.set([...(m[j].ramp ? m[j].ramp[0].map((v, k) => Math.round(v * 0.4 + OUTLINE[k] * 0.6)) : OUTLINE), 255], i * 4);
  }
  return o;
}
