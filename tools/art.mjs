// (Round 158) Draws what's in art/ into src/render/art/, with ArtSystem
// (https://github.com/wampus1/ArtSystem, cloned and built somewhere: say
// where with ARTSYSTEM=, or it looks beside this folder).
//   node tools/art.mjs            all of it
//   node tools/art.mjs beasts     one sheet
//   PREVIEW=dir                   also a picture of each sheet to look at
// The game doesn't need ArtSystem, or this: only what it writes.
import fs from 'node:fs';
import zlib from 'node:zlib';
import os from 'node:os';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { materials, drawnOn } from './paint.mjs';
import { packed, bitsFor } from '../src/render/pixcode.js';
import { legsAt } from '../art/rig/legs.mjs';
import { lay, TIMES } from '../art/kit.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..');
const AS = [process.env.ARTSYSTEM, path.join(ROOT, '..', 'ArtSystem'), path.join(ROOT, '..', 'wampus1', 'artsystem')].find((d) => d && fs.existsSync(path.join(d, 'dist/src/session.js')));
if (!AS) throw new Error('Where is ArtSystem? Clone it, `npm install && npm run build` in it, and set ARTSYSTEM= to its folder.');
const { Session } = await import(pathToFileURL(path.join(AS, 'dist/src/session.js')));
const { readSculpt, solveJoints, stillPose, sculptAt } = await import(pathToFileURL(path.join(AS, 'dist/src/core/sculpt.js')));
const { sculptProps, prepare } = await import(pathToFileURL(path.join(AS, 'dist/src/core/sculptnode.js')));
const { setFx, followJoints, breathe, fxNodes } = await import(pathToFileURL(path.join(AS, 'dist/src/core/fxnode.js')));
const { render } = await import(pathToFileURL(path.join(AS, 'dist/src/core/render.js')));
const png = await import(pathToFileURL(path.join(AS, 'dist/src/render/png.js')));
export const OUT = '#1c1622';
const AB = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789$%&*+-/<=>?@^~';

// A colour's ramp, dark to light, as the rest of Tessera's are: its shadows
// a little toward violet, its lights a little toward gold, neither ever
// brighter in hue than the thing itself.
const STEPS = [[0.5, 0.2], [0.75, 0.1], [1, 0], [1.13, 0.1], [1.24, 0.22]];
function rampOf(col) {
  const c = [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16));
  return STEPS.map(([f, k], i) => {
    const to = i < 2 ? [44, 34, 82] : [255, 242, 206];
    return `#${c.map((v, j) => Math.max(0, Math.min(255, Math.round(Math.min(255, v * f) * (1 - k) + to[j] * k))).toString(16).padStart(2, '0')).join('')}`;
  });
}
// A stuff's colour, and what else is said of it.
function stuff(spec) {
  const [, col, rest] = /^(#[0-9a-f]{6})(.*)$/i.exec(spec);
  const at = /@(\d+)/.exec(rest);
  return { col, fixed: rest.includes('!'), alpha: at ? +at[1] : 0, rest: rest.replace(/!|@\d+/g, '') };
}

// `sculpt`: a figure built in space (see `sculpted` below), its stuffs said
// one by one.
function script(size, mats, body, verb, outline, extra = '', after = []) {
  const lines = [`canvas pixel ${[size].flat()[0]}x${[size].flat().at(-1)}`, 'spec subject="creature" light=top_left', `palette color out ${OUT}`];
  const names = new Map();
  const legend = [];
  for (const [ch, spec] of Object.entries(mats)) {
    const s = stuff(spec);
    if (s.fixed || s.alpha) legend.push(`${ch}=${s.col}!`);
    else {
      if (!names.has(s.col)) {
        names.set(s.col, `r${names.size}q`);
        lines.push(`palette ramp ${names.get(s.col)} ${rampOf(s.col).join(' ')}`);
      }
      legend.push(`${ch}=${names.get(s.col)}${s.rest}`);
    }
  }
  lines.push(`${verb} fig ${extra} outline=${outline} ${verb === 'sculpt' ? legend.join(' ') : `legend=[${legend.join(', ')}]`}`, ...body, 'end', ...after);
  return lines.join('\n');
}

function paint(size, text, what, verb = false) {
  const s = new Session();
  const r = s.apply(text, {});
  if (r.failed) throw new Error(`${what}\n${r.text}`);
  const img = png.decodePNG(s.exportPNG(1));
  if (verb) {
    // (Where a figure's own (0,0) lies on its picture.)
    const m = JSON.parse([...s.doc.nodes.values()].find((n) => n.props?.sculpt).props.sculpt);
    img.at = [m.ox, m.oy];
  }
  return { at: img.at, w: img.width ?? img.w, h: img.height ?? img.h, d: img.data ?? img.rgba ?? img.pixels };
}

// A great thing, built in space out of limbs, balls and boxes on joints
// (ArtSystem's `sculpt`), and seen dead level: from its left side, or
// (`view: 'front'`, `'back'`) straight on. Never from above or at a slant.
const VIEW = { side: 0, front: 90, back: -90 };
function sculpted(c, mats, pose) {
  const body = c.sculpt.trim().split('\n').map((l) => l.trim()).filter(Boolean);
  const turn = Object.entries(pose.turn || {}).map(([k, v]) => `${k}=${v}`).join(' ');
  return paint(c.size, script(c.size, mats, body, 'sculpt', c.outline || 'out', `size=${c.size}x${c.size} yaw=${VIEW[c.view || 'side']} pitch=0 shadow=none`, turn ? [`pose fig p ${turn}`] : []), c.name);
}

// ---------------------------------------------------------------- masters
// A master (`rig`): one figure on a skeleton, posed for each frame of each
// thing it does (`anims`: each pose as ArtSystem writes it, or as a list of
// joints), and every frame lit whole. `mats`: see tools/paint.mjs. `marks`: joints
// whose places the game wants (`[joint, x, y]`, moved off by that much).
const ROOM = 224;
// (How big a master is to how it's written: `scale` its own.)
const SCALE = 1.4;
const VIEW_YAW = { side: 0, front: 90, back: -90 };
const models = new Map();
function modelOf(c, mats) {
  const key = c.name + JSON.stringify(mats);
  if (models.has(key)) return models.get(key);
  const { out, over } = materials(mats);
  const m = Object.entries(out).map(([k, v]) => `${k}=${v}`).join(' ');
  const text = [`canvas pixel ${ROOM}x${ROOM}`, `sculpt fig size=${ROOM}x${ROOM} yaw=${VIEW_YAW[c.view || 'side']} pitch=0 scale=${c.scale || SCALE} ${m}`,
    ...c.model.trim().split('\n').map((l) => l.trim()).filter(Boolean), 'end', ...(c.fx || [])].join('\n');
  const s = new Session();
  const r = s.apply(text, {});
  if (r.failed) throw new Error(`${c.name}:\n${r.text.split('\n').filter((l) => !/^(ramp|color)/.test(l)).join('\n')}`);
  // (REVIEW=1: what ArtSystem finds unfinished about it.)
  if (process.env.REVIEW) console.log(`${c.name}:\n${(r.advice || []).map((q) => `  - ${q.text || q}`).join('\n') || r.text.slice(-1500)}`);
  const node = [...s.doc.nodes.values()].find((n) => n.props?.sculpt);
  const model = readSculpt(node.props);
  const got = { s, model, over, rest: solveJoints(model, stillPose()).at };
  models.set(key, got);
  return got;
}
// What it does (`anims`), each { n frames, once, keys, rules, feet }: `keys`
// [frame, pose, ease], a pose in ArtSystem's words; `rules` its motion rules
// (help motion: springs, waves, delays); `feet` where each foot is in each
// frame. ArtSystem works out the body from them, art/rig/legs.mjs the legs.
const EASE = (e) => (e ? ` ease=${e}` : '');
function moves(c, mats, g) {
  const M = modelOf(c, mats);
  M.anims ||= {};
  if (M.anims[g]) return M.anims[g];
  const A = c.anims[g];
  const node = [...M.s.doc.nodes.values()].find((n) => n.props?.sculpt);
  // (Its key poses put in as they are: said as `pose` lines, each would be
  // drawn whole as it's said.)
  const poses = node.props.poses ? JSON.parse(node.props.poses) : {};
  const v3 = (v) => (typeof v === 'number' ? [v, 0, 0] : `${v}`.replace(/[()]/g, '').split(',').map(Number));
  const keys = A.keys.map(([f, words, ease], i) => {
    const p = stillPose();
    for (const [k, v] of Object.entries(words)) {
      const [j, what = 'rot'] = k.split('.');
      if (what === 'scale') continue;
      if (!M.model.joints.some((q) => q.name === j)) throw new Error(`${c.name} ${g}: no joint ${j}`);
      p[what][j] = [...v3(v), 0, 0].slice(0, 3);
    }
    poses[`${g}${i}`] = p;
    return `  ${f} ${g}${i}${EASE(ease)}`;
  });
  node.props.poses = JSON.stringify(poses);
  const r = M.s.apply([`anim fig ${g} frames=${A.n} fps=12${A.once ? ' mode=once' : ''}`, ...keys, ...(A.rules || []).map((l) => `  ${l}`), 'end'].join('\n'), {});
  if (r.failed) throw new Error(`${c.name} ${g}:\n${r.text}`);
  if (process.env.REVIEW > 1) console.log(`${c.name} ${g}: ${(r.advice || []).map((q) => q.text || q).join('\n  ')}`);
  return (M.anims[g] = JSON.parse([...M.s.doc.nodes.values()].find((n) => n.props?.sculpt).props.anims)[g]);
}
// How swollen each joint is in frame `f` (`joint.scale` in a pose, 1 where
// it isn't said): ArtSystem has it for a pose, but not from key to key.
function swell(A, f, now) {
  const said = new Set(A.keys.flatMap(([, w]) => Object.keys(w).filter((k) => k.endsWith('.scale'))));
  if (!said.size) return;
  const v3 = (v) => (v === undefined ? [1, 1, 1] : typeof v === 'number' ? [v, v, v] : `${v}`.replace(/[()]/g, '').split(',').map(Number));
  const i = Math.max(0, A.keys.findLastIndex(([at]) => at <= f));
  const a = A.keys[i];
  const b = A.keys[i + 1] || a;
  const t = b === a ? 0 : (f - a[0]) / (b[0] - a[0]);
  const q = t * t * (3 - 2 * t);
  for (const k of said) {
    const j = k.slice(0, -6);
    const was = now.size?.[j] || [1, 1, 1];
    const [u, v] = [v3(a[1][k]), v3(b[1][k])];
    (now.size ??= {})[j] = was.map((z, n) => z * (u[n] + (v[n] - u[n]) * q));
  }
}
// How it's posed in frame `f` of `g`.
function poseIn(c, mats, g, f) {
  const { model, rest } = modelOf(c, mats);
  const now = structuredClone(sculptAt(model, moves(c, mats, g), f));
  swell(c.anims[g], f, now);
  let at = solveJoints(model, now).at;
  const feet = c.anims[g].feet?.[f];
  if (feet) {
    for (const [n, p] of Object.entries(legsAt(c.legs, feet, (q) => at.get(q).p))) now.move[n] = p.map((v, i) => v - rest.get(n).p[i]);
    at = solveJoints(model, now).at;
  }
  return { now, at };
}
// That frame: drawn, coloured and edged by ArtSystem, all of it.
function rigFrame(c, mats, g, f) {
  const yaw = VIEW_YAW[c.view || 'side'];
  const { s, over } = modelOf(c, mats);
  const anim = moves(c, mats, g);
  const { now, at } = poseIn(c, mats, g, f);
  const doc = s.doc.clone();
  const node = [...doc.nodes.values()].find((n) => n.props?.sculpt);
  node.props = sculptProps(doc, node.props, now, readSculpt(node.props)).props;
  // (What burns on it, once round in every run of frames.)
  const fx = fxNodes(doc);
  const times = new Map();
  for (const n of fx) {
    const t = f / anim.frames;
    setFx(doc.nodes.get(n.id), t, 0, 1);
    times.set(n.name, [t, 1]);
  }
  followJoints(doc);
  if (fx.length) breathe(doc, times);
  doc.touch();
  const px = render(doc).canvas.data;
  const lut = doc.palette.lut();
  const raw = new Uint8Array(ROOM * ROOM * 4);
  px.forEach((v, i) => {
    if (v) raw.set([lut[v * 4], lut[v * 4 + 1], lut[v * 4 + 2], 255], i * 4);
  });
  const d = drawnOn(raw, ROOM, ROOM, over);
  const S = c.scale || SCALE;
  const m = JSON.parse(node.props.sculpt);
  const flat = (q) => (yaw === 0 ? [-q[0], -q[1]] : [yaw > 0 ? q[2] : -q[2], -q[1]]);
  const marks = Object.fromEntries(Object.entries(c.marks || {}).map(([k, [j, dx = 0, dy = 0]]) => {
    const [x, y] = flat(at.get(j).p);
    return [k, [Math.round((x - dx) * S), Math.round((y - dy) * S)]];
  }));
  // (`soil`: what's under the ground of it isn't seen.)
  if (c.soil) d.fill(0, (m.oy + 1) * ROOM * 4);
  return { w: ROOM, h: ROOM, d, ox: m.ox, oy: m.oy, marks };
}
// (Drawn once for each way a master's written, and kept: ART_CACHE.)
const STORE = process.env.ART_CACHE || path.join(os.tmpdir(), 'tessera-art');
const MADE_BY = createHash('sha1').update(['art.mjs', 'paint.mjs', '../art/rig/legs.mjs'].map((f) => fs.readFileSync(path.join(HERE, f), 'utf8')).join('') + JSON.parse(fs.readFileSync(path.join(AS, 'package.json'), 'utf8')).version).digest('hex');
export const storeOf = (c) => path.join(STORE, `${c.name}-${createHash('sha1').update(MADE_BY + JSON.stringify(c)).digest('hex').slice(0, 16)}.json`);
function kept(c) {
  const f = storeOf(c);
  if (!fs.existsSync(f)) {
    fs.mkdirSync(STORE, { recursive: true });
    const m = rigged(c);
    fs.writeFileSync(f, JSON.stringify({ text: m.text, view: m.view.map((p) => ({ ...p, d: zlib.deflateRawSync(p.d).toString('base64') })) }));
  }
  const m = JSON.parse(fs.readFileSync(f, 'utf8'));
  return { text: m.text, view: m.view.map((p) => ({ ...p, d: new Uint8Array(zlib.inflateRawSync(Buffer.from(p.d, 'base64'))) })) };
}
// ([what, which frame, the first of it?] for all of them; c.few: only those.)
const framesOf = (c) => Object.entries(c.anims).flatMap(([g, A]) => (c.few ? c.few[g] || [] : Array.from({ length: A.n }, (_, f) => f)).map((f, i) => [g, f, i === 0]));
function rigged(c) {
  const groups = {};
  const imgs = [];
  // (All its frames cast at once, on every core there is.)
  const all = framesOf(c);
  // (`dress`: other stuff it's made of in one of the things it does.)
  const made = (g) => (c.dress?.[g] ? { ...c.mats, ...c.dress[g] } : c.mats);
  for (const [g] of all) moves(c, made(g), g);
  const M = modelOf(c, c.mats);
  const fig = [...M.s.doc.nodes.values()].find((n) => n.props?.sculpt);
  prepare(M.s.doc, all.map(([g, f]) => ({ props: fig.props, model: readSculpt(fig.props), pose: poseIn(c, c.mats, g, f).now })));
  for (const [g, f, first] of framesOf(c)) {
    if (first) groups[g] = [imgs.length, 0];
    groups[g][1]++;
    imgs.push(rigFrame(c, made(g), g, f));
  }
  fewer(imgs, c.colours || 63);
  // The window all of them fit in; and theirs on the square the game keeps
  // (its feet's middle, x = `cx`, halfway along, two up from the bottom).
  const b = [ROOM, ROOM, 0, 0];
  for (const p of imgs) for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (p.d[(y * p.w + x) * 4 + 3]) {
    b[0] = Math.min(b[0], x);
    b[1] = Math.min(b[1], y);
    b[2] = Math.max(b[2], x);
    b[3] = Math.max(b[3], y);
  }
  if (b[0] < 1 || b[1] < 1 || b[2] > ROOM - 2) console.log(`${c.name}: runs off its picture (${b})`);
  const w = b[2] - b[0] + 1;
  const h = b[3] - b[1] + 1;
  const cx = Math.round((c.cx || 0) * (c.scale || SCALE));
  const { ox, oy } = imgs[0];
  const X = b[0] - (ox - cx);
  // (Its soles on the ground line, and not through it.)
  const sink = Math.max(0, b[3] - oy - 1);
  const Y = b[1] - oy - sink;
  const reach = Math.max(-X, X + w, (-Y + 2) / 2);
  const size = c.size || (c.mob ? [16, 20, 24, 28, 32, 36, 40, 44, 48, 56, 64, 80] : [96, 128, 160, 192, 224, 256]).find((q) => reach <= q / 2 - 1);
  if (!size) throw new Error(`${c.name}: too big (${reach})`);
  const pal = [null];
  const seen = new Map();
  const bytes = new Uint8Array(w * h * imgs.length);
  imgs.forEach((p, n) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = ((y + b[1]) * p.w + x + b[0]) * 4;
      if (!p.d[i + 3]) continue;
      const k = `#${[0, 1, 2].map((q) => p.d[i + q].toString(16).padStart(2, '0')).join('')}`;
      if (!seen.has(k)) {
        seen.set(k, pal.length);
        pal.push(k);
      }
      bytes[(n * h + y) * w + x] = seen.get(k);
    }
  });
  // (The same figure in other colours, for a state of its: every pixel of
  // every frame, so the colours can be matched one to one.)
  const looks = {};
  for (const [k, m] of Object.entries(c.looks || {})) {
    const to = new Array(pal.length).fill(null);
    let n = 0;
    for (const [g, f] of framesOf(c)) {
      const q = rigFrame(c, { ...c.mats, ...m }, g, f);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const v = bytes[(n * h + y) * w + x];
        const i = ((y + b[1]) * q.w + x + b[0]) * 4;
        if (v && !to[v]) to[v] = `#${[0, 1, 2].map((z) => q.d[i + z].toString(16).padStart(2, '0')).join('')}`;
      }
      n++;
    }
    looks[k] = to;
  }
  // (Runs of frames that are one thing to the game: a wind-up and its blow.)
  for (const [k, [a, z]] of Object.entries(c.join || {})) if (groups[a] && groups[z]) {
    groups[k] = [groups[a][0], groups[a][1] + groups[z][1]];
    delete groups[a];
    delete groups[z];
  }
  for (const [k, t] of Object.entries(c.times || {})) if (groups[k]) groups[k][2] = t;
  const marks = {};
  for (const k of Object.keys(c.marks || {})) marks[k] = imgs.map((p) => [p.marks[k][0] + cx, p.marks[k][1] - sink]);
  const j = (v) => JSON.stringify(v).replace(/"([a-zA-Z_]\w*)":/g, '$1:').replace(/"/g, "'").replace(/([,:])(?=\S)/g, '$1 ');
  const data = Buffer.from(packed(bytes, w, bitsFor(pal.length))).toString('base64');
  const text = `  // ${c.about}\n  ${c.name}: {\n    size: ${size}, w: ${w}, h: ${h}, x: ${size / 2 + X}, y: ${size - 2 + Y}, n: ${imgs.length},${c.alpha ? ` alpha: ${c.alpha},` : ''}${c.span ? ` span: ${c.span},` : ''}\n    groups: ${j(groups)},${c.mob ? '' : `\n    marks: ${j(marks)},`}${c.drop ? `\n    drop: ${j(c.drop)},` : ''}\n    pal: ${j(pal)},${c.looks ? `\n    looks: ${j(looks)},` : ''}\n    data: '${data}',\n  },`;
  return { text, view: imgs.map((p) => crop(p, b[0], b[1], w, h)) };
}
// No more than `most` colours in all its frames: the pairs that differ least,
// for how little there is of them, made one.
function fewer(imgs, most) {
  const n = new Map();
  for (const { d } of imgs) for (let i = 0; i < d.length; i += 4) if (d[i + 3]) {
    const k = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
    n.set(k, (n.get(k) || 0) + 1);
  }
  const L = [...n].map(([k, c]) => ({ k, c, v: [k >> 16, (k >> 8) & 255, k & 255], into: null }));
  const cost = (a, b) => (2 * (a.v[0] - b.v[0]) ** 2 + 4 * (a.v[1] - b.v[1]) ** 2 + 3 * (a.v[2] - b.v[2]) ** 2) * Math.sqrt(Math.min(a.c, b.c));
  let live = [...L];
  while (live.length > most) {
    let best = [Infinity];
    for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
      const q = cost(live[i], live[j]);
      if (q < best[0]) best = [q, live[i], live[j]];
    }
    const [a, b] = best[1].c < best[2].c ? [best[1], best[2]] : [best[2], best[1]];
    a.into = b;
    b.c += a.c;
    live = live.filter((q) => q !== a);
  }
  const to = new Map(L.map((q) => {
    let r = q;
    while (r.into) r = r.into;
    return [q.k, r.v];
  }));
  for (const { d } of imgs) for (let i = 0; i < d.length; i += 4) if (d[i + 3]) d.set(to.get((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]), i);
}
function crop(p, x0, y0, w, h) {
  const d = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) d.set(p.d.subarray(((y + y0) * p.w + x0) * 4, ((y + y0) * p.w + x0 + w) * 4), y * w * 4);
  return { w, h, d };
}

// One frame, lit, with what's see-through in it put in as it is.
function frameOf(c, mats, pose) {
  if (c.sculpt) return sculpted(c, mats, pose);
  const map = lay(c, pose);
  const W = c.w || c.size;
  const H = c.h || c.size;
  const clear = {};
  for (const [ch, spec] of Object.entries(mats)) {
    const s = stuff(spec);
    if (s.alpha) clear[ch] = [parseInt(s.col.slice(1, 3), 16), parseInt(s.col.slice(3, 5), 16), parseInt(s.col.slice(5, 7), 16), s.alpha];
  }
  const solid = map.map((r) => [...r].map((ch) => (clear[ch] ? '.' : ch)).join(''));
  const used = new Set(solid.join(''));
  const m2 = Object.fromEntries(Object.entries(mats).filter(([ch]) => used.has(ch)));
  let img = { w: W, h: H, d: new Uint8Array(W * H * 4) };
  if (Object.keys(m2).length) img = paint([W, H], script([W, H], m2, solid, 'sprite', c.outline || 'out', 'at=(0,0)'), c.name);
  map.forEach((r, y) => [...r].forEach((ch, x) => {
    if (clear[ch] && !img.d[(y * W + x) * 4 + 3]) img.d.set(clear[ch], (y * W + x) * 4);
  }));
  if (c.alpha) for (let i = 3; i < img.d.length; i += 4) if (img.d[i]) img.d[i] = Math.min(img.d[i], c.alpha);
  return img;
}

// Pictures to rows, sharing one palette; a frame's only the rows of it
// that differ from the first.
function pack(imgs) {
  const pal = new Map();
  const all = imgs.map((p) => {
    const rows = [];
    for (let y = 0; y < p.h; y++) {
      let r = '';
      for (let x = 0; x < p.w; x++) {
        const i = (y * p.w + x) * 4;
        if (!p.d[i + 3]) {
          r += '.';
          continue;
        }
        const h = `#${[0, 1, 2].map((k) => p.d[i + k].toString(16).padStart(2, '0')).join('')}`;
        const key = p.d[i + 3] === 255 ? h : `${h}@${p.d[i + 3]}`;
        if (!pal.has(key)) pal.set(key, AB[pal.size]);
        r += pal.get(key);
      }
      rows.push(r);
    }
    return rows;
  });
  if (pal.size > AB.length) throw new Error(`too many colours: ${pal.size}`);
  return { pal, base: all[0], frames: all.map((rows) => Object.fromEntries(rows.map((r, y) => [y, r]).filter(([y, r]) => r !== all[0][y]))) };
}
// (Another colouring that's the same picture is only its palette.)
const js = (def, of = null) => {
  const q = (s) => `'${s}'`;
  const pal = [...def.pal].map(([k, ch]) => {
    const [h, a] = k.split('@');
    return `${/[a-zA-Z]/.test(ch) ? ch : q(ch)}: ${a ? `['${h}', ${a}]` : q(h)}`;
  }).join(', ');
  if (of && JSON.stringify([of.base, of.frames]) === JSON.stringify([def.base, def.frames])) return `{ pal: { ${pal} } }`;
  const fr = def.frames.map((f) => `      { ${Object.entries(f).map(([y, r]) => `${y}: ${q(r)}`).join(', ')} },`.replace('{  }', '{}'));
  const all = `pal: { ${pal} },\n    rows: [\n${def.base.map((r) => `      ${q(r)},`).join('\n')}\n    ],\n    frames: [\n${fr.join('\n')}\n    ],`;
  return of ? `{\n    ${all}\n    }` : all;
};

export async function drawSheet(name) {
  const mod = await import(pathToFileURL(path.join(ROOT, 'art', `${name}.mjs`)));
  const out = [];
  const preview = [];
  const only = (process.env.ONLY || '').split(',').filter(Boolean);
  // (QUICK=1: four of its poses, to look at while a master's being made.)
  if (process.env.QUICK) {
    only.push(...(only.length ? [] : mod.default.map((c) => c.name)));
    for (const c of mod.default) if (c.rig) c.few = process.env.QUICK === 'all' ? null : process.env.QUICK.includes(':') ? Object.fromEntries(process.env.QUICK.split(';').map((q) => [q.split(':')[0], q.split(':')[1].split(',').map(Number)])) : { idle: [0], walk: [2], strike: [2], roar: [3] };
  }
  for (const c of mod.default) {
    if (only.length && !only.includes(c.name)) continue;
    if (c.rig) {
      const m = kept(c);
      out.push(m.text);
      preview.push(m.view);
      continue;
    }
    let n = 0;
    const groups = {};
    const poses = [];
    for (const [g, list] of Object.entries(c.poses)) {
      groups[g] = [n, list.length, (c.times && c.times[g]) || TIMES[g]];
      n += list.length;
      poses.push(...list);
    }
    const looks = [c.mats, ...(c.alts || []).map((a) => ({ ...c.mats, ...a }))];
    let drop = null;
    const defs = looks.map((m) => {
      const imgs = poses.map((p) => frameOf(c, m, p));
      // (Set down on the ground, as it first stands, unless it's `air`.)
      drop ??= c.air ? 0 : c.size - 1 - Math.floor(imgs[0].d.findLastIndex((v, i) => i % 4 === 3 && v) / 4 / c.size);
      if (drop) for (const p of imgs) p.d = Uint8Array.from({ length: p.d.length }, (_, i) => p.d[i - drop * c.size * 4] || 0);
      preview.push(imgs);
      return pack(imgs);
    });
    const [first, ...rest] = defs;
    const alts = rest.length ? `\n    alts: [${rest.map((d) => js(d, first)).join(', ')}],` : '';
    out.push(`  // ${c.about}\n  ${c.name}: {\n    ${c.w ? `w: ${c.w},\n    h: ${c.h}` : `size: ${c.size}`},\n    groups: ${JSON.stringify(groups).replace(/"(\w+)":/g, ' $1: ').replace(/}$/, ' }')},\n    ${js(first)}${alts}\n  },`);
  }
  // (ONLY=a,b: just those, to look at; nothing written.)
  if (only.length) return picture(path.join(process.env.PREVIEW, `${name}.png`), preview);
  const file = path.join(ROOT, 'src/render/art', `${mod.file}.js`);
  fs.writeFileSync(file, `// ${mod.about}\n// (Round 158) Drawn in art/${name}.mjs: change it there, and run\n// \`node tools/art.mjs ${name}\`, rather than here.\nexport const ${mod.key} = {\n${out.join('\n')}\n};\n`);
  if (process.env.PREVIEW) picture(path.join(process.env.PREVIEW, `${name}.png`), preview);
  console.log(`${name}: ${mod.default.length} drawn, ${(fs.statSync(file).size / 1024).toFixed(0)} KB`);
}

// A sheet to look at: a row to each, its frames across, on grass.
function picture(file, rows) {
  const S = +(process.env.SCALE || 4);
  const cell = Math.max(...rows.flat().flatMap((p) => [p.w, p.h])) + 2;
  const W = Math.max(...rows.map((r) => r.length)) * cell * S;
  const H = rows.length * cell * S;
  const d = new Uint8Array(W * H * 4);
  for (let i = 0; i < W * H; i++) d.set([92, 120, 72, 255], i * 4);
  rows.forEach((r, j) => r.forEach((p, n) => {
    for (let y = 0; y < p.h * S; y++) for (let x = 0; x < p.w * S; x++) {
      const q = (Math.floor(y / S) * p.w + Math.floor(x / S)) * 4;
      const a = p.d[q + 3] / 255;
      if (!a) continue;
      const o = ((j * cell * S + y) * W + n * cell * S + x) * 4;
      for (let k = 0; k < 3; k++) d[o + k] = p.d[q + k] * a + d[o + k] * (1 - a);
    }
  }));
  fs.writeFileSync(file, png.encodeRGBA(W, H, d));
}

const want = process.argv.slice(2);
const sheets = fs.readdirSync(path.join(ROOT, 'art')).filter((f) => f.endsWith('.mjs') && f !== 'kit.mjs').map((f) => f.slice(0, -4));
for (const s of want.length ? want : sheets) await drawSheet(s);
