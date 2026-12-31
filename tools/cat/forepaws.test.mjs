// Run from the repo root with node --test tools/cat/forepaws.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Forepaws } from '../../game/src/forepaws.js';

function setup() {
  const game = {
    ch: {}, hero: { pos: { x: 0, z: 0 }, yaw: 0 }, fy: 0,
    whereabouts: () => ({}), footing_: () => 0,
    contacts: [],
    trot(p) {
      assert.equal(p.y, 0);
      this.contacts.push(walk.feet.indexOf(p));
    }
  };
  const walk = new Forepaws(game);
  return { game, walk };
}

for (const fps of [30, 60]) {
  for (const [name, x, z, yaw] of [
    ['walk', 0, 1.85, 0], ['sprint', 0, 3.24, 0], ['crouch', 0, .83, 0],
    ['back up', 0, -1.26, 0], ['sidestep', 1.46, 0, 0], ['turn', 0, 0, 1.85]
  ]) {
    test(`${name} at ${fps} fps plants one paw throughout and settles both`, () => {
      const { game, walk } = setup();
      const dt = 1 / fps;
      walk.update(dt);
      for (let frame = 0; frame < fps * 3; frame++) {
        const t = frame * dt, k = t < 2 ? 1 - Math.exp(-9 * t) : Math.exp(-12 * (t - 2));
        const prev = walk.feet.map(p => ({ ...p }));
        game.hero.pos.x += x * k * dt;
        game.hero.pos.z += z * k * dt;
        game.hero.yaw += yaw * k * dt;
        walk.update(dt);
        assert.ok(walk.feet.some((p, i) => p.y === 0 && p.x === prev[i].x && p.z === prev[i].z));
        const [a, b] = walk.feet;
        assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > .12);
      }
      assert.ok(game.contacts.length >= 3);
      assert.ok(game.contacts.every((side, i, all) => !i || all[i - 1] !== side));
      assert.ok(walk.feet.every(p => p.y === 0));
      assert.equal(walk.active, false);
    });
  }
}

test('drifting deck carries Bramble without false steps', () => {
  const { game, walk } = setup();
  game.s = game.u = 0;
  game.ch.ride = () => .015;
  game.ch.place = s => ({ x: 0, z: -s, a: 0 });
  walk.update(1 / 60);
  for (let i = 0; i < 120; i++) {
    game.s += .015;
    game.hero.pos.z = -game.s;
    walk.update(1 / 60);
    assert.equal(walk.active, false);
    assert.ok(walk.feet.every(p => Math.abs(p.z + game.s - .356) < 1e-8));
  }
  assert.equal(game.contacts.length, 0);
});
