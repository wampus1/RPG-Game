// (Round 160) Where portraits are made: a thread of their own, so the game
// never waits on one. Asked for a face (see show.js), it casts it whole and
// sends it back; asked for one of its frames, it casts what moves.
import { castFrame } from './cast.js';

// (The last few faces, to make their frames from.)
const bases = new Map();
self.onmessage = (e) => {
  const { key, base, frame, model, inks } = e.data;
  try {
    const old = frame ? bases.get(base) : null;
    const c = castFrame(model, inks, old, frame);
    if (!frame) {
      bases.set(base, c);
      if (bases.size > 6) bases.delete(bases.keys().next().value);
    }
    // (A copy: its frames are made from the first.)
    const d = c.px.d.slice();
    self.postMessage({ key, d }, [d.buffer]);
  } catch (err) {
    self.postMessage({ key, error: String(err && err.message) });
  }
};
