// What stands about a town: its furniture, benches, wells and signs.
import { block, WOOD } from './kit.mjs';

export const file = 'fittings';
export const key = 'FITTINGS';
export const about = 'What stands about a town: furniture, workbenches, wells, signs.';

const FIRE = { f: '#e85a18!', g: '#f8a830!', w: '#fff4c0!' };
const STONE = { s: '#8a8a92:stone', S: '#a4a4ac:stone+1', x: '#6a6a72:stone' };
const { p, t, q, d, i, y } = WOOD;
const crafts = true;

export default [
  block('chest', 'A chest: a domed lid, iron bands, a lock.', { p, t, q, i, y, k: '#2a1c12!' }, {
    r: `
      ..tttttttttt..
      .titttttttitt.
      ttittttttttitt
      ttittttttttitt
      ppippppppppipp
      kkikkkyykkkikk
      ppipppyypppipp
      ppippppkppppip
      qqiqqqqqqqqiqq
      ppippppppppipp
      ppippppppppipp
      qqiqqqqqqqqiqq
      iiiiiiiiiiiiii`,
    r2: `
      ..tttttttttt..
      .titttttttitt.
      ttittttttttitt
      ttittttttttitt
      ppippppppppipp
      kkikkkkkkkkikk
      ppippppppppipp
      ppippppppppipp
      qqiqqqqqqqqiqq
      ppippppppppipp
      ppippppppppipp
      qqiqqqqqqqqiqq
      iiiiiiiiiiiiii`,
    r1: `
      ...tttttt...
      ..tttttttt..
      .tttttttttt.
      ttttiiiitttt
      pppppppppppp
      kkkkkkkkkkkk
      pppiiiiiippp
      ppppippipppp
      qqqqqqqqqqqq
      pppppppppppp
      pppppppppppp
      qqqqqqqqqqqq
      iiiiiiiiiiii`,
    r3: `
      ...tttttt...
      ..tttttttt..
      .tttttttttt.
      ttttiiiitttt
      pppppppppppp
      kkkkkkkkkkkk
      pppiiiiiippp
      ppppippipppp
      qqqqqqqqqqqq
      pppppppppppp
      pppppppppppp
      qqqqqqqqqqqq
      iiiiiiiiiiii`,
  }, { crafts }),
  block('barrel', 'A barrel: bowed staves, three hoops.', { p: '#a4703e:wood', t: '#bd8c55:wood+1', q: '#86592f:wood', i, d }, {
    r: `
      ...dddddd...
      ..dttttttd..
      .dttqtttqtd.
      .iiiiiiiiii.
      .pppqppqppp.
      ppppqppqpppp
      ppppqppqpppp
      iiiiiiiiiiii
      ppppqppqpppp
      ppppqppqpppp
      ppppqppqpppp
      iiiiiiiiiiii
      ppppqppqpppp
      .pppqppqppp.
      .iiiiiiiiii.
      ..pppppppp..`,
  }, { crafts }),
  block('crate', 'A crate: planks nailed across a frame.', { p: '#a8804a', t: '#c8a064+1', q: '#7e5c32', d: '#b88e54+1', i }, {
    r: `
      tttttttttttttt
      tttttttttttttt
      qqqqqqqqqqqqqq
      tttttttttttttt
      dddddddddddddd
      didppppppppdid
      ddddpppppppqdd
      ddqddqqqqqqqdd
      ddppddpppppqdd
      ddpppddppppqdd
      ddqqqqddqqqqdd
      ddpppppddppqdd
      ddppppppddpqdd
      didqqqqqqddqid
      dddddddddddddd`,
  }, { crafts: true }),
  block('table', 'A table: a thick top, square legs.', { p, t, q, d }, {
    r: `
      tttttttttttttt
      tttttttqtttttt
      ttqttttttttqtt
      tttttttttttttt
      tttttqtttttttt
      pppppppppppppp
      .qqqqqqqqqqqq.
      .dd........dd.
      .dd........dd.
      .dd........dd.
      .dd........dd.
      .dd........dd.
      .dd........dd.`,
  }, { crafts }),
  block('chair', 'A chair: a railed back, a seat, four legs.', { p, t, q, d }, {
    r: `
      .t......t.
      .pppppppp.
      .pttttttp.
      .p.p..p.p.
      .p.p..p.p.
      .p.p..p.p.
      .pppppppp.
      tttttttttt
      tttttttttt
      pppppppppp
      .d......d.
      .d......d.
      .d......d.
      .d......d.
      .d......d.`,
    r2: `
      tttttttttt
      tttttttttt
      .pppppppp.
      .pttttttp.
      .pppppppp.
      .p.p..p.p.
      .p.p..p.p.
      .pppppppp.
      .d......d.
      .d......d.
      .d......d.
      .d......d.`,
    r1: `
      ........tt
      ........pp
      ........pp
      ........pp
      ........pp
      ........pp
      ........pp
      tttttttttp
      tttttttttp
      pppppppppp
      .d......d.
      .dqqqqqqd.
      .d......d.
      .d......d.
      .d......d.`,
    r3: `
      tt........
      pp........
      pp........
      pp........
      pp........
      pp........
      pp........
      pttttttttt
      pttttttttt
      pppppppppp
      .d......d.
      .dqqqqqqd.
      .d......d.
      .d......d.
      .d......d.`,
  }, { crafts }),
  block('bench', 'A bench: a plank back and seat.', { p, t, q, d }, {
    r: `
      tttttttttttttt
      pppppppppppppp
      qqqqqqqqqqqqqq
      .d..........d.
      tttttttttttttt
      tttttqtttttttt
      tttttttttttttt
      pppppppppppppp
      .dd........dd.
      .d..........d.
      .d..........d.
      .d..........d.`,
    r2: `
      tttttttttttttt
      tttttqtttttttt
      tttttttttttttt
      tttttttttttttt
      pppppppppppppp
      qqqqqqqqqqqqqq
      .dd........dd.
      .d..........d.
      .d..........d.
      .d..........d.`,
    r1: `
      .......tt
      ......dpp
      ..tttttpp
      ..tttttpp
      ..tttttpp
      ..tttttpp
      ..tttttpp
      ..tttttpp
      ..tttttpp
      ..tttttpp
      ..tttttpp
      ..tttttpp
      ..tttttpp
      ..tttttpp
      ..pppppqq
      ..d....d.
      ..d....d.
      ..d....d.`,
    r3: `
      tt.......
      ppd......
      ppttttt..
      ppttttt..
      ppttttt..
      ppttttt..
      ppttttt..
      ppttttt..
      ppttttt..
      ppttttt..
      ppttttt..
      ppttttt..
      ppttttt..
      ppttttt..
      qqppppp..
      .d....d..
      .d....d..
      .d....d..`,
  }, { crafts }),
  block('stool', 'A three-legged stool.', { p, t, q, d }, {
    r: `
      ..tttttt..
      .tttttttt.
      .tttttttt.
      .pppppppp.
      ..d.dd.d..
      ..d.dd.d..
      ..dqqqqd..
      .d..dd..d.
      .d..dd..d.
      .d..dd..d.`,
  }, { crafts }),
  block('workbench', 'A workbench: a saw, a vice, a mallet, work half done.', { p, t, q, d, i, s: '#c8c8d2:metal+1', r: '#b0482e' }, {
    r: `
      ....ssssss....
      .q.ssssss.rr..
      qqqtttttttrrtt
      tttttttttttttt
      ttttsttttqqqtt
      tttttttttttttt
      pppppppppppppp
      qqqqqqqqqqqqii
      .dd.......iii.
      .dd........dd.
      .dqqqqqqqqqqd.
      .dppppppppppd.
      .dd........dd.
      .dd........dd.`,
  }),
  block('furnace', 'A furnace: rough stone, an iron-lipped mouth, fire in it.', { ...STONE, ...FIRE, k: '#1e1a1a!', i: '#4a4a52:metal+1', r: '#a83010!' }, {
    r: [`
      ....xSSSSx....
      ....xkkkkx....
      .SSSSSSSSSSSS.
      SSSSSSxSSSSSSS
      SSSxSSSSSSxSSS
      ssssssssssssss
      sssxssssssxsss
      xxxxiiiiiixxxx
      sssikkkkkkisss
      ssikkkkkkkkiss
      sxikkkkgkkkixs
      ssikkfkgfkkiss
      ssikffggffkiss
      xxifggwggffixx
      ssiffgwwgffiss
      ssirrrrrrrriss
      sxiiiiiiiiiixs
      ssssssxsssssss
      xxxxxxxxxxxxxx`, `
      ....xSSSSx....
      ....xkkkkx....
      .SSSSSSSSSSSS.
      SSSSSSxSSSSSSS
      SSSxSSSSSSxSSS
      ssssssssssssss
      sssxssssssxsss
      xxxxiiiiiixxxx
      sssikkkkkkisss
      ssikkkkkkkkiss
      sxikkkkkkkkixs
      ssikkkgkkfkiss
      ssikfkgfkfkiss
      xxiffggfggfixx
      ssifgwwggffiss
      ssirrrrrrrriss
      sxiiiiiiiiiixs
      ssssssxsssssss
      xxxxxxxxxxxxxx`],
  }),
  block('oven', 'A bread oven: a dome of brick, a fire in its mouth.', { b: '#b0583e:bricks', c: '#c4694c:bricks+1', m: '#8a8a92:stone+1', ...FIRE, k: '#2a1a14!', r: '#a83010!' }, {
    r: [`
      .........mm...
      .........mm...
      .........mm...
      ....cccccmm...
      ..cccccccccc..
      .cccccccccccc.
      .cccccccccccc.
      cccccccccccccc
      bbbbmmmmmmbbbb
      bbbmkkkkkkmbbb
      bbmkkkkkkkkmbb
      bbmkkkfkgkkmbb
      bbmkkffggfkmbb
      bbmkfggwgffmbb
      bbmrrrrrrrrmbb
      bmmmmmmmmmmmmb
      bbbbbbbbbbbbbb
      bbbbbbbbbbbbbb`, `
      .........mm...
      .........mm...
      .........mm...
      ....cccccmm...
      ..cccccccccc..
      .cccccccccccc.
      .cccccccccccc.
      cccccccccccccc
      bbbbmmmmmmbbbb
      bbbmkkkkkkmbbb
      bbmkkkkkkkkmbb
      bbmkkkkfkkkmbb
      bbmkfkfgkfkmbb
      bbmffgwggffmbb
      bbmrrrrrrrrmbb
      bmmmmmmmmmmmmb
      bbbbbbbbbbbbbb
      bbbbbbbbbbbbbb`],
  }),
  block('anvil', 'An anvil on an oak block, its face worn bright.', { m: '#5a5a66:metal', h: '#7c7c8a:metal+1', d: '#7a5430:wood', i: '#44444e:metal+1' }, {
    r: `
      hhhhhhhhhhhhh.
      mmmmmmmmmmmmhh
      .mmmmmmmmmmmm.
      ....mmmmmm....
      .....mmmm.....
      .....mmmm.....
      ...mmmmmmmm...
      ..mmmmmmmmmm..
      ..dddddddddd..
      ..iiiiiiiiii..
      ..dddddddddd..
      ..dddddddddd..`,
  }),
  block('loom', 'A loom: warp on the frame, a red and gold cloth coming.', { p, t, q, d, w: '#ece4d0', r: '#b83a30:folds', o: '#e0b040' }, {
    r: `
      tttttttttttttt
      dqqqqqqqqqqqqd
      d.w.w.w.w.w..d
      d.w.w.w.w.w..d
      d.w.w.w.w.w..d
      d.w.w.w.w.w..d
      ddpppppppppppd
      d.wwwwwwwwww.d
      d.rrrrrrrrrr.d
      d.oooooooooo.d
      d.rrrrrrrrrr.d
      d.rrrrrrrrrr.d
      dttttttttttttd
      dppppppppppppd
      d............d
      dqqqqqqqqqqqqd
      d............d
      dd..........dd`,
  }),
  block('writing_desk', 'A writing desk: a page, a quill standing in its ink.', { p: '#7a5430:wood', t: '#946a40:wood+1', q: '#5e3f24:wood', d: '#50361e:wood', w: '#f0e8d0', l: '#8a8070!', k: '#20202c!', f: '#ffffff', y }, {
    r: `
      ............ff
      ...........ff.
      ...........f..
      ..........kfk.
      twwwwwwwttkkkt
      twlllllwttkkkt
      twwwwwwwtttttt
      twlllwwwtttttt
      pppppppppppppp
      qqqqqqqqqqqqqq
      dppppyppppyppd
      dppppppppppppd
      dd..........dd
      dd..........dd
      dd..........dd
      dd..........dd`,
  }),
  block('torch', 'A torch in its bracket.', { d: '#8a6238:wood', k: '#4a3524:wood', c: '#2a1e18', ...FIRE }, {
    r: `
      .kk.
      kkkk
      kcck
      .kk.
      .dd.
      .dd.
      .dd.
      .dd.
      .dd.
      .dd.
      .dd.
      .dd.
      .dd.`,
    s1: [`
      ..f..
      ..f..
      .fg..
      .fgf.
      fggff
      fgwgf
      fgwgf
      .gwg.
      .kkk.
      .kkk.
      .dd..
      .dd..
      .dd..
      .dd..
      .dd..
      .dd..
      .dd..
      .dd..
      .dd..`, `
      ...f.
      ..f..
      ..gf.
      .fgf.
      .fggf
      fggwf
      fgwgf
      .gwg.
      .kkk.
      .kkk.
      .dd..
      .dd..
      .dd..
      .dd..
      .dd..
      .dd..
      .dd..
      .dd..
      .dd..`, `
      .....
      .f...
      .f.f.
      .gff.
      fggf.
      fwggf
      fgwgf
      .gwg.
      .kkk.
      .kkk.
      .dd..
      .dd..
      .dd..
      .dd..
      .dd..
      .dd..
      .dd..
      .dd..
      .dd..`],
  }),
  block('lantern', 'A lantern: an iron cage, a candle in it.', { m: '#4c4c58:metal+1', g: '#5a646c', c: '#d8d0b8', a: '#ffd860!', w: '#fff8e0!', o: '#f0a030!' }, {
    r: `
      ...mm...
      ..m..m..
      ..mmmm..
      .mmmmmm.
      mmmmmmmm
      .mggggm.
      .mggggm.
      .mgccgm.
      .mgccgm.
      .mgccgm.
      mmmmmmmm
      .mmmmmm.`,
    s1: [`
      ...mm...
      ..m..m..
      ..mmmm..
      .mmmmmm.
      mmmmmmmm
      .maaaam.
      .maowam.
      .mawwam.
      .maccam.
      .maccam.
      mmmmmmmm
      .mmmmmm.`, `
      ...mm...
      ..m..m..
      ..mmmm..
      .mmmmmm.
      mmmmmmmm
      .maoaam.
      .mawoam.
      .mawwam.
      .maccam.
      .maccam.
      mmmmmmmm
      .mmmmmm.`],
  }),
  block('campfire', 'A campfire: crossed logs in a ring of stones.', { ...STONE, l: '#7a5430:wood', e: '#9a7044', b: '#33261e', ...FIRE }, {
    r: `
      ....ll..ll....
      ..ellll.lle...
      ...llllllll...
      .S..bbllbb..S.
      SSsebllllbesSS
      sssSSbbbbSSsss
      .sssSSssSSsss.`,
    s1: [`
      .......f......
      ......ff......
      .....fgf..f...
      ....ffgff.f...
      ....fgggfff...
      ...ffgwggf....
      ...fggwwgff...
      ...fgwwwwgf...
      ..ellgwwglle..
      ...llllllll...
      .S..ffllff..S.
      SSseflllfgesSS
      sssSSfffgSSsss
      .sssSSssSSsss.`, `
      ..............
      ......f.......
      ...f..ff......
      ...ffggf......
      ....fgggf.f...
      ...ffgwggff...
      ...fgwwwggf...
      ...fgwwwwgf...
      ..ellgwwglle..
      ...llllllll...
      .S..ffllff..S.
      SSsefllfgfesSS
      sssSSgfffSSsss
      .sssSSssSSsss.`, `
      ........f.....
      .......ff.....
      ....f.fgf.....
      ....ffggf.....
      ...ffgggff....
      ....fgwwgff...
      ...fggwwggf...
      ...fgwwwwgf...
      ..ellgwwglle..
      ...llllllll...
      .S..ffllff..S.
      SSsegflllfesSS
      sssSSffgfSSsss
      .sssSSssSSsss.`],
  }),
  block('altar', 'An altar: marble, a gold-worked cloth, two candles.', { m: '#d8d8e0:stone', M: '#eeeef2:stone+1', x: '#b4b4c2:stone', o: '#d0a030:folds', g: '#f0d060!', c: '#f4ecd8', ...FIRE }, {
    r: `
      ..g........g..
      ..f........f..
      ..c........c..
      ..c........c..
      .oMo......oMo.
      MMMMMMMMMMMMMM
      MMMMMMMMMMMMMM
      MMooooooooooMM
      xxooooooooooxx
      .mooogggoooom.
      .moooogoooomm.
      .mogggggggoom.
      .moooogoooomm.
      .mmooogooommm.
      .mmmoogoommmm.
      .mmmmgggmmmmm.
      xxxxxxxxxxxxxx
      mmmmmmmmmmmmmm`,
  }),
  block('sign', 'A signpost.', { p, t, q, d, k: '#4a3420!' }, {
    r: `
      tttttttttttt
      pppppppppppp
      pkkkkkkkpppp
      pppppppppppp
      pkkkkkkkkkpp
      pppppppppppp
      pkkkkkpppppp
      qqqqqqqqqqqq
      .....dd.....
      .....dd.....
      .....dd.....
      .....dd.....
      .....dd.....
      .....dd.....
      .....dd.....
      ....dddd....`,
  }, { crafts }),
  block('notice_board', 'A notice board under its own little roof, papers pinned to it.', { p, t, q, d, r: '#8a5a34:wood+1', w: '#f0e8d0', W: '#dccfae', l: '#8a8070!', c: '#c83a32!', b: '#3a6ab0!' }, {
    r: `
      .....rrrrrr.....
      ..rrrrrrrrrrrr..
      rrrrrrrrrrrrrrrr
      dqqqqqqqqqqqqqqd
      .dppppppppppppd.
      .dpwcwwppWbWWpd.
      .dpwwwwppWWWWpd.
      .dpwllwppWllWpd.
      .dpwwwwppWWWWpd.
      .dpwllwppppppqd.
      .dpwwwwpwwcwwpd.
      .dqppppqwwwwwpd.
      .dpWWbWpwlllwpd.
      .dpWWWWpwwwwwpd.
      .dpWllWpwllwwpd.
      .dpWWWWpwwwwwpd.
      .dppppppppppppd.
      .dqqqqqqqqqqqqd.
      .dd..........dd.
      .dd..........dd.
      .dd..........dd.
      .dd..........dd.
      .dd..........dd.
      .dd..........dd.
      .dd..........dd.
      .dd..........dd.`,
  }, { h: 40, crafts }),
  block('gravestone', 'A headstone, leaning into the grass a little.', { ...STONE, k: '#3e3e48!', g: '#4e7a34', m: '#66764e' }, {
    r: `
      ...SSSSSS...
      ..SSSSSSSS..
      .SSSSssssss.
      .Sssskkssss.
      .Sssskkssss.
      .Sskkkkkkss.
      .Sssskkssss.
      .Sssskkssss.
      .Sssskkssss.
      .msssssssss.
      .mskkskksxs.
      .mmsssssssx.
      .mmssssssxx.
      gggssgsssggg`,
  }),
  block('statue', 'A hero in marble on a plinth, a gilded sword held up.', { m: '#c4c4d0:stone', M: '#d8d8e2:stone+1', x: '#a6a6b4:stone', b: '#b8b8c4:stone', B: '#e4e4ea:stone+1', y: '#e0c040:metal+1', c: '#b0b0be:folds' }, {
    r: `
      ..........y...
      ..........y...
      ..........y...
      .....MMM..y...
      ....MMMMM.y...
      ....MMMMMyyy..
      ....MMMMM.M...
      .....MMM.MM...
      ...cMMMMMMM...
      ..cMMMMMMM....
      ..cMMMMMMc....
      ..MMMMMMMc....
      ..MmMMMMmcc...
      ..MmxxxxxccC..
      ..MmMMMMmcc...
      ...mMMmMMcc...
      ...cMMmMMcc...
      ...cMM.MMcc...
      ...cMM.MMc....
      ...cMM.MMc....
      ...cMM.MMc....
      ...xMM.MMx....
      ..xMMM.MMMx...
      .BBBBBBBBBBBB.
      BBBBBBBBBBBBBB
      bbbbbbbbbbbbbb
      .bbbbbbbbbbbb.
      .bxxxxxxxxxxb.
      .bxyyyyyyyyxb.
      .bxxxxxxxxxxb.
      .bbbbbbbbbbbb.
      BBBBBBBBBBBBBB
      bbbbbbbbbbbbbb`.replace('ccC', 'ccc'),
  }, { h: 40 }),
  block('training_dummy', 'A training dummy: sacking stuffed with straw, a target on it.', { h: '#d8b868:folds', H: '#e2c67c+1', s: '#b08a3c', d, q, w: '#f0ece0!', r: '#c83a32!', o: '#8a6a30!' }, {
    r: `
      ....HHHHH....
      ...HHHHHHH...
      ...HoHHHoH...
      ...HHHHHHH...
      ...HHoooHH...
      ....sssss....
      ..s..HHH..s..
      qqqhhhhhhhqqq
      qqqhhhhhhhqqq
      .s.hhhwwhhh.s
      ...hhwrrwhh..
      ...hwrwwrwh..
      ...hwrwwrwh..
      ...hhwrrwhh..
      ...hhhwwhhh..
      ...sssssssh..
      ...hhhhhhhh..
      ...hhhhhhhh..
      ....hshhsh...
      ....s.dd.s...
      ......dd.....
      ......dd.....
      ......dd.....
      ......dd.....
      ......dd.....
      ......dd.....
      ......dd.....
      ....dddddd...`,
  }, { h: 40 }),
  block('scarecrow', 'A scarecrow: a straw hat, a patched coat, straw at the cuffs.', { h: '#e0bc50', H: '#caa03c', f: '#e8d098', k: '#2a1a10!', c: '#94503e:folds', b: '#4a6a9a', d, q, s: '#e8c860', r: '#c8402e!' }, {
    r: `
      .....hhhh.....
      ....hhhhhh....
      ....rrrrrr....
      .HHHHHHHHHHHH.
      ...ffffffff...
      ...fkffffkf...
      ...ffffffff...
      ...ffkffkff...
      ....ffkkff....
      .....ssss.....
      ...ccrrrrcc...
      sccccccccccccs
      sscccccccccccs
      s.ccccbbccccss
      ...cccbbccc...
      ...cccccccc...
      ...cbbccccc...
      ...cbbccccc...
      ...cccccccc...
      ...qqqqqqqq...
      ...cccccccc...
      ...ccc..ccc...
      ...sc.dd.cs...
      ...s..dd..s...
      ......dd......
      ......dd......
      ......dd......
      ......dd......
      ......dd......
      ......dd......
      ......dd......
      .....dddd.....`,
  }, { h: 40 }),
  block('pumpkin', 'A pumpkin.', { o: '#e08024', O: '#ec9440+1', x: '#bc5e18', g: '#567a34', l: '#6a9a3c' }, {
    r: `
      ......gg......
      .....gg..ll...
      ...ooggooll...
      .OOxoOOOxooo..
      OOoxOOOOoxooo.
      OOoxOOOOoxoooo
      OOoxOOOooxoooo
      OOoxOOoooxoooo
      .OoxOooooxooo.
      ..ooxooooxoo..`,
  }),
  block('cactus', 'A cactus: ribbed, spined, a flower on its shoulder.', { g: '#4c9a3c', G: '#58aa48+1', x: '#38762c', w: '#f0e8c0!' }, {
    r: [4, 0, Array.from({ length: 28 }, (_, n) => ['GGxgGxgx', 'GGxgGxgx', 'wGxgGxgx', 'GGxgGxgw', 'GGxwGxgx', 'GGxgGxgx', 'GGxgGwgx'][n % 7])],
  }, { outline: 'none' }),
  block('well', 'A well: a ring of stone, a tiled roof on two posts, a bucket on its rope.', { ...STONE, r: '#b04a36:scales', R: '#c65a44:scales+1', d: '#7a5430:wood', q: '#50361e:wood', o: '#d8c898', b: '#8a6238:wood', i: '#4a4a52:metal', k: '#141c2c!', w: '#4a7ab8!', W: '#8ac0e8!' }, {
    r: `
      ......RRRR......
      .....RRRRRR.....
      ....RRRRRRRR....
      ...rrrrrrrrrr...
      ..rrrrrrrrrrrr..
      .rrrrrrrrrrrrrr.
      rrrrrrrrrrrrrrrr
      .qqqqqqqqqqqqqq.
      ..dd........dd..
      ..dd........dd..
      ..ddbboooobbddii
      ..ddqqooooqqdd.i
      ..dd...o....dd..
      ..dd...o....dd..
      ..dd...o....dd..
      ..dd...o....dd..
      ..dd..ioi...dd..
      ..dd.i...i..dd..
      ..dd.bbbbb..dd..
      ..dd.iiiii..dd..
      ..dd.bbbbb..dd..
      ..dd..bbb...dd..
      .SSSSSSSSSSSSSS.
      SSSSkkkkkkkkSSSS
      SSSkkkkkkkkkkSSS
      SSSkkwwwWwwkkSSS
      SSSSkkwwwwkkSSSS
      .SSSSSSSSSSSSSS.
      sssxsssssxssssss
      xxxxxxxxxxxxxxxx
      sxsssssxsssssxss
      ssssssssssssssss
      xxxxxxxxxxxxxxxx
      sssssxssssxsssss
      ssssssssssssssss
      .xxxxxxxxxxxxxx.`,
  }, { h: 40 }),
];
