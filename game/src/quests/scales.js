// Ember has shed some of his gold on the way down. Find the pieces and he gets his light back.
import { away, leadTo } from './kit.js';
export function lostScales(E, view, kit, ch, spots) {
  const T = E.kit.textures, all = spots.map((o, i) => ({ ...o, i, got: 0, seen: false })), Q = { all, busy: false, count: 0 };
  const shape = () => { const p = kit.loose(); for (const s of [1, -1]) p.grid(14, 6, (u, v) => { const a = u * 6.2832, r = .072 * v * (1 - .16 * Math.max(0, Math.cos(a))), k = 1 - v * v; return [Math.sin(a) * r * s, Math.cos(a) * r * 1.15, s * .016 * k]; }, 0xffb52e, T.metal, 0, 1, 1); return kit.add(p); };
  for (const o of all) { o.mesh = kit.group(); o.mesh.add(shape()); o.mesh.position.set(o.x, o.y, o.z); }
  Q.take = (g, o) => { if (o.got) return; o.got = g.t || 1; Q.count++; const n = [0, 4, 7, 12, 16, 19][Q.count - 1] ?? 24; g.sound.tone(523 * 2 ** (n / 12), { d: 1.8, g: .040, wet: 1.2 }); g.sound.tone(1046 * 2 ** (n / 12), { t: .06, d: 1.2, g: .016, wet: 1.4 }); g.pip.sparkle = 3; o.from = { x: o.mesh.position.x, y: o.mesh.position.y, z: o.mesh.position.z }; };
  Q.update = (t, dt, fx, g) => { for (const o of all) { const m = o.mesh.position; if (o.got) { const k = Math.min(1, (t - o.got) / .9), e = k * k * (3 - 2 * k), P = g.pip.pos; m.set(o.from.x + (P.x - o.from.x) * e, o.from.y + (P.y - o.from.y) * e + .35 * Math.sin(k * Math.PI), o.from.z + (P.z - o.from.z) * e); const q = 1 - .8 * e; o.mesh.scale.set(q, q, q); o.mesh.visible = k < 1; if (k < 1) fx.dot(m.x, m.y, m.z, .30, 0xffc050, .7, 0); continue; }
      if (o.held) continue; m.y = o.y + .025 * Math.sin(t * 2 + o.i); o.mesh.rotation.set(.25, t * 1.3 + o.i, 0); const f = .7 + .3 * Math.sin(t * 2.6 + o.i * 2); fx.dot(m.x, m.y, m.z, .34, 0xffb040, .34 * f, 0); fx.dot(m.x, m.y, m.z, .09, 0xfff0c0, .8 * Math.pow(Math.max(0, Math.sin(t * 1.3 + o.i)), 8), 0); for (let i = 0; i < 3; i++) { const k = (t * .35 + i / 3 + o.i * .2) % 1; fx.dot(m.x + .08 * Math.sin(i * 4 + t), m.y + k * .45, m.z + .08 * Math.cos(i * 4 + t), .014, 0xffd27a, .8 * (1 - k), 0); }
      if (g.control && Math.hypot(m.x - g.hero.pos.x, m.z - g.hero.pos.z) < .46 && Math.abs(m.y - g.fy) < .55) Q.take(g, o); } };
  // The talk. He leads to whichever is nearest if you haven't found one in a while, and fetches it himself if you don't care to.
  Q.play = async (g, says = []) => {
    Q.busy = true; const base = g.pipAt, light0 = g.pip.light; let last = g.t, n = 0, led = null; g.toys.push(...all.map(o => ({ at: () => o.mesh.position, r: .16, bat: () => { if (!o.held) Q.take(g, o); } }))); g.pip.light = .5;
    const next = () => all.filter(o => !o.got).sort((a, b) => away(g, a.x, a.z) - away(g, b.x, b.z))[0];
    await g.until(() => { if (Q.count > n) { n = Q.count; last = g.t; led = null; g.pipAt = base; g.pip.light = .5 + .5 * n / all.length; const s = says[n - 1]; if (s) g.bark(s, 1.6 + s.length * .06); } const o = next(); if (o && !led && g.t - last > 13) { led = o; g.pipAt = leadTo(g, () => o.mesh.position); if (o.hint) g.bark(o.hint, 1.8 + o.hint.length * .06); } if (o && g.t - last > 42) { o.held?.(g); o.held = null; Q.take(g, o); last = g.t; } return Q.count >= all.length; });
    g.pipAt = base; g.pip.light = Math.max(1, light0); Q.busy = false;
  };
  return Q;
}
