import { regrow, seams, makeGrass } from '../foliage.js';
import { lostScales } from '../quests/scales.js';
import { showFilm, readyReel } from '../film.js';
import { makeTrail } from '../trail.js';
import { makeEyes, readyEyes } from '../eyes.js';
import { SIT, STAND } from '../pose.js';
// Chapter 1, in the original Firefly Lane. Dialogue follows docs/SCRIPT.md word for word.
// The walk: s is metres travelled, u is metres right of centre. North up the lane, then left to the canal.
const X = 56.5, Z = 22.5, TURNZ = -12.9, R = 1.8, BEND = Z - TURNZ - R, ARC = R * Math.PI / 2, END = BEND + ARC + X - R - 53.2, GATE = 30.4, LAMP = [3.1, -.86];
export function place(s, u = 0, y = 0) { const a = Math.max(0, Math.min(Math.PI / 2, (s - BEND) / R)), past = Math.max(0, s - BEND - ARC); return { x: X - R * (1 - Math.cos(a)) - past + Math.cos(a) * u, y, z: Z - Math.min(s, BEND) - R * Math.sin(a) - Math.sin(a) * u, a }; }
export const lane = {
  title: 'Firefly Lane', first: 0, end: END, place, song: 'home', spawn: [0, 2.45, GATE + 2.1, END], weather: 'dusk',
  roam: { width: s => [-2.1, 2.1], solid: [], stray: 2.4, surface: () => 'stone', litter: [0xb8502c, 0xd0762e, 0x8a3a24], leaves: (s, u) => Math.abs(u) > 1, sights: [] },
  build(E, view, kit, fx) {
    this.fx = fx; this.view = view; const wood = 0x7d3126, dark = 0x4a2a24, gold = 0xe0a94a, tile = 0x3f4a5c, T = E.kit.textures;
    // The lane is only this end of the old town: what nobody comes near is grown more coarsely.
    const S0 = [...Array(60)].map((_, i) => place(i / 59 * END)), away = p => Math.min(...S0.map(q => Math.hypot(q.x - p.x, q.z - p.z))); regrow(E, view, { from: away }); const xs = S0.map(q => q.x), zs = S0.map(q => q.z); this.grass = makeGrass(E, view, seams(E.stage, [Math.min(...xs) - 4, Math.max(...xs) + 4, Math.min(...zs) - 4, Math.max(...zs) + 4], { count: 9000, reach: .20, tall: .8, test: (x, z) => { const d = away({ x, z }); return d > .95 && d < 4.2; } }));
    // One of the lane's own paper lanterns, fallen on its side.
    const L = kit.loose(); E.kit.lantern(L, 0, 0, 0, 1.18, false, 0, -1); const lamp = kit.add(L), holder = kit.group(), p = place(...LAMP); holder.add(lamp); holder.position.set(p.x, .235, p.z); holder.rotation.set(0, .5, 0); this.lamp = { holder, lamp, rock: 0, beat: 0, power: 1, open: 0, knock: () => { this.lamp.rock = this.lamp.beat = 1; } };
    // A small roofed gate at the end of the lane, dry underneath.
    const g = kit.pen(), H = 2.95, W = 1.86;
    for (const x of [-W, W]) for (const z of [-.95, .95]) { g.box(x, .09, z, .34, .18, .34, 0x77747c, T.stone); g.box(x, H / 2, z, .17, H, .17, wood, T.wood); g.box(x, .3, z, .19, .09, .19, gold, T.metal); g.box(x, H - .42, z, .19, .05, .19, gold, T.metal); }
    for (const z of [-.95, .95]) { g.box(0, H - .1, z, W * 2 + .9, .19, .19, wood, T.wood); g.box(0, H - .5, z, W * 2 + .3, .1, .11, wood, T.wood); g.box(0, H - .3, z, .16, .3, .08, wood, T.wood); }
    for (const x of [-W, W]) g.box(x, H + .06, 0, .15, .15, 2.5, dark, T.wood); for (let i = -4; i <= 4; i++) g.box(i * .52, H + .16, 0, .06, .07, 2.9, dark, T.wood); g.box(0, H - .03, 0, .1, .1, 1.9, wood, T.wood);
    const RX = 2.62, RZ = 1.68, y0 = H + .12, y1 = H + 1.12, roof = z => { const t = Math.abs(z) / RZ; return y1 + (y0 - y1) * (1.28 * t - .28 * t * t); };
    for (const k of [-1, 1]) { g.grid(2, 10, (a, b) => [(a * 2 - 1) * RX * k, roof(b * RZ) - .02, b * RZ * k], tile, T.tile); g.grid(2, 6, (a, b) => [-(a * 2 - 1) * RX * k, roof(b * RZ) - .08, b * RZ * k], dark, T.boards); for (let i = 0; i <= 22; i++) { const x = -RX + 2 * RX * i / 22; for (let j = 0; j < 7; j++) { const a = j / 7 * RZ, b = (j + 1) / 7 * RZ; g.rod([x, roof(a) + .012, a * k], [x, roof(b) + .012, b * k], .042, tile, T.tile, .046, 7); } g.post(x, roof(RZ) + .012, (RZ + .005) * k, .05, .02, 0x5a6678, T.tile, .05, 9); } g.box(0, roof(RZ) - .06, RZ * k, RX * 2, .09, .05, dark, T.wood); }
    g.box(0, y1 + .07, 0, RX * 2 + .1, .2, .24, tile, T.tile); g.box(0, y1 + .2, 0, RX * 2 + .16, .07, .16, 0x5a6678, T.tile); for (const k of [-1, 1]) g.box(k * (RX + .03), y1 + .1, 0, .12, .34, .34, 0x5a6678, T.tile);
    const gate = kit.add(g), q = place(GATE); gate.position.set(q.x, 0, q.z); this.gateLamps = [-1.35, 1.35].map(x => { const n = kit.loose(); E.kit.lantern(n, 0, 0, 0, .62, false, .2, -1); const o = kit.add(n); o.position.set(q.x + x, H - .95, q.z + .95); return o.position; });
    this.props(E, view, kit);
    this.trail = makeTrail(E, view, { place, from: 3.5, to: END + 6, show: s => Math.min(1, .35 + s / 40) });
  },
  // Things to climb on and look behind, and five pieces of Ember's shine.
  props(E, view, kit) {
    const K = E.kit, T = K.textures, S = E.stage.space, solid = (x, y, z, w, h, d) => S.add(x, y, z, w, h, d, 'wood'), at = (s, u, y = 0) => place(s, u, y); K.seed(717); const p = kit.pen();
    const crate = (s, u, y, k, turn = 0) => { const q = at(s, u), pen = p.at(q.x, y, q.z, q.a + turn), c = 0x8a5a34; pen.box(0, k / 2, 0, k * .94, k * .94, k * .94, c, T.boards); for (const x of [-1, 1]) for (const z of [-1, 1]) pen.box(x * k * .46, k / 2, z * k * .46, k * .10, k, k * .10, 0x6e4426, T.wood); for (const h of [.06, .94]) for (const [x, z, a, b] of [[0, .48, 1, .06], [0, -.48, 1, .06], [.48, 0, .06, 1], [-.48, 0, .06, 1]]) pen.box(x * k, h * k, z * k, a * k, k * .10, b * k, 0x6e4426, T.wood); solid(q.x, y + k / 2, q.z, k, k, k); };
    const barrel = (s, u, y = 0) => { const q = at(s, u), pen = p.at(q.x, y, q.z, 1); pen.lathe(0, 0, 0, [[0, .20], [.04, .225], [.22, .262], [.40, .268], [.58, .240], [.66, .215], [.665, .19], [.63, .185], [.63, .001]], 0x7a4c2c, T.wood, 26); for (const [h, r] of [[.09, .238], [.20, .259], [.47, .262], [.58, .240]]) pen.lathe(0, h, 0, [[0, r - .004], [0, r + .011], [.030, r + .012], [.030, r - .004]], 0x4a4248, T.metal, 28); solid(q.x, y + .32, q.z, .44, .64, .44); return .63; };
    crate(8.2, 1.62, 0, .50, .12); crate(8.75, 1.66, 0, .46, -.2); crate(8.74, 1.68, .46, .40, .3); barrel(17.0, -1.60); crate(16.4, -1.62, 0, .42, .1); crate(12.0, 1.70, 0, .40, .25);
    kit.add(p);
    // A bucket, for knocking over.
    const b = kit.loose(); b.lathe(0, 0, 0, [[0, .001], [0, .105], [.02, .115], [.24, .150], [.25, .150], [.245, .135], [.03, .100], [.03, .001]], 0x9a6a3e, T.wood, 22); for (const [h, r] of [[.045, .119], [.185, .142]]) b.lathe(0, h, 0, [[0, r - .004], [0, r + .007], [.018, r + .008], [.018, r - .003]], 0x4a4248, T.metal, 24); const q = at(12.9, -1.35), pail = kit.group(); pail.add(kit.add(b)); pail.position.set(q.x, 0, q.z); this.pail = { root: pail, fell: 0, dx: 1, dz: 0, x: q.x, z: q.z };
    const spot = (s, u, y, more = {}) => ({ ...at(s, u), y, ...more }); this.shine = lostScales(E, view, kit, this, [spot(6.0, -.35, .12), spot(8.74, 1.68, 1.02, { hint: 'There’s a bit of me up on those boxes.' }), spot(12.9, -1.35, .16, { held: g => this.tip(g, 1, 0), hint: 'It’s in the bucket! Hit the bucket!' }), spot(17.0, -1.60, .80, { hint: 'Up there, on the barrel.' }), spot(20.2, 1.62, .14, { hint: 'I can see one by the wall.' })]);
  },
  tip(g, dx, dz) { const P = this.pail; if (P.fell) return; P.fell = g.t || 1; P.dx = dx; P.dz = dz; g.sound.tone(210, { d: .14, g: .07, to: 120, wet: .3 }); g.sound.hiss({ d: .06, f: 900, q: .8, g: .06 }); g.sound.tone(180, { t: .24, d: .10, g: .04, to: 110, wet: .3 }); const o = this.shine.all[2]; o.held = null; o.x += dx * .42; o.z += dz * .42; o.mesh.position.x = o.x; o.mesh.position.z = o.z; o.y = .12; },
  update(t, dt, s, g) {
    if (g.pip.film) g.pip.bow = 0;
    if (g.first) { if (!this.set) { this.set = true; this.roam.sights = this.gateLamps.map(p => ({ x: p.x, y: 1.1, z: p.z })); g.toys.push({ x: this.pail.x, y: .22, z: this.pail.z, r: .26, bat: (g, d) => this.tip(g, d.x, d.z) }, { at: () => this.lamp.holder.position, r: .3, bat: () => this.lamp.knock() }); } const P = this.pail, k = P.fell ? Math.min(1, (t - P.fell) / .32) : 0, e = 1 - (1 - k) * (1 - k); P.root.rotation.set(P.dz * 1.52 * e, 0, -P.dx * 1.52 * e); P.root.position.set(P.x + P.dx * .16 * e, .13 * e, P.z + P.dz * .16 * e); if (g.quest === this.shine) this.shine.update(t, dt, this.fx, g); else for (const o of this.shine.all) o.mesh.visible = o.mesh.visible && !!g.quest; }
    this.grass.update(g.eye);
    const L = this.lamp, fx = this.fx; L.rock *= Math.exp(-dt * 5); L.beat *= Math.exp(-dt * 6); const roll = Math.sin(t * 31) * .09 * L.rock; L.lamp.rotation.set(roll, 0, Math.PI / 2 - .06); L.lamp.position.y = Math.abs(Math.sin(t * 24)) * .014 * L.rock; const h = L.holder.position, f = L.power * (.84 + .1 * Math.sin(t * 9.1) * Math.sin(t * 3.3) + .06 * Math.sin(t * 17) + .5 * L.beat);
    fx.dot(h.x, h.y, h.z, 1.7, 0xff7a24, .10 * f, 0); fx.dot(h.x + .1, .03, h.z + .25, 1.9, 0xff7a24, .16 * f, 0); if (L.power > .6) fx.dot(h.x + .03 * Math.sin(t * 2), h.y + .02, h.z + .2, .36, 0xffb050, .10 + .22 * L.beat, 0);
    for (const p of this.gateLamps) fx.dot(p.x, p.y, p.z, 1.1, 0xffa040, .12, 0);
    this.view.weather = s > GATE + 4.5 ? 'after' : this.wet ? 'rain' : 'dusk'; g.sound.level.rain = g.filming ? g.sound.level.rain : this.wet ? .15 : 0;
  },
  async story(g, from) {
    const { ui, sound, pip, act } = g, L = this.lamp, say = (t, face, who = 'Ember') => ui.say(t, { who, face }), walk = g.touch ? 'Hold the screen to walk' : 'Hold W to walk', film = n => showFilm(n, { sound, calm: () => g.prefs.calm, isPaused: () => ui.open || document.hidden, onLast: () => { g.under = n === 'fall'; } }), near = (ds, y, u = 0) => () => ({ s: g.s + ds, u: g.u + u, y, look: 'cat', near: 1 }), low = () => ({ eye: [3.98, .42, .40], look: [2.72, -.52, .24], fov: 40, blur: 2.2, focus: 1.8 }), blink = async () => { g.goal = { ...g.goal, blink: 1 }; await g.wait(.75); g.goal = { ...g.goal, blink: 0 }; await g.wait(.5); };
    sound.scene('lane'); if (from < 1) {
      readyEyes(); pip.visible = false; g.pipAt = () => ({ s: LAMP[0], u: LAMP[1], y: .3 }); this.trail.amount.value = 0; this.wet = true; g.s = 2.22; g.u = -.36; g.yaw = .42; await g.film(() => film('fall')); sound.level.wind = 0; readyReel('bridge');
      // Eyes. We are down in the road with him, and this is what he can see.
      const P = await makeEyes({ calm: g.prefs.calm, isPaused: () => ui.open || document.hidden }); act({ ...STAND, curl: 1, pitch: .16, dip: .42, yaw: -.2 }); Object.assign(g.lead, { curl: 1, pitch: .16, dip: .42 }); g.shot = low; await g.wait(3.2); sound.tone(98, { a: .5, d: 1.8, g: .035, wet: .8 }); await g.wait(2.6); await say('Cats.', 'pip-lost'); await g.wait(1.6); await say('Mum says cats eat fish.', 'pip-lost');
      await g.tween(1.2, k => { P.glow = 1 - .62 * k; }); await say('I’m not a fish. I’m a very small lamp.', 'pip-lost');
      // The green ones move in front of all the others, and turn to face them.
      await g.wait(.6); sound.tone(74, { a: .3, d: 2.2, g: .06, type: 'triangle', to: 66, wet: .5 }); await g.tween(1.5, k => { P.guard = k; }); await g.wait(1.0); sound.tone(70, { a: .3, d: 2.6, g: .07, type: 'triangle', to: 60, wet: .5 }); await g.tween(5, k => { P.dim = 1 - k; }); await g.wait(1.4);
      // Then they come right up to the paper. He shuts his own.
      await g.tween(3.6, k => { P.near = k; P.guard = 1 - k; }); await g.wait(1.0); await g.tween(.7, k => { P.lid = k; }); await g.wait(1.5); for (let n = 0; n < 3; n++) { P.tap = 1; sound.tap(0, .5); L.knock(); await g.wait(.62); } await g.wait(1.3);
      // An orange cat, lying flat in the wet road, no taller than the lantern.
      if (g.first) { const m = place(...LAMP); g.gazeAt = () => ({ x: m.x, y: .26, z: m.z }); g.lying = true; g.s = 2.02; g.u = -.30; } g.cut = true; await g.wait(.1); P.close(); await g.wait(3.2); await say('Are you going to eat me?', 'pip-lost'); await blink(); await g.wait(.7); await say('Is that a no?', 'pip'); await blink(); await g.wait(.8);
      g.shot = () => ({ eye: [4.35, .95, .78], look: [2.7, -.52, .40], fov: 42, blur: 1.4 }); act({ curl: 0, pitch: 0, dip: 0, yaw: 0 }); await g.wait(1.0); g.lying = false; if (g.first) await g.moveCat(2.02, -.36, .4, .8); else await g.moveCat(2.46, -.42, .55, .8); act(SIT); await g.wait(3.4);
      // He comes out one fin at a time.
      const at = (s, u, y, o = {}) => () => ({ s, u, y, look: 'cat', near: 1, ...o }), m = place(LAMP[0] - .06, LAMP[1] + .22, .24); pip.pos.set(m.x, m.y, m.z); pip.last = null; pip.visible = true; pip.light = .45; pip.sparkle = .2; g.pipAt = at(LAMP[0] - .10, LAMP[1] + .26, .40); L.knock(); g.shot = () => ({ eye: [3.98, .42, .74], look: [2.86, -.62, .40], fov: 40, blur: 2 }); await g.wait(1.5); g.gazeAt = null; g.pipAt = at(LAMP[0] + .02, LAMP[1] + .20, .27); await g.wait(1.0); act({ ...SIT, pitch: .22 }); await g.wait(.5); g.pipAt = at(LAMP[0] - .12, LAMP[1] + .30, .62); g.tween(2, k => { pip.light = .45 + .55 * k; L.power = 1 - .8 * k; }); await g.wait(1.6);
      pip.sparkle = 1; const by = (r, y, a = -.42) => () => ({ s: g.s + r * Math.cos(a), u: g.u - r * Math.sin(a), y, look: 'cat', near: 1 }); g.pipAt = by(.86, .74); act({ ...SIT, yaw: -.45 }); g.shot = () => ({ eye: [3.52, .92, .74], look: [2.86, -.34, .62], fov: 40, blur: 2 }); await g.wait(1.4); await say('I’m Ember. I’m a skyfish. I’m quite big for my age.', 'pip');
      g.pipAt = by(.70, .52); act({ ...SIT, pitch: .34, yaw: -.5 }); await g.wait(1.3); await say('Bram... ble. Is that you, or is that the scarf?', 'pip'); await blink(); await g.wait(.5); g.pipAt = by(.80, .72); await say('You. Good. It suits you.', 'pip-happy');
      act(STAND); await g.wait(1.2); act(null); g.save(1);
    }
    if (from < 2) {
      // Gold between the stones.
      this.wet = true; L.power = .2; pip.visible = true; pip.light = 1; const T = this.trail; if (from === 1) T.amount.value = 0; T.reach.value = 4; T.amount.value = 1; g.shot = null; g.gazeAt = null; g.follow(); g.control = true; g.cap = GATE - .35; g.low = 2.3; if (!g.first) ui.hint(walk); g.until(() => g.s > 3.6).then(() => ui.hint(null)); let r = 6; g.until(() => { r = Math.max(r, Math.min(END + 9, g.s + 9)); T.reach.value += (r - T.reach.value) * Math.min(1, g.dt * .9); return g.s > GATE; }); await g.wait(1.4); pip.sparkle = 2; sound.sparkle();
      const ours = g.until(() => g.s > 5.4 || g.first && this.shine.count > 0).then(() => g.bark('That’s ours! We drop it when we fly. It goes all the way to where everyone’s going.', 6)); if (g.first) { // Some of his light came off on the way down.
        g.quest = this.shine; await g.until(() => this.shine.count > 0 || g.s > 6.6); await ours; await g.wait(.9); await g.bark('Some of that’s mine. I think bits of me came off.', 4.2); await this.shine.play(g, ['That’s me! I felt that.', 'I’m getting warmer.', 'You’re good at this. You should be a fish.', 'One more. I can nearly see my own tail.', null]); g.joy = 1; pip.sparkle = 4; sound.sparkle(); await g.bark('That’s all of me! Look how bright I am!', 3.6); g.quest = null; }
      await g.until(() => g.s > GATE - 4.6); this.wet = false; g.pipAt = () => ({ s: GATE + 1.0, u: .12, y: 1.1, look: 'ahead' }); await g.until(() => g.s >= GATE - .42); g.control = false; g.free = false; T.reach.value = 1e3;
      g.shot = () => ({ straight: 1, eye: [GATE - .9, .95, .5], look: [GATE + 3.4, -.1, 1.75], fov: 58 }); await g.wait(1.2); await say('I’ll just catch them up.', 'pip-happy');
      // As high as the gutter, and no higher.
      sound.whoosh(.06, 1.2); g.pipAt = () => ({ s: GATE + 2.8, u: .05, y: 3.3, look: 'up' }); await g.wait(1.9); g.pipAt = t => ({ s: GATE + 2.75, u: .05 + .18 * Math.sin(t * 9), y: 3.0 + .12 * Math.sin(t * 13), look: 'up' }); await g.wait(1.2); g.pipAt = () => ({ s: GATE + 1.7, u: .05, y: .85, look: 'cat', slow: 1 }); g.shot = () => ({ straight: 1, eye: [GATE - 1.0, .95, .85], look: [GATE + 2.2, -.05, .92], fov: 48 }); await g.wait(2.2); await say('My fin’s gone wrong. I can only do low.', 'pip-lost');
      g.pipAt = () => ({ s: GATE + 1.75, u: .25, y: .72, look: 'ahead' }); g.shot = () => ({ straight: 1, eye: [GATE + .35, .62, .62], look: [GATE + 6.5, -.40, .42], fov: 44 }); await g.wait(2.8); await say('It’s quite dark, that way.', 'pip-lost');
      g.pipAt = near(1.0, .3, .16); g.shot = () => ({ eye: [GATE + 1.35, 1.5, .55], look: [GATE + .1, 0, .40], fov: 42 }); act({ pitch: .3 }); await g.wait(1.7); await say('You could come. If you wanted. I’m not scared.', 'pip');
      // He looks back at his dry doorway, then at Ember. Then he steps out, onto the first piece of gold.
      g.shot = () => ({ eye: [GATE + 2.0, -.75, .95], look: [GATE - 3, .15, .8], fov: 44 }); g.pipAt = near(1.0, .7, .45); if (g.first) { const d = place(2.2, -1.5); g.gazeAt = () => ({ x: d.x, y: .5, z: d.z }); } act({ pitch: .05, yaw: 0 }); await g.moveCat(g.s, 0, .9, .7); act({ pitch: .02, yaw: .8 }); await g.wait(2.2); g.gazeAt = null; act({ yaw: 0 }); await g.moveCat(g.s, 0, 0, .8); act({ yaw: -.4 }); await g.wait(1.2); act({ yaw: 0 });
      sound.song = 'home'; sound.musicOn = true; g.pipAt = near(1.1, .75, .2); g.shot = () => ({ straight: 1, eye: [g.s + 1.05, 1.9, .85], look: [g.s + .72, 0, .55], fov: 42 }); await g.moveCat(GATE + 2.1, 0, 0, 2.3); act({ pitch: .02, yaw: 0 }); pip.sparkle = 2; await g.wait(.9); await say('All right. But only because you want to.', 'pip-happy'); act(null); g.save(2);
    }
    if (from < 3) { readyReel('bridge'); this.wet = false; L.power = .2; pip.visible = true; sound.song = 'home'; sound.musicOn = true; g.shot = null; g.follow(); g.control = true; g.cap = END; await g.until(() => g.s >= END - .05); g.control = false; await g.fade(true); g.save(3); g.fade(false); await g.film(() => film('bridge')); }
    g.finish();
  }
};
