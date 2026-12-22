// (Round 156) Stories that come out of other stories. Each begins with
// someone who's been through something, and has it on their mind (see
// leadsOn in ../past.js):
//   - A reckoning: somebody means to get even with whoever did it. They may
//     have it out in the street, do it quietly at night, tell the whole town,
//     or think better of it.
//   - An old debt: somebody hasn't forgotten who helped them (a neighbour, or
//     you), or can't forgive themselves for what they did.
//   - A book: somebody's writing it all down, and somebody's in it.
// What comes of those is remembered in its turn.
import { motif, R } from '../core.js';
import { alive, ledger } from '../../econ.js';
import { warm, opinionOf } from '../../mind/memory.js';
import { pick, say, cap, layoutOf, recOf, isRec, has, nat, adults, persuade, purse, repWith, playerName, townName, DAY } from './lib.js';
import { removeItem } from '../../../game/inventory.js';
import { asI, theStory, tie } from '../why.js';
import { addFelt } from '../past.js';
import { taleOf } from '../legacy.js';

const tid = (th) => `t${th.id}`;
const first = (r) => (r ? r.name.first : 'someone');
const pay = (S, pid, n) => S.asPid(pid, (p) => removeItem(p.inv, 'coin', n));
const daysIn = (th, S) => (S.now - th.nodeAt) / DAY;
const both = (S, th, a, b) => {
  const x = recOf(S, th.cast[a]);
  const y = recOf(S, th.cast[b]);
  return x && y && alive(x) && alive(y) && !x.migrated && !y.migrated ? [x, y] : null;
};
// (Each of those playing has one say with each of them.)
const once = (th, pid, k) => !(th.vars.said || []).includes(`${pid}:${k}`);
const said = (th, pid, k) => { (th.vars.said ||= []).push(`${pid}:${k}`); };
const mood = (r, d) => { r.mood = Math.max(0, Math.min(1, (r.mood ?? 0.5) + d)); };

// ------------------------------------------------------------ a reckoning
addFelt('reckoning', {
  who: {
    'let go': ['mended', '{x} had {on} where {x} wanted them, and let it go', 0.6], apology: ['mended', '{x} had an apology out of {on}, and it was enough', 0.7, '+on'],
    evened: ['guilty', '{x} got even with {on}, and it didn\'t help', 0.7, 'on'], caught: ['humbled', '{x} {was} caught in {on}\'s yard at night', 0.8, 'on'], blows: ['humbled', '{x} fought {on} in the street, and {was} pulled off by the watch', 0.65, 'on'],
    unheard: ['humbled', '{x} told the whole town about {on}, and nobody minded', 0.75, 'on'], heard: ['proud', '{x} stood up in the square and told the truth about {on}', 0.6],
  },
  on: {
    evened: ['wronged', '{x} woke to find everything smashed', 0.8, 'who'], heard: ['humbled', '{x} {was} shown up by {who} in front of the whole town', 0.8, 'who'], blows: ['wronged', '{x} {was} set on in the street by {who}', 0.65, 'who'],
    apology: ['mended', '{x} owned up to {who}, and slept better for it', 0.55, '+who'], caught: ['wronged', '{x} caught {who} in the yard at night with a hammer', 0.6, 'who'],
  },
});
motif({
  id: 'reckoning',
  family: 'echoes',
  max: 3,
  tone: 'hard',
  key: (o) => `reck:${o.cast.who.sid}:${o.cast.who.idx}`,
  title: (th) => `What ${th.names.who} Can't Forget`,
  nodes: {
    brooding: {
      enter(th, S) {
        const p = both(S, th, 'who', 'on');
        if (!p) return S.end(th, 'faded');
        const rng = S.rng(th, 0x4e1);
        th.vars.calm = 0;
        th.vars.due = S.day + rng.int(3, 6);
        S.note(th, say(rng, [
          '{a} hasn\'t forgotten what happened. They cross the street now when they see {b} coming.',
          '{a} has been seen standing outside {b}\'s at night. They bring a stool.',
          'Somebody mentioned {b} at supper, and {a} put their knife down and went out.',
        ], { a: th.names.who, b: th.names.on }), { news: [th.sid] });
        const L = layoutOf(S, th.sid);
        // (Whoever's worried enough to ask: somebody who loves one of them.)
        const near = adults(L).filter((q) => q !== p[0] && q !== p[1] && (tie(q, p[0])?.v || 0) > 0.35).sort((x, y) => tie(y, p[0]).v - tie(x, p[0]).v)[0];
        const t = S.post(th, {
          role: 'calm', kind: 'talk', title: `Talk to ${first(p[0])} before they do something about ${first(p[1])}`, sid: th.sid, giver: near ? R.rec(th.sid, near.idx) : null, target: th.cast.who,
          pitch: `${first(p[0])}'s not sleeping. It's ${first(p[1])}, it's what happened, it goes round and round. I'm frightened of what they'll do. They might listen to somebody who isn't me.`,
          reward: { coins: 0, rep: 12, renown: th.sid, renownPts: 3, renownWhy: 'keeping the peace between neighbours', fame: 1 },
        });
        t.rumour = `${th.names.who} means to get even with ${th.names.on}`;
        t.offerLabel = 'You look worried. Is it someone at home?';
      },
      day(th, S, rng) {
        const p = both(S, th, 'who', 'on');
        if (!p) return S.end(th, 'faded');
        const [a, b] = p;
        const L = layoutOf(S, th.sid);
        // (The other may see it for themselves, and say so first.)
        if (!th.vars.asked && rng.chance(0.05 + nat(b, 'kindness') * 0.12 - (has(b, 'proud') ? 0.08 : 0))) return sorry(th, S, a, b, null);
        if (S.day < th.vars.due) return;
        const k = th.vars.mot?.who?.k;
        const how = S.choose(th, [
          { to: 'let', w: 0.3 + th.vars.calm * 1.6 + nat(a, 'kindness') * 0.6 },
          { to: 'street', w: Math.max(0.1, nat(a, 'temper') * 1.3 - th.vars.calm * 0.5) + (th.vars.way === 'face' ? 3 : 0) },
          { to: 'night', w: Math.max(0.05, (1 - nat(a, 'bravery')) * 0.9 + (k === 'need' ? 0.4 : 0) - th.vars.calm * 0.5) + (th.vars.way === 'night' ? 3 : 0) },
          { to: 'square', w: Math.max(0.1, nat(a, 'sociability') * 0.9 + (k === 'wrong' ? 0.4 : 0) - th.vars.calm * 0.3) + (th.vars.way === 'tell' ? 3 : 0) },
        ], rng).to;
        if (how === 'let') {
          warm(a, `n:${b.idx}`, 0.25);
          return S.end(th, 'let go', say(rng, ['{a} got as far as {b}\'s door, stood there a while, and went home.', '{a} says they\'re done carrying it. They nodded to {b} this morning. {b} nearly dropped the eggs.'], { a: th.names.who, b: th.names.on }));
        }
        if (how === 'street') {
          if (rng.chance(0.25 + nat(b, 'kindness') * 0.45 - (has(b, 'proud') ? 0.2 : 0))) return sorry(th, S, a, b, null);
          for (const r of [a, b]) r.hp = Math.max(4, Math.round((r.hp ?? r.maxHp ?? 20) * 0.6));
          warm(a, `n:${b.idx}`, -0.2);
          warm(b, `n:${a.idx}`, -0.35);
          L.econ.recent.violence = (L.econ.recent.violence || 0) + 1;
          return S.end(th, 'blows', `${th.names.who} and ${th.names.on} had it out in the street, with their fists. It took two of the watch to part them.`, { news: [th.sid] });
        }
        if (how === 'night') {
          const watch = adults(L).filter((q) => q.job === 'guard').length;
          if (th.vars.warned || rng.chance(Math.min(0.55, 0.12 + watch * 0.05))) {
            mood(a, -0.3);
            const fine = Math.min(a.coins || 0, 20);
            a.coins = (a.coins || 0) - fine;
            L.econ.treasury += fine;
            return S.end(th, 'caught', `${th.names.who} was caught in ${th.names.on}'s yard after midnight with a hammer, and couldn't think of a reason for it.${fine ? ` They were fined ¤${fine}.` : ''}`, { news: [th.sid] });
          }
          const cost = Math.round((b.coins || 0) * 0.35);
          b.coins = (b.coins || 0) - cost;
          mood(b, -0.3);
          S.emit('robbery', { sid: th.sid });
          return S.end(th, 'evened', `Somebody broke into ${th.names.on}'s in the night and smashed what they could reach. A hammer was left behind with initials on it.`, { news: [th.sid] });
        }
        // (Told in the square: the town takes sides, by who they like.)
        const town = adults(L).filter((q) => q !== a && q !== b);
        const v = town.reduce((n, q) => n + opinionOf(q, `n:${a.idx}`) - opinionOf(q, `n:${b.idx}`), 0) + (th.vars.backed ? 1.5 : 0) + rng.float(-0.8, 1.2);
        if (v > 0) {
          for (const q of town.slice(0, 12)) warm(q, `n:${b.idx}`, -0.12);
          mood(b, -0.3);
          return S.end(th, 'heard', `${th.names.who} stood on the well and told the whole square what ${th.names.on} had done. Then somebody's baby started crying, and people went home. They've been crossing the road from ${first(b)}.`, { news: [th.sid] });
        }
        mood(a, -0.3);
        S.end(th, 'unheard', `${th.names.who} stood on the well and told the whole square what ${th.names.on} had done. People looked at their shoes, and went back to work.`, { news: [th.sid] });
      },
      fade: 12,
    },
  },
  tasks: {
    calm: {
      where: (th, t, S) => S.anchors(th)[0] || null,
      how: (th, t, S) => `Talk to ${th.names.who} in ${townName(S, th.sid)}, or get ${th.names.on} to say they're sorry. You could also help ${th.names.who} do it properly: it's up to you.`,
    },
  },
  townTalk(th, npc, pid) {
    const out = [];
    if (isRec(npc, th.cast.who) && once(th, pid, 'who')) {
      out.push({ id: 'sg6_let', arg: tid(th), label: `Is ${th.names.on.split(' ')[0]} worth it?` });
      out.push({ id: 'sg6_back', arg: tid(th), label: `If you mean to do something about ${th.names.on.split(' ')[0]}, do it properly.` });
    }
    if (isRec(npc, th.cast.on)) {
      if (once(th, pid, 'on')) out.push({ id: 'sg6_sorry', arg: tid(th), label: `You owe ${th.names.who.split(' ')[0]} an apology.` });
      if (!th.vars.warned && once(th, pid, 'warn')) out.push({ id: 'sg6_warn', arg: tid(th), label: `Lock your door tonight. ${th.names.who.split(' ')[0]} means it.` });
    }
    return out;
  },
  respond(th, npc, pid, id, arg, S) {
    if (th.done) return { lines: ['That\'s over now.'] };
    const rng = S.rng(th, 0x4e2 + (npc.rec.idx | 0));
    const p = both(S, th, 'who', 'on');
    if (!p) return { lines: ['It doesn\'t matter now.'] };
    const [a, b] = p;
    const L = layoutOf(S, th.sid);
    const [, way] = String(arg).split(':');
    if (id === 'sg6_let') {
      said(th, pid, 'who');
      S.touch(th, pid);
      if (persuade(S, npc, rng, 0.35, nat(a, 'temper') * 0.25)) {
        th.vars.calm++;
        th.vars.helpedBy = pid;
        const t = S.tasksOf(th, 'calm')[0];
        if (t && t.status === 'open') S.complete(t, R.pl(pid), `${playerName(S.game, pid, S)} sat with ${th.names.who} a long while.`);
        return { lines: [`${cap(asI(th.vars.what || 'they were wronged'))}. I say it to the horse. I say it to the soup.`, 'No, they\'re not worth it. ...Tell me again tomorrow, if you\'re passing.'] };
      }
      return { lines: ['You weren\'t there. You didn\'t have to clean up after.'] };
    }
    if (id === 'sg6_back') {
      if (!way) {
        return { lines: ['Properly. And what would that be?'], choices: [
          { id: 'sg6_back', arg: `${tid(th)}:tell`, label: 'Stand up in the square and tell everyone. I\'ll stand with you.' },
          { id: 'sg6_back', arg: `${tid(th)}:face`, label: 'Say it to their face.' },
          { id: 'sg6_back', arg: `${tid(th)}:night`, label: 'Go at night. Nobody will know.' },
        ], back: 'Never mind.' };
      }
      said(th, pid, 'who');
      S.touch(th, pid);
      th.vars.way = way;
      if (way === 'tell') th.vars.backed = pid;
      repWith(S, L, a, 8);
      S.note(th, `${playerName(S.game, pid, S)} told ${th.names.who} ${{ tell: 'to say it out loud, in front of everyone', face: 'to say it to their face', night: 'to go at night' }[way]}.`, { by: pid, hidden: way === 'night' });
      return { lines: [{ tell: 'In front of everyone. All right. If you stand at the front where I can see you.', face: 'You\'re right. I\'ve been walking round it for weeks.', night: '...I never heard you say that. But I heard it.' }[way]] };
    }
    if (id === 'sg6_sorry') {
      said(th, pid, 'on');
      th.vars.asked = true;
      S.touch(th, pid);
      if (persuade(S, npc, rng, 0.25 + nat(b, 'kindness') * 0.25, has(b, 'proud') || has(b, 'stubborn') ? 0.3 : 0)) {
        th.vars.helpedBy = pid;
        const t = S.tasksOf(th, 'calm')[0];
        sorry(th, S, a, b, pid, () => t && t.status === 'open' && S.complete(t, R.pl(pid)));
        return { lines: ['...I know. I\'ve known for a while. I kept waiting for it to be the right day.', `I'll go round there now. Before I think of a reason not to.`], close: true };
      }
      return { lines: [pick(rng, ['Me? I\'ve nothing to be sorry for.', 'If they want an apology they can come and ask me for it.'])] };
    }
    if (id === 'sg6_warn') {
      said(th, pid, 'warn');
      th.vars.warned = pid;
      S.touch(th, pid);
      repWith(S, L, b, 8);
      return { lines: [`${first(a)}? Would they? ...I suppose they would. Thank you. I'll sit up, and I'll put the dog in the hall.`] };
    }
    return null;
  },
});
function sorry(th, S, a, b, pid, before = null) {
  if (before) before();
  if (th.done) return;
  warm(a, `n:${b.idx}`, 0.5);
  warm(b, `n:${a.idx}`, 0.3);
  mood(a, 0.2);
  S.end(th, 'apology', `${th.names.on} went round to ${th.names.who}'s${pid ? `, because ${playerName(S.game, pid, S)} said they should,` : ''} and said they were sorry. It took them three goes to get it out.`, { news: [th.sid] });
}

// ------------------------------------------------------------ an old debt
addFelt('old_debt', {
  who: { repaid: ['mended', '{x} paid back what {x} owed {to}', 0.55], 'passed on': ['proud', '{x} had something done for them once, and did it for somebody else', 0.6], forgiven: ['mended', '{x} said sorry to {to}, and {was} forgiven', 0.8, '+to'], 'turned away': ['humbled', '{x} went to say sorry to {to}, and had a door shut for an answer', 0.75, 'to'] },
  to: { repaid: ['saved', '{x} had a kindness paid back by {who}, years after forgetting it', 0.6, '+who'] },
});
motif({
  id: 'old_debt',
  family: 'echoes',
  max: 3,
  tone: 'calm',
  key: (o) => `odebt:${o.cast.who.sid}:${o.cast.who.idx}`,
  title: (th) => (th.vars.kind === 'amends' ? `${th.names.who} Wants to Put It Right` : `What ${th.names.who} Owes`),
  nodes: {
    owing: {
      enter(th, S) {
        const a = recOf(S, th.cast.who);
        if (!a) return S.end(th, 'faded');
        const rng = S.rng(th, 0x0de);
        const to = th.names.to;
        if (th.cast.to.t === 'pl') {
          const pid = th.cast.to.pid;
          // (What they can spare, and it's never nothing.)
          th.vars.gift = Math.max(8, Math.min(60, Math.round((a.coins || 0) * 0.4)));
          S.note(th, `${th.names.who} hasn't forgotten: ${asThey(th.vars.what)}. They've been asking after ${to}.`);
          const t = S.post(th, {
            role: 'thanks', kind: 'talk', title: `${th.names.who} would like to see you`, sid: th.sid, giver: null, target: th.cast.who, only: [pid], npc: false,
            pitch: `They've something for you.`, reward: { fame: 0.5 },
          });
          S.accept(t, R.pl(pid));
          S.tell(pid, `Word reaches you from ${townName(S, th.sid)}: ${th.names.who} has been asking after you.`, '#ffe0a0');
          return;
        }
        S.note(th, say(rng, th.vars.kind === 'amends'
          ? ['{a} has walked past {b}\'s door four times today with something under their arm.', '{a} has been trying to write to {b}. There\'s a lot of paper in the grate.']
          : ['{a} turned up at {b}\'s this morning with a basket, and wouldn\'t say what it was for.', '{a} has been doing {b}\'s heavy work before anyone\'s up. {b} thought it was the wind.'], { a: th.names.who, b: to }), { news: [th.sid] });
      },
      day(th, S, rng) {
        const a = recOf(S, th.cast.who);
        if (!a || !alive(a) || a.migrated) return S.end(th, 'faded');
        if (th.cast.to.t === 'pl') {
          if (daysIn(th, S) > 14) S.end(th, 'passed on', `${th.names.who} never got the chance to thank ${th.names.to}. They paid for a stranger's supper instead, and felt better.`);
          return;
        }
        const p = both(S, th, 'who', 'to');
        if (!p) return S.end(th, 'faded');
        if (daysIn(th, S) < 2) return;
        const b = p[1];
        if (th.vars.kind === 'amends') {
          const ok = rng.chance(0.3 + nat(b, 'kindness') * 0.4 - (has(b, 'proud') || has(b, 'stubborn') ? 0.2 : 0) + (th.vars.word ? 0.4 : 0));
          warm(b, `n:${a.idx}`, ok ? 0.5 : -0.1);
          mood(a, ok ? 0.3 : -0.25);
          return S.end(th, ok ? 'forgiven' : 'turned away', ok ? `${th.names.who} said it, all of it, on the doorstep, in the rain. ${th.names.to} let them finish, and then let them in.` : `${th.names.who} went to say sorry. ${th.names.to} listened to the first half, and shut the door.`, { news: [th.sid] });
        }
        const n = Math.round((a.coins || 0) * 0.3);
        a.coins = (a.coins || 0) - n;
        b.coins = (b.coins || 0) + n;
        warm(b, `n:${a.idx}`, 0.4);
        mood(b, 0.2);
        S.end(th, 'repaid', `${th.names.who} has paid ${th.names.to} back${n ? `, with ¤${n} and a good deal of digging` : ', with a week\'s digging'}. ${th.names.to} says they'd forgotten there was anything to pay.`, { news: [th.sid] });
      },
      fade: 18,
    },
  },
  tasks: { thanks: { how: (th, t, S) => `Go and see ${th.names.who} in ${townName(S, th.sid)}.` } },
  townTalk(th, npc, pid) {
    if (th.cast.to.t === 'pl') return th.cast.to.pid === pid && isRec(npc, th.cast.who) ? [{ id: 'sg6_thank', arg: tid(th), label: 'You were asking after me?' }] : [];
    if (th.vars.kind === 'amends' && isRec(npc, th.cast.to) && once(th, pid, 'to')) return [{ id: 'sg6_hear', arg: tid(th), label: `${th.names.who.split(' ')[0]} wants to say sorry. Hear them out.` }];
    return [];
  },
  respond(th, npc, pid, id, arg, S) {
    if (th.done) return { lines: ['That\'s all settled.'] };
    const rng = S.rng(th, 0x0df);
    const L = layoutOf(S, th.sid);
    const a = recOf(S, th.cast.who);
    if (id === 'sg6_hear') {
      said(th, pid, 'to');
      S.touch(th, pid);
      if (!persuade(S, npc, rng, 0.4, has(npc.rec, 'stubborn') ? 0.2 : 0)) return { lines: ['They had years to say it.'] };
      th.vars.word = pid;
      return { lines: ['...I\'ll listen. I\'m not promising more than that.'] };
    }
    if (id !== 'sg6_thank' || !a) return null;
    const [, w] = String(arg).split(':');
    const n = Math.min(th.vars.gift, a.coins || 0);
    if (!w) {
      return { lines: [`I was! Sit down. You'll have forgotten, I expect. I haven't: ${asI(th.vars.what)}. And that was you.`, n > 0 ? `I've put this by. ¤${n}. It's not much. I'd feel better if you had it.` : 'I\'ve nothing to give you for it. I\'m not much good at this. Do you want an onion?'], choices: [
        ...(n > 0 ? [{ id: 'sg6_thank', arg: `${tid(th)}:take`, label: 'Thank you. I\'ll take it.' }] : []),
        { id: 'sg6_thank', arg: `${tid(th)}:keep`, label: 'Keep it. You owe me nothing.' },
        { id: 'sg6_thank', arg: `${tid(th)}:pass`, label: 'Do it for somebody else, some day.' },
      ], back: 'Let me think about it.' };
    }
    const t = S.tasksOf(th, 'thanks')[0];
    if (t && t.status === 'open') S.complete(t, R.pl(pid));
    if (w === 'take') {
      a.coins = (a.coins || 0) - n;
      S.give(pid, 'coin', n);
      repWith(S, L, a, 5);
      S.end(th, 'repaid', `${th.names.who} paid ${th.names.to} back, to the coin, and stood up straighter afterwards.`);
      return { lines: ['There. That\'s that. I\'ve been carrying that jar about for a month.'], close: true };
    }
    if (w === 'keep') {
      repWith(S, L, a, 18);
      S.asPid(pid, () => S.sim.addRenown(th.sid, 2, 'asking nothing for a kindness'));
      S.end(th, 'repaid', `${th.names.to} wouldn't take a coin from ${th.names.who}. People have heard about it.`, { news: [th.sid] });
      return { lines: ['You\'re a strange one. There\'s a bed here if you want it, and it\'s a good bed.'], close: true };
    }
    const poor = adults(L).filter((q) => q !== a && (q.coins || 0) < 12).sort((x, y) => (x.coins || 0) - (y.coins || 0))[0];
    if (poor) {
      a.coins = (a.coins || 0) - n;
      poor.coins = (poor.coins || 0) + n;
      warm(poor, `n:${a.idx}`, 0.5);
      mood(poor, 0.25);
    }
    repWith(S, L, a, 10);
    S.end(th, 'passed on', poor ? `${th.names.who} took what they'd put by for ${th.names.to}, and gave it to ${poor.name.first} ${poor.name.last}, who needed it. "I was told to," they said.` : `${th.names.who} has promised ${th.names.to} to do the same for somebody else, some day.`, { news: [th.sid] });
    return { lines: [poor ? `Somebody else. ...${poor.name.first}'s been going without. I'll take it round tonight.` : 'Somebody else. Yes. There\'s the widow by the mill.'], close: true };
  },
});
const asThey = (t) => t || 'they were helped once';

// ------------------------------------------------------------ a book of it
addFelt('the_book', {
  about: { published: ['humbled', '{x} {was} put in {writer}\'s book, for everyone to read', 0.75, 'writer'], praised: ['proud', '{x} {was} put in {writer}\'s book, and came out of it well', 0.65, '+writer'], softened: ['mended', '{x} asked {writer} to change the names, and {writer} did', 0.5, '+writer'] },
  writer: { burnt: ['wronged', '{x} had a book burnt by {about}, the only copy', 0.9, 'about'], published: ['proud', '{x} wrote it all down, and people read it', 0.6], praised: ['proud', '{x} wrote it all down, and people read it', 0.6] },
});
motif({
  id: 'the_book',
  family: 'echoes',
  max: 2,
  key: (o) => `book:${o.vars.tale}`,
  title: (th) => `What ${th.names.writer} Wrote about ${th.names.about}`,
  nodes: {
    writing: {
      enter(th, S) {
        const p = both(S, th, 'writer', 'about');
        const t = S.thread(th.vars.tale);
        if (!p || !t) return S.end(th, 'faded');
        // (Kept by the story: the old one may be gone by the time it's done.)
        th.vars.copy = taleOf(S, t, th.names.about, th.vars.what);
        if (!th.vars.copy) return S.end(th, 'faded');
        th.vars.about = t.title;
        th.vars.minds = th.vars.tag !== 'proud' && th.vars.tag !== 'mended';
        S.note(th, `${th.names.writer} is writing a book about ${theStory(t.title)}, and has been round asking everyone what they saw. ${th.names.about} is in it, and ${th.vars.minds ? 'has heard' : 'is delighted'}.`, { news: [th.sid] });
        if (!th.vars.minds) return;
        const q = S.post(th, {
          role: 'speak', kind: 'talk', title: `See ${first(p[0])} about the book`, sid: th.sid, giver: th.cast.about, target: th.cast.writer,
          pitch: `${first(p[0])}'s putting it all in a book. All of it. ${cap(asI(th.vars.what || 'they were in it'))}: do you want that read out at the inn? Ask them to change the names, at least.`,
          reward: { coins: Math.min(25, 5 + Math.round((p[1].coins || 0) * 0.15)), from: th.cast.about, rep: 12 },
        });
        q.offerLabel = 'You look like someone\'s been reading your letters.';
      },
      day(th, S, rng) {
        const p = both(S, th, 'writer', 'about');
        if (!p) return S.end(th, 'faded');
        const [w, a] = p;
        const L = layoutOf(S, th.sid);
        const n = daysIn(th, S);
        if (th.vars.minds && !th.vars.soft && !th.vars.met && n >= 2) {
          th.vars.met = true;
          const how = S.choose(th, [
            { to: 'ask', w: 0.5 + nat(a, 'kindness') * 0.6 }, { to: 'burn', w: nat(a, 'temper') * 0.7 + (has(a, 'proud') ? 0.3 : 0) }, { to: 'bear', w: 0.9 },
          ], rng).to;
          if (how === 'burn') {
            if (rng.chance(0.6)) {
              warm(w, `n:${a.idx}`, -0.6);
              mood(w, -0.4);
              return S.end(th, 'burnt', `${th.names.about} walked into ${th.names.writer}'s, took the book off the table, and put it on the fire. A month's work. It didn't take long.`, { news: [th.sid] });
            }
            S.note(th, `${th.names.about} tried to put the book on the fire. ${th.names.writer} had written it out twice, and says they'll put that in, too.`, { news: [th.sid] });
          } else if (how === 'ask' && rng.chance(0.3 + nat(w, 'kindness') * 0.5)) {
            th.vars.soft = true;
            S.note(th, `${th.names.about} went to see ${th.names.writer} about the book, and they talked till late. There'll be other names in it.`);
          }
        }
        if (n < 5) return;
        const soft = !!th.vars.soft;
        const T = th.vars.copy;
        if (soft) hideName(T, th.names.about);
        (S.tales ||= []).push(T);
        if (S.tales.length > 24) S.tales.shift();
        w.writing = { kind: 'ages', tale: T.id, start: S.day, done: S.day + 1 };
        if (!soft && th.vars.minds) {
          warm(a, `n:${w.idx}`, -0.45);
          mood(a, -0.3);
        } else warm(a, `n:${w.idx}`, 0.3);
        ledger(L, S.day, `${th.names.writer} has finished a book about ${theStory(th.vars.about)}.`);
        const good = !th.vars.minds;
        S.end(th, soft ? 'softened' : good ? 'praised' : 'published', soft ? `${th.names.writer} finished the book. The names are changed. Everyone's enjoying working out who's who.` : good ? `${th.names.writer} finished the book. ${th.names.about} has bought four copies.` : `${th.names.writer} finished the book, names and all. ${th.names.about} hasn't been out since.`, { news: [th.sid] });
      },
      fade: 12,
    },
  },
  tasks: { speak: { how: (th, t, S) => `Talk to ${th.names.writer} in ${townName(S, th.sid)} about what goes in the book.` } },
  townTalk(th, npc, pid) {
    if (!th.vars.copy) return [];
    if (isRec(npc, th.cast.writer) && once(th, pid, 'w')) {
      return [...(th.vars.minds && !th.vars.soft ? [{ id: 'sg6_names', arg: tid(th), label: `Change the names. ${th.names.about.split(' ')[0]} has to live here.` }] : []), { id: 'sg6_true', arg: tid(th), label: 'Write it as it was. Put the names in.' }];
    }
    if (th.vars.minds && isRec(npc, th.cast.about) && once(th, pid, 'a')) return [{ id: 'sg6_let2', arg: tid(th), label: 'Let them write it. People will be kinder than you think.' }];
    return [];
  },
  respond(th, npc, pid, id, arg, S) {
    if (th.done) return { lines: ['It\'s done now.'] };
    const rng = S.rng(th, 0xb00);
    const L = layoutOf(S, th.sid);
    if (id === 'sg6_names') {
      if (String(arg).endsWith(':pay') && purse(S, pid) >= 20) {
        pay(S, pid, 20);
        npc.rec.coins = (npc.rec.coins || 0) + 20;
      } else if (!persuade(S, npc, rng, 0.35 + nat(npc.rec, 'kindness') * 0.2, has(npc.rec, 'stubborn') ? 0.2 : 0)) {
        S.touch(th, pid);
        return { lines: ['It happened. I didn\'t make it happen. And it\'ll sell, you know, with the names in.'], choices: purse(S, pid) >= 20 ? [{ id: 'sg6_names', arg: `${tid(th)}:pay`, label: 'And if it sold as well without? (¤20)' }] : [], back: 'Think about it.' };
      }
      said(th, pid, 'w');
      S.touch(th, pid);
      th.vars.soft = true;
      th.vars.helpedBy = pid;
      const t = S.tasksOf(th, 'speak')[0];
      if (t && t.status === 'open') S.complete(t, R.pl(pid));
      S.note(th, `${playerName(S.game, pid, S)} talked ${th.names.writer} into changing the names.`, { by: pid });
      return { lines: ['...Fine. Different names. A different town, even. They\'ll still know, but I can say it\'s a different baker.'] };
    }
    if (id === 'sg6_true') {
      said(th, pid, 'w');
      S.touch(th, pid);
      th.vars.soft = false;
      th.vars.met = true;
      repWith(S, L, npc.rec, 10);
      return { lines: ['That\'s what I keep telling people! I\'ve stopped getting asked to supper.'] };
    }
    if (id === 'sg6_let2') {
      said(th, pid, 'a');
      S.touch(th, pid);
      if (!persuade(S, npc, rng, 0.35, has(npc.rec, 'proud') ? 0.25 : 0)) return { lines: ['You\'re not in it.'] };
      th.vars.minds = false;
      for (const t of S.tasksOf(th, 'speak')) S.closeTask(t, 'lapsed');
      return { lines: ['...Maybe. It\'d be something, wouldn\'t it, to have it told right. I\'ll go and tell them my side.'] };
    }
    return null;
  },
});
// Somebody written out of a tale.
function hideName(T, name) {
  const f = name.split(' ')[0].replace(/[^\p{L}]/gu, '.');
  const out = (x) => x.split(name).join('a certain person').replace(new RegExp(`(?<!\\p{L})${f}(?!\\p{L})`, 'gu'), 'they');
  T.lines = T.lines.map((q) => ({ ...q, text: cap(out(q.text)) }));
  T.root = T.root.map(out);
  T.who = T.who.filter((q) => q.name !== name);
  T.title = 'A True Story, with Other Names';
}
