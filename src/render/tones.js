// (Round 160) A stuff's few tones, dark to light, as ArtSystem mixes them for
// a small picture (its src/script/commands.ts: smallRamp, deepRamp): for the
// people here and their portraits, so the two are of the same colours.
//   Worked out in OKLab, where equal steps look equal.
import { hex } from './pixel.js';

const lin = (c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4);
const unlin = (x) => {
  const q = Math.max(0, Math.min(1, x));
  return Math.max(0, Math.min(255, Math.round((q <= 0.0031308 ? 12.92 * q : 1.055 * q ** (1 / 2.4) - 0.055) * 255)));
};
export function toLab([R, G, B]) {
  const [r, g, b] = [lin(R), lin(G), lin(B)];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return { L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s };
}
export function fromLab({ L, a, b }) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [unlin(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), unlin(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), unlin(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)];
}
const toward = (H, to, t) => {
  const d = Math.atan2(Math.sin(to - H), Math.cos(to - H));
  return H + Math.sign(d) * Math.min(Math.abs(d), t);
};
const half = (a, b) => ({ L: (a.L + b.L) / 2, a: (a.a + b.a) / 2, b: (a.b + b.b) / 2 });

// A stuff's tones, dark to light: warm colours darken through red-brown,
// the others through violet. Six (the fourth its own colour); skin has one
// more between every two.
const made = new Map();
export function tonesOf(colour, kind = '') {
  const key = `${colour}:${kind}`;
  let T = made.get(key);
  if (T) return T;
  const o = toLab(hex(colour));
  const C = Math.hypot(o.a, o.b);
  const H = Math.atan2(o.b, o.a);
  const skin = kind === 'skin' || kind === 'flesh';
  if (kind === 'metal') {
    // (Nearly black to nearly white, round its own.)
    const hi = Math.min(0.96, o.L + 0.32);
    const lo = Math.max(0.13, o.L - 0.44);
    const n = Math.max(5, Math.min(7, Math.round((hi - lo) / 0.13) + 1));
    const dl = (hi - lo) / (n - 1);
    const base = Math.round((o.L - lo) / dl);
    T = { base, c: Array.from({ length: n }, (_, i) => {
      const k = i - base;
      if (!k) return hex(colour);
      const h = C < 0.02 ? H : toward(H, k > 0 ? 1.571 : 4.625, Math.abs(k) * 0.122);
      const c = C * Math.max(0.35, k > 0 ? 1 - 0.06 * k : 1 + 0.05 * k);
      return fromLab({ L: Math.max(0.08, Math.min(0.98, o.L + k * dl)), a: Math.cos(h) * c, b: Math.sin(h) * c });
    }) };
  } else {
    const room = Math.max(0.05, o.L - 0.19);
    const cool = H > 0.2 && H < 2.2 ? 0.45 : -1.25;
    const tone = (d, i) => {
      const q = Math.abs(i) / 3;
      const h = i < 0 ? toward(H, cool, (skin ? 0.3 : 0.42) * q) : toward(H, 1.7, 0.12 * i);
      const c = i < 0 ? C * (1 - 0.1 * q) * (i === -3 ? 0.75 : 1) + 0.01 * q : C * (1 - 0.08 * i);
      return { L: Math.min(0.97, o.L + d), a: Math.cos(h) * c, b: Math.sin(h) * c };
    };
    const t = [tone(-Math.min(0.4, room), -3), tone(-Math.min(0.24, room * 0.72), -2), tone(-Math.min(0.125, room * 0.4), -1), o, tone(skin ? 0.075 : 0.105, 1), tone(skin ? 0.15 : 0.2, 2)];
    T = kind === 'skin' ? { base: 6, c: t.slice(0, 5).flatMap((c, i) => [c, half(c, t[i + 1])]).map(fromLab) } : { base: 3, c: t.map(fromLab) };
  }
  made.set(key, T);
  if (made.size > 600) made.delete(made.keys().next().value);
  return T;
}
// (Blood under the skin, rather than paint on it.)
export function flushed(skin, red, k = 0.5) {
  const a = toLab(hex(skin));
  const b = toLab(hex(red));
  const g = (u, v) => u + (v - u) * k;
  return `#${fromLab({ L: a.L - 0.02, a: g(a.a, b.a), b: g(a.b, b.b) }).map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}
