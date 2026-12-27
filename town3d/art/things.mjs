// What stands about in the town and in its houses. Each is modelled round its
// own foot, facing x (which the game turns); U to a tile, as the buildings are.
import { U } from './buildings.mjs';
import { person } from './people.mjs';

const K = U / 1.3;
const WOOD = '#8a5a34:wood', DARK = '#4a3122:wood', PALE = '#b88a54:wood', IRON = '#565c6c:metal', BRASS = '#d8a840:metal', STONE = '#8f8a86:stone';
// (There are hundreds of these: a limit on what each costs.)
const TRIS = { palm: 1700, deadtree: 800, pine: 900, oak: 1200, birch: 800, bush: 300, berries: 420, grass1: 70, fern: 90, flower1: 170, flower2: 170, flower3: 170, reeds: 170, wheat: 420, mushrooms: 160 };
const thing = (name, mats, text, o = {}) => ({ name, mats, text: [o.joint || []].flat().map((j) => `joint ${j}\n`).join('') + text.trim(), size: o.size || [128, 128], yaw: o.yaw ?? 40, pitch: o.pitch ?? 20, opt: `scale=${o.scale || 1.6} place=true`, density: K * (o.texel || 2), texel: o.texel || 2, ...(o.anims ? { anims: o.anims } : {}), ...(o.split ? { split: true } : {}), ...(TRIS[name] ? { tris: TRIS[name] } : {}) });

export const DOORS = [
  // The hinge is at zero; the leaf goes off to its left (z).
  thing('door', { w: WOOD, d: DARK, i: IRON, b: BRASS }, `
    part leaf
    w wall (0,23.5,11.5,1.6,23.5,11.5) build=boards run=up size=40,5.6
    d box (1.9,8,11.5,0.6,2,11)
    d box (1.9,39,11.5,0.6,2,11)
    d box (-1.9,8,11.5,0.6,2,11)
    d box (-1.9,39,11.5,0.6,2,11)
    i box (2.4,39,7,0.5,1.1,7.4)
    i box (2.4,8,7,0.5,1.1,7.4)
    i box (-2.4,39,7,0.5,1.1,7.4)
    i box (-2.4,8,7,0.5,1.1,7.4)
    i ball (2.8,39,15,1.3) row=2 by=(0,-31,0)
    i ball (-2.8,39,15,1.3) row=2 by=(0,-31,0)
    i box (2,23,19,0.6,3.4,2)
    i box (-2,23,19,0.6,3.4,2)
    b limb (3.4,24.4,19,0.8) (4.4,21,16.8,0.8) (4.6,18,19,0.9) (4.4,21,21.2,0.8) (3.4,24.4,19,0.8)
    b limb (-3.4,24.4,19,0.8) (-4.4,21,16.8,0.8) (-4.6,18,19,0.9) (-4.4,21,21.2,0.8) (-3.4,24.4,19,0.8)`),
  thing('greatdoor', { w: '#6a3c26:wood', d: DARK, i: IRON, b: BRASS }, `
    part leaf
    w wall (0,24.5,12,1.8,24.5,12) build=panels size=12,16
    d box (0,48,12,2.4,1.6,12)
    d box (0,1.6,12,2.4,1.6,12)
    i box (2.6,36,8,0.5,1.2,8)
    i box (2.6,12,8,0.5,1.2,8)
    i box (-2.6,36,8,0.5,1.2,8)
    i box (-2.6,12,8,0.5,1.2,8)
    b ball (3,36,16.4,1.8) row=2 by=(0,-24,0)
    b ball (-3,36,16.4,1.8) row=2 by=(0,-24,0)
    b limb (3.8,25,20,0.9) (5,21,17.4,0.9) (5.2,17.4,20,1) (5,21,22.6,0.9) (3.8,25,20,0.9)
    b limb (-3.8,25,20,0.9) (-5,21,17.4,0.9) (-5.2,17.4,20,1) (-5,21,22.6,0.9) (-3.8,25,20,0.9)`),
];

export const FURNITURE = [
  thing('bed', { w: WOOD, d: DARK, m: '#e8dcc0', b: '#8a3a40:quilt', p: '#f4ecd8', c: '#c8a050' }, `
    part frame
    w box (0,6,0,24,3,11.6) bevel=0.6
    d limb (-24,0,-11.6,1.8) (-24,23,-11.6,1.6) row=2 by=(0,0,23.2)
    d limb (24,0,-11.6,1.8) (24,15,-11.6,1.6) row=2 by=(0,0,23.2)
    w wall (-24,14,0,1.2,7,11) build=boards run=up size=20,5
    w wall (24,9,0,1.2,4,11) build=boards run=up size=20,5
    d ball (-24,24.4,-11.6,2.2) row=2 by=(0,0,23.2)
    d ball (24,16.4,-11.6,2.2) row=2 by=(0,0,23.2)
    part bedding
    m cushion (0,11,0,23,3,11)
    p cushion (-16,14.4,0,6,2.6,8.6)
    b cushion (5,12.6,0,18,3,12)
    c box (-10.6,14,0,2,1.6,11.8) bevel=0.8`),
  thing('table', { w: WOOD, d: DARK, p: '#d8c8a8', k: '#4a6a9a:glass', y: '#f0e2b8', i: IRON, b: '#c88a44', r: '#b83a34' }, `
    part top
    w wall (0,18,0,13,1.4,13) build=boards size=40,6
    d box (0,15.4,0,10.6,1.6,10.6)
    d limb (-10,0,-10,1.7) (-10,17,-10,2) row=2x2 by=(20,0,0) up=(0,0,20)
    d box (-10,5,0,0.9,1.2,10) row=2 by=(20,0,0)
    part laid
    p lathe (5,20.6,-5) profile=[(4.4,0),(2.6,-1.2),(0,-1.2)] thick=0.6
    b ball (5,21,-5,2.8,1.8,2.2)
    y lathe (-6,19.4,5) profile=[(1.4,6),(1.6,0)] thick=0
    d lathe (-6,19.4,5) profile=[(1.4,1),(3.2,1),(3.4,0)] thick=0
    i limb (-6,25.4,5,0.3) (-6,26.4,5,0.3)
    k lathe (-5,19.4,-6) profile=[(1.1,8.6),(1.1,6.4),(2.4,4.6),(2.4,0)] thick=0
    r ball (6,20.8,6,1.8) row=2 by=(-3.4,0,1.4)`, { joint: 'burn (-6,25.6,5)', anims: 'fx flame fire size=6x10 color=[#f08a30,#ffc850,#fff2b0] n=1 sway=0.6 fps=8 follow=NAME.burn' }),
  thing('chair', { w: PALE, d: DARK, r: '#8a3a40' }, `
    part chair
    w box (0,11,0,6.4,1.1,6.4) bevel=0.5
    r cushion (0,12.6,0,5.4,1.2,5.4)
    d limb (-5.4,0,-5.4,1.1) (-5.4,11,-5.4,1.2) row=2x2 by=(10.8,0,0) up=(0,0,10.8)
    d limb (-6,11,-5.6,1.2) (-8,28,-5.6,1.2) row=2 by=(0,0,11.2)
    w box (-7.6,25,0,0.9,2.2,5.6) bevel=0.4
    w box (-6.9,18.6,0,0.9,1.6,5.6) bevel=0.4
    d box (0,4.6,-5.4,5,0.7,0.7) row=2 by=(0,0,10.8)`),
  thing('stool', { w: PALE, d: DARK }, `
    part stool
    w disc (0,12,0,6.6,1.2) axis=y
    d limb (3,11,0,1.1) (6,0,0,1.2)
    d limb (-1.6,11,3,1.1) (-3.4,0,5.4,1.2)
    d limb (-1.6,11,-3,1.1) (-3.4,0,-5.4,1.2)
    d disc (0,5,0,3.6,0.7) axis=y`),
  thing('pew', { w: WOOD, d: DARK, r: '#7a2c38' }, `
    part pew
    w wall (0,10.4,0,6,1.2,13.6) build=boards size=40,6
    r box (0.6,12.2,0,5,0.8,13) bevel=0.4
    w wall (-6.4,20,0,1.2,8.6,13.6) build=panels size=9,14
    d box (-6.4,29,0,2,1.2,14.4) bevel=0.6
    d box (-1,8,-13.6,7.4,8,1.2) row=2 by=(0,0,27.2)`),
  thing('bench', { w: PALE, d: DARK }, `
    part bench
    w wall (0,11,0,5.6,1.4,14) build=boards size=40,5.6
    d box (0,5,-10,4.4,5,1.6) row=2 by=(0,0,20) taper=0.1
    d box (0,4,0,1,1,10)`),
  thing('hearth', { s: '#7c7672:stone', k: '#5e5a5e:stone', w: DARK, a: '#38343a', f: '#ff9a30:glow', y: '#ffe27a:glow', i: IRON, c: '#b0563e' }, `
    part hearth
    s wall (0,2,0,13,2,13) build=stone size=9,4
    s wall (-3,21,-10,9,17,3) build=stone size=8,6 rough=0.6
    s wall (-3,21,10,9,17,3) build=stone size=8,6 rough=0.6
    k box (-11,21,0,1.4,17,8)
    s wall (-2,39,0,10,3,13) build=stone size=8,6
    w box (0,43,0,12,1.6,14.4) bevel=0.6
    part fire
    w limb (1,6,-6,1.6) (-3,6,6,1.5)
    w limb (-5,6,-5,1.5) (1,7.4,6,1.5)
    f ball (-1,7,0,1.6,0.8,5) blend=0
    part pot
    i limb (-3,37,0,0.6) (-2,26,0,0.6)
    i lathe (-2,17,0) profile=[(3.6,8),(4.6,6.4),(5,3.4),(3.4,0.6),(0,0)] thick=0.8
    part shelf
    c lathe (1,44.6,-9) profile=[(1.6,7),(1.4,6),(2.8,3.6),(2,0)] thick=0
    i lathe (0,44.6,8) profile=[(2.4,4),(2.4,0),(0,0)] thick=0.6`, { joint: 'burn (0,7,0)', anims: 'fx flame fire size=24x22 color=[#8a2a1c,#e0581c,#ff9a30,#ffd860,#fff4b8] n=4 fps=10 follow=NAME.burn\nfx soot sparks size=22x40 color=[#a03018,#ff9a30,#ffe48a] n=6 len=1 fps=10 frames=16 follow=NAME.burn' }),
  thing('barrel', { w: WOOD, i: IRON, d: DARK }, `
    part barrel
    w lathe (0,0,0) profile=[(0,16),(7,16),(7,24.4),(7.8,24.4),(9.6,13),(7.8,0)] thick=0 band=[(i,21.6,19.6),(i,15,13.4),(i,6.6,4.6)] seams=12`),
  thing('crate', { w: PALE, d: WOOD, y: '#d8b45c:straw', r: '#c8402e', g: '#4a7a3c' }, `
    part crate
    w wall (9,9,0,0.8,9,9.6) build=boards size=40,4.6
    w wall (-9,9,0,0.8,9,9.6) build=boards size=40,4.6
    w wall (0,9,9,9.6,9,0.8) build=boards size=40,4.6
    w wall (0,9,-9,9.6,9,0.8) build=boards size=40,4.6
    d box (0,12.4,0,8.6,0.6,8.6)
    d box (-9.6,9,-9.6,1.3,9.4,1.3) row=2x2 by=(19.2,0,0) up=(0,0,19.2)
    y ball (0,13,0,8.2,1.1,8.2) ragged=1`),
  thing('chest', { w: '#7a4a2a:wood', d: DARK, i: IRON, b: BRASS, k: '#2a2030', y: '#f0c848:metal', r: '#b83a4a:gem' }, `
    group box
    part body
    w wall (6.9,6,0,0.7,6,11.6) build=boards size=40,4
    w wall (-6.9,6,0,0.7,6,11.6) build=boards size=40,4
    w wall (0,6,10.9,7.6,6,0.7) build=boards size=40,4
    w wall (0,6,-10.9,7.6,6,0.7) build=boards size=40,4
    d box (0,1.4,0,6.4,0.7,10.4)
    i box (7.7,6,-9,0.6,6.2,1.2) row=2 by=(0,0,18)
    i box (-7.7,6,-9,0.6,6.2,1.2) row=2 by=(0,0,18)
    i box (0,1,0,8.2,1,12)
    group lid at=(-7.6,12.4,0)
    part top
    w disc (7.6,-0.4,0,7.6,11.6) axis=z round=0.6
    i disc (7.6,-0.4,-9,8.3,1.3) axis=z round=0.4
    i disc (7.6,-0.4,9,8.3,1.3) axis=z round=0.4
    b box (15.4,-1.6,0,0.9,2.8,2.2) bevel=0.4`, { split: true }),
  thing('counter', { w: WOOD, d: DARK, p: PALE, m: '#c88a44', k: '#6a8aa8:glass' }, `
    part counter
    w wall (0,11,0,7,11,14) build=panels size=9,18
    p box (0,23.2,0,9,1.4,14.4) bevel=0.6
    d box (7,1.6,0,1,1.6,14)`),
  thing('shelf', { w: WOOD, d: DARK, a: '#8a3a40:leather', b: '#3a5a8a:leather', c: '#4a7a4c:leather', y: '#c89a3c:leather', p: '#e8dcc0', k: '#6fa0a8:glass' }, `
    part case
    d box (-4,23,0,0.8,23,13)
    w box (0,23,-13,5,23,1.2) row=2 by=(0,0,26)
    w box (0,1.4,0,5,1.4,13) row=4 by=(0,0,0) up=(0,14.4,0)
    w box (0,16,0,5,1,13)
    w box (0,30.6,0,5,1,13)
    w box (0,45.4,0,6,1.4,14.4) bevel=0.6
    part books
    a box (0.4,8,-10,3.4,5.2,1.5) row=3 by=(0,0,7.6)
    b box (0.4,7.4,-6.6,3.4,4.6,1.5) row=3 by=(0,0,7.6)
    y box (0.4,8.4,-3.2,3.4,5.6,1) row=2 by=(0,0,7.6)
    c box (0.4,22,-10,3.4,5,1.5) row=2 by=(0,0,3.4)
    a box (0.4,21.4,-2.6,3.4,4.4,1.5) row=2 by=(0,0,3.2)
    k lathe (0,17,7) profile=[(1.2,8),(1.2,6),(3.4,3.4),(3,0)] thick=0
    b box (0.4,36,-10,3.4,4.6,1.5) row=4 by=(0,0,3.3)
    p lathe (0,31.6,7.6) profile=[(2,8.6),(2.8,7),(3.4,3),(2,0)] thick=0`),
  thing('altar', { s: '#d8d0c0:stone', d: '#a89a88:stone', r: '#8a2c3c:weave', a: BRASS, y: '#f4ead0', f: '#ffd878:glow', b: '#2e4a7a:leather' }, `
    part altar
    s box (0,9,0,8,9,20) bevel=1
    d box (0,19.4,0,10,1.6,22.4) bevel=0.8
    d box (0,1.4,0,10,1.4,22) bevel=0.6
    r panel (8.6,13,0) shape=[(-9,8.6),(9,8.6),(9,-8),(0,-11),(-9,-8)] face=front thick=0.8 trim=a w=1.4 sharp
    r box (0,21.2,0,10.6,0.5,9)
    a lathe (0,21,-16) profile=[(2,9),(1,7.6),(1,2),(3,0)] thick=0
    a lathe (0,21,16) profile=[(2,9),(1,7.6),(1,2),(3,0)] thick=0
    y limb (0,30,-16,1.3) (0,37,-16,1.3)
    y limb (0,30,16,1.3) (0,36,16,1.3)
    a disc (-3,33,0,8,0.8) axis=x
    f crystal (-2,26,0,2.4) (-2,42,0,1)
    b box (3,22.6,0,3.6,0.9,4.6) bevel=0.3
    y box (3,23.8,0,3.2,0.5,4.2)`, { joint: ['left (0,37.6,-16)', 'right (0,36.6,16) parent=left'], anims: 'fx flame fire size=6x10 color=[#f08a30,#ffc850,#fff2b0] n=1 sway=0.6 fps=8 follow=NAME.left\nfx flame2 fire size=6x10 color=[#f08a30,#ffc850,#fff2b0] n=1 sway=0.6 fps=8 follow=NAME.right' }),
  thing('sconce', { i: IRON, w: DARK, f: '#ffa838:glow', y: '#ffe48a:glow' }, `
    part sconce
    i box (-0.4,38,0,0.7,5,2.2) bevel=0.3
    i limb (0,36,0,0.8) (5,36,0,0.8) (5.4,40,0,0.8)
    w limb (3.6,33,0,1.3) (6.4,45,0,1.8)
    f ball (6.6,45.4,0,1.7,0.7,1.7) blend=0`, { joint: 'burn (6.6,45.6,0)', anims: 'fx flame fire size=9x15 color=[#c03818,#f07820,#ffb040,#fff0a0] n=2 fps=10 follow=NAME.burn\nfx soot sparks size=12x26 color=[#a03018,#ff9a30,#ffe48a] n=3 len=1 fps=10 frames=16 follow=NAME.burn' }),
  thing('torch', { i: IRON, w: DARK, s: STONE, f: '#ffa838:glow' }, `
    part torch
    s lathe (0,0,0) profile=[(0,5.4),(1.6,5),(2.4,3)] thick=0
    w limb (0,1,0,1.5) (0,26,0,1.7)
    i lathe (0,23,0) profile=[(0,2.2),(2.4,3.2),(5,3.4)] thick=0.6
    w ball (0,27.4,0,2.6,1.6,2.6) blend=0
    f ball (0,28.6,0,1.9,0.9,1.9) blend=0`, { joint: 'burn (0,28.4,0)', anims: 'fx flame fire size=9x15 color=[#c03818,#f07820,#ffb040,#fff0a0] n=2 fps=10 follow=NAME.burn\nfx soot sparks size=12x26 color=[#a03018,#ff9a30,#ffe48a] n=3 len=1 fps=10 frames=16 follow=NAME.burn' }),
  thing('lantern', { i: IRON, f: '#ffcf68:glow', a: BRASS }, `
    part lantern
    i limb (0,0,0,0.6) (0,-7,0,0.6)
    a lathe (0,-14.4,0) profile=[(0.8,7.4),(3.4,4.6),(5,2.6),(5,1.6)] thick=0.8
    f lathe (0,-24,0) profile=[(3.4,11),(3.6,0)] thick=0
    i limb (3.2,-13,-3.2,0.7) (3.2,-24,-3.2,0.7) row=2x2 by=(-6.4,0,0) up=(0,0,6.4)
    a lathe (0,-26,0) profile=[(4.8,2.6),(5,1),(0,0)] thick=0`),
  thing('rack', { w: DARK, p: PALE, i: '#aab4c4:metal', b: BRASS, r: '#8a3438' }, `
    part rack
    w box (-3,17,-12,2,17,1.4) row=2 by=(0,0,24)
    w box (-2,26,0,1.6,1.4,13)
    w box (-1,8,0,2.6,1.4,13)
    i blade (0,10,-7) (0,24,-7) (0,38,-7) w=2 form=sword dir=(0,0,1)
    b limb (0,10,-9.6,1) (0,10,-4.4,1)
    p limb (0,2,-7,1) (0,10,-7,1)
    p limb (0,2,0,1) (1,46,0,1)
    i blade (1,44,0) (1,49,0) (1,55,0) w=2.6 form=leaf dir=(0,0,1)
    p limb (0,3,7,1.1) (0,36,7,1.1)
    i panel (0,32,8) shape=[(-1,4),(6,7),(7,0),(6,-6),(-1,-3)] face=front thick=1.4 sharp
    r disc (3,16,-1,7,1) axis=x
    b ball (4.2,16,-1,2)`),
  thing('bars', { i: IRON }, `
    part bars
    i limb (0,0,-12,0.9) (0,60,-12,0.9) row=7 by=(0,0,4)
    i box (0,12,0,1,1,14) row=3 by=(0,0,0) up=(0,20,0)
    i box (0,34,0,1,1,14)
    i box (0,58,0,1,1,14)`),
  thing('millstone', { s: '#a8a294:stone', w: WOOD, d: DARK, p: '#efe4cc' }, `
    part mill
    w lathe (0,0,0) profile=[(13,10),(13,0)] thick=0
    d disc (0,3,0,13.4,1) axis=y row=2 by=(0,5,0)
    s disc (0,12.6,0,11,2.6) axis=y
    s disc (0,18,0,11,2.6) axis=y
    p ball (9,11.4,6,5,2,5)
    d limb (0,20,0,2.4) (0,60,0,2.4)
    w box (0,34,0,7,1.2,1.4)
    w lathe (0,25,0) profile=[(6.6,7),(2,0)] thick=1`),
  thing('sack', { c: '#c8b088:weave', d: '#8a6a44', p: '#efe4cc' }, `
    part sacks
    c cushion (0,7,0,6.4,8,6)
    c limb (0,14,0,3) (0,18,0,2.4) blend=2
    d disc (0,15.4,0,3.2,0.8) axis=y
    c cushion (3,4,11,8,5,5.6)`),
  thing('hay', { y: '#dca04c:straw', d: '#8a5a30' }, `
    part bale
    y box (0,8,0,9,8,13) bevel=2 ragged=1.4
    y cover (0,14,0,11) form=grass len=3
    d box (0,8,-6,9.4,8.4,0.8) row=2 by=(0,0,12)`),
  thing('rug', { r: '#8a3440:weave', a: '#d8a848', b: '#2f4a72' }, `
    part rug
    r box (0,0.4,0,22,0.4,14)
    a tiles (0,0.8,0,20,12) dir=(0,1,0) form=checker size=4,4
    a box (0,0.6,-12,20,0.4,0.8) row=2 by=(0,0,24)
    a box (-20,0.6,0,0.8,0.4,12.8) row=2 by=(40,0,0)
    b panel (0,0.9,0) shape=[(-12,0),(0,7),(12,0),(0,-7)] face=top thick=0.5 sharp
    a panel (0,1.1,0) shape=[(-6,0),(0,3.6),(6,0),(0,-3.6)] face=top thick=0.5 sharp`),
  thing('runner', { r: '#7a2838:weave', a: '#d8a848' }, `
    part rug
    r box (0,0.4,0,14,0.4,12)
    a box (0,0.6,-10.4,14,0.4,0.8) row=2 by=(0,0,20.8)`),
  thing('pots', { c: '#b0563e', d: '#8a3e34', k: '#5a7a8a', g: '#4a7a3c', y: '#e8c84a' }, `
    part pots
    c lathe (0,0,-5) profile=[(3.6,13),(3,11.4),(6,7),(5.4,2),(3.4,0)] thick=0.8
    k lathe (3,0,6) profile=[(2.6,9),(2.2,8),(4.4,4.6),(3,0)] thick=0.8
    d lathe (-4,0,4) profile=[(5,8),(4,0)] thick=0.8
    g foliage (-4,11,4,5) form=leaf tip=y`),
];

export const STREET = [
  thing('lamp', { i: '#3e4454:metal', f: '#ffcf68:glow', s: STONE, a: BRASS }, `
    part lamp
    s box (0,3,0,5,3,5) bevel=1 taper=0.15
    i limb (0,5,0,1.8) (0,14,0,1.4) (0,56,0,1.1) blend=1
    i disc (0,14,0,2.6,1) axis=y
    i limb (0,56,0,1.2) (6,62,0,1) (11,60,0,0.9) blend=1
    i limb (0,48,0,0.8) (5,54,0,0.8) (8,60,0,0.8) blend=1
    i lathe (11,48,0) profile=[(0.8,12),(4.4,9),(5.4,7)] thick=0.8
    f lathe (11,42,0) profile=[(4,12.6),(3,1.6)] thick=0
    i limb (14.6,55,-3,0.6) (13.4,43,-2.4,0.6) row=2 by=(0,0,6)
    i limb (7.4,55,-3,0.6) (8.6,43,-2.4,0.6) row=2 by=(0,0,6)
    a disc (11,42.6,0,3.8,0.9) axis=y`, { scale: 1.4, size: [140, 160] }),
  thing('notice', { w: WOOD, d: DARK, r: '#a8482e:shingle', p: '#f0e4c4', q: '#e0cc9a', x: '#a83a34' }, `
    part board
    d limb (0,0,-15,2) (0,46,-15,2) row=2 by=(0,0,30)
    w wall (0,30,0,1.4,12,14) build=boards size=40,5
    d box (0,43,0,2,1.4,16)
    d box (0,17.6,0,2,1.2,16)
    r roof (0,46,0,8,8,20) form=gable ridge=z thick=1.6 rows=3
    p panel (1.9,34,-7) shape=[(-4,5),(4,5.4),(3.8,-5),(-4,-4.6)] face=front thick=0.4 sharp
    q panel (1.9,35,3) shape=[(-3.4,4),(3.6,4),(3.4,-5),(-3.4,-5)] face=front thick=0.4 sharp
    p panel (1.9,24,6) shape=[(-5,4),(5,3.6),(5,-3.4),(-4.6,-4)] face=front thick=0.4 sharp
    x disc (2.4,37.6,-7,1,0.3) axis=x
    x disc (2.4,37.6,3,1,0.3) axis=x
    x disc (2.4,26.6,6,1,0.3) axis=x`),
  thing('bell', { w: DARK, a: '#c8923a:metal', d: '#7a4a20:metal', s: STONE, r: '#4e6484:shingle' }, `
    group stand
    part frame
    s box (0,2,0,8,2,17) bevel=1
    w limb (0,3,-14,2.2) (0,52,-14,2.2) row=2 by=(0,0,28)
    w box (0,50,0,2.2,2.2,17)
    w limb (0,40,-13,1.4) (0,49,-5,1.4)
    w limb (0,40,13,1.4) (0,49,5,1.4)
    r roof (0,54,0,11,10,22) form=gable ridge=z thick=1.6 rows=4
    group ringer at=(0,47,0)
    part metal
    d limb (0,1,0,1) (0,-3,0,1.2)
    a lathe (0,-20,0) profile=[(1,17.6),(4.6,16.4),(5.6,12),(6.4,6),(9.6,0.6),(9.6,0)] thick=1.2
    d disc (0,-16.6,0,8.4,0.7) axis=y
    d limb (0,-6,0,0.7) (0,-19,0,0.8)
    d ball (0,-20.6,0,2.2)`, { split: true }),
  thing('sign', { w: DARK, p: PALE, d: '#6a4630' }, `
    part sign
    w limb (0,0,0,1.6) (0,38,0,1.4)
    p panel (1.4,32,2) shape=[(-12,4.4),(10,4.4),(14,0),(10,-4.4),(-12,-4.4)] face=front thick=1.6 sharp trim=d w=0.8
    p panel (-1.4,22,-3) shape=[(-13,0),(-9,4),(10,4),(10,-4),(-9,-4)] face=front thick=1.6 sharp trim=d w=0.8
    d box (2.4,32,0,0.3,0.6,7)
    d box (-2.4,22,-2,0.3,0.6,7)`),
  // The signs over the tavern's and the shop's doors: they hang out from a wall.
  thing('signpony', { i: IRON, w: WOOD, g: '#2f5a48', a: BRASS, p: '#f0e2c0' }, `
    part arm
    i limb (0,0,0,1) (20,0,0,0.9)
    i limb (0,-7,0,0.8) (8,-1,0,0.8)
    i limb (6,0,0,0.5) (6,-4,0,0.5) row=2 by=(11,0,0)
    g panel (11.5,-13,0) shape=[(-9,9),(9,9),(9,-6),(0,-10),(-9,-6)] face=side thick=1.6 sharp trim=a w=1.2
    p panel (11.5,-12.4,1.3) shape=[(-5,-6),(-4,-1),(-6,1),(-4,2),(-2,1),(2,2),(3,6),(6,6),(7,3),(5,2),(4,-1),(5,-6),(3,-6),(2,-2),(-2,-2),(-3,-6)] face=side thick=0.6 sharp
    p panel (11.5,-12.4,-1.3) shape=[(-5,-6),(-4,-1),(-6,1),(-4,2),(-2,1),(2,2),(3,6),(6,6),(7,3),(5,2),(4,-1),(5,-6),(3,-6),(2,-2),(-2,-2),(-3,-6)] face=side thick=0.6 sharp`, { yaw: 60, pitch: 0 }),
  thing('signkettle', { i: IRON, c: '#d0783c:metal', w: WOOD }, `
    part arm
    i limb (0,0,0,1) (20,0,0,0.9)
    i limb (0,-7,0,0.8) (8,-1,0,0.8)
    i limb (11,0,0,0.5) (11,-4,0,0.5)
    c lathe (11,-21,0) profile=[(1,12),(3.6,11),(7,7),(7,2),(5,0),(0,0)] thick=0
    c limb (17,-15,0,1.2) (21,-11,0,0.9)
    c limb (6,-11,0,0.8) (11,-4,0,0.8) (16,-11,0,0.8) blend=1`, { yaw: 60, pitch: 0 }),
  // A market stall: striped awning, fruit in crates, one side let down.
  thing('stall', { w: WOOD, d: DARK, a: '#b83c38:folds', b: '#f0e2c4:folds', p: PALE, r: '#c8402e', g: '#6a9a3c', o: '#e08a2c', y: '#e8cc50', k: '#5a3a6a', n: '#d8b080' }, `
    part frame
    d limb (-14,0,-26,1.7) (-14,52,-26,1.6) row=2 by=(0,0,52)
    d limb (14,0,-26,1.7) (14,44,-26,1.6) row=2 by=(0,0,52)
    w wall (4,11,0,9,10,25) build=boards size=40,5
    p wall (4,22,0,12,1.2,27) build=boards size=50,6
    part awning
    a sheet (-17,53,-29) (17,43,-29) (17,43,-17.4) (-17,53,-17.4)
    b sheet (-17,53,-17.4) (17,43,-17.4) (17,43,-5.8) (-17,53,-5.8)
    a sheet (-17,53,-5.8) (17,43,-5.8) (17,43,5.8) (-17,53,5.8)
    b sheet (-17,53,5.8) (17,43,5.8) (17,43,17.4) (-17,53,17.4)
    a sheet (-17,53,17.4) (17,43,17.4) (17,43,29) (-17,53,29)
    a panel (17,40,-23.2) shape=[(-5.8,3),(5.8,3),(5.8,-2),(0,-4),(-5.8,-2)] face=front thick=0.9 row=3 by=(0,0,23.2)
    b panel (17,40,-11.6) shape=[(-5.8,3),(5.8,3),(5.8,-2),(0,-4),(-5.8,-2)] face=front thick=0.9 row=2 by=(0,0,23.2)
    part goods
    w box (6,25.4,-18,7,2,7) row=3 by=(0,0,17.4)
    r ball (2,28.6,-22,2.5) row=3x2 by=(4.4,0,0.4) up=(0,0,4.6)
    r ball (4.4,31.6,-19.8,2.4) row=2 by=(4,0,0.4)
    g foliage (4,28,-2,3.6) (8,28,1,3.6) (4,28,3,3.2) form=leaf
    o ball (2,28.4,13,2.4) row=3x3 by=(4.2,0,0.4) up=(0,0,4.2)
    o ball (4.2,31.4,15.4,2.3) row=2 by=(4,0,0.6)
    n cushion (-18,6,16,6,7,6)
    y cushion (-19,5,-14,6,6,6)`, { scale: 1.3, size: [150, 140] }),
  thing('stall2', { w: WOOD, d: DARK, a: '#3a6a8a:folds', b: '#e8d8b4:folds', p: PALE, c: '#b0563e', k: '#5a8a9a', g: BRASS, m: '#8a4a6a:weave', y: '#d8a840:weave', t: '#3f7a5a:weave' }, `
    part frame
    d limb (-14,0,-26,1.7) (-14,52,-26,1.6) row=2 by=(0,0,52)
    d limb (14,0,-26,1.7) (14,44,-26,1.6) row=2 by=(0,0,52)
    w wall (4,11,0,9,10,25) build=boards size=40,5
    p wall (4,22,0,12,1.2,27) build=boards size=50,6
    part awning
    a sheet (-17,53,-29) (17,43,-29) (17,43,29) (-17,53,29)
    b panel (17,40,-23.2) shape=[(-5.8,3),(5.8,3),(5.8,-2),(0,-4),(-5.8,-2)] face=front thick=0.9 row=5 by=(0,0,11.6)
    part goods
    c lathe (4,23,-20) profile=[(2.6,10),(2.2,9),(4.6,5),(3,0)] thick=0.8
    k lathe (9,23,-12) profile=[(1.8,8),(1.6,7),(3.6,4),(2.4,0)] thick=0.8
    c lathe (2,23,-10) profile=[(5,4),(3,0)] thick=0.8
    g lathe (7,23,-2) profile=[(3.4,5.6),(2.6,1),(0,0)] thick=0.7
    m limb (0,26,8,2.8) (12,26,8,2.8)
    y limb (0,26,14,2.8) (12,26,14,2.8)
    t limb (1,30.6,11,2.7) (12,30.6,11,2.7)
    m cloth (17,38,20,5) (17,28,20,6) folds=3 dir=(1,0,0)`, { scale: 1.3, size: [150, 140] }),
  thing('cart', { w: WOOD, d: DARK, i: IRON, y: '#dca04c:straw', c: '#c8b088:weave' }, `
    part cart
    w wall (0,17,0,20,1.4,12) build=boards size=50,6
    w wall (0,22,-12,20,5,1) build=boards size=50,5
    w wall (0,22,12,20,5,1) build=boards size=50,5
    w wall (-20,22,0,1,5,12) build=boards size=50,5
    d wheel (-2,12,-15,12,1.6) axis=z n=8 hub=i
    d wheel (-2,12,15,12,1.6) axis=z n=8 hub=i
    d limb (-2,12,-15,1.4) (-2,12,15,1.4)
    d limb (18,16,-9,1.4) (46,10,-7,1.2) row=2 by=(0,0,16)
    d limb (18,15,0,1.4) (19,0,0,1.3)
    y ball (-6,23.4,0,13,6,10.4) ragged=1.6
    c cushion (10,23,2,6,5,7)`, { scale: 1.3, size: [150, 128] }),
  thing('anvil', { i: '#6a7080:metal', w: WOOD, d: DARK, s: STONE }, `
    part anvil
    w lathe (0,0,0) profile=[(6.6,11),(7.6,0)] thick=0 band=[(d,9,7.6)]
    i box (0,13,0,4,2,3) taper=0.2
    i box (0,18,0,8,2.6,3.2) bevel=0.4
    i limb (8,18.4,0,2.4) (15,19.4,0,0.7) blend=0.5`),
  thing('blocks', { s: '#a09a90:stone', d: '#7c766e:stone' }, `
    part blocks
    s wall (0,9,0,14,9,14) build=stone size=28,18 rough=0.3
    s wall (3,25,-2,11,7,10) build=stone size=22,14 rough=0.3
    d rock (17,4,9,7,5,6) seed=4
    d rock (-16,3,-10,5,4,5) seed=9`),
  thing('grave', { s: '#8e9490:stone', g: '#4a7a44', d: '#5a4436' }, `
    part grave
    d ball (9,0,0,14,3,7) ragged=1
    s panel (-6,13,0) shape=[(-7,-13),(-7,6),(-4,11),(0,13),(4,11),(7,6),(7,-13)] face=front thick=3.6 tilt=(4,0,3)
    s box (-6,1.6,0,4,1.8,9) bevel=0.8
    s box (-4,18,0,0.6,5,0.9)
    s box (-4,19.4,0,0.6,0.9,3.4)
    g cover (-6,4,5,6) form=moss
    g cover (10,2,0,8) form=grass len=4`),
  thing('grave2', { s: '#7c8288:stone', g: '#4a7a44', d: '#5a4436' }, `
    part grave
    d ball (9,0,0,14,3,7) ragged=1
    s box (-6,16,0,2,15,2.4) bevel=0.5
    s box (-6,21,0,2,2.4,8.4) bevel=0.5
    s box (-6,2,0,4.4,2.4,6.4) bevel=0.8
    s disc (-6,21,0,6,1) axis=x
    g cover (-6,6,2,5) form=moss`),
  thing('fence', { w: DARK, p: WOOD }, `
    part fence
    p limb (0,0,-14,1.8) (0,24,-14,1.5)
    w box (0.6,18,0,0.8,1.4,14) tilt=(0,1,0)
    w box (0.6,9,0,0.8,1.4,14)`),
  thing('dummy', { w: WOOD, y: '#d0a850:straw', c: '#b89868:weave', r: '#a83a34', d: DARK }, `
    part dummy
    d box (0,1,0,9,1,2) 
    d box (0,1,0,2,1,9)
    w limb (0,0,0,1.8) (0,40,0,1.6)
    w limb (0,30,-15,1.5) (0,30,15,1.5)
    c lathe (0,16,0) profile=[(4,19),(7,15),(6.4,6),(5,0)] thick=0 band=[(d,3,1.6),(d,12,10.6)]
    y ball (0,15.4,0,5,2.4,5) ragged=1.4
    r disc (6.6,26,0,3.4,0.8) axis=x
    c ball (0,40,0,5,5.6,5)
    y foliage (0,30,-16,2.6) form=drop
    y foliage (0,30,16,2.6) form=drop`),
  thing('well', { s: '#8f8a86:stone', w: DARK, r: '#8a4a34:shingle', k: '#2a4a70', p: PALE, i: IRON, c: '#c8b088' }, `
    part well
    s lathe (0,0,0) profile=[(14,15),(17,15),(17,0)] thick=0
    s disc (0,15.6,0,18,1.4) axis=y
    k disc (0,16.4,0,13,0.9) axis=y
    w limb (0,14,-15,1.8) (0,44,-15,1.8) row=2 by=(0,0,30)
    w limb (0,37,-18,1.6) (0,37,18,1.6)
    c limb (0,37,0,2.6) (0,37,5,2.6)
    c limb (2.4,36,2,0.5) (2.4,26,2,0.5)
    p lathe (2.4,18,2) profile=[(4,8),(3.2,0),(0,0)] thick=0.7 band=[(i,6.4,5.2),(i,2.4,1.2)]
    r roof (0,45,0,14,12,22) form=gable ridge=z thick=1.8 rows=5`, { scale: 1.3 }),
  thing('sails', { w: DARK, c: '#e8dcc0:weave', i: IRON }, `
    part hub
    i disc (0,0,0,6,3) axis=x
    w limb (0,0,0,2.4) (0,88,0,1.4)
    w limb (0,0,0,2.4) (0,-88,0,1.4)
    w limb (0,0,0,2.4) (0,0,88,1.4)
    w limb (0,0,0,2.4) (0,0,-88,1.4)
    part cloth
    c panel (0.6,52,8) shape=[(-7,34),(9,34),(8,-34),(-7,-34)] face=front thick=1 sharp
    c panel (0.6,-52,-8) shape=[(-9,34),(7,34),(7,-34),(-8,-34)] face=front thick=1 sharp
    c panel (0.6,-8,52) shape=[(-34,8),(34,9),(34,-8),(-34,-7)] face=front thick=1 sharp
    c panel (0.6,8,-52) shape=[(-34,7),(34,7),(34,-9),(-34,-8)] face=front thick=1 sharp
    part laths
    w box (1.4,24,8,0.6,0.8,8.6) row=7 by=(0,10,0)
    w box (1.4,-24,-8,0.6,0.8,8.6) row=7 by=(0,-10,0)
    w box (1.4,-8,24,0.6,8.6,0.8) row=7 by=(0,0,10)
    w box (1.4,8,-24,0.6,8.6,0.8) row=7 by=(0,0,-10)`, { scale: 0.7, size: [140, 140], texel: 1.5, yaw: 20, pitch: 4 }),
];

// What grows. Large quiet masses, ragged at the edge.
const GROW = { texel: 1.5, scale: 0.8, size: [150, 170], pitch: 10 };
// A pine's skirts: rings of needles, each ring smaller and higher.
const tiers = () => [[30, 17, 12, 7], [50, 14, 11, 6], [68, 11, 9.6, 6], [84, 8, 8, 5], [98, 5, 6.6, 4]].map(([y, r, m, n], k) => `g foliage ${Array.from({ length: n }, (_, i) => { const a = ((i + (k % 2) / 2) / n) * Math.PI * 2; return `(${(Math.cos(a) * r).toFixed(1)},${y - (i % 2) * 3},${(Math.sin(a) * r).toFixed(1)},${m})`; }).join(' ')} form=needle tip=t`).join('\n') + '\ng foliage (0,111,0,6) (0,119,0,3.6) form=needle tip=t';
// A frond: a stalk that goes up from the crown, over, and hangs, with leaflets off both sides of it, swept to its tip.
const frond = (x, y, z, a, L, up, m, t) => {
  const c = Math.cos(a), s = Math.sin(a), at = (q) => [L * q * (1 - 0.12 * q), up * Math.sin(q * 2.5) - 20 * q * q * q], P = (r, h, w) => `(${(x + c * r - s * w).toFixed(1)},${(y + h).toFixed(1)},${(z + s * r + c * w).toFixed(1)})`, out = [`${m} blade ${P(0, 0, 0)} ${P(...at(0.4), 0)} ${P(...at(0.75), 0)} ${P(...at(1.04), 0)} w=2.6 form=leaf dir=(${(-s).toFixed(2)},0,${c.toFixed(2)})`];
  for (let i = 0; i < 6; i++) for (const d of [1, -1]) { const q = 0.2 + i * 0.145, [r, h] = at(q), l = 12.5 * Math.sin(0.5 + q * 2.2), dx = c * 0.8 - s * d * 0.5, dz = s * 0.8 + c * d * 0.5; out.push(`${i % 2 ? t : m} blade ${P(r, h, 0)} ${P(r + 3.2, h - 0.6, d * l * 0.55)} ${P(r + 7, h - 5.5, d * l)} w=2.7 form=leaf dir=(${dx.toFixed(2)},0,${dz.toFixed(2)})`); }
  return out.join('\n    ');
};
export const GREEN = [
  thing('oak', { b: '#5e4634:bark', g: '#4f8a3c', t: '#8fbf50' }, `
    joint a (0,0,0)
    joint b (3,34,2) parent=a
    joint c (-2,58,-3) parent=b
    part trunk
    b limb (a,9) (0,12,0,6.6) (b,5.4) (c,4) ragged=1
    b limb (b,4.4) (18,58,14,2.4)
    b limb (b,4) (-16,60,-16,2.4)
    b limb (0,6,0,5) (14,0,6,2) 
    b limb (0,6,0,5) (-10,0,12,2)
    b limb (0,6,0,5) (-4,0,-14,2)
    part crown
    g foliage (c,4,26,0,28) (c,20,10,18,20) (c,-20,12,-18,21) (c,16,14,-20,17) (c,-18,10,20,18) (c,0,42,4,19) form=leaf tip=t`, { ...GROW, tris: 0 }),
  thing('birch', { b: '#e0dcd0:bark', k: '#4a4448', g: '#7aa83e', t: '#c8c850' }, `
    joint a (0,0,0)
    joint b (2,40,-1) parent=a
    joint c (-1,80,2) parent=b
    part trunk
    b limb (a,5) (b,3.6) (c,2.2)
    k line (1,18,-3) (4.6,19,1) 
    b limb (b,2) (14,66,8,1.2)
    b limb (b,2) (-12,70,-8,1.2)
    part crown
    g foliage (c,0,14,0,17) (c,11,-6,9,14) (c,-11,-4,-9,14) (c,2,30,1,11) (c,-6,-12,12,11) form=leaf tip=t`, GROW),
  thing('pine', { b: '#4e3a30:bark', g: '#2f5f4c', t: '#6a9a6a' }, `
    joint a (0,0,0)
    joint c (0,120,0) parent=a
    part trunk
    b limb (a,6) (c,1.6)
    b limb (0,4,0,4) (9,0,5,1.6)
    b limb (0,4,0,4) (-7,0,-8,1.6)
    part crown
    ${tiers()}`, { ...GROW, size: [130, 190] }),
  // A palm: a leaning trunk ringed with old leaf-stalks, and fronds that go up, out and hang.
  thing('palm', { b: '#8a6a48:bark', d: '#5e4634', g: '#3f7a38', h: '#6a9c40', n: '#6a4a30' }, `
    part trunk
    b limb (0,0,0,7) (2,10,0,4.6) (8,48,1,3.6) (12,84,2,3) (12,104,2,3.4)
    ${[12, 24, 36, 48, 60, 72, 84, 95].map((y, i) => `d disc (${(2 + y * 0.115).toFixed(1)},${y},${(y / 50).toFixed(1)},${(4.9 - y * 0.012).toFixed(1)},1) axis=y`).join('\n    ')}
    n ball (15,103,4,2.6) blend=0
    n ball (10,102,6,2.6) blend=0
    n ball (10,103,-2,2.4) blend=0
    part crown
    ${Array.from({ length: 10 }, (_, i) => frond(12, 106, 2, (i / 10) * Math.PI * 2 + (i % 2) * 0.2, 42 + (i % 3) * 4, i % 2 ? 17 : 6, i % 3 ? 'g' : 'h', i % 3 ? 'h' : 'g')).join('\n    ')}`, { ...GROW, size: [150, 180] }),
  // A dead one: a split trunk, bare limbs that turn at every joint.
  thing('deadtree', { b: '#7a6c62:bark', d: '#4c4040:bark' }, `
    part trunk
    b limb (0,0,0,9) (1,12,0,6) (-2,34,2,5) (2,56,-1,3.6) (-3,78,3,2.4) (3,96,0,0.8) ragged=1
    b limb (0,5,0,5) (15,0,7,1.6)
    b limb (0,5,0,5) (-12,0,10,1.6)
    b limb (0,5,0,4.6) (-4,0,-15,1.6)
    b limb (-1,38,2,3.6) (13,50,10,2.6) (17,64,9,1.8) (28,74,16,0.7)
    b limb (16,62,9,1.7) (13,76,14,0.6)
    b limb (1,52,-1,3.2) (-14,62,-11,2.4) (-18,76,-9,1.6) (-29,84,-16,0.6)
    b limb (-17,72,-9,1.6) (-14,88,-15,0.6)
    b limb (0,64,0,2.4) (9,76,-11,1.6) (8,88,-16,0.6)
    b limb (-2,24,2,3) (-12,30,10,1.8) (-15,28,12,1.4)
    d ball (4,30,3.6,1.6,2.8,1.4) blend=0`, GROW),
  thing('bush', { g: '#5a8a3e', t: '#e0d060', b: '#5e4634' }, `
    part bush
    g foliage (0,8,0,10.4) (8,6,7,8) (-7,6,-7,8.4) form=leaf tip=t`, { texel: 2 }),
  thing('berries', { g: '#3f7848', r: '#c8323c', b: '#5e4634' }, `
    part bush
    g foliage (0,9,0,10.6) (7,7,8,8) (-8,7,-5,8.4) form=leaf
    r ball (8.4,12,3,1.8)
    r ball (4,16.6,-2,1.8)
    r ball (9.6,8,8,1.8)
    r ball (-3,16.4,5,1.8)
    r ball (-10,11,-6,1.8)
    r ball (5,9,12,1.8)
    r ball (1,11,-9,1.8)`, { texel: 2 }),
  thing('grass1', { g: '#6a9a40', t: '#a8c458' }, `
    part tuft
    g blade (0,0,0) (3,7,1) (8,12,2) w=1.4 form=leaf dir=(0,0,1)
    g blade (-1,0,1) (-3,8,3) (-7,13,6) w=1.4 form=leaf dir=(1,0,1)
    t blade (0,0,-1) (1,9,-2) (3,16,-4) w=1.4 form=leaf dir=(1,0,0)
    g blade (1,0,0) (2,6,4) (3,10,9) w=1.4 form=leaf dir=(1,0,0)
    t blade (-1,0,-1) (-4,6,-4) (-8,9,-8) w=1.4 form=leaf dir=(0,0,1)`, { texel: 2, size: [64, 64] }),
  thing('fern', { g: '#3f7a48', t: '#88b858' }, `
    part fern
    g blade (0,0,0) (7,8,0) (15,6,0) w=3 form=leaf dir=(0,0,1)
    g blade (0,0,0) (2,9,7) (4,7,14) w=3 form=leaf dir=(1,0,0)
    t blade (0,0,0) (-6,9,4) (-13,8,8) w=3 form=leaf dir=(0.5,0,1)
    g blade (0,0,0) (-5,8,-6) (-10,6,-12) w=3 form=leaf dir=(1,0,-0.6)
    t blade (0,0,0) (4,10,-6) (8,9,-12) w=3 form=leaf dir=(1,0,0.6)`, { texel: 2, size: [64, 64] }),
  ...[['flower1', '#f4ead8', '#e8b83c'], ['flower2', '#d8483c', '#f0c040'], ['flower3', '#e8c03c', '#a85a20']].map(([n, c, m]) => thing(n, { g: '#4f8a3c', c, y: m }, `
    part stems
    g limb (0,0,0,0.7) (1,11,1,0.6)
    g limb (0,0,0,0.7) (-4,8,3,0.6)
    g limb (0,0,0,0.7) (3,7,-5,0.6)
    g blade (0,0,0) (4,4,3) (7,5,6) w=1.6 form=leaf dir=(1,0,-1)
    g blade (0,0,0) (-4,4,-3) (-7,5,-5) w=1.6 form=leaf dir=(1,0,-1)
    c disc (1,11.4,1,3,0.8) axis=y
    c disc (-4,8.4,3,2.6,0.8) axis=y
    c disc (3,7.4,-5,2.6,0.8) axis=y
    y ball (1,12,1,1.2)
    y ball (-4,9,3,1.1)
    y ball (3,8,-5,1.1)`, { texel: 2, size: [64, 64] })),
  thing('reeds', { g: '#7a9a4c', b: '#7a4a2c', t: '#b8b060' }, `
    part reeds
    g blade (0,0,0) (2,16,1) (6,30,2) w=1.6 form=leaf dir=(0,0,1)
    g blade (4,0,3) (3,14,5) (0,27,9) w=1.6 form=leaf dir=(1,0,0)
    t blade (-4,0,-2) (-6,13,-4) (-11,24,-6) w=1.6 form=leaf dir=(0,0,1)
    g blade (3,0,-4) (5,12,-6) (9,22,-10) w=1.6 form=leaf dir=(1,0,0)
    g limb (-2,0,3,0.7) (-3,30,4,0.6)
    b limb (-3,30,4,1.5) (-3.4,37,4.4,1.5)
    g limb (2,0,-1,0.7) (3,26,-2,0.6)
    b limb (3,26,-2,1.5) (3.4,32,-2.4,1.5)`, { texel: 2, size: [80, 96] }),
  thing('wheat', { g: '#b8893c', y: '#e8a848' }, `
    part wheat
    g limb (-9,0,-9,0.8) (-8,20,-8,0.7) row=4x4 by=(6,0,1.4) up=(1.2,0,6)
    y blade (-8,18,-8) (-7.4,24,-7) (-5.6,29,-5) w=1.3 form=leaf dir=(1,0,-1) row=4x4 by=(6,0,1.4) up=(1.2,0,6)`, { texel: 2, size: [96, 96] }),
  thing('mushrooms', { c: '#c83c34', p: '#f0e6d4' }, `
    part shrooms
    p limb (0,0,0,1.6) (0,7,0,1.2)
    c lathe (0,5,0) profile=[(0,6),(4,4.6),(6,1),(5.6,0)] thick=0
    p dot (3,10,2) size=2x2
    p limb (6,0,4,1.2) (7,4,5,1)
    c lathe (7,3,5) profile=[(0,4),(2.8,3),(4,0.6)] thick=0`, { texel: 2, size: [64, 64] }),
  thing('rock1', { s: '#858a90:stone', g: '#5a8048' }, `
    part rock
    s rock (0,9,0,16,12,14) seed=3
    s rock (13,5,9,8,7,8) seed=7
    g cover (-2,18,0,9) form=moss`, { texel: 1.5 }),
  thing('rock2', { s: '#7c8088:stone', g: '#5a8048' }, `
    part rock
    s rock (0,6,0,9,7,11) seed=12
    s rock (-9,3,7,5,4,5) seed=5`, { texel: 1.5 }),
  thing('crag', { s: '#747a88:stone', d: '#5a6070:stone', n: '#eef4fa', g: '#4a7050' }, `
    part crag
    s rock (0,40,0,60,56,54) seed=21
    s rock (40,24,30,34,34,30) seed=22
    d rock (-38,26,-26,36,40,34) seed=23
    s rock (-10,76,8,30,30,26) seed=24
    n cover (-8,98,6,26) form=moss
    g cover (40,46,30,24) form=moss`, { texel: 1, scale: 0.7, size: [170, 150], pitch: 10 }),
];

// The hero on the square: a person of stone, half again as large as life.
const ston = (o) => Object.fromEntries(Object.entries(o));
export const STATUE = [{ ...person({
  name: 'statue', k: 3.7,
  J: { hand_r: '(15,60,-13)', elb_r: '(3,64,-18)', hand_l: '(8,60,15)', elb_l: '(-4,64,19)', chest: '(1,72,0)', head: '(4,93,1)' },
  more: ['cape1 (-10,79,0) parent=chest', 'cape2 (-15,58,0) parent=cape1', 'cape3 (-18,28,0) parent=cape2'],
  mats: ston({ s: '#a4a89c:stone', d: '#7e847c:stone', e: '#5e645e!', m: '#5c8a5e', a: '#c89a3c:metal' }),
  body: `
  part plinth
  s box (0,-12,0,22,12,22) bevel=2
  d box (0,-26,0,30,4,30) bevel=2
  d box (0,-1,0,24,2,24) bevel=1
  a panel (23,-12,0) shape=[(-12,6),(12,6),(12,-6),(-12,-6)] face=front thick=1.4 sharp
  part body
  s torso (hip,8.6) (chest,10.4) (neck,3.8) neck=s hips=s belt=d skirt=14 hem=d folds=5
  part legs
  s leg (thigh_l,7) (knee_l,5.2) (foot_l,3.8) boot=d high=0.7
  s leg (thigh_r,7) (knee_r,5.2) (foot_r,3.8) boot=d high=0.7
  d foot (foot_l,4.2) len=14 form=boot sole=d
  d foot (foot_r,4.2) len=14 form=boot sole=d
  part arms
  s arm (sho_l,5) (elb_l,4) (hand_l,2.8) loose=0.4
  s arm (sho_r,5) (elb_r,4) (hand_r,2.8) loose=0.4
  s hand (hand_l,3.9) dir=(0.6,-0.8,-0.6) palm=(0,0,-1) grip=0.8
  s hand (hand_r,3.9) dir=(0.4,-1,0) palm=(0,0,1) grip=1
  part head
  s head (head,8) eye=e white=s brows=d lips=d jaw=1.1 nose=1.1 chin=1.1
  s hair (head,8) len=9 n=9 fringe=0.3 vary=0.5
  part cape
  d cloth (cape1,12) (cape2,15) (cape3,18) folds=4 deep=2
  part sword
  s blade (hand_r,3,-6,0) (hand_r,4,-28,1) (hand_r,5,-56,2) w=2.8 form=sword dir=(0,0,1)
  d limb (hand_r,3,-4,-7,1.4) (hand_r,3,-4,7,1.4)
  d limb (hand_r,2,-4,0,1.4) (hand_r,1,8,0,1.4)
  part age
  m cover (cape1,0,2,0,8) form=moss
  m cover (4,1,16,8) form=moss`,
}), texel: 1, size: [150, 170] }];

// What can be picked up and carried in the hand; the grip's at zero.
const small = (n, m, t, o) => thing(n, m, t, { texel: 4, scale: 3, size: [96, 96], ...o });
export const HELD = [
  small('mug', { w: PALE, i: IRON, f: '#f4ecd8' }, `
    part mug
    w lathe (0,-5,0) profile=[(3.4,10),(3.7,0),(0,0)] thick=0.7 band=[(i,9,7.6),(i,2.4,1)] seams=8
    f ball (0,5.4,0,3,1.2,3)
    w limb (0,3.4,3.4,0.8) (0,2.6,6.4,0.8) (0,-1.6,6.4,0.8) (0,-2.6,3.4,0.8) blend=0.6`),
  small('apple', { r: '#c8382e', g: '#5a8a3a', b: '#5e4634' }, `
    part apple
    r lathe (0,-3,0) profile=[(0,5.4),(1.4,6.2),(3.4,4.6),(3.2,2),(1.4,0),(0,0.4)] thick=0
    b limb (0,2.6,0,0.4) (0.5,4.6,0.3,0.4)
    g blade (0.4,3.4,0) (1.6,4.4,0.4) (2.8,4.4,0.6) w=0.6 form=leaf dir=(0,0,1)`),
  small('bread', { b: '#c88440', d: '#8a4e28' }, `
    part loaf
    b ball (0,0,0,3.4,3,7)
    d groove (0,3,-4) (1,3,-2) w=0.7
    d groove (0,3.2,-1) (1,3.2,1) w=0.7
    d groove (0,3,2) (1,3,4) w=0.7`),
  small('candle', { y: '#f0e2b8', i: IRON, a: BRASS }, `
    part candle
    a lathe (0,-5,0) profile=[(1.6,3),(4,1),(4.4,0)] thick=0
    y limb (0,-3,0,1.4) (0,5,0,1.3)
    i limb (0,5,0,0.3) (0,6.4,0,0.3)`, { joint: 'burn (0,5.6,0)', anims: 'fx flame fire size=6x10 color=[#f08a30,#ffc850,#fff2b0] n=1 sway=0.6 fps=8 follow=NAME.burn' }),
];
