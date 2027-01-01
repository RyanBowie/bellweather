import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES, starsFor } from '../../game/src/quests/score.js';
import { LIGHTS, REACH, TOTAL, LONG as HALF, LAMPS, AGAIN, FINISH, CRUISE, QUICK, GENTLE, DUCKS, GLIDE, REST, drifting, crossing, boat, helm, collide, clearHits, line, room } from '../../game/src/quests/course.js';
import * as hush from '../../game/src/quests/hush-rules.js';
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

// Three people in the cave: one who is careful, one who never stops, and one who never gets down but does stand still.
function cave(kind, dt = 1 / 60) {
  const r = hush.newRun(), said = []; for (let t = 0; t < 400 && !r.done; t += dt) {
    const next = kind === 'careful' ? hush.GOLD.findIndex((o, i) => !r.gold[i] && o.c > r.c - .1) : -1, go = next < 0 ? { c: r.c + 2, u: 0 } : hush.GOLD[next], block = hush.COVER.find(o => o.c - r.c > -.2 && o.c - r.c < 1.3 && o.c < go.c - .3 && Math.abs(o.u - r.u) < .95); let x = (go.u - r.u) * 2.5, y = Math.min(1, Math.max(.05, (go.c - r.c) * 2.5)); if (block) { x = r.u > block.u ? 1 : -1; if (Math.abs(block.u + x) > 2.6) x = -x; y = .35; }
    const lamp = r.part === 2 && hush.LAMPS.some(o => Math.abs(o.c - r.c - .5) < 1.7 && Math.abs(hush.lampAt(o, r.t + .25) - r.u) < 1.7), look = r.phase !== 'shut' && r.part < 2 || lamp; if (r.mode === 'light') { x = -r.u; y = 1; }
    const want = kind === 'careful' ? { x, y, low: look } : kind === 'still' ? { x: look ? 0 : x, y: look ? 0 : y, low: false } : { x, y, low: false }; hush.step(r, dt, { ...want, shine: kind === 'careful' }, (w, m) => said.push([w, m, +r.t.toFixed(1)]));
  } return { r, said };
}
test('a careful player gets all the gold unseen, and it lasts about as long as the other games', () => {
  for (const dt of [1 / 144, 1 / 60, 1 / 30]) { const { r, said } = cave('careful', dt); assert.ok(r.done); assert.equal(r.woke, 0, JSON.stringify(said.filter(s => s[0] === 'caught'))); assert.equal(r.count, hush.TOTAL); assert.ok(r.t > 50 && r.t < 100, 'took ' + r.t); }
});
test('never stopping wakes the dark, and nobody is ever stuck in it', () => {
  const rush = cave('rush'); assert.ok(rush.r.woke >= 2 && rush.r.done && rush.r.t < 200); const still = cave('still'); assert.ok(still.r.done && still.r.woke > 0, 'standing still is not enough'); assert.ok(hush.quiet(rush.r.count, rush.r.woke) < 3); assert.deepEqual([hush.quiet(23, 0), hush.quiet(23, 3), hush.quiet(4, 0)], [3, 2, 1]);
});
test('nothing in the cave can hold her, however she walks into it', () => {
  for (const o of hush.COVER) for (const off of [-.5, -.05, 0, .05, .5]) for (const x of [-1, 0, 1]) { const r = hush.newRun(); Object.assign(r, { c: o.c - 1.6, u: o.u + off, part: hush.STARTS.findLastIndex(s => o.c >= s), left: 99 }); for (let t = 0; t < 4; t += 1 / 60) { hush.step(r, 1 / 60, { x, y: 1, low: false }); r.left = 99; r.seen = 0; } assert.ok(r.c > o.c + .8, `boulder ${o.c}, ${off}, ${x}: ${r.c}`); }
});
test('every piece of gold can be reached, and each part starts somewhere safe', () => {
  for (const o of hush.GOLD) { assert.ok(Math.abs(o.u) < hush.room(o.c)); for (const k of hush.COVER) assert.ok(Math.hypot(o.c - k.c, o.u - k.u) > k.r + .2); }
  for (const c of hush.STARTS) for (const k of hush.COVER) assert.ok(Math.hypot(c - k.c, k.u) > 1.2);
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
