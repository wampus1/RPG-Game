// The townsfolk of the 3D town: each a person first (age, trade, temper, what
// the hands are doing), then a stance, then clothes in layers.
//   One unit's a pixel of the sprite they're judged by; a grown man's about 104
// high, six heads. x is forward, y up, z their own left.

// Everybody stands on this, moved about by who they are: `J` overrides.
const JOINTS = {
  hip: '(-1,52,0)', chest: '(2,71,0) parent=hip', neck: '(3,83,0) parent=chest', head: '(6,92,0) parent=neck',
  sho_l: '(2,79,10.5) parent=chest', elb_l: '(-3,65,15) parent=sho_l', hand_l: '(6,54,14.5) parent=elb_l',
  sho_r: '(2,79,-10.5) parent=chest', elb_r: '(-3,65,-15) parent=sho_r', hand_r: '(6,54,-14.5) parent=elb_r',
  thigh_l: '(0,50,5.2) parent=hip', knee_l: '(6,28,8.4) parent=thigh_l', foot_l: '(4,5,9.6) parent=knee_l',
  thigh_r: '(-1,50,-5.2) parent=hip', knee_r: '(0,28,-7.4) parent=thigh_r', foot_r: '(-7,5,-8.6) parent=knee_r',
};
const ORDER = Object.keys(JOINTS);
// What a person's made of, written out: `J` joints, `mats` the stuffs,
// `body` every line of them, `k` how tall they stand (metres).
export const person = ({ name, J = {}, more = [], mats, body, k = 1.76, anims = '' }) => ({
  name, height: k, yaw: 40, pitch: 6, size: [132, 132],
  mats, text: [
    ...ORDER.map((j) => `joint ${j} ${J[j] ? (J[j].includes('parent') || j === 'hip' ? J[j] : `${J[j]} ${JOINTS[j].replace(/^\([^)]*\) ?/, '')}`) : JOINTS[j]}`),
    ...more.map((j) => `joint ${j}`), ...body.trim().split('\n').map((l) => l.trim()).filter(Boolean)].join('\n'),
  anims,
});

const IDLE = (o = '') => `anim NAME idle frames=24 fps=8
  0 rest
  wave [chest] amp=(1.4,0,0) lag=0.1
  wave [head] amp=(-1.6,0,1.5) lag=0.3
  wave [elb] amp=(2.4,0,0) lag=0.25
  ${o}
end`;
// A walk: contact, down, passing, up; the arms against the legs.
const WALK = (o = '', s = 26) => `anim NAME walk frames=12 fps=12
  0 rest
  step [foot_l,foot_r] stride=${s} lift=6 lag=0.5 duty=0.6
  wave [sho_l] amp=(17,0,0) lag=0
  wave [sho_r] amp=(-17,0,0) lag=0
  wave [chest] amp=(0,0,5) lag=0
  ${o}
end`;

export const PEOPLE = [
  // A traveller, off the boat this morning: a feathered hat, one hand out to
  // show the way, the short cloak thrown back.
  person({
    name: 'traveller', k: 1.78,
    J: { hand_r: '(17,66,-13)', elb_r: '(4,66,-17)', hand_l: '(5,54,16)', elb_l: '(-6,66,17)' },
    more: ['cape1 (-9,79,0) parent=chest', 'cape2 (-13,62,1) parent=cape1', 'cape3 (-16,45,2) parent=cape2'],
    mats: { s: '#d9a078:skin', w: '#f2ead8', e: '#2a1c22!', h: '#5a3824', l: '#b8604e', c: '#a8323c:weave', b: '#4a6a94', o: '#7a4c2c:leather', g: '#3c7a4c:weave', t: '#d8b45c:metal', p: '#6a4a9a', d: '#5a3a24:leather', n: '#fbf6ea' },
    body: `
    part body
    c torso (hip,8.2) (chest,9.4) (neck,3.6) neck=s hips=b belt=d collar=w skirt=12 hem=c folds=4 waist=0.85
    part legs
    b leg (thigh_l,7) (knee_l,5) (foot_l,3.6) boot=o high=0.72 loose=0.3
    b leg (thigh_r,7) (knee_r,5) (foot_r,3.6) boot=o high=0.72 loose=0.3
    o foot (foot_l,4) len=14 form=boot sole=d
    o foot (foot_r,4) len=14 form=boot sole=d
    part arms
    c arm (sho_l,4.6) (elb_l,3.5) (hand_l,2.3) loose=0.6 cuff=w
    c arm (sho_r,4.6) (elb_r,3.5) (hand_r,2.3) loose=0.6 cuff=w
    s hand (hand_l,3.6) dir=(0.4,-1,0) palm=(0,0,-1) grip=0.45
    s hand (hand_r,3.6) dir=(1,0.1,0.1) palm=(0,0.9,0.4) grip=0.2
    part head
    s head (head,8) eye=e white=w brows=h lips=l jaw=1 nose=1.1 chin=1
    h hair (head,8) len=9 n=9 fringe=0.4 vary=0.5 hat=1
    part hat
    p lathe (head,-0.5,2.8,0) profile=[(0,8.4),(5,8.6),(7.4,7),(8.2,1.6),(8.4,1),(16,0.2),(17,1.2)] thick=1.2 trim=t w=1 band=[(t,2.8,1.2)] curl=3,0,1 tilt=(-6,5,0)
    n blade (head,-3,6.4,8) (head,-6,13.4,9.6) (head,-11,19.4,9.2) w=2.3 form=leaf dir=(1,0.3,0)
    part cloak
    g cloth (cape1,10) (cape2,12.5) (cape3,14) folds=3 deep=1.6 trim=t
    t panel (chest,9.6,7,4) shape=[(-2,2),(2,2),(2,-2),(-2,-2)] face=front thick=1.2
    part gear
    d strap (chest,4,9,-8) (chest,10,-2,0) (hip,6,4,9) w=1.7 on=c
    d box (hip,2,-2,11.5,4.6,4.4,2.4) round=1
    t dot (hip,3,-1,14) size=2x2
    t panel (hip,9.4,4.4,0) shape=[(-2,1.8),(2,1.8),(2,-1.8),(-2,-1.8)] face=front thick=1`,
    anims: [IDLE('spring [cape*] stiff=0.5 damp=0.6 gravity=0.4'), WALK('spring [cape*] stiff=0.4 damp=0.6 gravity=0.5')].join('\n'),
  }),
  // The gate's guard, twenty years at it: a lantern up to see who it is, the
  // other hand on the sword that hasn't been drawn since spring.
  person({
    name: 'guard', k: 1.82,
    J: { hand_r: '(17,76,-15)', elb_r: '(6,68,-20)', hand_l: '(4,57,17)', elb_l: '(-7,66,19)' },
    more: ['cape1 (-10,79,0) parent=chest', 'cape2 (-15,58,0) parent=cape1', 'cape3 (-20,34,0) parent=cape2', 'lamp (17,75,-15) parent=hand_r', 'sword (3,58,16) parent=hip'],
    mats: { s: '#d09a74:skin', w: '#f2ead8', e: '#241a22!', h: '#6a4226', l: '#a8584a', m: '#8c9cb4:metal', t: '#d8a840:metal', g: '#3c7e46', b: '#4a6a98', o: '#70482c:leather', d: '#4a2e20:leather', c: '#8a5a3c:folds', r: '#48a04c:feathers', y: '#ffd978:glow', k: '#c8ccd6:metal' },
    body: `
    part body
    g torso (hip,8.4) (chest,10) (neck,3.8) neck=s hips=b belt=d skirt=15 hem=g folds=5 waist=0.85
    m shell (chest,1,-1,0,11.4,12.4,12.4) on=g thick=1.6 trim=t bands=2 dir=(0,-1,0)
    part legs
    b leg (thigh_l,7) (knee_l,5) (foot_l,3.6) boot=o high=0.7 loose=0.4
    b leg (thigh_r,7) (knee_r,5) (foot_r,3.6) boot=o high=0.7 loose=0.4
    o foot (foot_l,4) len=14 form=boot sole=d
    o foot (foot_r,4) len=14 form=boot sole=d
    part arms
    g arm (sho_l,4.8) (elb_l,3.7) (hand_l,2.6) loose=0.5 glove=o high=0.55
    g arm (sho_r,4.8) (elb_r,3.7) (hand_r,2.6) loose=0.5 glove=o high=0.55
    m shell (sho_l,0,0.6,0.8,6.4,6,6.4) on=g thick=1.4 trim=t bands=2 dir=(0,-1,0)
    m shell (sho_r,0,0.6,-0.8,6.4,6,6.4) on=g thick=1.4 trim=t bands=2 dir=(0,-1,0)
    s hand (hand_l,3.7) dir=(0.9,-0.4,0) palm=(0,0,-1) grip=0.9
    s hand (hand_r,3.7) dir=(0.9,0.3,0) palm=(0,-1,0) grip=1
    part head
    s head (head,8) eye=e white=w brows=h lips=l jaw=1.15 nose=1.15 chin=1.1
    h hair (head,8) len=6 n=8 fringe=0.2 vary=0.4 hat=1
    h limb (head,8,-3.4,0,1.3) (head,7,-4.6,3.2,1) (head,5.6,-6,4,0.5) mirror
    part helm
    m lathe (head,-0.4,2.4,0) profile=[(0,10.4),(4,9.6),(7.6,6),(8.8,0.8),(9,0.4),(13.2,-1.6)] thick=1.2 trim=t w=1 oval=0.94 curl=0,2,2
    r fan (head,8,10,0,6) (head,4,13.4,0,8) (head,-2,14,0,9) (head,-8,10.6,0,9.4) (head,-10.6,4,0,8) n=17 w=2.4 dir=(0.5,1,0) to=(-1,-0.3,0)
    r fan (head,7,10,0.8,4) (head,2,13,0.8,6) (head,-5,12.4,0.8,6.6) (head,-9.6,6,0.8,6) n=13 w=2.2 dir=(0.2,1,0.35) to=(-1,-0.2,0.35)
    r fan (head,7,10,-0.8,4) (head,2,13,-0.8,6) (head,-5,12.4,-0.8,6.6) (head,-9.6,6,-0.8,6) n=13 w=2.2 dir=(0.2,1,-0.35) to=(-1,-0.2,-0.35)
    part cape
    c cloth (cape1,11) (cape2,13) (cape3,15.5) folds=4 deep=2 trim=t
    part gear
    o box (hip,3,-1,-11.6,4,4,2.2) round=1
    d limb (sword,-2,-1,2,1.7) (sword,-15,-24,4,1.2)
    t limb (sword,3,2,-2,1) (sword,-1,4,6,1)
    d limb (sword,0,2,2,1.3) (sword,5,8,1.4,1.2)
    t ball (sword,6,9.4,1.3,1.8)
    t lathe (lamp,2,-3,0) profile=[(0,2),(1,1.6),(3.6,-0.4),(3.6,-1.4)] thick=1
    y lathe (lamp,2,-4,0) profile=[(2.6,0),(2.8,-6)] thick=0
    t limb (lamp,4.8,-4,0,0.6) (lamp,4.8,-10.4,0,0.6) ring=4 axis=y
    t lathe (lamp,2,-10,0) profile=[(3.6,0),(3.8,-1.6),(0,-1.8)] thick=1`,
    anims: [IDLE('spring [cape*] stiff=0.5 damp=0.6 gravity=0.4'), WALK('spring [cape*] stiff=0.4 damp=0.6 gravity=0.5', 28)].join('\n'),
  }),
  // The smith: all shoulders, burnt forearms, a hammer that goes everywhere
  // with them.
  person({
    name: 'smith', k: 1.8,
    J: { chest: '(3,71,0)', neck: '(6,83,0)', head: '(10,91,0)', sho_l: '(3,80,12.4)', sho_r: '(3,80,-12.4)', elb_l: '(-4,65,20)', hand_l: '(7,55,20)', elb_r: '(-2,66,-20)', hand_r: '(12,60,-19)' },
    more: ['ham (15,60,-19) parent=hand_r'],
    mats: { s: '#c08058:skin', w: '#f2ead8', e: '#241a22!', h: '#3a2620', l: '#9a5444', c: '#d8ccb0', a: '#7a4c30:leather', d: '#48301f:leather', b: '#4c4a58', o: '#3e2c26:leather', t: '#c89a48:metal', m: '#8a8e9c:metal', q: '#8a6038:wood', r: '#a83a30' },
    body: `
    part body
    c torso (hip,9.2) (chest,11.6) (neck,4.8) neck=s hips=b wide=1.15 belly=0.3 muscle=1
    part legs
    b leg (thigh_l,7) (knee_l,5) (foot_l,3.6) boot=o high=0.6 loose=0.4
    b leg (thigh_r,7) (knee_r,5) (foot_r,3.6) boot=o high=0.6 loose=0.4
    o foot (foot_l,4) len=14 form=boot sole=d
    o foot (foot_r,4) len=14 form=boot sole=d
    part arms
    s arm (sho_l,6.2) (elb_l,4.9) (hand_l,3.3) sleeve=c short=0.55 muscle=1.3
    s arm (sho_r,6.2) (elb_r,4.9) (hand_r,3.3) sleeve=c short=0.55 muscle=1.3
    d wear (hand_l) (elb_l) arc=0,360 span=0.12,0.42
    d wear (hand_r) (elb_r) arc=0,360 span=0.12,0.42
    s hand (hand_l,4.4) dir=(0.7,-0.8,0) palm=(0,0,-1) grip=0.7
    s hand (hand_r,4.4) dir=(1,0.1,0) palm=(0,0,1) grip=1
    part head
    s head (head,8.4) eye=e white=w brows=h lips=l jaw=1.25 nose=1.2 chin=1.2 brow=1.2
    h hair (head,8.4) form=beard len=9 n=9 vary=0.4
    h hair (head,8.4) len=3 n=8 fringe=0.1 vary=0.3
    r strap (head,8.6,4.4,0) (head,0,5.4,8.8) (head,-8.4,3.6,0) w=2.2 on=hs
    r strap (head,8.6,4.4,0) (head,0,5.4,-8.8) (head,-8.4,3.6,0) w=2.2 on=hs
    part apron
    a wear (hip) (chest) arc=-62,62 span=-0.6,0.86 trim=d
    a panel (hip,10.6,-12,0) shape=[(-9,12),(9,12),(10,-14),(-10,-14)] face=front thick=1 bend=16 trim=d stitch=t
    a strap (chest,9,7,6) (chest,2,12.6,6) (chest,-9,8,2) w=1.6 on=c
    a strap (chest,9,7,-6) (chest,2,12.6,-6) (chest,-9,8,-2) w=1.6 on=c
    d strap (hip,10,3,0) (hip,0,3,11) (hip,-10,3,0) w=2 on=cab
    d strap (hip,10,3,0) (hip,0,3,-11) (hip,-10,3,0) w=2 on=cab
    t panel (hip,11,3,0) shape=[(-2.2,2),(2.2,2),(2.2,-2),(-2.2,-2)] face=front thick=1.2
    part hammer
    q limb (ham,0,-12,0,1.4) (ham,0,14,0,1.3)
    m box (ham,0,16,0,6.4,3.4,3.4) bevel=1`,
    anims: [IDLE(), WALK('', 26)].join('\n'),
  }),
  // Who keeps the shop: a good plum gown, a shawl, coins counted twice.
  person({
    name: 'merchant', k: 1.68,
    J: { hip: '(-1,51,0)', head: '(6,91,0)', sho_l: '(2,78,8.8)', sho_r: '(2,78,-8.8)', elb_l: '(-3,65,13)', hand_l: '(11,64,7)', elb_r: '(-3,64,-13.4)', hand_r: '(7,54,-13)' },
    mats: { s: '#e2b08c:skin', w: '#fbf4e6', e: '#2a3a5a!', h: '#d09a3c', l: '#c05a5a', c: '#8a3e78:folds', d: '#5c2a5a', y: '#f0e4c8', v: '#d08a3c:knit', t: '#e0b850:metal', o: '#5a3a28:leather', g: '#3e6a5c', q: '#a87848:leather' },
    body: `
    part body
    c torso (hip,8.6) (chest,8.6) (neck,3.1) neck=s hips=c belt=o collar=y bust=0.8 waist=0.72 skirt=44 hem=d folds=7
    y panel (hip,12.6,-15,0) shape=[(-6,14),(6,14),(8,-14),(-8,-14)] face=front thick=1.4 trim=t w=1 tilt=(9,0,0)
    part feet
    o foot (foot_l,3.6) len=12 form=boot sole=o
    o foot (foot_r,3.6) len=12 form=boot sole=o
    part arms
    c arm (sho_l,4.2) (elb_l,3.6) (hand_l,2.2) loose=0.8 cuff=y
    c arm (sho_r,4.2) (elb_r,3.6) (hand_r,2.2) loose=0.8 cuff=y
    s hand (hand_l,3.3) dir=(1,0.2,-0.3) palm=(0,1,0) grip=0.35
    s hand (hand_r,3.3) dir=(0.5,-1,0) palm=(0,0,1) grip=0.4
    part head
    s head (head,7.6) eye=e white=w brows=h lips=l jaw=0.85 nose=0.9 chin=0.9
    h hair (head,7.6) len=7 n=10 fringe=0.6 vary=0.4
    h ball (head,-8,3,0,4.8,4.6,5)
    h limb (head,-4,2,6.6,2.4) (head,-7,-5,5.4,2) (head,-5,-11,6.6,1) blend=1
    g strap (head,-4,5.8,7) (head,-6,8,0) (head,-4,5.8,-7) w=1.8 on=h
    part shawl
    v lathe (chest,-0.6,9,0) profile=[(5,1.4),(9,-1),(13,-7),(14.6,-15)] thick=1.2 trim=t w=1 gap=[(0,46,4,-20,0)] wave=5,1.2 oval=1.12
    t panel (chest,8.6,6,0) shape=[(-2,2),(2,2),(2,-2),(-2,-2)] face=front thick=1.4
    part gear
    q box (hip,3,-5,11.6,4,5,2.6) round=1.6
    t dot (hip,3.4,-4,14.4) size=2x2
    o strap (hip,3,4,10) (hip,3,0,12.6) w=1.4 on=cq
    t ball (hand_l,5,2.8,-1.4,1.3)
    t ball (hand_l,6.6,2.6,0.2,1.3)`,
    anims: [IDLE(), WALK('', 18)].join('\n'),
  }),
  // The keeper of the temple: cream wool to the ground, a gold-worked stole,
  // a book they don't need to open.
  person({
    name: 'priest', k: 1.76,
    J: { elb_l: '(-3,64,14)', hand_l: '(10,63,8)', elb_r: '(-3,65,-14)', hand_r: '(13,70,-9)' },
    mats: { s: '#a86a48:skin', w: '#f2ead8', e: '#1e1620!', h: '#d8d4cc', l: '#8a4a3c', c: '#e6dcc4:folds', d: '#b89a64', g: '#c89428:metal', r: '#8a2c3c', o: '#5a3a28:leather', b: '#2e4a7a:leather', p: '#f4ecd4' },
    body: `
    part body
    c torso (hip,8.6) (chest,9.6) (neck,3.6) neck=s hips=c belt=r collar=p skirt=47 hem=g folds=7
    r wear (hip) (chest) arc=20,48 span=-1.9,1.3 trim=g
    r wear (hip) (chest) arc=-48,-20 span=-1.9,1.3 trim=g
    part feet
    o foot (foot_l,3.6) len=13 form=boot sole=o
    o foot (foot_r,3.6) len=13 form=boot sole=o
    part arms
    c arm (sho_l,5) (elb_l,5.2) (hand_l,3) loose=1 cuff=g
    c arm (sho_r,5) (elb_r,5.2) (hand_r,3) loose=1 cuff=g
    c limb (elb_l,3,-1,0,4.6) (hand_l,-3,-4,0,5.6) (hand_l,-4,-10,0,2) folds=2
    c limb (elb_r,3,-1,0,4.6) (hand_r,-3,-4,0,5.6) (hand_r,-4,-10,0,2) folds=2
    s hand (hand_l,3.4) dir=(1,0.1,-0.4) palm=(0,1,0) grip=0.4
    s hand (hand_r,3.4) dir=(0.4,1,0) palm=(1,0,0.3) grip=0.15
    part head
    s head (head,8) eye=e white=w brows=h lips=l jaw=1.05 nose=1.2 chin=1 brow=1.1
    h hair (head,8) len=4 n=9 fringe=0 vary=0.3
    h hair (head,8) form=beard len=12 n=9 vary=0.4
    part hat
    p lathe (head,-1,4.4,0) profile=[(0,11),(4,9.4),(7.8,4),(8.6,0),(8.6,-1)] thick=1.2 band=[(g,1.6,-0.6)]
    g panel (head,7.4,8.6,0) shape=[(-0.7,3),(0.7,3),(0.7,1),(2,1),(2,-0.4),(0.7,-0.4),(0.7,-3),(-0.7,-3),(-0.7,-0.4),(-2,-0.4),(-2,1),(-0.7,1)] face=front thick=1 sharp
    part cape
    r lathe (chest,-1,9,0) profile=[(5,2),(9.6,-1),(13.2,-8),(14,-12)] thick=1.3 trim=g w=1 gap=[(0,40,4,-16,0)] oval=1.15
    part book
    b box (hand_l,3,3,-3,5,1.6,4) round=0.4
    p box (hand_l,3.4,3,-3,5,1,3.7)
    g dot (hand_l,3,4.8,-3) size=2x2`,
    anims: [IDLE(), WALK('', 16)].join('\n'),
  }),
  // The tavern's keeper: a belly, rolled sleeves, a cloth over the shoulder.
  person({
    name: 'innkeeper', k: 1.74,
    J: { hip: '(0,51,0)', chest: '(0,70,0)', neck: '(2,82,0)', head: '(6,90.4,0)', sho_l: '(0,79,11.4)', sho_r: '(0,79,-11.4)', elb_l: '(-6,66,19)', hand_l: '(3,55,16.4)', elb_r: '(2,64,-19)', hand_r: '(16,64,-14)' },
    more: ['mug (20,66,-14) parent=hand_r'],
    mats: { s: '#e0a480:skin', w: '#fbf4e6', e: '#241a22!', h: '#a8442c', l: '#b85a4c', c: '#f0e6cc', v: '#4c6a42:weave', b: '#6a4e3a', a: '#e4d8b8', o: '#5a3826:leather', d: '#402820:leather', t: '#d8a840:metal', q: '#9a683a:wood', m: '#8a8e9c:metal', r: '#a83c34' },
    body: `
    part body
    c torso (hip,10) (chest,10.6) (neck,4.2) neck=s hips=b belt=d belly=1.1 wide=1.12 waist=1.12
    v wear (hip) (chest) arc=30,330 span=0,1.1 trim=t
    part legs
    b leg (thigh_l,7) (knee_l,5) (foot_l,3.6) boot=o high=0.45 loose=0.4
    b leg (thigh_r,7) (knee_r,5) (foot_r,3.6) boot=o high=0.45 loose=0.4
    o foot (foot_l,4) len=14 form=boot sole=d
    o foot (foot_r,4) len=14 form=boot sole=d
    part arms
    s arm (sho_l,5.4) (elb_l,4.3) (hand_l,3) sleeve=c short=0.85 loose=0.7
    s arm (sho_r,5.4) (elb_r,4.3) (hand_r,3) sleeve=c short=0.85 loose=0.7
    s hand (hand_l,4) dir=(0.8,-0.6,-0.5) palm=(0,0,-1) grip=0.6
    s hand (hand_r,4) dir=(1,0.2,0) palm=(0,0,1) grip=1
    part head
    s head (head,8.4) eye=e white=w brows=h lips=l jaw=1.25 nose=1.2 chin=1
    h hair (head,8.4) len=4 n=9 fringe=0 vary=0.3
    h limb (head,8.6,-3.2,0,1.8) (head,7,-4,4,1.5) (head,4.4,-2,6.4,0.6) mirror
    part apron
    a panel (hip,13,-6,0) shape=[(-10,8),(10,8),(11,-18),(-11,-18)] face=front thick=1 bend=15 trim=c
    a strap (hip,12,2,0) (hip,0,3,13) (hip,-11,2,0) w=1.6 on=cvb
    a strap (hip,12,2,0) (hip,0,3,-13) (hip,-11,2,0) w=1.6 on=cvb
    c cloth (sho_l,7,-7,-3,3) (sho_l,1,6,-2,3) (sho_l,-8,-7,-3,3.4) folds=2 trim=r
    part mug
    q lathe (mug,0,0,0) profile=[(3.8,6),(4,-5),(0,-5)] thick=1 band=[(m,5,3.6),(m,-3,-4.4)]
    c ball (mug,0,6.4,0,3.6,1.6,3.6)
    q limb (mug,-4,4,0,0.9) (mug,-7,2,0,0.9) (mug,-7,-2,0,0.9) (mug,-4,-3,0,0.9)`,
    anims: [IDLE(), WALK('', 22)].join('\n'),
  }),
  // A farmhand in from the fields: straw hat, patched knees, a sack.
  person({
    name: 'farmer', k: 1.7,
    J: { chest: '(4,69,0)', neck: '(7,80,0)', head: '(11,88,0)', sho_l: '(3,77,9.8)', sho_r: '(3,77,-9.8)', elb_l: '(-4,65,14)', hand_l: '(8,58,14)', elb_r: '(2,64,-17)', hand_r: '(15,70,-16)' },
    more: ['fork (18,71,-16) parent=hand_r'],
    mats: { s: '#c88c60:skin', w: '#f2ead8', e: '#241a22!', h: '#7a4a28', l: '#a05a48', c: '#c8b48a:weave', b: '#5e7048', v: '#8a5230:leather', o: '#5a4030:leather', d: '#3c2a20:leather', y: '#e0bc60:straw', r: '#b8402e', q: '#8a6440:wood', m: '#7c8494:metal', p: '#8a7a50' },
    body: `
    part body
    c torso (hip,8) (chest,9.2) (neck,3.6) neck=s hips=b belt=d skirt=7 folds=3 hem=c
    v wear (hip) (chest) arc=32,328 span=0.05,1.08 trim=d
    part legs
    b leg (thigh_l,7) (knee_l,5) (foot_l,3.6) boot=o high=0.4 loose=0.4
    b leg (thigh_r,7) (knee_r,5) (foot_r,3.6) boot=o high=0.4 loose=0.4
    o foot (foot_l,4) len=14 form=boot sole=d
    o foot (foot_r,4) len=14 form=boot sole=d
    p panel (knee_l,5.4,1,0) shape=[(-3,3),(3,3),(3,-3),(-3,-3)] face=front thick=0.8 bend=6 stitch=y
    part arms
    s arm (sho_l,4.6) (elb_l,3.6) (hand_l,2.5) sleeve=c short=1 loose=0.6
    s arm (sho_r,4.6) (elb_r,3.6) (hand_r,2.5) sleeve=c short=1 loose=0.6
    s hand (hand_l,3.7) dir=(0.5,-1,0) palm=(0,0,-1) grip=0.5
    s hand (hand_r,3.7) dir=(1,0.1,0) palm=(0,0,1) grip=1
    part head
    s head (head,7.8) eye=e white=w brows=h lips=l jaw=1.05 nose=1.15 chin=1
    h hair (head,7.8) len=6 n=9 fringe=0.3 vary=0.5 hat=1
    part hat
    y lathe (head,-0.4,2.6,0) profile=[(0,8),(4.4,7.6),(6.8,5.6),(8.2,1),(8.4,0.4),(17,-2.4)] thick=1.2 band=[(r,2.8,0.8)] wave=5,1 curl=1,0,2
    r lathe (neck,0,3.4,0) profile=[(4,1.6),(5.8,0),(5.4,-2)] thick=1.4
    r panel (neck,5.6,-1,0) shape=[(-4,3),(4,3),(0,-5)] face=front thick=1 bend=7
    part fork
    q limb (fork,0,-66,0,1.3) (fork,0,24,0,1.2)
    m limb (fork,0,24,0,1) (fork,0,26,-5,1) (fork,0,40,-5,0.7) mirror
    m limb (fork,0,24,0,1) (fork,0,41,0,0.7)
    m limb (fork,0,26,5,1) (fork,0,40,5,0.7)`,
    anims: [IDLE(), WALK('', 26)].join('\n'),
  }),
  // An old one with the news of everybody: a shawl, a stick, a small dog's
  // worth of opinions.
  person({
    name: 'elder', k: 1.56,
    J: { hip: '(-4,48,0)', chest: '(3,65,0)', neck: '(9,74,0)', head: '(15,80,0)', sho_l: '(4,72,8.4)', sho_r: '(4,72,-8.4)', elb_l: '(-1,59,12.4)', hand_l: '(9,52,10)', elb_r: '(3,58,-14)', hand_r: '(17,56,-12)', thigh_l: '(-3,46,4.8)', thigh_r: '(-4,46,-4.8)', knee_l: '(4,26,6.6)', knee_r: '(-1,26,-6)', foot_l: '(3,5,7.4)', foot_r: '(-6,5,-6.8)' },
    more: ['stick (20,57,-12) parent=hand_r'],
    mats: { s: '#d8a488:skin', w: '#fbf4e6', e: '#33405a!', h: '#e4e0da', l: '#a86058', c: '#4e5e86:folds', d: '#36406a', v: '#a04a3e:knit', y: '#e8d8b0', o: '#4e3626:leather', q: '#7a5434:wood', t: '#c8a050:metal', a: '#e6dcc4' },
    body: `
    part body
    c torso (hip,8.6) (chest,8.8) (neck,3.2) neck=s hips=c belt=a bust=0.4 skirt=40 hem=d folds=6
    a panel (hip,10.4,-14,0) shape=[(-6.4,14),(6.4,14),(8,-14),(-8,-14)] face=front thick=1 bend=15 trim=y w=1
    part feet
    o foot (foot_l,3.6) len=11 form=boot sole=o
    o foot (foot_r,3.6) len=11 form=boot sole=o
    part arms
    c arm (sho_l,4.2) (elb_l,3.6) (hand_l,2.2) loose=0.8 cuff=y
    c arm (sho_r,4.2) (elb_r,3.6) (hand_r,2.2) loose=0.8 cuff=y
    s hand (hand_l,3.2) dir=(0.8,-0.5,-0.4) palm=(0,0.3,-1) grip=0.5
    s hand (hand_r,3.3) dir=(1,0,0) palm=(0,-0.4,1) grip=1
    part head
    s head (head,7.6) eye=e white=w brows=h lips=l jaw=0.95 nose=1.3 chin=1.1
    h hair (head,7.6) len=4 n=10 fringe=0.4 vary=0.3
    h ball (head,-6.6,5.4,0,4.6,4.2,4.6)
    t limb (head,-9,9,-4,0.6) (head,-4,3,4,0.6)
    part shawl
    v lathe (chest,-0.6,8,0) profile=[(4.6,2),(8.6,-0.6),(13.4,-6),(15.4,-14),(15,-20)] thick=1.4 trim=y w=1.2 gap=[(0,38,4,-26,0)] wave=5,1.4 oval=1.1 tilt=(12,0,0)
    t panel (chest,9.6,3,0) shape=[(-1.8,1.8),(1.8,1.8),(1.8,-1.8),(-1.8,-1.8)] face=front thick=1.4
    part stick
    q limb (stick,2,-56,0,1.2) (stick,0,0,0,1.4) (stick,-1,9,0,1.5) (stick,-5,13,0,1.6) (stick,-9,11,0,1.4)`,
    anims: [IDLE(), WALK('', 14)].join('\n'),
  }),
  // Seven, and late for something: a cap too big, one sock down, a wooden sword.
  person({
    name: 'child', k: 1.18,
    J: { hip: '(-1,40,0)', chest: '(1,54,0)', neck: '(2,62,0)', head: '(4,72,0)', sho_l: '(1,59,8)', sho_r: '(1,59,-8)', elb_l: '(-5,49,13)', hand_l: '(3,41,13)', elb_r: '(4,52,-14)', hand_r: '(14,59,-13)', thigh_l: '(0,38,4.6)', thigh_r: '(-1,38,-4.6)', knee_l: '(5,22,7)', knee_r: '(-1,22,-6.4)', foot_l: '(3,5,8)', foot_r: '(-7,5,-7.4)' },
    more: ['toy (17,60,-13) parent=hand_r'],
    mats: { s: '#eab890:skin', w: '#fffaf0', e: '#2e4a3a!', h: '#c06a2c', l: '#c86a60', c: '#e0c878:weave', b: '#4e6a9a', g: '#3f7a5a', o: '#7a4a30:leather', d: '#4c3022:leather', r: '#c04838', q: '#a87a48:wood', y: '#f0e6cc' },
    body: `
    part body
    c torso (hip,7.6) (chest,7.8) (neck,3) neck=s hips=b belt=d skirt=7 folds=3 hem=g
    g wear (hip) (chest) arc=34,326 span=0.1,1.05
    part legs
    b leg (thigh_l,6) (knee_l,4.6) (foot_l,3.4) boot=y high=0.75 loose=0.5
    b leg (thigh_r,6) (knee_r,4.6) (foot_r,3.4) boot=y high=0.5 loose=0.5
    o foot (foot_l,4) len=12 form=boot sole=d
    o foot (foot_r,4) len=12 form=boot sole=d
    part arms
    c arm (sho_l,3.8) (elb_l,3) (hand_l,2.2) loose=0.7 cuff=y
    c arm (sho_r,3.8) (elb_r,3) (hand_r,2.2) loose=0.7 cuff=y
    s hand (hand_l,3.4) dir=(0.5,-1,0) palm=(0,0,-1) grip=0.4
    s hand (hand_r,3.4) dir=(1,0.4,0) palm=(0,0,1) grip=1
    part head
    s head (head,9.4) eye=e white=w brows=h lips=l jaw=0.95 nose=0.7 chin=0.8 dir=(1,0.1,0)
    h hair (head,9.4) len=6 n=10 fringe=0.6 vary=0.6 hat=1
    r lathe (head,-1.4,4.4,0) profile=[(0,8),(6,7.4),(10.8,4),(10.4,0.6),(9.8,0)] thick=1.2 lobes=6,1 tilt=(-8,8,0)
    d panel (head,10,4.2,0) shape=[(-6,-3),(6,-3),(5,3),(-5,3)] face=top thick=1.2 bend=20
    r lathe (neck,0,2,0) profile=[(3.6,1.4),(5.6,0),(5.2,-2)] thick=1.4
    part toy
    q blade (toy,0,2,0) (toy,4,14,0) (toy,8,27,0) w=1.9 form=sword dir=(0,0,1)
    q limb (toy,0,3,-4,1.2) (toy,0,3,4,1.2)
    q limb (toy,-2,-5,0,1.3) (toy,0,3,0,1.3)`,
    anims: [IDLE(), WALK('', 22)].join('\n'),
  }),
];
