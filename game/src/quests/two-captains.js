// Two captains and a long boat, seen from behind. The skyfish left some of their gold on the water: take the bow through
// it, keep off the rocks, get down when something comes over, and when Ember is full of light he can pull.
import { star } from './scales.js';
import { result } from './score.js';
import { gameHud } from './hud.js';
import { playShot } from './play.js';
import { makeRaft } from './lilies.js';
import { clamp, smooth, SET_OFF, LAMPS, REST, AGAIN, QUIET, FINISH, drifting, LONG, CRUISE, QUICK, GENTLE, HAZARDS, GATES, DUCKS, LIGHTS, TOTAL, REACH, line, boat, middle, swing, helm, collide, clearHits, crossing } from './course.js';
export { crossing, LIGHTS };
export const BOUGHS = DUCKS.filter(d => d.kind === 'willow').map(d => d.z);
const SEAT = -1.75, FULL = 9, SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26];

// One long limb from the bank, bending down over the boat's way.
const arm = (n, u) => { const side = n % 2 ? -1 : 1; return [side * (7.0 - 9.0 * u), 2.05 - 1.05 * u * u + .30 * Math.sin(u * 3), .25 * Math.sin(u * 5)]; };
export function willowLeaves(loose) {
  const rnd = (() => { let x = 7321; return () => (x = (x * 16807) % 2147483647) / 2147483647; })();
  BOUGHS.forEach((z, n) => {
    for (let i = 0; i < 74; i++) {
      const u = .12 + .88 * (i + rnd()) / 74, a = arm(n, u), over = Math.abs(a[0]) < 1.5, low = over ? -.02 + .20 * rnd() : -.3 + .5 * rnd(), dz = (rnd() - .5) * .9, N = Math.floor((a[1] - low) / .075), q = rnd() * 6.28;
      for (let k = 0; k < N; k++) loose.push([a[0] + .05 * Math.sin(k * .37 + i), a[1] - k * .075, z + a[2] + dz * Math.min(1, k / 4) + .05 * Math.cos(k * .31 + i), q + k * 2.4, .088 * (1 - .35 * k / N), .78 - .5 * k / N, 5]);
    }
  });
}

export function twoCaptains(E, view, kit, see, water) {
  const make = star(E, view), pool = Array.from({ length: 16 }, () => { const m = make(); m.layers.enable(5); m.visible = false; return m; });
  const Q = { on: false, mode: 'still', got: 0, bumps: 0, run: 0, ducked: 0, lit: 0, power: 0, b: boat(), all: [], duck: 0, lean: 0 }, held = new Set(); let drag = 0, play = null, H = null, cam = null, called = null;
  const boughs = BOUGHS.map((z, n) => {
    const p = kit.loose(); for (let i = 0; i < 3; i++) p.path(30, u => { const a = arm(n, u), k = .05 * i; return [a[0], a[1] - k * u * 3, a[2] + (i - 1) * .22 * u]; }, .05 - .012 * i, 0x6a5340, E.kit.textures.bark, 7);
    const root = kit.group(); root.add(see(kit.add(p))); root.position.set(0, 0, z); return root;
  });
  // Paper lamps that have gone out, all across the water. The boat only has to touch them.
  const spots = []; for (let i = 0; i < 16; i++) { const z = LAMPS[0] - 2.5 - i * .98; spots.push([1.75 * Math.sin(i * .92) + (i % 2 ? .35 : -.35), z]); }
  const raft = Q.raft = makeRaft(E, view, kit, see, { z: LAMPS[0], kind: 'lamps', water, seed: 1, spots });
  Q.show = on => { for (const b of boughs) b.visible = on; for (const o of raft.bits) o.g.visible = on; if (!on) for (const m of pool) m.visible = false; };
  Q.start = () => { clearHits(); Object.assign(Q, { on: true, mode: 'sail', got: 0, bumps: 0, run: 0, ducked: 0, lit: 0, power: 0, said: 0, ring: 0, b: boat(SET_OFF), all: LIGHTS.map(l => ({ ...l })), ducks: DUCKS.map(d => ({ ...d })), gates: GATES.map(d => ({ ...d })) }); };

  const tone = (g, hz, o) => g.sound.tone(hz, o);
  const dash = g => { if (Q.power < 1 || Q.b.dash > 0 || Q.mode !== 'sail' || Q.b.knock > 0) return; Q.b.dash = 2.1; Q.pulling = true; g.pip.sparkle = 5; g.joy = 1; H.say('Go, Ember!', 'good'); g.sound.whoosh(.09, .5); for (let i = 0; i < 5; i++) tone(g, 440 * 2 ** (SCALE[i] / 12), { t: i * .06, d: .9, g: .022, wet: 1.3 }); };
  const take = (g, o, bow) => {
    o.got = g.t; Q.got++; Q.run++; const hz = 440 * 2 ** (SCALE[Math.min(11, (Q.run - 1) % 12)] / 12); tone(g, hz, { d: 1.3, g: .028, wet: 1.3 }); tone(g, hz * 1.5, { t: .07, d: 1, g: .011, wet: 1.5 }); if (o.brave) tone(g, hz * 2, { t: .14, d: 1.1, g: .018, wet: 1.6 });
    g.pip.sparkle = o.brave ? 4 : 2.6; g.ch.water.ring(o.x, o.z, 1.3, .014); H.fly({ x: o.x, y: water + 1, z: o.z }, o.brave); const n = Q.got; g.wait(.5).then(() => H?.count(Math.max(n, 0))); H.streak(Q.run); if (o.brave) H.say('Close!', 'good'); Q.spark = { x: bow.x, z: bow.z, t: g.t };
    if (Q.b.dash <= 0) Q.power = Math.min(1, Q.power + (o.brave ? 2 : 1) / FULL);
  };
  const lose = () => { Q.run = 0; H?.streak(0); };
  Q.bump = (g, o, s) => {
    Q.bumps++; lose(); g.ch.jar = 1; H.say('Bump!', 'bad'); tone(g, 96, { d: .3, g: .10, to: 62, wet: .3 }); g.sound.hiss({ d: .2, f: 420, q: .6, g: .07 }); g.ch.water.ring(o.x + s * o.r, o.z, 1.3, .014); if (cam) cam.shake = g.prefs.calm ? 0 : .09; for (const k of [-1, 1]) g.ch.burst(o.x + s * o.r * 1.1, o.z + k * .2, 9, .6); Q.bumped?.(o);
  };

  // One stretch of it, until the boat gets to `to`.
  Q.sail = async (g, { to, mode = 'sail', intro }) => {
    Q.mode = mode; const from = Q.b.z; held.clear(); drag = 0;
    if (!play) {
      cam = { x: middle(Q.b), y: 1.25, fov: 54, shake: 0, lx: 0 }; const before = g.cam.position.clone(), turn = g.cam.quaternion.clone(), fov = g.cam.fov;
      const steer = { ArrowLeft: 1, KeyA: 1, ArrowRight: 1, KeyD: 1, ArrowDown: 1, KeyS: 1, KeyC: 1, B: 1 };
      play = playShot(g, () => shot(g), (code, down) => { if (down) held.add(code); else held.delete(code); if (down && !steer[code]) dash(g); }, ['KeyS', 'KeyW', 'KeyC'], () => held.clear());
      play.panel.className = 'sailing'; g.activity.course = { vy: 0 }; g.activity.update = () => {}; if (intro === undefined) g.glide = { p: before, q: turn, fov, t: g.t, sec: 1.9, out: true };
      g.pipAt = t => lead(g, t); if (g.touch) touch(g);
      if (!H) { H = Q.hud = gameHud(g, { name: 'Two Captains', total: TOTAL, goals: [Math.ceil(TOTAL * .55), Math.ceil(TOTAL * .85)], marks: [.01, LAMPS[0], GATES[0].z, -207 - QUIET].map(z => z < 0 ? (SET_OFF - z) / (SET_OFF - FINISH) : z), power: { key: g.padConnected ? 'A' : 'Space', name: 'Go, Ember!' }, keys: g.padConnected ? [[['◄', '►'], 'Lean'], [['B'], 'Get down'], [['A'], 'Ember pulls']] : [[['A', 'D'], 'Lean'], [['S'], 'Get down'], [['Space'], 'Ember pulls']] }); if (intro) g.wait(.7).then(() => H?.intro(intro)); }
      else H.hush(false);
    }
    void from; await g.until(() => Q.b.z <= to);
  };
  // Back behind her eyes, gently.
  Q.rest = g => { Q.mode = 'rest'; if (!play) return; H.hush(true); H.cue(null); const p = g.cam.position.clone(), q = g.cam.quaternion.clone(), fov = g.cam.fov; play.end(); play = null; g.quiet_ = false; g.glide = { p, q, fov, t: g.t, sec: 2.2 }; };
  Q.finish = g => { if (!Q.on) return; Q.on = false; H.end(); H = Q.hud = null; const d = Q.ducks.length; result(g, 'boat', crossing(Q.got, Q.bumps), [[Q.got + ' / ' + TOTAL, 'lights'], [Q.gates.filter(o => o.lit).length + ' / ' + Q.gates.length, 'gates lit'], [Q.ducked + ' / ' + d, 'ducked'], [Q.bumps, Q.bumps === 1 ? 'bump' : 'bumps']]); };
  // Home stretch: she slows right down among the lotus while the stars come up.
  Q.home = (g, sec = 5.2) => { Q.mode = 'home'; Q.b.dash = 0; Q.b.v = Math.min(Q.b.v, 3.4); g.joy = 1; g.sound.sparkle(); return g.wait(sec); };
  Q.end = () => { if (play) { play.end(); play = null; } Q.mode = 'still'; };

  // Ember leads. He flies the way a good captain would go, and when he is pulling he goes well out in front.
  function lead(g, t) {
    const b = Q.b, pull = b.dash > 0, tip = b.z - LONG, out = Q.mode === 'lamps' ? 2.7 : pull ? 5.4 : 2.5, z = b.z - out - b.v * .36, x = Q.mode === 'lamps' ? 1.2 * Math.sin(t * .9) : line(z) * .9 + .16 * Math.sin(t * 2.1), d = Q.duck_ ? -.35 : 0;
    return { ...g.ch.spot(x, z), y: water + 1.98 + d + .12 * Math.sin(t * 2.6), look: 'ahead', near: 2, soft: 0, spin: !pull && Q.run && Q.run % 10 === 0 ? g.joy : 0 };
  }
  function shot(g) {
    const b = Q.b, tall = g.cam.aspect < .85, back = tall ? 3.4 : 2.05, P = (x, y, z) => { const q = g.ch.spot(x, z); return [q.s, q.u, y]; };
    return { eye: P(cam.x, cam.y + cam.shake, b.z + back), look: P(cam.lx, -.62 + (cam.y - 1.25) * .5, b.z - 6.2), fov: cam.fov + (tall ? 8 : 0), focus: 7, aperture: .22, tracking: true };
  }
  function touch(g) {
    const P = play.panel; P.style.pointerEvents = 'auto'; let id = null, x0 = 0; P.onpointerdown = e => { if (e.target !== P) return; id = e.pointerId; x0 = e.clientX; P.setPointerCapture(id); }; P.onpointermove = e => { if (e.pointerId === id) drag = clamp((e.clientX - x0) / Math.min(110, innerWidth * .2), -1, 1); }; P.onpointerup = P.onpointercancel = e => { if (e.pointerId === id) { id = null; drag = 0; } };
    const box = document.createElement('div'); box.className = 'g-touch game-font'; box.innerHTML = '<button>Ember</button><button>Down</button>'; const [go, down] = box.children; go.onpointerdown = () => dash(g); down.onpointerdown = e => { down.setPointerCapture(e.pointerId); held.add('KeyS'); }; down.onpointerup = down.onpointercancel = () => held.delete('KeyS'); P.append(box); Q.go = go;
  }

  // The helm. Called by the chapter before anything is drawn; it says how far the boat went.
  Q.step = (t, dt, g) => {
    const b = Q.b, z0 = b.z, sailing = !!play && Q.mode !== 'rest'; let me = 0;
    if (sailing) { me = (held.has('KeyD') || held.has('ArrowRight') ? 1 : 0) - (held.has('KeyA') || held.has('ArrowLeft') ? 1 : 0) + drag; const pad = [...(navigator.getGamepads?.() || [])].find(p => p?.connected); if (pad && Math.abs(pad.axes[0]) > .18) me = pad.axes[0]; me = clamp(me, -1, 1); }
    // Odin leans the right way first. What you add is nearly all of it.
    const plan = clamp((line(b.z - LONG - 2.4) - b.bow) * 1.5, -1, 1), want = Q.mode === 'rest' ? clamp(-b.bow * .9, -1, 1) : me ? me : plan * .16; Q.plan = plan; Q.me = me;
    helm(b, want, Q.mode === 'rest' ? drifting(b.z, Q.said || 0) : Q.mode === 'lamps' ? GENTLE * .84 : Q.mode === 'home' ? 1.5 : b.z < REST ? (b.z > AGAIN + 6 ? 7 : QUICK) : CRUISE, dt); if (Q.mode !== 'rest') collide(b, dt, (o, s) => Q.bump(g, o, s));
    if (b.dash > 0) Q.power = clamp(b.dash / 2.1); else if (Q.pulling) { Q.pulling = false; Q.power = 0; }
    Q.lean += ((me || plan * .3) - Q.lean) * (1 - Math.exp(-dt * 7)); Q.low = sailing && (held.has('KeyS') || held.has('ArrowDown') || held.has('KeyC') || held.has('B')); Q.duck += ((Q.low ? 1 : 0) - Q.duck) * (1 - Math.exp(-dt * 16));
    if (sailing) { const k = 1 - Math.exp(-dt * 3.2), lens = b.z + 2.05, under = smooth(lens, 10.4, 12.0) * (1 - smooth(lens, 14.5, 18.5)) * .72, over = Math.max(0, ...Q.ducks.map(o => o.kind === 'willow' ? 0 : smooth(lens, o.z - 1.8, o.z - .6) * (1 - smooth(lens, o.z + 1.6, o.z + 7)))), pull = b.dash > 0 ? 1 : 0; cam.x += (middle(b) * .8 - cam.x) * k; cam.lx += (b.bow * .72 + .25 * Q.lean - cam.lx) * k; cam.y += (1.2 - under + .62 * over - .18 * Q.duck * (1 - over) - cam.y) * (1 - Math.exp(-dt * 5)); cam.fov += (54 + (g.prefs.calm ? 0 : 11 * pull + 3 * clamp(b.v / 5)) - cam.fov) * k; cam.shake *= -Math.exp(-dt * 13); }
    return z0 - b.z;
  };

  // Everything else: what the bow touches, what comes over, and what the picture says about it.
  Q.update = (t, dt, fx, g, bow) => {
    const b = Q.b, tip = b.z - LONG + .15; let n = 0; if (!Q.on) return; raftStep(t, dt, g);
    for (const o of Q.all) {
      if (o.gone || o.got !== undefined) continue; const ahead = tip - o.z; if (ahead > 26) break; const show = Q.mode === 'sail' || Q.mode === 'lamps' && ahead < 12, pull = b.dash > 0 ? 1.9 : 1, d = Math.abs(bow.x - o.x);
      if (ahead < 0 && ahead > -.9 && d < REACH * pull) { take(g, o, bow); continue; } if (ahead < -.9) { o.gone = true; if (Q.run) lose(); continue; } if (!show || n >= pool.length) continue;
      const m = pool[n++], k = clamp((1.3 * pull - ahead) / 1.3) * clamp(1.3 - d / (REACH * pull)), size = clamp((26 - ahead) / 5); m.visible = true; m.position.set(o.x + (bow.x - o.x) * k * .7, water + .92 + .06 * Math.sin(t * 1.9 + o.z), o.z); m.scale.setScalar((o.brave ? 1.6 : 1.15) * size);
      fx.dot(o.x, water + .03, o.z, o.brave ? 1.3 : .95, o.brave ? 0xffb050 : 0x73ffef, .36 * size, 0); if (ahead < 15) for (let i = 0; i < 3; i++) { const q = (t * .45 + i / 3) % 1; fx.dot(o.x + .07 * Math.sin(i * 4 + t), water + .05 + q * .9, o.z, .035, 0xffe7a8, Math.sin(q * Math.PI), 0); }
    }
    for (let i = n; i < pool.length; i++) pool[i].visible = false;
    const S = Q.spark; if (S) { const k = (t - S.t) / .55; if (k > 1) Q.spark = null; else for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283, R = .3 + 1.5 * Math.sqrt(k); fx.dot(bow.x + Math.cos(a) * R, water + .55 + Math.sin(a) * R * .8, bow.z + .2, .07 * (1 - k) + .02, i % 2 ? 0xffe2a0 : 0x9ffff0, 1 - k, 0); } }
    if (!play) return; if (Q.mode === 'home') { g.pip.sparkle = 4; if (Math.random() < dt * 3) g.ch.water.ring(bow.x + (Math.random() - .5) * 5, bow.z - Math.random() * 6, 1.2, .012); for (let i = 0; i < 26; i++) { const q = (t * .32 + i * .137) % 1, a = i * 2.4; fx.dot(bow.x + Math.cos(a) * (1.2 + i % 5 * .5), water + q * 3.2, bow.z - 1.5 + Math.sin(a) * 2.6, .05, i % 3 ? 0xffe2a0 : 0xffb6d2, Math.sin(q * Math.PI), 0); } }
    // Spray off the bow, thrown wider the faster she goes.
    if (b.v > 1.2 && Math.random() < dt * (12 + 26 * Math.max(0, b.v - 4))) { const s = Math.random() < .5 ? -1 : 1, q = g.ch.aboard(-3.7, s * .72); g.ch.splash.push({ x: q.x, y: water + .08, z: q.z, v: [s * (.5 + Math.random() * .22 * b.v), .6 + Math.random() * .26 * b.v, .5], r: .016 + Math.random() * .022 }); }
    if (b.dash > 0) for (let i = 0; i < 7; i++) { const s = i % 2 ? 1 : -1, q = (t * 3.1 + i * .37) % 1; fx.dot(b.bow + s * (1.5 + .35 * (i % 3)), water + .25 + .22 * (i % 4), tip - 3 + q * 11, .05, 0xffdf9a, .9 * Math.sin(q * Math.PI), 0); }
    // Two cats on deck, leaning together. They drop when she says so.
    const D = Q.duck, L = Q.lean; g.u = .30 + L * .20; g.fy = g.ch.floor(g.s, g.u) + .30; g.yaw = -.22 * L; g.act({ response: 14, rise: -.58 * D, dip: .34 * D + .05, tilt: .07 * D, pitch: .05 + .08 * D, yaw: -.10 * L, out: [.42 * D + .10 * L, .42 * D - .10 * L, .12, .12], up: [0, 0, 0, 0] }); if (g.lead) g.lead.roll = -.13 * L;
    if (!H) return; H.along((SET_OFF - b.z) / (SET_OFF - FINISH)); H.power(Q.power, b.dash > 0); Q.go?.classList.toggle('ready', Q.power >= 1);
    for (const o of Q.gates) if (!o.done && b.z < o.z) { o.done = true; if (!HAZARDS.length || Q.hitGate === o.z) { lose(); continue; } o.lit = t; const i = Q.gates.filter(q => q.lit).length; const G = g.ch.long.gates.find(q => q.z === o.z); g.ch.long.pass(G, t); for (const [k, v] of [[0, 1], [7, .6], [12, .4]]) tone(g, 294 * 2 ** ((SCALE[i - 1] + k) / 12), { t: k * .012, d: 2.2, g: .026 * v, wet: 1.7 }); Q.power = Math.min(1, Q.power + .2); if (i === Q.gates.length) H.say('Every gate!', 'good'); }
    // Something low. She hears about it in good time, and the ring closes as it gets there.
    const me = b.z + SEAT, next = Q.ducks.find(o => !o.past), gap = next ? me - next.z : 99, far = Math.max(5, b.v * 1.5); Q.duck_ = gap < far * .8;
    if (next && gap < far) { H.cue('Get down!', g.padConnected ? 'B' : 'S', 1 - gap / far, { x: middle(b), y: .95, z: me - .2 }, Q.duck > .6); if (called !== next) { called = next; tone(g, 660, { d: .25, g: .03, wet: .6 }); tone(g, 494, { t: .13, d: .35, g: .03, wet: .6 }); } } else H.cue(null);
    if (next && gap < .1) { next.past = true; g.sound.hiss({ d: .6, f: 2600, q: .5, g: .05 }); if (Q.duck > .5) { Q.ducked++; H.say('Under!', 'good'); tone(g, 880, { d: .5, g: .02, wet: 1 }); Q.power = Math.min(1, Q.power + .15); } else { lose(); H.say(next.kind === 'washing' ? 'Washing!' : next.kind === 'bridge' ? 'Ow!' : next.kind === 'rope' ? 'Paper!' : 'Leaves!', 'bad'); b.v *= .45; cam.shake = g.prefs.calm ? 0 : .07; g.sound.thump?.(); if (next.kind === 'willow') g.leaves_(13); } }
  };
  const lampHz = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24, 27, 29, 31, 34, 36];
  function raftStep(t, dt, g) {
    const b = Q.b, c = middle(b); for (const [i, o] of raft.bits.entries()) {
      const k = (b.z - o.z) / LONG;
      if (!o.done && Q.mode === 'lamps') { const at = c + (b.bow - b.stern) / 2 * k, wide = .98 * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(k)), 5)), .55); if (Math.abs(k) < 1.06 && Math.abs(o.x - at) < wide + .50 || k < -.5) { const own = k >= -.5; raft.shove(g, o, { x: 0, z: 0 }, Math.sign(o.x - at) || 1, 220 * 2 ** (lampHz[Q.lit] / 12)); Q.lit++; if (own) { H?.fly({ x: o.x, y: water + .3, z: o.z }); Q.power = Math.min(1, Q.power + .06); } g.pip.sparkle = 2.5; } }
      // When she stops to talk, they come along.
      if (Q.mode === 'rest' && o.done) { const s = i % 2 ? 1 : -1, hx = c + s * (1.75 + (i * .71 % 2.4)), hz = b.z - 9.5 + (i * 3.7 % 12), e = 1 - Math.exp(-dt * .42); o.x += (hx - o.x) * e; o.z += (hz - o.z) * e; o.vx = o.vz = 0; }
    }
  }
  Q.held = k => held.has(k); Q.press = (k, on) => { if (on) held.add(k); else held.delete(k); }; Q.dash = dash; Q.middle = () => middle(Q.b); Q.swing = () => swing(Q.b);
  Q.show(false); return Q;
}
