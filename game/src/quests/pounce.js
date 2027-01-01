import { playShot } from './play.js';
import { timingWheel } from './timing.js';
import { gameHud } from './hud.js';

const mix = (a, b, k) => a + (b - a) * k;
const smooth = k => k * k * (3 - 2 * k);

export async function pounce(g, quest) {
  const { ch, fx, sound, pip } = g;
  // The quiet line from the walk steps aside while this is on.
  const quiet = document.getElementById('hud'); quiet.style.display = 'none';
  let misses = 0;
  let cameraS = g.s, cameraU = 0, side = 1, lift = 0, target, hit;
  const shot = () => {
    const portrait = g.cam.aspect < .85;
    const back = portrait ? 2.65 : 1.66;
    return {
      eye: [cameraS - back, (portrait ? 1.28 : 2.04) * side + cameraU, 1.23 + lift],
      look: [cameraS + .64, cameraU, (portrait ? .25 : .56) + lift],
      fov: 48, focus: portrait ? 3.4 : 2.89, tracking: true, aperture: .9
    };
  };
  const play = playShot(g, shot, (code, down) => {
    if (down && (code === 'Space' || code === 'A')) wheel.strike();
  });
  play.panel.className = 'pouncing';
  const H = gameHud(g, { name: 'Pounce', total: quest.all.length, keys: [[[g.padConnected ? 'A' : 'Space'], 'Spring']] });
  H.count(quest.count); g.wait(.5).then(() => H.intro('Spring when the hand crosses the bright part.'));
  const wheel = timingWheel(g, play.panel, 'pounce', success => { hit = success; });
  wheel.hide();
  const rest = () => g.act({ pitch: .06, yaw: 0, tilt: 0, rise: 0, dip: 0, blink: 0, out: [], up: [], response: 12 });
  g.pipAt = t => ({ s: g.s + 3.34, u: -side * .46 + .16 * Math.sin(3 * t), y: 1.39 + .11 * Math.sin(4 * t), look: 'cat', soft: .18, near: 2 });
  g.activity.update = dt => {
    const blend = 1 - Math.exp(-dt * 7);
    cameraS += (g.s - cameraS) * blend;
    cameraU += (g.u * .4 - cameraU) * blend;
    lift += (g.fy * (g.prefs.calm ? .18 : .4) - lift) * blend;
    if (!target) return;
    wheel.update();
    const wiggle = g.prefs.calm ? 0 : Math.sin(g.t * 14);
    g.act({ pitch: -.12, dip: .26, tilt: .12, rise: -.29, yaw: .055 * wiggle, out: [.16, .16, .29, .29] });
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
        hit = null;
        const s = g.s, u = g.u;
        const ds = o.s - s, du = o.u - u;
        const angle = Math.atan2(-du, ds);
        const yaw = g.yaw;
        await g.tween(.28, k => { g.yaw = mix(yaw, angle, smooth(k)); });
        target = o;
        wheel.start([0, .41, .63, .32][o.i], o.i - 1);
        await g.until(() => hit !== null);
        target = null;
        if (!hit) { misses++; H.say('Missed!', 'bad'); }
        g.yaw = angle;
        g.act({ rise: -.56, tilt: .055, dip: .34, yaw: 0, out: [.27, .27, .44, .44], response: 26 });
        await g.wait(.14);
        // Launch from the haunches, reach with both forepaws, then bring the
        // back feet underneath. The leading paw meets the light on descent.
        const height = hit ? .49 + .09 * ds : .28;
        const duration = Math.sqrt(8 * height / 10.8);
        const travel = hit ? 1 - .21 / Math.hypot(ds, du) : .34;
        g.air = true;
        sound.whoosh(.08, .24);
        await g.tween(duration, k => {
          const span = Math.sin(k * Math.PI);
          const push = Math.max(0, 1 - 2 * k);
          const tuck = smooth(Math.max(0, (k - .54) / .46));
          const reach = .58 * span + .19 * push;
          const rear = -.44 * span + .48 * tuck;
          g.s = s + ds * k * travel;
          g.u = u + du * k * travel;
          g.fy = 4 * height * k * (1 - k);
          g.activity.vy = 4 * height * (1 - 2 * k) / duration;
          g.act({
            tilt: -.38 * push + .32 * tuck, rise: 0, dip: 0, pitch: .24 * span - .08 * tuck,
            out: [reach, reach * .87, rear, rear * .85],
            up: [.41 * push - .23 * tuck, .28 * push - .2 * tuck, .48 * tuck, .39 * tuck]
          });
          if (hit && k >= .79 && o.got === undefined) { quest.catch(g, o); H.fly(ch.place(o.s, o.u, .9), true); const n = quest.count; g.wait(.5).then(() => H.count(n)); H.say(['Got it!', 'Got it!', 'And another!', 'All of them!'][Math.min(3, n - 1)], 'good'); }
          if (!hit) o.bounce = .45 * span;
        });
        g.activity.vy = g.fy = 0;
        g.air = false;
        sound.step_(.85);
        g.kick(ch.place(g.s + .22, g.u), 7);
        g.act({ tilt: .14, rise: -.45, dip: .31, pitch: .16, blink: 1,
          out: [.34,.24,.46,.36], up: [0,0,.1,.09] });
        await g.wait(.13);
        rest();
        if (hit) {
          pip.sparkle = 4;
          wheel.hide();
          await g.wait(.42);
        } else {
          await g.wait(.19);
          await g.tween(.43, k => {
            g.s = s + ds * travel * (1 - smooth(k));
            g.u = u + du * travel * (1 - smooth(k));
          });
        }
      } while (!hit);
    }
    await g.wait(.6);
    return misses;
  } finally { H.end(); quiet.style.display = ''; play.end(); }
}
