// Something enormous is moving on the rock. It is only Ember's light, and whatever small thing he happens to be behind.
// Move him about and the monster changes shape, until you can see what is really making it. The last one is her.
// The shadows are real (shadows.js): nothing here draws one.
import { playShot } from './play.js';
import { gameHud } from './hud.js';
import { result } from './score.js';
import { setDyed } from '../carve.js';
import { makeShadows, cast } from '../shadows.js';
import { SIT, STAND } from '../pose.js';
const PI = Math.PI, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, smooth = (x, a, b) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const starsFor = nudges => nudges === 0 ? 3 : nudges < 3 ? 2 : 1;
// How nearly the light is where the truth shows: 1 is there, 0 is nowhere near.
export const nearly = (a, b, goal, wide = .42) => clamp(1 - Math.hypot(a - goal[0], b - goal[1]) / wide);
// From a small thing towards the rock: f is away from her, r is to the right.
export const frame = (o, c) => { const x = c[0] - o[0], z = c[2] - o[2], l = Math.hypot(x, z); return { f: [x / l, z / l], r: [-z / l, x / l] }; };
// a: how far right of the middle he is. b: how far up. In metres, which is not far: the shadow does the travelling.
export const ROUNDS = [
  { id: 'frog', o: [1.25, -.645, 13.82], c: [7.2, 1.5, 10.6], back: .85, start: [-.12, -.10], goal: [.20, -.225] },
  { id: 'snail', o: [.54, -.620, 13.07], c: [4.7, 1.4, 8.0], back: .80, start: [.045, -.215], goal: [-.29, -.10] },
  { id: 'her', o: [0, 0, 0], c: [6.2, 1.6, 9.9], back: .48, start: [-.10, -.30], goal: [.05, .08] }
];
// What Ember says, and for how long. He is not scared. He would like that known.
export const SAYS = {
  seen: [['Bramble. That one’s not your tail.', 3.4], ['That’s a dragon. I know what a dragon looks like.', 3.8], ['Don’t move. This one’s got ears.', 3.4]],
  found: [['It’s a frog! I wasn’t scared. I was surprised.', 4.2], ['It’s a snail. Sorry, snail.', 3.2], ['It’s you! You’re enormous!', 3.4]],
  fond: ['That’s my favourite monster.', 2.8],
  stuck: [['What if I go over here?', 2.6], ['I’ve got another idea. It’s the same idea, but closer.', 4.0]]
};
// When he helps, he takes the two in turn.
export const hint = nudges => SAYS.stuck[(nudges - 1) % 2];
const REACH = [.46, .36];

// ---- small things to hide behind
const tri = x => Math.abs(((x % 1) + 1) % 1 * 2 - 1) * 2 - 1;
// A leaf a caterpillar has been at. bite(x, y): is there a hole there. x is -1 to 1 across, y runs from the stalk to the tip.
function leaf(pen, wide, tall, colour, bite, { nx = 72, ny = 84, cup = .16 } = {}) {
  const r = pen.chunk(0, 0), half = y => Math.pow(Math.sin(PI * Math.pow(clamp(y), .72)), .62); for (const side of [1, -1]) { const c = r.count; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const y = j / ny, x = i / nx * 2 - 1, X = x * half(y), vein = .55 + .45 * smooth(Math.abs(x), 0, .05) - .10 * smooth(Math.abs(tri(y * 7 - Math.abs(x) * 1.1)), .86, 1); r.vertex(pen.m, X * wide, y * tall, side * .0006 + cup * wide * X * X - .05 * tall * y * y, -2 * cup * X * side * -1, 0, side, X, y, colour, 0, 0, vein); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const y = (j + .5) / ny, x = ((i + .5) / nx * 2 - 1) * half(y); if (bite(x, y)) continue; const a = c + j * (nx + 1) + i, b = a + 1, d = a + nx + 1, e = d + 1; side > 0 ? r.indices.push(a, b, d, b, e, d) : r.indices.push(a, d, b, b, d, e); } }
}
const face = (x, y) => { const X = Math.abs(x), ex = (X - .40) / .215, ey = (y - .635 - .42 * (X - .40)) / .072; if (ex * ex + ey * ey < 1) return true; return X < .66 && y < .395 + .05 * X * X - .062 * tri(X * 4.2) && y > .190 + .22 * X * X + .050 * tri(X * 4.2 + .5); };
function frond(pen, x0, y0, lean, long, colour) { // flat on to the light, so that it throws a good shadow
  const at = k => [x0 + Math.sin(lean * (.35 + .65 * k)) * long * k, y0 + Math.cos(lean * (.35 + .65 * k)) * long * k - .10 * long * k * k * Math.abs(lean), .012 * Math.sin(k * 3)]; pen.path(12, at, .0018, 0x4a5a2a, 0, 5);
  for (let i = 1; i < 17; i++) { const k = i / 17, p = at(k), q = at(Math.min(1, k + .03)), a = Math.atan2(q[0] - p[0], q[1] - p[1]), l = long * .30 * Math.sin(PI * Math.pow(1 - k * .94, .8)) + .003; for (const s of [-1, 1]) for (const g of [1, -1]) pen.grid(2, 4, (u, v) => { const w = (u - .5) * g * l * .30 * Math.sin(PI * (.12 + .86 * v)), b = a + s * (1.22 - .25 * v), t = l * v; return [p[0] + Math.sin(b) * t + Math.cos(b) * w, p[1] + Math.cos(b) * t - Math.sin(b) * w, p[2] + .0004 * g]; }, colour, 0, 0, 1, 1); }
}
const twig = (pen, pts, r, colour, tex) => { const at = k => { const u = k * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(u)), t = u - i, g = q => pts[clamp(q, 0, pts.length - 1)]; return [0, 1, 2].map(c => { const [a, b, e, f] = [g(i - 1)[c] || 0, g(i)[c] || 0, g(i + 1)[c] || 0, g(i + 2)[c] || 0]; return .5 * (2 * b + (e - a) * t + (2 * a - 5 * b + 4 * e - f) * t * t + (3 * b - a - 3 * e + f) * t * t * t); }); }; for (let i = 0; i < 18; i++) { const a = at(i / 18), b = at((i + 1) / 18); pen.rod(a, b, r * (1 - .75 * i / 18), colour, tex, r * (1 - .75 * (i + 1) / 18), 7); } return at; };

// place turns a distance along the walk into a spot. stand: where she stops, as a distance along it.
export function bigShadows(E, view, kit, ch, { place, water, stand, floor, see }) {
  const T = E.kit.textures, K = E.kit, R = ROUNDS, sh = makeShadows(E, view), Q = { busy: false, done: 0, nudges: 0, round: -1, shadows: sh }, her = place(stand), hy = floor(stand); R[2].o = [her.x, hy + .30, her.z];
  for (const q of R) Object.assign(q, frame(q.o, q.c)); const world = (q, a, b, back = q.back) => ({ x: q.o[0] - q.f[0] * back + q.r[0] * a, y: q.o[1] + b, z: q.o[2] - q.f[1] * back + q.r[1] * a }), turned = q => Math.atan2(-q.r[1], q.r[0]);
  // Behind her, up is also further off: that is what makes her small again.
  const light = (q, a, b) => q.id === 'her' ? world(q, a, .02 + .55 * clamp((b + .30) / .62), q.back + 1.05 * clamp((b + .30) / .62)) : world(q, a, b);
  // ---- the two stages: old mooring posts, rotted down to stumps
  const put = (q, back, a, b, f, spin = 0) => { const p = kit.loose(); f(p); const g = kit.group(); g.add(see(kit.add(p))); const w = world(q, a, b, back); g.position.set(w.x, w.y, w.z); g.rotation.y = turned(q) + spin; return cast(g); };
  const WOOD = 0x6b5138, stump = (q, seed) => { const p = kit.loose(), top = q.o[1] - .004, h = (a, b) => 1 + .10 * Math.sin(a * 3 + seed) + .07 * Math.sin(a * 7 + b * 9 + seed * 3) + .04 * Math.sin(a * 13 + seed), at = p.at(q.o[0], 0, q.o[2]); at.grid(40, 12, (u, v) => { const a = u * 2 * PI, y = mix(-1.75, top - .012 + .010 * Math.sin(a * 5 + seed), v), R = mix(.215, .135, Math.pow(v, .6)) * h(a, y * .4); return [Math.sin(a) * R, y, Math.cos(a) * R]; }, WOOD, T.bark, 0, 3, 3); at.grid(40, 5, (u, v) => { const a = u * 2 * PI, R = .135 * h(a, top * .4) * (1 - v); return [Math.sin(a) * R, top - .012 * (1 - v) ** 3 + .010 * Math.sin(a * 5 + seed) * (1 - v) ** 4 - .0006, Math.cos(a) * R]; }, 0x7a6348, T.wood, 0, 1, 1); return cast(see(kit.add(p))); };
  stump(R[0], 1.3); stump(R[1], 4.1);
  const small = (q, i, k, spin) => { const p = kit.loose(); setDyed(p, E.creatures[i], k, T.metal); const g = kit.group(); g.add(see(kit.add(p))); g.position.set(q.o[0], q.o[1], q.o[2]); g.rotation.y = turned(q) + spin; return cast(g); }, frog = small(R[0], 0, .235, .30), snail = small(R[1], 1, .215, -.22);
  // What turns a frog into a monster: a leaf with a face eaten out of it, a fern for a crest, and two twigs for claws. They all stand close to
  // the light and the frog does not, so when he moves they go sliding off across the rock and leave it sitting there.
  const q0 = R[0], mask = put(q0, .43, -.061, .002, p => { leaf(p, .072, .135, 0x6f8f3a, face); p.rod([0, .004, 0], [.012, -.62, -.01], .0034, 0x66703a, 0, .0052, 6); });
  const crest = put(q0, .415, -.061, .002, p => { for (let i = 0; i < 11; i++) { const k = i / 10 * 2 - 1, a = k * 1.75; frond(p, Math.sin(a) * .060, .072 + Math.cos(a) * .058, a * .94, .078 * (1 - .22 * k * k), K.shade(0x55762f, .8 + (i % 3) * .2)); } p.rod([0, .01, 0], [-.01, -.62, 0], .004, 0x4a5a2a, T.bark, .008, 7); });
  const claws = [-1, 1].map(s => put(q0, .445, -.061 + s * .132, -.058, p => { twig(p, [[s * .02, -.52, 0], [s * .012, -.16, 0], [s * .020, -.02, 0], [0, .050, 0]], .0056, 0x5a4633, T.bark); for (const [a, b, c] of [[.004, .040, .046], [.008, .024, .056], [.014, .004, .052]]) twig(p, [[s * a, b, 0], [-s * c * .40, b + .044 - a, 0], [-s * c, b + .012, 0], [-s * (c + .006), b - .022, 0]], .0038, 0x5a4633, T.bark); }));
  // And a snail into a dragon: a thorny root for a neck, and two nettle leaves for jaws, teeth and all.
  const q1 = R[1], toothed = (x, y) => x < -.20 - .52 * clamp(1 - Math.abs(tri(y * 7.5)) * 1.15) * smooth(y, .12, .30), eyed = (x, y) => toothed(x, y) || Math.hypot((x - .10) * .9, (y - .30) * 3.2) < .20;
  const spines = put(q1, .43, .023, -.150, p => { const at = twig(p, [[-.120, -.40, 0], [-.135, -.12, 0], [-.105, .02, 0], [-.030, .085, 0], [.022, .128, 0]], .0125, 0x5d4636, T.bark); for (let i = 7; i < 19; i++) { const c = at(i / 19), d = at(i / 19 + .01), a = Math.atan2(d[1] - c[1], d[0] - c[0]) + PI / 2, l = .030 - .0009 * Math.abs(i - 12); p.rod(c, [c[0] + Math.cos(a + .25) * l, c[1] + Math.sin(a + .25) * l, 0], .0050, 0x6d5240, T.bark, .0004, 6); } });
  const jaws = put(q1, .42, .043, -.022, p => { leaf(p.at(0, 0, 0, 0, 0, -1.02), .034, .150, 0x5f7f34, eyed); leaf(p.at(.004, -.006, .002, PI, 0, 1.98), .026, .125, 0x56752f, toothed); for (const [a, b, l] of [[-.006, .016, .062], [.010, .022, .050]]) twig(p, [[a, b - .010, 0], [a - .012, b + l * .5, 0], [a - .034, b + l, 0]], .0042, 0x8a7d4a, 0); });
  const props = [[mask, crest, ...claws], [spines, jaws]], sink = (list, k) => { for (const o of list) { o.up0 ??= o.position.y; o.position.y = o.up0 - .75 * k * k; if (k >= 1) o.visible = false; } }, hold = { a: 0, b: 0 }, keys = new Set(); let g = null, play = null, H = null, L = null, steer = 'mouse', still = 0, calm = 0, ping = 0, growl = 0, last = null, cam = null, solved = 0, tune = 0, hop = null, glide = 0;
  Q.look = () => L; Q.hold = hold; Q.light = light; Q.frog = frog; Q.snail = snail;
  // The other way about: where on the walk a spot is.
  const walk = p => { let s = stand, u = 0; for (let i = 0; i < 24; i++) { const q = place(s, u), c = Math.cos(q.a), n = Math.sin(q.a), x = p.x - q.x, z = p.z - q.z; s -= (x * n + z * c) * .8; u += (x * c - z * n) * .8; } return { s, u, y: p.y }; }; Q.walk = walk;
  // Over her shoulder, so that she is in the picture and never in the way.
  const over = (q, back, side, up, ahead, aim, fov) => ({ eye: [her.x - q.f[0] * back + q.r[0] * side, hy + up, her.z - q.f[1] * back + q.r[1] * side], look: [her.x + q.f[0] * ahead + q.r[0] * .25, hy + aim, her.z + q.f[1] * ahead + q.r[1] * .25], fov }), views = [over(R[0], 1.85, 1.14, .62, 4.2, 1.16, 50), over(R[1], 1.85, 1.14, .62, 4.2, 1.12, 50), over(R[2], 3.1, .95, 1.10, 4.5, 1.50, 52)]; Q.views = views;
  const shot = () => { const P = p => { const w = walk({ x: p[0], y: p[1], z: p[2] }); return [w.s, w.u, p[1]]; }; return { eye: P(cam.eye), look: P(cam.look), fov: cam.fov + (g.cam.aspect < .85 ? 14 : 0), focus: 6, aperture: .10, tracking: true }; };
  const fly = () => { const q = R[Q.round], w = light(q, hold.a, hold.b), at = walk(w); return { s: at.s, u: at.u, y: w.y, look: 'side', side: 1, near: 2, soft: 0, still: 1 }; };
  const croak = n => { for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) g.sound.tone(150 + 14 * j, { t: i * .42 + j * .036, d: .05, g: .05, type: 'triangle', to: 120, wet: .5 }); }, rumble = k => { g.sound.tone(46, { a: .12, d: 1.5, g: .09 * k, type: 'triangle', to: 38, wet: .8 }); g.sound.hiss({ d: 1.1, f: 150, q: .6, g: .07 * k, wet: .6 }); };
  Q.update = (t, dt, fx) => {
    if (hop) { const k = (t - hop.t) / hop.sec; if (k >= 1 && !hop.wet) { hop.wet = true; frog.visible = false; ch.water.ring(hop.to.x, hop.to.z, 2.0, .03); ch.flow?.poke(hop.to.x, hop.to.z, -.09, .34); g?.sound.hiss({ d: .5, f: 900, q: .5, g: .16, wet: .6 }); for (let i = 0; i < 18; i++) fx.dot(hop.to.x + (Math.random() - .5) * .3, water + .08 + Math.random() * .2, hop.to.z + (Math.random() - .5) * .3, .02, 0xd8e8ea, .7, 0); hop = null; } else if (hop) { const e = clamp(k); frog.position.set(mix(hop.from.x, hop.to.x, e), mix(hop.from.y, water, e * e) + .62 * 4 * e * (1 - e) * .75, mix(hop.from.z, hop.to.z, e)); frog.rotation.z = .7 * (1 - 2 * e); } }
    else { const b = 1 + .016 * Math.sin(t * 5.2) * (Math.sin(t * .7) > -.2 ? 1 : .2); frog.scale.set(1, b, 1); }
    snail.scale.x = 1 + .018 * Math.sin(t * .9); mask.rotation.z = .035 * Math.sin(t * 1.1) + (mask.fall || 0); crest.rotation.z = .020 * Math.sin(t * .8 + 1) + (mask.fall || 0) * .9; claws.forEach((o, i) => { o.rotation.z = .06 * Math.sin(t * 1.7 + i * 2) + (mask.fall || 0) * (i ? -1 : 1); }); spines.rotation.z = .018 * Math.sin(t * .9 + 2) + (jaws.fall || 0) * .8; jaws.rotation.z = .05 * Math.sin(t * 1.9) + (jaws.fall || 0);
    if (!Q.busy || Q.round < 0) return; const q = R[Q.round], p = g.pip.pos, to_ = light(q, hold.a, hold.b); g.pip.ground = water + .04; if (!Q.pos) Q.pos = { x: p.x, y: p.y, z: p.z }; { const k = 1 - Math.exp(-dt * (Q.pace = Math.min(9, (Q.pace || 1.5) + dt * 5))); Q.pos.x += (to_.x - Q.pos.x) * k; Q.pos.y += (to_.y - Q.pos.y) * k; Q.pos.z += (to_.z - Q.pos.z) * k; p.x = Q.pos.x; p.y = Q.pos.y + .008 * Math.sin(t * 2.3); p.z = Q.pos.z; } g.fy = hy + .03; glide = Math.min(1, glide + dt * .55); const v = views[Q.round], e = 1 - Math.exp(-dt * (2.2 * glide)); for (const k of ['eye', 'look']) for (let i = 0; i < 3; i++) cam[k][i] += (v[k][i] - cam[k][i]) * e; cam.fov += (v.fov - (solved ? 3 : 0) - cam.fov) * e;
    // Moving him: the mouse, the keys, a stick or a finger.
    if (!solved && L === null) { const x = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0), y = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0), pad = [...(navigator.getGamepads?.() || [])].find(o => o?.connected), px = pad && Math.abs(pad.axes[0]) > .15 ? pad.axes[0] : 0, py = pad && Math.abs(pad.axes[1]) > .15 ? -pad.axes[1] : 0; if (x || y || px || py) steer = 'keys'; if (steer === 'keys') { hold.a = clamp(hold.a + (x + px) * dt * .36, -REACH[0], REACH[0]); hold.b = clamp(hold.b + (y + py) * dt * .30, -REACH[1], REACH[1]); } else if (last) { const k = 1 - Math.exp(-dt * 7); hold.a += (last[0] * REACH[0] - hold.a) * k; hold.b += (last[1] * REACH[1] - hold.b) * k; } }
    // From where he really is, a little behind where he was told to be.
    const d = { x: p.x - (q.at?.x ?? p.x), y: p.y - (q.at?.y ?? p.y), z: p.z - (q.at?.z ?? p.z) }, quick = Math.hypot(d.x, d.y, d.z) / Math.max(dt, .001); q.at = { x: p.x, y: p.y, z: p.z }; const flick = 1 + .035 * Math.sin(t * 11) + .025 * Math.sin(t * 17.3); sh.power = tune * flick; sh.update(p, { x: q.o[0] + q.f[0] * .5, y: q.o[1] + (q.id === 'her' ? .12 : .09), z: q.o[2] + q.f[1] * .5 });
    const k = Q.near = nearly(hold.a, hold.b, q.goal); still += dt; if (quick > .5) { calm = 0; if ((growl -= dt) < 0 && k < .55 && !solved) { growl = 1.5 + Math.random(); rumble(.55 + .4 * (1 - k)); } } else calm += dt;
    // Warmer, warmer: he hums higher, and shines, the nearer he is.
    if (!solved && (ping -= dt) < 0) { ping = mix(1.5, .34, k); if (k > .12) { g.sound.tone(330 * 2 ** (k * 1.2), { a: .02, d: .5, g: .006 + .016 * k, wet: 1.4 }); g.pip.sparkle = 1 + 2.4 * k; } } Q.held = !solved && k > .78 ? (Q.held || 0) + dt : 0;
    // Stuck for a while: he drifts that way by himself, and you can take him back whenever you like.
    if (!solved && still > 17 && L === null) { still = 0; Q.nudges++; g.bark(...hint(Q.nudges)); g.sound.tone(980, { d: .11, g: .03, to: 1250, wet: .5 }); L = t; } if (L !== null && !solved) { const a = (t - L) / (Q.nudges > 2 ? 9 : 2.6), e2 = 1 - Math.exp(-dt * 1.5), far = Q.nudges > 2 ? 0 : .30; if (nearly(hold.a, hold.b, q.goal) < 1 - far) { hold.a += (q.goal[0] - hold.a) * e2; hold.b += (q.goal[1] - hold.b) * e2; } if (a > 1) { L = null; if (steer === 'mouse') last = null; } }
  };
  // ---- start to finish
  // Asked twice, it is still one game.
  Q.play = game => Q.run ||= start(game);
  const start = async game => {
    g = game; Q.busy = true; const free = g.free; g.control = g.free = false; g.quest = Q; const before = g.cam.position.clone(), turn = g.cam.quaternion.clone(), fov = g.cam.fov; cam = { eye: [...views[0].eye], look: [...views[0].look], fov: 50 }; Q.round = 0; Object.assign(hold, { a: R[0].start[0], b: R[0].start[1] });
    play = playShot(g, shot, (code, down) => { if (down) keys.add(code); else keys.delete(code); if (down) still = Math.min(still, 9); }, ['KeyW', 'KeyS'], () => keys.clear()); g.glide = { p: before, q: turn, fov, t: g.t, sec: 2.0, out: true }; g.activity.course = { vy: 0 };
    const P = play.panel; P.className = 'shadowing'; P.style.pointerEvents = 'auto'; P.style.touchAction = 'none'; let grip = null; const aim = (x, y) => { steer = 'mouse'; last = [clamp(x, -1, 1), clamp(y, -1, 1)]; }; P.onpointermove = e => { if (e.pointerType === 'mouse') { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 0) aim((e.clientX / innerWidth - .5) * 2.6, (.5 - e.clientY / innerHeight) * 2.6); } else if (grip) aim(grip.a + (e.clientX - grip.x) / innerWidth * 2.6, grip.b - (e.clientY - grip.y) / innerHeight * 2.6); }; P.onpointerdown = e => { if (e.pointerType !== 'mouse') grip = { x: e.clientX, y: e.clientY, a: hold.a / REACH[0], b: hold.b / REACH[1] }; }; P.onpointerup = P.onpointercancel = () => { grip = null; };
    const dx = R[0].f[0], dz = R[0].f[1], face_ = q => { let a = Math.atan2(q.f[0], q.f[1]) - Math.PI - her.a; while (a < -PI) a += 2 * PI; while (a > PI) a -= 2 * PI; return a; }; void dx; void dz; g.s = stand; g.u = 0; g.yaw = face_(R[0]); g.pipAt = fly; ch.puffTo = .30; g.act({ response: 7, pitch: -.30, dip: .30, rise: -.34, tilt: .05, out: [.16, .16, 0, 0], up: [0, 0, 0, 0] });
    g.sound.thump?.(); rumble(1); g.wait(.9).then(() => g.bark(...SAYS.seen[0])); await g.tween(1.8, k => { tune = 15 * k * k; }); await g.wait(2.2); H = Q.hud = gameHud(g, { name: 'Big Shadows', total: 3, keys: g.touch ? [] : [[['Mouse'], 'Move Ember'], [['W', 'A', 'S', 'D'], 'or these']] }); H.intro(g.touch ? 'Drag to move Ember. What is it really?' : 'What is it really?'); still = 2;
    for (let i = 0; i < 3; i++) {
      const q = R[i]; if (i) { /* he dims while he changes places */ await g.tween(.5, k => { tune = 15 * (1 - k); }); tune = 0; Q.round = i; Q.pace = 1.2; solved = 0; L = null; last = null; glide = 0; q.at = null; Object.assign(hold, { a: q.start[0], b: q.start[1] }); g.tween(.9, k => { g.yaw += (face_(q) - g.yaw) * .12 * k; }); if (i === 2) { cast(g.B.cat.root); g.B.cat.root.traverse(o => { if (o.material?.defines?.FUR) o.layers.disable(9); }); } await g.wait(1.0); g.tween(.9, k => { tune = 15 * k * k; }); rumble(1); g.wait(.6).then(() => { if (!solved) g.bark(...SAYS.seen[i]); }); ch.puffTo = i === 1 ? .22 : 0; if (i === 1) g.act({ pitch: -.24, rise: -.20, dip: .16 }); else { g.act({ ...SIT, response: 5, pitch: -.18, out: [0, 0, 0, 0] }); g.sit = true; } }
      H.task(['What’s making it?', 'And that one?', 'And that one?!'][i]); still = 0; Q.held = 0; await g.until(() => Q.held > .55); solved = g.t; L = null; H.task(''); g.bark(...SAYS.found[i]); g.pip.sparkle = 4; g.joy = 1; ch.puffTo = 0; Q.done = i + 1; H.count(i + 1); H.fly({ x: q.o[0], y: q.o[1] + .1, z: q.o[2] }, true); [0, 4, 7].forEach((n, j) => g.sound.tone(440 * 2 ** ((n + i * 2) / 12), { t: j * .09, d: 1.8, g: .032, wet: 1.5 }));
      // The light settles where it shows best, and the rest of the monster falls over.
      const a0 = hold.a, b0 = hold.b; g.tween(1.1, k => { const e = k * k * (3 - 2 * k); hold.a = mix(a0, q.goal[0], e); hold.b = mix(b0, q.goal[1], e); }); if (i < 2) g.act({ pitch: -.10, rise: 0, dip: 0, tilt: 0, out: [0, 0, 0, 0], yaw: .16 }); await g.wait(1.2);
      if (i === 0) { g.tween(1.1, k => { mask.fall = .9 * k * k; sink(props[0], k); }); croak(2); await g.wait(1.5); const f = frog.position, to = { x: f.x + q.r[0] * .55 + q.f[0] * .30, z: f.z + q.r[1] * .55 + q.f[1] * .30 }; hop = { t: g.t, sec: .62, from: { x: f.x, y: f.y, z: f.z }, to }; g.sound.whoosh(.06, .2); g.act({ yaw: -.25, pitch: .05 }); await g.wait(1.7); }
      if (i === 1) { g.tween(1.1, k => { jaws.fall = -.8 * k * k; sink(props[1], k); }); g.sound.tone(520, { d: .10, g: .03, to: 760, wet: .8 }); const x0 = snail.position.x, z0 = snail.position.z; await g.tween(2.6, k => { const e = k * k * (3 - 2 * k) * .035; snail.position.x = x0 + q.r[0] * e; snail.position.z = z0 + q.r[1] * e; }); }
      if (i === 2) { // She rocks one way and then the other. So does it.
        g.act({ yaw: 0, pitch: -.02, response: 9 }); await g.wait(.4); await g.tween(3.6, k => { const s = Math.sin(k * PI * 6) * Math.sin(PI * k); if (g.lead) { g.lead.sway = .30 * s; g.lead.nod = .34 * s; } }); if (g.lead) g.lead.sway = g.lead.nod = 0; g.joy = 1; await g.bark(...SAYS.fond); g.act({ ...STAND, pitch: 0 }); g.sit = false; }
    }
    await g.tween(1.0, k => { tune = 15 * (1 - k); }); H.end(); H = null; cast(g.B.cat.root, false); sh.end(); ch.puffTo = 0; const p = g.cam.position.clone(), r = g.cam.quaternion.clone(), f2 = g.cam.fov; play.end(); play = null; g.control = true; g.free = free; Q.round = -1; g.glide = { p, q: r, fov: f2, t: g.t, sec: 1.8 }; Q.busy = false; result(g, 'shadows', starsFor(Q.nudges), [['3 / 3', 'monsters'], [Q.nudges, Q.nudges === 1 ? 'nudge from Ember' : 'nudges from Ember']]);
  };
  return Q;
}
