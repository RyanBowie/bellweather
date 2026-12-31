import { walkingFlight } from './walk-flight.js';

// Ember with a mind of his own, for when you are walking and he is just being with you.
// He leads, gets distracted, comes back, shows off, and if you look at him long enough he comes and looks at you.
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k;
export function companion(g) {
  const C = { flight: walkingFlight(g), mood: 'lead', since: 0, next: 5, seen: 0, fright: 0, sight: null, greet: -9, done: new Set() }, P = g.pip, S = g.sound; P.joy = 0;
  const chirp = (f, n = 2) => { for (let i = 0; i < n; i++) S.tone(f * (1 + .18 * i), { t: i * .09, d: .11, g: .020, to: f * (1.25 + .2 * i), wet: .5 }); }, go = (m, t) => { C.mood = m; C.since = t; };
  C.startled = p => { const d = Math.hypot(p.x - P.pos.x, p.y - P.pos.y, p.z - P.pos.z); if (d < .75 && g.pipAt === C.at) { C.fright = 1; chirp(1250, 3); P.sparkle = 3; } };
  C.at = (t, dt = g.dt) => {
    const e = g.eye, L = wrap(g.look.x), moving = g.speed > .25, H = g.hero.pos, up = (s, u) => { const q = g.ch.place(s, u); return Math.max(g.ch.roam.ground ? g.ch.roam.ground(q.x, q.z, s, u) : g.ch.floor?.(s, u) || 0, Math.min(g.fy, (g.ch.floor?.(s, u) || 0) + 1.6) - .25); }, here = (f, r, y, look = 'ahead', more = {}) => { const s = Math.min(g.s + Math.cos(L) * f + Math.sin(L) * r, g.ch.end + 3), u = g.u - Math.sin(L) * f + Math.cos(L) * r; return { s, u, y: up(s, u) + y, look, ...more }; };
    const dx = P.pos.x - e.x, dy = P.pos.y - e.y, dz = P.pos.z - e.z, d = Math.hypot(dx, dy, dz) || 1, a = { x: g.aim.x - e.x, y: g.aim.y - e.y, z: g.aim.z - e.z }, facing = (dx * a.x + dy * a.y + dz * a.z) / (d * 4), age = t - C.since; C.fright = Math.max(0, C.fright - dt * 1.4); P.look = null; P.roll = 0; let joy = 0;
    C.seen = facing > .975 && d < 2.8 && !moving ? C.seen + dt : Math.max(0, C.seen - dt * 2);
    if (C.fright > 0) return here(1.5 + C.fright * .5, .5 + .25 * Math.sin(t * 9), .85 + .3 * C.fright, 'cat', { near: 1 });
    // Too far from the gold: he hangs over it, circles, and waits for you.
    if (g.astray > 7 && !g.quest?.busy) { const c = t * 2.4; return { s: g.s + 1.5, u: .45 * Math.sin(c), y: up(g.s + 1.5, 0) + .72 + .08 * Math.sin(t * 3), look: 'cat' }; }
    if (C.mood === 'lead' && !C.flight.blend && !g.ui.rest) {
      if (C.seen > 1.0 && t - C.greet > 16) { go('greet', t); C.greet = t; chirp(980); }
      else if (g.speed > 2.4 && age > 3 && Math.random() < dt * .35) go('loop', t);
      else if (age > C.next) { C.next = 5 + Math.random() * 6; C.since = t; let best = null, bd = 3.4; for (const o of g.ch.roam.sights || []) { const q = Math.hypot(o.x - H.x, o.z - H.z), an = wrap(Math.atan2(-(o.x - H.x), -(o.z - H.z)) - g.ch.place(g.s).a - L); if (q < bd && q > .8 && Math.abs(an) < 1.0 && !C.done.has(o)) { bd = q; best = o; } } if (best) { C.sight = best; C.done.add(best); if (C.done.size > 8) C.done.delete(C.done.values().next().value); go('look', t); } else if (!moving && Math.random() < .5) go('orbit', t); }
    }
    if (C.mood === 'greet') { // nose to nose
      const k = age; P.look = null; joy = k > .9 && k < 2.6 ? 1 : 0; P.roll = .22 * Math.sin(k * 2.2) * Math.min(1, k); if (k > 1.9 && !C.booped) { C.booped = true; S.tone(1320, { d: .10, g: .026, to: 1760, wet: .4 }); P.sparkle = 3; } if (moving || k > 3.4) { C.booped = false; go('lead', t); } P.joy = joy; return here(k > 1.7 && k < 2.05 ? .52 : .74, .02 + .05 * Math.sin(k * 1.7), g.tall - .08 - Math.sin(clamp(g.look.y, -.6, .6)) * .7, 'cat', { near: 1 });
    }
    if (C.mood === 'look') { const o = C.sight, w = age * 1.4, n = g.whereabouts(o.x, o.z), away = Math.hypot(o.x - H.x, o.z - H.z); P.look = { x: o.x, y: o.y ?? H.y + .3, z: o.z }; if (age > 1.2 && !C.hummed) { C.hummed = true; chirp(760, 1); } if (age > 3.4 || away > 4.6) { C.hummed = false; go('lead', t); } P.joy = 0; const c = g.whereabouts(H.x, H.z), bs = c.s - n.s, bu = c.u - n.u, l = Math.hypot(bs, bu) || 1; return { s: n.s + bs / l * .34 + .10 * Math.cos(w), u: n.u + bu / l * .34 + .16 * Math.sin(w), y: (o.y ?? up(n.s, n.u) + .3) + .12 + .05 * Math.sin(t * 2), look: 'point', to: P.look }; }
    if (C.mood === 'loop') { const k = age / 1.15, w = k * 6.283; if (k >= 1) go('lead', t); P.joy = 1; return here(2.1 + .35 * Math.sin(w), .35, .95 - .42 * Math.cos(w), 'ahead', { near: 1 }); }
    if (C.mood === 'orbit') { const w = age * 1.5; if (moving || w > 6.283) go('lead', t); P.joy = 0; return here(Math.cos(w * .5 - .8) * 1.35, Math.sin(w * .5 - .8) * 1.1 + .1, .62 + .12 * Math.sin(w * 2), 'ahead'); }
    // Leading: a dart, a glide, a glance back to see that you're coming.
    const dart = .30 * Math.sin(t * .83) + .22 * Math.sin(t * 1.9 + 1), side = .46 + .30 * Math.sin(t * .47) + .10 * Math.sin(t * 1.3), back = moving && Math.sin(t * .61) > .82; P.joy = back ? .7 : 0; return here((moving ? 1.95 : 1.45) + dart, side, .60 + .09 * Math.sin(t * 1.15) + .05 * Math.sin(t * 2.7), back || !moving && Math.sin(t * .5) > -.2 ? 'cat' : 'ahead');
  };
  return C;
}
