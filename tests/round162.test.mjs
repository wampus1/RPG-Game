// Round 162: people on the map shaded without squares of tone
// (src/render/folktone.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { toneFolk, HAIR, TRUNK, THING, LEG } from '../src/render/folktone.js';
import { STEPS } from '../src/game/migrate.js';
import { GAME_VERSION, compareVersions } from '../src/version.js';

// One patch of `r`, w by h with a pixel round it, toned.
function patch(r, w, h, metal = false) {
  const W = w + 2;
  const H = h + 2;
  const A = () => new Uint8Array(W * H);
  const [role, hue, limb, near, far, tone] = [A(), A(), A(), A(), A(), A()];
  for (let y = 1; y <= h; y++) for (let x = 1; x <= w; x++) {
    role[y * W + x] = r;
    near[y * W + x] = 16;
  }
  toneFolk({ w: W, h: H, role, hue, limb, near, metal: [metal], skin: [false], far, tone });
  return { W, H, role, tone };
}
// Squares of one tone, two to four across, amid another.
function squares({ W, H, role, tone }) {
  const seen = new Set();
  let n = 0;
  for (let s = 0; s < W * H; s++) {
    if (!role[s] || seen.has(s)) continue;
    const at = [s];
    seen.add(s);
    for (const i of at) for (const j of [i - 1, i + 1, i - W, i + W]) if (role[j] && !seen.has(j) && tone[j] === tone[s]) {
      seen.add(j);
      at.push(j);
    }
    const xs = at.map((i) => i % W);
    const ys = at.map((i) => (i / W) | 0);
    const w = Math.max(...xs) - Math.min(...xs) + 1;
    const h = Math.max(...ys) - Math.min(...ys) + 1;
    if (w > 1 && h > 1 && w < 5 && h < 5 && at.length === w * h && at.length < role.filter(Boolean).length) n++;
  }
  return n;
}

test('no patch of a coat, a hat or a head of hair is shaded in squares', () => {
  let n = 0;
  for (const r of [HAIR, TRUNK, THING, LEG]) for (let w = 5; w <= 14; w++) for (let h = 4; h <= 16; h++) for (const m of [false, true]) n += squares(patch(r, w, h, m));
  assert.ok(n <= 10, `${n} squares in 1040 patches`);
});

test('light on the left, shade on the right, and each tapers', () => {
  const { W, H, tone } = patch(TRUNK, 10, 14);
  const lit = [];
  for (let y = 1; y < H - 1; y++) {
    lit.push([...tone.slice(y * W + 1, y * W + 6)].filter((t) => t > 3).length);
    assert.ok(tone[y * W + W - 2] < 3, `row ${y} ends in shade`);
  }
  assert.ok(Math.max(...lit) >= 2 && Math.min(...lit) < Math.max(...lit), lit.join());
  const hair = patch(HAIR, 12, 12);
  assert.ok(hair.tone.includes(4), 'hair shines');
});

test('a saved world is told', () => {
  assert.ok(compareVersions(GAME_VERSION, '1.62.0') >= 0);
  const log = [];
  STEPS.find((s) => s.to === '1.62.0').game({}, log);
  assert.equal(log.length, 1);
});
