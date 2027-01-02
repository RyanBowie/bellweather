import { buildCanal, buildBoat, hatch, boats, DECK, WATER, LOOSE } from './sleeping-canal-map.js';
import { makeIsles } from '../quests/isles.js';
import { longCanal, farLamps, stretch } from '../quests/long-canal.js';
import { HAZARDS, GATES, POST, LAMPS, REST, QUIET, FINISH, SET_OFF } from '../quests/course.js';
import { twoCaptains, willowLeaves } from '../quests/two-captains.js';
import { regrow, seams, makeGrass } from '../foliage.js';
import { makeRibbon } from '../engine.js';
import { showFilm, readyReel } from '../film.js';
import { makeTrail } from '../trail.js';
import { makeHeron } from '../heron.js';
import { STAND } from '../pose.js';
import { makeWater, makeMist, makeFall, makeSpray } from '../water.js';
import { makeFlow } from '../flow.js';
import { makeRocking, makeBalance, balance, steady } from '../crew.js';
// Chapter 3. Dialogue follows docs/SCRIPT.md word for word. s is metres travelled north from the lane behind the landing.
// While Bramble walks the deck the boat drifts under him: most of the distance is the boat's, a little is his.
const Z0 = 31, ZB = 21, STERN = 3.2, FORE = -1.2, DM = 32, K = (STERN - FORE) / DM, S0 = Z0 - ZB - STERN, END = S0 + DM * (1 + K);
const clampTo = x => Math.max(-1, Math.min(1, x)), smooth = (x, a, b) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, drift = s => Math.max(0, Math.min(DM, (s - S0) / (1 + K)));
// The boat: where her middle is, and how far she has swung round. Her bow answers the helm and her stern follows.
let BX = 0, BZ = ZB, SW = 0;
const LONG = 4.6, HATCH = .30;
export function place(s, u = 0, y = 0) { const z = Z0 - s; if (s <= 6 || !SW) return { x: u + (s > 6 ? BX : 0), y, z, a: 0 }; const a = Math.atan(SW); return { x: BX + Math.max(-6, Math.min(LONG, z - BZ)) * SW + u * Math.cos(a), y, z: z - u * Math.sin(a), a }; }
// A place on board, l metres from her middle towards the stern.
const aboard = (l, u = 0) => { const a = Math.atan(SW); return { x: BX + u * Math.cos(a) + l * Math.sin(a), z: BZ - u * Math.sin(a) + l * Math.cos(a), a }; };
// What stands in the water. The engine knows the old canal; past the end of it the course and long-canal.js say where things are.
const STANDING = new Map(), stand = (x, z, r) => { for (let k = Math.floor((z - r) / 2); k <= Math.floor((z + r) / 2); k++) (STANDING.get(k) || STANDING.set(k, []).get(k)).push([x, z, r]); };
for (const h of HAZARDS) stand(h.x, h.z, h.r * .9); for (const g of GATES) for (const k of [-POST, POST]) stand(g.x + k, g.z, .21); for (const z of [-77, -172, -220, -262]) for (const x of [-4.1, 4.1]) for (const k of [-.5, .5]) stand(x, z + k, .17);
for (let i = 0; i < 9; i++) for (const k of [-1.3, -.45, .45, 1.3]) stand((i % 2 ? 1 : -1) * 5.25, -38 - i * 7.3 + k, .5); for (let c = 4; c < 17; c++) for (const k of [-4, 8]) { const z = -46 - c * 24 + k; if (z <= -133 && z >= -288 - QUIET) for (const x of [-4.5, 4.5]) stand(x, z, .42); }
// long-canal.js builds a piece once and sets it down many times. Whatever is planted on a piece has to be planted again at each of those places.
function replanted(E, view, kit, build) {
  const P = E.planted, pieces = [], k = Object.create(kit); let now = null; const first = o => { while (o && !o.geometry) o = o.children[0]; return o?.geometry; };
  k.loose = (...a) => { const p = kit.loose(...a); pieces.push(now = { from: P.length }); return p; }; k.group = (...a) => { const g = kit.group(...a); if (now && !now.g) Object.assign(now, { g, to: P.length }); return g; };
  P.splice = function (at, ...rest) {
    const all = [...this], out = Array.prototype.splice.call(this, at, ...rest), local = new Set(), more = []; for (const q of pieces) { const own = q.g ? all.slice(Math.max(at, q.from), q.to) : []; if (!own.length) continue; const shape = first(q.g); own.forEach(o => local.add(o));
      for (const o of new Set([q.g, ...view.scene.children])) if (first(o) === shape) { o.updateMatrixWorld(); for (const s of own) more.push({ ...s, p: s.p.clone().applyMatrix4(o.matrixWorld), drawn: s.p }); } }
    return [...out.filter(o => !local.has(o)), ...more];
  };
  try { return build(k); } finally { delete P.splice; }
}
function canalFlow(E, view, ch) {
  const T = view.tide, petal = [[.52, .36, .41, 0], [.50, .40, .43, 0], [.46, .30, .36, 0]], leaf = [[.20, .105, .030, 1], [.11, .13, .040, 1], [.26, .15, .035, 1]];
  const flow = makeFlow(E, view, { level: WATER, drift: [0, -.34], base: x => [0, -.40 * Math.max(.12, 1 - Math.pow(Math.abs(x) / 6.3, 4))], drive: .35, pours: [{ x: 5.9, z: 11.4, r: .34, flow: .5, power: .5 }], floats: { n: 260, size: [.022, .052], dyes: [...petal, ...petal, ...leaf] },
    solid: (x, z) => { if (z > -31 ? !T.wet[Math.round((x + 32) * 4) + Math.round((z + 32) * 4) * 353] : Math.abs(x) > 6.05) return true; if (z > -31 && !ch.sail) return false; for (const q of STANDING.get(Math.floor(z / 2)) || []) if ((x - q[0]) ** 2 + (z - q[1]) ** 2 < q[2] * q[2]) return true; return false; } });
  ch.water.flow = flow; return flow;
}
export const canal = {
  title: 'Sleeping Canal', first: 6, end: END, place, spawn: [0, S0, END], weather: 'night', boats, song: 'canal', reflect: true, quiet: true, pace: .86, map: E => { const old = buildCanal(E); return (pen, world) => { old(pen, world); farLamps(pen); }; }, bob: 0,
  // How much higher or lower the deck is there, now that she is leaning.
  rock: makeRocking(), hers: makeBalance({ heavy: .92, phase: 0 }), his: makeBalance({ heavy: 1.12, phase: 2.1 }), tip(l, u) { return this.sail ? u * Math.sin(this.rock.heel.x) - l * Math.sin(this.rock.nod.x) : 0; },
  // A spot on the water, as a distance along the walk and a step to the side.
  spot(x, z) { return { s: Z0 - z, u: x - BX - Math.max(-6, Math.min(LONG, z - BZ)) * SW }; }, aboard,
  // hop lifts him over the rail, and drops him in the canal.
  floor(s) { return (this.hop || 0) + (s < 4.7 ? 0 : (DECK + this.bob) * smooth(s, 4.95, 5.75) + .16 * Math.sin(Math.PI * smooth(s, 4.7, 5.8))); },
  // Look over the landing stones until the boat is clear of them.
  lift: s => .95 * smooth(s, 4.6, 5.8) * (1 - smooth(s, 8.5, 13)),
  ride(s, was) { return this.sail ? this.dD || 0 : drift(s) - drift(was); },
  // On board he can go anywhere between the rails; the boat takes him along.
  roam: { space: false, solid: [], stray: 9, width: s => s < 4.2 ? [-1.5, 1.5] : [-.62, .62], surface: s => s < 4.6 ? 'stone' : 'wood', sights: [] },
  // Somewhere on the boat, as a distance along the walk. l is metres from its middle, towards the stern.
  on(l) { return Z0 - (ZB - this.D + l); },
  people({ cast }, E) { this.odin = cast({ ...E.residents.Odin, size: .272, build: .98 }, { x: 0, y: DECK, z: ZB + 1.75, yaw: 0 }); this.odinAt = { l: 1.75, u: 0, yaw: 0 }; },
  build(E, view, kit, fx) {
    // The active chapter owns the moving boat. Its raised hatch is the floor
    // while sailing, including when loading straight onto the deck.
    this.roam.ground = (x, z, s) => {
      const l = z - BZ;
      return this.floor(s) + (this.sail && l < -.72 && l > -2.78 ? HATCH : 0);
    };
    this.fx = fx; this.view = view; this.D = 0; view.u.mist.value = .034; view.u.calm.value = 1; const see = o => { o.traverse(c => c.layers.enable(5)); return o; };
    const p = kit.loose(); buildBoat(E, p); this.boat = see(kit.add(p)); this.hatch = kit.group(); this.hatch.add(see(kit.add(hatch(E, kit.loose())))); this.boat.add(this.hatch); const t = kit.loose(); this.toy = kit.group(); const eyes = E.kit.teddyFish(t); this.toy.add(kit.add(t)); if (eyes?.finish) { const m = kit.add(eyes); m.position.set(0, .431, .032); this.toy.add(m); } see(this.toy); this.toyAt = { l: 2.45, u: .16, yaw: -.5 };
    // Gold on the landing, and then afloat, either side of the boat.
    this.trail = makeTrail(E, view, { place, from: -4, to: 4.4, per: 40, layers: [5] }); this.afloat = [-1, 1].map(k => makeTrail(E, view, { place, from: 6.5, to: 58, per: 20, wide: .8, show: s => 1 - .86 * smooth(s, END - 4, END - 1.5) * (1 - smooth(s, END + 3.5, END + 7)), side: () => k * 2.0, ground: () => WATER + .012, layers: [5] })); this.heron = makeHeron(E, view, kit); see(this.heron.root); this.wet = 0; this.splash = [];
    this.ribbon = makeRibbon(E, view); see(this.ribbon.mesh); this.odin.rig.root.traverse(c => c.layers.enable(5)); this.see = see; this.water = makeWater(view); this.water.addKoi([[1.9, 20.2, .62], [-1.8, 15.4, .54], [2.3, 9.2, .60], [-2.0, 4.8, .70], [1.7, -.6, .52], [-1.9, -8.4, .62], [2.5, -10.6, .50]]);
    willowLeaves(LOOSE); regrow(E, view, { from: p => Math.abs(p.x) + Math.max(0, -p.z - 12), willow: q => q.kind === 0 && Math.abs(q.p.x) < 10, loose: LOOSE });
    // Long grass on both banks.
    const W = this.world = E.stage, bank = (x0, x1, z0, z1, y, count) => seams(W, [x0, x1, z0, z1], { count, y, reach: 99, tall: 1.25, flowers: .02 }); this.grass = makeGrass(E, view, [...bank(-12.5, -7.1, 6, 21, 0, 15000), ...bank(-12.5, -7.9, -14, 4.6, -.1, 13000), ...bank(6.9, 12.5, 5, 19, 0, 15000), ...bank(7.7, 12.5, -11, 3.6, -.05, 12000), ...bank(-14, -4.4, 21, 34, .05, 12000), ...bank(4.4, 14, 19, 34, .05, 12000)]);
    this.isles = makeIsles(E, view, kit, see, WATER, HAZARDS.filter(h => ['rock', 'lantern', 'reeds'].includes(h.kind))); this.long = replanted(E, view, kit, k => longCanal(E, view, k, see)); this.course = twoCaptains(E, view, kit, see, WATER);
    const spots = []; for (let i = 0; i < 44; i++) { const s = i % 2 ? 1 : -1; spots.push([s * (2.2 + (i * 3.7 % 6)), -1.12, 25 - i * 1.25, 5.5 + (i * 2.3 % 4), .9 + (i * 1.7 % 1.5), .17 + (i * .7 % .15)]); } this.mist = makeMist(E, view, spots);
    makeFall(E, view, (u, v) => [6.62 - .40 - .30 * Math.sqrt(v), -.42 - .77 * v * v, 11.4 + (u - .5) * (.20 + .06 * v)], { width: .22, height: .8, speed: 1.9, nu: 6, nv: 14 }); this.spray = makeSpray(fx, this.water, { x: 5.92, y: WATER, z: 11.4, w: .28, d: .22, power: .45 });
    if (E.real) this.flow = canalFlow(E, view, this);
    // Where drops fall from: the willows, the gate, the bridge, the boat's lantern pole.
    this.drops = []; this.along = stretch(E, view); this.from = [[-3.6, 1.4, 17.6], [3.9, 1.5, 13.6], [-1.6, 1.44, 12.5], [1.3, 1.44, 12.5], [-4.2, 1.6, 3.4], [2.2, 2.4, -2.2], [-1.1, 2.7, -2.2], [4.3, 1.3, 1.6], [-4.6, 1.2, -9.2], [1.6, 1.2, 21], [-1.7, 1.3, 6.4], [2.0, 1.4, -9]];
  },
  // Back to standing still, whatever foot was in the air.
  settle(g) { this.was_ = false; if (g.goal) g.act({ up: [0, 0, 0, 0], tilt: 0, rise: 0 }); steady(g.lead, g.hero); },
  // Keeping their feet. The course says where everybody stands; this is how it feels to stand there.
  crew(t, dt, g) {
    const C = this.course, K = this.rock, play = this.sail && !!g.activity, L = this.odin.lead, O = this.odin.actor; if (!this.sail) { if (this.riding) { this.riding = false; this.settle(g); steady(L, O); } return; } this.riding = true;
    // Each looks where the boat is going: she at the next light, he at the next thing to hit, and at her now and then.
    const from = Z0 - g.s, bear = (o, u) => o ? clampTo(-Math.atan2(o.x - BX - u, Math.max(1.2, from - o.z)) * 1.15) * .62 : 0, lit = play && C.all.find(o => o.got === undefined && !o.gone && o.z < from - 1.6 && o.z > from - 14), hit = play && HAZARDS.find(o => o.z < from - 1 && o.z > from - 17), glance = play && Math.sin(t * .61) > .90 && !hit;
    const h = this.hers.step(t, dt, K, { want: C.lean, see: bear(lit, .3) - .16 * C.lean, low: C.duck, play }), o = this.his.step(t + .13, dt, K, { want: C.lean, see: glance ? -.95 : bear(hit || lit, -.32) - .12 * C.lean, low: C.duck, play }); K.hit = false;
    if (play) {
      const d = C.duck; g.fy += this.tip(from - BZ, g.u); g.act({ yaw: h.look, pitch: .05 + .08 * d - .7 * K.nod.x - .5 * h.down.x, tilt: .07 * d + h.back.x, rise: -.58 * d + h.rise, up: h.up, out: [.42 * d + .16 * Math.max(0, h.lean.x * 4), .42 * d + .16 * Math.max(0, -h.lean.x * 4), .12 + .5 * h.back.x, .12 - .5 * h.back.x] }); balance(h, g.lead, g.hero, K);
    } else if (this.was_) this.settle(g); this.was_ = play;
    if (L) { balance(o, L, O, K); L.tilt = (L.tilt || 0) + (o.back.x - (L.tilt || 0)) * (1 - Math.exp(-dt * 10)); if (play) { L.goal.yaw = o.look; L.goal.pitch = -.7 * K.nod.x - .4 * o.down.x + .04; L.paws = o.up.map((v, i) => ((L.paws?.[i] || 0) + (v - (L.paws?.[i] || 0)) * (1 - Math.exp(-dt * 16)))); L.reach = [.12, -.10, .06, -.06].map((v, i) => v + (i < 2 ? .42 * C.duck : 0)); } }
    // The side that dips pushes water out from under it.
    if (this.flow && Math.abs(K.heel.v) > .10) for (const l of [-2.6, 0, 2.6]) for (const k of [-1, 1]) { const p = aboard(l, k * 1.12); this.flow.poke(p.x, p.z, k * -K.heel.v * .0075, .34); }
    // Willow: their heads go through it, and so does the lantern on its pole. Lying low, they slip under most of it.
    if (this.view.hanging) { const a = 1 - .72 * C.duck, pole = aboard(-4.36, -.62), bow = aboard(-4.2), e = g.cam.position; this.view.hanging.update(dt, BZ - 1.2, [[g.hero.pos.x, g.hero.pos.z, .90, a], [O.pos.x, O.pos.z, .90, a], [pole.x, pole.z, .45, .9], [bow.x, bow.z, .8, .30], [e.x, e.z, 1.05, play ? 1 : .6]]); }
    if (!g.prefs.calm && !g.filming) g.cam.rotateZ((play ? .30 : .45) * K.heel.x);
  },
  // The long canal is drawn once behind the title card, so nothing stutters on the way down it.
  warm(g) { if (!g.first) return; this.long.warm(true); this.isles.show(true); g.view.render(.016, false, null, .016, false); this.long.warm(false); this.long.on = null; this.long.show(false); this.isles.show(false); },
  before(t, dt, s, g) {
    const out = !!g.first && !!this.sail; this.isles.show(out); this.course.show(out); this.long.show(out); this.hatch.visible = !!this.sail;
    if (this.sail) {
      // Two cats, one boat. The course knows how she answers; the chapter only carries everybody along.
      const C = this.course; this.dD = C.step(t, dt, g); BZ = C.b.z; this.D = ZB - BZ; g.s += this.dD; BX = C.middle(); SW = C.swing(); this.steer = C.b.steer; g.low = this.on(-.95); g.cap = this.on(-2.0); if (g.activity) g.s = this.on(-1.75);
      const W = this.odinAt, was = W.u, O = this.odin.actor, L = this.odin.lead; if (g.activity) { W.u += (C.lean * .20 - .32 - W.u) * (1 - Math.exp(-dt * 5)); const v = Math.abs(W.u - was) / dt; O.speed = v > .08 ? v : 0; O.stride += Math.abs(W.u - was) / .7; } O.support = null; if (L) { L.rise = -.55 * C.duck + this.his.rise; L.goal.dip = .3 * C.duck; }
      this.along(BZ);
    } else { this.D = drift(s); BX = SW = 0; BZ = ZB - this.D; this.along(99); }
    this.bob = .012 * Math.sin(t * .9) + .006 * Math.sin(t * 1.7); const z = BZ, B = this.boat, jar = this.jar || 0, K = this.rock.step(t, dt, { steer: this.sail ? this.steer || 0 : 0, speed: this.sail ? this.dD / Math.max(dt, .001) : 0, jar, side: (this.steer || 0) > 0 ? 1 : -1 }), sway = K.heel.x + .03 * (this.jar = jar * Math.exp(-dt * 4)) * Math.sin(t * 22); B.position.set(BX, DECK + this.bob, z); B.rotation.set(K.nod.x, Math.atan(SW), sway); B.updateMatrix();
    const O = this.odin.actor, o = this.odinAt, q = aboard(o.l, o.u); O.pos.set(q.x, DECK + this.bob + this.tip(o.l, o.u) + (this.sail ? HATCH * smooth(o.l, -2.95, -2.7) : 0), q.z); O.yaw = o.yaw + q.a; const T = this.toyAt, w = aboard(T.l, T.u); this.toy.position.set(w.x, DECK + this.bob + this.tip(T.l, T.u) + .03, w.z); this.toy.rotation.z = (this.sail ? 1 : 0) * sway * Math.cos(T.yaw); this.toy.rotation.y = T.yaw + q.a; this.toy.scale.setScalar(1.15);
    // The bow leaves a long, slow V behind it.
    const v = Math.abs(this.sail ? this.dD : this.ride(s, g.ps ?? s)) / Math.max(dt, .001); this.pace_ = v; if (this.flow) { this.flow.boat = { x: BX, z, yaw: Math.atan(SW), long: 4.6, wide: .95 }; if (this.flow.sail !== !!this.sail) { this.flow.sail = !!this.sail; this.flow.again(); } this.flow.deaf = true; } if (v > .25) { this.wake = (this.wake || 0) + dt; if (this.wake > Math.min(.085, .2 / v)) { this.wake = 0; this.flip = !this.flip; const k = this.flip ? 1 : -1; for (const [l, u, h, r] of [[-4.5, .30, .030, .55], [-1.8, .98, .012, .5], [4.3, .7, -.014, .6]]) { const p = aboard(l, k * u); this.view.tide.disturb(p.x, p.z, h, r); } if (!this.flow) { const p = aboard(-3.9, k * (.5 + Math.random() * .4)); this.water.ring(p.x, p.z, .55); } } } if (this.flow) this.flow.deaf = false;
    this.view.u.vessel.value.set(BX, z, 1.25, 5.2);
  },
  update(t, dt, s, g) {
    this.grass.update(g.eye); this.heron.update(t, dt); if (this.sail) { this.course.raft.update(t, dt, this.fx); this.long.update(BZ, t, dt, this.fx, g.cam.position); }
    // Wet through: half the cat he was, and dripping.
    { const root = g.B.cat.root, h = g.hero.pos, k = this.wet; this.girth ||= root.scale.x; root.scale.x = this.girth * (1 - .20 * k); this.view.u.puff.value = -.55 * k; this.view.u.drench.value = k; if (k > .05 && Math.random() < dt * 26 * k) this.splash.push({ x: h.x + (Math.random() - .5) * .22, y: h.y + .22 + Math.random() * .3, z: h.z + (Math.random() - .5) * .5, v: [0, 0, 0], r: .014 }); if (this.steam > .02 && Math.random() < dt * 9) this.splash.push({ x: h.x + (Math.random() - .5) * .3, y: h.y + .45, z: h.z + (Math.random() - .5) * .6, v: [0, .22, 0], r: .10, up: 1, a: .16 * this.steam }); }
    this.splash = this.splash.filter(d => { if (!d.up) d.v[1] -= 5.5 * dt; else d.a -= dt * .07; d.x += d.v[0] * dt; d.y += d.v[1] * dt; d.z += d.v[2] * dt; this.fx.dot(d.x, d.y, d.z, d.r, d.up ? 0xf4e6d0 : 0xe2f4f4, d.up ? d.a : .75, 0); return d.up ? d.a > .01 && (d.r += dt * .05) : d.y > (Math.abs(d.x) < 1 ? DECK : WATER); });
    if (!this.seen) { this.seen = true; g.pip.mesh.layers.enable(5); } const fx = this.fx, z = ZB - this.D, l = this.boat.position; this.isles.update(t, dt, fx, z); { const p = aboard(-4.36, -.62); fx.dot(p.x, l.y + 1.28, p.z, 1.3, 0xff9a40, .13, 0); }
    const W = this.water, near = g.filming ? 0 : 1; this.spray(t, dt); if (Math.random() < dt * 2.6) { const f = this.from[Math.random() * this.from.length | 0]; if (Math.abs(f[2] - g.eye.z) < 16) this.drops.push({ x: f[0] + (Math.random() - .5) * 1.6, y: f[1], z: f[2] + (Math.random() - .5) * 1.2, v: 0 }); }
    this.drops = this.drops.filter(d => { d.v += 7 * dt; d.y -= d.v * dt; if (d.y > WATER) { fx.dot(d.x, d.y, d.z, .022, 0xd8f0ee, .55, 0); return true; } W.ring(d.x, d.z, 1.1, .014); const q = Math.hypot(d.x - g.eye.x, d.z - g.eye.z); if (near && q < 9) g.sound.tone(900 + Math.random() * 1100, { d: .08, g: .016 / (1 + q * .25), to: 2100, wet: 1.6 }); return false; });
    // Ember's own breeze: low over the water, he leaves rings behind him.
    { const p = g.pip.pos, low = p.y - WATER; this.skim = (this.skim || 0) + dt; if (g.pip.visible && !g.over && low < .95 && Math.abs(p.x) > 1.05 && this.skim > .30 + low * .3) { this.skim = 0; W.ring(p.x, p.z, .75 * (1.05 - low * .7)); } }
    W.update(t, dt, this.pace_ > .2 ? aboard(-3.6) : null); this.flow?.update(t, dt); if (this.sail) this.course.update(t, dt, fx, g, aboard(-4.45)); this.crew(t, dt, g);
    const R = this.ribbon, h = g.hero, P = g.pip.pos; if (g.first && !this.untied) { g.leash(R); R.low = this.sail ? DECK + HATCH + this.bob + .02 : this.floor(s) + .02; if (this.sail && g.activity) { const a = R.a; R.length = Math.hypot(a.x - R.b.x, a.y - R.b.y, a.z - R.b.z) * (this.course.b.dash > 0 ? 1 : 1.05); R.tight = true; } else if (R.tight) { R.tight = false; R.length = 3.2; } } else if (!this.untied) { const sn = Math.sin(h.yaw), cs = Math.cos(h.yaw), f = g.pip.yaw, low = g.lying ? .30 : .56; R.a = { x: h.pos.x + sn * .26, y: h.pos.y + low, z: h.pos.z + cs * .26 }; R.b = { x: P.x - Math.sin(f) * .2, y: P.y + .01, z: P.z - Math.cos(f) * .2 }; } R.update(t); g.sound.level.rain = 0;
  },
  bat(g, p) { if (p.y < DECK + .35 && Math.abs(p.x) > .7) { this.water.ring(p.x, p.z, 1.2, .012); this.burst(p.x, p.z, 7, .5); g.sound.hiss({ d: .2, f: 1500, q: .6, g: .05, wet: .4 }); } },
  burst(x, z, n, k = 1) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = Math.random(); this.splash.push({ x: x + Math.cos(a) * .18 * r, y: WATER + .05, z: z + Math.sin(a) * .18 * r, v: [Math.cos(a) * k * (.3 + r), k * (1.4 + Math.random() * 2.2), Math.sin(a) * k * (.3 + r)], r: .018 + Math.random() * .035 }); } },
  async story(g, from) {
    const { ui, sound, pip, act } = g, say = (t, face, who = 'Ember') => ui.say(t, { who, face }), Y = DECK, on = l => this.on(l), near = (ds, y, u = 0) => () => ({ s: g.s + ds, u: g.u + u, y: Y + y, look: 'cat', near: 1 }), film = () => showFilm('other', { sound, calm: () => g.prefs.calm, isPaused: () => ui.open || document.hidden });
    sound.scene('boat'); sound.song = 'canal'; sound.thin = false; sound.nextNote = 0; sound.musicOn = true; pip.visible = true; g.lying = false; if (from < 8) readyReel('other'); this.hop = this.wet = this.steam = 0; this.heron.root.visible = this.heron.shadow.visible = false;
    if (from < 7) {
      Object.assign(this.odinAt, { l: 1.75, yaw: 0 }); g.shot = null; g.follow(); g.pipAt = t => ({ s: Math.min(g.s + 1.8, 6.4), u: .4 + .2 * Math.sin(t * .7), y: .85 + .1 * Math.sin(t), look: g.speed > .2 ? 'ahead' : 'cat' }); g.control = true; g.cap = 3.7; await g.until(() => g.s >= 3.6); g.control = false; g.free = false;
      const side = () => ({ eye: [6.0, 3.15, .22], look: [on(2.35), .05, -.34], fov: 42, blur: 3 }); g.pipAt = near(.95, .8, .35); g.shot = side; this.toyAt = { l: 2.42, u: .20, yaw: -.35 }; g.lead_(this.odin, { yaw: 0, pitch: 0 }); await g.moveCat(S0 - .35, -.02, 0, 2.6); act({ pitch: .05 }); await g.wait(.8); await say('I’m the captain. This is the other captain.', 'odin', 'Odin');
      g.pipAt = () => ({ s: on(2.95), u: .28, y: Y + .34, look: 'ahead', near: 1 }); g.shot = () => ({ eye: [on(3.5), 2.0, .04], look: [on(2.45), .1, -.43], fov: 36, blur: 3.4 }); g.lead_(this.odin, { pitch: .45 }); act({ pitch: .45 }); await g.wait(1.5); await say('Hello. I’m Ember.', 'pip-happy'); await g.wait(1.9); g.pipAt = () => ({ s: on(2.8), u: .42, y: Y + .62, look: 'cat', near: 1 }); await g.wait(.7); await say('He’s like you, Bramble.', 'pip');
      // Odin finds the ribbon, and ties it again properly.
      g.pipAt = near(.50, .98, -.52); act({ pitch: .12, yaw: 0 }); g.shot = () => ({ eye: [on(2.4), 1.85, .08], look: [on(2.7), .06, -.24], fov: 36, blur: 3.4 }); const w = this.odinAt; await g.tween(.9, k => { w.l = 1.75 + .30 * k * k * (3 - 2 * k); }); g.lead_(this.odin, { pitch: .25, yaw: .2, dip: .2 }); for (let i = 0; i < 4; i++) { await g.wait(.42); sound.hiss({ d: .09, f: 1900 + i * 300, g: .035 }); this.ribbon.length = 2.6 + .3 * (i % 2); } sound.tap(0, .25); this.ribbon.length = 3.2; await g.wait(.5); g.lead_(this.odin, { pitch: 0, yaw: 0, dip: 0 }); await g.tween(.7, k => { w.l = 2.05 - .30 * k * k * (3 - 2 * k); });
      await say('That’s a boat knot. It never comes undone. You’d have to cut it.', 'odin', 'Odin'); act({ pitch: .62, yaw: .28, dip: .1 }); g.shot = () => ({ eye: [on(2.15), 1.25, -.04], look: [on(2.95), .08, -.24], fov: 32, blur: 3.6 }); await g.wait(3.2); act({ pitch: .05, yaw: 0, dip: 0 });
      // She takes the bow. The other captain comes too.
      if (g.first) { this.odin.lead = null; await g.wait(.4); await say('She goes where we lean. So lean when I lean.', 'odin', 'Odin'); await g.wait(.3); await say('Two captains. Three, with him.', 'odin', 'Odin'); g.pipAt = near(1.0, .7, .5); await g.tween(1.1, k => { w.yaw = Math.PI * k * k * (3 - 2 * k); }); { const O = this.odin.actor; let last = w.l; await g.tween(3.0, k => { w.l = 1.75 - 5.0 * k; O.speed = k < 1 ? 1.45 : 0; O.stride += (last - w.l) / .92; last = w.l; }); } w.yaw = Math.PI; act(null); g.save(7); } else {
      g.shot = () => ({ eye: [on(6.4), .75, 1.15], look: [on(-1.5), 0, .0], fov: 46 }); g.cut = true; g.pipAt = near(.7, 1.0, -.5); this.odin.lead = null; await g.tween(1.1, k => { w.yaw = Math.PI * k * k * (3 - 2 * k); }); const O = this.odin.actor; let last = w.l; await g.tween(3.3, k => { w.l = 1.75 - 4.75 * k; O.speed = k < 1 ? 1.45 : 0; O.stride += (last - w.l) / .92; last = w.l; const T = this.toyAt; T.l = w.l - .56; T.u = .04; T.yaw = Math.PI / 2; }); act(null); g.save(7); }
    }
    if (from < 8) {
      Object.assign(this.odinAt, { l: -3.0, yaw: Math.PI, u: 0 }); this.odin.lead = null; this.toyAt = { l: -3.56, u: .04, yaw: Math.PI / 2 }; g.shot = null; g.control = true; g.cap = END; g.low = S0 - .35; g.follow();
      g.pipAt = t => { const m = g.speed > .2, j = Math.max(0, g.joy || 0); return { s: g.s + (m ? 1.55 + .75 * Math.sin(t * .5) : 1.2), u: (m ? 1.25 : .45) * Math.sin(t * .43), y: Y + .92 + .16 * Math.sin(t * .9), look: m ? 'ahead' : 'cat', spin: j }; };
      if (g.first) {
        const C = this.course, W = this.odinAt; Object.assign(W, { l: -1.98, yaw: Math.PI, u: -.32 }); this.toyAt = { l: -3.75, u: 0, yaw: Math.PI };
        // For the talk he goes up to the bow and leaves them to it. Afterwards he comes back and stands beside her.
        const walk = (l, u, sec) => { const l0 = W.l, u0 = W.u, O = this.odin.actor; let last = l0; return g.tween(sec, k => { const e = k * k * (3 - 2 * k); W.l = l0 + (l - l0) * e; W.u = u0 + (u - u0) * e; O.speed = k < 1 ? 1 : 0; O.stride += Math.abs(W.l - last) / .92; last = W.l; }); }; if (from < 7) await g.fade(true); C.start(g); BX = SW = 0; BZ = SET_OFF; this.D = ZB - BZ; g.s = this.on(-1.75); g.u = 0; g.look.x = 0; g.look.y = .1; g.cut = true; this.sail = true; g.lead_(this.odin, { yaw: 0, pitch: 0 }); g.follow(); if (from < 7) g.fade(false);
        // The boat drifts by herself for a while, and he tells you how skyfish live.
        const aloft = async () => {
          g.control = false; g.free = false; const was = g.pipAt, C = this.course, line = () => { C.said = Math.min(1, C.said + 1 / 32); }, me = (t, face = 'bramble-warm') => { line(); return ui.say(t, { who: 'Bramble', face }); }, him = (t, face = 'pip', move) => { line(); const p = say(t, face); if (move) g.wait(.12).then(() => g.feel?.start(move)); return p; }, at = { s: 1.25, u: .35, y: .72 }, to = (s, u, y) => { const a = { ...at }; return g.tween(1.4, k => { const e = k * k * (3 - 2 * k); at.s = a.s + (s - a.s) * e; at.u = a.u + (u - a.u) * e; at.y = a.y + (y - a.y) * e; }); };
          g.pipAt = t => ({ s: g.s + at.s, u: g.u + at.u, y: Y + at.y + .03 * Math.sin(t * 1.1), look: 'cat', near: 1, aside: .85 }); await g.wait(1.4); await me('We’ll find them.'); await g.wait(2.2);
          await me('What’s it like? Up there.', 'bramble-far'); await him('Loud. Everybody talks at once and nobody ever lands.', 'pip-happy', 'darts'); await me('Where do you sleep?'); await him('In clouds. You find a thick one and you all squash in. The little ones go in the middle.', 'pip', 'peer'); await me('Are you one of the little ones?'); to(1.1, .15, .60); await g.wait(.7); await him('...I’m sometimes in the middle.', 'pip', 'shrink'); await g.wait(.5);
          to(1.25, -.35, .78); await me('What do you eat?'); await him('Weather, mostly. Fog’s like porridge. Rain’s more of a soup.', 'pip', 'drift'); await me('And the gold?'); await him('It comes from the sun. We soak it up, and a little bit falls off when we fly.', 'pip-happy', 'loop'); pip.sparkle = 3; sound.sparkle(); await g.wait(.7);
          await me('Is that why you go to the mountain?', 'bramble-far'); to(1.2, .1, .76); await him('In the winter, that’s where the sun comes up brightest. We all get warm there, so we’re glowing enough to get home.', 'pip', 'round'); await g.wait(.5);
          await me('Where’s home?'); to(1.25, -.2, .84); await him('Wherever it’s summer. Where the sun comes up early and stays up really late.', 'pip-happy', 'spiral'); await g.wait(.4); await me('Doesn’t that move?'); await him('Yes. When the days get short, we have to go and find it again. It’s on the other side of the world.', 'pip', 'drift'); await g.wait(.5); await me('That’s a long way.', 'bramble-far');
          to(1.1, .15, .70); await him('And most of it’s dark. The mountain’s the only bit above the clouds, so it’s the last proper sun we get.', 'pip', 'peer'); await g.wait(1.0); await me('Does everyone make it?', 'bramble-low'); await g.wait(.9); to(1.1, .30, .62); await him('Not everyone makes it. Some of us... our glow goes out.', 'pip-lost', 'droop'); await g.wait(1.5); await me('Yours won’t. I’ll get you there.', 'bramble-low'); await g.wait(1.6);
          await him('I haven’t been yet. This was going to be my first time.', 'pip-lost', 'close'); await g.wait(1.2); await me('It still is.', 'bramble-low'); await g.wait(2.0);
          to(1.05, .45, .74); await g.wait(.5); await him('What did you think skyfish were, before you met me?', 'pip', 'tilt'); await g.wait(.5); await me('I didn’t really know. I thought you were birds, at first. They go that way every autumn too.', 'bramble-far'); await me('But birds don’t glow.'); await him('No. They’re quite jealous.', 'pip-happy', 'hops'); await g.wait(.8);
          await me('Has your mum ever met a cat?'); g.lead_(this.odin, { yaw: -1.0, pitch: -.1 }); await him('Nobody has. I’m the first.', 'pip-happy', 'eight'); g.lead_(this.odin, { yaw: 0, pitch: 0 }); await me('How’s it going?'); await g.wait(.8); await him('Quite well, I think.', 'pip', 'close'); await g.wait(1.6);
          g.pipAt = was; g.control = true; g.follow(); };
        // Odin calls the first few, and somebody always has something to say about a bump.
        let hits = 0, quiet = 0; const sorry = [['Sorry, rock.', 'Ember'], ['That was the rock’s fault.', 'Odin'], ['The other captain says that didn’t happen.', 'Odin'], ['We’re very good at finding them.', 'Ember']], past = z => g.until(() => BZ < z);
        const speak = (t, w, s) => { if (g.t < quiet || g.ui.rest) return; quiet = g.t + s + .3; return g.bark(t, s, w); };
        C.bumped = o => { if (g.t > (this.sorryAt || 0)) { this.sorryAt = g.t + 9; speak(...sorry[hits % sorry.length], 2.6); } hits++; if (o.gate) C.hitGate = o.gate.z; };
        for (const o of HAZARDS) if (o.call) g.until(() => C.mode === 'sail' && BZ - LONG - o.z < C.b.v * 1.7 + .5).then(() => speak(o.call, 'Odin', 1.9));
        past(-27).then(() => g.bark('When we find my family, you can meet everyone. There’s Mum, and Dad, and about two hundred cousins.', 3.9));
        await C.sail(g, { to: LAMPS[0] + LONG + 3, intro: 'Gather the lights. Mind the rocks.' });
        // Somebody's lanterns have gone out, all across the water.
        g.bark(hits ? 'We only hit a few.' : 'We didn’t hit anything! Not even once!', 2.4).then(() => g.bark('Somebody’s lights have gone out.', 2.6)); g.until(() => C.lit >= 5).then(() => g.bark('They come back on when you touch them! Do the rest!', 3)); await C.sail(g, { to: REST + .6, mode: 'lamps' }); g.joy = 1; sound.sparkle(); await g.bark('It looks like my family, when they’re all asleep.', 3.2); C.rest(g); g.control = false; g.free = false; walk(-3.55, -.44, 2); await g.wait(1.6); await aloft(); walk(-1.98, -.32, 1.6);
        past(-148 - QUIET).then(() => g.bark('You can live with us. You’ll have to learn to float.', 3.6)); past(-200 - QUIET).then(() => speak('That’s it. Straighten her up. We’re not bad, are we?', 'Odin', 2.8));
        await C.sail(g, { to: FINISH + 7 }); C.finish(g); await C.home(g); g.control = false; g.free = false; act(null); await g.fade(true); C.end(); g.control = false; g.free = false; g.glide = null; this.sail = false; g.s = END; g.u = 0; g.cut = true; g.fade(false); await g.film(film); g.save(8);
      } else {
      g.until(() => g.s > 12).then(() => g.bark('When we find my family, you can meet everyone. There’s Mum, and Dad, and about two hundred cousins.', 6.2)); g.until(() => g.s > 25).then(async () => { await g.bark('You can live with us. You’ll have to learn to float.', 4.4); act({ pitch: .8, dip: .2 }); await g.wait(2.1); act(null); });
      await g.until(() => g.s >= END - .05); g.control = false; g.free = false; act(null); await g.fade(true); g.fade(false); await g.film(film); g.save(8); }
    }
    if (from < 9) {
      // Bramble hates water.
      const E90 = Math.PI / 2, S = END, W = WATER; Object.assign(this.odinAt, { l: -3.0, yaw: Math.PI, u: 0 }); this.toyAt = { l: -3.56, u: .04, yaw: E90 }; g.low = S0; g.lying = false; sound.nextNote = 0; Object.assign(pip.pos, { x: .74, y: Y + .50, z: Z0 - S - .92 }); this.sail = false; BX = 0; if (g.first) { Object.assign(this.odinAt, { l: 1.9 }); this.toyAt = { l: 1.30, u: .34, yaw: 2.2 }; }
      // After the film he lies down along the edge, so there are two of them, and two more in the water.
      g.high = true; g.cut = true; g.shot = () => ({ eye: [S + .7, 4.6, -.86], look: [S + .34, .8, -.80], fov: 50, blur: 1.6 }); g.u = .62; g.yaw = 0; await g.moveCat(S, .62, 0, .1); act(null); g.lying = true; g.pipAt = t => g.first ? ({ s: S + .78, u: 1.34, y: W + .62 + .012 * Math.sin(t * 2.1), look: 'water', near: 1 }) : ({ s: S + .92, u: .74, y: Y + .50 + .012 * Math.sin(t * 2.1), look: 'ahead', near: 1 }); if (g.first) { g.lying = false; g.over = 1; g.u = .80; g.yaw = -E90; act({ pitch: 1.36, dip: .15, tilt: .3 }); g.gazeAt = () => ({ s: S + .10, u: 1.30, y: W, k: 2.4 }); g.pipAt = t => ({ s: S + .40, u: 1.44, y: W + .40 + .012 * Math.sin(t * 2.1), look: 'water', near: 1 }); } await g.wait(2.4); await say('I thought I was bigger.', 'pip'); await g.wait(1.0); pip.sparkle = 2; await say('You’ve got a tail. I’ve got a tail. You’ve got whiskers. I’m getting whiskers.', 'pip-happy'); await g.wait(.8); await say('From here you can’t really tell who’s meant to be scared of who.', 'pip');
      // A long grey shadow. He is still admiring himself.
      const H = this.heron, root = H.root, sh = H.shadow, Zs = d => Z0 - S - d; sound.musicOn = false; g.pipAt = t => ({ s: S + .62, u: g.first ? 1.62 : 1.42, y: W + (g.first ? .42 : .56) + .015 * Math.sin(t * 2), look: 'water', near: 1 }); g.shot = () => ({ eye: [S - .55, 3.7, .30], look: [S + 1.0, 1.35, -1.0], fov: 50, blur: 1.2 }); if (g.first) g.gazeAt = () => ({ x: sh.position.x, y: W, z: sh.position.z, k: 2 }); sh.visible = true; sh.scale.set(1.5, 1, 1.05); sh.rotation.y = .5; await g.wait(1.3); g.tween(2.3, k => { sh.position.set(1.2 + 3.0 * (1 - k), W + .03, Zs(5.6 - 5.4 * k)); H.dark.value = .62 * Math.sin(Math.PI * Math.min(1, k * .8 + .1)); }); await g.wait(1.7); act({ pitch: -.35, yaw: -.3 }); g.lying = false; await g.wait(.7);
      // It strikes. So does he.
      const E9 = E90; H.beat = .12; H.reach = 0; root.visible = true; if (g.first) g.gazeAt = () => ({ x: root.position.x, y: root.position.y + .1, z: root.position.z, k: 6 }); g.shot = () => ({ eye: [S - 2.05, -.35, .55], look: [S + .95, 1.70, .02], fov: 56, blur: .6 }); g.cut = true; const from3 = [4.6, 1.75, 4.6], to3 = [2.62, W + .98, 1.55]; g.tween(1.5, k => { const e = k * k * (3 - 2 * k), q = from3.map((a, i) => a + (to3[i] - a) * e); root.position.set(q[0], q[1], Zs(q[2])); root.rotation.set(.32 * (1 - e) + .10, Math.atan2(1.42 - q[0], q[2] - .62), 0, 'YXZ'); sh.position.set(q[0] - .3, W + .03, Zs(q[2])); H.beat = .12 + .5 * smooth(k, .6, 1); }); await g.wait(1.27); sound.hiss({ d: .22, f: 900, q: .8, g: .10 }); g.pipAt = null; const p0 = { x: pip.pos.x, y: pip.pos.y, z: pip.pos.z }; g.tween(.20, k => { H.reach = k; }).then(() => g.tween(.5, k => { H.reach = 1 - k; }));
      g.over = 0; act({ ...STAND, pitch: .15, out: [.5, .5] }); g.tween(.62, k => { const e = 1 - (1 - k) * (1 - k); pip.pos.set(p0.x + (.10 - p0.x) * e, p0.y + 1.15 * Math.sin(Math.PI * .72 * k) + .25 * k, p0.z + .75 * e); g.pip.roll = 9 * (1 - k) * Math.sin(k * 6); }); g.floating = g.first; if (g.first) g.gazeAt = () => ({ x: 2.6, y: W + .3, z: Zs(.4), k: 9 }); await g.tween(.66, k => { g.u = .62 + 1.35 * k; g.yaw = g.first ? -E9 : -E9 * Math.min(1, k * 2.4); this.hop = 1.05 * Math.sin(Math.PI * Math.min(1, k * .86)) - 1.25 * k * k * k; }); g.pip.roll = 0;
      // Straight into the canal.
      this.burst(2.0, Zs(0), 90, 1.2); for (const r of [.5, .8, 1.1]) this.water.ring(2.0, Zs(0), r * 2, .05); this.view.tide.disturb(2.0, Zs(0), -.10, .7); sound.hiss({ d: .9, f: 620, q: .4, g: .34, wet: .5 }); sound.hiss({ t: .05, d: .5, f: 1900, q: .5, g: .14, wet: .4 }); sound.tone(120, { d: .35, g: .22, to: 45 }); if (g.first) { g.plunge(1); g.gazeAt = () => ({ s: S + 3, u: 2.4, y: 1.6, k: 2 }); for (let i = 0; i < 9; i++) sound.tone(260 + Math.random() * 300, { t: .2 + i * .19, d: .16, g: .022, to: 620, wet: .9 }); g.wait(1.5).then(() => g.tween(.35, k => g.plunge(1 - k))).then(() => { g.plunge(0); g.drops(20); g.gazeAt = () => ({ x: root.position.x, y: root.position.y, z: root.position.z, k: 4 }); this.hop = -1.02; }); } g.tween(.25, k => { this.hop = -1.0 - (g.first ? .55 : 1.1) * k; }).then(() => { g.B.cat.root.visible = false; }); for (const f of [410, 350]) sound.tone(f, { a: .02, d: .30, g: .05, type: 'sawtooth', to: f * .62, wet: .9, t: f < 400 ? .34 : 0 });
      H.beat = 1; const h0 = root.position.clone(), y0 = root.rotation.y; await g.tween(3.0, k => { const e = k * k; root.position.set(h0.x + 4.6 * e, h0.y + .5 * k + 2.6 * e, h0.z - 6.5 * e); root.rotation.set(-.35, y0 + 2.4 * smooth(k, 0, .5), 0, 'YXZ'); sh.position.set(h0.x + 5.5 * e, W + .03, h0.z - 5 * e); H.dark.value = .5 * (1 - k); }); root.visible = sh.visible = false;
      // The water settles. A very wet, very thin orange cat climbs back in.
      g.pipAt = t => ({ s: S + .15, u: .74, y: Y + .92 + .03 * Math.sin(t * 9), look: 'side', side: 1, near: 1 }); g.shot = () => ({ eye: [S - 1.9, -.62, .36], look: [S + .25, 1.15, -.55], fov: 44, blur: 1.4 }); await g.wait(1.5); this.water.ring(1.55, Zs(0), 1.2, .02); await g.wait(.7); this.water.ring(1.5, Zs(0), 1.4, .03); this.burst(1.5, Zs(0), 22, .5); sound.hiss({ d: .4, f: 900, q: .5, g: .12, wet: .4 }); this.wet = 1; g.B.cat.root.visible = true; act({ ...STAND, pitch: -.2, out: [.4, .4], up: [.6, .6] }); g.yaw = E9; if (g.first) { g.gazeAt = null; g.drops(12); } await g.tween(1.7, k => { const e = k * k * (3 - 2 * k); g.u = 1.55 - 1.30 * e; this.hop = -1.15 * (1 - smooth(k, 0, .48)) + .42 * Math.sin(Math.PI * smooth(k, .25, 1)); }); this.hop = 0; g.floating = false; act({ ...STAND, pitch: .32, dip: .12 });
      g.shot = () => ({ eye: [S + .75, -1.35, .14], look: [S + .12, .30, -.40], fov: 42, blur: 2.2 }); g.cut = true; g.moveCat(S, .26, .55, 1.0); g.pipAt = () => ({ s: S + .74, u: -.06, y: Y + .62, look: 'cat', near: 1 }); await g.wait(2.0); await say('You jumped in the water.', 'pip-lost'); act({ pitch: .1, dip: 0 }); await g.wait(1.1); await say('You hate the water.', 'pip');
      // He shakes, from the nose backwards.
      await g.wait(.5); sound.hiss({ d: 1.1, f: 2100, q: .5, g: .10 }); await g.tween(1.15, k => { const w = Math.sin(k * 46) * Math.sin(Math.PI * k); g.lead.yaw = .55 * w; g.yaw = .55 + .20 * w; g.shiver = g.first ? .16 * w : 0; if (g.first && !this.flung && k > .3) { this.flung = 1; g.drops(26); } if (Math.random() < .8) { const a = Math.random() * 6.28, h = g.hero.pos; this.splash.push({ x: h.x, y: h.y + .4, z: h.z, v: [Math.cos(a) * 1.9, 1 + Math.random(), Math.sin(a) * 1.9], r: .015 + Math.random() * .02 }); } }); this.wet = .75; g.shiver = 0; await g.wait(.8);
      // Ember settles on his head, as bright and warm as he can manage, until he's dry.
      act(STAND); await g.moveCat(S, .30, 0, 1.0); act(null); g.lying = true; await g.wait(1.4); g.pipAt = t => g.first ? ({ s: S + .86, u: .24, y: Y + .50 + .008 * Math.sin(t * 2.1), look: 'cat', near: 1 }) : ({ s: S + .44, u: .31, y: Y + .68 + .008 * Math.sin(t * 2.1), look: 'ahead', near: 1 }); pip.sparkle = 2; g.shot = () => ({ eye: [S + 1.15, -1.55, .30], look: [S + .10, .32, -.44], fov: 40, blur: 1.6 }); g.tween(3, k => { pip.light = 1 + .9 * k; this.steam = k; }); sound.nextNote = 0; sound.musicOn = true; await g.tween(6.5, k => { this.wet = .75 * (1 - k); }); this.steam = .4;
      g.shot = () => ({ eye: [S + 9.5, 7.2, 1.15], look: [S + 1.5, 0, .15], fov: 38 }); g.high = false; if (g.first) g.gazeAt = () => ({ s: S + 12, u: .5, y: 1.2, k: 1 }); await g.wait(5.2); g.gazeAt = null; await g.fade(true); pip.light = 1; this.steam = 0; g.save(9);
    }
    g.finish();
  }
};
