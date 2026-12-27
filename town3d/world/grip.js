// The player's own two hands, and what's in them: drawings, all of it, as
// coarse as the world behind. There's no depth among them to fight over. They
// go down one after another, always in the one order: what's behind the arm (a
// shield's boards), the back of the hand, what it holds, and then the
// fingertips that come round that and the thumb. Everything they do is what
// the game's doing: hauling back, cutting, digging, guarding.
import * as THREE from 'three';
import { armOf } from './arms.js';
import { FAR, LONGS, STUFF, card, cube, draw, finely, madeOf, reach, small, smallOf, tintOf } from './flat.js';
import { kindOf } from './grid.js';
import { ITEMS } from '../../src/world/items.js';
import { bittenIcon, itemIcon } from '../../src/render/sprites.js';
import { faceTexels } from '../../src/render/textures.js';

// (The sheet they're drawn on: see art/hands.mjs.)
const W = 250, H = 240, HUB = [70, 80], ACROSS = 7, DOWN = 5, SLANT = [-45, 90, 15], CELL = { rest: 0, open: 1, grab: 2, point: 3, cup: 4, over: 5, back: 7, front: 18 }, HOLD = [-3.6, 7], SIT = [-9, 9], D = 0.75, FOV = 55, TAN = Math.tan((FOV * Math.PI) / 360);
const SKIN = new Set([0x93473a, 0xc07a56, 0xe6a87c, 0xf8cfa4, 0xfbdcc4]), SLEEVE = new Set([0xa83a40, 0x742634, 0xc8524a]);
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const VERT = 'varying vec2 vuv; void main() { vuv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const FRAG = `precision highp float; uniform sampler2D map; uniform vec3 tint, skin, cloth; uniform float red; varying vec2 vuv; vec3 lin(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
void main() { vec4 t = texture2D(map, vuv); if (t.a < .4) discard; vec3 c = t.rgb; if (t.a > .7 && t.a < .85) { c = min(c * skin, 1.0); c = vec3(c.r + (.886 - c.r) * red * .35, c.g * (1.0 - red * .42), c.b * (1.0 - red * .34)); } else if (t.a > .5 && t.a < .7) c = min(cloth * (dot(c, vec3(.3, .55, .15)) / .33), 1.0); gl_FragColor = vec4(lin(min(c * tint, 1.0)), 1.0); }`;
const PI = Math.PI, HALF = PI / 2;
const ease = (k) => k * k * (3 - 2 * k), out = (k) => 1 - (1 - k) ** 3, mix = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
// Where a hand is (the middle of the picture's 0, its height 1); how far
// what's in it leans to the left, and how far over away from you; and which
// way its edge looks (1, to the left).
const pose = (x, y, a, t = 0, m = 1) => ({ x, y, a, t, m });
const AT = {
  one: { rest: pose(0.44, -0.33, 0.2, 0.5), up: pose(0.5, -0.08, -0.7, -0.45), mid: pose(0.12, -0.12, 0.8, 0.75), end: pose(-0.22, -0.36, 1.9, 0.8), back: pose(-0.2, -0.16, 1.25, -0.3, -1), mid2: pose(0.12, -0.14, 0.15, 0.8, -1), end2: pose(0.54, -0.28, -1.35, 0.8, -1), guard: pose(0.2, -0.28, 1.0, 0.1) },
  chop: { rest: pose(0.44, -0.33, 0.18, 0.5), up: pose(0.46, -0.04, -0.55, -0.5), mid: pose(0.3, -0.1, 0.45, 0.6), end: pose(0.18, -0.34, 1.15, 1.0), guard: pose(0.2, -0.28, 1.0, 0.1) },
  two: { rest: pose(0.36, -0.26, 0.34, 0.55), up: pose(0.36, -0.02, -0.5, -0.45), mid: pose(0.12, -0.1, 0.65, 0.8), end: pose(-0.22, -0.3, 1.8, 0.8), back: pose(-0.18, -0.1, 1.15, -0.3, -1), mid2: pose(0.12, -0.12, 0.15, 0.8, -1), end2: pose(0.42, -0.26, -1.3, 0.8, -1), guard: pose(0.16, -0.24, 1.05, 0.1) },
  pole: { rest: pose(0.42, -0.4, 0.34, 0.62), up: pose(0.42, -0.42, 0.5, 0.85), mid: pose(0.24, -0.27, 0.5, 1.12), end: pose(0.18, -0.24, 0.5, 1.2), guard: pose(0.18, -0.24, 1.1, 0.1) },
  gun: { rest: pose(0.24, -0.38, 0.36, 0.75), up: pose(0.06, -0.34, 0.05, 0.82), guard: pose(0.2, -0.3, 0.8, 0.5) },
  bow: { rest: pose(-0.44, -0.27, -0.12, 0.2), up: pose(-0.07, -0.16, -0.5), guard: pose(-0.2, -0.25, -1, 0) },
  long: { rest: pose(0.42, -0.35, 0.2, 0.6), up: pose(0.44, -0.08, -0.3, -0.5), mid: pose(0.32, -0.14, 0.1, 0.5), end: pose(0.26, -0.3, 0.2, 0.95), guard: pose(0.3, -0.3, 0.3, 0.6) },
  torch: { rest: pose(0.46, -0.27, 0.08, 0.15), up: pose(0.5, -0.04, -0.5, -0.3), mid: pose(0.12, -0.12, 0.6, 0.6), end: pose(-0.18, -0.35, 1.6, 0.7), guard: pose(0.2, -0.27, 0.9, 0.1) },
  shield: { rest: pose(0.5, -0.36, -0.1), guard: pose(0.2, -0.17, 0.04) },
  thing: { rest: pose(0.42, -0.33, 0), up: pose(0.44, -0.18, -0.4), mid: pose(0.2, -0.18, 0.2), end: pose(0.12, -0.22, 0.3), guard: pose(0.2, -0.3, 0.3) },
};
const CHOPS = new Set(['axe', 'pick', 'shovel', 'hoe', 'hammer', 'mace', 'club', 'flail']), REACH = Object.fromEntries(Object.entries({ sword: 194, short: 138, dagger: 86, sabre: 168, great: 250, axe: 146, greataxe: 190, pick: 146, shovel: 186, hoe: 160, hammer: 112, stick: 96, bone: 84, maul: 176, mace: 146, flail: 100, club: 128, halberd: 240, staff: 200 }).map(([k, y]) => [k, reach(k, y)])), ALONG = { pole: 96, two: -44, gun: 66 };
// Where a point up a thing's shaft comes, from the fist, in dots.
const along = (d, a, t) => { const k = 1 / Math.max(0.42, 1 + (d * Math.sin(t)) / FAR), l = d * Math.cos(t) * k; return [-l * Math.sin(a), l * Math.cos(a)]; };
const spun = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];

export class Grip {
  constructor(o) { Object.assign(this, o); this.t = 0; this.scene = new THREE.Scene(); this.fill = new THREE.HemisphereLight(0xffffff, 0xb8a898, 2.2); this.key = new THREE.DirectionalLight(0xfff4e0, 1.5); this.key.position.set(-0.5, 0.8, 0.6); this.scene.add(this.fill, this.key); this.cards = new Map(); this.pics = new Map(); this.lag = [0, 0]; this.tint = new THREE.Color(1, 1, 1); this.skin = new THREE.Vector3(1, 1, 1); this.cloth = new THREE.Vector3(0.66, 0.23, 0.25); this.cut = 0; this.flip = 0; this.weary = 0; this.blow = 0; }
  async load() {
    const i = await load('grip.png'), w = i.width, h = i.height, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, w, h).data;
    // (What each dot is, skin or sleeve, goes with it as how solid it is.)
    const q = new Uint8Array(d.length); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = (y * w + x) * 4, b = ((h - 1 - y) * w + x) * 4, k = (d[a] << 16) | (d[a + 1] << 8) | d[a + 2]; q[b] = d[a]; q[b + 1] = d[a + 1]; q[b + 2] = d[a + 2]; q[b + 3] = d[a + 3] < 100 ? 0 : SKIN.has(k) ? 200 : SLEEVE.has(k) ? 150 : 255; }
    const t = (this.sheet = new THREE.DataTexture(q, w, h)); t.needsUpdate = true; this.two = [this.one(-1), this.one(1)]; return this;
  }
  mat(map) { return new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, depthFunc: THREE.AlwaysDepth, uniforms: { map: { value: map }, tint: { value: this.tint }, skin: { value: this.skin }, cloth: { value: this.cloth }, red: { value: 0 } } }); }
  one(side) {
    const plane = (w, h, x, y, map) => { const g = new THREE.PlaneGeometry(w, h); g.translate(x, y, 0); const m = new THREE.Mesh(g, this.mat(map)); m.frustumCulled = false; m.visible = false; this.scene.add(m); return m; }, hand = () => plane(W, H, W / 2 - HUB[0], HUB[1] - H / 2, this.sheet), slip = () => plane(1, 1, 0.5, 0.5, null);
    return { side, x: side * 0.45, y: -0.7, vx: 0, vy: 0, a: 0, t: 0, m: 1, under: slip(), back: hand(), card: slip(), thumb: hand(), item: null, name: undefined, way: null, point: null, until: 0, pose: 'rest', low: 0 };
  }
  // Which of the drawings a part of a hand is.
  cell(m, n) { m.visible = n !== null; if (n === null || m.userData.n === n) return; m.userData.n = n; const x = (n % ACROSS) / ACROSS, y = 1 - Math.floor(n / ACROSS) / DOWN, u = m.geometry.attributes.uv; u.setXY(0, x, y); u.setXY(1, x + 1 / ACROSS, y); u.setXY(2, x, y - 1 / DOWN); u.setXY(3, x + 1 / ACROSS, y - 1 / DOWN); u.needsUpdate = true; }
  // A drawing of a thing, kept for the next time it's held just so.
  slip(key, make) {
    let c = this.cards.get(key); if (c) { this.cards.delete(key); this.cards.set(key, c); return c; } const q = make(); if (!q) return null; const t = new THREE.DataTexture(q.d, q.w, q.h); t.needsUpdate = true; c = { t, w: q.w, h: q.h, x: q.x, y: q.y, tip: q.tip }; this.cards.set(key, c);
    if (this.cards.size > 160) { const [k, old] = this.cards.entries().next().value; old.t.dispose(); this.cards.delete(k); } return c;
  }
  // The game's picture of a thing, or the block it is, fit to be held.
  pic(key, bites = 0) {
    const id = `${key}|${bites}`; let p = this.pics.get(id); if (p !== undefined) return p; const it = ITEMS[key], f = it?.kind === 'block' && it.block !== undefined && kindOf(it.block).cube ? faceTexels(it.block, 0) : null; if (f?.top && f.front) p = cube(f.top, f.front); else { const c = bites ? bittenIcon(key, bites) : itemIcon(key); p = c ? finely({ w: c.width, h: c.height, d: c.getContext('2d').getImageData(0, 0, c.width, c.height).data }) : null; } this.pics.set(id, p); return p;
  }
  tone(key) { const id = `tone|${key}`; let c = this.pics.get(id); if (!c) { const q = itemIcon(key); c = tintOf({ d: q.getContext('2d').getImageData(0, 0, q.width, q.height).data }); this.pics.set(id, c); } return c; }
  // Takes hold of something else: the old thing goes down out of sight, the
  // new one comes up.
  take(h, key) {
    const flat = !!this.busy; if (h.name === key && (!key || h.flat === flat)) return; const it = ITEMS[key], long = key && !flat && LONGS.find(([r]) => r.test(key)), a = flat || !key ? null : long ? { model: `w_${long[1]}`, way: 'one' } : armOf(key) ?? armOf(it?.plain ?? it?.base); h.name = key; h.flat = flat; h.low = 1; h.item = key || null; h.form = a ? a.model.slice(2) : null; h.way = !key ? null : a ? (a.way === 'one' && CHOPS.has(h.form) ? 'chop' : a.way) : 'thing'; h.trail = null;
    if (a) { const [base, ...more] = key.split('+'), m = base.split('_')[0]; h.made = madeOf(STUFF[m] && !/^(leather|cloth|rope|red|pale)$/.test(m) ? (m === 'wood' ? 'wooden' : m) : 'iron', more.find((q) => q !== 'edge'), more.includes('edge')); h.kind = `${h.form}|${key}`; }
  }
  put(i, name, point, time) { const h = this.two[i]; h.pose = name; h.point = point; h.until = this.t + time; }
  free(i) { const h = this.two[i]; h.point = null; h.until = 0; }
  jolt(k) { this.blow = Math.min(1, this.blow + k); }
  wear(look) { const hex = (h) => { const n = parseInt((h || '#a83a40').slice(1, 7), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; }; const s = hex(look?.skin ?? '#e6a87c'); this.skin.set(s[0] / 0.86, s[1] / 0.62, s[2] / 0.46); this.cloth.set(...hex(look?.shirt)); }

  // What the game says the player's about, as two poses to be going to.
  plan(p, g) {
    const [L, R] = this.two, held = this.busy ? null : p.heldItem?.() ?? null, a = armOf(held), bow = a?.way === 'bow', main = bow ? L : R, other = bow ? R : L; this.main = main; const off = p.offhandItem?.() ?? p.equip?.shield ?? null; if (!this.busy) { this.take(main, held); this.take(other, bow || a?.way === 'two' || a?.way === 'pole' || a?.way === 'gun' ? null : off && armOf(off) ? off : null); }
    if (this.busy) return this.reach(L, R);
    const S = AT[main.way] ?? null, s = p.swing, ch = g.charging; this.both = a?.way === 'two' || a?.way === 'pole' || a?.way === 'gun'; let k = null, w = 0; // k: through the cut; w: how far hauled back
    if (s) { const f = clamp(s.t / Math.max(0.05, s.dur)); this.live = true; if (f < 0.5) w = 0.35 + 0.65 * ease(f * 2); else k = out((f - 0.5) * 2) * 0.62; } else if (this.live) { this.live = false; this.cut = 0.2; this.turned = !this.turned; } else if (ch) w = ease(clamp(0.25 + ch.t * 2.2)); if (this.cut > 0 && k === null && !s) k = 0.62 + 0.38 * (1 - this.cut / 0.2);
    // (Digging: the arm goes with the tool, a stroke to every knock of it.)
    const dig = g.mining && !s; if (dig) { const f = 1 - clamp(g.mining.hitT / 0.28); this.dig = 1; w = f < 0.55 ? ease(f / 0.55) * 0.75 : 0; if (f >= 0.55) k = ((f - 0.55) / 0.45) * 0.9; } else if (p.actionTimer > 0 && !s && !(this.cut > 0) && !p.bowDraw) { const f = 1 - p.actionTimer / (p.actionDur || 0.25), it = ITEMS[held]; if (it?.kind === 'food' || it?.kind === 'potion') this.eat = 0.55; else if (f < 0.35) w = ease(f / 0.35) * 0.6; else k = (f - 0.35) / 0.65; }
    const eat = this.eat > 0 ? Math.sin(clamp(this.eat / 0.55) * PI) : 0, block = p.blocking && !s; const T = [null, null], at = (h, P) => { T[h === L ? 0 : 1] = { ...P, x: h === L && !bow ? -P.x : P.x }; }, blend = (A, B, f) => ({ x: mix(A.x, B.x, f), y: mix(A.y, B.y, f), a: mix(A.a, B.a, f), t: mix(A.t, B.t, f), m: f < 0.5 ? A.m : B.m });
    if (S) {
      if (bow || main.way === 'gun') { const dr = p.bowDraw, f = dr ? ease(clamp(dr.t * 5)) : 0; at(main, blend(S.rest, S.up, f)); if (bow) { this.pull = dr ? dr.power : 0; if (dr) T[1] = { x: 0, y: 0, grab: true, string: true }; } }
      else { const other2 = this.turned && S.back, up = other2 ? S.back : S.up, mid = other2 ? S.mid2 : S.mid, end = other2 ? S.end2 : S.end; let P = S.rest; if (block && !(other.way === 'shield')) P = S.guard; else if (k !== null) P = k < 0.5 ? blend(up, mid, k * 2) : blend(mid, end, (k - 0.5) * 2); else if (w) P = blend(S.rest, up, w); if (dig && k !== null) P = blend(S.up, S.end, Math.min(1, k * 1.15)); if (eat) P = blend(P, pose(0.07, -0.3, 0.12), eat); at(main, P); main.fast = k !== null || w > 0 || block; }
    } else if (k !== null || w) { const h = this.turned ? 0 : 1; T[h] = k !== null ? { x: (h ? 1 : -1) * mix(0.3, 0.07, out(k)), y: mix(-0.3, -0.12, Math.sin(clamp(k * 1.1) * PI)), d: 0.1, fist: true } : { x: (h ? 1 : -1) * 0.44, y: -0.36, d: -0.1, fist: true }; if (block) T[1 - h] = { x: (h ? -1 : 1) * 0.16, y: -0.22, d: 0, fist: true }; }
    if (block && !S) { T[0] = { x: -0.15, y: -0.2, d: 0, fist: true }; T[1] = { x: 0.15, y: -0.22, d: 0, fist: true }; }
    if (other.way) { const O = AT[other.way] ?? AT.thing; let P = block && O.guard ? O.guard : O.rest; if (other.way !== 'shield' && other.way !== 'torch' && s && !block) P = blend(O.rest, O.up, 0.5); T[other === L ? 0 : 1] = other === L ? { ...P, x: -P.x, a: -P.a, m: -P.m } : P; }
    this.eating = this.eat > 0 && ITEMS[held]?.kind === 'food' ? this.eat : 0; this.cutting = k !== null && k > 0.06 && k < 0.85; this.eat = Math.max(0, (this.eat ?? 0) - this.dt); this.cut = Math.max(0, this.cut - this.dt); return T;
  }
  // Bent over something, or pointing at it: the right hand's where the
  // mouse is, with what it's picked up; the left's out of the way.
  reach(L, R) { const b = this.busy; this.both = false; this.main = R; const down = b.down ? 0.012 : 0, knock = b.hammer ? Math.abs(Math.sin(b.hammer * 18)) * 0.06 : 0; this.take(R, b.item); this.take(L, null); return [b.left ? { at: true, x: b.left[0] / this.rows - this.wide / 2 - 0.02, y: 0.5 - b.left[1] / this.rows - 0.06, name: 'grab' } : { x: -0.75, y: -0.8, fist: true }, { at: true, x: b.x / this.rows - this.wide / 2 + (b.item ? 0.02 : b.tip ? 0.05 : 0.035), y: 0.5 - b.y / this.rows - (b.item ? 0.09 : b.tip ? 0.2 : 0.165) + down - knock, name: b.hammer ? 'grab' : b.pose }]; }
  update(dt, me, W0, rows) {
    this.t += dt; this.dt = dt; this.rows = rows; this.wide = W0.camera.aspect; const g = W0.game, p = g.player, T = this.plan(p, g), wide = W0.camera.aspect, st = clamp((p.stamina ?? 1) / (p.maxStamina || 10)); this.weary += ((st < 0.45 ? (0.45 - st) * 2.2 : 0) - this.weary) * Math.min(1, dt * 3); this.blow = Math.max(0, this.blow - dt * 4); this.wear(p.look ?? p.rec?.look);
    this.lag[0] += (clamp(me.turn[0] * 0.09, -0.12, 0.12) - this.lag[0]) * Math.min(1, dt * 9); this.lag[1] += (clamp(me.turn[1] * -0.07, -0.1, 0.1) - this.lag[1]) * Math.min(1, dt * 9); const run = me.speed / 5, step = me.step * PI, gone = p.dead || p.sleeping || W0.fly ? 1 : p.rollT > 0 ? 0.4 : 0; this.gone = (this.gone ?? 1) + (gone - (this.gone ?? 1)) * Math.min(1, dt * 9);
    const near = Math.min(1, wide / 1.6), dots = 1 / rows; this.two.forEach((h, i) => {
      if (h.until && this.t > h.until) this.free(i); let P = T[i], stiff = h.fast ? 900 : 190, name = h.item ? 'hold' : 'rest'; if (this.busy) h.low = 0; const s = h.side, lead = this.main === h, O = this.two[1 - i]; if (P?.fist) { name = 'grab'; stiff = 900; } if (P?.grab) { name = 'grab'; stiff = 700; } if (P?.at) { name = h.item ? 'hold' : P.name; stiff = 1700; } if (P && !h.item && !P.fist && !P.grab && !P.at) P = null;
      // the other hand of two, on the shaft: wherever that's got to
      const shared = this.both && !lead && this.main.item; if (shared) { const M = this.main, q = along(ALONG[M.way] ?? 40, M.a, M.t); P = { x: M.gx * dots + q[0] * dots, y: M.gy * dots + q[1] * dots, a: M.a, t: 0, m: 1, shaft: true }; name = 'hold'; }
      if (P?.string && O.item) { const f = this.pull, q = [22 + 30 * f, -26 - 62 * f]; P = { ...P, x: (O.gx + q[0]) * dots + 0.03, y: (O.gy + q[1]) * dots, a: 0, t: 0, m: 1 }; P.x -= HOLD[0] * s * dots; P.y -= HOLD[1] * dots; name = 'hold'; stiff = 1500; }
      let x = P ? P.x * (Math.abs(P.x) > 0.3 ? near : 1) : s * 0.5 * near, y = P ? P.y : this.main?.item ? -0.53 : -0.47; const idle = !P?.at && !P?.fist && !P?.grab && !h.fast && !shared; if (idle) { x += Math.sin(step) * 0.016 * run; y += Math.sin(this.t * 1.7 + s) * 0.004 + Math.abs(Math.cos(step + (s > 0 ? 0 : HALF))) * 0.03 * run - 0.012 * run; } if (!shared && !P?.at) { x += this.lag[0]; y += this.lag[1] + clamp(me.fall * 0.012, -0.05, 0.07); }
      if (h.point && !h.item) { const q = W0.project(h.point); if (q) { name = h.pose; x = q[0] / rows - wide / 2; y = 0.5 - q[1] / rows; stiff = h.pose === 'grab' ? 420 : 260; } } h.low = Math.max(0, h.low - dt * 4.5); if (!shared) y -= ease(h.low) * 0.36 + this.gone * 0.5 + this.blow * 0.05;
      if (!shared) { const damp = 2 * Math.sqrt(stiff) * 0.86; let n = Math.max(1, Math.ceil(dt / 0.006)); const e = dt / n; for (; n > 0; n--) { h.vx += ((x - h.x) * stiff - h.vx * damp) * e; h.vy += ((y - h.y) * stiff - h.vy * damp) * e; h.x += h.vx * e; h.y += h.vy * e; } if (!Number.isFinite(h.x + h.y)) Object.assign(h, { x, y, vx: 0, vy: 0 }); }
      // (Knocked, or let fly with, it swings a little about the wrist.)
      const was = h.a; if (P && P.a !== undefined) { const k = shared ? 1 : Math.min(1, dt * (h.fast ? 40 : 11)); h.a += (P.a - h.a) * k; h.t += (P.t - h.t) * k; h.m = P.m; } else { h.a *= Math.max(0, 1 - dt * 11); h.t *= Math.max(0, 1 - dt * 11); } const lean = h.a + (shared || h.way === 'bow' ? 0 : clamp(h.vx * -0.06, -0.16, 0.16));
      // Everything set down in dots of the picture, so the drawing's never smeared.
      const shake = this.weary > 0.35 ? (this.weary - 0.3) * 3 : 0; let X = Math.round(h.x * rows + (Math.random() - 0.5) * shake), Y = Math.round(h.y * rows + (Math.random() - 0.5) * shake); const u = (2 * TAN * D) / rows, first = this.both ? (lead ? 0 : 1) : i * 10, front = this.both ? 12 + (lead ? 1 : 0) : first + 4;
      const held = name === 'hold' && (h.item || shared || P?.string), cup = held && h.way === 'thing', deg = clamp(Math.round((lean * s * 180) / PI / SLANT[2]) * SLANT[2], SLANT[0], SLANT[1]), n = (deg - SLANT[0]) / SLANT[2], turn = held && !cup ? (deg * s * PI) / 180 : 0, at = held ? spun(cup ? [SIT[0] * s, SIT[1]] : [HOLD[0] * s, HOLD[1]], turn).map(Math.round) : [0, 0];
      if (shared) { X = Math.round(P.x * rows) - at[0]; Y = Math.round(P.y * rows) - at[1]; h.x = X * dots; h.y = Y * dots; h.vx = h.vy = 0; } h.gx = X + at[0]; h.gy = Y + at[1];
      const lay = (m, X1, Y1, w, hh, order) => { m.position.set(X1 * u, Y1 * u, -D); m.scale.set(w * u, hh * u, u); m.renderOrder = order; };
      this.cell(h.back, held ? (cup ? CELL.cup : CELL.back + n) : CELL[name] ?? CELL.rest); this.cell(h.thumb, held ? (cup ? CELL.over : CELL.front + n) : null); lay(h.back, X, Y, s, 1, first + 1); lay(h.thumb, X, Y, s, 1, front); h.back.material.uniforms.red.value = h.thumb.material.uniforms.red.value = clamp(this.weary);
      const slip = (m, c, order) => { m.visible = !!c; if (!c) return; m.material.uniforms.map.value = c.t; lay(m, h.gx + c.x, h.gy + c.y, c.w, c.h, order); }; let c = null, b = null;
      if (h.item && held) { const qa = Math.round(lean / 0.05), qt = Math.round(h.t / 0.08), how = { a: qa * 0.05, t: qt * 0.08, m: h.m };
        if (cup) { const q = Math.round(lean / 0.12), bites = this.eating && lead ? 1 + Math.floor((1 - this.eating / 0.55) * 2.9) : 0; c = this.slip(`${h.item}|${q}|${bites}`, () => { const f = smallOf(h.item); if (f) return small(f, h.item, this.tone(h.item), { a: q * 0.12, bites }); const p = this.pic(h.item, bites); return p && card(p, { a: q * 0.12 }, 0.62); }); }
        else if (h.way === 'shield') { b = this.slip(`${h.kind}|${qa}`, () => draw(h.form, h.made, how)); c = this.slip(`bar|${qa}`, () => draw(h.form, h.made, { ...how, bar: true })); }
        else if (h.way === 'bow') { const dr = p.bowDraw, f = dr ? Math.round(this.pull * 6) / 6 : 0, k = O.gx === undefined || !dr ? null : [Math.round((Math.round(O.x * rows) + HOLD[0] * O.side - h.gx) / 2) * 2, Math.round((Math.round(O.y * rows) + HOLD[1] - h.gy) / 2) * 2]; c = this.slip(`${h.kind}|${qa}|${qt}|${h.m}|${f}|${k}`, () => draw(h.form, h.made, { ...how, pull: f, nock: k })); }
        else { const fast = h.fast && REACH[h.form] && Math.abs(lean - was) > 0.12 && this.cutting; const from = fast ? Math.round((lean - clamp((lean - was) * 2.2, -1.1, 1.1)) / 0.1) * 0.1 : null; c = this.slip(`${h.kind}|${qa}|${qt}|${h.m}|${from === null ? '' : from.toFixed(1)}`, () => draw(h.form, h.made, { ...how, from, reach: REACH[h.form], loaded: h.way === 'gun' && !p.reloadT })); } }
      slip(h.under, b, first); slip(h.card, c, this.both ? 6 : first + 2); h.tip = c?.tip ? [h.gx + c.tip[0], h.gy + c.tip[1]] : null;
    });
    this.burn();
  }
  // A torch burns: a flame drawn a dozen times a second, never twice alike.
  burn() {
    const h = this.two.find((q) => q.way === 'torch' && q.tip && q.card.visible), N = 26, HI = 40; if (!h) { if (this.fire) this.fire.visible = false; return; } if (!this.fire) { const t = new THREE.DataTexture(new Uint8Array(N * HI * 4), N, HI), g = new THREE.PlaneGeometry(N, HI); g.translate(0, HI / 2 - 9, 0); this.fire = new THREE.Mesh(g, this.mat(t)); this.fire.material.uniforms.tint = { value: new THREE.Color(1, 1, 1) }; this.fire.frustumCulled = false; this.fire.userData.t = t; this.scene.add(this.fire); }
    const f = this.fire, k = (2 * TAN * D) / this.rows; f.visible = true; f.position.set(Math.round(h.tip[0]) * k, Math.round(h.tip[1]) * k, -D); f.scale.setScalar(k); f.renderOrder = h.card.renderOrder + 0.5; f.rotation.z = clamp(h.vx * -0.25, -0.7, 0.7); const tick = Math.floor(this.t * 12); if (tick === f.userData.tick) return; f.userData.tick = tick; const d = f.userData.t.image.data, n = (x, y) => { const i = Math.floor(x), j = Math.floor(y), r = (a, b) => { const q = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return q - Math.floor(q); }, fx = ease(x - i), fy = ease(y - j); return mix(mix(r(i, j), r(i + 1, j), fx), mix(r(i, j + 1), r(i + 1, j + 1), fx), fy); }, C = [[255, 250, 214], [255, 214, 96], [255, 150, 44], [214, 72, 32]]; d.fill(0);
    for (let y = 0; y < HI; y++) for (let x = 0; x < N; x++) { const q = y / HI, sway = (n(3.1, y * 0.09 - tick * 0.32) - 0.5) * 12 * q, w = 9.5 * Math.sin(Math.min(1, q * 1.5 + 0.28) * Math.PI * 0.5) * (1 - q) ** 0.75, e = Math.abs(x - N / 2 + 0.5 - sway) / Math.max(0.5, w) + (n(x * 0.24, y * 0.17 - tick * 0.62) - 0.42) * 0.95 * (0.35 + q); if (e > 1) continue; const c = C[e < 0.34 - q * 0.3 ? 0 : e < 0.6 - q * 0.25 ? 1 : e < 0.86 ? 2 : 3]; d.set([...c, 255], (y * N + x) * 4); } f.userData.t.needsUpdate = true;
  }
  // A picture of its own among the hands: `X`, `Y` dots from the middle of
  // the view, by its lower left corner. (`tint`: a light of its own.)
  picture(map, tint = null) { const g = new THREE.PlaneGeometry(1, 1); g.translate(0.5, 0.5, 0); const m = new THREE.Mesh(g, this.mat(map)); if (tint) m.material.uniforms.tint = { value: tint }; m.frustumCulled = false; this.scene.add(m); return m; }
  set(m, X, Y, w, h, order) { const u = (2 * TAN * D) / this.rows; m.position.set(X * u, Y * u, -D); m.scale.set(w * u, h * u, u); m.renderOrder = order; }
  light(sun, sky, tint) { this.tint.setRGB(tint.r, tint.g, tint.b); /* (The things laid out before you when you bend to them, in the same light: never so dark they can't be told apart.) */ this.fill.color.setRGB(Math.max(0.62, tint.r), Math.max(0.6, tint.g), Math.max(0.62, tint.b)); this.key.color.copy(this.fill.color); }
}
