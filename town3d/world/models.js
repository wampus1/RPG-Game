// The sculpts: loaded once, given their ink, dyed when someone wants one in
// other colours.
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import * as SkeletonUtils from '../vendor/SkeletonUtils.js';
import { ink } from '../vendor/artsystem-ink.js';

const loader = new GLTFLoader(), kept = new Map(), ready = new Map();
const TWO = /grass|fern|reeds|wheat|flower|palm/, LOW = /^(grass1|fern|flower\d|mushrooms|rug|runner)$/;
export const load = (name) => {
  if (!kept.has(name)) kept.set(name, loader.loadAsync(new URL(`../models/${name}.glb`, import.meta.url).href).then((g) => ink(g, { follow: 0.7 })).then((g) => {
    g.scene.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(g.scene); g.size = box.getSize(new THREE.Vector3()); g.box = box; g.parts = [];
    g.scene.traverse((q) => { if (!q.isMesh) return; for (const m of [q.material].flat()) if (TWO.test(name)) m.side = THREE.DoubleSide; q.castShadow = !LOW.test(name); q.receiveShadow = true; g.parts.push(q); }); g.name = name; ready.set(name, g); return g;
  }).catch((e) => { console.warn(`no ${name}`, e.message); return null; }));
  return kept.get(name);
};
export const have = (name) => ready.get(name);
export const copy = (g) => SkeletonUtils.clone(g.scene);

// The ramps of a sculpt's ink are rows under its picture. In other colours:
// `turn(rgb of its middle, row)` gives the new middle, or nothing.
const rgb = (h) => { const v = parseInt(h.slice(1), 16); return [v >> 16, (v >> 8) & 255, v & 255]; };
const dyed = new Map();
export function dye(material, key, turn) {
  const t = material.uniforms.inkMap.value, id = `${t.uuid}|${key}`; let m = dyed.get(id); if (m) return m;
  const img = t.image, c = document.createElement('canvas'), w = (c.width = img.width), h = (c.height = img.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); const last = g.getImageData(0, h - 1, 4, 1).data, H = last[4] * 256 + last[5], rows = Math.min(h - 1 - H, last[9] || 64);
  // (Only the ramps are ours: the picture itself is read where it was.)
  const d = g.getImageData(0, H, 64, rows); for (let y = 0; y < rows; y++) { const o = y * 64 * 4, mid = [0, 1, 2].map((k) => d.data[o + 34 * 4 + k]), to = turn(mid, y); if (!to) continue; const a = typeof to === 'string' ? rgb(to) : to, L = (q) => 0.3 * q[0] + 0.55 * q[1] + 0.15 * q[2], lm = Math.max(8, L(mid)); for (let x = 0; x < 64; x++) { const p = o + x * 4, s = [d.data[p], d.data[p + 1], d.data[p + 2]], k = L(s) / lm; for (let e = 0; e < 3; e++) { const f = k <= 1 ? a[e] * k + (s[e] - mid[e] * k) * 0.35 : a[e] + (255 - a[e]) * Math.min(1, (k - 1) * 0.62) + (s[e] - mid[e] * k) * 0.2; d.data[p + e] = Math.max(0, Math.min(255, f)); } } }
  const r = new THREE.DataTexture(new Uint8Array(d.data.buffer.slice(0)), 64, rows, THREE.RGBAFormat); r.needsUpdate = true;
  m = material.clone(); m.uniforms = { ...material.uniforms, inkRamps: { value: r } }; for (const k in THREE.UniformsLib.lights) m.uniforms[k] = { value: null }; /* (its own slots for the light on it: one copy's in your hand, another's out in the world, and they're lit differently) */ m.isInk = true; m.fragmentShader = material.fragmentShader.replace('uniform highp sampler2D inkMap;', 'uniform highp sampler2D inkMap, inkRamps;').replace(/texelFetch\(inkMap, ivec2\(int\(clamp\(v \* 64\.0, 0\.0, 63\.0\)\), int\(inkSize\.y\) \+ int\(b\.x\)\), 0\)/, 'texelFetch(inkRamps, ivec2(int(clamp(v * 64.0, 0.0, 63.0)), int(b.x)), 0)'); m.side = material.side; dyed.set(id, m); void w; return m;
}
