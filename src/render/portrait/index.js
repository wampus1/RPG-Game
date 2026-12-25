// (Round 160) Someone's portrait, forty-eight pixels each way, as they look
// and as they feel: what's shown beside what they say. Sculpted, lit and
// set in pixels by ArtSystem's portrait engine (artsystem/), from what
// person.js says of them. Each takes a third of a second or so: made away
// from the game's own thread, and kept (see show.js).
import { personOf, SIZE } from './person.js';
import { castFrame } from './cast.js';

export { MIENS, MIEN_IDS, SIZE } from './person.js';

export function drawPortrait(look, mien = 'calm', o = {}) {
  const { model, inks } = personOf(look, mien, o);
  return castFrame(model, inks).px;
}
export { SIZE as PW, SIZE as PH };
