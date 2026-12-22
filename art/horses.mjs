// Horses: from the side, from in front and from behind, in six coats; and
// what they wear (a saddle, a trader's cloth), drawn to lie over them.
// `src/render/steeds.js` puts them together, and picks which way round.

export const file = 'horses';
export const key = 'HORSE_ART';
export const about = 'Horses, three ways round, and what they wear.';

// Coats, as sprites.js's HORSE_COATS has them: bay, chestnut, black, grey,
// white, dark bay. `z` is the blaze down the face, if it has one.
const coat = (b, m, o = {}) => ({ b, h: `${b}+1`, l: `${o.legs || b}+1`, f: `${o.far || b}-1`, m, t: m, n: o.nose || '#5a3c34', z: o.blaze || `${b}+1`, s: o.sock || `${o.legs || b}+1` });
const COATS = [
  coat('#8a5a34', '#2a2024', { legs: '#6e4628', far: '#50321e', nose: '#4a3024' }),
  coat('#a8662f', '#7a4420', { far: '#74441f', blaze: '#f0ece0!', nose: '#c89a84', sock: '#ece4d4' }),
  coat('#46393f', '#241c22', { far: '#2c2428', nose: '#2c2226' }),
  coat('#a4a4a8', '#dcdce0', { legs: '#8a8a90', far: '#66666e', nose: '#6a6068' }),
  coat('#dcd6c8', '#c0b49e', { far: '#9c9486', nose: '#c89c94' }),
  coat('#6a4a2e', '#33231a', { far: '#442e1e', blaze: '#e4dccc!', nose: '#3e2a1e' }),
];
const base = { ...COATS[0], e: '#14101a!', w: '#ffffff!', k: '#241a20', u: '#4a2e1c' };
const ALTS = COATS.slice(1);

// (The same six frames for each, so what it wears lies right on it.)
const poses = {
  idle: [{}, { head: [0, 1] }],
  walk: [{ step: 0 }, { step: 1, bob: -1 }, { step: 2 }, { step: 3, bob: -1, head: [0, 1] }],
};
const side = [
  { x: 14, y: 28, len: 7, w: 2, m: 'f', foot: 'k', far: 1, g: 1 },
  { x: 23, y: 28, len: 7, w: 2, m: 'f', foot: 'k', far: 1 },
  { x: 10, y: 28, len: 7, w: 2, m: 'l', foot: 'k' },
  { x: 26, y: 28, len: 7, w: 2, m: 'l', foot: 'k', g: 1 },
];
const order = ['far', 'tail', 'body', 'near', 'head'];
// From in front, or behind: its legs lifted, not swung.
const stand = {
  idle: [{}, { head: [0, 1] }],
  walk: [{ swap: { legs: 'legsL' } }, { bob: -1, legs: [0, 1] }, { swap: { legs: 'legsR' } }, { bob: -1, legs: [0, 1], head: [0, 1] }],
};
// (What it wears lies on its back, whatever its legs do.)
const worn = { idle: [{}, {}], walk: [{}, { bob: -1 }, {}, { bob: -1 }] };
const LEATHER = { a: '#7a4626:folds+1', d: '#54301a', c: '#96582f+1', g: '#b8b8c4!', y: '#d8b040!' };
const CLOTH = { a: '#c8c8c8:folds', d: '#8c8c8c', y: '#ffffff!' };

export default [
  {
    name: 'horse_side',
    about: 'A horse from its left side.',
    size: 36,
    mats: base,
    alts: ALTS,
    order,
    legs: side,
    parts: {
      head: [2, 8, `
        ......h.......
        .....hhm......
        ...hhhhmm.....
        ..hhehhhmm....
        .zhhhhhhmmm...
        zzhhhhhhhmm...
        nhhhhhhhhhmm..
        nnhhh.hhhhmmm.
        .nn...hhhhhmm.
        ......hhhhhmmm
        ......hhhhhhmm
        .....hhhhhhhhm
        .....hhhhhhhhh
        ......hhhhhhhh
        .......hhhhhh.`],
      body: [8, 19, `
        ....bb..........bbb..
        ..bbbbbb......bbbbbb.
        .bbbbbbbbbbbbbbbbbbbb
        bbbbbbbbbbbbbbbbbbbbb
        bbbbbbbbbbbbbbbbbbbbb
        bbbbbbbbbbbbbbbbbbbbb
        bbbbbbbbbbbbbbbbbbbbb
        .bbbbbbbbbbbbbbbbbbbb
        .bbbbbbbbbbbbbbbbbbb.
        ..bbbbbbbbbbbbbbbbbb.
        ..bbb..bbbbbb..bbbbb.`],
      tail: [27, 19, `
        .tt..
        .ttt.
        ..ttt
        ..ttt
        ..ttt
        ..ttt
        ..ttt
        ..ttt
        ..ttt
        ...tt
        ...tt
        ...t.`],
    },
    poses,
  },
  {
    name: 'horse_front',
    about: 'A horse facing you.',
    size: 30,
    mats: base,
    alts: ALTS,
    order: ['legs', 'body', 'head'],
    parts: {
      head: [10, 3, `
        .h......h.
        .hh.mm.hh.
        ..hmmmmh..
        ..hhmmhh..
        .hhhmmhhh.
        .hehzzheh.
        .hhhzzhhh.
        ..hhzzhh..
        ..hhzzhh..
        ..hhzzhh..
        ..nnnnnn..
        ..nknnkn..
        ...nnnn...`],
      body: [9, 11, `
        ...bbbbbb...
        ..bbbbbbbb..
        ..bbbbbbbb..
        .bbbbbbbbbb.
        bbbbbbbbbbbb
        bbbbbbbbbbbb
        bbbbbbbbbbbb
        bbbbbbbbbbbb
        bbbbbbbbbbbb
        .bbbbbbbbbb.
        ..bbb..bbb..`],
      legs: [10, 20, `
        .lll..lll.
        .lll..lll.
        .lll..lll.
        .lll..lll.
        .lll..lll.
        .sss..sss.
        .sss..sss.
        .kkk..kkk.
        .kkk..kkk.`],
      legsL: [10, 20, `
        .lll..lll.
        .lll..lll.
        .lll..lll.
        .lll..lll.
        .sss..lll.
        .kkk..sss.
        .kkk..sss.
        ......kkk.
        ......kkk.`],
      legsR: [10, 20, `
        .lll..lll.
        .lll..lll.
        .lll..lll.
        .lll..lll.
        .lll..sss.
        .sss..kkk.
        .sss..kkk.
        .kkk......
        .kkk......`],
    },
    poses: stand,
  },
  {
    name: 'horse_back',
    about: 'A horse going away from you.',
    size: 30,
    mats: base,
    alts: ALTS,
    order: ['legs', 'head', 'body', 'tail'],
    parts: {
      head: [11, 3, `
        h......h
        hh.mm.hh
        .hmmmmh.
        .hhmmhh.
        .hhmmhh.
        .hhmmhh.
        .hhmmhh.
        .hhmmhh.
        .hhmmhh.
        .hhmmhh.
        .hhmmhh.`],
      body: [9, 13, `
        ...bbbbbb...
        ..bbbbbbbb..
        .bbbbbbbbbb.
        bbbbbbbbbbbb
        bbbbbbbbbbbb
        bbbbbbbbbbbb
        bbbbbbbbbbbb
        .bbbbbbbbbb.
        .bbbb..bbbb.`],
      tail: [13, 14, `
        .tt.
        tttt
        tttt
        tttt
        tttt
        tttt
        tttt
        tttt
        tttt
        .tt.
        .tt.`],
      legs: [10, 20, `
        .lll..lll.
        .lll..lll.
        .lll..lll.
        .lll..lll.
        .lll..lll.
        .sss..sss.
        .sss..sss.
        .kkk..kkk.
        .kkk..kkk.`],
      legsL: [10, 20, `
        .lll..lll.
        .lll..lll.
        .lll..lll.
        .lll..lll.
        .sss..lll.
        .kkk..sss.
        .kkk..sss.
        ......kkk.
        ......kkk.`],
      legsR: [10, 20, `
        .lll..lll.
        .lll..lll.
        .lll..lll.
        .lll..lll.
        .lll..sss.
        .sss..kkk.
        .sss..kkk.
        .kkk......
        .kkk......`],
    },
    poses: { ...stand, idle: [{}, { tail: [1, 0] }] },
  },
  {
    name: 'saddle_side',
    about: 'A riding saddle, from the side: its seat, a flap, the girth, a stirrup.',
    size: 36,
    air: true,
    mats: LEATHER,
    order: ['saddle'],
    parts: {
      saddle: [14, 18, `
        .c.......c
        .cc....ccc
        .aaaaaaaa.
        ..aaaaaa..
        ..aadaaa..
        ..aadaaa..
        ...ada....
        ....d.....
        ...ggg....
        ...g.g....
        ...ggg....`],
    },
    poses: worn,
  },
  {
    name: 'saddle_front',
    about: 'A saddle, from in front or behind: what shows of it either side.',
    size: 30,
    air: true,
    mats: LEATHER,
    order: ['saddle'],
    parts: {
      saddle: [8, 14, `
        ..a........a..
        .aa........aa.
        .aa........aa.
        .a..........a.
        .d..........d.
        gg..........gg
        gg..........gg`],
    },
    poses: worn,
  },
  {
    name: 'cloth_side',
    about: 'A trader\'s cloth, from the side, a coin sewn on it (in grey: it\'s given its banner\'s colour).',
    size: 36,
    air: true,
    mats: CLOTH,
    order: ['cloth'],
    parts: {
      cloth: [13, 20, `
        .aaaaaaaaaa.
        aaaaaaaaaaaa
        aaaaaaaaaaaa
        aaaaaaaaaaaa
        aaaaaaaaaaaa
        aaaaaaaaaaaa
        aaaaaaaaaaaa
        dddddddddddd`],
    },
    poses: worn,
  },
  {
    name: 'cloth_front',
    about: 'A trader\'s cloth, from in front or behind.',
    size: 30,
    air: true,
    mats: CLOTH,
    order: ['cloth'],
    parts: {
      cloth: [8, 14, `
        ..aa......aa..
        .aaa......aaa.
        aaa........aaa
        aaa........aaa
        aaa........aaa
        aaa........aaa
        ddd........ddd`],
    },
    poses: worn,
  },
];
