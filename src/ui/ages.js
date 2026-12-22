// (Round 150) The GREAT EVENTS page of the quest log: the great stories
// you've heard of (who wants what, who stands with them, what it turns on,
// what you could do about it, and how it came to this), and the world's
// great events, each with what brought it on and what came of it.
//
// Only what you've been told or have found out is here (see `known` in
// sim/saga/arc.js): how a town leans is what its mayor told you, on the day
// they told you. Ask again, and it may have changed.
//
// (Round 151) Each shape of story has its own words here (SHAPES). A plot is
// told only as far as you've got with it: whose names you've been given, and
// by whom, which isn't the same as who's in it.
import { C } from './ascii.js';
import { DAY } from '../sim/econ.js';
import { arcs, civOfArc, claimant, firstName, hinges, plain, powerName, running, whyStands } from '../sim/saga/arc.js';
import { WANTS, WAYS } from '../sim/saga/moves.js';
import { canSpeak, declareFor, formWords, speakAll } from '../sim/saga/motifs/succession.js';
import { namesKnown, planOf } from '../sim/saga/motifs/conspiracy.js';
import { civOf, seatName } from '../sim/saga/motifs/conquest.js';
import { judgeOf } from '../sim/saga/motifs/schism.js';

const COLS = ['#80c8ff', '#ffb070', '#a0e090', '#e0a0ff'];
const colOf = (th, k) => COLS[Math.max(0, th.vars.c.findIndex((c) => c.k === k))] || C.fg;
const dayOf = (at) => Math.max(1, Math.floor(at / DAY));
const OUT = { withdrew: 'gave it up', dead: 'dead', gone: 'gone', shamed: 'disgraced', beaten: 'driven out', wed: 'wed a rival', bargain: 'made their peace', cast_out: 'driven out', bought: 'paid to stop' };

// What's on the page's list: the great stories you know of (those going on
// first), then the great events everyone's heard of, newest first.
export function ageEntries(S, pid) {
  const mine = arcs(S).filter((th) => th.vars.known && th.vars.known[pid] && th.vars.known[pid].at !== null);
  mine.sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0) || b.born - a.born);
  return [...mine.map((th) => ({ arc: th, th })), ...S.facts.great(pid, 6).slice(0, 60).map((f) => ({ f }))];
}

// What `pid` knows of where power `i` stands: { k, at }, or null. (Their own
// town's word, and that of anyone who's claiming it, is no secret.)
function seen(S, th, pid, i) {
  const p = th.vars.p[i];
  if (p.idx === `pl:${pid}`) return { k: p.said || null, at: S.now };
  const c = running(th).find((q) => q.ref.sid === p.sid && q.ref.idx === p.idx);
  return c ? { k: c.k, at: S.now } : th.vars.known[pid].p[i] || null;
}

// How it stands, as far as `pid` knows: { by: {k: weight}, unknown }.
export function standing(S, th, pid) {
  const by = {};
  for (const c of running(th)) by[c.k] = 0;
  let unknown = 0;
  let open = 0;
  let total = 0;
  th.vars.p.forEach((p, i) => {
    if (p.gone) return;
    total += p.w;
    const q = seen(S, th, pid, i);
    if (!q) unknown += p.w;
    else if (q.k && by[q.k] !== undefined) by[q.k] += p.w;
    else open += p.w;
  });
  return { by, unknown, open, total };
}

// Each shape's own words: its phases, how it stands, and the headings over
// who's in it.
const SHAPES = {
  succession: {
    phases: [['brewing', 'FAILING'], ['vacant', 'NO RULER'], ['aftermath', 'A NEW REIGN'], ['war', 'WAR']],
    who: 'WHO WANTS IT', was: 'WHO WANTED IT', rules: 'rules',
    now(S, th, put) {
      const v = th.vars;
      const civ = civOfArc(S, th);
      if (th.node === 'brewing') put(`${v.rulerName} is failing. When they die, it'll be settled who has ${formWords(th).seat} of the ${plain(civ)}.`);
      else if (th.node === 'vacant') put(`${v.rulerName} is dead. ${formWords(th).gather} in ${powerName(S, { k: 'town', sid: v.cap })} at noon ${when(S, v.gather)}.`, C.gold || '#ffd890');
      else if (th.node === 'war') put(`${claimant(th, v.won)?.name} has ${formWords(th).seat}; ${claimant(th, v.riser)?.name} has risen against them. Whoever wins the war has the realm.`, C.orange);
      else put(`${claimant(th, v.won)?.name} has ${formWords(th).seat}. There are promises to keep, and those who lost to think of.`);
    },
    advice,
  },
  rising: {
    phases: [['brewing', 'ANGER'], ['standoff', 'THE SQUARE'], ['aftermath', 'AFTERWARDS']],
    who: 'WHO SPEAKS', was: 'WHO SPOKE', rules: 'leads it now',
    now(S, th, put) {
      const v = th.vars;
      const place = powerName(S, { k: 'town', sid: v.cap });
      if (th.node === 'brewing') put(`${place} is close to rising, over ${v.about.text}. They want ${v.about.ask}.`);
      else if (th.node === 'standoff') {
        put(`They've sent to ${v.rulerName} for ${v.about.ask}. Everyone will be on the square in ${place} at noon ${when(S, v.gather)}.`, C.gold || '#ffd890');
        if (v.answer) put({ grant: 'The answer has come: yes. Some say it\'s a trick.', soldiers: 'The answer has come: soldiers.', silence: 'No answer has come.' }[v.answer], v.answer === 'grant' ? C.green : C.orange);
      } else put(`${place} did it. ${claimant(th, 'a')?.name} has it now, and everyone's waiting to see what they do with it.`);
    },
    advice: risingAdvice,
  },
  // (Round 153)
  schism: {
    phases: [['brewing', 'TALK'], ['standoff', 'TO BE JUDGED']],
    who: 'WHO SAYS WHAT', was: 'WHO SAID WHAT', rules: 'is followed',
    now(S, th, put) {
      const v = th.vars;
      const place = powerName(S, { k: 'town', sid: v.cap });
      put(`The temple in ${place} is quarrelling over ${v.about.text}. ${claimant(th, 'a').name} wants ${v.about.want}.`);
      if (th.node === 'standoff') put(`${judgeOf(S, th)?.name || 'The council'} settles it before the temple at noon ${when(S, v.gather)}.`, C.gold || '#ffd890');
      if (v.word) put({ tolerate: 'Word from the throne: let both be heard.', forbid: 'Word from the throne: the new teaching is forbidden.', embrace: 'Word from the throne: it has taken up the new teaching.' }[v.word], C.orange);
      if (v.bent && v.bent.a && v.bent.b) put('Both of them have said they\'d sit down and talk.', C.green);
    },
    advice: schismAdvice,
  },
  outlaw: {
    phases: [['brewing', 'A NAME'], ['standoff', 'THE HUNT'], ['aftermath', 'A NEW MASTER']],
    who: 'WHO IT\'S BETWEEN', was: 'WHO IT WAS BETWEEN', rules: 'rules there now',
    now(S, th, put) {
      const v = th.vars;
      const place = powerName(S, { k: 'town', sid: v.cap });
      if (th.node === 'brewing') put(`${claimant(th, 'a').name} is out in the hills by ${place}. Whether they're caught depends on who'd hide them.`);
      else if (th.node === 'standoff') {
        put(`The watch goes up into the hills by ${place} at noon ${when(S, v.gather)}${v.troops ? `, with ${v.troops} soldiers` : ''}.`, C.gold || '#ffd890');
        if (v.pardon) put(`${v.pardon} has offered a pardon to any who come in.`, C.green);
      } else put(`${claimant(th, 'a').name} has ${place}, and everyone's waiting to see what they do with it.`);
    },
    advice: outlawAdvice,
  },
};
const when = (S, at) => {
  const n = Math.floor(at / DAY) - S.day;
  return n <= 0 ? 'today' : n === 1 ? 'tomorrow' : `on day ${Math.floor(at / DAY)}`;
};

// The page for a great story. `put(text, col, inset)`, `row(segs)` (segs: [[x,
// text, col, fn]]: `fn` when it's clicked), `gap()`. `pick`: the claimant
// chosen on it.
export function drawArc(S, th, pid, kit) {
  if (th.vars.arc === 'conspiracy') return void drawPlot(S, th, pid, kit);
  if (th.vars.arc === 'war') return void drawWar(S, th, pid, kit);
  const { put, row, gap, pick, onPick, outcome } = kit;
  const v = th.vars;
  const K = v.known[pid];
  const shape = SHAPES[v.arc] || SHAPES.succession;
  put(th.title, C.hi);
  if (th.done) put(`Over: ${outcome}.`, C.dim);
  else {
    phases(shape.phases.filter(([k]) => th.node === k || (k !== 'war' && !(v.arc === 'outlaw' && k === 'aftermath'))), th.node, row);
    shape.now(S, th, put);
  }
  // Those who want it, and who's for them.
  gap();
  const n = standing(S, th, pid);
  put(th.done || v.won ? shape.was : shape.who, C.dim);
  for (const c of v.c) {
    const col = colOf(th, c.k);
    const on = pick === c.k && !c.out && !v.won && !th.done;
    const tag = v.won === c.k ? ` (${shape.rules})` : c.out ? ` (${OUT[c.out] || 'out of it'})` : '';
    row([[0, `${on ? '►' : ' '} ${c.name}${tag}`, c.out ? C.faint : on ? C.white : col, c.out || v.won || th.done ? null : () => onPick(c.k)]]);
    put(`${c.claim}${K.c[c.k] === 2 && c.way ? `; ${WAYS[c.way].text}` : ''}.`, C.dim, 2);
    if (!c.out && !v.won && !th.done && n.total) {
      const w = n.by[c.k] || 0;
      row([[2, '█'.repeat(w), col], [2 + w, '░'.repeat(Math.max(0, n.total - w)), C.faint], [3 + n.total, w ? `${w} of ${n.total}` : 'none you know of', C.dim]]);
    }
  }
  if (!v.won && !th.done) {
    // Those whose word decides it.
    gap();
    put('WHOSE WORD DECIDES IT', C.dim);
    const hot = hinges(th);
    v.p.forEach((p, i) => {
      if (p.gone) return;
      const mine = p.idx === `pl:${pid}`;
      const q = seen(S, th, pid, i);
      const name = powerName(S, p);
      const old = q && !mine ? S.day - dayOf(q.at) : 0;
      const c = q && q.k ? claimant(th, q.k) : null;
      row([[0, '•'.repeat(p.w), C.hi], [3, `${name[0].toUpperCase()}${name.slice(1)}`, q ? C.fg : C.dim],
        [18, !q ? (p.k === 'crew' ? 'send word to them' : `ask ${p.who}`) : c ? `for ${firstName(c)}` : 'undecided', !q ? C.faint : c ? colOf(th, c.k) : '#f0e090'], ...(old > 0 ? [[34, `(day ${dayOf(q.at)})`, C.faint]] : [])]);
      if (q && c && !mine) {
        const why = whyStands(th, p, c.k, 1)[0];
        if (why && old <= 0) put(`"${why}"`, C.dim, 3);
      }
      if (K.w && K.w[i] && p.want && !['schism', 'outlaw'].includes(v.arc) && !v.promises.some((o) => o.p === i)) put(`wants ${WANTS[p.want].ask}`, C.cyan, 3);
      // (What it turns on: said only of those you've heard from.)
      if (q && hot.includes(i)) put('It could turn on them.', C.orange, 3);
    });
    gap();
    put('WHAT YOU COULD DO', C.dim);
    for (const t of shape.advice(S, th, pid, n)) put(`· ${t}`, C.white);
  } else if (v.promises.length && v.won) {
    const own = v.promises.filter((q) => q.c === v.won);
    if (own.length) {
      gap();
      put('WHAT THEY PROMISED', C.dim);
      for (const q of own) put(`· ${WANTS[q.w].ask}, to ${powerName(S, v.p[q.p])}`);
    }
  }
  history(S, th, pid, kit);
}

function phases(list, node, row) {
  let x = 0;
  row(list.map(([k, label], i) => {
    const seg = [x, `${i ? '─ ' : ''}${label}`, node === k ? C.white : C.faint];
    x += seg[1].length + 1;
    return seg;
  }));
}

// What was done in the dark is told once a story's over: unless it was never
// found out, and you'd no way to know it.
export const allTold = (th, pid) => th.done && !(th.vars && th.vars.arc === 'conspiracy' && ['hidden', 'innocent', 'called_off'].includes(th.outcome) && !(th.vars.in || {})[pid]);

// How it came to this, and then day by day.
function history(S, th, pid, { put, gap }) {
  const v = th.vars;
  const tale = S.facts.tale(v.facts.slice(-14), pid, 30).filter((f) => f.w >= 3 || f.by || f.secret).slice(-10);
  if (tale.length) {
    gap();
    put('HOW IT CAME TO THIS', C.dim);
    for (const f of tale) put(`Day ${dayOf(f.at)}: ${f.text}${f.secret ? ' (Few know this.)' : ''}`, f.secret ? C.purple : f.by === pid ? C.green : '#d0c0a0');
  }
  const days = th.hist.filter((q) => !q.hidden || allTold(th, pid)).slice(-16);
  if (!days.length) return;
  gap();
  put('DAY BY DAY', C.dim);
  for (const h of days) put(`Day ${dayOf(h.at)}: ${h.text}`, h.hidden ? C.purple : h.by === pid ? C.green : '#b8a888');
}

// (Round 151) The page for a plot: what you've been told, and by whom.
function drawPlot(S, th, pid, kit) {
  const { put, gap, outcome } = kit;
  const v = th.vars;
  const place = powerName(S, { k: 'town', sid: v.cap });
  const names = namesKnown(S, th, pid);
  const inIt = !!v.in[pid];
  put(names.length && !th.done && !v.done ? `A Plot in ${place}` : th.title, C.hi);
  const secret = th.done && !allTold(th, pid);
  if (th.done) put(secret ? 'It went quiet, and nobody ever said what it was.' : `Over: ${outcome}.`, C.dim);
  else if (v.done) put(`${v.rulerName} is dead. ${v.plan === 'poison' ? 'A sudden sickness, they say.' : 'The watch is looking for whoever did it.'}${names.length || inIt ? ' You\'ve heard otherwise.' : ''}`);
  else if (inIt) {
    put(`You're in it. The way of it: ${planOf(th).text}.`, C.purple);
    put(v.night ? `The night of day ${v.night - 1}.` : 'There aren\'t enough of you yet.', C.gold || '#ffd890');
  } else if (names.length) put(`Somebody in ${place} means ${v.rulerName} harm. When, and how, you don't know.`, C.gold || '#ffd890');
  else put(`Something's wrong in ${place}, and nobody will say what.`);
  if (names.length) {
    gap();
    put(inIt ? 'WHO\'S IN IT' : 'NAMES YOU\'VE HEARD', C.dim);
    for (const q of names) {
      put(q.name, q.sure ? C.orange : C.fg);
      put(q.sure ? (inIt ? 'one of you.' : 'you\'re sure of this one.') : `${q.from.join(' and ')} said so${q.from.length > 1 ? '.' : '. One person can be wrong.'}`, q.sure ? C.dim : C.faint, 2);
    }
  }
  if (!th.done) {
    gap();
    put('WHAT YOU COULD DO', C.dim);
    const out = [];
    if (inIt) {
      if (!v.done) out.push('Find whoever\'s been talking, and ask them to say nothing.', ...(v.plan === 'hall' ? ['Talk to the guards. Some of them might take a long walk that night.'] : []), 'Think better of it. You could still talk the others out of it, or go to the captain.');
      else out.push('Say nothing.');
    } else {
      out.push(names.length ? 'Find someone else who knows, and see if they give the same name.' : `Talk to people in ${place}. Somebody who knows will look as if they do.`);
      if (names.length) out.push(`Give a name to the captain of the watch${v.done ? '' : ', or the ruler'}. If it's the wrong name, somebody innocent may pay for it.`, 'Go and see them yourself: to warn them off, to join them, or to name a price.');
    }
    for (const t of out) put(`· ${t}`, C.white);
  }
  history(S, th, pid, kit);
}

// (Round 152) The page for a war: what it's for, how it goes, who's in it,
// and where those you've spoken to on either council stand.
const WAR_PHASES = [['council', 'THE COUNCIL'], ['war', 'WAR'], ['parley', 'THE TABLE']];
function drawWar(S, th, pid, kit) {
  const { put, row, gap, outcome } = kit;
  const v = th.vars;
  const K = v.known[pid];
  const w = S.sim.war.wars.find((q) => q.id === v.war);
  const [A, B] = ['a', 'b'].map((k) => plain(civOf(S, th, k)));
  const place = (sid) => powerName(S, { k: 'town', sid });
  put(th.title, C.hi);
  if (th.done) put(`Over: ${outcome}.`, C.dim);
  else {
    phases(WAR_PHASES, th.node, row);
    if (th.node === 'council') put(`The council in ${place(v.cap)} settles it at noon ${when(S, v.gather)}: war, or not.`, C.gold || '#ffd890');
    else if (th.node === 'parley') put(`They sit down to talk in ${place(v.table)} at noon ${when(S, v.gather)}. Nobody marches till then.`, C.green);
    else if (w) {
      const n = w.score;
      put(`${S.day <= w.start ? 'It began today' : S.day - w.start === 1 ? 'A day of it' : `${S.day - w.start} days of it`}. ${Math.abs(n) < 12 ? 'Neither has the better of it.' : `The ${n > 0 ? A : B} ${Math.abs(n) >= 45 ? 'are winning' : 'have the better of it'}.`}`, C.orange);
      if (w.plan) put(`The next battle: outside ${place(w.plan.def)}.`, C.dim);
    }
  }
  put(`What it's over: ${v.why.text}.`);
  put(`What the ${A} want: ${v.aim.text}.`);
  for (const c of v.c) {
    gap();
    const col = colOf(th, c.k);
    put(`${c.k === 'a' ? A : B}`, col);
    put(`${c.name}${K.c[c.k] === 2 && c.way ? `, who ${WAYS[c.way].text}` : ''}.`, C.dim, 2);
    const with_ = v.p.filter((p) => p.in === c.k);
    if (with_.length && !th.done) put(`With them: ${with_.map((p) => powerName(S, p)).join(', ')}.`, C.fg, 2);
    if (th.done) continue;
    // Their council: only those you've asked.
    v.council[c.k].forEach((q, j) => {
      const m = (K.m || {})[`${c.k}${j}`];
      const name = seatName(S, q);
      row([[2, `${name[0].toUpperCase()}${name.slice(1)}`, m ? C.fg : C.dim], [18, !m ? `ask ${q.who}` : Math.abs(m.v) < 0.12 ? 'in two minds' : m.v > 0 ? 'for war' : 'for peace', !m ? C.faint : m.v > 0 ? C.orange : C.green], ...(m && S.day > dayOf(m.at) ? [[34, `(day ${dayOf(m.at)})`, C.faint]] : [])]);
    });
  }
  const out = v.p.map((p, i) => ({ p, i })).filter(({ p }) => !p.gone && !p.in);
  if (out.length && !th.done) {
    gap();
    put('WHO MIGHT COME IN', C.dim);
    for (const { p, i } of out) {
      const q = K.p[i];
      const name = plain(S.game.world.ow.civs[p.civ]).slice(0, 24);
      row([[0, name, q ? C.fg : C.dim], [26, !q ? `ask in ${place(p.sid)}` : q.k ? 'leaning' : 'keeping out', !q ? C.faint : q.k ? colOf(th, q.k) : '#f0e090']]);
      if (q && q.k) put(`to the ${q.k === 'a' ? A : B}.`, colOf(th, q.k), 2);
    }
  }
  if (!th.done) {
    gap();
    put('WHAT YOU COULD DO', C.dim);
    for (const t of warAdvice(S, th)) put(`· ${t}`, C.white);
  }
  history(S, th, pid, kit);
}
function warAdvice(S, th) {
  const open = (role) => S.tasksOf(th, role).some((t) => t.status === 'open');
  const place = powerName(S, { k: 'town', sid: th.vars.cap });
  if (th.node === 'council') return [...(open('amends') ? [`Carry the offer of amends to ${place} before the council sits.`] : []), `Talk to those on the council in ${place}. If enough of them say no, there may be no war.`, 'Talk to the neighbours. Somebody will be asking them to come in.'];
  if (th.node === 'parley') return ['Go to either ruler, and ask them to talk to the other. It might keep them at the table.', ...(th.vars.wed ? [] : ['A wedding has ended wars before now. Somebody would have to say so.'])];
  return [...(open('call') ? ['Carry the call for help to a neighbour, and speak for it there.'] : []), ...(open('supper') ? ['Bring the soldiers bread. Hungry ones go home.'] : []), 'Talk to either council. When it\'s had enough, its ruler will ask for terms.', 'Talk to the guards. If enough of them sit down, there\'s no army.', 'Ask the neighbours to come in, or to keep out.'].slice(0, 5);
}

function schismAdvice(S, th, pid, n) {
  const v = th.vars;
  const place = powerName(S, { k: 'town', sid: v.cap });
  const open = (role) => S.tasksOf(th, role).some((t) => t.status === 'open');
  const out = [];
  if (canSpeak(S, th, pid)) out.push('Speak before noon: choose a name above, then press K.');
  else if (th.node === 'standoff') out.push(`Be in ${place} before noon on day ${Math.floor(v.gather / DAY)}, and speak for whichever you believe.`);
  if (v.facts.map((id) => S.facts.get(id)).some((f) => f && f.secret && S.facts.knows(f, pid))) out.push('You know a secret. Go and see whose it is; or tell someone it would shock.');
  if (!(v.bent && v.bent.a && v.bent.b)) out.push('Ask each of them if they could bend a little. If both would, nobody need leave.');
  out.push(`Talk to ${judgeOf(S, th)?.name || 'the mayor'}, who'll settle it.`);
  if (open('word')) out.push('Carry the preacher\'s letter to the next town; or show it to the priest.');
  if (open('table')) out.push('Bring bread for the long table.');
  if (n.unknown) out.push('Ask those who speak for the farms, the workshops and the old folk which they believe.');
  return out.slice(0, 5);
}

function outlawAdvice(S, th, pid, n) {
  const v = th.vars;
  const place = powerName(S, { k: 'town', sid: v.cap });
  const open = (role) => S.tasksOf(th, role).some((t) => t.status === 'open');
  const found = (v.found || {})[pid];
  const out = [];
  if (canSpeak(S, th, pid)) out.push('Speak before noon: choose a name above, then press K.');
  if (v.friend !== undefined && !found) out.push(`Somebody in ${place} takes word to them. Ask about.`);
  else if (found) out.push(`Go to ${v.friendName}, to send word up the hill: a gift, a warning, a question.`);
  if (!v.pardon) out.push(`Ask ${claimant(th, 'b').name} to offer them a pardon${open('plea') ? '; or carry the town\'s plea to the throne' : ''}.`);
  if (open('supper')) out.push('Bring bread, for the birds.');
  if (!v.told) out.push('Or find their camp, and tell the law where it is. Or go up there yourself.');
  if (n.unknown) out.push('Ask the farms, the merchants and the old folk who they\'d stand with.');
  return out.slice(0, 5);
}

function risingAdvice(S, th, pid, n) {
  const v = th.vars;
  const place = powerName(S, { k: 'town', sid: v.cap });
  const out = [];
  if (canSpeak(S, th, pid)) out.push('Speak before noon: choose a name above, then press K.');
  else if (th.node === 'standoff') out.push(`Be on the square in ${place} before noon on day ${Math.floor(v.gather / DAY)}, and say your piece.`);
  if (S.tasksOf(th, 'demands').some((t) => t.status === 'open') && !v.answer) out.push(`Carry their demands to ${v.rulerName}. An answer's likelier if they're put in the ruler's own hand.`);
  if (S.tasksOf(th, 'bread').some((t) => t.status === 'open')) out.push('Bring bread. Hungry people are angrier.');
  if (n.unknown) out.push('Ask those who speak for the farms, the workshops and the watch who they\'ll stand with.');
  out.push('Talk to the guards. If they\'re told to clear the square, each will have to choose.', 'Go to either side: to stand with them, or to ask them to give a little.');
  return out.slice(0, 5);
}

// A few things worth doing just now, the most pressing first.
function advice(S, th, pid, n) {
  const v = th.vars;
  const K = v.known[pid];
  const out = [];
  const cap = powerName(S, { k: 'town', sid: v.cap });
  if (canSpeak(S, th, pid)) out.push('Speak before the gathering: choose a name above, then press K.');
  else if (th.node === 'vacant') out.push(`Be in ${cap} before noon on day ${Math.floor(v.gather / DAY)}, and speak for whoever you'd have.`);
  if (v.p.some((p) => !p.gone && p.idx === `pl:${pid}`)) out.push('Your town\'s word is yours to give: choose a name above, then press K.');
  const sec = v.facts.map((id) => S.facts.get(id)).find((f) => f && f.secret && f.data && S.facts.knows(f, pid) && claimant(th, f.data.c) && !claimant(th, f.data.c).out);
  if (sec) out.push('You know a secret. Tell the captain of the watch, or whoever it would shock; or go and see whose it is.');
  if (n.unknown) out.push('Ask those who speak for the towns and the watch where they stand, and why. A good word may move them.');
  const w = Object.keys(K.w || {}).map(Number).find((i) => v.p[i] && !v.p[i].gone && v.p[i].want && !v.promises.some((q) => q.p === i));
  if (w !== undefined) out.push(`${powerName(S, v.p[w])[0].toUpperCase()}${powerName(S, v.p[w]).slice(1)} wants ${WANTS[v.p[w].want].ask}. A claimant would be glad to know.`);
  if (th.node === 'brewing' && !v.named) out.push(`${v.rulerName} hasn't said whom they'd have. In ${cap}, you could ask.`);
  if (S.tasksOf(th, 'cure').some((t) => t.status === 'open')) out.push(`Five herbs, taken to the temple in ${cap}, would buy a few more days.`);
  if (th.node === 'vacant') out.push('Talk to the guards there. If it came to blows, each would have to choose.');
  if (S.tasksOf(th, 'letter').some((t) => t.status === 'open')) out.push('Carry a claimant\'s letter; or show it to their rival.');
  return out.slice(0, 5);
}

// The page for something that happened: why, and what came of it.
export function drawFact(S, f, pid, { put, gap }) {
  put(f.text, C.hi);
  put(`Day ${dayOf(f.at)}.${f.by === pid ? ' Your doing.' : ''}`, C.dim);
  const back = S.facts.tale(f.because, pid, 8);
  gap();
  put('WHY', C.dim);
  if (back.length) for (const q of back) put(`Day ${dayOf(q.at)}: ${q.text}`, q.by === pid ? C.green : '#d0c0a0');
  else put('Nobody can say it came of anything in particular.', C.faint);
  const on = S.facts.list.filter((q) => q.because.includes(f.id) && S.facts.knows(q, pid));
  if (on.length) {
    gap();
    put('WHAT CAME OF IT', C.dim);
    for (const q of on.slice(0, 8)) put(`Day ${dayOf(q.at)}: ${q.text}`, q.by === pid ? C.green : '#d0c0a0');
  }
}

// What can be done from the page: { label, fn } (K), or null. `k`: the
// claimant chosen.
export function arcAction(S, th, pid, k) {
  if (th.done || th.vars.won) return null;
  const c = claimant(th, k);
  if (!c || c.out) return null;
  if (canSpeak(S, th, pid)) {
    return { label: `Speak for ${firstName(c)}`, fn: () => {
      speakAll(S, th, pid, k);
      S.tell(pid, `You stand up before them all, and speak for ${c.name}.`, '#a0ffb0');
    } };
  }
  const i = th.vars.p.findIndex((p) => !p.gone && p.idx === `pl:${pid}`);
  if (i < 0) return null;
  const on = th.vars.p[i].said === k;
  return { label: on ? 'Take back your word' : `Declare for ${firstName(c)}`, fn: () => {
    declareFor(S, th, pid, i, on ? null : k);
    S.tell(pid, on ? 'Your town stands with nobody, for now.' : `Your town stands with ${c.name}.`, '#a0ffb0');
  } };
}

// (Where it's being settled: for the map.)
export const arcAt = (S, th) => S.anchors(th)[0] || null;
