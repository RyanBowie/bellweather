import { echoBells, fishBells } from './bells.js';
import { followTaps } from './taps.js';
import { result, starsFor } from './score.js';

// A loose lid and a tiny frog in the gap between the pinwheels and ribbons.
export function marketBarrel(E, kit, place) {
  const { textures: T } = E.kit, wood = 0x915335, origin = place(25.78, -2.42);
  const pen = kit.loose();
  pen.lathe(0, 0, 0, [[0,.31],[.1,.35],[.43,.39],[.74,.35],[.78,.34],[.78,.30],[.1,.29]], wood, T.wood, 28);
  for (const [h, r] of [[.08,.36],[.24,.388],[.59,.385],[.72,.363]]) pen.post(0, h, 0, r, .036, 0x41404c, T.metal, r, 28);
  const lid = kit.loose();
  lid.post(0, 0, 0, .345, .045, 0xaf7148, T.boards, .345, 28);
  lid.box(0, .065, 0, .23, .05, .07, wood, T.wood);
  const p = kit.loose();
  p.ball(0, .086, 0, .133, .098, .117, 0x78ad50, 0, 20, 12);
  p.ball(.044, .067, 0, .104, .072, .1, 0xf6df93, 0, 18, 10);
  for (const side of [-1, 1]) {
    const z = .072 * side;
    p.ball(-.063, .044, z, .091, .052, .063, 0x598c46, 0, 14, 8);
    p.ball(.06, .163, z, .056, .057, .052, 0x90be5e, 0, 16, 10);
    p.ball(.098, .17, z, .035, .035, .036, 0x271c25, 0, 14, 10);
    p.ball(.126, .18, z, .012, .012, .012, 0xfff8ce, 0, 8, 6);
    p.ball(.094, .024, z, .047, .014, .03, 0xffb34a, 0, 10, 6);
  }
  const root = kit.group(), top = kit.add(lid), frog = kit.add(p);
  root.add(kit.add(pen), top, frog);
  root.position.set(origin.x, 0, origin.z);
  top.position.y = .785;
  frog.visible = false;
  let knock = 0, open = false;
  return {
    tap() { knock = 1; },
    update(t, dt) {
      if (open) return;
      knock *= Math.exp(-dt * 6);
      top.rotation.z = .09 * knock * Math.sin(t * 38);
      top.position.y = .785 + .035 * knock;
    },
    async lift(g) {
      open = true;
      const { sound } = g;
      sound.tone(170, { d: .16, g: .07, to: 90, wet: .3 });
      frog.visible = true;
      await g.tween(.46, k => {
        top.rotation.z = k * 1.2;
        top.position.set(-k * .30, .785 + k * .32, 0);
        frog.position.y = .53 + k * .25;
      });
      sound.tone(440, { d: .11, g: .035, to: 740 });
      await g.wait(.35);
      frog.rotation.y = .83;
      g.gazeAt = () => ({ x: origin.x + frog.position.x, y: .46 + frog.position.y * .45, z: origin.z + frog.position.z });
      await g.tween(.68, k => {
        frog.position.set(k * 1.28, .78 * (1 - k) + 1.7 * k * (1 - k), -1.2 * k);
        top.rotation.z = 1.2 * (1 - k);
        top.position.set(-.30 * (1 - k), .785 + .32 * (1 - k * k), 0);
      });
      sound.tap(0, .36);
      g.kick(place(26.98, -1.14), 6);
      frog.rotation.y = 2.3;
      await g.tween(.56, k => frog.position.set(1.28 - 1.79 * k, 1.35 * k * (1 - k), -1.2 - 1.35 * k));
      frog.visible = false;
      sound.hiss({ d: .21, f: 1700, q: .7, g: .035 });
    }
  };
}

export function marketSearch(ch, fish, game) {
  ch.bells = fishBells(game);
  const target = (s, x, y, detail) => ({ ...ch.place(s, x, y), s, ...detail });
  const flutter = strength => {
    for (const f of fish) if (Math.abs(f.z - ch.place(22.6).z) < 1.65) f.push = strength;
  };
  return followTaps([
    target(22.6, 2.74, 1.45, {
      hint: 'Check the paper fish on the right', action: 'Play the fish bells', result: 'The next taps are across the street',
      tap: () => flutter(.42),
      async open(g) {
        const wrong = await echoBells(g, flutter);
        result(g, 'bells', starsFor(-wrong, 0, -2), wrong ? wrong + ' wrong fish' : 'Every tap in order');
        for (let i = 0; i < 4; i++) {
          g.sound.hiss({ d: .12, f: 3200 + i * 300, q: .7, g: .032 });
          flutter(1.45);
          await g.wait(.14);
        }
        await g.wait(.42);
      }
    }),
    target(25.78, -2.42, .84, {
      hint: 'Listen by the barrel on the left', action: 'Lift the lid', result: 'A frog! The taps are further on',
      tap: ch.barrel.tap, open: ch.barrel.lift
    }),
    target(30.55, -2, .46, {
      hint: 'Look below the ribbons on the left', action: 'Part the ribbons', result: 'Safe with Solaire',
      tap() { ch.stall.list[2].swing = .55; },
      async open(g) {
        g.lying = true;
        ch.stall.parted = true;
        for (const o of ch.stall.list) o.swing = 1.25;
        g.sound.hiss({ d: .28, f: 2350, q: .5, g: .03 });
        await g.wait(.52);
        const p = ch.place(30.83, -2.56, .32);
        g.pip.pos.set(p.x, p.y, p.z);
        g.pipAt = () => ({ s: 30.83, u: -2.56, y: .32, look: 'cat', near: 1 });
        g.pip.visible = true;
        g.pip.sparkle = 2;
        g.sound.sparkle();
        await g.wait(.63);
        g.lying = false;
        ch.stall.parted = false;
      }
    })
  ], ch.guide);
}

// These little exchanges are optional. The main walk never waits for one.
export function marketVisits(ch, g) {
  const { sound, pip } = g;
  const visits = [
    { s: 7.32, x: 3.8, y: 1.36, action: 'Wave back', async play() {
      const keeper = ch.cast.hats;
      g.pipAt = () => ({ s: 7.68, u: 1.16, y: 1.03, look: 'side', side: 1 });
      g.pawing = true;
      g.act({ out: [1.45, 0], up: [2.28, 0] });
      sound.whoosh(.025, .3);
      await g.wait(.54);
      g.act({ out: [0, 0], up: [0, 0] });
      g.lead_(keeper, { yaw: .24, pitch: .28, dip: .22 });
      await g.wait(.46);
      g.pawing = false;
      g.act(null);
      g.lead_(keeper, { yaw: 0, pitch: 0, dip: 0 });
      sound.sparkle();
      await g.wait(.45);
    } },
    { s: 9.15, x: -2.9, y: 1.38, action: 'Smell the soup', async play() {
      g.pipAt = () => ({ s: 9.2, u: -2.3, y: 1.26, look: 'side', side: -1 });
      await g.wait(.44);
      for (let i = 0; i < 2; i++) {
        sound.hiss({ d: .22, f: 920, q: .5, g: .033 });
        await g.wait(.34);
      }
      g.pipAt = () => ({ s: 9.2, u: -1.6, y: 1.8, look: 'cat' });
      sound.hiss({ d: .35, f: 2800, q: .4, g: .06 });
      pip.sparkle = 3;
      await g.wait(.78);
    } },
    { s: 16.9, x: 2.8, y: 1.68, action: 'Chase the lantern light', async play() {
      g.pipAt = () => ({ s: 16.9, u: 2.15, y: 1.61, look: 'side', side: 1 });
      for (const ds of [-1, 0, 1]) {
        const p = ch.place(16.9 + ds, 2.63, 1.62);
        sound.tap(0, .32);
        await g.tween(.44, k => ch.fx.dot(p.x, p.y, p.z, 1.1, 0xffa948, .57 * Math.sin(k * Math.PI), 0));
      }
      sound.sparkle();
    } }
  ];
  return () => {
    const next = visits.find(o => !o.done && g.s >= o.s - 3.2 && g.s < o.s + .72);
    if (!next) { ch.guide.hide(); return; }
    const at = ch.place(next.s, next.x, next.y);
    ch.guide.show(at, next.action, async () => {
      next.done = true;
      const base = g.pipAt;
      g.control = false;
      g.gazeAt = () => at;
      const yaw = Math.atan2(g.u - at.x, next.s - g.s);
      await g.moveCat(g.s, g.u, yaw, .72);
      await next.play();
      g.pipAt = base;
      g.gazeAt = () => ch.place(g.s + 4, 0, .66);
      await g.moveCat(g.s, g.u, 0, .86);
      g.gazeAt = null;
      g.vel = null;
      g.control = true;
    }, true);
  };
}
