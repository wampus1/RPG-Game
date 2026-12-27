// The land round the player: pieces of it made as they come near, put away
// when they're far off, and made again when a block in them changes.
import * as THREE from 'three';
import { C, meshChunk } from './mesh.js';
import { BLOCKS, S, V, kindOf, up } from './grid.js';
import { copy, dye, have, load } from './models.js';
import { B } from '../../src/world/blocks.js';
import { FY } from '../../src/world/dungeongen.js';

const D = 2; // pieces to a side of a patch: what stands in a patch is drawn together
const SMALL = /^(grass1|flower\d|mushrooms|fern|wheat|reeds)$/;
const TREES = { oak: ['oak'], birch: ['birch'], pine: ['pine'], palm: ['palm'], jungle: ['oak'], acacia: ['oak'], willow: ['oak'], cherry: ['oak'], olive: ['oak'], frostbirch: ['birch'], cinder: ['oak'], mangrove: ['oak'], frost: ['birch'] };
const LEAFY = { jungle: '#409a34', acacia: '#9aa03c', willow: '#7e9846', olive: '#84986a', blossom: '#e49cb8', ember: '#d05c28', snowy: '#d8e6ee', frost: '#acd0e0', silver: '#b0bcc8', lantern: '#d89c30', cypress: '#447a4a', mangrove: '#5c903e', void: '#7c48ac' };
const green = ([r, g, b]) => g > r * 1.02 && g > b * 1.15;

export class Land {
  constructor(game, atlas, scene, o) {
    Object.assign(this, { game, atlas, scene, fire: o.fire, px: o.px, onLights: o.onLights }); this.chunks = new Map(); this.patches = new Map(); this.queue = []; this.dirty = new Set(); this.live = new Map(); this.R = o.reach ?? 5; this.m = new THREE.Matrix4(); this.water = o.water; this.busy = new Set(); this.falling = [];
  }
  get world() { return this.game.world; }
  key(cx, cz) { return cx * 65536 + cz; }
  has(cx, cz) { const w = this.world; if (this.game.dungeon) return !!w.regionAt(cx * C + 8, cz * C + 8); for (const [a, b] of [[-6, -6], [C + 6, -6], [-6, C + 6], [C + 6, C + 6]]) if (!w.regionAt(cx * C + a, cz * C + b)) return false; return true; }
  // What's changed in a block: the piece it's in, and any whose edge it's on.
  changed(x, z) { const r = 1; for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, -r], [r, -r], [-r, r]]) { const k = this.key(Math.floor((x + a) / C), Math.floor((z + b) / C)); if (this.chunks.has(k)) this.dirty.add(k); } }
  all() { for (const k of this.chunks.keys()) this.dirty.add(k); }
  update(x, z, budget = 7) {
    // (Gone down, or come up, or on to another floor: it's all to be made anew.)
    const at = this.game.dungeon?.data ?? null; if (at !== this.where) { this.where = at; for (const [k, c] of [...this.chunks]) this.drop(k, c); this.queue = []; budget = 400; }
    const t0 = performance.now(), cx = Math.floor(x / C), cz = Math.floor(z / C); let made = 0;
    // (A town's signs are only written once it's awake.)
    const signs = this.game.signIcons?.size ?? 0; if (signs !== this.signs) { this.signs = signs; if (signs) for (const [k, c] of this.chunks) if (c.blank) this.dirty.add(k); }
    if (this.dirty.size) { for (const k of [...this.dirty].sort((a, b) => this.far(a, cx, cz) - this.far(b, cx, cz))) { this.dirty.delete(k); const c = this.chunks.get(k); if (c) { this.build(c.cx, c.cz); made++; } if (performance.now() - t0 > budget * 2) break; } }
    if (cx !== this.cx || cz !== this.cz || !this.queue.length) {
      this.cx = cx; this.cz = cz; this.queue = []; for (let b = -this.R; b <= this.R; b++) for (let a = -this.R; a <= this.R; a++) if (Math.hypot(a, b) <= this.R + 0.3 && !this.chunks.has(this.key(cx + a, cz + b))) this.queue.push([cx + a, cz + b, Math.hypot(a, b)]); this.queue.sort((p, q) => q[2] - p[2]);
      for (const [k, c] of this.chunks) if (Math.max(Math.abs(c.cx - cx), Math.abs(c.cz - cz)) > this.R + 1) this.drop(k, c);
    }
    while (this.queue.length && performance.now() - t0 < budget) { const [a, b] = this.queue.pop(); if (!this.has(a, b)) continue; this.build(a, b); made++; }
    let n = 0; for (const p of this.patches.values()) if (p.stale && n < 3 && performance.now() - t0 < budget * 1.6) { this.stand(p); n++; }
    if (made || n) { this.atlas.flush(); this.touch(); this.onLights?.(); } return made + n;
  }
  // The roof of wherever you've gone down into, if you have.
  cave() { const d = this.game.dungeon; if (!d) return null; const id = d.kav ? B.kav_wall : d.T?.wall ?? B.stone; return { floor: FY, id, name: BLOCKS[id].name, flat: !!d.kav }; }
  far(k, cx, cz) { const c = this.chunks.get(k); return c ? Math.hypot(c.cx - cx, c.cz - cz) : 99; }
  touch() { this.px.fresh(this.px.now); this.px.fresh(this.px.next); }
  mesh(g, m) { const q = new THREE.Mesh(g, m); q.matrixAutoUpdate = false; q.castShadow = q.receiveShadow = true; this.scene.add(q); this.px.adopt(q); return q; }
  build(cx, cz) {
    const k = this.key(cx, cz), old = this.chunks.get(k), got = meshChunk(this.world, cx, cz, this.atlas, this.cave(), { signs: this.game.signIcons, placed: this.game.placed }), { bag, wet } = got, c = { cx, cz, things: got.things, lights: got.lights, live: got.live, blank: !!got.live.blank, meshes: [] }; if (old) for (const m of old.meshes) { this.scene.remove(m); m.geometry.dispose(); }
    if (bag.k) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bag.p), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(bag.uv), 2)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bag.n), 4, true)); g.setAttribute('tangent', new THREE.BufferAttribute(new Int8Array(bag.t), 4, true)); g.setAttribute('mark', new THREE.BufferAttribute(new Uint8Array(bag.m), 4, true)); g.setAttribute('edges', new THREE.BufferAttribute(new Uint8Array(bag.e), 4)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(bag.ix), 1)); g.computeBoundingSphere(); c.meshes.push(this.mesh(g, this.atlas.material)); }
    if (wet.k) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(wet.p), 3)); g.setAttribute('shore', new THREE.BufferAttribute(new Float32Array(wet.s), 1)); g.setIndex(wet.ix); g.computeBoundingSphere(); const q = this.mesh(g, this.water.mesh.material); q.castShadow = false; c.meshes.push(q); }
    this.chunks.set(k, c); const p = this.patch(cx, cz); p.stale = true; this.hang(k, c, old);
  }
  patch(cx, cz) { const a = Math.floor(cx / D), b = Math.floor(cz / D), k = this.key(a, b); let p = this.patches.get(k); if (!p) this.patches.set(k, (p = { k, a, b, heaps: [], fires: [], stale: true, x: (a + 0.5) * D * C * S, z: (b + 0.5) * D * C * S })); return p; }
  drop(k, c) { for (const m of c.meshes) { this.scene.remove(m); m.geometry.dispose(); } this.chunks.delete(k); this.dirty.delete(k); this.hang(k, null, c); const p = this.patch(c.cx, c.cz); p.stale = true; }
  // Everything that stands still in a patch, gathered by kind.
  stand(p) {
    p.stale = false; for (const q of p.heaps) { this.scene.remove(q); q.dispose(); } for (const f of p.fires) this.fire.sources.delete(f); p.heaps = []; p.fires = []; const by = new Map(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), miss = []; let any = false;
    for (let b = 0; b < D; b++) for (let a = 0; a < D; a++) { const c = this.chunks.get(this.key(p.a * D + a, p.b * D + b)); if (!c) continue; any = true; for (const t of c.things) {
      let name = t.m, tint = '', kx = t.k ?? 1, ky = t.ky ?? kx, kz = t.kz, x = t.x, y = t.y, z = t.z, rot = t.rot; if (t.tree) { if (this.busy.has(`${t.x},${t.y},${t.z}`)) continue; name = (TREES[t.tree] ?? ['oak'])[0]; const l = t.leaf?.slice(7); tint = LEAFY[l] ? l : ''; if (!t.leaf) name = 'deadtree'; const g = have(name), h = Math.abs(Math.imul(t.x, 73856093) ^ Math.imul(t.z, 19349663)); x = (t.x + 0.5) * S; z = (t.z + 0.5) * S; y = up(t.y) + t.dy - 0.05; rot = (h % 628) / 100; ky = g ? ((t.high + 0.35) * V) / g.box.max.y : 1; kx = ky * (t.tree === 'jungle' ? 0.8 : 0.92 + (h % 17) / 100); }
      const g = have(name); if (!g) { miss.push(name); continue; } const e = `${name}|${tint}`; if (!by.has(e)) by.set(e, { g, tint, list: [] }); by.get(e).list.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), Q.setFromAxisAngle(UP, rot).clone(), new THREE.Vector3(kx, ky, kz ?? kx))); } }
    if (!any) this.patches.delete(p.k);
    for (const n of new Set(miss)) load(n).then((g) => { if (g) p.stale = true; });
    for (const { g, tint, list } of by.values()) { for (const q of g.parts) { const mat = tint ? dye(q.material, tint, (c) => (green(c) ? LEAFY[tint] : null)) : q.material, i = new THREE.InstancedMesh(q.geometry, mat, list.length); list.forEach((w, n) => i.setMatrixAt(n, M.multiplyMatrices(w, q.matrixWorld))); i.castShadow = q.castShadow; i.receiveShadow = true; i.matrixAutoUpdate = false; i.computeBoundingSphere(); i.small = SMALL.test(g.name); this.scene.add(i); this.px.adopt(i); p.heaps.push(i); } if (list.length < 40) for (const w of list) p.fires.push(...this.fire.add(g.scene, { at: w })); }
  }
  // Doors and lids: each its own, for they move.
  hang(k, c, old) {
    const now = new Set(); for (const t of c?.live ?? []) { const id = t.cell.join(); now.add(id); const o = this.live.get(id); if (o && o.m === t.m && o.rot === t.rot && o.x === t.x && o.z === t.z) continue; if (o) this.unhang(id, o); const q = { ...t, id, open: this.openAt(t), swing: 0, chunk: k }; this.live.set(id, q); load(t.m).then((g) => { if (!g || this.live.get(id) !== q) return; q.obj = copy(g); q.obj.position.set(q.x, q.y, q.z); q.obj.rotation.order = 'YXZ'; q.obj.scale.setScalar(q.k ?? 1); q.lid = q.obj.getObjectByName('lid'); this.scene.add(q.obj); this.px.adopt(q.obj); this.pose(q); this.touch(); }); }
    for (const t of old?.live ?? []) { const id = t.cell.join(); if (!now.has(id) && this.live.get(id)?.chunk === k) this.unhang(id, this.live.get(id)); }
  }
  unhang(id, o) { if (o.obj) { if (o.loose) this.px.remove(o.obj); this.scene.remove(o.obj); } this.live.delete(id); }
  openAt(t) { return t.kind === 'door' ? (this.world.getState(...t.cell) ? 1 : 0) : 0; }
  pose(o) { const e = o.open * o.open * (3 - 2 * o.open); if (o.kind === 'door') o.obj.rotation.y = o.rot + e * 1.72; else { o.obj.rotation.y = o.rot; if (o.lid) o.lid.rotation.x = -1.75 * e; } o.obj.updateMatrixWorld(true); }
  lids = new Map(); // which are held open, and till when
  tick(dt, clock, x, z) {
    for (const o of this.live.values()) { if (!o.obj) continue; const want = o.kind === 'door' ? this.openAt(o) : (this.lids.get(o.id) ?? 0) > clock ? 1 : 0; if (want === o.open) { if (o.loose && (o.rest = (o.rest ?? 0) + dt) > 0.4) { o.loose = false; this.px.dyn = this.px.dyn.filter((d) => d.obj !== o.obj); o.obj.traverse((q) => q.layers.set(0)); this.touch(); } continue; }
      if (!o.loose) { o.loose = true; this.px.moving(o.obj); } o.rest = 0; const d = want - o.open; o.open += Math.sign(d) * Math.min(Math.abs(d), dt * (o.kind === 'door' ? 2.6 : 3)); this.pose(o); }
    for (const p of this.patches.values()) { const d = Math.max(0, Math.hypot(p.x - x, p.z - z) - 22); for (const q of p.heaps) if (q.small) { const v = d < 14; if (q.visible !== v) { q.visible = v; this.stir = true; } } }
    if (this.stir) { this.stir = false; this.touch(); }
    for (const f of this.falling) this.fall(f, dt); this.falling = this.falling.filter((f) => !f.gone);
  }
  lights() { const l = []; for (const c of this.chunks.values()) l.push(...c.lights); return l; }
  // A tree that's been cut: it groans, goes over away from who cut it, and lies a moment.
  fell(x, y, z, fx, fz) { const c = this.chunks.get(this.key(Math.floor(x / C), Math.floor(z / C))), t = c?.things.find((q) => q.tree && q.x === x && q.z === z && y >= q.y && y < q.y + q.trunk); if (!t) return false; const name = (TREES[t.tree] ?? ['oak'])[0], g = have(t.leaf ? name : 'deadtree') ?? have('oak'); if (!g) return false; const o = copy(g), l = t.leaf?.slice(7), h = Math.abs(Math.imul(t.x, 73856093) ^ Math.imul(t.z, 19349663)), ky = ((t.high + 0.35) * V) / g.box.max.y; if (LEAFY[l]) o.traverse((q) => { if (q.isMesh) q.material = dye(q.material, l, (e) => (green(e) ? LEAFY[l] : null)); });
    const root = new THREE.Group(); root.position.set((x + 0.5) * S, up(t.y) + t.dy, (z + 0.5) * S); o.rotation.y = (h % 628) / 100; o.scale.set(ky * (0.92 + (h % 17) / 100), ky, ky * (0.92 + (h % 17) / 100)); root.add(o); this.scene.add(root); this.px.moving(root); this.falling.push({ root, a: 0, v: 0.12, axis: new THREE.Vector3(fz, 0, -fx).normalize(), t: 0, high: t.high * V }); return true; }
  fall(f, dt) { f.t += dt; if (f.a < 1.5) { f.v += Math.sin(f.a + 0.08) * dt * 3.4; f.a = Math.min(1.5, f.a + f.v * dt); f.root.quaternion.setFromAxisAngle(f.axis, f.a); if (f.a >= 1.5) { f.down = f.t; f.landed?.(); } } else if (f.t - f.down > 1.1) { f.root.scale.multiplyScalar(Math.max(0.01, 1 - dt * 3)); f.root.position.y -= dt * 0.5; if (f.t - f.down > 1.9) { this.px.remove(f.root); this.scene.remove(f.root); f.gone = true; } } }
}
void BLOCKS; void kindOf;
