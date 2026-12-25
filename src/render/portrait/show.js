// (Round 159) Portraits as they're shown: made once and kept, and which
// face someone has on as they talk (see ui/windows.js: DialogueWindow).
import { personOf, SIZE } from './person.js';
import { castFrame } from './cast.js';
import { toCanvas } from '../sprites.js';
import { dominant } from '../../sim/mind/emotion.js';
import { noise } from './features.js';
import { Px, hex, mix } from '../pixel.js';

export const PW = SIZE;
export const PH = SIZE;
// (Shown at twice their size.)
export const PORTRAIT_SCALE = 2;

// ------------------------------------------------------------------ kept
// (Round 160) Each takes a third of a second to make, so it's made on a
// thread of its own (worker.js) and kept by all that shows in it, the
// longest unseen let go first. Till it's there the last face they had
// stands in; `null` when they've had none yet.
const KEEP = 240;
const kept = new Map(); // key -> canvas
const last = new Map(); // who -> the key of the last of theirs made whole
let queue = [];
let busy = null;
let worker;
function keep(key, c) {
  kept.delete(key);
  kept.set(key, c);
  if (kept.size > KEEP) kept.delete(kept.keys().next().value);
}
function theWorker() {
  if (worker !== undefined) return worker;
  worker = null;
  if (typeof Worker === 'undefined' || typeof document === 'undefined') return null;
  try {
    worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = (e) => {
      const { key, d } = e.data;
      const job = busy;
      busy = null;
      if (d && job && job.key === key) {
        const p = new Px(SIZE, SIZE);
        p.d.set(d);
        keep(key, toCanvas(p));
        if (!job.frame) last.set(job.who, key);
        if (last.size > 400) last.delete(last.keys().next().value);
      } else if (job) keep(job.key, null);
      next();
    };
    // (No threads to be had: made here instead, as they're wanted.)
    worker.onerror = () => {
      worker = null;
      busy = null;
      queue = [];
    };
  } catch {
    worker = null;
  }
  return worker;
}
// The one asked for last goes first: it's the one that's being looked at.
function next() {
  if (busy || !worker || !queue.length) return;
  busy = queue.pop();
  const { key, base, frame, look, mien, o } = busy;
  const { model, inks } = personOf(look, mien, o);
  worker.postMessage({ key, base, frame, model, inks });
}
const frameOf = (o) => (o.blink ? 'blink' : o.talk ? `talk${o.talk}` : null);
function ask(job) {
  if (busy && busy.key === job.key) return;
  const i = queue.findIndex((q) => q.key === job.key);
  if (i >= 0) queue.splice(i, 1);
  queue.push(job);
  if (queue.length > 24) queue.shift();
  next();
}
export function portraitCanvas(look, mien = 'calm', o = {}) {
  // (A blink's with the mouth as it was.)
  const seed = o.seed || 0;
  const who = `${seed}|${JSON.stringify(look)}`;
  const base = `${mien}|${who}`;
  const frame = frameOf(o);
  const key = frame ? `${frame}|${base}` : base;
  const c = kept.get(key);
  if (c) {
    keep(key, c);
    return c;
  }
  if (!theWorker()) {
    if (c === undefined) {
      const { model, inks } = personOf(look, mien, { ...o, seed });
      keep(key, toCanvas(castFrame(model, inks).px));
    }
    return kept.get(key);
  }
  const whole = kept.get(base);
  if (whole === undefined) ask({ key: base, base, frame: null, who, look: { ...look }, mien, o: { seed } });
  else if (c === undefined) ask({ key, base, frame, who, look: { ...look }, mien, o: { seed, ...(o.blink ? { blink: true } : { talk: o.talk }) } });
  return whole || kept.get(last.get(who)) || null;
}
// Made ready before it's wanted: a face, and what of it moves.
export function readyPortrait(look, mien, seed) {
  if (!theWorker()) return;
  const all = [{ blink: true }, { talk: 2 }, { talk: 1 }, {}];
  const base = `${mien}|${seed || 0}|${JSON.stringify(look)}`;
  for (const o of all) {
    const f = frameOf(o);
    const key = f ? `${f}|${base}` : base;
    if (!kept.has(key)) ask({ key, base, frame: f, who: base.slice(mien.length + 1), look: { ...look }, mien, o: { seed, ...o } });
  }
}

// Whoever's near enough to talk to, made ready to be (looked for twice a
// second; the nearest only).
let lookAt = 0;
export function readyNear(game, time) {
  if (Math.abs(time - lookAt) < 0.5) return;
  lookAt = time;
  const p = game && game.player;
  if (!p || !game.npcs || !theWorker()) return;
  let best = null;
  let d = 3;
  for (const n of game.npcs) {
    if (n.dead || n.sleeping || !n.look) continue;
    const q = Math.hypot(n.x - p.x, n.z - p.z);
    if (q < d && Math.abs((n.y || 0) - (p.y || 0)) < 3) {
      d = q;
      best = n;
    }
  }
  if (best) portraitCanvas(best.look, restingMien(best, game), { seed: faceSeed(best) });
}

// Who someone is, as a number: their face is settled from it, so it stays
// theirs whatever they put on.
export function faceSeed(npc) {
  const rec = npc && npc.rec;
  const id = rec && rec.name && rec.name.first ? `${rec.name.first} ${rec.name.last || ''}` : String((npc && npc.name) || '');
  let h = 2166136261;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h | 0 || 1;
}

// ------------------------------------------------------------- expression
// What's said, and the face that goes with it: the first that's heard in a
// sentence. (Most sentences have none, and are said with the face they had.)
const CUES = [
  ['laugh', /\b(ha(ha)+|ha!|heh|hah)\b|\bha[,!]/i],
  ['weep', /\b(sob|weep|weeping|tears|can't bear)\b/i],
  ['rage', /\b(how dare you|get out|out of my sight|you'll pay|scum|murderer)\b/i],
  ['cross', /\b(thief|liar|lies|rubbish|nonsense|enough of|leave me alone|go away|shame on you|don't you|fool|damn|insult)\b/i],
  ['hurt', /\b(it hurts|my leg|my arm|wounded|bleeding|ache|aches|aching)\b/i],
  ['sad', /\b(sorry|died|dead|buried|grave|funeral|miss (him|her|them)|lost (my|our|his|her|their)|alas|poor (thing|soul|boy|girl)|widow|mourn)\b/i],
  ['fear', /\b(afraid|frightened|scared|terrified|help!|please don't|run!)\b/i],
  ['shock', /\b(what\?!|good heavens|by the gods|you did what|impossible|never seen|can't believe)\b|\?!|!\?/i],
  ['wary', /\b(careful|danger|dangerous|beware|watch yourself|bandits|monsters|wolves|curse|cursed|keep it down|between us|don't tell|not here)\b/i],
  ['fond', /\b(my love|dear|darling|sweet|beautiful|marry|kiss)\b/i],
  ['joy', /\b(wonderful|splendid|marvellous|bless you|delighted|hooray|married|a feast|thank you so much)\b/i],
  ['smile', /\b(thank you|thanks|welcome|glad|good (morning|day|evening|to see)|hello|friend|cheers|lovely|happy to|pleasure|of course)\b/i],
  ['shy', /\b(embarrass|ashamed|blush|forgive me|my fault)\w*/i],
  ['smug', /\b(best in|finest|told you|naturally|proud)\b/i],
  ['weary', /\b(tired|worn out|long day|no sleep|exhausted|sigh)\b/i],
  ['think', /\b(hmm+|let me think|i suppose|perhaps|i wonder|if i recall|not sure|hard to say)\b|^well[,.]/i],
];
// The sentence of `text` that letter `at` is in, and with `prior`, where it
// starts.
export function sentenceAt(text, at, prior = null) {
  let a = 0;
  if (prior) prior.at = 0;
  for (let i = 0; i < text.length; i++) {
    if (!'.!?'.includes(text[i])) continue;
    while (i + 1 < text.length && '.!?"\''.includes(text[i + 1])) i++;
    if (i + 1 < text.length && text[i + 1] !== ' ') continue;
    if (at <= i + 1) return text.slice(a, i + 1).trim();
    a = i + 1;
    if (prior) prior.at = a;
  }
  return text.slice(a).trim() || text;
}
export function cueOf(sentence) {
  for (const [m, re] of CUES) if (re.test(sentence)) return m;
  return null;
}

// The face a feeling puts on (see sim/mind/emotion.js), a stronger one past
// two-thirds.
const FELT = { joy: ['smile', 'joy'], grief: ['sad', 'weep'], fear: ['wary', 'fear'], anger: ['cross', 'rage'], shame: ['shy', 'shy'], pride: ['smug', 'smug'], love: ['fond', 'fond'] };

// How they look as they are, before they've said a word: what they feel
// most, then what hurts, then what they make of you and how they've been.
export function restingMien(npc, game) {
  const rec = npc && npc.rec;
  if (!rec) return 'calm';
  const d = game && game.sim ? dominant(rec, game.sim.abs, 0.3) : null;
  if (d && FELT[d.kind]) return FELT[d.kind][d.v > 0.66 ? 1 : 0];
  if (npc.maxHp && npc.hp < npc.maxHp * 0.4) return 'hurt';
  if (npc.angry) return 'cross';
  const op = npc.kind === 'npc' && game && game.sim && npc.settlement ? game.sim.opinion(npc) : 0;
  if (op <= -40) return 'sour';
  if (rec.hungry >= 2) return 'weary';
  const mood = rec.mood ?? 0.5;
  if (mood < 0.3) return 'sad';
  if (op >= 45 || mood > 0.75) return 'smile';
  if (op <= -15) return 'wary';
  return mood < 0.42 ? 'weary' : 'calm';
}

// Their face as they say letter `at` of a line (`said`: see ui/textfx.js's
// parseFx). What a line's marked with counts for more than its words, and a
// strong feeling shows through pleasantries.
export function mienOf(npc, game, said, at) {
  const rest = restingMien(npc, game);
  if (!said || !said.text) return rest;
  const f = said.fx ? said.fx[Math.min(said.fx.length - 1, Math.max(0, at))] : 0;
  const move = f & 3;
  if (move === 1) return 'rage';
  if (move === 2) return 'fear';
  if (move === 3) return 'joy';
  if (((f >> 2) & 7) === 1) return 'cross';
  if (((f >> 2) & 7) === 4) return 'fond';
  // (What they've just said stays on their face till something else does.)
  const from = { at: 0 };
  let cue = null;
  for (let q = at; !cue && q >= 0; q = from.at) {
    cue = cueOf(sentenceAt(said.text, q, from));
    if (!from.at) break;
  }
  if (!cue) return rest;
  const light = cue === 'smile' || cue === 'think' || cue === 'joy';
  return light && ['sad', 'weep', 'rage', 'cross', 'fear', 'sour', 'hurt'].includes(rest) ? rest : cue;
}

// The mouth as letter `at` is said (0 shut, 1 half open, 2 open): shut at a
// breath, and changing slowly enough to follow.
const SHAPES = [1, 2, 1, 0, 2, 1, 0, 1];
export function mouthAt(text, at, time) {
  if (at >= text.length) return 0;
  const c = text[Math.max(0, at - 1)] || ' ';
  if ('.!?,;:'.includes(c)) return 0;
  return SHAPES[Math.floor(time * 6.5) % SHAPES.length];
}
// A blink every few seconds, each to their own time.
export function blinkAt(seed, time) {
  const k = Math.floor(time / 3.7);
  const t = time - k * 3.7;
  const at = 0.4 + noise(seed, k & 1023) * 2.8;
  return t >= at && t < at + 0.13;
}

// ------------------------------------------------------------ behind them
// The light where they are: lamplight in a room, the sky's by the hour
// outdoors, near dark underground. Bands of tone, their edges broken up.
const LIGHT = {
  room: ['#2e2018', '#5a3c26'], deep: ['#0c0a12', '#241e30'], night: ['#0c1022', '#26304e'],
  dawn: ['#34304e', '#a0645a'], day: ['#41607c', '#86a6b4'], dusk: ['#2c2444', '#96543e'],
};
export function lightAt(game, npc) {
  if (!game || !npc) return 'room';
  if (game.dungeon || (npc.deck && npc.deck.below)) return 'deep';
  const b = game.roomOf ? game.roomOf(npc) : null;
  if (b && !b.underConstruction) return 'room';
  const m = game.minute ?? 720;
  return m < 300 || m >= 1260 ? 'night' : m < 450 ? 'dawn' : m >= 1110 ? 'dusk' : 'day';
}
const backs = new Map();
export function backdropCanvas(kind, w, h) {
  const key = `${kind}|${w}|${h}`;
  let c = backs.get(key);
  if (c) return c;
  const [a, b] = LIGHT[kind].map((q) => hex(q));
  const p = new Px(w, h);
  const N = 7;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // (Brightest behind the shoulders, falling off to the corners.)
      const t = 1 - Math.hypot((x - w * 0.42) / (w * 0.75), (y - h * 0.62) / (h * 0.72));
      const v = Math.max(0, t) * N + ((x + y) % 2 ? 0.2 : -0.2);
      p.set(x, y, mix(a, b, Math.max(0, Math.min(1, Math.floor(v) / (N - 1)))));
    }
  }
  c = toCanvas(p);
  backs.set(key, c);
  return c;
}
