// (Round 95) The masters drawn by hand, pixel by pixel (see render/art/),
// put in place of their forged pictures (forge.js): each its body (`pix`),
// and the parts of it that move of themselves, each a picture of its own
// turned about its hinge as its `role` has it, as before. What it gives
// off (its `fx`) and how it walks on its own legs, if it does, are kept.
// Each part above the body's breath-line rises and falls with it.
import { FORGE, breathOf } from './forge.js';
import { ATHANOR_BOSS_ART } from './art/athanor_bosses.js';
import { CHAMPION_BOSS_ART } from './art/champion_bosses.js';
import { RIFT_BOSS_ART } from './art/rift_bosses.js';
import { GULLET_BOSS_ART } from './art/gullet_bosses.js';
import { GREAT_BEAST_ART } from './art/great_beasts.js';
import { GREAT_BIRD_ART } from './art/great_birds.js';
import { GREAT_SHELL_ART } from './art/great_shells.js';
import { GREAT_WYRM_ART } from './art/great_wyrms.js';
import { GREAT_GIANT_ART } from './art/great_giants.js';
import { GREAT_COURT_ART } from './art/great_courts.js';
import { GREAT_SHORE_ART } from './art/great_shores.js';
import { GREAT_ISLE_ART } from './art/great_isles.js';
import { GREAT_ODDITY_ART } from './art/great_oddities.js';

// (Every master's picture as the game has it: the last put in.)
export const MASTER_ART = {};

export function installPix(art) {
  for (const [k, A] of Object.entries(art)) {
    MASTER_ART[k] = A;
    const D = FORGE[k];
    if (!D) continue;
    D.size = A.size;
    D.ax = A.ax ?? A.size / 2;
    D.ay = A.ay ?? A.size - 2;
    D.pix = { body: A.body, breathY: A.breathY, walk: A.walk || null, idle: A.idle || null, states: A.states || null };
    D.walk = !!A.walk;
    D.joints = null;
    const parts = {};
    const was = D.parts || {};
    for (const [n, q] of Object.entries(A.parts || {})) {
      const [x, y] = q.at;
      // (One hung on another part is placed on that part's picture.)
      const lift = !q.parent && y < A.breathY;
      const p = { ...q, at: q.parent ? q.at : (J) => [x, y - (lift ? Math.round(J.b ?? breathOf(J.t || 0, D.breath ?? 1)) : 0)] };
      // (A part with another picture for a state of the master's: its
      // wings' eyes open, say.)
      // (Or by the forged part's own choosing, when it had one: an oak's
      // crown by its season, say.)
      if (q.pixVariants) p.variant = (was[n] && was[n].variant) || ((R) => Object.keys(q.pixVariants).find((k) => R.st[k]) || '');
      // (When it's shown, as the forged part it stands for was: a neck
      // under the water while its master is down there, say.)
      if (!p.show && was[n] && was[n].show) p.show = was[n].show;
      // (Where it goes kept as the forged part had it, when that moves of
      // itself: a pane of glass orbiting its master, say.)
      if (q.keepAt && was[n]) {
        p.at = was[n].at;
        if (was[n].extra) p.extra = was[n].extra;
      }
      parts[n] = p;
    }
    D.parts = parts;
    // (What the forged one drew over itself that's painted in now: a
    // stag's moss on its antlers, say.)
    for (const k of A.drop || []) delete D[k];
  }
}

installPix(ATHANOR_BOSS_ART);
installPix(CHAMPION_BOSS_ART);
installPix(RIFT_BOSS_ART);
installPix(GULLET_BOSS_ART);
// (Round 158: built in space and seen from the side; see art/masters.mjs.)

// (Round 158) A master drawn whole, every frame of all it does (see
// rigged.js). What it gives off is kept, but for what's drawn in now
// (`drop`).
export function installWhole(art) {
  for (const [k, A] of Object.entries(art)) {
    const D = FORGE[k];
    if (!D) continue;
    MASTER_ART[k] = A;
    D.whole = A;
    D.pix = null;
    D.size = A.size;
    D.ax = A.size / 2;
    D.ay = A.size - 2;
    D.legs = null;
    D.walk = !!(A.groups && A.groups.walk);
    for (const n of A.drop || []) delete D[n];
  }
}

installWhole(GREAT_BEAST_ART);
installWhole(GREAT_BIRD_ART);
installWhole(GREAT_SHELL_ART);
installWhole(GREAT_WYRM_ART);
installWhole(GREAT_GIANT_ART);
installWhole(GREAT_COURT_ART);
installWhole(GREAT_SHORE_ART);
installWhole(GREAT_ISLE_ART);
installWhole(GREAT_ODDITY_ART);
