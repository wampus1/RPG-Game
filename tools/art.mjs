// (Round 158) Draws what's in art/ into src/render/art/, with ArtSystem
// (https://github.com/wampus1/ArtSystem, cloned and built somewhere: say
// where with ARTSYSTEM=, or it looks beside this folder).
//   node tools/art.mjs            all of it
//   node tools/art.mjs beasts     one sheet
//   PREVIEW=dir                   also a picture of each sheet to look at
// The game doesn't need ArtSystem, or this: only what it writes.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { lay, TIMES } from '../art/kit.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..');
const AS = [process.env.ARTSYSTEM, path.join(ROOT, '..', 'ArtSystem'), path.join(ROOT, '..', 'wampus1', 'artsystem')].find((d) => d && fs.existsSync(path.join(d, 'dist/src/session.js')));
if (!AS) throw new Error('Where is ArtSystem? Clone it, `npm install && npm run build` in it, and set ARTSYSTEM= to its folder.');
const { Session } = await import(pathToFileURL(path.join(AS, 'dist/src/session.js')));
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
// A master (`master: true`): its body, standing and in the four steps of
// its stride (`walk`, or four breaths of its own, `idle`), and its `parts`,
// each a figure of its own cut out at its `hinge` and turned about it in
// the game by its `role` (see src/render/forge.js). All of them built in
// the one space, so a part's put where it belongs without measuring.
const ROOM = 112;
// (A lone spike's a limb to a point: the tool only knows rows of them.)
const lone = (l) => {
  const m = /^(\S) spikes \(([-\d.]+),([-\d.]+),([-\d.]+),([-\d.]+)\) dir=\(([-\d.]+),([-\d.]+),([-\d.]+)\)$/.exec(l);
  if (!m) return l;
  const [x, y, z, n, a, b, c] = m.slice(2).map(Number);
  const k = n / Math.hypot(a, b, c);
  return `${m[1]} limb (${x},${y},${z},1.1) (${x + a * k},${y + b * k},${z + c * k},0.4) blend=0`;
};
function figure(c, mats, sculpt, pose = {}) {
  const body = sculpt.trim().split('\n').map((l) => lone(l.trim())).filter(Boolean);
  const used = new Set(body.filter((l) => l[1] === ' ').map((l) => l[0]));
  const m = Object.fromEntries(Object.entries(mats).filter(([k]) => used.has(k)));
  const turn = Object.entries(pose).map(([k, v]) => `${k}=${v}`).join(' ');
  const p = paint(ROOM, script(ROOM, m, body, 'sculpt', c.outline || 'out', `size=${ROOM}x${ROOM} yaw=${VIEW[c.view || 'side']} pitch=0 shadow=none`, turn ? [`pose fig p ${turn}`] : []), c.name, true);
  if (c.alpha) for (let i = 3; i < p.d.length; i += 4) if (p.d[i]) p.d[i] = Math.min(p.d[i], c.alpha);
  return p;
}
// (A window onto a picture.)
function crop(p, x0, y0, w, h) {
  const d = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = x + x0;
    const Y = y + y0;
    if (X < 0 || Y < 0 || X >= p.w || Y >= p.h) continue;
    d.set(p.d.subarray((Y * p.w + X) * 4, (Y * p.w + X) * 4 + 4), (y * w + x) * 4);
  }
  return { w, h, d };
}
const isOut = (d, i) => d[i + 3] && `#${[0, 1, 2].map((k) => d[i + k].toString(16).padStart(2, '0')).join('')}` === OUT.toLowerCase();
function boundsOf(p) {
  let b = [p.w, p.h, 0, 0];
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (p.d[(y * p.w + x) * 4 + 3]) b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)];
  return b;
}
function master(c) {
  const size = c.size || 64;
  const cx = c.cx || 0;
  const front = c.view === 'front';
  // (On the body's picture: its middle, `cx`, at the middle of it, the
  // ground two up from the bottom.)
  const spot = ([x, y]) => (front ? [size / 2 + x, size - 2 - y] : [size / 2 + cx - x, size - 2 - y]).map(Math.round);
  const on = (p, [x, y]) => (front ? [p.at[0] + x, p.at[1] - y] : [p.at[0] - x, p.at[1] - y]).map(Math.round);
  const run = c.walk || c.idle;
  const imgs = [{}, ...run].slice(c.walk ? 0 : 1).map((t) => {
    const p = figure(c, c.mats, c.sculpt, t);
    const [ox, oy] = on(p, [0, 0]);
    const [bx, by] = spot([0, 0]);
    const out = crop(p, ox - bx, oy - by, size, size);
    const b = boundsOf(p);
    if (b[0] < ox - bx || b[2] >= ox - bx + size || b[1] < oy - by || b[3] >= oy - by + size) console.log(`${c.name}: its body's cut off (${b.map((v, i) => v - (i % 2 ? oy - by : ox - bx))})`);
    return out;
  });
  const packed = pack(imgs);
  const parts = {};
  const where = {};
  for (const [n, q] of Object.entries(c.parts || {})) {
    const { sculpt, hinge, mats, open: _, ...rest } = q;
    const p = figure(c, { ...c.mats, ...mats }, sculpt);
    const b = boundsOf(p);
    const x0 = b[0] - 1;
    const y0 = b[1] - 1;
    const pic = crop(p, x0, y0, b[2] - b[0] + 3, b[3] - b[1] + 3);
    const [hx, hy] = on(p, hinge);
    where[n] = { hinge, px: hx - x0, py: hy - y0, pic };
    const up = q.parent && where[q.parent];
    const at = up ? [up.px + (front ? 1 : -1) * (hinge[0] - up.hinge[0]), up.py - (hinge[1] - up.hinge[1])].map(Math.round) : spot(hinge);
    where[n].at = at;
    // (Where a head's hung on its body there's no edge between them: its
    // outline's rubbed out there, for the body to show through.)
    const open = q.open ?? (q.role === 'head' ? 13 : 0);
    if (open && !up) for (let y = 0; y < pic.h; y++) for (let x = 0; x < pic.w; x++) {
      const i = (y * pic.w + x) * 4;
      const X = at[0] + x - (hx - x0);
      const Y = at[1] + y - (hy - y0);
      if (!isOut(pic.d, i) || Math.hypot(X - at[0], Y - at[1]) > open || X < 0 || Y < 0 || X >= size || Y >= size) continue;
      const j = (Y * size + X) * 4;
      if (imgs[0].d[j + 3] && !isOut(imgs[0].d, j)) pic.d[i + 3] = 0;
    }
    const k = pack([pic]);
    parts[n] = `${n}: { px: ${hx - x0}, py: ${hy - y0}, at: [${at}], ${Object.entries(rest).filter(([, v]) => v !== undefined).map(([a, v]) => `${a}: ${typeof v === 'string' ? `'${v}'` : v}`).join(', ')}, pix: {\n        ${js({ ...k, frames: [] }).replace(/\n    frames: \[\n\n    \],/, '').replace(/\n/g, '\n    ')}\n      } }`;
  }
  // To look at: standing, whole.
  const V = 100;
  const view = imgs.map((im) => {
    const d = new Uint8Array(V * V * 4);
    const put = (p, X, Y) => {
      for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (p.d[(y * p.w + x) * 4 + 3] && X + x >= 0 && X + x < V && Y + y >= 0 && Y + y < V) d.set(p.d.subarray((y * p.w + x) * 4, (y * p.w + x) * 4 + 4), ((Y + y) * V + X + x) * 4);
    };
    const L = (V - size) / 2;
    const T = V - size;
    const at = (n) => {
      const w = where[n];
      const u = c.parts[n].parent;
      const o = u ? at(u) : [L, T];
      return [o[0] + w.at[0] - w.px, o[1] + w.at[1] - w.py];
    };
    const list = Object.keys(where).sort((a, b) => (c.parts[a].z || 0) - (c.parts[b].z || 0));
    for (const n of list) if (c.parts[n].layer === 'back') put(where[n].pic, ...at(n));
    put(im, L, T);
    for (const n of list) if (c.parts[n].layer !== 'back') put(where[n].pic, ...at(n));
    return { w: V, h: V, d };
  });
  const text = `  // ${c.about}\n  ${c.name}: {\n    size: ${size},\n    breathY: ${c.breathY ?? size},\n    ${c.walk ? 'walk: [1, 4]' : 'idle: [0, 4]'},${c.drop ? `\n    drop: ${JSON.stringify(c.drop).replace(/"/g, "'")},` : ''}\n    body: {\n    ${js(packed)}\n    },\n    parts: {\n${Object.values(parts).map((t) => `      ${t},`).join('\n')}\n    },\n  },`;
  return { text, view };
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
  for (const c of mod.default) {
    if (only.length && !only.includes(c.name)) continue;
    if (c.master) {
      const m = master(c);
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
  const cell = Math.max(...rows.flat().map((p) => p.w)) + 2;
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
