import test from 'node:test';
import assert from 'node:assert/strict';
import { timingAt } from '../../game/src/quests/timing.js';
import { gateCode, gateDials } from '../../game/src/quests/gate.js';
import { makeRun, route, LENGTH, checkpoints } from '../../game/src/quests/market-run.js';
import { echoPattern } from '../../game/src/quests/bells.js';

test('every pounce and dig has a real miss and a reachable window each rotation', () => {
  for (const [centre, level] of [[.41,0],[.63,1],[.32,2],[.53,1]]) {
    for (const calm of [true, false]) {
      const at = t => timingAt(t, centre, level, calm).ready;
      assert.equal(at(0), false);
      const frames = Array.from({length: 600}, (_,i) => at(i/60));
      const hits = frames.filter((hit,i) => hit && !frames[i-1]);
      assert.ok(hits.length >= 2);
      assert.ok(frames.filter(Boolean).length >= hits.length * 12);
    }
  }
});

test('the rain gate uses unique digits, ordered by the symbols on the lock', () => {
  for (const r of [0, .42, .5, .999]) {
    const { clues, order, matches } = gateCode(() => r);
    assert.equal(new Set(clues).size, 3);
    assert.ok(clues.every(n => n > 0 && n < 10));
    assert.equal(matches(clues), false);
    assert.equal(matches(order.map(i => clues[i])), true);
    assert.equal(matches([]), false);
  }
});

test('a wrong bell keeps the correct prefix and cannot finish a reply', () => {
  for (const r of [0,.23,.51,.76,.99]) {
    const pattern = echoPattern(() => r);
    for (const [i, n] of pattern.sequence.entries()) {
      assert.notEqual(n, pattern.sequence[i-1]);
      assert.equal(pattern.bat((n + 1) % 3), false);
      assert.equal(pattern.index, i);
      assert.equal(pattern.done, false);
      assert.equal(pattern.bat(n), true);
    }
    assert.equal(pattern.done, true);
    assert.equal(pattern.bat(1), false);
  }
});

test('Rain Gate hints solve the paired dials even after extra twists', () => {
  for (let seed=0; seed<40; seed++) {
    let state = seed;
    const random = () => (state = (state * 1664525 + 1013904223) >>> 0) / 4294967296;
    const lock = gateDials(random);
    assert.equal(new Set(lock.target).size, 3);
    assert.ok(!lock.solved);
    const initial = lock.angle.slice();
    for (let i=0; i<seed; i++) {
      const index = Math.floor(random() * 3);
      const before = lock.angle.slice();
      lock.turn(index);
      assert.equal(lock.angle[index], before[index]+1);
      assert.equal(lock.angle[(index+1)%3], before[(index+1)%3]-1);
    }
    let moves = 0;
    while (!lock.solved && moves < 12) {
      const hint = lock.hint();
      assert.ok([0,1,2].includes(hint));
      lock.turn(hint);
      moves++;
    }
    assert.equal(lock.solved, true, 'could not solve ' + initial);
    assert.equal(lock.hint(), -1);
    if (!seed) assert.ok(moves >= 5);
  }
});

function follow(run, limit, dt, event, lead = .4) {
  const { r, action, step } = run;
  let issued = -1;
  for (let t=0; t<80 && r.distance<limit; t+=dt) {
    const row = route[r.index];
    if (row && r.phase === 'running') {
      const gap = row.at - r.distance;
      if (gap < 6.4 && r.lane !== row.guide) action(r.lane < row.guide ? 'right' : 'left');
      if (gap < lead*r.speed+.23 && issued !== r.index) {
        issued = r.index;
        const obstacle = row.lanes[r.lane+1];
        assert.notEqual(obstacle, 'X');
        if (obstacle === '^') action('jump');
        if (obstacle === 'v') action('duck');
      }
    }
    step(dt,event);
  }
  assert.ok(r.distance >= limit);
}

test('Ember’s lane, jump and slide cues can clear the whole market at both speeds', () => {
  for (const calm of [true,false]) for (const fps of [20,30,60,120]) {
    const run = makeRun(calm), events = [];
    follow(run, LENGTH, 1/fps, e => events.push(e));
    assert.equal(run.r.phase, 'finished');
    assert.equal(run.r.streak, route.length);
    assert.equal(events.filter(e => e === 'checkpoint').length, 2);
    assert.equal(events.filter(e => e === 'finish').length, 1);
    assert.ok(!events.includes('hit') && !events.includes('caught'));
  }
});

test('the sprint accelerates through the last basket and leaves room to land a late jump', () => {
  for (const calm of [false, true]) {
    const run = makeRun(calm), speeds = [];
    follow(run, LENGTH, 1/20, event => {
      if (event === 'clear') speeds.push(run.r.speed);
    }, .18);
    assert.equal(speeds.length, route.length);
    assert.ok(speeds.every((v, i) => !i || v > speeds[i-1]));
    if (calm) {
      assert.ok(speeds.at(-1) < 6);
    } else {
      assert.ok(speeds[0] >= 5 && speeds[0] < 6);
      assert.ok(speeds.at(-1) > 2 * speeds[0]);
    }
    assert.equal(run.r.air, 0);
    assert.equal(run.r.y, 0);
  }
});

test('two consecutive collisions return to the most recent checkpoint and allow a clean finish', () => {
  for (const mark of checkpoints) {
    const run = makeRun();
    follow(run, mark, 1/30);
    const events = [];
    const tick = () => run.step(1/30, e => events.push(e));
    // Steer into each cart or leave a mandatory jump or slide too late.
    for (let i=0; i<480 && !events.includes('restart'); i++) {
      const row = route[run.r.index];
      const cart = row?.lanes.indexOf('X') ?? -1;
      if (cart >= 0 && run.r.lane !== cart-1) run.action(run.r.lane < cart-1 ? 'right' : 'left');
      tick();
    }
    assert.deepEqual(events.filter(e => ['hit','caught','restart'].includes(e)), ['hit','caught','restart']);
    assert.equal(run.r.distance, mark);
    assert.equal(run.r.phase, 'ready');
    assert.equal(run.r.danger, 0);
    follow(run, LENGTH, 1/30);
    assert.equal(run.r.phase, 'finished');
  }
});

test('a slide can interrupt a jump and steering stays within the street', () => {
  const {r, step, action} = makeRun();
  step(1.75);
  action('jump');
  step(.22);
  assert.ok(r.y > .7);
  action('duck');
  assert.ok(r.y > .7);
  action('right');
  action('right');
  step(.18);
  assert.equal(r.lane, 1);
  assert.equal(r.y, 0);
  assert.ok(r.duck > 0);
  step(.9);
  assert.equal(r.duck, 0);
});
