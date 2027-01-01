// "Don't look at the woods. Just look at me." The way through is black, and there are eyes in it. She goes while they are
// shut and gets down over his light when they open. At the end of it there is nowhere to hide, so he shines instead.
import { playShot } from './play.js';
import { gameHud } from './hud.js';
import { result } from './score.js';
import { star } from './scales.js';
import { makeMoths } from './moths.js';
import { FAR, cavePlace, caveFloor, caveWall } from './cave.js';
import { newRun, step, quiet, GOLD, TOTAL, DOORS, LAMPS, lampAt, EYES, HEART, OUT, STARTS, clamp, smooth } from './hush-rules.js';
const EYE = '<svg viewBox="0 0 120 64" aria-hidden="true"><clipPath id="hushEye"><path d="M4 32C24 6 96 6 116 32 96 58 24 58 4 32Z"/></clipPath><g clip-path="url(#hushEye)"><path class="white" d="M0 0H120V64H0Z"/><circle class="iris" cx="60" cy="32" r="19"/><ellipse class="pupil" cx="60" cy="32" rx="6.5" ry="15"/><path class="lid" d="M0-34H120V32C96 34 24 34 0 32Z"/><path class="lid low" d="M0 98H120V32C96 34 24 34 0 32Z"/></g><path class="line" d="M4 32C24 6 96 6 116 32 96 58 24 58 4 32Z"/></svg>';

export function makeHush(E, view, kit, see, fx, glow) {
  const M = makeMoths(E, view, kit, see), make = star(E, view), stars = GOLD.map(() => make()), w = (c, u, y = 0) => { const p = cavePlace(c, u, caveFloor(c, u) + y); return p; };
  // Two great ones, one over each arch, looking back the way you come.
  const great = DOORS.map(d => { const m = M.big(2.6), p = cavePlace(d - .9, 0, 1.55); m.set(p, p.a, .04); m.at = p; return m; });
  const watch = LAMPS.map((o, i) => { const s = i % 2 ? 1 : -1, m = M.big(.82), { p, n } = caveWall(o.c + .3, s > 0 ? .74 : .26); m.set({ x: p.x + n.x * .3, y: p.y + n.y * .3, z: p.z + n.z * .3 }, Math.atan2(n.x * .7, n.z * .7 + 1), .22); return m; });
  const seats = []; for (let i = 0; i < 520; i++) { const q = k => Math.abs(Math.sin(i * k) * 43758.5) % 1, c = 54.5 + 16 * q(12.98), v = .10 + .80 * q(78.23), o = caveWall(c, v); seats.push({ p: { x: o.p.x + o.n.x * .05, y: o.p.y + o.n.y * .05, z: o.p.z + o.n.z * .05 }, n: o.n, k: .15 + .20 * q(39.42) ** 2 }); }
  const moon = M.moon(4.2), swarm = M.swarm(seats), beams = [0, 1, 2, 3, 4].map(() => M.beam());
  const Q = { on: false, r: newRun(), light: 0 }, held = new Set(); let g = null, H = null, play = null, drag = null, cam = null, beat = 0, pace = 0, eye = null, stride = 0, dim = 1;
  const all = [...great, ...watch];
  { const p = cavePlace(OUT + 2.2, 0, 1.35); moon.set(p, p.a); }
  Q.show = on => { moon.show(on); for (const m of all) m.show(on); swarm.mesh.visible = on; if (!on) { for (const s of stars) s.visible = false; for (const b of beams) b.show(false); } };
  // Behind the title card: look down the cave from both ends with everything alight, so that nothing has to be got ready
  // at the moment the eyes first open.
  Q.warm = game => {
    const C = game.cam, p0 = C.position.clone(), q0 = C.quaternion.clone(), G = view.u.gloom.value, g0 = G.clone(), S = swarm.u; Q.show(true); G.w = 0;
    for (const m of all) { for (const k of ['open', 'lid', 'lit']) m.u[k].value = 1; m.show(true); } S.wake.value = 1; S.fly.value = 3; moon.k.value = .5; { const p = cavePlace(HEART, 0, 2.2); S.home.value.set(p.x, p.y, p.z, 4.2); S.leave.value.set(p.x, p.y, p.z, 1); }
    for (const c of [8, 32, 55]) { const a = cavePlace(c, 0, 2.15), b = cavePlace(c + 7, 0, 1.3); C.position.set(a.x, a.y, a.z); C.lookAt(b.x, b.y, b.z); C.updateMatrixWorld(); beams.forEach((e, i) => { const T = cavePlace(c + 4 + i, i - 2, .1); e.set(cavePlace(c + 8, 0, 3), .3, T, 1.2, 1, 0); }); stars.forEach((s, i) => { const T = cavePlace(c + 3 + i % 5, i % 5 - 2, .6); s.position.set(T.x, T.y, T.z); s.visible = true; }); view.render(.016 * c, false, null, .016, false); }
    for (const m of all) for (const k of ['open', 'lid', 'lit']) m.u[k].value = 0; S.wake.value = 0; S.fly.value = -1; moon.k.value = 0; G.copy(g0); C.position.copy(p0); C.quaternion.copy(q0); C.updateMatrixWorld(); Q.show(false);
  };
  Q.show(false);

  const shot = () => { const tall = g.cam.aspect < .85, P = (c, u, y) => [FAR + c, u, y]; return { eye: P(cam.c - (tall ? 4.4 : 3.5), cam.u, 2.15 + cam.up + cam.shake), look: P(cam.c + 3.4, cam.u * .55, 1.20 + cam.up * 1.5), fov: 56 + (tall ? 8 : 0), focus: 4, aperture: .18, tracking: true }; };
  // Ember: out in front on his ribbon; under her chin with his light put away; and at the end, up where everyone can see.
  const pip = t => {
    const r = Q.r, c = r.c, u = r.u, f = caveFloor(c, u), tuck = Math.max(r.low, r.mode === 'eyes' ? 1 : 0), m = (a, b) => a + (b - a) * tuck; if (r.mode === 'light') { const k = smooth(r.hush, 0, 1.6), on = smooth(r.hush, 3.2, 6); return { s: FAR + c + .5 + 1.6 * on, u: u * (1 - on) + .5 * Math.sin(t * .8) * on, y: f + .4 + 1.75 * k - .55 * on + .08 * Math.sin(t * 2), look: on > .5 ? 'ahead' : 'cat', near: 2, soft: 0 }; }
    return { s: FAR + m(c + 1.15 + .12 * Math.sin(t * 1.3), c + .36), u: m(u * .75 + .42 * Math.sin(t * .9), u + .12), y: f + m(1.02 + .07 * Math.sin(t * 2.2), .24 + .008 * Math.sin(t * 24)), look: tuck > .5 ? 'ahead' : Math.sin(t * .7) > .5 ? 'cat' : 'ahead', near: 2, soft: 0 };
  };
  const tell = (what, more) => {
    const S = g.sound, r = Q.r, rustle = (k, n = 4) => { for (let i = 0; i < n; i++) S.hiss({ t: i * .07, d: .07, f: 2600 + 900 * Math.random(), q: 1.2, g: .022 * k, wet: .8 }); };
    if (what === 'gold') { const n = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26][(r.count - 1) % 12], hz = 440 * 2 ** (n / 12); S.tone(hz, { d: 1.1, g: .020, wet: 1.5 }); S.tone(hz * 1.5, { t: .06, d: .9, g: .008, wet: 1.6 }); const o = GOLD[more], p = w(o.c, o.u, .6); H.fly(p, false); const k = r.count; g.wait(.5).then(() => H?.count(k)); g.pip.sparkle = 2.2; }
    if (what === 'stir') { rustle(1); S.tone(82, { a: .25, d: .7, g: .085, to: 104, wet: .8 }); }
    if (what === 'open') { S.tone(104, { a: .03, d: 1.5, g: .10, to: 78, wet: 1 }); S.tone(311, { a: .05, d: 1.1, g: .022, to: 294, wet: 1.4 }); rustle(1.4, 2); }
    if (what === 'nothing') rustle(.7, 2); if (what === 'shut') { rustle(.9, 3); S.tone(196, { a: .02, d: .5, g: .016, to: 220, wet: 1 }); if (r.seen < .4 && r.low > .5) Q.nice = (Q.nice || 0) + 1; if (Q.nice === 1 && r.part === 0) { Q.nice++; H.say('Now!', 'good'); } }
    if (what === 'part') { S.tone(523, { d: 1, g: .018, wet: 1.5 }); S.tone(659, { t: .1, d: 1, g: .014, wet: 1.5 }); if (more === 1) H.say('They’re trickier here'); if (more === 2) H.say('Keep out of the lights'); }
    if (what === 'caught') { H.say('It saw you!', 'bad'); S.thump(); S.hiss({ d: .5, f: 1800, q: .6, g: .10, wet: .5 }); g.ch.puffTo = 1; cam.shake = g.prefs.calm ? 0 : .09; }
    if (what === 'back') { g.ch.puffTo = .2; cam.c = r.c; cam.u = 0; const p = w(r.c + 1, 0, 1); g.pip.pos.set(p.x, p.y, p.z); Object.assign(g.pv, { x: 0, y: 0, z: 0 }); g.px = g.pz = null; }
    if (what === 'hush') { S.musicOn = false; Q.quiet = g.t; }
    if (what === 'eyes') { g.ch.puffTo = 1; cam.shake = g.prefs.calm ? 0 : .05; S.tone(73, { a: .02, d: 3.2, g: .15, to: 55, wet: 1.2 }); S.tone(233, { a: .3, d: 2.6, g: .030, to: 220, wet: 1.6 }); rustle(3, 9); }
    if (what === 'light') { g.ch.puffTo = 0; H.cue(null); S.sparkle(); g.pip.sparkle = 6; [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => { S.piano(261.6 * 2 ** (n / 12), .15 + i * .16, .055); S.tone(523 * 2 ** (n / 12), { t: .15 + i * .16, d: 2.6, g: .014, wet: 2 }); }); for (let i = 0; i < 26; i++) S.hiss({ t: .5 + i * .16, d: .12, f: 1800 + 1400 * Math.random(), q: .9, g: .016, wet: .9 }); g.wait(2.2).then(() => H?.say('Moths!', 'good')); }
  };

  Q.play = async (game, ch) => {
    g = game; held.clear(); drag = null; Object.assign(Q, { on: true, r: newRun(), light: 0, nice: 0, quiet: 0 }); Q.show(true); swarm.u.wake.value = 0; swarm.u.fly.value = -1; for (const m of all) { m.u.lit.value = 0; m.fly = 0; m.show(true); } { const p = cavePlace(HEART + .3, 0, 2.2), q = cavePlace(OUT + 3, 0, 1.4); swarm.u.home.value.set(p.x, p.y, p.z, 4.2); swarm.u.leave.value.set(q.x, q.y, q.z, 1); }
    cam = { c: 0, u: 0, up: 0, shake: 0 }; stride = 0; dim = 1; const moves = new Set(['KeyA', 'KeyD', 'KeyW', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'KeyS', 'ArrowDown', 'KeyC', 'B']);
    play = playShot(g, shot, (code, down) => { if (down) held.add(code); else held.delete(code); if (down && !moves.has(code)) Q.shine = true; }, ['KeyS', 'KeyW', 'KeyC'], () => held.clear()); Q.shine = false; play.panel.className = 'hushing'; g.activity.course = { vy: 0 }; g.activity.update = () => {}; g.pipAt = pip; g.s = FAR; g.u = 0; if (g.touch) touch(); { const p = w(1.1, .2, 1); g.pip.pos.set(p.x, p.y, p.z); Object.assign(g.pv, { x: 0, y: 0, z: 0 }); } g.px = g.pz = null;
    H = Q.hud = gameHud(g, { name: 'Don’t Wake the Dark', total: TOTAL, goals: [Math.ceil(TOTAL * .5), Math.ceil(TOTAL * .85)], marks: [...STARTS.slice(1).map(c => c / OUT), 1], me: 'cat', keys: g.touch ? [] : g.padConnected ? [[['Stick'], 'Creep'], [['B'], 'Get down']] : [[['W', 'A', 'D'], 'Creep'], [['S'], 'Get down']] }); eye = document.createElement('div'); eye.className = 'g-eye'; eye.innerHTML = EYE; H.root.append(eye); Q.veil = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'dread' })); g.wait(.5).then(() => H?.intro('Go while the eyes are shut. Get down when they open.'));
    ch.cave = true; await g.until(() => Q.r.done); result(g, 'dark', quiet(Q.r.count, Q.r.woke), [[Q.r.count + ' / ' + TOTAL, 'gold'], [Q.r.woke, Q.r.woke === 1 ? 'time seen' : 'times seen']]); H.end(); await g.fade(true); H = Q.hud = null; Q.veil.remove(); play.end(); play = null; g.control = g.free = false; ch.cave = false; Q.on = false; moon.show(false); for (const m of all) m.show(false); for (const s of stars) s.visible = false; for (const b of beams) b.show(false);
  };
  // A few of them come out into the clearing after you.
  Q.release = (p, radius) => { const u = swarm.u; u.home.value.set(p.x, p.y, p.z, radius); u.leave.value.set(p.x - 6, p.y + 16, p.z - 22, 1); Q.freed = { t: 0 }; swarm.mesh.visible = true; };
  Q.after = dt => { if (!Q.freed) return; Q.freed.t += dt; swarm.u.fly.value = 4.5 + Q.freed.t * .55; if (Q.freed.t > 34) { Q.freed = null; swarm.mesh.visible = false; } };

  function touch() {
    const P = play.panel; P.style.pointerEvents = 'auto'; let id = null, x0 = 0, y0 = 0; P.onpointerdown = e => { if (e.target !== P) return; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; drag = { x: 0, y: 0 }; P.setPointerCapture(id); }; P.onpointermove = e => { if (e.pointerId === id) drag = { x: clamp((e.clientX - x0) / 70, -1, 1), y: clamp((y0 - e.clientY) / 70, 0, 1) }; }; P.onpointerup = P.onpointercancel = e => { if (e.pointerId === id) { id = null; drag = null; } };
    const box = document.createElement('div'); box.className = 'g-touch'; box.innerHTML = '<button>Shine</button><button>Down</button>'; const [go, down] = box.children; go.hidden = true; go.onpointerdown = () => { Q.shine = true; }; down.onpointerdown = e => { down.setPointerCapture(e.pointerId); held.add('KeyS'); }; down.onpointerup = down.onpointercancel = () => held.delete('KeyS'); P.append(box); Q.go = go;
  }

  Q.update = (t, dt) => {
    Q.after(dt); if (!Q.on || !play) return; const r = Q.r, H_ = g.hero.pos;
    const pad = [...(navigator.getGamepads?.() || [])].find(p => p?.connected), on = (...k) => k.some(c => held.has(c)) ? 1 : 0, want = { x: on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft') + (drag?.x || 0), y: on('KeyW', 'ArrowUp') + (drag?.y || 0), low: !!on('KeyS', 'ArrowDown', 'KeyC', 'B'), shine: Q.shine }; if (pad) { if (Math.abs(pad.axes[0]) > .2) want.x = pad.axes[0]; if (pad.axes[1] < -.2) want.y = -pad.axes[1]; } if (r.mode !== 'eyes') Q.shine = false;
    const c0 = r.c, u0 = r.u; step(r, dt, want, tell); g.s = FAR + r.c; g.u = r.u; g.fy = caveFloor(r.c, r.u); const v = Math.hypot(r.vc, r.vu), ease = (a, b, k) => a + (b - a) * (1 - Math.exp(-dt * k));
    // Her: quick and low while they are shut, flat when they are not, and every hair on end when it all looks at once.
    const D = r.mode === 'eyes' ? .55 : r.low, tip = r.mode === 'hush' ? 1 : 0; if (v > .3) { const to = Math.atan2(-r.vu, Math.max(.25, r.vc)); g.yaw = ease(g.yaw, to, 9); } else g.yaw = ease(g.yaw, 0, r.low > .5 ? 2 : .8); g.act({ response: 13, rise: -.74 * D - .16 * (v > .3 ? 1 : 0), dip: .30 * D + .14 * (v > .3 ? 1 : 0), tilt: .07 * D, pitch: .06 * D + (r.mode === 'light' ? -.24 : 0), yaw: r.mode === 'light' ? .25 * Math.sin(t * .9) : 0, out: [.62 * D, .62 * D, .25 * D, .25 * D], up: [] });
    stride += Math.hypot(r.c - c0, r.u - u0); if (stride > (tip ? .5 : .62)) { stride = 0; g.trot(H_, false); }
    cam.c = ease(cam.c, r.c, 7); cam.u = ease(cam.u, r.u * .62, 4); cam.up = ease(cam.up, r.mode === 'light' ? .55 * (1 - smooth(r.hush, 5, 8)) : r.mode === 'eyes' ? .22 : 0, 1.8); cam.shake *= -Math.exp(-dt * 12);
    // His light: put away when he is under her, and as bright as he can go at the end.
    const P = g.pip, lit = r.mode === 'light' ? smooth(r.hush, 0, 3.4) : 0; Q.light = lit; P.light = ease(P.light, r.mode === 'light' ? 2.6 - 1.2 * smooth(r.hush, 3, 7) : 1.25 * (1 - .93 * Math.max(r.low, r.mode === 'eyes' ? .8 : 0)), 8); if (r.low > .5) P.sparkle = 0; else if (P.sparkle < 1) P.sparkle = 1; P.ground = g.fy + .04; P.pool = .10 * (1 - r.low);
    // How dark it is. Their looking lights the place up a little, so the worst moments are also when you can see where to go.
    const look = Math.max(r.open * .95, r.part === 2 ? .55 : 0, r.mode === 'eyes' ? .35 : 0); dim = ease(dim, (.955 - .30 * look) * (1 - lit), 4); const U = view.u; U.gloom.value.set(P.pos.x, P.pos.y + 1.5 * r.low * (1 - lit), P.pos.z, dim);
    // The great ones.
    great.forEach((m, i) => {
      const here = i === r.part && r.mode !== 'light', o = here ? r.open : 0, u = m.u, far = r.c - DOORS[i]; const head = { x: H_.x, y: H_.y + .4, z: H_.z }; u.open.value = ease(u.open.value, r.mode === 'light' ? .8 : .10 + .90 * smooth(o, .1, .9), 12); u.lid.value = ease(u.lid.value, o, 14); u.hot.value = ease(u.hot.value, here ? r.seen : 0, 8); u.flap.value = .03 * Math.sin(t * 1.7 + i) + (here && r.phase === 'stir' ? .07 * Math.sin(t * 46) : 0); const a = m.at.a, dx = head.x - m.at.x, dz = head.z - m.at.z, side = (dx * Math.cos(a) - dz * Math.sin(a)) / 5; u.look.value.set(clamp(side, -1, 1), clamp(-.3 - .1 * Math.abs(far), -1, 0), 0, 0); m.grow(1 + .050 * clamp(-far - 6, 0, 22)); m.show(here && (r.phase !== 'shut' || o > .02 || far < -3.4));
      if (here) for (const [j, k] of [[0, -1], [1, 1]]) { const b = beams[j], e = m.eye(k), life = EYES[i].beats[r.beat][1], q = r.phase === 'open' ? 1 - r.left / (life || 1) : 1, sweep = k * (2.4 * (1 - smooth(q, 0, .45)) + .25) + .5 * Math.sin(t * 1.9), T = w(Math.min(r.c + .25 * k, DOORS[i] - .8), clamp(r.u + sweep, -3.4, 3.4)); b.set(e, .34, T, 1.5, smooth(o, .45, .95), r.seen); if (o > .3) fx.dot(e.x, e.y, e.z, 1.7, r.seen > .4 ? 0xff7a38 : 0xffc860, .30 * o, 0); }
    });
    if (r.part !== 0 && r.part !== 1) { beams[0].show(false); beams[1].show(false); }
    // The three on the walls, each with a light that wanders.
    watch.forEach((m, i) => { const o = LAMPS[i], on_ = r.part === 2 && r.mode !== 'caught' || r.mode === 'caught' && r.part === 2, u = m.u, hit = r.lamp === i ? r.seen : 0; u.open.value = ease(u.open.value, on_ ? 1 : .1, 5); u.lid.value = ease(u.lid.value, on_ ? 1 : 0, 5); u.hot.value = ease(u.hot.value, hit, 8); u.flap.value = .03 * Math.sin(t * 2 + i * 2); m.show(Math.abs(r.c - o.c) < 26); const q = lampAt(o, r.t), T = w(o.c, q), e = m.eye(0); u.look.value.set(clamp(-q / 2.4 * (i % 2 ? 1 : -1), -1, 1), -.6, 0, 0); beams[2 + i].set(e, .20, T, o.r, u.lid.value * (r.part === 2 ? 1 : 0), hit); if (u.lid.value > .1) for (const k of [-1, 1]) { const z = m.eye(k); fx.dot(z.x, z.y, z.z, .8, 0xffc860, .30 * u.lid.value, 0); } });
    // All the rest of them.
    const S = swarm.u; S.wake.value = ease(S.wake.value, r.mode === 'eyes' || r.mode === 'light' ? 1 : 0, r.mode === 'eyes' ? 2.6 : 2); S.fly.value = r.mode === 'light' ? r.hush : -1; swarm.mesh.visible = r.c > 34;
    if (lit > 0) for (const o of glow) if (Math.abs(o.c - r.c) < 16) fx.dot(o.x, o.y, o.z, 1.0 * o.k + .5, 0x5fe8d0, .34 * lit, 0);
    for (const o of glow) if (o.c > r.c - 4 && o.c < r.c + 15) fx.dot(o.x, o.y, o.z, .42 * o.k, 0x54ecd2, .17 + .05 * Math.sin(t * 1.3 + o.c), 0);
    GOLD.forEach((o, i) => { const m = stars[i], far = o.c - r.c; m.visible = !r.gold[i] && far > -2.5 && far < 17; if (!m.visible) return; const p = w(o.c, o.u, .48 + .05 * Math.sin(t * 2 + i)); m.position.set(p.x, p.y, p.z); m.scale.setScalar(.62 * clamp((17 - far) / 4)); fx.dot(p.x, p.y - .44, p.z, .7, 0xffb850, .22 * clamp((17 - far) / 4), 0); });
    if (r.mode === 'light') { const a = cavePlace(OUT + 1.5, 0, 1.3); for (let i = 0; i < 14; i++) { const k = (t * .22 + i / 14) % 1, q = cavePlace(r.c + (OUT + 2 - r.c) * k, .9 * Math.sin(i * 2.1 + t * .5), .9 + .5 * Math.sin(i * 1.3 + k * 6)); fx.dot(q.x, q.y, q.z, .05, 0xffe2a0, lit * Math.sin(k * Math.PI), 0); } fx.dot(a.x, a.y, a.z, 4.5, 0xa8d4ff, .22 * lit, 0); }
    moon.k.value = .30 * smooth(r.c, 44, 60) + .85 * lit;
    // What the picture says about it.
    H?.along(r.c / OUT); const o = r.part === 2 ? r.lamp >= 0 ? 1 : .45 : r.mode === 'eyes' ? 1 : r.mode === 'light' ? 0 : r.open; eye.style.setProperty('--o', clamp(o).toFixed(3)); eye.style.setProperty('--s', r.seen.toFixed(3)); eye.classList.toggle('stir', r.phase === 'stir' && r.part < 2); eye.classList.toggle('gone', r.mode === 'light' || r.mode === 'hush'); Q.veil.style.opacity = (r.mode === 'caught' ? smooth(1.5 - r.hush, .25, 1.1) : Math.max(r.seen * .85, r.mode === 'eyes' ? .25 : 0)).toFixed(3); if (r.mode === 'caught' && r.hush < .4) Q.veil.style.background = '#02040a'; else if (Q.veil.style.background) Q.veil.style.background = '';
    H?.root.classList.toggle('shine', r.mode === 'eyes'); const over = { x: H_.x, y: H_.y + 1.15, z: H_.z }; if (H) { if (r.mode === 'eyes' && r.hush > 1.7) { H.cue('Let him shine!', g.padConnected ? 'A' : 'Space', .5 + .5 * Math.sin(t * 4), over, true); Q.go && (Q.go.hidden = false); } else if (r.part < 2 && r.mode === 'go' && r.phase === 'stir' && (r.part === 0 || r.slips[1] > 1)) H.cue('Get down!', g.padConnected ? 'B' : 'S', 1 - r.left / EYES[r.part].warn, over, r.low > .5); else if (r.part === 0 && r.mode === 'go' && r.phase === 'open') H.cue('Hold on...', g.padConnected ? 'B' : 'S', 1 - r.left / (EYES[0].beats[r.beat][1] || 1), over, r.low > .5); else H.cue(null); if (Q.go && r.mode === 'light') Q.go.hidden = true; }
    const fear = Math.max(r.seen, r.open * .5, r.mode === 'eyes' ? .9 : r.mode === 'hush' ? .3 : 0); if (fear > .2 && r.mode !== 'light' && t > beat) { beat = t + 1.0 - .5 * fear; for (const [q, k] of [[0, 1], [.16, .7]]) g.sound.tone(62, { t: q, a: .01, d: .16, g: .13 * fear * k, to: 42, wet: .1 }); } g.sound.level.rain = 0; g.sound.level.wind = .12 + .2 * r.open; void pace;
  };
  Q.floor = (s, u) => caveFloor(s - FAR, u); Q.place = (s, u, y) => cavePlace(s - FAR, u, y); return Q;
}
