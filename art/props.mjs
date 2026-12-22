// Beds and trades' benches; and what's found in dungeons, caves and
// blighted ground.
import { block, WOOD } from './kit.mjs';

export const file = 'props';
export const key = 'PROPS';
export const about = 'Beds, trades\' benches, and the furniture of dungeons, caves and blight.';

const FIRE = { f: '#e85a18!', g: '#f8a830!', w: '#fff4c0!' };
const STONE = { s: '#84848c:stone', S: '#a0a0a8:stone+1', x: '#64646e:stone' };
const BONE = { b: '#d8d0b8', B: '#ece6d2+1', x: '#a8a088', k: '#2a2622!' };
const { p, t, q, d, i, y } = WOOD;
// (The same map with some letters for others.)
const re = (m, o) => m.replace(/./g, (c) => o[c] ?? c);

// A bed, by how it's turned and what colour its blanket is (`v`).
const BED = {
  r: `
    .dddddddddddd.
    dttttttttttttd
    dqqqqqqqqqqqqd
    dwwwwwwwwwwwwd
    dwWWWWWWWWWWwd
    dwWWWWWWWWWWwd
    dwwwwwwwwwwwwd
    dAAAAAAAAAAAAd
    daaaaaaaaaaaad
    daaaaaaaaaaaad
    daaaaaaaaaaaad
    daaaaaaaaaaaad
    daaaaaaaaaaaad
    daaaaaaaaaaaad
    daaaaaaaaaaaad
    daaaaaaaaaaaad
    dttttttttttttd
    dppppppppppppd
    dqqqqqqqqqqqqd
    dd..........dd`,
  r2: `
    dttttttttttttd
    daaaaaaaaaaaad
    daaaaaaaaaaaad
    daaaaaaaaaaaad
    daaaaaaaaaaaad
    daaaaaaaaaaaad
    daaaaaaaaaaaad
    daaaaaaaaaaaad
    dAAAAAAAAAAAAd
    dwwwwwwwwwwwwd
    dwWWWWWWWWWWwd
    dwWWWWWWWWWWwd
    dttttttttttttd
    dppppppppppppd
    dppppppppppppd
    dqqqqqqqqqqqqd
    dd..........dd`,
  r1: `
    dtttttttttttt.
    dwwwwAaaaaaaad
    dwWWwAaaaaaaad
    dwWWwAaaaaaaad
    dwWWwAaaaaaaad
    dwWWwAaaaaaaad
    dwWWwAaaaaaaad
    dwWWwAaaaaaaad
    dwWWwAaaaaaaad
    dwWWwAaaaaaaad
    dwwwwAaaaaaaad
    dttttttttttttd
    dppppppppppppd
    dqqqqqqqqqqqqd
    dd..........dd`,
};
BED.r3 = BED.r1.split('\n').map((r) => (/\S/.test(r) ? `    ${[...r.trim()].reverse().join('')}` : r)).join('\n');
const beds = {};
for (const [r, m] of Object.entries(BED)) 'abcd'.split('').forEach((_, v) => {
  const [lo, hi] = [['1', '2'], ['3', '4'], ['5', '6'], ['7', '8']][v];
  beds[v ? `${r}v${v}` : r] = re(m, { a: lo, A: hi });
});

// A flame over a map, three ways.
const FLAMES = [`
  ....f....
  ...ff....
  ...fgf...
  ..ffgff..
  ..fggwf..
  .ffgwggf.
  .fgwwwgf.
  .fgwwwgff
  ..fgwggf.`, `
  .........
  .....f...
  ..f.ff...
  ..ffgf...
  ..fggff..
  .fggwgf..
  .fgwwggf.
  ffgwwwgf.
  .fggwgf..`, `
  ...f.....
  ...f..f..
  ....fff..
  ..f.fgf..
  ..ffggff.
  ..fgwggf.
  .fggwwgf.
  .fgwwwgff
  .ffgwggf.`];
const over = (flame, base, dx = 0) => {
  const F = flame.trim().split('\n').map((r) => r.trim());
  const G = base.trim().split('\n').map((r) => r.trim());
  const w = Math.max(F[0].length, G[0].length);
  const mid = (r) => ('.'.repeat(Math.max(0, Math.floor((w - r.length) / 2) + dx)) + r).padEnd(w, '.').slice(0, w);
  return [...F.map(mid), ...G.map((r) => r.padEnd(w, '.'))].join('\n');
};
const BRAZIER = `
  mMMMMMMMMMMm
  .mccccccccm.
  .mmmmmmmmmm.
  ..mmmmmmmm..
  ...mmmmmm...
  ....mmmm....
  ....mxxm....
  ...m.xx.m...
  ...m.xx.m...
  ..m..xx..m..
  ..m..xx..m..
  .mm.xxxx.mm.`;

const EYE = (n) => {
  const at = ['.oOkO...', '..oOkO..', '...OkOo.', '..oOkO..'][n % 4];
  const row = (m) => m.split('').map((c, j) => (c === '.' ? 'w' : c)).join('');
  return `
    ..WWWWww..
    .WWWwwwww.
    WWwwwwwwww
    Ww${row(at).slice(0, 6)}wv
    Ww${row(at).slice(0, 6)}wv
    wwwwwwwwwv
    .wwwwwwvv.
    ..vwwvvv..
    ....ss....
    ....ss....
    ....ss.s..
    ....sss...
    ...sss....
    .s..ss....
    ..s.ss....
    ...sss....
    ....ss....
    ...ssss...`;
};
const BLOOM = [`
  ....vv....
  ...vVVv...
  ..vVVvvv..
  ..vVvvvx..
  ..vVvvvx..
  ..xvvvxx..
  ...xvvx...`, `
  .o......o.
  .vv.OO.vv.
  .vVvwwvvx.
  .vVvOOvvx.
  ..vVvvvx..
  ..xvvvxx..
  ...xvvx...`, `
  o........o
  vv.OwwO.vv
  vVvOwwOvvx
  .vVvOOvvx.
  .vVvvvvxx.
  ..xvvvxx..
  ...xvvx...`, `
  ..........
  ..v.OO.v..
  .vVvOOvvx.
  .vVvvvvvx.
  ..vVvvvx..
  ..xvvvxx..
  ...xvvx...`].map((b) => `${b}
  ....ss....
  ....ss....
  .v..ss....
  .vs.ss....
  ..ssss..v.
  ....ssss..
  ....ss....
  ....ss....
  ...ssss...`);
const CANDLE = (a, b, c) => `
  ....${b[0]}.....
  ....${b[1]}..${c[0]}..
  .${a[0]}..c..${c[1]}..
  .${a[1]}..c..c..
  .c..c..c..
  .c..C..c..
  .c.cc..c..
  CccCcccCcc
  CCCCCCCCCC`;
const RELIC = (n) => `
  ...yyyyyy...
  ...yYYYYy...
  .TTTTTTTTTT.
  .yyyyyyyyyy.
  ...TsTsxs...
  ...TsTsxs...
  ...xxxxxx...
  ...${[0, 1, 2, 3, 4, 5].map((j) => 'urrr'[(j + n) % 4]).join('')}...
  ...xxxxxx...
  ...TsTsxs...
  ...TsTsxs...
  ...TsTsxs...
  ..TTTTTTTT..
  ..ssssssss..
  TTTTTTTTTTTT
  ssssssssssss`;
const CRYSTAL = (n) => re(`
  ......C.......
  .....CCc......
  .....C1cx.....
  .....CCcx.....
  ..C..CCcx.....
  .CCc.CCcx..C..
  .C2c.C1cx.CCc.
  .CCc.CCcx.C3x.
  .CCcxCCcx.CCx.
  .C2cxCCcxxCCx.
  cCCcxC1cxxC3xc
  xCCcxCCcxxCCxx
  .xxxxxxxxxxxx.`, { 1: n === 0 ? 'w' : 'c', 2: n === 1 ? 'w' : 'c', 3: n === 2 ? 'w' : 'c' });
const BELL = (n) => {
  const s = [0, -1, 0, 1][n];
  const row = (m) => `.dd${s < 0 ? m.slice(1) + '.' : s > 0 ? '.' + m.slice(0, -1) : m}dd.`;
  return `
    ....rrrrrr....
    ..rrrrrrrrrr..
    rrrrrrrrrrrrrr
    .qqqqqqqqqqqq.
    ${row('...ii...')}
    ${row('..oOoo..')}
    ${row('..Oooo..')}
    ${row('.oOooox.')}
    ${row('.oOooox.')}
    ${row('.oOooox.')}
    ${row('oOooooox')}
    ${row('xxxxxxxx')}
    ${row('...ii...')}
    .dd........dd.
    .dd........dd.
    .dd........dd.
    .dd........dd.
    .dd........dd.
    .dd........dd.
    .dd........dd.
    ssss......ssss`;
};

export default [
  block('bed', 'A bed: a pillow, a wool blanket turned down (red, blue, green or violet).', { p, t, q, d, w: '#e0dccc', W: '#f4f0e4+1', 1: '#b03a3a:folds', 2: '#cc6a62+1', 3: '#3a5ab0:folds', 4: '#6a86cc+1', 5: '#3a8a4a:folds', 6: '#68ac74+1', 7: '#8a5aa8:folds', 8: '#ac84c4+1' }, beds, { crafts: true }),
  block('alembic', 'An alembic: a copper still on a stove, dripping into a green flask.', { ...STONE, c: '#c87838:metal+1', C: '#dc9450:metal+1', f: '#e85a18!', g: '#f8a830!', k: '#1e1a1a!', a: '#a8d8e0', v: '#4ab868!', V: '#90e8a0!' }, {
    r: `
      ....CC........
      ...CCCCccc....
      ....cc...cc...
      ...CCcc...cc..
      ..CCCccc...c..
      .CCCccccc..a..
      .CCcccccc.aaa.
      .Cccccccc.aaa.
      .ccccccccaavaa
      ..ccccccaaVvva
      SSSSSSSSaVvvva
      SSSSSSSSSaaaaS
      ssssssssssssss
      sskkkkksssxsss
      sskfgfkssssssx
      xskggfksxsssss
      ssssssssssssxs
      xxxxxxxxxxxxxx`,
  }),
  block('jeweler_bench', 'A jeweller\'s bench: a lens on an arm, a cut stone under it.', { p, t, q, d, m: '#8a8a96:metal+1', l: '#bfe4f0!', L: '#ffffff!', r: '#e04a6a!', R: '#ff9ab0!', y: '#e0b840:metal+1' }, {
    r: `
      ...mmmmm......
      ...m...mm.....
      ...m..lLl.....
      ...m..lll.....
      ...m..........
      tttmtttRrttyyt
      ttmmmttrrttyyt
      tttttttttttttt
      pppppppppppppp
      qqqyqqqqqqyqqq
      .dd........dd.
      .dd........dd.
      .dqqqqqqqqqqd.
      .dd........dd.
      .dd........dd.`,
  }),
  block('grindstone', 'A grindstone on its frame, a crank to turn it.', { ...STONE, d, p, i: '#a8a8b4!' }, {
    r: `
      ....SSSSSS....
      ..SSSssssss...
      .SSssssssssx..
      .Sssssssssxx..
      SSsssxxsssxx..
      Sssssiixssxxii
      Ssssxiixssxxi.
      Sssssxxsssxxi.
      .Ssssssssxxx..
      pppppppppppppp
      pppppppppppppp
      .dd.xxxx..dd..
      .dd.......dd..
      .ddppppppdd...
      .dd.......dd..`,
  }),
  block('tanning_rack', 'A hide laced in a frame to dry.', { d, p: '#8a6238:wood', h: '#c08a58:fur', H: '#d4a474+1', x: '#9a6a40', w: '#e0d4b8!' }, {
    r: `
      pppppppppppp
      dw.w.ww.w.wd
      d.HHhhhhhh.d
      dHHHhhhhhhhd
      dwHHhhhhhhwd
      d.HHhhhxhh.d
      dwHHhhhhhhwd
      d.Hhhhhhhh.d
      dwHhhxhhhhwd
      d.Hhhhhhhh.d
      dhhhhhhhhhhd
      d.hhhhhhhh.d
      dw.w.ww.w.wd
      pppppppppppp
      d..........d
      d..........d
      dd........dd`,
  }),
  block('tackle_bench', 'A tackle bench: a rod across it, floats and a coil of line.', { p, t, q, d, r: '#8a5a2c:wood+1', c: '#e8e0c8', R: '#d0402e!', w: '#ffffff!', b: '#5a8ac0' }, {
    r: `
      .............r
      ...........rr.
      .........rr..c
      .......rr....c
      .....rr......c
      tttrrtttttttRt
      trrttRtcccttwt
      ttttttctttcttt
      ttbbttctttcttt
      ttttttttcccttt
      pppppppppppppp
      .dd........dd.
      .dd........dd.
      .dqqqqqqqqqqd.
      .dd........dd.
      .dd........dd.`,
  }),
  block('sawbench', 'A sawbench: a toothed wheel up through it, a board half cut.', { p, t, q, d, m: '#b8b8c4:metal+1', M: '#e8e8f0!', x: '#6a6a76!', b: '#d8b478:wood+1' }, {
    r: `
      .....MxMxM....
      ....xmmmmmx...
      ...Mmmmmmmmm..
      ...xmmmxmmmx..
      bbbbbbbbbbbbbb
      bbbbbbbbbbbbbb
      tttttttttttttt
      ttttxxxxxxxttt
      pppppppppppppp
      qqqqqqqqqqqqqq
      .dd........dd.
      .dd........dd.
      .dqqqqqqqqqqd.
      .dd........dd.
      .dd........dd.`,
  }),
  block('potting_bench', 'A potting bench: seedlings in their pots, a trowel.', { p, t, q, d, c: '#c0683a', g: '#5aa83e', G: '#80cc58!', e: '#4a3222', m: '#a8a8b4:metal+1' }, {
    r: `
      ..G...G.......
      .gg.G.gG..G...
      ..g.gg.g.gg...
      .cgc.g.cgc....
      .ccc.cgc.c....
      tcccttccctcctm
      tcccttccctcctm
      ttttttcctttttd
      pppppppppppppp
      qqqqqqqqqqqqqq
      .dd........dd.
      .deeeeeeeeeed.
      .dqqqqqqqqqqd.
      .dd........dd.
      .dd........dd.`,
  }),
  block('rock_crusher', 'A rock crusher: an iron ram over a stone trough.', { ...STONE, i: '#5a5a66:metal', I: '#7c7c8a:metal+1', d: '#7a5430:wood', o: '#c87a3a!', y: '#e8c050!' }, {
    r: `
      ...IIIIII...
      ...iiiiii...
      .....dd.....
      .....dd.....
      .....dd.....
      .....dd.....
      ...iiiiii...
      ..IIIIIIII..
      SS.s.osx.sSS
      SSsxossysxSS
      SSSSSSSSSSSS
      ssssssssssss
      sxssssssxsss
      ssssxsssssxs
      xxxxxxxxxxxx`,
  }),
  block('bell', 'A bronze bell under its own little roof.', { r: '#a84a32:scales', d: '#6a4a2a:wood', q: '#50361e:wood', i: '#4a4a54:metal', o: '#c89030:metal', O: '#e8b850:metal+1', x: '#96641c:metal', s: '#7a7a84:stone' }, {
    r: BELL(0),
    s1: [0, 1, 2, 3].map(BELL),
  }),
  block('rock', 'A boulder, mossed on one side.', { ...STONE, g: '#6a8a44' }, {
    r: `
      ....SSSSS...
      ..SSSSSsss..
      .SSSssssssx.
      SSssssxsssxx
      Sssssssssxxx
      gsssssssxxxx
      ggssxssxxxx.
      .gggxxxxxx..`,
    v1: `
      ...SSSS.....
      ..SSSsssss..
      .SSssssxsss.
      .Sssssssssxx
      SSsxsssssxxx
      Sssssssxxxxx
      .sssxxxxxxgg`,
    v2: `
      .....SSSSS....
      ...SSSssssss..
      ..SSSsssxsssx.
      .SSssssssssxx.
      SSsssxsssssxxx
      Ssssssssssxxxx
      gsssssxsxxxxx.
      gggsxxxxxxxxg.`,
    v3: `
      ....SSS.......
      ..SSSsss......
      .SSssssxx.SS..
      .SssxsssxSSsx.
      SsssssssxSssxx
      Ssssxssxxsssxx
      .gssxxxxxsxxx.
      ..ggxxxxxxxgg.`,
  }),
  block('coffin', 'A coffin, a cross on its lid; or its lid shoved half off.', { d: '#6a4a2a:wood', t: '#805c38:wood+1', q: '#50361e:wood', y: '#c8b880:metal+1', k: '#120c0a!', b: '#d8d0b8' }, {
    r: `
      .tttttttttttt.
      ttttttttttyttt
      ttttttttttyttt
      ttyyyyyyyyyyyt
      ttttttttttyttt
      .ttttttttttt..
      .dddddddddddd.
      dddqddddddqddd
      ddddddqddddddd
      qqqqqqqqqqqqqq`,
    r1: `
      ..tttttt..
      .tttyyttt.
      tttyyyyttt
      tttyyyyttt
      ttttyytttt
      ttttyytttt
      ttttyytttt
      ttttyytttt
      .tttyyttt.
      .tttttttt.
      .tttttttt.
      ..tttttt..
      ..dddddd..
      ..qqqqqq..`,
    r3: `
      ..tttttt..
      .tttyyttt.
      tttyyyyttt
      tttyyyyttt
      ttttyytttt
      ttttyytttt
      ttttyytttt
      ttttyytttt
      .tttyyttt.
      .tttttttt.
      .tttttttt.
      ..tttttt..
      ..dddddd..
      ..qqqqqq..`,
    s1: `
      ......ttttttt.
      ....tttttyttt.
      ...ttyyyyyyyt.
      .dkkttttttttt.
      dkkkkkttttt...
      dkbbkkkkkkkkkd
      dkbbbkbkbkbbkd
      dkkkkkkkkkkkkd
      .dddddddddddd.
      ddddqdddddqddd
      ddddddddqddddd
      qqqqqqqqqqqqqq`,
    r1s1: `
      ..dddddd....
      .dkkkkkttt..
      dkkbbkkttttt
      dkkbbktttytt
      dkkkkkttyyyt
      dkbbbkttyyyt
      dkkbkktttytt
      dkbbbktttytt
      .kkbkkttttt.
      .dkkkkkttt..
      .dkkkkkkd...
      ..dddddd....
      ..qqqqqq....`,
    r3s1: `
      ....dddddd..
      ..tttkkkkkd.
      tttttkkbbkkd
      ttytttkbbkkd
      tyyyttkkkkkd
      tyyyttkbbbkd
      ttytttkkbkkd
      ttytttkbbbkd
      .tttttkkbkk.
      ..tttkkkkkd.
      ...dkkkkkkd.
      ....dddddd..
      ....qqqqqq..`,
  }),
  block('sarcophagus', 'A sarcophagus, whoever\'s in it carved on the lid; or its lid slid aside.', { ...STONE, X: '#4e4e58:stone', w: '#c4c0b0:stone+1', k: '#120c0a!', b: '#d8d0b8' }, {
    r: `
      .SSSSSSSSSSSS.
      SSwwSwwwwwwwSS
      SwwwwwxxwwwwwS
      SSwwSwwwwwwwSS
      SSSSSSSSSSSSSS
      xxxxxxxxxxxxxx
      ssssssssssssss
      sXXsXXXXXXsXXs
      sXssXssssXssXs
      sXssXssssXssXs
      sXssXXXXXXssXs
      ssssssssssssss
      xxxxxxxxxxxxxx
      SSSSSSSSSSSSSS`,
    r1: `
      .SSSSSSSS.
      SSSwwwwSSS
      SSSwwwwSSS
      SSSSwwSSSS
      SSwwwwwwSS
      SSwwxxwwSS
      SSwwwwwwSS
      SSSwwwwSSS
      SSSwwwwSSS
      SSSwwwwSSS
      SSSSSSSSSS
      xxxxxxxxxx
      ssssssssss
      sXXXXXXXXs
      ssssssssss
      xxxxxxxxxx`,
    r3: `
      .SSSSSSSS.
      SSSwwwwSSS
      SSSwwwwSSS
      SSSSwwSSSS
      SSwwwwwwSS
      SSwwxxwwSS
      SSwwwwwwSS
      SSSwwwwSSS
      SSSwwwwSSS
      SSSwwwwSSS
      SSSSSSSSSS
      xxxxxxxxxx
      ssssssssss
      sXXXXXXXXs
      ssssssssss
      xxxxxxxxxx`,
    s1: `
      ......SSSSSSSS
      .....SwwwwwwSS
      ....SSwwxxwwSx
      Skkkxxxxxxxxx.
      Skkbbkkkkkkkks
      Skbbbkbbkbbkks
      Skkkkkkkkkkkks
      xxxxxxxxxxxxxx
      ssssssssssssss
      sXXsXXXXXXsXXs
      sXssXssssXssXs
      sXssXXXXXXssXs
      ssssssssssssss
      xxxxxxxxxxxxxx`,
  }),
  block('lever', 'A lever in an iron-bound block.', { s: '#6a6a76:metal', S: '#8a8a96:metal+1', x: '#4a4a56', d: '#8a6238:wood', r: '#c83028:wet', R: '#e85a48:wet+1' }, {
    r: `
      .RR.......
      RRrr......
      .rrd......
      ..dd......
      ...dd.....
      ...dd.....
      ....dd....
      ....dd....
      .SSSSxSSS.
      SSSxxxxSSS
      ssssssssss
      xxxxxxxxxx`,
    s1: `
      .......RR.
      ......RRrr
      ......drr.
      ......dd..
      .....dd...
      .....dd...
      ....dd....
      ....dd....
      .SSSxSSSS.
      SSSxxxxSSS
      ssssssssss
      xxxxxxxxxx`,
  }),
  block('brazier', 'A brazier: an iron basket on three legs, coals in it.', { m: '#4a4a56:metal', M: '#6a6a78:metal+1', x: '#33333c:metal', c: '#3a3230', e: '#5a5048', ...FIRE }, {
    r: BRAZIER.replace('mccccccccm', 'mceccecccm'),
    s1: FLAMES.map((f) => over(f, BRAZIER.replace('mccccccccm', 'mfgfggfgfm'))),
  }),
  block('urn', 'A lidded urn of ashes.', { c: '#8a7560:slab', C: '#a08a72:slab+1', x: '#6a5846', o: '#a8643e', O: '#bc7850+1', X: '#824a2c' }, Object.fromEntries([['r', {}], ['r1', { c: 'o', C: 'O', x: 'X' }], ['r3', { c: 'o', C: 'O', x: 'X' }]].map(([k, o]) => [k, re(`
      ....CC....
      ...CCcc...
      ..xxxxxx..
      ..CCCccc..
      ...Cccc...
      ..CCcccc..
      .CCCccccc.
      CCCccccccc
      CxCxcxcxcx
      xCxcxcxcxc
      CCcccccccc
      .Cccccccc.
      ..ccccccx.
      ...xxxx...`, o)]))),
  block('candles', 'Stubs of candles, guttering in their own wax.', { c: '#e8e0c8', C: '#cfc6ac', f: '#ff9030!', g: '#ffe070!' }, {
    r: [CANDLE('fg', 'fg', 'fg'), CANDLE('.g', 'fg', '.g'), CANDLE('fg', '.g', 'fg')],
  }),
  block('skull_pile', 'A heap of skulls.', BONE, {
    r: `
      .....BBBB.....
      ....BBBbbb....
      ....BkbbkB....
      ....bkbbkb....
      ..BBBbkbBBBB..
      .BBbbbBBbbbbb.
      .BkbkbBkbbkbb.
      .bkbkbbkbbkbx.
      BBBkBBBBkBBBBB
      BbbbBBBbbbBbbb
      kbkbBkbbkbkbbk
      kbkbbkbbkbkbbk
      bkbxxbbkbxxbkb
      xxxxxxxxxxxxxx`,
  }),
  block('mine_cart', 'An ore cart on its rails, a load in it.', { m: '#5a5a66:metal', M: '#7a7a88:metal+1', x: '#40404a:metal', k: '#33333a:stone', K: '#4a4a52:stone+1', o: '#d8a840!', c: '#c87a3a!', d: '#6a4a2a:wood', r: '#8a8a96:metal+1' }, {
    r: `
      ....KKkKK.....
      ..KKkoKKkcKK..
      .KKoKkKKKkkKo.
      MMMMMMMMMMMMMM
      mmmmmmmmmmmmmm
      .mmxmmmmmmxmm.
      .mmxmmmmmmxmm.
      .mmxmmmmmmxmm.
      ..mxmmmmmmxm..
      ..mmmmmmmmmm..
      ..xxxxxxxxxx..
      ..rMr....rMr..
      ..MxM....MxM..
      rrrrrrrrrrrrrr
      .dd...dd...dd.`,
  }),
  block('stalagmite', 'A stalagmite, still dripped on.', { s: '#686460:stone', S: '#84807a:stone+1', x: '#4a4642:stone', b: '#74665a:stone', B: '#8e8072:stone+1', X: '#524840:stone' }, Object.fromEntries([['r', {}], ['r1', { s: 'b', S: 'B', x: 'X' }], ['r3', { s: 'b', S: 'B', x: 'X' }]].map(([k, o]) => [k, re(`
      .....S......
      .....Sx.....
      ....SSx.....
      ....Ssx.....
      ....Ssx.....
      ....Ssxx....
      ...SSssx....
      ...Ssssx....
      ...Ssssx....
      ...Sxssx.S..
      ..SSsssxxSx.
      ..Ssssssxsx.
      ..Ssssxsxsx.
      ..Sssssxxsx.
      .SSssssxSsx.
      .Sssxsssxssx
      .Ssssssxxssx
      SSssssssxssx
      Ssssxssxxxxx`, o)]))),
  block('glowshroom', 'Glowcaps: pale toadstools that light the dark.', { g: '#5cd0b8', G: '#8cecd8+1', w: '#ffffff!', c: '#d0e4dc', x: '#3a9888', l: '#a0f8e0!' }, {
    r: [`
      ......GGGg....
      .....GwGGgg...
      ....GGGGGggg..
      ..GG.xxxxxx...
      .GwGg..cc.....
      GGGggg.cc.GG..
      .xxxx..cc.wGg.
      ..cc...cc.xxx.
      ..cc...cc..c..
      ..cc...cc..c..`, `
      ......GwGg....
      .....GwwGgg...
      ....GGwGGgGg..
      ..Gw.llllll...
      .GwGg..cc.....
      GGwggg.cc.Gw..
      .llll..cc.wGg.
      ..cc...cc.lll.
      ..cc...cc..c..
      ..cc...cc..c..`],
  }),
  block('powder_keg', 'A keg of black powder, a fuse in its bung.', { p: '#8a6238:wood', t: '#a4784a:wood+1', q: '#6c4a28:wood', i: '#5a5a66:metal+1', k: '#2a2620!', w: '#e8e0c8!', c: '#c8b080!', o: '#ff9030!' }, {
    r: `
      .......o....
      ......c.....
      .....c......
      .....c......
      ..tttttttt..
      .iiiiiiiiii.
      .ppqppqppqp.
      pppqppqppqpp
      ppkkkkkkkkpp
      ppkkwwwwkkpp
      ppkwkwwkwkpp
      ppkkwwwwkkpp
      ppkkkwwkkkpp
      ppkkkkkkkkpp
      pppqppqppqpp
      .iiiiiiiiii.
      ..pppppppp..`,
  }),
  block('rubble', 'Rubble, come down from above.', { ...STONE }, {
    r: `
      ....SSS.......
      ...SSssx..SS..
      SS.Sssxx.SSsx.
      SsxsxxxSSsssxx
      sxxSSSsSsxsxxx
      .xSSsssxxxxxs.`,
    r1: `
      ........SS....
      ..SS...SSsx...
      .SSsx.SSsssx..
      SSsssxSssxsxS.
      SsxssxxsssxxSs
      .xxxxxSSxxxxxx`,
    r3: `
      ........SS....
      ..SS...SSsx...
      .SSsx.SSsssx..
      SSsssxSssxsxS.
      SsxssxxsssxxSs
      .xxxxxSSxxxxxx`,
  }),
  block('bone_throne', 'A throne of bones: a skull at its head, ribs for arms.', { ...BONE, r: '#7a1e1e:folds', R: '#9a3030+1' }, {
    r: `
      B............B
      BB..........BB
      .BB..BBBB..BB.
      ..BBBBBBbbBB..
      ...BBkkbkkb...
      ...BBkkbkkb...
      ..BBBBbkbbbb..
      ..BbBkbkbkbb..
      ..Bbxxxxxxbb..
      ..BbBBBBbbbb..
      ..Bbxxxxxxbb..
      ..BbBBBBbbbb..
      ..Bbxxxxxxbb..
      ..BbBBBBbbbb..
      ..Bbxxxxxxbb..
      BBBbBBBBbbbBBB
      BbBbxxxxxxbBbb
      BbBRRRRRRRRBbb
      BbRRRRRRRRRRbb
      BbrrrrrrrrrrBb
      xxrrrrrrrrrrxx
      BBBBBBBBBBBBBB
      BkbkBkbkBkbkBb
      BbbbBbbbBbbbBb
      xbxbxbxbxbxbxb
      BBBBBBBBBBBBBB
      BkbkBkbkBkbkBb
      BbbbBbbbBbbbBb
      xbxbxbxbxbxbxb
      xxxxxxxxxxxxxx`,
  }, { h: 40 }),
  block('gong', 'A bronze gong in a frame.', { d: '#6a4a2a:wood', t: '#805c38:wood+1', o: '#c89838:metal', O: '#e4b858:metal+1', x: '#9a6e24:metal', i: '#8a7a5a!', w: '#fff0b0!' }, Object.fromEntries([['r', 'O'], ['s1', 'w']].map(([k, h]) => [k, `
      tttttttttttttt
      .dd.i....i.dd.
      .dd.i....i.dd.
      .dd.oOOOoo.dd.
      .ddoOOooooodd.
      .doOOoxxoooxd.
      .doOoxOOxooxd.
      .doOxOhOOxoxd.
      .dooxOOOOxoxd.
      .dooxOOOOxoxd.
      .doooxOOxooxd.
      .dooooxxoooxd.
      .ddooooooxxdd.
      .dd.oooxxx.dd.
      .dd........dd.
      .dd........dd.
      .dd........dd.
      dddd......dddd`.replace(/h/g, h)]))),
  block('void_bloom', 'A voidbloom: a bulb of violet light that opens and shuts.', { v: '#8242aa', V: '#a868cc+1', x: '#5a2a7e', O: '#e090ff!', o: '#c070ff!', w: '#ffffff!', s: '#54446a' }, { r: BLOOM }),
  block('glow_crystal', 'A cluster of violet crystal, lit from inside.', { c: '#8a4ee0!', C: '#b684f4!', x: '#5a2e9a!', w: '#f4e8ff!' }, { r: [0, 1, 2].map(CRYSTAL) }),
  block('eye_stalk', 'An eye on a stalk. It looks about.', { w: '#e8dce8', W: '#fbf4fb+1', v: '#c4a8c8', O: '#8a2ad0!', o: '#b468e8!', k: '#0a0610!', s: '#5a4870' }, { r: [0, 1, 2, 3].map(EYE) }),
  block('spikes', 'An iron plate full of holes; or the points up out of them.', { m: '#4e4e5a:metal', M: '#6a6a78:metal+1', k: '#121216!', s: '#a8a8b6', S: '#e0e0ea!', x: '#74747f!' }, {
    r: `
      MMMMMMMMMMMMMM
      mmmmmmmmmmmmmm
      mmkkmmkkmmkkmm
      mmkkmmkkmmkkmm
      mmmmmmmmmmmmmm
      mmmmmmmmmmmmmm
      mmkkmmkkmmkkmm
      mmkkmmkkmmkkmm
      mmmmmmmmmmmmmm
      mmmmmmmmmmmmmm`,
    s1: `
      ..S...S...S...
      ..S...S...S...
      ..Sx..Sx..Sx..
      ..Sx..Sx..Sx..
      ..Sx..Sx..Sx..
      ..Sx..Sx..Sx..
      MMSxMMSxMMSxMM
      mmSxmmSxmmSxmm
      mmSxmmSxmmSxmm
      mmSxmmSxmmSxmm
      mmSxmmSxmmSxmm
      mmSxmmSxmmSxmm
      mmSxmmSxmmSxmm
      mmSxmmSxmmSxmm
      mmmmmmmmmmmmmm
      mmmmmmmmmmmmmm`,
  }),
  block('satchel', 'Your pack, tipped over where you fell.', { l: '#8e5e36:folds', L: '#a8764a:folds+1', x: '#684326', y: '#e8c860!', r: '#e04040!', s: '#c8c8d8!', w: '#fff4c0!' }, {
    r: [`
      ...LLLL.......
      ..LxxxLL......
      .LLLLLLLL.....
      LLLLlllllx....
      LllyylllxxL.s.
      xlllllllxxyys.
      .xllllxxr.yyss`, `
      ...LLLL.....w.
      ..LxxxLL...www
      .LLLLLLLL...w.
      LLLLlllllx....
      LllyylllxxL.s.
      xlllllllxxyys.
      .xllllxxr.yyss`],
  }),
  block('relic', 'A pedestal for a relic, runes kindling round it.', { s: '#a8a294:stone', T: '#ccc6b4:stone+1', x: '#7e786c:stone', y: '#c89a34:metal', Y: '#f0c860:metal+1', r: '#7a5aa8!', u: '#f0d8ff!' }, { r: [0, 1, 2, 3].map(RELIC) }),
];
