// Those the game had only flat pictures of: machines, plants that bite, a
// chest that does, and what's driven into a master's floor. Off the game's
// own drawings of them; made as the animals are (wild.mjs), 58.5 units to a
// metre, x forward, y up.
import { GO, four, made } from './wild.mjs';

const ring = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * Math.PI * 2, i)).join(' '), P = (j, ...v) => `(${j},${v.map((q) => +q.toFixed(1)).join(',')})`;

// A ring of something: a limb that comes back to where it set out from.
const loop = (c, j, x, y, z, R, r, axis) => `${c} limb ${ring(9, (t) => { const a = Math.cos((t * 9) / 8) * R, b = Math.sin((t * 9) / 8) * R; return axis === 'z' ? P(j, x + a, y + b, z, r) : P(j, x + a, y, z + b, r); })} blend=0`;

export const ODD = [
  // A coal hung in the air, cracked, and its fire standing off it.
  made({ name: 'cinderling', mats: { a: '#4a2c2a', b: '#ff7a28!', c: '#ffc84a!', d: '#fff0b0!', e: '#fff6d0!' }, joints: `root (0,0,0)\nhip (0,24,0) parent=root\nt0 (-1,34,0) parent=hip\nt1 (-3,43,0) parent=t0\nt2 (-7,51,0) parent=t1`,
    body: `a ball (hip,0,0,0,12,11,12) ragged=2.4 blend=0
      a ball (hip,-4,3,-7,7,7,6) (hip,3,-5,6,7,6,7) (hip,-6,-4,5,6,7,6) (hip,5,4,-5,7,6,7) ragged=1.6 blend=0
      b line (hip,11,5,-6) (hip,12,0,-2) (hip,11,-5,-5) w=1.6
      b line (hip,2,8,9) (hip,4,1,11.6) (hip,-1,-6,10) w=1.6
      b line (hip,2,8,-9) (hip,-2,1,-11.6) (hip,2,-6,-10) w=1.6
      b line (hip,-9,6,3) (hip,-12,0,0) (hip,-9,-6,4) w=1.6
      b limb (t0,-1,-4,0,8.4) (t0,6.6) (t1,4) (t2,0.6) blend=2
      b limb (t0,-5,-4,-4,5) (t0,-9,5,-6,3) (t0,-15,11,-7,0.5) blend=1
      b limb (t0,-4,-4,5,5) (t0,-7,7,7,2.8) (t0,-12,15,7,0.5) blend=1
      c limb (t0,3.4,-3,0,6.4) (t0,3.4,1,0,4.6) (t1,2,0,0,2) blend=1
      b limb (hip,3,8,8,3) (hip,1,18,10,0.6) blend=1
      b limb (hip,3,8,-8,3) (hip,-1,16,-11,0.6) blend=1
      e ball (hip,12,2.6,5,1.6,3,2.4) blend=0 mirror
      c limb (hip,12.4,-4,-4,1) (hip,13.4,-5.6,0,1.5) (hip,12.4,-4,4,1) blend=0
      b ball (hip,-1,-14,2,1.8) (hip,1,-19,-2,1.2) blend=0`,
    anims: GO(`wave [t0,t1,t2] amp=(8,0,8) cycles=2 lag=0.15\n  wave [hip] amp=(3,0,0) move=(0,1.4,0)`, `wave [t0,t1,t2] amp=(12,0,8) cycles=2 lag=0.15\n  wave [hip] amp=(4,0,0) move=(0,2,0)`, { cock: 'hip=16 hip.move=(-6,2,0) t0=20 t1=18', hit: 'hip=-14 hip.move=(8,0,0) t0=-26 t1=-20' }) }),

  // A chest, till it's reached for.
  made({ name: 'mimic', mats: { w: '#9a6a3e:wood', d: '#6a4428', m: '#4c5468:metal', b: '#e8b848:metal', k: '#2a0e18', t: '#f4ecd4', r: '#c83a50', s: '#e06a78', y: '#ffd84a!', e: '#1c1418' }, joints: `root (0,0,0)\nhip (0,11,0) parent=root\nlid (-15,24,0) parent=hip\ntg (6,22,-4) parent=hip\ntg1 (17,23,-5) parent=tg\ntg2 (22,14,-6) parent=tg1\ntg3 (23,5,-6) parent=tg2`,
    body: `w box (hip,0,0,0,16,11,26) blend=0
      d box (hip,0,-9.6,0,16.6,1.6,26.6) blend=0
      k box (hip,0,10.6,0,14,1.2,24) blend=0
      m box (hip,0,0.4,17,16.8,11.4,2.2) blend=0 mirror
      b box (hip,16.4,-1.6,0,1,4.4,4) blend=0
      e box (hip,17.2,-2.2,0,0.6,1.8,0.9) blend=0
      t spikes ${[-22, -15, -8, -1, 6, 13, 20].map((z) => P('hip', 14.6, 11, z, 3.6)).join(' ')} len=8 dir=(0.1,1,0)
      t spikes ${[-9, 0, 9].map((x) => P('hip', x, 11, 24, 3)).join(' ')} ${[-9, 0, 9].map((x) => P('hip', x, 11, -24, 3)).join(' ')} len=6 dir=(0,1,0)
      w box (lid,13,17,0,16,5.4,26) tilt=(28,0,0) blend=0
      d box (lid,10.6,22,0,13,2.4,26) tilt=(28,0,0) blend=0
      k box (lid,14.6,11.6,0,14,1,24) tilt=(28,0,0) blend=0
      m box (lid,12.6,18,17,16.6,6,2.2) tilt=(28,0,0) blend=0 mirror
      t spikes ${[-20, -12, -4, 4, 12, 20].map((z) => P('lid', 28, 17.6, z, 3.6)).join(' ')} len=9 dir=(0.3,-1,0)
      y ball (lid,28,27,9,3,4.4,4.4) blend=0 mirror
      e ball (lid,30.4,27,9,1,3,1.4) blend=0 mirror
      r limb (tg,-8,-2,0,5) (tg,0,0,0,5) (tg1,4.6) (tg2,4) (tg3,2.4) blend=2
      s line (tg,2,5,0) (tg1,1,4.8,0) (tg2,4.2,1,0) (tg3,2.4,0,0) w=1.6`,
    anims: GO(`wave [lid] amp=(7,0,0)\n  wave [tg1,tg2,tg3] amp=(6,0,8) lag=0.15`, `wave [root] amp=(9,0,0) move=(0,5,0)\n  wave [lid] amp=(14,0,0) phase=0.4\n  wave [tg1,tg2,tg3] amp=(14,0,10) lag=0.15`, { cock: 'root=14 lid=20 tg1=20 tg.move=(-6,0,0)', hit: 'root=-14 root.move=(8,0,0) lid=-26 tg1=-10 tg2=30', w: 10 }) }),

  // A ball of alloy that hangs in the air: one eye, three vanes.
  made({ name: 'drone', mats: { a: '#3c4668:metal', b: '#27304c:metal', c: '#6a7a9c:metal', e: '#ff4030!', f: '#ffb090!', g: '#50e8ff!', k: '#141828' }, joints: `root (0,0,0)\nhip (0,26,0) parent=root\nva (-4,31,14) parent=hip mirror\nvb (-13,30,0) parent=hip\ndn (0,16,0) parent=hip`,
    body: `a ball (hip,0,0,0,14.6,11,14.6) blend=0
      c ball (hip,-0.6,4.4,0,12.6,7.4,12.6) blend=0
      b lathe (hip,0,-1,0) profile=[(15.6,1.6),(15.6,-1.6)] thick=1.2 blend=0
      g lathe (hip,0,-4,0) profile=[(14.4,0.7),(14,-0.7)] thick=0.8 blend=0
      k ball (hip,11,3.4,0,5.4,5.8,6.4) blend=0
      e ball (hip,14,3.4,0,3.4,3.8,4) blend=0
      f ball (hip,16.8,4.4,0.6,0.9,1.2,1.2) blend=0
      b box (va,-3,2,5,8,1.4,6) tilt=(-10,0,0) blend=0 mirror
      c box (va,-5,3.2,10.6,8.4,1.1,1.1) tilt=(-10,0,0) blend=0 mirror
      b box (vb,-6,4,0,6,6,1.4) tilt=(-16,0,0) blend=0
      c limb (hip,-3,11,0,1.4) (hip,-5,18,0,0.6) blend=0
      g ball (hip,-5,18.6,0,1.3) blend=0
      b lathe (dn,0,0,0) profile=[(9,4),(5.4,-3)] thick=1.4 blend=0
      g ball (dn,0,-4,0,4,2.4,4) blend=0
      g ball (dn,0,-9,0,2.4,1.4,2.4) (dn,0,-13,0,1.4,0.9,1.4) blend=0`,
    anims: GO(`wave [hip] amp=(2,0,0) move=(0,1.6,0)\n  wave [va] amp=(0,0,5) cycles=2`, `wave [hip] amp=(5,0,0) move=(0,1.2,0) cycles=2\n  wave [va] amp=(0,0,8) cycles=3`, { cock: 'hip=16 hip.move=(-6,3,0) va=20', hit: 'hip=-10 hip.move=(5,0,0) va=-14' }) }),

  // A spider of alloy with a welding arm up over its back.
  made({ name: 'mender', mats: { a: '#36405e:metal', b: '#222a44:metal', c: '#6a7a9c:metal', g: '#50e8ff!', f: '#e0fcff!', e: '#ffc04a!' }, joints: `root (0,0,0)\nhip (-2,17,0) parent=root\n${[[11, 1], [2, 0], [-9, -1]].map(([x, d], i) => `ha${i} (${x},17,9) parent=hip mirror\nkn${i} (${x + d * 6},27,20) parent=ha${i} mirror\nfo${i} (${x + d * 13},1,29) parent=kn${i} mirror`).join('\n')}\nw0 (-9,24,0) parent=hip\nw1 (-12,40,0) parent=w0\nw2 (2,51,0) parent=w1\nw3 (12,46,0) parent=w2`,
    body: `a ball (hip,0,0,0,15,8.4,11) blend=0
      b ball (hip,-3,4,0,11,6.4,9.4) blend=0
      g line (hip,13.6,0,-6) (hip,15.4,0.4,0) (hip,13.6,0,6) w=1.6
      e ball (hip,13.4,4.4,4,1.7) (hip,14.4,4.4,0,1.4) blend=0 mirror
      ${[0, 1, 2].map((i) => `c ball (ha${i},3.4) blend=0 mirror\na limb (ha${i},2.4) (kn${i},2) blend=0 mirror\nc ball (kn${i},2.8) blend=0 mirror\nb limb (kn${i},2.2) (fo${i},0,3,0,1.5) (fo${i},0.5) blend=0 mirror`).join('\n')}
      c ball (w0,3.8) blend=0
      a limb (w0,2.6) (w1,2.2) blend=0
      c ball (w1,3.2) blend=0
      a limb (w1,2.2) (w2,1.8) blend=0
      c ball (w2,2.7) blend=0
      b limb (w2,1.9) (w3,1.4) blend=0
      f ball (w3,1.6,-1,0,2.1) blend=0
      g spikes (w3,2,-1,2,1.4) (w3,2,-1,-2,1.4) (w3,3,-3,0,1.4) (w3,2,2,0,1.4) len=4`,
    anims: GO(`wave [w0,w1,w2] amp=(5,0,6) lag=0.15\n  wave [hip] move=(0,0.8,0) amp=(1,0,0)`, `step [fo0_l,fo1_r,fo2_l] stride=13 lift=6 lag=0 duty=0.55\n  step [fo0_r,fo1_l,fo2_r] stride=13 lift=6 lag=0 duty=0.55 phase=0.5\n  wave [w1,w2] amp=(5,0,0) cycles=2`, { cock: 'hip.move=(-5,-2,0) w0=18 w1=16 w2=20', hit: 'hip.move=(6,0,0) w0=-34 w1=-24 w2=-10' }) }),

  // Webbing wound round something that isn't still.
  made({ name: 'egg_sac', mats: { a: '#d8cfb4', b: '#b4a88c', p: '#f0ead6', k: '#5a4a44', w: '#e8e2cc' }, joints: `root (0,0,0)\nhip (0,14,0) parent=root\ntop (0,28,0) parent=hip`,
    body: `a ball (hip,0,0,0,18,14.6,17) blend=4
      a ball (hip,1,10,0,12.6,11,12) blend=6
      p ball (hip,9,5,8,6,5.4,5.4) (hip,-9,6,7,6,5.6,5.6) (hip,3,14,-5,6,5,5.4) (hip,11,-2,-8,5.4,5.4,5.6) (hip,-11,-1,-7,6,6,6) blend=1.6
      k ball (hip,14.6,6,-1,2.6,3.4,3) (hip,-2,9,13,3,3,2.2) blend=0.5
      ${ring(7, (t, i) => `\nw limb ${P('hip', Math.cos(t) * 13, 2, Math.sin(t) * 13, 1.7)} ${P('root', Math.cos(t) * 22, 5, Math.sin(t) * 21, 1.2)} ${P('root', Math.cos(t + 0.1) * (28 + (i % 3) * 4), 0.6, Math.sin(t + 0.1) * (27 + (i % 2) * 5), 0.7)} blend=1.4`)}
      b line (hip,14,9,-7) (hip,17,2,1) (hip,14,-7,9) w=1.2
      b line (hip,-4,12,12) (hip,2,3,17) (hip,8,-7,14) w=1.2
      b line (hip,-15,6,-5) (hip,-8,0,-15) (hip,3,-7,-16) w=1.2`,
    anims: GO(`pulse [hip] amp=0.05 cycles=2\n  wave [hip] amp=(2,0,3)`, `pulse [hip] amp=0.05 cycles=2`, { cock: 'hip.move=(0,-2,0)', hit: 'hip.move=(3,2,0)' }) }),

  // A fat mushroom with a pair of eyes under its gills.
  made({ name: 'spore_puffer', mats: { a: '#8a5aa8', b: '#6a4088', p: '#f0e4d0', s: '#d8c4b0', g: '#c89ab8', e: '#1c1418', q: '#fff8e8!' }, joints: `root (0,0,0)\nhip (0,10,0) parent=root\ncap (0,24,0) parent=hip`,
    body: `p limb (hip,0,-8,0,12) (hip,0,0,0,12.6) (hip,0,10,0,9.6) blend=3
      s ball (hip,3,-8,8,5,2.4,4) (hip,-6,-8,7,5,2.4,4) (hip,3,-8,-8,5,2.4,4) (hip,-7,-8,-6,5,2.4,4) blend=1
      a ball (cap,0,3,0,24,13,24) blend=0
      a ball (cap,-1,8,0,17,12,17) blend=5
      g ball (cap,0,-3.6,0,21.6,4,21.6) blend=0
      ${ring(16, (t) => `\nb line ${P('cap', Math.cos(t) * 11, -7.4, Math.sin(t) * 11)} ${P('cap', Math.cos(t) * 20.6, -5, Math.sin(t) * 20.6)} w=1`)}
      p ball (cap,13,10,7,4.4,3.4,4.6) (cap,4,17.6,-6,4.6,2.6,4) (cap,-12,12,8,4.4,3.4,4) (cap,-9,14,-11,3.6,2.8,3.8) (cap,17,6,-10,3.4,3,4) (cap,3,13,17,3.6,3,2.6) blend=0
      e ball (hip,11.4,2.4,4.6,1.8,3,2) blend=0 mirror
      q ball (hip,13,3.6,5,0.6,0.9,0.8) blend=0 mirror
      e limb (hip,12.4,-3,-2,0.7) (hip,12.8,-3.8,0,0.8) (hip,12.4,-3,2,0.7) blend=0`,
    anims: GO(`pulse [cap] amp=0.04\n  wave [cap] amp=(2,0,2)`, `wave [root] amp=(0,0,7) move=(0,2.4,0) cycles=2\n  wave [cap] amp=(5,0,5) phase=0.3`, { cock: 'hip.move=(0,-3,0) cap.move=(0,-3,0) cap=8', hit: 'hip.move=(2,2,0) cap.move=(1,5,0) cap=-10', w: 12 }) }),

  // A ball of briar on legs of the same, with two eyes in it.
  made({ name: 'thornling', mats: { a: '#4a6a34', b: '#6a4c34', c: '#86a848:flat', t: '#d8c89a', y: '#f0e04a!', e: '#1c1418' }, joints: `root (0,0,0)\nhip (0,25,0) parent=root\nth (0,17,6) parent=hip mirror\nkn (5,9,10) parent=th mirror\nft (1,1,11) parent=kn mirror`,
    body: `a ball (hip,0,0,0,14.6,14,14.6) ragged=2 blend=0
      ${ring(5, (t, i) => `\nb limb ${P('hip', Math.cos(t) * 13, -9 + i * 2, Math.sin(t) * 13, 1.7)} ${P('hip', Math.cos(t + 0.9) * 16, 0, Math.sin(t + 0.9) * 16, 1.9)} ${P('hip', Math.cos(t + 1.9) * 13, 9, Math.sin(t + 1.9) * 13, 1.6)} ${P('hip', Math.cos(t + 2.7) * 6, 15, Math.sin(t + 2.7) * 6, 1)} blend=0.6`)}
      ${ring(17, (t, i) => { const e = (i % 5) * 0.42 - 0.7, d = [Math.cos(t * 5) * Math.cos(e), Math.sin(e), Math.sin(t * 5) * Math.cos(e)]; return d[0] > 0.7 ? '' : `\nt limb ${P('hip', d[0] * 14, d[1] * 14, d[2] * 14, 1.5)} ${P('hip', d[0] * 22, d[1] * 22 + 1, d[2] * 22, 0.4)} blend=0`; })}
      c blade (hip,-3,13,2) (hip,-6,19,4) (hip,-12,21,6) w=5 form=leaf dir=(0,0,1)
      c blade (hip,0,14,-3) (hip,2,20,-6) (hip,-1,23,-12) w=5 form=leaf dir=(1,0,0)
      c blade (hip,-11,2,9) (hip,-17,4,13) (hip,-21,0,16) w=5 form=leaf dir=(0,1,0)
      e ball (hip,12,2.6,5.4,3,4,4) blend=0 mirror
      y ball (hip,14,2.8,5.6,1.8,2.5,2.4) blend=0 mirror
      b limb (th,2.6) (kn,2) (ft,1.4) blend=0.8 mirror
      b digits (ft,1,-0.2,0,1) n=3 len=5 spread=70 mirror`,
    anims: GO(`wave [hip] amp=(3,3,0) move=(0,1,0)`, `step [ft_l,ft_r] stride=12 lift=5 lag=0.5 duty=0.55\n  wave [hip] amp=(0,0,6)`, { cock: 'hip.move=(-4,-4,0) hip=14', hit: 'hip.move=(9,3,0) hip=-20', w: 10 }) }),

  // Broken off the Horror: jagged, with a light caught in it.
  made({ name: 'glass_shard', mats: { a: '#7ab0e0', b: '#4a78b8', p: '#d8f0ff!', c: '#a8d4f4' }, joints: `root (0,0,0)\nhip (0,28,0) parent=root`,
    body: `a limb (hip,0,-20,0,0.8) (hip,1,-4,0,8.4) (hip,-1,8,0,7) (hip,0,24,0,0.6) blend=0
      b limb (hip,-5,-12,4,0.7) (hip,-7,0,5,5) (hip,-9,14,6,0.6) blend=0
      c limb (hip,5,-14,-4,0.7) (hip,7,-3,-5,4.4) (hip,9,9,-6,0.6) blend=0
      p limb (hip,8.6,-3,2.4,0.8) (hip,6.4,6,2,1.2) (hip,3.4,16,1.6,0.5) blend=0
      p ball (hip,-13,12,-6,1.6) (hip,12,-13,6,1.4) blend=0`,
    anims: GO(`wave [hip] amp=(3,10,0) move=(0,2,0)`, `wave [hip] amp=(6,14,0) move=(0,2,0)`, { cock: 'hip=22 hip.move=(-5,2,0)', hit: 'hip=-40 hip.move=(9,0,0)' }) }),

  // Black powder, and its fuse alight.
  made({ name: 'rolling_keg', mats: { w: '#9a6438:wood', d: '#5e3a24', m: '#5a6478:metal', k: '#241a1c', r: '#c8b48c', f: '#ffb03c!', g: '#fff2b8!' }, joints: `root (0,0,0)\nhip (0,17,0) parent=root`,
    body: `${[-17.6, -13.2, -8.8, -4.4, 0, 4.4, 8.8, 13.2, 17.6].map((z) => `w disc (hip,0,0,${z},${(16.6 - z * z * 0.013).toFixed(1)},2.4) axis=z`).join('\n')}
      ${[-15, -5.4, 5.4, 15].map((z) => `m disc (hip,0,0,${z},${(17.4 - z * z * 0.013).toFixed(1)},1.3) axis=z`).join('\n')}
      d disc (hip,0,0,20,10.6,0.6) axis=z
      d disc (hip,0,0,-20,10.6,0.6) axis=z
      k ball (hip,4,15,0,3,2,3) blend=0
      r limb (hip,4,16,0,1) (hip,7,21,1,0.9) (hip,5,26,3,0.9) blend=0.4
      f ball (hip,5,28,3.4,2.8) blend=0
      g spikes (hip,5,28,3,1.4) (hip,6,28,5,1.4) (hip,4,30,3,1.4) (hip,7,29,2,1.4) len=5`,
    anims: GO(`wave [hip] amp=(3,0,0)`, `wave [hip] move=(0,0.6,0) amp=0 cycles=2\n  3 q1\n  6 q2\n  9 q3\n  11 q4`, { cock: 'hip=10', hit: 'hip=-20' }).replace('anim NAME walk', 'pose NAME q1 hip=-90\npose NAME q2 hip=-180\npose NAME q3 hip=-270\npose NAME q4 hip=-330\nanim NAME walk') }),

  // A post of iron driven in, a ring on it, its chain gone taut.
  made({ name: 'heart_anchor', mats: { a: '#5a6274:metal', b: '#3a4050:metal', c: '#8a94a8:metal', s: '#6a6460', g: '#ff7a3c!' }, joints: `root (0,0,0)\nhip (0,20,0) parent=root\nrg (2,42,0) parent=hip`,
    body: `s ball (root,8,1,6,7,4,6) (root,-9,1,4,7,4.4,7) (root,1,1,-10,8,4,6) (root,-3,1,11,6,3,5) blend=0
      b lathe (root,0,2,0) profile=[(15,0),(13,5)] thick=0 blend=0
      a limb (hip,0,-16,0,9.4) (hip,0,10,0,7.4) blend=0
      b lathe (hip,0,-4,0) profile=[(10,-2.4),(9.8,2.4)] thick=0 blend=0
      b lathe (hip,0,8,0) profile=[(9,-2),(8.8,2)] thick=0 blend=0
      g line (hip,9,-12,0) (hip,8.6,-3,1) (hip,7.8,4,0) w=1.4
      c ball (hip,0,12,0,8,5,8) blend=0
      ${loop('a', 'rg', 0, 0, 0, 8.4, 2.2, 'z')}
      ${[0, 1, 2, 3].map((i) => loop('c', 'rg', 10 + i * 6.6, 4 + i * 3.6, 0, 4.4, 1.3, i % 2 ? 'z' : 'y')).join('\n')}`,
    anims: GO(`wave [rg] amp=(4,0,3) cycles=2`, `wave [rg] amp=(4,0,3)`, { cock: 'rg=10', hit: 'hip=6 rg=-14' }) }),

  // Up through the floor, and curling.
  made({ name: 'kraken_arm', mats: { a: '#c8486a', b: '#96304e', p: '#f0b4b0', s: '#f8dcd0', w: '#3c7a94', f: '#a8dce4' }, joints: `root (0,0,0)\nk0 (0,12,0) parent=root\nk1 (-6,32,0) parent=k0\nk2 (-7,54,0) parent=k1\nk3 (1,74,0) parent=k2\nk4 (14,86,0) parent=k3\nk5 (27,82,0) parent=k4\nk6 (29,71,0) parent=k5`,
    body: `w ball (root,0,0,0,27,2.6,25) blend=0
      f ball (root,14,1.6,10,7,2,6) (root,-15,1.6,6,7,2,6) (root,2,1.6,-18,8,2,5) (root,12,1.6,-12,6,2,5) blend=0
      a limb (root,0,-3,0,15) (k0,12.6) (k1,10.6) (k2,8.8) (k3,7) (k4,5.4) (k5,3.8) (k6,1.6) blend=2
      b ball (k0,-10,0,0,3.6,6,5) (k1,-8.6,2,0,3.4,6,4.6) (k2,-7,2,0,3,6,4) (k3,-4.6,3.6,0,3,4.4,3.4) (k4,-1,4.4,0,4.4,2.6,3) blend=1
      p limb (k0,8.4,-6,0,6.4) (k0,8,2,0,6.2) (k1,6.6,0,0,5.4) (k2,5.6,0,0,4.4) (k3,3.4,-3,0,3.6) (k4,1.4,-3,0,2.7) (k5,-0.6,-2,0,1.8) blend=1.4
      s ball (k0,13.4,-3,3.4,2,3,3) (k0,12.6,5,-3.4,2,3,3) (k0,10.6,13,3,2,2.8,2.8) (k1,11.4,2,-2.8,2,2.7,2.7) (k1,10,10,2.6,1.9,2.5,2.5) (k2,9.4,-2,-2.4,1.8,2.4,2.4) (k2,8.8,6,2.2,1.7,2.2,2.2) (k3,7.4,-5,-1.8,1.6,2,2) (k3,8.4,1.4,1.6,1.8,1.6,1.8) (k4,3,-5,-1.2,1.8,1.3,1.6) blend=0`,
    anims: GO(`wave [k0,k1,k2,k3,k4,k5,k6] amp=(5,0,6) lag=0.12`, `wave [k0,k1,k2,k3,k4,k5,k6] amp=(7,0,8) lag=0.12`, { cock: 'k0=10 k1=14 k2=16 k3=14 k4=10', hit: 'k0=-24 k1=-24 k2=-18 k3=-10', i: 24 }) }),

  // A root driven down into the floor, its sap alight.
  made({ name: 'taproot', mats: { a: '#6a4a34', b: '#4a3226', c: '#5c9a3c:flat', g: '#a8f060!', h: '#e0ffb0!' }, joints: `root (0,0,0)\nhip (0,18,0) parent=root\nt1 (2,44,0) parent=hip\nb1 (14,66,8) parent=t1\nb2 (-13,64,-7) parent=t1`,
    body: `a limb (root,0,-2,0,15) (hip,0,-6,0,11) (hip,1,8,0,9.4) (t1,8.6) blend=3
      ${ring(7, (t, i) => `\na limb ${P('hip', Math.cos(t) * 6, -6, Math.sin(t) * 6, 5.4)} ${P('root', Math.cos(t) * 17, 6, Math.sin(t) * 17, 4)} ${P('root', Math.cos(t + 0.2) * (27 + (i % 3) * 3), 0.6, Math.sin(t + 0.2) * (26 + (i % 2) * 4), 1.6)} blend=3`)}
      a limb (t1,0,0,0,7.4) (t1,6,10,4,5) (b1,0,-4,0,4.4) (b1,1,6,0,3.4) blend=3
      a limb (t1,-2,2,0,6.6) (t1,-8,10,-3,4.6) (b2,0,-3,0,4) (b2,-2,6,0,3) blend=3
      b line (hip,-7,-10,7) (hip,-7,6,6.6) (t1,-7,0,4) w=1.4
      b line (hip,-4,-12,-9) (hip,-3,4,-9) (t1,-2,-4,-8.4) w=1.4
      g line (hip,11,-9,1) (hip,8.4,-1,3) (hip,9.4,7,0) (hip,9,17,2) (t1,8,0,-1) w=2.6
      h line (hip,10.6,-3,2) (hip,10.4,6,0.6) w=1.4
      g ball (hip,8.6,0,-6,1.8) (t1,6.4,-9,5,1.6) blend=0
      ${['b1,0,8,0', 'b2,-2,8,0'].map((j) => { const [q, x, y, z] = j.split(','); return [0, 1, 2, 3, 4].map((i) => { const t = i * 1.257, r = 9; return `c blade ${P(q, +x, +y - 2, +z)} ${P(q, +x + Math.cos(t) * r * 0.6, +y + 5, +z + Math.sin(t) * r * 0.6)} ${P(q, +x + Math.cos(t) * r * 1.4, +y + 2, +z + Math.sin(t) * r * 1.4)} w=6 form=leaf dir=(${(-Math.sin(t)).toFixed(2)},0,${Math.cos(t).toFixed(2)})`; }).join('\n'); }).join('\n')}`,
    anims: GO(`wave [t1,b1,b2] amp=(2,0,3) lag=0.2\n  pulse [hip] amp=0.02`, `wave [t1] amp=(2,0,2)`, { cock: 't1=6', hit: 't1=-8' }) }),

  // Alloy wound with copper, its tip crackling.
  made({ name: 'storm_rod', mats: { a: '#3c4668:metal', b: '#262e48:metal', c: '#d88a44:metal', g: '#50e8ff!', f: '#f0fcff!', k: '#6a7a9c:metal' }, joints: `root (0,0,0)\nhip (0,16,0) parent=root\ntip (0,62,0) parent=hip`,
    body: `b lathe (root,0,0,0) profile=[(17,0),(15,5),(10,9)] thick=0 blend=0
      k ball (root,11,5,0,2) (root,-11,5,0,2) (root,0,5,11,2) (root,0,5,-11,2) blend=0
      g lathe (root,0,9.6,0) profile=[(9.4,0),(9.2,1.6)] thick=0.8 blend=0
      a limb (hip,0,-6,0,7.4) (hip,0,26,0,5.4) (hip,0,40,0,3) blend=0
      ${[0, 1, 2, 3, 4, 5].map((i) => loop('c', 'hip', 0, i * 5, 0, 8.4 - i * 0.5, 1.5, 'y')).join('\n')}
      k lathe (hip,0,32,0) profile=[(8,0),(8.6,2),(6,4)] thick=0 blend=0
      k limb (tip,0,-10,0,2.4) (tip,0,2,0,1.2) blend=0
      f ball (tip,0,4,0,3) blend=0
      g limb (tip,0,4,0,1.1) (tip,6,8,2,1) (tip,5,13,5,0.9) (tip,11,17,6,0.4) blend=0
      g limb (tip,0,4,0,1.1) (tip,-6,6,-3,1) (tip,-6,12,-7,0.9) (tip,-12,14,-9,0.4) blend=0
      g limb (tip,0,4,0,1.1) (tip,2,5,-6,1) (tip,-1,10,-9,0.4) blend=0`,
    anims: GO(`wave [tip] amp=(6,30,6) cycles=5`, `wave [tip] amp=(6,30,6) cycles=5`, { cock: 'tip.move=(0,-2,0)', hit: 'tip.move=(0,3,0)' }) }),

  // A hunter as big as a bull, grown over with black glass.
  four({ name: 'glasshide', mats: { a: '#4a4258', b: '#2e2838', p: '#6a5e7a', h: '#1c1824', g: '#584c78:metal', q: '#b0a0d8', e: '#ff4a3c!', t: '#f0e8d8', w: '#fff8ec!', k: '#181420' }, z: 13, hip: [-34, 52], chest: [24, 56], spine: { neck: [42, 56], head: [58, 50] }, fore: [26, 46, [14, 8.6, 7.4, 6.6]], hind: [-36, 46, [15, 8.4, 6.8, 6.4]], paws: true, meld: 6,
    body: `a limb (hip,-4,0,0,16) (hip,18,1,0,19) (chest,-6,0,0,20) (chest,5,-1,0,17) blend=8
      b limb (hip,4,-10,0,10) (chest,0,-11,0,11) blend=5
      a ball (chest,-4,14,0,15,9,12) blend=5
      g limb (chest,8,17,0,5) (chest,3.9,28.9,0,3.1) (chest,-0.3,40.7,0,0.5) blend=0
      g limb (chest,-5,21,4,6) (chest,-10.7,37.4,4,3.7) (chest,-16.5,53.7,4,0.5) blend=0
      g limb (chest,-16,20,-4,6) (chest,-20.9,34.1,-4,3.7) (chest,-25.9,48.2,-4,0.5) blend=0
      g limb (hip,28,18,4,6) (hip,23.9,29.9,4,3.7) (hip,19.7,41.7,4,0.5) blend=0
      g limb (hip,17,18,-4,5.4) (hip,11.3,34.4,-4,3.3) (hip,5.5,50.7,-4,0.5) blend=0
      g limb (hip,6,16,4,5) (hip,1.1,30.1,4,3.1) (hip,-3.9,44.2,4,0.5) blend=0
      g limb (hip,-5,14,-2,4.4) (hip,-9.1,25.9,-2,2.7) (hip,-13.3,37.7,-2,0.5) blend=0
      g limb (hip,-15,10,1,4) (hip,-20.5,25.7,1,2.5) (hip,-26,41.3,1,0.5) blend=0
      g limb (chest,2,14,11,4) (chest,0.2,19.3,15.1,2.5) (chest,-1.5,24.6,19.2,0.5) blend=0
      g limb (chest,-12,14,13,4.4) (chest,-14.5,21.6,18.9,2.7) (chest,-17.1,29.3,24.9,0.5) blend=0
      g limb (hip,22,13,13,4.4) (hip,19.8,19.6,18.1,2.7) (hip,17.6,26.2,23.2,0.5) blend=0
      g limb (hip,8,11,13,4) (hip,6.2,16.3,17.1,2.5) (hip,4.5,21.6,21.2,0.5) blend=0
      g limb (hip,-7,8,11,3.6) (hip,-9.3,14.8,16.3,2.2) (hip,-11.5,21.5,21.5,0.5) blend=0
      g limb (chest,2,14,-11,4) (chest,0.2,19.3,-15.1,2.5) (chest,-1.5,24.6,-19.2,0.5) blend=0
      g limb (chest,-12,14,-13,4.4) (chest,-14.5,21.6,-18.9,2.7) (chest,-17.1,29.3,-24.9,0.5) blend=0
      g limb (hip,22,13,-13,4.4) (hip,19.8,19.6,-18.1,2.7) (hip,17.6,26.2,-23.2,0.5) blend=0
      g limb (hip,8,11,-13,4) (hip,6.2,16.3,-17.1,2.5) (hip,4.5,21.6,-21.2,0.5) blend=0
      g limb (hip,-7,8,-11,3.6) (hip,-9.3,14.8,-16.3,2.2) (hip,-11.5,21.5,-21.5,0.5) blend=0
      g ball (sh,-2,5,3,8,7,4.4) (th,-3,4,3,8.6,7,4.4) blend=0.5 mirror
      q line (sh,-6,9,7) (sh,0,11,7) (sh,5,8,6.6) w=1.2 mirror
      q line (th,-8,8,7) (th,-2,10,7) (th,4,7,6.6) w=1.2 mirror`,
    tail: [[-54, 50], [-66, 42], [-76, 32]], tailArt: `a limb (tail0,-2,0,0,6.4) (tail1,4.6) (tail2,2.4) blend=2\ng limb (tail0,0,5,0,3) (tail0,-2.1,9.1,0,1.9) (tail0,-4.1,13.3,0,0.5) blend=0
      g limb (tail1,2,3.6,0,2.6) (tail1,-0.9,9.3,0,1.6) (tail1,-3.7,15,0,0.5) blend=0
      g limb (tail1,-6,1,0,2.2) (tail1,-8.5,5.9,0,1.4) (tail1,-10.9,10.8,0,0.5) blend=0`,
    head: `a limb (chest,10,1,0,15) (neck,13) (head,-4,0,0,10.4) blend=6
      a limb (head,2,2,0,9) (head,17,-1,0,6.4) blend=3
      b limb (head,0,-6.4,0,6) (head,14,-8.4,0,4.2) blend=1
      t spikes (head,19,-3.6,4,1.8) (head,14,-3.8,6,1.7) (head,9,-3.8,7,1.6) (head,19,-3.6,-4,1.8) (head,14,-3.8,-6,1.7) (head,9,-3.8,-7,1.6) len=5.4 dir=(0,-1,0)
      k ball (head,22.6,1.4,2.4,1.2) blend=0 mirror
      g ball (head,4,7.4,5,6,2.6,3.6) blend=0.6 mirror
      e ball (head,8.4,4.4,6.6,2.4,1.9,1.5) blend=0 mirror
      g limb (head,-2,9,3,3.4) (head,-5,13.9,3,2.1) (head,-7.9,18.9,3,0.5) blend=0
      g limb (head,-2,9,-3,3.4) (head,-6.1,15.8,-3,2.1) (head,-10.2,22.6,-3,0.5) blend=0
      g limb (neck,0,11,0,4) (neck,-4,17.6,0,2.5) (neck,-7.9,24.2,0,0.5) blend=0`, go: { stride: 32, run: 58, nod: 3, lift: 6, bob: 1.6, rock: 5, flex: 6 }, draw: [14, -10], bite: [-14, 12], spring: 16 }),

  // A digger: blind, bald and pink, all shoulders and claws.
  four({ name: 'tunneler', mats: { a: '#c08a7a', b: '#9a6458', p: '#e0b0a0', h: '#f0e4cc', k: '#5a302c', n: '#e88a88', t: '#f4ecd4', e: '#5a302c', w: '#fff8ec!' }, z: 9, hip: [-18, 22], chest: [12, 26], spine: { neck: [24, 24], head: [33, 19] }, fore: [15, 21, [11, 7.4, 6.6, 6.4]], hind: [-20, 17, [8.6, 4.8, 3.8, 3.4]], paws: true, meld: 5, low: 2,
    body: `a limb (hip,-3,0,0,12.6) (hip,12,2,0,16) (chest,0,0,0,17) (chest,4,-1,0,14) blend=7
      p ball (hip,10,-10,0,16,6,9) blend=4
      b line (chest,2,16.6,-7) (chest,-1,17.4,0) (chest,2,16.6,7) w=1.2
      b line (chest,-8,16,-9) (chest,-11,17,0) (chest,-8,16,9) w=1.2
      b line (hip,8,15,-9) (hip,5,16.4,0) (hip,8,15,9) w=1.2
      b line (hip,-3,12,-7) (hip,-6,12.4,0) (hip,-3,12,7) w=1.2
      h limb (pw,5,0.6,-4,2.2) (pw,9.6,0,-4,1.4) (pw,14.2,-0.5,-4,0.5) blend=0 mirror
      h limb (pw,6.4,0.8,0,2.4) (pw,12.7,0,0,1.5) (pw,19.1,-0.7,0,0.5) blend=0 mirror
      h limb (pw,5,0.6,4,2.2) (pw,10.5,-0.1,4,1.4) (pw,15.9,-0.7,4,0.5) blend=0 mirror`,
    tail: [[-32, 20], [-39, 14]], tailArt: `p limb (tail0,2.6) (tail1,1) blend=1`,
    head: `a limb (chest,6,0,0,13.6) (neck,11) (head,-2,0,0,8) blend=5
      a limb (head,2,0,0,7) (head,11,-1.6,0,4.6) blend=3
      n ball (head,16,-1,0,2.8,2.8,3.6) blend=0.6
      ${[0, 1, 2, 3, 4, 5, 6].map((i) => `n limb (head,16.6,-1,0,1.2) (head,${(19 + (i % 2)).toFixed(1)},${(-1 + Math.sin(i * 0.9) * 4.6).toFixed(1)},${(Math.cos(i * 0.9) * 4.6).toFixed(1)},0.7) blend=0`).join('\n')}
      t limb (head,12,-5.4,1.2,1.1) (head,13.6,-8.6,1.2,0.8) blend=0 mirror
      k line (head,2,3.4,5.8) (head,5.6,3,5.2) w=1.2 mirror
      b line (head,-3,7,-4) (head,-4,7.8,0) (head,-3,7,4) w=1`, go: { stride: 14, run: 26, nod: 4, lift: 4, bob: 1.2, rock: 4 }, draw: [12, -8], bite: [-14, 12], spring: 10 }),

  // Little and hunched, all arms and yellow eyes, and a sack on its back.
  made({ name: 'lantern_thief', mats: { a: '#5a6a4c', b: '#3e4a3a', p: '#8a9a6c', y: '#ffe04a!', e: '#1c1418', s: '#b08a54:cloth', d: '#7a5a34', l: '#ffc860!', r: '#6a4a34' }, joints: `root (0,0,0)\nhip (-3,16,0) parent=root\nchest (3,30,0) parent=hip\nhead (12,41,0) parent=chest\nsk (-13,33,0) parent=chest\nsh (4,33,8) parent=chest mirror\nel (9,21,14) parent=sh mirror\nha (19,13,12) parent=el mirror\nth (-3,14,5) parent=hip mirror\nkn (4,8,7) parent=th mirror\nft (-2,1.6,7) parent=kn mirror`,
    body: `a limb (hip,0,0,0,7) (chest,-1,-2,0,7.6) (chest,1,3,0,6.4) blend=3
      p limb (hip,4,2,0,4.4) (chest,4,-2,0,5) blend=2
      d limb (chest,5,2,5,1) (chest,3,-6,7,1) (hip,3,3,-6,1) blend=0
      s ball (sk,0,0,0,12,13,12) ragged=0.6 blend=0
      s limb (sk,4,10,0,5) (sk,8,15,0,3) (sk,9,19,2,4.4) blend=2
      d limb (sk,7,14,3,1.2) (sk,10,14,0,1.2) (sk,7,14,-3,1.2) (sk,4.6,14,0,1.2) (sk,7,14,3,1.2) blend=0
      d box (sk,-9,-1,5,2,4,4) blend=0
      l ball (sk,-10.6,3,-5,1.6,2,2) (sk,-6,9,7,1.4,1.4,1.4) blend=0
      a limb (chest,2,5,0,4.6) (head,-4,-2,0,5) blend=2
      a ball (head,0,0,0,9.6,8,9.6) blend=2
      p ball (head,4,-3.4,0,6,4,7) blend=1.6
      e ball (head,6.4,2,4.8,3.4,4.6,4.4) blend=0 mirror
      y ball (head,7.6,2,5,3,4,3.8) blend=0 mirror
      e ball (head,10.4,2.2,5.2,0.8,2.4,1.1) blend=0 mirror
      b limb (head,8.6,-5,-4,0.8) (head,9.8,-5.8,0,0.9) (head,8.6,-5,4,0.8) blend=0
      a limb (head,-3,4,7,3) (head,-7,9,13,2) (head,-11,14,17,0.6) blend=1 mirror
      p limb (head,-3,4.6,8.4,1.4) (head,-7,9.4,13.6,1) blend=0 mirror
      a limb (sh,3.6) (el,2.8) (ha,2.4) blend=1 mirror
      b digits (ha,1.4,-0.6,0,1.3) n=3 len=6 spread=50 mirror
      b limb (th,4) (kn,2.8) (ft,2) blend=1 mirror
      a limb (ft,0,-0.2,0,2) (ft,6,-0.6,1,1.5) blend=0.6 mirror`,
    anims: GO(`wave [chest] amp=(2,0,0)\n  wave [head] amp=(3,9,0) lag=0.2\n  wave [ha] amp=(8,0,0) cycles=2`, `step [ft_l,ft_r] stride=17 lift=5 lag=0.5 duty=0.55\n  wave [chest] amp=(4,0,0) cycles=2\n  wave [sh_l] amp=(26,0,0)\n  wave [sh_r] amp=(26,0,0) phase=0.5\n  wave [sk] amp=(5,0,4) cycles=2 lag=0.3`, { cock: 'hip.move=(-4,-3,0) chest=10 sh=34 el=20', hit: 'hip.move=(9,1,0) chest=-18 sh=70 el=-10', w: 9, f: 16 }) }),

  // One of the Alchemist's: a hand of light by itself, as long as an arm.
  made({ name: 'elemental_hand', mats: { a: '#5a78c8', b: '#8ab0ff', c: '#dcecff!', g: '#ffd070!', k: '#38488a' }, joints: `root (0,0,0)\nhip (0,38,0) parent=root\n${[0, 1, 2, 3].map((i) => `f${i} (3,52,${(9 - i * 6)}) parent=hip\ng${i} (6,${61 + (i === 1 || i === 2 ? 3 : 0)},${(10 - i * 6.6).toFixed(1)}) parent=f${i}`).join('\n')}\nt0 (4,36,14) parent=hip\nt1 (10,44,21) parent=t0`,
    body: `a ball (hip,0,0,0,8,15,14) blend=3
      a limb (hip,-1,-12,0,8) (hip,-2,-22,0,6) (hip,-5,-33,2,1.4) blend=4
      b ball (hip,6,1,0,3,9,8.6) blend=1
      g ball (hip,8.4,1,0,1.6,4,4) blend=0
      c line (hip,8,8,-5) (hip,9,1,-6) (hip,8,-7,-3) w=1.4
      ${[0, 1, 2, 3].map((i) => `a limb (f${i},-2,-5,0,4.6) (f${i},4) (g${i},3.5) (g${i},4,${i === 0 || i === 3 ? 7 : 9},0,2) blend=1.6\nb ball (f${i},-1,0,0,4,4.2,4.4) blend=0.6\nc ball (g${i},5,${i === 0 || i === 3 ? 7 : 9},0,1.8) blend=0`).join('\n')}
      a limb (t0,-1,-3,-3,5.4) (t0,4.4) (t1,3.6) (t1,4,6,1,2) blend=2
      c ball (t1,4.8,7,1,1.8) blend=0
      g limb (hip,-4,-14,8,1.2) (hip,4,-16,8,1.2) (hip,6,-16,0,1.2) (hip,4,-16,-8,1.2) (hip,-4,-14,-8,1.2) blend=0`,
    anims: GO(`wave [hip] amp=(4,0,4) move=(0,2,0)\n  wave [f0,f1,f2,f3] amp=(9,0,0) lag=0.12\n  wave [g0,g1,g2,g3] amp=(8,0,0) lag=0.12`, `wave [hip] amp=(6,0,5) move=(0,2,0)\n  wave [f0,f1,f2,f3] amp=(12,0,0) lag=0.12`, { cock: 'hip=26 hip.move=(-8,5,0) f0=20 f1=20 f2=20 f3=20', hit: 'hip=-50 hip.move=(12,-6,0) f0=-30 f1=-30 f2=-30 f3=-30 g0=-30 g1=-30 g2=-30 g3=-30' }) }),
];
