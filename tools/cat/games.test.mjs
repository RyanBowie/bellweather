import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES, starsFor } from '../../game/src/quests/score.js';
import { LIGHTS, REACH, crossing } from '../../game/src/quests/two-captains.js';
import { wander, attention, nerve } from '../../game/src/quests/look-at-me.js';
import { clearAt, patience, HIDDEN } from '../../game/src/quests/steam.js';
import { GUSTS, shelter, held } from '../../game/src/quests/into-the-wind.js';
import { sameRhythm, SHORT, LONG } from '../../game/src/quests/knocks.js';

test('every game belongs to a chapter and can be replayed from a checkpoint in it', () => {
  const first = [0, 3, 6, 9, 12, 16, 20, 23];
  for (const [id, o] of Object.entries(GAMES)) {
    assert.ok(o.name && o.tag, id);
    assert.ok(o.at >= first[o.chapter] && o.at < first[o.chapter + 1], id);
  }
  assert.deepEqual([0, -1, -2, -3].map(n => starsFor(n, 0, -2)), [3, 2, 2, 1]);
});

test('no light on the canal asks for a harder turn than the boat can make', () => {
  for (let i = 1; i < LIGHTS.length; i++) {
    const [z0, x0] = LIGHTS[i - 1], [z1, x1] = LIGHTS[i];
    assert.ok(z0 > z1);
    assert.ok(Math.max(0, Math.abs(x1 - x0) - 2 * REACH) <= (z0 - z1) * .5);
    assert.ok(Math.abs(x1) < 1.45);
  }
  assert.equal(crossing(12, 0), 3);
  assert.equal(crossing(12, 1), 2);
  assert.equal(crossing(2, 0), 1);
});

test('Ember starts and ends in front of her, and never goes behind', () => {
  for (let t = 0; t < 60; t += .1) {
    assert.ok(Math.abs(wander(0, t).across) < 1e-9);
    assert.ok(Math.abs(wander(1, t).across) < 1e-9);
    for (const p of [.2, .5, .8]) assert.ok(Math.abs(wander(p, t).across) < 1.1);
  }
  assert.equal(attention(0), 1);
  assert.equal(attention(1), 0);
  assert.deepEqual([1, .7, .2].map(nerve), [3, 2, 1]);
});

test('steam clears where he has been and nowhere else', () => {
  const blobs = [{ z: 0, y: 1, r: .5, a: .96 }];
  assert.ok(clearAt(blobs, 0, 1) > .9);
  assert.equal(clearAt(blobs, 1, 1), 0);
  assert.equal(clearAt([], 0, 0), 0);
  for (const o of HIDDEN) assert.ok(o.at[0] > 0 && o.at[0] < 2720 && o.at[1] > 0 && o.at[1] < 1536);
  assert.deepEqual([0, 1, 5].map(patience), [3, 2, 1]);
});

test('gusts leave time to walk between them, and sheltering most of one counts', () => {
  for (let i = 1; i < GUSTS.length; i++) assert.ok(GUSTS[i] - GUSTS[i - 1] >= 2);
  assert.ok(held(.8) && !held(.5));
  assert.deepEqual([5, 3, 1].map(shelter), [3, 2, 1]);
});

test('a knock can be answered at any speed, but not in the wrong rhythm', () => {
  const at = gaps => gaps.reduce((a, g) => [...a, a.at(-1) + g], [0]);
  for (const gaps of [[SHORT, SHORT], [LONG, SHORT], [SHORT, LONG, SHORT], [SHORT, SHORT, LONG, SHORT]]) {
    for (const speed of [.7, 1, 1.6]) assert.ok(sameRhythm(gaps, at(gaps.map(g => g * speed))));
    assert.ok(!sameRhythm(gaps, at(gaps.slice(1))));
  }
  assert.ok(!sameRhythm([LONG, SHORT], at([.5, .5])));
  assert.ok(!sameRhythm([LONG, SHORT], at([SHORT, LONG])));
  assert.ok(!sameRhythm([SHORT, SHORT], at([.4, 1.2])));
});
