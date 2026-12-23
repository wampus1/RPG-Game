// Whole figures' frames, packed small (Round 158).
//   A boss drawn pixel for pixel is a lot of pixels in few colours, and what
// a pixel is depends most on the ones beside it. So each is told by asking:
// is it the one on its left's? The one above's? The one up and right's? And
// only then, which? Every answer costs as little as it was likely (an
// adaptive range coder), a third less in all than zip makes of it.
const TOP = 0x1000000;
const LINKS = 1 << 12;

// What's been asked so often of pixels in such company, and how it went.
function memory() {
  const p = new Uint16Array(LINKS * 2 + 256 * 256);
  const q = new Uint16Array(LINKS * 2 + 256 * 256);
  p.fill(32768);
  q.fill(32768);
  return { p, q };
}
const chance = (m, c) => Math.max(1, Math.min(4095, (m.p[c] + m.q[c]) >> 5));
function learn(m, c, bit) {
  if (bit) {
    m.p[c] += (65535 - m.p[c]) >> 4;
    m.q[c] += (65535 - m.q[c]) >> 7;
  } else {
    m.p[c] -= m.p[c] >> 4;
    m.q[c] -= m.q[c] >> 7;
  }
}
// The questions, in order, for every pixel of a picture w wide: `ask(c, v)`
// answers one asked in company `c` (packing, `v` says what the answer is).
// From pixel `from` up to `n`.
function walk(d, w, from, n, ask, bits, out) {
  const at = (i, x, dx, up) => (x + dx < 0 || x + dx >= w || i + dx - up * w < 0 ? 0 : d[i + dx - up * w]);
  const tree = LINKS * 2;
  for (let i = from; i < n; i++) {
    const x = i % w;
    const W = at(i, x, -1, 0);
    const N = at(i, x, 0, 1);
    const A = at(i, x, -1, 1);
    const E = at(i, x, 1, 1);
    const F = at(i, x, -2, 0);
    const G = at(i, x, 0, 2);
    const v = out ? d[i] : 0;
    const about = (W === N) | ((N === A) << 1) | ((N === E) << 2) | ((W === A) << 3) | ((F === W) << 4) | ((G === N) << 5) | ((W === 0) << 6) | ((N === 0) << 7) | ((E === 0) << 8) | ((W === E) << 9);
    if (ask(about, v === W)) {
      d[i] = W;
      continue;
    }
    if (N !== W && ask(1024 + about, v === N)) {
      d[i] = N;
      continue;
    }
    if (E !== W && E !== N && ask(2048 + about, v === E)) {
      d[i] = E;
      continue;
    }
    let k = 1;
    for (let b = bits - 1; b >= 0; b--) k = (k << 1) | (ask(tree + (N << 8) + k, (v >> b) & 1) ? 1 : 0);
    d[i] = k - (1 << bits);
  }
}

// Unpacks as far as it's asked to, and goes on from there the next time: a
// beast's first seen standing, and what it roars like can wait till it does.
export function unpacker(src, w, size, bits) {
  const d = new Uint8Array(size);
  const m = memory();
  let pos = 1;
  let range = 0xffffffff;
  let code = 0;
  let done = 0;
  for (let i = 0; i < 4; i++) code = ((code << 8) | src[pos++]) >>> 0;
  const ask = (c) => {
    const bound = (range >>> 12) * chance(m, c);
    const bit = code < bound;
    if (bit) range = bound;
    else {
      code = (code - bound) >>> 0;
      range = (range - bound) >>> 0;
    }
    learn(m, c, bit);
    while (range < TOP) {
      range = (range << 8) >>> 0;
      code = ((code << 8) | (src[pos++] || 0)) >>> 0;
    }
    return bit;
  };
  return (upto) => {
    if (upto > done) {
      walk(d, w, done, upto, ask, bits, false);
      done = upto;
    }
    return d;
  };
}

export const bitsFor = (colours) => Math.max(1, Math.ceil(Math.log2(colours)));
export function packed(d, w, bits) {
  const out = [];
  const m = memory();
  let low = 0;
  let range = 0xffffffff;
  let cache = 0;
  let held = 1;
  const shift = () => {
    if (low < 0xff000000 || low > 0xffffffff) {
      const carry = low > 0xffffffff ? 1 : 0;
      let q = cache;
      do {
        out.push((q + carry) & 255);
        q = 255;
      } while (--held);
      cache = Math.floor(low / TOP) & 255;
    }
    held++;
    low = (low % TOP) * 256;
  };
  walk(Uint8Array.from(d), w, 0, d.length, (c, v) => {
    const bound = (range >>> 12) * chance(m, c);
    if (v) range = bound;
    else {
      low += bound;
      range = (range - bound) >>> 0;
    }
    learn(m, c, v);
    while (range < TOP) {
      range = (range << 8) >>> 0;
      shift();
    }
    return !!v;
  }, bits, true);
  for (let i = 0; i < 5; i++) shift();
  return Uint8Array.from(out);
}
