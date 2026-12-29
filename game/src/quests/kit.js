// Small things every objective needs: being led somewhere, being near something, and never being stuck.
export const away = (g, x, z) => Math.hypot(x - g.hero.pos.x, z - g.hero.pos.z);
// Ember swims ahead towards a point, stops beside it, and looks at it.
export function leadTo(g, find, { hover = .55, stop = 1.7 } = {}) {
  return t => { const o = find(), H = g.hero.pos, d = Math.hypot(o.x - H.x, o.z - H.z) || 1, k = Math.min(d - .15, d < stop + .4 ? d : stop), n = g.whereabouts(H.x + (o.x - H.x) / d * k, H.z + (o.z - H.z) / d * k), close = d < stop + .4, y = close ? Math.max(o.y ?? 0, g.fy) + hover : g.fy + .66; return { s: n.s, u: n.u + (close ? .12 * Math.sin(t * 1.4) : 0), y: y + .05 * Math.sin(t * 2.2), look: 'point', to: close ? o : { x: o.x, z: o.z } }; };
}
// Wait for something, but not for ever.
export const patiently = (g, sec, f) => { const t0 = g.t; return g.until(() => f() || g.t - t0 > sec).then(() => !!f()); };
