// Everything small that flies: crumbs of what's struck, sparks, smoke, and
// the game's lights and shocks, all of it out of little square dots that hang
// in the world and are hidden by what's in front of them.
import * as THREE from 'three';
import { S, V, up } from './grid.js';

const VERT = `precision highp float; uniform mat4 projectionMatrix, viewMatrix; in vec3 position; in vec4 iAt; in vec4 iCol; flat out vec4 col;
void main() { vec4 p = viewMatrix * vec4(iAt.xyz, 1.0); p.xy += position.xy * iAt.w; col = iCol; gl_Position = projectionMatrix * p; }`;
const FRAG = `precision highp float; uniform float raw; uniform vec3 light; flat in vec4 col; out vec4 color; void main() { vec3 c = col.rgb * mix(light, vec3(1.0), col.a); color = vec4(raw > .5 ? c : mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)), 1.0); }`;
const MAX = 2600, G = 1 / 16 * S, rgb = new Map(), hex = (h) => { let c = rgb.get(h); if (!c) { const m = /^#(..)(..)(..)/.exec(h) ?? /^#(.)(.)(.)$/.exec(h); if (m) c = [1, 2, 3].map((i) => parseInt(m[i].length === 1 ? m[i] + m[i] : m[i], 16) / 255); else { const q = /(\d+)\D+(\d+)\D+(\d+)/.exec(h); c = q ? [q[1] / 255, q[2] / 255, q[3] / 255] : [1, 1, 1]; } rgb.set(h, c); } return c; };
const one = (c, i = Math.random() * 99 | 0) => (Array.isArray(c) ? c[i % c.length] : c) || '#ffffff', at = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

export class Motes {
  constructor(fire) {
    this.fire = fire; this.list = []; this.fx = []; this.n = 0; this.day = new THREE.Vector3(1, 1, 1); const g = (this.g = new THREE.InstancedBufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage); this.c = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iAt', this.a); g.setAttribute('iCol', this.c);
    this.u = { raw: { value: 1 }, light: { value: this.day } }; const m = (this.mesh = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG }))); m.frustumCulled = false; m.layers.enableAll(); this.scene = new THREE.Scene(); this.scene.add(m);
  }
  // Drawn after the world, over its depth, as fires are (`px.fire`).
  render(R, cam, target = null, dt) { this.fire.render(R, cam, target, dt); if (!this.n) return; for (const q of [this.a, this.c]) { q.clearUpdateRanges(); q.addUpdateRange(0, this.n * 4); q.needsUpdate = true; } this.g.instanceCount = this.n; this.u.raw.value = target === null ? 1 : 0; const auto = R.autoClear; R.autoClear = false; R.setRenderTarget(target); R.render(this.scene, cam); R.autoClear = auto; }
  put(x, y, z, size, c, glow = 0) { if (this.n >= MAX) return; const i = this.n++; this.a.setXYZW(i, x, y, z, size); this.c.setXYZW(i, c[0], c[1], c[2], glow); }
  // What the game throws up: its own words for it, its pixels made metres.
  bits(x, y, z, o, from = null) {
    const n = Math.min(40, (o.n || 6) * 1.6); for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, sp = (o.speed ?? 40) * G * Math.random() * 0.75, w = (o.spreadX ?? 8) * G * 0.9, p = from ? { x: from.x + (Math.random() - 0.5) * 0.3, y: from.y + (Math.random() - 0.5) * 0.3, z: from.z + (Math.random() - 0.5) * 0.3, vx: from.nx * 1.1, vz: from.nz * 1.1 } : { x: (x + 0.5) * S + (Math.random() - 0.5) * w * 2, y: up(y) + V * 0.5 - ((o.oy ?? -6) + 6) * 0.075 + (Math.random() - 0.5) * 0.4, z: (z + 0.5) * S + (Math.random() - 0.5) * w * 2, vx: 0, vz: 0 };
      p.vx += Math.cos(a) * sp + (o.vx ?? 0) * G; p.vz += Math.sin(a) * sp; p.vy = o.vy !== undefined ? -o.vy * G : (o.up ?? 30) * G * (0.6 + Math.random()); p.g = (o.gravity ?? 90) * G * 1.25; p.max = p.life = (o.life ?? 0.6) * (0.7 + Math.random() * 0.7); p.c = hex(one(o.color)); p.s = 0.03 * (o.size ?? 1) * (0.8 + Math.random() * 0.8); p.glow = o.glow ? 1 : 0; p.grow = (o.grow || 0) * 0.02; p.y0 = from ? -99 : -99; this.list.push(p);
    } if (this.list.length > 1200) this.list.splice(0, this.list.length - 1200);
  }
  spray(p, n, colors, o = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, b = Math.random(), k = (o.speed ?? 2) * (0.4 + Math.random() * 0.8); const l = (o.life ?? 0.5) * (0.6 + Math.random() * 0.7); this.list.push({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * k * b + (o.vx ?? 0), vy: (o.up ?? 1.5) * Math.random() + (o.vy ?? 0), vz: Math.sin(a) * k * b + (o.vz ?? 0), g: o.g ?? 7, life: l, max: l, c: hex(one(colors)), s: (o.size ?? 0.035) * (0.7 + Math.random() * 0.8), glow: o.glow ? 1 : 0, grow: o.grow ?? 0 }); } }
  effect(o) { this.fx.push({ ...o, t: 0, seed: Math.random() * 100 }); if (this.fx.length > 60) this.fx.shift(); }
  update(dt, floor) {
    this.n = 0; let j = 0; const L = this.list; for (const p of L) { p.life -= dt; if (p.life <= 0) continue; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.g > 2 && floor !== undefined && p.y < floor(p.x, p.y, p.z) + 0.02) { p.y -= p.vy * dt; p.vy = Math.abs(p.vy) > 1 ? -p.vy * 0.3 : 0; p.vx *= 0.55; p.vz *= 0.55; } L[j++] = p; const k = p.life / p.max; this.put(p.x, p.y, p.z, (p.s + p.grow * (1 - k)) * (k < 0.3 ? 0.35 + k * 2.2 : 1), p.c, p.glow); } L.length = j;
    this.fx = this.fx.filter((f) => { f.t += dt; const d = f.dur ?? 0.4; if (f.t >= d) return false; this.show(f, Math.max(0, f.t / d)); return true; });
  }
  // The shapes the game knows: rings that run out along the ground, bolts,
  // beams, blasts, crescents.
  show(f, k) {
    const x = ((f.wx ?? 0) + 0.5) * S, z = ((f.wz ?? 0) + 0.5) * S, y = up(f.wy ?? 0) + 0.35 - ((f.oy ?? -6) + 6) * 0.075, q = f.tx !== undefined ? [((f.tx ?? 0) + 0.5) * S, up(f.ty ?? f.wy ?? 0) + 0.35 - ((f.oy ?? -6) + 6) * 0.075, ((f.tz ?? 0) + 0.5) * S] : null, col = (i) => hex(one(f.color ?? '#ffffff', i)), fade = 1 - k, R = (f.r ?? f.r1 ?? f.radius ?? f.range ?? 16) * G;
    switch (f.type) {
      case 'ring': case 'void': case 'shock': case 'dome': case 'sigil': case 'vortex': { const r0 = (f.r0 ?? 0) * G, r = r0 + (R - r0) * (f.type === 'void' || f.type === 'vortex' ? 1 - k : 1 - (1 - k) ** 2), n = Math.min(110, Math.ceil(r * 24) + 10); for (let i = 0; i < n; i++) { if (at(i, f.seed) < k * 0.8) continue; const a = (i / n) * 6.283; this.put(x + Math.cos(a) * r, y - 0.25 + (f.type === 'dome' ? Math.sin(at(i, 3) * 3.14) * r : at(i, 2) * 0.12 * fade), z + Math.sin(a) * r, 0.05 * (0.5 + fade * 0.7) * Math.min(1.6, f.thick ?? 1.2), col(i), 1); } break; }
      case 'beam': case 'lance': case 'chain': case 'bolt': case 'siphon': { if (!q) break; const l = Math.hypot(q[0] - x, q[1] - y, q[2] - z), n = Math.min(240, Math.ceil(l * 22)), jag = f.type === 'bolt' || f.type === 'chain'; let jx = 0, jy = 0; for (let i = 0; i <= n; i++) { const t = i / n; if (jag && i % 6 === 0) { jx = (at(i, f.seed + Math.floor(k * 4)) - 0.5) * 0.34; jy = (at(i, f.seed + 7 + Math.floor(k * 4)) - 0.5) * 0.34; } if (f.type === 'siphon') { const ph = k * 1.7 - t * 0.7; if (ph < 0 || ph > 1 || i % 6) continue; const w = Math.sin(ph * 3.14); this.put(x + (q[0] - x) * ph + Math.sin(ph * 9 + i) * 0.14 * w, y + (q[1] - y) * ph + 0.5 * w, z + (q[2] - z) * ph, 0.05, col(i), 1); continue; } if (at(i, f.seed) < k * 0.5) continue; const e = Math.sin(t * 3.14) * (jag ? 1 : 0); this.put(x + (q[0] - x) * t + jx * e, y + (q[1] - y) * t + jy * e, z + (q[2] - z) * t + jx * e, 0.05 * Math.max(0.6, (f.width ?? 2) * 0.55) * fade + 0.015, i % 3 ? col(i) : [1, 1, 1], 1); } break; }
      case 'arc': case 'slash': case 'wave': { const a0 = Math.atan2(f.dz ?? 0, f.dx ?? 1) , go = f.type === 'wave' ? R * k : 0.7, sweep = f.sweep ?? 1.3; for (let i = 0; i < 40; i++) { const u = i / 39 * 2 - 1; if (f.type !== 'wave' && (u + 1) / 2 > k * 2.4) continue; const a = a0 + u * sweep, r = f.type === 'wave' ? 0.7 : Math.max(0.9, R * 0.8); this.put(x + Math.cos(a0) * (f.type === 'wave' ? go : 0) + Math.cos(a) * r, y + 0.35 + u * 0.12, z + Math.sin(a0) * (f.type === 'wave' ? go : 0) + Math.sin(a) * r, 0.06 * (1 - Math.abs(u) * 0.6) * (fade * 0.7 + 0.3), col(i), 1); } break; }
      case 'blast': case 'meteor': case 'cloud': case 'smoke': { const n = 70, r = R * (1 - (1 - k) ** 3); for (let i = 0; i < n; i++) { if (at(i, f.seed) < k * 0.7) continue; const a = at(i, 1) * 6.283, b = at(i, 2) * 1.5, e = r * (0.5 + 0.5 * at(i, 5)); this.put(x + Math.cos(a) * Math.cos(b) * e, y + Math.sin(b) * e * 0.9, z + Math.sin(a) * Math.cos(b) * e, 0.13 * (0.4 + at(i, 4)) * (0.4 + fade * 0.6), col(Math.floor(at(i, 6) * 3 + k * 3)), f.type === 'smoke' || f.type === 'cloud' ? 0 : 1); } break; }
      case 'pillar': case 'geyser': case 'spikes': case 'firewall': case 'fissure': case 'roots': { for (let i = 0; i < 60; i++) { const h = ((at(i, 1) + k * 1.6) % 1) * 2.4 * fade; this.put(x + (at(i, 2) - 0.5) * 0.7, y - 0.3 + h, z + (at(i, 3) - 0.5) * 0.7, 0.08 * fade + 0.02, col(i), 1); } break; }
      default: { for (let i = 0; i < 14; i++) { const a = at(i, 1) * 6.283 + k * 2, r = 0.25 + 0.5 * k; if (at(i, 4) < k) continue; this.put(x + Math.cos(a) * r, y + at(i, 2) * 0.9, z + Math.sin(a) * r, 0.05, col(i), 1); } }
    }
  }
}
