import { buildMarket, boats, FISH } from './lantern-market-map.js';
import { regrow, seams, makeGrass } from '../foliage.js';
import { skyfish, makeRibbon } from '../engine.js';
// Chapter 2. Dialogue follows docs/SCRIPT.md word for word. s is metres walked from the step, u metres right of centre.
const Z0 = 26.8, END = 38.6, STALLS = [[5.2, -2.05, 1.25], [7.6, 2.05, 1.2], [9.9, -2.1, 1.35], [12.2, 2.05, 1.15], [14.4, -2.05, 1.2], [16.9, 1.95, 1.25]];
// The crowd that comes between them: who, when, how fast and by what route. REST is where each one stops to shop.
const CROWD = [
  ['a', 1.18, 1.21, [[17.2, -1.9], [20.4, -1.75], [21.9, -.7], [22.6, .9], [24.2, 1.1], [25.3, 1.35], [25.6, 1.95]]],
  ['b', .80, 1.54, [[17, 1.8], [20.2, 1.75], [21.7, 1.5], [22.5, .3], [23.2, -1.2], [24, -1.5], [24.3, -1.95]]],
  ['c', 2.47, 1.55, [[16.2, -1.7], [19.6, -1.85], [21.5, -1.3], [22, .2], [23.4, .3], [25.6, -1.1], [26.8, -1.4], [27.1, -1.95]]],
  ['d', 1.27, 1.37, [[18.6, -1.95], [18.9, -1], [17.6, -.2], [17.8, 1.2], [18.4, 1.9]]],
  ['e', .30, 1.49, [[21.4, 1.95], [21.75, 1.2], [21.5, -.2], [22.2, -1.3], [23, -.6], [23, .9], [23.2, 1.95]]]];
const E90 = Math.PI / 2, REST = { a: [25.6, 1.95, E90], b: [24.3, -1.95, -E90], c: [27.1, -1.95, -E90], d: [18.4, 1.9, E90], e: [23.2, 1.95, E90] };
export function place(s, u = 0, y = 0) { return { x: u, y, z: Z0 - s, a: 0 }; }
const smooth = (x, a, b) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const market = {
  title: 'Lantern Market', first: 3, end: END, place, spawn: [0, 20.6, 31.2], weather: 'night', boats, song: 'market',
  map: E => buildMarket(E), floor: s => .2 * (1 - smooth(s, 2.25, 2.55)),
  // Who is out tonight. Stallholders stand behind their counters; everyone else is shopping.
  people({ cast, world }, E) {
    const R = E.residents, like = (n, o) => ({ ...R[n], ...o }), P = this.cast = {}, facing = side => -side * Math.PI / 2, keeper = (name, look, s, side, du = 0) => { P[name] = cast(look, { x: side * 4.08, y: .62, z: Z0 - s + du, yaw: facing(side) }); }, guest = (name, look, s, u, yaw, rest) => { P[name] = cast(look, { x: u, z: Z0 - s, yaw }); P[name].actor.rest = !!rest; };
    keeper('fruit', R.Yuzu, 5.2, -1); keeper('hats', R.Sora, 7.6, 1, .3); keeper('soup', R.Mochi, 9.9, -1, -.35); keeper('fish', R.Nori, 12.2, 1); keeper('grill', like('Nori', { scarf: 0xd9772e, size: .28 }), 14.6, -1, -.6); keeper('lights', like('Yuzu', { scarf: 0xc63a32, size: .272 }), 16.9, 1, .1); keeper('pots', R.Kumo, 19.1, -1); keeper('buns', like('Mochi', { scarf: 0xb83a34, size: .285 }), 33.6, 1);
    guest('a', like('Sora', { scarf: 0x7a4fa0, size: .25 }), 9.3, -1.72, -E90); guest('b', like('Kumo', { scarf: 0x2c7d80, size: .29 }), 12.9, 1.85, 1.35); guest('c', like('Mochi', { scarf: 0xe0912f, size: .235 }), 15.2, -1.9, -1.2, 1); guest('d', like('Yuzu', { scarf: 0x2f4470, size: .3 }), 18.6, -1.95, -1.9); guest('e', like('Nori', { scarf: 0x7a3a5e, size: .275 }), 21.4, 1.95, 1.75);
    P.solaire = cast(R.Solaire, { x: -2.3, z: Z0 - 31.3, yaw: 1.45 }); P.stanley = cast(R.Stanley, world.stanley);
  },
  build(E, view, kit, fx) {
    this.fx = fx; this.view = view; this.ribbon = makeRibbon(E, view); this.paper = skyfish(E, view, FISH.length, true); this.hold = new E.Group();
    view.u.soak.value = 1; regrow(E, view, { from: p => p.z < -10 ? 7 : 4 }); this.grass = makeGrass(E, view, seams(E.stage, [-7, 7, -16, 34], { count: 9000, reach: .22, tall: .85 }));
  },
  update(t, dt, s, g) {
    this.grass.update(g.eye);
    const o = this.hold, P = g.pip.pos; for (let i = 0; i < FISH.length; i++) { const f = FISH[i], near = g.pip.visible ? Math.max(0, 1 - Math.hypot(P.x - f.x, P.y - f.y, P.z - f.z) / .7) : 0; f.push = (f.push || 0) + (near - (f.push || 0)) * Math.min(1, dt * 5); o.position.set(f.x + .02 * Math.sin(t * .8 + i), f.y, f.z); o.rotation.set(f.flat ? 1.45 : .05 * Math.sin(t + i * 1.7), f.yaw + (f.flat ? 0 : .25 * Math.sin(t * .5 + i * 2.1) + f.push * 1.6 * Math.sin(t * 6 + i)), 0, 'YXZ'); o.scale.set(.118 * f.s, .134 * f.s, .075 * f.s); o.updateMatrix(); this.paper.setMatrixAt(i, o.matrix); } this.paper.instanceMatrix.needsUpdate = true;
    const R = this.ribbon; if (this.tied) { const h = g.hero, sn = Math.sin(h.yaw), cs = Math.cos(h.yaw), f = g.pip.yaw; R.a = { x: h.pos.x + sn * .26, y: h.pos.y + .56, z: h.pos.z + cs * .26 }; R.b = { x: P.x - Math.sin(f) * .2, y: P.y + .01, z: P.z - Math.cos(f) * .2 }; } R.update(t);
    g.sound.level.rain = 0; const hush = this.lost ? .12 : 1 - .7 * smooth(s, 33, 37.5); this.hush = (this.hush ?? 1) + (hush - (this.hush ?? 1)) * Math.min(1, dt * 1.3); g.sound.crowd(dt, g.filming ? 0 : this.hush);
  },
  tie(g) { this.tied = true; this.ribbon.length = 3.2; void g; },
  // With a ribbon on, he tests it. Then he tests it again.
  test(g, times) { let n = 0, out = false, at = 0; g.follow(); g.pipAt = t => { if (n < times) { if (!at) at = t + .4; if (t > at) { out = !out; at = t + (out ? 1.5 : 1.7); if (out) g.wait(.62).then(() => { g.sound.tone(520, { d: .12, g: .05, to: 700, type: 'triangle', wet: .3 }); g.jolt = 1; }); else n++; } return out ? { s: g.s + 3.35, u: .5 * Math.sin(n * 2.4), y: 1.1, look: 'ahead' } : { s: g.s + 1.15, u: .1, y: .8, look: 'cat', near: 1 }; } const m = g.speed > .2; return { s: g.s + (m ? 2.3 + .5 * Math.sin(t * .8) : 1.5), u: .3 + .4 * Math.sin(t * .63), y: .95 + .15 * Math.sin(t * 1.1), look: m ? 'ahead' : 'cat', spin: Math.max(0, g.joy || 0) }; }; },
  async story(g, from) {
    const { ui, sound, pip, act } = g, C = this.cast, say = (t, face, who = 'Pip') => ui.say(t, { who, face }), near = (ds, y, u = 0) => () => ({ s: g.s + ds, u: g.u + u, y, look: 'cat', near: 1 });
    sound.song = 'market'; sound.thin = false; this.lost = false; pip.visible = true; sound.musicOn = true;
    if (from < 4) {
      g.shot = null; g.follow(); g.control = true; g.cap = 20.7; let stop = -1;
      g.pipAt = t => { if (g.idle > 2.2) return { s: g.s + 1.2, u: .15, y: .85, look: 'cat' }; let i = STALLS.findIndex(q => q[0] > g.s - .3); if (i < 0 || g.s < 1.4) return { s: g.s + 2.1, u: .3 * Math.sin(t), y: 1.05, look: 'ahead' }; const q = STALLS[i]; if (q[0] - g.s > 4.2) return { s: g.s + 2.6, u: .7 * Math.sin(t * 1.3), y: 1.1, look: 'ahead' }; if (stop !== i) { stop = i; pip.sparkle = 2; } return { s: q[0] + .35 * Math.sin(t * 1.9), u: q[1] + .15 * Math.cos(t * 1.4), y: q[2] + .12 * Math.sin(t * 2.3), look: 'side', side: Math.sign(q[1]) }; };
      g.until(() => g.s > 5.6).then(() => g.bark('What’s that? What’s that? Is that one a hat?', 3.6)); g.until(() => g.s > 9).then(() => g.bark('Bramble. Bramble. They have soup.', 3.4)); g.until(() => g.s > 15).then(() => g.bark('That lantern looks like me. That one looks like you, but round.', 4.6));
      await g.until(() => g.s >= 20.6); g.control = false; ui.bark(null);
      // Pip swims in among a hundred paper fish. The crowd closes. When it clears, there are only paper fish.
      g.pipAt = t => ({ s: 22.2 + .5 * Math.sin(t * 1.1), u: 2.55 + .2 * Math.sin(t * 1.7), y: 1.55 + .22 * Math.sin(t * 1.4), look: 'ahead' }); act({ yaw: -.55, pitch: -.1 }); g.shot = () => ({ eye: [18.85, .32, .9], look: [22.5, 1.72, 1.02], fov: 52 }); pip.sparkle = 3; sound.sparkle(); await g.wait(3.4);
      // Everyone walks inside the street: around the poles, the stalls, Bramble and each other. Delay and pace keep them apart.
      this.lost = true; sound.thin = true; for (const [n, delay, pace, pts] of CROWD) g.wait(delay).then(() => g.stroll(C[n], pts, pace, REST[n][2])); await g.wait(4.1); g.pipAt = t => ({ s: 23.4 + .2 * Math.sin(t * 1.3), u: 2.9, y: 1.15, look: 'ahead' }); await g.wait(1.5); pip.visible = false; await g.wait(4.6); act({ yaw: -.5, pitch: -.12 }); await g.wait(1.2); act({ yaw: .5, pitch: 0 }); await g.wait(1.3); act(null); g.save(4);
    }
    if (from < 5) {
      for (const n in REST) { const [q, u, y] = REST[n], A = C[n].actor; if (from === 4) { A.yaw = y; A.rest = false; A.pos.set(u, 0, Z0 - q); } }
      this.lost = true; sound.thin = true; pip.visible = false; g.free = false; g.pipAt = () => ({ s: 31.15, u: -3.0, y: .26, look: 'ahead' }); g.shot = null; g.control = true; g.cap = 27.2;
      // One call for him, a quiet moment, then his taps. It carries on by itself if the player says nothing.
      await g.until(() => g.s > 25.4); ui.prompt(true); await g.meowed(6); ui.prompt(false); await g.wait(1.6); sound.taps(.46, .28); g.cap = 29.6; await g.wait(2.6); sound.taps(.46, .5); await g.until(() => g.s >= 29.55); g.control = false; sound.taps(.4, .8);
      // Under Solaire's table. Solaire is looking at something else entirely.
      const L = Math.PI / 2, two = () => ({ eye: [28.75, -.75, .92], look: [31.2, -1.45, .56], fov: 42 }); pip.visible = true; pip.light = .7; pip.sparkle = .3; Object.assign(pip.pos, { x: -3.05, y: .27, z: Z0 - 30.75 }); g.pipAt = t => ({ s: 30.78, u: -3.05, y: .27 + .01 * Math.sin(t * 9), look: 'side', side: 1, near: 1 }); g.lead_(C.solaire, { yaw: .75, pitch: -.18 }); g.shot = () => ({ eye: [29.3, -1.0, .62], look: [30.95, -2.85, .42], fov: 42 }); await g.moveCat(31.2, -.35, L, 1.8); act({ pitch: .4, yaw: 0 }); await g.wait(1.5);
      this.lost = false; g.pipAt = () => ({ s: 31.02, u: -1.28, y: .70, look: 'side', side: 1, near: 1 }); sound.whoosh(.05, .3); pip.light = 1; pip.sparkle = 2; g.shot = two; act({ pitch: 0, yaw: 0 }); await g.wait(1.1); await say('I waited! I stopped and I waited, but you weren’t behind me!', 'pip');
      g.shot = () => ({ eye: [29.55, -1.15, .74], look: [31.2, -2.0, .58], fov: 38 }); g.lead_(C.solaire, { yaw: 0, pitch: .02 }); await g.wait(.9); await say('He’s been very brave. He only asked for you nineteen times.', 'solaire', 'Solaire'); g.pipAt = () => ({ s: 30.95, u: -1.42, y: .76, look: 'side', side: -1, near: 1 }); await g.wait(.6); await say('Eleven.', 'pip');
      // He pulls down a gold ribbon and ties the two of them together.
      sound.thin = false; g.shot = () => ({ eye: [28.5, -.5, 1.1], look: [31.1, -1.7, .85], fov: 48 }); const R = this.ribbon, P = (s, u, y) => ({ x: u, y, z: Z0 - s }), scarf = () => ({ x: -.35 - .30, y: .56, z: Z0 - 31.2 }), mix = (a, b, e) => ({ x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, z: a.z + (b.z - a.z) * e }); const A = P(31.35, -2.85, 2.1), B = P(31.35, -2.7, 1.0); R.length = 3.2; R.a = A; R.b = B; sound.whoosh(.05, .6); g.lead_(C.solaire, { yaw: -.4, pitch: -.45 }); g.pipAt = () => ({ s: 30.95, u: -1.35, y: .84, look: 'side', side: 1, near: 1 }); await g.wait(.8); g.lead_(C.solaire, { yaw: 0, pitch: .1 }); await g.tween(1.9, k => { const e = k * k * (3 - 2 * k), q = pip.pos; R.a = mix(A, scarf(), e); R.b = mix(B, { x: q.x - .2, y: q.y, z: q.z }, e); }); this.tie(g); sound.sparkle(); act({ pitch: .3, yaw: 0 }); await g.wait(1);
      g.shot = two; act({ pitch: 0 }); await g.wait(.6); await say('There. Now you can look at everything, and he’ll still be there.', 'solaire', 'Solaire');
      act({ pitch: 0, yaw: 0 }); g.shot = () => ({ eye: [29.0, 1.0, 1.25], look: [33.2, .1, .85], fov: 50 }); await g.moveCat(31.2, -.1, 0, .9); g.pipAt = () => ({ s: g.s + 3.3, u: .35, y: 1.1, look: 'ahead' }); await g.wait(1.1); sound.tone(520, { d: .12, g: .06, to: 700, type: 'triangle', wet: .3 }); g.jolt = 1; await g.wait(.5); g.pipAt = () => ({ s: g.s + 3.2, u: .35, y: 1.05, look: 'cat' }); await g.wait(1.5); act(null); C.solaire.lead = null; g.save(5);
    }
    if (from < 6) {
      this.lost = false; this.tie(g); sound.thin = false; g.shot = null; g.control = true; g.cap = 36.4; this.test(g, 4); await g.until(() => g.s >= 36.35); g.control = false; g.free = false; sound.musicOn = false;
      g.pipAt = near(.55, .9, -.75); g.shot = () => ({ eye: [34.55, 1.75, 1.25], look: [39.6, 1.25, 1.5], fov: 50 }); await g.moveCat(36.75, .7, -.72, 1.6); act({ pitch: -.05, yaw: 0 }); await g.wait(1); await say('My sister and I counted them every year. Three hundred, once. Then ninety. Last year, nine.', 'stanley', 'Stanley');
      const pair = () => ({ eye: [39.0, -.25, 1.05], look: [37.6, 1.75, .62], fov: 44 }); g.pipAt = () => ({ s: 38.42, u: 1.22, y: 1.14, look: 'side', side: 1, near: 1 }); pip.sparkle = 2; g.shot = () => ({ eye: [37.72, .35, 1.02], look: [38.42, 2.2, .84], fov: 40 }); await g.wait(1.9); await say('...One.', 'stanley', 'Stanley'); await say('Hello! I’m Pip. I’m quite big for my age.', 'pip-happy'); await say('So I see. Mabel would have liked you. She went up to the bathhouse before the pass froze. That was a long time ago now.', 'stanley', 'Stanley');
      // He straightens the bell, as he always does.
      g.pipAt = () => ({ s: 36.75, u: 2.35, y: 1.12, look: 'cat', near: 1 }); g.shot = pair; await g.moveCat(37.3, 1.55, -.72, 1.6); act({ pitch: -.06, yaw: 0 }); await g.wait(.8); sound.tap(0, .1); act({ pitch: -.16, dip: -.05 }); await g.wait(1); await say('Found that in the gutter, the same stormy night I found you. Never got a note out of either of you.', 'stanley', 'Stanley');
      act({ pitch: .5, dip: .1, yaw: 0 }); await g.moveCat(37.5, 1.75, -.72, .45); sound.hiss({ d: .3, f: 260, g: .09, q: 3 }); await g.wait(1); act({ pitch: .25, dip: 0 }); await g.wait(.6); await say('Go on. Take the little one home.', 'stanley', 'Stanley');
      act(null); sound.song = 'home'; sound.nextNote = 0; sound.musicOn = true; g.pipAt = near(1.3, 1.0, -.3); g.shot = () => ({ eye: [36.6, .1, 1.45], look: [44, -.4, 1.9], fov: 48 }); await g.moveCat(37.7, .5, .4, 1.4); await g.moveCat(40.6, -.4, 0, 3.2); await g.wait(1.6); await g.fade(true); g.save(6);
    }
    g.finish();
  }
};
