// Two captains and a long boat. The skyfish left some of their gold on the water: take the bow through it,
// keep off the rocks, and get down when a willow comes over.
import { star } from './scales.js';
import { tally, result } from './score.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

// z, x: where each light floats. The brave ones are close to something hard.
export const LIGHTS = [
  [14.7, .55], [13.3, .15], [11.9, -.5], [9.5, -.98, 1], [7.6, -.45], [6.1, -.3], [4.1, .62, 1],
  [-3.4, .05], [-4.9, -.95, 1], [-6.7, -.75], [-9.1, -.35], [-10.7, .5, 1]
];
export const BOUGHS = [7.0, -7.4];
export const REACH = .64;

// How many stars a crossing is worth.
export function crossing(lights, bumps, total = LIGHTS.length) {
  if (lights >= total - 2 && !bumps) return 3;
  return lights >= total / 2 && bumps < 3 ? 2 : 1;
}

// One long limb from the bank, bending down over the boat's way.
const arm = (n, u) => { const side = n % 2 ? -1 : 1; return [side * (7.0 - 9.0 * u), 2.05 - 1.05 * u * u + .30 * Math.sin(u * 3), .25 * Math.sin(u * 5)]; };
export function willowLeaves(loose) {
  const rnd = (() => { let x = 7321; return () => (x = (x * 16807) % 2147483647) / 2147483647; })();
  BOUGHS.forEach((z, n) => {
    for (let i = 0; i < 74; i++) {
      const u = .12 + .88 * (i + rnd()) / 74, a = arm(n, u), over = Math.abs(a[0]) < 1.5, low = over ? -.02 + .20 * rnd() : -.3 + .5 * rnd(), dz = (rnd() - .5) * .9, N = Math.floor((a[1] - low) / .075), q = rnd() * 6.28;
      for (let k = 0; k < N; k++) loose.push([a[0] + .05 * Math.sin(k * .37 + i), a[1] - k * .075, z + a[2] + dz * Math.min(1, k / 4) + .05 * Math.cos(k * .31 + i), q + k * 2.4, .088 * (1 - .35 * k / N), .78 - .5 * k / N, 5]);
    }
  });
}

export function twoCaptains(E, view, kit, see, water) {
  const make = star(E, view), Q = { on: false, got: 0, bumps: 0, run: 0, ducked: 0, flying: [] };
  Q.all = LIGHTS.map(([z, x, brave]) => { const mesh = make(); mesh.layers.enable(5); return { z, x, brave: !!brave, mesh }; });
  // The willow arms themselves. Their leaves are grown with the rest of the canal's, by willowLeaves below.
  Q.boughs = BOUGHS.map((z, n) => {
    const p = kit.loose(); for (let i = 0; i < 3; i++) p.path(30, u => { const a = arm(n, u), k = .05 * i; return [a[0], a[1] - k * u * 3, a[2] + (i - 1) * .22 * u]; }, .05 - .012 * i, 0x6a5340, E.kit.textures.bark, 7);
    const root = kit.group(); root.add(see(kit.add(p))); root.position.set(0, 0, z); return { z, root };
  });
  Q.show = on => { for (const b of Q.boughs) b.root.visible = on; if (!on) for (const o of Q.all) o.mesh.visible = false; };
  Q.start = (g, done) => {
    Q.on = true; Q.got = done || 0; Q.hud = tally(g, 'Lights on the water', Q.all.length);
    Q.hud.note(g.touch ? 'Drag left or right to lean' : 'Lean with A and D', 7);
  };
  Q.bump = g => { Q.bumps++; Q.run = 0; if (Q.on) Q.hud.note('Bump!', 1.4); void g; };
  const take = (g, o) => {
    o.got = g.t; o.from = o.mesh.position.clone(); Q.got++; Q.run++;
    const n = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26][Math.min(11, Q.run - 1)], hz = 440 * 2 ** (n / 12);
    g.sound.tone(hz, { d: 1.4, g: .034, wet: 1.3 }); g.sound.tone(hz * 1.5, { t: .07, d: 1, g: .014, wet: 1.5 });
    if (o.brave) { g.sound.tone(hz * 2, { t: .14, d: 1.1, g: .020, wet: 1.6 }); g.joy = 1; }
    g.pip.sparkle = o.brave ? 4 : 2.6; g.ch.water.ring(o.x, o.z, 1.3, .014);
    Q.hud.count(Q.got);
    if (Q.run >= 3) Q.hud.note(Q.run + ' in a row!', 1.5); else if (o.brave) Q.hud.note('That was close!', 1.5);
  };
  // bow: where the front of the boat is. Called every frame, whether or not anyone is playing.
  Q.update = (t, dt, fx, g, bow) => {
    if (Q.on) { Q.hud.update(); Q.hud.hush(!!g.ch.idle); }
    for (const o of Q.all) {
      const m = o.mesh.position, ahead = bow.z - o.z;
      if (o.got !== undefined) {
        const k = Math.min(1, (t - o.got) / .7), e = k * k * (3 - 2 * k);
        m.copy(o.from).lerp(g.pip.pos, e); m.y += .5 * Math.sin(k * Math.PI); o.mesh.scale.setScalar(.8 * (1 - .9 * e)); o.mesh.visible = Q.on && k < 1; continue;
      }
      o.mesh.visible = Q.on && !o.gone && !g.ch.idle && ahead < 9.5; if (!o.mesh.visible) continue;
      const pull = clamp((1.1 - ahead) / 1.1) * clamp(1 - Math.abs(bow.x - o.x) / REACH);
      m.set(o.x + (bow.x - o.x) * pull * .6, water + .98 + .05 * Math.sin(t * 1.7 + o.z) + pull * .1, o.z); o.mesh.scale.setScalar(.80 * clamp((9.5 - ahead) / 2));
      // A thread of light down to the water, so you can see how far off it is.
      if (ahead > 2.5) fx.dot(o.x, water + .02, o.z, .9, o.brave ? 0xffb050 : 0x73ffef, .34 * clamp((ahead - 2.5) / 2), 0);
      for (let i = 0; i < 6; i++) { const k = (t * .35 + i / 6) % 1; fx.dot(o.x + .05 * Math.sin(i * 4 + t), water + .05 + k * .8, o.z + .05 * Math.cos(i * 4 + t), .03, 0xffe7a8, Math.sin(k * Math.PI), 0); }
      if (Math.random() < dt * .5) g.ch.water.ring(o.x, o.z, .5);
      if (ahead < .15 && ahead > -.5 && Math.abs(bow.x - o.x) < REACH) take(g, o);
      else if (ahead < -.5) { o.gone = true; Q.run = 0; }
    }
    // The willows. Bramble is two metres behind the bow, so there is time to hear about it.
    const H = g.hero.pos; for (const b of Q.boughs) {
      if (!Q.on) continue; const d = H.z - b.z;
      if (!b.called && d < 3.9 && d > 0) { b.called = true; Q.low = b; Q.hud.note(g.touch ? 'Let go and get down!' : g.padConnected ? 'Duck! Hold B' : 'Duck! Hold C', 3.6); b.odin = true; }
      if (!b.past && d < .15) { b.past = true; Q.low = null; g.sound.hiss({ d: .7, f: 2600, q: .5, g: .05 }); if (g.crouch > .5) { Q.ducked++; Q.hud.note('Nicely done', 1.4); g.sound.tone(660, { d: .5, g: .02, wet: 1 }); } else { Q.hud.note('Leaves!', 1.4); g.leaves_(13); } }
    }
  };
  Q.finish = g => {
    if (!Q.on) return; Q.on = false; Q.hud.end(); const n = Q.got, b = Q.bumps;
    result(g, 'boat', crossing(n, b), n + ' of ' + Q.all.length + ' lights · ' + (b ? b + (b === 1 ? ' bump' : ' bumps') : 'not one bump'));
  };
  Q.show(false);
  return Q;
}
