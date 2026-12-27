// What comes of things done: cracks in what's being dug, the shape of what's
// about to be set down, arrows in the air, the words people say and the ones
// that fly up from a blow; and round the edge of sight the few things about
// yourself you can't feel through a screen: blood, breath, what's on your belt.
import * as THREE from 'three';
import { S, V, boxes, kindOf, up } from './grid.js';
import { trace } from './sim.js';
import { armOf } from './arms.js';
import { ITEMS } from '../../src/world/items.js';
import { itemIcon } from '../../src/render/sprites.js';
import { drawWound } from '../../src/render/wound.js';
import { drawSigns, floatSign, picture } from '../../src/ui/signs.js';
import { drawText, textWidth } from '../../src/render/font.js';

const v = new THREE.Vector3(), d = new THREE.Vector3(), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), hash = (i, s = 0) => { const q = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return q - Math.floor(q); };
const DARK = '#1c1426';
// Lettering that can be read over anything: a dark line all round it.
export function lettered(g, text, x, y, color, line = DARK) { for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) drawText(g, text, x + a, y + b, line); drawText(g, text, x, y, color); }
export const folded = (t, n = 30) => { const out = []; let l = ''; for (const w of String(t).split(/\s+/)) { if (l && l.length + w.length + 1 > n) { out.push(l); l = w; } else l = l ? `${l} ${w}` : w; } if (l) out.push(l); return out; };

// The game's small pictures, drawn finer: every dot made four by four, the
// steps along a slant cut off as a pen would (EPX, twice).
const kept = new Map();
export function finer(c, id = null) {
  if (id && kept.has(id)) return kept.get(id); let w = c.width, h = c.height, d = new Uint32Array(c.getContext('2d').getImageData(0, 0, w, h).data.buffer.slice(0));
  for (let n = 0; n < 2; n++) { const o = new Uint32Array(w * h * 4), at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x]); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = at(x, y), a = at(x, y - 1), b = at(x + 1, y), l = at(x - 1, y), u = at(x, y + 1), i = y * 2 * w * 2 + x * 2; o[i] = l === a && l !== u && a !== b ? a : p; o[i + 1] = a === b && a !== l && b !== u ? b : p; o[i + w * 2] = u === l && u !== b && l !== a ? l : p; o[i + w * 2 + 1] = b === u && b !== a && u !== l ? u : p; } d = o; w *= 2; h *= 2; }
  const r = document.createElement('canvas'); r.width = w; r.height = h; r.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(d.buffer), w, h), 0, 0); if (id) kept.set(id, r); return r;
}

// The colours a thing breaks into: its own picture's, but the dark lines.
const crumbs = new Map();
function crumbsOf(k) {
  let c = crumbs.get(k); if (c) return c; const im = itemIcon(k); c = []; if (im) { const D = im.getContext('2d').getImageData(0, 0, im.width, im.height).data; for (let i = 0; i < D.length; i += 28) if (D[i + 3] > 200 && D[i] + D[i + 1] + D[i + 2] > 190) c.push(`#${[0, 1, 2].map((j) => D[i + j].toString(16).padStart(2, '0')).join('')}`); } if (!c.length) c = ['#c89a60', '#e8c890']; crumbs.set(k, c); return c;
}

export class Deeds {
  constructor(W) { this.W = W; this.words = []; this.flash = null; this.blood = 0; this.seen = 0; this.belt = 0; this.slot = -1; this.told = []; this.look = { e: null, t: 0 }; this.arrows = new Map(); this.life = this.breath = 0; }
  news(q) {
    const { motes, hit } = this.W; if (q.k === 'bits') {
      if (q.o.chunk && !q.o.color) q = { ...q, o: { ...q.o, color: crumbsOf(q.o.chunk) } };
      const me = this.W.game.player; if (Math.abs(q.x - me.x) < 0.5 && Math.abs(q.z - me.z) < 0.5) { // (off yourself: small, and in front of you, not in your eyes)
        const c = this.W.camera; c.getWorldDirection(d); v.copy(c.position).addScaledVector(d, 0.75); v.y -= 0.24; motes.spray(v, Math.min(12, q.o.n || 5), q.o.color ?? '#ffffff', { speed: 0.5, up: 0.7, g: 5, size: 0.011, life: 0.5, glow: q.o.glow }); return;
      }
      // (crumbs of what's struck come off the face that's struck)
      const m = this.W.game.mining, on = m && hit && hit.x === m.x && hit.y === m.y && hit.z === m.z && Math.floor(q.x) === m.x && Math.floor(q.z) === m.z && q.o.n <= 4; if (on) { const p = this.at(hit); motes.bits(q.x, q.y, q.z, { ...q.o, n: 5, speed: 55, up: 20, size: 1.3 }, { x: p.x, y: p.y, z: p.z, nx: hit.n[0], nz: hit.n[2] }); } else motes.bits(q.x, q.y, q.z, q.o); }
    else if (q.k === 'effect') motes.effect(q.o); else if (q.k === 'words') { const n = this.words.filter((w) => Math.hypot(w.x - q.x, w.z - q.z) < 1 && w.t < 0.3).length; this.words.push({ x: q.x, y: q.y + n * 0.28, z: q.z, text: q.text, color: q.color || '#ff6060', pic: floatSign(q.text), t: 0, side: hash(this.words.length + this.W.clock) - 0.5 }); if (this.words.length > 24) this.words.shift(); } else if (q.k === 'flash') this.flash = { color: q.color || '#ffffff', t: 0, dur: q.dur || 0.2 };
  }
  at(hit) { const c = this.W.camera.position; this.W.camera.getWorldDirection(d); return v.copy(c).addScaledVector(d, Math.max(0.1, hit.t)); }
  update(dt) {
    const W = this.W, g = W.game, p = g.player, M = W.motes; this.dt = dt; if (g.mining && W.hit && g.mining.x === W.hit.x && g.mining.y === W.hit.y && g.mining.z === W.hit.z) this.cracks(W.hit, clamp(g.mining.progress)); this.ghost(g.cursor); this.fly(g);
    if (p.hp < (this.hp ?? p.hp)) { this.blood = Math.min(1, this.blood + 0.16 + ((this.hp - p.hp) / (p.maxHp || 10)) * 1.3); W.hands.jolt(0.8); this.life = 5; } if (p.hp !== this.hp) this.life = Math.max(this.life, 3); this.hp = p.hp; this.blood = Math.max(0, this.blood - dt * 1.1); if (p.hp < p.maxHp) this.life = Math.max(this.life, 0.4); const st = p.maxStamina || 10; if (p.stamina < st - 0.05 || W.ui.tiredT > 0) this.breath = 1.2; this.life = Math.max(0, this.life - dt); this.breath = Math.max(0, this.breath - dt);
    if (p.selected !== this.slot) { if (this.slot >= 0) this.belt = 2.2; this.slot = p.selected; } this.belt = Math.max(0, this.belt - dt); for (const w of this.words) w.t += dt; this.words = this.words.filter((w) => w.t < 1.1);
    const who = W.who && W.who.t < 7 ? W.who.e : null; if (who !== this.look.e) this.look = { e: who, t: 0 }; else this.look.t += dt;
    // A torch in the hand lights the way.
    const lit = [p.heldItem?.(), p.offhandItem?.()].some((k) => armOf(k)?.way === 'torch') && !p.sleeping; this.glow = (this.glow ?? 0) + ((lit ? 1 : 0) - (this.glow ?? 0)) * Math.min(1, dt * 6); const L = W.torch; L.distance = W.game.dungeon ? 19 : 13; L.intensity = this.glow * (W.game.dungeon ? 7.8 : 4.7) * (0.86 + 0.1 * Math.sin(W.clock * 11.3) + 0.07 * Math.sin(W.clock * 17.9)); if (this.glow > 0.01) { W.camera.getWorldDirection(d); L.position.copy(W.camera.position).addScaledVector(d, 0.35); L.position.y -= 0.1; }
  }
  // Cracks: the same ones every time for a block, running out from the middle.
  cracks(h, k) {
    const M = this.W.motes, s = h.x * 7 + h.y * 131 + h.z * 17, n = h.n, U = n[1] ? [1, 0, 0] : n[0] ? [0, 0, 1] : [1, 0, 0], Vv = n[1] ? [0, 0, 1] : [0, 1, 0]; let b = [0, 0, 1, 1, 0, 1]; boxes(this.W.game.world, h.x, h.y, h.z, (q) => { if (q[5] - q[4] >= b[5] - b[4]) b = q; }); const lo = [b[0], b[4], b[1]], hi = [b[2], b[5], b[3]], base = [h.x, h.y, h.z], P = (a, c) => { const r = [0, 1, 2].map((i) => { let f = n[i] ? (n[i] > 0 ? hi[i] : lo[i]) : 0; if (!n[i]) { const w = U[i] ? a : c; f = lo[i] + (hi[i] - lo[i]) * w; } return base[i] + f; }); return [r[0] * S + n[0] * 0.02, n[1] > 0 && hi[1] === 1 ? this.W.crowd.floor(r[0], h.y + 1, r[2]) + 0.03 : up(r[1]) + n[1] * 0.02, r[2] * S + n[2] * 0.02]; };
    const arms = 7, long = 0.16 + k * 0.55; for (let i = 0; i < arms; i++) { if (i / arms > k * 1.7 + 0.2) break; let a = (i / arms) * 6.283 + hash(i, s) * 0.8, x = 0.5, y = 0.5; const steps = Math.floor(long * 26 * (0.6 + hash(i, s + 3) * 0.7)); for (let j = 0; j < steps; j++) { if (j % 4 === 0) a += (hash(i * 31 + j, s) - 0.5) * 1.5; x += Math.cos(a) * 0.03; y += Math.sin(a) * 0.03; if (x < 0.03 || y < 0.03 || x > 0.97 || y > 0.97) break; const q = P(x, y), w = 0.03 * (1.2 - j / steps * 0.7); M.put(q[0], q[1], q[2], w, [0.08, 0.05, 0.09], 1); if (j === steps >> 1 && k > 0.5) { let e = a + 1.1, m = x, o = y; for (let t = 0; t < steps * 0.4; t++) { m += Math.cos(e) * 0.022; o += Math.sin(e) * 0.022; if (m < 0.03 || o < 0.03 || m > 0.97 || o > 0.97) break; const z = P(m, o); M.put(z[0], z[1], z[2], 0.022, [0.08, 0.05, 0.09], 1); } } } }
  }
  // Where the block in your hand would go: chalked on what it'd stand on, with
  // its corners a little way up.
  ghost(c) {
    const t = c && c.place; if (!t) return; if (!t.ok && t.why === 'too far') return; const M = this.W.motes, col = t.ok ? [1, 0.96, 0.82] : [0.95, 0.35, 0.3], k = kindOf(t.id), h = k.full || k.cube ? 1 : 0.6, X = [t.x * S, (t.x + 1) * S], Y = [up(t.y), up(t.y) + V * h], Z = [t.z * S, (t.z + 1) * S], run = this.W.clock * 0.6; const line = (a, b) => { const n = Math.max(3, Math.round(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * 9)), E = this.W.camera.position; for (let i = 0; i < n; i++) { const f = (i + (run % 1)) / n, s = 0.007 * Math.min(4, 1 + Math.hypot(a[0] - E.x, a[1] - E.y, a[2] - E.z)); M.put(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, s, col, 1); } };
    for (const y of [Y[0] + 0.02]) { line([X[0], y, Z[0]], [X[1], y, Z[0]]); line([X[1], y, Z[0]], [X[1], y, Z[1]]); line([X[1], y, Z[1]], [X[0], y, Z[1]]); line([X[0], y, Z[1]], [X[0], y, Z[0]]); } for (const x of X) for (const z of Z) line([x, Y[0], z], [x, Y[0] + (Y[1] - Y[0]) * 0.3, z]);
  }
  // Arrows, bolts, stones and stranger things, on their way.
  fly(g) {
    const M = this.W.motes, seen = new Set(), at = (a, f, o) => { const h = a.arc ? Math.sin(f * Math.PI) * a.arc : Math.sin(f * Math.PI) * 0.4; return o.set((a.x0 + (a.tx - a.x0) * f + 0.5) * S, up(a.y0 + (a.ty - a.y0) * f + h) + 0.25, (a.z0 + (a.tz - a.z0) * f + 0.5) * S); };
    for (const a of g.projectiles ?? []) {
      const f = clamp(a.t / a.dur); at(a, f, v); if (a.from === g.player && f < 0.25) { const c = this.W.camera.position, k = 1 - f * 4; v.lerp(d.set(c.x, c.y - 0.12, c.z), k); } if (a.kind === 'orb' && !a.stick) { for (let i = 0; i < 12; i++) M.put(v.x + (hash(i, this.W.clock) - 0.5) * 0.26, v.y + (hash(i, this.W.clock + 1) - 0.5) * 0.26, v.z + (hash(i, this.W.clock + 2) - 0.5) * 0.26, 0.07, i % 3 ? [0.5, 0.82, 1] : [1, 1, 1], 1); if (Math.random() < 0.6) M.spray(v, 1, ['#80d0ff', '#c0f0ff'], { speed: 0.3, g: 0.4, glow: true, life: 0.6 }); continue; }
      seen.add(a); let m = this.arrows.get(a); if (!m) { m = this.shaft(a); this.arrows.set(a, m); this.W.scene.add(m); this.W.crowd.join(m); } const p = m.position.copy(v); at(a, Math.min(1, f + 0.02), d); if (f > 0.97) d.copy(v).add(at(a, 1, new THREE.Vector3()).sub(at(a, 0.96, new THREE.Vector3()))); if (d.distanceToSquared(p) > 1e-6) m.lookAt(d); if (a.kind === 'boulder' || a.kind === 'stone' || a.stick) m.rotation.x = a.t * 9; else if (Math.random() < 0.5) M.put(p.x, p.y, p.z, 0.02, [1, 1, 1], 0);
    }
    for (const [a, m] of this.arrows) if (!seen.has(a)) { this.W.scene.remove(m); this.W.px.dyn = this.W.px.dyn.filter((q) => q.obj !== m); this.arrows.delete(a); M.spray(m.position, 5, ['#a47c50', '#e8e0d0'], { speed: 1.4 }); }
  }
  shaft(a) {
    const mat = (c) => (Deeds.mats ??= {})[c] ??= new THREE.MeshLambertMaterial({ color: c }), g = new THREE.Group(), box = (x, y, z, c, pz = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x, y, z), mat(c)); m.position.z = pz; m.castShadow = true; g.add(m); return m; };
    if (a.kind === 'boulder') { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 0), mat('#7a7a82')); g.add(m); } else if (a.kind === 'stone') { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.05, 0), mat('#8a8a90')); g.add(m); } else if (a.stick) box(0.06, 0.06, 0.3, '#c83a2a'); else { const l = a.kind === 'javelin' ? 1.3 : a.kind === 'bolt' ? 0.4 : 0.7; box(0.022, 0.022, l, '#a47c50'); box(0.045, 0.045, 0.08, '#c8d0dc', l / 2); if (a.kind !== 'javelin') { box(0.012, 0.075, 0.13, '#e8e0d0', -l / 2 + 0.05); box(0.075, 0.012, 0.13, '#e8e0d0', -l / 2 + 0.05); } } return g;
  }

  // ---- drawn on the glass
  draw(g, w, h) {
    const W = this.W, G = W.game, p = G.player, ui = W.ui; if (p.dead) this.blood = Math.max(this.blood, 0.8); this.edge(g, w, h, Math.min(1, this.blood * 0.8 + (p.hp <= p.maxHp * 0.25 && !p.dead ? 0.24 + 0.1 * Math.sin(W.clock * 4.4) : 0)), 176, 24, 40);
    if (this.flash) { const f = this.flash; f.t += this.dt; if (f.t > f.dur) this.flash = null; else { g.globalAlpha = 0.55 * (1 - f.t / f.dur); g.fillStyle = f.color; g.fillRect(0, 0, w, h); g.globalAlpha = 1; } }
    if (!p.dead) for (const q of G.wounds ?? []) drawWound(g, w, h, q, Math.atan2(q.dx * Math.sin(W.yaw) + q.dz * Math.cos(W.yaw), q.dx * Math.cos(W.yaw) - q.dz * Math.sin(W.yaw)));
    this.says(g, w, h, G); for (const q of this.words) { v.set((q.x + 0.5) * S, up(q.y) + 0.2 + q.t * 0.7 - q.t * q.t * 0.35, (q.z + 0.5) * S); if (v.distanceTo(W.camera.position) > 16) continue; const s = this.spot(v, w, h); if (!s) continue; g.globalAlpha = q.t > 0.75 ? 1 - (q.t - 0.75) / 0.35 : 1; if (q.pic) { const im = picture(q.pic), z = q.t < 0.08 ? 3 : 2; g.drawImage(im, 0, 0, im.width, im.height, Math.round(s[0] - (im.width * z) / 2), Math.round(s[1] - (im.height * z) / 2), im.width * z, im.height * z); } else lettered(g, q.text, Math.round(s[0] - textWidth(q.text) / 2 + q.side * 14 * q.t), Math.round(s[1]), q.color); g.globalAlpha = 1; }
    const open = ui.windows.some((q) => q.modal) || W.busy; if (!open) { const c = this.W.hit, near = G.cursor?.inReach; g.fillStyle = near ? '#f4ecd8' : '#f4ecd890'; g.fillRect((w >> 1) - 1, (h >> 1) - 1, 2, 2); void c; this.name(g, w, h); }
    if (this.life > 0) { const hn = Math.min(30, Math.ceil(p.maxHp / 2)); this.beads(g, 7, h - 13, hn, (p.hp / p.maxHp) * hn, Math.min(1, this.life * 3), ['#d8364a', '#7c2234', '#ffb0b0', '#3c2832'], 1); } if (this.breath > 0) { const n = Math.min(20, Math.ceil(p.maxStamina || 10)); this.beads(g, w - 9 - n * 7, h - 13, n, p.stamina, Math.min(1, this.breath * 3), W.ui.tiredT > 0 && Math.floor(W.ui.tiredT * 14) % 2 ? ['#ff4a40', '#a02828', '#ffd0c0', '#702028'] : p.stamina < n * 0.25 ? ['#ff9040', '#8a4a28', '#ffd8b0', '#3a3034'] : ['#e0b848', '#7c5c28', '#fff0b8', '#3a3430'], -1); }
    if (this.belt > 0 && !open) this.strap(g, w, h, p, Math.min(1, this.belt * 4, (2.2 - this.belt) * 6 + 0.01)); this.notes(g, w, h, ui);
    if (ui.signs?.length) drawSigns(g, ui.signs, { icon: (k) => finer(itemIcon(k), `i${k}`), plain: itemIcon, num: (c, t, x, y) => lettered(c, t, Math.round(x - textWidth(t)), y, '#f8f0dc'), row: [w >> 1, h - 24 - (this.belt > 0 ? 34 : 0)], at: [w >> 1, (h >> 1) - 10], scale: 2 });
  }
  spot(q, w, h) { const c = this.W.camera, a = v.copy(q).applyMatrix4(c.matrixWorldInverse); if (a.z > -0.2) return null; a.applyMatrix4(c.projectionMatrix); return [((a.x + 1) / 2) * w, ((1 - a.y) / 2) * h, a.x, a.y]; }
  // Dots thickening toward the edges: blood in the eyes, or the dark.
  edge(g, w, h, k, r, gg, b) { if (k < 0.02) return; const key = `${w}|${h}`; if (this.edged !== key) { this.edged = key; const c = (this.rim = document.createElement('canvas')); c.width = w; c.height = h; this.rimAt = null; } const lv = Math.round(k * 14); if (this.rimAt !== `${lv}|${r}`) { this.rimAt = `${lv}|${r}`; const x = this.rim.getContext('2d'), I = x.createImageData(w, h), D = I.data, B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) { const e = Math.min(i, w - 1 - i, (y) * 1.1, (h - 1 - y) * 1.1), q = 1 - e / (h * 0.3); if (q <= 0) continue; const f = q * q * (lv / 14) * 1.25, o = (y * w + i) * 4; if (f * 16 > B[(y & 3) * 4 + (i & 3)] + 0.5) { D[o] = r * (0.7 + f * 0.3); D[o + 1] = gg; D[o + 2] = b; D[o + 3] = 150 + f * 90; } } x.putImageData(I, 0, 0); } g.drawImage(this.rim, 0, 0); }
  // What people are saying, by them; nearer is easier to hear.
  says(g, w, h, G) {
    if (this.W.busy === 'talk') return; const E = this.W.camera.position, list = []; for (const e of G.visibleEntities ?? []) { const b = e.bubble; if (!b || !b.text || !(b.t > 0) || e === G.player) continue; const m = this.W.crowd.all.get(e); if (!m || !m.ready) continue; const far = Math.hypot(m.x - E.x, m.z - E.z); if (far > 11) continue; list.push({ e, m, far, b }); } list.sort((a, b) => b.far - a.far);
    const taken = []; for (const q of list.slice(-5).reverse()) { v.set(q.m.x, q.m.y + q.m.high + 0.14, q.m.z); const at = v.clone(); if (this.W.clock - (q.m.heardAt ?? -9) > 0.4) { q.m.heardAt = this.W.clock; d.copy(at).setY(at.y - 0.25).sub(E); const l = d.length(); const t = trace(G.world, E, d.normalize(), l); q.m.heard = !t || t.t > l - 0.4; } if (!q.m.heard) continue; const s = this.spot(at, w, h); if (!s || Math.abs(s[2]) > 1.1 || s[3] < -1) continue; const L = folded(q.b.text, 28), wide = Math.max(...L.map(textWidth)); let y = Math.max(4, Math.round(s[1]) - L.length * 9), x = clamp(Math.round(s[0] - wide / 2), 4, w - wide - 4); for (const t of taken) if (x < t[2] && x + wide > t[0] && y < t[3] && y + L.length * 9 > t[1]) y = t[1] - L.length * 9 - 4; if (y < 2) continue; taken.push([x, y, x + wide, y + L.length * 9]); g.globalAlpha = q.far > 8 ? 0.6 : 1; L.forEach((t, i) => lettered(g, t, x + ((wide - textWidth(t)) >> 1), y + i * 9, q.b.color ?? '#f8f0dc')); g.globalAlpha = 1; }
  }
  name(g, w, h) { // who or what that is, once you've looked at them a moment
    const { e, t } = this.look; if (!e || t < 0.25) return; let a = e.name || '', b = e.kind === 'npc' ? e.title : ''; if (e.kind === 'item') { a = ITEMS[e.item]?.name ?? ''; if (e.count > 1) a += ` ×${e.count}`; } else if (e.kind === 'creature') a = e.name || (e.S?.label ?? e.species ?? '').replaceAll('_', ' '); if (!a) return; g.globalAlpha = Math.min(1, (t - 0.25) * 5); lettered(g, a, Math.round(w / 2 - textWidth(a) / 2), (h >> 1) + 12, '#f4e4b8'); if (b) lettered(g, b, Math.round(w / 2 - textWidth(b) / 2), (h >> 1) + 21, '#b8b0a8'); g.globalAlpha = 1; }
  // A thong of beads: one for each heart, or each breath.
  beads(g, x, y, n, k, a, C, way) { g.globalAlpha = a; g.fillStyle = '#4a3020'; for (let i = -4; i < n * 7 + 3; i++) g.fillRect(x + i, y + 3 + Math.round(Math.sin((i / (n * 7)) * Math.PI) * 3), 1, 1); for (let i = 0; i < n; i++) { const j = way > 0 ? i : n - 1 - i, f = clamp(k - j), X = x + i * 7, Y = y + Math.round(Math.sin(((i + 0.5) / n) * Math.PI) * 3), c = f >= 0.99 ? C[0] : f > 0.05 ? C[1] : C[3]; g.fillStyle = DARK; g.fillRect(X + 1, Y, 4, 7); g.fillRect(X, Y + 1, 6, 5); g.fillStyle = c; g.fillRect(X + 1, Y + 1, 4, 5); if (f >= 0.99) { g.fillStyle = C[2]; g.fillRect(X + 2, Y + 2, 1, 1); g.fillStyle = C[1]; g.fillRect(X + 1, Y + 5, 4, 1); } } g.globalAlpha = 1; }
  // Your belt, looked down at: nine loops, and what hangs in them.
  strap(g, w, h, p, k) {
    const n = 9, step = 34, W0 = n * step + 18, x0 = (w - W0) >> 1, y0 = Math.round(h - 27 + (1 - k * (2 - k)) * 80), sel = p.selected; g.fillStyle = DARK; g.fillRect(x0 - 1, y0 - 1, W0 + 2, 17); g.fillStyle = '#6a4228'; g.fillRect(x0, y0, W0, 15); g.fillStyle = '#8a5a36'; g.fillRect(x0, y0, W0, 2); g.fillStyle = '#4e2e1e'; g.fillRect(x0, y0 + 12, W0, 3); g.fillStyle = '#c89a60'; for (let i = 3; i < W0 - 3; i += 5) { g.fillRect(x0 + i, y0 + 3, 2, 1); g.fillRect(x0 + i, y0 + 11, 2, 1); }
    for (let i = 0; i < n; i++) { const s = p.inv[i], X = x0 + 9 + i * step + 1, on = i === sel, Y = y0 - 27 - (on ? 6 : 0); if (s) { const ic = finer(itemIcon(s.item), `i${s.item}`); g.drawImage(ic, 0, 0, ic.width, ic.height, X, Y, 32, 32); } g.fillStyle = DARK; g.fillRect(X + 10, y0 + 1, 12, 13); g.fillStyle = on ? '#e0b860' : '#8a5a36'; g.fillRect(X + 11, y0 + 2, 10, 11); g.fillStyle = on ? '#fff0b8' : '#a87448'; g.fillRect(X + 11, y0 + 2, 10, 1); g.fillStyle = on ? '#a07830' : '#5a3622'; g.fillRect(X + 13, y0 + 5, 6, 5); if (s && s.count > 1) { const t = String(s.count); lettered(g, t, X + 30 - textWidth(t), y0 + 6, '#f8f0dc'); } }
    const s = p.inv[sel], t = s ? ITEMS[s.item]?.name ?? s.item : ''; if (t) lettered(g, t, Math.round(w / 2 - textWidth(t) / 2), y0 - 46, '#f4e4b8');
  }
  // What the game has to tell you: a few lines, low down, soon gone.
  notes(g, w, h, ui) { const L = ui.messages.filter((m) => m.t > 0).slice(-4), rows = []; for (const m of L) { m.at3 ??= this.W.clock; const a = this.W.clock - m.at3, long = 3.2 + m.text.length * 0.035; if (a > long) continue; const k = Math.min(1, a * 5, (long - a) * 2); for (const t of folded(m.text, Math.min(64, Math.floor(w / 7)))) rows.push([t, m.color, k]); } const y0 = h - 62 - (this.belt > 0 ? 18 : 0) - rows.length * 9; rows.forEach(([t, c, k], i) => { g.globalAlpha = k; lettered(g, t, Math.round(w / 2 - textWidth(t) / 2), y0 + i * 9, c || '#f4ecd8'); }); g.globalAlpha = 1; }
}
