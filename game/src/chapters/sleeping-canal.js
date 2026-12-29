import { buildCanal, buildBoat, boats, DECK, WATER, LOOSE } from './sleeping-canal-map.js';
import { regrow, seams, makeGrass } from '../foliage.js';
import { makeRibbon } from '../engine.js';
import { playFilm, preload } from '../film.js';
import { makeTrail } from '../trail.js';
import { makeHeron } from '../heron.js';
import { STAND } from '../pose.js';
import { makeWater, makeMist, makeFall, makeSpray } from '../water.js';
// Chapter 3. Dialogue follows docs/SCRIPT.md word for word. s is metres travelled north from the lane behind the landing.
// While Bramble walks the deck the boat drifts under him: most of the distance is the boat's, a little is his.
const Z0 = 31, ZB = 21, STERN = 3.2, FORE = -1.2, DM = 32, K = (STERN - FORE) / DM, S0 = Z0 - ZB - STERN, END = S0 + DM * (1 + K);
const smooth = (x, a, b) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, drift = s => Math.max(0, Math.min(DM, (s - S0) / (1 + K)));
export function place(s, u = 0, y = 0) { return { x: u, y, z: Z0 - s, a: 0 }; }
export const canal = {
  title: 'Sleeping Canal', first: 6, end: END, place, spawn: [0, S0, END], weather: 'night', boats, song: 'canal', reflect: true, quiet: true, pace: .86, map: E => buildCanal(E), bob: 0,
  // hop lifts him over the rail, and drops him in the canal.
  floor(s) { return (this.hop || 0) + (s < 4.7 ? 0 : (DECK + this.bob) * smooth(s, 4.95, 5.75) + .16 * Math.sin(Math.PI * smooth(s, 4.7, 5.8))); },
  // Look over the landing stones until the boat is clear of them.
  lift: s => .95 * smooth(s, 4.6, 5.8) * (1 - smooth(s, 8.5, 13)),
  ride(s, was) { return drift(s) - drift(was); },
  // Somewhere on the boat, as a distance along the walk. l is metres from its middle, towards the stern.
  on(l) { return Z0 - (ZB - this.D + l); },
  people({ cast }, E) { this.odin = cast({ ...E.residents.Odin, size: .272, build: .98 }, { x: 0, y: DECK, z: ZB + 1.75, yaw: 0 }); this.odinAt = { l: 1.75, u: 0, yaw: 0 }; },
  build(E, view, kit, fx) {
    this.fx = fx; this.view = view; this.D = 0; view.u.mist.value = .034; view.u.calm.value = 1; const see = o => { o.traverse(c => c.layers.enable(5)); return o; };
    const p = kit.loose(); buildBoat(E, p); this.boat = see(kit.add(p)); const t = kit.loose(); this.toy = kit.group(); const eyes = E.kit.teddyFish(t); this.toy.add(kit.add(t)); if (eyes?.finish) { const m = kit.add(eyes); m.position.set(0, .431, .032); this.toy.add(m); } see(this.toy); this.toyAt = { l: 2.45, u: .16, yaw: -.5 };
    // Gold on the landing, and then afloat, either side of the boat.
    this.trail = makeTrail(E, view, { place, from: -4, to: 4.4, per: 40, layers: [5] }); this.afloat = [-1, 1].map(k => makeTrail(E, view, { place, from: 6.5, to: 58, per: 20, wide: .8, show: s => 1 - .86 * smooth(s, END - 4, END - 1.5) * (1 - smooth(s, END + 3.5, END + 7)), side: () => k * 2.0, ground: () => WATER + .012, layers: [5] })); this.heron = makeHeron(E, view, kit); see(this.heron.root); this.wet = 0; this.splash = [];
    this.ribbon = makeRibbon(E, view); see(this.ribbon.mesh); this.odin.rig.root.traverse(c => c.layers.enable(5)); this.see = see; this.water = makeWater(view); this.water.addKoi([[1.9, 20.2, .62], [-1.8, 15.4, .54], [2.3, 9.2, .60], [-2.0, 4.8, .70], [1.7, -.6, .52], [-1.9, -8.4, .62], [2.5, -10.6, .50]]);
    regrow(E, view, { from: p => Math.abs(p.x) + Math.max(0, -p.z - 12), willow: q => q.kind === 0 && Math.abs(q.p.x) < 10, loose: LOOSE });
    // Long grass on both banks.
    const W = this.world = E.stage, bank = (x0, x1, z0, z1, y, count) => seams(W, [x0, x1, z0, z1], { count, y, reach: 99, tall: 1.25, flowers: .02 }); this.grass = makeGrass(E, view, [...bank(-12.5, -7.1, 6, 21, 0, 15000), ...bank(-12.5, -7.9, -14, 4.6, -.1, 13000), ...bank(6.9, 12.5, 5, 19, 0, 15000), ...bank(7.7, 12.5, -11, 3.6, -.05, 12000), ...bank(-14, -4.4, 21, 34, .05, 12000), ...bank(4.4, 14, 19, 34, .05, 12000)]);
    const spots = []; for (let i = 0; i < 44; i++) { const s = i % 2 ? 1 : -1; spots.push([s * (2.2 + (i * 3.7 % 6)), -1.12, 25 - i * 1.25, 5.5 + (i * 2.3 % 4), .9 + (i * 1.7 % 1.5), .17 + (i * .7 % .15)]); } this.mist = makeMist(E, view, spots);
    makeFall(E, view, (u, v) => [6.62 - .40 - .30 * Math.sqrt(v), -.42 - .77 * v * v, 11.4 + (u - .5) * (.20 + .06 * v)], { width: .22, height: .8, speed: 1.9, nu: 6, nv: 14 }); this.spray = makeSpray(fx, this.water, { x: 5.92, y: WATER, z: 11.4, w: .28, d: .22, power: .45 });
    // Where drops fall from: the willows, the gate, the bridge, the boat's lantern pole.
    this.drops = []; this.from = [[-3.6, 1.4, 17.6], [3.9, 1.5, 13.6], [-1.6, 1.44, 12.5], [1.3, 1.44, 12.5], [-4.2, 1.6, 3.4], [2.2, 2.4, -2.2], [-1.1, 2.7, -2.2], [4.3, 1.3, 1.6], [-4.6, 1.2, -9.2], [1.6, 1.2, 21], [-1.7, 1.3, 6.4], [2.0, 1.4, -9]];
  },
  before(t, dt, s, g) {
    this.D = drift(s); this.bob = .012 * Math.sin(t * .9) + .006 * Math.sin(t * 1.7); const z = ZB - this.D, B = this.boat, sway = .010 * Math.sin(t * .7); B.position.set(0, DECK + this.bob, z); B.rotation.set(.004 * Math.sin(t * .8), 0, sway);
    const O = this.odin.actor, o = this.odinAt; O.pos.set(o.u, DECK + this.bob, z + o.l); O.yaw = o.yaw; const T = this.toyAt; this.toy.position.set(T.u, DECK + this.bob + .03, z + T.l); this.toy.rotation.y = T.yaw; this.toy.scale.setScalar(1.15);
    // The bow leaves a long, slow V behind it.
    const v = Math.abs(this.ride(s, g.ps ?? s)) / Math.max(dt, .001); this.pace_ = v; if (v > .25) { this.wake = (this.wake || 0) + dt; if (this.wake > .085) { this.wake = 0; this.flip = !this.flip; const k = this.flip ? 1 : -1; this.view.tide.disturb(k * .30, z - 4.5, .030, .55); this.view.tide.disturb(k * .98, z - 1.8, .012, .5); this.view.tide.disturb(k * .7, z + 4.3, -.014, .6); this.water.ring(k * (.5 + Math.random() * .4), z - 3.9, .55); } }
    this.view.u.vessel.value.set(0, z, 1.25, 5.2);
  },
  update(t, dt, s, g) {
    this.grass.update(g.eye); this.heron.update(t, dt);
    // Wet through: half the cat he was, and dripping.
    { const root = g.B.cat.root, h = g.hero.pos, k = this.wet; this.girth ||= root.scale.x; root.scale.x = this.girth * (1 - .20 * k); this.view.u.puff.value = -.55 * k; this.view.u.drench.value = k; if (k > .05 && Math.random() < dt * 26 * k) this.splash.push({ x: h.x + (Math.random() - .5) * .22, y: h.y + .22 + Math.random() * .3, z: h.z + (Math.random() - .5) * .5, v: [0, 0, 0], r: .014 }); if (this.steam > .02 && Math.random() < dt * 9) this.splash.push({ x: h.x + (Math.random() - .5) * .3, y: h.y + .45, z: h.z + (Math.random() - .5) * .6, v: [0, .22, 0], r: .10, up: 1, a: .16 * this.steam }); }
    this.splash = this.splash.filter(d => { if (!d.up) d.v[1] -= 5.5 * dt; else d.a -= dt * .07; d.x += d.v[0] * dt; d.y += d.v[1] * dt; d.z += d.v[2] * dt; this.fx.dot(d.x, d.y, d.z, d.r, d.up ? 0xf4e6d0 : 0xe2f4f4, d.up ? d.a : .75, 0); return d.up ? d.a > .01 && (d.r += dt * .05) : d.y > (Math.abs(d.x) < 1 ? DECK : WATER); });
    if (!this.seen) { this.seen = true; g.pip.mesh.layers.enable(5); } const fx = this.fx, z = ZB - this.D, l = this.boat.position; fx.dot(-.62, l.y + 1.28, z - 4.36, 1.3, 0xff9a40, .13, 0);
    const W = this.water, near = g.filming ? 0 : 1; this.spray(t, dt); if (Math.random() < dt * 2.6) { const f = this.from[Math.random() * this.from.length | 0]; if (Math.abs(f[2] - g.eye.z) < 16) this.drops.push({ x: f[0] + (Math.random() - .5) * 1.6, y: f[1], z: f[2] + (Math.random() - .5) * 1.2, v: 0 }); }
    this.drops = this.drops.filter(d => { d.v += 7 * dt; d.y -= d.v * dt; if (d.y > WATER) { fx.dot(d.x, d.y, d.z, .022, 0xd8f0ee, .55, 0); return true; } W.ring(d.x, d.z, 1.1, .014); const q = Math.hypot(d.x - g.eye.x, d.z - g.eye.z); if (near && q < 9) g.sound.tone(900 + Math.random() * 1100, { d: .08, g: .016 / (1 + q * .25), to: 2100, wet: 1.6 }); return false; });
    // Ember's own breeze: low over the water, he leaves rings behind him.
    { const p = g.pip.pos, low = p.y - WATER; this.skim = (this.skim || 0) + dt; if (g.pip.visible && low < .95 && Math.abs(p.x) > 1.05 && this.skim > .30 + low * .3) { this.skim = 0; W.ring(p.x, p.z, .75 * (1.05 - low * .7)); } }
    W.update(t, dt, this.pace_ > .2 ? { x: 0, z: z - 3.6 } : null);
    const R = this.ribbon, h = g.hero, P = g.pip.pos; if (!this.untied) { const sn = Math.sin(h.yaw), cs = Math.cos(h.yaw), f = g.pip.yaw, low = g.lying ? .30 : .56; R.a = { x: h.pos.x + sn * .26, y: h.pos.y + low, z: h.pos.z + cs * .26 }; R.b = { x: P.x - Math.sin(f) * .2, y: P.y + .01, z: P.z - Math.cos(f) * .2 }; } R.update(t); g.sound.level.rain = 0;
  },
  burst(x, z, n, k = 1) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = Math.random(); this.splash.push({ x: x + Math.cos(a) * .18 * r, y: WATER + .05, z: z + Math.sin(a) * .18 * r, v: [Math.cos(a) * k * (.3 + r), k * (1.4 + Math.random() * 2.2), Math.sin(a) * k * (.3 + r)], r: .018 + Math.random() * .035 }); } },
  async story(g, from) {
    const { ui, sound, pip, act } = g, say = (t, face, who = 'Ember') => ui.say(t, { who, face }), Y = DECK, on = l => this.on(l), near = (ds, y, u = 0) => () => ({ s: g.s + ds, u: g.u + u, y: Y + y, look: 'cat', near: 1 }), film = () => playFilm('other', { sound, calm: () => g.prefs.calm, isPaused: () => ui.open || document.hidden });
    sound.song = 'canal'; sound.thin = false; sound.nextNote = 0; sound.musicOn = true; pip.visible = true; g.lying = false; preload('other'); this.hop = this.wet = this.steam = 0; this.heron.root.visible = this.heron.shadow.visible = false;
    if (from < 7) {
      Object.assign(this.odinAt, { l: 1.75, yaw: 0 }); g.shot = null; g.follow(); g.pipAt = t => ({ s: Math.min(g.s + 1.8, 6.4), u: .4 + .2 * Math.sin(t * .7), y: .85 + .1 * Math.sin(t), look: g.speed > .2 ? 'ahead' : 'cat' }); g.control = true; g.cap = 3.7; await g.until(() => g.s >= 3.6); g.control = false; g.free = false;
      const side = () => ({ eye: [6.0, 3.15, .22], look: [on(2.35), .05, -.34], fov: 42, blur: 3 }); g.pipAt = near(.95, .8, .35); g.shot = side; this.toyAt = { l: 2.42, u: .20, yaw: -.35 }; g.lead_(this.odin, { yaw: 0, pitch: 0 }); await g.moveCat(S0 - .35, -.02, 0, 2.6); act({ pitch: .05 }); await g.wait(.8); await say('I’m the captain. This is the other captain.', 'odin', 'Odin');
      g.pipAt = () => ({ s: on(2.95), u: .28, y: Y + .34, look: 'ahead', near: 1 }); g.shot = () => ({ eye: [on(3.5), 2.0, .04], look: [on(2.45), .1, -.43], fov: 36, blur: 3.4 }); g.lead_(this.odin, { pitch: .45 }); act({ pitch: .45 }); await g.wait(1.5); await say('Hello. I’m Ember.', 'pip-happy'); await g.wait(1.9); g.pipAt = () => ({ s: on(2.8), u: .42, y: Y + .62, look: 'cat', near: 1 }); await g.wait(.7); await say('He’s like you, Bramble.', 'pip');
      // Odin finds the ribbon, and ties it again properly.
      g.pipAt = near(.50, .98, -.52); act({ pitch: .12, yaw: 0 }); g.shot = () => ({ eye: [on(2.4), 1.85, .08], look: [on(2.7), .06, -.24], fov: 36, blur: 3.4 }); const w = this.odinAt; await g.tween(.9, k => { w.l = 1.75 + .30 * k * k * (3 - 2 * k); }); g.lead_(this.odin, { pitch: .25, yaw: .2, dip: .2 }); for (let i = 0; i < 4; i++) { await g.wait(.42); sound.hiss({ d: .09, f: 1900 + i * 300, g: .035 }); this.ribbon.length = 2.6 + .3 * (i % 2); } sound.tap(0, .25); this.ribbon.length = 3.2; await g.wait(.5); g.lead_(this.odin, { pitch: 0, yaw: 0, dip: 0 }); await g.tween(.7, k => { w.l = 2.05 - .30 * k * k * (3 - 2 * k); });
      await say('That’s a boat knot. It never comes undone. You’d have to cut it.', 'odin', 'Odin'); act({ pitch: .62, yaw: .28, dip: .1 }); g.shot = () => ({ eye: [on(2.15), 1.25, -.04], look: [on(2.95), .08, -.24], fov: 32, blur: 3.6 }); await g.wait(3.2); act({ pitch: .05, yaw: 0, dip: 0 });
      // She takes the bow. The other captain comes too.
      g.shot = () => ({ eye: [on(6.4), .75, 1.15], look: [on(-1.5), 0, .0], fov: 46 }); g.cut = true; g.pipAt = near(.7, 1.0, -.5); this.odin.lead = null; await g.tween(1.1, k => { w.yaw = Math.PI * k * k * (3 - 2 * k); }); const O = this.odin.actor; let last = w.l; await g.tween(3.3, k => { w.l = 1.75 - 4.75 * k; O.speed = k < 1 ? 1.45 : 0; O.stride += (last - w.l) / .92; last = w.l; const T = this.toyAt; T.l = w.l - .56; T.u = .04; T.yaw = Math.PI / 2; }); act(null); g.save(7);
    }
    if (from < 8) {
      Object.assign(this.odinAt, { l: -3.0, yaw: Math.PI, u: 0 }); this.odin.lead = null; this.toyAt = { l: -3.56, u: .04, yaw: Math.PI / 2 }; g.shot = null; g.control = true; g.cap = END; g.low = S0 - .35; g.follow();
      g.pipAt = t => { const m = g.speed > .2, j = Math.max(0, g.joy || 0); return { s: g.s + (m ? 1.55 + .75 * Math.sin(t * .5) : 1.2), u: (m ? 1.25 : .45) * Math.sin(t * .43), y: Y + .92 + .16 * Math.sin(t * .9), look: m ? 'ahead' : 'cat', spin: j }; };
      g.until(() => g.s > 12).then(() => g.bark('When we find my family, you can meet everyone. There’s Mum, and Dad, and about two hundred cousins.', 6.2)); g.until(() => g.s > 25).then(async () => { await g.bark('You can live with us. You’ll have to learn to float.', 4.4); act({ pitch: .8, dip: .2 }); await g.wait(2.1); act(null); });
      await g.until(() => g.s >= END - .05); g.control = false; g.free = false; act(null); await g.fade(true); g.fade(false); await g.film(film); g.save(8);
    }
    if (from < 9) {
      // Bramble hates water.
      const E90 = Math.PI / 2, U = .80, S = END, W = WATER; Object.assign(this.odinAt, { l: -3.0, yaw: Math.PI, u: 0 }); this.toyAt = { l: -3.56, u: .04, yaw: E90 }; g.low = S0; g.lying = false; sound.nextNote = 0; const over = t => ({ s: S + .52, u: 1.30, y: W + .52 + .015 * Math.sin(t * 2), look: 'water', near: 1 }); Object.assign(pip.pos, { x: 1.30, y: W + .52, z: Z0 - S - .52 }); g.pipAt = over;
      const water = () => ({ eye: [S + .75, 4.5, -.74], look: [S + .30, 1.0, -.87], fov: 52, blur: 1.6 }); g.shot = water; g.high = true; g.cut = true; g.u = .1; g.yaw = -E90; await g.moveCat(S, .1, -E90, .1); act({ pitch: .3 }); await g.wait(1.3); await say('They keep going away when I touch them.', 'pip-lost');
      // Both front paws up on the rail.
      const RAIL = .92, on2 = { out: [0, 0], up: [RAIL, RAIL] }; await g.moveCat(S, .56, -E90, 1.2); act({ pitch: .4, up: [1.45, 1.45], out: [0, 0], rise: .2 }); await g.wait(.8); await g.moveCat(S, U, -E90, .7); act({ ...on2, pitch: .62, dip: .2, rise: .34 }); await g.wait(1.2);
      // He leans right out, whiskers nearly touching, and his own face comes up to meet him.
      act({ pitch: .80, dip: .42, rise: .30 }); await g.wait(1.3); this.water.ring(U + .62, Z0 - S, .8, .008); await g.wait(1.6); g.shot = () => ({ eye: [S + .55, 3.6, -.68], look: [S + .30, 1.12, -1.44], fov: 37, blur: 1.4, focus: 4.4 }); await g.wait(1.9); await say('That’s you.', 'pip'); await g.wait(2.6); await say('Then that one’s me.', 'pip-lost'); await g.wait(.6); await say('I thought I was bigger.', 'pip');
      // He lies down along the edge, so there are two of them.
      act({ pitch: .3, dip: 0 }); await g.wait(.5); act({ up: [1.45, 1.45], out: [0, 0] }); await g.wait(.8); await g.moveCat(S, .50, -E90, .7); act({ up: [0, 0], out: [0, 0], rise: 0, pitch: .2 }); await g.wait(.5); g.shot = () => ({ eye: [S + .7, 4.6, -.86], look: [S + .34, .8, -.80], fov: 50, blur: 1.6 }); await g.moveCat(S, .50, 0, .9); await g.moveCat(S, .62, 0, .8); act(null); g.lying = true; await g.wait(1.7); g.pipAt = t => ({ s: S + .44, u: .63, y: Y + .68 + .008 * Math.sin(t * 2.1), look: 'ahead', near: 1 }); pip.sparkle = 2; await g.wait(2.0); await say('You’ve got a tail. I’ve got a tail. You’ve got whiskers. I’m getting whiskers.', 'pip-happy'); await g.wait(.8); await say('From here you can’t really tell who’s meant to be scared of who.', 'pip');
      // A long grey shadow. He is still admiring himself.
      const H = this.heron, root = H.root, sh = H.shadow, Zs = d => Z0 - S - d; sound.musicOn = false; g.pipAt = t => ({ s: S + .62, u: 1.42, y: W + .56 + .015 * Math.sin(t * 2), look: 'water', near: 1 }); g.shot = () => ({ eye: [S - .55, 3.7, .30], look: [S + 1.0, 1.35, -1.0], fov: 50, blur: 1.2 }); sh.visible = true; sh.scale.set(1.5, 1, 1.05); sh.rotation.y = .5; await g.wait(1.3); g.tween(2.3, k => { sh.position.set(1.2 + 3.0 * (1 - k), W + .03, Zs(5.6 - 5.4 * k)); H.dark.value = .62 * Math.sin(Math.PI * Math.min(1, k * .8 + .1)); }); await g.wait(1.7); act({ pitch: -.35, yaw: -.3 }); g.lying = false; await g.wait(.7);
      // It strikes. So does he.
      const E9 = E90; H.beat = .12; H.reach = 0; root.visible = true; g.shot = () => ({ eye: [S - 2.05, -.35, .55], look: [S + .95, 1.70, .02], fov: 56, blur: .6 }); g.cut = true; const from3 = [4.6, 1.75, 4.6], to3 = [2.62, W + .98, 1.55]; g.tween(1.5, k => { const e = k * k * (3 - 2 * k), q = from3.map((a, i) => a + (to3[i] - a) * e); root.position.set(q[0], q[1], Zs(q[2])); root.rotation.set(.32 * (1 - e) + .10, Math.atan2(1.42 - q[0], q[2] - .62), 0, 'YXZ'); sh.position.set(q[0] - .3, W + .03, Zs(q[2])); H.beat = .12 + .5 * smooth(k, .6, 1); }); await g.wait(1.27); sound.hiss({ d: .22, f: 900, q: .8, g: .10 }); g.pipAt = null; const p0 = { x: pip.pos.x, y: pip.pos.y, z: pip.pos.z }; g.tween(.20, k => { H.reach = k; }).then(() => g.tween(.5, k => { H.reach = 1 - k; }));
      act({ ...STAND, pitch: .15, out: [.5, .5] }); g.tween(.62, k => { const e = 1 - (1 - k) * (1 - k); pip.pos.set(p0.x + (.10 - p0.x) * e, p0.y + 1.15 * Math.sin(Math.PI * .72 * k) + .25 * k, p0.z + .75 * e); g.pip.roll = 9 * (1 - k) * Math.sin(k * 6); }); await g.tween(.66, k => { g.u = .62 + 1.35 * k; g.yaw = -E9 * Math.min(1, k * 2.4); this.hop = 1.05 * Math.sin(Math.PI * Math.min(1, k * .86)) - 1.25 * k * k * k; }); g.pip.roll = 0;
      // Straight into the canal.
      this.burst(2.0, Zs(0), 90, 1.2); for (const r of [.5, .8, 1.1]) this.water.ring(2.0, Zs(0), r * 2, .05); this.view.tide.disturb(2.0, Zs(0), -.10, .7); sound.hiss({ d: .9, f: 620, q: .4, g: .34, wet: .5 }); sound.hiss({ t: .05, d: .5, f: 1900, q: .5, g: .14, wet: .4 }); sound.tone(120, { d: .35, g: .22, to: 45 }); g.tween(.25, k => { this.hop = -1.0 - 1.1 * k; }).then(() => { g.B.cat.root.visible = false; }); for (const f of [410, 350]) sound.tone(f, { a: .02, d: .30, g: .05, type: 'sawtooth', to: f * .62, wet: .9, t: f < 400 ? .34 : 0 });
      H.beat = 1; const h0 = root.position.clone(), y0 = root.rotation.y; await g.tween(3.0, k => { const e = k * k; root.position.set(h0.x + 4.6 * e, h0.y + .5 * k + 2.6 * e, h0.z - 6.5 * e); root.rotation.set(-.35, y0 + 2.4 * smooth(k, 0, .5), 0, 'YXZ'); sh.position.set(h0.x + 5.5 * e, W + .03, h0.z - 5 * e); H.dark.value = .5 * (1 - k); }); root.visible = sh.visible = false;
      // The water settles. A very wet, very thin orange cat climbs back in.
      g.pipAt = t => ({ s: S + .15, u: .74, y: Y + .92 + .03 * Math.sin(t * 9), look: 'side', side: 1, near: 1 }); g.shot = () => ({ eye: [S - 1.9, -.62, .36], look: [S + .25, 1.15, -.55], fov: 44, blur: 1.4 }); await g.wait(1.5); this.water.ring(1.55, Zs(0), 1.2, .02); await g.wait(.7); this.water.ring(1.5, Zs(0), 1.4, .03); this.burst(1.5, Zs(0), 22, .5); sound.hiss({ d: .4, f: 900, q: .5, g: .12, wet: .4 }); this.wet = 1; g.B.cat.root.visible = true; act({ ...STAND, pitch: -.2, out: [.4, .4], up: [.6, .6] }); g.yaw = E9; await g.tween(1.7, k => { const e = k * k * (3 - 2 * k); g.u = 1.55 - 1.30 * e; this.hop = -1.15 * (1 - smooth(k, 0, .48)) + .42 * Math.sin(Math.PI * smooth(k, .25, 1)); }); this.hop = 0; act({ ...STAND, pitch: .32, dip: .12 });
      g.shot = () => ({ eye: [S + .75, -1.35, .14], look: [S + .12, .30, -.40], fov: 42, blur: 2.2 }); g.cut = true; g.moveCat(S, .26, .55, 1.0); g.pipAt = () => ({ s: S + .74, u: -.06, y: Y + .62, look: 'cat', near: 1 }); await g.wait(2.0); await say('You jumped in the water.', 'pip-lost'); act({ pitch: .1, dip: 0 }); await g.wait(1.1); await say('You hate the water.', 'pip');
      // He shakes, from the nose backwards.
      await g.wait(.5); sound.hiss({ d: 1.1, f: 2100, q: .5, g: .10 }); await g.tween(1.15, k => { const w = Math.sin(k * 46) * Math.sin(Math.PI * k); g.lead.yaw = .55 * w; g.yaw = .55 + .20 * w; if (Math.random() < .8) { const a = Math.random() * 6.28, h = g.hero.pos; this.splash.push({ x: h.x, y: h.y + .4, z: h.z, v: [Math.cos(a) * 1.9, 1 + Math.random(), Math.sin(a) * 1.9], r: .015 + Math.random() * .02 }); } }); this.wet = .75; await g.wait(.8);
      // Ember settles on his head, as bright and warm as he can manage, until he's dry.
      act(STAND); await g.moveCat(S, .30, 0, 1.0); act(null); g.lying = true; await g.wait(1.4); g.pipAt = t => ({ s: S + .44, u: .31, y: Y + .68 + .008 * Math.sin(t * 2.1), look: 'ahead', near: 1 }); pip.sparkle = 2; g.shot = () => ({ eye: [S + 1.15, -1.55, .30], look: [S + .10, .32, -.44], fov: 40, blur: 1.6 }); g.tween(3, k => { pip.light = 1 + .9 * k; this.steam = k; }); sound.nextNote = 0; sound.musicOn = true; await g.tween(6.5, k => { this.wet = .75 * (1 - k); }); this.steam = .4;
      g.shot = () => ({ eye: [S + 9.5, 7.2, 1.15], look: [S + 1.5, 0, .15], fov: 38 }); g.high = false; await g.wait(5.2); await g.fade(true); pip.light = 1; this.steam = 0; g.save(9);
    }
    g.finish();
  }
};
