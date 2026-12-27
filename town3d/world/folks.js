// Everyone that moves: people put together from a body, a head of hair, a
// beard and a hat, in their own colours; and the creatures. What they're
// doing in the game (going about, sitting, asleep, winding up a blow, reeling
// from one) is how they stand here.
import * as THREE from 'three';
import * as SkeletonUtils from '../vendor/SkeletonUtils.js';
import { DIR, S, V, bedAt, boxes, kindOf, lie, natural, up } from './grid.js';
import { dye, have, load } from './models.js';
import { arm, armOf } from './arms.js';
import { BEASTS } from './beasts.js';
import { finer } from './deeds.js';
import { ITEMS } from '../../src/world/items.js';
import { CREATURE_LOOKS, creatureSheet, itemIcon } from '../../src/render/sprites.js';

// ---- who wears what
const BODY = { plain: 'tunic', tunic: 'tunic', jerkin: 'jerkin', ashwrap: 'jerkin', tidewrap: 'braces', vest: 'vest', doublet: 'noble', tailcoat: 'noble', kaftan: 'robe', toga: 'robe', braces: 'braces', cardigan: 'jerkin', apron: 'apron', baker: 'apron', smith: 'smith', dress: 'dress', shawl: 'bodice', bodice: 'bodice', pinafore: 'pinafore', ballgown: 'gown', noble: 'noble', guard: 'guard', hunter: 'hunter', traveller: 'hunter', mistcloak: 'hunter', plaid: 'jerkin', farmer: 'farmer', fisher: 'braces', miner: 'farmer', poncho: 'poncho', rags: 'rags', skeleton: 'bones' };
const bodyOf = (l) => (/^robe/.test(l.outfit) ? 'robe' : BODY[l.outfit] ?? (l.bottom === 'skirt' || l.bottom === 'gown' ? 'dress' : 'tunic'));
const HAIR = { short: 'short', long: 'long', bald: 'bald', ponytail: 'ponytail', bun: 'bun', braids: 'braids', pigtails: 'braids', curly: 'curly', afro: 'afro', mohawk: 'mohawk', spiky: 'spiky', topknot: 'bun', sidepart: 'sidepart', tonsure: 'grey', bob: 'sidepart', shaggy: 'long', wavy: 'long', buzz: 'grey', undercut: 'mohawk', receding: 'grey', slick: 'short', locs: 'braids', dreads: 'braids', updo: 'bun' };
const HAT = { helmet: 'helmet', galea: 'helmet', ashhelm: 'helmet', shellhelm: 'helmet', kav: 'helmet', miner: 'helmet', straw: 'straw', conehat: 'straw', wide: 'wide', widehat: 'wide', feather: 'wide', bycocket: 'wide', tricorn: 'wide', tophat: 'wide', pointed: 'wide', cap: 'cap', beret: 'cap', fur: 'cap', mushcap: 'cap', bandana: 'bandana', headwrap: 'bandana', turban: 'bandana', headband: 'circlet', laurel: 'circlet', flower: 'circlet', circlet: 'circlet', chef: 'chef', hood: 'hood', cowl: 'hood', ashhood: 'hood', scarf: 'hood', veil: 'hood', bonnet: 'hood', coif: 'hood' };
const SMALLHAT = new Set(['circlet']);
// The letters of the sculpts, by the colour each was made in.
const LETTER = { '4a4a70': 'n', '66689a': 'm', '60f0e8': 'z', '8c9a74': 's', d9a078: 's', '6a4226': 'h', '3a2a2c': 'e', '7a6a4a': 'c', '7a4a5a': 'c', '4e6a86': 'c', '6a5a86': 'c', '7a2a4a': 'c', e6dcc4: 'c', '3a4a7a': 'c', '3c7e46': 'c', '5a6a40': 'c', '7a6a54': 'c', '4a4a62': 'b', '5e3e28': 'o', c8a050: 't', eadfc4: 'y', '8a4a3c': 'a', '7a4c30': 'A', e8d8b8: 'a', '7a2a3a': 'a', '8a3a2a': 'a', '6a5a3c': 'a', b8763a: 'a', '5e5648': 'a', e4dcc2: 'S', '7c7468': 'M', '8c9cb4': 'M', b0604e: 'l', '48301f': 'd', c04838: 'r', e0bc60: 'Y', f4ecda: 'w' };
const hex = (c) => c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join(''), rgb = (h) => { const v = parseInt(h.replace('#', '').slice(0, 6), 16); return [v >> 16, (v >> 8) & 255, v & 255]; };
const lum = (c) => c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15, near = (h, k, to = [255, 240, 220]) => { const c = rgb(h); return c.map((v, i) => v + (to[i] - v) * k); };
function colours(l) {
  const shirt = l.shirt ?? '#7a6a4a', acc = l.accent ?? '#c8a050', pants = l.pants ?? '#4a4a62', c = rgb(shirt), skirt = l.bottom === 'skirt' || /dress|pinafore|bodice|gown/.test(l.outfit); let a = l.vest ?? null; void skirt; if (!a) { const p = rgb(pants); a = Math.abs(lum(p) - lum(c)) > 22 ? pants : `#${hex(c.map((v) => v * 0.55 + (lum(c) > 110 ? -10 : 28)))}`; }
  return { s: l.skin, S: l.skin && l.outfit === 'skeleton' ? null : l.skin, h: l.hair, e: l.eyeColor && l.outfit !== 'skeleton' ? `#${hex(rgb(l.eyeColor).map((v) => v * 0.55))}` : l.eyeColor, c: shirt, b: pants, o: l.shoes, t: acc, a, l: l.skin ? `#${hex(rgb(l.skin).map((v, i) => v * [0.86, 0.6, 0.58][i]))}` : null };
}
const paint = (obj, key, cols) => obj.traverse((q) => { if (q.isMesh) q.material = dye(q.material, key, (mid) => { const k = LETTER[hex(mid)]; return k && cols[k] ? rgb(cols[k]) : null; }); });

const UP = new THREE.Vector3(0, 1, 0), Q = new THREE.Quaternion(), E = new THREE.Euler(), M = new THREE.Matrix4(), v = new THREE.Vector3(), v2 = new THREE.Vector3(), ease = (k) => k * k * (3 - 2 * k), turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const need = (n) => have(n) ?? (load(n), null);

// ---- the things in people's hands: the game's own pictures, a dot thick
const made = new Map();
export function itemMesh(key, atlasOf) { // about 0.55 of a metre, standing on its lower left corner
  let g = made.get(key); if (g !== undefined) return g; const p = atlasOf(key); if (!p) { made.set(key, null); return null; } const { w, h, dot, uv } = p, P = [], U = [], N = [], T = [], I = []; let n = 0; const D = 1 / Math.max(w, h), Z = 0.6 * D, quad = (c, m, t, u) => { for (let i = 0; i < 4; i++) { P.push(...c[i]); U.push(...u[i]); N.push(...m); T.push(...t, 1); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; }, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && dot(x, y) > 100;
  const u0 = uv(0, 0), u1 = uv(w, h); quad([[0, h * D, Z], [0, 0, Z], [w * D, 0, Z], [w * D, h * D, Z]], [0, 0, 1], [1, 0, 0], [u0, [u0[0], u1[1]], u1, [u1[0], u0[1]]]); quad([[w * D, h * D, -Z], [w * D, 0, -Z], [0, 0, -Z], [0, h * D, -Z]], [0, 0, -1], [-1, 0, 0], [[u1[0], u0[1]], u1, [u0[0], u1[1]], u0]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!on(x, y)) continue; const c = uv(x + 0.5, y + 0.5), C4 = [c, c, c, c], X = x * D, Y = (h - y) * D, X1 = X + D, Y1 = Y - D; if (!on(x - 1, y)) quad([[X, Y, -Z], [X, Y1, -Z], [X, Y1, Z], [X, Y, Z]], [-1, 0, 0], [0, 0, 1], C4); if (!on(x + 1, y)) quad([[X1, Y, Z], [X1, Y1, Z], [X1, Y1, -Z], [X1, Y, -Z]], [1, 0, 0], [0, 0, -1], C4); if (!on(x, y - 1)) quad([[X, Y, -Z], [X, Y, Z], [X1, Y, Z], [X1, Y, -Z]], [0, 1, 0], [1, 0, 0], C4); if (!on(x, y + 1)) quad([[X, Y1, Z], [X, Y1, -Z], [X1, Y1, -Z], [X1, Y1, Z]], [0, -1, 0], [1, 0, 0], C4); }
  g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('tangent', new THREE.Float32BufferAttribute(T, 4)); g.setIndex(I); const k = P.length / 3, mark = new Uint8Array(k * 4).fill(255), edges = new Uint8Array(k * 4); g.setAttribute('mark', new THREE.BufferAttribute(mark, 4, true)); g.setAttribute('edges', new THREE.BufferAttribute(edges, 4)); g.computeBoundingSphere(); made.set(key, g); return g;
}
function cube(A, k) { // a block of something, small
  const P = [], U = [], N = [], T = [], I = []; let n = 0; const quad = (c, m, t, f) => { const [u, w] = A.uv(A.square(k.name, f, k.id), 1, 1); [[0, 0], [0, 1], [1, 1], [1, 0]].forEach(([a, b], i) => { P.push(...c[i]); U.push(u + a * A.tu, w + b * A.tv); N.push(...m); T.push(...t, f === 'bottom' ? 1 : -1); }); I.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; }, h = 0.5;
  quad([[0, 1, h], [0, 0, h], [1, 0, h], [1, 1, h]], [0, 0, 1], [1, 0, 0], 'side'); quad([[1, 1, -h], [1, 0, -h], [0, 0, -h], [0, 1, -h]], [0, 0, -1], [-1, 0, 0], 'side'); quad([[0, 1, -h], [0, 0, -h], [0, 0, h], [0, 1, h]], [-1, 0, 0], [0, 0, 1], 'side'); quad([[1, 1, h], [1, 0, h], [1, 0, -h], [1, 1, -h]], [1, 0, 0], [0, 0, -1], 'side'); quad([[0, 1, -h], [0, 1, h], [1, 1, h], [1, 1, -h]], [0, 1, 0], [1, 0, 0], 'top'); quad([[0, 0, h], [0, 0, -h], [1, 0, -h], [1, 0, h]], [0, -1, 0], [1, 0, 0], 'top');
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('tangent', new THREE.Float32BufferAttribute(T, 4)); g.setIndex(I); g.setAttribute('mark', new THREE.BufferAttribute(new Uint8Array(96).fill(255), 4, true)); g.setAttribute('edges', new THREE.BufferAttribute(new Uint8Array(96), 4)); g.computeBoundingSphere(); return g;
}
const sizeOf = (key) => { const k = ITEMS[key]?.kind; return k === 'block' ? 0.34 : k === 'weapon' || k === 'tool' ? 0.6 : 0.36; };

// A master's moves, and which of its sculpt's clips says each.
const MOVES = { cast: ['cast', 'roar', 'breath'], summon: ['cast', 'roar'], beam: ['cast', 'breath', 'roar'], breath: ['breath', 'roar', 'cast'], roar: ['roar'], flex: ['roar'], emerge: ['roar', 'smash'], slam: ['smash', 'strike', 'attack'], smash: ['smash', 'strike', 'attack'], strike: ['strike', 'attack'], throw: ['strike', 'cast', 'attack'], charge: ['smash', 'strike'] };
class Being {
  constructor(crowd, e) { this.crowd = crowd; this.e = e; this.root = new THREE.Group(); this.x = 0; this.z = 0; this.y = 0; this.dir = 0; this.pace = 0; this.phase = Math.random() * 9; this.t = Math.random() * 20; this.hurt = 0; this.ready = false; const r = e.renderPos(); this.x = (r.x + 0.5) * S; this.z = (r.z + 0.5) * S; this.y = crowd.floor(r.x + 0.5, r.y, r.z + 0.5); this.dir = this.face(); this.high = 1.75; }
  face() { return [0, -Math.PI / 2, Math.PI, Math.PI / 2][this.e.dir ?? 0]; }
  go(dt) { // to where the game has them, by a path that's smoother than its squares
    const e = this.e, r = e.renderPos(), gx = (r.x + 0.5) * S, gz = (r.z + 0.5) * S, ox = this.x, oz = this.z, far = Math.hypot(gx - ox, gz - oz), k = far > 3 ? 1 : Math.min(1, dt * 9); this.x += (gx - ox) * k; this.z += (gz - oz) * k; const y = this.crowd.floor(this.x / S, r.y, this.z / S); this.y += (y - this.y) * (Math.abs(y - this.y) > 2 ? 1 : Math.min(1, dt * 11));
    const sp = far > 3 ? 0 : Math.hypot(this.x - ox, this.z - oz) / Math.max(dt, 1e-3); this.pace += (sp - this.pace) * Math.min(1, dt * 7); let want = this.face(); if (sp > 0.35) want = Math.atan2(this.x - ox, this.z - oz); else { const t = this.looks(); if (t) want = Math.atan2(t.x - this.x, t.z - this.z); } this.dir += turnTo(this.dir, want) * Math.min(1, dt * 7);
    if (e.flash > 0 && !(this.was > 0)) this.hurt = 0.35; this.was = e.flash; this.hurt = Math.max(0, this.hurt - dt); this.t += dt;
  }
  // Who they're turned to: whoever they're fighting or talking with.
  looks() { const e = this.e, t = e.target ?? e.threat ?? e.prey, me = this.crowd.me; if (t && t !== true && Number.isFinite(t.x)) { if (t.kind === 'player') return me; return { x: (t.x + 0.5) * S, z: (t.z + 0.5) * S }; } if (this.talking || (e.bubble && Math.hypot(me.x - this.x, me.z - this.z) < 3)) return me; return null; }
  place() { this.root.position.set(this.x, this.y, this.z); this.root.rotation.set(0, this.dir, 0); }
  drop() { this.crowd.px.dyn = this.crowd.px.dyn.filter((d) => d.obj !== this.root); this.crowd.scene.remove(this.root); this.root.traverse((q) => { if (q.isSkinnedMesh) q.skeleton.dispose(); }); }
  // What a master's in the middle of (the game counts its moves out).
  cue(dt) { const e = this.e; if (e.animN === undefined) return null; if (e.animN !== this.cues) { const first = this.cues === undefined; this.cues = e.animN; if (!first) { this.move = e.animK; this.moveT = 0.95; } } this.moveT = Math.max(0, (this.moveT ?? 0) - dt); return this.moveT > 0 ? this.move : null; }
  // Struck at by a line of sight: how far along it, and which part.
  hit(o, d) { const w = this.wide ?? 0.36, h = this.lying ? 0.6 : this.high, ex = this.x - o.x, ez = this.z - o.z, a = d.x * d.x + d.z * d.z || 1e-6, t = Math.max(0, (ex * d.x + ez * d.z) / a), px = o.x + d.x * t - this.x, pz = o.z + d.z * t - this.z, y = o.y + d.y * t - this.y; return Math.hypot(px, pz) < w && y > -0.15 && y < h + 0.12 ? { t: t - w * 0.6, up: y / h } : null; }
}

// ---- a person
const turn = (b, x = 0, y = 0, z = 0) => { if (b) b.quaternion.multiply(Q.setFromEuler(E.set(x, y, z, 'XYZ'))); };
// (A limb turned about the body's own axes, whichever way the bone lies.)
const PQ = new THREE.Quaternion(), RQ = new THREE.Quaternion();
const swing = (b, root, x, y = 0, z = 0) => { if (!b || !(x || y || z)) return; b.parent.getWorldQuaternion(PQ); root.getWorldQuaternion(RQ); PQ.invert().multiply(RQ); Q.setFromEuler(E.set(x, y, z, 'YXZ')); b.quaternion.premultiply(PQ.clone().multiply(Q).multiply(PQ.clone().invert())); b.updateMatrixWorld(true); };
class Person extends Being {
  constructor(c, e) { super(c, e); this.d = BEASTS[e.species] ?? {}; this.look = e.look ?? this.d.look ?? {}; this.build(); }
  build() {
    const l = this.look, bn = `f_${bodyOf(l)}`, hat = l.hat && HAT[l.hat], bald = l.outfit === 'skeleton', hn = bald ? 'h_skull' : `h_${hat && !SMALLHAT.has(hat) ? (hat === 'hood' ? 'bald' : /long|braid|pony|bun|pig|wav|bob/.test(l.hairStyle ?? '') ? 'cappedlong' : l.hairStyle === 'bald' ? 'bald' : 'capped') : HAIR[l.hairStyle] ?? (/long|braid/.test(l.hairStyle ?? '') ? 'long' : 'short')}`, names = [bn, hn]; if (hat) names.push(hat); if (l.beard) names.push(/must|tash|handle/.test(l.beardStyle ?? '') ? 'tash' : 'beard'); if (l.acc === 'glasses' || l.acc === 'monocle') names.push('glasses');
    // (A child's no small grown-up: their own cut of clothes, their own face.)
    if (l.small && !bald) { const lng = /long|wav|bob|shag|loc|dread|updo|bun/.test(l.hairStyle ?? ''); names[0] = /frock|dress|gown|bodice|pinafore/.test(bn) || l.bottom === 'skirt' ? 'f_kidfrock' : 'f_kid'; names[1] = hn === 'h_bald' && hat === 'hood' ? hn : /capped/.test(hn) ? 'h_kidcap' : /braid|pig|pony/.test(l.hairStyle ?? '') ? 'h_kidbraids' : lng ? 'h_kidlong' : 'h_kid'; }
    if (this.d.names) names.splice(0, 9, ...this.d.names); this.names = names; if (names.some((n) => !need(n))) { this.wait = Promise.all(names.map(load)).then(() => { if (!this.gone) this.dress(); }); } else this.dress();
  }
  dress() {
    const l = this.look, [bn, ...rest] = this.names, g = have(bn); if (!g) return; const cols = this.d.names && !this.e.look ? this.d.cols ?? {} : colours(l), key = Object.values(cols).join(), body = SkeletonUtils.clone(g.scene); paint(body, key, cols); const k = (this.k = (this.d.k ?? 1) * (l.small ? 0.7 : 1) * (this.e.S?.big && !this.d.k ? 1.35 : 1) * (l.stoop ? 0.93 : 1) * (0.97 + ((this.e.id ?? 0) % 7) * 0.01)); this.high = 1.8 * k; this.body = body; this.bones = {}; body.traverse((q) => { if (q.isBone || /^(hip|chest|neck|head|sho_|elb_|hand_|thigh_|knee_|foot_)/.test(q.name)) this.bones[q.name] = q; if (q.isMesh) q.castShadow = q.receiveShadow = true; });
    const head = new THREE.Group(); for (const n of rest) { const h = have(n); if (!h) continue; const c = h.scene.clone(true); paint(c, key + (n === 'cap' || n === 'wide' ? 'h' : ''), n === 'cap' || n === 'wide' ? { ...cols, c: cols.a } : cols); c.traverse((q) => { q.castShadow = q.receiveShadow = true; }); head.add(c); } if (l.small) head.scale.setScalar(1.22); this.head = head; this.bones.head?.add(head);
    body.scale.setScalar(k); this.root.add(body); this.mix = new THREE.AnimationMixer(body); const clip = (n) => { const c = g.animations.find((q) => q.name === n); return c ? this.mix.clipAction(c) : null; }; this.idle = clip('idle'); this.walk = clip('walk'); this.idle?.play(); if (this.walk) { this.walk.play(); this.walk.weight = 0; } this.mix.setTime(this.t % 3); this.stride = g.animations.find((q) => q.name === 'walk')?.userData?.groundSpeed ?? 0.74; this.root.add(body); this.crowd.scene.add(this.root); this.place(); this.crowd.join(this.root); this.ready = true;
  }
  hold(slot, key) { // what's in this hand: the thing itself, or its picture
    const s = slot === 'r' ? 'main' : 'off'; if (this[s] === key) return; const old = this[`${s}M`]; if (old) { old.removeFromParent(); this[`${s}M`] = null; } const a = armOf(key), m = key ? (a ? arm(key) : this.crowd.item(key)) : null; if (a && !m) return; this[s] = key; if (!m) { if (old) this.crowd.join(this.root); return; }
    const g = new THREE.Group(); g.add(m); g.userData.way = a?.way ?? null; if (!a) { const z = sizeOf(key); m.scale.setScalar(z); m.position.set(-0.5 * z, -0.2 * z, 0); } else g.scale.setScalar(this.k); this[`${s}M`] = g; this.root.add(g); this.crowd.join(this.root);
  }
  // A held thing goes with the fist: a blade stands off the forearm, a pole
  // is carried upright, a shield faces what's ahead.
  carry(m, b, el, left, free) {
    if (!m || !b) return; b.updateWorldMatrix(true, false); el.updateWorldMatrix(true, false); const h = v.setFromMatrixPosition(b.matrixWorld), l = v2.setFromMatrixPosition(el.matrixWorld).sub(h).negate().normalize(), way = m.userData.way; m.position.copy(h).addScaledVector(l, 0.045 * this.k); this.root.worldToLocal(m.position); l.transformDirection(M.copy(this.root.matrixWorld).invert()); const pitch = Math.atan2(-l.y, l.z), y = this.turned ?? 0;
    if (way === 'shield') { m.rotation.set(0, pitch > 0.6 ? Math.PI : -Math.PI / 2 - 0.2, 0, 'YXZ'); if (pitch > 0.6) m.position.z += 0.08; else m.position.x += 0.06; } else if (way === 'pole' && free) m.rotation.set(0.05, 0, 0, 'YXZ'); else if (way === 'bow') m.rotation.set(pitch > 0.9 ? 0.5 : 0, 0, left ? 0.12 : 0, 'YXZ'); else if (way === 'gun') m.rotation.set(Math.PI / 2 - 0.2 + pitch * 0.5, 0, 0, 'YXZ'); else if (way) m.rotation.set(0.32 + pitch * (free ? 0.62 : 0.8), y, 0, 'YXZ'); else m.rotation.set(0, left ? Math.PI / 2 : -Math.PI / 2, 0);
  }
  update(dt, near) {
    this.go(dt); if (!this.ready) return; const e = this.e, me = this.crowd.me, B = this.bones, moving = this.pace > 0.25, sit = !!(e.sitting || e.seat) && !moving, sleep = !!e.sleeping || e.kneelT > 0 === undefined, down = !!e.down || !!e.dead; this.place(); this.lying = sleep || down;
    if (!near && !(this.skip = ((this.skip ?? 0) + 1) % 3)) { /* (far ones are posed one time in three) */ } else if (!near) return;
    this.going = (this.going ?? 0) + ((moving ? 1 : 0) - (this.going ?? 0)) * Math.min(1, dt * 9); if (this.walk) { this.walk.weight = this.going; this.walk.timeScale = Math.max(0.5, this.pace / (this.stride * this.k)); } if (this.idle) this.idle.weight = 1 - this.going;
    // (What was bent by hand last time's put back as the clips had it: they
    // only write what's changed, and a bone nothing moves would go on turning.)
    this.clean ??= Object.values(B).map((b) => [b, b.quaternion.clone()]); for (const [b, q] of this.clean) b.quaternion.copy(q); this.mix.update(near ? dt : dt * 3); for (const [b, q] of this.clean) q.copy(b.quaternion); this.root.updateMatrixWorld(true); const R = this.root, run = Math.max(0, Math.min(1, (this.pace - 1.9) / 2)) * this.going;
    if (run) { turn(B.chest, 0, 0, 0); swing(B.hip, R, 0.12 * run); swing(B.elb_l, R, -0.9 * run); swing(B.elb_r, R, -0.9 * run); }
    if (this.lying) {
      // (In a bed they lie as it does: head on the pillow, and their knees up if it's short.)
      const w = this.crowd.world, bed = sleep && kindOf(w.getBlock(e.x, e.y, e.z)).name === 'bed' ? bedAt((i, y, j) => w.getBlock(i, y, j), e.x, e.y, e.z, w.getMeta(e.x, e.y, e.z) & 3) : null, dir = bed ? Math.atan2(DIR[bed.r][0], DIR[bed.r][1]) : this.dir; this.root.rotation.set(-Math.PI / 2, dir, 0, 'YXZ'); this.root.position.y = this.y + (bed ? 0.46 : 0.14); let out = 0.9 * this.k; if (bed) { this.root.position.x = (e.x + 0.5) * S; this.root.position.z = (e.z + 0.5) * S; out = 1.72 * this.k - 0.6; if (!bed.long) for (const s of ['l', 'r']) { swing(B[`thigh_${s}`], R, -1.15); swing(B[`knee_${s}`], R, 1.9); } } this.root.position.x += Math.sin(dir) * out; this.root.position.z += Math.cos(dir) * out; }
    else if (sit) { for (const s of ['l', 'r']) { swing(B[`thigh_${s}`], R, -1.45); swing(B[`knee_${s}`], R, 1.4); swing(B[`sho_${s}`], R, -0.25); swing(B[`elb_${s}`], R, -0.7); } this.root.position.y = this.y - 0.36 * this.k; }
    else if (e.kneelT > 0) { swing(B.thigh_l, R, -1.3); swing(B.knee_l, R, 1.35); swing(B.knee_r, R, 1.5); this.root.position.y = this.y - 0.4 * this.k; swing(B.chest, R, 0.25); }
    // Fighting: hauling back for as long as it's on its way, then through.
    const w = e.windup, sw = e.swing; let pull = 0; if (w && w.dur) pull = Math.min(1, w.t / w.dur); else if (typeof w === 'number' && w > 0) pull = 0.7; else if (sw) pull = Math.min(1, sw.t / (sw.dur || 1)); if (pull) this.cocked = 1; else if (this.cocked) { this.cocked = 0; this.cut = 0.28; } if (e.actionTimer > 0 && !(this.acted > 0) && !pull && !(this.cut > 0)) this.cut = 0.28; this.acted = e.actionTimer;
    const key = this.main, way = armOf(this.main ?? this.off)?.way, bow = way === 'bow' || way === 'gun', two = way === 'two' || way === 'pole'; void key; const bow0 = bow, fight = pull || this.cut > 0 || e.state === 'fight' || e.state === 'attack' || (e.target && e.hostileNow);
    if (pull) { const k = ease(pull); if (bow) { swing(B.sho_l, R, -1.45, -0.2); swing(B.sho_r, R, -1.4, 0.3 * k); swing(B.elb_r, R, -1.6 * k); } else { swing(B.sho_r, R, -2.5 * k, 0, -0.35 * k); swing(B.elb_r, R, -0.9 * k); swing(B.chest, R, -0.14 * k, -0.45 * k); } } else if (this.cut > 0) { this.cut -= dt; const k = 1 - Math.max(0, this.cut) / 0.28, a = ease(Math.min(1, k * 1.7)), f = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1; if (!bow) { swing(B.sho_r, R, (-2.5 + a * 2.1) * f, 0.5 * a * f); swing(B.elb_r, R, -0.7 * (1 - a) * f); swing(B.chest, R, 0.28 * a * f, (-0.45 + a * 0.95) * f); } else swing(B.sho_l, R, -1.45 * f); } else if (fight && !sit && !this.lying) { swing(B.sho_r, R, -0.55); swing(B.elb_r, R, -0.75); swing(B.sho_l, R, -0.4, 0.3); swing(B.elb_l, R, -0.9); }
    if (two && (pull || this.cut > 0 || fight)) { const p = pull ? -1.9 * ease(pull) : this.cut > 0 ? -0.9 : -0.75; swing(B.sho_l, R, p, 0.55); swing(B.elb_l, R, -0.7); } void bow0;
    if (e.blocking || e.guardT > 0 || e.parryUpT > 0) { swing(B.sho_l, R, -1.05, 0.5); swing(B.elb_l, R, -1.0); if (!this.off) { swing(B.sho_r, R, -1.0, -0.3); swing(B.elb_r, R, -0.9); } }
    // (A master's moves: arms up to call something down, both over the head
    // and down on the ground, one flung out, thrown wide to roar.)
    const mv = !pull && !this.lying && this.cue(dt); if (mv) { const k = Math.min(1, (0.95 - this.moveT) / 0.3), out = Math.min(1, this.moveT / 0.25), a = ease(k) * out, sh = Math.sin(this.t * 30) * 0.05 * a; if (/slam|smash/.test(mv)) { const d = this.moveT > 0.5 ? -2.8 * ease(Math.min(1, (0.95 - this.moveT) / 0.35)) : -0.7 * out; for (const s of ['l', 'r']) { swing(B[`sho_${s}`], R, d, s === 'l' ? 0.3 : -0.3); swing(B[`elb_${s}`], R, -0.4 * a); } swing(B.chest, R, this.moveT > 0.5 ? -0.2 * a : 0.5 * out); } else if (/throw|strike|beam/.test(mv)) { swing(B.sho_r, R, -1.5 * a, -0.1); swing(B.chest, R, 0, 0.35 * a); swing(B.sho_l, R, 0.4 * a); } else if (/cast|summon|breath/.test(mv)) { swing(B.sho_l, R, -2.3 * a + sh, 0.35 * a); swing(B.sho_r, R, -2.3 * a - sh, -0.35 * a); swing(B.elb_l, R, -0.5 * a); swing(B.elb_r, R, -0.5 * a); swing(B.head, R, -0.25 * a); } else if (/roar|flex/.test(mv)) { swing(B.sho_l, R, -0.5 * a, 0, 1.1 * a); swing(B.sho_r, R, -0.5 * a, 0, -1.1 * a); swing(B.elb_l, R, -1.0 * a); swing(B.elb_r, R, -1.0 * a); swing(B.chest, R, -0.3 * a + sh); swing(B.head, R, -0.4 * a); } }
    if (this.hurt > 0) { const k = Math.sin((this.hurt / 0.35) * Math.PI); swing(B.chest, R, -0.4 * k, 0.2 * k); swing(B.head, R, -0.3 * k); }
    // Talking: a hand that goes with it, a nod; and a look at who's near.
    const ia = e.idleAnim && !moving ? e.idleAnim.kind : null; if (((e.bubble || this.talking) && !fight && !sleep) || ia === 'gesture') { const s = Math.sin(this.t * 3.1 + this.phase), q = Math.sin(this.t * 1.3 + this.phase); swing(B.sho_l, R, -0.35 - 0.2 * s, 0.1); swing(B.elb_l, R, -0.9 - 0.35 * s, 0.4 * q); swing(B.head, R, 0.05 * Math.sin(this.t * 4)); } else if (ia === 'stretch') { swing(B.sho_l, R, -2.7); swing(B.sho_r, R, -2.7); swing(B.chest, R, -0.2); } else if (ia === 'lean') swing(B.hip, R, -0.12); else if (ia === 'sweep') { const s = Math.sin(this.t * 3.4); swing(B.sho_r, R, -0.7, 0.4 * s); swing(B.sho_l, R, -0.6, 0.4 * s); }
    if (/work|craft|chop|mine|dig|hoe|smith|hammer/.test(`${e.activity ?? ''} ${e.state ?? ''}`) && e.atGoal && !moving && !fight && !sit && !sleep) { const s = Math.sin(this.t * 4.2 + this.phase), k = s > 0 ? s : s * 0.3; swing(B.sho_r, R, -0.9 - 0.7 * k); swing(B.elb_r, R, -0.6 - 0.4 * k); swing(B.sho_l, R, -0.7); swing(B.elb_l, R, -0.7); swing(B.chest, R, 0.12 - 0.1 * k); }
    const dx = me.x - this.x, dz = me.z - this.z, dd = Math.hypot(dx, dz); let ha = 0, hb = 0; if (dd < 4.5 && !sleep && !down) { const a = turnTo(this.dir, Math.atan2(dx, dz)); if (Math.abs(a) < 1.7) { ha = Math.max(-1, Math.min(1, a)); hb = Math.max(-0.4, Math.min(0.4, Math.atan2(this.y + this.high * 0.92 - (me.y + 1.6), dd))); } } this.ha = (this.ha ?? 0) + (ha - (this.ha ?? 0)) * Math.min(1, dt * 4); this.hb = (this.hb ?? 0) + (hb - (this.hb ?? 0)) * Math.min(1, dt * 4); swing(B.head, R, this.hb, this.ha);
    // What's in their hands.
    const inHand = sleep || down ? null : (e.heldItem?.() ?? null), off = sleep || down ? null : e.offhandItem?.() ?? e.shieldKey ?? e.rec?.equipment?.shield ?? null, isBow = armOf(inHand)?.way === 'bow'; this.hold('r', isBow ? null : inHand); this.hold('l', isBow ? inHand : off); const free = !pull && !(this.cut > 0) && !fight; this.carry(this.mainM, B.hand_r, B.elb_r, false, free); this.carry(this.offM, B.hand_l, B.elb_l, true, free);
  }
}

// ---- a creature: a sculpt with clips of its own, or (where there's none yet)
// the game's own picture of it, stood up and turned to who's looking
class Beast extends Being {
  constructor(c, e) {
    super(c, e); const d = (this.d = BEASTS[e.species] ?? null); this.high = d?.high ?? 1; this.wide = d?.wide ?? 0.45; if (d) load(d.model).then((g) => { if (this.gone || !g) return; const k = (this.k = (d.k ?? 1) * (e.baby || e.young ? 0.55 : 1)); this.high = g.box.max.y * k * (d.tall ?? 1) + (d.fly ?? 0); this.wide = Math.max(0.24, (g.size.x * 0.4 + g.size.z * 0.16) * k); this.body = SkeletonUtils.clone(g.scene); if (d.coats) { const co = d.coats[(e.variant || 0) % d.coats.length]; if (co && Object.keys(co).length) this.body.traverse((q) => { if (q.isMesh) q.material = dye(q.material, `coat${JSON.stringify(co)}`, (m) => { const h = co[d.letters?.[hex(m)] ?? hex(m)] ?? null; return h ? rgb(h) : null; }); }); } this.body.scale.setScalar(k); this.body.rotation.y = d.turn ?? 0; this.body.traverse((q) => { if (q.isMesh) q.castShadow = q.receiveShadow = true; }); this.root.add(this.body); this.mix = new THREE.AnimationMixer(this.body); this.clips = {}; for (const a of g.animations) this.clips[a.name] = this.mix.clipAction(a); const C = this.clips; C.windup ??= C.wind; C.attack ??= C.blow ?? C.strike; this.stride = (g.animations.find((q) => q.name === 'walk')?.userData?.groundSpeed ?? 0.7) * k; this.crowd.scene.add(this.root); this.place(); this.crowd.join(this.root); this.ready = true; }); else this.card();
  }
  card() { const c = this.crowd.sprite(this.e); if (!c) return; this.high = c.h; this.wide = c.w * 0.4; const g = new THREE.PlaneGeometry(1, 1); g.translate(0, 0.5, 0); this.body = new THREE.Mesh(g, c.material); this.body.scale.set(c.w, c.h, 1); this.isCard = true; this.root.add(this.body); this.crowd.scene.add(this.root); this.place(); this.crowd.join(this.root); this.ready = true; }
  play(n, o = {}) { const a = this.clips[n]; if (!a || this.now === n) return !!a; const b = this.clips[this.now]; a.reset(); a.setLoop(o.once ? THREE.LoopOnce : THREE.LoopRepeat); a.clampWhenFinished = !!o.once; a.timeScale = o.speed ?? 1; a.fadeIn(0.12).play(); b?.fadeOut(0.12); this.now = n; return true; }
  update(dt, near) {
    this.go(dt); if (!this.ready) return; const e = this.e, cam = this.crowd.camera; if (this.isCard) { this.root.position.set(this.x, this.y, this.z); this.root.rotation.y = Math.atan2(cam.position.x - this.x, cam.position.z - this.z); this.crowd.sprite(e, this); return; } this.place(); const d = this.d, w = e.windup, wind = w && (w.dur ? Math.min(1, w.t / w.dur) : 0.5), hop = (e.air || 0) * V; this.root.position.y += (d.fly ?? 0) + hop + (d.fly ? Math.sin(this.t * 2) * 0.08 : 0);
    if (wind) this.cocked = 1; else if (this.cocked) { this.cocked = 0; this.strike = d.strike ?? 0.35; } if (this.strike > 0) this.strike -= dt; const C = this.clips; let n = 'idle'; const mv = this.cue(dt), cl = mv && (MOVES[mv] ?? []).map((q) => C[q]).find(Boolean);
    if (cl && !e.dead) { if (this.moved !== e.animN) { this.moved = e.animN; this.now = null; for (const q of Object.values(C)) if (q !== cl) q.fadeOut(0.1); cl.reset(); cl.setLoop(THREE.LoopOnce); cl.clampWhenFinished = true; cl.timeScale = Math.max(0.35, cl.getClip().duration / 0.85); cl.fadeIn(0.08).play(); this.doing = cl; } this.mix.update(dt); this.body.rotation.x = 0; this.body.position.set(0, 0, 0); return; } if (this.doing) { this.doing.fadeOut(0.14); this.doing = null; this.now = null; }
    if (e.dead) n = C.die ? 'die' : C.hurt ? 'hurt' : 'idle'; else if (wind && C.windup) n = 'windup'; else if (this.strike > 0 && (C.attack || C.strike)) n = C.attack ? 'attack' : 'strike'; else if (this.pace > 0.25) n = this.pace > (d.gallop ?? 2.4) && C.run ? 'run' : 'walk'; else if (C.graze && !e.target && Math.floor(this.t / 7 + this.phase) % 2) n = 'graze'; this.play(n, { once: n === 'windup' || n === 'attack' || n === 'strike' || n === 'die' }); const a = C[this.now]; if (a && this.now === 'walk') a.timeScale = Math.max(0.6, this.pace / this.stride); if (a && this.now === 'run') a.timeScale = Math.max(0.7, this.pace / (this.stride * 2.2)); this.mix.update(near ? dt : (this.skip = ((this.skip ?? 0) + 1) % 3) ? 0 : dt * 3);
    // (Without clips of its own: it draws back, then goes for them.)
    let lean = 0, on = 0; if (wind && !C.windup) { lean = -0.24 * ease(wind); on = -0.22 * ease(wind); } else if (this.strike > 0 && !C.attack && !C.strike) { const k = Math.sin((this.strike / (d.strike ?? 0.35)) * Math.PI); lean = 0.26 * k; on = 0.5 * k; } if (this.hurt > 0) { const k = Math.sin((this.hurt / 0.35) * Math.PI); lean -= 0.2 * k; on -= 0.16 * k; } this.body.rotation.order = 'YXZ'; this.body.rotation.x = lean; this.body.position.set(0, d.squash ? 0 : 0, on);
    if (d.squash) { const q = Math.sin(this.t * (this.pace > 0.25 ? 9 : 2.6)), h = this.pace > 0.25 ? 0.22 : 0.05, k = this.k; this.body.scale.set(k * (1 - q * h * 0.6), k * (1 + q * h), k * (1 - q * h * 0.6)); this.body.position.y = this.pace > 0.25 ? Math.max(0, q) * 0.24 : 0; }
  }
}

// ---- something lying about, for the taking
class Drop extends Being {
  constructor(c, e) { super(c, e); this.high = 0.4; this.wide = 0.26; this.lie(); }
  lie() { const c = this.crowd, e = this.e, a = armOf(e.item), m = a ? arm(e.item) : c.item(e.item); if (m) { if (a) { m.scale.setScalar(0.8); m.rotation.y = Math.PI / 2; m.position.z = 0; } else { const z = Math.min(0.5, sizeOf(e.item)); m.scale.setScalar(z); m.position.set(-z / 2, 0, 0); } this.turner = new THREE.Group(); this.turner.add(m); this.root.add(this.turner); this.lay = ((e.id * 2.4) % 6.28); this.crowd.scene.add(this.root); this.crowd.join(this.root); this.ready = true; this.fallT = 0; } }
  update(dt) { this.go(dt); if (!this.ready) return; this.fallT = Math.min(1, this.fallT + dt * 3.4); const k = this.fallT, air = (1 - k * k) * 0.8 + Math.max(0, (this.e.air || 0)) * V; this.root.position.set(this.x, this.y + 0.03 + air, this.z); this.turner.rotation.set(-Math.PI / 2 * ease(k), 0, 0); this.root.rotation.y = this.lay + (1 - k) * 5; }
}

export class Crowd {
  // A thing as it lies or is held: a block of it small, anything else its
  // picture, a dot thick.
  item(key) {
    const it = ITEMS[key], A = this.atlas; let g; if (it?.kind === 'block' && it.block !== undefined && kindOf(it.block).cube && !kindOf(it.block).leaf) { g = made.get(key); if (!g) { g = cube(A, kindOf(it.block)); made.set(key, g); this.atlas.flush(); } }
    else g = itemMesh(key, (k) => { const c0 = itemIcon(k); if (!c0) return null; const c = finer(c0, `i${k}`); const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data, dot = (x, y) => { const o = (y * w + x) * 4; return [d[o], d[o + 1], d[o + 2], d[o + 3]]; }, s = A.sprite(`i${k}`, w, h, dot); this.atlas.flush(); return { w, h, dot: (x, y) => d[(y * w + x) * 4 + 3], uv: (x, y) => [s.x + (x / w) * s.w, s.y + (y / h) * s.h] }; });
    if (!g) return null; const m = new THREE.Mesh(g, A.material); m.castShadow = m.receiveShadow = true; return m;
  }
  // The game's own picture of a creature there's no sculpt of.
  sprite(e, b = null) {
    const L = CREATURE_LOOKS[e.species]; if (!L) return null; const sh = creatureSheet(e.species, e.variant || 0), z = sh.height, n = sh.width / z / 2; if (!b) { const t = new THREE.CanvasTexture(sh); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(1 / (n * 2), 1); const m = new THREE.MeshLambertMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide }); return { material: m, w: (z / 16) * 1.3, h: (z / 16) * 1.3 }; }
    const t = b.body.material.map, f = Math.floor(b.t * (b.pace > 0.25 ? 6 : 1.6)) % n, c = this.camera.position, right = Math.sin(b.dir - Math.atan2(c.x - b.x, c.z - b.z)) > 0; t.offset.x = (f + (right ? n : 0)) / (n * 2); return null;
  }
  // Among what moves: which doesn't mean that what stands still's drawn again.
  join(o) { const px = this.px, t = px.touch; px.dyn = px.dyn.filter((d) => d.obj !== o); px.touch = () => {}; try { px.moving(o); } finally { px.touch = t; } }
  constructor(o) { Object.assign(this, o); this.all = new Map(); this.me = { x: 0, y: 0, z: 0 }; this.world = o.game.world; }
  floor(x, y, z) { const w = this.world, cx = Math.floor(x), cz = Math.floor(z), cy = Math.round(y), at = (i, e, j) => w.getBlock(i, e, j), k = kindOf(at(cx, cy - 1, cz)); let h = up(y); if (natural(k)) h += lie(at, cx, cy, cz, x - cx, z - cz); else if (!k.full) { let top = -9; boxes(w, cx, cy - 1, cz, (b) => { if (b[6]) top = Math.max(top, cy - 1 + b[5]); }); if (top > cy - 1) h = up(top) + (y - cy) * V; } if (k.liquid) h -= 0.62; return h; }
  update(dt, me) {
    this.me = me; const g = this.game, seen = new Set(), cap = 60; let n = 0; const list = (g.visibleEntities ?? []).filter((e) => e !== g.player && !e.limbo && !(e.kind === 'prop') && Math.hypot(e.x - g.player.x, e.z - g.player.z) < 34); if (list.length > cap) list.sort((a, b) => (a.x - g.player.x) ** 2 + (a.z - g.player.z) ** 2 - (b.x - g.player.x) ** 2 - (b.z - g.player.z) ** 2);
    for (const e of list) { if (n++ > cap) break; let b = this.all.get(e); if (!b) { if ((this.fresh = (this.fresh ?? 0) + 1) > 3) continue; b = e.kind === 'item' ? new Drop(this, e) : (e.look || BEASTS[e.species]?.look || BEASTS[e.species]?.names) && !BEASTS[e.species]?.model ? new Person(this, e) : e.kind === 'npc' || e.kind === 'sailor' || e.kind === 'player' ? new Person(this, e) : new Beast(this, e); this.all.set(e, b); } seen.add(e); const d = Math.hypot(b.x - me.x, b.z - me.z); b.update(dt, d < 16); if (e.burrowed) { b.root.position.y -= (b.sunk = Math.min(b.high + 0.4, (b.sunk ?? 0) + dt * 9)); } else if (b.sunk > 0) { b.sunk = Math.max(0, b.sunk - dt * 9); b.root.position.y -= b.sunk; } e.at3 = { x: b.x / S - 0.5, y: b.y / V + 6, z: b.z / S - 0.5 }; b.dist = d; }
    this.fresh = 0; for (const [e, b] of this.all) if (!seen.has(e)) { if (e.dead && b.ready && !(b.gone2 > 1.1) && !b.isCard && e.kind !== 'item') { b.gone2 = (b.gone2 ?? 0) + dt; this.fallen(b, b.gone2, dt); continue; } b.gone = true; b.drop(); this.all.delete(e); e.at3 = null; }
  }
  // Killed: over they go, and are gone.
  fallen(b, t, dt) { const k = Math.min(1, t * 2.6), a = k * k * 1.5; if (b.body) { b.body.rotation.x = b instanceof Person ? -a : 0; b.body.rotation.z = b instanceof Person ? 0 : a; b.body.position.y = 0.12 * k; } if (t > 0.75) b.root.scale.setScalar(Math.max(0.01, 1 - (t - 0.75) * 2.8)); void dt; }
  // Who's looked at, nearer than `far` metres.
  pick(o, d, far) { let best = null; for (const [e, b] of this.all) { if (!b.ready || e.dead) continue; const h = b.hit(o, d); if (h && h.t < far && h.t > -0.4 && (!best || h.t < best.t)) best = { e, b, t: h.t, up: h.up }; } return best; }
}
void UP;
