// The player's own two hands, and what's in them. The hands are drawings, two
// flat pictures as coarse as the world behind; what they hold is the thing
// itself, passed between the drawn fingers and the drawn thumb. Everything
// they do is what the game's doing: hauling back, cutting, digging, guarding.
import * as THREE from 'three';
import { arm, armOf } from './arms.js';
import { ITEMS } from '../../src/world/items.js';

const W = 112, H = 186, PALM = [44, 62], POSES = ['rest', 'open', 'grab', 'hold', 'thumb', 'point'], D = 0.75, FOV = 55, TAN = Math.tan((FOV * Math.PI) / 360);
const SKIN = new Set([0x93473a, 0xc07a56, 0xe6a87c, 0xf8cfa4, 0xfbdcc4]), SLEEVE = new Set([0xa83a40, 0x742634, 0xc8524a]);
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const VERT = 'varying vec2 vuv; void main() { vuv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const FRAG = `precision highp float; uniform sampler2D map; uniform vec3 tint, skin, cloth; uniform float red; varying vec2 vuv; vec3 lin(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
void main() { vec4 t = texture2D(map, vuv); if (t.a < .4) discard; vec3 c = t.rgb; if (t.a > .7 && t.a < .85) { c = min(c * skin, 1.0); c = vec3(c.r + (.886 - c.r) * red * .35, c.g * (1.0 - red * .42), c.b * (1.0 - red * .34)); } else if (t.a > .5 && t.a < .7) c = min(cloth * (dot(c, vec3(.3, .55, .15)) / .33), 1.0); gl_FragColor = vec4(lin(min(c * tint, 1.0)), 1.0); }`;
const E = new THREE.Euler(), rot = (x, y, z) => new THREE.Quaternion().setFromEuler(E.set(x, y, z, 'ZXY')), Q = new THREE.Quaternion(), v = new THREE.Vector3(), PI = Math.PI, HALF = PI / 2;
const ease = (k) => k * k * (3 - 2 * k), out = (k) => 1 - (1 - k) ** 3, mix = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const pose = (x, y, r, d = 0) => ({ x, y, q: rot(...r), d });
// Where a hand is (the middle of the picture's 0, its height 1), how what's
// in it stands (leaning back or away, turned about itself, to the side), and
// how far off.
const AT = {
  one: { rest: pose(0.46, -0.37, [-0.5, -2.2, 0.16]), up: pose(0.5, -0.06, [0.55, -HALF, -0.75]), mid: pose(0.1, -0.12, [-1.05, -HALF, 0.75], 0.1), end: pose(-0.24, -0.4, [-1.15, -HALF, 1.95]), back: pose(-0.22, -0.16, [0.3, HALF, 1.15]), mid2: pose(0.12, -0.14, [-1.05, HALF, 0.1], 0.1), end2: pose(0.56, -0.3, [-1.1, HALF, -1.5]), guard: pose(0.2, -0.3, [-0.12, -HALF, 1.0]) },
  chop: { rest: pose(0.44, -0.37, [-0.45, PI + 0.5, 0.14]), up: pose(0.36, -0.02, [0.8, PI, -0.12]), mid: pose(0.24, -0.1, [-0.7, PI, 0.06], 0.08), end: pose(0.13, -0.4, [-1.7, PI, 0.16], 0.05), guard: pose(0.2, -0.3, [-0.12, -HALF, 1.0]) },
  two: { rest: pose(0.34, -0.36, [-0.55, -2.1, 0.32]), up: pose(0.36, 0, [0.7, -HALF, -0.55]), mid: pose(0.1, -0.12, [-1.05, -HALF, 0.6], 0.12), end: pose(-0.26, -0.36, [-1.15, -HALF, 1.9]), back: pose(-0.2, -0.1, [0.4, HALF, 1.1]), mid2: pose(0.1, -0.14, [-1.05, HALF, 0.1], 0.12), end2: pose(0.44, -0.3, [-1.1, HALF, -1.5]), guard: pose(0.16, -0.28, [-0.12, -HALF, 1.05]) },
  pole: { rest: pose(0.4, -0.36, [-0.75, -2.2, 0.3]), up: pose(0.34, -0.3, [-1.3, -HALF, 0.22], -0.2), mid: pose(0.16, -0.2, [-1.46, -HALF, 0.1], 0.3), end: pose(0.14, -0.2, [-1.46, -HALF, 0.1], 0.34), guard: pose(0.16, -0.26, [-0.2, -HALF, 1.1]) },
  gun: { rest: pose(0.3, -0.38, [-1.2, PI, 0.2]), up: pose(0.12, -0.27, [-1.5, PI, 0.05]), guard: pose(0.2, -0.32, [-1, PI, 0.6]) },
  bow: { rest: pose(-0.42, -0.36, [-0.25, PI + 0.3, -0.5]), up: pose(-0.13, -0.13, [0.04, PI + 0.2, -0.42], 0.1), guard: pose(-0.2, -0.3, [0, PI, -0.9]) },
  long: { rest: pose(0.4, -0.38, [-0.75, PI, 0.05]), up: pose(0.42, -0.1, [0.7, PI, -0.1]), mid: pose(0.3, -0.16, [-0.6, PI, 0]), end: pose(0.24, -0.34, [-1.25, PI, 0]), guard: pose(0.3, -0.34, [-0.7, PI, 0]) },
  torch: { rest: pose(0.46, -0.3, [-0.2, PI, 0.05]), up: pose(0.5, -0.05, [0.4, PI, -0.5]), mid: pose(0.1, -0.12, [-0.9, PI, 0.6]), end: pose(-0.2, -0.38, [-1.1, PI, 1.7]), guard: pose(0.2, -0.3, [-0.1, PI, 0.9]) },
  shield: { rest: pose(0.5, -0.42, [-0.1, 0, 0]), guard: pose(0.17, -0.16, [0, 0, 0], 0.02) },
  thing: { rest: pose(0.42, -0.36, [0, 0, 0]), up: pose(0.42, -0.2, [0.2, 0, -0.3]), mid: pose(0.2, -0.2, [-0.3, 0, 0.2], 0.12), end: pose(0.12, -0.24, [-0.4, 0, 0.3], 0.18), guard: pose(0.2, -0.32, [0, 0, 0.3]) },
};
const CHOPS = new Set(['w_axe', 'w_pick', 'w_shovel', 'w_hoe', 'w_hammer', 'w_mace', 'w_club', 'w_flail', 'w_maul', 'w_greataxe']), LONG = { one: 0.86, two: 0.72, pole: 0.72, bow: 0.62, gun: 0.8, long: 0.62, shield: 0.62, torch: 0.9 };

export class Grip {
  constructor(o) { Object.assign(this, o); this.t = 0; this.scene = new THREE.Scene(); this.key = new THREE.DirectionalLight(0xffffff, 2); this.key.position.set(-0.6, 1, 0.8); this.all = new THREE.HemisphereLight(0xffffff, 0x807088, 1); this.scene.add(this.key, this.key.target, this.all); this.lag = [0, 0]; this.tint = new THREE.Color(1, 1, 1); this.skin = new THREE.Vector3(1, 1, 1); this.cloth = new THREE.Vector3(0.66, 0.23, 0.25); this.cut = 0; this.flip = 0; this.weary = 0; this.blow = 0; }
  async load() {
    const i = await load('hands.png'), c = document.createElement('canvas'); c.width = i.width; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, i.width, H).data;
    // (What each dot is, skin or sleeve, goes with it as how solid it is.)
    const q = new Uint8Array(d.length); for (let y = 0; y < H; y++) for (let x = 0; x < i.width; x++) { const a = (y * i.width + x) * 4, b = ((H - 1 - y) * i.width + x) * 4, h = (d[a] << 16) | (d[a + 1] << 8) | d[a + 2]; q[b] = d[a]; q[b + 1] = d[a + 1]; q[b + 2] = d[a + 2]; q[b + 3] = d[a + 3] < 100 ? 0 : SKIN.has(h) ? 200 : SLEEVE.has(h) ? 150 : 255; }
    const t = (this.sheet = new THREE.DataTexture(q, i.width, H)); t.needsUpdate = true; this.two = [this.one(-1), this.one(1)]; return this;
  }
  one(side) {
    const mat = () => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, uniforms: { map: { value: this.sheet }, tint: { value: this.tint }, skin: { value: this.skin }, cloth: { value: this.cloth }, red: { value: 0 } } });
    const plane = () => { const g = new THREE.PlaneGeometry(W, H); g.translate(W / 2 - PALM[0], PALM[1] - H / 2, 0); const m = new THREE.Mesh(g, mat()); m.frustumCulled = false; this.scene.add(m); return m; };
    const h = { side, x: side * 0.45, y: -0.7, vx: 0, vy: 0, d: 0, q: new THREE.Quaternion(), tilt: 0, back: plane(), thumb: plane(), item: null, name: undefined, way: null, point: null, until: 0, pose: 'rest', low: 0 }; this.show(h, 'rest'); return h;
  }
  show(h, name) { if (h.shown === name) return; h.shown = name; const n = name === 'hold' ? ['hold', 'thumb'] : [name]; [h.back, h.thumb].forEach((m, i) => { m.visible = !!n[i]; if (!n[i]) return; const a = POSES.indexOf(n[i]) / 6, u = m.geometry.attributes.uv; u.setXY(0, a, 1); u.setXY(1, a + 1 / 6, 1); u.setXY(2, a, 0); u.setXY(3, a + 1 / 6, 0); u.needsUpdate = true; }); }
  // Takes hold of something else: the old thing goes down out of sight, the
  // new one comes up.
  take(h, key) {
    const flat = !!this.busy; if (h.name === key && (!key || h.flat === flat)) { if (h.wants && this.build(h, key)) h.wants = false; return; } h.name = key; h.flat = flat; h.low = 1; h.wants = !this.build(h, key);
  }
  build(h, key) {
    if (h.item) { h.item.removeFromParent(); h.item = null; } h.way = null; if (!key) return true; const a = this.busy ? null : armOf(key), m = a ? arm(key) : this.crowd.item(key); if (!m) return !a; const g = new THREE.Group(); g.add(m); m.traverse((q) => { q.frustumCulled = false; q.castShadow = false; });
    h.way = a ? (a.way === 'one' && CHOPS.has(a.model) ? 'chop' : a.way) : 'thing'; h.chops = a && CHOPS.has(a.model); if (a) m.scale.setScalar(LONG[a.way] ?? 0.85); else { const it = ITEMS[key], block = it?.kind === 'block' && m.geometry.attributes.position.count === 24, s = block ? 0.115 : 0.2; m.scale.setScalar(s); m.position.set(-s / 2, block ? -s * 0.2 : -s * 0.3, 0); if (block) { g.rotation.set(0.35, 0.6, 0); const o = new THREE.Group(); o.add(g); h.item = o; } }
    h.item ??= g; this.scene.add(h.item); this.px.adopt(h.item); return true;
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
    const eat = this.eat > 0 ? Math.sin(clamp(this.eat / 0.55) * PI) : 0, block = p.blocking && !s; const T = [null, null], at = (h, P) => { T[h === L ? 0 : 1] = { ...P, x: h === L && !bow ? -P.x : P.x }; }, blend = (A, B, f) => ({ x: mix(A.x, B.x, f), y: mix(A.y, B.y, f), d: mix(A.d, B.d, f), q: A.q.clone().slerp(B.q, f) });
    if (S) {
      if (bow || main.way === 'gun') { const dr = p.bowDraw, f = dr ? ease(clamp(dr.t * 5)) : 0; at(main, blend(S.rest, S.up, f)); if (bow) { this.pull = dr ? dr.power : 0; if (dr) T[1] = { x: 0, y: 0, d: 0, grab: true, string: true }; } }
      else { const other2 = this.turned && S.back, up = other2 ? S.back : S.up, mid = other2 ? S.mid2 : S.mid, end = other2 ? S.end2 : S.end; let P = S.rest; if (block && !(other.way === 'shield')) P = S.guard; else if (k !== null) P = k < 0.5 ? blend(up, mid, k * 2) : blend(mid, end, (k - 0.5) * 2); else if (w) P = blend(S.rest, up, w); if (dig && k !== null) P = blend(S.up, S.end, Math.min(1, k * 1.15)); if (eat) P = blend(P, pose(0.06, -0.4, [0.5, 0, 0.3], -0.2), eat); at(main, P); main.fast = k !== null || w > 0 || block; }
    } else if (k !== null || w) { const h = this.turned ? 0 : 1; T[h] = k !== null ? { x: (h ? 1 : -1) * mix(0.3, 0.07, out(k)), y: mix(-0.3, -0.12, Math.sin(clamp(k * 1.1) * PI)), d: 0.1, fist: true } : { x: (h ? 1 : -1) * 0.44, y: -0.36, d: -0.1, fist: true }; if (block) T[1 - h] = { x: (h ? -1 : 1) * 0.16, y: -0.22, d: 0, fist: true }; }
    if (block && !S) { T[0] = { x: -0.15, y: -0.2, d: 0, fist: true }; T[1] = { x: 0.15, y: -0.22, d: 0, fist: true }; }
    if (other.way) { const O = AT[other.way] ?? AT.thing; let P = block && O.guard ? O.guard : O.rest; if (other.way !== 'shield' && other.way !== 'torch' && s && !block) P = blend(O.rest, O.up, 0.5); T[other === L ? 0 : 1] = { x: other === L ? -P.x : P.x, y: P.y, d: P.d, q: other === L ? Q.copy(P.q).set(P.q.x, -P.q.y, -P.q.z, P.q.w).clone() : P.q }; if (other === L && other.way === 'shield') T[0].q = P === O.guard ? rot(0.05, 0.1, 0.06) : rot(-0.12, 0.45, 0.16); }
    this.eat = Math.max(0, (this.eat ?? 0) - this.dt); this.cut = Math.max(0, this.cut - this.dt); return T;
  }
  // Bent over something, or pointing at it: the right hand's where the
  // mouse is, with what it's picked up; the left's out of the way.
  reach(L, R) { const b = this.busy; this.both = false; this.main = R; const down = b.down ? 0.012 : 0, knock = b.hammer ? Math.abs(Math.sin(b.hammer * 18)) * 0.06 : 0; this.take(R, b.item); this.take(L, null); return [b.left ? { at: true, x: b.left[0] / this.rows - this.wide / 2 - 0.02, y: 0.5 - b.left[1] / this.rows - 0.06, d: 0, name: 'grab', q: rot(0, 0, 0) } : { x: -0.75, y: -0.8, d: 0, fist: true }, { at: true, x: b.x / this.rows - this.wide / 2 + (b.item ? 0.02 : b.tip ? 0.05 : 0.035), y: 0.5 - b.y / this.rows - (b.item ? 0.09 : b.tip ? 0.2 : 0.165) + down - knock, d: 0, name: b.hammer ? 'grab' : b.pose, q: rot(0, 0, 0) }]; }
  update(dt, me, W0, rows) {
    this.t += dt; this.dt = dt; this.rows = rows; this.wide = W0.camera.aspect; const g = W0.game, p = g.player, T = this.plan(p, g), wide = W0.camera.aspect, st = clamp((p.stamina ?? 1) / (p.maxStamina || 10)); this.weary += ((st < 0.45 ? (0.45 - st) * 2.2 : 0) - this.weary) * Math.min(1, dt * 3); this.blow = Math.max(0, this.blow - dt * 4); this.wear(p.look ?? p.rec?.look);
    this.lag[0] += (clamp(me.turn[0] * 0.09, -0.12, 0.12) - this.lag[0]) * Math.min(1, dt * 9); this.lag[1] += (clamp(me.turn[1] * -0.07, -0.1, 0.1) - this.lag[1]) * Math.min(1, dt * 9); const run = me.speed / 5, step = me.step * PI, gone = p.dead || p.sleeping || W0.fly ? 1 : p.rollT > 0 ? 0.4 : 0; this.gone = (this.gone ?? 1) + (gone - (this.gone ?? 1)) * Math.min(1, dt * 9);
    const near = Math.min(1, wide / 1.6); const L0 = this.two[0]; this.two.forEach((h, i) => {
      if (h.until && this.t > h.until) this.free(i); let P = T[i], stiff = h.fast ? 900 : 190, name = h.item ? 'hold' : 'rest'; if (this.busy) h.low = 0; const s = h.side, lead = this.main === h; if (P?.fist) { name = 'grab'; stiff = 900; } if (P?.grab) { name = 'grab'; stiff = 700; } if (P?.at) { name = P.name; stiff = 1700; } if (P && !h.item && !P.fist && !P.grab && !P.at) P = null;
      // the other hand of two, on the shaft
      let along = null; if (this.both && !lead && this.main.item) { along = v.set(0, this.main.way === 'pole' ? 0.34 : this.main.way === 'gun' ? 0.2 : -0.13, 0).multiplyScalar(LONG[this.main.way] ?? 1).applyQuaternion(this.main.q); name = 'hold'; const z = D + this.main.d - along.z; P = { x: this.main.x * 1 + along.x / (2 * TAN * D), y: this.main.y + along.y / (2 * TAN * D), d: z - D }; stiff = 1500; }
      if (P?.string && L0.item) { v.set(0, 0.0, -0.14 * LONG.bow - 0.3 * this.pull).applyQuaternion(L0.q); const z = Math.max(0.42, D + L0.d - v.z), u0 = 2 * TAN; P = { ...P, x: (L0.x * u0 * (D + L0.d) + v.x) / (u0 * z) + 0.035, y: (L0.y * u0 * (D + L0.d) + v.y) / (u0 * z) - 0.01, d: z - D }; stiff = 1500; }
      let x = P ? P.x * (Math.abs(P.x) > 0.3 ? near : 1) : s * 0.5 * near, y = P ? P.y : this.main?.item ? -0.53 : -0.47, d = P?.d ?? 0; const idle = !P?.at && !P?.fist && !P?.grab && !h.fast && !along; if (idle) { x += Math.sin(step) * 0.016 * run + s * 0; y += Math.sin(this.t * 1.7 + s) * 0.004 + Math.abs(Math.cos(step + (s > 0 ? 0 : HALF))) * 0.03 * run - 0.012 * run; } if (!along && !P?.at) { x += this.lag[0]; y += this.lag[1] + clamp(me.fall * 0.012, -0.05, 0.07); }
      if (h.point && !h.item) { const q = W0.project(h.point); if (q) { name = h.pose; x = q[0] / rows - wide / 2; y = 0.5 - q[1] / rows; stiff = h.pose === 'grab' ? 420 : 260; } } h.low = Math.max(0, h.low - dt * 4.5); y -= ease(h.low) * 0.36 + this.gone * 0.5 + this.blow * 0.05; if (h.wants) y -= 0.3;
      const damp = 2 * Math.sqrt(stiff) * 0.86; let n = Math.max(1, Math.ceil(dt / 0.006)); const e = dt / n; for (; n > 0; n--) { h.vx += ((x - h.x) * stiff - h.vx * damp) * e; h.vy += ((y - h.y) * stiff - h.vy * damp) * e; h.x += h.vx * e; h.y += h.vy * e; } if (!Number.isFinite(h.x + h.y)) Object.assign(h, { x, y, vx: 0, vy: 0 });
      h.d += (d - h.d) * Math.min(1, dt * 24); if (P?.q) h.q.slerp(P.q, Math.min(1, dt * (h.fast ? 40 : 11))); this.show(h, name);
      // Everything set down in dots of the picture, so the drawing's never smeared.
      const u = (2 * TAN) / rows, shake = this.weary > 0.35 ? (this.weary - 0.3) * 3 : 0, X = Math.round(h.x * rows + (Math.random() - 0.5) * shake), Y = Math.round(h.y * rows + (Math.random() - 0.5) * shake), z = D + h.d;
      // (A fist goes with what it's swinging, as far as a wrist will.)
      let tilt = 0; if (h.item && h.way !== 'thing') { const m = along ?? v.set(0, 1, 0).applyQuaternion(h.q); if (h.way !== 'shield') tilt = clamp(Math.atan2(-m.x, Math.max(0.35, Math.abs(m.y)) * Math.sign(m.y || 1)), -0.75, 0.75); if (idle) tilt *= 0.4; } h.tilt += (tilt - h.tilt) * Math.min(1, dt * 20); const wr = Math.abs(h.tilt) < 0.12 ? 0 : h.tilt;
      const lay = (m, far, ax, ay, turn) => { const k = u * far; m.position.set(X * k, Y * k, -far); m.scale.set(s < 0 ? -k : k, k, k); m.rotation.z = turn; if (ax || ay) { const c = Math.cos(turn), q = Math.sin(turn), sx = s < 0 ? -ax : ax; m.position.x += (sx * c - ay * q) * k; m.position.y += (sx * q + ay * c) * k; } };
      lay(h.back, z + 0.05, 0, 0, wr); lay(h.thumb, z - 0.06, 0, 0, wr); h.back.material.uniforms.red.value = h.thumb.material.uniforms.red.value = clamp(this.weary);
      if (h.item) { const gx = h.way === 'thing' ? -14 : -2, gy = h.way === 'thing' ? 12 : 7; h.item.position.set((X + (s < 0 ? -gx : gx)) * u * z, (Y + gy) * u * z, -z); if (h.way !== 'thing') h.item.quaternion.copy(h.q); else h.item.quaternion.copy(h.q); h.item.updateMatrixWorld(true); }
    });
    this.nock(p); this.burn();
  }
  // A torch burns: a flame drawn a dozen times a second, never twice alike.
  burn() {
    const h = this.two.find((q) => q.way === 'torch' && q.item); if (!h) { if (this.fire) { this.fire.visible = false; this.glow.intensity = 0; } return; } const N = 26, HI = 40; if (!this.fire) { const t = new THREE.DataTexture(new Uint8Array(N * HI * 4), N, HI), g = new THREE.PlaneGeometry(N, HI); g.translate(0, HI / 2 - 7, 0); this.fire = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { map: { value: t }, tint: { value: new THREE.Color(1, 1, 1) }, skin: { value: this.skin }, cloth: { value: this.cloth }, red: { value: 0 } } })); this.fire.frustumCulled = false; this.fire.userData.t = t; this.scene.add(this.fire); this.glow = new THREE.PointLight(0xffb060, 0, 2, 1); this.scene.add(this.glow); }
    const f = this.fire, u = (2 * TAN) / this.rows; f.visible = true; v.set(0, 0.26 * LONG.torch, 0).applyQuaternion(h.q).add(h.item.position); const z = -v.z - 0.05, k = u * z; f.position.set(Math.round(v.x / k) * k, Math.round(v.y / k) * k, -z); f.scale.setScalar(k); this.glow.position.set(f.position.x - 0.12, f.position.y + 0.05, -z + 0.25); this.glow.intensity = 0.9 + 0.12 * Math.sin(this.t * 13); f.rotation.z = clamp(h.vx * -0.25, -0.7, 0.7); const tick = Math.floor(this.t * 12); if (tick === f.userData.tick) return; f.userData.tick = tick; const d = f.userData.t.image.data, n = (x, y) => { const i = Math.floor(x), j = Math.floor(y), r = (a, b) => { const q = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return q - Math.floor(q); }, fx = ease(x - i), fy = ease(y - j); return mix(mix(r(i, j), r(i + 1, j), fx), mix(r(i, j + 1), r(i + 1, j + 1), fx), fy); }, C = [[255, 250, 214], [255, 214, 96], [255, 150, 44], [214, 72, 32]]; d.fill(0);
    for (let y = 0; y < HI; y++) for (let x = 0; x < N; x++) { const q = y / HI, sway = (n(3.1, y * 0.09 - tick * 0.32) - 0.5) * 12 * q, w = 9.5 * Math.sin(Math.min(1, q * 1.5 + 0.28) * Math.PI * 0.5) * (1 - q) ** 0.75, e = Math.abs(x - N / 2 + 0.5 - sway) / Math.max(0.5, w) + (n(x * 0.24, y * 0.17 - tick * 0.62) - 0.42) * 0.95 * (0.35 + q); if (e > 1) continue; const c = C[e < 0.34 - q * 0.3 ? 0 : e < 0.6 - q * 0.25 ? 1 : e < 0.86 ? 2 : 3]; d.set([...c, 255], (y * N + x) * 4); } f.userData.t.needsUpdate = true;
  }
  // The bow's string, and the arrow on it.
  nock(p) {
    const h = this.main, on = h?.way === 'bow' && h.item; if (!on) { if (this.arrow) this.arrow.visible = false; return; } const k = LONG.bow, st = h.item.children[0].getObjectByName('string'); if (!st) return; const f = this.pull ?? 0, bent = 0.3 * f; st.userData.bend(bent / k);
    if (!this.arrow) { this.arrow = new THREE.Group(); const m = (c) => new THREE.MeshLambertMaterial({ color: c }), a = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.56), m('#a47c50')), b = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.06, 4), m('#c8d0dc')), c = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.05, 0.09), m('#e8e0d0')); a.position.z = 0.28; b.position.z = 0.58; b.rotation.x = HALF; c.position.z = 0.06; this.arrow.add(a, b, c); this.arrow.traverse((q) => { q.frustumCulled = false; }); this.scene.add(this.arrow); }
    this.arrow.visible = !!p.bowDraw; if (p.bowDraw) { this.arrow.quaternion.copy(h.q); this.arrow.position.set(0, 0.03, -0.14 * k - bent).applyQuaternion(h.q).add(h.item.position); }
  }
  light(sun, sky, tint) { this.key.color.copy(sun.color); this.key.intensity = sun.intensity * (1 - 0.8 * tint.in) * 0.8; this.all.color.copy(sky.color); this.all.groundColor.copy(sky.groundColor); this.all.intensity = sky.intensity + tint.warm * 5; this.tint.setRGB(tint.r, tint.g, tint.b); }
}
void FOV;
