// The far lands' beasts and birds.
import { BEAST } from './kit.mjs';
import beasts from './beasts.mjs';

export const file = 'farbeasts';
export const key = 'FAR_BEASTS';
export const about = 'The beasts and birds of the far lands.';

const EYE = '#1c1622!';
const of = (n) => beasts.find((b) => b.name === n);
const like = (n, o) => {
  const b = of(n);
  return { ...b, alts: undefined, ...o, mats: { ...b.mats, ...o.mats }, parts: { ...b.parts, ...o.parts } };
};
const four = ['far', 'tail', 'body', 'near', 'head'];
// A bird on its feet: pecking, walking (its head going before it), wings
// up in alarm.
const BIRD = {
  idle: [{}, { head: [0, 1] }],
  walk: [{ step: 0 }, { step: 1, head: [-1, 0] }, { step: 2 }, { step: 3, head: [1, 0] }],
  attack: [{ head: [1, -1], swap: { wing: 'wingUp' } }, { head: [-1, 2] }],
  hurt: [{ head: [1, 0], swap: { wing: 'wingUp' } }],
};
// A moth's wings, beating: up, level, down, level.
const FLIT = {
  idle: [{ swap: { wings: 'up' } }, {}, { swap: { wings: 'down' }, body: [0, -1], wings: [0, -1] }, {}],
  walk: [{ swap: { wings: 'up' } }, {}, { swap: { wings: 'down' }, body: [0, -1], wings: [0, -1] }, {}],
};
const FLITS = { idle: 0.5, walk: 0.34 };

export default [
  {
    ...like('cow', {
      name: 'white_bull',
      about: 'A white bull of the Velari: humped and broad, short-horned, a garland on it.',
      size: 22,
      mats: { b: '#ece6d8', h: '#f0eade+1', p: '#ece6d8', l: '#e0dacc+1', f: '#aaa294-1', s: '#c89c94', w: '#d8c08a!', t: '#8a8070', g: '#5a9a4a!', r: '#d8504a!', k: '#4a4044!' },
      alts: [{ b: '#d8ccb4', p: '#d8ccb4', h: '#ddd2bc+1', l: '#ccc0a8+1', f: '#988c74-1' }, { b: '#f2eee6', p: '#f2eee6', h: '#f4f0e8+1', l: '#e8e4dc+1', f: '#b0aaa0-1' }],
    }),
    legs: [{ x: 9, y: 15, len: 5, w: 2, m: 'f', foot: 'k', far: 1, g: 1 }, { x: 14, y: 15, len: 5, w: 2, m: 'f', foot: 'k', far: 1 }, { x: 7, y: 16, len: 5, w: 2, m: 'l', foot: 'k' }, { x: 17, y: 16, len: 5, w: 2, m: 'l', foot: 'k', g: 1 }],
    parts: {
      body: [5, 6, `
        ..bbbb........
        .bbbbbbb......
        bbbbbbbbbbbbb.
        gbbbbbbbbbbbbb
        rgbbbbbbbbbbbb
        bgrbbbbbbbbbbb
        bbbgbbbbbbbbbb
        bbbbbbbbbbbbbb
        bbbbbbbbbbbbbb
        .bbbbbbbbbbbbb
        ..bbbb...bbbb.`],
      head: [1, 5, `
        w....w.
        ww..ww.
        .hhhhh.
        hhhhhhh
        .hehhhh
        .hhhhhh
        sshhhh.
        sshhh..
        .ss....`],
      tail: [18, 9, `
        .b
        .b
        .b
        .b
        .t
        .t
        .t`],
    },
    order: four,
  },
  {
    ...like('deer', {
      name: 'reindeer',
      about: 'A reindeer: thick-coated, its throat pale, its antlers sweeping back.',
      size: 24,
      mats: { b: '#8a6c50', h: '#927458+1', a: '#d8c8a8!', u: '#d8d0c2', v: '#dcd4c6+1', w: '#efe9dc!', l: '#7a5e46+1', f: '#584234-1', s: '#8a6c50', n: '#2a1a14!' },
      alts: [{ b: '#76583e', s: '#76583e', h: '#7e6046+1', l: '#684e38+1', f: '#4a3628-1' }, { b: '#9c8266', s: '#9c8266', h: '#a48a6e+1', l: '#8c745a+1', f: '#665240-1' }],
    }),
    legs: [{ x: 11, y: 16, len: 6, w: 1, m: 'f', foot: 'k', far: 1, g: 1 }, { x: 16, y: 16, len: 6, w: 1, m: 'f', foot: 'k', far: 1 }, { x: 9, y: 17, len: 6, w: 2, m: 'l', foot: 'k' }, { x: 17, y: 17, len: 6, w: 2, m: 'l', foot: 'k', g: 1 }],
    parts: {
      body: [6, 10, `
        .bb..........
        bbbbbbbbbbb..
        bbbbbbbbbbbb.
        vbbbbbbbbbbbb
        vvbbbbbbbbbbb
        vvbbbbbbbbbbb
        .vubbbbbbbbbb
        ..uuuubb.bbb.`],
      head: [1, 1, `
        ..a...a.a...
        ..aa...aa...
        .a.a.a.aa...
        .aaa.aaa....
        ...aaa......
        ....a.......
        ..hhhhh.....
        .hehhhh.....
        hhhhhhhh....
        nhhhvvvh....
        .hh.vvvv....
        ....vvv.....`],
      tail: [18, 10, `
        w.
        ww
        w.`],
    },
    poses: BEAST,
    order: four,
  },
  like('wolf', {
    name: 'frost_wolf',
    about: 'A frost wolf: white and grey, blue in the eye, rime on its ruff.',
    mats: { b: '#c2ccd8', h: '#ccd6e0+1', m: '#dfe8f0', u: '#eef4f8', t: '#d4dee8', l: '#bcc6d4+1', f: '#7e8aa0-1', e: '#40c0ff!', n: '#3a4458!' },
  }),
  like('wolf', {
    name: 'coyote',
    about: 'A coyote: lean and sandy, big in the ear, its tail tipped black.',
    mats: { b: '#b2946a', h: '#ba9c72+1', m: '#a08058', u: '#e0d0b0', t: '#937650', l: '#a4865e+1', f: '#6e583e-1', e: '#e8b040!', k: '#4a3a2c' },
    parts: {
      body: [6, 8, `
        .mm........
        mmmmbbb....
        mmmmbbbbbbb
        mmbbbbbbbbb
        umbbbbbbbbb
        .uuuuu.bbbb
        ........bb.`],
      head: [1, 4, `
        ...h..h.
        ...hh.hh
        ...hhhhh
        ..hehhhh
        nhhhhhhm
        .uuhhmm.
        ....um..`],
      tail: [16, 9, `
        t..
        tt.
        .tt
        .tt
        .kk
        ..k`],
    },
  }),
  {
    name: 'tiger',
    about: 'A tiger: gold and striped, low and heavy, as big as a pony.',
    size: 28,
    mats: { b: '#dc8a34', h: '#e2943e+1', k: '#2a1a16', u: '#f2e6cc', w: '#f8f0dc+1', l: '#d28230+1', f: '#94581f-1', e: '#f0e060!', n: '#b05048!', q: '#2a1a16!', t: '#d6842f' },
    order: four,
    legs: [{ x: 11, y: 20, len: 6, w: 2, m: 'f', foot: 'u', far: 1, g: 1 }, { x: 18, y: 20, len: 6, w: 2, m: 'f', foot: 'u', far: 1 }, { x: 8, y: 21, len: 6, w: 3, m: 'l', foot: 'w', toe: 1 }, { x: 20, y: 21, len: 6, w: 3, m: 'l', foot: 'w', toe: 1, g: 1 }],
    parts: {
      body: [7, 11, `
        .bbb............
        bbbbbbqbb.qbbb..
        bqbbbqbbbqbbqbb.
        bqbbbqbbbqbbqbbb
        bbqbbbqbbbqbbqbb
        bbqbbbqbbbqbbqbb
        bbbqbbbqbbbqbbqb
        bbbbbbbbbbbbbbbb
        uubbbbbbbbbbbbbb
        .uuuuuuuubbbbbbb
        ..uuuuuuu.bbbbb.`],
      head: [1, 9, `
        ..hh...hh
        ..hhhhhhh
        .hhqhqhhh
        .hehhhhqh
        hqhhhhqhh
        nwwhhhhqh
        wwwwhhhh.
        .wwqwhhh.
        ..wwwww..`],
      tail: [21, 6, `
        ...tt.
        ..q..t
        .....q
        .....t
        ....q.
        ...tt.
        .ttt..
        tt....`],
    },
    poses: BEAST,
  },
  {
    name: 'crane',
    about: 'A red-crowned crane, stepping high.',
    size: 24,
    mats: { b: '#eeeae2', k: '#2a2830+1', r: '#d83434!', n: '#2a2830', h: '#f2eee6+1', y: '#b8a868!', l: '#4a4650!', e: EYE },
    order: ['far', 'body', 'near', 'wing', 'head'],
    legs: [{ x: 13, y: 14, len: 9, m: 'l', foot: 'l', toe: 1, far: 1, g: 1 }, { x: 11, y: 14, len: 9, m: 'l', foot: 'l', toe: 1 }],
    parts: {
      body: [7, 8, `
        ..bbbbb.....
        .bbbbbbbbb..
        bbbbbbbbbbb.
        .bbbbbbbbbb.
        ..bbbbbbb...
        ....bbb.....`],
      wing: [14, 9, `
        kk..
        kkkk
        .kkk
        ..kk`],
      wingUp: [9, 3, `
        .......kk
        ....bbkkk
        ..bbbbkk.
        .bbbbkk..
        bbbbb....`],
      head: [1, 1, `
        ....rr..
        ...hhhh.
        yyyehhn.
        .....nn.
        .....nn.
        .....nn.
        .....nn.
        .....hh.
        ......hh`],
    },
    poses: { ...BIRD, idle: [{}, { head: [0, 0], wing: [0, 1] }], attack: [{ swap: { wing: 'wingUp' } }, { head: [-0, 2], swap: { wing: 'wingUp' } }] },
  },
  {
    name: 'rattlesnake',
    about: 'A rattlesnake, coiled, diamonds down its back, its rattle up.',
    size: 18,
    mats: { b: '#ac9060:scales', c: '#a08454+1', d: '#5e4028!', h: '#b89c6a+2', r: '#e6dcc0!', t: '#d83a3a!', e: EYE, u: '#dccca0' },
    order: ['rattle', 'coil', 'neck', 'head'],
    parts: {
      coil: [3, 10, `
        ...ccccccc...
        ..cdccdccdc..
        .bbbbbbbbbbb.
        bbdbbdbbdbbbb
        bdddbdddbddbb
        .bdbbbdbbdbb.
        ..uuuuuuuuu..`],
      coil2: [2, 12, `
        ...cccc...cccc
        .cdccdcc.ccdcc
        bbbddbbbbbdbbb
        bdbbbdbbdbbbdb
        .uuu..uuuu.uu.`],
      neck: [4, 7, `
        cc.
        ccc
        .cc
        .cc`],
      head: [1, 5, `
        .hhh.
        hehhh
        hhhhh
        .uuh.`],
      headBite: [0, 5, `
        ..hhh.
        .hehhh
        tuhhhh
        ..uhh.
        ...u..`],
      rattle: [14, 5, `
        r.
        rr
        r.
        rr
        .c
        .c`],
    },
    poses: {
      idle: [{}, { head: [0, -1], rattle: [1, 0] }],
      walk: [{ swap: { coil: 'coil2' }, head: [0, 4], neck: [0, 4], rattle: [0, 3] }, { swap: { coil: 'coil2' }, coil: [1, 0], head: [-1, 4], neck: [0, 4], rattle: [1, 3] }],
      attack: [{ head: [2, -1], neck: [1, 0], rattle: [1, 0] }, { swap: { head: 'headBite' }, head: [0, 1], neck: [-1, 1] }],
      hurt: [{ head: [1, 2] }],
    },
  },
  {
    name: 'bone_crab',
    about: 'A bone crab: a crab grown a back of old bone, pale and pitted.',
    size: 20,
    mats: { b: '#e0d4b8', d: '#a89878!', c: '#cc7a56+1', l: '#b0644a-1', e: EYE, w: '#f4ecd6!', s: '#cc7a56!' },
    order: ['legs', 'body', 'clawL', 'clawR'],
    parts: {
      body: [4, 7, `
        ...e.....e..
        ...s.....s..
        ..bbbbbbbbb.
        .bbwbbbwbbbb
        bbbdbbbbbdbb
        bbbbbdbbbbbb
        bbdbbbbbdbbb
        .bbbbbbbbbb.
        ..ssssssss..`],
      legs: [2, 13, `
        ..l.l....l.l..
        .l.l......l.l.
        l..l......l..l
        l.l........l.l`],
      legs2: [2, 13, `
        ..l.l....l.l..
        ..ll......ll..
        .l..l....l..l.
        .l.l......l.l.`],
      clawL: [1, 5, `
        c.c.
        ccc.
        ccc.
        .ccc`],
      clawR: [15, 5, `
        .c.c
        .ccc
        .ccc
        ccc.`],
    },
    poses: {
      idle: [{}, { clawL: [0, 1], clawR: [0, 1] }],
      walk: [{}, { all: [0, -1], swap: { legs: 'legs2' }, legs: [0, 1] }, { clawR: [0, 1] }, { all: [0, -1], swap: { legs: 'legs2' }, legs: [0, 1], clawL: [0, 1] }],
      attack: [{ clawL: [1, -2], clawR: [-1, -2] }, { clawL: [0, 3], clawR: [0, 3] }],
      hurt: [{ all: [0, 1], legs: [0, -1], swap: { legs: 'legs2' } }],
    },
  },
  {
    name: 'gull',
    about: 'A gull, standing about with its head cocked.',
    size: 18,
    mats: { b: '#efeae2', h: '#f4f0e8+1', g: '#a0a6b0+1', k: '#34323c+1', y: '#e8b030!', l: '#e09a50!', e: EYE },
    order: ['far', 'body', 'near', 'wing', 'head'],
    legs: [{ x: 9, y: 13, len: 4, m: 'l', foot: 'l', toe: 1, far: 1, g: 1 }, { x: 7, y: 13, len: 4, m: 'l', foot: 'l', toe: 1 }],
    parts: {
      body: [3, 7, `
        .bbb.......
        .bbbbbbb...
        bbbbbbbbbb.
        bbbbbbbbbb.
        .bbbbbbbb..
        ..bbbbb....`],
      wing: [7, 8, `
        ggggg...
        gggggggk
        .gggggkk
        ...ggg..`],
      wingUp: [6, 2, `
        .......kk
        .....ggk.
        ...gggg..
        ..gggg...
        .gggg....
        .ggg.....`],
      head: [1, 3, `
        ..hhh.
        .hhhhh
        yhehhh
        yyhhhh
        ..hhh.`],
    },
    poses: BIRD,
  },
  {
    name: 'flamingo',
    about: 'A flamingo: pink, all neck and knees.',
    size: 24,
    mats: { b: '#ee90a6', h: '#f29cb0+1', w: '#e87c94+1', k: '#2e2028!', l: '#e06c80!', y: '#f4e4d0!', e: EYE },
    order: ['far', 'body', 'near', 'wing', 'head'],
    legs: [{ x: 13, y: 13, len: 10, m: 'l', foot: 'l', toe: 1, far: 1, g: 1 }, { x: 11, y: 13, len: 10, m: 'l', foot: 'l', toe: 1 }],
    parts: {
      body: [7, 7, `
        ...bbbb....
        ..bbbbbbb..
        .bbbbbbbbb.
        bbbbbbbbbb.
        .bbbbbbbb..
        ..bbbbb....`],
      wing: [10, 8, `
        wwwww..
        wwwwwww
        .wwwwkk
        ..www..`],
      wingUp: [10, 3, `
        ......kk
        ....wwk.
        ..wwww..
        .wwww...
        www.....`],
      head: [2, 1, `
        ..hhh..
        .hhehh.
        kyh.hh.
        k....hh
        .....hh
        ....hh.
        ...hh..
        ...hh..
        ...hhh.
        ....hhh`],
      headDown: [2, 8, `
        ...hhh
        ..hhhh
        ..hh..
        ..hh..
        .hhh..
        hhehh.
        yhhhh.
        kk....`],
    },
    poses: { idle: [{}, { swap: { head: 'headDown' } }], walk: BIRD.walk, attack: [{ swap: { wing: 'wingUp' } }, { swap: { wing: 'wingUp', head: 'headDown' } }], hurt: [{ swap: { wing: 'wingUp' }, head: [1, 0] }] },
    times: { idle: 4 },
  },
  {
    name: 'brine_scorpion',
    about: 'A brine scorpion: pale as the salt it hides in, its sting raised.',
    size: 20,
    mats: { b: '#d6c8b0', c: '#dccfb8+1', t: '#cebfa6+1', l: '#9c8c72-1', s: '#c8483a!', e: EYE },
    order: ['legs', 'tail', 'body', 'claw'],
    parts: {
      body: [5, 12, `
        .bbbbbbbb.
        bebbbbbbbb
        bbbbbbbbbb
        .bbbbbbbb.`],
      legs: [5, 15, `
        .l.l.l.l..
        l.l.l.l...
        l.l.l.l...`],
      legs2: [5, 15, `
        .l.l.l.l..
        .l.l.l.l..
        l.l.l.l...`],
      claw: [1, 9, `
        cc.c..
        ccc...
        .ccc..
        ...cc.
        ....cc`],
      tail: [11, 4, `
        .tt...
        stttt.
        s..ttt
        ....tt
        .....t
        ....tt
        ....tt
        ...tt.
        ..tt..`],
      tailHit: [3, 4, `
        ...ttttt....
        ..tttttttt..
        .tt.....ttt.
        .s.......ttt
        s.........tt
        ..........tt
        ..........tt
        .........tt.`],
    },
    poses: {
      idle: [{}, { claw: [0, 1], tail: [0, 0] }],
      walk: [{}, { swap: { legs: 'legs2' }, tail: [0, 1] }, { claw: [0, 1] }, { swap: { legs: 'legs2' } }],
      attack: [{ tail: [1, -1], claw: [1, 0] }, { swap: { tail: 'tailHit' }, claw: [0, 1] }],
      hurt: [{ tail: [0, 1], claw: [1, 1] }],
    },
  },
  ...[
    { name: 'lantern_moth', about: 'A lantern moth: the size of a hand, its wings lit like paper lamps.', mats: { b: '#7a5636+1', w: '#eeb044', g: '#fff0a8!', d: '#b87a2c!', a: '#6a4a2a!' } },
    { name: 'cave_moth', about: 'A cave moth: a lantern moth gone strange in the dark, eyes on its wings.', mats: { b: '#523020+1', w: '#d88428', g: '#1c1622!', d: '#ffe060!', a: '#4a2a1a!' } },
  ].map((m) => ({
    ...m,
    size: 20,
    air: true,
    order: ['wings', 'body'],
    parts: {
      body: [8, 5, `
        a...a
        .a.a.
        .bbb.
        .bbb.
        .bbb.
        .bbb.
        ..b..`],
      wings: [2, 6, `
        .wwww.....wwww.
        wwwwwww.wwwwwww
        wwdgdwwwwwdgdww
        wwwdwwwwwwwdwww
        .wwwwww.wwwwww.
        ..www.....www..
        ..ww.......ww..`],
      up: [3, 3, `
        ww.........ww
        wwww.....wwww
        wdgww...wwgdw
        wwdwwwwwwwdww
        .wwwwwwwwwww.
        ...www.www...
        ...ww...ww...`],
      down: [3, 8, `
        ...www.www...
        .wwwwwwwwwww.
        wwwdwwwwwdwww
        wwdgww.wwgdww
        .wwww...wwww.
        ..ww.....ww..`],
    },
    poses: FLIT,
    times: FLITS,
  })),
  {
    name: 'badger',
    about: 'A badger: low and grey, its face striped, claws for digging.',
    size: 20,
    mats: { b: '#76746e:fur', h: '#e8e4da+1', k: '#26222a!', l: '#3a363c+1', f: '#26242c-1', n: EYE, e: '#f0ece0!', c: '#d8d0bc!' },
    order: four,
    legs: [{ x: 8, y: 15, len: 3, w: 1, m: 'f', far: 1, g: 1 }, { x: 14, y: 15, len: 3, w: 1, m: 'f', far: 1 }, { x: 6, y: 15, len: 4, w: 2, m: 'l', foot: 'l', toe: 1 }, { x: 15, y: 15, len: 4, w: 2, m: 'l', g: 1 }],
    parts: {
      body: [4, 9, `
        ....bbbbbbb..
        ..bbbbbbbbbbb
        .bbbbbbbbbbbb
        bbbbbbbbbbbbb
        bbbbbbbbbbbbb
        bbbbbbbbbbbbb
        .bbbbbbbbbbb.`],
      head: [1, 10, `
        ...hkkh.
        ..hhhhh.
        .hkkkkkk
        nkkekkhh
        .hhhhhh.
        ..hhh...`],
      tail: [16, 10, `
        .b.
        .bb
        ..b`],
    },
    poses: BEAST,
  },
  like('rabbit', {
    name: 'white_hare',
    about: 'A white hare of the Wyrd Isle, long in the ear (one of them is a witch).',
    size: 18,
    mats: { b: '#eeeae2', h: '#f4f0ea+1', r: '#e8e4dc+1', i: '#e8b8b8!', w: '#ffffff!', f: '#b8b2b0-1', e: '#d03a4a!', n: '#e0a0a0!' },
    parts: {
      body: [4, 10, `
        ...bbbbb...
        .bbbbbbbbb.
        bbbbbbbbbbb
        bbbbbbbbbww
        bbbbbbbbbww
        .bbbbbbbbb.`],
      leg: [3, 13, `
        ......rrrr.
        .f...rrrrr.
        .f...rrrr..
        rr..rrrrr..`],
      legHop: [2, 13, `
        .........rr.
        ..rr...rrrrr
        rr.......rrr`],
      head: [2, 2, `
        .h..h.
        .h..hh
        .i.hih
        .i.ih.
        .i.ih.
        .hhhh.
        hehhhh
        nhhhhh
        .hhhh.`],
    },
  }),
  {
    name: 'raven',
    about: 'A raven: black with a blue sheen, a heavy beak, ragged at the throat.',
    size: 18,
    mats: { b: '#33324a', h: '#3a3954+1', w: '#40406a+1', k: '#23222e', y: '#4e4c58!', l: '#46444e!', e: '#e8e8ff!' },
    order: ['far', 'tail', 'body', 'near', 'wing', 'head'],
    legs: [{ x: 9, y: 13, len: 4, m: 'l', foot: 'l', toe: 1, far: 1, g: 1 }, { x: 7, y: 13, len: 4, m: 'l', foot: 'l', toe: 1 }],
    parts: {
      body: [3, 7, `
        .bbbb.....
        .bbbbbbb..
        bbbbbbbbb.
        bbbbbbbbbb
        .bbbbbbbb.
        ..bbbbb...`],
      wing: [7, 8, `
        wwwww..
        wwwwwww
        .wwwwww
        ...wwww`],
      wingUp: [6, 2, `
        ......w.w
        ....wwww.
        ..wwwwww.
        .wwwww...
        wwwww....
        .www.....`],
      head: [1, 4, `
        ..hhh.
        .hhhhh
        yyehhh
        .yhhhh
        ..h.h.`],
      tail: [12, 10, `
        kk..
        kkkk
        .kkk`],
    },
    poses: BIRD,
  },
  {
    name: 'grave_raven',
    about: 'A grave raven: a raven, but bigger and ragged, on the wing, red in the eye.',
    size: 24,
    air: true,
    mats: { b: '#282838', h: '#2e2e42+1', w: '#36365a+1', x: '#22222e-1', y: '#56545e!', e: '#ff3838!', k: '#1e1e28', l: '#46444e!' },
    order: ['wingF', 'tail', 'body', 'wing', 'head'],
    parts: {
      body: [6, 11, `
        ..bbbbb...
        bbbbbbbbb.
        bbbbbbbbbb
        .bbbbbbbb.
        ..lbbbb...
        ..l.l.....`],
      head: [2, 9, `
        ...hhh.
        ..hhhhh
        .yehhhh
        yyyhhhh
        ..h.hh.`],
      tail: [14, 13, `
        kkk...
        kkkkk.
        .kkkkk
        ..k.kk`],
      wing: [8, 2, `
        ........w.w
        .....ww.www
        ...w.wwwww.
        ..wwwwwwww.
        ..wwwwwww..
        .wwwwwww...
        .wwwwww....
        wwwwww.....
        .wwwww.....
        ..www......`],
      wingF: [5, 3, `
        x.....
        xx....
        xxx...
        .xxx..
        .xxxx.
        ..xxxx
        ..xxxx
        ...xxx`],
      mid: [9, 9, `
        ..wwwwwww..
        wwwwwwwwwww
        .wwwwwwwwww
        ..www.ww.w.`],
      midF: [8, 9, `
        xxxxx
        xxxxxx`],
      low: [8, 12, `
        .wwwww....
        wwwwwww...
        .wwwwwww..
        ..wwwwwww.
        ...www.www
        ....w...w.`],
    },
    poses: {
      idle: [{}, { swap: { wing: 'mid', wingF: 'midF' } }, { swap: { wing: 'low', wingF: 'midF' }, all: [0, -1] }, { swap: { wing: 'mid', wingF: 'midF' } }],
      walk: [{}, { swap: { wing: 'mid', wingF: 'midF' } }, { swap: { wing: 'low', wingF: 'midF' }, all: [0, -1] }, { swap: { wing: 'mid', wingF: 'midF' } }],
      attack: [{ head: [1, -1] }, { head: [-1, 2], swap: { wing: 'low', wingF: 'midF' } }],
      hurt: [{ swap: { wing: 'low', wingF: 'midF' }, head: [1, 1] }],
    },
    times: { idle: 0.6, walk: 0.44 },
  },
  {
    name: 'puffin',
    about: 'A puffin: black behind and white before, its beak in stripes.',
    size: 16,
    mats: { b: '#33323e', w: '#f0ece4+1', k: '#33323e+1', f: '#eeeae2+1', o: '#e8702a!', y: '#f0c040!', g: '#5a6474!', e: EYE, v: '#3e3d4a+2' },
    order: ['far', 'body', 'near', 'wing', 'head'],
    legs: [{ x: 9, y: 12, len: 3, m: 'o', foot: 'o', toe: 1, far: 1, g: 1 }, { x: 6, y: 12, len: 3, m: 'o', foot: 'o', toe: 1 }],
    parts: {
      body: [4, 6, `
        ..bbbb..
        wwwbbbb.
        wwwwbbbb
        wwwwbbbb
        wwwwbbbb
        wwwwbbb.
        .wwwbb..`],
      wing: [8, 7, `
        vv.
        vvv
        vvv
        .vv
        ..v`],
      wingUp: [8, 4, `
        ..vv
        .vvv
        vvv.
        vv..`],
      head: [1, 2, `
        ...kkk.
        ..kkkkk
        yoffekk
        oyogfkk
        ..offk.`],
    },
    poses: BIRD,
  },
  {
    name: 'seal',
    about: 'A grey seal: sleek and spotted, whiskered, humping itself along.',
    size: 20,
    mats: { b: '#838a94:wet', h: '#8d949e+1', d: '#646b76!', p: '#747b86+2', e: EYE, n: '#2a2830!', w: '#e8e6e0!', t: '#747b86' },
    order: ['tail', 'body', 'flip', 'head'],
    parts: {
      body: [3, 11, `
        .bbb..........
        bbbbbbbbb.....
        bbbdbbbbbbbb..
        bbbbbbdbbbbbb.
        bbbbbbbbbdbbbb
        bbbbdbbbbbbbbb
        .bbbbbbbbbbbb.`],
      hump: [3, 10, `
        ......bbbb...
        .bbb.bbbbbbb.
        bbbbbbbdbbbbb
        bbbdbbbbbbdbb
        bbbbbbdbbbbbb
        bbbbbbbbbbbbb
        bbbbbbbbbbbbb
        .bbbb...bbbbb`],
      head: [1, 7, `
        ..hhh.
        .hhhhh
        hhehhh
        nhhhhh
        hwhhhh
        .hhhh.`],
      flip: [6, 15, `
        .ppp
        ppp.
        pp..`],
      tail: [15, 14, `
        ...t
        .ttt
        tttt
        ..tt`],
    },
    poses: {
      idle: [{}, { head: [0, -1], tail: [0, -1] }],
      walk: [{}, { swap: { body: 'hump' }, tail: [-1, 0], flip: [-1, 0] }, { head: [0, 1] }, { swap: { body: 'hump' }, tail: [-1, 0] }],
      attack: [{ head: [1, -1] }, { head: [-1, 1], tail: [0, -2] }],
      hurt: [{ head: [1, 1], tail: [0, -1] }],
    },
  },
  {
    name: 'tunneler',
    about: 'A tunneler: a blind digger, bald and pink, all shoulders and spade-claws.',
    size: 22,
    mats: { b: '#b48878', h: '#c09484+1', d: '#8e6658!', l: '#a87c6c+1', f: '#7e5a50-1', c: '#e8e0cc!', n: '#eca8a8!', t: '#a07466', m: '#6a3a3c!' },
    order: ['farm', 'tail', 'body', 'arm', 'head', 'hind'],
    parts: {
      body: [5, 6, `
        ...bbbbbb.....
        ..bbbbbbbbb...
        .bbbdbbdbbbbb.
        bbbbdbbdbbdbbb
        bbbbdbbdbbdbbb
        bbbbbbbbbbdbbb
        bbbbbbbbbbbbbb
        bbbbbbbbbbbbbb
        bbbbbbbbbbbbbb
        .bbbbbbbbbbbb.
        ..bbbb..bbbb..`],
      head: [1, 9, `
        ..n.hhhh
        .nhhhhhh
        nnhhhhhh
        nnhhhhhh
        .nmmmhh.
        ..n.hh..`],
      arm: [4, 14, `
        ...lll
        ..llll
        .llll.
        lllll.
        c.c.c.
        c.c.c.`],
      farm: [9, 15, `
        fff
        fff
        fff
        c.c
        c.c`],
      hind: [14, 16, `
        .lll
        llll
        lll.
        c.c.`],
      tail: [18, 12, `
        .t
        .t
        tt
        t.`],
    },
    poses: {
      idle: [{}, { head: [0, 1] }],
      walk: [{ arm: [-1, 0], farm: [1, 0] }, { arm: [0, -1], bob: 0, head: [0, 1] }, { arm: [1, 0], farm: [-1, 0], hind: [1, 0] }, { farm: [0, -1], hind: [0, 0] }],
      attack: [{ arm: [1, -5], head: [1, -1] }, { arm: [-2, 0], head: [-1, 1] }],
      hurt: [{ head: [1, 1], body: [0, 1] }],
    },
  },
];
