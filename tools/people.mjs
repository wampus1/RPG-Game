// (Round 158) Draws the pieces people are put together from (art/rig/people.mjs)
// into src/render/art/people_parts.js, with ArtSystem: see tools/art.mjs.
//   node tools/people.mjs             all of them
//   ART_CACHE=dir                     where what's drawn is kept
// For each piece, each way round and each pose, two pictures: what each
// pixel is made of and how lit (`ink`), and how near it is (`deep`), so the
// game can lay any over any and have the nearer cover the farther.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { packed, bitsFor } from '../src/render/pixcode.js';
import { BUILDS, POSES, PIECES, joints } from '../art/rig/people.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..');
const AS = [process.env.ARTSYSTEM, path.join(ROOT, '..', 'ArtSystem'), path.join(ROOT, '..', 'wampus1', 'artsystem')].find((d) => d && fs.existsSync(path.join(d, 'dist/src/session.js')));
if (!AS) throw new Error('Where is ArtSystem? See tools/art.mjs.');
const { Session } = await import(pathToFileURL(path.join(AS, 'dist/src/session.js')));
const { readSculpt, renderSculpt, stillPose, solveJoints } = await import(pathToFileURL(path.join(AS, 'dist/src/core/sculpt.js')));

// The picture each is drawn on: W by H, their middle at MX, the ground
// under row GY.
export const W = 28;
export const H = 44;
export const MX = 14;
export const GY = 42;
const VIEWS = [90, 0, -90]; // front, side, back
const v3 = (v) => (typeof v === 'number' ? [v, 0, 0] : v.replace(/[()]/g, '').split(',').map(Number));
const n1 = (v) => Math.round(v * 100) / 100;
// (ArtSystem draws anyone whose head's under thirteen pixels another way:
// broad light, tones in whole patches, mitts for hands and flat soles. A
// piece without a head in it is drawn so too, by one far under the ground.
// It's modelled at twice the size, as that asks.)
const X2 = 2;
const HEAD_BY = 1.14; // (what's worn on the head is said for a smaller one)
// Said for the grown body, made for one `k` its size: every number about a
// joint, and every length.
const sized = (text, k) => (k === 1 ? text : text.replace(/\((\w+),([^)]*)\)/g, (_, j, v) => `(${j},${v.split(',').map((q) => n1(+q * k)).join(',')})`).replace(/\b(len|blend|skirt|lift)=([\d.]+)/g, (_, w, v) => `${w}=${n1(+v * k)}`));

// (`stride`: how much of the others' step it takes.)
function posed(name, stride = 1) {
  const p = stillPose();
  for (const [k, v] of Object.entries(POSES[name])) {
    const [j, what = 'rot'] = k.split('.');
    p[what][j] = v3(name.startsWith('walk') && /^(th|kn)_/.test(j) ? v * stride : v).map((q) => (what === 'move' ? q * X2 : q));
  }
  return p;
}
function modelOf(art, build, yaw, letters) {
  const text = `canvas ${W}x${H}\nsculpt t size=${W}x${H} yaw=${yaw} pitch=0 scale=${1 / X2} ${letters.map((c, i) => `${c}=#${(0x404040 + i * 0x0a0b0c).toString(16)}`).join(' ')} u=~-1\n${joints(BUILDS[build], X2).map((j) => `joint ${j}`).join('\n')}\njoint away (0,-900,0) parent=root\npart p\nm head (away,8)\n${art}\nend`;
  const s = new Session();
  const r = s.apply(text);
  if (r.failed) throw new Error(r.text.slice(0, 1500));
  const m = readSculpt([...s.doc.nodes.values()].find((n) => n.props?.sculpt).props);
  m.ox = MX;
  m.oy = GY;
  delete m.levels;
  return m;
}
const lettersOf = (P) => [...new Set(['m', P.art, P.front || ''].join('\n').split('\n').flatMap((l) => {
  const t = l.trim();
  return [t[0], ...[...t.matchAll(/\b(?:hem|hips|neck|belt|collar|sleeve|glove|boot|cuff)=(\w)\b/g)].map((q) => q[1])];
}).filter((c) => c && c !== '.' && c !== 'u' && /[a-z]/.test(c)))];

export function draw(name) {
  const P = PIECES[name];
  const letters = lettersOf(P);
  const kept = letters.filter((c) => c !== 'm');
  const metal = P.metal || '';
  const info = (l) => ({ n: 7, base: 3, finish: l === 's' ? 'skin' : metal.includes(l) ? 'metal' : 'matte', fixed: false, group: l });
  const out = { letters: kept, builds: {} };
  for (const build of P.at === 'head' ? ['man'] : Object.keys(BUILDS)) {
    const frames = [];
    for (const yaw of VIEWS) {
      const m = modelOf(sized(yaw === 0 ? P.art : P.front || P.art, (P.at === 'head' ? HEAD_BY : BUILDS[build].k) * X2), build, yaw, letters);
      for (const pose of P.at === 'head' ? ['idle'] : Object.keys(POSES)) {
        const r = renderSculpt(m, posed(pose, P.stride), 'top_left', info);
        const ink = new Uint8Array(W * H);
        const deep = new Uint8Array(W * H);
        r.rows.join('').split('').forEach((c, i) => {
          const k = kept.indexOf(c);
          if (k < 0) return;
          ink[i] = 1 + k * 5 + Math.max(0, Math.min(4, (+r.tones[i] || 0) - 1));
          deep[i] = Math.max(1, Math.min(31, 16 + Math.round(r.depth[i] / X2)));
        });
        frames.push([ink, deep]);
      }
    }
    out.builds[build] = frames;
  }
  return out;
}
// (Where the head is, the hands are, in each pose: [across, down] from the
// picture's corner, and how near.)
export function places() {
  const s = {};
  for (const build of Object.keys(BUILDS)) {
    s[build] = {};
    for (const [vi, yaw] of VIEWS.entries()) {
      const m = modelOf('s ball (head,4)', build, yaw, ['m', 's']);
      s[build][vi] = Object.keys(POSES).map((q) => {
        const at = solveJoints(m, posed(q)).at;
        const flat = (j) => {
          const [x, y, z] = at.get(j).p.map((q) => q / X2);
          return yaw === 0 ? [-x, y, z] : yaw > 0 ? [z, y, x] : [-z, y, -x];
        };
        return ['head', 'neck', 'ha_l', 'ha_r', 'hip'].map((j) => {
          const [x, y, d] = flat(j);
          return [Math.round(MX + x), Math.round(GY - y), Math.round(d)];
        });
      });
    }
  }
  return s;
}

const STORE = process.env.ART_CACHE || path.join(os.tmpdir(), 'tessera-art');
const MADE_BY = createHash('sha1').update(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8') + JSON.stringify([BUILDS, POSES]) + JSON.parse(fs.readFileSync(path.join(AS, 'package.json'), 'utf8')).version).digest('hex');
function kept(name) {
  const f = path.join(STORE, `piece-${name}-${createHash('sha1').update(MADE_BY + JSON.stringify(PIECES[name])).digest('hex').slice(0, 16)}.json`);
  if (!fs.existsSync(f)) {
    fs.mkdirSync(STORE, { recursive: true });
    const d = draw(name);
    fs.writeFileSync(f, JSON.stringify({ letters: d.letters, builds: Object.fromEntries(Object.entries(d.builds).map(([k, l]) => [k, l.map((q) => q.map((p) => Buffer.from(p).toString('base64')))])) }));
  }
  const d = JSON.parse(fs.readFileSync(f, 'utf8'));
  return { letters: d.letters, builds: Object.fromEntries(Object.entries(d.builds).map(([k, l]) => [k, l.map((q) => q.map((p) => new Uint8Array(Buffer.from(p, 'base64'))))])) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const only = process.env.ONLY?.split(',');
  const text = [];
  for (const [name, P] of Object.entries(PIECES)) {
    if (only && !only.includes(name)) continue;
    let d;
    try {
      d = kept(name);
    } catch (e) {
      console.log(`${name}: ${e.message}`);
      process.exitCode = 1;
      continue;
    }
    const builds = {};
    for (const [b, frames] of Object.entries(d.builds)) {
      // (The window all its pictures fit in.)
      const w = [W, H, -1, -1];
      for (const [ink] of frames) ink.forEach((v, i) => {
        if (!v) return;
        w[0] = Math.min(w[0], i % W);
        w[1] = Math.min(w[1], (i / W) | 0);
        w[2] = Math.max(w[2], i % W);
        w[3] = Math.max(w[3], (i / W) | 0);
      });
      if (w[2] < 0) throw new Error(`${name}: nothing of it`);
      if (w[0] === 0 || w[2] === W - 1 || w[1] === 0) console.log(`${name} ${b}: to its picture's edge (${w})`);
      const cw = w[2] - w[0] + 1;
      const ch = w[3] - w[1] + 1;
      const cut = (q) => {
        const o = new Uint8Array(cw * ch * frames.length);
        frames.forEach((f, n) => {
          for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) o[(n * ch + y) * cw + x] = f[q][(y + w[1]) * W + x + w[0]];
        });
        return Buffer.from(packed(o, cw, bitsFor(q ? 32 : d.letters.length * 5 + 1))).toString('base64');
      };
      builds[b] = [w[0], w[1], cw, ch, cut(0), cut(1)];
    }
    const extra = [['col', P.col], ['hat', P.hat], ['brim', P.brim && Math.round(P.brim * HEAD_BY) + 1]].filter(([, v]) => v !== undefined).map(([k, v]) => `, ${k}: ${JSON.stringify(v).replace(/"/g, "'")}`).join('');
    text.push(`  ${name}: { letters: '${d.letters.join('')}'${extra}${Object.entries(builds).map(([b, q]) => `, ${b}: ${JSON.stringify(q).replace(/"/g, "'")}`).join('')} },`);
  }
  if (!only) {
    const file = path.join(ROOT, 'src/render/art/people_parts.js');
    fs.writeFileSync(file, `// What people are put together from: drawn by ArtSystem from art/rig/people.mjs\n// (see tools/people.mjs). Not to be changed by hand.\nexport const PEOPLE_ART = { w: ${W}, h: ${H}, mx: ${MX}, gy: ${GY}, poses: ${JSON.stringify(Object.keys(POSES)).replace(/"/g, "'")} };\n// Where the head, neck, hands and hip are, each way round, in each pose.\nexport const PLACES = ${JSON.stringify(places()).replace(/"/g, "'")};\nexport const PIECES = {\n${text.join('\n')}\n};\n`);
    console.log(`people_parts.js: ${text.length} pieces, ${Math.round(fs.statSync(file).size / 1024)} KB`);
  }
}
