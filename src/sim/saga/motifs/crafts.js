// (Round 156) Stories out of the town's own work: what's learned there, made
// there, grown there, sold there, and forbidden there. Each changes the thing
// it's about:
//   - An invention: the town learns sooner what it was working towards, or
//     somebody loses their eyebrows (tech.js).
//   - A masterpiece: a blade worth having, and who gets it (quality.js).
//   - Blight in the fields: less grown till it's dealt with (econ.js).
//   - A law that bites: struck from the book, or not (laws.js).
//   - A price war: two shops, and everything cheap till one gives in (sim.js).
//   - Bones under a building site (works.js), and whose they were.
//   - A horse that won't be ridden (stables.js).
//   - Somebody who went down into the old places and didn't come back
//     (dungeons.js), and whoever's waiting.
import { motif, R } from '../core.js';
import { alive, ledger, mayorOf } from '../../econ.js';
import { warm } from '../../mind/memory.js';
import { LAWS, LAW_IDS, byDecree, lawOn, stance, support } from '../../laws.js';
import { TECHS } from '../../tech.js';
import { ITEMS } from '../../../world/items.js';
import { MODS, starKey } from '../../../world/quality.js';
import { removeItem } from '../../../game/inventory.js';
import { pick, layoutOf, laidTowns, townMid, recOf, isRec, has, nat, adults, someone, persuade, purse, repWith, playerName, townName, spotNear, bandsNear, DAY } from './lib.js';
import { foeFor } from '../why.js';
import { addFelt } from '../past.js';
import { hallPid } from '../arc.js';

const tid = (th) => `t${th.id}`;
const first = (r) => (r ? r.name.first : 'someone');
const last = (th, k) => th.names[k].split(' ')[0];
const pay = (S, pid, n) => S.asPid(pid, (p) => removeItem(p.inv, 'coin', n));
const daysIn = (th, S) => (S.now - th.nodeAt) / DAY;
const once = (th, pid, k) => !(th.vars.said || []).includes(`${pid}:${k}`);
const said = (th, pid, k) => { (th.vars.said ||= []).push(`${pid}:${k}`); };
const mood = (r, d) => { r.mood = Math.max(0, Math.min(1, (r.mood ?? 0.5) + d)); };
const about = (S, th, ...roles) => {
  const out = roles.map((k) => recOf(S, th.cast[k]));
  return out.every((r) => r && alive(r) && !r.migrated) ? out : null;
};
const inTown = (L, cast, vars, more = {}) => ({ cast: { ...cast, town: R.town(L.settlement.id) }, sid: L.settlement.id, vars, ...more });
const REC = (L, r) => R.rec(L.settlement.id, r.idx);
const towns = (S, rng, n = 3) => rng.shuffle(laidTowns(S)).slice(0, n);
// (A neighbour fetches what's wanted, if nobody else does.)
const fetched = { npcs: { folk: 0.18 }, npcPace: 0.4, npcTry: (th, t, who, S) => S.complete(t, who) };
const over = { lines: ['They\'ve swept up and gone home.'] };

// ------------------------------------------------------------ an invention
addFelt('invention', {
  maker: {
    worked: ['proud', '{x} built {$thing}, and it worked', 0.8], 'blew up': ['humbled', '{x} built {$thing}, and it took the roof off', 0.85], stopped: ['wronged', '{x} had {$thing} broken up by the neighbours', 0.85, 'doubter'], stolen: ['wronged', '{x} had the drawings for {$thing} stolen', 0.85],
  },
  doubter: { worked: ['humbled', '{x} told everyone {$thing} would never work', 0.55], 'blew up': ['proud', '{x} said {$thing} would blow up, and it did', 0.5] },
});
const TINKERS = ['scholar', 'blacksmith', 'carpenter', 'miller', 'glassblower', 'builder', 'miner', 'herbalist'];
motif({
  id: 'invention',
  family: 'crafts',
  max: 2,
  tone: 'calm',
  key: (o) => `invent:${o.sid}`,
  title: (th) => `${th.names.maker}'s Contraption`,
  scan(S, rng) {
    if (!rng.chance(0.06)) return null;
    for (const L of towns(S, rng)) {
      const st = S.sim.tech.stateOf(L.settlement);
      const def = st && st.current && (S.sim.tech.def(st, st.current) || TECHS[st.current]);
      if (!def) continue;
      const m = someone(L, rng, (r) => TINKERS.includes(r.job) && (nat(r, 'diligence') > 0.55 || has(r, 'bookish') || has(r, 'curious')));
      if (!m) continue;
      const d = foeFor(m, adults(L).filter((r) => r !== m && r.household !== m.household && (r.job === 'priest' || r.age === 'elder' || has(r, 'superstitious') || has(r, 'stubborn') || has(r, 'timid'))), rng);
      if (!d) continue;
      const parts = rng.pick([['iron_ingot', 4], ['planks', 16], ['leather', 5], ['coal', 12]]);
      return inTown(L, { maker: REC(L, m), doubter: REC(L, d) }, { tech: st.current, study: def.name.toLowerCase(), thing: rng.pick(['a thing with wheels', 'a pump that goes by itself', 'a lamp nobody has to light', 'an engine made of buckets', 'a very large kettle']), parts: parts[0], n: parts[1] });
    }
    return null;
  },
  nodes: {
    building: {
      enter(th, S) {
        const p = about(S, th, 'maker', 'doubter');
        if (!p) return S.end(th, 'faded');
        th.vars.done = 0;
        S.note(th, `${th.names.maker} is building ${th.vars.thing} behind the house. If it works it'll teach ${townName(S, th.sid)} a good deal about ${th.vars.study}. ${th.names.doubter} says it'll be the death of somebody.`, { news: [th.sid] });
        const t = S.post(th, {
          role: 'parts', kind: 'fetch', title: `Bring ${first(p[0])} ${th.vars.n} ${ITEMS[th.vars.parts].name.toLowerCase()} for the contraption`, sid: th.sid, giver: th.cast.maker, item: th.vars.parts, n: th.vars.n,
          pitch: `It's nearly there. I need ${th.vars.n} ${ITEMS[th.vars.parts].name.toLowerCase()}, and I've spent everything I had on the first three that didn't work.`,
          reward: { coins: Math.round((ITEMS[th.vars.parts].value || 1) * th.vars.n * 0.7) + 6, from: th.cast.maker, rep: 14, renown: th.sid, renownPts: 3, renownWhy: 'helping an inventor' },
        });
        t.offerLabel = 'What on earth is that?';
      },
      day(th, S, rng) {
        const p = about(S, th, 'maker', 'doubter');
        const L = layoutOf(S, th.sid);
        if (!p || !L) return S.end(th, 'faded');
        const [m, d] = p;
        th.vars.done += 0.12 + nat(m, 'diligence') * 0.1 + (th.vars.got ? 0.1 : 0) - (th.vars.care ? 0.04 : 0);
        if (!th.vars.quiet && !th.vars.tried && th.vars.done > 0.5) {
          th.vars.tried = true;
          if (rng.chance(nat(d, 'temper') * 0.3)) {
            warm(m, `n:${d.idx}`, -0.5);
            mood(m, -0.35);
            return S.end(th, 'stopped', `${th.names.doubter} went round with a few others and a sledgehammer. You can still find bits of ${th.vars.thing} in the hedge. "Somebody had to," they say.`, { news: [th.sid] });
          }
          S.note(th, `${th.names.doubter} has been to the hall about ${th.vars.thing}. The mayor went to look at it, and came back with a burnt sleeve and no opinion.`);
        }
        if (th.vars.done < 1) return;
        const luck = 0.4 + nat(m, 'diligence') * 0.3 + (th.vars.got ? 0.15 : 0) + (th.vars.care ? 0.2 : 0);
        const how = S.choose(th, [{ to: 'worked', w: luck }, { to: 'blew up', w: Math.max(0.08, 0.95 - luck) }, { to: 'stolen', w: th.vars.care ? 0.03 : 0.12 }], rng).to;
        if (how === 'worked') {
          const st = S.sim.tech.stateOf(L.settlement);
          const def = st && st.current && S.sim.tech.def(st, st.current);
          const got = S.sim.tech.addPoints(L.settlement, Math.round(((def && def.cost) || 100) * (th.vars.show ? 0.35 : 0.25)), S.day);
          mood(m, 0.35);
          m.coins = (m.coins || 0) + 25;
          return S.end(th, 'worked', `${th.names.maker} pulled the lever, and ${th.vars.thing} did exactly what it was meant to. Nobody was more surprised than ${first(m)}. ${got ? `${L.settlement.name} has learned ${(def ? def.name : th.vars.study).toLowerCase()} by it.` : `It's put ${L.settlement.name} a long way on with ${(def ? def.name : th.vars.study).toLowerCase()}.`}`, { news: [th.sid] });
        }
        if (how === 'stolen') {
          mood(m, -0.3);
          const T = laidTowns(S).filter((q) => q !== L && S.sim.tech.stateOf(q.settlement) !== S.sim.tech.stateOf(L.settlement));
          const to = T.length ? rng.pick(T) : null;
          const st = to && S.sim.tech.stateOf(to.settlement);
          const def = st && st.current && S.sim.tech.def(st, st.current);
          if (def) S.sim.tech.addPoints(to.settlement, Math.round((def.cost || 100) * 0.2), S.day);
          return S.end(th, 'stolen', `Somebody went through ${th.names.maker}'s window and took the drawings.${to ? ` They're building one in ${to.settlement.name} now, and calling it their own.` : ''}`, { news: [th.sid] });
        }
        m.hp = Math.max(2, Math.round((m.hp ?? m.maxHp ?? 20) * (th.vars.show ? 0.35 : 0.5)));
        mood(m, -0.3);
        if (th.vars.show) for (const q of adults(L).slice(0, 5)) q.hp = Math.max(4, Math.round((q.hp ?? q.maxHp ?? 20) * 0.75));
        S.end(th, 'blew up', `${th.names.maker} pulled the lever. They heard it in the next valley. ${first(m)}'s eyebrows are expected back by the spring.${th.vars.show ? ' So are several other people\'s.' : ''}`, { news: [th.sid] });
      },
      fade: 16,
    },
  },
  tasks: { parts: { ...fetched, done: (th) => { th.vars.got = true; }, thanks: () => ['These are perfect. Stand back. Behind the wall, I mean.'] } },
  townTalk(th, npc, pid) {
    if (isRec(npc, th.cast.maker) && once(th, pid, 'm')) return [{ id: 'sg7_care', arg: tid(th), label: 'Try it somewhere empty first. Twice.' }, { id: 'sg7_show', arg: tid(th), label: 'Get the whole town out to see it.' }];
    if (isRec(npc, th.cast.doubter) && !th.vars.quiet && once(th, pid, 'd')) return [{ id: 'sg7_hush', arg: tid(th), label: `Leave ${last(th, 'maker')} be. It might even work.` }];
    return [];
  },
  respond(th, npc, pid, id, arg, S) {
    if (th.done) return over;
    const rng = S.rng(th, 0x1e7);
    S.touch(th, pid);
    if (id === 'sg7_care') {
      said(th, pid, 'm');
      th.vars.care = true;
      return { lines: ['Empty. Yes. I should have thought of that. It\'ll take a little longer.'] };
    }
    if (id === 'sg7_show') {
      said(th, pid, 'm');
      th.vars.show = true;
      return { lines: ['All of them? If it works, they\'ll never forget it!', '(And if it doesn\'t, they won\'t forget that either.)'] };
    }
    if (id === 'sg7_hush') {
      said(th, pid, 'd');
      if (!persuade(S, npc, rng, 0.35, has(npc.rec, 'stubborn') ? 0.2 : 0)) return { lines: ['It hums at night. Have you heard it hum?'] };
      th.vars.quiet = true;
      return { lines: ['...If it so much as smokes, I\'m holding you to account.'] };
    }
    return null;
  },
});

// ------------------------------------------------------------ a masterpiece
addFelt('masterpiece', {
  smith: { sold: ['proud', '{x} made the best blade {x} ever will, and it went to somebody who\'ll use it', 0.6], hung: ['proud', '{x} made a blade so good it hangs in the hall', 0.75], cracked: ['humbled', '{x} spent a month on a blade, and it cracked in the water', 0.7], stolen: ['wronged', '{x} made the best blade of {their} life, and had it stolen', 0.85] },
});
motif({
  id: 'masterpiece',
  family: 'crafts',
  max: 2,
  tone: 'calm',
  key: (o) => `master:${o.cast.smith.sid}:${o.cast.smith.idx}`,
  title: (th) => `The Best Blade ${th.names.smith} Ever Made`,
  scan(S, rng) {
    if (!rng.chance(0.045)) return null;
    for (const L of towns(S, rng)) {
      const m = someone(L, rng, (r) => r.job === 'blacksmith' && !r.apprentice);
      if (m) return inTown(L, { smith: REC(L, m) }, { n: rng.int(5, 9) });
    }
    return null;
  },
  nodes: {
    forging: {
      enter(th, S) {
        const p = about(S, th, 'smith');
        if (!p) return S.end(th, 'faded');
        S.note(th, `${th.names.smith} has shut the forge to customers, and is making one sword. "Just the one," they say. "Come back when the noise stops."`, { news: [th.sid] });
        const t = S.post(th, {
          role: 'iron', kind: 'fetch', title: `Bring ${first(p[0])} ${th.vars.n} iron ingots, the good kind`, sid: th.sid, giver: th.cast.smith, item: 'iron_ingot', n: th.vars.n,
          pitch: `Everyone brings me pots to mend. Once, before my hands go, I want to make something right. I need ${th.vars.n} ingots and to be let alone.`,
          reward: { coins: th.vars.n * 8, from: th.cast.smith, rep: 14 },
        });
        t.offerLabel = 'The sign says closed. What are you making?';
      },
      day(th, S, rng) {
        const p = about(S, th, 'smith');
        if (!p) return S.end(th, 'faded');
        if (daysIn(th, S) < (th.vars.got ? 2 : 5)) return;
        const [m] = p;
        const sk = (m.skills && m.skills.crafting) || 0.5;
        const q = sk * 0.6 + nat(m, 'diligence') * 0.25 + (th.vars.got ? 0.25 : 0) + rng.float(-0.2, 0.2);
        if (q < 0.4) {
          mood(m, -0.25);
          return S.end(th, 'cracked', `${th.names.smith} put the blade in the water, and it cracked from end to end. They opened the forge again the same afternoon, and mended a pot.`, { news: [th.sid] });
        }
        const mods = rng.shuffle(Object.keys(MODS.blade).slice(0, 8)).slice(0, q > 0.75 ? 2 : 1);
        th.vars.key = starKey(rng.chance(0.4) ? 'steel_sword' in ITEMS ? 'steel_sword' : 'iron_sword' : 'iron_sword', q > 0.75 ? 4 : 3, 'c', rng.int(0, 1200), mods);
        th.vars.cost = Math.max(40, Math.round((ITEMS[th.vars.key].value || 60) * (th.vars.got ? 0.8 : 1.2)));
        S.go(th, 'finished');
      },
      fade: 14,
    },
    finished: {
      enter(th, S) {
        S.note(th, `${th.names.smith} has finished it: ${ITEMS[th.vars.key].name}. It's on the counter, on a cloth, and people come in just to look. ${th.names.smith} hasn't decided who should have it.`, { news: [th.sid] });
        const t = S.post(th, {
          role: 'whose', kind: 'talk', title: `See the blade ${last(th, 'smith')} made`, sid: th.sid, giver: null, target: th.cast.smith,
          pitch: 'It\'s for somebody. I just don\'t know who yet.', reward: { fame: 0.5 },
        });
        t.rumour = `${th.names.smith} has made the best sword anyone's seen, and doesn't know who to give it to`;
      },
      day(th, S, rng) {
        const p = about(S, th, 'smith');
        const L = layoutOf(S, th.sid);
        if (!p || !L) return S.end(th, 'faded');
        if (daysIn(th, S) < 5) return;
        const how = S.choose(th, [{ to: 'sold', w: 1.2 }, { to: 'hung', w: 0.6 }, { to: 'stolen', w: L.econ.laws && L.econ.laws.curfew ? 0.1 : 0.35 }], rng).to;
        blade(th, S, L, p[0], how, null);
      },
      fade: 9,
    },
  },
  tasks: {
    iron: { ...fetched, done: (th) => { th.vars.got = true; }, thanks: () => ['Listen to that. Hear it ring? That\'s the kind.'] },
    whose: { how: (th, t, S) => `${th.names.smith} in ${townName(S, th.sid)} will sell it to somebody who'd use it (¤${th.vars.cost}), or hang it in the hall if you say so.` },
  },
  townTalk(th, npc, pid) {
    return th.node === 'finished' && isRec(npc, th.cast.smith) ? [{ id: 'sg7_blade', arg: tid(th), label: 'Is that the sword?' }] : [];
  },
  respond(th, npc, pid, id, arg, S) {
    if (th.done || th.node !== 'finished') return over;
    if (id !== 'sg7_blade') return null;
    const [, w] = String(arg).split(':');
    const L = layoutOf(S, th.sid);
    S.touch(th, pid);
    if (!w) {
      return { lines: [`There. ${ITEMS[th.vars.key].name}. I'll never make another like it. I want ¤${th.vars.cost}, and I want it used.`], choices: [
        { id: 'sg7_blade', arg: `${tid(th)}:buy`, label: `I'll use it. (¤${th.vars.cost})` },
        { id: 'sg7_blade', arg: `${tid(th)}:hang`, label: 'It should hang in the hall, with your name under it.' },
        { id: 'sg7_blade', arg: `${tid(th)}:watch`, label: 'Give it to the watch. They keep the gate.' },
      ], back: 'It\'s beautiful.' };
    }
    if (w === 'buy' && purse(S, pid) < th.vars.cost) return { lines: [`¤${th.vars.cost}. Come back when you have it. I'll wait a day or two.`] };
    const t = S.tasksOf(th, 'whose')[0];
    if (t && t.status === 'open') S.complete(t, R.pl(pid));
    if (w === 'buy') {
      pay(S, pid, th.vars.cost);
      npc.rec.coins = (npc.rec.coins || 0) + th.vars.cost;
      S.give(pid, th.vars.key, 1);
      blade(th, S, L, npc.rec, 'sold', pid);
      return { lines: ['Bring it back to be sharpened. Nobody else touches it. Promise me.'], close: true };
    }
    repWith(S, L, npc.rec, 12);
    blade(th, S, L, npc.rec, w === 'hang' ? 'hung' : 'watch', pid);
    return { lines: [w === 'hang' ? 'With my name... My mother should have seen that.' : 'The watch. Yes. It\'ll be cold up there, and it\'ll be in somebody\'s hand. I\'d like that.'], close: true };
  },
});
function blade(th, S, L, m, how, pid) {
  mood(m, how === 'stolen' ? -0.4 : 0.3);
  const by = pid ? playerName(S.game, pid, S) : null;
  if (how === 'watch') {
    const g = adults(L).filter((r) => r.job === 'guard' && r.equipment).sort((a, b) => nat(b, 'bravery') - nat(a, 'bravery'))[0];
    if (g) {
      g.equipment.weapon = th.vars.key;
      warm(g, `n:${m.idx}`, 0.4);
    }
    return S.end(th, 'sold', g ? `The sword went to ${g.name.first} ${g.name.last} of the watch, because ${by} thought it should. They haven't put it down.` : 'The sword went to the watch, who have nobody to carry it yet.', { news: [th.sid] });
  }
  if (how === 'hung') {
    if (pid) S.asPid(pid, () => S.sim.addRenown(th.sid, 3, 'seeing good work honoured'));
    return S.end(th, 'hung', `The sword hangs in the hall of ${L.settlement.name}, with ${th.names.smith}'s name under it. ${first(m)} goes in to look at it when they think nobody's about.`, { news: [th.sid] });
  }
  if (how === 'stolen') {
    const b = bandsNear(S, th.sid, 12)[0];
    S.emit('robbery', { sid: th.sid });
    return S.end(th, 'stolen', `The sword's gone from ${th.names.smith}'s counter. The cloth was folded.${b ? ` They say ${b.name || 'an outlaw'}'s lot have something new and shining.` : ''}`, { news: [th.sid] });
  }
  if (!pid) m.coins = (m.coins || 0) + th.vars.cost;
  S.end(th, 'sold', by ? `${by} carries the best sword ${th.names.smith} ever made.` : `${th.names.smith} sold the sword to a captain passing through, and shut the forge for the day, and was seen crying a little.`, { news: [th.sid] });
}

// ------------------------------------------------------------ blight
addFelt('blight', {
  farmer: { cured: ['saved', '{x} had the fields saved, when they were black to the hedge', 0.75], burnt: ['ruined', '{x} had to burn {their} own fields', 0.8], spread: ['ruined', '{x} lost the lot to blight', 0.9], passed: ['mended', '{x} thought the fields were lost, and they weren\'t', 0.5] },
});
motif({
  id: 'blight',
  family: 'crafts',
  max: 1,
  tone: 'hard',
  key: (o) => `blight:${o.sid}`,
  title: (th, S) => `The Black Fields of ${townName(S, th.sid)}`,
  scan(S, rng) {
    if (!rng.chance(0.03)) return null;
    for (const L of towns(S, rng)) {
      if ((L.econ.blight || 0) > S.day - 25 || adults(L).filter((r) => r.job === 'farmer').length < 2) continue;
      const f = someone(L, rng, (r) => r.job === 'farmer');
      if (f) return inTown(L, { farmer: REC(L, f) }, { n: rng.int(6, 10) });
    }
    return null;
  },
  nodes: {
    black: {
      enter(th, S) {
        const p = about(S, th, 'farmer');
        const L = layoutOf(S, th.sid);
        if (!p || !L) return S.end(th, 'faded');
        // (Less grown, till it's dealt with: see produce in econ.js.)
        L.econ.blight = S.day + 8;
        S.note(th, `The leaves have gone black in ${th.names.farmer}'s field, and it's spreading. If it takes the rest there'll be little to eat in ${L.settlement.name}.`, { news: [th.sid] });
        const t = S.post(th, {
          role: 'cure', kind: 'fetch', title: `Bring ${first(p[0])} ${th.vars.n} herbs to wash the fields`, sid: th.sid, giver: th.cast.farmer, item: 'herb', n: th.vars.n,
          pitch: `My grandmother used to boil herbs and wash every stalk. ${th.vars.n} bundles would do the field. Otherwise it's the torch, and I planted every row of that.`,
          reward: { coins: 15 + th.vars.n * 3, from: R.town(th.sid), rep: 15, renown: th.sid, renownPts: 5, renownWhy: 'saving the harvest', fame: 1 },
        });
        t.offerLabel = 'What\'s wrong with the wheat?';
        t.rumour = `The fields of ${L.settlement.name} are blighted`;
      },
      day(th, S, rng) {
        const p = about(S, th, 'farmer');
        const L = layoutOf(S, th.sid);
        if (!p || !L) return S.end(th, 'faded');
        const n = daysIn(th, S);
        // (Frightened people look for somebody to blame.)
        if (!th.vars.blamed && n >= 2 && rng.chance(0.12)) {
          th.vars.blamed = true;
          const odd = adults(L).filter((r) => r !== p[0] && r.job !== 'mayor' && r.job !== 'guard' && (r.job === 'herbalist' || has(r, 'reserved') || has(r, 'gloomy') || r.age === 'elder'));
          if (odd.length) S.split(th, 'witch_hunt', inTown(L, { accused: REC(L, rng.pick(odd)) }, { why: 'the blight in the fields' }), 'Somebody has said it aloud: the blight isn\'t natural. Somebody brought it.');
        }
        if (n < 5) return;
        const how = S.choose(th, [{ to: 'passed', w: L.econ.moist ? 0.3 : 0.6 }, { to: 'burnt', w: 0.5 + nat(p[0], 'bravery') * 0.6 }, { to: 'spread', w: 0.7 }], rng).to;
        fields(th, S, L, p[0], how);
      },
      fade: 12,
    },
  },
  tasks: { cure: { ...fetched, npcPace: 0.15, done: (th, t, by, S) => { const L = layoutOf(S, th.sid); if (L) fields(th, S, L, recOf(S, th.cast.farmer), 'cured', t.doneName); }, thanks: () => ['Every stalk. I\'ll be out there all night. Thank you.'] } },
  townTalk(th, npc, pid) {
    return isRec(npc, th.cast.farmer) && once(th, pid, 'f') ? [{ id: 'sg7_burn', arg: tid(th), label: 'Burn it now, before it takes everyone\'s.' }] : [];
  },
  respond(th, npc, pid, id, arg, S) {
    if (th.done) return over;
    if (id !== 'sg7_burn') return null;
    said(th, pid, 'f');
    S.touch(th, pid);
    if (!persuade(S, npc, S.rng(th, 0xb11), 0.35 + nat(npc.rec, 'kindness') * 0.2, has(npc.rec, 'stubborn') ? 0.2 : 0)) return { lines: ['It\'s my father\'s field. Find me another way.'] };
    fields(th, S, layoutOf(S, th.sid), npc.rec, 'burnt', playerName(S.game, pid, S));
    return { lines: ['...You\'re right. Stand upwind.'], close: true };
  },
});
function fields(th, S, L, f, how, by = null) {
  if (th.done) return;
  const town = L.settlement.name;
  if (how === 'cured' || how === 'passed') L.econ.blight = null;
  if (how === 'burnt') {
    L.econ.blight = S.day + 2;
    if (f) f.coins = Math.round((f.coins || 0) * 0.5);
  }
  if (how === 'spread') L.econ.blight = S.day + 14;
  if (f) mood(f, how === 'cured' || how === 'passed' ? 0.3 : -0.3);
  if (how === 'spread') S.facts.add({ k: 'famine', w: 3, sid: th.sid, civs: L.settlement.civ ? [L.settlement.civ.id] : [], text: `Blight took the fields of ${town}.` });
  S.end(th, how, {
    cured: `The fields of ${town} are green again.${by ? ` ${by} brought what was needed.` : ''}`,
    passed: `It rained for a day and a night, and in the morning the new leaves were clean. Nobody in ${town} knows why.`,
    burnt: `${th.names.farmer} burnt the field${by ? `, on ${by}'s word` : ''}, and stood there till it was out. The others were saved by it.`,
    spread: `It's in every field round ${town} now. There'll be little grown for a fortnight, and people are counting sacks.`,
  }[how], { news: [th.sid] });
}

// ------------------------------------------------------------ a law that bites
addFelt('hard_law', {
  bold: { repealed: ['proud', '{x} had a law struck out by asking for it', 0.8], upheld: ['humbled', '{x} went to the hall about a law, and was shown the door', 0.8, 'mayor'], defied: ['wronged', '{x} {was} fined for breaking a bad law, and paid it, and broke it again', 0.8, 'mayor'] },
  mayor: { repealed: ['mended', '{x} admitted a law was wrong, and the roof didn\'t fall in', 0.5] },
});
motif({
  id: 'hard_law',
  family: 'crafts',
  max: 2,
  key: (o) => `law:${o.sid}`,
  title: (th, S) => `${last(th, 'bold')} against the ${LAWS[th.vars.law].name}`,
  scan(S, rng) {
    if (!rng.chance(0.05)) return null;
    for (const L of towns(S, rng, 4)) {
      const m = mayorOf(L);
      if (!m) continue;
      const on = LAW_IDS.filter((id) => lawOn(L, id) && !byDecree(L, id)); // (The crown's own aren't the mayor's to strike out.)
      if (!on.length) continue;
      const law = rng.pick(on);
      const p = adults(L).filter((r) => r !== m && r.job !== 'guard').map((r) => ({ r, v: -stance(r, law) + nat(r, 'bravery') * 0.4 })).filter((q) => q.v > 0.35).sort((a, b) => b.v - a.v)[0];
      if (p) return inTown(L, { bold: REC(L, p.r), mayor: REC(L, m) }, { law, need: 4 + Math.round(adults(L).length * 0.12) });
    }
    return null;
  },
  nodes: {
    asking: {
      enter(th, S) {
        const p = about(S, th, 'bold', 'mayor');
        const L = layoutOf(S, th.sid);
        if (!p || !L) return S.end(th, 'faded');
        const law = LAWS[th.vars.law];
        th.vars.names = 1;
        const fine = Math.min(p[0].coins || 0, 12);
        p[0].coins = (p[0].coins || 0) - fine;
        L.econ.treasury += fine;
        S.note(th, `${th.names.bold} was fined ¤${fine || 12} under the ${law.name.toLowerCase()}, and has nailed the summons to the door of the hall. Under it there's a sheet of paper, for names.`, { news: [th.sid] });
        const t = S.post(th, {
          role: 'side', kind: 'talk', title: `Take a side over the ${law.name.toLowerCase()}`, sid: th.sid, giver: null, target: th.cast.bold,
          pitch: `"${law.desc}" Who does that help? Who? Put your name down. Or talk to the mayor, if they'll talk to you.`,
          reward: { rep: 0, renown: th.sid, renownPts: 3, renownWhy: 'speaking up about a law', fame: 0.5 },
        });
        t.rumour = `${th.names.bold} is getting up a petition against the ${law.name.toLowerCase()}`;
        // (Someone playing who governs here: it's their answer that's wanted.)
        const gp = hallPid(S, th.sid);
        if (gp) {
          S.hear(gp, t);
          S.touch(th, gp);
          S.tell(gp, `${th.names.bold} of ${L.settlement.name} has nailed a petition to the door of your hall, against the ${law.name.toLowerCase()}, and wants an answer from you.`, '#ffe0a0');
        }
      },
      day(th, S, rng) {
        const p = about(S, th, 'bold', 'mayor');
        const L = layoutOf(S, th.sid);
        if (!p || !L) return S.end(th, 'faded');
        if (!lawOn(L, th.vars.law)) return S.end(th, 'repealed', `The ${LAWS[th.vars.law].name.toLowerCase()} is gone from the book. ${th.names.bold} has kept the summons, and framed it.`, { news: [th.sid] });
        th.vars.names += Math.max(0, Math.round(rng.float(0, 2.5) + nat(p[0], 'sociability') * 2 - support(L, th.vars.law) * 4));
        if (daysIn(th, S) < 4) return;
        // (Someone playing who governs here has it to decide: they were asked.)
        if (hallPid(S, th.sid) && daysIn(th, S) < 9) return;
        const enough = th.vars.names >= th.vars.need;
        const yes = rng.chance((enough ? 0.6 : 0.12) + nat(p[1], 'kindness') * 0.2 + (th.vars.word || 0) - (has(p[1], 'stubborn') ? 0.15 : 0));
        if (yes) return strike(th, S, L, null);
        if (nat(p[0], 'bravery') > 0.55 && rng.chance(0.6)) {
          warm(p[0], `n:${p[1].idx}`, -0.35);
          S.facts.add({ k: 'refused', w: 2, sid: th.sid, civs: L.settlement.civ ? [L.settlement.civ.id] : [], text: `${th.names.bold} of ${L.settlement.name} openly broke the ${LAWS[th.vars.law].name.toLowerCase()}, and was cheered for it.` });
          return S.end(th, 'defied', `The mayor put ${th.vars.names} names in a drawer. ${th.names.bold} broke the ${LAWS[th.vars.law].name.toLowerCase()} again the same day, on the steps of the hall, and people clapped.`, { news: [th.sid] });
        }
        warm(p[0], `n:${p[1].idx}`, -0.2);
        S.end(th, 'upheld', `The mayor counted ${th.vars.names} names, said it was very interesting, and kept the ${LAWS[th.vars.law].name.toLowerCase()}.`, { news: [th.sid] });
      },
      fade: 12,
    },
  },
  tasks: { side: { how: (th, t, S, pid) => hallPid(S, th.sid) === pid ? `Talk to ${th.names.bold} in ${townName(S, th.sid)}, and say whether the law stands. If you don't answer, your steward will.` : `Sign ${th.names.bold}'s petition in ${townName(S, th.sid)}, or talk to ${th.names.mayor} at the hall, for it or against it.` } },
  townTalk(th, npc, pid, S) {
    const out = [];
    const rules = hallPid(S, th.sid) === pid;
    if (isRec(npc, th.cast.bold)) {
      if (rules) return [{ id: 'sg7_decide', arg: `${tid(th)}:yes`, label: 'You\'re right. I\'ll strike it out.' }, { id: 'sg7_decide', arg: `${tid(th)}:no`, label: 'I\'ve read your names. The law stands.' }];
      if (once(th, pid, 'sign')) out.push({ id: 'sg7_sign', arg: tid(th), label: 'Give me the pen.' });
    }
    if (isRec(npc, th.cast.mayor) && !rules && once(th, pid, 'mayor')) {
      out.push({ id: 'sg7_word', arg: `${tid(th)}:for`, label: `Strike out the ${LAWS[th.vars.law].name.toLowerCase()}. It does no good.` });
      out.push({ id: 'sg7_word', arg: `${tid(th)}:against`, label: `Keep the ${LAWS[th.vars.law].name.toLowerCase()}. They'll get used to it.` });
    }
    return out;
  },
  respond(th, npc, pid, id, arg, S) {
    if (th.done) return over;
    const L = layoutOf(S, th.sid);
    const [, w] = String(arg).split(':');
    const t = S.tasksOf(th, 'side')[0];
    const done = () => t && t.status === 'open' && S.complete(t, R.pl(pid));
    S.touch(th, pid);
    if (id === 'sg7_sign') {
      said(th, pid, 'sign');
      th.vars.names += 1 + Math.min(6, Math.round(((S.game.hero && S.game.hero.stats && S.game.hero.stats.cha) || 2) * 0.8));
      repWith(S, L, npc.rec, 8);
      th.vars.helpedBy = pid;
      done();
      S.note(th, `${playerName(S.game, pid, S)} signed, and a few who'd been hanging back signed after.`, { by: pid });
      return { lines: [`That's ${th.vars.names}. They'll listen at ${th.vars.need}. I've borrowed a bell.`] };
    }
    if (id === 'sg7_word') {
      said(th, pid, 'mayor');
      const ok = persuade(S, npc, S.rng(th, 0x1a3), 0.35, has(npc.rec, 'stubborn') ? 0.2 : 0);
      if (ok) th.vars.word = (th.vars.word || 0) + (w === 'for' ? 0.4 : -0.4);
      if (ok && w === 'for') th.vars.helpedBy = pid;
      const b = recOf(S, th.cast.bold);
      if (w === 'against' && b) repWith(S, L, b, -10);
      done();
      return { lines: [ok ? (w === 'for' ? 'You think so? ...I\'ll look at it again. I never liked it much.' : 'Quite. If I give way on this, what will they want next?') : 'I\'ll weigh it with everything else.'] };
    }
    if (id === 'sg7_decide' && hallPid(S, th.sid) === pid) {
      if (w === 'yes') {
        th.vars.helpedBy = pid;
        repWith(S, L, npc.rec, 20);
        done();
        strike(th, S, L, pid);
        return { lines: ['You... just like that? I had a speech.'], close: true };
      }
      repWith(S, L, npc.rec, -20);
      S.end(th, 'upheld', `${playerName(S.game, pid, S)} read every name on ${th.names.bold}'s petition, and kept the ${LAWS[th.vars.law].name.toLowerCase()} all the same.`, { news: [th.sid] });
      return { lines: ['Then at least you read them.'], close: true };
    }
    return null;
  },
});
function strike(th, S, L, pid) {
  L.econ.laws[th.vars.law] = false;
  const name = LAWS[th.vars.law].name.toLowerCase();
  ledger(L, S.day, `The ${name} was repealed, on the petition of ${th.names.bold}.`);
  const b = recOf(S, th.cast.bold);
  if (b) mood(b, 0.3);
  S.end(th, 'repealed', `${pid ? playerName(S.game, pid, S) : 'The mayor'} struck the ${name} from the book of ${L.settlement.name}. ${th.names.bold} asked to keep the pen.`);
}

// ------------------------------------------------------------ a price war
addFelt('price_war', {
  a: { won: ['proud', '{x} outlasted {b}, down to the last coin', 0.6], beaten: ['ruined', '{x} {was} undercut by {b} till there was nothing left in the till', 0.9, 'b'], truce: ['mended', '{x} and {b} nearly ruined each other, and shook on it instead', 0.5, '+b'] },
  b: { beaten: ['proud', '{x} outlasted {a}, down to the last coin', 0.6], won: ['ruined', '{x} {was} undercut by {a} till there was nothing left in the till', 0.9, 'a'], truce: ['mended', '{x} and {a} nearly ruined each other, and shook on it instead', 0.5, '+a'] },
});
const KEEPERS = ['blacksmith', 'tailor', 'baker', 'carpenter', 'merchant', 'innkeeper', 'herbalist', 'butcher', 'cook'];
motif({
  id: 'price_war',
  family: 'crafts',
  max: 2,
  key: (o) => `prices:${o.sid}`,
  title: (th, S) => `The Price War in ${townName(S, th.sid)}`,
  scan(S, rng) {
    if (!rng.chance(0.05)) return null;
    for (const L of towns(S, rng)) {
      const k = adults(L).filter((r) => KEEPERS.includes(r.job));
      const a = k.length > 1 && rng.pick(k);
      const b = a && foeFor(a, k.filter((q) => q !== a && q.household !== a.household), rng);
      if (b) return inTown(L, { a: REC(L, a), b: REC(L, b) }, {});
    }
    return null;
  },
  nodes: {
    cutting: {
      enter(th, S) {
        const p = about(S, th, 'a', 'b');
        const L = layoutOf(S, th.sid);
        if (!p || !L) return S.end(th, 'faded');
        th.vars.purse = { a: 60 + (p[0].coins || 0) * 0.5, b: 60 + (p[1].coins || 0) * 0.5 };
        // (What they ask, meanwhile: see priceParts in sim.js.)
        L.econ.priceWar = { ids: [p[0].idx, p[1].idx], m: 0.75, until: S.day + 14 };
        S.note(th, `${th.names.a} put a sign up: "Cheaper than ${first(p[1])}." By noon ${th.names.b} had a bigger one. Everything's a quarter off at both, and neither of them is sleeping.`, { news: [th.sid] });
        const t = S.post(th, {
          role: 'end', kind: 'talk', title: `See about the price war in ${L.settlement.name}`, sid: th.sid, giver: null, target: th.cast.a,
          pitch: 'If it goes on, one of them will lose the shop.', reward: { fame: 0.5, renown: th.sid, renownPts: 2, renownWhy: 'settling a price war' },
        });
        t.rumour = `${th.names.a} and ${th.names.b} are selling everything at a loss, to spite each other`;
      },
      day(th, S, rng) {
        const p = about(S, th, 'a', 'b');
        const L = layoutOf(S, th.sid);
        if (!p || !L) return S.end(th, 'faded');
        p.forEach((r, i) => {
          const k = 'ab'[i];
          const loss = rng.int(6, 16) - Math.round(nat(r, 'diligence') * 4) - (th.vars.friend === k ? 5 : 0);
          th.vars.purse[k] -= Math.max(1, loss);
          r.coins = Math.max(0, (r.coins || 0) - Math.max(1, Math.round(loss * 0.4)));
        });
        const out = ['a', 'b'].filter((k) => th.vars.purse[k] <= 0);
        if (out.length === 1 || (out.length === 2 && rng.chance(0.5))) {
          const lost = out[0];
          const won = lost === 'a' ? 'b' : 'a';
          mood(p[lost === 'a' ? 0 : 1], -0.4);
          warm(p[lost === 'a' ? 0 : 1], `n:${p[won === 'a' ? 0 : 1].idx}`, -0.4);
          return S.end(th, won === 'a' ? 'won' : 'beaten', `${th.names[lost]} took the sign down this morning, and then the shutters. ${th.names[won]} has put the prices back up, and then a little more.`, { news: [th.sid] });
        }
        if (out.length === 2 || (daysIn(th, S) > 4 && rng.chance(0.12 + (nat(p[0], 'kindness') + nat(p[1], 'kindness')) * 0.08))) shake(th, S, L, p, null);
      },
      fade: 13,
    },
  },
  ended(th, S) {
    const L = layoutOf(S, th.sid);
    if (L && L.econ.priceWar && !L.econ.priceWar.fixed) L.econ.priceWar = null;
  },
  tasks: { end: { how: (th, t, S) => `Talk to ${th.names.a} or ${th.names.b} in ${townName(S, th.sid)}: settle it, back one of them, or enjoy the prices.` } },
  townTalk(th, npc, pid) {
    const me = isRec(npc, th.cast.a) ? 'a' : isRec(npc, th.cast.b) ? 'b' : null;
    if (!me || !once(th, pid, me)) return [];
    return [
      { id: 'sg7_shake', arg: `${tid(th)}:${me}`, label: 'You\'ll both be ruined. Shake on it.' },
      { id: 'sg7_fix', arg: `${tid(th)}:${me}`, label: 'Why not agree a price between you? A higher one.' },
      { id: 'sg7_back', arg: `${tid(th)}:${me}`, label: 'Here\'s ¤30. Outlast them.' },
    ];
  },
  respond(th, npc, pid, id, arg, S) {
    if (th.done) return over;
    const [, me] = String(arg).split(':');
    const p = about(S, th, 'a', 'b');
    const L = layoutOf(S, th.sid);
    if (!p || !L || !th.vars.purse[me]) return over;
    const rng = S.rng(th, 0x9a3 + npc.rec.idx);
    const t = S.tasksOf(th, 'end')[0];
    const done = () => t && t.status === 'open' && S.complete(t, R.pl(pid));
    S.touch(th, pid);
    if (id === 'sg7_back') {
      if (purse(S, pid) < 30) return { lines: ['Thirty would do it. You haven\'t got thirty.'] };
      said(th, pid, me);
      pay(S, pid, 30);
      npc.rec.coins = (npc.rec.coins || 0) + 30;
      th.vars.purse[me] += 45;
      th.vars.friend = me;
      repWith(S, L, npc.rec, 15);
      repWith(S, L, p[me === 'a' ? 1 : 0], -12);
      return { lines: ['I\'ve got new signs painted already.'] };
    }
    said(th, pid, me);
    if (!persuade(S, npc, rng, 0.3 + (th.vars.purse[me] < 30 ? 0.3 : 0), has(npc.rec, 'stubborn') || has(npc.rec, 'proud') ? 0.2 : 0)) return { lines: ['They started it. They can finish it.'] };
    if (id === 'sg7_fix') {
      L.econ.priceWar = { ids: [p[0].idx, p[1].idx], m: 1.2, until: S.day + 20, fixed: true };
      S.give(pid, 'coin', 25);
      S.townSay(pid, th.sid, -4, false);
      done();
      S.end(th, 'fixed', `The price war is over. Oddly, ${th.names.a} and ${th.names.b} now charge exactly the same, and it's a good deal more than either did before.`, { news: [th.sid] });
      return { lines: ['...Both of us. The same price. And nobody could go anywhere else.', '(¤25, pressed into your hand. The town will pay for it.)'], close: true };
    }
    th.vars.helpedBy = pid;
    done();
    shake(th, S, L, p, pid);
    return { lines: ['I sold a coat for less than the buttons this morning. ...All right! I\'ll go over there.'], close: true };
  },
});
function shake(th, S, L, p, pid) {
  warm(p[0], `n:${p[1].idx}`, 0.4);
  warm(p[1], `n:${p[0].idx}`, 0.4);
  S.end(th, 'truce', `${th.names.a} and ${th.names.b} took their signs down together${pid ? `, with ${playerName(S.game, pid, S)} holding the ladder` : ''}. The bargains are over. The street's had its first quiet morning in a month.`, { news: [th.sid] });
}

// ------------------------------------------------------------ bones under the site
addFelt('old_bones', {
  builder: { 'built over': ['guilty', '{x} built over somebody\'s bones, and said nothing', 0.7] },
  keeper: { 'built over': ['guilty', '{x} knew there were bones under there, and let it go', 0.6] },
});
motif({
  id: 'old_bones',
  family: 'crafts',
  max: 1,
  key: (o) => `bones:${o.vars.job}`,
  title: (th, S) => `Bones in ${townName(S, th.sid)}`,
  scan(S, rng) {
    if (!rng.chance(0.09)) return null;
    for (const p of rng.shuffle(S.sim.works.projects.filter((q) => !q.done && q.kind === 'build'))) {
      const L = layoutOf(S, p.sid);
      const b = L && someone(L, rng, (r) => ['builder', 'laborer', 'carpenter'].includes(r.job));
      const pr = L && someone(L, rng, (r) => ['priest', 'scholar'].includes(r.job) || r.age === 'elder', [b]);
      const at = b && pr && L.buildings[p.bid] && L.buildings[p.bid];
      if (at) return inTown(L, { builder: REC(L, b), keeper: REC(L, pr) }, { job: p.id, what: p.label.split(',')[0] }, { spots: [{ x: Math.round((at.x0 + at.x1) / 2), z: Math.round((at.z0 + at.z1) / 2) }] });
    }
    return null;
  },
  nodes: {
    found: {
      enter(th, S) {
        const p = about(S, th, 'builder', 'keeper');
        if (!p) return S.end(th, 'faded');
        S.note(th, `${th.names.builder} was digging for ${th.vars.what}, and put a spade through a skull. Whoever it was has been there a long time, and wasn't buried so much as hidden.`, { news: [th.sid] });
        const t = S.post(th, {
          role: 'say', kind: 'talk', title: `See about the bones in ${townName(S, th.sid)}`, sid: th.sid, giver: null, target: th.cast.builder, at: th.spots[0] || null, r: 8,
          pitch: 'Nobody wants to touch them, and nobody wants to say so.', reward: { renown: th.sid, renownPts: 2, renownWhy: 'doing right by the dead', fame: 0.5 },
        });
        t.rumour = `They've found bones under ${th.vars.what}`;
      },
      day(th, S, rng) {
        const p = about(S, th, 'builder', 'keeper');
        const L = layoutOf(S, th.sid);
        if (!p || !L) return S.end(th, 'faded');
        if (daysIn(th, S) < 3) return;
        const how = S.choose(th, [{ to: 'bury', w: nat(p[0], 'kindness') + 0.3 }, { to: 'cover', w: 0.7 + (has(p[0], 'lazy') ? 0.5 : 0) }, { to: 'look', w: nat(p[1], 'diligence') * 0.8 }], rng).to;
        bones(th, S, L, p, how, null, rng);
      },
      fade: 10,
    },
  },
  tasks: { say: { how: (th) => `Talk to ${th.names.builder} or ${th.names.keeper}: bury the bones, find out whose they were, or build over them and say nothing.` } },
  townTalk(th, npc, pid) {
    void pid;
    if (!isRec(npc, th.cast.builder) && !isRec(npc, th.cast.keeper)) return [];
    return [
      { id: 'sg7_bones', arg: `${tid(th)}:look`, label: 'Somebody hid them. Find out who it was.' },
      { id: 'sg7_bones', arg: `${tid(th)}:bury`, label: 'Bury them properly. Whoever it was.' },
      { id: 'sg7_bones', arg: `${tid(th)}:cover`, label: 'Build over them. Nobody has to know.' },
    ];
  },
  respond(th, npc, pid, id, arg, S) {
    if (th.done) return over;
    if (id !== 'sg7_bones') return null;
    const p = about(S, th, 'builder', 'keeper');
    const L = layoutOf(S, th.sid);
    if (!p || !L) return over;
    const w = String(arg).split(':')[1];
    S.touch(th, pid);
    if (w === 'cover' && (isRec(npc, th.cast.keeper) || nat(npc.rec, 'kindness') > 0.7)) return { lines: ['I\'ll pretend you didn\'t say that. So will they, I hope.'] };
    const t = S.tasksOf(th, 'say')[0];
    if (t && t.status === 'open') S.complete(t, R.pl(pid));
    bones(th, S, L, p, w, pid, S.rng(th, 0xb0e));
    return { lines: [{ look: 'There was a buckle with them. Somebody might know a buckle.', bury: 'I\'ll take my hat off, then, and get a box.', cover: '...Mind your feet. It\'ll be flat by supper.' }[w]], close: true };
  },
});
function bones(th, S, L, [b, k], how, pid, rng) {
  const by = pid ? playerName(S.game, pid, S) : null;
  if (how === 'bury') {
    mood(k, 0.15);
    return S.end(th, 'buried', `They buried the bones in the churchyard${by ? `, as ${by} asked` : ''}, with a stone that says only "Found". Forty people came, and somebody brought a cake.`, { news: [th.sid] });
  }
  if (how === 'cover') {
    S.end(th, 'built over', `Nobody's mentioned the bones since. ${th.vars.what[0].toUpperCase()}${th.vars.what.slice(1)} is going up nicely.`);
    // (It sits badly with whoever held the spade.)
    mood(b, -0.15);
    return;
  }
  // Whose they were: an old name, still about. And, sometimes, whose doing.
  const names = [...new Set(adults(L).filter((r) => r !== b && r !== k).map((r) => r.name.last))];
  if (names.length < 2) return S.end(th, 'buried', 'Nobody could put a name to the bones. They were buried under a plain stone.', { news: [th.sid] });
  const [x, y] = rng.shuffle(names);
  const kin = adults(L).filter((r) => r.name.last === x && r !== b && r !== k);
  const old = adults(L).filter((r) => r.name.last === y && r !== b && r !== k);
  for (const r of kin.slice(0, 3)) mood(r, -0.1);
  const c = kin[0];
  const d = old[0];
  const bad = rng.chance(0.55);
  S.end(th, bad ? 'a murder' : 'named', bad
    ? `The buckle was a ${x}'s, who "went to sea" sixty years ago and never wrote. The knife with them was a ${y}'s. ${c.name.first} ${c.name.last} has asked ${d.name.first} ${d.name.last} what their grandfather used to say about it.`
    : `The buckle was a ${x}'s, who went out for firewood sixty years ago. ${c.name.first} ${c.name.last} has been told what became of a name on the family stone, and has had the date cut.`, { news: [th.sid] });
  if (bad && c && d) {
    warm(c, `n:${d.idx}`, -0.4);
    S.spawn(th, 'feud', inTown(L, { a: REC(L, c), b: REC(L, d) }, { why: 'a murder sixty years old', fa: x, fb: y, step: 0 }));
  }
}

// ------------------------------------------------------------ a horse nobody can ride
addFelt('wild_colt', {
  handler: { home: ['saved', '{x} had a runaway colt brought back', 0.55], gone: ['humbled', '{x} let the best horse in the stable get away', 0.65], gentled: ['proud', '{x} gentled a horse nobody else would go near', 0.65] },
});
motif({
  id: 'wild_colt',
  family: 'crafts',
  max: 2,
  tone: 'calm',
  key: (o) => `colt:${o.sid}`,
  title: (th) => `The Horse ${last(th, 'handler')} Couldn't Ride`,
  scan(S, rng) {
    if (!rng.chance(0.045)) return null;
    for (const L of towns(S, rng, 4)) {
      const h = adults(L).find((r) => r.job === 'handler');
      if (!h || S.sim.stables.of(L).horses < 1) continue;
      return inTown(L, { handler: REC(L, h) }, { colour: rng.pick(['grey', 'black', 'chestnut', 'white']), name: rng.pick(['Trouble', 'Saint', 'Biscuit', 'Thunder', 'Mistake', 'Duchess']) });
    }
    return null;
  },
  anchors: (th, S) => (th.vars.at ? [th.vars.at] : [townMid(S.game.world.ow.settlements[th.sid])]),
  nodes: {
    stable: {
      enter(th, S) {
        const p = about(S, th, 'handler');
        if (!p) return S.end(th, 'faded');
        S.note(th, `${th.names.handler} has a new ${th.vars.colour} colt in the stable, called ${th.vars.name}. So far ${th.vars.name} has bitten the farrier, the farrier's boy, and the mayor.`, { news: [th.sid] });
      },
      day(th, S, rng) {
        const p = about(S, th, 'handler');
        const L = layoutOf(S, th.sid);
        if (!p || !L) return S.end(th, 'faded');
        if (daysIn(th, S) < 2) return;
        if (rng.chance(0.2 + nat(p[0], 'kindness') * 0.25 + (th.vars.soft ? 0.35 : 0))) return colt(th, S, L, p[0], 'gentled', null);
        if (!rng.chance(0.6)) return;
        const m = townMid(L.settlement);
        th.vars.at = spotNear(S, m.x, m.z, 50, 110, rng, { clear: 6 });
        if (!th.vars.at) return colt(th, S, L, p[0], 'gentled', null);
        S.go(th, 'loose');
      },
      fade: 12,
    },
    loose: {
      enter(th, S) {
        const L = layoutOf(S, th.sid);
        const st = L && S.sim.stables.of(L);
        if (st) st.horses = Math.max(0, st.horses - 1);
        S.note(th, `${th.vars.name} went through the stable door in the night. Not round it: through it. There are tracks going out of ${townName(S, th.sid)}.`, { news: [th.sid] });
        const t = S.post(th, {
          role: 'catch', kind: 'visit', title: `Find ${th.vars.name}, a ${th.vars.colour} colt`, sid: th.sid, giver: th.cast.handler, at: th.vars.at, r: 7,
          pitch: `${th.vars.name}'s out there with the wolves. Follow the tracks, go slowly, and hold your hand flat. Fingers in, mind, or you'll lose one.`,
          reward: { coins: 30, from: R.town(th.sid), rep: 15, renown: th.sid, renownPts: 3, renownWhy: 'bringing back a runaway horse' },
        });
        t.offerLabel = 'Is that door meant to be in two pieces?';
      },
      day(th, S, rng) {
        const p = about(S, th, 'handler');
        const L = layoutOf(S, th.sid);
        if (!p || !L) return S.end(th, 'faded');
        if (daysIn(th, S) < 6 || S.tasksOf(th, 'catch').some((t) => t.status === 'won')) return;
        const b = bandsNear(S, th.sid, 12)[0];
        S.end(th, 'gone', b && rng.chance(0.4) ? `${th.vars.name} was seen carrying an outlaw. Willingly, it's said, which ${th.names.handler} has taken hard.` : `${th.vars.name} was seen on the hill with the wild ones, and looked back once. ${th.names.handler} has mended the door.`, { news: [th.sid] });
      },
      fade: 12,
    },
  },
  tasks: {
    catch: {
      npcs: { adv: 0.15, folk: 0.1 }, npcPace: 0.25,
      npcTry(th, t, who, S, rng) { if (rng.chance(0.5)) S.complete(t, who); },
      how: (th) => `Go to where the tracks lead (marked on your map), and bring ${th.vars.name} in.`,
      reach(th, t, pid, S) {
        S.tell(pid, `${th.vars.name} watches you come, ears flat. You hold your hand flat too. After a while, there's a nose in it.`, '#c8f0c8');
        S.complete(t, R.pl(pid));
      },
      done(th, t, by, S) {
        const L = layoutOf(S, th.sid);
        const h = recOf(S, th.cast.handler);
        // (Someone playing is thanked for it first: see `paid`.)
        if (L && h && by && by.t !== 'pl') colt(th, S, L, h, 'home', t.doneName);
      },
      paid(th, t, pid, S) {
        const L = layoutOf(S, th.sid);
        const h = recOf(S, th.cast.handler);
        if (L && h) colt(th, S, L, h, 'home', playerName(S.game, pid, S));
      },
      thanks: (th) => [`${th.vars.name}! You great stupid lovely animal. Did you hold your hand flat?`],
    },
  },
  townTalk(th, npc, pid) {
    return th.node === 'stable' && isRec(npc, th.cast.handler) && once(th, pid, 'h') ? [{ id: 'sg7_soft', arg: tid(th), label: 'Stop trying to ride it. Just sit in there with it.' }] : [];
  },
  respond(th, npc, pid, id, arg, S) {
    if (th.done || id !== 'sg7_soft') return over;
    said(th, pid, 'h');
    S.touch(th, pid);
    th.vars.soft = pid;
    th.vars.helpedBy = pid;
    return { lines: [`Sit in there. With ${th.vars.name}. ...Well, I've tried everything that hurts.`] };
  },
});
function colt(th, S, L, h, how, by) {
  const st = S.sim.stables.of(L);
  if (how === 'home') st.horses++;
  // (A horse worth breeding from: one more by it, if there's room.)
  else if (st.horses < S.sim.stables.cap(L)) st.horses++;
  mood(h, 0.25);
  S.end(th, how, how === 'home' ? `${by} brought ${th.vars.name} home. ${th.names.handler} says it's the last time, and has said so before.` : `${th.names.handler} rode ${th.vars.name} down the middle of ${L.settlement.name} this morning, without a saddle, and waved at the farrier. The farrier went indoors.`, { news: [th.sid] });
}

// ------------------------------------------------------------ somebody who never came back
addFelt('lost_below', {
  kin: { 'brought home': ['saved', '{x} had {$who}\'s last letter brought up out of the dark', 0.8], 'told gently': ['saved', '{x} {was} told how {$who} died, and that it was quick', 0.7], 'never knew': ['wronged', '{x} waited for {$who}, and nobody ever went to look', 0.7] },
});
motif({
  id: 'lost_below',
  family: 'crafts',
  max: 2,
  key: (o) => `below:${o.vars.dg}:${o.vars.who}`,
  title: (th) => `What ${th.vars.who.split(' ')[0]} Left Below`,
  scan(S, rng) {
    if (!rng.chance(0.2)) return null;
    for (const d of rng.shuffle(S.sim.dungeons.all.filter((q) => (q.fallen || []).some((f) => f.name && !f.placed && !f.kept)))) {
      const L = layoutOf(S, d.town);
      const k = L && someone(L, rng, (r) => nat(r, 'kindness') > 0.4);
      if (!k) continue;
      const f = d.fallen.find((q) => q.name && !q.placed && !q.kept);
      return inTown(L, { kin: REC(L, k) }, { dg: d.id, who: f.name, place: d.name, floor: f.floor || 0, was: rng.pick(['a cousin', 'an old sweetheart', 'the one who taught them to swim', 'a friend from the war', 'a lodger who paid on time']) });
    }
    return null;
  },
  anchors: (th, S) => {
    const p = S.sim.dungeons.get(th.vars.dg);
    return p && p.x !== undefined ? [{ x: p.x, z: p.z }] : [townMid(S.game.world.ow.settlements[th.sid])];
  },
  nodes: {
    waiting: {
      enter(th, S) {
        const p = about(S, th, 'kin');
        const f = fallenOf(S, th);
        if (!p || !f) return S.end(th, 'faded');
        const a = th.vars.who.split(' ')[0];
        const item = S.writeNote(th, 'unsent', `A Letter from ${th.vars.who}`, [`To ${th.names.kin}, if somebody finds this.`, '', 'It\'s dark, and I\'ve hurt my leg, and I\'m not as frightened as I thought I\'d be.', pick(S.rng(th, 0xbe1), ['I never paid you back for the boots. I\'ve still got one of them.', 'You were right about the rope. Don\'t tell anyone I said so.', 'I kept meaning to come and see you. Say I did.']), '', a]);
        // (With their things, wherever they lie: see dungeon.js.)
        f.kept = item;
        th.vars.item = item;
        S.note(th, `${th.names.kin} has heard that ${th.vars.who} went down into ${th.vars.place} and didn't come up. ${a} was ${th.vars.was}.`, { news: [th.sid] });
        const t = S.post(th, {
          role: 'fetch', kind: 'fetch', title: `Find what ${a} left in ${th.vars.place}`, sid: th.sid, giver: th.cast.kin, item, n: 1,
          pitch: `${a} was ${th.vars.was.replace('them', 'me')}. They went down into ${th.vars.place} with the others, and the others came back. I don't need them brought up. I'd only like something of theirs. I'd like to know.`,
          reward: { coins: 25 + th.vars.floor * 10, from: th.cast.kin, rep: 25, renown: th.sid, renownPts: 5, renownWhy: 'bringing word of the dead', fame: 2 },
        });
        t.offerLabel = 'Were you waiting for someone?';
      },
      day(th, S, rng) {
        const p = about(S, th, 'kin');
        if (!p) return S.end(th, 'faded');
        if (daysIn(th, S) < 16 || S.tasksOf(th, 'fetch').some((t) => t.claims.some((c) => c.who.t === 'pl'))) return;
        mood(p[0], -0.2);
        void rng;
        S.end(th, 'never knew', `${th.names.kin} has stopped looking up when the door opens. Nobody ever went down into ${th.vars.place} for ${th.vars.who}.`);
      },
      fade: 60,
    },
  },
  tasks: {
    fetch: {
      npcs: { adv: 0.12 }, npcPace: 0.12,
      npcTry(th, t, who, S, rng) {
        const a = who.t === 'adv' && S.sim.adventurers.get(who.id);
        if (a && rng.chance(0.15 + (a.level || 1) * 0.06)) S.complete(t, who);
      },
      where: (th, t, S) => S.anchors(th)[0] || null,
      how: (th) => `Go down into ${th.vars.place} to floor ${th.vars.floor + 1}, look for ${th.vars.who.split(' ')[0]}'s remains and the pack beside them, and bring back the letter. Or tell ${th.names.kin} it was quick.`,
      done(th, t, by, S) {
        const f = fallenOf(S, th);
        if (f) f.kept = f.kept || true;
        S.end(th, 'brought home', `${t.doneName} brought ${th.names.kin} a letter from ${th.vars.who}, out of ${th.vars.place}. ${th.names.kin.split(' ')[0]} hasn't opened it yet. It's on the shelf, where they can see it.`, { news: [th.sid] });
      },
      thanks: (th) => [`That's ${th.vars.who.split(' ')[0]}'s writing. Look at that, all the tails go the wrong way. Thank you. Would you mind if I read it later?`],
    },
  },
  townTalk(th, npc, pid) {
    return isRec(npc, th.cast.kin) && once(th, pid, 'k') ? [{ id: 'sg7_gentle', arg: tid(th), label: `I heard how ${th.vars.who.split(' ')[0]} died. It was quick.` }] : [];
  },
  respond(th, npc, pid, id, arg, S) {
    if (th.done || id !== 'sg7_gentle') return over;
    said(th, pid, 'k');
    S.touch(th, pid);
    // (They want to believe it. Not everyone can.)
    if (!persuade(S, npc, S.rng(th, 0xbe2), 0.45)) return { lines: ['That\'s kind, but your ears go red when you\'re lying. Somebody will have to go down there.'] };
    th.vars.helpedBy = pid;
    mood(npc.rec, 0.1);
    repWith(S, layoutOf(S, th.sid), npc.rec, 10);
    S.end(th, 'told gently', `${playerName(S.game, pid, S)} told ${th.names.kin} that ${th.vars.who} felt nothing. They've slept better since.`);
    return { lines: ['Quick. ...Good. I\'d been thinking of the dark. Thank you for coming to tell me.'], close: true };
  },
});
function fallenOf(S, th) {
  const d = S.sim.dungeons.get(th.vars.dg);
  return (d && (d.fallen || []).find((f) => f.name === th.vars.who)) || null;
}
