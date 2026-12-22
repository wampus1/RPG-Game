// (Round 154) The same world, with one person's mind changed: does it end
// another way? Each great story is told twice from the same start; the
// second time, the evening before it's settled, the one power it turns on
// most (see hinges, arc.js) goes over to whoever's behind. Told a third
// time with nothing changed, to be sure the telling itself is steady.
//   node tools/flip.mjs [first seed] [seeds]
import { makeGame } from '../tests/helpers.mjs';
import { composeRising } from '../src/sim/saga/motifs/rising.js';
import { compose } from '../src/sim/saga/motifs/succession.js';
import { composeSchism } from '../src/sim/saga/motifs/schism.js';
import { MOTIFS } from '../src/sim/saga/core.js';
import { count, hinges, stance } from '../src/sim/saga/arc.js';
import { RNG } from '../src/util/rng.js';

const from = +(process.argv[2] || 1);
const many = +(process.argv[3] || 4);
// (The same dice each time.)
const dice = (seed) => {
  const r = new RNG(seed);
  Math.random = () => r.next();
};
function tell(kind, seed, flip) {
  dice(seed);
  const g = makeGame(seed * 7919, { learned: true, wg: 10 });
  const S = g.sim.saga;
  const R = g.sim.realms;
  const faults = [];
  S.fault = (t, e) => faults.push(String((e && e.stack) || e));
  const pump = () => {
    for (let k = 0; S.queue.length && k < 20; k++) for (const e of S.queue.splice(0)) S.handle(e);
  };
  g.sim.war.considerWars = () => {};
  const rng = new RNG(seed * 31);
  const civ = R.civs.filter((c) => !c.merged && R.members(c).length > 2)[seed % 2];
  for (const s of R.members(civ)) g.sim.layoutOf(s.id);
  const C = g.sim.layoutOf(R.realm(civ).capital);
  R.court(civ, C, g.day, new RNG(civ.id + 1));
  pump();
  S.threads.length = 0;
  let o = null;
  let old = null;
  if (kind === 'succession') {
    old = R.ruler(civ);
    o = old && compose(S, civ, { force: true });
    if (o) old.failing = g.day + 5;
  } else {
    for (const L of R.memberLayouts(civ)) {
      L.econ.unrest = 1.4;
      o = kind === 'rising' ? composeRising(S, L, { force: true }) : composeSchism(S, L, rng, { force: true });
      if (o) break;
    }
  }
  const th = o && S.begin(kind, o);
  if (!th) return null;
  let turned = null;
  for (let d = 0; d < 30 && !th.done; d++) {
    g.day++;
    if (old && !old.dead && g.day >= old.failing) {
      g.sim.recordDeath(C, old, 'old age', null, g.day);
      pump();
    }
    for (const m of [5, 600, 760]) {
      g.minute = m;
      if (th.done) break;
      if (!turned && th.vars.gather && S.now >= th.vars.gather - 1440) {
        const n = count(th);
        const i = hinges(th, 1)[0];
        if (i !== undefined && n.second) {
          const p = th.vars.p[i];
          const s = stance(th, p);
          const to = s.k === n.lead ? n.second : s.k === n.second ? n.lead : n.second;
          turned = p.name || p.k;
          if (flip) p.why.push({ k: to, v: 3 + Math.abs(s.margin), t: 'changed their mind' });
        }
      }
      const N = MOTIFS[kind].nodes[th.node];
      const fn = m === 5 ? N.day : N.hour;
      try {
        if (fn) fn(th, S, new RNG(seed * 1000 + d * 7 + m));
      } catch (e) {
        S.fault(th, e);
      }
      pump();
    }
  }
  return { end: `${th.done ? th.outcome : `~${th.node}`}${th.vars.won ? `:${th.vars.won}` : ''}`, turned, faults };
}
const sum = {};
for (let s = from; s < from + many; s++) {
  for (const kind of ['succession', 'rising', 'schism']) {
    const a = tell(kind, s, false);
    if (!a) continue;
    const again = tell(kind, s, false);
    const b = tell(kind, s, true);
    const q = (sum[kind] ||= { told: 0, turned: 0, other: 0, unsteady: 0 });
    q.told++;
    if (a.end !== again.end) q.unsteady++;
    if (a.turned) q.turned++;
    if (a.turned && a.end !== b.end) q.other++;
    console.log(`${kind} ${s}: ${a.end} | ${a.turned || 'no hinge'} | ${b.end}${a.end !== again.end ? ` (unsteady: ${again.end})` : ''}`);
    for (const f of [...a.faults, ...b.faults].slice(0, 1)) console.log('  FAULT', f.split('\n').slice(0, 3).join(' | '));
  }
}
console.log(JSON.stringify(sum));
process.exit(0);
