// Things set out where they are. A chest's contents lie in the chest; your
// pack's unrolled on the ground; a trader's goods are on a cloth between you;
// a bench has on it what could be made there. You bend down to look, and your
// own hand picks things up and puts them down. It's the game's own windows
// that do the work underneath: they're just not drawn as windows.
import * as THREE from 'three';
import { S, V, kindOf, up } from './grid.js';
import { lettered, folded } from './deeds.js';
import { slotClick } from '../../src/ui/windows.js';
import { ITEMS, WEAR_SLOTS } from '../../src/world/items.js';
import { countFrom, craftSources } from '../../src/game/invtools.js';
import { anyName } from '../../src/game/inventory.js';
import { cube } from './flat.js';
import { faceTexels } from '../../src/render/textures.js';
import { itemIcon } from '../../src/render/sprites.js';
import { drawText, textWidth } from '../../src/render/font.js';

const v = new THREE.Vector3(), v2 = new THREE.Vector3(), M4 = new THREE.Matrix4(), UPV = new THREE.Vector3(0, 1, 0), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = (k) => k * k * (3 - 2 * k), rnd = (i, s = 0) => { const q = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return q - Math.floor(q); };

// A length of cloth, woven dot by dot: hems, folds, a strap of leather sewn
// across it with loops, stains.
const cloths = new Map();
function cloth(w, h, o) {
  const id = `${w}|${h}|${o.color}|${o.strap}|${o.trim}`; let t = cloths.get(id); if (t) return t; const c = document.createElement('canvas'), k = 74; c.width = Math.round(w * k); c.height = Math.round(h * k); const g = c.getContext('2d'), I = g.createImageData(c.width, c.height), D = I.data, base = parseInt(o.color.slice(1), 16), B = [base >> 16, (base >> 8) & 255, base & 255], T = parseInt((o.trim ?? '#c8a050').slice(1), 16), Tr = [T >> 16, (T >> 8) & 255, T & 255];
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) { const e = Math.min(x, y, c.width - 1 - x, c.height - 1 - y), i = (y * c.width + x) * 4; let q = 1 + ((x + y) % 4 === 0 ? 0.05 : 0) - ((x - y + 400) % 4 === 0 ? 0.04 : 0), C = B; const fold = Math.abs(((x / k) % 0.42) - 0.21), n = Math.sin(x * 0.09 + Math.sin(y * 0.05) * 3) * Math.sin(y * 0.07); if (fold < 0.012) q -= 0.13; else if (fold < 0.03) q += 0.07; if (n > 0.75) q -= 0.06; if (e < 1) q = 0.42; else if (e < 3) q -= 0.16; else if (e === 5 || e === 8) { C = Tr; q = 0.95; } else if (e > 5 && e < 8) { C = (x + y) % 5 < 2 ? Tr : B; q = 0.86; } if (o.strap && Math.abs(y / k - o.strap) < 0.052) { const s = Math.abs(y / k - o.strap); C = [122, 76, 44]; q = s > 0.044 ? 0.5 : s > 0.032 && x % 5 < 3 ? 1.45 : 1 + 0.1 * Math.sin(x * 0.4 + y); } const wild = e < 1 && (x * 7 + y * 13) % 5 === 0; for (let a = 0; a < 3; a++) D[i + a] = clamp(C[a] * q, 0, 255); D[i + 3] = wild ? 0 : 255; }
  g.putImageData(I, 0, 0); t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; cloths.set(id, t); return t;
}

// The game's picture of a thing at one, two or three times its size, its
// steps smoothed as a pen would, and its shadow on the cloth under it.
const drawn = new Map();
function drawing(key, z) {
  const id = `${key}|${z}`; let r = drawn.get(id); if (r) return r; const it = ITEMS[key], f = it?.kind === 'block' && it.block !== undefined && kindOf(it.block).cube ? faceTexels(it.block, 0) : null; if (f?.top && f.front) { // (a block's a small block)
    const q = cube(f.top, f.front, 6 * z + 1), W = q.w, G = q.h, o = new Uint32Array(W * G); for (let y = 0; y < G; y++) for (let x = 0; x < W; x++) o[(G - 1 - y) * W + x] = q.d[y * W + x]; const t = new THREE.DataTexture(new Uint8Array(o.buffer), W, G); t.needsUpdate = true; r = { t, w: W, h: G }; drawn.set(id, r); return r;
  }
  const c = itemIcon(key), w0 = c.width, h0 = c.height, s = new Uint32Array(c.getContext('2d').getImageData(0, 0, w0, h0).data.buffer.slice(0)), at = (x, y) => (x < 0 || y < 0 || x >= w0 || y >= h0 ? 0 : s[y * w0 + x]), w = w0 * z, h = h0 * z, d = new Uint32Array(w * h);
  for (let y = 0; y < h0; y++) for (let x = 0; x < w0; x++) { const e = at(x, y), u = at(x, y - 1), l = at(x - 1, y), a = at(x + 1, y), b = at(x, y + 1); for (let j = 0; j < z; j++) for (let i = 0; i < z; i++) { let q = e; if (z > 1 && u !== b && l !== a) { const L = i === 0, R = i === z - 1, T = j === 0, B = j === z - 1; if (T && L && l === u) q = l; else if (T && R && u === a) q = a; else if (B && L && l === b) q = l; else if (B && R && b === a) q = a; } d[(y * z + j) * w + x * z + i] = q; } }
  const W = w + 4, G = h + 4, o = new Uint32Array(W * G); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (d[y * w + x] >>> 24 < 90) continue; const X = x + z, Y = y + z + 1; if (z > 1 && Y < G && X < W) o[(G - 1 - Y) * W + X] = 0xff14182a; } for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = d[y * w + x]; if (q >>> 24 >= 90) o[(G - 1 - y) * W + x] = (q | 0xff000000) >>> 0; }
  const t = new THREE.DataTexture(new Uint8Array(o.buffer), W, G); t.needsUpdate = true; r = { t, w: W, h: G }; drawn.set(id, r); return r;
}

const BIN = { barrel: { high: 0.8, wide: 0.56 }, crate: { high: 0.68, wide: 0.74 } }; // how deep, and how wide inside

// ---- the ways of setting things out. Each says where to look from, and what
// lies where (`spots`).
class Mat { // a cloth, somewhere, with rows of places on it. `o`: its middle; u: to the right; f: away from who's looking
  constructor(sp, o, u, f, w, h, look, n = null) { const near = !!n; n ??= UPV; Object.assign(this, { sp, o, u, f, w, h, n, near }); const g = new THREE.PlaneGeometry(w, h, 14, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / w, y = p.getY(i) / h, e = Math.max(Math.abs(x), Math.abs(y)); p.setZ(i, e > 0.46 ? 0.004 : 0.012 + 0.008 * Math.sin(x * 21 + y * 9) * Math.sin(y * 17)); } g.computeVertexNormals(); this.m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: cloth(w, h, look), side: THREE.DoubleSide, alphaTest: 0.5 })); this.m.matrixAutoUpdate = false; this.m.receiveShadow = !near; this.m.frustumCulled = false; this.k = 0; this.lay(); if (near) { sp.tray.add(this.m); sp.W.px.adopt(this.m); } else { sp.W.scene.add(this.m); sp.W.crowd.join(this.m); } }
  lay() { const k = ease(this.k), o = v.copy(this.o).addScaledVector(this.f, (this.h / 2) * (k - 1)); M4.makeBasis(this.u.clone(), this.f.clone().multiplyScalar(Math.max(0.02, k)), this.n); M4.setPosition(o); this.m.matrix.copy(M4); this.m.updateMatrixWorld(true); }
  at(x, y, z = 0.02) { return this.o.clone().addScaledVector(this.u, x).addScaledVector(this.f, y).addScaledVector(this.n, z); }
  update(dt) { if (this.k < 1) { this.k = Math.min(1, this.k + dt * 3.6); this.lay(); } }
  drop() { if (this.near) this.m.removeFromParent(); else this.sp.gone(this.m); this.m.geometry.dispose(); this.m.material.dispose(); }
}
// Your own pack, unrolled: the belt's nine along the strap nearest you, the
// rest above it, what you're wearing folded at the left.
class Pack {
  constructor(sp, mat, win, worn, step = 0.142) { Object.assign(this, { sp, mat, win, worn, step }); }
  spots(out) {
    const W = this.sp.W, p = W.game.player, m = this.mat, n = p.inv.length, step = this.step, x0 = -4 * step + (this.worn ? 0.12 : 0); for (let i = 0; i < n; i++) { const c = i % 9, r = Math.floor(i / 9), y = -m.h / 2 + (r === 0 ? 0.105 : 0.115 + r * step); out.push({ id: `p${i}`, at: m.at(x0 + c * step, y), slots: p.inv, i, size: step * 0.98, item: p.inv[i]?.item, count: p.inv[i]?.count, belt: r === 0, on: i === p.selected, click: (ck) => (this.win.kind === 'gift' ? this.win.give(i, W.game) : this.win.kind === 'trade' ? this.win.sell(i, W.game, ck.shift) : this.win.kind === 'inventory' ? this.win.click(p, i, ck) : slotClick(W.ui, p.inv, i, ck, this.win.slots ?? null)), note: this.note ? () => this.note(p.inv[i]) : null }); }
    if (this.worn) WEAR_SLOTS.forEach((k, j) => out.push({ id: `w${k}`, at: m.at(-m.w / 2 + 0.12, m.h / 2 - 0.12 - j * ((m.h - 0.22) / 4)), size: 0.155, item: p.equip[k], count: 1, worn: k, click: () => this.win.wearClick(p, k), empty: `${k === 'shield' ? 'off hand' : k}: nothing` }));
  }
}

export class Spread {
  constructor(W) { this.W = W; this.mine = new Set(); this.lit = new THREE.Color(); this.dull = new THREE.Color(); this.hot = new THREE.Color(); this.tray = new THREE.Group(); this.tray.matrixAutoUpdate = false; W.hands.scene.add(this.tray); this.view = null; this.k = 0; this.meshes = new Map(); this.list = []; this.over = null; this.from = { p: new THREE.Vector3(), q: new THREE.Quaternion() }; this.to = { p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 72 }; this.px = 0; this.py = 0; this.peeks = new Map(); }
  gone(o) { const W = this.W; W.scene.remove(o); W.px.dyn = W.px.dyn.filter((d) => d.obj !== o); }
  get window() { const w = this.W.ui.top(); return w && w.modal && w.state !== 'closing' ? w : null; }
  // Somewhere clear in front to lay a cloth: the way they're facing, or as
  // near it as there's room.
  room(w, h, near = 0.32) {
    const W = this.W, b = W.body, g = W.game, best = []; for (let a = 0; a < 8; a++) { const t = W.yaw + [0, 0.5, -0.5, 1, -1, 1.7, -1.7, 3.14][a], f = new THREE.Vector3(-Math.sin(t), 0, -Math.cos(t)), u = new THREE.Vector3(-f.z, 0, f.x); let bad = 0, top = -99; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) { const x = b.x * S + f.x * (near + h * (i / 4)) + u.x * w * (j / 4 - 0.5), z = b.z * S + f.z * (near + h * (i / 4)) + u.z * w * (j / 4 - 0.5), cx = Math.floor(x / S), cz = Math.floor(z / S), cy = Math.round(b.y / V + 6); for (let y = cy; y < cy + 2; y++) { const k = kindOf(g.world.getBlock(cx, y, cz)); if (k.full || (k.b.solid && y === cy)) bad++; } if (!kindOf(g.world.getBlock(cx, cy - 1, cz)).full) bad += 0.5; top = Math.max(top, W.crowd.floor(x / S, cy, z / S)); } best.push({ f, u, t, bad, top: Math.max(top, b.y) }); if (!bad) break; } best.sort((a, c) => a.bad - c.bad); const r = best[0]; r.o = new THREE.Vector3(b.x * S, r.top + 0.015, b.z * S).addScaledVector(r.f, near + h / 2); return r;
  }
  cam(p, look, fov) { this.to.p.copy(p); this.to.q.setFromRotationMatrix(M4.lookAt(p, look, UPV)); this.to.fov = fov; }

  make(w) {
    const W = this.W, make = { container: () => this.chest(w), inventory: () => this.pack(w), trade: () => this.trade(w), craft: () => this.bench(w), gift: () => this.gift(w) }[w.kind]; if (!make) return null; const q = make(); return q ? { w, mats: [], ...q } : null;
  }
  pack(w) { const r = this.room(1.84, 0.84, 0.34), m = new Mat(this, r.o, r.u, r.f, 1.84, 0.84, { color: '#8a7a58', strap: 0.84 - 0.105, trim: '#6a3a2a' }), P = new Pack(this, m, w, true, 0.176); this.cam(r.o.clone().addScaledVector(r.f, -0.24).add(v.set(0, 1.1, 0)), r.o.clone().addScaledVector(r.f, 0.0), 62); return { mats: [m], spots: (out) => P.spots(out) }; }
  // Your pack held open across your lap, while you're bent over something
  // else: square to the eye, along the bottom of what you see.
  lap(w) { const q = this.to.q, u = new THREE.Vector3(1, 0, 0).applyQuaternion(q), f = new THREE.Vector3(0, 1, 0).applyQuaternion(q), n = new THREE.Vector3(0, 0, 1).applyQuaternion(q), o = this.to.p.clone().addScaledVector(n, -0.92).addScaledVector(f, -0.32), m = new Mat(this, o, u, f, 1.4, 0.59, { color: '#8a7a58', strap: 0.59 - 0.105, trim: '#6a3a2a' }, n); return [m, new Pack(this, m, w, false, 0.137)]; }
  // A chest is looked into from its front; a barrel or a crate from wherever.
  chest(w) {
    const W = this.W, g = W.game.world, { x, y, z } = w.pos, live = W.land.live.get(`${x},${y},${z}`), b = W.body, k = kindOf(g.getBlock(x, y, z)), c = new THREE.Vector3((x + 0.5) * S, up(y), (z + 0.5) * S), lid = !!live && live.kind === 'chest', B = BIN[k.name] ?? { high: k.b.solid ? 1.1 : 0.05, wide: 0.74 }, high = lid ? 0.12 : B.high, face = lid ? new THREE.Vector3(-Math.sin(live.rot), 0, -Math.cos(live.rot)) : null; if (lid) c.set(live.x, live.y, live.z);
    // (From the front if there's room to kneel there; else the end you're at.)
    let f = null, best = 1e9; const at = b.camera ?? W.camera.position; for (const [dx, dz] of [[0, 1], [-1, 0], [0, -1], [1, 0]]) { const fr = face ? dx * face.x + dz * face.z : 0.5; if (fr < -0.5) continue; const q = kindOf(g.getBlock(x - dx, y, z - dz)), top = kindOf(g.getBlock(x - dx, y + 1, z - dz)), cost = (q.b.solid ? 4 : 0) + (top.b.solid ? 4 : 0) + (lid ? (1 - fr) * 1.5 : 0) + Math.hypot(c.x - dx * 0.8 - at.x, c.z - dz * 0.8 - at.z); if (cost < best) { best = cost; f = new THREE.Vector3(dx, 0, dz); } }
    const u = new THREE.Vector3(-f.z, 0, f.x), end = lid && Math.abs(f.dot(face)) < 0.5; this.cam(c.clone().addScaledVector(f, -0.72).add(v.set(0, high + (lid ? 1.16 : 1), 0)), c.clone().addScaledVector(f, lid ? -0.24 : -0.4).add(v.set(0, high, 0)), 66); if (end) this.to.p.addScaledVector(face, -0.3); const [m, P] = this.lap(w);
    const n = w.slots.length, cols = n > 18 ? 9 : n > 9 ? (end ? 3 : 6) : 3, rows = Math.ceil(n / cols), wide = lid ? (end ? 0.5 : 0.94) : B.wide, deep = lid ? (end ? 0.94 : 0.5) : B.wide * 0.92;
    return { mats: [m], held: m, keep: () => { if (lid) W.land.lids.set(live.id, W.clock + 0.4); }, spots: (out) => { P.spots(out); this.inside(out, w.slots, { c, u, f, cols, rows, wide, deep, high, lid }, (i, ck) => slotClick(W.ui, w.slots, i, ck, W.game.player.inv)); } };
  }
  // What's in it, in rows, the far ones raised a little so they're all seen.
  inside(out, slots, q, click) { for (let i = 0; i < slots.length; i++) { const cx = i % q.cols, r = Math.floor(i / q.cols), at = q.c.clone().addScaledVector(q.u, ((cx + 0.5) / q.cols - 0.5) * q.wide).addScaledVector(q.f, (0.5 - (r + 0.5) / q.rows) * q.deep); at.y += q.high + (q.lid ? (q.rows - 1 - r) * 0.075 : 0); out.push({ id: `c${i}`, at, slots, i, size: Math.min(q.wide / q.cols, (q.deep / q.rows) * 1.1), item: slots[i]?.item, count: slots[i]?.count, click: click && ((ck) => click(i, ck)), stood: true }); } }
  // A trader's cloth beyond yours, them behind it. A click on their thing
  // buys it; on one of yours, sells it.
  trade(w) {
    const W = this.W, g = W.game, n = w.npc, b = W.body, tx = (n.x + 0.5) * S - b.x * S, tz = (n.z + 0.5) * S - b.z * S; W.yaw = Math.atan2(-tx, -tz); let r = this.room(1.4, 1.3, 0.3); const goods = () => w.list(g); const list = goods(), cols = 9, rows = Math.max(2, Math.min(4, Math.ceil(list.length / cols))), h2 = 0.19 + rows * 0.24, base = r.o.clone().addScaledVector(r.f, -(0.3 + 0.65)); this.cam(base.clone().add(v.set(0, 1.2, 0)), base.clone().addScaledVector(r.f, 0.72), 66); const [m, P] = this.lap(w), t = new Mat(this, base.clone().addScaledVector(r.f, 0.72 + h2 / 2), r.u, r.f, 1.72, h2, { color: '#7a2f3c', trim: '#d8b058' });
    P.note = (s) => { if (!s || s.item === 'coin') return []; if (!w.wants(s.item, g)) return [['No use to them', '#b8a8a0']]; const pr = w.sellPrice(s.item, g), sh = w.shop(g); return pr <= 0 ? [['They have all they want of it', '#b8a8a0']] : sh && sh.purse.get() < pr ? [[`Worth ¤${pr}: more than they have`, '#ffb080']] : [[`They'd give ¤${pr}`, '#a8e090']]; };
    let page = 0; w.onWheel = (d) => { page = Math.max(0, Math.min(Math.ceil(goods().length / (cols * rows)) - 1, page + Math.sign(d))); };
    return { mats: [m, t], held: m, person: n, spots: (out) => { P.spots(out); const sh = w.shop(g), coins = g.player.inv.reduce((a, s) => a + (s && s.item === 'coin' ? s.count : 0), 0); goods().slice(page * cols * rows, (page + 1) * cols * rows).forEach((k, i) => { const pr = w.price(k, g), base0 = w.basePrice(k, g); out.push({ id: `s${i}`, at: t.at(((i % cols) - (cols - 1) / 2) * 0.17, h2 / 2 - 0.17 - Math.floor(i / cols) * 0.24), size: 0.165, item: k, count: sh.store[k], tag: `¤${pr}`, tagc: coins >= pr ? (base0 > pr ? '#a8e090' : '#f8e0a0') : '#ff9080', click: (ck) => { w.buy(k, g, ck.shift ? 5 : 1); }, note: () => [[base0 > pr ? `¤${pr}, down from ¤${base0}` : `¤${pr}`, coins >= pr ? '#a8e090' : '#ff9080']] }); }); }, says: () => [`¤${coinsOf(g)} yours`, `¤${Math.floor(w.shop(g)?.purse.get() ?? 0)} theirs`] };
  }
  // Something of yours to give somebody: your pack held open before them.
  gift(w) { const W = this.W, n = w.npc, e = W.camera.position, h = new THREE.Vector3((n.x + 0.5) * S, W.body.y + 0.95, (n.z + 0.5) * S), P0 = new THREE.Vector3(W.body.x * S, W.body.y + 1.5, W.body.z * S); void e; if (Math.hypot(h.x - P0.x, h.z - P0.z) < 0.3) h.x += 0.5; this.cam(P0, h, 66); const [m, P] = this.lap(w); return { mats: [m], held: m, person: n, spots: (out) => P.spots(out) }; }
  // A bench, and what could be made at it: whole and bright if you've what it
  // takes, dim if you haven't. Making it's a few blows of the hand.
  bench(w) {
    const W = this.W, g = W.game, hit = W.hit, hand = w.station === 'hand'; const wide = hand ? 1.5 : 1.52, deep = hand ? 0.72 : 0.74, cols = hand ? 10 : 9, rows = 4, step = (wide - 0.12) / cols; let m; if (!hand && hit && kindOf(hit.id).b.solid) { const e = new THREE.Vector3(W.body.x * S, W.body.y + 1.5, W.body.z * S), c = new THREE.Vector3((hit.x + 0.5) * S, up(hit.y) + 0.35, (hit.z + 0.5) * S); if (Math.hypot(c.x - e.x, c.z - e.z) < 0.4) c.z -= 0.6; this.cam(e, c, 66); const q = this.to.q, ax = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(q), u = ax(1, 0, 0), f = ax(0, 1, 0), n = ax(0, 0, 1); m = new Mat(this, e.clone().addScaledVector(n, -1.0).addScaledVector(f, -0.22), u, f, wide, deep, { color: '#6a5a4a', trim: '#a88850' }, n); } else { const r = this.room(wide, deep); m = new Mat(this, r.o, r.u, r.f, wide, deep, { color: '#6a5a4a', trim: '#a88850' }); this.cam(r.o.clone().addScaledVector(r.f, -0.24).add(v.set(0, 0.92, 0)), r.o.clone(), 62); }
    let page = 0, order = null, at = 0; const all = () => { if (!order || W.clock - at > 0.5) { at = W.clock; const inv = craftSources(g), old = order; const can = new Map(w.recipes.map((r) => [r, w.canCraft(inv, r)])); if (!old || W.clock - (this.made ?? -9) > 2.5) order = [...w.recipes].sort((a, b) => (can.get(b) ? 1 : 0) - (can.get(a) ? 1 : 0)); order.can = can; } return order; };
    w.onWheel = (d) => { page = Math.max(0, Math.min(Math.ceil(w.recipes.length / (cols * rows)) - 1, page + Math.sign(d))); };
    return { mats: [m], held: hand ? null : m, says: () => { const n = Math.ceil(w.recipes.length / (cols * rows)); return n > 1 ? [`${page + 1} of ${n}`] : []; }, spots: (out) => { const L = all(), inv = craftSources(g); L.slice(page * cols * rows, (page + 1) * cols * rows).forEach((r, i) => { const ok = L.can.get(r); out.push({ id: `r${i}`, at: m.at(((i % cols) - (cols - 1) / 2) * step, deep / 2 - 0.15 - Math.floor(i / cols) * ((deep - 0.24) / (rows - 1))), size: Math.min(0.15, step * 0.98), item: r.out, count: r.n, dim: !ok, one: true, click: (ck) => { if (!ok) { g.audio?.play('error'); return; } this.made = W.clock; this.hammer = 0.5; const at3 = this.over?.at; w.craft(r, g, ck.shift ? 5 : 1); order.can.set(r, w.canCraft(craftSources(g), r)); if (at3) W.motes.spray(at3.clone().setY(at3.y + 0.06), 16, ['#ffe070', '#ffb040', '#fff4c0', '#c8a878'], { speed: 1.3, up: 1.6, glow: true, life: 0.45, size: 0.016 }); }, note: () => [...Object.entries(r.in).map(([k, n]) => { const have = countFrom(inv, k); return [`${have}/${n} ${anyName(k) || ITEMS[k]?.name || k}`, have >= n ? '#a8e090' : '#ff9080']; }), ...(w.ranked(r) ? [[`Smithing rank ${w.ranked(r)}`, '#ff9080']] : [])] }); }); } };
  }

  // ---- every frame
  update(dt) {
    const W = this.W, w = this.window; if (this.view && this.view.w !== w) this.shut(); if (w && !this.view ) { const q = this.make(w); if (q) { this.view = q; this.k = Math.max(this.k, 0.001); W.input.mouse.x = 256; W.input.mouse.y = 170; } }
    W.busy = this.view ? this.view.w.kind : W.talk?.window ? 'talk' : null; this.k = clamp(this.k + (this.view ? dt * 3.2 : -dt * 4)); this.hammer = Math.max(0, (this.hammer ?? 0) - dt); const want = new Map(); this.list = []; if (this.view) { this.view.keep?.(); for (const m of this.view.mats) m.update(dt); if (this.view.mats.every((m) => m.k > 0.55)) this.view.spots(this.list); }
    this.point(); this.mine = new Set(this.list); for (const s of this.list) want.set(s.id, s); this.peep(want, dt); this.show(want, dt); const h = W.hands; if (this.view) { const cs = W.ui.cursorStack; h.busy = { x: this.px, y: this.py, item: cs?.item ?? null, pose: cs ? 'hold' : this.over?.item ? 'grab' : 'open', hammer: this.hammer, down: W.input.mouse.down, left: this.edge() }; if (this.view.w) this.view.w.hoverSlot = this.over?.slots ? { slots: this.over.slots, i: this.over.i } : null; } else if (h.busy && !W.talk?.window && !W.board?.on) h.busy = null;
  }
  // Where the other hand has hold of the cloth, if it does.
  edge() { const m = this.view.held; if (!m || this.k < 0.5) return null; const W = this.W, H = W.rows; return W.deeds.spot(m.at(-m.w / 2 + 0.01, -0.2), Math.round(H * W.camera.aspect), H); }
  shut() { for (const m of this.view.mats) m.drop(); this.view = null; this.over = null; }
  // Chests somebody else has open, near by: one sees what they've got in them.
  peep(want) {
    const W = this.W, c = W.camera.position, w = W.game.world, bx = Math.floor(W.body.x), bz = Math.floor(W.body.z), by = Math.round(W.body.y / V + 6); if (W.clock - (this.looked ?? -9) > 0.7) { this.looked = W.clock; this.bins = []; for (let x = bx - 3; x <= bx + 3; x++) for (let z = bz - 3; z <= bz + 3; z++) for (let y = by - 1; y <= by + 1; y++) { const k = kindOf(w.getBlock(x, y, z)); if (BIN[k.name]) this.bins.push([x, y, z, BIN[k.name]]); } }
    for (const [x, y, z, B] of this.bins) { if (this.view?.w.pos && this.view.w.pos.x === x && this.view.w.pos.z === z && this.view.w.pos.y === y) continue; const slots = w.getContainer?.(x, y, z); if (!slots) continue; const out = []; this.inside(out, slots, { c: v.set((x + 0.5) * S, up(y), (z + 0.5) * S).clone(), u: new THREE.Vector3(1, 0, 0), f: new THREE.Vector3(0, 0, -1), cols: 3, rows: Math.ceil(slots.length / 3), wide: B.wide, deep: B.wide * 0.92, high: B.high }, null); for (const s of out) want.set(`${x},${y},${z}|${s.id}`, s); }
    for (const [id, till] of W.land.lids) { if (till < W.clock) continue; const o = W.land.live.get(id); if (!o || o.kind !== 'chest' || (o.open ?? 0) < 0.3 || Math.hypot(o.x - c.x, o.z - c.z) > 6) continue; const [x, y, z] = o.cell; if (this.view?.w.kind === 'container' && this.view.w.pos.x === x && this.view.w.pos.z === z && this.view.w.pos.y === y) continue; const slots = W.game.world.getContainer?.(x, y, z); if (!slots) continue; const f = new THREE.Vector3(-Math.sin(o.rot), 0, -Math.cos(o.rot)), u = new THREE.Vector3(-f.z, 0, f.x), out = []; const cols = slots.length > 18 ? 9 : slots.length > 9 ? 6 : 3; this.inside(out, slots, { c: new THREE.Vector3(o.x, o.y, o.z), u, f, cols, rows: Math.ceil(slots.length / cols), wide: 0.94, deep: 0.5, high: 0.12, lid: true }, null); for (const s of out) want.set(`${id}|${s.id}`, s); }
  }
  point() {
    const W = this.W, m = W.input.mouse, H = W.rows, wide = Math.round(H * W.camera.aspect); this.px = (wide - 512) / 2 + m.x; this.py = (H - 288) / 2 + m.y; this.over = null; if (!this.view || this.k < 0.6) return; let best = 1e9; for (const s of this.list) { const p = W.deeds.spot(v.copy(s.at).setY(s.at.y + s.size * 0.25), wide, H), q = p && W.deeds.spot(v.copy(s.at).setY(s.at.y + s.size * 0.25).addScaledVector(v2.setFromMatrixColumn(W.camera.matrixWorld, 0), s.size * 0.5), wide, H); if (!q) continue; s.sx = p[0]; s.sy = p[1]; s.sr = q[0] - p[0]; const d = Math.hypot(this.px - p[0], this.py - p[1]); if (d < Math.max(9, s.sr * 1.25) && d < best) { best = d; this.over = s; } }
  }
  // The things themselves. Before you they're drawings, as what's in your hand
  // is, dot for dot with the view: a pile shows the next one behind. In
  // somebody else's chest, across the room, they've their own thickness.
  show(want, dt) {
    const W = this.W, H = W.rows, wide = Math.round(H * W.camera.aspect); for (const [id, o] of this.meshes) { const s = want.get(id); if (!s || !s.item || s.item !== o.item || Math.min(3, s.count || 1) !== o.n || o.near !== this.mine.has(s)) { this.away(o); this.meshes.delete(id); } } let made = 0;
    const sun = W.hands.fill.color; this.lit.copy(sun).multiplyScalar(1.02); this.dull.copy(sun).multiplyScalar(0.5); this.hot.copy(sun).multiplyScalar(1.22);
    for (const [id, s] of want) {
      if (!s.item) continue; let o = this.meshes.get(id); const near = this.mine.has(s); if (!o) { if (!near && made++ > 24) continue; o = { near, item: s.item, n: Math.min(3, s.count || 1), k: 0, up: 0, seed: rnd(id.length * 7 + (s.i ?? 0), 2) }; if (near) { o.m = [W.hands.picture(null, this.lit)]; if (o.n > 1) o.m.push(W.hands.picture(null, this.lit)); } else if (!this.solid(s, o)) continue; this.meshes.set(id, o); }
      const hot = this.over && this.over === s; o.k = Math.min(1, o.k + dt * 6); o.up += ((hot ? 1 : 0) - o.up) * Math.min(1, dt * 18);
      if (near) {
        const p = W.deeds.spot(v.copy(s.at), wide, H), q = p && W.deeds.spot(v.copy(s.at).addScaledVector(v2.setFromMatrixColumn(W.camera.matrixWorld, 0), s.size), wide, H); if (!q) { for (const m of o.m) m.visible = false; continue; }
        const span = q[0] - p[0], c = drawing(s.item, span >= 40 ? 3 : span >= 21 ? 2 : 1), X = Math.round(p[0] - wide / 2 - c.w / 2), Y = Math.round(H / 2 - p[1] - c.h * 0.42 + o.up * 4 + (1 - ease(o.k)) * 14);
        o.m.forEach((m, i) => { m.visible = true; m.material.uniforms.map.value = c.t; m.material.uniforms.tint.value = s.dim ? this.dull : hot && !i ? this.hot : this.lit; W.hands.set(m, X + (i ? 3 : 0), Y + (i ? 3 : 0), c.w, c.h, 0.5 - i * 0.1 + p[1] / 4000); }); continue;
      }
      const c = W.camera.position, a = Math.atan2(c.x - s.at.x, c.z - s.at.z); o.g.position.copy(s.at); o.g.position.y += (1 - ease(o.k)) * 0.12; o.g.rotation.y = Math.round(a / (Math.PI / 2)) * (Math.PI / 2) + (o.block ? 0 : (o.seed - 0.5) * 0.12); o.g.scale.setScalar(0.4 + 0.6 * ease(o.k));
    }
  }
  away(o) { if (o.near) for (const m of o.m) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } else this.gone(o.g); }
  solid(s, o) {
    const W = this.W, one = W.crowd.item(s.item); if (!one) return false; o.g = new THREE.Group(); const block = (o.block = ITEMS[s.item]?.kind === 'block' && one.geometry.attributes.position.count === 24), z = s.size * (block ? 0.6 : 0.98), eye = W.camera.position, lean = clamp(Math.atan2(eye.y - s.at.y, Math.hypot(eye.x - s.at.x, eye.z - s.at.z)) - 0.22, 0.5, 1.5);
    for (let i = 0; i < o.n; i++) { const q = i ? one.clone() : one, r = new THREE.Group(); q.scale.setScalar(z); if (block) { q.position.set(-z / 2, 0, 0); r.position.set((i ? (i === 1 ? 0.24 : -0.1) : 0) * z, i === 2 ? z * 0.98 : 0, (i === 1 ? 0.5 : 0) * z); r.rotation.y = 0.5 + i * 0.35; } else { q.position.set(-z / 2, -z * 0.06, 0); r.rotation.x = -lean; r.position.set((i ? (i - 1.5) * 0.16 : 0) * z, 0.012 + i * 0.012, i * 0.05 * z); r.rotation.z = i ? (i - 1.5) * 0.22 : 0; } r.add(q); o.g.add(r); } o.g.rotation.order = 'YXZ'; W.scene.add(o.g); W.crowd.join(o.g); return true;
  }
  // The eye, bent down to it.
  camera(cam) { this.bend(cam); cam.updateMatrixWorld(true); const e = Math.tan((55 * Math.PI) / 360) / Math.tan((cam.fov * Math.PI) / 360); this.tray.matrix.copy(cam.matrixWorldInverse.copy(cam.matrixWorld).invert()).premultiply(M4.makeScale(e * 1.8, e * 1.8, 1.8)); this.tray.matrixWorldNeedsUpdate = true; }
  bend(cam) {
    if (this.k <= 0) { if (cam.fov !== 72 && !(this.W.talk.k > 0)) { cam.fov = 72; cam.updateProjectionMatrix(); } return; } const k = ease(this.k); cam.position.lerp(this.to.p, k); cam.quaternion.slerp(this.to.q, k); if (this.view?.person) { const top = this.W.rows * 0.2, u = clamp((top - this.py) / top); this.up = (this.up ?? 0) + (u - (this.up ?? 0)) * 0.12; cam.rotateX(this.up * 0.62 * k); } const f0 = this.W.talk.k > 0 ? cam.fov : 72, f = f0 + (this.to.fov - f0) * k; if (Math.abs(cam.fov - f) > 0.05) { cam.fov = f; cam.updateProjectionMatrix(); }
  }
  // A button pressed while bent over: the hand does something. True if it was ours.
  button(b, down, shift) {
    const W = this.W; W.input.mouse.down = b === 0 ? down : W.input.mouse.down; if (!this.view) return false; if (!down || this.k < 0.6) return true; const s = this.over, ck = { button: b, shift, type: 'down', x: 0, y: 0 }; if (s?.click) { s.click(ck); return true; } const cs = W.ui.cursorStack; if (cs) { const f = [-Math.sin(W.yaw), -Math.cos(W.yaw)]; W.game.tossItem(cs.item, b === 2 ? 1 : cs.count, f[0], f[1]); if (b === 2 && cs.count > 1) cs.count--; else W.ui.cursorStack = null; } return true;
  }
  draw(g, w, h) {
    if (!this.view || this.k < 0.7) return; for (const s of this.list) { if (!s.sx) continue; if (s.on) { g.fillStyle = '#f0c860'; g.fillRect(Math.round(s.sx - s.sr * 0.7), Math.round(s.sy + s.sr * 0.95), Math.round(s.sr * 1.4), 1); } if (s.item && s.count > 1 && !s.tag) { const t = String(s.count); lettered(g, t, Math.round(s.sx + s.sr * 0.95 - textWidth(t)), Math.round(s.sy + s.sr * 0.25), '#f8f0dc'); } if (s.tag) lettered(g, s.tag, Math.round(s.sx - textWidth(s.tag) / 2), Math.round(s.sy + s.sr * 0.45), s.tagc); }
    const says = this.view.says?.() ?? []; says.forEach((t, i) => lettered(g, t, 8, 8 + i * 10, '#f4e4b8')); const s = this.over; if (!s) return; let L; if (s.item) { this.W.ui.tooltip = null; this.W.ui.itemTooltip({ item: s.item, count: s.count || 1 }); const all = this.W.ui.tooltip?.lines ?? []; this.W.ui.tooltip = null; L = [[all[0]?.text ?? s.item, '#f8e4a8'], ...(s.note ? s.note() ?? [] : []), ...all.slice(1).reduce((q, l) => { if (/^ {2}\S/.test(l.text) && q.length) q[q.length - 1] = { ...q[q.length - 1], text: `${q[q.length - 1].text} ${l.text.trim()}` }; else q.push(l); return q; }, []).slice(0, 6).filter((l) => !/^Placeable|^Value|^Set it down/.test(l.text)).map((l) => [l.text.replace(/ ?\[[^\]]*(RMB|\[F)[^\]]*\]| · RMB in pack: off hand/g, ''), l.color])]; } else if (s.empty) L = [[s.empty, '#b8b0a8']]; else return;
    // On a tag of hide, off to whichever side the hand isn't.
    const rows = L.flatMap(([t, c]) => folded(t, 30).map((q) => [q, c])), wide = Math.max(...rows.map(([t]) => textWidth(t))) + 14, high = rows.length * 10 + 9, right = s.sx < w * 0.55, x = clamp(Math.round(right ? s.sx + s.sr + 22 : s.sx - s.sr - 22 - wide), 5, w - wide - 5), y = clamp(Math.round(s.sy - high - 4), 6, h - high - 6), px = (a, b, c, d, e) => { g.fillStyle = e; g.fillRect(a, b, c, d); };
    px(x + 1, y, wide - 2, high, '#1a100c'); px(x, y + 1, wide, high - 2, '#1a100c'); px(x + 1, y + 1, wide - 2, high - 2, '#4a3022'); px(x + 1, y + high - 3, wide - 2, 2, '#38231a'); px(x + 1, y + 1, wide - 2, 1, '#6a4a34'); for (let i = 4; i < wide - 5; i += 4) { px(x + i, y + 3, 2, 1, '#9a7448'); px(x + i, y + high - 5, 2, 1, '#8a6440'); } const kx = right ? x + 1 : x + wide - 3, ky = y + high - 5; const ex = Math.round(s.sx + (right ? 1 : -1) * s.sr * 0.5), ey = Math.round(s.sy); for (let i = 0, n = Math.max(Math.abs(ex - kx), Math.abs(ey - ky)); i < n; i++) px(Math.round(kx + ((ex - kx) * i) / n), Math.round(ky + ((ey - ky) * i) / n + Math.sin((i / n) * Math.PI) * 4), 1, 1, i % 3 ? '#c8a878' : '#7a5a38');
    rows.forEach(([t, c], i) => { drawText(g, t, x + 8, y + 7 + i * 10, '#1a100c'); drawText(g, t, x + 7, y + 6 + i * 10, c || '#f4ecd8'); });
  }
}
const coinsOf = (g) => g.player.inv.reduce((a, s) => a + (s && s.item === 'coin' ? s.count : 0), 0);
