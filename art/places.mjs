// What stands on the islands, aboard ship, in the havens, and in a city's
// quarters: their lamps and guns, statues, benches and stones.
import { block, mirror, rowsOf, WOOD } from './kit.mjs';

export const file = 'places';
export const key = 'PLACES';
export const about = 'What stands on the islands, aboard ship, in havens and in a city\'s quarters.';

const FIRE = { f: '#e85a18!', g: '#f8a830!', w: '#fff4c0!' };
const STONE = { s: '#8a8a92:stone', S: '#a4a4ac:stone+1', x: '#6a6a72:stone' };
const OLD = { s: '#8a8c84:stone', S: '#a4a69c:stone+1', x: '#686a62:stone', k: '#4a4c46!', g: '#6a8a4a' };
const MARBLE = { m: '#d6d2c8:slab', M: '#ece8de:slab+1', x: '#b0aca2:slab', k: '#8a867c!' };
const BRASS = { b: '#c08f34:metal', B: '#e0b450:metal+1', c: '#8a6420:metal' };
const PAPER = { w: '#e8dcb8', W: '#f4ecd4+1', l: '#7a6a52!' };
const { p, t, q, d, i } = WOOD;
const OAK = { p: '#8a6238:wood', t: '#a87c4a:wood+1', q: '#6c4a28:wood', d: '#50361e:wood' };
const DARK = { p: '#5c3c28:wood', t: '#765038:wood+1', q: '#46301f:wood', d: '#36221a:wood' };
const sides = (front, side) => ({ r: front, r1: side, r3: mirror(side) });
const put = (rows, at) => rows.map((r, y) => [...r].map((c, x) => at(x, y, c)).join(''));

const GUN = {
  r: `
    .....iiii.....
    ....iIIIii....
    ...iIkkkkii...
    ...iIkkkkii...
    ...iikkkkii...
    ....iiiiii....
    .pp..iiii..pp.
    .tttttttttttt.
    tppppppppppppt
    ppqqqqqqqqqqpp
    .ddd......ddd.
    ddidd....ddidd
    ddddd....ddddd
    .ddd......ddd.`,
  r2: `
    ......ii......
    .....iIIi.....
    ....iIIIii....
    ....iIiiii....
    ....iiiiii....
    .....iiii.....
    .pp..iiii..pp.
    .tttttttttttt.
    tppppppppppppt
    ppqqqqqqqqqqpp
    .ddd......ddd.
    ddidd....ddidd
    ddddd....ddddd
    .ddd......ddd.`,
  r1: `
    ..iiii........
    .iIIIIIiiiiii.
    iiIIIIIIIIIIkk
    iiiiiiiiiiiikk
    .iiiiiiiiiiii.
    ..iitii.......
    .tttttttttt...
    .ppppppppppp..
    .pqqqqqqqqqpp.
    .ddd.....ddd..
    ddidd...ddidd.
    ddddd...ddddd.
    .ddd.....ddd..`,
};
GUN.r3 = mirror(GUN.r1);
const GUNMETAL = { i: '#3e3e48:metal', I: '#5a5a68:metal+1', k: '#0c0c12!' };

// A globe: the lands go round with `n`.
const LAND = ['..gg....ooo.....gggg....', '.gggg..ooooo...gggggg...', 'ggggg..oooooo..ggoogg...', '.ggg....oooo....gooo..g.', '..gg.....ooo.....oo..gg.', '...gg....oo......o....g.', '...g.....o............'];
const GLOBE = (n) => {
  const base = rowsOf(`
    ....BBbb....
    ..BBaaaabb..
    .BaAAaaaabb.
    .BAAaaaaaab.
    BbAaaaaaaabb
    BaAaaaaaaaab
    Baaaaaaaaaab
    Bbaaaaaaaabb
    .baaaaaaaab.
    .bbaaaaaabb.
    ..bbaaaabb..
    ....bbbb....
    .....bb.....
    .....dd.....
    ...dddddd...
    ..dddddddd..`);
  return put(base, (x, y, c) => {
    if ((c !== 'a' && c !== 'A') || y < 2 || y > 8) return c;
    const l = LAND[y - 2][(x + n * 6) % 24];
    return l && l !== '.' ? l : c;
  });
};
const LECTERN = (a, b) => `
  ............${a}.
  ............${b}.
  .WWWW..wwww.c.
  WWWWWWwwwwwwc.
  WllllWwllllwc.
  WWWWWWwwwwwwtt
  WlllWWwlllwwpp
  WWWWWWwwwwwwpp
  rrrrrrrrrrrrpp
  .qqqqqqqqqqqq.
  ......pp......
  ......pp......
  ......pp......
  ......pp......
  .....pppp.....
  ...tttttttt...
  ...dddddddd...`;
const SKEP = (n) => {
  const m = `
    .....HH.....
    ....HHhh....
    ...HHhhhh...
    ...ssssss...
    ..HHHhhhhh..
    ..HHhhhhhh..
    .ssssssssss.
    .HHHhhhhhhh.
    .HHhhhhhhhh.
    ssssssssssss
    HHHhkkkkhhhh
    HHhhkkkkhhhh
    ssssssssssss
    pppppppppppp
    .d........d.
    .d........d.`;
  const bees = [[[0, 2], [10, 4]], [[1, 4], [11, 1]]][n];
  return put(rowsOf(m), (x, y, c) => (bees.some(([bx, by]) => bx === x && by === y) ? 'y' : c));
};
const FLAMELET = ['fg', '.g', 'fg'];
const AMPHORA = `
  ..OOO.........
  ..ooo.........
  .oOooo........
  .o.oo.o..UUu..
  .oOooo...uuu..
  .OOoooo.UUuuu.
  .OOoooo.wwwwww
  .wkwkwk.UUuuuu
  .kwkwkw.UUuuuv
  .OOooox..uuuv.
  ..Oooox.yy....
  ..ooox.YYyyy..
  ...oo..Yyyyy..
  ..oooo..yyyy..`;
const PEW = `
  tt........
  pp........
  pp........
  pp........
  pp........
  pp........
  pp........
  ptttttttt.
  ppppppppp.
  pqqqqqqqq.
  pp.....pp.
  pp.....pp.
  pp.....pp.
  pp.....pp.
  ppp...ppp.`;
const TOWER = (leaf) => [1, 40 - 1 - leaf.length - 8, [...leaf, ...rowsOf(`
  ......dd......
  ......dd......
  ..cccccccccc..
  ..rrrrrrrrrr..
  ...rrrrrrrr...
  ...xxxxxxxx...
  ...rrrrrrrr...
  ....rrrrrr....`)]];
const DUMMY = `
  .....tttt.....
  .....pppp.....
  .....tppq.....
  .....tppq.....
  tt...tppq...tt
  .ttt.tppq.ttt.
  ...tttppqtt...
  .....tppq.....
  .....tppq.....
  .....tppqttttt
  .....tppqqqqqq
  .....tppq.....
  .....tppq.....
  .....tppq.....
  .....tppq.....
  .....tppqtt...
  .....tppq.tt..
  .....tppq..tt.
  .....tppq..tt.
  .....tppq..t..
  .....tppq.....
  .....tppq.....
  ..tttttttttt..
  ..qqqqqqqqqq..
  ..dd......dd..
  ..dd......dd..
  ..dd......dd..
  .ddd......ddd.`;
const HERO = `
  ..........M...
  ..........M...
  .....rrr..M...
  ....rrrrr.M...
  ....MMMM..M...
  ....MMmm..M...
  ....Mkkm.xxx..
  ....MMmm..mm..
  .....MM..mm...
  .MMMMMMMmmm...
  MMmmmMMmmm....
  MmmmmMMmmm....
  MmkmmMMmmx....
  MmmmmMMmmx....
  MmmmmMmmxx....
  .Mmm.xxxxx....
  ..mx.MmmMmx...
  .....MmxMmx...
  .....Mmx.mmx..
  .....Mmx.mmx..
  ....MMm..mmx..
  ....Mmx...mmx.
  ....mmx...mmmx
  .MMMMMMMMMMMM.
  MMMMMMMMMMMMMM
  mmmmmmmmmmmmmm
  .mmmmggggmmmm.
  .mmmgmmmmgmmm.
  .mmmgmmmmgmmm.
  .mmmmgmmgmmmm.
  .mmmmmggmmmmm.
  xxxxxxxxxxxxxx`;

export default [
  // ------------------------------------------------ the islands
  block('ash_brazier', 'An Ashborn brazier: black glass on a carved foot.', { m: '#403a42:stone', M: '#5c545e:stone+1', x: '#2c282e:stone', o: '#e8702a!', c: '#4a403e', ...FIRE }, {
    r: `
      .MMMMMMMMMM.
      MccccccccccM
      mmmmmmmmmmmm
      .mmommmmomm.
      ..mmmoommm..
      ....mmmm....
      ....mxxm....
      ....mxxm....
      ....mxxm....
      ...mmmmmm...
      ..xxxxxxxx..`,
    s1: [`
      .....f......
      .....ff.....
      ...f.fgf....
      ...ffggff...
      ..fggwwgf...
      ..fgwwwggf..
      .MMfgwwgfMM.
      MffggwwgggfM
      mmmmmmmmmmmm
      .mmommmmomm.
      ..mmmoommm..
      ....mmmm....
      ....mxxm....
      ....mxxm....
      ....mxxm....
      ...mmmmmm...
      ..xxxxxxxx..`, `
      ............
      ......f.....
      .....ff.f...
      ...ffgfff...
      ...fgwwggf..
      ..fggwwwgf..
      .MMfgwwgfMM.
      MfggwwwggffM
      mmmmmmmmmmmm
      .mmommmmomm.
      ..mmmoommm..
      ....mmmm....
      ....mxxm....
      ....mxxm....
      ....mxxm....
      ...mmmmmm...
      ..xxxxxxxx..`],
  }),
  block('glass_lamp', 'A lamp of fire-glass on a basalt post.', { m: '#4a444c:stone', M: '#645c66:stone+1', x: '#332e36:stone', b: '#b87a34:metal+1', o: '#e8781e!', a: '#ffb040!', w: '#fff4c0!' }, {
    r: `
      ....bb....
      ..bbbbbb..
      .bbbbbbbb.
      ..boaaob..
      ..boawab..
      ..bawwab..
      ..bawwab..
      ..bawwab..
      ..boawob..
      ..booaob..
      .bbbbbbbb.
      ...MMmm...
      ....Mm....
      ....Mm....
      ....Mm....
      ....Mm....
      ...Mmmx...
      ....Mm....
      ....Mm....
      ....Mm....
      ....Mm....
      ....Mm....
      ....Mm....
      ....Mm....
      ....Mm....
      ....Mm....
      ....Mm....
      ....Mm....
      ....Mm....
      ....Mm....
      ...Mmmx...
      ..MMmmmx..
      .xxxxxxxx.`,
  }, { h: 40 }),
  block('fog_lantern', 'A bog lantern hung off a crooked post.', { p: '#5a5442:wood', t: '#746c56:wood+1', d: '#403c30:wood', i: '#46544c:metal+1', a: '#8ae0a0!', w: '#e8ffe8!' }, {
    r: `
      ....tttttt...
      ...ttppppptt.
      ..ttpp.....i.
      ..tp......iii
      ..tp.....iiii
      ..tpp....iaai
      ..tp.p...iawi
      ..tp..p..iwwi
      ..tp...ppiawi
      ..tp.....iiii
      ..tp......ii.
      ..tp.........
      ..tp.........
      ..tpp........
      ...tp........
      ...tp........
      ...tp........
      ...tp........
      ...tp........
      ..ttp........
      ..tp.........
      ..tp.........
      ..tp.........
      ..tp.........
      ..tp.........
      ..tp.........
      ..tp.........
      ..tp.........
      ..tp.........
      ..tp.........
      ..tp.........
      ..tpp........
      .ttppd.......
      ddddddd......`,
  }, { h: 40 }),
  block('giant_clam', 'A giant clam, agape: a pearl on its tongue.', { s: '#b8a49c:slab', S: '#d4c4ba:slab+1', x: '#94807a', r: '#d86a9a', R: '#f09aba+1', k: '#5a2440', w: '#ffffff!' }, {
    r: `
      ...SS..SS.....
      .SSSssSSssSs..
      SSssxSssxssxs.
      SsxssxsssxssxS
      .SxskkkkkkxsS.
      ..kkRRRRRRkk..
      ..kRRrwwrRRk..
      .SkrrrwwrrrkS.
      SSxSSrrrrSSxsS
      SsxsSsxSsxssxs
      .xsxsxssxsxsx.
      ..xxxxxxxxxx..`,
  }),
  block('millstone', 'A millstone standing by its bed, flour spilt.', { ...STONE, k: '#3a3a42!', p: OAK.p, t: OAK.t, f: '#ece4d0' }, {
    r: `
      ....SSSSS.....
      ..SSSsssss....
      .SSxssssxss...
      .SssxssxssxS..
      SSsssxxssssx..
      SssskkkksssxS.
      SxxxkkkkxxxxS.
      SssskkkksssxS.
      SssssxxsssxxS.
      .SssxssxssxS..
      .ssxssssxsxx..
      ..sssssssxx.f.
      ttttttttttttff
      pppppppppppfff`,
  }),
  block('spore_bed', 'A bed of spores: red caps and glowing ones.', { p: '#5a4632:wood', t: '#746048:wood+1', e: '#33261e', r: '#b83a30', R: '#d8584a+1', w: '#f4ece0!', c: '#e0d8c4', g: '#5cd0b8!', G: '#a0f0dc!' }, {
    r: [`
      ....RRR.......
      ...RwRrr......
      ..RRRRwrr.GG..
      ..cccccc.GGgg.
      .RR..cc...cc..
      RwRr.cc.GG.cRR
      .cc..cc.gggRwr
      .cc..cc..c..c.
      eeeeeeeeeeeeee
      tttttttttttttt
      pppppppppppppp
      pppppppppppppp
      tttttttttttttt`, `
      ....RRR...G...
      ...RwRrr......
      ..RRRRwrr.GG..
      ..cccccc.gGGg.
      .RR..cc.G.cc..
      RwRr.cc.gG.cRR
      .cc..cc.GggRwr
      .cc..cc..c..c.
      eeeeeeeeeeeeee
      tttttttttttttt
      pppppppppppppp
      pppppppppppppp
      tttttttttttttt`],
  }),
  block('pearl_table', 'A pearler\'s table: shells opened, a dish of pearls, a basket.', { p: '#a89e88:wood', t: '#c8bea6:wood+1', d: '#86806c:wood', s: '#d8a0a8', S: '#f0c8c8+1', w: '#ffffff!', o: '#c8a860:scales' }, {
    r: `
      ..SSS....SSS..
      .SsSsS..SsSsS.
      .sswss..sswss.
      tttttttttttttt
      ttwwtttttttwtt
      tttttttttttttt
      pppppppppppppp
      .dd........dd.
      .dd........dd.
      .dd.oooooo.dd.
      .dd.owwowo.dd.
      .dd.oooooo.dd.
      .dd..oooo..dd.`,
  }),
  // ------------------------------------------------ the far lands
  block('whale_rib', 'A whale\'s rib, standing out of the ground.', { b: '#e0d8c0', B: '#f2ecda+1', x: '#b4aa90' }, (() => {
    const m = `
      ........B...
      .......BBb..
      ........Bb..
      ........Bbb.
      .........Bb.
      .........Bbb
      ..........Bb
      ..........Bb
      ..........Bb
      ..........Bb
      ..........Bb
      ..........Bb
      ..........Bb
      ..........Bb
      ..........Bb
      .........Bbb
      .........Bb.
      .........Bb.
      .........Bb.
      ........Bbb.
      ........Bb..
      ........Bb..
      .......Bbb..
      .......Bb...
      .......Bb...
      ......Bbb...
      ......Bb....
      ......Bb....
      .....BBb....
      .....Bbbx...
      ....BBbbx...
      ...BBbbbxx..
      ..xxxxxxxxx.`;
    return { r: m, r1: mirror(m), r3: mirror(m) };
  })(), { h: 40 }),
  block('salt_crystal', 'Salt, grown in cubes.', { s: '#dce4ec', S: '#f8fcff+1', x: '#a8b8cc', r: '#ecd0d4' }, {
    r: `
      .....SSSSS....
      .....SSSSxx...
      .....ssssxx...
      .SSS.sssrxxSS.
      .SSSxssssxxSSx
      SSSSSxsssxssxx
      SSSSSxxssxssxx
      sssssxxxxxssx.
      srsssxSSSSSx..
      ssssxxsssssxx.
      .xxxx.ssssrxx.`,
  }),
  block('standing_stone', 'A standing stone, a mark cut in it that glimmers.', { ...OLD, a: '#8ae8e8!' }, {
    r: `
      ....SSSs....
      ...SSssss...
      ..SSssssxx..
      ..Sssssssx..
      ..Sssssssx..
      ..Sssaassx..
      ..Ssassasx..
      ..Ssasaasx..
      .SSssasssx..
      .Sssssaassx.
      .Sssaasssxx.
      .Sssassassx.
      .Ssssaasssx.
      .Sssssssssx.
      .Sssssssssx.
      .Sssssxsssx.
      .Ssssxxsssx.
      .Sssssssssx.
      .Sssssssssx.
      .Ssssssssxx.
      .Ssxssssssx.
      .Sssssssssx.
      .Ssssssssxx.
      SSsssssssxx.
      Sssssssxsxxx
      Ssssssssssxx
      gssssssssxxx
      ggssssssxxxg
      gggsssgxxxgg`,
  }, { h: 40 }),
  block('cairn', 'A cairn: stones set one on another.', { ...OLD, b: '#8e8278:stone', B: '#a89a8e:stone+1' }, {
    r: `
      .....SSs....
      ....SSssx...
      ....xxxxx...
      ...BBBbbb...
      ..BBbbbbbb..
      ..xxxxxxxx..
      .SSSSs.BBb..
      .Ssssxxbbbb.
      .xxxxxxxxxx.
      BBBb.SSSSss.
      Bbbbxsssssxx
      bbbxxsssssxx
      gxxxgxxxxxgg`,
  }),
  // ------------------------------------------------ aboard ship, and the havens
  block('ship_cannon', 'A ship\'s gun on its carriage.', { ...OAK, ...GUNMETAL }, GUN),
  block('shore_gun', 'A gun set to watch the water.', { p: '#7a7a80:stone', t: '#96969e:stone+1', q: '#62626a:stone', d: '#50361e:wood', ...GUNMETAL }, GUN),
  block('hammock', 'A hammock slung between two hooks.', { w: '#d8ccb0:folds', W: '#ece2ca:folds+1', r: '#a84238:folds', o: '#b8a070' }, {
    r: [0, 5, `
      o..............o
      oo............oo
      .o............o.
      .oo..........oo.
      ..WW........WW..
      ..WWWW....WWWW..
      ..wWWWrrrrWWWw..
      ...wwwrrrrwww...
      ....wwrrrrww....
      ......wwww......`],
    r1: [6, 4, `
      .oo.
      .oo.
      .oo.
      WWWW
      WWWW
      wwww
      wwww
      rrrr
      rrrr
      rrrr
      wwww
      wwww
      wwww
      .oo.
      .oo.`],
    r3: [6, 4, `
      .oo.
      .oo.
      .oo.
      WWWW
      WWWW
      wwww
      wwww
      rrrr
      rrrr
      rrrr
      wwww
      wwww
      wwww
      .oo.
      .oo.`],
  }),
  block('ship_pump', 'A bilge pump, its handle working.', { ...OAK, i, W: '#6ab0e0!' }, {
    r: [`
      tttttttttttt..
      pppppppppppp..
      ....iiii......
      ...tttttt.....
      ...iiiiii.....
      ...tppppq.....
      ...tppppqii...
      ...tppppqqqi..
      ...tppppq.ii..
      ...iiiiii.....
      ...tppppq.....
      ...tppppq.....
      ...tppppq.....
      ...iiiiii.....
      ..dddddddd....`, `
      tt............
      pptttttttttt..
      ..pppppppppp..
      ...tttttt.....
      ...iiiiii.....
      ...tppppq.....
      ...tppppqii...
      ...tppppqqqi..
      ...tppppq.ii..
      ...iiiiii..W..
      ...tppppq..W..
      ...tppppq.W...
      ...tppppq..W..
      ...iiiiii..W..
      ..dddddddd.WW.`],
  }),
  block('capstan', 'A capstan: bars in its head, cable round its waist.', { ...OAK, i, o: '#c0a878', O: '#d8c294+1' }, {
    r: `
      ....tttttt....
      tttttttttttttt
      qqqqppppppqqqq
      ...iiiiiiii...
      ....tpppq.....
      ...OOOOooo....
      ...ooooooo....
      ...OOOOooo....
      ...ooooooo....
      ...tppppppq...
      ..tppqppqppq..
      ..iiiiiiiiii..
      .dddddddddddd.`,
  }),
  block('blueprint_table', 'A shipwright\'s plans pinned to a table.', { ...OAK, b: '#3a68a8', B: '#4e80c0+1', w: '#dcecff!', r: '#e05040!' }, {
    r: `
      ttttttttttttt.
      trBBBBBBBBBrtt
      tBBBBBwBBBBBtt
      tBBwBBwwBBwBtt
      tBBwwwwwwwwBtt
      tbbbwwwwwwbbtt
      tbbbbbbbbbbbtt
      trbwwbwwbbbrtt
      pppppppppppppp
      qqqqqqqqqqqqqq
      .dd........dd.
      .dd........dd.
      .dd........dd.
      .dd........dd.
      .dd........dd.`,
  }),
  block('shipwright_bench', 'A shipwright\'s bench: a hull in its ribs, an adze.', { ...OAK, r: '#c8a064:wood+1', R: '#a07c46', m: '#b8b8c4:metal+1' }, {
    r: `
      ..r........r..
      ..rr.r.r.r.rr.
      ...r.r.r.r.r..
      r..rrrrrrrrr..
      .rrRrRrRrRrr..
      ..rrrrrrrrr..m
      ...RRRRRRR..mm
      ttttttttttttpt
      tttttttttttptt
      pppppppppppppp
      .dd........dd.
      .dd........dd.
      .dqqqqqqqqqqd.
      .dd........dd.
      .dd........dd.`,
  }),
  block('plunder_heap', 'Plunder in a heap: a burst chest, plate, a sack.', { ...OAK, i, y: '#e8b830', Y: '#ffe070!', r: '#d83a4a!', b: '#4a7ad0!', s: '#c0a47a:folds', c: '#c8c8d4:metal+1' }, {
    r: `
      .ttttttttt....
      tiittttttii...
      tiqqqqqqqii.y.
      .qqYyyYyyq.yyy
      .yYyyryyYyy.y.
      yyyYyyyybyyyy.
      tttttyytttttss
      piippppppiisss
      piippYYppiisss
      piippYpppiisss
      ppppppppppysss
      yyYypppyyYyycc
      yYyyyyYyyybycc`,
  }),
  block('stocks', 'The stocks: holes for a neck and two wrists.', { ...OAK, i, k: '#1c1410!' }, {
    r: `
      .dd........dd.
      .dd........dd.
      tttttttttttttt
      ippppkkkkppppi
      pkkppkkkkppkkp
      iiiiikkkkiiiii
      pkkppkkkkppkkp
      ippppppppppppi
      qqqqqqqqqqqqqq
      .dd........dd.
      .dd........dd.
      .dd........dd.
      .dd........dd.
      .dd........dd.
      dddd......dddd`,
  }),
  block('sea_chest', 'A sea chest, rope handles at its ends.', { p: '#7a4e30:wood', t: '#94643e:wood+1', q: '#5e3a24:wood', b: '#c89a3a:metal+1', y: '#ffe080!', k: '#1c1410!', o: '#c0a878' }, {
    r: `
      .tttttttttttt.
      tbttttttttttbt
      tbttttttttttbt
      bbbbbbbbbbbbbb
      kkkkkkyykkkkkk
      bbppppyyppppbb
      opppppkkpppppo
      oppppppppppppo
      bqqqqqqqqqqqqb
      pppppppppppppp
      bbppppppppppbb
      bbbbbbbbbbbbbb`,
  }),
  // ------------------------------------------------ the city's quarters
  block('gladiator_statue', 'A gladiator in marble, sword up, a painted crest.', { ...MARBLE, r: '#b87a6a:folds', g: '#7a9a5a!' }, { r: HERO, r3: mirror(HERO) }, { h: 40 }),
  block('holmgang_post', 'A holmgang post: a beast\'s head carved on a banded stave.', { ...OAK, k: '#1c1410!', w: '#f0e8d0!', i, r: '#a83a30' }, {
    r: `
      .t.....t..
      .tt...tt..
      ..ttttttt.
      .ttpppppq.
      .tpkppkpq.
      ttpppppppq
      tpppppppqq
      tkpqqpkpq.
      wpwpwpwpq.
      kkkkkkkpq.
      .wtwtwppq.
      ..tppppqq.
      ..tpppqq..
      ..rrrrrr..
      ..tpqppq..
      ..tqpqpq..
      ..tpqppq..
      ..tqpqpq..
      ..tpqppq..
      ..iiiiii..
      ..tppppq..
      ..tpqqpq..
      ..tqppqq..
      ..tpqqpq..
      ..tqppqq..
      ..tpqqpq..
      ..rrrrrr..
      ..tpqppq..
      ..tqpqpq..
      ..tpqppq..
      ..tqpqpq..
      ..tpqppq..
      ..tppppq..
      .dddddddd.`,
  }, { h: 40 }),
  block('reading_lectern', 'A lectern: an open book, a candle to read it by.', { ...DARK, ...PAPER, r: '#8a2a2a', c: '#f0e8d0', f: '#ff9030!', g: '#ffe070!' }, {
    r: FLAMELET.map((f) => LECTERN(f[0], f[1])),
    r2: `
      .tttttttttttt.
      .tppppppppppt.
      .pqqqqqqqqqqp.
      .pqppppppppqp.
      .pqqqqqqqqqqp.
      .pppppppppppp.
      ......pp......
      ......pp......
      ......pp......
      ......pp......
      ......pp......
      .....pppp.....
      ...tttttttt...
      ...dddddddd...`,
  }),
  block('map_table', 'A map spread on a table, weights at its corners.', { ...OAK, ...PAPER, a: '#8ab4c0', o: '#c0a458', g: '#7a9a4a', r: '#c83a32!', k: '#3a3a44!' }, {
    r: `
      kwwwwwwwwwwwwk
      wwggggwwaaaaaw
      wggooogwaaggaw
      wgoorggaaagoga
      wwggggaaaaggaa
      waaggaaaaaaaaw
      waaaaaaagggaaw
      kwaaaaawwggwwk
      tttttttttttttt
      pppppppppppppp
      .dd........dd.
      .dd........dd.
      .dd........dd.
      .dd........dd.
      .dd........dd.`,
  }),
  block('globe', 'A globe in a brass ring, turning.', { ...BRASS, d: DARK.p, a: '#3a72b0', A: '#7ab0e0+1', g: '#5a9a44', o: '#c8b068' }, { r: [0, 1, 2, 3].map(GLOBE) }),
  block('telescope', 'A great brass telescope on three legs.', { ...BRASS, d: OAK.p, D: OAK.d, a: '#c8e8f8!' }, (() => {
    const m = `
      ..........aaB..
      .........BaaaB.
      ........BBbaaB.
      ........BBbbbc.
      .......BBbbbbc.
      .......BBbbbc..
      ......cccbbbc..
      ......BBccbc...
      .....BBbbbc....
      .....BBbbbc....
      ....BBbbbc.....
      ....BBbbbc.....
      ...cccbbc......
      ...BBccc.......
      ..BBbbc........
      ..BBbccc.......
      .BBbccccc......
      .cbc.ccc.......
      cc...ddd.......
      cc..dddD.......
      ....d.dDd......
      ....d.dDd......
      ...d..dD.d.....
      ...d..dD.d.....
      ...d..dD..d....
      ..d...dD..d....
      ..d...dD..d....
      ..d...dD...d...
      .d....dD...d...
      .d....dD...d...
      dd....dD...dd..`;
    return { r: m, r3: mirror(m) };
  })(), { h: 40 }),
  block('holy_font', 'A font of marble, the water in it still.', { ...MARBLE, a: '#6ab8e0!', A: '#c8ecff!', y: '#e0b850!' }, {
    r: `
      .MMMMMMMMMMMM.
      MMaaAAaaaaaaMM
      MaaAaaaaaAaaam
      mMMaaaaaaaaMMm
      mmmmmmmmmmmmmx
      .mmmmmyymmmmx.
      ..mmmyyyymmx..
      ....mmyymx....
      .....Mmmx.....
      .....Mmmx.....
      .....Mmmx.....
      .....Mmmx.....
      ....MMmmmx....
      ...MMmmmmmx...
      ..xxxxxxxxxx..`,
  }),
  block('pew', 'A pew of dark oak.', { ...DARK, r: '#8a2a34:folds' }, {
    r: `
      tttttttttttttt
      pppppppppppppp
      pqqqpqqqpqqqqp
      pqppqqppqqppqp
      pqppqqppqqppqp
      pqqqpqqqpqqqqp
      pppppppppppppp
      rrrrrrrrrrrrrr
      tttttttttttttt
      pppppppppppppp
      pp..........pp
      pp..........pp
      pp..........pp
      dd..........dd`,
    r2: `
      tttttttttttttt
      pppppppppppppp
      pqqqqpqqpqqqqp
      pqppqpqqpqppqp
      pqppqpqqpqppqp
      pqppqpqqpqppqp
      pqppqpqqpqppqp
      pqqqqpqqpqqqqp
      pppppppppppppp
      pp..........pp
      pp..........pp
      pp..........pp
      dd..........dd`,
    r1: mirror(PEW), r3: PEW,
  }),
  block('spice_sacks', 'Three sacks of spice, heaped to a point, a scoop in one.', { s: '#c8ac7a:folds', S: '#dcc498:folds+1', x: '#a0855a', y: '#e8a820', Y: '#f8c84a+1', g: '#7a9a30', G: '#a0c04a+1', r: '#c03a1e', R: '#e0583a+1', m: '#b8b8c4:metal+1' }, {
    r: `
      ..........m...
      .......G...m..
      ..Y...GGg..RR.
      .YYy.GGggg.Rrr
      YYyyyGggggRRrr
      SSSSSSSSSSSSSS
      SssxsSsssxSssx
      ssssxsssssxssx
      sssssxsssssxss
      ssssxsssssxssx
      ssssxsssssxssx
      .sssxxssssxssx`,
  }),
  block('pottery', 'An amphora, a blue jar and a bowl.', { o: '#b8603a:slab', O: '#d07c50:slab+1', x: '#8e4428', w: '#f0e0c0!', k: '#4a2418!', u: '#2e6a90:slab', U: '#4a8cb4:slab+1', v: '#1e4a68', y: '#c8a058', Y: '#e0be7a+1' }, { r: AMPHORA }),
  block('quench_trough', 'A smith\'s trough of dark water, a hot bar going in.', { ...STONE, a: '#2e4a68!', A: '#6a9ac0!', o: '#ff9a40!', O: '#ffe0a0!', i: '#5a5a66:metal+1', v: '#d0d8e0!' }, {
    r: `
      ....v........i
      ...v..v.....i.
      .........v.i..
      SSSSSSSSSSiSSS
      SaaaAAaaaoaaaS
      SaaaaaaaOaaAaS
      SSSSSSSSSSSSSS
      ssssxssssssxss
      ssssxssssssxss
      xxxxxxxxxxxxxx
      sxssssssxsssss
      xxxxxxxxxxxxxx`,
    r1: `
      ...v...
      .v...i.
      ....i..
      SSSiSSS
      SaaoaaS
      SaaOaaS
      SaaaaaS
      SaAAaaS
      SaaaaaS
      SaaaAaS
      SSSSSSS
      sssxsss
      sssxsss
      xxxxxxx
      sxsssss
      xxxxxxx`,
    r3: `
      ...v...
      .v...i.
      ....i..
      SSSiSSS
      SaaoaaS
      SaaOaaS
      SaaaaaS
      SaAAaaS
      SaaaaaS
      SaaaAaS
      SSSSSSS
      sssxsss
      sssxsss
      xxxxxxx
      sxsssss
      xxxxxxx`,
  }),
  block('target_butt', 'An archery butt: a straw boss, its rings painted.', { ...OAK, h: '#d8bc6c', H: '#e8d08a+1', w: '#f4f0e4', r: '#c83a32', b: '#3a6ab0', y: '#f0c840!', k: '#4a3420!' }, {
    r: `
      .....hhhhhh.....
      ...hhwwwwwwhh...
      ..hwwwwwwwwwwh..
      .hwwbbbbbbbbwwh.
      .hwbbbbbbbbbbwh.
      hwwbbrrrrrrbbwwh
      hwbbrrrrrrrrbbwh
      hwbbrrryyrrrbbwh
      hwbbrrryykkkkkkk
      hwbbrrrrrrrrbbwh
      hwwbbrrrrrrbbwwh
      .hwbbbbbbbbbbwh.
      .hwwbbbbbbbbwwh.
      ..hwwwwwwwwwwh..
      ...hhwwwwwwhh...
      ...pphhhhhhpp...
      ...pp..qq..pp...
      ..pp...qq...pp..
      ..pp...qq...pp..
      ..pp...qq...pp..
      .pp....qq....pp.
      .pp....qq....pp.`,
    r2: `
      .....hhhhhh.....
      ...hhHHHhhhhh...
      ..hHHHhhhhhhhh..
      .hhHhhhhhhhhhhh.
      .ppppppppppppph.
      hhhhhhhhhhhhhhhh
      hhhhhhhhhhhhhhhh
      hhhhhhhhhhhhhhhh
      hhhhhhhhhhhhhhhh
      hhhhhhhhhhhhhhhh
      hhhhhhhhhhhhhhhh
      .pppppppppppppp.
      .hhhhhhhhhhhhhh.
      ..hhhhhhhhhhhh..
      ...hhhhhhhhhh...
      ...pphhhhhhpp...
      ...pp..qq..pp...
      ..pp...qq...pp..
      ..pp...qq...pp..
      ..pp...qq...pp..
      .pp....qq....pp.
      .pp....qq....pp.`,
    ...(() => {
      const m = `
      ...hhw....
      ...hhw....
      ...hhw....
      ...hhb....
      ...hhb....
      ...hhr....
      ...hhr....
      ...hhr....
      ...hhykkkk
      ...hhr....
      ...hhr....
      ...hhb....
      ...hhb....
      ...hhw....
      ...hhw....
      ...hhpp...
      ..qq.pp...
      ..qq..pp..
      .qq...pp..
      .qq...pp..
      .qq....pp.
      qq.....pp.`;
      return { r1: m, r3: mirror(m) };
    })(),
  }, { h: 40 }),
  block('massage_table', 'A linen-laid table, oils at its end.', { w: '#dcd8d0:folds', W: '#f4f2ec:folds+1', ...OAK, o: '#c89030!', g: '#3a9a5a!', r: '#d86a7a' }, {
    r: `
      ..........g...
      .........ogg..
      WWWWr...oogg..
      WWWWWWWWWWWWWW
      WWWWWWWWWWWWWW
      wwwwwwwwwwwwww
      wwwwwwwwwwwwww
      .qqqqqqqqqqqq.
      .dd........dd.
      .dd........dd.
      .dd........dd.
      .dd........dd.`,
    r1: `
      ......g.
      .....ogg
      WWWWWogg
      WWWWWWWW
      WWWWWWWW
      WWWWWWWW
      WWWWWWWW
      WWWWWWWW
      WWWWWWWW
      WWWrrWWW
      wwwwwwww
      wwwwwwww
      qqqqqqqq
      .d....d.
      .d....d.
      .d....d.`,
    r3: `
      ......g.
      .....ogg
      WWWWWogg
      WWWWWWWW
      WWWWWWWW
      WWWWWWWW
      WWWWWWWW
      WWWWWWWW
      WWWWWWWW
      WWWrrWWW
      wwwwwwww
      wwwwwwww
      qqqqqqqq
      .d....d.
      .d....d.
      .d....d.`,
  }),
  block('bath_statue', 'A robed figure in marble, pouring from a jar.', { ...MARBLE, f: '#c4c0b6:folds', F: '#dedad0:folds+1', a: '#6ab8e0!', A: '#d0f0ff!' }, {
    r: `
      ....MMMM......
      ...MMMMmm.....
      ...MMmmmm.....
      ...xmmmmm.....
      ....mmmm......
      .....mm..MMm..
      ..FFFFFFmmMmm.
      .FFFFFFffmmmmA
      .FFFFFffmmmm.a
      .MFFFFffmm...A
      .MmFFFff.....a
      .MmxxxxxF....a
      ..mFFFffF....A
      ...FFfFff....a
      ...FFfFff....a
      ...FFfFff....A
      ...FFfFff....a
      ...FFfFff....a
      ..FFffFfff...A
      ..FFffFfff...a
      ..FFffFfff...a
      ..FFffFfff...A
      ..FFffFffff..a
      ..mmffmmff...a
      .MMMMMMMMMMMMA
      MMMMMMMMMMMMMM
      mmmmmmmmmmmmmm
      .mkmmkmmkmmkm.
      .mmkmmkmmkmmm.
      .mmmmmmmmmmmm.
      xxxxxxxxxxxxxx`,
  }, { h: 40 }),
  block('spina_obelisk', 'An obelisk, gilt at the tip, pictures cut down it.', { s: '#b8a888:stone', S: '#d0c2a2:stone+1', x: '#94866a:stone', k: '#6a5c44!', y: '#f0c850:metal+1' }, {
    r: `
      .....yy.....
      .....yy.....
      ....yyyy....
      ....yyyy....
      ....Sssx....
      ....Skkx....
      ....Sssx....
      ....Sksx....
      ...SSkkxx...
      ...Sssssx...
      ...Skkksx...
      ...Skssxx...
      ...Skkksx...
      ...Sssssx...
      ...Ssksxx...
      ...Skkksx...
      ...Ssksxx...
      ..SSsssssx..
      ..Sskkkksx..
      ..Ssksskxx..
      ..Sskkkksx..
      ..Ssssssxx..
      ..Skskskxx..
      ..Skskskxx..
      ..Ssssssxx..
      ..Ssskkssx..
      ..Sskkkkxx..
      ..Ssssssxx..
      .SSSSSSSSSS.
      .ssssssssxx.
      SSSSSSSSSSSS
      ssssssssssxx
      xxxxxxxxxxxx`,
  }, { h: 40 }),
  block('glyph_stone', 'A slab of glyphs nobody\'s read in a long time.', { ...OLD, s: '#a09680:stone', S: '#b8ae96:stone+1', x: '#7c735e:stone', k: '#544c3c!' }, {
    r: `
      ...SSSSSSs..
      ..SSssssssx.
      .SSssssssssx
      .Ssskkkksssx
      .Sskskkkksx.
      .Ssskkkkssxx
      .Ssssssssssx
      .Skkskskkssx
      .Skssksskssx
      .Skksksskksx
      .Ssssssssssx
      .Sskkskskssx
      .Sksskkskksx
      .Sskkskskssx
      .Ssssssssssx
      .Skskskkkssx
      .Skkksskkssx
      .Skskskksssx
      .Sssssssssxx
      .Sskkskkkssx
      .Skskskssssx
      .Sskkskkkssx
      .Ssssssssxxx
      .Skskkkssxx.
      .Skssksssxxx
      .Ssssssssssx
      SSsssssssxxx
      gssssssssxxx
      ggsssssxxxgg
      ggggssgggggg`,
  }, { h: 40 }),
  block('rune_stone', 'A rune stone: a serpent of runes wound round it.', { ...OLD, r: '#b84a38!' }, {
    r: `
      .....SSS.....
      ...SSSsssx...
      ..SSssssssx..
      ..Ssrrrrrsx..
      .SSrrsssrrsx.
      .SsrskksrrSx.
      .Srrskkssrrx.
      .Srsssssssrx.
      .Srsrrrrssrx.
      .Srsrssrrsrx.
      .Srsrskssrrx.
      .Srsrskksrsx.
      .Srssrsssrsx.
      .Srrssrrrssx.
      .Ssrssssssss.
      .Ssrrskskssx.
      .Sssrrssrrsx.
      .Sksssrrssrx.
      .Ssksssssrrx.
      .Sksrrsssrsx.
      .Ssrrsrrrrsx.
      .Ssrssssssss.
      .Ssrrskkkssx.
      .Sssrrrsssxx.
      .Ssssssssxxx.
      .Ssssssssssx.
      SSsssssssxxx.
      gssssssssxxxg
      ggssssgxxxggg`,
  }, { h: 40 }),
  block('altar_stone', 'A slab on two uprights, offerings left on it.', { ...OLD, r: '#d85040!', y: '#f0c850!', o: '#a8643a', w: '#f4ecd8!', f: '#ff9030!' }, {
    r: `
      .f............
      .w..r.y.......
      .w..yrg..ooo..
      SSSSSSSSSSSSSS
      SSSSSSSsSSSSSS
      ssssxsssssxsss
      xxxxxxxxxxxxxx
      .Sssx....Sssx.
      .Sssx....Sssx.
      .Ssxx....Sssx.
      .Sssx....Sxsx.
      .Sssx....Sssx.
      gSssxg..gSssxg`,
  }),
  block('stone_blocks', 'Dressed stone, stacked.', { ...STONE, s: '#a8a294:stone', S: '#c2bcac:stone+1', x: '#827c6e:stone' }, {
    r: `
      ...SSSSSSSS...
      ...SSSSSSSx...
      ...sssssssx...
      ...ssxssssx...
      ...ssssssxx...
      SSSSSSxSSSSSSS
      SSSSSxxSSSSSSx
      ssssssxssssssx
      sxssssxssssxsx
      ssssssxssssssx
      sssssxxssssssx
      xxxxxxxxxxxxxx`,
  }),
  block('mason_bench', 'A mason\'s bench: a block half carved, a mallet and chisel.', { ...OAK, m: '#d6d2c8:stone', M: '#ece8de:stone+1', x: '#a8a498', i: '#a8a8b4:metal+1', h: '#c8a064:wood+1' }, {
    r: `
      ...MMMMM......
      ..MMMmmmM.....
      ..MmxxmmMx....
      ..Mmmxmmmx..hh
      .MMmmmmmmx..hh
      .MMMmmmmxx..q.
      .mmmmmmmxxi.q.
      tttttttttttttt
      tttxttttttxttt
      pppppppppppppp
      qqqqqqqqqqqqqq
      .dd........dd.
      .dd........dd.
      .dd........dd.
      .dd........dd.`,
  }),
  block('rough_statue', 'A statue with only its head and shoulders out of the block.', { ...MARBLE, s: '#a8a498:stone', S: '#c0bcb0:stone+1', y: '#7e7a70:stone' }, {
    r: `
      .....MMMM...
      ....MMMmmm..
      ....MMmmmx..
      ....Mkmkmx..
      ....MMmmmx..
      ....xmkkxx..
      .....mmmx...
      ...MMMmmmx..
      ..MMMMmmmmx.
      .MMMMmmmmmmx
      .MMmmmmmmmxx
      .MmxMmmmxmxx
      SSmxMmmmxmsx
      SSSSmmmmxssy
      SSssssmxsssy
      Sssysssssssy
      Sssssssyssyy
      Ssssssssssyy
      Ssyssssssssy
      Sssssysssssy
      Ssssssssyssy
      Ssssssssssyy
      Sssyssssssyy
      Sssssssssssy
      Sssssysssssy
      Ssssssssyssy
      Ssyssssssssy
      Ssssssssssyy
      Sssssssssssy
      yyyyyyyyyyyy`,
  }, { h: 40 }),
  block('finds_table', 'A table of finds: a skull, a pot, a coin, a lens.', { ...OAK, b: '#e8e0c8', B: '#f6f0dc+1', k: '#2a2420!', o: '#b8643a', O: '#d08050+1', y: '#e8c050!', c: '#c08f34:metal+1', a: '#c8e8f8!', g: '#5a9a6a!' }, {
    r: `
      .OO..BBBb.....
      .oo..BBbbb.ccc
      OOoo.Bkbkbcaac
      Oooo.Bbkbbcaac
      oooo.bkbkb.cc.
      .oo..bbbb.yq..
      tttttttttttttt
      tttgtttttttqtt
      pppppppppppppp
      qqqqqqqqqqqqqq
      .dd........dd.
      .dd........dd.
      .dd........dd.
      .dd........dd.`,
  }),
  block('wine_press', 'A wine press: the screw, the basket, the juice.', { ...OAK, i, I: '#8a8a98:metal+1', v: '#7a2a5a', V: '#a04480!' }, {
    r: `
      ......iI......
      tttttttttttttt
      qqqqqqiIqqqqqq
      .dd...iI...dd.
      .dd...iI...dd.
      .ddiiiiiiiidd.
      .ddtttttttqdd.
      .ddtptptptqdd.
      .ddiiiiiiiidd.
      .ddtptptptqdd.
      .ddtvtptvtqdd.
      .ddiiiiiiiidd.
      vvvVVvvvvVvvvv
      pppppppppppppp
      qqqqqqqqqqqqqq`,
  }),
  block('wine_cask', 'A cask lying in its cradle, a tap in its face.', { p: '#8e5a36:wood', t: '#a87048:wood+1', q: '#6e4228:wood', d: '#46301f:wood', i, y: '#e0b850:metal+1', k: '#2a1810!' }, {
    r: `
      ....tttttt....
      ..iittttttii..
      .itttqttqttti.
      .ippqppqppqpi.
      ippqppqppqpppi
      ipppqqqqqqpppi
      ippqppqppqpppi
      ippqppqppqpppi
      ippqppyypqpppi
      .ippqpyypqppi.
      .ipppqyqpqppi.
      d.iippppppii.d
      dd..iiiiii..dd
      dddddddddddddd`,
    ...Object.fromEntries(['r1', 'r3'].map((k) => [k, `
      ..tttttttttt..
      .titttitttiti.
      titttittttitti
      tittqittqtitti
      pippqippqpippp
      pippqippqpippp
      qiqqqiqqqqiqqq
      pippqippqpippp
      pippqippqpippp
      pippqippqpippp
      .iqqqiqqqqiqq.
      ..dpppppppdp..
      .ddd......ddd.
      .ddd......ddd.`])),
  }),
  block('rope_coil', 'A coil of rope.', { o: '#c0a878', O: '#dcc89a+1', x: '#94805a', k: '#3a3020!' }, {
    r: `
      ...OOOOOO...
      .OOxxxxxxOo.
      OOxkkkkkkxoo
      OoxxkkkkxxoO
      OOoooooooooo
      xxOOOOOoooxx
      OOxxxxxxxxoo
      OOOOOOoooooo
      xxOOOOOoooxx
      OOxxxxxxxxoo.
      .OOOOOooooooo
      ..xxxxxxxx.oo`,
  }),
  block('topiary', 'A clipped bush in a pot: tiers, a pair of balls, a twist or a bird.', { g: '#3a7a34:leaf', G: '#4e9644:leaf+1', x: '#28581f', d: '#6a4a2a', c: '#d08050:slab+1', r: '#b0643c:slab', y: '#8a4a2a' }, {
    r: TOWER(rowsOf(`
      ......GG......
      .....GGgg.....
      .....GGgg.....
      ....GGgggg....
      ....xxxxxx....
      ....GGgggg....
      ...GGgggggg...
      ...GGgggggg...
      ..GGgggggggg..
      ..xxxxxxxxxx..
      ..GGGggggggg..
      .GGGggggggggg.
      .GGgggggggggg.
      GGGggggggggggg
      xxxxxxxxxxxxxx`)),
    v1: TOWER(rowsOf(`
      .....GGgg.....
      ....GGGggg....
      ...GGGggggg...
      ...GGgggggg...
      ...Ggggggxx...
      ....gggxxx....
      .....xxxx.....
      ......dd......
      ......dd......
      ....GGGggg....
      ..GGGGgggggg..
      ..GGGggggggg..
      .GGGgggggggxx.
      .GGggggggggxx.
      .Gggggggggxxx.
      ..gggggggxxx..
      ....xxxxxx....`)),
    v2: TOWER(rowsOf(`
      ......GG......
      .....GGgx.....
      ....GGgxx.....
      .....xxGGg....
      ....GGGggg....
      ...GGgggxx....
      ....xxxxGGg...
      ....GGGgggg...
      ..GGGgggggx...
      ..GGggxxxx....
      ...xxxGGGggg..
      ..GGGGgggggg..
      .GGGgggggxxx..
      .GGgggxxxx....
      ..xxxx.GGGgg..
      ...GGGGgggggg.
      ..GGggggggggx.
      ...xxxxxxxxx..`)),
    v3: TOWER(rowsOf(`
      ..GGG.........
      .GGggg........
      GGgggg......GG
      ..GGgg.....GGg
      ...Ggg....GGgg
      ...GggGGGGGggg
      ...GGGGGGgggg.
      ...GGGggggggx.
      ...GGgggggxx..
      ....GgggxxG...
      .....xxxx.....
      ......dd......
      ....GGGggg....
      ..GGGGgggggg..
      ..GGgggggggx..
      ...xxxxxxxx...`)),
  }, { h: 40 }),
  block('garden_urn', 'A stone urn spilling flowers.', { ...MARBLE, g: '#4a8a3a', r: '#e05a7a!', y: '#f4d050!', v: '#a86ad0!', w: '#ffffff!' }, {
    r: `
      ..r...v..y....
      .rrgvvgyyygr..
      .grggvgrygrrg.
      ggvgrrgvvggygg
      gyggggrgvgrggv
      .MMMMMMMMMMMMg
      g.mMmmmmmmmx.g
      r..Mkmkmkmx..r
      ...Mmmmmmmx...
      ....Mmmmmx....
      .....Mmmx.....
      .....Mmmx.....
      ....MMmmmx....
      ...xxxxxxxx...`,
  }),
  block('meditation_mat', 'A woven mat, a round cushion on it.', { h: '#d8c078', H: '#e8d494+1', x: '#a88c48', r: '#a03038:folds', R: '#c04c50:folds+1' }, {
    r: `
      ....RRRRRR....
      ...RRRRRRrr...
      hhhrrrrrrrrhhh
      HHHHrrrrrrHHHH
      xhxhxhxhxhxhxh
      HHHHHHHHHHHHHH
      xhxhxhxhxhxhxh
      hhhhhhhhhhhhhh`,
  }),
  block('wooden_dummy', 'A monks\' wooden man: a post, three arms and a leg.', OAK, { r: DUMMY, r3: mirror(DUMMY) }, { h: 40 }),
  block('tea_table', 'A low table laid for tea, the pot steaming.', { ...DARK, r: '#8a2a2a:folds', t: '#a84038:wood+1', g: '#3a8a6a:slab', G: '#5cb08a:slab+1', w: '#f4f0e4', v: '#d8dce4!' }, {
    r: [`
      .......v......
      ......v.......
      .......v......
      ......G.......
      ....GGGgg.g...
      .w.GGggggg..w.
      ww..Gggggg.www
      tttttttttttttt
      pppppppppppppp
      .dd........dd.
      .dd........dd.`, `
      ......v.......
      .......v......
      ......v.......
      ......G.......
      ....GGGgg.g...
      .w.GGggggg..w.
      ww..Gggggg.www
      tttttttttttttt
      pppppppppppppp
      .dd........dd.
      .dd........dd.`],
  }),
  block('bee_skep', 'A straw skep, bees about it.', { ...OAK, h: '#d8ac48', H: '#ecc870+1', s: '#a87c2c', k: '#2a1a0c!', y: '#ffd830!' }, { r: [SKEP(0), SKEP(1)] }),
];
