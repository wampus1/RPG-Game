// What's held and how: every weapon and tool of the game has a sculpt here,
// in the metal it's made of. Each stands on end, its grip at the middle of
// things, its edge ahead (+z).
import * as THREE from 'three';
import { dye, have, load } from './models.js';

const FORM = [
  [/^(greatsword|claymore|zweihander)/, 'great', 'two'], [/^battle_axe/, 'greataxe', 'two'], [/^(warhammer|maul)/, 'maul', 'two'], [/^(halberd|kav_lance|glaive|pike)/, 'halberd', 'pole'], [/^(quarterstaff|.*staff)$/, 'staff', 'pole'], [/^(spear|wooden_spear|javelin|harpoon|trident)/, 'spear', 'pole'],
  [/^(short_sword|wood_sword)/, 'short'], [/^(sabre|cutlass|kav_blade|scimitar)/, 'sabre'], [/^(dagger|obsidian_blade|knife)/, 'dagger'], [/sword|blade$/, 'sword'], [/^flail/, 'flail'], [/^mace/, 'mace'], [/^club/, 'club'],
  [/_axe$/, 'axe'], [/pickaxe$/, 'pick'], [/shovel$/, 'shovel'], [/^hoe$/, 'hoe'], [/^hammer$/, 'hammer'], [/^fishing_rod/, 'rod', 'long'], [/^(crossbow|kav_caster|musket|pistol)/, 'crossbow', 'gun'], [/bow$/, 'bow', 'bow'],
  [/^round_shield|^wooden_shield/, 'round', 'shield'], [/shield$|aegis$/, 'kite', 'shield'], [/^torch$/, 'torch', 'torch'],
];
const METAL = { wood: '#a87c4e', wooden: '#a87c4e', stone: '#84848c', gold: '#e8bc48', steel: '#b4c8dc', obsidian: '#4a4260', kav: '#5cb0a8' }, GEM = { ruby: '#d83a4a', sapphire: '#4a78e0', emerald: '#3cb868', topaz: '#f0b43c', amethyst: '#a45ce0', onyx: '#3a3444', moonstone: '#cfe0f4', bloodstone: '#9a2a34' };
const known = new Map();
export function armOf(key) {
  if (!key) return null; let a = known.get(key); if (a !== undefined) return a; const [base, ...more] = key.split('+'), f = FORM.find(([r]) => r.test(base)); a = null;
  if (f) { const m = METAL[base.split('_')[0]] ?? null, gem = more.map((g) => GEM[g]).find(Boolean) ?? null; a = { key, model: `w_${f[1]}`, way: f[2] ?? 'one', metal: m, gem, id: `${m}|${gem}` }; } known.set(key, a); return a;
}
const rgb = (h) => { const v = parseInt(h.slice(1), 16); return [v >> 16, (v >> 8) & 255, v & 255]; }, hex = (c) => c.map((v) => v.toString(16).padStart(2, '0')).join('');
// A bow's string: two straight lines from its ends to where it's drawn to.
const TIP = [0.587, -0.14]; let line = null;
function string() { line ??= new THREE.MeshLambertMaterial({ color: '#e8dcc0' }); const g = new THREE.Group(), two = [1, -1].map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.011, 1, 0.011), line); g.add(m); return m; }); g.name = 'string'; g.userData.bend = (d) => two.forEach((m, i) => { const s = i ? -1 : 1, l = Math.hypot(TIP[0], d); m.position.set(0, (s * TIP[0]) / 2, TIP[1] - d / 2); m.scale.y = l; m.rotation.x = (s * Math.atan2(d, TIP[0])); }); g.userData.bend(0); return g; }
// One of them, to be put in a hand (or null while it's on its way).
export function arm(key) {
  const a = armOf(key); if (!a) return null; const g = have(a.model); if (!g) { load(a.model); return null; } const o = g.scene.clone(true);
  o.traverse((q) => { if (!q.isMesh) return; q.castShadow = q.receiveShadow = true; if (a.metal || a.gem) q.material = dye(q.material, a.id, (m) => { const h = hex(m); return a.metal && h === '8c9cb4' ? rgb(a.metal) : a.metal && h === '6a7488' ? rgb(a.metal).map((v) => v * 0.78) : a.gem && h === 'c8a050' ? rgb(a.gem) : null; }); }); if (a.way === 'bow') o.add(string()); return o;
}
