import { playShot } from './play.js';
import { timingWheel } from './timing.js';

const mix = (a, b, k) => a + (b - a) * k;
const smooth = k => k * k * (3 - 2 * k);

export async function pounce(g, quest) {
  const { ch, fx, sound, pip } = g;
  const hud = document.getElementById('hud');
  let cameraS = g.s, cameraU = 0, side = 1, target, hit;
  const shot = () => ({
    eye: [cameraS - 2.14, 1.32 * side + cameraU, 2.03],
    look: [cameraS + 1.1, cameraU, .37],
    fov: 47, focus: 3.4
  });
  const play = playShot(g, shot, (code, down) => {
    if (down && (code === 'Space' || code === 'A')) wheel.strike();
  });
  const wheel = timingWheel(g, play.panel, 'pounce', success => { hit = success; });
  wheel.hide();
  const rest = () => g.act({ pitch: .06, yaw: 0, tilt: 0, rise: 0, dip: 0, out: [0, 0], up: [0, 0] });
  g.pipAt = t => ({ s: g.s + 2.9, u: -side * .86 + .16 * Math.sin(3 * t), y: 1.12 + .11 * Math.sin(4 * t), look: 'cat', soft: .18, near: 2 });
  g.activity.update = dt => {
    const blend = 1 - Math.exp(-dt * 7);
    cameraS += (g.s - cameraS) * blend;
    cameraU += (g.u * .4 - cameraU) * blend;
    if (!target) return;
    wheel.update();
    const wiggle = g.prefs.calm ? 0 : Math.sin(g.t * 19);
    g.act({ pitch: -.06, dip: .33, tilt: .13, rise: -.075, yaw: .075 * wiggle });
    g.yaw = Math.atan2(g.u - target.u, target.s - g.s) + .045 * wiggle;
    const p = ch.place(target.s, target.u);
    for (let i = 0; i < 36; i++) {
      const a = g.t + 2 * Math.PI * i / 36;
      fx.dot(p.x + .36 * Math.cos(a), .035, p.z + .36 * Math.sin(a), .048, 0x9affef, .9, 0);
    }
  };
  try {
    while (quest.count < quest.all.length) {
      const o = quest.all[quest.count];
      hud.querySelector('span').textContent = 'Chase the lights';
      rest();
      const start = { s: g.s, u: g.u, yaw: g.yaw };
      const fromSide = side;
      const run = o.s - [0, 1.6, 2.05, 2.51][o.i] - start.s;
      await g.tween(Math.max(.55, run / 2.3), k => {
        side = mix(fromSide, Math.sign(o.u), smooth(k));
        g.s = start.s + smooth(k) * run;
        g.u = mix(start.u, -o.u * .28, smooth(k));
        g.yaw = start.yaw * (1 - smooth(Math.min(1, k * 3)));
      });
      do {
        hud.querySelector('span').textContent = 'Pounce on the light';
        target = o;
        hit = null;
        wheel.start([0, .41, .63, .32][o.i], o.i - 1);
        await g.until(() => hit !== null);
        target = null;
        const s = g.s, u = g.u;
        g.air = true;
        sound.whoosh(.08, .24);
        g.act({ dip: 0, tilt: -.1, rise: 0, pitch: .1, out: [1, 1], up: [.45, .45] });
        const height = hit ? .24 + (o.s - s) * .14 : .19;
        await g.tween(Math.sqrt(8 * height / 14), k => {
          const stretch = hit ? k : .2 * Math.sin(k * Math.PI);
          g.s = mix(s, o.s, stretch);
          g.u = mix(u, o.u, stretch);
          g.fy = 4 * height * k * (1 - k);
          if (k > .65) rest();
          if (k > .72 && hit && o.got === undefined) quest.catch(g, o);
        });
        g.fy = 0;
        g.air = false;
        sound.step_(.85);
        g.kick(ch.place(g.s, g.u), 7);
        if (hit) {
          pip.sparkle = 4;
          await g.wait(.48);
          wheel.hide();
        } else {
          await g.tween(.62, k => { o.bounce = .45 * Math.sin(k * Math.PI); });
        }
      } while (!hit);
    }
    await g.wait(.6);
  } finally { play.end(); }
}