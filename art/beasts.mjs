// The commonest beasts: what's in the fields and the woods.
import { BEAST } from './kit.mjs';

export const file = 'beasts';
export const key = 'BEASTS';
export const about = 'The beasts of the fields and woods, and the first things met at night.';

const four = ['far', 'tail', 'body', 'near', 'head'];
const EYE = '#1c1622!';

export default [
  {
    name: 'ghoul',
    about: 'A ghoul: hunched low on long arms, bony down the spine, eyes like coals.',
    size: 20,
    mats: { b: '#7a9478', h: '#86a082+1', a: '#6e8a70+1', f: '#566e58-1', s: '#a8b898', e: '#ff6030!', y: '#ffb040!', o: '#3a2224!', t: '#e0dcc0!' },
    order: ['farm', 'far', 'body', 'near', 'arm', 'head'],
    legs: [{ x: 15, y: 14, len: 5, w: 1, m: 'f', far: 1, g: 1 }, { x: 13, y: 14, len: 5, w: 2, m: 'a', toe: 1, foot: 'a' }],
    parts: {
      body: [6, 6, `
        ...s.s.s...
        ..bbbbbbb..
        .bbbbbbbbb.
        bbbbbbbbbbb
        bbbbbbbbbbb
        .bbbbbbbbbb
        ..bbb.bbbb.
        .......bbb.`],
      head: [1, 8, `
        ..hhhh.
        .hhhhhh
        .ehyhhh
        hhhhhh.
        .ototh.
        ..hhh..`],
      arm: [5, 12, `
        ..aa
        ..aa
        .aa.
        .a..
        .a..
        aaa.`],
      farm: [8, 12, `
        .ff
        .ff
        .f.
        .f.
        ff.`],
      armUp: [1, 10, `
        ......aa
        ....aaa.
        ..aaa...
        aaa.....
        a.a.....`],
    },
    poses: {
      idle: [{}, { head: [0, 1], arm: [0, 0] }],
      walk: [{ step: 0, arm: [-1, 0], farm: [1, 0] }, { step: 1, bob: -1, arm: [0, 1], farm: [0, 1] }, { step: 2, arm: [1, 0], farm: [-1, 0] }, { step: 3, bob: -1, arm: [0, 0], farm: [0, 1], head: [0, 1] }],
      attack: [{ head: [1, -1], arm: [2, -1] }, { head: [-1, 1], swap: { arm: 'armUp' } }],
      hurt: [{ head: [1, 1], body: [0, 1] }],
    },
  },
  {
    name: 'wisp',
    air: true,
    about: 'A will-o\'-the-wisp: a hanging ball of pale fire with a tail of it trailing below.',
    size: 20,
    mats: { a: '#5a9ae0@60', b: '#80c8ff@120', c: '#a0dcff@190', d: '#d8f4ff@240', w: '#ffffff@255' },
    order: ['ball', 'tail'],
    parts: {
      ball: [4, 3, `
        ....aaa.....
        ..aabbbaa...
        .abbbbbbba..
        .abbcccbba..
        abbccddcbba.
        abbcdwwdcba.
        abbcdwwdcba.
        abbccddcbba.
        .abbccccba..
        .abbbbbbba..
        ..aabbbba...
        ....abba....`],
      tail: [7, 14, `
        .bcb.
        .bb..
        ..b..
        .a...`],
      tail2: [7, 14, `
        .bcb.
        ..bb.
        ..b..
        ...a.`],
    },
    poses: { idle: [{}, { ball: [0, 1], tail: [0, 1], swap: { tail: 'tail2' } }], walk: [{}, { all: [0, 1], swap: { tail: 'tail2' } }, { all: [0, 1] }, { swap: { tail: 'tail2' } }] },
  },
  {
    name: 'pig',
    about: 'A pig: a round barrel on short trotters, ears flopped, tail in a curl.',
    size: 20,
    mats: { b: '#eaa0a0', h: '#eeaaa8+1', s: '#d88890!', d: '#c87880', l: '#de949a+1', f: '#b87078-1', n: '#7a3a44!', e: EYE, k: '#5a3a3c!' },
    alts: [{ b: '#e4b498', h: '#e8bca0+1', l: '#d8a68a+1', f: '#b0806c-1', d: '#c08e78', s: '#d09080!' }, { b: '#b88478', h: '#be8c80+1', l: '#a8766c+1', f: '#805850-1', d: '#8e6258', s: '#a87068!' }],
    order: four,
    legs: [{ x: 9, y: 14, len: 4, w: 1, m: 'f', foot: 'k', far: 1, g: 1 }, { x: 14, y: 14, len: 4, w: 1, m: 'f', foot: 'k', far: 1 }, { x: 6, y: 15, len: 4, w: 2, m: 'l', foot: 'k' }, { x: 15, y: 15, len: 4, w: 2, m: 'l', foot: 'k', g: 1 }],
    parts: {
      body: [4, 7, `
        ...bbbbbbb...
        .bbbbbbbbbbb.
        bbbbbbbbbbbbb
        bbbbbbbbbbbbb
        bbbbbbbbbbbbb
        bbbbbbbbbbbbb
        bbbbbbbbbbbbb
        .bbbbbbbbbbb.`],
      head: [1, 8, `
        ..dd.dd
        ..hddhd
        .hehhhh
        sshhhhh
        nshhhh.
        .hhhh..`],
      tail: [16, 7, `
        .d.
        d.d
        .dd`],
    },
    poses: { ...BEAST, idle: [{}, { head: [0, 1] }] },
  },
  {
    name: 'sheep',
    about: 'A sheep: a cloud of fleece with a dark face under it.',
    size: 20,
    mats: { w: '#e6e0d0', v: '#eee8da+1', h: '#4a4244+1', l: '#484042', f: '#363032-1', d: '#c4bcb0', e: '#f0e8d8!', k: '#241e22!' },
    alts: [{ w: '#d4ccb8', v: '#dcd4c2+1', d: '#aea48e' }, { w: '#6e645c', v: '#786e66+1', d: '#544c46', h: '#2e2828+1', l: '#302a2a' }],
    order: four,
    legs: [{ x: 8, y: 14, len: 4, w: 1, m: 'f', far: 1, g: 1 }, { x: 13, y: 14, len: 4, w: 1, m: 'f', far: 1 }, { x: 7, y: 15, len: 4, w: 1, m: 'l' }, { x: 15, y: 15, len: 4, w: 1, m: 'l', g: 1 }],
    parts: {
      body: [4, 5, `
        ....www.ww...
        ..wwwwwwwwww.
        .wwwwdwwwwwww
        wwwwwwwwdwwww
        wwdwwwwwwwwww
        wwwwwwdwwwwdw
        wwwwwwwwwwwww
        .wwdwwwwdwwww
        .wwwwwwwwwww.
        ..www.www.ww.`],
      head: [1, 6, `
        ..vvv.
        .vvvvv
        .hhhvh
        hehhh.
        hhhhh.
        hhhh..
        .hh...`],
      tail: [16, 8, `
        ww
        ww`],
    },
    poses: BEAST,
  },
  {
    name: 'cow',
    about: 'A cow: broad and square, patched, with a pink nose and an udder.',
    size: 20,
    mats: { b: '#e8e2d8', h: '#eee8de+1', p: '#38323a', l: '#dcd6cc+1', f: '#a8a098-1', s: '#e0a098', u: '#e8a8a0!', w: '#dcd0b0!', t: '#3a343c', k: '#3a3034!', e: EYE },
    alts: [{}, { b: '#96643c', h: '#9c6a42+1', p: '#6a4228', l: '#8a5a36+1', f: '#64401f-1', t: '#5a3a24', s: '#d8a898' }],
    order: four,
    legs: [{ x: 8, y: 13, len: 5, w: 1, m: 'f', foot: 'k', far: 1, g: 1 }, { x: 13, y: 13, len: 5, w: 1, m: 'f', foot: 'k', far: 1 }, { x: 6, y: 14, len: 5, w: 2, m: 'l', foot: 'k' }, { x: 15, y: 14, len: 5, w: 2, m: 'l', foot: 'k', g: 1 }],
    parts: {
      body: [5, 6, `
        bbbbbbbbbbbb
        bbbbpppbbbbb
        bbbpppppbbpp
        bbbpppppbbpp
        bbbbpppbbbbp
        bbbbbbbbbbbb
        bbbbbbbbbbbb
        .bbbbbbppbbb
        .bb..uuu.bbb`],
      head: [1, 4, `
        .w...w.
        .hhhhh.
        phhphhp
        .hehhh.
        .hhhhh.
        sshhhh.
        sssh...
        .ss....`],
      tail: [17, 7, `
        b
        b
        b
        b
        t
        t`],
    },
    poses: BEAST,
  },
  {
    name: 'slime',
    about: 'A slime: a wobbling drop of jelly with something undigested in it.',
    size: 20,
    alpha: 228,
    mats: { b: '#58c048:wet', c: '#9ae878!', d: '#3c9838!', e: EYE, w: '#e8ffd8!' },
    alts: [{ b: '#4a8ae0:wet', c: '#90c0ff!', d: '#3468b8!', w: '#e8f4ff!' }, { b: '#c04ad0:wet', c: '#f090f0!', d: '#8e34a0!', w: '#ffe8ff!' }],
    order: ['body'],
    parts: {
      body: [3, 8, `
        .....bbb......
        ...bbbbbbb....
        ..bwwbbbbbb...
        .bbwbbbbbbbb..
        .bbbbbbbbbbb..
        bbebbbebbddbb.
        bbebbbebbddbb.
        bbbbbbbbbbbbb.
        bbbdbbbbcbbbb.
        bbbbbbbbbbbbb.
        .bbbbbbbbbbb..`],
      flat: [2, 10, `
        .....bbbbb.....
        ...bbbbbbbbb...
        .bbwwbbbbbbbb..
        .bbbbbbbbbbbbb.
        bbbebbbebbddbbb
        bbbebbbebbddbbb
        bbbbbbbbbbbbbbb
        bbbdbbbbbcbbbbb
        .bbbbbbbbbbbbb.`],
      tall: [4, 5, `
        ....bbb....
        ...bbbbb...
        ..bwwbbbb..
        ..bwbbbbb..
        .bbbbbbbbb.
        .bbbbbbbbb.
        bbebbbebbbb
        bbebbbebddb
        bbbbbbbbddb
        bbbbbbbbbbb
        bbbdbbbcbbb
        bbbbbbbbbbb
        bbbbbbbbbbb
        .bbbbbbbbb.`],
    },
    times: { walk: 0.5 },
    poses: { idle: [{}, { swap: { body: 'flat' } }], walk: [{ swap: { body: 'flat' } }, {}, { swap: { body: 'tall' } }, {}], attack: [{ swap: { body: 'flat' } }, { swap: { body: 'tall' } }], hurt: [{ swap: { body: 'flat' } }] },
  },
  {
    name: 'wolf',
    about: 'A wolf: deep in the chest, high in the shoulder, its ruff up and its tail low.',
    size: 20,
    mats: { b: '#70707a', h: '#7a7a84+1', m: '#5a5a66', u: '#a4a4aa', t: '#5e5e6a', l: '#6c6c76+1', f: '#484852-1', e: '#f0d040!', n: EYE },
    order: four,
    legs: [{ x: 10, y: 12, len: 6, w: 1, m: 'f', far: 1, g: 1 }, { x: 13, y: 13, len: 5, w: 1, m: 'f', far: 1, bend: [0, 0, 1, 1, 0] }, { x: 7, y: 13, len: 6, w: 2, m: 'l' }, { x: 15, y: 14, len: 5, w: 1, m: 'l', g: 1, bend: [0, 1, 1, 1, 0] }],
    parts: {
      body: [6, 7, `
        .mmm.......
        mmmmmb.....
        mmmmbbbbbb.
        mmmbbbbbbbb
        mmmbbbbbbbb
        mmmbbbbbbbb
        .mmuuubbbbb
        .uu.....bbb`],
      head: [1, 5, `
        ...h.h..
        ...hhhm.
        ..hehhmm
        nhhhhhmm
        .uuhhmm.
        ....um..`],
      tail: [15, 9, `
        .tt.
        ..tt
        ..tt
        ..tt
        ...t`],
    },
    poses: BEAST,
  },
  {
    name: 'boar',
    about: 'A boar: all shoulder, bristled down its back, tusks up from its jaw.',
    size: 20,
    mats: { b: '#70503a', h: '#7c5a42+1', s: '#46322a', l: '#644632+1', f: '#46322a-1', w: '#f4eedc!', n: '#a87868!', e: EYE, k: '#2a1e1c!', t: '#46322a' },
    order: four,
    legs: [{ x: 9, y: 14, len: 4, w: 1, m: 'f', foot: 'k', far: 1, g: 1 }, { x: 14, y: 14, len: 4, w: 1, m: 'f', foot: 'k', far: 1 }, { x: 7, y: 15, len: 4, w: 2, m: 'l', foot: 'k' }, { x: 15, y: 15, len: 4, w: 1, m: 'l', foot: 'k', g: 1 }],
    parts: {
      body: [4, 5, `
        ...s.s.s.....
        ..ssssssss...
        .ssssssssbs..
        bbbbssbbbbbb.
        bbbbbbbbbbbbb
        bbbbbbbbbbbbb
        bbbbbbbbbbbbb
        bbbbbbbbbbbbb
        .bbbbbbbbbbbb
        ..bbbbb.bbbb.`],
      head: [1, 8, `
        ...s.h.
        ..hhhhh
        .hhehhh
        hhhhhhh
        nhhhhhh
        nwhwhh.
        ..hh...`],
      tail: [16, 9, `
        .t
        .t
        .t`],
    },
    poses: BEAST,
  },
  {
    name: 'deer',
    about: 'A deer: fine in the leg, its neck up, a crown of antlers and a white tail.',
    size: 22,
    mats: { b: '#aa764c', h: '#b07c52+1', a: '#dcc498!', u: '#e0c8a4', w: '#f4eee0!', l: '#9c6a44+1', f: '#744e34-1', k: '#3a2a26!', e: EYE, n: EYE, s: '#c89a70!' },
    order: four,
    legs: [{ x: 10, y: 13, len: 7, w: 1, m: 'f', foot: 'k', far: 1, g: 1 }, { x: 14, y: 13, len: 7, w: 1, m: 'f', foot: 'k', far: 1, bend: [0, 0, 1, 1, 1, 0, 0] }, { x: 8, y: 14, len: 7, w: 1, m: 'l', foot: 'k' }, { x: 16, y: 14, len: 7, w: 1, m: 'l', foot: 'k', g: 1, bend: [0, 0, 1, 1, 1, 0, 0] }],
    parts: {
      body: [6, 8, `
        bb..........
        bbb.........
        bbbbbbbbbbb.
        .bbbsbbsbbbb
        .bbbbbsbbbbb
        .bbbbbbbbbbb
        .ubuuuubbbb.
        .bb.....bbb.`],
      head: [1, 1, `
        .a.a..a.
        .aaa.aa.
        ...a.a..
        ...aaa..
        ..hhhhh.
        .hehhh..
        nhhhhh..
        .uuhhh..
        ....hhh.`],
      tail: [16, 9, `
        .w
        ww
        w.`],
    },
    poses: BEAST,
  },
  {
    name: 'rabbit',
    about: 'A rabbit: ears up, haunch round, a puff of a tail.',
    size: 16,
    mats: { b: '#c0ae94', h: '#c8b69c+1', r: '#b8a68c+1', i: '#e0a8a0!', w: '#fbf8f2!', f: '#8e7e6a-1', e: EYE, n: '#d08888!' },
    order: ['body', 'leg', 'head'],
    parts: {
      body: [4, 8, `
        ...bbbb..
        .bbbbbbb.
        bbbbbbbbb
        bbbbbbbww
        bbbbbbbww
        .bbbbbbb.`],
      leg: [3, 11, `
        .....rrr.
        .f..rrrr.
        .f..rrr..
        rr.rrrr..`],
      legHop: [2, 11, `
        .......rr..
        ..r...rrrr.
        rr......rrr`],
      head: [2, 3, `
        .h.h..
        .h.hh.
        .i.ih.
        .hhhh.
        hehhhh
        nhhhhh
        .hhhh.`],
    },
    poses: { idle: [{}, { head: [0, 1] }], walk: [{}, { all: [0, -2], swap: { leg: 'legHop' } }, { all: [0, -3], swap: { leg: 'legHop' } }, { all: [0, -1] }], attack: [{ head: [1, 0] }, { head: [-1, 1] }], hurt: [{ head: [1, 1] }] },
  },
  {
    name: 'chicken',
    about: 'A hen: breast out, comb up, scratching about on yellow feet.',
    size: 16,
    mats: { b: '#ece6da', h: '#f4eee4+1', g: '#d2cabc+1', c: '#d83a34!', y: '#e8a828!', e: EYE, t: '#dcd4c6' },
    order: ['far', 'tail', 'body', 'near', 'wing', 'head'],
    legs: [{ x: 8, y: 12, len: 3, m: 'y', foot: 'y', toe: 1, far: 1, g: 1 }, { x: 6, y: 12, len: 3, m: 'y', foot: 'y', toe: 1 }],
    parts: {
      body: [3, 6, `
        bb.......
        bbbbbbbb.
        bbbbbbbbb
        bbbbbbbb.
        .bbbbbbb.
        ..bbbbb..`],
      wing: [6, 8, `
        ggggg
        .ggg.`],
      wingUp: [6, 5, `
        ..ggg
        .gggg
        gggg.
        .gg..`],
      head: [1, 2, `
        ..cc..
        .chhh.
        .ehhh.
        yhhhh.
        .chhh.`],
      tail: [11, 4, `
        .tt
        ttt
        tt.
        t..`],
    },
    poses: { idle: [{}, { head: [-1, 1] }], walk: [{ step: 0 }, { step: 1, head: [-1, 0] }, { step: 2 }, { step: 3, head: [1, 0] }], attack: [{ head: [1, -1], swap: { wing: 'wingUp' } }, { head: [-1, 2] }], hurt: [{ swap: { wing: 'wingUp' }, head: [1, 0] }] },
  },
];
