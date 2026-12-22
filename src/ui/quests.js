// The quest log (round 52; key O): what you've taken on and what you could,
// the stories you've had a hand in, the great events of the world (see
// ages.js), and your name in it.
//
// (Round 155) Made over to be read at a glance. Four pages. On the left, what
// there is, under plain headings, the most pressing first. On the right, the
// one chosen, always told in the same order: what it is and how it stands,
// what to do, who's in it and why, and how it came to this. Anything that
// can be done about it is a button along the bottom.
import { Window } from './window.js';
import { C, wrap } from './ascii.js';
import { ITEMS } from '../world/items.js';
import { MOTIFS, pidOf, nameOf, lcFirst } from '../sim/saga/core.js';
import { closeTo, peopleIn, theStory, tiePl } from '../sim/saga/why.js';
import { DAY } from '../sim/econ.js';
import { ARC_PAGES, ageEntries, allTold, arcAction, arcAt, drawArc, drawFact } from './ages.js';

const TABS = [['todo', 'TO DO'], ['stories', 'STORIES'], ['events', 'GREAT EVENTS'], ['you', 'YOU']];
const BG = '#18140f';
const BAND = '#3a2c1a';
const SOFT = '#c4b48e';
const LW = 30;

const OUTCOME = {
  apology: 'they said sorry', evened: 'they got even', blows: 'it came to blows', heard: 'the town listened', unheard: 'nobody listened', repaid: 'paid back', published: 'in print, names and all', praised: 'in print', softened: 'in print, with other names', burnt: 'burnt',
  repealed: 'the law struck out', upheld: 'the law kept', defied: 'broken anyway', beaten: 'one shop closed', truce: 'a truce', fixed: 'in it together', 'brought home': 'word brought home', gentled: 'gentled',
  saved: 'seen to', cleared: 'cleared', slain: 'slain', fallen: 'fallen', freed: 'freed', escaped: 'escaped', ransomed: 'ransomed', joined: 'joined the outlaws',
  cast_out: 'cast out', recovered: 'recovered', lost: 'lost', faded: 'faded away', over: 'over', fled: 'fled', cooled: 'cooled', avenged: 'avenged',
  honoured: 'settled with honour', cowed: 'backed down', humbled: 'humbled', taken: 'taken', collected: 'collected', lapsed: 'lapsed', jailed: 'jailed',
  justice: 'justice done', won: 'won', drawn: 'drawn', lit: 'lit', home: 'home again', moved: 'moved on', void: 'void', scattered: 'scattered', betrayed: 'betrayed', left: 'left', recovered_: 'recovered',
  merged: 'became part of another story', wed: 'wed', parted: 'parted', eloped: 'eloped', graduated: 'graduated', expelled: 'sent down', unmasked: 'unmasked', undone: 'undone', celebrated: 'celebrated', spoiled: 'spoiled',
  cut_short: 'cut short by a death', reform: 'they were heard', dispersed: 'everyone went home', crushed: 'put down', martyr: 'put down, and a hanging', bought: 'its leader bought', free_town: 'a free town', tyrant: 'a new master, like the old', square_rules: 'the square chose the ruler', joined_other: 'a new banner',
  war_stood_down: 'the council said no', war_amends: 'amends made, and no war', war_won: 'they got what they came for', war_yoke: 'one realm serves the other', war_coalition: 'the neighbours stopped it', war_lost: 'beaten back', war_bled: 'both bled dry', war_wed: 'peace by a wedding', war_mutiny: 'the soldiers went home', war_fell: 'a realm gone',
  schism_faded: 'nobody came to listen', schism_recanted: 'taken back, quietly', schism_mended: 'the temple bent a little', schism_tolerated: 'two lamps lit', schism_new: 'the town has a new faith', schism_throne: 'the whole realm has a new faith', schism_split: 'the town broke away over it', schism_martyr: 'the preacher hanged', schism_exile: 'gone to build a town of their own', schism_driven: 'driven out',
  outlaw_sold: 'sold by one of their own', outlaw_hanged: 'caught, and hanged', outlaw_scattered: 'scattered', outlaw_pardoned: 'pardoned, and in the watch', outlaw_friend: 'nobody saw a thing', outlaw_king: 'an outlaw on the throne', outlaw_feared: 'the towns pay them now', outlaw_slain: 'killed in the hills',
  hidden: 'nobody ever knew', exposed: 'found out, too late', foiled: 'found out in time', innocent: 'the wrong one hanged', called_off: 'called off', hall_taken: 'the hall taken by night', player_chosen: 'you have the throne', heir: 'the heir rules', chosen: 'the realm chose', bargain: 'a bargain struck', seized: 'taken by force', put_down: 'a coup put down', shamed: 'a claimant disgraced', council: 'ruled by a council now', two_realms: 'two realms now', overthrown: 'won by war', usurped: 'usurped', blood: 'ended in blood', reunited: 'reunited', found: 'found', kept: 'kept', born: 'born', adopted: 'adopted', opened: 'opened', closed: 'closed', crowned: 'crowned', raised: 'raised', sung: 'sung', freed_: 'set free',
};

export class QuestWindow extends Window {
  constructor(ui) {
    super(ui, 84, 35, { kind: 'quests' });
    this.closeOnOutside = true;
    this.tab = 'todo';
    this.sel = 0;
    this.scroll = 0;
    this.dscroll = 0;
    this.page = 0;
  }

  get S() {
    return this.ui.game && this.ui.game.sim.saga;
  }

  pid(game) {
    return pidOf(game.player);
  }

  // The entries on a page (this one, if not said), each with the heading it
  // goes under (`group`): they come in the order of their headings.
  entries(game, tab = this.tab) {
    const S = game.sim.saga;
    if (!S) return [];
    const pid = this.pid(game);
    if (tab === 'todo') {
      const k = S.person(pid);
      const done = [];
      const mine = [];
      const heard = [];
      for (const th of S.threads) for (const t of th.tasks) {
        if (t.status === 'won' && t.ready === pid) done.push({ t, th, ready: true, group: 'DONE: GO AND BE THANKED' });
        else if (t.status !== 'open') continue;
        else if (S.claimedBy(t, pid)) mine.push({ t, th, group: 'YOU\'VE TAKEN ON' });
        else if (!th.done && k.known[t.id] && S.visibleTo(t, pid)) heard.push({ t, th, heard: true, group: 'YOU COULD TAKE ON' });
      }
      const late = (a, b) => b.t.posted - a.t.posted;
      // (Round 154) What's between you and others: orders, those you've
      // hidden, who's waiting on a word from you (see sim/deeds.js).
      const lines = game.sim.deeds.affairs(pid).map((line) => ({ line, group: 'BETWEEN YOU AND OTHERS' }));
      return [...done.sort(late), ...mine.sort(late), ...lines, ...heard.sort(late)];
    }
    if (tab === 'stories') {
      // (Those about somebody you know, first.)
      const rank = ['SOMEONE YOU KNOW', 'GOING ON', 'OVER'];
      const all = S.storiesFor(pid).filter((th) => !th.vars.arc).map((th) => {
        const near = th.done ? null : peopleIn(S, th, pid).find((q) => q.you);
        return { th, near, group: rank[th.done ? 2 : near ? 0 : 1] };
      });
      return rank.flatMap((k) => all.filter((e) => e.group === k));
    }
    if (tab === 'events') return ageEntries(S, pid).map((e) => ({ ...e, group: e.f ? 'WHAT THE WORLD REMEMBERS' : e.th.done ? 'OVER' : 'GOING ON NOW' }));
    return [];
  }

  draw(g, game) {
    const S = game.sim.saga;
    g.box(0, 0, this.w, this.h, { bg: BG, double: true, title: 'QUESTS AND STORIES' });
    if (!S) return;
    // The tabs: how many things there are to see to on each.
    let tx = 2;
    for (const [id, label] of TABS) {
      const n = id === 'you' ? 0 : this.entries(game, id).filter((e) => (id === 'todo' ? !e.heard : e.th && !e.th.done)).length;
      const text = `  ${label}${n ? ` ${n}` : ''}  `;
      const on = this.tab === id;
      const hov = this.hovering(tx, 1, text.length, 1);
      g.fill(tx, 1, text.length, 1, ' ', C.fg, on ? '#7a5a30' : hov ? '#4a3a26' : '#2a2016');
      g.text(tx, 1, text, on ? C.white : hov ? C.white : SOFT);
      this.hit(tx, 1, text.length, 1, () => this.setTab(id));
      tx += text.length + 1;
    }
    for (let x = 1; x < this.w - 1; x++) g.put(x, 2, '─', C.faint);
    if (this.tab === 'you') this.drawYou(g, game);
    else this.drawList(g, game);
  }

  setTab(t) {
    if (this.tab === t) return;
    this.tab = t;
    this.sel = 0;
    this.scroll = 0;
    this.turnTo(0);
    this.ui.audio?.play('select');
  }

  // Another leaf of what's being read (a great story has a few).
  turnTo(n) {
    this.page = n;
    this.dscroll = 0;
  }

  choose(k) {
    if (k === this.sel) return;
    this.sel = k;
    this.turnTo(0);
  }

  // What an entry's called, what's said under it, and how it's marked.
  face(e, game) {
    if (e.line) return { title: e.line, sub: null, mark: '·', col: C.fg };
    if (e.f) return { title: e.f.text, sub: `Day ${Math.max(1, Math.floor(e.f.at / DAY))}`, mark: '·', col: SOFT };
    if (e.ready) return { title: e.t.title, sub: `See ${e.t.giverName || 'whoever asked'}`, mark: '?', col: C.green };
    if (e.t) return { title: e.t.title, sub: this.subOf(e, game), mark: e.heard ? '!' : '•', col: e.heard ? SOFT : C.fg };
    const place = game.world.ow.settlements[e.arc ? e.th.vars.cap : e.th.sid]?.name;
    return { title: e.th.title, sub: e.th.done ? this.cameTo(e.th) : e.near ? `${e.near.name.split(' ')[0]}: ${e.near.you.word}` : place ? `in ${place}` : 'still going on', mark: e.th.done ? '·' : '◆', col: e.th.done ? C.dim : C.fg };
  }

  drawList(g, game) {
    const list = this.entries(game);
    const top = 3;
    const rows = this.h - top - 3;
    for (let y = top; y < this.h - 1; y++) g.put(LW + 1, y, '│', C.faint);
    if (!list.length) {
      this.listW = LW;
      const [what, how] = {
        todo: ['Nothing to do just now.', 'People with something to ask of you have a ! over their heads. Or ask anyone: "Heard of any trouble round here?" Notice boards have work too.'],
        stories: ['No stories yet.', 'You\'ll be in one as soon as you do something for somebody, or to them. When someone you know is in the middle of one, you\'ll hear of it here.'],
        events: ['All quiet.', 'When a ruler fails, a town rises, or a war begins, it\'s told here: who wants what, why, and what you could do about it.'],
      }[this.tab];
      g.text(2, top + 1, what, C.dim, undefined, LW - 2);
      g.text(LW + 4, top + 1, what, C.hi);
      wrap(how, this.w - LW - 9).forEach((l, i) => g.text(LW + 4, top + 3 + i, l, SOFT));
      return;
    }
    if (this.sel >= list.length) this.sel = list.length - 1;
    // Laid out: a heading, then two lines for each of those under it (its
    // name on both, if it's a long one; and what matters about it).
    const out = [];
    let was = null;
    let at = 0;
    list.forEach((e, k) => {
      if (e.group !== was) {
        if (was) out.push({});
        out.push({ head: was = e.group });
      }
      if (k === this.sel) at = out.length;
      const f = this.face(e, game);
      const lines = wrap(f.title, LW - 5);
      out.push({ k, f, text: lines[0], first: true });
      const more = lines.length > 2 || (lines.length > 1 && f.sub);
      out.push({ k, f, text: f.sub && lines.length < 2 ? f.sub : lines[1] ? `${lines[1].slice(0, LW - 6)}${more && lines.length > 2 ? '…' : ''}` : '', sub: lines.length < 2 });
    });
    const first = at <= 2 ? 0 : at - 1;
    if (first < this.scroll) this.scroll = first;
    if (at + 2 > this.scroll + rows) this.scroll = at + 2 - rows;
    this.scroll = Math.max(0, Math.min(this.scroll, out.length - rows));
    out.slice(this.scroll, this.scroll + rows).forEach((q, i) => {
      const y = top + i;
      if (q.head) return void g.text(2, y, q.head, C.hi, undefined, LW - 2);
      if (q.k === undefined) return;
      const cur = q.k === this.sel;
      const hov = this.hovering(1, y, LW, 1);
      g.fill(1, y, LW, 1, ' ', C.fg, cur ? C.bgSel : hov ? 'rgba(60,50,30,0.8)' : undefined);
      if (q.first) g.text(2, y, q.f.mark, cur ? C.white : q.f.mark === '·' ? C.dim : q.f.col === C.green ? C.green : C.hi);
      g.text(4, y, q.text, q.sub ? (cur ? '#d8ccac' : C.dim) : cur ? C.white : q.f.col, undefined, LW - 4);
      this.hit(1, y, LW, 1, () => this.choose(q.k));
    });
    if (this.scroll > 0) g.text(LW, top, '▲', C.dim);
    if (this.scroll + rows < out.length) g.text(LW, top + rows - 1, '▼', C.dim);
    this.listW = LW;
    const e = list[this.sel];
    this.drawDetail(g, game, e, LW + 4, top, this.w - LW - 8, rows - 1);
    for (let x = LW + 2; x < this.w - 1; x++) g.put(x, this.h - 4, '─', C.faint);
    this.drawActions(g, game, e, LW + 4, this.h - 3);
  }

  // What can be done about the one chosen: only what can be, but for the
  // map and giving up, which are greyed so you know where they are.
  drawActions(g, game, e, x, y) {
    let bx = x;
    const btn = (label, on, fn, col) => {
      const w = label.length + 4;
      const hov = on && this.hovering(bx, y, w, 1);
      g.fill(bx, y, w, 1, ' ', C.fg, hov ? '#7a5a30' : on ? '#46361f' : '#221a12');
      g.text(bx + 2, y, label, !on ? C.faint : hov ? C.white : col);
      if (on) this.hit(bx, y, w, 1, fn);
      bx += w + 2;
    };
    if (e.f || e.line) return void g.text(x, y, e.f ? 'Something that happened. There\'s nothing to do about it now.' : 'Go and see them.', C.dim, undefined, this.w - x - 2);
    // (A great story: a word for the one chosen on its page, where yours
    // counts.)
    const act = e.arc ? arcAction(game.sim.saga, e.arc, this.pid(game), this.pickOf(e.arc)) : null;
    if (act) btn(act.label, true, () => this.act(e, game), C.green);
    btn('Mark on map', !!this.markAt(e, game), () => this.mark(e, game), C.cyan);
    if (e.arc) return;
    const sure = this.confirmDrop === this.dropKey(e);
    btn(sure ? 'Give it up? Again to be sure' : 'Give up', this.droppable(e, game).length > 0, () => this.giveUp(e, game), sure ? C.orange : C.fg);
  }

  // The claimant chosen on a great story's page (the first still in it, till
  // you choose).
  pickOf(th) {
    const on = th.vars.c.filter((c) => !c.out);
    return on.some((c) => c.k === this.pick) ? this.pick : on[0]?.k;
  }

  // How a great story ended, in a few words.
  cameTo(th) {
    // (Round 151: what nobody ever found out isn't said.)
    if (!allTold(th, this.pid(this.ui.game))) return 'nobody ever said';
    return th.outcome === 'cut_short' ? 'came to nothing' : OUTCOME[th.outcome] || th.outcome;
  }

  act(e, game) {
    const a = e.arc && arcAction(game.sim.saga, e.arc, this.pid(game), this.pickOf(e.arc));
    if (!a) return;
    a.fn();
    this.ui.audio?.play('select');
  }

  // Where on the map a task (or a story you're in) is.
  // (Round 85: where the task's guide says: see Saga.guide.)
  markAt(e, game) {
    const S = game.sim.saga;
    if (!e.th) return null;
    if (e.arc) return e.th.done ? null : arcAt(S, e.arc);
    const t = this.taskOf(e, game);
    if (t) return S.guide(t, this.pid(game)).at;
    if (e.th.done) return null;
    return S.anchors(e.th)[0] || null;
  }

  // The task an entry's about (a story's: the one of yours in it, else
  // its first open one).
  taskOf(e, game) {
    if (!e.th || e.arc) return null;
    if (e.t) return e.t;
    const S = game.sim.saga;
    const pid = this.pid(game);
    const tasks = e.th.tasks.filter((t) => t.status === 'open' || (t.status === 'won' && t.ready === pid));
    return tasks.find((q) => S.claimedBy(q, pid) || q.ready === pid) || tasks[0] || null;
  }

  mark(e, game) {
    const at = this.markAt(e, game);
    if (!at) {
      game.ui.msg('Nowhere in particular to mark for that.', C.dim);
      return;
    }
    const t = this.taskOf(e, game);
    if (t) game.sim.saga.markTask(t);
    else game.world.ow.pin(at.x, at.z, e.th.title, '!', { quest: true });
    game.ui.msg('Marked on your map.', C.cyan);
    this.ui.audio?.play('select');
  }

  // The tasks of yours giving up would let go of.
  droppable(e, game) {
    const S = game.sim.saga;
    const pid = this.pid(game);
    const tasks = !e.th || e.arc ? [] : e.t ? [e.t] : e.th.tasks;
    return tasks.filter((t) => t.status === 'open' && S.claimedBy(t, pid));
  }

  dropKey(e) {
    return !e.th ? 'none' : e.t ? `t${e.t.id}` : `th${e.th.id}`;
  }

  // Asked once more first (a stray click shouldn't cost you a quest).
  giveUp(e, game) {
    const tasks = this.droppable(e, game);
    if (!tasks.length) return;
    const key = this.dropKey(e);
    if (this.confirmDrop !== key) {
      this.confirmDrop = key;
      return;
    }
    this.confirmDrop = null;
    const S = game.sim.saga;
    for (const t of tasks) S.drop(t, { t: 'pl', pid: this.pid(game) });
    game.ui.msg(`You gave up on it: ${lcFirst(e.t ? e.t.title : e.th.title)}.`, C.dim);
  }

  subOf(e, game) {
    const t = e.t;
    if (t.kind === 'slay' && !e.heard) return `${Math.min(t.count, t.need)} of ${t.need}`;
    if (t.due) return this.leftOf(t, game);
    return t.giverName ? `for ${t.giverName}` : 'for anyone';
  }

  leftOf(t, game) {
    const d = Math.ceil((t.due - game.sim.abs) / 60);
    return d > 48 ? `${Math.ceil(d / 24)} days left` : `${Math.max(0, d)} hour${d === 1 ? '' : 's'} left`;
  }

  // The kit a page is written with: `title`, `head` (a heading, on a band of
  // its own), `put` (words, wrapped), `row` (bits placed across a line, some
  // of which can be clicked), `gap`.
  kitFor(out, w) {
    const put = (text, col = C.fg, inset = 0) => {
      for (const l of wrap(text, w - inset)) out.push({ text: ' '.repeat(inset) + l, col });
    };
    return {
      put,
      gap: () => out.push({ text: '' }),
      title: (text) => put(text, C.white),
      head: (text, col = C.hi) => {
        if (out.length) out.push({ text: '' });
        out.push({ text: ` ${text}`, col, band: true });
      },
      row: (segs) => out.push({ segs }),
    };
  }

  drawDetail(g, game, e, x, y0, w, rows) {
    const S = game.sim.saga;
    const pid = this.pid(game);
    const out = [];
    const kit = this.kitFor(out, w);
    const { put, title } = kit;
    let y = y0;
    if (e.arc) {
      // (Its leaves: how it stands, whose word counts, and how it came to
      // this. Never the lot at once.)
      const pages = ARC_PAGES(S, e.arc, pid);
      this.page = Math.min(this.page, pages.length - 1);
      let bx = x;
      pages.forEach(([, label], i) => {
        const on = i === this.page;
        const text = ` ${label} `;
        const hov = this.hovering(bx, y, text.length, 1);
        g.text(bx, y, text, on ? C.white : hov ? C.white : C.dim, on ? '#5a4426' : '#2a2016');
        this.hit(bx, y, text.length, 1, () => this.turnTo(i));
        bx += text.length + 1;
      });
      y += 2;
      drawArc(S, e.arc, pid, { ...kit, page: pages[this.page][0], pick: this.pickOf(e.arc), onPick: (k) => { this.pick = k; }, outcome: this.cameTo(e.th) });
    } else if (e.line) {
      title('Between you and others');
      kit.gap();
      put(e.line);
    } else if (e.f) drawFact(S, e.f, pid, kit);
    else if (e.t) this.tellTask(e, game, kit);
    else this.tellStory(e.th, game, kit, out);
    const H = rows - (y - y0);
    const most = Math.max(0, out.length - H);
    this.dscroll = Math.max(0, Math.min(this.dscroll, most));
    out.slice(this.dscroll, this.dscroll + H).forEach((l, i) => {
      if (l.band) g.fill(x, y + i, w, 1, ' ', C.fg, BAND);
      if (!l.segs) return void g.text(x, y + i, l.text, l.col, undefined, w);
      for (const [sx, text, scol, fn] of l.segs) {
        if (sx >= w) continue;
        const hov = fn && this.hovering(x + sx, y + i, text.length, 1);
        g.text(x + sx, y + i, text, hov ? C.white : scol, undefined, w - sx);
        if (fn) this.hit(x + sx, y + i, Math.min(text.length, w - sx), 1, fn);
      }
    });
    this.scrollbar(g, x + w + 1, y, H, out.length);
  }

  // Something asked of you: what to do and where; what's in it for you; who
  // it's for, and why; and the story it's part of.
  tellTask(e, game, { put, title, head, row }) {
    const S = game.sim.saga;
    const pid = this.pid(game);
    const t = e.t;
    title(t.title);
    put(e.ready ? 'Done. Go back for your reward.' : e.heard ? 'You\'ve heard of this. You haven\'t agreed to help yet.' : 'You\'ve taken this on.', e.ready ? C.green : e.heard ? C.dim : C.cyan);
    head('WHAT TO DO');
    const gd = S.guide(t, pid);
    put(gd.how || (e.heard ? `Talk to ${t.giverName || 'whoever posted it'}, and say you'll do it.` : t.title), C.white);
    if (gd.where) put(`Where: ${gd.where}.${S.markedTask(t) ? ' It\'s marked on your map.' : ''}`, C.cyan);
    if (t.item) put(`Bring: ${ITEMS[t.item] ? ITEMS[t.item].name : t.item}${t.n > 1 ? ` ×${t.n}` : ''}.`, SOFT);
    if (t.kind === 'slay' && !e.ready) {
      const n = Math.min(t.count, t.need);
      const W = Math.min(20, t.need);
      const f = Math.round((n / Math.max(1, t.need)) * W);
      row([[0, '█'.repeat(f), C.green], [f, '░'.repeat(W - f), C.faint], [W + 1, `${n} of ${t.need}`, SOFT]]);
    }
    if (t.due && !e.ready) {
      const left = this.leftOf(t, game);
      put(`${left[0].toUpperCase()}${left.slice(1)}.`, /hour/.test(left) ? C.orange : SOFT);
    }
    const rw = t.reward || {};
    const bits = [rw.coins ? `¤${rw.coins}` : null, ...(rw.items || []).map(([k, n]) => `${n > 1 ? `${n} ` : ''}${ITEMS[k] ? ITEMS[k].name : k}`), rw.renown !== undefined && rw.renown !== null ? 'a good name there' : null, rw.fame ? 'some fame' : null].filter(Boolean);
    if (bits.length) {
      head('WHAT YOU GET');
      put(`${bits.join(', ')}.`.replace(/^./, (c) => c.toUpperCase()), C.green);
    }
    // (Round 70: whose it is; not "asked by", which they mightn't have.)
    const r = t.giver && t.giver.t === 'rec' ? game.sim.layoutOf(t.giver.sid)?.npcs[t.giver.idx] : null;
    if (t.giverName) {
      head('WHO IT\'S FOR');
      const you = r ? tiePl(S, pid, r, t.giver.sid) : null;
      put(`${t.giverName}${r ? `, ${r.age === 'child' ? 'a child' : r.job} of ${game.world.ow.settlements[t.giver.sid]?.name || 'a town'}` : ''}.${you ? ` ${you.word[0].toUpperCase()}${you.word.slice(1)}.` : ''}`, you ? (you.v > 0 ? '#ffb0c8' : C.orange) : C.fg);
      const p = peopleIn(S, e.th, pid).find((q) => q.name === t.giverName);
      if (p && p.why) put(`Why it matters to them: ${p.why}.`, SOFT);
      if (t.pitch) put(`"${t.pitch}"`, '#d8c8a0', 2);
    }
    const others = t.claims.filter((c) => !(c.who.t === 'pl' && c.who.pid === pid)).map((c) => c.name);
    if (others.length) put(`Also on it: ${others.slice(0, 4).join(', ')}${others.length > 4 ? '...' : ''}.`, C.purple);
    const days = this.daysOf(e.th, pid).slice(-4);
    if (days.length) {
      head('THE STORY SO FAR');
      if (e.th.title !== t.title) put(e.th.title, C.dim);
      this.tellDays(days, put);
    }
  }

  daysOf(th, pid) {
    return th.hist.filter((q) => !q.hidden || allTold(th, pid));
  }

  tellDays(list, put) {
    for (const h of list) put(`Day ${Math.max(1, Math.floor(h.at / DAY))}: ${h.text}`, h.hidden ? C.purple : h.by === this.pid(this.ui.game) ? C.green : '#d0c0a0');
  }

  // A story you're in, or have heard of: how it stands, who's in it (what
  // each wants, and why, and who they are to each other and to you), what
  // there is to do, and what's happened.
  tellStory(th, game, { put, title, head, gap }, out) {
    const S = game.sim.saga;
    const pid = this.pid(game);
    const days = this.daysOf(th, pid);
    title(th.title);
    const place = th.sid !== null && th.sid !== undefined ? game.world.ow.settlements[th.sid]?.name : null;
    put(th.done ? `Over: ${this.cameTo(th)}.` : `Still going on${place ? `, in ${place}` : ''}.`, th.done ? C.dim : C.cyan);
    if (days.length) {
      head(th.done ? 'HOW IT ENDED' : 'WHAT\'S HAPPENING');
      put(days[days.length - 1].text, C.white);
    }
    // (What the story itself has to tell you: what you've found out.)
    const M = MOTIFS[th.m];
    if (M && M.journal) {
      let extra = [];
      try {
        extra = M.journal(th, pid, S) || [];
      } catch {
        extra = [];
      }
      if (extra.length) gap();
      for (const [text, col] of extra) put(text, col || C.fg);
    }
    const open = th.done ? [] : th.tasks.filter((t) => (t.status === 'open' && S.visibleTo(t, pid)) || (t.status === 'won' && t.ready === pid));
    if (open.length) {
      head('WHAT YOU COULD DO');
      for (const t of open.slice(0, 4)) put(`· ${S.guide(t, pid).how || t.title}`, C.white);
    }
    const ppl = peopleIn(S, th, pid);
    if (ppl.length) {
      head(th.done ? 'WHO WAS IN IT' : 'WHO\'S IN IT, AND WHY');
      ppl.forEach((p, i) => {
        if (i) gap();
        put(`${p.name}, ${p.job}${p.dead ? ' (dead)' : ''}`, p.dead ? C.dim : C.hi);
        if (p.you) put(`${p.you.word[0].toUpperCase()}${p.you.word.slice(1)}.`, p.you.v > 0 ? '#ffb0c8' : C.orange, 2);
        if (p.want && !p.dead) put(`Wants ${p.want}.`, C.fg, 2);
        if (p.why) put(`Why: ${p.why}.`, SOFT, 2);
        if (p.from) put(`It goes back to ${theStory(p.from.ti)}, day ${Math.max(1, p.from.d)}.`, C.purple, 2);
        for (const t of p.ties) put(`${t[0].toUpperCase()}${t.slice(1)}.`, C.cyan, 2);
      });
    }
    // (Round 54: what it once was, what it's become part of, what's run
    // into it, and what went its own way from it.)
    const into = th.mergedInto !== undefined && th.mergedInto !== null ? S.thread(th.mergedInto) : null;
    const joined = [...(th.joined || []), ...(th.also || [])].map((i) => S.thread(i)).filter(Boolean);
    const root = S.rootOf(th);
    const from = th.split !== undefined && th.split !== null ? S.thread(th.split) : null;
    if (into || joined.length || from || (th.was && th.was.length) || root !== th || th.kids.length) {
      head('PART OF SOMETHING LARGER');
      if (th.was && th.was.length) put(`Once: ${th.was.join('; ')}.`, C.dim);
      if (into) put(`Became part of: ${into.title}.`, C.purple);
      if (joined.length) put(`Ran into it, and became one with it: ${joined.map((q) => q.title).join('; ')}.`, C.purple);
      if (from) put(`Went its own way from: ${from.title}.`, C.purple);
      // The chain it's part of.
      if (root !== th || th.kids.length) {
        const n0 = out.length;
        const walk = (n, depth) => {
          if (!n || depth > 5 || out.length - n0 > 40) return;
          const me = n === th;
          put(`${me ? '►' : n.done ? '·' : '◆'} ${n.title}${n.done ? ` (${OUTCOME[n.outcome] || n.outcome})` : ''}`, me ? C.white : n.done ? C.dim : C.fg, depth * 2);
          for (const kid of n.kids) walk(S.thread(kid), depth + 1);
        };
        walk(root, 0);
      }
    }
    if (days.length > 1) {
      head('DAY BY DAY');
      this.tellDays(days, put);
    }
  }

  // A bar down the right of what's being read, when there's more of it than
  // fits: ▲ and ▼ to click at its ends, the thumb where you are in it.
  scrollbar(g, x, y0, H, n) {
    this.maxScroll = Math.max(0, n - H);
    if (n <= H) return;
    const top = n - H;
    const th = Math.max(2, Math.round(((H - 2) * H) / n));
    const ty = y0 + 1 + Math.round(((H - 2 - th) * this.dscroll) / top);
    for (let y = y0 + 1; y < y0 + H - 1; y++) g.text(x, y, y >= ty && y < ty + th ? '█' : '│', y >= ty && y < ty + th ? C.dim : C.faint);
    g.text(x, y0, '▲', this.dscroll > 0 ? C.hi : C.faint);
    g.text(x, y0 + H - 1, '▼', this.dscroll < top ? C.hi : C.faint);
    this.hit(x, y0, 1, 1, () => this.scrollBy(-3));
    this.hit(x, y0 + H - 1, 1, 1, () => this.scrollBy(3));
    this.hit(x, y0 + 1, 1, H - 2, (ck, game, cx, cy) => this.scrollBy(cy === undefined ? 3 : cy < ty ? -H + 2 : cy >= ty + th ? H - 2 : 0));
  }

  scrollBy(d) {
    this.dscroll = Math.max(0, Math.min(this.maxScroll ?? Infinity, this.dscroll + d));
  }

  // You: your name in the world, those you're close to and those you aren't,
  // and what you've done.
  drawYou(g, game) {
    const S = game.sim.saga;
    const pid = this.pid(game);
    const k = S.person(pid);
    const out = [];
    const { put, head } = this.kitFor(out, this.w - 8);
    head('YOUR NAME');
    const f = k.fame;
    put(f >= 40 ? 'Your name is known in every tavern on the islands.' : f >= 20 ? 'Folk in towns you\'ve never seen have heard of you.' : f >= 8 ? 'Your name is getting about.' : f >= 2 ? 'A few people know your name.' : 'Nobody knows your name yet.', C.fg);
    if (k.titles.length) put(`Called: ${[...new Set(k.titles)].slice(-5).join('; ')}.`, C.purple);
    head('THOSE CLOSE TO YOU');
    const near = closeTo(S, pid);
    const wed = game.sim.deeds.wed[pid];
    if (wed) put(`${wed.name}, whom you married.`, '#ffb0c8');
    for (const q of near.filter((o) => o.k === 'friend')) put(`${q.name}, ${q.job} of ${q.place}: a friend${q.v > 0.7 ? ', and a good one' : ''}.`, '#e8c0c8');
    for (const q of near.filter((o) => o.k === 'foe')) put(`${q.name}, ${q.job} of ${q.place}: no friend of yours.`, C.orange);
    if (!wed && !near.length) put('Nobody in particular, yet. Friends tell you things, step in for you, and ask you first.', C.dim);
    head('AMONG THE OUTLAWS');
    put(`To the outlaws of the hills, you're ${S.underWord(pid)}.`, k.under >= 10 ? C.orange : C.fg);
    if (k.joined !== null && k.joined !== undefined) {
      const b = S.sim.bandits.get(k.joined);
      put(`You ride with ${b ? b.name : 'a band'}.`, C.purple);
    }
    const grudges = S.live().filter((th) => th.m === 'grudge' && th.cast.target.t === 'pl' && th.cast.target.pid === pid);
    for (const th of grudges) put(`${nameOf(S, th.cast.band)[0].toUpperCase()}${nameOf(S, th.cast.band).slice(1)} want you dead${(th.vars.heat || 0) >= 8 ? ', badly' : ''}.`, C.red);
    for (const [band, until] of Object.entries(k.truce || {})) {
      if (until <= S.now) continue;
      const b = S.sim.bandits.get(+band);
      put(`A truce with ${b ? b.name : 'a band'}: ${Math.ceil((until - S.now) / DAY)} days left.`, C.green);
    }
    const priced = S.live().some((th) => (th.m === 'contract' || th.m === 'bounty') && th.cast.target.t === 'pl' && th.cast.target.pid === pid);
    if (priced) put('There\'s a price on your head. Somebody may come to collect it.', C.red);
    const held = S.live().find((th) => th.m === 'captive' && th.cast.captive.t === 'pl' && th.cast.captive.pid === pid);
    if (held) put(`You're held in ${nameOf(S, held.cast.band)}'s cage.`, C.red);
    head('DEEDS');
    if (!k.deeds.length) put('Nothing worth telling yet.', C.dim);
    for (const d of k.deeds.slice(-10).reverse()) put(`Day ${Math.max(1, Math.floor(d.at / DAY))}: ${d.text}`, '#d0c0a0');
    const rows = this.h - 5;
    this.dscroll = Math.max(0, Math.min(this.dscroll, Math.max(0, out.length - rows)));
    out.slice(this.dscroll, this.dscroll + rows).forEach((l, i) => {
      if (l.band) g.fill(3, 3 + i, this.w - 8, 1, ' ', C.fg, BAND);
      g.text(3, 3 + i, l.text, l.col, undefined, this.w - 8);
    });
    this.scrollbar(g, this.w - 3, 3, rows, out.length);
  }

  // Over the list, it moves through the list; anywhere else, through what's
  // written about the one chosen.
  onWheel(d, game) {
    game ||= this.ui.game;
    const m = this.ui.mouseCell;
    if (this.tab !== 'you' && m && m.x - this.x <= (this.listW || LW) && m.x >= this.x && game) {
      const n = this.entries(game).length;
      this.choose(Math.max(0, Math.min(n - 1, this.sel + Math.sign(d))));
      return;
    }
    this.scrollBy(Math.sign(d) * 2);
  }

  onKey(k, game) {
    game ||= this.ui.game;
    const code = k.code;
    if (code === 'Escape' || code === 'KeyO') {
      this.close();
      return true;
    }
    const ids = TABS.map((q) => q[0]);
    if (code === 'Tab') {
      this.setTab(ids[(ids.indexOf(this.tab) + (k.shift || k.shiftKey ? ids.length - 1 : 1)) % ids.length]);
      return true;
    }
    if (/^Digit[1-4]$/.test(code)) {
      this.setTab(ids[+code.slice(5) - 1]);
      return true;
    }
    if (code === 'PageDown') this.scrollBy(8);
    else if (code === 'PageUp') this.scrollBy(-8);
    const list = this.entries(game);
    const e = list[this.sel];
    if (this.tab === 'you') {
      if (code === 'ArrowUp' || code === 'KeyW') this.scrollBy(-2);
      else if (code === 'ArrowDown' || code === 'KeyS') this.scrollBy(2);
    } else if (!e) return true;
    else if (code === 'ArrowUp' || code === 'KeyW') this.choose(Math.max(0, this.sel - 1));
    else if (code === 'ArrowDown' || code === 'KeyS') this.choose(Math.min(list.length - 1, this.sel + 1));
    else if (code === 'ArrowRight' || code === 'KeyD') this.turnTo(Math.min(this.page + 1, e.arc ? ARC_PAGES(game.sim.saga, e.arc, this.pid(game)).length - 1 : 0));
    else if (code === 'ArrowLeft' || code === 'KeyA') this.turnTo(Math.max(0, this.page - 1));
    else if (code === 'KeyM') this.mark(e, game);
    else if (code === 'KeyK' || code === 'Enter') this.act(e, game);
    else if (code === 'KeyG') this.giveUp(e, game);
    return true;
  }
}

// (For the journal: a line or two of what you're on.)
export function questSummary(game) {
  const S = game.sim.saga;
  if (!S) return [];
  const pid = pidOf(game.player);
  const out = [];
  for (const th of S.threads) for (const t of th.tasks) {
    if (t.status === 'won' && t.ready === pid) out.push({ text: `${t.title}: done, go back to ${t.giverName || 'them'}`, ready: true });
    else if (t.status === 'open' && S.claimedBy(t, pid)) out.push({ text: t.title });
  }
  return out;
}
