// The player's hands: two flat drawings on a sheet of glass as coarse as the
// world behind them. Each belongs to a button of the mouse. It goes to what
// it's put to and stays with it (a door's ring, a ledge), whatever the head
// does; a hand that hangs on for long goes red, and shakes.
const W = 112, H = 186, PALM = [44, 62], POSES = ['rest', 'open', 'grab', 'hold', 'thumb', 'point'], Q = 72, ITEMS = ['mug', 'apple', 'bread', 'candle'], GRIP = { mug: [-13, -8], apple: [-9, -13], bread: [-11, -8], candle: [-8, -14] };
const SKIN = new Set([0x93473a, 0xc07a56, 0xe6a87c, 0xf8cfa4, 0xfbdcc4]); // the tones the skin's drawn in
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

export class Hands {
  constructor(canvas) { this.canvas = canvas; this.g = canvas.getContext('2d'); this.two = [this.one(-1), this.one(1)]; this.t = 0; this.lag = [0, 0]; this.tint = [1, 1, 1]; this.lit = ''; }
  one(side) { return { side, x: 0, y: 200, vx: 0, vy: 0, pose: 'rest', until: 0, point: null, item: null, tired: 0, kick: 0, bite: 0, lift: 0 }; }
  async load() {
    this.sheet = await load('hands.png'); this.held = await load('held.png');
    const c = document.createElement('canvas'); c.width = this.sheet.width; c.height = H; const g = c.getContext('2d'); g.drawImage(this.sheet, 0, 0); this.raw = g.getImageData(0, 0, c.width, H); this.cache = new Map();
    const d = document.createElement('canvas'); d.width = this.held.width; d.height = Q; const e = d.getContext('2d'); e.drawImage(this.held, 0, 0); this.rawHeld = e.getImageData(0, 0, d.width, Q);
  }
  // The sheet in this light, with this much blood in the fingers.
  drawn(red, held) {
    const key = `${held ? 'h' : red}|${this.lit}`; let c = this.cache.get(key); if (c) return c; if (this.cache.size > 24) this.cache.clear();
    const src = held ? this.rawHeld : this.raw, d = new ImageData(new Uint8ClampedArray(src.data), src.width, src.height), p = d.data, [r, g, b] = this.tint;
    for (let i = 0; i < p.length; i += 4) { if (!p[i + 3]) continue; let R = p[i], G = p[i + 1], B = p[i + 2]; if (red && SKIN.has((R << 16) | (G << 8) | B)) { const k = red / 5; R = R + (226 - R) * k * 0.35; G *= 1 - k * 0.42; B *= 1 - k * 0.34; } p[i] = R * r; p[i + 1] = G * g; p[i + 2] = B * b; }
    c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.getContext('2d').putImageData(d, 0, 0); this.cache.set(key, c); return c;
  }
  light(r, g, b) { // (in steps, and only when it's well past one: each new light's a sheet to colour again)
    if (this.lit && [r, g, b].every((v, i) => Math.abs(Math.min(1.08, v) - this.tint[i]) < 0.09)) return;
    const q = (v) => Math.round(Math.min(1.08, v) * 9) / 9; this.tint = [q(r), q(g), q(b)]; this.lit = this.tint.join(); }
  // Puts a hand to a place in the world for a while (seconds), or until it's let go.
  put(i, pose, point, time) { const h = this.two[i]; h.pose = pose; h.point = point; h.until = this.t + time; h.kick = 1; }
  free(i) { const h = this.two[i]; h.point = null; h.pose = 'rest'; h.until = 0; }
  update(dt, w, h, me, project, show = true) {
    this.t += dt; const g = this.g; if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; } if (show) g.clearRect(0, 0, w, h); g.imageSmoothingEnabled = false;
    this.lag[0] += (me.turn[0] * -34 - this.lag[0]) * Math.min(1, dt * 9); this.lag[1] += (me.turn[1] * 26 - this.lag[1]) * Math.min(1, dt * 9);
    for (const q of this.two) {
      if (q.until && this.t > q.until) { q.point = null; q.pose = 'rest'; q.until = 0; }
      const s = q.side, run = me.speed / 5, st = me.step * Math.PI, wide = Math.min(w * 0.27, 92);
      // at rest: low at the side, going with the steps and the breath
      let x = w / 2 + s * (wide + Math.sin(st) * 5 * run) + this.lag[0], y = h - 52 + Math.sin(this.t * 1.7 + s) * 1.4 + Math.abs(Math.cos(st + (s > 0 ? 0 : 1.57))) * 9 * run + this.lag[1] - me.fall * 3 + (me.speed < 0.3 ? 0 : 3);
      if (q.item) { y -= 8; x -= s * 6; } if (q.bite > 0) { q.bite -= dt; const k = Math.sin(Math.min(1, q.bite / 0.7) * Math.PI); x += (w / 2 + s * 14 - x) * k; y += (h * 0.86 - y) * k; }
      if (me.air) y -= 12; let stiff = 130;
      if (q.point) { const p = project(q.point); if (p) { x = p[0]; y = p[1]; stiff = q.pose === 'grab' ? 420 : 260; } }
      const damp = 2 * Math.sqrt(stiff) * 0.82; let n = Math.max(1, Math.ceil(dt / 0.012)); const e = dt / n; for (; n > 0; n--) { q.vx += ((x - q.x) * stiff - q.vx * damp) * e; q.vy += ((y - q.y) * stiff - q.vy * damp) * e; q.x += q.vx * e; q.y += q.vy * e; }
      if (!Number.isFinite(q.x + q.y)) Object.assign(q, { x, y, vx: 0, vy: 0 });
      if (!show) continue; const shake = q.tired > 0.55 ? (q.tired - 0.5) * 4 : 0, X = Math.round(q.x + (Math.random() - 0.5) * shake), Y = Math.round(q.y + (Math.random() - 0.5) * shake), pose = q.item && q.pose === 'rest' ? 'hold' : q.pose;
      g.save(); g.translate(X, Y); if (s < 0) g.scale(-1, 1);
      // (Something held lies between the fingers and the thumb.)
      const hand = this.drawn(Math.round(Math.min(1, q.tired) * 5)), put = (n) => g.drawImage(hand, POSES.indexOf(n) * W, 0, W, H, -PALM[0], -PALM[1], W, H); put(pose);
      if (q.item) { const [dx, dy] = GRIP[q.item]; g.drawImage(this.drawn(0, true), ITEMS.indexOf(q.item) * Q, 0, Q, Q, dx - Q / 2, dy - Q / 2, Q, Q); if (pose === 'hold') put('thumb'); }
      g.restore();
    }
  }
}
