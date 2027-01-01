// "Don't look at the woods. Just look at me." Everything but Ember has gone dark. While you look at him you can walk.
// Look away and the dark comes in, and there are eyes in it.
import { result } from './score.js';
import { gameHud } from './hud.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, smooth = (x, a, b) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// Where he is round you: across (radians, + is right) and up, as the walk goes on. p runs from 0 to 1.
export function wander(p, t) {
  const a = smooth(p, .02, .14), b = smooth(p, .30, .42), c = smooth(p, .84, .97);
  return { across: (mix(.34 * Math.sin(t * .55) * a, .95 * Math.sin(t * .48), b)) * (1 - c), up: (.10 * Math.sin(t * .9) * a + b * .20 * Math.sin(t * .73 + 1)) * (1 - c) };
}
// How well you are looking: 1 when he is in the middle of the picture, 0 when he is off to one side.
export const attention = angle => 1 - smooth(angle, .24, .52);
export const nerve = share => share >= .82 ? 3 : share >= .60 ? 2 : 1;

export function lookAtMe(g, ch, { from, to, floor }) {
  const Q = { busy: true, focus: 1, fear: 0, seen: 0, time: 0, away: 0, hide: 0, hid: 0, side: 1 }, veil = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'dread' })), eyes = []; let beat = 0, ring = 0, moved = 0;
  const at = { across: 0, up: 0 }; const H = gameHud(g, { name: 'Just Look at Me', total: 1, goals: [.6, .82], marks: [.24, .52, .74], me: 'cat', keys: g.touch ? [] : [[['W'], 'Walk'], [['Mouse'], 'Turn towards Ember']] }); H.root.classList.add('gaze'); H.intro('Keep your eyes on Ember. Don’t look at the woods.'); g.follow3({ back: 2.5, up: 1.12, ahead: 2.1, low: .42, fov: 50, side: .38, sec: 2.4 });
  // Left and right turn his head here, for anyone without a mouse. Nothing pulls the view straight again.
  Q.steer = (g, q, dt) => { g.look.x = wrap(g.look.x - q.x * dt * 1.7); q.x = 0; if (q.y < 0) q.y = 0; return true; };
  Q.pip = t => {
    const p = clamp((g.s - from) / (to - from)), w = wander(p, t); let across = w.across, up = w.up;
    if (Q.hide > 0) across = .78 * Q.side;
    // Lost him altogether: he comes round to wherever you are looking, and leads you back.
    if (Q.away > 3.2) { const k = smooth(Q.away, 3.2, 4.6); across = mix(across, clamp(-g.look.x * .8, -1.5, 1.5), k); up *= 1 - k; }
    const e = 1 - Math.exp(-g.dt * (Q.hide > 0 ? 3.6 : 2.4)); at.across += (across - at.across) * e; at.up += (up - at.up) * e;
    const R = g.behind ? 2.1 : 1.5, s = g.s + Math.cos(at.across) * R; return { s: Math.min(s, to + 3.2), u: g.u * .6 + Math.sin(at.across) * R, y: floor(Math.min(g.s, 48)) + (g.behind ? 1.02 : .78) + at.up * 1.3 + .03 * Math.sin(t * 2.1), look: 'cat', near: 2, soft: 0, aside: .55 * Math.sin(t * .42 + .6) };
  };
  // Three times his glow gutters and goes out, and he is somewhere else when it comes back. He taps, so you can find him.
  const blinks = [.24, .52, .74];
  Q.update = (t, dt, fx, g) => {
    if (!Q.busy || !g.control) { if (!g.control) veil.style.opacity = 0; return; }
    const P = g.pip.pos, e = g.eye, a = g.aim, d = Math.hypot(P.x - e.x, P.y - e.y, P.z - e.z) || 1, cos = ((P.x - e.x) * (a.x - e.x) + (P.y - e.y) * (a.y - e.y) + (P.z - e.z) * (a.z - e.z)) / (d * 4), angle = Math.acos(clamp(cos, -1, 1)), see = attention(angle), p = clamp((g.s - from) / (to - from));
    Q.focus += (see - Q.focus) * (1 - Math.exp(-dt * 6)); Q.away = see < .25 ? Q.away + dt : 0; Q.fear = clamp(Q.fear + (see < .5 ? dt * .62 : -dt * 1.7));
    if (p > .03 && p < .97 && Q.hide <= 0) { Q.time += dt; if (see > .5) Q.seen += dt; }
    moved = .40 * (.06 + .94 * Q.focus) * (Q.hide > 0 ? .3 : 1); ch.pace = moved;
    if (Q.hid < blinks.length && p > blinks[Q.hid]) { Q.hid++; Q.side = at.across > 0 ? -1 : 1; Q.hide = 2.5; Q.lit = 0; g.sound.hiss({ d: .5, f: 500, q: .5, g: .05 }); g.sound.tone(300, { d: .6, g: .03, to: 130, wet: 1 }); H.say('Listen...'); ring = t + .75; }
    if (Q.hide > 0) {
      Q.hide -= dt; const out = smooth(Q.hide, 0, .5); g.pip.light = 1.2 * (1 - out) + .03; g.pip.sparkle = 2 * (1 - out); ch.darkTo = 1;
      // Three soft taps, from the side he is on. You can turn to him before there is anything to see.
      if (t > ring) { ring = t + .52; const pan = clamp(Math.sin(at.across + g.look.x) * 1.3, -1, 1); g.sound.tone(1450, { d: .09, g: .05, to: 900, type: 'triangle', wet: .5, pan }); g.sound.tone(720, { d: .5, g: .02, wet: 1, pan }); Q.ping = 1; }
      if (Q.ping > 0) { Q.ping -= dt * 2; fx.dot(P.x, P.y, P.z, .30, 0xffc060, .55 * Math.max(0, Q.ping), 0); }
      if (Q.hide <= 0) { g.sound.tone(660, { d: .7, g: .03, wet: 1 }); g.pip.sparkle = 3; Q.caught = see > .5; H.say(Q.caught ? 'There he is!' : 'Find him!', Q.caught ? 'good' : 'bad'); if (Q.caught) { g.joy = 1; g.sound.tone(990, { t: .1, d: .8, g: .02, wet: 1.2 }); } }
    } else g.pip.light += (1.2 - g.pip.light) * (1 - Math.exp(-dt * 4));
    H.along(p); H.gaze(Q.time ? Q.seen / Q.time : 1, see);
    // The edges close in, and his heart goes quicker.
    veil.style.opacity = (Q.fear * .96).toFixed(3); g.sound.level.wind = .30 + .28 * Q.fear;
    if (Q.fear > .12 && t > beat) { beat = t + mix(1.05, .50, Q.fear); for (const [q, v] of [[0, 1], [.17, .7]]) g.sound.tone(62, { t: q, a: .01, d: .17, g: .16 * Q.fear * v, to: 42, wet: .1 }); }
    // Eyes open wherever you look, as long as it isn't at him. They shut when you look back.
    if (Q.fear > .22 && see < .3 && eyes.length < 9 && Math.random() < dt * (2 + 6 * Q.fear)) { const h = Math.atan2(a.x - e.x, a.z - e.z) + (Math.random() - .5) * 1.5, r = 2.6 + Math.random() * 3.2; eyes.push({ x: e.x + Math.sin(h) * r, y: e.y - .25 + Math.random() * .95, z: e.z + Math.cos(h) * r, k: .7 + Math.random() * .6, open: 0, n: Math.random() * 9, c: Math.random() < .7 ? 0xffc23c : 0x8dffb4 }); g.sound.hiss({ d: .25, f: 3000 + Math.random() * 1500, q: 2, g: .012, wet: 1 }); }
    for (const o of eyes) {
      const shut = see > .45; o.open = clamp(o.open + dt * (shut ? -6 : 2.4)); if (shut && !o.open) o.dead = true; const q = o.open * (Math.sin(t * 1.3 + o.n) > .97 ? .1 : 1); if (q < .02) continue;
      const dx = e.x - o.x, dz = e.z - o.z, l = Math.hypot(dx, dz) || 1, rx = dz / l, rz = -dx / l;
      for (const s of [-1, 1]) { const x = o.x + rx * s * .085 * o.k, z = o.z + rz * s * .085 * o.k; fx.dot(x, o.y, z, .20 * o.k, o.c, .30 * q, 0); for (let i = -4; i <= 4; i++) fx.dot(x + rx * i * .008 * o.k, o.y + .003 * s * i, z + rz * i * .008 * o.k, .052 * o.k * (1 - .15 * Math.abs(i)), o.c, .55 * q, 0); }
    }
    for (let i = eyes.length; i--;) if (eyes[i].dead) eyes.splice(i, 1);
  };
  Q.end = () => {
    Q.busy = false; H.end(); g.unfollow(); veil.remove(); eyes.length = 0; const share = Q.time ? Q.seen / Q.time : 1;
    result(g, 'dark', nerve(share), [[Math.round(share * 100) + '%', 'of the way with your eyes on him']]);
  };
  return Q;
}
