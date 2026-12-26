// (Round 163) What's drawn on a portrait by hand, once it's cast: the few
// pixels that say what a thing is and that no solid gives at this size. A
// row of stitches, a crest's hairs, the frame of a pair of glasses, a strap.
//   Said a line to each, as the forms are, in the same measure (see
// person.js), and turned with the head or the shoulders:
//     o-2 line (x,y,z) (x,y,z) ... only=o     a line one pixel wide
//     q+1 dot (x,y,z) (x,y,z) ...             a pixel at each
//     stamp at=near off=(x,y) rows=.kk/kgk    rows of pixels, by an eye
//   The letter's whose colours it's in; -2 or +1, how much darker or lighter
// than what's there (of the same stuff), or than the stuff itself. `only`:
// nowhere but on these letters. `body`: on the shoulders. `over`: whatever's
// in front of it. `turn`: said for someone turned to the right; the other way
// about for whoever's turned left. `dash=2`: two pixels, then a gap of two.
import { curve } from './artsystem/portrait.js';

const points = (s) => [...s.matchAll(/\(([^()]*)\)/g)].map((m) => m[1].split(',').map(Number));
export function parseStrokes(text) {
  return text.split('\n').map((t) => t.trim()).filter(Boolean).map((t) => {
    const f = { text: t };
    const m = /^(?:(\S)([+-]\d)? )?(line|dot|stamp)\b(.*)$/.exec(t);
    if (!m) throw new Error(`not a stroke: ${t}`);
    [, f.l, f.by, f.kind] = m;
    f.by = Number(f.by || 0);
    let rest = m[4];
    for (const [q, k, v] of rest.matchAll(/(\w+)=(\([^)]*\)|\S+)/g)) {
      f[k] = v[0] === '(' ? points(v)[0] : v;
      rest = rest.replace(q, '');
    }
    f.pts = points(rest);
    for (const w of rest.replace(/\([^)]*\)/g, '').split(/\s+/)) if (w) f[w] = true;
    return f;
  });
}

// `px`: the picture; `r`: the cast it's from (how it's turned, how near
// each pixel is, where the eyes are); `info`: each letter's tones.
export function drawStrokes(px, strokes, r, info) {
  const { w, h } = px;
  const L = r.rows.join('');
  const { U, at, turned: [Rh, Rb], dep } = r;
  const faceOn = r.facing >= 0 ? 1 : -1;
  const spin = (M, p, v) => {
    const [x, y, z] = [v[0] - p[0], v[1] - p[1], v[2] - p[2]];
    return [0, 1, 2].map((i) => M[0][i] * x + M[1][i] * y + M[2][i] * z + p[i]);
  };
  const to = ([x, y, z], f) => {
    const v = [f.turn ? x * faceOn : x, y, z];
    const q = f.body ? spin(Rb, [0, 0, -4], v) : spin(Rh, [0, -6, -3.4], v);
    return [q[0] * U + at[0], at[1] - q[1] * U, q[2]];
  };
  const put = (x, y, z, f, l, by) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const i = y * w + x;
    if (f.only && !f.only.includes(L[i])) return;
    if (!f.over && (L[i] === '.' || dep[i] > z + 2.2)) return;
    if (l === '~' || l === '%') {
      // (Glass: what's behind it, paler or darker.)
      const c = px.get(x, y);
      const k = l === '~' ? [225, 238, 246] : [30, 34, 66];
      px.set(x, y, [0, 1, 2].map((q) => Math.round(c[q] + (k[q] - c[q]) * 0.34)));
      return;
    }
    const I = info[l];
    if (!I) return;
    // (On its own stuff, so much from how that's lit just there.)
    const was = L[i] === l && !I.fixed ? Number(r.tones[i]) : I.base;
    px.set(x, y, I.c[I.fixed ? 0 : Math.max(0, Math.min(I.c.length - 1, was + by))]);
  };
  for (const f of strokes) {
    if (f.kind === 'stamp') {
      // (`near`, `far`: the eye toward us, the eye away.)
      const E = f.at === 'near' || f.at === 'far' ? r.eyes[(f.at === 'near') === (faceOn > 0) ? 1 : 0] : null;
      if (typeof f.at === 'string' && !E) continue;
      const [ax, ay, az] = E ? [E[0], E[1], 9] : to(f.at, f);
      const rows = f.rows.split('/').map((q) => (faceOn < 0 ? [...q].reverse().join('') : q));
      const [ox, oy] = f.off || [0, 0];
      const wide = rows[0].length;
      // (`off` counts from the middle of the rows, across; from the top, down.)
      const x0 = Math.floor(ax) + faceOn * ox - (wide >> 1) + (faceOn < 0 && !(wide & 1) ? 1 : 0);
      rows.forEach((q, y) => [...q].forEach((l, x) => {
        if (l !== '.') put(x0 + x, Math.floor(ay) + oy + y, az, f, l, 0);
      }));
    } else if (f.kind === 'dot') {
      for (const p of f.pts) {
        const q = to(p, f);
        put(Math.floor(q[0]), Math.floor(q[1]), q[2], f, f.l, f.by);
      }
    } else {
      const c = curve(f.pts, 10).map((p) => to(p, f));
      const P = [];
      for (let k = 0; k + 1 < c.length; k++) {
        const [a, b] = [c[k], c[k + 1]];
        const n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) * 2));
        for (let t = 0; t <= n; t++) {
          const x = Math.floor(a[0] + ((b[0] - a[0]) * t) / n);
          const y = Math.floor(a[1] + ((b[1] - a[1]) * t) / n);
          if (!P.some((p) => p[0] === x && p[1] === y)) P.push([x, y, a[2] + ((b[2] - a[2]) * t) / n]);
        }
      }
      // (No elbows: a pixel between two that already touch is left out.)
      const keep = [];
      P.forEach((p, k) => {
        const a = keep[keep.length - 1];
        const b = P[k + 1];
        if (!(a && b && Math.abs(a[0] - b[0]) === 1 && Math.abs(a[1] - b[1]) === 1)) keep.push(p);
      });
      keep.forEach(([x, y, z], k) => {
        if (f.dash && Math.floor(k / f.dash) % 2) return;
        put(x, y, z, f, f.l, f.by);
      });
    }
  }
  return px;
}
