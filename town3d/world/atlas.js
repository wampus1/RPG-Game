// The blocks' stuffs on one great sheet, each drawn the first time it's
// wanted, and the material that reads it: ArtSystem's ink shader, taught a
// few things a world of blocks needs (corners that darken, rooms that are
// dim, and ground that gives way to other ground by a wandering edge).
import { itemIcon } from '../../src/render/sprites.js';
import * as THREE from 'three';
import { inkMaterial } from '../vendor/artsystem-ink.js';
import { MAC, PER, RAMPS, SIDE, drawnHere, paint, relief, translate } from './matter.js';
import { BLOCKS } from '../../src/world/blocks.js';
import { TEX, faceTexels } from '../../src/render/textures.js';

const ACROSS = 16, W = SIDE * ACROSS, H = SIDE * ACROSS, ROWS = 256, HIGH = H + ROWS + 1;
export class Atlas {
  constructor(renderer) {
    this.renderer = renderer; this.px = new Uint8Array(W * 2 * HIGH * 4).fill(255); this.at = new Map(); this.n = 0; this.ramps = 0; this.sprites = new Map(); this.shelf = null; this.pics = new Map();
    this.px.set([W >> 8, W & 255, 0, 255, H >> 8, H & 255, 0, 255, 0, ROWS, 0, 255], (HIGH - 1) * W * 8);
    this.texture = new THREE.DataTexture(this.px, W * 2, HIGH, THREE.RGBAFormat); this.texture.needsUpdate = true; this.fresh = [];
    const uniforms = { sheet: { value: new THREE.Vector2(ACROSS, SIDE) } };
    const make = (side) => {
      const m = inkMaterial(this.texture, { name: 'blocks', side }, { follow: 0 }); Object.assign(m.uniforms, uniforms);
      m.vertexShader = m.vertexShader.replace('void main() {', 'attribute vec4 mark; attribute vec4 edges; varying vec2 vMark; flat varying vec4 vEdges;\nvoid main() { vMark = mark.xy; vEdges = edges;');
      m.fragmentShader = m.fragmentShader.replace('void main() {', `varying vec2 vMark; flat varying vec4 vEdges; uniform vec2 sheet;
float eh(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float en(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(eh(i), eh(i + vec2(1, 0)), f.x), mix(eh(i + vec2(0, 1)), eh(i + vec2(1, 1)), f.x), f.y); }
vec2 blockUv(vec2 uv) { if (vEdges == vec4(0.0)) return uv; // ground beside other ground: some of it lies over this
  vec2 t = floor(uv * inkSize.xy) + .5, q = mod(t, sheet.y), in1 = mod(q, ${PER}.0) / ${PER}.0, w = floor(inkP.xz / ${(1.3 / PER).toFixed(6)}) * ${(1 / PER).toFixed(6)}; float a = .1 + .3 * en(w * 2.3) + .14 * en(w * 9.0), e = 0.0, d = 9.0;
  if (vEdges.x > .5 && in1.y < a && in1.y < d) { e = vEdges.x; d = in1.y; } if (vEdges.y > .5 && 1.0 - in1.x < a && 1.0 - in1.x < d) { e = vEdges.y; d = 1.0 - in1.x; }
  if (vEdges.z > .5 && 1.0 - in1.y < a && 1.0 - in1.y < d) { e = vEdges.z; d = 1.0 - in1.y; } if (vEdges.w > .5 && in1.x < a && in1.x < d) e = vEdges.w;
  if (e < .5) return uv; e = floor(e + .5) - 1.0; return (vec2(mod(e, sheet.x), floor(e / sheet.x)) * sheet.y + q) / inkSize.xy; }
void main() { vec2 bUv = blockUv(inkUv);`).replace('clamp(inkUv * inkSize.xy, vec2(0.0)', 'clamp(bUv * inkSize.xy, vec2(0.0)').replace('float ao = a.z, kind = b.z,', 'if (b.z > 250.0) discard; float ao = a.z * vMark.x, kind = b.z,').replace('float amb = min(1.25, inkLum(sky))', 'sky *= vMark.y; float amb = min(1.25, inkLum(sky))');
      return m;
    };
    this.material = make(THREE.FrontSide); this.both = make(THREE.DoubleSide); this.both.shadowSide = THREE.DoubleSide;
  }
  // A square of the sheet for a stuff's face; where it is, as a number.
  square(name, face, id) {
    const key = `${name}|${face}`; let n = this.at.get(key); if (n !== undefined) return n; if (this.n >= ACROSS * ACROSS) return 0; n = this.n++; this.at.set(key, n); const put = this.put(n);
    if (drawnHere(name)) paint(name, face, put);
    else { const f = [0, 1, 2, 3].map((v) => faceTexels(id, v)).map((q) => q && (face === 'side' ? q.front : q.top)); if (!f[0]) paint('stone', 'side', put); else { const d = f.map((q) => (q ? q.d : f[0].d)); translate((v, x, y) => { const p = (y * f[0].w + x) * 4, e = d[v % 4]; return [e[p], e[p + 1], e[p + 2], e[p + 3]]; }, f[0].w, f[0].h, put); } }
    this.fresh.push(n); return n;
  }
  put(n) { const X = (n % ACROSS) * SIDE, Y = Math.floor(n / ACROSS) * SIDE, px = this.px; return (i, j, nx, ny, ao, ramp, off, kind) => { const q = ((Y + j) * W * 2 + X + i) * 4, r = q + W * 4; px[q] = nx; px[q + 1] = ny; px[q + 2] = ao; px[q + 3] = 255; px[r] = ramp; px[r + 1] = off; px[r + 2] = kind; px[r + 3] = 255; }; }
  // One of the game's small pictures (a plant, say), twice as fine: where on
  // the sheet, and how big in its own dots.
  sprite(key, w, h, dot) {
    let s = this.sprites.get(key); if (s) return s; const k = w > 40 ? 1 : 2, need = [w * k, h * k]; let q = this.shelf; if (!q || q.x + need[0] > SIDE) { q = this.shelf = { ...(q && q.y + q.h + need[1] <= SIDE ? { n: q.n, y: q.y + q.h } : { n: this.n++, y: 0 }), x: 0, h: need[1] }; if (q.y === 0) { const p = this.put(q.n); for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) p(i, j, 128, 128, 255, 0, 128, 255); } }
    if (q.y + need[1] > SIDE) { this.shelf = null; return this.sprite(key, w, h, dot); }
    const p = this.put(q.n); relief((i, j) => dot(Math.floor(i / k), Math.floor(j / k)), w * k, h * k, false, (i, j, ...a) => p(q.x + i, q.y + j, ...a), 10);
    s = { x: ((q.n % ACROSS) * SIDE + q.x) / W, y: (Math.floor(q.n / ACROSS) * SIDE + q.y) / H, w: (w * k) / W, h: (h * k) / H }; q.x += need[0]; q.h = Math.max(q.h, need[1]); this.sprites.set(key, s); this.fresh.push(q.n); return s;
  }
  // The game's picture of a block that's a sprite there, on the sheet.
  block(id, meta, r) {
    const list = TEX.sprite?.[id * 4 + (BLOCKS[id].rotatable ? meta & 3 : 0)]; if (!list || !list.length) return null; const crop = BLOCKS[id].name.endsWith('_crop'), plain = BLOCKS[id].render === 'plant' || BLOCKS[id].render === 'flat', n = crop ? Math.min(list.length - 1, (meta >> 3) & 7) : plain ? Math.floor(r * Math.min(4, list.length)) : meta & 4 ? 4 : 0, q = list[n] || list[0], key = `b${id}|${q.x}|${q.y}`; let e = this.pics.get(key);
    if (!e) { const d = TEX.atlas.getContext('2d').getImageData(q.x, q.y, q.w, q.h).data; let y0 = 0; const row = (y) => { for (let x = 0; x < q.w; x++) if (d[(y * q.w + x) * 4 + 3] > 100) return true; return false; }; while (y0 < q.h - 1 && !row(y0)) y0++; const dot = (x, y) => { const o = ((y + y0) * q.w + x) * 4; return [d[o], d[o + 1], d[o + 2], d[o + 3]]; }; e = { dot, w: q.w, h: q.h - y0, s: this.sprite(key, q.w, q.h - y0, dot) }; this.pics.set(key, e); }
    return e;
  }
  // And of a thing one carries, for a sign to have on it.
  item(key) { let e = this.pics.get(`i${key}`); if (e) return e; const c = itemIcon(key), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, dot = (x, y) => { const o = (y * c.width + x) * 4; return [d[o], d[o + 1], d[o + 2], d[o + 3]]; }; e = { dot, w: c.width, h: c.height, s: this.sprite(`i${key}`, c.width, c.height, dot) }; this.pics.set(`i${key}`, e); return e; }
  // What's been drawn since goes up to the card: a square at a time.
  flush() {
    if (this.ramps < RAMPS.length) { for (let y = this.ramps; y < RAMPS.length && y < ROWS; y++) for (let x = 0; x < 64; x++) { const v = parseInt(RAMPS[y][Math.min(5, Math.floor(((x + 0.5) / 64) * 6.4))].slice(1), 16), q = ((H + y) * W * 2 + x) * 4; this.px[q] = v >> 16; this.px[q + 1] = (v >> 8) & 255; this.px[q + 2] = v & 255; } this.ramps = RAMPS.length; this.whole = true; }
    if (!this.fresh.length && !this.whole) return false; const props = this.renderer.properties.get(this.texture);
    if (!props.__webglTexture || this.fresh.length > 40) { this.texture.needsUpdate = true; } else {
      const gl = this.renderer.getContext(); this.renderer.state.activeTexture(gl.TEXTURE0); this.renderer.state.bindTexture(gl.TEXTURE_2D, props.__webglTexture); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, W * 2);
      const part = (x, y, w, h) => { gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, x); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, this.px); };
      for (const n of new Set(this.fresh)) { const X = (n % ACROSS) * SIDE, Y = Math.floor(n / ACROSS) * SIDE; part(X, Y, SIDE, SIDE); part(X + W, Y, SIDE, SIDE); } if (this.whole) part(0, H, 64, ROWS);
      for (const k of [gl.UNPACK_ROW_LENGTH, gl.UNPACK_SKIP_PIXELS, gl.UNPACK_SKIP_ROWS]) gl.pixelStorei(k, 0); this.renderer.state.unbindTexture();
    }
    this.fresh.length = 0; this.whole = false; return true;
  }
  // Where a tile of a square lies: `i`, `j` of its four by four.
  uv(n, i, j) { return [((n % ACROSS) * SIDE + (((i % MAC) + MAC) % MAC) * PER) / W, (Math.floor(n / ACROSS) * SIDE + (((j % MAC) + MAC) % MAC) * PER) / H]; }
}
export const TILE_U = PER / W, TILE_V = PER / H;
Atlas.prototype.tu = TILE_U; Atlas.prototype.tv = TILE_V;
