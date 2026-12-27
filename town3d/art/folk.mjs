// The people of the whole world, in pieces: a body for each way of dressing,
// heads of hair, beards and hats, put together by who somebody is and dyed in
// their own colours. All to one measure (58.5 to the metre), all standing on
// the same joints. Letters mean the same in every one: s skin, h hair, e eyes,
// c what's worn, b legs, o shoes, d leather and dark, t metal, y pale trim,
// a the second colour.
import { person } from './people.mjs';

const MATS = { s: '#d9a078:skin', w: '#f4ecda', e: '#3a2a2c!', h: '#6a4226', l: '#b0604e', c: '#7a6a4a', b: '#4a4a62', o: '#5e3e28:leather', d: '#48301f:leather', t: '#c8a050:metal', y: '#eadfc4', a: '#8a4a3c:weave' };
const SCALE = { density: 58.5, height: undefined };
const LEGS = (hi = 0.55, loose = 0.4, bare = '') => ['l', 'r'].map((s) => `b leg (thigh_${s},7) (knee_${s},5) (foot_${s},3.6) boot=o high=${hi} loose=${loose}${bare}\no foot (foot_${s},4) len=14 form=boot sole=d`).join('\n');
const FEET = ['l', 'r'].map((s) => `o foot (foot_${s},3.6) len=12 form=boot sole=d`).join('\n');
const ARMS = (o = 'loose=0.6 cuff=y', r = [4.6, 3.6, 2.4], L = 'c') => ['l', 'r'].map((s) => `${L} arm (sho_${s},${r[0]}) (elb_${s},${r[1]}) (hand_${s},${r[2]}) ${o}`).join('\n');
const BARE = (sl = 0.85, r = [5, 3.9, 2.7], more = 'loose=0.7') => ['l', 'r'].map((s) => `s arm (sho_${s},${r[0]}) (elb_${s},${r[1]}) (hand_${s},${r[2]}) sleeve=c short=${sl} ${more}`).join('\n');
const HANDS = (r = 3.6) => `s hand (hand_l,${r}) dir=(0.45,-1,0) palm=(0,0,-1) grip=0.4\ns hand (hand_r,${r}) dir=(0.6,-0.9,0) palm=(0,0,1) grip=0.75`;
const ANIM = (o, s) => `anim NAME idle frames=24 fps=8
  0 rest
  wave [chest] amp=(1.4,0,0) lag=0.1
  wave [head] amp=(-1.6,0,1.5) lag=0.3
  wave [elb] amp=(2.4,0,0) lag=0.25
  ${o}
end
anim NAME walk frames=12 fps=12
  0 rest
  step [foot_l,foot_r] stride=${s} lift=6 lag=0.5 duty=0.6
  wave [sho_l] amp=(17,0,0) lag=0
  wave [sho_r] amp=(-17,0,0) lag=0
  wave [chest] amp=(0,0,5) lag=0
  ${o}
end`;
const STAND = { hand_l: '(4,54,13.5)', elb_l: '(-4,65,14.4)', hand_r: '(5,54,-13.5)', elb_r: '(-4,65,-14.4)', foot_l: '(2,5,7)', knee_l: '(3,28,6.6)', foot_r: '(-3,5,-7)', knee_r: '(1,28,-6.4)' };
const body = (name, text, o = {}) => ({ ...person({ name: `f_${name}`, J: { ...STAND, ...o.J }, more: o.more ?? [], mats: { ...MATS, ...o.mats }, body: text, anims: ANIM(o.spring ?? '', o.stride ?? 26) }), ...SCALE });
const TORSO = '(hip,8.2) (chest,9.4) (neck,3.6)', SLIM = '(hip,8.4) (chest,8.6) (neck,3.1)', WOMAN = { sho_l: '(2,78,8.9)', sho_r: '(2,78,-8.9)', elb_l: '(-3,65,12.6)', elb_r: '(-3,65,-12.6)' };
const CAPE = ['cape1 (-9,79,0) parent=chest', 'cape2 (-13,60,1) parent=cape1', 'cape3 (-15,40,1) parent=cape2'], SPRING = 'spring [cape*] stiff=0.5 damp=0.6 gravity=0.4';

const YOUNGER = { sho_l: '(2,78,8.8)', sho_r: '(2,78,-8.8)', elb_l: '(-3,65,12.4)', elb_r: '(-3,65,-12.4)', hand_l: '(4,54,12.4)', hand_r: '(5,54,-12.4)' };

export const BODIES = [
  body('tunic', `part body
    c torso ${TORSO} neck=s hips=b belt=d collar=y skirt=12 hem=a folds=4 waist=0.88
    t panel (hip,9.3,3.6,0) shape=[(-2,1.8),(2,1.8),(2,-1.8),(-2,-1.8)] face=front thick=1
    part legs
    ${LEGS()}
    part arms
    ${ARMS('loose=0.6 cuff=a')}
    ${HANDS()}
    part gear
    d box (hip,2,-3,-11.4,3.6,4,2.2) round=1.2`),
  body('kid', `part body
    c torso (hip,8.4) (chest,8.2) (neck,3.2) neck=s hips=b belt=d collar=y skirt=12 hem=a folds=3 waist=1
    part legs
    ${LEGS(0.4, 0.5)}
    part arms
    ${ARMS('loose=0.8 cuff=a', [4.4, 3.7, 2.6])}
    ${HANDS(3.6)}`, { J: YOUNGER, stride: 22 }),
  body('kidfrock', `part body
    c torso (hip,8.4) (chest,8) (neck,3.1) neck=s hips=c belt=a collar=y skirt=34 hem=a folds=6 waist=1
    a ball (hip,-9.4,4,3,1.6,2.6,3.2)
    a ball (hip,-9.4,4,-3,1.6,2.6,3.2)
    part legs
    ${['l', 'r'].map((q) => `y limb (knee_${q},0,-2,0,3.4) (foot_${q},0,4,0,3)\no foot (foot_${q},3.8) len=12 form=boot sole=d`).join('\n')}
    part arms
    ${ARMS('loose=0.9 cuff=y', [4.3, 3.7, 2.5])}
    ${HANDS(3.5)}`, { J: YOUNGER, stride: 18 }),
  body('jerkin', `part body
    c torso ${TORSO} neck=s hips=b belt=d collar=y skirt=8 folds=3 waist=0.88
    a wear (hip) (chest) arc=34,326 span=-0.35,1.08 trim=d
    part legs
    ${LEGS(0.72, 0.3)}
    part arms
    ${ARMS()}
    ${HANDS()}`),
  body('vest', `part body
    y torso ${TORSO} neck=s hips=b belt=d collar=y waist=0.9
    c wear (hip) (chest) arc=22,338 span=0,1.1 trim=t
    a lathe (neck,0,2.4,0) profile=[(4,1.6),(5.6,0),(5.2,-2)] thick=1.4
    a panel (neck,5.6,-2,0) shape=[(-3,2.4),(3,2.4),(1.6,-3),(-1.6,-3)] face=front thick=1 bend=7
    part legs
    ${LEGS(0.36, 0.35)}
    part arms
    ${ARMS('loose=0.7 cuff=y', [4.6, 3.6, 2.4], 'y')}
    ${HANDS()}`),
  body('braces', `part body
    c torso ${TORSO} neck=s hips=b collar=y waist=0.92
    d strap (hip,9,3,5) (chest,9.6,2,5) (chest,1,9.4,6) (chest,-9,2,4) (hip,-8,3,3) w=1.7 on=cb
    d strap (hip,9,3,-5) (chest,9.6,2,-5) (chest,1,9.4,-6) (chest,-9,2,-4) (hip,-8,3,-3) w=1.7 on=cb
    part legs
    ${LEGS(0.3, 0.5)}
    part arms
    ${BARE(0.8)}
    ${HANDS()}`),
  body('apron', `part body
    c torso ${TORSO} neck=s hips=b belt=d collar=y waist=0.95
    part legs
    ${LEGS(0.36, 0.4)}
    part arms
    ${BARE(0.85)}
    ${HANDS()}
    part apron
    y wear (hip) (chest) arc=-58,58 span=-0.5,0.84 trim=y
    y panel (hip,10.2,-12,0) shape=[(-9,12),(9,12),(10,-15),(-10,-15)] face=front thick=1 bend=15 trim=a w=1.2
    y strap (chest,8.6,6,5.4) (chest,1,10,5) (chest,-8.4,6,2) w=1.5 on=c
    y strap (chest,8.6,6,-5.4) (chest,1,10,-5) (chest,-8.4,6,-2) w=1.5 on=c
    d strap (hip,9.6,3,0) (hip,0,3,10.6) (hip,-9,3,0) w=1.7 on=cyb
    d strap (hip,9.6,3,0) (hip,0,3,-10.6) (hip,-9,3,0) w=1.7 on=cyb`),
  body('smith', `part body
    c torso (hip,9.2) (chest,11.4) (neck,4.7) neck=s hips=b wide=1.12 belly=0.2 muscle=1
    part legs
    ${LEGS(0.6, 0.4)}
    part arms
    ${BARE(0.55, [6, 4.8, 3.2], 'muscle=1.3')}
    d wear (hand_l) (elb_l) arc=0,360 span=0.12,0.42
    d wear (hand_r) (elb_r) arc=0,360 span=0.12,0.42
    ${HANDS(4.2)}
    part apron
    a wear (hip) (chest) arc=-62,62 span=-0.6,0.86 trim=d
    a panel (hip,10.6,-12,0) shape=[(-9,12),(9,12),(10,-14),(-10,-14)] face=front thick=1 bend=16 trim=d stitch=t
    a strap (chest,9,7,6) (chest,2,12.4,6) (chest,-9,8,2) w=1.6 on=c
    a strap (chest,9,7,-6) (chest,2,12.4,-6) (chest,-9,8,-2) w=1.6 on=c
    d strap (hip,10,3,0) (hip,0,3,11) (hip,-10,3,0) w=2 on=cab
    d strap (hip,10,3,0) (hip,0,3,-11) (hip,-10,3,0) w=2 on=cab
    t panel (hip,11,3,0) shape=[(-2.2,2),(2.2,2),(2.2,-2),(-2.2,-2)] face=front thick=1.2`, { mats: { a: '#7a4c30:leather' }, J: { sho_l: '(2,79.6,12)', sho_r: '(2,79.6,-12)', elb_l: '(-4,65,18)', elb_r: '(-4,65,-18)', hand_l: '(5,54,17)', hand_r: '(6,54,-17)' } }),
  body('dress', `part body
    c torso ${SLIM} neck=s hips=c belt=d collar=y bust=0.75 waist=0.72 skirt=42 hem=a folds=7
    part feet
    ${FEET}
    part arms
    ${ARMS('loose=0.8 cuff=y', [4.1, 3.4, 2.1])}
    ${HANDS(3.3)}`, { J: WOMAN, mats: { c: '#7a4a5a:folds' }, stride: 18 }),
  body('pinafore', `part body
    c torso ${SLIM} neck=s hips=c collar=y bust=0.7 waist=0.74 skirt=40 hem=c folds=7
    y panel (hip,12.4,-14,0) shape=[(-6.4,15),(6.4,15),(9,-15),(-9,-15)] face=front thick=1.3 bend=16 trim=a w=1.2 tilt=(9,0,0)
    y wear (hip) (chest) arc=-46,46 span=0.1,0.78 trim=a
    y strap (chest,8,5,4.4) (chest,1,9.4,5) (chest,-8,5,2) w=1.5 on=c
    y strap (chest,8,5,-4.4) (chest,1,9.4,-5) (chest,-8,5,-2) w=1.5 on=c
    y strap (hip,9.4,3.4,0) (hip,0,3.4,9.6) (hip,-9,3.4,0) w=1.7 on=cy
    y strap (hip,9.4,3.4,0) (hip,0,3.4,-9.6) (hip,-9,3.4,0) w=1.7 on=cy
    y ball (hip,-10,4,3,1.6,2.6,3.2)
    y ball (hip,-10,4,-3,1.6,2.6,3.2)
    part feet
    ${FEET}
    part arms
    ${BARE(0.7, [4.4, 3.4, 2.3], 'loose=0.8')}
    ${HANDS(3.3)}`, { J: WOMAN, mats: { c: '#4e6a86:folds' }, stride: 18 }),
  body('bodice', `part body
    y torso ${SLIM} neck=s hips=c bust=0.8 waist=0.7
    c torso (hip,8.4) (hip,8.6) skirt=42 hem=a folds=8
    a wear (hip) (chest) arc=0,360 span=0.02,0.66 trim=d
    d line (chest,9.8,-2,1.6) (chest,9.4,-6,-1.6) (hip,8.8,10,1.6) (hip,8.6,6,-1.6) w=1
    part feet
    ${FEET}
    part arms
    ${ARMS('loose=1 cuff=y', [4.4, 3.8, 2.1], 'y')}
    ${HANDS(3.3)}
    part shawl
    a lathe (chest,-0.6,9,0) profile=[(5,1.2),(9,-1),(12.6,-6),(13.4,-9)] thick=1.1 trim=y w=1 gap=[(0,50,4,-20,0)] wave=5,1 oval=1.12`, { J: WOMAN, mats: { c: '#6a5a86:folds', a: '#8a4a3c:weave' }, stride: 18 }),
  body('gown', `part body
    c torso ${SLIM} neck=s hips=c belt=t bust=0.8 waist=0.66 skirt=46 hem=t folds=9
    a panel (hip,13,-18,0) shape=[(-4,19),(4,19),(9,-20),(-9,-20)] face=front thick=1.2 bend=17 trim=t w=1.2 tilt=(9,0,0)
    t ball (chest,9.4,5,0,1.5)
    t lathe (neck,0,1,0) profile=[(3.8,1),(5,0),(4.6,-1)] thick=1
    part feet
    ${FEET}
    part arms
    ${ARMS('loose=0.4 cuff=t', [5.4, 3.3, 2.1])}
    c ball (sho_l,0,0,0.6,5.6,5,5.4) blend=1
    c ball (sho_r,0,0,-0.6,5.6,5,5.4) blend=1
    ${HANDS(3.2)}`, { J: WOMAN, mats: { c: '#7a2a4a:folds', a: '#e8d8b8:weave' }, stride: 16 }),
  body('robe', `part body
    c torso (hip,8.6) (chest,9.6) (neck,3.6) neck=s hips=c belt=d collar=y skirt=47 hem=a folds=7
    a wear (hip) (chest) arc=20,46 span=-1.9,1.3 trim=t
    a wear (hip) (chest) arc=-46,-20 span=-1.9,1.3 trim=t
    part feet
    ${FEET}
    part arms
    ${ARMS('loose=1 cuff=a', [5, 5.2, 3])}
    c limb (elb_l,3,-1,0,4.4) (hand_l,-3,-2,0,5.2) (hand_l,-4,-7,0,2) folds=2
    c limb (elb_r,3,-1,0,4.4) (hand_r,-3,-2,0,5.2) (hand_r,-4,-7,0,2) folds=2
    ${HANDS(3.4)}
    part cape
    a lathe (chest,-1,9,0) profile=[(5,2),(9.6,-1),(13,-7),(13.6,-10)] thick=1.2 trim=t w=1 gap=[(0,40,4,-16,0)] oval=1.15`, { mats: { c: '#e6dcc4:folds' }, stride: 16 }),
  body('noble', `part body
    c torso ${TORSO} neck=s hips=b belt=d waist=0.86 skirt=24 hem=t folds=5
    y panel (chest,9.7,-1,0) shape=[(-2.6,8),(2.6,8),(1.8,-12),(-1.8,-12)] face=front thick=1.1 bend=10
    y ball (neck,4.6,-1,0,2.6,3,3.4)
    a wear (hip) (chest) arc=18,40 span=-0.9,1.1 trim=t
    a wear (hip) (chest) arc=-40,-18 span=-0.9,1.1 trim=t
    t dot (chest,10,-1,4) size=2x2
    t dot (hip,9,8,4) size=2x2
    t strap (chest,7,6,4) (chest,10,0,0) (chest,7,6,-4) w=1 on=cya
    part legs
    ${LEGS(0.8, 0.2)}
    part arms
    ${ARMS('loose=0.5 cuff=t', [5, 3.7, 2.5])}
    ${HANDS()}
    part cloak
    a cloth (cape1,10) (cape2,12) (cape3,13) folds=3 deep=1.6 trim=t`, { more: CAPE, spring: SPRING, mats: { c: '#3a4a7a:weave', a: '#7a2a3a:weave' } }),
  body('guard', `part body
    c torso (hip,8.4) (chest,10) (neck,3.8) neck=s hips=b belt=d skirt=15 hem=a folds=5 waist=0.85
    m shell (chest,1,-1,0,11.4,12.4,12.4) on=c thick=1.6 trim=t bands=2 dir=(0,-1,0)
    part legs
    ${LEGS(0.7, 0.35)}
    m shell (knee_l,1,0,0,6,6,6) on=bo thick=1.2 trim=t dir=(1,0,0)
    m shell (knee_r,1,0,0,6,6,6) on=bo thick=1.2 trim=t dir=(1,0,0)
    part arms
    ${ARMS('loose=0.5 glove=o high=0.55', [4.8, 3.7, 2.6])}
    m shell (sho_l,0,0.6,0.8,6.4,6,6.4) on=c thick=1.4 trim=t bands=2 dir=(0,-1,0)
    m shell (sho_r,0,0.6,-0.8,6.4,6,6.4) on=c thick=1.4 trim=t bands=2 dir=(0,-1,0)
    o hand (hand_l,3.7) dir=(0.45,-1,0) palm=(0,0,-1) grip=0.4
    o hand (hand_r,3.7) dir=(0.6,-0.9,0) palm=(0,0,1) grip=0.8
    part gear
    a lathe (neck,0,1.6,0) profile=[(4.4,1.4),(6.6,-0.4),(6.4,-2.4)] thick=1.4
    d box (hip,2,-3,-11.4,3.6,4,2.2) round=1.2`, { mats: { m: '#8c9cb4:metal', c: '#3c7e46:weave', a: '#8a3a2a' } }),
  body('hunter', `part body
    c torso ${TORSO} neck=s hips=b belt=d skirt=13 hem=d folds=4 waist=0.86
    d strap (chest,4,9,-8) (chest,10,-2,0) (hip,6,4,9) w=1.8 on=c
    part legs
    ${LEGS(0.8, 0.25)}
    d strap (knee_l,4.6,-6,0) (knee_l,0,-6,4.6) (knee_l,-4.4,-6,0) (knee_l,0,-6,-4.6) (knee_l,4.6,-6,0) w=1.4 on=o
    d strap (knee_r,4.6,-6,0) (knee_r,0,-6,4.6) (knee_r,-4.4,-6,0) (knee_r,0,-6,-4.6) (knee_r,4.6,-6,0) w=1.4 on=o
    part arms
    ${ARMS('loose=0.4 glove=d high=0.5', [4.6, 3.6, 2.5])}
    ${HANDS()}
    part cloak
    a lathe (chest,-1,9,0) profile=[(4.8,3),(8,1),(12.4,-4),(14,-11)] thick=1.4 gap=[(0,30,4,-16,0)] wave=6,1.4 oval=1.12
    a cloth (cape1,10) (cape2,12) (cape3,12.6) folds=3 deep=1.6
    part gear
    d box (hip,2,-3,11.4,3.6,4.4,2.2) round=1.2
    t dot (hip,4,-2,13.6) size=2x2`, { more: CAPE, spring: SPRING, mats: { c: '#5a6a40:weave', a: '#6a5a3c' } }),
  body('farmer', `part body
    c torso (hip,8) (chest,9.2) (neck,3.6) neck=s hips=b belt=d skirt=7 folds=3 hem=c
    b wear (hip) (chest) arc=-40,40 span=0,0.72 trim=d
    b strap (chest,8.8,3,4.6) (chest,1,9.4,5.4) (chest,-8.6,4,2) (hip,-8,4,0) w=1.8 on=c
    b strap (chest,8.8,3,-4.6) (chest,1,9.4,-5.4) (chest,-8.6,4,-2) (hip,-8,4,0) w=1.8 on=c
    t dot (chest,9.8,1,4.4) size=2x2
    t dot (chest,9.8,1,-4.4) size=2x2
    a lathe (neck,0,3,0) profile=[(4,1.6),(5.8,0),(5.4,-2)] thick=1.4
    a panel (neck,5.6,-1.4,0) shape=[(-4,3),(4,3),(0,-5)] face=front thick=1 bend=7
    part legs
    ${LEGS(0.4, 0.5)}
    y panel (knee_l,5.4,1,0) shape=[(-3,3),(3,3),(3,-3),(-3,-3)] face=front thick=0.8 bend=6 stitch=d
    part arms
    ${BARE(0.95, [4.8, 3.7, 2.6])}
    ${HANDS(3.7)}`),
  body('poncho', `part body
    c torso ${TORSO} neck=s hips=b belt=d waist=0.9
    part legs
    ${LEGS(0.6, 0.4)}
    part arms
    ${ARMS('loose=0.6 cuff=y')}
    ${HANDS()}
    part poncho
    a lathe (chest,-0.6,9,0) profile=[(4.8,2),(8.6,0),(13,-6),(15.4,-15),(16.4,-24)] thick=1.4 trim=y w=1.4 band=[(y,-12,-14)] wave=7,1.4 oval=1.14`, { mats: { a: '#b8763a:weave' } }),
  body('rags', `part body
    c torso (hip,7.6) (chest,8.6) (neck,3.4) neck=s hips=b belt=y skirt=10 folds=5
    a panel (chest,9.2,-3,3) shape=[(-3,3),(3,2.4),(2.4,-3),(-3,-2.4)] face=front thick=0.8 bend=9 stitch=y
    part legs
    b leg (thigh_l,6.6) (knee_l,4.8) (foot_l,3.4) boot=s high=0.34 loose=0.6
    b leg (thigh_r,6.6) (knee_r,4.8) (foot_r,3.4) boot=s high=0.5 loose=0.6
    ${FEET}
    a panel (knee_r,5,2,0) shape=[(-3,3),(3,3),(3,-3),(-3,-3)] face=front thick=0.8 bend=6 stitch=y
    part arms
    ${BARE(0.75, [4.4, 3.4, 2.4])}
    ${HANDS(3.5)}
    part wrap
    a lathe (chest,-0.6,9,0) profile=[(4.8,2),(8.6,-0.4),(12,-6),(12.6,-11)] thick=1.3 gap=[(0,60,4,-20,0)] wave=5,2.4 oval=1.12`, { J: { chest: '(4,70,0)', neck: '(7,81,0)', head: '(11,89,0)' }, mats: { c: '#7a6a54:weave', a: '#5e5648:weave' } }),
  body('bones', `part body
    s bone (hip,2.4) (chest,2)
    s ribs (chest,8.6) (hip,5) n=5
    s ball (hip,0,0,0,4.6,3.4,7) blend=1
    s bone (chest,1.8) (neck,1.6)
    s limb (sho_l,1.6) (chest,2,7,0,1.6) (sho_r,1.6)
    a cloth (hip,6,2,0,6) (hip,8,-8,0,7) (hip,7,-17,1,6) folds=3
    d strap (hip,8,2,0) (hip,0,2,8.4) (hip,-7,2,0) w=2
    d strap (hip,8,2,0) (hip,0,2,-8.4) (hip,-7,2,0) w=2
    part legs
    s bone (thigh_l,2.4) (knee_l,2.2)
    s bone (knee_l,2) (foot_l,1.7)
    s bone (thigh_r,2.4) (knee_r,2.2)
    s bone (knee_r,2) (foot_r,1.7)
    s foot (foot_l,2.6) len=12
    s foot (foot_r,2.6) len=12
    part arms
    s bone (sho_l,2.2) (elb_l,1.9)
    s bone (elb_l,1.8) (hand_l,1.5)
    s bone (sho_r,2.2) (elb_r,1.9)
    s bone (elb_r,1.8) (hand_r,1.5)
    s hand (hand_l,3) dir=(0.45,-1,0) palm=(0,0,-1) grip=0.4
    s hand (hand_r,3) dir=(0.6,-0.9,0) palm=(0,0,1) grip=0.75
    m shell (sho_r,0,0.6,-0.8,5.6,5.4,5.6) on=s thick=1.4 trim=t dir=(0,-1,0)`, { mats: { s: '#e4dcc2', m: '#7c7468:metal', a: '#6a3a34:weave' } }),
];

// Heads, each on the one joint at the middle of the skull. `hat`: hair to go
// under one.
const FACE = (o = '') => `s head (head,8) eye=e white=w brows=h lips=l ${o || 'jaw=1 nose=1.05 chin=1'}`;
const SOFT = 'jaw=0.85 nose=0.9 chin=0.88';
const head = (name, text, more = []) => ({ name: `h_${name}`, ...SCALE, yaw: 40, pitch: 6, size: [72, 72], mats: Object.fromEntries(Object.entries(MATS).filter(([k]) => 'swehltdyac'.includes(k))), text: ['joint head (0,0,0)', ...more, 'part head', ...text.trim().split('\n').map((l) => l.trim())].join('\n') });
export const HEADS = [
  head('short', `${FACE()}\nh hair (head,8) len=5 n=9 fringe=0.35 vary=0.4`),
  head('sidepart', `${FACE()}\nh hair (head,8) len=7 n=9 fringe=0.6 vary=0.5`),
  head('long', `${FACE(SOFT)}\nh hair (head,8) len=17 n=10 fringe=0.5 vary=0.4`),
  head('bald', FACE('jaw=1.1 nose=1.1 chin=1.05')),
  head('ponytail', `${FACE(SOFT)}\nh hair (head,8) len=4 n=10 fringe=0.5 vary=0.3\nh ball (head,-7.4,4.4,0,2.6)\nd limb (head,-8,4,0,1.7) (head,-9,3.4,0,1.7)\nh limb (head,-9,4,0,2.6) (head,-13,-1,0,3) (head,-12.6,-10,0,2.4) (head,-10.6,-17,0,0.7) blend=1`),
  head('bun', `${FACE(SOFT)}\nh hair (head,8) len=5 n=10 fringe=0.6 vary=0.4\nh ball (head,-8,4,0,4.6,4.4,4.8)\nt limb (head,-10,8,-4,0.5) (head,-5,2,4,0.5)`),
  head('braids', `${FACE(SOFT)}\nh hair (head,8) len=5 n=10 fringe=0.6 vary=0.4\n${[1, -1].map((s) => `h limb (head,-2,-3,${7.6 * s},2.6) (head,-0.6,-9,${8.6 * s},2.5) blend=0.6\nh limb (head,-0.6,-9,${8.6 * s},2.3) (head,1.4,-15,${8.4 * s},2.2) blend=0.4\nh limb (head,1.4,-15,${8.4 * s},2) (head,2.6,-21,${8 * s},1.4) blend=0.4\na limb (head,2.6,-21,${8 * s},1.6) (head,2.8,-22.4,${8 * s},1.6)`).join('\n')}`),
  head('curly', `${FACE()}\nh hair (head,8) len=6 n=12 fringe=0.6 vary=0.6\n${[[-2,8.4,0,4.6],[2,8,4,3.4],[2.6,8,-4,3.4],[-4,6,6,4],[-4,6,-6,4],[-8,4,3,4],[-8,4,-3,4],[-7,-1,6,3.6],[-7,-1,-6,3.6],[-9,-2,0,4],[0,5,7.6,2.8],[0,5,-7.6,2.8],[5,7.6,0,3]].map(([x, y, z, r]) => `h ball (head,${x},${y},${z},${r}) ragged=0.8 blend=0.3`).join('\n')}`),
  head('afro', `${FACE()}\nh hair (head,8) len=5 n=10 fringe=0.3 vary=0.3\nh ball (head,-2.4,5.6,0,9.6,8.6,10.4) ragged=1.2 blend=1.4`),
  head('mohawk', `${FACE('jaw=1.1 nose=1.1 chin=1.05')}\nh fan (head,6,8,0,6) (head,2,9.6,0,8) (head,-4,9,0,8.6) (head,-8,5,0,7) (head,-9,0,0,5) n=15 w=2.6 dir=(0.4,1,0) to=(-1,-0.2,0)`),
  head('spiky', `${FACE()}\nh hair (head,8) len=4 n=9 fringe=0.4 vary=0.6\nh spikes (head,4,7,2,5) (head,3,8,-2.6,5.4) (head,-1,9,1,6) (head,-4,8,4,5.4) (head,-5,8,-4,5.6) (head,-8,4,1,5)`),
  head('grey', `${FACE('jaw=0.95 nose=1.3 chin=1.1')}\nh hair (head,8) len=5 n=10 fringe=0.05 vary=0.4`),
  head('capped', `${FACE()}\nh hair (head,8) len=6 n=9 fringe=0.3 vary=0.4 hat=1`),
  head('skull', `s ball (head,-1.6,1.6,0,7.6,7,6.8)\ns ball (head,3.4,-3.4,0,4.4,4,4.4) blend=1\ns box (head,3,-7.4,0,4,1.6,3.4) round=1.2\ne ball (head,5.8,0.4,2.8,2.1,2.2,1.9) blend=0\ne ball (head,5.8,0.4,-2.8,2.1,2.2,1.9) blend=0\ne ball (head,7.6,-2.8,0,1,1.3,0.9) blend=0\ne box (head,6.6,-5.4,0,1,0.5,2.8)\nw dot (head,8,0.4,2.8) size=1x1\nw dot (head,8,0.4,-2.8) size=1x1`),
  head('cappedlong', `${FACE(SOFT)}\nh hair (head,8) len=16 n=10 fringe=0.4 vary=0.4 hat=1`),
];
// Children: a head big for the body, round in the cheek, small in the nose
// and chin; and clothes cut for somebody of eight.
const YOUNG = 's head (head,8) eye=e white=w brows=h lips=l jaw=0.95 nose=0.55 chin=0.6';
export const KIDS = [
  head('kid', `${YOUNG}\nh hair (head,8) len=6 n=9 fringe=0.6 vary=0.5`),
  head('kidlong', `${YOUNG}\nh hair (head,8) len=13 n=10 fringe=0.7 vary=0.4`),
  head('kidbraids', `${YOUNG}\nh hair (head,8) len=5 n=10 fringe=0.7 vary=0.4\n${[1, -1].map((s) => `a ball (head,-2,1,${8.4 * s},1.6)\nh limb (head,-2,1,${9.4 * s},2.4) (head,-2.4,-5,${11 * s},2.6) (head,-1.6,-11,${10.6 * s},0.9) blend=0.6`).join('\n')}`),
  head('kidcap', `${YOUNG}\nh hair (head,8) len=7 n=9 fringe=0.4 vary=0.4 hat=1`),
];
const bit = (name, text) => ({ name, ...SCALE, yaw: 40, pitch: 6, size: [72, 72], mats: { ...MATS, m: '#8c9cb4:metal', r: '#c04838:feathers', y: '#e0bc60:straw' }, text: ['joint head (0,0,0)', 'part bit', ...text.trim().split('\n').map((l) => l.trim())].join('\n') });
// Those that were people once, or were made to look like them.
const HUNCH = { chest: '(6,66,0)', neck: '(12,78,0)', head: '(17,86,0)', sho_l: '(8,74,10)', sho_r: '(8,74,-10)', elb_l: '(8,58,15)', elb_r: '(8,58,-15)', hand_l: '(16,42,14)', hand_r: '(15,42,-14)' };
export const FIENDS = [
  body('ghoul', `part body
    s torso (hip,6.4) (chest,7.8) (neck,3) neck=s hips=b
    s ribs (chest,8.6) (hip,5.4) n=5
    w spikes (chest,-7,6,0,3.4) (chest,-8,1,0,3) (hip,-6,8,0,2.6)
    a cloth (hip,5,1,0,7) (hip,7,-9,0,8) (hip,6,-19,1,6) folds=4
    a cloth (hip,-6,1,0,7) (hip,-7,-12,0,8) folds=4
    d strap (hip,7.4,1,0) (hip,0,1,7.4) (hip,-7,1,0) w=2
    d strap (hip,7.4,1,0) (hip,0,1,-7.4) (hip,-7,1,0) w=2
    part legs
    s limb (thigh_l,5) (knee_l,3.4) (foot_l,2.6) blend=1
    s limb (thigh_r,5) (knee_r,3.4) (foot_r,2.6) blend=1
    s limb (foot_l,-2,-1.6,0,2.4) (foot_l,6,-2.6,0.6,2) blend=0.6
    s limb (foot_r,-2,-1.6,0,2.4) (foot_r,6,-2.6,-0.6,2) blend=0.6
    part arms
    s limb (sho_l,3.8) (elb_l,2.6) (hand_l,1.9) blend=1
    s limb (sho_r,3.8) (elb_r,2.6) (hand_r,1.9) blend=1
    s ball (hand_l,0.6,-1,0,2.7,3,2.4) (hand_r,0.6,-1,0,2.7,3,2.4) blend=0.6
    w limb (hand_l,2,-3,1.6,1) (hand_l,5.4,-8,2,0.4) blend=0
    w limb (hand_l,2.4,-3,0,1) (hand_l,6.4,-8.4,0,0.4) blend=0
    w limb (hand_l,2,-3,-1.6,1) (hand_l,5.4,-8,-2,0.4) blend=0
    w limb (hand_r,2,-3,1.6,1) (hand_r,5.4,-8,2,0.4) blend=0
    w limb (hand_r,2.4,-3,0,1) (hand_r,6.4,-8.4,0,0.4) blend=0
    w limb (hand_r,2,-3,-1.6,1) (hand_r,5.4,-8,-2,0.4) blend=0`, { J: HUNCH, mats: { s: '#8c9a74', a: '#5e5648', w: '#e4dcc2', d: '#48301f:leather' }, stride: 24 }),
  body('golem', `part body
    n ball (hip,0,2,0,9,7,11) blend=2
    n box (chest,0,0,0,11,11,15) round=4 blend=2
    m panel (chest,11.4,1,0) shape=[(-10,8),(10,8),(12,0),(5,-9),(-5,-9),(-12,0)] face=front thick=2 bend=20 trim=t w=1.6
    z ball (chest,12.6,1,0,2.4,4,4) blend=0
    m ball (sho_l,-1,3,2,9.4,8.4,8.4) (sho_r,-1,3,-2,9.4,8.4,8.4) blend=0
    t ball (sho_l,-1,10,3,3,2,3) (sho_r,-1,10,-3,3,2,3) blend=0.3
    part legs
    n limb (thigh_l,7.4) (knee_l,6) blend=1
    n limb (thigh_r,7.4) (knee_r,6) blend=1
    m limb (knee_l,6.6) (foot_l,0,3,0,7.4) blend=0.4
    m limb (knee_r,6.6) (foot_r,0,3,0,7.4) blend=0.4
    t ball (knee_l,4,0,0,3,3.6,3.6) (knee_r,4,0,0,3,3.6,3.6) blend=0
    n box (foot_l,2,-2.4,0,8.4,3,6) round=1.4
    n box (foot_r,2,-2.4,0,8.4,3,6) round=1.4
    part arms
    n limb (sho_l,5.4) (elb_l,5) blend=1
    n limb (sho_r,5.4) (elb_r,5) blend=1
    m limb (elb_l,6.4) (hand_l,0,2,0,7.4) blend=0.4
    m limb (elb_r,6.4) (hand_r,0,2,0,7.4) blend=0.4
    t ball (elb_l,0,0,3,4,4,3) (elb_r,0,0,-3,4,4,3) blend=0
    n box (hand_l,2,-4,0,6,5,6) round=1.6
    n box (hand_r,2,-4,0,6,5,6) round=1.6
    z ball (hand_l,2,0,6.4,1.4,1.4,0.8) (hand_r,2,0,-6.4,1.4,1.4,0.8) blend=0`, { J: { sho_l: '(0,76,17)', sho_r: '(0,76,-17)', elb_l: '(-2,60,23)', elb_r: '(-2,60,-23)', hand_l: '(5,42,22)', hand_r: '(5,42,-22)', thigh_l: '(0,46,8)', thigh_r: '(0,46,-8)', knee_l: '(2,27,10)', knee_r: '(2,27,-10)', foot_l: '(0,5,11)', foot_r: '(0,5,-11)', neck: '(4,82,0)', head: '(8,88,0)' }, mats: { n: '#4a4a70:metal', m: '#66689a:metal', t: '#c8a050:metal', z: '#60f0e8!' }, stride: 22 }),
  { ...head('ghoul', `s ball (head,-1.6,1.6,0,7.6,7.4,6.6)\ns ball (head,3.4,-3.4,0,4.6,4.4,4.6) blend=1.4\ns ball (head,2.4,-8,0,3.8,2,3.6) blend=0.6\nd ball (head,5.6,-5.6,0,3,2,3.2) blend=0\nw spikes (head,7.6,-4.4,1.6,2) (head,7.6,-4.4,-1.6,2) (head,7,-4.4,3,1.6) (head,7,-4.4,-3,1.6)\nd ball (head,5.4,0.6,2.9,2,2,1.9) blend=0 mirror\nr ball (head,6.8,0.6,2.9,0.9) blend=0 mirror\ns limb (head,-1,0,6,1.6) (head,-4.4,4,8.6,0.6) blend=0.4 mirror\nh limb (head,-6,7,2,1) (head,-10,1,3,0.5) blend=0\nh limb (head,-5,8,-3,1) (head,-10,2,-4,0.5) blend=0`), mats: { s: '#8c9a74', w: '#e4dcc2', d: '#241c20', r: '#ffb030!', h: '#4a4640' } },
  { ...head('golem', `m box (head,0,-1,0,6.4,6,6.4) round=2\nn ball (head,0,4,0,6,4,6) blend=0.6\nn box (head,6,1.4,0,1.4,2.2,5) round=0.6\nz box (head,7,1.2,0,0.8,0.9,3.8)\nt limb (head,-6,5,0,1.4) (head,5,6.4,0,1.2) blend=0`), mats: { n: '#4a4a70:metal', m: '#66689a:metal', t: '#c8a050:metal', z: '#60f0e8!' } },
];
export const BITS = [
  bit('beard', `s ball (head,-1,-2,0,2) \nh ball (head,5.4,-6.4,0,3.4,3.6,5) blend=1\nh limb (head,6,-7,0,3.6) (head,6,-11.6,0,2.8) (head,5,-15,0,0.8) blend=1 folds=3\nh limb (head,1.4,-3,7,1.9) (head,4,-7,5,2.4) blend=1 mirror\nh limb (head,8.4,-3.4,0.4,1.1) (head,7.6,-4,3.4,0.9) blend=0.3 mirror`),
  bit('tash', `h limb (head,8.8,-3.3,0,1.5) (head,7.4,-4,3.6,1.2) (head,5.4,-3.4,6,0.5) blend=0.3 mirror`),
  bit('helmet', `m lathe (head,-0.4,2.4,0) profile=[(0,10.4),(4,9.6),(7.6,6),(8.8,0.8),(9,0.4),(13.2,-1.6)] thick=1.2 trim=t w=1 oval=0.94 curl=0,2,2\nm blade (head,-6,9,0) (head,0,12.6,0) (head,7,8.6,0) w=1.4 form=leaf dir=(0,0,1)\nt ball (head,0,13,0,1.3)`),
  bit('straw', `y lathe (head,-0.4,2.6,0) profile=[(0,8),(4.4,7.6),(6.8,5.6),(8.4,1),(8.6,0.4),(17,-2.4)] thick=1.2 band=[(a,2.8,0.8)] wave=5,1 curl=1,0,2`),
  bit('wide', `c lathe (head,-0.5,2.8,0) profile=[(0,8.4),(5,8.6),(7.4,7),(8.4,1.6),(8.6,1),(16,0.2),(17,1.2)] thick=1.2 trim=d w=1 band=[(t,2.8,1.2)] curl=3,0,1 tilt=(-6,5,0)\nr blade (head,-3,6.4,8.2) (head,-6,13.4,9.8) (head,-11,19.4,9.4) w=2.2 form=leaf dir=(1,0.3,0)`),
  bit('cap', `c lathe (head,-1,3.4,0) profile=[(0,7.6),(5.6,7.2),(9.8,4),(9.6,0.8),(9,0)] thick=1.2 lobes=6,0.8 tilt=(-6,6,0)\nd panel (head,9.4,3.4,0) shape=[(-5.4,-3),(5.4,-3),(4,3),(-4,3)] face=top thick=1.2 bend=18`),
  bit('bandana', `a lathe (head,-0.4,2,0) profile=[(0,7.6),(4.6,6.8),(7.6,4),(8.7,0),(8.6,-1)] thick=1.1 band=[(y,1,0)]\na limb (head,-8,1.4,0,1.6) (head,-11,-2,1.6,1.3) (head,-12,-7,2.4,0.6)\na limb (head,-8,1.4,0,1.6) (head,-11,-3,-1.4,1.2) (head,-11,-9,-2,0.5)`),
  bit('hood', `a lathe (head,-1.6,0,0) profile=[(0,10.6),(5,10),(8.8,6.4),(10,0),(9.4,-6),(9.8,-11)] thick=1.5 trim=a gap=[(0,56,7.6,-12,0)] wave=5,0.8 tilt=(-6,0,0)\na limb (head,-7,8,0,3.4) (head,-12,5,0,2) (head,-15,0,0,0.7) blend=2`),
  bit('circlet', `t lathe (head,-0.2,3.4,0) profile=[(8.6,1.2),(8.9,0),(8.6,-0.8)] thick=1\nt spikes (head,8,4,0,4) (head,5.8,4,5.6,3.4) (head,5.8,4,-5.6,3.4) (head,0,4,8.4,3.2) (head,0,4,-8.4,3.2)\na ball (head,8.8,3.8,0,1.2)`),
  bit('chef', `w lathe (head,-1,3.6,0) profile=[(0,13),(6,13.4),(10.4,10.4),(9.8,6.6),(8.6,4),(8.7,0)] thick=1.2 lobes=7,1.2\ny lathe (head,-1,3.6,0) profile=[(8.8,3),(9,0)] thick=1`),
  bit('mitre', `c lathe (head,-1,4.4,0) profile=[(0,11),(4,9.4),(7.8,4),(8.7,0),(8.7,-1)] thick=1.2 band=[(t,1.6,-0.6)]`),
  bit('glasses', `t limb (head,9.4,0.8,1.2,0.5) (head,9.4,0.8,-1.2,0.5)\nt limb (head,9.2,0.6,3.2,0.45) (head,9.2,2.2,3.2,0.45) (head,8.8,2.2,5,0.45) (head,8.8,-0.8,5,0.45) (head,9.2,-0.8,2,0.45) (head,9.2,0.6,2,0.45) mirror\nt limb (head,8.4,0.9,5,0.4) (head,0,1.4,8.2,0.4) mirror`),
];
