// (Round 159) Someone's portrait, front on, head and shoulders, as they
// look and as they feel: what's shown beside what they say.
//   Drawn from the same look their figure is (see people.js: wornBy), so
// whatever changes there changes here; painted on a board of tones (see
// board.js), back to front.
import { hex, mix, shade } from '../pixel.js';
import { wornBy, lit, dim } from '../people.js';
import { Board, PW, PH, CX, box, oval, stroke, poly, sym, cut, ball, moved } from './board.js';
import { featuresOf, drawHead, drawFace, drawOver, drawNeck, MIENS, MIEN_IDS } from './face.js';
import { HAIR, BEARD, MOUSTACHE, kit } from './hair.js';
import { WEAR, ARMOUR, HATS, bodyKit, hatKit, pattern, kerchief, cloak, cloakBack } from './wear.js';

export { PW, PH, MIENS, MIEN_IDS };
const HOODED = new Set(['hood', 'cowl', 'ashhood']);
const PATTERNED = new Set(['plain', 'vest', 'fisher', 'miner', 'apron', 'baker', 'smith', 'hunter', 'plaid', 'tunic', 'dress', 'pinafore', 'braces', 'cardigan', 'shawl']);
const L = (l) => l.map(([x, y, s]) => [CX + x, y, s]);

// `mien`: how they feel (see face.js: MIENS). `o`: { seed (who they are:
// settles whatever of their face isn't said), blink, talk (0 to 2: how wide
// their mouth is as they speak) }.
export function drawPortrait(look, mien = 'calm', o = {}) {
  const b = new Board();
  const W = wornBy(look);
  const F = featuresOf(look, o.seed || 0);
  const skin = b.stuff(W.skel ? '#e8e4d4' : look.skin, W.skel ? 'cloth' : 'skin');
  const h = kit(b, look, skin, F);
  const c = bodyKit(b, W, F, skin, look);
  const hat = HATS[W.hat] || null;
  const k = hatKit(b, W, skin, h.st);
  const style = W.skel || HOODED.has(W.hat) ? null : HAIR[look.hairStyle] || (look.hairStyle === 'bald' ? null : HAIR.short);

  // Behind them.
  if (look.cape) cloakBack(c, look.cape);
  style?.back?.(h);
  if (hat?.clip) b.clear(cut(b.of(h.st, h.tie), box(0, hat.clip - 4, PW, PH)));
  hat?.back?.(k);
  // The neck and shoulders, and what's on them.
  const muts0 = Array.isArray(look.mut) ? look.mut : [];
  if (W.skel) WEAR.skeleton(c, W);
  else {
    drawNeck(b, skin, look.small);
    if (W.gear.body && ARMOUR[W.gear.body]) ARMOUR[W.gear.body](c, W);
    else (W.robe ? WEAR.robe : WEAR[W.outfit] || WEAR.plain)(c, W);
    if (W.pattern && !W.robe && !W.gear.body && PATTERNED.has(W.outfit)) pattern(c, W, W.pattern);
    if (muts0.includes('chitin')) plates(b, look.skin);
    if (muts0.includes('twin_hearts')) hearts(b);
    if (look.cape) cloak(c, look.cape);
    if (look.neck) kerchief(c, look.neck);
  }
  // The head.
  let E = null;
  const muts = W.skel ? [] : muts0;
  if (muts.includes('gills')) fins(b);
  if (W.skel) skull(b, skin);
  else {
    drawHead(b, F, look.skin);
    marks(b, skin, look);
    E = drawFace(b, F, skin, look, mien, o);
    mutations(b, skin, muts);
    if (look.beard) (BEARD[look.beardStyle || 'full'] || BEARD.full)(h);
    else MOUSTACHE[look.acc]?.(h);
  }
  if (style) {
    // (No hair over a hat's brim: what's there of the head is under it.)
    style.front(h);
    if (hat?.clip) b.clear(cut(b.of(h.st, h.tie), box(0, hat.clip - 3, PW, PH)));
  }
  if (E) drawOver(b, F, skin, E);
  if (!W.skel) worn(b, skin, look, h, c);
  hat?.draw(k);
  if (muts.includes('third_eye')) thirdEye(b, skin);
  if (muts.includes('antennae')) antennae(b, look.skin);
  if (look.eyes) burning(b, look, W.skel);
  return b.px();
}

// ----------------------------------------------------------------- the face
function marks(b, st, look) {
  const skin = b.ramps[st][3];
  const on = (m, c, t = 0.78) => {
    m.forEach((v, i) => {
      if (v && b.s[i] === st && !b.k[i]) b.dot(i % PW, (i / PW) | 0, mix(b.ramps[st][Math.max(1, Math.min(5, Math.round(b.v[i])))], hex(c), t));
    });
  };
  const two = (f) => [-1, 1].forEach(f);
  switch (look.mark) {
    case 'warpaint': two((s) => {
      on(stroke(L([[s * 4, 50], [s * 15, 49]]), 2.4), '#2a5aa8');
      on(stroke(L([[s * 5, 54], [s * 13, 53]]), 1.6), '#2a5aa8');
    }); break;
    case 'tattoo': on(poly(L([[12, 48, 1], [14, 53], [12, 55], [10, 53]])), '#2a4a6a'); break;
    case 'blush': two((s) => on(oval(CX + s * 10.6, 52, 4.4, 2.8), '#e8685a', 0.42)); break;
    case 'mole': on(oval(CX + 9, 57, 1.1, 1.1), '#4a2a20', 0.9); break;
    case 'stripes': two((s) => {
      on(stroke(L([[s * 8, 49], [s * 7.4, 58]]), 2), '#c83a32');
      on(stroke(L([[s * 12, 48.6], [s * 11, 56]]), 2), '#c83a32');
    }); break;
    case 'tidelines': two((s) => {
      on(stroke(L([[s * 5, 51], [s * 8, 53], [s * 11, 51], [s * 15, 53]]), 1.2), '#2a6a9a');
      on(stroke(L([[s * 6, 55], [s * 9, 57], [s * 12, 55]]), 1.2), '#2a6a9a');
    }); break;
    case 'kohl': two((s) => on(stroke(L([[s * 4, 45.6], [s * 9, 42.4], [s * 14, 44], [s * 17, 41.6]]), 2.6), '#2a1e30', 0.72)); break;
    case 'runes':
      for (const l of [[[-6, 29], [-6, 35]], [[-6, 31], [-3.4, 29.6]], [[0, 28], [0, 35]], [[-2, 30], [2, 32.4]], [[6, 29], [6, 35]], [[6, 35], [3.4, 32.6]]]) on(stroke(L(l), 1), '#3a6a8a');
      break;
    case 'chinlines': for (const x of [-3, 0, 3]) on(stroke(L([[x, 61.6], [x, 66]]), 1), '#2a4a5a'); break;
    case 'crescent':
      on(cut(oval(CX, 31, 3.6, 3.6), oval(CX, 29.4, 3, 3)), '#c8a030', 0.9);
      break;
    case 'spots': two((s) => {
      for (const [x, y] of [[13.4, 38], [15.4, 41], [15, 45], [13.6, 49], [11, 52], [7.6, 54.4]]) on(oval(CX + s * x, y, 0.9, 0.9), '#f4ece0', 0.9);
    }); break;
    default:
  }
  if (look.acc === 'freckles') for (const [x, y] of [[-12, 50], [-9, 49], [-10, 52], [-6, 51], [-13, 53], [-4, 49], [4, 50], [7, 52], [9, 49.6], [11, 52], [12, 50], [2, 48]]) b.dot(CX + x, y, mix(skin, [150, 70, 40], 0.42), [st]);
  if (look.acc === 'burn') {
    const m = poly(L([[6, 47], [15, 42], [18, 52], [13, 61], [7, 58], [9, 52]]));
    m.forEach((v, i) => {
      if (v && b.s[i] === st && !b.k[i]) b.dot(i % PW, (i / PW) | 0, mix(skin, ((i % PW) * 3 + ((i / PW) | 0) * 5) % 7 < 3 ? [196, 84, 76] : [226, 140, 120], 0.5));
    });
  }
}

function worn(b, st, look, h, c) {
  const { acc } = look;
  const gold = '#e8c040';
  const two = (f) => [-1, 1].forEach(f);
  const metal = (col) => b.stuff(col, 'metal');
  if (acc === 'glasses' || acc === 'monocle') {
    const rim = acc === 'glasses' ? '#8a86a0' : gold;
    for (const s of acc === 'glasses' ? [-1, 1] : [1]) {
      const m = oval(CX + s * 8.8, 45.4, 6.6, 5.6);
      const ring = cut(m, oval(CX + s * 8.8, 45.4, 5.5, 4.5));
      b.paint(ring, rim);
      for (const [x, y] of [[-3, -2.6], [-2, -3.4], [-3.6, -1.6]]) b.dot(CX + s * 8.8 + x, 45 + y, '#f0f6ff');
      if (acc === 'glasses') b.paint(stroke(L([[s * 15, 44.6], [s * 18.6, 44]]), 1), rim);
    }
    if (acc === 'glasses') b.paint(stroke(L([[-2.6, 45], [0, 44], [2.4, 45]]), 1), rim);
    else for (let y = 50; y < 82; y++) if (y % 2) b.dot(CX + 13 + Math.sin((y - 50) / 10) * 5, y, gold);
  } else if (acc === 'earring') two((s) => {
    b.fill(oval(CX + s * 19.4, 54.6, 1.9, 2.4), metal(gold), ball(CX + s * 19, 54, 2.4, 3, 3), 0.5);
  });
  else if (acc === 'nosering') {
    for (const [x, y] of [[-2, 55], [-2, 56], [-1, 57], [0, 57], [1, 56], [1, 55]]) b.dot(CX + x, y, y > 56 ? '#fff0a0' : gold);
  } else if (acc === 'scar') {
    const pts = L([[11, 34], [9.6, 41], [10.6, 49], [9, 56]]);
    b.paint(cut(stroke(pts, 1), box(0, 42, PW, 48)), mix(b.ramps[st][1], [190, 90, 80], 0.5));
    b.paint(cut(stroke(pts.map(([x, y]) => [x + 1, y]), 1), box(0, 42, PW, 48)), b.ramps[st][5]);
  } else if (acc === 'bandage') {
    const s2 = b.stuff('#ece4d4');
    b.fill(stroke(L([[5, 51.6], [14, 55]]), 5), s2, 0.2);
    b.fill(box(CX + 8, 51, CX + 12, 56), s2, -0.8, 0);
  } else if (acc === 'eyepatch') {
    b.paint(stroke(L([[-19.6, 36], [-4, 38], [6, 41]]), 1.6), '#1e161a');
    b.paint(stroke(L([[14, 42], [19.4, 40]]), 1.6), '#1e161a');
    b.fill(poly(L([[3, 40.4], [15, 40], [14.6, 47], [9, 51.4], [4, 47]])), b.stuff('#2a2028'), ball(CX + 7, 43, 8, 8, 2.4, 0.2));
  } else if (acc === 'ashmask') {
    const s2 = b.stuff('#4a4246');
    b.fill(sym([[0, 50], [9, 49], [17.4, 46, 1], [16.6, 56], [10, 65], [0, 69]]), s2, ball(CX - 5, 55, 21, 17, 2.4));
    b.crease(L([[-14, 51], [0, 53.6], [14, 51]]), 1, -1.2, [s2]);
    two((s) => {
      b.fill(oval(CX + s * 7, 59, 4, 3.6), metal('#6a6068'), ball(CX + s * 7 - 1, 58, 5, 5, 3));
      b.paint(oval(CX + s * 7, 59, 2.2, 1.9), '#f0681e');
    });
  } else if (acc === 'shells') {
    for (let i = -6; i <= 6; i++) {
      const x = CX + i * 2.7 * c.g;
      const y = 86 - i * i * 0.27;
      b.fill(oval(x, y, 2, 2.4), b.stuff(i % 2 ? '#f4ece0' : '#e8a8a0'), ball(x - 0.6, y - 0.8, 2.6, 3, 2.6), 0.5);
    }
  } else if (acc === 'goggles') HATS.goggles.draw({ b, st: (q, w) => b.stuff(q, w) });
}

// ------------------------------------------------------------ stranger folk
function fins(b) {
  const st = b.stuff('#4aa8a0');
  for (const s of [-1, 1]) {
    b.fill(poly(L([[s * 16, 40], [s * 27, 32, 1], [s * 25, 40], [s * 30, 45, 1], [s * 25, 50], [s * 27, 57, 1], [s * 16, 54]])), st, s < 0 ? 0.4 : -0.4);
    for (const y of [36, 45, 54]) b.crease(L([[s * 18, 46], [s * 26, y]]), 1, -1.3, [st]);
  }
}
function plates(b, skin) {
  const st = b.stuff(mix(hex(skin), [90, 74, 128], 0.6), 'metal');
  for (const s of [-1, 1]) for (const [x, y, r] of [[31, 94, 8], [27, 87, 8], [21, 82, 7]]) b.fill(oval(CX + s * x, y, r, r * 0.7, s * 0.6), st, ball(CX + s * x - 2, y - 2, r + 2, r, 3));
}
function hearts(b) {
  for (const s of [-1, 1]) {
    b.paint(oval(CX + s * 9, 95, 4, 3.4), '#b03050');
    b.paint(oval(CX + s * 9, 95, 2.4, 2), '#ff6080');
    b.dot(CX + s * 9 - 1, 94, '#ffc0c8');
  }
}
function thirdEye(b, st) {
  for (let x = -4; x <= 4; x++) {
    const e = 2.6 * (1 - (x / 4.6) ** 2);
    for (let y = Math.round(31 - e); y <= Math.round(31 + e); y++) b.dot(CX + x, y, '#f4f0ff');
    b.dot(CX + x, Math.round(31 - e) - 1, '#4a2050');
    b.dot(CX + x, Math.round(31 + e) + 1, dim(b.ramps[st][3], 1));
  }
  b.paint(oval(CX, 31.4, 2, 2.4), '#b040f0');
  b.dot(CX, 31, '#200a30');
  b.dot(CX - 1, 30, '#ffffff');
}
function mutations(b, st, muts) {
  if (muts.includes('gills')) for (const s of [-1, 1]) for (const y of [67, 70, 73]) b.mark(L([[s * 4, y + 1], [s * 7.4, y]]), 1, 1, [st]);
  if (muts.includes('dense')) b.crease(L([[-14, 37], [-7, 35], [0, 36.6], [7, 35], [14, 37]]), 2, -1.3, [st]);
  if (muts.includes('glow')) for (const [x, y, r] of [[-13, 50, 1.6], [-10, 55, 1.1], [13, 47, 1.4], [11, 53, 1.8], [-7, 28, 1.2], [9, 29, 1.6], [-6, 75, 1.4], [5, 71, 1.2]]) {
    b.paint(oval(CX + x, y, r + 0.8, r + 0.8), mix(b.ramps[st][3], hex('#7af0ff'), 0.4), [st]);
    b.paint(oval(CX + x, y, r, r), '#a8f8ff', null);
  }
}
function antennae(b, skin) {
  const st = b.stuff(skin, 'skin');
  for (const s of [-1, 1]) {
    b.fill(stroke(L([[s * 6, 22], [s * 8, 13], [s * 13, 7]]), [3.4, 2.4, 2]), st, s < 0 ? 0 : -0.6);
    b.fill(oval(CX + s * 14, 6, 3, 3), b.stuff('#ffd070'), ball(CX + s * 14 - 1, 5, 3.6, 3.6, 2.6, 0.5));
  }
}
function skull(b, st) {
  const m = sym([[0, 20], [11, 21.6], [18, 29], [19, 40], [16.4, 48], [13, 52], [12, 62], [7, 66], [0, 66.6]]);
  b.tone(moved(m, 0, 5), -1.4);
  b.fill(m, st, ball(CX - 5, 36, 27, 34, 2.6));
  const dark = '#1a1420';
  for (const s of [-1, 1]) {
    b.paint(oval(CX + s * 8, 43, 5.4, 5.6), dark);
    b.crease(L([[s * 14, 50], [s * 11, 54]]), 2, -1.4, [st]);
  }
  b.paint(poly(L([[0, 48, 1], [2.6, 54, 1], [0, 53], [-2.6, 54, 1]])), dark);
  b.paint(stroke(L([[-9, 59.4], [0, 60.4], [9, 59.4]]), 1), '#3a3040');
  for (let x = -8; x <= 8; x += 4) b.paint(stroke(L([[x, 57], [x, 63]]), 1), '#5a5060');
  b.crease(L([[7, 23], [9, 28], [7, 32]]), 1, -1.8, [st]);
}
// Eyes that burn in the dark (the dead, the drowned, constructs).
function burning(b, look, skel) {
  const e = hex(look.eyes);
  if (look.visor) {
    b.paint(sym([[0, 41], [15, 40, 1], [15, 47, 1], [0, 48]]), '#161020');
    b.paint(sym([[0, 43], [14, 42, 1], [14, 45, 1], [0, 46]]), e);
    b.paint(box(CX - 12, 44, CX - 2, 45), lit(e, 3));
    return;
  }
  for (const s of [-1, 1]) {
    const [x, y] = [CX + s * 8.4, skel ? 43.4 : 45];
    b.paint(oval(x, y, 3.8, 3), mix(shade(e, 0.6), [20, 10, 30], 0.35));
    b.paint(oval(x, y, 2.7, 2.1), e);
    b.paint(oval(x - 0.4, y - 0.3, 1.2, 1.1), lit(e, 4));
  }
}
