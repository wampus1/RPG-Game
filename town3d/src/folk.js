// One of the townsfolk, walking and turning to whoever's near.
import * as THREE from 'three';
import * as SkeletonUtils from '../vendor/SkeletonUtils.js';
import { S } from './place.js';

export class Person {
  constructor(o, gltf, ways, height) {
    Object.assign(this, o); this.ways = ways; this.height = height; this.root = SkeletonUtils.clone(gltf.scene); this.root.position.set(o.at[0] * S, 0, o.at[1] * S); this.dir = o.face ?? 0; this.root.rotation.y = this.dir;
    this.mix = new THREE.AnimationMixer(this.root); const clip = (n) => { const c = gltf.animations.find((q) => q.name === n); return c ? this.mix.clipAction(c) : null; };
    this.idle = clip('idle'); this.walk = clip('walk'); if (this.idle) { this.idle.play(); this.idle.time = Math.random() * 3; } if (this.walk) { this.walk.play(); this.walk.weight = 0; }
    this.stride = gltf.animations.find((q) => q.name === 'walk')?.userData?.groundSpeed ?? 0.75; this.path = null; this.hold = 1 + Math.random() * 4; this.leg = 0; this.going = 0; this.line = 0; this.busy = 0; this.x = o.at[0] * S; this.z = o.at[1] * S;
  }
  update(dt, me, near) {
    this.busy -= dt; let move = 0, want = this.face ?? this.dir; const dx = me.x - this.x, dz = me.z - this.z, d = Math.hypot(dx, dz);
    if (this.busy > 0 || (d < 1.1 && this.round)) { want = Math.atan2(dx, dz); }
    else if (this.round) {
      if (!this.path) { this.hold -= dt; want = this.dir; if (this.hold < 0) { this.leg = (this.leg + 1) % this.round.length; const [a, b] = this.round[this.leg]; this.path = this.ways.path(this.x, this.z, a * S, b * S); this.hold = this.wait * (0.6 + Math.random()); } }
      else { const [a, b] = this.path[0], X = a - this.x, Z = b - this.z, l = Math.hypot(X, Z); if (l < 0.12) { this.path.shift(); if (!this.path.length) this.path = null; } else { want = Math.atan2(X, Z); let t = want - this.dir; t = Math.atan2(Math.sin(t), Math.cos(t)); if (Math.abs(t) < 0.9) { move = Math.min(l, this.pace * dt); this.x += (X / l) * move; this.z += (Z / l) * move; } } }
    } else if (d < 3.2) want = Math.atan2(dx, dz);
    let t = want - this.dir; t = Math.atan2(Math.sin(t), Math.cos(t)); this.dir += Math.max(-dt * 4, Math.min(dt * 4, t)) * (this.round || this.busy > 0 ? 1 : 0.6);
    this.going += ((move ? 1 : 0) - this.going) * Math.min(1, dt * 8); if (this.walk) { this.walk.weight = this.going; this.walk.timeScale = Math.max(0.6, this.pace / this.stride); } if (this.idle) this.idle.weight = 1 - this.going;
    this.root.position.set(this.x, this.y ?? this.height.at(this.x, this.z), this.z); this.root.rotation.y = this.dir; if (near) this.mix.update(dt);
  }
}
