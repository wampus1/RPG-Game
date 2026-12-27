// The light of the hour: colours for the times between which the day goes
// round, one running into the next, and rain and cloud over them.
import * as THREE from 'three';
const C = (h) => new THREE.Color(h);
const K = [ // minute, from where, sun, its strength, sky, ground, strength, then the sky's own colours and the water's
  [0, 'night'], [285, 'night'], [345, 'dawn'], [430, 'morning'], [720, 'noon'], [980, 'morning'], [1110, 'evening'], [1200, 'dusk'], [1275, 'night'], [1440, 'night'],
];
const L = {
  night: { sun: '#7c98e0', s: 1.15, sky: '#5a70b8', gr: '#2c3050', k: 0.66, top: '#0c1230', low: '#2a3a68', cloud: '#4a5c90', under: '#28345c', hill: '#1a2448', snow: '#8094c8', disc: '#f0f4ff', fog: '#1c2850', night: 1, lamps: 1, hand: '#8f9edb', water: ['#0e1838', '#1c2c58', '#4868a0', '#c0d0f8'] },
  dawn: { sun: '#ffb088', s: 2.0, sky: '#a8a0d0', gr: '#806070', k: 0.95, top: '#4a5a9c', low: '#f0b0a0', cloud: '#ffd0b0', under: '#9a7ca4', hill: '#4c5078', snow: '#f0c0b8', disc: '#ffe8c0', fog: '#c0a0b0', night: 0.1, lamps: 0.7, hand: '#ffdcd4', water: ['#30406c', '#5a5c84', '#c8909c', '#ffe0c8'] },
  morning: { sun: '#fff0d0', s: 3.1, sky: '#dce8ff', gr: '#a89a80', k: 1.35, top: '#3f7fc8', low: '#c4dcec', cloud: '#fffaf0', under: '#a8bcd8', hill: '#5a7a90', snow: '#f4f8ff', disc: '#fff8d8', fog: '#b8d0e0', night: 0, lamps: 0, hand: '#ffffff', water: ['#24506c', '#3a7890', '#6cb0b4', '#e8f8f0'] },
  noon: { sun: '#fffbe8', s: 3.25, sky: '#e4f0ff', gr: '#b0a488', k: 1.45, top: '#3a7cd0', low: '#c8e4f4', cloud: '#ffffff', under: '#b0c4e0', hill: '#5c8098', snow: '#ffffff', disc: '#fffce8', fog: '#bcd8e8', night: 0, lamps: 0, hand: '#ffffff', water: ['#235874', '#3a86a0', '#74c0c4', '#f0fff8'] },
  evening: { sun: '#ffa860', s: 3.0, sky: '#b0a0d8', gr: '#8a6058', k: 1.08, top: '#3c3c80', low: '#f4a878', cloud: '#ffc890', under: '#a8688c', hill: '#4c4470', snow: '#f8b8a0', disc: '#fff0b0', fog: '#c8909a', night: 0, lamps: 0.75, hand: '#ffdccc', water: ['#30345c', '#6c5478', '#d88c78', '#ffe0b0'] },
  dusk: { sun: '#c07890', s: 1.3, sky: '#7c78c0', gr: '#4c4060', k: 0.8, top: '#1c2050', low: '#a86888', cloud: '#a87098', under: '#4c4474', hill: '#2c2c54', snow: '#a088b8', disc: '#ffd8b0', fog: '#584c78', night: 0.5, lamps: 1, hand: '#b8a8dc', water: ['#1c2048', '#403c6c', '#8c6890', '#e0b8c8'] },
};
for (const d of Object.values(L)) for (const k in d) if (typeof d[k] === 'string') d[k] = C(d[k]); else if (Array.isArray(d[k])) d[k] = d[k].map(C);
const out = { dir: new THREE.Vector3(), water: [C(0), C(0), C(0), C(0)] }; for (const k in L.night) if (L.night[k].isColor) out[k] = C(0);
const GREY = C('#8a94a4'), DULL = C(0);
export function lightAt(minute, cloud = 0) {
  let i = 0; while (i < K.length - 2 && K[i + 1][0] <= minute) i++; const a = L[K[i][1]], b = L[K[i + 1][1]], t = (minute - K[i][0]) / (K[i + 1][0] - K[i][0]), e = Math.round(t * t * (3 - 2 * t) * 24) / 24;
  for (const k in a) { if (a[k].isColor) out[k].copy(a[k]).lerp(b[k], e); else if (k !== 'water') out[k] = a[k] + (b[k] - a[k]) * e; } a.water.forEach((c, n) => out.water[n].copy(c).lerp(b.water[n], e));
  if (cloud > 0) { const lum = out.low.r * 0.3 + out.low.g * 0.55 + out.low.b * 0.15; DULL.copy(GREY).multiplyScalar(lum * 1.5); for (const k of ['top', 'low', 'cloud', 'under', 'fog']) out[k].lerp(DULL, cloud * 0.75); out.s *= 1 - 0.72 * cloud; out.k *= 1 - 0.12 * cloud; out.disc.lerp(DULL, cloud); }
  // The sun goes over from the east by the south; the moon after it.
  const day = minute >= 300 && minute < 1240, p = Math.round((day ? (minute - 300) / 940 : ((minute + 1440 - 1240) % 1440) / 500) * 96) / 96, h = Math.sin(p * Math.PI), an = Math.PI * (0.12 + 0.76 * p); out.dir.set(Math.cos(an) * 0.95, 0.22 + h * 0.72, 0.38 + h * 0.18).normalize(); return out;
}
