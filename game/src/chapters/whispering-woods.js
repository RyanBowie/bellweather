import { buildWoods, boats, pathX, pathY, height, cliff, FALL, EYES, ROCKS, BUSHES, CLUSTERS, TREE_AT, pond, LOBES, GRASS, FERNS, IVY, WATER, Z0, END } from './whispering-woods-map.js';
import { makeGrass, makeLeaves } from '../foliage.js';
import { crowns, ferneries } from '../greenery.js';
import { makeRibbon, bedOf } from '../engine.js';
import { makeFlow } from '../flow.js';
import { SIT } from '../pose.js';
import { bigShadows } from '../quests/big-shadows.js';
import { makeHush } from '../quests/hush.js';
import { FAR, buildCave, caveFloor, cavePlace } from '../quests/cave.js';
import { makeTrail } from '../trail.js';
import { makeWater, makeMist, makeFall, makeSpray, makeShafts, makeBlack } from '../water.js';
// Chapter 4. Dialogue follows docs/SCRIPT.md word for word. s is metres walked north; the path wanders, dips to the pool and climbs again.
const pipJoy = g => { if (g.free) g.pip.sparkle = 2.4; }, smooth = (x, a, b) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, STOP = 31.9, SCENE = 9, POOLSIDE = 19.2;
// Past FAR the distance is measured in the cave instead, which is on the same map but a long way east.
let GLOW = [];
export function place(s, u = 0, y = 0) { if (s > FAR - 20) return cavePlace(s - FAR, u, y); const a = Math.atan2(-(pathX(s + .2) - pathX(s - .2)), .4); return { x: pathX(s) + Math.cos(a) * u, y, z: Z0 - s - Math.sin(a) * u, a }; }
export const woods = {
  title: 'Whispering Woods', slopes: true, first: SCENE, end: END, place, spawn: [0, STOP, END], weather: 'night', boats, song: 'woods', reflect: true, quiet: 'dark', pace: .9, map: E => { const woods_ = buildWoods(E); return (pen, world) => { woods_(pen, world); GLOW = buildCave(E, pen); }; },
  // How far he may wander: wide in the wood, close at the pool's stones and the fallen tree, wide again in the clearing.
  roam: { solid: [], ground: (x, z, s, u) => s === undefined ? Math.max(height(x, z), WATER) : woods.floor(s, u), surface: (s, u) => Math.abs(u) < .55 ? (s > 16.6 && s < 26.6 ? 'wet' : 'stone') : 'grass', leaves: () => true, litter: [0xb8702c, 0x8a5a2e, 0xd0a040], stray: 2.0, width: s => { const w = .5 + 4.3 * smooth(s, -.5, 2.5) * (1 - smooth(s, 29.6, 31.8)) + 3.4 * smooth(s, 37, 40.5) * (1 - smooth(s, 44.4, 45.4)); return [-w, w]; }, wet: (s, u) => { const p = place(s, u); return Math.abs(u) > .55 && pond(p.x, p.z) > .45; } },
  floor: (s, u = 0) => { if (s > FAR - 20) return caveFloor(s - FAR, u); const a = Math.abs(u); if (a < .45) return pathY(s); const p = place(s, u); return pathY(s) + (Math.max(height(p.x, p.z), WATER) - pathY(s)) * smooth(a, .45, .95); }, gaze: s => pathY(Math.max(0, s)) + .12, lift: s => .10 - .72 * smooth(s, 33.6, 35.6) * (1 - smooth(s, 38.2, 40.5)),
  build(E, view, kit, fx) {
    this.fx = fx; this.view = view; view.scene.traverse(o => { if (['Outer islands', 'The north ravine', 'Floating market', 'Outer shore'].includes(o.name)) o.visible = false; }); const U = view.u; U.mist.value = .040; U.calm.value = 1; U.wild.value = 1; U.pond.value.set(1.9, 12.2, 3.2, 6.5); this.dark = 0; this.darkTo = 0; this.puff = 0; this.ribbon = makeRibbon(E, view); this.ribbon.ground = s => s; this.ribbon.mesh.layers.enable(5); this.water = makeWater(view); if (E.real) bedOf(E, view, height, WATER, [-9, 2, 20]);
    // Hardly any of the gold got through the leaves.
    this.trail = makeTrail(E, view, { place, from: -3, to: END + 5, per: 30, wide: .7, layers: [5], show: s => .16 + .42 * Math.pow(Math.max(0, Math.sin(s * .74)), 5) + .5 * smooth(s, 42, 47), ground: (x, z, s, u) => Math.abs(u) < .42 ? pathY(s) + .008 : Math.max(height(x, z), WATER) + .012 });
    this.roam.solid = [...TREE_AT.map(([x, z, r]) => [x, z, r * 1.7 + .22]), ...ROCKS.map(([x, z, k]) => [x, z, k * .92 + .18, 0, Math.max(height(x, z), -1.35) + k * .60]), ...(g0 => g0 ? LOBES.filter(l => l.kind === 1 && l.y - l.r < height(l.x, l.z) + .7).map(l => [l.x, l.z, l.r * .92, 1]) : BUSHES.map(([x, z, k]) => [x, z, k * 1.25 + .16, 1]))(true)]; this.songs = [...CLUSTERS, ...EYES.map(e => [e.x, e.z, e.k * .8])].map(([x, z, k], i) => ({ x, z, k, y: height(x, z), n: [0, 3, 5, 7, 10, 12, 15][i % 7], lit: 0 })); this.roam.sights = this.songs.map(m => ({ x: m.x, y: m.y + .25, z: m.z }));
    this.kit = kit; this.E = E; this.grass = makeGrass(E, view, GRASS); if (E.real) { crowns(E, view, LOBES, IVY, { from: p => Math.hypot(Math.abs(p.x - pathX(Math.max(0, Math.min(46, Z0 - p.z)))), Math.max(0, p.y - 1.5)), below: true }); ferneries(E, view, FERNS); } else makeLeaves(E, view, LOBES);
    // The falls: a wide sheet over a narrower, quicker one, and what runs down either side.
    const F = FALL, drop = (off, w, b0, b1) => (u, v) => cliff(off + (u - .5) * w * (1 + .30 * v), F.top - 1.0 + .08 * Math.sin(u * 9) * (1 - v) - (F.top - 1.0 - WATER) * v * v * .35 - (F.top - 1.0 - WATER) * v * .65, b0 + (b1 - b0) * Math.sqrt(v) + .05 * Math.sin(u * 11 + v * 3));
    makeFall(E, view, drop(0, F.w * .8, .30, .92), { width: F.w, height: 6, speed: 3.0, nu: 18, nv: 34, glow: .05 }); makeFall(E, view, drop(.05, F.w * .5, .42, 1.12), { width: F.w * .6, height: 6, speed: 3.6, nu: 14, nv: 34, glow: .09, alpha: .6 }); if (!E.real) makeFall(E, view, drop(-1.25, .30, .30, .72), { width: .3, height: 6, speed: 2.6, nu: 6, nv: 30, alpha: .6 }); if (!E.real) makeFall(E, view, drop(1.5, .22, .3, .70), { width: .22, height: 6, speed: 2.5, nu: 6, nv: 30, alpha: .55 });
    const foot = cliff(0, WATER, .98); this.sprays = [makeSpray(fx, this.water, { x: foot[0], y: WATER, z: foot[2], w: 1.5, d: .5, power: 1.25 }), makeSpray(fx, null, { x: foot[0] - .6, y: WATER, z: foot[2] + .5, w: .8, d: .5, power: .7 })]; this.foot = foot;
    if (E.real) this.water.flow = this.flow = makeFlow(E, view, { level: WATER, drive: .05, ahead: 3.4, solid: (x, z) => z > 2 && height(x, z) > WATER - .02, pours: [{ x: foot[0], z: foot[2], r: 1.0, flow: 1.15, power: 2.8 }, { x: -8.4, z: 13.3, r: 1.3, flow: -.68 }], floats: { n: 90, dyes: [[.20, .105, .030, 1], [.11, .13, .040, 1], [.26, .15, .035, 1], [.15, .07, .02, 1]], size: [.026, .060] } });
    const m = []; for (let i = 0; i < 40; i++) { const z = 38 - i * 1.5, side = i % 2 ? 1 : -1, x = pathX(Math.max(0, Z0 - z)) + side * (1.8 + (i * 2.7 % 5)); m.push([x, height(x, z) - .1, z, 5 + (i * 1.9 % 4), .9 + (i * 1.3 % 1.2), .26 + (i * .7 % .2)]); } for (let i = 0; i < 9; i++) { const c = cliff(-2 + i * .5, WATER, 1.2 + i % 3); m.push([c[0], WATER - .05, c[2], 3.4, 1.7 + i % 3 * .5, .42]); } if (E.real) for (let i = 0; i < 6; i++) { const c = cliff(-.7 + i * .28, WATER, .95 + (i % 3) * .28); m.push([c[0], WATER - .05, c[2], 1.7 + i % 2 * .5, .75 + i % 3 * .28, .95]); } /* spray, white where the moon finds it */ for (let i = 0; i < 10; i++) m.push([-14 + i * 3.2, -1.3, -21 - i % 3 * 3, 9, 1.8, .5]); makeMist(E, view, m, { tint: [.17, .27, .40], drift: .04 });
    makeShafts(E, view, [[-1.6, -.5, 27, 1.5, 8, .30, .16], [1.9, -.4, 23.2, 1.2, 8, .34, .15], [-2.6, -.3, 17, 1.8, 8.5, .28, .16], [3.2, -1.2, 11.4, 1.9, 9, .20, .22], [.6, -1.1, 13.6, 1.1, 8, .30, .13], [-1.5, -.6, 6.2, 1.3, 8, .32, .13], [-3.6, 0, -9.6, 2.6, 9, .22, .11], [1.5, -.3, -8, 1.8, 9, .22, .10]]);
    this.black = makeBlack(E, view, [0, -.75, .55], 5.2, 2.05); this.spores = [...Array(46)].map((_, i) => ({ p: i * 1.7, x: (i * 2.37 % 9) - 4.5, y: i * .61 % 2.6, z: i * 3.1 % 14, r: .012 + (i % 4) * .005 }));
    this.ring = (g, m, loud = 1) => { m.lit = 1; m.at = g.t; g.sound.tone(392 * 2 ** (m.n / 12), { a: .01, d: 2.4, g: .040 * loud, wet: 1.8 }); g.sound.tone(784 * 2 ** (m.n / 12), { t: .05, a: .01, d: 1.6, g: .014 * loud, wet: 1.8 }); };
    this.hush = makeHush(E, view, kit, o => { o.traverse(c => c.layers.enable(5)); return o; }, fx, GLOW);
    this.shadows = bigShadows(E, view, kit, this, { place, water: WATER, stand: POOLSIDE, floor: pathY, see: o => { o.traverse(c => c.layers.enable(5)); return o; } });
    this.leaves = [...Array(9)].map((_, i) => ({ i, t: i * 1.3 }));
  },
  warm(g) { if (g.first) this.hush.warm(g); },
  update(t, dt, s, g) {
    if (g.first && !g.toys.length) for (const m of this.songs) g.toys.push({ x: m.x, y: m.y + .22, z: m.z, r: .30, bat: () => { this.ring(g, m, 1.3); this.ring(g, { ...m, n: m.n + 7 }, .8); } });
    if (!this.seen) { this.seen = true; g.pip.mesh.layers.enable(5); } const fx = this.fx, U = this.view.u, P = g.pip.pos, h = g.hero, k = 1 - Math.exp(-dt * 1.5);
    this.dark += (this.darkTo - this.dark) * k; if (!this.cave) U.gloom.value.set(P.x, P.y, P.z, this.dark); { const a = Math.max(0, 1 - this.dark * 1.6); this.black.dark.value = a; this.black.visible = a > .01 && s < 36; } this.puff += ((this.puffTo || 0) - this.puff) * (1 - Math.exp(-dt * (this.puffTo ? 14 : .9))); U.puff.value = this.puff;
    if (!this.cave) { g.pip.ground = pathY(s) + .20; g.pip.pool = .05; } for (const f of this.sprays) f(t, dt); this.water.update(t, dt, null); this.flow?.update(t, dt);
    this.grass.update(g.eye);
    // Eyes, watching. They blink out as you come near enough to see what they are.
    const L = 1 - this.dark; for (const e of EYES) { const d = Math.hypot(e.x - g.eye.x, e.z - g.eye.z), b = Math.sin(t * .9 + e.x * 7) > .965 ? .1 : 1, a = smooth(d, 3, 9) * b * L; for (const q of [-.12, .12]) fx.dot(e.x + q * e.k, e.y, e.z + .04, .34 * e.k, 0x54ecd2, .16 * L + .22 * a, 0); }
    // Come close to a patch of mushrooms and it lights up and gives one note. Each patch has its own.
    g.quest?.update?.(t, dt, fx, g); if (g.quest !== this.shadows) this.shadows.update(t, dt, fx);
    if (g.roams) for (const m of this.songs) { const d = Math.hypot(m.x - h.pos.x, m.z - h.pos.z); if (d < .95 && !m.on && g.control) { m.on = true; this.ring(g, m); pipJoy(g); } if (d > 2.2) m.on = false; m.lit = Math.max(m.on ? .45 : 0, m.lit - dt * .5); if (m.lit > .01) { fx.dot(m.x, m.y + .22, m.z, .9 * m.k + .3, 0x54ecd2, .42 * m.lit, 0); const a = t - m.at; if (a < 2.6) for (let i = 0; i < 12; i++) { const w = i * 2.4, r = .12 + .30 * a * (.6 + i % 3 * .3); fx.dot(m.x + Math.cos(w + a) * r, m.y + .15 + a * (.35 + i % 4 * .10), m.z + Math.sin(w + a) * r, .024, i % 2 ? 0x9ffbe6 : 0xffe2a0, 1.3 * (1 - a / 2.6), 0); } } }
    for (const q of this.spores) { const z = g.eye.z - ((q.z + t * .05) % 14) - .5, x = g.eye.x + q.x + .5 * Math.sin(t * .23 + q.p), y = pathY(s) + .15 + ((q.y + t * .035) % 2.6); fx.dot(x, y, z, q.r, q.p % 3 < 1 ? 0xbfe4ff : 0x6fe8d4, (.35 + .3 * Math.sin(t * 1.3 + q.p)) * L, 0); }
    // Leaves come down now and then, and some land on the pool.
    for (const q of this.leaves) { q.t += dt; if (q.t > 11 || !q.y) { q.t = 0; q.x = pathX(s + 4) + (Math.random() - .5) * 6; q.z = Z0 - s - 2 - Math.random() * 7; q.y = 3.4; } const y = q.y - q.t * .5, x = q.x + .4 * Math.sin(t * 1.3 + q.i), G = Math.max(WATER, height(x, q.z)); if (y > G) fx.dot(x, y, q.z, .028, 0x9fc48a, .7 * L, 0); else if (!q.fell && G === WATER && q.t > 1) { this.water.ring(x, q.z, .8, .004); q.fell = true; } if (q.t < .1) q.fell = false; }
    // Wet stones: every step sends a ring out.
    if (s > 16.8 && s < 26.4 && g.speed > .2) { this.splash = (this.splash || 0) + dt; if (this.splash > .42) { this.splash = 0; const side = Math.random() < .5 ? -1 : 1; this.water.ring(h.pos.x + side * .62, h.pos.z, .75, .005); } }
    const R = this.ribbon, sn = Math.sin(h.yaw), cs = Math.cos(h.yaw), f = g.pip.yaw; if (g.first) g.leash(R); else { R.a = { x: h.pos.x + sn * .26, y: h.pos.y + .56, z: h.pos.z + cs * .26 }; R.b = { x: P.x - Math.sin(f) * .2, y: P.y + .01, z: P.z - Math.cos(f) * .2 }; } R.low = s > FAR - 20 ? caveFloor(s - FAR, g.u) + .03 : pathY(s) + .03; R.update(t);
    this.hush.update(t, dt); if (this.cave) return;
    const near = 1 / (1 + Math.pow(Math.hypot(h.pos.x - this.foot[0], h.pos.z - this.foot[2]) / 6.5, 2)); g.sound.level.rain = 1.5 * near * (1 - .7 * this.dark); g.sound.level.wind = .30;
  },
  // A paw in the pool: rings, and drops.
  bat(g, p) { if (Math.max(height(p.x, p.z), WATER) === WATER && p.y < WATER + .5) { this.water.ring(p.x, p.z, 1.3, .012); g.sound.hiss({ d: .22, f: 1500, q: .6, g: .06, wet: .4 }); g.sound.tone(620, { d: .12, g: .02, to: 1100, wet: .6 }); g.kick({ x: p.x, z: p.z }, 0); } else g.kick({ x: p.x, z: p.z }, 4); },
  async story(g, from) {
    const { ui, sound, pip, act } = g, say = (t, face, who = 'Ember') => ui.say(t, { who, face }), Y = pathY, S = STOP, near = (ds, y, u = 0, look = 'cat') => () => ({ s: g.s + ds, u: g.u + u, y: Y(g.s) + y, look, near: 1 });
    sound.song = 'woods'; sound.thin = false; sound.nextNote = 0; sound.musicOn = true; pip.visible = true; g.lying = false; this.pace = .9; this.darkTo = this.dark = 0; this.puffTo = 0; act(null); g.goal = null;
    if (from < 10) {
      g.shot = null; g.control = true; g.cap = S; g.follow(); const base = g.pipAt; g.pipAt = (t, dt) => { const q = base(t, dt); if (g.first) { q.s = Math.min(q.s, S + .8); return q; } q.y += Y(Math.min(g.s + 2, S)); q.u *= .7; q.s = Math.min(q.s, S + .8); return q; };
      if (g.preview !== 'shadows') g.until(() => g.s > 1.6).then(async () => { const free = g.pipAt; g.pipAt = t => g.first ? ({ s: g.s + .95 * Math.cos(g.look.x - .20), u: g.u - .95 * Math.sin(g.look.x - .20), y: this.floor(g.s, g.u) + .50 + .006 * Math.sin(t * 21), look: 'ahead', near: 1 }) : ({ s: g.s + .27, u: g.u + .17, y: Y(g.s) + .60 + .006 * Math.sin(t * 21), look: 'ahead', near: 1 }); sound.whoosh(.04, .25); pip.light = .55; await g.bark('Bramble. Eyes.', 3.0); await g.until(() => g.s > 6.4); g.pipAt = free; pip.light = 1; await g.wait(.6); await g.bark('I knew that.', 2.6); await g.until(() => g.s > (g.first ? 7.4 : 9.4)); if (!g.first || g.s < 9.4) await g.bark('I’m not scared. Are you scared? You can say if you are.', 4.6); });
      if (g.first && g.preview === 'shadows') g.s = 16.4;
      const crack = g.preview === 'shadows' ? Promise.resolve() : g.until(() => g.s > 15.2).then(async () => { sound.hiss({ d: .07, f: 1500, q: .7, g: .34 }); sound.hiss({ t: .07, d: .16, f: 620, q: .8, g: .26 }); sound.tap(0, .4); this.puffTo = 1; act({ yaw: .55, pitch: -.12 }); await g.wait(1.0); act({ yaw: -.5, pitch: -.05 }); await g.wait(.9); act(null); await g.bark('Bramble, there’s a big animal behind you! Oh. It’s your tail.', 5.2); });
      // By the pool there is something enormous on the rock.
      if (g.first) { g.cap = POOLSIDE; g.until(() => g.s > POOLSIDE - .25).then(async () => { await crack; await this.shadows.play(g); g.quest = null; g.cap = S; }); }
      // However hard you push, he slows.
      g.until(() => { this.pace = .9 - .50 * smooth(g.s, 19, 30); return g.s >= S - .03; }); await g.until(() => g.s >= S - .03); await crack; let pushed = 0; await g.until(() => { if (g.axis() > .1) pushed += g.dt; return pushed > 1.5 || g.idle > 3.5; }); g.save(10);
    }
    if (from < 11) {
      g.s = Math.max(g.s, S - .03); g.control = false; g.free = false; this.puffTo = .35; const B = Y(S); g.pipAt = () => ({ s: S + 3.6, u: .05, y: B + .55, look: 'ahead' }); act({ pitch: -.02 }); await g.wait(1.7);
      // The ribbon pulls tight, and he comes back.
      this.ribbon.length = 1.5; sound.hiss({ d: .12, f: 2100, g: .05 }); await g.wait(.9); g.shot = () => ({ eye: [S - .75, 1.55, B + .80], look: [S + .75, -.05, B + .46], fov: 46, blur: 2.2, focus: 1.9 }); g.pipAt = near(1.25, .66, .12); await g.wait(2.0); this.ribbon.length = 3.4; await say('Oh. You *are* scared.'.replace(/\*/g, ''), 'pip-lost'); act({ yaw: .75, pitch: .22 }); await g.wait(1.9);
      g.shot = () => ({ eye: [S + .55, 1.35, B + .62], look: [S + .52, -.1, B + .52], fov: 42, blur: 3, focus: 1.35 }); await say('That’s all right. I was scared in the lantern. Then you came, and I was only a bit scared.', 'pip');
      // As bright as he can.
      act({ yaw: .3, pitch: .1 }); pip.light = 1.0; g.pipAt = near(.98, .60, 0); await g.tween(1.6, k => { pip.light = 1 + 1.1 * Math.sin(k * 7) * (1 - k) + .7 * k; pip.sparkle = 1 + 2 * k; }); act({ yaw: 0, pitch: .02 }); this.darkTo = 1; await g.wait(1.5); await say('Don’t look at the woods. Just look at me.', 'pip'); await g.wait(.4);
      // Everything else goes. There is only him to walk to.
      act(null); g.shot = null; g.low = S - .03; g.cap = END; this.pace = .66; g.free = false; const Q = g.first ? this.hush : null;
      if (Q) {
        // She shuts her eyes for a second, and when she opens them they are on their way through.
        act({ blink: 1 }); await g.wait(.9); this.puffTo = 0; const run = Q.play(g, this); g.tween(.9, k => g.lids(1 - k * k)).then(() => g.lids(0));
        g.until(() => Q.r.c > 1.3).then(() => g.bark('Foot. Other foot. Other foot. You’ve got so many.', 4.6)); g.until(() => Q.r.c > 47).then(() => g.bark('Nearly there. I don’t know that. I’m just saying it.', 4.4)); await run;
        this.dark = this.darkTo = 0; this.puffTo = 0; sound.musicOn = true; sound.nextNote = 0; g.s = 40.2; g.u = 0; g.cut = true; g.look.x = 0; g.look.y = 0; pip.light = 1; pip.sparkle = 1; g.follow(); { const p = place(END + 1.5, -1.2, Y(END) + 3.0); Q.release(p, 7.5); } g.low = 39.6; g.control = true; g.fade(false);
      } else { g.control = true; g.pipAt = t => ({ s: Math.min(g.s + 1.28 + .10 * Math.sin(t * .9), END + 1), u: .40 + .06 * Math.sin(t * .7), y: Y(Math.min(g.s, 48)) + .90 + .04 * Math.sin(t * 1.4), look: 'cat' }); await g.until(() => g.s > 39.6); this.darkTo = 0; this.puffTo = 0; }
      await g.until(() => { this.pace = .66 + .26 * smooth(g.s, 40, 42); return g.s >= END - .04; }); pip.light = 1; g.save(11);
    }
    {
      const B = Y(END); g.s = g.first ? END - 2.3 : END; g.u = 0; if (g.first) g.gazeAt = () => ({ s: END + .1, u: -2.4, y: B + .62 }); this.darkTo = 0; this.puffTo = 0; g.control = false; g.free = false; g.pipAt = t => g.first ? ({ s: END - .25, u: -1.25 + .5 * Math.sin(t * .9), y: B + 1.12 + .05 * Math.sin(t * 2), look: 'side', side: -1 }) : ({ s: END + .60, u: -.80, y: B + 1.34 + .05 * Math.sin(t * 2), look: 'side', side: -1 }); act({ yaw: .7, pitch: .05 }); g.shot = () => ({ eye: [END + 2.5, 1.25, B + 1.05], look: [END - .1, -1.75, B + .48], fov: 46, blur: 1.5 }); g.cut = true; await g.wait(2.6); pip.sparkle = 3; await say('They look like us!', 'pip-happy');
      // He sits at the end of the row, and Ember comes down on his back.
      act({ yaw: .1, pitch: 0 }); await g.moveCat(END, 0, 0, g.first ? 2.6 : .8); act(SIT); g.sit = true; await g.wait(1.6); g.pipAt = () => ({ s: END - .30, u: 0, y: B + 1.35, look: 'ahead', near: 1 }); await g.wait(1.3); if (g.first) g.gazeAt = () => ({ s: END + 1.6, u: -1.5, y: B + .72 }); g.shot = () => ({ eye: [END - 3.9, -1.75, B + 1.15], look: [END + 1.2, -1.55, B + .92], fov: 47 }); g.pipAt = () => g.first ? ({ s: END + .85, u: -.10, y: B + .60, look: 'ahead', near: 1 }) : ({ s: END - .235, u: 0, y: B + BACK, look: 'ahead', near: 1 }); pip.sparkle = .6; await g.wait(3.6); await say('I think people used to do this. Walk each other home.', 'pip');
      if (g.first) g.gazeAt = () => ({ s: END + 9, u: -1.2, y: B + 2.6 }); g.shot = () => ({ eye: [END - 6.4, -1.75, B + 2.0], look: [END + 2, -1.5, B + 1.9], fov: 46 }); await g.wait(5.6); await g.fade(true); g.gazeAt = null; g.save(12);
    }
    act(null); g.quest = null; g.finish();
  }
};
// Like the stone cats: haunches down, front legs straight, tail round the feet. Ember lies between his shoulders.
const BACK = .56;
