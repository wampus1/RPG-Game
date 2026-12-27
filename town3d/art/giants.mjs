// The masters of the old places and the stranger lives of the game: out of
// its art folder as they are there (they were sculpted for it, bones, moves
// and all), as big as they're seen in the game, and drawn finer.
import { materials } from '../../tools/paint.mjs';

const FROM = {
  smallbeasts: 'shroom_brute conductor prism reclaimer drowsebloom glimmer bellowsback moray lantern_jelly shrimpkin loculus_hand quicksilver quicksilver_bead gutworm bile_blister ambergris_hermit salt_bloom larder_grub rootbound void_stalker shard_mote gut_leech maw_larva rift_weaver shardback borer clutch_mother',
  smallfolk: 'fossor sky_watcher', shores: 'banshee sea_trow', shells: 'crystal_matriarch', giants: 'spore_colossus hollow_oak', birds: 'thunderbird carrion_roc flamingo_seraph storm_petrel',
  masters: 'barrow_mammoth nine_tailed_fox mole_king first_digger chained_drake',
  wyrms: 'worm silver_wyrm great_centipede jade_dragon gut_wyrm salt_wyrm lagoon_hydra glowworm_queen ninth_wyrm glass_wyrm lamprey_queen',
  oddities: 'horror overseer scrimshaw_horror oil_bloat kraken_spawn leviathan_heart thing_below drowned_bell urn_mother magma_tender vitrified_horror molten_heart gas_bloat drowned_choir smugglers_kraken tide_mother abyssal_clam crucible condenser',
};
// The masters filled half a street in the game, seen from above: under a
// vault, face to face, half of that’s still three times a man. (Some
// lie low, and are left more of it.)
const M = 1.3 / 16, THIRD = 0.5, MORE = { abyssal_clam: 1.5, mole_king: 1.35, first_digger: 1.2, barrow_mammoth: 1.1, crystal_matriarch: 1.1, tide_mother: 1.1, great_centipede: 0.9 };
const LOOSE = { shard_mote: ['it'], condenser: ['vanes'], overseer: ['shards'], molten_heart: ['chains'] }; // what hangs in the air by itself
export const GIANTS = [];
for (const [f, names] of Object.entries(FROM)) {
  const list = Object.values(await import(`../../art/${f}.mjs`)).flat().filter((q) => q && q.model);
  for (const name of names.split(' ')) {
    const c = list.find((q) => q.name === name), { out } = materials({ ...c.mats }), k = c.scale || 1.4, big = c.mob ? 1 : THIRD * (MORE[name] ?? 1);
    const mats = Object.fromEntries(Object.entries(out).map(([l, v]) => [l, `${v}`.replace(/#ff00fe|#fe00ff/i, '#2a2030')]));
    let text = c.model.trim().split('\n').map((l) => l.trim()).filter(Boolean).join('\n'); for (const q of LOOSE[name] ?? []) text = text.replace(new RegExp(`^part ${q}\\b(.*)$`, 'm'), `part ${q}$1 float`);
    GIANTS.push({ name: `g_${name}`, ...(f === 'smallfolk' ? { density: 1 / (k * M) } : { density: 28, texel: 28 * k * M * big }), mats, text, size: [224, 224], yaw: 0, pitch: 0, opt: `scale=${k}`, keys: c.anims, tris: c.mob ? 1600 : 4500 });
  }
}
