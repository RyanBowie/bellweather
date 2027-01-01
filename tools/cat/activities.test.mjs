import test from 'node:test';
import assert from 'node:assert/strict';
import { timingAt } from '../../game/src/quests/timing.js';
import { gateCode, gateDials } from '../../game/src/quests/gate.js';
import { makeRun, route, decks, deckAt, LENGTH, checkpoints } from '../../game/src/quests/market-run.js';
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
        if ('^DH'.includes(obstacle)) action('jump');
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

test('Bramble runs on the boards, reaches the upper tier and crosses between adjacent carts', () => {
  for (const calm of [false, true]) {
    const run = makeRun(calm), { r } = run;
    const reached = new Set();
    let airborne = false;
    for (const [at, height, lane] of [[26,.72,-1], [29,.72,-1], [38,.72,-1], [48.5,0,0],
      [85,.72,0], [93,1.44,0], [105,0,0], [120,.72,1], [158,.72,1], [165,.72,0], [172,.72,0], [182,.72,0], [194,0,0]]) {
      follow(run, at, 1/60, (type,deck) => {
        if (type === 'land' && deck) reached.add(deck.start);
        if (type === 'jump' && r.distance > 158 && r.distance < 171) airborne = true;
      });
      assert.equal(r.y, height, 'height at ' + at);
      assert.equal(r.air, 0);
      assert.equal(r.deck, deckAt(r.distance,lane) ?? null);
      assert.equal(r.danger, 0);
    }
    assert.ok(reached.has(23) && reached.has(33) && reached.has(89));
    assert.equal(airborne, false);
  }
});

test('there is a clean street route past every elevated section', () => {
  const lanes = [1,1,1,1,0,0,-1,-1,-1,0,0,0,0,-1,0,-1,-1,-1,-1,0,0,1,1];
  for (const calm of [true,false]) {
    const {r, action, step} = makeRun(calm);
    let issued = -1;
    for (let i=0; i<4000 && r.phase!=='finished'; i++) {
      const row = route[r.index], lane = lanes[r.index];
      if (row && r.phase==='running') {
        const gap = row.at-r.distance;
        // Clear the cart's side before moving across from the fruit baskets.
        if (gap < 5.15 && lane !== r.lane && !deckAt(r.distance,lane)) {
          action(lane < r.lane ? 'left' : 'right');
        }
        if (gap < .34*r.speed+.23 && issued !== r.index) {
          issued = r.index;
          const kind = row.lanes[lane+1];
          if (kind === '^') action('jump');
          if (kind === 'v') action('duck');
        }
      }
      step(1/60);
      assert.equal(r.deck,null);
      assert.equal(r.danger,0,'hit near ' + r.distance);
    }
    assert.equal(r.streak,route.length);
    assert.equal(r.phase,'finished');
  }
});

test('a cart lip costs one strike on foot and a second miss resets the height', () => {
  const run = makeRun(), { r, step } = run;
  follow(run, 19, 1/60);
  const events = [];
  for (let i=0; i<300 && !events.includes('restart'); i++) {
    step(1/60, type => events.push(type));
    if (r.distance > 26 && r.distance < 31) assert.equal(r.deck, decks[0]);
  }
  assert.deepEqual(events.filter(t => ['hit','caught','restart'].includes(t)), ['hit','caught','restart']);
  assert.equal(r.y,0);
  assert.equal(r.air,0);
  assert.equal(r.deck,null);
});

test('a cart side needs a jump and stepping off restores street height', () => {
  const run = makeRun(true), { r, step, action } = run;
  follow(run, 107, 1/60);
  assert.equal(r.lane,0);
  step(1.7);
  assert.ok(r.distance > 114 && r.distance < 116);
  action('right');
  step(.18);
  assert.equal(r.lane,0);
  assert.equal(r.y,0);
  action('jump');
  action('right');
  step(.75);
  assert.equal(r.deck?.start,114);
  assert.equal(r.y,.72);
  action('left');
  step(.16);
  assert.ok(r.air && r.y < .72 && r.y > 0);
  step(.3);
  assert.equal(r.deck,null);
  assert.equal(r.y,0);
  assert.equal(r.danger,0);
});
