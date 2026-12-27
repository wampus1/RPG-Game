// The player's own body: it goes where it likes, not from square to square,
// and the game hears which square it's on. Bumps into blocks and people;
// goes up a step of the land by itself, as everybody in Tessera does.
import { B, S, V, boxes, kindOf, lie, natural, up } from './grid.js';
import { WORLD_Y } from '../../src/config.js';
import { BLOCKS } from '../../src/world/blocks.js';

const R = 0.21, TALL = 1.62 / V; // half its width in tiles; its height in layers
export class Body {
  constructor(game) { this.game = game; this.x = 0; this.z = 0; this.y = 0; this.vx = this.vy = this.vz = 0; this.air = false; this.speed = 0; this.step = 0; this.smooth = 0; this.wet = 0; this.told = { x: 0, y: 0, z: 0 }; this.push = [0, 0]; this.place(); const p = game.player, was = p.renderPos.bind(p); this.was = was; p.renderPos = () => (this.off() ? was() : { x: this.x - 0.5, y: this.y / V + 6, z: this.z - 0.5 }); }
  // Being carried (a horse, a boat, asleep, or a player that isn't there yet).
  off() { const p = this.game.player; return !!(p.mount || p.raft || p.deck || p.inWagon || p.sleeping || p.limbo || p.down || p.swallowed || p._ride || p._grapple); }
  place() { const p = this.game.player; this.x = p.x + 0.5; this.z = p.z + 0.5; this.y = up(p.y); this.vy = 0; this.smooth = this.y; this.told = { x: p.x, y: p.y, z: p.z }; }
  // The highest thing under the feet no more than `step` above them, and
  // whether the body fits at a height.
  look(x, y, z, step) {
    const w = this.game.world, y0 = y / V + 6, lo = Math.max(0, Math.floor(y0 - 3)), hi = Math.min(WORLD_Y, Math.ceil(y0 + TALL + 1)); let floor = -99, hit = null, roof = 99;
    const F = R + 0.48, X = this.x, Z = this.z; for (let cz = Math.floor(z - F); cz <= Math.floor(z + F); cz++) for (let cx = Math.floor(x - F); cx <= Math.floor(x + F); cx++) for (let cy = lo; cy <= hi; cy++) boxes(w, cx, cy, cz, (b) => {
      if (cx + b[0] >= x + R || cx + b[2] <= x - R || cz + b[1] >= z + R || cz + b[3] <= z - R) return; if (!b[6] && cx + b[0] < X + R - 0.02 && cx + b[2] > X - R + 0.02 && cz + b[1] < Z + R - 0.02 && cz + b[3] > Z - R + 0.02) return; // (in it already: out you may go)
      const bot = cy + b[4]; let top = cy + (b[6] ? b[5] : 1.4); if (b[6] && b[5] === 1 && natural(kindOf(w.getBlock(cx, cy, cz)))) top += lie((i, e, j) => w.getBlock(i, e, j), cx, cy + 1, cz, Math.max(0, Math.min(1, x - cx)), Math.max(0, Math.min(1, z - cz))) / V;
      if (top <= y0 + step + 1e-4) { if (top > floor) floor = top; } else if (bot >= y0 + TALL - 1e-4) roof = Math.min(roof, bot); else { hit = b[6] ? hit ?? 'step' : 'wall'; if (top > y0 + 1.02) hit = 'wall'; }
    });
    return { floor: (floor - 6) * V, hit, roof: (roof - 6) * V };
  }
  fits(x, y, z, step = 0.02) { const l = this.look(x, y, z, step); return !l.hit && l.floor <= y + step * V + 1e-3 ? l : null; }
  people(x, z) { let px = 0, pz = 0; for (const e of this.game.visibleEntities ?? []) { if (e === this.game.player || e.dead || e.kind === 'item' || e.kind === 'prop' || e.ghostly || Math.abs((e.y - 6) * V - this.y) > 1.6) continue; const r = e.at3 ?? e.renderPos(), ex = r.x + 0.5, ez = r.z + 0.5, d = Math.hypot(x - ex, z - ez), m = 0.46; if (d < m && d > 1e-3) { px += ((x - ex) / d) * (m - d); pz += ((z - ez) / d) * (m - d); } } return [px, pz]; }
  update(dt, want) {
    const g = this.game, p = g.player, w = g.world;
    if (this.off()) { const r = this.was(); this.x = r.x + 0.5; this.z = r.z + 0.5; this.y = up(r.y); this.smooth = this.y; this.told = { x: p.x, y: p.y, z: p.z }; this.speed = p.moving ? 3 : 0; return; }
    // Moved by the game itself (a roll, a blow, a door gone through): along with it.
    if (p.x !== this.told.x || p.z !== this.told.z || p.y !== this.told.y) { const far = Math.hypot(p.x - this.told.x, p.z - this.told.z) > 5 || Math.abs(p.y - this.told.y) > 3; this.told = { x: p.x, y: p.y, z: p.z }; if (far) { this.place(); return; } this.haul = { t: 0, x: this.x, y: this.y, z: this.z, dur: Math.max(0.12, p.rollT > 0 ? p.rollT : 0.16) }; }
    if (this.haul) { const h = this.haul; h.t += dt / h.dur; const k = Math.min(1, h.t), e = 1 - (1 - k) ** 2; this.x = h.x + (p.x + 0.5 - h.x) * e; this.z = h.z + (p.z + 0.5 - h.z) * e; this.y = h.y + (up(p.y) - h.y) * e; this.vx = this.vz = this.vy = 0; this.speed = 0; if (k >= 1) this.haul = null; this.smoothe(dt); return; }
    const wet = w.isWaterAt(Math.floor(this.x), Math.max(0, Math.floor(this.y / V + 6.05)), Math.floor(this.z)); this.wet = wet; const quick = Math.min(1, dt * (this.air ? 2.6 : wet ? 6 : 11)), slow = wet ? 0.6 : kindOf(w.getBlock(Math.floor(this.x), Math.floor(this.y / V + 6.1), Math.floor(this.z))).leaf ? 0.7 : 1;
    this.vx += (want[0] * slow - this.vx) * quick; this.vz += (want[1] * slow - this.vz) * quick; const [qx, qz] = this.people(this.x, this.z), n = Math.max(1, Math.ceil((Math.hypot(this.vx, this.vz) * dt) / S / 0.15)); let mx = (this.vx * dt) / S / n + (qx * Math.min(1, dt * 12)) / n, mz = (this.vz * dt) / S / n + (qz * Math.min(1, dt * 12)) / n;
    const STEP = this.air ? 0.25 : 1.02; // (up a block of the land, or a stair)
    for (let i = 0; i < n; i++) for (const [a, b] of [[mx, 0], [0, mz]]) { if (!a && !b) continue; const x = this.x + a, z = this.z + b, l = this.look(x, this.y, z, STEP), h = Math.max(this.y, l.floor); if (!l.hit && (h <= this.y + 0.02 || (this.look(x, h, z, 0.02).hit === null && this.look(this.x, h, this.z, 0.02).hit === null))) { if (h > this.y + 0.02) { this.y = h; this.vy = 0; } this.x = x; this.z = z; } else if (a) { this.vx = 0; mx = 0; } else { this.vz = 0; mz = 0; } }
    // down, or up
    const l = this.look(this.x, this.y, this.z, 0.1), swim = wet && w.isWaterAt(Math.floor(this.x), Math.max(0, Math.floor(this.y / V + 5.2)), Math.floor(this.z)); if (swim) { const top = up(Math.floor(this.y / V + 6.05) + 1) - 1.55; this.vy += ((top - this.y) * 14 - this.vy * 5) * dt; } else this.vy -= 15 * dt;
    if (this.vy > 0 && this.y + TALL * V + this.vy * dt > l.roof) this.vy = 0; let y = this.y + this.vy * dt; if (l.floor > -50 && y <= l.floor) { if (this.air && this.vy < -4) this.landed = -this.vy; y = l.floor; this.vy = 0; this.air = false; } else if (!this.air && this.vy <= 0 && l.floor > this.y - 1.05 * V && !swim) { y = Math.max(l.floor, this.y - dt * 7); this.vy = 0; } else if (y > l.floor + 0.05) this.air = !swim; this.y = Math.max(up(1), y);
    this.speed = this.air ? 0 : Math.hypot(this.vx, this.vz); this.step += (this.speed * dt) / (this.speed > 4 ? 1.05 : 0.78); this.smoothe(dt); this.tell();
  }
  smoothe(dt) { this.smooth = Math.abs(this.smooth - this.y) > 2 ? this.y : this.smooth + (this.y - this.smooth) * Math.min(1, dt * (this.air ? 30 : 11)); }
  jump() { if (this.air || this.off() || this.haul) return false; this.vy = this.wet ? 4.2 : 6.1; this.air = true; this.y += 0.02; return true; }
  // The game's told when the feet are on another square.
  tell() {
    const g = this.game, p = g.player, w = g.world, x = Math.floor(this.x), z = Math.floor(this.z); if (p.dead || p.stunT > 0) return; const h = this.y / V + 6, at = Math.round(h + 0.2); if (x === p.x && z === p.z && (this.air || Math.abs(p.y - h) < 0.8)) return; if (this.air && this.vy > 0) return;
    let y = -1; for (const c of [at, at + 1, at - 1, at - 2]) if (w.canStand(x, c, z, true) || (w.isWaterAt(x, c, z) && !BLOCKS[w.getBlock(x, c + 1, z)].solid)) { y = c; break; } if (y < 0) return; const o = g.occupiedBySolid?.(x, y, z, p); if (o) return;
    const water = w.isWaterAt(x, y, z), was = [p.x, p.z]; p.startMove(x, y, z, 0.12); this.told = { x: p.x, y: p.y, z: p.z }; if (was[0] !== x || was[1] !== z) g.onPlayerStep(x, y, z, water);
  }
}
void B;
