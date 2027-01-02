import { marketRun } from '../quests/chase.js';
import { runStreet } from '../quests/run-street.js';
import { result, starsFor } from '../quests/score.js';
import { buildMarket, boats, FISH, LITTER } from './lantern-market-map.js';
import { ribbonStall } from '../quests/ribbons.js';
import { marketGuide } from '../quests/market-ui.js';
import { marketBarrel, marketSearch, marketVisits } from '../quests/market-scenes.js';
import { makeSilhouette } from '../silhouette.js';
import { regrow, seams, makeGrass } from '../foliage.js';
import { litter } from '../greenery.js';
import { skyfish, makeRibbon } from '../engine.js';
import { makeTrail } from '../trail.js';
import { makeEyes } from '../eyes.js';
import { SIT, STAND } from '../pose.js';
// Chapter 2. s is metres walked from the step, u metres right of centre.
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
  roam: { width: s => [-3.2, 3.2], solid: [], stray: 9, surface: () => 'stone', litter: [0xf0a0a8, 0xf8c8c0, 0xe08890], leaves: () => Math.random() < .3, sights: [...STALLS, [19.1, -2.0, 1.2], [22.4, 2.3, 1.3], [33.6, 2.0, 1.2]].map(([s, u, y]) => ({ x: u, y, z: Z0 - s })) },
  voice(who) { return who === 'Alley cat' ? this.cast.x : null; },
  map: (E, at) => buildMarket(E, at === 3), floor: s => .2 * (1 - smooth(s, 2.25, 2.55)),
  // Who is out tonight. Stallholders stand behind their counters; everyone else is shopping.
  people({ cast, world }, E) {
    const R = E.residents, like = (n, o) => ({ ...R[n], ...o }), P = this.cast = {}, facing = side => -side * Math.PI / 2, keeper = (name, look, s, side, du = 0) => { P[name] = cast(look, { x: side * 4.08, y: .62, z: Z0 - s + du, yaw: facing(side) }); }, guest = (name, look, s, u, yaw, rest) => { P[name] = cast(look, { x: u, z: Z0 - s, yaw }); P[name].actor.rest = !!rest; };
    keeper('fruit', R.Yuzu, 5.2, -1); keeper('hats', R.Sora, 7.6, 1, .3); P.hats.actor.pos.y += .25; keeper('soup', R.Mochi, 9.9, -1, -.35); keeper('fish', R.Nori, 12.2, 1); keeper('grill', like('Nori', { scarf: 0xd9772e, size: .28 }), 14.6, -1, -.6); keeper('lights', like('Yuzu', { scarf: 0xc63a32, size: .272 }), 16.9, 1, .1); keeper('pots', R.Kumo, 19.1, -1); keeper('buns', like('Mochi', { scarf: 0xb83a34, size: .285 }), 33.6, 1);
    guest('a', like('Sora', { scarf: 0x7a4fa0, size: .25 }), 9.3, -1.72, -E90); guest('b', like('Kumo', { scarf: 0x2c7d80, size: .29 }), 12.9, 1.85, 1.35); guest('c', like('Mochi', { scarf: 0xe0912f, size: .235 }), 15.2, -1.9, -1.2, 1); guest('d', like('Yuzu', { scarf: 0x2f4470, size: .3 }), 18.6, -1.95, -1.9); guest('e', like('Nori', { scarf: 0x7a3a5e, size: .275 }), 21.4, 1.95, 1.75);
    // Three who have not had their supper. They keep to the gap between two stalls until they are wanted.
    { const S = R.Stanley, rough = (k, m) => (i, t, e, n, s) => { S.paint(i, t, e, n, s); const c = i.color, l = .3 * c.r + .55 * c.g + .15 * c.b; c.setRGB((l * m + (c.r - l) * .5) * k[0], (l * m + (c.g - l) * .5) * k[1], (l * m + (c.b - l) * .5) * k[2]); }, plain = { ...S, lounge: undefined, pads: undefined, position: undefined, scarf: null }; [['x', 14.55, 3.05, .31, [1.06, .92, .76], .80], ['y', 13.95, 3.35, .285, [.92, .92, .98], .52], ['z', 15.15, 3.35, .275, [1.12, .86, .66], .66]].forEach(([n, s, u, size, k, m]) => { P[n] = cast({ ...plain, name: n, size, paint: rough(k, m) }, { x: u, z: Z0 - s, yaw: -E90 }); P[n].visible = false; }); }
    P.solaire = cast(R.Solaire, { x: -2.3, z: Z0 - 31.3, yaw: 1.45 }); P.stanley = cast(R.Stanley, world.stanley);
  },
  build(E, view, kit, fx) {
    this.trail = makeTrail(E, view, { place, from: -4, to: END + 7, per: 24, ground: (x, z, s) => .2 * (1 - smooth(s, 2.25, 2.55)) + .004 }); this.fx = fx; this.view = view; this.ribbon = makeRibbon(E, view); this.paper = skyfish(E, view, FISH.length, true); this.hold = new E.Group();
    this.stall = ribbonStall(E, view, kit, [[29.95, [.62, .02, .03], 'red'], [30.45, [.03, .16, .50], 'blue'], [30.95, [.95, .42, .035], 'gold'], [31.45, [.05, .34, .16], 'green'], [31.95, [.40, .06, .42], 'plum']].map(([s, dye, name], i) => ({ x: -2.02 + .05 * (i % 2), y: 1.72, z: Z0 - s, len: 1.02 + .12 * (i % 3), dye, name, right: name === 'gold', turn: E90 }))); this.stall.show(false);
    this.barrel = marketBarrel(E, kit, place);
    this.shade = makeSilhouette(E, view); this.shade.mesh.position.set(3.86, 0, Z0 - 14.5); this.shade.mesh.rotation.y = -E90;
    if (E.real) litter(E, view, LITTER, { size: [.026, .052], dyes: [[.24, .070, .022], [.30, .13, .030], [.14, .060, .026], [.36, .24, .09]] });
    view.u.soak.value = 1; regrow(E, view, { from: p => p.z < -10 ? 7 : 4 }); this.grass = makeGrass(E, view, seams(E.stage, [-7, 7, -16, 34], { count: 9000, reach: .22, tall: .85 }));
  },
  // The long street for the run is laid out while the book is still opening, not in the middle of the story.
  async prepare(g, meter) {
    this.street = null; if (!g.first || g.entry !== 3) return;
    await meter.paint(); this.street = runStreet(g); this.street.hide();
  },
  // Its own paint takes some seconds to mix. Draw it once behind the title card, wherever it is, and put it away again.
  warm(g) {
    const S = this.street; if (!S) return; const all = new Map(); for (const m of S.meshes) { m.visible = true; m.traverse(o => { all.set(o, o.frustumCulled); o.frustumCulled = false; }); }
    g.view.render(.016, false, null, .016, false); for (const [o, was] of all) o.frustumCulled = was; S.hide();
  },
  update(t, dt, s, g) {
    this.barrel.update(t, dt); if (g.E.real) g.E.flat = this.floor(s);
    if (g.first) {
      if (g.quest?.update && g.quest !== this.stall) g.quest.update(t, dt, this.fx, g);
      if (!g.quest && this.guide) {
        if (g.control && !this.lost && !this.tied) this.visits();
        else this.guide.hide();
      }
    }
    if (this.shade) { const S = this.shade, k = 1 - Math.exp(-dt * 3); S.arch.value += (Math.min(1, this.puff || 0) - S.arch.value) * k; S.puff.value = Math.min(1.25, (this.puff || 0) * .62); S.amount.value += ((this.shadeTo || 0) - S.amount.value) * k; S.mesh.visible = S.amount.value > .02; const z = 1.25 + 1.15 * Math.min(1.7, this.puff || 0); S.mesh.scale.set(z, z, 1); }
    if (g.first) { this.stall.show(s > 24 && !this.tied || !!g.quest?.list); this.stall.update(t, dt); if (g.pip.film) g.pip.bow = this.tied ? 1 : 0; }
    this.grass.update(g.eye); { const U = this.view.u.puff; this.puff = (this.puff || 0) + ((this.puffTo || 0) - (this.puff || 0)) * (1 - Math.exp(-dt * 1.6)); U.value = this.puff; }
    const o = this.hold, P = g.pip.pos; for (let i = 0; i < FISH.length; i++) { const f = FISH[i], near = g.pip.visible ? Math.max(0, 1 - Math.hypot(P.x - f.x, P.y - f.y, P.z - f.z) / .7) : 0; f.push = (f.push || 0) + (near - (f.push || 0)) * Math.min(1, dt * 5); o.position.set(f.x + .02 * Math.sin(t * .8 + i), f.y, f.z); o.rotation.set(f.flat ? 1.45 : .05 * Math.sin(t + i * 1.7), f.yaw + (f.flat ? 0 : .25 * Math.sin(t * .5 + i * 2.1) + f.push * 1.6 * Math.sin(t * 6 + i)), 0, 'YXZ'); o.scale.set(.118 * f.s, .134 * f.s, .075 * f.s); o.updateMatrix(); this.paper.setMatrixAt(i, o.matrix); } this.paper.instanceMatrix.needsUpdate = true;
    const R = this.ribbon; if (this.tied && g.first) g.leash(R); else if (this.tied) { const h = g.hero, sn = Math.sin(h.yaw), cs = Math.cos(h.yaw), f = g.pip.yaw; R.a = { x: h.pos.x + sn * .26, y: h.pos.y + .56, z: h.pos.z + cs * .26 }; R.b = { x: P.x - Math.sin(f) * .2, y: P.y + .01, z: P.z - Math.cos(f) * .2 }; } R.update(t);
    g.sound.level.rain = 0; const hush = this.lost ? .12 : 1 - .7 * smooth(s, 33, 37.5); this.hush = (this.hush ?? 1) + (hush - (this.hush ?? 1)) * Math.min(1, dt * 1.3); g.sound.crowd(dt, g.filming ? 0 : this.hush);
  },
  bat(g, p) { let hit = 0; for (const f of FISH) if (Math.hypot(f.x - p.x, f.y - p.y, f.z - p.z) < .55) { f.push = 1.5; hit++; } if (hit) for (let i = 0; i < 3; i++) g.sound.hiss({ t: i * .06, d: .07, f: 3400, q: .7, g: .028 }); },
  tie(g) { this.tied = true; this.ribbon.length = 3.2; void g; },
  // With a ribbon on, he tests it. Then he tests it again.
  test(g, times) { let n = 0, out = false, at = 0; g.follow(); g.pipAt = t => { if (n < times) { if (!at) at = t + .4; if (t > at) { out = !out; at = t + (out ? 1.5 : 1.7); if (out) g.wait(.62).then(() => { g.sound.tone(520, { d: .12, g: .05, to: 700, type: 'triangle', wet: .3 }); g.jolt = 1; }); else n++; } return out ? { s: g.s + 3.35, u: .5 * Math.sin(n * 2.4), y: 1.1, look: 'ahead' } : { s: g.s + 1.15, u: .1, y: .8, look: 'cat', near: 1 }; } const m = g.speed > .2; return { s: g.s + (m ? 2.3 + .5 * Math.sin(t * .8) : 1.5), u: .3 + .4 * Math.sin(t * .63), y: .95 + .15 * Math.sin(t * 1.1), look: m ? 'ahead' : 'cat', spin: Math.max(0, g.joy || 0) }; }; },
  async story(g, from) {
    const { ui, sound, pip, act } = g, C = this.cast, say = (t, face, who = 'Ember') => ui.say(t, { who, face }), near = (ds, y, u = 0) => () => ({ s: g.s + ds, u: g.u + u, y, look: 'cat', near: 1 });
    if (g.first) {
      this.guide = marketGuide(g);
      this.visits = marketVisits(this, g);
      g.guided = true;
    }
    sound.song = 'market'; sound.thin = false; this.lost = false; this.puffTo = 0; for (const n of 'xyz') C[n].visible = false; pip.visible = true; sound.musicOn = true;
    if (from < 4) {
      {
        // Close to Bramble's ear at first. Then he sees the soup, and forgets to be frightened.
        const stand = () => { for (const [n, s, u] of [['x', 14.55, 1.62], ['y', 13.85, 1.95], ['z', 15.25, 1.95]]) { const a = C[n].actor; a.pos.set(u, 0, Z0 - s); a.yaw = -E90; a.support = null; } };
        const G = ['x', 'y', 'z'].map(n => C[n]), run = async () => {
          // They run for it, all the way down the long market, and it ends where it began.
          const score = marketRun(g); g.fade(false); const { hits, caught } = await score;
          result(g, 'chase', caught ? caught > 2 ? 1 : 2 : 3, caught ? 'Caught ' + (caught === 1 ? 'once' : caught + ' times') : hits ? 'Never caught' : 'Nobody laid a paw on you');
          await g.wait(1.1); await g.fade(true);
        };
        g.shot = null; g.follow(); g.control = true; g.cap = 13.55; let stop = -1; const wander = t => { if (g.idle > 2.2) return { s: g.s + 1.2, u: .15, y: .85, look: 'cat' }; let i = STALLS.findIndex(q => q[0] > g.s - .3); if (i < 0 || g.s < 1.4) return { s: g.s + 2.1, u: .3 * Math.sin(t), y: 1.05, look: 'ahead' }; const q = STALLS[i]; if (q[0] - g.s > 4.2) return { s: g.s + 2.6, u: .7 * Math.sin(t * 1.3), y: 1.1, look: 'ahead' }; if (stop !== i) { stop = i; pip.sparkle = 2; } return { s: q[0] + .35 * Math.sin(t * 1.9), u: q[1] + .15 * Math.cos(t * 1.4), y: q[2] + .12 * Math.sin(t * 2.3), look: 'side', side: Math.sign(q[1]) }; }, ear = t => ({ s: g.s + .46 + .04 * Math.sin(t * 5), u: g.u + .34, y: .84 + .02 * Math.sin(t * 7), look: g.speed > .2 ? 'ahead' : 'side', side: Math.sin(t * .8), near: 1 }); let brave = 0;
        const pip2 = (s, u, y, o = {}) => () => ({ s, u, y, look: 'side', side: 1, near: 1, ...o }); let N = null;
        if (g.preview !== 'chase') {
        g.pipAt = t => { brave += ((g.s > 8.8 ? 1 : 0) - brave) * Math.min(1, g.dt * 1.2); if (brave < .5) return ear(t); return wander(t); };
        g.until(() => g.s > 2.6).then(() => g.bark('That’s a lot of cats.', 3.2)); g.until(() => g.s > 5.4).then(async () => { const H = C.hats, t0 = g.t; g.lead_(H, { yaw: -.35, pitch: .05 }); H.lead.paws = [0, 0, 0, 0]; H.lead.reach = [0, 0, 0, 0]; g.tween(4.2, k => { const e = Math.sin(Math.PI * Math.min(1, k)); H.lead.paws[0] = 1.5 * Math.min(1, e * 2); H.lead.reach[0] = (.35 + .22 * Math.sin((g.t - t0) * 9)) * Math.min(1, e * 2); }); await g.wait(.7); g.bark('That one waved. Why did it wave?', 3.6); }); g.until(() => g.s > 9.6).then(() => g.bark('Bramble. Bramble. They have soup.', 3.4));
        // Three of them, out of the dark between two stalls.
        await g.until(() => g.s >= 13.5); g.control = false; ui.bark(null); G.forEach(c => { c.visible = true; }); g.pipAt = pip2(14.5, .72, .86); if (g.first) g.gazeAt = () => ({ x: 2.6, y: .55, z: Z0 - 14.55 }); pip.light = .7; g.shot = () => ({ eye: [13.0, -1.85, .92], look: [14.55, 1.25, .52], fov: 46, blur: 1.4 }); await g.wait(1.3);
        // What he sees between the stalls: only the dark, and what is looking out of it.
        sound.thin = true; sound.musicOn = false; N = await makeEyes({ set: 'three', calm: g.prefs.calm, isPaused: () => ui.open || document.hidden }); N.glow = .5; sound.tone(82, { a: .3, d: 2.4, g: .06, type: 'triangle', to: 70, wet: .4 }); stand(); await g.wait(3.6); await say('Look at that. Supper’s come to us.', 'alley', 'Alley cat'); await g.wait(.5);
        }
        // She picks the only other way there is: run. It ends with nowhere left to go, and she turns round.
        if (g.first) {
          g.control = false; if (N) await g.fade(true); N?.close(); N = null; g.gazeAt = null; sound.thin = false; sound.musicOn = true; await run();
          stand(); G.forEach(c => { c.visible = true; c.lead = null; c.actor.v.set(0, 0, 0); c.actor.speed = 0; }); g.s = 14.5; g.u = -.1; g.fy = 0; g.px = g.pz = null; g.cut = true; g.shot = null; pip.light = .7; sound.thin = true; g.gazeAt = () => ({ x: 2.6, y: .55, z: Z0 - 14.55 }); g.pipAt = pip2(14.5, -.42, .52); g.fade(false); await g.wait(1.3);
        }
        g.lead_(C.x, { pitch: -.18 }); g.lead_(C.y, { pitch: -.12, yaw: -.2 }); g.lead_(C.z, { pitch: -.12, yaw: .2 });
        // He doesn't hiss. He sits down in front of Ember, and his tail does the rest.
        g.shot = () => ({ eye: [12.75, -1.05, .84], look: [14.6, .75, .56], fov: 46, blur: 1.2 }); g.pipAt = pip2(14.5, -.42, .52); g.cut = true; await g.wait(.05); N?.close(); await g.moveCat(14.5, .34, -E90, 1.6); act(SIT); sound.musicOn = true; await g.wait(1.0); if (g.first) { this.shadeTo = 1; g.gazeAt = () => ({ x: 2.6, y: .62 + .35 * Math.min(1.6, this.puff), z: Z0 - 14.55 }); } for (const k of [.7, 1.35, 2.1]) { this.puffTo = k; sound.hiss({ d: .22, f: 420 + k * 120, q: .8, g: .07 }); await g.wait(.95); if (k > 1) for (const c of G) g.lead_(c, { pitch: -.34, dip: -.05 }); } g.shot = () => ({ eye: [15.9, -.95, .62], look: [14.4, .9, .62], fov: 46, blur: 1.6 }); g.cut = true; await g.wait(1.5); await say('...We’ve eaten, actually.', 'alley', 'Alley cat');
        g.stroll(C.y, [[13.85, 1.95], [13.95, 3.35]], 1.5, E90); g.stroll(C.z, [[15.25, 1.95], [15.15, 3.35]], 1.5, E90); await g.stroll(C.x, [[14.55, 1.62], [14.55, 3.05]], 1.45, E90); G.forEach(c => { c.visible = false; }); this.puffTo = .3; this.shadeTo = 0; g.gazeAt = null; sound.thin = false; g.shot = () => ({ eye: [14.75, 1.75, .74], look: [14.5, .2, .56], fov: 40, blur: 2.4 }); g.cut = true; g.pipAt = () => g.first ? ({ s: 14.42, u: 1.22, y: .58, look: 'cat', near: 1 }) : ({ s: 14.38, u: .72, y: .36, look: 'cat', near: 1 }); act({ ...SIT, pitch: .34 }); await g.wait(1.8); pip.light = 1; await say('You were enormous.', 'pip-happy'); this.puffTo = 0;
        act(STAND); await g.moveCat(14.5, 0, 0, 1.2); act(null); g.shot = null; g.follow(); if (g.first) { g.look.x = g.look.y = 0; g.vel = null; } brave = 1; g.pipAt = wander; g.control = true; g.low = 14.4; g.cap = 20.7;
        await g.until(() => g.s >= 20.6); g.control = false; ui.bark(null);
      }
      // Ember swims in among a hundred paper fish. The crowd closes. When it clears, there are only paper fish.
      g.pipAt = t => ({ s: 22.2 + .5 * Math.sin(t * 1.1), u: 2.55 + .2 * Math.sin(t * 1.7), y: 1.55 + .22 * Math.sin(t * 1.4), look: 'ahead' }); act({ yaw: -.55, pitch: -.1 }); g.shot = () => ({ eye: [18.85, .32, .9], look: [22.5, 1.72, 1.02], fov: 52 }); pip.sparkle = 3; sound.sparkle(); await g.wait(3.4);
      // Everyone walks inside the street: around the poles, the stalls, Bramble and each other. Delay and pace keep them apart.
      this.lost = true; sound.thin = true; for (const [n, delay, pace, pts] of CROWD) g.wait(delay).then(() => g.stroll(C[n], pts, pace, REST[n][2])); await g.wait(4.1); g.pipAt = t => ({ s: 23.4 + .2 * Math.sin(t * 1.3), u: 2.9, y: 1.15, look: 'ahead' }); await g.wait(1.5); pip.visible = false; await g.wait(4.6); if (g.first) g.gazeAt = () => ({ x: 2.6, y: 1.35, z: Z0 - 24.4 }); act({ yaw: -.5, pitch: -.12 }); await g.wait(1.6); if (g.first) g.gazeAt = () => ({ x: -2.6, y: .9, z: Z0 - 23.6 }); act({ yaw: .5, pitch: 0 }); await g.wait(1.6); g.gazeAt = null; act(null); g.save(4);
    }
    if (from < 5) {
      for (const n in REST) { const [q, u, y] = REST[n], A = C[n].actor; if (from === 4) { A.yaw = y; A.rest = false; A.pos.set(u, 0, Z0 - q); } }
      this.lost = true; sound.thin = true; pip.visible = false; g.free = false; g.pipAt = () => ({ s: 31.15, u: -3.0, y: .26, look: 'ahead' }); g.shot = null; g.control = true; g.cap = 27.2;
      // A clear first clue from both the crowd scene and the saved checkpoint.
      if (g.first) {
        this.trail.amount.value = .22;
        g.look.x = -.42; g.look.y = -.1; g.vel = null;
        g.low = 20.3; g.cap = 31;
        g.quest = marketSearch(this, FISH, g);
        await g.quest.play(g);
        g.quest = null;
        g.gazeAt = () => ({ x: -2.7, y: .35, z: Z0 - 30.8 });
        this.trail.amount.value = 1;
      } else {
        await g.until(() => g.s > 25.4);
        ui.prompt(true); await g.waitForCall(6); ui.prompt(false); await g.wait(1.6);
        sound.taps(.46, .28); g.cap = 29.6;
        await g.wait(2.6); sound.taps(.46, .5);
        await g.until(() => g.s >= 29.55); g.control = false; sound.taps(.4, .8);
      }
      // Under Solaire's table. Solaire is looking at something else entirely.
      const L = Math.PI / 2, two = () => ({ eye: [28.75, -.75, .92], look: [31.2, -1.45, .56], fov: 42 }); pip.visible = true; pip.light = .7; pip.sparkle = .3; if (!g.first) Object.assign(pip.pos, { x: -3.05, y: .27, z: Z0 - 30.75 }); g.pipAt = t => ({ s: 30.78, u: -3.05, y: .27 + .01 * Math.sin(t * 9), look: 'side', side: 1, near: 1 }); g.lead_(C.solaire, { yaw: .75, pitch: -.18 }); g.shot = () => ({ eye: [29.3, -1.0, .62], look: [30.95, -2.85, .42], fov: 42 }); await g.moveCat(g.first ? 30.9 : 31.2, g.first ? -.95 : -.35, L, 1.8); act({ pitch: .4, yaw: 0 }); await g.wait(1.5); g.gazeAt = null;
      this.lost = false; g.pipAt = () => ({ s: 31.02, u: -1.28, y: .70, look: 'side', side: 1, near: 1 }); sound.whoosh(.05, .3); pip.light = 1; pip.sparkle = 2; g.shot = two; act({ pitch: 0, yaw: 0 }); await g.wait(1.6);
      g.shot = () => ({ eye: [29.55, -1.15, .74], look: [31.2, -2.0, .58], fov: 38 }); g.lead_(C.solaire, { yaw: 0, pitch: .02 }); await g.wait(.9); await say('He’s been very brave. He only asked for you nineteen times.', 'solaire', 'Solaire'); g.pipAt = () => g.first ? ({ s: 31.62, u: -1.72, y: .74, look: 'cat', near: 1 }) : ({ s: 30.95, u: -1.42, y: .76, look: 'side', side: -1, near: 1 }); await g.wait(.9); await say('Eleven.', 'pip');
      if (g.first) {
        // The ribbon. He lets them choose.
        await g.wait(.5); await say('You lost each other. It happens, in a crowd. I’ve got something for it.', 'solaire', 'Solaire'); g.gazeAt = () => ({ x: -2.0, y: 1.05, z: Z0 - 30.95 }); await g.wait(1.4); await say('Go on. Give one a pull.', 'solaire', 'Solaire'); await g.moveCat(30.95, -.45, E90, .55);
        g.gazeAt = null; g.low = 29.5; g.cap = 32.2;
        g.look.x = E90; g.look.y = -.16; g.guided = false;
        g.pipAt = () => ({ s: 32.16, u: -1.4, y: .74, look: 'cat' }); g.control = true; g.quest = this.stall; const T = { red: 'That one’s very loud.', blue: 'That’s the colour of falling.', green: 'It smells of frogs.', plum: 'That’s a grown-up’s ribbon.' };
        await this.stall.play(g, async o => { if (!o.right) { await g.bark(T[o.name], 2.8); return; } g.sound.sparkle(); g.pip.sparkle = 3; g.joy = 1; await g.bark('That one. That one looks like home.', 3.2); }); g.control = false; g.quest = null; g.gazeAt = null; await g.moveCat(30.9, -.95, E90, 1.2); await say('Gold. Good. You’ll always be able to see it.', 'solaire', 'Solaire');
        // Round and round, one end to a tail and one end to a scarf.
        const R = this.ribbon, P = (s, u, y) => ({ x: u, y, z: Z0 - s }), neck = () => ({ x: g.hero.pos.x - .10, y: .42, z: g.hero.pos.z }); for (const o of this.stall.list) if (o.right) o.mesh.visible = false; R.length = 4.6; R.a = P(31.0, -2.0, 1.5); R.b = P(31.0, -2.0, .7); g.lead_(C.solaire, { yaw: 0, pitch: .12 }); sound.whoosh(.05, .6);
        await say('My mother tied one on me. So I’d know there was somebody on the other end.', 'solaire', 'Solaire'); g.pipAt = () => ({ s: 30.55, u: -1.75, y: .66, look: 'cat', near: 1 }); await g.wait(.5); await g.tween(1.2, k => { const e = k * k * (3 - 2 * k), q = pip.tail || pip.pos; R.b = { x: -2 + (q.x + 2) * e, y: .7 + (q.y - .7) * e, z: Z0 - 31 + (q.z - Z0 + 31) * e }; }); pip.bow = 1; this.half = true; sound.tap(0, .2); sound.sparkle(); await g.bark('That tickles.', 1.8);
        let turn = 0; g.pipAt = () => ({ s: 30.9 + Math.sin(turn) * 1.0, u: -.95 - Math.cos(turn) * 1.0, y: .58 + .12 * Math.sin(turn * 2), look: 'ahead', near: 1 }); g.gazeAt = () => ({ x: pip.pos.x, y: pip.pos.y, z: pip.pos.z, k: 5 }); await g.tween(5.2, k => { turn = k * 6.283 * 2; const q = pip.tail || pip.pos; R.a = neck(); R.b = { x: q.x, y: q.y, z: q.z }; }); g.gazeAt = null; this.tie(g); sound.sparkle(); g.pipAt = () => ({ s: 30.9, u: -1.85, y: .66, look: 'cat', near: 1 }); await g.wait(1.2);
        await say('If he pulls, you stop. If you pull, he stops. That’s all there is to it.', 'solaire', 'Solaire'); await say('What if we both pull?', 'pip'); await g.wait(.5); await say('Then you’ll have to talk to each other.', 'solaire', 'Solaire'); await g.wait(.6);
      } else {
      // He pulls down a gold ribbon and ties the two of them together.
      sound.thin = false; g.shot = () => ({ eye: [28.5, -.5, 1.1], look: [31.1, -1.7, .85], fov: 48 }); const R = this.ribbon, P = (s, u, y) => ({ x: u, y, z: Z0 - s }), scarf = () => g.first ? ({ x: g.u - .12, y: .42, z: Z0 - g.s }) : ({ x: -.35 - .30, y: .56, z: Z0 - 31.2 }), mix = (a, b, e) => ({ x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, z: a.z + (b.z - a.z) * e }); const A = P(31.35, -2.85, 2.1), B = P(31.35, -2.7, 1.0); R.length = 3.2; R.a = A; R.b = B; sound.whoosh(.05, .6); g.lead_(C.solaire, { yaw: -.4, pitch: -.45 }); g.pipAt = () => ({ s: 30.95, u: -1.35, y: .84, look: 'side', side: 1, near: 1 }); await g.wait(.8); g.lead_(C.solaire, { yaw: 0, pitch: .1 }); await g.tween(1.9, k => { const e = k * k * (3 - 2 * k), q = pip.pos; R.a = mix(A, scarf(), e); R.b = mix(B, { x: q.x - .2, y: q.y, z: q.z }, e); }); this.tie(g); sound.sparkle(); act({ pitch: .3, yaw: 0 }); await g.wait(1); }
      g.shot = two; act({ pitch: 0 }); await g.wait(.6); await say('There. Now you can look at everything, and he’ll still be there.', 'solaire', 'Solaire');
      act({ pitch: 0, yaw: 0 }); g.shot = () => ({ eye: [29.0, 1.0, 1.25], look: [33.2, .1, .85], fov: 50 }); await g.moveCat(31.2, -.1, 0, .9); g.pipAt = () => ({ s: g.s + 3.3, u: .35, y: 1.1, look: 'ahead' }); await g.wait(1.1); sound.tone(520, { d: .12, g: .06, to: 700, type: 'triangle', wet: .3 }); g.jolt = 1; await g.wait(.5); g.pipAt = () => ({ s: g.s + 3.2, u: .35, y: 1.05, look: 'cat' }); await g.wait(1.5); act(null); C.solaire.lead = null; g.save(5);
    }
    if (from < 6) {
      if (g.first) { this.guide.dispose(); this.guide = null; g.guided = true; g.vel = null; g.look.x = g.look.y = 0; }
      this.lost = false; this.tie(g); sound.thin = false; g.shot = null; g.control = true; g.cap = 36.4; this.test(g, 4); await g.until(() => g.s >= 36.35); g.control = false; g.free = false; sound.musicOn = false;
      g.pipAt = near(.55, .9, -.75); g.shot = () => ({ eye: [34.55, 1.75, 1.25], look: [39.6, 1.25, 1.5], fov: 50 }); await g.moveCat(36.75, .7, -.72, 1.6); act({ pitch: -.05, yaw: 0 }); await g.wait(1); await say('I count them every year. Two hundred and seven went over last night.', 'stanley', 'Stanley');
      const pair = () => ({ eye: [39.0, -.25, 1.05], look: [37.6, 1.75, .62], fov: 44 }); g.pipAt = () => ({ s: 38.42, u: 1.22, y: 1.14, look: 'side', side: 1, near: 1 }); pip.sparkle = 2; g.shot = () => ({ eye: [37.72, .35, 1.02], look: [38.42, 2.2, .84], fov: 40 }); await g.wait(1.6); await say('Two hundred and eight.', 'pip'); await g.wait(2.2); await say('Two hundred and eight. I beg your pardon.', 'stanley', 'Stanley');
      g.pipAt = () => ({ s: 36.75, u: 2.35, y: 1.12, look: 'cat', near: 1 }); g.shot = pair; await g.moveCat(37.3, 1.55, -.72, 1.6); act({ pitch: -.06, yaw: 0 }); await g.wait(.8); await say('They rest at the top of the mountain, by the red gate. When the snow stops, they cross, and that’s them gone till next year.', 'stanley', 'Stanley');
      act({ pitch: .5, dip: .1, yaw: 0 }); await g.moveCat(37.5, 1.75, -.72, .45); sound.hiss({ d: .3, f: 260, g: .09, q: 3 }); await g.wait(1); act({ pitch: .25, dip: 0 }); await g.wait(.6); await say('Follow the gold. And don’t dawdle.', 'stanley', 'Stanley');
      act(null); sound.song = 'home'; sound.nextNote = 0; sound.musicOn = true; g.pipAt = near(1.3, 1.0, -.3); g.shot = () => ({ eye: [36.6, .1, 1.45], look: [44, -.4, 1.9], fov: 48 }); await g.moveCat(37.7, .5, .4, 1.4); await g.moveCat(40.6, -.4, 0, 3.2); await g.wait(1.6); await g.fade(true); g.save(6);
    }
    g.guided = false;
    g.finish();
  }
};
