// (Round 159) What's worn, front on, from the shoulders up: clothes and
// armour (WEAR), and hats (HATS). Each is drawn to be told from the rest
// by its cut, not only its colour.
import { hex, mix, shade } from '../pixel.js';
import { lit, dim } from '../people.js';
import { CX, PW, PH, noise, poly, sym, oval, stroke, box, and, cut, or, moved, ball, tube } from './board.js';

const L = (l) => l.map(([x, y, s]) => [CX + x, y, s]);
const two = (f) => [-1, 1].forEach(f);

// ---------------------------------------------------------------- the trunk
export function bodyKit(b, W, F, skin, look) {
  const small = !!look.small;
  const g = small ? 0.76 : 1;
  const y0 = small ? 1 : 0;
  const S = (l) => l.map(([x, y, s]) => [x * g, y + y0, s]);
  const trunk = sym(S([[0, 72], [8, 73.6], [14, 76.6], [25, 80], [32, 85.4], [35.4, 94], [37, 104, 1], [0, 104, 1]]));
  const NECKS = {
    crew: sym(S([[0, 68], [9.4, 70], [9.4, 75], [5, 79.4], [0, 80.4]])),
    v: poly(L(S([[-9.6, 70], [9.6, 70], [9.4, 76], [0.4, 91, 1], [-9.4, 76]]))),
    slit: or(sym(S([[0, 68], [9.4, 70], [9.4, 75], [5, 79], [0, 80]])), poly(L([[-1.6, 78, 1], [1.8, 78, 1], [0.2, 90, 1]]))),
    square: poly(L(S([[-12, 70, 1], [12, 70, 1], [11, 84.4, 1], [-11, 84.4, 1]]))),
    scoop: sym(S([[0, 68], [15, 72, 1], [13.6, 80], [8, 86.4], [0, 88]])),
    off: sym(S([[0, 66], [40, 66, 1], [40, 83, 1], [30, 86.4], [16, 88], [5, 91], [0, 89.6]])),
    high: sym([[0, 60], [1, 60], [0, 61]]),
  };
  const light = ball(CX - 7, 98, 44 * g, 32, 2.2, -0.1);
  const c = {
    b, g, y0, small, skin, trunk, light, look,
    st: (col, kind) => b.stuff(col, kind),
    P: (l) => poly(L(S(l))),
    Sy: (l) => sym(S(l)),
    K: (l, w) => stroke(L(S(l)), w),
    neck: (n) => NECKS[n],
    // A shirt of `st` open at the neck as `n` says.
    shirt(st, n = 'crew', lt = light) {
      const m = cut(trunk, NECKS[n]);
      b.tone(moved(m, 0, -2), -0.9, [skin]);
      b.fill(m, st, lt);
      // (Where the sleeves are set in, and how it hangs.)
      two((s) => b.crease(L(S([[s * 25.4, 86], [s * 23.6, 94], [s * 24.4, 104]])), 1.4, s < 0 ? -1.2 : -1.6, [st]));
      b.crease(L(S([[-19, 80], [-15, 87], [-16, 92]])), 1.4, -0.8, [st]);
      b.crease(L(S([[17, 80], [14.4, 88], [15.4, 96]])), 1.4, -1, [st]);
      b.crease(L(S([[-6, 96], [-9, 104]])), 1.4, -0.8, [st]);
      return m;
    },
    // Along a neckline.
    hem(n, st, w = 2, lt = 0.4) {
      const o = NECKS[n];
      let grow = o;
      for (let i = 0; i < w; i++) grow = or(grow, moved(grow, 1, 0), moved(grow, -1, 0), moved(grow, 0, 1));
      const m = cut(and(grow, trunk), o);
      b.fill(m, st, lt, 0.5);
      return m;
    },
    collar(st, w = 1) {
      two((s) => b.fill(c.P([[s * 8.6, 69], [s * 11.4, 72.4], [s * (12.6 + w), 80], [s * 6.4, 84.4, 1], [s * 1, 79.4, 1], [s * 6.6, 74]]), st, s < 0 ? 0.8 : -0.2));
    },
    // One side of something open down the front.
    panel(st, inner, outer = 24, top = 76, lt = light) {
      two((s) => b.fill(and(trunk, c.P([[s * 12, top - 2, 1], [s * (outer - 6), top + 1, 1], [s * outer, 82, 1], [s * (outer - 1), 104, 1], [s * inner, 104, 1], [s * (inner + 0.6), 92], [s * 9.4, top + 2]])), st, lt));
    },
    buttons(col, x = 0, from = 84, to = 104, step = 6) {
      const st = b.stuff(col, 'metal');
      for (let y = from; y < to; y += step) b.fill(oval(CX + x + 0.5, y + 0.5, 1.6, 1.6), st, ball(CX + x, y, 2, 2, 2), 0.5);
    },
    lace(col, y1, y2, w = 2) {
      for (let y = y1; y < y2; y += 4) two((s) => b.paint(stroke(L([[s * w, y], [-s * w, y + 3]]), 1), col));
    },
    cloth(m, col, lt = 0, line = 1, kind = 'cloth') {
      const st = b.stuff(col, kind);
      b.tone(cut(moved(m, 1, 2), m), -0.9);
      b.fill(m, st, lt, line);
      return st;
    },
    over: (m) => and(trunk, m),
  };
  return c;
}
// Rings of mail.
const rings = (c, st, m) => m.forEach((v, i) => {
  if (!v || c.b.s[i] !== st || c.b.k[i]) return;
  const x = i % PW;
  const y = (i / PW) | 0;
  c.b.v[i] += (x + (y % 4 < 2 ? 0 : 1)) % 2 ? (y % 2 ? -1.3 : -0.4) : 0.4;
});

// Each: what it is over the bare trunk. `W` is people.wornBy's; `a` its
// own colour as a stuff.
export const WEAR = {
  plain: (c, W) => {
    const a = c.st(W.shirt);
    c.shirt(a, 'slit');
    c.hem('slit', c.st(lit(W.shirt, 0.7)), 1);
  },
  vest(c, W, col = W.oc.vest || '#3a2a22', but = '#d8b040') {
    const a = c.st(W.shirt);
    c.shirt(a, 'slit');
    c.collar(c.st(lit(W.shirt, 1)));
    c.panel(c.st(col), 3.6, 23);
    two((s) => c.b.crease(L([[s * 7.4, 88], [s * 5.4, 104]]), 1, 1, [c.st(col)]));
    c.buttons(but, -5.4 * c.g, 90);
  },
  fisher(c, W) {
    WEAR.vest(c, W, '#4a5a6a', '#c8b890');
    // (A net's cord over the shoulder.)
    c.b.fill(c.K([[-17, 78], [-6, 90], [8, 104]], 2.4), c.st('#c8b48a'), (x, y) => ((x + y) % 3 ? 0.4 : -1.4), 0.5);
  },
  miner(c, W) {
    WEAR.vest(c, W, '#5a4a3a', '#c8a040');
    c.b.fill(c.K([[18, 79], [16, 104]], 3), c.st('#3a2a1c'), 0.3);
  },
  hunter(c, W) {
    const a = c.st(W.shirt);
    c.shirt(a, 'v');
    c.hem('v', c.st(dim(W.shirt, 1)), 2);
    c.lace('#c8b080', 80, 88, 2);
    c.b.fill(c.K([[20, 79], [4, 92], [-10, 104]], 4), c.st('#5a3a1e'), tube(CX, 40, 1, 0.4));
    c.buttons('#c8a040', 4, 91, 95);
  },
  plaid(c, W) {
    const a = c.st(W.shirt);
    const m = c.shirt(a, 'slit');
    m.forEach((v, i) => {
      if (!v || c.b.s[i] !== a || c.b.k[i]) return;
      const x = (i % PW) % 9;
      const y = ((i / PW) | 0) % 9;
      if (x < 3) c.b.v[i] -= 1;
      if (y < 3) c.b.v[i] -= 1;
      if (x === 6 || y === 6) c.b.v[i] += 0.8;
    });
    c.collar(c.st(lit(W.shirt, 0.3)));
    c.buttons('#e8d8b0', 0, 86);
  },
  noble(c, W, trim = W.oc.trim || '#e0b030') {
    const a = c.st(W.shirt);
    c.shirt(a, 'high');
    const t = c.st(trim, 'metal');
    // (Sleeves puffed and slashed, a ruff, a chain.)
    two((s) => {
      c.b.fill(c.over(c.P([[s * 21, 79], [s * 31, 80], [s * 38, 90], [s * 37, 104, 1], [s * 24, 104, 1], [s * 21, 92]])), a, ball(CX + s * 29 * c.g, 92, 11, 14, 2.6));
      for (const x of [26, 30.6, 35]) c.b.fill(c.over(c.K([[s * x, 85], [s * (x + 1), 93], [s * x, 102]], [1, 3, 1.6])), c.st('#f0e8d8'), s < 0 ? 0.4 : -0.6, 0.5);
    });
    for (let y = 82; y < 104; y += 5) two((s) => c.b.fill(c.K([[s * 1, y + 2], [s * 8, y], [s * 15, y + 1.4]], 1.6), t, s < 0 ? 0.6 : -0.4, 0));
    ruff(c, '#f4eee0');
    c.b.fill(c.K([[-14, 79], [-8, 90], [0, 94], [8, 90], [14, 79]], 2), t, (x) => (x % 3 ? 0.6 : -1.4), 0.5);
    c.b.fill(oval(CX, 96, 3.6, 4), t, ball(CX, 95, 4, 4, 3));
    c.b.fill(oval(CX, 96, 1.8, 2), c.st('#c83a4a', 'metal'), ball(CX, 95, 2, 2, 3), 0);
  },
  apron(c, W, col = W.oc.apron || '#e8e4d8') {
    const a = c.st(W.shirt);
    c.shirt(a, 'slit');
    c.collar(c.st(lit(W.shirt, 0.6)));
    two((s) => c.cloth(c.K([[s * 11, 76], [s * 12.6, 84], [s * 12, 92]], 3.6), col, s < 0 ? 0.5 : -0.6));
    const st = c.cloth(c.over(c.P([[-13.4, 89, 1], [0, 90.4], [13.4, 89, 1], [15, 104, 1], [-15, 104, 1]])), col, ball(CX - 5, 98, 22, 18, 1.6, 0.2));
    c.b.crease(L([[-12, 92], [0, 93], [12, 92]]), 1, -1, [st]);
  },
  baker: (c, W) => WEAR.apron(c, W, '#f0ece4'),
  smith(c, W) {
    WEAR.apron(c, W, '#6a4a2e');
    for (const [x, y] of [[-8, 98], [3, 96], [8, 101]]) c.b.crease(L([[x, y], [x + 3, y + 2]]), 1, -1.6);
    c.buttons('#c8a040', -12 * c.g, 90, 92);
    c.buttons('#c8a040', 12 * c.g, 90, 92);
  },
  farmer(c, W) {
    const a = c.st(W.shirt);
    c.shirt(a, 'slit');
    c.collar(c.st(lit(W.shirt, 0.6)));
    const col = W.oc.overall || '#4a6a9a';
    two((s) => c.cloth(c.K([[s * 14.6, 77], [s * 13.6, 86], [s * 11, 95]], 5), col, s < 0 ? 0.6 : -0.5));
    c.cloth(c.over(c.P([[-13, 91, 1], [13, 91, 1], [16, 104, 1], [-16, 104, 1]])), col, ball(CX - 5, 100, 24, 18, 1.8, 0.1));
    c.b.crease(L([[-7, 96], [7, 96]]), 1, -1.6);
    two((s) => c.buttons('#e0b848', s * 11 * c.g, 93, 95));
  },
  tunic(c, W, trim = lit(W.shirt, 1.6)) {
    c.shirt(c.st(W.shirt), 'v');
    c.hem('v', c.st(trim), 3, (x, y) => ((x + y) % 4 ? 0.3 : -1));
    c.b.fill(c.over(c.K([[-34, 101], [-22, 102.6]], 3)), c.st(trim), 0, 0.5);
    c.b.fill(c.over(c.K([[34, 101], [22, 102.6]], 3)), c.st(trim), -0.6, 0.5);
  },
  traveller(c, W) {
    c.shirt(c.st(W.shirt), 'slit');
    const col = W.oc.coat;
    c.panel(c.st(col), 6, 40, 74);
    two((s) => c.b.crease(L([[s * 25, 88], [s * 24, 104]]), 1.4, -1.4, [c.st(col)]));
    two((s) => c.cloth(c.P([[s * 8, 68], [s * 14, 71], [s * 20, 80], [s * 18, 90, 1], [s * 13, 88], [s * 7, 97, 1], [s * 6.6, 84]]), W.oc.collar, s < 0 ? 0.6 : -0.4));
    c.buttons('#d8b040', 9 * c.g, 98);
  },
  rags(c, W) {
    const a = c.st(W.shirt);
    const m = cut(c.trunk, c.P([[-11, 70, 1], [11, 70, 1], [12, 80, 1], [8, 78, 1], [6, 86, 1], [2, 82, 1], [-2, 89, 1], [-5, 81, 1], [-9, 84, 1], [-11, 77, 1]]));
    c.b.fill(m, a, c.light);
    const p = c.cloth(c.over(c.P([[12, 87, 1], [22, 86, 1], [23, 96, 1], [13, 97, 1]])), W.oc.patch, 0.2);
    for (const [x, y] of [[11, 89], [11, 93], [16, 85], [20, 85], [23, 90], [16, 98], [20, 97]]) c.b.dot(CX + x, y, '#e0d0b0');
    c.b.crease(L([[-24, 88], [-18, 92]]), 1, -2, [a]);
    c.b.crease(L([[-22, 94], [-17, 97]]), 1, -2, [a]);
    return p;
  },
  robe(c, W) {
    const a = c.st(W.oc.robe);
    c.shirt(a, 'high');
    const under = c.P([[-7, 74, 1], [7, 74, 1], [0, 86, 1]]);
    c.b.fill(under, c.st('#e8e0cc'), -0.4);
    // (Folded across, edged, with a deep fold either side.)
    const t = c.st(W.oc.trim);
    c.b.fill(c.over(c.K([[10, 74], [4, 84], [-6, 96], [-9, 104]], 5)), t, tube(CX, 20, 0.8, 0.2));
    c.b.fill(c.over(c.K([[-10, 74], [-5, 82], [0, 88]], 5)), t, 0.4);
    two((s) => c.b.crease(L([[s * 14, 82], [s * 13, 94], [s * 15, 104]]), 2, -1.2, [a]));
    if (/white|saint|pearl/.test(W.outfit)) two((s) => {
      const m = c.over(c.P([[s * 11, 76, 1], [s * 18, 78, 1], [s * 17.6, 104, 1], [s * 9.4, 104, 1]]));
      c.b.fill(m, t, s < 0 ? 0.5 : -0.4);
      c.b.fill(or(box(CX + s * 13.6 - 1, 90, CX + s * 13.6 + 1, 98), box(CX + s * 13.6 - 3, 92, CX + s * 13.6 + 3, 94)), c.st('#f8f0dc'), 0, 0);
    });
  },
  guard(c, W, col = '#' + W.accent.map((v) => v.toString(16).padStart(2, '0')).join('')) {
    const a = c.st('#8a8a98', 'metal');
    rings(c, a, c.shirt(a, 'high'));
    const m = c.Sy([[0, 62], [10, 64], [13, 74], [15, 81], [0, 83]]);
    c.b.fill(m, a, ball(CX - 3, 72, 17, 14, 2.2));
    rings(c, a, m);
    const st = c.cloth(c.over(c.P([[-16, 83, 1], [0, 85], [16, 83, 1], [18, 104, 1], [-18, 104, 1]])), col, ball(CX - 5, 96, 26, 20, 1.6, 0.1));
    const w = c.st(lit(col, 3));
    c.b.fill(or(box(CX - 1, 89, CX + 2, 103), box(CX - 5, 93, CX + 6, 96)), w, 0.2, 0.5);
    two((s) => c.b.crease(L([[s * 11, 88], [s * 12, 104]]), 1.4, -1, [st]));
  },
  ashwrap(c, W) {
    const a = c.st(W.shirt);
    c.shirt(a, 'v');
    c.b.fill(c.over(c.K([[11, 73], [2, 86], [-10, 104]], 6)), c.st(dim(W.shirt, 0.8)), 0.2);
    c.b.fill(c.over(c.K([[-22, 78], [-4, 90], [18, 104]], 8)), c.st(W.oc.sash), ball(CX - 8, 88, 30, 20, 1.8, 0.2));
    c.b.crease(L([[-20, 82], [-4, 92], [12, 103]]), 1, -1.3, [c.st(W.oc.sash)]);
  },
  mistcloak(c, W) {
    c.shirt(c.st(W.shirt), 'high');
    const st = c.cloth(c.Sy([[0, 66], [11, 68], [16, 74], [30, 80], [36, 90], [33, 96, 1], [22, 93], [12, 97, 1], [0, 93]]), W.oc.mantle, ball(CX - 8, 86, 40, 24, 2.4));
    c.b.crease(L([[-9, 74], [0, 79], [9, 74]]), 2, -1.4, [st]);
    c.b.crease(L([[-14, 78], [0, 86], [14, 78]]), 1.4, -1.2, [st]);
    for (let x = -32; x < 33; x += 3) c.b.crease(L([[x, 93 - Math.abs(x) * 0.02], [x, 97]]), 1, -1.4, [st]);
    c.b.fill(oval(CX, 88, 3, 3.4), c.st('#c8a040', 'metal'), ball(CX, 87, 3.4, 4, 3));
  },
  tidewrap(c, W) {
    // (Bare-armed, an open vest, sun-brown.)
    c.b.fill(c.trunk, c.skin, c.light);
    two((s) => c.b.crease(L([[s * 25, 88], [s * 24, 104]]), 1, -1.2, [c.skin]));
    c.b.crease(L([[0, 90], [0, 104]]), 1, -1, [c.skin]);
    c.panel(c.st(W.oc.vest), 7, 24);
    two((s) => c.b.fill(c.over(c.K([[s * 10, 77], [s * 8.6, 90], [s * 7.4, 104]], 2.6)), c.st(W.oc.trim), (x, y) => (y % 5 < 2 ? 1 : -0.2), 0));
  },
  skeleton(c) {
    const k = c.b;
    const dark = k.stuff('#3a343e');
    const bone = k.stuff('#e8e4d4');
    k.fill(c.Sy([[0, 80], [18, 82], [20, 104, 1], [0, 104, 1]]), dark, -1);
    for (let y = 86; y < 106; y += 6) two((s) => k.fill(c.K([[s * 1, y], [s * 10, y - 2.6], [s * 18, y + 2]], [3, 3, 2]), bone, s < 0 ? 0.4 : -0.6));
    k.fill(c.K([[0, 66], [0, 104]], 5), bone, (x, y) => (y % 5 < 1 ? -2 : 0));
    two((s) => {
      k.fill(c.K([[s * 2, 82], [s * 14, 79], [s * 27, 82]], [3, 3, 4]), bone, s < 0 ? 0.5 : -0.4);
      k.fill(oval(CX + s * 29, 85, 5.4, 5), bone, ball(CX + s * 29, 84, 6, 6));
      k.fill(c.K([[s * 30, 89], [s * 31, 104]], 4.4), bone, s < 0 ? 0.3 : -0.6);
    });
  },
  // -------------------------------------------------- (new in Round 159)
  dress(c, W) {
    const a = c.st(W.shirt);
    c.shirt(a, 'scoop');
    c.hem('scoop', c.st('#f4ecdc'), 2, (x, y) => ((x + y) % 3 ? 0.4 : -0.9));
    c.b.crease(L([[0, 90], [0, 104]]), 1, -1.2, [a]);
    two((s) => {
      c.b.fill(c.over(c.P([[s * 22, 80], [s * 31, 82], [s * 38, 92], [s * 34, 99], [s * 25, 97], [s * 21, 88]])), a, ball(CX + s * 29 * c.g, 89, 10, 11, 2.6, 0.1));
      c.b.crease(L([[s * 7, 91], [s * 6, 104]]), 1, -1, [a]);
    });
  },
  ballgown(c, W) {
    const a = c.st(W.shirt);
    c.b.fill(c.trunk, c.skin, c.light);
    two((s) => c.b.crease(L([[s * 3, 81], [s * 12, 79.4], [s * 20, 81]]), 1, -0.9, [c.skin]));
    c.shirt(a, 'off');
    c.hem('off', c.st('#f8f0e4'), 3, (x, y) => ((x + (y >> 1)) % 3 ? 0.5 : -1));
    c.b.fill(c.K([[-9, 76], [-5, 81], [0, 83], [5, 81], [9, 76]], 1.4), c.st('#e0b848', 'metal'), (x) => (x % 2 ? 0.8 : -0.8), 0);
    c.b.fill(oval(CX, 85.4, 2.2, 2.6), c.st(W.accent, 'metal'), ball(CX, 84.6, 2.6, 3, 3));
    c.b.crease(L([[0, 94], [0, 104]]), 1, -1.3, [a]);
  },
  bodice(c, W) {
    const w = c.st('#efe8da');
    c.shirt(w, 'scoop');
    c.b.crease(L([[-12, 82], [0, 90], [12, 82]]), 1.4, -0.8, [w]);
    const st = c.cloth(c.over(c.P([[-16, 78, 1], [-11.6, 79, 1], [-10, 90], [-1.6, 95, 1], [1.6, 95, 1], [10, 90], [11.6, 79, 1], [16, 78, 1], [18, 104, 1], [-18, 104, 1]])), W.shirt, ball(CX - 5, 98, 26, 20, 2));
    void st;
    c.b.fill(box(CX - 2, 95, CX + 2, 104), w, -0.8, 0);
    c.lace('#3a2418', 95, 104, 3);
  },
  pinafore(c, W) {
    WEAR.plain(c, W);
    c.collar(c.st('#f4eee0'));
    const col = '#ece6d8';
    two((s) => {
      c.cloth(c.P([[s * 12, 76, 1], [s * 18, 77], [s * 25, 82], [s * 21, 88], [s * 14, 94, 1], [s * 10, 92, 1]]), col, (x, y) => (x + y) % 5 < 2 ? -0.6 : 0.5);
    });
    c.cloth(c.over(c.P([[-12, 90, 1], [12, 90, 1], [15, 104, 1], [-15, 104, 1]])), col, ball(CX - 5, 98, 22, 18, 1.6, 0.2));
  },
  shawl(c, W) {
    WEAR.plain(c, W);
    const col = '#' + W.accent.map((v) => v.toString(16).padStart(2, '0')).join('');
    const st = c.cloth(c.over(c.P([[-11, 71], [-20, 75], [-35, 83], [-40, 104, 1], [-16, 104, 1], [-4, 96], [1, 92, 1], [5, 96], [17, 104, 1], [40, 104, 1], [35, 83], [20, 75], [11, 71], [8, 82], [0, 90, 1], [-8, 82]])), col, ball(CX - 8, 92, 44, 26, 2.4, 0.1));
    two((s) => {
      c.b.crease(L([[s * 14, 78], [s * 9, 89], [s * 4, 94]]), 1.4, -1.2, [st]);
      c.b.crease(L([[s * 24, 82], [s * 18, 94], [s * 14, 102]]), 1.4, -1.2, [st]);
    });
    c.b.fill(c.K([[1, 92], [-3, 98], [-5, 104]], [4, 5, 3]), st, 0.4);
    c.b.fill(oval(CX + 0.6, 91.6, 3, 2.6), st, 0.8);
  },
  poncho(c, W) {
    const a = c.st(W.shirt);
    c.shirt(a, 'v');
    const ac = c.st(W.accent);
    const pale = c.st('#f0e2c0');
    for (const [y, st, w] of [[88, ac, 3], [92.4, pale, 1.6], [97, ac, 3], [101.4, pale, 1.6]]) two((s) => {
      const m = cut(c.over(c.K([[0, y + 5], [s * 18, y - 3], [s * 38, y + 3]], w)), c.neck('v'));
      c.b.fill(m, st, s < 0 ? 0.3 : -0.5, 0);
    });
    c.hem('v', ac, 2);
  },
  jerkin(c, W) {
    c.shirt(c.st('#e4dac4'), 'slit');
    c.collar(c.st('#f0e8d6'));
    const a = c.st(W.shirt);
    c.panel(a, 1.6, 25, 77);
    two((s) => c.b.fill(c.over(c.P([[s * 19, 78, 1], [s * 27, 79], [s * 35, 86], [s * 31, 91], [s * 23, 87, 1]])), a, ball(CX + s * 27 * c.g, 84, 9, 7, 2.4)));
    two((s) => c.b.crease(L([[s * 4, 86], [s * 4, 104]]), 1, -1.6, [a]));
    c.lace('#d8c8a0', 87, 104, 3);
  },
  doublet(c, W) {
    const a = c.st(W.shirt);
    c.shirt(a, 'high');
    // (Quilted, and buttoned to the chin.)
    c.trunk.forEach((v, i) => {
      const x = i % PW;
      const y = (i / PW) | 0;
      if (v && c.b.s[i] === a && !c.b.k[i] && Math.abs(x - CX) < 22 && ((x + y) % 8 === 0 || (x - y + 160) % 8 === 0)) c.b.v[i] -= 1.1;
    });
    c.b.fill(c.Sy([[0, 66], [9, 65, 1], [10.6, 74], [12, 79], [0, 81]]), a, ball(CX - 3, 72, 15, 12, 2.2, 0.3));
    c.b.crease(L([[0, 68], [0, 104]]), 1, -2, [a]);
    c.buttons('#e0b848', 1.6, 70, 104, 6);
    two((s) => c.b.fill(c.K([[s * 19, 78.6], [s * 25, 82], [s * 26, 88]], 2), c.st(W.accent), 0.2, 0));
  },
  braces(c, W) {
    c.shirt(c.st(W.shirt), 'slit');
    c.collar(c.st(lit(W.shirt, 0.8)));
    c.buttons('#e8dcc0', 0, 87);
    two((s) => c.cloth(c.over(c.K([[s * 15.6, 77], [s * 14.6, 90], [s * 12.6, 104]], 3.6)), '#' + W.accent.map((v) => v.toString(16).padStart(2, '0')).join(''), s < 0 ? 0.4 : -0.6));
    two((s) => c.b.fill(box(CX + Math.round(s * 14 * c.g) - 2, 97, CX + Math.round(s * 14 * c.g) + 2, 100), c.st('#d8b040', 'metal'), 0.4, 0.5));
  },
  kaftan(c, W) {
    const a = c.st(W.shirt);
    c.shirt(a, 'slit');
    const t = c.st('#e0b848');
    c.b.fill(c.Sy([[0, 80], [5.4, 80, 1], [5.4, 104, 1], [0, 104, 1]]), c.st(W.accent), 0);
    c.hem('slit', t, 2);
    two((s) => c.b.fill(c.K([[s * 5.4, 80], [s * 5.4, 104]], 1.6), t, (x, y) => (y % 3 ? 0.4 : -1), 0));
    for (let y = 84; y < 104; y += 6) c.b.fill(poly(L([[0, y, 1], [3, y + 2.6, 1], [0, y + 5.2, 1], [-3, y + 2.6, 1]])), t, 0.5, 0);
    two((s) => c.b.fill(c.over(c.K([[s * 21, 78], [s * 27, 86], [s * 27, 104]], 2)), t, s < 0 ? 0.2 : -0.6, 0));
  },
  toga(c, W) {
    c.b.fill(c.trunk, c.skin, c.light);
    c.b.crease(L([[4, 81], [14, 79], [22, 82]]), 1, -0.9, [c.skin]);
    const a = c.st(lit(W.shirt, 0.4));
    c.b.fill(c.over(c.P([[-10, 72], [-24, 76], [-40, 86], [-40, 104, 1], [40, 104, 1], [36, 99], [24, 98], [8, 92], [-3, 84], [-8, 77]])), a, ball(CX - 12, 92, 42, 26, 2.4, 0.1));
    for (const k of [0, 6, 12, 18]) c.b.crease(L([[-12 - k * 0.9, 76 + k * 0.3], [-9 - k * 0.6, 88 + k * 0.3], [6 - k * 0.6, 98 + k * 0.4], [24 - k, 104 + k * 0.3]]), 1.3, -1.3, [a]);
    c.b.fill(c.over(c.K([[-9.4, 73], [-5, 83], [6, 92], [24, 99], [40, 101]], 2.4)), c.st(W.accent), 0.2, 0.5);
    c.b.fill(oval(CX - 17, 79.6, 3.4, 3.4), c.st('#e0b848', 'metal'), ball(CX - 17.6, 79, 4, 4, 3));
  },
  tailcoat(c, W) {
    c.shirt(c.st('#f0eadc'), 'high');
    const coat = c.st(W.shirt);
    c.panel(coat, 5, 40, 74);
    two((s) => c.b.crease(L([[s * 25, 88], [s * 24, 104]]), 1.4, -1.4, [coat]));
    two((s) => c.cloth(c.P([[s * 8, 68], [s * 13, 71], [s * 19, 81, 1], [s * 14, 85, 1], [s * 16, 89, 1], [s * 6.6, 104, 1], [s * 6, 88]]), dim(W.shirt, 0.9), s < 0 ? 0.7 : -0.2));
    // (A cravat, pinned.)
    const w = c.st('#f8f4ea');
    c.b.fill(c.Sy([[0, 67], [8, 67], [9.4, 74], [0, 78]]), w, tube(CX - 2, 13, 2));
    c.b.fill(c.P([[-3, 76], [3, 76], [5.4, 88], [0, 92], [-5.4, 88]]), w, (x, y) => ((x + (y >> 2)) % 4 ? 0.3 : -1));
    c.b.fill(oval(CX, 80, 1.8, 1.8), c.st(W.accent, 'metal'), 0.8, 0);
  },
  cardigan(c, W) {
    c.shirt(c.st('#ece4d0'), 'slit');
    c.collar(c.st('#f6efe0'));
    const a = c.st(W.shirt);
    c.panel(a, 5, 40, 75, (x, y) => c.light(x, y) + (x % 3 === 0 ? -0.8 : y % 2 ? 0.15 : 0));
    two((s) => c.b.fill(c.over(c.K([[s * 12.6, 75], [s * 9.6, 88], [s * 6.6, 104]], 3.6)), c.st(lit(W.shirt, 0.5)), (x, y) => (y % 2 ? 0.4 : -0.8), 0.5));
    c.buttons('#5a3a22', 6 * c.g, 96);
  },
};
function ruff(c, col) {
  const st = c.st(col);
  for (let i = -5; i <= 5; i++) {
    const x = i * 3.1;
    const y = 76.6 - Math.abs(i) * 0.75;
    c.b.fill(oval(CX + x, y, 2.9, 4.2, i * 0.12), st, ball(CX + x - 0.8, y - 1.4, 3.4, 5, 2.6, i > 2 ? -0.6 : 0.2), 1);
  }
}

// Armour and good clothes, over it (see people.js: GEAR).
export const ARMOUR = {
  leather(c, W) {
    const a = c.st(W.shirt);
    c.shirt(a, 'v');
    two((s) => c.b.fill(c.over(c.P([[s * 18, 77, 1], [s * 27, 78], [s * 37, 87], [s * 35, 94, 1], [s * 24, 88]])), a, ball(CX + s * 28 * c.g, 84, 11, 9, 2.6)));
    two((s) => c.b.crease(L([[s * 5, 90], [s * 4, 104]]), 1, -1.6, [a]));
    c.hem('v', c.st(dim(W.shirt, 1.3)), 2);
    c.lace('#d8c090', 84, 104, 3);
    two((s) => c.buttons('#c8a850', s * 28 * c.g, 87, 89));
  },
  linen(c, W) {
    WEAR.plain(c, W);
    c.lace(dim(W.shirt, 2), 80, 89, 2);
  },
  chain(c, W) {
    const a = c.st(W.shirt, 'metal');
    rings(c, a, c.shirt(a, 'crew'));
    c.hem('crew', c.st('#5a3a22'), 2);
  },
  tabard: (c, W) => WEAR.guard(c, W, W.tint.body || '#b03030'),
  plate(c, W) {
    const a = c.st(W.shirt, 'metal');
    c.shirt(c.st('#6a6a78', 'metal'), 'high');
    c.b.fill(c.over(c.Sy([[0, 80], [12, 78], [20, 82], [23, 92], [21, 104, 1], [0, 104, 1]])), a, ball(CX - 6, 92, 28, 20, 3.2, 0.1));
    c.b.crease(L([[0, 82], [0, 104]]), 1, 1.6, [a]);
    c.b.crease(L([[-18, 86], [0, 84], [18, 86]]), 1, -1.2, [a]);
    // (Gorget and shoulders, their edges rolled.)
    c.b.fill(c.Sy([[0, 66], [10, 66, 1], [12.6, 74], [16, 80], [0, 84]]), a, ball(CX - 5, 72, 18, 14, 3, 0.2));
    c.b.crease(L([[-13, 76], [0, 80], [13, 76]]), 1, -1.6, [a]);
    two((s) => {
      c.b.fill(c.over(c.P([[s * 17, 79], [s * 26, 77], [s * 36, 84], [s * 40, 95], [s * 25, 93], [s * 19, 88]])), a, ball(CX + s * 28 * c.g - 2, 84, 13, 11, 3.2, 0.2));
      c.b.fill(c.over(c.P([[s * 23, 92], [s * 40, 93], [s * 40, 101], [s * 25, 100]])), a, ball(CX + s * 30 * c.g - 2, 93, 12, 9, 3));
      c.buttons('#e0c070', s * 21 * c.g, 86, 88);
    });
  },
  coat(c, W) {
    const a = c.st(W.shirt);
    c.shirt(a, 'v');
    const t = c.st('#d8b040', 'metal');
    c.hem('v', t, 2);
    c.b.fill(c.K([[0, 91], [0, 104]], 3), t, (x, y) => (y % 4 ? 0.4 : -1), 0.5);
    two((s) => c.b.fill(c.P([[s * 9, 68], [s * 13, 70], [s * 17, 79], [s * 12, 86, 1], [s * 9, 78]]), a, s < 0 ? 0.9 : -0.3));
    two((s) => {
      for (let y = 90; y < 104; y += 5) c.b.fill(c.K([[s * 3, y], [s * 10, y - 1]], 1.4), t, s < 0 ? 0.6 : -0.4, 0);
    });
  },
  kav(c, W) {
    const a = c.st(W.shirt, 'metal');
    c.shirt(a, 'high');
    c.b.fill(c.Sy([[0, 65], [10, 65, 1], [14, 75], [18, 81], [0, 85]]), c.st('#4a4870', 'metal'), ball(CX - 5, 72, 18, 14, 3));
    two((s) => c.b.fill(c.over(c.P([[s * 18, 80], [s * 28, 78], [s * 38, 88], [s * 36, 97], [s * 23, 92]])), a, ball(CX + s * 28 * c.g - 2, 85, 13, 11, 3)));
    const glow = '#5ad8f0';
    c.b.paint(box(CX - 1, 88, CX + 1, 104), glow);
    two((s) => c.b.paint(c.over(c.K([[s * 21, 90], [s * 29, 91.6], [s * 36, 91]], 1)), glow));
    c.b.paint(c.K([[-12, 77], [0, 82], [12, 77]], 1), glow);
  },
};

// What a shirt's cloth is figured with.
export function pattern(c, W, pat) {
  const { b } = c;
  const a = c.st(W.shirt);
  const pale = lit(W.shirt, 2.6);
  const each = (f) => c.trunk.forEach((v, i) => {
    if (v && b.s[i] === a && !b.k[i]) f(i, i % PW, (i / PW) | 0);
  });
  if (pat === 'stripes') each((i, x, y) => {
    if ((y + (Math.abs(x - CX) >> 4)) % 6 < 2) b.v[i] -= 1.4;
  });
  else if (pat === 'checks') each((i, x, y) => {
    if (((x >> 2) + (y >> 2)) % 2) b.v[i] -= 1.1;
  });
  else if (pat === 'dots') each((i, x, y) => {
    const q = (y >> 1) % 6;
    if (y % 6 < 2 && (x + (q ? 3 : 0)) % 7 < 2) b.o[i] = hex(pale);
  });
  else if (pat === 'patches') {
    c.cloth(c.over(c.P([[-24, 90, 1], [-15, 89, 1], [-14, 98, 1], [-23, 99, 1]])), dim(W.shirt, 1.2), 0);
    for (const [x, y] of [[-25, 92], [-25, 96], [-20, 88], [-13, 92], [-13, 96], [-18, 100]]) b.dot(CX + x, y, '#e8dcc0');
  } else if (pat === 'buttons') c.buttons('#e8d8a0', 0, 84);
  else if (pat === 'collar') c.collar(c.st('#efe8d8'));
  else if (pat === 'lace') c.lace('#e8dcc0', 80, 96, 3);
  else if (pat === 'trim') {
    c.hem('slit', c.st(W.accent), 3, (x, y) => ((x + y) % 4 ? 0.4 : -1));
    two((s) => b.fill(c.over(c.K([[s * 22, 101], [s * 38, 99]], 3)), c.st(W.accent), 0, 0.5));
  } else if (pat === 'embroidered') {
    const t = c.st(W.accent);
    two((s) => {
      b.fill(c.over(c.K([[s * 6, 84], [s * 9, 90], [s * 5, 96], [s * 8, 103]], 1.2)), t, 0.6, 0);
      for (const [x, y] of [[10, 87], [4, 93], [10, 99], [15, 83]]) {
        b.fill(oval(CX + s * x * c.g, y, 1.9, 1.9), t, 0.8, 0.5);
        b.dot(CX + s * x * c.g, y, '#ffe8a0');
      }
    });
  } else if (pat === 'sash') {
    const st = c.cloth(c.over(c.K([[-21, 77], [-3, 90], [16, 104]], 8)), '#' + W.accent.map((v) => v.toString(16).padStart(2, '0')).join(''), ball(CX - 10, 86, 30, 20, 1.8, 0.2));
    b.crease(L([[-19, 81], [-3, 92], [10, 102]]), 1, -1.2, [st]);
  }
}
export function kerchief(c, col) {
  const st = c.cloth(c.Sy([[0, 70], [9, 68], [12.4, 73], [10, 79], [3, 83], [0, 83.4]]), col, ball(CX - 4, 74, 15, 10, 2.4, 0.2));
  c.b.crease(L([[-9, 74], [0, 78], [8, 74]]), 1, -1.3, [st]);
  c.b.fill(c.P([[1, 82], [6, 81], [9, 91, 1], [4, 93, 1]]), st, 0);
  c.b.fill(c.P([[-1, 82], [-5, 81], [-6, 90, 1], [-1, 92, 1]]), st, 0.4);
  c.b.fill(oval(CX, 81.6, 3, 2.6), st, 0.8);
}
// A cloak: what's of it behind, and over the shoulders.
export const cloakBack = (c, col) => c.b.fill(sym([[0, 66], [16, 68], [30, 76], [39, 90], [40, 104, 1], [0, 104, 1]]), c.st(col), -1.2);
export function cloak(c, col) {
  const st = c.st(col);
  two((s) => {
    c.b.fill(c.P([[s * 9, 70], [s * 18, 72], [s * 34, 81], [s * 41, 104, 1], [s * 27, 104, 1], [s * 24, 90], [s * 13, 82]]), st, ball(CX + s * 24 - 5, 86, 24, 24, 2.4));
    c.b.crease(L([[s * 14, 76], [s * 26, 86], [s * 31, 104]]), 1.4, -1.2, [st]);
    c.b.fill(oval(CX + s * 13 * c.g, 82, 2.6, 2.6), c.st('#e0b848', 'metal'), ball(CX + s * 13 * c.g - 0.6, 81, 3, 3, 3));
  });
  c.b.fill(c.K([[-11, 83], [0, 86.6], [11, 83]], 1.4), c.st('#e0b848', 'metal'), (x) => (x % 2 ? 0.8 : -0.8), 0);
}

// ------------------------------------------------------------------ hats
// Each drawn over a head whose brow is at 39, crown at 21. `clip`: no hair
// shows over that. `back`: what's of it behind the head.
const dome = (top, w, low, sag = 2) => sym([[0, top], [w * 0.62, top + 1.6], [w * 0.95, top + 8], [w, low], [w * 0.5, low + sag * 0.8], [0, low + sag]]);
function hatKit(b, W, skin, hairSt) {
  const h = {
    b, W, skin, hairSt,
    col: (d) => W.hatColor || d,
    st: (c, k) => b.stuff(c, k),
    lay(m, c, lt, line = 1, kind = 'cloth', drop = 3) {
      const st = b.stuff(c, kind);
      b.tone(cut(moved(m, 1, drop), m), -1.5, [skin, hairSt]);
      b.tone(cut(moved(m, 0, 1), m), -0.6);
      b.fill(m, st, lt, line);
      return st;
    },
    brim: (y, rx, ry = 3.4, cx = CX) => oval(cx, y, rx, ry),
    band: (y, w, t, c, sag = 2) => b.fill(sym([[0, y - t + sag * 0.9], [w * 0.6, y - t + sag * 0.5], [w, y - t - 1, 1], [w + 0.4, y - 1, 1], [w * 0.6, y + sag * 0.5], [0, y + sag]]), b.stuff(c), tube(CX - 5, w + 4, 1.6)),
  };
  return h;
}
const straws = (x, y) => ((x * 2 + y * 3) % 5 === 0 ? -0.7 : 0);
const hood = (k, c, lo = 0) => {
  const st = k.st(c);
  const face = sym([[0, 27], [9, 28.6], [14.6, 35], [16, 45], [14.4, 55], [9, 63.6], [0, 67.6]]);
  const m = cut(sym([[0, 11.6], [10, 13.4], [19.6, 21], [24, 34], [23.6, 50], [21, 62], [25, 72], [24, 79 + lo], [10, 86 + lo], [0, 87 + lo]]), face);
  k.b.tone(cut(and(moved(cut(sym([[0, 11.6], [24, 30], [24, 60], [0, 87]]), face), 1, 4), face), box(0, 60, PW, 104)), -1.5, [k.skin, k.hairSt]);
  k.b.fill(m, st, ball(CX - 6, 34, 30, 44, 2.6));
  k.b.crease(L([[-17, 24], [-20, 40], [-17, 58]]), 1.6, -1, [st]);
  k.b.crease(L([[15, 20], [20, 36], [18, 54]]), 1.6, -1.2, [st]);
  k.b.crease(L([[-14, 70], [0, 78], [14, 70]]), 2, -1.4, [st]);
  k.b.crease(L([[0, 13], [1, 25]]), 1, -1, [st]);
  return st;
};
export const HATS = {
  straw: { clip: 30, draw(k) {
    k.lay(k.brim(30, 33, 5), '#dcb850', (x, y) => ball(CX - 10, 28, 40, 9, 2)(x, y) + straws(x, y));
    k.lay(dome(12, 18, 27), '#dcb850', (x, y) => ball(CX - 3, 24, 21, 17, 2.4)(x, y) + (y % 3 === 0 ? -0.6 : 0));
    k.band(28.6, 18.4, 4.4, '#a0602a');
  } },
  wide: { clip: 30, draw(k) {
    k.lay(k.brim(29, 36, 5.4), '#5a4030', ball(CX - 10, 27, 42, 9, 2.4));
    k.lay(poly(L([[-17, 27], [-15, 14], [-9, 6], [-2, 8.6], [5, 5], [13, 11], [17, 27], [8, 29.6], [-8, 29.6]])), '#5a4030', ball(CX - 4, 19, 21, 18, 2.6));
    k.b.crease(L([[-3, 9], [-4, 19]]), 1.4, -1.2);
    k.band(27.6, 17.4, 4.4, k.col('#8a2a2a'));
  } },
  feather: { clip: 30, draw(k) {
    k.lay(k.brim(29, 31, 4.6), '#4a3a5a', ball(CX - 10, 27, 38, 8, 2.4));
    k.lay(dome(13, 17.6, 26), '#4a3a5a', ball(CX - 4, 23, 21, 16, 2.6));
    k.band(27.6, 18, 4, '#c8a030');
    plume(k, [[14, 26], [22, 16], [31, 7], [37, 10]], '#f4ecd8');
  } },
  bycocket: { clip: 30, draw(k) {
    const c = k.col('#3a6a3a');
    k.lay(dome(12, 18, 26), c, ball(CX - 4, 22, 21, 17, 2.6));
    k.lay(poly(L([[-20, 24], [-8, 27], [8, 28], [30, 33.6, 1], [14, 34.6], [-8, 33], [-21, 28.6]])), c, ball(CX - 8, 26, 34, 10, 2.4, 0.3));
    plume(k, [[-14, 25], [-22, 14], [-29, 8], [-35, 12]], '#c83a32');
  } },
  tricorn: { clip: 29, draw(k) {
    k.lay(dome(11, 17, 25), '#322a3c', ball(CX - 4, 21, 20, 15, 2.6));
    const m = poly(L([[-35, 14, 1], [-20, 21], [-8, 25], [0, 27.6, 1], [8, 25], [20, 21], [35, 14, 1], [28, 27], [14, 32.4], [0, 34.6], [-14, 32.4], [-28, 27]]));
    k.lay(m, '#322a3c', ball(CX - 9, 24, 40, 12, 2.4));
    k.b.fill(stroke(L([[-35, 15], [-20, 22], [0, 28.6], [20, 22], [35, 15]]), 1.8), k.st(k.col('#c8a030')), tube(CX - 8, 36, 1.4, 0.4), 0);
  } },
  cap: { clip: 30, draw(k) {
    k.lay(dome(15, 19.6, 28), '#4a5a7a', ball(CX - 5, 24, 23, 15, 2.6));
    k.b.crease(L([[-7, 16], [-9, 28]]), 1, -1);
    k.b.crease(L([[7, 16], [9, 28]]), 1, -1.1);
    k.lay(sym([[0, 27.6], [12, 27], [18, 28.4], [15, 33.6], [0, 35.6]]), '#2a3a5a', ball(CX - 5, 28, 22, 9, 2.4, 0.2));
    k.b.fill(oval(CX, 15, 2, 1.4), k.st('#2a3a5a'), 0.6);
  } },
  beret: { clip: 28, draw(k) {
    const c = k.col('#8a2a3a');
    k.lay(poly(L([[-20, 27], [-27, 23], [-25, 14], [-12, 8.4], [6, 9], [18, 14.6], [21, 24], [18, 28.6], [0, 30]])), c, ball(CX - 9, 18, 28, 15, 2.8));
    k.band(29.6, 18.6, 3, dim(c, 0.9));
    k.b.fill(stroke(L([[-4, 9.6], [-5, 5.4]]), 2), k.st(c), 0.4);
  } },
  bandana: { clip: 30, draw(k) {
    const c = k.col('#c83a32');
    k.b.fill(poly(L([[17, 27], [25, 31], [30, 40, 1], [23, 37], [22, 45, 1], [17, 34]])), k.st(c), -0.6);
    k.lay(sym([[0, 15.6], [10, 17], [17.6, 23.4], [20.6, 33], [12, 32], [0, 31]]), c, ball(CX - 5, 24, 23, 15, 2.6));
    for (const [x, y] of [[-12, 23], [-4, 20], [5, 21], [13, 25], [-15, 29], [-7, 27], [1, 27], [9, 28]]) {
      k.b.dot(CX + x, y, '#f4ece0');
      k.b.dot(CX + x + 1, y, '#f4ece0');
      k.b.dot(CX + x, y + 1, '#f4ece0');
    }
  } },
  headwrap: { clip: 30, draw(k) {
    const c = k.col('#c89030');
    const st = k.lay(sym([[0, 11], [12, 13], [20.6, 21], [21.6, 32], [12, 31], [0, 30]]), c, ball(CX - 5, 22, 25, 17, 2.8));
    k.b.crease(L([[-21, 29], [-6, 20], [14, 13]]), 1, -1.5, [st]);
    k.b.crease(L([[-19, 24], [-6, 15], [4, 12]]), 1, -1.4, [st]);
    k.b.crease(L([[21, 29], [6, 21], [-2, 18]]), 1, -1.5, [st]);
    two((s) => k.b.fill(oval(CX + 9 + s * 5, 11, 6, 4, s * 0.5), st, ball(CX + 9 + s * 5 - 1, 10, 7, 5, 2.8)));
    k.b.fill(oval(CX + 9, 12.4, 2.8, 2.8), st, 0.9);
  } },
  scarf: { clip: 32, back: (k) => k.b.fill(sym([[0, 14], [18, 18], [23, 36], [22, 60], [26, 84], [0, 90]]), k.st('#dccaa6'), -1.2), draw(k) {
    const c = '#dccaa6';
    const st = k.st(c);
    two((s) => k.b.fill(poly(L([[s * 15, 32], [s * 21, 30], [s * 23.6, 46], [s * 22, 64], [s * 26, 82], [s * 15, 84], [s * 17, 62], [s * 15.6, 46]])), st, tube(CX + s * 20 - 1, 8, 2, s < 0 ? 0 : -0.7)));
    k.lay(sym([[0, 13.4], [11, 15], [19, 22], [22, 34], [13, 31], [0, 29.6]]), c, ball(CX - 6, 23, 25, 17, 2.4));
    k.b.crease(L([[-19, 28], [-4, 21], [10, 15]]), 1, -1.1, [st]);
    k.band(31.4, 20.4, 3, '#b8a07c');
  } },
  veil: { clip: 31, back: (k) => k.b.fill(sym([[0, 13], [18, 17], [24, 36], [26, 70], [31, 104, 1], [0, 104, 1]]), k.st(k.col('#a8b0d0')), -0.9), draw(k) {
    const c = k.col('#a8b0d0');
    const st = k.st(c);
    two((s) => k.b.fill(poly(L([[s * 14.6, 30], [s * 20, 25], [s * 25, 44], [s * 27, 72], [s * 33, 104, 1], [s * 20, 104, 1], [s * 18.6, 72], [s * 17, 46]])), st, (x, y) => tube(CX + s * 23, 9, 2, s < 0 ? 0.3 : -0.6)(x, y) + (x % 5 === 0 ? -0.9 : 0)));
    k.lay(sym([[0, 13], [11, 14.6], [19, 21], [20.6, 30], [10, 27.6], [0, 26.6]]), c, ball(CX - 6, 22, 25, 16, 2.4));
    k.b.fill(stroke(L([[-20, 29.6], [-9, 27.4], [0, 26.8], [9, 27.4], [20, 29.6]]), 2), k.st('#e0b848', 'metal'), (x) => (x % 4 ? 0.5 : -0.9), 0.5);
    k.b.fill(oval(CX, 28.6, 2, 2.6), k.st('#c83a5a', 'metal'), ball(CX - 0.6, 28, 2.4, 3, 3));
  } },
  bonnet: { clip: 32, back: (k) => k.b.fill(oval(CX, 38, 25, 26), k.st(k.col('#e8dcc8')), -0.8), draw(k) {
    const c = k.col('#e8dcc8');
    const m = cut(or(oval(CX, 38, 25.4, 25), sym([[0, 11], [14, 14], [24, 28], [20, 52], [0, 40]])), oval(CX, 45, 17.4, 21.4));
    k.lay(cut(m, box(0, 57, PW, PH)), c, (x, y) => ball(CX - 7, 32, 32, 32, 2.4)(x, y) + (Math.floor((Math.atan2(y - 42, x - CX) + 4) * 7) % 2 ? 0 : -0.7));
    const r = k.st(k.W.accent);
    two((s) => {
      k.b.fill(stroke(L([[s * 19, 52], [s * 13, 62], [s * 4, 69]]), 2.6), r, s < 0 ? 0.4 : -0.5);
      k.b.fill(oval(CX + s * 5, 71, 5, 3.2, s * 0.4), r, ball(CX + s * 5 - 1, 70, 6, 4, 2.6));
      k.b.fill(stroke(L([[s * 1, 72], [s * 4, 79]]), [2.4, 3]), r, -0.2);
    });
    k.b.fill(oval(CX, 71, 2, 2.2), r, 0.8);
  } },
  coif: { clip: 34, draw(k) {
    const c = '#ece6d8';
    const m = cut(sym([[0, 16], [11, 17.6], [19, 24.6], [21.4, 38], [20, 52], [14, 61, 1], [0, 60]]), sym([[0, 29], [10, 30.4], [15.4, 37], [16.4, 48], [12, 64, 1], [0, 66]]));
    const st = k.lay(m, c, ball(CX - 6, 32, 28, 30, 2.4));
    k.b.crease(L([[0, 17], [0, 28]]), 1, -1.1, [st]);
    two((s) => k.b.fill(stroke(L([[s * 14.6, 59], [s * 8, 66], [s * 1, 69]]), 1.4), st, 0.2, 0));
  } },
  tophat: { clip: 29, draw(k) {
    k.lay(k.brim(27.6, 27, 4), k.col('#2a2630'), ball(CX - 9, 26, 34, 7, 2.6));
    k.lay(poly(L([[-16, 25], [-17.6, 2], [0, 0.6], [17.6, 2], [16, 25], [0, 28]])), k.col('#2a2630'), tube(CX - 6, 24, 2.6));
    k.b.fill(oval(CX, 2.6, 17, 2.2), k.st(k.col('#2a2630')), 0.9);
    k.band(26, 16.4, 5, k.W.accent);
  } },
  pointed: { clip: 30, draw(k) {
    const c = k.col('#4a3a7a');
    k.lay(k.brim(29, 34, 5), c, ball(CX - 10, 27, 40, 8, 2.4));
    const st = k.lay(poly(L([[-17, 27], [-12, 14], [-5, 5], [6, 1], [19, 4, 1], [12, 8], [12, 16], [17, 27], [0, 30]])), c, ball(CX - 6, 18, 23, 20, 2.6));
    k.b.crease(L([[-3, 12], [5, 11], [12, 8]]), 1.4, -1.4, [st]);
    k.b.crease(L([[-9, 20], [2, 17], [10, 18]]), 1.4, -1, [st]);
    k.band(27.6, 17.4, 4, '#d8b040');
    for (const [x, y] of [[-6, 16], [6, 21], [2, 7]]) for (const [u, v] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) k.b.dot(CX + x + u, y + v, '#ffe890');
  } },
  turban: { clip: 32, draw(k) {
    const c = k.col('#e0d4b8');
    const st = k.lay(sym([[0, 6], [13, 8], [23, 16], [24.4, 26], [19, 33], [10, 31], [0, 29]]), c, ball(CX - 6, 19, 28, 18, 2.8));
    for (const [a, z] of [[[-23, 29], [2, 24]], [[-24, 23], [8, 15]], [[-20, 14], [10, 8]]]) k.b.crease(L([a, [(a[0] + z[0]) / 2, (a[1] + z[1]) / 2 - 3], z]), 1.3, -1.5, [st]);
    for (const [a, z] of [[[23, 29], [0, 27]], [[24, 22], [4, 20]], [[19, 13], [2, 12]]]) k.b.crease(L([a, [(a[0] + z[0]) / 2, (a[1] + z[1]) / 2 - 2], z]), 1.3, -1.5, [st]);
    k.b.fill(oval(CX, 23, 3, 3.6), k.st('#e0b848', 'metal'), ball(CX, 22, 3.4, 4, 3));
    k.b.fill(oval(CX, 23, 1.6, 2), k.st(k.W.accent, 'metal'), 0.8, 0);
  } },
  headband: { draw(k) {
    const c = k.W.hatColor || k.W.accent;
    k.b.fill(sym([[0, 28], [11, 27.4], [18.6, 27], [20.6, 32, 1], [12, 32.4], [0, 32.6]]), k.st(c), (x, y) => tube(CX - 5, 23, 2)(x, y) + ((x + y) % 6 < 2 ? -1 : 0));
  } },
  laurel: { draw(k) {
    const st = k.st('#c8b040', 'metal');
    two((s) => {
      for (let i = 0; i < 7; i++) {
        const a = 0.12 + i * 0.2;
        const x = CX + s * Math.sin(a * 1.15) * 21;
        const y = 24 + (1 - Math.cos(a * 1.2)) * 13;
        k.b.fill(oval(x, y, 4.4, 2, s * (0.9 - i * 0.05) + (i % 2 ? 0.6 * s : 0)), st, ball(x - 1, y - 1, 5, 3, 2.8, i % 2 ? 0.4 : -0.3));
      }
    });
  } },
  chef: { clip: 30, draw(k) {
    const c = '#f4f4f0';
    for (const [x, y, r] of [[-13, 12, 10], [13, 12, 10], [0, 8, 12], [-6, 14, 9], [8, 14, 9]]) k.b.fill(oval(CX + x, y, r, r * 0.86), k.st(c), ball(CX + x - 2, y - 1, r + 2, r + 1, 2.6, x > 8 ? -0.5 : 0));
    k.lay(sym([[0, 20], [17.6, 18, 1], [18.6, 30, 1], [9, 32], [0, 32.6]]), c, (x, y) => tube(CX - 5, 22, 2)(x, y) + (x % 5 === 0 ? -1 : 0));
  } },
  miner: { clip: 31, draw(k) {
    k.lay(dome(12, 20, 28), '#d0a838', ball(CX - 6, 22, 24, 18, 3), 1, 'metal');
    k.b.crease(L([[0, 12.6], [0, 28]]), 3, 0.8);
    k.lay(k.brim(30, 25, 3.4), '#d0a838', ball(CX - 8, 29, 30, 6, 2.6), 1, 'metal');
    k.b.fill(oval(CX, 22, 5.4, 5.4), k.st('#4a3a20'), 0);
    k.b.fill(oval(CX, 22, 3.8, 3.8), k.st('#fff4a0'), ball(CX - 1, 21, 5, 5, 2, 0.8), 0);
  } },
  helmet: { clip: 60, draw(k) {
    const c = k.W.hatTint && /^#/.test(k.W.hatTint) ? k.W.hatTint : '#a2a2b0';
    const face = poly(L([[-13.4, 34, 1], [-3, 35, 1], [-2, 49, 1], [2, 49, 1], [3, 35, 1], [13.4, 34, 1], [14, 46], [10.4, 53], [7, 72, 1], [-7, 72, 1], [-10.4, 53], [-14, 46]]));
    const m = cut(sym([[0, 10], [11, 12], [20, 20], [22.6, 34], [22, 50], [18, 64], [12, 69, 1], [0, 66]]), face);
    k.b.tone(and(face, moved(m, 1, 4)), -1.5, [k.skin]);
    const st = k.b.stuff(c, 'metal');
    k.b.fill(m, st, ball(CX - 6, 30, 30, 34, 3.2));
    k.b.fill(stroke(L([[-22, 33.6], [0, 32.4], [22, 33.6]]), 3), st, tube(CX - 6, 26, 2, 0.8), 0.5);
    for (const x of [-17, -9, 9, 17]) k.b.dot(CX + x, 33, k.b.ramps[st][6]);
    k.b.fill(stroke(L([[0, 34], [0, 48]]), [4, 3.4]), st, 0.8, 1);
    crest(k, [[0, 32], [0, 20], [0, 8]], [3, 6, 7], k.W.accent);
  } },
  galea: { clip: 60, draw(k) {
    const c = k.col('#c89a40');
    const face = sym([[0, 35], [12, 35.4], [15, 44], [12, 56], [12, 66], [0, 72]]);
    const m = cut(sym([[0, 10], [11, 12], [20, 20], [22, 34], [21, 50], [19, 64], [13, 67, 1], [0, 60]]), face);
    k.b.tone(and(face, moved(m, 1, 4)), -1.4, [k.skin, k.hairSt]);
    const st = k.b.stuff(c, 'metal');
    k.b.fill(m, st, ball(CX - 6, 28, 30, 34, 3.2));
    k.b.fill(sym([[0, 28], [16, 28], [24, 33, 1], [14, 35], [0, 35]]), st, tube(CX - 6, 26, 2.4, 0.5));
    crest(k, [[0, 27], [0, 14], [0, 2]], [6, 13, 9], k.W.accent);
  } },
  ashhelm: { clip: 60, draw(k) {
    const face = poly(L([[-14, 35], [-5, 37], [0, 41, 1], [5, 37], [14, 35], [15, 46], [12, 60], [10, 72], [-10, 72], [-12, 60], [-15, 46]]));
    const m = cut(sym([[0, 11], [11, 13], [20, 21], [22.6, 34], [22, 50], [19, 62], [14, 66, 1], [0, 60]]), face);
    k.b.tone(and(face, moved(m, 1, 4)), -1.5, [k.skin, k.hairSt]);
    const st = k.b.stuff('#4a444a', 'metal');
    k.b.fill(m, st, ball(CX - 6, 28, 30, 34, 3.2));
    k.b.crease(L([[-20, 34], [0, 30], [20, 34]]), 1.4, 1.4, [st]);
    for (const [x, w, c] of [[-7, 6, '#d8501c'], [7, 6, '#d8501c'], [0, 9, '#f08a28'], [0, 4, '#ffd060']]) k.b.fill(stroke(L([[x * 0.6, 18], [x, 9], [x * 1.4, c === '#ffd060' ? 8 : 1]]), [w, w * 0.8, 1]), k.st(c), 0.2, c === '#d8501c' ? 1 : 0);
  } },
  lcap: { clip: 32, draw(k) {
    const c = k.W.hatTint && /^#/.test(k.W.hatTint) ? k.W.hatTint : '#7a5232';
    two((s) => k.lay(poly(L([[s * 15, 30], [s * 22, 29], [s * 22, 46], [s * 17, 60], [s * 13, 61, 1], [s * 15.4, 46]])), c, s < 0 ? 0.3 : -0.8));
    const st = k.lay(dome(13, 20.4, 30), c, ball(CX - 6, 23, 25, 17, 2.8));
    k.b.crease(L([[0, 13], [0, 31]]), 1, -1.8, [st]);
    for (let y = 16; y < 31; y += 3) two((s) => k.b.dot(CX + s * 2, y, '#d8b880'));
    k.band(32, 20.8, 3.4, dim(c, 1));
  } },
  fur: { clip: 32, draw(k) {
    k.lay(dome(10, 18, 26), '#5a3e2a', ball(CX - 5, 20, 22, 16, 2.8));
    const f = k.st('#c0a080');
    two((s) => k.b.fill(poly(L([[s * 15, 30], [s * 23, 28], [s * 25, 44], [s * 21, 59], [s * 15, 58], [s * 16, 44]])), f, tuft(CX + s * 20, 44, 7, 16, s > 0 ? -0.6 : 0.1)));
    const m = sym([[0, 22], [14, 21], [24, 23], [25, 31], [14, 34], [0, 34.6]]);
    k.b.tone(cut(moved(m, 1, 3), m), -1.4, [k.skin]);
    k.b.fill(m, f, tuft(CX - 5, 27, 30, 9, 0.1));
  } },
  kav: { clip: 60, draw(k) {
    const face = sym([[0, 47], [13, 46, 1], [14, 54], [10, 72, 1], [0, 72]]);
    const m = cut(sym([[0, 10], [12, 12], [21, 21], [23, 36], [22, 52], [17, 64], [12, 67, 1], [0, 60]]), face);
    const st = k.b.stuff('#4a4878', 'metal');
    k.b.fill(m, st, ball(CX - 6, 30, 30, 34, 3.2));
    k.b.fill(stroke(L([[0, 9], [0, 34]]), 6), k.b.stuff('#6a68a0', 'metal'), 0.6);
    const v = sym([[0, 37], [16, 36, 1], [18, 41], [15, 46, 1], [0, 47]]);
    k.b.fill(v, k.st('#1a2038'), 0);
    k.b.paint(cut(v, or(moved(v, 0, 3), moved(v, 0, -3))), '#5ad8f0');
    k.b.paint(box(CX - 13, 41, CX + 13, 43), '#a8f4ff');
  } },
  shellhelm: { clip: 32, draw(k) {
    const st = k.lay(dome(9, 23, 29), '#5a6a3a', ball(CX - 7, 21, 28, 19, 3));
    for (const l of [[[-8, 10], [-7, 19], [-13, 30]], [[8, 10], [7, 19], [13, 30]], [[-7, 19], [7, 19]], [[-22, 23], [-7, 19]], [[22, 23], [7, 19]]]) k.b.crease(L(l), 1.3, -2, [st]);
    k.band(31.4, 23.4, 3.6, '#8a9a5a');
  } },
  clayhelm: { clip: 32, draw(k) {
    const c = k.col('#8a4a2a');
    k.b.fill(oval(CX + 5, 11, 7, 7), k.st(c), ball(CX + 4, 10, 8, 8, 2.8));
    k.b.fill(stroke(L([[0, 16], [5, 17], [10, 16]]), 3), k.st(k.W.accent), 0.4);
    k.lay(sym([[0, 15], [11, 16.4], [19.6, 23], [21.4, 38], [16.6, 40, 1], [14, 32], [0, 30.6]]), c, ball(CX - 6, 25, 25, 20, 2.8));
    two((s) => k.b.crease(L([[s * 8, 18], [s * 12, 32]]), 1, -1.3));
  } },
  hood: { clip: 0, draw: (k) => hood(k, k.col('#6a4a2a')) },
  cowl: { clip: 0, draw(k) {
    hood(k, k.col('#2a2a32'));
    const m = sym([[0, 51], [9, 50, 1], [15, 47, 1], [15, 56], [9, 65], [0, 69]]);
    const st = k.lay(m, '#30303c', ball(CX - 5, 56, 20, 16, 2.4));
    k.b.crease(L([[-12, 54], [0, 57], [12, 54]]), 1, -1.3, [st]);
    k.b.crease(L([[-9, 60], [0, 63], [9, 60]]), 1, -1.3, [st]);
  } },
  ashhood: { clip: 0, draw(k) {
    hood(k, k.col('#2a2426'));
    k.b.fill(stroke(L([[0, 26], [9, 27.6], [15.4, 34.6], [17, 45], [15.4, 55], [9.6, 64]]), 2), k.st('#c84a1a'), -0.4, 0);
    k.b.fill(stroke(L([[0, 26], [-9, 27.6], [-15.4, 34.6], [-17, 45], [-15.4, 55], [-9.6, 64]]), 2), k.st('#c84a1a'), 0.6, 0);
  } },
  mushcap: { clip: 29, draw(k) {
    k.lay(sym([[0, 24], [20, 23], [30, 26], [18, 32], [0, 34]]), '#d8c8a8', (x) => (x % 3 ? 0 : -1));
    k.lay(sym([[0, 3], [16, 5], [29, 14], [34, 25, 1], [18, 28], [0, 29]]), k.col('#a83a2a'), ball(CX - 9, 18, 40, 20, 3));
    for (const [x, y, r] of [[-16, 14, 3.6], [-4, 8, 3], [8, 13, 4], [21, 18, 3], [-24, 22, 2.6], [-6, 21, 3.2], [13, 24, 2.4]]) k.b.fill(oval(CX + x, y, r, r * 0.8), k.st('#f4eee0'), ball(CX + x, y - 1, r + 1, r + 1, 2, 0.1), 0.5);
  } },
  conehat: { clip: 29, draw(k) {
    k.lay(poly(L([[0, 2, 1], [16, 15], [37, 30, 1], [18, 34], [0, 35], [-18, 34], [-37, 30, 1], [-16, 15]])), '#dcbc74', (x, y) => ball(CX - 12, 22, 40, 20, 2.4, 0.2)(x, y) + (Math.floor((Math.atan2(x - CX, y - 1) + 2) * 14) % 2 ? -0.7 : 0.1));
    for (const y of [14, 22]) k.b.crease(L([[-(y - 2) * 1.2, y + 1.6], [0, y + 4], [(y - 2) * 1.2, y + 1.6]]), 1, -1.3);
  } },
  guanmao: { clip: 30, draw(k) {
    const c = k.col('#26382e');
    k.lay(poly(L([[0, 7], [14, 14], [24, 22, 1], [21, 31], [0, 33], [-21, 31], [-24, 22, 1], [-14, 14]])), c, ball(CX - 7, 20, 28, 17, 2.8));
    k.b.fill(oval(CX, 11, 11, 4.4), k.st('#d83a30'), ball(CX - 3, 10, 13, 6, 2.6));
    k.b.fill(oval(CX, 6, 3, 3.4), k.st('#d83a30', 'metal'), ball(CX - 1, 5, 4, 4, 3));
    k.lay(box(CX - 6, 30, CX + 6, 52), '#f0d860', 0);
    for (const l of [[[0, 33], [0, 49]], [[-3, 36], [3, 35]], [[-3, 41], [3, 40]], [[-2, 46], [3, 47]]]) k.b.paint(stroke(L(l), 1.4), '#c02020');
  } },
  antlers: { draw(k) {
    const st = k.st(k.col('#d8c8a0'));
    two((s) => {
      const lt = s < 0 ? 0.4 : -0.5;
      k.b.fill(stroke(L([[s * 14, 14], [s * 26, 12], [s * 33, 7]]), [3, 1]), st, lt);
      k.b.fill(stroke(L([[s * 17, 9], [s * 15, 3], [s * 11, 0]]), [3, 1]), st, lt);
      k.b.fill(stroke(L([[s * 10, 24], [s * 13, 15], [s * 20, 6], [s * 25, 0]]), [5, 4, 3, 1]), st, lt);
    });
  } },
  souwester: { clip: 31, back: (k) => k.b.fill(sym([[0, 26], [24, 28], [30, 44], [18, 58], [0, 60]]), k.st(k.col('#d8b030')), -1.3), draw(k) {
    const c = k.col('#d8b030');
    const st = k.lay(dome(12, 19.6, 27), c, ball(CX - 6, 22, 24, 17, 2.8));
    two((s) => k.b.crease(L([[s * 7, 13], [s * 10, 27]]), 1, -1.3, [st]));
    k.lay(sym([[0, 27], [16, 26], [27, 32], [31, 41, 1], [22, 37], [0, 34.6]]), c, ball(CX - 8, 29, 34, 11, 2.6, 0.2));
  } },
  wreath: { draw: (k) => garland(k, ['#5aa040', '#d8483a', '#4a8a34', '#6ab850']) },
  flower: { draw(k) {
    const x = CX + 15;
    const y = 27;
    k.b.fill(oval(x + 5, y + 4, 4.6, 2, 0.6), k.st('#4a8a3a'), 0);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257 - 1.57;
      k.b.fill(oval(x + Math.cos(a) * 3.6, y + Math.sin(a) * 3.6, 3, 3), k.st('#f080b0'), ball(x + Math.cos(a) * 3.6 - 1, y + Math.sin(a) * 3.6 - 1, 3.4, 3.4, 2.4), 0.5);
    }
    k.b.fill(oval(x, y, 2, 2), k.st('#ffe070'), 0.4);
  } },
  circlet: { draw(k) {
    const st = k.st('#e0b830', 'metal');
    k.b.fill(poly(L([[-20, 29], [-10, 27], [-4, 25.4], [0, 20, 1], [4, 25.4], [10, 27], [20, 29], [20, 32.4], [10, 31], [0, 31.4], [-10, 31], [-20, 32.4]])), st, tube(CX - 6, 24, 2.6, 0.2));
    k.b.fill(oval(CX, 27, 2.2, 3), k.st('#50c0e0', 'metal'), ball(CX - 0.6, 26, 2.8, 3.4, 3));
  } },
  goggles: { clip: 0, draw(k) {
    k.b.fill(sym([[0, 27], [18, 26], [20.8, 31, 1], [0, 32]]), k.st('#3a2a1e'), 0);
    two((s) => {
      k.b.fill(oval(CX + s * 7.6, 28.6, 6.4, 6), k.st('#c87a40', 'metal'), ball(CX + s * 7.6 - 2, 27, 7.4, 7, 3));
      k.b.fill(oval(CX + s * 7.6, 28.6, 4.2, 3.9), k.st('#7a90b8', 'metal'), ball(CX + s * 7.6 - 2, 26.6, 6, 6, 3), 1);
    });
  } },
};
HATS.widehat = HATS.wide;
function crest(k, pts, w, c) {
  const st = k.st(c);
  k.b.fill(stroke(L(pts), w), st, (x, y) => (-(x - CX) / 7) + (noise(Math.floor((y + Math.abs(x - CX) * 0.6) / 1.7), 3) - 0.5) * 1.8);
}
function plume(k, pts, c) {
  const st = k.st(c);
  k.b.fill(stroke(L(pts), [3, 8, 8, 2]), st, (x, y) => ((x + y) % 4 === 0 ? -1 : 0.3) + (30 - y) * 0.02);
  k.b.crease(L(pts), 1, -1.4, [st]);
}
const tuft = (cx, cy, rx, ry, d) => (x, y) => ball(cx, cy, rx, ry, 2.2, d)(x, y) + (noise(((x >> 1) * 31 + ((y + (x >> 1)) >> 1) * 57), 5) - 0.5) * 2;
function garland(k, cols) {
  for (let i = -6; i <= 6; i++) {
    const x = CX + i * 3.1;
    const y = 25 + Math.abs(i) ** 1.6 * 0.28 + (i % 2 ? 1.4 : -1);
    k.b.fill(oval(x, y, 3.6, 2.6, i * 0.3), k.st(cols[Math.abs(i * 3 + 7) % cols.length]), ball(x - 1, y - 1, 4.4, 3.4, 2.8));
  }
}
export { hatKit, mix, shade, cut, moved };
