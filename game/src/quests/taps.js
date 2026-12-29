// Somebody is tapping. Three at a time, from somewhere. Go and find out where.
import { away, patiently } from './kit.js';
export function followTaps(spots) {
  const Q = { i: 0, spots, busy: false, rings: [] };
  Q.goal = () => spots[Q.i];
  Q.knock = g => { const o = spots[Q.i]; if (!o) return; const d = away(g, o.x, o.z), v = Math.max(.12, Math.min(.85, 1.25 / (1 + d * .42))); for (let i = 0; i < 3; i++) g.wait(i * .44).then(() => { if (Q.busy) { g.sound.tap(0, v); Q.rings.push({ x: o.x, y: o.y, z: o.z, t: g.t }); o.shake = 1; } }); };
  Q.update = (t, dt, fx, g) => {
    for (const o of spots) o.shake = Math.max(0, (o.shake || 0) - dt * 4); const c = g.cam.matrixWorld.elements; Q.rings = Q.rings.filter(r => t - r.t < 1.2);
    for (const r of Q.rings) { const k = (t - r.t) / 1.2, R = .10 + .62 * Math.sqrt(k); for (let i = 0; i < 22; i++) { const a = i / 22 * 6.2832, x = Math.cos(a) * R, y = Math.sin(a) * R; fx.dot(r.x + c[0] * x + c[4] * y, r.y + c[1] * x + c[5] * y, r.z + c[2] * x + c[6] * y, .020 + .012 * (1 - k), 0xffd890, 1.1 * (1 - k) * (1 - k), 0); } }
  };
  Q.play = async (g, says = []) => {
    Q.busy = true; g.toys.push(...spots.map((o, i) => ({ at: () => o, r: .35, bat: () => { if (i === Q.i && Q.busy) o.hit = true; else o.bat?.(g); } })));
    let next = g.t; const beat = g.until(() => { if (g.t > next) { next = g.t + 4.4; Q.knock(g); } return !Q.busy; });
    for (Q.i = 0; Q.i < spots.length; Q.i++) { const o = spots[Q.i]; next = g.t + .6; g.cap = Math.max(g.cap, o.cap ?? g.cap); await patiently(g, o.sec || 40, () => o.hit || away(g, o.x, o.z) < (o.near || 1.0)); await g.wait(.5); await o.open?.(g); if (says[Q.i]) await g.bark(says[Q.i], 3); }
    Q.busy = false; await beat;
  };
  return Q;
}
