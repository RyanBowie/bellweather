import test from 'node:test';
import assert from 'node:assert/strict';
import { timingAt } from '../../game/src/quests/timing.js';
import { gateCode } from '../../game/src/quests/gate.js';
import { landing, jumpTo } from '../../game/src/quests/chase.js';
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

test('all eight jumps can be landed and the aim marker predicts cart movement through flight', () => {
  for (let i = 1; i <= 8; i++) {
    const lanes = [-1,0,1];
    const tests = Array.from({length: 180}, (_, n) => {
      const t = n / 30;
      const choices = lanes.map(l => jumpTo(i,l,t));
      const goal = landing(i,t+.64);
      assert.ok(choices.every(v => v.u === goal.u));
      assert.ok(choices.some(v => !v.good));
      assert.ok(choices.some(v => v.good));
      return choices[1].good;
    });
    if (landing(i,0).moving) {
      assert.ok(tests.includes(true));
      assert.ok(tests.includes(false));
    }
  }
});
