// What the town sounds like, made on the spot: no recordings.
let A = null, out = null, hiss = null;
export function wake() {
  if (A) return void A.resume(); const C = window.AudioContext || window.webkitAudioContext; if (!C) return; A = new C(); out = A.createGain(); out.gain.value = 0.5; out.connect(A.destination);
  hiss = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const wind = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(), l = A.createOscillator(), lg = A.createGain(); wind.buffer = hiss; wind.loop = true; f.type = 'lowpass'; f.frequency.value = 320; g.gain.value = 0.05; l.frequency.value = 0.09; lg.gain.value = 0.022; l.connect(lg).connect(g.gain); wind.connect(f).connect(g).connect(out); wind.start(); l.start();
}
const tone = (f0, f1, time, vol, type = 'sine', at = 0) => { const t = A.currentTime + at, o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + time); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + time); o.connect(g).connect(out); o.start(t); o.stop(t + time + 0.05); };
const puff = (freq, q, time, vol, at = 0, type = 'bandpass') => { const t = A.currentTime + at, s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = hiss; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + time); s.connect(f).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + time + 0.05); };
const S = {
  step(k) { const p = 0.85 + Math.random() * 0.3; if (k === 'c') { puff(1700 * p, 1.4, 0.05, 0.16); tone(150 * p, 70, 0.06, 0.12); } else if (k === 'f') { tone(120 * p, 62, 0.1, 0.24); puff(700 * p, 1, 0.05, 0.08); } else if (k === 'w') { puff(900 * p, 1.2, 0.22, 0.2); puff(420, 1, 0.16, 0.14, 0.06); } else if (k === 'g') puff(2600 * p, 0.6, 0.09, 0.07); else puff(1000 * p, 0.8, 0.08, 0.13); },
  door(open) { for (let i = 0; i < 5; i++) tone(230 + Math.random() * 90, 170 + Math.random() * 60, 0.09, 0.035, 'sawtooth', i * 0.09 + Math.random() * 0.03); tone(open ? 110 : 90, 50, 0.13, 0.3, 'sine', open ? 0 : 0.42); puff(500, 1, 0.07, 0.2, open ? 0 : 0.42); },
  bell() { for (const [f, v, t] of [[392, 0.3, 4], [784, 0.14, 2.6], [1041, 0.1, 1.9], [1568, 0.06, 1.1], [196, 0.16, 4.5]]) tone(f, f * 0.998, t, v); puff(3000, 1, 0.03, 0.2); },
  take() { puff(1500, 1, 0.05, 0.1); tone(240, 330, 0.07, 0.09); }, coin() { tone(1900, 1850, 0.16, 0.08, 'triangle'); tone(2500, 2450, 0.24, 0.07, 'triangle', 0.06); },
  eat() { for (let i = 0; i < 3; i++) puff(1300 + Math.random() * 700, 1.6, 0.06, 0.2, i * 0.13); }, drink() { for (let i = 0; i < 3; i++) tone(180, 330, 0.09, 0.12, 'sine', i * 0.2); },
  chest() { for (let i = 0; i < 3; i++) tone(170 + i * 24, 140, 0.1, 0.05, 'sawtooth', i * 0.08); tone(90, 50, 0.12, 0.2); }, grab() { puff(900, 1, 0.06, 0.22); tone(140, 80, 0.07, 0.16); }, miss() { puff(700, 0.5, 0.12, 0.05); }, land() { tone(100, 45, 0.14, 0.32); puff(500, 0.8, 0.1, 0.16); },
  talk() { for (let i = 0; i < 4; i++) tone(170 + Math.random() * 90, 150 + Math.random() * 60, 0.06, 0.035, 'triangle', i * 0.075); }, bird() { const f = 2300 + Math.random() * 1500, n = 2 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) tone(f, f * (0.75 + Math.random() * 0.6), 0.08, 0.018, 'sine', i * 0.13); },
};
export const sound = (n, ...a) => { if (A && S[n]) S[n](...a); };
