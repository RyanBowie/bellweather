import { regrow, seams, makeGrass } from '../foliage.js';
import { playFilm, preload } from '../film.js';
// Chapter 1, in the original Firefly Lane. Dialogue follows docs/SCRIPT.md word for word.
// The walk: s is metres travelled, u is metres right of centre. North up the lane, then left to the canal.
const X = 56.5, Z = 22.5, TURNZ = -12.9, R = 1.8, BEND = Z - TURNZ - R, ARC = R * Math.PI / 2, END = BEND + ARC + X - R - 53.2, GATE = 30.4, LAMP = [3.1, -.86];
export function place(s, u = 0, y = 0) { const a = Math.max(0, Math.min(Math.PI / 2, (s - BEND) / R)), past = Math.max(0, s - BEND - ARC); return { x: X - R * (1 - Math.cos(a)) - past + Math.cos(a) * u, y, z: Z - Math.min(s, BEND) - R * Math.sin(a) - Math.sin(a) * u, a }; }
export const lane = {
  title: 'Firefly Lane', first: 0, end: END, place, song: 'home', spawn: [0, 2.45, GATE + 2.1, END], weather: 'dusk',
  build(E, view, kit, fx) {
    this.fx = fx; this.view = view; const wood = 0x7d3126, dark = 0x4a2a24, gold = 0xe0a94a, tile = 0x3f4a5c, T = E.kit.textures;
    // The lane is only this end of the old town: what nobody comes near is grown more coarsely.
    const S0 = [...Array(60)].map((_, i) => place(i / 59 * END)), away = p => Math.min(...S0.map(q => Math.hypot(q.x - p.x, q.z - p.z))); regrow(E, view, { from: away }); const xs = S0.map(q => q.x), zs = S0.map(q => q.z); this.grass = makeGrass(E, view, seams(E.stage, [Math.min(...xs) - 4, Math.max(...xs) + 4, Math.min(...zs) - 4, Math.max(...zs) + 4], { count: 9000, reach: .20, tall: .8, test: (x, z) => { const d = away({ x, z }); return d > .95 && d < 4.2; } }));
    // One of the lane's own paper lanterns, fallen on its side.
    const L = kit.loose(); E.kit.lantern(L, 0, 0, 0, 1.18, false, 0, -1); const lamp = kit.add(L), holder = kit.group(), p = place(...LAMP); holder.add(lamp); holder.position.set(p.x, .235, p.z); holder.rotation.set(0, .5, 0); this.lamp = { holder, lamp, rock: 0, beat: 0, power: 1, open: 0, knock: () => { this.lamp.rock = this.lamp.beat = 1; } };
    // A small roofed gate at the end of the lane, dry underneath, with three chimes that hang still.
    const g = kit.pen(), H = 2.95, W = 1.86;
    for (const x of [-W, W]) for (const z of [-.95, .95]) { g.box(x, .09, z, .34, .18, .34, 0x77747c, T.stone); g.box(x, H / 2, z, .17, H, .17, wood, T.wood); g.box(x, .3, z, .19, .09, .19, gold, T.metal); g.box(x, H - .42, z, .19, .05, .19, gold, T.metal); }
    for (const z of [-.95, .95]) { g.box(0, H - .1, z, W * 2 + .9, .19, .19, wood, T.wood); g.box(0, H - .5, z, W * 2 + .3, .1, .11, wood, T.wood); g.box(0, H - .3, z, .16, .3, .08, wood, T.wood); }
    for (const x of [-W, W]) g.box(x, H + .06, 0, .15, .15, 2.5, dark, T.wood); for (let i = -4; i <= 4; i++) g.box(i * .52, H + .16, 0, .06, .07, 2.9, dark, T.wood); g.box(0, H - .03, 0, .1, .1, 1.9, wood, T.wood);
    const RX = 2.62, RZ = 1.68, y0 = H + .12, y1 = H + 1.12, roof = z => { const t = Math.abs(z) / RZ; return y1 + (y0 - y1) * (1.28 * t - .28 * t * t); };
    for (const k of [-1, 1]) { g.grid(2, 10, (a, b) => [(a * 2 - 1) * RX * k, roof(b * RZ) - .02, b * RZ * k], tile, T.tile); g.grid(2, 6, (a, b) => [-(a * 2 - 1) * RX * k, roof(b * RZ) - .08, b * RZ * k], dark, T.boards); for (let i = 0; i <= 22; i++) { const x = -RX + 2 * RX * i / 22; for (let j = 0; j < 7; j++) { const a = j / 7 * RZ, b = (j + 1) / 7 * RZ; g.rod([x, roof(a) + .012, a * k], [x, roof(b) + .012, b * k], .042, tile, T.tile, .046, 7); } g.post(x, roof(RZ) + .012, (RZ + .005) * k, .05, .02, 0x5a6678, T.tile, .05, 9); } g.box(0, roof(RZ) - .06, RZ * k, RX * 2, .09, .05, dark, T.wood); }
    g.box(0, y1 + .07, 0, RX * 2 + .1, .2, .24, tile, T.tile); g.box(0, y1 + .2, 0, RX * 2 + .16, .07, .16, 0x5a6678, T.tile); for (const k of [-1, 1]) g.box(k * (RX + .03), y1 + .1, 0, .12, .34, .34, 0x5a6678, T.tile);
    const gate = kit.add(g), q = place(GATE); gate.position.set(q.x, 0, q.z); this.gateLamps = [-1.35, 1.35].map(x => { const n = kit.loose(); E.kit.lantern(n, 0, 0, 0, .62, false, .2, -1); const o = kit.add(n); o.position.set(q.x + x, H - .95, q.z + .95); return o.position; });
    this.chimes = [-.72, 0, .72].map((u, i) => { const y = [1.92, 1.72, 1.98][i], c = [0x54dfcb, 0xffaf49, 0xff6879][i], b = kit.pen(), top = H - .1; b.post(0, (y - top) / 2, 0, .008, top - y, 0xe8c98a, 8); const o = y - top; b.ball(0, o - .10, 0, .13, .115, .13, c, 10, 20, 12); b.post(0, o - .165, 0, .128, .024, gold, 8); b.post(0, o - .26, 0, .005, .2, 0xe8c98a, 8); b.box(0, o - .43, 0, .085, .24, .01, 0xffe5aa, 10); for (let j = 0; j <= i; j++) b.box(0, o - .39 - .045 * j, .008, .05, .016, .005, wood, 8); const m = kit.add(b), w = place(GATE, u); m.position.set(w.x, top, w.z); return { m, y: y - .1, u, swing: 0, x: w.x, z: w.z, lit: 0 }; });
  },
  ring(i, sound) { sound.chime(i); this.chimes[i].swing = this.chimes[i].lit = 1; },
  update(t, dt, s, g) {
    this.grass.update(g.eye);
    const L = this.lamp, fx = this.fx; L.rock *= Math.exp(-dt * 5); L.beat *= Math.exp(-dt * 6); const roll = Math.sin(t * 31) * .09 * L.rock; L.lamp.rotation.set(roll, 0, Math.PI / 2 - .06); L.lamp.position.y = Math.abs(Math.sin(t * 24)) * .014 * L.rock; const h = L.holder.position, f = L.power * (.84 + .1 * Math.sin(t * 9.1) * Math.sin(t * 3.3) + .06 * Math.sin(t * 17) + .5 * L.beat);
    fx.dot(h.x, h.y, h.z, 1.7, 0xff7a24, .10 * f, 0); fx.dot(h.x + .1, .03, h.z + .25, 1.9, 0xff7a24, .16 * f, 0); if (L.power > .6) fx.dot(h.x + .03 * Math.sin(t * 2), h.y + .02, h.z + .2, .36, 0xffb050, .10 + .22 * L.beat, 0);
    for (const p of this.gateLamps) fx.dot(p.x, p.y, p.z, 1.1, 0xffa040, .12, 0); for (const c of this.chimes) { c.swing *= Math.exp(-dt * .9); c.lit *= Math.exp(-dt * .5); c.m.rotation.z = Math.sin(t * 5.2) * .2 * c.swing; fx.dot(c.x, c.y, c.z, .5 + .5 * c.lit, 0xffc070, .05 + .25 * c.lit, 0); }
    this.view.weather = s > GATE + 4.5 ? 'after' : 'dusk'; g.sound.level.rain = g.filming ? g.sound.level.rain : 0;
  },
  async story(g, from) {
    const { ui, sound, pip, act } = g, L = this.lamp, say = (t, face, who = 'Pip') => ui.say(t, { who, face }), walk = g.touch ? 'Hold the screen to walk' : 'Hold W to walk', film = n => playFilm(n, { sound, calm: () => g.prefs.calm, isPaused: () => ui.open || document.hidden, onLast: () => { g.under = n === 'fall'; } }), near = (ds, y, u = 0) => () => ({ s: g.s + ds, u: g.u + u, y, look: 'cat', near: 1 });
    if (from < 1) {
      pip.visible = false; g.pipAt = () => ({ s: LAMP[0], u: LAMP[1], y: .3 }); g.cap = .02; await g.film(() => film('fall')); sound.level.wind = 0; preload('bridge'); g.control = true; g.cap = 1.3; ui.hint(walk);
      const taps = gap => { sound.taps(gap); [0, 1, 2].forEach(i => g.wait(i * gap).then(L.knock)); }; await g.wait(2.2); taps(.42); await g.wait(1.5); ui.hint(null); ui.prompt(true); await g.meowed(6); ui.prompt(false); await g.wait(1.1); taps(.15); g.cap = 2.0; await g.wait(.8); if (g.s < 1.5) ui.hint(walk); await g.until(() => g.s >= 1.96); ui.hint(null); g.control = false;
      // Bramble noses the lantern open.
      g.shot = () => ({ eye: [1.5, 1.45, .85], look: [2.75, -.38, .36], fov: 40 }); await g.moveCat(2.28, -.34, .42, 1.0); act({ pitch: .72, dip: .55 }); await g.wait(.9); L.knock(); sound.tap(0, .6); await g.wait(.6); L.knock(); sound.whoosh(.07, .4); act({ pitch: -.12, dip: 0 }); await g.wait(.2);
      const m = place(LAMP[0] - .12, LAMP[1] + .34, .3); pip.pos.set(m.x, m.y, m.z); pip.last = null; pip.visible = true; pip.sparkle = 3; g.pipAt = null; sound.sparkle(); g.tween(1, k => { L.power = 1 - .8 * k; });
      const c = g.catPos(), a0 = Math.atan2(m.x - c.x, m.z - c.z); g.shot = () => ({ eye: [1.0, 1.25, 1.25], look: [2.5, -.1, .5], fov: 54 }); g.moveCat(2.45, -.05, 0, .8); await g.tween(2.8, k => { const e = k * k * (3 - 2 * k), q = g.catPos(), a = a0 - e * Math.PI * 2.1, r = .72 + .25 * Math.sin(Math.min(1, k * 4) * 1.57); pip.pos.set(q.x + Math.sin(a) * r, .3 + .5 * Math.sin(Math.min(1, k * 3) * 1.57) + .14 * Math.sin(a * 2), q.z + Math.cos(a) * r); });
      pip.sparkle = 1; g.pipAt = near(.92, .70); g.shot = () => ({ eye: [2.92, 1.75, .74], look: [2.92, -.05, .60], fov: 36 }); act({ pitch: .02 }); await g.wait(1);
      await say('You heard me! I tapped and you heard me!', 'pip-happy'); await say('I’m Pip. I’m a skyfish. I’m quite big for my age.', 'pip');
      g.pipAt = near(.80, .42); g.shot = () => ({ eye: [3.0, 1.3, .52], look: [2.98, -.05, .50], fov: 34 }); act({ pitch: .5, dip: .15 }); await g.wait(1); await say('Bram... ble. Are you Bramble, or is the bell Bramble?', 'pip'); act({ pitch: .32, blink: 1 }); await g.wait(.3); act({ blink: 0 }); await g.wait(.7); await say('You. Good. It suits you.', 'pip-happy');
      g.pipAt = near(.64, .40); await g.wait(.5); sound.tap(0, .12); L.knock(); g.pipAt = near(.84, .44); await g.wait(1.7); await say('Your bell’s broken.', 'pip'); act({ pitch: .85, dip: .5 }); await g.wait(1.2); await say('I still like it.', 'pip-happy'); act(null); g.save(1);
    }
    if (from < 2) {
      L.power = .2; pip.visible = true; g.shot = null; g.follow(); g.control = true; g.cap = GATE - .35; g.until(() => g.s > 8).then(() => g.bark('My family’s up there. I think. There was a lot of falling.', 4.2)); g.until(() => g.s > 17.5).then(() => g.bark('They’ll be looking for me. Mum’s very good at looking.', 4));
      await g.until(() => g.s > GATE - 4.6); const ch = this.chimes[1]; g.pipAt = () => ({ s: GATE - .14, u: ch.u, y: ch.y, look: 'ahead' }); await g.wait(1.5); this.ring(1, sound); g.pipAt = () => ({ s: GATE + .9, u: .15, y: 1.15, look: 'cat' }); await g.wait(2.4); sound.mum();
      g.pipAt = () => ({ s: GATE + 1.15, u: .1, y: 1.2, look: 'ahead' }); await g.until(() => g.s >= GATE - .42); g.control = false; g.shot = () => ({ straight: 1, eye: [GATE - 1.9, .42, .98], look: [GATE + 7, -.35, 1.75], fov: 44 }); await g.wait(2.3); await say('That’s my mum.', 'pip-lost');
      g.shot = () => ({ straight: 1, eye: [GATE - .9, .95, .5], look: [GATE + 3.4, -.1, 1.95], fov: 58 }); sound.whoosh(.06, 1.2); g.pipAt = () => ({ s: GATE + 2.8, u: .05, y: 3.3, look: 'up' }); await g.wait(1.9); g.pipAt = t => ({ s: GATE + 2.75, u: .05 + .18 * Math.sin(t * 9), y: 3.0 + .12 * Math.sin(t * 13), look: 'up' }); await g.wait(1.2); g.pipAt = () => ({ s: GATE + 1.7, u: .05, y: .85, look: 'cat', slow: 1 }); g.shot = () => ({ straight: 1, eye: [GATE - 1.0, .95, .85], look: [GATE + 2.2, -.05, .92], fov: 48 }); await g.wait(2.2); await say('There’s no wind. I can’t climb without any wind.', 'pip-lost');
      g.pipAt = () => ({ s: GATE + 2.0, u: .12, y: 1.35, look: 'ahead' }); g.shot = () => ({ straight: 1, eye: [GATE + .9, .35, 1.25], look: [GATE + 12, -.3, 2.75], fov: 36 }); await g.wait(3); g.pipAt = near(1.0, .3, .16); g.shot = () => ({ eye: [GATE + 1.35, 1.5, .55], look: [GATE + .1, 0, .36], fov: 42 }); act({ pitch: .5 }); await g.wait(1.7); await say('You’ve got legs.', 'pip');
      // He looks back at his dry doorway, then at Pip. Then he steps out.
      g.shot = () => ({ eye: [GATE + 2.0, -.75, .95], look: [GATE - 3, .15, .8], fov: 44 }); g.pipAt = near(1.0, .7, .45); act({ pitch: .05, yaw: 0 }); await g.moveCat(g.s, 0, .9, .7); act({ pitch: .02, yaw: .8 }); await g.wait(2.2); act({ yaw: 0 }); await g.moveCat(g.s, 0, 0, .8); act({ yaw: -.4 }); await g.wait(1.2); act({ yaw: 0 });
      sound.song = 'home'; sound.musicOn = true; g.pipAt = near(1.1, .75, .2); g.shot = () => ({ straight: 1, eye: [g.s + 1.05, 1.9, .85], look: [g.s + .72, 0, .55], fov: 42 }); await g.moveCat(GATE + 2.1, 0, 0, 2.3); act({ pitch: .02, yaw: 0 }); await g.wait(.6); await say('I’m faster than you, so I’ll go in front. But I’ll wait for you. I’ll always wait. I promise.', 'pip'); act(null); g.save(2);
    }
    if (from < 3) { L.power = .2; pip.visible = true; sound.song = 'home'; sound.musicOn = true; g.shot = null; g.follow(); g.control = true; g.cap = END; await g.until(() => g.s >= END - .05); g.control = false; await g.fade(true); g.save(3); g.fade(false); await g.film(() => film('bridge')); }
    g.finish();
  }
};
