// (Round 165) A blow you've taken, seen: a mark across the edge of the
// screen, on the side it came from, in the shape of what struck you. An
// edge leaves one long cut; claws and teeth, three; a fist or a club, a
// bruise pressed in from that side. Harder is longer and broader. No words.
// Used by the flat game and by the one seen from inside your own head.
const TAU = Math.PI * 2;
export const WOUND_T = 0.62;
const EDGES = new Set(['sword', 'dagger', 'axe', 'spear', 'blade', 'halberd', 'scythe', 'sabre', 'rapier', 'glaive', 'javelin']);

// What sort of mark `source` makes.
export function woundKind(source, items) {
  if (!source) return 'blunt';
  const k = source.heldItem?.();
  const d = k && items[k];
  if (d && d.kind === 'weapon') return EDGES.has(d.wclass) || d.ranged || /sword|dagger|axe|spear|blade|sabre|halberd|glaive|scythe|bow|knife/.test(k) ? 'edge' : 'blunt';
  if (source.kind === 'creature' || source.kind === 'monster') return /slime|golem|ram|goat|ox|cow|horse|boar|construct|boulder|jelly/.test(source.species || '') ? 'blunt' : 'claw';
  return 'blunt';
}

// One stroke, dot by dot: from a to b, bellied, thick in the middle.
function stroke(g, ax, ay, bx, by, fat, bow, from, to, C) {
  const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, n = Math.ceil(l);
  for (const [grow, c] of [[1.6, C[0]], [0, C[1]], [-0.55, C[2]]]) {
    g.fillStyle = c;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      if (u < from || u > to) continue;
      const w = (grow < 0 ? fat * 0.4 : fat + grow) * Math.sin(u * Math.PI) ** 0.75;
      if (w < 0.5) continue;
      const b = Math.sin(u * Math.PI) * bow, r = Math.max(1, Math.round(w));
      g.fillRect(Math.round(ax + dx * u + nx * b - r / 2), Math.round(ay + dy * u + ny * b - r / 2), r, r);
    }
  }
}

// `q`: { t (seconds since), k (0..1, how hard), kind, seed }; `a`: the way it
// came from on the screen, 0 the right of it, a quarter turn down the foot.
export function drawWound(g, w, h, q, a) {
  const u = q.t / WOUND_T;
  if (u >= 1) return;
  const c = Math.cos(a), s = Math.sin(a), k = 0.45 + 0.55 * q.k, rx = w * 0.44, ry = h * 0.4, X = w / 2 + c * rx, Y = h / 2 + s * ry;
  const C = u < 0.1 ? ['#8a1020', '#ffffff', '#ffffff'] : ['#4a0a18', '#c81c30', u < 0.4 ? '#ff7a70' : '#e03a48'];
  const go = Math.min(1, u / 0.13), off = Math.max(0, (u - 0.45) / 0.55);
  g.globalAlpha = Math.min(1, (1 - u) * 2.2);
  if (q.kind === 'blunt' || !q.kind) {
    // (Pressed in from the edge: arcs, one inside another, breaking up.)
    const push = (1 - (1 - go) ** 2) * (26 + 22 * k) * (1 - off * 0.6), span = 0.32 + 0.3 * k;
    for (let r = 0; r < 4; r++) {
      const R = push - r * 9;
      for (let i = -46; i <= 46; i++) {
        const v = i / 46, e = a + v * span, m = 1 - v * v;
        const n = Math.sin((i + r * 61 + (q.seed || 0)) * 127.1) * 43758.5453;
        if (n - Math.floor(n) < 0.06 + r * 0.17 + off * 0.8) continue;
        const z = Math.max(1, Math.round((10 - r * 1.6) * m * k));
        const px = w / 2 + Math.cos(e) * (w * 0.53 - R * m), py = h / 2 + Math.sin(e) * (h * 0.54 - R * m);
        g.fillStyle = C[Math.min(2, r)];
        g.fillRect(Math.round(px - z / 2), Math.round(py - z / 2), z, z);
      }
    }
  } else {
    const claw = q.kind === 'claw', n = claw ? 3 : 1, L = (claw ? 58 : 104) * (0.6 + 0.6 * k), tilt = a + Math.PI / 2 + (((q.seed || 0) % 7) / 7 - 0.5) * 0.7, tx = Math.cos(tilt), ty = Math.sin(tilt);
    for (let i = 0; i < n; i++) {
      const o = (i - (n - 1) / 2) * 13, x = X - c * o + tx * o * 0.4, y = Y - s * o + ty * o * 0.4, l = L * (i === 1 || n === 1 ? 1 : 0.78), late = i * 0.05;
      stroke(g, x - (tx * l) / 2, y - (ty * l) / 2, x + (tx * l) / 2, y + (ty * l) / 2, (claw ? 4 : 6) * k + 1, 6, off * 0.9, Math.max(0, Math.min(1, go - late + 0.05)), C);
    }
    // (Drops thrown off the end of it.)
    g.fillStyle = C[1];
    for (let i = 0; i < 5 + 6 * q.k; i++) {
      const r = Math.abs(Math.sin(i * 91.7 + (q.seed || 0))), v = q.t * (50 + 90 * r), z = r > 0.6 ? 2 : 1;
      g.fillRect(Math.round(X + tx * (L * 0.4 + v) + c * (r - 0.5) * 40), Math.round(Y + ty * (L * 0.4 + v) + s * (r - 0.5) * 40 + q.t * q.t * 90), z, z);
    }
  }
  g.globalAlpha = 1;
}
export const woundAngle = (dx, dz) => (Math.atan2(dz, dx) + TAU) % TAU;
