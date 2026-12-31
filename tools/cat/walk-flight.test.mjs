import test from 'node:test';
import assert from 'node:assert/strict';
import { walkingFlight } from '../../game/src/walk-flight.js';

function scene(calm = false) {
  const game = {
    hero: { pos: { x: 0, y: 0, z: 0 }, yaw: 0 }, eye: { x: 0, y: .66, z: .25 },
    pip: { visible: true, pos: { x: 0, y: .72, z: 2 }, size: .225, talk: 0, ail: 0, sparkle: 1 },
    t: 0, tall: .66, fy: 0, control: true, speed: 1.5, prefs: { calm },
    ch: { roam: { solid: [] }, ribbon: { a: {}, b: {}, length: 3.2 } },
    cam: { aspect: 1.6 }, companion: { mood: 'lead' }, ui: { rest: {} }, whereabouts: () => ({})
  };
  const flight = walkingFlight(game);
  function sample(frame) {
    game.t = frame / 60;
    const q = { x: 0, y: .72, z: 2 };
    const act = flight.update(game.t, 1 / 60, { look: 'ahead' }, q);
    return { ...q, ...act };
  }
  return { game, flight, sample };
}

function perform(text, who = 'Ember', calm) {
  const { flight, sample } = scene(calm);
  flight.hear(text, who, 4);
  return Array.from({ length: 240 }, (_, i) => sample(i));
}

test('excited dash reaches the end of the tether and returns facing the player', () => {
  const path = perform('This way!');
  assert.ok(path.some(p => p.z > 3.2 && Math.cos(p.yaw) > .8));
  assert.ok(path.at(-1).z < 1.6 && Math.cos(path.at(-1).yaw) < -.95);
  const { flight, game } = scene();
  const v = { x: 0, y: 0, z: 3 };
  game.pip.pos.z = 4;
  game.pip.yaw = 0;
  flight.tether(v);
  assert.ok(game.pip.pos.z < 3.41 && v.z < .1);
});

test('two sides of the eight, rising spiral and quieter motion', () => {
  const path = perform('Foot. Other foot.');
  assert.ok(path.some(p => p.x < -.8) && path.some(p => p.x > .8));
  const high = calm => Math.max(...perform('Look how bright I am!', 'Ember', calm).map(p => p.y));
  assert.ok(high(false) > high(true) + .25);
});

test('Ember listens to Bramble and stays close when worried', () => {
  assert.ok(perform('Look!', 'Bramble').every(p => p.name === 'listen' && Math.cos(p.yaw) < -.95));
  assert.ok(perform('I am scared!').every(p => p.name === 'close' && p.z < 2.01));
});

test('dialogue uses the recording clock and releases control to story and quest poses', () => {
  const { game, flight, sample } = scene();
  game.ui.rest.rec = { name: 'line', long: 4 };
  game.sound = { take: { name: 'line' }, said: 1.6 };
  flight.hear('Look!', 'Ember', 6);
  for (let i = 0; i < 30; i++) sample(i);
  assert.ok(sample(30).z > 3);
  game.quest = { busy: true };
  assert.equal(sample(31).name, undefined);
  game.quest = null; game.control = false;
  assert.equal(sample(32).name, undefined);
});
