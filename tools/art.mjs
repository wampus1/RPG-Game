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
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { paint as colour, isFlat, TONES, BASE } from './paint.mjs';
import { legsAt } from '../art/rig/legs.mjs';
import { lay, TIMES } from '../art/kit.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..');
const AS = [process.env.ARTSYSTEM, path.join(ROOT, '..', 'ArtSystem'), path.join(ROOT, '..', 'wampus1', 'artsystem')].find((d) => d && fs.existsSync(path.join(d, 'dist/src/session.js')));
if (!AS) throw new Error('Where is ArtSystem? Clone it, `npm install && npm run build` in it, and set ARTSYSTEM= to its folder.');
const { Session } = await import(pathToFileURL(path.join(AS, 'dist/src/session.js')));
const { readSculpt, solveJoints, stillPose, renderSculpt } = await import(pathToFileURL(path.join(AS, 'dist/src/core/sculpt.js')));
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
const ROOM = 192;
// (How big a master is to how it's written: `scale` its own.)
const SCALE = 1.4;
const VIEW_YAW = { side: 0, front: 90, back: -90 };
const models = new Map();
function modelOf(c, mats) {
  const key = JSON.stringify([c.name, Object.entries(mats).map(([k, v]) => [k, isFlat(v)])]);
  if (models.has(key)) return models.get(key);
  const m = Object.entries(mats).map(([k, v]) => `${k}=#808080${isFlat(v) ? '!' : ''}`).join(' ');
  const text = [`canvas pixel ${ROOM}x${ROOM}`, `sculpt fig size=${ROOM}x${ROOM} yaw=${VIEW_YAW[c.view || 'side']} pitch=0 scale=${c.scale || SCALE} ${m}`,
    ...c.model.trim().split('\n').map((l) => l.trim()).filter(Boolean), 'end'].join('\n');
  const s = new Session();
  const r = s.apply(text, {});
  if (r.failed) throw new Error(`${c.name}:\n${r.text.split('\n').filter((l) => !/^(ramp|color)/.test(l)).join('\n')}`);
  const node = [...s.doc.nodes.values()].find((n) => n.props?.sculpt);
  const model = readSculpt(node.props);
  const got = { s, model, rest: solveJoints(model, stillPose()).at };
  models.set(key, got);
  return got;
}
function rigFrame(c, mats, pose) {
  const yaw = VIEW_YAW[c.view || 'side'];
  const { s, model, rest } = modelOf(c, mats);
  const { feet, ...body } = pose;
  const words = Object.entries(body).map(([k, v]) => `${k}=${v}`).join(' ');
  let now = stillPose();
  if (words) {
    const r = s.apply(`pose fig p ${words}`, {});
    if (r.failed) throw new Error(`${c.name}: ${words}\n${r.text}`);
    now = JSON.parse([...s.doc.nodes.values()].find((n) => n.props?.sculpt).props.poses).p;
  }
  let at = solveJoints(model, now).at;
  if (feet) {
    const go = legsAt(c.legs, feet, (n) => at.get(n).p);
    for (const [n, p] of Object.entries(go)) now.move[n] = p.map((v, i) => v - rest.get(n).p[i]);
    at = solveJoints(model, now).at;
  }
  // (Which light is which tone, found in the first frame and kept to.)
  const r = renderSculpt(model, now, 'top_left', (k) => ({ n: isFlat(mats[k]) ? 1 : TONES, base: BASE, finish: /:metal$/.test(mats[k]) ? 'metal' : 'matte', fixed: isFlat(mats[k]), relief: c.planes?.includes(k) ? 'planes' : undefined, group: k }));
  model.levels = { ...r.levels, ...model.levels };
  const S = c.scale || SCALE;
  const flat = (q) => (yaw === 0 ? [-q[0], -q[1]] : [yaw > 0 ? q[2] : -q[2], -q[1]]);
  const d = colour({ rows: r.rows, tones: r.tones, w: ROOM, h: ROOM, mats });
  const marks = Object.fromEntries(Object.entries(c.marks || {}).map(([k, [j, dx = 0, dy = 0]]) => {
    const [x, y] = flat(at.get(j).p);
    return [k, [Math.round((x - dx) * S), Math.round((y - dy) * S)]];
  }));
  return { w: ROOM, h: ROOM, d, ox: model.ox, oy: model.oy, marks };
}
// (Drawn once for each way a master's written, and kept: ART_CACHE.)
const STORE = process.env.ART_CACHE || path.join(os.tmpdir(), 'tessera-art');
const MADE_BY = createHash('sha1').update(['art.mjs', 'paint.mjs', '../art/rig/legs.mjs'].map((f) => fs.readFileSync(path.join(HERE, f), 'utf8')).join('') + JSON.parse(fs.readFileSync(path.join(AS, 'package.json'), 'utf8')).version).digest('hex');
const storeOf = (c) => path.join(STORE, `${c.name}-${createHash('sha1').update(MADE_BY + JSON.stringify(c)).digest('hex').slice(0, 16)}.json`);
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
function rigged(c) {
  const groups = {};
  const imgs = [];
  for (const [g, list] of Object.entries(c.anims)) {
    groups[g] = [imgs.length, list.length];
    for (const p of list) imgs.push(rigFrame(c, c.mats, p));
  }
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
  const size = c.size || [96, 128, 160, 192, 224].find((q) => reach <= q / 2 - 1);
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
  if (pal.length > 255) throw new Error(`${c.name}: too many colours`);
  // (The same figure in other colours, for a state of its: every pixel of
  // every frame, so the colours can be matched one to one.)
  const looks = {};
  for (const [k, m] of Object.entries(c.looks || {})) {
    const to = new Array(pal.length).fill(null);
    let n = 0;
    for (const list of Object.values(c.anims)) for (const p of list) {
      const q = rigFrame(c, { ...c.mats, ...m }, p);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const v = bytes[(n * h + y) * w + x];
        const i = ((y + b[1]) * q.w + x + b[0]) * 4;
        if (v && !to[v]) to[v] = `#${[0, 1, 2].map((z) => q.d[i + z].toString(16).padStart(2, '0')).join('')}`;
      }
      n++;
    }
    looks[k] = to;
  }
  const marks = {};
  for (const k of Object.keys(c.marks || {})) marks[k] = imgs.map((p) => [p.marks[k][0] + cx, p.marks[k][1] - sink]);
  const j = (v) => JSON.stringify(v).replace(/"([a-zA-Z_]\w*)":/g, '$1:').replace(/"/g, "'").replace(/([,:])(?=\S)/g, '$1 ');
  const data = zlib.deflateRawSync(bytes, { level: 9 }).toString('base64');
  const text = `  // ${c.about}\n  ${c.name}: {\n    size: ${size}, w: ${w}, h: ${h}, x: ${size / 2 + X}, y: ${size - 2 + Y}, n: ${imgs.length},${c.alpha ? ` alpha: ${c.alpha},` : ''}${c.span ? ` span: ${c.span},` : ''}\n    groups: ${j(groups)},\n    marks: ${j(marks)},${c.drop ? `\n    drop: ${j(c.drop)},` : ''}\n    pal: ${j(pal)},${c.looks ? `\n    looks: ${j(looks)},` : ''}\n    data: '${data}',\n  },`;
  return { text, view: imgs.map((p) => crop(p, b[0], b[1], w, h)) };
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
    for (const c of mod.default) if (c.rig) c.anims = { idle: [c.anims.idle[0]], walk: [c.anims.walk ? c.anims.walk[1] : c.anims.idle[1]], strike: [c.anims.strike[1]], roar: [c.anims.roar[1]] };
  }
  // (Four at a time, each drawing its share for the store.)
  const due = mod.default.filter((c) => c.rig && (!only.length || only.includes(c.name)) && !fs.existsSync(storeOf(c)));
  if (process.env.SHARE) {
    for (const c of due) kept(c);
    return;
  }
  if (due.length > 1) {
    const hands = Math.min(4, due.length);
    await Promise.all(Array.from({ length: hands }, (_, i) => new Promise((ok) => {
      const names = due.filter((_c, k) => k % hands === i).map((c) => c.name).join(',');
      spawn(process.execPath, [fileURLToPath(import.meta.url), name], { stdio: 'inherit', env: { ...process.env, ONLY: names, SHARE: '1' } }).on('close', ok);
    })));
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
