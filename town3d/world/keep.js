// Lives kept and begun: the very same saves as the game's own, so a life can
// be gone on with here and there by turns. The page is opened again for each:
// `?save=1`, `?new=seed`.
import { SaveStore, openSaveDB, agoText } from '../../src/game/saves.js';
import { SAVE_VERSION } from '../../src/game/game.js';
import { appStorage } from '../../src/util/appstore.js';
import { CharacterWindow } from '../../src/ui/create.js';
import { SaveSlotsWindow } from '../../src/ui/windows.js';

const HERO = 'tessera3d-hero', store = new SaveStore(appStorage()), opened = openSaveDB().then((db) => { store.db = db; }).catch(() => {});
const to = (q) => { location.search = q; };

// What this page has been asked to open: a life kept, one just made, or (with
// neither) the last one there was, or only a town to look about in.
export async function which(ask) {
  await opened; const dev = ['town', 'at', 'seed'].some((k) => ask.has(k)); if (ask.has('new')) { let hero = null; try { hero = JSON.parse(sessionStorage.getItem(HERO) || 'null'); } catch { /* Made up, then. */ } return { seed: Number(ask.get('new')) || 1, hero, mine: true }; }
  if (dev) return { visit: true }; const id = ask.get('save') ?? store.latest()?.id; if (!id) return { visit: true, town: 'town', time: '560' };
  try { const d = await store.load(id); if (!d) return { visit: true, town: 'town', note: 'There’s nothing kept there.' }; if (!(d.v >= SAVE_VERSION)) return { visit: true, town: 'town', note: 'That life’s from an older world, and can’t be gone on with.' }; if ((d.modsUsed ?? d.mods ?? []).length) return { visit: true, town: 'town', note: 'That life’s in a world with mods in it: they aren’t in 3D yet.' }; return { save: d, slot: id === 'auto' ? null : id, mine: true, meta: store.list([id])[0]?.meta }; } catch (e) { return { visit: true, town: 'town', note: `It couldn’t be opened: ${e.message}` }; }
}
export const about = (m) => (m ? `${m.name}, day ${m.day}, ${m.place} (${agoText(m.savedAt)})` : '');
export const any = () => store.any();

export function keeping(game, ui, o) {
  game.slot = o.slot ?? null; const keep = async (id, note) => { try { await store.save(id, game); if (id !== 'auto') game.slot = id; if (note) ui.msg(note, '#80e070'); ui.audio?.play('save'); return true; } catch (e) { ui.msg(`It couldn't be kept: ${e.message ?? e}`, '#ff5a50'); return false; } };
  // (A town only being looked about in never goes over a life of yours.)
  game.autosave = o.mine ? () => keep('auto') : () => {}; const pick = (mode) => ui.open(new SaveSlotsWindow(ui, mode, store));
  const H = { save: () => pick('save'), load: () => pick('load'), saveSlot: (id, then) => { ui.closeAll(); keep(id, `Kept in place ${id}.`).then((y) => y && then?.()); return true; }, loadSlot: (id) => to(`save=${id}`), quickSave: () => (game.slot ? keep(game.slot, 'Kept.') : pick('save')), start: () => H.newWorld(), askSeed: () => H.newWorld(), continue: () => { const l = store.latest(); if (l) to(`save=${l.id}`); }, title: () => to(''), newWorld: () => { ui.closeAll(); const seed = (Math.random() * 2 ** 32) >>> 0; ui.open(new CharacterWindow(ui, seed, (hero) => { try { sessionStorage.setItem(HERO, JSON.stringify(hero)); } catch { /* Fine. */ } to(`new=${seed}`); }, [])); } }; ui.hooks = H;
  document.addEventListener('visibilitychange', () => { if (document.hidden && o.mine && !game.player.dead) keep(game.slot ?? 'auto'); }); return H;
}
