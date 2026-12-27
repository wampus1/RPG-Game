// Between the game and this way of seeing it. The game asks its renderer
// what's under the pointer, its input what's pressed, and tells its renderer
// what flies, flashes and opens: here's one of each, answered in the round.
import { B, S, V, boxes, kindOf, up } from './grid.js';
import { remapKey } from '../../src/game/keybinds.js';

const MOVES = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']), OURS = new Set(['KeyQ', 'KeyE', 'KeyZ', 'KeyX', 'KeyV', 'Space', 'F1', 'F2']);

export class Seer { // the game's "renderer"
  constructor() { Object.assign(this, { camX: 0, camY: 0, hidden: null, underground: false, view: 0, zoomK: 1, spin: 0, lighting: { sources: [] }, camInit: true, pick: null, pickEnt: null, side: [0, 1], news: [], mouse: { x: 0, y: 0 }, seq: 0 }); }
  isHidden() { return false; } occlusionAlpha() { return 1; } toWorld(u, v) { return u === 0 && v === 1 ? this.side : [u, v]; } toView(x, z) { return [x, z]; } worldToScreen() { return { x: 256, y: 144 }; } screenToTile() { return this.pick ?? { x: 0, z: 0 }; }
  turn() {} noteBlock(x, y, z) { this.news.push({ k: 'block', x, y, z }); } note(o) { if (this.news.length < 400) this.news.push(o); }
  emit(x, y, z, o) { this.note({ k: 'bits', x, y, z, o }); } floatText(x, y, z, text, color) { this.note({ k: 'words', x, y, z, text: String(text), color }); } effect(o) { this.note({ k: 'effect', o }); return o; } flashScreen(color, dur = 0.2) { this.note({ k: 'flash', color, dur }); } lidOpen(x, y, z, secs = 2.5) { this.note({ k: 'lid', id: `${x},${y},${z}`, secs }); } swing(x, y, z, on) { this.note({ k: 'door', x, y, z, on }); } wobble(x, y, z) { this.note({ k: 'wobble', x, y, z }); }
  under() { return false; } drawBubbles() {} unproject() { return null; }
}

export class Hand3 { // the game's "input": the walking keys are the body's own
  constructor() { this.keys = new Set(); this.pressed = []; this.clicks = []; this.wheel = 0; this.mouse = { x: 256, y: 144, down: false, rdown: false, inside: true }; this.lastMoveKey = null; this.menu = false; }
  isDown(c) { return (this.menu || !(MOVES.has(c) || OURS.has(c))) && this.keys.has(c); }
  key(e, down) { const raw = e.code || e.key, k = remapKey(raw); if (!down) { this.keys.delete(k); return k; } if (!this.keys.has(k) && (this.menu || !(MOVES.has(k) || OURS.has(k)))) this.pressed.push({ code: k, raw, key: e.key, shift: e.shiftKey, ctrl: e.ctrlKey || e.metaKey }); this.keys.add(k); return k; }
  press(code) { this.pressed.push({ code, raw: code, key: code, shift: false, ctrl: false }); }
  button(b, down, shift = false) { if (b === 0) this.mouse.down = down; if (b === 2) this.mouse.rdown = down; this.clicks.push({ button: b, x: this.mouse.x, y: this.mouse.y, shift, t: performance.now(), type: down ? 'down' : 'up' }); }
  consume() { const r = { pressed: this.pressed, clicks: this.clicks, wheel: this.wheel, wheelShift: false }; this.pressed = []; this.clicks = []; this.wheel = 0; return r; }
  clear() { this.keys.clear(); this.mouse.down = this.mouse.rdown = false; this.pressed = []; this.clicks = []; }
}

// ---- what the eye rests on: the first block along the line of sight, by
// the form it has, or somebody nearer than that.
const near = { t: 0, n: null };
function slab(o, d, b, cx, cy, cz) { // the line against a box: when it enters, and by which side
  let t0 = 0, t1 = 1e9, ax = -1; const lo = [cx + b[0], cy + b[4], cz + b[1]], hi = [cx + b[2], cy + b[5], cz + b[3]];
  for (let k = 0; k < 3; k++) { if (Math.abs(d[k]) < 1e-9) { if (o[k] < lo[k] || o[k] > hi[k]) return false; continue; } let a = (lo[k] - o[k]) / d[k], c = (hi[k] - o[k]) / d[k]; if (a > c) [a, c] = [c, a]; if (a > t0) { t0 = a; ax = k; } t1 = Math.min(t1, c); if (t0 > t1) return false; }
  near.t = t0; near.n = ax < 0 ? [0, 1, 0] : [ax === 0 ? -Math.sign(d[0]) : 0, ax === 1 ? -Math.sign(d[1]) : 0, ax === 2 ? -Math.sign(d[2]) : 0]; return true;
}
const LOWBOX = [0.1, 0.1, 0.9, 0.9, 0, 0.6], WHOLE = [0, 0, 1, 1, 0, 1], FLAT = [0, 0, 1, 1, 0, 0.06];
// `eye` and `look` in metres; what's found has its own place in the game's
// squares, the side it was met on, and how far off it is.
export function trace(world, eye, look, reach) {
  const o = [eye.x / S, eye.y / V + 6, eye.z / S], d = [look.x / S, look.y / V, look.z / S]; let x = Math.floor(o[0]), y = Math.floor(o[1]), z = Math.floor(o[2]); const st = d.map(Math.sign), td = d.map((v) => (v ? Math.abs(1 / v) : 1e9)), tm = [0, 1, 2].map((k) => (d[k] ? ((st[k] > 0 ? Math.floor(o[k]) + 1 : Math.floor(o[k])) - o[k]) / d[k] : 1e9)); let t = 0;
  for (let i = 0; i < 64 && t < reach; i++) {
    const id = world.getBlock(x, y, z); if (id && y >= 0 && y < 16) {
      const k = kindOf(id); let best = null; const test = (b) => { if (slab(o, d, b, x, y, z) && near.t <= reach && (!best || near.t < best.t)) best = { t: near.t, n: near.n }; };
      if (k.liquid) { /* one looks through it */ } else if (k.b.solid || k.full) boxes(world, x, y, z, test); else if (k.leaf || k.cube) test(WHOLE); else if (k.b.render === 'flat') test(FLAT); else if (k.b.interact === 'door') boxes(world, x, y, z, test); else test(LOWBOX);
      if (!best && (k.b.interact === 'door' || k.b.interact === 'gate' || k.b.render === 'door')) test(world.getState(x, y, z) ? WHOLE : WHOLE);
      if (best) return { x, y, z, id, t: best.t, n: best.n, face: best.n[1] > 0 ? 'top' : best.n[1] < 0 ? 'under' : 'front' };
    }
    const a = tm[0] < tm[1] ? (tm[0] < tm[2] ? 0 : 2) : tm[1] < tm[2] ? 1 : 2; t = tm[a]; tm[a] += td[a]; if (a === 0) x += st[0]; else if (a === 1) y += st[1]; else z += st[2];
  }
  return null;
}
void B; void up;
