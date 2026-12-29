// The gold stops. Something is sitting on it. Follow the flecks, find the stone, and push it off.
import { makeTrail } from '../trail.js';
const mix = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), smooth = (x, a, b) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export function blockedTrail(E, view, kit, ch, { x, z, r = .46, stop, wall, height }) {
  const T = E.kit.textures, wob = (a, b, c) => .84 + .10 * Math.sin(a * 3.1 + b * 2.3) + .08 * Math.sin(b * 4.7 + c * 3.3) + .05 * Math.sin(a * 6.1 - c * 5.2), ball = (k0, k1, grow, colour, tex) => { const p = kit.loose(); p.grid(30, 18, (u, v) => { const a = u * 6.2832, b = (mix(k0, k1, v) - .5) * Math.PI, X = Math.sin(a) * Math.cos(b), Y = Math.sin(b), Z = Math.cos(a) * Math.cos(b), n = wob(X, Y, Z) * r * grow; return [X * n, Y * n * .92, Z * n]; }, colour, tex, 0, 2, 1); return kit.add(p); };
  const stone = kit.group(); stone.add(ball(0, 1, 1, 0x8d8a80, T.stone), ball(.66, 1, 1.035, 0x4a7040, T.moss)); const Q = { solved: false, touched: 0, near: false, x, z, moved: 0, done: null };
  // From under the stone, across the grass, to the path.
  const end = ch.place(stop + .2, .1), len = Math.hypot(end.x - x, end.z - z), way = (s, u = 0) => { const k = s / len, bow = Math.sin(k * Math.PI) * .45, dx = (end.x - x) / len, dz = (end.z - z) / len; return { x: x + dx * s - dz * (bow + u), z: z + dz * s + dx * (bow + u) }; };
  const stream = makeTrail(E, view, { place: way, from: .1, to: len, per: 120, wide: .42, wander: .1, layers: [5], ground: (a, b) => height(a, b) + .03 }); stream.reach.value = -3; const heap = makeTrail(E, view, { place: (s, u) => ({ x: x + Math.cos(s) * (.16 + Math.abs(u) * .9), z: z + Math.sin(s) * (.16 + Math.abs(u) * .9) }), from: 0, to: 6.28, per: 34, wide: .5, wander: 0, layers: [5], ground: (a, b) => height(a, b) + .03 }); heap.reach.value = 1e3; heap.amount.value = .9;
  const turn = stone.quaternion.clone(), set = () => { stone.position.set(Q.x, height(Q.x, Q.z) + r * .46, Q.z); stone.quaternion.copy(turn); }, roll = (dx, dz) => { const d = Math.hypot(dx, dz); if (d < 1e-6) return; const q = turn.clone(), h = d / r / 2, s = Math.sin(h); q.set(dz / d * s, 0, -dx / d * s, Math.cos(h)); turn.premultiply(q); }; set();
  // Called by the walk: he leans on it, it gives a little, and he is held off by the rest.
  Q.push = (g, p, dt) => {
    const dx = Q.x - p.x, dz = Q.z - p.z, d = Math.hypot(dx, dz) || 1e-4, R = r + (g.first ? .62 : .30); if (d >= R) return null; const over = R - d, nx = dx / d, nz = dz / d;
    if (!Q.solved || Q.moved < 1.6) { const step = Math.min(over, .42 * dt * (.55 + .45 * Math.max(0, Math.sin(g.t * 7)))); let X = Q.x + nx * step, Z = Q.z + nz * step; for (const [a, b, c] of ch.roam.solid) { const e = Math.hypot(X - a, Z - b), m = c + r * .5; if (e < m) { X = a + (X - a) / e * m; Z = b + (Z - b) / e * m; } } roll(X - Q.x, Z - Q.z); Q.touched += dt; Q.leaning = .2; Q.x = X; Q.z = Z; Q.moved = Math.hypot(X - x, Z - z); set(); if ((Q.grind = (Q.grind || 0) - dt) < 0) { Q.grind = .30; g.sound.hiss({ d: .28, f: 260 + Math.random() * 120, q: .7, g: .10, wet: .2 }); g.sound.hiss({ d: .12, f: 1500, q: .8, g: .018 }); } }
    const e = Math.hypot(Q.x - p.x, Q.z - p.z) || 1e-4; return e < R ? { x: Q.x - (Q.x - p.x) / e * R, z: Q.z - (Q.z - p.z) / e * R } : null;
  };
  Q.at = () => ({ x: Q.x, z: Q.z });
  Q.update = (t, dt, fx, g) => {
    Q.leaning = Math.max(0, (Q.leaning || 0) - dt); const y = height(x, z);
    if (Q.solved) { const a = t - Q.when; stream.reach.value = a * 2.6; heap.amount.value = Math.min(1.6, .9 + a); if (a < 5) for (let i = 0; i < 34; i++) { const b = (a * .9 + i / 34) % 1, w = i * 2.4 + a, h = 4 * b * (1 - b); fx.dot(x + Math.cos(w) * b * .8, y + .05 + h * (.55 + i % 5 * .09), z + Math.sin(w) * b * .8, .03 + .02 * (i % 3), i % 3 ? 0xffc860 : 0xfff0b8, 1.6 * (1 - b) * smooth(5 - a, 0, 1.5), 0); } fx.dot(x, y + .2, z, 1.5, 0xffb040, .40 * smooth(6 - a, 0, 5) + .10, 0); return; }
    // Light leaks out round its edges, and flecks get away on the air towards the path.
    if (g.s < stop - 6) return; const pulse = .75 + .25 * Math.sin(t * 2.1); fx.dot(Q.x, y + .10, Q.z, 1.05, 0xffa838, .34 * pulse + .5 * clamp(Q.moved), 0);
    for (let i = 0; i < 16; i++) { const k = (t * .11 + i / 16) % 1, p = way(k * len, .25 * Math.sin(i * 2.1 + t * .5)); fx.dot(p.x, height(p.x, p.z) + .22 + .55 * Math.sin(k * 3.0) + .06 * Math.sin(t * 1.7 + i), p.z, .032, i % 3 ? 0xffc458 : 0xffe9a8, 1.5 * smooth(k, 0, .08) * smooth(1 - k, 0, .25), 0); }
  };
  Q.open = (g) => { if (Q.solved) return; Q.solved = true; Q.when = g.t; g.sound.sparkle(); [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => g.sound.tone(392 * 2 ** (n / 12), { t: .1 + i * .13, d: 2.4, g: .035, wet: 1.6 })); g.sound.hiss({ d: 2.6, f: 2600, q: .5, g: .030, wet: .8 }); };
  // The talk, start to finish. It always gets there: Ember helps if you would rather look at the trees.
  Q.play = async (g, trail, rest) => {
    const Y = p => height(p.x, p.z), spot = () => { const d = Math.hypot(Q.x - g.hero.pos.x, Q.z - g.hero.pos.z) || 1; return { d, dx: (Q.x - g.hero.pos.x) / d, dz: (Q.z - g.hero.pos.z) / d }; }, free = g.pipAt, away = () => spot().d, lead = t => { const o = spot(), n = g.ch.place(g.s, g.u), k = o.d < 2.1 ? o.d : Math.min(o.d, 1.7), px = g.hero.pos.x + o.dx * k, pz = g.hero.pos.z + o.dz * k, ax = px - n.x, az = pz - n.z, s = g.s - ax * Math.sin(n.a) - az * Math.cos(n.a), u = g.u + ax * Math.cos(n.a) - az * Math.sin(n.a); return { s, u, y: Y({ x: px, z: pz }) + (o.d < 2.1 ? .98 : .70) + .06 * Math.sin(t * 2), look: 'point', to: { x: Q.x, y: 0, z: Q.z } }; };
    trail.reach.value = stop; const cap = g.cap; g.cap = wall; Q.busy = true; await g.until(() => g.s > stop - 1.1); await g.bark('Where’s the gold gone?', 3.0); await g.wait(.5); await g.bark('It can’t just stop. Something must be in the way.', 4.4);
    let told = false; const t0 = g.t; g.until(() => Q.solved || g.t - t0 > 5 || away() < 2.4).then(async () => { if (Q.solved || away() < 2.4) return; g.pipAt = lead; await g.bark('Look. Little bits of it, floating.', 3.8); await g.until(() => Q.solved || away() < 2.4 || g.t - t0 > 26); if (!Q.solved && away() >= 2.4) await g.bark('This way, Bramble!', 2.8); });
    await g.until(() => away() < 2.1 || g.t - t0 > 60); g.pipAt = lead; if (!Q.touched) { await g.bark('It’s coming from under that stone.', 3.6); told = true; if (!Q.touched && !Q.solved) await g.bark('I’m not very good at stones. You push it.', 4.0); }
    const t1 = g.t; await g.until(() => Q.touched > .5 || g.t - t1 > 25); if (Q.touched > .5) g.bark('It moved! Do that again!', 3.0);
    await g.until(() => Q.moved > .72 || g.t - t1 > 45); if (Q.moved <= .72) { await g.bark('Stand back. I’ve been practising.', 3.2); await g.tween(2.4, k => { const nx = x + .95 * k * .7, nz = z - .95 * k * .7; roll(nx - Q.x, nz - Q.z); Q.x = nx; Q.z = nz; Q.moved = Math.hypot(nx - x, nz - z); set(); }); }
    Q.open(g); Q.busy = false; g.pip.sparkle = 3; g.joy = 1; await g.wait(1.0); await g.bark('Look at it go!', 2.8); g.tween(6, k => { trail.reach.value = mix(stop, stop + 44, k * k); }); g.pipAt = free; g.cap = rest ?? cap; await g.wait(1.0); await g.bark('You moved a whole rock. With your face.', 4.2); void told;
  };
  return Q;
}
