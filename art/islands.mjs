// The islands' own: ash, bog, reef and briar.
import beasts from './beasts.mjs';
import far from './farbeasts.mjs';

export const file = 'island_mobs';
export const key = 'ISLAND_MOBS';
export const about = 'The islands\' creatures, of ash and bog and reef, and their masters\' small helpers.';

const EYE = '#1c1622!';
const wolf = beasts.find((b) => b.name === 'wolf');
const crab = far.find((b) => b.name === 'bone_crab');
const PULSE = (a) => ({ idle: [{}, { swap: a }], walk: [{}, { swap: a }] });

const slug = (name, about, size, o) => ({
  name,
  about,
  size,
  mats: { b: '#4a3834:stone', c: '#5a4640:stone+1', o: '#ff8030!', y: '#ffd060!', r: '#d04a1c!', s: '#4a3834' },
  order: ['stalks', 'body'],
  ...o,
});

export default [
  {
    name: 'gullet_leech',
    about: 'A leech of the Gullet: ringed, glistening, its mouth a round of teeth.',
    size: 20,
    mats: { b: '#7e3240:wet', d: '#54202c', h: '#96465a:wet+1', m: '#200810!', w: '#efe4cc!', u: '#a85e68' },
    order: ['body', 'head'],
    parts: {
      body: [5, 11, `
        ..bb.bb.bb...
        bbbdbbdbbdbb.
        bbbdbbdbbdbbb
        bbbdbbdbbdbbb
        bbbdbbdbbdbb.
        .uuuuuuuuu...`],
      hump: [5, 7, `
        ....bbdb....
        ...bbbdbbb..
        ..bbdbdbdbb.
        .bbbdbbbdbbb
        bbbb....bbdb
        bbdb....bbbb
        bbdb....bbdb
        bbbb....bbbb
        .uu......uu.`],
      head: [1, 10, `
        .hhhh.
        hhwmhh
        hwmmwh
        hmmmmh
        hwmmwh
        .hwmhh`],
      headUp: [1, 6, `
        .hhhh..
        hwmwhh.
        hmmmmhh
        hwmwhhh
        .hhhhhh
        ...hhhh
        ....hhh
        ....hhh`],
    },
    poses: {
      idle: [{}, { swap: { head: 'headUp' } }],
      walk: [{}, { swap: { body: 'hump' } }, { swap: { body: 'hump' }, body: [-1, 0] }, { body: [-1, 0] }],
      attack: [{ swap: { head: 'headUp', body: 'hump' }, head: [1, 0] }, { head: [-1, 1] }],
      hurt: [{ swap: { body: 'hump' }, head: [1, 0] }],
    },
  },
  {
    name: 'ash_wraith',
    about: 'An ash wraith: a hooded shape of ash, ragged below, two coals for eyes.',
    size: 22,
    air: true,
    outline: 'none',
    mats: { b: '#5e5656', h: '#6c6462+1', d: '#1a1416!', e: '#ff8030!', y: '#ffd060!', a: '#4a4444@170', c: '#4a4444@90', s: '#6a6262' },
    order: ['rags', 'body', 'arm', 'hood'],
    parts: {
      hood: [6, 1, `
        ...hhh...
        ..hhhhh..
        .hhhhhhh.
        .hdddhhh.
        hdddddhh.
        hdeydehh.
        hdddddhhh
        .hdddhhh.
        ..hhhhh..`],
      body: [6, 9, `
        ..bbbbbb..
        .bbbbbbbb.
        .bbbbbbbbb
        .bbbbbbbbb
        bbbbbbbbbb
        bbbbbbbbbb`],
      arm: [2, 11, `
        ...sss
        ..sss.
        .ss...
        s.s...`],
      armOut: [1, 8, `
        s.s...
        .sss..
        ..sssss
        ...ssss`],
      rags: [5, 14, `
        .aaaaaaaaaa
        aaaaaaaaaaa
        aa.aaa.aaa.
        a..aa..aac.
        c..ac...c..
        ...c...c...`],
      rags2: [5, 14, `
        .aaaaaaaaaa
        .aaaaaaaaaa
        .aa.aaa.aaa
        ..a..aa..aa
        ..c..ac..c.
        ......c....`],
    },
    poses: {
      idle: [{}, { all: [0, 1], swap: { rags: 'rags2' }, rags: [0, 0] }],
      walk: [{}, { swap: { rags: 'rags2' } }, { all: [0, -1], swap: { rags: 'rags2' } }, { all: [0, -1] }],
      attack: [{ arm: [2, -2], hood: [1, 0] }, { swap: { arm: 'armOut', rags: 'rags2' }, hood: [-1, 1] }],
      hurt: [{ all: [1, 0], swap: { rags: 'rags2' }, hood: [1, 1] }],
    },
  },
  slug('magma_slug', 'A magma slug: crusted dark, glowing where it cracks, its eyes on stalks.', 20, {
    parts: {
      body: [3, 9, `
        ....cccccc....
        ..ccocccccc...
        .ccoycccocccc.
        cccocccoyoccc.
        cccccccocccocc
        bbbbobbbbbbobb
        bbbbbbbbbobbbb
        orroorroorroor`],
      body2: [4, 8, `
        ....ccccc...
        ...ccocccc..
        ..ccoyccoccc
        .cccocccoycc
        ccccccccoccc
        cccccoccccoc
        bbbobbbbbbob
        bbbbbbbbobbb
        roorroorroor`],
      stalks: [3, 4, `
        y..y.
        s..s.
        .s.s.
        .s.ss
        .ssss
        .ssss`],
    },
    poses: {
      idle: [{}, { stalks: [0, 1] }],
      walk: [{}, { swap: { body: 'body2' }, stalks: [1, 0] }, { swap: { body: 'body2' }, body: [-1, 0] }, { stalks: [-0, 1] }],
      attack: [{ swap: { body: 'body2' }, stalks: [2, -1] }, { stalks: [-1, 2] }],
      hurt: [{ stalks: [1, 3] }],
    },
  }),
  slug('slugling', 'A slugling: the same, small.', 14, {
    parts: {
      body: [2, 7, `
        ..cccc...
        .cocccoc.
        ccoyccocc
        bbbobbbbb
        orroorroo`],
      body2: [3, 6, `
        ..ccc..
        .cocco.
        .coycoc
        ccoccoc
        bbbbobb
        roorroo`],
      stalks: [2, 3, `
        y.y
        s.s
        s.s
        .ss
        .ss`],
    },
    poses: {
      idle: [{}, { stalks: [0, 1] }],
      walk: [{}, { swap: { body: 'body2' }, stalks: [1, 0] }, { swap: { body: 'body2' }, body: [-1, 0] }, { stalks: [0, 1] }],
      attack: [{ swap: { body: 'body2' }, stalks: [1, -1] }, { stalks: [-1, 1] }],
      hurt: [{ stalks: [1, 2] }],
    },
  }),
  {
    name: 'glasshide',
    about: 'A glasshide stalker: a great hunter grown over with plates and spines of black glass.',
    size: 36,
    mats: { b: '#3a3048:gem', c: '#463a5a:gem+1', d: '#2c2438', s: '#5a4c78:gem+1', w: '#dccff8!', v: '#8a78b8!', l: '#403450:gem+1', f: '#262030-1', e: '#ff3030!', y: '#ff9070!', t: '#e4dcff!' },
    order: ['spines', 'far', 'tail', 'body', 'near', 'head'],
    legs: [{ x: 13, y: 24, len: 10, w: 3, m: 'f', foot: 'f', toe: 1, far: 1, g: 1 }, { x: 24, y: 24, len: 10, w: 3, m: 'f', foot: 'f', toe: 1, far: 1 }, { x: 9, y: 24, len: 11, w: 4, m: 'l', foot: 'l', toe: 1 }, { x: 26, y: 24, len: 11, w: 4, m: 'l', foot: 'l', toe: 1, g: 1 }],
    parts: {
      body: [8, 13, `
        .....ccccc.............
        ...ccccccccccccc.......
        ..cccvcccccbbbcccccc...
        .ccccccccbbbbbbccvccc..
        cccccccbbbbbbbbbbcccccc
        ccccvcccbbbbvbbbbbccccc
        cccccccccbbbbbbbbbbbccc
        bccccccbbbbbbbbbbvbbbbb
        bbbbbbbbbbbbbbbbbbbbbbb
        bbbbvbbbbbbbbbbbbbbbbbb
        .bbbbbbbbdddddddbbbbbbb
        .bbbbbbbddddddddbbbbbb.
        ..bbbbb..ddddd..bbbbbb.`],
      spines: [9, 4, `
        ....w....w............
        ....s....s....w.......
        ...ss...ss....s....w..
        ...ss...ss...ss....s..
        w..ss...sss..ss...ss..
        s..sss..sss..sss..ss..
        ss.sss.ssss..sss..sss.
        ss.sssssssss.ssss.sss.
        sssssssssssssssss.ssss
        .ssssssssssssssssssss.
        ..sssssssssssssssssss.`],
      head: [1, 14, `
        ......w..s..
        .....ss.ss..
        ...cccccccc.
        ..cccccccccc
        .ccceyccccvc
        cccccccccccc
        cccccccccccc
        cccctctcccc.
        .t.t.t.ccc..
        .ddddddddc..
        ..dddddd....`],
      headOpen: [1, 12, `
        ......w..s..
        .....ss.ss..
        ...cccccccc.
        ..cccccccccc
        .ccceyccccvc
        cccccccccccc
        cccccccccccc
        ctctctcccc..
        ........ccc.
        .t.t.t.dddc.
        .ddddddddd..
        ..ddddddd...`],
      tail: [29, 12, `
        ....w
        ...ss
        ..ss.
        .sss.
        sss..
        sss..
        ss...`],
    },
    poses: {
      idle: [{}, { head: [0, 1], spines: [0, 1] }],
      walk: [{ step: 0 }, { step: 1, bob: -1 }, { step: 2 }, { step: 3, bob: -1, head: [0, 1] }],
      attack: [{ swap: { head: 'headOpen' }, head: [2, -2], step: 2 }, { head: [-1, 3], body: [-1, 1], spines: [-1, 1], step: 0 }],
      hurt: [{ head: [1, 2], body: [0, 1], spines: [0, 1] }],
    },
  },
  {
    name: 'bog_lurker',
    about: 'A bog lurker: a wide flat head, eyes on top, and a mouth right across it.',
    size: 20,
    mats: { b: '#56683a:wet', u: '#8a8a52', d: '#3a4a26!', y: '#e8d040!', e: EYE, m: '#2a161c!', t: '#a04a5a!', w: '#ece4cc!', l: '#4a5a32+1' },
    order: ['body', 'eyes', 'feet'],
    parts: {
      body: [2, 9, `
        ....bbbbbbbb....
        ..bbbbdbbbbbbb..
        .bbdbbbbbbdbbbb.
        bbbbbbbbbbbbbbbb
        bbbbbdbbbbbbbdbb
        bmmmmmmmmmmmmmmb
        bbuuuuuuuuuuuubb
        .uuuuuuuuuuuuuu.
        ..uuuuuuuuuuuu..`],
      open: [2, 6, `
        ....bbbbbbbb....
        ..bbbbdbbbbbbb..
        .bbdbbbbbbdbbbb.
        bbbbbbbbbbbbbbbb
        bmmmmmmmmmmmmmmb
        bwmwmwmwmwmwmwmb
        bmmmmttttttmmmmb
        bmmmttttttttmmmb
        bwmwmwmwmwmwmwmb
        bbuuuuuuuuuuuubb
        .uuuuuuuuuuuuuu.
        ..uuuuuuuuuuuu..`],
      eyes: [4, 6, `
        .bbb....bbb.
        byyyb..byyyb
        byeyb..byeyb
        bbbbb..bbbbb`],
      feet: [1, 16, `
        .lll..........lll.
        llll..........llll
        l.l.l........l.l.l`],
    },
    poses: {
      idle: [{}, { eyes: [0, 1] }],
      walk: [{ feet: [-1, 0] }, { body: [0, -1], eyes: [0, -1] }, { feet: [1, 0] }, { body: [0, -1], eyes: [0, -1] }],
      attack: [{ swap: { body: 'open' }, eyes: [0, -3] }, { swap: { body: 'open' }, eyes: [0, -3], body: [0, 1] }],
      hurt: [{ eyes: [0, 2], body: [0, 1] }],
    },
  },
  {
    name: 'lantern_thief',
    about: 'A lantern thief: little and hunched, all arms and great yellow eyes, a sack on its back.',
    size: 20,
    mats: { b: '#74866a', h: '#7e9074+1', a: '#6a7c60+1', y: '#f4e444!', e: EYE, m: '#2a2a22!', s: '#96744e:folds', t: '#caa870!', f: '#546448-1', c: '#5a4632' },
    order: ['sack', 'far', 'body', 'near', 'head', 'arm'],
    legs: [{ x: 10, y: 14, len: 5, m: 'f', foot: 'f', toe: 1, far: 1, g: 1 }, { x: 8, y: 14, len: 5, m: 'b', foot: 'b', toe: 1 }],
    parts: {
      sack: [10, 6, `
        ..tt...
        ..ss...
        .sssss.
        sssssss
        sssssss
        sssssss
        .sssss.`],
      body: [6, 9, `
        ..bbb.
        .bbbbb
        bbbbbb
        cccccc
        .cccc.
        .cccc.`],
      head: [2, 2, `
        h.......h
        hh.hhh.hh
        .hhhhhhh.
        .yyyhyyyh
        .yeyhyeyh
        .yyyhyyyh
        .hhhhhhh.
        ..mmmmh..`],
      arm: [4, 10, `
        ..aa
        .aa.
        .a..
        .a..
        aa..
        a.a.`],
      armOut: [1, 8, `
        a......
        .aa....
        a.aaaa.
        ....aaa`],
    },
    poses: {
      idle: [{}, { head: [0, 1], sack: [0, 1] }],
      walk: [{ step: 0, arm: [-1, 0] }, { step: 1, bob: -1 }, { step: 2, arm: [1, 0] }, { step: 3, bob: -1 }],
      attack: [{ head: [1, -1], arm: [2, -2] }, { swap: { arm: 'armOut' }, head: [-1, 1] }],
      hurt: [{ head: [1, 1], sack: [1, 1] }],
    },
  },
  {
    name: 'spore_puffer',
    about: 'A spore puffer: a fat speckled mushroom, a pair of eyes under its gills.',
    size: 20,
    mats: { c: '#a07cb4', w: '#ecf0cc!', g: '#6a5670!', s: '#e6dac4', e: '#c8f070!', d: '#5a4a5a!', r: '#d2c4ac' },
    order: ['stalk', 'cap'],
    parts: {
      cap: [2, 4, `
        .....cccccc.....
        ...ccwwcccccc...
        ..cccwwccccwcc..
        .cccccccwccccccc
        .cwccccccccwwccc
        cccccwcccccwwccc
        cccccccccccccccc
        .gdgdgdgdgdgdgg.`],
      fat: [1, 2, `
        ......cccccc......
        ....ccwwcccccc....
        ..ccccwwccccccwc..
        .ccccccccwwccccccc
        .cwwcccccwwccccccc
        ccwwcccccccccwwccc
        cccccccwwccccwwccc
        cccccccwwccccccccc
        .cccccccccccccccc.
        ..gdgdgdgdgdgdgg..`],
      flat: [1, 7, `
        ....cccccccccc....
        ..cccwwccccccwcc..
        .ccwcccccwwcccccc.
        cccccwcccccccwcccc
        cccccccccccccccccc
        .gdgdgdgdgdgdgdgg.`],
      stalk: [6, 11, `
        .sddddd.
        .sesses.
        .ssssss.
        .ssssss.
        ssssssss
        ssssssss
        rrrrrrrr`],
    },
    poses: {
      idle: [{}, { swap: { cap: 'fat' } }],
      walk: [{ swap: { cap: 'flat' } }, {}, { all: [0, -1] }, {}],
      attack: [{ swap: { cap: 'fat' } }, { swap: { cap: 'flat' } }],
      hurt: [{ swap: { cap: 'flat' } }],
    },
  },
  {
    name: 'ash_lizard',
    about: 'An ash lizard: long and low, banded, a ridge of spines down it.',
    size: 24,
    mats: { b: '#928a84:scales', h: '#9c948e+1', d: '#625a58', u: '#c4bcb0', s: '#5a5252', l: '#847c76+1', f: '#5c5452-1', e: '#ffb040!', t: '#857d77' },
    alts: [{ b: '#7c6e66:scales', h: '#867870+1', l: '#6e625a+1', t: '#70645c', f: '#4c423e-1', d: '#524642' }, { b: '#a48e78:scales', h: '#ae9882+1', l: '#947e6a+1', t: '#96806c', f: '#6a5846-1', d: '#745f4c' }],
    order: ['spine', 'far', 'tail', 'body', 'near', 'head'],
    legs: [{ x: 9, y: 19, len: 3, m: 'f', foot: 'f', toe: 1, far: 1, g: 1 }, { x: 15, y: 19, len: 3, m: 'f', foot: 'f', toe: 1, far: 1 }, { x: 7, y: 19, len: 4, w: 2, m: 'l', foot: 'l', toe: 1 }, { x: 14, y: 19, len: 4, w: 2, m: 'l', foot: 'l', toe: 1, g: 1 }],
    parts: {
      body: [5, 15, `
        ..bbbdbbdbbb.
        bbbbbdbbdbbbb
        bbbbdbbdbbbbb
        bbbbdbbdbbbbb
        .uuuuuuuuubb.`],
      spine: [6, 13, `
        .s..s..s..s
        .ss.ss.ss.s
        ssssssssss.`],
      head: [1, 15, `
        ..hhh.
        .hehhh
        hhhhhh
        hhhhhh
        .uuuu.`],
      tail: [16, 13, `
        .....t.
        ......t
        ......t
        ttt..dt
        ttttttt
        .tdttt.`],
      tail2: [16, 13, `
        .......
        .......
        ....ttt
        ttt..dt
        ttttttt
        .tdttt.`],
    },
    poses: {
      idle: [{}, { swap: { tail: 'tail2' } }],
      walk: [{ step: 0 }, { step: 1, swap: { tail: 'tail2' } }, { step: 2 }, { step: 3, swap: { tail: 'tail2' } }],
      attack: [{ head: [1, -1], step: 2 }, { head: [-1, 1], step: 0, swap: { tail: 'tail2' } }],
      hurt: [{ head: [1, 1], body: [0, 1], spine: [0, 1] }],
    },
  },
  {
    ...crab,
    name: 'magma_crab',
    about: 'A magma crab: a back of black rock, cracked and glowing.',
    mats: { b: '#4a4044:stone', d: '#ff8030!', c: '#6a4e4c:stone+1', l: '#4a3c3c-1', e: '#ffd060!', w: '#ffc050!', s: '#e0581e!' },
  },
  {
    ...crab,
    name: 'reef_crab',
    about: 'A reef crab: coral-pink, its claws up.',
    mats: { b: '#d8705a', d: '#f4d0a0!', c: '#e4826a+1', l: '#a84c40-1', e: EYE, w: '#f8e0b8!', s: '#b8584a!' },
  },
  {
    name: 'cinderling',
    about: 'A cinderling: a hanging coal with a flame for a crown, trailing sparks.',
    size: 20,
    air: true,
    outline: 'none',
    mats: { b: '#a83c1c:stone', o: '#ff8030!', y: '#ffd060!', w: '#fff8e0!', g: '#ff6020@70', j: '#ff8030@170', k: '#ff8030@100', c: '#ffb040@230' },
    order: ['glow', 'flame', 'sparks', 'coal'],
    parts: {
      glow: [3, 3, `
        ....gggggg....
        ..gggggggggg..
        .gggggggggggg.
        gggggggggggggg
        gggggggggggggg
        gggggggggggggg
        gggggggggggggg
        gggggggggggggg
        .gggggggggggg.
        ..gggggggggg..
        ....gggggg....`],
      coal: [6, 7, `
        ..bbbb..
        .bbbbbb.
        bbwbbwbb
        bbwbbwbb
        bbbbbbbb
        bboyyobb
        .bboobb.
        ..bbbb..`],
      flame: [6, 1, `
        ....c...
        ..c.cc..
        ..ccyc..
        .ccyycc.
        .cyywyc.
        .cywwyc.
        ..yyyy..`],
      flame2: [6, 1, `
        ........
        ...c....
        ..cc.c..
        ..cyccc.
        .ccyyyc.
        .cywwyc.
        ..yyyy..`],
      sparks: [8, 15, `
        .j..
        ..j.
        .k..
        ..k.`],
      sparks2: [8, 15, `
        ..j.
        .j..
        ..k.
        k...`],
    },
    poses: { idle: [{}, { all: [0, 1], swap: { flame: 'flame2', sparks: 'sparks2' } }], walk: [{}, { swap: { flame: 'flame2', sparks: 'sparks2' } }, { all: [0, 1] }, { all: [0, 1], swap: { flame: 'flame2', sparks: 'sparks2' } }], attack: [{ all: [1, -1] }, { all: [-1, 1], swap: { flame: 'flame2' } }], hurt: [{ all: [1, 1], swap: { flame: 'flame2' } }] },
    times: { idle: 0.6 },
  },
  {
    name: 'mire_toad',
    about: 'A mire toad: squat and warty, its throat puffing out.',
    size: 20,
    mats: { b: '#728442', h: '#7c8e4c+1', d: '#4c5a2a!', w: '#98a868!', y: '#e8d040!', e: EYE, u: '#d8d0a0', l: '#647638+1', f: '#4c5a2c-1', m: '#3a4420!' },
    alts: [{ b: '#617246', h: '#6b7c50+1', l: '#55663c+1', d: '#3e4c2a!', f: '#404e2c-1', m: '#303c20!', w: '#88986c!' }, { b: '#887648', h: '#928052+1', l: '#7a683e+1', d: '#5c4c2a!', f: '#5c4c2c-1', m: '#4a3c20!', w: '#ae9c6e!' }],
    order: ['far', 'throat', 'body', 'head', 'leg', 'arm'],
    legs: [],
    parts: {
      body: [5, 8, `
        ...bbbbb....
        .bbbbwbbbb..
        bbbdbbbbdbbb
        bbbbbwbbbbbb
        bbdbbbbbwbbb
        bbbbbbdbbbbb
        bbbbbbbbbbbb
        .uuuubbbbbb.`],
      head: [1, 6, `
        ..hyh...
        .hyeyhh.
        hhhyhhhh
        hhhhhhhh
        mmmmmmhh
        .uuuuhh.`],
      throat: [1, 11, `
        .uuuu.
        ..uu..`],
      puff: [0, 11, `
        .uuuuu.
        uuuuuuu
        uuuuuuu
        .uuuuu.`],
      leg: [11, 12, `
        ..lll..
        .lllll.
        llllll.
        lllll..
        .llll..
        lllllll`],
      legKick: [12, 12, `
        lll....
        .lll...
        ..lll..
        ...lll.
        ....lll`],
      arm: [5, 14, `
        ..ll
        ..ll
        .ll.
        lll.`],
    },
    poses: {
      idle: [{}, { swap: { throat: 'puff' } }],
      walk: [{}, { all: [0, -2], swap: { leg: 'legKick' } }, { all: [0, -4], swap: { leg: 'legKick' }, arm: [-1, 0] }, { all: [0, -1] }],
      attack: [{ head: [1, 0], swap: { throat: 'puff' } }, { head: [-1, -1], all: [0, -1], swap: { leg: 'legKick' } }],
      hurt: [{ head: [1, 1], body: [0, 1] }],
    },
  },
  {
    name: 'shroom_crawler',
    about: 'A shroom crawler: a beetle with a red-capped mushroom grown up out of its back.',
    size: 22,
    mats: { b: '#6e5a70:slab', h: '#7a667c+1', r: '#c44434', w: '#f4ece0!', s: '#e6dac6', g: '#9ae4e0!', j: '#d8ece4', l: '#48384a', e: '#c8f0a0!', d: '#4a3a4c' },
    alts: [{ r: '#ae5c92' }, { r: '#d0902e' }],
    order: ['legs', 'stalk', 'glow', 'body', 'head', 'cap'],
    parts: {
      cap: [4, 2, `
        ....rrrrr....
        ..rrrwwrrrr..
        .rrwrrrrrwrr.
        rrrrrrwrrrrrr
        rwwrrrrrrwwrr
        rrrrrrrrrrrrr
        .sdsdsdsdsds.`],
      stalk: [8, 9, `
        .sss.
        .sss.
        .sss.`],
      glow: [15, 8, `
        .gg.
        gggg
        .jj.
        .jj.`],
      body: [4, 11, `
        ...bbbbbbbbb..
        .bbbbbbdbbbbb.
        bbbbbbbdbbbbbb
        bbbbbbbdbbbbbb
        bbbbbbbdbbbbbb
        .bbbbbbdbbbbb.`],
      head: [1, 13, `
        h.hh..
        .hhhh.
        hehhhh
        hhhhh.
        h.hh..`],
      legs: [4, 16, `
        .l..l...l..l..
        .l..l...l..l..
        l..l...l..l...
        l..l...l..l...`],
      legs2: [4, 16, `
        .l..l...l..l..
        ..l..l...l..l.
        ..l..l...l..l.
        ..l..l...l..l.`],
    },
    poses: {
      idle: [{}, { cap: [0, 1] }],
      walk: [{}, { swap: { legs: 'legs2' }, cap: [0, 1] }, {}, { swap: { legs: 'legs2' }, head: [0, 1] }],
      attack: [{ head: [1, -1], cap: [1, 0] }, { head: [-1, 0], cap: [-1, 1], swap: { legs: 'legs2' } }],
      hurt: [{ body: [0, 1], cap: [0, 2], head: [1, 1] }],
    },
  },
  {
    name: 'gloam_moth',
    about: 'A gloam moth: broad soft wings with eyes on them, its body lit like a lamp.',
    size: 20,
    air: true,
    outline: 'none',
    mats: { w: '#cabc96', d: '#7a68a0!', p: '#4a3c6a!', b: '#fff0a0!', c: '#ffffff!', a: '#8a7a5a!', g: '#fff0a0@50' },
    order: ['glow', 'wings', 'body'],
    parts: {
      glow: [6, 5, `
        ..gggg..
        .gggggg.
        gggggggg
        gggggggg
        gggggggg
        .gggggg.
        ..gggg..`],
      body: [8, 3, `
        a..a
        .aa.
        .bb.
        .cc.
        .cc.
        .bb.
        .bb.
        .bb.`],
      wings: [1, 4, `
        .wwwww......wwwww.
        wwwwwww....wwwwwww
        wwdddwww..wwwdddww
        wwdpdwww..wwwdpdww
        .wdddwww..wwwdddw.
        ..wwwwww..wwwwww..
        ..wwwww....wwwww..
        ...www......www...`],
      up: [2, 1, `
        www..........www
        wwwww......wwwww
        wdddww....wwdddw
        wdpdwww..wwwdpdw
        .wdwwww..wwwwdw.
        ..wwwww..wwwww..
        ...wwww..wwww...
        ....ww....ww....`],
      down: [2, 7, `
        ....www..www....
        ..wwwww..wwwww..
        .wwwwww..wwwwww.
        wwdddww..wwdddww
        wwdpdw....wdpdww
        .wwww......wwww.
        ..ww........ww..`],
    },
    poses: { idle: [{ swap: { wings: 'up' } }, {}, { swap: { wings: 'down' }, all: [0, -1] }, {}], walk: [{ swap: { wings: 'up' } }, {}, { swap: { wings: 'down' }, all: [0, -1] }, {}] },
    times: { idle: 0.8, walk: 0.5 },
  },
  {
    ...wolf,
    name: 'forge_hound',
    about: 'A forge hound: a dog of riveted iron, its belly a little furnace.',
    size: 20,
    mats: { b: '#5a5a66:metal', h: '#666672:metal+1', m: '#50505c:metal', o: '#ff9030!', y: '#ffd860!', d: '#26222a!', t: '#4a4a56', l: '#565662:metal+1', f: '#32323c-1', e: '#ffe070!', n: '#ff9030!', r: '#a8a8b4!' },
    parts: {
      body: [5, 7, `
        .mmmbbbbbbb.
        mmrmbrbbbrbb
        mmmmbbbbbbbb
        mmmdddddddbb
        mmmdoyyoydbb
        mmmdyooyodbb
        mmmdddddddbb
        .bb......bb.`],
      head: [1, 4, `
        ...hh...
        ..hhhhh.
        ..hehhhh
        .hhhhrhh
        nhhhhhh.
        ohohhh..
        .hhh....`],
      tail: [16, 5, `
        ..t
        .tt
        .t.
        tt.`],
    },
  },
  {
    name: 'thornling',
    about: 'A thornling: a ball of briar on spindly legs, two little eyes in it.',
    size: 20,
    mats: { b: '#46682f:leaves', c: '#8a6a3c!', t: '#a4c05c!', e: '#ffe070!', r: '#e05070!', l: '#5e4c2c', k: '#24361a!' },
    order: ['legs', 'thorns', 'ball', 'vines'],
    parts: {
      ball: [4, 4, `
        ...bbbbbb...
        .bbbbbbbbbb.
        .bbbbbbbbbbb
        bbbbbbbbbbbb
        bkkkbbkkkbbb
        bkekbbkekbbb
        bbbbbbbbbbbb
        bbbbrbbbbbbb
        .bbbbbbbbbb.
        ..bbbbbbbb..
        ...bbbbb....`],
      vines: [4, 4, `
        ............
        ..c.....cc..
        ...cc..c....
        .....cc.....
        ............
        ............
        ........c..c
        c......c..c.
        .cc...c..c..
        ...ccc......`],
      thorns: [2, 2, `
        ....t....t....
        .....t...t..t.
        .t..........t.
        ..............
        t.............
        ..............
        ..............
        t............t
        ..............
        .t...........t
        ..............
        ..t.........t.
        .t....t...t...`],
      thorns2: [2, 2, `
        ......t.....t.
        ..t...t....t..
        ...t..........
        ..............
        .............t
        t.............
        ..............
        ..............
        t.............
        .............t
        .t............
        ............t.
        ...t....t....t`],
      legs: [5, 14, `
        .l..l...l.
        .l..l...l.
        .l..l...l.
        l...l...l.
        l..ll..ll.`],
      legs2: [5, 14, `
        .l..l...l.
        ..l.l..l..
        ..l..l.l..
        ..l..l.l..
        .ll.ll.ll.`],
    },
    poses: { idle: [{}, { swap: { thorns: 'thorns2' } }], walk: [{}, { swap: { legs: 'legs2' }, all: [0, -1], legs: [0, 1] }, { swap: { thorns: 'thorns2' } }, { swap: { legs: 'legs2', thorns: 'thorns2' }, all: [0, -1], legs: [0, 1] }], attack: [{ all: [1, -1], legs: [0, 1] }, { all: [-1, 0], swap: { thorns: 'thorns2', legs: 'legs2' } }], hurt: [{ ball: [0, 1], vines: [0, 1], thorns: [0, 1] }] },
  },
  {
    name: 'glass_shard',
    about: 'A glass shard, broken off the Horror: jagged, a light caught in it.',
    size: 20,
    air: true,
    mats: { b: '#6484b8:gem', c: '#86a6d4:gem+1', d: '#46628e:gem', w: '#e8f4ff!', v: '#c8b0ff!' },
    order: ['glass', 'light'],
    parts: {
      glass: [5, 2, `
        .....c.....
        ....cc.....
        ....ccb....
        ...cccb....
        ...cccbb...
        ..ccccbb...
        ..cccbbb.d.
        ..cccbbbdd.
        .ccccbbbdd.
        .cccbbbddd.
        ccccbbbdddd
        cccbbbbdddd
        .ccbbbddd..
        ...bbbd....
        ....bd.....`],
      light: [8, 6, `
        w..
        .v.
        .w.
        ..w`],
      light2: [8, 9, `
        .w.
        ww.
        .v.
        v..`],
    },
    poses: { idle: [{}, { all: [0, 1], swap: { light: 'light2' } }], walk: [{}, { swap: { light: 'light2' } }, { all: [0, 1] }, { all: [0, 1], swap: { light: 'light2' } }], hurt: [{ all: [1, 1] }] },
  },
  {
    name: 'heart_anchor',
    about: 'A chain anchor: an iron post driven into the floor, a ring on it, the chain going taut.',
    size: 20,
    mats: { b: '#5a5a66:metal', r: '#8e8e9a:metal+1', d: '#38383f', c: '#7c7c88:metal', y: '#c8c8d4!' },
    order: ['chain', 'post', 'ring'],
    parts: {
      post: [5, 9, `
        ..bbbbbb..
        ..byyyyb..
        ..bbbbbb..
        ..bbbbbb..
        ..bbbbbb..
        .bbbbbbbb.
        .dddddddd.
        ddyddddydd
        dddddddddd`],
      ring: [6, 4, `
        ..rrrr..
        .rr..rr.
        .r....r.
        .rr..rr.
        ..rrrr..`],
      chain: [11, 0, `
        ......cc
        .....c.c
        ...cccc.
        ..c.c...
        cccc....
        c.c.....`],
    },
    poses: { idle: [{}, { ring: [0, -1], chain: [0, -0] }], walk: [{}, { ring: [0, -1] }], hurt: [{ ring: [1, 0] }] },
  },
  {
    name: 'rolling_keg',
    about: 'A keg of black powder, rolling, its fuse fizzing.',
    size: 20,
    mats: { b: '#8a5c38:wood', d: '#5a3c24', i: '#7a7a88:metal+1', f: '#4a3424!', y: '#ffe070!', o: '#ff8030!', w: '#ffffff!', k: '#2a1c18!' },
    order: ['fuse', 'keg', 'hoops', 'mark'],
    parts: {
      keg: [2, 6, `
        ....bbbbbbbb....
        ..bbbbbbbbbbbb..
        .bbbbbbbbbbbbbb.
        bbbbbbbbbbbbbbbb
        bddddddddddddddb
        bbbbbbbbbbbbbbbb
        bbbbbbbbbbbbbbbb
        bddddddddddddddb
        bbbbbbbbbbbbbbbb
        .bbbbbbbbbbbbbb.
        ..bbbbbbbbbbbb..
        ....bbbbbbbb....`],
      keg2: [2, 6, `
        ....bbbbbbbb....
        ..bbbbbbbbbbbb..
        .bddddddddddddb.
        bbbbbbbbbbbbbbbb
        bbbbbbbbbbbbbbbb
        bddddddddddddddb
        bbbbbbbbbbbbbbbb
        bbbbbbbbbbbbbbbb
        bddddddddddddddb
        .bbbbbbbbbbbbbb.
        ..bbbbbbbbbbbb..
        ....bbbbbbbb....`],
      hoops: [5, 6, `
        .i......i.
        ii......ii
        i........i
        i........i
        i........i
        i........i
        i........i
        i........i
        i........i
        i........i
        ii......ii
        .i......i.`],
      mark: [8, 9, `
        kkkk
        kkkk`],
      fuse: [10, 1, `
        ...ow
        ..oyo
        ..f..
        .f...
        .f...`],
      fuse2: [10, 1, `
        .w.y.
        ..yw.
        ..fo.
        .f...
        .f...`],
    },
    poses: { idle: [{}, { swap: { fuse: 'fuse2' } }], walk: [{}, { swap: { keg: 'keg2', fuse: 'fuse2' }, mark: [0, 2] }, { mark: [0, 5] }, { swap: { keg: 'keg2', fuse: 'fuse2' }, hide: ['mark'] }] },
    times: { idle: 0.3, walk: 0.36 },
  },
  {
    name: 'lure_light',
    about: 'A false light: a glowing mote, pulsing.',
    size: 18,
    air: true,
    mats: { a: '#fff0a0@50', b: '#fff0a0@110', c: '#fff6c0@210', w: '#ffffff@255' },
    order: ['light'],
    parts: {
      light: [3, 3, `
        ............
        ....bbbb....
        ...bbbbbb...
        ..bbccccbb..
        .bbccwwccbb.
        .bbcwwwwcbb.
        .bbcwwwwcbb.
        .bbccwwccbb.
        ..bbccccbb..
        ...bbbbbb...
        ....bbbb....`],
      big: [2, 2, `
        ......a.......
        ....aaaaaa....
        ...aabbbbaaa..
        ..aabbbbbbaa..
        .aabbccccbbaa.
        .abbccwwccbba.
        aabbcwwwwcbbaa
        .abbcwwwwcbba.
        .abbccwwccbba.
        .aabbccccbbaa.
        ..aabbbbbbaa..
        ...aabbbbaa...
        ....aaaaaa....
        ......a.......`],
    },
    poses: PULSE({ light: 'big' }),
    times: { idle: 1, walk: 0.7 },
  },
  {
    name: 'grave_lantern',
    about: 'A grave-lantern, hung from a crooked stake, a pale flame in it.',
    size: 22,
    mats: { p: '#6a543a:wood', i: '#6a6a76:metal', g: '#2a4a4a!', f: '#80e8d0!', w: '#e0fff4!', d: '#4a3a28' },
    order: ['stake', 'lantern', 'flame'],
    parts: {
      stake: [4, 2, `
        ....ppppppp..
        ...pppppppp..
        ..ppp........
        ..ppp........
        ..pp.........
        ..pp.........
        ..ppp........
        ...pp........
        ...pp........
        ...pp........
        ..ppp........
        ..ppp........
        ..pp.........
        ..pp.........
        ..pp.........
        ..ppp........
        .ddddd.......
        ddddddd......`],
      lantern: [11, 4, `
        ...i...
        ..iii..
        .iiiii.
        iiiiiii
        igggggi
        igggggi
        igggggi
        igggggi
        igggggi
        iiiiiii
        .iiiii.`],
      flame: [13, 8, `
        .f.
        .ff
        fwf
        fwf
        .f.`],
      flame2: [13, 8, `
        ..f
        .f.
        ffw
        fww
        .f.`],
    },
    poses: PULSE({ flame: 'flame2' }),
    times: { idle: 0.8, walk: 0.6 },
  },
  {
    name: 'kraken_arm',
    about: 'A kraken\'s arm, up through the floor, curling.',
    size: 24,
    mats: { b: '#a8486a:wet', s: '#f4ccd6!', w: '#3a7ea0', c: '#8ac4dc!' },
    order: ['arm', 'water'],
    parts: {
      arm: [5, 2, `
        ...bbbb.......
        ..bbbbbb......
        .sbbbbbbb.....
        ..ss.sbbbb....
        ......bbbb....
        .......bbbb...
        ......sbbbb...
        .......bbbb...
        ......sbbbb...
        .....bbbbb....
        ....sbbbbb....
        ....bbbbb.....
        ...sbbbbb.....
        ...bbbbbb.....
        ...sbbbbbb....
        ....bbbbbbb...
        ....sbbbbbb...
        ....bbbbbbbb..`],
      arm2: [5, 2, `
        ......bbbb....
        ....bbbbbbb...
        ...sbbbbbbb...
        ...bbbsbbbbb..
        ...bb...bbbb..
        ...s....sbbb..
        ........bbbb..
        .......sbbb...
        .......bbbb...
        ......sbbbb...
        .....bbbbb....
        ....sbbbbb....
        ....bbbbb.....
        ...sbbbbb.....
        ...bbbbbbb....
        ....sbbbbb....
        ....bbbbbbb...
        ....sbbbbbbb..`],
      water: [3, 18, `
        ..c........c....
        .wwcwwwwwwcwwwc.
        wwwwwwwwwwwwwwww
        .wwcwwwwwwwcwww.
        ...wwwwwwwwww...`],
    },
    poses: { idle: [{}, { swap: { arm: 'arm2' } }], walk: [{}, { swap: { arm: 'arm2' } }], attack: [{ swap: { arm: 'arm2' }, arm: [1, 0] }, { arm: [-1, 2] }], hurt: [{ swap: { arm: 'arm2' }, arm: [1, 1] }] },
    times: { idle: 1.1, walk: 0.8 },
  },
  {
    name: 'taproot',
    about: 'A taproot: a thick root driven down into the floor, sap glowing in it.',
    size: 24,
    mats: { b: '#6e5438:wood', d: '#4c3a26', s: '#c8f070!', g: '#8ac04a!', l: '#5a8a3a:leaves', e: '#4a3826' },
    order: ['root', 'sap', 'leaves', 'earth'],
    parts: {
      root: [4, 3, `
        bb.........bb..
        .bb.......bb...
        .bbb.....bbb...
        ..bbb...bbb....
        ..bbbbbbbbb....
        ...bbbbbbb.....
        ...bbbbbbb..b..
        ...bbbbbbbbbb..
        ...bbbbbbbbb...
        ...bbbbbbb.....
        .b.bbbbbbb.....
        .bbbbbbbbb.....
        ..bbbbbbbb.....
        ...bbbbbbbb....
        ...bbbbbbbb....
        ..bbbbbbbbbb...
        .bbbbbbbbbbbb..`],
      sap: [8, 8, `
        s..
        .s.
        .g.
        g..
        ...
        .s.
        s..
        .g.
        ..s`],
      sap2: [8, 8, `
        g..
        .g.
        .s.
        s..
        ...
        .g.
        g..
        .s.
        ..g`],
      leaves: [1, 1, `
        .ll.........ll..
        llll.......llll.
        .lll........ll..`],
      earth: [3, 19, `
        ...ee......ee...
        .eeeeeeeeeeeeee.
        eeeeeeeeeeeeeeee
        ..eeeeeeeeeeee..`],
    },
    poses: PULSE({ sap: 'sap2' }),
    times: { idle: 1, walk: 1 },
  },
];

