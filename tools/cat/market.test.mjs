import test from 'node:test';
import assert from 'node:assert/strict';
import { followTaps } from '../../game/src/quests/taps.js';
import { VOICED } from '../../game/src/voices.js';

function search() {
  const objectives = [], opened = [], beats = [];
  let press, pending, prompt;
  const guide = {
    objective(...args) { objectives.push(args); },
    show(spot, label, action) { press = action; },
    hide() { press = null; },
    clear() { this.hide(); }
  };
  const spots = ['fish', 'barrel', 'ribbons'].map((name, i) => ({
    s: 4 + i * 4, x: i ? -2 : 2, y: 1, z: -4 - i * 4, hint: name,
    async open() { opened.push(name); }
  }));
  const quest = followTaps(spots, guide);
  const g = {
    t: 0, s: 0, control: true,
    until: check => new Promise(resolve => { pending = () => { if (check()) resolve(); }; }),
    ui: { prompt(show) { prompt = show; } },
    cam: { matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0] } },
    ch: { place: s => ({ s }) },
    sound: { tap() { beats.push(g.t); } },
    async moveCat(s) { assert.ok(s >= g.s); g.s = s; },
    async wait() {}
  };
  const done = quest.play(g);
  function tick(t) {
    g.t = t;
    quest.update(t, .02, { dot() {} }, g);
    pending();
  }
  return { g, quest, tick, objectives, opened, beats, done, press: () => press, prompt: () => prompt };
}

test('waiting and walking up to a clue never solve it, and each action advances once', async () => {
  const s = search();
  for (const [i, hint] of ['fish', 'barrel', 'ribbons'].entries()) {
    assert.deepEqual(s.objectives.at(-1), ['Find Ember', hint, i, 3]);
    assert.equal(s.prompt(), true);
    assert.equal(s.g.control, true);
    s.tick(s.g.t + 1);
    assert.equal(s.press(), null);
    s.g.s = s.quest.goal().s - 1.09;
    const input = { y: 1 };
    s.quest.steer(s.g, input, .02);
    assert.equal(input.y, 0);
    s.tick(s.g.t + 90);
    await new Promise(setImmediate);
    assert.equal(s.quest.i, i);
    s.press()();
    s.tick(s.g.t + .02);
    await new Promise(setImmediate);
    assert.equal(s.quest.i, i + 1);
  }
  await s.done;
  assert.deepEqual(s.opened, ['fish', 'barrel', 'ribbons']);
  assert.equal(s.quest.busy, false);
  assert.equal(s.prompt(), false);
  assert.equal(s.press(), null);
});

test('calling Ember uses the spoken take and restarts a three-tap answer at the current clue', () => {
  assert.equal(VOICED['Ember?'][0], 'snow-23');
  const s = search();
  s.tick(.6);
  s.quest.answer(s.g);
  for (const t of [1, 1.41, 1.86, 2.31, 3.1]) s.tick(t);
  assert.deepEqual(s.beats, [.6, 1.41, 1.86, 2.31]);
  assert.equal(s.quest.i, 0);
});
