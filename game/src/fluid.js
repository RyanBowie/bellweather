// The sums behind moving water (flow.js puts it in the game). Two things are worked out on one square grid:
// the current, a real fluid that has to go round whatever stands in it, and the waves, which spread, cross and come back off the walls.
// It runs on a thread of its own, so nothing here may touch the page.
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const F32 = new Float32Array(1), U32 = new Uint32Array(F32.buffer);
// Half-size numbers, because every graphics card can blend those.
export const half = x => { F32[0] = x; const q = U32[0], e = q >>> 23 & 255; return e < 113 ? 0 : q >>> 16 & 32768 | e - 112 << 10 | q >>> 13 & 1023; };
export const unhalf = h => { const e = h >> 10 & 31; return e ? (h & 32768 ? -1 : 1) * 2 ** (e - 15) * (1 + (h & 1023) / 1024) : 0; };
export class Fluid {
  constructor({ n = 192, wide = 19.2, pours = [], drive = .5 }) {
    Object.assign(this, { n, wide, d: wide / n, pours, drive, x0: 0, z0: 0, boat: null, rest: 0, late: 0, wetCells: 0, seed: 7 });
    const A = () => new Float32Array(n * n); for (const k of ['u', 'v', 'u2', 'v2', 'bu', 'bv', 'h', 'old', 'foam', 'foam2', 'src', 'curl', 'hull', 'hull2']) this[k] = A(); this.wet = new Uint8Array(n * n); this.out = new Float32Array(n * n * 8); this.bits = new Uint32Array(this.out.buffer);
  }
  rnd() { this.seed = this.seed * 16807 % 2147483647; return this.seed / 2147483647; }
  // The grid has moved by a and b cells. Keep what is still on it, and start the rest from the lie of the land.
  land({ a, b, x0, z0, wet, bu, bv, src, fresh }) {
    const { n } = this, all = fresh || Math.abs(a) >= n || Math.abs(b) >= n; Object.assign(this, { x0, z0, wet, bu, bv, src }); this.wetCells = wet.reduce((q, w) => q + w, 0);
    if (!all) for (const k of ['u', 'v', 'h', 'old', 'foam', 'hull']) { const q = this[k], jump = a + b * n; if (jump > 0) q.copyWithin(0, jump); else if (jump < 0) q.copyWithin(-jump, 0, q.length + jump); }
    for (let j = 0; j < n; j++) for (let i = 0, c = j * n; i < n; i++, c++) if (all || i >= n - a || i < -a || j >= n - b || j < -b) { this.u[c] = bu[c]; this.v[c] = bv[c]; this.h[c] = this.old[c] = this.foam[c] = this.hull[c] = 0; }
  }
  // ---- things that touch it
  // Push the surface: up in the middle and down round the edge, so no water is made or lost.
  poke(x, z, up, r = .4) {
    const { n, d } = this, a = (x - this.x0) / d - .5, b = (z - this.z0) / d - .5, R = Math.max(1.6, r / d); if (a < -R || b < -R || a > n + R || b > n + R) return;
    for (let j = Math.max(2, Math.ceil(b - R)); j <= Math.min(n - 3, b + R); j++) for (let i = Math.max(2, Math.ceil(a - R)); i <= Math.min(n - 3, a + R); i++) { const c = i + j * n, f = ((i - a) ** 2 + (j - b) ** 2) / (R * R); if (f < 1 && this.wet[c]) this.h[c] += up * (1 - f) ** 2 * (1 - 3 * f); }
  }
  // Drag the water along: a paddling foot, a fish, a hand.
  stir(x, z, vx, vz, r = .3, k = .5) {
    const { n, d } = this, a = (x - this.x0) / d - .5, b = (z - this.z0) / d - .5, R = Math.max(1.2, r / d); if (!(a > 2 && b > 2 && a < n - 3 && b < n - 3)) return;
    for (let j = Math.max(1, Math.ceil(b - R)); j <= Math.min(n - 2, b + R); j++) for (let i = Math.max(1, Math.ceil(a - R)); i <= Math.min(n - 2, a + R); i++) { const c = i + j * n, f = 1 - ((i - a) ** 2 + (j - b) ** 2) / (R * R); if (f > 0 && this.wet[c]) { this.u[c] += (vx - this.u[c]) * k * f; this.v[c] += (vz - this.v[c]) * k * f; } }
  }
  // ---- the boat: { x, z, yaw, long, wide } (half lengths) and its speed. It pushes water aside at the bow and lets it back in behind.
  hulls(dt) {
    const { n, d, boat: B, hull, hull2, h, wet } = this; hull2.fill(0); if (B) {
      const s = Math.sin(B.yaw), q = Math.cos(B.yaw), R = B.long + .4, i0 = clamp(Math.floor((B.x - R - this.x0) / d), 1, n - 2), i1 = clamp(Math.ceil((B.x + R - this.x0) / d), 1, n - 2), j0 = clamp(Math.floor((B.z - R - this.z0) / d), 1, n - 2), j1 = clamp(Math.ceil((B.z + R - this.z0) / d), 1, n - 2), fast = Math.min(1, Math.hypot(B.vx, B.vz) / 2.2);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const X = this.x0 + (i + .5) * d - B.x, Z = this.z0 + (j + .5) * d - B.z, l = (X * s + Z * q) / B.long, a = Math.abs(X * q - Z * s); if (l < -1.06 || l > 1.06) continue;
        const beam = B.wide * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(l), 4)), .6), f = clamp((beam - a) / .22 + .5), c = i + j * n; if (f <= 0 || !wet[c]) continue; hull2[c] = f;
      }
      const draft = .045 + .035 * fast; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = i + j * n, was = hull[c], f = hull2[c]; if (was !== f) h[c] -= (f - was) * draft; }
      // A wake is not one swell but a train of crests side by side, so the hull pushes and pulls by turns along its length. Going slowly it only rocks, and sends out rings.
      const v = Math.hypot(B.vx, B.vz), k = clamp((v - 1) / 2.4), side = l => B.wide * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(l), 4)), .6);
      const push = (l, o, up, r) => { for (const g of [-1, 1]) this.poke(B.x + l * B.long * s + g * o * q, B.z + l * B.long * q - g * o * s, up, r); };
      if (k > 0) for (let m = 0; m < 8; m++) { const l = .96 - m * .25; push(l, side(Math.max(-.97, l)) + .10, (m % 2 ? -1 : 1) * .0125 * k * (1 - .07 * m), .30); }
      this.beat = (this.beat || 0) + dt * 6.9; push(.90, side(.90) + .05, .0026 * Math.sin(this.beat), .42); push(-.90, side(.90) + .05, .0022 * Math.sin(this.beat * 1.13 + 1), .42);
    } this.hull = hull2; this.hull2 = hull;
  }
  // ---- waves
  ripple() {
    const { n, h, old, wet } = this, K = .125 * (n / 192) ** 2, E = 12; for (let j = 1; j < n - 1; j++) { const ej = Math.min(j, n - 1 - j); for (let i = 1, c = j * n + 1; i < n - 1; i++, c++) {
      if (!wet[c]) continue; const a = h[c], l = (wet[c - 1] ? h[c - 1] - a : 0) + (wet[c + 1] ? h[c + 1] - a : 0) + (wet[c - n] ? h[c - n] - a : 0) + (wet[c + n] ? h[c + n] - a : 0), e = Math.min(ej, i, n - 1 - i), k = e < E ? .90 + .094 * e / E : .9945; let w = a + (a - old[c]) * k + K * l - .0011 * a; old[c] = w > .14 ? .14 : w < -.14 ? -.14 : w;
    } } this.h = old; this.old = h; if (this.odd = !this.odd) return;
    // Anything finer than the grid can carry is only noise. Rub it smooth.
    const q = this.h, o = this.old; for (let j = 1; j < n - 1; j++) for (let i = 1, c = j * n + 1; i < n - 1; i++, c++) if (wet[c] && wet[c - 1] && wet[c + 1] && wet[c - n] && wet[c + n]) { q[c] += .035 * (q[c - 1] + q[c + 1] + q[c - n] + q[c + n] - 4 * q[c]); o[c] += .035 * (o[c - 1] + o[c + 1] + o[c - n] + o[c + n] - 4 * o[c]); }
  }
  // ---- the current
  stream(dt) {
    const { n, d, wet, src, bu, bv, boat: B, hull } = this; let { u, v } = this; const k = 1 - Math.exp(-dt * this.drive);
    for (let j = 1; j < n - 1; j++) for (let i = 1, c = j * n + 1; i < n - 1; i++, c++) { if (!wet[c]) { u[c] = v[c] = 0; continue; } if (!wet[c - 1]) u[c] = 0; else u[c] += (bu[c] - u[c]) * k; if (!wet[c - n]) v[c] = 0; else v[c] += (bv[c] - v[c]) * k; }
    if (B) { const g = .34; for (let c = n; c < n * n - n; c++) { const f = hull[c]; if (f > 0) { u[c] += (B.vx * .8 - u[c]) * g * f; v[c] += (B.vz * .8 - v[c]) * g * f; } } }
    // Swirls are kept turning: a grid this coarse would otherwise rub them out.
    const w = this.curl; for (let j = 1; j < n - 1; j++) for (let i = 1, c = j * n + 1; i < n - 1; i++, c++) w[c] = wet[c] && wet[c - 1] && wet[c - n] && wet[c + 1] && wet[c + n] ? ((v[c + 1] - v[c - 1]) - (u[c + n] - u[c - n])) / (2 * d) : 0;
    for (let j = 2; j < n - 2; j++) for (let i = 2, c = j * n + 2; i < n - 2; i++, c++) { const q = w[c]; if (q > -.05 && q < .05) continue; const gx = Math.abs(w[c + 1]) - Math.abs(w[c - 1]), gz = Math.abs(w[c + n]) - Math.abs(w[c - n]), l = Math.sqrt(gx * gx + gz * gz) + 1e-4, f = .55 * d * dt * clamp(q, -6, 6) / l; u[c] += gz * f; v[c] -= gx * f; }
    // No water piles up and none goes missing: what comes into a cell has to leave it.
    for (let it = 0; it < 9; it++) { const from = it & 1 ? n - 2 : 1, step = it & 1 ? -1 : 1; for (let m = 1, j = from; m < n - 1; m++, j += step) for (let i = 1, c = j * n + 1; i < n - 1; i++, c++) { if (!wet[c]) continue; const a = wet[c - 1], b = wet[c + 1], e = wet[c - n], f = wet[c + n], s = a + b + e + f; if (!s) continue; const p = (src[c] * d - (u[c + 1] - u[c] + v[c + n] - v[c])) / s * 1.72; if (a) u[c] -= p; if (b) u[c + 1] += p; if (e) v[c] -= p; if (f) v[c + n] += p; } }
    // Everything is carried along by it: itself, and the foam.
    const { u2, v2, foam, foam2 } = this, T = dt / d, top = n - 1.002, fade = Math.exp(-dt * .60);
    const at = (q, x, z) => { x = x < 0 ? 0 : x > top ? top : x; z = z < 0 ? 0 : z > top ? top : z; const i = x | 0, j = z | 0, a = x - i, b = z - j, c = i + j * n; return (q[c] * (1 - a) + q[c + 1] * a) * (1 - b) + (q[c + n] * (1 - a) + q[c + n + 1] * a) * b; };
    u2.set(u); v2.set(v); for (let j = 1; j < n - 1; j++) for (let i = 1, c = j * n + 1; i < n - 1; i++, c++) { if (!wet[c]) { foam2[c] = 0; continue; }
      const U = u[c], V = v[c], V4 = (V + v[c - 1] + v[c + n] + v[c + n - 1]) * .25, U4 = (U + u[c + 1] + u[c - n] + u[c - n + 1]) * .25; if (wet[c - 1]) u2[c] = at(u, i - U * T, j - V4 * T); if (wet[c - n]) v2[c] = at(v, i - U4 * T, j - V * T); foam2[c] = at(foam, i - (U + u[c + 1]) * .5 * T, j - (V + v[c + n]) * .5 * T) * fade; }
    this.u = u2; this.u2 = u; this.v = v2; this.v2 = v; this.foam = foam2; this.foam2 = foam;
  }
  // ---- once a frame
  step(dt) {
    if (!this.wetCells) return false; dt = Math.min(dt, .05); this.rest += dt; this.late += dt; let went = false; const { n, d } = this;
    if (this.late >= 1 / 31) { const t = Math.min(.05, this.late); this.late = 0; this.stream(t); went = true;
      const { h, foam, wet, hull, boat: B } = this, fast = B ? Math.min(1, Math.hypot(B.vx, B.vz) / 3) : 0;
      for (let j = 1; j < n - 1; j++) for (let i = 1, c = j * n + 1; i < n - 1; i++, c++) { if (!wet[c]) continue; const gx = h[c + 1] - h[c - 1], gz = h[c + n] - h[c - n], s = (gx * gx + gz * gz) / (4 * d * d); let f = foam[c]; if (s > .045) f += Math.min(.5, s - .045) * 9 * t; const q = hull[c]; if (q > .05 && q < .95) f += fast * t * 1.5; foam[c] = f > 1 ? 1 : f; } }
    while (this.rest >= 1 / 60) { this.rest -= 1 / 60; this.hulls(1 / 60); for (const g of this.pours) if (g.flow > 0) for (let i = 0; i < 2; i++) { const a = this.rnd() * 6.283, e = Math.sqrt(this.rnd()) * g.r * .75; this.poke(g.x + Math.cos(a) * e, g.z + Math.sin(a) * e, (this.rnd() - .5) * .062 * (g.power ?? 1), .22 + .16 * this.rnd()); } this.ripple(); went = true; }
    if (went) for (const g of this.pours) if (g.flow > 0) { const a = (g.x - this.x0) / d, b = (g.z - this.z0) / d, R = g.r * .8 / d; for (let j = Math.max(1, Math.ceil(b - R)); j <= Math.min(n - 2, b + R); j++) for (let i = Math.max(1, Math.ceil(a - R)); i <= Math.min(n - 2, a + R); i++) { const c = i + j * n, e = 1 - ((i - a) ** 2 + (j - b) ** 2) / (R * R); if (e > 0 && this.wet[c]) this.foam[c] = Math.min(1, this.foam[c] + e * dt * 5 * (g.power ?? 1)); } }
    if (went) this.write(); return went;
  }
  // For the shader: height, slope and foam, then the current and how troubled it is. Water slides down a little where it runs fast.
  write() {
    const { n, d, h, u, v, foam, wet, curl, out, hull } = this, far = n * n * 4, S = 1 / (2 * d), head = c => { const a = u[c], b = v[c], q = a * a + b * b; return h[c] - .016 * q / (.14 + q); };
    for (let j = 1; j < n - 1; j++) for (let i = 1, c = j * n + 1; i < n - 1; i++, c++) { const o = c * 4, H = head(c); if (!wet[c]) { out[o] = out[o + 1] = out[o + 2] = out[o + 3] = 0; out[far + o] = out[far + o + 1] = 0; out[far + o + 2] = 0; out[far + o + 3] = 0; continue; }
      const l = wet[c - 1] ? head(c - 1) : H, r = wet[c + 1] ? head(c + 1) : H, a = wet[c - n] ? head(c - n) : H, b = wet[c + n] ? head(c + n) : H, w = curl[c]; out[o] = h[c]; out[o + 1] = (r - l) * S; out[o + 2] = (b - a) * S; out[o + 3] = foam[c] * (1 - hull[c]); out[far + o] = (u[c] + u[c + 1]) * .5; out[far + o + 1] = (v[c] + v[c + n]) * .5; out[far + o + 2] = Math.min(1, Math.abs(w) * .22); out[far + o + 3] = clamp(w * .2, -1, 1) || .0001; }
  }
  // Into a buffer for the graphics card.
  pack(into) { const b = this.bits; for (let i = 0; i < b.length; i++) { const q = b[i], e = q >>> 23 & 255; into[i] = e < 113 ? 0 : q >>> 16 & 32768 | e - 112 << 10 | q >>> 13 & 1023; } return into; }
}
