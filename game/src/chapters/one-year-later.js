import { lane, place } from './firefly-lane.js';
import { makeShoal } from '../shoal.js';
import { showFilm, readyReel } from '../film.js';
import { makeRibbon } from '../engine.js';
import { STAND } from '../pose.js';
import { lanternOut } from '../quests/lantern-out.js';
// Epilogue. The same street, the same doorway and the same camera, one year on. Dialogue follows docs/SCRIPT.md word for word.
const smooth = (x, a, b) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, CAT = [2.30, -.62], LAMP = [3.42, -1.12], N = 210;
export const later = {
  ...lane, title: 'One Year Later', label: 'Epilogue', first: 23, spawn: [CAT[0]], song: 'last', weather: 'night',
  build(E, view, kit, fx) {
    lane.build.call(this, E, view, kit, fx); this.trail.amount.value = 0; this.lamp.holder.visible = false;
    // His lantern. Somebody has mended it, with a patch that doesn't quite match. Nobody is in it.
    { const T = E.kit.textures, b = kit.loose(), PAPER = 0xe6d3ae, RIB = 0x9a7444, INK = 0x3a2a26, R = v => .235 * Math.pow(Math.sin(Math.PI * (.10 + .80 * v)), .55), H = .50; b.grid(56, 26, (u, v) => { const a = u * 6.2832, r = R(v) * (1 + .010 * Math.cos(v * 26 * 3.1416)); return [Math.sin(a) * r, .045 + H * v, Math.cos(a) * r]; }, PAPER, T.silk); for (let i = 1; i < 13; i++) { const v = i / 13; b.path(44, u => [Math.sin(u * 6.2832) * (R(v) + .003), .045 + H * v, Math.cos(u * 6.2832) * (R(v) + .003)], .0032, RIB, 0, 5); } for (const y of [.03, .06 + H]) b.post(0, y, 0, .142, .042, INK, T.wood, .142, 28); b.path(22, u => [Math.cos(Math.PI * u) * .13, .08 + H + .15 * Math.sin(Math.PI * u), 0], .006, RIB, 0, 6); b.grid(10, 8, (u, v) => { const w = .34 + .30 * v, a = -.55 + (u - .5) * .74, r = R(w) + .006; return [Math.sin(a) * r, .045 + H * w, Math.cos(a) * r]; }, 0xd98a5a, T.silk); for (const [u, v] of [[0, .5], [1, .5], [.5, 0], [.5, 1]]) { const w = .34 + .30 * v, a = -.55 + (u - .5) * .74, r = R(w) + .008; b.ball(Math.sin(a) * r, .045 + H * w, Math.cos(a) * r, .008, .008, .008, INK, 0, 8, 6); } const o = kit.add(b), q = place(...LAMP); o.position.set(q.x, 0, q.z); o.rotation.y = .5; this.out = lanternOut({ holder: o, place, start: LAMP, glints: [[1.0, .75], [4.6, .95], [5.9, -.35], [.2, -.6], [3.0, 1.35]] }); }
    this.shoal = makeShoal(E, view, N, { scale: .40, near: 45 }); this.scrap = makeRibbon(E, view); this.fall = []; readyReel('home');
    // A river of them, crossing over the roofs. pass runs from 0, before the first, to 1, after the last.
    { const m = place(8.5); this.shoal.at = (f, t) => { const q = -30 + 104 * (this.pass || 0) - 44 * f.b, a = (f.a - .5) * 2; return [m.x + q, 7.4 + 2.6 * f.c + 1.0 * Math.sin(q * .16 + t * .2) + .06 * Math.abs(q), m.z - 2 + a * 5.5 + 1.4 * Math.sin(q * .11)]; }; } this.shoal.hurry = 6;
  },
  update(t, dt, s, g) {
    lane.update.call(this, t, dt, s, g); const S = this.view.settings, fx = this.fx; this.view.weather = 'night'; this.night = (this.night ?? .42) + ((this.nightTo ?? .42) - (this.night ?? .42)) * (1 - Math.exp(-dt * .55)); S.dusk.value = this.night; this.shoal.visible = this.pass > 0 && this.pass < 1; this.shoal.update(t, dt);
    if (g.first) this.out.update(t, dt, fx, g); this.scrap.mesh.visible = !g.first;
    { const h = g.hero, a = h.yaw - .55, R = this.scrap, x = h.pos.x + Math.sin(a) * .33, z = h.pos.z + Math.cos(a) * .33; R.length = .3; R.a = { x, y: h.pos.y + .30, z }; R.b = { x: x + Math.sin(a) * .12, y: h.pos.y + .06 + .01 * Math.sin(t * 1.3), z: z + Math.cos(a) * .12 }; R.low = .02; R.update(t); }
    // Their light comes down into the street, and a little gold with it.
    const k = this.shoal.visible ? smooth(this.pass, .06, .26) * (1 - smooth(this.pass, .66, .92)) : 0; for (let i = 0; i < 5; i++) { const q = place(i * 2.2 - 1, 1.2 * Math.sin(t * .4 + i * 2)); fx.dot(q.x, .04, q.z, 3.0, 0xffa030, .10 * k * (.8 + .2 * Math.sin(t * 1.1 + i)), 0); } if (Math.random() < dt * 16 * k) { const q = place(Math.random() * 8, (Math.random() - .5) * 4); this.fall.push({ x: q.x, y: 3.6, z: q.z, p: Math.random() * 6 }); } this.fall = this.fall.filter(d => { d.y -= dt * .62; fx.dot(d.x + .12 * Math.sin(t * 1.4 + d.p), d.y, d.z, .030, 0xffd27a, .8 * smooth(d.y, 0, .3), 1); return d.y > .02; }); g.sound.level.rain = 0; g.sound.level.wind = .05 + .03 * Math.sin(t * .5) + .10 * k;
  },
  async story(g) {
    const { ui, sound, pip, act } = g, cat = place(...CAT); void cat; pip.visible = false; pip.pos.set(0, -40, 0); g.pipAt = null; sound.song = 'last'; sound.musicOn = false; sound.nextNote = 0; sound.purr(0); g.control = false; g.free = false; this.pass = 0; this.night = this.nightTo = .42; this.wet = false; this.lamp.power = 0; g.s = CAT[0]; g.u = CAT[1]; g.yaw = .42;
    const loaf = { ...STAND, curl: 1, sleep: 1, pitch: .30, dip: .22, blink: 1 }, home = () => ({ eye: [4.35, .78, .62], look: [2.72, -.72, .30], fov: 42, blur: 1.6 }); act(loaf); Object.assign(g.lead, { curl: 1, sleep: 1, pitch: .30, dip: .22 }); g.shot = home; g.cut = true; if (g.first) { g.shutK = 1; g.gazeAt = () => ({ s: 6.5, u: .3, y: .7, k: 1.4 }); } await g.wait(5.0);
    // Gold moves across the rooftops. They are going over.
    sound.musicOn = true; g.tween(27, k => { this.pass = .02 + .98 * k; }); await g.wait(3.6); g.shot = () => ({ eye: [.55, .25, .60], look: [6.4, -.10, 4.35], fov: 62 }); if (g.first) g.gazeAt = () => ({ x: place(8.5).x + 7 * Math.sin(g.t * .16), y: 8.4, z: place(8.5).z, k: .9 }); await g.wait(2.6); act({ ...loaf, sleep: .2, blink: 0, pitch: 0, dip: 0 }); await g.wait(1.4); act({ ...loaf, sleep: 0, blink: 0, pitch: -.55, dip: -.06 }); await g.wait(5.4);
    // He looks for a long time, along the whole river of them.
    g.shot = () => ({ eye: [3.55, .22, .52], look: [2.42, -.66, .52], fov: 36, blur: 2.8 }); g.cut = true; act({ ...loaf, sleep: 0, blink: 0, pitch: -.42, yaw: -.45, dip: -.04 }); await g.wait(2.8); act({ ...loaf, sleep: 0, blink: 0, pitch: -.44, yaw: .30, dip: -.04 }); await g.wait(3.2); act({ ...loaf, sleep: 0, blink: 0, pitch: -.36, yaw: .55, dip: -.02 }); await g.wait(3.6);
    // None of them stops. He puts his chin back on his paws.
    if (g.first) { /* what they leave behind */ this.out.fallen(); act(STAND); g.gazeAt = () => ({ ...this.out, y: .3, k: 1.2 }); sound.musicOn = false; this.nightTo = .60; await g.wait(2.6); act(null); g.goal = null; g.lead = null; g.gazeAt = null; g.low = 0; g.cap = 7.2; g.shot = null; g.control = true; await this.out.play(g); g.control = false; const L = this.out; g.gazeAt = () => ({ x: L.x, y: .4, z: L.z, k: 1.6 }); await g.moveCat(CAT[0], CAT[1], .42, Math.max(1.6, Math.hypot(g.s - CAT[0], g.u - CAT[1]) / 1.2)); }
    sound.musicOn = false; this.nightTo = .66; act({ ...loaf, sleep: 0, blink: 0, pitch: -.05, yaw: .1, dip: 0 }); await g.wait(2.4); act({ ...loaf, sleep: .4, blink: 0, pitch: .18, dip: .12 }); await g.wait(1.6); act(loaf); await g.wait(1.6); g.shot = home; await g.wait(2.8); this.nightTo = .92; await g.wait(6.5);
    // For a while, nothing happens at all.
    if (g.first) g.gazeAt = () => ({ x: this.out.x, y: .45, z: this.out.z, k: 2 }); for (let i = 0; i < 3; i++) { sound.tap(0, .42 + .08 * i); await g.wait(.62); } await g.wait(1.2); g.shot = () => ({ eye: [3.35, -.06, .42], look: [2.45, -.60, .40], fov: 34, blur: 2.6 }); g.cut = true; act({ ...loaf, sleep: 0, blink: 0, pitch: -.02, dip: 0, yaw: -.2 }); await g.wait(1.5); ui.prompt(true); await g.waitForCall(9); ui.prompt(false); await g.wait(.9); sound.musicOn = true; sound.nextNote = 0; await g.film(async () => { const off = await showFilm('home', { sound, calm: () => g.prefs.calm, isPaused: () => ui.open || document.hidden, hold: true }); await g.wait(1.8); await g.fade(true); off?.(); }); sound.purr(0); act(null); g.save(24); g.finish();
  }
};
