// What's about to hurt, and what goes on hurting: the ground a great blow
// will fall on, lit from its edges in till it does; fire, webs, acid and
// spores that lie about a floor; beams and the thread of light before one;
// witch-lights, and rock let go of overhead. The game's own lists of them
// (hazards, zones, lasers, orbs...), seen from where you stand.
import * as THREE from 'three';
import { S, V, up } from './grid.js';

const VERT = `precision highp float; uniform mat4 projectionMatrix, viewMatrix; in vec2 position; in vec4 iAt; in vec4 iHi; in vec4 iCol; in vec4 iHow; out vec2 uv; flat out vec4 col; flat out vec4 how; flat out vec2 tile;
void main() { uv = position; float a = mix(mix(iHi.x, iHi.y, uv.x), mix(iHi.z, iHi.w, uv.x), uv.y); col = iCol; how = iHow; tile = iAt.xy; gl_Position = projectionMatrix * viewMatrix * vec4((iAt.x + uv.x) * ${S.toFixed(3)}, a + .025, (iAt.y + uv.y) * ${S.toFixed(3)}, 1.0); gl_Position.z -= .0004 * gl_Position.w; }`;
// (how: which edges are the outer ones, what it is, how near or how strong,
// its seed. Everything goes by the floor's own dots, twenty-two to a tile.)
const FRAG = `precision highp float; uniform float raw, time; in vec2 uv; flat in vec4 col; flat in vec4 how; flat in vec2 tile; out vec4 color;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
void main() {
  vec2 t = floor(uv * 22.), w = tile * 22. + t; int m = int(how.x + .5), k = int(how.y + .5); float f = how.z, a = 0., e = 99.; vec3 c = col.rgb;
  if ((m & 1) != 0) e = min(e, t.x); if ((m & 2) != 0) e = min(e, 21. - t.x); if ((m & 4) != 0) e = min(e, t.y); if ((m & 8) != 0) e = min(e, 21. - t.y);
  if (k == 0) { float d = min(min(t.x, 21. - t.x), min(t.y, 21. - t.y)) / 11., hot = step(.72, f) * step(.5, fract(time * 7.)); a = .16 + .1 * f; if (d < f * f * 1.02) a = .34 + .16 * f; if (e < 1.5) { a = .95; c = mix(c, vec3(1., .96, .82), .35 + .5 * hot); } else if (e < 3.) a = max(a, .5); if (hot > .5) { a = min(1., a + .2); c = mix(c, vec3(1., .95, .8), .3); } }
  else {
    float n = vn(w * .14 + how.w * 7. + vec2(time * .25, -time * .18)) * .62 + vn(w * .33 - vec2(time * .2, 0.)) * .38, out_ = smoothstep(0., 7., min(e, 7.)); 
    if (k == 1) { a = step(1. - out_ * .5 - .28, n) * .72; c = n > .62 ? mix(c, vec3(1., .92, .5), .7) : n > .48 ? c : c * .45; }                       // fire: embers under it
    else if (k == 2) { float q = vn(w * .1 + how.w * 3.); a = step(.62 - out_ * .4, q) * .8; float s = vn(w * .25 + vec2(time * .5, time * .3)); c = s > .74 ? mix(c, vec3(1.), .55) : s < .32 ? c * .6 : c; }  // a pool of something
    else if (k == 3) { vec2 p = uv * 2. - 1.; float r = length(p), g = atan(p.y, p.x), spoke = abs(fract(g / 6.2832 * 8. + how.w) - .5), l = step(.44, spoke) + step(.84, fract(r * 3.6 + abs(spoke - .5) * .5)); a = l > .5 ? .85 : .08; c = mix(c, vec3(1.), .4); }  // a web, a net
    else if (k == 4) { float q = h2(floor(w / 2.) + how.w); a = step(.9, q) * .95; c = h2(w) > .5 ? c * 1.25 : c * .6; }          // sharp things strewn
    else if (k == 5) { vec2 p = uv * 2. - 1.; float g = atan(p.y, p.x) / 6.2832, r = length(p); a = step(.6, fract(g * 3. + r * 1.2 - time * 1.1)) * .6 * step(r, 1.05); c = mix(c, vec3(1.), .25); } // turning water
    else { a = step(.52, n) * .34 * out_; }                                                                                       // a mist's foot
    a *= f;
  }
  a = floor(a * 8. + .5) / 8.; if (a < .06) discard; color = vec4(raw > .5 ? c : mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)), a);
}`;
const MAX = 900, KIND = { fire: 1, web: 3, net: 3, caltrops: 4, shards: 4, snare: 4, reef: 4, whirl: 5, whirlpool: 5, undertow: 5, gas: 6, fog: 6, mist: 6, smoke: 6, dust: 6, steam: 6, spores: 6, fume: 6, wind: 6, leaves: 6, sorrow: 6, powder: 6, bubble: 6 };
const hash = (i, s = 0) => { const q = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return q - Math.floor(q); }, BEAM = { red: ['#ff1808', '#ff9060', '#ffe0c8'], grave: ['#5a18c8', '#c8a0ff', '#f0e0ff'], arc: ['#0868c8', '#5ad8f0', '#e0fbff'], gold: ['#a86010', '#ffe070', '#fffbe0'] };
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

export class Perils {
  constructor(W) {
    this.W = W; const g = (this.g = new THREE.InstancedBufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 2, 1, 0, 3, 2]); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); this.at = {}; for (const n of ['iAt', 'iHi', 'iCol', 'iHow']) g.setAttribute(n, (this.at[n] = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage)));
    const m = (this.mesh = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { raw: W.motes.u.raw, time: { value: 0 } }, vertexShader: VERT, fragmentShader: FRAG }))); m.frustumCulled = false; m.renderOrder = -1; m.layers.enableAll(); W.motes.scene.add(m); this.n = 0; this.tops = new Map(); this.lumps = new Map();
  }
  // The floor's height at the corners of a tile (it slopes, out of doors).
  corners(x, y, z) { const k = `${x},${y},${z}`; let c = this.tops.get(k); if (!c) { if (this.tops.size > 1500) this.tops.clear(); const f = this.W.crowd; c = [[0.03, 0.03], [0.97, 0.03], [0.03, 0.97], [0.97, 0.97]].map(([a, b]) => f.floor(x + a, y, z + b)); this.tops.set(k, c); } return c; }
  ground(tiles, y, col, kind, f, seed = 0) {
    const p = this.W.game.player, has = new Set(tiles.map((t) => `${t.x},${t.z}`)), a = this.at; for (const t of tiles) { if (this.n >= MAX) return; if (Math.abs(t.x - p.x) > 22 || Math.abs(t.z - p.z) > 22) continue; const i = this.n++, h = this.corners(t.x, Math.round(y), t.z), e = (has.has(`${t.x - 1},${t.z}`) ? 0 : 1) + (has.has(`${t.x + 1},${t.z}`) ? 0 : 2) + (has.has(`${t.x},${t.z - 1}`) ? 0 : 4) + (has.has(`${t.x},${t.z + 1}`) ? 0 : 8); a.iAt.setXYZW(i, t.x, t.z, 0, 0); a.iHi.setXYZW(i, ...h); a.iCol.setXYZW(i, col[0] / 255, col[1] / 255, col[2] / 255, 1); a.iHow.setXYZW(i, e, kind, f, seed); }
  }
  // Light along a line, `r` thick, in dots that crowd toward its middle.
  beam(a, b, r, hues, much = 1) { const M = this.W.motes, l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.min(420, Math.ceil(l * 26 * much)), t = this.W.clock; for (let i = 0; i < n; i++) { const f = i / n, w = hash(i, Math.floor(t * 20)), o = (hash(i, 3 + Math.floor(t * 20)) - 0.5) * r * 2 * w, u = (hash(i, 5 + Math.floor(t * 20)) - 0.5) * r * 2 * w; M.put(a[0] + (b[0] - a[0]) * f + o, a[1] + (b[1] - a[1]) * f + u, a[2] + (b[2] - a[2]) * f + o, w < 0.35 ? r * 0.9 : r * 0.45, hues[w < 0.4 ? 2 : w < 0.75 ? 1 : 0], 1); } }
  // How high on something its eye is, or its hands.
  eye(e) { const b = this.W.crowd.all.get(e); return e === this.W.game.player ? null : b ? [b.x, b.y + (b.high ?? 1.7) * 0.72, b.z] : [(e.x + 0.5) * S, up(e.y) + 1.4, (e.z + 0.5) * S]; }
  update(dt) {
    const W = this.W, g = W.game, M = W.motes, p = g.player, t = W.clock; this.n = 0; this.mesh.material.uniforms.time.value = t; const mid = (q, y, h = 0) => [(q.x + 0.5) * S, up(y) + h, (q.z + 0.5) * S], close = (q) => Math.abs(q.x - p.x) < 20 && Math.abs(q.z - p.z) < 20;
    // Ground that stays bad.
    for (const z of g.zones ?? []) {
      const c = z.color ?? [200, 200, 200], f = Math.max(0, Math.min(1, (z.life - z.t) / 1.2) * Math.min(1, z.t / 0.3)), k = KIND[z.kind] ?? 2, y = z.y ?? p.y; this.ground(z.tiles, y, k === 1 ? [255, 110, 30] : c, k, f, (z.tiles[0]?.x ?? 0) % 7); const col = [c[0] / 255, c[1] / 255, c[2] / 255];
      for (const q of z.tiles) { if (!close(q)) continue; const s = q.x * 13 + q.z * 7, base = this.corners(q.x, Math.round(y), q.z)[0];
        if (k === 1) { for (let i = 0; i < 4; i++) { // tongues: wide and white-gold at the foot, a red tip that whips
          const bx = (q.x + 0.18 + 0.64 * hash(s + 3, i)) * S, bz = (q.z + 0.18 + 0.64 * hash(s + 4, i)) * S, tall = (0.35 + 0.45 * hash(s + 2, i)) * (0.7 + 0.3 * Math.sin(t * (7 + 3 * hash(s, i)) + i * 2 + s)) * f; for (let j = 0; j < 9; j++) { const u = j / 8, w = u * u * 0.12 * Math.sin(t * 9 + i * 3 + s - j * 0.8); M.put(bx + w, base + 0.03 + u * tall, bz + w * 0.6, (0.19 * (1 - u) ** 0.8 + 0.03) * f, u < 0.3 ? [1, 0.93, 0.6] : u < 0.62 ? [1, 0.62, 0.16] : [0.9, 0.27, 0.08], 1); } }
          for (let i = 0; i < 2; i++) { const r = (t * 0.6 + hash(s + 1, i)) % 1; M.put((q.x + hash(s + 5, i)) * S + Math.sin(t * 3 + i) * 0.08, base + 0.4 + r * 1.1, (q.z + hash(s + 6, i)) * S, 0.035 * (1 - r) * f, [1, 0.5, 0.12], 1); } }
        else if (k === 6) for (let i = 0; i < 12; i++) { const r = (t * 0.16 + hash(s, i)) % 1, big = z.kind === 'spores' || z.kind === 'leaves' ? 0.05 : 0.11; M.put((q.x + hash(s + 1, i)) * S + Math.sin(t * 0.8 + i + s) * 0.2, base + 0.1 + r * 1.3, (q.z + hash(s + 2, i)) * S + Math.cos(t * 0.7 + i) * 0.2, big * Math.sin(r * Math.PI) * f, col.map((v) => Math.min(1, v * (0.75 + 0.4 * hash(s, i + 9)))), 0.5); }
        else if (k === 4) for (let i = 0; i < 3; i++) { const h = z.kind === 'reef' ? 0.3 : 0.09; for (let j = 0; j < 4; j++) M.put((q.x + 0.15 + 0.7 * hash(s, i)) * S, base + (j / 4) * h, (q.z + 0.15 + 0.7 * hash(s + 1, i)) * S, 0.05 * (1 - j / 5) * f, j > 2 ? [1, 1, 1] : col, 0.2); }
        else if (k === 2 && hash(s, Math.floor(t * 1.4)) > 0.75) { const r = (t * 1.4) % 1; M.put((q.x + 0.2 + 0.6 * hash(s + 5, Math.floor(t * 1.4))) * S, base + 0.03 + r * 0.05, (q.z + 0.2 + 0.6 * hash(s + 6, Math.floor(t * 1.4))) * S, 0.09 * Math.sin(r * Math.PI) * f, col.map((v) => Math.min(1, v + 0.25)), 0.6); }
      }
    }
    // What's coming down, and where.
    const keep = new Set(); for (const h of g.hazards ?? []) {
      const f = Math.min(1, h.t / Math.max(0.05, h.dur)), c = h.color ?? [255, 70, 50], y = h.y ?? p.y; this.ground(h.tiles, y, c, 0, f);
      if (h.kind === 'beam' && h.from && h.to && close(h.from)) { const a = h.by && !h.trap ? this.eye(h.by) ?? mid(h.from, y, 0.8) : mid(h.from, y, 0.8), b = mid(h.to, y, 0.7), col = c.map((v) => v / 255); a[1] = Math.min(a[1], up(y) + 1.35); this.beam(a, a.map((v, i) => v + (b[i] - v) * f), 0.02 + 0.03 * f, [col, col, [1, 1, 1]], 0.35); }
      else if (h.kind === 'rocks' && f > 0.35) for (const [i, q] of h.tiles.entries()) { if (!close(q) || hash(q.x, q.z) < 0.35 || keep.size > 24) continue; const k = `${q.x},${q.z}`; keep.add(k); let m = this.lumps.get(k); if (!m) { m = new THREE.Mesh((Perils.rock ??= new THREE.IcosahedronGeometry(0.3, 0)), (Perils.stone ??= new THREE.MeshLambertMaterial({ color: '#7a7468' }))); m.castShadow = true; m.scale.setScalar(0.6 + 0.7 * hash(q.x, i)); W.scene.add(m); W.crowd.join(m); this.lumps.set(k, m); } const d = (f - 0.35) / 0.65; m.position.set((q.x + 0.5) * S, up(y) + 0.15 + (1 - d * d) * V * 3.4, (q.z + 0.5) * S); m.rotation.set(t * 5 + i, t * 3, i); }
      else if (/burst|spike|erupt|shards|blast|cold/.test(h.kind ?? '')) for (const q of h.tiles) { if (!close(q) || hash(q.x * 3 + q.z, Math.floor(t * 24)) > 0.25 + f * 0.4) continue; const i = Math.floor(t * 24); M.put((q.x + hash(i, q.x)) * S, up(y) + 0.05 + hash(i, q.z) * 0.5 * f, (q.z + hash(i + 1, q.x)) * S, 0.05, c.map((v) => Math.min(1, v / 255 + 0.2)), 1); }
    }
    for (const [k, m] of this.lumps) if (!keep.has(k)) { M.spray(m.position, 7, ['#8a8272', '#6a6458', '#b0a890'], { speed: 2.2, up: 2 }); W.scene.remove(m); W.px.dyn = W.px.dyn.filter((q) => q.obj !== m); this.lumps.delete(k); }
    // A great blow on its way, and one that takes in more than who it's for.
    for (const e of [...(g.creatures ?? []), ...(g.npcs ?? []), ...(g.sailors ?? [])]) {
      if (e.dead || !close(e)) continue; const w = e.windup; if (w && !w.dash && w.tiles && (w.tiles.length > 1 || e.S?.boss)) this.ground(w.tiles, w.y ?? e.y, [255, 80, 50], 0, Math.min(1, w.t / Math.max(0.05, w.dur)));
      const a = e.aim; if (a && a.target) { const f = Math.min(1, a.t / a.dur), q = this.eye(e); if (q) for (let i = 0; i < 4; i++) M.put(q[0] + Math.sin(this.W.crowd.all.get(e)?.dir ?? 0) * 0.5 + (hash(i, Math.floor(t * 20)) - 0.5) * 0.1, q[1], q[2] + Math.cos(this.W.crowd.all.get(e)?.dir ?? 0) * 0.5, 0.03 + 0.05 * f, f > 0.75 ? [1, 1, 0.9] : [1, 0.6, 0.35], 1); }
    }
    // Beams that go on: a thread first, then all of it.
    for (const L of g.lasers ?? []) {
      if (!L.end || !close(L.end)) continue; const c = W.camera.position, a = this.eye(L.by) ?? [c.x + Math.sin(W.yaw) * -0.3, c.y - 0.25, c.z - Math.cos(W.yaw) * 0.3], b = [(L.end.x + 0.5) * S, up(L.y) + 0.5, (L.end.z + 0.5) * S], H = (BEAM[L.hue] ?? BEAM.red).map(rgb); if (L.t < L.charge) { const k = L.t / L.charge; this.beam(a, b, 0.015 + 0.015 * k, [H[0], H[1], H[1]], 0.3); for (let i = 0; i < 18; i++) { const r = (1 - ((t * 1.6 + hash(i)) % 1)) * 0.8, u = hash(i, 1) * 6.28, v = hash(i, 2) * 3.1; M.put(a[0] + Math.cos(u) * Math.sin(v) * r, a[1] + Math.cos(v) * r, a[2] + Math.sin(u) * Math.sin(v) * r, 0.05 + 0.06 * k, H[i % 3], 1); } } else { this.beam(a, b, L.width >= 1 ? 0.2 : 0.12, H, 1.5); M.spray({ x: b[0], y: b[1], z: b[2] }, 2, ['#ffffff', '#ffc080'], { speed: 3, up: 3, glow: true, life: 0.35 }); }
    }
    for (const L of g.lightBeams ?? []) for (let i = 1; i < L.tiles.length; i++) if (close(L.tiles[i])) this.beam(mid(L.tiles[i - 1], L.y, 0.9), mid(L.tiles[i], L.y, 0.9), 0.06, [[1, 0.7, 0.2], [1, 0.85, 0.4], [1, 0.98, 0.86]], 0.7);
    // Lights with a will of their own.
    const ball = (x, y, z, r, c) => { for (let i = 0; i < 90; i++) { const u = i * 2.399963 + t * 1.6, v = 1 - (2 * i + 1) / 90, q = Math.sqrt(1 - v * v); M.put(x + Math.cos(u) * q * r, y + v * r, z + Math.sin(u) * q * r, r * 0.3, c.map((n) => Math.min(1, n * (0.75 + 0.35 * v) + (hash(i, Math.floor(t * 10)) > 0.86 ? 0.4 : 0))), 1); } const e = W.camera.position, l = Math.hypot(e.x - x, e.y - y, e.z - z) || 1, k = r / l, fx = x + (e.x - x) * k, fy = y + (e.y - y) * k, fz = z + (e.z - z) * k; M.put(fx, fy, fz, r * 0.95, c.map((n) => n * 0.45 + 0.55), 1); M.put(fx + (e.x - x) * 0.02 / l, fy + r * 0.05, fz + (e.z - z) * 0.02 / l, r * 0.5, [1, 1, 1], 1); for (let i = 0; i < 8; i++) { const a = t * 3 + (i / 8) * 6.283; M.put(x + Math.cos(a) * r * 1.6, y + Math.sin(a * 2 + i) * r * 0.5, z + Math.sin(a) * r * 1.6, 0.04, c, 1); } };
    for (const o of g.orbs ?? []) { if (o.done || !close(o)) continue; const c = (o.back ? [255, 224, 112] : o.color).map((v) => v / 255), r = 0.3 * Math.min(1, o.t * 2) * (o.life - o.t < 1 && Math.floor(t * 16) % 2 ? 0.6 : 1), y = up(o.y) + 0.95 + Math.sin(t * 6 + o.x * 2) * 0.08; ball((o.x + 0.5) * S, y, (o.z + 0.5) * S, r, c); for (const [i, q] of (o.trail ?? []).entries()) M.put((q.x + 0.5) * S, y - 0.05, (q.z + 0.5) * S, 0.05 + 0.02 * i, c, 1); }
    for (const b of g.bouncers ?? []) if (close(b)) ball((b.x + 0.5) * S, up(b.y ?? p.y) + 0.7, (b.z + 0.5) * S, 0.34, (Array.isArray(b.color) ? b.color.map((v) => v / 255) : [0.7, 0.4, 1]));
    for (const s of g.kavSpikes ?? []) { if (s.gone || !close(s)) continue; const x = (s.x + 0.5) * S, z = (s.z + 0.5) * S, y = up(s.by?.y ?? p.y) + s.h * V, live = s.state !== 'stuck', o = live && this.eye(s.by); for (let i = 0; i < 9; i++) M.put(x, y + i * 0.08, z, 0.11 * (1 - Math.abs(i - 3) / 8), live ? [0.78, 0.98, 1] : i % 2 ? [0.42, 0.4, 0.58] : [0.56, 0.54, 0.7], live ? 1 : 0); if (o) this.beam(o, [x, y + 0.3, z], 0.05, [[0.35, 0.85, 0.94], [0.78, 0.98, 1], [1, 1, 1]], 0.25); }
    for (const R of g.rifts ?? []) for (const q of [R.a, R.b]) if (q && close(q)) for (let i = 0; i < 44; i++) { const a = (i / 44) * 6.283 + t, r = 0.62 + 0.06 * Math.sin(t * 5 + i); M.put((q.x + 0.5) * S + Math.cos(a) * r * 0.55, up(R.y) + 1 + Math.sin(a) * r * 1.35, (q.z + 0.5) * S + Math.sin(t) * 0.1, 0.07 + 0.05 * hash(i, Math.floor(t * 12)), i % 3 ? [0.56, 0.3, 1] : [0.9, 0.8, 1], 1); }
    // (A master shut in its light: a dome that breathes.)
    for (const c of g.creatures ?? []) { const live = (c.sentinels ?? []).filter((s) => !s.dead && s.sentinel === c); if (c.dead || !live.length || !close(c)) continue; const b = this.W.crowd.all.get(c); if (!b) continue; const r = Math.max(1.8, (b.high ?? 3) * 0.62); for (let i = 0; i < 200; i++) { const u = i * 2.399963, v = 1 - (i / 200) * 1.0, q = Math.sqrt(1 - v * v), on = hash(i, Math.floor(t * 3)) > 0.3; if (on) M.put(b.x + Math.cos(u) * q * r, b.y + v * r * 1.25, b.z + Math.sin(u) * q * r, 0.035 + 0.03 * Math.max(0, Math.sin(t * 3 + v * 9)), [0.35, 0.85, 0.95], 1); } for (const s of live) { const e = this.eye(s); this.beam(e, [b.x + (e[0] - b.x) * 0.5, b.y + r * 0.8, b.z + (e[2] - b.z) * 0.5], 0.05, [[0.35, 0.85, 0.94], [0.78, 0.98, 1], [1, 1, 1]], 0.3); } }
    this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) for (const a of Object.values(this.at)) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); a.needsUpdate = true; }
  }
}
