import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { ROUNDS, SAYS, hint, nearly, starsFor, frame } from '../../game/src/quests/big-shadows.js';
import { GAMES } from '../../game/src/quests/score.js';

test('every monster starts as a monster, and the truth is within reach', () => {
  for (const q of ROUNDS) {
    assert.ok(nearly(...q.start, q.goal) < .5, q.id + ' gives itself away');
    assert.equal(nearly(...q.goal, q.goal), 1);
    assert.ok(Math.abs(q.goal[0]) <= .46 && Math.abs(q.goal[1]) <= .36, q.id + ' is out of reach');
  }
});
test('going straight there always gets warmer', () => {
  for (const q of ROUNDS) { let last = -1; for (let i = 0; i <= 20; i++) { const k = i / 20, n = nearly(q.start[0] + (q.goal[0] - q.start[0]) * k, q.start[1] + (q.goal[1] - q.start[1]) * k, q.goal); assert.ok(n >= last); last = n; } assert.ok(last > .99); }
});
test('the light stands between her and the rock', () => {
  for (const q of ROUNDS.slice(0, 2)) { const { f, r } = frame(q.o, q.c); assert.ok(Math.abs(Math.hypot(...f) - 1) < 1e-9); assert.ok(Math.abs(f[0] * r[0] + f[1] * r[1]) < 1e-9); }
});
test('help from Ember costs stars, never the game', () => { assert.deepEqual([0, 1, 2, 3, 9].map(starsFor), [3, 2, 2, 1, 1]); assert.equal(GAMES.shadows.chapter, 3); });
test('Ember has something to say about every monster, and it is what the script says', async () => {
  assert.equal(SAYS.seen.length, ROUNDS.length); assert.equal(SAYS.found.length, ROUNDS.length); assert.deepEqual([1, 2, 3].map(hint), [SAYS.stuck[0], SAYS.stuck[1], SAYS.stuck[0]]);
  const script = (await readFile(new URL('../../docs/SCRIPT.md', import.meta.url), 'utf8')).replaceAll('*', '').replaceAll("'", '’');
  for (const [line] of [...SAYS.seen, ...SAYS.found, SAYS.fond, ...SAYS.stuck]) assert.ok(script.includes('EMBER: ' + line), line);
});
