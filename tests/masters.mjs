// The masters of each kind of place, and the picture the game draws each
// by (whichever of the sheets in src/render/art/ it's on now).
import '../src/render/bossbody.js';
import { MASTER_ART } from '../src/render/forge_pix.js';

const OF = {
  GROVE: 'thorn_queen elder_stag hollow_oak',
  FORGE: 'kiln_king slag_titan molten_heart',
  GROTTO: 'tide_mother abyssal_clam coral_colossus',
  CATA: 'last_emperor bronze_wolf',
  VAULT: 'terracotta_general jade_dragon',
  GUT: 'leviathan_heart gut_wyrm',
  SALT: 'salt_mother mirage_lion',
  WARREN: 'first_digger thing_below',
  MOUND: 'fair_king hill_sleeper',
  BROCH: 'beacon_keeper sea_trow',
  ATHANOR: 'divine_alchemist',
  CHAMPION: 'the_hero',
  RIFT: 'rift_crawler',
  GULLET: 'alinelidan',
  BARROW: 'barrow_king mound_witch cinder_king urn_mother smoke_herald bog_king moth_mother willow_wight barrow_mammoth skinwalker mole_king brine_crab_king carrion_roc frost_jarl jade_corpse_lord bone_thane salt_mummy root_witch raven_queen antlered_one trow_king finnman',
  MINE: 'worm glass_wyrm lamprey_queen silver_wyrm great_centipede salt_wyrm glowworm_queen ninth_wyrm deep_golem turquoise_golem rune_golem storm_giant crystal_matriarch stack_crab foreman iron_legate brood_mother gas_bloat oil_bloat magma_tender bellows_golem spore_colossus scrimshaw_horror',
  CRYPT: 'priest horror hollow_saint obsidian_abbess kiln_priest vitrified_horror lantern_lord hollow_king drowned_choir pale_vestal marble_colossus nine_tailed_fox hungry_ghost whale_priest kraken_spawn salt_bride flamingo_seraph moth_queen lamplighter rune_witch banshee selkie_widow drowned_bell',
  HOLD: 'warlord twins twin_b poisoner ash_reaver bombard_queen chained_drake sharktooth pearl_queen smugglers_kraken deserter_general war_eagle bandit_khan thunderbird harpoon_queen bull_walrus salt_doge lagoon_hydra burrow_baron cave_bear fey_reaver white_hart the_wrecker storm_petrel',
  KAV: 'overseer crucible condenser prime',
};
export const artOf = (place) => Object.fromEntries(OF[place].split(' ').map((k) => [k, MASTER_ART[k]]));
