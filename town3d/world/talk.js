// Talking with somebody: you turn to them, and what they say comes in the air
// beside them, letter by letter, as they say it; what you could say back is
// there under it, for your hand to point at. The game's own talk is what goes
// on underneath: only the look of it's different.
import * as THREE from 'three';
import { folded, lettered } from './deeds.js';
import { drawText, textWidth } from '../../src/render/font.js';
import { CHAR_H, CHAR_W } from '../../src/config.js';
import { FX_COLORS, parseFx } from '../../src/ui/textfx.js';
import { repLevel } from '../../src/sim/sim.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = (k) => k * k * (3 - 2 * k), v = new THREE.Vector3();
const ADV = textWidth('ab') - textWidth('a');
const TALKS = new Set(['dialogue', 'question', 'halt']);

export class Talk {
  constructor(W) { this.W = W; this.view = null; this.k = 0; this.rows = []; this.over = null; this.t = 0; }
  get window() { const w = this.W.ui.top(); return w && w.modal && TALKS.has(w.kind) && w.state !== 'closing' ? w : null; }
  who(w) { const g = this.W.game; if (w.npc) return w.npc; if (w.guard) return w.guard; const n = w.spec?.who; return n ? (g.npcs ?? []).find((q) => q.name === n && Math.hypot(q.x - g.player.x, q.z - g.player.z) < 14) ?? null : null; }
  update(dt) {
    const W = this.W, w = this.window; if (w !== this.view) { this.view = w; this.rows = []; this.over = null; this.t = 0; if (w) { W.input.mouse.x = 470; W.input.mouse.y = 190; this.last = this.who(w); } } this.t += dt; this.k = clamp(this.k + (w ? dt * 2.8 : -dt * 3.6)); if (!w) return; const p = this.last, m = p && W.crowd.all.get(p);
    if (w.kind === 'dialogue' && w.queue === null) w.say([w.opening(W.game)]);
    if (m) { this.head = this.head?.set(m.x, m.y + (m.high ?? 1.7) * 0.86, m.z) ?? new THREE.Vector3(m.x, m.y + (m.high ?? 1.7) * 0.86, m.z); }
    const h = W.hands; h.busy = { x: W.spread.px, y: W.spread.py, item: null, pose: 'point', hammer: 0, down: W.input.mouse.down, tip: true, left: null };
  }
  camera(cam) {
    if (this.k <= 0 || !this.head) return; const W = this.W, k = ease(this.k), H = this.head, dx = H.x - cam.position.x, dz = H.z - cam.position.z, far = Math.max(0.6, Math.hypot(dx, dz)), fov = clamp((2 * Math.atan(0.62 / far) * 180) / Math.PI, 26, 60), wide = Math.atan(Math.tan((fov * Math.PI) / 360) * cam.aspect); this.fov = (this.fov ?? fov) + (fov - (this.fov ?? fov)) * 0.1;
    // (Them on the left, the words on the right.)
    const yaw = Math.atan2(-dx, -dz) - wide * 0.46, pitch = Math.atan2(H.y - 0.1 - cam.position.y, far); if (this.view) { let d = yaw - W.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); W.yaw += d * 0.14; W.pitch += (pitch - W.pitch) * 0.14; } const f = 72 + (this.fov - 72) * k; if (Math.abs(cam.fov - f) > 0.02) { cam.fov = f; cam.updateProjectionMatrix(); }
  }
  // What's said, and what can be said to it, out of whichever window it is.
  read() {
    const W = this.W, w = this.view, g = W.game; if (w.kind === 'dialogue') { const said = w.read || parseFx(w.line || '...'), n = w.npc, L = { name: n.name, title: n.title ?? '', text: said.text || '...', fx: said.fx, at: Math.floor(w.chars), more: !!(w.queue && w.queue.length), tabs: [], opts: [] }; const opts = w.options(g); w.opts = opts; if (!w.choices) L.tabs = w.cats(w.allOptions(g)).map((c) => ({ label: c.label, on: c.id === w.cat, pick: () => { w.cat = c.id; w.page = 0; W.ui.audio?.play('select'); } })); L.opts = opts.map((o) => ({ label: o.label, color: o.id === 'rude' ? '#ffb080' : o.id === 'back' ? '#b8b0a8' : '#f4ecd8', pick: () => w.choose(o, g) })); if (w.pages > 1) L.opts.push({ label: 'Something else...', color: '#a8d0e0', pick: () => w.choose({ id: 'more' }, g) }); if (w.bye) L.opts.push({ label: w.bye.label, color: '#b8b0a8', pick: () => w.choose(w.bye, g) }); if (n.rec && g.sim?.opinion) { const l = repLevel(g.sim.opinion(n)); L.feel = [l.label, l.color]; } return L; }
    // (The others say it all at once, and are asked what's on them.)
    w.hits = []; w.grid.clear?.(); w.draw(w.grid, g); const G = w.grid, row = (y, x0 = 0, x1 = w.w) => { let t = ''; for (let x = x0; x < x1; x++) t += G.ch?.[y * w.w + x] || ' '; return t; }; const first = Math.min(...w.hits.map((q) => q.y), w.h - 1); let text = ''; for (let y = 2; y < first; y++) text += ` ${row(y, 1, w.w - 1).trim()}`; const p = this.last; return { name: p?.name ?? w.spec?.who ?? '', title: p?.title ?? '', text: text.replace(/\s+/g, ' ').trim().replace(/^"|"$/g, ''), fx: null, at: Math.floor(this.t * 60), tabs: [], opts: w.hits.map((q) => ({ label: row(q.y, q.x, q.x + q.w).trim().replace(/^\[\d\] /, ''), color: '#f4ecd8', pick: () => q.fn({ button: 0 }, g) })) };
  }
  button(b, down) {
    if (!this.view) return false; if (!down) return true; const o = this.over; if (o) { o.pick(); return true; } const w = this.view; if (w.kind === 'dialogue') { const n = (w.read || parseFx(w.line)).text.length; if (w.chars < n) w.chars = n; else if (w.queue && w.queue.length) w.next(); } return true;
  }
  draw(g, w, h) {
    if (!this.view || this.k < 0.35) return; const W = this.W, L = this.read(); if (!this.view) return; const x = Math.round(w * 0.47), wide = w - x - 14, cols = Math.floor(wide / 6), back = (X, Y, a, b, c) => { g.fillStyle = c; g.fillRect(X, Y, a, b); g.fillRect(X - 1, Y + 1, a + 2, b - 2); }; let y = 26; g.globalAlpha = clamp((this.k - 0.35) * 2.5);
    const nw = textWidth(L.name); lettered(g, L.name, x, y, '#f8d880'); if (L.title) lettered(g, L.title, x + nw + 7, y, '#c8bcb0'); if (L.feel) lettered(g, L.feel[0], x + nw + 14 + (L.title ? textWidth(L.title) : 0), y, L.feel[1]); y += 14;
    // Their words: as they come, on a breath of shadow.
    const said = folded(L.text, cols), high = Math.max(2, said.length) * 11 + 9; back(x - 6, y - 4, wide + 10, high, '#1c1214'); let n = 0; const time = W.clock, all = L.at >= L.text.length; for (const l of said) { let X = x; for (let i = 0; i < l.length; i++, n++) { if (n >= L.at) break; const fx = L.fx?.[n] ?? 0, m = fx & 3, c = FX_COLORS[(fx >> 2) & 7] ?? '#fff6e4', ox = m === 1 ? Math.round((Math.random() - 0.5) * 2) : 0, oy = m === 1 ? Math.round((Math.random() - 0.5) * 2) : m === 2 ? Math.round(Math.random()) : m === 3 ? Math.round(Math.sin(time * 7 + n * 0.7) * 1.6) : 0; drawText(g, l[i], X + ox + 1, y + oy + 1, '#180c10'); drawText(g, l[i], X + ox, y + oy, c); X += ADV; } n++; y += 11; } if (said.length < 2) y += 11 * (2 - said.length); if (L.more && all && Math.floor(time * 2.5) % 2) drawText(g, '...', x + wide - 10, y - 9, '#f8d880');
    // And yours. The kinds of thing first, if there are kinds.
    y += 9; this.rows = []; const mx = W.spread.px, my = W.spread.py; let X = x; for (const t of L.tabs) { const a = textWidth(t.label); if (X + a > x + wide) { X = x; y += 13; } this.rows.push({ x: X - 3, y: y - 3, w: a + 6, h: 12, ...t, tab: true, tx: X, ty: y, text: [t.label] }); X += a + 11; } if (L.tabs.length) y += 16; for (const o of L.opts) { const T = folded(o.label, cols - 2); this.rows.push({ x: x - 5, y: y - 2, w: wide + 8, h: T.length * 10 + 3, ...o, tx: x + 4, ty: y, text: T }); y += T.length * 10 + 4; }
    this.over = null; for (const r of this.rows) if (mx >= r.x && mx < r.x + r.w && my >= r.y && my < r.y + r.h) this.over = r; for (const r of this.rows) { const hot = this.over === r; if (r.tab) { back(r.x, r.y, r.w, r.h, r.on ? '#8a5a32' : hot ? '#5a3c28' : '#33211c'); if (r.on) { g.fillStyle = '#d8a860'; g.fillRect(r.x, r.y + r.h - 1, r.w, 1); } } else back(r.x, r.y, r.w, r.h, hot ? '#6e4628' : '#1c1214'); r.text.forEach((t, i) => { drawText(g, t, r.tx + 1, r.ty + i * 10 + 1, '#180c10'); drawText(g, t, r.tx, r.ty + i * 10, hot || r.on ? '#fff2c8' : r.color ?? '#d8ccb8'); }); } g.globalAlpha = 1;
  }
}

// Words that go with what's in your hands' reach: behind the hand, not over it.
export class Sheet {
  constructor(W) { this.W = W; this.z = 1.3; this.m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ alphaTest: 0.3, depthFunc: THREE.AlwaysDepth })); this.m.renderOrder = 0.95; this.m.position.z = -this.z; this.m.frustumCulled = false; this.m.visible = false; W.hands.scene.add(this.m); }
  // Somewhere to draw this frame's, all clear.
  open(w, h) { if (!this.c || this.c.width !== w || this.c.height !== h) { this.t?.dispose(); const c = (this.c = document.createElement('canvas')); c.width = w; c.height = h; this.g = c.getContext('2d'); this.t = new THREE.CanvasTexture(c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.magFilter = this.t.minFilter = THREE.NearestFilter; this.t.generateMipmaps = false; this.m.material.map = this.t; this.m.material.needsUpdate = true; const a = 2 * Math.tan((55 * Math.PI) / 360) * this.z; this.m.scale.set((a * w) / h, a, 1); } this.g.clearRect(0, 0, w, h); this.t.needsUpdate = true; return this.g; }
}

// Whatever's not been set out in the world yet's on a board, held up: wood
// round it, one hand to it and the other to point.
export class Board {
  constructor(W) { this.W = W; const c = (this.c = document.createElement('canvas')); c.width = 512; c.height = 288; this.g = c.getContext('2d'); this.t = new THREE.CanvasTexture(c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.magFilter = this.t.minFilter = THREE.NearestFilter; this.t.generateMipmaps = false; const z = 1.35, h = 2 * Math.tan((55 * Math.PI) / 360) * z; this.m = new THREE.Mesh(new THREE.PlaneGeometry((h * 512) / 288, h), new THREE.MeshBasicMaterial({ map: this.t, alphaTest: 0.35 })); this.m.position.z = -z; this.high = h; this.z = z; this.m.visible = false; this.m.frustumCulled = false; W.hands.scene.add(this.m); this.k = 0; }
  get window() { const w = this.W.ui.top(); return w && w.modal && w.state !== 'closing' && !this.W.busy ? w : null; }
  update(dt) {
    const W = this.W, w = this.window; this.k = clamp(this.k + (w ? dt * 5 : -dt * 7)); this.on = !!w; this.m.visible = this.k > 0.01; this.m.position.y = -(1 - ease(this.k)) * this.high; if (!w) { if (this.held) { this.held = false; if (!W.busy) W.hands.busy = null; } return; } this.held = true;
    const H = W.rows, ox = (Math.round(H * W.camera.aspect) - 512) / 2, oy = (H - 288) / 2, x = w.x * CHAR_W, y = w.y * CHAR_H; W.hands.busy = { x: W.spread.px, y: W.spread.py, item: W.ui.cursorStack?.item ?? null, pose: 'point', hammer: 0, down: W.input.mouse.down, tip: true, left: [ox + x - 4, oy + y + w.h * CHAR_H * 0.6] };
  }
  paint(ui, game) { const g = this.g, w = ui.top(); g.clearRect(0, 0, 512, 288); if (w && w.modal) { const x = w.x * CHAR_W - 5, y = w.y * CHAR_H - 5, a = w.w * CHAR_W + 10, b = w.h * CHAR_H + 10, r = (X, Y, A, B, c) => { g.fillStyle = c; g.fillRect(X, Y, A, B); }; r(x, y, a, b, '#2a180f'); r(x + 1, y + 1, a - 2, b - 2, '#7a4e2c'); r(x + 1, y + 1, a - 2, 1, '#b07a48'); r(x + 1, y + b - 3, a - 2, 2, '#4e2e1a'); for (let i = 0; i < a - 8; i += 7) { r(x + 4 + i, y + 2 + (i % 3), 5, 1, '#8e5e36'); r(x + 3 + i, y + b - 4 - (i % 2), 4, 1, '#5e3a20'); } r(x + 4, y + 4, a - 8, b - 8, '#1a100c'); for (const [i, j] of [[2, 2], [a - 5, 2], [2, b - 5], [a - 5, b - 5]]) { r(x + i, y + j, 3, 3, '#1a100c'); r(x + i, y + j, 2, 2, '#d8a840'); } } ui.render(g, game, 60); this.t.needsUpdate = true; }
}
