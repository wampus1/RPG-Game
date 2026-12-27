// Weapons and tools, each stood on end with the fist at the origin, its edge
// towards x. m: the metal (or stone, or gold) it's made of, q wood, d leather,
// t fittings, k dark.
const MATS = { m: '#8c9cb4:metal', n: '#6a7488:metal', q: '#7a5434:wood', d: '#48301f:leather', t: '#c8a050:metal', k: '#2a2630', y: '#e8dcc0', r: '#8a3a2a' };
const arm = (name, text, o = {}) => ({ name: `w_${name}`, density: o.density ?? 64, yaw: 25, pitch: 6, size: [o.w ?? 96, o.h ?? 132], mats: { ...MATS, ...o.mats }, opt: o.opt ?? '', text: ['joint grip (0,0,0)', 'part arm', ...text.trim().split('\n').map((l) => l.trim())].join('\n') });
const HILT = (g = 5, w = 7, pom = 1.9) => `d limb (grip,0,-6,0,1.25) (grip,0,3.6,0,1.35)
  t limb (grip,0,-5,0,1.5) (grip,0,-4.2,0,1.5)
  t limb (grip,0,2.6,0,1.55) (grip,0,3.4,0,1.55)
  t ball (grip,0,-8,0,${pom},${pom},${pom * 0.8})
  t limb (grip,${-w},4.4,0,1) (grip,0,5,0,1.6) (grip,${w},4.4,0,1)
  t ball (grip,${-w},4.4,0,1.4)
  t ball (grip,${w},4.4,0,1.4)`;
const POLE = (a, b, r = 1.25) => `q limb (grip,0,${a},0,${r}) (grip,0,${b},0,${r})`;
export const ARMS = [
  arm('sword', `m blade (grip,0,5,0) (grip,0,30,0) (grip,0,53,0) w=3.1 form=sword dir=(0,0,1)
    n limb (grip,0,7,0,0.9) (grip,0,34,0,0.7)
    ${HILT()}`),
  arm('short', `m blade (grip,0,5,0) (grip,0,20,0) (grip,0,38,0) w=3.6 form=sword dir=(0,0,1)
    n limb (grip,0,7,0,1) (grip,0,26,0,0.7)
    ${HILT(5, 5.4)}`),
  arm('great', `m blade (grip,0,8,0) (grip,0,42,0) (grip,0,78,0) w=4.2 form=sword dir=(0,0,1)
    n limb (grip,0,10,0,1.1) (grip,0,52,0,0.8)
    m limb (grip,-4.6,13,0,1) (grip,0,12,0,1.2) (grip,4.6,13,0,1)
    d limb (grip,0,-15,0,1.4) (grip,0,6,0,1.5)
    t limb (grip,0,-4.6,0,1.7) (grip,0,-3.8,0,1.7)
    t ball (grip,0,-17.4,0,2.6,2.6,2)
    t limb (grip,-11,6.4,0,1.2) (grip,0,7.6,0,2) (grip,11,6.4,0,1.2)
    t ball (grip,-11,6.4,0,1.8)
    t ball (grip,11,6.4,0,1.8)`, { h: 180 }),
  arm('sabre', `m blade (grip,0.6,5,0) (grip,3.4,24,0) (grip,1.4,40,0) (grip,-4,52,0) w=2.9 form=sword dir=(0,0,1)
    d limb (grip,0,-6,0,1.25) (grip,0,3.6,0,1.35)
    t limb (grip,-3.4,4.4,0,1) (grip,0,5,0,1.6) (grip,5,3.6,0,1) (grip,5.4,-3,0,0.9) (grip,1,-7.6,0,1)
    t ball (grip,-1,-7.6,0,1.9)`),
  arm('dagger', `m blade (grip,0,4,0) (grip,0,13,0) (grip,0,23,0) w=2.6 form=sword dir=(0,0,1)
    d limb (grip,0,-5,0,1.15) (grip,0,2.6,0,1.25)
    t limb (grip,-4,3.6,0,0.9) (grip,4,3.6,0,0.9)
    t ball (grip,0,-6.4,0,1.6)`, { h: 72 }),
  arm('axe', `${POLE(-8, 40)}
    d limb (grip,0,-6,0,1.6) (grip,0,3,0,1.6)
    q ball (grip,0,-8.6,0,1.8)
    m box (grip,0,35,0,2.6,3.6,2) bevel=0.6
    m panel (grip,8,35,0) shape=[(-6.4,2.6),(1,5),(5,9),(6.6,3),(6.6,-4),(4,-9.6),(0,-5.4),(-6.4,-2.6)] face=side thick=1.8
    m panel (grip,13.4,34.6,0) shape=[(-1,8),(1,9),(2.6,3),(2.6,-4),(0.6,-9.4),(-1,-8)] face=side thick=0.9
    n box (grip,-3.4,35,0,1.6,2.4,1.7) bevel=0.4`),
  arm('greataxe', `${POLE(-22, 52, 1.4)}
    d limb (grip,0,-8,0,1.8) (grip,0,6,0,1.8)
    d limb (grip,0,18,0,1.7) (grip,0,24,0,1.7)
    t ball (grip,0,-23,0,2)
    m box (grip,0,45,0,2.8,5,2.2) bevel=0.6
    m panel (grip,9,45,0) shape=[(-7,3),(0,6),(5,13),(8.4,6),(9,0),(8.4,-6),(5,-13),(0,-6),(-7,-3)] face=side thick=2
    m panel (grip,-9,45,0) shape=[(7,3),(0,6),(-5,13),(-8.4,6),(-9,0),(-8.4,-6),(-5,-13),(0,-6),(7,-3)] face=side thick=2
    m blade (grip,0,50,0) (grip,0,60,0) w=2 form=spade dir=(0,0,1)`, { h: 180 }),
  arm('pick', `${POLE(-9, 38, 1.35)}
    d limb (grip,0,-6,0,1.7) (grip,0,3,0,1.7)
    m box (grip,0,36,0,2.8,2.8,2.3) bevel=0.6
    m limb (grip,2,36.4,0,2.2) (grip,10,34.6,0,1.7) (grip,18,29.4,0,0.6)
    m limb (grip,-2,36.4,0,2.2) (grip,-10,34.6,0,1.7) (grip,-17,30,0,0.8)`),
  arm('shovel', `${POLE(-12, 34, 1.3)}
    q limb (grip,-4,-13,0,1.2) (grip,4,-13,0,1.2)
    m limb (grip,0,28,0,1.8) (grip,0,36,0,1.6)
    m panel (grip,0.6,42,0) shape=[(-5,7),(5,7),(6,2),(5.4,-5),(0,-10),(-5.4,-5),(-6,2)] face=front thick=1.4 bend=9 tilt=(180,0,0)`),
  arm('hoe', `${POLE(-16, 46, 1.25)}
    m limb (grip,0,44,0,1.8) (grip,4,46,0,1.5)
    m panel (grip,7,41,0) shape=[(-5,5),(5,5),(6,-5),(-6,-5)] face=front thick=1.3`),
  arm('hammer', `${POLE(-7, 26, 1.35)}
    d limb (grip,0,-5,0,1.7) (grip,0,3,0,1.7)
    m box (grip,1,27,0,7,3.4,3.4) bevel=0.9
    n box (grip,7.6,27,0,1.4,3.8,3.8) bevel=0.6`, { h: 72 }),
  arm('maul', `${POLE(-20, 44, 1.6)}
    d limb (grip,0,-8,0,2) (grip,0,6,0,2)
    t ball (grip,0,-21,0,2.2)
    m box (grip,0,46,0,11,5.4,5.4) bevel=1.2
    n box (grip,0,46,0,3.4,6,6) bevel=0.8
    t limb (grip,0,52,0,1.6) (grip,0,54,0,1)`, { h: 160 }),
  arm('mace', `${POLE(-7, 30, 1.3)}
    d limb (grip,0,-6,0,1.65) (grip,0,3.6,0,1.65)
    t ball (grip,0,-8,0,1.9)
    t limb (grip,0,25,0,1.9) (grip,0,26.4,0,1.9)
    n ball (grip,0,33,0,3.4,5.4,3.4)
    m panel (grip,4.4,33,0) shape=[(-3,5),(0,3.4),(2.4,0),(0,-3.4),(-3,-5)] face=side thick=1.3
    m panel (grip,-4.4,33,0) shape=[(3,5),(0,3.4),(-2.4,0),(0,-3.4),(3,-5)] face=side thick=1.3
    m panel (grip,0,33,4.4) shape=[(-3,5),(0,3.4),(2.4,0),(0,-3.4),(-3,-5)] face=front thick=1.3
    m panel (grip,0,33,-4.4) shape=[(3,5),(0,3.4),(-2.4,0),(0,-3.4),(3,-5)] face=front thick=1.3
    m ball (grip,0,39,0,1.4)`),
  arm('flail', `${POLE(-8, 26, 1.35)}
    d limb (grip,0,-6,0,1.7) (grip,0,3,0,1.7)
    t limb (grip,0,25,0,1.8) (grip,0,27,0,1.8)
    n limb (grip,0,28,0,0.8) (grip,3,31,0,0.8) (grip,7,30,0,0.8) (grip,9.4,26,0,0.8) (grip,10,21,0,0.8)
    m ball (grip,10,16,0,4.6)
    m spikes (grip,14.4,16,0,3) (grip,5.6,16,0,3) (grip,10,16,4.4,3) (grip,10,16,-4.4,3) (grip,10,11.6,0,3)`),
  arm('club', `q limb (grip,0,-8,0,1.5) (grip,0,6,0,1.8) (grip,0.6,22,0,3) (grip,0,34,0,3.6)
    d limb (grip,0,-6,0,1.9) (grip,0,2,0,1.9)
    m spikes (grip,3,26,0,2.6) (grip,-3,30,0,2.6) (grip,0,28,3.2,2.6) (grip,0,32,-3.2,2.6)`),
  arm('spear', `${POLE(-44, 48, 1.15)}
    d limb (grip,0,-5,0,1.5) (grip,0,6,0,1.5)
    t limb (grip,0,45,0,1.7) (grip,0,49,0,1.6)
    m blade (grip,0,49,0) (grip,0,56,0) (grip,0,68,0) w=4 form=leaf dir=(0,0,1)
    n limb (grip,0,50,0,0.9) (grip,0,63,0,0.5)
    t limb (grip,0,-46,0,1.4) (grip,0,-43,0,1.4)`, { h: 200 }),
  arm('halberd', `${POLE(-46, 50, 1.25)}
    d limb (grip,0,-6,0,1.6) (grip,0,6,0,1.6)
    m limb (grip,0,38,0,1.7) (grip,0,52,0,1.7)
    m panel (grip,7,46,0) shape=[(-6,3),(0,4),(5,9),(7.4,2),(7,-5),(3.6,-11),(-1,-5),(-6,-3)] face=side thick=1.8
    m limb (grip,-1,46,0,2) (grip,-7,46,0,1.3) (grip,-11,43,0,0.5)
    m blade (grip,0,52,0) (grip,0,60,0) (grip,0,74,0) w=2.4 form=sword dir=(0,0,1)
    t limb (grip,0,-48,0,1.5) (grip,0,-45,0,1.5)`, { h: 200 }),
  arm('staff', `q limb (grip,0,-44,0,1.5) (grip,0,0,0,1.6) (grip,0,52,0,1.5)
    d limb (grip,0,-6,0,1.9) (grip,0,8,0,1.9)
    t limb (grip,0,50,0,1.9) (grip,0,54,0,1.9)
    t limb (grip,0,-46,0,1.9) (grip,0,-42,0,1.9)`, { h: 200 }),
  arm('bow', `q limb (grip,0,0,0,1.8) (grip,1.6,10,0,1.7) (grip,-2,24,0,1.4) (grip,-8,35,0,1) (grip,-9,39,0,0.8)
    q limb (grip,0,0,0,1.8) (grip,1.6,-10,0,1.7) (grip,-2,-24,0,1.4) (grip,-8,-35,0,1) (grip,-9,-39,0,0.8)
    d limb (grip,0.4,-5,0,2.1) (grip,0.4,5,0,2.1)`, { h: 150 }),
  arm('crossbow', `q box (grip,0,6,0,1.7,15,1.7) round=0.6
    q limb (grip,-1,-9,0,1.8) (grip,-3.4,-16,0,2.6)
    m limb (grip,1,19,0,1.3) (grip,1,17,8,1.1) (grip,1,11,16,0.8) mirror
    y limb (grip,1.2,11,16,0.4) (grip,1.2,5,0,0.4) mirror
    t box (grip,1.8,5,0,0.8,1.6,1) 
    m limb (grip,-3,0,0,0.7) (grip,-3,-6,0,0.7)`),
  arm('round', `q panel (grip,0,0,3) shape=[(17.0,0.0),(15.3,7.4),(10.6,13.3),(3.8,16.6),(-3.8,16.6),(-10.6,13.3),(-15.3,7.4),(-17.0,0.0),(-15.3,-7.4),(-10.6,-13.3),(-3.8,-16.6),(3.8,-16.6),(10.6,-13.3),(15.3,-7.4)] face=front thick=2 trim=m w=2
    r panel (grip,0,0,5) shape=[(-15,2),(15,2),(15,-2),(-15,-2)] face=front thick=0.8
    r panel (grip,0,0,5) shape=[(-2,15),(2,15),(2,-15),(-2,-15)] face=front thick=0.8
    m ball (grip,0,0,5,5,5,3)
    q panel (grip,0,0,1) shape=[(15.6,0.0),(14,6.8),(9.7,12.2),(3.5,15.2),(-3.5,15.2),(-9.7,12.2),(-14,6.8),(-15.6,0.0),(-14,-6.8),(-9.7,-12.2),(-3.5,-15.2),(3.5,-15.2),(9.7,-12.2),(14,-6.8)] face=front thick=1
    d limb (grip,-3,-9,-0.6,1.2) (grip,-3,9,-0.6,1.2)
    d limb (grip,5,-9,-0.6,1.2) (grip,5,9,-0.6,1.2)`),
  arm('kite', `r panel (grip,0,0,3) shape=[(-13,14),(0,17),(13,14),(12,-2),(7,-14),(0,-23),(-7,-14),(-12,-2)] face=front thick=2 bend=26 trim=m w=2
    q panel (grip,0,0,1) shape=[(-11.6,12),(0,14.6),(11.6,12),(10.6,-2),(6,-13),(0,-20.6),(-6,-13),(-10.6,-2)] face=front thick=1 bend=26
    d limb (grip,-3,-8,-1,1.2) (grip,-3,8,-1,1.2)
    d limb (grip,5,-8,-1,1.2) (grip,5,8,-1,1.2)
    t panel (grip,0,2,9) tilt=(0,0,0) shape=[(-1.6,10),(1.6,10),(1.6,2),(8,2),(8,-1.4),(1.6,-1.4),(1.6,-14),(-1.6,-14),(-1.6,-1.4),(-8,-1.4),(-8,2),(-1.6,2)] face=front thick=0.8`),
  arm('rod', `q limb (grip,0,-12,0,1.3) (grip,0,30,0,1) (grip,1,64,0,0.7) (grip,4,88,0,0.5)
    d limb (grip,0,-10,0,1.8) (grip,0,5,0,1.7)
    t ball (grip,2.4,9,0,2,2,1.6)
    y limb (grip,4,88,0,0.35) (grip,8,70,0,0.35)
    r ball (grip,8,69,0,1.2)`, { h: 200 }),
  arm('torch', `q limb (grip,0,-12,0,1.5) (grip,0,14,0,2)
    k ball (grip,0,17,0,3.1,3.8,3.1) ragged=0.6
    d limb (grip,0,12.4,0,2.5) (grip,0,14,0,2.6)`, { h: 72 }),
];
