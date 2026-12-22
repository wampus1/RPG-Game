// (Round 158) How the creatures are drawn: the kit the pictures in this
// folder are made with. It isn't part of the game: `node tools/art.mjs`
// turns what's here into the rows of characters the game reads (see
// src/render/pixart.js, and src/render/art/).
//
// A creature's a few parts (a head, a body, a tail, its legs), each a map
// of letters, one to a pixel, each letter a stuff. For each frame the
// parts are put where its pose has them, on one picture, and only then lit
// (by ArtSystem: https://github.com/wampus1/ArtSystem), so the light on it
// is right however it stands. Everything's seen flat, from its left side
// (or straight on, for what faces you), as everything in Tessera is.
//
// A stuff's `#colour`, then as it needs: `:finish` or `:surface` (metal,
// wet, fur, scales...), `+1`/`-1` nearer or further, `!` just that colour,
// unlit (an eye), `@120` see-through, and unlit.

export const rowsOf = (s) => (Array.isArray(s) ? s : s.replace(/^\n|\n\s*$/g, '').split('\n').map((r) => r.trim()));

// Legs, each a column (or two) that swings from the hip. `P` is which of
// the walk's four steps it's at, or null, standing. Of a beast's four, the
// near fore goes with the far hind, and the other two against them.
export function drawLegs(put, legs, P, bob = 0) {
  for (const L of legs) {
    const k = P === null ? 1 : (P + (L.g ? 2 : 0)) % 4;
    const swing = P === null ? 0 : [-1, 0, 1, 0][k];
    const up = P !== null && k === 3 ? 1 : 0;
    const w = L.w || 1;
    const n = L.len - bob;
    for (let i = 0; i < n - up; i++) {
      const low = i >= Math.floor(n / 2);
      const x = L.x + (low ? swing : 0) + (L.bend && !swing ? L.bend[Math.min(L.bend.length - 1, i)] : 0);
      const foot = L.foot && i === n - up - 1;
      for (let j = 0; j < w; j++) put(x + j, L.y + bob + i, foot ? L.foot : L.m);
      if (foot && L.toe) put(x - 1, L.y + bob + i, L.foot);
    }
  }
}

// The usual ways a beast on four legs moves: breathing, a trot, a lunge
// with its head, a flinch.
export const BEAST = {
  idle: [{}, { head: [0, 1] }],
  walk: [{ step: 0 }, { step: 1, bob: -1 }, { step: 2 }, { step: 3, bob: -1, head: [0, 1] }],
  attack: [{ head: [1, -1], step: 2 }, { head: [-1, 1], body: [-1, 0], tail: [-1, -1], step: 0 }],
  hurt: [{ head: [1, 1], body: [0, 1], tail: [0, 1] }],
};
export const TIMES = { idle: 1.4, walk: 0.62, attack: 0.5, hurt: 0.2, rest: 2.6 };

// One frame's map: every part of `c` laid down in order, as `pose` has it.
export function lay(c, pose) {
  const W = c.w || c.size;
  const H = c.h || c.size;
  const g = Array.from({ length: H }, () => Array(W).fill('.'));
  const put = (x, y, ch) => {
    if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = ch;
  };
  const bob = pose.bob || 0;
  for (const name of c.order) {
    if (pose.hide && pose.hide.includes(name)) continue;
    if (name === 'far' || name === 'near') {
      const legs = (c.legs || []).filter((L) => !!L.far === (name === 'far'));
      drawLegs(put, legs, pose.step === undefined ? null : pose.step, bob);
      continue;
    }
    const part = c.parts[(pose.swap && pose.swap[name]) || name];
    if (!part) throw new Error(`${c.name}: no part ${name}`);
    const [dx, dy] = pose[name] || [0, 0];
    const [ax, ay] = pose.all || [0, 0];
    rowsOf(part[2]).forEach((r, y) => [...r].forEach((ch, x) => {
      if (ch === '_') put(part[0] + dx + ax + x, part[1] + dy + ay + bob + y, '.');
      else if (ch !== '.') put(part[0] + dx + ax + x, part[1] + dy + ay + bob + y, ch);
    }));
  }
  return g.map((r) => r.join(''));
}

// ---------------------------------------------------------------- blocks
// A thing that stands on a square: sixteen across, and twenty-eight high
// (or `h: 40`, two blocks of the world high). Its pictures by how it's
// turned (`r1` to `r3`, or `r` for any) and what state it's in (`s1`: lit,
// open), or both (`r1s1`); each a map, or a few to go through. A map's set
// in the middle, its foot on the ground (or `[x, y, map]`, just there).
export function block(name, about, mats, pics, o = {}) {
  const h = o.h || 28;
  const parts = {};
  const poses = {};
  for (const [k, v] of Object.entries(pics)) {
    // One map (as it's written, or its rows, or `[x, y, map]`), or a list.
    const one = (m) => typeof m === 'string' ? m.includes('\n') : typeof m[0] === 'number' || (typeof m[0] === 'string' && !m[0].includes('\n'));
    const list = one(v) ? [v] : v;
    poses[k] = list.map((m, i) => {
      const id = `${k}_${i}`;
      if (typeof m[0] === 'number') parts[id] = m;
      else {
        const rows = rowsOf(m);
        parts[id] = [Math.floor((16 - Math.max(...rows.map((r) => r.length))) / 2), h - 1 - rows.length, rows];
      }
      return { swap: { all: id } };
    });
  }
  return { name, about, w: 16, h, air: true, mats, parts, poses, order: ['all'], ...(o.crafts ? { alts: CRAFT_MATS.map((c) => Object.fromEntries(Object.entries(c).filter(([m]) => mats[m]))) } : {}), ...(o.outline ? { outline: o.outline } : {}), ...(o.alts ? { alts: o.alts } : {}) };
}

// Wood and fittings, the same letters in everything that's made of them:
// `p` planks, `t` their tops, in the light, `q` a darker plank, `d` posts
// and legs, `i` iron, `y` a clasp. And as each island's own craft has them
// (see textures.js's CRAFTS: cinderwood, bogwood, driftwood).
export const WOOD = { p: '#b08850:wood', t: '#c8a064:wood+1', q: '#93703f:wood', d: '#6a4a2a:wood', i: '#62626c:metal+1', y: '#f0d040!' };
export const CRAFT_MATS = [
  { p: '#6a4236:wood', t: '#824f40:wood+1', q: '#50302a:wood', d: '#38241f:wood', i: '#a87038:metal+1', y: '#ffb040!' },
  { p: '#6e6654:wood', t: '#877d68:wood+1', q: '#565040:wood', d: '#403c30:wood', i: '#46544c:metal+1', y: '#b8f080!' },
  { p: '#c4baa4:wood', t: '#dcd4c2:wood+1', q: '#a89e88:wood', d: '#86806c:wood', i: '#b89a64:metal+1', y: '#f4ece0!' },
];

// A map turned about, left for right.
export const mirror = (m) => rowsOf(m).map((r) => [...r].reverse().join(''));
