// The storm, before he falls. It comes in gusts, and you can hear each one on its way. Get down low in front of Ember
// and the wind goes over the pair of you. Stay standing and it takes your feet, and carries him out to the end of the ribbon.
import { tally, result } from './score.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), smooth = (x, a, b) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const GUSTS = [16.9, 19.6, 22.9, 25.2, 27.5];
const WARN = 1.9, BLOW = 2.3;

// How a gust went: the share of it he was sheltered for.
export const held = share => share > .72;
export const shelter = kept => kept === GUSTS.length ? 3 : kept >= 3 ? 2 : 1;

export function intoTheWind(g, ch) {
  const Q = { busy: false, on: false, getDown: false, i: 0, kept: 0, force: 0, tuck: 0, lost: 0, glow: 0, phase: 'calm' }; let at = 0, safe = 0, howl = 0;
  const squall = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'squall' })); squall.innerHTML = '<i></i><i></i><i></i>';
  const low = () => !g.control || (g.crouch || 0) > .45;
  Q.start = () => { Q.on = true; Q.hud = tally(g, 'Keep the wind off him', GUSTS.length); Q.hud.hush(true); };
  // Where he goes while it lasts: in under her chin, or away down the wind.
  Q.pip = base => { const k = Math.max(Q.tuck, Q.lost); if (k < .02) return base; const t = g.t, y = ch.floor(g.s, g.u), side = { s: g.s + .86, u: g.u + .24, y: y + .27 + .012 * Math.sin(t * 23), look: 'ahead' }, gone = { s: g.s - .5 + .25 * Math.sin(t * 9), u: g.u - 1.75 + .2 * Math.sin(t * 7), y: y + 1.0 + .22 * Math.sin(t * 11), look: 'cat' }, to = Q.lost > Q.tuck ? gone : side, m = (a, b) => a + (b - a) * k; return { ...base, s: m(base.s, to.s), u: m(base.u, to.u), y: m(base.y, to.y), look: to.look, near: 2, soft: 0, still: false }; };
  Q.update = (t, dt, fx) => {
    if (!Q.on) return; Q.hud.update();
    const ease = (a, b, r) => a + (b - a) * (1 - Math.exp(-dt * r)), busy = Q.phase !== 'calm';
    Q.force = ease(Q.force, Q.phase === 'blow' ? 1 : Q.phase === 'warn' ? .22 : 0, Q.phase === 'blow' ? 5 : 2); ch.gust = .05 * Q.force; ch.blast = Q.force; squall.style.opacity = (Q.force * (low() ? .62 : 1)).toFixed(3); squall.hidden = Q.force < .01;
    const sheltered = busy && low(); Q.tuck = ease(Q.tuck, sheltered ? 1 : 0, 7); Q.lost = ease(Q.lost, Q.phase === 'blow' && !low() ? 1 : 0, Q.phase === 'blow' ? 3.2 : 2); Q.glow = ease(Q.glow, sheltered ? .30 : Q.lost > .4 ? -.22 : 0, 2.5); Q.getDown = busy;
    if (Q.phase === 'calm') {
      if (Q.i < GUSTS.length && g.control && g.s > GUSTS[Q.i]) { Q.phase = 'warn'; at = t; safe = 0; Q.hud.hush(false); Q.hud.count(Q.kept); Q.hud.note(g.touch ? 'A gust! Let go and get down' : g.padConnected ? 'A gust! Hold B to get down' : 'A gust! Hold C to get down', WARN + BLOW); g.sound.tone(210, { a: 1.5, d: .8, g: .05, to: 520, wet: 1.4, pan: .5 }); g.sound.hiss({ d: 2.4, f: 900, q: 1.6, g: .05, wet: .6 }); }
      return;
    }
    g.sound.level.wind = Math.max(g.sound.level.wind, .4 + .5 * Q.force);
    for (let i = 0; i < (Q.phase === 'blow' ? 9 : 4); i++) { const e = g.eye, k = Math.random(), x = e.x + (Math.random() - .35) * 6, z = e.z - 1 - Math.random() * 6, y = ch.floor(g.s, 0) + .05 + k * k * (Q.phase === 'blow' ? 1.9 : .5); for (let j = 0; j < 7; j++) fx.dot(x - j * .07, y - j * .004, z + j * .035, .028, 0xf4f8ff, .55 * (1 - j / 7), 0); }
    if (Q.phase === 'warn') { if (t - at > WARN) { Q.phase = 'blow'; at = t; g.sound.hiss({ d: BLOW, f: 480, q: .5, g: .20, wet: .5 }); g.sound.hiss({ t: .2, d: BLOW * .8, f: 1300, q: .7, g: .05, wet: .6 }); g.sound.tone(95, { a: .2, d: BLOW, g: .09, to: 60 }); } return; }
    if (low()) { safe += dt; if (g.vel) { g.vel.x *= Math.exp(-dt * 5); g.vel.z *= Math.exp(-dt * 5); } }
    else { const f = 5.2 * Q.force * dt; if (g.vel && g.control) { g.vel.x -= f * 1.4; g.vel.z += f * 2.1; } g.shiver = .012 * Math.sin(t * 31) * Q.force; if (t > howl) { howl = t + .5; g.sound.step_(1.2); g.kick(g.hero.pos, 6); } }
    if (t - at > BLOW) {
      Q.phase = 'calm'; Q.i++; g.shiver = 0; const ok = held(safe / BLOW);
      if (ok) { Q.kept++; g.pip.sparkle = 2.5; g.sound.tone(587, { d: 1.2, g: .03, wet: 1.2 }); g.sound.tone(880, { t: .1, d: 1, g: .018, wet: 1.4 }); } else g.sound.tone(330, { d: .8, g: .02, to: 262, wet: 1 });
      Q.hud.count(Q.kept); Q.hud.note(ok ? 'He’s all right' : 'It got to him', 1.8); const n = Q.i; g.wait(2.4).then(() => { if (Q.on && Q.i === n && Q.phase === 'calm') Q.hud.hush(true); });
    }
  };
  // Nothing is scored on a gust that never had time to come.
  Q.end = () => { if (!Q.on) return; Q.on = false; Q.phase = 'calm'; Q.getDown = false; ch.gust = ch.blast = 0; squall.remove(); g.shiver = 0; Q.hud.end(); result(g, 'wind', shelter(Q.kept), 'Kept him safe through ' + Q.kept + ' of ' + GUSTS.length + ' gusts'); };
  return Q;
}

// Little piles of stones up the last ridge, for whoever comes next. Pat one, and Ember leaves a light in it.
export function cairnLights(E, kit, list, { place, height }) {
  const Q = { lit: 0, on: false, all: list.map(([s, u, k], i) => { const p = place(s, u); const q = place(s, u + .50), y = height(q.x, q.z), root = kit.group(), R = 0xb8342a, W = 0x4a2f28, T = E.kit.textures, body = kit.loose();
    // A little paper lantern on a stick, leaning against the stones.
    body.rod([0, -.12, 0], [.01, .46, 0], .014, W, T.wood, .012, 8); body.rod([.01, .45, 0], [.13, .47, 0], .010, W, T.wood, .009, 7); body.rod([.13, .47, 0], [.13, .41, 0], .003, W, 0, .003, 5); for (const h of [.175, .400]) body.post(.13, h, 0, .052, .018, R, T.lacquer, .052, 14); body.ball(.01, .475, 0, .028, .020, .028, 0xf4f8ff, 0, 10, 6);
    const paper = on => { const p = kit.loose(); p.lathe(.13, .185, 0, [[0, .050], [.03, .082], [.10, .098], [.17, .082], [.205, .050]], on ? 0xffcf86 : 0xcfc6b4, on ? 0 : T.silk, 20, on ? 1.9 : undefined); return kit.add(p); };
    root.add(kit.add(body)); const dark = paper(false), on = paper(true); on.visible = false; root.add(dark); root.add(on); root.position.set(q.x, y, q.z); root.rotation.y = i * 1.3 % 1.2 - .6; root.scale.setScalar(1.15); return { s, i, root, dark, on, x: q.x + .10, z: q.z, y: y + .33, lit: 0 }; }) };
  Q.start = g => { Q.on = true; g.toys.push(...Q.all.map(o => ({ at: () => o, r: .55, bat: () => Q.light(g, o) }))); };
  Q.light = (g, o) => {
    if (o.lit || !Q.on) return; o.lit = g.t; Q.lit++; if (!Q.hud) Q.hud = tally(g, 'Lights up the ridge', Q.all.length); Q.hud.hush(false); Q.hud.count(Q.lit); const n = Q.lit; g.wait(3).then(() => { if (Q.lit === n) Q.hud.hush(true); });
    o.from = { x: g.pip.pos.x, y: g.pip.pos.y, z: g.pip.pos.z }; const hz = 392 * 2 ** ([0, 4, 7, 12, 14, 16, 19][Math.min(6, Q.lit - 1)] / 12); g.sound.tone(hz, { t: .35, d: 2.4, g: .030, wet: 1.8 }); g.sound.tone(hz * 1.5, { t: .42, d: 1.8, g: .012, wet: 2 }); g.pip.sparkle = 1.6;
  };
  Q.update = (t, dt, fx, g) => {
    if (!Q.on) return; for (const o of Q.all) {
      if (o.lit) { const k = (t - o.lit) / .6; if (k < 1) { const e = k * k * (3 - 2 * k); for (let i = 0; i < 5; i++) { const q = Math.max(0, e - i * .05); fx.dot(o.from.x + (o.x - o.from.x) * q, o.from.y + (o.y - o.from.y) * q + .3 * Math.sin(q * Math.PI), o.from.z + (o.z - o.from.z) * q, .07 - .01 * i, 0xffe0a0, 1 - .17 * i, 0); } continue; } if (o.dark.visible) { o.dark.visible = false; o.on.visible = true; } const f = .88 + .12 * Math.sin(t * 7 + o.i * 3), pop = Math.max(0, 1 - (k - 1) * .7); fx.dot(o.x, o.y, o.z, .13, 0xfff0c0, 1.2 * f, 0); fx.dot(o.x, o.y, o.z, .55 + .6 * pop, 0xffb050, .50 * f + .4 * pop, 0); fx.dot(o.x, o.y, o.z, 2.0, 0xff9838, .16 * f, 0); continue; }
      // The next one asks for it, very quietly.
      const d = Math.hypot(o.x - g.hero.pos.x, o.z - g.hero.pos.z); if (d < 5 && g.control) { const w = (.5 + .5 * Math.sin(t * 2.4)) * smooth(5 - d, 0, 2); fx.dot(o.x, o.y, o.z, .34, 0xffb050, .22 * w, 0); for (let i = 0; i < 4; i++) { const k = (t * .4 + i / 4) % 1; fx.dot(o.x + .09 * Math.sin(i * 4 + t), o.y + k * .4, o.z + .09 * Math.cos(i * 4 + t), .018, 0xffe0a0, w * Math.sin(Math.PI * k), 0); } }
    }
  };
  Q.end = () => { Q.hud?.end(); };
  return Q;
}
