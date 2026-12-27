// Two of the game's own creatures, out of its art folder as they are there:
// the war eagle, come down on the quarry, and an old hound at the guardhouse.
import { materials } from '../../tools/paint.mjs';
import birds from '../../art/birds.mjs';
import small from '../../art/smallbeasts.mjs';

const of = (list, name, height, coat = {}) => {
  const c = list.find((q) => q.name === name), { out } = materials({ ...c.mats, ...coat });
  const mats = Object.fromEntries(Object.entries(out).map(([k, v]) => [k, `${v}`.replace(/#ff00fe|#fe00ff/i, '#2a2030')]));
  const text = c.model.trim().split('\n').map((l) => l.trim()).filter(Boolean).join('\n');
  return { name, height, mats, text, size: [224, 224], yaw: 0, pitch: 0, opt: `scale=${c.scale || 1.4}`, keys: c.anims };
};
// The hound's a ghost in the game, and small: here it's a live one, near enough
// to pat, so it gets a coat, a white chest, ears, a face and a collar.
const HOUND = { a: '#a9713a:fur', h: '#6e4226:fur', p: '#f2e6cc:fur', x: 'a-1', z: 'p-1', w: '#f8f0dc:fur', k: '#241a20', e: '#5a3418!', q: '#fff6e0!', c: '#b8343c:leather', b: '#f0c848:metal', t: '#e0707c' };
const hound = of(small, 'old_hound', 0.92); hound.mats = HOUND; hound.texel = 1.9;
hound.text = [hound.text.slice(0, hound.text.indexOf('part head')).replace('a limb (tail,1.6) (tail1,1.2) (tail2,0.6) blend=1', 'a limb (tail,1.8) (tail1,2.3) (tail2,0.7) blend=1\nw ball (tail2,0,0.4,0,1.3) ragged=0.6 blend=0.8'),
  'h ball (hip,3,3.4,0,8,3,4.6) ragged=1 blend=0.8',
  'w ball (chest,3.6,-1.6,0,3.6,5.2,3.6) ragged=1 blend=1',
  'part head',
  'a limb (chest,2,2,0,4.6) (neck,3.3) (head,-1,0,0,3.4) blend=2',
  'c limb (neck,-0.9,0.5,0,3.55) (neck,-0.2,1,0,3.55) blend=0', 'b ball (neck,2.6,-1.6,0,1.1) blend=0',
  'a ball (head,0,0.6,0,4,3.7,3.7) blend=1',
  'w limb (head,2.4,-0.8,0,2.5) (head,7.4,-1.7,0,1.9) blend=0.8', 'w limb (head,1.6,3,0,0.9) (head,4.6,0.8,0,1.2) blend=0.6',
  'k ball (head,9.2,-0.7,0,1.15,1,1.3) blend=0', 'k line (head,8.6,-2.7,1.2) (head,5.4,-3.2,2.2) (head,3.4,-2.6,2.8) w=1',
  't limb (head,7,-3.3,0.3,0.8) (head,8,-5,0.3,0.7) blend=0',
  ...[1, -1].flatMap((s) => [`h limb (head,-0.6,3.2,${2.6 * s},1.5) (head,-0.8,0.4,${4.5 * s},1.9) (head,0.6,-3.2,${4.4 * s},1.2) blend=0.5`, `k ball (head,3.3,1.3,${2.3 * s},0.95) blend=0`, `q ball (head,4,1.7,${2.5 * s},0.36) blend=0`])].join('\n');
hound.text = hound.text.replace(/^x /gm, 'a ').replace(/^z /gm, 'p ');
export const CREATURES = [of(birds, 'war_eagle', 4.2), hound];
if (process.env.SAY) for (const c of CREATURES) console.log(c.name, Object.keys(c.keys));
