// Base class for UI windows (split out to avoid circular imports).
import { COLS, ROWS } from '../config.js';
import { Grid } from './ascii.js';
import { weatherWord } from '../world/weather.js';

export class Window {
  constructor(ui, w, h, opts = {}) {
    this.ui = ui;
    this.w = w;
    this.h = h;
    this.x = opts.x ?? Math.floor((COLS - w) / 2);
    this.y = opts.y ?? Math.floor((ROWS - h) / 2);
    this.grid = new Grid(w, h);
    this.modal = opts.modal ?? true;
    this.kind = opts.kind || 'window';
    this.p = 0;
    this.state = 'opening';
    this.seed = (Math.random() * 1e9) | 0;
    this.hits = [];
  }
  draw() {}
  onKey() {
    return false;
  }
  onClick(ck, cx, cy, game) {
    for (let i = this.hits.length - 1; i >= 0; i--) {
      const h = this.hits[i];
      if (cx >= h.x && cy >= h.y && cx < h.x + h.w && cy < h.y + h.h) {
        h.fn(ck, game, cx, cy);
        return true;
      }
    }
    return true;
  }
  onWheel() {}
  update() {}
  hit(x, y, w, h, fn) {
    this.hits.push({ x, y, w, h, fn });
  }
  hovering(x, y, w, h) {
    const m = this.ui.mouseCell;
    const cx = m.x - this.x;
    const cy = m.y - this.y;
    return cx >= x && cy >= y && cx < x + w && cy < y + h;
  }
  contains(cx, cy) {
    return cx >= this.x && cy >= this.y && cx < this.x + this.w && cy < this.y + this.h;
  }
  close() {
    this.ui.close(this);
  }
}


export function cap(s) {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

export function describeActivity(e) {
  if (!e) return '';
  switch (e.act) {
    case 'sleep': return 'sleeping';
    case 'eat': return 'having a meal';
    case 'work': return 'working';
    case 'hobby': return e.hobby ? `hobby: ${e.hobby}` : 'relaxing';
    case 'social': return 'socializing';
    case 'wander': return 'out for a walk';
    case 'play': return 'playing';
    case 'help': return 'helping out';
    case 'study': return 'at lessons';
    case 'home': return e.weather ? `home out of the ${weatherWord(e.weather)}` : 'at home';
    case 'mourn': return 'mourning at a grave';
    case 'funeral': return 'at a funeral';
    case 'gathering': return 'at the gathering';
    case 'event': return e.role === 'couple' ? 'getting married' : e.kind === 'wedding' ? 'at a wedding' : e.role === 'dance' ? 'dancing' : e.kind === 'fete' ? 'at the celebration' : 'at the feast';
    case 'poster': return e.mode === 'down' ? 'taking down posters' : 'putting up posters';
    case 'bury': return 'setting a gravestone';
    case 'pray': return 'praying for healing';
    case 'show': return e.tag === 'pray' ? 'at prayers' : e.tag === 'bathe' ? 'at the baths' : e.tag === 'stroll' ? 'out for the day' : e.tag === 'perform' ? 'performing' : 'watching the show';
    case 'build': return e.label ? e.label : 'building a house';
    case 'forage': return 'looking for food';
    case 'trial': return 'at a hearing';
    case 'travel': return 'leaving on a journey';
    case 'visit': return e.place === 'guest' ? 'visiting' : 'selling wares';
    case 'adventure': return e.place === 'camp' ? 'at camp' : e.place === 'market' ? 'at the market' : e.place === 'tavern' ? 'at the tavern' : e.place === 'train' ? 'sparring with the watch' : 'about town';
    case 'sell': return 'selling the catch';
    case 'repair': return 'repairing the jail';
    case 'watch': return 'guarding a miner';
    case 'alarm': return 'answering the alarm bell';
    case 'camp': return 'looking the town over';
    case 'customer': return 'coming to buy from you';
    case 'shop': return e.item ? `off to buy a ${e.item.replace(/_/g, ' ')}` : 'shopping';
    case 'confront': return 'looking for you';
    default: return e.act;
  }
}
