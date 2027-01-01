import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES, starsFor } from '../../game/src/quests/score.js';
import { LIGHTS, REACH, TOTAL, LONG as HALF, LAMPS, AGAIN, FINISH, CRUISE, QUICK, GENTLE, DUCKS, GLIDE, REST, drifting, crossing, boat, helm, collide, clearHits, line, room } from '../../game/src/quests/course.js';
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

// Sail the whole crossing with somebody steady at the helm, and somebody who never touches it.
function crossTheCanal(steer, dt = 1 / 60) {
  clearHits(); const b = boat(), left = LIGHTS.map(l => ({ ...l })); let t = 0, lights = 0, bumps = 0;
  for (; b.z > FINISH && t < 400; t += dt) {
    const tip = b.z - HALF + .15; helm(b, steer(b, tip), b.z < AGAIN ? QUICK : b.z < LAMPS[1] ? 7 : b.z < LAMPS[0] ? GENTLE : CRUISE, dt); collide(b, dt, () => bumps++);
    for (const l of left) if (!l.done && tip - l.z < .15) { l.done = true; if (Math.abs(b.bow - l.x) < REACH) lights++; }
    assert.ok(Math.abs(b.bow) <= room(b.z - HALF) + 1e-6);
  } return { t, lights, bumps, done: b.z <= FINISH };
}
test('every light on the canal can be had without touching anything, at any frame rate', () => {
  for (const dt of [1 / 144, 1 / 60, 1 / 30]) assert.deepEqual((({ lights, bumps }) => ({ lights, bumps }))(crossTheCanal((b, tip) => (line(tip - 1.6) - b.bow) * 2.2, dt)), { lights: TOTAL, bumps: 0 });
});
test('the boat always gets there, and leaving the helm alone is not worth three stars', () => {
  const r = crossTheCanal(() => 0); assert.ok(r.done && r.t < 100); assert.ok(crossing(r.lights, r.bumps) < 3);
  assert.deepEqual([crossing(TOTAL, 0), crossing(TOTAL, 3), crossing(0, 0)], [3, 2, 1]);
});
test('the boat never stops for the talk, and has enough canal for all of it', () => {
  let z = REST, slowest = 9; const TALK = 148; for (let t = 0; t < TALK; t += .1) { const v = drifting(z, t / TALK); slowest = Math.min(slowest, v); z -= v * .1; }
  assert.ok(slowest >= GLIDE - 1e-9); assert.ok(z < AGAIN + 24 && z > AGAIN - 9);
  z = REST; for (let t = 0; t < 20; t += .1) z -= drifting(z, 1) * .1; assert.ok(REST - z > 40);
});
test('nothing comes over the boat while it is also turning through the lamps', () => { for (const d of DUCKS) assert.ok(d.z > LAMPS[0] || d.z < AGAIN); });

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
