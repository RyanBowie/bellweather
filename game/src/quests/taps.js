// The same three taps as the lantern. Sound, rings and the action button
// always refer to the same object, even if the player turns all the way round.
export function followTaps(spots, guide) {
  let next = 0, trigger = false, inspecting = false, beat = 0;
  const Q = { i: 0, busy: true, rings: [], goal: () => spots[Q.i] };
  Q.answer = g => { next = g.t + .8; beat = 0; };
  Q.steer = (g, input, dt) => {
    const o = Q.goal();
    if (!o || inspecting || input.y <= 0) return;
    // Settle alongside a clue instead of letting a running player overshoot it.
    const gap = o.s - g.s;
    input.y *= Math.min(1, Math.max(0, gap - 1.12));
    if (gap < 2 && g.stared > .85 && !g.lookHeld) {
      const angle = Math.atan2(g.u - o.x, gap), diff = angle - g.look.x;
      g.look.x += Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-dt * 4));
      g.look.y += (Math.atan2(g.eye.y - o.y, Math.hypot(g.u - o.x, gap)) - g.look.y) * (1 - Math.exp(-dt * 3));
      return true;
    }
  };
  Q.update = (t, dt, fx, g) => {
    const o = Q.goal();
    if (!o || inspecting) return;
    const close = o.s - g.s <= 2.65;
    guide.show(o, close ? o.action : 'Walk closer', close ? () => { trigger = true; } : null);
    if (t >= next) {
      g.sound.tap(0, close ? .55 : .3);
      Q.rings.push(t);
      o.tap?.();
      beat = (beat + 1) % 3;
      next = t + (beat ? .44 : 4.8);
    }
    Q.rings = Q.rings.filter(start => t - start < 1.1);
    const c = g.cam.matrixWorld.elements;
    for (const start of Q.rings) {
      const k = (t - start) / 1.1, r = .06 + .42 * Math.sqrt(k);
      for (let i = 0; i < 26; i++) {
        const a = i / 26 * Math.PI * 2, x = r * Math.cos(a), y = r * Math.sin(a);
        fx.dot(o.x + c[0] * x + c[4] * y, o.y + c[1] * x + c[5] * y, o.z + c[2] * x + c[6] * y, .036, 0x82fff1, 1.15 * (1 - k), 0);
      }
    }
  };
  Q.play = async g => {
    for (const o of spots) {
      trigger = inspecting = false;
      Q.rings.length = 0;
      beat = 0;
      next = g.t + .55;
      guide.objective('Find Ember', o.hint, Q.i, spots.length);
      g.ui.prompt(true);
      await g.until(() => trigger);
      inspecting = true;
      guide.hide();
      g.ui.prompt(false);
      g.control = false;
      g.gazeAt = () => o;
      await g.moveCat(Math.max(g.s, o.s - 1.12), Math.sign(o.x) * .63, Math.atan2(-o.x, 1.12), .85);
      await o.open(g);
      Q.i++;
      const another = Q.i < spots.length;
      guide.objective(another ? 'Find Ember' : 'Found Ember!', o.result, Q.i, spots.length);
      if (another) {
        const ahead = g.ch.place(g.s + 4, 0, .76);
        g.gazeAt = () => ahead;
        await g.moveCat(g.s + .38, 0, 0, 1);
        g.gazeAt = null;
        g.vel = null;
        g.low = g.s - .4;
        g.control = true;
      } else await g.wait(.9);
    }
    guide.clear();
    Q.busy = false;
  };
  return Q;
}
