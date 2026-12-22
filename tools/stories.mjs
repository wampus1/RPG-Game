// (Round 154) How the world tells its stories with nobody playing: run a
// few worlds for a while, and set what came of it against the targets in
// docs/world-stories.md (section 6).
//   node tools/stories.mjs [days] [seed ...]
import { makeGame, stubInput } from '../tests/helpers.mjs';
import { MOTIFS } from '../src/sim/saga/core.js';

const IDLE = stubInput();

const ARCS = ['succession', 'rising', 'conspiracy', 'conquest', 'schism', 'outlaw'];
const days = +(process.argv[2] || 60);
const seeds = process.argv.slice(3).map(Number);
if (!seeds.length) seeds.push(777, 4242, 91);

const tally = (o, k, n = 1) => (o[k] = (o[k] || 0) + n);
for (const seed of seeds) {
  const g = makeGame(seed, { learned: true, wg: 10 });
  const S = g.sim.saga;
  S.quiet = true;
  const faults = {};
  const fault = S.fault.bind(S);
  S.fault = (th, e) => {
    tally(faults, `${th && th.m}: ${String((e && e.stack) || e).split('\n').slice(0, 3).join(' | ')}`);
    return fault(th, e);
  };
  // (Kept as they go: old ones are let go of by the game.)
  const all = new Map();
  const begin = S.begin.bind(S);
  S.begin = (m, o) => {
    const t = begin(m, o);
    if (t) all.set(t.id, t);
    return t;
  };
  const facts = new Map();
  const add = S.facts.add.bind(S.facts);
  S.facts.add = (o) => {
    const f = add(o);
    facts.set(f.id, f);
    return f;
  };
  const t0 = Date.now();
  let arcMs = 0;
  const daily = S.daily.bind(S);
  S.daily = (d) => {
    const t = performance.now();
    daily(d);
    arcMs += performance.now() - t;
  };
  for (let d = 0; d < days; d++) {
    // (A raid come ashore where you stand is played out first.)
    for (let i = 0; g.sim.war.live && i < 6000; i++) g.update(0.1, IDLE);
    g.player.dead = false;
    if (!g.skipDays(1)) {
      const w = g.sim.justice.jail ? 'in the cells' : g.player.dead ? 'dead' : g.sim.war.live ? 'war at the gates' : 'busy';
      console.log(`(stopped on day ${g.day}: ${w})`);
      break;
    }
    let n = 0;
    while (g.skipping && n++ < 200000) g.updateSkip(0.05);
  }
  const ms = Date.now() - t0;
  const depth = (f, seen = new Set()) => {
    if (!f || seen.has(f.id)) return 0;
    seen.add(f.id);
    return 1 + Math.max(0, ...f.because.map((i) => depth(facts.get(i), new Set(seen))));
  };
  const threads = [...all.values()];
  const tales = threads.filter((t) => !MOTIFS[t.m].daily); // (the odd jobs on the boards aren't stories)
  const arcs = threads.filter((t) => ARCS.includes(t.m));
  const caused = (t) => t.parent !== null || !!t.because || (ARCS.includes(t.m) && (t.vars.facts || []).some((i) => facts.get(i) && facts.get(i).because.length));
  const tasks = threads.flatMap((t) => t.tasks);
  const over = tasks.filter((t) => t.status !== 'open');
  const real = over.filter((t) => t.status !== 'void');
  const done = real.filter((t) => t.status === 'done');
  const pc = (a, b) => `${a} of ${b} (${Math.round((100 * a) / Math.max(1, b))}%)`;
  console.log(`\nWORLD ${seed}: ${g.day} days, ${Math.round(ms / 1000)}s (the stories' own days: ${(arcMs / 1000).toFixed(1)}s, ${((100 * arcMs) / ms).toFixed(1)}%)`);
  console.log(`  stories ${tales.length} (and ${threads.length - tales.length} odd jobs), caused by an earlier one: ${pc(tales.filter(caused).length, tales.length)}; great ones: ${pc(arcs.filter(caused).length, arcs.length)}`);
  console.log(`  longest chain ${Math.max(0, ...[...facts.values()].map((f) => depth(f)))}`);
  console.log(`  great stories ${arcs.length}, settled ${arcs.filter((t) => t.done && t.outcome !== 'cut_short').length}`);
  console.log(`  tasks finished by townsfolk or adventurers: ${pc(done.length, real.length)} (void ${over.length - real.length}, open ${tasks.length - over.length})`);
  const by = {};
  for (const t of arcs) tally((by[t.m] ||= {}), t.done ? t.outcome : `~${t.node}`);
  console.log('  endings', JSON.stringify(by));
  const kinds = {};
  for (const t of threads) {
    const k = (kinds[t.m] ||= [0, 0, 0, 0]);
    k[0]++;
    if (caused(t)) k[1]++;
    k[2] += t.tasks.filter((q) => q.status !== 'void' && q.status !== 'open').length;
    k[3] += t.tasks.filter((q) => q.status === 'done').length;
  }
  if (process.env.KINDS) console.log('  kinds [begun, caused, tasks over, done]\n   ', Object.entries(kinds).sort((a, b) => b[1][0] - a[1][0]).map(([k, v]) => `${k} ${v.join('/')}`).join('; '));
  if (process.env.DEEDS && g.sim.deeds) console.log('  deeds', JSON.stringify(g.sim.deeds.tally || {}));
  const F = [...facts.values()].sort((a, b) => depth(b) - depth(a))[0];
  if (process.env.TALE && F) for (let f = F; f; f = facts.get(f.because[0])) console.log(`    day ${Math.floor(f.at / 1440)}: ${f.text}`);
  if (Object.keys(faults).length) console.log('  FAULTS', faults);
}
process.exit(0);
