// (Round 160) A portrait's colours. ArtSystem's portrait engine (see
// artsystem/portrait.js) says what's at each pixel and how lit it is; this
// gives each stuff its few tones, as ArtSystem does for a small picture,
// and draws the outline: the darkest tone of whatever it borders.
import { Px, hex } from '../pixel.js';
import { tonesOf } from '../tones.js';
import { castPortrait } from './artsystem/portrait.js';

// ------------------------------------------------------------- the picture
// `inks`: what each letter's made of: '#rrggbb', then ':skin' or ':metal'
// for how it takes the light, or '!' to be just that colour, unlit; then
// (Round 161) what its surface is, for the marks it's drawn with: ':straw',
// ':knit', ':rough' (felt, wool), ':fur', ':leather', ':weave', ':quilt',
// ':rib', ':scales' (mail).
const FINISH = new Set(['skin', 'flesh', 'metal', 'gem']);
export function infoOf(inks) {
  const info = {};
  for (const [l, v] of Object.entries(inks)) {
    const fixed = v.endsWith('!');
    const [c, ...of] = (fixed ? v.slice(0, -1) : v).split(':');
    const kind = of.find((q) => FINISH.has(q)) || '';
    const surface = of.find((q) => !FINISH.has(q));
    const T = fixed ? { base: 0, c: [hex(c)] } : tonesOf(c, kind);
    info[l] = { n: T.c.length, base: T.base, finish: kind || 'matte', surface, fixed, group: v, c: T.c };
  }
  return info;
}
export function castInks(model, inks, old) {
  const info = infoOf(inks);
  const r = castPortrait(model, (l) => info[l] || info.k, old);
  return { r, info };
}
// The cast, coloured, and its outline.
export function toPx(r, info, w, h) {
  const p = new Px(w, h);
  const L = r.rows.join('');
  const of = (i) => info[L[i]] || info.k;
  for (let i = 0; i < w * h; i++) {
    if (L[i] === '.') continue;
    const I = of(i);
    p.set(i % w, (i / w) | 0, I.c[I.fixed ? 0 : Number(r.tones[i]) || 0]);
  }
  const full = (x, y) => x >= 0 && y >= 0 && x < w && y < h && L[y * w + x] !== '.';
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (full(x, y) || !(full(x - 1, y) || full(x + 1, y) || full(x, y - 1) || full(x, y + 1))) continue;
    for (const [a, b] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) {
      if (!full(x + a, y + b)) continue;
      const I = of((y + b) * w + x + a);
      p.set(x, y, I.fixed ? hex('#1c1622') : I.c[0]);
      break;
    }
  }
  return p;
}
