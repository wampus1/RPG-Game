// A creature the size of a person or less, for tools/art.mjs, off the same
// skeletons as the masters (biped.mjs, quad.mjs, figure.mjs): fewer things
// done, and a head big enough for its size to be read by.
//   Walks, stands, strikes (`attack`: the wind-up, then the blow, as
// sprites.lookFrame plays it) and flinches; and what more it's given
// (`also`: `rest`, laid down or sat till it wakes; `gilt`, turned to gold).
const n1 = (v) => Math.round(v * 100) / 100;
// What's on joint `j`, `k` times as big about it (not its material's shade,
// nor a line's nearness).
const grow = (text, j, k) => text.replace(new RegExp(`\\((${j}),([^)]*)\\)`, 'g'), (_, n, v) => `(${n},${v.split(',').map((x) => (Number.isNaN(+x) ? x : n1(+x * k))).join(',')})`);

export function small(c, o = {}) {
  const { head = 1, held = 1, as = null, idle, walk, wind, strike, hurt, ...more } = o;
  const A = c.anims;
  let model = c.model;
  if (head !== 1) model = grow(model, 'head|jaw|br\\d', head);
  if (held !== 1) model = grow(model, 'wp|wq', held);
  // (A blow of another kind than its strike: a spell, a voice.)
  const blow = A[as || 'strike'];
  const extra = Object.fromEntries(Object.entries(A).filter(([k]) => !['idle', 'walk', 'wind', 'strike', 'smash', 'roar', 'cast', 'breath', 'hurt'].includes(k)));
  return {
    ...c,
    mob: true,
    model,
    scale: c.scale,
    colours: c.colours || 40,
    marks: undefined,
    join: { attack: ['wind', 'blow'] },
    anims: { idle: A.idle, walk: A.walk, wind: A.wind, blow, hurt: A.hurt, ...extra },
    ...more,
  };
}
