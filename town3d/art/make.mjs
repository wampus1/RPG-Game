// Makes the 3D town's models out of what's in this folder, with ArtSystem
// (0.53 or later; say where with ARTSYSTEM=).
//   node town3d/art/make.mjs people            one sheet of them
//   node town3d/art/make.mjs people:guard      just that one
//   LOOK=dir      also a picture of each (sprite, front, side, behind)
//   DRY=1         only the picture
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const AS = process.env.ARTSYSTEM || path.join(HERE, '../../../ArtSystem');
const at = (p) => import(pathToFileURL(path.join(AS, 'dist/src', p)));
const { Session } = await at('session.js');
const { view } = await at('render/views.js');
const { bundle } = await at('render/targets.js');
const { stillPose } = await at('core/sculpt.js');
const OUT = path.join(HERE, '../models');
fs.mkdirSync(OUT, { recursive: true });

export function build(c) {
  const s = new Session();
  const mats = Object.entries(c.mats).map(([k, v]) => `${k}=${v}`).join(' ');
  const [w, h] = c.size;
  const r = s.apply([`canvas pixel ${w}x${h}`, `sculpt ${c.name} size=${w}x${h} yaw=${c.yaw ?? 40} pitch=${c.pitch ?? 8} shadow=none ${c.opt || ''} ${mats}`, c.text, 'end',
    ...(c.anims ? [c.anims.replace(/NAME/g, c.name)] : [])].join('\n'), {});
  if (r.failed) throw new Error(`${c.name}\n${r.text}`);
  if (c.keys) { // a creature of the game's: its poses come as data
    const node = [...s.doc.nodes.values()].find((q) => q.props?.sculpt), poses = {}, v3 = (v) => (typeof v === 'number' ? [v] : `${v}`.replace(/[()]/g, '').split(',').map(Number));
    for (const [g, A] of Object.entries(c.keys)) {
      const lines = A.keys.map(([fr, words, ease], i) => {
        const p = stillPose();
        for (const [k, v] of Object.entries(words)) { const [j, what = 'rot'] = k.split('.'); if (what !== 'scale') p[what][j] = [...v3(v), 0, 0].slice(0, 3); }
        poses[`${g}${i}`] = p;
        return `  ${fr} ${g}${i}${ease ? ` ease=${ease}` : ''}`;
      });
      node.props.poses = JSON.stringify(poses);
      const q = s.apply([`anim ${c.name} ${g} frames=${A.n} fps=12${A.once ? ' mode=once' : ''}`, ...lines, ...(A.rules || []).map((l) => `  ${l}`), 'end'].join('\n'), {});
      if (q.failed) console.log(`${c.name} ${g}: ${q.text.slice(0, 200)}`);
    }
  }
  return { s, said: r.text };
}
const want = process.argv.slice(2);
for (const w of want) {
  const [sheet, ...only] = w.split(/[:,]/);
  const mod = await import(`./${sheet}.mjs`);
  for (const c of Object.values(mod).flat().filter((q) => q && q.name && q.text)) {
    if (only.length && !only.includes(c.name)) continue;
    const t0 = Date.now();
    try {
      const { s, said } = build(c);
      if (process.env.SAY) console.log(said);
      if (process.env.LOOK) {
        const v = view(s.doc, { kind: process.env.KIND || 'pixels', node: c.name, budget: +(process.env.BUDGET || 2600), ...(process.env.ANIM ? { anim: process.env.ANIM } : {}) });
        fs.writeFileSync(path.join(process.env.LOOK, `${c.name}.png`), v.png);
        const lost = v.note.split(/LOST ON|Counted/)[1];
        if (lost) console.log(`  lost: ${lost.slice(0, 700)}`);
      }
      if (!process.env.DRY) {
        const got = bundle(s.doc, { target: 'glb', dir: OUT, name: c.name, ink: true, ...(c.height ? { height: c.height } : {}), ...(c.density ? { density: c.density } : {}), ...(c.texel ? { texel: c.texel } : {}), ...(c.tris ? { tris: c.tris } : {}), ...(c.split ? { split: true } : {}) });
        console.log(got.text.split('\n').filter((l) => !/^(wrote|ink shader)/.test(l)).join('\n'));
      }
      console.log(`${c.name} ${Date.now() - t0} ms`);
    } catch (e) { console.log(`FAILED ${e.message.slice(0, 1500)}`); }
  }
}
// What solid things and flames need at the page goes to its other scripts.
for (const f of ['artsystem-solid.js', 'artsystem-fire.js']) if (fs.existsSync(path.join(OUT, f))) fs.renameSync(path.join(OUT, f), path.join(HERE, '../vendor', f));
