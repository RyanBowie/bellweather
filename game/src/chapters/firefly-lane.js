import { regrow, seams, makeGrass } from '../foliage.js';
import { greenery, drift } from '../greenery.js';
import { buildGate, openGate } from '../quests/gate.js';
import { pounce } from '../quests/pounce.js';
import { lostScales } from '../quests/scales.js';
import { result, starsFor } from '../quests/score.js';
import { showFilm, readyReel } from '../film.js';
import { makeTrail } from '../trail.js';
import { SIT, STAND } from '../pose.js';
// Chapter 1, in the original Firefly Lane. Dialogue follows docs/SCRIPT.md word for word.
// The walk: s is metres travelled, u is metres right of centre. North up the lane, then left to the canal.
const X = 56.5, Z = 22.5, TURNZ = -12.9, R = 1.8, BEND = Z - TURNZ - R, ARC = R * Math.PI / 2, END = BEND + ARC + X - R - 53.2, GATE = 30.4, LAMP = [3.1, -.86];
export function place(s, u = 0, y = 0) { const a = Math.max(0, Math.min(Math.PI / 2, (s - BEND) / R)), past = Math.max(0, s - BEND - ARC); return { x: X - R * (1 - Math.cos(a)) - past + Math.cos(a) * u, y, z: Z - Math.min(s, BEND) - R * Math.sin(a) - Math.sin(a) * u, a }; }
export const lane = {
  title: 'Firefly Lane', first: 0, end: END, place, song: 'home', real: true, spawn: [0, 2.45, GATE + 2.1, END], weather: 'dusk',
  roam: { width: s => [-2.1, 2.1], solid: [], stray: 2.4, surface: () => 'stone', litter: [0xb8502c, 0xd0762e, 0x8a3a24], leaves: (s, u) => Math.abs(u) > 1, sights: [] },
  build(E, view, kit, fx) {
    this.fx = fx; this.view = view; this.real_ = E.real; if (E.real) { const w = place(GATE + 2.15, .05); view.u.pond.value.set(w.x, w.z, .42, 1.15); } /* where Ember sees himself when he comes back down */ const wood = 0x7d3126, dark = 0x4a2a24, gold = 0xe0a94a, tile = 0x3f4a5c, T = E.kit.textures;
    // The lane is only this end of the old town: what nobody comes near is grown more coarsely.
    const S0 = [...Array(60)].map((_, i) => place(i / 59 * END)), away = p => Math.min(...S0.map(q => Math.hypot(q.x - p.x, q.z - p.z))); if (!E.real) regrow(E, view, { from: away }); const xs = S0.map(q => q.x), zs = S0.map(q => q.z); const box = [Math.min(...xs) - 4, Math.max(...xs) + 4, Math.min(...zs) - 4, Math.max(...zs) + 4], test = (x, z) => { const d = away({ x, z }); return d > .95 && d < 4.2; };
    if (E.real) this.grass = greenery(E, view, kit, { from: away, seams: seams(E.stage, box, { count: 1500, reach: .10, tall: .62, test }), fallen: this.windfall(E, away) });
    else this.grass = makeGrass(E, view, seams(E.stage, box, { count: 9000, reach: .20, tall: .8, test }));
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
    this.shine = lostScales(E, view, this);
  },
  // Maple leaves that have come down and stuck to the wet stone, out at the sides and under their own trees.
  windfall(E, away) { const out = [], h = n => { const v = Math.sin(n * 91.7) * 43758.5453; return v - Math.floor(v); }; for (const [i, q] of E.planted.filter(q => q.tree && q.kind === 4 && away(q.p) < 9).entries()) for (let j = 0; j < 150; j++) { const a = h(j + i * 997) * 6.283, r = .5 + 3.4 * Math.sqrt(h(j * 1.7 + i * 31)), x = q.p.x + Math.cos(a) * r, z = q.p.z + Math.sin(a) * r; if (away({ x, z }) < 1.1) continue; const f = E.stage.space.floor(x, z, .5); if (f.y > -.1 && f.y < .3) out.push([x, f.y, z]); } return out; },
  // Street furniture and toys. Nothing on the pavement is required for the walk.
  props(E, view, kit) {
    const K = E.kit, T = K.textures, S = E.stage.space, solid = (x, y, z, w, h, d) => S.add(x, y, z, w, h, d, 'wood'), at = (s, u, y = 0) => place(s, u, y); K.seed(717); const p = kit.pen();
    const crate = (s, u, y, k, turn = 0) => { const q = at(s, u), pen = p.at(q.x, y, q.z, q.a + turn), c = 0x8a5a34; pen.box(0, k / 2, 0, k * .94, k * .94, k * .94, c, T.boards); for (const x of [-1, 1]) for (const z of [-1, 1]) pen.box(x * k * .46, k / 2, z * k * .46, k * .10, k, k * .10, 0x6e4426, T.wood); for (const h of [.06, .94]) for (const [x, z, a, b] of [[0, .48, 1, .06], [0, -.48, 1, .06], [.48, 0, .06, 1], [-.48, 0, .06, 1]]) pen.box(x * k, h * k, z * k, a * k, k * .10, b * k, 0x6e4426, T.wood); solid(q.x, y + k / 2, q.z, k, k, k); };
    const barrel = (s, u, y = 0) => { const q = at(s, u), pen = p.at(q.x, y, q.z, 1); pen.lathe(0, 0, 0, [[0, .20], [.04, .225], [.22, .262], [.40, .268], [.58, .240], [.66, .215], [.665, .19], [.63, .185], [.63, .001]], 0x7a4c2c, T.wood, 26); for (const [h, r] of [[.09, .238], [.20, .259], [.47, .262], [.58, .240]]) pen.lathe(0, h, 0, [[0, r - .004], [0, r + .011], [.030, r + .012], [.030, r - .004]], 0x4a4248, T.metal, 28); solid(q.x, y + .32, q.z, .44, .64, .44); return .63; };
    crate(8.2, 1.62, 0, .50, .12); crate(8.75, 1.66, 0, .46, -.2); crate(8.74, 1.68, .46, .40, .3); barrel(17.0, -1.60); crate(16.4, -1.62, 0, .42, .1); crate(12.0, 1.70, 0, .40, .25);
    kit.add(p);
    // A bucket, for knocking over.
    const b = kit.loose(); b.lathe(0, 0, 0, [[0, .001], [0, .105], [.02, .115], [.24, .150], [.25, .150], [.245, .135], [.03, .100], [.03, .001]], 0x9a6a3e, T.wood, 22); for (const [h, r] of [[.045, .119], [.185, .142]]) b.lathe(0, h, 0, [[0, r - .004], [0, r + .007], [.018, r + .008], [.018, r - .003]], 0x4a4248, T.metal, 24); const q = at(12.9, -1.35), pail = kit.group(); pail.add(kit.add(b)); pail.position.set(q.x, 0, q.z); this.pail = { root: pail, fell: 0, dx: 1, dz: 0, x: q.x, z: q.z };
  },
  tip(g, dx, dz) { const P = this.pail; if (P.fell) return; P.fell = g.t || 1; P.dx = dx; P.dz = dz; g.sound.tone(210, { d: .14, g: .07, to: 120, wet: .3 }); g.sound.hiss({ d: .06, f: 900, q: .8, g: .06 }); g.sound.tone(180, { t: .24, d: .10, g: .04, to: 110, wet: .3 }); },
  update(t, dt, s, g) {
    if (g.pip.film) g.pip.bow = 0;
    if (g.first) { if (!this.set) { this.set = true; this.roam.sights = this.gateLamps.map(p => ({ x: p.x, y: 1.1, z: p.z })); g.toys.push({ x: this.pail.x, y: .22, z: this.pail.z, r: .26, bat: (g, d) => this.tip(g, d.x, d.z) }, { at: () => this.lamp.holder.position, r: .3, bat: () => this.lamp.knock() }); } const P = this.pail, k = P.fell ? Math.min(1, (t - P.fell) / .32) : 0, e = 1 - (1 - k) * (1 - k); P.root.rotation.set(P.dz * 1.52 * e, 0, -P.dx * 1.52 * e); P.root.position.set(P.x + P.dx * .16 * e, .13 * e, P.z + P.dz * .16 * e); if (g.quest === this.shine) this.shine.update(t, dt, this.fx, g); }
    this.grass.update(g.eye, g.aim);
    const L = this.lamp, fx = this.fx; L.rock *= Math.exp(-dt * 5); L.beat *= Math.exp(-dt * 6); const roll = Math.sin(t * 31) * .09 * L.rock; L.lamp.rotation.set(roll, 0, Math.PI / 2 - .06); L.lamp.position.y = Math.abs(Math.sin(t * 24)) * .014 * L.rock; const h = L.holder.position, f = L.power * (.84 + .1 * Math.sin(t * 9.1) * Math.sin(t * 3.3) + .06 * Math.sin(t * 17) + .5 * L.beat);
    if (this.real_) { const P = g.pip, F = this.view.u.fish.value; F[0].set(P.pos.x, P.pos.y, P.pos.z, P.visible ? .30 * P.light : 0); F[1].set(h.x, h.y + .10, h.z, .34 * f); } // they light the stones and the walls
    fx.dot(h.x, h.y, h.z, 1.7, 0xff7a24, .10 * f, 0); fx.dot(h.x + .1, .03, h.z + .25, 1.9, 0xff7a24, .16 * f, 0); if (L.power > .6) fx.dot(h.x + .03 * Math.sin(t * 2), h.y + .02, h.z + .2, .36, 0xffb050, .10 + .22 * L.beat, 0);
    for (const p of this.gateLamps) fx.dot(p.x, p.y, p.z, 1.1, 0xffa040, .12, 0);
    this.view.weather = s > GATE + 4.5 ? 'after' : this.wet ? 'rain' : 'dusk'; g.sound.level.rain = g.filming ? g.sound.level.rain : this.wet ? .15 : 0;
  },
  async story(g, from) {
    const { ui, sound, pip, act } = g, L = this.lamp, say = (t, face, who = 'Ember') => ui.say(t, { who, face }), walk = g.touch ? 'Hold the screen to walk' : 'Hold W to walk · E to call Ember', film = n => showFilm(n, { sound, calm: () => g.prefs.calm, isPaused: () => ui.open || document.hidden, onLast: () => { g.under = n === 'fall'; } }), near = (ds, y, u = 0) => () => ({ s: g.s + ds, u: g.u + u, y, look: 'cat', near: 1 });
    sound.scene('lane');
    if (from < 1) {
      pip.visible = false; this.wet = true; this.trail.amount.value = 0;
      const lamp = place(...LAMP, .23);
      g.s = 2; g.u = -.4; g.yaw = .4;
      g.gazeAt = () => lamp;
      g.shot = () => ({ eye: [3.92, .54, .54], look: [2.8, -.57, .34], fov: 42, blur: 2, focus: 1.7 });
      await g.film(() => film('fall'));
      sound.level.wind = 0;
      readyReel('bridge');

      // Bramble comes down to the lantern's level. Three taps mean "you're safe".
      g.cut = true;
      await g.wait(1.2);
      g.lying = true;
      await g.moveCat(2.20, -.48, .4, .95);
      g.pawing = true;
      const reach = (out, up) => act({ ...STAND, pitch: .18, dip: .16, out: [out, 0], up: [up, 0] });
      for (let i = 0; i < 3; i++) {
        reach(.82, 1.15);
        await g.wait(.32);
        reach(1.75, .55);
        await g.wait(.15);
        L.knock(); sound.tap(0, .5);
        await g.wait(.22);
      }
      reach(0, 0);
      await g.wait(.55);
      g.pawing = false;
      g.lying = false;
      act(SIT);
      await g.moveCat(2.07, -.37, .42, .85);

      // A little light peeks out, then answers in the same rhythm.
      const m = place(LAMP[0], LAMP[1] + .14, .30);
      pip.pos.set(m.x, m.y, m.z); pip.last = null; pip.visible = true; pip.light = .35;
      g.pipAt = () => ({ s: LAMP[0], u: LAMP[1] + .28, y: .46, look: 'cat', near: 1 });
      await g.wait(.65);
      g.gazeAt = null;
      g.shot = () => ({ eye: [3.52, .96, .76], look: [2.72, -.36, .48], fov: 42, blur: 1.7 });
      L.power = .2;
      for (let i = 0; i < 3; i++) {
        pip.sparkle = 2.5;
        sound.tone(720, { a: .02, d: .34, g: .024, wet: .75 });
        await g.tween(.63, k => {
          const hop = Math.sin(k * Math.PI);
          pip.light = .45 + .15 * i + .38 * hop;
          g.pipAt = () => ({ s: 3.1, u: -.58 + .24 * (i + k), y: .46 + .08 * (i + k) + .13 * hop, look: 'cat', near: 1 });
        });
      }
      pip.light = 1;
      g.pipAt = near(1.14, .78, .36);
      await g.wait(.7);
      await say('I’m Ember. I’m a skyfish. I’m quite big for my age.', 'pip');
      act({ ...SIT, pitch: .3 });
      await g.wait(.35);
      await say('Ember?', 'bramble-warm', 'Bramble');
      g.pipAt = near(.98, .5, .2);
      await g.wait(.45);
      await say('Bram... ble. Is that you, or is that the scarf?', 'pip');
      // A small nod, then Ember rises to meet his gaze.
      act({ ...SIT, pitch: .52 });
      await g.wait(.4);
      act(SIT);
      g.pipAt = near(1.14, .77, .28);
      await g.wait(.6);
      await say('You. Good. It suits you.', 'pip-happy');
      act(STAND);
      g.gazeAt = () => place(this.shine.all[0].s, 0, .55);
      await g.moveCat(2.45, 0, 0, 1.3);
      act(null);
      g.save(1);
    }
    if (from < 2) {
      this.wet = true; L.power = .2; pip.visible = true; pip.light = 1;
      const T = this.trail, Q = this.shine;
      T.amount.value = 1;
      g.shot = null; g.gazeAt = null; g.follow();
      const doors = g.first ? buildGate(g, GATE) : null;
      if (doors && g.E.real) drift(g.E, this.view, doors.leaves);
      let lines;
      if (doors && g.preview === 'gate') {
        g.s = GATE - 3.18;
        g.u = g.fy = 0;
        g.guided = true;
        g.low = 23.6;
        g.cap = END;
        g.control = true;
        T.reach.value = GATE;
      } else {
        if (g.first) {
          g.guided = true;
          this.pace = .66; // a stroll, so there is time to talk between the lights
          g.look.x = g.look.y = 0;
          g.quest = Q;
          Q.start(g);
          // Leave the middle of the road clear for the next light.
          g.pipAt = t => ({ s: g.s + 3.15 + .28 * Math.sin(t * 1.8), u: g.u + .82, y: .58 + .12 * Math.sin(t * 2), look: g.speed < .2 ? 'cat' : 'ahead' });
        }
        g.control = true; g.cap = END; g.low = 2.3;
        ui.hint(walk);
        await g.until(() => g.s > 3.2);
        ui.hint(null);
        pip.sparkle = 2;
        sound.sparkle();
        // Keep speech in order, but never make the walk wait for a recording.
        const talk = async () => {
          await g.bark('That’s ours! We drop it when we fly. It goes all the way to where everyone’s going.', 6);
          if (!g.first) return;
          // A word for each light as it comes home. Anything a quick walker has already left behind goes unsaid.
          const all = Q.all.length, after = async (n, text) => { await g.until(() => Q.count >= n); if (Q.count < all) await g.bark(text, 3); };
          await after(1, 'That’s me! I felt that.');
          if (Q.count < all) await g.bark('Some of that’s mine. I think bits of me came off.', 4.2);
          await after(2, 'I’m getting warmer.');
          await after(3, 'One more. I can nearly see my own tail.');
          await g.until(() => Q.count === all);
          g.joy = 1; pip.sparkle = 4; sound.sparkle();
          await g.bark('That’s all of me! Look how bright I am!', 3.6);
          await g.bark('You’re good at this. You should be a fish.', 3);
        };
        lines = talk();
        if (g.first) {
          await g.until(() => Q.count === 1 && !g.air);
          const missed = await pounce(g, Q);
          result(g, 'pounce', starsFor(-missed, 0, -2), missed ? missed + (missed === 1 ? ' miss' : ' misses') : 'Every light, first time');
          ui.hint(walk);
          await g.until(() => g.s > GATE - 5);
          ui.hint(null);
        }
        await g.until(() => g.s > GATE - 4.6);
      }
      if (doors) {
        g.control = false;
        await lines;
        const slips = await openGate(g, GATE, doors);
        result(g, 'gate', starsFor(-slips, 0, -3), slips ? slips + (slips === 1 ? ' slip' : ' slips') : 'Solved without a slip');
        g.control = true;
        g.low = g.s - .25;
        ui.hint(walk);
        g.until(() => g.s > GATE - 1.75).then(() => ui.hint(null));
      }
      this.wet = false;
      g.pipAt = () => ({ s: GATE + 1, u: .12, y: 1.1, look: 'ahead' });
      await g.until(() => g.s >= GATE - .42);
      g.control = false; g.free = false; this.pace = 1;
      T.reach.value = 1e3;
      g.shot = () => ({ straight: 1, eye: [GATE - .9, .95, .5], look: [GATE + 3.4, -.1, 1.75], fov: 58 });
      // Keep the returning fish and her image in the paving in the same shot.
      const watchPool = () => place(GATE + 2.6, .05, .13);
      if (g.first) g.gazeAt = watchPool;
      g.pipAt = t => ({ s: GATE + 2.76, u: .18 * Math.sin(t * 2.3), y: .67 + .055 * Math.sin(t * 3), look: 'cat', soft: .1, near: 2 });
      await Promise.all([lines, g.wait(1.2)]);
      g.quest = null;
      await say('I’ll just catch them up.', 'pip-happy');
      // As high as the gutter, and no higher.
      g.gazeAt = null;
      sound.whoosh(.06, 1.2);
      g.pipAt = () => ({ s: GATE + 2.8, u: .05, y: 3.3, look: 'up' });
      await g.wait(1.9);
      g.pipAt = t => ({ s: GATE + 2.75, u: .05 + .18 * Math.sin(t * 9), y: 3.0 + .12 * Math.sin(t * 13), look: 'up' });
      await g.wait(1.2);
      g.pipAt = () => ({ s: GATE + 2.62, u: -.13, y: .61, look: 'cat', slow: 1, soft: .1, near: 2 });
      g.shot = () => ({ straight: 1, eye: [GATE - 1.0, .95, .85], look: [GATE + 2.2, -.05, .24], fov: 48 });
      await g.wait(1.35);
      if (g.first) g.gazeAt = watchPool;
      await g.wait(.85);
      await say('My fin’s gone wrong. I can only do low.', 'pip-lost');
      g.pipAt = () => ({ s: GATE + 2.52, u: .22, y: .65, look: 'ahead', soft: .1, near: 2 });
      g.shot = () => ({ straight: 1, eye: [GATE + .35, .62, .62], look: [GATE + 6.5, -.40, -.28], fov: 44 });
      await g.wait(2.8);
      await say('It’s quite dark, that way.', 'pip-lost');
      g.gazeAt = null;
      g.pipAt = near(1.0, .3, .16); g.shot = () => ({ eye: [GATE + 1.35, 1.5, .55], look: [GATE + .1, 0, .40], fov: 42 }); act({ pitch: .3 }); await g.wait(1.7); await say('You could come. If you wanted. I’m not scared.', 'pip');
      // He looks back at his dry doorway, then at Ember. Then he steps out, onto the first piece of gold.
      g.shot = () => ({ eye: [GATE + 2.0, -.75, .95], look: [GATE - 3, .15, .8], fov: 44 }); g.pipAt = near(1.0, .7, .45); if (g.first) { const d = place(2.2, -1.5); g.gazeAt = () => ({ x: d.x, y: .5, z: d.z }); } act({ pitch: .05, yaw: 0 }); await g.moveCat(g.s, 0, .9, .7); act({ pitch: .02, yaw: .8 }); await g.wait(2.2); g.gazeAt = null; act({ yaw: 0 }); await g.moveCat(g.s, 0, 0, .8); act({ yaw: -.4 }); await g.wait(1.2); act({ yaw: 0 });
      sound.song = 'home'; sound.musicOn = true; g.pipAt = near(1.1, .75, .2); g.shot = () => ({ straight: 1, eye: [g.s + 1.05, 1.9, .85], look: [g.s + .72, 0, .55], fov: 42 }); await g.moveCat(GATE + 2.1, 0, 0, 2.3); act({ pitch: .02, yaw: 0 }); pip.sparkle = 2; await g.wait(.9); await say('All right. But only because you want to.', 'pip-happy'); act(null); g.save(2);
    }
    if (from < 3) { this.pace = 1; readyReel('bridge'); this.wet = false; L.power = .2; pip.visible = true; sound.song = 'home'; sound.musicOn = true; g.shot = null; g.follow();
      if (g.first) { g.guided = true; g.look.x = g.look.y = 0; }
      g.control = true; g.cap = END; g.low = GATE + 1; await g.until(() => g.s >= END - .05); g.control = false; g.guided = false; g.gazeAt = () => place(END + 4, 0, .7); await g.fade(true); g.gazeAt = null; g.save(3); g.fade(false); await g.film(() => film('bridge')); }
    g.finish();
  }
};
