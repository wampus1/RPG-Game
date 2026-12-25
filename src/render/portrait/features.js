// (Round 160: from Round 159's face.js) What a face can be, and whose is
// which: the shapes a character's made with, and what's settled for
// everyone else from who they are.
export const JAWS = ['oval', 'square', 'round', 'long', 'heart', 'broad'];
export const NOSES = ['straight', 'button', 'broad', 'hooked', 'snub', 'long'];
export const EYE_SHAPES = ['almond', 'round', 'narrow', 'hooded', 'wide', 'drooping'];
export const BROWS = ['soft', 'thick', 'thin', 'arched', 'straight', 'bushy'];
export const LIPS = ['even', 'full', 'thin', 'wide', 'small'];

// A number from 0 to 1, always the same for the same two.
export function noise(i, s = 0) {
  let h = Math.imul((i | 0) + 7919 * (s | 0) + 13, 374761393);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// Someone's own features: those they've been given, and the rest settled
// from `seed` (who they are), always the same.
export function featuresOf(look, seed = 0) {
  let h = seed | 0;
  if (!seed) for (const c of `${look.skin}|${look.eyeColor || ''}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const of = (list, v, k) => (list.includes(v) ? v : list[Math.floor(noise(h, k) * list.length)]);
  return {
    jaw: look.small ? 'child' : of(JAWS, look.jaw, 1),
    nose: look.small ? 'button' : of(NOSES, look.nose, 2),
    eyes: of(EYE_SHAPES, look.eyeShape, 3),
    brows: look.small ? 'soft' : of(BROWS, look.brows, 4),
    lips: of(LIPS, look.lips, 5),
    set: Math.round((noise(h, 6) - 0.5) * 2), // (eyes a little closer, or wider)
    old: !!look.stoop,
    h,
  };
}
