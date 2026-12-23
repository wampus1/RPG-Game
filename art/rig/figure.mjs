// Anything that isn't on four legs, for tools/art.mjs: a crab, a moth, a
// worm. Its joints and its parts are said as they are in ArtSystem's
// `sculpt`; what it does is said here as a few strong poses, and timed the
// way a master's blows go in this game (see rig/quad.mjs, which does the
// same for beasts): wound up slowly the wrong way, struck in two frames,
// past where it meant, and back.
const n1 = (v) => Math.round(v * 10) / 10;
export const P = (x, y, z = 0) => `(${n1(x)},${n1(y)},${n1(z)})`;

// `feet`: { joint: [x, y, z] } that stay where they stand but as it walks
// (`gait`: rules for that). `poses`: back (wound up), mid, hit, past (a
// blow), up, top, down (a heavier one), low, loud, loud2 (its voice), hurt.
// `rules`: idle, walk, and `late` for what trails behind in all of them.
export function figure(o) {
  const p = { ...o.poses };
  const rest = o.rest || {};
  const R = { ...o.rules };
  const late = R.late || [];
  const plant = Object.entries(o.feet || {}).map(([j, at]) => `hold [${j}] at=${P(...at)}`);
  const act = (n, keys, rules = [], once = true, feet = true) => ({ n, once, keys: keys.map(([f, q, e]) => (e ? [f, { ...rest, ...q }, e] : [f, { ...rest, ...q }])), rules: [...rules, ...(feet ? plant : []), ...late] });
  const delay = o.chain ? [`delay [${o.chain}] by=0.35`] : [];
  const still = { [o.first || o.joints[0].split(' ')[0]]: 0 };
  p.mid ||= p.hit;
  p.past ||= p.hit;
  p.up ||= p.back;
  p.top ||= p.up;
  p.down ||= p.hit;
  p.low ||= p.back;
  p.loud ||= p.up;
  p.loud2 ||= p.loud;
  p.hurt ||= p.back;
  const half = (q, k) => Object.fromEntries(Object.entries(q).map(([j, v]) => [j, typeof v === 'number' ? n1(v * k) : `(${`${v}`.replace(/[()]/g, '').split(',').map((x) => n1(+x * k)).join(',')})`]));
  const anims = {
    idle: act(8, [[0, still]], R.idle),
    walk: act(o.walkFrames || 8, [[0, still]], R.walk || R.idle, false, !o.gait),
    wind: act(4, [[0, still, 'out'], [3, p.back]], delay),
    strike: act(6, [[0, p.back, 'in'], [1, p.mid, 'in'], [2, p.hit], [3, p.past, 'out'], [5, half(p.past, 0.3)]], delay),
    smash: act(7, [[0, p.back, 'out'], [2, p.up], [3, p.top, 'in'], [4, p.down], [5, p.down, 'out'], [6, half(p.down, 0.35)]], delay),
    roar: act(7, [[0, still, 'out'], [1, p.low, 'in'], [3, p.loud], [5, p.loud2, 'out'], [6, half(p.loud, 0.3)]], [...delay, ...(R.roar || [])]),
    ...(p.cast ? { cast: act(6, [[0, half(p.back, 0.5), 'out'], [2, p.cast], [5, half(p.cast, 0.85)]], [...delay, ...(R.cast || [])]) } : {}),
    ...(p.breath ? { breath: act(6, [[0, p.back, 'in'], [2, p.breath], [5, half(p.breath, 0.9)]], [...delay, ...(R.breath || [])]) } : {}),
    hurt: act(2, [[0, p.hurt], [1, half(p.hurt, 0.5)]]),
    ...Object.fromEntries(Object.entries(o.also || {}).map(([k, a]) => [k, act(a.n, a.keys.map(([f, q, e]) => [f, q, e]), a.rules, a.once ?? true, a.planted ?? true)])),
  };
  if (o.gait) anims.walk.rules.push(...o.gait);
  anims.idle.once = false;
  return {
    rig: true,
    name: o.name,
    about: o.about,
    scale: o.scale,
    size: o.size,
    span: o.span,
    alpha: o.alpha,
    cx: o.cx || 0,
    drop: o.drop,
    soil: o.soil,
    looks: o.looks,
    colours: o.colours,
    fx: o.fx,
    mats: { u: '~-1', v: '~+1', ...o.mats },
    model: `${o.joints.map((l) => (l.startsWith('chain') ? l : `joint ${l}`)).join('\n')}\n${Object.entries(o.parts).filter(([, t]) => t).map(([n, t]) => `part ${n}\n${t}`).join('\n')}`,
    marks: o.marks,
    anims,
  };
}
