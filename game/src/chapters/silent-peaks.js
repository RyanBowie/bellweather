import { buildPeaks, boats, pathX, pathY, height, Z0, END, GATE, HOLLOW, CLOUDS, SINK, LOBES, ROCKS } from './silent-peaks-map.js';
import { makeLeaves } from '../foliage.js';
import { makeRibbon } from '../engine.js';
import { REELS, playReel, readyReel } from '../film.js';
import { makeTrail } from '../trail.js';
import { makeSnow, makeFlakes, makeDrift, makeCloudSea } from '../snow.js';
// Chapter 6. Dialogue follows docs/SCRIPT.md word for word. No music. s is metres walked north and up.
const smooth = (x, a, b) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k, SCENE = 16, STOP = 30.8, FELL = [25.35, .95], NEAR = -2.33;
export function place(s, u = 0, y = 0) { const a = Math.atan2(-(pathX(s + .2) - pathX(s - .2)), .4); return { x: pathX(s) + Math.cos(a) * u, y, z: Z0 - s - Math.sin(a) * u, a }; }
const ground = (s, u = 0) => { const p = place(s, u); return height(p.x, p.z) - SINK; }, Yh = ground(...HOLLOW);
export const peaks = {
  title: 'Silent Peaks', first: SCENE, rocks: ROCKS, end: END, place, slopes: true, crunch: true, spawn: [0, STOP - 1.2, HOLLOW[0], HOLLOW[0] + 1.2], weather: 'day', boats, song: 'none', quiet: true, pace: .92, map: E => buildPeaks(E),
  floor: ground, gaze: s => pathY(s + 1.3) + .02, lift: s => .08 - .10 * smooth(s, 32, 36),
  build(E, view, kit, fx) {
    this.fx = fx; this.view = view; view.scene.traverse(o => { if (o.name && !/^District|Opaque/.test(o.name) && o.isMesh) o.visible = false; }); const U = view.u, T = E.kit.textures; U.mist.value = 0; view.settings.shafts.value = .6;
    // The gold goes under the snow. After the storm it lies on top, more of it than ever.
    { const ground = (x, z) => height(x, z) + .012; this.early = makeTrail(E, view, { place, from: -3, to: 17, per: 34, wide: .6, ground, show: s => .85 * (1 - smooth(s, 3.5, 15)) * (.45 + .55 * Math.sin(s * 1.7) ** 2) }); this.late = makeTrail(E, view, { place, from: 24.5, to: GATE + 1.5, per: 46, wide: .62, ground, show: s => .45 + .55 * smooth(s, 30, 52) }); }
    this.ribbon = makeRibbon(E, view); this.snow = makeSnow(E, view, { height, place, end: END, z0: 40, z1: Z0 - 74 }); makeLeaves(E, view, LOBES); this.flakes = makeFlakes(E, view); this.sea = makeCloudSea(E, view, CLOUDS, 0); const h = place(...HOLLOW); this.drift = makeDrift(E, view, h.x, Yh, h.z, .92, height, 2.38);
    // His scarf, wrapped round somebody else.
    { const p = kit.loose(), R = 0xc4241c, D = 0x9c1a16, G = 0xf0b850; const ring = (a, z, r, k) => [Math.sin(a) * r, Math.cos(a) * r * k, z];
      // Wound round and round him: a bundle, with a rolled edge where his face looks out.
      p.grid(72, 30, (u, v) => { const a = u * 6.2832, q = 1 - v, z = -.165 + .225 * q, r = .130 * Math.pow(Math.max(0, Math.sin(Math.min(1, q * 1.25) * 1.5708)), .62) * (1 - .10 * Math.max(0, q - .8) * 5), w = Math.pow(Math.abs(Math.sin(q * 10.5 + a * .5)), .5); return ring(a, z, r * (.93 + .09 * w), .97); }, R, 0);
      for (const w of [-1, 1]) p.grid(40, 8, (u, v) => ring(w * u * 6.2832, .062 - .13 * v, .104 * (1 - v * v), .97), D, 0); // the lining, so there is no snow behind his face
      p.grid(72, 14, (u, v) => { const a = u * 6.2832, b = v * 6.2832, w = .026 * (1 + .14 * Math.sin(a * 5 + b * 2)); return ring(a, .058 + Math.sin(b) * w, .096 + Math.cos(b) * w, .97); }, R, 0); p.path(72, u => ring(u * 6.2832, .082, .086, .97), .0042, G, 0, 6); p.ball(.02, -.118, .078, .034, .028, .026, D, 0, 16, 10);
      for (const [x, l] of [[-.045, .20], [.060, .15]]) p.grid(6, 12, (u, v) => { const w = .060 * (1 + .5 * v); return [.02 + x * v * 1.6 + (u - .5) * w, -.124 + .010 * Math.sin(v * 8 + u * 3), .085 + l * v]; }, D, 0); this.nest = kit.add(p); this.nest.visible = false; }
  },
  before(t, dt, s, g) { void t; void dt; void s; void g; },
  // How the weather stands. Everything eases towards these.
  sky: { white: .006, fall: .10, wind: [-.35, -.55, .25], dawn: 0, dusk: 0, sea: 0 },
  update(t, dt, s, g) {
    this.late.mesh.visible = this.mode === 'morning'; this.early.mesh.visible = !this.late.mesh.visible; const U = this.view.u, S = this.view.settings, W = this.now ||= { ...this.sky, wind: [...this.sky.wind] }, m = this.mode, P = g.pip.pos, h = g.hero, go = (k, v, r = 1.1) => { W[k] += (v - W[k]) * (1 - Math.exp(-dt * r)); }; let q;
    if (m === 'walk') { const k = smooth(s, 15, 30); q = { white: mix(.006, .155, k * k), fall: mix(.12, 1, k), wind: [mix(-.35, -5.6, k), mix(-.55, -1.7, k), mix(.25, 3.0, k)], dawn: 0, dusk: .30 * k, sea: 0 }; }
    else if (m === 'film') q = { white: this.whiteout ?? .075, fall: this.hush ? .02 : .95, wind: [-5.2, -1.6, 2.6], dawn: 0, dusk: this.night ?? .34, sea: 0 };
    else { const k = smooth(s, 35.5, 40) * (1 - smooth(s, 43.5, 48)); q = { white: .004 + .16 * k, fall: .05 * (1 - smooth(s, 40, 46)), wind: [-.25, -.40, .15], dawn: 1, dusk: 0, sea: smooth(s, 36, 43) }; }
    const r = this.snap ? 99 : 1.1; this.snap = false; for (const k of ['white', 'fall', 'dawn', 'dusk', 'sea']) go(k, q[k], k === 'white' && m === 'film' ? 2.2 : r); for (let i = 0; i < 3; i++) W.wind[i] += (q.wind[i] - W.wind[i]) * (1 - Math.exp(-dt * r));
    U.white.value = W.white; U.dawn.value = W.dawn; S.dusk.value = W.dusk; this.flakes.amount.value = W.fall; const gust = 1 + .28 * Math.sin(t * .8) + .16 * Math.sin(t * 2.3); this.flakes.wind.set(W.wind[0] * gust, W.wind[1], W.wind[2] * gust); this.flakes.update(dt); this.sea.show.value = W.sea; this.sea.mesh.visible = W.sea > .01;
    this.snow.update(U.paws.value, h.pos.y, dt, m === 'walk' ? .5 * smooth(s, 20, 30) : 0); g.sound.level.rain = 0; const blow = Math.hypot(...W.wind); if (!g.filming) g.sound.level.wind = this.hush ? .03 : .10 + .24 * blow + .10 * Math.sin(t * .7) * blow / 5;
    // Where he rides, and which way he looks out.
    if (this.carried) { const B = g.B.cat.root.children[0], v = h.pos.clone().set(-.06, 2.30, -.12); B.updateWorldMatrix(true, false); v.applyMatrix4(B.matrixWorld); P.set(v.x, v.y + .10 + .006 * Math.sin(t * 2.1), v.z); g.pip.yaw = h.yaw + Math.PI * .72; g.pip.pitch = .16 + .05 * Math.sin(t * .9); g.pip.roll = 0; }
    else if (this.lie) { P.set(this.lie.x, this.lie.y, this.lie.z); g.pip.yaw = this.lie.yaw; g.pip.pitch = this.lie.pitch || 0; g.pip.roll = this.lie.roll || 0; if (this.nested) { this.nest.position.set(P.x, P.y, P.z); } } else g.pip.roll *= 1 - Math.min(1, dt * 3);
    if (!this.carried && this.nested) this.nest.visible = true; if (this.carried) this.nest.visible = true;
    const R = this.ribbon, sn = Math.sin(h.yaw), cs = Math.cos(h.yaw), f = g.pip.yaw; if (this.untied) R.a = R.b = null; else { const c = g.lead?.curl || 0; R.a = { x: h.pos.x + sn * .26, y: h.pos.y + .56 - .30 * c, z: h.pos.z + cs * .26 }; R.b = { x: P.x - Math.sin(f) * .2, y: P.y + .01, z: P.z - Math.cos(f) * .2 }; R.low = Math.max(ground(s, 0), ground(Z0 - P.z, 0)) + SINK + .02; } R.lay = m === 'film' ? 1 : 0; R.ground = height; R.update(t);
    g.pip.ground = -30; g.pip.pool = 0; g.pip.snug = this.nested ? 1 - .6 * (this.fin || 0) : this.lie ? .42 : 0; g.pip.shut = this.lie && g.pip.ail > .9 ? 1 : 0; if (g.pip.shut && !this.nested && g.pip.visible) { const k = .7 + .3 * Math.sin(t * 1.3), f = g.pip.yaw; const X = P.x + Math.sin(f) * .03 + (this.spark?.x || 0), Y = P.y + (this.spark?.y ?? .075), Z = P.z + Math.cos(f) * .03 + (this.spark?.z || 0); this.fx.dot(X, Y, Z, .045, 0xffa830, .35 * k, 0); this.fx.dot(X, Y, Z, .012, 0xffe0a0, k, 0); } if (this.nested) { const w = g.pip.yaw, c = Math.cos(g.pip.pitch) * .028; this.nest.position.set(P.x - Math.sin(w) * c, P.y - Math.sin(g.pip.pitch) * .028, P.z - Math.cos(w) * c); this.nest.rotation.set(-g.pip.pitch, g.pip.yaw, g.pip.roll, 'YXZ'); } this.puffs = (this.puffs || []).filter(d => { d.a -= dt * 1.1; d.v[1] -= 3.4 * dt; for (let i = 0; i < 3; i++) d.p[i] += d.v[i] * dt; fx_(this.fx, d); return d.a > 0; });
  },
  dig(p, n = 14) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, k = .3 + Math.random() * .9; this.puffs.push({ p: [p.x + (Math.random() - .5) * .2, p.y + .06, p.z + (Math.random() - .5) * .2], v: [Math.cos(a) * k, .7 + Math.random() * 1.1, Math.sin(a) * k], a: .9, r: .03 + Math.random() * .05 }); } },
  async story(g, from) {
    const { ui, sound, pip, act } = g, say = (t, face, who = 'Ember') => ui.say(t, { who, face }), F = ground, near = (ds, y, u = 0, look = 'cat') => () => ({ s: g.s + ds, u: g.u + u, y: F(g.s) + y, look, near: 1 }), film = on => document.body.classList.toggle('bars', on), H = place(...HOLLOW), collar = g.B.cat.collar;
    sound.musicOn = false; sound.song = 'none'; sound.purr(0); pip.visible = true; g.lying = false; act(null); g.goal = null; pip.roll = 0; this.carried = this.lie = this.nested = null; this.nest.visible = false; if (collar) collar.visible = true; this.untied = false; this.hush = false; this.whiteout = this.night = undefined; this.drift.grow.value = this.drift.ember.value = this.drift.hole.value = 0; this.snow.clear(); this.snap = true; this.puffs = []; film(false); this.ribbon.length = 3.2;
    this.mode = from < 17 ? 'walk' : from < 18 ? 'walk' : 'morning'; const fade = s => { pip.ail = .52 * smooth(s, 7, 23) + .16 * smooth(s, 23, 29); pip.light = 1 - .62 * smooth(s, 7, 24) - .22 * smooth(s, 24, 29); pip.sparkle = 1 - .85 * smooth(s, 7, 22); };
    if (from < 18) {
      readyReel('light');
      g.shot = null; g.control = true; g.cap = STOP; g.low = 0; g.free = false; let slip = null;
      // Ahead; then beside; then a little way behind; then nowhere you can see.
      g.pipAt = t => { fade(g.s); if (g.s > 27.0) { slip ||= t; return { s: FELL[0], u: FELL[1], y: F(...FELL) + SINK + .05, look: 'ahead' }; } const k = smooth(g.s, 8, 17), b = smooth(g.s, 17.5, 25), m = g.speed > .2 ? 1 : .6; return { s: g.s + mix(mix(2.5 * m, .25, k), -1.55, b), u: mix(.35 + .35 * Math.sin(t * .63), .72, k), y: F(g.s, .3) + mix(1.02, .62, smooth(g.s, 10, 26)) + (.12 - .08 * k) * Math.sin(t * mix(1.6, .9, k)), look: k < .5 && g.speed < .2 ? 'cat' : 'ahead' }; };
      if (from < 17) {
        g.until(() => g.s > 1.6).then(async () => { await g.bark('What is it?', 3.0); await g.until(() => g.s > 5.2); act({ yaw: .12, pitch: -.05 }); await g.bark('It’s all over you.', 3.2); act(null); await g.until(() => g.s > 10.2); await g.bark('Bramble? I can’t see the gold any more.', 4.0); await g.until(() => g.s > 14.6); await g.bark('Skyfish keep each other bright. That’s why there’s always lots of us.', 5.4); await g.until(() => g.s > 19.6); await g.bark('I’m all right. I’m just saying.', 4.0); });
        // For the first time, Bramble is the one who stops and waits.
        await g.until(() => g.s > 22.2); g.control = false; const s0 = g.s, back = g.pipAt; g.pipAt = t => ({ s: s0 - 2.7 + .1 * Math.sin(t), u: -.42, y: F(s0 - 2.7, .4) + .46, look: 'ahead' }); act({ yaw: -.95, pitch: .06 }); g.shot = () => ({ eye: [s0 + 1.75, .55, F(s0) + .84], look: [s0 - .6, -.32, F(s0) + .44], fov: 44, blur: 1.4, focus: 1.9 }); await g.wait(2.2); g.pipAt = () => ({ s: s0 - .30, u: -.60, y: F(s0, .4) + .52, look: 'cat' }); await g.wait(3.3); act({ yaw: -.55, pitch: .18 }); await g.wait(1.5); act(null); g.goal = null; g.shot = null; g.pipAt = back; g.control = true; await g.until(() => g.s > STOP - 1.3); g.save(17);
      }
      // The ribbon goes slack behind him.
      this.ribbon.length = 9; await g.until(() => g.s >= STOP - .04); g.control = false; await g.wait(1.4); act({ yaw: .7, pitch: 0 }); await g.wait(1.0); act({ yaw: -.7, pitch: 0 }); await g.wait(1.2); sound.tap(0, .30); sound.tap(.62, .26); await g.wait(2.9); act({ yaw: -.2, pitch: -.05 });
      // There is no third tap. Two calls, and nothing comes back.
      ui.prompt(true); await g.meowed(9); await g.wait(2.4); await g.meowed(6); ui.prompt(false); await g.wait(1.6); act(null); g.goal = null;
      // ---- The smallest light: the animated scene when there is one, or this staging of it.
      const reel = this.reel || (REELS.light.ready && REELS.light.src); let shown = null; if (reel) { await g.fade(true); g.filming = true; shown = await playReel('light', { sound, src: reel, isPaused: () => ui.open || document.hidden }); g.filming = false; g.fade(false); }
      if (shown?.ok) { this.hush = true; this.mode = 'film'; this.night = 1; this.snap = true; await g.wait(.8); for (let i = 0; i < 3; i++) { sound.tap(0, .30 + .06 * i); await g.wait(1.15); } ui.prompt(true); await g.meowed(12); ui.prompt(false); await g.wait(1.4); await g.fade(true); shown.release(); await g.wait(1.9); g.save(18); } else {
      film(true); this.mode = 'film'; this.whiteout = .085; const back = F(28.4), lieAt = { ...place(...FELL), yaw: 2.0, roll: 1.25, pitch: -.12 }; lieAt.y = F(...FELL) + SINK + .035; this.lie = lieAt; g.pipAt = null; pip.ail = 1; pip.light = .05; pip.sparkle = .02;
      g.shot = () => ({ eye: [31.6, -3.6, back + 3.0], look: [28.2, .45, back + .25], fov: 40 }); g.cut = true; await g.moveCat(STOP, .1, Math.PI, 1.7); g.moveCat(26.05, .78, Math.PI, 8.6); await g.wait(4.4);
      g.shot = () => ({ eye: [27.9, 1.35, F(27.9) + .42], look: [25.4, .82, F(25.4) + .16], fov: 40, blur: 1.6, focus: 2.4 }); g.cut = true; await g.wait(4.4);
      // A small grey fish, with a spark no bigger than a grain of rice.
      g.shot = () => ({ eye: [FELL[0] - .62, FELL[1] - .52, lieAt.y + .30], look: [FELL[0] + .03, FELL[1] + .02, lieAt.y + .015], fov: 32, blur: 3, focus: .85 }); g.cut = true; act({ pitch: .55, dip: .30 }); await g.wait(4.6);
      // He digs a hollow with his back to the wind.
      g.s = HOLLOW[0] - .10; g.u = HOLLOW[1] - .15; g.yaw = 2.2; g.cut = true; g.shot = () => ({ eye: [HOLLOW[0] - 2.0, -.35, Yh + .82], look: [HOLLOW[0] + .1, HOLLOW[1] - .05, Yh + .30], fov: 38, blur: 1.4, focus: 2.6 }); act({ pitch: .42, dip: .28 }); for (let i = 0; i < 7; i++) { act(i % 2 ? { up: [.62, 0], out: [.42, -.12], pitch: .42, dip: .28 } : { up: [0, .62], out: [-.12, .42], pitch: .42, dip: .28 }); await g.wait(.26); this.dig(place(HOLLOW[0] - .28, HOLLOW[1] - .42, Yh + SINK)); sound.scoop(.8); await g.wait(.24); } act({ up: [0, 0], out: [0, 0], pitch: .1, dip: 0 }); await g.wait(.8);
      // The scarf comes off.
      const by = (r, f, y) => ({ ...place(HOLLOW[0] - Math.sin(NEAR) * -r + Math.cos(NEAR) * f, HOLLOW[1] + Math.cos(NEAR) * r - Math.sin(NEAR) * f), y: Yh + y }); if (collar) collar.visible = false; this.untied = true; this.nested = true; sound.whoosh(.05, .3); const inScarf = by(.42, .16, .165); this.lie = { ...inScarf, yaw: .35, pitch: .22, roll: .0 }; g.shot = () => ({ eye: [HOLLOW[0] - 1.35, .62, Yh + .62], look: [HOLLOW[0] + .02, HOLLOW[1] - .16, Yh + .34], fov: 50, blur: 2.2, focus: 1.5 }); g.cut = true; act({ pitch: .5, dip: .22, yaw: .2 }); await g.wait(3.6);
      // And he curls round him.
      act({ curl: 1, sleep: 1, pitch: .30, dip: .10, yaw: -1.0 }); await g.moveCat(HOLLOW[0], HOLLOW[1], NEAR + 2 * Math.PI, 2.2) /* the way round that keeps his head clear of the rock */; await g.wait(1.6); g.shot = () => ({ eye: [HOLLOW[0] - 2.5, -.75, Yh + 1.05], look: [HOLLOW[0] + .1, HOLLOW[1] - .1, Yh + .32], fov: 38, blur: 1.0, focus: 3.3 }); act({ blink: 1 }); await g.wait(1.4);
      act({ curl: 1, sleep: 1, pitch: .62, dip: .30, yaw: -1.0, blink: 1 }); await g.tween(7.5, k => { this.drift.grow.value = 1.32 * smooth(k, 0, 1); this.whiteout = .085 + 1.4 * Math.pow(smooth(k, .45, 1), 2); }); await g.wait(1.3); await g.fade(true);
      // Black. Then, very low, a purr.
      this.hush = true; this.night = 1; this.whiteout = 0; this.snap = true; g.B.cat.root.visible = false; await g.wait(1.8); sound.purr(.8); g.shot = () => ({ eye: [HOLLOW[0] - 2.7, -.55, Yh + .95], look: [HOLLOW[0], HOLLOW[1] - .05, Yh + .36], fov: 34 }); g.cut = true; pip.visible = false; await g.wait(2.6); g.fade(false); let glow = 0; const beat = g.until(() => { this.drift.ember.value = glow * (.62 + .38 * Math.sin(g.t * 2.1)); return this.woke; }); this.woke = false; await g.tween(9, k => { glow = .9 * smooth(k, 0, 1); }); await g.wait(1.4); for (let i = 0; i < 3; i++) { sound.tap(0, .30 + .06 * i); await g.wait(1.15); }
      ui.prompt(true); await g.meowed(12); ui.prompt(false); await g.tween(1.8, k => { glow = .9 + .7 * k; }); await g.wait(1.6); await g.fade(true); this.woke = true; await beat; pip.visible = true; film(false); g.save(18); }
    }
    if (from < 19) {
      // Morning. Two faces look out of a snowdrift.
      this.mode = 'morning'; this.hush = false; this.night = this.whiteout = undefined; this.snap = true; this.drift.ember.value = 0; this.drift.grow.value = .46; this.drift.hole.value = 1; this.untied = true; this.nested = true; if (collar) collar.visible = false; sound.purr(.25); g.control = false; g.free = false; g.s = HOLLOW[0]; g.u = HOLLOW[1]; g.yaw = 2.38; act({ curl: 1, sleep: 1, pitch: -.02, yaw: .05, blink: 0 }); Object.assign(g.lead, { curl: 1, sleep: 1 }); pip.ail = .10; pip.light = .75; pip.sparkle = .5; g.B.cat.root.visible = true;
      const f = [Math.cos(2.38), -Math.sin(2.38)], rt = [Math.sin(2.38), Math.cos(2.38)], q = (a, b) => place(HOLLOW[0] + f[0] * a + rt[0] * b, HOLLOW[1] + f[1] * a + rt[1] * b), up = q(.46, .43); this.lie = { ...up, y: Yh + .335, yaw: Math.PI + 2.38 + .1, pitch: .16 }; g.shot = () => ({ eye: [HOLLOW[0] - 1.95, HOLLOW[1] - 1.75, Yh + .92], look: [HOLLOW[0] - .13, HOLLOW[1] - .38, Yh + .46], fov: 33, blur: 2.8, focus: 2.45 }); g.cut = true; await g.wait(.5); g.fade(false); await g.wait(3.4); act({ yaw: -.35, pitch: .10 }); await say('I said skyfish keep each other bright.', 'pip'); await g.wait(.8); act({ yaw: -.42, pitch: .16 }); await say('I don’t think it has to be skyfish.', 'pip-happy');
      // He licks the top of his head, which knocks him over.
      await g.wait(.5); act({ yaw: -.55, pitch: .40, dip: .16 }); await g.wait(.9); act({ pitch: .12, dip: .06 }); sound.hiss({ d: .22, f: 1300, q: .7, g: .07 }); const L = this.lie, y0 = L.y; await g.wait(.22); await g.tween(.55, k => { L.roll = -1.5 * k * k; L.y = y0 - .05 * k; }); sound.scoop(.6); pip.sparkle = 2; await g.wait(1.5); await g.tween(.9, k => { L.roll = -1.5 * (1 - k); L.y = y0 - .05 + .05 * k; }); act({ yaw: -.2, pitch: .05, dip: 0 }); await g.wait(1.3); await g.fade(true); g.save(19);
    }
    {
      // The last climb.
      this.mode = 'morning'; this.snap = true; sound.purr(0); this.lie = null; this.carried = this.nested = true; this.untied = true; if (collar) collar.visible = true; act(null); g.goal = null; g.lead = null; g.s = HOLLOW[0] + 1.2; g.u = 0; g.yaw = 0; this.drift.grow.value = .5; this.drift.hole.value = 1; pip.ail = 0; pip.light = .9; pip.sparkle = .12; g.shot = null; g.cut = true; g.control = true; g.low = HOLLOW[0] + 1.1; g.cap = END; g.pipAt = null; this.pace = .92; await g.wait(.3); g.fade(false);
      g.until(() => g.s > 33).then(async () => { await g.bark('Can I tell you something? I was the first one down this year.', 5.0); await g.until(() => g.s > 46.5); await g.bark('I wanted to be first. It’s much better being second and having you there.', 5.6); /* He tries the bent fin. It opens all the way, and he doesn't mention it. */ await g.wait(.8); pip.sparkle = 2.4; await g.tween(1.1, k => { this.fin = k * k * (3 - 2 * k); }); await g.wait(1.3); await g.tween(1, k => { this.fin = 1 - k; }); });
      await g.until(() => g.s >= END - .04); g.control = false; act({ pitch: -.22 }); const y = F(END); g.shot = () => ({ eye: [END - 4.4, -2.1, y + .62], look: [GATE + .4, .20, y + 1.75], fov: 46 }); await g.wait(6.2); await g.fade(true); g.save(20);
    }
    act(null); g.finish();
  }
};
const fx_ = (fx, d) => fx.dot(d.p[0], d.p[1], d.p[2], d.r, 0xf4f8ff, d.a * .8, 0);
