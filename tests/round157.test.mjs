// Round 157: the game's words gone over for stock phrases. The worst of the
// habits are counted here, so they don't creep back in.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { BASE, CULTURE, REGISTER, FLAVOR, JOBS } from '../src/game/talk/corpus.js';
import { expand, wellMade } from '../src/game/talk/grammar.js';
import { allRules } from '../src/game/talk/rules.js';
import { VARIANTS } from '../src/game/talk/variants.js';
import { RNG } from '../src/util/rng.js';
import { STEPS } from '../src/game/migrate.js';
import { GAME_VERSION, compareVersions } from '../src/version.js';

const root = new URL('../src/', import.meta.url).pathname;
const files = [];
const walk = (d) => {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name);
    if (f.isDirectory()) walk(p);
    else if (f.name.endsWith('.js') && f.name !== 'migrate.js') files.push([path.relative(root, p), fs.readFileSync(p, 'utf8').replace(/\\'/g, '\'').replace(/^\s*\/\/.*$/gm, '')]);
  }
};
walk(root);
const found = (re) => files.flatMap(([f, s]) => (s.match(re) || []).map((m) => `${f}: ${m}`));

// [what, the words, how many are let be].
const HABITS = [
  ['said again, louder', /\b([Ff]ine\. FINE|[Nn]othing\. NOTHING|[Hh]alf\. HALF|[Hh]alfway\. HALFWAY|[Ll]iar\. LIAR|[Ss]top them\. STOP)\b/g, 0],
  ['said twice', /\b(All right|You're right|Maybe|Easy for you)[.,] \1\b/gi, 0],
  ['a one-word afterthought', /[.!?] (Mostly|Once|Yet|Truly)\.(?=['"`])/g, 5],
  ['mark my words', /mark my words/gi, 0],
  ['things that don\'t mend', /[Ss]ome things (don't|aren't|shouldn't|are not)/g, 0],
  ['the place remembers', /\b(hill|stone|river|forest|land|iron|town|realm)s? (will )?remembers?\b(?! (you|the name))/gi, 3],
  ['not forgotten', /\b(haven't|have not|I've not) forgotten\b/gi, 4],
  ['too quiet', /\bToo quiet[.,]/g, 0],
  ['that\'s the way of it', /that( i|')s the way of it/gi, 0],
  ['as if it knew', /as if (it|they|he|she|\{mhe\}) knew\b/gi, 2],
];

test('the stock phrases stay out', () => {
  for (const [what, re, max] of HABITS) {
    const got = found(re);
    assert.ok(got.length <= max, `${what}: ${got.length} (at most ${max})\n${got.join('\n')}`);
  }
});

test('what everyone says is still well made', () => {
  const rng = new RNG(157);
  let n = 0;
  const each = (o) => {
    if (typeof o === 'string') {
      n++;
      assert.ok(wellMade(o), o);
      for (let i = 0; i < 6; i++) {
        const t = expand(o, rng);
        assert.ok(t.length > 2 && !/[()|]|\s[,.!?]|,\.|\.\.$/.test(t), `${o} -> ${t}`);
      }
    } else if (Array.isArray(o)) o.forEach(each);
    else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) if (k !== 'lexicon') each(v);
  };
  [BASE, CULTURE, REGISTER, FLAVOR, JOBS].forEach(each);
  assert.ok(n > 500);
});

test('and every line said face to face closes its brackets', () => {
  const lines = [];
  const each = (o) => {
    if (typeof o === 'string') lines.push(o);
    else if (Array.isArray(o)) o.forEach(each);
    else if (o && typeof o === 'object') Object.values(o).forEach(each);
  };
  for (const r of allRules()) each(r.lines);
  each(VARIANTS);
  assert.ok(lines.length > 1000, `${lines.length}`);
  for (const t of lines) {
    let d = 0;
    for (const ch of t) {
      if (ch === '{') d++;
      else if (ch === '}') d--;
      assert.ok(d >= 0, t);
    }
    assert.equal(d, 0, t);
    assert.ok(!/\{\}|  | [,.](?!\.)/.test(t), t);
  }
});

test('Round 157 is in the version and the steps', () => {
  assert.ok(compareVersions(GAME_VERSION, '1.57.0') >= 0);
  assert.ok(STEPS.some((s) => s.to === '1.57.0'));
});
