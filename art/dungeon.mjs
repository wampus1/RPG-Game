// What lives (or doesn't) in dungeons, and the Kavorent's makings.
import { BEAST } from './kit.mjs';
import beasts from './beasts.mjs';

export const file = 'dungeon_mobs';
export const key = 'DUNGEON_MOBS';
export const about = 'What lives in dungeons, and the Kavorent\'s makings.';

const EYE = '#1c1622!';
const four = ['far', 'tail', 'body', 'near', 'head'];
const wolf = beasts.find((b) => b.name === 'wolf');
// The Kavorent's alloy, and the light in it.
const ALLOY = '#3e3e62:metal';
const SEAM = '#5ad8f0!';

// Golems: built in space, seen from in front.
const GOLEM = `
  joint hip (0,11,0)
  joint chest (0,19,0) parent=hip
  joint head (2,28,0) parent=chest
  joint sh (0,24,9) parent=chest mirror
  joint el (1,16,12) parent=sh mirror
  joint fi (2,8,12) parent=el mirror
  joint kn (1,6,5) parent=hip mirror
  joint ft (1,2,5) parent=kn mirror
  part legs
  d limb (hip,0,-1,4,2.6) (kn,2.6)  mirror
  b box (ft,1,1,0,3,3,3) round=1 mirror
  part body
  d ball (hip,0,1,0,4,4,5)
  b box (chest,0,2,0,5,6,8) round=2
  b box (chest,0,7,0,4,2,9) round=1
  part head
  h box (head,0,0,0,3,3,4) round=1
  part arms
  h ball (sh,0,0,1,4,4,4) mirror
  d limb (sh,0,-2,1,2) (el,2.2) mirror
  b box (fi,0,1,0,3,5,3) round=1 mirror
  part light
  c dot (head,4,0,0) size=5x1
  c dot (chest,6,3,0) size=3x3
  w dot (chest,7,3,0) size=1x1
  c line (chest,6,-1,0) (chest,6,-4,0) w=1
  c dot (fi,4,-1,0) size=2x1 mirror
`;
const golemPoses = {
  idle: [{}, { turn: { 'chest.move': '(0,-1,0)' } }],
  walk: [
    { turn: { 'ft_l.move': '(0,2,0)', 'kn_l.move': '(0,1,0)', 'fi_r.move': '(0,2,0)' } }, { turn: { 'chest.move': '(0,-1,0)' } },
    { turn: { 'ft_r.move': '(0,2,0)', 'kn_r.move': '(0,1,0)', 'fi_l.move': '(0,2,0)' } }, { turn: { 'chest.move': '(0,-1,0)' } },
  ],
  attack: [{ turn: { 'fi_l.to': '(1,26,14)', 'fi_r.to': '(1,26,-14)' } }, { turn: { 'chest.move': '(0,-2,0)', 'fi_l.to': '(6,6,6)', 'fi_r.to': '(6,6,-6)' } }],
  hurt: [{ turn: { 'chest.move': '(0,-2,0)', head: 12 } }],
};

export default [
  {
    name: 'rat',
    about: 'A crypt rat: low and quick, its tail as long as it is.',
    size: 18,
    mats: { b: '#74665e', h: '#7e7068+1', p: '#d0989a!', i: '#c88a8c!', l: '#66584f+1', f: '#483c38-1', e: '#ff5040!', w: '#f0e8d8!' },
    order: four,
    legs: [{ x: 8, y: 14, len: 2, m: 'f', far: 1, g: 1 }, { x: 11, y: 14, len: 2, m: 'f', far: 1 }, { x: 6, y: 14, len: 3, m: 'l', foot: 'p' }, { x: 12, y: 14, len: 3, m: 'l', foot: 'p', g: 1 }],
    parts: {
      body: [4, 9, `
        ...bbbbb..
        .bbbbbbbb.
        bbbbbbbbbb
        bbbbbbbbbb
        bbbbbbbbbb
        .bbbbbbbb.`],
      head: [1, 9, `
        ..h.i.
        ..hhii
        .hehhh
        phhhhh
        .hwhh.`],
      tail: [13, 9, `
        ..pp
        .p..
        .p..
        pp..`],
    },
    poses: { ...BEAST, walk: [{ step: 0 }, { step: 1, tail: [0, 1] }, { step: 2 }, { step: 3, tail: [0, 1], head: [0, 1] }] },
  },
  {
    name: 'crawler',
    about: 'A tunnel crawler: a long body in plates, a row of legs, mandibles.',
    size: 22,
    mats: { b: '#8a6642:slab', c: '#7a5838:slab', d: '#4e3828', h: '#b48c60+1', m: '#e8d8a0!', e: '#ff4a30!', l: '#5e4430-1', u: '#c09a68!' },
    order: ['legs', 'tail', 'body', 'head'],
    parts: {
      body: [5, 10, `
        ..bb.cc.bb.cc.
        .bbbbccbbbbccc
        bbbbcccbbbcccc
        bbbbcccbbbcccc
        bbbbcccbbbcccc
        .uuu.uuu.uuuu.`],
      body2: [5, 10, `
        ........bb.cc.
        ..bb.cc.bbbccc
        .bbbbccbbbcccc
        bbbbcccbbbcccc
        bbbbcccbbbccc.
        bbbbccc.uuuu..`],
      legs: [5, 15, `
        l.l.l.l.l.l.l
        l.l.l.l.l.l.l
        ll.l.l.l.l.l.
        l.l.l.l.l.l..`],
      legs2: [5, 15, `
        l.l.l.l.l.l.l
        .l.l.l.l.l.l.
        .l.l.l.l.l.l.
        l.l.l.l.l.l..`],
      head: [1, 9, `
        ...hh.
        ..hhhh
        .hhehh
        .hhhhh
        mmhhhh
        m.mhh.
        .m....`],
      headOpen: [1, 9, `
        ...hh.
        ..hhhh
        .hehhh
        mhhhhh
        m.hhhh
        ..mhh.
        mm....`],
      tail: [18, 12, `
        d.
        dd
        dd`],
    },
    poses: {
      idle: [{}, { swap: { head: 'headOpen' } }],
      walk: [{}, { swap: { legs: 'legs2', body: 'body2' }, head: [0, 1] }, { head: [0, 0] }, { swap: { legs: 'legs2' } }],
      attack: [{ head: [1, -3], swap: { head: 'headOpen' } }, { head: [0, 1] }],
      hurt: [{ swap: { body: 'body2', head: 'headOpen' }, head: [1, 1] }],
    },
  },
  {
    name: 'moth',
    about: 'A gloom moth: grey and dusty, drawn to any light.',
    size: 18,
    air: true,
    outline: 'none',
    mats: { b: '#4a4234+1', w: '#968a78', d: '#6a604e!', g: '#ecdcae!', a: '#3a3428!' },
    order: ['wings', 'body'],
    parts: {
      body: [7, 4, `
        a..a
        .bb.
        .bb.
        .bb.
        .bb.
        .b..`],
      wings: [1, 5, `
        .www......www..
        wwwwww.wwwwwww.
        wdgdwwwwwwdgdw.
        .wwwwwwwwwwww..
        ..ww.ww.ww.ww..`],
      up: [2, 2, `
        ww.........ww
        wwww.....wwww
        wdgdw...wdgdw
        .wwwww.wwwww.
        ..wwww.wwww..
        ....w...w....`],
      down: [2, 6, `
        ..wwww.wwww..
        .wwwwwwwwwww.
        wwdgdw.wdgdww
        .wwww...wwww.
        ..w.......w..`],
    },
    poses: { idle: [{ swap: { wings: 'up' } }, {}, { swap: { wings: 'down' }, all: [0, -1] }, {}], walk: [{ swap: { wings: 'up' } }, {}, { swap: { wings: 'down' }, all: [0, -1] }, {}] },
    times: { idle: 0.5, walk: 0.34 },
  },
  {
    name: 'drone',
    about: 'A sentinel drone: a hovering ball of alloy, one red eye, vanes, its downwash glowing.',
    size: 20,
    air: true,
    mats: { b: ALLOY, h: '#4a4a74:metal+1', d: '#24223a!', r: '#ff4050!', w: '#ffd0d0!', c: SEAM, g: '#5ad8f0@110', j: '#5ad8f0@60' },
    order: ['wash', 'vanes', 'body', 'eye'],
    parts: {
      body: [5, 3, `
        ....h.....
        ..hhhhhh..
        .hhhhhhhh.
        bhhhhhhhhb
        bbbbbbbbbb
        bbbbbbbbbb
        cccccccccc
        .bbbbbbbb.
        ..bbbbbb..
        ...bccb...`],
      vanes: [2, 5, `
        bb............bb
        .bbb........bbb.
        bbbb........bbbb
        .bb..........bb.`],
      vanes2: [2, 6, `
        ................
        bbbb........bbbb
        bbbb........bbbb
        .bb..........bb.`],
      eye: [5, 5, `
        .ddd.
        drrrd
        dwrrd
        .ddd.`],
      wash: [7, 13, `
        .g..g.
        .g..g.
        j.gg.j
        ..jj..`],
      wash2: [7, 13, `
        ..gg..
        .j..j.
        .gjjg.
        j....j`],
    },
    poses: {
      idle: [{}, { all: [0, 1], swap: { wash: 'wash2' } }],
      walk: [{}, { swap: { vanes: 'vanes2', wash: 'wash2' } }, { all: [0, 1] }, { all: [0, 1], swap: { vanes: 'vanes2', wash: 'wash2' } }],
      attack: [{ body: [1, 0], eye: [1, 0], vanes: [1, -1] }, { eye: [-0, 1], swap: { vanes: 'vanes2' } }],
      hurt: [{ all: [1, 1], swap: { vanes: 'vanes2' } }],
    },
  },
  {
    name: 'mender',
    about: 'A mender: a spider of alloy, a welding arm up over its back.',
    size: 20,
    mats: { b: ALLOY, h: '#4a4a74:metal+1', l: '#55557e+1', f: '#2e2e4a-1', c: SEAM, w: '#e8ffff!', y: '#a0f0ff!' },
    order: ['farlegs', 'body', 'legs', 'arm'],
    parts: {
      body: [6, 9, `
        ..hhhhh..
        .hhhhhhh.
        ccccccccc
        bbbbbbbbb
        .bbbbbbb.
        ..bbbbb..`],
      legs: [2, 11, `
        ...ll......ll..
        ..l.ll....ll.l.
        ..l...l..l...l.
        .l....l..l....l
        .l....l..l....l
        .l....l..l....l
        ll...ll..ll...l`],
      legs2: [2, 11, `
        ...ll......ll..
        ..l..ll..ll..l.
        .l...l....l..l.
        .l...l....l...l
        l....l....l...l
        l....l....l...l
        l...ll....ll..l`],
      farlegs: [5, 13, `
        f..f...f..f
        f..f...f..f
        f..f...f..f
        f..f...f..f`],
      arm: [2, 3, `
        .y....
        wccl..
        .y.ll.
        .....l
        .....l
        ....ll
        ....l.`],
      armOut: [1, 6, `
        .y.....
        wcclll.
        .y...ll
        ......l`],
    },
    poses: {
      idle: [{}, { arm: [0, 1], body: [0, 0] }],
      walk: [{}, { swap: { legs: 'legs2' }, all: [0, -1], legs: [0, 1], farlegs: [1, 1] }, {}, { swap: { legs: 'legs2' }, farlegs: [-1, 0] }],
      attack: [{ arm: [2, -1] }, { swap: { arm: 'armOut' } }],
      hurt: [{ body: [0, 1], arm: [1, 1] }],
    },
  },
  {
    name: 'mite',
    about: 'An arc mite: a bug of alloy with lightning going over it.',
    size: 16,
    mats: { b: '#4a4a72:metal', h: '#565680:metal+1', l: '#5c5c84', y: '#fff8a0!', z: '#ffe060!', e: '#fff8a0!' },
    order: ['arc', 'legs', 'body'],
    parts: {
      body: [4, 8, `
        ..hhhh..
        .hhhhhh.
        ebbbbbbb
        bbbbbbbb
        .bbbbbb.`],
      legs: [3, 12, `
        .l.l..l.l.
        l..l..l..l
        l..l..l..l`],
      legs2: [3, 12, `
        .l.l..l.l.
        .l.l..l.l.
        l...ll...l`],
      arc: [4, 3, `
        ....y...
        ...y....
        ..yy....
        ...y.z..
        ..y...z.`],
      arc2: [4, 3, `
        ..z.....
        ...z..y.
        ....z.y.
        ...z.yy.
        ....z.y.`],
    },
    poses: {
      idle: [{}, { swap: { arc: 'arc2' } }],
      walk: [{}, { swap: { legs: 'legs2', arc: 'arc2' } }, { arc: [1, 0] }, { swap: { legs: 'legs2' } }],
      attack: [{ arc: [0, -1], body: [1, 0] }, { swap: { arc: 'arc2' }, arc: [-1, -1], body: [-1, 0] }],
      hurt: [{ hide: ['arc'], body: [0, 1] }],
    },
  },
  {
    ...wolf,
    name: 'barrow_hound',
    about: 'A barrow hound: a lean grey shape of a dog, its ribs showing, pale light for eyes.',
    mats: { b: '#82929a', h: '#8c9ca4+1', m: '#74848c', r: '#b4c2c8!', u: '#96a6ae', t: '#6c7c84', l: '#76868e+1', f: '#46525c-1', e: '#c8fbff!', n: '#2a3038!' },
    parts: {
      body: [6, 8, `
        .mmm.b.b...
        mmmbbbbbbb.
        mmbbbbbbbbb
        mmbrbrbrbbb
        mmbrbrbrbbb
        .mmr.r..bbb
        ..m......b.`],
      head: [1, 5, `
        ....h...
        ....hhm.
        ..hehhmm
        nhhhhhmm
        hhhhhmm.
        .h.hum..`],
      tail: [16, 6, `
        ..t
        ..t
        .tt
        .t.
        tt.`],
    },
  },
  {
    name: 'mimic',
    about: 'A mimic: a chest, till you reach for it. The lid gapes on teeth and a tongue.',
    size: 20,
    mats: { b: '#8a5c38:wood', c: '#96683f:wood+1', i: '#7a7a88:metal+1', d: '#3a0c14!', w: '#f4ecd4!', e: '#ffe040!', t: '#d05060', p: '#1c1622!', y: '#d8b040!' },
    order: ['gape', 'lid', 'box', 'tongue'],
    parts: {
      box: [2, 11, `
        cccccccccccccccc
        ciccccccccccccic
        bibbbbbyybbbbbib
        bibbbbbyybbbbbib
        bibbbbbbbbbbbbib
        bibbbbbbbbbbbbib
        bibbbbbbbbbbbbib
        iiiiiiiiiiiiiiii`],
      gape: [3, 7, `
        dddddddddddddd
        dddddddddddddd
        dddddddddddddd
        w.w.w.w.w.w.w.
        wdwdwdwdwdwdwd`],
      lid: [2, 2, `
        ..cccccccccccc..
        .cicccccccccicc.
        ccicepccepcciccc
        ccicepccepcciccc
        iiiiiiiiiiiiiiii
        .w.w.w.w.w.w.w..`],
      lidShut: [2, 6, `
        ..cccccccccccc..
        .cicccccccccicc.
        cciccccccccciccc
        cciccccccccciccc
        iiiiiiiiiiiiiiii`],
      tongue: [4, 10, `
        .tttt.
        tttt..
        ttt...
        .tt...
        .ttt..
        ..tt..`],
      tongueOut: [0, 10, `
        ....tttt
        .tttttt.
        ttt.....
        .t......`],
    },
    poses: {
      idle: [{}, { lid: [0, 1], tongue: [1, 0] }],
      walk: [{ all: [0, -1] }, { lid: [0, 2], tongue: [1, 0] }, { all: [0, -2] }, { lid: [0, 1] }],
      attack: [{ lid: [0, -1], hide: ['tongue'] }, { lid: [0, 2], swap: { tongue: 'tongueOut' } }],
      hurt: [{ swap: { lid: 'lidShut' }, hide: ['tongue', 'gape'] }],
    },
  },
  {
    name: 'egg_sac',
    about: 'An egg sac: a pale lump of webbing, something moving inside.',
    size: 18,
    mats: { b: '#d8cebc', s: '#a89c8a!', d: '#7a6a5a!', w: '#f4eee0!', l: '#c8bea8!' },
    order: ['threads', 'body', 'in'],
    parts: {
      body: [3, 6, `
        ....bbbb....
        ..bbbbbbbb..
        .bbbwbbbbbb.
        .bbwbbbbbbb.
        bbbbbbsbbbbb
        bbsbbbbbbbbb
        bbbbbbbbbsbb
        bbbbsbbbbbbb
        .bbbbbbbbbb.
        ..bbbbbbbb..
        ...bbbbbb...`],
      threads: [1, 12, `
        l..............l
        .l............l.
        ..l..........l..
        .l.l........l.l.
        l..l........l..l`],
      in: [6, 10, `
        .dd..
        dd.d.
        ..d..`],
      in2: [7, 11, `
        d.dd.
        .ddd.
        d....`],
    },
    poses: { idle: [{}, { swap: { in: 'in2' } }], walk: [{}, { swap: { in: 'in2' }, body: [0, -1] }], hurt: [{ body: [1, 0], swap: { in: 'in2' } }] },
  },
  {
    name: 'broodling',
    about: 'A broodling: a spider the size of a hand.',
    size: 16,
    mats: { b: '#5a463c:fur', h: '#66524a+1', l: '#483830', e: '#ff3020!', m: '#a83028!' },
    order: ['legs', 'body', 'head'],
    parts: {
      body: [6, 8, `
        ..bbbb.
        .bbmbbb
        bbbmbbb
        bbbbbbb
        .bbbbb.`],
      head: [2, 10, `
        .hhh.
        ehehh
        hhhhh
        .h.h.`],
      legs: [1, 8, `
        ...l..l..l.l..
        ..l.ll.ll.l.l.
        ..l..l..l...l.
        .l...l..l....l
        .l..l....l...l
        .l..l....l...l
        l...l....l...l`],
      legs2: [1, 8, `
        ..l..l...ll...
        ..l.l.l.l..l..
        .l..l..ll..l..
        .l...l..l...l.
        l....l...l..l.
        l...l....l..l.
        l...l....l.l..`],
    },
    poses: {
      idle: [{}, { head: [0, 1] }],
      walk: [{}, { swap: { legs: 'legs2' }, all: [0, -1], legs: [0, 1] }, {}, { swap: { legs: 'legs2' } }],
      attack: [{ all: [1, -1], legs: [0, 1] }, { head: [-1, 1], swap: { legs: 'legs2' } }],
      hurt: [{ body: [0, 1], head: [1, 1] }],
    },
  },
  {
    name: 'slag_drone',
    about: 'A slag drone: a cage of alloy round a ball of slag, dripping fire.',
    size: 20,
    air: true,
    mats: { b: ALLOY, o: '#ff7a20:glow', y: '#ffd060!', w: '#fff8d0!', r: '#e8501a!', d: '#ff7020@200', j: '#ff9030@110' },
    order: ['drip', 'core', 'cage'],
    parts: {
      core: [5, 4, `
        ...ooo...
        .ooooooo.
        .oywwyoo.
        ooywwyooo
        oooyyoooo
        ooooooooo
        .orooroo.
        ..ooooo..`],
      cage: [2, 1, `
        .......b.......
        .......b.......
        ......bbb......
        ....bb.b.bb....
        ...b...b...b...
        ...b...b...b...
        bbbbbbbbbbbbbbb
        bbbbbbbbbbbbbbb
        ...b...b...b...
        ...b...b...b...
        ....bb.b.bb....
        ......bbb......
        .......b.......`],
      cage2: [2, 1, `
        ..b.........b..
        ...b.......b...
        ....bbbbbbb....
        ....b.....b....
        ...b.......b...
        ...b.......b...
        ..bbbbbbbbbbb..
        ..bbbbbbbbbbb..
        ...b.......b...
        ....b.....b....
        ....bbbbbbb....
        ...b.......b...
        ..b.........b..`],
      drip: [8, 14, `
        d.d
        d..
        ..j
        .j.`],
      drip2: [8, 14, `
        .d.
        .dj
        .j.
        j..`],
    },
    poses: { idle: [{}, { all: [0, 1], swap: { drip: 'drip2' } }], walk: [{}, { swap: { cage: 'cage2', drip: 'drip2' } }, { all: [0, 1] }, { all: [0, 1], swap: { cage: 'cage2', drip: 'drip2' } }], attack: [{ all: [1, -0] }, { all: [-1, 1], swap: { cage: 'cage2' } }], hurt: [{ all: [1, 1] }] },
  },
  {
    name: 'storm_rod',
    about: 'A lightning rod: a spike of alloy wound with copper, its tip crackling.',
    size: 20,
    mats: { b: ALLOY, h: '#55557e:metal+1', c: '#c8923c:metal+1', w: '#ffffff!', y: '#fff8a0!', s: SEAM },
    order: ['rod', 'coil', 'arc'],
    parts: {
      rod: [4, 4, `
        .....hh....
        .....hh....
        .....hh....
        .....hh....
        ....hhhh...
        ....hhhh...
        ....hhhh...
        ....hhhh...
        ....hhhh...
        ....hhhh...
        ..bbbbbbbb.
        .bbsssssbbb
        bbbbbbbbbbb
        bbbbbbbbbbb`],
      coil: [7, 7, `
        .cccc.
        ......
        cccccc
        ......
        cccccc
        ......
        cccccc`],
      arc: [5, 1, `
        ..y.ww..
        y.y.ww.y
        .y.www.y
        ....ww.y`],
      arc2: [5, 1, `
        y...ww.y
        .y..wwy.
        ..ywww..
        .y..ww.y`],
    },
    poses: { idle: [{}, { swap: { arc: 'arc2' } }], walk: [{}, { swap: { arc: 'arc2' } }], hurt: [{ hide: ['arc'] }] },
    times: { idle: 0.24, walk: 0.24 },
  },
  {
    name: 'golem',
    about: 'A Kavorent golem: a hulk of dark alloy, arms like pillars, a light in its chest.',
    size: 36,
    view: 'front',
    mats: { b: '#40406a', h: '#4a4a76', d: '#2a2a48', c: SEAM, w: '#ffffff!' },
    alts: [{ b: '#54405e', h: '#5e4a6a', d: '#382a44', c: '#ff8848!' }],
    sculpt: GOLEM,
    poses: golemPoses,
  },
];
