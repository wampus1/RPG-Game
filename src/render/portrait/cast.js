// (Round 160) One frame of a portrait. The first of a face is cast whole;
// a blink or an open mouth after it is cast again only where it moves, the
// rest kept from the first (a third of the work, and nothing else stirs).
import { castInks, toPx } from './paint.js';
import { drawStrokes, parseStrokes } from './strokes.js';

export const FRAMES = ['blink', 'talk1', 'talk2'];
export function boxOf(frame, model, base) {
  const U = base.r.U;
  const [ax, ay] = model.at;
  const E = base.r.eyes;
  const fit = (a, b, c, d) => [Math.max(0, Math.floor(a)), Math.max(0, Math.floor(b)), Math.min(model.w, Math.ceil(c)), Math.min(model.h, Math.ceil(d))];
  if (frame === 'blink') {
    if (!E.length) return null;
    const xs = E.map((e) => e[0]);
    const ys = E.map((e) => e[1]);
    return fit(Math.min(...xs) - 2.6 * U, Math.min(...ys) - 2 * U, Math.max(...xs) + 2.6 * U, Math.max(...ys) + 2.2 * U);
  }
  const beard = model.forms.some((f) => f.kind === 'beard');
  return fit(ax - 8 * U, ay + 1.5 * U, ax + 9 * U, beard ? model.h : ay + 11.5 * U);
}
export function castFrame(model, inks, base = null, frame = null) {
  const box = base && frame ? boxOf(frame, model, base) : null;
  const { r, info } = castInks(model, inks, box ? { keep: base.r.keep, box } : undefined);
  const px = toPx(r, info, model.w, model.h);
  // (Round 163: and what's drawn on by hand.)
  if (model.strokes) drawStrokes(px, parseStrokes(model.strokes), r, info);
  // (Round 161: how light a cheek is depends on all of the face, so a mouth
  // opening would stir the shading of a hat: what doesn't move is left be.)
  if (box) {
    const [x0, y0, x1, y1] = box;
    for (let y = 0; y < model.h; y++) for (let x = 0; x < model.w; x++) {
      if (x >= x0 && x < x1 && y >= y0 && y < y1) continue;
      const i = (y * model.w + x) * 4;
      for (let k = 0; k < 4; k++) px.d[i + k] = base.px.d[i + k];
    }
  }
  return { r, px };
}
