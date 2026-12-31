import test from 'node:test';
import assert from 'node:assert/strict';
import { FirstPerson } from '../../game/src/first.js';
import { lostScales } from '../../game/src/quests/scales.js';

globalThis.matchMedia = () => ({ matches: false });
const { lane } = await import('../../game/src/chapters/firefly-lane.js');
delete globalThis.matchMedia;

// Exercise the real walk and quest without a WebGL context.
class Position {
  set(x, y, z) { Object.assign(this, { x, y, z }); }
  clone() { return { ...this }; }
  copy(p) { return Object.assign(this, p); }
  lerp() {}
}
const engine = {
  Geometry: class { setAttribute() {} setIndex() {} },
  Attribute: class {}, Shader: class {},
  Mesh: class {
    position = new Position();
    layers = { set() {} };
    scale = { setScalar() {} };
  }
};
const view = { u: {}, scene: { add() {} } };
const fx = { dot() {} };

for (const side of [0, -1, 1]) {
  test('Forward reaches the bridge with all four lights, sidestep ' + side, t => {
    const counter = {}, hud = { hidden: true, setAttribute() {}, querySelector: () => counter, querySelectorAll: () => [{}, {}, {}, {}] };
    globalThis.document = { getElementById: () => hud };
    t.after(() => { delete globalThis.document; });
    const ch = { ...lane, trail: { reach: {} } };
    const q = lostScales(engine, view, ch);
    const g = {
      ...FirstPerson, ch, control: true, guided: true, t: 0, s: ch.spawn[1], u: 0, fy: 0, vy: 0,
      cap: ch.end, low: 2.3, look: { x: 0, y: 0 }, keys: new Set(), sprint: !!side,
      B: { people: { all: [] }, world: { space: { solids: [] } } },
      sound: { tone() {} }, pip: { pos: {} }, stick: () => ({ x: side * .707, y: side ? .707 : 1 })
    };
    const dt = 1 / 60, pickups = [];
    q.start(g);
    assert.deepEqual(q.all.filter(o => o.mesh.visible).map(o => o.i), [0]);
    for (let frame = 0; frame < 1800 && g.s < ch.end - .05; frame++) {
      if (frame === 50) g.turnHead(Math.PI, 0);
      const previous = g.s;
      g.stalk(dt);
      assert.ok(g.s > previous);
      g.t += dt;
      q.update(g.t, dt, fx, g);
      if (q.count > pickups.length) pickups.push(q.count);
      assert.deepEqual(q.all.filter(o => !o.got && o.mesh.visible).map(o => o.i), q.count === 4 ? [] : [q.count]);
    }
    assert.ok(g.s >= ch.end - .05);
    assert.deepEqual(pickups, [1, 2, 3, 4]);
    assert.equal(g.pip.light, 1);
    assert.equal(counter.textContent, '4 / 4');
    assert.equal(hud.hidden, true);
  });
}
